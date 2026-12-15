# DevQuest: project progress

**Current phase:** Phase 1 (Design Foundation): ✅ complete and verified, 2026-12-15
**Next phase:** Phase 2 (Dashboard & World Map)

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

## Exact next steps (Phase 2)
1. Define world metadata (`src/curriculum/worlds.ts`): six worlds with id, name, environment, palette, topics, boss, unlock rule.
2. Build the World Map: a hand-composed SVG territory map with glowing paths, locked/unlocked states, player marker
   (avatar), boss nodes and per-world progress, pan/zoom on touch. Not cards.
3. Developer Profile page: avatar, nickname, rank, level, XP, coins, stats (real values from the save).
4. Dashboard: Continue Learning card + current world from real progress state.
