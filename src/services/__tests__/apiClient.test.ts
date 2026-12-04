import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BackendApiClient, mapDriverToDialect } from '../apiClient'
import {
  createSeedDatabase,
  DEMO_USERS,
  INITIAL_CONNECTION_CONFIG,
  INITIAL_INTEGRATIONS,
  INITIAL_SCHEMA_TABLES,
  INITIAL_SECURITY_SETTINGS,
  ROLE_DEFINITIONS,
} from '../../data/seed'
import type { CompanyConfig } from '../../types/crm'

const LIVE_CONFIG: CompanyConfig = {
  companyName: 'Test Corp',
  instanceUrl: 'http://localhost:5173',
  apiBaseUrl: '/api/v1',
  deploymentMode: 'on-premises',
  demoMode: false,
  ollamaModel: 'qwen3.5:9b',
  ollamaEndpointMasked: 'http://localhost:11434',
  backendVersion: '0.1.0',
}

function mockFetchJson(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: status === 204 ? {} : { 'Content-Type': 'application/json' },
    })
  )
}

describe('BackendApiClient (Live FastAPI endpoints)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('maps all supported database drivers to backend dialects', () => {
    expect(mapDriverToDialect('PostgreSQL')).toBe('postgresql')
    expect(mapDriverToDialect('MySQL')).toBe('mysql')
    expect(mapDriverToDialect('SQLite')).toBe('sqlite')
    expect(mapDriverToDialect('SQL Server')).toBe('mssql')
    expect(mapDriverToDialect('Oracle')).toBe('oracle')
  })

  it('includes all 9 CRM, MCP and database connector cards', () => {
    const providers = INITIAL_INTEGRATIONS.map((i) => i.provider)
    expect(providers).toEqual([
      'zoho_mcp',
      'zoho_people',
      'zoho_crm',
      'salesforce',
      'hubspot',
      'pipedrive',
      'dynamics365',
      'freshsales',
      'database',
    ])
  })

  it('calls GET /api/v1/health', async () => {
    const fetchMock = mockFetchJson({
      status: 'ok',
      internal_db: 'connected',
      ollama: { reachable: true, configured_model: 'qwen3.5:9b' },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new BackendApiClient(LIVE_CONFIG)
    const health = await client.checkHealth()

    expect(health.status).toBe('ok')
    expect(health.internal_db).toBe('connected')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/health',
      expect.objectContaining({ method: 'GET' })
    )
  })

  it('calls all /data-sources endpoints including 204 DELETE', async () => {
    const client = new BackendApiClient(LIVE_CONFIG)

    // test-connection
    const testFetch = mockFetchJson({ success: true, message: 'Connected' })
    vi.stubGlobal('fetch', testFetch)
    const testRes = await client.testConnection({ ...INITIAL_CONNECTION_CONFIG, mode: 'database' })
    expect(testRes.ok).toBe(true)
    expect(testFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources/test-connection',
      expect.objectContaining({ method: 'POST' })
    )

    // create
    const createFetch = mockFetchJson({ id: 7, name: 'CRM DB', database_type: 'postgresql' }, 201)
    vi.stubGlobal('fetch', createFetch)
    const created = await client.createDataSource(INITIAL_CONNECTION_CONFIG, 'CRM DB')
    expect(created.id).toBe(7)
    expect(createFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources',
      expect.objectContaining({ method: 'POST' })
    )

    // list
    const listFetch = mockFetchJson([created])
    vi.stubGlobal('fetch', listFetch)
    const list = await client.listDataSources()
    expect(list).toHaveLength(1)
    expect(listFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources',
      expect.objectContaining({ method: 'GET' })
    )

    // discover-schema
    const discoverFetch = mockFetchJson({
      id: 3,
      data_source_id: 7,
      status: 'completed',
      discovered_table_count: 4,
      discovered_column_count: 18,
      error_message: null,
    })
    vi.stubGlobal('fetch', discoverFetch)
    const run = await client.discoverDataSourceSchema(7)
    expect(run.discovered_table_count).toBe(4)
    expect(discoverFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources/7/discover-schema',
      expect.objectContaining({ method: 'POST' })
    )

    // delete (204 No Content)
    const delFetch = mockFetchJson(null, 204)
    vi.stubGlobal('fetch', delFetch)
    await expect(client.deleteDataSource(7)).resolves.toBeUndefined()
    expect(delFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources/7',
      expect.objectContaining({ method: 'DELETE' })
    )
  })

  it('calls metadata and glossary endpoints', async () => {
    const client = new BackendApiClient(LIVE_CONFIG)

    const enableFetch = mockFetchJson({ tables_enabled: 4, columns_enabled: 18 })
    vi.stubGlobal('fetch', enableFetch)
    const enabled = await client.enableAllTablesAndColumns(7)
    expect(enabled.tables_enabled).toBe(4)
    expect(enableFetch).toHaveBeenCalledWith(
      '/api/v1/data-sources/7/enable-all',
      expect.objectContaining({ method: 'POST' })
    )

    const colFetch = mockFetchJson({ id: 12, is_queryable: false, is_sensitive: true })
    vi.stubGlobal('fetch', colFetch)
    const col = await client.updateColumnQuerySettings(12, { is_queryable: false, is_sensitive: true })
    expect(col.is_sensitive).toBe(true)
    expect(colFetch).toHaveBeenCalledWith(
      '/api/v1/columns/12/query-settings',
      expect.objectContaining({ method: 'PUT' })
    )

    const glossaryFetch = mockFetchJson({ id: 1, data_source_id: 7, term: 'ARR', description: 'Annual Recurring Revenue' })
    vi.stubGlobal('fetch', glossaryFetch)
    const term = await client.createGlossaryTerm({
      data_source_id: 7,
      term: 'ARR',
      description: 'Annual Recurring Revenue',
    })
    expect(term.term).toBe('ARR')
    expect(glossaryFetch).toHaveBeenCalledWith(
      '/api/v1/glossary',
      expect.objectContaining({ method: 'POST' })
    )
  })

  it('calls POST /api/v1/chat and maps ChatResponse to AiQueryResult', async () => {
    const fetchMock = mockFetchJson({
      conversation_id: 42,
      answer: 'There are 5 customers.',
      can_answer: true,
      sql: 'SELECT COUNT(*) AS total FROM customers',
      columns: ['total'],
      rows: [{ total: 5 }],
      row_count: 1,
      execution_duration_ms: 14,
      validation_status: 'valid',
      execution_status: 'success',
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new BackendApiClient(LIVE_CONFIG)
    const res = await client.askAi({
      question: 'How many customers do we have?',
      conversationId: 'thread-1',
      dataSourceId: 7,
      db: createSeedDatabase(),
      schema: INITIAL_SCHEMA_TABLES,
      user: DEMO_USERS[0],
      roles: ROLE_DEFINITIONS,
      security: INITIAL_SECURITY_SETTINGS,
      connection: INITIAL_CONNECTION_CONFIG,
      revenueRule: 'completed_orders',
    })

    expect(res.status).toBe('allowed')
    expect(res.backendConversationId).toBe(42)
    expect(res.generatedQuery).toBe('SELECT COUNT(*) AS total FROM customers')
    expect(res.rows).toEqual([{ total: 5 }])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/chat',
      expect.objectContaining({ method: 'POST' })
    )
  })

  it('calls POST /api/v1/connectors/zoho/start-auth', async () => {
    const fetchMock = mockFetchJson({ authorize_url: 'https://accounts.zoho.in/oauth/v2/auth?state=abc' })
    vi.stubGlobal('fetch', fetchMock)

    const client = new BackendApiClient(LIVE_CONFIG)
    const res = await client.startZohoOAuth({
      name: 'Zoho People',
      dc: 'in',
      client_id: '1000.TEST',
      client_secret: 'secret123',
    })

    expect(res.authorize_url).toContain('accounts.zoho.in')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/connectors/zoho/start-auth',
      expect.objectContaining({ method: 'POST' })
    )
  })

  it('calls Zoho MCP connect, list tools, and execute endpoints', async () => {
    const client = new BackendApiClient(LIVE_CONFIG)

    const mcpConnectFetch = mockFetchJson({ id: 9, name: 'Zoho MCP', database_type: 'zoho_mcp' })
    vi.stubGlobal('fetch', mcpConnectFetch)
    const ds = await client.connectZohoMcp({ name: 'Zoho MCP', mcp_url: 'https://mcp.zohomcp.in/test' })
    expect(ds.id).toBe(9)
    expect(mcpConnectFetch).toHaveBeenCalledWith(
      '/api/v1/connectors/zoho/mcp',
      expect.objectContaining({ method: 'POST' })
    )

    const toolsFetch = mockFetchJson({ tools: [{ name: 'ZohoMCP_listProducts', description: 'p', input_schema: {} }] })
    vi.stubGlobal('fetch', toolsFetch)
    const tools = await client.listZohoMcpTools(9)
    expect(tools).toHaveLength(1)
    expect(toolsFetch).toHaveBeenCalledWith(
      '/api/v1/connectors/zoho/mcp/tools?data_source_id=9',
      expect.objectContaining({ method: 'GET' })
    )

    const execFetch = mockFetchJson({ is_error: false, content: [] })
    vi.stubGlobal('fetch', execFetch)
    const execRes = await client.executeZohoMcpTool({ tool_name: 'ZohoMCP_listProducts', data_source_id: 9 })
    expect(execRes.is_error).toBe(false)
    expect(execFetch).toHaveBeenCalledWith(
      '/api/v1/connectors/zoho/mcp/execute',
      expect.objectContaining({ method: 'POST' })
    )
  })
})
