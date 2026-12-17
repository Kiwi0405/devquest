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
- [ ] When deploying (Phase 9): set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel (both public).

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

## Later phases
- Phase 7: Supabase schema + RLS + migrations + seed, auth, SupabaseRepository, server-side XP awards, rate limits
- Phase 8: PWA manifest/service worker, offline content cache, sync queue, mobile Code Arena
- Phase 9: test suite expansion, a11y audit, performance, deployment to Vercel

## Improvements / tech debt
- [ ] Copilot inline completion (ghost text) if a provider's free tier allows it; Copilot conversation saved per step
- [ ] Phase 7: tie Copilot usage to real accounts (anonymous users can be linked to an account on sign-up)
- [ ] Add CAPTCHA (Turnstile) to anonymous sign-ins if abuse appears
- [ ] Main chunk ~181 KB gzip: evaluate swapping Motion for CSS transitions in the shell
- [ ] Cosmetic coin shop (character accents/frames), so coins have a use
- [ ] Phase 7: server-side re-verification of HTML/CSS checks (headless browser or DOM lib in an Edge Function)
- [ ] Move the ad-hoc Playwright scripts (p3 flow + /__verify) into the repo as an e2e suite
- [ ] Quiz: unseen-first question ordering across replays (CodeMaster idea)
- [ ] Map: remember the last pan/zoom per session; minimap on large screens
- [ ] Contrast audit of `faint` text usage
- [ ] Phase 7: re-run JS `test` checks server-side before awarding XP
- [ ] Arena: download project as .zip; import files
- [ ] Monaco chunk is ~1 MB gzip: trim unused languages via a custom entry
