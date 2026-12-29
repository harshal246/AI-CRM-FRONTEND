import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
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
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setCopiedIndex(null)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }, [guide])

  useEffect(() => {
    if (!guide) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [guide, onClose])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(idx)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedIndex((prev) => (prev === idx ? null : prev))
        copyTimerRef.current = null
      }, 1600)
    } catch {
      // Clipboard unavailable; ignore silently
    }
  }

  return createPortal(
    <AnimatePresence>
      {guide && (
        <motion.div
          key="guide-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={guide.title}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            background: 'rgba(10, 14, 24, 0.72)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 16px',
          }}
        >
          <motion.div
            key={guide.title}
            className="card"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: 'min(660px, 100%)',
              maxHeight: 'min(88dvh, 780px)',
              padding: 0,
              overflow: 'hidden',
              background: 'var(--panel)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
            }}
          >
            {/* Pinned Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                padding: '18px 20px',
                borderBottom: '1px solid var(--line)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                {guide.provider ? (
                  <ConnectorLogo provider={guide.provider} size={44} />
                ) : (
                  <div className="kpi-icon indigo">
                    <Info size={20} />
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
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
                style={{ flexShrink: 0 }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              {/* Prerequisites */}
              {guide.prerequisites.length > 0 && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--line)',
                    background: 'var(--bg-elevated)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em',
                      color: 'var(--muted)',
                    }}
                  >
                    Before you start
                  </div>
                  {guide.prerequisites.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        fontSize: 12.5,
                        lineHeight: 1.5,
                      }}
                    >
                      <CheckCircle2
                        size={14}
                        style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 3 }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Numbered Steps */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    color: 'var(--muted)',
                  }}
                >
                  Step-by-step instructions
                </div>
                {guide.steps.map((step, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: '13px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--line)',
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: 'var(--obsidian)',
                        color: 'var(--obsidian-ink)',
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
                      <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>
                        {step.title}
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--muted)',
                          marginTop: 4,
                          lineHeight: 1.55,
                        }}
                      >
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
                            padding: '7px 10px',
                            borderRadius: 8,
                            border: '1px solid var(--line)',
                            background: 'var(--panel)',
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
                    padding: '11px 13px',
                    borderRadius: 12,
                    border: '1px solid var(--accent)',
                    background: 'var(--accent-soft)',
                    fontSize: 12.5,
                    lineHeight: 1.5,
                  }}
                >
                  <Lightbulb
                    size={16}
                    style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }}
                  />
                  <div>
                    <strong>Tip:</strong> {guide.tip}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '14px 20px',
                borderTop: '1px solid var(--line)',
                background: 'var(--panel)',
                flexShrink: 0,
              }}
            >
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
