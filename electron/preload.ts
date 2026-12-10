import { contextBridge, ipcRenderer } from 'electron'
import type { ProductApi, ProductInput } from './product-types'
import type { SalesApi, SaleInput } from './sale-types'
const products: ProductApi = {
  list: () => ipcRenderer.invoke('products:list'),
  create: (input: ProductInput) => ipcRenderer.invoke('products:create', input),
  update: (id: number, input: ProductInput) => ipcRenderer.invoke('products:update', id, input),
  remove: (id: number) => ipcRenderer.invoke('products:remove', id)
}
const sales: SalesApi = {
  checkout: (input: SaleInput) => ipcRenderer.invoke('sales:checkout', input),
  printReceipt: () => ipcRenderer.invoke('sales:print')
}
contextBridge.exposeInMainWorld('tillzeno', {
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),
  products, sales
})
