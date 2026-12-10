import { contextBridge, ipcRenderer } from 'electron'
import type { ProductApi, ProductInput } from './product-types'
import type { SettingsApi, ShopSettings } from './settings-types'
import type { SalesApi, SaleInput, SalesFilter } from './sale-types'
const products: ProductApi = {
  list: () => ipcRenderer.invoke('products:list'),
  create: (input: ProductInput) => ipcRenderer.invoke('products:create', input),
  update: (id: number, input: ProductInput) => ipcRenderer.invoke('products:update', id, input),
  remove: (id: number) => ipcRenderer.invoke('products:remove', id)
}
const sales: SalesApi = {
  checkout: (input: SaleInput) => ipcRenderer.invoke('sales:checkout', input),
  printReceipt: () => ipcRenderer.invoke('sales:print'),
  report: (filter: SalesFilter) => ipcRenderer.invoke('sales:report', filter),
  getReceipt: (id: number) => ipcRenderer.invoke('sales:receipt', id),
  dashboard: () => ipcRenderer.invoke('sales:dashboard')
}
const settings: SettingsApi = {
  get: () => ipcRenderer.invoke('settings:get'),
  save: (input: ShopSettings) => ipcRenderer.invoke('settings:save',input),
  info: () => ipcRenderer.invoke('settings:info'),
  backup: () => ipcRenderer.invoke('settings:backup'),
  restore: () => ipcRenderer.invoke('settings:restore')
}
contextBridge.exposeInMainWorld('tillzeno', {
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),
  products, sales, settings
})
