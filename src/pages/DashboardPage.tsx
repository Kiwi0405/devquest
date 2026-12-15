import { ArrowRight, Coins, Flame, Map, Star, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import { ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel, SectionTitle } from '@/design/components/Panel'
import { ProgressBar } from '@/design/components/ProgressBar'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { useProfile } from '@/features/player/PlayerContext'
import { levelProgress, nextRank, rankForLevel } from '@/game/levels'

/**
 * Phase 1 Command Center: identity, level and real stats from the save.
 * Quests, missions and recommendations are added in Phases 2-3 when the
 * curriculum and game engine exist; nothing here is placeholder data.
 */
export function DashboardPage() {
  const profile = useProfile()
  const character = getCharacter(profile.characterId)
  const lp = levelProgress(profile.xp)
  const rank = rankForLevel(lp.level)
  const upcoming = nextRank(lp.level)

  return (
    <div className="space-y-6">
      <Panel raised className="hud-cut relative overflow-hidden p-0">
        <div className="grid-bg absolute inset-0 opacity-60" aria-hidden />
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: character.accent, opacity: 0.16 }} aria-hidden />
        <div className="relative grid items-center gap-6 p-5 sm:p-8 md:grid-cols-[200px_1fr]">
          <CharacterAvatar character={character} tier={rank.tier} className="mx-auto aspect-[5/6] w-40 rounded-2xl ring-1 ring-line-strong md:w-full" />
          <div>
            <p className="eyebrow">Command Center</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Welcome, {profile.nickname}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip tone="cyan">Level {lp.level}</Chip>
              <Chip tone="purple">{rank.title}</Chip>
              <Chip>{character.name} · {character.title}</Chip>
            </div>
            <div className="mt-6 max-w-xl">
              <div className="mb-2 flex justify-between font-mono text-xs text-dim">
                <span>Level {lp.level}</span>
                <span>{lp.isMax ? 'Max level' : `${lp.xpIntoLevel} / ${lp.xpForNextLevel} XP to level ${lp.level + 1}`}</span>
              </div>
              <ProgressBar value={lp.ratio} size="md" label={`Progress to level ${lp.level + 1}`} />
              {upcoming && <p className="mt-2 text-xs text-faint">Next rank: <span className="text-dim">{upcoming.title}</span> at level {upcoming.minLevel}</p>}
            </div>
          </div>
        </div>
      </Panel>

      <section aria-label="Your stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<Star size={18} className="text-neon-cyan" />} label="Total XP" value={profile.xp.toLocaleString()} />
        <Stat icon={<Coins size={18} className="text-neon-orange" />} label="Coins" value={profile.coins.toLocaleString()} />
        <Stat icon={<Flame size={18} className="text-neon-orange" />} label="Day streak" value={String(profile.streak.current)} sub={`Best ${profile.streak.best}`} />
        <Stat icon={<Trophy size={18} className="text-neon-purple" />} label="Rank" value={rank.title.split(' ')[0]} sub={`Tier ${rank.tier + 1} of 5`} />
      </section>

      <Panel className="p-5 sm:p-6">
        <SectionTitle eyebrow="Your journey" title="First destination: Foundation Forest" />
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <p className="flex-1 text-dim">
            HTML, CSS, layout and accessibility, taught through missions you solve in real code. The world map and its missions open
            in the next build phases. Your progress will be saved as soon as they do.
          </p>
          <ButtonLink to="/map" variant="secondary" icon={<Map size={16} />}>
            View the World Map <ArrowRight size={16} />
          </ButtonLink>
        </div>
      </Panel>
    </div>
  )
}

function Stat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-dim">{icon}{label}</div>
      <p className="mt-2 font-display text-2xl font-bold text-ink">{value}</p>
      {sub && <p className="text-xs text-faint">{sub}</p>}
    </Panel>
  )
}
