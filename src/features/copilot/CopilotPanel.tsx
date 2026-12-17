import { AlertTriangle, Bot, Bug, Lightbulb, Loader2, RotateCcw, SearchCode, Send, Sparkles, Square, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/design/components/Button'
import { useRepository } from '@/features/player/PlayerContext'
import { cn } from '@/lib/cn'
import { askCopilot, copilotAvailableInBuild, CopilotError, type ChatTurn, type CopilotContext, type CopilotErrorCode, type CopilotMode, type Usage } from './api'
import { CopilotAnswer } from './CopilotAnswer'

type QuickMode = Exclude<CopilotMode, 'chat'>

interface Entry {
  id: number
  role: 'user' | 'assistant'
  text: string
  mode: CopilotMode
  /** assistant only */
  status?: 'streaming' | 'done' | 'stopped' | 'error'
}

const QUICK: Record<QuickMode, { label: string; prompt: (k: CopilotContext['kind']) => string; icon: ReactNode }> = {
  explain: { label: 'Explain', prompt: (k) => (k === 'arena' ? 'Explain how my code works.' : 'Explain the idea behind this step.'), icon: <Sparkles size={14} /> },
  debug: { label: 'Debug', prompt: (k) => (k === 'arena' ? 'Help me find the bug in my code.' : 'Why are my checks failing?'), icon: <Bug size={14} /> },
  review: { label: 'Review', prompt: () => 'Review my code.', icon: <SearchCode size={14} /> },
  hint: { label: 'Hint', prompt: () => 'Give me a small hint.', icon: <Lightbulb size={14} /> },
}

const SETUP_CODES: CopilotErrorCode[] = ['not_built', 'not_configured', 'auth_disabled']

/**
 * DEVQUEST COPILOT side panel (a bottom sheet on phones). Non-modal: the learner keeps coding while it is open.
 * It stays mounted while hidden so the conversation survives closing it.
 */
export function CopilotPanel({ open, onClose, getContext, kind, onUsed, historyKey, historyTitle = 'Copilot' }: {
  open: boolean
  onClose(): void
  /** Called at request time so the latest code, checks and console are sent. */
  getContext(): CopilotContext
  kind: CopilotContext['kind']
  /** Called once an answer arrives (missions record it as assisted). */
  onUsed?(): void
  /** Saves the conversation for this context (device or account save) and restores it next time. */
  historyKey?: string
  historyTitle?: string
}) {
  const repo = useRepository()
  const [entries, setEntries] = useState<Entry[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ code: CopilotErrorCode; message: string; retry?: () => void } | null>(null)
  const [usage, setUsage] = useState<Usage | null>(null)
  const abort = useRef<AbortController | null>(null)
  const seq = useRef(0)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const returnFocus = useRef<Element | null>(null)
  const [historyNote, setHistoryNote] = useState<string | null>(null)

  // restore the saved conversation for this context
  useEffect(() => {
    if (!historyKey) return
    let alive = true
    setEntries([])
    repo.getConversation(historyKey).then((turns) => {
      if (!alive || !turns.length) return
      setEntries(turns.map((t) => ({ id: seq.current++, role: t.role, text: t.content, mode: 'chat' as const, ...(t.role === 'assistant' ? { status: 'done' as const } : {}) })))
    }, () => alive && setHistoryNote('Your earlier conversation could not be loaded.'))
    return () => { alive = false }
  }, [repo, historyKey])

  const modes: QuickMode[] = kind === 'boss' ? ['explain', 'hint'] : kind === 'arena' ? ['explain', 'debug', 'review'] : ['explain', 'debug', 'review', 'hint']

  // focus in on open, back to the trigger on close
  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement
      // on touch screens, don't pop the keyboard up over the sheet: focus the heading instead
      if (window.matchMedia?.('(pointer: coarse)').matches) document.getElementById('copilot-title')?.focus()
      else input.current?.focus()
    } else if (returnFocus.current instanceof HTMLElement) {
      returnFocus.current.focus()
      returnFocus.current = null
    }
  }, [open])

  useEffect(() => () => abort.current?.abort(), [])

  // Escape closes the panel when focus is in it or nowhere (a button disabled mid-request drops focus to the body).
  // On wide screens the page makes room for the panel instead of hiding under it (see index.css).
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    if (!open) return
    document.body.dataset.copilot = 'open'
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement
      if (e.key === 'Escape' && (!active || active === document.body || active.closest('#copilot-panel'))) closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      delete document.body.dataset.copilot
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // keep the newest text in view while streaming
  useEffect(() => {
    const el = list.current
    if (el) el.scrollTop = el.scrollHeight
  }, [entries])

  async function send(mode: CopilotMode, question: string) {
    if (busy) return
    setError(null)
    const history: ChatTurn[] = []
    for (let i = 0; i + 1 < entries.length; i++) {
      const a = entries[i], b = entries[i + 1]
      if (a.role === 'user' && b.role === 'assistant' && b.status === 'done') history.push({ role: 'user', content: a.text }, { role: 'assistant', content: b.text })
    }
    const messages = mode === 'chat' ? [...history, { role: 'user' as const, content: question }] : history
    const userEntry: Entry = { id: seq.current++, role: 'user', text: question, mode }
    const answerId = seq.current++
    setEntries((e) => [...e, userEntry, { id: answerId, role: 'assistant', text: '', mode, status: 'streaming' }])
    const patch = (fn: (a: Entry) => Entry) => setEntries((e) => e.map((x) => (x.id === answerId ? fn(x) : x)))

    const ctrl = new AbortController()
    abort.current = ctrl
    setBusy(true)
    let answer = ''
    try {
      const u = await askCopilot({ mode, context: getContext(), messages, signal: ctrl.signal, onDelta: (t) => { answer += t; patch((a) => ({ ...a, text: a.text + t })) } })
      patch((a) => ({ ...a, status: 'done' }))
      if (u) setUsage(u)
      onUsed?.()
      if (historyKey && answer) {
        repo.appendConversation(historyKey, [{ role: 'user', content: question }, { role: 'assistant', content: answer }], historyTitle)
          .then(() => setHistoryNote(null), (e: unknown) => setHistoryNote(`This answer wasn't saved: ${e instanceof Error ? e.message : 'try again later'}.`))
      }
    } catch (e) {
      if (ctrl.signal.aborted) {
        patch((a) => ({ ...a, status: 'stopped' }))
      } else {
        const err = e instanceof CopilotError ? e : new CopilotError('network', "Couldn't reach Copilot. Check your connection and try again.")
        // a failed question is removed from the thread; partial text stays visible but isn't sent back as history
        setEntries((list) => (list.find((x) => x.id === answerId)?.text
          ? list.map((x) => (x.id === answerId ? { ...x, status: 'error' as const } : x))
          : list.filter((x) => x.id !== answerId && x.id !== userEntry.id)))
        setError({ code: err.code, message: err.message, retry: SETUP_CODES.includes(err.code) || err.code === 'rate_limited' ? undefined : () => send(mode, question) })
        if (mode === 'chat') setDraft((d) => d || question)
      }
    } finally {
      abort.current = null
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const q = draft.trim()
    if (!q) return
    setDraft('')
    void send('chat', q)
  }

  const setupProblem = !copilotAvailableInBuild ? { code: 'not_built' as const } : error && SETUP_CODES.includes(error.code) ? error : null
  const disabled = busy || !copilotAvailableInBuild

  return createPortal(
    <aside
      id="copilot-panel"
      hidden={!open}
      aria-labelledby="copilot-title"
      className={cn(
        'panel-raised fixed inset-x-0 bottom-0 z-50 flex bg-night/[0.97] backdrop-blur-xl h-[82dvh] flex-col rounded-b-none border-neon-purple/40 shadow-[0_-20px_60px_-20px_rgb(152_94_255/0.6)]',
        'lg:inset-x-auto lg:bottom-3 lg:right-3 lg:top-3 lg:h-auto lg:w-[420px] lg:rounded-b-[inherit]',
      )}
    >
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-neon-purple/50 bg-neon-purple/15 text-[#c3a2ff]"><Bot size={18} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="copilot-title" tabIndex={-1} className="outline-none font-display text-base font-bold tracking-wide">DEVQUEST COPILOT</h2>
          <p className="truncate text-xs text-dim">
            {kind === 'boss' ? 'Boss battle: guidance only, never the solution' : usage ? `${usage.used} of ${usage.limit} requests used today` : 'Your coding mentor'}
          </p>
        </div>
        {entries.length > 0 && !busy && (
          <button type="button" onClick={() => {
            setEntries([]); setError(null)
            if (historyKey) repo.clearConversation(historyKey).then(() => setHistoryNote(null), () => setHistoryNote("The saved conversation couldn't be deleted. Try again."))
          }} className="rounded-lg p-2 text-dim hover:bg-white/5 hover:text-ink" aria-label="Clear the conversation">
            <Trash2 size={16} />
          </button>
        )}
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-dim hover:bg-white/5 hover:text-ink" aria-label="Close Copilot">
          <X size={18} />
        </button>
      </header>

      <div ref={list} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite" aria-busy={busy}>
        {setupProblem ? (
          <SetupNotice code={setupProblem.code} />
        ) : entries.length === 0 && (
          <div className="rounded-xl border border-line bg-void/40 p-4 text-sm text-dim">
            <p className="text-ink">Stuck, curious or want feedback? Pick an action or ask a question.</p>
            <p className="mt-2">Copilot sees {kind === 'arena' ? 'your code and console' : "this step's instructions, your code and your latest check results"}. It explains and guides, so you learn the idea rather than copy an answer.</p>
            {kind !== 'arena' && <p className="mt-2">Using Copilot marks a mission as cleared <em>with help</em>. That never costs XP.</p>}
          </div>
        )}
        {entries.map((e) =>
          e.role === 'user' ? (
            <div key={e.id} className="ml-8 rounded-xl rounded-br-sm border border-neon-purple/30 bg-neon-purple/10 px-3 py-2 text-sm text-ink">{e.text}</div>
          ) : (
            <div key={e.id} className="mr-2">
              {e.text ? <CopilotAnswer source={e.text} /> : e.status === 'streaming' && (
                <p className="flex items-center gap-2 text-sm text-dim"><Loader2 size={14} className="animate-spin" /> Thinking…</p>
              )}
              {e.status === 'stopped' && <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-dim">Stopped</p>}
              {e.status === 'error' && <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-neon-orange">Cut off</p>}
            </div>
          ),
        )}
        {historyNote && <p role="status" className="text-xs text-neon-orange">{historyNote}</p>}
        {error && !SETUP_CODES.includes(error.code) && (
          <div role="alert" className="flex gap-2 rounded-xl border border-neon-orange/40 bg-neon-orange/10 p-3 text-sm text-ink">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-neon-orange" />
            <div className="min-w-0 flex-1">
              <p>{error.message}</p>
              {error.retry && <Button size="sm" variant="secondary" className="mt-2" icon={<RotateCcw size={14} />} onClick={error.retry}>Try again</Button>}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-line px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
        <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Quick actions">
          {modes.map((m) => (
            <button key={m} type="button" disabled={disabled} onClick={() => void send(m, QUICK[m].prompt(kind))}
              className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white/5 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-neon-purple/60 disabled:cursor-not-allowed disabled:opacity-45">
              {QUICK[m].icon}{QUICK[m].label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex items-end gap-2">
          <label htmlFor="copilot-input" className="sr-only">Ask Copilot</label>
          <textarea
            id="copilot-input" ref={input} value={draft} rows={2} maxLength={2000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }}
            placeholder={kind === 'boss' ? 'Ask about a concept…' : 'Ask about your code…'}
            disabled={!copilotAvailableInBuild}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-line-strong bg-void/60 px-3 py-2 text-sm text-ink placeholder:text-dim focus:border-neon-cyan focus:outline-none disabled:opacity-50"
          />
          {busy ? (
            <Button type="button" size="sm" variant="secondary" className="h-11" onClick={() => abort.current?.abort()} icon={<Square size={13} fill="currentColor" />} aria-label="Stop the answer">Stop</Button>
          ) : (
            <Button type="submit" size="sm" className="h-11" disabled={disabled || !draft.trim()} icon={<Send size={15} />} aria-label="Send" />
          )}
        </form>
        <p className="mt-2 text-[11px] leading-snug text-dim">
          Your code and questions go to an AI service through DevQuest's server. Don't share personal details. AI can be wrong: test what it suggests.
          {historyKey && (repo.kind === 'account' ? ' Conversations are saved to your account.' : ' Conversations are saved on this device.')}
        </p>
      </div>
    </aside>,
    document.body,
  )
}

function SetupNotice({ code }: { code: CopilotErrorCode }) {
  const body =
    code === 'not_built' ? "This copy of DevQuest isn't connected to its server, so Copilot can't run here. Everything else works offline."
    : code === 'auth_disabled' ? "Copilot signs you in as a guest to keep your requests private and fairly limited, and guest sign-in isn't switched on yet. The owner can enable it in Supabase: Authentication → Sign In / Providers → Allow anonymous sign-ins."
    : "Copilot isn't connected to an AI service yet. The owner adds a free AI key (GEMINI_API_KEY or GROQ_API_KEY) to the Copilot function's secrets in Supabase, and Copilot comes online with no app update."
  return (
    <div className="rounded-xl border border-neon-purple/40 bg-neon-purple/10 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-ink"><Bot size={16} className="text-[#c3a2ff]" /> Copilot is resting</p>
      <p className="mt-2 text-ink/85">{body}</p>
      <p className="mt-2 text-dim">Missions, hints, the Code Arena and your progress keep working without it.</p>
    </div>
  )
}
