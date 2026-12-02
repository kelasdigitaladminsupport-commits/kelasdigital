import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { supabase } from '../lib/supabase'
import { rupiah } from '../lib/format'
import { NotFound } from './Static'

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

export default function Checkout() {
  const [params] = useSearchParams(); const nav = useNavigate(); const toast = useToast()
  const { services, loading, demo } = useCatalog(); const { profile, user } = useAuth()
  const s = services.find(x => x.slug === params.get('layanan'))
  const p = s?.packages.find(x => x.id === params.get('paket'))
  const [f, setF] = useState({ nama: '', email: '', wa: '', detail: '', kode: '', prioritas: 'normal' })
  const [err, setErr] = useState<Record<string, string>>({}); const [confirm, setConfirm] = useState(false); const [busy, setBusy] = useState(false)
  useEffect(() => { setF(x => ({ ...x, nama: x.nama || profile?.full_name || '', email: x.email || user?.email || '', wa: x.wa || profile?.phone || '' })) }, [profile, user])

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><div className="skeleton h-80" /></div>
  if (!s || !p) return <NotFound />
  const extra = f.prioritas === 'ekspres' ? Math.round(p.price * 0.3) : 0
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  const validate = () => {
    const e: Record<string, string> = {}
    if (f.nama.trim().length < 3) e.nama = 'Nama minimal 3 karakter'
    if (!emailOk(f.email)) e.email = 'Email tidak valid'
    if (!/^(\+?62|0)8\d{7,12}$/.test(f.wa)) e.wa = 'Nomor WhatsApp tidak valid'
    if (f.detail.trim().length < 10) e.detail = 'Jelaskan kebutuhan minimal 10 karakter'
    setErr(e); return Object.keys(e).length === 0
  }
  const submit = async () => {
    if (!supabase || demo) { toast('Data layanan belum termuat dari Supabase (mode demo). Buka Console browser untuk melihat penyebabnya.', 'err'); setConfirm(false); return }
    setBusy(true)
    const { data, error } = await supabase.functions.invoke('create-order', {
      body: { package_id: p.id, name: f.nama, email: f.email, phone: f.wa, details: f.detail, priority: f.prioritas === 'ekspres' ? 'express' : 'normal', voucher_code: f.kode }
    })
    setBusy(false); setConfirm(false)
    let msg = (data as any)?.error as string | undefined
    if (error && !msg) { try { msg = (await (error as any).context.json()).error } catch { msg = 'Gagal membuat pesanan' } }
    if (msg || !(data as any)?.order_code) return toast(msg || 'Gagal membuat pesanan', 'err')
    nav(`/pembayaran/${(data as any).order_code}`)
  }
  const field = (k: string, label: string, ph = '') => (
    <div><label className="mb-1 block text-sm font-medium">{label}</label><input className="input" placeholder={ph} value={(f as Record<string, string>)[k]} onChange={set(k)} />{err[k] && <p className="mt-1 text-xs text-red-500">{err[k]}</p>}</div>
  )
  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 md:grid-cols-5">
      <form className="card space-y-4 p-6 md:col-span-3" onSubmit={(e: FormEvent) => e.preventDefault()}>
        <h1 className="text-2xl font-extrabold">Checkout</h1>
        {field('nama', 'Nama lengkap')}{field('email', 'Email', 'nama@email.com')}{field('wa', 'Nomor WhatsApp', '08xxxxxxxxxx')}<p className="-mt-2 text-xs text-slate-500">Dengan memesan, Anda setuju menerima pembaruan status pesanan melalui WhatsApp ke nomor ini.</p>
        <div><label className="mb-1 block text-sm font-medium">Detail kebutuhan</label><textarea className="input min-h-28" value={f.detail} onChange={set('detail')} />{err.detail && <p className="mt-1 text-xs text-red-500">{err.detail}</p>}</div>
        <div><label className="mb-1 block text-sm font-medium">Prioritas</label>
          <select className="input" value={f.prioritas} onChange={set('prioritas')}><option value="normal">Normal</option><option value="ekspres">Ekspres (+30%)</option></select></div>
        <div><label className="mb-1 block text-sm font-medium">Kode voucher (opsional)</label><input className="input" value={f.kode} onChange={set('kode')} /><p className="mt-1 text-xs text-slate-500">Diskon dihitung dan divalidasi server saat checkout.</p></div>
      </form>
      <div className="card h-fit space-y-2 p-6 md:col-span-2">
        <h2 className="font-bold">Ringkasan</h2>
        <p className="text-sm">{s.name} — {p.name}</p>
        <Row l="Harga paket" v={rupiah(p.price)} />{extra > 0 && <Row l="Prioritas ekspres" v={rupiah(extra)} />}
        <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-white/10"><span>Perkiraan</span><span className="text-brand">{rupiah(p.price + extra)}</span></div>
        <p className="text-xs text-slate-500">Total akhir (setelah voucher dan kode unik) dihitung server dan tampil di halaman pembayaran.</p>
        <button className="btn-primary w-full" onClick={() => validate() && setConfirm(true)}>Checkout</button>
        <Link to={`/layanan/${s.slug}`} className="block text-center text-sm text-brand">Ubah paket</Link>
      </div>
      {confirm && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" onClick={() => !busy && setConfirm(false)}>
          <div className="card w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold">Buat pesanan?</h3>
            <p className="mt-2 text-sm">Anda akan diarahkan ke halaman pembayaran QRIS dengan batas waktu.</p>
            <div className="mt-4 flex gap-2"><button className="btn-ghost flex-1" disabled={busy} onClick={() => setConfirm(false)}>Kembali</button><button className="btn-primary flex-1" disabled={busy} onClick={submit}>{busy ? 'Memproses...' : 'Buat Pesanan'}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
const Row = ({ l, v }: { l: string; v: string }) => <div className="flex justify-between text-sm"><span className="text-slate-500">{l}</span><span>{v}</span></div>
