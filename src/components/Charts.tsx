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
        <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--accent)', display: 'inline-block' }} />
            {chart.seriesLabels[0]}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <i style={{ width: 9, height: 9, borderRadius: 3, background: '#6ee7b7', display: 'inline-block' }} />
            {chart.seriesLabels[1]}
          </span>
        </div>
      )}
      <div className="bar-chart" role="img" aria-label={chart.title}>
        {chart.items.map((item) => {
          const h1 = Math.max(5, Math.round((item.value / maxVal) * 100))
          const h2 =
            item.secondaryValue !== undefined
              ? Math.max(5, Math.round((item.secondaryValue / maxVal) * 100))
              : null

          return (
            <div key={item.label} className="bar-col">
              <div className="bar-pair">
                <div
                  className="bar-fill"
                  style={{ height: `${h1}%` }}
                  title={`${item.label}: ${prefix}${item.value.toLocaleString('en-US')}`}
                >
                  <span className="bar-val">{formatCompact(item.value, prefix)}</span>
                </div>
                {h2 !== null && item.secondaryValue !== undefined && (
                  <div
                    className="bar-fill secondary"
                    style={{ height: `${h2}%` }}
                    title={`${item.label}: ${prefix}${item.secondaryValue.toLocaleString('en-US')}`}
                  >
                    <span className="bar-val">{formatCompact(item.secondaryValue, prefix)}</span>
                  </div>
                )}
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

export interface DonutSlice {
  label: string
  value: number
  color: string
}

export function DonutChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[]
  centerValue?: string | number
  centerLabel?: string
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1
  const circumference = 2 * Math.PI * 56
  let offset = 0

  return (
    <div>
      <div style={{ position: 'relative', width: 168, height: 168, margin: '0 auto' }}>
        <svg
          viewBox="0 0 160 160"
          style={{ width: 168, height: 168, transform: 'rotate(-90deg)', display: 'block' }}
          role="img"
          aria-label="Distribution chart"
        >
          {slices.map((s) => {
            const seg = (s.value / total) * circumference
            const el = (
              <circle
                key={s.label}
                cx="80"
                cy="80"
                r="56"
                fill="none"
                stroke={s.color}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={`${Math.max(seg - 8, 0)} ${circumference}`}
                strokeDashoffset={-offset}
              />
            )
            offset += seg
            return el
          })}
        </svg>
        {centerValue !== undefined && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <div>
              <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.1 }}>{centerValue}</div>
              {centerLabel && <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{centerLabel}</div>}
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginTop: 14,
          fontSize: 12.5,
          color: 'var(--muted)',
        }}
      >
        {slices.map((s) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <i
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: s.color,
                display: 'inline-block',
                flexShrink: 0,
              }}
            />
            <span>
              {s.label} <strong style={{ color: 'var(--ink)' }}>{Math.round((s.value / total) * 100)}%</strong>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
