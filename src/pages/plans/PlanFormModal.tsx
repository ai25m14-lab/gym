import { useState } from 'react'
import { api } from '@/lib/api'
import type { DurationType, Plan } from '@/domain/types'
import { DURATION_DAYS } from '@/domain/helpers'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

const COLORS = ['#6366f1', '#a855f7', '#34d399', '#f59e0b', '#f43f5e', '#38bdf8', '#22c55e']

const DURATION_OPTIONS: { value: DurationType; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'fortnight', label: '15 Days' },
  { value: 'month', label: 'Month' },
  { value: 'custom', label: 'Custom' },
]

export function PlanFormModal({
  open,
  onClose,
  plan,
}: {
  open: boolean
  onClose: () => void
  plan?: Plan
}) {
  const toast = useToast()
  const { t } = useI18n()
  const isEdit = !!plan
  const [form, setForm] = useState({
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    price: plan?.price ?? 50,
    durationType: plan?.durationType ?? ('month' as DurationType),
    durationDays: plan?.durationDays ?? DURATION_DAYS.month,
    hasSessions: plan?.sessionCount != null,
    sessionCount: plan?.sessionCount ?? 12,
    color: plan?.color ?? COLORS[0],
    isQuickCheckin: plan?.isQuickCheckin ?? false,
    active: plan?.active ?? true,
  })
  const [busy, setBusy] = useState(false)

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  function onDurationType(value: DurationType) {
    setForm((f) => ({
      ...f,
      durationType: value,
      durationDays: value === 'custom' ? f.durationDays : DURATION_DAYS[value],
    }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setBusy(true)
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      durationType: form.durationType,
      durationDays: Number(form.durationDays),
      sessionCount: form.hasSessions ? Number(form.sessionCount) : null,
      color: form.color,
      isQuickCheckin: form.isQuickCheckin,
      active: form.active,
    }
    try {
      if (isEdit && plan) {
        await api.updatePlan(plan.id, payload)
        toast.success(t('Plan updated'))
      } else {
        await api.createPlan(payload)
        toast.success(t('Plan created'))
      }
      onClose()
    } catch (err) {
      toast.error(t('Save failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t('Edit plan') : t('New membership plan')}
      subtitle={t('Define pricing, duration, and session rules')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="plan-form" loading={busy}>
            {isEdit ? t('Save changes') : t('Create plan')}
          </Button>
        </>
      }
    >
      <form id="plan-form" onSubmit={submit} className="space-y-4">
        <Field label={t('Plan name')} required>
          <Input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="Monthly Pro"
            required
          />
        </Field>
        <Field label={t('Description')}>
          <Textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder={t("What's included…")}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Price (USD)')} required>
            <Input
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => set('price', Number(e.target.value))}
              required
            />
          </Field>
          <Field label={t('Duration')}>
            <Select
              value={form.durationType}
              onChange={(e) => onDurationType(e.target.value as DurationType)}
            >
              {DURATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {form.durationType === 'custom' && (
          <Field label={t('Custom duration (days)')}>
            <Input
              type="number"
              min={1}
              value={form.durationDays}
              onChange={(e) => set('durationDays', Number(e.target.value))}
            />
          </Field>
        )}

        <div className="rounded-xl border border-line p-3">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="text-sm font-medium text-content">{t('Limit training sessions')}</span>
            <input
              type="checkbox"
              checked={form.hasSessions}
              onChange={(e) => set('hasSessions', e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]"
            />
          </label>
          {form.hasSessions && (
            <div className="mt-3">
              <Field label={t('Session count')}>
                <Input
                  type="number"
                  min={1}
                  value={form.sessionCount}
                  onChange={(e) => set('sessionCount', Number(e.target.value))}
                />
              </Field>
            </div>
          )}
        </div>

        <Field label={t('Accent color')}>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set('color', c)}
                className={cn(
                  'h-8 w-8 rounded-full ring-2 ring-offset-2 ring-offset-surface transition',
                  form.color === c ? 'ring-content' : 'ring-transparent',
                )}
                style={{ background: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line p-3">
            <span className="text-sm font-medium text-content">{t('Quick check-in default')}</span>
            <input
              type="checkbox"
              checked={form.isQuickCheckin}
              onChange={(e) => set('isQuickCheckin', e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line p-3">
            <span className="text-sm font-medium text-content">{t('Active')}</span>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => set('active', e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]"
            />
          </label>
        </div>
      </form>
    </Modal>
  )
}
