import { useEffect, useState } from 'react'
import { CalendarDays, ReceiptText, Banknote, TrendingUp, ChevronLeft, ChevronRight, Eye, Printer, X } from 'lucide-react'
import type { Receipt, SalesReport } from '../../electron/sale-types'
import { money,saleId,dateTime,localDay,errorMessage } from '../components/sales-format'
import ReceiptDetails from '../components/ReceiptDetails'
const field='rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary'
export default function SalesHistory(){
 const [from,setFrom]=useState('')
 const [to,setTo]=useState('')
 const [page,setPage]=useState(1)
 const [report,setReport]=useState<SalesReport|null>(null)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [receipt,setReceipt]=useState<Receipt|null>(null)
 const [busy,setBusy]=useState(false)
 const [printError,setPrintError]=useState('')
 const api=window.tillzeno?.sales
 useEffect(()=>{
   let active=true
   setLoading(true);setError('');setReport(null)
   if(!api){setError('Open Tillzeno in the desktop application.');setLoading(false);return}
   if(from&&to&&from>to){setError('Start date must be before or equal to end date.');setLoading(false);return}
   api.report({from,to,page}).then(result=>{if(active)setReport(result)}).catch(e=>{if(active)setError(errorMessage(e))}).finally(()=>{if(active)setLoading(false)})
   return ()=>{active=false}
 },[from,to,page])
 async function open(id:number){if(!api||busy)return;setBusy(true);setError('');setPrintError('');try{setReceipt(await api.getReceipt(id))}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 async function print(){if(!api||busy)return;setBusy(true);setPrintError('');try{await api.printReceipt()}catch(e){setPrintError(errorMessage(e))}finally{setBusy(false)}}
 const pages=report?Math.max(1,Math.ceil(report.count/report.pageSize)):1
 return <div className="mx-auto max-w-[1500px]">
  <div className="mb-5"><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Records</p><h1 className="text-3xl font-bold tracking-tight">Sales History</h1><p className="mt-2 text-sm text-muted">View completed cash sales and reprint receipts.</p></div>
  <section className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"><CalendarDays size={20} className="mb-2 text-primary"/><label className="text-xs font-medium text-muted">From<input type="date" className={field+' mt-1 block'} value={from} onChange={e=>{setFrom(e.target.value);setPage(1)}}/></label><label className="text-xs font-medium text-muted">To<input type="date" className={field+' mt-1 block'} value={to} onChange={e=>{setTo(e.target.value);setPage(1)}}/></label><button onClick={()=>{const today=localDay();setFrom(today);setTo(today);setPage(1)}} className="rounded-lg border border-blue-200 bg-accent px-4 py-2 text-sm font-semibold text-primary">Today</button><button onClick={()=>{setFrom('');setTo('');setPage(1)}} className="rounded-lg border px-4 py-2 text-sm font-medium">All time</button></section>
  {error&&<p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  <div className="mb-4 grid grid-cols-3 gap-4">{[{label:'Sales revenue',value:report?money(report.revenueCents):'—',icon:Banknote},{label:'Transactions',value:report?String(report.count):'—',icon:ReceiptText},{label:'Gross profit',value:report?money(report.grossProfitCents):'—',icon:TrendingUp}].map(({label,value,icon:Icon})=><article key={label} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex justify-between text-sm text-muted">{label}<Icon size={19} className="text-primary"/></div><p className="mt-2 text-xl font-bold">{value}</p></article>)}</div>
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b p-4"><h2 className="font-semibold">Completed transactions</h2><p className="mt-1 text-xs text-muted">Gross profit = revenue after discounts minus recorded item costs.</p></div>
  {loading?<p className="p-12 text-center text-sm text-muted">Loading sales…</p>:report?.rows.length?<div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr>{['Sale ID','Date & time','Units','Total','Gross profit','Receipt'].map(h=><th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{report.rows.map(r=><tr key={r.id}><td className="px-4 py-3 font-semibold text-primary">{saleId(r.id)}</td><td className="px-4 py-3 text-muted">{dateTime(r.createdAt)}</td><td className="px-4 py-3">{r.units}</td><td className="px-4 py-3 font-semibold">{money(r.totalCents)}</td><td className={`px-4 py-3 ${r.grossProfitCents<0?'text-red-600':'text-emerald-700'}`}>{money(r.grossProfitCents)}</td><td className="px-4 py-3"><button disabled={busy} onClick={()=>void open(r.id)} className="flex items-center gap-2 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-accent"><Eye size={16}/> View</button></td></tr>)}</tbody></table></div>:<p className="p-12 text-center text-sm text-muted">{error?'Unable to show sales.':'No sales for the selected dates.'}</p>}
  <div className="flex items-center justify-between border-t p-3 text-xs text-muted"><span>{report?report.count+' transaction(s) · Page '+report.page+' of '+pages:'—'}</span><div className="flex gap-2"><button aria-label="Previous page" disabled={loading||!report||report.page<=1} onClick={()=>setPage(Math.max(1,(report?.page||1)-1))} className="rounded border p-2 disabled:opacity-30"><ChevronLeft size={16}/></button><button aria-label="Next page" disabled={loading||!report||report.page>=pages} onClick={()=>setPage((report?.page||1)+1)} className="rounded border p-2 disabled:opacity-30"><ChevronRight size={16}/></button></div></div></section>
  {receipt&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4"><section role="dialog" aria-modal="true" aria-label="Historical receipt" className="max-h-[92vh] w-full max-w-md overflow-auto rounded-xl bg-white p-5 shadow-lg"><div className="mb-4 flex justify-between"><h2 className="font-semibold">Receipt {saleId(receipt.id)}</h2><button disabled={busy} onClick={()=>setReceipt(null)} aria-label="Close receipt"><X size={20}/></button></div><ReceiptDetails receipt={receipt}/>{printError&&<p role="alert" className="mt-3 text-xs text-red-700">{printError}</p>}<div className="mt-4 flex gap-3"><button disabled={busy} onClick={()=>void print()} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white"><Printer size={17}/>Print receipt</button><button disabled={busy} onClick={()=>setReceipt(null)} className="rounded-lg border px-4 py-3 text-sm">Close</button></div></section></div>}
 </div>
}
