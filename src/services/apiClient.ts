import type {
  AiQueryResult,
  CompanyConfig,
  CrmConnectionConfig,
  CrmDatabase,
  EmployeeUser,
  HardwareProfile,
  RevenueRule,
  RoleDefinition,
  SchemaTable,
  SecuritySettings,
} from '../types/crm'
import { DEMO_USERS } from '../data/seed'
import { EMPTY_MANUAL_HARDWARE } from './llmAdvisor'
import { executeNaturalLanguageQuery } from './queryEngine'

export interface AuthResponse {
  token: string
  user: EmployeeUser
  source: 'fastapi' | 'sandbox'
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

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)

    try {
      const headers = new Headers(init.headers)
      headers.set('Content-Type', 'application/json')
      if (this.token) {
        headers.set('Authorization', `Bearer ${this.token}`)
      }

      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `Backend returned HTTP ${res.status}`)
      }

      return (await res.json()) as T
    } finally {
      clearTimeout(timer)
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    if (!this.demoMode) {
      const data = await this.request<{ access_token: string; user: EmployeeUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      this.setToken(data.access_token)
      return { token: data.access_token, user: data.user, source: 'fastapi' }
    }

    await new Promise((r) => setTimeout(r, 260))
    if (!email.trim() || !password.trim()) {
      throw new Error('Company email and password are required.')
    }

    const matched =
      DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ??
      DEMO_USERS[0]

    const token = `poc-jwt-${matched.id}-${Date.now()}`
    this.setToken(token)
    return { token, user: matched, source: 'sandbox' }
  }

  async askAi(params: {
    question: string
    conversationId: string
    db: CrmDatabase
    schema: SchemaTable[]
    user: EmployeeUser
    roles: Record<string, RoleDefinition>
    security: SecuritySettings
    connection: CrmConnectionConfig
    revenueRule: RevenueRule
  }): Promise<AiQueryResult> {
    if (!this.demoMode) {
      return await this.request<AiQueryResult>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          question: params.question,
          conversation_id: params.conversationId,
        }),
      })
    }

    await new Promise((r) => setTimeout(r, 380))
    return executeNaturalLanguageQuery(params)
  }

  async testConnection(
    config: CrmConnectionConfig
  ): Promise<{ ok: boolean; steps: string[] }> {
    if (!this.demoMode) {
      return await this.request<{ ok: boolean; steps: string[] }>('/crm/connect/test', {
        method: 'POST',
        body: JSON.stringify(config),
      })
    }

    if (config.mode === 'database') {
      if (!config.host.trim() || !config.databaseName.trim() || !config.username.trim()) {
        return { ok: false, steps: ['✗ Host, database name, and username are required.'] }
      }
      return {
        ok: true,
        steps: [
          `Resolving ${config.dbDriver} host ${config.host}:${config.port || '5432'}…`,
          `Authenticating service account "${config.username}" over TLS…`,
          'Verifying read-only role (SELECT privilege check; DROP/INSERT denied)…',
          `✓ Connected cleanly to "${config.databaseName}" via FastAPI connector`,
        ],
      }
    }

    if (!config.apiBaseEndpoint.trim() || !config.clientId.trim()) {
      return { ok: false, steps: ['✗ CRM API endpoint and Client ID are required.'] }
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
    schema: SchemaTable[]
  ): Promise<{ steps: string[]; tableCount: number }> {
    if (!this.demoMode) {
      return await this.request<{ steps: string[]; tableCount: number }>('/crm/schema/discover', {
        method: 'POST',
        body: JSON.stringify({ mode: config.mode }),
      })
    }

    const names = schema.map((t) => t.name).join(', ')
    if (config.mode === 'database') {
      return {
        tableCount: schema.length,
        steps: [
          'Querying information_schema.tables & pg_catalog metadata…',
          `Discovered ${schema.length} CRM tables: ${names}`,
          'Extracting column types, primary keys, indexes, and foreign-key edges…',
          'orders.customer_id → customers.id · orders.employee_id → employees.id · deals.customer_id → customers.id',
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

    if (!this.demoMode) {
      const data = await this.request<HardwareProfile>('/system/hardware', {
        method: 'POST',
        body: JSON.stringify({ consent: true }),
      })
      return { ...data, source: 'fastapi_backend' }
    }

    return EMPTY_MANUAL_HARDWARE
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
