import { LayoutDashboard, ShoppingCart, Package, ReceiptText, Settings } from 'lucide-react'
export const navigation = [
  { id:'dashboard', label:'Dashboard', icon:LayoutDashboard },
  { id:'pos', label:'Point of Sale', icon:ShoppingCart },
  { id:'products', label:'Products', icon:Package },
  { id:'sales', label:'Sales History', icon:ReceiptText },
  { id:'settings', label:'Settings', icon:Settings }
] as const
export type Page = typeof navigation[number]['id']
