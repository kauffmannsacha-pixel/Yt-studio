import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ChannelSeries, SeriesPoint } from '@shared/types'
import { fmtCompact, fmtDate } from '@/lib/format'

const axis = { stroke: 'rgb(var(--subtle))', fontSize: 11, tickLine: false, axisLine: false } as const
const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)', 'var(--series-7)', 'var(--series-8)']

function TooltipBox({ active, payload, label, format }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; format: (n: number) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-elevated px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 text-muted">{fmtDate(label ?? '', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-fg">
          {payload.length > 1 && <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />}
          {payload.length > 1 && <span className="text-muted">{p.name}</span>}
          <span className="font-semibold tabular-nums">{format(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

/** Courbe d'une seule série (vues, abonnés, revenus) avec info-bulle au survol. */
export function SingleSeriesChart({ data, name, format = fmtCompact, height = 220 }: { data: SeriesPoint[]; name: string; format?: (n: number) => string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`fill-${name}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeDasharray="0" />
        <XAxis dataKey="date" {...axis} tickFormatter={(d: string) => fmtDate(d, { day: 'numeric', month: 'short' })} minTickGap={40} />
        <YAxis {...axis} width={60} tickFormatter={(v: number) => format(v)} />
        <Tooltip content={<TooltipBox format={format} />} cursor={{ stroke: 'rgb(var(--subtle))', strokeWidth: 1 }} />
        <Area type="monotone" dataKey="value" name={name} stroke="var(--series-1)" strokeWidth={2} fill={`url(#fill-${name})`} activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--surface))' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Comparaison des vues entre chaînes (une couleur fixe par chaîne, légende toujours visible). */
export function ChannelsCompareChart({ series, height = 240 }: { series: ChannelSeries[]; height?: number }) {
  const dates = series[0]?.points.map((p) => p.date) ?? []
  const rows = dates.map((date, i) => {
    const row: Record<string, string | number> = { date }
    for (const s of series) row[s.channelName] = s.points[i]?.value ?? 0
    return row
  })
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
        <XAxis dataKey="date" {...axis} tickFormatter={(d: string) => fmtDate(d, { day: 'numeric', month: 'short' })} minTickGap={40} />
        <YAxis {...axis} width={44} tickFormatter={(v: number) => fmtCompact(v)} />
        <Tooltip content={<TooltipBox format={fmtCompact} />} cursor={{ stroke: 'rgb(var(--subtle))' }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} formatter={(v: string) => <span style={{ color: 'rgb(var(--muted))' }}>{v}</span>} />
        {series.slice(0, 8).map((s, i) => (
          <Line key={s.channelId} type="monotone" dataKey={s.channelName} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
