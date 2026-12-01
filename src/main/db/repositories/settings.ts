import { z } from 'zod'
import type { AppSettings, SettingKey } from '@shared/types'
import type { Database } from '../database'
import { AppError } from '../../core/errors'

const widgetIds = [
  'kpis', 'viewsChart', 'topVideos', 'subscribersChart', 'revenueChart', 'channelsCompare',
  'latestVideos', 'upcoming', 'scriptsInProgress', 'production', 'aiInsights'
] as const

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** Schémas de validation : toute valeur écrite depuis le renderer est validée côté backend. */
export const SETTING_SCHEMAS: { [K in SettingKey]: z.ZodType<AppSettings[K]> } = {
  'app.name': z.string().trim().min(1).max(60),
  'ui.theme': z.enum(['dark', 'light', 'system']),
  'ui.density': z.enum(['compact', 'comfortable']),
  'ui.language': z.literal('fr'),
  'ui.sidebarCollapsed': z.boolean(),
  'ui.sidebarHidden': z.array(z.string().max(40)).max(20),
  'dashboard.period': z.object({
    preset: z.enum(['week', 'month', 'last30', 'last90', 'year', 'custom']),
    from: isoDate.optional(),
    to: isoDate.optional()
  }),
  'dashboard.widgets': z.array(z.object({ id: z.enum(widgetIds), visible: z.boolean() })).max(30),
  'ai.model': z.string().min(1).max(80),
  'ai.mode': z.enum(['anthropic-api', 'claude-desktop-mcp', 'none']),
  'montage.ffmpegPath': z.string().max(1000),
  'montage.fps': z.number().int().min(1).max(120),
  'montage.resolution': z.enum(['1080x1920', '720x1280']),
  'montage.videoCodec': z.enum(['libx264']),
  'montage.audioBitrate': z.enum(['128k', '192k', '256k', '320k']),
  'storage.projectsDir': z.string().min(1).max(1000),
  'storage.exportsDir': z.string().min(1).max(1000),
  'storage.assetsDir': z.string().min(1).max(1000),
  'storage.backupsDir': z.string().min(1).max(1000),
  'backup.auto': z.boolean(),
  'backup.keep': z.number().int().min(1).max(100)
} as { [K in SettingKey]: z.ZodType<AppSettings[K]> }

export const DEFAULT_WIDGETS: AppSettings['dashboard.widgets'] = widgetIds.map((id) => ({ id, visible: true }))

export function defaultSettings(dirs: { projects: string; exports: string; assets: string; backups: string }): AppSettings {
  return {
    'app.name': 'ClipStudio OS',
    'ui.theme': 'dark',
    'ui.density': 'compact',
    'ui.language': 'fr',
    'ui.sidebarCollapsed': false,
    'ui.sidebarHidden': [],
    'dashboard.period': { preset: 'last30' },
    'dashboard.widgets': DEFAULT_WIDGETS,
    'ai.model': 'claude-opus-5-5',
    'ai.mode': 'none',
    'montage.ffmpegPath': '',
    'montage.fps': 30,
    'montage.resolution': '1080x1920',
    'montage.videoCodec': 'libx264',
    'montage.audioBitrate': '192k',
    'storage.projectsDir': dirs.projects,
    'storage.exportsDir': dirs.exports,
    'storage.assetsDir': dirs.assets,
    'storage.backupsDir': dirs.backups,
    'backup.auto': true,
    'backup.keep': 10
  }
}

export class SettingsRepository {
  constructor(private db: Database, private defaults: AppSettings) {}

  getAll(): AppSettings {
    const rows = this.db.all<{ key: string; value: string }>('SELECT key, value FROM settings')
    const out: AppSettings = structuredClone(this.defaults)
    for (const r of rows) {
      if (!(r.key in SETTING_SCHEMAS)) continue
      const key = r.key as SettingKey
      try {
        const parsed = SETTING_SCHEMAS[key].safeParse(JSON.parse(r.value))
        if (parsed.success) (out as unknown as Record<string, unknown>)[key] = parsed.data
      } catch {
        /* valeur corrompue : on garde la valeur par défaut */
      }
    }
    // Les widgets ajoutés dans une version ultérieure sont ajoutés en fin de liste.
    const known = new Set(out['dashboard.widgets'].map((w) => w.id))
    for (const w of DEFAULT_WIDGETS) if (!known.has(w.id)) out['dashboard.widgets'].push(w)
    return out
  }

  get<K extends SettingKey>(key: K): AppSettings[K] {
    return this.getAll()[key]
  }

  set<K extends SettingKey>(key: K, value: unknown): AppSettings {
    const schema = SETTING_SCHEMAS[key]
    if (!schema) throw new AppError('SETTING_UNKNOWN', `Paramètre inconnu : ${String(key)}`)
    const parsed = schema.safeParse(value)
    if (!parsed.success) throw new AppError('SETTING_INVALID', `Valeur invalide pour « ${key} ».`)
    this.db.run(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, JSON.stringify(parsed.data)]
    )
    return this.getAll()
  }
}
