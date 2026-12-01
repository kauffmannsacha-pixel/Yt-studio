/** Types partagés entre le processus principal (backend) et le renderer (frontend). */

export type ThemeMode = 'dark' | 'light' | 'system'
export type Density = 'compact' | 'comfortable'

export type PeriodPreset = 'week' | 'month' | 'last30' | 'last90' | 'year' | 'custom'

export interface PeriodInput {
  preset: PeriodPreset
  /** Dates ISO (YYYY-MM-DD) – requises pour 'custom'. */
  from?: string
  to?: string
}

export interface ResolvedPeriod {
  preset: PeriodPreset
  from: string
  to: string
  label: string
}

export interface AppSettings {
  'app.name': string
  'ui.theme': ThemeMode
  'ui.density': Density
  'ui.language': 'fr'
  'ui.sidebarCollapsed': boolean
  'ui.sidebarHidden': string[]
  'dashboard.period': PeriodInput
  'dashboard.widgets': DashboardWidgetConfig[]
  'ai.model': string
  'ai.mode': 'anthropic-api' | 'claude-desktop-mcp' | 'none'
  'montage.ffmpegPath': string
  'montage.fps': number
  'montage.resolution': string
  'montage.videoCodec': string
  'montage.audioBitrate': string
  'storage.projectsDir': string
  'storage.exportsDir': string
  'storage.assetsDir': string
  'storage.backupsDir': string
  'backup.auto': boolean
  'backup.keep': number
}

export type SettingKey = keyof AppSettings

export type DashboardWidgetId =
  | 'kpis'
  | 'viewsChart'
  | 'subscribersChart'
  | 'revenueChart'
  | 'channelsCompare'
  | 'topVideos'
  | 'latestVideos'
  | 'upcoming'
  | 'scriptsInProgress'
  | 'production'
  | 'aiInsights'

export interface DashboardWidgetConfig {
  id: DashboardWidgetId
  visible: boolean
}

export interface SeriesPoint {
  date: string
  value: number
}

export interface ChannelSeries {
  channelId: string
  channelName: string
  points: SeriesPoint[]
}

export interface VideoSummary {
  id: string
  youtubeId: string | null
  title: string
  thumbnailUrl: string | null
  channelName: string | null
  publishedAt: string | null
  views: number | null
  likes: number | null
}

export interface DashboardData {
  period: ResolvedPeriod
  channelsConnected: number
  /** true si au moins une chaîne possède des statistiques synchronisées. */
  hasStats: boolean
  lastSyncAt: string | null
  kpis: {
    viewsTotal: number | null
    viewsPeriod: number | null
    views7d: number | null
    subscribersGained: number | null
    subscribersNet: number | null
    revenue: number | null
    avgViewsPerVideo: number | null
    shortsPublished: number
    shortsInPreparation: number
    shortsDone: number
  }
  views: SeriesPoint[]
  subscribers: SeriesPoint[]
  revenue: SeriesPoint[]
  viewsByChannel: ChannelSeries[]
  topVideos: VideoSummary[]
  latestVideos: VideoSummary[]
  upcoming: { id: string; title: string; scheduledAt: string; channelName: string | null; status: string }[]
  scriptsInProgress: { id: string; title: string; status: string; statusColor: string; updatedAt: string; plannedAt: string | null }[]
  production: { statusId: string; label: string; color: string; count: number }[]
}

export interface ProjectStatus {
  id: string
  label: string
  color: string
  position: number
  kind: 'todo' | 'active' | 'done' | 'abandoned'
}

export interface SearchResult {
  type: 'page' | 'project' | 'channel' | 'setting'
  id: string
  title: string
  subtitle?: string
  route: string
}

export interface SecretStatus {
  key: SecretKey
  configured: boolean
  updatedAt: string | null
  encryptionAvailable: boolean
}

export type SecretKey = 'anthropic.apiKey' | 'google.clientId' | 'google.clientSecret'

export interface BackupInfo {
  file: string
  name: string
  size: number
  createdAt: string
}

export interface DiagnosticsInfo {
  appVersion: string
  electron: string
  chrome: string
  node: string
  platform: string
  arch: string
  dbPath: string
  dbSize: number
  schemaVersion: number
  logsDir: string
  userDataDir: string
  ffmpeg: { found: boolean; path: string | null; version: string | null; error: string | null }
  safeStorage: boolean
}

export interface StorageUsage {
  key: string
  label: string
  path: string
  size: number
  exists: boolean
}

export interface LogEntry {
  time: string
  level: 'debug' | 'info' | 'warn' | 'error'
  scope: string
  message: string
}

export interface ApiTestResult {
  ok: boolean
  message: string
  models?: string[]
}

/** Enveloppe de résultat IPC : les erreurs ne traversent jamais en exception brute. */
export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } }
