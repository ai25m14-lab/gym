import { addDays, differenceInCalendarDays, formatISO, parseISO } from 'date-fns'
import type {
  ActivityLog,
  ActivityType,
  AttendanceRecord,
  Employee,
  Expense,
  GymSettings,
  Invoice,
  Member,
  Plan,
  Subscription,
} from '@/domain/types'
import { generateSubscriptionCode, subscriptionStatus } from '@/domain/helpers'
import { buildSeed, DEMO_PASSWORD, type SeedData } from './seed'
import type {
  CheckInResult,
  GymApi,
  NewAttendanceInput,
  NewEmployeeInput,
  NewExpenseInput,
  NewInvoiceInput,
  NewMemberInput,
  NewPlanInput,
  NewSubscriptionInput,
  Session,
} from './types'

const DB_KEY = 'pulse.db.v2'
const SESSION_KEY = 'pulse.session.v1'
const uid = () => crypto.randomUUID()
const nowIso = () => formatISO(new Date())
const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms))

function load(): SeedData {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as SeedData
    } catch {
      /* fall through to reseed */
    }
  }
  const seed = buildSeed()
  localStorage.setItem(DB_KEY, JSON.stringify(seed))
  return seed
}

export class MockApi implements GymApi {
  private db: SeedData
  private listeners = new Set<() => void>()

  constructor() {
    this.db = load()
  }

  /** Wipe persisted state and reseed — handy for demos. */
  static reset() {
    localStorage.removeItem(DB_KEY)
    localStorage.removeItem(SESSION_KEY)
  }

  private persist() {
    localStorage.setItem(DB_KEY, JSON.stringify(this.db))
    this.listeners.forEach((l) => l())
  }

  onChange(listener: () => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Resolve the signed-in staff member's name for audit-trail attribution. */
  private actor(): string {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return 'System'
    try {
      const { userId } = JSON.parse(raw) as { userId: string }
      return this.db.staff.find((s) => s.id === userId)?.fullName ?? 'System'
    } catch {
      return 'System'
    }
  }

  private log(entry: {
    type: ActivityType
    memberId?: string | null
    subscriptionId?: string | null
    message: string
    compensationDays?: number | null
    amount?: number | null
  }) {
    const item: ActivityLog = {
      id: uid(),
      tenantId: this.db.tenant.id,
      type: entry.type,
      memberId: entry.memberId ?? null,
      subscriptionId: entry.subscriptionId ?? null,
      message: entry.message,
      compensationDays: entry.compensationDays ?? null,
      amount: entry.amount ?? null,
      actor: this.actor(),
      createdAt: nowIso(),
    }
    this.db.activity.unshift(item)
  }

  /* ---------- auth ---------- */
  async signIn(email: string, password: string): Promise<Session> {
    await delay()
    const user = this.db.staff.find(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase() && s.active,
    )
    if (!user || password !== DEMO_PASSWORD) {
      throw new Error('Invalid email or password.')
    }
    const session: Session = { user, tenant: this.db.tenant }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }))
    return session
  }

  async signOut() {
    await delay(80)
    localStorage.removeItem(SESSION_KEY)
  }

  async getSession(): Promise<Session | null> {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    try {
      const { userId } = JSON.parse(raw) as { userId: string }
      const user = this.db.staff.find((s) => s.id === userId)
      if (!user) return null
      return { user, tenant: this.db.tenant }
    } catch {
      return null
    }
  }

  /* ---------- org ---------- */
  async listBranches() {
    await delay(60)
    return [...this.db.branches]
  }

  async listStaff() {
    await delay(60)
    return [...this.db.staff]
  }

  /* ---------- members ---------- */
  async listMembers() {
    await delay()
    return [...this.db.members]
  }

  async getMember(id: string) {
    await delay(60)
    return this.db.members.find((m) => m.id === id) ?? null
  }

  async createMember(input: NewMemberInput): Promise<Member> {
    await delay()
    const member: Member = {
      tenantId: this.db.tenant.id,
      id: uid(),
      branchId: input.branchId,
      fullName: input.fullName,
      phone: input.phone,
      phone2: input.phone2 ?? null,
      photoUrl: input.photoUrl ?? null,
      rfidCard: input.rfidCard ?? null,
      dob: input.dob ?? null,
      age: input.age ?? null,
      weight: input.weight ?? null,
      gender: input.gender ?? null,
      medicalNotes: input.medicalNotes ?? null,
      generalNotes: input.generalNotes ?? null,
      walletBalance: input.walletBalance ?? 0,
      active: input.active ?? true,
      archived: input.archived ?? false,
      createdAt: nowIso(),
    }
    this.db.members.unshift(member)
    this.persist()
    return member
  }

  async updateMember(id: string, patch: Partial<NewMemberInput>): Promise<Member> {
    await delay()
    const m = this.db.members.find((x) => x.id === id)
    if (!m) throw new Error('Member not found')
    Object.assign(m, patch)
    this.persist()
    return m
  }

  async deleteMember(id: string) {
    await delay()
    this.db.members = this.db.members.filter((m) => m.id !== id)
    this.db.subscriptions = this.db.subscriptions.filter((s) => s.memberId !== id)
    this.persist()
  }

  async setMemberActive(id: string, active: boolean): Promise<Member> {
    await delay()
    const m = this.db.members.find((x) => x.id === id)
    if (!m) throw new Error('Member not found')
    m.active = active
    this.log({
      type: active ? 'member_activated' : 'member_deactivated',
      memberId: m.id,
      message: active ? `Reactivated ${m.fullName}'s account` : `Deactivated ${m.fullName}'s account`,
    })
    this.persist()
    return m
  }

  async setMemberArchived(id: string, archived: boolean): Promise<Member> {
    await delay()
    const m = this.db.members.find((x) => x.id === id)
    if (!m) throw new Error('Member not found')
    m.archived = archived
    this.log({
      type: archived ? 'member_archived' : 'member_restored',
      memberId: m.id,
      message: archived ? `Archived ${m.fullName}` : `Restored ${m.fullName} from archive`,
    })
    this.persist()
    return m
  }

  async resetMemberBalance(id: string): Promise<Member> {
    await delay()
    const m = this.db.members.find((x) => x.id === id)
    if (!m) throw new Error('Member not found')
    const prev = m.walletBalance
    m.walletBalance = 0
    this.log({
      type: 'balance_reset',
      memberId: m.id,
      amount: prev,
      message: `Cleared wallet balance (was ${prev})`,
    })
    this.persist()
    return m
  }

  /* ---------- plans ---------- */
  async listPlans() {
    await delay(60)
    return [...this.db.plans]
  }

  async createPlan(input: NewPlanInput): Promise<Plan> {
    await delay()
    const p: Plan = { ...input, id: uid(), tenantId: this.db.tenant.id }
    if (p.isQuickCheckin) this.db.plans.forEach((x) => (x.isQuickCheckin = false))
    this.db.plans.push(p)
    this.persist()
    return p
  }

  async updatePlan(id: string, patch: Partial<NewPlanInput>): Promise<Plan> {
    await delay()
    const p = this.db.plans.find((x) => x.id === id)
    if (!p) throw new Error('Plan not found')
    if (patch.isQuickCheckin) this.db.plans.forEach((x) => (x.isQuickCheckin = false))
    Object.assign(p, patch)
    this.persist()
    return p
  }

  async deletePlan(id: string) {
    await delay()
    this.db.plans = this.db.plans.filter((p) => p.id !== id)
    this.persist()
  }

  async setQuickCheckinPlan(id: string) {
    await delay(80)
    this.db.plans.forEach((p) => (p.isQuickCheckin = p.id === id))
    this.persist()
  }

  /* ---------- subscriptions ---------- */
  async listSubscriptions() {
    await delay()
    return [...this.db.subscriptions]
  }

  async createSubscription(input: NewSubscriptionInput): Promise<Subscription> {
    await delay()
    const plan = this.db.plans.find((p) => p.id === input.planId)
    if (!plan) throw new Error('Plan not found')
    const start = parseISO(input.startDate)
    const sub: Subscription = {
      id: uid(),
      tenantId: this.db.tenant.id,
      memberId: input.memberId,
      planId: plan.id,
      startDate: input.startDate,
      endDate: input.endDate ?? formatISO(addDays(start, plan.durationDays)),
      status: 'active',
      sessionsTotal: plan.sessionCount,
      sessionsUsed: 0,
      pricePaid: input.pricePaid,
      discount: input.discount,
      paymentMethod: input.paymentMethod,
      code: generateSubscriptionCode(),
      pausedAt: null,
      createdAt: nowIso(),
    }
    this.db.subscriptions.unshift(sub)
    const member = this.db.members.find((m) => m.id === input.memberId)
    // Reactivate the member's account on a new/renewed subscription.
    if (member) member.active = true
    // Wallet purchases draw down the stored balance.
    if (input.paymentMethod === 'wallet' && member) {
      member.walletBalance = Math.max(0, member.walletBalance - input.pricePaid)
    }
    this.db.invoices.unshift({
      id: uid(),
      tenantId: this.db.tenant.id,
      branchId: member?.branchId ?? null,
      memberId: input.memberId,
      subscriptionId: sub.id,
      kind: 'subscription',
      items: [{ name: plan.name, qty: 1, unitPrice: input.pricePaid }],
      amount: input.pricePaid,
      discount: input.discount,
      paymentMethod: input.paymentMethod,
      note: null,
      createdAt: nowIso(),
    })
    this.log({
      type: 'subscription_created',
      memberId: input.memberId,
      subscriptionId: sub.id,
      amount: input.pricePaid,
      message: `Subscribed to ${plan.name}`,
    })
    this.persist()
    return sub
  }

  async pauseSubscription(id: string): Promise<Subscription> {
    await delay()
    const sub = this.db.subscriptions.find((s) => s.id === id)
    if (!sub) throw new Error('Subscription not found')
    sub.status = 'paused'
    sub.pausedAt = nowIso()
    this.log({
      type: 'subscription_paused',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      message: 'Subscription paused (frozen)',
    })
    this.persist()
    return sub
  }

  async resumeSubscription(id: string): Promise<Subscription> {
    await delay()
    const sub = this.db.subscriptions.find((s) => s.id === id)
    if (!sub) throw new Error('Subscription not found')
    // Compensation days: credit back the time spent paused.
    let comp = 0
    if (sub.pausedAt) {
      comp = Math.max(0, differenceInCalendarDays(new Date(), parseISO(sub.pausedAt)))
      sub.endDate = formatISO(addDays(parseISO(sub.endDate), comp))
    }
    sub.status = 'active'
    sub.pausedAt = null
    this.log({
      type: 'subscription_resumed',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      compensationDays: comp,
      message: `Resumed with +${comp} compensation day(s)`,
    })
    this.persist()
    return sub
  }

  async redeemCode(code: string): Promise<Subscription> {
    await delay()
    const sub = this.db.subscriptions.find(
      (s) => s.code.toUpperCase() === code.trim().toUpperCase(),
    )
    if (!sub) throw new Error('No subscription matches that code.')
    const plan = this.db.plans.find((p) => p.id === sub.planId)
    if (!plan) throw new Error('Linked plan no longer exists.')
    const base = subscriptionStatus(sub) === 'expired' ? new Date() : parseISO(sub.endDate)
    sub.endDate = formatISO(addDays(base, plan.durationDays))
    sub.status = 'active'
    sub.pausedAt = null
    sub.code = generateSubscriptionCode() // single-use: rotate the code
    this.log({
      type: 'code_redeemed',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      compensationDays: plan.durationDays,
      message: `Code redeemed — extended ${plan.name} by ${plan.durationDays} days`,
    })
    this.persist()
    return sub
  }

  /* ---------- access control ---------- */
  async listCheckIns() {
    await delay()
    return [...this.db.checkIns]
  }

  async checkIn({
    rfid,
    memberId,
    gate,
  }: {
    rfid?: string
    memberId?: string
    gate: string
  }): Promise<CheckInResult> {
    await delay(120)
    const member = memberId
      ? this.db.members.find((m) => m.id === memberId)
      : this.db.members.find((m) => m.rfidCard && m.rfidCard.toLowerCase() === rfid?.toLowerCase())

    const base = {
      id: uid(),
      tenantId: this.db.tenant.id,
      timestamp: nowIso(),
      gate,
    }

    if (!member) {
      const checkIn = {
        ...base,
        branchId: this.db.branches[0].id,
        memberId: null,
        subscriptionId: null,
        status: 'denied' as const,
        reason: rfid ? `Unknown card: ${rfid}` : 'Unknown member',
      }
      this.db.checkIns.unshift(checkIn)
      this.persist()
      return { status: 'denied', reason: checkIn.reason, checkIn }
    }

    if (member.archived || !member.active) {
      const checkIn = {
        ...base,
        branchId: member.branchId,
        memberId: member.id,
        subscriptionId: null,
        status: 'denied' as const,
        reason: member.archived ? 'Member archived' : 'Account deactivated',
      }
      this.db.checkIns.unshift(checkIn)
      this.persist()
      return { status: 'denied', reason: checkIn.reason, member, checkIn }
    }

    const sub = this.db.subscriptions.find(
      (s) => s.memberId === member.id && subscriptionStatus(s) === 'active',
    )

    if (!sub) {
      const checkIn = {
        ...base,
        branchId: member.branchId,
        memberId: member.id,
        subscriptionId: null,
        status: 'denied' as const,
        reason: 'No active subscription',
      }
      this.db.checkIns.unshift(checkIn)
      this.persist()
      return { status: 'denied', reason: checkIn.reason, member, checkIn }
    }

    if (sub.sessionsTotal != null && sub.sessionsUsed >= sub.sessionsTotal) {
      const checkIn = {
        ...base,
        branchId: member.branchId,
        memberId: member.id,
        subscriptionId: sub.id,
        status: 'denied' as const,
        reason: 'Session quota exhausted',
      }
      this.db.checkIns.unshift(checkIn)
      this.persist()
      return { status: 'denied', reason: checkIn.reason, member, checkIn }
    }

    if (sub.sessionsTotal != null) sub.sessionsUsed += 1
    const checkIn = {
      ...base,
      branchId: member.branchId,
      memberId: member.id,
      subscriptionId: sub.id,
      status: 'granted' as const,
    }
    this.db.checkIns.unshift(checkIn)
    this.persist()
    return { status: 'granted', member, checkIn }
  }

  /* ---------- expenses ---------- */
  async listExpenses() {
    await delay(80)
    return [...this.db.expenses]
  }

  async createExpense(input: NewExpenseInput): Promise<Expense> {
    await delay()
    const e: Expense = {
      ...input,
      id: uid(),
      tenantId: this.db.tenant.id,
      createdAt: nowIso(),
    }
    this.db.expenses.unshift(e)
    this.persist()
    return e
  }

  async deleteExpense(id: string) {
    await delay()
    this.db.expenses = this.db.expenses.filter((e) => e.id !== id)
    this.persist()
  }

  /* ---------- invoices / billing ---------- */
  async listInvoices() {
    await delay(80)
    return [...this.db.invoices]
  }

  async createInvoice(input: NewInvoiceInput): Promise<Invoice> {
    await delay()
    const inv: Invoice = {
      id: uid(),
      tenantId: this.db.tenant.id,
      branchId: input.branchId ?? null,
      memberId: input.memberId ?? null,
      subscriptionId: null,
      kind: input.kind,
      items: input.items ?? [],
      amount: input.amount,
      discount: input.discount ?? 0,
      paymentMethod: input.paymentMethod,
      note: input.note ?? null,
      createdAt: nowIso(),
    }
    this.db.invoices.unshift(inv)
    this.persist()
    return inv
  }

  async topUpWallet(memberId: string, amount: number, method: Invoice['paymentMethod']) {
    await delay()
    const m = this.db.members.find((x) => x.id === memberId)
    if (!m) throw new Error('Member not found')
    m.walletBalance += amount
    const inv: Invoice = {
      id: uid(),
      tenantId: this.db.tenant.id,
      branchId: m.branchId,
      memberId: m.id,
      subscriptionId: null,
      kind: 'topup',
      items: [],
      amount,
      discount: 0,
      paymentMethod: method,
      note: 'Card recharge',
      createdAt: nowIso(),
    }
    this.db.invoices.unshift(inv)
    this.persist()
    return inv
  }

  async chargeCard(memberId: string, amount: number, note?: string) {
    await delay()
    const m = this.db.members.find((x) => x.id === memberId)
    if (!m) throw new Error('Member not found')
    if (m.walletBalance < amount) throw new Error('Insufficient card balance.')
    m.walletBalance -= amount
    const inv: Invoice = {
      id: uid(),
      tenantId: this.db.tenant.id,
      branchId: m.branchId,
      memberId: m.id,
      subscriptionId: null,
      kind: 'card_payment',
      items: [],
      amount,
      discount: 0,
      paymentMethod: 'wallet',
      note: note ?? 'Paid from card balance',
      createdAt: nowIso(),
    }
    this.db.invoices.unshift(inv)
    this.persist()
    return inv
  }

  /* ---------- employees & attendance ---------- */
  async listEmployees() {
    await delay(80)
    return [...this.db.employees]
  }

  async createEmployee(input: NewEmployeeInput): Promise<Employee> {
    await delay()
    const e: Employee = {
      ...input,
      id: uid(),
      tenantId: this.db.tenant.id,
      createdAt: nowIso(),
    }
    this.db.employees.unshift(e)
    this.persist()
    return e
  }

  async updateEmployee(id: string, patch: Partial<NewEmployeeInput>): Promise<Employee> {
    await delay()
    const e = this.db.employees.find((x) => x.id === id)
    if (!e) throw new Error('Employee not found')
    Object.assign(e, patch)
    this.persist()
    return e
  }

  async deleteEmployee(id: string) {
    await delay()
    this.db.employees = this.db.employees.filter((e) => e.id !== id)
    this.db.attendance = this.db.attendance.filter((a) => a.employeeId !== id)
    this.persist()
  }

  async listAttendance() {
    await delay(80)
    return [...this.db.attendance]
  }

  async recordAttendance(input: NewAttendanceInput): Promise<AttendanceRecord> {
    await delay()
    // One record per employee per day — upsert.
    const existing = this.db.attendance.find(
      (a) => a.employeeId === input.employeeId && a.date === input.date,
    )
    if (existing) {
      Object.assign(existing, input)
      this.persist()
      return existing
    }
    const rec: AttendanceRecord = { ...input, id: uid(), tenantId: this.db.tenant.id }
    this.db.attendance.unshift(rec)
    this.persist()
    return rec
  }

  /* ---------- activity ---------- */
  async listActivity() {
    await delay(80)
    return [...this.db.activity]
  }

  /* ---------- settings ---------- */
  async getSettings(): Promise<GymSettings> {
    await delay(60)
    return { ...this.db.settings }
  }

  async updateSettings(patch: Partial<GymSettings>): Promise<GymSettings> {
    await delay()
    this.db.settings = { ...this.db.settings, ...patch, tenantId: this.db.tenant.id }
    if (patch.gymName) this.db.tenant.name = patch.gymName
    this.persist()
    return { ...this.db.settings }
  }
}
