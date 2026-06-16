import { useMemo, useState } from 'react'
import { Plus, Banknote, Trash2, TrendingDown, Tag } from 'lucide-react'
import { isWithinInterval, parseISO, startOfMonth } from 'date-fns'
import { api } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import type { ExpenseCategory } from '@/domain/types'
import { formatMoney, formatDate } from '@/domain/helpers'
import { EXPENSE_CATEGORY_LABELS } from '@/domain/labels'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { DonutChart } from '@/components/charts/Charts'
import { useToast } from '@/components/ui/Toast'
import { format } from 'date-fns'

const PALETTE = ['#6366f1', '#a855f7', '#34d399', '#f59e0b', '#f43f5e', '#38bdf8', '#22c55e', '#94a3b8']

export default function Expenses() {
  const { expenses, loading } = useScopedData()
  const { branches, can } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const monthExpenses = useMemo(
    () =>
      expenses.filter((e) =>
        isWithinInterval(parseISO(e.date), { start: startOfMonth(new Date()), end: new Date() }),
      ),
    [expenses],
  )
  const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0)
  const allTotal = expenses.reduce((s, e) => s + e.amount, 0)

  const byCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>()
    expenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount))
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([cat, value], i) => ({
        label: t(EXPENSE_CATEGORY_LABELS[cat]),
        value,
        color: PALETTE[i % PALETTE.length],
      }))
  }, [expenses, t])

  const topCategory = byCategory[0]?.label ?? '—'

  async function remove() {
    if (!deleting) return
    setBusy(true)
    try {
      await api.deleteExpense(deleting)
      toast.success(t('Expense deleted'))
      setDeleting(null)
    } catch (e) {
      toast.error(t('Delete failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title={t('Expenses')}
        description={t('Track and categorise gym spending.')}
        actions={
          can('expenses') ? (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} /> {t('New expense')}
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={t('This month')} value={formatMoney(monthTotal)} icon={TrendingDown} tone="danger" />
        <StatCard label={t('All-time recorded')} value={formatMoney(allTotal)} icon={Banknote} tone="warning" />
        <StatCard label={t('Top category')} value={topCategory} icon={Tag} tone="accent" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-0">
          <div className="p-5">
            <CardHeader title={t('Recent expenses')} icon={<Banknote size={16} />} />
          </div>
          {expenses.length === 0 ? (
            <EmptyState icon={<Banknote size={22} />} title={t('No expenses logged yet')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-start text-sm">
                <thead>
                  <tr className="border-y border-line text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">{t('Category')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Note')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Date')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Amount')}</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr key={e.id} className="border-b border-line/50">
                      <td className="px-5 py-3">
                        <Badge tone="neutral">{t(EXPENSE_CATEGORY_LABELS[e.category])}</Badge>
                      </td>
                      <td className="px-5 py-3 text-muted">{e.note || '—'}</td>
                      <td className="px-5 py-3 text-muted">{formatDate(e.date)}</td>
                      <td className="px-5 py-3 font-semibold text-content">{formatMoney(e.amount)}</td>
                      <td className="px-5 py-3 text-right">
                        {can('expenses') && (
                          <button
                            onClick={() => setDeleting(e.id)}
                            className="text-muted transition hover:text-danger"
                            aria-label="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title={t('By category')} icon={<Tag size={16} />} />
          {byCategory.length > 0 ? (
            <div className="grid place-items-center py-2">
              <DonutChart data={byCategory} />
            </div>
          ) : (
            <EmptyState title={t('No data')} />
          )}
        </Card>
      </div>

      <ExpenseModal open={open} onClose={() => setOpen(false)} branches={branches} />

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={t('Delete expense?')}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              {t('Cancel')}
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              {t('Delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{t('This permanently removes the expense record.')}</p>
      </Modal>
    </div>
  )
}

function ExpenseModal({
  open,
  onClose,
  branches,
}: {
  open: boolean
  onClose: () => void
  branches: { id: string; name: string }[]
}) {
  const toast = useToast()
  const { t } = useI18n()
  const [category, setCategory] = useState<ExpenseCategory>('utilities')
  const [amount, setAmount] = useState(0)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (amount <= 0) return
    setBusy(true)
    try {
      await api.createExpense({ category, amount, note: note.trim(), date, branchId: branchId || null })
      toast.success(t('Expense recorded'))
      setAmount(0)
      setNote('')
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
      title={t('New expense')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="expense-form" loading={busy} disabled={amount <= 0}>
            {t('New expense')}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Category')}>
            <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {t(v)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('Amount (USD)')} required>
            <Input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
          </Field>
          <Field label={t('Date')}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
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
        <Field label={t('Note')}>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('What was this for?')} />
        </Field>
      </form>
    </Modal>
  )
}
