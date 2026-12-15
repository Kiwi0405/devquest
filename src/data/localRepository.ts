import { isCharacterId } from '@/features/characters/characters'
import { validateNickname } from '@/lib/validation'
import { RepositoryError, type Repository } from './repository'
import type { NewProfileInput, PlayerNotification, PlayerProfile, PlayerSettings, ProfilePatch } from './types'

const KEY = 'devquest:v1'

interface Store {
  version: 1
  profile: PlayerProfile | null
  notifications: PlayerNotification[]
  settings: PlayerSettings
}

const DEFAULT_SETTINGS: PlayerSettings = { reduceMotion: false, ambientEffects: true }
const empty = (): Store => ({ version: 1, profile: null, notifications: [], settings: { ...DEFAULT_SETTINGS } })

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
      }
    } catch {
      return empty() // corrupt data: start fresh rather than crash the app
    }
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
      next.nickname = nick.value
    }
    if (patch.characterId !== undefined) {
      if (!isCharacterId(patch.characterId)) throw new RepositoryError('Unknown character.')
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
