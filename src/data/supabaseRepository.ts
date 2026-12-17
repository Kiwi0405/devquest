import type { SupabaseClient } from '@supabase/supabase-js'
import type { Files } from '@/curriculum/content'
import { isCharacterId } from '@/features/characters/characters'
import { dailyFor, dayKey, type DailyState } from '@/game/dailyQuests'
import type { GameEvent, LedgerEntry, Reward } from '@/game/engine'
import { codeSize, MAX_PROJECT_CHARS, PROJECT_NAME_MAX, validateNickname, validateProjectName } from '@/lib/validation'
import { OfflineError, RepositoryError, RetryLaterError, SignInRequiredError, type Repository } from './repository'
import {
  CONVERSATION_KEY, MAX_TURN_CHARS, PROJECT_TEMPLATES,
  type ActivityEvent, type ChatTurn, type MissionRecord, type NewProfileInput, type NewProjectInput, type PlayerNotification,
  type PlayerProfile, type PlayerProgress, type PlayerRecords, type PlayerSettings, type ProfilePatch, type Project, type ProjectSummary,
} from './types'

/**
 * The account save (Phase 7): Supabase is the source of truth. Reads go through RLS (a learner sees only their own rows).
 * Cosmetic and personal writes (nickname, character, settings, projects, drafts, conversations) go straight to the tables
 * the database lets learners write. Anything that awards XP, coins or progress goes through the `game` Edge Function.
 */
export class SupabaseRepository implements Repository {
  readonly kind = 'account'
  private readonly sb: SupabaseClient
  readonly userId: string
  constructor(sb: SupabaseClient, userId: string) {
    this.sb = sb
    this.userId = userId
  }

  // ───────────── profile ─────────────

  async getProfile(): Promise<PlayerProfile | null> {
    const { data, error } = await this.sb.from('profiles').select(PROFILE_COLUMNS).eq('id', this.userId).maybeSingle()
    if (error) throw readError(error)
    return data ? toProfile(data as ProfileRow) : null
  }

  async createProfile(input: NewProfileInput): Promise<PlayerProfile> {
    const nick = validateNickname(input.nickname)
    if (!nick.ok) throw new RepositoryError(nick.error)
    if (!isCharacterId(input.characterId)) throw new RepositoryError('Unknown character.')
    const { data, error } = await this.sb.from('profiles').insert({ nickname: nick.value, character_id: input.characterId }).select(PROFILE_COLUMNS).single()
    if (error) throw error.code === '23505' ? new RepositoryError('This account already has a character.') : writeError(error)
    return toProfile(data as ProfileRow)
  }

  async updateProfile(patch: ProfilePatch): Promise<PlayerProfile> {
    const row: Record<string, string> = {}
    if (patch.nickname !== undefined) {
      const nick = validateNickname(patch.nickname)
      if (!nick.ok) throw new RepositoryError(nick.error)
      row.nickname = nick.value
    }
    if (patch.characterId !== undefined) {
      if (!isCharacterId(patch.characterId)) throw new RepositoryError('Unknown character.')
      row.character_id = patch.characterId
    }
    const { data, error } = await this.sb.from('profiles').update(row).eq('id', this.userId).select(PROFILE_COLUMNS).single()
    if (error) throw writeError(error)
    return toProfile(data as ProfileRow)
  }

  // ───────────── notifications, progress, records ─────────────

  async listNotifications(): Promise<PlayerNotification[]> {
    const { data, error } = await this.sb.from('notifications').select('id, kind, title, body, read, created_at').order('created_at', { ascending: false }).limit(100)
    if (error) throw readError(error)
    return (data ?? []).map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, read: n.read, createdAt: n.created_at }))
  }

  async markAllNotificationsRead() {
    const { error } = await this.sb.from('notifications').update({ read: true }).eq('user_id', this.userId).eq('read', false)
    if (error) throw writeError(error)
  }

  async getProgress(): Promise<PlayerProgress> {
    const [m, b] = await Promise.all([
      this.sb.from('mission_progress').select('mission_id, completed_at, assisted, hints_used, solution_viewed, copilot_used, score'),
      this.sb.from('boss_defeats').select('world_id, defeated_at'),
    ])
    if (m.error) throw readError(m.error)
    if (b.error) throw readError(b.error)
    const missions: Record<string, MissionRecord> = {}
    for (const r of m.data ?? []) {
      missions[r.mission_id] = {
        completedAt: r.completed_at, assisted: r.assisted, hintsUsed: r.hints_used, solutionViewed: r.solution_viewed,
        ...(r.copilot_used ? { copilotUsed: true } : {}), ...(r.score !== null ? { score: r.score } : {}),
      }
    }
    return { missions, bossesDefeated: Object.fromEntries((b.data ?? []).map((r) => [r.world_id, r.defeated_at])) }
  }

  async getRecords(): Promise<PlayerRecords> {
    const [a, s, d, x, c] = await Promise.all([
      this.sb.from('user_achievements').select('achievement_id, unlocked_at'),
      this.sb.from('user_skills').select('chapter_id, proven_at'),
      this.sb.from('daily_quests').select('day, quests').maybeSingle(),
      this.sb.from('xp_transactions').select('id, amount, reason, created_at').order('created_at', { ascending: false }).limit(250),
      this.sb.from('coin_transactions').select('id, amount, reason, created_at').order('created_at', { ascending: false }).limit(250),
    ])
    for (const r of [a, s, d, x, c]) if (r.error) throw readError(r.error)
    const ledger: LedgerEntry[] = [
      ...(x.data ?? []).map((e) => ({ id: e.id, at: e.created_at, currency: 'xp' as const, amount: e.amount, reason: e.reason })),
      ...(c.data ?? []).map((e) => ({ id: e.id, at: e.created_at, currency: 'coins' as const, amount: e.amount, reason: e.reason })),
    ].sort((p, q) => q.at.localeCompare(p.at))
    const stored = d.data ? ({ day: d.data.day, quests: d.data.quests } as DailyState) : null
    return {
      achievements: Object.fromEntries((a.data ?? []).map((r) => [r.achievement_id, r.unlocked_at])),
      skills: Object.fromEntries((s.data ?? []).map((r) => [r.chapter_id, r.proven_at])),
      daily: dailyFor(stored, dayKey(new Date())),
      ledger,
    }
  }

  async recordEvent(event: GameEvent, options: { files?: Files } = {}): Promise<Reward[]> {
    const data = await this.callGame({ action: 'record', event, files: options.files ?? null, timeZone: timeZone() }, 'Your code is kept as a draft.')
    return (data.rewards ?? []) as Reward[]
  }

  /** Brings a guest save from this device into this (new) account: the server replays it through the same rules. */
  async importGuestProgress(save: { missions: unknown[]; bosses: string[] }): Promise<{ imported: number; skipped: number }> {
    if (save.missions.length === 0 && save.bosses.length === 0) return { imported: 0, skipped: 0 }
    const data = await this.callGame({ action: 'import', missions: save.missions, bosses: save.bosses, timeZone: timeZone() }, 'Your guest save is still on this device.')
    return { imported: Number(data.imported ?? 0), skipped: Number(data.skipped ?? 0) }
  }

  /** `kept` tells the learner what is safe when the call fails. */
  /**
   * Confirms the signed-in session this save belongs to is ready. Right after reconnecting, supabase-js may still be
   * retrying a token refresh and reports "no session" meanwhile; requests sent then would carry only the public key and
   * be refused. Offline sync calls this before reading or sending anything.
   */
  async ensureSession(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new OfflineError("You're offline.")
    const { data, error } = await this.sb.auth.getSession()
    if (data.session?.user.id === this.userId) return
    if (error && offline(error)) throw new OfflineError("Couldn't reach DevQuest's server. Check your connection and try again.")
    throw new SignInRequiredError('Your sign-in needs refreshing before DevQuest can save to your account. Your work is kept on this device.')
  }

  private async callGame(body: Record<string, unknown>, kept: string): Promise<Record<string, unknown>> {
    await this.ensureSession()
    const { data, error } = await this.sb.functions.invoke('game', { body })
    if (!error) return data as Record<string, unknown>
    const ctx = (error as { context?: unknown }).context
    if (ctx instanceof Response) {
      let message = ''
      try { message = String(((await ctx.clone().json()) as { message?: unknown }).message ?? '') } catch { /* not JSON */ }
      if (ctx.status === 404) throw new RepositoryError(`DevQuest's game server isn't deployed yet, so progress can't be saved to your account. ${kept}`)
      let code = ''
      try { code = String(((await ctx.clone().json()) as { error?: unknown }).error ?? '') } catch { /* not JSON */ }
      if (ctx.status === 401) throw new SignInRequiredError(message || `Sign in again to save to your account. ${kept}`)
      if (ctx.status === 429 || ctx.status >= 500 || code === 'busy') throw new RetryLaterError(message || `The game server is busy (${ctx.status}). Try again in a minute.`)
      throw new RepositoryError(message || `The game server answered ${ctx.status}. Try again.`)
    }
    throw new OfflineError(`Couldn't reach DevQuest's server. Check your connection and try again. ${kept}`)
  }

  async listActivity(limit = 20): Promise<ActivityEvent[]> {
    const { data, error } = await this.sb.from('activity').select('id, kind, label, created_at').order('created_at', { ascending: false }).limit(limit)
    if (error) throw readError(error)
    return (data ?? []).map((a) => ({ id: a.id, kind: a.kind, label: a.label, createdAt: a.created_at }))
  }

  // ───────────── saved code ─────────────

  async getDraft(key: string): Promise<Files | null> {
    const { data, error } = await this.sb.from('code_drafts').select('files').eq('key', key).maybeSingle()
    if (error) throw readError(error)
    return data ? cleanFiles(data.files as Files, Infinity) : null
  }

  async saveDraft(key: string, files: Files | null) {
    if (files === null) {
      const { error } = await this.sb.from('code_drafts').delete().eq('key', key)
      if (error) throw writeError(error)
      return
    }
    if (codeSize(files) > 100_000) throw new RepositoryError('This code is too large to save as a draft.')
    const { error } = await this.sb.from('code_drafts').upsert({ key, files: cleanFiles(files, 100_000) }, { onConflict: 'user_id,key' })
    if (error) throw writeError(error)
  }

  // ───────────── projects ─────────────

  async listProjects(): Promise<ProjectSummary[]> {
    const { data, error } = await this.sb.from('projects').select('id, name, template, files, created_at, updated_at').order('updated_at', { ascending: false })
    if (error) throw readError(error)
    return (data ?? []).map((p) => {
      const { files, ...meta } = toProject(p as ProjectRow)
      return { ...meta, size: codeSize(files) }
    })
  }

  async getProject(id: string): Promise<Project | null> {
    if (!UUID.test(id)) return null
    const { data, error } = await this.sb.from('projects').select('id, name, template, files, created_at, updated_at').eq('id', id).maybeSingle()
    if (error) throw readError(error)
    return data ? toProject(data as ProjectRow) : null
  }

  async createProject(input: NewProjectInput): Promise<Project> {
    const name = validateProjectName(input.name)
    if (!name.ok) throw new RepositoryError(name.error)
    if (!PROJECT_TEMPLATES.includes(input.template)) throw new RepositoryError('Unknown template.')
    const files = cleanFiles(input.files, MAX_PROJECT_CHARS)
    const { data, error } = await this.sb.from('projects').insert({ name: name.value, template: input.template, files }).select('id, name, template, files, created_at, updated_at').single()
    if (error) throw writeError(error)
    return toProject(data as ProjectRow)
  }

  async updateProject(id: string, patch: { name?: string; files?: Files }): Promise<Project> {
    const row: Record<string, unknown> = {}
    if (patch.name !== undefined) {
      const name = validateProjectName(patch.name)
      if (!name.ok) throw new RepositoryError(name.error)
      row.name = name.value
    }
    if (patch.files !== undefined) row.files = cleanFiles(patch.files, MAX_PROJECT_CHARS)
    const { data, error } = await this.sb.from('projects').update(row).eq('id', id).select('id, name, template, files, created_at, updated_at').maybeSingle()
    if (error) throw writeError(error)
    if (!data) throw new RepositoryError('That project no longer exists.')
    return toProject(data as ProjectRow)
  }

  async duplicateProject(id: string): Promise<Project> {
    const original = await this.getProject(id)
    if (!original) throw new RepositoryError('That project no longer exists.')
    return this.createProject({ name: `${original.name} (copy)`.slice(0, PROJECT_NAME_MAX), template: original.template, files: original.files })
  }

  async deleteProject(id: string) {
    const { data, error } = await this.sb.from('projects').delete().eq('id', id).select('id')
    if (error) throw writeError(error)
    if (!data?.length) throw new RepositoryError('That project no longer exists.')
  }

  // ───────────── Copilot conversations ─────────────

  async getConversation(key: string): Promise<ChatTurn[]> {
    const { data, error } = await this.sb.from('ai_conversations').select('id, ai_messages(role, content, id)').eq('context_key', key)
      .order('id', { referencedTable: 'ai_messages', ascending: true }).maybeSingle()
    if (error) throw readError(error)
    return ((data?.ai_messages ?? []) as { role: ChatTurn['role']; content: string }[]).map((m) => ({ role: m.role, content: m.content }))
  }

  async appendConversation(key: string, turns: ChatTurn[], title: string) {
    if (!CONVERSATION_KEY.test(key)) throw new RepositoryError('Invalid conversation.')
    const clean = turns.filter((t) => (t.role === 'user' || t.role === 'assistant') && t.content.length > 0)
      .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_TURN_CHARS) }))
    if (!clean.length) return
    let { data: conv, error } = await this.sb.from('ai_conversations').select('id').eq('context_key', key).maybeSingle()
    if (error) throw writeError(error)
    if (!conv) {
      const created = await this.sb.from('ai_conversations').insert({ context_key: key, title: title.slice(0, 120) }).select('id').single()
      if (created.error) {
        // another tab created it first
        const again = await this.sb.from('ai_conversations').select('id').eq('context_key', key).maybeSingle()
        if (again.error || !again.data) throw writeError(created.error)
        conv = again.data
      } else {
        conv = created.data
      }
    }
    ;({ error } = await this.sb.from('ai_messages').insert(clean.map((t) => ({ conversation_id: conv!.id, role: t.role, content: t.content }))))
    if (error) throw writeError(error)
  }

  async clearConversation(key: string) {
    const { error } = await this.sb.from('ai_conversations').delete().eq('context_key', key)
    if (error) throw writeError(error)
  }

  // ───────────── settings and reset ─────────────

  async getSettings(): Promise<PlayerSettings> {
    const { data, error } = await this.sb.from('user_settings').select('reduce_motion, ambient_effects').maybeSingle()
    if (error) throw readError(error)
    return data ? { reduceMotion: data.reduce_motion, ambientEffects: data.ambient_effects } : { reduceMotion: false, ambientEffects: true }
  }

  async updateSettings(patch: Partial<PlayerSettings>): Promise<PlayerSettings> {
    const row: Record<string, boolean> = {}
    if (typeof patch.reduceMotion === 'boolean') row.reduce_motion = patch.reduceMotion
    if (typeof patch.ambientEffects === 'boolean') row.ambient_effects = patch.ambientEffects
    const { data, error } = await this.sb.from('user_settings').update(row).eq('user_id', this.userId).select('reduce_motion, ambient_effects').maybeSingle()
    if (error) throw writeError(error)
    if (!data) throw new RepositoryError('Create your character first.')
    return { reduceMotion: data.reduce_motion, ambientEffects: data.ambient_effects }
  }

  async resetAll() {
    // Deleting the profile removes every game record, project, draft and conversation of this account (cascade).
    const { error } = await this.sb.from('profiles').delete().eq('id', this.userId)
    if (error) throw writeError(error)
  }
}

// ───────────── mapping and errors ─────────────

const PROFILE_COLUMNS = 'id, nickname, character_id, xp, coins, streak_current, streak_best, last_active_day, created_at, updated_at'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface ProfileRow {
  id: string; nickname: string; character_id: string; xp: number; coins: number; streak_current: number; streak_best: number
  last_active_day: string | null; created_at: string; updated_at: string
}
interface ProjectRow { id: string; name: string; template: Project['template']; files: Files; created_at: string; updated_at: string }

function toProfile(r: ProfileRow): PlayerProfile {
  return {
    id: r.id, nickname: r.nickname, characterId: r.character_id, xp: r.xp, coins: r.coins,
    streak: { current: r.streak_current, best: r.streak_best, lastActiveDay: r.last_active_day },
    createdAt: r.created_at, updatedAt: r.updated_at,
  }
}

function toProject(r: ProjectRow): Project {
  return { id: r.id, name: r.name, template: r.template, files: cleanFiles(r.files, Infinity), createdAt: r.created_at, updatedAt: r.updated_at }
}

function cleanFiles(files: Files, max: number): Files & { js: string } {
  if (!files || typeof files.html !== 'string' || typeof files.css !== 'string' || (files.js !== undefined && typeof files.js !== 'string')) {
    throw new RepositoryError('Those files are not valid.')
  }
  const clean = { html: files.html, css: files.css, js: files.js ?? '' }
  if (codeSize(clean) > max) throw new RepositoryError(`A project can hold up to ${max.toLocaleString('en')} characters of code.`)
  return clean
}

function timeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

type PgError = { message: string; code?: string }
const offline = (e: PgError) => /fetch|network|failed to load|load failed/i.test(e.message)

function readError(e: PgError): RepositoryError {
  if (offline(e)) return new OfflineError("Couldn't reach DevQuest's server. Check your connection and try again.")
  return new RepositoryError(`Could not load your save: ${e.message}`)
}

function writeError(e: PgError): RepositoryError {
  if (offline(e)) return new OfflineError("You're offline, so that wasn't saved. Try again when you're back online.")
  // messages raised on purpose by the database (caps) are written for learners
  if (e.code === 'P0001') return new RepositoryError(e.message)
  if (e.code === '23514') return new RepositoryError('That value is not allowed.')
  return new RepositoryError(`That couldn't be saved: ${e.message}`)
}
