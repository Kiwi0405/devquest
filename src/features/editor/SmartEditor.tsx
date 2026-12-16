import { lazy, Suspense, useSyncExternalStore } from 'react'
import { Loader2 } from 'lucide-react'
import type { Files } from '@/curriculum/content'
import { CodeEditor } from '@/features/missions/CodeEditor'
import type { FileTab } from '@/features/missions/fileNames'
import { cn } from '@/lib/cn'
import type { EditorMarker } from './MonacoEditor'

const MonacoEditor = lazy(() => import('./MonacoEditor'))

const QUERY = '(pointer: fine) and (min-width: 768px)'
function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const wantsMonaco = () => window.matchMedia(QUERY).matches

/**
 * The code editor to use: Monaco (VS Code's editor) on desktops, loaded on demand; the lightweight
 * textarea editor on touch screens, where Monaco is hard to use.
 */
export function SmartEditor(props: {
  files: Files
  onChange(files: Files): void
  tabs: FileTab[]
  className?: string
  label?: string
  markers?: EditorMarker[]
  onRun?(): void
}) {
  const desktop = useSyncExternalStore(subscribe, wantsMonaco, () => false)
  if (!desktop) return <CodeEditor files={props.files} onChange={props.onChange} tabs={props.tabs} className={props.className} label={props.label} />
  return (
    <Suspense fallback={
      <div className={cn('flex items-center justify-center gap-2 rounded-xl border border-line bg-code-bg text-sm text-dim', props.className)} role="status">
        <Loader2 size={16} className="animate-spin" /> Loading the editor…
      </div>
    }>
      <MonacoEditor {...props} />
    </Suspense>
  )
}
