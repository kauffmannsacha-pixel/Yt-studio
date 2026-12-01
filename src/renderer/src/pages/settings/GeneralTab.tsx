import { useEffect, useState } from 'react'
import { Moon, Monitor, Sun } from 'lucide-react'
import clsx from 'clsx'
import { useSettings } from '@/lib/settings'
import { NAV_ITEMS } from '@/lib/nav'
import { Field, Input, Select, Switch } from '@/components/ui/Field'
import { Section } from './SettingsPage'

const SHORTCUTS: [string, string][] = [
  ['Recherche globale', 'Ctrl + K'],
  ['Réduire / agrandir la barre latérale', 'Ctrl + B'],
  ['Aller à une page (Accueil → Archives)', 'Ctrl + 1 … 7'],
  ['Paramètres', 'Ctrl + ,']
]

export function GeneralTab() {
  const { settings, update } = useSettings()
  const [name, setName] = useState('')
  useEffect(() => setName(settings?.['app.name'] ?? ''), [settings])
  if (!settings) return null
  const hidden = new Set(settings['ui.sidebarHidden'])

  return (
    <>
      <Section title="Apparence">
        <Field label="Thème" hint="Sombre par défaut. « Système » suit le réglage de Windows.">
          <div className="flex gap-2">
            {([['dark', 'Sombre', Moon], ['light', 'Clair', Sun], ['system', 'Système', Monitor]] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => void update('ui.theme', id)}
                className={clsx('flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px]', settings['ui.theme'] === id ? 'border-accent bg-accent/10 text-fg' : 'border-line text-muted hover:text-fg')}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Densité" hint="Compacte affiche plus d'informations à l'écran.">
          <Select value={settings['ui.density']} onChange={(e) => void update('ui.density', e.target.value as 'compact')}>
            <option value="compact">Compacte</option>
            <option value="comfortable">Confortable</option>
          </Select>
        </Field>
        <Field label="Langue" hint="L'interface est actuellement disponible en français uniquement.">
          <Select value="fr" disabled>
            <option value="fr">Français</option>
          </Select>
        </Field>
        <Field label="Nom de l'application" hint="Affiché dans la barre supérieure et le titre de la fenêtre.">
          <Input
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== settings['app.name'] && void update('app.name', name.trim())}
          />
        </Field>
      </Section>

      <Section title="Barre latérale" description="Choisissez les pages visibles. Accueil et Paramètres restent toujours affichés.">
        <Field label="Barre réduite" hint="Afficher uniquement les icônes (Ctrl + B).">
          <Switch checked={settings['ui.sidebarCollapsed']} onChange={(v) => void update('ui.sidebarCollapsed', v)} label="Barre réduite" />
        </Field>
        <Field label="Pages affichées">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.filter((i) => i.hideable).map((i) => (
              <label key={i.id} className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  className="accent-[rgb(var(--accent))]"
                  checked={!hidden.has(i.id)}
                  onChange={(e) => {
                    const next = new Set(hidden)
                    if (e.target.checked) next.delete(i.id)
                    else next.add(i.id)
                    void update('ui.sidebarHidden', [...next])
                  }}
                />
                {i.label}
              </label>
            ))}
          </div>
        </Field>
      </Section>

      <Section title="Raccourcis clavier">
        {SHORTCUTS.map(([label, keys]) => (
          <div key={label} className="flex items-center justify-between py-2.5 text-[13px]">
            <span>{label}</span>
            <kbd className="rounded-md border border-line bg-bg px-2 py-0.5 text-xs text-muted">{keys}</kbd>
          </div>
        ))}
      </Section>
    </>
  )
}
