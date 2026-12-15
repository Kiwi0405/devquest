import { useId } from 'react'
import type { WorldId } from '@/curriculum/types'
import { cn } from '@/lib/cn'

/**
 * Original illustrated environment for each world (viewBox 320×180). Used for hero
 * banners, map territories and thumbnails. `locked` desaturates and darkens the scene.
 */
interface Props {
  world: WorldId
  className?: string
  locked?: boolean
  /** Crop behaviour when the box is not 16:9. */
  fit?: 'cover' | 'contain'
  title?: string
  /** Position when nested inside another <svg> (the World Map). */
  frame?: { x: number; y: number; width: number; height: number }
}

export function WorldScene({ world, className, locked, fit = 'cover', title, frame }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `${n}-${uid}`
  const Scene = SCENES[world]
  return (
    <svg
      viewBox="0 0 320 180"
      {...frame}
      preserveAspectRatio={fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet'}
      className={cn('block', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={id('blur')}><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={id('mute')}><feColorMatrix type="saturate" values="0.15" /></filter>
      </defs>
      <g filter={locked ? `url(#${id('mute')})` : undefined} opacity={locked ? 0.55 : 1}>
        <Scene id={id} />
      </g>
    </svg>
  )
}

type SceneProps = { id: (n: string) => string }

function rand(seed: number) {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

function Stars({ n, seed, color = '#fff', maxY = 120 }: { n: number; seed: number; color?: string; maxY?: number }) {
  const r = rand(seed)
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={r() * 320} cy={r() * maxY} r={r() * 0.9 + 0.2} opacity={r() * 0.7 + 0.2} />
      ))}
    </g>
  )
}

function Forest({ id }: SceneProps) {
  const r = rand(11)
  return (
    <g>
      <defs>
        <linearGradient id={id('fsky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#03191c" />
          <stop offset="0.6" stopColor="#0a2b26" />
          <stop offset="1" stopColor="#061410" />
        </linearGradient>
        <radialGradient id={id('fcore')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#5dff7a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#1aff6a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('fground')} cx="50%" cy="0%" r="70%">
          <stop offset="0" stopColor="#7dff4f" stopOpacity="0.55" />
          <stop offset="1" stopColor="#123a12" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('fsky')})`} />
      {/* Far canopy */}
      <path d="M0,70 C30,40 50,62 70,44 C92,24 110,52 130,36 C150,22 170,40 190,30 C214,18 236,46 256,34 C280,20 300,44 320,36 L320,180 L0,180 Z" fill="#0b3a31" opacity="0.6" />
      {/* Guardian body */}
      <g>
        <path d="M160,20 C120,22 104,48 100,72 C70,66 50,80 40,104 C62,96 80,98 92,108 C86,128 88,150 98,172 L222,172 C232,150 234,128 228,108 C240,98 258,96 280,104 C270,80 250,66 220,72 C216,48 200,22 160,20 Z" fill="#14313a" />
        <path d="M118,40 C100,26 88,10 70,6 M202,40 C220,26 232,10 250,6 M108,58 C80,46 64,30 50,30 M212,58 C240,46 256,30 270,30" stroke="#1d4450" strokeWidth="8" strokeLinecap="round" fill="none" />
        {/* Glowing chest and cracks */}
        <ellipse cx="160" cy="118" rx="44" ry="46" fill={`url(#${id('fcore')})`} filter={`url(#${id('blur')})`} />
        <path d="M160,84 C150,100 152,116 146,134 M160,84 C170,102 168,118 176,138 M138,104 C146,112 150,124 148,150 M182,104 C174,114 172,128 174,152" stroke="#8cff6a" strokeWidth="2.2" fill="none" filter={`url(#${id('glow')})`} />
        <path d="M144,88 Q160,98 176,88 L172,104 Q160,110 148,104 Z" fill="#0b1c1e" />
        {[144, 151, 158, 165, 172].map((x) => <path key={x} d={`M${x},100 l2,6 l2,-6`} fill="#cfe8d0" />)}
        {/* Four ember eyes */}
        <g filter={`url(#${id('glow')})`} fill="#ff6a1a">
          <ellipse cx="146" cy="62" rx="4" ry="3" /><ellipse cx="174" cy="62" rx="4" ry="3" />
          <ellipse cx="140" cy="72" rx="3.4" ry="2.6" /><ellipse cx="180" cy="72" rx="3.4" ry="2.6" />
        </g>
        <path d="M150,40 L160,14 L170,40" fill="#5dff7a" opacity="0.8" filter={`url(#${id('glow')})`} />
      </g>
      {/* Side trees */}
      <path d="M0,180 L0,60 C10,64 18,70 22,90 C26,120 24,150 30,180 Z" fill="#0a1f1c" />
      <path d="M320,180 L320,54 C306,62 298,74 296,96 C294,126 300,150 292,180 Z" fill="#0a1f1c" />
      <path d="M24,92 C40,100 50,110 54,130" stroke="#7dff4f" strokeOpacity="0.5" strokeWidth="1.4" fill="none" filter={`url(#${id('glow')})`} />
      <path d="M296,100 C280,108 270,120 268,140" stroke="#7dff4f" strokeOpacity="0.5" strokeWidth="1.4" fill="none" filter={`url(#${id('glow')})`} />
      {/* Ground */}
      <path d="M0,150 C60,140 120,148 160,146 C210,144 260,138 320,148 L320,180 L0,180 Z" fill="#163d14" />
      <ellipse cx="170" cy="160" rx="140" ry="22" fill={`url(#${id('fground')})`} />
      {/* Tiny hero facing the guardian */}
      <g transform="translate(150 150)">
        <path d="M0,0 L3,-14 L7,-14 L10,0 Z" fill="#1b1830" />
        <circle cx="5" cy="-17" r="3.2" fill="#1b1830" />
        <path d="M2,-10 L-2,-4" stroke="#00e5ff" strokeWidth="1.2" filter={`url(#${id('glow')})`} />
      </g>
      {/* Fireflies */}
      <g fill="#c9ff8a" filter={`url(#${id('glow')})`}>
        {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={r() * 320} cy={40 + r() * 120} r={r() * 0.9 + 0.4} opacity={0.4 + r() * 0.6} />)}
      </g>
    </g>
  )
}

function City({ id }: SceneProps) {
  const r = rand(23)
  const layer = (seed: number, base: number, color: string, windows: boolean) => {
    const rr = rand(seed)
    let x = -6
    const out = []
    while (x < 330) {
      const w = 14 + rr() * 22
      const h = base + rr() * 70
      out.push(
        <g key={x}>
          <rect x={x} y={180 - h} width={w} height={h} fill={color} />
          {rr() > 0.6 && <rect x={x + w / 2 - 0.5} y={180 - h - 10} width="1" height="10" fill={color} />}
          {windows && Array.from({ length: Math.floor(h / 7) }, (_, j) =>
            Array.from({ length: Math.floor(w / 5) }, (_, k) => (rr() > 0.62 ? <rect key={`${j}-${k}`} x={x + 2 + k * 5} y={184 - h + j * 7} width="2" height="2.4" fill={rr() > 0.5 ? '#ff4fd8' : '#00e5ff'} opacity={0.4 + rr() * 0.5} /> : null)),
          )}
        </g>,
      )
      x += w + 1
    }
    return out
  }
  return (
    <g>
      <defs>
        <linearGradient id={id('csky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14082e" />
          <stop offset="0.55" stopColor="#3a1250" />
          <stop offset="1" stopColor="#ff4fd8" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('csky')})`} />
      <Stars n={40} seed={4} maxY={80} />
      <circle cx="232" cy="52" r="30" fill="#ff7ae3" opacity="0.85" filter={`url(#${id('blur')})`} />
      <circle cx="232" cy="52" r="24" fill="#ffb3f0" opacity="0.9" />
      <g opacity="0.55">{layer(5, 50, '#2a1040', false)}</g>
      <g>{layer(9, 30, '#120a24', true)}</g>
      {/* Neon signs */}
      <g filter={`url(#${id('glow')})`}>
        <rect x="48" y="92" width="22" height="8" rx="1.5" fill="none" stroke="#00e5ff" strokeWidth="1.2" />
        <path d="M52,96 h14" stroke="#00e5ff" strokeWidth="1" />
        <rect x="214" y="104" width="8" height="26" rx="1.5" fill="none" stroke="#ff4fd8" strokeWidth="1.2" />
        <text x="96" y="118" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#ff4fd8">{'{ }'}</text>
      </g>
      {/* Light trails */}
      <g strokeLinecap="round" filter={`url(#${id('glow')})`}>
        <path d="M-10,150 C80,140 180,146 330,132" stroke="#00e5ff" strokeWidth="1.2" opacity="0.8" fill="none" />
        <path d="M-10,158 C90,150 200,154 330,142" stroke="#ff4fd8" strokeWidth="1.2" opacity="0.8" fill="none" />
      </g>
      <g fill="#fff">{Array.from({ length: 4 }, (_, i) => <rect key={i} x={40 + r() * 240} y={40 + r() * 40} width="6" height="1.4" rx="0.7" opacity="0.7" />)}</g>
    </g>
  )
}

function Kingdom({ id }: SceneProps) {
  const island = (x: number, y: number, s: number, towers: number[]) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-40,0 L40,0 C34,16 20,34 0,48 C-20,34 -34,16 -40,0 Z" fill="#1a2350" />
      <path d="M-40,0 L40,0 L36,6 L-36,6 Z" fill="#2c3a7a" />
      {towers.map((h, i) => {
        const tx = -24 + i * 16
        return (
          <g key={i}>
            <rect x={tx} y={-h} width="10" height={h} fill="#22306a" />
            <path d={`M${tx - 2},${-h} L${tx + 5},${-h - 14} L${tx + 12},${-h} Z`} fill="#7aa2ff" opacity="0.9" />
            <rect x={tx + 3.5} y={-h + 6} width="3" height={h - 10} fill="#00e5ff" opacity="0.35" />
          </g>
        )
      })}
    </g>
  )
  return (
    <g>
      <defs>
        <linearGradient id={id('ksky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060c2a" />
          <stop offset="0.7" stopColor="#13256a" />
          <stop offset="1" stopColor="#2b4bb8" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('ksky')})`} />
      <Stars n={50} seed={8} maxY={90} />
      {/* Floating crystal core with an orbit ring */}
      <g transform="translate(160 54)" filter={`url(#${id('glow')})`}>
        <ellipse rx="36" ry="9" fill="none" stroke="#00e5ff" strokeWidth="1.2" opacity="0.8" transform="rotate(-12)" />
        <path d="M0,-26 L14,-4 L0,24 L-14,-4 Z" fill="#7aa2ff" opacity="0.9" />
        <path d="M0,-26 L14,-4 L0,0 Z" fill="#c9dcff" opacity="0.8" />
        <path d="M0,-26 L-14,-4 L0,24" fill="none" stroke="#00e5ff" strokeWidth="1" />
      </g>
      {/* Clouds */}
      <ellipse cx="160" cy="176" rx="200" ry="26" fill="#3d5fd0" opacity="0.5" filter={`url(#${id('blur')})`} />
      {island(70, 118, 0.9, [30, 44, 26, 36])}
      {island(244, 104, 1, [40, 56, 34, 46])}
      {island(160, 140, 0.7, [24, 32, 20, 28])}
      {/* Light bridges */}
      <g stroke="#00e5ff" strokeWidth="1" opacity="0.8" filter={`url(#${id('glow')})`} fill="none">
        <path d="M104,120 Q160,100 208,106" />
        <path d="M100,124 Q130,140 140,142" />
      </g>
    </g>
  )
}

function Underground({ id }: SceneProps) {
  const r = rand(31)
  const rack = (x: number, w: number, h: number, depth: number) => (
    <g key={x}>
      <rect x={x} y={150 - h} width={w} height={h} fill={depth > 0.5 ? '#141826' : '#0c0f1a'} stroke="#232a40" strokeWidth="0.6" />
      {Array.from({ length: Math.floor(h / 6) }, (_, j) => (
        <g key={j}>
          <rect x={x + 2} y={152 - h + j * 6} width={w - 4} height="4" fill="#0a0c14" />
          <circle cx={x + w - 4} cy={154 - h + j * 6} r="0.9" fill={r() > 0.4 ? '#ffaa48' : '#00e5ff'} opacity={0.5 + r() * 0.5} />
          {r() > 0.6 && <circle cx={x + w - 7} cy={154 - h + j * 6} r="0.8" fill="#a3ff66" />}
        </g>
      ))}
    </g>
  )
  return (
    <g>
      <defs>
        <linearGradient id={id('usky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0706" />
          <stop offset="1" stopColor="#1c120a" />
        </linearGradient>
        <radialGradient id={id('ulight')} cx="50%" cy="60%" r="50%">
          <stop offset="0" stopColor="#ffaa48" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffaa48" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('usky')})`} />
      <rect width="320" height="180" fill={`url(#${id('ulight')})`} />
      {/* Corridor perspective: far racks small, near racks big */}
      {[130, 146, 162, 178].map((x, i) => rack(x - 6, 12, 40 + i * 2, 1))}
      {rack(92, 22, 74, 0.6)}{rack(206, 22, 74, 0.6)}
      {rack(40, 40, 120, 0)}{rack(240, 40, 120, 0)}
      {/* Floor grid */}
      <g stroke="#ffaa48" strokeOpacity="0.35" strokeWidth="0.7">
        <path d="M0,150 H320" />
        {[-200, -120, -60, -20, 20, 60, 120, 200].map((d) => <path key={d} d={`M160,150 L${160 + d * 2},180`} />)}
        <path d="M0,160 H320 M0,172 H320" />
      </g>
      {/* Cables */}
      <g fill="none" stroke="#2a1d14" strokeWidth="2">
        <path d="M0,10 C60,40 120,20 160,34 C200,48 260,20 320,30" />
        <path d="M0,20 C80,50 140,40 170,50 C210,62 270,36 320,44" />
      </g>
      <path d="M150,50 L170,50" stroke="#00e5ff" strokeWidth="2" filter={`url(#${id('glow')})`} />
    </g>
  )
}

function Cyber({ id }: SceneProps) {
  const hexes = []
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
    const cx = x * 22 + (y % 2) * 11, cy = y * 19 + 10
    hexes.push(<path key={`${x}-${y}`} d={`M${cx},${cy - 10} l8.7,5 v10 l-8.7,5 l-8.7,-5 v-10 Z`} />)
  }
  return (
    <g>
      <defs>
        <radialGradient id={id('csoc')} cx="50%" cy="45%" r="70%">
          <stop offset="0" stopColor="#3a0f2a" />
          <stop offset="1" stopColor="#080512" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('csoc')})`} />
      <g fill="none" stroke="#ff4b64" strokeOpacity="0.14" strokeWidth="0.7">{hexes}</g>
      {/* Radar */}
      <g transform="translate(160 84)" fill="none">
        <circle r="62" stroke="#985eff" strokeOpacity="0.35" />
        <circle r="44" stroke="#985eff" strokeOpacity="0.35" />
        <circle r="26" stroke="#985eff" strokeOpacity="0.35" />
        <path d="M0,0 L62,0 A62,62 0 0,0 44,-44 Z" fill="#ff4b64" fillOpacity="0.18" />
      </g>
      {/* Shield */}
      <g transform="translate(160 84)" filter={`url(#${id('glow')})`}>
        <path d="M0,-34 L28,-24 C28,6 18,24 0,36 C-18,24 -28,6 -28,-24 Z" fill="#170a1e" stroke="#ff4b64" strokeWidth="2" />
        <path d="M-10,0 L-3,8 L12,-10" fill="none" stroke="#a3ff66" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Threat blips */}
      <g fill="#ff4b64" filter={`url(#${id('glow')})`}>
        <circle cx="206" cy="62" r="2.2" /><circle cx="118" cy="112" r="1.8" /><circle cx="190" cy="130" r="1.6" />
      </g>
      {/* Operator desks */}
      <path d="M0,150 L320,150 L320,180 L0,180 Z" fill="#0b0610" />
      {[20, 90, 230, 280].map((x) => (
        <g key={x}>
          <rect x={x} y="128" width="34" height="20" rx="2" fill="#120a1c" stroke="#985eff" strokeOpacity="0.5" />
          <path d={`M${x + 4},134 h20 M${x + 4},139 h14 M${x + 4},144 h24`} stroke="#ff4b64" strokeOpacity="0.7" strokeWidth="1" />
        </g>
      ))}
    </g>
  )
}

function Galaxy({ id }: SceneProps) {
  return (
    <g>
      <defs>
        <radialGradient id={id('gsky')} cx="30%" cy="30%" r="90%">
          <stop offset="0" stopColor="#1b1450" />
          <stop offset="1" stopColor="#03040c" />
        </radialGradient>
        <linearGradient id={id('planet')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00e5ff" />
          <stop offset="0.5" stopColor="#477bff" />
          <stop offset="1" stopColor="#1a0f4a" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id('gsky')})`} />
      <Stars n={120} seed={17} maxY={180} />
      <ellipse cx="90" cy="60" rx="90" ry="30" fill="#985eff" opacity="0.18" filter={`url(#${id('blur')})`} />
      {/* Ringed planet */}
      <g transform="translate(240 120)">
        <circle r="52" fill={`url(#${id('planet')})`} />
        <path d="M-52,0 A52,52 0 0,0 52,0" fill="#000" opacity="0.25" />
        <ellipse rx="84" ry="16" fill="none" stroke="#985eff" strokeWidth="3" opacity="0.7" transform="rotate(-14)" />
        <ellipse rx="96" ry="20" fill="none" stroke="#00e5ff" strokeWidth="1" opacity="0.5" transform="rotate(-14)" />
      </g>
      {/* Station */}
      <g transform="translate(96 92)">
        <rect x="-40" y="-2" width="80" height="4" fill="#2a3358" />
        <rect x="-50" y="-12" width="14" height="24" fill="#1a2140" stroke="#477bff" strokeWidth="0.8" />
        <rect x="36" y="-12" width="14" height="24" fill="#1a2140" stroke="#477bff" strokeWidth="0.8" />
        <circle r="12" fill="#151b36" stroke="#00e5ff" strokeWidth="1.2" />
        <circle r="4" fill="#00e5ff" filter={`url(#${id('glow')})`} />
      </g>
      {/* Launch trail */}
      <path d="M20,180 C60,140 100,130 150,40" stroke="#ffaa48" strokeWidth="2" fill="none" opacity="0.8" filter={`url(#${id('glow')})`} />
      <path d="M150,40 l-4,8 l8,-2 Z" fill="#fff" />
    </g>
  )
}

const SCENES: Record<WorldId, (p: SceneProps) => React.JSX.Element> = {
  forest: Forest, city: City, kingdom: Kingdom, underground: Underground, cyber: Cyber, galaxy: Galaxy,
}
