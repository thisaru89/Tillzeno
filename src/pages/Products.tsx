import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Search, Package, Pencil, Trash2, X, AlertTriangle } from 'lucide-react'
import type { Product, ProductInput } from '../../electron/product-types'

const empty: ProductInput = { name:'', code:'', barcode:'', buyingPrice:0, sellingPrice:0, stock:0, lowStock:5 }
const currency = (n:number) => 'Rs. ' + n.toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2})
const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary'
const primary = 'flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50'
function message(error:unknown) { return error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': Error: /,'') : 'Something went wrong.' }

export default function Products() {
 const [items,setItems]=useState<Product[]>([])
 const [query,setQuery]=useState('')
 const [lowOnly,setLowOnly]=useState(false)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [formError,setFormError]=useState('')
 const [editing,setEditing]=useState<Product | 'new' | null>(null)
 const [draft,setDraft]=useState<ProductInput>(empty)
 const [deleting,setDeleting]=useState<Product|null>(null)
 const [busy,setBusy]=useState(false)
 const api=window.tillzeno?.products
 async function refresh() {
   if (!api) { setError('Open Tillzeno in the desktop application.'); setLoading(false); return }
   setError('')
   try { setItems(await api.list()) } catch(e) { setError(message(e)) } finally { setLoading(false) }
 }
 useEffect(()=>{void refresh()},[])
 const low=items.filter(p=>p.stock<=p.lowStock).length
 const shown=items.filter(p=>(!lowOnly || p.stock<=p.lowStock) && [p.name,p.code,p.barcode].some(v=>v.toLowerCase().includes(query.toLowerCase().trim())))
 function open(product:Product|'new') {setDraft(product==='new'?{...empty}:{...product});setFormError('');setEditing(product)}
 async function save(e:FormEvent) {
   e.preventDefault(); if(!api || busy || !editing)return
   setBusy(true);setFormError('')
   try {
     if(editing==='new') await api.create(draft)
     else await api.update(editing.id,draft)
     setEditing(null);await refresh()
   } catch(e){setFormError(message(e))} finally{setBusy(false)}
 }
 async function remove() {
   if(!api || !deleting || busy)return
   setBusy(true);setFormError('')
   try{await api.remove(deleting.id);setDeleting(null);await refresh()}catch(e){setFormError(message(e))}finally{setBusy(false)}
 }
 return <div className="mx-auto max-w-[1500px]">
   <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Inventory</p><h1 className="text-3xl font-bold tracking-tight">Products</h1><p className="mt-2 text-sm text-muted">Manage your local product catalog and stock levels.</p></div><button className={primary} disabled={!api||loading} onClick={()=>open('new')}><Plus size={18}/>Add product</button></div>
   <div className="mb-4 grid grid-cols-3 gap-4">{[{label:'Total products',value:items.length,icon:Package},{label:'Low stock',value:low,icon:AlertTriangle},{label:'Units in stock',value:items.reduce((n,p)=>n+p.stock,0),icon:Package}].map(({label,value,icon:Icon})=><div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between text-sm text-muted">{label}<Icon size={19} className="text-primary"/></div><p className="mt-2 text-2xl font-bold">{value}</p></div>)}</div>
   <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4"><div className="relative min-w-[220px] flex-1"><Search size={17} className="absolute left-3 top-2.5 text-muted"/><input className={field+' pl-9'} aria-label="Search products" placeholder="Search name, code or barcode..." value={query} onChange={e=>setQuery(e.target.value)}/></div><label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={lowOnly} onChange={e=>setLowOnly(e.target.checked)} className="accent-blue-600"/>Low stock only</label></div>
    {error&&<div role="alert" className="p-4 text-sm text-red-700">{error} <button onClick={()=>void refresh()} className="font-semibold underline">Retry</button></div>}
    {loading?<p className="p-8 text-center text-sm text-muted">Loading products...</p>:shown.length===0?<div className="flex flex-col items-center py-16 text-center"><Package size={36} className="mb-3 text-slate-400"/><h2 className="font-semibold">{items.length?'No matching products':'No products yet'}</h2><p className="mt-1 text-sm text-muted">{items.length?'Try another search or filter.':'Add your first product to begin.'}</p></div>:<div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr>{['Product','Code / barcode','Buying price','Selling price','Stock','Actions'].map(h=><th key={h} className="px-4 py-3 font-medium" scope="col">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{shown.map(p=><tr key={p.id}><td className="px-4 py-3 font-semibold">{p.name}</td><td className="px-4 py-3">{p.code}<div className="text-xs text-muted">{p.barcode||'—'}</div></td><td className="px-4 py-3">{currency(p.buyingPrice)}</td><td className="px-4 py-3 font-medium">{currency(p.sellingPrice)}</td><td className="px-4 py-3"><span className={p.stock<=p.lowStock?'rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700':'rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700'}>{p.stock} {p.stock<=p.lowStock?'· Low':''}</span></td><td className="px-4 py-3"><div className="flex gap-2"><button aria-label={'Edit '+p.name} title="Edit" onClick={()=>open(p)} className="rounded p-2 text-primary hover:bg-accent"><Pencil size={16}/></button><button aria-label={'Delete '+p.name} title="Delete" onClick={()=>{setFormError('');setDeleting(p)}} className="rounded p-2 text-red-600 hover:bg-red-50"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>}
    <div className="border-t border-slate-100 p-3 text-xs text-muted">Showing {shown.length} of {items.length} products · Stored locally</div>
   </section>
   {(editing||deleting)&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4"><section role="dialog" aria-modal="true" aria-label={deleting?'Delete product':'Product details'} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
    <div className="mb-5 flex justify-between"><h2 className="text-xl font-semibold">{deleting?'Delete product?':editing==='new'?'Add product':'Edit product'}</h2><button disabled={busy} aria-label="Close" onClick={()=>{setEditing(null);setDeleting(null)}}><X size={20}/></button></div>
    {formError&&<p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
    {deleting?<><p className="text-sm text-muted">Delete <strong>{deleting.name}</strong> from the local catalog? This cannot be undone.</p><div className="mt-6 flex justify-end gap-3"><button disabled={busy} onClick={()=>setDeleting(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={busy} onClick={()=>void remove()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Delete</button></div></>:<form onSubmit={save} className="space-y-4">
      {([{key:'name',label:'Product name'},{key:'code',label:'Product code'},{key:'barcode',label:'Barcode (optional)'}] as const).map(({key,label})=><label key={key} className="block text-sm font-medium">{label}<input autoFocus={key==='name'} maxLength={120} required={key!=='barcode'} className={field+' mt-1'} value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
      <div className="grid grid-cols-2 gap-4">{([{key:'buyingPrice',label:'Buying price (Rs.)',step:0.01},{key:'sellingPrice',label:'Selling price (Rs.)',step:0.01},{key:'stock',label:'Stock quantity',step:1},{key:'lowStock',label:'Low stock threshold',step:1}] as const).map(({key,label,step})=><label key={key} className="block text-sm font-medium">{label}<input required type="number" min={0} max={999999999} step={step} className={field+' mt-1'} value={Number.isNaN(draft[key])?'':draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.valueAsNumber})}/></label>)}</div>
      <div className="flex justify-end gap-3 pt-2"><button type="button" disabled={busy} onClick={()=>setEditing(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={busy} type="submit" className={primary}>{busy?'Saving...':'Save product'}</button></div>
    </form>}
   </section></div>}
 </div>
}
