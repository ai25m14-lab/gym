import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useI18n } from '@/i18n/I18nProvider'

type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'accent'

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted',
  primary: 'bg-primary/15 text-primary',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  accent: 'bg-accent/15 text-accent',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
  dot,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
  dot?: boolean
}) {
  return (
    <span className={cn('chip', tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const statusTone: Record<string, Tone> = {
  active: 'success',
  paused: 'warning',
  expired: 'danger',
  granted: 'success',
  denied: 'danger',
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n()
  return (
    <Badge tone={statusTone[status] ?? 'neutral'} dot>
      {t(status.charAt(0).toUpperCase() + status.slice(1))}
    </Badge>
  )
}
