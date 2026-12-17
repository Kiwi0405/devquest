import { CloudOff, Loader2, RefreshCw, TriangleAlert, X } from 'lucide-react'
import { usePwa } from '@/features/pwa/pwaStore'
import { useSyncStatus } from './useSyncStatus'
import { cn } from '@/lib/cn'

/** HUD chip: "Offline", "3 waiting to sync" (tap to sync now) or "Syncing…". Hidden when everything is saved. */
export function SyncChip({ className }: { className?: string }) {
  const { status, repo } = useSyncStatus()
  const { online } = usePwa()
  const offline = !online || status.offline
  if (status.syncing) {
    return (
      <span role="status" className={cn('flex h-11 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 text-sm', className)}>
        <Loader2 size={16} className="animate-spin text-neon-cyan" /> <span className="hidden sm:inline">Syncing…</span><span className="sr-only sm:hidden">Syncing</span>
      </span>
    )
  }
  if (!offline && !status.pending) return null
  const waiting = status.pending ? `${status.pending} waiting to sync` : null
  const title = offline
    ? `You're offline. ${repo ? 'Missions you clear are saved on this device and sync when you reconnect.' : 'Your guest save is on this device, so you can keep playing.'}`
    : 'Some offline work has not reached your account yet. Tap to sync now.'
  const label = offline ? (waiting ? `Offline · ${status.pending}` : 'Offline') : waiting
  const body = (
    <>
      {offline ? <CloudOff size={16} className="text-neon-orange" /> : <RefreshCw size={16} className="text-neon-cyan" />}
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{offline ? `Offline${waiting ? `, ${waiting}` : ''}` : waiting}</span>
      {offline && status.pending > 0 && <span aria-hidden className="font-mono text-xs sm:hidden">{status.pending}</span>}
    </>
  )
  const cls = cn('flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm', offline ? 'border-neon-orange/40 bg-neon-orange/10' : 'border-neon-cyan/40 bg-neon-cyan/10 hover:border-neon-cyan/70', className)
  if (offline || !repo) return <span role="status" title={title} className={cls}>{body}</span>
  return <button type="button" title={title} onClick={() => void repo.flush()} className={cls}>{body}</button>
}

/** What the server refused while syncing offline work (e.g. a mission that was already cleared on another device). */
export function SyncNotes() {
  const { status, repo } = useSyncStatus()
  if (!repo || !status.dropped.length) return null
  return (
    <div role="alert" className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-neon-orange/40 bg-neon-orange/10 p-4 text-sm sm:mx-6 lg:mx-8">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-neon-orange" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Some offline work wasn't saved to your account</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-dim">
          {status.dropped.slice(-5).map((d, i) => <li key={i}>{d}</li>)}
        </ul>
        <p className="mt-1 text-dim">Your progress now shows what your account holds.</p>
      </div>
      <button type="button" onClick={() => repo.dismissDropped()} aria-label="Dismiss" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-dim hover:bg-raised hover:text-ink">
        <X size={16} />
      </button>
    </div>
  )
}
