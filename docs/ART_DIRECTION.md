# DevQuest art direction

Derived from the owner's inspiration board (2026-12-15): a neon cyberpunk portrait with magenta/cyan lighting,
a stylised 3D forest boss with glowing green and ember eyes, a purple gaming dashboard, a circular neon developer
avatar with holographic code panels, and a dark IDE with magenta/cyan syntax. These are mood references only:
nothing is traced or copied.

## Rules
- **Palette:** purple leads (active nav, primary buttons, rank tags); cyan marks progress and focus; magenta
  (`neon-pink`) is reserved for rim light and glows; green = success; orange = coins and streaks; red = bosses and danger.
- **Lighting:** a magenta key light from the left and a cyan rim light from the right, on portraits and hero art.
- **Type ("Tactical Cyberpunk", 2026-12-23):** big upright uppercase Rajdhani for world and hero titles (`.title-hero`),
  uppercase tracked panel headings (`.panel-title`), slanted tags (`.tag-slant`); Inter for body text; IBM Plex Mono for
  code and HUD labels. (Earlier: italic Poppins + JetBrains Mono.)
- **Surfaces:** glass panels on near-black navy; glow only for active, focus and reward states.

## Current assets (all original vector art, in code)
- `public/characters/*.webp`: the ten illustrated portraits (owner-supplied). `features/characters/CharacterAvatar.tsx`: frames them, with ten vector portraits as fallback; variants `portrait | head | ring`; backdrops `scene | plain | none`; tier 0–4 evolution.
- `features/worlds/WorldScene.tsx`: six environments (forest guardian, neon city, floating crystal kingdom, server
  catacombs, security ops hex grid, orbital station).
- Dev gallery: `npm run dev`, then open `/__gallery` (not included in production builds).

## Illustrated portraits (owner-generated)
The owner chose painted, semi-realistic portraits (references 2026-12-16), generated in their own image tool from the
prompts in `docs/CHARACTER_PORTRAITS.md` and sent to Claude to wire in. Images are square 1024×1024 WebP at
`public/characters/<id>.webp` with `portraitUrl: '/characters/<id>.webp'` on the character. No ring or frame in the
image: the app draws it. If an image is missing or fails to load, the vector portrait is used.

## Code Arena theme (Phase 4)
Monaco theme tokens are defined in `index.css` (`--color-code-*`): navy `#0a0e1f` background, magenta keywords,
cyan functions, green strings, violet types, orange numbers, muted blue-grey comments.
