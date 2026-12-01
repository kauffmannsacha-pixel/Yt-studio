import { useEffect, useState } from 'react'
import type { SecretStatus } from '@shared/types'
import { api } from '@/lib/api'
import { Field } from '@/components/ui/Field'
import { Section } from './SettingsPage'
import { SecretInput } from './AiTab'

const STEPS = [
  'Ouvrez console.cloud.google.com et créez un projet (ex. « ClipStudio OS »).',
  'Dans « API et services › Bibliothèque », activez YouTube Data API v3 et YouTube Analytics API.',
  "Dans « Écran de consentement OAuth », choisissez « Externe », renseignez le nom de l'application et ajoutez votre compte Google comme utilisateur test.",
  'Dans « Identifiants », créez un « ID client OAuth » de type « Application de bureau ».',
  "Copiez l'ID client et le code secret du client dans les champs ci-dessous.",
  'La connexion des chaînes se fera depuis la page Chaînes (phase 2).'
]

export function YoutubeTab() {
  const [secrets, setSecrets] = useState<SecretStatus[]>([])
  useEffect(() => {
    api('secrets:status').then(setSecrets).catch(() => undefined)
  }, [])
  return (
    <>
      <Section title="Identifiants Google OAuth" description="Nécessaires pour connecter vos chaînes, lire vos statistiques et publier. Stockés chiffrés.">
        <Field label="ID client OAuth" hint="Se termine par « .apps.googleusercontent.com ».">
          <SecretInput status={secrets.find((s) => s.key === 'google.clientId')} secretKey="google.clientId" label="ID client Google" placeholder="xxxxxxxx.apps.googleusercontent.com" onChange={setSecrets} />
        </Field>
        <Field label="Code secret du client" hint="Commence généralement par « GOCSPX- ».">
          <SecretInput status={secrets.find((s) => s.key === 'google.clientSecret')} secretKey="google.clientSecret" label="Secret client Google" placeholder="GOCSPX-…" onChange={setSecrets} />
        </Field>
      </Section>
      <Section title="Procédure de configuration">
        <ol className="list-decimal space-y-2 py-3 pl-5 text-[13px] text-muted">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </Section>
      <Section title="Connexion, synchronisation et autorisations">
        <div className="py-3 text-[13px] text-muted">
          La connexion Google, la gestion des jetons d'accès, la synchronisation des statistiques et la révocation des autorisations
          arrivent en phase 2. Aucune donnée YouTube n'est affichée tant qu'une chaîne n'est pas réellement connectée.
        </div>
      </Section>
    </>
  )
}
