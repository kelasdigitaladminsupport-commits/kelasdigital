export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID')
let wa = ((import.meta.env.VITE_WHATSAPP_NUMBER as string) || '628000000000').replace(/\D/g, '')
// Nomor dari pengaturan admin menggantikan nilai .env
export const setWhatsapp = (n: string) => { const d = (n || '').replace(/\D/g, ''); if (d) wa = d.startsWith('0') ? '62' + d.slice(1) : d }
export const waLink = (text = 'Halo Kelas Digital, saya ingin konsultasi.') => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
