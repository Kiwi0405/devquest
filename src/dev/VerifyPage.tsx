import { useEffect, useState } from 'react'
import { BOSS_CONTENT, MISSION_CONTENT } from '@/curriculum/missionContent'
import type { Check, Files } from '@/curriculum/content'
import { evaluateFiles } from '@/features/evaluator/sandbox'

interface Row {
  id: string
  solutionPassed: number
  total: number
  starterPassed: number
  solutionFailures: string[]
  ok: boolean
}

/**
 * Dev-only content verifier: every reference solution must pass all of its checks in a real
 * browser, and every starter must fail at least one (otherwise the exercise is already solved).
 */
export function VerifyPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [done, setDone] = useState(false)

  useEffect(() => {
    let alive = true
    const jobs: { id: string; checks: Check[]; starter: Files; solution: Files }[] = []
    for (const c of MISSION_CONTENT.values()) c.steps.forEach((s, i) => { if (s.kind === 'code') jobs.push({ id: `${c.missionId}#${i}`, checks: s.checks, starter: s.starter, solution: s.solution }) })
    for (const b of BOSS_CONTENT.values()) jobs.push({ id: `boss:${b.worldId}`, checks: b.checks, starter: b.starter, solution: b.referenceSolution })
    ;(async () => {
      for (const j of jobs) {
        const sol = await evaluateFiles(j.checks, j.solution)
        const start = await evaluateFiles(j.checks, j.starter)
        if (!alive) return
        const row: Row = {
          id: j.id, total: sol.total, solutionPassed: sol.passed, starterPassed: start.passed,
          solutionFailures: sol.results.filter((r) => !r.passed).map((r) => `${r.id}: ${r.detail}`),
          ok: sol.allPassed && !start.allPassed,
        }
        setRows((r) => [...r, row])
      }
      if (alive) setDone(true)
    })()
    return () => { alive = false }
  }, [])

  const failed = rows.filter((r) => !r.ok)
  return (
    <main className="p-6 font-mono text-sm" data-verify-status={done ? 'done' : 'running'} data-verify-failed={failed.length}>
      <h1 className="mb-4 text-xl">Content verifier {done ? `· ${rows.length} exercises · ${failed.length} failing` : '· running…'}</h1>
      <table className="w-full border-collapse">
        <thead><tr className="text-left text-dim"><th className="p-1">Exercise</th><th>Solution</th><th>Starter</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-line align-top">
              <td className="p-1">{r.id}</td>
              <td>{r.solutionPassed}/{r.total}{r.solutionFailures.map((f) => <div key={f} className="text-[#ff8a9a]">{f}</div>)}</td>
              <td>{r.starterPassed}/{r.total}</td>
              <td className={r.ok ? 'text-neon-green' : 'text-[#ff8a9a]'} data-row-status={r.ok ? 'ok' : 'fail'}>{r.ok ? 'OK' : 'FAIL'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
