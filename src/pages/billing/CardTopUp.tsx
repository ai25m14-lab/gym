import { useState } from 'react'
import { Wallet, ArrowUpCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useI18n } from '@/i18n/I18nProvider'
import type { Member, PaymentMethod } from '@/domain/types'
import { formatMoney, formatDateTime } from '@/domain/helpers'
import { PAYMENT_METHOD_LABELS } from '@/domain/labels'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { MemberPicker } from '@/components/MemberPicker'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'

const QUICK = [10, 20, 50, 100]

export default function CardTopUp() {
  const { invoices, members, loading } = useScopedData()
  const { t } = useI18n()
  const toast = useToast()
  const [member, setMember] = useState<Member | null>(null)
  const [amount, setAmount] = useState(20)
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [busy, setBusy] = useState(false)

  // The picked member from the live list (keeps balance fresh after refresh).
  const live = member ? members.find((m) => m.id === member.id) ?? member : null
  const topups = invoices.filter((i) => i.kind === 'topup')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!live || amount <= 0) return
    setBusy(true)
    try {
      await api.topUpWallet(live.id, amount, method)
      toast.success(t('Card recharged'), `${live.fullName} · +${formatMoney(amount)}`)
    } catch (err) {
      toast.error(t('Top-up failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageLoader />

  const memberName = (id: string | null) =>
    id ? (members.find((m) => m.id === id)?.fullName ?? t('Member')) : '—'

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('Card top-up / recharge')} description={t("Add balance to a member's card.")} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title={t('Recharge a card')} icon={<ArrowUpCircle size={16} />} />
          <form onSubmit={submit} className="space-y-4">
            <Field label={t('Member')} required>
              <MemberPicker members={members} value={live} onChange={setMember} />
            </Field>

            {live && (
              <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3 text-sm">
                <span className="text-muted">{t('Current balance')}</span>
                <span className="font-bold text-content">{formatMoney(live.walletBalance)}</span>
              </div>
            )}

            <Field label={t('Amount (USD)')} required>
              <Input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(q)}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-muted transition hover:border-primary hover:text-primary"
                >
                  +{formatMoney(q)}
                </button>
              ))}
            </div>
            <Field label={t('Payment method')}>
              <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                <option value="cash">{t('Cash')}</option>
                <option value="card">{t('Card')}</option>
              </Select>
            </Field>

            {live && (
              <div className="flex items-center justify-between rounded-xl border border-dashed border-line p-3 text-sm">
                <span className="text-muted">{t('New balance')}</span>
                <span className="font-bold text-primary">{formatMoney(live.walletBalance + amount)}</span>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!live || amount <= 0}>
              <Wallet size={18} /> {t('Recharge card')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-3 p-0">
          <div className="p-5">
            <CardHeader title={t('Recent top-ups')} icon={<Wallet size={16} />} />
          </div>
          {topups.length === 0 ? (
            <EmptyState icon={<Wallet size={22} />} title={t('No top-ups yet')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-start text-sm">
                <thead>
                  <tr className="border-y border-line text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">{t('Member')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Method')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Date')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {topups.map((inv) => (
                    <tr key={inv.id} className="border-b border-line/50">
                      <td className="px-5 py-3 font-medium text-content">{memberName(inv.memberId)}</td>
                      <td className="px-5 py-3 text-muted">{t(PAYMENT_METHOD_LABELS[inv.paymentMethod])}</td>
                      <td className="px-5 py-3 text-muted">{formatDateTime(inv.createdAt)}</td>
                      <td className="px-5 py-3 font-semibold text-success">+{formatMoney(inv.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
