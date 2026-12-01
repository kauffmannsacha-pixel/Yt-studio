import { describe, expect, it } from 'vitest'
import { DashboardService } from '../src/main/services/dashboard'
import { memoryDb } from './helpers'

const now = new Date(2026, 11, 10)

describe('DashboardService', () => {
  it('base vide : aucune statistique inventée', async () => {
    const d = new DashboardService(await memoryDb()).get({ preset: 'last30' }, now)
    expect(d.channelsConnected).toBe(0)
    expect(d.hasStats).toBe(false)
    expect(d.kpis.viewsPeriod).toBeNull()
    expect(d.kpis.subscribersGained).toBeNull()
    expect(d.kpis.revenue).toBeNull()
    expect(d.views).toEqual([])
    expect(d.topVideos).toEqual([])
    expect(d.kpis.shortsPublished).toBe(0)
    expect(d.production.map((p) => p.count)).toEqual([0, 0, 0, 0, 0])
  })

  it('agrège les statistiques stockées sur la période', async () => {
    const db = await memoryDb()
    db.run("INSERT INTO channels (id, name, view_count) VALUES ('c1', 'A', 1000), ('c2', 'B', 500)")
    db.run(`INSERT INTO channel_stats (channel_id, date, views, subscribers_gained, subscribers_lost, estimated_revenue) VALUES
      ('c1', '2026-12-09', 100, 10, 2, 1.5), ('c2', '2026-12-09', 50, 5, 0, 0.5),
      ('c1', '2026-12-01', 30, 1, 0, 0), ('c1', '2026-10-01', 9999, 99, 0, 99)`)
    db.run("INSERT INTO projects (id, title, status_id) VALUES ('p1', 'Idée', 'writing'), ('p2', 'Fini', 'done')")
    db.run("INSERT INTO projects (id, title, status_id, archived_at) VALUES ('p3', 'Vieux', 'abandoned', '2026-01-01')")
    const d = new DashboardService(db).get({ preset: 'last30' }, now)
    expect(d.hasStats).toBe(true)
    expect(d.kpis.viewsPeriod).toBe(180)
    expect(d.kpis.views7d).toBe(150)
    expect(d.kpis.subscribersGained).toBe(16)
    expect(d.kpis.subscribersNet).toBe(14)
    expect(d.kpis.revenue).toBeCloseTo(2)
    expect(d.kpis.viewsTotal).toBe(1500)
    expect(d.views).toHaveLength(30)
    expect(d.views.find((p) => p.date === '2026-12-09')!.value).toBe(150)
    expect(d.viewsByChannel).toHaveLength(2)
    expect(d.kpis.shortsInPreparation).toBe(1)
    expect(d.kpis.shortsDone).toBe(1)
    expect(d.scriptsInProgress.map((s) => s.id)).toEqual(['p1'])
  })
})
