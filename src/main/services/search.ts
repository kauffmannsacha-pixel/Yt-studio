import type { SearchResult } from '@shared/types'
import type { Database } from '../db/database'

export const PAGE_INDEX: SearchResult[] = [
  { type: 'page', id: 'home', title: 'Accueil', subtitle: 'Tableau de bord', route: '/' },
  { type: 'page', id: 'channels', title: 'Chaînes', subtitle: 'Gérer mes chaînes YouTube', route: '/channels' },
  { type: 'page', id: 'scripts', title: 'Scripts', subtitle: 'Projets, scripts et idées', route: '/scripts' },
  { type: 'page', id: 'analysis', title: 'Analyse IA', subtitle: 'Analyser un Short', route: '/analysis' },
  { type: 'page', id: 'studio', title: 'Studio de montage', subtitle: 'Créer et monter des Shorts', route: '/studio' },
  { type: 'page', id: 'publication', title: 'Publication', subtitle: 'Programmer et publier', route: '/publication' },
  { type: 'page', id: 'archives', title: 'Archives', subtitle: 'Projets abandonnés et anciennes versions', route: '/archives' },
  { type: 'page', id: 'settings', title: 'Paramètres', route: '/settings' },
  { type: 'setting', id: 's-general', title: 'Thème et apparence', subtitle: 'Paramètres › Général', route: '/settings/general' },
  { type: 'setting', id: 's-ai', title: 'Clé API Anthropic', subtitle: 'Paramètres › IA', route: '/settings/ai' },
  { type: 'setting', id: 's-youtube', title: 'Connexion Google / YouTube', subtitle: 'Paramètres › YouTube', route: '/settings/youtube' },
  { type: 'setting', id: 's-montage', title: 'FFmpeg et export', subtitle: 'Paramètres › Montage', route: '/settings/montage' },
  { type: 'setting', id: 's-storage', title: 'Dossiers de stockage', subtitle: 'Paramètres › Stockage', route: '/settings/storage' },
  { type: 'setting', id: 's-security', title: 'Sauvegardes et clés', subtitle: 'Paramètres › Sécurité', route: '/settings/security' },
  { type: 'setting', id: 's-app', title: 'Logs et diagnostics', subtitle: 'Paramètres › Application', route: '/settings/app' }
]

const norm = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export class SearchService {
  constructor(private db: Database) {}

  query(q: string): SearchResult[] {
    const term = norm(q.trim()).slice(0, 100)
    if (!term) return PAGE_INDEX.filter((p) => p.type === 'page')
    const pages = PAGE_INDEX.filter((p) => norm(`${p.title} ${p.subtitle ?? ''}`).includes(term))
    const like = `%${q.trim().slice(0, 100)}%`
    const projects = this.db
      .all<{ id: string; title: string; label: string; archived_at: string | null }>(
        `SELECT p.id, p.title, s.label, p.archived_at FROM projects p JOIN project_statuses s ON s.id = p.status_id
         WHERE p.title LIKE ? ORDER BY p.updated_at DESC LIMIT 10`,
        [like]
      )
      .map<SearchResult>((r) => ({
        type: 'project', id: r.id, title: r.title,
        subtitle: r.archived_at ? `Archivé · ${r.label}` : r.label,
        route: `/scripts/${r.id}`
      }))
    const channels = this.db
      .all<{ id: string; name: string; handle: string | null }>(
        'SELECT id, name, handle FROM channels WHERE name LIKE ? OR handle LIKE ? LIMIT 10',
        [like, like]
      )
      .map<SearchResult>((r) => ({ type: 'channel', id: r.id, title: r.name, subtitle: r.handle ?? 'Chaîne', route: `/channels/${r.id}` }))
    return [...pages, ...channels, ...projects]
  }
}
