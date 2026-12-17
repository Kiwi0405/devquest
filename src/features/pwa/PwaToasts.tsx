import { DownloadCloud, RefreshCw, WifiOff, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/design/components/Button'
import { dismissUpdate, reloadForUpdate, usePwa } from './pwaStore'

const SEEN_KEY = 'devquest:offline-ready-seen'

/** "New version ready" (reload when you like) and a one-time "DevQuest now works offline" note. */
export function PwaToasts() {
  const { needRefresh, offlineReady } = usePwa()
  const [showReady, setShowReady] = useState(false)
  const [reloading, setReloading] = useState(false)

  useEffect(() => {
    if (!offlineReady) return
    let seen = true
    try { seen = localStorage.getItem(SEEN_KEY) === '1'; localStorage.setItem(SEEN_KEY, '1') } catch { /* storage blocked */ }
    if (seen) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shown once, when the service worker first finishes
    setShowReady(true)
    const t = window.setTimeout(() => setShowReady(false), 8000)
    return () => window.clearTimeout(t)
  }, [offlineReady])

  if (!needRefresh && !showReady) return null
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[65] flex flex-col items-start gap-2 sm:inset-x-auto sm:bottom-5 sm:left-5 lg:left-[268px]">
      {needRefresh && (
        <div role="status" className="panel-raised pointer-events-auto flex w-full items-center gap-3 p-3 pr-2 sm:w-[380px]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan"><DownloadCloud size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-display font-semibold text-ink">A new version of DevQuest is ready</p>
            <p className="text-xs text-dim">Reload when you're between missions. Your code drafts are kept.</p>
          </div>
          <Button size="sm" disabled={reloading} onClick={() => { setReloading(true); void reloadForUpdate() }} icon={<RefreshCw size={14} className={reloading ? 'animate-spin' : undefined} />}>Reload</Button>
          <button onClick={dismissUpdate} className="rounded-lg p-1.5 text-dim hover:bg-white/5 hover:text-ink" aria-label="Later"><X size={15} /></button>
        </div>
      )}
      {showReady && !needRefresh && (
        <div role="status" className="panel-raised pointer-events-auto flex w-full items-center gap-3 p-3 pr-2 sm:w-[380px]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-neon-green/50 bg-neon-green/10 text-neon-green"><WifiOff size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-display font-semibold text-ink">DevQuest now works offline</p>
            <p className="text-xs text-dim">Lessons, quizzes and coding missions open without a connection.</p>
          </div>
          <button onClick={() => setShowReady(false)} className="rounded-lg p-1.5 text-dim hover:bg-white/5 hover:text-ink" aria-label="Dismiss"><X size={15} /></button>
        </div>
      )}
    </div>
  )
}
