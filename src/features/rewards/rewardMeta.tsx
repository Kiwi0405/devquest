import { Award, ChevronsUp, Coins, Crown, Flame, Repeat, Sparkles, Star, Unlock, Workflow, type LucideIcon } from 'lucide-react'
import type { Reward } from '@/game/engine'

export interface RewardView {
  icon: LucideIcon
  color: string
  title: string
  detail: string
  /** Big moments get a toast; routine ones only appear in summaries. */
  toast: boolean
}

export function describeReward(r: Reward): RewardView {
  switch (r.kind) {
    case 'xp': return { icon: Star, color: '#00e5ff', title: `+${r.amount} XP`, detail: r.reason, toast: false }
    case 'coins': return { icon: Coins, color: '#ffaa48', title: `+${r.amount} coins`, detail: r.reason, toast: false }
    case 'practice': return { icon: Repeat, color: '#a3aed0', title: 'Practice run', detail: 'XP is awarded on your first clear. Replays keep your skills sharp and count for daily quests.', toast: false }
    case 'level': return { icon: ChevronsUp, color: '#985eff', title: `Level ${r.level}`, detail: 'You levelled up!', toast: true }
    case 'rank': return { icon: Crown, color: '#ff4fd8', title: r.name, detail: 'New rank: your character has evolved.', toast: true }
    case 'achievement': return { icon: Award, color: '#ffaa48', title: r.name, detail: 'Achievement unlocked', toast: true }
    case 'skill': return { icon: Workflow, color: '#00e5ff', title: r.name, detail: 'Skill proven in practice', toast: true }
    case 'quest': return { icon: Sparkles, color: '#a3ff66', title: r.title, detail: 'Daily quest complete', toast: true }
    case 'streak': return { icon: Flame, color: '#ffaa48', title: `${r.days}-day streak`, detail: r.days === 1 ? 'Streak started. Come back tomorrow to grow it.' : 'Streak extended!', toast: false }
    case 'unlock': return { icon: Unlock, color: '#a3ff66', title: `${r.name} unlocked`, detail: 'A new world is open on the map.', toast: true }
  }
}
