/** Daily quests: three per day, chosen deterministically from the date so every device agrees. */
export type QuestId = 'complete-1' | 'complete-3' | 'quiz' | 'debug' | 'independent' | 'xp-100' | 'practical'

export interface QuestDef {
  id: QuestId
  title: string
  description: string
  target: number
  coins: number
}

export const QUESTS: readonly QuestDef[] = [
  { id: 'complete-1', title: 'Warm-up', description: 'Complete any mission.', target: 1, coins: 10 },
  { id: 'complete-3', title: 'Trailblazer', description: 'Complete 3 missions.', target: 3, coins: 25 },
  { id: 'quiz', title: 'Sharp Mind', description: 'Pass a quiz mission.', target: 1, coins: 15 },
  { id: 'debug', title: 'Bug Sweep', description: 'Solve a debugging mission.', target: 1, coins: 20 },
  { id: 'independent', title: 'Solo Run', description: 'Complete a mission without hints.', target: 1, coins: 20 },
  { id: 'xp-100', title: 'Power Surge', description: 'Earn 100 XP from new missions.', target: 100, coins: 20 },
  { id: 'practical', title: 'Builder', description: 'Pass a coding challenge or project.', target: 1, coins: 20 },
]

export const QUEST_BY_ID: ReadonlyMap<QuestId, QuestDef> = new Map(QUESTS.map((q) => [q.id, q]))

export interface QuestProgress {
  id: QuestId
  progress: number
  done: boolean
}

export interface DailyState {
  day: string
  quests: QuestProgress[]
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** The calendar day (YYYY-MM-DD) in an IANA time zone. Throws RangeError for an unknown zone. */
export function dayKeyIn(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** True if the runtime knows this IANA time zone. */
export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || tz.length < 1 || tz.length > 64) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d - 1))
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function questsForDay(day: string): QuestId[] {
  const pool = [...QUESTS.map((q) => q.id)]
  const picked: QuestId[] = []
  let seed = hash(day)
  while (picked.length < 3) {
    const i = seed % pool.length
    picked.push(pool.splice(i, 1)[0])
    seed = hash(`${day}:${seed}`)
  }
  return picked
}

/** Today's quest board: the stored one if it is today's, otherwise a fresh board. */
export function dailyFor(stored: DailyState | null | undefined, day: string): DailyState {
  if (stored && stored.day === day) return stored
  return { day, quests: questsForDay(day).map((id) => ({ id, progress: 0, done: false })) }
}
