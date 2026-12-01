import { app, BrowserWindow, shell } from 'electron'
import path from 'node:path'
import { createContext, type AppContext } from './context'
import { registerIpc } from './ipc'
import { logger } from './core/logger'

const log = logger.scope('main')
let ctx: AppContext | null = null
let restartPending = false

// Une seule instance de l'application.
if (!app.requestSingleInstanceLock()) app.quit()

function createWindow(): BrowserWindow {
  const dark = (ctx?.settings.get('ui.theme') ?? 'dark') !== 'light'
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    title: 'ClipStudio OS',
    backgroundColor: dark ? '#0f0f10' : '#f9f9f9',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    titleBarOverlay:
      process.platform === 'darwin'
        ? undefined
        : { color: dark ? '#0f0f10' : '#ffffff', symbolColor: dark ? '#f1f1f1' : '#0f0f0f', height: 48 },
    icon: path.join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())

  // Aucun lien ne s'ouvre dans l'application : les URL https sont ouvertes dans le navigateur.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://') && !url.startsWith(process.env.ELECTRON_RENDERER_URL ?? '\u0000')) e.preventDefault()
  })

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void win.loadFile(path.join(__dirname, '../renderer/index.html'))
  return win
}

app.on('second-instance', () => {
  const w = BrowserWindow.getAllWindows()[0]
  if (w) {
    if (w.isMinimized()) w.restore()
    w.focus()
  }
})

app.whenReady().then(async () => {
  const logsDir = path.join(app.getPath('userData'), 'logs')
  logger.init(logsDir, app.isPackaged ? 'info' : 'debug')
  log.info(`Démarrage de ClipStudio OS ${app.getVersion()} (${process.platform} ${process.arch})`)
  try {
    ctx = await createContext(logsDir)
  } catch (e) {
    log.error("Impossible d'ouvrir la base de données", e)
    const { dialog } = await import('electron')
    dialog.showErrorBox('ClipStudio OS', "La base de données locale n'a pas pu être ouverte. Consultez les logs :\n" + logsDir)
    app.exit(1)
    return
  }
  registerIpc(ctx, { onRestartRequired: () => (restartPending = true) })
  try {
    if (ctx.settings.get('backup.auto')) ctx.backups.autoBackupIfDue()
  } catch (e) {
    log.warn('Sauvegarde automatique impossible', e)
  }
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

process.on('uncaughtException', (e) => log.error('Exception non gérée', e))
process.on('unhandledRejection', (e) => log.error('Promesse rejetée non gérée', e))

app.on('before-quit', () => {
  if (ctx && !restartPending) {
    try {
      ctx.db.close()
    } catch (e) {
      log.error('Erreur à la fermeture de la base', e)
    }
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
