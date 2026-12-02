// Dipanggil oleh Supabase Database Webhooks (tabel notifications INSERT & payments UPDATE).
// Mengirim pesan lewat WhatsApp Business Platform (Cloud API resmi Meta) memakai TEMPLATE yang sudah disetujui.
// Tanpa secret WA_* terisi, fungsi ini tidak mengirim apa pun (status "disabled").
import { createClient } from 'npm:@supabase/supabase-js@2'
import { normalizePhone, cleanParam } from '../_shared/wa.ts'

const enc = new TextEncoder()
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })
const sha = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))
async function safeEqual(a: string, b: string) { const [x, y] = await Promise.all([sha(a), sha(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0 }

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method tidak diizinkan' }, 405)
  const hook = Deno.env.get('WA_HOOK_SECRET')
  if (!hook || hook.length < 24) return json({ error: 'Belum dikonfigurasi' }, 503)
  if (!(await safeEqual(req.headers.get('x-webhook-secret') ?? '', hook))) return json({ error: 'Unauthorized' }, 401)

  const phoneId = Deno.env.get('WA_PHONE_NUMBER_ID'), token = Deno.env.get('WA_ACCESS_TOKEN')
  if (!phoneId || !token) return json({ status: 'disabled' })
  const tpl = Deno.env.get('WA_TEMPLATE_NAME') ?? 'status_pesanan', lang = Deno.env.get('WA_TEMPLATE_LANG') ?? 'id'
  const ver = Deno.env.get('WA_API_VERSION') ?? 'v21.0'
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const audit = (action: string, meta: Record<string, unknown>) => admin.from('audit_logs').insert({ action, entity: 'whatsapp', meta })

  try {
    const ev = await req.json()
    let to: string | null = null, name = '', code = '', msg = ''

    if (ev.table === 'notifications' && ev.type === 'INSERT') {
      const n = ev.record
      const [{ data: prof }, { data: ord }] = await Promise.all([
        admin.from('profiles').select('full_name, phone').eq('id', n.user_id).maybeSingle(),
        n.order_id ? admin.from('orders').select('order_code, customer_phone, customer_name').eq('id', n.order_id).maybeSingle() : Promise.resolve({ data: null })])
      to = normalizePhone((ord as any)?.customer_phone || (prof as any)?.phone || '')
      name = (ord as any)?.customer_name || (prof as any)?.full_name || 'Pelanggan'
      code = (ord as any)?.order_code ?? '-'; msg = `${n.title}. ${n.body}`
    } else if (ev.table === 'payments' && ev.type === 'UPDATE' && ev.record?.status === 'paid' && ev.old_record?.status !== 'paid') {
      const adminNo = normalizePhone(Deno.env.get('ADMIN_WA_NUMBER') ?? '')
      if (!adminNo) return json({ status: 'no_admin_number' })
      const { data: ord } = await admin.from('orders').select('order_code, customer_name').eq('id', ev.record.order_id).maybeSingle()
      to = adminNo; name = 'Admin'; code = (ord as any)?.order_code ?? '-'
      msg = `Pembayaran Rp${Number(ev.record.amount).toLocaleString('id-ID')} dari ${(ord as any)?.customer_name ?? 'pelanggan'} diterima. Siap dikerjakan.`
    } else return json({ status: 'ignored' })

    if (!to) { await audit('whatsapp_skipped', { reason: 'nomor tidak valid', table: ev.table }); return json({ status: 'invalid_phone' }) }
    const res = await fetch(`https://graph.facebook.com/${ver}/${phoneId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: tpl, language: { code: lang },
        components: [{ type: 'body', parameters: [cleanParam(name, 60), cleanParam(code, 30), cleanParam(msg, 300)].map(text => ({ type: 'text', text })) }] } })
    })
    const out = await res.json().catch(() => ({}))
    await audit(res.ok ? 'whatsapp_sent' : 'whatsapp_failed', { to_tail: to.slice(-4), order: code, http: res.status, error: res.ok ? undefined : out?.error?.message })
    return json({ status: res.ok ? 'sent' : 'failed' })
  } catch (e) {
    console.error(e)
    return json({ error: 'Terjadi kesalahan server' }, 500)
  }
})
