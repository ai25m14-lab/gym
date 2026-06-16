import { addDays, formatISO, subDays, subYears } from 'date-fns'
import type {
  ActivityLog,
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
import { DURATION_DAYS, generateSubscriptionCode } from '@/domain/helpers'

export interface SeedData {
  tenant: Tenant
  branches: Branch[]
  staff: StaffUser[]
  plans: Plan[]
  members: Member[]
  subscriptions: Subscription[]
  checkIns: CheckIn[]
  expenses: Expense[]
  invoices: Invoice[]
  employees: Employee[]
  attendance: AttendanceRecord[]
  activity: ActivityLog[]
  settings: GymSettings
}

const uid = () => crypto.randomUUID()
const iso = (d: Date) => formatISO(d)
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min

const FIRST = [
  'Omar', 'Lina', 'Yusuf', 'Maya', 'Karim', 'Sara', 'Ali', 'Noor', 'Hassan', 'Dina',
  'Tariq', 'Layla', 'Sami', 'Rana', 'Ziad', 'Hala', 'Fadi', 'Nada', 'Bilal', 'Aya',
  'Adam', 'Reem', 'Khalid', 'Maryam', 'Jad', 'Salma', 'Nabil', 'Yara', 'Marwan', 'Lara',
]
const LAST = [
  'Haddad', 'Khalil', 'Saleh', 'Mansour', 'Aziz', 'Darwish', 'Najjar', 'Sayed',
  'Karam', 'Hamdan', 'Rashed', 'Younes', 'Qasim', 'Barakat', 'Halabi', 'Zahra',
]
const POS_PRODUCTS: { name: string; price: number }[] = [
  { name: 'Whey Protein 1kg', price: 35 },
  { name: 'Protein Shake', price: 4 },
  { name: 'Energy Drink', price: 3 },
  { name: 'Water 0.5L', price: 1 },
  { name: 'Pre-Workout Scoop', price: 5 },
  { name: 'Gym T-Shirt', price: 15 },
  { name: 'Shaker Bottle', price: 8 },
  { name: 'Creatine 300g', price: 22 },
]

/**
 * Demo credentials (all use password `demo1234`):
 *   owner@ironpulse.gym      -> Super Admin
 *   admin@ironpulse.gym      -> Admin
 *   reception@ironpulse.gym  -> Receptionist
 *   trainer@ironpulse.gym    -> Trainer
 */
export const DEMO_PASSWORD = 'demo1234'

export function buildSeed(now = new Date()): SeedData {
  const tenant: Tenant = { id: uid(), name: 'Iron Pulse Fitness', slug: 'iron-pulse' }

  const branches: Branch[] = [
    { id: uid(), tenantId: tenant.id, name: 'Downtown Flagship', address: '14 Rasheed St', phone: '+964 770 111 2233' },
    { id: uid(), tenantId: tenant.id, name: 'Marina Club', address: '8 Corniche Rd', phone: '+964 771 444 5566' },
  ]

  const staff: StaffUser[] = [
    { id: uid(), tenantId: tenant.id, branchId: null, fullName: 'Mustafa Owner', email: 'owner@ironpulse.gym', role: 'super_admin', active: true },
    { id: uid(), tenantId: tenant.id, branchId: branches[0].id, fullName: 'Dana Admin', email: 'admin@ironpulse.gym', role: 'admin', active: true },
    { id: uid(), tenantId: tenant.id, branchId: branches[0].id, fullName: 'Rami Reception', email: 'reception@ironpulse.gym', role: 'receptionist', active: true },
    { id: uid(), tenantId: tenant.id, branchId: branches[1].id, fullName: 'Coach Leila', email: 'trainer@ironpulse.gym', role: 'trainer', active: true },
  ]

  const plan = (
    name: string,
    price: number,
    durationType: Plan['durationType'],
    durationDays: number,
    sessionCount: number | null,
    color: string,
    isQuickCheckin = false,
  ): Plan => ({
    id: uid(),
    tenantId: tenant.id,
    name,
    description: '',
    price,
    durationType,
    durationDays,
    sessionCount,
    isQuickCheckin,
    active: true,
    color,
  })

  const plans: Plan[] = [
    plan('Day Pass', 8, 'day', DURATION_DAYS.day, 1, '#38bdf8', true),
    plan('Weekly', 25, 'week', DURATION_DAYS.week, null, '#34d399'),
    plan('15-Day Flex', 40, 'fortnight', DURATION_DAYS.fortnight, null, '#a855f7'),
    plan('Monthly Pro', 65, 'month', DURATION_DAYS.month, null, '#6366f1'),
    plan('Quarterly Elite', 170, 'custom', 90, null, '#f59e0b'),
    plan('PT · 12 Sessions', 220, 'custom', 60, 12, '#f43f5e'),
  ]

  const members: Member[] = []
  const subscriptions: Subscription[] = []
  const checkIns: CheckIn[] = []
  const invoices: Invoice[] = []
  const activity: ActivityLog[] = []

  const MEMBER_COUNT = 42
  for (let i = 0; i < MEMBER_COUNT; i++) {
    const branch = pick(branches)
    const fullName = `${pick(FIRST)} ${pick(LAST)}`
    const createdAt = subDays(now, randInt(1, 240))
    // ~5% archived, ~5% deactivated for the archive/disabled views.
    const archived = Math.random() < 0.05
    const active = !archived && Math.random() > 0.05
    const member: Member = {
      id: uid(),
      tenantId: tenant.id,
      branchId: branch.id,
      fullName,
      phone: `+964 7${randInt(70, 79)} ${randInt(100, 999)} ${randInt(1000, 9999)}`,
      phone2: Math.random() > 0.7 ? `+964 7${randInt(70, 79)} ${randInt(100, 999)} ${randInt(1000, 9999)}` : null,
      photoUrl: null,
      rfidCard: `RF${String(100000 + i)}`,
      dob: iso(subYears(subDays(now, randInt(0, 360)), randInt(18, 52))),
      age: randInt(18, 52),
      weight: randInt(55, 105),
      gender: pick(['male', 'female', 'other'] as const),
      medicalNotes: Math.random() > 0.85 ? 'Mild knee strain — avoid heavy squats.' : null,
      generalNotes: null,
      walletBalance: Math.random() > 0.6 ? randInt(0, 60) : 0,
      active,
      archived,
      createdAt: iso(createdAt),
    }
    members.push(member)

    // Subscription distribution: ~65% active, ~12% paused, ~23% expired.
    const r = Math.random()
    const chosenPlan = pick(plans)
    let startDate: Date
    let status: Subscription['status']
    if (r < 0.65) {
      startDate = subDays(now, randInt(0, chosenPlan.durationDays - 1))
      status = 'active'
    } else if (r < 0.77) {
      startDate = subDays(now, randInt(2, chosenPlan.durationDays))
      status = 'paused'
    } else {
      startDate = subDays(now, chosenPlan.durationDays + randInt(2, 60))
      status = 'expired'
    }
    const endDate = addDays(startDate, chosenPlan.durationDays)
    const discount = Math.random() > 0.8 ? randInt(5, 20) : 0
    const pricePaid = Math.round(chosenPlan.price * (1 - discount / 100))
    const paymentMethod = pick(['cash', 'card', 'wallet'] as const)

    const sub: Subscription = {
      id: uid(),
      tenantId: tenant.id,
      memberId: member.id,
      planId: chosenPlan.id,
      startDate: iso(startDate),
      endDate: iso(endDate),
      status,
      sessionsTotal: chosenPlan.sessionCount,
      sessionsUsed: chosenPlan.sessionCount ? randInt(0, chosenPlan.sessionCount) : 0,
      pricePaid,
      discount,
      paymentMethod,
      code: generateSubscriptionCode(),
      pausedAt: status === 'paused' ? iso(subDays(now, randInt(1, 10))) : null,
      createdAt: iso(startDate),
    }
    subscriptions.push(sub)

    // Invoice for the subscription sale.
    invoices.push({
      id: uid(),
      tenantId: tenant.id,
      branchId: member.branchId,
      memberId: member.id,
      subscriptionId: sub.id,
      kind: 'subscription',
      items: [{ name: chosenPlan.name, qty: 1, unitPrice: pricePaid }],
      amount: pricePaid,
      discount,
      paymentMethod,
      note: null,
      createdAt: sub.createdAt,
    })

    // Activity: creation + occasional pause/resume with compensation days.
    activity.push({
      id: uid(),
      tenantId: tenant.id,
      type: 'subscription_created',
      memberId: member.id,
      subscriptionId: sub.id,
      message: `Subscribed to ${chosenPlan.name}`,
      amount: pricePaid,
      compensationDays: null,
      actor: 'Rami Reception',
      createdAt: sub.createdAt,
    })
    if (status === 'paused') {
      activity.push({
        id: uid(),
        tenantId: tenant.id,
        type: 'subscription_paused',
        memberId: member.id,
        subscriptionId: sub.id,
        message: `Paused ${chosenPlan.name}`,
        compensationDays: null,
        actor: 'Dana Admin',
        createdAt: sub.pausedAt!,
      })
    } else if (Math.random() > 0.85) {
      const comp = randInt(2, 9)
      activity.push({
        id: uid(),
        tenantId: tenant.id,
        type: 'subscription_resumed',
        memberId: member.id,
        subscriptionId: sub.id,
        message: `Resumed ${chosenPlan.name} (+${comp} compensation days)`,
        compensationDays: comp,
        actor: 'Dana Admin',
        createdAt: iso(subDays(now, randInt(1, 20))),
      })
    }

    // Check-in history for active/paused members.
    if (status !== 'expired' && active && !archived) {
      const scans = randInt(0, 14)
      for (let s = 0; s < scans; s++) {
        const ts = subDays(now, randInt(0, 16))
        checkIns.push({
          id: uid(),
          tenantId: tenant.id,
          branchId: member.branchId,
          memberId: member.id,
          subscriptionId: sub.id,
          timestamp: iso(ts),
          gate: pick(['Main Turnstile', 'Side Gate']),
          status: 'granted',
        })
      }
    }
  }

  // A few denied attempts for the access log realism.
  for (let i = 0; i < 4; i++) {
    const m = pick(members)
    checkIns.push({
      id: uid(),
      tenantId: tenant.id,
      branchId: m.branchId,
      memberId: m.id,
      subscriptionId: null,
      timestamp: iso(subDays(now, randInt(0, 6))),
      gate: 'Main Turnstile',
      status: 'denied',
      reason: 'Membership expired',
    })
  }
  checkIns.sort((a, b) => b.timestamp.localeCompare(a.timestamp))

  // POS sales.
  for (let i = 0; i < 18; i++) {
    const prod = pick(POS_PRODUCTS)
    const qty = randInt(1, 3)
    const m = Math.random() > 0.4 ? pick(members) : null
    const amount = prod.price * qty
    invoices.push({
      id: uid(),
      tenantId: tenant.id,
      branchId: pick(branches).id,
      memberId: m?.id ?? null,
      subscriptionId: null,
      kind: 'pos',
      items: [{ name: prod.name, qty, unitPrice: prod.price }],
      amount,
      discount: 0,
      paymentMethod: pick(['cash', 'card'] as const),
      note: null,
      createdAt: iso(subDays(now, randInt(0, 25))),
    })
  }
  // Wallet top-ups.
  for (let i = 0; i < 8; i++) {
    const m = pick(members)
    const amount = pick([10, 20, 25, 50, 100])
    invoices.push({
      id: uid(),
      tenantId: tenant.id,
      branchId: m.branchId,
      memberId: m.id,
      subscriptionId: null,
      kind: 'topup',
      items: [],
      amount,
      discount: 0,
      paymentMethod: pick(['cash', 'card'] as const),
      note: 'Card recharge',
      createdAt: iso(subDays(now, randInt(0, 25))),
    })
  }
  // Card charges (paid from wallet).
  for (let i = 0; i < 5; i++) {
    const m = pick(members)
    const prod = pick(POS_PRODUCTS)
    invoices.push({
      id: uid(),
      tenantId: tenant.id,
      branchId: m.branchId,
      memberId: m.id,
      subscriptionId: null,
      kind: 'card_payment',
      items: [{ name: prod.name, qty: 1, unitPrice: prod.price }],
      amount: prod.price,
      discount: 0,
      paymentMethod: 'wallet',
      note: 'Paid from card balance',
      createdAt: iso(subDays(now, randInt(0, 20))),
    })
  }
  invoices.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  // Expenses.
  const expenseSeeds: { category: Expense['category']; note: string; amount: number }[] = [
    { category: 'rent', note: 'Monthly facility rent', amount: 1800 },
    { category: 'salaries', note: 'Staff payroll', amount: 3200 },
    { category: 'utilities', note: 'Electricity & water', amount: 420 },
    { category: 'equipment', note: 'New dumbbell set', amount: 650 },
    { category: 'maintenance', note: 'Treadmill repair', amount: 140 },
    { category: 'marketing', note: 'Instagram ads', amount: 200 },
    { category: 'supplies', note: 'Cleaning supplies', amount: 90 },
    { category: 'utilities', note: 'Internet', amount: 60 },
    { category: 'supplies', note: 'Towels restock', amount: 110 },
    { category: 'maintenance', note: 'AC servicing', amount: 180 },
  ]
  const expenses: Expense[] = expenseSeeds.map((e) => ({
    id: uid(),
    tenantId: tenant.id,
    branchId: pick(branches).id,
    category: e.category,
    amount: e.amount,
    note: e.note,
    date: iso(subDays(now, randInt(0, 28))),
    createdAt: iso(subDays(now, randInt(0, 28))),
  }))

  // Employees.
  const employeeSeeds: { name: string; role: Employee['role']; salary: number; branch: number }[] = [
    { name: 'Dana Admin', role: 'manager', salary: 1200, branch: 0 },
    { name: 'Rami Reception', role: 'receptionist', salary: 700, branch: 0 },
    { name: 'Sara Front Desk', role: 'receptionist', salary: 680, branch: 1 },
    { name: 'Coach Leila', role: 'trainer', salary: 900, branch: 1 },
    { name: 'Coach Bilal', role: 'trainer', salary: 880, branch: 0 },
    { name: 'Hussein Clean', role: 'cleaner', salary: 450, branch: 0 },
  ]
  const employees: Employee[] = employeeSeeds.map((e) => ({
    id: uid(),
    tenantId: tenant.id,
    branchId: branches[e.branch].id,
    fullName: e.name,
    role: e.role,
    phone: `+964 7${randInt(70, 79)} ${randInt(100, 999)} ${randInt(1000, 9999)}`,
    email: null,
    salary: e.salary,
    active: true,
    hireDate: iso(subDays(now, randInt(60, 900))),
    createdAt: iso(subDays(now, randInt(60, 900))),
  }))

  // Attendance for the last 6 days.
  const attendance: AttendanceRecord[] = []
  for (let d = 0; d < 6; d++) {
    const day = subDays(now, d)
    employees.forEach((emp) => {
      const r = Math.random()
      const status: AttendanceRecord['status'] =
        r > 0.9 ? 'absent' : r > 0.82 ? 'leave' : 'present'
      attendance.push({
        id: uid(),
        tenantId: tenant.id,
        employeeId: emp.id,
        date: formatISO(day, { representation: 'date' }),
        status,
        checkIn: status === 'present' ? '08:30' : null,
        checkOut: status === 'present' ? '17:00' : null,
        note: null,
      })
    })
  }

  activity.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const settings: GymSettings = {
    tenantId: tenant.id,
    gymName: 'Iron Pulse Fitness',
    legalName: 'Iron Pulse Co.',
    logoUrl: null,
    currency: 'USD',
    phone: '+964 770 111 2233',
    email: 'hello@ironpulse.gym',
    address: '14 Rasheed St, Baghdad',
    timezone: 'Asia/Baghdad',
    expiryWarningDays: 5,
    churnThresholdDays: 10,
    gates: ['Main Turnstile', 'Side Gate', 'VIP Entrance'],
    notificationsEnabled: false,
  }

  return {
    tenant,
    branches,
    staff,
    plans,
    members,
    subscriptions,
    checkIns,
    expenses,
    invoices,
    employees,
    attendance,
    activity,
    settings,
  }
}
