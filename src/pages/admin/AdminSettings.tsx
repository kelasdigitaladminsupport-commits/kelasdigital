import { ChangeEvent, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../context/ToastContext'
import { useSettings } from '../../context/SettingsContext'

export default function AdminSettings() {
  const toast = useToast(); const st = useSettings()
  const [site, setSite] = useState(st.site); const [hero, setHero] = useState(st.hero); const [faq, setFaq] = useState<{ q: string; a: string }[]>([])
  const [pay, setPay] = useState({ expiry_minutes: 30, unique_code_max: 999 }); const [busy, setBusy] = useState(false)
  useEffect(() => { setSite(st.site); setHero(st.hero); setFaq(st.faq ?? []) }, [st.site, st.hero, st.faq])
  useEffect(() => { supabase!.from('website_settings').select('value').eq('key', 'payment').maybeSingle().then(({ data }) => data?.value && setPay({ ...pay, ...(data.value as any) })) }, [])

  const put = async (key: string, value: unknown) => { const { error } = await supabase!.from('website_settings').upsert({ key, value, updated_at: new Date().toISOString() }); if (error) throw error }
  const saveAll = async () => {
    if (site.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email)) return toast('Email tidak valid', 'err')
    const m = Number(pay.expiry_minutes), u = Number(pay.unique_code_max)
    if (!(m >= 5 && m <= 180)) return toast('Batas bayar 5-180 menit', 'err')
    if (!(u >= 9 && u <= 999)) return toast('Kode unik maksimal 9-999', 'err')
    setBusy(true)
    try {
      await put('site', site); await put('hero', hero); await put('payment', { method: 'qris_self', expiry_minutes: m, unique_code_max: u })
      await put('faq', { items: faq.filter(x => x.q.trim() && x.a.trim()) }); await st.refresh(); toast('Pengaturan disimpan')
    } catch (e: any) { toast(e.message ?? 'Gagal menyimpan', 'err') }
    setBusy(false)
  }
  const logo = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(f.type) || f.size > 1024 * 1024) return toast('Logo: PNG/JPG/WEBP/SVG, maks 1 MB', 'err')
    const path = `brand/logo-${Date.now()}.${f.name.split('.').pop()}`
    const { error } = await supabase!.storage.from('public-assets').upload(path, f, { contentType: f.type })
    if (error) return toast(error.message, 'err')
    setSite({ ...site, logo_url: supabase!.storage.from('public-assets').getPublicUrl(path).data.publicUrl })
  }
  const s = (k: keyof typeof site) => (e: ChangeEvent<HTMLInputElement>) => setSite({ ...site, [k]: e.target.value })
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Pengaturan Website</h1>
      <div className="card space-y-3 p-5"><h2 className="font-bold">Identitas & kontak</h2>
        <input className="input" placeholder="Nama website" value={site.name} onChange={s('name')} />
        <input className="input" placeholder="Nomor WhatsApp (08xx atau 62xx)" value={site.whatsapp} onChange={s('whatsapp')} />
        <input className="input" placeholder="Email" value={site.email} onChange={s('email')} />
        <input className="input" placeholder="Instagram (URL)" value={site.instagram} onChange={s('instagram')} />
        <input className="input" placeholder="Teks footer" value={site.footer} onChange={s('footer')} />
        <div className="flex items-center gap-3"><label className="btn-ghost cursor-pointer">Unggah logo<input type="file" accept="image/*" className="hidden" onChange={logo} /></label>{site.logo_url && <img src={site.logo_url} alt="logo" className="h-10" />}</div></div>
      <div className="card space-y-3 p-5"><h2 className="font-bold">Hero beranda</h2>
        <input className="input" placeholder="Headline" value={hero.headline} onChange={e => setHero({ ...hero, headline: e.target.value })} />
        <textarea className="input" placeholder="Deskripsi singkat" value={hero.subtitle} onChange={e => setHero({ ...hero, subtitle: e.target.value })} /></div>
      <div className="card space-y-3 p-5"><h2 className="font-bold">Pembayaran</h2>
        <div className="grid gap-3 sm:grid-cols-2"><div><label className="text-xs">Batas waktu bayar (menit)</label><input className="input" inputMode="numeric" value={pay.expiry_minutes} onChange={e => setPay({ ...pay, expiry_minutes: e.target.value as any })} /></div>
          <div><label className="text-xs">Kode unik maksimal</label><input className="input" inputMode="numeric" value={pay.unique_code_max} onChange={e => setPay({ ...pay, unique_code_max: e.target.value as any })} /></div></div>
        <p className="text-xs text-slate-500">Metode: QRIS dinamis mandiri. Rahasia (QRIS_STATIC_PAYLOAD, WEBHOOK_SECRET) hanya di Supabase secrets, tidak bisa dilihat atau diubah dari sini.</p></div>
      <div className="card space-y-3 p-5"><h2 className="font-bold">FAQ</h2>
        {faq.map((x, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]"><input className="input" placeholder="Pertanyaan" value={x.q} onChange={e => setFaq(faq.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)))} /><input className="input" placeholder="Jawaban" value={x.a} onChange={e => setFaq(faq.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))} /><button className="text-red-500" onClick={() => setFaq(faq.filter((_, j) => j !== i))}>Hapus</button></div>)}
        <button className="btn-ghost" onClick={() => setFaq([...faq, { q: '', a: '' }])}>+ Tambah FAQ</button><p className="text-xs text-slate-500">Jika kosong, FAQ bawaan ditampilkan.</p></div>
      <button className="btn-primary" disabled={busy} onClick={saveAll}>{busy ? 'Menyimpan...' : 'Simpan semua'}</button>
    </div>
  )
}
