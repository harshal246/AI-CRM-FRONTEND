import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  createInitialChatThreads,
  createSeedDatabase,
  DEMO_USERS,
  getCompanyConfigFromEnv,
  INITIAL_BUSINESS_DEFINITIONS,
  INITIAL_CONNECTION_CONFIG,
  INITIAL_SCHEMA_TABLES,
  INITIAL_SECURITY_SETTINGS,
  ROLE_DEFINITIONS,
} from '../data/seed'
import { BackendApiClient } from '../services/apiClient'
import { EMPTY_MANUAL_HARDWARE } from '../services/llmAdvisor'
import { hasPermission } from '../services/rbac'
import type {
  AuditLogEntry,
  BusinessDefinition,
  ChatMessage,
  ChatThread,
  CompanyConfig,
  CrmConnectionConfig,
  CrmDatabase,
  CrmTableName,
  EmployeeUser,
  HardwarePermissionState,
  HardwareProfile,
  NavSection,
  Permission,
  RevenueRule,
  RoleDefinition,
  RoleId,
  SchemaTable,
  SecuritySettings,
} from '../types/crm'

type ThemeMode = 'light' | 'dark'

interface AppContextValue {
  theme: ThemeMode
  toggleTheme: () => void
  company: CompanyConfig
  updateCompanyConfig: (partial: Partial<CompanyConfig>) => void
  user: EmployeeUser | null
  authSource: 'fastapi' | 'sandbox'
  login: (email: string, password: string) => Promise<void>
  loginAsDemoRole: (roleId: RoleId) => Promise<void>
  switchDemoRole: (roleId: RoleId) => Promise<void>
  logout: () => void
  activeNav: NavSection
  setActiveNav: (nav: NavSection) => void
  can: (perm: Permission) => boolean

  // Hardware & LLM Advisor (consent-gated)
  hardwarePermission: HardwarePermissionState
  hardwareScanning: boolean
  requestHardwareCheck: () => Promise<void>
  declineHardwareCheck: () => void
  resetHardwarePermission: () => void
  hardwareProfile: HardwareProfile
  updateHardwareProfile: (partial: Partial<HardwareProfile>) => void

  // Read-Only CRM Data
  db: CrmDatabase

  // Schema & Business Definitions
  schema: SchemaTable[]
  updateTableDescription: (table: CrmTableName, description: string) => void
  updateEnumMapping: (table: CrmTableName, column: string, key: string, label: string) => void
  businessDefs: BusinessDefinition[]
  revenueRule: RevenueRule
  setRevenueRule: (rule: RevenueRule) => void
  buildLlmSchemaJson: () => string

  // Connection
  connection: CrmConnectionConfig
  updateConnection: (partial: Partial<CrmConnectionConfig>) => void
  testCrmConnection: (onStep: (line: string) => void) => Promise<boolean>
  discoverCrmSchema: (onStep: (line: string) => void) => Promise<void>

  // Chat & AI
  threads: ChatThread[]
  activeThreadId: string
  setActiveThreadId: (id: string) => void
  createNewThread: () => string
  deleteThread: (id: string) => void
  isAskingAi: boolean
  sendQuestion: (question: string, threadId?: string) => Promise<void>

  // Security, RBAC, Audit
  roles: Record<string, RoleDefinition>
  toggleRolePermission: (roleId: RoleId, permission: Permission) => void
  toggleRoleTable: (roleId: RoleId, table: CrmTableName) => void
  toggleRolePii: (roleId: RoleId) => void
  security: SecuritySettings
  updateSecurity: (partial: Partial<SecuritySettings>) => void
  auditLogs: AuditLogEntry[]

  // Toast
  toastMessage: string | null
  showToast: (msg: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function getInitialTheme(): ThemeMode {
  const saved = localStorage.getItem('crm_ai_theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [company, setCompany] = useState<CompanyConfig>(getCompanyConfigFromEnv)
  const [user, setUser] = useState<EmployeeUser | null>(DEMO_USERS[0])
  const [authSource, setAuthSource] = useState<'fastapi' | 'sandbox'>('sandbox')
  const [activeNav, setActiveNav] = useState<NavSection>('overview')

  const [db] = useState<CrmDatabase>(createSeedDatabase)
  const [schema, setSchema] = useState<SchemaTable[]>(INITIAL_SCHEMA_TABLES)
  const [businessDefs, setBusinessDefs] = useState<BusinessDefinition[]>(INITIAL_BUSINESS_DEFINITIONS)
  const [revenueRule, setRevenueRuleState] = useState<RevenueRule>('completed_orders')
  const [connection, setConnection] = useState<CrmConnectionConfig>(INITIAL_CONNECTION_CONFIG)
  const [threads, setThreads] = useState<ChatThread[]>(createInitialChatThreads)
  const [activeThreadId, setActiveThreadId] = useState<string>('thread-welcome')
  const [isAskingAi, setIsAskingAi] = useState(false)

  const [roles, setRoles] = useState<Record<string, RoleDefinition>>(ROLE_DEFINITIONS)
  const [security, setSecurity] = useState<SecuritySettings>(INITIAL_SECURITY_SETTINGS)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [hardwarePermission, setHardwarePermission] = useState<HardwarePermissionState>('prompt')
  const [hardwareScanning, setHardwareScanning] = useState<boolean>(false)
  const [hardwareProfile, setHardwareProfile] = useState<HardwareProfile>(EMPTY_MANUAL_HARDWARE)

  const apiRef = useRef<BackendApiClient>(new BackendApiClient(company))
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('crm_ai_theme', theme)
  }, [theme])

  useEffect(() => {
    apiRef.current.updateConfig(company)
  }, [company])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2200)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const updateCompanyConfig = useCallback((partial: Partial<CompanyConfig>) => {
    setCompany((prev) => ({ ...prev, ...partial }))
  }, [])

  const can = useCallback(
    (perm: Permission) => hasPermission(user, perm, roles),
    [user, roles]
  )

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRef.current.login(email, password)
    setUser(res.user)
    setAuthSource(res.source)
    setActiveNav('models')
    showToast(`Signed in as ${res.user.name}`)
  }, [showToast])

  const loginAsDemoRole = useCallback(async (roleId: RoleId) => {
    const persona = DEMO_USERS.find((u) => u.role === roleId) ?? DEMO_USERS[0]
    const res = await apiRef.current.login(persona.email, 'demo-company-pass')
    setUser(persona)
    setAuthSource(res.source)
    setActiveNav('models')
    showToast(`${persona.name} (${roles[roleId]?.name ?? roleId})`)
  }, [roles, showToast])

  const switchDemoRole = useCallback(async (roleId: RoleId) => {
    const persona = DEMO_USERS.find((u) => u.role === roleId) ?? DEMO_USERS[0]
    const res = await apiRef.current.login(persona.email, 'demo-company-pass')
    setUser(persona)
    setAuthSource(res.source)
    showToast(`Switched to ${persona.name}`)
  }, [showToast])

  const updateHardwareProfile = useCallback((partial: Partial<HardwareProfile>) => {
    setHardwareProfile((prev) => ({ ...prev, ...partial, source: 'manual' }))
  }, [])

  const requestHardwareCheck = useCallback(async () => {
    setHardwareScanning(true)
    try {
      const detected = await apiRef.current.scanHardware(true)
      setHardwareProfile(detected)
      setHardwarePermission('granted')
      showToast(
        detected.source === 'fastapi_backend'
          ? 'Backend hardware info loaded'
          : 'Waiting for backend webhook (/system/hardware)'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hardware check failed')
    } finally {
      setHardwareScanning(false)
    }
  }, [showToast])

  const declineHardwareCheck = useCallback(() => {
    setHardwareProfile(EMPTY_MANUAL_HARDWARE)
    setHardwarePermission('denied')
  }, [])

  const resetHardwarePermission = useCallback(() => {
    setHardwareProfile(EMPTY_MANUAL_HARDWARE)
    setHardwarePermission('prompt')
  }, [])

  const logout = useCallback(() => {
    apiRef.current.setToken(null)
    setUser(null)
    setHardwarePermission('prompt')
    setHardwareProfile(EMPTY_MANUAL_HARDWARE)
    setActiveNav('overview')
  }, [])

  const updateTableDescription = useCallback((table: CrmTableName, description: string) => {
    setSchema((prev) =>
      prev.map((t) => (t.name === table ? { ...t, description } : t))
    )
  }, [])

  const updateEnumMapping = useCallback(
    (table: CrmTableName, column: string, key: string, label: string) => {
      setSchema((prev) =>
        prev.map((t) => {
          if (t.name !== table) return t
          const nextEnums = { ...(t.enumMappings ?? {}) }
          nextEnums[column] = { ...(nextEnums[column] ?? {}), [key]: label }
          return { ...t, enumMappings: nextEnums }
        })
      )
    },
    []
  )

  const setRevenueRule = useCallback((rule: RevenueRule) => {
    setRevenueRuleState(rule)
    const formulaMap: Record<RevenueRule, string> = {
      completed_orders: "SUM(orders.amount) WHERE status = 'Completed'",
      all_non_cancelled: "SUM(orders.amount) WHERE status NOT IN ('Cancelled', 'Refunded')",
      net_after_refunds: "SUM(CASE WHEN status='Refunded' THEN -amount ELSE amount END) WHERE status != 'Cancelled'",
    }
    setBusinessDefs((prev) =>
      prev.map((d) =>
        d.id === 'revenue_metric'
          ? { ...d, ruleKey: rule, formulaLabel: formulaMap[rule] }
          : d
      )
    )
    showToast('Revenue rule updated')
  }, [showToast])

  const buildLlmSchemaJson = useCallback(() => {
    const payload = {
      company: company.companyName,
      connector: connection.mode === 'database' ? connection.databaseName : connection.apiProvider,
      business_definitions: businessDefs.map((b) => ({
        term: b.term,
        formula: b.formulaLabel,
      })),
      tables: schema.map((t) => ({
        name: t.name,
        description: t.description,
        columns: t.columns.map((c) => ({
          name: c.name,
          type: c.type,
          ...(c.primaryKey ? { primary_key: true } : {}),
          ...(c.foreignKey ? { foreign_key: c.foreignKey } : {}),
          ...(t.enumMappings?.[c.name] ? { enum_values: t.enumMappings[c.name] } : {}),
        })),
      })),
    }
    return JSON.stringify(payload, null, 2)
  }, [company.companyName, connection, businessDefs, schema])

  const updateConnection = useCallback((partial: Partial<CrmConnectionConfig>) => {
    setConnection((prev) => ({ ...prev, ...partial }))
  }, [])

  const testCrmConnection = useCallback(
    async (onStep: (line: string) => void): Promise<boolean> => {
      setConnection((prev) => ({ ...prev, connected: false }))
      const result = await apiRef.current.testConnection(connection)
      for (const line of result.steps) {
        onStep(line)
        await new Promise((r) => setTimeout(r, 300))
      }
      if (result.ok) {
        setConnection((prev) => ({
          ...prev,
          connected: true,
          readOnlyRoleVerified: true,
          lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }))
        showToast('Connection verified')
      }
      return result.ok
    },
    [connection, showToast]
  )

  const discoverCrmSchema = useCallback(
    async (onStep: (line: string) => void) => {
      const result = await apiRef.current.discoverSchema(connection, schema)
      for (const line of result.steps) {
        onStep(line)
        await new Promise((r) => setTimeout(r, 280))
      }
      setConnection((prev) => ({
        ...prev,
        schemaDiscovered: true,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
      showToast(`Discovered ${result.tableCount} tables`)
    },
    [connection, schema, showToast]
  )

  const createNewThread = useCallback(() => {
    const id = `thread-${Date.now()}`
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const newThread: ChatThread = {
      id,
      title: 'New Chat',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: `msg-init-${Date.now()}`,
          role: 'assistant',
          timestamp: now,
          content: 'Ask any CRM question below.',
        },
      ],
    }
    setThreads((prev) => [newThread, ...prev])
    setActiveThreadId(id)
    return id
  }, [])

  const deleteThread = useCallback(
    (id: string) => {
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== id)
        if (remaining.length === 0) {
          const fresh = createInitialChatThreads()
          setActiveThreadId(fresh[0].id)
          return fresh
        }
        if (activeThreadId === id) {
          setActiveThreadId(remaining[0].id)
        }
        return remaining
      })
    },
    [activeThreadId]
  )

  const sendQuestion = useCallback(
    async (rawQuestion: string, targetThreadId?: string) => {
      const question = rawQuestion.trim()
      if (!question || !user) return

      const threadId = targetThreadId ?? activeThreadId
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: question,
        timestamp: time,
      }

      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t
          const shouldRename = t.title === 'New Chat' || t.title === 'Revenue & Pipeline Briefing'
          const shortTitle = question.length > 30 ? `${question.slice(0, 30)}…` : question
          return {
            ...t,
            title: shouldRename && t.messages.length <= 2 ? shortTitle : t.title,
            updatedAt: time,
            messages: [...t.messages, userMsg],
          }
        })
      )

      setIsAskingAi(true)
      try {
        const result = await apiRef.current.askAi({
          question,
          conversationId: threadId,
          db,
          schema,
          user,
          roles,
          security,
          connection,
          revenueRule,
        })

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: result.summary,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          queryResult: result,
        }

        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? { ...t, updatedAt: assistantMsg.timestamp, messages: [...t.messages, assistantMsg] }
              : t
          )
        )

        setAuditLogs((prev) => [
          {
            id: `audit-${Date.now()}`,
            timestamp: time,
            userName: user.name,
            userRole: user.role,
            question,
            intent: result.intent,
            tables: result.tables,
            status: result.status,
            executionMs: result.executionMs,
          },
          ...prev,
        ])
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Request failed'
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: `Error: ${msg}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId ? { ...t, messages: [...t.messages, errMsg] } : t
          )
        )
      } finally {
        setIsAskingAi(false)
      }
    },
    [user, activeThreadId, db, schema, roles, security, connection, revenueRule]
  )

  const toggleRolePermission = useCallback((roleId: RoleId, permission: Permission) => {
    setRoles((prev) => {
      const current = prev[roleId]
      if (!current) return prev
      const exists = current.permissions.includes(permission)
      const nextPerms = exists
        ? current.permissions.filter((p) => p !== permission)
        : [...current.permissions, permission]
      return { ...prev, [roleId]: { ...current, permissions: nextPerms } }
    })
    showToast('Updated permission')
  }, [showToast])

  const toggleRoleTable = useCallback((roleId: RoleId, table: CrmTableName) => {
    setRoles((prev) => {
      const current = prev[roleId]
      if (!current) return prev
      const exists = current.allowedTables.includes(table)
      const nextTables = exists
        ? current.allowedTables.filter((t) => t !== table)
        : [...current.allowedTables, table]
      return { ...prev, [roleId]: { ...current, allowedTables: nextTables } }
    })
    showToast('Updated table access')
  }, [showToast])

  const toggleRolePii = useCallback((roleId: RoleId) => {
    setRoles((prev) => {
      const current = prev[roleId]
      if (!current) return prev
      return { ...prev, [roleId]: { ...current, canViewPii: !current.canViewPii } }
    })
    showToast('Updated PII policy')
  }, [showToast])

  const updateSecurity = useCallback((partial: Partial<SecuritySettings>) => {
    setSecurity((prev) => ({ ...prev, ...partial }))
    showToast('Security updated')
  }, [showToast])

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      company,
      updateCompanyConfig,
      user,
      authSource,
      login,
      loginAsDemoRole,
      switchDemoRole,
      logout,
      activeNav,
      setActiveNav,
      can,
      hardwarePermission,
      hardwareScanning,
      requestHardwareCheck,
      declineHardwareCheck,
      resetHardwarePermission,
      hardwareProfile,
      updateHardwareProfile,
      db,
      schema,
      updateTableDescription,
      updateEnumMapping,
      businessDefs,
      revenueRule,
      setRevenueRule,
      buildLlmSchemaJson,
      connection,
      updateConnection,
      testCrmConnection,
      discoverCrmSchema,
      threads,
      activeThreadId,
      setActiveThreadId,
      createNewThread,
      deleteThread,
      isAskingAi,
      sendQuestion,
      roles,
      toggleRolePermission,
      toggleRoleTable,
      toggleRolePii,
      security,
      updateSecurity,
      auditLogs,
      toastMessage,
      showToast,
    }),
    [
      theme,
      toggleTheme,
      company,
      updateCompanyConfig,
      user,
      authSource,
      login,
      loginAsDemoRole,
      switchDemoRole,
      logout,
      activeNav,
      can,
      hardwarePermission,
      hardwareScanning,
      requestHardwareCheck,
      declineHardwareCheck,
      resetHardwarePermission,
      hardwareProfile,
      updateHardwareProfile,
      db,
      schema,
      updateTableDescription,
      updateEnumMapping,
      businessDefs,
      revenueRule,
      setRevenueRule,
      buildLlmSchemaJson,
      connection,
      updateConnection,
      testCrmConnection,
      discoverCrmSchema,
      threads,
      activeThreadId,
      setActiveThreadId,
      createNewThread,
      deleteThread,
      isAskingAi,
      sendQuestion,
      roles,
      toggleRolePermission,
      toggleRoleTable,
      toggleRolePii,
      security,
      updateSecurity,
      auditLogs,
      toastMessage,
      showToast,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
