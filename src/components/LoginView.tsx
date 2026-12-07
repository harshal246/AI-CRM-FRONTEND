import React, { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { CrmIntegrationProvider } from '../types/crm'
import { ConnectorLogo } from './ConnectorLogo'
import { Logo } from './Logo'

const FEATURED_CRMS: Array<{ provider: CrmIntegrationProvider; name: string; tag: string }> = [
  { provider: 'zoho_mcp', name: 'Zoho MCP', tag: 'Streamable HTTP' },
  { provider: 'salesforce', name: 'Salesforce', tag: 'Managed OAuth' },
  { provider: 'hubspot', name: 'HubSpot', tag: 'OAuth 2.1' },
  { provider: 'pipedrive', name: 'Pipedrive', tag: 'MCP' },
]

export function LoginView() {
  const { company, login, theme, toggleTheme } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeCrmIdx, setActiveCrmIdx] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveCrmIdx((prev) => (prev + 1) % FEATURED_CRMS.length)
    }, 1800)
    return () => window.clearInterval(timer)
  }, [])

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
              placeholder="you@company.com"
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
                placeholder="Enter your password"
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

        <div style={{ display: 'grid', gap: 10, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--muted)' }}>
            <span>Supported CRM &amp; MCP Connectors</span>
            <span className="chip accent">{company.demoMode ? 'Sandbox' : 'FastAPI'}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            {FEATURED_CRMS.map((crm, idx) => {
              const isActive = idx === activeCrmIdx
              return (
                <motion.div
                  key={crm.provider}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: isActive ? -3 : 0,
                    scale: isActive ? 1.04 : 1,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 22,
                    delay: idx * 0.05,
                  }}
                  style={{
                    border: `1px solid ${isActive ? 'var(--accent)' : 'var(--line)'}`,
                    background: isActive ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    borderRadius: 12,
                    padding: '10px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    textAlign: 'center',
                    boxShadow: isActive ? '0 6px 18px rgba(99, 102, 241, 0.16)' : 'none',
                  }}
                >
                  <ConnectorLogo provider={crm.provider} size={34} />
                  <div style={{ fontSize: 11.5, fontWeight: 700, lineHeight: 1.2 }}>{crm.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', lineHeight: 1.1 }}>{crm.tag}</div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </motion.section>
    </div>
  )
}
