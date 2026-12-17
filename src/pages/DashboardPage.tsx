import { ArrowRight, Check, Coins, Flame, Lock, Map as MapIcon, Play, Skull, Star, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '@/design/components/Button'
import { Panel } from '@/design/components/Panel'
import { PanelHeader } from '@/design/components/PanelHeader'
import { ProgressBar } from '@/design/components/ProgressBar'
import { ProgressRing } from '@/design/components/ProgressRing'
import { WORLDS } from '@/curriculum/worlds'
import { AchievementBadge } from '@/features/achievements/AchievementBadge'
import { ACTIVITY_META } from '@/features/activity/ActivityIcon'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { usePlayer, useProfile } from '@/features/player/PlayerContext'
import { InstallBanner } from '@/features/pwa/InstallBanner'
import { WorldScene } from '@/features/worlds/WorldScene'
import { ACHIEVEMENTS } from '@/game/achievements'
import { QUEST_BY_ID } from '@/game/dailyQuests'
import { levelProgress, rankForLevel } from '@/game/levels'
import { bossAvailable, currentWorld, isWorldUnlocked, nextStep, worldStats } from '@/game/progress'
import { timeAgo } from '@/lib/time'

/** Command Center. Every number here comes from the player's save; nothing is placeholder data. */
export function DashboardPage() {
  const profile = useProfile()
  const { progress, activity, records } = usePlayer()
  const character = getCharacter(profile.characterId)
  const lp = levelProgress(profile.xp)
  const rank = rankForLevel(lp.level)
  const world = currentWorld(WORLDS, progress)
  const stats = worldStats(world, progress)
  const step = nextStep(world, progress)
  const [titleTop, ...titleRest] = world.name.split(' ')
  const unlockedAchievements = new Set(Object.keys(records.achievements))
  const bossReady = bossAvailable(world, progress) && !progress.bossesDefeated[world.id]

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <InstallBanner />
      {/* Hero: current world */}
      <Panel className="relative overflow-hidden p-0 xl:col-span-8">
        <WorldScene world={world.id} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/80 to-void/10" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-t from-void/90 via-transparent to-transparent md:hidden" aria-hidden />
        <div className="relative grid gap-5 p-5 sm:p-7 md:grid-cols-[1fr_230px] md:items-center">
          <div className="max-w-md">
            <span className="tag-slant bg-neon-purple/30 text-[#e2d4ff]">Current world · {String(world.order).padStart(2, '0')}</span>
            <h1 className="title-hero mt-4 text-4xl sm:text-6xl">
              <span className="block text-ink">{titleTop}</span>
              <span className="block bg-gradient-to-r from-[#b48dff] to-neon-pink bg-clip-text pr-2 text-transparent">{titleRest.join(' ')}</span>
            </h1>
            <p className="mt-3 font-medium text-ink">{world.environment}</p>
            <p className="mt-2 text-sm leading-relaxed text-dim">{world.tagline} {world.story.split('. ')[0]}.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {bossReady ? (
                <ButtonLink to={`/map/${world.id}/boss`} icon={<Skull size={16} />}>Fight {world.boss.name}</ButtonLink>
              ) : step?.mission ? (
                <ButtonLink to={`/missions/${step.mission.id}`} icon={<Play size={16} fill="currentColor" />}>{stats.missionsDone ? 'Continue' : 'Start'} mission</ButtonLink>
              ) : (
                <ButtonLink to={`/map/${world.id}`} icon={<Play size={16} fill="currentColor" />}>Enter world</ButtonLink>
              )}
              <ButtonLink to="/map" variant="secondary" icon={<MapIcon size={16} />}>World map</ButtonLink>
            </div>
          </div>

          <div className="panel-raised p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-dim">World progress</p>
            {step ? (
              <>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-[#c3a2ff]">Chapter {world.chapters.indexOf(step.chapter) + 1}</p>
                <p className="font-display text-base font-semibold uppercase">{step.chapter.title}</p>
              </>
            ) : (
              <p className="mt-2 font-display text-base font-semibold uppercase text-neon-red">Boss: {world.boss.name}</p>
            )}
            <div className="my-4 flex justify-center"><ProgressRing value={stats.ratio} label={`${world.name} progress`} /></div>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-dim">Missions</dt><dd className="font-mono">{stats.missionsDone} / {stats.missionsTotal}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-dim">Chapters</dt><dd className="font-mono">{stats.chaptersDone} / {stats.chaptersTotal}</dd></div>
            </dl>
            {step?.mission && <p className="mt-3 border-t border-line pt-3 text-xs text-dim">Next: <span className="text-ink">{step.mission.title}</span></p>}
          </div>
        </div>
      </Panel>

      {/* Worlds list */}
      <Panel className="p-5 xl:col-span-4">
        <PanelHeader title="Your worlds" to="/map" linkLabel="Open map" />
        <ul className="space-y-2.5">
          {WORLDS.map((w) => {
            const unlocked = isWorldUnlocked(WORLDS, w.id, progress)
            const s = worldStats(w, progress)
            return (
              <li key={w.id}>
                <Link to={`/map/${w.id}`} className="group flex items-center gap-3 rounded-xl border border-line bg-void/30 p-2 hover:border-neon-purple/50">
                  <WorldScene world={w.id} locked={!unlocked} className="h-14 w-20 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold uppercase text-ink">{w.name}</p>
                    {unlocked ? (
                      <>
                        <p className="text-[11px] text-dim">Progress {Math.round(s.ratio * 100)}%</p>
                        <ProgressBar value={s.ratio} size="xs" tone={w.order % 2 ? 'purple' : 'cyan'} label={`${w.name} progress`} className="mt-1.5" />
                      </>
                    ) : (
                      <p className="flex items-center gap-1 text-[11px] text-dim"><Lock size={11} /> Defeat {WORLDS[w.order - 2].boss.name}</p>
                    )}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </Panel>

      {/* Recent activity */}
      <Panel className="p-5 xl:col-span-7">
        <PanelHeader title="Recent activity" to="/profile" linkLabel="History" />
        {activity.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-6 text-center text-sm text-dim">Your missions, boss fights and rewards will appear here.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {activity.slice(0, 4).map((a) => {
              const meta = ACTIVITY_META[a.kind]
              return (
                <li key={a.id} className="flex flex-col items-center rounded-xl border border-line bg-void/30 p-4 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full border" style={{ borderColor: meta.color, color: meta.color, boxShadow: `0 0 16px -4px ${meta.color}` }}>
                    <meta.icon size={22} />
                  </span>
                  <p className="mt-3 font-display text-xs font-semibold uppercase tracking-wide">{meta.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-dim">{a.label}</p>
                  <p className="mt-2 font-mono text-[10px] text-faint">{timeAgo(a.createdAt)}</p>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      {/* Player profile */}
      <Panel className="p-5 xl:col-span-5">
        <PanelHeader title="Player profile" to="/profile" />
        <div className="flex items-center gap-4">
          <CharacterAvatar character={character} tier={rank.tier} variant="ring" className="h-24 w-24 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-display text-2xl font-bold">{profile.nickname}</p>
            <p className="text-sm text-[#c3a2ff]">{rank.title}</p>
            <p className="text-xs text-dim">{character.name} · {character.title}</p>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-4 divide-x divide-line rounded-xl border border-line bg-void/30 py-3 text-center">
          <Stat icon={<Star size={14} className="text-neon-cyan" />} label="Level" value={lp.level} />
          <Stat icon={<Trophy size={14} className="text-neon-purple" />} label="XP" value={profile.xp.toLocaleString()} />
          <Stat icon={<Coins size={14} className="text-neon-orange" />} label="Coins" value={profile.coins.toLocaleString()} />
          <Stat icon={<Flame size={14} className="text-neon-orange" />} label="Streak" value={profile.streak.current} />
        </dl>
        <Link to={`/map/${world.id}`} className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-void/30 p-2 pr-3 hover:border-neon-purple/50">
          <WorldScene world={world.id} className="h-10 w-14 rounded-md" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-dim">Exploring</span>
            <span className="block truncate font-display text-sm font-semibold uppercase">{world.name}</span>
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-neon-purple text-white shadow-glow-purple"><ArrowRight size={16} /></span>
        </Link>
      </Panel>

      {/* Daily quests */}
      <Panel className="p-5 xl:col-span-4">
        <PanelHeader title="Daily quests" to="/achievements" linkLabel="Rewards" extra={<span className="font-mono text-xs text-dim">{records.daily.quests.filter((q) => q.done).length} / 3</span>} />
        <ul className="space-y-3">
          {records.daily.quests.map((q) => {
            const def = QUEST_BY_ID.get(q.id)!
            return (
              <li key={q.id} className="rounded-xl border border-line bg-void/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex items-center gap-1.5 text-sm font-medium ${q.done ? 'text-neon-green' : 'text-ink'}`}>{q.done && <Check size={14} />}{def.title}</span>
                  <span className="flex items-center gap-1 font-mono text-xs text-neon-orange"><Coins size={12} />{def.coins}</span>
                </div>
                <p className="mt-0.5 text-xs text-dim">{def.description}</p>
                <ProgressBar value={q.progress / def.target} label={`${def.title} progress`} tone={q.done ? 'green' : 'cyan'} size="xs" className="mt-2" />
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-[11px] text-dim">New quests every day. Coins are cosmetic only.</p>
      </Panel>

      {/* Achievements */}
      <Panel className="p-5 xl:col-span-8">
        <PanelHeader title="Achievements" to="/achievements" extra={<span className="font-mono text-xs text-dim">{unlockedAchievements.size} / {ACHIEVEMENTS.length} unlocked</span>} />
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5">
          {ACHIEVEMENTS.map((a) => <li key={a.id}><AchievementBadge achievement={a} unlocked={unlockedAchievements.has(a.id)} /></li>)}
        </ul>
      </Panel>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="px-1">
      <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-dim">{icon}{label}</dt>
      <dd className="mt-1 font-display text-lg font-bold">{value}</dd>
    </div>
  )
}
