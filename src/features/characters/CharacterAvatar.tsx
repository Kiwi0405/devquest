import { useId, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { Accessory, Character, HairStyle, Outfit } from './characters'

/**
 * Original vector portrait of a DevQuest character, lit like a neon street at night:
 * magenta key light from the left, cyan rim light from the right, holographic code panels
 * and a city skyline behind. `tier` (0-4, from rank) adds cosmetic evolution.
 *
 * If the character has an illustrated `portraitUrl` that loads, it is shown instead.
 */
interface Props {
  character: Character
  tier?: number
  className?: string
  /** portrait = 5:6 bust · head = square face crop (HUD chips) · ring = circular neon medallion */
  variant?: 'portrait' | 'head' | 'ring'
  /** scene = skyline + holograms, plain = gradient only, none = transparent (to place over other art) */
  backdrop?: 'scene' | 'plain' | 'none'
  title?: string
}

const PINK = '#ff4fd8'
const CYAN = '#00e5ff'
const FACE = 'M64,105 C64,75 80,64 100,64 C120,64 136,75 136,105 C136,130 124,152 100,156 C76,152 64,130 64,105 Z'
const TORSO = 'M22,240 C24,206 48,184 84,176 L100,190 L116,176 C152,184 176,206 178,240 Z'
const VIEWBOX = { portrait: '0 0 200 240', head: '50 42 100 100', ring: '18 40 164 164' }

/** Resolves a site-rooted path ('/characters/nova.webp') against the build's base, so relative preview builds work too. */
function assetUrl(path: string): string {
  return path.startsWith('/') ? `${import.meta.env.BASE_URL}${path.slice(1)}` : path
}

export function CharacterAvatar({ character, tier = 0, className, variant = 'portrait', backdrop = 'scene', title }: Props) {
  const [imgFailed, setImgFailed] = useState(false)
  const label = title ?? `${character.name}, ${character.title}`

  if (character.portraitUrl && !imgFailed) {
    return <IllustratedPortrait src={assetUrl(character.portraitUrl)} accent={character.accent} tier={tier} variant={variant} className={className} label={label} onError={() => setImgFailed(true)} />
  }
  return <VectorPortrait character={character} tier={tier} className={className} variant={variant} backdrop={backdrop} label={label} />
}

/** Zoom into the face for the smaller crops; the illustrations are square head-and-shoulders shots. */
const CROP = {
  portrait: { scale: 1, origin: '50% 50%' },
  ring: { scale: 1.45, origin: '50% 40%' },
  head: { scale: 1.9, origin: '50% 40%' },
} as const

function IllustratedPortrait({ src, accent, tier, variant, className, label, onError }: {
  src: string; accent: string; tier: number; variant: 'portrait' | 'head' | 'ring'; className?: string; label: string; onError(): void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const crop = CROP[variant]
  return (
    <span role="img" aria-label={label} className={cn('relative block overflow-hidden', variant === 'portrait' && 'aspect-[5/6]', variant === 'ring' && 'rounded-full', className)}>
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        onError={onError}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ transform: crop.scale === 1 ? undefined : `scale(${crop.scale})`, transformOrigin: crop.origin }}
      />
      {variant === 'portrait' && (
        <>
          {/* rank evolution, layered over the art: accent edge (1+), lower glow (3+), HUD corners (4) */}
          {tier >= 1 && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ boxShadow: `inset 0 0 0 1.5px ${accent}66` }} />}
          {tier >= 3 && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3" style={{ background: `linear-gradient(to top, ${accent}40, transparent)` }} />}
          {tier >= 4 && (
            <svg aria-hidden viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
              <path d="M4,16 V4 H16 M84,4 H96 V16 M96,104 V116 H84 M16,116 H4 V104" fill="none" stroke={accent} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </>
      )}
      {variant === 'ring' && (
        <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`ring-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={PINK} />
              <stop offset="50%" stopColor="#985eff" />
              <stop offset="100%" stopColor={CYAN} />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="48" fill="none" stroke={`url(#ring-${uid})`} strokeWidth="3" />
          <circle cx="50" cy="50" r="45" fill="none" stroke={`url(#ring-${uid})`} strokeOpacity="0.35" strokeWidth="1" />
          {tier >= 2 && <circle cx="50" cy="50" r="42.5" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="0.8" />}
          {tier >= 4 && <circle cx="50" cy="50" r="40" fill="none" stroke={accent} strokeOpacity="0.8" strokeWidth="1" strokeDasharray="1.5 4" />}
        </svg>
      )}
    </span>
  )
}

function VectorPortrait({ character, tier, className, variant, backdrop, label }: Required<Omit<Props, 'title' | 'className'>> & { className?: string; label: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `${n}-${uid}`
  const url = (n: string) => `url(#${id(n)})`
  const { look, accent } = character
  const glow = url('glow')

  return (
    <svg viewBox={VIEWBOX[variant]} className={cn('block', className)} role="img" aria-label={label}>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a0f3a" />
          <stop offset="60%" stopColor="#0d1230" />
          <stop offset="100%" stopColor="#080a12" />
        </linearGradient>
        <radialGradient id={id('halo')} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('face')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={look.skin} />
          <stop offset="100%" stopColor={look.skinShade} />
        </linearGradient>
        <linearGradient id={id('jacket')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={look.jacket} />
          <stop offset="100%" stopColor="#06080f" />
        </linearGradient>
        <linearGradient id={id('hair')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={look.hair} />
          <stop offset="65%" stopColor={look.hair} />
          <stop offset="100%" stopColor={look.hairTip ?? look.hair} />
        </linearGradient>
        {/* Two-colour rim light laid over skin, hair and clothes. */}
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={PINK} stopOpacity="0.75" />
          <stop offset="22%" stopColor={PINK} stopOpacity="0" />
          <stop offset="78%" stopColor={CYAN} stopOpacity="0" />
          <stop offset="100%" stopColor={CYAN} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={id('ring')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={PINK} />
          <stop offset="50%" stopColor="#985eff" />
          <stop offset="100%" stopColor={CYAN} />
        </linearGradient>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={id('soft')}><feGaussianBlur stdDeviation="5" /></filter>
        <clipPath id={id('faceClip')}><path d={FACE} /></clipPath>
        <clipPath id={id('torsoClip')}><path d={TORSO} /></clipPath>
        <clipPath id={id('ringClip')}><circle cx="100" cy="122" r="78" /></clipPath>
      </defs>

      <g clipPath={variant === 'ring' ? url('ringClip') : undefined}>
        {backdrop !== 'none' && <Backdrop scene={backdrop === 'scene'} sky={url('sky')} halo={url('halo')} accent={accent} soft={url('soft')} />}
        {tier >= 4 && <circle cx="100" cy="104" r="76" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="2 6" filter={glow} />}
        {tier >= 2 && <circle cx="100" cy="104" r="66" fill="none" stroke={accent} strokeOpacity="0.25" strokeWidth="0.8" />}

        <Layer><HairBack style={look.hairStyle} fill={url('hair')} hood={look.jacket} accent={accent} /></Layer>
        <HairBack style={look.hairStyle} fill={url('rim')} hood={url('rim')} accent="transparent" />

        {/* Torso and outfit */}
        <path d={TORSO} fill={url('jacket')} />
        <g clipPath={url('torsoClip')}>
          <OutfitLayer outfit={look.outfit} trim={look.jacketTrim} jacket={look.jacket} tier={tier ?? 0} glow={glow} />
          <rect x="0" y="170" width="200" height="70" fill={url('rim')} opacity="0.7" />
        </g>
        {tier >= 1 && (
          <g transform="translate(142 214)" filter={glow}>
            <path d="M0,-7 L6,-3.5 L6,3.5 L0,7 L-6,3.5 L-6,-3.5 Z" fill="#0b0f1c" stroke={accent} strokeWidth="1.2" />
            <circle r="2" fill={accent} />
          </g>
        )}

        {/* Neck */}
        <path d="M88,146 L88,176 Q100,184 112,176 L112,146 Z" fill={look.skinShade} />
        <path d="M88,156 Q100,166 112,156 L112,148 L88,148 Z" fill="#000" opacity="0.22" />
        <path d="M88,146 L88,176 Q100,184 112,176 L112,146 Z" fill={url('rim')} opacity="0.8" />

        {/* Ears + head */}
        <ellipse cx="63.5" cy="114" rx="4.5" ry="8.5" fill={look.skinShade} />
        <ellipse cx="136.5" cy="114" rx="4.5" ry="8.5" fill={look.skinShade} />
        <path d={FACE} fill={url('face')} />
        <g clipPath={url('faceClip')}>
          {/* Cheekbone and jaw shading for structure */}
          <path d="M64,118 C70,136 82,150 100,156 C84,146 74,132 70,116 Z" fill="#000" opacity="0.16" />
          <path d="M136,118 C130,136 118,150 100,156 C116,146 126,132 130,116 Z" fill="#000" opacity="0.2" />
          <ellipse cx="80" cy="124" rx="8" ry="4" fill="#fff" opacity="0.07" />
          <ellipse cx="120" cy="124" rx="8" ry="4" fill="#fff" opacity="0.05" />
          <rect x="60" y="60" width="80" height="100" fill={url('rim')} />
        </g>

        <Face eyes={look.eyes} shade={look.skinShade} accent={accent} />

        <Layer><HairFront style={look.hairStyle} fill={url('hair')} solid={look.hair} hood={look.jacket} accent={accent} /></Layer>
        <g opacity="0.85"><HairFront style={look.hairStyle} fill={url('rim')} solid="transparent" hood="transparent" accent="transparent" rimOnly /></g>
        <HairStrands style={look.hairStyle} accent={accent} />

        <AccessoryLayer kind={look.accessory} accent={accent} glow={glow} />

        {(tier ?? 0) >= 3 && (
          <g fill={accent} filter={glow}>
            <circle cx="34" cy="64" r="1.6" opacity="0.8" />
            <circle cx="170" cy="48" r="1.2" opacity="0.7" />
            <circle cx="160" cy="150" r="1.4" opacity="0.6" />
            <circle cx="40" cy="160" r="1" opacity="0.6" />
          </g>
        )}
      </g>

      {variant === 'ring' && (
        <g filter={glow}>
          <circle cx="100" cy="122" r="78" fill="none" stroke={url('ring')} strokeWidth="3" />
          <circle cx="100" cy="122" r="74" fill="none" stroke={url('ring')} strokeOpacity="0.35" strokeWidth="1" />
        </g>
      )}
    </svg>
  )
}

function Layer({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/** Seeded so every render of a character draws the same city. */
function rand(seed: number) {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

function Backdrop({ scene, sky, halo, accent, soft }: { scene: boolean; sky: string; halo: string; accent: string; soft: string }) {
  const r = rand(7)
  const buildings = scene
    ? Array.from({ length: 14 }, (_, i) => ({ x: i * 15 - 4, w: 12 + r() * 8, h: 40 + r() * 70 }))
    : []
  return (
    <g>
      <rect x="0" y="0" width="200" height="240" fill={sky} />
      {scene && (
        <>
          {/* Neon light bars, blurred like out-of-focus signage */}
          <rect x="8" y="10" width="6" height="150" rx="3" fill={PINK} opacity="0.55" filter={soft} />
          <rect x="22" y="30" width="3" height="110" rx="1.5" fill={PINK} opacity="0.35" filter={soft} />
          <rect x="184" y="20" width="6" height="140" rx="3" fill={CYAN} opacity="0.45" filter={soft} />
          {/* Skyline */}
          <g opacity="0.9">
            {buildings.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={200 - b.h} width={b.w} height={b.h + 40} fill="#0a0d1e" />
                {Array.from({ length: Math.floor(b.h / 9) }, (_, j) =>
                  r() > 0.55 ? <rect key={j} x={b.x + 2 + (j % 2) * 5} y={204 - b.h + j * 8} width="2.4" height="1.6" fill={r() > 0.5 ? PINK : CYAN} opacity={0.35 + r() * 0.4} /> : null,
                )}
              </g>
            ))}
          </g>
          {/* Holographic code panels */}
          <Holo x={10} y={56} w={44} h={34} color={PINK} lines={5} />
          <Holo x={150} y={40} w={42} h={30} color={CYAN} lines={4} chart />
          <Holo x={154} y={84} w={36} h={22} color={PINK} lines={3} />
        </>
      )}
      <rect x="0" y="0" width="200" height="240" fill={halo} />
      <path d="M0 0H200" stroke={accent} strokeOpacity="0" />
    </g>
  )
}

function Holo({ x, y, w, h, color, lines, chart }: { x: number; y: number; w: number; h: number; color: string; lines: number; chart?: boolean }) {
  return (
    <g opacity="0.7">
      <rect x={x} y={y} width={w} height={h} rx="2" fill={color} fillOpacity="0.08" stroke={color} strokeOpacity="0.7" strokeWidth="0.7" />
      {chart ? (
        <path d={`M${x + 3},${y + h - 4} L${x + w * 0.25},${y + h * 0.55} L${x + w * 0.45},${y + h * 0.7} L${x + w * 0.7},${y + h * 0.3} L${x + w - 3},${y + h * 0.45}`} fill="none" stroke={color} strokeWidth="0.9" />
      ) : (
        Array.from({ length: lines }, (_, i) => (
          <rect key={i} x={x + 3 + (i % 3) * 3} y={y + 4 + i * ((h - 6) / lines)} width={w * (0.35 + ((i * 37) % 50) / 100)} height="1.3" fill={color} opacity="0.75" />
        ))
      )}
    </g>
  )
}

function Face({ eyes, shade, accent }: { eyes: string; shade: string; accent: string }) {
  return (
    <g>
      {/* Brows */}
      <path d="M77,103 Q86,97 95,101.5 L95,103 Q86,100 77,104.5 Z" fill="#160d18" />
      <path d="M105,101.5 Q114,97 123,103 L123,104.5 Q114,100 105,103 Z" fill="#160d18" />
      {/* Eyeshadow in the character's accent */}
      <path d="M77,112 Q86,103 95,112 Q86,108 77,112 Z" fill={accent} opacity="0.35" />
      <path d="M105,112 Q114,103 123,112 Q114,108 105,112 Z" fill={accent} opacity="0.35" />
      {/* Eyes */}
      <path d="M78,113 Q86,107 94,113 Q86,117.5 78,113 Z" fill="#eef3ff" />
      <path d="M106,113 Q114,107 122,113 Q114,117.5 106,113 Z" fill="#eef3ff" />
      <circle cx="86" cy="112.6" r="3.5" fill={eyes} />
      <circle cx="114" cy="112.6" r="3.5" fill={eyes} />
      <circle cx="86" cy="112.6" r="1.6" fill="#05070d" />
      <circle cx="114" cy="112.6" r="1.6" fill="#05070d" />
      <circle cx="87.3" cy="111.3" r="0.9" fill="#fff" />
      <circle cx="115.3" cy="111.3" r="0.9" fill="#fff" />
      <path d="M77,113.4 Q86,106 95,113" fill="none" stroke="#0e070c" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M105,113 Q114,106 123,113.4" fill="none" stroke="#0e070c" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M80,115.5 Q86,118 92,115.5" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="0.8" />
      <path d="M108,115.5 Q114,118 120,115.5" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="0.8" />
      {/* Nose */}
      <path d="M100.5,116 Q97,126 98,128.5 Q101,130.5 104,128.5" fill="none" stroke={shade} strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="101" cy="126" rx="1.4" ry="0.9" fill="#fff" opacity="0.18" />
      {/* Lips */}
      <path d="M91,139 Q96,136 100,137.5 Q104,136 109,139 Q100,141 91,139 Z" fill="#7a3446" />
      <path d="M91,139 Q100,146 109,139 Q100,142 91,139 Z" fill="#9a4459" />
      <ellipse cx="101" cy="141.5" rx="3" ry="0.8" fill="#fff" opacity="0.18" />
    </g>
  )
}

function OutfitLayer({ outfit, trim, jacket, tier, glow }: { outfit: Outfit; trim: string; jacket: string; tier: number; glow: string }) {
  const lit = tier >= 2
  const common = (
    <>
      {/* Circuit traces on the chest */}
      <g fill="none" stroke={trim} strokeWidth="0.9" opacity={lit ? 0.95 : 0.6} filter={lit ? glow : undefined}>
        <path d="M58,232 L58,216 L66,208 L74,208" />
        <path d="M142,232 L142,218 L134,210" />
        <circle cx="74" cy="208" r="1.4" fill={trim} />
        <circle cx="134" cy="210" r="1.4" fill={trim} />
      </g>
      {/* Shoulder patches */}
      <g opacity="0.85">
        <rect x="32" y="218" width="16" height="7" rx="1.5" fill="#0b0f1c" stroke={trim} strokeWidth="0.8" />
        <path d="M35,220.5 H45 M35,223 H42" stroke={trim} strokeWidth="0.8" />
      </g>
    </>
  )
  switch (outfit) {
    case 'collar':
      return (
        <g>
          {/* Tall flared collar */}
          <path d="M84,176 L62,168 L56,196 L92,206 Z" fill={jacket} stroke={trim} strokeOpacity="0.8" strokeWidth="1.2" />
          <path d="M116,176 L138,168 L144,196 L108,206 Z" fill={jacket} stroke={trim} strokeOpacity="0.8" strokeWidth="1.2" />
          <path d="M84,176 L100,206 L116,176 L110,172 L100,188 L90,172 Z" fill="#05070d" />
          <path d="M92,206 L100,222 L108,206" fill="none" stroke={trim} strokeWidth={lit ? 1.8 : 1.2} filter={lit ? glow : undefined} />
          {common}
        </g>
      )
    case 'hoodie':
      return (
        <g>
          <path d="M70,182 C78,196 122,196 130,182 C126,174 74,174 70,182 Z" fill={jacket} stroke="#000" strokeOpacity="0.4" />
          <path d="M100,192 L100,240" stroke="#05070d" strokeWidth="3" />
          <path d="M100,196 L100,240" stroke={trim} strokeWidth="0.9" strokeDasharray="2 2" opacity="0.8" />
          <path d="M92,192 L90,214 M108,192 L110,214" stroke={trim} strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="90" cy="215" r="1.8" fill={trim} />
          <circle cx="110" cy="215" r="1.8" fill={trim} />
          <path d="M60,200 C66,192 74,186 82,184 M140,200 C134,192 126,186 118,184" fill="none" stroke={trim} strokeWidth={lit ? 1.6 : 1} opacity="0.8" filter={lit ? glow : undefined} />
          {common}
        </g>
      )
    case 'tactical':
      return (
        <g>
          <path d="M84,176 L100,200 L116,176" fill="#05070d" />
          <path d="M84,176 L100,200 L116,176" fill="none" stroke={trim} strokeWidth={lit ? 1.8 : 1.2} filter={lit ? glow : undefined} />
          {/* Chest plate */}
          <path d="M70,204 L100,214 L130,204 L126,232 L74,232 Z" fill="#0b0f1c" stroke={trim} strokeOpacity="0.6" strokeWidth="1" />
          <rect x="92" y="218" width="16" height="4" rx="1" fill={trim} opacity="0.85" filter={glow} />
          <path d="M40,206 L60,190 M160,206 L140,190" stroke={trim} strokeWidth="1.4" opacity="0.7" />
          {common}
        </g>
      )
  }
}

function HairStrands({ style, accent }: { style: HairStyle; accent: string }) {
  // A few glossy highlight strands, coloured by the character accent.
  const paths: Partial<Record<HairStyle, string[]>> = {
    'long-wavy': ['M80,66 C70,90 66,130 58,170', 'M122,64 C132,92 138,140 150,180'],
    undercut: ['M82,70 C100,60 124,62 136,76'],
    spiky: ['M86,60 L90,74', 'M110,52 L108,70'],
    bob: ['M76,64 C64,90 60,120 62,140', 'M124,64 C136,90 140,120 138,140'],
    ponytail: ['M130,80 C150,110 154,160 150,200'],
    braid: ['M80,68 C92,62 110,62 122,70'],
    mohawk: ['M100,32 C96,50 96,70 98,84'],
    'curly-puffs': ['M56,60 C60,52 70,48 78,52'],
  }
  const list = paths[style]
  if (!list) return null
  return (
    <g fill="none" stroke={accent} strokeWidth="1.1" strokeOpacity="0.55" strokeLinecap="round">
      {list.map((d) => <path key={d} d={d} />)}
    </g>
  )
}

function HairBack({ style, fill, hood, accent }: { style: HairStyle; fill: string; hood: string; accent: string }) {
  switch (style) {
    case 'long-wavy':
      return <path d="M60,100 C56,68 74,54 100,54 C126,54 144,68 140,100 C144,136 150,170 160,198 C142,206 128,198 122,184 L78,184 C72,198 58,206 40,198 C50,170 56,136 60,100 Z" fill={fill} />
    case 'bob':
      return <path d="M58,104 C54,70 74,54 100,54 C126,54 146,70 142,104 L146,148 C138,156 128,154 122,146 L78,146 C72,154 62,156 54,148 Z" fill={fill} />
    case 'ponytail':
      return <path d="M122,72 C162,80 170,148 150,214 C142,192 138,152 126,112 Z" fill={fill} />
    case 'hood':
      return (
        <g>
          <path d="M40,240 L44,120 C44,62 70,38 100,38 C130,38 156,62 156,120 L160,240 Z" fill={hood} />
          <path d="M44,120 C44,62 70,38 100,38 C130,38 156,62 156,120" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1.2" />
        </g>
      )
    case 'curly-puffs':
      return (
        <g fill={fill}>
          <circle cx="66" cy="66" r="21" />
          <circle cx="134" cy="66" r="21" />
        </g>
      )
    default:
      return null
  }
}

function HairFront({ style, fill, solid, hood, accent, rimOnly }: { style: HairStyle; fill: string; solid: string; hood: string; accent: string; rimOnly?: boolean }) {
  const f = rimOnly ? fill : solid
  switch (style) {
    case 'long-wavy':
      return <path d="M62,106 C60,74 78,56 100,56 C124,56 142,74 138,106 C132,88 120,80 106,78 C98,92 82,100 62,106 Z" fill={fill} />
    case 'undercut':
      return (
        <g>
          <path d="M64,100 C63,80 72,68 82,64 L80,92 Z" fill={f} opacity="0.45" />
          <path d="M136,100 C137,80 130,68 120,64 L122,92 Z" fill={f} opacity="0.45" />
          <path d="M68,90 C72,58 126,48 142,80 C136,84 128,80 118,78 C104,76 88,80 68,90 Z" fill={fill} />
        </g>
      )
    case 'hood':
      return <path d="M58,152 C50,110 62,52 100,48 C138,52 150,110 142,152" fill="none" stroke={rimOnly ? fill : hood} strokeWidth="12" strokeLinecap="round" />
    case 'spiky':
      return <path d="M62,104 L58,80 L70,84 L68,62 L82,72 L86,52 L98,66 L108,46 L114,66 L128,54 L126,74 L142,70 L136,88 L140,102 C130,88 116,82 100,82 C86,82 72,90 62,104 Z" fill={fill} />
    case 'curly-puffs':
      return (
        <g fill={f}>
          <path d="M64,100 C62,74 80,62 100,62 C120,62 138,74 136,100 C128,86 114,80 100,80 C86,80 72,86 64,100 Z" />
          {[70, 80, 90, 100, 110, 120, 130].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 66 : 69} r="6" />)}
        </g>
      )
    case 'buzz-beard':
      return (
        <g fill={f}>
          <path d="M64,98 C64,72 80,62 100,62 C120,62 136,72 136,98 C128,82 116,76 100,76 C84,76 72,82 64,98 Z" opacity="0.92" />
          <path d="M66,116 C68,142 82,158 100,160 C118,158 132,142 134,116 C130,132 120,144 110,142 Q100,137 90,142 C80,144 70,132 66,116 Z" />
          <path d="M87,136 Q93,129 100,132 Q107,129 113,136 Q100,133 87,136 Z" />
        </g>
      )
    case 'bob':
      return <path d="M64,98 C62,70 80,58 100,58 C120,58 138,70 136,98 C124,92 112,90 100,90 C88,90 76,92 64,98 Z" fill={fill} />
    case 'ponytail':
      return <path d="M64,100 C62,72 80,60 100,60 C120,60 138,72 136,100 C130,80 116,72 100,72 C84,72 70,80 64,100 Z" fill={fill} />
    case 'braid':
      return (
        <g fill={fill}>
          <path d="M64,106 C62,72 80,58 100,58 C120,58 138,72 136,106 C132,84 118,72 100,70 C82,72 68,84 64,106 Z" />
          {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={134 + i * 1.6} cy={124 + i * 15} rx="7" ry="9" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />)}
          {!rimOnly && <circle cx="144" cy="214" r="2.5" fill={accent} />}
        </g>
      )
    case 'mohawk':
      return (
        <g>
          <path d="M64,98 C64,74 80,64 100,64 C120,64 136,74 136,98 C128,82 116,78 100,78 C84,78 72,82 64,98 Z" fill={f} opacity="0.35" />
          <path d="M88,86 C84,58 92,34 100,26 C108,34 116,58 112,86 C106,80 94,80 88,86 Z" fill={fill} />
        </g>
      )
  }
}

function AccessoryLayer({ kind, accent, glow }: { kind: Accessory; accent: string; glow: string }) {
  switch (kind) {
    case 'hud-lens':
      return (
        <g filter={glow}>
          <circle cx="114" cy="112.5" r="11" fill={accent} fillOpacity="0.12" stroke={accent} strokeWidth="1.6" />
          <path d="M125,112 L137,108" stroke={accent} strokeWidth="1.4" />
          <path d="M108,108 L120,108" stroke={accent} strokeWidth="0.8" strokeOpacity="0.8" />
        </g>
      )
    case 'glasses':
      return (
        <g fill="none" stroke="#1a1f33" strokeWidth="2.6">
          <rect x="74" y="104" width="24" height="17" rx="4" fill={accent} fillOpacity="0.12" />
          <rect x="102" y="104" width="24" height="17" rx="4" fill={accent} fillOpacity="0.12" />
          <path d="M98,110 L102,110 M74,110 L64,108 M126,110 L136,108" />
          <path d="M77,107 L84,107 M105,107 L112,107" stroke={PINK} strokeWidth="1" strokeOpacity="0.8" />
        </g>
      )
    case 'visor':
      return (
        <g filter={glow}>
          <path d="M66,104 Q100,96 134,104 L132,120 Q100,126 68,120 Z" fill={accent} fillOpacity="0.45" stroke={accent} strokeWidth="1.4" />
          <path d="M72,108 Q100,102 128,108" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" />
        </g>
      )
    case 'headset':
      return (
        <g>
          <path d="M60,112 C56,64 144,64 140,112" fill="none" stroke="#2a3350" strokeWidth="5" />
          <rect x="54" y="104" width="12" height="20" rx="4" fill="#1f2740" stroke={accent} strokeWidth="1.4" />
          <path d="M60,124 C62,140 74,146 88,144" fill="none" stroke="#2a3350" strokeWidth="2.4" />
          <circle cx="89" cy="144" r="2.6" fill={accent} filter={glow} />
        </g>
      )
    case 'earrings':
      return (
        <g fill="none" stroke={accent} filter={glow}>
          <circle cx="62" cy="132" r="6" strokeWidth="1.6" />
          <circle cx="138" cy="132" r="6" strokeWidth="1.6" />
        </g>
      )
    case 'earpiece':
      return (
        <g filter={glow}>
          <rect x="133" y="106" width="8" height="14" rx="3" fill="#1f2740" stroke={accent} strokeWidth="1.3" />
          <circle cx="137" cy="110" r="1.4" fill={accent} />
        </g>
      )
    case 'visor-bar':
      return (
        <g filter={glow}>
          <rect x="68" y="108" width="64" height="9" rx="4.5" fill={accent} fillOpacity="0.55" stroke={accent} strokeWidth="1.2" />
          <path d="M74,112 L96,112" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" />
        </g>
      )
    case 'goggles':
      return (
        <g>
          <path d="M64,82 Q100,74 136,82" fill="none" stroke="#2a2440" strokeWidth="5" />
          <circle cx="86" cy="79" r="8" fill="#141026" stroke={accent} strokeWidth="1.6" />
          <circle cx="114" cy="79" r="8" fill="#141026" stroke={accent} strokeWidth="1.6" />
          <circle cx="86" cy="79" r="4" fill={accent} fillOpacity="0.5" filter={glow} />
          <circle cx="114" cy="79" r="4" fill={accent} fillOpacity="0.5" filter={glow} />
        </g>
      )
    case 'comm-band':
      return (
        <g filter={glow}>
          <path d="M66,92 Q100,82 134,92" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.9" />
          <circle cx="100" cy="86" r="2.2" fill={accent} />
        </g>
      )
    case 'implant':
      return (
        <g stroke={accent} strokeWidth="1.2" fill="none" filter={glow}>
          <path d="M70,122 L78,126 L78,134" />
          <path d="M130,122 L122,126 L122,134" />
          <circle cx="78" cy="135.5" r="1.3" fill={accent} />
          <circle cx="122" cy="135.5" r="1.3" fill={accent} />
        </g>
      )
  }
}
