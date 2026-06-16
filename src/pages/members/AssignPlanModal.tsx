import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { api } from '@/lib/api'
import { useData } from '@/data/DataProvider'
import { useI18n } from '@/i18n/I18nProvider'
import type { PaymentMethod } from '@/domain/types'
import { durationLabel, formatMoney } from '@/domain/helpers'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'

export function AssignPlanModal({
  open,
  onClose,
  memberId,
  memberName,
}: {
  open: boolean
  onClose: () => void
  memberId: string
  memberName?: string
}) {
  const { plans } = useData()
  const { t } = useI18n()
  const toast = useToast()
  const activePlans = plans.filter((p) => p.active)

  const [planId, setPlanId] = useState('')
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [discount, setDiscount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [busy, setBusy] = useState(false)

  const plan = activePlans.find((p) => p.id === planId) ?? activePlans[0]
  const price = useMemo(
    () => (plan ? Math.round(plan.price * (1 - discount / 100)) : 0),
    [plan, discount],
  )

  async function submit() {
    if (!plan) return
    setBusy(true)
    try {
      await api.createSubscription({
        memberId,
        planId: plan.id,
        startDate,
        pricePaid: price,
        discount,
        paymentMethod,
      })
      toast.success(t('Subscription activated'), `${plan.name} · ${formatMoney(price)}`)
      onClose()
    } catch (e) {
      toast.error(t('Could not assign plan'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Assign subscription')}
      subtitle={memberName ? t('for {name}', { name: memberName }) : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button onClick={submit} loading={busy} disabled={!plan}>
            {t('Activate · {price}', { price: formatMoney(price) })}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t('Plan')}>
          <Select value={plan?.id ?? ''} onChange={(e) => setPlanId(e.target.value)}>
            {activePlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatMoney(p.price)} · {t(durationLabel(p.durationType, p.durationDays))}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Start date')}>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label={t('Discount %')}>
            <Input
              type="number"
              min={0}
              max={100}
              value={discount}
              onChange={(e) => setDiscount(Math.min(100, Math.max(0, Number(e.target.value))))}
            />
          </Field>
        </div>
        <Field label={t('Payment method')}>
          <Select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
          >
            <option value="cash">{t('Cash')}</option>
            <option value="card">{t('Card')}</option>
            <option value="wallet">{t('Wallet balance')}</option>
          </Select>
        </Field>
        {plan && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{t('Plan price')}</span>
              <span className="font-medium text-content">{formatMoney(plan.price)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted">{t('Discount')}</span>
                <span className="font-medium text-danger">−{discount}%</span>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-line pt-1">
              <span className="font-semibold text-content">{t('Total')}</span>
              <span className="font-bold text-primary">{formatMoney(price)}</span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
