import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Calendar, DollarSign, Mail, MapPin, MoreVertical } from 'lucide-react'
import { BarChart, RadialTickGauge } from '../components/Charts'
import { ConnectorLogo } from '../components/ConnectorLogo'
import { useApp } from '../context/AppContext'
import { computeOrderRevenueAmount } from '../services/queryEngine'
import { canAccessTable, maskEmailValue, shouldMaskPii } from '../services/rbac'
import type { CrmIntegrationProvider, Deal } from '../types/crm'

function mapDbTypeToProvider(dbType?: string): CrmIntegrationProvider {
  const t = (dbType || '').toLowerCase()
  if (t.includes('salesforce')) return 'salesforce'
  if (t.includes('hubspot')) return 'hubspot'
  if (t.includes('zoho_mcp')) return 'zoho_mcp'
  if (t.includes('zoho')) return 'zoho_crm'
  if (t.includes('pipedrive')) return 'pipedrive'
  return 'database'
}

function getQuickPromptsForSource(dbType?: string): string[] {
  const t = (dbType || '').toLowerCase()
  if (t.includes('salesforce')) {
    return [
      'Show open opportunities grouped by stage',
      'List top 10 accounts by annual revenue',
      'Which leads were created most recently?',
    ]
  }
  if (t.includes('hubspot')) {
    return [
      'Summarize open deals in the pipeline',
      'List recent contacts and associated companies',
      'Show deals expected to close this month',
    ]
  }
  if (t.includes('zoho')) {
    return [
      'Show open deals by stage',
      'List recent leads and their status',
      'Summarize contacts added recently',
    ]
  }
  if (t.includes('pipedrive')) {
    return [
      'Show open deals in the pipeline',
      'List top organizations by deal value',
      'Which activities are due soon?',
    ]
  }
  return [
    'Summarize key metrics from the connected source',
    'List the top 10 records by value',
    'Show recent activity across main tables',
  ]
}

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
    backendGlossary,
    backendConversations,
    loadBackendConversationMessages,
    loadBackendTableDetail,
    sendQuestion,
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
            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Connected Sources</div>
              <div className="hero-stat-num">{backendDataSources.length}</div>
              <div className="hero-stat-sub">
                <span>{activeDs ? `Active: ${activeDs.name}` : 'None selected'}</span>
              </div>
            </div>

            <div className="hero-stat-card">
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>Discovered Tools / Tables</div>
              <div className="hero-stat-num">{backendTables.length}</div>
              <div className="hero-stat-sub">
                <span>{enabledTables} active on current source</span>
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
            </section>
          </div>

          {activeDs ? (
            <div className="grid-2" style={{ marginTop: 18 }}>
              <section className="card">
                <div className="card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <ConnectorLogo provider={mapDbTypeToProvider(activeDs.database_type)} size={30} />
                    <div style={{ minWidth: 0 }}>
                      <h2 className="card-title" style={{ margin: 0 }}>
                        {activeDs.name}
                      </h2>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {activeDs.database_type.toUpperCase()} · {backendTables.length} discovered
                      </div>
                    </div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => setActiveNav('schema')}>
                    View Schema →
                  </button>
                </div>

                {backendTables.length === 0 ? (
                  <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                    No tools or tables discovered on this source yet.{' '}
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={() => setActiveNav('connect')}
                    >
                      Manage Connection
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {backendTables.slice(0, 8).map((t) => {
                      const desc = t.business_description || t.technical_description || 'Ready for AI queries'
                      return (
                        <div key={t.id} className="setting-row">
                          <div style={{ minWidth: 0, flex: 1, paddingRight: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: 13 }}>{t.table_name}</strong>
                              <span className="pill" style={{ fontSize: 10.5 }}>
                                {t.table_type === 'mcp_tool' ? 'MCP Tool' : t.table_type}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--muted)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                marginTop: 2,
                              }}
                            >
                              {desc}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ flexShrink: 0 }}
                            onClick={async () => {
                              await loadBackendTableDetail(t.id)
                              setActiveNav('schema')
                            }}
                          >
                            Inspect
                          </button>
                        </div>
                      )
                    })}
                    {backendTables.length > 8 && (
                      <div style={{ fontSize: 12, color: 'var(--muted)', paddingTop: 4 }}>
                        + {backendTables.length - 8} more available in <strong>Schema Explorer</strong>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="card">
                <div className="card-head">
                  <h2 className="card-title">Quick Ask &amp; Business Context</h2>
                  <button type="button" className="btn btn-sm" onClick={() => setActiveNav('assistant')}>
                    Ask AI →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {getQuickPromptsForSource(activeDs.database_type).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="setting-row"
                      style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
                      onClick={() => {
                        setActiveNav('assistant')
                        void sendQuestion(prompt)
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{prompt}</span>
                      <ArrowRight size={14} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <strong style={{ fontSize: 12.5 }}>Business Glossary</strong>
                    <span className="pill" style={{ fontSize: 11 }}>
                      {backendGlossary.length} {backendGlossary.length === 1 ? 'term' : 'terms'}
                    </span>
                  </div>
                  {backendGlossary.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      Add domain terms in <strong>Schema Explorer</strong> to help the AI interpret your CRM fields.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {backendGlossary.slice(0, 4).map((g) => (
                        <div key={g.id} style={{ fontSize: 12.5, display: 'flex', gap: 8 }}>
                          <strong style={{ flexShrink: 0 }}>{g.term}:</strong>
                          <span
                            style={{
                              color: 'var(--muted)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {g.description}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            <section className="card" style={{ marginTop: 18 }}>
              <div className="card-head">
                <h2 className="card-title">Connect a CRM or MCP Source</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveNav('connect')}>
                  Open Integrations →
                </button>
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
                Connect an MCP integration or SQL database to populate live tools, schema metadata, and AI insights here.
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {(
                  [
                    { provider: 'zoho_mcp', label: 'Zoho MCP' },
                    { provider: 'salesforce', label: 'Salesforce' },
                    { provider: 'hubspot', label: 'HubSpot' },
                    { provider: 'pipedrive', label: 'Pipedrive' },
                    { provider: 'database', label: 'Custom SQL' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.provider}
                    type="button"
                    className="setting-row"
                    style={{ gap: 10, cursor: 'pointer', padding: '10px 14px' }}
                    onClick={() => setActiveNav('connect')}
                  >
                    <ConnectorLogo provider={item.provider} size={24} />
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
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
