import type { ActivityEvent, NewProfileInput, PlayerProgress, PlayerNotification, PlayerProfile, PlayerSettings, ProfilePatch } from './types'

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
  /** Newest first. */
  listActivity(limit?: number): Promise<ActivityEvent[]>
  getSettings(): Promise<PlayerSettings>
  updateSettings(patch: Partial<PlayerSettings>): Promise<PlayerSettings>
  /** Deletes every record for this player on this device. */
  resetAll(): Promise<void>
}

export class RepositoryError extends Error {}
