import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../context/ToastContext'
import { dateID } from '../../lib/status'

const blank = { id: '', code: '', discount_type: 'percent', discount_value: '', max_discount: '', min_order: '0', valid_from: '', valid_until: '', usage_limit: '', is_active: true }
const toLocal = (s: string | null) => (s ? new Date(s).toISOString().slice(0, 16) : '')
export default function AdminVouchers() {
  const toast = useToast(); const [rows, setRows] = useState<any[] | null>(null); const [d, setD] = useState<typeof blank | null>(null)
  const load = useCallback(async () => { const { data } = await supabase!.from('vouchers').select('*').order('code'); setRows((data as any[]) ?? []) }, [])
  useEffect(() => { load() }, [load])
  const save = async () => {
    if (!d) return
    const code = d.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return toast('Kode 3-30 karakter: huruf, angka, _ atau -', 'err')
    const val = Number(d.discount_value)
    if (!Number.isInteger(val) || val <= 0) return toast('Nilai diskon harus angka bulat > 0', 'err')
    if (d.discount_type === 'percent' && val > 100) return toast('Diskon persen maksimal 100', 'err')
    const row = { code, discount_type: d.discount_type, discount_value: val, max_discount: d.max_discount ? Number(d.max_discount) : null, min_order: Number(d.min_order || 0),
      valid_from: d.valid_from ? new Date(d.valid_from).toISOString() : null, valid_until: d.valid_until ? new Date(d.valid_until).toISOString() : null,
      usage_limit: d.usage_limit ? Number(d.usage_limit) : null, is_active: d.is_active }
    const { error } = d.id ? await supabase!.from('vouchers').update(row).eq('id', d.id) : await supabase!.from('vouchers').insert(row)
    error ? toast(error.message.includes('duplicate') ? 'Kode sudah dipakai' : error.message, 'err') : (toast('Voucher disimpan'), setD(null), load())
  }
  const toggle = async (v: any) => { await supabase!.from('vouchers').update({ is_active: !v.is_active }).eq('id', v.id); load() }
  const del = async (v: any) => { if (window.confirm(`Hapus voucher ${v.code}?`)) { const { error } = await supabase!.from('vouchers').delete().eq('id', v.id); error ? toast(error.message, 'err') : load() } }
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d!, [k]: e.target.value })
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Voucher</h1><button className="btn-primary" onClick={() => setD(blank)}>+ Buat voucher</button></div>
      {!rows ? <div className="skeleton h-40" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Kode</th><th>Diskon</th><th>Pemakaian</th><th>Berlaku sampai</th><th>Aktif</th><th></th></tr></thead>
          <tbody>{rows.map(v => (
            <tr key={v.id} className="border-t border-slate-200 dark:border-white/10">
              <td className="p-3 font-mono font-bold">{v.code}</td><td>{v.discount_type === 'percent' ? `${v.discount_value}%` : `Rp${Number(v.discount_value).toLocaleString('id-ID')}`}</td>
              <td>{v.used_count}{v.usage_limit ? ` / ${v.usage_limit}` : ''}</td><td className="text-xs">{v.valid_until ? dateID(v.valid_until) : 'Tanpa batas'}</td>
              <td><input type="checkbox" checked={v.is_active} onChange={() => toggle(v)} /></td>
              <td className="space-x-2"><button className="text-brand" onClick={() => setD({ id: v.id, code: v.code, discount_type: v.discount_type, discount_value: String(v.discount_value), max_discount: v.max_discount ? String(v.max_discount) : '', min_order: String(v.min_order), valid_from: toLocal(v.valid_from), valid_until: toLocal(v.valid_until), usage_limit: v.usage_limit ? String(v.usage_limit) : '', is_active: v.is_active })}>Edit</button><button className="text-red-500" onClick={() => del(v)}>Hapus</button></td></tr>))}</tbody></table></div>)}
      {d && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" onClick={() => setD(null)}>
          <div className="card w-full max-w-md space-y-3 p-6" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold">{d.id ? 'Edit voucher' : 'Voucher baru'}</h2>
            <input className="input" placeholder="KODE" value={d.code} onChange={f('code')} />
            <div className="grid grid-cols-2 gap-2"><select className="input" value={d.discount_type} onChange={f('discount_type')}><option value="percent">Persen (%)</option><option value="fixed">Nominal (Rp)</option></select>
              <input className="input" placeholder="Nilai diskon" inputMode="numeric" value={d.discount_value} onChange={f('discount_value')} /></div>
            <div className="grid grid-cols-2 gap-2"><input className="input" placeholder="Maks. diskon (Rp)" inputMode="numeric" value={d.max_discount} onChange={f('max_discount')} /><input className="input" placeholder="Min. order (Rp)" inputMode="numeric" value={d.min_order} onChange={f('min_order')} /></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="text-xs">Mulai</label><input type="datetime-local" className="input" value={d.valid_from} onChange={f('valid_from')} /></div><div><label className="text-xs">Berakhir</label><input type="datetime-local" className="input" value={d.valid_until} onChange={f('valid_until')} /></div></div>
            <input className="input" placeholder="Batas pemakaian (kosong = tanpa batas)" inputMode="numeric" value={d.usage_limit} onChange={f('usage_limit')} />
            <label className="text-sm"><input type="checkbox" checked={d.is_active} onChange={e => setD({ ...d, is_active: e.target.checked })} /> Aktif</label>
            <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setD(null)}>Batal</button><button className="btn-primary" onClick={save}>Simpan</button></div>
          </div>
        </div>)}
    </div>
  )
}
