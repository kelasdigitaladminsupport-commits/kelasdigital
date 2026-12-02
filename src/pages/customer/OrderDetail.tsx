import { ChangeEvent, useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, Download, Upload } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { rupiah } from '../../lib/format'
import { STEPS, stepIndex, dateID, PAY_LABEL } from '../../lib/status'

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'application/zip', 'application/msword', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']
const MAX = 10 * 1024 * 1024

export default function OrderDetail() {
  const { code } = useParams(); const { user } = useAuth(); const toast = useToast()
  const [o, setO] = useState<any>(null); const [files, setFiles] = useState<any[]>([]); const [review, setReview] = useState<any>(null)
  const [missing, setMissing] = useState(false); const [up, setUp] = useState(false)
  const [rate, setRate] = useState(5); const [comment, setComment] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const { data } = await supabase.from('orders').select('*, order_items(*), order_requirements(*), payments(*)').eq('order_code', code).eq('user_id', user.id).maybeSingle()
    if (!data) return setMissing(true)
    setO(data)
    const [f, r] = await Promise.all([
      supabase.from('order_files').select('*').eq('order_id', data.id).order('created_at', { ascending: false }),
      supabase.from('reviews').select('*').eq('order_id', data.id).maybeSingle()
    ])
    setFiles((f.data as any[]) ?? []); setReview(r.data)
  }, [code, user])
  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setInterval(load, 15000); return () => clearInterval(t) }, [load])

  if (missing) return <div className="card p-10 text-center">Pesanan tidak ditemukan.</div>
  if (!o) return <div className="skeleton h-96" />
  const idx = stepIndex(o.work_status); const pay = o.payments?.[0]; const item = o.order_items?.[0]
  const deliverables = files.filter(f => f.kind === 'deliverable'); const mine = files.filter(f => f.kind === 'requirement')

  const download = async (f: any) => {
    const { data, error } = await supabase!.storage.from('order-files').createSignedUrl(f.storage_path, 60, { download: f.file_name })
    if (error || !data) return toast('Gagal membuat tautan unduhan', 'err')
    window.open(data.signedUrl, '_blank')
  }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file || !supabase || !user) return
    if (!ALLOWED.includes(file.type)) return toast('Tipe file tidak didukung (PDF, gambar, DOC/DOCX, PPTX, ZIP, TXT)', 'err')
    if (file.size > MAX) return toast('Ukuran file maksimal 10 MB', 'err')
    setUp(true)
    const safe = file.name.replace(/[^\w.\-]+/g, '_').slice(-80)
    const path = `${o.id}/${Date.now()}-${safe}`
    const { error } = await supabase.storage.from('order-files').upload(path, file, { contentType: file.type })
    if (error) { setUp(false); return toast('Gagal mengunggah: ' + error.message, 'err') }
    const { error: e2 } = await supabase.from('order_files').insert({ order_id: o.id, uploader_id: user.id, kind: 'requirement', storage_path: path, file_name: file.name, mime_type: file.type, size_bytes: file.size })
    setUp(false)
    if (e2) return toast('File terunggah tetapi gagal dicatat: ' + e2.message, 'err')
    toast('File diunggah'); load()
  }
  const sendReview = async () => {
    if (!supabase || !user) return
    const { error } = await supabase.from('reviews').insert({ user_id: user.id, product_id: item?.product_id ?? null, order_id: o.id, rating: rate, comment: comment.trim().slice(0, 1000) })
    if (error) return toast('Gagal mengirim ulasan', 'err')
    toast('Terima kasih atas ulasan Anda'); load()
  }

  return (
    <div className="space-y-5">
      <Link to="/akun/pesanan" className="text-sm text-brand">← Semua pesanan</Link>
      <div className="card p-5">
        <p className="font-mono font-bold">{o.order_code}</p><p>{item?.product_name} — {item?.package_name}</p>
        <p className="text-xs text-slate-500">Dipesan {dateID(o.created_at)}{o.estimated_done_at && ` · Estimasi selesai ${dateID(o.estimated_done_at)}`}</p>
        {o.work_status === 'cancelled' ? <p className="mt-4 text-sm font-semibold text-red-500">Pesanan dibatalkan.</p> : (
          <ol className="mt-5 grid gap-3 sm:grid-cols-6">
            {STEPS.map((s, i) => {
              const done = i <= idx && !(i === 4 && idx > 4 && false); const cur = i === idx
              return <li key={s.k} className="text-center">
                <div className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${done ? 'bg-brand text-navy-950' : 'bg-slate-200 dark:bg-white/10'} ${cur ? 'ring-4 ring-brand/30' : ''}`}>{done ? <Check className="h-4 w-4" /> : i + 1}</div>
                <p className={`mt-1 text-[11px] leading-tight ${cur ? 'font-bold text-brand' : 'text-slate-500'}`}>{s.l}</p></li>
            })}
          </ol>)}
        {o.payment_status === 'pending' && pay && <Link to={`/pembayaran/${o.order_code}`} className="btn-primary mt-5">Lanjut bayar</Link>}
        {o.admin_note && <div className="mt-5 rounded-xl bg-brand/10 p-3 text-sm"><b>Catatan dari admin:</b> {o.admin_note}</div>}
      </div>

      <div className="card space-y-1 p-5 text-sm">
        <h2 className="mb-1 font-bold">Rincian</h2>
        <Row l="Harga paket" v={rupiah(Number(o.subtotal))} />{o.extra_fee > 0 && <Row l="Prioritas ekspres" v={rupiah(Number(o.extra_fee))} />}
        {o.discount > 0 && <Row l="Diskon" v={'-' + rupiah(Number(o.discount))} />}{o.unique_code > 0 && <Row l="Kode unik" v={rupiah(Number(o.unique_code))} />}
        <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-white/10"><span>Total</span><span>{rupiah(Number(o.total))}</span></div>
        <Row l="Status pembayaran" v={PAY_LABEL[o.payment_status]} />{pay?.paid_at && <Row l="Dibayar" v={dateID(pay.paid_at)} />}
        {o.order_requirements?.[0]?.details && <><h2 className="mt-3 font-bold">Kebutuhan Anda</h2><p className="whitespace-pre-wrap text-slate-500 dark:text-slate-400">{o.order_requirements[0].details}</p></>}
      </div>

      <div className="card p-5">
        <h2 className="font-bold">Hasil Pekerjaan</h2>
        {deliverables.length ? <ul className="mt-2 space-y-2">{deliverables.map(f => <li key={f.id} className="flex items-center justify-between text-sm"><span>{f.file_name}</span><button className="btn-primary !py-1.5" onClick={() => download(f)}><Download className="h-4 w-4" />Unduh</button></li>)}</ul>
          : <p className="mt-1 text-sm text-slate-500">Belum tersedia. Anda akan diberi notifikasi saat hasil siap.</p>}
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between"><h2 className="font-bold">File Pendukung</h2>
          <label className="btn-ghost cursor-pointer !py-1.5"><Upload className="h-4 w-4" />{up ? 'Mengunggah...' : 'Unggah'}<input type="file" className="hidden" onChange={upload} disabled={up} /></label></div>
        <ul className="mt-2 space-y-2">{mine.map(f => <li key={f.id} className="flex items-center justify-between text-sm"><span>{f.file_name}</span><button className="text-brand" onClick={() => download(f)}>Unduh</button></li>)}</ul>
        {!mine.length && <p className="mt-1 text-sm text-slate-500">Maksimal 10 MB: PDF, gambar, DOC/DOCX, PPTX, ZIP, atau TXT.</p>}
      </div>

      {o.work_status === 'completed' && (
        <div className="card p-5">
          <h2 className="font-bold">Ulasan</h2>
          {review ? <p className="mt-1 text-sm text-slate-500">Terima kasih! Ulasan Anda ({review.rating}/5) {review.is_published ? 'sudah tayang.' : 'menunggu persetujuan admin.'}</p> : (
            <div className="mt-2 space-y-3">
              <select className="input w-32" value={rate} onChange={e => setRate(Number(e.target.value))}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} bintang</option>)}</select>
              <textarea className="input" placeholder="Ceritakan pengalaman Anda" value={comment} onChange={e => setComment(e.target.value)} />
              <p className="text-xs text-slate-500">Jika disetujui admin, ulasan ditampilkan di beranda bersama foto profil dan nama Anda (nama depan + inisial). <Link to="/akun/profil" className="text-brand">Atur foto profil</Link></p>
              <button className="btn-primary" onClick={sendReview}>Kirim ulasan</button>
            </div>)}
        </div>
      )}
    </div>
  )
}
const Row = ({ l, v }: { l: string; v: string }) => <div className="flex justify-between"><span className="text-slate-500">{l}</span><span>{v}</span></div>
