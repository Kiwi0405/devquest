import { Check, Lock, Workflow } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PRACTICAL_KINDS } from '@/game/engine'
import { WORLDS } from '@/curriculum/worlds'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { usePlayer } from '@/features/player/PlayerContext'
import { isWorldUnlocked } from '@/game/progress'
import { cn } from '@/lib/cn'

/** Skill tree: one node per chapter, proven only by passing that chapter's practical missions. */
export function SkillTreePage() {
  const { progress, records } = usePlayer()
  const total = WORLDS.reduce((n, w) => n + w.chapters.length, 0)
  const proven = Object.keys(records.skills).length

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Proven, not watched</p>
        <h1 className="title-hero mt-1 text-4xl">Skill tree</h1>
        <p className="mt-2 max-w-2xl text-dim">A skill lights up only when you pass its chapter's hands-on missions (challenges, debugging and projects). Lessons and quizzes prepare you; practice proves it. <span className="font-mono text-ink">{proven} / {total}</span> skills proven.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {WORLDS.map((w) => {
          const unlocked = isWorldUnlocked(WORLDS, w.id, progress)
          return (
            <Panel key={w.id} className="p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: w.accent }}>World {String(w.order).padStart(2, '0')}</p>
                  <h2 className="font-display text-lg font-semibold">{w.name}</h2>
                </div>
                {!unlocked && <Chip icon={<Lock size={11} />}>Locked</Chip>}
              </div>
              <ol className="relative space-y-3 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-px before:bg-line-strong">
                {w.chapters.map((c) => {
                  const at = records.skills[c.id]
                  const practical = c.missions.filter((m) => PRACTICAL_KINDS.has(m.kind))
                  const passed = practical.filter((m) => progress.missions[m.id]).length
                  const state = at ? 'proven' : unlocked && practical.length ? (passed ? 'progress' : 'open') : 'locked'
                  return (
                    <li key={c.id} className="relative flex gap-3">
                      <span
                        className={cn(
                          'relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2',
                          state === 'proven' ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan shadow-[0_0_18px_-4px_#00e5ff]'
                            : state === 'progress' ? 'border-neon-purple bg-neon-purple/15 text-[#d9c6ff]'
                            : state === 'open' ? 'border-line-strong bg-surface text-dim' : 'border-line bg-void text-faint',
                        )}
                        aria-hidden
                      >
                        {state === 'proven' ? <Check size={17} /> : state === 'locked' ? <Lock size={14} /> : <Workflow size={16} />}
                      </span>
                      <div className="min-w-0 pb-1">
                        <p className={cn('font-medium', state === 'locked' ? 'text-dim' : 'text-ink')}>{c.title}</p>
                        <p className="text-xs text-dim">{c.topics.join(' · ')}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-dim">
                          {state === 'proven' ? <span className="text-neon-cyan">Proven</span>
                            : practical.length === 0 ? 'Missions in development'
                            : `${passed} / ${practical.length} practical missions`}
                        </p>
                        {state !== 'locked' && state !== 'proven' && practical.length > 0 && (
                          <Link to={`/map/${w.id}`} className="text-xs text-[#c3a2ff] hover:text-ink">Train in {w.name}</Link>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
