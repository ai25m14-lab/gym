import { useMemo, useState } from 'react'
import {
  ScanLine,
  CheckCircle2,
  XCircle,
  Search,
  ShieldAlert,
  DoorOpen,
  CreditCard,
} from 'lucide-react'
import { api, type CheckInResult } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useI18n } from '@/i18n/I18nProvider'
import { withStatus, formatDateTime } from '@/domain/helpers'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { StatusBadge } from '@/components/ui/Badge'
import { Field, Input, Select } from '@/components/ui/Field'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'

const GATES = ['Main Turnstile', 'Side Gate', 'VIP Entrance']

export default function CheckIn() {
  const { members, subscriptions, plans, checkIns, loading } = useScopedData()
  const { t } = useI18n()
  const [rfid, setRfid] = useState('')
  const [gate, setGate] = useState(GATES[0])
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [deniedOnly, setDeniedOnly] = useState(false)

  const memberMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return members
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.rfidCard ?? '').toLowerCase().includes(q),
      )
      .slice(0, 5)
  }, [members, query])

  const log = useMemo(
    () => (deniedOnly ? checkIns.filter((c) => c.status === 'denied') : checkIns).slice(0, 25),
    [checkIns, deniedOnly],
  )

  async function scan(args: { rfid?: string; memberId?: string }) {
    setBusy(true)
    try {
      const res = await api.checkIn({ ...args, gate })
      setResult(res)
    } finally {
      setBusy(false)
      setRfid('')
      setQuery('')
    }
  }

  if (loading) return <PageLoader />

  const resultMember = result?.member
    ? withStatus(result.member, subscriptions, plans)
    : null

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('Check-in & access control')}
        description={t('Scan cards, verify access, and monitor the gate in real time.')}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Console */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title={t('Gate scanner')} icon={<ScanLine size={16} />} />
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (rfid.trim()) scan({ rfid: rfid.trim() })
              }}
              className="space-y-3"
            >
              <Field label={t('Gate')}>
                <Select value={gate} onChange={(e) => setGate(e.target.value)}>
                  {GATES.map((g) => (
                    <option key={g} value={g}>
                      {t(g)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('Scan / enter card number')}>
                <div className="relative">
                  <CreditCard
                    size={16}
                    className="pointer-events-none absolute start-3 top-3 text-muted"
                  />
                  <Input
                    autoFocus
                    value={rfid}
                    onChange={(e) => setRfid(e.target.value)}
                    placeholder={t('Tap card or type RF…')}
                    className="ps-9 font-mono"
                  />
                </div>
              </Field>
              <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!rfid.trim()}>
                <DoorOpen size={18} /> {t('Verify access')}
              </Button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" /> {t('or find a member')}{' '}
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="relative">
              <Search size={16} className="pointer-events-none absolute start-3 top-3 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search name or phone…')}
                className="ps-9"
              />
              {memberMatches.length > 0 && (
                <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                  {memberMatches.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => scan({ memberId: m.id })}
                      className="flex w-full items-center gap-3 px-3 py-2 text-start transition hover:bg-surface-2"
                    >
                      <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-content">{m.fullName}</p>
                        <p className="text-xs text-muted">{m.phone}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Result */}
          {result && (
            <div
              className={cn(
                'animate-scale-in rounded-2xl border p-6 text-center',
                result.status === 'granted'
                  ? 'border-success/40 bg-success/10'
                  : 'border-danger/40 bg-danger/10',
              )}
            >
              <div
                className={cn(
                  'mx-auto grid h-16 w-16 place-items-center rounded-full',
                  result.status === 'granted'
                    ? 'bg-success/20 text-success animate-pulse-ring'
                    : 'bg-danger/20 text-danger',
                )}
              >
                {result.status === 'granted' ? <CheckCircle2 size={34} /> : <XCircle size={34} />}
              </div>
              <p
                className={cn(
                  'mt-3 text-lg font-bold',
                  result.status === 'granted' ? 'text-success' : 'text-danger',
                )}
              >
                {result.status === 'granted' ? t('Access granted') : t('Access denied')}
              </p>
              {resultMember ? (
                <div className="mt-3 flex items-center justify-center gap-3">
                  <Avatar name={resultMember.fullName} src={resultMember.photoUrl} size="md" />
                  <div className="text-start">
                    <p className="font-semibold text-content">{resultMember.fullName}</p>
                    <p className="text-xs text-muted">
                      {resultMember.planName ?? t('No plan')}
                      {resultMember.daysRemaining !== null &&
                        ` · ${t('{days}d left', { days: resultMember.daysRemaining })}`}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-danger">
                  <ShieldAlert size={15} /> {t('Unauthorized access attempt')}
                </p>
              )}
              {result.reason && <p className="mt-2 text-sm text-muted">{t(result.reason)}</p>}
            </div>
          )}
        </div>

        {/* Live log */}
        <Card className="lg:col-span-3">
          <CardHeader
            title={t('Live access log')}
            subtitle={t('Real-time gate activity')}
            icon={<ScanLine size={16} />}
            action={
              <button
                onClick={() => setDeniedOnly((v) => !v)}
                className={cn(
                  'chip transition',
                  deniedOnly ? 'bg-danger/15 text-danger' : 'bg-surface-2 text-muted',
                )}
              >
                <ShieldAlert size={13} /> {t('Denied only')}
              </button>
            }
          />
          {log.length === 0 ? (
            <EmptyState icon={<ScanLine size={22} />} title={t('No gate activity yet')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-start text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th className="py-2.5 font-semibold">{t('Member')}</th>
                    <th className="py-2.5 font-semibold">{t('Gate')}</th>
                    <th className="py-2.5 font-semibold">{t('Time')}</th>
                    <th className="py-2.5 font-semibold">{t('Result')}</th>
                  </tr>
                </thead>
                <tbody>
                  {log.map((c) => {
                    const member = members.find((m) => m.id === c.memberId)
                    return (
                      <tr
                        key={c.id}
                        className={cn(
                          'border-b border-line/50',
                          c.status === 'denied' && 'bg-danger/[0.04]',
                        )}
                      >
                        <td className="py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              name={member?.fullName ?? 'Unknown'}
                              src={member?.photoUrl}
                              size="sm"
                            />
                            <div>
                              <p className="font-medium text-content">
                                {member?.fullName ?? t('Unknown card')}
                              </p>
                              {c.reason && <p className="text-xs text-danger">{t(c.reason)}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 text-muted">{t(c.gate)}</td>
                        <td className="py-2.5 text-muted">{formatDateTime(c.timestamp)}</td>
                        <td className="py-2.5">
                          <StatusBadge status={c.status} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
