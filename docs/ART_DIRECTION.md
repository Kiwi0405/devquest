# DevQuest art direction

Derived from the owner's inspiration board (2026-12-15): a neon cyberpunk portrait with magenta/cyan lighting,
a stylised 3D forest boss with glowing green and ember eyes, a purple gaming dashboard, a circular neon developer
avatar with holographic code panels, and a dark IDE with magenta/cyan syntax. These are mood references only:
nothing is traced or copied.

## Rules
- **Palette:** purple leads (active nav, primary buttons, rank tags); cyan marks progress and focus; magenta
  (`neon-pink`) is reserved for rim light and glows; green = success; orange = coins and streaks; red = bosses and danger.
- **Lighting:** a magenta key light from the left and a cyan rim light from the right, on portraits and hero art.
- **Type:** big italic uppercase Space Grotesk for world and hero titles (`.title-hero`), uppercase tracked panel
  headings (`.panel-title`), slanted tags (`.tag-slant`).
- **Surfaces:** glass panels on near-black navy; glow only for active, focus and reward states.

## Current assets (all original vector art, in code)
- `features/characters/CharacterAvatar.tsx`: ten portraits; variants `portrait | head | ring`; backdrops `scene | plain | none`; tier 0–4 evolution.
- `features/worlds/WorldScene.tsx`: six environments (forest guardian, neon city, floating crystal kingdom, server
  catacombs, security ops hex grid, orbital station).
- Dev gallery: `npm run dev`, then open `/__gallery` (not included in production builds).

## Upgrading to illustrated portraits (optional)
Vector portraits can't reach the painterly finish of the inspiration image. To upgrade one, put a 1024×1229 (5:6) WebP at
`public/characters/<id>.webp` and set `portraitUrl: '/characters/<id>.webp'` on the character. If the image fails to load,
the vector portrait is used. Only use images you have the rights to.

Prompt template for an image model (keep it consistent across all ten characters):
> Original character portrait, semi-realistic digital painting, head and shoulders, 5:6. A futuristic web developer named
> {name}, {title}: {appearance from characters.ts}. Neon cyberpunk night city behind, out-of-focus magenta light bars on
> the left, cyan on the right, faint holographic code panels. Strong magenta key light and cyan rim light, high contrast,
> deep navy shadows. Tall-collared techwear jacket with glowing {accent} trim. Confident, approachable expression. No text, no logos.

## Code Arena theme (Phase 4)
Monaco theme tokens are defined in `index.css` (`--color-code-*`): navy `#0a0e1f` background, magenta keywords,
cyan functions, green strings, violet types, orange numbers, muted blue-grey comments.
