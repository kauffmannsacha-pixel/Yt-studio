import { Database } from '../src/main/db/database'

/** Base SQLite en mémoire (aucun fichier) pour les tests. */
export const memoryDb = (): Promise<Database> => Database.open(null)
