import { motion } from 'motion/react'
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  LayoutDashboard,
  LogOut,
  Network,
  Server,
  Settings,
  Table2,
  X,
} from 'lucide-react'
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
  { id: 'local_llm', label: 'Connect Local LLM', icon: Server },
  { id: 'connect', label: 'Integrations', icon: Network, permission: 'manage_connections' },
  { id: 'schema', label: 'Schema', icon: Database, permission: 'manage_schema' },
]

export function Sidebar({
  open,
  onClose,
  collapsed,
  onToggleCollapse,
}: {
  open: boolean
  onClose: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  const { company, activeNav, setActiveNav, can, logout, db, backendTables } = useApp()

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (!item.permission) return true
    return can(item.permission)
  })

  const go = (id: NavSection) => {
    setActiveNav(id)
    onClose()
  }

  return (
    <>
      {open && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <div className={`sidebar-shell ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
          <div>
            <div className="sidebar-head">
              <div className="sidebar-logo-wrap" title={collapsed ? 'AI CRM' : undefined}>
                <Logo size="md" subtitle={collapsed ? undefined : company.companyName} />
              </div>

              <button
                type="button"
                className="icon-btn sidebar-mobile-close"
                onClick={onClose}
                aria-label="Close sidebar"
              >
                <X size={15} />
              </button>
            </div>

            <nav className="sidebar-nav" aria-label="Main navigation">
              {visibleNav.map((item) => {
                const Icon = item.icon
                const isActive = activeNav === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    title={collapsed ? item.label : undefined}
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
                    {!collapsed && <span>{item.label}</span>}
                    {!collapsed && item.id === 'crm' && (company.demoMode ? db.customers.length > 0 : backendTables.length > 0) && (
                      <span className="side-badge">
                        {company.demoMode ? db.customers.length : backendTables.length}
                      </span>
                    )}
                  </button>
                )
              })}

              <button
                type="button"
                aria-label="Settings"
                title={collapsed ? 'Settings' : undefined}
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
                {!collapsed && <span>Settings</span>}
              </button>
            </nav>
          </div>

          <div className="sidebar-footer">
            <button
              type="button"
              className="side-link"
              aria-label="Log out"
              title={collapsed ? 'Log out' : undefined}
              onClick={logout}
            >
              <LogOut size={16} />
              {!collapsed && <span>Log out</span>}
            </button>
          </div>
        </aside>

        {/* Sleek floating chevron pill centered on the sidebar divider seam */}
        <motion.button
          type="button"
          className="sidebar-edge-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
        >
          {collapsed ? <ChevronRight size={13} strokeWidth={2.4} /> : <ChevronLeft size={13} strokeWidth={2.4} />}
        </motion.button>
      </div>
    </>
  )
}
