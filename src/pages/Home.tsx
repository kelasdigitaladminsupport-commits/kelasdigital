import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, MessageCircle, ShieldCheck, Zap, Eye, Headphones, QrCode } from 'lucide-react'
import Icon from '../components/Icon'
import ServiceCard from '../components/ServiceCard'
import { FAQList } from './Static'
import { useCatalog } from '../context/CatalogContext'
import { useSettings } from '../context/SettingsContext'
import Testimonials from '../components/Testimonials'
import { usePublicReviews } from '../lib/reviews'
import { waLink } from '../lib/format'

const steps = ['Pilih layanan', 'Lengkapi formulir', 'Periksa pesanan', 'Lakukan pembayaran', 'Pesanan diproses', 'Terima hasil pekerjaan']
const perks = [
  { i: Zap, t: 'Pemesanan Mudah', d: 'Alur singkat, mirip top-up.' }, { i: QrCode, t: 'Pembayaran Praktis', d: 'QRIS dengan nominal otomatis.' },
  { i: Eye, t: 'Proses Transparan', d: 'Pantau status pengerjaan.' }, { i: ShieldCheck, t: 'Layanan Profesional', d: 'Hasil rapi dan terukur.' }, { i: Headphones, t: 'Dukungan Pelanggan', d: 'Tanya via WhatsApp.' }
]

export default function Home() {
  const { categories, services } = useCatalog()
  const { hero } = useSettings()
  const hw = hero.headline.split(' ')
  const reviews = usePublicReviews()
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 md:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="rounded-full border border-brand/40 px-3 py-1 text-xs font-semibold text-brand">Marketplace Jasa Digital</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-5xl">{hw.slice(0, -2).join(' ')} <span className="bg-gradient-to-r from-brand to-accent bg-clip-text text-transparent">{hw.slice(-2).join(' ')}</span></h1>
            <p className="mt-4 max-w-lg text-slate-500 dark:text-slate-400">{hero.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/layanan" className="btn-primary">Jelajahi Layanan <ArrowRight className="h-4 w-4" /></Link>
              <a href={waLink()} target="_blank" rel="noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />Konsultasi</a>
            </div>
          </motion.div>
          <div className="grid grid-cols-2 gap-4">
            {services.slice(0, 4).map((s, i) => (
              <motion.div key={s.id} animate={{ y: [0, i % 2 ? 10 : -10, 0] }} transition={{ repeat: Infinity, duration: 5 + i }} className="card grid place-items-center p-6 text-center">
                <Icon name={s.icon} className="h-10 w-10 text-brand" /><p className="mt-2 text-sm font-semibold">{s.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-extrabold">Kategori Layanan</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(c => (
            <Link key={c.id} to={`/layanan?kategori=${c.id}`} className="card p-5 transition hover:-translate-y-1 hover:border-brand/50">
              <Icon name={c.icon} className="h-8 w-8 text-brand" /><h3 className="mt-3 font-bold">{c.name}</h3><p className="text-sm text-slate-500 dark:text-slate-400">{c.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-extrabold">Layanan Populer</h2><Link to="/layanan" className="text-sm font-semibold text-brand">Lihat semua</Link></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{services.slice(0, 8).map(s => <ServiceCard key={s.id} s={s} />)}</div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="rounded-3xl bg-gradient-to-r from-brand to-accent p-8 text-navy-950 md:flex md:items-center md:justify-between">
          <div><h3 className="text-2xl font-extrabold">Diskon 10% untuk pesanan pertama</h3><p>Gunakan kode <b>DIGITAL10</b> saat checkout (demo).</p></div>
          <Link to="/layanan" className="mt-4 inline-flex rounded-xl bg-navy-950 px-5 py-2.5 font-semibold text-white md:mt-0">Pakai Sekarang</Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-extrabold">Cara Pemesanan</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {steps.map((s, i) => <div key={s} className="card p-4 text-center"><div className="mx-auto mb-2 grid h-9 w-9 place-items-center rounded-full bg-brand font-bold text-navy-950">{i + 1}</div><p className="text-sm font-semibold">{s}</p></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-extrabold">Keunggulan Kelas Digital</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {perks.map(p => <div key={p.t} className="card p-5"><p.i className="h-6 w-6 text-brand" /><h3 className="mt-2 font-bold">{p.t}</h3><p className="text-sm text-slate-500 dark:text-slate-400">{p.d}</p></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        {reviews.status === 'loading' ? <div className="skeleton mx-auto h-72 max-w-3xl" /> : <Testimonials items={reviews.status === 'real' ? reviews.items : undefined} />}
        {reviews.status === 'demo' && <p className="mt-4 text-center text-xs text-slate-500">Testimoni di atas adalah contoh demo. Testimoni asli muncul di sini setelah ulasan pelanggan ditayangkan admin.</p>}
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12"><h2 className="mb-6 text-2xl font-extrabold">FAQ</h2><FAQList /></section>
    </>
  )
}
