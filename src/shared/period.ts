import type { PeriodInput, ResolvedPeriod } from './types'

const iso = (d: Date): string => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const addDays = (d: Date, n: number): Date => {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

export const PERIOD_LABELS: Record<PeriodInput['preset'], string> = {
  week: 'Cette semaine',
  month: 'Ce mois',
  last30: '30 derniers jours',
  last90: '90 derniers jours',
  year: 'Cette année',
  custom: 'Période personnalisée'
}

/** Résout une période en bornes de dates (incluses). La semaine commence le lundi. */
export function resolvePeriod(input: PeriodInput, now: Date = new Date()): ResolvedPeriod {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let from: Date
  let to: Date = today
  switch (input.preset) {
    case 'week': {
      const dow = (today.getDay() + 6) % 7
      from = addDays(today, -dow)
      break
    }
    case 'month':
      from = new Date(today.getFullYear(), today.getMonth(), 1)
      break
    case 'last30':
      from = addDays(today, -29)
      break
    case 'last90':
      from = addDays(today, -89)
      break
    case 'year':
      from = new Date(today.getFullYear(), 0, 1)
      break
    case 'custom': {
      if (!input.from || !input.to) throw new Error('Une période personnalisée nécessite une date de début et de fin.')
      const f = new Date(input.from + 'T00:00:00')
      const t = new Date(input.to + 'T00:00:00')
      if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) throw new Error('Dates de période invalides.')
      if (f > t) throw new Error('La date de début doit précéder la date de fin.')
      from = f
      to = t
      break
    }
    default:
      throw new Error('Période inconnue.')
  }
  return { preset: input.preset, from: iso(from), to: iso(to), label: PERIOD_LABELS[input.preset] }
}

/** Liste des jours (YYYY-MM-DD) entre deux bornes incluses. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = []
  let d = new Date(from + 'T00:00:00')
  const end = new Date(to + 'T00:00:00')
  while (d <= end) {
    out.push(iso(d))
    d = addDays(d, 1)
  }
  return out
}

export const toIsoDate = iso
export const shiftDays = (isoDate: string, n: number): string => iso(addDays(new Date(isoDate + 'T00:00:00'), n))
