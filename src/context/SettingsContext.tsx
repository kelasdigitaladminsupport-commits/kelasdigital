import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { setWhatsapp } from '../lib/format'

export type Settings = {
  site: { name: string; whatsapp: string; email: string; instagram: string; footer: string; logo_url: string }
  hero: { headline: string; subtitle: string }
  faq: { q: string; a: string }[] | null
  refresh: () => Promise<void>
}
const DEFAULT: Settings = {
  site: { name: 'KELAS DIGITAL', whatsapp: '', email: '', instagram: '', footer: '', logo_url: '' },
  hero: { headline: 'Pesan jasa digital semudah top-up.', subtitle: 'Akademik, kreatif, dan digital dalam satu tempat. Pilih paket, bayar lewat QRIS, dan pantau pengerjaan langsung dari akun Anda.' },
  faq: null, refresh: async () => {}
}
const Ctx = createContext<Settings>(DEFAULT)
export const useSettings = () => useContext(Ctx)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(DEFAULT)
  const refresh = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('website_settings').select('key, value')
    const m: Record<string, any> = Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value]))
    const site = { ...DEFAULT.site, ...(m.site ?? {}) }
    if (site.whatsapp) setWhatsapp(site.whatsapp)
    setS(prev => ({ ...prev, site, hero: { ...DEFAULT.hero, ...(m.hero ?? {}) }, faq: Array.isArray(m.faq?.items) && m.faq.items.length ? m.faq.items : null }))
  }, [])
  useEffect(() => { refresh() }, [refresh])
  return <Ctx.Provider value={{ ...s, refresh }}>{children}</Ctx.Provider>
}
