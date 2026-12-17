import { describe, expect, it } from 'vitest'
import type { PlayerProgress } from '@/data/types'
import { CYBER_CASES } from '@/curriculum/cyber/cases'
import { allMissions, WORLD_BY_ID } from '@/curriculum/worlds'
import { openThreats, securityScore, threatLevel } from './cyber'

const empty = (): PlayerProgress => ({ missions: {}, bossesDefeated: {} })
const done = { completedAt: '2026-12-17T00:00:00Z', assisted: false }
const cases = [
  { missionId: 'a', severity: 'critical' as const },
  { missionId: 'b', severity: 'low' as const },
]

describe('cyber defense scoring', () => {
  it('has one case file per Cyber Defense HQ mission, in mission order', () => {
    expect(CYBER_CASES.map((c) => c.missionId)).toEqual(allMissions(WORLD_BY_ID.cyber).map((m) => m.id))
    expect(new Set(CYBER_CASES.map((c) => c.caseId)).size).toBe(CYBER_CASES.length)
  })

  it('scores weighted, verified progress only', () => {
    const p = empty()
    expect(securityScore(cases, p)).toBe(0)
    p.missions.a = done
    expect(securityScore(cases, p)).toBe(Math.round((4 / 15) * 100))
    p.missions.b = done
    p.bossesDefeated.cyber = done.completedAt
    expect(securityScore(cases, p)).toBe(100)
  })

  it('counts open threats and reports the worst one', () => {
    const p = empty()
    expect(openThreats(cases, p)).toEqual({ critical: 1, high: 0, medium: 0, low: 1 })
    expect(threatLevel(openThreats(cases, p))).toBe('critical')
    p.missions.a = done
    expect(threatLevel(openThreats(cases, p))).toBe('low')
    p.missions.b = done
    expect(threatLevel(openThreats(cases, p))).toBe('clear')
  })
})
