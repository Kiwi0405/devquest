import { AlertTriangle, Loader2, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Check, Files } from '@/curriculum/content'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import type { Evaluation } from '@/features/evaluator/checks'
import { evaluateFiles } from '@/features/evaluator/sandbox'
import { useRepository } from '@/features/player/PlayerContext'
import { cn } from '@/lib/cn'
import { CodeEditor } from './CodeEditor'
import { LivePreview } from './LivePreview'
import { ObjectivesList } from './ObjectivesList'

/**
 * Editor + live preview + automated objectives. Used by mission code steps and boss battles.
 * Code is evaluated in a script-free sandbox (see features/evaluator).
 */
export function CodeWorkspace({ draftKey, starter, checks, brief, help, onEvaluated, runLabel = 'Run checks', runIcon, objectivesTitle = 'Objectives', className }: {
  draftKey: string
  starter: Files
  checks: Check[]
  brief: ReactNode
  help?: ReactNode
  onEvaluated(ev: Evaluation, files: Files): void
  runLabel?: string
  runIcon?: ReactNode
  objectivesTitle?: string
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
  const dirty = useRef(false)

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
      repo.saveDraft(draftKey, files).then(() => setSaveNote('Draft saved on this device'), (e: unknown) => setSaveNote(e instanceof Error ? e.message : 'Draft not saved.'))
    }, 500)
    return () => window.clearTimeout(t)
  }, [files, loaded, repo, draftKey])

  function change(next: Files) {
    dirty.current = true
    setFiles(next)
  }

  async function run() {
    setRunning(true)
    setRunError(null)
    try {
      const ev = await evaluateFiles(checks, files)
      setEvaluation(ev)
      onEvaluated(ev, files)
    } catch (e) {
      setRunError(e instanceof Error ? e.message : 'The checks could not run.')
    } finally {
      setRunning(false)
    }
  }

  const tabs: (keyof Files)[] = starter.css || /styles\.css/.test(files.html) || files.css ? ['html', 'css'] : ['html']

  return (
    <div className={cn('grid gap-4 lg:grid-cols-[minmax(300px,380px)_1fr]', className)}>
      <div className="space-y-4 lg:max-h-[calc(100dvh-180px)] lg:overflow-y-auto lg:pr-1">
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
          <span className="ml-auto text-xs text-dim" aria-live="polite">{saveNote}</span>
        </div>
        <div className="grid min-h-0 gap-3 xl:grid-cols-2">
          <CodeEditor files={files} onChange={change} tabs={tabs} className="h-[380px] xl:h-[calc(100dvh-240px)] xl:min-h-[460px]" />
          <LivePreview files={files} className="h-[380px] xl:h-[calc(100dvh-240px)] xl:min-h-[460px]" />
        </div>
      </div>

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
