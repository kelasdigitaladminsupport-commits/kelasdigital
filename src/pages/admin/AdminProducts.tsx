import { ChangeEvent, useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../context/ToastContext'
import { rupiah, slugify } from '../../lib/format'

type Pk = { id?: string; name: string; description: string; price: string; eta_days: string; revisions: string; is_active: boolean }
type Draft = { id?: string; name: string; slug: string; category_id: string; description: string; icon: string; terms: string; thumbnail_url: string; is_popular: boolean; is_active: boolean; packages: Pk[]; removed: string[] }
const emptyPk = (): Pk => ({ name: '', description: '', price: '', eta_days: '3', revisions: '1', is_active: true })
const blank = (cat = ''): Draft => ({ name: '', slug: '', category_id: cat, description: '', icon: 'FileText', terms: '', thumbnail_url: '', is_popular: false, is_active: true, packages: [emptyPk()], removed: [] })

export default function AdminProducts() {
  const toast = useToast()
  const [prods, setProds] = useState<any[] | null>(null); const [cats, setCats] = useState<any[]>([]); const [d, setD] = useState<Draft | null>(null); const [busy, setBusy] = useState(false); const [newCat, setNewCat] = useState('')
  const load = useCallback(async () => {
    if (!supabase) return
    const [p, c] = await Promise.all([supabase.from('products').select('*, categories(name), product_packages(*)').order('created_at', { ascending: false }), supabase.from('categories').select('*').order('sort_order')])
    setProds((p.data as any[]) ?? []); setCats((c.data as any[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  const edit = (p: any) => setD({ id: p.id, name: p.name, slug: p.slug, category_id: p.category_id, description: p.description, icon: p.icon ?? '', terms: p.terms ?? '', thumbnail_url: p.thumbnail_url ?? '', is_popular: p.is_popular, is_active: p.is_active, removed: [],
    packages: [...p.product_packages].sort((a: any, b: any) => a.sort_order - b.sort_order).map((k: any) => ({ id: k.id, name: k.name, description: k.description ?? '', price: String(k.price), eta_days: String(k.eta_days), revisions: String(k.revisions), is_active: k.is_active })) })
  const toggle = async (id: string, field: 'is_active' | 'is_popular', v: boolean) => { const { error } = await supabase!.from('products').update({ [field]: v }).eq('id', id); error ? toast(error.message, 'err') : load() }
  const remove = async (p: any) => { if (!window.confirm(`Hapus layanan "${p.name}"? Riwayat pesanan lama tetap tersimpan.`)) return; const { error } = await supabase!.from('products').delete().eq('id', p.id); error ? toast(error.message, 'err') : (toast('Layanan dihapus'), load()) }
  const addCat = async () => {
    const name = newCat.trim(); if (name.length < 3) return toast('Nama kategori minimal 3 karakter', 'err')
    const { error } = await supabase!.from('categories').insert({ name, slug: slugify(name), sort_order: cats.length + 1 }); error ? toast(error.message, 'err') : (setNewCat(''), load())
  }
  const upThumb = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f || !d) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return toast('Gunakan PNG, JPG, atau WEBP', 'err')
    if (f.size > 2 * 1024 * 1024) return toast('Maksimal 2 MB', 'err')
    const path = `products/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, '_').slice(-60)}`
    const { error } = await supabase!.storage.from('public-assets').upload(path, f, { contentType: f.type })
    if (error) return toast(error.message, 'err')
    setD({ ...d, thumbnail_url: supabase!.storage.from('public-assets').getPublicUrl(path).data.publicUrl })
  }
  const save = async () => {
    if (!d) return
    if (d.name.trim().length < 3) return toast('Nama layanan minimal 3 karakter', 'err')
    if (!/^[a-z0-9-]+$/.test(d.slug)) return toast('Slug hanya huruf kecil, angka, dan strip', 'err')
    if (!d.category_id) return toast('Pilih kategori', 'err')
    if (!d.packages.length) return toast('Minimal satu paket', 'err')
    for (const k of d.packages) {
      if (k.name.trim().length < 2) return toast('Nama paket wajib diisi', 'err')
      if (!/^\d+$/.test(k.price)) return toast('Harga paket harus angka bulat (rupiah)', 'err')
      if (!/^\d+$/.test(k.eta_days) || !/^\d+$/.test(k.revisions)) return toast('Estimasi hari dan revisi harus angka', 'err')
    }
    setBusy(true)
    const row = { name: d.name.trim(), slug: d.slug, category_id: d.category_id, description: d.description, icon: d.icon || 'FileText', terms: d.terms, thumbnail_url: d.thumbnail_url || null, is_popular: d.is_popular, is_active: d.is_active }
    let pid = d.id
    if (pid) { const { error } = await supabase!.from('products').update(row).eq('id', pid); if (error) { setBusy(false); return toast(error.message, 'err') } }
    else { const { data, error } = await supabase!.from('products').insert(row).select('id').single(); if (error) { setBusy(false); return toast(error.message, 'err') }; pid = data.id }
    if (d.removed.length) await supabase!.from('product_packages').delete().in('id', d.removed)
    for (let i = 0; i < d.packages.length; i++) {
      const k = d.packages[i]
      const pr = { product_id: pid, name: k.name.trim(), description: k.description, price: Number(k.price), eta_days: Number(k.eta_days), revisions: Number(k.revisions), is_active: k.is_active, sort_order: i + 1 }
      const { error } = k.id ? await supabase!.from('product_packages').update(pr).eq('id', k.id) : await supabase!.from('product_packages').insert(pr)
      if (error) { setBusy(false); return toast('Paket: ' + error.message, 'err') }
    }
    setBusy(false); toast('Layanan disimpan'); setD(null); load()
  }
  const setPk = (i: number, patch: Partial<Pk>) => d && setD({ ...d, packages: d.packages.map((k, j) => (j === i ? { ...k, ...patch } : k)) })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Produk</h1><button className="btn-primary" onClick={() => setD(blank(cats[0]?.id))}>+ Tambah layanan</button></div>
      <div className="card p-4"><h2 className="text-sm font-bold">Kategori</h2>
        <div className="mt-2 flex flex-wrap gap-2">{cats.map(c => <span key={c.id} className="rounded-full border border-slate-300 px-3 py-1 text-xs dark:border-white/15">{c.name}</span>)}</div>
        <div className="mt-3 flex gap-2"><input className="input" placeholder="Kategori baru" value={newCat} onChange={e => setNewCat(e.target.value)} /><button className="btn-ghost" onClick={addCat}>Tambah</button></div></div>
      {!prods ? <div className="skeleton h-60" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Layanan</th><th>Kategori</th><th>Harga mulai</th><th>Aktif</th><th>Populer</th><th></th></tr></thead>
          <tbody>{prods.map(p => (
            <tr key={p.id} className="border-t border-slate-200 dark:border-white/10">
              <td className="p-3 font-semibold">{p.name}</td><td>{p.categories?.name}</td>
              <td>{p.product_packages.length ? rupiah(Math.min(...p.product_packages.map((k: any) => Number(k.price)))) : '-'}</td>
              <td><input type="checkbox" checked={p.is_active} onChange={e => toggle(p.id, 'is_active', e.target.checked)} /></td>
              <td><input type="checkbox" checked={p.is_popular} onChange={e => toggle(p.id, 'is_popular', e.target.checked)} /></td>
              <td className="space-x-2 whitespace-nowrap"><button className="text-brand" onClick={() => edit(p)}>Edit</button><button className="text-red-500" onClick={() => remove(p)}>Hapus</button></td></tr>))}</tbody></table></div>)}

      {d && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 p-4" onClick={() => !busy && setD(null)}>
          <div className="card mx-auto max-w-2xl space-y-3 p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold">{d.id ? 'Edit layanan' : 'Tambah layanan'}</h2>
            <input className="input" placeholder="Nama layanan" value={d.name} onChange={e => setD({ ...d, name: e.target.value, slug: d.id ? d.slug : slugify(e.target.value) })} />
            <div className="grid gap-3 sm:grid-cols-2"><input className="input" placeholder="slug-url" value={d.slug} onChange={e => setD({ ...d, slug: e.target.value })} />
              <select className="input" value={d.category_id} onChange={e => setD({ ...d, category_id: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <textarea className="input" placeholder="Deskripsi lengkap" value={d.description} onChange={e => setD({ ...d, description: e.target.value })} />
            <textarea className="input" placeholder="Syarat & ketentuan layanan" value={d.terms} onChange={e => setD({ ...d, terms: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2"><input className="input" placeholder="Nama ikon Lucide (mis. FileText)" value={d.icon} onChange={e => setD({ ...d, icon: e.target.value })} />
              <label className="btn-ghost cursor-pointer">{d.thumbnail_url ? 'Ganti gambar' : 'Unggah gambar'}<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upThumb} /></label></div>
            {d.thumbnail_url && <img src={d.thumbnail_url} alt="" className="h-24 rounded-xl object-cover" />}
            <div className="flex gap-4 text-sm"><label><input type="checkbox" checked={d.is_active} onChange={e => setD({ ...d, is_active: e.target.checked })} /> Aktif</label><label><input type="checkbox" checked={d.is_popular} onChange={e => setD({ ...d, is_popular: e.target.checked })} /> Populer</label></div>
            <h3 className="pt-2 font-bold">Paket</h3>
            {d.packages.map((k, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-slate-200 p-3 dark:border-white/10 sm:grid-cols-4">
                <input className="input" placeholder="Nama paket" value={k.name} onChange={e => setPk(i, { name: e.target.value })} />
                <input className="input" placeholder="Harga (Rp)" inputMode="numeric" value={k.price} onChange={e => setPk(i, { price: e.target.value })} />
                <input className="input" placeholder="Estimasi (hari)" inputMode="numeric" value={k.eta_days} onChange={e => setPk(i, { eta_days: e.target.value })} />
                <input className="input" placeholder="Revisi" inputMode="numeric" value={k.revisions} onChange={e => setPk(i, { revisions: e.target.value })} />
                <input className="input sm:col-span-2" placeholder="Deskripsi paket" value={k.description} onChange={e => setPk(i, { description: e.target.value })} />
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={k.is_active} onChange={e => setPk(i, { is_active: e.target.checked })} />Aktif</label>
                <button className="text-sm text-red-500" onClick={() => setD({ ...d, packages: d.packages.filter((_, j) => j !== i), removed: k.id ? [...d.removed, k.id] : d.removed })}>Hapus paket</button>
              </div>))}
            <button className="btn-ghost" onClick={() => setD({ ...d, packages: [...d.packages, emptyPk()] })}>+ Tambah paket</button>
            <div className="flex justify-end gap-2 pt-2"><button className="btn-ghost" disabled={busy} onClick={() => setD(null)}>Batal</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Menyimpan...' : 'Simpan'}</button></div>
          </div>
        </div>)}
    </div>
  )
}
