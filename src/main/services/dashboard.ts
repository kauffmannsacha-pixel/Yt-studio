import type { DashboardData, PeriodInput, SeriesPoint, VideoSummary } from '@shared/types'
import { eachDay, resolvePeriod, shiftDays, toIsoDate } from '@shared/period'
import type { Database } from '../db/database'

type N = number | null

/**
 * Agrège les données du tableau de bord à partir de la base locale UNIQUEMENT.
 * Aucune valeur n'est inventée : si aucune statistique n'a été synchronisée,
 * les indicateurs YouTube valent null et l'interface affiche un état vide.
 */
export class DashboardService {
  constructor(private db: Database) {}

  get(input: PeriodInput, now: Date = new Date()): DashboardData {
    const period = resolvePeriod(input, now)
    const { from, to } = period
    const today = toIsoDate(now)

    const channelsConnected = Number(this.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM channels')?.n ?? 0)
    const statsCount = Number(this.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM channel_stats')?.n ?? 0)
    const hasStats = statsCount > 0
    const lastSyncAt = (this.db.get<{ t: string | null }>('SELECT MAX(last_synced_at) AS t FROM channels')?.t ?? null) as string | null

    const sumStat = (col: string, f: string, t: string): N => {
      if (!hasStats) return null
      const r = this.db.get<{ v: N }>(`SELECT SUM(${col}) AS v FROM channel_stats WHERE date BETWEEN ? AND ?`, [f, t])
      return r?.v == null ? null : Number(r.v)
    }

    const daily = (expr: string): SeriesPoint[] => {
      if (!hasStats) return []
      const rows = this.db.all<{ date: string; v: N }>(
        `SELECT date, ${expr} AS v FROM channel_stats WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date`,
        [from, to]
      )
      const map = new Map(rows.map((r) => [r.date, r.v == null ? 0 : Number(r.v)]))
      return eachDay(from, to).map((date) => ({ date, value: map.get(date) ?? 0 }))
    }

    const viewsTotalRow = this.db.get<{ v: N }>(
      'SELECT SUM(view_count) AS v FROM channels WHERE view_count IS NOT NULL'
    )
    const viewsTotal = channelsConnected && viewsTotalRow?.v != null ? Number(viewsTotalRow.v) : null

    const gained = sumStat('subscribers_gained', from, to)
    const lost = sumStat('subscribers_lost', from, to)

    const viewsByChannel = hasStats
      ? this.db
          .all<{ id: string; name: string }>('SELECT id, name FROM channels ORDER BY name')
          .map((c) => {
            const rows = this.db.all<{ date: string; v: number }>(
              'SELECT date, views AS v FROM channel_stats WHERE channel_id = ? AND date BETWEEN ? AND ? ORDER BY date',
              [c.id, from, to]
            )
            const map = new Map(rows.map((r) => [r.date, Number(r.v ?? 0)]))
            return { channelId: c.id, channelName: c.name, points: eachDay(from, to).map((date) => ({ date, value: map.get(date) ?? 0 })) }
          })
      : []

    const mapVideo = (r: Record<string, unknown>): VideoSummary => ({
      id: String(r.id),
      youtubeId: (r.youtube_video_id as string) ?? null,
      title: String(r.title),
      thumbnailUrl: (r.thumbnail_url as string) ?? null,
      channelName: (r.channel_name as string) ?? null,
      publishedAt: (r.published_at as string) ?? null,
      views: r.view_count == null ? null : Number(r.view_count),
      likes: r.like_count == null ? null : Number(r.like_count)
    })
    const videoSelect = `SELECT v.*, c.name AS channel_name FROM videos v LEFT JOIN channels c ON c.id = v.channel_id
       WHERE v.published_at IS NOT NULL`
    const topVideos = this.db
      .all(`${videoSelect} AND substr(v.published_at,1,10) BETWEEN ? AND ? AND v.view_count IS NOT NULL ORDER BY v.view_count DESC LIMIT 5`, [from, to])
      .map(mapVideo)
    const latestVideos = this.db.all(`${videoSelect} ORDER BY v.published_at DESC LIMIT 5`).map(mapVideo)

    const shortsPublished = Number(
      this.db.get<{ n: number }>(
        `SELECT COUNT(*) AS n FROM videos WHERE is_short = 1 AND published_at IS NOT NULL AND substr(published_at,1,10) BETWEEN ? AND ?`,
        [from, to]
      )?.n ?? 0
    )
    const avgRow = this.db.get<{ v: N }>(
      `SELECT AVG(view_count) AS v FROM videos WHERE published_at IS NOT NULL AND view_count IS NOT NULL AND substr(published_at,1,10) BETWEEN ? AND ?`,
      [from, to]
    )

    const production = this.db
      .all<{ id: string; label: string; color: string; n: number }>(
        `SELECT s.id, s.label, s.color, COUNT(p.id) AS n FROM project_statuses s
         LEFT JOIN projects p ON p.status_id = s.id AND p.archived_at IS NULL
         GROUP BY s.id ORDER BY s.position`
      )
      .map((r) => ({ statusId: r.id, label: r.label, color: r.color, count: Number(r.n) }))
    const countKind = (kind: string): number =>
      Number(
        this.db.get<{ n: number }>(
          `SELECT COUNT(*) AS n FROM projects p JOIN project_statuses s ON s.id = p.status_id WHERE s.kind = ? AND p.archived_at IS NULL`,
          [kind]
        )?.n ?? 0
      )

    const upcoming = this.db
      .all<{ id: string; title: string; scheduled_at: string; channel_name: string | null; status: string }>(
        `SELECT p.id, p.title, p.scheduled_at, c.name AS channel_name, p.status FROM publications p
         LEFT JOIN channels c ON c.id = p.channel_id
         WHERE p.scheduled_at IS NOT NULL AND p.status IN ('ready','scheduled') AND p.scheduled_at >= ?
         ORDER BY p.scheduled_at LIMIT 5`,
        [today]
      )
      .map((r) => ({ id: r.id, title: r.title, scheduledAt: r.scheduled_at, channelName: r.channel_name, status: r.status }))

    const scriptsInProgress = this.db
      .all<{ id: string; title: string; label: string; color: string; updated_at: string; planned_publish_at: string | null }>(
        `SELECT p.id, p.title, s.label, s.color, p.updated_at, p.planned_publish_at FROM projects p
         JOIN project_statuses s ON s.id = p.status_id
         WHERE s.kind = 'active' AND p.archived_at IS NULL ORDER BY p.updated_at DESC LIMIT 6`
      )
      .map((r) => ({ id: r.id, title: r.title, status: r.label, statusColor: r.color, updatedAt: r.updated_at, plannedAt: r.planned_publish_at }))

    return {
      period,
      channelsConnected,
      hasStats,
      lastSyncAt,
      kpis: {
        viewsTotal,
        viewsPeriod: sumStat('views', from, to),
        views7d: sumStat('views', shiftDays(today, -6), today),
        subscribersGained: gained,
        subscribersNet: gained == null ? null : gained - (lost ?? 0),
        revenue: sumStat('estimated_revenue', from, to),
        avgViewsPerVideo: avgRow?.v == null ? null : Math.round(Number(avgRow.v)),
        shortsPublished,
        shortsInPreparation: countKind('todo') + countKind('active'),
        shortsDone: countKind('done')
      },
      views: daily('SUM(views)'),
      subscribers: daily('SUM(COALESCE(subscribers_gained,0) - COALESCE(subscribers_lost,0))'),
      revenue: daily('SUM(estimated_revenue)'),
      viewsByChannel,
      topVideos,
      latestVideos,
      upcoming,
      scriptsInProgress,
      production
    }
  }
}
