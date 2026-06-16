import {
  differenceInCalendarDays,
  format,
  isAfter,
  parseISO,
} from 'date-fns'
import type {
  DurationType,
  Member,
  MemberStatus,
  MemberWithStatus,
  Plan,
  Subscription,
} from './types'

export const DURATION_DAYS: Record<Exclude<DurationType, 'custom'>, number> = {
  day: 1,
  week: 7,
  fortnight: 15,
  month: 30,
}

export function durationLabel(type: DurationType, days: number): string {
  switch (type) {
    case 'day':
      return '1 Day'
    case 'week':
      return '1 Week'
    case 'fortnight':
      return '15 Days'
    case 'month':
      return '1 Month'
    default:
      return `${days} Days`
  }
}

/** Currency formatter — single place to change locale/currency later. */
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
export const formatMoney = (n: number) => currency.format(n)

export const formatDate = (iso: string) => format(parseISO(iso), 'dd MMM yyyy')
export const formatDateTime = (iso: string) => format(parseISO(iso), 'dd MMM, HH:mm')

/** Generate a human-readable, hard-to-guess subscription transfer code. */
export function generateSubscriptionCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const block = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
  return `PX-${block()}-${block()}`
}

/**
 * Derive the live status of a subscription from its dates, honouring an
 * explicit paused flag. Pure — callers pass "now" for deterministic tests.
 */
export function subscriptionStatus(sub: Subscription, now = new Date()): MemberStatus {
  if (sub.status === 'paused') return 'paused'
  return isAfter(now, parseISO(sub.endDate)) ? 'expired' : 'active'
}

export function daysRemaining(sub: Subscription, now = new Date()): number {
  return Math.max(0, differenceInCalendarDays(parseISO(sub.endDate), now))
}

/** Pick the most relevant subscription for a member (active > paused > latest). */
export function pickPrimarySubscription(
  subs: Subscription[],
  now = new Date(),
): Subscription | null {
  if (subs.length === 0) return null
  const ranked = [...subs].sort((a, b) => {
    const rank = (s: Subscription) => {
      const st = subscriptionStatus(s, now)
      return st === 'active' ? 0 : st === 'paused' ? 1 : 2
    }
    const r = rank(a) - rank(b)
    if (r !== 0) return r
    return b.endDate.localeCompare(a.endDate)
  })
  return ranked[0]
}

/** Compose a member with its derived status + active plan info. */
export function withStatus(
  member: Member,
  subs: Subscription[],
  plans: Plan[],
  now = new Date(),
): MemberWithStatus {
  const mine = subs.filter((s) => s.memberId === member.id)
  const primary = pickPrimarySubscription(mine, now)
  const status: MemberStatus = primary ? subscriptionStatus(primary, now) : 'expired'
  const plan = primary ? plans.find((p) => p.id === primary.planId) ?? null : null
  return {
    ...member,
    status,
    activeSubscription: primary,
    planName: plan?.name ?? null,
    daysRemaining: primary ? daysRemaining(primary, now) : null,
  }
}
