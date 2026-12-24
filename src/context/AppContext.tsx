import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  createInitialChatThreads,
  createSeedDatabase,
  DEMO_USERS,
  getCompanyConfigFromEnv,
  INITIAL_BUSINESS_DEFINITIONS,
  INITIAL_CONNECTION_CONFIG,
  INITIAL_INTEGRATIONS,
  INITIAL_SCHEMA_TABLES,
  INITIAL_SECURITY_SETTINGS,
  ROLE_DEFINITIONS,
} from '../data/seed'
import { BackendApiClient } from '../services/apiClient'
import { EMPTY_MANUAL_HARDWARE } from '../services/llmAdvisor'
import { hasPermission } from '../services/rbac'
import type {
  AuditLogEntry,
  BackendConversation,
  BackendDataSource,
  BackendDiscoveryRun,
  BackendGlossaryTerm,
  BackendHealthResponse,
  BackendSchema,
  BackendTable,
  BackendTableDetail,
  BusinessDefinition,
  ChatMessage,
  ChatThread,
  CompanyConfig,
  UploadedChatFile,
  CrmApiProvider,
  CrmConnectionConfig,
  CrmDatabase,
  CrmIntegrationItem,
  CrmIntegrationProvider,
  CrmTableName,
  EmployeeUser,
  HardwarePermissionState,
  HardwareProfile,
  HubSpotMcpStartAuthPayload,
  LlmAdvisorResponse,
  LocalLlmCredentialsPayload,
  LocalLlmDiscoverResponse,
  McpToolInfo,
  NavSection,
  OllamaPullProgress,
  Permission,
  PipedriveMcpStartAuthPayload,
  ActiveLlmConfig,
  RevenueRule,
  RoleDefinition,
  RoleId,
  SalesforceMcpStartAuthPayload,
  SchemaTable,
  SecuritySettings,
  ZohoMcpConnectPayload,
  ZohoStartAuthPayload,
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
  signup: (fullName: string, email: string, password: string) => Promise<void>
  startGoogleLogin: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<string>
  resetPassword: (token: string, newPassword: string) => Promise<string>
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
  llmAdvisor: LlmAdvisorResponse | null
  llmAdvisorLoading: boolean
  showFirstLoginAdvisor: boolean
  dismissFirstLoginAdvisor: () => void
  runLlmAdvisorCheck: (openModal?: boolean, force?: boolean) => Promise<void>
  ollamaPullProgress: OllamaPullProgress | null
  pullLocalModel: (tag: string, activateAfterPull?: boolean) => Promise<void>
  switchActiveLlm: (provider: 'ollama' | 'openai_compatible' | 'gemini', ollamaModel?: string) => Promise<void>
  activeLlmConfig: ActiveLlmConfig | null
  refreshLocalLlmStatus: () => Promise<void>
  discoverOrgLocalLlm: (payload: LocalLlmCredentialsPayload) => Promise<LocalLlmDiscoverResponse>
  connectOrgLocalLlm: (payload: LocalLlmCredentialsPayload & { model: string }) => Promise<void>
  disconnectOrgLocalLlm: () => Promise<void>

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

  // Connection & CRM Integrations
  integrations: CrmIntegrationItem[]
  connectProvider: (provider: CrmIntegrationProvider) => Promise<void>
  disconnectProvider: (id: string) => Promise<void>
  connection: CrmConnectionConfig
  updateConnection: (partial: Partial<CrmConnectionConfig>) => void
  testCrmConnection: (onStep: (line: string) => void) => Promise<boolean>
  discoverCrmSchema: (onStep: (line: string) => void) => Promise<void>

  // Live FastAPI Backend State & Actions
  backendHealth: BackendHealthResponse | null
  backendDataSources: BackendDataSource[]
  activeDataSourceId: number | null
  setActiveDataSourceId: (id: number | null) => void
  backendDiscoveryRuns: BackendDiscoveryRun[]
  backendSchemas: BackendSchema[]
  backendTables: BackendTable[]
  backendTableDetail: BackendTableDetail | null
  backendGlossary: BackendGlossaryTerm[]
  backendConversations: BackendConversation[]
  refreshBackendState: () => Promise<void>
  saveBackendDataSource: (name?: string) => Promise<BackendDataSource | null>
  testBackendDataSource: (id: number) => Promise<boolean>
  deleteBackendDataSource: (id: number) => Promise<void>
  enableAllBackendTables: (id: number) => Promise<void>
  loadBackendTableDetail: (tableId: number) => Promise<void>
  saveBackendTableDescription: (tableId: number, description: string | null) => Promise<void>
  toggleBackendTableEnabled: (tableId: number, isEnabled: boolean) => Promise<void>
  saveBackendColumnDescription: (columnId: number, description: string | null) => Promise<void>
  updateBackendColumnSettings: (
    columnId: number,
    settings: { is_queryable?: boolean; is_sensitive?: boolean }
  ) => Promise<void>
  addBackendGlossaryTerm: (payload: {
    term: string
    description: string
    mapped_table_id?: number | null
    mapped_column_id?: number | null
    mapped_value?: string | null
  }) => Promise<void>
  startZohoOAuth: (payload: ZohoStartAuthPayload) => Promise<void>
  startSalesforceOAuth: (payload: SalesforceMcpStartAuthPayload) => Promise<void>
  startHubSpotOAuth: (payload: HubSpotMcpStartAuthPayload) => Promise<void>
  startPipedriveOAuth: (payload: PipedriveMcpStartAuthPayload) => Promise<void>
  connectZohoMcp: (payload: ZohoMcpConnectPayload) => Promise<BackendDataSource | null>
  mcpTools: McpToolInfo[]
  loadZohoMcpTools: (dataSourceId?: number) => Promise<void>
  loadBackendConversationMessages: (conversationId: number) => Promise<void>

  // Chat & AI
  threads: ChatThread[]
  activeThreadId: string
  setActiveThreadId: (id: string) => void
  createNewThread: () => string
  deleteThread: (id: string) => void
  isAskingAi: boolean
  sendQuestion: (question: string, threadId?: string, attachments?: UploadedChatFile[]) => Promise<void>
  uploadChatFile: (file: File) => Promise<UploadedChatFile>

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
  toastLoading: boolean
  showToast: (msg: string, options?: { loading?: boolean }) => void
  clearToast: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function getInitialTheme(): ThemeMode {
  const saved = localStorage.getItem('crm_ai_theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function createInitialApiClient(company: CompanyConfig): BackendApiClient {
  const client = new BackendApiClient(company)
  const savedToken = localStorage.getItem(AUTH_TOKEN_KEY)
  if (savedToken) {
    client.setToken(savedToken)
  }
  return client
}
const AUTH_TOKEN_KEY = 'crm_ai_auth_token'
const AUTH_USER_KEY = 'crm_ai_auth_user'

function getInitialUser(demoMode: boolean): EmployeeUser | null {
  try {
    const rawUser = localStorage.getItem(AUTH_USER_KEY)
    const rawToken = localStorage.getItem(AUTH_TOKEN_KEY)
    if (rawUser && rawToken) {
      return JSON.parse(rawUser) as EmployeeUser
    }
  } catch {
    // ignore corrupted storage
  }
  return demoMode ? DEMO_USERS[0] : null
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [company, setCompany] = useState<CompanyConfig>(getCompanyConfigFromEnv)
  const [user, setUser] = useState<EmployeeUser | null>(() => getInitialUser(company.demoMode))
  const [authSource, setAuthSource] = useState<'fastapi' | 'sandbox'>(() =>
    company.demoMode ? 'sandbox' : 'fastapi'
  )
  const [activeNav, setActiveNav] = useState<NavSection>('overview')

  const [db] = useState<CrmDatabase>(createSeedDatabase)
  const [schema, setSchema] = useState<SchemaTable[]>(INITIAL_SCHEMA_TABLES)
  const [businessDefs, setBusinessDefs] = useState<BusinessDefinition[]>(INITIAL_BUSINESS_DEFINITIONS)
  const [revenueRule, setRevenueRuleState] = useState<RevenueRule>('completed_orders')
  const [integrations, setIntegrations] = useState<CrmIntegrationItem[]>(INITIAL_INTEGRATIONS)
  const [connection, setConnection] = useState<CrmConnectionConfig>(() =>
    company.demoMode
      ? INITIAL_CONNECTION_CONFIG
      : {
          ...INITIAL_CONNECTION_CONFIG,
          connected: false,
          schemaDiscovered: false,
          lastSyncedAt: '',
          host: '',
          port: '5432',
          databaseName: '',
          schemaName: '',
          username: '',
          passwordMasked: '',
          readOnlyRoleVerified: false,
        }
  )
  const [threads, setThreads] = useState<ChatThread[]>(createInitialChatThreads)
  const [activeThreadId, setActiveThreadId] = useState<string>('thread-welcome')
  const [isAskingAi, setIsAskingAi] = useState(false)

  const [roles, setRoles] = useState<Record<string, RoleDefinition>>(ROLE_DEFINITIONS)
  const [security, setSecurity] = useState<SecuritySettings>(INITIAL_SECURITY_SETTINGS)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [toastLoading, setToastLoading] = useState<boolean>(false)
  const [hardwarePermission, setHardwarePermission] = useState<HardwarePermissionState>('prompt')
  const [hardwareScanning, setHardwareScanning] = useState<boolean>(false)
  const [hardwareProfile, setHardwareProfile] = useState<HardwareProfile>(EMPTY_MANUAL_HARDWARE)
  const [llmAdvisor, setLlmAdvisor] = useState<LlmAdvisorResponse | null>(null)
  const [llmAdvisorLoading, setLlmAdvisorLoading] = useState<boolean>(false)
  const [showFirstLoginAdvisor, setShowFirstLoginAdvisor] = useState<boolean>(false)
  const [ollamaPullProgress, setOllamaPullProgress] = useState<OllamaPullProgress | null>(null)
  const [activeLlmConfig, setActiveLlmConfig] = useState<ActiveLlmConfig | null>(null)

  const [backendHealth, setBackendHealth] = useState<BackendHealthResponse | null>(null)
  const [backendDataSources, setBackendDataSources] = useState<BackendDataSource[]>([])
  const [activeDataSourceId, setActiveDataSourceId] = useState<number | null>(null)
  const [backendDiscoveryRuns, setBackendDiscoveryRuns] = useState<BackendDiscoveryRun[]>([])
  const [backendSchemas, setBackendSchemas] = useState<BackendSchema[]>([])
  const [backendTables, setBackendTables] = useState<BackendTable[]>([])
  const [backendTableDetail, setBackendTableDetail] = useState<BackendTableDetail | null>(null)
  const [backendGlossary, setBackendGlossary] = useState<BackendGlossaryTerm[]>([])
  const [backendConversations, setBackendConversations] = useState<BackendConversation[]>([])
  const [mcpTools, setMcpTools] = useState<McpToolInfo[]>([])
  const backendThreadMapRef = useRef<Record<string, number>>({})

  const apiRef = useRef<BackendApiClient>(createInitialApiClient(company))
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('crm_ai_theme', theme)
  }, [theme])

  useEffect(() => {
    apiRef.current.updateConfig(company)
  }, [company])

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    setToastMessage(null)
    setToastLoading(false)
  }, [])

  const showToast = useCallback((msg: string, options?: { loading?: boolean }) => {
    const isLoading = Boolean(options?.loading)
    setToastMessage(msg)
    setToastLoading(isLoading)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    if (!isLoading) {
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null)
        setToastLoading(false)
      }, 2400)
    }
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
    localStorage.setItem(AUTH_TOKEN_KEY, res.token)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user))
    setUser(res.user)
    setAuthSource(res.source)
    setActiveNav('overview')
    showToast(`Signed in as ${res.user.name}`)
  }, [showToast])

  const signup = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await apiRef.current.signup(fullName, email, password)
    localStorage.setItem(AUTH_TOKEN_KEY, res.token)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user))
    setUser(res.user)
    setAuthSource(res.source)
    setActiveNav('connect')
    showToast(`Welcome, ${res.user.name}`)
  }, [showToast])

  const startGoogleLogin = useCallback(async () => {
    if (company.demoMode) {
      showToast('Switch off Sandbox Mode in Settings to use Google Sign-In')
      return
    }
    const res = await apiRef.current.startGoogleAuth()
    window.location.assign(res.authorize_url)
  }, [company.demoMode, showToast])

  const requestPasswordReset = useCallback(async (email: string) => {
    const res = await apiRef.current.requestPasswordReset(email)
    return res.message
  }, [])

  const resetPassword = useCallback(async (token: string, newPassword: string) => {
    const res = await apiRef.current.resetPassword(token, newPassword)
    return res.message
  }, [])

  useEffect(() => {
    const hash = window.location.hash
    if (!hash || (!hash.includes('google_token=') && !hash.includes('google_error='))) return
    const params = new URLSearchParams(hash.slice(1))
    const gErr = params.get('google_error')
    if (gErr) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      showToast(`Google sign-in failed: ${gErr}`)
      return
    }
    const gToken = params.get('google_token')
    if (gToken) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      apiRef.current.setToken(gToken)
      localStorage.setItem(AUTH_TOKEN_KEY, gToken)
      void apiRef.current
        .getMe()
        .then((me) => {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(me))
          setUser(me)
          setAuthSource('fastapi')
          setActiveNav('overview')
          showToast(`Signed in as ${me.name}`)
        })
        .catch((err) => {
          localStorage.removeItem(AUTH_TOKEN_KEY)
          localStorage.removeItem(AUTH_USER_KEY)
          apiRef.current.setToken(null)
          showToast(err instanceof Error ? err.message : 'Google sign-in failed')
        })
    }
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

  const advisorDismissedRef = useRef(false)
  const runLlmAdvisorCheck = useCallback(
    async (openModal = false, force = false) => {
      if (company.demoMode) return
      setLlmAdvisorLoading(true)
      if (openModal) {
        advisorDismissedRef.current = false
        setShowFirstLoginAdvisor(true)
      }
      try {
        let gpuNameHint: string | undefined
        try {
          const canvas = document.createElement('canvas')
          const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
          if (gl && 'getExtension' in gl) {
            const dbg = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info')
            if (dbg) {
              const renderer = (gl as WebGLRenderingContext).getParameter(dbg.UNMASKED_RENDERER_WEBGL)
              if (typeof renderer === 'string' && renderer.trim()) {
                const cleaned = renderer
                  .replace(/^ANGLE\s*\([^,]+,\s*/i, '')
                  .replace(/\s*\(0x[0-9a-f]+\).*$/i, '')
                  .replace(/\s*Direct3D\d+.*$/i, '')
                  .replace(/\)\s*$/, '')
                  .trim()
                const candidate = (cleaned || renderer.trim()).trim()
                if (
                  candidate &&
                  !['brave', 'firefox', 'safari', 'webkit', 'generic'].includes(candidate.toLowerCase())
                ) {
                  gpuNameHint = candidate
                }
              }
            }
          }
        } catch {
          // ignore WebGL probe failure
        }

        const res = await apiRef.current.runLlmAdvisor({
          ...(gpuNameHint ? { gpuNameHint } : {}),
          force,
        })
        setLlmAdvisor(res)
        setHardwareProfile({
          source: 'fastapi_backend',
          cpuModel: res.hardware.cpu_model,
          cpuCores: res.hardware.cpu_cores,
          systemRamGb: res.hardware.system_ram_gb,
          freeRamGb: res.hardware.free_ram_gb,
          gpuName: res.hardware.gpu_name,
          vramGb: res.hardware.vram_gb,
          diskFreeGb: res.hardware.disk_free_gb,
          platform: res.hardware.platform,
          gpus: res.hardware.gpus ?? [],
        })
        setHardwarePermission('granted')
        if (res.active_llm?.ollama_model) {
          setCompany((prev) => ({ ...prev, ollamaModel: res.active_llm.ollama_model }))
        }
        if (openModal && !advisorDismissedRef.current) {
          setShowFirstLoginAdvisor(true)
        }
      } catch (err) {
        if (openModal) {
          setShowFirstLoginAdvisor(false)
        }
        showToast(err instanceof Error ? err.message : 'Local LLM advisor check failed')
      } finally {
        setLlmAdvisorLoading(false)
      }
    },
    [company.demoMode, showToast]
  )

  const dismissFirstLoginAdvisor = useCallback(() => {
    advisorDismissedRef.current = true
    if (user?.id) {
      localStorage.setItem(`crm_ai_llm_onboarded_${user.id}`, '1')
    }
    setShowFirstLoginAdvisor(false)
  }, [user?.id])

  const switchActiveLlm = useCallback(
    async (provider: 'ollama' | 'openai_compatible' | 'gemini', ollamaModel?: string) => {
      const res = await apiRef.current.updateActiveLlmConfig({
        provider,
        ollama_model: ollamaModel,
      })
      setActiveLlmConfig(res.active_llm)
      setCompany((prev) => ({
        ...prev,
        ollamaModel: res.active_llm.ollama_model || prev.ollamaModel,
      }))
      setLlmAdvisor((prev) => (prev ? { ...prev, active_llm: res.active_llm } : prev))
      showToast(
        provider === 'gemini'
          ? `Switched to Gemini (${res.active_llm.gemini_model})`
          : `Switched to local LLM (${res.active_llm.active_model})`
      )
    },
    [showToast]
  )

  const refreshLocalLlmStatus = useCallback(async () => {
    if (company.demoMode) return
    try {
      const res = await apiRef.current.getLocalLlmStatus()
      setActiveLlmConfig(res.active_llm)
      if (res.active_llm?.provider !== 'gemini' && res.active_llm?.active_model) {
        setCompany((prev) => ({
          ...prev,
          ollamaModel: res.active_llm.active_model || prev.ollamaModel,
        }))
      }
    } catch {
      // ignore if backend not reachable
    }
  }, [company.demoMode])

  const discoverOrgLocalLlm = useCallback(
    async (payload: LocalLlmCredentialsPayload): Promise<LocalLlmDiscoverResponse> => {
      return apiRef.current.discoverLocalLlmModels(payload)
    },
    []
  )

  const connectOrgLocalLlm = useCallback(
    async (payload: LocalLlmCredentialsPayload & { model: string }) => {
      const res = await apiRef.current.connectLocalLlm(payload)
      setActiveLlmConfig(res.active_llm)
      setCompany((prev) => ({
        ...prev,
        ollamaModel: res.active_llm.active_model || prev.ollamaModel,
      }))
      showToast(`Connected local LLM: ${res.active_llm.active_model}`)
    },
    [showToast]
  )

  const disconnectOrgLocalLlm = useCallback(async () => {
    const res = await apiRef.current.disconnectLocalLlm()
    setActiveLlmConfig(res.active_llm)
    showToast('Disconnected custom local LLM (reverted to default)')
  }, [showToast])

  const pullLocalModel = useCallback(
    async (tag: string, activateAfterPull = true) => {
      setOllamaPullProgress({ model: tag, status: 'starting', percent: 0 })
      try {
        await apiRef.current.pullOllamaModel(tag, (prog) => {
          setOllamaPullProgress(prog)
        })
        const refreshed = await apiRef.current.getOllamaModels()
        setLlmAdvisor((prev) =>
          prev
            ? {
                ...prev,
                ollama_reachable: refreshed.ollama_reachable,
                installed_models: refreshed.installed_models,
                active_llm: refreshed.active_llm,
              }
            : prev
        )
        if (activateAfterPull) {
          await switchActiveLlm('ollama', tag)
          if (user?.id) {
            localStorage.setItem(`crm_ai_llm_onboarded_${user.id}`, '1')
          }
          setShowFirstLoginAdvisor(false)
        } else {
          showToast(`Downloaded ${tag} to local Ollama`)
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to download model'
        setOllamaPullProgress({ model: tag, status: 'error', error: msg })
        showToast(msg)
      }
    },
    [showToast, switchActiveLlm, user?.id]
  )

  useEffect(() => {
    if (!user || company.demoMode || authSource !== 'fastapi') return
    let cancelled = false
    void refreshLocalLlmStatus()
    const syncHardwareFromDb = async () => {
      try {
        const saved = await apiRef.current.getSavedLlmAdvisor()
        if (cancelled) return
        if (saved.already_detected) {
          setLlmAdvisor(saved)
          setHardwareProfile({
            source: 'fastapi_backend',
            cpuModel: saved.hardware.cpu_model,
            cpuCores: saved.hardware.cpu_cores,
            systemRamGb: saved.hardware.system_ram_gb,
            freeRamGb: saved.hardware.free_ram_gb,
            gpuName: saved.hardware.gpu_name,
            vramGb: saved.hardware.vram_gb,
            diskFreeGb: saved.hardware.disk_free_gb,
            platform: saved.hardware.platform,
            gpus: saved.hardware.gpus ?? [],
          })
          setHardwarePermission('granted')
          localStorage.setItem(`crm_ai_llm_onboarded_${user.id}`, '1')
          return
        }
      } catch {
        // Fall through to first-time detection if saved fetch fails
      }
      if (!cancelled) {
        const key = `crm_ai_llm_onboarded_${user.id}`
        if (!localStorage.getItem(key)) {
          void runLlmAdvisorCheck(true, false)
        }
      }
    }
    void syncHardwareFromDb()
    return () => {
      cancelled = true
    }
  }, [user?.id, company.demoMode, authSource, runLlmAdvisorCheck, refreshLocalLlmStatus])

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
    apiRef.current.setToken(null)
    backendThreadMapRef.current = {}
    setUser(null)
    setBackendDataSources([])
    setActiveDataSourceId(null)
    setBackendTables([])
    setBackendTableDetail(null)
    setBackendConversations([])
    setThreads(createInitialChatThreads())
    setActiveThreadId('thread-welcome')
    setIntegrations(INITIAL_INTEGRATIONS)
    setHardwarePermission('prompt')
    setHardwareProfile(EMPTY_MANUAL_HARDWARE)
    setLlmAdvisor(null)
    setShowFirstLoginAdvisor(false)
    setOllamaPullProgress(null)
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

  const loadDataSourceMetadata = useCallback(async (dsId: number) => {
    if (company.demoMode) return
    try {
      const [runs, schemas, tables, glossary] = await Promise.all([
        apiRef.current.getDiscoveryStatus(dsId),
        apiRef.current.listSchemas(dsId),
        apiRef.current.listTables(dsId),
        apiRef.current.listGlossaryTerms(dsId),
      ])
      setBackendDiscoveryRuns(runs)
      setBackendSchemas(schemas)
      setBackendTables(tables)
      setBackendGlossary(glossary)
      if (tables.length > 0) {
        const detail = await apiRef.current.getTableDetail(tables[0].id)
        setBackendTableDetail(detail)
      } else {
        setBackendTableDetail(null)
      }
    } catch {
      // Metadata may not exist yet before first schema discovery
    }
  }, [company.demoMode])

  const refreshBackendState = useCallback(async () => {
    if (company.demoMode) {
      setBackendHealth({
        status: 'ok',
        internal_db: 'connected',
        ollama: { reachable: true, configured_model: company.ollamaModel },
      })
      return
    }
    if (!user) {
      try {
        const health = await apiRef.current.checkHealth()
        setBackendHealth(health)
      } catch {
        // ignore pre-login health check failure
      }
      return
    }
    try {
      const [health, sources, convs] = await Promise.all([
        apiRef.current.checkHealth(),
        apiRef.current.listDataSources(),
        apiRef.current.listConversations(),
      ])
      setBackendHealth(health)
      setBackendDataSources(sources)
      setBackendConversations(convs)

      if (convs.length > 0) {
        for (const conv of convs) {
          const tid = `backend-conv-${conv.id}`
          backendThreadMapRef.current[`${tid}:${conv.data_source_id}`] = conv.id
        }
        setThreads((prev) => {
          const existingById = new Map(prev.map((t) => [t.id, t]))
          const drafts = prev.filter((t) => !t.id.startsWith('backend-conv-') && t.id !== 'thread-welcome')
          const savedThreads: ChatThread[] = convs.map((conv) => {
            const tid = `backend-conv-${conv.id}`
            const existing = existingById.get(tid)
            const timeLabel = new Date(conv.created_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
            return (
              existing ?? {
                id: tid,
                title: conv.title || `Conversation #${conv.id}`,
                createdAt: timeLabel,
                updatedAt: timeLabel,
                messages: [],
              }
            )
          })
          return [...drafts, ...savedThreads]
        })
      } else {
        setThreads((prev) => {
          const drafts = prev.filter((t) => !t.id.startsWith('backend-conv-'))
          return drafts.length > 0 ? drafts : createInitialChatThreads()
        })
      }

      // Sync connector card statuses with real saved backend data sources
      const sqlDialects = new Set(['mysql', 'postgresql', 'sqlite', 'mssql', 'oracle'])
      const hasMcp = sources.some((s) => s.database_type === 'zoho_mcp')
      const hasSfMcp = sources.some((s) => s.database_type === 'salesforce_mcp')
      const hasHubSpotMcp = sources.some((s) => s.database_type === 'hubspot_mcp')
      const hasPipedriveMcp = sources.some((s) => s.database_type === 'pipedrive_mcp')
      const hasSql = sources.some((s) => sqlDialects.has(s.database_type))
      setIntegrations((prev) =>
        prev.map((item) => {
          if (item.provider === 'zoho_mcp') {
            return { ...item, status: hasMcp ? 'connected' : 'available', lastSyncedAt: hasMcp ? 'Live MCP' : undefined }
          }
          if (item.provider === 'salesforce') {
            return {
              ...item,
              status: hasSfMcp ? 'connected' : 'available',
              lastSyncedAt: hasSfMcp ? 'Salesforce MCP' : undefined,
            }
          }
          if (item.provider === 'hubspot') {
            return {
              ...item,
              status: hasHubSpotMcp ? 'connected' : 'available',
              lastSyncedAt: hasHubSpotMcp ? 'HubSpot MCP' : undefined,
            }
          }
          if (item.provider === 'pipedrive') {
            return {
              ...item,
              status: hasPipedriveMcp ? 'connected' : 'available',
              lastSyncedAt: hasPipedriveMcp ? 'Pipedrive MCP' : undefined,
            }
          }
          if (item.provider === 'database') {
            return { ...item, status: hasSql ? 'connected' : 'available', lastSyncedAt: hasSql ? 'SQL Connected' : undefined }
          }
          return item
        })
      )

      const params = new URLSearchParams(window.location.search)
      const sfDsId = params.get('ds_id')
      if (params.get('salesforce') === 'connected' && sfDsId) {
        const parsedId = Number(sfDsId)
        if (Number.isFinite(parsedId)) {
          setActiveDataSourceId(parsedId)
          setIntegrations((prev) =>
            prev.map((item) =>
              item.provider === 'salesforce'
                ? { ...item, status: 'connected', lastSyncedAt: 'Salesforce MCP' }
                : item
            )
          )
          showToast(`Salesforce MCP connected (Data Source #${parsedId})`)
          window.history.replaceState({}, '', window.location.pathname)
          return
        }
      }
      if (params.get('hubspot_connected') === '1' && sfDsId) {
        const parsedId = Number(sfDsId)
        if (Number.isFinite(parsedId)) {
          setActiveDataSourceId(parsedId)
          setIntegrations((prev) =>
            prev.map((item) =>
              item.provider === 'hubspot'
                ? { ...item, status: 'connected', lastSyncedAt: 'HubSpot MCP' }
                : item
            )
          )
          showToast(`HubSpot MCP connected (Data Source #${parsedId})`)
          window.history.replaceState({}, '', window.location.pathname)
          return
        }
      }
      if (params.get('pipedrive_connected') === '1' && sfDsId) {
        const parsedId = Number(sfDsId)
        if (Number.isFinite(parsedId)) {
          setActiveDataSourceId(parsedId)
          setIntegrations((prev) =>
            prev.map((item) =>
              item.provider === 'pipedrive'
                ? { ...item, status: 'connected', lastSyncedAt: 'Pipedrive MCP' }
                : item
            )
          )
          showToast(`Pipedrive MCP connected (Data Source #${parsedId})`)
          window.history.replaceState({}, '', window.location.pathname)
          return
        }
      }
      const zohoDsId = params.get('ds_id')
      if (params.get('zoho_connected') === '1' && zohoDsId) {
        const parsedId = Number(zohoDsId)
        if (Number.isFinite(parsedId)) {
          setActiveDataSourceId(parsedId)
          setIntegrations((prev) =>
            prev.map((item) =>
              item.provider === 'zoho_people'
                ? { ...item, status: 'connected', lastSyncedAt: 'OAuth Connected' }
                : item
            )
          )
          showToast(`Zoho People connected (Data Source #${parsedId})`)
          window.history.replaceState({}, '', window.location.pathname)
          return
        }
      }

      if (sources.length > 0 && activeDataSourceId === null) {
        setActiveDataSourceId(sources[0].id)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reach FastAPI backend')
    }
  }, [company.demoMode, company.ollamaModel, activeDataSourceId, user?.id, showToast])

  useEffect(() => {
    void refreshBackendState()
  }, [refreshBackendState])

  useEffect(() => {
    if (!company.demoMode && activeDataSourceId !== null) {
      void loadDataSourceMetadata(activeDataSourceId)
    }
  }, [company.demoMode, activeDataSourceId, loadDataSourceMetadata])

  const connectProvider = useCallback(
    async (provider: CrmIntegrationProvider) => {
      const res = await apiRef.current.connectIntegration(provider, connection)
      if (res.status === 'oauth_redirect' && res.authorizationUrl) {
        window.location.href = res.authorizationUrl
        return
      }
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      setIntegrations((prev) =>
        prev.map((item) =>
          item.provider === provider ? { ...item, status: 'connected', lastSyncedAt: now } : item
        )
      )
      if (provider === 'database') {
        setConnection((prev) => ({ ...prev, mode: 'database', connected: true, lastSyncedAt: now }))
      } else {
        const providerMap: Record<Exclude<CrmIntegrationProvider, 'database'>, { label: CrmApiProvider; endpoint: string }> = {
          zoho_mcp: { label: 'Zoho MCP (Server)', endpoint: 'https://server-supernova.zohomcp.in/mcp/.../message' },
          zoho_people: { label: 'Zoho People OAuth', endpoint: 'https://people.zoho.in/people/api' },
          zoho_crm: { label: 'Zoho CRM API', endpoint: 'https://www.zohoapis.com/crm/v6' },
          salesforce: { label: 'Salesforce REST', endpoint: 'https://login.salesforce.com/services/data/v60.0' },
          hubspot: { label: 'HubSpot CRM v3', endpoint: 'https://api.hubapi.com/crm/v3' },
          pipedrive: { label: 'Pipedrive REST', endpoint: 'https://api.pipedrive.com/v1' },
          dynamics365: { label: 'Microsoft Dynamics 365', endpoint: 'https://org.api.crm.dynamics.com/api/data/v9.2' },
          freshsales: { label: 'Freshsales CRM', endpoint: 'https://domain.freshsales.io/api' },
        }
        const meta = providerMap[provider]
        setConnection((prev) => ({
          ...prev,
          mode: 'api',
          apiProvider: meta.label,
          apiBaseEndpoint: meta.endpoint,
          connected: true,
          lastSyncedAt: now,
        }))
      }
      showToast(`Connected ${provider.replace('_', ' ')}`)
    },
    [connection, showToast]
  )

  const disconnectProvider = useCallback(
    async (id: string) => {
      await apiRef.current.disconnectIntegration(id)
      setIntegrations((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: 'available', lastSyncedAt: undefined } : item
        )
      )
      showToast('Integration disconnected')
    },
    [showToast]
  )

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
      const result = await apiRef.current.discoverSchema(
        connection,
        schema,
        activeDataSourceId ?? undefined
      )
      for (const line of result.steps) {
        onStep(line)
        await new Promise((r) => setTimeout(r, 200))
      }
      if (!company.demoMode && activeDataSourceId !== null) {
        await loadDataSourceMetadata(activeDataSourceId)
      }
      setConnection((prev) => ({
        ...prev,
        schemaDiscovered: true,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
      showToast(`Discovered ${result.tableCount} tables`)
    },
    [connection, schema, activeDataSourceId, company.demoMode, loadDataSourceMetadata, showToast]
  )

  const saveBackendDataSource = useCallback(
    async (name?: string): Promise<BackendDataSource | null> => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to save to FastAPI')
        return null
      }
      const created = await apiRef.current.createDataSource(connection, name)
      try {
        await apiRef.current.discoverDataSourceSchema(created.id)
        await apiRef.current.enableAllTablesAndColumns(created.id)
      } catch {
        // User can still trigger discovery manually if source is unreachable
      }
      setBackendDataSources((prev) => [created, ...prev])
      setActiveDataSourceId(created.id)
      setConnection((prev) => ({ ...prev, connected: true, schemaDiscovered: true }))
      await refreshBackendState()
      await loadDataSourceMetadata(created.id)
      showToast(`Connected & discovered "${created.name}" (#${created.id})`)
      return created
    },
    [company.demoMode, connection, refreshBackendState, loadDataSourceMetadata, showToast]
  )

  const testBackendDataSource = useCallback(
    async (id: number): Promise<boolean> => {
      const res = await apiRef.current.testSavedDataSource(id)
      showToast(res.success ? `✓ ${res.message}` : `✗ ${res.message}`)
      await refreshBackendState()
      return res.success
    },
    [refreshBackendState, showToast]
  )

  const deleteBackendDataSource = useCallback(
    async (id: number) => {
      await apiRef.current.deleteDataSource(id)
      setBackendDataSources((prev) => prev.filter((ds) => ds.id !== id))
      if (activeDataSourceId === id) {
        setActiveDataSourceId(null)
        setBackendTables([])
        setBackendSchemas([])
        setBackendTableDetail(null)
      }
      showToast(`Deleted data source #${id}`)
    },
    [activeDataSourceId, showToast]
  )

  const enableAllBackendTables = useCallback(
    async (id: number) => {
      const res = await apiRef.current.enableAllTablesAndColumns(id)
      await loadDataSourceMetadata(id)
      showToast(`Enabled ${res.tables_enabled ?? 0} tables & ${res.columns_enabled ?? 0} columns`)
    },
    [loadDataSourceMetadata, showToast]
  )

  const loadBackendTableDetail = useCallback(async (tableId: number) => {
    const detail = await apiRef.current.getTableDetail(tableId)
    setBackendTableDetail(detail)
  }, [])

  const saveBackendTableDescription = useCallback(
    async (tableId: number, description: string | null) => {
      const updated = await apiRef.current.updateTableDescription(tableId, description)
      setBackendTables((prev) => prev.map((t) => (t.id === tableId ? updated : t)))
      setBackendTableDetail((prev) => (prev && prev.id === tableId ? { ...prev, ...updated } : prev))
      showToast('Table description saved')
    },
    [showToast]
  )

  const toggleBackendTableEnabled = useCallback(
    async (tableId: number, isEnabled: boolean) => {
      const updated = await apiRef.current.updateTableQuerySettings(tableId, isEnabled)
      setBackendTables((prev) => prev.map((t) => (t.id === tableId ? updated : t)))
      setBackendTableDetail((prev) => (prev && prev.id === tableId ? { ...prev, ...updated } : prev))
      showToast(isEnabled ? 'Table enabled for AI' : 'Table disabled for AI')
    },
    [showToast]
  )

  const saveBackendColumnDescription = useCallback(
    async (columnId: number, description: string | null) => {
      const updated = await apiRef.current.updateColumnDescription(columnId, description)
      setBackendTableDetail((prev) =>
        prev
          ? { ...prev, columns: prev.columns.map((c) => (c.id === columnId ? updated : c)) }
          : prev
      )
      showToast('Column description saved')
    },
    [showToast]
  )

  const updateBackendColumnSettings = useCallback(
    async (columnId: number, settings: { is_queryable?: boolean; is_sensitive?: boolean }) => {
      const updated = await apiRef.current.updateColumnQuerySettings(columnId, settings)
      setBackendTableDetail((prev) =>
        prev
          ? { ...prev, columns: prev.columns.map((c) => (c.id === columnId ? updated : c)) }
          : prev
      )
      showToast('Column settings updated')
    },
    [showToast]
  )

  const addBackendGlossaryTerm = useCallback(
    async (payload: {
      term: string
      description: string
      mapped_table_id?: number | null
      mapped_column_id?: number | null
      mapped_value?: string | null
    }) => {
      if (!activeDataSourceId) {
        showToast('Select a data source first')
        return
      }
      const created = await apiRef.current.createGlossaryTerm({
        data_source_id: activeDataSourceId,
        ...payload,
      })
      setBackendGlossary((prev) => [...prev, created])
      showToast(`Added glossary term "${created.term}"`)
    },
    [activeDataSourceId, showToast]
  )

  const startZohoOAuth = useCallback(
    async (payload: ZohoStartAuthPayload) => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to run live Zoho OAuth')
        return
      }
      const res = await apiRef.current.startZohoOAuth(payload)
      window.location.href = res.authorize_url
    },
    [company.demoMode, showToast]
  )

  const startSalesforceOAuth = useCallback(
    async (payload: SalesforceMcpStartAuthPayload) => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to connect Salesforce MCP')
        return
      }
      const res = await apiRef.current.startSalesforceOAuth(payload)
      window.location.assign(res.authorize_url)
    },
    [company.demoMode, showToast]
  )

  const startHubSpotOAuth = useCallback(
    async (payload: HubSpotMcpStartAuthPayload) => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to connect HubSpot MCP')
        return
      }
      const res = await apiRef.current.startHubSpotOAuth(payload)
      window.location.assign(res.authorize_url)
    },
    [company.demoMode, showToast]
  )

  const startPipedriveOAuth = useCallback(
    async (payload: PipedriveMcpStartAuthPayload) => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to connect Pipedrive MCP')
        return
      }
      const res = await apiRef.current.startPipedriveOAuth(payload)
      window.location.assign(res.authorize_url)
    },
    [company.demoMode, showToast]
  )

  const connectZohoMcp = useCallback(
    async (payload: ZohoMcpConnectPayload): Promise<BackendDataSource | null> => {
      if (company.demoMode) {
        showToast('Switch off Sandbox Mode in Settings to connect Zoho MCP')
        return null
      }
      const created = await apiRef.current.connectZohoMcp(payload)
      setActiveDataSourceId(created.id)
      await refreshBackendState()
      await loadDataSourceMetadata(created.id)
      try {
        const tools = await apiRef.current.listZohoMcpTools(created.id)
        setMcpTools(tools)
      } catch {
        // Optional live tool inspection
      }
      showToast(`Connected Zoho MCP "${created.name}" (#${created.id})`)
      return created
    },
    [company.demoMode, refreshBackendState, loadDataSourceMetadata, showToast]
  )

  const loadZohoMcpTools = useCallback(
    async (dataSourceId?: number) => {
      if (company.demoMode) return
      const tools = await apiRef.current.listZohoMcpTools(dataSourceId ?? activeDataSourceId ?? undefined)
      setMcpTools(tools)
      showToast(`Loaded ${tools.length} MCP tools`)
    },
    [company.demoMode, activeDataSourceId, showToast]
  )

  const loadBackendConversationMessages = useCallback(
    async (conversationId: number) => {
      const msgs = await apiRef.current.listConversationMessages(conversationId)
      const threadId = `backend-conv-${conversationId}`
      const convMeta = backendConversations.find((c) => c.id === conversationId)
      const dsId = convMeta?.data_source_id ?? activeDataSourceId ?? 0
      backendThreadMapRef.current[`${threadId}:${dsId}`] = conversationId
      if (convMeta?.data_source_id && convMeta.data_source_id !== activeDataSourceId) {
        setActiveDataSourceId(convMeta.data_source_id)
      }
      const mapped: ChatMessage[] = msgs.map((m) => ({
        id: `bmsg-${m.id}`,
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
        timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
      setThreads((prev) => {
        const exists = prev.some((t) => t.id === threadId)
        if (exists) {
          return prev.map((t) => (t.id === threadId ? { ...t, messages: mapped } : t))
        }
        const timeLabel = convMeta
          ? new Date(convMeta.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''
        return [
          {
            id: threadId,
            title: convMeta?.title || `Conversation #${conversationId}`,
            createdAt: timeLabel,
            updatedAt: timeLabel,
            messages: mapped,
          },
          ...prev,
        ]
      })
      setActiveThreadId(threadId)
    },
    [backendConversations, activeDataSourceId]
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
      if (!company.demoMode && id.startsWith('backend-conv-')) {
        const convId = Number(id.replace('backend-conv-', ''))
        if (Number.isFinite(convId)) {
          void apiRef.current
            .deleteConversation(convId)
            .then(() => {
              setBackendConversations((prev) => prev.filter((c) => c.id !== convId))
            })
            .catch(() => {
              showToast(`Failed to delete conversation #${convId}`)
            })
        }
      }
      const remaining = threads.filter((t) => t.id !== id)
      if (remaining.length === 0) {
        const fresh = createInitialChatThreads()
        setThreads(fresh)
        setActiveThreadId(fresh[0].id)
      } else {
        setThreads(remaining)
        if (activeThreadId === id) {
          setActiveThreadId(remaining[0].id)
        }
      }
    },
    [activeThreadId, company.demoMode, showToast, threads]
  )

  const uploadChatFile = useCallback(async (file: File) => {
    return await apiRef.current.uploadChatFile(file)
  }, [])

  const sendQuestion = useCallback(
    async (rawQuestion: string, targetThreadId?: string, attachments?: UploadedChatFile[]) => {
      const question = rawQuestion.trim()
      if (!question || !user) return

      const threadId = targetThreadId ?? activeThreadId
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: question,
        timestamp: time,
        ...(attachments && attachments.length > 0 ? { attachments } : {}),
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
      showToast('Querying AI assistant…', { loading: true })
      try {
        const convMapKey = `${threadId}:${activeDataSourceId ?? 0}`
        const result = await apiRef.current.askAi({
          question,
          conversationId: threadId,
          backendConversationId: backendThreadMapRef.current[convMapKey],
          dataSourceId: activeDataSourceId ?? undefined,
          fileIds: attachments?.map((f) => f.id),
          db,
          schema,
          user,
          roles,
          security,
          connection,
          revenueRule,
        })

        if (result.backendConversationId) {
          backendThreadMapRef.current[convMapKey] = result.backendConversationId
          if (!company.demoMode) {
            void apiRef.current.listConversations().then(setBackendConversations).catch(() => {})
          }
        }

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
        clearToast()
      }
    },
    [user, activeThreadId, activeDataSourceId, company.demoMode, db, schema, roles, security, connection, revenueRule]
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
      signup,
      startGoogleLogin,
      requestPasswordReset,
      resetPassword,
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
      llmAdvisor,
      llmAdvisorLoading,
      showFirstLoginAdvisor,
      dismissFirstLoginAdvisor,
      runLlmAdvisorCheck,
      ollamaPullProgress,
      pullLocalModel,
      switchActiveLlm,
      activeLlmConfig,
      refreshLocalLlmStatus,
      discoverOrgLocalLlm,
      connectOrgLocalLlm,
      disconnectOrgLocalLlm,
      db,
      schema,
      updateTableDescription,
      updateEnumMapping,
      businessDefs,
      revenueRule,
      setRevenueRule,
      buildLlmSchemaJson,
      integrations,
      connectProvider,
      disconnectProvider,
      connection,
      updateConnection,
      testCrmConnection,
      discoverCrmSchema,
      backendHealth,
      backendDataSources,
      activeDataSourceId,
      setActiveDataSourceId,
      backendDiscoveryRuns,
      backendSchemas,
      backendTables,
      backendTableDetail,
      backendGlossary,
      backendConversations,
      refreshBackendState,
      saveBackendDataSource,
      testBackendDataSource,
      deleteBackendDataSource,
      enableAllBackendTables,
      loadBackendTableDetail,
      saveBackendTableDescription,
      toggleBackendTableEnabled,
      saveBackendColumnDescription,
      updateBackendColumnSettings,
      addBackendGlossaryTerm,
      startZohoOAuth,
      startSalesforceOAuth,
      startHubSpotOAuth,
      startPipedriveOAuth,
      connectZohoMcp,
      mcpTools,
      loadZohoMcpTools,
      loadBackendConversationMessages,
      threads,
      activeThreadId,
      setActiveThreadId,
      createNewThread,
      deleteThread,
      isAskingAi,
      sendQuestion,
      uploadChatFile,
      roles,
      toggleRolePermission,
      toggleRoleTable,
      toggleRolePii,
      security,
      updateSecurity,
      auditLogs,
      toastMessage,
      toastLoading,
      showToast,
      clearToast,
    }),
    [
      theme,
      toggleTheme,
      company,
      updateCompanyConfig,
      user,
      authSource,
      login,
      signup,
      startGoogleLogin,
      requestPasswordReset,
      resetPassword,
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
      llmAdvisor,
      llmAdvisorLoading,
      showFirstLoginAdvisor,
      dismissFirstLoginAdvisor,
      runLlmAdvisorCheck,
      ollamaPullProgress,
      pullLocalModel,
      switchActiveLlm,
      activeLlmConfig,
      refreshLocalLlmStatus,
      discoverOrgLocalLlm,
      connectOrgLocalLlm,
      disconnectOrgLocalLlm,
      db,
      schema,
      updateTableDescription,
      updateEnumMapping,
      businessDefs,
      revenueRule,
      setRevenueRule,
      buildLlmSchemaJson,
      integrations,
      connectProvider,
      disconnectProvider,
      connection,
      updateConnection,
      testCrmConnection,
      discoverCrmSchema,
      backendHealth,
      backendDataSources,
      activeDataSourceId,
      setActiveDataSourceId,
      backendDiscoveryRuns,
      backendSchemas,
      backendTables,
      backendTableDetail,
      backendGlossary,
      backendConversations,
      refreshBackendState,
      saveBackendDataSource,
      testBackendDataSource,
      deleteBackendDataSource,
      enableAllBackendTables,
      loadBackendTableDetail,
      saveBackendTableDescription,
      toggleBackendTableEnabled,
      saveBackendColumnDescription,
      updateBackendColumnSettings,
      addBackendGlossaryTerm,
      startZohoOAuth,
      startSalesforceOAuth,
      startHubSpotOAuth,
      startPipedriveOAuth,
      connectZohoMcp,
      mcpTools,
      loadZohoMcpTools,
      loadBackendConversationMessages,
      threads,
      activeThreadId,
      setActiveThreadId,
      createNewThread,
      deleteThread,
      isAskingAi,
      sendQuestion,
      uploadChatFile,
      roles,
      toggleRolePermission,
      toggleRoleTable,
      toggleRolePii,
      security,
      updateSecurity,
      auditLogs,
      toastMessage,
      toastLoading,
      showToast,
      clearToast,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
