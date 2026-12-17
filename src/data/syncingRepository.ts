import type { Files } from '@/curriculum/content'
import { dailyFor, dayKey } from '@/game/dailyQuests'
import { applyEvent, type GameEvent, type GameState, type Reward } from '@/game/engine'
import { eventError, journalFor } from '@/game/rules'
import { validateProjectName } from '@/lib/validation'
import { OfflineError, RepositoryError, RetryLaterError, SignInRequiredError, type Repository } from './repository'
import type {
  ActivityEvent, ChatTurn, NewProfileInput, NewProjectInput, PlayerNotification, PlayerProfile, PlayerProgress, PlayerRecords,
  PlayerSettings, ProfilePatch, Project, ProjectSummary,
} from './types'

/**
 * Offline support for the account save (Phase 8).
 *
 * The account (Supabase) stays the source of truth. This wrapper keeps the learner's last-known data on the device so the
 * app opens without a connection, and queues what they do offline: cleared missions and bosses, drafts, project edits,
 * settings. When the connection returns the queue is replayed in order through the normal API, so the `game` function
 * re-checks every result and awards the XP itself. What the server refuses is dropped and reported, and the server's
 * state then replaces the local estimate.
 */

type Op =
  | { kind: 'event'; at: string; event: GameEvent; files?: Files }
  | { kind: 'draft'; key: string; files: Files | null }
  | { kind: 'project'; id: string; patch: { name?: string; files?: Files } }
  | { kind: 'settings'; patch: Partial<PlayerSettings> }
  | { kind: 'read-notifications' }

interface Snapshot {
  profile?: PlayerProfile | null
  notifications?: PlayerNotification[]
  settings?: PlayerSettings
  progress?: PlayerProgress
  activity?: ActivityEvent[]
  records?: PlayerRecords
  projects?: ProjectSummary[]
  /** Projects opened on this device, most recent last. */
  projectFiles?: Record<string, Project>
  /** Drafts read or written on this device, most recent last. */
  drafts?: Record<string, Files>
}

interface Stored { v: 1; snapshot: Snapshot; queue: Op[] }

export interface SyncStatus {
  /** Results and edits waiting to be sent. */
  pending: number
  /** Pending cleared missions/bosses (the part that earns XP). */
  pendingResults: number
  syncing: boolean
  /** The last attempt to reach the server failed for lack of a connection. */
  offline: boolean
  /** What the server refused while syncing, in words for the learner. Cleared by dismissDropped(). */
  dropped: string[]
}

const KEEP_DRAFTS = 30
const KEEP_PROJECTS = 20
const RETRY_MS = 60_000
/** A sign-in refresh usually completes within seconds of reconnecting. */
const SIGN_IN_RETRY_MS = 10_000

export const offlineKey = (userId: string) => `devquest:offline:${userId}:v1`

type AccountRepository = Repository & {
  importGuestProgress(save: { missions: unknown[]; bosses: string[] }): Promise<{ imported: number; skipped: number }>
  /** Throws OfflineError / SignInRequiredError unless the account's session is ready for requests. */
  ensureSession(): Promise<void>
}

export class SyncingRepository implements Repository {
  readonly kind = 'account'
  readonly userId: string
  private readonly inner: AccountRepository
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  private data: Stored
  private flushing: Promise<void> | null = null
  private status: SyncStatus
  private readonly listeners = new Set<() => void>()
  private readonly syncedListeners = new Set<() => void>()
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private readonly now: () => Date

  constructor(inner: AccountRepository, userId: string, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, now: () => Date = () => new Date()) {
    this.inner = inner
    this.userId = userId
    this.storage = storage
    this.now = now
    this.data = this.load()
    this.status = { pending: 0, pendingResults: 0, syncing: false, offline: false, dropped: [] }
    this.refreshCounts()
  }

  // ───────────── sync status (for the HUD) ─────────────

  getStatus = (): SyncStatus => this.status
  subscribe = (cb: () => void) => { this.listeners.add(cb); return () => { this.listeners.delete(cb) } }
  /** Called after queued work reached the server, so the UI can reload the server's version. */
  onSynced(cb: () => void) { this.syncedListeners.add(cb); return () => { this.syncedListeners.delete(cb) } }
  dismissDropped() { this.setStatus({ dropped: [] }) }

  private setStatus(patch: Partial<SyncStatus>) {
    this.status = { ...this.status, ...patch }
    this.listeners.forEach((l) => l())
  }

  private refreshCounts() {
    this.setStatus({ pending: this.data.queue.length, pendingResults: this.data.queue.filter((o) => o.kind === 'event').length })
  }

  /** Sends everything queued, oldest first. Safe to call often: one run at a time, and a no-op when nothing waits. */
  flush(): Promise<void> {
    if (!this.flushing) this.flushing = this.runFlush().finally(() => { this.flushing = null })
    return this.flushing
  }

  private async runFlush() {
    if (!this.data.queue.length) return
    this.setStatus({ syncing: true })
    let sent = 0
    const dropped: string[] = []
    try {
      while (this.data.queue.length) {
        const op = this.data.queue[0]
        try {
          await this.send(op)
          sent++
        } catch (e) {
          if (e instanceof OfflineError) { this.setStatus({ offline: true }); break }
          // the server is busy or the sign-in is being refreshed: keep everything and try again later
          if (e instanceof RetryLaterError) { this.scheduleRetry(e instanceof SignInRequiredError ? SIGN_IN_RETRY_MS : RETRY_MS); break }
          dropped.push(describeDrop(op, e))
        }
        this.data.queue.shift()
        this.save()
        this.refreshCounts()
      }
      if (!this.data.queue.length) this.setStatus({ offline: false })
    } finally {
      this.setStatus({ syncing: false, ...(dropped.length ? { dropped: [...this.status.dropped, ...dropped] } : {}) })
    }
    if (sent || dropped.length) this.syncedListeners.forEach((l) => l())
  }

  private scheduleRetry(ms: number) {
    if (this.retryTimer) return
    this.retryTimer = setTimeout(() => { this.retryTimer = null; void this.flush() }, ms)
  }

  private async send(op: Op) {
    await this.inner.ensureSession()
    switch (op.kind) {
      case 'event': await this.inner.recordEvent(op.event, op.files ? { files: op.files } : {}); return
      case 'draft': await this.inner.saveDraft(op.key, op.files); return
      case 'project': await this.inner.updateProject(op.id, op.patch); return
      case 'settings': await this.inner.updateSettings(op.patch); return
      case 'read-notifications': await this.inner.markAllNotificationsRead(); return
    }
  }

  private enqueue(op: Op) {
    const q = this.data.queue
    // later edits of the same thing replace earlier ones (results never do: each one counts)
    if (op.kind === 'draft') {
      const key = op.key
      this.data.queue = q.filter((o) => !(o.kind === 'draft' && o.key === key))
    } else if (op.kind === 'project') {
      const id = op.id
      const prev = q.find((o): o is Extract<Op, { kind: 'project' }> => o.kind === 'project' && o.id === id)
      if (prev) op = { ...op, patch: { ...prev.patch, ...op.patch } }
      this.data.queue = q.filter((o) => !(o.kind === 'project' && o.id === id))
    } else if (op.kind === 'settings') {
      const prev = q.find((o): o is Extract<Op, { kind: 'settings' }> => o.kind === 'settings')
      if (prev) op = { kind: 'settings', patch: { ...prev.patch, ...op.patch } }
      this.data.queue = q.filter((o) => o.kind !== 'settings')
    } else if (op.kind === 'read-notifications') {
      this.data.queue = q.filter((o) => o.kind !== 'read-notifications')
    }
    this.data.queue.push(op)
    this.save()
    this.refreshCounts()
  }

  /**
   * A read: send anything queued first, then ask the server and remember the answer. Without a connection (or while
   * offline work still waits, so the server's answer would be missing it) the remembered answer is used.
   */
  private async read<T>(fetch: () => Promise<T>, cached: () => T | undefined, remember: (v: T) => void): Promise<T> {
    await this.flush()
    if (this.data.queue.length) {
      const c = cached()
      if (c !== undefined) return c
    }
    try {
      await this.inner.ensureSession()
      const v = await fetch()
      remember(v)
      this.save()
      if (this.status.offline && !this.data.queue.length) this.setStatus({ offline: false })
      return v
    } catch (e) {
      if (e instanceof OfflineError || e instanceof SignInRequiredError) {
        if (e instanceof OfflineError) this.setStatus({ offline: true })
        const c = cached()
        if (c !== undefined) return c
      }
      throw e
    }
  }

  /** A write that can wait: try now (when nothing else waits), otherwise queue it. */
  private async writeOrQueue(op: Op, attempt: () => Promise<void>): Promise<'sent' | 'queued'> {
    await this.flush()
    if (!this.data.queue.length) {
      try {
        await this.inner.ensureSession()
        await attempt()
        return 'sent'
      } catch (e) {
        if (!(e instanceof OfflineError || e instanceof SignInRequiredError)) throw e
        if (e instanceof OfflineError) this.setStatus({ offline: true })
      }
    }
    this.enqueue(op)
    return 'queued'
  }

  private get snap() { return this.data.snapshot }

  // ───────────── profile & feed ─────────────

  getProfile() {
    return this.read(() => this.inner.getProfile(), () => this.snap.profile, (v) => { this.snap.profile = v })
  }

  async createProfile(input: NewProfileInput) {
    const p = await this.inner.createProfile(input)
    this.snap.profile = p
    this.save()
    return p
  }

  async updateProfile(patch: ProfilePatch) {
    const p = await this.inner.updateProfile(patch)
    this.snap.profile = p
    this.save()
    return p
  }

  listNotifications() {
    return this.read(() => this.inner.listNotifications(), () => this.snap.notifications, (v) => { this.snap.notifications = v })
  }

  async markAllNotificationsRead() {
    await this.writeOrQueue({ kind: 'read-notifications' }, () => this.inner.markAllNotificationsRead())
    if (this.snap.notifications) this.snap.notifications = this.snap.notifications.map((n) => ({ ...n, read: true }))
    this.save()
  }

  getProgress() {
    return this.read(() => this.inner.getProgress(), () => this.snap.progress, (v) => { this.snap.progress = v })
  }

  async getRecords(): Promise<PlayerRecords> {
    const r = await this.read(() => this.inner.getRecords(), () => this.snap.records, (v) => { this.snap.records = v })
    return { ...r, daily: dailyFor(r.daily, dayKey(this.now())) }
  }

  listActivity(limit = 20) {
    return this.read(() => this.inner.listActivity(limit), () => this.snap.activity?.slice(0, limit), (v) => { this.snap.activity = v })
  }

  // ───────────── results ─────────────

  async recordEvent(event: GameEvent, options: { files?: Files } = {}): Promise<Reward[]> {
    await this.flush()
    if (!this.data.queue.length) {
      try {
        return await this.inner.recordEvent(event, options)
      } catch (e) {
        if (!(e instanceof OfflineError || e instanceof SignInRequiredError)) throw e
        if (e instanceof OfflineError) this.setStatus({ offline: true })
      }
    }
    return this.recordOffline(event, options)
  }

  /**
   * Works out the rewards on this device with the same rules and engine as the server, so the learner can carry on
   * (the next mission unlocks), and queues the result. The server's own result replaces this estimate after syncing.
   */
  private recordOffline(event: GameEvent, options: { files?: Files }): Reward[] {
    const { profile, progress, records } = this.snap
    if (!profile || !progress || !records) throw new OfflineError("You're offline and this device hasn't stored your progress yet. Connect once, then you can play offline.")
    const refused = eventError(event, progress)
    if (refused) throw new RepositoryError(refused)
    const now = this.now()
    const state: GameState = { profile, progress, achievements: records.achievements, skills: records.skills, daily: records.daily, ledger: records.ledger }
    const result = applyEvent(state, event, now, newId, { timeZone: localTimeZone() })
    const practice = result.rewards.some((r) => r.kind === 'practice')
    const s = result.state
    this.snap.profile = s.profile
    this.snap.progress = s.progress
    this.snap.records = { achievements: s.achievements, skills: s.skills, daily: dailyFor(s.daily, dayKey(now)), ledger: s.ledger }
    const journal = journalFor(event, result.rewards)
    const at = now.toISOString()
    this.snap.activity = [...journal.activity.reverse().map((a) => ({ id: newId(), kind: a.kind, label: a.label, createdAt: at })), ...(this.snap.activity ?? [])].slice(0, 50)
    this.snap.notifications = [...journal.notifications.reverse().map((n) => ({ id: newId(), ...n, createdAt: at, read: false })), ...(this.snap.notifications ?? [])].slice(0, 100)
    // a replay earns nothing; there is no need to send it later
    if (practice) { this.save(); return result.rewards }
    this.enqueue({ kind: 'event', at, event, ...(options.files ? { files: options.files } : {}) })
    return result.rewards
  }

  // ───────────── saved code ─────────────

  async getDraft(key: string): Promise<Files | null> {
    const waiting = this.data.queue.findLast?.((o): o is Extract<Op, { kind: 'draft' }> => o.kind === 'draft' && o.key === key)
    if (waiting) return waiting.files
    return this.read(
      () => this.inner.getDraft(key),
      () => (this.status.offline ? this.snap.drafts?.[key] ?? null : undefined),
      (v) => { this.rememberDraft(key, v) },
    )
  }

  async saveDraft(key: string, files: Files | null) {
    await this.writeOrQueue({ kind: 'draft', key, files }, () => this.inner.saveDraft(key, files))
    this.rememberDraft(key, files)
    this.save()
  }

  private rememberDraft(key: string, files: Files | null) {
    const drafts = { ...(this.snap.drafts ?? {}) }
    delete drafts[key]
    if (files) drafts[key] = files
    this.snap.drafts = Object.fromEntries(Object.entries(drafts).slice(-KEEP_DRAFTS))
  }

  // ───────────── projects ─────────────

  listProjects() {
    return this.read(() => this.inner.listProjects(), () => this.snap.projects, (v) => { this.snap.projects = v })
  }

  getProject(id: string) {
    return this.read(() => this.inner.getProject(id), () => this.snap.projectFiles?.[id], (p) => { if (p) this.rememberProject(p) })
  }

  private rememberProject(p: Project) {
    const all = { ...(this.snap.projectFiles ?? {}) }
    delete all[p.id]
    all[p.id] = p
    this.snap.projectFiles = Object.fromEntries(Object.entries(all).slice(-KEEP_PROJECTS))
  }

  async createProject(input: NewProjectInput) {
    const p = await this.inner.createProject(input).catch(needsConnection('Creating a project'))
    this.rememberProject(p)
    this.save()
    return p
  }

  async updateProject(id: string, patch: { name?: string; files?: Files }): Promise<Project> {
    let updated: Project | null = null
    const how = await this.writeOrQueue({ kind: 'project', id, patch }, async () => { updated = await this.inner.updateProject(id, patch) })
    if (how === 'sent' && updated) {
      this.rememberProject(updated)
      this.save()
      return updated
    }
    const cached = this.snap.projectFiles?.[id]
    if (!cached) {
      this.data.queue = this.data.queue.filter((o) => !(o.kind === 'project' && o.id === id))
      this.save()
      this.refreshCounts()
      throw new OfflineError("You're offline, and this project isn't stored on this device yet.")
    }
    const name = patch.name !== undefined ? validateProjectName(patch.name) : null
    if (name && !name.ok) throw new RepositoryError(name.error)
    const next: Project = { ...cached, ...(name?.ok ? { name: name.value } : {}), ...(patch.files ? { files: patch.files } : {}), updatedAt: this.now().toISOString() }
    this.rememberProject(next)
    if (this.snap.projects) this.snap.projects = this.snap.projects.map((s) => (s.id === id ? { ...s, name: next.name, updatedAt: next.updatedAt } : s))
    this.save()
    return next
  }

  async duplicateProject(id: string) {
    const p = await this.inner.duplicateProject(id).catch(needsConnection('Duplicating a project'))
    this.rememberProject(p)
    this.save()
    return p
  }

  async deleteProject(id: string) {
    await this.inner.deleteProject(id).catch(needsConnection('Deleting a project'))
    if (this.snap.projectFiles) delete this.snap.projectFiles[id]
    if (this.snap.projects) this.snap.projects = this.snap.projects.filter((p) => p.id !== id)
    this.save()
  }

  // ───────────── Copilot (needs the internet anyway) ─────────────

  async getConversation(key: string): Promise<ChatTurn[]> {
    try {
      return await this.inner.getConversation(key)
    } catch (e) {
      if (e instanceof OfflineError) return []
      throw e
    }
  }
  appendConversation(key: string, turns: ChatTurn[], title: string) { return this.inner.appendConversation(key, turns, title) }
  clearConversation(key: string) { return this.inner.clearConversation(key) }

  // ───────────── settings, reset, import ─────────────

  getSettings() {
    return this.read(() => this.inner.getSettings(), () => this.snap.settings, (v) => { this.snap.settings = v })
  }

  async updateSettings(patch: Partial<PlayerSettings>): Promise<PlayerSettings> {
    let saved: PlayerSettings | null = null
    await this.writeOrQueue({ kind: 'settings', patch }, async () => { saved = await this.inner.updateSettings(patch) })
    const next: PlayerSettings = saved ?? { ...(this.snap.settings ?? { reduceMotion: false, ambientEffects: true }), ...patch }
    this.snap.settings = next
    this.save()
    return next
  }

  async resetAll() {
    await this.inner.resetAll().catch(needsConnection('Resetting your account'))
    this.data = { v: 1, snapshot: {}, queue: [] }
    this.save()
    this.refreshCounts()
  }

  importGuestProgress(save: { missions: unknown[]; bosses: string[] }) {
    return this.inner.importGuestProgress(save)
  }

  // ───────────── storage ─────────────

  private load(): Stored {
    try {
      const raw = this.storage.getItem(offlineKey(this.userId))
      const parsed = raw ? (JSON.parse(raw) as Stored) : null
      if (parsed?.v === 1 && Array.isArray(parsed.queue) && parsed.snapshot && typeof parsed.snapshot === 'object') return parsed
    } catch { /* unreadable: start fresh */ }
    return { v: 1, snapshot: {}, queue: [] }
  }

  private save() {
    const key = offlineKey(this.userId)
    try {
      this.storage.setItem(key, JSON.stringify(this.data))
    } catch {
      // storage full: keep the queue (it holds unsynced work) and drop the bulky caches
      this.snap.drafts = {}
      this.snap.projectFiles = {}
      try { this.storage.setItem(key, JSON.stringify(this.data)) } catch { /* nothing more we can do */ }
    }
  }

  /** On sign-out: forget the cached copy of the account on this device, but keep unsynced work for the next sign-in. */
  static forgetSnapshot(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, userId: string) {
    try {
      const raw = storage.getItem(offlineKey(userId))
      const queue = raw ? ((JSON.parse(raw) as Stored).queue ?? []) : []
      if (queue.length) storage.setItem(offlineKey(userId), JSON.stringify({ v: 1, snapshot: {}, queue }))
      else storage.removeItem(offlineKey(userId))
    } catch { /* storage unavailable */ }
  }
}

function needsConnection(what: string) {
  return (e: unknown): never => {
    if (e instanceof OfflineError) throw new OfflineError(`You're offline. ${what} needs a connection.`)
    throw e
  }
}

function describeDrop(op: Op, e: unknown): string {
  const why = e instanceof Error ? e.message : 'refused'
  switch (op.kind) {
    case 'event': return `A result from offline play wasn't accepted: ${why}`
    case 'project': return `An offline change to a project couldn't be saved: ${why}`
    case 'draft': return `An offline draft couldn't be saved: ${why}`
    default: return `An offline change couldn't be saved: ${why}`
  }
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

function localTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}
