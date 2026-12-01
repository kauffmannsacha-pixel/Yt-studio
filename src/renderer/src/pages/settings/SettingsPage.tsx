import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/AppShell'
import { Tabs } from '@/components/ui/Tabs'
import { Card } from '@/components/ui/Card'
import { GeneralTab } from './GeneralTab'
import { AiTab } from './AiTab'
import { YoutubeTab } from './YoutubeTab'
import { MontageTab } from './MontageTab'
import { StorageTab } from './StorageTab'
import { SecurityTab } from './SecurityTab'
import { AppTab } from './AppTab'

const TABS = [
  { id: 'general', label: 'Général' },
  { id: 'ai', label: 'IA' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'montage', label: 'Montage' },
  { id: 'storage', label: 'Stockage' },
  { id: 'security', label: 'Sécurité' },
  { id: 'app', label: 'Application' }
] as const
type TabId = (typeof TABS)[number]['id']

export function SettingsPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const current: TabId = (TABS.find((t) => t.id === tab)?.id ?? 'general') as TabId
  const Comp = { general: GeneralTab, ai: AiTab, youtube: YoutubeTab, montage: MontageTab, storage: StorageTab, security: SecurityTab, app: AppTab }[current]
  return (
    <div className="pb-10">
      <PageHeader title="Paramètres" subtitle="Personnalisez ClipStudio OS selon vos besoins." />
      <div className="px-8">
        <Tabs items={[...TABS]} value={current} onChange={(t) => navigate(`/settings/${t}`)} />
        <div className="mt-5 max-w-4xl animate-fadein" key={current}>
          <Comp />
        </div>
      </div>
    </div>
  )
}

export function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="mb-4 px-5 py-4">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      <div className="mt-2 divide-y divide-line">{children}</div>
    </Card>
  )
}
