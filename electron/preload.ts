import { contextBridge, ipcRenderer } from 'electron'
import type { ProductApi, ProductInput } from './product-types'
const products: ProductApi = {
  list: () => ipcRenderer.invoke('products:list'),
  create: (input: ProductInput) => ipcRenderer.invoke('products:create', input),
  update: (id: number, input: ProductInput) => ipcRenderer.invoke('products:update', id, input),
  remove: (id: number) => ipcRenderer.invoke('products:remove', id)
}
contextBridge.exposeInMainWorld('tillzeno', {
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),
  products
})
