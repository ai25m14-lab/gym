import { Menu, Moon, Sun, ChevronDown, Building2, Languages } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '@/theme/ThemeProvider'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { USING_MOCK } from '@/lib/api'
import { Badge } from '@/components/ui/Badge'
import { NAV_LEAVES } from './nav'

function useTitleKey() {
  const { pathname } = useLocation()
  if (/^\/members\/[0-9a-f-]{16,}$/i.test(pathname)) return 'Member Profile'
  const match = NAV_LEAVES.filter((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to))).sort(
    (a, b) => b.to.length - a.to.length,
  )[0]
  return match?.label ?? 'Dashboard'
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { theme, toggle } = useTheme()
  const { lang, toggle: toggleLang, t } = useI18n()
  const { branches, selectedBranchId, setSelectedBranchId, session } = useAuth()
  const titleKey = useTitleKey()
  const canSwitchBranch = session && session.user.role !== 'trainer' && branches.length > 0

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-xl sm:px-6">
      <button
        onClick={onMenu}
        className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <h1 className="text-lg font-bold tracking-tight text-content">{t(titleKey)}</h1>

      {USING_MOCK && (
        <Badge tone="warning" className="hidden sm:inline-flex">
          {t('Demo data')}
        </Badge>
      )}

      <div className="ms-auto flex items-center gap-2">
        {canSwitchBranch && (
          <div className="relative hidden items-center sm:flex">
            <Building2 size={15} className="pointer-events-none absolute start-3 text-muted" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="input cursor-pointer appearance-none py-2 ps-9 pe-8 text-sm font-medium"
            >
              <option value="all">{t('All branches')}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute end-3 text-muted" />
          </div>
        )}

        <button
          onClick={toggleLang}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-sm font-semibold text-muted transition hover:text-content"
          title="العربية / English"
          aria-label="Switch language"
        >
          <Languages size={16} />
          {lang === 'ar' ? 'EN' : 'ع'}
        </button>

        <button
          onClick={toggle}
          className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:text-content"
          title={t('Toggle theme')}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  )
}
