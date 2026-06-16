import { useState } from 'react'
import { CreditCard, MinusCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useI18n } from '@/i18n/I18nProvider'
import type { Member } from '@/domain/types'
import { formatMoney, formatDateTime } from '@/domain/helpers'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { MemberPicker } from '@/components/MemberPicker'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'

export default function CardPayments() {
  const { invoices, members, loading } = useScopedData()
  const { t } = useI18n()
  const toast = useToast()
  const [member, setMember] = useState<Member | null>(null)
  const [amount, setAmount] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const live = member ? members.find((m) => m.id === member.id) ?? member : null
  const payments = invoices.filter((i) => i.kind === 'card_payment')
  const insufficient = !!live && amount > live.walletBalance

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!live || amount <= 0 || insufficient) return
    setBusy(true)
    try {
      await api.chargeCard(live.id, amount, note.trim() || undefined)
      toast.success(t('Card charged'), `${live.fullName} · −${formatMoney(amount)}`)
      setAmount(0)
      setNote('')
    } catch (err) {
      toast.error(t('Charge failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageLoader />

  const memberName = (id: string | null) =>
    id ? (members.find((m) => m.id === id)?.fullName ?? t('Member')) : '—'

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('Card payments')} description={t("Charge purchases against a member's card balance.")} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title={t('Charge a card')} icon={<MinusCircle size={16} />} />
          <form onSubmit={submit} className="space-y-4">
            <Field label={t('Member')} required>
              <MemberPicker members={members} value={live} onChange={setMember} />
            </Field>

            {live && (
              <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3 text-sm">
                <span className="text-muted">{t('Card balance')}</span>
                <span className="font-bold text-content">{formatMoney(live.walletBalance)}</span>
              </div>
            )}

            <Field label={t('Amount (USD)')} required error={insufficient ? t('Insufficient card balance') : undefined}>
              <Input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <Field label={t('Note')}>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('e.g. Protein shake')} />
            </Field>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={busy}
              disabled={!live || amount <= 0 || insufficient}
            >
              <CreditCard size={18} /> {t('Charge card')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-3 p-0">
          <div className="p-5">
            <CardHeader title={t('Recent card payments')} icon={<CreditCard size={16} />} />
          </div>
          {payments.length === 0 ? (
            <EmptyState icon={<CreditCard size={22} />} title={t('No card payments yet')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-start text-sm">
                <thead>
                  <tr className="border-y border-line text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">{t('Member')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Note')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Date')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-line/50">
                      <td className="px-5 py-3 font-medium text-content">{memberName(p.memberId)}</td>
                      <td className="px-5 py-3 text-muted">{p.note || '—'}</td>
                      <td className="px-5 py-3 text-muted">{formatDateTime(p.createdAt)}</td>
                      <td className="px-5 py-3 font-semibold text-danger">−{formatMoney(p.amount)}</td>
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
