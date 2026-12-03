import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  CheckCircle2,
  Database,
  Globe,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unplug,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { ConnectorLogo } from '../components/ConnectorLogo'
import type { CrmApiProvider, CrmIntegrationItem, DatabaseDriver } from '../types/crm'

export function ConnectCrmView() {
  const {
    integrations,
    connectProvider,
    disconnectProvider,
    connection,
    updateConnection,
    testCrmConnection,
    discoverCrmSchema,
    company,
    setActiveNav,
    backendHealth,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
    refreshBackendState,
    saveBackendDataSource,
    testBackendDataSource,
    deleteBackendDataSource,
    enableAllBackendTables,
    startZohoOAuth,
  } = useApp()

  const [logs, setLogs] = useState<string[]>([
    `Active: ${connection.mode === 'database' ? `${connection.dbDriver} · ${connection.databaseName}` : connection.apiProvider}`,
  ])
  const [busy, setBusy] = useState(false)
  const [sourceName, setSourceName] = useState('')
  const [zohoName, setZohoName] = useState('Zoho People')
  const [zohoDc, setZohoDc] = useState('in')
  const [zohoClientId, setZohoClientId] = useState('')
  const [zohoClientSecret, setZohoClientSecret] = useState('')
  const [zohoRedirectUri, setZohoRedirectUri] = useState(
    'http://127.0.0.1:8001/api/v1/connectors/zoho/callback'
  )
  const [highlightCredentials, setHighlightCredentials] = useState(false)
  const credentialsSectionRef = useRef<HTMLElement | null>(null)

  const scrollToCredentials = () => {
    requestAnimationFrame(() => {
      credentialsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setHighlightCredentials(false)
      requestAnimationFrame(() => setHighlightCredentials(true))
      window.setTimeout(() => setHighlightCredentials(false), 950)
    })
  }

  const handleCardAction = async (item: CrmIntegrationItem) => {
    setBusy(true)
    try {
      if (item.provider === 'database') {
        updateConnection({ mode: 'database' })
        setLogs([`Selected Custom Database (${connection.dbDriver})`])
        scrollToCredentials()
      } else if (item.status === 'connected') {
        await disconnectProvider(item.id)
      } else {
        await connectProvider(item.provider)
        setLogs([`Selected ${item.name} (${item.authType ?? 'API'})`])
        scrollToCredentials()
      }
    } finally {
      setBusy(false)
    }
  }

  const handleTest = async () => {
    setBusy(true)
    setLogs([])
    try {
      await testCrmConnection((line) => setLogs((prev) => [...prev, line]))
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'Test failed'}`])
    } finally {
      setBusy(false)
    }
  }

  const handleSaveDataSource = async () => {
    setBusy(true)
    try {
      const saved = await saveBackendDataSource(sourceName || undefined)
      if (saved) {
        setLogs((prev) => [
          ...prev,
          `✓ Saved data source "${saved.name}" (ID #${saved.id}, dialect: ${saved.database_type})`,
        ])
        setSourceName('')
      }
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'Save failed'}`])
    } finally {
      setBusy(false)
    }
  }

  const handleDiscover = async () => {
    setBusy(true)
    setLogs([])
    try {
      await discoverCrmSchema((line) => setLogs((prev) => [...prev, line]))
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'Discovery failed'}`])
    } finally {
      setBusy(false)
    }
  }

  const handleZohoStartAuth = async () => {
    setBusy(true)
    setLogs([`Starting Zoho People OAuth (${zohoDc})…`])
    try {
      await startZohoOAuth({
        name: zohoName,
        dc: zohoDc,
        client_id: zohoClientId,
        client_secret: zohoClientSecret,
        redirect_uri: zohoRedirectUri,
      })
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'OAuth start failed'}`])
    } finally {
      setBusy(false)
    }
  }

  const isZohoPeople = connection.mode === 'api' && connection.apiProvider === 'Zoho People OAuth'
  const isSqlite = connection.mode === 'database' && connection.dbDriver === 'SQLite'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* All CRM & Database Connector Cards */}
      <div className="grid-4">
        {integrations.map((item) => {
          const isDb = item.provider === 'database'
          const connected = item.status === 'connected'
          const isSelected =
            (isDb && connection.mode === 'database') ||
            (!isDb &&
              connection.mode === 'api' &&
              connection.apiProvider.toLowerCase().includes(item.name.split(' ')[0].toLowerCase()))

          return (
            <motion.div
              key={item.id}
              className="card"
              whileHover={{ y: -4, scale: 1.015 }}
              whileTap={{ scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
                padding: 18,
                borderColor: isSelected ? 'var(--accent)' : undefined,
                boxShadow: isSelected ? '0 8px 24px rgba(99, 102, 241, 0.14)' : undefined,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <ConnectorLogo provider={item.provider} size={50} />
                  <span className={`chip ${connected ? 'ok' : ''}`}>
                    {connected ? 'Connected' : 'Available'}
                  </span>
                </div>
                <div style={{ marginTop: 12 }}>
                  <strong style={{ fontSize: 15.5, lineHeight: 1.25 }}>{item.name}</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4, lineHeight: 1.4 }}>
                    {item.subtitle}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                  {item.authType && <span className="chip">{item.authType}</span>}
                  {item.supportsLiveOAuth && <span className="chip accent">Live Backend</span>}
                </div>
              </div>

              <button
                type="button"
                className={`btn btn-sm ${connected && !isDb ? '' : 'btn-primary'}`}
                disabled={busy}
                onClick={() => handleCardAction(item)}
              >
                {connected && !isDb ? (
                  <>
                    <Unplug size={12} />
                    Disconnect
                  </>
                ) : isDb ? (
                  <>
                    <Database size={12} />
                    Configure SQL
                  </>
                ) : (
                  <>
                    <KeyRound size={12} />
                    Connect {item.name.split(' ')[0]}
                  </>
                )}
              </button>
            </motion.div>
          )
        })}
      </div>

      {/* Mode Switcher */}
      <div className="pill-group">
        <button
          type="button"
          className={`pill-btn ${connection.mode === 'database' ? 'active' : ''}`}
          onClick={() => updateConnection({ mode: 'database' })}
        >
          <Database size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
          Database (SQL)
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
        <section
          ref={credentialsSectionRef}
          className={`card ${highlightCredentials ? 'credential-focus-pulse' : ''}`}
          style={{ scrollMarginTop: 76 }}
        >
          <div className="card-head">
            <h2 className="card-title">
              {connection.mode === 'database'
                ? 'Database Connection'
                : isZohoPeople
                  ? 'Zoho People OAuth 2.0'
                  : 'CRM API Connection'}
            </h2>
            <span className={`chip ${connection.connected ? 'ok' : 'err'}`}>
              {connection.connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          {connection.mode === 'database' ? (
            <div className="form-grid">
              <div className="grid-2">
                <label className="field-label">
                  Engine / Dialect
                  <select
                    className="input"
                    value={connection.dbDriver}
                    onChange={(e) => updateConnection({ dbDriver: e.target.value as DatabaseDriver })}
                  >
                    <option value="PostgreSQL">PostgreSQL</option>
                    <option value="MySQL">MySQL</option>
                    <option value="SQLite">SQLite</option>
                    <option value="SQL Server">SQL Server</option>
                    <option value="Oracle">Oracle</option>
                  </select>
                </label>
                <label className="field-label">
                  Connection Label
                  <input
                    className="input"
                    placeholder={`${connection.dbDriver} CRM`}
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                  />
                </label>
              </div>

              {isSqlite ? (
                <label className="field-label">
                  SQLite File Path (inside container: /app/db/sample_crm.db)
                  <input
                    className="input"
                    placeholder="/app/db/sample_crm.db"
                    value={connection.databaseName}
                    onChange={(e) => updateConnection({ databaseName: e.target.value })}
                  />
                </label>
              ) : (
                <>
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
                  <div className="grid-2">
                    <label className="field-label">
                      Database
                      <input
                        className="input"
                        value={connection.databaseName}
                        onChange={(e) => updateConnection({ databaseName: e.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Schema
                      <input
                        className="input"
                        value={connection.schemaName}
                        onChange={(e) => updateConnection({ schemaName: e.target.value })}
                      />
                    </label>
                  </div>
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
                </>
              )}
            </div>
          ) : isZohoPeople ? (
            <div className="form-grid">
              <div className="grid-2">
                <label className="field-label">
                  Connection Name
                  <input
                    className="input"
                    value={zohoName}
                    onChange={(e) => setZohoName(e.target.value)}
                  />
                </label>
                <label className="field-label">
                  Zoho Region (DC)
                  <select className="input" value={zohoDc} onChange={(e) => setZohoDc(e.target.value)}>
                    <option value="in">India (in)</option>
                    <option value="com">US (com)</option>
                    <option value="eu">Europe (eu)</option>
                    <option value="com.au">Australia (com.au)</option>
                    <option value="jp">Japan (jp)</option>
                    <option value="ca">Canada (ca)</option>
                  </select>
                </label>
              </div>
              <div className="grid-2">
                <label className="field-label">
                  Zoho Client ID
                  <input
                    className="input"
                    placeholder="1000.XXXX..."
                    value={zohoClientId}
                    onChange={(e) => setZohoClientId(e.target.value)}
                  />
                </label>
                <label className="field-label">
                  Zoho Client Secret
                  <input
                    className="input"
                    type="password"
                    placeholder="••••••••••••"
                    value={zohoClientSecret}
                    onChange={(e) => setZohoClientSecret(e.target.value)}
                  />
                </label>
              </div>
              <label className="field-label">
                OAuth Redirect URI
                <input
                  className="input"
                  value={zohoRedirectUri}
                  onChange={(e) => setZohoRedirectUri(e.target.value)}
                />
              </label>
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
                  <option value="Zoho People OAuth">Zoho People OAuth</option>
                  <option value="Zoho CRM API">Zoho CRM API</option>
                  <option value="Salesforce REST">Salesforce REST</option>
                  <option value="HubSpot CRM v3">HubSpot CRM v3</option>
                  <option value="Pipedrive REST">Pipedrive REST</option>
                  <option value="Microsoft Dynamics 365">Microsoft Dynamics 365</option>
                  <option value="Freshsales CRM">Freshsales CRM</option>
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
                  Client ID / API Key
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
            {isZohoPeople ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleZohoStartAuth}
                disabled={busy || !zohoClientId.trim() || !zohoClientSecret.trim()}
              >
                <KeyRound size={14} />
                Start Zoho OAuth
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-primary" onClick={handleTest} disabled={busy}>
                  <Play size={14} />
                  Test Connection
                </button>
                {connection.mode === 'database' && !company.demoMode && (
                  <button type="button" className="btn" onClick={handleSaveDataSource} disabled={busy}>
                    <Plus size={14} />
                    Save Data Source
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className="btn"
              onClick={handleDiscover}
              disabled={busy || (!connection.connected && activeDataSourceId === null)}
            >
              <RefreshCw size={14} />
              Sync Schema
            </button>

            {!company.demoMode && activeDataSourceId !== null && (
              <button
                type="button"
                className="btn"
                onClick={() => enableAllBackendTables(activeDataSourceId)}
                disabled={busy}
              >
                <ShieldCheck size={14} />
                Enable All
              </button>
            )}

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

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-head">
            <h2 className="card-title">Instance Topology &amp; Saved Sources</h2>
            <button type="button" className="btn btn-sm" onClick={() => void refreshBackendState()} disabled={busy}>
              <RefreshCw size={12} />
              Refresh
            </button>
          </div>

          <div>
            <div className="setting-row">
              <span>FastAPI Backend</span>
              <code className="chip">{company.apiBaseUrl}</code>
            </div>
            <div className="setting-row">
              <span>Internal DB (Docker)</span>
              <span className={`chip ${backendHealth?.internal_db === 'connected' ? 'ok' : 'err'}`}>
                {backendHealth ? `PostgreSQL (${backendHealth.internal_db})` : company.demoMode ? 'Sandbox' : 'Checking…'}
              </span>
            </div>
            <div className="setting-row">
              <span>Local LLM (Ollama)</span>
              <span className={`chip ${backendHealth?.ollama?.reachable ? 'accent' : ''}`}>
                {backendHealth?.ollama?.configured_model || company.ollamaModel}
              </span>
            </div>
            <div className="setting-row">
              <span>Mode</span>
              <span className="chip">{company.demoMode ? 'Sandbox Mode' : 'Live FastAPI'}</span>
            </div>
          </div>

          {!company.demoMode && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                Backend Data Sources ({backendDataSources.length})
              </div>
              {backendDataSources.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  No saved data sources yet. Test and click &ldquo;Save Data Source&rdquo; on the left.
                </div>
              ) : (
                backendDataSources.map((ds) => {
                  const isActive = ds.id === activeDataSourceId
                  return (
                    <div
                      key={ds.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: `1px solid ${isActive ? 'var(--accent)' : 'var(--line)'}`,
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {ds.name}{' '}
                          <span className="chip" style={{ marginLeft: 4 }}>
                            {ds.database_type}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          #{ds.id} · {ds.database_name} · {ds.connection_status}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${isActive ? 'btn-primary' : ''}`}
                          onClick={() => setActiveDataSourceId(ds.id)}
                          title="Select active data source"
                        >
                          <CheckCircle2 size={12} />
                          {isActive ? 'Active' : 'Use'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => void testBackendDataSource(ds.id)}
                          title="Test saved connection"
                        >
                          <Play size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => void deleteBackendDataSource(ds.id)}
                          title="Delete data source"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
