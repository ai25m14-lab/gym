import { useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { Zap } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/auth/AuthProvider'
import { useData } from '@/data/DataProvider'
import { useI18n } from '@/i18n/I18nProvider'
import type { Gender, PaymentMethod, Member } from '@/domain/types'
import { durationLabel, formatMoney } from '@/domain/helpers'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Avatar } from '@/components/ui/Avatar'
import { useToast } from '@/components/ui/Toast'

function useDefaultBranch() {
  const { session, branches } = useAuth()
  return session?.user.branchId ?? branches[0]?.id ?? ''
}

/* ---------------- Quick register ---------------- */
export function QuickRegisterModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { branches } = useAuth()
  const { plans } = useData()
  const { t } = useI18n()
  const toast = useToast()
  const defaultBranch = useDefaultBranch()
  const activePlans = plans.filter((p) => p.active)
  const quickPlan = activePlans.find((p) => p.isQuickCheckin) ?? activePlans[0]

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [planId, setPlanId] = useState(quickPlan?.id ?? '')
  const [branchId, setBranchId] = useState(defaultBranch)
  const [busy, setBusy] = useState(false)

  const plan = activePlans.find((p) => p.id === planId) ?? quickPlan

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!phone.trim() || !plan) return
    setBusy(true)
    try {
      const member = await api.createMember({
        fullName: fullName.trim() || `Member ${phone.slice(-4)}`,
        phone: phone.trim(),
        photoUrl: photoUrl.trim() || null,
        branchId,
      })
      await api.createSubscription({
        memberId: member.id,
        planId: plan.id,
        startDate: format(new Date(), 'yyyy-MM-dd'),
        pricePaid: plan.price,
        discount: 0,
        paymentMethod: 'cash',
      })
      toast.success(t('Member onboarded'), `${member.fullName} · ${plan.name}`)
      reset()
      onClose()
    } catch (err) {
      toast.error(t('Quick register failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    setFullName('')
    setPhone('')
    setPhotoUrl('')
    setPlanId(quickPlan?.id ?? '')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <Zap size={16} className="text-primary" /> {t('Quick check-in registration')}
        </span>
      }
      subtitle={t('Onboard a walk-in in seconds — phone, photo, plan.')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="quick-reg" loading={busy} disabled={!phone.trim() || !plan}>
            {t('Register · {price}', { price: plan ? formatMoney(plan.price) : '—' })}
          </Button>
        </>
      }
    >
      <form id="quick-reg" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={fullName || phone || 'New'} src={photoUrl || null} size="xl" />
          <Field label={t('Photo URL (optional)')} className="flex-1">
            <Input
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://…"
            />
          </Field>
        </div>
        <Field label={t('Phone')} required>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+964 7xx xxx xxxx"
            required
          />
        </Field>
        <Field label={t('Name (optional)')}>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('Full name')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Plan')} required>
            <Select value={plan?.id ?? ''} onChange={(e) => setPlanId(e.target.value)}>
              {activePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {t(durationLabel(p.durationType, p.durationDays))}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('Branch')}>
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- Full onboarding / edit ---------------- */
export function MemberFormModal({
  open,
  onClose,
  member,
}: {
  open: boolean
  onClose: () => void
  member?: Member
}) {
  const { branches } = useAuth()
  const { plans } = useData()
  const { t } = useI18n()
  const toast = useToast()
  const defaultBranch = useDefaultBranch()
  const isEdit = !!member
  const activePlans = plans.filter((p) => p.active)

  const [form, setForm] = useState({
    fullName: member?.fullName ?? '',
    phone: member?.phone ?? '',
    phone2: member?.phone2 ?? '',
    rfidCard: member?.rfidCard ?? '',
    dob: member?.dob ? member.dob.slice(0, 10) : '',
    age: member?.age != null ? String(member.age) : '',
    weight: member?.weight != null ? String(member.weight) : '',
    gender: (member?.gender ?? '') as Gender | '',
    branchId: member?.branchId ?? defaultBranch,
    photoUrl: member?.photoUrl ?? '',
    medicalNotes: member?.medicalNotes ?? '',
    generalNotes: member?.generalNotes ?? '',
  })

  // Inline subscription (creation only).
  const computeEnd = (planId: string, start: string) => {
    const p = activePlans.find((x) => x.id === planId)
    if (!p || !start) return ''
    return format(addDays(parseISO(start), p.durationDays), 'yyyy-MM-dd')
  }
  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const initialPlan = activePlans[0]?.id ?? ''
  const [sub, setSub] = useState({
    planId: initialPlan,
    start: todayStr,
    end: computeEnd(initialPlan, todayStr),
    paymentMethod: 'cash' as PaymentMethod,
  })
  const subPlan = activePlans.find((p) => p.id === sub.planId)

  const [busy, setBusy] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  function onSubPlan(planId: string) {
    setSub((s) => ({ ...s, planId, end: computeEnd(planId, s.start) }))
  }
  function onSubStart(start: string) {
    setSub((s) => ({ ...s, start, end: computeEnd(s.planId, start) }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.fullName.trim() || !form.phone.trim()) return
    setBusy(true)
    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      phone2: form.phone2.trim() || null,
      rfidCard: form.rfidCard.trim() || null,
      dob: form.dob || null,
      age: form.age ? Number(form.age) : null,
      weight: form.weight ? Number(form.weight) : null,
      gender: (form.gender || null) as Gender | null,
      branchId: form.branchId,
      photoUrl: form.photoUrl.trim() || null,
      medicalNotes: form.medicalNotes.trim() || null,
      generalNotes: form.generalNotes.trim() || null,
    }
    try {
      if (isEdit && member) {
        await api.updateMember(member.id, payload)
        toast.success(t('Member updated'))
      } else {
        const created = await api.createMember(payload)
        if (sub.planId && subPlan) {
          await api.createSubscription({
            memberId: created.id,
            planId: sub.planId,
            startDate: sub.start,
            endDate: sub.end || undefined,
            pricePaid: subPlan.price,
            discount: 0,
            paymentMethod: sub.paymentMethod,
          })
        }
        toast.success(
          t('Member created'),
          sub.planId && subPlan ? t('Subscribed to {name}', { name: subPlan.name }) : undefined,
        )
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
      size="lg"
      title={isEdit ? t('Edit member') : t('New member')}
      subtitle={t('Full onboarding profile')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="member-form" loading={busy}>
            {isEdit ? t('Save changes') : t('Create member')}
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={form.fullName || 'New'} src={form.photoUrl || null} size="xl" />
          <Field label={t('Photo URL')} className="flex-1">
            <Input
              value={form.photoUrl}
              onChange={(e) => set('photoUrl', e.target.value)}
              placeholder="https://…"
            />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('Full name')} required>
            <Input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required />
          </Field>
          <Field label={t('RFID / Smart card')}>
            <Input
              value={form.rfidCard}
              onChange={(e) => set('rfidCard', e.target.value)}
              placeholder="RF100023"
            />
          </Field>
          <Field label={t('Phone')} required>
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} required />
          </Field>
          <Field label={t('Secondary phone')}>
            <Input value={form.phone2} onChange={(e) => set('phone2', e.target.value)} />
          </Field>
          <Field label={t('Age (years)')}>
            <Input
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => set('age', e.target.value)}
            />
          </Field>
          <Field label={t('Weight (kg)')}>
            <Input
              type="number"
              min={0}
              max={400}
              value={form.weight}
              onChange={(e) => set('weight', e.target.value)}
            />
          </Field>
          <Field label={t('Gender')}>
            <Select value={form.gender} onChange={(e) => set('gender', e.target.value as Gender | '')}>
              <option value="">—</option>
              <option value="male">{t('Male')}</option>
              <option value="female">{t('Female')}</option>
              <option value="other">{t('Other')}</option>
            </Select>
          </Field>
          <Field label={t('Date of birth')}>
            <Input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} />
          </Field>
          <Field label={t('Branch')} className="sm:col-span-2">
            <Select value={form.branchId} onChange={(e) => set('branchId', e.target.value)}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {/* Inline subscription on creation */}
        {!isEdit && (
          <div className="rounded-xl border border-line p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
              {t('Subscription type')}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={t('Subscription type')} className="sm:col-span-2">
                <Select value={sub.planId} onChange={(e) => onSubPlan(e.target.value)}>
                  <option value="">{t('— No subscription —')}</option>
                  {activePlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatMoney(p.price)} · {t(durationLabel(p.durationType, p.durationDays))}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('Start date')}>
                <Input
                  type="date"
                  value={sub.start}
                  onChange={(e) => onSubStart(e.target.value)}
                  disabled={!sub.planId}
                />
              </Field>
              <Field label={t('End date')}>
                <Input
                  type="date"
                  value={sub.end}
                  onChange={(e) => setSub((s) => ({ ...s, end: e.target.value }))}
                  disabled={!sub.planId}
                />
              </Field>
              <Field label={t('Payment method')} className="sm:col-span-2">
                <Select
                  value={sub.paymentMethod}
                  onChange={(e) =>
                    setSub((s) => ({ ...s, paymentMethod: e.target.value as PaymentMethod }))
                  }
                  disabled={!sub.planId}
                >
                  <option value="cash">{t('Cash')}</option>
                  <option value="card">{t('Card')}</option>
                  <option value="wallet">{t('Wallet balance')}</option>
                </Select>
              </Field>
            </div>
          </div>
        )}

        <Field label={t('Medical notes')}>
          <Textarea
            value={form.medicalNotes}
            onChange={(e) => set('medicalNotes', e.target.value)}
            placeholder={t('Injuries, conditions, allergies…')}
          />
        </Field>
        <Field label={t('General notes')}>
          <Textarea
            value={form.generalNotes}
            onChange={(e) => set('generalNotes', e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  )
}
