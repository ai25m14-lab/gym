import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Member } from '@/domain/types'
import { Avatar } from '@/components/ui/Avatar'
import { Input } from '@/components/ui/Field'
import { useI18n } from '@/i18n/I18nProvider'

/** Searchable member selector used by billing flows. */
export function MemberPicker({
  members,
  value,
  onChange,
  placeholder = 'Search member by name, phone, or card…',
}: {
  members: Member[]
  value: Member | null
  onChange: (m: Member | null) => void
  placeholder?: string
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return members
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.rfidCard ?? '').toLowerCase().includes(q),
      )
      .slice(0, 6)
  }, [members, query])

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 p-2.5">
        <Avatar name={value.fullName} src={value.photoUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-content">{value.fullName}</p>
          <p className="text-xs text-muted">{value.phone}</p>
        </div>
        <button
          onClick={() => onChange(null)}
          className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface hover:text-content"
          aria-label="Clear"
        >
          <X size={15} />
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute start-3 top-3 text-muted" />
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(placeholder)} className="ps-9" />
      {matches.length > 0 && (
        <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          {matches.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                onChange(m)
                setQuery('')
              }}
              className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-surface-2"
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
  )
}
