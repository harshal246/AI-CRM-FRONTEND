import React, { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { DEMO_USERS } from '../data/seed'
import { useApp } from '../context/AppContext'
import type { RoleId } from '../types/crm'
import { Logo } from './Logo'

export function LoginView() {
  const { company, login, loginAsDemoRole, theme, toggleTheme } = useApp()
  const [email, setEmail] = useState('harshal.admin@acme-corp.internal')
  const [password, setPassword] = useState('demo-company-pass')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleSignIn = async (roleId: RoleId) => {
    setError(null)
    setLoading(true)
    try {
      await loginAsDemoRole(roleId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell">
      <motion.section
        className="card login-card"
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <Logo size="lg" subtitle={`${company.companyName} · ${company.instanceUrl}`} />

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          <label className="field-label">
            Company Email
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="field-label">
            Password
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{ paddingRight: 38 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          {error && <div className="chip err">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <span>{loading ? 'Signing in…' : 'Sign In'}</span>
            {!loading && <ArrowRight size={14} />}
          </button>
        </form>

        <div style={{ display: 'grid', gap: 6, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--muted)', marginBottom: 2 }}>
            <span>Quick Role Access</span>
            <span className="chip">{company.demoMode ? 'Sandbox' : 'FastAPI'}</span>
          </div>
          {DEMO_USERS.map((u) => (
            <motion.button
              key={u.id}
              type="button"
              className="persona-card"
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => handleRoleSignIn(u.role)}
              disabled={loading}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{u.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{u.title}</div>
              </div>
              <span className="chip accent">{u.role}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>
    </div>
  )
}
