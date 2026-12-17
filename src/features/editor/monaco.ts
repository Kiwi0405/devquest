/**
 * Monaco setup, loaded only by the lazy MonacoEditor chunk. Everything is bundled and self-hosted (no CDN),
 * so the editor works offline and under a strict CSP.
 */
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import CssWorker from 'monaco-editor/language/css/css.worker?worker'
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker'
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker'
import { BOILERPLATE_LINES } from '@/features/missions/emmet'

declare global {
  interface Window { MonacoEnvironment?: monaco.Environment }
}

let ready = false

/**
 * Loads everything the editor fetches lazily (HTML, CSS and JavaScript support and their workers) without showing an
 * editor, so the service worker caches it and Monaco also works offline later.
 */
export function warmUp() {
  setupMonaco()
  const models = (['html', 'css', 'javascript'] as const).map((lang) => monaco.editor.createModel('', lang))
  for (const W of [EditorWorker, CssWorker, HtmlWorker, TsWorker]) {
    try { new W().terminate() } catch { /* workers unavailable */ }
  }
  window.setTimeout(() => models.forEach((m) => m.dispose()), 5000)
}

/** Reads a design token, so the editor theme follows index.css instead of hardcoding colours here. */
function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
  return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback
}
const hex = (c: string) => c.replace('#', '')

export function setupMonaco(): typeof monaco {
  if (ready) return monaco
  ready = true
  // dev-only handle for browser tests that need to set editor text exactly (stripped from production builds)
  if (import.meta.env.DEV) (window as unknown as { __dqMonaco?: typeof monaco }).__dqMonaco = monaco

  window.MonacoEnvironment = {
    getWorker(_id, label) {
      if (label === 'typescript' || label === 'javascript') return new TsWorker()
      if (label === 'css' || label === 'scss' || label === 'less') return new CssWorker()
      if (label === 'html' || label === 'handlebars' || label === 'razor') return new HtmlWorker()
      return new EditorWorker()
    },
  }

  const c = {
    bg: token('code-bg', '#0a0e1f'), keyword: token('code-keyword', '#ff4fd8'), string: token('code-string', '#a3ff66'),
    fn: token('code-function', '#00e5ff'), type: token('code-type', '#b48dff'), number: token('code-number', '#ffaa48'),
    comment: token('code-comment', '#5c6a94'), ink: token('ink', '#e8edff'), dim: token('dim', '#a3aed0'),
    purple: token('neon-purple', '#985eff'), cyan: token('neon-cyan', '#00e5ff'), raised: token('raised', '#1b2540'), red: token('neon-red', '#ff4b64'),
  }
  monaco.editor.defineTheme('devquest', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: hex(c.ink) },
      { token: 'comment', foreground: hex(c.comment), fontStyle: 'italic' },
      { token: 'keyword', foreground: hex(c.keyword) },
      { token: 'string', foreground: hex(c.string) },
      { token: 'number', foreground: hex(c.number) },
      { token: 'type', foreground: hex(c.type) },
      { token: 'identifier.function', foreground: hex(c.fn) },
      { token: 'tag', foreground: hex(c.keyword) },
      { token: 'metatag', foreground: hex(c.keyword) },
      { token: 'attribute.name', foreground: hex(c.fn) },
      { token: 'attribute.value', foreground: hex(c.string) },
      { token: 'delimiter', foreground: hex(c.dim) },
      { token: 'attribute.name.css', foreground: hex(c.fn) },
      { token: 'attribute.value.css', foreground: hex(c.string) },
      { token: 'tag.css', foreground: hex(c.keyword) },
      { token: 'attribute.value.number.css', foreground: hex(c.number) },
      { token: 'attribute.value.unit.css', foreground: hex(c.number) },
    ],
    colors: {
      'editor.background': c.bg,
      'editor.foreground': c.ink,
      'editorLineNumber.foreground': c.comment,
      'editorLineNumber.activeForeground': c.dim,
      'editorCursor.foreground': c.cyan,
      'editor.selectionBackground': `${c.purple}55`,
      'editor.lineHighlightBackground': `${c.raised}80`,
      'editorIndentGuide.background1': `${c.comment}33`,
      'editorBracketMatch.border': c.cyan,
      'editorWidget.background': c.raised,
      'editorSuggestWidget.background': c.raised,
      'editorSuggestWidget.selectedBackground': `${c.purple}55`,
      'editorError.foreground': c.red,
      'focusBorder': c.cyan,
      'scrollbarSlider.background': `${c.comment}40`,
    },
  })

  monaco.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    lib: ['es2022', 'dom', 'dom.iterable'],
  })
  // syntax errors only: semantic checks confuse beginners working across separate files
  monaco.typescript.javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false })

  // VS Code's Emmet shortcut: `!` (or `html:5`) on an empty line + Tab/Enter inserts the HTML5 boilerplate
  const snippet = BOILERPLATE_LINES.map((l) => l.replace('<title>Document</title>', '<title>${1:Document}</title>')).join('\n').replace(/<body>\n {2}\n<\/body>/, '<body>\n  $0\n</body>')
  monaco.languages.registerCompletionItemProvider('html', {
    triggerCharacters: ['!'],
    provideCompletionItems(model, position) {
      const before = model.getLineContent(position.lineNumber).slice(0, position.column - 1)
      const after = model.getLineContent(position.lineNumber).slice(position.column - 1)
      const m = /^(\s*)(!|html:5)$/.exec(before)
      if (!m || after.trim()) return { suggestions: [] }
      const range = new monaco.Range(position.lineNumber, m[1].length + 1, position.lineNumber, position.column)
      return {
        suggestions: [{
          label: m[2], kind: monaco.languages.CompletionItemKind.Snippet, detail: 'Emmet Abbreviation',
          documentation: { value: '```html\n' + BOILERPLATE_LINES.join('\n') + '\n```' },
          insertText: snippet, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          range, sortText: '0',
        }],
      }
    },
  })
  return monaco
}

export type Monaco = typeof monaco
