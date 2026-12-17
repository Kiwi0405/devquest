// Backend end-to-end checks (Phase 7 anti-cheat + Phase 9 verification): sign-up, the column grants, the `game`
// Edge Function's rules, ledger invariants, rate limits, guest refusal, import and per-user isolation.
//
// Run ONLY against a disposable local stack (it signs up test users and needs email auto-confirm):
//   E2E_SUPABASE_URL=http://127.0.0.1:54321 E2E_SUPABASE_ANON_KEY=... node tests/backend/game-api.mjs
// See docs/VERIFICATION.md for the local stack. It refuses hosted projects so it can never touch real accounts.
import { createClient } from '@supabase/supabase-js'

const URL = process.env.E2E_SUPABASE_URL, ANON = process.env.E2E_SUPABASE_ANON_KEY
if (!URL || !ANON) { console.error('Set E2E_SUPABASE_URL and E2E_SUPABASE_ANON_KEY (local stack only).'); process.exit(2) }
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(URL)) { console.error('Refusing to run against a non-local project:', URL); process.exit(2) }
const ok = (c, label) => { if (!c) { console.error('FAIL:', label); process.exitCode = 1 } else console.log('ok  ', label) }
const client = () => createClient(URL, ANON, { auth: { persistSession: false } })

const email = `ada${Date.now()}@example.test`
const sb = client()
const { data: su, error: suErr } = await sb.auth.signUp({ email, password: 'correct-horse-42' })
ok(!suErr && su.session, 'sign up returns a session (autoconfirm in local stack)')
const uid = su.user.id

let r = await sb.functions.invoke('game', { body: { action: 'record', event: { type: 'mission-complete', missionId: 'forest-roots-1', hintsUsed: 0, solutionViewed: false } } })
ok(r.error && (await r.error.context.json()).error === 'no_profile', 'game refuses before a profile exists')

r = await sb.from('profiles').insert({ nickname: 'Ada Byte', character_id: 'nova' }).select().single()
ok(!r.error && r.data.xp === 0, 'profile created through the API with 0 XP')

r = await sb.from('profiles').update({ xp: 5000 }).eq('id', uid)
ok(r.error, 'cannot set XP through the API: ' + r.error?.message)
r = await sb.from('xp_transactions').insert({ id: crypto.randomUUID(), user_id: uid, amount: 999, reason: 'gift' })
ok(r.error, 'cannot write the XP ledger through the API')
r = await sb.from('mission_progress').insert({ user_id: uid, mission_id: 'forest-roots-1', assisted: false })
ok(r.error, 'cannot write progress through the API')
r = await sb.rpc('game_commit', { p_user: uid, p_version: 0, p: {} })
ok(r.error, 'cannot call game_commit through the API')

const rec = (missionId, extra = {}) => sb.functions.invoke('game', { body: { action: 'record', timeZone: 'Asia/Kolkata', event: { type: 'mission-complete', missionId, hintsUsed: 0, solutionViewed: false, ...extra }, files: { html: '<!doctype html><title>x</title>', css: '' } } })
r = await rec('forest-roots-1')
ok(!r.error && r.data.rewards.some((x) => x.kind === 'xp' && x.amount === 50), 'mission 1 awards 50 XP via the function')
r = await rec('forest-roots-3')
ok(r.error && r.response.status === 409, 'skipping ahead is refused (409)')
r = await rec('forest-roots-2', { hintsUsed: 3 })
ok(!r.error, 'mission 2 recorded with hints')
r = await rec('forest-roots-3', { score: 0.8 })
ok(!r.error, 'quiz recorded with a score')
r = await rec('forest-roots-3', { score: 1 })
ok(!r.error && r.data.rewards.some((x) => x.kind === 'practice'), 'replay is practice')

const p = (await sb.from('profiles').select('xp, coins, streak_current, time_zone, version').single()).data
const ledger = (await sb.from('xp_transactions').select('amount')).data
const coins = (await sb.from('coin_transactions').select('amount')).data
ok(p.xp === 50 + 75 + 40 && p.xp === ledger.reduce((s, e) => s + e.amount, 0), `XP ${p.xp} equals the XP ledger sum`)
ok(p.coins === coins.reduce((s, e) => s + e.amount, 0), `coins ${p.coins} equal the coin ledger sum`)
ok(p.time_zone === 'Asia/Kolkata' && p.streak_current === 1, 'time zone and streak stored')
const m3 = (await sb.from('mission_progress').select('score').eq('mission_id', 'forest-roots-3').single()).data
ok(m3.score === 1, 'best quiz score kept')
const subs = (await sb.from('challenge_submissions').select('outcome, files')).data
ok(subs.length === 4 && subs.filter((s) => s.outcome === 'practice').length === 1 && subs[0].files.html.startsWith('<!doctype'), 'submissions logged with code')
const ach = (await sb.from('user_achievements').select('achievement_id')).data.map((a) => a.achievement_id)
ok(ach.includes('first-line'), 'achievement first-line unlocked server-side')
const act = (await sb.from('activity').select('kind, label').order('created_at', { ascending: false })).data
ok(act[0].kind === 'achievement' || act.some((a) => a.label.includes('Tags and Their Traits')), 'activity written')
const daily = (await sb.from('daily_quests').select('day, quests').single()).data
ok(daily && Array.isArray(daily.quests) && daily.quests.length === 3, 'daily quest board stored')

// concurrency: fire 5 replays at once; XP must not change and every request must settle
const before = (await sb.from('profiles').select('xp').single()).data.xp
const all = await Promise.all(Array.from({ length: 5 }, () => rec('forest-roots-1')))
ok(all.every((x) => !x.error || x.response.status === 409), 'parallel requests either succeed or report busy')
ok((await sb.from('profiles').select('xp').single()).data.xp === before, 'parallel replays award nothing')

// rate limit: 20 per minute
let limited = false
for (let i = 0; i < 25 && !limited; i++) { const x = await rec('forest-roots-1'); if (x.error && x.response.status === 429) limited = true }
ok(limited, 'burst of submissions is rate-limited (429)')

// a guest (anonymous) session cannot use the game function or create a profile
const g = client()
await g.auth.signInAnonymously()
r = await g.functions.invoke('game', { body: { action: 'record', event: { type: 'mission-complete', missionId: 'forest-roots-1' } } })
ok(r.error && r.response.status === 403, 'guest session gets 403 from the game function')
r = await g.from('profiles').insert({ nickname: 'Guesty', character_id: 'nova' })
ok(r.error, 'guest cannot create a profile')

// importing a guest save into a new account
const sb2 = client()
await sb2.auth.signUp({ email: 'bo' + Date.now() + '@example.test', password: 'correct-horse-42' })
await sb2.from('profiles').insert({ nickname: 'Bo Rivers', character_id: 'kai' })
r = await sb2.functions.invoke('game', { body: { action: 'import', timeZone: 'Europe/Berlin', missions: [{ missionId: 'forest-roots-2' }, { missionId: 'forest-roots-1', hintsUsed: 1 }, { missionId: 'city-syntax-1' }], bosses: [] } })
ok(!r.error && r.data.imported === 2 && r.data.skipped === 1, `import replays allowed claims only (${JSON.stringify(r.data)})`)
const p2 = (await sb2.from('profiles').select('xp').single()).data
ok(p2.xp === 125, 'imported XP comes from the curriculum (125)')
r = await sb2.functions.invoke('game', { body: { action: 'import', missions: [{ missionId: 'forest-roots-3' }], bosses: [] } })
ok(r.error && r.response.status === 409, 'second import refused')
ok((await sb2.from('profiles').select('id')).data.length === 1 && (await sb2.from('mission_progress').select('mission_id')).data.every((x) => x.mission_id.startsWith('forest')), 'Bo sees only his own rows')

// reset
r = await sb.from('profiles').delete().eq('id', uid)
ok(!r.error && (await sb.from('mission_progress').select('mission_id')).data.length === 0, 'reset (delete profile) clears progress')
console.log(process.exitCode ? 'SOME CHECKS FAILED' : 'BACKEND E2E PASSED')
