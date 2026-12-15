/**
 * Level and rank math. Pure functions: the same module will run on the server
 * (Phase 7) so the client can never compute a level the server disagrees with.
 */
export const MAX_LEVEL = 50

/** Total XP needed to reach `level`. L1 = 0, L2 = 100, L5 = 1000, L10 = 4500, L20 = 19000, L30 = 43500. */
export function xpToReachLevel(level: number): number {
  const l = Math.min(Math.max(Math.floor(level), 1), MAX_LEVEL)
  return 50 * (l - 1) * l
}

export function levelForXp(xp: number): number {
  const safe = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0
  let level = 1
  while (level < MAX_LEVEL && safe >= xpToReachLevel(level + 1)) level++
  return level
}

export interface LevelProgress {
  level: number
  xpIntoLevel: number
  xpForNextLevel: number // XP span of the current level; 0 at max level
  ratio: number // 0..1
  isMax: boolean
}

export function levelProgress(xp: number): LevelProgress {
  const level = levelForXp(xp)
  const safe = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0))
  if (level >= MAX_LEVEL) return { level, xpIntoLevel: 0, xpForNextLevel: 0, ratio: 1, isMax: true }
  const base = xpToReachLevel(level)
  const span = xpToReachLevel(level + 1) - base
  const into = safe - base
  return { level, xpIntoLevel: into, xpForNextLevel: span, ratio: into / span, isMax: false }
}

export interface Rank {
  tier: 0 | 1 | 2 | 3 | 4
  minLevel: number
  title: string
}

export const RANKS: readonly Rank[] = [
  { tier: 0, minLevel: 1, title: 'Beginner Developer' },
  { tier: 1, minLevel: 5, title: 'Apprentice Developer' },
  { tier: 2, minLevel: 10, title: 'Skilled Developer' },
  { tier: 3, minLevel: 20, title: 'Elite Developer' },
  { tier: 4, minLevel: 30, title: 'Cyber Master' },
]

export function rankForLevel(level: number): Rank {
  let rank = RANKS[0]
  for (const r of RANKS) if (level >= r.minLevel) rank = r
  return rank
}

export function nextRank(level: number): Rank | null {
  return RANKS.find((r) => r.minLevel > level) ?? null
}
