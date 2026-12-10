import { useEffect, useState } from 'react'
import { Banknote, ReceiptText, Package, AlertTriangle, CalendarDays, ArrowRight, Info } from 'lucide-react'
const formatLkr = (amount:number) => 'Rs. ' + new Intl.NumberFormat('en-LK', { minimumFractionDigits:2, maximumFractionDigits:2 }).format(amount)
const cards = [
  {title:"Today's Sales", value:formatLkr(24560), detail:'Sample daily revenue', icon:Banknote, style:'bg-blue-50 text-blue-600'},
  {title:"Today's Transactions", value:'28', detail:'Sample completed sales', icon:ReceiptText, style:'bg-emerald-50 text-emerald-600'},
  {title:'Total Products', value:'156', detail:'Sample inventory count', icon:Package, style:'bg-violet-50 text-violet-600'},
  {title:'Low Stock Products', value:'8', detail:'Sample stock alerts', icon:AlertTriangle, style:'bg-amber-50 text-amber-600'}
]
const transactions = [
  {id:'TXN-0028',time:'11:42 AM',items:3,method:'Cash',amount:1850},
  {id:'TXN-0027',time:'11:26 AM',items:2,method:'Card',amount:2450},
  {id:'TXN-0026',time:'10:58 AM',items:5,method:'Cash',amount:3780},
  {id:'TXN-0025',time:'10:32 AM',items:1,method:'Cash',amount:650},
  {id:'TXN-0024',time:'09:47 AM',items:4,method:'Card',amount:2920}
]
export default function Dashboard({onViewSales}:{onViewSales:()=>void}) {
 const [counts,setCounts]=useState<{total:number;low:number}|null>(null)
 useEffect(()=>{window.tillzeno?.products.list().then(items=>setCounts({total:items.length,low:items.filter(p=>p.stock<=p.lowStock).length})).catch(()=>setCounts(null))},[])
 const liveCards=cards.map((card,i)=>i===2?{...card,value:counts?String(counts.total):'—',detail:'Local inventory count'}:i===3?{...card,value:counts?String(counts.low):'—',detail:'Local stock alerts'}:card)
 return <div className="mx-auto max-w-[1500px]">
   <div className="mb-5 flex items-end justify-between gap-4"><div><div className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Overview</div><h1 className="text-3xl font-bold tracking-tight">Dashboard</h1><p className="mt-2 text-sm text-muted">Here's a snapshot of your retail business.</p></div><div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600"><CalendarDays size={16}/> Sample day</div></div>
   <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">{liveCards.map(({title,value,detail,icon:Icon,style})=><article key={title} className="rounded-xl border border-slate-200 bg-white p-4"><div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium text-muted">{title}</span><span className={`rounded-lg p-2 ${style}`}><Icon size={20}/></span></div><p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p><p className="mt-2 text-xs text-muted">{detail}</p></article>)}</div>
   <div className="mb-4 flex items-center gap-3 rounded-lg border border-blue-100 bg-accent px-4 py-2.5 text-xs text-blue-800"><Info size={17} className="shrink-0"/><span><strong>Preview data.</strong> Sales figures and transactions are fictional until Phase 4. Product counts reflect local inventory; completed cash sales are stored in SQLite.</span></div>
   <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-3"><div><h2 className="text-base font-semibold">Recent transactions</h2><p className="mt-1 text-xs text-muted">Latest sample sales activity</p></div><button onClick={onViewSales} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-primary hover:bg-accent">Sales history <ArrowRight size={15}/></button></div>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs font-medium text-muted"><tr>{['Transaction ID','Time','Items','Payment','Amount','Status'].map(t=><th key={t} scope="col" className="whitespace-nowrap px-5 py-2 font-medium">{t}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{transactions.map(t=><tr key={t.id} className="hover:bg-slate-50"><td className="px-5 py-2.5 font-semibold text-primary">{t.id}</td><td className="whitespace-nowrap px-5 py-2.5 text-muted">{t.time}</td><td className="px-5 py-2.5">{t.items}</td><td className="px-5 py-2.5">{t.method}</td><td className="whitespace-nowrap px-5 py-2.5 font-semibold tabular-nums">{formatLkr(t.amount)}</td><td className="px-5 py-2.5"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">Completed</span></td></tr>)}</tbody></table></div>
    <div className="border-t border-slate-100 px-5 py-2 text-xs text-muted">Showing 5 sample transactions</div>
   </section>
 </div>
}
