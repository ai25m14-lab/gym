import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, UserPlus, Zap, Users } from 'lucide-react'
import { useScopedData } from '@/data/useScopedData'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { withStatus, formatMoney } from '@/domain/helpers'
import type { MemberStatus } from '@/domain/types'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Field'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { QuickRegisterModal, MemberFormModal } from './members/MemberModals'
import { cn } from '@/lib/cn'

type Filter = 'all' | MemberStatus | 'archive'

export default function Members({ initialFilter = 'all' }: { initialFilter?: Filter }) {
  const { members, subscriptions, plans, loading } = useScopedData()
  const { branches: allBranches, selectedBranchId } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>(initialFilter)
  const [quickOpen, setQuickOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const enriched = useMemo(
    () => members.map((m) => withStatus(m, subscriptions, plans)),
    [members, subscriptions, plans],
  )

  const live = useMemo(() => enriched.filter((m) => !m.archived), [enriched])

  const counts = useMemo(
    () => ({
      all: live.length,
      active: live.filter((m) => m.status === 'active').length,
      paused: live.filter((m) => m.status === 'paused').length,
      expired: live.filter((m) => m.status === 'expired').length,
      archive: enriched.filter((m) => m.archived).length,
    }),
    [live, enriched],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = filter === 'archive' ? enriched.filter((m) => m.archived) : live
    return base
      .filter((m) => (filter === 'all' || filter === 'archive' ? true : m.status === filter))
      .filter((m) =>
        q
          ? m.fullName.toLowerCase().includes(q) ||
            m.phone.toLowerCase().includes(q) ||
            (m.rfidCard ?? '').toLowerCase().includes(q)
          : true,
      )
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
  }, [enriched, live, filter, query])

  const branchName = (id: string) => allBranches.find((b) => b.id === id)?.name ?? '—'
  const showBranchCol = selectedBranchId === 'all' && allBranches.length > 1

  if (loading) return <PageLoader />

  const tabs: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'paused', label: 'Paused' },
    { key: 'expired', label: 'Expired' },
    { key: 'archive', label: 'Archive' },
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('Member directory')}
        description={t('{active} active athletes · {archived} archived', {
          active: counts.all,
          archived: counts.archive,
        })}
        actions={
          <>
            <Button variant="outline" onClick={() => setFormOpen(true)}>
              <UserPlus size={16} /> {t('New member')}
            </Button>
            <Button onClick={() => setQuickOpen(true)}>
              <Zap size={16} /> {t('Quick register')}
            </Button>
          </>
        }
      />

      <div className="card overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute start-3 top-3 text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search by name, phone, or card…')}
              className="ps-9"
            />
          </div>
          <div className="inline-flex flex-wrap rounded-xl border border-line bg-surface-2/60 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                  filter === tab.key
                    ? 'bg-surface text-content shadow-soft'
                    : 'text-muted hover:text-content',
                )}
              >
                {t(tab.label)}
                <span className="ms-1.5 text-xs text-muted">{counts[tab.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title={t('No members found')}
            description={t('Try a different search or add a new member.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-start text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">{t('Member')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Plan')}</th>
                  {showBranchCol && <th className="px-4 py-3 font-semibold">{t('Branch')}</th>}
                  <th className="px-4 py-3 font-semibold">{t('Balance')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Remaining')}</th>
                  <th className="px-4 py-3 font-semibold">{t('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => navigate(`/members/${m.id}`)}
                    className="cursor-pointer border-b border-line/60 transition hover:bg-surface-2/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                        <div>
                          <p className="flex items-center gap-2 font-semibold text-content">
                            {m.fullName}
                            {!m.active && !m.archived && <Badge tone="danger">{t('Disabled')}</Badge>}
                            {m.archived && <Badge tone="neutral">{t('Archived')}</Badge>}
                          </p>
                          <p className="text-xs text-muted">{m.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{m.planName ?? '—'}</td>
                    {showBranchCol && (
                      <td className="px-4 py-3 text-muted">{branchName(m.branchId)}</td>
                    )}
                    <td className="px-4 py-3 text-muted">
                      {m.walletBalance > 0 ? (
                        <span className="font-medium text-content">{formatMoney(m.walletBalance)}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {m.daysRemaining !== null ? (
                        <span className="font-medium text-content">{m.daysRemaining}d</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <QuickRegisterModal open={quickOpen} onClose={() => setQuickOpen(false)} />
      <MemberFormModal open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}
