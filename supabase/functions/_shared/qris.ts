// Mengubah payload QRIS STATIS (EMV QR) milik merchant menjadi QRIS DINAMIS dengan nominal.
// Tag 01: "11" (statis) → "12" (dinamis); sisipkan Tag 54 (amount); hitung ulang CRC16 (Tag 63).
type TLV = { tag: string; value: string }

export function crc16(s: string): string {
  let crc = 0xffff
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function parse(p: string): TLV[] {
  const out: TLV[] = []
  let i = 0
  while (i < p.length) {
    const tag = p.slice(i, i + 2)
    const len = parseInt(p.slice(i + 2, i + 4), 10)
    if (!/^\d{2}$/.test(tag) || Number.isNaN(len)) throw new Error('Format QRIS tidak valid')
    const value = p.slice(i + 4, i + 4 + len)
    if (value.length !== len) throw new Error('Panjang data QRIS tidak sesuai')
    out.push({ tag, value })
    i += 4 + len
  }
  return out
}

export function buildDynamicQris(staticPayload: string, amount: number): string {
  const src = staticPayload.trim()
  if (!src.startsWith('000201')) throw new Error('Payload QRIS tidak valid')
  if (!Number.isInteger(amount) || amount <= 0 || String(amount).length > 13) throw new Error('Nominal tidak valid')
  const items = parse(src)
  const last = items[items.length - 1]
  if (last.tag !== '63' || crc16(src.slice(0, -4)) !== last.value.toUpperCase()) throw new Error('CRC payload QRIS asal tidak cocok; periksa string QRIS Anda')
  const out = items.filter(t => t.tag !== '63' && t.tag !== '54').map(t => (t.tag === '01' ? { tag: '01', value: '12' } : t))
  const idx = out.findIndex(t => t.tag > '54')
  out.splice(idx === -1 ? out.length : idx, 0, { tag: '54', value: String(amount) })
  const body = out.map(t => t.tag + String(t.value.length).padStart(2, '0') + t.value).join('') + '6304'
  return body + crc16(body)
}
