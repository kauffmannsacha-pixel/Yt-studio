import type { IpcChannel, IpcContract } from '../shared/ipc'
import type { IpcResult } from '../shared/types'

declare global {
  interface Window {
    clipstudio: {
      invoke<C extends IpcChannel>(channel: C, ...args: IpcContract[C]['args']): Promise<IpcResult<IpcContract[C]['result']>>
      platform: string
    }
  }
}
export {}
