import type {
  AttendanceRecord,
  Branch,
  CheckIn,
  Employee,
  Expense,
  GymSettings,
  Invoice,
  InvoiceItem,
  InvoiceKind,
  ActivityLog,
  Member,
  Plan,
  StaffUser,
  Subscription,
  Tenant,
} from '@/domain/types'

export interface Session {
  user: StaffUser
  tenant: Tenant
}

/**
 * Member creation payload. Operational flags (walletBalance/active/archived)
 * are optional so quick-register and full onboarding stay lean — the backend
 * supplies sane defaults.
 */
export interface NewMemberInput {
  branchId: string
  fullName: string
  phone: string
  phone2?: string | null
  photoUrl?: string | null
  rfidCard?: string | null
  dob?: string | null
  age?: number | null
  weight?: number | null
  gender?: Member['gender']
  medicalNotes?: string | null
  generalNotes?: string | null
  walletBalance?: number
  active?: boolean
  archived?: boolean
}

export type NewPlanInput = Omit<Plan, 'id' | 'tenantId'>

export interface NewSubscriptionInput {
  memberId: string
  planId: string
  startDate: string
  /** Optional explicit end date; when omitted it's derived from the plan duration. */
  endDate?: string
  pricePaid: number
  discount: number
  paymentMethod: Subscription['paymentMethod']
}

export type NewExpenseInput = Omit<Expense, 'id' | 'tenantId' | 'createdAt'>

export interface NewInvoiceInput {
  branchId?: string | null
  memberId?: string | null
  kind: InvoiceKind
  items?: InvoiceItem[]
  amount: number
  discount?: number
  paymentMethod: Invoice['paymentMethod']
  note?: string | null
}

export type NewEmployeeInput = Omit<Employee, 'id' | 'tenantId' | 'createdAt'>
export type NewAttendanceInput = Omit<AttendanceRecord, 'id' | 'tenantId'>

export interface CheckInResult {
  status: 'granted' | 'denied'
  reason?: string
  member?: Member
  checkIn: CheckIn
}

/**
 * The single contract every data backend honours. The UI depends only on
 * this interface, so the mock and Supabase implementations are fully
 * interchangeable via one env flag.
 */
export interface GymApi {
  /* auth / session */
  signIn(email: string, password: string): Promise<Session>
  signOut(): Promise<void>
  getSession(): Promise<Session | null>

  /* org */
  listBranches(): Promise<Branch[]>
  listStaff(): Promise<StaffUser[]>

  /* members */
  listMembers(): Promise<Member[]>
  getMember(id: string): Promise<Member | null>
  createMember(input: NewMemberInput): Promise<Member>
  updateMember(id: string, patch: Partial<NewMemberInput>): Promise<Member>
  deleteMember(id: string): Promise<void>
  setMemberActive(id: string, active: boolean): Promise<Member>
  setMemberArchived(id: string, archived: boolean): Promise<Member>
  resetMemberBalance(id: string): Promise<Member>

  /* plans */
  listPlans(): Promise<Plan[]>
  createPlan(input: NewPlanInput): Promise<Plan>
  updatePlan(id: string, patch: Partial<NewPlanInput>): Promise<Plan>
  deletePlan(id: string): Promise<void>
  setQuickCheckinPlan(id: string): Promise<void>

  /* subscriptions */
  listSubscriptions(): Promise<Subscription[]>
  createSubscription(input: NewSubscriptionInput): Promise<Subscription>
  pauseSubscription(id: string): Promise<Subscription>
  resumeSubscription(id: string): Promise<Subscription>
  redeemCode(code: string): Promise<Subscription>

  /* access control */
  listCheckIns(): Promise<CheckIn[]>
  checkIn(args: { rfid?: string; memberId?: string; gate: string }): Promise<CheckInResult>

  /* finance: expenses */
  listExpenses(): Promise<Expense[]>
  createExpense(input: NewExpenseInput): Promise<Expense>
  deleteExpense(id: string): Promise<void>

  /* finance: invoices / billing */
  listInvoices(): Promise<Invoice[]>
  createInvoice(input: NewInvoiceInput): Promise<Invoice>
  topUpWallet(memberId: string, amount: number, method: Invoice['paymentMethod']): Promise<Invoice>
  chargeCard(memberId: string, amount: number, note?: string): Promise<Invoice>

  /* people: employees & attendance */
  listEmployees(): Promise<Employee[]>
  createEmployee(input: NewEmployeeInput): Promise<Employee>
  updateEmployee(id: string, patch: Partial<NewEmployeeInput>): Promise<Employee>
  deleteEmployee(id: string): Promise<void>
  listAttendance(): Promise<AttendanceRecord[]>
  recordAttendance(input: NewAttendanceInput): Promise<AttendanceRecord>

  /* audit trail */
  listActivity(): Promise<ActivityLog[]>

  /* settings */
  getSettings(): Promise<GymSettings>
  updateSettings(patch: Partial<GymSettings>): Promise<GymSettings>

  /* realtime — returns an unsubscribe fn */
  onChange(listener: () => void): () => void
}
