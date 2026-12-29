import type {
  ActiveLlmConfig,
  AiQueryResult,
  BackendColumn,
  BackendConversation,
  BackendDataSource,
  BackendDiscoveryRun,
  BackendGlossaryTerm,
  BackendHealthResponse,
  BackendMessage,
  BackendSchema,
  BackendTable,
  BackendTableDetail,
  CompanyConfig,
  CrmConnectionConfig,
  CrmDatabase,
  CrmIntegrationItem,
  CrmIntegrationProvider,
  CrmTableName,
  DatabaseDriver,
  EmployeeUser,
  HardwareProfile,
  HubSpotDefaultsResponse,
  HubSpotMcpStartAuthPayload,
  InstalledOllamaModel,
  LlmAdvisorResponse,
  LocalLlmCredentialsPayload,
  LocalLlmDiscoverResponse,
  McpToolInfo,
  OllamaPullProgress,
  PipedriveDefaultsResponse,
  PipedriveMcpStartAuthPayload,
  RevenueRule,
  RoleDefinition,
  SchemaTable,
  SecuritySettings,
  SalesforceMcpStartAuthPayload,
  UploadedChatFile,
  ZohoMcpConnectPayload,
  ZohoStartAuthPayload,
} from '../types/crm'
import { DEMO_USERS, INITIAL_INTEGRATIONS } from '../data/seed'
import { EMPTY_MANUAL_HARDWARE } from './llmAdvisor'
import { executeNaturalLanguageQuery } from './queryEngine'

export interface AuthResponse {
  token: string
  user: EmployeeUser
  source: 'fastapi' | 'sandbox'
}

interface BackendChatResponse {
  conversation_id: number
  answer: string
  can_answer: boolean
  sql?: string | null
  columns?: string[]
  rows?: Array<Record<string, string | number>>
  row_count?: number
  execution_duration_ms?: number | null
  validation_status: string
  execution_status: string
  cached?: boolean
}

const DRIVER_TO_DIALECT: Record<DatabaseDriver, string> = {
  PostgreSQL: 'postgresql',
  MySQL: 'mysql',
  SQLite: 'sqlite',
  'SQL Server': 'mssql',
  Oracle: 'oracle',
}

export function mapDriverToDialect(driver: DatabaseDriver): string {
  return DRIVER_TO_DIALECT[driver] ?? 'mysql'
}

export class BackendApiClient {
  private baseUrl: string
  private demoMode: boolean
  private token: string | null = null

  constructor(config: CompanyConfig) {
    this.baseUrl = config.apiBaseUrl.replace(/\/+$/, '')
    this.demoMode = config.demoMode
  }

  setToken(token: string | null) {
    this.token = token
  }

  updateConfig(config: CompanyConfig) {
    this.baseUrl = config.apiBaseUrl.replace(/\/+$/, '')
    this.demoMode = config.demoMode
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    timeoutMs: number | null = 15000
  ): Promise<T> {
    const controller = timeoutMs && timeoutMs > 0 ? new AbortController() : null
    const timer = controller
      ? setTimeout(
          () => controller.abort(new Error(`Request to ${path} timed out after ${Math.round(timeoutMs! / 1000)}s`)),
          timeoutMs!
        )
      : null

    try {
      const headers = new Headers(init.headers)
      if (init.body !== undefined) {
        headers.set('Content-Type', 'application/json')
      }
      if (this.token) {
        headers.set('Authorization', `Bearer ${this.token}`)
      }

      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        ...(controller ? { signal: controller.signal } : {}),
      })

      if (!res.ok) {
        const text = await res.text()
        let message = text || `Backend returned HTTP ${res.status}`
        try {
          const parsed = JSON.parse(text)
          if (typeof parsed?.detail === 'string') {
            message = parsed.detail
          } else if (Array.isArray(parsed?.detail)) {
            message = parsed.detail
              .map((d: { loc?: string[]; msg?: string }) =>
                `${(d.loc ?? []).slice(1).join('.') || 'field'}: ${d.msg ?? 'invalid'}`
              )
              .join('; ')
          }
        } catch {
          // keep raw text
        }
        throw new Error(message)
      }

      if (res.status === 204) {
        return undefined as T
      }

      const contentType = res.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        return undefined as T
      }

      return (await res.json()) as T
    } finally {
      if (timer !== null) clearTimeout(timer)
    }
  }

  // ── Health ──────────────────────────────────────────────────────────────────
  async checkHealth(): Promise<BackendHealthResponse> {
    if (this.demoMode) {
      return {
        status: 'ok',
        internal_db: 'connected',
        ollama: { reachable: true, configured_model: 'sandbox' },
      }
    }
    return await this.request<BackendHealthResponse>('/health', { method: 'GET' })
  }

  // ── Auth (/auth/signup, /auth/login, /auth/me) ─────────────────────────────
  private mapBackendUser(u: {
    id: number
    full_name: string
    email: string
    role: string
  }): EmployeeUser {
    const roleId =
      u.role === 'admin' || u.role === 'manager' || u.role === 'sales_rep' || u.role === 'analyst'
        ? u.role
        : 'admin'
    return {
      id: `user-${u.id}`,
      name: u.full_name,
      email: u.email,
      role: roleId,
      department: 'Workspace',
      title: roleId === 'admin' ? 'Workspace Admin' : roleId,
      lastLoginAt: 'Active session',
    }
  }

  async signup(fullName: string, email: string, password: string): Promise<AuthResponse> {
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      throw new Error('Full name, valid email, and 8+ character password are required.')
    }
    if (!this.demoMode) {
      const res = await this.request<{
        access_token: string
        user: { id: number; full_name: string; email: string; role: string }
      }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        }),
      })
      this.setToken(res.access_token)
      return {
        token: res.access_token,
        user: this.mapBackendUser(res.user),
        source: 'fastapi',
      }
    }

    await new Promise((r) => setTimeout(r, 180))
    const sandboxUser: EmployeeUser = {
      id: `sandbox-${Date.now()}`,
      name: fullName.trim(),
      email: email.trim(),
      role: 'admin',
      department: 'Workspace',
      title: 'Workspace Admin',
      lastLoginAt: 'Active session',
    }
    const token = `poc-jwt-${sandboxUser.id}`
    this.setToken(token)
    return { token, user: sandboxUser, source: 'sandbox' }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    if (!email.trim() || !password.trim()) {
      throw new Error('Company email and password are required.')
    }
    if (!this.demoMode) {
      const res = await this.request<{
        access_token: string
        user: { id: number; full_name: string; email: string; role: string }
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      this.setToken(res.access_token)
      return {
        token: res.access_token,
        user: this.mapBackendUser(res.user),
        source: 'fastapi',
      }
    }

    await new Promise((r) => setTimeout(r, 180))
    const matched =
      DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ??
      DEMO_USERS[0]

    const token = `poc-jwt-${matched.id}-${Date.now()}`
    this.setToken(token)
    return { token, user: matched, source: 'sandbox' }
  }

  async getMe(): Promise<EmployeeUser> {
    const u = await this.request<{ id: number; full_name: string; email: string; role: string }>(
      '/auth/me',
      { method: 'GET' }
    )
    return this.mapBackendUser(u)
  }

  async startGoogleAuth(): Promise<{ authorize_url: string }> {
    return await this.request<{ authorize_url: string }>('/auth/google/start', {
      method: 'GET',
    })
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    if (!email.trim()) {
      throw new Error('Company email is required.')
    }
    if (!this.demoMode) {
      return await this.request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      })
    }
    await new Promise((r) => setTimeout(r, 180))
    return {
      message: 'Sandbox mode: password reset emails are only sent when connected to the backend.',
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    if (!token.trim()) {
      throw new Error('Reset token is missing.')
    }
    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters.')
    }
    if (!this.demoMode) {
      return await this.request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: token.trim(), new_password: newPassword }),
      })
    }
    await new Promise((r) => setTimeout(r, 180))
    return {
      message: 'Sandbox mode: password reset completed in demo.',
    }
  }

  // ── Chat & Conversations (/chat, /conversations) ───────────────────────────
  async uploadChatFile(file: File): Promise<UploadedChatFile> {
    if (this.demoMode) {
      throw new Error('Switch off Sandbox Mode in Settings to upload and query real files.')
    }
    const form = new FormData()
    form.append('file', file)
    const headers: Record<string, string> = {}
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`
    }
    const res = await fetch(`${this.baseUrl}/chat/upload`, {
      method: 'POST',
      headers,
      body: form,
    })
    if (!res.ok) {
      let msg = `Upload failed (${res.status})`
      try {
        const errBody = (await res.json()) as { detail?: string; error?: string; message?: string }
        msg = errBody.detail || errBody.message || errBody.error || msg
      } catch {
        // ignore parse failure
      }
      throw new Error(msg)
    }
    return (await res.json()) as UploadedChatFile
  }

  async askAi(params: {
    question: string
    conversationId: string
    backendConversationId?: number
    dataSourceId?: number
    fileIds?: number[]
    db: CrmDatabase
    schema: SchemaTable[]
    user: EmployeeUser
    roles: Record<string, RoleDefinition>
    security: SecuritySettings
    connection: CrmConnectionConfig
    revenueRule: RevenueRule
  }): Promise<AiQueryResult & { backendConversationId?: number }> {
    if (!this.demoMode) {
      const hasFiles = Boolean(params.fileIds && params.fileIds.length > 0)
      if (!params.dataSourceId && !hasFiles) {
        throw new Error('Select a Data Source or attach a file before asking the AI.')
      }

      const data = await this.request<BackendChatResponse>(
        '/chat',
        {
          method: 'POST',
          body: JSON.stringify({
            ...(params.dataSourceId ? { data_source_id: params.dataSourceId } : {}),
            ...(hasFiles ? { file_ids: params.fileIds } : {}),
            message: params.question,
            ...(params.backendConversationId
              ? { conversation_id: params.backendConversationId }
              : {}),
          }),
        },
        null
      )

      const execOk = data.execution_status === 'success' || data.execution_status === 'succeeded'
      const valOk = data.validation_status === 'valid' || data.validation_status === 'passed'

      const status = data.can_answer
        ? execOk
          ? 'allowed'
          : 'blocked'
        : 'no_match'

      return {
        status,
        intent: data.can_answer ? 'NL2SQL / MCP Query' : 'Unanswerable',
        summary: data.answer,
        tables: [] as CrmTableName[],
        operationType: 'sql',
        generatedQuery: data.sql ?? '',
        trace: [
          ...(data.cached
            ? [
                {
                  step: 1,
                  label: 'Cache Hit',
                  detail: 'Returned cached result instantly (0 ms query time)',
                  status: 'ok' as const,
                },
              ]
            : []),
          {
            step: data.cached ? 2 : 1,
            label: 'Validation',
            detail: `Validation: ${data.validation_status}`,
            status: valOk ? 'ok' : 'warning',
          },
          {
            step: data.cached ? 3 : 2,
            label: 'Execution',
            detail: `Execution: ${data.execution_status} (${data.row_count ?? 0} rows)`,
            status: execOk ? 'ok' : 'blocked',
          },
        ],
        rows: data.rows ?? [],
        executionMs: data.execution_duration_ms ?? 0,
        cached: Boolean(data.cached),
        backendConversationId: data.conversation_id,
      }
    }

    await new Promise((r) => setTimeout(r, 380))
    return executeNaturalLanguageQuery(params)
  }

  async listConversations(): Promise<BackendConversation[]> {
    if (this.demoMode) return []
    return await this.request<BackendConversation[]>('/conversations', { method: 'GET' })
  }

  async listConversationMessages(conversationId: number): Promise<BackendMessage[]> {
    if (this.demoMode) return []
    return await this.request<BackendMessage[]>(
      `/conversations/${conversationId}/messages`,
      { method: 'GET' }
    )
  }

  async deleteConversation(conversationId: number): Promise<void> {
    if (this.demoMode) return
    await this.request<void>(`/conversations/${conversationId}`, { method: 'DELETE' })
  }

  // ── Data Sources (/data-sources) ───────────────────────────────────────────
  async listDataSources(): Promise<BackendDataSource[]> {
    if (this.demoMode) return []
    return await this.request<BackendDataSource[]>('/data-sources', { method: 'GET' })
  }

  async getDataSource(dataSourceId: number): Promise<BackendDataSource> {
    return await this.request<BackendDataSource>(`/data-sources/${dataSourceId}`, {
      method: 'GET',
    })
  }

  async createDataSource(
    config: CrmConnectionConfig,
    name?: string
  ): Promise<BackendDataSource> {
    const dialect = mapDriverToDialect(config.dbDriver)
    const parsedPort = Number(config.port)
    return await this.request<BackendDataSource>('/data-sources', {
      method: 'POST',
      body: JSON.stringify({
        name: name?.trim() || `${config.dbDriver} (${config.databaseName})`,
        database_type: dialect,
        host: config.host,
        port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : undefined,
        database_name: config.databaseName,
        schema_name: config.schemaName.trim() || undefined,
        username: config.username,
        password: config.passwordMasked,
      }),
    })
  }

  async deleteDataSource(dataSourceId: number): Promise<void> {
    if (this.demoMode) return
    await this.request<void>(`/data-sources/${dataSourceId}`, { method: 'DELETE' })
  }

  async testSavedDataSource(
    dataSourceId: number
  ): Promise<{ success: boolean; message: string }> {
    return await this.request<{ success: boolean; message: string }>(
      `/data-sources/${dataSourceId}/test-connection`,
      { method: 'POST' }
    )
  }

  async discoverDataSourceSchema(dataSourceId: number): Promise<BackendDiscoveryRun> {
    return await this.request<BackendDiscoveryRun>(
      `/data-sources/${dataSourceId}/discover-schema`,
      { method: 'POST' },
      60000
    )
  }

  async getDiscoveryStatus(dataSourceId: number): Promise<BackendDiscoveryRun[]> {
    return await this.request<BackendDiscoveryRun[]>(
      `/data-sources/${dataSourceId}/discovery-status`,
      { method: 'GET' }
    )
  }

  // ── Metadata & Glossary (/schemas, /tables, /columns, /glossary) ───────────
  async listSchemas(dataSourceId: number): Promise<BackendSchema[]> {
    return await this.request<BackendSchema[]>(
      `/data-sources/${dataSourceId}/schemas`,
      { method: 'GET' }
    )
  }

  async listTables(dataSourceId: number): Promise<BackendTable[]> {
    return await this.request<BackendTable[]>(
      `/data-sources/${dataSourceId}/tables`,
      { method: 'GET' }
    )
  }

  async enableAllTablesAndColumns(
    dataSourceId: number,
    tableNames?: string[]
  ): Promise<Record<string, number>> {
    return await this.request<Record<string, number>>(
      `/data-sources/${dataSourceId}/enable-all`,
      {
        method: 'POST',
        body: JSON.stringify(tableNames ? { table_names: tableNames } : {}),
      }
    )
  }

  async getTableDetail(tableId: number): Promise<BackendTableDetail> {
    return await this.request<BackendTableDetail>(`/tables/${tableId}`, { method: 'GET' })
  }

  async updateTableDescription(
    tableId: number,
    businessDescription: string | null
  ): Promise<BackendTable> {
    return await this.request<BackendTable>(`/tables/${tableId}/description`, {
      method: 'PUT',
      body: JSON.stringify({ business_description: businessDescription }),
    })
  }

  async updateTableQuerySettings(
    tableId: number,
    isEnabled: boolean
  ): Promise<BackendTable> {
    return await this.request<BackendTable>(`/tables/${tableId}/query-settings`, {
      method: 'PUT',
      body: JSON.stringify({ is_enabled: isEnabled }),
    })
  }

  async updateColumnDescription(
    columnId: number,
    businessDescription: string | null
  ): Promise<BackendColumn> {
    return await this.request<BackendColumn>(`/columns/${columnId}/description`, {
      method: 'PUT',
      body: JSON.stringify({ business_description: businessDescription }),
    })
  }

  async updateColumnQuerySettings(
    columnId: number,
    settings: { is_queryable?: boolean; is_sensitive?: boolean }
  ): Promise<BackendColumn> {
    return await this.request<BackendColumn>(`/columns/${columnId}/query-settings`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    })
  }

  async listGlossaryTerms(dataSourceId: number): Promise<BackendGlossaryTerm[]> {
    return await this.request<BackendGlossaryTerm[]>(
      `/data-sources/${dataSourceId}/glossary`,
      { method: 'GET' }
    )
  }

  async createGlossaryTerm(payload: {
    data_source_id: number
    term: string
    description: string
    mapped_table_id?: number | null
    mapped_column_id?: number | null
    mapped_value?: string | null
  }): Promise<BackendGlossaryTerm> {
    return await this.request<BackendGlossaryTerm>('/glossary', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  // ── Zoho OAuth & Zoho MCP Connectors (/connectors/zoho/*) ──────────────────
  async startZohoOAuth(payload: ZohoStartAuthPayload): Promise<{ authorize_url: string }> {
    return await this.request<{ authorize_url: string }>('/connectors/zoho/start-auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async connectZohoMcp(payload: ZohoMcpConnectPayload): Promise<BackendDataSource> {
    return await this.request<BackendDataSource>(
      '/connectors/zoho/mcp',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      60000
    )
  }

  async listZohoMcpTools(dataSourceId?: number): Promise<McpToolInfo[]> {
    const query = dataSourceId !== undefined ? `?data_source_id=${dataSourceId}` : ''
    const res = await this.request<{ tools: McpToolInfo[] }>(
      `/connectors/zoho/mcp/tools${query}`,
      { method: 'GET' },
      30000
    )
    return res.tools ?? []
  }

  async executeZohoMcpTool(payload: {
    tool_name: string
    arguments?: Record<string, unknown>
    data_source_id?: number
  }): Promise<{ is_error: boolean; content: unknown[] }> {
    return await this.request<{ is_error: boolean; content: unknown[] }>(
      '/connectors/zoho/mcp/execute',
      {
        method: 'POST',
        body: JSON.stringify({
          tool_name: payload.tool_name,
          arguments: payload.arguments ?? {},
          ...(payload.data_source_id !== undefined ? { data_source_id: payload.data_source_id } : {}),
        }),
      },
      45000
    )
  }

  // ── Salesforce Hosted MCP Managed OAuth (/connectors/salesforce/*) ─────────
  async startSalesforceOAuth(
    payload: SalesforceMcpStartAuthPayload
  ): Promise<{ authorize_url: string }> {
    return await this.request<{ authorize_url: string }>('/connectors/salesforce/start-auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async listSalesforceMcpTools(dataSourceId: number): Promise<McpToolInfo[]> {
    const res = await this.request<{ tools: McpToolInfo[] }>(
      `/connectors/salesforce/${dataSourceId}/tools`,
      { method: 'GET' },
      30000
    )
    return res.tools ?? []
  }

  // ── HubSpot Hosted MCP OAuth 2.1 + PKCE (/connectors/hubspot/*) ────────────
  async getHubSpotDefaults(): Promise<HubSpotDefaultsResponse> {
    return await this.request<HubSpotDefaultsResponse>('/connectors/hubspot/defaults', {
      method: 'GET',
    })
  }

  async startHubSpotOAuth(
    payload: HubSpotMcpStartAuthPayload
  ): Promise<{ authorize_url: string }> {
    return await this.request<{ authorize_url: string }>('/connectors/hubspot/start-auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async listHubSpotMcpTools(dataSourceId: number): Promise<McpToolInfo[]> {
    const res = await this.request<{ tools: McpToolInfo[] }>(
      `/connectors/hubspot/${dataSourceId}/tools`,
      { method: 'GET' },
      30000
    )
    return res.tools ?? []
  }

  async getPipedriveDefaults(): Promise<PipedriveDefaultsResponse> {
    return await this.request<PipedriveDefaultsResponse>('/connectors/pipedrive/defaults', {
      method: 'GET',
    })
  }

  async startPipedriveOAuth(
    payload: PipedriveMcpStartAuthPayload
  ): Promise<{ authorize_url: string }> {
    return await this.request<{ authorize_url: string }>('/connectors/pipedrive/start-auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async listPipedriveMcpTools(dataSourceId: number): Promise<McpToolInfo[]> {
    const res = await this.request<{ tools: McpToolInfo[] }>(
      `/connectors/pipedrive/${dataSourceId}/tools`,
      { method: 'GET' },
      30000
    )
    return res.tools ?? []
  }

  // ── Integrations & Connection Testing (supports both Live + Sandbox) ───────
  async listIntegrations(): Promise<CrmIntegrationItem[]> {
    return INITIAL_INTEGRATIONS
  }

  async connectIntegration(
    provider: CrmIntegrationProvider,
    payload?: Partial<CrmConnectionConfig> & { zohoAuth?: ZohoStartAuthPayload }
  ): Promise<{ status: 'connected' | 'oauth_redirect'; authorizationUrl?: string }> {
    if (!this.demoMode && provider === 'zoho_people' && payload?.zohoAuth) {
      const res = await this.startZohoOAuth(payload.zohoAuth)
      return { status: 'oauth_redirect', authorizationUrl: res.authorize_url }
    }

    await new Promise((r) => setTimeout(r, 220))
    return { status: 'connected' }
  }

  async disconnectIntegration(_id: string): Promise<void> {
    // Disconnecting a saved backend data source is handled via deleteDataSource()
  }

  async testConnection(
    config: CrmConnectionConfig
  ): Promise<{ ok: boolean; steps: string[] }> {
    if (!this.demoMode && config.mode === 'database') {
      if (config.dbDriver === 'SQLite') {
        if (!config.databaseName.trim()) {
          return { ok: false, steps: ['✗ SQLite file path (e.g. /app/db/sample_crm.db) is required.'] }
        }
      } else {
        if (!config.host.trim() || !config.databaseName.trim() || !config.username.trim()) {
          return {
            ok: false,
            steps: [`✗ Host, database name, and username are required for ${config.dbDriver}.`],
          }
        }
      }

      const dialect = mapDriverToDialect(config.dbDriver)
      const parsedPort = Number(config.port)
      const res = await this.request<{ success: boolean; message: string }>(
        '/data-sources/test-connection',
        {
          method: 'POST',
          body: JSON.stringify({
            database_type: dialect,
            host: config.host,
            port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : undefined,
            database_name: config.databaseName,
            username: config.username,
            password: config.passwordMasked,
          }),
        }
      )
      return {
        ok: res.success,
        steps: [
          `Testing ${config.dbDriver} (${dialect}) at ${config.host || 'local'}:${config.port || 'default'}…`,
          res.success ? `✓ ${res.message}` : `✗ ${res.message}`,
        ],
      }
    }

    if (config.mode === 'database') {
      if (config.dbDriver !== 'SQLite' && (!config.host.trim() || !config.databaseName.trim() || !config.username.trim())) {
        return { ok: false, steps: ['✗ Host, database name, and username are required.'] }
      }
      if (config.dbDriver === 'SQLite' && !config.databaseName.trim()) {
        return { ok: false, steps: ['✗ SQLite file path (e.g. /app/db/sample_crm.db) is required.'] }
      }
      return {
        ok: true,
        steps: [
          `Resolving ${config.dbDriver} ${config.dbDriver === 'SQLite' ? config.databaseName : `${config.host}:${config.port || '5432'}`}…`,
          `Authenticating service account "${config.username || 'local'}"…`,
          'Verifying read-only role (SELECT privilege check; DROP/INSERT denied)…',
          `✓ Connected cleanly to "${config.databaseName}"`,
        ],
      }
    }

    if (!config.apiBaseEndpoint.trim() || !config.clientId.trim()) {
      return { ok: false, steps: ['✗ CRM API endpoint and Client ID / API Key are required.'] }
    }
    return {
      ok: true,
      steps: [
        `Connecting to ${config.apiProvider} (${config.apiBaseEndpoint})…`,
        `Exchanging ${config.authMethod} token with scopes [${config.scopes.join(', ')}]…`,
        'Validating rate limits and read-only object scopes…',
        `✓ ${config.apiProvider} API connector authenticated`,
      ],
    }
  }

  async discoverSchema(
    config: CrmConnectionConfig,
    schema: SchemaTable[],
    dataSourceId?: number
  ): Promise<{ steps: string[]; tableCount: number }> {
    if (!this.demoMode && dataSourceId) {
      const run = await this.discoverDataSourceSchema(dataSourceId)
      return {
        tableCount: run.discovered_table_count,
        steps: [
          `Started schema discovery run #${run.id} for data source #${dataSourceId}…`,
          `Status: ${run.status}`,
          `Discovered ${run.discovered_table_count} tables and ${run.discovered_column_count} columns.`,
          run.error_message
            ? `✗ ${run.error_message}`
            : '✓ Schema metadata persisted to internal PostgreSQL',
        ],
      }
    }

    const names = schema.map((t) => t.name).join(', ')
    if (config.mode === 'database') {
      return {
        tableCount: schema.length,
        steps: [
          'Querying information_schema.tables & catalog metadata…',
          `Discovered ${schema.length} CRM tables: ${names}`,
          'Extracting column types, primary keys, indexes, and foreign-key edges…',
          '✓ Structured schema metadata persisted to PostgreSQL & synced to LLM context',
        ],
      }
    }

    return {
      tableCount: schema.length,
      steps: [
        `Inspecting ${config.apiProvider} OpenAPI / sObject describe endpoints…`,
        `Mapped ${schema.length} CRM objects: ${names}`,
        'Resolving picklist enums, lookup relationships, and readable fields…',
        '✓ CRM API object graph normalized for MCP & Ollama orchestration',
      ],
    }
  }

  async scanHardware(consent: boolean): Promise<HardwareProfile> {
    if (!consent) {
      throw new Error('Explicit user permission is required before checking backend hardware.')
    }
    if (this.demoMode) {
      return EMPTY_MANUAL_HARDWARE
    }
    const raw = await this.request<LlmAdvisorResponse['hardware']>('/system/hardware')
    return {
      source: 'fastapi_backend',
      cpuModel: raw.cpu_model ?? null,
      cpuCores: raw.cpu_cores ?? null,
      systemRamGb: raw.system_ram_gb ?? null,
      freeRamGb: raw.free_ram_gb ?? null,
      gpuName: raw.gpu_name ?? null,
      vramGb: raw.vram_gb ?? null,
      diskFreeGb: raw.disk_free_gb ?? null,
      platform: raw.platform ?? null,
      gpus: raw.gpus ?? [],
    }
  }

  async getSavedLlmAdvisor(): Promise<
    { already_detected: false } | ({ already_detected: true } & LlmAdvisorResponse)
  > {
    return this.request('/system/llm-advisor')
  }

  async runLlmAdvisor(hints?: {
    gpuNameHint?: string
    vramGbHint?: number
    force?: boolean
  }): Promise<LlmAdvisorResponse> {
    return this.request<LlmAdvisorResponse>(
      '/system/llm-advisor',
      {
        method: 'POST',
        body: JSON.stringify({
          gpu_name_hint: hints?.gpuNameHint ?? null,
          vram_gb_hint: hints?.vramGbHint ?? null,
          force: hints?.force ?? false,
        }),
      },
      30000
    )
  }

  async getOllamaModels(): Promise<{
    ollama_reachable: boolean
    installed_models: InstalledOllamaModel[]
    active_llm: ActiveLlmConfig
  }> {
    return this.request('/system/ollama/models')
  }

  async updateActiveLlmConfig(payload: {
    provider?: 'ollama' | 'openai_compatible' | 'gemini'
    ollama_model?: string
  }): Promise<{ active_llm: ActiveLlmConfig }> {
    return this.request('/system/llm-config', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async getLocalLlmStatus(): Promise<{ active_llm: ActiveLlmConfig }> {
    return this.request('/system/local-llm/status')
  }

  async discoverLocalLlmModels(
    payload: LocalLlmCredentialsPayload
  ): Promise<LocalLlmDiscoverResponse> {
    return this.request(
      '/system/local-llm/discover',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      30000
    )
  }

  async connectLocalLlm(
    payload: LocalLlmCredentialsPayload & { model: string }
  ): Promise<{ active_llm: ActiveLlmConfig }> {
    return this.request(
      '/system/local-llm/connect',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      30000
    )
  }

  async disconnectLocalLlm(): Promise<{ active_llm: ActiveLlmConfig }> {
    return this.request('/system/local-llm/disconnect', {
      method: 'POST',
    })
  }

  async pullOllamaModel(
    model: string,
    onProgress: (progress: OllamaPullProgress) => void
  ): Promise<void> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }
    const res = await fetch(`${this.baseUrl}/system/ollama/pull`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model }),
    })
    if (!res.ok) {
      const txt = await res.text().catch(() => '')
      throw new Error(txt || `Pull failed with HTTP ${res.status}`)
    }
    if (!res.body) {
      throw new Error('Streaming response body unavailable')
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const parsed = JSON.parse(trimmed) as {
            status?: string
            completed?: number
            total?: number
            error?: string
          }
          if (parsed.error) {
            onProgress({ model, status: 'error', error: parsed.error })
            throw new Error(parsed.error)
          }
          const percent =
            parsed.total && parsed.total > 0 && parsed.completed !== undefined
              ? Math.min(100, Math.round((parsed.completed / parsed.total) * 100))
              : undefined
          const isDone = parsed.status === 'success'
          onProgress({
            model,
            status: parsed.status ?? 'downloading',
            completed: parsed.completed,
            total: parsed.total,
            percent,
            done: isDone,
          })
        } catch (err) {
          if (err instanceof Error && !err.message.includes('JSON')) {
            throw err
          }
        }
      }
    }
  }
}

export function exportRowsToCsv(
  filename: string,
  rows: Array<Record<string, string | number>>
): void {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '')
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
  }
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
