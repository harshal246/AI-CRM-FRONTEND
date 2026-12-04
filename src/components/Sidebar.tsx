import { motion } from 'motion/react'
import {
  Bot,
  Cpu,
  Database,
  LayoutDashboard,
  LogOut,
  Network,
  Settings,
  Table2,
} from 'lucide-react'
import { DEMO_USERS } from '../data/seed'
import { useApp } from '../context/AppContext'
import type { NavSection, Permission } from '../types/crm'
import { Logo } from './Logo'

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
  { id: 'connect', label: 'Integrations', icon: Network, permission: 'manage_connections' },
  { id: 'schema', label: 'Schema', icon: Database, permission: 'manage_schema' },
]

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { company, activeNav, setActiveNav, can, logout, user, switchDemoRole, db, backendTables } = useApp()

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (!item.permission) return true
    return can(item.permission)
  })

  const go = (id: NavSection) => {
    setActiveNav(id)
    onClose()
  }

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div>
        <Logo size="md" subtitle={company.companyName} />

        <nav className="sidebar-nav" aria-label="Main navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon
            const isActive = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`side-link ${isActive ? 'active' : ''}`}
                onClick={() => go(item.id)}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    className="side-link-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  />
                )}
                <Icon size={16} />
                <span>{item.label}</span>
                {item.id === 'crm' && (company.demoMode ? db.customers.length > 0 : backendTables.length > 0) && (
                  <span className="side-badge">
                    {company.demoMode ? db.customers.length : backendTables.length}
                  </span>
                )}
              </button>
            )
          })}

          <button
            type="button"
            className={`side-link ${activeNav === 'settings' ? 'active' : ''}`}
            onClick={() => go('settings')}
          >
            {activeNav === 'settings' && (
              <motion.span
                layoutId="sidebarActivePill"
                className="side-link-bg"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              />
            )}
            <Settings size={16} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-section-label">Members</div>
        <div className="sidebar-members">
          {DEMO_USERS.map((member) => {
            const initials = member.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
            const active = user?.id === member.id
            return (
              <button
                key={member.id}
                type="button"
                className={`member-btn ${active ? 'active' : ''}`}
                onClick={() => switchDemoRole(member.role)}
                title={`Switch to ${member.name} (${member.role})`}
              >
                <div className={`avatar ${active ? 'avatar-online' : ''}`} style={{ width: 26, height: 26, fontSize: 10 }}>
                  {initials}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {member.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{member.role}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="sidebar-footer">
        <button type="button" className="side-link" onClick={logout}>
          <LogOut size={16} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  )
}
