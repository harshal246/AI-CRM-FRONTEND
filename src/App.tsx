import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import { FirstLoginLlmModal } from './components/FirstLoginLlmModal'
import { LoginView } from './components/LoginView'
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

function WorkspaceShell() {
  const { user, activeNav, can, toastMessage, toastLoading } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) {
    return (
      <>
        <AnimatePresence mode="wait">
          <motion.div
            key="login"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <LoginView />
          </motion.div>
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
    <div className="shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="workspace-area">
        <TopBar onMenu={() => setSidebarOpen((v) => !v)} />
        <main className="page-body">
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
