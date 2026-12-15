import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '@/app/nav'
import { LogoMark } from '@/design/components/Logo'
import { ProgressBar } from '@/design/components/ProgressBar'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { useProfile } from '@/features/player/PlayerContext'
import { levelProgress, rankForLevel } from '@/game/levels'
import { cn } from '@/lib/cn'

export function Sidebar() {
  const profile = useProfile()
  const lp = levelProgress(profile.xp)
  const rank = rankForLevel(lp.level)
  const character = getCharacter(profile.characterId)

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-night/80 backdrop-blur-xl lg:flex">
      <NavLink to="/" aria-label="DevQuest dashboard" className="flex flex-col items-center gap-2 px-5 pb-6 pt-7">
        <LogoMark className="h-14 w-14 drop-shadow-[0_0_18px_rgba(152,94,255,0.7)]" />
        <span className="font-display text-base font-bold tracking-[0.3em] text-ink">DEVQUEST</span>
      </NavLink>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-4">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3.5 rounded-xl border px-4 py-2.5 text-[14px] font-medium transition-all',
                    isActive
                      ? 'border-neon-purple/70 bg-gradient-to-r from-neon-purple/30 to-neon-purple/5 text-ink shadow-glow-purple'
                      : 'border-transparent text-dim hover:bg-white/5 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={18} className={isActive ? 'text-[#d9c6ff]' : 'text-faint group-hover:text-dim'} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <NavLink to="/profile" className="mx-4 mb-4 mt-3 block rounded-2xl border border-line bg-surface/60 p-3 hover:border-neon-purple/50">
        <div className="flex items-center gap-3">
          <CharacterAvatar character={character} tier={rank.tier} variant="ring" className="h-11 w-11" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-ink">Level {lp.level}</p>
            <p className="truncate text-xs text-dim">{rank.title}</p>
          </div>
        </div>
        <p className="mb-1.5 mt-3 font-mono text-[11px] text-dim">XP {profile.xp.toLocaleString()}</p>
        <ProgressBar value={lp.ratio} tone="purple" size="sm" label={`Level ${lp.level} progress`} />
      </NavLink>
    </aside>
  )
}
