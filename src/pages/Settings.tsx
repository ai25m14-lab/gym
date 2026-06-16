import { useEffect, useState } from 'react'
import { Save, Building2, SlidersHorizontal, Bell, MapPin, X, Plus, AlertTriangle } from 'lucide-react'
import { api, USING_MOCK, MockApi } from '@/lib/api'
import { useData } from '@/data/DataProvider'
import { useAuth } from '@/auth/AuthProvider'
import type { GymSettings } from '@/domain/types'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'

const CURRENCIES = ['USD', 'IQD', 'EUR', 'AED', 'SAR', 'GBP']
const TIMEZONES = ['Asia/Baghdad', 'Asia/Dubai', 'Asia/Riyadh', 'Europe/London', 'UTC']

export default function Settings() {
  const { settings } = useData()
  const { session, branches } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState<GymSettings | null>(settings)
  const [busy, setBusy] = useState(false)
  const [newGate, setNewGate] = useState('')

  useEffect(() => {
    if (settings) setForm(settings)
  }, [settings])

  if (!form) return <PageLoader />

  const set = <K extends keyof GymSettings>(k: K, v: GymSettings[K]) =>
    setForm((f) => (f ? { ...f, [k]: v } : f))

  async function save() {
    if (!form) return
    setBusy(true)
    try {
      await api.updateSettings(form)
      toast.success('Settings saved')
    } catch (e) {
      toast.error('Save failed', e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  function resetDemo() {
    MockApi.reset()
    window.location.reload()
  }

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Settings"
        description="الإعدادات — gym profile and system preferences."
        actions={
          <Button onClick={save} loading={busy}>
            <Save size={16} /> Save changes
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Gym profile */}
        <Card>
          <CardHeader title="Gym profile" icon={<Building2 size={16} />} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Gym name" className="sm:col-span-2">
              <Input value={form.gymName} onChange={(e) => set('gymName', e.target.value)} />
            </Field>
            <Field label="Legal name">
              <Input value={form.legalName ?? ''} onChange={(e) => set('legalName', e.target.value)} />
            </Field>
            <Field label="Currency">
              <Select value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Phone">
              <Input value={form.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
            </Field>
            <Field label="Email">
              <Input value={form.email ?? ''} onChange={(e) => set('email', e.target.value)} />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <Input value={form.address ?? ''} onChange={(e) => set('address', e.target.value)} />
            </Field>
            <Field label="Timezone" className="sm:col-span-2">
              <Select value={form.timezone} onChange={(e) => set('timezone', e.target.value)}>
                {TIMEZONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader title="System preferences" icon={<SlidersHorizontal size={16} />} />
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry warning (days)" hint="Notify before a membership ends">
                <Input
                  type="number"
                  min={0}
                  value={form.expiryWarningDays}
                  onChange={(e) => set('expiryWarningDays', Number(e.target.value))}
                />
              </Field>
              <Field label="Churn threshold (days)" hint="Idle days before churn risk">
                <Input
                  type="number"
                  min={1}
                  value={form.churnThresholdDays}
                  onChange={(e) => set('churnThresholdDays', Number(e.target.value))}
                />
              </Field>
            </div>

            {/* Gates editor */}
            <div>
              <p className="label flex items-center gap-1.5">
                <MapPin size={13} /> Access gates
              </p>
              <div className="mb-2 flex flex-wrap gap-2">
                {form.gates.map((g) => (
                  <span key={g} className="chip bg-surface-2 text-content">
                    {g}
                    <button
                      onClick={() => set('gates', form.gates.filter((x) => x !== g))}
                      className="text-muted hover:text-danger"
                      aria-label={`Remove ${g}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newGate}
                  onChange={(e) => setNewGate(e.target.value)}
                  placeholder="Add a gate name…"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const g = newGate.trim()
                      if (g && !form.gates.includes(g)) set('gates', [...form.gates, g])
                      setNewGate('')
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const g = newGate.trim()
                    if (g && !form.gates.includes(g)) set('gates', [...form.gates, g])
                    setNewGate('')
                  }}
                >
                  <Plus size={15} /> Add
                </Button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line p-3">
              <span className="flex items-center gap-2 text-sm font-medium text-content">
                <Bell size={15} /> WhatsApp / Telegram notifications
                <Badge tone="neutral">Roadmap</Badge>
              </span>
              <input
                type="checkbox"
                checked={form.notificationsEnabled}
                onChange={(e) => set('notificationsEnabled', e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--primary))]"
              />
            </label>
          </div>
        </Card>
      </div>

      {/* Branches (read-only) */}
      <Card>
        <CardHeader title="Branches" subtitle="Locations in this organisation" icon={<Building2 size={16} />} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {branches.map((b) => (
            <div key={b.id} className="rounded-xl border border-line p-3">
              <p className="font-semibold text-content">{b.name}</p>
              {b.address && <p className="text-xs text-muted">{b.address}</p>}
              {b.phone && <p className="text-xs text-muted">{b.phone}</p>}
            </div>
          ))}
        </div>
      </Card>

      {/* Danger zone (demo only) */}
      {USING_MOCK && session?.user.role === 'super_admin' && (
        <Card className="border-danger/30">
          <CardHeader
            title="Danger zone"
            subtitle="Demo data controls"
            icon={<AlertTriangle size={16} className="text-danger" />}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Reset the demo database to its seeded state. This clears all local changes.
            </p>
            <Button variant="danger" onClick={resetDemo}>
              Reset demo data
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
