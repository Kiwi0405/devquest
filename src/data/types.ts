import type { Files } from '@/curriculum/content'
import type { DailyState } from '@/game/dailyQuests'
import type { LedgerEntry } from '@/game/engine'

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

export interface MissionRecord {
  /** First completion; repeats are practice and never change it. */
  completedAt: string
  /** Any hint, the solution or Copilot was used. Tracked for insight, never penalised. */
  assisted: boolean
  hintsUsed?: number
  solutionViewed?: boolean
  copilotUsed?: boolean
  /** Best quiz score, 0..1. */
  score?: number
}

/** Completion state. Written only by the game engine (Phase 3) and verified server-side (Phase 7). */
export interface PlayerProgress {
  missions: Record<string, MissionRecord>
  bossesDefeated: Record<string, string> // worldId -> ISO date
}

export type ActivityKind = 'joined' | 'character' | 'rename' | 'mission' | 'boss' | 'achievement' | 'skill' | 'level'

export interface ActivityEvent {
  id: string
  kind: ActivityKind
  label: string
  createdAt: string
}

/** Game records owned by the engine: read-only to the UI. */
export interface PlayerRecords {
  /** achievement id → unlocked at */
  achievements: Record<string, string>
  /** chapter id → skill proven at */
  skills: Record<string, string>
  /** Today's quest board (fresh if the stored one is from another day). */
  daily: DailyState
  /** Newest first. */
  ledger: LedgerEntry[]
}

export const PROJECT_TEMPLATES = ['blank', 'dom', 'console', 'canvas'] as const
export type ProjectTemplate = (typeof PROJECT_TEMPLATES)[number]

/** A Code Arena project: the learner's own code, saved on this device (Phase 7: synced to the account). */
export interface Project {
  id: string
  name: string
  template: ProjectTemplate
  files: Files
  createdAt: string
  updatedAt: string
}

export type ProjectSummary = Omit<Project, 'files'> & { /** Characters of code across all files. */ size: number }

export interface NewProjectInput {
  name: string
  template: ProjectTemplate
  files: Files
}

/** One message in a saved Copilot conversation. */
export interface ChatTurn { role: 'user' | 'assistant'; content: string }

export const MAX_CONVERSATION_TURNS = 100
export const MAX_TURN_CHARS = 20_000
/** Conversation keys: letters, digits and : _ . - (matches the database check). */
export const CONVERSATION_KEY = /^[A-Za-z0-9:_.-]{1,120}$/
