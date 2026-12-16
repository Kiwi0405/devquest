import type { Files } from '@/curriculum/content'
import type { GameEvent, Reward } from '@/game/engine'
import type { ActivityEvent, NewProjectInput, PlayerRecords, NewProfileInput, Project, ProjectSummary, PlayerProgress, PlayerNotification, PlayerProfile, PlayerSettings, ProfilePatch } from './types'

/**
 * Persistence boundary. UI code talks only to this interface.
 * - LocalRepository: device storage; used before accounts exist and as the offline cache.
 * - SupabaseRepository (Phase 7): the source of truth, with RLS and server-side XP awards.
 */
export interface Repository {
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
   * the rewards. Locked or unknown missions are rejected. In Phase 7 this becomes a server call
   * that re-verifies the submission before awarding anything.
   */
  recordEvent(event: GameEvent): Promise<Reward[]>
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
  getSettings(): Promise<PlayerSettings>
  updateSettings(patch: Partial<PlayerSettings>): Promise<PlayerSettings>
  /** Deletes every record for this player on this device. */
  resetAll(): Promise<void>
}

export class RepositoryError extends Error {}
