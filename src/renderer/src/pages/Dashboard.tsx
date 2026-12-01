import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye, EyeOff, GripVertical, LayoutDashboard, RefreshCw, RotateCcw, Tv } from 'lucide-react'
import clsx from 'clsx'
import type { DashboardWidgetConfig, PeriodInput } from '@shared/types'
import { api } from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import { useSettings } from '@/lib/settings'
import { fmtRelative } from '@/lib/format'
import { PageHeader } from '@/components/layout/AppShell'
import { PeriodSelector } from '@/components/dashboard/PeriodSelector'
import { WIDGET_META, renderWidget } from '@/components/dashboard/widgets'
import { Button } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/EmptyState'

function greeting(): string {
  const h = new Date().getHours()
  return h < 6 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir'
}

export function DashboardPage() {
  const { settings, update } = useSettings()
  const period: PeriodInput = settings?.['dashboard.period'] ?? { preset: 'last30' }
  const [customizing, setCustomizing] = useState(false)
  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>([])
  const { data, error, loading, reload } = useAsync(() => api('dashboard:get', period), [JSON.stringify(period)])

  useEffect(() => {
    if (settings) setWidgets(settings['dashboard.widgets'])
  }, [settings])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  const onDragEnd = (e: DragEndEvent): void => {
    if (!e.over || e.active.id === e.over.id) return
    const from = widgets.findIndex((w) => w.id === e.active.id)
    const to = widgets.findIndex((w) => w.id === e.over!.id)
    const next = arrayMove(widgets, from, to)
    setWidgets(next)
    void update('dashboard.widgets', next)
  }
  const toggle = (id: string): void => {
    const next = widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    setWidgets(next)
    void update('dashboard.widgets', next)
  }

  const shown = customizing ? widgets : widgets.filter((w) => w.visible)

  return (
    <div className="pb-10">
      <PageHeader
        title={`${greeting()} !`}
        subtitle="Tableau de bord de vos chaînes et de votre production de Shorts."
        actions={
          <>
            <Button variant="ghost" icon={<RefreshCw size={15} />} onClick={reload} loading={loading} aria-label="Actualiser">
              Actualiser
            </Button>
            <Button
              variant={customizing ? 'primary' : 'secondary'}
              icon={<LayoutDashboard size={15} />}
              onClick={() => setCustomizing((c) => !c)}
            >
              {customizing ? 'Terminer' : 'Personnaliser'}
            </Button>
            <PeriodSelector value={period} onChange={(p) => void update('dashboard.period', p)} />
          </>
        }
      />

      <div className="px-8">
        {data && data.channelsConnected === 0 && (
          <div className="mb-4 flex items-center gap-4 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3">
            <Tv size={20} className="shrink-0 text-accent" />
            <div className="flex-1">
              <p className="text-[13px] font-medium">Aucune chaîne YouTube connectée</p>
              <p className="text-xs text-muted">
                Les vues, abonnés et revenus proviennent uniquement de YouTube. Les compteurs de production ci-dessous sont calculés depuis votre base locale.
              </p>
            </div>
            <Link to="/channels">
              <Button size="sm" variant="primary">Connecter une chaîne</Button>
            </Link>
          </div>
        )}
        {data && data.channelsConnected > 0 && (
          <p className="mb-3 text-xs text-muted">Dernière synchronisation YouTube : {fmtRelative(data.lastSyncAt)}</p>
        )}
        {customizing && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-2.5 text-xs text-muted">
            <span>Glissez les blocs pour les réorganiser, cliquez sur l'œil pour les masquer ou les afficher.</span>
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCcw size={13} />}
              onClick={() => {
                const def = widgets.map((w) => ({ ...w, visible: true })).sort((a, b) => Object.keys(WIDGET_META).indexOf(a.id) - Object.keys(WIDGET_META).indexOf(b.id))
                setWidgets(def)
                void update('dashboard.widgets', def)
              }}
            >
              Disposition par défaut
            </Button>
          </div>
        )}

        {error && <ErrorState message={error} onRetry={reload} />}
        {!data && !error && (
          <div className="grid grid-cols-12 gap-4">
            <Skeleton className="col-span-12 h-32" />
            <Skeleton className="col-span-8 h-72" />
            <Skeleton className="col-span-4 h-72" />
          </div>
        )}
        {data && (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={shown.map((w) => w.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-12 gap-4">
                {shown.map((w) => (
                  <SortableWidget key={w.id} config={w} customizing={customizing} onToggle={() => toggle(w.id)}>
                    {renderWidget(w.id, data)}
                  </SortableWidget>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  )
}

function SortableWidget({ config, customizing, onToggle, children }: { config: DashboardWidgetConfig; customizing: boolean; onToggle: () => void; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: config.id, disabled: !customizing })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={clsx(WIDGET_META[config.id].span, 'relative', isDragging && 'z-20 opacity-80', customizing && 'rounded-xl outline-dashed outline-1 outline-offset-4 outline-line')}
    >
      {customizing && (
        <div className="absolute -top-3 right-3 z-10 flex items-center gap-1 rounded-full border border-line bg-elevated px-1 py-0.5 shadow">
          <button {...attributes} {...listeners} className="cursor-grab rounded-full p-1 text-muted hover:text-fg active:cursor-grabbing" aria-label={`Déplacer ${WIDGET_META[config.id].label}`}>
            <GripVertical size={14} />
          </button>
          <span className="pr-1 text-[11px] text-muted">{WIDGET_META[config.id].label}</span>
          <button onClick={onToggle} className="rounded-full p-1 text-muted hover:text-fg" aria-label={config.visible ? 'Masquer' : 'Afficher'}>
            {config.visible ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
        </div>
      )}
      <div className={clsx('h-full', customizing && !config.visible && 'opacity-35')}>{children}</div>
    </div>
  )
}
