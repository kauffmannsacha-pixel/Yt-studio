import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TitleBar } from './TitleBar'
import { CommandPalette } from './CommandPalette'
import { NAV_ITEMS } from '@/lib/nav'
import { useSettings } from '@/lib/settings'

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const { settings, update } = useSettings()

  // Raccourcis clavier globaux.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      } else if (k === 'b') {
        e.preventDefault()
        if (settings) void update('ui.sidebarCollapsed', !settings['ui.sidebarCollapsed'])
      } else if (k === ',') {
        e.preventDefault()
        navigate('/settings')
      } else if (/^[1-7]$/.test(k) && !e.shiftKey) {
        e.preventDefault()
        const item = NAV_ITEMS[Number(k) - 1]
        if (item) navigate(item.path)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, settings, update])

  return (
    <div className="flex h-full flex-col">
      <TitleBar onOpenSearch={() => setSearchOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 px-8 pb-4 pt-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
