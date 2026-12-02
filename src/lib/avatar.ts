import { supabase } from './supabase'

export const AVATAR_BUCKET = 'avatars'
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const AVATAR_MAX_INPUT = 8 * 1024 * 1024 // foto asli maks 8 MB; hasil akhir dikecilkan jauh di bawah 2 MB

export function avatarUrl(path?: string | null): string | null {
  if (!path || !supabase) return null
  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tidak bisa dibaca')) }
    img.src = url
  })
}

// Potong bagian tengah menjadi persegi, kecilkan ke size x size, simpan sebagai JPEG.
// Lewat canvas, data lokasi (EXIF) dari foto asli ikut terhapus.
export async function squareAvatar(file: File, size = 256, quality = 0.88): Promise<Blob> {
  const img = await loadImage(file)
  const side = Math.min(img.naturalWidth, img.naturalHeight)
  if (!side) throw new Error('Gambar kosong')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas tidak tersedia')
  ctx.fillStyle = '#ffffff' // PNG transparan jadi latar putih
  ctx.fillRect(0, 0, size, size)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size)
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Gagal memproses gambar'))), 'image/jpeg', quality))
}
