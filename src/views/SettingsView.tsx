import { motion } from 'motion/react'
import { ThemeToggle } from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function SettingsView() {
  const { user, roles, company, updateCompanyConfig } = useApp()

  return (
    <div className="grid-2">
      <motion.section
        className="card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: EASE }}
        whileHover={{ y: -2 }}
      >
        <div className="card-head">
          <h2 className="card-title">Profile</h2>
          <ThemeToggle size="sm" />
        </div>

        {user && (
          <>
            <div className="setting-row">
              <span>Name</span>
              <strong>{user.name}</strong>
            </div>
            <div className="setting-row">
              <span>Email</span>
              <code className="mono">{user.email}</code>
            </div>
            <div className="setting-row">
              <span>Role</span>
              <span className="chip accent">{roles[user.role]?.name ?? user.role}</span>
            </div>
            <div className="setting-row">
              <span>Tables</span>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {roles[user.role]?.allowedTables.map((t) => (
                  <span key={t} className="chip">{t}</span>
                ))}
              </div>
            </div>
          </>
        )}
      </motion.section>

      <motion.section
        className="card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.08, ease: EASE }}
        whileHover={{ y: -2 }}
      >
        <div className="card-head">
          <h2 className="card-title">Deployment Config</h2>
        </div>

        <div className="form-grid">
          <label className="field-label">
            Company Name
            <input
              className="input"
              value={company.companyName}
              onChange={(e) => updateCompanyConfig({ companyName: e.target.value })}
            />
          </label>
          <label className="field-label">
            Backend API (VITE_API_BASE_URL)
            <input
              className="input"
              value={company.apiBaseUrl}
              onChange={(e) => updateCompanyConfig({ apiBaseUrl: e.target.value })}
            />
          </label>
          <div className="setting-row" style={{ marginTop: 4 }}>
            <div>
              <strong>Runtime Mode</strong>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                {company.demoMode
                  ? 'Sandbox Mode (in-browser demo data)'
                  : 'Live Mode (connected to FastAPI backend)'}
              </div>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className={`btn btn-sm ${company.demoMode ? 'btn-primary' : ''}`}
              onClick={() => updateCompanyConfig({ demoMode: !company.demoMode })}
            >
              {company.demoMode ? 'Enable Live Mode' : 'Switch to Sandbox'}
            </motion.button>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
