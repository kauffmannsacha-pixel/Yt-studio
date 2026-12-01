import { FolderOpen, RefreshCw } from 'lucide-react'
import type { SettingKey } from '@shared/types'
import { api } from '@/lib/api'
import { useSettings } from '@/lib/settings'
import { useAsync } from '@/lib/useAsync'
import { fmtBytes } from '@/lib/format'
import { useToast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Section } from './SettingsPage'

const DIRS: { key: SettingKey; label: string; open: 'projects' | 'exports' | 'assets' | 'backups'; hint: string }[] = [
  { key: 'storage.projectsDir', label: 'Dossier des projets', open: 'projects', hint: 'Fichiers liés aux projets et scripts.' },
  { key: 'storage.exportsDir', label: 'Dossier des exports', open: 'exports', hint: 'Montages rendus en MP4.' },
  { key: 'storage.assetsDir', label: 'Dossier des ressources', open: 'assets', hint: 'Vidéos, images, musiques et sons importés.' },
  { key: 'storage.backupsDir', label: 'Dossier des sauvegardes', open: 'backups', hint: 'Copies de la base de données.' }
]

export function StorageTab() {
  const { settings, replace } = useSettings()
  const toast = useToast()
  const usage = useAsync(() => api('app:storageUsage'), [settings])
  if (!settings) return null
  return (
    <>
      <Section title="Dossiers" description="Les dossiers sont créés automatiquement au premier usage.">
        {DIRS.map((d) => (
          <Field key={d.key} label={d.label} hint={d.hint}>
            <div className="flex items-center gap-2">
              <code className="flex h-9 flex-1 items-center truncate rounded-lg border border-line bg-bg px-3 text-xs text-muted">{String(settings[d.key])}</code>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    const s = await api('app:chooseDirectory', d.key)
                    if (s) replace(s)
                  } catch (e) {
                    toast.error((e as Error).message)
                  }
                }}
              >
                Modifier
              </Button>
              <Button size="sm" variant="ghost" icon={<FolderOpen size={14} />} aria-label="Ouvrir" onClick={() => api('app:openPath', d.open).catch((e: Error) => toast.error(e.message))} />
            </div>
          </Field>
        ))}
      </Section>
      <Section title="Espace utilisé">
        <div className="py-2">
          <div className="mb-2 flex justify-end">
            <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} loading={usage.loading} onClick={usage.reload}>Recalculer</Button>
          </div>
          {usage.error && <p className="text-xs text-danger">{usage.error}</p>}
          <table className="w-full text-[13px]">
            <tbody className="divide-y divide-line">
              {usage.data?.map((u) => (
                <tr key={u.key}>
                  <td className="py-2">{u.label}</td>
                  <td className="truncate py-2 text-xs text-subtle">{u.exists ? '' : 'non créé'}</td>
                  <td className="py-2 text-right tabular-nums">{fmtBytes(u.size)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  )
}
