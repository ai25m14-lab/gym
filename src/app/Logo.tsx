import { cn } from '@/lib/cn'
import { useI18n } from '@/i18n/I18nProvider'

export function Logo({ collapsed }: { collapsed?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-gradient shadow-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="white" strokeWidth={2.4}>
          <path
            d="M3 12 h3 l1.5 -4 l3 8 l1.5 -4 h4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="leading-none">
          <p className="text-base font-extrabold tracking-tight text-content">Pulse</p>
          <p className={cn('text-[10px] font-medium uppercase tracking-widest text-muted')}>
            {t('Gym OS')}
          </p>
        </div>
      )}
    </div>
  )
}
