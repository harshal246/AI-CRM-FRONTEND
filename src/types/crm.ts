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
export type DatabaseDriver = 'PostgreSQL' | 'MySQL' | 'SQL Server'
export type CrmApiProvider = 'Salesforce REST' | 'HubSpot CRM v3' | 'Zoho Bigin API' | 'Custom REST / OAuth2'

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
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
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

export type NavSection =
  | 'overview'
  | 'assistant'
  | 'crm'
  | 'models'
  | 'connect'
  | 'schema'
  | 'security'
  | 'settings'
