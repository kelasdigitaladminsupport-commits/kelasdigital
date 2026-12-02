import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { rupiah } from '../../lib/format'
import { badge, dateID, PAY_LABEL, WORK_LABEL } from '../../lib/status'

export default function Orders() {
  const { user } = useAuth()
  const [rows, setRows] = useState<any[] | null>(null)
  useEffect(() => {
    if (!supabase || !user) return
    supabase.from('orders').select('*, order_items(product_name, package_name)').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setRows((data as any[]) ?? []))
  }, [user])
  if (!rows) return <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="skeleton h-24" />)}</div>
  if (!rows.length) return <div className="card p-10 text-center"><p>Belum ada pesanan.</p><Link to="/layanan" className="btn-primary mt-4">Jelajahi layanan</Link></div>
  return (
    <div className="space-y-3">
      {rows.map(o => (
        <Link key={o.id} to={`/akun/pesanan/${o.order_code}`} className="card block p-4 transition hover:border-brand/50">
          <div className="flex items-center justify-between gap-3">
            <div><p className="font-mono text-sm font-bold">{o.order_code}</p><p className="text-sm">{o.order_items?.[0]?.product_name} — {o.order_items?.[0]?.package_name}</p><p className="text-xs text-slate-500">{dateID(o.created_at)}</p></div>
            <div className="text-right"><p className="font-bold text-brand">{rupiah(Number(o.total))}</p>
              <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${badge(o.payment_status, o.work_status)}`}>{o.payment_status === 'paid' ? WORK_LABEL[o.work_status] : PAY_LABEL[o.payment_status]}</span></div>
          </div>
        </Link>
      ))}
    </div>
  )
}
