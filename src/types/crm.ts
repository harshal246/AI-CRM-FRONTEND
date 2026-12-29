export type RoleId = 'admin' | 'manager' | 'sales_rep' | 'analyst'

export type Permission =
  | 'view_overview'
  | 'use_ai_chat'
  | 'view_crm_data'
  | 'edit_crm_data'
  | 'export_data'
  | 'manage_connections'
  | 'manage_schema'
  | 'manage_rbac'
  | 'view_audit_logs'
  | 'manage_security'

export type CrmTableName =
  | 'customers'
  | 'orders'
  | 'leads'
  | 'deals'
  | 'employees'
  | 'tasks'

export interface RoleDefinition {
  id: RoleId
  name: string
  description: string
  permissions: Permission[]
  allowedTables: CrmTableName[]
  canViewPii: boolean
}

export interface EmployeeUser {
  id: string
  name: string
  email: string
  role: RoleId
  department: string
  title: string
  lastLoginAt: string
}

export type DeploymentMode = 'on-premises' | 'customer-cloud' | 'split-ai-server'

export interface CompanyConfig {
  companyName: string
  instanceUrl: string
  apiBaseUrl: string
  deploymentMode: DeploymentMode
  demoMode: boolean
  ollamaModel: string
  ollamaEndpointMasked: string
  backendVersion: string
}

export interface Customer {
  id: number
  name: string
  email: string
  phone: string
  company_name: string
  city: string
  status: number // 1=Active, 2=Inactive, 3=Pending
  registered_at: string
}

export interface Order {
  id: number
  customer_id: number
  employee_id: number
  product_name: string
  order_date: string
  amount: number
  status: 'Completed' | 'Pending' | 'Cancelled' | 'Refunded'
}

export interface Lead {
  id: number
  name: string
  company: string
  status: 'New' | 'Pending' | 'Hot' | 'Lost'
  score: number
  owner_id: number
}

export interface Deal {
  id: number
  title: string
  customer_id: number
  employee_id: number
  value: number
  stage: 'Qualified' | 'Proposal' | 'Negotiation' | 'Won'
  days_since_update: number
}

export interface Employee {
  id: number
  name: string
  department: string
  role: string
  monthly_target: number
  status: 'Active' | 'On Leave'
}

export interface Task {
  id: number
  title: string
  due: string
  status: 'Open' | 'Done'
  owner_id: number
}

export interface CrmDatabase {
  customers: Customer[]
  orders: Order[]
  leads: Lead[]
  deals: Deal[]
  employees: Employee[]
  tasks: Task[]
}

export interface SchemaColumn {
  name: string
  type: string
  primaryKey?: boolean
  foreignKey?: string
  nullable?: boolean
  indexed?: boolean
  description?: string
}

export interface SchemaTable {
  name: CrmTableName
  description: string
  sourceType: 'table' | 'api_object'
  columns: SchemaColumn[]
  indexes: string[]
  enumMappings?: Record<string, Record<string, string>>
}

export type RevenueRule = 'completed_orders' | 'all_non_cancelled' | 'net_after_refunds'

export interface BusinessDefinition {
  id: string
  term: string
  formulaLabel: string
  description: string
  ruleKey?: RevenueRule
}

export type ConnectionMode = 'database' | 'api'
export type DatabaseDriver = 'PostgreSQL' | 'MySQL' | 'SQLite' | 'SQL Server' | 'Oracle'
export type CrmApiProvider =
  | 'Zoho MCP (Server)'
  | 'Zoho People OAuth'
  | 'Zoho CRM API'
  | 'Salesforce REST'
  | 'HubSpot CRM v3'
  | 'Pipedrive REST'
  | 'Microsoft Dynamics 365'
  | 'Freshsales CRM'
  | 'Custom REST / OAuth2'
export type CrmIntegrationProvider =
  | 'zoho_mcp'
  | 'zoho_people'
  | 'zoho_crm'
  | 'salesforce'
  | 'hubspot'
  | 'pipedrive'
  | 'dynamics365'
  | 'freshsales'
  | 'database'

export interface CrmIntegrationItem {
  id: string
  provider: CrmIntegrationProvider
  name: string
  subtitle: string
  authType?: 'MCP' | 'OAuth 2.0' | 'API Key' | 'SQL'
  defaultEndpoint?: string
  supportsLiveOAuth?: boolean
  status: 'connected' | 'available'
  lastSyncedAt?: string
}

export interface McpToolInfo {
  name: string
  description: string
  input_schema: Record<string, unknown>
}

export interface ZohoMcpConnectPayload {
  name: string
  mcp_url?: string
}

export interface SalesforceMcpStartAuthPayload {
  name: string
  mcp_url?: string
  auth_base_url?: string
}

export interface HubSpotMcpStartAuthPayload {
  name: string
  mcp_url?: string
}

export interface HubSpotDefaultsResponse {
  mcp_url: string
  redirect_uri: string
  configured: boolean
}

export interface PipedriveMcpStartAuthPayload {
  name: string
  mcp_url?: string
  client_id?: string
  client_secret?: string
  redirect_uri?: string
}

export interface PipedriveDefaultsResponse {
  mcp_url: string
  redirect_uri: string
  configured: boolean
  dcr_enabled: boolean
}

export interface BackendHealthResponse {
  status: string
  internal_db: string
  ollama: {
    reachable?: boolean
    base_url?: string
    configured_model?: string
    models?: string[]
    error?: string
  }
}

export interface BackendDataSource {
  id: number
  name: string
  database_type: string
  host: string
  port: number
  database_name: string
  username: string
  schema_name: string | null
  connection_status: string
  last_tested_at: string | null
  created_at: string
}

export interface BackendDiscoveryRun {
  id: number
  data_source_id: number
  started_at: string
  completed_at: string | null
  status: string
  error_message: string | null
  discovered_table_count: number
  discovered_column_count: number
}

export interface BackendSchema {
  id: number
  data_source_id: number
  schema_name: string
  description: string | null
}

export interface BackendColumn {
  id: number
  table_id: number
  column_name: string
  data_type: string
  is_nullable: boolean
  default_value: string | null
  is_primary_key: boolean
  ordinal_position: number
  technical_description: string | null
  business_description: string | null
  is_sensitive: boolean
  is_queryable: boolean
}

export interface BackendForeignKey {
  constraint_name: string | null
  columns: string[]
  referenced_table: string | null
  referenced_columns: string[]
}

export interface BackendTable {
  id: number
  schema_id: number
  table_name: string
  table_type: string
  technical_description: string | null
  business_description: string | null
  is_enabled: boolean
  last_discovered_at: string
}

export interface BackendTableDetail extends BackendTable {
  columns: BackendColumn[]
  foreign_keys: BackendForeignKey[]
}

export interface BackendGlossaryTerm {
  id: number
  data_source_id: number
  term: string
  description: string
  mapped_table_id: number | null
  mapped_column_id: number | null
  mapped_value: string | null
}

export interface BackendConversation {
  id: number
  data_source_id: number
  title: string | null
  created_at: string
}

export interface BackendMessage {
  id: number
  conversation_id: number
  role: string
  content: string
  created_at: string
}

export interface ZohoStartAuthPayload {
  name: string
  product?: 'zoho_people' | 'zoho_crm'
  dc: string
  client_id: string
  client_secret: string
  redirect_uri?: string
}

export interface CrmConnectionConfig {
  mode: ConnectionMode
  connected: boolean
  schemaDiscovered: boolean
  lastSyncedAt: string
  // Direct database config
  dbDriver: DatabaseDriver
  host: string
  port: string
  databaseName: string
  schemaName: string
  username: string
  passwordMasked: string
  readOnlyRoleVerified: boolean
  // CRM API config
  apiProvider: CrmApiProvider
  apiBaseEndpoint: string
  authMethod: 'OAuth 2.0' | 'API Key / Bearer'
  clientId: string
  apiSecretMasked: string
  scopes: string[]
}

export interface McpTool {
  name: string
  description: string
  requiredPermission: Permission
  targetTables: CrmTableName[]
  readOnly: boolean
}

export interface QueryTraceStep {
  step: number
  label: string
  detail: string
  status: 'ok' | 'warning' | 'blocked'
}

export interface AiChartSpec {
  type: 'bar' | 'comparison' | 'donut'
  title: string
  valuePrefix?: string
  seriesLabels?: [string, string]
  items: Array<{
    label: string
    value: number
    secondaryValue?: number
    color?: string
  }>
}

export type AuditStatus = 'allowed' | 'blocked' | 'denied' | 'no_match'

export interface AiQueryResult {
  status: AuditStatus
  intent: string
  summary: string
  tables: CrmTableName[]
  operationType: 'sql' | 'api'
  generatedQuery: string
  trace: QueryTraceStep[]
  rows: Array<Record<string, string | number>>
  chart?: AiChartSpec
  mcpToolsUsed?: string[]
  executionMs: number
  cached?: boolean
}

export interface UploadedChatFile {
  id: number
  filename: string
  file_type: string
  mode: 'tabular' | 'document'
  size_bytes: number
  row_count?: number | null
  columns?: Array<{ name: string; type: string }>
  created_at?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  attachments?: UploadedChatFile[]
  queryResult?: AiQueryResult
}

export interface ChatThread {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatMessage[]
}

export interface SecuritySettings {
  readOnlyMode: boolean
  maskCustomerEmails: boolean
  rowLimit: number
  queryTimeoutSeconds: number
  enforceRbacBeforeLlmExecution: boolean
  allowCsvExport: boolean
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  userName: string
  userRole: RoleId
  question: string
  intent: string
  tables: string[]
  status: AuditStatus
  executionMs: number
}

export type HardwareSource = 'fastapi_backend' | 'manual'

export interface DetectedGpu {
  name: string
  vram_gb: number | null
  vendor?: string | null
  kind?: string | null
}

export interface HardwareProfile {
  source: HardwareSource
  cpuModel: string | null
  cpuCores: number | null
  systemRamGb: number | null
  freeRamGb: number | null
  gpuName: string | null
  vramGb: number | null
  diskFreeGb: number | null
  platform: string | null
  gpus?: DetectedGpu[]
}

export type ModelFitStatus = 'optimal' | 'compatible' | 'tight' | 'incompatible' | 'unknown'

export interface OllamaModelRecommendation {
  tag: string
  name: string
  params: string
  downloadGb: number
  minVramGb: number
  minRamGb: number
  strength: string
  fit: ModelFitStatus
  recommended: boolean
  speedEstimate: string
  reason: string
  pullCommand: string
}

export type HardwarePermissionState = 'prompt' | 'granted' | 'denied'

export type WorkloadGoalId = 'lightweight_3b' | 'standard_7b' | 'analytics_14b' | 'enterprise_32b'

export interface WorkloadAssessment {
  goalId: WorkloadGoalId
  label: string
  requiredVramGb: number
  requiredRamGb: number
  requiredDiskGb: number
  supported: boolean | null
  summary: string
  neededHardware: string
  suggestedModel: string
}

export interface InstalledOllamaModel {
  name: string
  size_gb: number | null
  modified_at?: string | null
}

export interface ActiveLlmConfig {
  provider: 'ollama' | 'openai_compatible' | 'gemini'
  ollama_model: string
  gemini_model: string
  active_model: string
  base_url?: string | null
  has_api_key?: boolean
  custom_header_name?: string | null
  verify_ssl?: boolean
}

export type LocalLlmEngine = 'ollama' | 'openai_compatible'

export interface LocalLlmCredentialsPayload {
  engine: LocalLlmEngine
  base_url: string
  api_key?: string
  custom_header_name?: string
  custom_header_value?: string
  verify_ssl?: boolean
}

export interface LocalLlmDiscoverResponse {
  engine: LocalLlmEngine
  resolved_url: string
  models: InstalledOllamaModel[]
}

export interface GeminiLlmAlternative {
  tag: string
  display_name: string
  params: string
  download_gb: number
  fit: ModelFitStatus
  reason: string
}

export interface GeminiLlmRecommendation {
  recommended_tag: string
  display_name: string
  params: string
  download_gb: number
  fit: ModelFitStatus
  speed_estimate: string
  reason: string
  alternatives: GeminiLlmAlternative[]
  advised_by: 'gemini' | 'heuristic'
}

export interface LlmAdvisorResponse {
  hardware: {
    source: HardwareSource
    cpu_model: string | null
    cpu_cores: number | null
    system_ram_gb: number | null
    free_ram_gb: number | null
    gpu_name: string | null
    vram_gb: number | null
    disk_free_gb: number | null
    platform: string | null
    gpus?: DetectedGpu[]
  }
  ollama_reachable: boolean
  installed_models: InstalledOllamaModel[]
  active_llm: ActiveLlmConfig
  recommendation: GeminiLlmRecommendation
}

export interface OllamaPullProgress {
  model: string
  status: string
  completed?: number
  total?: number
  percent?: number
  error?: string
  done?: boolean
}

export type NavSection =
  | 'overview'
  | 'assistant'
  | 'crm'
  | 'models'
  | 'local_llm'
  | 'connect'
  | 'schema'
  | 'settings'
