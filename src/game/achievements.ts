import type { WorldId } from '@/curriculum/types'

/**
 * Achievement catalogue. Unlocking is evaluated by the game engine (Phase 3) from verified
 * progress; this module only defines what exists.
 */
export type BadgeIcon = 'code' | 'html' | 'css' | 'js' | 'bug' | 'api' | 'shield' | 'skull' | 'stack' | 'flame'
export type BadgeTone = 'cyan' | 'purple' | 'green' | 'orange' | 'red' | 'pink'

export interface Achievement {
  id: string
  name: string
  description: string
  icon: BadgeIcon
  tone: BadgeTone
  coins: number
  world?: WorldId
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-line', name: 'First Line of Code', description: 'Complete your first coding mission.', icon: 'code', tone: 'cyan', coins: 20 },
  { id: 'html-explorer', name: 'HTML Explorer', description: 'Finish the Semantic Grove chapter.', icon: 'html', tone: 'orange', coins: 40, world: 'forest' },
  { id: 'css-architect', name: 'CSS Architect', description: 'Finish Flex Falls and Grid Glade.', icon: 'css', tone: 'purple', coins: 60, world: 'forest' },
  { id: 'streak-7', name: 'Week of Fire', description: 'Keep a 7-day learning streak.', icon: 'flame', tone: 'orange', coins: 50 },
  { id: 'js-apprentice', name: 'JavaScript Apprentice', description: 'Finish the Function Factory chapter.', icon: 'js', tone: 'pink', coins: 60, world: 'city' },
  { id: 'bug-hunter', name: 'Bug Hunter', description: 'Solve 10 debugging missions without the full solution.', icon: 'bug', tone: 'green', coins: 80 },
  { id: 'api-explorer', name: 'API Explorer', description: 'Build your first REST endpoint.', icon: 'api', tone: 'cyan', coins: 80, world: 'underground' },
  { id: 'security-guardian', name: 'Security Guardian', description: 'Patch every flaw in the Injection Lab.', icon: 'shield', tone: 'red', coins: 100, world: 'cyber' },
  { id: 'boss-slayer', name: 'Boss Slayer', description: 'Defeat your first world boss.', icon: 'skull', tone: 'red', coins: 100 },
  { id: 'full-stack', name: 'Full-Stack Developer', description: 'Defeat all six world bosses.', icon: 'stack', tone: 'purple', coins: 500 },
]
