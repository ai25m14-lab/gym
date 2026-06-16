/* ============================================================
   Core domain model for the Pulse gym management platform.
   These types are shared by the mock backend, the Supabase
   backend, and the entire UI layer.
   ============================================================ */

export type Role = 'super_admin' | 'admin' | 'receptionist' | 'trainer'

export type MemberStatus = 'active' | 'paused' | 'expired'
export type SubscriptionStatus = 'active' | 'paused' | 'expired'
export type DurationType = 'day' | 'week' | 'fortnight' | 'month' | 'custom'
export type PaymentMethod = 'cash' | 'card' | 'wallet'
export type Gender = 'male' | 'female' | 'other'
export type AccessStatus = 'granted' | 'denied'

export type ExpenseCategory =
  | 'rent'
  | 'salaries'
  | 'utilities'
  | 'equipment'
  | 'maintenance'
  | 'marketing'
  | 'supplies'
  | 'other'

/** A financial document. Subscriptions, POS sales, top-ups and card charges all become invoices. */
export type InvoiceKind = 'subscription' | 'pos' | 'topup' | 'card_payment'

export type EmployeeRole = 'manager' | 'receptionist' | 'trainer' | 'cleaner' | 'sales' | 'other'
export type AttendanceStatus = 'present' | 'absent' | 'leave' | 'remote'

export type ActivityType =
  | 'subscription_created'
  | 'subscription_renewed'
  | 'subscription_paused'
  | 'subscription_resumed'
  | 'code_redeemed'
  | 'member_archived'
  | 'member_restored'
  | 'member_deactivated'
  | 'member_activated'
  | 'balance_reset'

export interface Tenant {
  id: string
  name: string
  slug: string
}

export interface Branch {
  id: string
  tenantId: string
  name: string
  address?: string
  phone?: string
}

export interface StaffUser {
  id: string
  tenantId: string
  branchId: string | null
  fullName: string
  email: string
  role: Role
  avatarUrl?: string | null
  active: boolean
}

export interface Plan {
  id: string
  tenantId: string
  name: string
  description?: string
  price: number
  durationType: DurationType
  /** Concrete number of days the plan grants (derived from durationType, or custom). */
  durationDays: number
  /** Optional cap on training sessions; null = unlimited. */
  sessionCount: number | null
  /** When true, this plan is the default for one-tap quick check-in. */
  isQuickCheckin: boolean
  active: boolean
  color: string
}

export interface Member {
  id: string
  tenantId: string
  branchId: string
  fullName: string
  phone: string
  phone2?: string | null
  photoUrl?: string | null
  rfidCard?: string | null
  dob?: string | null
  /** Explicit age in years (عمر اللاعب). Independent of dob. */
  age?: number | null
  /** Body weight in kg (وزن اللاعب). */
  weight?: number | null
  gender?: Gender | null
  medicalNotes?: string | null
  generalNotes?: string | null
  /** Stored wallet/card balance the member can spend at the desk. */
  walletBalance: number
  /** Account access flag — false = deactivated (تعطيل الحساب); blocks check-in. */
  active: boolean
  /** Soft-delete / archive flag (أرشيف المشتركين). */
  archived: boolean
  createdAt: string
}

export interface Subscription {
  id: string
  tenantId: string
  memberId: string
  planId: string
  startDate: string
  endDate: string
  status: SubscriptionStatus
  sessionsTotal: number | null
  sessionsUsed: number
  pricePaid: number
  discount: number
  paymentMethod: PaymentMethod
  /** Secure transfer/extension code. */
  code: string
  /** ISO timestamp when paused, for accurate remaining-time math. */
  pausedAt?: string | null
  createdAt: string
}

export interface CheckIn {
  id: string
  tenantId: string
  branchId: string
  memberId: string | null
  subscriptionId: string | null
  timestamp: string
  gate: string
  status: AccessStatus
  reason?: string | null
}

/* ---------- Finance: expenses, invoices, billing ---------- */

export interface Expense {
  id: string
  tenantId: string
  branchId: string | null
  category: ExpenseCategory
  amount: number
  note: string
  date: string
  createdAt: string
}

export interface InvoiceItem {
  name: string
  qty: number
  unitPrice: number
}

export interface Invoice {
  id: string
  tenantId: string
  branchId: string | null
  memberId: string | null
  subscriptionId: string | null
  kind: InvoiceKind
  items: InvoiceItem[]
  amount: number
  discount: number
  paymentMethod: PaymentMethod
  note?: string | null
  createdAt: string
}

/* ---------- People: employees & attendance ---------- */

export interface Employee {
  id: string
  tenantId: string
  branchId: string | null
  fullName: string
  role: EmployeeRole
  phone?: string | null
  email?: string | null
  salary: number
  active: boolean
  hireDate: string
  createdAt: string
}

export interface AttendanceRecord {
  id: string
  tenantId: string
  employeeId: string
  date: string
  status: AttendanceStatus
  checkIn?: string | null
  checkOut?: string | null
  note?: string | null
}

/* ---------- Audit trail ---------- */

export interface ActivityLog {
  id: string
  tenantId: string
  type: ActivityType
  memberId: string | null
  subscriptionId: string | null
  message: string
  /** Days credited/affected — used by the compensation-days report. */
  compensationDays?: number | null
  amount?: number | null
  actor?: string | null
  createdAt: string
}

/* ---------- Settings ---------- */

export interface GymSettings {
  tenantId: string
  gymName: string
  legalName?: string
  logoUrl?: string | null
  currency: string
  phone?: string
  email?: string
  address?: string
  timezone: string
  /** Days before expiry to trigger a renewal warning. */
  expiryWarningDays: number
  /** Idle days before a member is flagged as churn risk. */
  churnThresholdDays: number
  /** Default gates shown in the check-in console. */
  gates: string[]
  /** Toggle for WhatsApp/Telegram broadcast bridge (roadmap). */
  notificationsEnabled: boolean
}

/* ---------- Derived / view models ---------- */

export interface MemberWithStatus extends Member {
  status: MemberStatus
  activeSubscription: Subscription | null
  planName: string | null
  daysRemaining: number | null
}

export interface DashboardStats {
  totalProfit: number
  netCashFlow: number
  activeSubscriptions: number
  pausedSubscriptions: number
  expiredSubscriptions: number
  totalMembers: number
  checkInsToday: number
  newMembersThisPeriod: number
  revenueByDay: { label: string; value: number }[]
  membershipBreakdown: { label: string; value: number; color: string }[]
  churnRisk: number
}

export type DateRange = 'day' | 'week' | 'month' | 'year'
