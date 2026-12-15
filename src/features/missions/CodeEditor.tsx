import { useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Files } from '@/curriculum/content'
import { cn } from '@/lib/cn'

type Tab = keyof Files

/**
 * A lightweight, accessible code editor (textarea + line numbers). Tab indents; press Esc first
 * to move focus out with Tab. Phase 4 swaps in Monaco for the Code Arena.
 */
export function CodeEditor({ files, onChange, tabs = ['html', 'css'], className, label = 'Code editor' }: {
  files: Files
  onChange(files: Files): void
  tabs?: Tab[]
  className?: string
  label?: string
}) {
  const [tab, setTab] = useState<Tab>(tabs[0])
  const [escaped, setEscaped] = useState(false)
  const gutter = useRef<HTMLDivElement>(null)
  const id = useId()
  const value = files[tab]
  const lines = value.split('\n').length

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Escape') { setEscaped(true); return }
    if (e.key !== 'Tab' || escaped || e.metaKey || e.ctrlKey || e.altKey) { setEscaped(false); return }
    e.preventDefault()
    const el = e.currentTarget
    const { selectionStart: s, selectionEnd: end } = el
    const before = value.slice(0, s)
    if (e.shiftKey) {
      const lineStart = before.lastIndexOf('\n') + 1
      const remove = value.slice(lineStart, lineStart + 2) === '  ' ? 2 : value[lineStart] === ' ' ? 1 : 0
      if (!remove) return
      const next = value.slice(0, lineStart) + value.slice(lineStart + remove)
      onChange({ ...files, [tab]: next })
      requestAnimationFrame(() => el.setSelectionRange(Math.max(lineStart, s - remove), Math.max(lineStart, end - remove)))
      return
    }
    const next = before + '  ' + value.slice(end)
    onChange({ ...files, [tab]: next })
    requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2))
  }

  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-code-bg', className)}>
      <div role="tablist" aria-label={`${label} files`} className="flex shrink-0 items-center gap-1 border-b border-line px-2 pt-2">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            id={`${id}-${t}`}
            aria-selected={tab === t}
            aria-controls={`${id}-panel`}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-t-lg border border-b-0 px-3 py-1.5 font-mono text-xs transition-colors',
              tab === t ? 'border-line-strong bg-surface text-ink' : 'border-transparent text-dim hover:text-ink',
            )}
          >
            {t === 'html' ? 'index.html' : 'styles.css'}
          </button>
        ))}
        <span className="ml-auto hidden pb-1.5 font-mono text-[10px] text-faint sm:inline">Tab indents · Esc then Tab leaves</span>
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="relative flex min-h-0 flex-1">
        <div ref={gutter} aria-hidden className="w-10 shrink-0 select-none overflow-hidden border-r border-line py-3 pr-2 text-right font-mono text-[13px] leading-[1.6] text-faint">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <textarea
          aria-label={`${label}: ${tab === 'html' ? 'index.html' : 'styles.css'}`}
          value={value}
          onChange={(e) => onChange({ ...files, [tab]: e.target.value })}
          onKeyDown={onKeyDown}
          onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          className="min-h-0 flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-[1.6] text-ink caret-neon-cyan outline-none placeholder:text-faint focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-cyan/60"
        />
      </div>
    </div>
  )
}
