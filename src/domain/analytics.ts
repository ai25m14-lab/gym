import {
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  subDays,
} from 'date-fns'
import type {
  CheckIn,
  DashboardStats,
  DateRange,
  Member,
  Plan,
  Subscription,
} from './types'
import { subscriptionStatus, withStatus } from './helpers'

const RANGE_DAYS: Record<DateRange, number> = {
  day: 1,
  week: 7,
  month: 30,
  year: 365,
}

/** Number of days since a member last scanned in — used for churn risk. */
export function daysSinceLastCheckIn(
  memberId: string,
  checkIns: CheckIn[],
  now = new Date(),
): number | null {
  const mine = checkIns
    .filter((c) => c.memberId === memberId && c.status === 'granted')
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  if (mine.length === 0) return null
  return differenceInCalendarDays(now, parseISO(mine[0].timestamp))
}

export const CHURN_THRESHOLD_DAYS = 10

/**
 * AI churn signal (heuristic baseline): active members who haven't scanned
 * in `CHURN_THRESHOLD_DAYS`+ days are flagged as cancellation risks.
 */
export function churnRiskMemberIds(
  members: Member[],
  subscriptions: Subscription[],
  checkIns: CheckIn[],
  now = new Date(),
): string[] {
  return members
    .filter((m) => {
      const sub = subscriptions.find(
        (s) => s.memberId === m.id && subscriptionStatus(s, now) === 'active',
      )
      if (!sub) return false
      const days = daysSinceLastCheckIn(m.id, checkIns, now)
      return days === null || days >= CHURN_THRESHOLD_DAYS
    })
    .map((m) => m.id)
}

export function computeDashboardStats(
  members: Member[],
  subscriptions: Subscription[],
  plans: Plan[],
  checkIns: CheckIn[],
  range: DateRange,
  now = new Date(),
): DashboardStats {
  const rangeDays = RANGE_DAYS[range]
  const rangeStart = startOfDay(subDays(now, rangeDays - 1))
  const inRange = (iso: string) =>
    isWithinInterval(parseISO(iso), { start: rangeStart, end: now })

  const subsInRange = subscriptions.filter((s) => inRange(s.createdAt))
  const totalProfit = subsInRange.reduce((sum, s) => sum + s.pricePaid, 0)

  const statusCounts = subscriptions.reduce(
    (acc, s) => {
      const st = subscriptionStatus(s, now)
      acc[st] = (acc[st] ?? 0) + 1
      return acc
    },
    { active: 0, paused: 0, expired: 0 } as Record<string, number>,
  )

  // Revenue by day across the selected range (capped to keep the chart legible).
  const chartDays = Math.min(rangeDays, 14)
  const days = eachDayOfInterval({ start: subDays(now, chartDays - 1), end: now })
  const revenueByDay = days.map((d) => {
    const value = subscriptions
      .filter((s) => format(parseISO(s.createdAt), 'yyyy-MM-dd') === format(d, 'yyyy-MM-dd'))
      .reduce((sum, s) => sum + s.pricePaid, 0)
    return { label: format(d, chartDays > 7 ? 'd' : 'EEE'), value }
  })

  const todayStr = format(now, 'yyyy-MM-dd')
  const checkInsToday = checkIns.filter(
    (c) => c.status === 'granted' && format(parseISO(c.timestamp), 'yyyy-MM-dd') === todayStr,
  ).length

  const newMembersThisPeriod = members.filter((m) => inRange(m.createdAt)).length

  // Membership breakdown by plan (active subs only).
  const palette = [
    'rgb(99 102 241)',
    'rgb(168 85 247)',
    'rgb(52 211 153)',
    'rgb(250 204 21)',
    'rgb(248 113 113)',
    'rgb(56 189 248)',
  ]
  const byPlan = new Map<string, number>()
  members.forEach((m) => {
    const ws = withStatus(m, subscriptions, plans, now)
    if (ws.status === 'active' && ws.planName) {
      byPlan.set(ws.planName, (byPlan.get(ws.planName) ?? 0) + 1)
    }
  })
  const membershipBreakdown = [...byPlan.entries()].map(([label, value], i) => ({
    label,
    value,
    color: palette[i % palette.length],
  }))

  const churnRisk = churnRiskMemberIds(members, subscriptions, checkIns, now).length

  // Net cash flow = subscription income for the period (expenses module lands later).
  const netCashFlow = totalProfit

  return {
    totalProfit,
    netCashFlow,
    activeSubscriptions: statusCounts.active,
    pausedSubscriptions: statusCounts.paused,
    expiredSubscriptions: statusCounts.expired,
    totalMembers: members.length,
    checkInsToday,
    newMembersThisPeriod,
    revenueByDay,
    membershipBreakdown,
    churnRisk,
  }
}
