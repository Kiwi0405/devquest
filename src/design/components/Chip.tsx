import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

const tones = {
  cyan: 'text-neon-cyan border-neon-cyan/30 bg-neon-cyan/10',
  purple: 'text-[#c3a2ff] border-neon-purple/35 bg-neon-purple/10',
  green: 'text-neon-green border-neon-green/30 bg-neon-green/10',
  orange: 'text-neon-orange border-neon-orange/30 bg-neon-orange/10',
  red: 'text-[#ff8a9a] border-neon-red/35 bg-neon-red/10',
  neutral: 'text-dim border-line-strong bg-white/5',
}

export function Chip({ tone = 'neutral', icon, children, className }: { tone?: keyof typeof tones; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}
