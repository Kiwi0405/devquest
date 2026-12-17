import { Check, RotateCcw, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Question } from '@/curriculum/content'
import { Button } from '@/design/components/Button'
import { cn } from '@/lib/cn'

function shuffled(n: number, seed: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  let s = seed || 1
  for (let i = n - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648
    const j = s % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export interface QuizResult {
  passed: boolean
  /** First-attempt score, 0..1. */
  score: number
}

/**
 * Answer every question, then check. Below the pass mark, only the missed questions reset
 * (with reshuffled options) so the retry is about understanding, not memorised positions.
 */
export function QuizStep({ title, questions, passRatio, onResult }: { title: string; questions: Question[]; passRatio: number; onResult(r: QuizResult): void }) {
  const [attempt, setAttempt] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [locked, setLocked] = useState<Record<string, boolean>>({}) // correct answers carried over
  const [checked, setChecked] = useState(false)
  const [firstScore, setFirstScore] = useState<number | null>(null)

  const orders = useMemo(() => Object.fromEntries(questions.map((q, i) => [q.id, attempt === 0 ? q.options.map((_, k) => k) : shuffled(q.options.length, attempt * 31 + i * 7 + 3)])), [questions, attempt])
  const correct = questions.filter((q) => answers[q.id] === q.answer).length
  const ratio = correct / questions.length
  const passed = checked && ratio >= passRatio
  const allAnswered = questions.every((q) => answers[q.id] !== undefined)

  function check() {
    setChecked(true)
    const r = correct / questions.length
    const fs = firstScore ?? r
    if (firstScore === null) setFirstScore(r)
    onResult({ passed: r >= passRatio, score: fs })
  }

  function retry() {
    const keep: Record<string, number> = {}
    const lock: Record<string, boolean> = {}
    for (const q of questions) if (answers[q.id] === q.answer) { keep[q.id] = q.answer; lock[q.id] = true }
    setAnswers(keep)
    setLocked(lock)
    setChecked(false)
    setAttempt((a) => a + 1)
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-dim">Pass mark: {Math.ceil(passRatio * questions.length)} of {questions.length} correct.</p>
      <ol className="mt-5 space-y-5">
        {questions.map((q, qi) => {
          const chosen = answers[q.id]
          const isRight = chosen === q.answer
          return (
            <li key={`${q.id}-${attempt}`}>
              <fieldset className="rounded-xl border border-line bg-void/30 p-4" disabled={checked || locked[q.id]}>
                <legend className="px-1 font-display font-semibold text-ink"><span className="mr-2 font-mono text-sm text-neon-cyan">Q{qi + 1}</span>{q.prompt}</legend>
                {q.code && <pre tabIndex={0} className="mt-2 overflow-x-auto rounded-lg border border-line bg-code-bg p-3 font-mono text-[13px] text-ink/90">{q.code}</pre>}
                <div className="mt-3 grid gap-2">
                  {orders[q.id].map((oi) => {
                    const selected = chosen === oi
                    const reveal = checked || locked[q.id]
                    return (
                      <label key={oi} className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neon-cyan',
                        reveal && oi === q.answer && selected ? 'border-neon-green/60 bg-neon-green/10'
                          : reveal && selected ? 'border-neon-red/60 bg-neon-red/10'
                          : selected ? 'border-neon-purple/70 bg-neon-purple/15' : 'border-line hover:border-line-strong',
                      )}>
                        <input type="radio" name={`${q.id}-${attempt}`} className="accent-[#985eff]" checked={selected} onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))} />
                        <span className="flex-1">{q.options[oi]}</span>
                        {reveal && selected && (oi === q.answer ? <Check size={16} className="text-neon-green" aria-label="Correct" /> : <X size={16} className="text-[#ff8a9a]" aria-label="Incorrect" />)}
                      </label>
                    )
                  })}
                </div>
                {(checked || locked[q.id]) && (
                  <p className={cn('mt-3 rounded-lg p-3 text-sm', isRight ? 'bg-neon-green/10 text-ink' : 'bg-neon-red/10 text-ink')}>
                    <b className={isRight ? 'text-neon-green' : 'text-[#ff8a9a]'}>{isRight ? 'Correct. ' : 'Not quite. '}</b>
                    {isRight ? q.explanation : 'Re-read the lesson above and try again on the retry.'}
                  </p>
                )}
              </fieldset>
            </li>
          )
        })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3" aria-live="polite">
        {!checked ? (
          <Button onClick={check} disabled={!allAnswered}>Check answers</Button>
        ) : passed ? (
          <p className="font-medium text-neon-green">Passed with {correct} / {questions.length}. Continue when you are ready.</p>
        ) : (
          <>
            <p className="text-sm text-ink">{correct} / {questions.length} correct. You need {Math.ceil(passRatio * questions.length)}.</p>
            <Button variant="secondary" icon={<RotateCcw size={15} />} onClick={retry}>Retry missed questions</Button>
          </>
        )}
        {!checked && !allAnswered && <span className="text-xs text-dim">Answer every question to check.</span>}
      </div>
    </div>
  )
}
