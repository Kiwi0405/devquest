import { describe, expect, it } from 'vitest'
import { WORLDS, allMissions } from '@/curriculum/worlds'
import type { PlayerProfile } from '@/data/types'
import { applyEvent, GameRuleError, type GameEvent, type GameState } from './engine'
import { dailyFor, dayKey, previousDay, questsForDay } from './dailyQuests'

let n = 0
const id = () => `id-${n++}`
const forest = WORLDS[0]
const forestMissions = allMissions(forest)

function fresh(): GameState {
  const profile: PlayerProfile = {
    id: 'p', nickname: 'Tester', characterId: 'nova', xp: 0, coins: 0,
    streak: { current: 0, best: 0, lastActiveDay: null }, createdAt: '', updatedAt: '',
  }
  return { profile, progress: { missions: {}, bossesDefeated: {} }, achievements: {}, skills: {}, daily: null, ledger: [] }
}

const complete = (missionId: string, extra: Partial<Extract<GameEvent, { type: 'mission-complete' }>> = {}): GameEvent =>
  ({ type: 'mission-complete', missionId, hintsUsed: 0, solutionViewed: false, ...extra })

const day = (d: number) => new Date(2026, 0, d, 12)

describe('game engine', () => {
  it('awards XP only on first completion, and logs it in the ledger', () => {
    const m = forestMissions[0]
    const a = applyEvent(fresh(), complete(m.id), day(1), id)
    expect(a.state.profile.xp).toBe(m.xp)
    expect(a.state.ledger.find((l) => l.currency === 'xp')?.amount).toBe(m.xp)
    const b = applyEvent(a.state, complete(m.id), day(1), id)
    expect(b.state.profile.xp).toBe(m.xp)
    expect(b.rewards).toContainEqual({ kind: 'practice' })
  })

  it('does not mutate the previous state', () => {
    const s = fresh()
    applyEvent(s, complete(forestMissions[0].id), day(1), id)
    expect(s.profile.xp).toBe(0)
    expect(s.progress.missions).toEqual({})
  })

  it('tracks assistance without penalising XP', () => {
    const m = forestMissions[1]
    const r = applyEvent(fresh(), complete(m.id, { hintsUsed: 2, solutionViewed: true }), day(1), id)
    expect(r.state.progress.missions[m.id]).toMatchObject({ assisted: true, hintsUsed: 2, solutionViewed: true })
    expect(r.state.profile.xp).toBe(m.xp)
  })

  it('counts Copilot help as assisted, with full XP and no independent quest tick', () => {
    const m = forestMissions[1]
    const r = applyEvent(fresh(), complete(m.id, { copilotUsed: true }), day(1), id)
    expect(r.state.progress.missions[m.id]).toMatchObject({ assisted: true, copilotUsed: true, hintsUsed: 0 })
    expect(r.state.profile.xp).toBe(m.xp)
    const plain = applyEvent(fresh(), complete(m.id), day(1), id)
    expect(plain.state.progress.missions[m.id].assisted).toBe(false)
    expect(plain.state.progress.missions[m.id].copilotUsed).toBeUndefined()
  })

  it('clamps hint counts', () => {
    const r = applyEvent(fresh(), complete(forestMissions[0].id, { hintsUsed: 99 }), day(1), id)
    expect(r.state.progress.missions[forestMissions[0].id].hintsUsed).toBe(3)
  })

  it('rejects unknown missions', () => {
    expect(() => applyEvent(fresh(), complete('nope'), day(1), id)).toThrow(GameRuleError)
  })

  it('counts streaks by calendar day and resets after a gap', () => {
    let s = fresh()
    s = applyEvent(s, complete(forestMissions[0].id), day(1), id).state
    s = applyEvent(s, complete(forestMissions[1].id), day(1), id).state
    expect(s.profile.streak.current).toBe(1)
    s = applyEvent(s, complete(forestMissions[2].id), day(2), id).state
    expect(s.profile.streak).toMatchObject({ current: 2, best: 2 })
    s = applyEvent(s, complete(forestMissions[3].id), day(5), id).state
    expect(s.profile.streak).toMatchObject({ current: 1, best: 2 })
  })

  it('unlocks First Line of Code with coins, but not from a quiz', () => {
    const quiz = forestMissions.find((m) => m.kind === 'quiz')!
    const a = applyEvent(fresh(), complete(quiz.id), day(1), id)
    expect(a.state.achievements['first-line']).toBeUndefined()
    const b = applyEvent(a.state, complete(forestMissions[0].id), day(1), id)
    expect(b.state.achievements['first-line']).toBeDefined()
    expect(b.rewards).toContainEqual(expect.objectContaining({ kind: 'achievement', id: 'first-line' }))
    expect(b.state.profile.coins).toBeGreaterThanOrEqual(20)
  })

  it('grants a chapter skill only when its practical missions pass', () => {
    const chapter = forest.chapters.find((c) => c.id === 'forest-semantic')!
    let s = fresh()
    const lesson = chapter.missions.find((m) => m.kind === 'lesson')!
    s = applyEvent(s, complete(lesson.id), day(1), id).state
    expect(s.skills['forest-semantic']).toBeUndefined()
    for (const m of chapter.missions.filter((m) => m.kind !== 'lesson')) s = applyEvent(s, complete(m.id), day(1), id).state
    expect(s.skills['forest-semantic']).toBeDefined()
    expect(s.achievements['html-explorer']).toBeDefined()
  })

  it('defeating a boss awards XP once, unlocks the next world and Boss Slayer', () => {
    const r = applyEvent(fresh(), { type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }, day(1), id)
    expect(r.state.profile.xp).toBe(forest.boss.xp)
    expect(r.rewards).toContainEqual({ kind: 'unlock', worldId: 'city', name: 'JavaScript City' })
    expect(r.state.achievements['boss-slayer']).toBeDefined()
    const again = applyEvent(r.state, { type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }, day(1), id)
    expect(again.state.profile.xp).toBe(forest.boss.xp)
  })

  it('reports level ups and rank changes', () => {
    const r = applyEvent(fresh(), { type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }, day(1), id)
    expect(r.rewards).toContainEqual({ kind: 'level', level: 3 })
    let s = fresh()
    s.profile.xp = 950
    const up = applyEvent(s, complete(forestMissions[0].id), day(1), id)
    expect(up.rewards).toContainEqual({ kind: 'rank', name: 'Apprentice Developer' })
    s = up.state
  })

  it('progresses daily quests and pays coins once', () => {
    const today = dayKey(day(1))
    const board = questsForDay(today)
    expect(new Set(board).size).toBe(3)
    let s = fresh()
    for (const m of forestMissions.slice(0, 6)) s = applyEvent(s, complete(m.id), day(1), id).state
    const done = s.daily!.quests.filter((q) => q.done)
    expect(s.daily!.day).toBe(today)
    // the six missions include lessons, a quiz and challenges, so "complete" quests are always met when drawn
    for (const q of s.daily!.quests) if (q.id === 'complete-1' || q.id === 'complete-3' || q.id === 'independent') expect(q.done).toBe(true)
    const questCoins = s.ledger.filter((l) => l.reason.startsWith('Daily quest')).length
    expect(questCoins).toBe(done.length)
  })

  it('starts a fresh quest board on a new day', () => {
    const stored = { day: '2026-01-01', quests: [] }
    expect(dailyFor(stored, '2026-01-02').quests).toHaveLength(3)
    expect(dailyFor(stored, '2026-01-01')).toBe(stored)
  })

  it('previousDay handles month boundaries', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28')
    expect(previousDay('2026-01-01')).toBe('2025-12-31')
  })
})
