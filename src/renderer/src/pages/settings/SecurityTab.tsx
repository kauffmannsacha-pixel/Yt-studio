import { useEffect, useState } from 'react'
import { DatabaseBackup, History, ShieldCheck, Trash2 } from 'lucide-react'
import type { BackupInfo, SecretStatus } from '@shared/types'
import { api } from '@/lib/api'
import { useSettings } from '@/lib/settings'
import { useAsync } from '@/lib/useAsync'
import { fmtBytes, fmtDateTime, fmtRelative } from '@/lib/format'
import { useToast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Badge, Field, Input, Select, Switch } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { Section } from './SettingsPage'

const SECRET_LABELS: Record<SecretStatus['key'], string> = {
  'anthropic.apiKey': 'Clé API Anthropic',
  'google.clientId': 'ID client Google OAuth',
  'google.clientSecret': 'Secret client Google OAuth'
}

export function SecurityTab() {
  const { settings, update } = useSettings()
  const toast = useToast()
  const [secrets, setSecrets] = useState<SecretStatus[]>([])
  const backups = useAsync(() => api('backup:list'), [])
  const [creating, setCreating] = useState(false)
  const [restore, setRestore] = useState<BackupInfo | null>(null)
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wipeText, setWipeText] = useState('')
  const [restartNeeded, setRestartNeeded] = useState(false)

  useEffect(() => {
    api('secrets:status').then(setSecrets).catch(() => undefined)
  }, [])
  if (!settings) return null

  return (
    <>
      {restartNeeded && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-[13px]">
          <span>Redémarrage nécessaire pour appliquer l'opération.</span>
          <Button variant="primary" size="sm" onClick={() => void api('app:relaunch')}>Redémarrer maintenant</Button>
        </div>
      )}
      <Section title="Clés et jetons" description="Chiffrés localement via le coffre du système (DPAPI sous Windows). Jamais exposés à l'interface ni aux logs.">
        {secrets.map((s) => (
          <div key={s.key} className="flex items-center justify-between py-2.5 text-[13px]">
            <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-muted" /> {SECRET_LABELS[s.key]}</span>
            <span className="flex items-center gap-2">
              {s.configured ? <Badge color="#2fbf71">Configurée · {fmtRelative(s.updatedAt)}</Badge> : <Badge>Absente</Badge>}
              {s.configured && (
                <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={async () => setSecrets(await api('secrets:delete', s.key))}>
                  Révoquer
                </Button>
              )}
            </span>
          </div>
        ))}
        <p className="py-2.5 text-xs text-muted">Jetons YouTube OAuth : gérés à partir de la phase 2.</p>
      </Section>

      <Section title="Sauvegardes" description="Copies complètes de la base de données locale.">
        <Field label="Sauvegarde automatique" hint="Une sauvegarde au démarrage, au plus une fois par jour.">
          <Switch checked={settings['backup.auto']} onChange={(v) => void update('backup.auto', v)} label="Sauvegarde automatique" />
        </Field>
        <Field label="Nombre conservé" hint="Les sauvegardes automatiques les plus anciennes sont supprimées.">
          <Select value={String(settings['backup.keep'])} onChange={(e) => void update('backup.keep', Number(e.target.value))}>
            {[3, 5, 10, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
        </Field>
        <div className="py-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-medium">Sauvegardes disponibles</span>
            <Button
              size="sm"
              variant="primary"
              icon={<DatabaseBackup size={14} />}
              loading={creating}
              onClick={async () => {
                setCreating(true)
                try {
                  const b = await api('backup:create')
                  toast.success(`Sauvegarde créée (${fmtBytes(b.size)}).`)
                  backups.reload()
                } catch (e) {
                  toast.error((e as Error).message)
                } finally {
                  setCreating(false)
                }
              }}
            >
              Sauvegarder maintenant
            </Button>
          </div>
          {backups.error && <p className="text-xs text-danger">{backups.error}</p>}
          {backups.data?.length === 0 && <p className="text-xs text-muted">Aucune sauvegarde pour le moment.</p>}
          <ul className="divide-y divide-line rounded-lg border border-line">
            {backups.data?.map((b) => (
              <li key={b.file} className="flex items-center gap-3 px-3 py-2 text-[13px]">
                <History size={14} className="text-muted" />
                <span className="flex-1">{fmtDateTime(b.createdAt)}</span>
                <span className="text-xs text-subtle">{b.name.includes('-auto') ? 'auto' : b.name.includes('pre-restore') ? 'avant restauration' : 'manuelle'}</span>
                <span className="w-16 text-right text-xs tabular-nums text-muted">{fmtBytes(b.size)}</span>
                <Button size="sm" variant="ghost" onClick={() => setRestore(b)}>Restaurer</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Supprimer la sauvegarde"
                  icon={<Trash2 size={13} />}
                  onClick={async () => {
                    try {
                      await api('backup:delete', b.file)
                      backups.reload()
                    } catch (e) {
                      toast.error((e as Error).message)
                    }
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="Suppression des données">
        <Field label="Réinitialiser l'application" hint="Supprime la base locale (projets, chaînes, paramètres, clés). Une sauvegarde est créée juste avant ; vos fichiers vidéo ne sont pas supprimés.">
          <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setWipeOpen(true)}>Supprimer toutes les données</Button>
        </Field>
      </Section>

      <Modal
        open={!!restore}
        onClose={() => setRestore(null)}
        title="Restaurer cette sauvegarde ?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRestore(null)}>Annuler</Button>
            <Button
              variant="primary"
              onClick={async () => {
                try {
                  await api('backup:restore', restore!.file)
                  setRestartNeeded(true)
                  toast.success('Sauvegarde restaurée. Redémarrez pour finaliser.')
                } catch (e) {
                  toast.error((e as Error).message)
                }
                setRestore(null)
              }}
            >
              Restaurer
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          La base actuelle sera remplacée par la sauvegarde du {fmtDateTime(restore?.createdAt)}. Une copie de l'état actuel est créée automatiquement avant la restauration.
          L'application devra redémarrer.
        </p>
      </Modal>

      <Modal
        open={wipeOpen}
        onClose={() => setWipeOpen(false)}
        title="Supprimer toutes les données ?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setWipeOpen(false)}>Annuler</Button>
            <Button
              variant="danger"
              disabled={wipeText !== 'SUPPRIMER'}
              onClick={async () => {
                try {
                  await api('app:wipeData', wipeText)
                  setWipeOpen(false)
                  setRestartNeeded(true)
                } catch (e) {
                  toast.error((e as Error).message)
                }
              }}
            >
              Supprimer définitivement
            </Button>
          </>
        }
      >
        <p className="mb-3 text-[13px] text-muted">Cette action est irréversible (hors sauvegardes). Tapez <b className="text-fg">SUPPRIMER</b> pour confirmer.</p>
        <Input value={wipeText} onChange={(e) => setWipeText(e.target.value)} placeholder="SUPPRIMER" />
      </Modal>
    </>
  )
}
