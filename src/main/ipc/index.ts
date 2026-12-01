import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import fs from 'node:fs'
import { z } from 'zod'
import type { IpcChannel, IpcContract } from '@shared/ipc'
import type { IpcResult, SecretKey, SettingKey } from '@shared/types'
import type { AppContext } from '../context'
import { AppError, isAppError } from '../core/errors'
import { logger } from '../core/logger'
import { SETTING_SCHEMAS } from '../db/repositories/settings'
import { SECRET_KEYS } from '../services/secrets'
import { detectFfmpeg, storageUsage } from '../services/diagnostics'
import { testAnthropicKey } from '../services/anthropic'

const log = logger.scope('ipc')

type Handler<C extends IpcChannel> = (...args: IpcContract[C]['args']) => Promise<IpcContract[C]['result']> | IpcContract[C]['result']

const settingKey = z.string().refine((k): k is SettingKey => k in SETTING_SCHEMAS, 'Paramètre inconnu')
const secretKey = z.string().refine((k): k is SecretKey => (SECRET_KEYS as string[]).includes(k), 'Clé inconnue')

export function registerIpc(ctx: AppContext, opts: { onRestartRequired: () => void }): void {
  const handle = <C extends IpcChannel>(channel: C, fn: Handler<C>): void => {
    ipcMain.handle(channel, async (event, ...args): Promise<IpcResult<IpcContract[C]['result']>> => {
      // Seule la fenêtre de l'application (chargée localement) peut appeler le backend.
      const url = event.senderFrame?.url ?? ''
      if (!(url.startsWith('file://') || url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1'))) {
        log.warn(`Appel IPC refusé depuis ${url}`)
        return { ok: false, error: { code: 'FORBIDDEN', message: 'Origine non autorisée.' } }
      }
      try {
        const data = await fn(...(args as IpcContract[C]['args']))
        return { ok: true, data }
      } catch (e) {
        if (isAppError(e)) return { ok: false, error: { code: e.code, message: e.message } }
        if (e instanceof z.ZodError) return { ok: false, error: { code: 'VALIDATION', message: 'Paramètres invalides.' } }
        log.error(`Erreur sur ${channel}`, e)
        return { ok: false, error: { code: 'INTERNAL', message: "Une erreur interne s'est produite. Consultez les logs." } }
      }
    })
  }

  handle('settings:getAll', () => ctx.settings.getAll())
  handle('settings:set', (key, value) => ctx.settings.set(settingKey.parse(key), value))

  handle('dashboard:get', (period) => {
    const p = SETTING_SCHEMAS['dashboard.period'].parse(period)
    try {
      return ctx.dashboard.get(p)
    } catch (e) {
      if (e instanceof Error && !isAppError(e) && /période|date/i.test(e.message)) throw new AppError('PERIOD_INVALID', e.message)
      throw e
    }
  })

  handle('projects:statuses', () =>
    ctx.db.all<{ id: string; label: string; color: string; position: number; kind: 'todo' }>(
      'SELECT id, label, color, position, kind FROM project_statuses ORDER BY position'
    )
  )

  handle('search:query', (q) => ctx.search.query(z.string().max(200).parse(q)))

  handle('secrets:status', () => ctx.secrets.status())
  handle('secrets:set', (key, value) => {
    ctx.secrets.set(secretKey.parse(key), z.string().parse(value))
    log.info(`Secret mis à jour : ${key}`)
    return ctx.secrets.status()
  })
  handle('secrets:delete', (key) => {
    ctx.secrets.delete(secretKey.parse(key))
    log.info(`Secret supprimé : ${key}`)
    return ctx.secrets.status()
  })

  handle('ai:testAnthropic', () => testAnthropicKey(ctx.secrets.get('anthropic.apiKey')))

  handle('backup:list', () => ctx.backups.list())
  handle('backup:create', () => ctx.backups.create('manual'))
  handle('backup:delete', (file) => {
    ctx.backups.delete(z.string().parse(file))
    return ctx.backups.list()
  })
  handle('backup:restore', (file) => {
    const src = ctx.backups.resolve(z.string().parse(file))
    ctx.backups.create('pre-restore')
    const data = fs.readFileSync(src)
    ctx.db.close()
    fs.writeFileSync(ctx.paths.db, data)
    log.info(`Base restaurée depuis ${src}`)
    opts.onRestartRequired()
    return { restartRequired: true as const }
  })

  handle('app:diagnostics', async () => ({
    appVersion: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: `${process.platform} ${process.getSystemVersion()}`,
    arch: process.arch,
    dbPath: ctx.paths.db,
    dbSize: fs.existsSync(ctx.paths.db) ? fs.statSync(ctx.paths.db).size : 0,
    schemaVersion: ctx.db.schemaVersion,
    logsDir: ctx.paths.logs,
    userDataDir: ctx.paths.userData,
    ffmpeg: await detectFfmpeg(ctx.settings.get('montage.ffmpegPath')),
    safeStorage: ctx.secrets.status()[0]?.encryptionAvailable ?? false
  }))

  handle('app:storageUsage', () => {
    const s = ctx.settings.getAll()
    return storageUsage([
      { key: 'db', label: 'Base de données', path: ctx.paths.db },
      { key: 'projects', label: 'Projets', path: s['storage.projectsDir'] },
      { key: 'exports', label: 'Exports', path: s['storage.exportsDir'] },
      { key: 'assets', label: 'Ressources', path: s['storage.assetsDir'] },
      { key: 'backups', label: 'Sauvegardes', path: s['storage.backupsDir'] },
      { key: 'logs', label: 'Logs', path: ctx.paths.logs }
    ])
  })

  handle('app:logs', (limit) => logger.tail(z.number().int().min(1).max(2000).parse(limit)))

  handle('app:openPath', async (target) => {
    const s = ctx.settings.getAll()
    const map = {
      logs: ctx.paths.logs,
      userData: ctx.paths.userData,
      backups: s['storage.backupsDir'],
      exports: s['storage.exportsDir'],
      projects: s['storage.projectsDir'],
      assets: s['storage.assetsDir']
    } as const
    const p = map[z.enum(['logs', 'userData', 'backups', 'exports', 'projects', 'assets']).parse(target)]
    fs.mkdirSync(p, { recursive: true })
    const err = await shell.openPath(p)
    if (err) throw new AppError('OPEN_FAILED', `Impossible d'ouvrir le dossier : ${err}`)
  })

  handle('app:chooseDirectory', async (key) => {
    const k = z.enum(['storage.projectsDir', 'storage.exportsDir', 'storage.assetsDir', 'storage.backupsDir']).parse(key)
    const win = BrowserWindow.getFocusedWindow()
    const opts = { properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'>, defaultPath: ctx.settings.get(k) }
    const res = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    if (res.canceled || !res.filePaths[0]) return null
    return ctx.settings.set(k, res.filePaths[0])
  })

  handle('app:checkFfmpeg', () => detectFfmpeg(ctx.settings.get('montage.ffmpegPath')))

  handle('app:wipeData', (confirmation) => {
    if (confirmation !== 'SUPPRIMER') throw new AppError('CONFIRMATION', 'Tapez SUPPRIMER pour confirmer.')
    ctx.backups.create('pre-restore')
    ctx.db.close()
    fs.rmSync(ctx.paths.db, { force: true })
    log.warn('Données locales supprimées à la demande de l’utilisateur')
    opts.onRestartRequired()
    return { restartRequired: true as const }
  })

  handle('app:relaunch', () => {
    app.relaunch()
    app.exit(0)
  })

  handle('window:setTheme', (theme) => {
    const t = z.enum(['dark', 'light']).parse(theme)
    for (const w of BrowserWindow.getAllWindows()) {
      try {
        w.setBackgroundColor(t === 'dark' ? '#0f0f10' : '#f9f9f9')
        if (process.platform !== 'darwin') {
          w.setTitleBarOverlay({ color: t === 'dark' ? '#0f0f10' : '#ffffff', symbolColor: t === 'dark' ? '#f1f1f1' : '#0f0f0f', height: 48 })
        }
      } catch {
        /* overlay non pris en charge */
      }
    }
  })
}
