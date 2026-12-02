// DATA DEMO (Tahap 1). Pada Tahap 4 diganti dengan data dari Supabase (tabel products/product_packages).
export type Pkg = { id: string; name: string; price: number; days: number; desc: string }
export type Service = { id: string; slug: string; category: string; name: string; desc: string; icon: string; thumb?: string; packages: Pkg[] }
export const categories = [
  { id: 'akademik', name: 'Jasa Akademik', desc: 'Makalah, jurnal, proposal, PPT', icon: 'GraduationCap' },
  { id: 'kreatif', name: 'Jasa Kreatif', desc: 'Video, desain poster, logo', icon: 'Clapperboard' },
  { id: 'digital', name: 'Jasa Digital', desc: 'Script, copywriting, landing page', icon: 'Code2' },
  { id: 'lainnya', name: 'Jasa Lainnya', desc: 'Layanan khusus sesuai kebutuhan', icon: 'Sparkles' }
]
const pk = (id: string, base: number, d: number): Pkg[] => [
  { id: id + '-b', name: 'Basic', price: base, days: d + 2, desc: 'Cocok untuk kebutuhan sederhana' },
  { id: id + '-s', name: 'Standard', price: Math.round(base * 1.8), days: d, desc: 'Revisi 2x, hasil lebih detail' },
  { id: id + '-p', name: 'Premium', price: Math.round(base * 3), days: d + 1, desc: 'Revisi 5x, prioritas dukungan' }
]
export const services: Service[] = [
  { id: '1', slug: 'pembuatan-makalah', category: 'akademik', name: 'Pembuatan Makalah', desc: 'Makalah terstruktur dengan referensi yang jelas sesuai topik dan format kampus Anda.', icon: 'FileText', packages: pk('mk', 35000, 3) },
  { id: '2', slug: 'pembuatan-ppt', category: 'akademik', name: 'Pembuatan PPT Presentasi', desc: 'Slide presentasi rapi dan menarik untuk kuliah, seminar, atau bisnis.', icon: 'Presentation', packages: pk('ppt', 25000, 2) },
  { id: '3', slug: 'editing-proofreading', category: 'akademik', name: 'Editing & Proofreading', desc: 'Perbaikan tata bahasa, ejaan, dan gaya penulisan naskah.', icon: 'PenLine', packages: pk('ed', 20000, 2) },
  { id: '4', slug: 'video-promosi', category: 'kreatif', name: 'Video Promosi', desc: 'Video promosi singkat untuk produk dan brand Anda.', icon: 'Video', packages: pk('vp', 120000, 5) },
  { id: '5', slug: 'desain-logo', category: 'kreatif', name: 'Desain Logo', desc: 'Logo profesional dengan file siap pakai untuk cetak dan digital.', icon: 'Palette', packages: pk('lg', 75000, 4) },
  { id: '6', slug: 'desain-feed-instagram', category: 'kreatif', name: 'Desain Feed Instagram', desc: 'Template feed konsisten sesuai identitas brand.', icon: 'Instagram', packages: pk('ig', 50000, 3) },
  { id: '7', slug: 'script-youtube', category: 'digital', name: 'Script Video YouTube', desc: 'Naskah video dengan hook kuat dan alur yang enak ditonton.', icon: 'ScrollText', packages: pk('yt', 40000, 2) },
  { id: '8', slug: 'landing-page', category: 'digital', name: 'Pembuatan Landing Page', desc: 'Landing page responsif untuk promosi produk atau acara.', icon: 'LayoutTemplate', packages: pk('lp', 250000, 7) }
]
export const vouchers: Record<string, number> = { DIGITAL10: 0.1 } // demo; voucher asli di tabel vouchers (Tahap 4)
export const faqs = [
  { q: 'Bagaimana cara memesan?', a: 'Pilih layanan, pilih paket, isi formulir kebutuhan, periksa ringkasan, lalu bayar melalui QRIS.' },
  { q: 'Apakah nominal QRIS terisi otomatis?', a: 'Ya. Setiap pesanan memiliki QRIS dinamis dengan nominal sesuai total tagihan.' },
  { q: 'Berapa lama pengerjaan?', a: 'Tergantung layanan dan paket. Estimasi tampil di halaman layanan sebelum Anda memesan.' },
  { q: 'Apakah bisa revisi?', a: 'Bisa, sesuai jumlah revisi pada paket yang dipilih.' }
]
export type Testimonial = { name: string; text: string; service?: string; rating?: number; avatarPath?: string | null }
export const testimonials: Testimonial[] = [
  { name: 'Rina A.', service: 'Pembuatan PPT Presentasi', rating: 5, text: 'Prosesnya jelas dan hasil tepat waktu. Status pesanan mudah dipantau.' },
  { name: 'Dimas P.', service: 'Desain Logo', rating: 5, text: 'Desain logonya rapi, revisi cepat ditanggapi.' },
  { name: 'Sari W.', service: 'Video Promosi', rating: 5, text: 'Bayar lewat QRIS praktis, tidak perlu ketik nominal.' },
  { name: 'Bagas R.', service: 'Pembuatan Landing Page', rating: 4, text: 'Landing page-nya responsif dan cepat dibuka. Komunikasinya enak dan jelas.' },
  { name: 'Maya L.', service: 'Editing & Proofreading', rating: 5, text: 'Naskah saya jadi jauh lebih rapi. Perbaikannya teliti dan tidak mengubah maksud tulisan.' },
  { name: 'Fajar H.', service: 'Script Video YouTube', rating: 5, text: 'Hook-nya kuat, alur naskahnya enak diikuti. Penonton jadi lebih betah.' }
]
