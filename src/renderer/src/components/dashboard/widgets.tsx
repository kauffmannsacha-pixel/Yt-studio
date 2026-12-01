import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarClock, DollarSign, Eye, FileText, Film, Lightbulb, PlayCircle, Trophy, Tv, Users } from 'lucide-react'
import clsx from 'clsx'
import type { DashboardData, DashboardWidgetId, VideoSummary } from '@shared/types'
import { fmtCompact, fmtDate, fmtDateTime, fmtMoney, fmtMoneyCompact, fmtNumber, fmtSigned } from '@/lib/format'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Badge } from '../ui/Field'
import { Button } from '../ui/Button'
import { ChannelsCompareChart, SingleSeriesChart } from './charts'

export const WIDGET_META: Record<DashboardWidgetId, { label: string; span: string }> = {
  kpis: { label: 'Indicateurs clés', span: 'col-span-12' },
  viewsChart: { label: 'Évolution des vues', span: 'col-span-12 xl:col-span-8' },
  topVideos: { label: 'Meilleures performances', span: 'col-span-12 xl:col-span-4' },
  subscribersChart: { label: 'Évolution des abonnés', span: 'col-span-12 lg:col-span-6' },
  revenueChart: { label: 'Revenus estimés', span: 'col-span-12 lg:col-span-6' },
  channelsCompare: { label: 'Comparaison des chaînes', span: 'col-span-12' },
  latestVideos: { label: 'Dernières vidéos publiées', span: 'col-span-12 lg:col-span-6' },
  upcoming: { label: 'Prochaines publications', span: 'col-span-12 lg:col-span-6' },
  scriptsInProgress: { label: 'Scripts en cours', span: 'col-span-12 lg:col-span-6' },
  production: { label: 'Production de Shorts', span: 'col-span-12 lg:col-span-6' },
  aiInsights: { label: 'Alertes et recommandations IA', span: 'col-span-12' }
}

const noChannel = (
  <EmptyState
    compact
    icon={<Tv size={20} />}
    title="Aucune donnée YouTube"
    description="Connectez une chaîne pour afficher des statistiques réelles. Rien n'est affiché tant que les données ne sont pas synchronisées."
    action={
      <Link to="/channels">
        <Button size="sm" variant="primary">Ajouter une chaîne</Button>
      </Link>
    }
  />
)
const noStats = (
  <EmptyState
    compact
    icon={<BarChart3 size={20} />}
    title="Statistiques non synchronisées"
    description="Les chaînes sont ajoutées mais aucune statistique n'a encore été récupérée depuis YouTube Analytics."
  />
)

function needStats(d: DashboardData): ReactNode | null {
  if (!d.channelsConnected) return noChannel
  if (!d.hasStats) return noStats
  return null
}

function Kpi({ icon, label, value, sub, tone = 'accent', delta }: { icon: ReactNode; label: string; value: string; sub?: string; tone?: 'accent' | 'violet' | 'success' | 'brand'; delta?: number | null }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <span
          className={clsx(
            'grid h-9 w-9 place-items-center rounded-lg',
            tone === 'accent' && 'bg-accent/15 text-accent',
            tone === 'violet' && 'bg-violet/15 text-violet',
            tone === 'success' && 'bg-success/15 text-success',
            tone === 'brand' && 'bg-brand/15 text-brand'
          )}
        >
          {icon}
        </span>
        <span className="text-xs text-muted">{label}</span>
      </div>
      <p className="mt-3 text-[26px] font-semibold tabular-nums leading-none">{value}</p>
      <div className="mt-2 flex h-4 items-center gap-1 text-xs text-muted">
        {delta != null && delta !== 0 && (
          <span className={clsx('inline-flex items-center', delta > 0 ? 'text-success' : 'text-danger')}>
            {delta > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          </span>
        )}
        {sub}
      </div>
    </Card>
  )
}

function KpisWidget({ d }: { d: DashboardData }) {
  const k = d.kpis
  const yt = d.hasStats
  const na = d.channelsConnected ? 'Synchronisation requise' : 'Aucune chaîne connectée'
  return (
    <div className="grid grid-cols-3 gap-3 xl:grid-cols-6">
      <Kpi icon={<Eye size={18} />} label="Vues sur la période" value={fmtCompact(k.viewsPeriod)} sub={yt ? `${fmtNumber(k.viewsPeriod)} vues` : na} />
      <Kpi icon={<Eye size={18} />} label="Vues (7 derniers jours)" value={fmtCompact(k.views7d)} sub={yt ? `Total chaînes : ${fmtCompact(k.viewsTotal)}` : na} />
      <Kpi icon={<Users size={18} />} tone="violet" label="Abonnés gagnés" value={k.subscribersGained == null ? '—' : fmtSigned(k.subscribersGained)} sub={yt ? `Solde net : ${fmtSigned(k.subscribersNet)}` : na} delta={k.subscribersNet} />
      <Kpi icon={<DollarSign size={18} />} tone="success" label="Revenus estimés" value={fmtMoneyCompact(k.revenue)} sub={yt ? fmtMoney(k.revenue) : na} />
      <Kpi icon={<PlayCircle size={18} />} tone="brand" label="Shorts publiés" value={fmtNumber(k.shortsPublished)} sub={`Moy. ${fmtCompact(k.avgViewsPerVideo)} vues / vidéo`} />
      <Kpi icon={<Film size={18} />} label="Shorts en préparation" value={fmtNumber(k.shortsInPreparation)} sub={`${fmtNumber(k.shortsDone)} terminés`} />
    </div>
  )
}

function VideoList({ videos }: { videos: VideoSummary[] }) {
  return (
    <ul className="divide-y divide-line">
      {videos.map((v) => (
        <li key={v.id} className="flex items-center gap-3 px-4 py-2.5">
          <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-hover">
            {v.thumbnailUrl ? <img src={v.thumbnailUrl} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-subtle"><Film size={16} /></div>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[13px] leading-snug">{v.title}</p>
            <p className="mt-0.5 text-xs text-muted">{v.channelName ?? '—'} · {fmtDate(v.publishedAt)}</p>
          </div>
          <span className="shrink-0 text-[13px] font-medium tabular-nums">{fmtCompact(v.views)} vues</span>
        </li>
      ))}
    </ul>
  )
}

export function renderWidget(id: DashboardWidgetId, d: DashboardData): ReactNode {
  const range = `${fmtDate(d.period.from, { day: 'numeric', month: 'short' })} – ${fmtDate(d.period.to)}`
  switch (id) {
    case 'kpis':
      return <KpisWidget d={d} />
    case 'viewsChart':
      return (
        <Card className="h-full">
          <CardHeader title="Évolution des vues" subtitle={range} />
          <div className="px-2 pb-3 pt-2">{needStats(d) ?? <SingleSeriesChart data={d.views} name="Vues" />}</div>
        </Card>
      )
    case 'subscribersChart':
      return (
        <Card className="h-full">
          <CardHeader title="Évolution des abonnés" subtitle={`Solde quotidien (gagnés − perdus) · ${range}`} />
          <div className="px-2 pb-3 pt-2">{needStats(d) ?? <SingleSeriesChart data={d.subscribers} name="Abonnés" format={fmtSigned} />}</div>
        </Card>
      )
    case 'revenueChart':
      return (
        <Card className="h-full">
          <CardHeader title="Revenus estimés" subtitle={range} />
          <div className="px-2 pb-3 pt-2">
            {needStats(d) ?? (d.revenue.every((p) => p.value === 0) ? (
              <EmptyState compact icon={<DollarSign size={20} />} title="Aucun revenu sur la période" description="YouTube ne renvoie des revenus que pour les chaînes monétisées et autorisées (portée « monetary »)." />
            ) : (
              <SingleSeriesChart data={d.revenue} name="Revenus" format={fmtMoneyCompact} />
            ))}
          </div>
        </Card>
      )
    case 'channelsCompare':
      return (
        <Card>
          <CardHeader title="Comparaison des vues par chaîne" subtitle={range} />
          <div className="px-2 pb-3 pt-2">
            {needStats(d) ?? (d.viewsByChannel.length < 2 ? (
              <EmptyState compact icon={<Tv size={20} />} title="Une seule chaîne" description="Ajoutez au moins deux chaînes pour les comparer." />
            ) : (
              <ChannelsCompareChart series={d.viewsByChannel} />
            ))}
          </div>
        </Card>
      )
    case 'topVideos':
      return (
        <Card className="h-full">
          <CardHeader title="Meilleures performances" subtitle="Vidéos publiées sur la période" />
          <div className="pt-2">
            {d.topVideos.length ? <VideoList videos={d.topVideos} /> : d.channelsConnected ? (
              <EmptyState compact icon={<Trophy size={20} />} title="Aucune vidéo sur la période" />
            ) : noChannel}
          </div>
        </Card>
      )
    case 'latestVideos':
      return (
        <Card className="h-full">
          <CardHeader title="Dernières vidéos publiées" />
          <div className="pt-2">
            {d.latestVideos.length ? <VideoList videos={d.latestVideos} /> : d.channelsConnected ? (
              <EmptyState compact icon={<PlayCircle size={20} />} title="Aucune vidéo synchronisée" />
            ) : noChannel}
          </div>
        </Card>
      )
    case 'upcoming':
      return (
        <Card className="h-full">
          <CardHeader title="Prochaines publications" actions={<Link to="/publication" className="text-xs font-medium text-accent hover:underline">Voir le calendrier</Link>} />
          <div className="pt-2">
            {d.upcoming.length ? (
              <ul className="divide-y divide-line">
                {d.upcoming.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-4 py-2.5">
                    <CalendarClock size={16} className="text-accent" />
                    <span className="flex-1 truncate">{u.title}</span>
                    <span className="text-xs text-muted">{fmtDateTime(u.scheduledAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={<CalendarClock size={20} />} title="Aucune publication programmée" description="Les publications programmées depuis la page Publication apparaîtront ici." />
            )}
          </div>
        </Card>
      )
    case 'scriptsInProgress':
      return (
        <Card className="h-full">
          <CardHeader title="Scripts en cours" actions={<Link to="/scripts" className="text-xs font-medium text-accent hover:underline">Tous les scripts</Link>} />
          <div className="pt-2">
            {d.scriptsInProgress.length ? (
              <ul className="divide-y divide-line">
                {d.scriptsInProgress.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                    <FileText size={16} className="text-muted" />
                    <span className="flex-1 truncate">{s.title}</span>
                    <Badge color={s.statusColor}>{s.status}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={<FileText size={20} />} title="Aucun script en cours" description="Les projets en écriture ou en montage s'afficheront ici." />
            )}
          </div>
        </Card>
      )
    case 'production': {
      const total = d.production.reduce((a, p) => a + p.count, 0)
      return (
        <Card className="h-full">
          <CardHeader title="Production de Shorts" subtitle={`${total} projet${total > 1 ? 's' : ''} (hors archives)`} />
          <ul className="space-y-2.5 px-4 pb-4 pt-3">
            {d.production.map((p) => (
              <li key={p.statusId} className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                <span className="w-28 text-[13px]">{p.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover">
                  <div className="h-full rounded-full" style={{ width: total ? `${(p.count / total) * 100}%` : '0%', background: p.color }} />
                </div>
                <span className="w-8 text-right text-[13px] font-medium tabular-nums">{p.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      )
    }
    case 'aiInsights':
      return (
        <Card>
          <CardHeader title="Alertes et recommandations IA" />
          <EmptyState
            compact
            icon={<Lightbulb size={20} />}
            title="Aucune recommandation pour le moment"
            description="Les recommandations IA seront générées à partir de vos statistiques réelles et de vos analyses de Shorts, avec une clé API Anthropic configurée. Aucun conseil n'est inventé sans données."
            action={
              <Link to="/settings/ai">
                <Button size="sm">Configurer l'IA</Button>
              </Link>
            }
          />
        </Card>
      )
  }
}
