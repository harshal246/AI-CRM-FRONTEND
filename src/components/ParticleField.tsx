import { useEffect, useRef } from 'react'

interface ParticleFieldProps {
  /** 'full' for hero/landing backdrops, 'subtle' for workspace pages */
  density?: 'full' | 'subtle'
  /** Optional click burst effect */
  interactive?: boolean
  className?: string
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  h: string | null
  phase: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  c: string
}

interface Ripple {
  x: number
  y: number
  r: number
  c: string
}

const HUES = ['108,124,255', '61,220,151', '179,95,214', '255,106,69']

export function ParticleField({
  density = 'subtle',
  interactive = true,
  className,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return

    let still = false
    try {
      still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      // ignore
    }

    const isFull = density === 'full'
    const baseOpacity = isFull ? 0.92 : 0.72
    const maxDist = isFull ? 145 : 130
    const linkAlpha = isFull ? 0.34 : 0.24

    let W = 0
    let H = 0
    let mx = -999
    let my = -999
    let tick = 0
    let inkRgb = '20,20,22'
    let rafId = 0

    let particles: Particle[] = []
    const sparks: Spark[] = []
    const ripples: Ripple[] = []

    const rnd = (a: number, b: number) => a + Math.random() * (b - a)

    const hexToRgb = (hex: string) => {
      const cleaned = hex.trim().replace('#', '')
      if (cleaned.length !== 6) return inkRgb
      const n = parseInt(cleaned, 16)
      if (Number.isNaN(n)) return inkRgb
      return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
    }

    const refreshInk = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--ink') || '#141416'
      if (raw.trim().startsWith('#')) {
        inkRgb = hexToRgb(raw)
      }
    }

    const resize = () => {
      const parent = cv.parentElement
      const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight }
      const d = Math.min(window.devicePixelRatio || 1, 2)
      W = Math.max(1, Math.round(rect.width))
      H = Math.max(1, Math.round(rect.height))
      cv.width = W * d
      cv.height = H * d
      ctx.setTransform(d, 0, 0, d, 0, 0)

      const divisor = isFull ? 11000 : 18000
      const cap = isFull ? 95 : 55
      const floor = isFull ? 45 : 28
      const count = Math.max(floor, Math.min(cap, Math.round((W * H) / divisor)))
      particles = []
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rnd(0, W),
          y: rnd(0, H),
          vx: rnd(isFull ? -0.6 : -0.4, isFull ? 0.6 : 0.4),
          vy: rnd(isFull ? -0.6 : -0.4, isFull ? 0.6 : 0.4),
          r: rnd(isFull ? 1.5 : 1.3, isFull ? 3.2 : 2.6),
          h: Math.random() < (isFull ? 0.78 : 0.72) ? HUES[(Math.random() * HUES.length) | 0] : null,
          phase: rnd(0, Math.PI * 2),
        })
      }
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!interactive) return
      const rect = cv.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) {
        mx = x
        my = y
        if (sparks.length < (isFull ? 120 : 55) && Math.random() < (isFull ? 0.65 : 0.35)) {
          sparks.push({
            x,
            y,
            vx: rnd(-0.6, 0.6),
            vy: rnd(-0.6, 0.6),
            life: rnd(0.55, 1.0),
            c: HUES[(Math.random() * HUES.length) | 0],
          })
        }
      } else {
        mx = -999
        my = -999
      }
    }

    const onClick = (e: MouseEvent) => {
      if (!interactive) return
      const rect = cv.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return
      ripples.push({ x, y, r: 4, c: HUES[(Math.random() * 3) | 0] })
      const burstCount = isFull ? 18 : 10
      for (let i = 0; i < burstCount && sparks.length < 180; i++) {
        const a = rnd(0, Math.PI * 2)
        const s = rnd(1.0, isFull ? 3.8 : 2.6)
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: rnd(0.6, 1.15),
          c: HUES[(Math.random() * HUES.length) | 0],
        })
      }
    }

    const drawFrame = (ts: number) => {
      const t = (ts || 0) / 1000
      tick++
      if (tick % 45 === 1) refreshInk()

      ctx.clearRect(0, 0, W, H)

      // Update & draw connecting lines
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        if (!still) {
          p.x += p.vx
          p.y += p.vy
          if (p.x < -12) p.x = W + 12
          if (p.x > W + 12) p.x = -12
          if (p.y < -12) p.y = H + 12
          if (p.y > H + 12) p.y = -12

          // Gentle mouse repulsion
          const dxm = p.x - mx
          const dym = p.y - my
          const dm = Math.hypot(dxm, dym)
          if (dm > 0 && dm < 110) {
            const push = (1 - dm / 110) * 0.45
            p.x += (dxm / dm) * push
            p.y += (dym / dm) * push
          }
        }

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j]
          const dist = Math.hypot(p.x - q.x, p.y - q.y)
          if (dist < maxDist) {
            const a = (1 - dist / maxDist) * linkAlpha
            const col = p.h || q.h || inkRgb
            ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`
            ctx.lineWidth = 0.85
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.stroke()
          }
        }

        // Link nearby particles to cursor
        const dm = Math.hypot(p.x - mx, p.y - my)
        if (dm < 155) {
          const a = (1 - dm / 155) * (isFull ? 0.52 : 0.36)
          ctx.strokeStyle = `rgba(${p.h || '108,124,255'},${a.toFixed(3)})`
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mx, my)
          ctx.stroke()
        }
      }

      // Draw particles with soft glow
      for (const p of particles) {
        const pulse = 0.78 + Math.sin(t * 2.2 + p.phase) * 0.22
        const col = p.h || inkRgb
        if (p.h) {
          const gr = p.r * (isFull ? 6.4 : 5.6)
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr)
          g.addColorStop(0, `rgba(${col},${(baseOpacity * 0.62 * pulse).toFixed(3)})`)
          g.addColorStop(1, `rgba(${col},0)`)
          ctx.fillStyle = g
          ctx.fillRect(p.x - gr, p.y - gr, gr * 2, gr * 2)
        }
        ctx.fillStyle = `rgba(${col},${(baseOpacity * pulse).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw mouse sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx
        s.y += s.vy
        s.vx *= 0.96
        s.vy *= 0.96
        s.life -= 0.025
        if (s.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        ctx.fillStyle = `rgba(${s.c},${(s.life * (isFull ? 0.75 : 0.45)).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, 1.5 * s.life + 0.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]
        rp.r += isFull ? 3.2 : 2.5
        const alpha = Math.max(0, (1 - rp.r / (isFull ? 160 : 110)) * (isFull ? 0.4 : 0.24))
        if (alpha <= 0.01) {
          ripples.splice(i, 1)
          continue
        }
        ctx.strokeStyle = `rgba(${rp.c},${alpha.toFixed(3)})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (!still) {
        rafId = window.requestAnimationFrame(drawFrame)
      }
    }

    refreshInk()
    resize()
    rafId = window.requestAnimationFrame(drawFrame)

    const ro = new ResizeObserver(resize)
    if (cv.parentElement) ro.observe(cv.parentElement)
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('click', onClick, { passive: true })

    return () => {
      window.cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('click', onClick)
    }
  }, [density, interactive])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}
