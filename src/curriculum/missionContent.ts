import type { BossContent, MissionContent } from './content'
import { FOREST_STRUCTURE } from './forest/structure'
import { FOREST_STYLE } from './forest/style'
import { FOREST_LAYOUT } from './forest/layout'
import { FOREST_BOSS } from './forest/boss'

/** Every authored mission's playable steps, keyed by mission id. */
export const MISSION_CONTENT: ReadonlyMap<string, MissionContent> = new Map(
  [...FOREST_STRUCTURE, ...FOREST_STYLE, ...FOREST_LAYOUT].map((c) => [c.missionId, c]),
)

export const BOSS_CONTENT: ReadonlyMap<string, BossContent> = new Map([[FOREST_BOSS.worldId, FOREST_BOSS]])

export function getMissionContent(missionId: string): MissionContent | undefined {
  return MISSION_CONTENT.get(missionId)
}

export function getBossContent(worldId: string): BossContent | undefined {
  return BOSS_CONTENT.get(worldId)
}
