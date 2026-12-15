import { Bell, BellOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { usePlayer } from '@/features/player/PlayerContext'
import { timeAgo } from '@/lib/time'

export function NotificationsMenu() {
  const { notifications, markAllNotificationsRead } = usePlayer()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const unread = notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={wrap} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface/60 text-dim hover:border-line-strong hover:text-ink"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-neon-purple px-1 font-mono text-[10px] font-bold text-white shadow-[0_0_10px_#985eff]">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="panel-raised absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-semibold">Notifications</h2>
              <button
                onClick={() => void markAllNotificationsRead()}
                disabled={unread === 0}
                className="text-xs font-medium text-neon-cyan hover:underline disabled:text-faint disabled:no-underline"
              >
                Mark all read
              </button>
            </div>
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-dim">
                <BellOff size={22} className="text-faint" />
                Nothing yet. Rewards and achievements will appear here.
              </div>
            ) : (
              <ul className="max-h-80 divide-y divide-line overflow-y-auto">
                {notifications.map((n) => (
                  <li key={n.id} className="flex gap-3 px-4 py-3">
                    <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-faint/40' : 'bg-neon-cyan shadow-[0_0_8px_#00e5ff]'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-dim">{n.body}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-faint">{timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
