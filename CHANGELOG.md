# Changelog

## 0.9.1 — 2026-12-23 · New typography: "Tactical Cyberpunk"
- Headings now use **Rajdhani**, body text **Inter**, and code and HUD labels **IBM Plex Mono** (also in the code editor
  and on the world map). All three are stored with the app, so they work offline too.
- Hero and world titles are upright now (Rajdhani has no italic); panel headings and badges are slightly larger to match.

## 0.9.0 — 2026-12-17 · Phase 9: Testing, quality & deployment
- **Ready to go online**: DevQuest can be deployed to Vercel for free with one import; deep links work, and every page is
  served with strict security headers (a Content Security Policy, no framing, no MIME sniffing). Guide: `docs/DEPLOY.md`.
- **Friendlier errors**: if a screen fails to load (for example right after an update, or offline before it was saved on
  the device), DevQuest refreshes once and otherwise shows a clear message with *Reload* and *Dashboard*, instead of a blank page.
  The rest of the app keeps working.
- **Accessibility**: every screen passes an automated WCAG 2.2 AA audit on desktop and phone. Screen readers now hear the
  same names you see on mission cards, world-map islands, the search button and the touch key bar, and code samples that
  scroll sideways can be scrolled with the keyboard.
- **Tested end to end**: an automated browser test suite now plays missions, checks XP and unlocking, the code sandbox's
  isolation, offline mode, phone layouts, errors and load size on every run. Results: `docs/VERIFICATION.md`.

## 0.8.0 — 2026-12-17 · Phase 8: Mobile & PWA
- **Install DevQuest as an app** on Android, iPhone/iPad, Windows, macOS and Chromebooks. It opens full-screen from your
  home screen or dock, with shortcuts to Missions, the Code Arena and the World Map. Settings → *Install & offline* shows how
  on each browser, and phones get a small one-time suggestion on the dashboard.
- **Works offline**: after your first visit, the whole app, every mission, quiz, lab and boss, and the Code Arena open without
  a connection. Code checks and previews run on your device anyway. Copilot needs the internet.
- **Accounts sync when you're back online**: clear missions with no connection and DevQuest saves the result on your device,
  then sends it when the connection returns. The server still checks every result and awards the XP itself. Drafts, project
  edits and settings sync the same way. The top bar shows *Offline* or *N waiting to sync*, and if the server refuses
  something (say, a mission was already cleared on another device) you're told what happened.
- **Cross-device**: open DevQuest on another device or come back to the tab and it shows the latest progress from your account.
- **Mobile Code Arena**: on phones the editor, the preview and the console are thumb-sized tabs (Run jumps to the preview,
  errors show as a badge), and the rest of the tools live in an *Options* sheet. Tablets show the editor and preview side by side.
- **Touch coding**: a key bar for the symbols that are slow to type on a phone (Tab, < > / = " ' { } ( ) [ ] ; : . # -), and
  a 16px code font so phones no longer zoom into the editor.
- Mission and boss workspaces on phones use *Task / Code / Preview* tabs; a failed check run shows you which objectives are missing.
- When a new version is published, DevQuest offers to reload instead of changing under you.
- Fix: clearing a quiz-only mission while signed in no longer fails to save (the game function needs redeploying; see TODO).

## 0.7.0 — 2026-12-17 · Phase 7: Backend & user accounts
- **Accounts**: create an account with email and password, sign in on any device, reset a forgotten password, change it
  from the new **Account** page. Playing as a guest still works exactly as before.
- **Bring your guest save**: after you sign up, DevQuest offers to move your character, cleared missions and Code Arena
  projects into the account. The server replays your clears through the game rules and awards the XP itself.
- **Server-awarded progress**: for accounts, XP, coins, achievements, skills, streaks and daily quests are awarded only by
  DevQuest's server after it checks the game rules, and every award is recorded in a ledger. They can't be edited from the browser.
- Your projects, mission drafts and passing code are saved to your account.
- **Copilot remembers**: each mission, boss, Arena project and cyber case keeps its Copilot conversation, so you can pick it
  up later. Clearing the chat also clears the saved history.
- Fix: defeating Rogue Signal now announces both worlds it opens, Framework Kingdom and Cyber Defense HQ.

## 0.6.0 — 2026-12-17 · Phase 6: Cyber Defense HQ
- New world: **Cyber Defense HQ**, open after you defeat Rogue Signal in JavaScript City. 15 missions across 7 chapters teach
  you to find and fix real vulnerabilities (XSS, SQL injection, validation, sessions, CSRF, password hashing, access control,
  HTTPS and security headers, CORS and rate limits, secrets, dependencies, backups and WordPress hardening).
- Every lab is an isolated, offline training app, and the checks attack your fix to prove it works. SQL labs use a practice
  database inside the sandbox.
- Boss battle: **Breach Phantom**. Investigate NeonBank, a deliberately vulnerable training bank, report all six flaws and patch them.
- The **Cyber Defense Center** (sidebar → Cyber Defense) shows your security score, the threat level, every incident as a case
  file, and a vulnerable-vs-secure code reference you unlock as you resolve cases. Copilot can explain any comparison.

## 0.5.1 — 2026-12-17 · Copilot goes live
- Copilot is live on DevQuest's own Supabase project with a free Gemini key.
- When Google's main free model is busy, Copilot automatically answers with the lighter Flash-Lite model instead of failing.

## 0.5.0 — 2026-12-16 · Phase 5: DEVQUEST COPILOT
- Copilot is a side panel (bottom sheet on phones) in missions, boss battles and the Code Arena. It can explain, debug from
  your failing checks and console, review code, give a small hint, or answer questions, with the answer streamed live.
  Boss battles only get guidance, never solutions.
- It runs through DevQuest's own Supabase Edge Function on a free AI tier (Gemini or Groq). The key stays server-side.
  Per-learner daily and per-minute limits, plus a global daily cap, keep the cost at $0.
- Using Copilot marks a clear as "with help". XP is never reduced.
- Until the owner connects an AI key, Copilot says so plainly; everything else works as before.

## 0.4.0 — 2026-12-16 · Phase 4: Code Arena + JavaScript City
- JavaScript runs in an isolated, offline sandbox (`allow-scripts` only, CSP, nonce'd messages) with a live console,
  script.js line numbers, an infinite-loop guard and a practice City API behind `fetch`.
- Monaco (VS Code's editor) on desktop: lazy-loaded, themed, Emmet `!` boilerplate, Ctrl/Cmd+Enter to run, error squiggles.
- JavaScript City is playable: 15 missions and the Rogue Signal boss, all checked by automated in-sandbox tests.
- Code Arena: autosaved scratchpad, 4 templates, auto-run toggle, save as project. My Projects: create, rename, duplicate, delete.

## 0.3.2 — 2026-12-16 · Illustrated character portraits
- All ten characters now use the owner's illustrated, painted neon-city portraits (`public/characters/*.webp`, 1024², ~50 KB each).
- Image portraits get the same pink→purple→cyan neon ring, zoomed face crops for rings and HUD icons, and rank-tier
  effects layered on top (accent edge, glow, HUD corners, inner rings). The vector portraits remain as the fallback.

## 0.3.1 — 2026-12-16 · Typography + editor boilerplate
- Typography switched to Poppins for headings and body (owner request); JetBrains Mono stays for code and HUD labels.
- Code editor: VS Code-style Emmet boilerplate. Type `!` (or `html:5`) on an empty line and press Tab or Enter to insert
  the HTML5 skeleton; a suggestion popup previews it, Esc dismisses. Enter keeps indentation, Shift+Tab unindents.

## 0.3.0 — 2026-12-15 · Phase 3: Curriculum & Game Engine
- Foundation Forest is playable: 19 missions (lessons, challenges, quizzes, debugging) and the Thornroot Warden boss.
- Safe HTML/CSS evaluator: script-free sandboxed iframe + CSP, DOM/computed-style checks at phone and desktop widths, WCAG contrast.
- Pure game engine: XP on first clear, assisted/independent tracking without penalty, streaks, daily quests, achievements
  with coins, skills proven by practical missions, level/rank events, world unlock on boss defeat, XP/coin ledger.
- Mission player, boss battle, Missions, Achievements and Skill Tree pages; reward toasts; per-step drafts; dashboard quests.
- Dev-only content verifier (`/__verify`): every solution passes, every starter fails.
- `npm run build:preview`: a hash-routed, relative-path build for single-host previews (published as a private Claude
  artifact for play-testing). Falls back to in-memory saves, with a notice, if the browser blocks storage.

## 0.2.0 — 2026-12-15 · Design revision + Phase 2: Dashboard & World Map
- Design aligned to the owner's inspiration board: purple-led accents, magenta rim light, hero/panel type treatments,
  rebuilt neon-lit portraits with a ring medallion variant, restyled sidebar and HUD. Brief in docs/ART_DIRECTION.md.
- Six-world curriculum roadmap; Foundation Forest mission outlines; progress rules (unlock by boss only) with tests.
- Original illustrated world scenes; interactive pan/zoom World Map; world detail pages with mission briefings.
- Dashboard rebuilt on the reference layout; Developer Profile page; activity log; achievements catalogue.
- Route-level code splitting; dev-only art gallery at /__gallery.

## 0.1.0 — 2026-12-15 · Phase 1: Design foundation
- New Vite + React 19 + TypeScript + Tailwind 4 app replacing the earlier single-file "CodeMaster Academy" prototype (ideas kept, code not reused).
- Neon cyberpunk design system with tokens, glass/HUD components and self-hosted fonts.
- Ten original SVG characters with five cosmetic rank tiers.
- Cinematic onboarding, app shell (sidebar, HUD, mobile bottom nav, command palette, notifications), Settings.
- Decision: persistence behind a `Repository` interface; device-local now, Supabase (dedicated project) in Phase 7.
- Decision: XP/coins are never client-writable; server-awarded from Phase 7.
- Decision: user code will run only in sandboxed iframes; AI calls only via server-side functions.
