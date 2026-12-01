import { up as initial } from './001_initial'

export interface Migration {
  version: number
  name: string
  up: string
}

/** Liste ordonnée des migrations. Ne jamais modifier une migration publiée : en ajouter une nouvelle. */
export const MIGRATIONS: Migration[] = [{ version: 1, name: 'schema initial', up: initial }]
