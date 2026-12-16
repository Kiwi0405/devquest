import type { Check, Files } from '@/curriculum/content'
import type { CheckResult, Evaluation } from '@/features/evaluator/checks'
import { evaluateFiles } from '@/features/evaluator/sandbox'
import type { ConsoleEntry } from './protocol'
import type { SyntaxProblem } from './guard'
import { runTests } from './run'

export interface StepEvaluation extends Evaluation {
  /** Console output from the test run (JavaScript steps only). */
  console: ConsoleEntry[]
  syntaxError: SyntaxProblem | null
}

type TestCheck = Extract<Check, { type: 'test' }>

/**
 * Runs a step's checks. Structural/style/source checks use the script-free evaluator; `test` checks run in the
 * script sandbox. Tests share one page run, except those with setup (seeded storage or a `before` script), which each get a fresh page.
 */
export async function evaluateStep(checks: Check[], files: Files): Promise<StepEvaluation> {
  const tests = checks.filter((c): c is TestCheck => c.type === 'test')
  const others = checks.filter((c) => c.type !== 'test')
  const byId = new Map<string, CheckResult>()
  const warnings = new Set<string>()
  let consoleLog: ConsoleEntry[] = []
  let syntaxError: SyntaxProblem | null = null

  if (others.length) {
    const ev = await evaluateFiles(others, files)
    ev.results.forEach((r) => byId.set(r.id, r))
    ev.warnings.forEach((w) => warnings.add(w))
  }

  if (tests.length) {
    const isolated = (t: TestCheck) => !!t.storage || !!t.before
    const shared = tests.filter((t) => !isolated(t))
    const groups: { storage?: Record<string, string>; before?: string; checks: TestCheck[] }[] = []
    if (shared.length) groups.push({ checks: shared })
    for (const t of tests) if (isolated(t)) groups.push({ storage: t.storage, before: t.before, checks: [t] })
    // each group is its own hidden page; run a few at once so failing async checks don't queue behind each other
    const runs = await mapLimit(groups, 3, (g) => runTests(files, g.checks.map((c) => ({ id: c.id, code: c.code })), { storage: g.storage, before: g.before }))
    groups.forEach((g, i) => {
      const run = runs[i]
      syntaxError ??= run.syntaxError
      run.warnings.forEach((w) => warnings.add(w))
      if (!consoleLog.length) consoleLog = run.console
      for (const c of g.checks) {
        const r = run.results.find((x) => x.id === c.id)
        byId.set(c.id, {
          id: c.id, label: c.label, passed: !!r?.passed && !run.syntaxError,
          detail: run.syntaxError ? `script.js has a syntax error on line ${run.syntaxError.line}: ${run.syntaxError.message}` : r?.detail,
        })
      }
    })
  }

  const results = checks.map((c) => byId.get(c.id) ?? { id: c.id, label: c.label, passed: false, detail: 'This check could not run.' })
  const passed = results.filter((r) => r.passed).length
  return { results, passed, total: results.length, allPassed: passed === results.length, warnings: [...warnings], console: consoleLog, syntaxError }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}
