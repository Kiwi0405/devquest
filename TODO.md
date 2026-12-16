# DevQuest TODO

## Blocked on the owner
- [x] Dedicated Supabase project created: `devquest` (ref `feczpxsemaaborpfgrhl`, Free plan). Never touch "Team Grolify Project".
- [ ] Create a **free-tier LLM key** for Copilot (Phase 5), e.g. Google Gemini (AI Studio) or Groq. The owner adds it as an
      Edge Function secret in the `devquest` project (`GEMINI_API_KEY`); never paste it in chat or the frontend. No paid plans.

## Phase 3: Curriculum & game engine ✅ (2026-12-15)
- [x] Content model, Foundation Forest (19 missions + boss), sandboxed HTML/CSS evaluator, game engine, mission player,
      boss battle, Missions/Achievements/Skill Tree pages, reward toasts, content verifier

## Phase 4: Code Arena + JavaScript City ✅ (2026-12-16)
- [x] Script sandbox runner (allow-scripts only, CSP, nonce'd postMessage), console, loop guard, offline City API mock
- [x] JS test harness; JavaScript City (15 missions) + Rogue Signal boss
- [x] Monaco (lazy, desktop) with textarea fallback; Code Arena scratchpad + templates; My Projects

## Phase 5: Copilot (next, blocked on LLM key + dedicated Supabase project)

## Later phases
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
- [ ] Map: remember the last pan/zoom per session; minimap on large screens
- [ ] Contrast audit of `faint` text usage
- [ ] Phase 7: re-run JS `test` checks server-side before awarding XP
- [ ] Arena: download project as .zip; import files
- [ ] Monaco chunk is ~1 MB gzip: trim unused languages via a custom entry
