import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { NAV_ITEMS } from '@/lib/nav'
import { useSettings } from '@/lib/settings'

export function Sidebar() {
  const { settings } = useSettings()
  const collapsed = settings?.['ui.sidebarCollapsed'] ?? false
  const hidden = new Set(settings?.['ui.sidebarHidden'] ?? [])
  const items = NAV_ITEMS.filter((i) => !hidden.has(i.id))
  const main = items.filter((i) => i.id !== 'settings')
  const bottom = items.filter((i) => i.id === 'settings')

  return (
    <nav
      aria-label="Navigation principale"
      className={clsx('flex shrink-0 flex-col border-r border-line bg-bg transition-[width] duration-200', collapsed ? 'w-[72px]' : 'w-[240px]')}
    >
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <ul className="space-y-0.5">
          {main.map((item) => (
            <SidebarLink key={item.id} item={item} collapsed={collapsed} />
          ))}
        </ul>
      </div>
      <div className="border-t border-line px-3 py-3">
        <ul className="space-y-0.5">
          {bottom.map((item) => (
            <SidebarLink key={item.id} item={item} collapsed={collapsed} />
          ))}
        </ul>
        {!collapsed && <p className="mt-3 px-3 text-[11px] text-subtle">{settings?.['app.name'] ?? 'ClipStudio OS'} · v0.1</p>}
      </div>
    </nav>
  )
}

function SidebarLink({ item, collapsed }: { item: (typeof NAV_ITEMS)[number]; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <li>
      <NavLink
        to={item.path}
        end={item.path === '/'}
        title={collapsed ? `${item.label} (${item.shortcut})` : item.shortcut}
        className={({ isActive }) =>
          clsx(
            'group relative flex h-10 items-center rounded-lg text-[13px] font-medium transition-colors',
            collapsed ? 'justify-center' : 'gap-4 px-3',
            isActive ? 'bg-hover text-fg' : 'text-muted hover:bg-hover/60 hover:text-fg'
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && <span className="absolute left-0 top-2 h-6 w-[3px] rounded-r bg-brand" />}
            <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} className={clsx(isActive && 'text-brand')} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    </li>
  )
}
