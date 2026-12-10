import type { Receipt } from '../../electron/sale-types'
import { money,saleId,dateTime } from './sales-format'
export default function ReceiptDetails({receipt}:{receipt:Receipt}) {
 return <div id="print-receipt" className="rounded-lg border border-slate-200 p-4 text-sm">
  <div className="mb-4 border-b border-dashed pb-3 text-center"><h2 className="text-xl font-bold">{receipt.shop.name}</h2>{receipt.shop.address&&<p className="whitespace-pre-wrap break-words text-xs">{receipt.shop.address}</p>}{receipt.shop.phone&&<p className="text-xs">{receipt.shop.phone}</p>}<p>Cash sale · {saleId(receipt.id)}</p><p className="text-xs text-muted">{dateTime(receipt.createdAt)}</p></div>
  {receipt.items.map(l=><div key={l.productId} className="mb-3"><p className="font-medium">{l.name}</p><div className="flex justify-between"><span>{l.quantity} × {money(l.unitPriceCents)}</span><span>{money(l.lineTotalCents)}</span></div></div>)}
  <div className="space-y-2 border-t border-dashed pt-3">{[['Subtotal',receipt.subtotalCents],['Discount',receipt.discountCents],['Total',receipt.totalCents],['Cash received',receipt.cashCents],['Change',receipt.changeCents]].map(([label,value])=><div key={label} className="flex justify-between"><span>{label}</span><strong>{money(Number(value))}</strong></div>)}</div><p className="mt-4 text-center text-xs">Thank you!</p>
 </div>
}
