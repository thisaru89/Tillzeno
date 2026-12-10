import type { ShopSettings } from './settings-types'
export interface SaleInput {
  items: { productId: number; quantity: number; expectedPriceCents: number }[]
  discountCents: number
  cashCents: number
  requestId: string
}
export interface SaleLine {
  productId: number
  name: string
  code: string
  quantity: number
  unitPriceCents: number
  lineTotalCents: number
}
export interface Receipt {
  id: number
  createdAt: string
  shop: ShopSettings
  items: SaleLine[]
  subtotalCents: number
  discountCents: number
  totalCents: number
  cashCents: number
  changeCents: number
}
export interface SalesApi {
  checkout: (input: SaleInput) => Promise<Receipt>
  printReceipt: () => Promise<void>
  report: (filter: SalesFilter) => Promise<SalesReport>
  getReceipt: (id: number) => Promise<Receipt>
  dashboard: () => Promise<DashboardData>
}
export interface SaleSummary {
  id: number
  createdAt: string
  units: number
  totalCents: number
  grossProfitCents: number
}
export interface SalesFilter { from: string; to: string; page: number }
export interface SalesReport {
  rows: SaleSummary[]
  count: number
  revenueCents: number
  grossProfitCents: number
  page: number
  pageSize: number
}
export interface DashboardData {
  date: string
  totalProducts: number
  lowStockProducts: number
  todayTransactions: number
  todaySalesCents: number
  todayGrossProfitCents: number
  recent: SaleSummary[]
}
