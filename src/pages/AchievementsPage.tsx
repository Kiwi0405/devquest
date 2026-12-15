import { Coins, Sparkles } from 'lucide-react'
import { Panel } from '@/design/components/Panel'
import { PanelHeader } from '@/design/components/PanelHeader'
import { ProgressBar } from '@/design/components/ProgressBar'
import { AchievementBadge } from '@/features/achievements/AchievementBadge'
import { usePlayer, useProfile } from '@/features/player/PlayerContext'
import { ACHIEVEMENTS } from '@/game/achievements'
import { QUEST_BY_ID } from '@/game/dailyQuests'
import { timeAgo } from '@/lib/time'
import { cn } from '@/lib/cn'

export function AchievementsPage() {
  const profile = useProfile()
  const { records } = usePlayer()
  const unlocked = Object.keys(records.achievements).length
  const coinLog = records.ledger.filter((l) => l.currency === 'coins').slice(0, 12)

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Hall of badges</p>
        <h1 className="title-hero mt-1 text-4xl">Achievements</h1>
        <p className="mt-2 max-w-2xl text-dim">Badges are earned from verified progress only. Coins are cosmetic: they will buy character styles, never XP, levels or unlocks.</p>
      </header>

      <div className="grid gap-5 xl:grid-cols-12">
        <Panel className="p-5 xl:col-span-8">
          <PanelHeader title="Badges" extra={<span className="font-mono text-xs text-dim">{unlocked} / {ACHIEVEMENTS.length}</span>} />
          <ProgressBar value={unlocked / ACHIEVEMENTS.length} label="Achievements unlocked" tone="orange" className="mb-5" />
          <ul className="grid gap-3 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const at = records.achievements[a.id]
              return (
                <li key={a.id} className={cn('flex items-center gap-4 rounded-xl border p-3', at ? 'border-neon-orange/30 bg-neon-orange/5' : 'border-line bg-void/30')}>
                  <div className="shrink-0"><AchievementBadge achievement={a} unlocked={Boolean(at)} size="sm" /></div>
                  <div className="min-w-0">
                    <p className="font-display font-semibold">{a.name}</p>
                    <p className="text-xs text-dim">{a.description}</p>
                    <p className="mt-1 font-mono text-[11px] text-dim">{at ? `Unlocked ${timeAgo(at)}` : 'Locked'} · <span className="text-neon-orange">{a.coins} coins</span></p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>

        <div className="space-y-5 xl:col-span-4">
          <Panel className="p-5">
            <PanelHeader title="Today's quests" />
            <ul className="space-y-3">
              {records.daily.quests.map((q) => {
                const def = QUEST_BY_ID.get(q.id)!
                return (
                  <li key={q.id}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className={cn('font-medium', q.done ? 'text-neon-green' : 'text-ink')}>{def.title}</span>
                      <span className="font-mono text-xs text-neon-orange">+{def.coins}</span>
                    </div>
                    <p className="text-xs text-dim">{def.description}</p>
                    <ProgressBar value={q.progress / def.target} label={`${def.title} progress`} tone={q.done ? 'green' : 'cyan'} size="xs" className="mt-1.5" />
                  </li>
                )
              })}
            </ul>
          </Panel>
          <Panel className="p-5">
            <PanelHeader title="Coin log" extra={<span className="flex items-center gap-1 font-mono text-sm text-neon-orange"><Coins size={14} />{profile.coins}</span>} />
            {coinLog.length ? (
              <ul className="space-y-2 text-sm">
                {coinLog.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate text-dim">{l.reason}</span>
                    <span className="shrink-0 font-mono text-neon-orange">+{l.amount}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-dim"><Sparkles size={14} /> Earn coins from achievements and daily quests.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
