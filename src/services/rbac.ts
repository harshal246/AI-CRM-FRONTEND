import { ROLE_DEFINITIONS } from '../data/seed'
import type {
  CrmTableName,
  EmployeeUser,
  Permission,
  RoleDefinition,
  RoleId,
  SecuritySettings,
} from '../types/crm'

export function getRoleDefinition(
  roleId: RoleId,
  roles: Record<string, RoleDefinition> = ROLE_DEFINITIONS
): RoleDefinition {
  return roles[roleId] ?? ROLE_DEFINITIONS.sales_rep
}

export function hasPermission(
  user: EmployeeUser | null,
  permission: Permission,
  roles: Record<string, RoleDefinition> = ROLE_DEFINITIONS
): boolean {
  if (!user) return false
  const role = getRoleDefinition(user.role, roles)
  return role.permissions.includes(permission)
}

export function canAccessTable(
  user: EmployeeUser | null,
  table: CrmTableName,
  roles: Record<string, RoleDefinition> = ROLE_DEFINITIONS
): boolean {
  if (!user) return false
  const role = getRoleDefinition(user.role, roles)
  return role.allowedTables.includes(table)
}

export function shouldMaskPii(
  user: EmployeeUser | null,
  security: SecuritySettings,
  roles: Record<string, RoleDefinition> = ROLE_DEFINITIONS
): boolean {
  if (security.maskCustomerEmails) return true
  if (!user) return true
  const role = getRoleDefinition(user.role, roles)
  return !role.canViewPii
}

export function maskEmailValue(email: string): string {
  const parts = email.split('@')
  if (parts.length !== 2) return '•••@•••'
  const local = parts[0]
  const visible = local.length > 0 ? local[0] : ''
  return `${visible}•••@${parts[1]}`
}
