import { Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Files } from '@/curriculum/content'
import type { Project, ProjectTemplate } from '@/data/types'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { useRepository } from '@/features/player/PlayerContext'
import { cn } from '@/lib/cn'
import { PROJECT_NAME_MAX, validateProjectName } from '@/lib/validation'
import { TEMPLATES, templateFor } from './templates'

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback)

function NameField({ value, onChange, error, id }: { value: string; onChange(v: string): void; error: string | null; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">Project name</label>
      <input
        id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={PROJECT_NAME_MAX + 10} autoComplete="off" autoFocus
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-void/60 px-3 text-ink outline-none focus:border-neon-cyan/70"
      />
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-[#ff8a9a]">{error}</p>}
    </div>
  )
}

/**
 * Creates a project. With `files`, saves that code (the Arena's scratchpad) and skips the template choice;
 * without, the learner picks a template.
 */
export function NewProjectDialog({ open, onClose, onCreated, files, template: fixedTemplate }: {
  open: boolean
  onClose(): void
  onCreated(project: Project): void
  files?: Files
  template?: ProjectTemplate
}) {
  const repo = useRepository()
  const [name, setName] = useState('')
  const [template, setTemplate] = useState<ProjectTemplate>(fixedTemplate ?? 'dom')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const v = validateProjectName(name)
    if (!v.ok) return setError(v.error)
    setBusy(true)
    setError(null)
    try {
      const project = await repo.createProject({ name: v.value, template: fixedTemplate ?? template, files: files ?? templateFor(template).files })
      setName('')
      onCreated(project)
    } catch (err) {
      setError(errorText(err, 'The project could not be created.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={files ? 'Save as a project' : 'New project'} description="Projects are saved on this device." className="w-[min(560px,calc(100vw-24px))]">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <NameField id="new-project-name" value={name} onChange={(v) => { setName(v); setError(null) }} error={error} />
        {!files && (
          <fieldset>
            <legend className="text-sm font-semibold">Start from</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map((t) => (
                <label key={t.id} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neon-cyan', template === t.id ? 'border-neon-purple/70 bg-neon-purple/10' : 'border-line hover:border-line-strong')}>
                  <input type="radio" name="template" value={t.id} checked={template === t.id} onChange={() => setTemplate(t.id)} className="mt-1 accent-[var(--color-neon-purple)]" />
                  <span>
                    <span className="block text-sm font-semibold">{t.name}</span>
                    <span className="block text-xs text-dim">{t.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy} icon={busy ? <Loader2 size={16} className="animate-spin" /> : undefined}>{files ? 'Save project' : 'Create project'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

export function RenameProjectDialog({ project, onClose, onRenamed }: { project: Pick<Project, 'id' | 'name'> | null; onClose(): void; onRenamed(project: Project): void }) {
  const repo = useRepository()
  const [name, setName] = useState(project?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [forId, setForId] = useState(project?.id)
  if (project?.id !== forId) {
    setForId(project?.id)
    setName(project?.name ?? '')
    setError(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!project) return
    const v = validateProjectName(name)
    if (!v.ok) return setError(v.error)
    setBusy(true)
    try {
      onRenamed(await repo.updateProject(project.id, { name: v.value }))
    } catch (err) {
      setError(errorText(err, 'The project could not be renamed.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!project} onClose={onClose} title="Rename project" className="w-[min(460px,calc(100vw-24px))]">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <NameField id="rename-project-name" value={name} onChange={(v) => { setName(v); setError(null) }} error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>Rename</Button>
        </div>
      </form>
    </Dialog>
  )
}

export function DeleteProjectDialog({ project, onClose, onDeleted }: { project: Pick<Project, 'id' | 'name'> | null; onClose(): void; onDeleted(id: string): void }) {
  const repo = useRepository()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function confirm() {
    if (!project) return
    setBusy(true)
    setError(null)
    try {
      await repo.deleteProject(project.id)
      onDeleted(project.id)
    } catch (err) {
      setError(errorText(err, 'The project could not be deleted.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!project} onClose={() => { setError(null); onClose() }} title="Delete this project?" className="w-[min(460px,calc(100vw-24px))]">
      <p className="text-sm text-dim">“{project?.name}” and all of its code will be removed from this device. This can’t be undone.</p>
      {error && <p role="alert" className="mt-3 text-sm text-[#ff8a9a]">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>Delete project</Button>
      </div>
    </Dialog>
  )
}
