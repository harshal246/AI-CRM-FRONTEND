import { useState } from 'react'
import {
  Briefcase,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  ShoppingBag,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'
import { BarChart, DonutChart } from '../components/Charts'
import { useApp } from '../context/AppContext'
import { computeOrderRevenueAmount } from '../services/queryEngine'
import { canAccessTable } from '../services/rbac'

const STAGE_COLORS: Record<string, string> = {
  Qualified: '#6c5ce7',
  Proposal: '#10b981',
  Negotiation: '#f97316',
  Won: '#ef4444',
}

export function OverviewView() {
  const { db, user, roles, revenueRule, setActiveNav } = useApp()
  const [range, setRange] = useState<'1M' | '3M' | 'All'>('All')

  const canOrders = canAccessTable(user, 'orders', roles)
  const canEmployees = canAccessTable(user, 'employees', roles)
  const canDeals = canAccessTable(user, 'deals', roles)
  const canLeads = canAccessTable(user, 'leads', roles)
  const canCustomers = canAccessTable(user, 'customers', roles)

  const filteredOrders = db.orders.filter((o) => {
    if (range === 'All') return true
    const cutoff = new Date()
    cutoff.setMonth(cutoff.getMonth() - (range === '1M' ? 1 : 3))
    return o.order_date >= cutoff.toISOString().slice(0, 10)
  })

  const totalRevenue = filteredOrders.reduce(
    (sum, o) => sum + computeOrderRevenueAmount(o.amount, o.status, revenueRule),
    0
  )

  const openDeals = db.deals.filter((d) => d.stage !== 'Won')
  const openDealsValue = openDeals.reduce((sum, d) => sum + d.value, 0)
  const activeLeads = db.leads.filter((l) => l.status !== 'Lost')

  const nowPrefix = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  const repChartItems = db.employees.map((emp) => {
    const achieved = filteredOrders
      .filter((o) => o.employee_id === emp.id)
      .reduce((sum, o) => sum + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
    return {
      label: emp.name.split(' ')[0],
      value: achieved,
      secondaryValue: emp.monthly_target,
    }
  })

  const stageSlices = Object.entries(STAGE_COLORS).map(([stage, color]) => ({
    label: stage,
    value: db.deals.filter((d) => d.stage === stage).length,
    color,
  }))

  const completedCount = db.orders.filter((o) => o.status === 'Completed').length
  const pendingCount = db.orders.filter((o) => o.status === 'Pending').length
  const wonCount = db.deals.filter((d) => d.stage === 'Won').length
  const staleDealsCount = db.deals.filter((d) => d.days_since_update > 10 && d.stage !== 'Won').length
  const openTasksCount = db.tasks.filter((t) => t.status === 'Open').length
  const thisMonthRev = db.orders
    .filter((o) => o.order_date.startsWith(nowPrefix))
    .reduce((sum, o) => sum + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)

  const recentOrders = db.orders.slice(0, 6)

  const statusPillClass = (status: string) => {
    if (status === 'Completed') return 'ok'
    if (status === 'Pending') return 'warn'
    if (status === 'Cancelled' || status === 'Refunded') return 'err'
    return ''
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 4 KPI Cards */}
      <div className="grid-4">
        <div className="card kpi-card">
          <div className="kpi-icon orange">
            <Users size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">Total Customers</div>
            <div className="kpi-val-row">
              <span className="kpi-val">{canCustomers ? db.customers.length : '—'}</span>
              <span className="kpi-delta up">Active</span>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon indigo">
            <DollarSign size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">Revenue</div>
            <div className="kpi-val-row">
              <span className="kpi-val">{canOrders ? `$${totalRevenue.toLocaleString('en-US')}` : '—'}</span>
              <span className="kpi-delta up">{range}</span>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon coral">
            <Briefcase size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">Open Deals</div>
            <div className="kpi-val-row">
              <span className="kpi-val">{canDeals ? openDeals.length : '—'}</span>
              <span className="kpi-delta up">{canDeals ? `$${Math.round(openDealsValue / 1000)}k` : ''}</span>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon emerald">
            <TrendingUp size={20} />
          </div>
          <div className="kpi-meta">
            <div className="kpi-label">Active Leads</div>
            <div className="kpi-val-row">
              <span className="kpi-val">{canLeads ? activeLeads.length : '—'}</span>
              <span className="kpi-delta up">{canLeads ? `${db.leads.filter((l) => l.status === 'Hot').length} Hot` : ''}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Bar Chart + 2x3 Snapshot Tiles */}
      <div className="grid-dash-mid">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Sales Performance</h2>
            <div className="pill-group">
              {(['1M', '3M', 'All'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`pill-btn ${range === r ? 'active' : ''}`}
                  onClick={() => setRange(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {canOrders && canEmployees ? (
            <BarChart
              chart={{
                type: 'comparison',
                title: 'Achieved vs Target',
                valuePrefix: '$',
                seriesLabels: ['Revenue', 'Monthly Target'],
                items: repChartItems,
              }}
            />
          ) : (
            <p style={{ color: 'var(--muted)', margin: 0 }}>Restricted for current role.</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">CRM Snapshot</h2>
          </div>
          <div className="mini-tiles">
            <div className="mini-tile">
              <div className="mini-tile-icon"><DollarSign size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">This Month</div>
                <div className="mini-tile-val">{canOrders ? `$${thisMonthRev.toLocaleString('en-US')}` : '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><CheckCircle2 size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">Completed</div>
                <div className="mini-tile-val">{canOrders ? `${completedCount} orders` : '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><ShoppingBag size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">Pending</div>
                <div className="mini-tile-val">{canOrders ? `${pendingCount} orders` : '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><Target size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">Won Deals</div>
                <div className="mini-tile-val">{canDeals ? wonCount : '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><Clock size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">Stale Deals</div>
                <div className="mini-tile-val">{canDeals ? staleDealsCount : '—'}</div>
              </div>
            </div>
            <div className="mini-tile">
              <div className="mini-tile-icon"><FileText size={15} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="mini-tile-label">Open Tasks</div>
                <div className="mini-tile-val">{openTasksCount}</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Deals Donut + Recent Orders */}
      <div className="grid-dash-bot">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Deals Status</h2>
          </div>
          {canDeals ? (
            <DonutChart
              slices={stageSlices}
              centerValue={db.deals.length}
              centerLabel="Deals"
            />
          ) : (
            <p style={{ color: 'var(--muted)', margin: 0 }}>Restricted for current role.</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Recent Orders</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveNav('crm')}
            >
              See All
            </button>
          </div>
          {canOrders ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => {
                    const cust = db.customers.find((c) => c.id === o.customer_id)?.name ?? `#${o.customer_id}`
                    return (
                      <tr key={o.id}>
                        <td className="mono">#{o.id}</td>
                        <td>{cust}</td>
                        <td>{o.product_name}</td>
                        <td>${o.amount.toLocaleString('en-US')}</td>
                        <td>
                          <span className={`chip ${statusPillClass(o.status)}`}>{o.status}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: 'var(--muted)', margin: 0 }}>Orders restricted for your role.</p>
          )}
        </section>
      </div>
    </div>
  )
}
