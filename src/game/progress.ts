import type { PlayerProgress } from '@/data/types'
import { allMissions } from '@/curriculum/worlds'
import type { Chapter, MissionOutline, World } from '@/curriculum/types'

/**
 * Progress rules. Worlds unlock only by *demonstrated* skill: defeating the previous
 * world's boss (a practical build), never by watching lessons or spending coins.
 */
/** The world whose boss opens `world` (undefined for the first world). */
export function unlockingWorld(worlds: readonly World[], world: World): World | undefined {
  if (world.unlockAfter) return worlds.find((w) => w.id === world.unlockAfter)
  const index = worlds.findIndex((w) => w.id === world.id)
  return index > 0 ? worlds[index - 1] : undefined
}

export function isWorldUnlocked(worlds: readonly World[], worldId: string, progress: PlayerProgress): boolean {
  const index = worlds.findIndex((w) => w.id === worldId)
  if (index < 0) return false
  const gate = unlockingWorld(worlds, worlds[index])
  return !gate || Boolean(progress.bossesDefeated[gate.id])
}

export interface WorldStats {
  missionsDone: number
  missionsTotal: number
  chaptersDone: number
  chaptersTotal: number
  bossDefeated: boolean
  /** 0..1. Missions count for 90%, the boss for the final 10%. */
  ratio: number
}

export function chapterDone(chapter: Chapter, progress: PlayerProgress): boolean {
  return chapter.missions.length > 0 && chapter.missions.every((m) => progress.missions[m.id])
}

export function worldStats(world: World, progress: PlayerProgress): WorldStats {
  const missions = allMissions(world)
  const missionsDone = missions.filter((m) => progress.missions[m.id]).length
  const bossDefeated = Boolean(progress.bossesDefeated[world.id])
  const missionPart = missions.length ? (missionsDone / missions.length) * 0.9 : 0
  return {
    missionsDone,
    missionsTotal: missions.length,
    chaptersDone: world.chapters.filter((c) => chapterDone(c, progress)).length,
    chaptersTotal: world.chapters.length,
    bossDefeated,
    ratio: bossDefeated ? 1 : missionPart,
  }
}

/**
 * The world the player is working in: the first unlocked world whose boss still stands, preferring one with
 * playable missions over one whose missions aren't written yet.
 */
export function currentWorld(worlds: readonly World[], progress: PlayerProgress): World {
  const open = worlds.filter((w) => isWorldUnlocked(worlds, w.id, progress) && !progress.bossesDefeated[w.id])
  return open.find((w) => allMissions(w).length > 0) ?? open[0] ?? worlds[worlds.length - 1]
}

export interface NextStep {
  chapter: Chapter
  mission: MissionOutline | null // null = chapter has no authored missions yet
}

/** First chapter with an unfinished mission (or no authored missions yet). Null when only the boss remains. */
export function nextStep(world: World, progress: PlayerProgress): NextStep | null {
  for (const chapter of world.chapters) {
    if (chapter.missions.length === 0) return { chapter, mission: null }
    const mission = chapter.missions.find((m) => !progress.missions[m.id])
    if (mission) return { chapter, mission }
  }
  return null
}

export type MissionState = 'completed' | 'available' | 'locked'

/** Missions open in order within a world: each needs the previous one finished. */
export function missionState(world: World, missionId: string, progress: PlayerProgress): MissionState {
  if (progress.missions[missionId]) return 'completed'
  const list = allMissions(world)
  const i = list.findIndex((m) => m.id === missionId)
  if (i < 0) return 'locked'
  return i === 0 || progress.missions[list[i - 1].id] ? 'available' : 'locked'
}

/**
 * The boss opens once every authored mission is cleared. Worlds with authored missions always
 * ship boss content (enforced by missionContent.test.ts), so this also means "playable".
 */
export function bossAvailable(world: World, progress: PlayerProgress): boolean {
  const missions = allMissions(world)
  return missions.length > 0 && missions.every((m) => progress.missions[m.id])
}
