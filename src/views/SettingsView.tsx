import { Moon, Sun } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { DeploymentMode } from '../types/crm'

export function SettingsView() {
  const { user, roles, company, updateCompanyConfig, theme, toggleTheme, showToast } = useApp()

  return (
    <div className="grid-2">
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Profile</h2>
          <button type="button" className="btn btn-sm" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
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
      </section>

      <section className="card">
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
          <label className="field-label">
            Topology
            <select
              className="input"
              value={company.deploymentMode}
              onChange={(e) => updateCompanyConfig({ deploymentMode: e.target.value as DeploymentMode })}
            >
              <option value="on-premises">On-Premises</option>
              <option value="customer-cloud">Customer Cloud</option>
              <option value="split-ai-server">Split App &amp; AI Servers</option>
            </select>
          </label>
          <div className="setting-row">
            <span>Sandbox Mode</span>
            <input
              type="checkbox"
              checked={company.demoMode}
              onChange={(e) => {
                updateCompanyConfig({ demoMode: e.target.checked })
                showToast(e.target.checked ? 'Sandbox enabled' : 'Live API mode')
              }}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
