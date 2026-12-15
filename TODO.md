# DevQuest TODO

## Blocked on the owner
- [ ] Create an empty **private GitHub repo** (e.g. `devquest`) so commits can be pushed. Work is currently local to the cloud session only.
- [ ] Decide on a **dedicated Supabase project** for DevQuest (Phase 7). Never reuse "Team Grolify Project".
- [ ] Choose an **LLM provider/key** for Copilot (Phase 5). The key goes in Supabase Edge Function secrets, never in the frontend.

## Phase 3: Curriculum & game engine ✅ (2026-12-15)
- [x] Content model, Foundation Forest (19 missions + boss), sandboxed HTML/CSS evaluator, game engine, mission player,
      boss battle, Missions/Achievements/Skill Tree pages, reward toasts, content verifier

## Phase 4: Code Arena (next)
- [ ] Monaco (lazy), multi-file projects, JS sandbox runner (allow-scripts only) + console + timeouts
- [ ] JS test harness; then JavaScript City missions and the Rogue Signal boss
- [ ] My Projects (save/load via repository)

## Later phases
- Phase 4: Monaco, multi-file projects, sandboxed iframe runner, console capture, test harness, My Projects
- Phase 5: Copilot edge function, streaming chat, inline completion, debug/explain/review, progressive hints, modes
- Phase 6: Cyber Defense missions with simulated vulnerable apps (client-side only, isolated)
- Phase 7: Supabase schema + RLS + migrations + seed, auth, SupabaseRepository, server-side XP awards, rate limits
- Phase 8: PWA manifest/service worker, offline content cache, sync queue, mobile Code Arena
- Phase 9: test suite expansion, a11y audit, performance, deployment to Vercel

## Improvements / tech debt
- [ ] Main chunk ~181 KB gzip: evaluate swapping Motion for CSS transitions in the shell
- [ ] Cosmetic coin shop (character accents/frames), so coins have a use
- [ ] Phase 7: server-side re-verification of HTML/CSS checks (headless browser or DOM lib in an Edge Function)
- [ ] Move the ad-hoc Playwright scripts (p3 flow + /__verify) into the repo as an e2e suite
- [ ] Quiz: unseen-first question ordering across replays (CodeMaster idea)
- [ ] Optional: illustrated character portraits via `portraitUrl` (brief in docs/ART_DIRECTION.md)
- [ ] Map: remember the last pan/zoom per session; minimap on large screens
- [ ] Add Playwright e2e suite to the repo (currently run ad-hoc from the session scratchpad)
- [ ] Contrast audit of `faint` text usage
