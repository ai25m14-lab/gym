import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Phone,
  CreditCard,
  Cake,
  Building2,
  Pencil,
  Trash2,
  PlayCircle,
  PauseCircle,
  RefreshCw,
  Copy,
  HeartPulse,
  StickyNote,
  Ticket,
  Power,
  Wallet,
  Archive,
  ArchiveRestore,
  RotateCcw,
  Scale,
  User as UserIcon,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useData } from '@/data/DataProvider'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import {
  daysRemaining,
  formatDate,
  formatDateTime,
  formatMoney,
  subscriptionStatus,
} from '@/domain/helpers'
import { Card, CardHeader } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { MemberFormModal } from './members/MemberModals'
import { AssignPlanModal } from './members/AssignPlanModal'

export default function MemberProfile() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const { members, subscriptions, plans, checkIns, loading } = useData()
  const { can, branches } = useAuth()
  const { t } = useI18n()

  const [editOpen, setEditOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const member = members.find((m) => m.id === id)
  const mySubs = useMemo(
    () =>
      subscriptions
        .filter((s) => s.memberId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [subscriptions, id],
  )
  const myCheckIns = useMemo(
    () => checkIns.filter((c) => c.memberId === id).slice(0, 12),
    [checkIns, id],
  )

  if (loading) return <PageLoader />
  if (!member)
    return (
      <EmptyState
        title={t('Member not found')}
        action={
          <Button variant="outline" onClick={() => navigate('/members')}>
            {t('Back to directory')}
          </Button>
        }
      />
    )

  const current = mySubs.find((s) => subscriptionStatus(s) !== 'expired') ?? mySubs[0] ?? null
  const planOf = (planId: string) => plans.find((p) => p.id === planId)
  const branchName = branches.find((b) => b.id === member.branchId)?.name ?? '—'

  async function togglePause() {
    if (!current) return
    setBusy(true)
    try {
      if (current.status === 'paused') {
        await api.resumeSubscription(current.id)
        toast.success(t('Subscription resumed'), t('Paused days were credited back.'))
      } else {
        await api.pauseSubscription(current.id)
        toast.info(t('Subscription paused'))
      }
    } catch (e) {
      toast.error(t('Action failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  async function redeem(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    try {
      await api.redeemCode(code)
      toast.success(t('Code redeemed'), t('Subscription extended.'))
      setCode('')
    } catch (err) {
      toast.error(t('Invalid code'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await api.deleteMember(member!.id)
      toast.success(t('Member deleted'))
      navigate('/members')
    } catch (e) {
      toast.error(t('Delete failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
      setDeleteOpen(false)
    }
  }

  function copyCode(value: string) {
    navigator.clipboard?.writeText(value)
    toast.success(t('Code copied'))
  }

  async function toggleActive() {
    if (!member) return
    setBusy(true)
    try {
      await api.setMemberActive(member.id, !member.active)
      toast.success(member.active ? t('Account deactivated') : t('Account reactivated'))
    } catch (e) {
      toast.error(t('Action failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  async function toggleArchive() {
    if (!member) return
    setBusy(true)
    try {
      await api.setMemberArchived(member.id, !member.archived)
      toast.success(member.archived ? t('Member restored') : t('Member archived'))
    } catch (e) {
      toast.error(t('Action failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  async function resetBalance() {
    if (!member) return
    setBusy(true)
    try {
      await api.resetMemberBalance(member.id)
      toast.success(t('Balance cleared'))
    } catch (e) {
      toast.error(t('Action failed'), e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  const status = current ? subscriptionStatus(current) : 'expired'

  return (
    <div className="animate-fade-in space-y-6">
      <button
        onClick={() => navigate('/members')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-content"
      >
        <ArrowLeft size={16} className="rtl:rotate-180" /> {t('Back to directory')}
      </button>

      {/* Header */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-24 bg-brand-gradient opacity-10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={member.fullName} src={member.photoUrl} size="xl" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-content">{member.fullName}</h2>
              <StatusBadge status={status} />
              {!member.active && <Badge tone="danger">{t('Deactivated')}</Badge>}
              {member.archived && <Badge tone="neutral">{t('Archived')}</Badge>}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Phone size={14} /> {member.phone}
              </span>
              {member.rfidCard && (
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard size={14} /> {member.rfidCard}
                </span>
              )}
              {member.age != null && (
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon size={14} /> {member.age} {t('yrs')}
                </span>
              )}
              {member.weight != null && (
                <span className="inline-flex items-center gap-1.5">
                  <Scale size={14} /> {member.weight} {t('kg')}
                </span>
              )}
              {member.dob && (
                <span className="inline-flex items-center gap-1.5">
                  <Cake size={14} /> {formatDate(member.dob)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Wallet size={14} /> {formatMoney(member.walletBalance)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 size={14} /> {branchName}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil size={15} /> {t('Edit')}
            </Button>
            {can('subscriptions') && (
              <Button onClick={() => setAssignOpen(true)}>
                <RefreshCw size={15} /> {current ? t('Renew') : t('Assign plan')}
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: subscription + actions */}
        <div className="space-y-6 lg:col-span-2">
          {/* Current subscription */}
          <Card>
            <CardHeader title={t('Current membership')} icon={<Ticket size={16} />} />
            {current ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 p-4">
                  <div>
                    <p className="text-lg font-bold text-content">
                      {planOf(current.planId)?.name ?? t('Plan')}
                    </p>
                    <p className="text-sm text-muted">
                      {formatDate(current.startDate)} → {formatDate(current.endDate)}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-2xl font-extrabold text-primary">
                      {status === 'expired' ? 0 : daysRemaining(current)}
                      <span className="text-sm font-medium text-muted"> {t('days left')}</span>
                    </p>
                    {current.sessionsTotal != null && (
                      <p className="text-xs text-muted">
                        {t('{used}/{total} sessions used', {
                          used: current.sessionsUsed,
                          total: current.sessionsTotal,
                        })}
                      </p>
                    )}
                  </div>
                </div>

                {/* Transfer code */}
                <div className="flex items-center justify-between rounded-xl border border-dashed border-line p-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {t('Transfer / extension code')}
                    </p>
                    <p className="font-mono text-sm font-bold text-content">{current.code}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => copyCode(current.code)}>
                    <Copy size={14} /> {t('Copy')}
                  </Button>
                </div>

                {can('subscriptions') && status !== 'expired' && (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={togglePause} loading={busy}>
                      {current.status === 'paused' ? (
                        <>
                          <PlayCircle size={15} /> {t('Resume')}
                        </>
                      ) : (
                        <>
                          <PauseCircle size={15} /> {t('Pause')}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                title={t('No subscription')}
                description={t('Assign a plan to activate this member.')}
                action={
                  can('subscriptions') ? (
                    <Button onClick={() => setAssignOpen(true)}>{t('Assign plan')}</Button>
                  ) : undefined
                }
              />
            )}
          </Card>

          {/* Redeem code */}
          {can('subscriptions') && (
            <Card>
              <CardHeader
                title={t('Redeem subscription code')}
                subtitle={t('Apply a transfer or extension code')}
                icon={<Ticket size={16} />}
              />
              <form onSubmit={redeem} className="flex gap-2">
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="PX-XXXX-XXXX"
                  className="font-mono uppercase"
                />
                <Button type="submit" loading={busy} disabled={!code.trim()}>
                  {t('Redeem')}
                </Button>
              </form>
            </Card>
          )}

          {/* Subscription history */}
          <Card>
            <CardHeader title={t('Subscription history')} />
            {mySubs.length === 0 ? (
              <EmptyState title={t('No subscriptions yet')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-start text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                      <th className="py-2 font-semibold">{t('Plan')}</th>
                      <th className="py-2 font-semibold">{t('Period')}</th>
                      <th className="py-2 font-semibold">{t('Paid')}</th>
                      <th className="py-2 font-semibold">{t('Status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySubs.map((s) => (
                      <tr key={s.id} className="border-b border-line/50">
                        <td className="py-2.5 font-medium text-content">
                          {planOf(s.planId)?.name ?? '—'}
                        </td>
                        <td className="py-2.5 text-muted">
                          {formatDate(s.startDate)} → {formatDate(s.endDate)}
                        </td>
                        <td className="py-2.5 text-muted">{formatMoney(s.pricePaid)}</td>
                        <td className="py-2.5">
                          <StatusBadge status={subscriptionStatus(s)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right: notes + history */}
        <div className="space-y-6">
          <Card>
            <CardHeader title={t('Notes')} icon={<StickyNote size={16} />} />
            <div className="space-y-3 text-sm">
              <div>
                <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <HeartPulse size={13} /> {t('Medical')}
                </p>
                <p className="text-content">{member.medicalNotes || '—'}</p>
              </div>
              <div className="border-t border-line pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                  {t('General')}
                </p>
                <p className="text-content">{member.generalNotes || '—'}</p>
              </div>
              {member.phone2 && (
                <div className="border-t border-line pt-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                    {t('Secondary phone')}
                  </p>
                  <p className="text-content">{member.phone2}</p>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t('Recent check-ins')} />
            {myCheckIns.length === 0 ? (
              <EmptyState title={t('No check-ins')} />
            ) : (
              <ul className="space-y-2 text-sm">
                {myCheckIns.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{formatDateTime(c.timestamp)}</span>
                    <Badge tone={c.status === 'granted' ? 'success' : 'danger'}>{t(c.gate)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {can('members') && (
            <Card>
              <CardHeader title={t('Account actions')} icon={<Power size={16} />} />
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" onClick={toggleActive} loading={busy}>
                  <Power size={15} />
                  {member.active ? t('Deactivate account') : t('Reactivate account')}
                </Button>
                {can('finance') && (
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={resetBalance}
                    loading={busy}
                    disabled={member.walletBalance === 0}
                  >
                    <RotateCcw size={15} />
                    {t('Reset / clear balance')}
                  </Button>
                )}
                <Button variant="outline" className="w-full justify-start" onClick={toggleArchive} loading={busy}>
                  {member.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  {member.archived ? t('Restore from archive') : t('Archive member')}
                </Button>
                {can('settings') && (
                  <Button variant="danger" className="w-full justify-start" onClick={() => setDeleteOpen(true)}>
                    <Trash2 size={15} /> {t('Delete member')}
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      <MemberFormModal open={editOpen} onClose={() => setEditOpen(false)} member={member} />
      <AssignPlanModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        memberId={member.id}
        memberName={member.fullName}
      />
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t('Delete member?')}
        subtitle={t('This permanently removes the member and their subscriptions.')}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              {t('Cancel')}
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              {t('Delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{t('Delete {name}? This cannot be undone.', { name: member.fullName })}</p>
      </Modal>
    </div>
  )
}
