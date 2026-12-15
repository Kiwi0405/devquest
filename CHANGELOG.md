# Changelog

## 0.1.0 — 2026-12-15 · Phase 1: Design foundation
- New Vite + React 19 + TypeScript + Tailwind 4 app replacing the earlier single-file "CodeMaster Academy" prototype (ideas kept, code not reused).
- Neon cyberpunk design system with tokens, glass/HUD components and self-hosted fonts.
- Ten original SVG characters with five cosmetic rank tiers.
- Cinematic onboarding, app shell (sidebar, HUD, mobile bottom nav, command palette, notifications), Settings.
- Decision: persistence behind a `Repository` interface; device-local now, Supabase (dedicated project) in Phase 7.
- Decision: XP/coins are never client-writable; server-awarded from Phase 7.
- Decision: user code will run only in sandboxed iframes; AI calls only via server-side functions.
