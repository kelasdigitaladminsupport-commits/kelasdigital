import { ChangeEvent, useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { rupiah } from '../../lib/format'
import { dateID, PAY_LABEL, WORK_LABEL } from '../../lib/status'

export default function AdminOrderDetail() {
  const { code } = useParams(); const { user } = useAuth(); const toast = useToast()
  const [o, setO] = useState<any>(null); const [files, setFiles] = useState<any[]>([]); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('orders').select('*, order_items(*), order_requirements(*), payments(*)').eq('order_code', code).maybeSingle()
    if (!data) return setO(false as any)
    setO(data); setNote(data.admin_note ?? '')
    const f = await supabase.from('order_files').select('*').eq('order_id', data.id).order('created_at', { ascending: false })
    setFiles((f.data as any[]) ?? [])
  }, [code])
  useEffect(() => { load() }, [load])
  const rpc = async (fn: string, args: Record<string, unknown>, ok: string, ask?: string) => {
    if (ask && !window.confirm(ask)) return
    setBusy(true); const { error } = await supabase!.rpc(fn, args); setBusy(false)
    if (error) return toast(error.message, 'err'); toast(ok); load()
  }
  const saveNote = async () => { const { error } = await supabase!.from('orders').update({ admin_note: note.trim() || null }).eq('id', o.id); error ? toast(error.message, 'err') : toast('Catatan disimpan') }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file || !user) return
    if (file.size > 10 * 1024 * 1024) return toast('Maksimal 10 MB', 'err')
    setBusy(true)
    const path = `${o.id}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, '_').slice(-80)}`
    const up = await supabase!.storage.from('order-files').upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(false); return toast('Gagal unggah: ' + up.error.message, 'err') }
    const { error } = await supabase!.from('order_files').insert({ order_id: o.id, uploader_id: user.id, kind: 'deliverable', storage_path: path, file_name: file.name, mime_type: file.type, size_bytes: file.size })
    setBusy(false); error ? toast(error.message, 'err') : (toast('Hasil diunggah'), load())
  }
  const dl = async (f: any) => { const { data } = await supabase!.storage.from('order-files').createSignedUrl(f.storage_path, 60, { download: f.file_name }); data ? window.open(data.signedUrl, '_blank') : toast('Gagal membuat tautan', 'err') }

  if (o === false as any) return <p>Pesanan tidak ditemukan.</p>
  if (!o) return <div className="skeleton h-96" />
  const pay = o.payments?.[0]; const item = o.order_items?.[0]; const paid = o.payment_status === 'paid'
  return (
    <div className="space-y-4">
      <Link to="/admin/pesanan" className="text-sm text-brand">← Semua pesanan</Link>
      <div className="card p-5">
        <p className="font-mono text-lg font-bold">{o.order_code}</p>
        <p>{item?.product_name} — {item?.package_name} · <b>{rupiah(Number(o.total))}</b></p>
        <p className="text-sm text-slate-500">{o.customer_name} · {o.customer_email} · <a className="text-brand" href={`https://wa.me/${o.customer_phone.replace(/^0/, '62').replace(/\D/g, '')}`} target="_blank" rel="noreferrer">{o.customer_phone}</a></p>
        <p className="text-sm">Pembayaran: <b>{PAY_LABEL[o.payment_status]}</b>{pay?.confirmed_by && ` (dikonfirmasi ${pay.confirmed_by === 'admin' ? 'admin' : 'notifikasi'})`} · Pengerjaan: <b>{WORK_LABEL[o.work_status]}</b></p>
        <p className="text-xs text-slate-500">Dibuat {dateID(o.created_at)}{o.priority === 'express' && ' · EKSPRES'}</p>
      </div>
      <div className="card p-5"><h2 className="font-bold">Kebutuhan pelanggan</h2><p className="mt-1 whitespace-pre-wrap text-sm text-slate-500 dark:text-slate-400">{o.order_requirements?.[0]?.details}</p></div>

      <div className="card space-y-3 p-5">
        <h2 className="font-bold">Aksi</h2>
        {o.payment_status === 'pending' && pay && <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={busy} onClick={() => rpc('admin_confirm_payment', { p_payment_id: pay.id }, 'Pembayaran dikonfirmasi', `Konfirmasi bahwa dana ${rupiah(Number(pay.amount))} sudah MASUK di rekening/mutasi Anda?`)}>Konfirmasi pembayaran</button>
          <button className="btn-ghost" disabled={busy} onClick={() => rpc('admin_cancel_order', { p_order: o.id }, 'Pesanan dibatalkan', 'Batalkan pesanan ini?')}>Batalkan</button></div>}
        {paid && <div className="flex flex-wrap items-center gap-2">
          <select className="input w-52" value={o.work_status} disabled={busy} onChange={e => rpc('admin_set_work_status', { p_order: o.id, p_status: e.target.value }, 'Status diperbarui')}>
            <option value="paid" disabled>Dibayar (menunggu dikerjakan)</option><option value="in_progress">Sedang diproses</option><option value="revision">Revisi</option><option value="completed">Selesai</option></select>
          <button className="btn-ghost" disabled={busy} onClick={() => rpc('admin_mark_refunded', { p_order: o.id }, 'Ditandai refund', 'Tandai REFUND? Ini hanya mencatat; Anda harus mengembalikan uang secara manual.')}>Tandai refund</button></div>}
        {pay?.status === 'expired' && <p className="text-xs text-slate-500">Pembayaran kedaluwarsa. Jika pelanggan sudah terlanjur membayar, cek Pembayaran → Log dan konfirmasi manual di sana.</p>}
      </div>

      <div className="card space-y-2 p-5"><h2 className="font-bold">Catatan untuk pelanggan</h2>
        <textarea className="input" value={note} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)} maxLength={1000} /><button className="btn-ghost" onClick={saveNote}>Simpan catatan</button></div>

      <div className="card p-5"><div className="flex items-center justify-between"><h2 className="font-bold">File</h2>
        {paid && <label className="btn-primary cursor-pointer !py-1.5">Unggah hasil<input type="file" className="hidden" onChange={upload} disabled={busy} /></label>}</div>
        <ul className="mt-2 space-y-2 text-sm">{files.map(f => <li key={f.id} className="flex justify-between"><span>{f.kind === 'deliverable' ? 'Hasil' : 'Pelanggan'}: {f.file_name}</span><button className="text-brand" onClick={() => dl(f)}>Unduh</button></li>)}
          {!files.length && <li className="text-slate-500">Belum ada file.</li>}</ul></div>
    </div>
  )
}
