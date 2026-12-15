import { Coins, Flame, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/design/components/Logo'
import { ProgressBar } from '@/design/components/ProgressBar'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { useProfile } from '@/features/player/PlayerContext'
import { levelProgress, rankForLevel } from '@/game/levels'
import { NotificationsMenu } from './NotificationsMenu'

export function TopHud({ onOpenSearch }: { onOpenSearch(): void }) {
  const profile = useProfile()
  const lp = levelProgress(profile.xp)
  const rank = rankForLevel(lp.level)
  const character = getCharacter(profile.characterId)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-void/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="lg:hidden" aria-label="DevQuest dashboard">
          <LogoMark className="h-8 w-8" />
        </Link>

        <button
          onClick={onOpenSearch}
          className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 text-left text-sm text-faint hover:border-line-strong sm:max-w-sm"
          aria-label="Search DevQuest"
        >
          <Search size={16} />
          <span className="truncate">Search…</span>
          <kbd className="ml-auto hidden rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-faint sm:inline">{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 py-2 md:flex" title="Daily streak">
            <Flame size={16} className="text-neon-orange" />
            <span className="font-mono text-sm font-semibold">{profile.streak.current}</span>
            <span className="sr-only">day streak</span>
          </div>

          <div className="hidden w-44 flex-col gap-1 rounded-xl border border-line bg-surface/60 px-3 py-1.5 md:flex" title={`${profile.xp.toLocaleString()} XP total`}>
            <div className="flex items-baseline justify-between font-mono text-[11px]">
              <span className="font-semibold text-neon-cyan">LV {lp.level}</span>
              <span className="text-dim">{lp.isMax ? 'MAX' : `${lp.xpIntoLevel}/${lp.xpForNextLevel} XP`}</span>
            </div>
            <ProgressBar value={lp.ratio} size="xs" label={`Level ${lp.level} progress`} />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 py-2" title="Coins">
            <Coins size={16} className="text-neon-orange" />
            <span className="font-mono text-sm font-semibold">{profile.coins.toLocaleString()}</span>
            <span className="sr-only">coins</span>
          </div>

          <NotificationsMenu />

          <Link to="/profile" aria-label={`${profile.nickname}'s profile`} className="rounded-xl ring-1 ring-line-strong hover:ring-neon-cyan/60">
            <CharacterAvatar character={character} tier={rank.tier} variant="head" className="h-10 w-10 rounded-xl" />
          </Link>
        </div>
      </div>
    </header>
  )
}
