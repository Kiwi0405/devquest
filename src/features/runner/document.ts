import type { Files } from '@/curriculum/content'
import { injectFirst, inlineAssets, inlineStylesheet, isStylesheetLinked, stripRefresh } from '@/features/evaluator/document'
import { instrument, type SyntaxProblem } from './guard'
import runtimeSource from './runtime.js?raw'

/**
 * The script sandbox's page policy. The frame itself is `sandbox="allow-scripts"` only (opaque origin, no forms,
 * popups or navigation). Inline scripts may run; nothing may be fetched from anywhere. `fetch` is answered
 * by the runtime's offline City API mock, never the network.
 */
export const RUNNER_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"

const SCRIPT_TAG = /<script\b(?=[^>]*\bsrc=["']?(?:\.\/)?script\.js["']?)([^>]*)>\s*<\/script>/gi
const INLINE_SCRIPT = /<script\b((?:(?!\bsrc=)[^>])*)>([\s\S]*?)<\/script>/gi
const EXTERNAL_SCRIPT = /<script\b[^>]*\bsrc=["']?(?!(?:\.\/)?script\.js["'\s>])[^"'\s>]+/i

export interface TestSpec {
  id: string
  code: string
}

export interface RunnerDocument {
  html: string
  /** Set when script.js doesn't parse; the page is built without it. */
  syntaxError: SyntaxProblem | null
  warnings: string[]
}

const escapeScript = (code: string) => code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')

const BLANK = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Sandbox</title>\n</head>\n<body>\n</body>\n</html>\n'

function beforeBodyEnd(html: string, markup: string): string {
  const i = html.search(/<\/body\s*>/i)
  if (i !== -1) return html.slice(0, i) + markup + html.slice(i)
  const j = html.search(/<\/html\s*>/i)
  return j !== -1 ? html.slice(0, j) + markup + html.slice(j) : html + markup
}

/**
 * Builds the srcdoc for the script sandbox: the learner's page with styles.css and script.js inlined, loops
 * guarded, the runtime injected before anything else, and (optionally) test checks appended after the
 * learner's code.
 */
export function buildRunnerDocument(files: Files, opts: { nonce: string; tests?: TestSpec[]; storage?: Record<string, string>; before?: string }): RunnerDocument {
  const warnings: string[] = []
  const js = files.js ?? ''
  let html = files.html.trim() ? files.html : BLANK
  html = inlineAssets(inlineStylesheet(stripRefresh(html), files.css))
  if (files.css.trim() && files.html.trim() && !isStylesheetLinked(files.html)) {
    warnings.push('Your CSS is not applied: link it in the head with <link rel="stylesheet" href="styles.css">.')
  }
  if (EXTERNAL_SCRIPT.test(html)) warnings.push('Scripts from other addresses can\'t load: DevQuest sandboxes are offline.')

  // guard any inline <script> the learner wrote in the HTML (left as-is if it doesn't parse: the browser reports it)
  html = html.replace(INLINE_SCRIPT, (whole, attrs: string, body: string) => {
    if (/\btype=["']?(?!text\/javascript|module)[^"'\s>]/i.test(attrs) || !body.trim()) return whole
    const out = instrument(body, /\btype=["']?module/i.test(attrs) ? 'module' : 'script')
    return out.ok ? `<script${attrs}>${escapeScript(out.code)}</script>` : whole
  })

  let syntaxError: SyntaxProblem | null = null
  let userScript = ''
  if (js.trim()) {
    const out = instrument(js)
    if (out.ok) userScript = `<script>${escapeScript(out.code)}\n//# sourceURL=script.js\n</script>`
    else syntaxError = out.error
  }

  SCRIPT_TAG.lastIndex = 0
  const linked = SCRIPT_TAG.test(html)
  SCRIPT_TAG.lastIndex = 0
  if (linked) {
    let placedAtEnd = false
    html = html.replace(SCRIPT_TAG, (_whole, attrs: string) => {
      // inline scripts ignore `defer`, so a deferred script moves to the end of the body (same timing: after parsing)
      if (/\bdefer\b/i.test(attrs) || /\btype=["']?module/i.test(attrs)) { placedAtEnd = true; return '' }
      return userScript
    })
    if (placedAtEnd) html = beforeBodyEnd(html, userScript)
  } else if (userScript) {
    if (files.html.trim()) warnings.push('Your HTML doesn\'t load script.js, so it was added at the end of the body. Add <script src="script.js" defer></script> to the head.')
    html = beforeBodyEnd(html, userScript)
  }

  if (opts.tests?.length) {
    const body = opts.tests.map((t) => `__dq.test(${JSON.stringify(t.id)}, async ({ expect, $, $$, click, input, submit, key, wait, until, logs, api, storage, db }) => {\n${t.code}\n});`).join('\n')
    html = beforeBodyEnd(html, `<script>\n${escapeScript(body)}\n__dq.start();\n</script>`)
  }

  const config = JSON.stringify({ nonce: opts.nonce, storage: opts.storage ?? {} })
  const runtime = runtimeSource.replace('__DQ_CONFIG__', () => config)
  // optional check setup runs right after the runtime, before anything the learner wrote
  const before = opts.before ? `<script>(() => { const api = window.__dqApi; ${escapeScript(opts.before)}\n})();</script>` : ''
  html = injectFirst(html, `<meta http-equiv="Content-Security-Policy" content="${RUNNER_CSP}"><script>${escapeScript(runtime)}</script>${before}`)
  return { html, syntaxError, warnings }
}

export function newNonce(): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
