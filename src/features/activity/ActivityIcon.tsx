import { Award, Pencil, Skull, Sparkles, Swords, UserRound, type LucideIcon } from 'lucide-react'
import type { ActivityKind } from '@/data/types'

export const ACTIVITY_META: Record<ActivityKind, { icon: LucideIcon; color: string; title: string }> = {
  joined: { icon: Sparkles, color: '#00e5ff', title: 'Quest begun' },
  character: { icon: UserRound, color: '#985eff', title: 'New look' },
  rename: { icon: Pencil, color: '#ff4fd8', title: 'Renamed' },
  mission: { icon: Swords, color: '#a3ff66', title: 'Mission complete' },
  boss: { icon: Skull, color: '#ff4b64', title: 'Boss defeated' },
  achievement: { icon: Award, color: '#ffaa48', title: 'Achievement' },
}
