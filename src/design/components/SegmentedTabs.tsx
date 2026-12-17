import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface Segment<T extends string> { id: T; label: string; icon?: ReactNode; badge?: number }

/**
 * Thumb-sized tab switcher for phones (Code / Preview / Console). Arrow keys move between tabs.
 * The panels themselves stay mounted, so switching never loses a running preview or the editor's state.
 */
export function SegmentedTabs<T extends string>({ value, onChange, segments, label, idPrefix, className }: {
  value: T
  onChange(id: T): void
  segments: Segment<T>[]
  label: string
  /** Panels use `${idPrefix}-panel-${id}` as their id. */
  idPrefix: string
  className?: string
}) {
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = segments.findIndex((s) => s.id === value)
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = segments[(i + step + segments.length) % segments.length]
    onChange(next.id)
    document.getElementById(`${idPrefix}-tab-${next.id}`)?.focus()
  }
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn('grid gap-1 rounded-xl border border-line bg-surface/80 p-1 backdrop-blur', className)} style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}>
      {segments.map((s) => {
        const active = s.id === value
        return (
          <button
            key={s.id}
            id={`${idPrefix}-tab-${s.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${s.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(s.id)}
            className={cn('flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors',
              active ? 'bg-neon-purple/25 text-ink shadow-[inset_0_0_0_1px_rgb(152_94_255/0.5)]' : 'text-dim hover:text-ink')}
          >
            {s.icon}
            {s.label}
            {s.badge ? <span className="rounded bg-neon-red/25 px-1.5 font-mono text-[10px] text-[#ff8a9a]" aria-label={`${s.badge} errors`}>{s.badge}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
