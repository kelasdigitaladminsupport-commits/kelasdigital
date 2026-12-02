import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { rupiah } from '../../lib/format'
import { badge, dateID, PAY_LABEL, WORK_LABEL } from '../../lib/status'

export default function AdminOrders() {
  const [rows, setRows] = useState<any[] | null>(null); const [params] = useSearchParams(); const [q, setQ] = useState(params.get('q') ?? ''); const [f, setF] = useState('semua')
  useEffect(() => { supabase?.from('orders').select('*, order_items(product_name, package_name)').order('created_at', { ascending: false }).limit(500).then(({ data }) => setRows((data as any[]) ?? [])) }, [])
  const list = useMemo(() => (rows ?? []).filter(o => {
    const t = q.toLowerCase()
    const okQ = !t || o.order_code.toLowerCase().includes(t) || o.customer_name.toLowerCase().includes(t) || o.customer_email.toLowerCase().includes(t)
    const okF = f === 'semua' || (f === 'pending' ? o.payment_status === 'pending' : f === 'dikerjakan' ? o.payment_status === 'paid' && ['paid', 'in_progress', 'revision'].includes(o.work_status) : f === 'selesai' ? o.work_status === 'completed' : ['expired', 'cancelled', 'refunded'].includes(o.payment_status))
    return okQ && okF
  }), [rows, q, f])
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Pesanan</h1>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input className="input" placeholder="Cari kode, nama, atau email" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input sm:w-48" value={f} onChange={e => setF(e.target.value)}>
          <option value="semua">Semua</option><option value="pending">Menunggu bayar</option><option value="dikerjakan">Dikerjakan</option><option value="selesai">Selesai</option><option value="batal">Batal/kedaluwarsa/refund</option></select>
      </div>
      {!rows ? <div className="skeleton h-60" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Kode</th><th>Pelanggan</th><th>Layanan</th><th>Total</th><th>Status</th><th>Tanggal</th></tr></thead>
          <tbody>{list.map(o => (
            <tr key={o.id} className="border-t border-slate-200 dark:border-white/10">
              <td className="p-3 font-mono"><Link to={`/admin/pesanan/${o.order_code}`} className="text-brand">{o.order_code}</Link></td>
              <td>{o.customer_name}</td><td>{o.order_items?.[0]?.product_name}</td><td>{rupiah(Number(o.total))}</td>
              <td><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge(o.payment_status, o.work_status)}`}>{o.payment_status === 'paid' ? WORK_LABEL[o.work_status] : PAY_LABEL[o.payment_status]}</span></td>
              <td className="text-xs text-slate-500">{dateID(o.created_at)}</td></tr>))}</tbody></table>
          {!list.length && <p className="p-6 text-center text-slate-500">Tidak ada pesanan.</p>}</div>)}
    </div>
  )
}
