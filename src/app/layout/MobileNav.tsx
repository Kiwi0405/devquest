import { Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { NAV_ITEMS } from '@/app/nav'
import { cn } from '@/lib/cn'

/** Thumb-reachable bottom bar for phones and small tablets, with a bottom sheet for the rest. */
export function MobileNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const primary = NAV_ITEMS.filter((n) => n.primaryMobile)
  const rest = NAV_ITEMS.filter((n) => !n.primaryMobile)
  const restActive = rest.some((n) => location.pathname.startsWith(n.to))

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen])

  const itemClass = (active: boolean) =>
    cn('flex flex-1 flex-col items-center gap-1 py-2 text-[10.5px] font-medium', active ? 'text-neon-cyan' : 'text-dim')

  return (
    <>
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              key="scrim"
              className="fixed inset-0 z-40 bg-void/70 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              key="sheet"
              id="more-sheet"
              role="dialog"
              aria-label="More destinations"
              className="panel-raised fixed inset-x-2 bottom-[calc(72px+env(safe-area-inset-bottom))] z-50 p-2 lg:hidden"
              initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            >
              <ul className="grid grid-cols-3 gap-1">
                {rest.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        cn('flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-center text-xs', isActive ? 'bg-neon-cyan/10 text-neon-cyan' : 'text-dim active:bg-white/5')
                      }
                    >
                      <Icon size={22} />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-night/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="flex">
          {primary.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex flex-1">
              <NavLink to={to} end={to === '/'} className={({ isActive }) => itemClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <Icon size={22} className={isActive ? 'drop-shadow-[0_0_6px_#00e5ff]' : ''} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li className="flex flex-1">
            <button
              className={itemClass(moreOpen || restActive)}
              aria-expanded={moreOpen}
              aria-controls="more-sheet"
              onClick={() => setMoreOpen((v) => !v)}
            >
              <Menu size={22} />
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}
