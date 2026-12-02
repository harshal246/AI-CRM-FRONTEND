import { useState } from 'react'
import { LoginView } from './components/LoginView'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { AppProvider, useApp } from './context/AppContext'
import { AssistantView } from './views/AssistantView'
import { ConnectCrmView } from './views/ConnectCrmView'
import { CrmExplorerView } from './views/CrmExplorerView'
import { HardwareModelsView } from './views/HardwareModelsView'
import { OverviewView } from './views/OverviewView'
import { SchemaExplorerView } from './views/SchemaExplorerView'
import { SecurityRbacView } from './views/SecurityRbacView'
import { SettingsView } from './views/SettingsView'

function WorkspaceShell() {
  const { user, activeNav, can, toastMessage } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) {
    return (
      <>
        <LoginView />
        {toastMessage && <div className="toast">{toastMessage}</div>}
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
      case 'connect':
        return can('manage_connections') ? <ConnectCrmView /> : <OverviewView />
      case 'schema':
        return can('manage_schema') ? <SchemaExplorerView /> : <OverviewView />
      case 'security':
        return can('manage_rbac') || can('view_audit_logs') || can('manage_security') ? (
          <SecurityRbacView />
        ) : (
          <OverviewView />
        )
      case 'settings':
        return <SettingsView />
    }
  }

  return (
    <div className="shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="workspace-area">
        <TopBar onMenu={() => setSidebarOpen((v) => !v)} />
        <main className="page-body">{renderMainView()}</main>
      </div>
      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  )
}

export function App() {
  return (
    <AppProvider>
      <WorkspaceShell />
    </AppProvider>
  )
}

export default App
