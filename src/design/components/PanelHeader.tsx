import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Uppercase panel heading with an optional "View all" link, as in the dashboard reference. */
export function PanelHeader({ title, to, linkLabel = 'View all', extra }: { title: string; to?: string; linkLabel?: string; extra?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="panel-title">{title}</h2>
      <div className="flex items-center gap-3">
        {extra}
        {to && (
          <Link to={to} className="font-display text-xs font-semibold uppercase tracking-wider text-[#c3a2ff] hover:text-ink">
            {linkLabel}
          </Link>
        )}
      </div>
    </div>
  )
}
