import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import ServiceCard from '../components/ServiceCard'
import { useCatalog } from '../context/CatalogContext'

export default function Services() {
  const { services, categories, loading } = useCatalog()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('default')
  const cat = params.get('kategori') || 'semua'

  const list = useMemo(() => {
    const min = (s: typeof services[0]) => Math.min(...s.packages.map(p => p.price))
    let r = services.filter(s => (cat === 'semua' || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase()))
    if (sort === 'asc') r = [...r].sort((a, b) => min(a) - min(b))
    if (sort === 'desc') r = [...r].sort((a, b) => min(b) - min(a))
    return r
  }, [services, q, cat, sort])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Semua Layanan</h1>
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input className="input !pl-10" placeholder="Cari layanan..." value={q} onChange={e => setQ(e.target.value)} /></div>
        <select className="input md:w-52" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="default">Urutkan</option><option value="asc">Harga terendah</option><option value="desc">Harga tertinggi</option>
        </select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[{ id: 'semua', name: 'Semua' }, ...categories].map(c => (
          <button key={c.id} onClick={() => setParams(c.id === 'semua' ? {} : { kategori: c.id })}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${cat === c.id ? 'border-brand bg-brand text-navy-950' : 'border-slate-300 dark:border-white/15'}`}>{c.name}</button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-52" />) : list.map(s => <ServiceCard key={s.id} s={s} />)}
      </div>
      {!loading && list.length === 0 && <p className="mt-10 text-center text-slate-500">Layanan tidak ditemukan.</p>}
    </div>
  )
}
