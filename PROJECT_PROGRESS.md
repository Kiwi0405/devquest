# DevQuest: project progress

**Current phase:** Phase 2 (Dashboard & World Map): ✅ complete and verified, 2026-12-15
**Next phase:** Phase 3 (Curriculum & Game Engine)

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

## Exact next steps (Phase 3: Curriculum & Game Engine)
1. Mission content model: steps (concept → example → exercise → quiz → challenge) with typed check definitions.
2. Write full lesson content for Foundation Forest chapter 1–2 first; a mission player route `/missions/:id`.
3. Game engine (`game/engine.ts`): pure `applyMissionResult(state, result)` → XP/coin ledger entries, achievements,
   streak update, unlocks; repository `recordMissionResult` (local now, server-verified in Phase 7).
4. Quiz engine (port the CodeMaster ideas: unseen first, retry wrong answers).
5. Skill tree (skills granted only by passed practical checks), daily quests, reward animations and toasts.
6. Missions page (`/missions`), Achievements page, Skill Tree page.
