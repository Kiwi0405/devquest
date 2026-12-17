import type { PlayerProgress } from '@/data/types'
import type { Severity } from '@/curriculum/cyber/cases'

/**
 * Cyber Defense Center scoring. Pure: reads only verified progress (cleared missions, defeated boss),
 * so the score can't be raised from the UI.
 */
export const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 }
/** Securing the final training app counts as much as a few critical cases. */
export const BOSS_WEIGHT = 10

export interface ScoredCase { missionId: string; severity: Severity }

/** 0–100: the weighted share of incidents resolved, plus the boss. */
export function securityScore(cases: readonly ScoredCase[], progress: PlayerProgress, bossWorld = 'cyber'): number {
  const total = cases.reduce((n, c) => n + SEVERITY_WEIGHT[c.severity], 0) + BOSS_WEIGHT
  const earned = cases.reduce((n, c) => n + (progress.missions[c.missionId] ? SEVERITY_WEIGHT[c.severity] : 0), 0)
    + (progress.bossesDefeated[bossWorld] ? BOSS_WEIGHT : 0)
  return Math.round((earned / total) * 100)
}

/** Unresolved incidents per severity. */
export function openThreats(cases: readonly ScoredCase[], progress: PlayerProgress): Record<Severity, number> {
  const out: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 }
  for (const c of cases) if (!progress.missions[c.missionId]) out[c.severity]++
  return out
}

/** The headline threat level: the most severe kind of incident still open. */
export function threatLevel(open: Record<Severity, number>): Severity | 'clear' {
  return (['critical', 'high', 'medium', 'low'] as const).find((s) => open[s] > 0) ?? 'clear'
}
