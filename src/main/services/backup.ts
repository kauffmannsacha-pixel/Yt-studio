import fs from 'node:fs'
import path from 'node:path'
import type { BackupInfo } from '@shared/types'
import type { Database } from '../db/database'
import { AppError } from '../core/errors'
import { logger } from '../core/logger'

const log = logger.scope('backup')
const PREFIX = 'clipstudio-'
const EXT = '.sqlite'
const SQLITE_MAGIC = 'SQLite format 3\u0000'

export class BackupService {
  constructor(private db: Database, private dir: () => string, private keep: () => number) {}

  list(): BackupInfo[] {
    const dir = this.dir()
    if (!fs.existsSync(dir)) return []
    return fs
      .readdirSync(dir)
      .filter((f) => f.startsWith(PREFIX) && f.endsWith(EXT))
      .map((name) => {
        const file = path.join(dir, name)
        const st = fs.statSync(file)
        return { file, name, size: st.size, createdAt: st.mtime.toISOString() }
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  create(reason: 'manual' | 'auto' | 'pre-restore' = 'manual'): BackupInfo {
    const dir = this.dir()
    fs.mkdirSync(dir, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const name = `${PREFIX}${stamp}-${reason}${EXT}`
    const file = path.join(dir, name)
    fs.writeFileSync(file, Buffer.from(this.db.exportBytes()))
    log.info(`Sauvegarde créée : ${name}`)
    this.prune()
    const st = fs.statSync(file)
    return { file, name, size: st.size, createdAt: st.mtime.toISOString() }
  }

  /** Sauvegarde automatique au plus une fois par 24 h. */
  autoBackupIfDue(): BackupInfo | null {
    const last = this.list().find((b) => b.name.includes('-auto'))
    if (last && Date.now() - new Date(last.createdAt).getTime() < 24 * 3600 * 1000) return null
    return this.create('auto')
  }

  private prune(): void {
    const keep = this.keep()
    const auto = this.list().filter((b) => b.name.includes('-auto'))
    for (const b of auto.slice(keep)) {
      try {
        fs.unlinkSync(b.file)
      } catch (e) {
        log.warn(`Suppression impossible : ${b.name}`, e)
      }
    }
  }

  /** Vérifie qu'un fichier est bien une sauvegarde de ce dossier (pas de chemin arbitraire). */
  resolve(file: string): string {
    const dir = path.resolve(this.dir())
    const abs = path.resolve(file)
    if (path.dirname(abs) !== dir || !path.basename(abs).startsWith(PREFIX)) {
      throw new AppError('BACKUP_FORBIDDEN', "Ce fichier n'est pas une sauvegarde ClipStudio.")
    }
    if (!fs.existsSync(abs)) throw new AppError('BACKUP_MISSING', 'Sauvegarde introuvable.')
    const head = Buffer.alloc(16)
    const fd = fs.openSync(abs, 'r')
    fs.readSync(fd, head, 0, 16, 0)
    fs.closeSync(fd)
    if (head.toString('latin1') !== SQLITE_MAGIC) throw new AppError('BACKUP_INVALID', 'Fichier de sauvegarde corrompu.')
    return abs
  }

  delete(file: string): void {
    fs.unlinkSync(this.resolve(file))
  }
}
