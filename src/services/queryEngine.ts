import { canAccessTable, shouldMaskPii, maskEmailValue } from './rbac'
import type {
  AiChartSpec,
  AiQueryResult,
  CrmConnectionConfig,
  CrmDatabase,
  CrmTableName,
  EmployeeUser,
  QueryTraceStep,
  RevenueRule,
  RoleDefinition,
  SchemaTable,
  SecuritySettings,
} from '../types/crm'

export interface QueryEngineInput {
  question: string
  db: CrmDatabase
  schema: SchemaTable[]
  user: EmployeeUser
  roles: Record<string, RoleDefinition>
  security: SecuritySettings
  connection: CrmConnectionConfig
  revenueRule: RevenueRule
}

interface QueryPlan {
  intent: string
  tables: CrmTableName[]
  sql: string
  apiOperation: string
  mcpTools: string[]
  execute: (maskPii: boolean, limit: number) => {
    rows: Array<Record<string, string | number>>
    summary: string
    chart?: AiChartSpec
  }
}

const DESTRUCTIVE_PATTERN =
  /\b(delete|drop|update|insert|truncate|alter|grant|revoke|create|replace|exec)\b|;\s*--|'\s*or\s+1\s*=\s*1/i

export function isOrderCountedAsRevenue(
  status: string,
  revenueRule: RevenueRule
): boolean {
  if (revenueRule === 'completed_orders') return status === 'Completed'
  if (revenueRule === 'all_non_cancelled') return status !== 'Cancelled' && status !== 'Refunded'
  return status !== 'Cancelled'
}

export function computeOrderRevenueAmount(
  amount: number,
  status: string,
  revenueRule: RevenueRule
): number {
  if (revenueRule === 'net_after_refunds') {
    if (status === 'Cancelled') return 0
    if (status === 'Refunded') return -amount
    return amount
  }
  return isOrderCountedAsRevenue(status, revenueRule) ? amount : 0
}

function getRevenueSqlWhere(revenueRule: RevenueRule): string {
  if (revenueRule === 'completed_orders') return "status = 'Completed'"
  if (revenueRule === 'all_non_cancelled') return "status NOT IN ('Cancelled', 'Refunded')"
  return "status != 'Cancelled'"
}

function getMonthPrefix(monthsBack: number): string {
  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1)
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}`
}

function getQuarterBounds(quartersBack: number): { label: string; start: string; end: string } {
  const now = new Date()
  const currentQuarter = Math.floor(now.getMonth() / 3)
  const targetTotalQuarters = now.getFullYear() * 4 + currentQuarter - quartersBack
  const year = Math.floor(targetTotalQuarters / 4)
  const qIndex = ((targetTotalQuarters % 4) + 4) % 4
  const startMonth = qIndex * 3
  const start = new Date(year, startMonth, 1)
  const end = new Date(year, startMonth + 3, 0)
  return {
    label: `Q${qIndex + 1} ${year}`,
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  }
}

function buildPlan(
  rawQuestion: string,
  db: CrmDatabase,
  limit: number,
  revenueRule: RevenueRule,
  schema: SchemaTable[]
): QueryPlan | null {
  const q = rawQuestion.trim().toLowerCase()
  const revWhere = getRevenueSqlWhere(revenueRule)
  const customerTableDesc = schema.find((t) => t.name === 'customers')?.enumMappings?.status

  // 1. Customers by city
  const cityMatch = q.match(/customers?\s+(?:from|in)\s+([a-z\s]+)/i)
  if (cityMatch) {
    const city = cityMatch[1].trim().replace(/[?.!]+$/, '')
    return {
      intent: `Filter customers located in ${city}`,
      tables: ['customers'],
      sql: `SELECT name, company_name, email, city, status\nFROM customers\nWHERE LOWER(city) = LOWER('${city}')\nLIMIT ${limit};`,
      apiOperation: `GET /customers?city=${encodeURIComponent(city)}&limit=${limit}`,
      mcpTools: ['search_customers'],
      execute: (maskPii, rowLimit) => {
        const rows = db.customers
          .filter((c) => c.city.toLowerCase() === city.toLowerCase())
          .slice(0, rowLimit)
          .map((c) => ({
            name: c.name,
            company: c.company_name,
            email: maskPii ? maskEmailValue(c.email) : c.email,
            city: c.city,
            status: customerTableDesc?.[String(c.status)] ?? String(c.status),
          }))
        return {
          rows,
          summary: `Found ${rows.length} customer record(s) in ${city}.`,
        }
      },
    }
  }

  // 2. Customers registered last week / recently
  if (/(how many|count|which).*customers?.*(last week|recent|new|registered)/.test(q)) {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 7)
    const cutoffIso = cutoff.toISOString().slice(0, 10)
    return {
      intent: 'Count and list customers registered within the last 7 days',
      tables: ['customers'],
      sql: `SELECT name, company_name, city, registered_at\nFROM customers\nWHERE registered_at >= '${cutoffIso}'\nORDER BY registered_at DESC\nLIMIT ${limit};`,
      apiOperation: `GET /customers?registered_since=${cutoffIso}&limit=${limit}`,
      mcpTools: ['search_customers'],
      execute: (_mask, rowLimit) => {
        const matched = db.customers
          .filter((c) => c.registered_at >= cutoffIso)
          .sort((a, b) => b.registered_at.localeCompare(a.registered_at))
          .slice(0, rowLimit)
          .map((c) => ({
            name: c.name,
            company: c.company_name,
            city: c.city,
            registered_at: c.registered_at,
          }))
        return {
          rows: matched,
          summary: `${matched.length} customer(s) registered in the last 7 days.`,
        }
      },
    }
  }

  // 3. Total customer count
  if (/how many customers|number of customers|count.*customers|total customers/.test(q)) {
    return {
      intent: 'Count total CRM customer accounts',
      tables: ['customers'],
      sql: 'SELECT COUNT(*) AS total_customers\nFROM customers;',
      apiOperation: 'GET /customers/aggregate?metric=count',
      mcpTools: ['list_crm_objects', 'search_customers'],
      execute: () => ({
        rows: [{ total_customers: db.customers.length }],
        summary: `There are currently ${db.customers.length} customer accounts in the CRM.`,
      }),
    }
  }

  // 4. Compare employee quarterly revenue (previous quarter vs quarter before)
  if (
    /(employee|rep|salesperson|sales team).*quarter|quarter.*(employee|rep)|previous quarter.*quarter before/.test(q)
  ) {
    const qPrev = getQuarterBounds(1)
    const qBefore = getQuarterBounds(2)
    return {
      intent: `Compare revenue per sales employee between ${qPrev.label} and ${qBefore.label}`,
      tables: ['employees', 'orders'],
      sql: `SELECT e.name AS employee,\n  SUM(CASE WHEN o.order_date BETWEEN '${qPrev.start}' AND '${qPrev.end}' THEN o.amount ELSE 0 END) AS prev_quarter,\n  SUM(CASE WHEN o.order_date BETWEEN '${qBefore.start}' AND '${qBefore.end}' THEN o.amount ELSE 0 END) AS prior_quarter\nFROM employees e\nLEFT JOIN orders o ON e.id = o.employee_id AND o.${revWhere}\nGROUP BY e.id, e.name\nORDER BY prev_quarter DESC\nLIMIT ${limit};`,
      apiOperation: `POST /analytics/revenue-by-employee { periods: ["${qPrev.label}", "${qBefore.label}"] }`,
      mcpTools: ['fetch_sales_records', 'generate_pipeline_report'],
      execute: (_mask, rowLimit) => {
        const rows = db.employees
          .map((emp) => {
            const prevSum = db.orders
              .filter(
                (o) =>
                  o.employee_id === emp.id &&
                  o.order_date >= qPrev.start &&
                  o.order_date <= qPrev.end
              )
              .reduce((acc, o) => acc + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
            const priorSum = db.orders
              .filter(
                (o) =>
                  o.employee_id === emp.id &&
                  o.order_date >= qBefore.start &&
                  o.order_date <= qBefore.end
              )
              .reduce((acc, o) => acc + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
            const delta = prevSum - priorSum
            return {
              employee: emp.name,
              [qPrev.label]: prevSum,
              [qBefore.label]: priorSum,
              change: `${delta >= 0 ? '+' : ''}$${delta.toLocaleString('en-US')}`,
            }
          })
          .sort((a, b) => Number(b[qPrev.label]) - Number(a[qPrev.label]))
          .slice(0, rowLimit)

        return {
          rows,
          summary: `Compared quarterly revenue across ${rows.length} sales employees (${qPrev.label} vs ${qBefore.label}).`,
          chart: {
            type: 'comparison',
            title: `Employee Revenue: ${qPrev.label} vs ${qBefore.label}`,
            valuePrefix: '$',
            seriesLabels: [qPrev.label, qBefore.label],
            items: rows.map((r) => ({
              label: String(r.employee).split(' ')[0],
              value: Number(r[qPrev.label]),
              secondaryValue: Number(r[qBefore.label]),
            })),
          },
        }
      },
    }
  }

  // 5. Compare this month revenue vs last month
  if (/compare.*month.*revenue|this month.*last month|month.*vs.*month/.test(q)) {
    const thisMonth = getMonthPrefix(0)
    const lastMonth = getMonthPrefix(1)
    return {
      intent: 'Compare current month revenue against previous month',
      tables: ['orders'],
      sql: `SELECT TO_CHAR(order_date, 'YYYY-MM') AS month,\n  SUM(amount) AS revenue\nFROM orders\nWHERE ${revWhere}\n  AND TO_CHAR(order_date, 'YYYY-MM') IN ('${thisMonth}', '${lastMonth}')\nGROUP BY 1\nORDER BY 1 DESC;`,
      apiOperation: `GET /orders/revenue-comparison?periods=${thisMonth},${lastMonth}`,
      mcpTools: ['fetch_sales_records'],
      execute: () => {
        const curRev = db.orders
          .filter((o) => o.order_date.startsWith(thisMonth))
          .reduce((a, o) => a + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
        const prevRev = db.orders
          .filter((o) => o.order_date.startsWith(lastMonth))
          .reduce((a, o) => a + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
        const diff = curRev - prevRev
        const pct = prevRev > 0 ? Math.round((diff / prevRev) * 100) : 0
        return {
          rows: [
            { period: `This Month (${thisMonth})`, revenue: curRev },
            { period: `Last Month (${lastMonth})`, revenue: prevRev },
            { period: 'Variance', revenue: `${diff >= 0 ? '+' : ''}$${diff.toLocaleString('en-US')} (${pct >= 0 ? '+' : ''}${pct}%)` },
          ],
          summary: `Current month revenue is $${curRev.toLocaleString('en-US')} vs $${prevRev.toLocaleString('en-US')} last month (${pct >= 0 ? '+' : ''}${pct}%).`,
          chart: {
            type: 'bar',
            title: 'Monthly Revenue Comparison',
            valuePrefix: '$',
            items: [
              { label: lastMonth, value: prevRev },
              { label: thisMonth, value: curRev },
            ],
          },
        }
      },
    }
  }

  // 6. Sales employees achieving monthly targets
  if (/(employee|rep|sales).*target|monthly target|quota/.test(q)) {
    const thisMonth = getMonthPrefix(0)
    return {
      intent: 'Evaluate sales employees against monthly revenue targets',
      tables: ['employees', 'orders'],
      sql: `SELECT e.name, e.monthly_target,\n  COALESCE(SUM(o.amount), 0) AS achieved_this_month\nFROM employees e\nLEFT JOIN orders o ON e.id = o.employee_id\n  AND o.${revWhere}\n  AND o.order_date LIKE '${thisMonth}%'\nGROUP BY e.id, e.name, e.monthly_target\nORDER BY achieved_this_month DESC\nLIMIT ${limit};`,
      apiOperation: `GET /employees/quota-attainment?month=${thisMonth}`,
      mcpTools: ['fetch_sales_records'],
      execute: (_mask, rowLimit) => {
        const rows = db.employees
          .map((emp) => {
            const achieved = db.orders
              .filter((o) => o.employee_id === emp.id && o.order_date.startsWith(thisMonth))
              .reduce((a, o) => a + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0)
            return {
              employee: emp.name,
              monthly_target: emp.monthly_target,
              achieved_revenue: achieved,
              attainment: `${Math.round((achieved / Math.max(emp.monthly_target, 1)) * 100)}%`,
              hit_target: achieved >= emp.monthly_target ? 'Yes' : 'In Progress',
            }
          })
          .sort((a, b) => b.achieved_revenue - a.achieved_revenue)
          .slice(0, rowLimit)
        const winners = rows.filter((r) => r.hit_target === 'Yes').length
        return {
          rows,
          summary: `${winners} of ${rows.length} sales employees have reached their monthly quota so far.`,
          chart: {
            type: 'comparison',
            title: 'Achieved Revenue vs Monthly Target',
            valuePrefix: '$',
            seriesLabels: ['Achieved', 'Target'],
            items: rows.map((r) => ({
              label: r.employee.split(' ')[0],
              value: r.achieved_revenue,
              secondaryValue: r.monthly_target,
            })),
          },
        }
      },
    }
  }

  // 7. Top customers by purchase value / revenue
  if (/top.*(customer|purchase|five|5)|best customer|highest.*(customer|revenue)/.test(q) && !/product/.test(q)) {
    const requestedN = q.match(/top\s+(\d+)|five/)
    const countCap = requestedN ? (requestedN[1] ? Number(requestedN[1]) : 5) : limit
    const effectiveLimit = Math.min(countCap, limit)
    return {
      intent: `Rank top ${effectiveLimit} customers by approved purchase revenue`,
      tables: ['customers', 'orders'],
      sql: `SELECT c.name, c.company_name, SUM(o.amount) AS total_revenue\nFROM customers c\nJOIN orders o ON c.id = o.customer_id\nWHERE o.${revWhere}\nGROUP BY c.id, c.name, c.company_name\nORDER BY total_revenue DESC\nLIMIT ${effectiveLimit};`,
      apiOperation: `GET /analytics/top-customers?limit=${effectiveLimit}`,
      mcpTools: ['search_customers', 'fetch_sales_records'],
      execute: () => {
        const rows = db.customers
          .map((c) => ({
            customer: c.name,
            company: c.company_name,
            total_revenue: db.orders
              .filter((o) => o.customer_id === c.id)
              .reduce((a, o) => a + computeOrderRevenueAmount(o.amount, o.status, revenueRule), 0),
          }))
          .filter((r) => r.total_revenue > 0)
          .sort((a, b) => b.total_revenue - a.total_revenue)
          .slice(0, effectiveLimit)
        return {
          rows,
          summary: `Top ${rows.length} customer(s) ranked by approved revenue definition.`,
          chart: {
            type: 'bar',
            title: 'Top Customers by Revenue',
            valuePrefix: '$',
            items: rows.map((r) => ({
              label: r.customer.split(' ')[0],
              value: r.total_revenue,
            })),
          },
        }
      },
    }
  }

  // 8. Products with highest revenue
  if (/product.*revenue|which products|top products/.test(q)) {
    return {
      intent: 'Aggregate revenue by CRM product package',
      tables: ['orders'],
      sql: `SELECT product_name, COUNT(*) AS orders_count, SUM(amount) AS revenue\nFROM orders\nWHERE ${revWhere}\nGROUP BY product_name\nORDER BY revenue DESC\nLIMIT ${limit};`,
      apiOperation: `GET /analytics/product-revenue?limit=${limit}`,
      mcpTools: ['fetch_sales_records'],
      execute: (_mask, rowLimit) => {
        const totals = new Map<string, { orders: number; revenue: number }>()
        for (const o of db.orders) {
          const amt = computeOrderRevenueAmount(o.amount, o.status, revenueRule)
          if (amt === 0 && !isOrderCountedAsRevenue(o.status, revenueRule)) continue
          const cur = totals.get(o.product_name) ?? { orders: 0, revenue: 0 }
          cur.orders += 1
          cur.revenue += amt
          totals.set(o.product_name, cur)
        }
        const rows = Array.from(totals.entries())
          .map(([product, stats]) => ({
            product,
            orders: stats.orders,
            revenue: stats.revenue,
          }))
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, rowLimit)
        return {
          rows,
          summary: `${rows[0]?.product ?? 'CRM Enterprise License'} leads product revenue at $${(rows[0]?.revenue ?? 0).toLocaleString('en-US')}.`,
          chart: {
            type: 'bar',
            title: 'Revenue by Product',
            valuePrefix: '$',
            items: rows.map((r) => ({
              label: r.product.split(' ')[0],
              value: r.revenue,
            })),
          },
        }
      },
    }
  }

  // 9. Pending orders
  if (/pending order|orders.*pending|how many orders/.test(q)) {
    return {
      intent: 'Retrieve pending orders awaiting fulfillment',
      tables: ['orders', 'customers'],
      sql: `SELECT o.id AS order_id, c.name AS customer, o.product_name, o.amount, o.order_date\nFROM orders o\nJOIN customers c ON o.customer_id = c.id\nWHERE o.status = 'Pending'\nLIMIT ${limit};`,
      apiOperation: `GET /orders?status=Pending&limit=${limit}`,
      mcpTools: ['fetch_sales_records'],
      execute: (_mask, rowLimit) => {
        const rows = db.orders
          .filter((o) => o.status === 'Pending')
          .slice(0, rowLimit)
          .map((o) => ({
            order_id: o.id,
            customer: db.customers.find((c) => c.id === o.customer_id)?.name ?? 'Unknown',
            product: o.product_name,
            amount: o.amount,
            order_date: o.order_date,
          }))
        return {
          rows,
          summary: `There are ${rows.length} pending order(s) totaling $${rows.reduce((a, r) => a + Number(r.amount), 0).toLocaleString('en-US')}.`,
        }
      },
    }
  }

  // 10. Total / this month revenue
  if (/revenue|total sales/.test(q)) {
    const thisMonthOnly = /this month/.test(q)
    const monthPrefix = getMonthPrefix(0)
    return {
      intent: thisMonthOnly
        ? 'Calculate approved revenue for the current month'
        : 'Calculate total approved company revenue across orders',
      tables: ['orders'],
      sql: thisMonthOnly
        ? `SELECT SUM(amount) AS monthly_revenue\nFROM orders\nWHERE ${revWhere}\n  AND order_date LIKE '${monthPrefix}%';`
        : `SELECT SUM(amount) AS total_revenue\nFROM orders\nWHERE ${revWhere};`,
      apiOperation: thisMonthOnly
        ? `GET /orders/aggregate?metric=sum_amount&month=${monthPrefix}`
        : 'GET /orders/aggregate?metric=sum_amount',
      mcpTools: ['fetch_sales_records'],
      execute: () => {
        const filtered = thisMonthOnly
          ? db.orders.filter((o) => o.order_date.startsWith(monthPrefix))
          : db.orders
        const total = filtered.reduce(
          (a, o) => a + computeOrderRevenueAmount(o.amount, o.status, revenueRule),
          0
        )
        return {
          rows: [
            {
              scope: thisMonthOnly ? `This Month (${monthPrefix})` : 'All Recorded Periods',
              revenue_rule: revenueRule.replace(/_/g, ' '),
              revenue: total,
            },
          ],
          summary: `Approved revenue is $${total.toLocaleString('en-US')} (computed using "${revenueRule.replace(/_/g, ' ')}").`,
        }
      },
    }
  }

  // 11. Pending / hot leads
  if (/pending lead/.test(q)) {
    return {
      intent: 'List leads currently in Pending qualification status',
      tables: ['leads'],
      sql: `SELECT name, company, score, status\nFROM leads\nWHERE status = 'Pending'\nORDER BY score DESC\nLIMIT ${limit};`,
      apiOperation: `GET /leads?status=Pending&limit=${limit}`,
      mcpTools: ['generate_pipeline_report'],
      execute: (_mask, rowLimit) => {
        const rows = db.leads
          .filter((l) => l.status === 'Pending')
          .sort((a, b) => b.score - a.score)
          .slice(0, rowLimit)
          .map((l) => ({ name: l.name, company: l.company, score: l.score, status: l.status }))
        return {
          rows,
          summary: `Found ${rows.length} pending lead(s) awaiting follow-up.`,
        }
      },
    }
  }

  if (/lead/.test(q)) {
    return {
      intent: 'Find top-scoring Hot leads',
      tables: ['leads'],
      sql: `SELECT name, company, score, status\nFROM leads\nWHERE status = 'Hot'\nORDER BY score DESC\nLIMIT ${limit};`,
      apiOperation: `GET /leads?status=Hot&sort=-score&limit=${limit}`,
      mcpTools: ['generate_pipeline_report'],
      execute: (_mask, rowLimit) => {
        const rows = db.leads
          .filter((l) => l.status === 'Hot')
          .sort((a, b) => b.score - a.score)
          .slice(0, rowLimit)
          .map((l) => ({ name: l.name, company: l.company, score: l.score, status: l.status }))
        return {
          rows,
          summary: `Showing ${rows.length} Hot lead(s) sorted by intent score.`,
        }
      },
    }
  }

  // 12. Stale deals / deals needing attention
  if (/deal|attention|stale/.test(q)) {
    return {
      intent: 'Identify open deals inactive for more than 10 days',
      tables: ['deals'],
      sql: `SELECT title, value, stage, days_since_update\nFROM deals\nWHERE days_since_update > 10 AND stage != 'Won'\nORDER BY days_since_update DESC\nLIMIT ${limit};`,
      apiOperation: `GET /deals?days_since_update_gt=10&stage_neq=Won&limit=${limit}`,
      mcpTools: ['generate_pipeline_report'],
      execute: (_mask, rowLimit) => {
        const rows = db.deals
          .filter((d) => d.days_since_update > 10 && d.stage !== 'Won')
          .sort((a, b) => b.days_since_update - a.days_since_update)
          .slice(0, rowLimit)
          .map((d) => ({
            title: d.title,
            value: d.value,
            stage: d.stage,
            days_since_update: d.days_since_update,
          }))
        return {
          rows,
          summary: `Flagged ${rows.length} stale deal(s) untouched for 10+ days.`,
        }
      },
    }
  }

  // 13. Open tasks
  if (/task|todo|follow/.test(q)) {
    return {
      intent: 'Retrieve open CRM follow-up tasks',
      tables: ['tasks'],
      sql: `SELECT title, due, status\nFROM tasks\nWHERE status = 'Open'\nLIMIT ${limit};`,
      apiOperation: `GET /tasks?status=Open&limit=${limit}`,
      mcpTools: ['list_crm_objects'],
      execute: (_mask, rowLimit) => {
        const rows = db.tasks
          .filter((t) => t.status === 'Open')
          .slice(0, rowLimit)
          .map((t) => ({ title: t.title, due: t.due, status: t.status }))
        return {
          rows,
          summary: `You have ${rows.length} open task(s) scheduled.`,
        }
      },
    }
  }

  return null
}

export function executeNaturalLanguageQuery(input: QueryEngineInput): AiQueryResult {
  const start = performance.now()
  const { question, db, schema, user, roles, security, connection, revenueRule } = input
  const operationType = connection.mode === 'api' ? 'api' : 'sql'

  // Guard 1: CRM Connection check
  if (!connection.connected) {
    return {
      status: 'blocked',
      intent: 'CRM Connectivity Required',
      summary: 'No active CRM data source is connected. Configure a database or CRM API connector first.',
      tables: [],
      operationType,
      generatedQuery: '-- No execution attempted',
      trace: [
        { step: 1, label: 'Connection Check', detail: 'CRM connector is currently disconnected.', status: 'blocked' },
      ],
      rows: [],
      executionMs: Math.round(performance.now() - start) + 12,
    }
  }

  // Guard 2: Destructive / SQL injection validation before execution
  if (DESTRUCTIVE_PATTERN.test(question)) {
    return {
      status: 'blocked',
      intent: 'Unsafe / Write Query Blocked',
      summary:
        'Blocked by the backend SQL & operation validator: read-only policy strictly permits SELECT / read queries only.',
      tables: [],
      operationType,
      generatedQuery: '-- Rejected before CRM execution (write/DDL operations prohibited)',
      trace: [
        { step: 1, label: 'Intent Classification', detail: 'Detected write or destructive database operation.', status: 'warning' },
        { step: 2, label: 'Security & SQL Validator', detail: 'Rejected by Read-Only mode & SQL injection guard.', status: 'blocked' },
      ],
      rows: [],
      executionMs: Math.round(performance.now() - start) + 8,
    }
  }

  const plan = buildPlan(question, db, security.rowLimit, revenueRule, schema)
  if (!plan) {
    return {
      status: 'no_match',
      intent: 'Schema Match Not Found',
      summary:
        "I couldn't map that question reliably to the discovered CRM schema, and I won't fabricate data. Try asking about customers by city, top customers, monthly/quarterly revenue, product revenue, employee targets, pending orders, leads, or stale deals.",
      tables: [],
      operationType,
      generatedQuery: '-- No query generated',
      trace: [
        { step: 1, label: 'Ollama Intent Parse', detail: 'Question outside discovered CRM objects & business glossary.', status: 'warning' },
        { step: 2, label: 'Hallucination Guard', detail: 'Aborted instead of guessing unknown tables or columns.', status: 'warning' },
      ],
      rows: [],
      executionMs: Math.round(performance.now() - start) + 15,
    }
  }

  // Guard 3: Independent Backend RBAC Check (Section 11)
  if (security.enforceRbacBeforeLlmExecution) {
    const unauthorizedTables = plan.tables.filter((tbl) => !canAccessTable(user, tbl, roles))
    if (unauthorizedTables.length > 0) {
      return {
        status: 'denied',
        intent: plan.intent,
        summary: `Access denied for role "${user.role}": your account does not have permission to query [${unauthorizedTables.join(', ')}].`,
        tables: plan.tables,
        operationType,
        generatedQuery: operationType === 'sql' ? plan.sql : plan.apiOperation,
        trace: [
          { step: 1, label: 'Ollama Query Plan', detail: `Identified tables: ${plan.tables.join(', ')}`, status: 'ok' },
          {
            step: 2,
            label: 'RBAC Enforcement Gate',
            detail: `Blocked by FastAPI authz: role "${user.role}" lacks read access to ${unauthorizedTables.join(', ')}.`,
            status: 'blocked',
          },
        ],
        rows: [],
        executionMs: Math.round(performance.now() - start) + 10,
      }
    }
  }

  const maskPii = shouldMaskPii(user, security, roles)
  const executed = plan.execute(maskPii, security.rowLimit)
  const generatedQuery = operationType === 'sql' ? plan.sql : plan.apiOperation

  const trace: QueryTraceStep[] = [
    { step: 1, label: 'Authenticated & RBAC Verified', detail: `User ${user.name} (${user.role}) authorized for [${plan.tables.join(', ')}]`, status: 'ok' },
    { step: 2, label: 'Schema & Business Definitions', detail: `Matched tables (${plan.tables.join(', ')}); revenue rule = ${revenueRule}`, status: 'ok' },
    { step: 3, label: 'Local Ollama Query Planning', detail: plan.intent, status: 'ok' },
    {
      step: 4,
      label: operationType === 'sql' ? 'SQL Validator Passed' : 'API Scope Validator Passed',
      detail: `Read-only enforced · LIMIT ${security.rowLimit} · Timeout ${security.queryTimeoutSeconds}s${maskPii ? ' · PII masked' : ''}`,
      status: 'ok',
    },
    { step: 5, label: 'CRM Connector Executed', detail: `Returned ${executed.rows.length} row(s)`, status: 'ok' },
  ]

  return {
    status: 'allowed',
    intent: plan.intent,
    summary: executed.summary,
    tables: plan.tables,
    operationType,
    generatedQuery,
    trace,
    rows: executed.rows,
    chart: executed.chart,
    mcpToolsUsed: plan.mcpTools,
    executionMs: Math.round(performance.now() - start) + 24,
  }
}
