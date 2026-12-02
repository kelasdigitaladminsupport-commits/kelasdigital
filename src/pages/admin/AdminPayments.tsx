import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../context/ToastContext'
import { rupiah } from '../../lib/format'
import { dateID, PAY_LABEL } from '../../lib/status'

export default function AdminPayments() {
  const toast = useToast(); const [tab, setTab] = useState<'trx' | 'log'>('trx')
  const [pays, setPays] = useState<any[] | null>(null); const [logs, setLogs] = useState<any[] | null>(null)
  const load = useCallback(async () => {
    if (!supabase) return
    const [p, l] = await Promise.all([
      supabase.from('payments').select('*, orders(order_code, customer_name)').order('created_at', { ascending: false }).limit(300),
      supabase.from('payment_logs').select('*, orders(order_code)').order('created_at', { ascending: false }).limit(300)])
    setPays((p.data as any[]) ?? []); setLogs((l.data as any[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])
  const confirm = async (p: any) => {
    if (!window.confirm(`Konfirmasi dana ${rupiah(Number(p.amount))} untuk ${p.orders?.order_code} sudah MASUK di mutasi Anda?`)) return
    const { error } = await supabase!.rpc('admin_confirm_payment', { p_payment_id: p.id })
    error ? toast(error.message, 'err') : (toast('Dikonfirmasi'), load())
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Pembayaran</h1>
      <div className="flex gap-2">{(['trx', 'log'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${tab === t ? 'border-brand bg-brand text-navy-950' : 'border-slate-300 dark:border-white/15'}`}>{t === 'trx' ? 'Transaksi' : 'Log notifikasi'}</button>)}</div>
      {!pays || !logs ? <div className="skeleton h-60" /> : tab === 'trx' ? (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Pesanan</th><th>Nominal</th><th>Metode</th><th>Status</th><th>Dikonfirmasi</th><th>Waktu</th><th></th></tr></thead>
          <tbody>{pays.map(p => (
            <tr key={p.id} className="border-t border-slate-200 dark:border-white/10">
              <td className="p-3 font-mono"><Link className="text-brand" to={`/admin/pesanan/${p.orders?.order_code}`}>{p.orders?.order_code}</Link></td>
              <td>{rupiah(Number(p.amount))}</td><td>QRIS mandiri</td><td>{PAY_LABEL[p.status]}</td>
              <td>{p.confirmed_by === 'admin' ? 'Admin' : p.confirmed_by === 'notification' ? 'Notifikasi' : '-'}</td>
              <td className="text-xs text-slate-500">{dateID(p.paid_at ?? p.created_at)}</td>
              <td>{(p.status === 'pending' || p.status === 'expired') && <button className="btn-ghost !px-3 !py-1" onClick={() => confirm(p)}>Konfirmasi</button>}</td></tr>))}</tbody></table>
          {!pays.length && <p className="p-6 text-center text-slate-500">Belum ada transaksi.</p>}</div>
      ) : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Waktu</th><th>Sumber</th><th>Kejadian</th><th>Nominal</th><th>Pesanan</th><th>Teks</th></tr></thead>
          <tbody>{logs.map(l => (
            <tr key={l.id} className="border-t border-slate-200 align-top dark:border-white/10">
              <td className="p-3 text-xs text-slate-500">{dateID(l.created_at)}</td><td>{l.source}</td>
              <td className={l.accepted ? 'text-green-500' : 'text-amber-500'}>{l.event}</td><td>{l.amount ? rupiah(Number(l.amount)) : '-'}</td>
              <td className="font-mono text-xs">{l.orders?.order_code ?? '-'}</td><td className="max-w-xs truncate text-xs text-slate-500" title={l.raw?.text}>{l.raw?.text ?? ''}</td></tr>))}</tbody></table>
          {!logs.length && <p className="p-6 text-center text-slate-500">Belum ada log.</p>}</div>)}
      <p className="text-xs text-slate-500">Konfirmasi manual hanya setelah Anda memeriksa mutasi rekening/e-wallet. Refund dilakukan manual di luar sistem, lalu ditandai di detail pesanan.</p>
    </div>
  )
}
