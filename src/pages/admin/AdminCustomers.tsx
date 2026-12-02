import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { rupiah } from '../../lib/format'
import { dateID } from '../../lib/status'

export default function AdminCustomers() {
  const [rows, setRows] = useState<any[] | null>(null); const [q, setQ] = useState('')
  useEffect(() => {
    ;(async () => {
      const [p, o] = await Promise.all([supabase!.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false }).limit(1000),
        supabase!.from('orders').select('user_id, total, payment_status').limit(5000)])
      const agg: Record<string, { n: number; sum: number }> = {}
      for (const x of (o.data as any[]) ?? []) { const a = (agg[x.user_id] ??= { n: 0, sum: 0 }); a.n++; if (x.payment_status === 'paid') a.sum += Number(x.total) }
      setRows(((p.data as any[]) ?? []).map(c => ({ ...c, ...(agg[c.id] ?? { n: 0, sum: 0 }) })))
    })()
  }, [])
  const list = useMemo(() => (rows ?? []).filter(c => !q || `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase())), [rows, q])
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Pelanggan</h1>
      <input className="input" placeholder="Cari nama, email, atau nomor" value={q} onChange={e => setQ(e.target.value)} />
      {!rows ? <div className="skeleton h-40" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Nama</th><th>Email</th><th>WhatsApp</th><th>Pesanan</th><th>Total belanja</th><th>Daftar</th></tr></thead>
          <tbody>{list.map(c => (
            <tr key={c.id} className="border-t border-slate-200 dark:border-white/10">
              <td className="p-3">{c.full_name || '-'}</td><td>{c.email}</td><td>{c.phone || '-'}</td>
              <td><Link className="text-brand" to={`/admin/pesanan?q=${encodeURIComponent(c.email ?? '')}`}>{c.n}</Link></td><td>{rupiah(c.sum)}</td><td className="text-xs text-slate-500">{dateID(c.created_at)}</td></tr>))}</tbody></table>
          {!list.length && <p className="p-6 text-center text-slate-500">Tidak ada pelanggan.</p>}</div>)}
    </div>
  )
}
