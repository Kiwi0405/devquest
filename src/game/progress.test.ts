import { describe, expect, it } from 'vitest'
import type { PlayerProgress } from '@/data/types'
import { allMissions, WORLDS } from '@/curriculum/worlds'
import { bossAvailable, currentWorld, isWorldUnlocked, missionState, nextStep, worldStats } from './progress'

const empty = (): PlayerProgress => ({ missions: {}, bossesDefeated: {} })
const done = { completedAt: '2026-12-15T00:00:00Z', assisted: false }
const forest = WORLDS[0]
const forestMissions = allMissions(forest)

describe('curriculum integrity', () => {
  it('has six worlds in order with unique ids', () => {
    expect(WORLDS.map((w) => w.order)).toEqual([1, 2, 3, 4, 5, 6])
    const ids = WORLDS.flatMap((w) => [w.id, w.boss.id, ...w.chapters.flatMap((c) => [c.id, ...c.missions.map((m) => m.id)])])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('gives every authored mission objectives and positive XP', () => {
    for (const m of WORLDS.flatMap(allMissions)) {
      expect(m.objectives.length).toBeGreaterThan(0)
      expect(m.xp).toBeGreaterThan(0)
    }
  })
})

describe('world unlocking', () => {
  it('opens only the first world for a new player', () => {
    const p = empty()
    expect(WORLDS.map((w) => isWorldUnlocked(WORLDS, w.id, p))).toEqual([true, false, false, false, false, false])
    expect(currentWorld(WORLDS, p).id).toBe('forest')
  })
  it('does not unlock the next world from missions alone, only from the boss', () => {
    const p = empty()
    for (const m of forestMissions) p.missions[m.id] = done
    expect(isWorldUnlocked(WORLDS, 'city', p)).toBe(false)
    expect(bossAvailable(forest, p)).toBe(true)
    p.bossesDefeated.forest = done.completedAt
    expect(isWorldUnlocked(WORLDS, 'city', p)).toBe(true)
    expect(currentWorld(WORLDS, p).id).toBe('city')
  })
  it('opens Cyber Defense HQ after JavaScript City and makes it current while the Kingdom has no missions', () => {
    const p = empty()
    p.bossesDefeated.forest = done.completedAt
    expect(isWorldUnlocked(WORLDS, 'cyber', p)).toBe(false)
    p.bossesDefeated.city = done.completedAt
    expect(WORLDS.map((w) => isWorldUnlocked(WORLDS, w.id, p))).toEqual([true, true, true, false, true, false])
    expect(currentWorld(WORLDS, p).id).toBe('cyber')
  })
  it('rejects unknown worlds', () => {
    expect(isWorldUnlocked(WORLDS, 'nowhere', empty())).toBe(false)
  })
})

describe('world stats and next step', () => {
  it('starts at zero and points at the first mission', () => {
    const s = worldStats(forest, empty())
    expect(s).toMatchObject({ missionsDone: 0, chaptersDone: 0, ratio: 0, bossDefeated: false })
    expect(nextStep(forest, empty())?.mission?.id).toBe(forestMissions[0].id)
  })
  it('counts chapters and reserves the last 10% for the boss', () => {
    const p = empty()
    for (const m of forest.chapters[0].missions) p.missions[m.id] = done
    expect(worldStats(forest, p).chaptersDone).toBe(1)
    for (const m of forestMissions) p.missions[m.id] = done
    expect(worldStats(forest, p).ratio).toBeCloseTo(0.9)
    expect(nextStep(forest, p)).toBeNull()
    p.bossesDefeated.forest = 'x'
    expect(worldStats(forest, p).ratio).toBe(1)
  })
  it('opens missions strictly in order', () => {
    const p = empty()
    expect(missionState(forest, forestMissions[0].id, p)).toBe('available')
    expect(missionState(forest, forestMissions[1].id, p)).toBe('locked')
    p.missions[forestMissions[0].id] = done
    expect(missionState(forest, forestMissions[0].id, p)).toBe('completed')
    expect(missionState(forest, forestMissions[1].id, p)).toBe('available')
  })
  it('reports unauthored chapters as next step without a mission', () => {
    expect(nextStep(WORLDS[2], empty())).toEqual({ chapter: WORLDS[2].chapters[0], mission: null })
    expect(bossAvailable(WORLDS[2], empty())).toBe(false)
  })
})
