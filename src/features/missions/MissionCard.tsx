import { Bug, Check, FileQuestion, GraduationCap, Hammer, Lock, Swords } from 'lucide-react'
import type { MissionKind, MissionOutline } from '@/curriculum/types'
import type { MissionState } from '@/game/progress'
import { cn } from '@/lib/cn'

export const KIND_META: Record<MissionKind, { label: string; icon: typeof Swords; color: string }> = {
  lesson: { label: 'Lesson', icon: GraduationCap, color: '#00e5ff' },
  challenge: { label: 'Challenge', icon: Swords, color: '#985eff' },
  quiz: { label: 'Quiz', icon: FileQuestion, color: '#ffaa48' },
  debug: { label: 'Debug', icon: Bug, color: '#a3ff66' },
  project: { label: 'Project', icon: Hammer, color: '#ff4fd8' },
}

export function MissionCard({ mission, state, index, onOpen }: { mission: MissionOutline; state: MissionState; index: number; onOpen(): void }) {
  const meta = KIND_META[mission.kind]
  return (
    <button
      onClick={onOpen}
      aria-label={`Mission ${index}: ${mission.title}. ${meta.label}, ${mission.difficulty}, ${mission.xp} XP. ${state}. Open briefing.`}
      className={cn(
        'group relative flex w-full flex-col rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5',
        state === 'available' ? 'border-neon-purple/60 bg-neon-purple/10 shadow-glow-purple' : state === 'completed' ? 'border-neon-green/40 bg-neon-green/5' : 'border-line bg-void/30 hover:border-line-strong',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider" style={{ color: meta.color }}>
          <meta.icon size={13} /> {meta.label}
        </span>
        <span className="font-mono text-[10px] text-dim">{mission.xp} XP</span>
      </div>
      <p className="mt-2 font-display text-[15px] font-semibold text-ink">{mission.title}</p>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-dim">{mission.story}</p>
      <div className="mt-3 flex items-center justify-between text-[11px]">
        <span className="capitalize text-faint">{mission.difficulty}</span>
        <span className={cn('flex items-center gap-1 font-medium', state === 'completed' ? 'text-neon-green' : state === 'available' ? 'text-[#d9c6ff]' : 'text-dim')}>
          {state === 'completed' ? <><Check size={12} /> Cleared</> : state === 'available' ? 'Ready' : <><Lock size={11} /> Locked</>}
        </span>
      </div>
    </button>
  )
}
