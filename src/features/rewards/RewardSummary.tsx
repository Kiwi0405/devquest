import { motion } from 'motion/react'
import type { Reward } from '@/game/engine'
import { CloudOff } from 'lucide-react'
import { useSyncStatus } from '@/features/account/useSyncStatus'
import { describeReward } from './rewardMeta'

/** The list of everything a completion earned, shown on mission and boss victory screens. */
export function RewardSummary({ rewards }: { rewards: Reward[] }) {
  const order: Reward['kind'][] = ['unlock', 'xp', 'level', 'rank', 'skill', 'achievement', 'quest', 'coins', 'streak', 'practice']
  const sorted = [...rewards].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  const { status } = useSyncStatus()
  return (
    <>
    {status.pendingResults > 0 && (
      <p role="status" className="mb-3 flex items-start gap-2 rounded-xl border border-neon-orange/40 bg-neon-orange/10 p-3 text-sm text-ink">
        <CloudOff size={16} className="mt-0.5 shrink-0 text-neon-orange" />
        <span>Saved on this device while you're offline. Your account checks this result and confirms the rewards when you reconnect.</span>
      </p>
    )}
    <ul className="grid gap-2 sm:grid-cols-2">
      {sorted.map((r, i) => {
        const v = describeReward(r)
        return (
          <motion.li
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08 }}
            className="flex items-center gap-3 rounded-xl border border-line bg-void/40 p-3"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border" style={{ borderColor: v.color, color: v.color, background: `${v.color}14` }}><v.icon size={19} /></span>
            <div className="min-w-0">
              <p className="font-display font-semibold text-ink">{v.title}</p>
              <p className="text-xs text-dim">{v.detail}</p>
            </div>
          </motion.li>
        )
      })}
    </ul>
    </>
  )
}
