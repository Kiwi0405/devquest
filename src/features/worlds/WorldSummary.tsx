import { ArrowRight, Lock, Skull } from 'lucide-react'
import { ButtonLink } from '@/design/components/Button'
import { ProgressBar } from '@/design/components/ProgressBar'
import { WORLDS } from '@/curriculum/worlds'
import type { World } from '@/curriculum/types'
import { usePlayer } from '@/features/player/PlayerContext'
import { chapterDone, isWorldUnlocked, unlockingWorld, worldStats } from '@/game/progress'
import { WorldScene } from './WorldScene'

/** Side panel / bottom sheet content for the selected territory on the map. */
export function WorldSummary({ world }: { world: World }) {
  const { progress } = usePlayer()
  const unlocked = isWorldUnlocked(WORLDS, world.id, progress)
  const stats = worldStats(world, progress)
  const prev = unlockingWorld(WORLDS, world)

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl">
        <WorldScene world={world.id} locked={!unlocked} className="aspect-video w-full" title={`${world.name}: ${world.environment}`} />
        <span className="tag-slant absolute left-3 top-3 bg-void/80 text-[#e2d4ff]">World {String(world.order).padStart(2, '0')}</span>
      </div>
      <h2 className="title-hero mt-4 text-3xl" style={{ color: unlocked ? undefined : '#a3aed0' }}>{world.name}</h2>
      <p className="mt-1 text-sm text-dim">{world.environment}</p>
      <p className="mt-3 text-sm leading-relaxed text-ink/90">{world.story}</p>

      {unlocked ? (
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between font-mono text-xs text-dim"><span>Progress</span><span>{Math.round(stats.ratio * 100)}%</span></div>
          <ProgressBar value={stats.ratio} tone="purple" label={`${world.name} progress`} />
        </div>
      ) : (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-line-strong bg-void/40 p-3 text-sm text-dim">
          <Lock size={16} className="mt-0.5 shrink-0" />
          <span>Locked. Defeat <b className="text-ink">{prev?.boss.name}</b> in {prev?.name} to unlock. Worlds open by proving skills, not by time or coins.</span>
        </p>
      )}

      <h3 className="panel-title mt-5">Chapters</h3>
      <ol className="mt-2 space-y-1.5">
        {world.chapters.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2.5 text-sm">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[11px] ${chapterDone(c, progress) ? 'border-neon-green bg-neon-green/20 text-neon-green' : 'border-line-strong text-dim'}`}>{i + 1}</span>
            <span className="truncate text-ink/90">{c.title}</span>
          </li>
        ))}
        <li className="flex items-center gap-2.5 text-sm">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-neon-red/60 text-[#ff8a9a]"><Skull size={12} /></span>
          <span className="truncate text-[#ff8a9a]">Boss: {world.boss.name}</span>
        </li>
      </ol>

      <ButtonLink to={`/map/${world.id}`} variant={unlocked ? 'primary' : 'secondary'} className="mt-5 w-full">
        {unlocked ? 'Enter world' : 'Preview world'} <ArrowRight size={16} />
      </ButtonLink>
    </div>
  )
}
