import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Reward } from '@/game/engine'
import { describeReward } from './rewardMeta'

interface Toast { id: number; reward: Reward }
const Ctx = createContext<{ announce(rewards: Reward[]): void } | null>(null)

const DURATION = 5500

/** Shows toasts for the big moments (level up, achievements, skills, unlocks, quests). */
export function RewardsProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id))
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const announce = useCallback((rewards: Reward[]) => {
    const fresh = rewards.filter((r) => describeReward(r).toast).map((reward) => ({ id: nextId.current++, reward }))
    if (!fresh.length) return
    setToasts((t) => [...t, ...fresh].slice(-4))
    fresh.forEach((f, i) => timers.current.set(f.id, window.setTimeout(() => dismiss(f.id), DURATION + i * 400)))
  }, [dismiss])

  useEffect(() => {
    const map = timers.current
    return () => map.forEach((t) => window.clearTimeout(t))
  }, [])

  const value = useMemo(() => ({ announce }), [announce])
  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
        <AnimatePresence initial={false}>
          {toasts.map(({ id, reward }) => {
            const v = describeReward(reward)
            return (
              <motion.div
                key={id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className="panel-raised pointer-events-auto flex w-full items-center gap-3 p-3 pr-2 sm:w-[340px]"
                style={{ boxShadow: `0 0 0 1px ${v.color}55, 0 12px 40px -12px ${v.color}` }}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border" style={{ borderColor: v.color, color: v.color, background: `${v.color}1a` }}><v.icon size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-dim">{v.detail}</p>
                  <p className="truncate font-display font-semibold text-ink">{v.title}</p>
                </div>
                <button onClick={() => dismiss(id)} className="rounded-lg p-1.5 text-dim hover:bg-white/5 hover:text-ink" aria-label="Dismiss"><X size={15} /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useRewards() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useRewards must be used inside <RewardsProvider>')
  return ctx
}
