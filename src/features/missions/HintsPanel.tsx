import { Eye, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import type { Files } from '@/curriculum/content'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { CodeBlock } from './Markdown'

/**
 * Progressive help: concept → technique → partial code, then (missions only) the full solution
 * behind a confirmation. Using help marks the clear as "assisted": tracked, never penalised.
 */
export function HintsPanel({ hints, used, onReveal, solution, solutionViewed, onViewSolution }: {
  hints: readonly string[]
  used: number
  onReveal(): void
  solution?: Files
  solutionViewed?: boolean
  onViewSolution?(): void
}) {
  const [confirm, setConfirm] = useState(false)
  const [show, setShow] = useState(false)
  const labels = ['Nudge', 'Technique', 'Almost there']
  return (
    <div>
      <ol className="space-y-2" aria-live="polite">
        {hints.slice(0, used).map((h, i) => (
          <li key={i} className="rounded-lg border border-neon-orange/30 bg-neon-orange/5 p-3 text-sm">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-neon-orange">Hint {i + 1} · {labels[i]}</span>
            <span className="break-words text-ink/90">{h}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {used < hints.length && (
          <Button size="sm" variant="secondary" icon={<Lightbulb size={15} className="text-neon-orange" />} onClick={onReveal}>
            {used === 0 ? 'Get a hint' : 'Next hint'} ({used}/{hints.length})
          </Button>
        )}
        {solution && onViewSolution && used >= hints.length && (
          <Button size="sm" variant="ghost" icon={<Eye size={15} />} onClick={() => (solutionViewed ? setShow(true) : setConfirm(true))}>
            {solutionViewed ? 'Show solution again' : 'View full solution'}
          </Button>
        )}
      </div>
      {used === 0 && <p className="mt-2 text-xs text-dim">Hints are free. A clear with hints is marked "assisted" so you can see what you solved alone; XP is the same.</p>}

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="View the full solution?" className="w-[min(480px,calc(100vw-24px))]">
        <p className="text-sm text-dim">You will learn most by trying to finish it yourself. If you are truly stuck, read the solution, understand it, then type your own version in the editor. It is not pasted in for you.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Keep trying</Button>
          <Button onClick={() => { setConfirm(false); onViewSolution?.(); setShow(true) }}>Show solution</Button>
        </div>
      </Dialog>
      {solution && (
        <Dialog open={show} onClose={() => setShow(false)} title="Reference solution" description="Read it, close it, then write it your way.">
          <div className="space-y-3">
            <CodeBlock language="html" code={solution.html} />
            {solution.css && <CodeBlock language="css" code={solution.css} />}
          </div>
        </Dialog>
      )}
    </div>
  )
}
