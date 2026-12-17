import { Lock, Minus, Plus, Scan } from 'lucide-react'
import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import type { PlayerProgress } from '@/data/types'
import type { World, WorldId } from '@/curriculum/types'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import type { Character } from '@/features/characters/characters'
import { chapterDone, currentWorld, isWorldUnlocked, nextStep, unlockingWorld, worldStats } from '@/game/progress'
import { cn } from '@/lib/cn'
import { WorldScene } from './WorldScene'
import { bossPosition, checkpointPositions, islandPath, MAP_H, MAP_W, roadPath, TERRITORIES } from './mapLayout'

interface Props {
  worlds: readonly World[]
  progress: PlayerProgress
  character: Character
  tier: number
  selected: WorldId | null
  onSelect(id: WorldId): void
  reduceMotion?: boolean
}

interface View { x: number; y: number; s: number }
const MIN_S = 0.8
const MAX_S = 3

/**
 * The DevQuest World Map: six island territories on one canvas, joined by a glowing road.
 * Drag to pan, wheel or pinch to zoom; every territory is a keyboard-focusable button.
 */
export function WorldMap({ worlds, progress, character, tier, selected, onSelect, reduceMotion }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ moved: number; pinch?: number }>({ moved: 0 })
  const current = currentWorld(worlds, progress)

  /** Client (screen) point → map canvas coordinates, before the pan/zoom transform. */
  const toCanvas = useCallback((cx: number, cy: number) => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return { x: 0, y: 0 }
    const pt = new DOMPoint(cx, cy).matrixTransform(ctm.inverse())
    return { x: pt.x, y: pt.y }
  }, [])

  const clampView = (v: View): View => {
    const s = Math.min(MAX_S, Math.max(MIN_S, v.s))
    const pad = 600 * s
    return {
      s,
      x: Math.min(pad, Math.max(MAP_W - MAP_W * s - pad, v.x)),
      y: Math.min(pad, Math.max(MAP_H - MAP_H * s - pad, v.y)),
    }
  }

  const zoomAt = useCallback((factor: number, at?: { x: number; y: number }) => {
    setView((v) => {
      const p = at ?? { x: MAP_W / 2, y: MAP_H / 2 }
      const s = Math.min(MAX_S, Math.max(MIN_S, v.s * factor))
      const k = s / v.s
      return clampView({ s, x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k })
    })
  }, [])

  const focusWorld = useCallback((id: WorldId, s: number) => {
    const t = TERRITORIES[id]
    setView(clampView({ s, x: MAP_W / 2 - t.cx * s, y: MAP_H / 2 - t.cy * s }))
  }, [])

  // Phones: start zoomed on the player's current world instead of a tiny overview.
  useEffect(() => {
    const narrow = (svgRef.current?.clientWidth ?? 1000) < 700
    if (narrow) focusWorld(current.id, 2.2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Wheel zoom needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, toCanvas(e.clientX, e.clientY))
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [zoomAt, toCanvas])

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    gesture.current = { moved: 0 }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current.pinch = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    if (gesture.current.moved < 6 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 0) {
      // Capture only once a drag starts, so simple taps still reach territory buttons.
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2 && gesture.current.pinch) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      zoomAt(dist / gesture.current.pinch, toCanvas((a.x + b.x) / 2, (a.y + b.y) / 2))
      gesture.current.pinch = dist
      gesture.current.moved += 10
      return
    }
    const p0 = toCanvas(prev.x, prev.y)
    const p1 = toCanvas(e.clientX, e.clientY)
    gesture.current.moved += Math.hypot(e.clientX - prev.x, e.clientY - prev.y)
    setView((v) => clampView({ ...v, x: v.x + (p1.x - p0.x), y: v.y + (p1.y - p0.y) }))
  }
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) gesture.current.pinch = undefined
  }
  const select = (id: WorldId) => {
    if (gesture.current.moved > 6) return // that was a drag, not a tap
    onSelect(id)
  }

  // "You are here": the current world's next chapter checkpoint (or its boss lair).
  const curT = TERRITORIES[current.id]
  const curIndex = worlds.findIndex((w) => w.id === current.id)
  const curStep = nextStep(current, progress)
  const playerAt = curStep
    ? checkpointPositions(curT, current.chapters.length, worlds[curIndex + 1] ? TERRITORIES[worlds[curIndex + 1].id] : undefined)[current.chapters.indexOf(curStep.chapter)]
    : bossPosition(curT, worlds[curIndex + 1] ? TERRITORIES[worlds[curIndex + 1].id] : undefined)

  // Road: each boss lair → first checkpoint of the next world.
  const roads = worlds.slice(0, -1).map((w, i) => {
    const next = worlds[i + 1]
    const from = bossPosition(TERRITORIES[w.id], TERRITORIES[next.id])
    const after = worlds[i + 2]
    const to = checkpointPositions(TERRITORIES[next.id], next.chapters.length, after ? TERRITORIES[after.id] : undefined)[0]
    return { id: `${w.id}-${next.id}`, d: roadPath(from, to), open: isWorldUnlocked(worlds, next.id, progress) }
  })

  return (
    <div className="relative h-full w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        className="h-full w-full cursor-grab touch-none select-none bg-[#0a0c1a] active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="group"
        aria-label="World map. Drag to pan, scroll or pinch to zoom."
      >
        <defs>
          <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="#985eff" strokeOpacity="0.07" />
          </pattern>
          <filter id="map-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="map-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#000" floodOpacity="0.7" />
          </filter>
          {worlds.map((w) => <clipPath key={w.id} id={`isle-${w.id}`}><path d={islandPath(TERRITORIES[w.id])} /></clipPath>)}
        </defs>

        <g transform={`translate(${view.x} ${view.y}) scale(${view.s})`}>
          <rect x={-2000} y={-2000} width={MAP_W + 4000} height={MAP_H + 4000} fill="url(#map-grid)" />

          {/* Roads */}
          {roads.map((r) => (
            <g key={r.id}>
              <path d={r.d} fill="none" stroke={r.open ? '#985eff' : '#2a3150'} strokeWidth="14" strokeOpacity={r.open ? 0.25 : 0.6} strokeLinecap="round" />
              <path
                d={r.d}
                fill="none"
                stroke={r.open ? '#00e5ff' : '#3a4266'}
                strokeWidth="3"
                strokeDasharray="10 12"
                strokeLinecap="round"
                filter={r.open ? 'url(#map-glow)' : undefined}
                className={r.open && !reduceMotion ? 'animate-[dash_1.2s_linear_infinite]' : undefined}
              />
            </g>
          ))}

          {worlds.map((w, i) => {
            const t = TERRITORIES[w.id]
            const unlocked = isWorldUnlocked(worlds, w.id, progress)
            const stats = worldStats(w, progress)
            const isSel = selected === w.id
            const checkpoints = checkpointPositions(t, w.chapters.length, worlds[i + 1] ? TERRITORIES[worlds[i + 1].id] : undefined)
            const boss = bossPosition(t, worlds[i + 1] ? TERRITORIES[worlds[i + 1].id] : undefined)
            const step = w.id === current.id ? curStep : null
            const outline = islandPath(t)
            return (
              <Fragment key={w.id}>
              <g
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`${String(w.order).padStart(2, '0')} ${w.name}. ${unlocked ? `Unlocked, ${Math.round(stats.ratio * 100)}% complete.` : `Locked. Defeat ${unlockingWorld(worlds, w)?.boss.name} to unlock.`}`}
                onClick={() => select(w.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(w.id) } }}
                className="cursor-pointer outline-none [&:focus-visible>.isle-ring]:stroke-[#00e5ff] [&:focus-visible>.isle-ring]:stroke-[5]"
              >
                {/* Island body with its environment art */}
                <path d={outline} fill="#0d1124" filter="url(#map-shadow)" />
                <g clipPath={`url(#isle-${w.id})`}>
                  <WorldScene world={w.id} locked={!unlocked} frame={{ x: t.cx - t.rx * 1.15, y: t.cy - t.ry * 1.15, width: t.rx * 2.3, height: t.ry * 2.3 }} />
                  {!unlocked && <rect x={t.cx - t.rx} y={t.cy - t.ry} width={t.rx * 2} height={t.ry * 2} fill="#080a12" opacity="0.25" />}
                </g>
                <path
                  className="isle-ring transition-all"
                  d={outline}
                  fill="none"
                  stroke={isSel ? '#ff4fd8' : unlocked ? w.accent : '#3a4266'}
                  strokeWidth={isSel ? 5 : 3}
                  strokeOpacity={unlocked || isSel ? 0.9 : 0.7}
                  filter={unlocked || isSel ? 'url(#map-glow)' : undefined}
                />

                {/* Chapter checkpoints */}
                {checkpoints.map((p, ci) => {
                  const chapter = w.chapters[ci]
                  const done = chapterDone(chapter, progress)
                  const active = step?.chapter.id === chapter.id
                  const fill = !unlocked ? '#1a1f36' : done ? '#a3ff66' : active ? '#985eff' : '#141a30'
                  return (
                    <g key={chapter.id}>
                      {ci > 0 && <line x1={checkpoints[ci - 1].x} y1={checkpoints[ci - 1].y} x2={p.x} y2={p.y} stroke={unlocked ? w.accent : '#2a3150'} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 5" />}
                      <circle cx={p.x} cy={p.y} r="14" fill={fill} stroke={unlocked ? (active ? '#e2d4ff' : w.accent) : '#3a4266'} strokeWidth="2.5" filter={active ? 'url(#map-glow)' : undefined} />
                    </g>
                  )
                })}

                {/* Boss lair */}
                <g transform={`translate(${boss.x} ${boss.y})`}>
                  <path d="M0,-22 L19,-11 L19,11 L0,22 L-19,11 L-19,-11 Z" fill={unlocked ? '#2a0b16' : '#161a2c'} stroke={unlocked ? '#ff4b64' : '#3a4266'} strokeWidth="3" filter={unlocked ? 'url(#map-glow)' : undefined} />
                  <path d="M-7,-4 a7,7 0 1,1 14,0 v4 h-3 v4 h-8 v-4 h-3 Z" fill={unlocked ? '#ff8a9a' : '#4a5277'} />
                  <circle cx="-3" cy="-3" r="1.8" fill="#2a0b16" /><circle cx="3" cy="-3" r="1.8" fill="#2a0b16" />
                </g>

                {/* Name plate */}
                <g transform={`translate(${t.cx} ${t.cy - t.ry - 16})`}>
                  <rect x={-158} y={-28} width={316} height={44} rx="10" fill="#0c1020" fillOpacity="0.92" stroke={isSel ? '#ff4fd8' : unlocked ? w.accent : '#3a4266'} strokeOpacity="0.8" />
                </g>

                {!unlocked && (
                  <g transform={`translate(${t.cx} ${t.cy - 10})`}>
                    <circle r="26" fill="#0c1020" fillOpacity="0.9" stroke="#6f7aa0" strokeWidth="2" />
                    <rect x="-9" y="-3" width="18" height="14" rx="3" fill="#a3aed0" />
                    <path d="M-5.5,-3 v-4 a5.5,5.5 0 0,1 11,0 v4" fill="none" stroke="#a3aed0" strokeWidth="3" />
                  </g>
                )}
              </g>
              {/* Labels drawn over the island. The button's aria-label already names it, so these stay out of the
                  accessibility tree (and let clicks through to the island). */}
              <g aria-hidden="true" pointerEvents="none">
                {checkpoints.map((p, ci) => (
                  <text key={ci} x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono Variable, monospace" fill={chapterDone(w.chapters[ci], progress) ? '#0a0c1a' : '#e8edff'}>{ci + 1}</text>
                ))}
                <g transform={`translate(${t.cx} ${t.cy - t.ry - 16})`}>
                  <text x="-142" y="1" fontSize="17" fontFamily="JetBrains Mono Variable, monospace" fill={unlocked ? w.accent : '#6f7aa0'}>{String(w.order).padStart(2, '0')}</text>
                  <text x="-110" y="1" fontSize="17" fontWeight="700" fontFamily="Poppins, sans-serif" letterSpacing="0.5" fill={unlocked ? '#e8edff' : '#8e9ac0'}>{w.name.toUpperCase()}</text>
                  {unlocked ? (
                    <text x="144" y="1" textAnchor="end" fontSize="16" fontFamily="JetBrains Mono Variable, monospace" fill="#a3aed0">{Math.round(stats.ratio * 100)}%</text>
                  ) : null}
                </g>
              </g>
              </Fragment>
            )
          })}

          {/* Player marker, drawn above every territory and ignoring pointer input */}
          <g transform={`translate(${playerAt.x} ${playerAt.y - 46})`} pointerEvents="none">
            <g className={reduceMotion ? undefined : 'animate-float'}>
              <path d="M0,40 L-8,26 L8,26 Z" fill="#ff4fd8" />
              <circle r="30" fill="#0c1020" />
              <foreignObject x="-29" y="-29" width="58" height="58">
                <CharacterAvatar character={character} tier={tier} variant="ring" className="h-full w-full" title={`You are here: ${character.name}`} />
              </foreignObject>
            </g>
          </g>
        </g>

      </svg>

      {/* Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        {[
          { label: 'Zoom in', icon: <Plus size={18} />, run: () => zoomAt(1.3) },
          { label: 'Zoom out', icon: <Minus size={18} />, run: () => zoomAt(1 / 1.3) },
          { label: 'Show whole map', icon: <Scan size={18} />, run: () => setView({ x: 0, y: 0, s: 1 }) },
        ].map((b) => (
          <button key={b.label} onClick={b.run} aria-label={b.label} title={b.label}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line-strong bg-night/90 text-dim backdrop-blur hover:border-neon-purple/60 hover:text-ink">
            {b.icon}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute left-4 top-4 hidden flex-col gap-1.5 rounded-xl border border-line bg-night/80 p-3 text-[11px] text-dim backdrop-blur md:flex">
        <Legend color="#985eff" label="Current chapter" />
        <Legend color="#a3ff66" label="Chapter cleared" />
        <Legend color="#ff4b64" label="Boss lair" hex />
        <span className="flex items-center gap-2"><Lock size={12} /> Locked world</span>
      </div>
    </div>
  )
}

function Legend({ color, label, hex }: { color: string; label: string; hex?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn('h-3 w-3 border-2', hex ? 'rotate-45 rounded-[2px]' : 'rounded-full')} style={{ borderColor: color, background: `${color}55` }} />
      {label}
    </span>
  )
}
