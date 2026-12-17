// DevQuest `game` function: the only path by which XP, coins, progress, achievements and skills change for an account.
// The browser claims "I passed mission X" (its checks run in the learner's sandboxed browser: user code is never executed
// on the server). This handler re-checks the claim against the game rules (the mission exists, its world is unlocked,
// the previous mission is done, the boss is available), decides every reward with the same pure engine the app uses,
// and writes the result in one transaction (public.game_commit) whose ledger rows must add up to the balance change.
import { WORLDS } from '@/curriculum/worlds'
import type { WorldId } from '@/curriculum/types'
import { applyEvent, GameRuleError, locateMission, type GameEvent, type GameState, type Reward } from '@/game/engine'
import { isTimeZone, type DailyState } from '@/game/dailyQuests'
import { eventError, journalFor, type JournalEntry, type NoticeEntry } from '@/game/rules'
import type { MissionRecord } from '@/data/types'

// ───────────── rows as returned by public.game_state ─────────────
export interface StateRow {
  profile: {
    id: string; nickname: string; character_id: string; xp: number; coins: number
    streak_current: number; streak_best: number; last_active_day: string | null; time_zone: string
    version: number; created_at: string; updated_at: string
  }
  missions: { mission_id: string; completed_at: string; assisted: boolean; hints_used: number; solution_viewed: boolean; copilot_used: boolean; score: number | null }[]
  bosses: { world_id: string; defeated_at: string }[]
  achievements: { achievement_id: string; unlocked_at: string }[]
  skills: { chapter_id: string; proven_at: string }[]
  daily: { day: string; quests: DailyState['quests'] } | null
  recent_submissions: number
}

export interface CommitPayload {
  profile: { xp: number; coins: number; streak_current: number; streak_best: number; last_active_day: string | null; time_zone: string }
  missions: { mission_id: string; completed_at: string; assisted: boolean; hints_used: number; solution_viewed: boolean; copilot_used: boolean; score: number | null }[]
  bosses: { world_id: string; defeated_at: string }[]
  achievements: { id: string; at: string }[]
  skills: { id: string; at: string }[]
  daily: DailyState | null
  ledger: { id: string; currency: 'xp' | 'coins'; amount: number; reason: string; at: string }[]
  activity: JournalEntry[]
  notifications: NoticeEntry[]
  submissions: Submission[]
}

interface Submission {
  mission_id?: string; world_id?: string; files?: Files | null; hints_used: number; solution_viewed: boolean; copilot_used: boolean
  score?: number | null; outcome: 'awarded' | 'practice' | 'imported'
}

type Files = { html: string; css: string; js?: string }

export class CommitError extends Error {
  code: 'version_conflict' | 'no_profile' | 'other'
  constructor(code: CommitError['code'], message = code) {
    super(message)
    this.code = code
  }
}

/** Everything the handler needs from the outside world, injected so it can be tested without Deno or a database. */
export interface Deps {
  /** Resolves a bearer token to the user, or null if the token is not valid. */
  getUser(token: string): Promise<{ id: string; anonymous: boolean } | null>
  loadState(userId: string): Promise<StateRow | null>
  /** Applies the payload if the profile is still at `version`; resolves with the new version. Throws CommitError. */
  commit(userId: string, version: number, payload: CommitPayload): Promise<number>
  env(name: string): string | undefined
  now(): Date
  newId(): string
}

const CORS = {
  'Access-Control-Allow-Origin': '*', // auth is a bearer token (no cookies), so any origin may call; rules are per user
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const MAX_BODY_BYTES = 256_000
const MAX_FILE_CHARS = 200_000
const MAX_ATTEMPTS = 3

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const fail = (status: number, error: string, message: string) => json(status, { error, message })

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const hints = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(3, Math.floor(v))) : 0)

function readFiles(v: unknown): Files | null | 'invalid' {
  if (v === undefined || v === null) return null
  if (!isObj(v) || typeof v.html !== 'string' || typeof v.css !== 'string' || (v.js !== undefined && typeof v.js !== 'string')) return 'invalid'
  const files: Files = { html: v.html, css: v.css, ...(typeof v.js === 'string' ? { js: v.js } : {}) }
  return files.html.length + files.css.length + (files.js?.length ?? 0) > MAX_FILE_CHARS ? 'invalid' : files
}

/** Parses the client's claim into a game event. */
export function readEvent(v: unknown): GameEvent | null {
  if (!isObj(v)) return null
  if (v.type === 'mission-complete' && typeof v.missionId === 'string' && v.missionId.length <= 60) {
    if (v.score !== undefined && (typeof v.score !== 'number' || !(v.score >= 0 && v.score <= 1))) return null
    return {
      type: 'mission-complete', missionId: v.missionId, hintsUsed: hints(v.hintsUsed), solutionViewed: v.solutionViewed === true,
      copilotUsed: v.copilotUsed === true, ...(typeof v.score === 'number' ? { score: v.score } : {}),
    }
  }
  if (v.type === 'boss-defeated' && typeof v.worldId === 'string' && WORLDS.some((w) => w.id === v.worldId)) {
    return { type: 'boss-defeated', worldId: v.worldId as WorldId, hintsUsed: hints(v.hintsUsed) }
  }
  return null
}

export function toGameState(row: StateRow): GameState {
  const missions: Record<string, MissionRecord> = {}
  for (const m of row.missions) {
    missions[m.mission_id] = {
      completedAt: m.completed_at, assisted: m.assisted, hintsUsed: m.hints_used, solutionViewed: m.solution_viewed,
      ...(m.copilot_used ? { copilotUsed: true } : {}), ...(m.score !== null ? { score: m.score } : {}),
    }
  }
  const p = row.profile
  return {
    profile: {
      id: p.id, nickname: p.nickname, characterId: p.character_id, xp: p.xp, coins: p.coins,
      streak: { current: p.streak_current, best: p.streak_best, lastActiveDay: p.last_active_day },
      createdAt: p.created_at, updatedAt: p.updated_at,
    },
    progress: { missions, bossesDefeated: Object.fromEntries(row.bosses.map((b) => [b.world_id, b.defeated_at])) },
    achievements: Object.fromEntries(row.achievements.map((a) => [a.achievement_id, a.unlocked_at])),
    skills: Object.fromEntries(row.skills.map((s) => [s.chapter_id, s.proven_at])),
    daily: row.daily ? { day: row.daily.day, quests: row.daily.quests } : null,
    ledger: [],
  }
}

/** What changed between two engine states, as rows for game_commit. The ledger must start empty in `before`. */
export function diff(before: GameState, after: GameState, timeZone: string): Omit<CommitPayload, 'activity' | 'notifications' | 'submissions'> {
  const missions = Object.entries(after.progress.missions)
    .filter(([id, r]) => !before.progress.missions[id] || before.progress.missions[id].score !== r.score)
    .map(([id, r]) => ({
      mission_id: id, completed_at: r.completedAt, assisted: r.assisted, hints_used: r.hintsUsed ?? 0, solution_viewed: r.solutionViewed === true,
      copilot_used: r.copilotUsed === true, score: r.score ?? null,
    }))
  const added = (a: Record<string, string>, b: Record<string, string>) => Object.entries(b).filter(([k]) => !a[k]).map(([id, at]) => ({ id, at }))
  return {
    profile: {
      xp: after.profile.xp, coins: after.profile.coins, streak_current: after.profile.streak.current, streak_best: after.profile.streak.best,
      last_active_day: after.profile.streak.lastActiveDay, time_zone: timeZone,
    },
    missions,
    bosses: added(before.progress.bossesDefeated, after.progress.bossesDefeated).map(({ id, at }) => ({ world_id: id, defeated_at: at })),
    achievements: added(before.achievements, after.achievements),
    skills: added(before.skills, after.skills),
    daily: after.daily,
    ledger: after.ledger.map((e) => ({ id: e.id, currency: e.currency, amount: e.amount, reason: e.reason, at: e.at })),
  }
}

type Outcome = { status: number; body: Record<string, unknown> }

/** One "I passed this" claim. */
function recordOnce(row: StateRow, event: GameEvent, files: Files | null, timeZone: string, deps: Deps): { payload: CommitPayload; rewards: Reward[] } | Outcome {
  const before = toGameState(row)
  const problem = eventError(event, before.progress)
  if (problem) return { status: 409, body: { error: 'rule', message: problem } }
  let result
  try {
    result = applyEvent(before, event, deps.now(), deps.newId, { timeZone })
  } catch (e) {
    if (e instanceof GameRuleError) return { status: 409, body: { error: 'rule', message: e.message } }
    throw e
  }
  const journal = journalFor(event, result.rewards)
  const practice = result.rewards.some((r) => r.kind === 'practice')
  // no code (quiz-only missions): leave `files` out, so the column is SQL NULL rather than a JSON null its check refuses
  const code = files ? { files } : {}
  const submission: Submission = event.type === 'mission-complete'
    ? { mission_id: event.missionId, ...code, hints_used: event.hintsUsed, solution_viewed: event.solutionViewed, copilot_used: event.copilotUsed === true, score: event.score ?? null, outcome: practice ? 'practice' : 'awarded' }
    : { world_id: event.worldId, ...code, hints_used: event.hintsUsed, solution_viewed: false, copilot_used: false, outcome: practice ? 'practice' : 'awarded' }
  return { payload: { ...diff(before, result.state, timeZone), ...journal, submissions: [submission] }, rewards: result.rewards }
}

interface ImportItem { event: GameEvent; order: number }

/** Replays a guest save from this device through the same rules: XP comes from the curriculum, never from the claim. */
function importOnce(row: StateRow, items: ImportItem[], timeZone: string, deps: Deps): { payload: CommitPayload; imported: number; skipped: number } | Outcome {
  let state = toGameState(row)
  const start = state
  if (row.missions.length > 0 || row.bosses.length > 0 || row.profile.xp > 0) {
    return { status: 409, body: { error: 'has_progress', message: 'This account already has progress, so a guest save can only be imported into a new account.' } }
  }
  const pending = [...items].sort((a, b) => a.order - b.order)
  const submissions: Submission[] = []
  let progressed = true
  while (progressed && pending.length > 0) {
    progressed = false
    for (let i = 0; i < pending.length; i++) {
      const { event } = pending[i]
      if (eventError(event, state.progress)) continue
      state = applyEvent(state, event, deps.now(), deps.newId, { timeZone, dailyQuests: false }).state
      submissions.push(event.type === 'mission-complete'
        ? { mission_id: event.missionId, hints_used: event.hintsUsed, solution_viewed: event.solutionViewed, copilot_used: event.copilotUsed === true, score: event.score ?? null, outcome: 'imported' }
        : { world_id: event.worldId, hints_used: event.hintsUsed, solution_viewed: false, copilot_used: false, outcome: 'imported' })
      pending.splice(i, 1)
      i--
      progressed = true
    }
  }
  const imported = submissions.length
  const activity: JournalEntry[] = imported ? [{ kind: 'mission', label: `Brought ${imported} cleared ${imported === 1 ? 'challenge' : 'challenges'} over from guest play` }] : []
  return { payload: { ...diff(start, state, timeZone), activity, notifications: [], submissions }, imported, skipped: pending.length }
}

function readImport(v: unknown): ImportItem[] | null {
  if (!isObj(v) || !Array.isArray(v.missions) || !Array.isArray(v.bosses)) return null
  const order = new Map<string, number>()
  let n = 0
  for (const w of WORLDS) {
    for (const c of w.chapters) for (const m of c.missions) order.set(m.id, n++)
    order.set(`boss:${w.id}`, n++)
  }
  if (v.missions.length > order.size || v.bosses.length > WORLDS.length) return null
  const items: ImportItem[] = []
  const seen = new Set<string>()
  for (const raw of v.missions) {
    const event = readEvent({ ...(isObj(raw) ? raw : {}), type: 'mission-complete' })
    if (!event || event.type !== 'mission-complete' || !locateMission(event.missionId) || seen.has(event.missionId)) return null
    seen.add(event.missionId)
    items.push({ event, order: order.get(event.missionId)! })
  }
  for (const raw of v.bosses) {
    const event = readEvent({ type: 'boss-defeated', worldId: raw, hintsUsed: 0 })
    if (!event || event.type !== 'boss-defeated' || seen.has(`boss:${event.worldId}`)) return null
    seen.add(`boss:${event.worldId}`)
    items.push({ event, order: order.get(`boss:${event.worldId}`)! })
  }
  return items
}

const int = (v: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  try {
    return await route(req, deps)
  } catch (e) {
    console.error('game: unexpected failure', e)
    return fail(500, 'internal', 'Something went wrong while saving. Your progress is safe; try again.')
  }
}

async function route(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return fail(405, 'method_not_allowed', 'Use POST.')

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const user = token ? await deps.getUser(token).catch(() => null) : null
  if (!user) return fail(401, 'unauthorized', 'Sign in to save progress to your account.')
  if (user.anonymous) return fail(403, 'guest', 'Guest sessions keep progress on this device. Create an account to save it online.')

  const raw = await req.text()
  if (raw.length > MAX_BODY_BYTES) return fail(413, 'too_large', 'This request is too large.')
  let body: unknown
  try { body = JSON.parse(raw) } catch { return fail(400, 'bad_request', 'The request must be JSON.') }
  if (!isObj(body)) return fail(400, 'bad_request', 'The request must be a JSON object.')

  const timeZone = isTimeZone(body.timeZone) ? body.timeZone : null
  if (body.timeZone !== undefined && !timeZone) return fail(400, 'bad_request', 'Unknown time zone.')

  let run: (row: StateRow, tz: string) => { payload: CommitPayload; result: Record<string, unknown> } | Outcome
  if (body.action === 'record') {
    const event = readEvent(body.event)
    if (!event) return fail(400, 'bad_request', 'That completion report is not valid.')
    const files = readFiles(body.files)
    if (files === 'invalid') return fail(400, 'bad_request', 'The submitted code is not valid or is too large.')
    run = (row, tz) => {
      const r = recordOnce(row, event, files, tz, deps)
      return 'payload' in r ? { payload: r.payload, result: { rewards: r.rewards } } : r
    }
  } else if (body.action === 'import') {
    const items = readImport(body)
    if (!items) return fail(400, 'bad_request', 'That guest save is not valid.')
    run = (row, tz) => {
      const r = importOnce(row, items, tz, deps)
      return 'payload' in r ? { payload: r.payload, result: { imported: r.imported, skipped: r.skipped } } : r
    }
  } else {
    return fail(400, 'bad_request', 'Unknown action.')
  }

  const minuteLimit = int(deps.env('GAME_MINUTE_LIMIT'), 20, 1, 600)
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const row = await deps.loadState(user.id)
    if (!row) return fail(409, 'no_profile', 'Create your character first.')
    if (body.action === 'record' && row.recent_submissions >= minuteLimit) {
      return fail(429, 'rate_limited', 'That was a lot of submissions in a minute. Take a breath and try again shortly.')
    }
    const tz = timeZone ?? (isTimeZone(row.profile.time_zone) ? row.profile.time_zone : 'UTC')
    const out = run(row, tz)
    if (!('payload' in out)) return json(out.status, out.body)
    try {
      const version = await deps.commit(user.id, row.profile.version, out.payload)
      return json(200, { ...out.result, version })
    } catch (e) {
      if (e instanceof CommitError && e.code === 'version_conflict' && attempt < MAX_ATTEMPTS) continue
      if (e instanceof CommitError && e.code === 'no_profile') return fail(409, 'no_profile', 'Create your character first.')
      if (e instanceof CommitError && e.code === 'version_conflict') return fail(409, 'busy', 'Your progress changed in another tab. Try again.')
      throw e
    }
  }
  return fail(500, 'internal', 'Something went wrong.')
}
