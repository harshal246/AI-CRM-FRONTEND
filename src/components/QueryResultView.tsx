import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, ChevronRight, Copy, Download, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { exportRowsToCsv } from '../services/apiClient'
import type { AiQueryResult } from '../types/crm'
import { BarChart } from './Charts'

function formatHeader(col: string): string {
  return col
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function formatCell(col: string, val: unknown): string {
  if (val === null || val === undefined) return '—'
  if (
    typeof val === 'number' &&
    /(amount|revenue|salary|price|tax|budget|cost|total_paid|overdue_amt|won_rev|pipeline|value|target)/i.test(col) &&
    !/(count|cnt|pct|percent|score|rate|days|quarter|purchases|id)/i.test(col)
  ) {
    const hasDecimals = !Number.isInteger(val)
    return `$${val.toLocaleString('en-US', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    })}`
  }
  if (typeof val === 'number') {
    return val.toLocaleString('en-US', { maximumFractionDigits: 2 })
  }
  if (typeof val === 'object') {
    return JSON.stringify(val)
  }
  return String(val)
}

function formatQueryDisplay(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2)
    } catch {
      return raw
    }
  }
  return raw
}

export function QueryResultView({ result }: { result: AiQueryResult }) {
  const { can, security, showToast } = useApp()
  const [showTrace, setShowTrace] = useState(false)
  const [showSql, setShowSql] = useState(false)

  const statusChip =
    result.status === 'allowed'
      ? { cls: 'ok', label: 'Verified' }
      : result.status === 'blocked'
        ? { cls: 'err', label: 'Blocked' }
        : result.status === 'denied'
          ? { cls: 'err', label: 'Access Denied' }
          : { cls: 'warn', label: 'No Match' }

  const hasGeneratedQuery = Boolean(result.generatedQuery && result.generatedQuery.trim())
  const canExport = can('export_data') && security.allowCsvExport && result.rows.length > 0
  const columns = result.rows.length > 0 ? Object.keys(result.rows[0]) : []

  const copyQuery = async () => {
    try {
      await navigator.clipboard.writeText(result.generatedQuery)
      showToast('Copied')
    } catch {
      showToast('Copy blocked')
    }
  }

  return (
    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span className={`chip ${statusChip.cls}`}>
          {result.status === 'allowed' ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
          {statusChip.label}
        </span>

        {result.cached && (
          <span className="chip accent" title="Served from cache">
            Cached
          </span>
        )}

        {hasGeneratedQuery && (
          <button type="button" className="btn btn-sm" onClick={() => setShowSql((v) => !v)}>
            {showSql ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            {result.operationType === 'sql' ? 'SQL' : 'API'}
          </button>
        )}

        <button type="button" className="btn btn-sm" onClick={() => setShowTrace((v) => !v)}>
          {showTrace ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          Steps ({result.trace.length})
        </button>

        {canExport && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => exportRowsToCsv('crm-query.csv', result.rows)}
          >
            <Download size={12} />
            CSV
          </button>
        )}

        <span style={{ fontSize: 11.5, color: 'var(--muted)', marginLeft: 'auto' }}>
          {result.executionMs} ms
        </span>
      </div>

      <AnimatePresence>
        {showTrace && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 4, fontSize: 12, color: 'var(--muted)', overflow: 'hidden' }}
          >
            {result.trace.map((step) => (
              <li key={step.step}>
                <strong style={{ color: 'var(--ink)' }}>{step.step}. {step.label}:</strong> {step.detail}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSql && hasGeneratedQuery && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ position: 'relative', overflow: 'hidden' }}
          >
            <pre style={{ paddingRight: 38, margin: 0 }}>{formatQueryDisplay(result.generatedQuery)}</pre>
            <button
              type="button"
              className="icon-btn"
              onClick={copyQuery}
              title="Copy query"
              style={{ position: 'absolute', top: 6, right: 6, width: 26, height: 26 }}
            >
              <Copy size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {result.rows.length > 0 && (
        <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, padding: 6 }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c}>{formatHeader(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, idx) => (
                  <tr key={idx}>
                    {columns.map((c) => {
                      const text = formatCell(c, row[c])
                      return (
                        <td key={c} title={text}>
                          {text}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result.chart && (
        <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>{result.chart.title}</div>
          <BarChart chart={result.chart} />
        </div>
      )}
    </div>
  )
}
