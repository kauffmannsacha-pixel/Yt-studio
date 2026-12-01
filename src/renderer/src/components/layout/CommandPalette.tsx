import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, LayoutGrid, Search, Settings2, Tv } from 'lucide-react'
import clsx from 'clsx'
import type { SearchResult } from '@shared/types'
import { api } from '@/lib/api'

const ICONS = { page: LayoutGrid, project: FileText, channel: Tv, setting: Settings2 }
const GROUPS: Record<SearchResult['type'], string> = { page: 'Pages', setting: 'Paramètres', channel: 'Chaînes', project: 'Projets' }

/** Recherche globale (Ctrl+K) : pages, paramètres, chaînes et projets de la base locale. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setActive(0)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const t = setTimeout(() => {
      api('search:query', q)
        .then((r) => {
          if (!cancelled) {
            setResults(r)
            setError(null)
            setActive(0)
          }
        })
        .catch((e: Error) => !cancelled && setError(e.message))
    }, 80)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [q, open])

  const grouped = useMemo(() => {
    const order: SearchResult['type'][] = ['page', 'setting', 'channel', 'project']
    return order.map((type) => ({ type, items: results.filter((r) => r.type === type) })).filter((g) => g.items.length)
  }, [results])
  const flat = grouped.flatMap((g) => g.items)

  if (!open) return null
  const go = (r: SearchResult): void => {
    navigate(r.route)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 bg-black/50 pt-[12vh]" onMouseDown={onClose}>
      <div
        className="mx-auto w-[620px] animate-fadein overflow-hidden rounded-xl border border-line bg-elevated shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Recherche globale"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="text-subtle" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, flat.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && flat[active]) go(flat[active])
            }}
            placeholder="Rechercher une page, un projet, une chaîne, un paramètre…"
            className="h-12 flex-1 bg-transparent focus-visible:outline-none text-[14px] outline-none placeholder:text-subtle"
          />
          <kbd className="rounded border border-line px-1.5 text-[11px] text-subtle">Échap</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {error && <p className="p-3 text-xs text-danger">{error}</p>}
          {!error && flat.length === 0 && <p className="p-6 text-center text-xs text-muted">Aucun résultat pour « {q} ».</p>}
          {grouped.map((g) => (
            <div key={g.type} className="mb-1">
              <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide text-subtle">{GROUPS[g.type]}</p>
              {g.items.map((r) => {
                const idx = flat.indexOf(r)
                const Icon = ICONS[r.type]
                return (
                  <button
                    key={`${r.type}-${r.id}`}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => go(r)}
                    className={clsx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left', idx === active ? 'bg-hover' : '')}
                  >
                    <Icon size={16} className="text-muted" />
                    <span className="flex-1 truncate text-[13px]">{r.title}</span>
                    {r.subtitle && <span className="truncate text-xs text-subtle">{r.subtitle}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
