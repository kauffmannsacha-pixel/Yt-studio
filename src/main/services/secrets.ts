import type { SecretKey, SecretStatus } from '@shared/types'
import type { Database } from '../db/database'
import { AppError } from '../core/errors'

export interface Encryptor {
  isAvailable(): boolean
  encrypt(plain: string): Uint8Array
  decrypt(data: Uint8Array): string
}

export const SECRET_KEYS: SecretKey[] = ['anthropic.apiKey', 'google.clientId', 'google.clientSecret']

/**
 * Coffre à secrets. Les valeurs sont chiffrées via Electron safeStorage
 * (DPAPI sous Windows, lié à la session utilisateur) avant d'être stockées dans SQLite.
 * Les secrets ne sont JAMAIS renvoyés au renderer : seul leur statut l'est.
 */
export class SecretsService {
  constructor(private db: Database, private enc: Encryptor) {}

  status(): SecretStatus[] {
    const rows = this.db.all<{ key: string; updated_at: string }>('SELECT key, updated_at FROM secrets')
    const map = new Map(rows.map((r) => [r.key, r.updated_at]))
    return SECRET_KEYS.map((key) => ({
      key,
      configured: map.has(key),
      updatedAt: map.get(key) ?? null,
      encryptionAvailable: this.enc.isAvailable()
    }))
  }

  set(key: SecretKey, value: string): void {
    if (!SECRET_KEYS.includes(key)) throw new AppError('SECRET_UNKNOWN', 'Clé secrète inconnue.')
    const v = value.trim()
    if (!v) throw new AppError('SECRET_EMPTY', 'La valeur ne peut pas être vide.')
    if (v.length > 4096) throw new AppError('SECRET_TOO_LONG', 'Valeur trop longue.')
    if (!this.enc.isAvailable()) {
      throw new AppError('ENCRYPTION_UNAVAILABLE', "Le chiffrement du système n'est pas disponible : la clé n'a pas été enregistrée.")
    }
    this.db.run(
      `INSERT INTO secrets (key, value, encrypted, updated_at) VALUES (?, ?, 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, encrypted = 1, updated_at = excluded.updated_at`,
      [key, this.enc.encrypt(v)]
    )
  }

  /** Usage interne au backend uniquement. */
  get(key: SecretKey): string | null {
    const row = this.db.get<{ value: Uint8Array }>('SELECT value FROM secrets WHERE key = ?', [key])
    if (!row) return null
    try {
      return this.enc.decrypt(row.value)
    } catch {
      throw new AppError('SECRET_DECRYPT', 'Impossible de déchiffrer la clé (profil Windows différent ?). Ressaisissez-la.')
    }
  }

  delete(key: SecretKey): void {
    this.db.run('DELETE FROM secrets WHERE key = ?', [key])
  }
}
