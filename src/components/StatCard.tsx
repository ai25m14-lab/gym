import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  delta,
  hint,
}: {
  label: string
  value: ReactNode
  icon: LucideIcon
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'accent'
  delta?: number
  hint?: string
}) {
  const toneBg: Record<string, string> = {
    primary: 'bg-primary/15 text-primary',
    success: 'bg-success/15 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-danger/15 text-danger',
    accent: 'bg-accent/15 text-accent',
  }

  return (
    <div className="card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
      <div className="flex items-start justify-between">
        <div className={cn('grid h-11 w-11 place-items-center rounded-xl', toneBg[tone])}>
          <Icon size={20} />
        </div>
        {typeof delta === 'number' && (
          <span
            className={cn(
              'chip',
              delta >= 0 ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger',
            )}
          >
            {delta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-2xl font-extrabold tracking-tight text-content">{value}</p>
      <p className="mt-0.5 text-sm text-muted">{label}</p>
      {hint && <p className="mt-2 text-xs text-muted/80">{hint}</p>}
    </div>
  )
}
