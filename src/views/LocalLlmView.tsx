import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Check, RefreshCw, Server, ShieldAlert, Unplug } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { InstalledOllamaModel, LocalLlmEngine } from '../types/crm'

export function LocalLlmView() {
  const {
    company,
    activeLlmConfig,
    refreshLocalLlmStatus,
    discoverOrgLocalLlm,
    connectOrgLocalLlm,
    disconnectOrgLocalLlm,
    showToast,
  } = useApp()

  const [engine, setEngine] = useState<LocalLlmEngine>('ollama')
  const [baseUrl, setBaseUrl] = useState('http://localhost:11434')
  const [apiKey, setApiKey] = useState('')
  const [customHeaderName, setCustomHeaderName] = useState('')
  const [customHeaderValue, setCustomHeaderValue] = useState('')
  const [verifySsl, setVerifySsl] = useState(true)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const [discovering, setDiscovering] = useState(false)
  const [connectingModel, setConnectingModel] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null)
  const [discoveredModels, setDiscoveredModels] = useState<InstalledOllamaModel[]>([])

  useEffect(() => {
    void refreshLocalLlmStatus()
  }, [refreshLocalLlmStatus])

  useEffect(() => {
    if (!activeLlmConfig) return
    if (activeLlmConfig.provider === 'ollama' || activeLlmConfig.provider === 'openai_compatible') {
      setEngine(activeLlmConfig.provider)
    }
    if (activeLlmConfig.base_url) {
      setBaseUrl(activeLlmConfig.base_url)
    }
    if (activeLlmConfig.custom_header_name) {
      setCustomHeaderName(activeLlmConfig.custom_header_name)
    }
    if (typeof activeLlmConfig.verify_ssl === 'boolean') {
      setVerifySsl(activeLlmConfig.verify_ssl)
    }
  }, [activeLlmConfig])

  const handleEngineChange = (next: LocalLlmEngine) => {
    setEngine(next)
    setErrorMsg(null)
    setDiscoveredModels([])
    setResolvedUrl(null)
    if (next === 'ollama' && (baseUrl === 'http://localhost:1234/v1' || !baseUrl.trim())) {
      setBaseUrl('http://localhost:11434')
    } else if (next === 'openai_compatible' && (baseUrl === 'http://localhost:11434' || !baseUrl.trim())) {
      setBaseUrl('http://localhost:1234/v1')
    }
  }

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault()
    if (company.demoMode) {
      showToast('Switch off Demo Mode in Settings to connect a live local LLM')
      return
    }
    setErrorMsg(null)
    setDiscovering(true)
    try {
      const res = await discoverOrgLocalLlm({
        engine,
        base_url: baseUrl.trim(),
        api_key: apiKey.trim() || undefined,
        custom_header_name: customHeaderName.trim() || undefined,
        custom_header_value: customHeaderValue || undefined,
        verify_ssl: verifySsl,
      })
      setResolvedUrl(res.resolved_url)
      setDiscoveredModels(res.models)
      if (res.models.length === 0) {
        setErrorMsg('Connected to the local server, but no downloaded models were found.')
      } else {
        showToast(`Found ${res.models.length} downloaded model(s) on ${res.resolved_url}`)
      }
    } catch (err) {
      setDiscoveredModels([])
      setResolvedUrl(null)
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach local LLM server')
    } finally {
      setDiscovering(false)
    }
  }

  const handleActivate = async (modelName: string) => {
    setErrorMsg(null)
    setConnectingModel(modelName)
    try {
      await connectOrgLocalLlm({
        engine,
        base_url: (resolvedUrl || baseUrl).trim(),
        model: modelName,
        api_key: apiKey.trim() || undefined,
        custom_header_name: customHeaderName.trim() || undefined,
        custom_header_value: customHeaderValue || undefined,
        verify_ssl: verifySsl,
      })
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to activate local model')
    } finally {
      setConnectingModel(null)
    }
  }

  const isLocalActive =
    activeLlmConfig && (activeLlmConfig.provider === 'ollama' || activeLlmConfig.provider === 'openai_compatible')

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* Active Local LLM Status */}
      <section className="card">
        <div className="card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={16} color="var(--accent)" />
            <h2 className="card-title">Organization Local LLM Connection</h2>
            <span className={`chip ${isLocalActive ? 'ok' : 'accent'}`}>
              {isLocalActive ? `Active: ${activeLlmConfig?.active_model}` : 'Using Default / Fallback'}
            </span>
          </div>
          {isLocalActive && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void disconnectOrgLocalLlm()}
            >
              <Unplug size={12} />
              Disconnect
            </button>
          )}
        </div>

        <div style={{ fontSize: 13, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={15} style={{ flexShrink: 0 }} />
          <span>
            Connect only to <strong>local or on-premise LLM servers</strong> (Ollama, LM Studio, vLLM, LocalAI, llama.cpp). Public cloud LLM endpoints are blocked.
          </span>
        </div>

        {isLocalActive && activeLlmConfig && (
          <div className="mini-tiles" style={{ marginTop: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <div className="mini-tile">
              <div>
                <div className="mini-tile-label">Engine</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{activeLlmConfig.provider}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div>
                <div className="mini-tile-label">Server URL</div>
                <div className="mono" style={{ fontSize: 12.5 }}>{activeLlmConfig.base_url || '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div>
                <div className="mini-tile-label">Active Model</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{activeLlmConfig.active_model}</div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Connection Credentials Form */}
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Local LLM Server Credentials</h2>
        </div>

        <form onSubmit={handleDiscover} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Local Server Engine</span>
              <select
                className="input"
                value={engine}
                onChange={(e) => handleEngineChange(e.target.value as LocalLlmEngine)}
              >
                <option value="ollama">Ollama (/api/tags &amp; /api/chat)</option>
                <option value="openai_compatible">
                  OpenAI-Compatible Local (LM Studio, vLLM, LocalAI, llama.cpp)
                </option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Local / On-Prem Server URL</span>
              <input
                className="input mono"
                type="url"
                required
                placeholder={engine === 'ollama' ? 'http://localhost:11434' : 'http://localhost:1234/v1'}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>API Key / Bearer Token (Optional)</span>
              <input
                className="input"
                type="password"
                autoComplete="off"
                placeholder="Leave blank if your local server has no auth"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', paddingBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={verifySsl}
                  onChange={(e) => setVerifySsl(e.target.checked)}
                />
                <span>Verify SSL certificate</span>
              </label>

              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowAdvanced((v) => !v)}
              >
                {showAdvanced ? 'Hide Custom Header' : 'Custom Header'}
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="grid-2">
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>Custom Header Name (Optional)</span>
                <input
                  className="input mono"
                  type="text"
                  placeholder="e.g. X-API-Key"
                  value={customHeaderName}
                  onChange={(e) => setCustomHeaderName(e.target.value)}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>Custom Header Value</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="off"
                  placeholder="Header secret value"
                  value={customHeaderValue}
                  onChange={(e) => setCustomHeaderValue(e.target.value)}
                />
              </label>
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid rgba(239, 68, 68, 0.35)',
                background: 'rgba(239, 68, 68, 0.08)',
                color: '#f87171',
                fontSize: 13,
              }}
            >
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={discovering}>
              <RefreshCw size={14} />
              {discovering ? 'Connecting & Fetching Models…' : 'Connect & Load Downloaded Models'}
            </button>
          </div>
        </form>
      </section>

      {/* Discovered Downloaded Models */}
      {discoveredModels.length > 0 && (
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title" style={{ margin: 0 }}>
                Downloaded Models in Your Organization
              </h2>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                Fetched from <span className="mono">{resolvedUrl}</span>
              </div>
            </div>
            <span className="chip ok">{discoveredModels.length} available</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {discoveredModels.map((m) => {
              const isActive =
                isLocalActive && activeLlmConfig?.active_model === m.name
              const isBusy = connectingModel === m.name
              return (
                <div key={m.name} className="setting-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong className="mono" style={{ fontSize: 13.5 }}>{m.name}</strong>
                      {m.size_gb !== null && (
                        <span className="chip ok">{m.size_gb} GB</span>
                      )}
                      {isActive && <span className="chip accent">Active</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${isActive ? '' : 'btn-primary'}`}
                    disabled={isActive || isBusy}
                    onClick={() => void handleActivate(m.name)}
                  >
                    {isActive ? (
                      <>
                        <Check size={13} />
                        Connected
                      </>
                    ) : isBusy ? (
                      'Activating…'
                    ) : (
                      'Use This Model'
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </motion.div>
  )
}
