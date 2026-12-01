import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { DiagnosticsInfo, StorageUsage } from '@shared/types'

/** Détecte FFmpeg (chemin configuré, sinon PATH) en exécutant réellement `ffmpeg -version`. */
export function detectFfmpeg(configured: string): Promise<DiagnosticsInfo['ffmpeg']> {
  const candidate = configured.trim() || (process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
  return new Promise((resolve) => {
    execFile(candidate, ['-hide_banner', '-version'], { timeout: 8000, windowsHide: true }, (err, stdout) => {
      if (err) {
        const notFound = (err as NodeJS.ErrnoException).code === 'ENOENT'
        resolve({
          found: false,
          path: configured || null,
          version: null,
          error: notFound
            ? "FFmpeg est introuvable. Installez-le ou indiquez le chemin de ffmpeg.exe."
            : `FFmpeg n'a pas pu être exécuté : ${err.message}`
        })
        return
      }
      const first = stdout.split('\n')[0] ?? ''
      const m = first.match(/ffmpeg version (\S+)/)
      resolve({ found: true, path: candidate, version: m ? m[1] : first.trim(), error: null })
    })
  })
}

/** Calcule la taille d'un dossier (récursif, limité pour rester rapide). */
export function dirSize(dir: string, limit = 50000): number {
  let total = 0
  let count = 0
  const stack = [dir]
  while (stack.length && count < limit) {
    const d = stack.pop()!
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(d, { withFileTypes: true })
    } catch {
      continue
    }
    for (const e of entries) {
      count++
      const p = path.join(d, e.name)
      try {
        if (e.isDirectory()) stack.push(p)
        else if (e.isFile()) total += fs.statSync(p).size
      } catch {
        /* fichier inaccessible */
      }
    }
  }
  return total
}

export function storageUsage(entries: { key: string; label: string; path: string }[]): StorageUsage[] {
  return entries.map((e) => {
    const exists = fs.existsSync(e.path)
    return { ...e, exists, size: exists ? (fs.statSync(e.path).isDirectory() ? dirSize(e.path) : fs.statSync(e.path).size) : 0 }
  })
}
