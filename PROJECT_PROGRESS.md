# DevQuest: project progress

**Current phase:** Phase 8 (Mobile & PWA): ✅ built and verified, 2026-12-17 (local Supabase stack + browser tests).
Phase 7 (accounts) is live on the owner's own Supabase project `jwtnhzwkfnczcwwbdnsa`; Phase 5 (Copilot) is live there too.
**Correction (2026-12-16):** the first `devquest` Supabase project was created in the Grolify Skill Hub account, which isn't the
owner's account, because that is where this workspace's Supabase connector is logged in. It was paused, and the database
migration and function were re-created in the owner's own project from `supabase/`.
**Next phase:** Phase 9 (Testing, quality & deployment)

## Phase 0: Project audit (2026-12-15)
**Findings**
- The session workspace was empty: no DevQuest code, no git repo, and no DevQuest repository on the connected GitHub account
  (only `grolifyskillhub/grolify-crm`, unrelated).
- Related prior work: the Claude artifact **"CodeMaster Academy"** (public, single 6,312-line HTML file). It is a vanilla-JS
  hash-routed learning site with HTML/CSS/JS/PHP courses (lessons, MCQ quizzes with daily challenge, exercises, projects),
  a CodeMirror 5 playground, an in-browser PHP 8.3 WebAssembly runtime, XP/streak stats, and localStorage persistence.
  Light theme, no characters, no backend, no AI.
- Supabase: one project exists, "Team Grolify Project" (ap-southeast-1). It is the live Grolify CRM (tasks, attendance,
  chat, payments). **Not to be used for DevQuest.**

**Reuse decisions**
- CodeMaster's *ideas* carry over: the quiz engine (unseen-first ordering, review wrong answers, seeded daily set), the
  lesson → exercise → quiz structure, and activity/accuracy stats. Its lesson content can be mined when writing curriculum.
- Its *code* is not reused: a single-file string-template app can't meet the modularity, security, RLS and AI requirements.
  CodeMirror 5 is replaced by Monaco. PHP is out of the curriculum scope.
- Conclusion: a new Vite + React + TypeScript application, built per CLAUDE.md.

## Phase 1: Design foundation ✅
**Built**
- Vite 8, React 19, TS 7 (strict), Tailwind 4 design tokens, Motion, Lucide, React Router 7, self-hosted fonts.
- Design system: tokens, glass panels, cut-corner HUD frames, Button/ButtonLink, Panel/SectionTitle, Chip, ProgressBar (ARIA),
  Dialog (native `<dialog>`), Logo, ambient Starfield (pauses when hidden, honours reduced motion).
- Ten original characters (Nova, Axel, Nyx, Kai, Zara, Orion, Vega, Raven, Lyra, Dex) as layered SVG portraits, each with
  name, title, personality, description, look. Five cosmetic rank tiers (Lv 1/5/10/20/30) evolve the portrait.
- Cinematic onboarding: intro → character select (keyboard radiogroup, live dossier, rank evolution preview) → nickname
  (validated) → profile created → Command Center.
- App shell: persistent sidebar (10 destinations), top HUD (search, streak, level/XP bar, coins, notifications, avatar),
  mobile bottom nav with "More" sheet, Ctrl/Cmd+K command palette, skip link, page transitions.
- Settings: change character (modal), edit nickname, reduce-motion and ambient-particle toggles, reset save (typed confirmation).
- Game math: XP curve (`50·(L-1)·L`), levels 1–50, ranks; data layer: `Repository` interface + `LocalRepository`.
- Unbuilt destinations show an honest "arrives in phase N" screen.

**Verified**
- `npm test`: 11/11 passing (levels/ranks, nickname validation, repository incl. XP-tamper and corrupt-storage cases).
- `npm run typecheck` and `npm run build`: clean.
- Playwright end-to-end, desktop 1440×900 and iPhone 13: redirect to onboarding, keyboard character selection, validation
  message, profile creation, notifications mark-read, Ctrl+K navigation, character change, reload persistence,
  mobile More sheet, reset back to onboarding. No console errors.

**Known limitations**
- Storage is device-local (`localStorage`) until Phase 7. That means progress is not tamper-proof and doesn't sync yet.
  This is intentional and documented.
- Main bundle is 160 KB gzip; add route-level code splitting when heavier screens land.
- The git repo exists locally only. Nothing has been pushed (no GitHub remote configured yet).

## Design revision from the owner's inspiration board ✅ (2026-12-15)
The owner supplied five references (neon portrait, forest boss, purple gaming dashboard, ring-framed developer
avatar, dark IDE). The gap analysis found the portraits too flat, the dashboard too sparse and cyan-led, and no world art.
Changes:
- Purple became the lead accent (primary buttons, active nav pill with glow, rank tags); `neon-pink` was added for rim light;
  `.panel-title`, `.tag-slant` and `.title-hero` type treatments; code syntax tokens for Phase 4.
- Portraits were rebuilt: magenta/cyan rim lighting, skyline and holographic code-panel backdrop, three outfit types
  (collar/hoodie/tactical), face shading, eyeshadow, highlight strands, and a neon `ring` medallion variant.
  An optional `portraitUrl` allows illustrated art later (see docs/ART_DIRECTION.md).
- The sidebar (big emblem, purple pill nav, level/XP card) and HUD ("Welcome back" + rank tag, ring avatar with
  online dot) were restyled to match the dashboard reference.

## Phase 2: Dashboard & World Map ✅
**Built**
- `curriculum/`: types and a six-world roadmap (44 chapters, 6 bosses). Foundation Forest has 19 authored mission
  outlines (story, objectives, kind, difficulty, XP); other worlds list chapters and topics, with missions to be written in Phase 3+.
- `game/progress.ts`: unlocks by boss defeat only (demonstrated skill), world stats (missions 90% + boss 10%), current
  world, next step, strict in-order mission states, boss availability. `game/achievements.ts`: a ten-badge catalogue.
- Data: `PlayerProgress` (read-only from the UI) and an activity log (joined, character change, rename) in the repository.
- `WorldScene`: six original illustrated environments (the Forest guardian is inspired by the boss reference).
- **World Map** (`/map`): a 1600×1000 SVG canvas with organic islands clipped from each world's art, a glowing snake road,
  chapter checkpoints, boss lairs, fog and locks on locked worlds, name plates with %, and a "you are here" avatar marker.
  Drag to pan, wheel or pinch to zoom, plus buttons; every territory is a keyboard button; the side panel shows the
  selected world. Phones open zoomed on the current world.
- **World detail** (`/map/:id`): hero banner, progress ring, chapters with topics, mission cards (ready/locked/cleared),
  a mission briefing dialog (story + objectives; Start is disabled until Phase 3), and a boss card.
- **Dashboard** rebuilt on the reference layout: current-world hero, world progress ring, "Your worlds" list with
  thumbnails, recent activity cards, player profile card, achievements row. All values come from the save.
- **Developer Profile** (`/profile`): portrait banner, rank/level/XP, six stats (solo vs AI-assisted missions tracked),
  character dossier, worlds grid, achievements, learning-history timeline.
- Search (Ctrl+K) now indexes worlds and their topics. Route-level code splitting for the Map, Detail, Profile and Settings pages.

**Verified (2026-12-15)**
- `npm test`: 21/21 (adds curriculum integrity, unlock-by-boss-only, stats, mission order, activity log).
- `npm run typecheck`, `npm run build`: clean. Dev gallery is excluded from the production build (checked).
- Playwright, desktop 1440×900 + iPhone 13: onboarding → dashboard; map territory select by click and keyboard;
  zoom buttons, drag pan, wheel zoom; enter the Forest from the map; open a mission briefing (Start disabled);
  `/map/city` shows the locked preview; `/map/nowhere` shows 404; profile renders; Ctrl+K "flexbox" finds Foundation Forest;
  mobile dashboard and map (zoomed on the current world). No console errors.

**Known limitations**
- Missions are outlines only; nothing can be completed until the Phase 3 engine, so XP, coins and progress are always 0.
- Achievements are all shown locked (catalogue only). Skills/projects show 0 with the phase that delivers them.
- The main JS chunk is ~175 KB gzip (React, router and Motion). Consider replacing Motion with CSS for simple transitions.
- Not pushed: still no GitHub remote.

## Phase 3: Curriculum & Game Engine ✅
**Built**
- **Content model** (`curriculum/content.ts`, `builders.ts`): missions are steps (`concept` with optional example,
  `quiz`, `code`). Code steps have a starter, typed automated checks, three progressive hints, a reference solution and an
  explanation. Bosses have a briefing, checks, hints and a reference solution that is never shown in the UI.
- **Foundation Forest content** (`curriculum/forest/*`): all 19 missions written, plus the Thornroot Warden boss
  (20 checks: document validity, landmarks, headings, alt, labelled form, Flexbox/Grid with no floats, responsive change,
  no overflow at 375px, contrast).
- **Evaluator** (`features/evaluator/`): learner HTML/CSS renders offscreen in an iframe with `sandbox="allow-same-origin"`
  and **no `allow-scripts`**. A CSP blocks all network access, meta refresh is stripped and link clicks are inert.
  `styles.css` applies only when the HTML links it, with a warning when it doesn't. `assets/*.svg` images become offline
  placeholders. Checks read the real DOM and computed styles at 375px/1024px. Check types: doctype, exists (min/max),
  attr, text, style, size, source regex, labels, alt, headings, WCAG contrast, no-overflow, responsive.
  The live preview uses `sandbox=""` (opaque origin).
- **Game engine** (`game/engine.ts`, `game/dailyQuests.ts`): a pure `applyEvent(state, event, now)`.
  - XP only on a mission's first clear or a boss's first defeat; replays are "practice".
  - Assisted (hints/solution) vs independent is recorded, with no XP penalty.
  - Calendar-day streaks.
  - Three deterministic daily quests per day, paying coins.
  - Achievement rules from verified progress, paying coins.
  - One skill per chapter, proven only when all its challenge/debug/project missions pass.
  - Level and rank-up events; the boss defeat unlocks the next world.
  - An append-only XP/coin ledger, capped at 500 entries on the device.
- **Repository**:
  - `recordEvent` validates (unknown or locked missions and sealed bosses are rejected), runs the engine, and writes the
    activity log and notifications.
  - `getRecords` returns achievements, skills, today's quests and the ledger. Drafts are saved per step.
- **UI**:
  - Mission player `/missions/:id`: stepper, Markdown lessons, quiz with retry of missed questions only (reshuffled),
    code workspace (textarea editor with tabs and line numbers, live preview with a phone toggle, objectives with specific
    failure detail, hints → solution behind confirmation), and a completion screen with rewards.
  - Boss battle `/map/:id/boss`: an HP bar with one segment per check, "Strike", hints only, and a victory screen.
  - Missions page with filters and "Up next". Achievements page with badges, today's quests and a coin log. Skill tree.
  - Reward toasts for level/rank/achievement/skill/quest/unlock.
  - Dashboard: Start/Continue/Fight button, daily quests, real achievements.
  - World detail: Start/Replay mission, Face the boss, Rematch.
  - Ctrl+K indexes missions.
- **Dev tool** `/__verify` (dev builds only) runs every reference solution and starter through the real evaluator.

**Verified (2026-12-15)**
- `npm test`: 55/55. New tests cover the engine (XP once, immutability, assistance, streaks, achievements, skills, boss
  unlock, levels/ranks, quests), the evaluator's structural checks + contrast maths + document builder, content integrity,
  and repository gatekeeping.
- `/__verify` in Chromium: **18/18 exercises OK**. Every reference solution passes all its checks, and every starter fails
  at least one.
- Typecheck and build are clean. Lint has 7 warnings, all of the accepted kinds (fast-refresh exports, PlayerContext load effect).
  `/__verify` and `/__gallery` are absent from the production build.
- Playwright e2e (desktop 1440×900 + iPhone 13):
  - Dashboard "Start mission" → concept steps → quiz fail → retry → pass → code step: starter fails 0/5, hint shown,
    solution typed, all checks pass → "Complete mission" → +50 XP, First Line of Code, +20 coins, streak, toast.
  - Locked mission URL shows the locked state; the boss is sealed.
  - With progress seeded (test only): Face the boss → starter leaves HP 19/20 → reference solution brings it to 0
    → Defeat → JavaScript City unlocked, +500 XP, Level 3, 8 skills, 3 achievements.
  - Missions, Achievements, Skill Tree and Dashboard render. Ctrl+K "specificity" finds the quiz.
  - Mobile mission and quiz layouts; no horizontal overflow; no console errors.
- Main JS chunk: 181 KB gzip. Mission content is split into the lazily loaded mission/boss chunks.

**Known limitations**
- Still device-local: a determined user can edit localStorage. Phase 7 moves `recordEvent` server-side.
  - HTML/CSS checks need a browser, so the server will re-run them in a headless browser or an Edge-compatible DOM.
    Until then, the client's verdict is trusted.
- Worlds 2–6 have chapters but no missions yet, so their skill nodes say "Missions in development".
- The editor is a textarea (no syntax highlighting or autocomplete); Monaco arrives with the Code Arena in Phase 4.
- Coins have nothing to buy yet: the cosmetic shop is planned alongside character evolutions.

## Phase 4: Code Arena + JavaScript City ✅ (2026-12-16)
**Built**
- **Script sandbox** (`features/runner/`): learner JS runs only in `<iframe sandbox="allow-scripts">` via `srcdoc`
  (opaque origin, no `allow-same-origin`) with a CSP that blocks all network. It talks to the app only via `postMessage`,
  tagged with a per-run nonce and validated by `readMessage` (source window, nonce, size limits).
  - The runtime is injected first: console capture (safe value inspector, 500-message cap), errors mapped to `script.js` lines,
    an infinite-loop guard (acorn inserts `__dqGuard()` into every loop, which throws after 2 s), an in-memory
    local/sessionStorage, and an offline, deterministic **City API** mock behind `fetch` (`/api/lines`, `/api/lines/:id`,
    `/api/status`, `/api/alerts`, POST `/api/reports`; tests can `failNext`/`dropNext`). XHR is disabled.
  - Test harness: `test` checks run after the page loads, sequentially, 3 s each, with helpers (expect, $, click, input,
    submit, until, logs, api, storage). Checks with seeded `storage` or a `before` script get their own page; up to 3 pages run at once.
  - Syntax errors are reported with a line and column before the page runs.
- **Monaco editor** (self-hosted, lazy chunk, workers bundled, `devquest` theme from tokens, Emmet `!` snippet, Ctrl/Cmd+Enter
  runs, error markers). Used on desktop (fine pointer, ≥768px); phones keep the lightweight textarea editor.
- **JavaScript missions**: the content model gained `js` files and `test` checks. The mission workspace shows a script.js tab, a
  running preview and a console; a run asked for mid-check is queued and re-run with the latest code.
- **JavaScript City**: 15 missions across 7 chapters (variables, coercion, operators, conditions, loops, functions, closures,
  array methods, reduce/immutability, DOM, events, delegation, promises/fetch, error/retry states, localStorage/JSON) and the
  **Rogue Signal** boss: a transit board app with fetch, rendering, filtering, persisted favourites, details, and error/retry, with 20 checks.
- **Code Arena** (`/arena`): an autosaved scratchpad with 4 templates (blank, DOM starter, console playground, canvas sketch),
  Run, an auto-run toggle, and Save as project. `/arena/:id` edits a saved project (autosave, rename, duplicate).
- **My Projects** (`/projects`): list, open, create from a template, rename, duplicate, and delete with confirmation, plus
  loading/empty/error states. Repository methods validate names (1–60 chars), templates, file shapes, size (200k chars) and a 50-project cap.
- The HTML/CSS evaluator now strips `<script>` elements (they never ran there anyway).

**Verified**
- `npm test`: 80/80 (runner guard/document/protocol, repository projects incl. corrupt storage + caps, content shape).
  Typecheck, lint (no new warnings) and build are clean. `npm audit`: 0 vulnerabilities (dompurify override for Monaco).
- `/__verify`: 34 exercises, all solutions pass, every starter fails at least one check (incl. boss:city 20/20, starter 1/20).
- Browser scenarios: sandbox isolation (parent document, cookies, origin `null`, XHR), loop guard, runtime/syntax error lines,
  mock API failure modes, storage seeding. Mission e2e: a City mission solved in Monaco with Ctrl+Enter, all checks pass.
  The full Forest playthrough still passes on desktop with Monaco.
  Arena/Projects e2e: template switch, save-as with validation, autosave + reload, auto-run toggle, rename, duplicate,
  delete, missing project, canvas template; iPhone 13 uses the textarea editor and the preview runs.
  No requests leave localhost, and there are no console errors.
- Main bundle +7 KB vs Phase 3 (outlines/routes only); Monaco (≈1 MB gzip) and mission content stay in lazy chunks.

**Known limitations**
- Checks run in the learner's browser, so a determined user could fake results until Phase 7 re-verifies server-side.
- Monaco is not used on touch devices (the textarea is used instead); a better mobile editor is planned in Phase 8.
- Projects are device-local until Phase 7.

## Phase 5: DEVQUEST COPILOT ✅ (2026-12-16)
**Built**
- **Database** (`supabase/migrations/20261216090000_copilot_usage.sql`, applied to `devquest`): `copilot_usage` ledger with
  RLS (learners read only their own rows; nobody but the service role writes). `copilot_reserve` (security definer, advisory
  lock per user) enforces a daily per-user limit, a per-minute burst limit and a global daily cap before any AI call.
  `copilot_finish` marks the result; failed requests don't count against the learner. Only `service_role` can execute either.
- **Edge Function `copilot`** (`supabase/functions/copilot/`, deployed v2, `verify_jwt = false` because it verifies the user's
  token itself, which works with the new JWT signing keys):
  - The provider is chosen by secrets: `GEMINI_API_KEY` (models tried in order: `GEMINI_MODEL` if set, `gemini-flash-latest`,
    then `gemini-flash-lite-latest`; `gemini-2.5-flash` returned 404 for a new key in Dec 2026) or `GROQ_API_KEY`
    (`llama-3.3-70b-versatile`, then `llama-3.1-8b-instant`). The next model is tried on 404/408/429/5xx, a network error,
    or no answer starting within 20s; a rejected key (401/403) stops at once. One usage slot covers all attempts, with optional `COPILOT_PROVIDER`, `GEMINI_MODEL`, `GROQ_MODEL`,
    `COPILOT_DAILY_LIMIT` (30), `COPILOT_MINUTE_LIMIT` (6) and `COPILOT_GLOBAL_DAILY_LIMIT` (800).
  - Without a key it answers 503 `not_configured` before reserving anything.
  - It validates and size-limits requests and re-streams the provider's output as its own SSE (`delta`/`done`/`error`).
  - The key is sent in a header, never in a URL.
  - The prompt treats learner content as data. Boss battles get a hard "never write the solution" rule.
  - Upstream errors become friendly messages (quota, bad key, bad model).
  - It uses the new `SUPABASE_SECRET_KEYS`, with the legacy service-role key as the fallback.
- **Client** (`src/features/copilot/`):
  - `api.ts`: supabase-js is loaded on demand. It creates a Supabase anonymous session on first use, streams the answer
    and maps errors to codes.
  - `sse.ts`: stream parser.
  - `answer.ts` / `CopilotAnswer`: Markdown and code fences rendered as React nodes only, never raw HTML.
  - `CopilotPanel`: a non-modal drawer (bottom sheet on phones) with:
    - quick actions: Explain / Debug / Review / Hint (bosses: Explain and Hint; Arena: Explain, Debug and Review);
    - free chat with history, streaming, Stop, Try again and a usage counter;
    - honest "Copilot is resting" setup states and a privacy note;
    - Escape to close and focus return.
- **Context sent:** step title and instructions, the latest check results, the console (JS steps, Arena) and the current files.
  `RunnerPreview` gained `onConsole`.
- **Missions:** using Copilot records `copilotUsed` and marks the clear as assisted, with the same XP (engine and `MissionRecord`).
- **Layout:** on wide screens the page makes room for the drawer and the workspace stacks.
- **Builds:** the offline preview build omits the Supabase settings, so Copilot shows "not connected in this build".

**Verified**
- `npm test`: 115/115. The new tests cover the function (validation, prompt and boss rule, providers, SSE, and the handler:
  CORS, 401/400/503/429, streaming, finish accounting, upstream failures), the client (SSE splits, UTF-8 across chunks,
  answer parsing, HTTP error mapping, aborts) and the engine (`copilotUsed`). Typecheck, lint and build are clean.
  `deno check` of the function is clean.
- **DB limiter test** (in a rolled-back transaction): daily limit hit, error rows don't count. `anon`/`authenticated` can't
  execute the RPCs or write usage. Security advisor: no issues.
- **Browser e2e with mocked Supabase endpoints** (desktop 1440×900 and iPhone 13):
  - The not-connected notice shows; anonymous sign-in happens once.
  - The request carries the bearer token, mission id, 5 failing checks and files.
  - The answer streams, with a code block and usage "n of 30".
  - Chat history excludes failed turns; the rate-limit message has no retry.
  - Escape closes the panel and returns focus.
  - The drawer no longer covers the page on desktop.
  - A mission cleared after using Copilot is recorded `assisted: true, copilotUsed: true`.
  - The Arena sends its console (log and ReferenceError with line).
  - On phones the bottom sheet doesn't pop the keyboard up.
  - No unexpected console errors.
- The main bundle has no Supabase or Copilot code; both load with the coding pages.

**Live check (2026-12-17, owner's project, Gemini free tier)**
- Anonymous sign-up → POST `/functions/v1/copilot` streamed a real answer 3 times out of 3 (13–22 s); usage counted 1, 2, 3 of 30.
  No token → 401. Before the fallback, `gemini-flash-latest` alone was overloaded (503) or timed out at 45 s.
- Answers take up to ~22 s when Flash is busy and Flash-Lite answers instead. If it fails, see Edge Functions → copilot → Logs.
- Not yet tried by the owner in the app UI (`npm run dev` with `.env.local`).

**Known limitations**
- Anonymous sessions are per browser. A learner's limit resets if they clear site data; the global daily cap bounds the
  total cost at $0 regardless. Real accounts arrive in Phase 7.
- Boss "no solution" is enforced by the prompt, which a model can occasionally break; usage is logged for review.
- Inline code completion (ghost text) is deferred: free-tier limits can't sustain per-keystroke requests.

## Phase 6: Cyber Defense HQ ✅ (2026-12-17)
**Built**
- **Unlock rule**: `World.unlockAfter` lets a world name the boss that opens it. Cyber Defense HQ opens after **JavaScript City**
  (its labs need only HTML, CSS and JS; the Kingdom and Underground have no missions yet). `unlockingWorld()` drives every
  "Defeat X to unlock" message. `currentWorld()` now prefers an open world with playable missions, so the dashboard points at
  Cyber Defense instead of an empty Framework Kingdom.
- **Security Lab database** (`features/runner/runtime.js`, global `db` and check helper `db`): an offline SQL engine for the
  sandbox (SELECT with WHERE/AND/OR/NOT/LIKE/ORDER BY/LIMIT, DELETE, DROP TABLE, `--` comments, stacked statements, `?`
  placeholders). String-built queries are genuinely injectable; placeholders bind values as data. Tables `users`, `products`.
  `db.log` records every query; `db.tables()`/`db.reset()`.
- **15 missions in 7 chapters** (`curriculum/cyber/`), each a concept, often a quiz, and a code step whose checks run the real
  attack against the learner's fix: Threat Board (quiz), Incident Triage (log detection), **XSS Hunter**, **SQL Injection
  Investigator**, Input Gatekeeper (allowlist validation, mass assignment), Cookie Armor (CSPRNG ids, cookie flags, fixation),
  Forged Orders (CSRF token, Origin, constant-time compare), **Authentication Guardian** (real PBKDF2-SHA256 via Web Crypto,
  same error for unknown users, lockout; two code steps), Locked Doors (IDOR, roles), **HTTPS Guardian** (redirect, HSTS, CSP,
  headers), **API Defender** (exact-match CORS, sliding-window rate limiter), Leaky Config (secrets in bundles, `publicEnv`
  build guard), Dependency Audit (semver compare, advisory matching), Backup Protocol (quiz: 3-2-1, RPO/RTO, incident response),
  **Security Architect** (WordPress hardening audit). The six missions named in the brief are in bold.
- **Boss: Breach Phantom** (`cyber/boss.ts`): NeonBank, a deliberately vulnerable training bank with six planted flaws (sqli,
  xss, idor, csrf, cookie, secret). The learner patches each, reports them in `findings`, and must keep the bank working end
  to end. Hints only, no solution shown.
- **Cyber Defense Center** (`/cyber`, `pages/CyberPage.tsx`, lazy): hero with the world's SOC art and the next incident; security
  score (0–100, severity-weighted, boss counts 10; `game/cyber.ts`, pure and tested); threat level and open incidents by
  severity; incident board of 15 case files (case id, severity, OWASP category, status, filter); final investigation card;
  a vulnerable-vs-secure reference for 13 topics whose secure half is declassified when its case is resolved; "Ask Copilot"
  sends the comparison (only the vulnerable half before it is declassified) to the existing Copilot function as a mission
  context, so no redeploy is needed.

**Verified**
- `/__verify`: 49 exercises, 0 failing. Every cyber reference solution passes all checks; every starter fails at least one.
  (One check briefly failed because it declared `key`, which shadows the harness's `key()` helper: check code must not
  redeclare helper names.)
- Unit tests 121 passing (new: cyber unlock order, case files match missions, score/threat logic); typecheck; oxlint; build.
- Browser run (Playwright, desktop 1440 and iPhone 13): locked state names Rogue Signal; after seeding the City boss the
  dashboard's next step is Input Gatekeeper; filters, declassification and the Copilot panel work; Input Gatekeeper solved in
  Monaco shows "All checks passed" and Complete mission; boss page renders; no horizontal overflow on the phone; no console
  errors; no requests outside localhost.
- PBKDF2 (Web Crypto) works inside the `allow-scripts` sandbox (secure context inherited).
- Mission and case content stay out of the main bundle (`CyberPage` is its own 21 kB chunk).

**Known limitations**
- The "server" in each lab is simulated in the same sandbox as the page, so it teaches the logic, not network deployment.
  Phase 7 moves verification of real progress server-side.
- The lab uses 100,000 PBKDF2 iterations to keep checks fast; the lesson says production should use 600,000 or Argon2id.
- Security score and incidents are derived from local progress until Phase 7 adds server-side awards.

## Phase 7: Backend & user accounts ✅ in code, verified on a local Supabase stack (2026-12-17). Owner deploy pending.
**Built** (full write-up: `docs/BACKEND.md`)
- **Schema** (`supabase/migrations/20261217090000_accounts_and_progress.sql`): catalogue tables seeded from the curriculum
  (characters, worlds, chapters/skills, missions, achievements); profiles, settings, mission progress, boss defeats, skills,
  achievements, daily quests; append-only XP and coin ledgers; challenge submissions (with the passing code); activity and
  notifications; projects and saved code drafts; Copilot conversations/messages; `learning_stats` view. RLS on every table,
  privileges revoked and re-granted column by column, members only (`is_member()` refuses anonymous Copilot sessions).
- **Server-side XP**: Edge Function `game` (`supabase/functions/game/`) re-checks the rules and runs the same pure engine,
  committing through `game_commit` (service role only) with optimistic concurrency and a ledger-sum invariant. 20/min limit.
  Guest-save import replays the guest's clears through the same rules (only into an empty account).
- **Accounts**: email + password sign up / sign in / sign out, forgot password and the reset link ("Choose a new password"),
  change password (`/account`, `features/account/`). Guests keep playing on the device; "Save progress" in the HUD and a
  "Sign in" link on the intro. After sign-up the intro offers to bring the guest save (character, cleared missions, projects).
- **SupabaseRepository**: profile, settings, progress, achievements, skills, daily board, activity, notifications, projects,
  drafts, Copilot history. Copilot conversations are now saved per mission/boss/arena project/cyber case (also on the device
  for guests) and restored when you return.
- Engine fixes: the City boss now announces both worlds it opens (Kingdom and Cyber Defense); daily quests and streaks use the
  learner's time zone on the server.
- `npm run build:backend` generates `supabase/seed.sql` and the paste-in files `supabase/dashboard/accounts-setup.sql` and
  `game-function.ts`; a test keeps them in sync.

**Verified** (local stack: Postgres 16 + Supabase Auth v2.177 + PostgREST 12 + the bundled function on Deno)
- `supabase/tests/rls.sql`: ALL RLS TESTS PASSED (own-profile only; no XP/coin/streak/version writes; no writes to progress
  or ledgers; cross-user isolation; guests can't create profiles; anon reads only the catalogue; commit invariants; reset cascade).
- Backend e2e with supabase-js, 30/30: API cheating (XP update, ledger insert, progress insert, calling `game_commit`) refused;
  skipping ahead refused; XP = ledger sum; replays are practice; parallel replays award nothing; 429 rate limit; guest 403;
  import once; isolation; reset.
- Browser e2e (Playwright, desktop + iPhone 13), all passing, no console errors: guest play → Save progress → sign-up
  validation → import card (1 mission, 1 project; server-awarded 50 XP) → member mission cleared by the server (XP 125,
  submission with code and Copilot flag) → draft saved → Copilot answer saved, restored after reload, follow-up appended →
  settings saved → reload keeps session → sign out returns the guest save → wrong password message → sign in → password reset
  link → new password works → no horizontal overflow on the phone. The import-failure state (Try again / Continue without it)
  was seen when the local gateway was down.
- `/__verify` 49 exercises, 0 failing. Unit tests 145 (game function 14, rules, time zones, device conversations/export).
  typecheck, oxlint (no errors), build. supabase-js stays in its own lazy chunk; a guest's first visit doesn't download it.
  Main chunk 191 KB gzip (+8 KB).

**Live on the owner's project** (2026-12-17, checked from outside with the publishable key only)
- `accounts-setup.sql` applied: catalogue readable (6 worlds, 50 missions); `profiles` and `xp_transactions` refuse anonymous reads.
- Function `game` deployed with DevQuest's code and JWT verification off: no token or a fake token gets its own 401;
  a guest (anonymous) session gets 403 "guest" and can't create a profile (RLS). CORS preflight answers 204.

**Live sign-up** (2026-12-17): the owner signed up in the app on her Mac (`npm run dev`), confirmed the email, and the intro
showed "Signed in as" her address.

**Not verified yet**
- A mission saved to a real account on the owner's project (the owner hasn't created a character as a member yet).

**Known limitations**
- Checks run in the browser, so a hand-written client can still claim a pass (in order, rate-limited, code stored).
- No self-service account deletion. No captcha yet. (Offline account play arrived in Phase 8.)
- Supabase's built-in email sender only reaches the Supabase org's members; custom SMTP is needed before inviting others.

## Phase 8: Mobile & PWA ✅ (2026-12-17)
**Built**
- **PWA** (`vite-plugin-pwa`, generateSW, `registerType: 'prompt'`): manifest with id/scope `/`, standalone, theme `#080a12`,
  192/512 icons + a maskable icon + `apple-touch-icon` (rendered from `favicon.svg`), shortcuts (Missions, Arena, World Map),
  iOS meta tags. The service worker precaches the app shell, every route chunk, all curriculum content, fonts and art
  (80 entries, ~2.8 MB) and falls back to `index.html` for navigations. Monaco is **not** precached (~5 MB): a custom Rollup
  plugin (`findEditorFiles` in `vite.config.ts`) finds Monaco-only chunks from the bundle graph and leaves them out; they are
  runtime-cached (CacheFirst, `devquest-editor`). On desktops, once online, `features/editor/warm.ts` loads Monaco and its
  language workers in idle time so the Arena works offline too. If Monaco can't load, the textarea editor takes over.
- **Install & update UI** (`features/pwa/`): `pwaStore` (online, install prompt, installed, update ready), `register.ts`
  (production only, not in the hash-router preview; hourly update checks), `PwaToasts` ("new version: Reload / Later",
  one-time "works offline"), `InstallCard` in Settings (Install button / iOS Share → Add to Home Screen / browser guidance),
  `InstallBanner` on the phone/tablet dashboard (dismissible).
- **Offline sync for accounts** (`data/syncingRepository.ts`): wraps `SupabaseRepository`. Keeps the last-known account data on
  the device (`devquest:offline:<userId>:v1`) and a FIFO queue of offline work (results, drafts, project edits, settings,
  notifications read). Offline results are checked with the same rules (`eventError`) and applied locally with the same
  engine so the next mission unlocks; when the connection returns the queue is replayed through the normal API, so the `game`
  function re-checks and awards everything. 429/5xx/busy and "sign-in still refreshing" keep the queue and retry; anything
  the server refuses is dropped and reported (`SyncNotes`). Flushes on reconnect, on focus, every 30 s while work waits, and
  before reads. Before any request it confirms the account session is ready (`ensureSession`), because supabase-js reports
  "no session" while it retries a token refresh after reconnecting. Sign-out clears the cached copy but keeps unsynced work.
- **Offline start-up**: a member who was signed in on the device opens their account offline (or after 8 s without an
  answer from the auth server) instead of the "account didn't open" screen.
- **Cross-device**: `PlayerProvider` reloads from the account when the tab comes back into view, when the connection returns,
  and after a sync. HUD chip `SyncChip`: Offline / N waiting to sync (tap to sync) / Syncing…; the avatar's status dot turns grey offline.
- **Mobile Code Arena** (< 768px): `SegmentedTabs` Code / Preview / Console, all kept mounted (the preview keeps running);
  Run switches to the preview; console errors badge; other tools in an *Options* bottom sheet (`Dialog sheet`).
  `RunnerPreview` gained `view` and `onErrorCount`. Tablets (768–1023px): editor and preview side by side.
- **Mission/boss workspaces on phones**: Task / Code / Preview tabs; Run stays reachable from every tab; a failed run shows Task.
- **Touch editor** (`CodeEditor` on coarse pointers): coding key bar (keeps the keyboard open), 16px font (no iOS zoom).
- Fix found by the member e2e (Phase 7 bug): quiz-only missions sent `files: null`, which `game_commit` stored as a JSON
  null that the submissions check refuses (500). The handler now leaves `files` out. **Needs the `game` function redeployed.**

**Verified**
- Unit tests 157 (SyncingRepository 11: pass-through, offline queue with local rewards, same rules offline, FIFO replay with
  server rewards, retry-later, sign-in refreshing never drops work, refused work reported, drafts/settings coalescing,
  offline project edit, first-visit-online requirement, sign-out keeps the queue; game function: no `files` key without code).
  typecheck, oxlint (no new warnings), build. Main chunk 192 KB gzip; supabase-js still lazy (guest boot doesn't load it).
- **Guest offline** (production build, Chromium): page controlled by the service worker; offline: dashboard, a mission,
  the Arena with Monaco and Settings all work; no errors.
- **Member offline e2e** (production build + local Supabase stack, iPhone 13 profile), 17/17: sign in, create a character,
  clear a mission online (server 50 XP) → offline: clear the next mission on the phone tabs, reward screen says it is saved on
  the device, HUD "Offline · waiting to sync", nothing reaches the server → reload offline with an expired access token: the
  account opens from the device copy → reconnect: the queue syncs, the server awards the mission (125 XP, submission
  "awarded"), chip clears, queue empty → a second (desktop) device shows the account's coins, and refreshes when it regains
  focus after the phone clears another mission (30 → 70). No page errors.
- Phase 7 account e2e re-run after the changes: 28/28. `/__verify`: 49 exercises, 0 failing.
- Screenshots (iPhone 13, iPad portrait/landscape): Arena tabs, key bar, Options sheet, mission tabs, tablet side-by-side.

**Known limitations**
- Offline play needs one online visit first (to cache the app and, for accounts, the account's data).
- Copilot, sign-in/sign-up, creating/duplicating/deleting projects and resetting the account need a connection.
- If two devices clear the same mission while one is offline, the later sync is practice (no double XP), as designed.
- iOS: no install prompt API; the steps are shown instead. Safari may evict offline data after weeks without use.

## Phase 9: Testing, quality & deployment ✅ verified locally (2026-12-17). Vercel deploy is the owner's step.
**Built**
- **E2E suite in the repo** (`tests/e2e/`, `playwright.config.ts`, `npm run test:e2e`): 18 tests × desktop + phone = 35
  runs (1 desktop skip for a phone-only test). Builds without Supabase settings (`build:e2e`), serves `dist-e2e` with the
  Vercel headers (`scripts/serve-dist.mjs`). Specs: missions/XP/unlocking, sandbox + header security, Copilot without a
  server, layout (15 screens, no sideways scroll), offline, error screens, axe accessibility, performance budget.
  `tests/backend/game-api.mjs` (local stack only) is the backend API check from Phase 7, now in the repo.
- **Error handling** (`features/errors/`): route `errorElement` inside the app shell (and one at the root), `RootErrorBoundary`
  around the providers. A failed code-chunk load (new deploy or offline) reloads once per minute at most, then shows a
  recoverable screen (Reload / Dashboard) with a learner-facing message; stack traces in development only.
- **Hosting config**: `vercel.json` (SPA rewrite, CSP and security headers, immutable `/assets`, no-cache for `sw.js`,
  workbox, `index.html` and the manifest). Deploy guide `docs/DEPLOY.md`.
- **Accessibility fixes from the axe audit**: the HUD search button's name now matches its text (and declares Ctrl/⌘+K);
  mission cards are named by their visible content (plus a hidden "Mission N:"); world-map labels are drawn outside the
  island buttons (hidden from assistive tech, clicks pass through); the touch key bar's Tab key is "Tab (indent)";
  scrollable code blocks (Cyber, quizzes, lessons, Copilot answers) are keyboard-focusable.
- Tooling: `@playwright/test` 1.63 (matches the preinstalled Chromium), `@axe-core/playwright` (playwright-core pinned to
  1.63 via `overrides`), `tests/tsconfig.json` in the type-check build, Vitest ignores `tests/e2e`.

**Verified** (full matrix in `docs/VERIFICATION.md`)
- Unit 159/159; typecheck; lint (0 errors, 15 existing warnings); build (main 200 KB gzip, precache 80 entries / 2.8 MB).
- E2E 35/35 passed: axe WCAG 2.2 AA 0 violations on 15 screens + onboarding (desktop + phone); no CSP violations or
  console errors on 11 screens incl. the Arena with Monaco; sandbox isolation probes; first-load JS 610 KB raw / 4 files,
  no Monaco/Supabase/Copilot code on first load.
- Local Supabase stack: RLS suite passed; backend API 30/30; account browser flow 28/28; member offline 17/17.
  `/__verify`: 49 exercises, 0 failing.

**Not verified yet**: the Vercel deploy itself (owner's account), the owner's live-account mission clears, Safari/Firefox
and real devices, a manual screen-reader pass.

## Exact next steps
1. Done 2026-12-23: the owner deployed to Vercel (own account; `vercel.json` header patterns simplified by the owner in
   1ea25ca so Vercel accepts them) and reports the site works. Confirm the Vercel address is in Supabase Auth's Site URL
   and Redirect URLs, and run the six live checks at the end of `docs/DEPLOY.md`.
2. Owner: while signed in, create a character and clear Foundation Forest missions 1–3 on the live account.
3. After the deploy: run Lighthouse on the live URL and record the scores in `docs/VERIFICATION.md`; try Safari on an iPhone.
4. All nine phases of the master plan are built. Next work comes from `TODO.md` → Improvements (owner to prioritise).
