import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { categories as demoCats, services as demoServices, Service } from '../lib/data'

type Cat = { id: string; name: string; desc: string; icon: string }
type CatalogCtx = { services: Service[]; categories: Cat[]; loading: boolean; demo: boolean }
const Ctx = createContext<CatalogCtx>({ services: [], categories: [], loading: true, demo: true })
export const useCatalog = () => useContext(Ctx)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogCtx>({ services: [], categories: [], loading: true, demo: false })
  useEffect(() => {
    if (!supabase) { setState({ services: demoServices, categories: demoCats, loading: false, demo: true }); return }
    ;(async () => {
      const [c, p] = await Promise.all([
        supabase!.from('categories').select('*').eq('is_active', true).order('sort_order'),
        supabase!.from('products').select('*, categories(slug), product_packages(*)').eq('is_active', true).order('created_at')
      ])
      if (c.error || p.error) {
        console.error('Katalog gagal dimuat dari Supabase:', c.error ?? p.error)
        setState({ services: demoServices, categories: demoCats, loading: false, demo: true }); return }
      const services: Service[] = (p.data as any[]).map(r => ({
        id: r.id, slug: r.slug, category: r.categories?.slug ?? 'lainnya', name: r.name, desc: r.description, icon: r.icon || 'FileText', thumb: r.thumbnail_url || undefined,
        packages: (r.product_packages as any[]).filter(k => k.is_active).sort((a, b) => a.sort_order - b.sort_order)
          .map(k => ({ id: k.id, name: k.name, price: Number(k.price), days: k.eta_days, desc: k.description || '' }))
      })).filter(s => s.packages.length > 0)
      const categories: Cat[] = (c.data as any[]).map(r => ({ id: r.slug, name: r.name, desc: r.description || '', icon: r.icon || 'Sparkles' }))
      setState({ services, categories, loading: false, demo: false })
    })()
  }, [])
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
