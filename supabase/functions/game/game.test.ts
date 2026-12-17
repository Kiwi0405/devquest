// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { WORLDS } from '@/curriculum/worlds'
import { CommitError, handle, type CommitPayload, type Deps, type StateRow } from './handler'

const USER = '11111111-1111-4111-8111-111111111111'

function freshRow(): StateRow {
  return {
    profile: {
      id: USER, nickname: 'Ada', character_id: 'nova', xp: 0, coins: 0, streak_current: 0, streak_best: 0,
      last_active_day: null, time_zone: 'UTC', version: 0, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
    },
    missions: [], bosses: [], achievements: [], skills: [], daily: null, recent_submissions: 0,
  }
}

/** An in-memory stand-in for game_state/game_commit with the same version and ledger rules. */
function fakeDb(row: StateRow | null = freshRow()) {
  const commits: CommitPayload[] = []
  let conflicts = 0
  const db = {
    row, commits,
    failNextCommitsWithConflict(n: number) { conflicts = n },
    async load() { return db.row ? structuredClone(db.row) : null },
    async commit(_user: string, version: number, p: CommitPayload) {
      if (!db.row) throw new CommitError('no_profile')
      if (conflicts > 0) { conflicts--; db.row.profile.version++; throw new CommitError('version_conflict') }
      if (version !== db.row.profile.version) throw new CommitError('version_conflict')
      const xp = p.ledger.filter((e) => e.currency === 'xp').reduce((s, e) => s + e.amount, 0)
      const coins = p.ledger.filter((e) => e.currency === 'coins').reduce((s, e) => s + e.amount, 0)
      if (p.profile.xp !== db.row.profile.xp + xp || p.profile.coins !== db.row.profile.coins + coins) throw new Error('ledger_mismatch')
      commits.push(p)
      Object.assign(db.row.profile, p.profile, { version: version + 1 })
      for (const m of p.missions) {
        const i = db.row.missions.findIndex((x) => x.mission_id === m.mission_id)
        if (i >= 0) db.row.missions[i] = m
        else db.row.missions.push(m)
      }
      db.row.bosses.push(...p.bosses)
      db.row.achievements.push(...p.achievements.map((a) => ({ achievement_id: a.id, unlocked_at: a.at })))
      db.row.skills.push(...p.skills.map((s) => ({ chapter_id: s.id, proven_at: s.at })))
      if (p.daily) db.row.daily = p.daily
      db.row.recent_submissions += p.submissions.filter((s) => s.outcome !== 'imported').length
      return version + 1
    },
  }
  return db
}

let ids = 0
function deps(db: ReturnType<typeof fakeDb>, over: Partial<Deps> = {}): Deps {
  return {
    getUser: async (t) => (t === 'member' ? { id: USER, anonymous: false } : t === 'guest' ? { id: 'g', anonymous: true } : null),
    loadState: () => db.load(),
    commit: (u, v, p) => db.commit(u, v, p),
    env: () => undefined,
    now: () => new Date('2026-12-17T10:00:00Z'),
    newId: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`,
    ...over,
  }
}

const post = (body: unknown, token = 'member') =>
  new Request('https://x.test/functions/v1/game', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
const record = (event: Record<string, unknown>, extra: Record<string, unknown> = {}) => post({ action: 'record', event, timeZone: 'Asia/Kolkata', ...extra })
const mission = (missionId: string, extra: Record<string, unknown> = {}) => ({ type: 'mission-complete', missionId, hintsUsed: 0, solutionViewed: false, ...extra })
const forestMissions = WORLDS[0].chapters.flatMap((c) => c.missions.map((m) => m.id))

describe('game function: access', () => {
  it('answers CORS preflight and refuses other methods', async () => {
    const db = fakeDb()
    expect((await handle(new Request('https://x.test', { method: 'OPTIONS' }), deps(db))).status).toBe(204)
    expect((await handle(new Request('https://x.test', { method: 'GET' }), deps(db))).status).toBe(405)
  })

  it('requires a valid member token; guests are told to create an account', async () => {
    const db = fakeDb()
    expect((await handle(record(mission('forest-roots-1')), deps(db, { getUser: async () => null }))).status).toBe(401)
    const res = await handle(record(mission('forest-roots-1'), {}), deps(db, { getUser: async () => ({ id: 'g', anonymous: true }) }))
    expect(res.status).toBe(403)
    expect((await res.json()).error).toBe('guest')
    expect(db.commits).toHaveLength(0)
  })

  it('validates the request', async () => {
    const db = fakeDb()
    const d = deps(db)
    expect((await handle(new Request('https://x.test', { method: 'POST', headers: { Authorization: 'Bearer member' }, body: '{nope' }), d)).status).toBe(400)
    expect((await handle(post({ action: 'teleport' }), d)).status).toBe(400)
    expect((await handle(record({ type: 'mission-complete' }), d)).status).toBe(400)
    expect((await handle(record(mission('forest-roots-1', { score: 7 })), d)).status).toBe(400)
    expect((await handle(record({ type: 'boss-defeated', worldId: 'atlantis' }), d)).status).toBe(400)
    expect((await handle(record(mission('forest-roots-1'), { timeZone: 'Mars/Olympus' }), d)).status).toBe(400)
    expect((await handle(record(mission('forest-roots-1'), { files: { html: 1 } }), d)).status).toBe(400)
    expect((await handle(record(mission('forest-roots-1'), { files: { html: 'x'.repeat(200_001), css: '' } }), d)).status).toBe(400)
    expect(db.commits).toHaveLength(0)
  })

  it('needs a profile first', async () => {
    const res = await handle(record(mission('forest-roots-1')), deps(fakeDb(null)))
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('no_profile')
  })
})

describe('game function: awarding', () => {
  it('awards XP decided by the curriculum, not the client, with matching ledger rows and the submission', async () => {
    const db = fakeDb()
    const res = await handle(record(mission('forest-roots-1', { xp: 99999, hintsUsed: 2 }), { files: { html: '<!doctype html>', css: '' } }), deps(db))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.version).toBe(1)
    expect(body.rewards).toContainEqual({ kind: 'xp', amount: 50, reason: 'Mission: Signal in the Soil' })
    const p = db.commits[0]
    expect(p.profile.xp).toBe(50)
    expect(p.profile.time_zone).toBe('Asia/Kolkata')
    expect(p.profile.last_active_day).toBe('2026-12-17')
    expect(p.missions).toEqual([expect.objectContaining({ mission_id: 'forest-roots-1', assisted: true, hints_used: 2 })])
    expect(p.ledger.filter((e) => e.currency === 'xp').map((e) => e.amount)).toEqual([50])
    expect(p.submissions).toEqual([expect.objectContaining({ mission_id: 'forest-roots-1', outcome: 'awarded', files: { html: '<!doctype html>', css: '' } })])
    expect(p.activity).toContainEqual({ kind: 'mission', label: 'Completed “Signal in the Soil”' })
    expect(p.daily?.day).toBe('2026-12-17')
  })

  it('enforces mission order and world locks server-side', async () => {
    const db = fakeDb()
    let res = await handle(record(mission('forest-roots-3')), deps(db))
    expect(res.status).toBe(409)
    expect((await res.json()).message).toMatch(/previous mission/)
    res = await handle(record(mission('city-syntax-1')), deps(db))
    expect(res.status).toBe(409)
    expect((await res.json()).message).toMatch(/still locked/)
    res = await handle(record({ type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 }), deps(db))
    expect(res.status).toBe(409)
    expect(db.commits).toHaveLength(0)
  })

  it('repeats are practice: no second award', async () => {
    const db = fakeDb()
    await handle(record(mission('forest-roots-1')), deps(db))
    const res = await handle(record(mission('forest-roots-1')), deps(db))
    const body = await res.json()
    expect(body.rewards).toContainEqual({ kind: 'practice' })
    expect(db.commits[1].ledger.filter((e) => e.currency === 'xp')).toHaveLength(0)
    expect(db.commits[1].submissions[0].outcome).toBe('practice')
    expect(db.row!.profile.xp).toBe(50)
  })

  it('records a submission without code (quiz-only missions) with no files key, not a JSON null', async () => {
    const db = fakeDb()
    await handle(record(mission('forest-roots-1')), deps(db))
    expect(db.commits[0].submissions[0]).not.toHaveProperty('files')
  })

  it('rate-limits bursts of submissions', async () => {
    const db = fakeDb()
    db.row!.recent_submissions = 20
    const res = await handle(record(mission('forest-roots-1')), deps(db))
    expect(res.status).toBe(429)
    expect(db.commits).toHaveLength(0)
  })

  it('retries when another request committed first, then gives up politely', async () => {
    const db = fakeDb()
    db.failNextCommitsWithConflict(2)
    expect((await handle(record(mission('forest-roots-1')), deps(db))).status).toBe(200)
    expect(db.commits).toHaveLength(1)
    const db2 = fakeDb()
    db2.failNextCommitsWithConflict(3)
    const res = await handle(record(mission('forest-roots-1')), deps(db2))
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('busy')
  })

  it('hides unexpected failures behind a 500 with CORS headers', async () => {
    const res = await handle(record(mission('forest-roots-1')), deps(fakeDb(), { loadState: async () => { throw new Error('db down') } }))
    expect(res.status).toBe(500)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*')
  })

  it('defeating the City boss announces both worlds it opens', async () => {
    const db = fakeDb()
    const done = WORLDS.slice(0, 2).flatMap((w) => w.chapters.flatMap((c) => c.missions.map((m) => m.id)))
    db.row!.missions = done.map((id) => ({ mission_id: id, completed_at: '2026-12-01T00:00:00Z', assisted: false, hints_used: 0, solution_viewed: false, copilot_used: false, score: null }))
    db.row!.bosses = [{ world_id: 'forest', defeated_at: '2026-12-01T00:00:00Z' }]
    const res = await handle(record({ type: 'boss-defeated', worldId: 'city', hintsUsed: 1 }), deps(db))
    const unlocks = (await res.json()).rewards.filter((r: { kind: string }) => r.kind === 'unlock').map((r: { worldId: string }) => r.worldId)
    expect(unlocks.sort()).toEqual(['cyber', 'kingdom'])
  })
})

describe('game function: importing a guest save', () => {
  it('replays claims in curriculum order through the same rules, without daily quests', async () => {
    const db = fakeDb()
    const missions = [...forestMissions].reverse().map((missionId) => ({ missionId, hintsUsed: 0, solutionViewed: false }))
    const res = await handle(post({ action: 'import', missions, bosses: ['forest'], timeZone: 'UTC' }), deps(db))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ imported: forestMissions.length + 1, skipped: 0 })
    const expectedXp = WORLDS[0].chapters.flatMap((c) => c.missions).reduce((s, m) => s + m.xp, 0) + WORLDS[0].boss.xp
    expect(db.row!.profile.xp).toBe(expectedXp)
    expect(db.commits[0].submissions.every((s) => s.outcome === 'imported')).toBe(true)
    expect(db.commits[0].ledger.some((e) => e.reason.startsWith('Daily quest'))).toBe(false)
    expect(db.row!.recent_submissions).toBe(0)
  })

  it('skips claims the rules do not allow (here: City without the Forest boss)', async () => {
    const db = fakeDb()
    const res = await handle(post({ action: 'import', missions: [{ missionId: 'forest-roots-1' }, { missionId: 'city-syntax-1' }], bosses: [] }), deps(db))
    expect(await res.json()).toMatchObject({ imported: 1, skipped: 1 })
  })

  it('only into an account without progress, and only well-formed saves', async () => {
    const db = fakeDb()
    await handle(record(mission('forest-roots-1')), deps(db))
    const res = await handle(post({ action: 'import', missions: [{ missionId: 'forest-roots-2' }], bosses: [] }), deps(db))
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('has_progress')
    const fresh = fakeDb()
    expect((await handle(post({ action: 'import', missions: [{ missionId: 'nope' }], bosses: [] }), deps(fresh))).status).toBe(400)
    expect((await handle(post({ action: 'import', missions: [{ missionId: 'forest-roots-1' }, { missionId: 'forest-roots-1' }], bosses: [] }), deps(fresh))).status).toBe(400)
    expect((await handle(post({ action: 'import', missions: 'all', bosses: [] }), deps(fresh))).status).toBe(400)
  })
})
