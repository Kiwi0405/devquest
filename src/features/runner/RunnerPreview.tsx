import { Ban, Monitor, RotateCw, Smartphone, Terminal } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Files } from '@/curriculum/content'
import { cn } from '@/lib/cn'
import { buildRunnerDocument, newNonce, type RunnerDocument } from './document'
import { readMessage, type ConsoleEntry } from './protocol'
import type { EditorMarker } from '@/features/editor/MonacoEditor'

const MAX_ENTRIES = 400

interface Run { nonce: string; doc: RunnerDocument }

function build(files: Files): Run {
  const nonce = newNonce()
  return { nonce, doc: buildRunnerDocument(files, { nonce }) }
}

/**
 * Runs the learner's page with its JavaScript in the script sandbox (`sandbox="allow-scripts"`, opaque origin,
 * offline) and shows its console. Re-runs shortly after the code stops changing, or on demand.
 */
export function RunnerPreview({ files, className, autoRun = true, runToken = 0, onMarkers, onConsole, onErrorCount, consoleOnly, view = 'both' }: {
  files: Files
  className?: string
  autoRun?: boolean
  /** Change this number to force a fresh run (the Run button). */
  runToken?: number
  /** Errors with a script.js line, for editor squiggles. */
  onMarkers?(markers: EditorMarker[]): void
  /** The console as text lines, whenever it changes (Copilot context). */
  onConsole?(lines: string[]): void
  /** How many errors the console shows (phone tab badges). */
  onErrorCount?(count: number): void
  /** Hide the page area (pure JavaScript exercises). Defaults to "when there is no HTML". */
  consoleOnly?: boolean
  /** Phones show the page and the console as separate tabs; both keep running whichever is shown. */
  view?: 'both' | 'page' | 'console'
}) {
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const [run, setRun] = useState<Run>(() => build(files))
  const [entries, setEntries] = useState<ConsoleEntry[]>([])
  const frame = useRef<HTMLIFrameElement>(null)
  const seq = useRef(0)
  const latestFiles = useRef(files)
  const markersCb = useRef(onMarkers)
  const consoleCb = useRef(onConsole)
  const errorsCb = useRef(onErrorCount)
  useEffect(() => { latestFiles.current = files; markersCb.current = onMarkers; consoleCb.current = onConsole; errorsCb.current = onErrorCount })
  useEffect(() => { consoleCb.current?.(entries.map((e) => `[${e.level}] ${e.text}${e.line ? ` (script.js:${e.line})` : ''}`)) }, [entries])

  const start = useCallback(() => setRun(build(latestFiles.current)), [])

  // debounce automatic re-runs while typing
  useEffect(() => {
    if (!autoRun) return
    const t = window.setTimeout(start, 700)
    return () => window.clearTimeout(t)
  }, [files, autoRun, start])

  useEffect(() => { if (runToken) start() }, [runToken, start])

  // a fresh run: reset the console (syntax errors are known before the page even loads)
  useEffect(() => {
    const err = run.doc.syntaxError
    const initial: ConsoleEntry[] = run.doc.warnings.map((w) => ({ id: seq.current++, level: 'warn', text: w }))
    if (err) initial.push({ id: seq.current++, level: 'error', text: `SyntaxError: ${err.message}`, line: err.line, column: err.column })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting derived console state for a new run
    setEntries(initial)
    markersCb.current?.(err ? [{ file: 'js', line: err.line, column: err.column, message: err.message }] : [])
  }, [run])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const msg = readMessage(event, frame.current?.contentWindow ?? null, run.nonce)
      if (!msg) return
      if (msg.type === 'console') {
        const { level, text } = msg
        if (level === 'clear') setEntries([])
        else setEntries((e) => (e.length >= MAX_ENTRIES ? e : [...e, { id: seq.current++, level, text }]))
      } else if (msg.type === 'error') {
        setEntries((e) => (e.length >= MAX_ENTRIES ? e : [...e, { id: seq.current++, level: 'error', text: msg.text, line: msg.line, column: msg.column }]))
        if (msg.line) markersCb.current?.([{ file: 'js', line: msg.line, column: msg.column ?? undefined, message: msg.text }])
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [run])

  const pageless = consoleOnly ?? !files.html.trim()
  const errors = entries.filter((e) => e.level === 'error').length
  useEffect(() => { errorsCb.current?.(errors) }, [errors])
  const hidePage = pageless || view === 'console'
  const hideConsole = view === 'page' && !pageless

  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface', className)}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-dim">{pageless ? 'Output' : view === 'console' ? 'Console' : 'Preview'}</span>
        <div className="flex items-center gap-1">
          {!hidePage && (
            <div role="group" aria-label="Preview width" className="flex gap-1">
              {([['desktop', Monitor, 'Desktop width'], ['phone', Smartphone, 'Phone width (375px)']] as const).map(([d, Icon, label]) => (
                <button key={d} onClick={() => setDevice(d)} aria-pressed={device === d} aria-label={label} title={label}
                  className={cn('rounded-md p-1.5 transition-colors', device === d ? 'bg-neon-purple/20 text-ink' : 'text-dim hover:text-ink')}>
                  <Icon size={15} />
                </button>
              ))}
            </div>
          )}
          <button onClick={start} aria-label="Run again" title="Run again" className="rounded-md p-1.5 text-dim transition-colors hover:text-ink">
            <RotateCw size={15} />
          </button>
        </div>
      </div>

      {/* the page itself: hidden (but still running) for console-only exercises */}
      <div className={cn('min-h-0 justify-center overflow-auto bg-code-bg p-2', hidePage ? 'sr-only' : 'flex flex-[3]')} aria-hidden={hidePage || undefined}>
        <iframe
          key={run.nonce}
          ref={frame}
          title={pageless ? 'Script sandbox' : 'Live preview of your page'}
          sandbox="allow-scripts"
          srcDoc={run.doc.html}
          tabIndex={hidePage ? -1 : undefined}
          className={cn('h-full min-h-[200px] rounded-md border-0 bg-white transition-[width] duration-300', device === 'phone' ? 'w-[375px] max-w-full' : 'w-full')}
        />
      </div>

      <section aria-label="Console" className={cn('min-h-0 flex-col border-line bg-code-bg', hideConsole ? 'hidden' : 'flex', hidePage ? 'flex-1' : 'flex-[2] border-t')}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-1">
          <Terminal size={13} className="text-dim" aria-hidden />
          <span className="font-mono text-[11px] uppercase tracking-wider text-dim">Console</span>
          {errors > 0 && <span className="rounded bg-neon-red/20 px-1.5 font-mono text-[10px] text-[#ff8a9a]">{errors} error{errors === 1 ? '' : 's'}</span>}
          <button onClick={() => setEntries([])} className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-dim hover:text-ink" aria-label="Clear the console">
            <Ban size={12} /> Clear
          </button>
        </div>
        <ol className="min-h-0 flex-1 overflow-auto py-1 font-mono text-[12px] leading-relaxed" aria-live="polite" aria-relevant="additions">
          {entries.length === 0 && <li className="px-3 py-1 text-faint">Nothing logged yet. Try <code>console.log("hello")</code>.</li>}
          {entries.map((e) => (
            <li key={e.id} className={cn('flex gap-2 border-b border-line/60 px-3 py-1 whitespace-pre-wrap break-words',
              e.level === 'error' && 'bg-neon-red/10 text-[#ff8a9a]', e.level === 'warn' && 'bg-neon-orange/10 text-neon-orange',
              e.level === 'info' && 'text-neon-cyan', (e.level === 'log' || e.level === 'debug') && 'text-ink')}>
              <span className="min-w-0 flex-1">{e.text}</span>
              {e.line ? <span className="shrink-0 text-faint">script.js:{e.line}</span> : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
