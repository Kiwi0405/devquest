import { useId } from 'react'
import { cn } from '@/lib/cn'

/** Circular progress meter with a purple→cyan gradient, as in the dashboard reference. */
export function ProgressRing({ value, size = 120, stroke = 9, label, className, children }: {
  value: number; size?: number; stroke?: number; label: string; className?: string; children?: React.ReactNode
}) {
  const gid = `ring-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className={cn('relative inline-grid place-items-center', className)} style={{ width: size, height: size }}
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#985eff" />
            <stop offset="1" stopColor="#00e5ff" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${gid})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="transition-[stroke-dashoffset] duration-700"
          style={{ filter: pct > 0 ? 'drop-shadow(0 0 6px rgb(152 94 255 / 0.7))' : undefined }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children ?? <span className="font-display text-2xl font-bold">{pct}%</span>}</div>
    </div>
  )
}
