import type { WorldId } from '@/curriculum/types'
import { WORLDS, allMissions } from '@/curriculum/worlds'
import type { PlayerProfile, PlayerProgress } from '@/data/types'
import { ACHIEVEMENTS } from './achievements'
import { QUEST_BY_ID, dailyFor, dayKey, dayKeyIn, previousDay, type DailyState, type QuestId } from './dailyQuests'
import { levelForXp, rankForLevel } from './levels'
import { chapterDone, unlockingWorld } from './progress'

/**
 * The game engine: a pure function from (state, event, time) to (new state, rewards).
 * No React, no storage. LocalRepository calls it today; in Phase 7 the same rules run
 * server-side after the submission is verified, so the client can never award itself XP.
 */

export type GameEvent =
  | { type: 'mission-complete'; missionId: string; hintsUsed: number; solutionViewed: boolean; copilotUsed?: boolean; score?: number }
  | { type: 'boss-defeated'; worldId: WorldId; hintsUsed: number }

export interface LedgerEntry {
  id: string
  at: string
  currency: 'xp' | 'coins'
  amount: number
  reason: string
}

export interface GameState {
  profile: PlayerProfile
  progress: PlayerProgress
  /** achievement id → unlocked at */
  achievements: Record<string, string>
  /** chapter id → skill proven at */
  skills: Record<string, string>
  daily: DailyState | null
  ledger: LedgerEntry[]
}

export type Reward =
  | { kind: 'xp'; amount: number; reason: string }
  | { kind: 'coins'; amount: number; reason: string }
  | { kind: 'practice' }
  | { kind: 'level'; level: number }
  | { kind: 'rank'; name: string }
  | { kind: 'achievement'; id: string; name: string }
  | { kind: 'skill'; chapterId: string; name: string }
  | { kind: 'quest'; id: QuestId; title: string }
  | { kind: 'streak'; days: number }
  | { kind: 'unlock'; worldId: WorldId; name: string }

export interface EngineResult {
  state: GameState
  rewards: Reward[]
}

export const PRACTICAL_KINDS = new Set(['challenge', 'debug', 'project'])
export const MAX_LEDGER = 500

export class GameRuleError extends Error {}

export function locateMission(missionId: string) {
  for (const world of WORLDS) {
    for (const chapter of world.chapters) {
      const mission = chapter.missions.find((m) => m.id === missionId)
      if (mission) return { world, chapter, mission }
    }
  }
  return null
}

function missionKind(id: string) {
  return locateMission(id)?.mission.kind
}

/** Which achievements the state satisfies. Rules read only verified progress. */
export function satisfiedAchievements(s: Pick<GameState, 'progress' | 'profile'>): Set<string> {
  const done = (chapterId: string) => {
    const ch = WORLDS.flatMap((w) => w.chapters).find((c) => c.id === chapterId)
    return ch ? chapterDone(ch, s.progress) : false
  }
  const completed = Object.entries(s.progress.missions)
  const out = new Set<string>()
  if (completed.some(([id]) => { const k = missionKind(id); return k !== undefined && k !== 'quiz' })) out.add('first-line')
  if (done('forest-semantic')) out.add('html-explorer')
  if (done('forest-flex') && done('forest-grid')) out.add('css-architect')
  if (s.profile.streak.best >= 7) out.add('streak-7')
  if (done('city-functions')) out.add('js-apprentice')
  if (completed.filter(([id, r]) => missionKind(id) === 'debug' && !r.solutionViewed).length >= 10) out.add('bug-hunter')
  if (done('underground-rest')) out.add('api-explorer')
  if (done('cyber-injection')) out.add('security-guardian')
  if (Object.keys(s.progress.bossesDefeated).length >= 1) out.add('boss-slayer')
  if (WORLDS.every((w) => s.progress.bossesDefeated[w.id])) out.add('full-stack')
  return out
}

/** Chapters whose practical missions (challenge/debug/project) are all passed. */
export function provenSkills(progress: PlayerProgress): string[] {
  return WORLDS.flatMap((w) => w.chapters)
    .filter((c) => {
      const practical = c.missions.filter((m) => PRACTICAL_KINDS.has(m.kind))
      return practical.length > 0 && practical.every((m) => progress.missions[m.id])
    })
    .map((c) => c.id)
}

export interface EngineOptions {
  /** IANA time zone for the learner's calendar day (streaks, daily quests). Defaults to the runtime's own zone. */
  timeZone?: string
  /** Set false to leave daily quests untouched (used when importing a guest save). */
  dailyQuests?: boolean
}

export function applyEvent(prev: GameState, event: GameEvent, now: Date, newId: () => string, options: EngineOptions = {}): EngineResult {
  const at = now.toISOString()
  const today = options.timeZone ? dayKeyIn(now, options.timeZone) : dayKey(now)
  const rewards: Reward[] = []
  const state: GameState = {
    profile: { ...prev.profile, streak: { ...prev.profile.streak }, updatedAt: at },
    progress: { missions: { ...prev.progress.missions }, bossesDefeated: { ...prev.progress.bossesDefeated } },
    achievements: { ...prev.achievements },
    skills: { ...prev.skills },
    daily: structuredClone(dailyFor(prev.daily, today)),
    ledger: [...prev.ledger],
  }
  const startLevel = levelForXp(state.profile.xp)

  const credit = (currency: 'xp' | 'coins', amount: number, reason: string) => {
    if (amount <= 0) return
    if (currency === 'xp') state.profile.xp += amount
    else state.profile.coins += amount
    state.ledger.unshift({ id: newId(), at, currency, amount, reason })
    rewards.push({ kind: currency, amount, reason })
  }

  // ── the event itself ──
  let xpGained = 0
  const questTicks: Partial<Record<QuestId, number>> = {}
  const tick = (id: QuestId, n = 1) => { questTicks[id] = (questTicks[id] ?? 0) + n }

  if (event.type === 'mission-complete') {
    const loc = locateMission(event.missionId)
    if (!loc) throw new GameRuleError('Unknown mission.')
    const hintsUsed = Math.max(0, Math.min(3, Math.floor(event.hintsUsed)))
    const copilotUsed = event.copilotUsed === true
    // help is tracked, never penalised: assisted clears earn the same XP
    const assisted = hintsUsed > 0 || event.solutionViewed || copilotUsed
    const existing = state.progress.missions[event.missionId]
    if (existing) {
      rewards.push({ kind: 'practice' })
      if (event.score !== undefined && (existing.score ?? 0) < event.score) state.progress.missions[event.missionId] = { ...existing, score: event.score }
    } else {
      state.progress.missions[event.missionId] = {
        completedAt: at, assisted, hintsUsed, solutionViewed: event.solutionViewed,
        ...(copilotUsed ? { copilotUsed } : {}),
        ...(event.score !== undefined ? { score: event.score } : {}),
      }
      xpGained = loc.mission.xp
      credit('xp', xpGained, `Mission: ${loc.mission.title}`)
    }
    tick('complete-1'); tick('complete-3')
    if (loc.mission.kind === 'quiz') tick('quiz')
    if (loc.mission.kind === 'debug') tick('debug')
    if (PRACTICAL_KINDS.has(loc.mission.kind)) tick('practical')
    if (!assisted) tick('independent')
  } else {
    const index = WORLDS.findIndex((w) => w.id === event.worldId)
    if (index < 0) throw new GameRuleError('Unknown world.')
    const world = WORLDS[index]
    if (!state.progress.bossesDefeated[world.id]) {
      state.progress.bossesDefeated[world.id] = at
      xpGained = world.boss.xp
      credit('xp', xpGained, `Boss defeated: ${world.boss.name}`)
      for (const next of WORLDS) {
        if (unlockingWorld(WORLDS, next)?.id === world.id) rewards.push({ kind: 'unlock', worldId: next.id, name: next.name })
      }
    } else {
      rewards.push({ kind: 'practice' })
    }
    tick('practical')
  }
  if (xpGained) tick('xp-100', xpGained)

  // ── streak: one per calendar day of learning ──
  const streak = state.profile.streak
  if (streak.lastActiveDay !== today) {
    streak.current = streak.lastActiveDay === previousDay(today) ? streak.current + 1 : 1
    streak.best = Math.max(streak.best, streak.current)
    streak.lastActiveDay = today
    rewards.push({ kind: 'streak', days: streak.current })
  }

  // ── daily quests ──
  for (const q of options.dailyQuests === false ? [] : state.daily!.quests) {
    const n = questTicks[q.id]
    if (!n || q.done) continue
    const def = QUEST_BY_ID.get(q.id)!
    q.progress = Math.min(def.target, q.progress + n)
    if (q.progress >= def.target) {
      q.done = true
      rewards.push({ kind: 'quest', id: q.id, title: def.title })
      credit('coins', def.coins, `Daily quest: ${def.title}`)
    }
  }

  // ── skills proven by practical work ──
  for (const chapterId of provenSkills(state.progress)) {
    if (state.skills[chapterId]) continue
    state.skills[chapterId] = at
    const ch = WORLDS.flatMap((w) => w.chapters).find((c) => c.id === chapterId)!
    rewards.push({ kind: 'skill', chapterId, name: ch.title })
  }

  // ── achievements ──
  for (const id of satisfiedAchievements(state)) {
    if (state.achievements[id]) continue
    const a = ACHIEVEMENTS.find((x) => x.id === id)!
    state.achievements[id] = at
    rewards.push({ kind: 'achievement', id, name: a.name })
    credit('coins', a.coins, `Achievement: ${a.name}`)
  }

  // ── level and rank ──
  const endLevel = levelForXp(state.profile.xp)
  if (endLevel > startLevel) {
    rewards.push({ kind: 'level', level: endLevel })
    const before = rankForLevel(startLevel)
    const after = rankForLevel(endLevel)
    if (after.title !== before.title) rewards.push({ kind: 'rank', name: after.title })
  }

  state.ledger.length = Math.min(state.ledger.length, MAX_LEDGER)
  return { state, rewards }
}

/** Every mission in order across all worlds (helper for tests and tools). */
export const ALL_MISSIONS = WORLDS.flatMap((w) => allMissions(w))
