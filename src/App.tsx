import { useEffect, useState } from 'react'
import { PanelLeftClose, PanelLeftOpen, Monitor, ChevronRight } from 'lucide-react'
import { navigation, type Page } from './components/navigation'
import Dashboard from './pages/Dashboard'
import Placeholder from './pages/Placeholder'
import Products from './pages/Products'
import PointOfSale from './pages/PointOfSale'
import SalesHistory from './pages/SalesHistory'
export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [version, setVersion] = useState('')
  useEffect(() => { window.tillzeno?.getVersion().then(setVersion).catch(() => {}) }, [])
  const active = navigation.find(item => item.id === page)!
  return <div className="flex h-screen flex-col overflow-hidden">
    <div className="flex h-8 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 pr-40 text-xs font-medium text-slate-600 select-none" style={{WebkitAppRegion: 'drag'} as React.CSSProperties}><img src="./logo.svg" alt="" className="h-4 w-4"/>Tillzeno</div>
    <div className="flex min-h-0 flex-1 overflow-hidden">
    <aside className={`flex shrink-0 flex-col border-r border-slate-200 bg-white ${collapsed ? 'w-[76px]' : 'w-64'}`}>
      <div className="flex h-[72px] items-center gap-3 px-5">
        <img src="./logo.svg" className="h-9 w-9 shrink-0" alt="Tillzeno logo"/>
        {!collapsed && <div><div className="text-xl font-bold tracking-tight">Tillzeno<span className="text-primary">.</span></div><div className="text-[10px] text-muted">Simple retail. Seamless sales.</div></div>}
      </div>
      <div className="px-3 pt-4">{!collapsed && <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted">Workspace</p>}
        <nav aria-label="Main navigation" className="space-y-1">{navigation.map(({id,label,icon:Icon}) => <button key={id} onClick={() => setPage(id)} aria-current={page===id?'page':undefined} title={label} aria-label={label} className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium ${page===id?'bg-accent text-primary':'text-slate-600 hover:bg-slate-50'} ${collapsed?'justify-center':''}`}><Icon size={19}/>{!collapsed && <span className="flex-1">{label}</span>}{!collapsed && page===id && <span className="h-5 w-1 rounded-full bg-primary"/>}</button>)}</nav>
      </div>
      <div className="mt-auto border-t border-slate-100 p-4"><div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"><Monitor size={19} className="shrink-0 text-muted"/>{!collapsed&&<div><p className="text-xs font-semibold">Local workspace</p><p className="mt-1 text-[10px] text-muted">Phase 4 · {version ? 'v'+version : 'Preview'}</p></div>}</div></div>
    </aside>
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-7">
        <div className="flex items-center gap-4"><button aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} title={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)} className="rounded-md p-2 text-muted hover:bg-slate-100">{collapsed?<PanelLeftOpen size={20}/>:<PanelLeftClose size={20}/>}</button><span className="h-6 w-px bg-slate-200"/><span className="text-xs text-muted">Workspace</span><ChevronRight size={14} className="text-slate-400"/><span className="text-sm font-semibold">{active.label}</span></div>
        <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"><span className="h-2 w-2 rounded-full bg-blue-500"/>Local mode</div>
      </header>
      <main className="flex-1 overflow-auto p-5 lg:p-6">{page === 'dashboard' ? <Dashboard onViewSales={()=>setPage('sales')}/> : page === 'pos' ? <PointOfSale/> : page === 'products' ? <Products/> : page === 'sales' ? <SalesHistory/> : <Placeholder page={page}/>}</main>
      <footer className="flex shrink-0 justify-between border-t border-slate-200 bg-white px-7 py-2.5 text-[11px] text-muted"><span>Tillzeno · Retail workspace</span><span>Phase 4 • Local cash sales</span></footer>
    </div>
    </div>
  </div>
}
