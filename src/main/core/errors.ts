/** Erreur applicative avec un code stable et un message lisible (en français) pour l'utilisateur. */
export class AppError extends Error {
  constructor(public code: string, message: string) {
    super(message)
    this.name = 'AppError'
  }
}

export const isAppError = (e: unknown): e is AppError => e instanceof AppError
