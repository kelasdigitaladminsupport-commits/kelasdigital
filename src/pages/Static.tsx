import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import Icon from '../components/Icon'
import { categories, faqs as demoFaqs } from '../lib/data'
import { useSettings } from '../context/SettingsContext'

export function FAQList() {
  const [o, setO] = useState<number | null>(0)
  const faqs = useSettings().faq ?? demoFaqs
  return <div className="space-y-2">{faqs.map((f, i) => (
    <div key={f.q} className="card">
      <button className="flex w-full items-center justify-between p-4 text-left font-semibold" onClick={() => setO(o === i ? null : i)}>{f.q}<ChevronDown className={`h-4 w-4 transition ${o === i ? 'rotate-180' : ''}`} /></button>
      {o === i && <p className="px-4 pb-4 text-sm text-slate-500 dark:text-slate-400">{f.a}</p>}
    </div>))}</div>
}
const Wrap = ({ t, children }: { t: string; children: React.ReactNode }) => <div className="mx-auto max-w-3xl px-4 py-12"><h1 className="mb-6 text-3xl font-extrabold">{t}</h1>{children}</div>
export const FAQPage = () => <Wrap t="FAQ"><FAQList /></Wrap>
export const HowToOrder = () => (
  <Wrap t="Cara Pemesanan"><ol className="space-y-3">{['Pilih layanan', 'Lengkapi formulir', 'Periksa pesanan', 'Lakukan pembayaran', 'Pesanan diproses', 'Terima hasil pekerjaan'].map((s, i) => <li key={s} className="card flex items-center gap-3 p-4"><span className="grid h-8 w-8 place-items-center rounded-full bg-brand font-bold text-navy-950">{i + 1}</span>{s}</li>)}</ol></Wrap>
)
export const Categories = () => (
  <Wrap t="Kategori"><div className="grid gap-4 sm:grid-cols-2">{categories.map(c => <Link key={c.id} to={`/layanan?kategori=${c.id}`} className="card p-5 hover:border-brand/50"><Icon name={c.icon} className="h-7 w-7 text-brand" /><h3 className="mt-2 font-bold">{c.name}</h3><p className="text-sm text-slate-500">{c.desc}</p></Link>)}</div></Wrap>
)
export const Privacy = () => <Wrap t="Kebijakan Privasi"><p className="text-slate-500 dark:text-slate-400">Kami hanya mengumpulkan data yang diperlukan untuk memproses pesanan (nama, email, WhatsApp, dan detail kebutuhan). Data tidak dijual kepada pihak ketiga. Teks final akan disesuaikan sebelum peluncuran.</p></Wrap>
export const Terms = () => <Wrap t="Syarat & Ketentuan"><p className="text-slate-500 dark:text-slate-400">Pesanan dikerjakan setelah pembayaran terverifikasi. Revisi mengikuti paket. Teks final akan disesuaikan sebelum peluncuran.</p></Wrap>
export const NotFound = () => <div className="py-32 text-center"><p className="text-6xl font-extrabold text-brand">404</p><p className="mt-2">Halaman tidak ditemukan.</p><Link to="/" className="btn-primary mt-6">Ke Beranda</Link></div>
export const ComingSoon = ({ title, tahap }: { title: string; tahap: string }) => <div className="py-32 text-center"><h1 className="text-3xl font-extrabold">{title}</h1><p className="mt-2 text-slate-500">Fitur ini dibangun pada {tahap}.</p><Link to="/" className="btn-primary mt-6">Ke Beranda</Link></div>
