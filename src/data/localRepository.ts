import { isCharacterId } from '@/features/characters/characters'
import { codeSize, MAX_PROJECT_CHARS, MAX_PROJECTS, PROJECT_NAME_MAX, validateNickname, validateProjectName } from '@/lib/validation'
import type { Files } from '@/curriculum/content'
import { WORLDS } from '@/curriculum/worlds'
import { dailyFor, dayKey, type DailyState } from '@/game/dailyQuests'
import { applyEvent, GameRuleError, locateMission, type GameEvent, type LedgerEntry, type Reward } from '@/game/engine'
import { bossAvailable, isWorldUnlocked, missionState } from '@/game/progress'
import { RepositoryError, type Repository } from './repository'
import { PROJECT_TEMPLATES, type NewProjectInput, type Project, type ProjectSummary } from './types'
import type { ActivityEvent, ActivityKind, NewProfileInput, PlayerProgress, PlayerNotification, PlayerProfile, PlayerRecords, PlayerSettings, ProfilePatch } from './types'

const KEY = 'devquest:v1'
const DRAFTS_KEY = 'devquest:drafts:v1'
const MAX_DRAFT_CHARS = 100_000
const PROJECTS_KEY = 'devquest:projects:v1'

interface Store {
  version: 1
  profile: PlayerProfile | null
  notifications: PlayerNotification[]
  settings: PlayerSettings
  progress: PlayerProgress
  activity: ActivityEvent[]
  achievements: Record<string, string>
  skills: Record<string, string>
  daily: DailyState | null
  ledger: LedgerEntry[]
}

const MAX_NOTIFICATIONS = 100
const isRecord = (v: unknown): v is Record<string, string> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)

const MAX_ACTIVITY = 200

const DEFAULT_SETTINGS: PlayerSettings = { reduceMotion: false, ambientEffects: true }
const emptyProgress = (): PlayerProgress => ({ missions: {}, bossesDefeated: {} })
const empty = (): Store => ({ version: 1, profile: null, notifications: [], settings: { ...DEFAULT_SETTINGS }, progress: emptyProgress(), activity: [], achievements: {}, skills: {}, daily: null, ledger: [] })

function uuid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

/** Device-local repository backed by a Storage object (localStorage in the browser). */
export class LocalRepository implements Repository {
  private readonly storage: Storage
  constructor(storage: Storage) {
    this.storage = storage
  }

  private read(): Store {
    try {
      const raw = this.storage.getItem(KEY)
      if (!raw) return empty()
      const parsed = JSON.parse(raw) as Partial<Store>
      if (parsed.version !== 1) return empty()
      return {
        version: 1,
        profile: parsed.profile ?? null,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        progress: {
          missions: parsed.progress?.missions && typeof parsed.progress.missions === 'object' ? parsed.progress.missions : {},
          bossesDefeated: parsed.progress?.bossesDefeated && typeof parsed.progress.bossesDefeated === 'object' ? parsed.progress.bossesDefeated : {},
        },
        activity: Array.isArray(parsed.activity) ? parsed.activity : [],
        achievements: isRecord(parsed.achievements) ? parsed.achievements : {},
        skills: isRecord(parsed.skills) ? parsed.skills : {},
        daily: parsed.daily && typeof parsed.daily.day === 'string' && Array.isArray(parsed.daily.quests) ? parsed.daily : null,
        ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      }
    } catch {
      return empty() // corrupt data: start fresh rather than crash the app
    }
  }

  private log(store: Store, kind: ActivityKind, label: string) {
    store.activity.unshift({ id: uuid(), kind, label, createdAt: new Date().toISOString() })
    store.activity.length = Math.min(store.activity.length, MAX_ACTIVITY)
  }

  private write(store: Store) {
    this.storage.setItem(KEY, JSON.stringify(store))
  }

  async getProfile() {
    return this.read().profile
  }

  async createProfile(input: NewProfileInput) {
    const nick = validateNickname(input.nickname)
    if (!nick.ok) throw new RepositoryError(nick.error)
    if (!isCharacterId(input.characterId)) throw new RepositoryError('Unknown character.')
    const store = this.read()
    if (store.profile) throw new RepositoryError('A profile already exists on this device.')
    const now = new Date().toISOString()
    store.profile = {
      id: uuid(), nickname: nick.value, characterId: input.characterId,
      xp: 0, coins: 0, streak: { current: 0, best: 0, lastActiveDay: null },
      createdAt: now, updatedAt: now,
    }
    store.notifications.unshift({
      id: uuid(), kind: 'system', read: false, createdAt: now,
      title: `Welcome to DevQuest, ${nick.value}`,
      body: 'Your journey starts in Foundation Forest. Complete missions to earn XP and unlock new worlds.',
    })
    this.log(store, 'joined', `Joined DevQuest as ${nick.value}`)
    this.write(store)
    return store.profile
  }

  async updateProfile(patch: ProfilePatch) {
    const store = this.read()
    if (!store.profile) throw new RepositoryError('No profile yet.')
    const next = { ...store.profile }
    if (patch.nickname !== undefined) {
      const nick = validateNickname(patch.nickname)
      if (!nick.ok) throw new RepositoryError(nick.error)
      if (nick.value !== next.nickname) this.log(store, 'rename', `Renamed to ${nick.value}`)
      next.nickname = nick.value
    }
    if (patch.characterId !== undefined) {
      if (!isCharacterId(patch.characterId)) throw new RepositoryError('Unknown character.')
      if (patch.characterId !== next.characterId) this.log(store, 'character', `Switched character to ${patch.characterId[0].toUpperCase()}${patch.characterId.slice(1)}`)
      next.characterId = patch.characterId
    }
    next.updatedAt = new Date().toISOString()
    store.profile = next
    this.write(store)
    return next
  }

  async listNotifications() {
    return this.read().notifications
  }

  async markAllNotificationsRead() {
    const store = this.read()
    store.notifications = store.notifications.map((n) => ({ ...n, read: true }))
    this.write(store)
  }

  async getProgress() {
    return this.read().progress
  }

  async getRecords(): Promise<PlayerRecords> {
    const store = this.read()
    return { achievements: store.achievements, skills: store.skills, daily: dailyFor(store.daily, dayKey(new Date())), ledger: store.ledger }
  }

  private notify(store: Store, kind: PlayerNotification['kind'], title: string, body: string) {
    store.notifications.unshift({ id: uuid(), kind, title, body, read: false, createdAt: new Date().toISOString() })
    store.notifications.length = Math.min(store.notifications.length, MAX_NOTIFICATIONS)
  }

  async recordEvent(event: GameEvent): Promise<Reward[]> {
    const store = this.read()
    if (!store.profile) throw new RepositoryError('No profile yet.')

    // Gatekeeping: the same rules the server will enforce in Phase 7.
    if (event.type === 'mission-complete') {
      const loc = locateMission(event.missionId)
      if (!loc) throw new RepositoryError('Unknown mission.')
      if (!isWorldUnlocked(WORLDS, loc.world.id, store.progress)) throw new RepositoryError('That world is still locked.')
      if (missionState(loc.world, event.missionId, store.progress) === 'locked') throw new RepositoryError('Finish the previous mission first.')
      if (event.score !== undefined && !(event.score >= 0 && event.score <= 1)) throw new RepositoryError('Invalid score.')
    } else {
      const world = WORLDS.find((w) => w.id === event.worldId)
      if (!world) throw new RepositoryError('Unknown boss.')
      if (!isWorldUnlocked(WORLDS, world.id, store.progress) || !bossAvailable(world, store.progress)) throw new RepositoryError('Clear every mission in this world before facing its boss.')
    }

    let result
    try {
      result = applyEvent(
        { profile: store.profile, progress: store.progress, achievements: store.achievements, skills: store.skills, daily: store.daily, ledger: store.ledger },
        event, new Date(), uuid,
      )
    } catch (e) {
      throw new RepositoryError(e instanceof GameRuleError ? e.message : 'Could not record that.')
    }
    Object.assign(store, result.state)

    const firstTime = !result.rewards.some((r) => r.kind === 'practice')
    if (firstTime) {
      if (event.type === 'mission-complete') this.log(store, 'mission', `Completed “${locateMission(event.missionId)!.mission.title}”`)
      else this.log(store, 'boss', `Defeated ${WORLDS.find((w) => w.id === event.worldId)!.boss.name}`)
    }
    for (const r of result.rewards) {
      if (r.kind === 'achievement') {
        this.log(store, 'achievement', `Unlocked “${r.name}”`)
        this.notify(store, 'achievement', `Achievement unlocked: ${r.name}`, 'Check your Achievements page for the coins you earned.')
      } else if (r.kind === 'skill') {
        this.log(store, 'skill', `Proved the ${r.name} skill`)
      } else if (r.kind === 'level') {
        this.log(store, 'level', `Reached level ${r.level}`)
        this.notify(store, 'reward', `Level ${r.level}!`, 'Keep going: new ranks unlock character evolutions.')
      } else if (r.kind === 'rank') {
        this.notify(store, 'reward', `New rank: ${r.name}`, 'Your character has evolved.')
      } else if (r.kind === 'unlock') {
        this.notify(store, 'system', `${r.name} unlocked`, 'A new world is open on the map.')
      } else if (r.kind === 'quest') {
        this.notify(store, 'quest', `Daily quest complete: ${r.title}`, 'Coins added to your wallet.')
      }
    }
    this.write(store)
    return result.rewards
  }

  async listActivity(limit = 20) {
    return this.read().activity.slice(0, limit)
  }

  private readDrafts(): Record<string, Files> {
    try {
      const parsed = JSON.parse(this.storage.getItem(DRAFTS_KEY) ?? '{}')
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch {
      return {}
    }
  }

  async getDraft(key: string) {
    const d = this.readDrafts()[key]
    if (!d || typeof d.html !== 'string' || typeof d.css !== 'string') return null
    return typeof d.js === 'string' ? { html: d.html, css: d.css, js: d.js } : { html: d.html, css: d.css }
  }

  async saveDraft(key: string, files: Files | null) {
    const drafts = this.readDrafts()
    if (files === null) delete drafts[key]
    else {
      if (files.html.length + files.css.length + (files.js?.length ?? 0) > MAX_DRAFT_CHARS) throw new RepositoryError('This code is too large to save as a draft.')
      drafts[key] = typeof files.js === 'string' ? { html: files.html, css: files.css, js: files.js } : { html: files.html, css: files.css }
    }
    try {
      this.storage.setItem(DRAFTS_KEY, JSON.stringify(drafts))
    } catch {
      throw new RepositoryError('Device storage is full, so the draft was not saved.')
    }
  }

  private readProjects(): Project[] {
    try {
      const parsed: unknown = JSON.parse(this.storage.getItem(PROJECTS_KEY) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter(isProject) : []
    } catch {
      return []
    }
  }

  private writeProjects(projects: Project[]) {
    try {
      this.storage.setItem(PROJECTS_KEY, JSON.stringify(projects))
    } catch {
      throw new RepositoryError('Device storage is full, so the project was not saved.')
    }
  }

  private findProject(projects: Project[], id: string): Project {
    const project = projects.find((p) => p.id === id)
    if (!project) throw new RepositoryError('That project no longer exists.')
    return project
  }

  async listProjects(): Promise<ProjectSummary[]> {
    return this.readProjects()
      .map(({ files, ...meta }) => ({ ...meta, size: codeSize(files) }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async getProject(id: string) {
    return this.readProjects().find((p) => p.id === id) ?? null
  }

  async createProject(input: NewProjectInput) {
    const name = validateProjectName(input.name)
    if (!name.ok) throw new RepositoryError(name.error)
    if (!PROJECT_TEMPLATES.includes(input.template)) throw new RepositoryError('Unknown template.')
    const files = cleanFiles(input.files)
    const projects = this.readProjects()
    if (projects.length >= MAX_PROJECTS) throw new RepositoryError(`You can keep up to ${MAX_PROJECTS} projects. Delete one to make room.`)
    const now = new Date().toISOString()
    const project: Project = { id: uuid(), name: name.value, template: input.template, files, createdAt: now, updatedAt: now }
    this.writeProjects([...projects, project])
    return project
  }

  async updateProject(id: string, patch: { name?: string; files?: Files }) {
    const projects = this.readProjects()
    const project = { ...this.findProject(projects, id) }
    if (patch.name !== undefined) {
      const name = validateProjectName(patch.name)
      if (!name.ok) throw new RepositoryError(name.error)
      project.name = name.value
    }
    if (patch.files !== undefined) project.files = cleanFiles(patch.files)
    project.updatedAt = new Date().toISOString()
    this.writeProjects(projects.map((p) => (p.id === id ? project : p)))
    return project
  }

  async duplicateProject(id: string) {
    const original = this.findProject(this.readProjects(), id)
    const base = `${original.name} (copy)`
    return this.createProject({ name: base.slice(0, PROJECT_NAME_MAX), template: original.template, files: original.files })
  }

  async deleteProject(id: string) {
    const projects = this.readProjects()
    this.findProject(projects, id)
    this.writeProjects(projects.filter((p) => p.id !== id))
  }

  async getSettings() {
    return this.read().settings
  }

  async updateSettings(patch: Partial<PlayerSettings>) {
    const store = this.read()
    store.settings = {
      reduceMotion: typeof patch.reduceMotion === 'boolean' ? patch.reduceMotion : store.settings.reduceMotion,
      ambientEffects: typeof patch.ambientEffects === 'boolean' ? patch.ambientEffects : store.settings.ambientEffects,
    }
    this.write(store)
    return store.settings
  }

  async resetAll() {
    this.storage.removeItem(KEY)
    this.storage.removeItem(DRAFTS_KEY)
    this.storage.removeItem(PROJECTS_KEY)
  }
}

function cleanFiles(files: Files): Files {
  if (!files || typeof files.html !== 'string' || typeof files.css !== 'string' || (files.js !== undefined && typeof files.js !== 'string')) {
    throw new RepositoryError('Those files are not valid.')
  }
  const clean = { html: files.html, css: files.css, js: files.js ?? '' }
  if (codeSize(clean) > MAX_PROJECT_CHARS) throw new RepositoryError(`A project can hold up to ${MAX_PROJECT_CHARS.toLocaleString('en')} characters of code.`)
  return clean
}

function isProject(v: unknown): v is Project {
  if (!v || typeof v !== 'object') return false
  const p = v as Project
  return typeof p.id === 'string' && typeof p.name === 'string' && typeof p.createdAt === 'string' && typeof p.updatedAt === 'string'
    && PROJECT_TEMPLATES.includes(p.template) && !!p.files && typeof p.files.html === 'string' && typeof p.files.css === 'string' && typeof p.files.js === 'string'
}
