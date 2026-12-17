import {
  Award, Cloud, Code2, FolderGit2, LayoutDashboard, Map, Settings, ShieldHalf, Swords, User, Workflow, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  description: string
  /** Development phase in which the screen ships. Used for honest "in development" states. */
  phase: number
  /** Shown in the mobile bottom bar (max 4, a "More" button holds the rest). */
  primaryMobile?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, phase: 1, primaryMobile: true, description: 'Your command center: progress, quests and what to do next.' },
  { to: '/map', label: 'World Map', icon: Map, phase: 2, primaryMobile: true, description: 'Explore six territories, from Foundation Forest to Deployment Galaxy.' },
  { to: '/missions', label: 'Missions', icon: Swords, phase: 3, primaryMobile: true, description: 'Story-driven lessons, coding challenges, quizzes and boss battles.' },
  { to: '/arena', label: 'Code Arena', icon: Code2, phase: 4, primaryMobile: true, description: 'A free coding workspace: HTML, CSS and JavaScript with a live sandboxed preview and console.' },
  { to: '/cyber', label: 'Cyber Defense', icon: ShieldHalf, phase: 6, description: 'Investigate and fix vulnerabilities in isolated training apps.' },
  { to: '/projects', label: 'My Projects', icon: FolderGit2, phase: 4, description: 'Save, rename, duplicate and keep building your own projects.' },
  { to: '/skills', label: 'Skill Tree', icon: Workflow, phase: 3, description: 'Skills unlock only when you prove them in practice.' },
  { to: '/achievements', label: 'Achievements', icon: Award, phase: 3, description: 'Badges, milestones and cosmetic rewards you have earned.' },
  { to: '/profile', label: 'Developer Profile', icon: User, phase: 2, description: 'Your character, rank, stats and learning history.' },
  { to: '/account', label: 'Account', icon: Cloud, phase: 7, description: 'Sign in to save your progress to your account and continue on any device.' },
  { to: '/settings', label: 'Settings', icon: Settings, phase: 1, description: 'Character, nickname, motion and data preferences.' },
]

export function navItemFor(path: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => n.to === path)
}
