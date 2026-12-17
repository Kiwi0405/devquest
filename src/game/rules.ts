import { WORLDS } from '@/curriculum/worlds'
import type { PlayerProgress } from '@/data/types'
import { locateMission, type GameEvent, type Reward } from './engine'
import { bossAvailable, isWorldUnlocked, missionState } from './progress'

/**
 * Gatekeeping shared by the device save (LocalRepository) and the server (the `game` Edge Function):
 * a claim is accepted only if the mission or boss is actually open to this player. Returns an error message, or null.
 */
export function eventError(event: GameEvent, progress: PlayerProgress): string | null {
  if (event.type === 'mission-complete') {
    const loc = locateMission(event.missionId)
    if (!loc) return 'Unknown mission.'
    if (!isWorldUnlocked(WORLDS, loc.world.id, progress)) return 'That world is still locked.'
    if (missionState(loc.world, event.missionId, progress) === 'locked') return 'Finish the previous mission first.'
    if (event.score !== undefined && !(event.score >= 0 && event.score <= 1)) return 'Invalid score.'
    return null
  }
  const world = WORLDS.find((w) => w.id === event.worldId)
  if (!world) return 'Unknown boss.'
  if (!isWorldUnlocked(WORLDS, world.id, progress) || !bossAvailable(world, progress)) return 'Clear every mission in this world before facing its boss.'
  return null
}

export interface JournalEntry { kind: 'mission' | 'boss' | 'achievement' | 'skill' | 'level'; label: string }
export interface NoticeEntry { kind: 'system' | 'achievement' | 'reward' | 'quest'; title: string; body: string }

/** The learning-history entries and notifications that one recorded event produces, oldest first. */
export function journalFor(event: GameEvent, rewards: Reward[]): { activity: JournalEntry[]; notifications: NoticeEntry[] } {
  const activity: JournalEntry[] = []
  const notifications: NoticeEntry[] = []
  if (!rewards.some((r) => r.kind === 'practice')) {
    if (event.type === 'mission-complete') {
      const loc = locateMission(event.missionId)
      if (loc) activity.push({ kind: 'mission', label: `Completed “${loc.mission.title}”` })
    } else {
      const world = WORLDS.find((w) => w.id === event.worldId)
      if (world) activity.push({ kind: 'boss', label: `Defeated ${world.boss.name}` })
    }
  }
  for (const r of rewards) {
    if (r.kind === 'achievement') {
      activity.push({ kind: 'achievement', label: `Unlocked “${r.name}”` })
      notifications.push({ kind: 'achievement', title: `Achievement unlocked: ${r.name}`, body: 'Check your Achievements page for the coins you earned.' })
    } else if (r.kind === 'skill') {
      activity.push({ kind: 'skill', label: `Proved the ${r.name} skill` })
    } else if (r.kind === 'level') {
      activity.push({ kind: 'level', label: `Reached level ${r.level}` })
      notifications.push({ kind: 'reward', title: `Level ${r.level}!`, body: 'Keep going: new ranks unlock character evolutions.' })
    } else if (r.kind === 'rank') {
      notifications.push({ kind: 'reward', title: `New rank: ${r.name}`, body: 'Your character has evolved.' })
    } else if (r.kind === 'unlock') {
      notifications.push({ kind: 'system', title: `${r.name} unlocked`, body: 'A new world is open on the map.' })
    } else if (r.kind === 'quest') {
      notifications.push({ kind: 'quest', title: `Daily quest complete: ${r.title}`, body: 'Coins added to your wallet.' })
    }
  }
  return { activity, notifications }
}
