import type { BossContent, MissionContent } from './content'
import { FOREST_STRUCTURE } from './forest/structure'
import { FOREST_STYLE } from './forest/style'
import { FOREST_LAYOUT } from './forest/layout'
import { FOREST_BOSS } from './forest/boss'
import { CITY_SYNTAX_LOGIC } from './city/syntaxLogic'
import { CITY_FUNCTIONS_DATA } from './city/functionsData'
import { CITY_DOM } from './city/dom'
import { CITY_ASYNC_STORAGE } from './city/asyncStorage'
import { CITY_BOSS } from './city/boss'

/** Every authored mission's playable steps, keyed by mission id. */
export const MISSION_CONTENT: ReadonlyMap<string, MissionContent> = new Map(
  [...FOREST_STRUCTURE, ...FOREST_STYLE, ...FOREST_LAYOUT, ...CITY_SYNTAX_LOGIC, ...CITY_FUNCTIONS_DATA, ...CITY_DOM, ...CITY_ASYNC_STORAGE].map((c) => [c.missionId, c]),
)

export const BOSS_CONTENT: ReadonlyMap<string, BossContent> = new Map([FOREST_BOSS, CITY_BOSS].map((b) => [b.worldId, b]))

export function getMissionContent(missionId: string): MissionContent | undefined {
  return MISSION_CONTENT.get(missionId)
}

export function getBossContent(worldId: string): BossContent | undefined {
  return BOSS_CONTENT.get(worldId)
}
