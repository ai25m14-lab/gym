import { addDays, differenceInCalendarDays, formatISO, parseISO } from 'date-fns'
import type {
  ActivityLog,
  ActivityType,
  AttendanceRecord,
  Branch,
  CheckIn,
  Employee,
  Expense,
  GymSettings,
  Invoice,
  Member,
  Plan,
  StaffUser,
  Subscription,
  Tenant,
} from '@/domain/types'
import { generateSubscriptionCode, subscriptionStatus } from '@/domain/helpers'
import { getSupabase } from '@/lib/supabase'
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

const DEFAULT_SETTINGS: Omit<GymSettings, 'tenantId'> = {
  gymName: 'My Gym',
  currency: 'USD',
  timezone: 'Asia/Baghdad',
  expiryWarningDays: 5,
  churnThresholdDays: 10,
  gates: ['Main Turnstile', 'Side Gate'],
  notificationsEnabled: false,
}

/* ---------- row <-> domain mappers ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
const toBranch = (r: any): Branch => ({
  id: r.id,
  tenantId: r.tenant_id,
  name: r.name,
  address: r.address ?? undefined,
  phone: r.phone ?? undefined,
})

const toStaff = (r: any): StaffUser => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  fullName: r.full_name,
  email: r.email,
  role: r.role,
  avatarUrl: r.avatar_url,
  active: r.active,
})

const toTenant = (r: any): Tenant => ({ id: r.id, name: r.name, slug: r.slug })

const toPlan = (r: any): Plan => ({
  id: r.id,
  tenantId: r.tenant_id,
  name: r.name,
  description: r.description ?? '',
  price: Number(r.price),
  durationType: r.duration_type,
  durationDays: r.duration_days,
  sessionCount: r.session_count,
  isQuickCheckin: r.is_quick_checkin,
  active: r.active,
  color: r.color,
})

const toMember = (r: any): Member => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  fullName: r.full_name,
  phone: r.phone,
  phone2: r.phone2,
  photoUrl: r.photo_url,
  rfidCard: r.rfid_card,
  dob: r.dob,
  age: r.age,
  weight: r.weight != null ? Number(r.weight) : null,
  gender: r.gender,
  medicalNotes: r.medical_notes,
  generalNotes: r.general_notes,
  walletBalance: Number(r.wallet_balance ?? 0),
  active: r.active ?? true,
  archived: r.archived ?? false,
  createdAt: r.created_at,
})

const toExpense = (r: any): Expense => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  category: r.category,
  amount: Number(r.amount),
  note: r.note ?? '',
  date: r.date,
  createdAt: r.created_at,
})

const toInvoice = (r: any): Invoice => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  memberId: r.member_id,
  subscriptionId: r.subscription_id,
  kind: r.kind,
  items: r.items ?? [],
  amount: Number(r.amount),
  discount: Number(r.discount ?? 0),
  paymentMethod: r.payment_method,
  note: r.note,
  createdAt: r.created_at,
})

const toEmployee = (r: any): Employee => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  fullName: r.full_name,
  role: r.role,
  phone: r.phone,
  email: r.email,
  salary: Number(r.salary ?? 0),
  active: r.active ?? true,
  hireDate: r.hire_date,
  createdAt: r.created_at,
})

const toAttendance = (r: any): AttendanceRecord => ({
  id: r.id,
  tenantId: r.tenant_id,
  employeeId: r.employee_id,
  date: r.date,
  status: r.status,
  checkIn: r.check_in,
  checkOut: r.check_out,
  note: r.note,
})

const toActivity = (r: any): ActivityLog => ({
  id: r.id,
  tenantId: r.tenant_id,
  type: r.type,
  memberId: r.member_id,
  subscriptionId: r.subscription_id,
  message: r.message,
  compensationDays: r.compensation_days,
  amount: r.amount != null ? Number(r.amount) : null,
  actor: r.actor,
  createdAt: r.created_at,
})

const toSettings = (r: any): GymSettings => ({
  tenantId: r.tenant_id,
  gymName: r.gym_name,
  legalName: r.legal_name ?? undefined,
  logoUrl: r.logo_url,
  currency: r.currency,
  phone: r.phone ?? undefined,
  email: r.email ?? undefined,
  address: r.address ?? undefined,
  timezone: r.timezone,
  expiryWarningDays: r.expiry_warning_days,
  churnThresholdDays: r.churn_threshold_days,
  gates: r.gates ?? [],
  notificationsEnabled: r.notifications_enabled ?? false,
})

const toSub = (r: any): Subscription => ({
  id: r.id,
  tenantId: r.tenant_id,
  memberId: r.member_id,
  planId: r.plan_id,
  startDate: r.start_date,
  endDate: r.end_date,
  status: r.status,
  sessionsTotal: r.sessions_total,
  sessionsUsed: r.sessions_used,
  pricePaid: Number(r.price_paid),
  discount: Number(r.discount),
  paymentMethod: r.payment_method,
  code: r.code,
  pausedAt: r.paused_at,
  createdAt: r.created_at,
})

const toCheckIn = (r: any): CheckIn => ({
  id: r.id,
  tenantId: r.tenant_id,
  branchId: r.branch_id,
  memberId: r.member_id,
  subscriptionId: r.subscription_id,
  timestamp: r.timestamp,
  gate: r.gate,
  status: r.status,
  reason: r.reason,
})
/* eslint-enable @typescript-eslint/no-explicit-any */

const memberPayload = (input: Partial<NewMemberInput>) => ({
  branch_id: input.branchId,
  full_name: input.fullName,
  phone: input.phone,
  phone2: input.phone2,
  photo_url: input.photoUrl,
  rfid_card: input.rfidCard,
  dob: input.dob,
  age: input.age,
  weight: input.weight,
  gender: input.gender,
  medical_notes: input.medicalNotes,
  general_notes: input.generalNotes,
  wallet_balance: input.walletBalance,
  active: input.active,
  archived: input.archived,
})

const planPayload = (input: Partial<NewPlanInput>) => ({
  name: input.name,
  description: input.description,
  price: input.price,
  duration_type: input.durationType,
  duration_days: input.durationDays,
  session_count: input.sessionCount,
  is_quick_checkin: input.isQuickCheckin,
  active: input.active,
  color: input.color,
})

export class SupabaseApi implements GymApi {
  private tenantId: string | null = null
  private actorName: string | null = null

  private get sb() {
    return getSupabase()
  }

  private async requireTenantId(): Promise<string> {
    if (this.tenantId) return this.tenantId
    const session = await this.getSession()
    if (!session) throw new Error('Not authenticated')
    this.tenantId = session.tenant.id
    return this.tenantId
  }

  private async logActivity(entry: {
    type: ActivityType
    memberId?: string | null
    subscriptionId?: string | null
    message: string
    compensationDays?: number | null
    amount?: number | null
  }) {
    const tenant_id = await this.requireTenantId()
    await this.sb.from('activity_logs').insert({
      tenant_id,
      type: entry.type,
      member_id: entry.memberId ?? null,
      subscription_id: entry.subscriptionId ?? null,
      message: entry.message,
      compensation_days: entry.compensationDays ?? null,
      amount: entry.amount ?? null,
      actor: this.actorName,
    })
  }

  /* ---------- auth ---------- */
  async signIn(email: string, password: string): Promise<Session> {
    const { error } = await this.sb.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    const session = await this.getSession()
    if (!session) throw new Error('Sign-in succeeded but profile could not be loaded.')
    return session
  }

  async signOut() {
    this.tenantId = null
    await this.sb.auth.signOut()
  }

  async getSession(): Promise<Session | null> {
    const { data } = await this.sb.auth.getUser()
    if (!data.user) return null
    const { data: staffRow, error } = await this.sb
      .from('staff_users')
      .select('*, tenants(*)')
      .eq('id', data.user.id)
      .single()
    if (error || !staffRow) return null
    this.tenantId = staffRow.tenant_id
    this.actorName = staffRow.full_name
    return { user: toStaff(staffRow), tenant: toTenant(staffRow.tenants) }
  }

  /* ---------- org ---------- */
  async listBranches() {
    const { data, error } = await this.sb.from('branches').select('*').order('name')
    if (error) throw new Error(error.message)
    return (data ?? []).map(toBranch)
  }

  async listStaff() {
    const { data, error } = await this.sb.from('staff_users').select('*').order('full_name')
    if (error) throw new Error(error.message)
    return (data ?? []).map(toStaff)
  }

  /* ---------- members ---------- */
  async listMembers() {
    const { data, error } = await this.sb
      .from('members')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map(toMember)
  }

  async getMember(id: string) {
    const { data, error } = await this.sb.from('members').select('*').eq('id', id).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? toMember(data) : null
  }

  async createMember(input: NewMemberInput): Promise<Member> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('members')
      .insert({ ...memberPayload(input), tenant_id })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toMember(data)
  }

  async updateMember(id: string, patch: Partial<NewMemberInput>): Promise<Member> {
    const { data, error } = await this.sb
      .from('members')
      .update(memberPayload(patch))
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toMember(data)
  }

  async deleteMember(id: string) {
    const { error } = await this.sb.from('members').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }

  async setMemberActive(id: string, active: boolean): Promise<Member> {
    const { data, error } = await this.sb
      .from('members')
      .update({ active })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const m = toMember(data)
    await this.logActivity({
      type: active ? 'member_activated' : 'member_deactivated',
      memberId: m.id,
      message: active ? `Reactivated ${m.fullName}'s account` : `Deactivated ${m.fullName}'s account`,
    })
    return m
  }

  async setMemberArchived(id: string, archived: boolean): Promise<Member> {
    const { data, error } = await this.sb
      .from('members')
      .update({ archived })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const m = toMember(data)
    await this.logActivity({
      type: archived ? 'member_archived' : 'member_restored',
      memberId: m.id,
      message: archived ? `Archived ${m.fullName}` : `Restored ${m.fullName} from archive`,
    })
    return m
  }

  async resetMemberBalance(id: string): Promise<Member> {
    const current = await this.getMember(id)
    const { data, error } = await this.sb
      .from('members')
      .update({ wallet_balance: 0 })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const m = toMember(data)
    await this.logActivity({
      type: 'balance_reset',
      memberId: m.id,
      amount: current?.walletBalance ?? 0,
      message: `Cleared wallet balance (was ${current?.walletBalance ?? 0})`,
    })
    return m
  }

  /* ---------- plans ---------- */
  async listPlans() {
    const { data, error } = await this.sb.from('plans').select('*').order('price')
    if (error) throw new Error(error.message)
    return (data ?? []).map(toPlan)
  }

  async createPlan(input: NewPlanInput): Promise<Plan> {
    const tenant_id = await this.requireTenantId()
    if (input.isQuickCheckin) await this.clearQuickCheckin()
    const { data, error } = await this.sb
      .from('plans')
      .insert({ ...planPayload(input), tenant_id })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toPlan(data)
  }

  async updatePlan(id: string, patch: Partial<NewPlanInput>): Promise<Plan> {
    if (patch.isQuickCheckin) await this.clearQuickCheckin()
    const { data, error } = await this.sb
      .from('plans')
      .update(planPayload(patch))
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toPlan(data)
  }

  async deletePlan(id: string) {
    const { error } = await this.sb.from('plans').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }

  private async clearQuickCheckin() {
    const tenant_id = await this.requireTenantId()
    await this.sb
      .from('plans')
      .update({ is_quick_checkin: false })
      .eq('tenant_id', tenant_id)
      .eq('is_quick_checkin', true)
  }

  async setQuickCheckinPlan(id: string) {
    await this.clearQuickCheckin()
    const { error } = await this.sb.from('plans').update({ is_quick_checkin: true }).eq('id', id)
    if (error) throw new Error(error.message)
  }

  /* ---------- subscriptions ---------- */
  async listSubscriptions() {
    const { data, error } = await this.sb
      .from('subscriptions')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map(toSub)
  }

  async createSubscription(input: NewSubscriptionInput): Promise<Subscription> {
    const tenant_id = await this.requireTenantId()
    const { data: planRow, error: planErr } = await this.sb
      .from('plans')
      .select('*')
      .eq('id', input.planId)
      .single()
    if (planErr || !planRow) throw new Error('Plan not found')
    const plan = toPlan(planRow)
    const endDate = input.endDate ?? formatISO(addDays(parseISO(input.startDate), plan.durationDays))
    const { data, error } = await this.sb
      .from('subscriptions')
      .insert({
        tenant_id,
        member_id: input.memberId,
        plan_id: plan.id,
        start_date: input.startDate,
        end_date: endDate,
        status: 'active',
        sessions_total: plan.sessionCount,
        sessions_used: 0,
        price_paid: input.pricePaid,
        discount: input.discount,
        payment_method: input.paymentMethod,
        code: generateSubscriptionCode(),
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const sub = toSub(data)

    // Reactivate member + draw down wallet on a wallet purchase.
    const member = await this.getMember(input.memberId)
    const memberUpdate: Record<string, unknown> = { active: true }
    if (input.paymentMethod === 'wallet' && member) {
      memberUpdate.wallet_balance = Math.max(0, member.walletBalance - input.pricePaid)
    }
    await this.sb.from('members').update(memberUpdate).eq('id', input.memberId)

    await this.sb.from('invoices').insert({
      tenant_id,
      branch_id: member?.branchId ?? null,
      member_id: input.memberId,
      subscription_id: sub.id,
      kind: 'subscription',
      items: [{ name: plan.name, qty: 1, unitPrice: input.pricePaid }],
      amount: input.pricePaid,
      discount: input.discount,
      payment_method: input.paymentMethod,
    })
    await this.logActivity({
      type: 'subscription_created',
      memberId: input.memberId,
      subscriptionId: sub.id,
      amount: input.pricePaid,
      message: `Subscribed to ${plan.name}`,
    })
    return sub
  }

  private async getSub(id: string): Promise<Subscription> {
    const { data, error } = await this.sb.from('subscriptions').select('*').eq('id', id).single()
    if (error || !data) throw new Error('Subscription not found')
    return toSub(data)
  }

  async pauseSubscription(id: string): Promise<Subscription> {
    const { data, error } = await this.sb
      .from('subscriptions')
      .update({ status: 'paused', paused_at: formatISO(new Date()) })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    const sub = toSub(data)
    await this.logActivity({
      type: 'subscription_paused',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      message: 'Subscription paused (frozen)',
    })
    return sub
  }

  async resumeSubscription(id: string): Promise<Subscription> {
    const sub = await this.getSub(id)
    let endDate = sub.endDate
    let comp = 0
    if (sub.pausedAt) {
      comp = Math.max(0, differenceInCalendarDays(new Date(), parseISO(sub.pausedAt)))
      endDate = formatISO(addDays(parseISO(sub.endDate), comp))
    }
    const { data, error } = await this.sb
      .from('subscriptions')
      .update({ status: 'active', paused_at: null, end_date: endDate })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    await this.logActivity({
      type: 'subscription_resumed',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      compensationDays: comp,
      message: `Resumed with +${comp} compensation day(s)`,
    })
    return toSub(data)
  }

  async redeemCode(code: string): Promise<Subscription> {
    const { data: row, error } = await this.sb
      .from('subscriptions')
      .select('*')
      .ilike('code', code.trim())
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (!row) throw new Error('No subscription matches that code.')
    const sub = toSub(row)
    const { data: planRow } = await this.sb.from('plans').select('*').eq('id', sub.planId).single()
    if (!planRow) throw new Error('Linked plan no longer exists.')
    const plan = toPlan(planRow)
    const base = subscriptionStatus(sub) === 'expired' ? new Date() : parseISO(sub.endDate)
    const { data, error: upErr } = await this.sb
      .from('subscriptions')
      .update({
        end_date: formatISO(addDays(base, plan.durationDays)),
        status: 'active',
        paused_at: null,
        code: generateSubscriptionCode(),
      })
      .eq('id', sub.id)
      .select('*')
      .single()
    if (upErr) throw new Error(upErr.message)
    await this.logActivity({
      type: 'code_redeemed',
      memberId: sub.memberId,
      subscriptionId: sub.id,
      compensationDays: plan.durationDays,
      message: `Code redeemed — extended ${plan.name} by ${plan.durationDays} days`,
    })
    return toSub(data)
  }

  /* ---------- access control ---------- */
  async listCheckIns() {
    const { data, error } = await this.sb
      .from('check_ins')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(200)
    if (error) throw new Error(error.message)
    return (data ?? []).map(toCheckIn)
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
    const tenant_id = await this.requireTenantId()
    let member: Member | null = null
    if (memberId) {
      member = await this.getMember(memberId)
    } else if (rfid) {
      const { data } = await this.sb.from('members').select('*').ilike('rfid_card', rfid).maybeSingle()
      member = data ? toMember(data) : null
    }

    const insertLog = async (log: {
      branch_id: string
      member_id: string | null
      subscription_id: string | null
      status: 'granted' | 'denied'
      reason?: string
    }): Promise<CheckIn> => {
      const { data, error } = await this.sb
        .from('check_ins')
        .insert({ tenant_id, timestamp: formatISO(new Date()), gate, ...log })
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return toCheckIn(data)
    }

    if (!member) {
      const branches = await this.listBranches()
      const checkIn = await insertLog({
        branch_id: branches[0]?.id,
        member_id: null,
        subscription_id: null,
        status: 'denied',
        reason: rfid ? `Unknown card: ${rfid}` : 'Unknown member',
      })
      return { status: 'denied', reason: checkIn.reason ?? undefined, checkIn }
    }

    if (member.archived || !member.active) {
      const checkIn = await insertLog({
        branch_id: member.branchId,
        member_id: member.id,
        subscription_id: null,
        status: 'denied',
        reason: member.archived ? 'Member archived' : 'Account deactivated',
      })
      return { status: 'denied', reason: checkIn.reason ?? undefined, member, checkIn }
    }

    const { data: subs } = await this.sb
      .from('subscriptions')
      .select('*')
      .eq('member_id', member.id)
    const active = (subs ?? []).map(toSub).find((s) => subscriptionStatus(s) === 'active')

    if (!active) {
      const checkIn = await insertLog({
        branch_id: member.branchId,
        member_id: member.id,
        subscription_id: null,
        status: 'denied',
        reason: 'No active subscription',
      })
      return { status: 'denied', reason: checkIn.reason ?? undefined, member, checkIn }
    }

    if (active.sessionsTotal != null && active.sessionsUsed >= active.sessionsTotal) {
      const checkIn = await insertLog({
        branch_id: member.branchId,
        member_id: member.id,
        subscription_id: active.id,
        status: 'denied',
        reason: 'Session quota exhausted',
      })
      return { status: 'denied', reason: checkIn.reason ?? undefined, member, checkIn }
    }

    if (active.sessionsTotal != null) {
      await this.sb
        .from('subscriptions')
        .update({ sessions_used: active.sessionsUsed + 1 })
        .eq('id', active.id)
    }
    const checkIn = await insertLog({
      branch_id: member.branchId,
      member_id: member.id,
      subscription_id: active.id,
      status: 'granted',
    })
    return { status: 'granted', member, checkIn }
  }

  /* ---------- expenses ---------- */
  async listExpenses() {
    const { data, error } = await this.sb
      .from('expenses')
      .select('*')
      .order('date', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map(toExpense)
  }

  async createExpense(input: NewExpenseInput): Promise<Expense> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('expenses')
      .insert({
        tenant_id,
        branch_id: input.branchId,
        category: input.category,
        amount: input.amount,
        note: input.note,
        date: input.date,
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toExpense(data)
  }

  async deleteExpense(id: string) {
    const { error } = await this.sb.from('expenses').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }

  /* ---------- invoices / billing ---------- */
  async listInvoices() {
    const { data, error } = await this.sb
      .from('invoices')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw new Error(error.message)
    return (data ?? []).map(toInvoice)
  }

  async createInvoice(input: NewInvoiceInput): Promise<Invoice> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('invoices')
      .insert({
        tenant_id,
        branch_id: input.branchId ?? null,
        member_id: input.memberId ?? null,
        kind: input.kind,
        items: input.items ?? [],
        amount: input.amount,
        discount: input.discount ?? 0,
        payment_method: input.paymentMethod,
        note: input.note ?? null,
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toInvoice(data)
  }

  async topUpWallet(memberId: string, amount: number, method: Invoice['paymentMethod']) {
    const member = await this.getMember(memberId)
    if (!member) throw new Error('Member not found')
    await this.sb
      .from('members')
      .update({ wallet_balance: member.walletBalance + amount })
      .eq('id', memberId)
    return this.createInvoice({
      branchId: member.branchId,
      memberId,
      kind: 'topup',
      amount,
      paymentMethod: method,
      note: 'Card recharge',
    })
  }

  async chargeCard(memberId: string, amount: number, note?: string) {
    const member = await this.getMember(memberId)
    if (!member) throw new Error('Member not found')
    if (member.walletBalance < amount) throw new Error('Insufficient card balance.')
    await this.sb
      .from('members')
      .update({ wallet_balance: member.walletBalance - amount })
      .eq('id', memberId)
    return this.createInvoice({
      branchId: member.branchId,
      memberId,
      kind: 'card_payment',
      amount,
      paymentMethod: 'wallet',
      note: note ?? 'Paid from card balance',
    })
  }

  /* ---------- employees & attendance ---------- */
  async listEmployees() {
    const { data, error } = await this.sb.from('employees').select('*').order('full_name')
    if (error) throw new Error(error.message)
    return (data ?? []).map(toEmployee)
  }

  async createEmployee(input: NewEmployeeInput): Promise<Employee> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('employees')
      .insert({
        tenant_id,
        branch_id: input.branchId,
        full_name: input.fullName,
        role: input.role,
        phone: input.phone,
        email: input.email,
        salary: input.salary,
        active: input.active,
        hire_date: input.hireDate,
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toEmployee(data)
  }

  async updateEmployee(id: string, patch: Partial<NewEmployeeInput>): Promise<Employee> {
    const { data, error } = await this.sb
      .from('employees')
      .update({
        branch_id: patch.branchId,
        full_name: patch.fullName,
        role: patch.role,
        phone: patch.phone,
        email: patch.email,
        salary: patch.salary,
        active: patch.active,
        hire_date: patch.hireDate,
      })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toEmployee(data)
  }

  async deleteEmployee(id: string) {
    const { error } = await this.sb.from('employees').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }

  async listAttendance() {
    const { data, error } = await this.sb
      .from('attendance')
      .select('*')
      .order('date', { ascending: false })
      .limit(500)
    if (error) throw new Error(error.message)
    return (data ?? []).map(toAttendance)
  }

  async recordAttendance(input: NewAttendanceInput): Promise<AttendanceRecord> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('attendance')
      .upsert(
        {
          tenant_id,
          employee_id: input.employeeId,
          date: input.date,
          status: input.status,
          check_in: input.checkIn,
          check_out: input.checkOut,
          note: input.note,
        },
        { onConflict: 'employee_id,date' },
      )
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toAttendance(data)
  }

  /* ---------- activity ---------- */
  async listActivity() {
    const { data, error } = await this.sb
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw new Error(error.message)
    return (data ?? []).map(toActivity)
  }

  /* ---------- settings ---------- */
  async getSettings(): Promise<GymSettings> {
    const tenant_id = await this.requireTenantId()
    const { data, error } = await this.sb
      .from('gym_settings')
      .select('*')
      .eq('tenant_id', tenant_id)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (data) return toSettings(data)
    // Fall back to defaults if no row exists yet.
    return { ...DEFAULT_SETTINGS, tenantId: tenant_id }
  }

  async updateSettings(patch: Partial<GymSettings>): Promise<GymSettings> {
    const tenant_id = await this.requireTenantId()
    const current = await this.getSettings()
    const merged = { ...current, ...patch, tenantId: tenant_id }
    const { data, error } = await this.sb
      .from('gym_settings')
      .upsert(
        {
          tenant_id,
          gym_name: merged.gymName,
          legal_name: merged.legalName,
          logo_url: merged.logoUrl,
          currency: merged.currency,
          phone: merged.phone,
          email: merged.email,
          address: merged.address,
          timezone: merged.timezone,
          expiry_warning_days: merged.expiryWarningDays,
          churn_threshold_days: merged.churnThresholdDays,
          gates: merged.gates,
          notifications_enabled: merged.notificationsEnabled,
        },
        { onConflict: 'tenant_id' },
      )
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return toSettings(data)
  }

  /* ---------- realtime ---------- */
  onChange(listener: () => void) {
    const tables = [
      'members',
      'subscriptions',
      'check_ins',
      'plans',
      'expenses',
      'invoices',
      'employees',
      'attendance',
      'activity_logs',
    ]
    let channel = this.sb.channel('pulse-db-changes')
    for (const table of tables) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, listener)
    }
    channel.subscribe()
    return () => {
      this.sb.removeChannel(channel)
    }
  }
}
