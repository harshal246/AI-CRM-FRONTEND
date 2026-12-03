import type {
  BusinessDefinition,
  ChatThread,
  CompanyConfig,
  CrmConnectionConfig,
  CrmDatabase,
  EmployeeUser,
  McpTool,
  RoleDefinition,
  SchemaTable,
  SecuritySettings,
} from '../types/crm'

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function daysAgo(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return isoDate(d)
}

function monthDay(monthsBack: number, day: number): string {
  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth() - monthsBack, day)
  // Clamp to current day if monthsBack === 0 and day > today
  if (monthsBack === 0 && target > now) {
    return isoDate(now)
  }
  return isoDate(target)
}

function quarterDay(quartersBack: number, monthIndexInQuarter: number, day: number): string {
  const now = new Date()
  const currentQuarterStartMonth = Math.floor(now.getMonth() / 3) * 3
  const targetStartMonth = currentQuarterStartMonth - quartersBack * 3
  const d = new Date(now.getFullYear(), targetStartMonth + monthIndexInQuarter, day)
  return isoDate(d)
}

export function createSeedDatabase(): CrmDatabase {
  return {
    employees: [
      { id: 1, name: 'Aarav Mehta', department: 'Enterprise Sales', role: 'Senior Account Executive', monthly_target: 65000, status: 'Active' },
      { id: 2, name: 'Diya Kapoor', department: 'Mid-Market Sales', role: 'Account Executive', monthly_target: 45000, status: 'Active' },
      { id: 3, name: 'Rohan Nair', department: 'Inside Sales', role: 'Sales Representative', monthly_target: 35000, status: 'Active' },
      { id: 4, name: 'Meera Joshi', department: 'Enterprise Sales', role: 'Solutions Lead', monthly_target: 55000, status: 'Active' },
    ],
    customers: [
      { id: 1, name: 'Rahul Shah', email: 'rahul@novaretail.in', phone: '+91 98250 11201', company_name: 'Nova Retail', city: 'Ahmedabad', status: 1, registered_at: daysAgo(45) },
      { id: 2, name: 'Amit Desai', email: 'amit@acmecorp.com', phone: '+91 98201 34402', company_name: 'Acme Corp.', city: 'Mumbai', status: 1, registered_at: daysAgo(90) },
      { id: 3, name: 'Jay Patel', email: 'jay@brightfoods.co', phone: '+91 98791 77812', company_name: 'Bright Foods', city: 'Surat', status: 3, registered_at: daysAgo(4) },
      { id: 4, name: 'Neha Joshi', email: 'neha@zenlabs.ai', phone: '+91 98251 89033', company_name: 'Zen Labs', city: 'Ahmedabad', status: 1, registered_at: daysAgo(18) },
      { id: 5, name: 'Priya Mehta', email: 'priya@kropworks.io', phone: '+91 97652 21044', company_name: 'Krop Works', city: 'Pune', status: 2, registered_at: daysAgo(120) },
      { id: 6, name: 'Karan Trivedi', email: 'karan@kitetech.in', phone: '+91 98254 55419', company_name: 'Kite Tech', city: 'Ahmedabad', status: 3, registered_at: daysAgo(2) },
      { id: 7, name: 'Sanya Verma', email: 'sanya@vermacloud.com', phone: '+91 98110 66390', company_name: 'Verma Cloud', city: 'Bengaluru', status: 1, registered_at: daysAgo(5) },
    ],
    orders: [
      // Current month orders
      { id: 101, customer_id: 1, employee_id: 1, product_name: 'CRM Enterprise License', order_date: monthDay(0, 2), amount: 42000, status: 'Completed' },
      { id: 102, customer_id: 2, employee_id: 2, product_name: 'AI Copilot Add-on', order_date: monthDay(0, 4), amount: 25000, status: 'Pending' },
      { id: 103, customer_id: 4, employee_id: 2, product_name: 'Analytics Suite', order_date: monthDay(0, 5), amount: 29000, status: 'Completed' },
      { id: 104, customer_id: 7, employee_id: 1, product_name: 'CRM Enterprise License', order_date: monthDay(0, 7), amount: 38000, status: 'Completed' },
      { id: 105, customer_id: 3, employee_id: 3, product_name: 'Starter Workspace', order_date: monthDay(0, 9), amount: 18500, status: 'Completed' },
      { id: 106, customer_id: 6, employee_id: 3, product_name: 'AI Copilot Add-on', order_date: monthDay(0, 10), amount: 19500, status: 'Completed' },
      { id: 107, customer_id: 2, employee_id: 4, product_name: 'Data Connector Pack', order_date: monthDay(0, 11), amount: 31000, status: 'Completed' },
      { id: 108, customer_id: 5, employee_id: 4, product_name: 'Starter Workspace', order_date: monthDay(0, 12), amount: 7000, status: 'Cancelled' },
      { id: 109, customer_id: 1, employee_id: 4, product_name: 'AI Copilot Add-on', order_date: monthDay(0, 14), amount: 28000, status: 'Completed' },
      { id: 110, customer_id: 4, employee_id: 2, product_name: 'Data Connector Pack', order_date: monthDay(0, 15), amount: 14000, status: 'Pending' },
      { id: 111, customer_id: 5, employee_id: 3, product_name: 'Starter Workspace', order_date: monthDay(0, 16), amount: 4500, status: 'Refunded' },
      // Previous month orders
      { id: 112, customer_id: 2, employee_id: 1, product_name: 'CRM Enterprise License', order_date: monthDay(1, 6), amount: 52000, status: 'Completed' },
      { id: 113, customer_id: 1, employee_id: 2, product_name: 'Analytics Suite', order_date: monthDay(1, 12), amount: 34000, status: 'Completed' },
      { id: 114, customer_id: 7, employee_id: 4, product_name: 'AI Copilot Add-on', order_date: monthDay(1, 19), amount: 41000, status: 'Completed' },
      { id: 115, customer_id: 3, employee_id: 3, product_name: 'Starter Workspace', order_date: monthDay(1, 24), amount: 22000, status: 'Completed' },
      // Previous quarter (Q-1) orders
      { id: 116, customer_id: 2, employee_id: 1, product_name: 'CRM Enterprise License', order_date: quarterDay(1, 0, 14), amount: 64000, status: 'Completed' },
      { id: 117, customer_id: 1, employee_id: 2, product_name: 'Analytics Suite', order_date: quarterDay(1, 1, 10), amount: 48000, status: 'Completed' },
      { id: 118, customer_id: 4, employee_id: 3, product_name: 'AI Copilot Add-on', order_date: quarterDay(1, 1, 22), amount: 31000, status: 'Completed' },
      { id: 119, customer_id: 7, employee_id: 4, product_name: 'Data Connector Pack', order_date: quarterDay(1, 2, 18), amount: 53000, status: 'Completed' },
      // Two quarters ago (Q-2) orders
      { id: 120, customer_id: 2, employee_id: 1, product_name: 'CRM Enterprise License', order_date: quarterDay(2, 0, 11), amount: 51000, status: 'Completed' },
      { id: 121, customer_id: 1, employee_id: 2, product_name: 'Analytics Suite', order_date: quarterDay(2, 1, 8), amount: 39000, status: 'Completed' },
      { id: 122, customer_id: 3, employee_id: 3, product_name: 'Starter Workspace', order_date: quarterDay(2, 2, 5), amount: 27000, status: 'Completed' },
      { id: 123, customer_id: 4, employee_id: 4, product_name: 'Data Connector Pack', order_date: quarterDay(2, 2, 20), amount: 44000, status: 'Completed' },
    ],
    leads: [
      { id: 1, name: 'Sneha Rao', company: 'Nova Retail', status: 'Hot', score: 92, owner_id: 1 },
      { id: 2, name: 'Vikram Singh', company: 'Acme Corp.', status: 'Hot', score: 88, owner_id: 1 },
      { id: 3, name: 'Dev Patel', company: 'Bright Foods', status: 'Pending', score: 74, owner_id: 3 },
      { id: 4, name: 'Isha Nair', company: 'Zen Labs', status: 'New', score: 55, owner_id: 2 },
      { id: 5, name: 'Om Gupta', company: 'Kite Tech', status: 'Pending', score: 63, owner_id: 3 },
      { id: 6, name: 'Tara Iyer', company: 'Loom Studio', status: 'Lost', score: 20, owner_id: 2 },
    ],
    deals: [
      { id: 1, title: 'Acme annual plan', customer_id: 2, employee_id: 1, value: 42000, stage: 'Negotiation', days_since_update: 12 },
      { id: 2, title: 'Nova CRM rollout', customer_id: 1, employee_id: 2, value: 31000, stage: 'Proposal', days_since_update: 3 },
      { id: 3, title: 'Bright Foods pilot', customer_id: 3, employee_id: 3, value: 9000, stage: 'Qualified', days_since_update: 15 },
      { id: 4, title: 'Zen Labs upgrade', customer_id: 4, employee_id: 2, value: 18000, stage: 'Proposal', days_since_update: 2 },
      { id: 5, title: 'Kite integration', customer_id: 6, employee_id: 4, value: 27000, stage: 'Negotiation', days_since_update: 4 },
      { id: 6, title: 'Verma Cloud expansion', customer_id: 7, employee_id: 1, value: 54000, stage: 'Won', days_since_update: 1 },
    ],
    tasks: [
      { id: 1, title: 'Demo with Acme Corp.', due: 'Dec 4', status: 'Open', owner_id: 1 },
      { id: 2, title: 'Send proposal to Nova Retail', due: 'Dec 4', status: 'Open', owner_id: 2 },
      { id: 3, title: 'Follow up Bright Foods', due: 'Dec 5', status: 'Open', owner_id: 3 },
      { id: 4, title: 'Update pipeline report', due: 'Dec 6', status: 'Done', owner_id: 4 },
    ],
  }
}

export const INITIAL_SCHEMA_TABLES: SchemaTable[] = [
  {
    name: 'customers',
    description: 'Stores company customer accounts, primary contacts, cities, and onboarding status.',
    sourceType: 'table',
    indexes: ['idx_customers_city', 'idx_customers_status'],
    enumMappings: {
      status: { '1': 'Active', '2': 'Inactive', '3': 'Pending' },
    },
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true, description: 'Unique customer account identifier' },
      { name: 'name', type: 'varchar(120)', description: 'Primary contact full name' },
      { name: 'email', type: 'varchar(180)', description: 'Customer contact email (PII)' },
      { name: 'phone', type: 'varchar(32)', description: 'Customer phone number' },
      { name: 'company_name', type: 'varchar(150)', description: 'Account organization name' },
      { name: 'city', type: 'varchar(80)', indexed: true, description: 'Primary city' },
      { name: 'status', type: 'integer', indexed: true, description: '1=Active, 2=Inactive, 3=Pending' },
      { name: 'registered_at', type: 'date', indexed: true, description: 'Account registration date' },
    ],
  },
  {
    name: 'orders',
    description: 'Customer orders and purchases linked to customers and responsible sales employees.',
    sourceType: 'table',
    indexes: ['idx_orders_customer_id', 'idx_orders_employee_id', 'idx_orders_date'],
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true },
      { name: 'customer_id', type: 'integer', foreignKey: 'customers.id', indexed: true },
      { name: 'employee_id', type: 'integer', foreignKey: 'employees.id', indexed: true },
      { name: 'product_name', type: 'varchar(120)', description: 'CRM module or package sold' },
      { name: 'order_date', type: 'date', indexed: true },
      { name: 'amount', type: 'numeric(12,2)', description: 'Order value in USD' },
      { name: 'status', type: 'varchar(32)', description: 'Completed, Pending, Cancelled, or Refunded' },
    ],
  },
  {
    name: 'employees',
    description: 'Sales team directory, department assignment, and monthly revenue quotas.',
    sourceType: 'table',
    indexes: ['idx_employees_dept'],
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true },
      { name: 'name', type: 'varchar(120)' },
      { name: 'department', type: 'varchar(80)', indexed: true },
      { name: 'role', type: 'varchar(80)' },
      { name: 'monthly_target', type: 'numeric(12,2)', description: 'Monthly closed revenue quota' },
      { name: 'status', type: 'varchar(32)' },
    ],
  },
  {
    name: 'leads',
    description: 'Inbound and outbound prospective customers with qualification scores.',
    sourceType: 'table',
    indexes: ['idx_leads_status'],
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true },
      { name: 'name', type: 'varchar(120)' },
      { name: 'company', type: 'varchar(150)' },
      { name: 'status', type: 'varchar(32)', indexed: true },
      { name: 'score', type: 'integer', description: 'Lead intent score (0–100)' },
      { name: 'owner_id', type: 'integer', foreignKey: 'employees.id' },
    ],
  },
  {
    name: 'deals',
    description: 'Active sales opportunities, pipeline stage, and days since last activity.',
    sourceType: 'table',
    indexes: ['idx_deals_stage', 'idx_deals_customer_id'],
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true },
      { name: 'title', type: 'varchar(160)' },
      { name: 'customer_id', type: 'integer', foreignKey: 'customers.id', indexed: true },
      { name: 'employee_id', type: 'integer', foreignKey: 'employees.id' },
      { name: 'value', type: 'numeric(12,2)' },
      { name: 'stage', type: 'varchar(32)', indexed: true },
      { name: 'days_since_update', type: 'integer', description: 'Days elapsed since last rep update' },
    ],
  },
  {
    name: 'tasks',
    description: 'Sales follow-ups, demos, and pipeline review tasks.',
    sourceType: 'table',
    indexes: ['idx_tasks_status'],
    columns: [
      { name: 'id', type: 'integer', primaryKey: true, indexed: true },
      { name: 'title', type: 'varchar(200)' },
      { name: 'due', type: 'varchar(40)' },
      { name: 'status', type: 'varchar(24)', indexed: true },
      { name: 'owner_id', type: 'integer', foreignKey: 'employees.id' },
    ],
  },
]

export const INITIAL_BUSINESS_DEFINITIONS: BusinessDefinition[] = [
  {
    id: 'revenue_metric',
    term: 'Company Revenue',
    formulaLabel: "SUM(orders.amount) WHERE status = 'Completed'",
    description: 'Approved definition injected into LLM prompts so revenue is never guessed inconsistently.',
    ruleKey: 'completed_orders',
  },
  {
    id: 'stale_deal',
    term: 'Stale Deal / Needs Attention',
    formulaLabel: "deals.days_since_update > 10 AND stage != 'Won'",
    description: 'Open opportunities with no CRM update for more than 10 days.',
  },
  {
    id: 'target_achievement',
    term: 'Monthly Target Achieved',
    formulaLabel: 'SUM(this_month_completed_orders) >= employees.monthly_target',
    description: 'Evaluated per sales employee using approved revenue definition.',
  },
]

export const INITIAL_CONNECTION_CONFIG: CrmConnectionConfig = {
  mode: 'database',
  connected: true,
  schemaDiscovered: true,
  lastSyncedAt: 'Just now (POC Sandbox)',
  dbDriver: 'PostgreSQL',
  host: 'crm-db.internal',
  port: '5432',
  databaseName: 'company_crm',
  schemaName: 'public',
  username: 'crm_readonly_svc',
  passwordMasked: '••••••••••••',
  readOnlyRoleVerified: true,
  apiProvider: 'Salesforce REST',
  apiBaseEndpoint: 'https://acme.my.salesforce.com/services/data/v59.0',
  authMethod: 'OAuth 2.0',
  clientId: '3MVG9pRzvMkjBur_readonly',
  apiSecretMasked: '••••••••••••••••••',
  scopes: ['api:read', 'chatter_api:read'],
}

export const INITIAL_INTEGRATIONS = [
  {
    id: 'int-zoho-people',
    provider: 'zoho_people' as const,
    name: 'Zoho People',
    subtitle: 'Live OAuth 2.0 · Employees, Attendance, Leave, Departments',
    authType: 'OAuth 2.0' as const,
    defaultEndpoint: 'https://people.zoho.in/people/api',
    supportsLiveOAuth: true,
    status: 'available' as const,
  },
  {
    id: 'int-zoho-crm',
    provider: 'zoho_crm' as const,
    name: 'Zoho CRM',
    subtitle: 'OAuth 2.0 · Leads, Deals, Accounts, Contacts, Invoices',
    authType: 'OAuth 2.0' as const,
    defaultEndpoint: 'https://www.zohoapis.com/crm/v6',
    status: 'available' as const,
  },
  {
    id: 'int-salesforce',
    provider: 'salesforce' as const,
    name: 'Salesforce',
    subtitle: 'OAuth 2.0 · Accounts, Contacts, Opportunities, Cases',
    authType: 'OAuth 2.0' as const,
    defaultEndpoint: 'https://login.salesforce.com/services/data/v60.0',
    status: 'available' as const,
  },
  {
    id: 'int-hubspot',
    provider: 'hubspot' as const,
    name: 'HubSpot CRM',
    subtitle: 'OAuth 2.0 · Contacts, Companies, Deals, Tickets',
    authType: 'OAuth 2.0' as const,
    defaultEndpoint: 'https://api.hubapi.com/crm/v3',
    status: 'available' as const,
  },
  {
    id: 'int-pipedrive',
    provider: 'pipedrive' as const,
    name: 'Pipedrive',
    subtitle: 'API Token · Deals, Pipelines, Persons, Organizations',
    authType: 'API Key' as const,
    defaultEndpoint: 'https://api.pipedrive.com/v1',
    status: 'available' as const,
  },
  {
    id: 'int-dynamics365',
    provider: 'dynamics365' as const,
    name: 'Dynamics 365',
    subtitle: 'OAuth 2.0 · Dataverse Accounts, Leads, Opportunities',
    authType: 'OAuth 2.0' as const,
    defaultEndpoint: 'https://org.api.crm.dynamics.com/api/data/v9.2',
    status: 'available' as const,
  },
  {
    id: 'int-freshsales',
    provider: 'freshsales' as const,
    name: 'Freshsales',
    subtitle: 'API Key · Contacts, Accounts, Deals, Sales Activities',
    authType: 'API Key' as const,
    defaultEndpoint: 'https://domain.freshsales.io/api',
    status: 'available' as const,
  },
  {
    id: 'int-database',
    provider: 'database' as const,
    name: 'Custom Database',
    subtitle: 'MySQL, PostgreSQL, SQLite, SQL Server, Oracle (Read-Only)',
    authType: 'SQL' as const,
    status: 'connected' as const,
    lastSyncedAt: 'POC Sandbox',
  },
]

export const ROLE_DEFINITIONS: Record<string, RoleDefinition> = {
  admin: {
    id: 'admin',
    name: 'Platform Admin',
    description: 'Full control over CRM connectors, schema definitions, RBAC policies, audit logs, and CRM data.',
    permissions: [
      'view_overview',
      'use_ai_chat',
      'view_crm_data',
      'edit_crm_data',
      'export_data',
      'manage_connections',
      'manage_schema',
      'manage_rbac',
      'view_audit_logs',
      'manage_security',
    ],
    allowedTables: ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks'],
    canViewPii: true,
  },
  manager: {
    id: 'manager',
    name: 'Sales Manager',
    description: 'Can view all CRM tables, quotas, revenue reports, and export insights. No infrastructure admin.',
    permissions: ['view_overview', 'use_ai_chat', 'view_crm_data', 'edit_crm_data', 'export_data', 'view_audit_logs'],
    allowedTables: ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks'],
    canViewPii: true,
  },
  sales_rep: {
    id: 'sales_rep',
    name: 'Sales Representative',
    description: 'Access to Customers, Leads, Deals, and Tasks. Restricted from employee target tables and system settings.',
    permissions: ['view_overview', 'use_ai_chat', 'view_crm_data', 'edit_crm_data'],
    allowedTables: ['customers', 'leads', 'deals', 'tasks'],
    canViewPii: false,
  },
  analyst: {
    id: 'analyst',
    name: 'BI Analyst (Read-Only)',
    description: 'Read-only analytical access to schema metadata, revenue, customers, and AI queries with PII masked.',
    permissions: ['view_overview', 'use_ai_chat', 'view_crm_data', 'export_data', 'manage_schema'],
    allowedTables: ['customers', 'orders', 'leads', 'deals', 'employees'],
    canViewPii: false,
  },
}

export const DEMO_USERS: EmployeeUser[] = [
  {
    id: 'emp-admin',
    name: 'Harshal Patel',
    email: 'harshal.admin@acme-corp.internal',
    role: 'admin',
    department: 'IT & Infrastructure',
    title: 'CRM Platform Administrator',
    lastLoginAt: 'Active session',
  },
  {
    id: 'emp-mgr',
    name: 'Ananya Sharma',
    email: 'ananya.sharma@acme-corp.internal',
    role: 'manager',
    department: 'Revenue Operations',
    title: 'VP of Sales',
    lastLoginAt: 'Active session',
  },
  {
    id: 'emp-rep',
    name: 'Rohan Nair',
    email: 'rohan.nair@acme-corp.internal',
    role: 'sales_rep',
    department: 'Inside Sales',
    title: 'Sales Representative',
    lastLoginAt: 'Active session',
  },
  {
    id: 'emp-bi',
    name: 'Kavya Iyer',
    email: 'kavya.iyer@acme-corp.internal',
    role: 'analyst',
    department: 'Business Intelligence',
    title: 'Senior Data Analyst',
    lastLoginAt: 'Active session',
  },
]

export const MCP_TOOLS: McpTool[] = [
  {
    name: 'list_crm_objects',
    description: 'Lists authorized CRM tables or API objects available to the authenticated user role.',
    requiredPermission: 'view_crm_data',
    targetTables: ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks'],
    readOnly: true,
  },
  {
    name: 'get_schema_metadata',
    description: 'Retrieves discovered columns, foreign keys, and approved business definitions.',
    requiredPermission: 'use_ai_chat',
    targetTables: ['customers', 'orders', 'leads', 'deals', 'employees', 'tasks'],
    readOnly: true,
  },
  {
    name: 'search_customers',
    description: 'Executes parameterized read-only filtering on customer accounts.',
    requiredPermission: 'view_crm_data',
    targetTables: ['customers'],
    readOnly: true,
  },
  {
    name: 'fetch_sales_records',
    description: 'Aggregates order revenue and employee quota performance using company business rules.',
    requiredPermission: 'view_crm_data',
    targetTables: ['orders', 'employees'],
    readOnly: true,
  },
  {
    name: 'generate_pipeline_report',
    description: 'Summarizes active deals, stale opportunities, and stage conversion counts.',
    requiredPermission: 'view_crm_data',
    targetTables: ['deals', 'leads'],
    readOnly: true,
  },
]

export const INITIAL_SECURITY_SETTINGS: SecuritySettings = {
  readOnlyMode: true,
  maskCustomerEmails: false,
  rowLimit: 10,
  queryTimeoutSeconds: 15,
  enforceRbacBeforeLlmExecution: true,
  allowCsvExport: true,
}

export function getCompanyConfigFromEnv(): CompanyConfig {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'
  const demoMode = (import.meta.env.VITE_DEMO_MODE ?? 'true') !== 'false'
  const rawMode = import.meta.env.VITE_DEPLOYMENT_MODE
  const deploymentMode =
    rawMode === 'customer-cloud' || rawMode === 'split-ai-server' ? rawMode : 'on-premises'

  return {
    companyName: import.meta.env.VITE_COMPANY_NAME || 'Acme Corp',
    instanceUrl: import.meta.env.VITE_COMPANY_INSTANCE_URL || 'https://ai.acme-corp.internal',
    apiBaseUrl,
    deploymentMode,
    demoMode,
    ollamaModel: 'qwen2.5:14b',
    ollamaEndpointMasked: 'http://ollama:11434 (private internal)',
    backendVersion: 'FastAPI Orchestrator v1.0',
  }
}

export function createInitialChatThreads(): ChatThread[] {
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return [
    {
      id: 'thread-welcome',
      title: 'Revenue & Pipeline Briefing',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: 'msg-welcome',
          role: 'assistant',
          timestamp: now,
          content:
            'Welcome to your company-owned CRM AI Assistant. Ask questions in plain English—the FastAPI orchestrator uses your discovered schema and local Ollama model to plan a validated read-only query.',
        },
      ],
    },
  ]
}
