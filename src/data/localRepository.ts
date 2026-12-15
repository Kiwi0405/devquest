import { isCharacterId } from '@/features/characters/characters'
import { validateNickname } from '@/lib/validation'
import { RepositoryError, type Repository } from './repository'
import type { ActivityEvent, ActivityKind, NewProfileInput, PlayerProgress, PlayerNotification, PlayerProfile, PlayerSettings, ProfilePatch } from './types'

const KEY = 'devquest:v1'

interface Store {
  version: 1
  profile: PlayerProfile | null
  notifications: PlayerNotification[]
  settings: PlayerSettings
  progress: PlayerProgress
  activity: ActivityEvent[]
}

const MAX_ACTIVITY = 200

const DEFAULT_SETTINGS: PlayerSettings = { reduceMotion: false, ambientEffects: true }
const emptyProgress = (): PlayerProgress => ({ missions: {}, bossesDefeated: {} })
const empty = (): Store => ({ version: 1, profile: null, notifications: [], settings: { ...DEFAULT_SETTINGS }, progress: emptyProgress(), activity: [] })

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

  async listActivity(limit = 20) {
    return this.read().activity.slice(0, limit)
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
  }
}
