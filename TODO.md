# DevQuest TODO

## Blocked on the owner
- [x] `DevQuest` project created in your own account (ref `jwtnhzwkfnczcwwbdnsa`, Free plan); app's `.env.local` points at it.
- [x] `copilot-setup.sql` run in SQL Editor; function `copilot` deployed from the dashboard with JWT verification off.
- [x] The `devquest` project created by mistake in the Grolify Skill Hub account (ref `feczpxsemaaborpfgrhl`) was paused, 2026-12-16.
      Only the Grolify owner can delete it permanently (Project Settings → General → Delete project).
- [x] Gemini free-tier key saved as `GEMINI_API_KEY`; `GEMINI_MODEL=gemini-flash-latest` secret set; anonymous sign-ins on.
- [x] (was) Create a **free-tier AI key** for Copilot at aistudio.google.com (Gemini), or console.groq.com (Groq). Save it in
      your own `devquest` project: Edge Functions → Secrets → `GEMINI_API_KEY` (or `GROQ_API_KEY`). Never paste it in chat or the frontend.
      No paid plans, and no billing account on the Google project.
- [x] Enable guest sign-in for Copilot: Supabase `devquest` → Authentication → Sign In / Providers → **Allow anonymous sign-ins**.
- [x] Phase 7 deploy (2026-12-17, verified live): SQL Editor → run `supabase/dashboard/accounts-setup.sql`; Edge Functions → new function `game` from
      `supabase/dashboard/game-function.ts`, then turn OFF "Enforce JWT verification"; Authentication → URL Configuration:
      Site URL `http://localhost:5173`, redirect `http://localhost:5173/**`. Steps in `docs/BACKEND.md`.
- [x] First real sign-up in the app, email confirmed (2026-12-17)
- [x] **Redeploy the `game` function** (Phase 8 fix for quiz-only missions), done by the owner 2026-12-17: Edge Functions → `game` → Code → replace with
      `supabase/dashboard/game-function.ts` → Deploy. Keep "Enforce JWT verification" OFF.
- [ ] Create a character as a member and clear a mission (first mission saved to the live account)
- [ ] Before inviting other learners: custom SMTP (free tier) for sign-up/reset emails; Turnstile captcha.
- [x] **Deploy to Vercel** (Phase 9), done by the owner 2026-12-23; site confirmed working by the owner: follow `docs/DEPLOY.md`: import the repo, set `VITE_SUPABASE_URL` and
      `VITE_SUPABASE_PUBLISHABLE_KEY` (both public), add the Vercel address to Supabase Auth Site URL + Redirect URLs, run the live checks.

## Phase 3: Curriculum & game engine ✅ (2026-12-15)
- [x] Content model, Foundation Forest (19 missions + boss), sandboxed HTML/CSS evaluator, game engine, mission player,
      boss battle, Missions/Achievements/Skill Tree pages, reward toasts, content verifier

## Phase 4: Code Arena + JavaScript City ✅ (2026-12-16)
- [x] Script sandbox runner (allow-scripts only, CSP, nonce'd postMessage), console, loop guard, offline City API mock
- [x] JS test harness; JavaScript City (15 missions) + Rogue Signal boss
- [x] Monaco (lazy, desktop) with textarea fallback; Code Arena scratchpad + templates; My Projects

## Phase 5: Copilot ✅ (2026-12-16; live 2026-12-17)
- [x] `copilot_usage` ledger + limiter RPCs (RLS, service-role only), Edge Function `copilot` (Gemini/Groq, SSE, limits)
- [x] Copilot panel in missions, bosses (no solutions) and the Arena; assisted tracking via `copilotUsed`
- [x] Live check: real streamed answers from the owner's project (model fallback Flash → Flash-Lite added for overload)
- [ ] Owner tries Copilot in the app itself (`npm run dev`)
- [ ] Captcha for anonymous sign-ins (abuse protection) before public launch

## Phase 6: Cyber Defense HQ ✅ (2026-12-17)
- [x] Cyber unlocks after JavaScript City; Security Lab SQL database in the sandbox
- [x] 15 security missions (7 chapters) + Breach Phantom boss, all verified in /__verify
- [x] Cyber Defense Center page: score, threat level, incident board, vulnerable-vs-secure reference, Ask Copilot

## Phase 7: Backend & user accounts ✅ in code (2026-12-17; owner deploy pending)
- [x] Schema, RLS, column grants, catalogue seed generated from the curriculum, `game_state`/`game_commit` RPCs
- [x] Edge Function `game`: server-side rule checks + engine, ledgers, rate limit, guest-save import
- [x] Email auth (sign up/in/out, reset, change password), `/account`, onboarding sign-in + import card
- [x] SupabaseRepository; Copilot conversations saved and restored (account and device)
- [x] RLS suite, backend e2e, browser e2e on a local Supabase stack
- [x] Live check on the owner's project after deploy (guest refused, no public player data, catalogue seeded)

## Phase 8: Mobile & PWA ✅ (2026-12-17)
- [x] Manifest, icons (incl. maskable + apple-touch), service worker (precache without Monaco, Monaco runtime cache + warm-up)
- [x] Install card (Settings), phone install banner, update-ready and offline-ready toasts
- [x] Offline sync for accounts: device snapshot + FIFO queue, server re-checks on reconnect, retry/sign-in-safe, refused work reported
- [x] Offline start-up for members; cross-device refresh on focus/reconnect; HUD sync chip
- [x] Mobile Code Arena tabs + Options sheet; mission/boss phone tabs; tablet side-by-side; touch key bar; 16px touch font
- [x] Unit tests, guest offline e2e, member offline e2e (local stack), Phase 7 account e2e re-run, /__verify

## Phase 9: Testing, quality & deployment ✅ verified locally (2026-12-17)
- [x] Playwright e2e suite in the repo (desktop + phone), backend API check script (local stack only)
- [x] axe WCAG 2.2 AA audit: 0 violations after fixes; keyboard checks
- [x] Error boundaries + chunk-load recovery; performance budget; security headers + CSP verified with no violations
- [x] `vercel.json`, `docs/DEPLOY.md`, `docs/VERIFICATION.md`
- [x] Vercel deploy (owner, 2026-12-23, owner reports the site works)
- [ ] Lighthouse on the live URL; Safari/iOS check; manual screen-reader pass

## Improvements / tech debt
- [ ] Copilot inline completion (ghost text) if a provider's free tier allows it
- [ ] Self-service account deletion (Edge Function with the admin API)
- [ ] Copilot guests: link the anonymous session's usage to the account on sign-up (members already use their own session)
- [ ] Add CAPTCHA (Turnstile) to anonymous sign-ins if abuse appears
- [ ] Main chunk ~191 KB gzip: evaluate swapping Motion for CSS transitions in the shell
- [ ] Cosmetic coin shop (character accents/frames), so coins have a use
- [ ] Re-run HTML/CSS and JS checks in an isolated server-side runner before awarding XP (never on the app server)
- [ ] Port the account + member-offline browser flows into `tests/e2e` (opt-in, local stack) and `/__verify` into CI
- [ ] CI (GitHub Actions, free minutes): unit + typecheck + build + e2e on every push
- [ ] Quiz: unseen-first question ordering across replays (CodeMaster idea)
- [ ] Map: remember the last pan/zoom per session; minimap on large screens
- [ ] Contrast audit of `faint` text usage
- [ ] Arena: download project as .zip; import files
- [ ] Offline: let learners create Arena projects offline (needs client-side ids that the server accepts)
- [ ] Background Sync API (Chromium) to send the offline queue even when DevQuest isn't open
- [ ] Haptics on mission clear (navigator.vibrate) where supported, respecting Reduce motion
- [ ] Monaco chunk is ~1 MB gzip: trim unused languages via a custom entry
