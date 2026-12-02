import { useState } from 'react'
import { Copy, KeyRound, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { CrmTableName, RevenueRule } from '../types/crm'

export function SchemaExplorerView() {
  const {
    schema,
    db,
    updateTableDescription,
    updateEnumMapping,
    revenueRule,
    setRevenueRule,
    buildLlmSchemaJson,
    discoverCrmSchema,
    showToast,
  } = useApp()

  const [activeTable, setActiveTable] = useState<CrmTableName>('customers')
  const [refreshing, setRefreshing] = useState(false)
  const [showJson, setShowJson] = useState(false)

  const tableDef = schema.find((t) => t.name === activeTable) ?? schema[0]
  const schemaJson = buildLlmSchemaJson()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(schemaJson)
      showToast('Copied JSON')
    } catch {
      showToast('Copy blocked')
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await discoverCrmSchema(() => {})
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>Revenue Metric:</span>
          <select
            className="select"
            value={revenueRule}
            onChange={(e) => setRevenueRule(e.target.value as RevenueRule)}
          >
            <option value="completed_orders">Completed Orders</option>
            <option value="all_non_cancelled">All Non-Cancelled</option>
            <option value="net_after_refunds">Net After Refunds</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={() => setShowJson((v) => !v)}>
            {showJson ? 'Hide LLM JSON' : 'LLM JSON'}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={13} />
            {refreshing ? 'Syncing…' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="schema-layout">
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {schema.map((t) => (
            <button
              key={t.name}
              type="button"
              className={`pill-btn ${t.name === activeTable ? 'active' : ''}`}
              style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px' }}
              onClick={() => setActiveTable(t.name)}
            >
              <span>{t.name}</span>
              <span style={{ opacity: 0.75 }}>{db[t.name].length}</span>
            </button>
          ))}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">{tableDef.name}</h2>
              <span className="chip">{tableDef.columns.length} columns</span>
            </div>

            <label className="field-label" style={{ marginBottom: 12 }}>
              Description
              <input
                className="input"
                value={tableDef.description}
                onChange={(e) => updateTableDescription(tableDef.name, e.target.value)}
              />
            </label>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Type</th>
                    <th>Key</th>
                  </tr>
                </thead>
                <tbody>
                  {tableDef.columns.map((col) => (
                    <tr key={col.name}>
                      <td className="mono">{col.name}</td>
                      <td className="mono" style={{ color: 'var(--muted)' }}>{col.type}</td>
                      <td>
                        {col.primaryKey && (
                          <span className="chip accent">
                            <KeyRound size={11} />
                            PK
                          </span>
                        )}
                        {col.foreignKey && <span className="chip ok">→ {col.foreignKey}</span>}
                        {col.indexed && !col.primaryKey && !col.foreignKey && <span className="chip">IDX</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {tableDef.enumMappings && (
              <div className="grid-3" style={{ marginTop: 12 }}>
                {Object.entries(tableDef.enumMappings).flatMap(([colName, mapping]) =>
                  Object.entries(mapping).map(([code, meaning]) => (
                    <label key={`${colName}-${code}`} className="field-label">
                      {colName} = {code}
                      <input
                        className="input"
                        value={meaning}
                        onChange={(e) => updateEnumMapping(tableDef.name, colName, code, e.target.value)}
                      />
                    </label>
                  ))
                )}
              </div>
            )}
          </section>

          {showJson && (
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">LLM Schema Context</h2>
                <button type="button" className="btn btn-sm" onClick={handleCopy}>
                  <Copy size={13} />
                  Copy
                </button>
              </div>
              <pre style={{ maxHeight: 280, overflow: 'auto', margin: 0 }}>{schemaJson}</pre>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
