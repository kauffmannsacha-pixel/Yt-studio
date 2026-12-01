import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type IpcChannel, type IpcContract } from '@shared/ipc'
import type { IpcResult } from '@shared/types'

/**
 * Pont sécurisé : le renderer n'a accès qu'à `invoke` sur une liste blanche de canaux.
 * Aucun accès Node.js, fichiers ou clés API n'est exposé.
 */
const api = {
  invoke<C extends IpcChannel>(channel: C, ...args: IpcContract[C]['args']): Promise<IpcResult<IpcContract[C]['result']>> {
    if (!IPC_CHANNELS.includes(channel)) return Promise.reject(new Error(`Canal IPC non autorisé : ${channel}`))
    return ipcRenderer.invoke(channel, ...args)
  },
  platform: process.platform
}

contextBridge.exposeInMainWorld('clipstudio', api)
export type ClipStudioApi = typeof api
