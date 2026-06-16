import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ShieldCheck, Zap } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { USING_MOCK } from '@/lib/api'
import { DEMO_PASSWORD } from '@/lib/api/seed'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { Logo } from '@/app/Logo'

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@ironpulse.gym' },
  { role: 'Receptionist', email: 'reception@ironpulse.gym' },
  { role: 'Trainer', email: 'trainer@ironpulse.gym' },
]

export default function Login() {
  const { session, signIn, loading } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('admin@ironpulse.gym')
  const [password, setPassword] = useState(USING_MOCK ? DEMO_PASSWORD : '')
  const [busy, setBusy] = useState(false)

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/'

  if (!loading && session) return <Navigate to={from} replace />

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await signIn(email, password)
      toast.success(t('Welcome back!'))
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(t('Sign-in failed'), err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-brand-gradient lg:block">
        <div className="absolute inset-0 bg-mesh opacity-40" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Logo />
          <div className="max-w-md space-y-6">
            <h2 className="text-4xl font-extrabold leading-tight">
              {t('Run your entire gym from one calm, powerful console.')}
            </h2>
            <p className="text-white/80">
              {t(
                'Memberships, check-ins, plans, and live analytics — multi-branch and real-time, with role-based access for every staff member.',
              )}
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-sm">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <ShieldCheck size={16} /> {t('RBAC secured')}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Zap size={16} /> {t('Real-time sync')}
              </span>
            </div>
          </div>
          <p className="text-sm text-white/60">© {new Date().getFullYear()} Pulse</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-bg bg-mesh px-6 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold text-content">{t('Sign in')}</h1>
          <p className="mt-1 text-sm text-muted">{t('Access your gym management dashboard.')}</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <Field label={t('Email')}>
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute start-3 top-3 text-muted" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gym.com"
                  className="ps-9"
                  required
                  autoComplete="email"
                />
              </div>
            </Field>
            <Field label={t('Password')}>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute start-3 top-3 text-muted" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="ps-9"
                  required
                  autoComplete="current-password"
                />
              </div>
            </Field>
            <Button type="submit" className="w-full" loading={busy} size="lg">
              {t('Sign in')}
            </Button>
          </form>

          {USING_MOCK && (
            <div className="mt-8 rounded-2xl border border-line bg-surface/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {t('Demo accounts · password')}{' '}
                <code className="rounded bg-surface-2 px-1 py-0.5 text-content">{DEMO_PASSWORD}</code>
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => {
                      setEmail(a.email)
                      setPassword(DEMO_PASSWORD)
                    }}
                    className="rounded-xl border border-line bg-surface px-2 py-2 text-xs font-semibold text-content transition hover:border-primary hover:text-primary"
                  >
                    {t(a.role)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
