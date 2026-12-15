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
  features/       vertical slices: characters/, onboarding/, player/ (PlayerContext), later: map/, missions/, arena/, copilot/, cyber/
  game/           pure game-engine logic (levels, ranks; later XP rules, unlocks, achievements). No React, no I/O. Must be unit-tested.
  curriculum/     (Phase 3) worlds → chapters → missions as typed data + seed generator for SQL
  data/           Repository interface + implementations. UI never touches storage directly.
  lib/            small helpers (cn, validation, time)
  pages/          route-level screens that are not a feature slice
```
- **Persistence boundary:** all reads/writes go through `data/repository.ts`. `LocalRepository` (device storage) exists for
  pre-account use and as the offline cache. `SupabaseRepository` (Phase 7) becomes the source of truth.
- **Anti-cheat:** the client never sets XP/coins. `ProfilePatch` only allows cosmetic fields. From Phase 7, XP is awarded only by
  server-side functions that verify the submission; `xp_transactions`/`coin_transactions` are append-only ledgers.
- **Code execution (Phase 4):** user code runs only in a browser `<iframe sandbox="allow-scripts">` (no `allow-same-origin`) via
  `srcdoc`, talking to the app via `postMessage`. Never run user code on the app server.
- **AI (Phase 5):** browser → Supabase Edge Function → LLM API with streaming. API keys live only in Edge Function secrets.
  Per-user rate limits and usage records in the DB. Assisted vs independent completion is tracked, never penalised.
- **Supabase:** DevQuest must use its **own dedicated Supabase project**. The existing "Team Grolify Project" is a production
  CRM and must never be touched by DevQuest work.

## Design system (Neon Cyberpunk RPG)
Tokens live in `src/index.css` under `@theme`. Never hardcode hex values in components; use the token classes.
| Token | Value | Use |
|---|---|---|
| `void` / `night` / `deep` | #080A12 / #0C1020 / #10172B | backgrounds |
| `surface` / `raised` | #151D31 / #1B2540 | cards, elevated panels |
| `neon-cyan` | #00E5FF | primary action, focus, active nav |
| `neon-purple` | #985EFF | rank, rare, AI |
| `neon-blue` | #477BFF | secondary accent |
| `neon-green` | #A3FF66 | success, completed |
| `neon-orange` | #FFAA48 | coins, streaks, warnings |
| `neon-red` | #FF4B64 | danger, bosses, vulnerabilities |
| `ink` / `dim` / `faint` | text: primary / secondary / decorative-only |

Fonts: Space Grotesk (`font-display`, headings), Inter (`font-sans`, body), JetBrains Mono (`font-mono`, code, HUD labels). Self-hosted via @fontsource for offline/PWA.
Surfaces: `.panel` (glass), `.panel-raised`, `.hud-cut` (cut-corner frame), `.eyebrow` (mono label), `.grid-bg`.
Rules: controlled glow (focus/active/rewards only), AA contrast minimum (use `dim` not `faint` for real information),
respect `prefers-reduced-motion` + in-app "Reduce motion", mobile-specific patterns (bottom nav, bottom sheets), never just shrink desktop.
Characters: original layered-SVG portraits in `features/characters/CharacterAvatar.tsx`; `tier` 0–4 adds cosmetic evolution.

## Conventions
- TypeScript strict. Path alias `@/` → `src/`. Functional components, named exports.
- Every interactive element works or is explicitly disabled with a reason. No dead buttons, no fake data.
  Unbuilt screens render `InDevelopmentPage` saying which phase ships them.
- Every async UI has loading, empty, success and error states.
- Validate input at the UI **and** in the repository (and later DB constraints). Shared rules live in `lib/validation.ts`.
- Pure logic gets Vitest tests next to the file (`*.test.ts`). Run `npm test`, `npm run typecheck`, `npm run build` before committing.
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
```
