import type { IpcChannel, IpcContract } from '@shared/ipc'

export class ApiError extends Error {
  constructor(public code: string, message: string) {
    super(message)
  }
}

/** Appelle le backend et lève une ApiError (message en français) en cas d'échec. */
export async function api<C extends IpcChannel>(channel: C, ...args: IpcContract[C]['args']): Promise<IpcContract[C]['result']> {
  if (!window.clipstudio) throw new ApiError('NO_BRIDGE', "Le pont avec l'application n'est pas disponible.")
  const res = await window.clipstudio.invoke(channel, ...args)
  if (!res.ok) throw new ApiError(res.error.code, res.error.message)
  return res.data
}
