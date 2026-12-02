// POST /functions/v1/payment-webhook — menerima notifikasi "dana masuk" dari HP merchant (Android forwarder).
// Deploy dengan --no-verify-jwt; keamanan memakai header x-webhook-secret.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { parseAmounts } from '../_shared/amount.ts'

const GRACE_MS = 120_000 // toleransi keterlambatan notifikasi setelah batas bayar
const enc = new TextEncoder()
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })
const sha256 = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const hex = (u: Uint8Array) => [...u].map(b => b.toString(16).padStart(2, '0')).join('')
async function safeEqual(a: string, b: string) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)])
  let d = 0
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]
  return d === 0
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method tidak diizinkan' }, 405)
  const secret = Deno.env.get('WEBHOOK_SECRET')
  if (!secret || secret.length < 24) return json({ error: 'Webhook belum dikonfigurasi' }, 503)
  if (!(await safeEqual(req.headers.get('x-webhook-secret') ?? '', secret))) return json({ error: 'Unauthorized' }, 401)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const b = await req.json().catch(() => ({}))
  const text = String(b.text ?? '').slice(0, 1000)
  const app = String(b.app ?? '').slice(0, 100)
  const ts = String(b.timestamp ?? '')
  const ref = b.ref ? String(b.ref).slice(0, 200) : hex(await sha256(`${app}|${text}|${ts || Math.floor(Date.now() / 60000)}`))

  const log = (event: string, extra: Record<string, unknown> = {}, accepted = false, paymentId?: string, orderId?: string, amount?: number) =>
    admin.from('payment_logs').insert({ payment_id: paymentId ?? null, order_id: orderId ?? null, source: 'notification', event, amount: amount ?? null, accepted, raw: { text, app, ref, ...extra } })

  try {
    // Filter kata kunci (opsional) agar notifikasi uang KELUAR atau promosi tidak dianggap pembayaran.
    const kw = (Deno.env.get('NOTIF_KEYWORDS') ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    if (kw.length && !kw.some(k => text.toLowerCase().includes(k))) { await log('ignored_keyword'); return json({ status: 'ignored' }) }

    const explicit = Number(b.amount)
    const candidates = Number.isInteger(explicit) && explicit > 0 ? [explicit] : parseAmounts(text)
    if (!candidates.length) { await log('no_amount'); return json({ status: 'ignored' }) }

    const { data: dup } = await admin.from('payments').select('id').eq('notification_ref', ref).maybeSingle()
    if (dup) return json({ status: 'duplicate' })

    const { data: rows } = await admin.from('payments').select('id, order_id, amount, expires_at').eq('status', 'pending').in('amount', candidates)
    if (!rows || rows.length === 0) { await log('unmatched', { candidates }); return json({ status: 'unmatched' }) }
    if (rows.length > 1) { await log('ambiguous', { candidates }); return json({ status: 'ambiguous' }) }

    const pay = rows[0]
    if (Date.parse(pay.expires_at) + GRACE_MS < Date.now()) {
      await log('late_payment', {}, false, pay.id, pay.order_id, Number(pay.amount))
      return json({ status: 'late' })
    }
    const { data: result, error } = await admin.rpc('_confirm_payment', { p_payment_id: pay.id, p_source: 'notification', p_actor: null, p_ref: ref })
    if (error) {
      if (error.code === '23505') return json({ status: 'duplicate' })
      throw error
    }
    return json({ status: result })
  } catch (e) {
    console.error(e)
    return json({ error: 'Terjadi kesalahan server' }, 500)
  }
})
