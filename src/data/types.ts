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
