import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import '../styles/login.css'

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset'

function parseAuthHash(): { mode: AuthMode; resetToken: string } {
  const hash = window.location.hash || ''
  if (hash.startsWith('#reset-password')) {
    const queryIdx = hash.indexOf('?')
    const params = queryIdx >= 0 ? new URLSearchParams(hash.slice(queryIdx + 1)) : null
    return { mode: 'reset', resetToken: params?.get('token') ?? '' }
  }
  if (hash === '#forgot') return { mode: 'forgot', resetToken: '' }
  if (hash === '#signup') return { mode: 'signup', resetToken: '' }
  return { mode: 'login', resetToken: '' }
}

const STRENGTH_LEVELS: Array<[string, string]> = [
  ['', 'Use 8+ characters with a number and a symbol.'],
  ['#e5484d', 'Weak: add more characters.'],
  ['#f0a020', 'Fair: add a number or symbol.'],
  ['#6cc04a', 'Good: almost there.'],
  ['#14934a', 'Strong password.'],
]

function isValidEmail(v: string): boolean {
  return /^\S+@\S+\.\S+$/.test(v.trim())
}

function getPasswordStrength(v: string): number {
  if (!v) return 0
  let s = 0
  if (v.length >= 8) s++
  if (/\d/.test(v)) s++
  if (/[^A-Za-z0-9]/.test(v)) s++
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++
  return s === 0 ? 1 : s
}

export function LoginView() {
  const { login, signup, startGoogleLogin, requestPasswordReset, resetPassword, theme, toggleTheme } = useApp()
  const [googleBusy, setGoogleBusy] = useState(false)

  const initialHash = parseAuthHash()
  const [mode, setMode] = useState<AuthMode>(initialHash.mode)
  const [resetToken, setResetToken] = useState<string>(initialHash.resetToken)

  // Login form state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [loginShowPass, setLoginShowPass] = useState(false)
  const [keepSignedIn, setKeepSignedIn] = useState(true)
  const [loginBadEmail, setLoginBadEmail] = useState(false)
  const [loginBadPass, setLoginBadPass] = useState(false)
  const [loginStatus, setLoginStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [loginError, setLoginError] = useState<string | null>(null)

  // Signup form state
  const [signupName, setSignupName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPass, setSignupPass] = useState('')
  const [signupShowPass, setSignupShowPass] = useState(false)
  const [signupBadName, setSignupBadName] = useState(false)
  const [signupBadEmail, setSignupBadEmail] = useState(false)
  const [signupBadPass, setSignupBadPass] = useState(false)
  const [signupStatus, setSignupStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [signupError, setSignupError] = useState<string | null>(null)

  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotBadEmail, setForgotBadEmail] = useState(false)
  const [forgotStatus, setForgotStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [forgotError, setForgotError] = useState<string | null>(null)
  const [forgotNotice, setForgotNotice] = useState<string | null>(null)

  // Reset password form state
  const [resetPass, setResetPass] = useState('')
  const [resetConfirmPass, setResetConfirmPass] = useState('')
  const [resetShowPass, setResetShowPass] = useState(false)
  const [resetBadPass, setResetBadPass] = useState(false)
  const [resetBadConfirm, setResetBadConfirm] = useState(false)
  const [resetStatus, setResetStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetNotice, setResetNotice] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const loginFormRef = useRef<HTMLFormElement | null>(null)
  const signupFormRef = useRef<HTMLFormElement | null>(null)
  const forgotFormRef = useRef<HTMLFormElement | null>(null)
  const resetFormRef = useRef<HTMLFormElement | null>(null)
  const [stageHeight, setStageHeight] = useState<number>(380)

  const fitStage = useCallback(() => {
    const activeForm =
      mode === 'login'
        ? loginFormRef.current
        : mode === 'signup'
          ? signupFormRef.current
          : mode === 'forgot'
            ? forgotFormRef.current
            : resetFormRef.current
    if (activeForm) {
      setStageHeight(activeForm.offsetHeight + 12)
    }
  }, [mode])

  useLayoutEffect(() => {
    fitStage()
  }, [
    fitStage,
    loginBadEmail,
    loginBadPass,
    loginError,
    signupBadName,
    signupBadEmail,
    signupBadPass,
    signupError,
    signupPass,
    forgotBadEmail,
    forgotError,
    forgotNotice,
    resetBadPass,
    resetBadConfirm,
    resetError,
    resetNotice,
    resetPass,
  ])

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseAuthHash()
      setMode(parsed.mode)
      if (parsed.resetToken) {
        setResetToken(parsed.resetToken)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    window.addEventListener('resize', fitStage)
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(fitStage)
    }
    return () => window.removeEventListener('resize', fitStage)
  }, [fitStage])

  const switchMode = (next: AuthMode) => {
    setMode(next)
    if (next === 'forgot') {
      setForgotError(null)
      setForgotNotice(null)
      setForgotStatus('idle')
      if (loginEmail && !forgotEmail) setForgotEmail(loginEmail)
    }
    if (next === 'reset') {
      setResetError(null)
      setResetNotice(null)
      setResetStatus('idle')
    }
    try {
      const hashTarget = next === 'reset' ? '#reset-password' : `#${next}`
      window.history.replaceState(null, '', hashTarget)
    } catch {
      // ignore
    }
  }

  // Interactive particle canvas on left showcase
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    const host = cv.parentElement
    if (!ctx || !host) return

    let W = 0
    let H = 0
    let mx = -999
    let my = -999
    let px = 0
    let py = 0
    let tick = 0
    let rgb = '21,22,26'
    let rafId = 0

    interface Particle {
      x: number; y: number; vx: number; vy: number; z: number; r: number;
      k: number; h: string | null; p: number; a: number; va: number; sx: number; sy: number;
    }
    interface Spark { x: number; y: number; vx: number; vy: number; l: number; c: string; }
    interface Ripple { x: number; y: number; r: number; c: string; }
    interface Star { x: number; y: number; vx: number; vy: number; l: number; }
    interface Pulse { a: number; b: number; t: number; c: string; }

    let P: Particle[] = []
    const S: Spark[] = []
    const R: Ripple[] = []
    const ST: Star[] = []
    const PL: Pulse[] = []

    let still = false
    try {
      still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      // ignore
    }

    const hues = ['108,124,255', '61,220,151', '179,95,214', '255,106,69']
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)
    const hexToRgb = (c: string) => {
      const cleaned = c.trim().replace('#', '')
      if (cleaned.length !== 6) return rgb
      return `${parseInt(cleaned.slice(0, 2), 16)},${parseInt(cleaned.slice(2, 4), 16)},${parseInt(cleaned.slice(4, 6), 16)}`
    }

    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2)
      W = host.clientWidth
      H = host.clientHeight
      cv.width = W * d
      cv.height = H * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      const n = Math.max(180, Math.min(520, Math.round((W * H) / 2600)))
      P = []
      for (let i = 0; i < n; i++) {
        const q = Math.random()
        P.push({
          x: rnd(0, W),
          y: rnd(0, H),
          vx: rnd(-0.65, 0.65),
          vy: rnd(-0.65, 0.65),
          z: rnd(0.4, 1.35),
          r: rnd(0.9, 2.6),
          k: q < 0.55 ? 0 : q < 0.67 ? 1 : q < 0.77 ? 2 : q < 0.85 ? 3 : 4,
          h: Math.random() < 0.42 ? hues[(Math.random() * 4) | 0] : null,
          p: rnd(0, 6.28),
          a: rnd(0, 6.28),
          va: rnd(-0.045, 0.045),
          sx: 0,
          sy: 0,
        })
      }
    }

    const burst = (x: number, y: number, n: number) => {
      for (let i = 0; i < n && S.length < 520; i++) {
        const a = rnd(0, 6.28)
        const s = rnd(1.5, 5.4)
        S.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: rnd(0.9, 1.6), c: hues[(Math.random() * 4) | 0] })
      }
    }
    const ripple = (x: number, y: number) => {
      R.push({ x, y, r: 4, c: hues[(Math.random() * 3) | 0] })
    }

    const onMouseMove = (e: MouseEvent) => {
      const r = host.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
      if (S.length < 520) {
        S.push({ x: mx, y: my, vx: rnd(-0.9, 0.9), vy: rnd(-0.9, 0.9), l: 1.1, c: hues[(Math.random() * 4) | 0] })
      }
    }
    const onMouseLeave = () => {
      mx = -999
      my = -999
    }
    const onClick = (e: MouseEvent) => {
      const r = host.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      ripple(x, y)
      burst(x, y, 36)
    }

    host.addEventListener('mousemove', onMouseMove)
    host.addEventListener('mouseleave', onMouseLeave)
    host.addEventListener('click', onClick)

    const glow = (x: number, y: number, r: number, c: string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${c},${a})`)
      g.addColorStop(1, `rgba(${c},0)`)
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    const frame = (ts: number) => {
      const t = (ts || 0) / 1000
      tick++
      if (tick % 30 === 1) {
        rgb = hexToRgb(getComputedStyle(host).getPropertyValue('--auth-text') || '#15161a')
      }
      const tx = mx > 0 ? (mx - W / 2) / W : 0
      const ty = mx > 0 ? (my - H / 2) / H : 0
      px += (tx - px) * 0.05
      py += (ty - py) * 0.05
      ctx.clearRect(0, 0, W, H)

      for (let i = 0; i < 4; i++) {
        glow(
          W * (0.5 + 0.42 * Math.sin(t * 0.24 + i * 1.7)),
          H * (0.5 + 0.42 * Math.cos(t * 0.2 + i * 1.4)),
          W * 0.72,
          ['108,124,255', '61,220,151', '179,95,214', '255,106,69'][i],
          0.2
        )
      }
      if (mx > 0) glow(mx, my, 170, '108,124,255', 0.16)

      const cx = W * 0.72 + px * 40
      const cy = H * 0.28 + py * 40
      for (let i = 0; i < 3; i++) {
        const rr = 70 + i * 55
        ctx.strokeStyle = `rgba(${rgb},.13)`
        ctx.setLineDash([4, 8])
        ctx.lineDashOffset = t * (i % 2 ? -22 : 22)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(cx, cy, rr, 0, 6.283)
        ctx.stroke()
        ctx.setLineDash([])
        const an = t * (0.5 - i * 0.14) * (i % 2 ? -1 : 1) + i * 2
        const ox = cx + Math.cos(an) * rr
        const oy = cy + Math.sin(an) * rr
        glow(ox, oy, 16, hues[i], 0.5)
        ctx.fillStyle = `rgba(${hues[i]},1)`
        ctx.beginPath()
        ctx.arc(ox, oy, 3, 0, 6.283)
        ctx.fill()
      }
      glow(cx, cy, 60 + Math.sin(t * 2) * 8, '108,124,255', 0.3)

      for (let i = R.length - 1; i >= 0; i--) {
        const rp = R[i]
        rp.r += 2.4
        const al = 1 - rp.r / 260
        if (al <= 0) {
          R.splice(i, 1)
          continue
        }
        ctx.strokeStyle = `rgba(${rp.c},${(al * 0.6).toFixed(3)})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(rp.x, rp.y, rp.r, 0, 6.283)
        ctx.stroke()
      }
      if (!still && tick % 210 === 0) ripple(rnd(W * 0.1, W * 0.9), rnd(H * 0.1, H * 0.9))

      if (!still && Math.random() < 0.014 && ST.length < 3) {
        ST.push({ x: rnd(-60, W * 0.7), y: rnd(-30, H * 0.4), vx: rnd(8, 13), vy: rnd(4, 7), l: 1 })
      }
      for (let i = ST.length - 1; i >= 0; i--) {
        const s = ST[i]
        s.x += s.vx
        s.y += s.vy
        s.l -= 0.012
        if (s.l <= 0 || s.x > W + 100 || s.y > H + 100) {
          ST.splice(i, 1)
          continue
        }
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 10, s.y - s.vy * 10)
        g.addColorStop(0, `rgba(108,124,255,${s.l})`)
        g.addColorStop(1, 'rgba(108,124,255,0)')
        ctx.strokeStyle = g
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 10, s.y - s.vy * 10)
        ctx.stroke()
        glow(s.x, s.y, 12, '255,255,255', 0.5 * s.l)
      }

      const n = P.length
      for (let i = 0; i < n; i++) {
        const a = P[i]
        if (!still) {
          const dx = a.x - mx
          const dy = a.y - my
          const dd = dx * dx + dy * dy
          if (dd < 26000) {
            const f = 1 - dd / 26000
            const m = Math.sqrt(dd) || 1
            a.vx += (dx / m) * f * 0.2
            a.vy += (dy / m) * f * 0.2
          }
          a.vx = a.vx * 0.985 + rnd(-0.012, 0.012)
          a.vy = a.vy * 0.985 + rnd(-0.012, 0.012)
          a.x += a.vx * a.z
          a.y += a.vy * a.z
          a.p += 0.04
          a.a += a.va
          if (a.x < -12) a.x = W + 12
          if (a.x > W + 12) a.x = -12
          if (a.y < -12) a.y = H + 12
          if (a.y > H + 12) a.y = -12
        }
        a.sx = a.x + px * a.z * 60
        a.sy = a.y + py * a.z * 60
      }

      for (let i = 0; i < n; i++) {
        const a = P[i]
        for (let j = i + 1; j < n; j++) {
          const b = P[j]
          const x = a.sx - b.sx
          const y = a.sy - b.sy
          const d = x * x + y * y
          if (d < 12100) {
            ctx.strokeStyle = `rgba(${rgb},${(0.24 * (1 - d / 12100) * Math.min(a.z, b.z)).toFixed(3)})`
            ctx.lineWidth = 0.8
            ctx.beginPath()
            ctx.moveTo(a.sx, a.sy)
            ctx.lineTo(b.sx, b.sy)
            ctx.stroke()
            if (!still && PL.length < 16 && Math.random() < 0.0006) {
              PL.push({ a: i, b: j, t: 0, c: hues[(Math.random() * 4) | 0] })
            }
          }
        }
        const mdx = a.sx - mx
        const mdy = a.sy - my
        const md = mdx * mdx + mdy * mdy
        if (md < 28000) {
          ctx.strokeStyle = `rgba(108,124,255,${(0.6 * (1 - md / 28000)).toFixed(3)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(a.sx, a.sy)
          ctx.lineTo(mx, my)
          ctx.stroke()
        }
        const pr = a.r * a.z * (1 + Math.sin(a.p) * 0.3)
        const col = a.h || rgb
        const al = a.h ? 0.95 : 0.5 * a.z
        if (a.k === 4) {
          glow(a.sx, a.sy, pr * 9, a.h || '108,124,255', 0.35)
          ctx.fillStyle = `rgba(${a.h || '108,124,255'},.95)`
          ctx.beginPath()
          ctx.arc(a.sx, a.sy, pr * 1.3, 0, 6.283)
          ctx.fill()
        } else if (a.k === 1) {
          ctx.strokeStyle = `rgba(${col},${al.toFixed(2)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(a.sx, a.sy, pr * 2.6, 0, 6.283)
          ctx.stroke()
        } else if (a.k === 2) {
          const L = pr * 3
          ctx.strokeStyle = `rgba(${col},${al.toFixed(2)})`
          ctx.lineWidth = 1.2
          ctx.save()
          ctx.translate(a.sx, a.sy)
          ctx.rotate(a.a)
          ctx.beginPath()
          ctx.moveTo(-L, 0)
          ctx.lineTo(L, 0)
          ctx.moveTo(0, -L)
          ctx.lineTo(0, L)
          ctx.stroke()
          ctx.restore()
        } else if (a.k === 3) {
          const D = pr * 2.4
          ctx.fillStyle = `rgba(${col},${al.toFixed(2)})`
          ctx.save()
          ctx.translate(a.sx, a.sy)
          ctx.rotate(a.a + 0.785)
          ctx.fillRect(-D / 2, -D / 2, D, D)
          ctx.restore()
        } else {
          if (a.h) glow(a.sx, a.sy, pr * 5, a.h, 0.25)
          ctx.fillStyle = `rgba(${col},${al.toFixed(2)})`
          ctx.beginPath()
          ctx.arc(a.sx, a.sy, pr, 0, 6.283)
          ctx.fill()
        }
      }

      for (let i = PL.length - 1; i >= 0; i--) {
        const u = PL[i]
        u.t += 0.025
        if (u.t >= 1) {
          PL.splice(i, 1)
          continue
        }
        const A = P[u.a]
        const B = P[u.b]
        const ux = A.sx + (B.sx - A.sx) * u.t
        const uy = A.sy + (B.sy - A.sy) * u.t
        glow(ux, uy, 14, u.c, 0.7)
        ctx.fillStyle = `rgba(${u.c},1)`
        ctx.beginPath()
        ctx.arc(ux, uy, 2.2, 0, 6.283)
        ctx.fill()
      }

      for (let i = S.length - 1; i >= 0; i--) {
        const k = S[i]
        k.x += k.vx
        k.y += k.vy
        k.vx *= 0.96
        k.vy = k.vy * 0.96 + 0.02
        k.l -= 0.022
        if (k.l <= 0) {
          S.splice(i, 1)
          continue
        }
        const ka = Math.min(1, k.l)
        glow(k.x, k.y, 9, k.c, 0.45 * ka)
        ctx.fillStyle = `rgba(${k.c},${ka.toFixed(2)})`
        ctx.beginPath()
        ctx.arc(k.x, k.y, 1.6, 0, 6.283)
        ctx.fill()
      }

      if (!still) rafId = window.requestAnimationFrame(frame)
    }

    size()
    rafId = window.requestAnimationFrame(frame)
    const onResize = () => {
      size()
      if (still) frame(0)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      host.removeEventListener('mousemove', onMouseMove)
      host.removeEventListener('mouseleave', onMouseLeave)
      host.removeEventListener('click', onClick)
    }
  }, [])

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError(null)
    const badE = !isValidEmail(loginEmail)
    const badP = loginPass.trim().length === 0
    setLoginBadEmail(badE)
    setLoginBadPass(badP)
    if (badE || badP) return

    setLoginStatus('loading')
    try {
      await login(loginEmail.trim(), loginPass)
      setLoginStatus('done')
    } catch (err) {
      setLoginStatus('idle')
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed')
    }
  }

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSignupError(null)
    const badN = signupName.trim().length === 0
    const badE = !isValidEmail(signupEmail)
    const badP = signupPass.length < 8
    setSignupBadName(badN)
    setSignupBadEmail(badE)
    setSignupBadPass(badP)
    if (badN || badE || badP) return

    setSignupStatus('loading')
    try {
      await signup(signupName.trim(), signupEmail.trim(), signupPass)
      setSignupStatus('done')
    } catch (err) {
      setSignupStatus('idle')
      setSignupError(err instanceof Error ? err.message : 'Account creation failed')
    }
  }

  const handleGoogleClick = async () => {
    setLoginError(null)
    setSignupError(null)
    setGoogleBusy(true)
    try {
      await startGoogleLogin()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed'
      if (mode === 'login') setLoginError(msg)
      else setSignupError(msg)
    } finally {
      setGoogleBusy(false)
    }
  }

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError(null)
    setForgotNotice(null)
    const badE = !isValidEmail(forgotEmail)
    setForgotBadEmail(badE)
    if (badE) return

    setForgotStatus('loading')
    try {
      const msg = await requestPasswordReset(forgotEmail.trim())
      setForgotStatus('done')
      setForgotNotice(msg)
    } catch (err) {
      setForgotStatus('idle')
      setForgotError(err instanceof Error ? err.message : 'Could not send reset email')
    }
  }

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setResetError(null)
    setResetNotice(null)
    const badP = resetPass.length < 8
    const badC = resetConfirmPass !== resetPass || resetConfirmPass.length === 0
    setResetBadPass(badP)
    setResetBadConfirm(badC)
    if (badP || badC) return
    if (!resetToken.trim()) {
      setResetError('Reset link is missing or invalid. Please request a new password reset.')
      return
    }

    setResetStatus('loading')
    try {
      const msg = await resetPassword(resetToken.trim(), resetPass)
      setResetStatus('done')
      setResetNotice(msg)
    } catch (err) {
      setResetStatus('idle')
      setResetError(err instanceof Error ? err.message : 'Password reset failed')
    }
  }

  const strength = getPasswordStrength(signupPass)
  const resetStrength = getPasswordStrength(resetPass)
  const showTabsAndGoogle = mode === 'login' || mode === 'signup'

  return (
    <div className="auth-shell">
      <section className="auth-show">
        <div className="auth-brand">
          <div className="auth-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v10M7 12h10" />
            </svg>
            <i />
          </div>
          <div>
            <h1>AI CRM</h1>
            <p>AI CRM Workspace</p>
          </div>
        </div>
        <h2>Ask your CRM anything.</h2>
        <p className="auth-sub">
          Connect HubSpot, Zoho, Salesforce or Pipedrive and query live customer data in plain English.
        </p>
        <canvas ref={canvasRef} aria-hidden="true" />
      </section>

      <section className="auth-pane">
        <button
          type="button"
          className={`auth-tgl ${theme === 'dark' ? 'flip' : ''}`}
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          <i />
        </button>

        <div className="auth-box">
          {showTabsAndGoogle && (
            <div className={`auth-seg ${mode === 'signup' ? 's' : ''}`}>
              <i />
              <button
                type="button"
                className={mode === 'login' ? 'on' : ''}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                className={mode === 'signup' ? 'on' : ''}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>
          )}

          <div className="auth-stage" style={{ height: stageHeight }}>
            <form
              ref={loginFormRef}
              className={`auth-frm auth-frm-login ${mode !== 'login' ? 'off' : ''}`}
              onSubmit={handleLoginSubmit}
              noValidate
            >
              <h3>Welcome back</h3>
              <p className="auth-lead">Sign in to your workspace.</p>

              <div className={`auth-fld ${loginBadEmail ? 'bad' : ''}`}>
                <label htmlFor="le">Company email</label>
                <input
                  id="le"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value)
                    setLoginBadEmail(false)
                  }}
                  placeholder="you@company.com"
                  autoComplete="email"
                />
                <div className="auth-msg">Enter a valid company email.</div>
              </div>

              <div className={`auth-fld ${loginBadPass ? 'bad' : ''}`}>
                <label htmlFor="lp">Password</label>
                <input
                  id="lp"
                  type={loginShowPass ? 'text' : 'password'}
                  value={loginPass}
                  onChange={(e) => {
                    setLoginPass(e.target.value)
                    setLoginBadPass(false)
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  className={`auth-eye ${loginShowPass ? 'on' : ''}`}
                  onClick={() => setLoginShowPass((v) => !v)}
                  aria-label={loginShowPass ? 'Hide password' : 'Show password'}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    <path className="sl" d="M3 3l18 18" />
                  </svg>
                </button>
                <div className="auth-msg">Enter your password.</div>
              </div>

              {loginError && <div className="auth-msg" style={{ display: 'block', marginBottom: 12 }}>{loginError}</div>}

              <div className="auth-row">
                <label className="auth-chk">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                  />
                  Keep me signed in
                </label>
                <a
                  className="auth-link"
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault()
                    switchMode('forgot')
                  }}
                >
                  Forgot password?
                </a>
              </div>

              <button
                className={`auth-go ${loginStatus === 'loading' ? 'load' : loginStatus === 'done' ? 'done' : ''}`}
                type="submit"
                disabled={loginStatus === 'loading'}
              >
                <span className="t">{loginStatus === 'done' ? 'Signed in' : 'Sign in'}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <span className="auth-sp" />
              </button>

              <div className="auth-foot">
                New here?{' '}
                <button type="button" onClick={() => switchMode('signup')}>
                  Create an account
                </button>
              </div>
            </form>

            <form
              ref={signupFormRef}
              className={`auth-frm auth-frm-signup ${mode !== 'signup' ? 'off' : ''}`}
              onSubmit={handleSignupSubmit}
              noValidate
            >
              <h3>Create your account</h3>
              <p className="auth-lead">Set up your workspace in a minute.</p>

              <div className={`auth-fld ${signupBadName ? 'bad' : ''}`}>
                <label htmlFor="sn">Full name</label>
                <input
                  id="sn"
                  type="text"
                  value={signupName}
                  onChange={(e) => {
                    setSignupName(e.target.value)
                    setSignupBadName(false)
                  }}
                  placeholder="Your name"
                  autoComplete="name"
                />
                <div className="auth-msg">Enter your name.</div>
              </div>

              <div className={`auth-fld ${signupBadEmail ? 'bad' : ''}`}>
                <label htmlFor="se">Company email</label>
                <input
                  id="se"
                  type="email"
                  value={signupEmail}
                  onChange={(e) => {
                    setSignupEmail(e.target.value)
                    setSignupBadEmail(false)
                  }}
                  placeholder="you@company.com"
                  autoComplete="email"
                />
                <div className="auth-msg">Enter a valid company email.</div>
              </div>

              <div className={`auth-fld ${signupBadPass ? 'bad' : ''}`}>
                <label htmlFor="sp">Password</label>
                <input
                  id="sp"
                  type={signupShowPass ? 'text' : 'password'}
                  value={signupPass}
                  onChange={(e) => {
                    setSignupPass(e.target.value)
                    setSignupBadPass(false)
                  }}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  className={`auth-eye ${signupShowPass ? 'on' : ''}`}
                  onClick={() => setSignupShowPass((v) => !v)}
                  aria-label={signupShowPass ? 'Hide password' : 'Show password'}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    <path className="sl" d="M3 3l18 18" />
                  </svg>
                </button>
                <div className="auth-meter">
                  {[0, 1, 2, 3].map((i) => (
                    <i
                      key={i}
                      className={i < strength ? 'f' : ''}
                      style={
                        STRENGTH_LEVELS[strength][0]
                          ? ({ '--c': STRENGTH_LEVELS[strength][0] } as React.CSSProperties)
                          : undefined
                      }
                    />
                  ))}
                </div>
                <div className="auth-hint">{STRENGTH_LEVELS[strength][1]}</div>
                <div className="auth-msg">Choose a password with at least 8 characters.</div>
              </div>

              {signupError && <div className="auth-msg" style={{ display: 'block', marginBottom: 12 }}>{signupError}</div>}

              <button
                className={`auth-go ${signupStatus === 'loading' ? 'load' : signupStatus === 'done' ? 'done' : ''}`}
                type="submit"
                disabled={signupStatus === 'loading'}
              >
                <span className="t">{signupStatus === 'done' ? 'Account created' : 'Create account'}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <span className="auth-sp" />
              </button>

              <div className="auth-foot">
                Already have an account?{' '}
                <button type="button" onClick={() => switchMode('login')}>
                  Sign in
                </button>
              </div>
            </form>

            <form
              ref={forgotFormRef}
              className={`auth-frm auth-frm-signup ${mode !== 'forgot' ? 'off' : ''}`}
              onSubmit={handleForgotSubmit}
              noValidate
            >
              <h3>Reset password</h3>
              <p className="auth-lead">Enter your email and we will send you a reset link.</p>

              <div className={`auth-fld ${forgotBadEmail ? 'bad' : ''}`}>
                <label htmlFor="fe">Company email</label>
                <input
                  id="fe"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value)
                    setForgotBadEmail(false)
                  }}
                  placeholder="you@company.com"
                  autoComplete="email"
                />
                <div className="auth-msg">Enter a valid company email.</div>
              </div>

              {forgotError && <div className="auth-msg" style={{ display: 'block', marginBottom: 12 }}>{forgotError}</div>}
              {forgotNotice && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(20, 147, 74, 0.12)',
                    color: '#14934a',
                    fontSize: 13,
                    lineHeight: 1.45,
                  }}
                >
                  {forgotNotice}
                </div>
              )}

              <button
                className={`auth-go ${forgotStatus === 'loading' ? 'load' : forgotStatus === 'done' ? 'done' : ''}`}
                type="submit"
                disabled={forgotStatus === 'loading'}
              >
                <span className="t">{forgotStatus === 'done' ? 'Reset link sent' : 'Send reset link'}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <span className="auth-sp" />
              </button>

              <div className="auth-foot">
                Remembered your password?{' '}
                <button type="button" onClick={() => switchMode('login')}>
                  Back to sign in
                </button>
              </div>
            </form>

            <form
              ref={resetFormRef}
              className={`auth-frm auth-frm-signup ${mode !== 'reset' ? 'off' : ''}`}
              onSubmit={handleResetSubmit}
              noValidate
            >
              <h3>Choose a new password</h3>
              <p className="auth-lead">Set a strong password for your workspace.</p>

              <div className={`auth-fld ${resetBadPass ? 'bad' : ''}`}>
                <label htmlFor="rp">New password</label>
                <input
                  id="rp"
                  type={resetShowPass ? 'text' : 'password'}
                  value={resetPass}
                  onChange={(e) => {
                    setResetPass(e.target.value)
                    setResetBadPass(false)
                  }}
                  placeholder="Create a new password"
                  autoComplete="new-password"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  className={`auth-eye ${resetShowPass ? 'on' : ''}`}
                  onClick={() => setResetShowPass((v) => !v)}
                  aria-label={resetShowPass ? 'Hide password' : 'Show password'}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    <path className="sl" d="M3 3l18 18" />
                  </svg>
                </button>
                <div className="auth-meter">
                  {[0, 1, 2, 3].map((i) => (
                    <i
                      key={i}
                      className={i < resetStrength ? 'f' : ''}
                      style={
                        STRENGTH_LEVELS[resetStrength][0]
                          ? ({ '--c': STRENGTH_LEVELS[resetStrength][0] } as React.CSSProperties)
                          : undefined
                      }
                    />
                  ))}
                </div>
                <div className="auth-hint">{STRENGTH_LEVELS[resetStrength][1]}</div>
                <div className="auth-msg">Choose a password with at least 8 characters.</div>
              </div>

              <div className={`auth-fld ${resetBadConfirm ? 'bad' : ''}`}>
                <label htmlFor="rc">Confirm password</label>
                <input
                  id="rc"
                  type={resetShowPass ? 'text' : 'password'}
                  value={resetConfirmPass}
                  onChange={(e) => {
                    setResetConfirmPass(e.target.value)
                    setResetBadConfirm(false)
                  }}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                />
                <div className="auth-msg">Passwords do not match.</div>
              </div>

              {resetError && <div className="auth-msg" style={{ display: 'block', marginBottom: 12 }}>{resetError}</div>}
              {resetNotice && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(20, 147, 74, 0.12)',
                    color: '#14934a',
                    fontSize: 13,
                    lineHeight: 1.45,
                  }}
                >
                  {resetNotice}
                </div>
              )}

              {resetStatus === 'done' ? (
                <button
                  className="auth-go done"
                  type="button"
                  onClick={() => switchMode('login')}
                >
                  <span className="t">Sign in with new password</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              ) : (
                <button
                  className={`auth-go ${resetStatus === 'loading' ? 'load' : ''}`}
                  type="submit"
                  disabled={resetStatus === 'loading'}
                >
                  <span className="t">Update password</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                  <span className="auth-sp" />
                </button>
              )}

              <div className="auth-foot">
                Need a new link?{' '}
                <button type="button" onClick={() => switchMode('forgot')}>
                  Request another reset
                </button>
              </div>
            </form>
          </div>

          {showTabsAndGoogle && (
            <>
              <div className="auth-or">or</div>

              <button
                type="button"
                className="auth-google"
                onClick={handleGoogleClick}
                disabled={googleBusy}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>{googleBusy ? 'Redirecting to Google…' : 'Continue with Google'}</span>
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
