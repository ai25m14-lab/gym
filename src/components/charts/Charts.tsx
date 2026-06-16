import { useId } from 'react'

/* ---------- Area / line chart ---------- */
export interface AreaPoint {
  label: string
  value: number
}

export function AreaChart({
  data,
  height = 180,
  formatValue = (v: number) => String(v),
}: {
  data: AreaPoint[]
  height?: number
  formatValue?: (v: number) => string
}) {
  const gid = useId()
  const width = 600
  const pad = 8
  const max = Math.max(...data.map((d) => d.value), 1)
  const min = Math.min(...data.map((d) => d.value), 0)
  const span = max - min || 1
  const stepX = (width - pad * 2) / Math.max(data.length - 1, 1)

  const points = data.map((d, i) => {
    const x = pad + i * stepX
    const y = pad + (1 - (d.value - min) / span) * (height - pad * 2)
    return { x, y, ...d }
  })

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const area = `${line} L ${points[points.length - 1]?.x ?? pad} ${height - pad} L ${pad} ${height - pad} Z`

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`area-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#area-${gid})`} />
        <path
          d={line}
          fill="none"
          stroke="rgb(var(--primary))"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="rgb(var(--primary))">
            <title>{`${p.label}: ${formatValue(p.value)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted">
        {data.map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
    </div>
  )
}

/* ---------- Donut chart ---------- */
export interface DonutSlice {
  label: string
  value: number
  color: string
}

export function DonutChart({ data, size = 160 }: { data: DonutSlice[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const radius = size / 2 - 14
  const circ = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--surface-2))"
          strokeWidth={14}
        />
        {total > 0 &&
          data.map((d, i) => {
            const len = (d.value / total) * circ
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={d.color}
                strokeWidth={14}
                strokeDasharray={`${len} ${circ - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            )
            offset += len
            return el
          })}
      </svg>
      <div className="space-y-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-muted">{d.label}</span>
            <span className="ms-auto font-semibold text-content">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
