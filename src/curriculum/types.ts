export type WorldId = 'forest' | 'city' | 'kingdom' | 'underground' | 'cyber' | 'galaxy'
export type MissionKind = 'lesson' | 'challenge' | 'quiz' | 'debug' | 'project'
export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface MissionOutline {
  id: string
  title: string
  kind: MissionKind
  difficulty: Difficulty
  /** Story briefing shown before the mission starts. */
  story: string
  objectives: string[]
  xp: number
}

export interface Chapter {
  id: string
  title: string
  summary: string
  topics: string[]
  /** Written chapter by chapter; empty until that world's missions are authored (Phase 3+). */
  missions: MissionOutline[]
}

export interface Boss {
  id: string
  name: string
  title: string
  description: string
  /** The practical build that defeats the boss. */
  challenge: string
  xp: number
}

export interface World {
  id: WorldId
  order: number
  name: string
  environment: string
  tagline: string
  story: string
  /** Token-matching colours for this world's art and UI. */
  accent: string
  accent2: string
  chapters: Chapter[]
  boss: Boss
}
