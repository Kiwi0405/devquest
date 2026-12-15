import { cn } from '@/lib/cn'

interface Props {
  value: number // 0..1
  label: string
  tone?: 'cyan' | 'purple' | 'green' | 'orange' | 'pink'
  size?: 'xs' | 'sm' | 'md'
  className?: string
}

const tones = {
  cyan: 'from-neon-blue to-neon-cyan shadow-[0_0_12px_rgb(0_229_255/0.6)]',
  purple: 'from-neon-blue to-neon-purple shadow-[0_0_12px_rgb(152_94_255/0.6)]',
  green: 'from-[#5bd94a] to-neon-green shadow-[0_0_12px_rgb(163_255_102/0.5)]',
  orange: 'from-neon-red to-neon-orange shadow-[0_0_12px_rgb(255_170_72/0.5)]',
  pink: 'from-neon-purple to-neon-pink shadow-[0_0_12px_rgb(255_79_216/0.5)]',
}
const heights = { xs: 'h-1', sm: 'h-1.5', md: 'h-2.5' }

export function ProgressBar({ value, label, tone = 'cyan', size = 'sm', className }: Props) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn('w-full overflow-hidden rounded-full bg-white/8', heights[size], className)}
    >
      <div className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out', tones[tone])} style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%` }} />
    </div>
  )
}
