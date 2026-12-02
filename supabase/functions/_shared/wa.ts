// Normalisasi nomor ke format internasional tanpa "+" (mis. 081234567890 → 6281234567890).
export function normalizePhone(p: string): string | null {
  let d = (p ?? '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('8')) d = '62' + d
  return /^628\d{7,12}$/.test(d) ? d : null
}
// Parameter template WhatsApp tidak boleh berisi baris baru/tab atau spasi beruntun >4.
export function cleanParam(s: string, max = 200): string {
  return String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max) || '-'
}
