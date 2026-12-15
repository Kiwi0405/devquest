import { useEffect, useRef } from 'react'

/**
 * Atmospheric drifting particles behind the app. Lightweight canvas, capped
 * particle count, pauses when the tab is hidden and renders a still frame when
 * motion is reduced.
 */
export function Starfield({ animate = true }: { animate?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const colors = ['0,229,255', '152,94,255', '71,123,255']
    let w = 0, h = 0, raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const count = window.innerWidth < 768 ? 28 : 60
    const parts = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3,
      v: Math.random() * 0.00012 + 0.00003, a: Math.random() * 0.5 + 0.15,
      c: colors[Math.floor(Math.random() * colors.length)],
    }))
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        ctx.beginPath()
        ctx.fillStyle = `rgba(${p.c},${p.a})`
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const tick = () => {
      for (const p of parts) { p.y -= p.v * 16; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random() } }
      draw()
      raf = requestAnimationFrame(tick)
    }
    resize()
    draw()
    if (animate) raf = requestAnimationFrame(tick)
    const onVis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && animate) raf = requestAnimationFrame(tick)
    }
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [animate])

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
}
