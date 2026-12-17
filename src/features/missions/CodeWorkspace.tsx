import { AlertTriangle, Bot, Code2, Eye, ListChecks, Loader2, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Check, Files } from '@/curriculum/content'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { SegmentedTabs } from '@/design/components/SegmentedTabs'
import type { Evaluation } from '@/features/evaluator/checks'
import type { EditorMarker } from '@/features/editor/MonacoEditor'
import { SmartEditor } from '@/features/editor/SmartEditor'
import type { CopilotContext } from '@/features/copilot/api'
import { CopilotPanel } from '@/features/copilot/CopilotPanel'
import { evaluateStep } from '@/features/runner/evaluateStep'
import { RunnerPreview } from '@/features/runner/RunnerPreview'
import { useRepository } from '@/features/player/PlayerContext'
import { cn } from '@/lib/cn'
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery'
import { LivePreview } from './LivePreview'
import { ObjectivesList } from './ObjectivesList'

const PANE_HEIGHT = 'h-[calc(100dvh-330px)] min-h-[340px] md:h-[460px] xl:h-[calc(100dvh-240px)] xl:min-h-[460px]'

/**
 * Editor + live preview + automated objectives. Used by mission code steps and boss battles.
 * HTML/CSS checks run in a script-free sandbox (features/evaluator); steps with script.js run their page and
 * JavaScript tests in the script sandbox (features/runner).
 */
export function CodeWorkspace({ draftKey, starter, checks, brief, help, onEvaluated, runLabel = 'Run checks', runIcon, objectivesTitle = 'Objectives', copilot, className }: {
  draftKey: string
  starter: Files
  checks: Check[]
  brief: ReactNode
  help?: ReactNode
  onEvaluated(ev: Evaluation, files: Files): void
  runLabel?: string
  runIcon?: ReactNode
  objectivesTitle?: string
  /** What Copilot is told about this step; the code, checks and console are added at request time. */
  copilot?: { kind: 'mission' | 'boss'; id: string; title: string; instructions: string; onUsed?(): void }
  className?: string
}) {
  const repo = useRepository()
  const [files, setFiles] = useState<Files>(starter)
  const [loaded, setLoaded] = useState(false)
  const [running, setRunning] = useState(false)
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [runError, setRunError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [saveNote, setSaveNote] = useState('')
  const [markers, setMarkers] = useState<EditorMarker[]>([])
  const [runToken, setRunToken] = useState(0)
  const dirty = useRef(false)
  /** A run asked for while checks were still running: repeat once they finish, with the latest code. */
  const rerun = useRef(false)
  const latestFiles = useRef(files)
  useEffect(() => { latestFiles.current = files })
  const isJs = starter.js !== undefined
  const [copilotOpen, setCopilotOpen] = useState(false)
  // phones: the brief, the code and the preview are tabs (all stay mounted); larger screens show them together
  const phone = useMediaQuery(PHONE_QUERY)
  const [pane, setPane] = useState<'task' | 'code' | 'preview'>('task')
  const [errorCount, setErrorCount] = useState(0)
  const consoleLines = useRef<string[]>([])
  const latestEvaluation = useRef(evaluation)
  useEffect(() => { latestEvaluation.current = evaluation })

  function copilotContext(): CopilotContext {
    const f = latestFiles.current
    return {
      kind: copilot!.kind, id: copilot!.id, title: copilot!.title, instructions: copilot!.instructions,
      checks: latestEvaluation.current?.results.map((r) => ({ label: r.label, passed: r.passed, detail: r.detail })),
      console: isJs ? consoleLines.current : undefined,
      files: { html: f.html, css: f.css, ...(isJs ? { js: f.js ?? '' } : {}) },
    }
  }

  useEffect(() => {
    let alive = true
    repo.getDraft(draftKey).then((d) => {
      if (!alive) return
      if (d) setFiles(d)
      setLoaded(true)
    }, () => alive && setLoaded(true))
    return () => { alive = false }
  }, [repo, draftKey])

  useEffect(() => {
    if (!loaded || !dirty.current) return
    const t = window.setTimeout(() => {
      repo.saveDraft(draftKey, files).then(() => setSaveNote(repo.kind === 'account' ? 'Draft saved to your account' : 'Draft saved on this device'), (e: unknown) => setSaveNote(e instanceof Error ? e.message : 'Draft not saved.'))
    }, 500)
    return () => window.clearTimeout(t)
  }, [files, loaded, repo, draftKey])

  function change(next: Files) {
    dirty.current = true
    setFiles(next)
  }

  const phoneRef = useRef(phone)
  useEffect(() => { phoneRef.current = phone })
  const busy = useRef(false)
  async function run() {
    if (busy.current) { rerun.current = true; return }
    busy.current = true
    setRunning(true)
    setRunError(null)
    try {
      do {
        rerun.current = false
        const snapshot = latestFiles.current
        const ev = await evaluateStep(checks, snapshot)
        if (rerun.current) continue // the code changed mid-run: this result is already stale
        setEvaluation(ev)
        if (isJs) setRunToken((n) => n + 1)
        // on a phone, show which objectives passed (a full pass goes straight to the victory screen)
        if (phoneRef.current && !ev.allPassed) setPane('task')
        onEvaluated(ev, snapshot)
      } while (rerun.current)
    } catch (e) {
      setRunError(e instanceof Error ? e.message : 'The checks could not run.')
    } finally {
      busy.current = false
      setRunning(false)
    }
  }

  const tabs: (keyof Files)[] = [
    ...(starter.html || files.html || !isJs ? ['html' as const] : []),
    ...(starter.css || /styles\.css/.test(files.html) || files.css ? ['css' as const] : []),
    ...(isJs ? ['js' as const] : []),
  ]

  return (
    // with Copilot open on a wide screen the page loses ~450px, so the workspace stacks instead of squeezing
    <div className={cn('grid gap-4', copilotOpen ? '2xl:grid-cols-[minmax(300px,360px)_1fr]' : 'lg:grid-cols-[minmax(300px,380px)_1fr]', className)}>
      {phone && (
        <SegmentedTabs<'task' | 'code' | 'preview'>
          label="Mission workspace" idPrefix="ws" value={pane} onChange={setPane}
          className="sticky top-[calc(76px+env(safe-area-inset-top))] z-20"
          segments={[
            { id: 'task', label: 'Task', icon: <ListChecks size={15} />, badge: evaluation && !evaluation.allPassed ? evaluation.total - evaluation.passed : undefined },
            { id: 'code', label: 'Code', icon: <Code2 size={15} /> },
            { id: 'preview', label: 'Preview', icon: <Eye size={15} />, badge: errorCount || undefined },
          ]}
        />
      )}
      <div id="ws-panel-task" role={phone ? 'tabpanel' : undefined} aria-labelledby={phone ? 'ws-tab-task' : undefined}
        className={cn('space-y-4 max-md:order-last', phone && pane !== 'task' && 'hidden', !copilotOpen && 'lg:max-h-[calc(100dvh-180px)] lg:overflow-y-auto lg:pr-1')}>
        {brief}
        <section className="rounded-xl border border-line bg-void/30 p-4" aria-labelledby="objectives-title">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 id="objectives-title" className="panel-title">{objectivesTitle}</h3>
            {evaluation && <span className={cn('font-mono text-xs', evaluation.allPassed ? 'text-neon-green' : 'text-dim')}>{evaluation.passed}/{evaluation.total}</span>}
          </div>
          <ObjectivesList checks={checks} results={evaluation?.results ?? null} />
          {evaluation?.warnings.map((w) => (
            <p key={w} className="mt-3 flex gap-2 rounded-lg border border-neon-orange/40 bg-neon-orange/10 p-2.5 text-xs text-ink"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-neon-orange" />{w}</p>
          ))}
          {runError && <p role="alert" className="mt-3 text-sm text-[#ff8a9a]">{runError}</p>}
        </section>
        {help && <section className="rounded-xl border border-line bg-void/30 p-4" aria-label="Help">{help}</section>}
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={run} disabled={running || !loaded} icon={running ? <Loader2 size={16} className="animate-spin" /> : runIcon ?? <Play size={16} fill="currentColor" />}>
            {running ? 'Checking…' : runLabel}
          </Button>
          <Button variant="ghost" size="sm" icon={<RotateCcw size={15} />} onClick={() => setConfirmReset(true)}>Reset code</Button>
          {copilot && (
            <Button variant="secondary" size="sm" aria-expanded={copilotOpen} aria-controls="copilot-panel" onClick={() => setCopilotOpen((v) => !v)} icon={<Bot size={15} className="text-[#c3a2ff]" />}>Copilot</Button>
          )}
          <span className="ml-auto text-xs text-dim" aria-live="polite">{saveNote}</span>
        </div>
        <div className={cn('grid min-h-0 gap-3', copilotOpen ? 'min-[1800px]:grid-cols-2' : isJs ? 'md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2')}>
          <div id="ws-panel-code" role={phone ? 'tabpanel' : undefined} aria-labelledby={phone ? 'ws-tab-code' : undefined} className={cn('min-w-0', phone && pane !== 'code' && 'hidden')}>
            <SmartEditor files={files} onChange={change} tabs={tabs} markers={markers} onRun={run} className={PANE_HEIGHT} />
          </div>
          <div id="ws-panel-preview" role={phone ? 'tabpanel' : undefined} aria-labelledby={phone ? 'ws-tab-preview' : undefined} className={cn('min-w-0', phone && pane !== 'preview' && 'hidden')}>
            {isJs
              ? <RunnerPreview files={files} runToken={runToken} onMarkers={setMarkers} onErrorCount={setErrorCount} onConsole={(l) => { consoleLines.current = l }} className={PANE_HEIGHT} />
              : <LivePreview files={files} className={PANE_HEIGHT} />}
          </div>
        </div>
      </div>

      {copilot && <CopilotPanel open={copilotOpen} onClose={() => setCopilotOpen(false)} kind={copilot.kind} getContext={copilotContext} onUsed={copilot.onUsed}
        historyKey={copilot.kind === 'boss' ? copilot.id : `mission:${copilot.id}`} historyTitle={copilot.title} />}

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset to the starting code?" className="w-[min(440px,calc(100vw-24px))]">
        <p className="text-sm text-dim">Your current code for this step will be replaced with the original starter code.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { setConfirmReset(false); change(starter); setEvaluation(null) }}>Reset</Button>
        </div>
      </Dialog>
    </div>
  )
}
