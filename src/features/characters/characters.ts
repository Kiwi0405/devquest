/**
 * The playable roster. Characters are purely cosmetic: they never restrict
 * which worlds or topics a player can learn.
 */
export type HairStyle =
  | 'long-wavy' | 'undercut' | 'hood' | 'spiky' | 'curly-puffs'
  | 'buzz-beard' | 'bob' | 'ponytail' | 'braid' | 'mohawk'
export type Accessory =
  | 'hud-lens' | 'glasses' | 'visor' | 'headset' | 'earrings'
  | 'earpiece' | 'visor-bar' | 'goggles' | 'comm-band' | 'implant'

export type Outfit = 'collar' | 'hoodie' | 'tactical'

export interface CharacterLook {
  skin: string
  skinShade: string
  hair: string
  hairTip?: string
  jacket: string
  jacketTrim: string
  eyes: string
  hairStyle: HairStyle
  accessory: Accessory
  outfit: Outfit
}

export interface Character {
  id: string
  name: string
  title: string
  personality: string
  description: string
  accent: string // one of the neon tokens, as a raw value for SVG
  look: CharacterLook
  /**
   * Optional illustrated portrait (e.g. /characters/nova.webp). When set and it loads, it replaces the
   * vector portrait everywhere. See docs/ART_DIRECTION.md for the generation brief.
   */
  portraitUrl?: string
}

const C = {
  cyan: '#00e5ff', purple: '#985eff', blue: '#477bff', green: '#a3ff66', orange: '#ffaa48', red: '#ff4b64',
}

export const CHARACTERS: readonly Character[] = [
  {
    id: 'nova', portraitUrl: '/characters/nova.webp', name: 'Nova', title: 'The Code Explorer', accent: C.cyan,
    personality: 'Curious, fearless, always opening one more tab.',
    description: 'Nova maps uncharted codebases for fun. Give her a blank editor and she sees a new world to explore.',
    look: { skin: '#b97a55', skinShade: '#9a5f3f', hair: '#2a1c3f', hairTip: '#5a3c8f', jacket: '#16233f', jacketTrim: C.cyan, eyes: C.cyan, hairStyle: 'long-wavy', accessory: 'hud-lens', outfit: 'collar' },
  },
  {
    id: 'axel', portraitUrl: '/characters/axel.webp', name: 'Axel', title: 'The Architect', accent: C.blue,
    personality: 'Calm, methodical, thinks in systems.',
    description: 'Axel designs structures that never collapse. He plans the whole city before laying the first block.',
    look: { skin: '#f0c9a8', skinShade: '#d6a682', hair: '#c9d2e8', jacket: '#1a2340', jacketTrim: C.blue, eyes: '#7aa2ff', hairStyle: 'undercut', accessory: 'glasses', outfit: 'tactical' },
  },
  {
    id: 'nyx', portraitUrl: '/characters/nyx.webp', name: 'Nyx', title: 'The Cyber Guardian', accent: C.purple,
    personality: 'Quiet, watchful, impossible to surprise.',
    description: 'Nyx patrols the network edge after midnight. Nothing gets past her shield without her knowing.',
    look: { skin: '#6b4430', skinShade: '#553423', hair: '#120c1c', jacket: '#1b1530', jacketTrim: C.purple, eyes: C.purple, hairStyle: 'hood', accessory: 'visor', outfit: 'hoodie' },
  },
  {
    id: 'kai', portraitUrl: '/characters/kai.webp', name: 'Kai', title: 'The Digital Creator', accent: C.green,
    personality: 'Playful, inventive, ships ideas fast.',
    description: 'Kai turns half-formed ideas into working demos before lunch. Every bug is just a feature in disguise.',
    look: { skin: '#e3b98f', skinShade: '#c99a70', hair: '#151a22', hairTip: C.green, jacket: '#13261f', jacketTrim: C.green, eyes: '#8fd46b', hairStyle: 'spiky', accessory: 'headset', outfit: 'hoodie' },
  },
  {
    id: 'zara', portraitUrl: '/characters/zara.webp', name: 'Zara', title: 'The Frontend Specialist', accent: C.orange,
    personality: 'Expressive, detail-obsessed, pixel-perfect.',
    description: 'Zara can spot a misaligned button from across the city. Her interfaces feel effortless because she sweats every detail.',
    look: { skin: '#7a4a2e', skinShade: '#603820', hair: '#1c120c', jacket: '#2a1a14', jacketTrim: C.orange, eyes: C.orange, hairStyle: 'curly-puffs', accessory: 'earrings', outfit: 'collar' },
  },
  {
    id: 'orion', portraitUrl: '/characters/orion.webp', name: 'Orion', title: 'The Backend Engineer', accent: C.cyan,
    personality: 'Steady, reliable, loves a good database.',
    description: 'Orion keeps the servers humming deep underground. If the data flows, Orion built the pipes.',
    look: { skin: '#8d5a3b', skinShade: '#704429', hair: '#0f0d0c', jacket: '#122233', jacketTrim: C.cyan, eyes: '#5fd8ee', hairStyle: 'buzz-beard', accessory: 'earpiece', outfit: 'tactical' },
  },
  {
    id: 'vega', portraitUrl: '/characters/vega.webp', name: 'Vega', title: 'The Security Specialist', accent: C.red,
    personality: 'Sharp, skeptical, three steps ahead.',
    description: 'Vega thinks like an attacker so she can defend like a pro. Every input is guilty until proven safe.',
    look: { skin: '#f3d2bd', skinShade: '#ddb196', hair: '#e8e4f2', jacket: '#2a141c', jacketTrim: C.red, eyes: '#ff7a8c', hairStyle: 'bob', accessory: 'visor-bar', outfit: 'collar' },
  },
  {
    id: 'raven', portraitUrl: '/characters/raven.webp', name: 'Raven', title: 'The Debugging Expert', accent: C.purple,
    personality: 'Patient, analytical, loves a mystery.',
    description: 'Raven reads stack traces like detective novels. No bug stays hidden for long.',
    look: { skin: '#e9c4a6', skinShade: '#cfa283', hair: '#0e0b14', jacket: '#1a1630', jacketTrim: C.purple, eyes: '#b48dff', hairStyle: 'ponytail', accessory: 'goggles', outfit: 'hoodie' },
  },
  {
    id: 'lyra', portraitUrl: '/characters/lyra.webp', name: 'Lyra', title: 'The Data Weaver', accent: C.green,
    personality: 'Thoughtful, organised, finds patterns everywhere.',
    description: 'Lyra weaves raw data into stories. APIs, JSON and charts are her favourite threads.',
    look: { skin: '#a8714c', skinShade: '#8a5735', hair: '#1a100a', jacket: '#122a26', jacketTrim: C.green, eyes: '#b9ff8f', hairStyle: 'braid', accessory: 'comm-band', outfit: 'collar' },
  },
  {
    id: 'dex', portraitUrl: '/characters/dex.webp', name: 'Dex', title: 'The Automation Engineer', accent: C.blue,
    personality: 'Bold, efficient, automates everything twice.',
    description: 'Dex never does a task three times. Pipelines, scripts and deploy bots answer to him.',
    look: { skin: '#c48b62', skinShade: '#a56f49', hair: '#1a1d2c', hairTip: C.blue, jacket: '#141c38', jacketTrim: C.blue, eyes: '#7fa5ff', hairStyle: 'mohawk', accessory: 'implant', outfit: 'tactical' },
  },
]

export const DEFAULT_CHARACTER_ID = CHARACTERS[0].id

export function getCharacter(id: string | null | undefined): Character {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]
}

export function isCharacterId(id: string): boolean {
  return CHARACTERS.some((c) => c.id === id)
}
