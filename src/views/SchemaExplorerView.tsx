import { useEffect, useState } from 'react'
import { Copy, KeyRound, Plus, RefreshCw, Save, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { CrmTableName, RevenueRule } from '../types/crm'

export function SchemaExplorerView() {
  const {
    company,
    schema,
    db,
    updateTableDescription,
    updateEnumMapping,
    revenueRule,
    setRevenueRule,
    buildLlmSchemaJson,
    discoverCrmSchema,
    showToast,
    activeDataSourceId,
    backendTables,
    backendTableDetail,
    backendGlossary,
    loadBackendTableDetail,
    saveBackendTableDescription,
    toggleBackendTableEnabled,
    saveBackendColumnDescription,
    updateBackendColumnSettings,
    enableAllBackendTables,
    addBackendGlossaryTerm,
  } = useApp()

  const [activeTable, setActiveTable] = useState<CrmTableName>('customers')
  const [refreshing, setRefreshing] = useState(false)
  const [showJson, setShowJson] = useState(false)

  // Live backend editing states
  const [tableDescDraft, setTableDescDraft] = useState('')
  const [colDescDrafts, setColDescDrafts] = useState<Record<number, string>>({})
  const [glossaryTerm, setGlossaryTerm] = useState('')
  const [glossaryDesc, setGlossaryDesc] = useState('')

  useEffect(() => {
    if (backendTableDetail) {
      setTableDescDraft(backendTableDetail.business_description ?? '')
      const next: Record<number, string> = {}
      for (const col of backendTableDetail.columns) {
        next[col.id] = col.business_description ?? ''
      }
      setColDescDrafts(next)
    }
  }, [backendTableDetail])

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

  // Live Backend Schema Explorer
  if (!company.demoMode && activeDataSourceId !== null) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>
              Live Metadata · Data Source #{activeDataSourceId}
            </span>
            <span className="chip ok">{backendTables.length} tables</span>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void enableAllBackendTables(activeDataSourceId)}
            >
              <ShieldCheck size={13} />
              Enable All
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={13} />
              {refreshing ? 'Syncing…' : 'Discover Schema'}
            </button>
          </div>
        </div>

        {backendTables.length === 0 ? (
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">No Discovered Tables Yet</h2>
            </div>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13 }}>
              Click <strong>Discover Schema</strong> above to inspect tables and columns from your connected data source.
            </p>
          </section>
        ) : (
          <div className="schema-layout">
            <aside style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {backendTables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`pill-btn ${backendTableDetail?.id === t.id ? 'active' : ''}`}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px' }}
                  onClick={() => void loadBackendTableDetail(t.id)}
                >
                  <span>{t.table_name}</span>
                  <span style={{ opacity: 0.75 }}>{t.is_enabled ? 'ON' : 'OFF'}</span>
                </button>
              ))}
            </aside>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
              {backendTableDetail && (
                <section className="card">
                  <div className="card-head">
                    <h2 className="card-title">{backendTableDetail.table_name}</h2>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="chip">{backendTableDetail.columns.length} columns</span>
                      <button
                        type="button"
                        className={`btn btn-sm ${backendTableDetail.is_enabled ? 'btn-primary' : ''}`}
                        onClick={() =>
                          void toggleBackendTableEnabled(
                            backendTableDetail.id,
                            !backendTableDetail.is_enabled
                          )
                        }
                      >
                        {backendTableDetail.is_enabled ? 'Enabled for AI' : 'Disabled'}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 12 }}>
                    <label className="field-label" style={{ flex: 1 }}>
                      Business Description
                      <input
                        className="input"
                        value={tableDescDraft}
                        onChange={(e) => setTableDescDraft(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() =>
                        void saveBackendTableDescription(
                          backendTableDetail.id,
                          tableDescDraft.trim() || null
                        )
                      }
                    >
                      <Save size={13} />
                      Save
                    </button>
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Column</th>
                          <th>Type</th>
                          <th>Flags</th>
                          <th>Business Description</th>
                          <th>AI Access</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backendTableDetail.columns.map((col) => (
                          <tr key={col.id}>
                            <td className="mono">{col.column_name}</td>
                            <td className="mono" style={{ color: 'var(--muted)' }}>{col.data_type}</td>
                            <td>
                              {col.is_primary_key && (
                                <span className="chip accent">
                                  <KeyRound size={11} />
                                  PK
                                </span>
                              )}
                              {col.is_sensitive && <span className="chip err">Sensitive</span>}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <input
                                  className="input"
                                  style={{ padding: '4px 8px', fontSize: 12 }}
                                  value={colDescDrafts[col.id] ?? ''}
                                  onChange={(e) =>
                                    setColDescDrafts((prev) => ({ ...prev, [col.id]: e.target.value }))
                                  }
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() =>
                                    void saveBackendColumnDescription(
                                      col.id,
                                      colDescDrafts[col.id]?.trim() || null
                                    )
                                  }
                                >
                                  Save
                                </button>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${col.is_queryable ? 'btn-primary' : ''}`}
                                  onClick={() =>
                                    void updateBackendColumnSettings(col.id, {
                                      is_queryable: !col.is_queryable,
                                    })
                                  }
                                >
                                  {col.is_queryable ? 'Queryable' : 'Hidden'}
                                </button>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${col.is_sensitive ? 'btn-primary' : ''}`}
                                  onClick={() =>
                                    void updateBackendColumnSettings(col.id, {
                                      is_sensitive: !col.is_sensitive,
                                    })
                                  }
                                >
                                  PII
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Business Glossary */}
              <section className="card">
                <div className="card-head">
                  <h2 className="card-title">Business Glossary ({backendGlossary.length})</h2>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 160px' }}
                    placeholder="Term (e.g. ARR, Active Customer)"
                    value={glossaryTerm}
                    onChange={(e) => setGlossaryTerm(e.target.value)}
                  />
                  <input
                    className="input"
                    style={{ flex: '2 1 260px' }}
                    placeholder="Definition / SQL meaning"
                    value={glossaryDesc}
                    onChange={(e) => setGlossaryDesc(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!glossaryTerm.trim() || !glossaryDesc.trim()}
                    onClick={async () => {
                      await addBackendGlossaryTerm({
                        term: glossaryTerm.trim(),
                        description: glossaryDesc.trim(),
                      })
                      setGlossaryTerm('')
                      setGlossaryDesc('')
                    }}
                  >
                    <Plus size={13} />
                    Add Term
                  </button>
                </div>
                {backendGlossary.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {backendGlossary.map((g) => (
                      <div key={g.id} className="setting-row">
                        <strong>{g.term}</strong>
                        <span style={{ color: 'var(--muted)', fontSize: 12.5 }}>{g.description}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    )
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
