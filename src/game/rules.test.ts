import { describe, expect, it } from 'vitest'
import { WORLDS, allMissions } from '@/curriculum/worlds'
import type { PlayerProfile } from '@/data/types'
import { applyEvent, type GameEvent, type GameState } from './engine'
import { dayKeyIn, isTimeZone } from './dailyQuests'
import { eventError, journalFor } from './rules'

let n = 0
const id = () => `r-${n++}`
const forest = WORLDS.find((w) => w.id === 'forest')!
const city = WORLDS.find((w) => w.id === 'city')!
const complete = (missionId: string): GameEvent => ({ type: 'mission-complete', missionId, hintsUsed: 0, solutionViewed: false })
const now = new Date(2026, 0, 5, 12)

function fresh(): GameState {
  const profile: PlayerProfile = {
    id: 'p', nickname: 'Tester', characterId: 'nova', xp: 0, coins: 0,
    streak: { current: 0, best: 0, lastActiveDay: null }, createdAt: '', updatedAt: '',
  }
  return { profile, progress: { missions: {}, bossesDefeated: {} }, achievements: {}, skills: {}, daily: null, ledger: [] }
}

/** Plays every event through the rules and the engine, like the server does. */
function play(events: GameEvent[], state = fresh()): GameState {
  for (const e of events) {
    expect(eventError(e, state.progress)).toBeNull()
    state = applyEvent(state, e, now, id).state
  }
  return state
}

describe('server-side game rules', () => {
  it('refuses unknown, out-of-order and locked missions', () => {
    const s = fresh()
    expect(eventError(complete('nope'), s.progress)).toBe('Unknown mission.')
    expect(eventError(complete(allMissions(forest)[1].id), s.progress)).toBe('Finish the previous mission first.')
    expect(eventError(complete(allMissions(city)[0].id), s.progress)).toBe('That world is still locked.')
    expect(eventError({ ...complete(allMissions(forest)[0].id), score: 2 } as GameEvent, s.progress)).toBe('Invalid score.')
    expect(eventError(complete(allMissions(forest)[0].id), s.progress)).toBeNull()
  })

  it('refuses a boss until every mission in its world is cleared', () => {
    const s = fresh()
    expect(eventError({ type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }, s.progress)).toMatch(/Clear every mission/)
    const cleared = play(allMissions(forest).map((m) => complete(m.id)))
    expect(eventError({ type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }, cleared.progress)).toBeNull()
  })

  it('announces every world a boss opens (the City boss opens the Kingdom and Cyber Defense)', () => {
    const s = play([
      ...allMissions(forest).map((m) => complete(m.id)),
      { type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 },
      ...allMissions(city).map((m) => complete(m.id)),
    ])
    const r = applyEvent(s, { type: 'boss-defeated', worldId: 'city', hintsUsed: 0 }, now, id)
    const unlocked = r.rewards.flatMap((x) => (x.kind === 'unlock' ? [x.worldId] : []))
    expect(unlocked.sort()).toEqual(['cyber', 'kingdom'])
  })

  it('journals a first clear but not a replay', () => {
    const m = allMissions(forest)[0]
    const first = applyEvent(fresh(), complete(m.id), now, id)
    expect(journalFor(complete(m.id), first.rewards).activity[0]).toEqual({ kind: 'mission', label: `Completed “${m.title}”` })
    const replay = applyEvent(first.state, complete(m.id), now, id)
    expect(journalFor(complete(m.id), replay.rewards).activity).toEqual([])
  })
})

describe('time zones', () => {
  it('computes the learner’s own calendar day', () => {
    const t = new Date('2026-12-17T23:30:00Z')
    expect(dayKeyIn(t, 'UTC')).toBe('2026-12-17')
    expect(dayKeyIn(t, 'Asia/Kolkata')).toBe('2026-12-18')
    expect(dayKeyIn(t, 'America/Los_Angeles')).toBe('2026-12-17')
  })

  it('accepts only real IANA zones', () => {
    expect(isTimeZone('Europe/Berlin')).toBe(true)
    expect(isTimeZone('Mars/Olympus')).toBe(false)
    expect(isTimeZone('')).toBe(false)
    expect(isTimeZone(42)).toBe(false)
  })
})
