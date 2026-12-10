import { useEffect, useState } from 'react'
import { Banknote, ReceiptText, Package, AlertTriangle, CalendarDays, ArrowRight, TrendingUp, RefreshCw } from 'lucide-react'
import type { DashboardData } from '../../electron/sale-types'
import { money, saleId, dateTime, errorMessage } from '../components/sales-format'

export default function Dashboard({onViewSales}:{onViewSales:()=>void}) {
 const [data,setData]=useState<DashboardData|null>(null)
 const [error,setError]=useState('')
 const [loading,setLoading]=useState(true)
 async function load(){
   setLoading(true);setError('')
   try{if(!window.tillzeno)throw new Error('Open Tillzeno in the desktop application.');setData(await window.tillzeno.sales.dashboard())}catch(e){setError(errorMessage(e))}finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[])
 const cards=[
 {title:"Today's Sales", value:data?money(data.todaySalesCents):'—', detail:'Cash sales after discounts', icon:Banknote, style:'bg-blue-50 text-blue-600'},
 {title:"Today's Transactions", value:data?String(data.todayTransactions):'—', detail:'Completed cash sales', icon:ReceiptText, style:'bg-emerald-50 text-emerald-600'},
 {title:'Total Products', value:data?String(data.totalProducts):'—', detail:'Local inventory count', icon:Package, style:'bg-violet-50 text-violet-600'},
 {title:'Low Stock Products', value:data?String(data.lowStockProducts):'—', detail:'At or below stock threshold', icon:AlertTriangle, style:'bg-amber-50 text-amber-600'}
 ]
 return <div className="mx-auto max-w-[1500px]">
  <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Overview</div><h1 className="text-3xl font-bold tracking-tight">Dashboard</h1><p className="mt-2 text-sm text-muted">Here's a snapshot of your retail business.</p></div><div className="flex gap-2"><div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-medium text-slate-600"><CalendarDays size={16}/>{data?new Date(data.date+'T00:00:00').toLocaleDateString('en-LK',{dateStyle:'medium'}):'Today'}</div><button disabled={loading} onClick={()=>void load()} title="Refresh dashboard" aria-label="Refresh dashboard" className="rounded-lg border bg-white p-2 text-muted"><RefreshCw size={16}/></button></div></div>
  {error&&<p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">{cards.map(({title,value,detail,icon:Icon,style})=><article key={title} className="rounded-xl border border-slate-200 bg-white p-4"><div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium text-muted">{title}</span><span className={`rounded-lg p-2 ${style}`}><Icon size={20}/></span></div><p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p><p className="mt-2 text-xs text-muted">{detail}</p></article>)}</div>
  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-3"><span className="rounded-lg bg-blue-50 p-2 text-primary"><TrendingUp size={20}/></span><div><p className="text-sm font-semibold">Today's gross profit</p><p className="mt-1 text-xs text-muted">Sales after discounts minus recorded product costs · excludes operating expenses</p></div></div><p className={`text-xl font-bold tabular-nums ${data&&data.todayGrossProfitCents<0?'text-red-600':'text-emerald-700'}`}>{data?money(data.todayGrossProfitCents):'—'}</p></div>
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-3"><div><h2 className="text-base font-semibold">Recent transactions</h2><p className="mt-1 text-xs text-muted">Latest completed sales</p></div><button onClick={onViewSales} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-primary hover:bg-accent">Sales history <ArrowRight size={15}/></button></div>
  {data?.recent.length?<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr>{['Transaction ID','Date & time','Units','Payment','Amount','Status'].map(t=><th key={t} scope="col" className="whitespace-nowrap px-5 py-2 font-medium">{t}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{data.recent.map(t=><tr key={t.id}><td className="px-5 py-2.5 font-semibold text-primary">{saleId(t.id)}</td><td className="whitespace-nowrap px-5 py-2.5 text-muted">{dateTime(t.createdAt)}</td><td className="px-5 py-2.5">{t.units}</td><td className="px-5 py-2.5">Cash</td><td className="whitespace-nowrap px-5 py-2.5 font-semibold">{money(t.totalCents)}</td><td className="px-5 py-2.5"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">Completed</span></td></tr>)}</tbody></table></div>:<p className="p-10 text-center text-sm text-muted">{loading?'Loading transactions…':error?'Unable to load transactions.':'No completed sales yet. Make your first sale in Point of Sale.'}</p>}
  <div className="border-t border-slate-100 px-5 py-2 text-xs text-muted">{data?'Showing '+data.recent.length+' recent transactions':'Local database'}</div></section>
 </div>
}
