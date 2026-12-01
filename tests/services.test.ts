import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SecretsService } from '../src/main/services/secrets'
import { BackupService } from '../src/main/services/backup'
import { SearchService } from '../src/main/services/search'
import { redact } from '../src/main/core/logger'
import { memoryDb } from './helpers'

const fakeEnc = {
  isAvailable: () => true,
  encrypt: (s: string) => new TextEncoder().encode([...s].reverse().join('')),
  decrypt: (b: Uint8Array) => [...new TextDecoder().decode(b)].reverse().join('')
}

describe('SecretsService', () => {
  it('chiffre, relit et supprime un secret sans jamais stocker le clair', async () => {
    const db = await memoryDb()
    const s = new SecretsService(db, fakeEnc)
    s.set('anthropic.apiKey', 'sk-ant-abc')
    const raw = db.get<{ value: Uint8Array }>('SELECT value FROM secrets')!
    expect(new TextDecoder().decode(raw.value)).not.toContain('sk-ant-abc')
    expect(s.get('anthropic.apiKey')).toBe('sk-ant-abc')
    expect(s.status().find((x) => x.key === 'anthropic.apiKey')!.configured).toBe(true)
    s.delete('anthropic.apiKey')
    expect(s.get('anthropic.apiKey')).toBeNull()
  })
  it('refuse d’enregistrer si le chiffrement est indisponible', async () => {
    const s = new SecretsService(await memoryDb(), { ...fakeEnc, isAvailable: () => false })
    expect(() => s.set('anthropic.apiKey', 'x')).toThrow(/chiffrement/)
  })
})

describe('BackupService', () => {
  it('crée, liste et refuse les chemins hors du dossier de sauvegarde', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csb-'))
    const b = new BackupService(await memoryDb(), () => dir, () => 2)
    const created = b.create('manual')
    expect(fs.readFileSync(created.file).subarray(0, 15).toString()).toBe('SQLite format 3')
    expect(b.list()).toHaveLength(1)
    expect(() => b.resolve('/etc/passwd')).toThrow()
    expect(b.resolve(created.file)).toBe(created.file)
    fs.rmSync(dir, { recursive: true })
  })
})

describe('SearchService', () => {
  it('trouve pages, paramètres et projets (insensible aux accents)', async () => {
    const db = await memoryDb()
    db.run("INSERT INTO projects (id, title, status_id) VALUES ('p1', 'Top 5 skins Brawl', 'writing')")
    const s = new SearchService(db)
    expect(s.query('chaines').some((r) => r.id === 'channels')).toBe(true)
    expect(s.query('brawl').find((r) => r.type === 'project')?.route).toBe('/scripts/p1')
    expect(s.query('ffmpeg').some((r) => r.type === 'setting')).toBe(true)
  })
})

describe('redact', () => {
  it('masque les clés dans les logs', () => {
    expect(redact('clé sk-ant-api03-XYZ_123 ok')).toBe('clé [REDACTED] ok')
  })
})
