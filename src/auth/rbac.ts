import type { Role } from '@/domain/types'

export type Permission =
  | 'dashboard'
  | 'members'
  | 'plans'
  | 'subscriptions'
  | 'checkin'
  | 'billing'
  | 'expenses'
  | 'employees'
  | 'reports'
  | 'staff'
  | 'finance'
  | 'settings'

/** Capability matrix. Receptionists run the front desk; trainers see the floor. */
const MATRIX: Record<Role, Permission[]> = {
  super_admin: [
    'dashboard', 'members', 'plans', 'subscriptions', 'checkin', 'billing',
    'expenses', 'employees', 'reports', 'staff', 'finance', 'settings',
  ],
  admin: [
    'dashboard', 'members', 'plans', 'subscriptions', 'checkin', 'billing',
    'expenses', 'employees', 'reports', 'staff', 'finance', 'settings',
  ],
  receptionist: ['dashboard', 'members', 'subscriptions', 'checkin', 'billing'],
  trainer: ['dashboard', 'members', 'checkin'],
}

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role]?.includes(permission) ?? false
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  receptionist: 'Receptionist',
  trainer: 'Trainer',
}
