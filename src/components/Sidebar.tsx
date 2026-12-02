import { useState } from 'react'
import {
  Bot,
  Cloud,
  Cpu,
  Database,
  LayoutDashboard,
  LogOut,
  Network,
  Search,
  Settings,
  Shield,
  Table2,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { NavSection, Permission } from '../types/crm'

interface NavItem {
  id: NavSection
  label: string
  icon: typeof LayoutDashboard
  permission?: Permission
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, permission: 'view_overview' },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, permission: 'use_ai_chat' },
  { id: 'crm', label: 'CRM Data', icon: Table2, permission: 'view_crm_data' },
  { id: 'models', label: 'LLM & Hardware', icon: Cpu },
  { id: 'connect', label: 'Connect DB', icon: Network, permission: 'manage_connections' },
  { id: 'schema', label: 'Schema', icon: Database, permission: 'manage_schema' },
  { id: 'security', label: 'Security', icon: Shield, permission: 'manage_rbac' },
]

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { company, activeNav, setActiveNav, can, logout } = useApp()
  const [filter, setFilter] = useState('')

  const visibleNav = NAV_ITEMS.filter((item) => {
    const permitted = !item.permission
      ? true
      : item.id === 'security'
        ? can('manage_rbac') || can('view_audit_logs') || can('manage_security')
        : can(item.permission)

    if (!permitted) return false
    if (!filter.trim()) return true
    return item.label.toLowerCase().includes(filter.trim().toLowerCase())
  })

  const go = (id: NavSection) => {
    setActiveNav(id)
    onClose()
  }

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div>
        <div className="brand-row">
          <div className="brand-mark">
            <Cloud size={17} />
          </div>
          <div className="brand-name">{company.companyName} CRM</div>
        </div>

        <div className="sidebar-search">
          <Search
            size={14}
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
          />
          <input
            placeholder="Find something"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter navigation"
          />
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`side-link ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => go(item.id)}
              >
                <Icon size={16} />
                {item.label}
              </button>
            )
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className={`side-link ${activeNav === 'settings' ? 'active' : ''}`}
          onClick={() => go('settings')}
        >
          <Settings size={16} />
          Settings
        </button>
        <button type="button" className="side-link" onClick={logout}>
          <LogOut size={16} />
          Log out
        </button>
      </div>
    </aside>
  )
}
