import { useEffect, useId, useRef, useState } from 'react'
import type { editor as MonacoNs } from 'monaco-editor'
import type { Files } from '@/curriculum/content'
import { FILE_NAMES, type FileTab } from '@/features/missions/fileNames'
import { cn } from '@/lib/cn'
import { setupMonaco } from './monaco'

// eslint-disable-next-line react-refresh/only-export-components -- used only through a dynamic import
export { warmUp } from './monaco'

const LANGUAGE: Record<FileTab, string> = { html: 'html', css: 'css', js: 'javascript' }

export interface EditorMarker {
  file: FileTab
  line: number
  column?: number
  message: string
}

/**
 * VS Code's editor (Monaco) with one model per file. Loaded lazily (see SmartEditor) and only on devices with
 * a precise pointer; touch devices use the lightweight CodeEditor instead.
 */
export default function MonacoEditor({ files, onChange, tabs, className, label = 'Code editor', markers = [], onRun }: {
  files: Files
  onChange(files: Files): void
  tabs: FileTab[]
  className?: string
  label?: string
  markers?: EditorMarker[]
  /** Ctrl/Cmd+Enter. */
  onRun?(): void
}) {
  const [tab, setTab] = useState<FileTab>(tabs[0])
  const host = useRef<HTMLDivElement>(null)
  const editorRef = useRef<MonacoNs.IStandaloneCodeEditor | null>(null)
  const models = useRef(new Map<FileTab, MonacoNs.ITextModel>())
  const latest = useRef({ files, onChange, onRun })
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = useId()
  const activeTab = tabs.includes(tab) ? tab : tabs[0]

  useEffect(() => { latest.current = { files, onChange, onRun } })

  // create the editor and one model per file
  useEffect(() => {
    const monaco = setupMonaco()
    const el = host.current
    if (!el) return
    const created = new Map<FileTab, MonacoNs.ITextModel>()
    for (const t of ['html', 'css', 'js'] as FileTab[]) {
      const model = monaco.editor.createModel(latest.current.files[t] ?? '', LANGUAGE[t], monaco.Uri.parse(`file:///${uid}/${FILE_NAMES[t]}`))
      model.updateOptions({ tabSize: 2, insertSpaces: true })
      model.onDidChangeContent(() => {
        const { files: current, onChange: emit } = latest.current
        const value = model.getValue()
        if ((current[t] ?? '') !== value) emit({ ...current, [t]: value })
      })
      created.set(t, model)
    }
    models.current = created
    const ed = monaco.editor.create(el, {
      model: created.get(activeTab) ?? null,
      theme: 'devquest',
      automaticLayout: true,
      fontFamily: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 21,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      padding: { top: 12, bottom: 12 },
      wordWrap: 'on',
      tabSize: 2,
      renderLineHighlight: 'line',
      bracketPairColorization: { enabled: true },
      fixedOverflowWidgets: true,
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      ariaLabel: `${label}: ${FILE_NAMES[activeTab]}`,
      accessibilitySupport: 'auto',
      quickSuggestions: { other: true, comments: false, strings: false },
      suggest: { showWords: false },
    })
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => latest.current.onRun?.())
    editorRef.current = ed
    return () => {
      ed.dispose()
      created.forEach((m) => m.dispose())
      editorRef.current = null
    }
    // the editor is created once; tabs, files and markers are synced by the effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  // switch file
  useEffect(() => {
    const ed = editorRef.current
    const model = models.current.get(activeTab)
    if (ed && model && ed.getModel() !== model) {
      ed.setModel(model)
      ed.updateOptions({ ariaLabel: `${label}: ${FILE_NAMES[activeTab]}` })
    }
  }, [activeTab, label])

  // outside changes (reset, loading a draft or a project)
  useEffect(() => {
    for (const [t, model] of models.current) {
      const value = files[t] ?? ''
      if (model.getValue() !== value) model.setValue(value)
    }
  }, [files])

  // error squiggles (e.g. a syntax error found before running)
  useEffect(() => {
    const monaco = setupMonaco()
    for (const [t, model] of models.current) {
      monaco.editor.setModelMarkers(model, 'devquest', markers.filter((m) => m.file === t).map((m) => ({
        severity: monaco.MarkerSeverity.Error, message: m.message,
        startLineNumber: m.line, endLineNumber: m.line, startColumn: m.column ?? 1, endColumn: m.column ? m.column + 1 : model.getLineMaxColumn(Math.min(m.line, model.getLineCount())),
      })))
    }
  }, [markers])

  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-code-bg', className)}>
      <div role="tablist" aria-label={`${label} files`} className="flex shrink-0 items-center gap-1 border-b border-line px-2 pt-2">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            id={`${id}-${t}`}
            aria-selected={activeTab === t}
            aria-controls={`${id}-panel`}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-t-lg border border-b-0 px-3 py-1.5 font-mono text-xs transition-colors',
              activeTab === t ? 'border-line-strong bg-surface text-ink' : 'border-transparent text-dim hover:text-ink',
            )}
          >
            {FILE_NAMES[t]}
            {markers.some((m) => m.file === t) && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-neon-red align-middle" aria-label="has an error" />}
          </button>
        ))}
        <span className="ml-auto hidden truncate whitespace-nowrap pb-1.5 font-mono text-[10px] text-faint sm:inline" title="Type ! then Tab for the HTML5 boilerplate. Ctrl+Enter runs. Ctrl+M toggles whether Tab moves focus out of the editor.">
          {activeTab === 'html' ? '! Tab: boilerplate · ' : ''}{onRun ? 'Ctrl+Enter: run · ' : ''}Ctrl+M: Tab exits
        </span>
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${activeTab}`} ref={host} className="min-h-0 flex-1" />
    </div>
  )
}
