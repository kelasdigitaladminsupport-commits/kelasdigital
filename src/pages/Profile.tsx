import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { supabase } from '../lib/supabase'
import { AVATAR_BUCKET, AVATAR_MAX_INPUT, AVATAR_TYPES, squareAvatar } from '../lib/avatar'
import Avatar from '../components/Avatar'

export default function Profile() {
  const { profile, user, refreshProfile } = useAuth(); const toast = useToast()
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ blob: Blob; url: string } | null>(null); const [avBusy, setAvBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => { setName(profile?.full_name ?? ''); setPhone(profile?.phone ?? '') }, [profile])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 3) return toast('Nama minimal 3 karakter', 'err')
    if (!/^(\+?62|0)8\d{7,12}$/.test(phone)) return toast('Nomor WhatsApp tidak valid', 'err')
    if (!supabase || !user) return
    setBusy(true)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone }).eq('id', user.id)
    setBusy(false)
    if (error) return toast('Gagal menyimpan: ' + error.message, 'err')
    await refreshProfile(); toast('Profil disimpan')
  }

  const clearPending = () => setPending(p => { if (p) URL.revokeObjectURL(p.url); return null })

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!AVATAR_TYPES.includes(f.type)) return toast('Gunakan foto JPG, PNG, atau WebP', 'err')
    if (f.size > AVATAR_MAX_INPUT) return toast('Ukuran foto maksimal 8 MB', 'err')
    try {
      const blob = await squareAvatar(f)
      setPending(p => { if (p) URL.revokeObjectURL(p.url); return { blob, url: URL.createObjectURL(blob) } })
    } catch { toast('Foto tidak bisa dibaca. Coba foto lain.', 'err') }
  }

  const saveAvatar = async () => {
    if (!supabase || !user || !pending) return
    setAvBusy(true)
    const path = `${user.id}/avatar-${Date.now()}.jpg`
    const up = await supabase.storage.from(AVATAR_BUCKET).upload(path, pending.blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
    if (up.error) { setAvBusy(false); return toast('Gagal mengunggah foto: ' + up.error.message, 'err') }
    const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id)
    if (error) { await supabase.storage.from(AVATAR_BUCKET).remove([path]); setAvBusy(false); return toast('Gagal menyimpan foto: ' + error.message, 'err') }
    const old = profile?.avatar_path
    if (old && old !== path) await supabase.storage.from(AVATAR_BUCKET).remove([old])
    await refreshProfile(); clearPending(); setAvBusy(false); toast('Foto profil diperbarui')
  }

  const removeAvatar = async () => {
    if (!supabase || !user || !profile?.avatar_path) return
    if (!confirm('Hapus foto profil?')) return
    setAvBusy(true)
    const old = profile.avatar_path
    const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', user.id)
    if (error) { setAvBusy(false); return toast('Gagal menghapus foto: ' + error.message, 'err') }
    await supabase.storage.from(AVATAR_BUCKET).remove([old])
    await refreshProfile(); setAvBusy(false); toast('Foto profil dihapus')
  }

  const shownName = name || profile?.full_name || user?.email || ''
  return (
    <div className="max-w-lg space-y-4">
      <div className="card p-6">
        <h2 className="mb-4 font-bold">Foto profil</h2>
        <div className="flex items-center gap-5">
          {pending
            ? <img src={pending.url} alt="Pratinjau foto baru" width={96} height={96} className="h-24 w-24 shrink-0 rounded-full object-cover ring-2 ring-brand" />
            : <Avatar path={profile?.avatar_path} name={shownName} size={96} />}
          <div className="min-w-0 space-y-2">
            {pending ? (
              <>
                <p className="text-sm text-slate-500 dark:text-slate-400">Pratinjau foto baru. Bagian tengah foto yang dipakai.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary !py-2" onClick={saveAvatar} disabled={avBusy}>{avBusy ? 'Menyimpan...' : 'Simpan foto'}</button>
                  <button type="button" className="btn-ghost !py-2" onClick={clearPending} disabled={avBusy}>Batal</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-ghost !py-2" onClick={() => fileRef.current?.click()} disabled={avBusy}><Camera className="h-4 w-4" />{profile?.avatar_path ? 'Ganti foto' : 'Unggah foto'}</button>
                  {profile?.avatar_path && <button type="button" className="btn-ghost !py-2 text-red-500" onClick={removeAvatar} disabled={avBusy}><Trash2 className="h-4 w-4" />Hapus</button>}
                </div>
                <p className="text-xs text-slate-500">JPG, PNG, atau WebP, maksimal 8 MB. Foto dipotong persegi dan dikecilkan otomatis.</p>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
        </div>
        <p className="mt-4 text-xs text-slate-500">Foto ini tampil di navbar dan, jika ulasan Anda ditayangkan, di bagian testimoni beranda bersama nama depan + inisial Anda.</p>
      </div>

      <form onSubmit={save} className="card space-y-4 p-6">
        <div><label className="mb-1 block text-sm font-medium">Email</label><input className="input opacity-60" disabled value={user?.email ?? ''} /></div>
        <div><label className="mb-1 block text-sm font-medium">Nama lengkap</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div>
        <div><label className="mb-1 block text-sm font-medium">Nomor WhatsApp</label><input className="input" value={phone} onChange={e => setPhone(e.target.value)} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
      </form>
    </div>
  )
}
