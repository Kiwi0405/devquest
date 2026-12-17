import { Wrench } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Files } from '@/curriculum/content'
import { cn } from '@/lib/cn'
import { COARSE_QUERY, useMediaQuery } from '@/lib/useMediaQuery'
import { FILE_NAMES } from './fileNames'
import { BOILERPLATE_LINES, expandBoilerplate, findAbbreviation } from './emmet'

type Tab = keyof Files

/** 13px with a mouse; 16px on touch screens, so iOS doesn't zoom into the editor and code is easy to read. */
const DESKTOP_FONT_PX = 13
const TOUCH_FONT_PX = 16
const PAD_PX = 12

/** Keys that are slow to reach on a phone keyboard, shown above the code on touch screens. */
const CODE_KEYS = ['Tab', '<', '>', '/', '=', '"', "'", '{', '}', '(', ')', '[', ']', ';', ':', '.', '#', '-'] as const

/**
 * A lightweight, accessible code editor (textarea + line numbers), with VS Code habits:
 * Tab indents (Esc then Tab leaves), Enter keeps the indentation, and `!` + Tab/Enter expands
 * the HTML5 boilerplate (Emmet). Phase 4 swaps in Monaco for the Code Arena.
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
  const [caret, setCaret] = useState(0)
  const [scroll, setScroll] = useState({ top: 0, left: 0 })
  const [dismissedAt, setDismissedAt] = useState<number | null>(null)
  const [charPx, setCharPx] = useState(7.8)
  const [focused, setFocused] = useState(false)
  const touch = useMediaQuery(COARSE_QUERY)
  const FONT_PX = touch ? TOUCH_FONT_PX : DESKTOP_FONT_PX
  const LINE_PX = FONT_PX * 1.6
  const gutter = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const value = files[tab] ?? ''
  const lines = value.split('\n').length

  const abbr = tab === 'html' && focused ? findAbbreviation(value, caret) : null
  const suggest = abbr && dismissedAt !== caret ? abbr : null


  /** Width of one monospace character, measured from the textarea's real font, to place the popup at the caret. */
  function measure(el: HTMLTextAreaElement) {
    const ctx = document.createElement('canvas').getContext('2d')
    if (!ctx) return
    const cs = getComputedStyle(el)
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    const w = ctx.measureText('0'.repeat(20)).width / 20
    if (w > 0) setCharPx(w)
  }

  function write(next: string, cursor: number) {
    onChange({ ...files, [tab]: next })
    setCaret(cursor)
    requestAnimationFrame(() => area.current?.setSelectionRange(cursor, cursor))
  }

  function expand() {
    if (!abbr) return
    const r = expandBoilerplate(value, abbr)
    write(r.value, r.caret)
    area.current?.focus()
  }

  /** A key from the touch key bar: inserts at the caret and keeps the keyboard open. */
  function insertKey(key: (typeof CODE_KEYS)[number]) {
    const el = area.current
    if (!el) return
    const s = el.selectionStart
    const end = el.selectionEnd
    const text = key === 'Tab' ? '  ' : key
    write(value.slice(0, s) + text + value.slice(end), s + text.length)
    setDismissedAt(null)
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget
    const { selectionStart: s, selectionEnd: end } = el
    if (e.key === 'Escape') {
      if (suggest) { e.preventDefault(); setDismissedAt(s); return }
      setEscaped(true)
      return
    }
    if (suggest && (e.key === 'Tab' || e.key === 'Enter') && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      expand()
      return
    }
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // keep the current line's indentation, as VS Code does
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const indent = /^[ \t]*/.exec(value.slice(lineStart, s))![0]
      if (!indent) return
      e.preventDefault()
      write(value.slice(0, s) + '\n' + indent + value.slice(end), s + 1 + indent.length)
      return
    }
    if (e.key !== 'Tab' || escaped || e.metaKey || e.ctrlKey || e.altKey) { setEscaped(false); return }
    e.preventDefault()
    if (e.shiftKey) {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const remove = value.slice(lineStart, lineStart + 2) === '  ' ? 2 : value[lineStart] === ' ' ? 1 : 0
      if (!remove) return
      onChange({ ...files, [tab]: value.slice(0, lineStart) + value.slice(lineStart + remove) })
      requestAnimationFrame(() => el.setSelectionRange(Math.max(lineStart, s - remove), Math.max(lineStart, end - remove)))
      return
    }
    write(value.slice(0, s) + '  ' + value.slice(end), s + 2)
  }

  // caret position for the suggestion popup (monospace font, fixed line height)
  const before = value.slice(0, caret)
  const row = before.split('\n').length - 1
  const col = caret - (before.lastIndexOf('\n') + 1)
  const popTop = PAD_PX + (row + 1) * LINE_PX - scroll.top + 2
  const popLeft = Math.max(4, PAD_PX + col * charPx - scroll.left - 18)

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
            {FILE_NAMES[t]}
          </button>
        ))}
        <span className="ml-auto hidden pb-1.5 [@media(pointer:coarse)]:!hidden truncate whitespace-nowrap font-mono text-[10px] text-faint sm:inline" title="Type ! then Tab for the HTML5 boilerplate. Press Esc then Tab to leave the editor.">{tab === 'html' ? '! Tab: boilerplate · ' : ''}Esc Tab: exit</span>
      </div>
      {touch && (
        <div role="toolbar" aria-label="Code keys" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-surface/60 px-2 py-1.5 [scrollbar-width:none]">
          {CODE_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              tabIndex={-1}
              // pointerdown + preventDefault keeps focus (and the on-screen keyboard) in the editor
              onPointerDown={(e) => { e.preventDefault(); insertKey(k) }}
              onClick={(e) => { if (e.detail === 0) insertKey(k) }}
              aria-label={k === 'Tab' ? 'Tab (indent)' : `Insert ${k}`}
              className={cn('h-9 shrink-0 rounded-lg border border-line bg-raised font-mono text-[15px] text-ink active:border-neon-cyan/70 active:bg-neon-cyan/15', k === 'Tab' ? 'px-3 text-xs' : 'min-w-9 px-2')}
            >
              {k === 'Tab' ? '⇥ Tab' : k}
            </button>
          ))}
        </div>
      )}
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="relative flex min-h-0 flex-1">
        <div ref={gutter} aria-hidden style={{ fontSize: FONT_PX, lineHeight: `${LINE_PX}px` }} className="w-10 shrink-0 select-none overflow-hidden border-r border-line py-3 pr-2 text-right font-mono text-faint">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <div className="relative min-w-0 flex-1">
          <textarea
            ref={area}
            aria-label={`${label}: ${FILE_NAMES[tab]}`}
            aria-describedby={suggest ? `${id}-suggest` : undefined}
            value={value}
            onChange={(e) => { onChange({ ...files, [tab]: e.target.value }); setCaret(e.target.selectionStart); setDismissedAt(null) }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onFocus={(e) => { setFocused(true); measure(e.currentTarget) }}
            onBlur={() => { setFocused(false); setDismissedAt(null) }}
            onKeyDown={onKeyDown}
            onScroll={(e) => {
              const t = e.currentTarget
              if (gutter.current) gutter.current.scrollTop = t.scrollTop
              setScroll({ top: t.scrollTop, left: t.scrollLeft })
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            wrap="off"
            style={{ fontSize: FONT_PX, lineHeight: `${LINE_PX}px` }}
            className="h-full w-full resize-none bg-transparent p-3 font-mono text-ink caret-neon-cyan outline-none placeholder:text-faint focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-cyan/60"
          />
          {suggest && (
            <div
              id={`${id}-suggest`}
              role="status"
              className="absolute z-10 w-[min(340px,calc(100%-8px))] overflow-hidden rounded-md border border-line-strong bg-raised text-xs shadow-panel"
              style={{ top: popTop, left: popLeft }}
            >
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => { e.preventDefault(); expand() }}
                className="flex w-full items-center gap-2 bg-neon-blue/25 px-2 py-1 text-left font-mono text-ink"
              >
                <Wrench size={13} className="shrink-0 text-neon-cyan" aria-hidden />
                <span className="font-semibold">{value.slice(suggest.start, suggest.end)}</span>
                <span className="ml-auto text-dim">Emmet Abbreviation</span>
              </button>
              <pre aria-hidden className="max-h-36 overflow-hidden border-t border-line-strong px-2 py-1.5 font-mono text-[11px] leading-snug text-dim">{BOILERPLATE_LINES.join('\n')}</pre>
              <p className="border-t border-line-strong px-2 py-1 text-[11px] text-dim">
                <kbd className="text-ink">Tab</kbd> or <kbd className="text-ink">Enter</kbd> to insert the HTML5 boilerplate · <kbd className="text-ink">Esc</kbd> to dismiss
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
