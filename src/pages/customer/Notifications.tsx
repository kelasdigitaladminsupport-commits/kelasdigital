import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useNotif } from '../../context/NotifContext'
import { dateID } from '../../lib/status'

export default function Notifications() {
  const { user } = useAuth(); const { refresh } = useNotif()
  const [rows, setRows] = useState<any[] | null>(null)
  const fresh = useRef<Set<string>>(new Set())   // yang belum dibaca saat halaman dibuka → tetap disorot selama kunjungan ini

  const markRead = useCallback(async (ids: string[]) => {
    if (!supabase || !user || !ids.length) return
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).in('id', ids)
    await refresh()                                 // angka di lonceng langsung berkurang
  }, [user, refresh])

  useEffect(() => {
    if (!supabase || !user) return
    let timer: ReturnType<typeof setTimeout>
    supabase.from('notifications').select('*, orders(order_code)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => {
        const list = (data as any[]) ?? []
        fresh.current = new Set(list.filter(n => !n.is_read).map(n => n.id))
        setRows(list)
        // Dianggap sudah dibaca setelah halaman terbuka sebentar (dan tab sedang dilihat).
        timer = setTimeout(() => { if (document.visibilityState === 'visible') markRead([...fresh.current]) }, 1500)
      })
    return () => clearTimeout(timer)
  }, [user, markRead])

  if (!rows) return <div className="skeleton h-40" />
  return (
    <div className="space-y-3">
      {!rows.length && <div className="card p-10 text-center text-slate-500">Belum ada notifikasi.</div>}
      {rows.map(n => (
        <div key={n.id} className={`card p-4 ${fresh.current.has(n.id) ? '!border-brand/60' : ''}`}>
          <div className="flex justify-between gap-3">
            <b>{n.title}{fresh.current.has(n.id) && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-navy-950">BARU</span>}</b>
            <span className="shrink-0 text-xs text-slate-500">{dateID(n.created_at)}</span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{n.body}</p>
          {n.orders?.order_code && <Link to={`/akun/pesanan/${n.orders.order_code}`} onClick={() => markRead([n.id])} className="text-sm text-brand">Lihat pesanan</Link>}
        </div>
      ))}
    </div>
  )
}
