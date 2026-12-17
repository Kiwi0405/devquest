import { ArrowLeft, Check, Construction, Lock, Play, Skull, Target } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Dialog } from '@/design/components/Dialog'
import { Panel } from '@/design/components/Panel'
import { ProgressRing } from '@/design/components/ProgressRing'
import { allMissions, getWorld, WORLDS } from '@/curriculum/worlds'
import type { MissionOutline } from '@/curriculum/types'
import { KIND_META, MissionCard } from '@/features/missions/MissionCard'
import { usePlayer } from '@/features/player/PlayerContext'
import { WorldScene } from '@/features/worlds/WorldScene'
import { bossAvailable, chapterDone, isWorldUnlocked, missionState, unlockingWorld, worldStats } from '@/game/progress'
import { NotFoundPage } from './NotFoundPage'

export function WorldDetailPage() {
  const { worldId } = useParams()
  const world = getWorld(worldId)
  const { progress } = usePlayer()
  const [briefing, setBriefing] = useState<MissionOutline | null>(null)
  const navigate = useNavigate()
  if (!world) return <NotFoundPage />

  const unlocked = isWorldUnlocked(WORLDS, world.id, progress)
  const stats = worldStats(world, progress)
  const prev = unlockingWorld(WORLDS, world)
  const bossOpen = unlocked && bossAvailable(world, progress)
  const missionNumber = new Map(allMissions(world).map((m, i) => [m.id, i + 1]))

  return (
    <div className="space-y-5">
      <ButtonLink to="/map" variant="ghost" size="sm" icon={<ArrowLeft size={16} />}>World map</ButtonLink>

      <Panel className="relative overflow-hidden p-0">
        <WorldScene world={world.id} locked={!unlocked} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/20" aria-hidden />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <span className="tag-slant bg-neon-purple/30 text-[#e2d4ff]">World {String(world.order).padStart(2, '0')}</span>
            <h1 className="title-hero mt-3 text-4xl sm:text-6xl">{world.name}</h1>
            <p className="mt-2 font-medium" style={{ color: world.accent }}>{world.tagline}</p>
            <p className="mt-3 text-sm leading-relaxed text-dim">{world.story}</p>
            {!unlocked && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-line-strong bg-void/70 px-3 py-2 text-sm text-dim">
                <Lock size={15} /> Preview only. Defeat <b className="text-ink">{prev?.boss.name}</b> to unlock.
              </p>
            )}
          </div>
          <div className="panel-raised flex items-center gap-5 p-5">
            <ProgressRing value={stats.ratio} label={`${world.name} progress`} size={104} />
            <dl className="space-y-2 text-sm">
              <div><dt className="text-[11px] uppercase tracking-wider text-dim">Missions</dt><dd className="font-mono">{stats.missionsDone} / {stats.missionsTotal}</dd></div>
              <div><dt className="text-[11px] uppercase tracking-wider text-dim">Chapters</dt><dd className="font-mono">{stats.chaptersDone} / {stats.chaptersTotal}</dd></div>
            </dl>
          </div>
        </div>
      </Panel>

      <div className="space-y-4">
        {world.chapters.map((chapter, ci) => (
          <Panel key={chapter.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: world.accent }}>Chapter {ci + 1}</p>
                <h2 className="mt-0.5 text-xl font-semibold">{chapter.title}</h2>
                <p className="mt-1 text-sm text-dim">{chapter.summary}</p>
              </div>
              {chapterDone(chapter, progress) && <Chip tone="green">Cleared</Chip>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{chapter.topics.map((t) => <Chip key={t}>{t}</Chip>)}</div>
            {chapter.missions.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {chapter.missions.map((m) => (
                  <MissionCard key={m.id} mission={m} index={missionNumber.get(m.id) ?? 0} state={unlocked ? missionState(world, m.id, progress) : 'locked'} onOpen={() => setBriefing(m)} />
                ))}
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-line-strong p-3 text-sm text-dim">
                <Construction size={15} className="shrink-0 text-neon-orange" /> Missions for this chapter are being written. They are added world by world from build phase 3.
              </p>
            )}
          </Panel>
        ))}

        <Panel className="relative overflow-hidden border-neon-red/40 p-5 sm:p-6">
          <div className="absolute inset-0 bg-gradient-to-r from-neon-red/15 to-transparent" aria-hidden />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-neon-red/70 bg-neon-red/10 text-[#ff8a9a] shadow-[0_0_24px_-4px_#ff4b64]"><Skull size={30} /></span>
            <div className="flex-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ff8a9a]">Final boss · {world.boss.xp} XP</p>
              <h2 className="text-2xl font-bold">{world.boss.name}</h2>
              <p className="text-sm text-dim">{world.boss.title}. {world.boss.description}</p>
              <p className="mt-2 flex items-start gap-2 text-sm text-ink/90"><Target size={15} className="mt-0.5 shrink-0 text-[#ff8a9a]" />{world.boss.challenge}</p>
            </div>
            {stats.bossDefeated ? (
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <Chip tone="green" icon={<Check size={12} />}>Defeated</Chip>
                <ButtonLink to={`/map/${world.id}/boss`} variant="secondary" size="sm">Rematch</ButtonLink>
              </div>
            ) : bossOpen ? (
              <ButtonLink to={`/map/${world.id}/boss`} variant="danger" icon={<Skull size={16} />}>Face the boss</ButtonLink>
            ) : (
              <p className="text-sm text-dim sm:max-w-[180px] sm:text-right">Opens after every mission in this world is cleared.</p>
            )}
          </div>
        </Panel>
      </div>

      <Dialog open={!!briefing} onClose={() => setBriefing(null)} title={briefing ? `Mission briefing: ${briefing.title}` : ''} className="w-[min(560px,calc(100vw-24px))]">
        {briefing && (
          <div>
            <div className="flex flex-wrap gap-2">
              <Chip tone="purple">{KIND_META[briefing.kind].label}</Chip>
              <Chip>{briefing.difficulty}</Chip>
              <Chip tone="cyan">{briefing.xp} XP</Chip>
              <Chip tone="green">{world.name}</Chip>
            </div>
            <p className="mt-4 rounded-xl border-l-2 border-neon-purple bg-neon-purple/10 p-4 text-[15px] italic leading-relaxed">“{briefing.story}”</p>
            <h3 className="panel-title mt-5">Objectives</h3>
            <ul className="mt-2 space-y-2">
              {briefing.objectives.map((o) => <li key={o} className="flex gap-2 text-sm text-ink/90"><Target size={15} className="mt-0.5 shrink-0 text-neon-cyan" />{o}</li>)}
            </ul>
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              {(() => {
                const st = unlocked ? missionState(world, briefing.id, progress) : 'locked'
                if (st === 'locked') return (<><p className="flex items-center gap-1.5 text-xs text-dim"><Lock size={13} /> {unlocked ? 'Clear the previous mission to open this one.' : `Defeat ${prev?.boss.name} to unlock this world.`}</p><Button disabled>Locked</Button></>)
                return (<><p className="text-xs text-dim">{st === 'completed' ? 'Cleared. Replays are practice: no extra XP, but they count for daily quests.' : 'Your code is checked automatically in a safe sandbox.'}</p>
                  <Button icon={<Play size={16} fill="currentColor" />} onClick={() => navigate(`/missions/${briefing.id}`)}>{st === 'completed' ? 'Replay mission' : 'Start mission'}</Button></>)
              })()}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
