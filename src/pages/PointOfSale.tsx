import { useEffect, useRef, useState } from 'react'
import { Search, ShoppingCart, Minus, Plus, Trash2, Banknote, Printer, CheckCircle2, X } from 'lucide-react'
import type { Product } from '../../electron/product-types'
import type { Receipt, SaleInput } from '../../electron/sale-types'

const money=(n:number)=>'Rs. '+(n/100).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2})
const parse=(value:string)=>/^\d+(\.\d{1,2})?$/.test(value.trim()) && Number.isFinite(Number(value)) ? Math.round(Number(value)*100) : NaN
const field='w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary'
const primary='flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
const message=(e:unknown)=>e instanceof Error?e.message.replace(/^Error invoking remote method '[^']+': Error: /,''):'Something went wrong.'
type CartLine={product:Product;quantity:number}

export default function PointOfSale(){
 const [products,setProducts]=useState<Product[]>([])
 const [cart,setCart]=useState<CartLine[]>([])
 const [query,setQuery]=useState('')
 const [discount,setDiscount]=useState('0')
 const [cash,setCash]=useState('')
 const [error,setError]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [receipt,setReceipt]=useState<Receipt|null>(null)
 const [printError,setPrintError]=useState('')
 const lock=useRef(false)
 const request=useRef<SaleInput|null>(null)
 const search=useRef<HTMLInputElement>(null)
 const api=window.tillzeno
 async function refresh(){
   if(!api){setError('Open the desktop application.');setLoading(false);return}
   try{setProducts(await api.products.list())}catch(e){setError(message(e))}finally{setLoading(false)}
 }
 useEffect(()=>{void refresh()},[])
 const visible=products.filter(p=>[p.name,p.code,p.barcode].some(s=>s.toLowerCase().includes(query.trim().toLowerCase())))
 const subtotal=cart.reduce((sum,l)=>sum+Math.round(l.product.sellingPrice*100)*l.quantity,0)
 const discountCents=parse(discount||'0')
 const cashCents=parse(cash)
 const discountValid=Number.isSafeInteger(discountCents)&&discountCents>=0&&discountCents<=subtotal
 const total=discountValid?subtotal-discountCents:subtotal
 const valid=cart.length>0&&discountValid&&Number.isSafeInteger(cashCents)&&cashCents>=total&&cashCents<=999999999999
 function change(p:Product,delta:number){
   if(lock.current||receipt)return
   setError('');request.current=null
   setCart(old=>{
     const n=(old.find(l=>l.product.id===p.id)?.quantity||0)+delta
     if(n>p.stock)return old
     if(n<=0)return old.filter(l=>l.product.id!==p.id)
     return old.some(l=>l.product.id===p.id)?old.map(l=>l.product.id===p.id?{...l,quantity:n}:l):[...old,{product:p,quantity:n}]
   })
 }
 function clear(){setCart([]);setDiscount('0');setCash('');setError('');request.current=null}
 async function checkout(){
   if(!api||!valid||lock.current)return
   lock.current=true;setBusy(true);setError('')
   const payload=request.current??{requestId:crypto.randomUUID(),items:cart.map(l=>({productId:l.product.id,quantity:l.quantity,expectedPriceCents:Math.round(l.product.sellingPrice*100)})),discountCents,cashCents}
   request.current=payload
   try{const result=await api.sales.checkout(payload);setReceipt(result);clear();await refresh()}catch(e){setError(message(e))}finally{lock.current=false;setBusy(false)}
 }
 async function print(){if(!api||lock.current)return;lock.current=true;setBusy(true);setPrintError('');try{await api.sales.printReceipt()}catch(e){setPrintError(message(e))}finally{lock.current=false;setBusy(false)}}
 return <div className="mx-auto max-w-[1500px]">
  <div className="mb-5 flex items-end justify-between"><div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Checkout</p><h1 className="text-3xl font-bold tracking-tight">Point of Sale</h1><p className="mt-2 text-sm text-muted">Select products and complete a cash sale.</p></div><span className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs text-muted">Cash payments only</span></div>
  {error&&<div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error} <button className="font-semibold underline" disabled={busy} onClick={()=>{clear();void refresh()}}>Reset cart &amp; refresh</button></div>}
  <div className="grid items-start gap-4 min-[1100px]:grid-cols-[minmax(0,1fr)_360px]">
   <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="border-b border-slate-100 p-4"><label className="relative block"><Search size={18} className="absolute left-3 top-3 text-muted"/><input ref={search} autoFocus aria-label="Search products or scan barcode" className={field+' pl-10'} placeholder="Search products or scan barcode..." value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){const exact=products.find(p=>p.barcode===query.trim()&&p.barcode)||products.find(p=>p.code.toLowerCase()===query.trim().toLowerCase());if(exact){if(exact.stock<=(cart.find(l=>l.product.id===exact.id)?.quantity||0))setError('No more stock available for '+exact.name+'.');else{change(exact,1);setQuery('')}}}}}/></label></div>
    {loading?<p className="p-8 text-center text-sm text-muted">Loading products...</p>:visible.length===0?<p className="p-12 text-center text-sm text-muted">{products.length?'No matching products.':'Add products in the Products module first.'}</p>:<div className="grid gap-3 p-4 sm:grid-cols-2 2xl:grid-cols-3">{visible.map(p=>{const selected=cart.find(l=>l.product.id===p.id)?.quantity||0;return <button key={p.id} disabled={busy||selected>=p.stock} onClick={()=>change(p,1)} className="rounded-lg border border-slate-200 p-4 text-left hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"><div className="flex items-start justify-between gap-2"><p className="break-words font-semibold">{p.name}</p><Plus size={17} className="shrink-0 text-primary"/></div><p className="mt-1 text-xs text-muted">{p.code}</p><p className="mt-4 font-bold text-primary">{money(Math.round(p.sellingPrice*100))}</p><p className="mt-1 text-xs text-muted">{p.stock-selected} available{selected?' · '+selected+' in cart':''}</p></button>})}</div>}
   </section>
   <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="flex items-center justify-between border-b border-slate-100 p-4"><h2 className="flex items-center gap-2 font-semibold"><ShoppingCart size={19} className="text-primary"/>Current sale</h2><button disabled={busy||!cart.length} onClick={clear} className="text-xs font-semibold text-muted hover:text-red-600 disabled:opacity-40">Clear cart</button></div>
    <div className="max-h-80 overflow-auto p-4">{cart.length===0?<p className="py-8 text-center text-sm text-muted">Your cart is empty.</p>:<div className="space-y-4">{cart.map(({product:p,quantity:q})=><div key={p.id} className="border-b border-slate-100 pb-3"><div className="flex justify-between gap-2"><span className="font-medium text-sm">{p.name}</span><button disabled={busy} aria-label={'Remove '+p.name} onClick={()=>change(p,-q)} className="text-muted hover:text-red-600"><Trash2 size={16}/></button></div><div className="mt-2 flex items-center justify-between gap-2"><div className="flex items-center gap-2"><button disabled={busy} aria-label={'Decrease '+p.name} onClick={()=>change(p,-1)} className="rounded border p-1"><Minus size={15}/></button><span className="w-7 text-center text-sm">{q}</span><button disabled={busy||q>=p.stock} aria-label={'Increase '+p.name} onClick={()=>change(p,1)} className="rounded border p-1 disabled:opacity-30"><Plus size={15}/></button></div><span className="text-sm font-semibold">{money(Math.round(p.sellingPrice*100)*q)}</span></div></div>)}</div>}</div>
    <div className="space-y-3 border-t border-slate-200 p-4"><div className="flex justify-between text-sm text-muted">Subtotal <strong className="text-ink">{money(subtotal)}</strong></div><label className="block text-sm font-medium">Discount (Rs.)<input disabled={busy} type="number" min="0" step="0.01" value={discount} onChange={e=>{setDiscount(e.target.value);request.current=null}} className={field+' mt-1'}/></label>{!discountValid&&<p className="text-xs text-red-600">Discount must not exceed subtotal.</p>}<div className="flex justify-between rounded-lg bg-accent p-3 font-bold text-primary">Total <span>{money(total)}</span></div><label className="block text-sm font-medium">Cash received (Rs.)<input disabled={busy} type="number" min="0" step="0.01" value={cash} onChange={e=>{setCash(e.target.value);request.current=null}} className={field+' mt-1'} placeholder="0.00"/></label><button disabled={busy||!cart.length||!discountValid} onClick={()=>{setCash((total/100).toFixed(2));request.current=null}} className="text-xs font-semibold text-primary disabled:opacity-40">Exact cash</button><div className="flex justify-between text-sm font-semibold"><span>{cashCents<total?'Amount due':'Change'}</span><span>{Number.isFinite(cashCents)?money(Math.abs(cashCents-total)):'—'}</span></div><button disabled={!valid||busy||!api} onClick={()=>void checkout()} className={primary+' w-full'}><Banknote size={18}/>{busy?'Processing…':'Complete sale'}</button></div>
   </section>
  </div>
  {receipt&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4"><section role="dialog" aria-modal="true" aria-label="Sale receipt" className="max-h-[92vh] w-full max-w-md overflow-auto rounded-xl bg-white p-5 shadow-lg">
    <div className="mb-4 flex justify-between"><div className="flex items-center gap-2 font-semibold text-emerald-700"><CheckCircle2 size={20}/>Sale completed</div><button disabled={busy} aria-label="Close receipt" onClick={()=>{setReceipt(null);setPrintError('');search.current?.focus()}}><X size={20}/></button></div>
    <div id="print-receipt" className="rounded-lg border border-slate-200 p-4 text-sm"><div className="mb-4 border-b border-dashed pb-3 text-center"><h2 className="text-xl font-bold">Tillzeno</h2><p>Cash sale · #{String(receipt.id).padStart(6,'0')}</p><p className="text-xs text-muted">{new Date(receipt.createdAt).toLocaleString('en-LK')}</p></div>{receipt.items.map(l=><div key={l.productId} className="mb-3"><p className="font-medium">{l.name}</p><div className="flex justify-between"><span>{l.quantity} × {money(l.unitPriceCents)}</span><span>{money(l.lineTotalCents)}</span></div></div>)}<div className="space-y-2 border-t border-dashed pt-3">{[['Subtotal',receipt.subtotalCents],['Discount',receipt.discountCents],['Total',receipt.totalCents],['Cash received',receipt.cashCents],['Change',receipt.changeCents]].map(([label,value])=><div key={label} className="flex justify-between"><span>{label}</span><strong>{money(Number(value))}</strong></div>)}</div><p className="mt-4 text-center text-xs">Thank you!</p></div>
    {printError&&<p role="alert" className="mt-3 text-xs text-red-700">{printError}</p>}
    <div className="mt-4 flex gap-3"><button disabled={busy} onClick={()=>void print()} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 p-3 text-sm font-semibold"><Printer size={17}/>Print receipt</button><button disabled={busy} className={primary+' flex-1'} onClick={()=>{setReceipt(null);setPrintError('');search.current?.focus()}}>New sale</button></div>
  </section></div>}
 </div>
}
