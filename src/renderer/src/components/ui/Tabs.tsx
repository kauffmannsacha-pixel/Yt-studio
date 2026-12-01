import clsx from 'clsx'

export interface TabItem<T extends string> { id: T; label: string; badge?: string | number }

/** Onglets soulignés façon YouTube Studio. */
export function Tabs<T extends string>({ items, value, onChange, className }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={clsx('flex gap-1 border-b border-line', className)}>
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            'relative -mb-px h-10 px-4 text-[13px] font-medium transition-colors',
            value === t.id ? 'text-fg' : 'text-muted hover:text-fg'
          )}
        >
          {t.label}
          {t.badge != null && <span className="ml-1.5 rounded-full bg-hover px-1.5 text-[11px] text-muted">{t.badge}</span>}
          {value === t.id && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-fg" />}
        </button>
      ))}
    </div>
  )
}

/** Sélecteur segmenté (pilules). */
export function Segmented<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full bg-hover p-0.5">
      {items.map((i) => (
        <button
          key={i.id}
          onClick={() => onChange(i.id)}
          className={clsx('h-7 rounded-full px-3 text-xs font-medium transition-colors', value === i.id ? 'bg-fg text-bg' : 'text-muted hover:text-fg')}
        >
          {i.label}
        </button>
      ))}
    </div>
  )
}
