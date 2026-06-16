import { useMemo, useState } from 'react'
import { Plus, Receipt, Trash2, ShoppingCart } from 'lucide-react'
import { api } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useI18n } from '@/i18n/I18nProvider'
import type { InvoiceItem, InvoiceKind, PaymentMethod } from '@/domain/types'
import { formatMoney, formatDateTime } from '@/domain/helpers'
import { INVOICE_KIND_LABELS, PAYMENT_METHOD_LABELS } from '@/domain/labels'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Field, Input, Select } from '@/components/ui/Field'
import { MemberPicker } from '@/components/MemberPicker'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import type { Member } from '@/domain/types'

const KIND_TONE: Record<InvoiceKind, 'primary' | 'success' | 'accent' | 'warning'> = {
  subscription: 'primary',
  pos: 'success',
  topup: 'accent',
  card_payment: 'warning',
}

type Filter = 'all' | InvoiceKind

export default function Invoices() {
  const { invoices, members, loading } = useScopedData()
  const { t } = useI18n()
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState(false)

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: invoices.length }
    invoices.forEach((i) => (c[i.kind] = (c[i.kind] ?? 0) + 1))
    return c
  }, [invoices])

  const filtered = useMemo(
    () => (filter === 'all' ? invoices : invoices.filter((i) => i.kind === filter)),
    [invoices, filter],
  )
  const total = filtered.reduce((s, i) => s + i.amount, 0)
  const memberName = (id: string | null) =>
    id ? (members.find((m) => m.id === id)?.fullName ?? t('Member')) : t('Walk-in')

  if (loading) return <PageLoader />

  const tabs: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'subscription', label: 'Subscriptions' },
    { key: 'pos', label: 'POS' },
    { key: 'topup', label: 'Top-ups' },
    { key: 'card_payment', label: 'Card' },
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('Invoices')}
        description={t('{count} documents · {total} total', {
          count: filtered.length,
          total: formatMoney(total),
        })}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} /> {t('New POS sale')}
          </Button>
        }
      />

      <div className="card overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <div className="inline-flex flex-wrap rounded-xl border border-line bg-surface-2/60 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                  filter === tab.key ? 'bg-surface text-content shadow-soft' : 'text-muted hover:text-content',
                )}
              >
                {t(tab.label)}
                <span className="ms-1.5 text-xs text-muted">{counts[tab.key] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<Receipt size={22} />} title={t('No invoices')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-start text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">{t('Type')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Member')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Details')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Method')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Date')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Amount')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.id} className="border-b border-line/50">
                    <td className="px-4 py-3">
                      <Badge tone={KIND_TONE[inv.kind]}>{t(INVOICE_KIND_LABELS[inv.kind])}</Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-content">{memberName(inv.memberId)}</td>
                    <td className="px-4 py-3 text-muted">
                      {inv.items.length > 0
                        ? inv.items.map((it) => `${it.qty}× ${it.name}`).join(', ')
                        : inv.note || '—'}
                    </td>
                    <td className="px-4 py-3 text-muted">{t(PAYMENT_METHOD_LABELS[inv.paymentMethod])}</td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(inv.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold text-content">{formatMoney(inv.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PosSaleModal open={open} onClose={() => setOpen(false)} members={members} />
    </div>
  )
}

function PosSaleModal({
  open,
  onClose,
  members,
}: {
  open: boolean
  onClose: () => void
  members: Member[]
}) {
  const toast = useToast()
  const { t } = useI18n()
  const [member, setMember] = useState<Member | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [items, setItems] = useState<InvoiceItem[]>([{ name: '', qty: 1, unitPrice: 0 }])
  const [busy, setBusy] = useState(false)

  const total = items.reduce((s, it) => s + it.qty * it.unitPrice, 0)
  const updateItem = (i: number, patch: Partial<InvoiceItem>) =>
    setItems((list) => list.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const clean = items.filter((it) => it.name.trim() && it.unitPrice >= 0)
    if (clean.length === 0 || total <= 0) {
      toast.error(t('Add at least one item'))
      return
    }
    setBusy(true)
    try {
      await api.createInvoice({
        kind: 'pos',
        memberId: member?.id ?? null,
        branchId: member?.branchId ?? null,
        items: clean,
        amount: total,
        paymentMethod,
      })
      toast.success(t('Sale recorded'), formatMoney(total))
      setItems([{ name: '', qty: 1, unitPrice: 0 }])
      setMember(null)
      onClose()
    } catch (err) {
      toast.error(t('Sale failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <ShoppingCart size={16} className="text-primary" /> {t('New POS sale')}
        </span>
      }
      subtitle={t('Sell supplements, drinks, or merchandise.')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="pos-form" loading={busy} disabled={total <= 0}>
            {t('Charge {total}', { total: formatMoney(total) })}
          </Button>
        </>
      }
    >
      <form id="pos-form" onSubmit={submit} className="space-y-4">
        <Field label={t('Member (optional)')}>
          <MemberPicker members={members} value={member} onChange={setMember} />
        </Field>

        <div>
          <p className="label">{t('Items')}</p>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={it.name}
                  onChange={(e) => updateItem(i, { name: e.target.value })}
                  placeholder={t('Product')}
                  className="flex-1"
                />
                <Input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => updateItem(i, { qty: Number(e.target.value) })}
                  className="w-16"
                  aria-label="Quantity"
                />
                <Input
                  type="number"
                  min={0}
                  value={it.unitPrice}
                  onChange={(e) => updateItem(i, { unitPrice: Number(e.target.value) })}
                  className="w-24"
                  aria-label="Unit price"
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems((list) => list.filter((_, idx) => idx !== i))}
                    className="grid w-9 place-items-center rounded-xl text-muted hover:text-danger"
                    aria-label="Remove item"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setItems((list) => [...list, { name: '', qty: 1, unitPrice: 0 }])}
            className="mt-2 text-sm font-semibold text-primary hover:underline"
          >
            {t('+ Add item')}
          </button>
        </div>

        <Field label={t('Payment method')}>
          <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
            <option value="cash">{t('Cash')}</option>
            <option value="card">{t('Card')}</option>
            <option value="wallet">{t('Wallet balance')}</option>
          </Select>
        </Field>

        <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
          <span className="font-semibold text-content">{t('Total')}</span>
          <span className="text-lg font-bold text-primary">{formatMoney(total)}</span>
        </div>
      </form>
    </Modal>
  )
}
