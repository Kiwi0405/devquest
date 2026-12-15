import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '@/app/nav'
import { Logo } from '@/design/components/Logo'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { getCharacter } from '@/features/characters/characters'
import { useProfile } from '@/features/player/PlayerContext'
import { levelForXp, rankForLevel } from '@/game/levels'
import { cn } from '@/lib/cn'

export function Sidebar() {
  const profile = useProfile()
  const level = levelForXp(profile.xp)
  const rank = rankForLevel(level)
  const character = getCharacter(profile.characterId)

  return (
    <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-night/70 backdrop-blur-xl lg:flex">
      <div className="px-5 pb-4 pt-5">
        <NavLink to="/" aria-label="DevQuest dashboard">
          <Logo />
        </NavLink>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
                    isActive ? 'bg-neon-cyan/10 text-ink' : 'text-dim hover:bg-white/5 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden
                      className={cn(
                        'absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-neon-cyan shadow-[0_0_10px_#00e5ff] transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <Icon size={18} className={isActive ? 'text-neon-cyan' : 'text-faint group-hover:text-dim'} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <NavLink to="/profile" className="m-3 flex items-center gap-3 rounded-2xl border border-line bg-surface/60 p-2.5 hover:border-line-strong">
        <CharacterAvatar character={character} tier={rank.tier} variant="head" className="h-11 w-11 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-ink">{profile.nickname}</p>
          <p className="truncate text-xs text-dim">Lv {level} · {rank.title}</p>
        </div>
      </NavLink>
    </aside>
  )
}
