import { useEffect, useState } from 'react'
import { CheckCircle2, KeyRound, Trash2, XCircle } from 'lucide-react'
import type { ApiTestResult, SecretStatus } from '@shared/types'
import { api } from '@/lib/api'
import { useSettings } from '@/lib/settings'
import { useToast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Badge, Field, Input, Select } from '@/components/ui/Field'
import { fmtRelative } from '@/lib/format'
import { Section } from './SettingsPage'

const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 — recommandé (4 $ / 20 $ par million de tokens entrée / sortie)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 — plus économique (2 $ / 10 $)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 — très économique (0,10 $ / 0,50 $)' }
]

export function SecretInput({ status, secretKey, label, placeholder, onChange }: {
  status: SecretStatus | undefined; secretKey: SecretStatus['key']; label: string; placeholder: string; onChange: (s: SecretStatus[]) => void
}) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const save = async (): Promise<void> => {
    setBusy(true)
    try {
      onChange(await api('secrets:set', secretKey, value))
      setValue('')
      toast.success(`${label} enregistré(e) et chiffré(e).`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {status?.configured ? (
          <Badge color="#2fbf71"><CheckCircle2 size={12} /> Configurée · {fmtRelative(status.updatedAt)}</Badge>
        ) : (
          <Badge>Non configurée</Badge>
        )}
        {status?.configured && (
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 size={13} />}
            onClick={async () => {
              try {
                onChange(await api('secrets:delete', secretKey))
                toast.info(`${label} supprimé(e).`)
              } catch (e) {
                toast.error((e as Error).message)
              }
            }}
          >
            Supprimer
          </Button>
        )}
      </div>
      <div className="flex gap-2">
        <Input type="password" autoComplete="off" spellCheck={false} placeholder={status?.configured ? 'Saisir une nouvelle valeur pour remplacer' : placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
        <Button variant="primary" icon={<KeyRound size={14} />} disabled={!value.trim()} loading={busy} onClick={() => void save()}>
          Enregistrer
        </Button>
      </div>
      {status && !status.encryptionAvailable && <p className="text-xs text-danger">Le chiffrement du système est indisponible : les clés ne peuvent pas être enregistrées.</p>}
    </div>
  )
}

export function AiTab() {
  const { settings, update } = useSettings()
  const [secrets, setSecrets] = useState<SecretStatus[]>([])
  const [test, setTest] = useState<ApiTestResult | null>(null)
  const [testing, setTesting] = useState(false)
  useEffect(() => {
    api('secrets:status').then(setSecrets).catch(() => undefined)
  }, [])
  if (!settings) return null
  const key = secrets.find((s) => s.key === 'anthropic.apiKey')

  return (
    <>
      <Section title="Mode IA" description="ClipStudio OS ne dépend pas d'une seule méthode d'accès à Claude.">
        <Field
          label="Fournisseur"
          hint="L'abonnement Claude (Pro/Max) ne donne PAS accès à l'API Anthropic : l'API est facturée séparément à l'usage sur console.anthropic.com."
        >
          <Select value={settings['ai.mode']} onChange={(e) => void update('ai.mode', e.target.value as 'none')} className="w-full">
            <option value="none">Désactivé</option>
            <option value="anthropic-api">API Anthropic (clé API, facturation à l'usage)</option>
            <option value="claude-desktop-mcp">Claude Desktop via MCP (phase 8 — pas encore disponible)</option>
          </Select>
        </Field>
        <Field label="Modèle" hint="Utilisé pour les analyses et la génération. Tarifs indicatifs de l'API.">
          <Select value={settings['ai.model']} onChange={(e) => void update('ai.model', e.target.value)} className="w-full">
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </Select>
        </Field>
      </Section>

      <Section title="API Anthropic" description="La clé est chiffrée avec le coffre de Windows (DPAPI) et n'est jamais transmise à l'interface.">
        <Field label="Clé API" hint="Commence par « sk-ant- ». Créez-la sur console.anthropic.com › API Keys.">
          <SecretInput status={key} secretKey="anthropic.apiKey" label="Clé API Anthropic" placeholder="sk-ant-…" onChange={setSecrets} />
        </Field>
        <Field label="Vérifier la connexion" hint="Appel réel à l'endpoint Models (ne consomme aucun token).">
          <div className="space-y-2">
            <Button
              disabled={!key?.configured}
              loading={testing}
              onClick={async () => {
                setTesting(true)
                try {
                  setTest(await api('ai:testAnthropic'))
                } catch (e) {
                  setTest({ ok: false, message: (e as Error).message })
                } finally {
                  setTesting(false)
                }
              }}
            >
              Tester la clé
            </Button>
            {test && (
              <p className={`flex items-center gap-2 text-xs ${test.ok ? 'text-success' : 'text-danger'}`}>
                {test.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {test.message}
              </p>
            )}
          </div>
        </Field>
      </Section>

      <Section title="Coûts" description="Estimation pour vous aider à anticiper la facturation de l'API.">
        <div className="space-y-2 py-3 text-[13px] text-muted">
          <p>Chaque appel est facturé selon le nombre de tokens envoyés (script, transcription, données d'analyse) et générés (rapport).</p>
          <p>Ordre de grandeur pour l'analyse d'un Short de 60 s avec Claude Opus 5.5 : quelques milliers de tokens en entrée et 2 000 à 4 000 en sortie, soit généralement entre 0,05 $ et 0,20 $ par analyse (davantage si la réflexion du modèle est longue). Le coût réel de chaque tâche sera enregistré dans l'historique IA.</p>
        </div>
      </Section>

      <Section title="Profil de montage, mémoire IA et MCP">
        <div className="py-3 text-[13px] text-muted">
          Le profil de montage et la mémoire de style (phase 5), le gestionnaire de tâches IA (phase 4) et la connexion Claude Desktop via MCP (phase 8)
          ne sont pas encore disponibles. Leurs tables sont déjà présentes dans la base de données.
        </div>
      </Section>
    </>
  )
}
