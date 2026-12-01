import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { Database } from '../src/main/db/database'
import { MIGRATIONS } from '../src/main/db/migrations'
import { memoryDb } from './helpers'

const TABLES = [
  'channels', 'channel_stats', 'projects', 'project_pages', 'scripts', 'videos', 'video_analysis', 'analysis_timeline',
  'montage_profiles', 'montage_profile_elements', 'shot_lists', 'shots', 'media_assets', 'montage_versions',
  'publications', 'publication_queue', 'tags', 'settings', 'ai_jobs', 'ai_history', 'archives'
]

describe('Database', () => {
  it('applique toutes les migrations et crée les tables du cahier des charges', async () => {
    const db = await memoryDb()
    expect(db.schemaVersion).toBe(MIGRATIONS.at(-1)!.version)
    const names = db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table'").map((r) => r.name)
    for (const t of TABLES) expect(names).toContain(t)
  })

  it('initialise les statuts de projet par défaut', async () => {
    const db = await memoryDb()
    const s = db.all<{ id: string }>('SELECT id FROM project_statuses ORDER BY position').map((r) => r.id)
    expect(s).toEqual(['not_started', 'writing', 'editing', 'done', 'abandoned'])
  })

  it('applique les clés étrangères', async () => {
    const db = await memoryDb()
    expect(() => db.run("INSERT INTO projects (id, title, status_id) VALUES ('p1', 'Test', 'inexistant')")).toThrow()
  })

  it('annule une transaction en cas d’erreur', async () => {
    const db = await memoryDb()
    expect(() =>
      db.transaction(() => {
        db.run("INSERT INTO tags (id, name) VALUES ('t1', 'a')")
        db.run("INSERT INTO tags (id, name) VALUES ('t2', 'a')") // doublon → erreur
      })
    ).toThrow()
    expect(db.get<{ n: number }>('SELECT COUNT(*) AS n FROM tags')!.n).toBe(0)
  })

  it('persiste sur disque et rouvre sans rejouer les migrations', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-'))
    const file = path.join(dir, 'db.sqlite')
    const db = await Database.open(file)
    db.run("INSERT INTO tags (id, name) VALUES ('t1', 'gaming')")
    db.close()
    const again = await Database.open(file)
    expect(again.get<{ name: string }>('SELECT name FROM tags')!.name).toBe('gaming')
    // les clés étrangères restent actives après export
    expect(() => again.run("INSERT INTO projects (id, title, status_id) VALUES ('p', 'x', 'nope')")).toThrow()
    again.close()
    fs.rmSync(dir, { recursive: true })
  })
})
