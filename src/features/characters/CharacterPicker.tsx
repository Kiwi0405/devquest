import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { CHARACTERS, type Character } from './characters'
import { CharacterAvatar } from './CharacterAvatar'

/** Accessible radio-group grid of characters. Arrow keys move between cards. */
export function CharacterGrid({ value, onChange, className }: { value: string; onChange(id: string): void; className?: string }) {
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const cols = window.innerWidth >= 640 ? 5 : 2
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
    if (delta === undefined) return
    e.preventDefault()
    const next = (index + delta + CHARACTERS.length) % CHARACTERS.length
    onChange(CHARACTERS[next].id)
    document.getElementById(`char-${CHARACTERS[next].id}`)?.focus()
  }

  return (
    <div role="radiogroup" aria-label="Choose your character" className={cn('grid grid-cols-2 gap-3 sm:grid-cols-5', className)}>
      {CHARACTERS.map((c, i) => {
        const selected = c.id === value
        return (
          <button
            key={c.id}
            id={`char-${c.id}`}
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(c.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'group relative overflow-hidden rounded-2xl border text-left transition-all duration-200',
              selected ? 'border-transparent' : 'border-line hover:-translate-y-0.5 hover:border-line-strong',
            )}
            style={selected ? { boxShadow: `0 0 0 2px ${c.accent}, 0 12px 32px -12px ${c.accent}` } : undefined}
          >
            <CharacterAvatar character={c} className="aspect-[5/6] w-full" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void via-void/85 to-transparent px-3 pb-2.5 pt-8">
              <span className="block font-display text-[15px] font-semibold text-ink">{c.name}</span>
              <span className="block truncate text-[11px] text-dim">{c.title}</span>
            </span>
            {selected && (
              <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full text-void" style={{ background: c.accent }}>
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function CharacterDossier({ character, compact }: { character: Character; compact?: boolean }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: character.accent }}>{character.title}</p>
      <h3 className={cn('font-display font-bold text-ink', compact ? 'text-2xl' : 'text-4xl')}>{character.name}</h3>
      <p className="mt-2 text-sm italic text-dim">“{character.personality}”</p>
      <p className="mt-3 text-[15px] leading-relaxed text-ink/90">{character.description}</p>
    </div>
  )
}
