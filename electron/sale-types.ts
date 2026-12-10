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
}
