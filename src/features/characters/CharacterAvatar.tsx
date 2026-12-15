import { useId } from 'react'
import { cn } from '@/lib/cn'
import type { Accessory, Character, HairStyle } from './characters'

/**
 * Original vector portrait for a DevQuest character, built from layered SVG.
 * `tier` (0-4, from the player's rank) adds cosmetic evolution: emblem, glowing
 * trim, particles and a halo. Pure SVG keeps it crisp, themeable and offline.
 */
interface Props {
  character: Character
  tier?: number
  className?: string
  /** Square crop showing just the head, for the HUD and small chips. */
  variant?: 'portrait' | 'head'
  title?: string
}

const FACE = 'M64,105 C64,75 80,64 100,64 C120,64 136,75 136,105 C136,130 124,152 100,156 C76,152 64,130 64,105 Z'

export function CharacterAvatar({ character, tier = 0, className, variant = 'portrait', title }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { look, accent } = character
  const id = (n: string) => `${n}-${uid}`
  const viewBox = variant === 'head' ? '50 42 100 100' : '0 0 200 240'

  return (
    <svg
      viewBox={viewBox}
      className={cn('block', className)}
      role="img"
      aria-label={title ?? `${character.name}, ${character.title}`}
    >
      <defs>
        <radialGradient id={id('bg')} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="55%" stopColor="#10172b" stopOpacity="1" />
          <stop offset="100%" stopColor="#080a12" stopOpacity="1" />
        </radialGradient>
        <linearGradient id={id('hair')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={look.hair} />
          <stop offset="70%" stopColor={look.hair} />
          <stop offset="100%" stopColor={look.hairTip ?? look.hair} />
        </linearGradient>
        <linearGradient id={id('face')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={look.skin} />
          <stop offset="100%" stopColor={look.skinShade} />
        </linearGradient>
        <linearGradient id={id('jacket')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={look.jacket} />
          <stop offset="100%" stopColor="#080a12" />
        </linearGradient>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id={id('grid')} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke={accent} strokeOpacity="0.08" strokeWidth="0.6" />
        </pattern>
      </defs>

      {/* Backdrop */}
      <rect x="0" y="0" width="200" height="240" fill={`url(#${id('bg')})`} />
      <rect x="0" y="0" width="200" height="240" fill={`url(#${id('grid')})`} />
      {tier >= 4 && (
        <circle cx="100" cy="104" r="74" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="2 6" filter={`url(#${id('glow')})`} />
      )}
      {tier >= 2 && <circle cx="100" cy="104" r="64" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="0.8" />}

      <HairBack style={look.hairStyle} fill={`url(#${id('hair')})`} hood={look.jacket} accent={accent} />

      {/* Torso */}
      <path d="M26,240 C28,206 50,184 84,176 L100,190 L116,176 C150,184 172,206 174,240 Z" fill={`url(#${id('jacket')})`} />
      <path d="M84,176 L100,204 L116,176 L110,172 L100,186 L90,172 Z" fill="#0b0f1c" />
      <path
        d="M84,176 L100,204 L116,176"
        fill="none"
        stroke={look.jacketTrim}
        strokeWidth={tier >= 2 ? 2 : 1.4}
        strokeOpacity={tier >= 2 ? 1 : 0.8}
        filter={tier >= 2 ? `url(#${id('glow')})` : undefined}
      />
      <path d="M46,214 C56,200 68,192 80,188" fill="none" stroke={look.jacketTrim} strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M154,214 C144,200 132,192 120,188" fill="none" stroke={look.jacketTrim} strokeOpacity="0.55" strokeWidth="1.2" />
      {tier >= 1 && (
        <g transform="translate(138 212)" filter={`url(#${id('glow')})`}>
          <path d="M0,-7 L6,-3.5 L6,3.5 L0,7 L-6,3.5 L-6,-3.5 Z" fill="#0b0f1c" stroke={accent} strokeWidth="1.2" />
          <circle r="2" fill={accent} />
        </g>
      )}

      {/* Neck */}
      <path d="M88,146 L88,174 Q100,182 112,174 L112,146 Z" fill={look.skinShade} />
      <path d="M88,160 Q100,168 112,160 L112,150 L88,150 Z" fill="#000" opacity="0.15" />

      {/* Ears + head */}
      <ellipse cx="63.5" cy="114" rx="4.5" ry="8.5" fill={look.skinShade} />
      <ellipse cx="136.5" cy="114" rx="4.5" ry="8.5" fill={look.skinShade} />
      <path d={FACE} fill={`url(#${id('face')})`} />
      <path d="M100,156 C120,152 136,130 136,105 C134,128 120,146 100,150 Z" fill="#000" opacity="0.1" />

      {/* Face */}
      <g>
        <path d="M78,103 Q86,98 94,102" fill="none" stroke="#1a1018" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <path d="M106,102 Q114,98 122,103" fill="none" stroke="#1a1018" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <path d="M78,113 Q86,107 94,113 Q86,117 78,113 Z" fill="#eef3ff" />
        <path d="M106,113 Q114,107 122,113 Q114,117 106,113 Z" fill="#eef3ff" />
        <circle cx="86" cy="112.5" r="3.3" fill={look.eyes} />
        <circle cx="114" cy="112.5" r="3.3" fill={look.eyes} />
        <circle cx="86" cy="112.5" r="1.5" fill="#05070d" />
        <circle cx="114" cy="112.5" r="1.5" fill="#05070d" />
        <circle cx="87.2" cy="111.4" r="0.8" fill="#fff" />
        <circle cx="115.2" cy="111.4" r="0.8" fill="#fff" />
        <path d="M78,113 Q86,107 94,113" fill="none" stroke="#120a10" strokeWidth="1.3" />
        <path d="M106,113 Q114,107 122,113" fill="none" stroke="#120a10" strokeWidth="1.3" />
        <path d="M100,117 Q97,127 101.5,129" fill="none" stroke={look.skinShade} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M92,139 Q100,143 108,139" fill="none" stroke="#5a2e2a" strokeWidth="2" strokeLinecap="round" />
      </g>

      <HairFront style={look.hairStyle} fill={`url(#${id('hair')})`} solid={look.hair} hood={look.jacket} accent={accent} />
      <AccessoryLayer kind={look.accessory} accent={accent} glow={`url(#${id('glow')})`} />

      {tier >= 3 && (
        <g fill={accent} filter={`url(#${id('glow')})`}>
          <circle cx="34" cy="64" r="1.6" opacity="0.8" />
          <circle cx="170" cy="48" r="1.2" opacity="0.7" />
          <circle cx="160" cy="150" r="1.4" opacity="0.6" />
          <circle cx="40" cy="160" r="1" opacity="0.6" />
          <circle cx="24" cy="110" r="1.2" opacity="0.5" />
        </g>
      )}
    </svg>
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

function HairFront({ style, fill, solid, hood, accent }: { style: HairStyle; fill: string; solid: string; hood: string; accent: string }) {
  switch (style) {
    case 'long-wavy':
      return <path d="M62,106 C60,74 78,56 100,56 C124,56 142,74 138,106 C132,88 120,80 106,78 C98,92 82,100 62,106 Z" fill={fill} />
    case 'undercut':
      return (
        <g>
          <path d="M64,100 C63,80 72,68 82,64 L80,92 Z" fill={solid} opacity="0.45" />
          <path d="M136,100 C137,80 130,68 120,64 L122,92 Z" fill={solid} opacity="0.45" />
          <path d="M68,90 C72,58 126,48 142,80 C136,84 128,80 118,78 C104,76 88,80 68,90 Z" fill={fill} />
        </g>
      )
    case 'hood':
      return <path d="M58,152 C50,110 62,52 100,48 C138,52 150,110 142,152" fill="none" stroke={hood} strokeWidth="12" strokeLinecap="round" />
    case 'spiky':
      return <path d="M62,104 L58,80 L70,84 L68,62 L82,72 L86,52 L98,66 L108,46 L114,66 L128,54 L126,74 L142,70 L136,88 L140,102 C130,88 116,82 100,82 C86,82 72,90 62,104 Z" fill={fill} />
    case 'curly-puffs':
      return (
        <g fill={solid}>
          <path d="M64,100 C62,74 80,62 100,62 C120,62 138,74 136,100 C128,86 114,80 100,80 C86,80 72,86 64,100 Z" />
          {[70, 80, 90, 100, 110, 120, 130].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 66 : 69} r="6" />
          ))}
        </g>
      )
    case 'buzz-beard':
      return (
        <g fill={solid}>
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
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse key={i} cx={134 + i * 1.6} cy={124 + i * 15} rx="7" ry="9" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
          ))}
          <circle cx="144" cy="214" r="2.5" fill={accent} />
        </g>
      )
    case 'mohawk':
      return (
        <g>
          <path d="M64,98 C64,74 80,64 100,64 C120,64 136,74 136,98 C128,82 116,78 100,78 C84,78 72,82 64,98 Z" fill={solid} opacity="0.35" />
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
        <g fill="none" stroke="#c8d6ff" strokeWidth="1.8">
          <rect x="74" y="104" width="24" height="17" rx="5" fill={accent} fillOpacity="0.08" />
          <rect x="102" y="104" width="24" height="17" rx="5" fill={accent} fillOpacity="0.08" />
          <path d="M98,110 L102,110 M74,110 L64,108 M126,110 L136,108" />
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
        <g fill={accent} filter={glow}>
          <circle cx="63" cy="126" r="2.8" />
          <circle cx="137" cy="126" r="2.8" />
          <path d="M63,129 L63,136 M137,129 L137,136" stroke={accent} strokeWidth="1.4" />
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
