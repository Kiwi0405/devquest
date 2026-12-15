import { describe, expect, it } from 'vitest'
import { levelForXp, levelProgress, MAX_LEVEL, nextRank, rankForLevel, xpToReachLevel } from './levels'

describe('level curve', () => {
  it('matches the documented thresholds', () => {
    expect(xpToReachLevel(1)).toBe(0)
    expect(xpToReachLevel(2)).toBe(100)
    expect(xpToReachLevel(5)).toBe(1000)
    expect(xpToReachLevel(10)).toBe(4500)
    expect(xpToReachLevel(30)).toBe(43500)
  })
  it('maps XP to level at boundaries', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(99)).toBe(1)
    expect(levelForXp(100)).toBe(2)
    expect(levelForXp(999)).toBe(4)
    expect(levelForXp(1000)).toBe(5)
    expect(levelForXp(10_000_000)).toBe(MAX_LEVEL)
  })
  it('treats invalid XP as zero', () => {
    expect(levelForXp(-50)).toBe(1)
    expect(levelForXp(Number.NaN)).toBe(1)
    expect(levelProgress(Number.POSITIVE_INFINITY).level).toBe(1)
  })
  it('reports progress inside a level', () => {
    const p = levelProgress(150)
    expect(p).toMatchObject({ level: 2, xpIntoLevel: 50, xpForNextLevel: 200, isMax: false })
    expect(p.ratio).toBeCloseTo(0.25)
    expect(levelProgress(xpToReachLevel(MAX_LEVEL)).isMax).toBe(true)
  })
})

describe('ranks', () => {
  it('evolves cosmetically with level', () => {
    expect(rankForLevel(1).title).toBe('Beginner Developer')
    expect(rankForLevel(4).tier).toBe(0)
    expect(rankForLevel(5).title).toBe('Apprentice Developer')
    expect(rankForLevel(19).tier).toBe(2)
    expect(rankForLevel(30).title).toBe('Cyber Master')
    expect(nextRank(12)?.title).toBe('Elite Developer')
    expect(nextRank(40)).toBeNull()
  })
})
