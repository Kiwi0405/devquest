# DevQuest: permanent instructions for Claude Code sessions

**Tagline:** Enter the Code. Master the Quest.
**Philosophy:** Learn by playing. Build by solving. Level up by creating.

DevQuest is an AI-powered, gamified web development learning platform presented as a neon cyberpunk RPG.
Learners pick a character, travel through six worlds (Foundation Forest → JavaScript City → Framework Kingdom →
Backend Underground → Cyber Defense HQ → Deployment Galaxy), solve real coding missions, fight boss battles,
earn XP/coins/achievements, and get help from DEVQUEST COPILOT. It begins as a personal app, built to become multi-user SaaS.

## Session recovery (do this first, every session)
1. Read `CLAUDE.md`, `PROJECT_PROGRESS.md`, `TODO.md`, `CHANGELOG.md`.
2. Inspect the code and `git log --oneline -20`.
3. Find the last *verified* milestone in PROJECT_PROGRESS.md and confirm it in code. Never trust a "done" claim without checking.
4. Resume at "Exact next steps". Do not rebuild finished features.
5. Update the four docs when a milestone is verified; commit after each phase.

## Architecture
```
src/
  app/            router (App.tsx), nav config (nav.ts), layout/ (AppShell, Sidebar, TopHud, MobileNav, CommandPalette, NotificationsMenu)
  design/         reusable UI primitives (Button, Panel, Chip, ProgressBar, Dialog, Logo, Starfield)
  features/       vertical slices: characters/, onboarding/, player/ (PlayerContext), worlds/ (WorldScene, WorldMap, mapLayout),
                  missions/ (player UI: editor, preview, quiz, hints), evaluator/ (sandboxed HTML/CSS checks),
                  rewards/ (toasts, summaries), achievements/, activity/, runner/ (JS sandbox), editor/ (Monaco), arena/ (templates, project dialogs),
                  copilot/ (AI panel + streaming client)
  game/           pure game-engine logic: levels/ranks, progress (unlocks, mission order), achievements, daily quests,
                  engine.ts (applyEvent → new state + rewards). No React, no I/O. Must be unit-tested.
  curriculum/     worlds.ts (outlines) + content.ts types + forest/*, city/*, cyber/* step content (cyber/cases.ts = /cyber case files) (lessons, quizzes, code steps with checks,
                  hints, solutions) + missionContent.ts registry. supabase/build/catalog.ts generates the DB seed from it.
  data/           Repository interface + implementations (localRepository = guest/device save, supabaseRepository = account,
                  syncingRepository = offline snapshot + sync queue around the account save).
                  UI never touches storage directly.
  features/account/  AccountProvider (auth state, picks the repository, offline start-up), SaveBoot, onboarding sign-in/import card,
                  SyncStatus (HUD sync chip, refused-sync notes)
  features/pwa/   service worker registration, install/update state, install card + banner, toasts
  lib/            small helpers (cn, validation, time, supabase.ts = lazy supabase-js client + storedUser())
  pages/          route-level screens (heavier ones are lazy-loaded in app/App.tsx)
  dev/            dev-only tools (art gallery), never shipped
  features/errors/  route errorElement (RouteError) + RootErrorBoundary; chunk-load recovery (reload once per minute)
tests/
  e2e/            Playwright suite (desktop + phone projects) against a production build served with vercel.json headers
  backend/        game-api.mjs: backend API checks, local Supabase stack only (refuses hosted URLs)
vercel.json       hosting: SPA rewrite, CSP + security headers, caching; scripts/serve-dist.mjs serves dist with the same headers
```
- **Persistence boundary:** all reads/writes go through `data/repository.ts`. Guests use `LocalRepository` (device storage).
  Signed-in members use `SupabaseRepository`, and **Supabase is the source of truth for members**: never keep member progress
  as permanent browser state. `PlayerProvider` is keyed by the repository, so switching account remounts the game state.
- **Anti-cheat (Phase 7, details in `docs/BACKEND.md`):** the client never sets XP/coins. Members' progress changes only
  through the Edge Function `game` (`supabase/functions/game/`): it verifies the session (no anonymous users), re-checks the
  rules (`src/game/rules.ts`), runs the same pure engine (`applyEvent`) and commits via the `game_commit` RPC (service role only,
  optimistic concurrency on `profiles.version`, ledger-sum invariant). Column-level grants: learners may write only nickname,
  character, settings, notification `read`, projects, drafts and Copilot conversations. Rate limit 20 completions/min.
  Any change to the engine or rules must keep `handler.ts` and the client in step (both import the same `src/game` code).
- **Database:** migrations in `supabase/migrations/`; the catalogue seed is generated from `src/curriculum` by
  `supabase/build/catalog.ts`. `npm run build:backend` regenerates `supabase/seed.sql` and the paste-in files in
  `supabase/dashboard/` (a test fails if they're stale). RLS suite: `supabase/tests/rls.sql` (psql). Add a new migration
  file for schema changes; never edit an applied one.
- **Mission content rules:** every code step needs 3 progressive hints, a solution that passes all checks and a starter
  that fails at least one. Run `/__verify` (dev only) after editing content. Bosses never reveal solutions.
  Load mission content only from lazy route chunks (MissionPage/BossPage), never from the main bundle.
- **HTML/CSS evaluation (Phase 3):** offscreen iframe `sandbox="allow-same-origin"` WITHOUT `allow-scripts` + CSP
  (`features/evaluator/document.ts`). Never add allow-scripts to that frame: same-origin + scripts would escape the sandbox.
- **Code execution (Phase 4):** user code runs only in a browser `<iframe sandbox="allow-scripts">` (no `allow-same-origin`) via
  `srcdoc`, talking to the app via `postMessage`. Never run user code on the app server. Implementation: `features/runner/`
  (`document.ts` builds the page + RUNNER_CSP, `runtime.js` = console/loop guard/storage/City API mock/test harness,
  `protocol.ts` validates messages by source + nonce, `evaluateStep.ts` runs a step's checks). JS checks are `check.test(...)`;
  use `{ storage }` / `{ before: 'api.failNext(500)' }` for setups that need a fresh page.
- **Cyber Defense (Phase 6):** labs simulate the "server" inside the same script sandbox. The runtime provides `db`, an offline
  SQL engine where string-built queries are really injectable and `?` placeholders are safe. Checks perform the attack against
  the learner's fix. Never point a lab at a real system. Check code must not redeclare harness helpers
  (`expect $ $$ click input submit key wait until logs api storage db`). Worlds can set `unlockAfter` (Cyber opens after City).
- **Editor:** `features/editor/SmartEditor` = lazy Monaco on desktop, textarea `CodeEditor` on touch. Monaco must never enter the main bundle.
  Reach Monaco only through `./MonacoEditor` (lazy) or `features/editor/warm.ts`; importing `./monaco` elsewhere drags its
  chunks into the service worker precache. The touch editor has a coding key bar and a 16px font (iOS zoom).
- **PWA & offline (Phase 8):** `vite-plugin-pwa` (generateSW, prompt to reload). Precache = app + all route/content chunks;
  Monaco is excluded by the `findEditorFiles` plugin in `vite.config.ts` and runtime-cached (`devquest-editor`) after
  `warm.ts` loads it on desktops. Registration and UI in `features/pwa/` (off in dev and in the hash-router preview build).
  Members' saves go through `data/syncingRepository.ts` (wraps SupabaseRepository): device snapshot + FIFO queue in
  `devquest:offline:<uid>:v1`, offline results checked with `eventError` and applied with `applyEvent` locally, then replayed
  through the `game` function on reconnect (the server stays the judge). Errors: `OfflineError` (queue), `RetryLaterError`
  and `SignInRequiredError` (keep queue, retry), other `RepositoryError` (drop + report). Every request first calls
  `ensureSession()`: never send account requests with only the public key. Never treat the snapshot as the source of truth.
- **Hosting & headers (Phase 9):** Vercel (owner's own account, Hobby). `vercel.json` sets the CSP: `script-src 'self'
  'unsafe-inline'` is required because the learner `srcdoc` sandboxes inherit the app's CSP and run inline scripts
  (rationale in `docs/VERIFICATION.md`); never add `unsafe-eval`. `connect-src` allows only `https://*.supabase.co`.
  If you add a new external host or worker type, update `vercel.json` and run `npm run test:e2e` (it fails on CSP violations).
- **Testing (Phase 9):** `npm run test:e2e` builds without Supabase settings (`build:e2e` → `dist-e2e/`) so tests can never
  reach a real project. New screens: add them to the route lists in `tests/e2e/a11y.spec.ts` and `layout.spec.ts`
  (axe WCAG 2.2 AA must report 0 violations; no sideways scrolling). Verification matrix: `docs/VERIFICATION.md`.
  Deploy guide: `docs/DEPLOY.md`.
- **Mobile layouts:** phones (< 768px, `PHONE_QUERY` in `lib/useMediaQuery.ts`) get `SegmentedTabs` for Code/Preview/Console
  (Arena) and Task/Code/Preview (missions) with all panes kept mounted; secondary actions go in a bottom sheet (`<Dialog sheet>`).
  Tablets show editor and preview side by side from `md`.
- **AI (Phase 5):** browser → Supabase Edge Function `copilot` (`supabase/functions/copilot/`) → Gemini or Groq free tier,
  streamed as SSE. AI keys live only in Edge Function secrets (`GEMINI_API_KEY`/`GROQ_API_KEY`), never in `VITE_*`.
  Identity = Supabase anonymous session created on first Copilot use (needs "Allow anonymous sign-ins").
  The function verifies the token itself (`verify_jwt = false`, see `supabase/config.toml`) and reserves a slot through the
  `copilot_reserve` RPC (per-user daily and minute limits plus a global cap, in `copilot_usage`) before calling the AI.
  `core.ts`/`handler.ts` are pure and Vitest-tested. Type-check `index.ts` with `deno check` outside the repo (the repo's
  node_modules confuse Deno). Deploy only to the owner's own DevQuest project (see Supabase below).
  The client (`features/copilot/`) loads supabase-js lazily; it must never enter the main bundle.
  Copilot use sets `copilotUsed` → assisted. Assisted vs independent is tracked, never penalised. Boss prompts forbid solutions.
- **Supabase:** DevQuest must use its **own dedicated Supabase project**. The existing "Team Grolify Project" is a production
  CRM and must never be touched by DevQuest work.
  DevQuest belongs to its owner (Kritika), whose **own Supabase account** is separate from the Grolify Skill Hub account.
  The Supabase connector in this Claude workspace is logged into the *Grolify Skill Hub* account, so **never create or change
  DevQuest resources through it**. A `devquest` project (ref `feczpxsemaaborpfgrhl`) was created there by mistake on
  2026-12-16 and paused at the owner's request. Don't restore or use it. The owner may ask the Grolify owner to delete it.
  DevQuest's real project: **DevQuest** in Kritika's account, ref **`jwtnhzwkfnczcwwbdnsa`**, Central EU (Frankfurt), Free plan.
  Claude cannot reach it with tools, so the owner deploys it from the dashboard using the generated paste-in files in
  `supabase/dashboard/`: `copilot-setup.sql` then `accounts-setup.sql` (SQL Editor), `copilot-function.ts` and
  `game-function.ts` (Edge Functions editor, functions `copilot` and `game`; turn OFF JWT enforcement on both).
  Rebuild them with `npm run build:backend` after changing a function, migration or the curriculum; a test enforces it.
  The owner wants $0 spend: stay on free tiers (Supabase Free, a free-tier LLM).

## Design system (Neon Cyberpunk RPG)
Tokens live in `src/index.css` under `@theme`. Never hardcode hex values in components; use the token classes.
| Token | Value | Use |
|---|---|---|
| `void` / `night` / `deep` | #080A12 / #0C1020 / #10172B | backgrounds |
| `surface` / `raised` | #151D31 / #1B2540 | cards, elevated panels |
| `neon-purple` | #985EFF | **lead accent**: primary buttons, active nav, rank tags, AI |
| `neon-cyan` | #00E5FF | progress, focus ring, data, links in HUD |
| `neon-pink` | #FF4FD8 | rim light and glows only (from the inspiration board), never body text |
| `neon-blue` | #477BFF | secondary accent |
| `neon-green` | #A3FF66 | success, completed |
| `neon-orange` | #FFAA48 | coins, streaks, warnings |
| `neon-red` | #FF4B64 | danger, bosses, vulnerabilities |
| `ink` / `dim` / `faint` | text: primary / secondary / decorative-only |

Fonts ("Tactical Cyberpunk", owner's choice 2026-12-23): Rajdhani (`font-display` headings, weights 500–700, no italic, so keep display text upright),
Inter Variable (`font-sans` body, with italic), IBM Plex Mono (`font-mono`, code, HUD labels, 400–600). Self-hosted via @fontsource for offline/PWA;
SVG text in `WorldMap`/`WorldScene` and Monaco's `fontFamily` name the fonts directly, so change them too if the fonts change.
Surfaces: `.panel` (glass), `.panel-raised`, `.hud-cut` (cut-corner frame), `.eyebrow` (mono label), `.grid-bg`,
`.panel-title` (uppercase panel heading), `.tag-slant` (slanted badge), `.title-hero` (upright uppercase hero title).
Code Arena syntax tokens: `--color-code-*`. **Art direction and the owner's inspiration board: `docs/ART_DIRECTION.md`. Read it before any visual work.**
Rules: controlled glow (focus/active/rewards only), AA contrast minimum (use `dim` not `faint` for real information),
respect `prefers-reduced-motion` + in-app "Reduce motion", mobile-specific patterns (bottom nav, bottom sheets), never just shrink desktop.
Characters: illustrated portraits (owner-supplied, `public/characters/<id>.webp`, prompts in `docs/CHARACTER_PORTRAITS.md`) rendered by
`features/characters/CharacterAvatar.tsx` (variants portrait/head/ring; `tier` 0–4 adds cosmetic overlays); layered-SVG portraits are the fallback. World art: `features/worlds/WorldScene.tsx`.
Dev-only gallery of all art at `/__gallery`.

## Conventions
- TypeScript strict. Path alias `@/` → `src/`. Functional components, named exports.
- Every interactive element works or is explicitly disabled with a reason. No dead buttons, no fake data.
  Unbuilt screens render `InDevelopmentPage` saying which phase ships them.
- Every async UI has loading, empty, success and error states.
- Validate input at the UI **and** in the repository (and later DB constraints). Shared rules live in `lib/validation.ts`.
- Pure logic gets Vitest tests next to the file (`*.test.ts`). Run `npm test`, `npm run typecheck`, `npm run build` before committing,
  and `npm run test:e2e` for UI changes.
- Accessibility: semantic landmarks, labelled controls, keyboard support (radiogroups use arrow keys), visible focus ring.
- Never commit secrets. `.env.local` is gitignored; document variables in `.env.example`.
- Commit messages: imperative mood, one per verified phase/milestone at minimum.

## Commands
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest unit tests
npm run typecheck
npm run build
npm run build:backend   # regenerate supabase/seed.sql + supabase/dashboard paste-in files
npm run test:e2e   # Playwright e2e (builds dist-e2e, serves it with the Vercel headers on :4173)
```
