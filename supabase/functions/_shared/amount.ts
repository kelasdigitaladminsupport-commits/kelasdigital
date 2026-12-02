// Ambil kandidat nominal rupiah dari teks notifikasi: "Rp 75.237", "Rp75.237,00", "IDR 75,237".
export function parseAmounts(text: string): number[] {
  const out = new Set<number>()
  for (const m of text.matchAll(/(?:rp|idr)\.?\s*([0-9][0-9.,]*)/gi)) {
    let raw = m[1].replace(/[.,]+$/, '')
    raw = raw.replace(/[.,]00$/, '') // buang desimal ",00" / ".00"
    const n = Number(raw.replace(/[.,]/g, ''))
    if (Number.isInteger(n) && n > 0 && n < 1e10) out.add(n)
  }
  return [...out]
}
