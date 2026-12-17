# DevQuest backend (Phase 7)

Accounts, cloud saves and server-awarded XP run on DevQuest's **own** Supabase project
(**DevQuest**, ref `jwtnhzwkfnczcwwbdnsa`, Kritika's account, Free plan). Never the Grolify CRM project.

## How it fits together
```
browser ──► Supabase Auth (email + password)            sign up, sign in, password reset
        ──► PostgREST (RLS)                              profile, settings, projects, drafts, Copilot history, reads
        ──► Edge Function `game` ──► game_state / game_commit RPCs (service role only)
                                                         every XP / coin / progress change
        ──► Edge Function `copilot` (Phase 5)            AI answers, usage limits
```
- **Guests** (no account) keep playing on the device save (`LocalRepository`), exactly as before.
- **Members** use `SupabaseRepository`. Supabase is the source of truth; nothing about a member's progress is kept as
  permanent browser state (the browser only holds the Supabase session).
- supabase-js is loaded lazily: a guest's first visit never downloads it. `storedUser()` reads the saved session key
  (`devquest-auth`) synchronously, so a returning member boots straight into their account.

## Anti-cheat model
1. Mission and boss checks run in the browser sandbox (running learner code on the server is forbidden by the project rules).
2. The client only *claims* an outcome: `{ action: 'record', event: { type: 'mission-complete', missionId, hintsUsed, … }, files }`.
3. The `game` function verifies the session (anonymous Copilot sessions are refused), loads the player's state through
   `game_state`, re-checks the rules (`src/game/rules.ts`: the mission is unlocked, it's the right world, the boss is open, the
   values are in range), runs the same pure engine as the client (`applyEvent`) and commits the result through `game_commit`.
4. `game_commit` uses optimistic concurrency (`profiles.version`) and refuses a commit unless the XP/coin change equals the sum
   of the new ledger rows. `xp_transactions` and `coin_transactions` are append-only and readable only by their owner.
5. Column-level grants: learners can write only their nickname/character, settings, notification `read` flag, projects,
   drafts and Copilot conversations. XP, coins, streak, progress and ledgers have **no** client write privilege at all.
6. Rate limit: 20 recorded completions per minute per learner (`GAME_MINUTE_LIMIT` secret to change it). Replays award nothing.

What this does *not* stop: someone who writes their own client can claim a pass for a mission they didn't really solve,
because the checks run in the browser. They still have to follow the curriculum order, one mission at a time, within the rate
limit, and their submitted code is stored in `challenge_submissions` for review. Re-running checks server-side in an isolated
runner is a later improvement (see TODO).

## Schema (migration `supabase/migrations/20261217090000_accounts_and_progress.sql`)
| Area | Tables |
|---|---|
| Catalogue (public read, seeded from `src/curriculum`) | `characters`, `worlds`, `chapters` (also the skills), `missions`, `achievements` |
| Users | `auth.users` (Supabase), `profiles` (nickname, character, xp, coins, streak, time zone), `user_settings` |
| Progress | `mission_progress` (best score, hints, assisted), `boss_defeats`, `user_skills`, `user_achievements`, `daily_quests` |
| Ledgers | `xp_transactions`, `coin_transactions` (append-only) |
| Submissions | `challenge_submissions` (outcome awarded/practice/imported, the passing code, Copilot flag) |
| Projects | `projects` (Code Arena, max 50), `code_drafts` (mission drafts, max 300) |
| AI | `ai_conversations`, `ai_messages` (last 100 per conversation); `copilot_usage` (Phase 5) is the AI usage record |
| Feed | `activity`, `notifications` |
| Statistics | view `learning_stats` (security_invoker) |

Every player table has RLS (`user_id = auth.uid()`, members only via `is_member()`) and cascades from `profiles`, so
"Reset progress" (delete the profile) removes everything. Copilot usage rows survive a reset on purpose: they enforce limits.

Lesson text, quizzes and coding challenges stay in app code (`src/curriculum`, lazy chunks) so they work offline and in the
sandbox; the database seed holds their identities, order and rewards, which is what the server needs to validate progress.

## Owner setup (Supabase dashboard, about 10 minutes)
The SQL and function files are generated: `node scripts/build-backend.mjs` (a test fails if they are out of date).
1. **SQL Editor** → New query → paste all of `supabase/dashboard/accounts-setup.sql` → Run. (It needs `copilot-setup.sql`
   from Phase 5, which is already applied.) Run it **once**. It's one transaction, so a failure changes nothing. If the
   editor warns about a destructive operation, that's the `revoke` statements that lock down privileges: confirm.
2. **Edge Functions** → Deploy a new function → *Via editor* → name it exactly `game` → replace the sample with all of
   `supabase/dashboard/game-function.ts` → Deploy. Then open the function's **Details** and turn **OFF** "Enforce JWT
   verification" (the function checks the token itself), Save.
3. **Authentication → URL Configuration**: Site URL `http://localhost:5173`; add Redirect URL `http://localhost:5173/**`.
   Add the Vercel URL in Phase 9.
4. **Authentication → Sign In / Providers → Email**: keep *Confirm email* on. Supabase's built-in mailer is for testing:
   it only sends to members of the Supabase organization and a few emails an hour. Before inviting other people, set up a free
   custom SMTP provider (Authentication → Emails → SMTP Settings).

## Local testing (what was used to verify Phase 7)
- `supabase/tests/rls.sql`: run with `psql -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql` against a database with both setup
  files applied. It runs in a transaction, rolls back, and ends with `ALL RLS TESTS PASSED`.
- `supabase/functions/game/game.test.ts`: the function's logic against a fake database (part of `npm test`).
- Full stack: Postgres 16 + Supabase Auth (GoTrue) + PostgREST + the bundled function on Deno, with a small gateway that
  mimics Supabase's URL layout, then `VITE_SUPABASE_URL=<gateway> npm run dev`. The Supabase CLI (`supabase start`) does the
  same with Docker if it's available.

## Redeploying after a change
When `supabase/functions/game/` changes, `npm run build:backend` regenerates `supabase/dashboard/game-function.ts`. Paste it
into the dashboard: Edge Functions → `game` → Code → replace everything → Deploy (keep "Enforce JWT verification" off).
Phase 8 changed it once: quiz-only missions now leave `files` out of the submission (a JSON null failed the check constraint).

## Known limitations
- Checks run in the browser (see Anti-cheat model).
- Offline play (Phase 8): the app keeps the account's last-known data on the device and queues offline results; on reconnect
  they go through the `game` function like any other request, so the server re-checks and awards them (or refuses them, and
  the learner is told). Nothing the device computes offline is ever written to the account directly.
- No self-service account deletion yet (Reset progress deletes all progress; the login itself stays).
- No captcha on sign-up; add Turnstile before a public launch.
