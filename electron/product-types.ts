export interface ProductInput {
  name: string
  code: string
  barcode: string
  buyingPrice: number
  sellingPrice: number
  stock: number
  lowStock: number
}
export interface Product extends ProductInput { id: number }
export interface ProductApi {
  list: () => Promise<Product[]>
  create: (input: ProductInput) => Promise<Product>
  update: (id: number, input: ProductInput) => Promise<Product>
  remove: (id: number) => Promise<void>
}
