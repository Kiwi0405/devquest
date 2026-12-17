import { CloudOff, Coins, Flame, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/design/components/Logo'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { useAccount } from '@/features/account/AccountContext'
import { SyncChip } from '@/features/account/SyncStatus'
import { usePwa } from '@/features/pwa/pwaStore'
import { useProfile } from '@/features/player/PlayerContext'
import { levelForXp, rankForLevel } from '@/game/levels'
import { NotificationsMenu } from './NotificationsMenu'

export function TopHud({ onOpenSearch }: { onOpenSearch(): void }) {
  const profile = useProfile()
  const rank = rankForLevel(levelForXp(profile.xp))
  const character = getCharacter(profile.characterId)
  const account = useAccount()
  const { online } = usePwa()
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-void/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="lg:hidden" aria-label="DevQuest dashboard">
          <LogoMark className="h-9 w-9" />
        </Link>

        <div className="hidden min-w-0 shrink-0 xl:block">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-dim">Welcome back,</p>
          <p className="flex items-center gap-2.5">
            <span className="max-w-[180px] truncate font-display text-xl font-bold text-ink">{profile.nickname}</span>
            <span className="tag-slant bg-neon-purple/25 text-[#d9c6ff]">{rank.title.split(' ')[0]}</span>
          </p>
        </div>

        <button
          onClick={onOpenSearch}
          className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-4 text-left text-sm text-faint hover:border-line-strong sm:max-w-md xl:mx-auto"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search size={17} />
          <span className="truncate">Search worlds, pages…</span>
          <kbd aria-hidden="true" className="ml-auto hidden rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-faint sm:inline">{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-2 sm:gap-2.5 xl:ml-0">
          <SyncChip />
          {account.configured && account.status === 'guest' && (
            <Link to="/account" title="Guest save: only on this device. Create an account to keep it."
              className="hidden h-11 items-center gap-1.5 rounded-xl border border-neon-orange/40 bg-neon-orange/10 px-3 text-sm font-medium text-ink hover:border-neon-orange/70 lg:flex">
              <CloudOff size={16} className="text-neon-orange" /> Save progress
            </Link>
          )}
          <div className="hidden h-11 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 md:flex" title="Daily streak">
            <Flame size={16} className="text-neon-orange" />
            <span className="font-mono text-sm font-semibold">{profile.streak.current}</span>
            <span className="sr-only">day streak</span>
          </div>
          <div className="flex h-11 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3" title="Coins">
            <Coins size={16} className="text-neon-orange" />
            <span className="font-mono text-sm font-semibold">{profile.coins.toLocaleString()}</span>
            <span className="sr-only">coins</span>
          </div>
          <NotificationsMenu />
          <Link to="/profile" aria-label={`${profile.nickname}'s profile`} className="relative rounded-full">
            <CharacterAvatar character={character} tier={rank.tier} variant="ring" className="h-12 w-12" />
            <span aria-hidden className={online ? 'absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-void bg-neon-green shadow-[0_0_8px_#a3ff66]' : 'absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-void bg-faint'} />
          </Link>
        </div>
      </div>
    </header>
  )
}
