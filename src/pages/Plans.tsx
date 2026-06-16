import { useMemo, useState } from 'react'
import { Plus, Zap, Pencil, Trash2, Clock, Dumbbell, Layers, Star } from 'lucide-react'
import { api } from '@/lib/api'
import { useData } from '@/data/DataProvider'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { durationLabel, formatMoney, subscriptionStatus } from '@/domain/helpers'
import type { Plan } from '@/domain/types'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { PlanFormModal } from './plans/PlanFormModal'
import { cn } from '@/lib/cn'

export default function Plans() {
  const { plans, subscriptions, loading } = useData()
  const { can } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | undefined>()
  const [deleting, setDeleting] = useState<Plan | undefined>()
  const [busy, setBusy] = useState(false)

  const activeCountByPlan = useMemo(() => {
    const map = new Map<string, number>()
    subscriptions.forEach((s) => {
      if (subscriptionStatus(s) === 'active') map.set(s.planId, (map.get(s.planId) ?? 0) + 1)
    })
    return map
  }, [subscriptions])

  if (loading) return <PageLoader />

  async function setQuick(plan: Plan) {
    try {
      await api.setQuickCheckinPlan(plan.id)
      toast.success(t('Quick check-in plan set'), plan.name)
    } catch (e) {
      toast.error(t('Failed'), e instanceof Error ? e.message : undefined)
    }
  }

  async function remove() {
    if (!deleting) return
    setBusy(true)
    try {
      await api.deletePlan(deleting.id)
      toast.success(t('Plan deleted'))
      setDeleting(undefined)
    } catch (e) {
      toast.error(t('Delete failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  function openNew() {
    setEditing(undefined)
    setFormOpen(true)
  }
  function openEdit(p: Plan) {
    setEditing(p)
    setFormOpen(true)
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('Plans & pricing factory')}
        description={t('Build membership tiers, durations, and session packages.')}
        actions={
          can('plans') ? (
            <Button onClick={openNew}>
              <Plus size={16} /> {t('New plan')}
            </Button>
          ) : undefined
        }
      />

      {plans.length === 0 ? (
        <EmptyState
          icon={<Layers size={22} />}
          title={t('No plans yet')}
          description={t('Create your first membership plan to start onboarding members.')}
          action={can('plans') ? <Button onClick={openNew}>{t('Create plan')}</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className={cn(
                'card relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card',
                !p.active && 'opacity-60',
              )}
            >
              <div
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: p.color }}
                aria-hidden
              />
              <div className="flex items-start justify-between">
                <div
                  className="grid h-11 w-11 place-items-center rounded-xl text-white"
                  style={{ background: p.color }}
                >
                  <Dumbbell size={20} />
                </div>
                <div className="flex gap-1.5">
                  {p.isQuickCheckin && (
                    <Badge tone="primary">
                      <Zap size={12} /> {t('Quick')}
                    </Badge>
                  )}
                  {!p.active && <Badge tone="neutral">{t('Inactive')}</Badge>}
                </div>
              </div>

              <h3 className="mt-4 text-lg font-bold text-content">{p.name}</h3>
              {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}

              <div className="mt-4 flex items-end gap-1">
                <span className="text-3xl font-extrabold text-content">{formatMoney(p.price)}</span>
                <span className="mb-1 text-sm text-muted">
                  / {t(durationLabel(p.durationType, p.durationDays))}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} /> {t('{days} days', { days: p.durationDays })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Dumbbell size={13} />{' '}
                  {p.sessionCount != null
                    ? t('{count} sessions', { count: p.sessionCount })
                    : t('Unlimited')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Star size={13} /> {t('{count} active', { count: activeCountByPlan.get(p.id) ?? 0 })}
                </span>
              </div>

              {can('plans') && (
                <div className="mt-5 flex gap-2 border-t border-line pt-4">
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                    <Pencil size={14} /> {t('Edit')}
                  </Button>
                  {!p.isQuickCheckin && (
                    <Button variant="ghost" size="sm" onClick={() => setQuick(p)}>
                      <Zap size={14} /> {t('Set quick')}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto text-danger hover:bg-danger/10"
                    onClick={() => setDeleting(p)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <PlanFormModal open={formOpen} onClose={() => setFormOpen(false)} plan={editing} />

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        title={t('Delete plan?')}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(undefined)}>
              {t('Cancel')}
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              {t('Delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {t('Delete {name}? This cannot be undone.', { name: deleting?.name ?? '' })}
        </p>
      </Modal>
    </div>
  )
}
