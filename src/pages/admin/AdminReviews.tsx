import { useCallback, useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { AVATAR_BUCKET } from '../../lib/avatar'
import { useToast } from '../../context/ToastContext'
import { dateID } from '../../lib/status'
import Avatar from '../../components/Avatar'

export default function AdminReviews() {
  const toast = useToast()
  const [rows, setRows] = useState<any[] | null>(null)
  const [tab, setTab] = useState<'pending' | 'published'>('pending')

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('reviews').select('*, profiles(full_name, email, avatar_path), products(name)').order('created_at', { ascending: false }).limit(500)
    if (error) toast('Gagal memuat ulasan: ' + error.message, 'err')
    setRows((data as any[]) ?? [])
  }, [toast])
  useEffect(() => { load() }, [load])

  const setPub = async (id: string, v: boolean) => {
    const { error } = await supabase!.from('reviews').update({ is_published: v }).eq('id', id)
    if (error) return toast('Gagal: ' + error.message, 'err')
    toast(v ? 'Ulasan ditayangkan' : 'Ulasan disembunyikan'); load()
  }
  const del = async (id: string) => {
    if (!confirm('Hapus ulasan ini secara permanen?')) return
    const { error } = await supabase!.from('reviews').delete().eq('id', id)
    if (error) return toast('Gagal menghapus: ' + error.message, 'err')
    toast('Ulasan dihapus'); load()
  }
  const removeAvatar = async (r: any) => {
    const path = r.profiles?.avatar_path
    if (!path || !confirm('Hapus foto profil pengguna ini?')) return
    const { error } = await supabase!.from('profiles').update({ avatar_path: null }).eq('id', r.user_id)
    if (error) return toast('Gagal: ' + error.message, 'err')
    await supabase!.storage.from(AVATAR_BUCKET).remove([path])
    toast('Foto profil dihapus'); load()
  }

  const pending = (rows ?? []).filter(r => !r.is_published); const published = (rows ?? []).filter(r => r.is_published)
  const list = tab === 'pending' ? pending : published
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Ulasan</h1>
      <div className="flex gap-2">
        {([['pending', `Menunggu (${pending.length})`], ['published', `Tayang (${published.length})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-brand text-navy-950' : 'btn-ghost'}`}>{l}</button>))}
      </div>
      {!rows ? <div className="skeleton h-40" /> : !list.length ? <p className="card p-8 text-center text-slate-500">Tidak ada ulasan.</p> : (
        <div className="space-y-3">{list.map(r => (
          <div key={r.id} className="card p-5">
            <div className="flex items-start gap-3">
              <Avatar path={r.profiles?.avatar_path} name={r.profiles?.full_name || r.profiles?.email || ''} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{r.profiles?.full_name || '-'} <span className="text-xs font-normal text-slate-500">{r.profiles?.email}</span></p>
                <p className="text-xs text-slate-500">{r.products?.name ?? 'Layanan'} · {dateID(r.created_at)}</p>
                <div className="mt-1 flex gap-0.5" aria-label={`Rating ${r.rating} dari 5`}>{[1, 2, 3, 4, 5].map(i => <Star key={i} className={`h-4 w-4 ${i <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-white/20'}`} />)}</div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">{r.comment || <span className="text-slate-500">(tanpa komentar. Tidak tampil di testimoni)</span>}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.is_published ? <button className="btn-ghost !py-1.5" onClick={() => setPub(r.id, false)}>Sembunyikan</button> : <button className="btn-primary !py-1.5" onClick={() => setPub(r.id, true)}>Tayangkan</button>}
              {r.profiles?.avatar_path && <button className="btn-ghost !py-1.5" onClick={() => removeAvatar(r)}>Hapus foto profil</button>}
              <button className="btn-ghost !py-1.5 text-red-500" onClick={() => del(r.id)}>Hapus</button>
            </div>
          </div>))}
        </div>)}
    </div>
  )
}
