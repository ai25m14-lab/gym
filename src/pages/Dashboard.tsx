import { useMemo, useState } from 'react'
import {
  Wallet,
  Users,
  ScanLine,
  AlertTriangle,
  TrendingUp,
  PieChart,
  PauseCircle,
  CircleSlash,
} from 'lucide-react'
import { useScopedData } from '@/data/useScopedData'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { computeDashboardStats, churnRiskMemberIds, daysSinceLastCheckIn } from '@/domain/analytics'
import { formatMoney, formatDateTime } from '@/domain/helpers'
import type { DateRange } from '@/domain/types'
import { StatCard } from '@/components/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { AreaChart, DonutChart } from '@/components/charts/Charts'
import { cn } from '@/lib/cn'

const RANGES: { value: DateRange; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

export default function Dashboard() {
  const { members, plans, subscriptions, checkIns, loading } = useScopedData()
  const { can, session } = useAuth()
  const { t } = useI18n()
  const [range, setRange] = useState<DateRange>('week')

  const stats = useMemo(
    () => computeDashboardStats(members, subscriptions, plans, checkIns, range),
    [members, subscriptions, plans, checkIns, range],
  )

  const churnMembers = useMemo(() => {
    const ids = new Set(churnRiskMemberIds(members, subscriptions, checkIns))
    return members
      .filter((m) => ids.has(m.id))
      .map((m) => ({ ...m, idleDays: daysSinceLastCheckIn(m.id, checkIns) }))
      .sort((a, b) => (b.idleDays ?? 999) - (a.idleDays ?? 999))
      .slice(0, 6)
  }, [members, subscriptions, checkIns])

  const recentCheckIns = checkIns.slice(0, 7)
  const showFinance = can('finance')

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-content sm:text-2xl">
            {t('Welcome back, {name} 👋', { name: session?.user.fullName.split(' ')[0] ?? '' })}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("Here is what's happening across your floor.")}</p>
        </div>
        {/* Range segmented control */}
        <div className="inline-flex rounded-xl border border-line bg-surface p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                range === r.value
                  ? 'bg-brand-gradient text-white shadow-glow'
                  : 'text-muted hover:text-content',
              )}
            >
              {t(r.label)}
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showFinance && (
          <StatCard
            label={t('Net cash flow')}
            value={formatMoney(stats.netCashFlow)}
            icon={Wallet}
            tone="success"
            hint={t('{range} revenue from subscriptions', {
              range: t(RANGES.find((r) => r.value === range)?.label ?? ''),
            })}
          />
        )}
        <StatCard
          label={t('Active subscriptions')}
          value={stats.activeSubscriptions}
          icon={Users}
          tone="primary"
          hint={t('{count} members total', { count: stats.totalMembers })}
        />
        <StatCard label={t('Check-ins today')} value={stats.checkInsToday} icon={ScanLine} tone="accent" />
        <StatCard
          label={t('Churn risk')}
          value={stats.churnRisk}
          icon={AlertTriangle}
          tone="danger"
          hint={t('Idle 10+ days')}
        />
        {!showFinance && (
          <StatCard
            label={t('New this period')}
            value={stats.newMembersThisPeriod}
            icon={TrendingUp}
            tone="success"
          />
        )}
      </div>

      {/* Secondary status row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MiniStat icon={Users} label={t('Active')} value={stats.activeSubscriptions} tone="success" />
        <MiniStat icon={PauseCircle} label={t('Paused')} value={stats.pausedSubscriptions} tone="warning" />
        <MiniStat icon={CircleSlash} label={t('Expired')} value={stats.expiredSubscriptions} tone="danger" />
        <MiniStat
          icon={TrendingUp}
          label={t('New members')}
          value={stats.newMembersThisPeriod}
          tone="primary"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t('Revenue trend')}
            subtitle={t('Subscription income over time')}
            icon={<TrendingUp size={16} />}
          />
          {stats.revenueByDay.some((d) => d.value > 0) ? (
            <AreaChart data={stats.revenueByDay} formatValue={formatMoney} />
          ) : (
            <EmptyState title={t('No revenue yet')} description={t('Sales in this range will appear here.')} />
          )}
        </Card>
        <Card>
          <CardHeader
            title={t('Membership mix')}
            subtitle={t('Active members by plan')}
            icon={<PieChart size={16} />}
          />
          {stats.membershipBreakdown.length > 0 ? (
            <div className="grid place-items-center py-2">
              <DonutChart data={stats.membershipBreakdown} />
            </div>
          ) : (
            <EmptyState title={t('No active members')} />
          )}
        </Card>
      </div>

      {/* Lower row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t('Churn watch')}
            subtitle={t('Active members who stopped showing up')}
            icon={<AlertTriangle size={16} />}
            action={<Badge tone="danger">{churnMembers.length}</Badge>}
          />
          {churnMembers.length === 0 ? (
            <EmptyState title={t("Everyone's showing up 🎉")} />
          ) : (
            <ul className="divide-y divide-line">
              {churnMembers.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-content">{m.fullName}</p>
                    <p className="text-xs text-muted">{m.phone}</p>
                  </div>
                  <Badge tone="danger">
                    {m.idleDays === null ? t('Never scanned') : t('{days}d idle', { days: m.idleDays })}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t('Live access feed')}
            subtitle={t('Latest gate activity')}
            icon={<ScanLine size={16} />}
          />
          {recentCheckIns.length === 0 ? (
            <EmptyState title={t('No check-ins yet')} />
          ) : (
            <ul className="divide-y divide-line">
              {recentCheckIns.map((c) => {
                const member = members.find((m) => m.id === c.memberId)
                return (
                  <li key={c.id} className="flex items-center gap-3 py-2.5">
                    <Avatar name={member?.fullName ?? 'Unknown'} src={member?.photoUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-content">
                        {member?.fullName ?? t('Unknown card')}
                      </p>
                      <p className="text-xs text-muted">
                        {t(c.gate)} · {formatDateTime(c.timestamp)}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users
  label: string
  value: number
  tone: 'success' | 'warning' | 'danger' | 'primary'
}) {
  const toneCls: Record<string, string> = {
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    primary: 'text-primary',
  }
  return (
    <div className="card flex items-center gap-3 p-4">
      <Icon size={18} className={toneCls[tone]} />
      <div>
        <p className="text-lg font-bold text-content">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  )
}
