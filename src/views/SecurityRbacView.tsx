import { useState } from 'react'
import { Lock } from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { CrmTableName, RoleId } from '../types/crm'

const ALL_TABLES: CrmTableName[] = ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks']

export function SecurityRbacView() {
  const {
    can,
    roles,
    toggleRoleTable,
    toggleRolePii,
    security,
    updateSecurity,
    auditLogs,
  } = useApp()

  const [auditFilter, setAuditFilter] = useState<'all' | 'allowed' | 'blocked' | 'denied'>('all')
  const canEditRbac = can('manage_rbac')
  const canEditSecurity = can('manage_security')

  const filteredLogs = auditLogs.filter((l) => auditFilter === 'all' || l.status === auditFilter)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Query Guards</h2>
            <span className="chip ok">
              <Lock size={12} />
              Read-Only
            </span>
          </div>

          <div className="setting-row">
            <span>Read-Only SQL Mode</span>
            <input type="checkbox" checked={security.readOnlyMode} disabled />
          </div>

          <div className="setting-row">
            <span>RBAC Check Before Execution</span>
            <input
              type="checkbox"
              checked={security.enforceRbacBeforeLlmExecution}
              disabled={!canEditSecurity}
              onChange={(e) => updateSecurity({ enforceRbacBeforeLlmExecution: e.target.checked })}
            />
          </div>

          <div className="setting-row">
            <span>Mask Customer Emails</span>
            <input
              type="checkbox"
              checked={security.maskCustomerEmails}
              disabled={!canEditSecurity}
              onChange={(e) => updateSecurity({ maskCustomerEmails: e.target.checked })}
            />
          </div>

          <div className="setting-row">
            <span>Row Limit &amp; Timeout</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                className="select"
                value={security.rowLimit}
                disabled={!canEditSecurity}
                onChange={(e) => updateSecurity({ rowLimit: Number(e.target.value) })}
              >
                {[5, 10, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} rows
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={security.queryTimeoutSeconds}
                disabled={!canEditSecurity}
                onChange={(e) => updateSecurity({ queryTimeoutSeconds: Number(e.target.value) })}
              >
                {[10, 15, 30].map((s) => (
                  <option key={s} value={s}>
                    {s}s
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {canEditRbac && (
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Role Table Access</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>PII</th>
                    {ALL_TABLES.map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(roles) as RoleId[]).map((roleId) => {
                    const role = roles[roleId]
                    const locked = roleId === 'admin'
                    return (
                      <tr key={roleId}>
                        <td><strong>{role.name}</strong></td>
                        <td>
                          <input
                            type="checkbox"
                            checked={role.canViewPii}
                            disabled={locked}
                            onChange={() => toggleRolePii(roleId)}
                          />
                        </td>
                        {ALL_TABLES.map((t) => (
                          <td key={t}>
                            <input
                              type="checkbox"
                              checked={role.allowedTables.includes(t)}
                              disabled={locked}
                              onChange={() => toggleRoleTable(roleId, t)}
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Audit Log</h2>
          <div className="pill-group">
            {(['all', 'allowed', 'blocked', 'denied'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`pill-btn ${auditFilter === f ? 'active' : ''}`}
                onClick={() => setAuditFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p style={{ color: 'var(--muted)', margin: 0 }}>No queries logged yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Employee</th>
                  <th>Role</th>
                  <th>Query</th>
                  <th>Tables</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="mono">{log.timestamp}</td>
                    <td>{log.userName}</td>
                    <td><span className="chip">{log.userRole}</span></td>
                    <td style={{ whiteSpace: 'normal', maxWidth: 320 }}>{log.question}</td>
                    <td className="mono">{log.tables.join(', ') || '—'}</td>
                    <td>
                      <span
                        className={`chip ${
                          log.status === 'allowed' ? 'ok' : log.status === 'no_match' ? 'warn' : 'err'
                        }`}
                      >
                        {log.status}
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
  )
}
