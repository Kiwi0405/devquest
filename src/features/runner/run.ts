import type { Files } from '@/curriculum/content'
import { buildRunnerDocument, newNonce, type TestSpec } from './document'
import { readMessage, type ConsoleEntry, type TestOutcome } from './protocol'
import type { SyntaxProblem } from './guard'

export interface SandboxRun {
  results: TestOutcome[]
  console: ConsoleEntry[]
  syntaxError: SyntaxProblem | null
  warnings: string[]
}

/** Upper bound for one page run: load + every test's own 3s limit, capped. */
const runBudget = (tests: number) => Math.min(4000 + tests * 3200, 30000)

/**
 * Runs the learner's files plus test checks in a hidden script sandbox and resolves with each test's outcome.
 * The frame is `sandbox="allow-scripts"` with no `allow-same-origin`: the learner's code gets an opaque origin,
 * so it can't read the app, its storage or its cookies, and the CSP + offline fetch keep it off the network.
 */
export function runTests(files: Files, tests: TestSpec[], opts: { storage?: Record<string, string>; before?: string } = {}): Promise<SandboxRun> {
  const nonce = newNonce()
  const doc = buildRunnerDocument(files, { nonce, tests, storage: opts.storage, before: opts.before })
  const consoleLog: ConsoleEntry[] = []
  let seq = 0

  return new Promise<SandboxRun>((resolve) => {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('sandbox', 'allow-scripts')
    iframe.setAttribute('aria-hidden', 'true')
    iframe.tabIndex = -1
    iframe.title = 'Test sandbox'
    Object.assign(iframe.style, {
      position: 'fixed', left: '-20000px', top: '0', width: '1024px', height: '768px', border: '0', visibility: 'hidden', pointerEvents: 'none',
    })

    const finish = (results: TestOutcome[]) => {
      window.removeEventListener('message', onMessage)
      window.clearTimeout(timer)
      iframe.remove()
      const byId = new Map(results.map((r) => [r.id, r]))
      resolve({
        results: tests.map((t) => byId.get(t.id) ?? { id: t.id, passed: false, detail: 'This check did not finish. Is the page stuck in a loop or waiting forever?' }),
        console: consoleLog,
        syntaxError: doc.syntaxError,
        warnings: doc.warnings,
      })
    }
    const onMessage = (event: MessageEvent) => {
      const msg = readMessage(event, iframe.contentWindow, nonce)
      if (!msg) return
      if (msg.type === 'console' && msg.level !== 'clear' && consoleLog.length < 300) consoleLog.push({ id: seq++, level: msg.level, text: msg.text })
      else if (msg.type === 'error' && consoleLog.length < 300) consoleLog.push({ id: seq++, level: 'error', text: msg.text, line: msg.line, column: msg.column })
      else if (msg.type === 'results') finish(msg.results)
    }
    const timer = window.setTimeout(() => finish([]), runBudget(tests.length))
    window.addEventListener('message', onMessage)
    iframe.srcdoc = doc.html
    document.body.appendChild(iframe)
  })
}
