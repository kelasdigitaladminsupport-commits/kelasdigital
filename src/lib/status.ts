export const STEPS = [
  { k: 'created', l: 'Pesanan Dibuat' }, { k: 'awaiting_payment', l: 'Menunggu Pembayaran' }, { k: 'paid', l: 'Pembayaran Berhasil' },
  { k: 'in_progress', l: 'Sedang Diproses' }, { k: 'revision', l: 'Revisi (jika ada)' }, { k: 'completed', l: 'Selesai' }
]
const IDX: Record<string, number> = { awaiting_payment: 1, paid: 2, in_progress: 3, revision: 4, completed: 5 }
export const stepIndex = (work: string) => (work === 'cancelled' ? -1 : IDX[work] ?? 0)
export const PAY_LABEL: Record<string, string> = { pending: 'Menunggu pembayaran', paid: 'Dibayar', expired: 'Kedaluwarsa', cancelled: 'Dibatalkan', refunded: 'Pengembalian dana' }
export const WORK_LABEL: Record<string, string> = { created: 'Dibuat', awaiting_payment: 'Menunggu pembayaran', paid: 'Dibayar', in_progress: 'Diproses', revision: 'Revisi', completed: 'Selesai', cancelled: 'Dibatalkan' }
export const badge = (pay: string, work: string) =>
  work === 'completed' ? 'bg-green-500/15 text-green-500' : pay === 'expired' || pay === 'cancelled' || work === 'cancelled' ? 'bg-red-500/15 text-red-500'
  : pay === 'pending' ? 'bg-amber-500/15 text-amber-500' : 'bg-brand/15 text-brand'
export const dateID = (d: string) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
