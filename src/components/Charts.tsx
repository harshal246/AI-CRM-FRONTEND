import { motion } from 'motion/react'
import type { AiChartSpec } from '../types/crm'

function formatCompact(val: number, prefix = ''): string {
  if (Math.abs(val) >= 1000) {
    return `${prefix}${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`
  }
  return `${prefix}${val.toLocaleString('en-US')}`
}

export function BarChart({ chart }: { chart: AiChartSpec }) {
  const maxVal = Math.max(
    1,
    ...chart.items.flatMap((i) => [i.value, i.secondaryValue ?? 0])
  )
  const prefix = chart.valuePrefix ?? ''

  return (
    <div>
      {chart.seriesLabels && (
        <div style={{ display: 'flex', gap: 14, fontSize: 11.5, color: 'var(--muted)', marginBottom: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--obsidian)', display: 'inline-block' }} />
            {chart.seriesLabels[0]}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i
              style={{
                width: 9,
                height: 9,
                borderRadius: 2,
                border: '1px solid var(--muted)',
                background: 'repeating-linear-gradient(-45deg, #d4d4d0, #d4d4d0 2px, transparent 2px, transparent 4px)',
                display: 'inline-block',
              }}
            />
            {chart.seriesLabels[1]}
          </span>
        </div>
      )}
      <div className="bar-chart" role="img" aria-label={chart.title}>
        {chart.items.map((item, idx) => {
          const h1 = Math.max(6, Math.round((item.value / maxVal) * 100))
          const h2 =
            item.secondaryValue !== undefined
              ? Math.max(6, Math.round((item.secondaryValue / maxVal) * 100))
              : null

          return (
            <div key={item.label} className="bar-col">
              <div className="bar-pair">
                {h2 !== null && item.secondaryValue !== undefined && (
                  <motion.div
                    className="bar-fill secondary"
                    style={{ height: `${h2}%` }}
                    initial={{ scaleY: 0, opacity: 0.4 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22, delay: idx * 0.05 }}
                    title={`${item.label} (${chart.seriesLabels?.[1] ?? 'Target'}): ${prefix}${item.secondaryValue.toLocaleString('en-US')}`}
                  />
                )}
                <motion.div
                  className="bar-fill"
                  style={{ height: `${h1}%` }}
                  initial={{ scaleY: 0, opacity: 0.4 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22, delay: idx * 0.05 + 0.04 }}
                  title={`${item.label}: ${prefix}${item.value.toLocaleString('en-US')}`}
                >
                  <span className="bar-val">{formatCompact(item.value, prefix)}</span>
                </motion.div>
              </div>
              <span className="bar-label" title={item.label}>
                {item.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function RadialTickGauge({
  percentage,
  label,
}: {
  percentage: number
  label: string
}) {
  const totalTicks = 36
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)))
  const activeTicks = Math.round((clamped / 100) * totalTicks)

  const cx = 110
  const cy = 104
  const rInner = 68
  const rOuter = 90

  return (
    <div style={{ position: 'relative', width: 220, height: 128, margin: '0 auto' }}>
      <svg viewBox="0 0 220 124" style={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label={`${clamped}% ${label}`}>
        {Array.from({ length: totalTicks }).map((_, i) => {
          const angleDeg = -180 + (i / (totalTicks - 1)) * 180
          const rad = (angleDeg * Math.PI) / 180
          const x1 = cx + rInner * Math.cos(rad)
          const y1 = cy + rInner * Math.sin(rad)
          const x2 = cx + rOuter * Math.cos(rad)
          const y2 = cy + rOuter * Math.sin(rad)
          const isActive = i < activeTicks

          return (
            <motion.line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? 'var(--ink)' : 'var(--line)'}
              strokeWidth={isActive ? 2.6 : 2}
              strokeLinecap="round"
              initial={{ opacity: 0, pathLength: 0 }}
              animate={{ opacity: 1, pathLength: 1 }}
              transition={{ duration: 0.25, delay: i * 0.015 }}
            />
          )
        })}
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.25 }}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 10,
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.05 }}>
          {clamped}%
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{label}</div>
      </motion.div>
    </div>
  )
}
