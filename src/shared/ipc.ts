import type {
  ApiTestResult, AppSettings, BackupInfo, DashboardData, DiagnosticsInfo, LogEntry, PeriodInput,
  ProjectStatus, SearchResult, SecretKey, SecretStatus, SettingKey, StorageUsage
} from './types'

/**
 * Contrat IPC unique : chaque canal déclare ses arguments et son résultat.
 * Le preload expose uniquement ces canaux (liste blanche).
 */
export interface IpcContract {
  'settings:getAll': { args: []; result: AppSettings }
  'settings:set': { args: [key: SettingKey, value: unknown]; result: AppSettings }
  'dashboard:get': { args: [period: PeriodInput]; result: DashboardData }
  'projects:statuses': { args: []; result: ProjectStatus[] }
  'search:query': { args: [query: string]; result: SearchResult[] }
  'secrets:status': { args: []; result: SecretStatus[] }
  'secrets:set': { args: [key: SecretKey, value: string]; result: SecretStatus[] }
  'secrets:delete': { args: [key: SecretKey]; result: SecretStatus[] }
  'ai:testAnthropic': { args: []; result: ApiTestResult }
  'backup:list': { args: []; result: BackupInfo[] }
  'backup:create': { args: []; result: BackupInfo }
  'backup:restore': { args: [file: string]; result: { restartRequired: true } }
  'backup:delete': { args: [file: string]; result: BackupInfo[] }
  'app:diagnostics': { args: []; result: DiagnosticsInfo }
  'app:storageUsage': { args: []; result: StorageUsage[] }
  'app:logs': { args: [limit: number]; result: LogEntry[] }
  'app:openPath': { args: [target: 'logs' | 'userData' | 'backups' | 'exports' | 'projects' | 'assets']; result: void }
  'app:chooseDirectory': { args: [key: SettingKey]; result: AppSettings | null }
  'app:checkFfmpeg': { args: []; result: DiagnosticsInfo['ffmpeg'] }
  'app:wipeData': { args: [confirmation: string]; result: { restartRequired: true } }
  'app:relaunch': { args: []; result: void }
  'window:setTheme': { args: [theme: 'dark' | 'light']; result: void }
}

export type IpcChannel = keyof IpcContract
export const IPC_CHANNELS: IpcChannel[] = [
  'settings:getAll', 'settings:set', 'dashboard:get', 'projects:statuses', 'search:query',
  'secrets:status', 'secrets:set', 'secrets:delete', 'ai:testAnthropic',
  'backup:list', 'backup:create', 'backup:restore', 'backup:delete',
  'app:diagnostics', 'app:storageUsage', 'app:logs', 'app:openPath', 'app:chooseDirectory',
  'app:checkFfmpeg', 'app:wipeData', 'app:relaunch', 'window:setTheme'
]
