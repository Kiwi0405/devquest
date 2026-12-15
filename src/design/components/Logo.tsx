import { useId } from 'react'
import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: a duplicate id inside a display:none subtree breaks the gradient.
  const gid = `dq-logo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg viewBox="0 0 40 40" className={cn('h-9 w-9', className)} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00e5ff" />
          <stop offset="1" stopColor="#985eff" />
        </linearGradient>
      </defs>
      <path d="M20 2 L36 11 L36 29 L20 38 L4 29 L4 11 Z" fill="#0c1020" stroke={`url(#${gid})`} strokeWidth="2" />
      <path d="M15 14 L10 20 L15 26 M25 14 L30 20 L25 26" fill="none" stroke={`url(#${gid})`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 13 L18 27" stroke="#a3ff66" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-lg font-bold tracking-[0.18em] text-ink">DEVQUEST</span>
          <span className="block font-mono text-[9px] uppercase tracking-[0.22em] text-faint">Enter the Code</span>
        </span>
      )}
    </span>
  )
}
