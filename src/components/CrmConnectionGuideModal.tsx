import { useEffect, useState } from 'react'
import { Check, CheckCircle2, Copy, Info, Lightbulb, X } from 'lucide-react'
import { ConnectorLogo } from './ConnectorLogo'
import type { CrmConnectionGuide } from '../data/crmConnectionGuides'

interface CrmConnectionGuideModalProps {
  guide: CrmConnectionGuide | null
  onClose: () => void
  onSelectConnector?: () => void
}

export function CrmConnectionGuideModal({
  guide,
  onClose,
  onSelectConnector,
}: CrmConnectionGuideModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!guide) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [guide, onClose])

  if (!guide) return null

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(idx)
      window.setTimeout(() => setCopiedIndex((prev) => (prev === idx ? null : prev)), 1600)
    } catch {
      // Clipboard unavailable; ignore silently
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={guide.title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(10, 14, 24, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(640px, 100%)',
          maxHeight: '88vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {guide.provider ? (
              <ConnectorLogo provider={guide.provider} size={44} />
            ) : (
              <div className="kpi-icon indigo">
                <Info size={20} />
              </div>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 className="card-title" style={{ margin: 0 }}>
                  {guide.title}
                </h2>
                <span className="chip accent">{guide.authBadge}</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 3 }}>
                {guide.subtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            aria-label="Close guide"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>

        {/* Prerequisites */}
        {guide.prerequisites.length > 0 && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--line)',
              background: 'var(--bg-elevated)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
              Before you start
            </div>
            {guide.prerequisites.map((item, idx) => (
              <div
                key={idx}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, lineHeight: 1.45 }}
              >
                <CheckCircle2 size={14} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        )}

        {/* Numbered Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
            Step-by-step instructions
          </div>
          {guide.steps.map((step, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid var(--line)',
                background: 'var(--panel)',
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: 'var(--obsidian)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                  marginTop: 1,
                }}
              >
                {idx + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>{step.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4, lineHeight: 1.5 }}>
                  {step.detail}
                </div>
                {step.code && (
                  <div
                    style={{
                      marginTop: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--line)',
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    <code
                      className="mono"
                      style={{ fontSize: 11.5, overflowX: 'auto', whiteSpace: 'nowrap' }}
                    >
                      {step.code}
                    </code>
                    <button
                      type="button"
                      className="btn btn-sm"
                      title="Copy to clipboard"
                      aria-label="Copy to clipboard"
                      onClick={() => void handleCopy(step.code!, idx)}
                      style={{ flexShrink: 0, padding: '3px 8px' }}
                    >
                      {copiedIndex === idx ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Tip */}
        {guide.tip && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--accent)',
              background: 'var(--accent-soft)',
              fontSize: 12.5,
              lineHeight: 1.5,
            }}
          >
            <Lightbulb size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Tip:</strong> {guide.tip}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
          {onSelectConnector && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onSelectConnector()
                onClose()
              }}
            >
              Go to Setup Form
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
