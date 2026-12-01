import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Check, ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import type { PeriodInput, PeriodPreset } from '@shared/types'
import { PERIOD_LABELS, resolvePeriod } from '@shared/period'
import { fmtDate } from '@/lib/format'
import { Button } from '../ui/Button'

const PRESETS: PeriodPreset[] = ['week', 'month', 'last30', 'last90', 'year', 'custom']

export function PeriodSelector({ value, onChange }: { value: PeriodInput; onChange: (p: PeriodInput) => void }) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState(value.preset === 'custom')
  const [from, setFrom] = useState(value.from ?? '')
  const [to, setTo] = useState(value.to ?? '')
  const [err, setErr] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  let range = ''
  try {
    const r = resolvePeriod(value)
    range = `${fmtDate(r.from, { day: 'numeric', month: 'short' })} – ${fmtDate(r.to)}`
  } catch {
    range = ''
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-3 rounded-lg border border-line bg-surface px-3 text-left hover:border-subtle"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <CalendarDays size={16} className="text-muted" />
        <span>
          <span className="block text-[11px] leading-tight text-muted">{range}</span>
          <span className="block text-[13px] font-medium leading-tight">{PERIOD_LABELS[value.preset]}</span>
        </span>
        <ChevronDown size={16} className="text-muted" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-72 animate-fadein rounded-lg border border-line bg-elevated p-1 shadow-xl" role="listbox">
          {PRESETS.map((p) => (
            <button
              key={p}
              role="option"
              aria-selected={value.preset === p}
              onClick={() => {
                if (p === 'custom') {
                  setCustom(true)
                  return
                }
                setCustom(false)
                onChange({ preset: p })
                setOpen(false)
              }}
              className={clsx('flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] hover:bg-hover', value.preset === p && 'font-medium')}
            >
              {PERIOD_LABELS[p]}
              {value.preset === p && <Check size={14} className="text-accent" />}
            </button>
          ))}
          {custom && (
            <div className="mt-1 space-y-2 border-t border-line p-3">
              <label className="flex items-center justify-between gap-2 text-xs text-muted">
                Du
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 rounded-md border border-line bg-bg px-2 text-[13px] text-fg" />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs text-muted">
                Au
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 rounded-md border border-line bg-bg px-2 text-[13px] text-fg" />
              </label>
              {err && <p className="text-xs text-danger">{err}</p>}
              <Button
                size="sm"
                variant="primary"
                className="w-full"
                onClick={() => {
                  try {
                    resolvePeriod({ preset: 'custom', from, to })
                    setErr(null)
                    onChange({ preset: 'custom', from, to })
                    setOpen(false)
                  } catch (e) {
                    setErr((e as Error).message)
                  }
                }}
              >
                Appliquer
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
