import React, { useState } from 'react'
import { Cloud } from 'lucide-react'
import { DEMO_USERS } from '../data/seed'
import { useApp } from '../context/AppContext'

export function LoginView() {
  const { company, login, loginAsDemoRole } = useApp()
  const [email, setEmail] = useState('harshal.admin@acme-corp.internal')
  const [password, setPassword] = useState('••••••••••••')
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

  return (
    <div className="login-shell">
      <section className="card login-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="brand-row" style={{ padding: 0 }}>
          <div className="brand-mark">
            <Cloud size={17} />
          </div>
          <div>
            <div className="brand-name">{company.companyName} CRM</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{company.instanceUrl}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          <label className="field-label">
            Email
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field-label">
            Password
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <div className="chip err">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div style={{ display: 'grid', gap: 6, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          {DEMO_USERS.map((u) => (
            <button
              key={u.id}
              type="button"
              className="persona-card"
              onClick={() => loginAsDemoRole(u.role)}
              disabled={loading}
            >
              <strong style={{ fontSize: 13 }}>{u.name}</strong>
              <span className="chip accent">{u.role}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
