import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LogOut, X, ChevronDown } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { ROLE_LABELS } from '@/auth/rbac'
import { useI18n } from '@/i18n/I18nProvider'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from './Logo'
import { NAV, type NavSection } from './nav'
import { cn } from '@/lib/cn'

function isSectionActive(section: NavSection, pathname: string): boolean {
  if (section.to) return section.end ? pathname === section.to : pathname.startsWith(section.to)
  return (section.children ?? []).some((c) =>
    c.end ? pathname === c.to : pathname.startsWith(c.to),
  )
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session, can, signOut } = useAuth()
  const { t, dir } = useI18n()
  const { pathname } = useLocation()
  const sections = NAV.filter((s) => can(s.permission))
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  if (!session) return null

  const toggle = (label: string) => setCollapsed((c) => ({ ...c, [label]: !c[label] }))
  const hiddenTransform = dir === 'rtl' ? 'translate-x-full' : '-translate-x-full'

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 flex w-64 flex-col border-e border-line bg-surface/80 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : hiddenTransform,
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Logo />
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {sections.map((section) => {
            const children = section.children?.filter((c) => can(c.permission))
            const active = isSectionActive(section, pathname)

            if (!children || children.length === 0) {
              if (!section.to) return null
              return (
                <NavLink
                  key={section.label}
                  to={section.to}
                  end={section.end}
                  onClick={onClose}
                  className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}
                >
                  <section.icon size={18} />
                  <span className="flex-1">{t(section.label)}</span>
                </NavLink>
              )
            }

            const isOpen = collapsed[section.label] ?? active
            return (
              <div key={section.label}>
                <button
                  onClick={() => toggle(section.label)}
                  className={cn('nav-link w-full', active && 'text-content')}
                >
                  <section.icon size={18} />
                  <span className="flex-1 text-start">{t(section.label)}</span>
                  <ChevronDown
                    size={15}
                    className={cn('transition-transform', isOpen && 'rotate-180')}
                  />
                </button>
                {isOpen && (
                  <div className="ms-3 mt-0.5 space-y-0.5 border-s border-line ps-3">
                    {children.map((child) => (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        end={child.end}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn('nav-link py-2 text-[13px]', isActive && 'nav-link-active')
                        }
                      >
                        {child.icon && <child.icon size={16} />}
                        <span className="flex-1">{t(child.label)}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar name={session.user.fullName} src={session.user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-content">{session.user.fullName}</p>
              <p className="truncate text-xs text-muted">{t(ROLE_LABELS[session.user.role])}</p>
            </div>
            <button
              onClick={signOut}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-danger"
              title={t('Sign out')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
