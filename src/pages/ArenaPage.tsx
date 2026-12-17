import { AlertTriangle, ArrowLeft, Bot, Code2, Copy, Ellipsis, Eye, FilePlus2, FolderGit2, Loader2, Pencil, Play, Save, Terminal, Zap } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Files } from '@/curriculum/content'
import type { Project, ProjectTemplate } from '@/data/types'
import { Button, ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Dialog } from '@/design/components/Dialog'
import { Panel } from '@/design/components/Panel'
import { SegmentedTabs } from '@/design/components/SegmentedTabs'
import { NewProjectDialog, RenameProjectDialog } from '@/features/arena/ProjectDialogs'
import { TEMPLATES, templateFor } from '@/features/arena/templates'
import { CopilotPanel } from '@/features/copilot/CopilotPanel'
import type { EditorMarker } from '@/features/editor/MonacoEditor'
import { SmartEditor } from '@/features/editor/SmartEditor'
import { useRepository } from '@/features/player/PlayerContext'
import { RunnerPreview } from '@/features/runner/RunnerPreview'
import { cn } from '@/lib/cn'
import { PHONE_QUERY, useMediaQuery } from '@/lib/useMediaQuery'

const SCRATCH_KEY = 'arena:scratch'
const ALL_TABS = ['html', 'css', 'js'] as const
type Pane = 'code' | 'preview' | 'console'

type Load = { status: 'loading' } | { status: 'missing' } | { status: 'error'; message: string } | { status: 'ready'; project: Project | null; files: Files }

/**
 * Code Arena: a free coding workspace. `/arena` is a scratchpad (autosaved as a draft); `/arena/:projectId`
 * edits a saved project (autosaved to My Projects). Code runs only in the offline script sandbox.
 */
export function ArenaPage() {
  const { projectId } = useParams()
  const repo = useRepository()
  const navigate = useNavigate()
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [files, setFiles] = useState<Files>({ html: '', css: '', js: '' })
  const [scratchTemplate, setScratchTemplate] = useState<ProjectTemplate>('dom')
  const [autoRun, setAutoRun] = useState(true)
  const [runToken, setRunToken] = useState(0)
  const [markers, setMarkers] = useState<EditorMarker[]>([])
  const [saveState, setSaveState] = useState<{ kind: 'idle' | 'saving' | 'saved' | 'error'; text?: string }>({ kind: 'idle' })
  const [dialog, setDialog] = useState<'save' | 'template' | 'rename' | null>(null)
  const [pendingTemplate, setPendingTemplate] = useState<ProjectTemplate | null>(null)
  const dirty = useRef(false)
  const [copilotOpen, setCopilotOpen] = useState(false)
  // phones: one pane at a time (Code / Preview / Console), all kept mounted; tablets and up show them side by side
  const phone = useMediaQuery(PHONE_QUERY)
  const [pane, setPane] = useState<Pane>('code')
  const [errorCount, setErrorCount] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  const consoleLines = useRef<string[]>([])
  const latestFiles = useRef(files)
  useEffect(() => { latestFiles.current = files })

  useEffect(() => {
    let alive = true
    dirty.current = false
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new route param starts a fresh load
    setLoad({ status: 'loading' })
    setSaveState({ kind: 'idle' })
    const job = projectId
      ? repo.getProject(projectId).then((p) => (p ? { project: p, files: p.files } : null))
      : repo.getDraft(SCRATCH_KEY).then((d) => ({ project: null, files: d ? { ...d, js: d.js ?? '' } : templateFor('dom').files }))
    job.then(
      (r) => {
        if (!alive) return
        if (!r) return setLoad({ status: 'missing' })
        setFiles(r.files)
        setLoad({ status: 'ready', ...r })
      },
      (e: unknown) => alive && setLoad({ status: 'error', message: e instanceof Error ? e.message : 'Could not load the workspace.' }),
    )
    return () => { alive = false }
  }, [repo, projectId])

  const project = load.status === 'ready' ? load.project : null

  // autosave: projects to My Projects, the scratchpad to a draft
  useEffect(() => {
    if (load.status !== 'ready' || !dirty.current) return
    const t = window.setTimeout(() => {
      setSaveState({ kind: 'saving' })
      const save = project ? repo.updateProject(project.id, { files }) : repo.saveDraft(SCRATCH_KEY, files)
      save.then(
        () => setSaveState({ kind: 'saved', text: project ? 'Saved to My Projects' : 'Scratchpad saved on this device' }),
        (e: unknown) => setSaveState({ kind: 'error', text: e instanceof Error ? e.message : 'Not saved.' }),
      )
    }, 700)
    return () => window.clearTimeout(t)
  }, [files, load.status, project, repo])

  function change(next: Files) {
    dirty.current = true
    setFiles(next)
  }

  function runNow() {
    setRunToken((n) => n + 1)
    if (phone && pane === 'code') setPane('preview')
  }

  async function duplicate() {
    if (!project) return
    try {
      const copy = await repo.duplicateProject(project.id)
      navigate(`/arena/${copy.id}`)
    } catch (e) {
      setSaveState({ kind: 'error', text: e instanceof Error ? e.message : 'Could not duplicate.' })
    }
  }

  function applyTemplate(id: ProjectTemplate) {
    setScratchTemplate(id)
    change(templateFor(id).files)
    setRunToken((n) => n + 1)
    setPendingTemplate(null)
    setDialog(null)
  }

  if (load.status === 'loading') {
    return <div role="status" className="grid min-h-[50vh] place-items-center text-sm text-dim"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading the arena…</span></div>
  }
  if (load.status === 'missing' || load.status === 'error') {
    return (
      <Panel raised className="mx-auto mt-6 max-w-lg p-8 text-center">
        <AlertTriangle className="mx-auto text-neon-orange" size={32} />
        <h1 className="mt-4 text-2xl font-bold">{load.status === 'missing' ? 'Project not found' : 'Could not open the project'}</h1>
        <p className="mt-2 text-dim">{load.status === 'missing' ? 'It may have been deleted, or it was saved on another device.' : load.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink to="/projects" variant="secondary" icon={<FolderGit2 size={16} />}>My Projects</ButtonLink>
          <ButtonLink to="/arena" icon={<Code2 size={16} />}>Open the scratchpad</ButtonLink>
        </div>
      </Panel>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="mr-auto min-w-0">
          <p className="eyebrow flex items-center gap-2">
            {project ? <Link to="/projects" className="inline-flex items-center gap-1 hover:text-ink"><ArrowLeft size={12} /> My Projects</Link> : 'Code Arena'}
          </p>
          <h1 className="flex min-w-0 items-center gap-2 text-2xl font-bold">
            <span className="truncate">{project ? project.name : 'Scratchpad'}</span>
            {project && (
              <button type="button" onClick={() => setDialog('rename')} className="rounded-lg p-1.5 text-dim hover:bg-white/5 hover:text-ink" aria-label={`Rename ${project.name}`}>
                <Pencil size={16} />
              </button>
            )}
          </h1>
        </div>
        <span className={cn('text-xs', saveState.kind === 'error' ? 'text-[#ff8a9a]' : 'text-dim')} aria-live="polite">
          {saveState.kind === 'saving' ? 'Saving…' : saveState.text}
        </span>
        <Button size="sm" onClick={runNow} icon={<Play size={15} fill="currentColor" />}>Run</Button>
        {phone ? (
          <Button size="sm" variant="secondary" aria-haspopup="dialog" onClick={() => setMoreOpen(true)} icon={<Ellipsis size={16} />}>Options</Button>
        ) : (
          <>
            <Button size="sm" variant="secondary" aria-pressed={autoRun} onClick={() => setAutoRun((v) => !v)} icon={<Zap size={15} className={autoRun ? 'text-neon-cyan' : undefined} />}>
              Auto-run {autoRun ? 'on' : 'off'}
            </Button>
            <Button size="sm" variant="secondary" aria-expanded={copilotOpen} aria-controls="copilot-panel" onClick={() => setCopilotOpen((v) => !v)} icon={<Bot size={15} className="text-[#c3a2ff]" />}>Copilot</Button>
            {project ? (
              <Button size="sm" variant="secondary" icon={<Copy size={15} />} onClick={() => void duplicate()}>Duplicate</Button>
            ) : (
              <>
                <Button size="sm" variant="secondary" icon={<FilePlus2 size={15} />} onClick={() => setDialog('template')}>Template</Button>
                <Button size="sm" variant="secondary" icon={<Save size={15} />} onClick={() => setDialog('save')}>Save as project</Button>
              </>
            )}
          </>
        )}
      </header>

      {phone && (
        <SegmentedTabs<Pane>
          label="Workspace" idPrefix="arena" value={pane} onChange={setPane}
          className="sticky top-[calc(76px+env(safe-area-inset-top))] z-20"
          segments={[
            { id: 'code', label: 'Code', icon: <Code2 size={15} /> },
            { id: 'preview', label: 'Preview', icon: <Eye size={15} /> },
            { id: 'console', label: 'Console', icon: <Terminal size={15} />, badge: errorCount },
          ]}
        />
      )}
      <div className={cn('grid gap-3', copilotOpen ? 'min-[1800px]:grid-cols-2' : 'md:grid-cols-2')}>
        <div id="arena-panel-code" role={phone ? 'tabpanel' : undefined} aria-labelledby={phone ? 'arena-tab-code' : undefined} className={cn('min-w-0', phone && pane !== 'code' && 'hidden')}>
          <SmartEditor
            files={files} onChange={change} tabs={[...ALL_TABS]} markers={markers} onRun={runNow}
            label={project ? `Code for ${project.name}` : 'Scratchpad code'}
            className="h-[calc(100dvh-300px)] min-h-[340px] md:h-[calc(100dvh-230px)] md:min-h-[480px] lg:h-[calc(100dvh-210px)]"
          />
        </div>
        <div
          id={phone && pane === 'console' ? 'arena-panel-console' : 'arena-panel-preview'}
          role={phone ? 'tabpanel' : undefined} aria-labelledby={phone ? `arena-tab-${pane === 'console' ? 'console' : 'preview'}` : undefined}
          className={cn('min-w-0', phone && pane === 'code' && 'hidden')}
        >
          <RunnerPreview
            files={files} autoRun={autoRun} runToken={runToken} onMarkers={setMarkers} onErrorCount={setErrorCount}
            onConsole={(l) => { consoleLines.current = l }} view={phone ? (pane === 'console' ? 'console' : 'page') : 'both'}
            className="h-[calc(100dvh-300px)] min-h-[340px] md:h-[calc(100dvh-230px)] md:min-h-[480px] lg:h-[calc(100dvh-210px)]"
          />
        </div>
      </div>
      <p className="text-xs text-dim">
        Your code runs in an isolated, offline sandbox. <code className="font-mono">fetch</code> reaches only the practice City API at <code className="font-mono">/api/…</code>. Copilot can explain, debug and review it.
      </p>

      <CopilotPanel
        open={copilotOpen} onClose={() => setCopilotOpen(false)} kind="arena"
        historyKey={`arena:${project?.id ?? 'scratch'}`} historyTitle={project?.name ?? 'Scratchpad'}
        getContext={() => ({ kind: 'arena', title: project?.name ?? 'Scratchpad', console: consoleLines.current, files: { html: latestFiles.current.html, css: latestFiles.current.css, js: latestFiles.current.js ?? '' } })}
      />

      <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title={project ? project.name : 'Scratchpad'} sheet className="w-[min(440px,calc(100vw-24px))]">
        <div className="grid gap-2">
          <MoreAction icon={<Zap size={18} className={autoRun ? 'text-neon-cyan' : 'text-dim'} />} pressed={autoRun}
            label={`Auto-run ${autoRun ? 'on' : 'off'}`} detail="Re-run the preview shortly after you stop typing"
            onClick={() => setAutoRun((v) => !v)} />
          <MoreAction icon={<Bot size={18} className="text-[#c3a2ff]" />} label="Ask Copilot" detail="Explain, debug or review this code"
            onClick={() => { setMoreOpen(false); setCopilotOpen(true) }} />
          {project ? (
            <MoreAction icon={<Copy size={18} className="text-dim" />} label="Duplicate project" detail="Make a copy in My Projects"
              onClick={() => { setMoreOpen(false); void duplicate() }} />
          ) : (
            <>
              <MoreAction icon={<FilePlus2 size={18} className="text-dim" />} label="Start from a template" detail="Replaces the scratchpad's code"
                onClick={() => { setMoreOpen(false); setDialog('template') }} />
              <MoreAction icon={<Save size={18} className="text-dim" />} label="Save as project" detail="Keep it in My Projects"
                onClick={() => { setMoreOpen(false); setDialog('save') }} />
            </>
          )}
        </div>
      </Dialog>

      <NewProjectDialog
        open={dialog === 'save'} onClose={() => setDialog(null)} files={files} template={scratchTemplate}
        onCreated={async (p) => {
          await repo.saveDraft(SCRATCH_KEY, null).catch(() => {})
          setDialog(null)
          navigate(`/arena/${p.id}`)
        }}
      />
      <RenameProjectDialog
        project={dialog === 'rename' ? project : null} onClose={() => setDialog(null)}
        onRenamed={(p) => { setLoad({ status: 'ready', project: p, files }); setDialog(null) }}
      />
      <Dialog open={dialog === 'template'} onClose={() => { setDialog(null); setPendingTemplate(null) }} title="Start from a template" description="This replaces the scratchpad's code." className="w-[min(560px,calc(100vw-24px))]">
        <ul className="grid gap-2 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <li key={t.id}>
              <button
                type="button" onClick={() => setPendingTemplate(t.id)} aria-pressed={pendingTemplate === t.id}
                className={cn('h-full w-full rounded-xl border p-3 text-left transition-colors', pendingTemplate === t.id ? 'border-neon-purple/70 bg-neon-purple/10' : 'border-line hover:border-line-strong')}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">{t.name}{t.id === scratchTemplate && <Chip tone="neutral">current</Chip>}</span>
                <span className="mt-0.5 block text-xs text-dim">{t.description}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => { setDialog(null); setPendingTemplate(null) }}>Cancel</Button>
          <Button disabled={!pendingTemplate} onClick={() => pendingTemplate && applyTemplate(pendingTemplate)}>Replace code</Button>
        </div>
      </Dialog>
    </div>
  )
}

function MoreAction({ icon, label, detail, onClick, pressed }: { icon: ReactNode; label: string; detail: string; onClick(): void; pressed?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed}
      className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-void/40 px-4 py-3 text-left hover:border-line-strong active:bg-raised">
      {icon}
      <span className="min-w-0">
        <span className="block font-medium text-ink">{label}</span>
        <span className="block text-xs text-dim">{detail}</span>
      </span>
    </button>
  )
}
