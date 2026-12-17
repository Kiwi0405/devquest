# DevQuest verification (Phase 9)

How every Phase 9 requirement was checked, what passed and what is still open. Re-run the commands below after changes.
Last full run: **2026-12-17**, all green, except what is listed under "Not verified yet".

## How to run the checks

| Suite | Command | Needs |
|---|---|---|
| Unit tests (Vitest, 159) | `npm test` | nothing |
| Types / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | nothing |
| End-to-end (Playwright, 35 on desktop and phone) | `npm run test:e2e` | the preinstalled Chromium (or `npx playwright install chromium`) |
| Mission content verifier (49 exercises) | `npm run dev`, open `/__verify` | dev server only |
| Database security (RLS) | `psql -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql` | a disposable Postgres with the Supabase auth schema and both setup scripts |
| Backend API (30 checks) | `E2E_SUPABASE_URL=http://127.0.0.1:54321 E2E_SUPABASE_ANON_KEY=… node tests/backend/game-api.mjs` | a local Supabase stack (refuses hosted projects) |
| Account and member-offline browser flows (28 + 17 checks) | ad-hoc Playwright scripts against a local stack | local stack + a build pointed at it (see below) |

`npm run test:e2e` builds the app **without** Supabase settings (`npm run build:e2e` → `dist-e2e/`) so no test can reach a
real account project, and serves it with `scripts/serve-dist.mjs`, which applies the same headers as Vercel (`vercel.json`).
Every e2e test runs twice: desktop Chrome (1280×860) and a phone (Pixel 7, touch).

The local stack used for the account checks: Postgres 16 with the Supabase `auth` schema, GoTrue (email auto-confirm),
PostgREST, a small gateway on port 54321 that routes `/auth/v1`, `/rest/v1` and `/functions/v1`, and the `game` function
(`supabase/dashboard/game-function.ts`) running in Deno. Apply `supabase/dashboard/copilot-setup.sql` then
`accounts-setup.sql`. Never point these checks at the owner's live project.

## Results by requirement

| Requirement | How it was checked | Result |
|---|---|---|
| **Authentication** | Account flow (28): sign up with validation, sign in, wrong-password message, sign out back to the guest save, reload keeps the session, password reset link → new password works, account page on a phone. Backend: guest (anonymous) sessions get 403 from `game` and cannot create a profile. | ✅ 28/28, backend ✅ |
| **Database operations** | RLS suite (`ALL RLS TESTS PASSED`): per-user isolation on every table, column grants, service-role-only RPCs. Backend API: profile create, drafts, projects, submissions with code, activity, daily quests, Copilot history, reset deletes progress, a second user sees only their own rows. | ✅ |
| **Mission completion** | e2e `missions.spec`: plays Foundation Forest mission 1 with its authored answers (concepts, quiz, code checks in the sandbox) on desktop (Monaco) and phone (touch editor + tabs) → "Mission cleared". The starter code does not pass and "Complete mission" stays disabled. Account flow: the server records missions 1–2 and the submission. `/__verify`: every code step's solution passes and every starter fails. | ✅ |
| **XP calculations** | Unit tests of the pure engine (`src/game`). e2e: +50 XP shown after mission 1 and still there after a reload. Backend: 50 XP for mission 1; XP 165 and coins 70 equal their ledger sums; replays are practice (0 XP); parallel replays award nothing; imported XP comes from the curriculum, not the client; the API cannot set XP, write ledgers, progress or call `game_commit`. | ✅ |
| **World unlocking** | e2e: mission 2 is locked until mission 1 is cleared, then opens; JavaScript City missions say the world opens after defeating the Forest boss; the City boss page is closed. Backend: skipping ahead is refused (409). Unit tests of `game/progress` (unlock order, Cyber after City). | ✅ |
| **Code execution security** | e2e `security.spec` from inside the learner sandbox: opaque origin (`null`), cannot read `parent.document` or `top.location`, no cookies, cannot read the app's localStorage, XHR and image requests to the app's server are blocked and never reach it. The frame is `sandbox="allow-scripts"` only; no mission frame ever combines `allow-scripts` with `allow-same-origin`. Learner code never runs on a server. | ✅ |
| **AI integrations** | Phase 5 live check (real streamed answers from the owner's project). Unit tests of the Copilot client and function (SSE parsing, error codes, limits). Account flow: requests carry the member's token, conversations are saved and restored. e2e: in a build without a server, Copilot says clearly it isn't connected, its input is disabled, and the Arena keeps working. | ✅ (live answers: Phase 5) |
| **Mobile layouts** | e2e on a Pixel 7 profile: phone tabs in the Arena (Code / Preview / Console) and missions (Task / Code / Preview), a mission cleared on the phone, bottom navigation visible. Phase 8 screenshots on iPhone 13 and iPad portrait/landscape. | ✅ |
| **Responsive behaviour** | e2e `layout.spec`: 15 screens (dashboard, map, world, boss, missions, mission, Arena, projects, Cyber, achievements, skills, profile, settings, account, 404) have no sideways scrolling on desktop and phone; desktop shows the sidebar. | ✅ |
| **Accessibility** | e2e `a11y.spec`: axe-core with WCAG 2.0/2.1/2.2 A and AA rules on onboarding and all 15 screens, desktop and phone: **0 violations** (Monaco and sandboxed learner pages are excluded). Keyboard: the first Tab stop shows the focus ring; the command palette opens with Ctrl/⌘+K and closes with Escape. Fixed in this phase: accessible names that didn't match visible text (search button, mission cards, world-map islands, the Tab key on the touch key bar) and code blocks that scrolled but couldn't be reached by keyboard. | ✅ |
| **Performance** | e2e `performance.spec`: first load downloads 4 JS files, 610 KB uncompressed (≈200 KB gzip), with no Monaco, Supabase or Copilot code; DOMContentLoaded ≈ 0.2 s locally. Screens open in-app in 20–600 ms (Cyber is the largest content chunk). Build: main chunk 617 KB (200 KB gzip); precache 80 entries, 2.8 MB (Monaco runtime-cached separately). | ✅ (budget: < 900 KB uncompressed first-load JS) |
| **Error handling** | e2e `errors.spec`: an unknown address shows the 404 screen with a way back; when a screen's code fails to load, the app reloads once (fresh-deploy case), then shows a recoverable error (Reload / Dashboard) instead of looping, and the rest of the app still works. Implemented as a route `errorElement` inside the shell plus a root error boundary. Learner-facing messages never show internals; stack traces only in development. Repositories: offline / retry-later / sign-in errors keep queued work (Phase 8 unit tests and member-offline flow, 17/17). | ✅ |
| **Security headers** | e2e: every page is served with a Content-Security-Policy (`frame-ancestors 'none'`, `object-src 'none'`, no `unsafe-eval`), `nosniff`, a strict referrer policy and `Cross-Origin-Opener-Policy: same-origin`; the app runs on 11 screens, including the Arena with Monaco, with **no CSP violations or console errors**. | ✅ |
| **Offline / PWA** | e2e `offline.spec`: after the first visit the service worker controls the page; offline, the dashboard, a mission, Cyber and the Arena editor open. Member offline flow (17/17): queue, reconnect, server award. | ✅ |

### Why the CSP allows inline scripts
`script-src 'self' 'unsafe-inline'`. The learner sandboxes are `srcdoc` iframes, and a `srcdoc` document inherits the
CSP of the page that embeds it. The script sandbox runs the learner's code and DevQuest's runtime as inline scripts, so
the app's policy must allow inline scripts or the Arena, the JavaScript missions and the Cyber labs stop working. This
is safe here because the risk `unsafe-inline` usually brings (an injected script running with the app's privileges) is
handled elsewhere: React escapes all rendered text, DevQuest never renders untrusted HTML into its own page, and learner
code runs only in frames with an opaque origin (`sandbox="allow-scripts"` without `allow-same-origin`) whose own CSP
(`RUNNER_CSP`) blocks every network request (`connect-src 'none'`, `default-src 'none'`). `unsafe-eval` is not allowed.
`connect-src` allows `https://*.supabase.co` (accounts and Copilot) and nothing else.

## Not verified yet
- **Deployment to Vercel**: the configuration is ready (`vercel.json`) and tested locally with the same headers, but the
  deploy itself happens in the owner's own Vercel account. Steps: `docs/DEPLOY.md`. After deploying, check the live URL
  against the list at the end of that guide.
- **The owner's live account**: clearing missions 1–3 of Foundation Forest while signed in to the real project (only the
  owner can do this; the same flow passes on the local stack).
- Real devices: checks ran in Chromium with phone emulation. Safari (iOS/macOS) and Firefox have not been run.
- Screen readers: axe and keyboard checks pass, but no manual NVDA/VoiceOver session has been done.
