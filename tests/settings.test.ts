import { describe, expect, it } from 'vitest'
import { SettingsRepository, defaultSettings } from '../src/main/db/repositories/settings'
import { memoryDb } from './helpers'

const defaults = defaultSettings({ projects: '/p', exports: '/e', assets: '/a', backups: '/b' })

describe('SettingsRepository', () => {
  it('renvoie les valeurs par défaut', async () => {
    const repo = new SettingsRepository(await memoryDb(), defaults)
    expect(repo.get('ui.theme')).toBe('dark')
    expect(repo.get('dashboard.widgets').length).toBeGreaterThan(5)
  })
  it('enregistre une valeur valide', async () => {
    const repo = new SettingsRepository(await memoryDb(), defaults)
    repo.set('ui.theme', 'light')
    expect(repo.get('ui.theme')).toBe('light')
  })
  it('refuse une valeur invalide ou une clé inconnue', async () => {
    const repo = new SettingsRepository(await memoryDb(), defaults)
    expect(() => repo.set('ui.theme', 'rose')).toThrow(/invalide/)
    expect(() => repo.set('montage.fps', 999)).toThrow()
    // @ts-expect-error clé inconnue
    expect(() => repo.set('hack', 1)).toThrow(/inconnu/)
  })
  it('ne mute pas les valeurs par défaut', async () => {
    const repo = new SettingsRepository(await memoryDb(), defaults)
    repo.set('dashboard.widgets', [{ id: 'kpis', visible: false }])
    const w = repo.get('dashboard.widgets')
    expect(w[0]).toEqual({ id: 'kpis', visible: false })
    expect(w.length).toBe(defaults['dashboard.widgets'].length)
    expect(defaults['dashboard.widgets'][0].visible).toBe(true)
  })
})
