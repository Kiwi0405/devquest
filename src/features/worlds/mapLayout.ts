import type { WorldId } from '@/curriculum/types'

/** Hand-placed territory layout on a 1600×1000 map canvas. The road snakes without crossing itself. */
export const MAP_W = 1600
export const MAP_H = 1000

export interface Territory {
  cx: number
  cy: number
  rx: number
  ry: number
  seed: number
}

export const TERRITORIES: Record<WorldId, Territory> = {
  forest: { cx: 240, cy: 790, rx: 185, ry: 140, seed: 3 },
  city: { cx: 650, cy: 600, rx: 195, ry: 135, seed: 7 },
  kingdom: { cx: 400, cy: 270, rx: 185, ry: 130, seed: 11 },
  underground: { cx: 900, cy: 260, rx: 190, ry: 130, seed: 5 },
  cyber: { cx: 1200, cy: 600, rx: 190, ry: 140, seed: 9 },
  galaxy: { cx: 1420, cy: 210, rx: 160, ry: 125, seed: 13 },
}

function rand(seed: number) {
  let x = seed * 9301 + 49297
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

/** Organic island outline: jittered ellipse smoothed with Catmull-Rom → cubic Bézier. */
export function islandPath(t: Territory, points = 12): string {
  const r = rand(t.seed)
  const pts = Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2
    const k = 0.86 + r() * 0.2
    return [t.cx + Math.cos(a) * t.rx * k, t.cy + Math.sin(a) * t.ry * k] as const
  })
  const p = (i: number) => pts[(i + points) % points]
  let d = `M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`
  for (let i = 0; i < points; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d + ' Z'
}

/**
 * Chapter checkpoints along the lower arc of the island, ordered so the last chapter
 * sits on the side nearest the boss lair (the way out to the next world).
 */
export function checkpointPositions(t: Territory, count: number, toward?: Territory): Array<{ x: number; y: number }> {
  const leftToRight = !toward || toward.cx >= t.cx
  return Array.from({ length: count }, (_, i) => {
    const f = i / Math.max(count - 1, 1)
    const a = (150 - (leftToRight ? f : 1 - f) * 120) * (Math.PI / 180) // 150° (left) → 30° (right), through the bottom
    return { x: t.cx + Math.cos(a) * t.rx * 0.66, y: t.cy + Math.sin(a) * t.ry * 0.55 }
  })
}

/** Boss lair sits on the island's rim, facing the next world. */
export function bossPosition(t: Territory, toward?: Territory): { x: number; y: number } {
  if (!toward) return { x: t.cx, y: t.cy - t.ry * 0.62 }
  const a = Math.atan2(toward.cy - t.cy, toward.cx - t.cx)
  return { x: t.cx + Math.cos(a) * t.rx * 0.7, y: t.cy + Math.sin(a) * t.ry * 0.7 }
}

export function roadPath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const dx = b.x - a.x
  const dy = b.y - a.y
  // Bend perpendicular to the segment for a gentle S-curve.
  const cx = mx - dy * 0.18
  const cy = my + dx * 0.18
  return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`
}
