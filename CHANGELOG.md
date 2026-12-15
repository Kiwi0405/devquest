# Changelog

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
