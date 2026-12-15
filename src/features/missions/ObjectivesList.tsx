import { Check, Circle, X } from 'lucide-react'
import type { Check as CheckDef } from '@/curriculum/content'
import type { CheckResult } from '@/features/evaluator/checks'
import { cn } from '@/lib/cn'

export function ObjectivesList({ checks, results }: { checks: CheckDef[]; results: CheckResult[] | null }) {
  const byId = new Map(results?.map((r) => [r.id, r]))
  return (
    <ul className="space-y-1.5">
      {checks.map((c) => {
        const r = byId.get(c.id)
        return (
          <li key={c.id} className={cn('flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm', r && !r.passed && 'bg-neon-red/5')}>
            {!r ? <Circle size={16} className="mt-0.5 shrink-0 text-faint" aria-label="Not checked yet" />
              : r.passed ? <Check size={16} className="mt-0.5 shrink-0 text-neon-green" aria-label="Passed" />
              : <X size={16} className="mt-0.5 shrink-0 text-[#ff8a9a]" aria-label="Not yet" />}
            <span className="min-w-0">
              <span className={cn(r?.passed ? 'text-ink' : 'text-ink/90')}>{c.label}{c.viewport ? <span className="ml-1 font-mono text-[11px] text-dim">@{c.viewport}px</span> : null}</span>
              {r && !r.passed && r.detail && <span className="block break-words text-xs text-dim">{r.detail}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
