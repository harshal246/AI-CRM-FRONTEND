import { useState } from 'react'
import { Database, Globe, Play, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { CrmApiProvider, DatabaseDriver } from '../types/crm'

export function ConnectCrmView() {
  const {
    connection,
    updateConnection,
    testCrmConnection,
    discoverCrmSchema,
    company,
    setActiveNav,
  } = useApp()

  const [logs, setLogs] = useState<string[]>([
    `Active: ${connection.mode === 'database' ? `${connection.dbDriver} · ${connection.databaseName}` : connection.apiProvider}`,
  ])
  const [busy, setBusy] = useState(false)

  const handleTest = async () => {
    setBusy(true)
    setLogs([])
    try {
      await testCrmConnection((line) => setLogs((prev) => [...prev, line]))
    } finally {
      setBusy(false)
    }
  }

  const handleDiscover = async () => {
    setBusy(true)
    setLogs([])
    try {
      await discoverCrmSchema((line) => setLogs((prev) => [...prev, line]))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="pill-group">
        <button
          type="button"
          className={`pill-btn ${connection.mode === 'database' ? 'active' : ''}`}
          onClick={() => updateConnection({ mode: 'database' })}
        >
          <Database size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
          Database
        </button>
        <button
          type="button"
          className={`pill-btn ${connection.mode === 'api' ? 'active' : ''}`}
          onClick={() => updateConnection({ mode: 'api' })}
        >
          <Globe size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
          CRM API / OAuth
        </button>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">
              {connection.mode === 'database' ? 'Database Connection' : 'CRM API Connection'}
            </h2>
            <span className={`chip ${connection.connected ? 'ok' : 'err'}`}>
              {connection.connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          {connection.mode === 'database' ? (
            <div className="form-grid">
              <label className="field-label">
                Engine
                <select
                  className="input"
                  value={connection.dbDriver}
                  onChange={(e) => updateConnection({ dbDriver: e.target.value as DatabaseDriver })}
                >
                  <option value="PostgreSQL">PostgreSQL</option>
                  <option value="MySQL">MySQL</option>
                  <option value="SQL Server">SQL Server</option>
                </select>
              </label>
              <div className="grid-2">
                <label className="field-label">
                  Host
                  <input
                    className="input"
                    value={connection.host}
                    onChange={(e) => updateConnection({ host: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  Port
                  <input
                    className="input"
                    value={connection.port}
                    onChange={(e) => updateConnection({ port: e.target.value })}
                  />
                </label>
              </div>
              <label className="field-label">
                Database
                <input
                  className="input"
                  value={connection.databaseName}
                  onChange={(e) => updateConnection({ databaseName: e.target.value })}
                />
              </label>
              <div className="grid-2">
                <label className="field-label">
                  Read-Only User
                  <input
                    className="input"
                    value={connection.username}
                    onChange={(e) => updateConnection({ username: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  Password
                  <input
                    className="input"
                    type="password"
                    value={connection.passwordMasked}
                    onChange={(e) => updateConnection({ passwordMasked: e.target.value })}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <label className="field-label">
                Provider
                <select
                  className="input"
                  value={connection.apiProvider}
                  onChange={(e) => updateConnection({ apiProvider: e.target.value as CrmApiProvider })}
                >
                  <option value="Salesforce REST">Salesforce REST</option>
                  <option value="HubSpot CRM v3">HubSpot CRM v3</option>
                  <option value="Zoho Bigin API">Zoho Bigin API</option>
                  <option value="Custom REST / OAuth2">Custom REST / OAuth2</option>
                </select>
              </label>
              <label className="field-label">
                API Endpoint
                <input
                  className="input"
                  value={connection.apiBaseEndpoint}
                  onChange={(e) => updateConnection({ apiBaseEndpoint: e.target.value })}
                />
              </label>
              <div className="grid-2">
                <label className="field-label">
                  Auth
                  <select
                    className="input"
                    value={connection.authMethod}
                    onChange={(e) =>
                      updateConnection({ authMethod: e.target.value as 'OAuth 2.0' | 'API Key / Bearer' })
                    }
                  >
                    <option value="OAuth 2.0">OAuth 2.0</option>
                    <option value="API Key / Bearer">API Key / Bearer</option>
                  </select>
                </label>
                <label className="field-label">
                  Client ID
                  <input
                    className="input"
                    value={connection.clientId}
                    onChange={(e) => updateConnection({ clientId: e.target.value })}
                  />
                </label>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button type="button" className="btn btn-primary" onClick={handleTest} disabled={busy}>
              <Play size={14} />
              Test Connection
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleDiscover}
              disabled={busy || !connection.connected}
            >
              <RefreshCw size={14} />
              Discover Schema
            </button>
            {connection.schemaDiscovered && (
              <button type="button" className="btn" onClick={() => setActiveNav('schema')}>
                Schema →
              </button>
            )}
          </div>

          <div className="terminal-log" style={{ marginTop: 12 }}>
            {logs.join('\n')}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Instance Topology</h2>
          </div>

          <div className="setting-row">
            <span>Portal</span>
            <code className="chip">{company.instanceUrl}</code>
          </div>
          <div className="setting-row">
            <span>FastAPI Backend</span>
            <code className="chip">{company.apiBaseUrl}</code>
          </div>
          <div className="setting-row">
            <span>Local LLM (Private)</span>
            <span className="chip accent">{company.ollamaModel}</span>
          </div>
          <div className="setting-row">
            <span>Metadata &amp; Cache</span>
            <span className="chip ok">PostgreSQL + Redis</span>
          </div>
          <div className="setting-row">
            <span>Deployment</span>
            <span className="chip">{company.deploymentMode}</span>
          </div>
        </section>
      </div>
    </div>
  )
}
