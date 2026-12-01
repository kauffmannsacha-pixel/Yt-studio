import fs from 'node:fs'
import path from 'node:path'
import initSqlJs, { type Database as SqlJsDatabase, type SqlValue } from 'sql.js'
import { MIGRATIONS } from './migrations'
import { logger } from '../core/logger'

const log = logger.scope('db')

export type Row = Record<string, SqlValue>
export type Params = SqlValue[] | Record<string, SqlValue>

/**
 * Base SQLite locale.
 *
 * Implémentation : sql.js (SQLite compilé en WebAssembly). Aucun module natif n'est requis,
 * ce qui garantit une installation Windows (.exe) fiable sans recompilation.
 * La base est chargée en mémoire et persistée sur disque de façon atomique
 * (écriture dans un fichier temporaire puis renommage) après chaque modification.
 */
export class Database {
  private db: SqlJsDatabase
  private saveTimer: NodeJS.Timeout | null = null
  private dirty = false
  private txDepth = 0

  private constructor(db: SqlJsDatabase, public readonly file: string | null) {
    this.db = db
    this.db.run('PRAGMA foreign_keys = ON;')
  }

  static async open(file: string | null, wasmDir?: string): Promise<Database> {
    const SQL = await initSqlJs(wasmDir ? { locateFile: (f: string) => path.join(wasmDir, f) } : undefined)
    let data: Uint8Array | undefined
    if (file && fs.existsSync(file)) data = new Uint8Array(fs.readFileSync(file))
    if (file) fs.mkdirSync(path.dirname(file), { recursive: true })
    const instance = new Database(new SQL.Database(data), file)
    instance.migrate()
    return instance
  }

  get schemaVersion(): number {
    const row = this.get<{ user_version: number }>('PRAGMA user_version')
    return Number(row?.user_version ?? 0)
  }

  private migrate(): void {
    const current = this.schemaVersion
    const pending = MIGRATIONS.filter((m) => m.version > current).sort((a, b) => a.version - b.version)
    for (const m of pending) {
      log.info(`Application de la migration ${m.version} (${m.name})`)
      this.transaction(() => {
        this.db.exec(m.up)
        this.db.run(`PRAGMA user_version = ${m.version}`)
      })
    }
    if (pending.length) this.flush()
  }

  all<T = Row>(sql: string, params: Params = []): T[] {
    const stmt = this.db.prepare(sql)
    try {
      stmt.bind(params)
      const out: T[] = []
      while (stmt.step()) out.push(stmt.getAsObject() as T)
      return out
    } finally {
      stmt.free()
    }
  }

  get<T = Row>(sql: string, params: Params = []): T | undefined {
    return this.all<T>(sql, params)[0]
  }

  run(sql: string, params: Params = []): { changes: number } {
    this.db.run(sql, params)
    const changes = this.db.getRowsModified()
    this.markDirty()
    return { changes }
  }

  transaction<T>(fn: () => T): T {
    const outer = this.txDepth === 0
    const sp = `sp_${this.txDepth}`
    this.db.run(outer ? 'BEGIN' : `SAVEPOINT ${sp}`)
    this.txDepth++
    try {
      const res = fn()
      this.txDepth--
      this.db.run(outer ? 'COMMIT' : `RELEASE ${sp}`)
      this.markDirty()
      return res
    } catch (e) {
      this.txDepth--
      this.db.run(outer ? 'ROLLBACK' : `ROLLBACK TO ${sp}`)
      throw e
    }
  }

  private markDirty(): void {
    if (!this.file || this.txDepth > 0) return
    this.dirty = true
    if (this.saveTimer) clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.flush(), 250)
  }

  /** Écrit immédiatement la base sur disque (écriture atomique). */
  flush(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    if (!this.file) return
    const tmp = `${this.file}.tmp`
    fs.writeFileSync(tmp, Buffer.from(this.exportBytes()))
    fs.renameSync(tmp, this.file)
    this.dirty = false
  }

  /** Exporte une copie cohérente de la base (pour les sauvegardes). */
  exportBytes(): Uint8Array {
    const bytes = this.db.export()
    // sql.js réinitialise les PRAGMA de connexion lors d'un export : on les réactive.
    this.db.run('PRAGMA foreign_keys = ON;')
    return bytes
  }

  close(): void {
    if (this.dirty || this.saveTimer) this.flush()
    this.db.close()
  }
}
