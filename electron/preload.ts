import { contextBridge, ipcRenderer } from 'electron'
contextBridge.exposeInMainWorld('tillzeno', {
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version')
})
