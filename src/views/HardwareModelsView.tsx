import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Cpu,
  HardDrive,
  MemoryStick,
  MonitorSpeaker,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  WORKLOAD_GOALS,
  evaluateWorkloadGoal,
  recommendOllamaModels,
} from '../services/llmAdvisor'
import type { ModelFitStatus, WorkloadGoalId } from '../types/crm'

const FIT_BADGE: Record<ModelFitStatus, { cls: string; label: string }> = {
  optimal: { cls: 'ok', label: 'Fits VRAM' },
  compatible: { cls: 'accent', label: 'Fits RAM' },
  tight: { cls: 'warn', label: 'Tight RAM' },
  incompatible: { cls: 'err', label: 'Too Heavy' },
  unknown: { cls: 'warn', label: 'Needs Spec' },
}

const SOURCE_LABELS: Record<string, string> = {
  fastapi_backend: 'Backend Webhook',
  manual: 'Pending Backend / Manual',
}

export function HardwareModelsView() {
  const {
    hardwarePermission,
    hardwareScanning,
    requestHardwareCheck,
    declineHardwareCheck,
    resetHardwarePermission,
    hardwareProfile,
    updateHardwareProfile,
    llmAdvisor,
    llmAdvisorLoading,
    runLlmAdvisorCheck,
    company,
    setActiveNav,
  } = useApp()

  const [selectedGoal, setSelectedGoal] = useState<WorkloadGoalId>('standard_7b')

  const recommendations = recommendOllamaModels(hardwareProfile)
  const goalAssessment = evaluateWorkloadGoal(hardwareProfile, selectedGoal)
  const topPick = recommendations.find((r) => r.recommended)

  if (hardwarePermission === 'prompt') {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '66vh' }}>
        <motion.section
          className="card"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          style={{ width: 'min(480px, 100%)', display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="kpi-icon indigo">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 className="card-title" style={{ margin: 0 }}>Allow Backend Hardware Check?</h2>
              <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Fetches AI host CPU, RAM, GPU VRAM, and disk via backend
              </span>
            </div>
          </div>

          <div className="mini-tiles" style={{ gridTemplateColumns: '1fr' }}>
            <div className="mini-tile">
              <div className="mini-tile-icon"><Cpu size={15} /></div>
              <div>
                <div className="mini-tile-label">CPU &amp; Memory</div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>Processor model, cores &amp; total RAM</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><MonitorSpeaker size={15} /></div>
              <div>
                <div className="mini-tile-label">GPU &amp; VRAM</div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>Graphics adapter &amp; dedicated VRAM</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><HardDrive size={15} /></div>
              <div>
                <div className="mini-tile-label">Storage</div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>Free disk space for Ollama weights</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={requestHardwareCheck}
              disabled={hardwareScanning}
            >
              <ShieldCheck size={14} />
              {hardwareScanning ? 'Scanning…' : 'Allow & Check Hardware'}
            </button>
            <button type="button" className="btn" onClick={declineHardwareCheck} disabled={hardwareScanning}>
              Enter Manually
            </button>
            <button
              type="button"
              className="btn"
              style={{ marginLeft: 'auto' }}
              onClick={() => setActiveNav('overview')}
            >
              Dashboard
              <ArrowRight size={14} />
            </button>
          </div>
        </motion.section>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* Real Hardware KPIs */}
      <div className="grid-4">
        <div className="card kpi-card">
          <div className="kpi-icon indigo">
            <Cpu size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">CPU</div>
            <div className="kpi-val-row">
              <span className="kpi-val">
                {hardwareProfile.cpuCores !== null ? `${hardwareProfile.cpuCores} cores` : '—'}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {hardwareProfile.cpuModel || hardwareProfile.platform || 'Not detected'}
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon emerald">
            <MemoryStick size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">System RAM</div>
            <div className="kpi-val-row">
              <span className="kpi-val">
                {hardwareProfile.systemRamGb !== null ? `${hardwareProfile.systemRamGb} GB` : '—'}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              {hardwareProfile.freeRamGb !== null ? `${hardwareProfile.freeRamGb} GB free` : 'Total memory'}
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon orange">
            <MonitorSpeaker size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">GPU VRAM</div>
            <div className="kpi-val-row">
              <span className="kpi-val">
                {hardwareProfile.vramGb !== null ? `${hardwareProfile.vramGb} GB` : '—'}
              </span>
            </div>
            <div
              style={{ fontSize: 11.5, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              title={
                hardwareProfile.gpus && hardwareProfile.gpus.length > 0
                  ? hardwareProfile.gpus
                      .map((g) => `${g.name}${g.vram_gb !== null ? ` (${g.vram_gb} GB)` : ''}`)
                      .join(' · ')
                  : hardwareProfile.gpuName || 'No discrete GPU'
              }
            >
              {hardwareProfile.gpus && hardwareProfile.gpus.length > 1
                ? `${hardwareProfile.gpuName || hardwareProfile.gpus[0].name} (+${hardwareProfile.gpus.length - 1})`
                : hardwareProfile.gpuName || 'No discrete GPU'}
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon coral">
            <HardDrive size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">Free Disk</div>
            <div className="kpi-val-row">
              <span className="kpi-val">
                {hardwareProfile.diskFreeGb !== null ? `${hardwareProfile.diskFreeGb} GB` : '—'}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              {SOURCE_LABELS[hardwareProfile.source]}
            </div>
          </div>
        </div>
      </div>

      {/* Goal-based Hardware Check */}
      <section className="card">
        <div className="card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 className="card-title">What do you want to run?</h2>
            <span className="chip">{SOURCE_LABELS[hardwareProfile.source]}</span>
            {hardwareProfile.source === 'manual' && company.demoMode && (
              <span className="chip warn">Awaiting {company.apiBaseUrl}/system/hardware</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={requestHardwareCheck} disabled={hardwareScanning}>
              <RefreshCw size={12} />
              {hardwareScanning ? 'Scanning…' : 'Re-scan'}
            </button>
            <button type="button" className="btn btn-sm" onClick={resetHardwarePermission}>
              Reset Consent
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveNav('overview')}>
              Dashboard
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="pill-group" style={{ marginBottom: 14 }}>
          {WORKLOAD_GOALS.map((goal) => (
            <button
              key={goal.id}
              type="button"
              className={`pill-btn ${selectedGoal === goal.id ? 'active' : ''}`}
              onClick={() => setSelectedGoal(goal.id)}
            >
              {goal.label}
            </button>
          ))}
        </div>

        <div
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--line)',
            borderRadius: 12,
            padding: '12px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{goalAssessment.summary}</div>
            <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
              {goalAssessment.neededHardware}
            </div>
          </div>
          <span
            className={`chip ${
              goalAssessment.supported === true
                ? 'ok'
                : goalAssessment.supported === false
                  ? 'err'
                  : 'warn'
            }`}
          >
            {goalAssessment.supported === true
              ? `Ready · ${goalAssessment.suggestedModel}`
              : goalAssessment.supported === false
                ? 'Upgrade Needed'
                : 'Enter Specs'}
          </span>
        </div>

        {/* Manual adjustment only if user wants to override or browser couldn't read */}
        <div className="grid-4" style={{ marginTop: 14 }}>
          <label className="field-label">
            CPU Cores
            <input
              className="input"
              type="number"
              min={1}
              placeholder="e.g. 16"
              value={hardwareProfile.cpuCores ?? ''}
              onChange={(e) =>
                updateHardwareProfile({ cpuCores: e.target.value ? Number(e.target.value) : null })
              }
            />
          </label>
          <label className="field-label">
            System RAM (GB)
            <input
              className="input"
              type="number"
              step="0.1"
              min={1}
              placeholder="e.g. 16"
              value={hardwareProfile.systemRamGb ?? ''}
              onChange={(e) =>
                updateHardwareProfile({ systemRamGb: e.target.value ? Number(e.target.value) : null })
              }
            />
          </label>
          <label className="field-label">
            GPU VRAM (GB)
            <input
              className="input"
              type="number"
              step="0.5"
              min={0}
              placeholder="e.g. 4"
              value={hardwareProfile.vramGb ?? ''}
              onChange={(e) =>
                updateHardwareProfile({ vramGb: e.target.value !== '' ? Number(e.target.value) : null })
              }
            />
          </label>
          <label className="field-label">
            Free Disk (GB)
            <input
              className="input"
              type="number"
              min={1}
              placeholder="e.g. 120"
              value={hardwareProfile.diskFreeGb ?? ''}
              onChange={(e) =>
                updateHardwareProfile({ diskFreeGb: e.target.value ? Number(e.target.value) : null })
              }
            />
          </label>
        </div>
      </section>

      {/* Gemini Local-LLM Advisor & Active Runtime */}
      {!company.demoMode && (
        <section className="card">
          <div className="card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} color="var(--accent)" />
              <h2 className="card-title">Gemini Local-LLM Advisor</h2>
              {llmAdvisor && (
                <span className="chip accent">
                  {llmAdvisor.recommendation.advised_by === 'gemini' ? 'Advised by Gemini' : 'System Advisor'}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={llmAdvisorLoading}
                onClick={() => void runLlmAdvisorCheck(false, true)}
              >
                <RefreshCw size={12} />
                {llmAdvisorLoading ? 'Analyzing…' : 'Scan & Ask Gemini'}
              </button>
            </div>
          </div>

          {llmAdvisor ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>Suggested to download:</span>
                  <strong className="mono">{llmAdvisor.recommendation.recommended_tag}</strong>
                  <span className="chip ok">{llmAdvisor.recommendation.download_gb} GB</span>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {llmAdvisor.recommendation.speed_estimate}
                  </span>
                </div>
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{llmAdvisor.recommendation.reason}</div>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              Click <strong>Scan &amp; Ask Gemini</strong> to detect backend CPU, RAM, and GPU specs and get Gemini&apos;s suggested local Ollama model.
            </div>
          )}
        </section>
      )}

      {/* Ollama Model Compatibility */}
      <section className="card">
        <div className="card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} color="var(--accent)" />
            <h2 className="card-title">Suggested Ollama Models For This Hardware</h2>
            {topPick && <span className="chip ok">Best Fit: {topPick.tag}</span>}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Size</th>
                <th>Min Spec</th>
                <th>Strength</th>
                <th>Status</th>
                <th>Speed</th>
              </tr>
            </thead>
            <tbody>
              {recommendations.map((m) => {
                const badge = FIT_BADGE[m.fit]
                const isGeminiPick = llmAdvisor?.recommendation.recommended_tag === m.tag
                return (
                  <tr key={m.tag}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong className="mono">{m.tag}</strong>
                        {isGeminiPick && <span className="chip accent">Gemini Pick</span>}
                        {!isGeminiPick && m.recommended && <span className="chip accent">Best Match</span>}
                      </div>
                    </td>
                    <td className="mono">{m.downloadGb} GB</td>
                    <td className="mono" style={{ color: 'var(--muted)' }}>
                      {m.minVramGb}G VRAM / {m.minRamGb}G RAM
                    </td>
                    <td style={{ whiteSpace: 'normal', maxWidth: 260 }}>{m.strength}</td>
                    <td>
                      <span className={`chip ${badge.cls}`} title={m.reason}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 12 }}>{m.speedEstimate}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  )
}
