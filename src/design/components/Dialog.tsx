import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface Props {
  open: boolean
  onClose(): void
  title: string
  description?: string
  children: ReactNode
  className?: string
}

/** Accessible modal on top of the native <dialog>: focus trap, Esc and backdrop close come for free. */
export function Dialog({ open, onClose, title, description, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal?.()
    if (!open && el.open) el.close?.()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      aria-labelledby="dq-dialog-title"
      className={cn(
        'panel-raised m-auto max-h-[90dvh] w-[min(960px,calc(100vw-24px))] overflow-hidden p-0 text-ink backdrop:bg-void/80 backdrop:backdrop-blur-sm',
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 id="dq-dialog-title" className="text-lg font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-dim">{description}</p>}
            </div>
            <button onClick={onClose} className="rounded-lg p-2 text-dim hover:bg-white/5 hover:text-ink" aria-label="Close dialog">
              <X size={18} />
            </button>
          </header>
          <div className="overflow-y-auto p-5">{children}</div>
        </div>
      )}
    </dialog>
  )
}
