import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import type { DiagnosticsInfo } from '@shared/types'
import { api } from '@/lib/api'
import { useSettings } from '@/lib/settings'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Section } from './SettingsPage'

export function MontageTab() {
  const { settings, update } = useSettings()
  const [ff, setFf] = useState<DiagnosticsInfo['ffmpeg'] | null>(null)
  const [checking, setChecking] = useState(false)
  const [path, setPath] = useState('')
  const check = async (): Promise<void> => {
    setChecking(true)
    try {
      setFf(await api('app:checkFfmpeg'))
    } catch (e) {
      setFf({ found: false, path: null, version: null, error: (e as Error).message })
    } finally {
      setChecking(false)
    }
  }
  useEffect(() => {
    void check()
  }, [])
  useEffect(() => setPath(settings?.['montage.ffmpegPath'] ?? ''), [settings])
  if (!settings) return null

  return (
    <>
      <Section title="FFmpeg" description="Moteur utilisé pour l'analyse technique des vidéos et le montage.">
        <Field label="État">
          <div className="flex items-center gap-3 pt-1.5">
            {ff == null ? (
              <span className="text-xs text-muted">Vérification…</span>
            ) : ff.found ? (
              <span className="flex items-center gap-2 text-[13px] text-success"><CheckCircle2 size={15} /> FFmpeg {ff.version} détecté</span>
            ) : (
              <span className="flex items-center gap-2 text-[13px] text-danger"><XCircle size={15} /> {ff.error}</span>
            )}
            <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} loading={checking} onClick={() => void check()}>
              Revérifier
            </Button>
          </div>
        </Field>
        <Field label="Chemin de ffmpeg.exe" hint="Laisser vide pour utiliser FFmpeg présent dans le PATH. Téléchargement : gyan.dev/ffmpeg/builds.">
          <div className="flex gap-2">
            <Input value={path} placeholder="C:\ffmpeg\bin\ffmpeg.exe" onChange={(e) => setPath(e.target.value)} />
            <Button
              onClick={async () => {
                await update('montage.ffmpegPath', path.trim())
                await check()
              }}
            >
              Appliquer
            </Button>
          </div>
        </Field>
      </Section>
      <Section title="Export" description="Paramètres par défaut des rendus (compatibles YouTube Shorts).">
        <Field label="Résolution">
          <Select value={settings['montage.resolution']} onChange={(e) => void update('montage.resolution', e.target.value)}>
            <option value="1080x1920">1080 × 1920 (9:16, recommandé)</option>
            <option value="720x1280">720 × 1280 (9:16)</option>
          </Select>
        </Field>
        <Field label="Images par seconde">
          <Select value={String(settings['montage.fps'])} onChange={(e) => void update('montage.fps', Number(e.target.value))}>
            {[24, 25, 30, 50, 60].map((f) => (
              <option key={f} value={f}>{f} i/s</option>
            ))}
          </Select>
        </Field>
        <Field label="Codec vidéo">
          <Select value={settings['montage.videoCodec']} disabled>
            <option value="libx264">H.264 (libx264) — MP4</option>
          </Select>
        </Field>
        <Field label="Débit audio (AAC)">
          <Select value={settings['montage.audioBitrate']} onChange={(e) => void update('montage.audioBitrate', e.target.value)}>
            {['128k', '192k', '256k', '320k'].map((b) => (
              <option key={b} value={b}>{b.replace('k', ' kb/s')}</option>
            ))}
          </Select>
        </Field>
        <Field label="Sous-titres" hint="Styles de sous-titres : configurés dans le profil de montage (phase 5).">
          <p className="pt-2 text-xs text-muted">Pas encore disponible.</p>
        </Field>
      </Section>
    </>
  )
}
