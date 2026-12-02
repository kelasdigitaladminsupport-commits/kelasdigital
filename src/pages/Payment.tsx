import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { Copy, RefreshCw, CheckCircle2, Download, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { rupiah } from '../lib/format'
import { useToast } from '../context/ToastContext'

const LABEL: Record<string, string> = { pending: 'MENUNGGU PEMBAYARAN', paid: 'PEMBAYARAN BERHASIL', expired: 'KADALUWARSA', cancelled: 'DIBATALKAN', refunded: 'PENGEMBALIAN DANA' }
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }

export default function Payment() {
  const { code } = useParams(); const toast = useToast()
  const [o, setO] = useState<any>(null); const [qr, setQr] = useState(''); const [now, setNow] = useState(Date.now()); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    if (!supabase) return setErr('Supabase belum dikonfigurasi')
    setBusy(true)
    const { data, error } = await supabase.from('orders').select('*, payments(*), order_items(*)').eq('order_code', code).maybeSingle()
    setBusy(false)
    if (error || !data) setErr('Pesanan tidak ditemukan'); else setO(data)
  }, [code])
  const pay = o?.payments?.[0]
  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  useEffect(() => { if (pay?.status !== 'pending') return; const t = setInterval(load, 8000); return () => clearInterval(t) }, [pay?.status, load])
  useEffect(() => { if (pay?.qris_payload && pay.status === 'pending') QRCode.toDataURL(pay.qris_payload, { width: 300, margin: 2, errorCorrectionLevel: 'M' }).then(setQr) }, [pay?.qris_payload, pay?.status])

  if (err) return <div className="py-32 text-center"><p>{err}</p><Link to="/layanan" className="btn-primary mt-4">Ke layanan</Link></div>
  if (!o || !pay) return <div className="mx-auto max-w-md px-4 py-10"><div className="skeleton h-96" /></div>
  const left = Date.parse(pay.expires_at) - now
  const status: string = pay.status === 'pending' && left <= 0 ? 'expired' : pay.status
  const item = o.order_items?.[0]
  // QR resolusi lebih besar + margin lebar agar mudah dibaca saat diunggah dari galeri aplikasi bank.
  const downloadQr = async () => {
    const url = await QRCode.toDataURL(pay.qris_payload, { width: 800, margin: 4, errorCorrectionLevel: 'M' })
    const a = document.createElement('a'); a.href = url; a.download = `QRIS-${o.order_code}.png`; a.click()
  }
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="card space-y-4 p-6 text-center">
        <p className={`text-xs font-bold ${status === 'paid' ? 'text-green-500' : status === 'pending' ? 'text-brand' : 'text-red-500'}`}>{LABEL[status]}</p>
        <div><p className="text-sm text-slate-500">Order ID</p>
          <button className="inline-flex items-center gap-2 font-mono font-bold" onClick={() => { navigator.clipboard?.writeText(o.order_code); toast('Nomor pesanan disalin') }}>{o.order_code}<Copy className="h-4 w-4" /></button></div>
        <p className="text-sm">{item?.product_name} — {item?.package_name}</p>
        <div><p className="text-sm text-slate-500">Total pembayaran</p><p className="text-3xl font-extrabold text-brand">{rupiah(Number(pay.amount))}</p>
          {pay.unique_code > 0 && <p className="text-xs text-slate-500">Sudah termasuk kode unik {pay.unique_code}. Bayar sesuai nominal persis.</p>}</div>
        {status === 'pending' && (<>
          {qr && <img src={qr} alt="QRIS" className="mx-auto rounded-xl bg-white p-2" width={300} height={300} />}
          <p className="text-sm">Bayar sebelum <b className="font-mono text-brand">{mmss(left)}</b></p>
          <button className="btn-ghost w-full" onClick={downloadQr}><Download className="h-4 w-4" />Unduh QR</button>
          <div className="flex gap-2 rounded-xl bg-amber-500/10 p-3 text-left text-xs text-amber-600 dark:text-amber-400"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><p><b>Bayar satu kali saja.</b> QR ini tidak otomatis menolak pembayaran kedua. Pembayaran ganda atau melewati batas waktu tidak dikembalikan otomatis dan harus diproses manual oleh admin.</p></div>
        </>)}
        {status === 'paid' && <div className="py-6"><CheckCircle2 className="mx-auto h-14 w-14 text-green-500" /><p className="mt-2 font-semibold">Pesanan Anda sedang diproses.</p></div>}
        {status === 'expired' && <p className="text-sm">Waktu pembayaran habis. Silakan buat pesanan baru.</p>}
        {status === 'pending' && (
          <ol className="space-y-1 text-left text-sm text-slate-500 dark:text-slate-400">
            <li>1. Buka aplikasi mobile banking atau e-wallet yang mendukung QRIS.</li><li>2. Pindai QR di atas; nominal terisi otomatis.</li>
            <li>3. Periksa nominal lalu konfirmasi pembayaran.</li><li>4. Status berubah otomatis setelah pembayaran terverifikasi sistem.</li>
            <li className="pt-1">Membayar dari HP yang sama? Tekan "Unduh QR", lalu di aplikasi bank pilih pindai dari galeri / unggah QR.</li></ol>)}
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={load} disabled={busy}><RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />Cek status</button>
          <Link to="/akun/pesanan" className="btn-ghost flex-1">Detail pesanan</Link>
        </div>
        <p className="text-xs text-slate-500">Status berhasil hanya ditetapkan sistem setelah pembayaran terverifikasi, bukan karena Anda menekan tombol.</p>
      </div>
    </div>
  )
}
