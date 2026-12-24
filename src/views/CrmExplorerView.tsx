import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Download, Lock, Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { exportRowsToCsv } from '../services/apiClient'
import { canAccessTable, maskEmailValue, shouldMaskPii } from '../services/rbac'
import type { CrmTableName } from '../types/crm'

interface TableMeta {
  label: string
  columns: string[]
  statusField: string
  statusOptions: string[]
}

const TABLE_META: Record<CrmTableName, TableMeta> = {
  customers: {
    label: 'Customers',
    columns: ['name', 'company_name', 'email', 'city', 'registered_at'],
    statusField: 'status',
    statusOptions: ['1', '2', '3'],
  },
  orders: {
    label: 'Orders',
    columns: ['id', 'product_name', 'order_date', 'amount'],
    statusField: 'status',
    statusOptions: ['Completed', 'Pending', 'Cancelled', 'Refunded'],
  },
  leads: {
    label: 'Leads',
    columns: ['name', 'company', 'score'],
    statusField: 'status',
    statusOptions: ['New', 'Pending', 'Hot', 'Lost'],
  },
  deals: {
    label: 'Deals',
    columns: ['title', 'value', 'days_since_update'],
    statusField: 'stage',
    statusOptions: ['Qualified', 'Proposal', 'Negotiation', 'Won'],
  },
  employees: {
    label: 'Team',
    columns: ['name', 'department', 'role', 'monthly_target'],
    statusField: 'status',
    statusOptions: ['Active', 'On Leave'],
  },
  tasks: {
    label: 'Tasks',
    columns: ['title', 'due'],
    statusField: 'status',
    statusOptions: ['Open', 'Done'],
  },
}

const ALL_TABLES: CrmTableName[] = ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks']

export function CrmExplorerView() {
  const {
    company,
    db,
    user,
    roles,
    schema,
    security,
    can,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
    backendTables,
    backendTableDetail,
    loadBackendTableDetail,
    setActiveNav,
  } = useApp()

  const authorizedTables = useMemo(
    () => ALL_TABLES.filter((t) => canAccessTable(user, t, roles)),
    [user, roles]
  )

  const [selectedTable, setSelectedTable] = useState<CrmTableName>(authorizedTables[0] ?? 'customers')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  if (!company.demoMode) {
    const filteredBackendTables = backendTables.filter((t) =>
      t.table_name.toLowerCase().includes(search.trim().toLowerCase())
    )
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5 }}>Live Data Source:</strong>
            <select
              className="select"
              value={activeDataSourceId ?? ''}
              onChange={(e) => setActiveDataSourceId(e.target.value ? Number(e.target.value) : null)}
            >
              {backendDataSources.length === 0 ? (
                <option value="">No connected sources</option>
              ) : (
                backendDataSources.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    #{ds.id} {ds.name} ({ds.database_type})
                  </option>
                ))
              )}
            </select>
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Filter tables / tools…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveNav('assistant')}>
            Query in AI Assistant →
          </button>
        </div>

        {backendDataSources.length === 0 ? (
          <section className="card">
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>
              No live data sources connected yet. Go to <strong>Connect CRM</strong> to connect Zoho MCP, Zoho People, Zoho CRM, or a Custom Database.
            </div>
          </section>
        ) : (
          <div className="grid-2">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">Discovered Tables / MCP Tools ({filteredBackendTables.length})</h2>
              </div>
              {filteredBackendTables.length === 0 ? (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                  No discovered tables/tools yet. Run <strong>Sync Schema</strong> in Connect CRM.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Type</th>
                        <th>AI Enabled</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBackendTables.map((t) => (
                        <tr key={t.id}>
                          <td className="mono">{t.table_name}</td>
                          <td style={{ color: 'var(--muted)' }}>{t.table_type}</td>
                          <td>
                            <span className={`chip ${t.is_enabled ? 'ok' : ''}`}>
                              {t.is_enabled ? 'Enabled' : 'Disabled'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => void loadBackendTableDetail(t.id)}
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card">
              <div className="card-head">
                <h2 className="card-title">
                  {backendTableDetail ? backendTableDetail.table_name : 'Select a Table or MCP Tool'}
                </h2>
                {backendTableDetail && (
                  <span className="chip">{backendTableDetail.columns.length} fields</span>
                )}
              </div>
              {!backendTableDetail ? (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                  Click <strong>Inspect</strong> on any table or MCP tool to view its live fields and permissions.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Field / Param</th>
                        <th>Type</th>
                        <th>Queryable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backendTableDetail.columns.map((c) => (
                        <tr key={c.id}>
                          <td className="mono">{c.column_name}</td>
                          <td className="mono" style={{ color: 'var(--muted)' }}>{c.data_type}</td>
                          <td>
                            <span className={`chip ${c.is_queryable ? 'ok' : ''}`}>
                              {c.is_queryable ? 'Yes' : 'No'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </motion.div>
    )
  }

  const activeTable = authorizedTables.includes(selectedTable)
    ? selectedTable
    : authorizedTables[0] ?? 'customers'

  const meta = TABLE_META[activeTable]
  const canExport = can('export_data') && security.allowCsvExport
  const piiMasked = shouldMaskPii(user, security, roles)
  const enumMap = schema.find((s) => s.name === activeTable)?.enumMappings?.[meta.statusField]

  const formatStatusLabel = (val: string) => enumMap?.[val] ?? val

  const statusTone = (label: string) => {
    if (/active|completed|won|done|hot/i.test(label)) return 'ok'
    if (/pending|proposal|negotiation|open/i.test(label)) return 'warn'
    if (/cancelled|refunded|lost|inactive/i.test(label)) return 'err'
    return ''
  }

  const rawRows = db[activeTable] as unknown as Array<Record<string, string | number>>
  const filteredRows = rawRows.filter((row) => {
    const matchesFilter = statusFilter === 'all' || String(row[meta.statusField]) === statusFilter
    const matchesSearch =
      !search.trim() ||
      JSON.stringify(row).toLowerCase().includes(search.trim().toLowerCase())
    return matchesFilter && matchesSearch
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="pill-group">
          {ALL_TABLES.map((t) => {
            const allowed = authorizedTables.includes(t)
            return (
              <button
                key={t}
                type="button"
                className={`pill-btn ${activeTable === t ? 'active' : ''}`}
                disabled={!allowed}
                onClick={() => {
                  setSelectedTable(t)
                  setStatusFilter('all')
                  setSearch('')
                }}
                style={!allowed ? { opacity: 0.45 } : undefined}
              >
                {!allowed && '🔒 '}
                {TABLE_META[t].label} ({allowed ? db[t].length : 'Locked'})
              </button>
            )
          })}
        </div>

        {piiMasked && (
          <span className="chip warn">
            <Lock size={12} />
            PII Masked
          </span>
        )}
      </div>

      <section className="card">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32 }}
              placeholder={`Search ${meta.label.toLowerCase()}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="pill-group">
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All
            </button>
            {meta.statusOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`pill-btn ${statusFilter === opt ? 'active' : ''}`}
                onClick={() => setStatusFilter(opt)}
              >
                {formatStatusLabel(opt)}
              </button>
            ))}
          </div>

          {canExport && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => exportRowsToCsv(`${activeTable}.csv`, filteredRows)}
              disabled={filteredRows.length === 0}
            >
              <Download size={13} />
              CSV
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {meta.columns.map((col) => (
                  <th key={col}>{col.replace(/_/g, ' ')}</th>
                ))}
                <th>{meta.statusField}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={meta.columns.length + 1} style={{ color: 'var(--muted)', padding: 18 }}>
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const statusLabel = formatStatusLabel(String(row[meta.statusField]))
                  return (
                    <tr key={String(row.id)}>
                      {meta.columns.map((col) => {
                        const val = row[col]
                        let rendered = String(val ?? '')
                        if (col === 'email' && piiMasked) {
                          rendered = maskEmailValue(rendered)
                        } else if (typeof val === 'number' && /(amount|value|monthly_target)/i.test(col)) {
                          rendered = `$${val.toLocaleString('en-US')}`
                        }
                        return <td key={col}>{rendered}</td>
                      })}
                      <td>
                        <span className={`chip ${statusTone(statusLabel)}`}>{statusLabel}</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  )
}
