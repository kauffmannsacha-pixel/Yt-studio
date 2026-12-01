import { Construction } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'

/**
 * Page d'un module pas encore développé. Affichée explicitement comme telle :
 * aucun bouton factice, aucune donnée simulée.
 */
export function UpcomingPage({ title, subtitle, phase, features, prerequisites }: {
  title: string; subtitle: string; phase: number; features: string[]; prerequisites?: string[]
}) {
  return (
    <div className="pb-10">
      <PageHeader title={title} subtitle={subtitle} />
      <div className="px-8">
        <Card className="max-w-3xl p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-warning/15 text-warning">
              <Construction size={20} />
            </span>
            <div>
              <p className="text-[15px] font-semibold">Module en cours de développement — phase {phase}</p>
              <p className="mt-1 text-[13px] text-muted">
                Cette page n'est pas encore fonctionnelle. Elle sera livrée lors de la phase {phase} du plan de développement.
                La base de données contient déjà les tables nécessaires.
              </p>
              <p className="mt-4 text-xs font-medium uppercase tracking-wide text-subtle">Prévu dans ce module</p>
              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] md:grid-cols-2">
                {features.map((f) => (
                  <li key={f} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-subtle" />{f}</li>
                ))}
              </ul>
              {prerequisites && (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-wide text-subtle">Prérequis</p>
                  <ul className="mt-2 space-y-1.5 text-[13px] text-muted">
                    {prerequisites.map((f) => <li key={f}>• {f}</li>)}
                  </ul>
                </>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
