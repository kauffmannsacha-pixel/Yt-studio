import Anthropic from '@anthropic-ai/sdk'
import type { ApiTestResult } from '@shared/types'
import { logger } from '../core/logger'

const log = logger.scope('anthropic')

/**
 * Vérifie réellement une clé API Anthropic via l'endpoint Models (GET /v1/models).
 * Cet appel ne consomme pas de tokens. La clé reste dans le processus principal.
 */
export async function testAnthropicKey(apiKey: string | null): Promise<ApiTestResult> {
  if (!apiKey) return { ok: false, message: "Aucune clé API Anthropic n'est enregistrée." }
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 15000 })
  try {
    const models: string[] = []
    for await (const m of client.models.list({ limit: 50 })) {
      models.push(m.id)
      if (models.length >= 50) break
    }
    log.info(`Clé Anthropic valide (${models.length} modèles accessibles)`)
    return { ok: true, message: `Connexion réussie : ${models.length} modèles accessibles.`, models }
  } catch (e) {
    log.warn('Test de la clé Anthropic échoué', e)
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, message: 'Clé API refusée par Anthropic (401). Vérifiez la clé.' }
    if (e instanceof Anthropic.PermissionDeniedError) return { ok: false, message: 'Accès refusé (403) pour cette clé.' }
    if (e instanceof Anthropic.RateLimitError) return { ok: false, message: 'Limite de requêtes atteinte (429). Réessayez plus tard.' }
    if (e instanceof Anthropic.APIConnectionError) return { ok: false, message: "Impossible de joindre l'API Anthropic (réseau)." }
    if (e instanceof Anthropic.APIError) return { ok: false, message: `Erreur API ${e.status ?? ''} : ${e.message}` }
    return { ok: false, message: 'Erreur inattendue lors du test de la clé.' }
  }
}
