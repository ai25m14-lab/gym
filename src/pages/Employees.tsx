import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Plus, UserCog, Pencil, Trash2, Banknote, Users, CalendarCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { useScopedData } from '@/data/useScopedData'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import type { AttendanceStatus, Employee, EmployeeRole } from '@/domain/types'
import { formatMoney, formatDate } from '@/domain/helpers'
import { EMPLOYEE_ROLE_LABELS, ATTENDANCE_LABELS } from '@/domain/labels'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardHeader } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field, Input, Select } from '@/components/ui/Field'
import { EmptyState, PageLoader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'

const ATT_TONE: Record<AttendanceStatus, 'success' | 'danger' | 'warning' | 'primary'> = {
  present: 'success',
  absent: 'danger',
  leave: 'warning',
  remote: 'primary',
}

export default function Employees() {
  const { employees, attendance, loading } = useScopedData()
  const { branches, can } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | undefined>()
  const [deleting, setDeleting] = useState<Employee | undefined>()
  const [busy, setBusy] = useState(false)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayMap = useMemo(() => {
    const map = new Map<string, AttendanceStatus>()
    attendance.filter((a) => a.date === today).forEach((a) => map.set(a.employeeId, a.status))
    return map
  }, [attendance, today])

  const activeCount = employees.filter((e) => e.active).length
  const payroll = employees.filter((e) => e.active).reduce((s, e) => s + e.salary, 0)
  const presentToday = [...todayMap.values()].filter((s) => s === 'present').length
  const branchName = (id: string | null) =>
    id ? (branches.find((b) => b.id === id)?.name ?? '—') : t('All branches')

  async function mark(employeeId: string, status: AttendanceStatus) {
    try {
      await api.recordAttendance({
        employeeId,
        date: today,
        status,
        checkIn: status === 'present' ? format(new Date(), 'HH:mm') : null,
        checkOut: null,
        note: null,
      })
    } catch (e) {
      toast.error(t('Failed'), e instanceof Error ? e.message : undefined)
    }
  }

  async function remove() {
    if (!deleting) return
    setBusy(true)
    try {
      await api.deleteEmployee(deleting.id)
      toast.success(t('Employee removed'))
      setDeleting(undefined)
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
        title={t('Employees')}
        description={t('Staff, roles, salaries, and attendance.')}
        actions={
          can('employees') ? (
            <Button
              onClick={() => {
                setEditing(undefined)
                setFormOpen(true)
              }}
            >
              <Plus size={16} /> {t('New employee')}
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={t('Active staff')} value={activeCount} icon={Users} tone="primary" hint={t('{count} total', { count: employees.length })} />
        <StatCard label={t('Monthly payroll')} value={formatMoney(payroll)} icon={Banknote} tone="warning" />
        <StatCard label={t('Present today')} value={`${presentToday}/${employees.length}`} icon={CalendarCheck} tone="success" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Directory */}
        <Card className="lg:col-span-2 p-0">
          <div className="p-5">
            <CardHeader title={t('Staff directory')} icon={<UserCog size={16} />} />
          </div>
          {employees.length === 0 ? (
            <EmptyState icon={<UserCog size={22} />} title={t('No employees yet')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-start text-sm">
                <thead>
                  <tr className="border-y border-line text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">{t('Employee')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Role')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Branch')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Salary')}</th>
                    <th className="px-5 py-3 font-semibold">{t('Today')}</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((e) => (
                    <tr key={e.id} className="border-b border-line/50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={e.fullName} size="sm" />
                          <div>
                            <p className="font-semibold text-content">
                              {e.fullName}
                              {!e.active && <span className="ms-2 text-xs text-danger">{t('inactive')}</span>}
                            </p>
                            <p className="text-xs text-muted">{t('Since {date}', { date: formatDate(e.hireDate) })}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone="neutral">{t(EMPLOYEE_ROLE_LABELS[e.role])}</Badge>
                      </td>
                      <td className="px-5 py-3 text-muted">{branchName(e.branchId)}</td>
                      <td className="px-5 py-3 text-muted">{formatMoney(e.salary)}</td>
                      <td className="px-5 py-3">
                        {todayMap.has(e.id) ? (
                          <Badge tone={ATT_TONE[todayMap.get(e.id)!]}>
                            {t(ATTENDANCE_LABELS[todayMap.get(e.id)!])}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-end">
                        {can('employees') && (
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditing(e)
                                setFormOpen(true)
                              }}
                              className="text-muted transition hover:text-content"
                              aria-label="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => setDeleting(e)}
                              className="ml-2 text-muted transition hover:text-danger"
                              aria-label="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Attendance */}
        <Card>
          <CardHeader title={t("Today's attendance")} subtitle={formatDate(today)} icon={<CalendarCheck size={16} />} />
          {employees.length === 0 ? (
            <EmptyState title={t('No staff')} />
          ) : (
            <ul className="space-y-3">
              {employees.map((e) => {
                const status = todayMap.get(e.id)
                const opts: AttendanceStatus[] = ['present', 'absent', 'leave']
                return (
                  <li key={e.id} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Avatar name={e.fullName} size="sm" />
                      <span className="flex-1 truncate text-sm font-medium text-content">{e.fullName}</span>
                    </div>
                    <div className="flex gap-1.5">
                      {opts.map((o) => (
                        <button
                          key={o}
                          disabled={!can('employees')}
                          onClick={() => mark(e.id, o)}
                          className={cn(
                            'flex-1 rounded-lg border px-2 py-1 text-xs font-semibold capitalize transition disabled:opacity-50',
                            status === o
                              ? o === 'present'
                                ? 'border-success bg-success/15 text-success'
                                : o === 'absent'
                                  ? 'border-danger bg-danger/15 text-danger'
                                  : 'border-warning bg-warning/15 text-warning'
                              : 'border-line text-muted hover:text-content',
                          )}
                        >
                          {t(ATTENDANCE_LABELS[o])}
                        </button>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <EmployeeFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        employee={editing}
        branches={branches}
      />

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        title={t('Remove employee?')}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(undefined)}>
              {t('Cancel')}
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              {t('Remove')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {t('Delete {name}? This cannot be undone.', { name: deleting?.fullName ?? '' })}
        </p>
      </Modal>
    </div>
  )
}

function EmployeeFormModal({
  open,
  onClose,
  employee,
  branches,
}: {
  open: boolean
  onClose: () => void
  employee?: Employee
  branches: { id: string; name: string }[]
}) {
  const toast = useToast()
  const isEdit = !!employee
  const [form, setForm] = useState({
    fullName: employee?.fullName ?? '',
    role: (employee?.role ?? 'receptionist') as EmployeeRole,
    phone: employee?.phone ?? '',
    email: employee?.email ?? '',
    salary: employee?.salary ?? 600,
    branchId: employee?.branchId ?? branches[0]?.id ?? '',
    hireDate: employee?.hireDate ? employee.hireDate.slice(0, 10) : format(new Date(), 'yyyy-MM-dd'),
    active: employee?.active ?? true,
  })
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.fullName.trim()) return
    setBusy(true)
    const payload = {
      fullName: form.fullName.trim(),
      role: form.role,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      salary: Number(form.salary),
      branchId: form.branchId || null,
      hireDate: form.hireDate,
      active: form.active,
    }
    try {
      if (isEdit && employee) {
        await api.updateEmployee(employee.id, payload)
        toast.success('Employee updated')
      } else {
        await api.createEmployee(payload)
        toast.success('Employee added')
      }
      onClose()
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit employee' : 'New employee'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="emp-form" loading={busy}>
            {isEdit ? 'Save' : 'Add employee'}
          </Button>
        </>
      }
    >
      <form id="emp-form" onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Full name" required className="sm:col-span-2">
          <Input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required />
        </Field>
        <Field label="Role">
          <Select value={form.role} onChange={(e) => set('role', e.target.value as EmployeeRole)}>
            {Object.entries(EMPLOYEE_ROLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Branch">
          <Select value={form.branchId} onChange={(e) => set('branchId', e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Phone">
          <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label="Email">
          <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Monthly salary (USD)">
          <Input type="number" min={0} value={form.salary} onChange={(e) => set('salary', Number(e.target.value))} />
        </Field>
        <Field label="Hire date">
          <Input type="date" value={form.hireDate} onChange={(e) => set('hireDate', e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line p-3 sm:col-span-2">
          <span className="text-sm font-medium text-content">Active employee</span>
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => set('active', e.target.checked)}
            className="h-4 w-4 accent-[rgb(var(--primary))]"
          />
        </label>
      </form>
    </Modal>
  )
}
