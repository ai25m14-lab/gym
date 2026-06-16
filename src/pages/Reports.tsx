import { useMemo } from 'react'
import {
  Users,
  UserCheck,
  PauseCircle,
  CircleSlash,
  Snowflake,
  History,
  Layers,
  Wallet,
} from 'lucide-react'
import { useScopedData } from '@/data/useScopedData'
import { useAuth } from '@/auth/AuthProvider'
import { withStatus, subscriptionStatus, formatMoney, formatDateTime } from '@/domain/helpers'
import type { ActivityType } from '@/domain/types'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { DonutChart } from '@/components/charts/Charts'

const PALETTE = ['#6366f1', '#a855f7', '#34d399', '#f59e0b', '#f43f5e', '#38bdf8', '#22c55e', '#94a3b8']

const MOD_TYPES: ActivityType[] = [
  'subscription_created',
  'subscription_renewed',
  'subscription_paused',
  'subscription_resumed',
  'code_redeemed',
]

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  subscription_created: 'New subscription',
  subscription_renewed: 'Renewal',
  subscription_paused: 'Paused / frozen',
  subscription_resumed: 'Resumed',
  code_redeemed: 'Code redeemed',
  member_archived: 'Archived',
  member_restored: 'Restored',
  member_deactivated: 'Deactivated',
  member_activated: 'Activated',
  balance_reset: 'Balance reset',
}

const ACTIVITY_TONE: Partial<Record<ActivityType, 'primary' | 'success' | 'warning' | 'accent' | 'danger'>> = {
  subscription_created: 'primary',
  subscription_renewed: 'success',
  subscription_paused: 'warning',
  subscription_resumed: 'success',
  code_redeemed: 'accent',
}

export default function Reports() {
  const { members, subscriptions, plans, invoices, expenses, activity, loading } = useScopedData()
  const { can } = useAuth()

  const data = useMemo(() => {
    const live = members.filter((m) => !m.archived)
    const enriched = live.map((m) => withStatus(m, subscriptions, plans))
    const activeMembers = enriched.filter((m) => m.status === 'active').length
    const pausedMembers = enriched.filter((m) => m.status === 'paused').length
    const expiredMembers = enriched.filter((m) => m.status === 'expired').length

    // Subscription type distribution (active subscriptions by plan).
    const byPlan = new Map<string, number>()
    subscriptions
      .filter((s) => subscriptionStatus(s) === 'active')
      .forEach((s) => {
        const name = plans.find((p) => p.id === s.planId)?.name ?? 'Unknown'
        byPlan.set(name, (byPlan.get(name) ?? 0) + 1)
      })
    const planDistribution = [...byPlan.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({ label, value, color: PALETTE[i % PALETTE.length] }))

    // Compensation / freeze days.
    const compEntries = activity.filter(
      (a) => a.type === 'subscription_resumed' && (a.compensationDays ?? 0) > 0,
    )
    const totalCompDays = compEntries.reduce((s, a) => s + (a.compensationDays ?? 0), 0)
    const currentlyFrozen = subscriptions.filter((s) => s.status === 'paused').length

    const revenue = invoices.reduce((s, i) => s + i.amount, 0)
    const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0)

    const modifications = activity.filter((a) => MOD_TYPES.includes(a.type)).slice(0, 40)

    return {
      totalMembers: live.length,
      activeMembers,
      pausedMembers,
      expiredMembers,
      planDistribution,
      compEntries,
      totalCompDays,
      currentlyFrozen,
      revenue,
      expenseTotal,
      net: revenue - expenseTotal,
      modifications,
    }
  }, [members, subscriptions, plans, invoices, expenses, activity])

  const memberName = (id: string | null) =>
    id ? (members.find((m) => m.id === id)?.fullName ?? 'Member') : '—'

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Reports" description="التقارير التفصيلية — comprehensive analytics." />

      {/* Headline counts */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Current members" value={data.totalMembers} icon={Users} tone="primary" hint="عدد المشتركين الحاليين" />
        <StatCard label="Active members" value={data.activeMembers} icon={UserCheck} tone="success" hint="عدد المشتركين النشطين" />
        <StatCard label="Paused" value={data.pausedMembers} icon={PauseCircle} tone="warning" />
        <StatCard label="Expired" value={data.expiredMembers} icon={CircleSlash} tone="danger" />
      </div>

      {can('finance') && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total revenue" value={formatMoney(data.revenue)} icon={Wallet} tone="success" />
          <StatCard label="Total expenses" value={formatMoney(data.expenseTotal)} icon={Wallet} tone="danger" />
          <StatCard
            label="Net"
            value={formatMoney(data.net)}
            icon={Wallet}
            tone={data.net >= 0 ? 'success' : 'danger'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Subscription types distribution */}
        <Card>
          <CardHeader
            title="Subscription types"
            subtitle="تقارير أنواع الاشتراكات — active by plan"
            icon={<Layers size={16} />}
          />
          {data.planDistribution.length > 0 ? (
            <div className="space-y-4">
              <div className="grid place-items-center py-1">
                <DonutChart data={data.planDistribution} />
              </div>
            </div>
          ) : (
            <EmptyState title="No active subscriptions" />
          )}
        </Card>

        {/* Compensation / freeze days */}
        <Card>
          <CardHeader
            title="Compensation days"
            subtitle="تقارير أيام التعويض / التجميد"
            icon={<Snowflake size={16} />}
            action={<Badge tone="primary">{data.totalCompDays} days</Badge>}
          />
          <div className="mb-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-2xl font-bold text-content">{data.totalCompDays}</p>
              <p className="text-xs text-muted">Total compensated days</p>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-2xl font-bold text-content">{data.currentlyFrozen}</p>
              <p className="text-xs text-muted">Currently frozen</p>
            </div>
          </div>
          {data.compEntries.length === 0 ? (
            <EmptyState title="No compensation events yet" />
          ) : (
            <ul className="divide-y divide-line">
              {data.compEntries.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="truncate text-content">{memberName(a.memberId)}</span>
                  <span className="text-muted">{formatDateTime(a.createdAt)}</span>
                  <Badge tone="success">+{a.compensationDays}d</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Subscription modifications log */}
      <Card className="p-0">
        <div className="p-5">
          <CardHeader
            title="Subscription modifications log"
            subtitle="تقرير تعديل الاشتراكات"
            icon={<History size={16} />}
          />
        </div>
        {data.modifications.length === 0 ? (
          <EmptyState icon={<History size={22} />} title="No subscription changes recorded" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-y border-line text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-semibold">Action</th>
                  <th className="px-5 py-3 font-semibold">Member</th>
                  <th className="px-5 py-3 font-semibold">Detail</th>
                  <th className="px-5 py-3 font-semibold">By</th>
                  <th className="px-5 py-3 font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {data.modifications.map((a) => (
                  <tr key={a.id} className="border-b border-line/50">
                    <td className="px-5 py-3">
                      <Badge tone={ACTIVITY_TONE[a.type] ?? 'neutral'}>{ACTIVITY_LABELS[a.type]}</Badge>
                    </td>
                    <td className="px-5 py-3 font-medium text-content">{memberName(a.memberId)}</td>
                    <td className="px-5 py-3 text-muted">{a.message}</td>
                    <td className="px-5 py-3 text-muted">{a.actor ?? '—'}</td>
                    <td className="px-5 py-3 text-muted">{formatDateTime(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
