import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Calendar, DollarSign, Mail, MapPin, MoreVertical } from 'lucide-react'
import { BarChart, RadialTickGauge } from '../components/Charts'
import { useApp } from '../context/AppContext'
import { computeOrderRevenueAmount } from '../services/queryEngine'
import { canAccessTable, maskEmailValue, shouldMaskPii } from '../services/rbac'
import type { Deal } from '../types/crm'

const STAGES: Array<{ key: Deal['stage']; label: string }> = [
  { key: 'Qualified', label: 'Qualified' },
  { key: 'Proposal', label: 'Proposal' },
  { key: 'Negotiation', label: 'Negotiation' },
  { key: 'Won', label: 'Deal Closed' },
]

export function OverviewView() {
  const {
    company,
    db,
    user,
    roles,
    security,
    revenueRule,
    setActiveNav,
    backendHealth,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
    backendTables,
    backendConversations,
    loadBackendConversationMessages,
    deleteThread,
  } = useApp()
  const [selectedDealId, setSelectedDealId] = useState<number>(db.deals[0]?.id ?? 1)
  const [sortAsc, setSortAsc] = useState<boolean>(false)
  const [convPage, setConvPage] = useState<number>(1)
  const convPageSize = 8
  const totalConvPages = Math.max(1, Math.ceil(backendConversations.length / convPageSize))
  const safeConvPage = Math.min(convPage, totalConvPages)
  const paginatedConvs = backendConversations.slice(
    (safeConvPage - 1) * convPageSize,
    safeConvPage * convPageSize
  )

  if (!company.demoMode) {
    const activeDs = backendDataSources.find((d) => d.id === activeDataSourceId) ?? backendDataSources[0]
    const enabledTables = backendTables.filter((t) => t.is_enabled).length
    return (
      <div>
        <section className="hero-band">
          <div className="hero-metrics-grid">
            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Connected Sources</div>
              <div className="hero-stat-num">{backendDataSources.length}</div>
              <div className="hero-stat-sub">
                <span>{activeDs ? `Active: ${activeDs.name}` : 'None selected'}</span>
              </div>
            </div>

            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Enabled Tables / Tools</div>
              <div className="hero-stat-num">
                {enabledTables} <span style={{ fontSize: 14, color: 'var(--muted)' }}>/ {backendTables.length}</span>
              </div>
              <div className="hero-stat-sub">
                <span>Discovered on active source</span>
              </div>
            </div>

            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Saved Conversations</div>
              <div className="hero-stat-num">{backendConversations.length}</div>
              <div className="hero-stat-sub">
                <span>Persisted in PostgreSQL</span>
              </div>
            </div>

            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Backend &amp; LLM</div>
              <div className="hero-stat-num" style={{ fontSize: 20 }}>
                {backendHealth?.status === 'ok' ? 'Online' : 'Checking…'}
              </div>
              <div className="hero-stat-sub">
                <span>{backendHealth?.ollama?.configured_model || company.ollamaModel}</span>
              </div>
            </div>
          </div>
        </section>

        <div className="page-inner">
          <div className="grid-2">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">Connected Data Sources</h2>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setActiveNav('connect')}>
                  Manage Connectors
                </button>
              </div>
              {backendDataSources.length === 0 ? (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                  No data sources connected yet. Go to <strong>Connect CRM</strong> to connect Zoho MCP, Zoho People, Zoho CRM, or a Custom SQL Database.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {backendDataSources.map((ds) => {
                    const isActive = ds.id === activeDataSourceId
                    return (
                      <div
                        key={ds.id}
                        className="setting-row"
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: `1px solid ${isActive ? 'var(--accent)' : 'var(--line)'}`,
                        }}
                      >
                        <div>
                          <strong>{ds.name}</strong>{' '}
                          <span className="chip">{ds.database_type}</span>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                            #{ds.id} · {ds.connection_status}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${isActive ? 'btn-primary' : ''}`}
                          onClick={() => {
                            setActiveDataSourceId(ds.id)
                            setActiveNav('assistant')
                          }}
                        >
                          {isActive ? 'Chat →' : 'Use'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="card">
              <div className="card-head">
                <h2 className="card-title">Recent AI Conversations</h2>
                <button type="button" className="btn btn-sm" onClick={() => setActiveNav('assistant')}>
                  New Chat →
                </button>
              </div>
              {backendConversations.length === 0 ? (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                  No conversations yet. Ask your first question in <strong>AI Assistant</strong>.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {paginatedConvs.map((conv) => (
                    <div key={conv.id} className="setting-row">
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 13 }}>{conv.title || `Conversation #${conv.id}`}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          Source #{conv.data_source_id}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={async () => {
                            await loadBackendConversationMessages(conv.id)
                            setActiveNav('assistant')
                          }}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          title="Delete conversation"
                          onClick={() => deleteThread(`backend-conv-${conv.id}`)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {totalConvPages > 1 && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        paddingTop: 8,
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={safeConvPage <= 1}
                        onClick={() => setConvPage((p) => Math.max(1, p - 1))}
                      >
                        Prev
                      </button>
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                        Page {safeConvPage} of {totalConvPages} ({backendConversations.length} total)
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={safeConvPage >= totalConvPages}
                        onClick={() => setConvPage((p) => Math.min(totalConvPages, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    )
  }

  const canOrders = canAccessTable(user, 'orders', roles)
  const canEmployees = canAccessTable(user, 'employees', roles)
  const canDeals = canAccessTable(user, 'deals', roles)
  const canTasks = canAccessTable(user, 'tasks', roles)
  const piiMasked = shouldMaskPii(user, security, roles)

  const totalRevenue = db.orders.reduce(
    (sum, o) => sum + computeOrderRevenueAmount(o.amount, o.status, revenueRule),
    0
  )

  const openTasksCount = db.tasks.filter((t) => t.status === 'Open').length
  const totalDeals = db.deals.length || 1
  const progressedDeals = db.deals.filter((d) => d.stage === 'Negotiation' || d.stage === 'Won').length
  const successRate = Math.round((progressedDeals / totalDeals) * 100)

  const repChartItems = db.employees.map((emp) => {
    const achieved = db.orders
      .filter((o) => o.employee_id === emp.id)
      .reduce((sum, o) => sum + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
    return {
      label: emp.name.split(' ')[0],
      value: achieved,
      secondaryValue: emp.monthly_target,
    }
  })

  return (
    <div>
      {/* Warm Stone Hero Metrics Band */}
      <section className="hero-band">
        <div className="hero-metrics-grid">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>Sales Performance</div>
            {canOrders && canEmployees ? (
              <BarChart
                chart={{
                  type: 'comparison',
                  title: 'Sales vs Target',
                  valuePrefix: '$',
                  seriesLabels: ['Revenue', 'Target'],
                  items: repChartItems,
                }}
              />
            ) : (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Restricted for current role</div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RadialTickGauge percentage={canDeals ? successRate : 0} label="Pipeline progress" />
          </div>

          <motion.div
            className="hero-stat-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.08 }}
          >
            <div className="hero-stat-num">{canTasks ? openTasksCount : '—'}</div>
            <div className="hero-stat-sub">
              <span>Tasks in progress</span>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28, border: 0, background: 'transparent' }}
                onClick={() => setActiveNav('crm')}
                title="View CRM Data"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>

          <motion.div
            className="hero-stat-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.14 }}
          >
            <div className="hero-stat-num">
              {canOrders ? `$ ${totalRevenue.toLocaleString('en-US')}` : '—'}
            </div>
            <div className="hero-stat-sub">
              <span>Approved revenue</span>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28, border: 0, background: 'transparent' }}
                onClick={() => setActiveNav('crm')}
                title="View Orders"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4-Column Interactive Kanban Pipeline */}
      <section className="kanban-wrap">
        {!canDeals ? (
          <div className="card" style={{ color: 'var(--muted)' }}>
            Deals pipeline is restricted for your role.
          </div>
        ) : (
          <div className="kanban-grid">
            {STAGES.map((stage, colIdx) => {
              const stageDeals = db.deals
                .filter((d) => d.stage === stage.key)
                .sort((a, b) => (sortAsc ? a.value - b.value : b.value - a.value))

              return (
                <motion.div
                  key={stage.key}
                  className="kanban-col"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: colIdx * 0.05 }}
                >
                  <div className="kanban-col-head">
                    <span className="kanban-col-title">{stage.label}</span>
                    <button
                      type="button"
                      className="kanban-count"
                      onClick={() => setSortAsc((v) => !v)}
                      title="Toggle sort by value"
                    >
                      {stageDeals.length} ↑↓
                    </button>
                  </div>

                  {stageDeals.map((deal) => {
                    const isSelected = deal.id === selectedDealId
                    const customer = db.customers.find((c) => c.id === deal.customer_id)
                    const rep = db.employees.find((e) => e.id === deal.employee_id)
                    const emailDisplay = customer
                      ? piiMasked
                        ? maskEmailValue(customer.email)
                        : customer.email
                      : '—'

                    return (
                      <motion.div
                        key={deal.id}
                        layout
                        whileHover={{ y: -3 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className={`deal-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedDealId(deal.id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div className="deal-card-title">{deal.title}</div>
                          <MoreVertical size={14} style={{ opacity: 0.55, flexShrink: 0 }} />
                        </div>

                        <div className="deal-card-desc">
                          {customer?.company_name ?? 'Account'} · ${deal.value.toLocaleString('en-US')}
                        </div>

                        <AnimatePresence initial={false}>
                          {isSelected && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              style={{ display: 'grid', gap: 5, fontSize: 12, overflow: 'hidden', paddingTop: 4 }}
                            >
                              {customer && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: 0.88 }}>
                                  <MapPin size={12} />
                                  <span>{customer.city}</span>
                                </div>
                              )}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: 0.88 }}>
                                <Mail size={12} />
                                <span className="mono" style={{ fontSize: 11 }}>{emailDisplay}</span>
                              </div>
                              {rep && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                                  <div
                                    className="avatar"
                                    style={{ width: 22, height: 22, fontSize: 9.5, background: '#fff', color: '#18181b' }}
                                  >
                                    {rep.name
                                      .split(' ')
                                      .map((n) => n[0])
                                      .join('')}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: 10.5, opacity: 0.65 }}>Owner</div>
                                    <div style={{ fontSize: 12, fontWeight: 600 }}>{rep.name}</div>
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="deal-card-meta">
                          <span className="deal-date-pill">
                            <Calendar size={11} />
                            {deal.days_since_update === 0 ? 'Today' : `${deal.days_since_update}d ago`}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 600 }}>
                            <DollarSign size={11} />
                            {deal.value.toLocaleString('en-US')}
                          </span>
                        </div>
                      </motion.div>
                    )
                  })}
                </motion.div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
