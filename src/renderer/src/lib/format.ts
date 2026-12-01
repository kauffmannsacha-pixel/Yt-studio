const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('fr-FR')
const usdCompact = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })
const usd = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })

export const fmtCompact = (n: number | null | undefined): string => (n == null ? '—' : compact.format(n))
export const fmtNumber = (n: number | null | undefined): string => (n == null ? '—' : full.format(n))
/** YouTube Analytics renvoie les revenus estimés en USD par défaut. */
export const fmtMoney = (n: number | null | undefined): string => (n == null ? '—' : usd.format(n))
export const fmtSigned = (n: number | null | undefined): string => (n == null ? '—' : `${n > 0 ? '+' : ''}${compact.format(n)}`)

export function fmtBytes(b: number): string {
  if (b < 1024) return `${b} o`
  const u = ['Ko', 'Mo', 'Go', 'To']
  let v = b / 1024
  let i = 0
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${u[i]}`
}

export const fmtDate = (iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string =>
  iso ? new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('fr-FR', opts) : '—'

export const fmtDateTime = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return 'jamais'
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return "à l'instant"
  if (diff < 3600) return `il y a ${Math.round(diff / 60)} min`
  if (diff < 86400) return `il y a ${Math.round(diff / 3600)} h`
  return `il y a ${Math.round(diff / 86400)} j`
}
export const fmtMoneyCompact = (n: number | null | undefined): string => (n == null ? '—' : usdCompact.format(n))
