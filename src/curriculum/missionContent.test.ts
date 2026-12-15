import { describe, expect, it } from 'vitest'
import { WORLDS, allMissions } from './worlds'
import { BOSS_CONTENT, MISSION_CONTENT } from './missionContent'

describe('mission content', () => {
  it('covers every authored mission outline exactly once', () => {
    const outlineIds = WORLDS.flatMap((w) => allMissions(w).map((m) => m.id))
    expect([...MISSION_CONTENT.keys()].sort()).toEqual([...outlineIds].sort())
  })

  it('has a boss for every world with authored missions', () => {
    for (const w of WORLDS) if (allMissions(w).length) expect(BOSS_CONTENT.has(w.id)).toBe(true)
  })

  it('has well-formed steps', () => {
    for (const c of MISSION_CONTENT.values()) {
      expect(c.steps.length).toBeGreaterThan(0)
      for (const s of c.steps) {
        if (s.kind === 'quiz') {
          for (const q of s.questions) {
            expect(q.answer).toBeGreaterThanOrEqual(0)
            expect(q.answer).toBeLessThan(q.options.length)
            expect(new Set(q.options).size).toBe(q.options.length)
          }
        }
        if (s.kind === 'code') {
          expect(s.checks.length).toBeGreaterThan(0)
          expect(new Set(s.checks.map((k) => k.id)).size).toBe(s.checks.length)
          for (const k of s.checks) if (k.type === 'source') expect(() => new RegExp(k.pattern, k.flags)).not.toThrow()
        }
      }
    }
  })

  it('gives practical missions a code step and quizzes a quiz step', () => {
    for (const w of WORLDS) for (const m of allMissions(w)) {
      const steps = MISSION_CONTENT.get(m.id)!.steps
      if (m.kind === 'quiz') expect(steps.some((s) => s.kind === 'quiz')).toBe(true)
      else expect(steps.some((s) => s.kind === 'code')).toBe(true)
    }
  })
})
