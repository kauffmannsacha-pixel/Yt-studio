import { Menu, Search } from 'lucide-react'
import { Logo } from './Logo'
import { useSettings } from '@/lib/settings'

/**
 * Barre supérieure (zone déplaçable de la fenêtre). Les boutons système
 * Réduire / Agrandir / Fermer sont dessinés par Windows (titleBarOverlay).
 */
export function TitleBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { settings, update } = useSettings()
  const collapsed = settings?.['ui.sidebarCollapsed'] ?? false
  return (
    <header className="drag flex h-12 shrink-0 items-center gap-3 border-b border-line bg-bg pl-3 pr-[150px]">
      <button
        className="no-drag grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-hover hover:text-fg"
        onClick={() => void update('ui.sidebarCollapsed', !collapsed)}
        aria-label={collapsed ? 'Agrandir la barre latérale' : 'Réduire la barre latérale'}
        title="Réduire / agrandir la barre latérale (Ctrl+B)"
      >
        <Menu size={20} />
      </button>
      <div className="flex items-center gap-2">
        <Logo size={26} />
        <span className="text-[15px] font-semibold tracking-tight">{settings?.['app.name'] ?? 'ClipStudio OS'}</span>
      </div>
      <div className="flex flex-1 justify-center">
        <button
          onClick={onOpenSearch}
          className="no-drag flex h-9 w-full max-w-[560px] items-center gap-3 rounded-full border border-line bg-surface px-4 text-left text-[13px] text-subtle hover:border-subtle"
        >
          <Search size={16} />
          <span className="flex-1">Rechercher dans ClipStudio OS</span>
          <kbd className="rounded border border-line px-1.5 text-[11px]">Ctrl K</kbd>
        </button>
      </div>
    </header>
  )
}
