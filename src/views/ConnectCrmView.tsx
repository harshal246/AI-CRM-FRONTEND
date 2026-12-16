import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  CheckCircle2,
  Database,
  Globe,
  Info,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Unplug,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { ConnectorLogo } from '../components/ConnectorLogo'
import { CrmConnectionGuideModal } from '../components/CrmConnectionGuideModal'
import {
  CRM_CONNECTION_GUIDES,
  getGuideKeyForProvider,
  type CrmGuideKey,
} from '../data/crmConnectionGuides'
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
    updateCompanyConfig,
    setActiveNav,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
    refreshBackendState,
    saveBackendDataSource,
    deleteBackendDataSource,
    startZohoOAuth,
    startSalesforceOAuth,
    startHubSpotOAuth,
    startPipedriveOAuth,
    connectZohoMcp,
    mcpTools,
    loadZohoMcpTools,
  } = useApp()

  const [logs, setLogs] = useState<string[]>([
    `Active: ${connection.mode === 'database' ? `${connection.dbDriver} · ${connection.databaseName}` : connection.apiProvider}`,
  ])
  const [busy, setBusy] = useState(false)
  const [sourceName, setSourceName] = useState('')
  const [mcpName, setMcpName] = useState('Zoho MCP Server')
  const [mcpUrl, setMcpUrl] = useState('')
  const [sfName, setSfName] = useState('Salesforce CRM')
  const [sfMcpUrl, setSfMcpUrl] = useState('')
  const [sfAuthBaseUrl, setSfAuthBaseUrl] = useState('https://login.salesforce.com')
  const [hsName, setHsName] = useState('HubSpot CRM')
  const [hsMcpUrl, setHsMcpUrl] = useState('')
  const [pdName, setPdName] = useState('Pipedrive MCP')
  const [pdMcpUrl, setPdMcpUrl] = useState('https://mcp.pipedrive.ai/mcp')
  const [pdClientId, setPdClientId] = useState('')
  const [pdClientSecret, setPdClientSecret] = useState('')
  const [pdRedirectUri, setPdRedirectUri] = useState(
    'http://127.0.0.1:8001/api/v1/connectors/pipedrive/callback'
  )
  const [zohoName, setZohoName] = useState('Zoho People')
  const [zohoProduct, setZohoProduct] = useState<'zoho_people' | 'zoho_crm'>('zoho_people')
  const [zohoDc, setZohoDc] = useState('in')
  const [zohoClientId, setZohoClientId] = useState('')
  const [zohoClientSecret, setZohoClientSecret] = useState('')
  const [zohoRedirectUri, setZohoRedirectUri] = useState(
    'http://127.0.0.1:8001/api/v1/connectors/zoho/callback'
  )
  const [highlightCredentials, setHighlightCredentials] = useState(false)
  const [guideModal, setGuideModal] = useState<{
    key: CrmGuideKey
    item?: CrmIntegrationItem
  } | null>(null)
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
      } else if (item.status === 'connected' && company.demoMode) {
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
          `✓ Saved & discovered "${saved.name}" (ID #${saved.id}, dialect: ${saved.database_type})`,
        ])
        setSourceName('')
      }
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'Save failed'}`])
    } finally {
      setBusy(false)
    }
  }

  const handleConnectZohoMcp = async () => {
    setBusy(true)
    setLogs([`Connecting Zoho MCP "${mcpName}" & discovering tools…`])
    try {
      const saved = await connectZohoMcp({
        name: mcpName.trim() || 'Zoho MCP Server',
        ...(mcpUrl.trim() ? { mcp_url: mcpUrl.trim() } : {}),
      })
      if (saved) {
        setLogs((prev) => [
          ...prev,
          `✓ Connected Zoho MCP "${saved.name}" (ID #${saved.id}) — tools discovered & enabled`,
        ])
      }
    } catch (err) {
      setLogs((prev) => [...prev, `✗ ${err instanceof Error ? err.message : 'MCP connect failed'}`])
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
    setLogs([`Starting ${zohoProduct} OAuth (${zohoDc})…`])
    try {
      await startZohoOAuth({
        name: zohoName,
        product: zohoProduct,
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

  const handleSalesforceStartAuth = async () => {
    setBusy(true)
    setLogs([`Starting Salesforce Managed OAuth for "${sfName.trim() || 'Salesforce CRM'}"…`])
    try {
      await startSalesforceOAuth({
        name: sfName.trim() || 'Salesforce CRM',
        ...(sfMcpUrl.trim() ? { mcp_url: sfMcpUrl.trim() } : {}),
        auth_base_url: sfAuthBaseUrl,
      })
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        `✗ ${err instanceof Error ? err.message : 'Salesforce OAuth start failed'}`,
      ])
    } finally {
      setBusy(false)
    }
  }

  const handleHubSpotStartAuth = async () => {
    setBusy(true)
    setLogs([`Starting HubSpot Managed OAuth for "${hsName.trim() || 'HubSpot CRM'}"…`])
    try {
      await startHubSpotOAuth({
        name: hsName.trim() || 'HubSpot CRM',
        ...(hsMcpUrl.trim() ? { mcp_url: hsMcpUrl.trim() } : {}),
      })
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        `✗ ${err instanceof Error ? err.message : 'HubSpot OAuth start failed'}`,
      ])
    } finally {
      setBusy(false)
    }
  }

  const handlePipedriveStartAuth = async () => {
    setBusy(true)
    setLogs([`Generating Pipedrive PKCE authorization link for "${pdName.trim() || 'Pipedrive MCP'}"…`])
    try {
      await startPipedriveOAuth({
        name: pdName.trim() || 'Pipedrive MCP',
        ...(pdMcpUrl.trim() ? { mcp_url: pdMcpUrl.trim() } : {}),
        ...(pdClientId.trim() ? { client_id: pdClientId.trim() } : {}),
        ...(pdClientSecret.trim() ? { client_secret: pdClientSecret.trim() } : {}),
        ...(pdRedirectUri.trim() ? { redirect_uri: pdRedirectUri.trim() } : {}),
      })
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        `✗ ${err instanceof Error ? err.message : 'Pipedrive OAuth start failed'}`,
      ])
    } finally {
      setBusy(false)
    }
  }

  const fillSampleSqlite = () => {
    updateConnection({
      mode: 'database',
      dbDriver: 'SQLite',
      databaseName: '/app/db/sample_crm.db',
      host: '',
      port: '',
      username: '',
      passwordMasked: '',
      schemaName: '',
    })
    setSourceName('Sample CRM SQLite')
    setLogs(['Loaded Sample CRM SQLite preset (/app/db/sample_crm.db)'])
  }

  const isZohoMcp = connection.mode === 'api' && connection.apiProvider === 'Zoho MCP (Server)'
  const isSalesforceMcp = connection.mode === 'api' && connection.apiProvider === 'Salesforce REST'
  const isHubSpotMcp = connection.mode === 'api' && connection.apiProvider === 'HubSpot CRM v3'
  const isPipedriveMcp = connection.mode === 'api' && connection.apiProvider === 'Pipedrive REST'
  const isZohoOAuth =
    connection.mode === 'api' &&
    (connection.apiProvider === 'Zoho People OAuth' || connection.apiProvider === 'Zoho CRM API')
  const isSqlite = connection.mode === 'database' && connection.dbDriver === 'SQLite'

  const getActiveFormGuideKey = (): CrmGuideKey => {
    if (connection.mode === 'database') return 'database'
    if (isZohoMcp) return 'zoho_mcp'
    if (isZohoOAuth) return 'zoho_oauth'
    if (isSalesforceMcp) return 'salesforce'
    if (isHubSpotMcp) return 'hubspot'
    if (isPipedriveMcp) return 'pipedrive'
    return 'custom_api'
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {company.demoMode && (
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            borderColor: 'var(--accent)',
            padding: '12px 16px',
          }}
        >
          <div style={{ fontSize: 13 }}>
            <strong>Sandbox Mode is active.</strong> Switch to Live Mode to connect your live CRM, MCP, and SQL data sources.
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => updateCompanyConfig({ demoMode: false })}
          >
            Enable Live Mode
          </button>
        </div>
      )}

      {/* All CRM, MCP & Database Connector Cards */}
      <div className="grid-4">
        {integrations.map((item) => {
          const isDb = item.provider === 'database'
          const connected = item.status === 'connected'
          const isSelected =
            (isDb && connection.mode === 'database') ||
            (!isDb &&
              connection.mode === 'api' &&
              connection.apiProvider.toLowerCase().includes(item.name.toLowerCase().split(' ')[0]) &&
              (item.provider !== 'zoho_mcp' || isZohoMcp))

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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      aria-label={`How to connect ${item.name}`}
                      title={`How to connect ${item.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setGuideModal({ key: getGuideKeyForProvider(item.provider), item })
                      }}
                      style={{
                        width: 26,
                        height: 26,
                        padding: 0,
                        borderRadius: '50%',
                        display: 'inline-grid',
                        placeItems: 'center',
                      }}
                    >
                      <Info size={13} />
                    </button>
                    <span className={`chip ${connected ? 'ok' : ''}`}>
                      {connected ? 'Connected' : 'Available'}
                    </span>
                  </div>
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
                className={`btn btn-sm ${connected && !isDb && company.demoMode ? '' : 'btn-primary'}`}
                disabled={busy}
                onClick={() => handleCardAction(item)}
              >
                {connected && !isDb && company.demoMode ? (
                  <>
                    <Unplug size={12} />
                    Disconnect
                  </>
                ) : isDb ? (
                  <>
                    <Database size={12} />
                    Configure SQL
                  </>
                ) : item.provider === 'zoho_mcp' ? (
                  <>
                    <Sparkles size={12} />
                    Configure MCP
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
          Custom Database (SQL)
        </button>
        <button
          type="button"
          className={`pill-btn ${isZohoMcp ? 'active' : ''}`}
          onClick={() => updateConnection({ mode: 'api', apiProvider: 'Zoho MCP (Server)' })}
        >
          <Sparkles size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
          Zoho MCP
        </button>
        <button
          type="button"
          className={`pill-btn ${connection.mode === 'api' && !isZohoMcp ? 'active' : ''}`}
          onClick={() => updateConnection({ mode: 'api', apiProvider: 'Salesforce REST' })}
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
                ? 'Custom Database Connection'
                : isZohoMcp
                  ? 'Zoho MCP Server Connection'
                  : isSalesforceMcp
                    ? 'Salesforce Hosted MCP (Managed OAuth)'
                    : isHubSpotMcp
                      ? 'HubSpot Hosted MCP (OAuth 2.1 + PKCE)'
                      : isPipedriveMcp
                        ? 'Connect Pipedrive MCP (Read-Only OAuth 2.1)'
                        : isZohoOAuth
                      ? `${zohoProduct === 'zoho_crm' ? 'Zoho CRM' : 'Zoho People'} OAuth 2.0`
                      : 'CRM API Connection'}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="How to connect this CRM"
                title="View step-by-step connection guide"
                onClick={() => setGuideModal({ key: getActiveFormGuideKey() })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Info size={13} />
                How to connect
              </button>
              <span className={`chip ${connection.connected || activeDataSourceId !== null ? 'ok' : 'err'}`}>
                {connection.connected || activeDataSourceId !== null ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          {connection.mode === 'database' ? (
            <div className="form-grid">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={fillSampleSqlite}>
                  Preset: Sample CRM SQLite (/app/db/sample_crm.db)
                </button>
              </div>
              <div className="grid-2">
                <label className="field-label">
                  Engine / Dialect
                  <select
                    className="input"
                    value={connection.dbDriver}
                    onChange={(e) => {
                      const nextDriver = e.target.value as DatabaseDriver
                      const defaultPorts: Record<DatabaseDriver, string> = {
                        PostgreSQL: '5432',
                        MySQL: '3306',
                        SQLite: '',
                        'SQL Server': '1433',
                        Oracle: '1521',
                      }
                      const defaultSchemas: Record<DatabaseDriver, string> = {
                        PostgreSQL: 'public',
                        MySQL: '',
                        SQLite: 'main',
                        'SQL Server': 'dbo',
                        Oracle: '',
                      }
                      const isSwitchingFromSqlite =
                        connection.dbDriver === 'SQLite' && nextDriver !== 'SQLite'
                      const hasSqlitePath =
                        connection.databaseName === '/app/db/sample_crm.db' ||
                        /\.(db|sqlite|sqlite3)$/i.test(connection.databaseName.trim())
                      updateConnection({
                        dbDriver: nextDriver,
                        port: defaultPorts[nextDriver],
                        schemaName: defaultSchemas[nextDriver],
                        ...(isSwitchingFromSqlite && hasSqlitePath ? { databaseName: '' } : {}),
                      })
                    }}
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
                  SQLite File Path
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
                        placeholder="e.g. localhost or db.company.com"
                        value={connection.host}
                        onChange={(e) => updateConnection({ host: e.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Port
                      <input
                        className="input"
                        placeholder="5432"
                        value={connection.port}
                        onChange={(e) => updateConnection({ port: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="grid-2">
                    <label className="field-label">
                      Database Name
                      <input
                        className="input"
                        placeholder="e.g. company_crm"
                        value={connection.databaseName}
                        onChange={(e) => updateConnection({ databaseName: e.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Schema (optional — defaults to public / dbo)
                      <input
                        className="input"
                        placeholder="Leave blank for default"
                        value={connection.schemaName}
                        onChange={(e) => updateConnection({ schemaName: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="grid-2">
                    <label className="field-label">
                      Database Username (Read-Only Recommended)
                      <input
                        className="input"
                        placeholder="e.g. crm_readonly"
                        value={connection.username}
                        onChange={(e) => updateConnection({ username: e.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Password
                      <input
                        className="input"
                        type="password"
                        placeholder="Enter database password"
                        value={connection.passwordMasked}
                        onChange={(e) => updateConnection({ passwordMasked: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}
            </div>
          ) : isZohoMcp ? (
            <div className="form-grid">
              <label className="field-label">
                MCP Connection Name
                <input
                  className="input"
                  value={mcpName}
                  onChange={(e) => setMcpName(e.target.value)}
                  placeholder="Zoho MCP Server"
                />
              </label>
              <label className="field-label">
                Zoho MCP Server URL (optional if ZOHO_MCP_URL is set in backend .env)
                <input
                  className="input"
                  value={mcpUrl}
                  onChange={(e) => setMcpUrl(e.target.value)}
                  placeholder="https://server-supernova-....zohomcp.in/mcp/.../message"
                />
              </label>
              {mcpTools.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Live MCP Tools ({mcpTools.length}):{' '}
                  <span className="mono">{mcpTools.map((t) => t.name).join(', ')}</span>
                </div>
              )}
            </div>
          ) : isSalesforceMcp ? (
            <div className="form-grid">
              <div className="grid-2">
                <label className="field-label">
                  Connection Name
                  <input
                    className="input"
                    value={sfName}
                    onChange={(e) => setSfName(e.target.value)}
                    placeholder="Salesforce CRM"
                  />
                </label>
                <label className="field-label">
                  Salesforce Environment
                  <select
                    className="input"
                    value={sfAuthBaseUrl}
                    onChange={(e) => setSfAuthBaseUrl(e.target.value)}
                  >
                    <option value="https://login.salesforce.com">Production / Developer (login.salesforce.com)</option>
                    <option value="https://test.salesforce.com">Sandbox (test.salesforce.com)</option>
                  </select>
                </label>
              </div>
              <label className="field-label">
                Salesforce SObject Reads MCP URL (optional if SALESFORCE_MCP_URL is set in backend .env)
                <input
                  className="input"
                  value={sfMcpUrl}
                  onChange={(e) => setSfMcpUrl(e.target.value)}
                  placeholder="https://api.salesforce.com/platform/mcp/v1/d/YOUR-MY-DOMAIN/develop/platform/sobject-reads"
                />
              </label>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
                Managed OAuth (PKCE + Refresh Token): clicking <strong>Connect Salesforce</strong> redirects you to
                Salesforce to approve read-only MCP access, then stores encrypted tokens in your backend automatically.
              </div>
            </div>
          ) : isHubSpotMcp ? (
            <div className="form-grid">
              <label className="field-label">
                Connection Name
                <input
                  className="input"
                  value={hsName}
                  onChange={(e) => setHsName(e.target.value)}
                  placeholder="HubSpot CRM"
                />
              </label>
              <label className="field-label">
                HubSpot MCP Server URL (optional if HUBSPOT_MCP_URL is set in backend .env)
                <input
                  className="input"
                  value={hsMcpUrl}
                  onChange={(e) => setHsMcpUrl(e.target.value)}
                  placeholder="https://mcp-na2.hubspot.com"
                />
              </label>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
                OAuth 2.1 + PKCE: clicking <strong>Connect HubSpot</strong> redirects you to HubSpot to
                approve read-only MCP access, using the credentials configured in your backend <code>.env</code>.
              </div>
            </div>
          ) : isPipedriveMcp ? (
            <div className="form-grid">
              <label className="field-label">
                Connection Name
                <input
                  className="input"
                  value={pdName}
                  onChange={(e) => setPdName(e.target.value)}
                  placeholder="Pipedrive MCP"
                />
              </label>
              <label className="field-label">
                Pipedrive MCP Server URL
                <input
                  className="input mono"
                  value={pdMcpUrl}
                  onChange={(e) => setPdMcpUrl(e.target.value)}
                  placeholder="https://mcp.pipedrive.ai/mcp"
                />
              </label>
              <div className="grid-2">
                <label className="field-label">
                  Client ID (optional — auto-registered via DCR if blank)
                  <input
                    className="input"
                    value={pdClientId}
                    onChange={(e) => setPdClientId(e.target.value)}
                    placeholder="Leave blank for automatic registration"
                  />
                </label>
                <label className="field-label">
                  Client Secret (optional — auto-registered via DCR if blank)
                  <input
                    className="input"
                    type="password"
                    value={pdClientSecret}
                    onChange={(e) => setPdClientSecret(e.target.value)}
                    placeholder="Leave blank for automatic registration"
                  />
                </label>
              </div>
              <label className="field-label">
                Redirect URI
                <input
                  className="input mono"
                  value={pdRedirectUri}
                  onChange={(e) => setPdRedirectUri(e.target.value)}
                  placeholder="http://127.0.0.1:8001/api/v1/connectors/pipedrive/callback"
                />
              </label>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
                OAuth 2.1 + PKCE (with Dynamic Client Registration fallback): clicking{' '}
                <strong>Authorize with Pipedrive</strong> redirects you to Pipedrive to approve read-only MCP access.
              </div>
            </div>
          ) : isZohoOAuth ? (
            <div className="form-grid">
              <div className="grid-2">
                <label className="field-label">
                  Zoho Product
                  <select
                    className="input"
                    value={zohoProduct}
                    onChange={(e) => {
                      const val = e.target.value as 'zoho_people' | 'zoho_crm'
                      setZohoProduct(val)
                      setZohoName(val === 'zoho_crm' ? 'Zoho CRM' : 'Zoho People')
                    }}
                  >
                    <option value="zoho_people">Zoho People (Direct OAuth)</option>
                    <option value="zoho_crm">Zoho CRM (Direct COQL OAuth)</option>
                  </select>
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
              <label className="field-label">
                Connection Name
                <input
                  className="input"
                  value={zohoName}
                  onChange={(e) => setZohoName(e.target.value)}
                />
              </label>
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
                  <option value="Zoho MCP (Server)">Zoho MCP (Server)</option>
                  <option value="Salesforce REST">Salesforce REST</option>
                  <option value="HubSpot CRM v3">HubSpot CRM v3</option>
                  <option value="Pipedrive REST">Pipedrive REST</option>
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
            {isZohoMcp ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleConnectZohoMcp}
                  disabled={busy}
                >
                  <Sparkles size={14} />
                  Connect Zoho MCP
                </button>
                {!company.demoMode && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => void loadZohoMcpTools()}
                    disabled={busy}
                  >
                    <RefreshCw size={14} />
                    List Live MCP Tools
                  </button>
                )}
              </>
            ) : isSalesforceMcp ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSalesforceStartAuth}
                disabled={busy}
              >
                <KeyRound size={14} />
                Connect Salesforce
              </button>
            ) : isHubSpotMcp ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleHubSpotStartAuth}
                disabled={busy}
              >
                <KeyRound size={14} />
                Connect HubSpot
              </button>
            ) : isPipedriveMcp ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePipedriveStartAuth}
                disabled={busy}
              >
                <KeyRound size={14} />
                Authorize with Pipedrive
              </button>
            ) : isZohoOAuth ? (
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
                    Connect &amp; Discover SQL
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

            {(connection.schemaDiscovered || activeDataSourceId !== null) && (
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
            <h2 className="card-title">Saved Data Sources</h2>
            <button type="button" className="btn btn-sm" onClick={() => void refreshBackendState()} disabled={busy}>
              <RefreshCw size={12} />
              Refresh
            </button>
          </div>

          <div style={{ marginTop: 4 }}>
          </div>

          {!company.demoMode && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                Backend Data Sources ({backendDataSources.length})
              </div>
              {backendDataSources.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  No saved data sources yet. Connect Zoho MCP, Zoho OAuth, or Custom Database on the left.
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

      <CrmConnectionGuideModal
        guide={guideModal ? CRM_CONNECTION_GUIDES[guideModal.key] : null}
        onClose={() => setGuideModal(null)}
        onSelectConnector={
          guideModal?.item
            ? () => {
                const target = guideModal.item!
                if (target.provider === 'database') {
                  updateConnection({ mode: 'database' })
                  setLogs([`Selected Custom Database (${connection.dbDriver})`])
                  scrollToCredentials()
                } else {
                  void connectProvider(target.provider)
                  setLogs([`Selected ${target.name} (${target.authType ?? 'API'})`])
                  scrollToCredentials()
                }
              }
            : undefined
        }
      />
    </div>
  )
}
