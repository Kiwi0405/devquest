import { Braces, Bug, Code2, FileCode2, Flame, Layers, Lock, Palette, ShieldCheck, Skull, Webhook, type LucideIcon } from 'lucide-react'
import type { Achievement, BadgeIcon, BadgeTone } from '@/game/achievements'
import { cn } from '@/lib/cn'

const ICONS: Record<BadgeIcon, LucideIcon> = {
  code: Code2, html: FileCode2, css: Palette, js: Braces, bug: Bug, api: Webhook, shield: ShieldCheck, skull: Skull, stack: Layers, flame: Flame,
}
const TONES: Record<BadgeTone, string> = {
  cyan: '#00e5ff', purple: '#985eff', green: '#a3ff66', orange: '#ffaa48', red: '#ff4b64', pink: '#ff4fd8',
}
const HEX = 'M32,2 L58,17 L58,47 L32,62 L6,47 L6,17 Z'

export function AchievementBadge({ achievement, unlocked, size = 'md' }: { achievement: Achievement; unlocked: boolean; size?: 'sm' | 'md' }) {
  const Icon = ICONS[achievement.icon]
  const color = TONES[achievement.tone]
  const px = size === 'sm' ? 48 : 64
  return (
    <div className="flex flex-col items-center text-center">
      <div className={cn('relative', !unlocked && 'opacity-60 grayscale')} style={{ width: px, height: px }}>
        <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={HEX} fill={color} fillOpacity="0.12" stroke={color} strokeWidth="2" style={unlocked ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined} />
          <path d="M32,9 L52,20.5 L52,43.5 L32,55 L12,43.5 L12,20.5 Z" fill="none" stroke={color} strokeOpacity="0.35" />
        </svg>
        <Icon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" size={size === 'sm' ? 18 : 24} color={color} />
        {!unlocked && (
          <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border border-line-strong bg-void text-dim">
            <Lock size={11} />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-[11px] font-semibold uppercase leading-tight tracking-wide text-ink">{achievement.name}</p>
      <p className="mt-0.5 font-mono text-[10px] text-dim">{unlocked ? 'Unlocked' : `${achievement.coins} coins`}</p>
      <span className="sr-only">{unlocked ? 'Unlocked.' : 'Locked.'} {achievement.description}</span>
    </div>
  )
}
