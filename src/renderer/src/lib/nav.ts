import { Archive, Clapperboard, FileText, Home, ScanSearch, Send, Settings, Tv } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  shortcut: string
  /** Peut être masqué depuis la personnalisation de la sidebar. */
  hideable: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Accueil', path: '/', icon: Home, shortcut: 'Ctrl+1', hideable: false },
  { id: 'channels', label: 'Chaînes', path: '/channels', icon: Tv, shortcut: 'Ctrl+2', hideable: true },
  { id: 'scripts', label: 'Scripts', path: '/scripts', icon: FileText, shortcut: 'Ctrl+3', hideable: true },
  { id: 'analysis', label: 'Analyse IA', path: '/analysis', icon: ScanSearch, shortcut: 'Ctrl+4', hideable: true },
  { id: 'studio', label: 'Studio de montage', path: '/studio', icon: Clapperboard, shortcut: 'Ctrl+5', hideable: true },
  { id: 'publication', label: 'Publication', path: '/publication', icon: Send, shortcut: 'Ctrl+6', hideable: true },
  { id: 'archives', label: 'Archives', path: '/archives', icon: Archive, shortcut: 'Ctrl+7', hideable: true },
  { id: 'settings', label: 'Paramètres', path: '/settings', icon: Settings, shortcut: 'Ctrl+,', hideable: false }
]
