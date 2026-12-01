import { describe, expect, it } from 'vitest'
import { eachDay, resolvePeriod } from '../src/shared/period'

const now = new Date(2026, 11, 3) // mercredi 3 décembre 2026

describe('resolvePeriod', () => {
  it('semaine commençant le lundi', () => {
    expect(resolvePeriod({ preset: 'week' }, now)).toMatchObject({ from: '2026-11-30', to: '2026-12-03' })
  })
  it('mois, 30 j, 90 j, année', () => {
    expect(resolvePeriod({ preset: 'month' }, now).from).toBe('2026-12-01')
    expect(resolvePeriod({ preset: 'last30' }, now).from).toBe('2026-11-04')
    expect(resolvePeriod({ preset: 'last90' }, now).from).toBe('2026-09-05')
    expect(resolvePeriod({ preset: 'year' }, now).from).toBe('2026-01-01')
  })
  it('période personnalisée validée', () => {
    expect(resolvePeriod({ preset: 'custom', from: '2026-01-10', to: '2026-02-01' }, now)).toMatchObject({ from: '2026-01-10', to: '2026-02-01' })
    expect(() => resolvePeriod({ preset: 'custom', from: '2026-02-10', to: '2026-02-01' }, now)).toThrow(/précéder/)
    expect(() => resolvePeriod({ preset: 'custom' }, now)).toThrow()
  })
  it('eachDay inclut les bornes', () => {
    expect(eachDay('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02'])
  })
})
