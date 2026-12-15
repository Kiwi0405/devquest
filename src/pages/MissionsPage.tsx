import { ArrowRight, Check, Lock, Skull, Swords } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { MissionKind } from '@/curriculum/types'
import { allMissions, WORLDS } from '@/curriculum/worlds'
import { ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { ProgressBar } from '@/design/components/ProgressBar'
import { KIND_META } from '@/features/missions/MissionCard'
import { usePlayer } from '@/features/player/PlayerContext'
import { bossAvailable, currentWorld, isWorldUnlocked, missionState, nextStep, worldStats } from '@/game/progress'
import { cn } from '@/lib/cn'

type Filter = 'all' | 'open' | 'cleared' | MissionKind

/** Mission log: every authored mission across the worlds, with filters and the next step on top. */
export function MissionsPage() {
  const { progress } = usePlayer()
  const [filter, setFilter] = useState<Filter>('all')
  const world = currentWorld(WORLDS, progress)
  const step = nextStep(world, progress)
  const bossReady = isWorldUnlocked(WORLDS, world.id, progress) && bossAvailable(world, progress) && !progress.bossesDefeated[world.id]

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' }, { id: 'open', label: 'Ready' }, { id: 'cleared', label: 'Cleared' },
    ...(['lesson', 'challenge', 'quiz', 'debug'] as const).map((k) => ({ id: k, label: KIND_META[k].label })),
  ]

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Mission log</p>
        <h1 className="title-hero mt-1 text-4xl">Missions</h1>
        <p className="mt-2 max-w-2xl text-dim">Lessons teach, challenges and debug missions prove it, quizzes check it. Missions open in order inside each world.</p>
      </header>

      <Panel glow="purple" className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-neon-purple/20 text-[#d9c6ff]">{bossReady ? <Skull size={26} /> : <Swords size={26} />}</span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-dim">Up next in {world.name}</p>
          {bossReady ? (
            <p className="font-display text-xl font-semibold">Boss battle: {world.boss.name}</p>
          ) : step?.mission ? (
            <p className="font-display text-xl font-semibold">{step.mission.title} <span className="text-sm font-normal text-dim">· {step.chapter.title}</span></p>
          ) : (
            <p className="font-display text-xl font-semibold">New missions for {world.name} are being written</p>
          )}
        </div>
        {bossReady ? <ButtonLink to={`/map/${world.id}/boss`} icon={<Skull size={16} />}>Fight</ButtonLink>
          : step?.mission ? <ButtonLink to={`/missions/${step.mission.id}`} icon={<ArrowRight size={16} />}>Continue</ButtonLink>
          : <ButtonLink to={`/map/${world.id}`} variant="secondary">View world</ButtonLink>}
      </Panel>

      <div role="group" aria-label="Filter missions" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
            className={cn('rounded-full border px-3 py-1.5 text-sm transition-colors', filter === f.id ? 'border-neon-purple bg-neon-purple/20 text-ink' : 'border-line text-dim hover:text-ink')}>
            {f.label}
          </button>
        ))}
      </div>

      {WORLDS.map((w) => {
        const missions = allMissions(w)
        const unlocked = isWorldUnlocked(WORLDS, w.id, progress)
        const stats = worldStats(w, progress)
        const shown = missions.filter((m) => {
          const st = unlocked ? missionState(w, m.id, progress) : 'locked'
          if (filter === 'all') return true
          if (filter === 'open') return st === 'available'
          if (filter === 'cleared') return st === 'completed'
          return m.kind === filter
        })
        return (
          <Panel key={w.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: w.accent }}>World {String(w.order).padStart(2, '0')}</p>
                <h2 className="font-display text-xl font-semibold">{w.name}</h2>
              </div>
              {missions.length > 0 ? (
                <div className="w-48">
                  <p className="mb-1 text-right font-mono text-xs text-dim">{stats.missionsDone} / {stats.missionsTotal} cleared</p>
                  <ProgressBar value={stats.missionsDone / stats.missionsTotal} label={`${w.name} missions cleared`} tone="green" />
                </div>
              ) : <Chip>Missions in development</Chip>}
            </div>
            {missions.length > 0 && (shown.length ? (
              <ul className="mt-4 divide-y divide-line">
                {shown.map((m) => {
                  const st = unlocked ? missionState(w, m.id, progress) : 'locked'
                  const meta = KIND_META[m.kind]
                  const rec = progress.missions[m.id]
                  const body = (
                    <>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line" style={{ color: meta.color }}><meta.icon size={17} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{m.title}</span>
                        <span className="block text-xs text-dim">{meta.label} · {m.difficulty} · {m.xp} XP{rec?.assisted ? ' · assisted' : rec ? ' · independent' : ''}</span>
                      </span>
                      <span className={cn('flex shrink-0 items-center gap-1 text-xs font-medium', st === 'completed' ? 'text-neon-green' : st === 'available' ? 'text-[#d9c6ff]' : 'text-dim')}>
                        {st === 'completed' ? <><Check size={13} /> Cleared</> : st === 'available' ? <>Start <ArrowRight size={13} /></> : <><Lock size={12} /> Locked</>}
                      </span>
                    </>
                  )
                  return (
                    <li key={m.id}>
                      {st === 'locked' ? (
                        <div className="flex items-center gap-3 py-3 opacity-70" aria-label={`${m.title}, locked`}>{body}</div>
                      ) : (
                        <Link to={`/missions/${m.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-white/5">{body}</Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="mt-4 text-sm text-dim">No missions match this filter here.</p>)}
          </Panel>
        )
      })}
    </div>
  )
}
