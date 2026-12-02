// POST /functions/v1/create-order  — harga SELALU dihitung di sini, bukan di frontend.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { buildDynamicQris } from '../_shared/qris.ts'

const EXPRESS_RATE = 0.3
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const uuidOk = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method tidak diizinkan' }, 405)
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const qris = Deno.env.get('QRIS_STATIC_PAYLOAD')
    if (!qris) return json({ error: 'QRIS belum dikonfigurasi di server' }, 503)

    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Silakan login terlebih dahulu' }, 401)

    const b = await req.json().catch(() => ({}))
    const name = String(b.name ?? '').trim(), email = String(b.email ?? '').trim(), phone = String(b.phone ?? '').trim()
    const details = String(b.details ?? '').trim()
    const priority = b.priority === 'express' ? 'express' : 'normal'
    const voucherCode = String(b.voucher_code ?? '').trim().toUpperCase()
    if (!uuidOk(b.package_id)) return json({ error: 'Paket tidak valid' }, 400)
    if (name.length < 3 || name.length > 100) return json({ error: 'Nama tidak valid' }, 400)
    if (!emailOk(email)) return json({ error: 'Email tidak valid' }, 400)
    if (!/^(\+?62|0)8\d{7,12}$/.test(phone)) return json({ error: 'Nomor WhatsApp tidak valid' }, 400)
    if (details.length < 10 || details.length > 4000) return json({ error: 'Detail kebutuhan 10–4000 karakter' }, 400)

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // Pembatasan: maksimal 5 pesanan menunggu pembayaran per jam per pengguna.
    const { count } = await admin.from('orders').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('payment_status', 'pending').gte('created_at', new Date(Date.now() - 3600e3).toISOString())
    if ((count ?? 0) >= 5) return json({ error: 'Terlalu banyak pesanan menunggu pembayaran. Selesaikan dulu atau tunggu kedaluwarsa.' }, 429)

    // Cegah order ganda: paket sama, masih pending, dibuat < 10 menit lalu → pakai yang lama.
    const { data: recent } = await admin.from('orders').select('order_code, order_items!inner(package_id)')
      .eq('user_id', user.id).eq('payment_status', 'pending').eq('order_items.package_id', b.package_id)
      .gte('created_at', new Date(Date.now() - 600e3).toISOString()).limit(1)
    if (recent && recent.length) return json({ order_code: (recent[0] as any).order_code, reused: true })

    const { data: pkgRaw } = await admin.from('product_packages')
      .select('id, name, price, eta_days, is_active, products!inner(id, name, is_active)').eq('id', b.package_id).maybeSingle()
    const pkg = pkgRaw as any
    if (!pkg || !pkg.is_active || !pkg.products.is_active) return json({ error: 'Layanan tidak tersedia' }, 404)

    const { data: st } = await admin.from('website_settings').select('value').eq('key', 'payment').maybeSingle()
    const expiryMin = Number((st?.value as any)?.expiry_minutes) || 30
    const ucMax = Number((st?.value as any)?.unique_code_max) || 999

    const price = Number(pkg.price)
    const extra = priority === 'express' ? Math.round(price * EXPRESS_RATE) : 0
    let discount = 0
    let voucher: any = null
    if (voucherCode) {
      const { data: v } = await admin.from('vouchers').select('*').eq('code', voucherCode).maybeSingle()
      const now = Date.now()
      if (!v || !v.is_active || (v.valid_from && Date.parse(v.valid_from) > now) || (v.valid_until && Date.parse(v.valid_until) < now)
        || (v.usage_limit !== null && v.used_count >= v.usage_limit)) return json({ error: 'Kode voucher tidak valid atau sudah habis' }, 400)
      if (price + extra < Number(v.min_order)) return json({ error: 'Pesanan belum memenuhi minimum untuk voucher ini' }, 400)
      discount = v.discount_type === 'percent' ? Math.floor(((price + extra) * Number(v.discount_value)) / 100) : Number(v.discount_value)
      if (v.max_discount) discount = Math.min(discount, Number(v.max_discount))
      discount = Math.min(discount, price + extra)
      voucher = v
    }
    const base = price + extra - discount
    if (base <= 0) return json({ error: 'Total pesanan tidak valid' }, 400)

    const expiresAt = new Date(Date.now() + expiryMin * 60000).toISOString()
    const eta = Math.max(1, Number(pkg.eta_days) - (priority === 'express' ? 1 : 0))
    let order: any = null, payment: any = null, total = 0

    for (let attempt = 0; attempt < 3 && !payment; attempt++) {
      const { data: code, error: ce } = await admin.rpc('allocate_unique_code', { p_base: base, p_max: ucMax })
      if (ce) throw ce
      total = base + Number(code)
      const { data: o, error: oe } = await admin.from('orders').insert({
        user_id: user.id, customer_name: name, customer_email: email, customer_phone: phone,
        subtotal: price, discount, extra_fee: extra, unique_code: code, total, priority, voucher_id: voucher?.id ?? null,
        payment_status: 'pending', work_status: 'awaiting_payment', expires_at: expiresAt,
        estimated_done_at: new Date(Date.now() + eta * 86400000).toISOString()
      }).select('id, order_code').single()
      if (oe) throw oe
      const { data: p, error: pe } = await admin.from('payments').insert({
        order_id: o.id, amount: total, unique_code: code, qris_payload: buildDynamicQris(qris, total), status: 'pending', expires_at: expiresAt
      }).select('id').single()
      if (pe) { await admin.from('orders').delete().eq('id', o.id); if (pe.code === '23505') continue; throw pe }
      order = o; payment = p
    }
    if (!payment) return json({ error: 'Sistem sibuk, silakan coba lagi' }, 503)

    const fail = async (msg: string, status = 500) => { await admin.from('orders').delete().eq('id', order.id); return json({ error: msg }, status) }
    const { error: ie } = await admin.from('order_items').insert({
      order_id: order.id, product_id: pkg.products.id, package_id: pkg.id, product_name: pkg.products.name, package_name: pkg.name, price, qty: 1 })
    if (ie) { console.error(ie); return await fail('Gagal menyimpan pesanan') }
    const { error: re } = await admin.from('order_requirements').insert({ order_id: order.id, details })
    if (re) { console.error(re); return await fail('Gagal menyimpan kebutuhan') }
    if (voucher) {
      const { data: ok } = await admin.rpc('consume_voucher', { p_voucher: voucher.id })
      if (!ok) return await fail('Kuota voucher baru saja habis', 400)
      await admin.from('voucher_usage').insert({ voucher_id: voucher.id, order_id: order.id, user_id: user.id })
    }
    await admin.from('payment_logs').insert({ payment_id: payment.id, order_id: order.id, source: 'system', event: 'created', amount: total, accepted: true })
    return json({ order_id: order.id, order_code: order.order_code, payment_id: payment.id, total })
  } catch (e) {
    console.error(e)
    return json({ error: 'Terjadi kesalahan server' }, 500)
  }
})
