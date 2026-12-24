import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Table2,
  Terminal,
} from 'lucide-react'
import { ConnectorLogo } from './ConnectorLogo'
import { Logo } from './Logo'
import { ParticleField } from './ParticleField'
import { ThemeToggle } from './ThemeToggle'
import '../styles/landing.css'

interface LandingViewProps {
  onEnterAuth: (mode: 'login' | 'signup') => void
}

interface DemoPreset {
  id: string
  label: string
  question: string
  sql: string
  rows: Array<{ label: string; value: string; pct: number }>
  meta: string
}

const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'revenue',
    label: 'Closed-Won Revenue',
    question: 'Show total revenue from closed won deals by region.',
    sql: `SELECT a.region, SUM(d.amount) AS revenue\nFROM deals d\nJOIN accounts a ON a.id = d.account_id\nWHERE d.stage = 'CLOSED_WON'\nGROUP BY a.region ORDER BY revenue DESC;`,
    rows: [
      { label: 'North America', value: '$1.42M', pct: 92 },
      { label: 'EMEA', value: '$980K', pct: 68 },
      { label: 'APAC', value: '$740K', pct: 52 },
      { label: 'India', value: '$510K', pct: 38 },
    ],
    meta: '4 rows · 38 ms · SQLGlot Read-Only ✓',
  },
  {
    id: 'stale',
    label: 'Stale Pipeline Deals',
    question: 'Which open deals have no activity in the last 30 days?',
    sql: `SELECT d.title, d.amount, d.last_activity_date\nFROM deals d\nWHERE d.stage NOT IN ('CLOSED_WON','CLOSED_LOST')\n  AND d.last_activity_date < CURDATE() - INTERVAL 30 DAY\nORDER BY d.amount DESC LIMIT 4;`,
    rows: [
      { label: 'Apex Logistics', value: '$164K', pct: 88 },
      { label: 'Vertex FinTech', value: '$129K', pct: 70 },
      { label: 'Nova Health', value: '$94K', pct: 51 },
      { label: 'Stratos Cloud', value: '$72K', pct: 40 },
    ],
    meta: '4 rows · 24 ms · SQLGlot Read-Only ✓',
  },
  {
    id: 'salary',
    label: 'Avg Salary by Dept',
    question: 'Which department has the highest average salary?',
    sql: `SELECT dept.name, ROUND(AVG(e.salary), 0) AS avg_salary\nFROM employees e\nJOIN departments dept ON dept.id = e.department_id\nGROUP BY dept.name ORDER BY avg_salary DESC LIMIT 4;`,
    rows: [
      { label: 'Product', value: '$112K', pct: 95 },
      { label: 'Engineering', value: '$96K', pct: 82 },
      { label: 'Finance', value: '$88K', pct: 75 },
      { label: 'Sales', value: '$79K', pct: 67 },
    ],
    meta: '4 rows · 19 ms · SQLGlot Read-Only ✓',
  },
]

const PIPE_STAGES = [
  { label: 'Local LLM', icon: Cpu },
  { label: 'Schema Map', icon: Table2 },
  { label: 'AST Guard', icon: ShieldCheck },
  { label: 'Live Query', icon: Database },
]

const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Connect Your Data',
    desc: 'Link MySQL, PostgreSQL, SQLite, SQL Server, Oracle, or live CRM MCP servers like Zoho, Salesforce, and HubSpot in seconds.',
    icon: Database,
  },
  {
    num: '02',
    title: 'Auto-Discover Schema',
    desc: 'Inspects tables, columns, primary keys, and foreign keys automatically. Toggle exactly which fields the AI can query.',
    icon: Table2,
  },
  {
    num: '03',
    title: 'Read-Only Guardrails',
    desc: 'Every generated SQL query is parsed with SQLGlot AST validation to block mutations, enforce row limits, and prevent timeouts.',
    icon: ShieldCheck,
  },
  {
    num: '04',
    title: 'Instant Insights',
    desc: 'Ask in plain English using your local Ollama LLM. Get tables, interactive charts, CSV exports, and full SQL audit traces.',
    icon: BarChart3,
  },
]

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function LandingView({ onEnterAuth }: LandingViewProps) {
  const [presetIdx, setPresetIdx] = useState(0)
  const [stage, setStage] = useState(0)

  const activePreset = DEMO_PRESETS[presetIdx]

  useEffect(() => {
    setStage(0)
    const timers = [
      window.setTimeout(() => setStage(1), 420),
      window.setTimeout(() => setStage(2), 900),
      window.setTimeout(() => setStage(3), 1380),
      window.setTimeout(() => setStage(4), 1860),
    ]
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [presetIdx])

  const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="landing-root">
      <div className="landing-bg-grid" aria-hidden="true" />
      <div
        aria-hidden="true"
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
      >
        <ParticleField density="full" interactive />
      </div>
      <motion.div
        className="landing-orb landing-orb--a"
        aria-hidden="true"
        animate={{ x: [0, -28, 0], y: [0, 22, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="landing-orb landing-orb--b"
        aria-hidden="true"
        animate={{ x: [0, 32, 0], y: [0, -20, 0] }}
        transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Sticky Glass Navbar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div
            className="landing-nav-brand"
            style={{ cursor: 'pointer' }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Logo size="md" subtitle="Private Enterprise Assistant" />
          </div>

          <nav className="landing-nav-links" aria-label="Landing navigation">
            <a className="landing-nav-link" href="#how-it-works" onClick={(e) => { e.preventDefault(); scrollToId('how-it-works') }}>
              How it works
            </a>
            <a className="landing-nav-link" href="#connectors" onClick={(e) => { e.preventDefault(); scrollToId('connectors') }}>
              Connectors
            </a>
            <a className="landing-nav-link" href="#security" onClick={(e) => { e.preventDefault(); scrollToId('security') }}>
              Security
            </a>
          </nav>

          <div className="landing-nav-actions">
            <ThemeToggle size="sm" />
            <button
              type="button"
              className="landing-btn landing-btn--ghost"
              onClick={() => onEnterAuth('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              className="landing-btn landing-btn--primary"
              onClick={() => onEnterAuth('signup')}
            >
              Get Started
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-section landing-hero">
        <motion.div
          className="landing-hero-copy"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <div className="landing-pill">
            <span className="landing-pill-dot" />
            <span>100% Private · Local Ollama + Read-Only SQL</span>
          </div>

          <h1 className="landing-h1">
            Ask your CRM anything.
            <br />
            <span className="landing-h1-accent">Keep every byte private.</span>
          </h1>

          <p className="landing-subtitle">
            Turn plain-English questions into validated SQL and live CRM actions — powered by local LLMs, automated schema discovery, and strict read-only guardrails.
          </p>

          <div className="landing-cta-row">
            <button
              type="button"
              className="landing-btn landing-btn--primary landing-btn--lg"
              onClick={() => onEnterAuth('login')}
            >
              Launch Workspace
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="landing-btn landing-btn--ghost landing-btn--lg"
              onClick={() => scrollToId('how-it-works')}
            >
              <Play size={15} />
              See how it works
            </button>
          </div>

          <div className="landing-trust-row">
            <span className="landing-trust-item">
              <CheckCircle2 size={14} style={{ color: 'var(--ok)' }} />
              Zero cloud LLM leaks
            </span>
            <span className="landing-trust-item">
              <CheckCircle2 size={14} style={{ color: 'var(--ok)' }} />
              SQLGlot AST enforced
            </span>
            <span className="landing-trust-item">
              <CheckCircle2 size={14} style={{ color: 'var(--ok)' }} />
              Full audit trace
            </span>
          </div>
        </motion.div>

        {/* Interactive Live Pipeline Demo */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.12, ease: EASE }}
        >
          <div className="landing-demo-card">
            <div className="landing-demo-top">
              <div className="landing-window-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="landing-demo-badge">
                <Sparkles size={11} />
                Interactive Preview
              </div>
            </div>

            <div className="landing-demo-body">
              <div className="landing-demo-presets">
                {DEMO_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`landing-preset-chip ${idx === presetIdx ? 'is-active' : ''}`}
                    onClick={() => setPresetIdx(idx)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activePreset.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div className="landing-demo-question">{activePreset.question}</div>

                  <div className="landing-pipeline-steps">
                    {PIPE_STAGES.map((ps, idx) => {
                      const Icon = ps.icon
                      const isDone = stage > idx
                      const isActive = stage === idx
                      return (
                        <div
                          key={ps.label}
                          className={`landing-pipe-step ${isDone ? 'is-done' : isActive ? 'is-active' : ''}`}
                        >
                          <Icon size={13} />
                          <span>{ps.label}</span>
                        </div>
                      )
                    })}
                  </div>

                  <motion.pre
                    className="landing-demo-sql"
                    initial={{ opacity: 0.4 }}
                    animate={{ opacity: stage >= 2 ? 1 : 0.45 }}
                    transition={{ duration: 0.25 }}
                  >
                    {activePreset.sql}
                  </motion.pre>

                  <div className="landing-demo-bars">
                    {activePreset.rows.map((row, idx) => (
                      <div key={row.label} className="landing-bar-row">
                        <span className="landing-bar-label">{row.label}</span>
                        <div className="landing-bar-track">
                          <motion.div
                            className="landing-bar-fill"
                            initial={{ width: 0 }}
                            animate={{ width: stage >= 4 ? `${row.pct}%` : '6%' }}
                            transition={{ duration: 0.55, delay: idx * 0.07, ease: EASE }}
                          />
                        </div>
                        <span className="landing-bar-val">{stage >= 4 ? row.value : '—'}</span>
                      </div>
                    ))}
                  </div>

                  <div className="landing-demo-foot">
                    <span>
                      <Terminal size={11} style={{ verticalAlign: -2, marginRight: 5 }} />
                      {stage >= 4 ? activePreset.meta : 'Running local pipeline…'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStage(0)
                        window.setTimeout(() => setStage(1), 350)
                        window.setTimeout(() => setStage(2), 750)
                        window.setTimeout(() => setStage(3), 1150)
                        window.setTimeout(() => setStage(4), 1550)
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--ink)',
                        fontFamily: 'inherit',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Replay ↻
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="landing-section">
        <motion.div
          className="landing-section-head"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <span className="landing-eyebrow">How It Works</span>
          <h2 className="landing-h2">From raw database to trusted answers in four steps</h2>
          <p className="landing-section-desc">
            Every query stays inside your infrastructure with full schema grounding, AST validation, and transparent execution traces.
          </p>
        </motion.div>

        <div className="landing-steps-grid">
          {HOW_IT_WORKS.map((item, idx) => {
            const Icon = item.icon
            return (
              <motion.div
                key={item.num}
                className="landing-step-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE }}
                whileHover={{ y: -4 }}
              >
                <div className="landing-step-top">
                  <div className="landing-step-icon">
                    <Icon size={20} />
                  </div>
                  <span className="landing-step-num">{item.num}</span>
                </div>
                <h3 className="landing-step-title">{item.title}</h3>
                <p className="landing-step-desc">{item.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Connectors & Architecture Bento */}
      <section id="connectors" className="landing-section">
        <motion.div
          className="landing-section-head"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <span className="landing-eyebrow">Unified Connectors</span>
          <h2 className="landing-h2">One assistant across SQL databases and SaaS CRMs</h2>
          <p className="landing-section-desc">
            Mix live relational databases with Model Context Protocol (MCP) and OAuth CRM integrations seamlessly.
          </p>
        </motion.div>

        <div className="landing-bento">
          <motion.div
            className="landing-bento-card landing-bento-card--wide"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <h3 className="landing-step-title" style={{ marginBottom: 6 }}>
              CRM & MCP Integrations
            </h3>
            <p className="landing-step-desc">
              Live tool discovery and OAuth connectors alongside upcoming CRM adapters.
            </p>
            <div className="landing-connector-row">
              {(
                [
                  ['zoho_mcp', 'Zoho MCP'],
                  ['zoho_crm', 'Zoho CRM'],
                  ['salesforce', 'Salesforce'],
                  ['hubspot', 'HubSpot'],
                  ['pipedrive', 'Pipedrive'],
                  ['dynamics365', 'Dynamics 365'],
                  ['freshsales', 'Freshsales'],
                ] as const
              ).map(([provider, label]) => (
                <div key={provider} className="landing-connector-tile">
                  <ConnectorLogo provider={provider} size={32} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="landing-bento-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE }}
          >
            <ConnectorLogo provider="database" size={40} />
            <h3 className="landing-step-title" style={{ margin: '14px 0 6px' }}>
              Custom SQL Databases
            </h3>
            <p className="landing-step-desc">
              Read-only schema inspection with sensitive-column masking and business glossary grounding.
            </p>
            <div className="landing-db-chips">
              {['MySQL', 'PostgreSQL', 'SQLite', 'SQL Server', 'Oracle'].map((db) => (
                <span key={db} className="landing-db-chip">{db}</span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Security & Stats Strip */}
      <section id="security" className="landing-section">
        <motion.div
          className="landing-stats"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <div className="landing-stat">
            <div className="landing-stat-value">0 B</div>
            <div className="landing-stat-label">Sent to public cloud LLMs</div>
          </div>
          <div className="landing-stat">
            <div className="landing-stat-value">100%</div>
            <div className="landing-stat-label">Read-only SQLGlot validation</div>
          </div>
          <div className="landing-stat">
            <div className="landing-stat-value">5+</div>
            <div className="landing-stat-label">SQL engines supported</div>
          </div>
          <div className="landing-stat">
            <div className="landing-stat-value" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={24} />
              RBAC
            </div>
            <div className="landing-stat-label">Role-scoped access & audit trail</div>
          </div>
        </motion.div>
      </section>

      {/* Final CTA */}
      <section className="landing-section" style={{ paddingTop: 24 }}>
        <motion.div
          className="landing-cta-banner"
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <h2>Ready to explore your data safely?</h2>
          <p>
            Sign in to connect your database, run schema discovery, and ask your first natural-language question with local AI.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12 }}>
            <button
              type="button"
              className="landing-btn landing-btn--light landing-btn--lg"
              onClick={() => onEnterAuth('login')}
            >
              Sign in to Workspace
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="landing-btn landing-btn--outline-light landing-btn--lg"
              onClick={() => onEnterAuth('signup')}
            >
              Create Account
            </button>
          </div>
        </motion.div>
      </section>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} Parent AI CRM — Private Enterprise AI Assistant</span>
        <span>Local Ollama · FastAPI · PostgreSQL + pgvector · SQLGlot</span>
      </footer>
    </div>
  )
}
