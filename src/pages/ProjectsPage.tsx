import { AlertTriangle, Code2, Copy, FolderGit2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ProjectSummary } from '@/data/types'
import { Button, ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { DeleteProjectDialog, NewProjectDialog, RenameProjectDialog } from '@/features/arena/ProjectDialogs'
import { templateFor } from '@/features/arena/templates'
import { useRepository } from '@/features/player/PlayerContext'
import { timeAgo } from '@/lib/time'
import { MAX_PROJECTS } from '@/lib/validation'

type Load = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; projects: ProjectSummary[] }

const formatSize = (chars: number) => (chars < 1000 ? `${chars} chars` : `${(chars / 1000).toFixed(1)}k chars`)

/** My Projects: every Code Arena project saved on this device. */
export function ProjectsPage() {
  const repo = useRepository()
  const navigate = useNavigate()
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState<ProjectSummary | null>(null)
  const [deleting, setDeleting] = useState<ProjectSummary | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    repo.listProjects().then(
      (projects) => setLoad({ status: 'ready', projects }),
      (e: unknown) => setLoad({ status: 'error', message: e instanceof Error ? e.message : 'Could not load your projects.' }),
    )
  }, [repo])
  useEffect(refresh, [refresh])

  async function duplicate(p: ProjectSummary) {
    setActionError(null)
    try {
      await repo.duplicateProject(p.id)
      refresh()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not duplicate the project.')
    }
  }

  const projects = load.status === 'ready' ? load.projects : []
  const full = projects.length >= MAX_PROJECTS

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Code Arena</p>
          <h1 className="title-hero text-3xl">My Projects</h1>
          <p className="mt-1 text-sm text-dim">
            Saved on this device{load.status === 'ready' ? ` · ${projects.length}/${MAX_PROJECTS}` : ''}. Account sync arrives in build phase 7.
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink to="/arena" variant="secondary" icon={<Code2 size={16} />}>Scratchpad</ButtonLink>
          <Button onClick={() => setCreating(true)} disabled={full} title={full ? `You can keep up to ${MAX_PROJECTS} projects. Delete one to make room.` : undefined} icon={<Plus size={16} />}>New project</Button>
        </div>
      </header>

      {actionError && <p role="alert" className="rounded-xl border border-neon-red/40 bg-neon-red/10 p-3 text-sm text-[#ff8a9a]">{actionError}</p>}

      {load.status === 'loading' && (
        <div role="status" className="grid min-h-[30vh] place-items-center text-sm text-dim"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading projects…</span></div>
      )}
      {load.status === 'error' && (
        <Panel className="p-6 text-center" role="alert">
          <AlertTriangle className="mx-auto text-neon-orange" size={28} />
          <p className="mt-3">{load.message}</p>
          <Button className="mt-4" variant="secondary" onClick={() => { setLoad({ status: 'loading' }); refresh() }}>Try again</Button>
        </Panel>
      )}
      {load.status === 'ready' && projects.length === 0 && (
        <Panel raised className="hud-cut grid-bg p-10 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-neon-purple/40 bg-neon-purple/10 text-[#c3a2ff]"><FolderGit2 size={26} /></div>
          <h2 className="mt-5 text-xl font-bold">No projects yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-dim">Start one from a template, or experiment in the scratchpad and save it when it’s worth keeping.</p>
          <div className="mt-6 flex justify-center gap-2">
            <ButtonLink to="/arena" variant="secondary" icon={<Code2 size={16} />}>Open the scratchpad</ButtonLink>
            <Button onClick={() => setCreating(true)} icon={<Plus size={16} />}>New project</Button>
          </div>
        </Panel>
      )}
      {load.status === 'ready' && projects.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Panel className="flex h-full flex-col gap-3 p-4">
                <div className="min-w-0">
                  <Link to={`/arena/${p.id}`} className="block truncate text-lg font-semibold hover:text-neon-cyan">{p.name}</Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-dim">
                    <Chip tone="purple">{templateFor(p.template).name}</Chip>
                    <span>Edited {timeAgo(p.updatedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatSize(p.size)}</span>
                  </p>
                </div>
                <div className="mt-auto flex flex-wrap gap-1">
                  <ButtonLink to={`/arena/${p.id}`} size="sm" variant="secondary" icon={<Code2 size={14} />}>Open</ButtonLink>
                  <Button size="sm" variant="ghost" onClick={() => setRenaming(p)} icon={<Pencil size={14} />} aria-label={`Rename ${p.name}`}>Rename</Button>
                  <Button size="sm" variant="ghost" onClick={() => duplicate(p)} disabled={full} icon={<Copy size={14} />} aria-label={`Duplicate ${p.name}`}>Duplicate</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(p)} icon={<Trash2 size={14} />} aria-label={`Delete ${p.name}`} className="hover:text-[#ff8a9a]">Delete</Button>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}

      <NewProjectDialog open={creating} onClose={() => setCreating(false)} onCreated={(p) => { setCreating(false); navigate(`/arena/${p.id}`) }} />
      <RenameProjectDialog project={renaming} onClose={() => setRenaming(null)} onRenamed={() => { setRenaming(null); refresh() }} />
      <DeleteProjectDialog project={deleting} onClose={() => setDeleting(null)} onDeleted={() => { setDeleting(null); refresh() }} />
    </div>
  )
}
