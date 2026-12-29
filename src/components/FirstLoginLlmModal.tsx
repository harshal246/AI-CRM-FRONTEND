import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Cpu, HardDrive, Loader2, MemoryStick, MonitorSpeaker, Sparkles, X } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function FirstLoginLlmModal() {
  const {
    showFirstLoginAdvisor,
    dismissFirstLoginAdvisor,
    llmAdvisor,
    llmAdvisorLoading,
    setActiveNav,
  } = useApp()

  useEffect(() => {
    if (!showFirstLoginAdvisor) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissFirstLoginAdvisor()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [showFirstLoginAdvisor, dismissFirstLoginAdvisor])

  if (!showFirstLoginAdvisor) return null

  if (llmAdvisorLoading || !llmAdvisor) {
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Detecting Hardware and Asking Gemini"
        onClick={dismissFirstLoginAdvisor}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2000,
          background: 'rgba(10, 14, 24, 0.72)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'grid',
          placeItems: 'center',
          padding: 16,
        }}
      >
        <div
          className="card"
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 'min(480px, 100%)',
            background: 'var(--panel)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="kpi-icon indigo">
                <Loader2 size={20} className="crm-spin" />
              </div>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Analyzing Your System…
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  Preparing your local LLM recommendation
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              aria-label="Close"
              onClick={dismissFirstLoginAdvisor}
            >
              <X size={14} />
            </button>
          </div>

          <div className="mini-tiles" style={{ gridTemplateColumns: '1fr' }}>
            <div className="mini-tile">
              <div className="mini-tile-icon"><Cpu size={15} /></div>
              <div>
                <div className="mini-tile-label">Step 1 · Backend Hardware &amp; GPU Scan</div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                  Detecting CPU, RAM, NVIDIA GPU VRAM &amp; free storage…
                </div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><Sparkles size={15} /></div>
              <div>
                <div className="mini-tile-label">Step 2 · Gemini Model Advisor</div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                  Asking Gemini which local Ollama model fits best…
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-sm" onClick={dismissFirstLoginAdvisor}>
              Skip for Now
            </button>
          </div>
        </div>
      </div>,
      document.body
    )
  }

  const { hardware, recommendation } = llmAdvisor

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local LLM Hardware Recommendation"
      onClick={dismissFirstLoginAdvisor}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        background: 'rgba(10, 14, 24, 0.72)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(620px, 100%)',
          maxHeight: '90dvh',
          overflowY: 'auto',
          background: 'var(--panel)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="kpi-icon indigo">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="card-title" style={{ margin: 0 }}>
                Recommended Local LLM for Your Machine
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Backend hardware detected · Advised by{' '}
                <strong>{recommendation.advised_by === 'gemini' ? 'Gemini' : 'System Advisor'}</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Close"
            onClick={dismissFirstLoginAdvisor}
          >
            <X size={14} />
          </button>
        </div>

        {/* Detected Hardware Summary */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 8,
          }}
        >
          <div className="mini-tile">
            <div className="mini-tile-icon"><Cpu size={14} /></div>
            <div>
              <div className="mini-tile-label">CPU</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {hardware.cpu_cores ? `${hardware.cpu_cores} cores` : '—'}
              </div>
            </div>
          </div>
          <div className="mini-tile">
            <div className="mini-tile-icon"><MemoryStick size={14} /></div>
            <div>
              <div className="mini-tile-label">RAM</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {hardware.system_ram_gb ? `${hardware.system_ram_gb} GB` : '—'}
              </div>
            </div>
          </div>
          <div className="mini-tile">
            <div className="mini-tile-icon"><MonitorSpeaker size={14} /></div>
            <div>
              <div className="mini-tile-label">GPU / VRAM</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {hardware.gpu_name
                  ? `${hardware.gpu_name}${hardware.vram_gb ? ` (${hardware.vram_gb}G)` : ''}`
                  : 'CPU Only'}
              </div>
            </div>
          </div>
          <div className="mini-tile">
            <div className="mini-tile-icon"><HardDrive size={14} /></div>
            <div>
              <div className="mini-tile-label">Free Disk</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {hardware.disk_free_gb ? `${hardware.disk_free_gb} GB` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Primary Gemini Recommendation */}
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            border: '1px solid var(--accent)',
            background: 'rgba(99, 102, 241, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong className="mono" style={{ fontSize: 15 }}>{recommendation.recommended_tag}</strong>
              <span className="chip accent">Best Match · {recommendation.params}</span>
              <span className="chip ok">{recommendation.download_gb} GB</span>
            </div>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>{recommendation.speed_estimate}</span>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.45 }}>{recommendation.reason}</div>
        </div>

        {/* Alternatives */}
        {recommendation.alternatives.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
              Alternative suggestions for your hardware:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {recommendation.alternatives.map((alt) => (
                <div key={alt.tag} className="setting-row" style={{ padding: '8px 12px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong className="mono" style={{ fontSize: 13 }}>{alt.tag}</strong>
                      <span className="chip ok">{alt.download_gb} GB</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{alt.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', paddingTop: 4 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              dismissFirstLoginAdvisor()
              setActiveNav('models')
            }}
          >
            View Hardware &amp; Models
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={dismissFirstLoginAdvisor}
          >
            Got It
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
