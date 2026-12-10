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
  const [visibleConvsCount, setVisibleConvsCount] = useState<number>(10)
  const visibleConvs = backendConversations.slice(0, visibleConvsCount)
  const handleConvScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (
      visibleConvsCount < backendConversations.length &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 24
    ) {
      setVisibleConvsCount((c) => Math.min(backendConversations.length, c + 10))
    }
  }

  if (!company.demoMode) {
    const activeDs = backendDataSources.find((d) => d.id === activeDataSourceId) ?? backendDataSources[0]
    const enabledTables = backendTables.filter((t) => t.is_enabled).length
    return (
      <div>
        <section className="hero-band">
          <div className="hero-metrics-grid">
            {[
              {
                label: 'Connected Sources',
                value: backendDataSources.length,
                sub: activeDs ? `Active: ${activeDs.name}` : 'None selected',
              },
              {
                label: 'Enabled Tables / Tools',
                value: (
                  <>
                    {enabledTables} <span style={{ fontSize: 14, color: 'var(--muted)' }}>/ {backendTables.length}</span>
                  </>
                ),
                sub: 'Discovered on active source',
              },
              {
                label: 'Saved Conversations',
                value: backendConversations.length,
                sub: 'Persisted in PostgreSQL',
              },
              {
                label: 'Backend & LLM',
                value: <span style={{ fontSize: 20 }}>{backendHealth?.status === 'ok' ? 'Online' : 'Checking…'}</span>,
                sub: backendHealth?.ollama?.configured_model || company.ollamaModel,
              },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                className="hero-stat-card"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3, transition: { duration: 0.18 } }}
              >
                <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>{stat.label}</div>
                <div className="hero-stat-num">{stat.value}</div>
                <div className="hero-stat-sub">
                  <span>{stat.sub}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <div className="page-inner">
          <div className="grid-2">
            <motion.section
              className="card"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.12 }}
            >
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
            </motion.section>

            <motion.section
              className="card"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.18 }}
            >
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
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}
                  onScroll={handleConvScroll}
                >
                  {visibleConvs.map((conv) => (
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
                </div>
              )}
            </motion.section>
          </div>

          <motion.section
            className="card"
            style={{ marginTop: 16 }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.24 }}
          >
            <div className="card-head">
              <h2 className="card-title">
                Active Source Details {activeDs ? `· ${activeDs.name}` : ''}
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => setActiveNav('crm')}>
                  Open CRM Explorer
                </button>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setActiveNav('assistant')}>
                  Ask AI Assistant →
                </button>
              </div>
            </div>
            {backendTables.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                No discovered tables or tools yet for this source. Go to <strong>Schema Explorer</strong> or{' '}
                <strong>Connect CRM</strong> to discover schema/tools.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {backendTables.slice(0, 24).map((tbl) => (
                  <span
                    key={tbl.id}
                    className="chip"
                    style={{
                      fontSize: 12,
                      opacity: tbl.is_enabled ? 1 : 0.55,
                      borderColor: tbl.is_enabled ? 'var(--accent)' : undefined,
                    }}
                  >
                    {tbl.table_name} ({tbl.table_type})
                  </span>
                ))}
              </div>
            )}
          </motion.section>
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
