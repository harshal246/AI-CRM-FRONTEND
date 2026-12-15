import type { CrmIntegrationProvider } from '../types/crm'

export type CrmGuideKey =
  | 'zoho_mcp'
  | 'zoho_oauth'
  | 'salesforce'
  | 'hubspot'
  | 'pipedrive'
  | 'database'
  | 'custom_api'

export interface CrmGuideStep {
  title: string
  detail: string
  code?: string
}

export interface CrmConnectionGuide {
  key: CrmGuideKey
  provider?: CrmIntegrationProvider
  title: string
  subtitle: string
  authBadge: string
  prerequisites: string[]
  steps: CrmGuideStep[]
  tip?: string
}

export const CRM_CONNECTION_GUIDES: Record<CrmGuideKey, CrmConnectionGuide> = {
  zoho_mcp: {
    key: 'zoho_mcp',
    provider: 'zoho_mcp',
    title: 'How to Connect Zoho MCP',
    subtitle: 'Streamable HTTP · Zoho CRM, Zoho People & Zoho Cliq',
    authBadge: 'MCP · Streamable HTTP',
    prerequisites: [
      'A Zoho account with access to Zoho MCP Console (mcp.zoho.com).',
      'Live Mode enabled in Settings (or click "Enable Live Mode" if Sandbox Mode is active).',
    ],
    steps: [
      {
        title: 'Create or open your Zoho MCP Server',
        detail:
          'Sign in to the Zoho MCP Console, create a new MCP server (or open an existing one), and add the Zoho CRM / Zoho People / Zoho Cliq tools you want the AI assistant to use.',
      },
      {
        title: 'Copy the Streamable HTTP endpoint URL',
        detail:
          'In Zoho MCP Console, open the Connect tab and copy your Streamable HTTP server URL.',
        code: 'https://server-supernova-....zohomcp.in/mcp/.../message',
      },
      {
        title: 'Paste the URL in the connection form (or backend .env)',
        detail:
          'Select the Zoho MCP card or tab, enter a Connection Name, and paste the URL into "Zoho MCP Server URL". Optionally, you can set ZOHO_MCP_URL in your backend .env file instead.',
      },
      {
        title: 'Connect & discover live tools',
        detail:
          'Click "Connect Zoho MCP". The backend will connect, discover all available MCP tools automatically, and enable them for AI queries.',
      },
    ],
    tip: 'After connecting, click "List Live MCP Tools" or open CRM Explorer to verify which Zoho tools were discovered.',
  },

  zoho_oauth: {
    key: 'zoho_oauth',
    provider: 'zoho_crm',
    title: 'How to Connect Zoho OAuth 2.0',
    subtitle: 'Direct OAuth for Zoho People or Zoho CRM (COQL)',
    authBadge: 'OAuth 2.0',
    prerequisites: [
      'A Zoho account with access to the Zoho API Console (api-console.zoho.com).',
      'Backend running on http://127.0.0.1:8001.',
    ],
    steps: [
      {
        title: 'Register a Server-based Application in Zoho API Console',
        detail:
          'Go to api-console.zoho.com, click "Add Client" → "Server-based Applications", and enter your app details.',
      },
      {
        title: 'Set the Authorized Redirect URI',
        detail: 'Add the backend OAuth callback URL as your Authorized Redirect URI in Zoho.',
        code: 'http://127.0.0.1:8001/api/v1/connectors/zoho/callback',
      },
      {
        title: 'Select Zoho Product & Region (DC)',
        detail:
          'In the form below, choose Zoho People or Zoho CRM, pick your Zoho data center region (e.g., in, com, eu, com.au, jp, ca), and paste your Client ID and Client Secret.',
      },
      {
        title: 'Authorize with Zoho',
        detail:
          'Click "Start Zoho OAuth" to sign in to Zoho and grant read access. You will be redirected back once tokens are stored.',
      },
    ],
    tip: 'Make sure the Zoho Region (DC) matches where your Zoho organization is hosted (for example, .in for India or .com for US).',
  },

  salesforce: {
    key: 'salesforce',
    provider: 'salesforce',
    title: 'How to Connect Salesforce',
    subtitle: 'Managed OAuth (PKCE + Refresh Token) · Salesforce Hosted MCP',
    authBadge: 'MCP · Managed OAuth',
    prerequisites: [
      'A Salesforce org (Production, Developer, or Sandbox) with Hosted MCP / External Client App access.',
      'Backend .env configured with SALESFORCE_CLIENT_ID and SALESFORCE_CLIENT_SECRET.',
    ],
    steps: [
      {
        title: 'Create a Salesforce Connected App / External Client App',
        detail:
          'In Salesforce Setup, create an External Client App (or Connected App) with OAuth enabled, PKCE supported, and read-only SObject / MCP scopes.',
      },
      {
        title: 'Configure the Callback URL',
        detail: 'Set the OAuth Callback URL in Salesforce to match your backend callback endpoint.',
        code: 'http://localhost:8001/api/v1/connectors/salesforce/callback',
      },
      {
        title: 'Add Salesforce credentials to backend .env',
        detail:
          'Set SALESFORCE_CLIENT_ID, SALESFORCE_CLIENT_SECRET, and optionally SALESFORCE_MCP_URL in your backend .env file, then restart the backend.',
      },
      {
        title: 'Choose environment & authorize',
        detail:
          'In the form below, select Production/Developer (login.salesforce.com) or Sandbox (test.salesforce.com), optionally paste your SObject Reads MCP URL, and click "Connect Salesforce".',
      },
    ],
    tip: 'Tokens are encrypted and stored in your backend automatically, with refresh-token support so you stay connected.',
  },

  hubspot: {
    key: 'hubspot',
    provider: 'hubspot',
    title: 'How to Connect HubSpot CRM',
    subtitle: 'OAuth 2.1 + PKCE · HubSpot Hosted MCP (Contacts, Companies, Deals)',
    authBadge: 'MCP · OAuth 2.1 + PKCE',
    prerequisites: [
      'A HubSpot account and a HubSpot Developer App with OAuth enabled.',
      'Backend .env configured with HUBSPOT_CLIENT_ID and HUBSPOT_CLIENT_SECRET.',
    ],
    steps: [
      {
        title: 'Create a HubSpot App in your Developer Portal',
        detail:
          'Open HubSpot Developer Portal, create an app, and enable read-only CRM scopes (Contacts, Companies, Deals).',
      },
      {
        title: 'Add the OAuth Redirect URI',
        detail: 'In your HubSpot app Auth settings, add the backend callback URL.',
        code: 'http://127.0.0.1:8001/api/v1/connectors/hubspot/callback',
      },
      {
        title: 'Configure backend .env',
        detail:
          'Set HUBSPOT_CLIENT_ID, HUBSPOT_CLIENT_SECRET, and HUBSPOT_MCP_URL (default: https://mcp-na2.hubspot.com) in your backend .env file.',
        code: 'HUBSPOT_MCP_URL=https://mcp-na2.hubspot.com',
      },
      {
        title: 'Connect HubSpot',
        detail:
          'Enter a Connection Name (and optional MCP Server URL) in the form below, then click "Connect HubSpot" to approve read-only MCP access.',
      },
    ],
    tip: 'Use the HubSpot MCP URL that matches your HubSpot region (e.g., mcp-na2.hubspot.com or your portal-assigned MCP endpoint).',
  },

  pipedrive: {
    key: 'pipedrive',
    provider: 'pipedrive',
    title: 'How to Connect Pipedrive',
    subtitle: 'Read-Only OAuth 2.1 + PKCE · Pipedrive Hosted MCP',
    authBadge: 'MCP · OAuth 2.1 + PKCE',
    prerequisites: [
      'An active Pipedrive account.',
      'No manual app setup required if using Dynamic Client Registration (DCR).',
    ],
    steps: [
      {
        title: 'Keep or customize the Pipedrive MCP Server URL',
        detail:
          'The form is pre-filled with Pipedrive’s official Hosted MCP URL. Keep it as-is unless you are using a custom MCP endpoint.',
        code: 'https://mcp.pipedrive.ai/mcp',
      },
      {
        title: 'Client ID & Secret are optional (DCR supported)',
        detail:
          'Leave Client ID and Client Secret blank to let the backend automatically register via OAuth 2.1 Dynamic Client Registration (DCR), or enter your own Pipedrive Marketplace App credentials.',
      },
      {
        title: 'Verify the Redirect URI',
        detail: 'Ensure the Redirect URI matches your backend callback URL.',
        code: 'http://127.0.0.1:8001/api/v1/connectors/pipedrive/callback',
      },
      {
        title: 'Authorize with Pipedrive',
        detail:
          'Click "Authorize with Pipedrive" to sign in to Pipedrive and approve read-only MCP access for Deals, Pipelines, Persons, and Organizations.',
      },
    ],
    tip: 'Pipedrive MCP is read-only, so your AI assistant can analyze deals and pipelines without modifying CRM records.',
  },

  database: {
    key: 'database',
    provider: 'database',
    title: 'How to Connect a Custom Database (SQL)',
    subtitle: 'PostgreSQL, MySQL, SQLite, SQL Server, Oracle (Read-Only)',
    authBadge: 'SQL · Read-Only AST Validated',
    prerequisites: [
      'A read-only database user (strongly recommended) with SELECT permissions on your CRM tables.',
      'For networked databases, ensure the host is listed in ALLOWED_SOURCE_HOSTS in backend .env.',
    ],
    steps: [
      {
        title: 'Choose your SQL Engine / Dialect',
        detail:
          'Select PostgreSQL, MySQL, SQLite, SQL Server, or Oracle. Default ports and schemas are filled in automatically.',
      },
      {
        title: 'Enter connection details (or load the SQLite preset)',
        detail:
          'For SQLite, enter the file path (or click "Preset: Sample CRM SQLite" to try /app/db/sample_crm.db). For other databases, enter Host, Port, Database Name, optional Schema, Username, and Password.',
      },
      {
        title: 'Test the connection',
        detail:
          'Click "Test Connection" to verify that the backend can reach your database with the provided credentials.',
      },
      {
        title: 'Save & discover schema',
        detail:
          'Click "Connect & Discover SQL" (in Live Mode) to save the encrypted connection and automatically inspect tables, columns, primary keys, and foreign keys.',
      },
    ],
    tip: 'Every AI-generated SQL query is validated by the SQLGlot AST guardrail to allow only read-only SELECT statements.',
  },

  custom_api: {
    key: 'custom_api',
    title: 'How to Connect a Custom REST / OAuth2 API',
    subtitle: 'Generic REST endpoint with OAuth 2.0 or API Key / Bearer auth',
    authBadge: 'REST API',
    prerequisites: [
      'Base API endpoint URL for your CRM or internal service.',
      'OAuth 2.0 Client ID or an API Key / Bearer token.',
    ],
    steps: [
      {
        title: 'Select Provider & API Endpoint',
        detail:
          'Choose "Custom REST / OAuth2" from the Provider dropdown and enter your service’s base API URL.',
      },
      {
        title: 'Choose Authentication Method',
        detail:
          'Select either "OAuth 2.0" or "API Key / Bearer" and provide your Client ID or API Key.',
      },
      {
        title: 'Test Connection & Sync Schema',
        detail:
          'Click "Test Connection" to verify reachability, then click "Sync Schema" to load available entities.',
      },
    ],
    tip: 'For Zoho, Salesforce, HubSpot, or Pipedrive, use their dedicated connector cards above for full live OAuth / MCP support.',
  },
}

export function getGuideKeyForProvider(provider: CrmIntegrationProvider): CrmGuideKey {
  switch (provider) {
    case 'zoho_mcp':
      return 'zoho_mcp'
    case 'zoho_people':
    case 'zoho_crm':
      return 'zoho_oauth'
    case 'salesforce':
      return 'salesforce'
    case 'hubspot':
      return 'hubspot'
    case 'pipedrive':
      return 'pipedrive'
    case 'database':
      return 'database'
    default:
      return 'custom_api'
  }
}
