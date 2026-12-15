import { Monitor, Smartphone } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { Files } from '@/curriculum/content'
import { buildDocument } from '@/features/evaluator/document'
import { cn } from '@/lib/cn'

/**
 * Live preview in a fully sandboxed iframe (`sandbox=""`: opaque origin, no scripts, forms,
 * popups or navigation) with a CSP that blocks all network access.
 */
export function LivePreview({ files, className }: { files: Files; className?: string }) {
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const deferred = useDeferredValue(files)
  const [doc, setDoc] = useState(() => buildDocument(files))
  const next = useMemo(() => buildDocument(deferred), [deferred])
  useEffect(() => {
    const t = window.setTimeout(() => setDoc(next), 250)
    return () => window.clearTimeout(t)
  }, [next])

  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface', className)}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-dim">Preview</span>
        <div role="group" aria-label="Preview width" className="flex gap-1">
          {([['desktop', Monitor, 'Desktop width'], ['phone', Smartphone, 'Phone width (375px)']] as const).map(([d, Icon, label]) => (
            <button key={d} onClick={() => setDevice(d)} aria-pressed={device === d} aria-label={label} title={label}
              className={cn('rounded-md p-1.5 transition-colors', device === d ? 'bg-neon-purple/20 text-ink' : 'text-dim hover:text-ink')}>
              <Icon size={15} />
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto bg-[#0a0e18] p-2">
        <iframe
          title="Live preview of your page"
          sandbox=""
          srcDoc={doc}
          className={cn('h-full min-h-[280px] rounded-md border-0 bg-white transition-[width] duration-300', device === 'phone' ? 'w-[375px] max-w-full' : 'w-full')}
        />
      </div>
    </div>
  )
}
