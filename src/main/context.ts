import { app, safeStorage } from 'electron'
import path from 'node:path'
import { Database } from './db/database'
import { SettingsRepository, defaultSettings } from './db/repositories/settings'
import { DashboardService } from './services/dashboard'
import { SearchService } from './services/search'
import { SecretsService } from './services/secrets'
import { BackupService } from './services/backup'

/** Conteneur de services du backend (processus principal). */
export interface AppContext {
  db: Database
  settings: SettingsRepository
  dashboard: DashboardService
  search: SearchService
  secrets: SecretsService
  backups: BackupService
  paths: { userData: string; db: string; logs: string }
}

function wasmDir(): string {
  // En production, le .wasm est extrait hors de l'archive asar (voir build.asarUnpack).
  const dir = path.dirname(require.resolve('sql.js/dist/sql-wasm.wasm'))
  return dir.replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`)
}

export async function createContext(logsDir: string): Promise<AppContext> {
  const userData = app.getPath('userData')
  const docs = path.join(app.getPath('documents'), 'ClipStudio OS')
  const dbFile = path.join(userData, 'clipstudio.sqlite')
  const db = await Database.open(dbFile, wasmDir())
  const settings = new SettingsRepository(
    db,
    defaultSettings({
      projects: path.join(docs, 'Projets'),
      exports: path.join(docs, 'Exports'),
      assets: path.join(docs, 'Ressources'),
      backups: path.join(userData, 'backups')
    })
  )
  const secrets = new SecretsService(db, {
    isAvailable: () => safeStorage.isEncryptionAvailable(),
    encrypt: (s) => new Uint8Array(safeStorage.encryptString(s)),
    decrypt: (b) => safeStorage.decryptString(Buffer.from(b))
  })
  const backups = new BackupService(db, () => settings.get('storage.backupsDir'), () => settings.get('backup.keep'))
  return {
    db,
    settings,
    dashboard: new DashboardService(db),
    search: new SearchService(db),
    secrets,
    backups,
    paths: { userData, db: dbFile, logs: logsDir }
  }
}
