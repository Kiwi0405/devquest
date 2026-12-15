import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface PanelProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article' | 'aside'
  raised?: boolean
  glow?: 'cyan' | 'purple'
  children: ReactNode
}

export function Panel({ as: Tag = 'section', raised, glow, className, children, ...rest }: PanelProps) {
  return (
    <Tag
      className={cn(
        raised ? 'panel-raised' : 'panel',
        glow === 'cyan' && 'shadow-glow-cyan',
        glow === 'purple' && 'shadow-glow-purple',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
      </div>
      {action}
    </div>
  )
}
