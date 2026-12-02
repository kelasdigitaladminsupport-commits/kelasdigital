import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { rupiah } from '../../lib/format'

const dayKey = (d: Date) => d.toLocaleDateString('en-CA') // YYYY-MM-DD zona waktu lokal
export default function Overview() {
  const [s, setS] = useState<any>(null)
  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      const [o, p, c] = await Promise.all([
        supabase!.from('orders').select('payment_status, work_status').limit(5000),
        supabase!.from('payments').select('amount, paid_at').eq('status', 'paid').order('paid_at', { ascending: false }).limit(5000),
        supabase!.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer')
      ])
      const orders = (o.data as any[]) ?? [], pays = (p.data as any[]) ?? []
      const today = dayKey(new Date())
      const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return dayKey(d) })
      const byDay: Record<string, number> = Object.fromEntries(days.map(d => [d, 0]))
      let total = 0, todaySum = 0
      for (const x of pays) { const a = Number(x.amount); total += a; const k = dayKey(new Date(x.paid_at)); if (k === today) todaySum += a; if (k in byDay) byDay[k] += a }
      setS({
        total, todaySum, orders: orders.length, customers: c.count ?? 0, days, byDay,
        pending: orders.filter(x => x.payment_status === 'pending').length,
        working: orders.filter(x => ['paid', 'in_progress', 'revision'].includes(x.work_status) && x.payment_status === 'paid').length,
        done: orders.filter(x => x.work_status === 'completed').length
      })
    })()
  }, [])
  if (!s) return <div className="grid gap-4 sm:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-24" />)}</div>
  const cards = [['Total pendapatan', rupiah(s.total)], ['Pendapatan hari ini', rupiah(s.todaySum)], ['Total pesanan', s.orders], ['Menunggu pembayaran', s.pending], ['Sedang dikerjakan', s.working], ['Pesanan selesai', s.done], ['Pelanggan terdaftar', s.customers]]
  const max = Math.max(1, ...Object.values<number>(s.byDay))
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Ringkasan</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([l, v]) => <div key={l as string} className="card p-4"><p className="text-xs text-slate-500">{l}</p><p className="mt-1 text-xl font-extrabold text-brand">{v}</p></div>)}</div>
      <div className="card p-5">
        <h2 className="font-bold">Pendapatan 14 hari terakhir</h2>
        <div className="mt-4 flex h-44 items-end gap-1.5">
          {s.days.map((d: string) => (
            <div key={d} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d}: ${rupiah(s.byDay[d])}`}>
              <div className="w-full rounded-t bg-gradient-to-t from-brand to-accent" style={{ height: `${(s.byDay[d] / max) * 100}%`, minHeight: s.byDay[d] ? 4 : 1 }} />
              <span className="text-[9px] text-slate-500">{d.slice(8)}</span>
            </div>))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Pendapatan = nominal pembayaran yang diterima (termasuk kode unik). Angka dihitung dari maksimal 5.000 transaksi terbaru.</p>
      </div>
    </div>
  )
}
