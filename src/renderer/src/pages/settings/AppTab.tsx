import { useState } from 'react'
import { FolderOpen, RefreshCw } from 'lucide-react'
import clsx from 'clsx'
import { api } from '@/lib/api'
import { useAsync } from '@/lib/useAsync'
import { fmtBytes } from '@/lib/format'
import { useToast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Field, Select } from '@/components/ui/Field'
import { Logo } from '@/components/layout/Logo'
import { Section } from './SettingsPage'

export function AppTab() {
  const toast = useToast()
  const diag = useAsync(() => api('app:diagnostics'), [])
  const [level, setLevel] = useState<'all' | 'warn' | 'error'>('all')
  const logs = useAsync(() => api('app:logs', 300), [])
  const d = diag.data
  const shownLogs = (logs.data ?? []).filter((l) => level === 'all' || (level === 'warn' ? l.level === 'warn' || l.level === 'error' : l.level === 'error'))

  return (
    <>
      <Section title="À propos">
        <div className="flex items-center gap-4 py-3">
          <Logo size={40} />
          <div className="flex-1">
            <p className="text-[15px] font-semibold">ClipStudio OS {d ? `v${d.appVersion}` : ''}</p>
            <p className="text-xs text-muted">Gestion et création de YouTube Shorts · Windows 10 / 11</p>
          </div>
        </div>
        <Field label="Mises à jour" hint="Aucun serveur de mises à jour n'est encore configuré : les nouvelles versions s'installent avec le nouvel installateur .exe.">
          <p className="pt-2 text-xs text-muted">Vérification automatique non disponible.</p>
        </Field>
      </Section>

      <Section title="Diagnostics">
        <div className="mb-1 flex justify-end pt-2">
          <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} loading={diag.loading} onClick={diag.reload}>Actualiser</Button>
        </div>
        {diag.error && <p className="text-xs text-danger">{diag.error}</p>}
        {d && (
          <table className="mb-2 w-full text-[13px]">
            <tbody className="divide-y divide-line">
              {[
                ['Plateforme', `${d.platform} (${d.arch})`],
                ['Electron / Chromium / Node', `${d.electron} / ${d.chrome} / ${d.node}`],
                ['Base de données', `${d.dbPath} · ${fmtBytes(d.dbSize)} · schéma v${d.schemaVersion}`],
                ['Chiffrement des clés', d.safeStorage ? 'Disponible' : 'Indisponible'],
                ['FFmpeg', d.ffmpeg.found ? `${d.ffmpeg.version}` : d.ffmpeg.error ?? 'Introuvable'],
                ['Dossier des données', d.userDataDir]
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="w-56 py-2 text-muted">{k}</td>
                  <td className="break-all py-2">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Logs" description="Journal technique local. Les clés API sont masquées automatiquement.">
        <div className="flex items-center gap-2 py-3">
          <Select value={level} onChange={(e) => setLevel(e.target.value as 'all')}>
            <option value="all">Tous les niveaux</option>
            <option value="warn">Avertissements et erreurs</option>
            <option value="error">Erreurs uniquement</option>
          </Select>
          <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} onClick={logs.reload}>Actualiser</Button>
          <Button size="sm" variant="ghost" icon={<FolderOpen size={13} />} onClick={() => api('app:openPath', 'logs').catch((e: Error) => toast.error(e.message))}>
            Ouvrir le dossier
          </Button>
        </div>
        <div className="mb-3 max-h-80 overflow-auto rounded-lg border border-line bg-bg font-mono text-[11px]">
          {shownLogs.length === 0 && <p className="p-3 text-muted">Aucune entrée.</p>}
          {shownLogs.map((l, i) => (
            <div key={i} className="flex gap-3 border-b border-line/60 px-3 py-1 last:border-0">
              <span className="shrink-0 text-subtle">{l.time.replace('T', ' ').slice(0, 19)}</span>
              <span className={clsx('w-10 shrink-0 uppercase', l.level === 'error' && 'text-danger', l.level === 'warn' && 'text-warning', l.level === 'info' && 'text-accent', l.level === 'debug' && 'text-subtle')}>{l.level}</span>
              <span className="w-16 shrink-0 text-muted">{l.scope}</span>
              <span className="whitespace-pre-wrap break-all">{l.message}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
