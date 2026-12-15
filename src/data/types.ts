/** Domain records shared by every repository implementation. */
export interface PlayerProfile {
  id: string
  nickname: string
  characterId: string
  /** XP and coins are read-only to the client: only the game engine/server awards them. */
  xp: number
  coins: number
  streak: { current: number; best: number; lastActiveDay: string | null }
  createdAt: string
  updatedAt: string
}

export interface PlayerNotification {
  id: string
  kind: 'system' | 'achievement' | 'reward' | 'quest'
  title: string
  body: string
  createdAt: string
  read: boolean
}

export interface PlayerSettings {
  reduceMotion: boolean
  ambientEffects: boolean
}

export interface NewProfileInput {
  nickname: string
  characterId: string
}

/** The only profile fields a player may change directly. */
export type ProfilePatch = Partial<Pick<PlayerProfile, 'nickname' | 'characterId'>>

/** Completion state. Written only by the game engine (Phase 3) and verified server-side (Phase 7). */
export interface PlayerProgress {
  missions: Record<string, { completedAt: string; assisted: boolean; score?: number }>
  bossesDefeated: Record<string, string> // worldId -> ISO date
}

export type ActivityKind = 'joined' | 'character' | 'rename' | 'mission' | 'boss' | 'achievement'

export interface ActivityEvent {
  id: string
  kind: ActivityKind
  label: string
  createdAt: string
}
