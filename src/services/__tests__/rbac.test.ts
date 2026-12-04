import { describe, expect, it } from 'vitest'
import {
  DEMO_USERS,
  INITIAL_CONNECTION_CONFIG,
  INITIAL_SCHEMA_TABLES,
  INITIAL_SECURITY_SETTINGS,
  ROLE_DEFINITIONS,
  getCompanyConfigFromEnv,
} from '../../data/seed'
import { BackendApiClient } from '../apiClient'
import { canAccessTable, hasPermission, maskEmailValue, shouldMaskPii } from '../rbac'

describe('RBAC permissions and PII masking', () => {
  const admin = DEMO_USERS.find((u) => u.role === 'admin')!
  const salesRep = DEMO_USERS.find((u) => u.role === 'sales_rep')!
  const analyst = DEMO_USERS.find((u) => u.role === 'analyst')!

  it('restricts admin-only capabilities from sales_rep and analyst roles', () => {
    expect(hasPermission(admin, 'manage_connections', ROLE_DEFINITIONS)).toBe(true)
    expect(hasPermission(admin, 'manage_rbac', ROLE_DEFINITIONS)).toBe(true)

    expect(hasPermission(salesRep, 'manage_connections', ROLE_DEFINITIONS)).toBe(false)
    expect(hasPermission(salesRep, 'manage_schema', ROLE_DEFINITIONS)).toBe(false)
    expect(hasPermission(salesRep, 'manage_rbac', ROLE_DEFINITIONS)).toBe(false)

    expect(hasPermission(analyst, 'manage_schema', ROLE_DEFINITIONS)).toBe(true)
    expect(hasPermission(analyst, 'edit_crm_data', ROLE_DEFINITIONS)).toBe(false)
  })

  it('enforces table-level read access per role', () => {
    expect(canAccessTable(salesRep, 'customers', ROLE_DEFINITIONS)).toBe(true)
    expect(canAccessTable(salesRep, 'orders', ROLE_DEFINITIONS)).toBe(false)
    expect(canAccessTable(salesRep, 'employees', ROLE_DEFINITIONS)).toBe(false)
    expect(canAccessTable(analyst, 'orders', ROLE_DEFINITIONS)).toBe(true)
  })

  it('masks email PII based on global security policy or role capability', () => {
    expect(shouldMaskPii(admin, INITIAL_SECURITY_SETTINGS, ROLE_DEFINITIONS)).toBe(false)
    expect(shouldMaskPii(analyst, INITIAL_SECURITY_SETTINGS, ROLE_DEFINITIONS)).toBe(true)
    expect(
      shouldMaskPii(
        admin,
        { ...INITIAL_SECURITY_SETTINGS, maskCustomerEmails: true },
        ROLE_DEFINITIONS
      )
    ).toBe(true)
    expect(maskEmailValue('rahul@novaretail.in')).toBe('r•••@novaretail.in')
  })
})

describe('BackendApiClient sandbox workflow', () => {
  it('authenticates demo company users and tests DB/API connectors', async () => {
    const client = new BackendApiClient({ ...getCompanyConfigFromEnv(), demoMode: true })
    const auth = await client.login('rohan.nair@acme-corp.internal', 'pass')
    expect(auth.source).toBe('sandbox')
    expect(auth.user.role).toBe('sales_rep')

    const dbTest = await client.testConnection(INITIAL_CONNECTION_CONFIG)
    expect(dbTest.ok).toBe(true)
    expect(dbTest.steps.length).toBeGreaterThan(2)

    const apiTest = await client.testConnection({
      ...INITIAL_CONNECTION_CONFIG,
      mode: 'api',
    })
    expect(apiTest.ok).toBe(true)

    const schemaResult = await client.discoverSchema(
      INITIAL_CONNECTION_CONFIG,
      INITIAL_SCHEMA_TABLES
    )
    expect(schemaResult.tableCount).toBe(INITIAL_SCHEMA_TABLES.length)
  })
})
