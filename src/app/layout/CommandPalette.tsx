import { CornerDownLeft, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Globe2 } from 'lucide-react'
import { NAV_ITEMS } from '@/app/nav'
import { allMissions, WORLDS } from '@/curriculum/worlds'
import { KIND_META } from '@/features/missions/MissionCard'
import { Dialog } from '@/design/components/Dialog'
import { cn } from '@/lib/cn'

/**
 * Global search (Ctrl/Cmd+K). Phase 1 indexes destinations; worlds, missions
 * and lessons are added to the index as the curriculum lands in Phase 3.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose(): void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Search DevQuest" className="w-[min(560px,calc(100vw-24px))]">
      {/* Mounted only while open, so every opening starts with a fresh query. */}
      <PaletteBody onClose={onClose} />
    </Dialog>
  )
}

function PaletteBody({ onClose }: { onClose(): void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const worldEntries = WORLDS.map((w) => ({
      to: `/map/${w.id}`, label: w.name, icon: Globe2,
      description: `World ${w.order} · ${w.chapters.map((c) => c.topics.join(', ')).join(', ')}`,
    }))
    const missionEntries = WORLDS.flatMap((w) => allMissions(w).map((m) => ({
      to: `/missions/${m.id}`, label: m.title, icon: KIND_META[m.kind].icon,
      description: `${KIND_META[m.kind].label} · ${w.name} · ${m.objectives.join(', ')}`,
    })))
    const all = [...NAV_ITEMS, ...worldEntries, ...missionEntries]
    if (!q) return NAV_ITEMS
    return all.filter((n) => `${n.label} ${n.description}`.toLowerCase().includes(q)).slice(0, 12)
  }, [query])

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  const go = (to: string) => {
    onClose()
    navigate(to)
  }

  return (
    <>
      <label className="flex items-center gap-3 rounded-xl border border-line-strong bg-void/60 px-3 focus-within:border-neon-cyan/60">
        <Search size={18} className="text-faint" />
        <span className="sr-only">Search</span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
            if (e.key === 'Enter' && results[active]) go(results[active].to)
          }}
          placeholder="Search pages, worlds and topics…"
          className="h-12 w-full bg-transparent text-ink placeholder:text-faint focus:outline-none"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `pal-${active}` : undefined}
        />
      </label>
      <ul id="palette-results" role="listbox" className="mt-3 space-y-1">
        {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-dim">No matches for “{query}”.</li>}
        {results.map((r, i) => (
          <li key={r.to} id={`pal-${i}`} role="option" aria-selected={i === active}>
            <button
              onMouseEnter={() => setActive(i)}
              onClick={() => go(r.to)}
              className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', i === active ? 'bg-neon-cyan/10' : 'hover:bg-white/5')}
            >
              <r.icon size={18} className={i === active ? 'text-neon-cyan' : 'text-faint'} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">{r.label}</span>
                <span className="block truncate text-xs text-dim">{r.description}</span>
              </span>
              {i === active && <CornerDownLeft size={14} className="text-faint" />}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
