import { Coins, FolderGit2, Globe2, Pencil, Sparkles, Star, Swords, Workflow } from 'lucide-react'
import { ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { PanelHeader } from '@/design/components/PanelHeader'
import { ProgressBar } from '@/design/components/ProgressBar'
import { WORLDS } from '@/curriculum/worlds'
import { AchievementBadge } from '@/features/achievements/AchievementBadge'
import { ACTIVITY_META } from '@/features/activity/ActivityIcon'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { CharacterDossier } from '@/features/characters/CharacterPicker'
import { getCharacter } from '@/features/characters/characters'
import { usePlayer, useProfile } from '@/features/player/PlayerContext'
import { WorldScene } from '@/features/worlds/WorldScene'
import { ACHIEVEMENTS } from '@/game/achievements'
import { levelProgress, nextRank, rankForLevel } from '@/game/levels'
import { isWorldUnlocked, worldStats } from '@/game/progress'
import { timeAgo } from '@/lib/time'

export function ProfilePage() {
  const profile = useProfile()
  const { progress, activity } = usePlayer()
  const character = getCharacter(profile.characterId)
  const lp = levelProgress(profile.xp)
  const rank = rankForLevel(lp.level)
  const upcoming = nextRank(lp.level)
  const missionsDone = Object.keys(progress.missions).length
  const assisted = Object.values(progress.missions).filter((m) => m.assisted).length
  const worldsDone = Object.keys(progress.bossesDefeated).length
  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <Panel raised className="hud-cut relative overflow-hidden p-0 xl:col-span-12">
        <div className="absolute inset-0 opacity-40"><WorldScene world="city" className="h-full w-full" /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/40" aria-hidden />
        <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[220px_1fr]">
          <CharacterAvatar character={character} tier={rank.tier} className="mx-auto aspect-[5/6] w-44 rounded-2xl ring-2 ring-neon-purple/60 shadow-glow-purple md:w-full" />
          <div>
            <p className="eyebrow">Developer profile</p>
            <h1 className="title-hero mt-2 text-5xl">{profile.nickname}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="tag-slant bg-neon-purple/30 text-[#e2d4ff]">{rank.title}</span>
              <Chip tone="cyan">Level {lp.level}</Chip>
              <Chip>Joined {joined}</Chip>
            </div>
            <div className="mt-5 max-w-lg">
              <div className="mb-1.5 flex justify-between font-mono text-xs text-dim">
                <span>{profile.xp.toLocaleString()} XP total</span>
                <span>{lp.isMax ? 'Max level' : `${lp.xpForNextLevel - lp.xpIntoLevel} XP to level ${lp.level + 1}`}</span>
              </div>
              <ProgressBar value={lp.ratio} tone="pink" size="md" label={`Level ${lp.level} progress`} />
              {upcoming && <p className="mt-2 text-xs text-dim">Character evolves at level {upcoming.minLevel}: <span className="text-ink">{upcoming.title}</span></p>}
            </div>
            <ButtonLink to="/settings" variant="secondary" size="sm" className="mt-5" icon={<Pencil size={14} />}>Edit character & name</ButtonLink>
          </div>
        </div>
      </Panel>

      <section aria-label="Statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 xl:col-span-12">
        {[
          { icon: Star, label: 'Total XP', value: profile.xp.toLocaleString(), color: '#00e5ff' },
          { icon: Coins, label: 'Coins', value: profile.coins.toLocaleString(), color: '#ffaa48' },
          { icon: Swords, label: 'Missions', value: missionsDone, sub: `${missionsDone - assisted} solo · ${assisted} AI-assisted`, color: '#985eff' },
          { icon: Globe2, label: 'Worlds cleared', value: `${worldsDone} / ${WORLDS.length}`, color: '#a3ff66' },
          { icon: Workflow, label: 'Skills mastered', value: 0, sub: 'Skill tree: phase 3', color: '#ff4fd8' },
          { icon: FolderGit2, label: 'Projects', value: 0, sub: 'Projects: phase 4', color: '#477bff' },
        ].map((s) => (
          <Panel key={s.label} className="p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-dim"><s.icon size={14} color={s.color} />{s.label}</p>
            <p className="mt-2 font-display text-2xl font-bold">{s.value}</p>
            {s.sub && <p className="text-[11px] text-faint">{s.sub}</p>}
          </Panel>
        ))}
      </section>

      <Panel className="p-5 xl:col-span-5">
        <PanelHeader title="Character" to="/settings" linkLabel="Change" />
        <div className="flex gap-4">
          <CharacterAvatar character={character} variant="ring" tier={rank.tier} className="h-20 w-20 shrink-0" />
          <CharacterDossier character={character} compact />
        </div>
      </Panel>

      <Panel className="p-5 xl:col-span-7">
        <PanelHeader title="Worlds" to="/map" linkLabel="Open map" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {WORLDS.map((w) => {
            const open = isWorldUnlocked(WORLDS, w.id, progress)
            const s = worldStats(w, progress)
            return (
              <li key={w.id} className="overflow-hidden rounded-xl border border-line">
                <WorldScene world={w.id} locked={!open} className="aspect-[2/1] w-full" />
                <div className="p-2.5">
                  <p className="truncate font-display text-xs font-semibold uppercase">{w.name}</p>
                  <p className="text-[11px] text-dim">{open ? `${Math.round(s.ratio * 100)}% · ${s.bossDefeated ? 'Boss defeated' : 'In progress'}` : 'Locked'}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel className="p-5 xl:col-span-7">
        <PanelHeader title="Achievements" to="/achievements" extra={<span className="font-mono text-xs text-dim">0 / {ACHIEVEMENTS.length}</span>} />
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5">
          {ACHIEVEMENTS.map((a) => <li key={a.id}><AchievementBadge achievement={a} unlocked={false} size="sm" /></li>)}
        </ul>
      </Panel>

      <Panel className="p-5 xl:col-span-5">
        <PanelHeader title="Learning history" />
        {activity.length === 0 ? (
          <p className="text-sm text-dim">No activity yet.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-line-strong pl-5">
            {activity.map((a) => {
              const meta = ACTIVITY_META[a.kind]
              return (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[29px] top-0.5 grid h-4 w-4 place-items-center rounded-full border-2 bg-void" style={{ borderColor: meta.color }} />
                  <p className="text-sm text-ink">{a.label}</p>
                  <p className="font-mono text-[10px] text-faint">{meta.title} · {timeAgo(a.createdAt)}</p>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-faint"><Sparkles size={12} /> AI-assisted and solo completions are tracked separately, and never penalised.</p>
      </Panel>
    </div>
  )
}
