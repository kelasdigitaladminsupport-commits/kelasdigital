import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Clock, Check } from 'lucide-react'
import Icon from '../components/Icon'
import { useCatalog } from '../context/CatalogContext'
import { rupiah } from '../lib/format'
import { NotFound } from './Static'

export default function ServiceDetail() {
  const { slug } = useParams()
  const nav = useNavigate()
  const { services, loading } = useCatalog()
  const s = services.find(x => x.slug === slug)
  const [picked, setPicked] = useState<string>()
  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><div className="skeleton h-64" /></div>
  if (!s) return <NotFound />
  const pkg = picked ?? s.packages[1]?.id ?? s.packages[0]?.id
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link to="/layanan" className="text-sm text-brand">← Semua layanan</Link>
      <div className="mt-4 flex items-center gap-4">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand/15 text-brand"><Icon name={s.icon} className="h-8 w-8" /></div>
        <div><h1 className="text-3xl font-extrabold">{s.name}</h1><p className="text-slate-500 dark:text-slate-400">{s.desc}</p></div>
      </div>
      <h2 className="mb-3 mt-8 text-xl font-bold">Pilih Paket</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {s.packages.map(p => (
          <button key={p.id} onClick={() => setPicked(p.id)} className={`card p-5 text-left transition ${pkg === p.id ? '!border-brand ring-2 ring-brand/30' : ''}`}>
            <div className="flex items-center justify-between"><b>{p.name}</b>{pkg === p.id && <Check className="h-4 w-4 text-brand" />}</div>
            <p className="mt-2 text-2xl font-extrabold text-brand">{rupiah(p.price)}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{p.desc}</p>
            <p className="mt-3 flex items-center gap-1 text-xs"><Clock className="h-3 w-3" />Estimasi {p.days} hari</p>
          </button>
        ))}
      </div>
      <div className="card mt-8 p-5 text-sm text-slate-500 dark:text-slate-400"><b className="text-slate-800 dark:text-slate-200">Syarat & ketentuan singkat:</b> hasil dikerjakan sesuai brief; revisi mengikuti paket; pembayaran dilakukan di muka.</div>
      <button className="btn-primary mt-6" onClick={() => nav(`/checkout?layanan=${s.slug}&paket=${pkg}`)}>Pesan Sekarang</button>
    </div>
  )
}
