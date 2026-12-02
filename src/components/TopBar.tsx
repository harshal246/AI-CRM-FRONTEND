import { Menu, Sparkles } from 'lucide-react'
import { DEMO_USERS } from '../data/seed'
import { useApp } from '../context/AppContext'
import type { NavSection, RoleId } from '../types/crm'

const SECTION_META: Record<NavSection, { title: string; sub: string }> = {
  overview: { title: 'Dashboard', sub: '/ Overview' },
  assistant: { title: 'AI Assistant', sub: '/ Natural Language' },
  crm: { title: 'CRM Data', sub: '/ Explorer' },
  models: { title: 'LLM & Hardware', sub: '/ Ollama Advisor' },
  connect: { title: 'Connect DB', sub: '/ CRM Source' },
  schema: { title: 'Schema', sub: '/ Discovery' },
  security: { title: 'Security', sub: '/ RBAC & Audit' },
  settings: { title: 'Settings', sub: '/ Deployment' },
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const {
    activeNav,
    setActiveNav,
    connection,
    user,
    switchDemoRole,
    theme,
    toggleTheme,
    can,
  } = useApp()

  const meta = SECTION_META[activeNav]
  const initials = user
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
    : 'AI'

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onMenu}
          aria-label="Open menu"
        >
          <Menu size={16} />
        </button>
        <div className="breadcrumb">
          <h1>{meta.title}</h1>
          <span>{meta.sub}</span>
        </div>
      </div>

      <div className="topbar-right">
        <span className={`chip ${connection.connected ? 'ok' : 'err'}`}>
          ● {connection.mode === 'database' ? connection.databaseName : connection.apiProvider}
        </span>

        {activeNav !== 'assistant' && can('use_ai_chat') && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setActiveNav('assistant')}
          >
            <Sparkles size={13} />
            Ask AI
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? '☀' : '◐'}
        </button>

        {user && (
          <div className="user-pill">
            <div className="avatar">{initials}</div>
            <select
              aria-label="Switch active role"
              value={user.role}
              onChange={(e) => switchDemoRole(e.target.value as RoleId)}
              style={{
                border: 0,
                background: 'transparent',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
                paddingRight: 4,
              }}
            >
              {DEMO_USERS.map((u) => (
                <option key={u.id} value={u.role}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </header>
  )
}
