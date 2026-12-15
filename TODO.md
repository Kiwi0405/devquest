# DevQuest TODO

## Blocked on the owner
- [ ] Create an empty **private GitHub repo** (e.g. `devquest`) so commits can be pushed. Work is currently local to the cloud session only.
- [ ] Decide on a **dedicated Supabase project** for DevQuest (Phase 7). Never reuse "Team Grolify Project".
- [ ] Choose an **LLM provider/key** for Copilot (Phase 5). The key goes in Supabase Edge Function secrets, never in the frontend.

## Phase 2: Dashboard & World Map (next)
- [ ] World metadata module + tests for unlock rules
- [ ] Interactive SVG World Map (six territories, paths, checkpoints, bosses, player marker, locked states, mobile pan/zoom)
- [ ] Developer Profile page
- [ ] Dashboard: Continue Learning, current world, empty states for quests/achievements

## Phase 3: Curriculum & game engine
- [ ] Curriculum schema (world → chapter → mission → steps: concept, example, exercise, quiz, challenge, boss)
- [ ] Foundation Forest full content first (HTML/CSS), then JavaScript City
- [ ] XP/coin award rules, achievements, skill tree, daily quests, streaks, world unlocking by demonstrated skill
- [ ] Reward animations + achievement toasts

## Later phases
- Phase 4: Monaco, multi-file projects, sandboxed iframe runner, console capture, test harness, My Projects
- Phase 5: Copilot edge function, streaming chat, inline completion, debug/explain/review, progressive hints, modes
- Phase 6: Cyber Defense missions with simulated vulnerable apps (client-side only, isolated)
- Phase 7: Supabase schema + RLS + migrations + seed, auth, SupabaseRepository, server-side XP awards, rate limits
- Phase 8: PWA manifest/service worker, offline content cache, sync queue, mobile Code Arena
- Phase 9: test suite expansion, a11y audit, performance, deployment to Vercel

## Improvements / tech debt
- [ ] Route-level code splitting (React.lazy) once Map/Arena exist
- [ ] Add Playwright e2e suite to the repo (currently run ad-hoc from the session scratchpad)
- [ ] Contrast audit of `faint` text usage
