import { useEffect,useState,type FormEvent } from 'react'
import { Store,Database,Download,Upload,Info,Save } from 'lucide-react'
import type { ShopSettings,StorageInfo } from '../../electron/settings-types'
import { errorMessage } from '../components/sales-format'
const field='mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary'
const button='flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40'
const initial={name:'Tillzeno',address:'',phone:''}
export default function Settings(){
 const [shop,setShop]=useState<ShopSettings>(initial)
 const [info,setInfo]=useState<StorageInfo|null>(null)
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [success,setSuccess]=useState('')
 const api=window.tillzeno?.settings
 async function load(){
  setLoading(true)
  try{if(!api)throw new Error('Open Tillzeno in the desktop application.');const [details,storage]=await Promise.all([api.get(),api.info()]);setShop(details);setInfo(storage)}
  catch(e){setError(errorMessage(e))}finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[])
 async function save(e:FormEvent){e.preventDefault();if(!api||busy)return;setBusy(true);setError('');setSuccess('');try{setShop(await api.save(shop));setSuccess('Shop details saved. New receipts will use these details.')}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 async function backup(){if(!api||busy)return;setBusy(true);setError('');setSuccess('');try{const result=await api.backup();if(result)setSuccess('Backup saved: '+result.path)}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 async function restore(){if(!api||busy)return;setBusy(true);setError('');setSuccess('');try{const result=await api.restore();if(result){await load();setSuccess('Backup restored. Previous data safety backup: '+result.safetyBackup)}}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 return <div className="mx-auto max-w-[1100px]">
  <div className="mb-5"><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Preferences</p><h1 className="text-3xl font-bold tracking-tight">Settings</h1><p className="mt-2 text-sm text-muted">Manage shop details and protect your local business data.</p></div>
  {error&&<p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 break-all">{error}</p>}
  {success&&<p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 break-all">{success}</p>}
  <section className="mb-4 rounded-xl border border-slate-200 bg-white p-5"><div className="mb-5 flex items-center gap-3"><Store className="text-primary"/><div><h2 className="font-semibold">Shop information</h2><p className="text-xs text-muted">These details appear on new receipts.</p></div></div>
  <form onSubmit={save} className="space-y-4"><label className="block text-sm font-medium">Shop name<input className={field} maxLength={120} required disabled={busy||loading} value={shop.name} onChange={e=>setShop({...shop,name:e.target.value})}/></label><label className="block text-sm font-medium">Address (optional)<textarea className={field} rows={2} maxLength={500} disabled={busy||loading} value={shop.address} onChange={e=>setShop({...shop,address:e.target.value})}/></label><label className="block text-sm font-medium">Contact number (optional)<input type="tel" className={field} maxLength={50} disabled={busy||loading} value={shop.phone} onChange={e=>setShop({...shop,phone:e.target.value})}/></label><button type="submit" disabled={busy||loading||!api} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"><Save size={16}/>Save shop details</button></form></section>
  <section className="mb-4 rounded-xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center gap-3"><Database className="text-primary"/><div><h2 className="font-semibold">Database backup &amp; restore</h2><p className="text-xs text-muted">Keep a copy of products, transactions and shop information.</p></div></div>
  <div className="grid gap-3 md:grid-cols-2"><div className="rounded-lg border p-4"><h3 className="text-sm font-semibold">Create backup</h3><p className="my-2 text-xs leading-5 text-muted">Save a SQLite backup file to a location of your choice.</p><button className={button} disabled={busy||loading||!api} onClick={()=>void backup()}><Download size={16}/>Save backup</button></div><div className="rounded-lg border p-4"><h3 className="text-sm font-semibold">Restore backup</h3><p className="my-2 text-xs leading-5 text-muted">Replaces current data after confirmation. A safety backup is created automatically.</p><button className={button+' text-amber-700'} disabled={busy||loading||!api} onClick={()=>void restore()}><Upload size={16}/>Restore backup</button></div></div></section>
  <section className="rounded-xl border border-slate-200 bg-white p-5"><div className="mb-4 flex items-center gap-3"><Info className="text-primary"/><h2 className="font-semibold">Application information</h2></div><div className="space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted">Version</span><strong>{info?.version||'—'}</strong></div><div className="flex justify-between"><span className="text-muted">Storage mode</span><strong>Local SQLite · Offline</strong></div><div><p className="mb-1 text-muted">Database location</p><p className="break-all rounded-lg bg-slate-50 p-3 font-mono text-xs">{info?.databasePath||'—'}</p></div></div></section>
 </div>
}
