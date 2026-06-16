import { useMemo } from 'react'
import { Receipt, TrendingUp, Wallet, CreditCard, ShoppingCart } from 'lucide-react'
import { eachDayOfInterval, format, parseISO, subDays } from 'date-fns'
import { useScopedData } from '@/data/useScopedData'
import { useI18n } from '@/i18n/I18nProvider'
import type { InvoiceKind } from '@/domain/types'
import { formatMoney } from '@/domain/helpers'
import { INVOICE_KIND_LABELS, PAYMENT_METHOD_LABELS } from '@/domain/labels'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { AreaChart, DonutChart } from '@/components/charts/Charts'

const KIND_COLORS: Record<InvoiceKind, string> = {
  subscription: '#6366f1',
  pos: '#34d399',
  topup: '#a855f7',
  card_payment: '#f59e0b',
}

export default function TicketReports() {
  const { invoices, loading } = useScopedData()
  const { t } = useI18n()

  const stats = useMemo(() => {
    const total = invoices.reduce((s, i) => s + i.amount, 0)
    const byKind = new Map<InvoiceKind, number>()
    const byMethod = new Map<string, number>()
    invoices.forEach((i) => {
      byKind.set(i.kind, (byKind.get(i.kind) ?? 0) + i.amount)
      byMethod.set(i.paymentMethod, (byMethod.get(i.paymentMethod) ?? 0) + i.amount)
    })

    const days = eachDayOfInterval({ start: subDays(new Date(), 13), end: new Date() })
    const revenueByDay = days.map((d) => ({
      label: format(d, 'd'),
      value: invoices
        .filter((i) => format(parseISO(i.createdAt), 'yyyy-MM-dd') === format(d, 'yyyy-MM-dd'))
        .reduce((s, i) => s + i.amount, 0),
    }))

    return {
      total,
      count: invoices.length,
      pos: byKind.get('pos') ?? 0,
      topup: byKind.get('topup') ?? 0,
      cardPayment: byKind.get('card_payment') ?? 0,
      kindBreakdown: [...byKind.entries()].map(([k, v]) => ({
        label: t(INVOICE_KIND_LABELS[k]),
        value: v,
        color: KIND_COLORS[k],
      })),
      methodBreakdown: [...byMethod.entries()].map(([k, v], i) => ({
        label: t(PAYMENT_METHOD_LABELS[k as keyof typeof PAYMENT_METHOD_LABELS] ?? k),
        value: v,
        color: ['#6366f1', '#34d399', '#a855f7'][i % 3],
      })),
      revenueByDay,
    }
  }, [invoices, t])

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title={t('Ticket reports')} description={t('Billing and revenue breakdown.')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('Total billed')} value={formatMoney(stats.total)} icon={TrendingUp} tone="success" />
        <StatCard label={t('POS sales')} value={formatMoney(stats.pos)} icon={ShoppingCart} tone="primary" />
        <StatCard label={t('Card top-ups')} value={formatMoney(stats.topup)} icon={Wallet} tone="accent" />
        <StatCard label={t('Card payments')} value={formatMoney(stats.cardPayment)} icon={CreditCard} tone="warning" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t('Revenue — last 14 days')} icon={<TrendingUp size={16} />} />
          {stats.revenueByDay.some((d) => d.value > 0) ? (
            <AreaChart data={stats.revenueByDay} formatValue={formatMoney} />
          ) : (
            <EmptyState title={t('No billing yet')} />
          )}
        </Card>
        <Card>
          <CardHeader title={t('By document type')} icon={<Receipt size={16} />} />
          {stats.kindBreakdown.length > 0 ? (
            <div className="grid place-items-center py-2">
              <DonutChart data={stats.kindBreakdown} />
            </div>
          ) : (
            <EmptyState title={t('No data')} />
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title={t('By payment method')} icon={<Wallet size={16} />} />
        {stats.methodBreakdown.length > 0 ? (
          <div className="grid place-items-center py-2">
            <DonutChart data={stats.methodBreakdown} />
          </div>
        ) : (
          <EmptyState title={t('No data')} />
        )}
      </Card>
    </div>
  )
}
