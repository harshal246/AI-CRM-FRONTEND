import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import { FirstLoginLlmModal } from './components/FirstLoginLlmModal'
import { LandingView } from './components/LandingView'
import { LoginView } from './components/LoginView'
import { ParticleField } from './components/ParticleField'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { AppProvider, useApp } from './context/AppContext'
import { AssistantView } from './views/AssistantView'
import { ConnectCrmView } from './views/ConnectCrmView'
import { CrmExplorerView } from './views/CrmExplorerView'
import { HardwareModelsView } from './views/HardwareModelsView'
import { LocalLlmView } from './views/LocalLlmView'
import { OverviewView } from './views/OverviewView'
import { SchemaExplorerView } from './views/SchemaExplorerView'
import { SettingsView } from './views/SettingsView'

function hasAuthHash(): boolean {
  const hash = window.location.hash || ''
  return (
    hash === '#login' ||
    hash === '#signup' ||
    hash === '#forgot' ||
    hash.startsWith('#reset-password')
  )
}

function WorkspaceShell() {
  const { user, activeNav, can, toastMessage, toastLoading } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('aicrm_sidebar_collapsed') === '1'
    } catch {
      return false
    }
  })
  const [showAuth, setShowAuth] = useState<boolean>(() => hasAuthHash())

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem('aicrm_sidebar_collapsed', next ? '1' : '0')
      } catch {
        // ignore
      }
      return next
    })
  }

  useEffect(() => {
    const onHashChange = () => {
      if (hasAuthHash()) {
        setShowAuth(true)
      } else if (window.location.hash === '' || window.location.hash === '#home') {
        setShowAuth(false)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const enterAuth = (mode: 'login' | 'signup') => {
    window.location.hash = mode === 'signup' ? '#signup' : '#login'
    setShowAuth(true)
  }

  if (!user) {
    return (
      <>
        <AnimatePresence mode="wait">
          {showAuth ? (
            <motion.div
              key="login"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <LoginView />
            </motion.div>
          ) : (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <LandingView onEnterAuth={enterAuth} />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              className="toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 12, x: '-50%' }}
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </>
    )
  }

  const renderMainView = () => {
    switch (activeNav) {
      case 'overview':
        return <OverviewView />
      case 'assistant':
        return <AssistantView />
      case 'crm':
        return <CrmExplorerView />
      case 'models':
        return <HardwareModelsView />
      case 'local_llm':
        return <LocalLlmView />
      case 'connect':
        return can('manage_connections') ? <ConnectCrmView /> : <OverviewView />
      case 'schema':
        return can('manage_schema') ? <SchemaExplorerView /> : <OverviewView />
      case 'settings':
        return <SettingsView />
    }
  }

  return (
    <div className={`shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
      />
      <div className="workspace-area" style={{ position: 'relative' }}>
        <div
          aria-hidden="true"
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
        >
          <ParticleField density="subtle" interactive />
        </div>
        <TopBar onMenu={() => setSidebarOpen((v) => !v)} />
        <main className="page-body" style={{ position: 'relative', zIndex: 1 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNav}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {activeNav === 'overview' ? (
                renderMainView()
              ) : (
                <div className="page-inner">{renderMainView()}</div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <FirstLoginLlmModal />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            className="toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 12, x: '-50%' }}
          >
            <div className="toast-inner">
              {toastLoading && <Loader2 size={14} className="crm-spin" />}
              <span>{toastMessage}</span>
            </div>
            {toastLoading && (
              <div className="toast-progress">
                <div className="toast-progress-bar" />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <WorkspaceShell />
      </AppProvider>
    </MotionConfig>
  )
}

export default App
