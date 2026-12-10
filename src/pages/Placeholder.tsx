import { navigation, type Page } from '../components/navigation'
const descriptions = { pos:'A simple workspace for creating retail sales.', products:'Manage your product catalog and stock levels.', sales:'Review completed transactions and sales records.', settings:'Configure your local retail workspace.', dashboard:'' }
export default function Placeholder({page}:{page:Page}) {
 const item=navigation.find(item=>item.id===page)!
 const Icon=item.icon
 return <div className="mx-auto max-w-[1500px]"><div className="mb-8"><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Workspace</p><h1 className="text-3xl font-bold tracking-tight">{item.label}</h1><p className="mt-2 text-sm text-muted">{descriptions[page]}</p></div><section className="flex min-h-[330px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-8 text-center"><span className="mb-5 rounded-2xl bg-accent p-5 text-primary"><Icon size={34}/></span><span className="mb-3 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-primary">Planned module</span><h2 className="text-xl font-semibold">{item.label} is coming in a later phase</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted">This page is intentionally a placeholder. This module is not yet functional. Product management is available in Phase 2.</p></section></div>
}
