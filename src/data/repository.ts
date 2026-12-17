import type { Files } from '@/curriculum/content'
import type { GameEvent, Reward } from '@/game/engine'
import type { ActivityEvent, ChatTurn, NewProjectInput, PlayerRecords, NewProfileInput, Project, ProjectSummary, PlayerProgress, PlayerNotification, PlayerProfile, PlayerSettings, ProfilePatch } from './types'

/**
 * Persistence boundary. UI code talks only to this interface.
 * - LocalRepository: device storage; used before accounts exist and as the offline cache.
 * - SupabaseRepository (Phase 7): the source of truth, with RLS and server-side XP awards.
 */
export interface Repository {
  /** Where this save lives, for honest UI copy. */
  readonly kind: 'device' | 'account'
  getProfile(): Promise<PlayerProfile | null>
  createProfile(input: NewProfileInput): Promise<PlayerProfile>
  updateProfile(patch: ProfilePatch): Promise<PlayerProfile>
  listNotifications(): Promise<PlayerNotification[]>
  markAllNotificationsRead(): Promise<void>
  /** Read-only from the UI; the game engine owns writes. */
  getProgress(): Promise<PlayerProgress>
  getRecords(): Promise<PlayerRecords>
  /**
   * Reports a verified learning event (mission passed, boss defeated). The game engine decides
   * the rewards. Locked or unknown missions are rejected. For accounts this is a call to the `game` Edge Function,
   * which re-checks the rules and decides the rewards server-side; `files` (the code that passed) is kept for audit.
   */
  recordEvent(event: GameEvent, options?: { files?: Files }): Promise<Reward[]>
  /** Newest first. */
  listActivity(limit?: number): Promise<ActivityEvent[]>
  /** Work-in-progress code for a mission step or boss, so nothing is lost on navigation. */
  getDraft(key: string): Promise<Files | null>
  /** Pass null to discard the draft. */
  saveDraft(key: string, files: Files | null): Promise<void>
  /** Code Arena projects, most recently updated first. */
  listProjects(): Promise<ProjectSummary[]>
  getProject(id: string): Promise<Project | null>
  createProject(input: NewProjectInput): Promise<Project>
  updateProject(id: string, patch: { name?: string; files?: Files }): Promise<Project>
  duplicateProject(id: string): Promise<Project>
  deleteProject(id: string): Promise<void>
  /** Copilot conversation saved for a context (a mission step, a boss, an Arena project), oldest first. */
  getConversation(key: string): Promise<ChatTurn[]>
  /** Adds finished turns to a context's conversation (keeps the latest 100). */
  appendConversation(key: string, turns: ChatTurn[], title: string): Promise<void>
  clearConversation(key: string): Promise<void>
  getSettings(): Promise<PlayerSettings>
  updateSettings(patch: Partial<PlayerSettings>): Promise<PlayerSettings>
  /** Deletes this player's character and every record (on this device, or in the account). */
  resetAll(): Promise<void>
}

export class RepositoryError extends Error {}
