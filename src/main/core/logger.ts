import fs from 'node:fs'
import path from 'node:path'
import type { LogEntry } from '@shared/types'

type Level = LogEntry['level']
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 }
const MAX_FILE_SIZE = 5 * 1024 * 1024
const SECRET_PATTERNS = [/sk-ant-[A-Za-z0-9_-]+/g, /ya29\.[A-Za-z0-9_-]+/g, /GOCSPX-[A-Za-z0-9_-]+/g]

/** Masque les secrets éventuels avant écriture dans les logs. */
export function redact(text: string): string {
  return SECRET_PATTERNS.reduce((acc, re) => acc.replace(re, '[REDACTED]'), text)
}

class Logger {
  private dir: string | null = null
  private minLevel: Level = 'info'

  init(dir: string, minLevel: Level = 'info'): void {
    fs.mkdirSync(dir, { recursive: true })
    this.dir = dir
    this.minLevel = minLevel
  }

  get logsDir(): string | null {
    return this.dir
  }

  private file(): string | null {
    return this.dir ? path.join(this.dir, 'clipstudio.log') : null
  }

  private write(level: Level, scope: string, message: string, err?: unknown): void {
    if (ORDER[level] < ORDER[this.minLevel]) return
    let msg = message
    if (err instanceof Error) msg += ` | ${err.name}: ${err.message}${err.stack ? `\n${err.stack}` : ''}`
    else if (err !== undefined) msg += ` | ${String(err)}`
    const entry: LogEntry = { time: new Date().toISOString(), level, scope, message: redact(msg) }
    const line = JSON.stringify(entry) + '\n'
    if (level === 'error') console.error(`[${scope}] ${entry.message}`)
    else if (process.env.NODE_ENV !== 'test') console.log(`[${level}] [${scope}] ${entry.message}`)
    const f = this.file()
    if (!f) return
    try {
      if (fs.existsSync(f) && fs.statSync(f).size > MAX_FILE_SIZE) {
        fs.renameSync(f, f.replace(/\.log$/, `.${Date.now()}.log`))
      }
      fs.appendFileSync(f, line)
    } catch {
      /* le logging ne doit jamais faire planter l'application */
    }
  }

  scope(scope: string) {
    return {
      debug: (m: string, e?: unknown) => this.write('debug', scope, m, e),
      info: (m: string, e?: unknown) => this.write('info', scope, m, e),
      warn: (m: string, e?: unknown) => this.write('warn', scope, m, e),
      error: (m: string, e?: unknown) => this.write('error', scope, m, e)
    }
  }

  /** Lit les dernières entrées du fichier de log courant. */
  tail(limit: number): LogEntry[] {
    const f = this.file()
    if (!f || !fs.existsSync(f)) return []
    const lines = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean)
    return lines
      .slice(-Math.max(1, Math.min(limit, 2000)))
      .map((l) => {
        try {
          return JSON.parse(l) as LogEntry
        } catch {
          return { time: '', level: 'info', scope: 'raw', message: l } as LogEntry
        }
      })
      .reverse()
  }
}

export const logger = new Logger()
