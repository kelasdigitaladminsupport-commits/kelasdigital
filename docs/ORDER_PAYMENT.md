# Katalog, Pesanan & QRIS Dinamis Mandiri (Tahap 4)

## 1. Database
Jalankan `supabase/migrations/005_vouchers_fn.sql` di SQL Editor.

## 2. Ambil string QRIS statis
Baca gambar QRIS merchant Anda dengan aplikasi pemindai QR → salin teks panjang berawalan `000201`.
Jangan taruh di frontend/GitHub.

## 3. Deploy Edge Function
```bash
npm i -g supabase            # atau lihat docs.supabase.com untuk cara instal CLI
supabase login
supabase link --project-ref PROJECT_REF
supabase secrets set QRIS_STATIC_PAYLOAD="000201...."
supabase functions deploy create-order
```
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` otomatis tersedia di Edge Function.
Lalu di `.env` frontend jalankan `npm install` (ada paket baru: qrcode).

## 4. Menguji
1. Login → pilih layanan → Checkout → Buat Pesanan → halaman QRIS muncul dengan nominal + kode unik.
2. Pindai QR dengan aplikasi bank/e-wallet: nominal harus terisi otomatis (uji dengan nominal kecil).
3. Simulasi konfirmasi (sementara, sebelum dashboard admin di Tahap 7), SQL Editor:
   `select public._confirm_payment('<payment_id>', 'admin', null);`
   → status di halaman pembayaran berubah menjadi BERHASIL dalam ≤ 8 detik.
4. Coba checkout paket yang sama dua kali dalam 10 menit → pesanan lama dipakai ulang (anti-ganda).

## Batasan jujur
- Pembuatan QR dinamis dari QRIS statis dilakukan di server (`_shared/qris.ts`, CRC16 diverifikasi).
- Pembayaran BELUM terdeteksi otomatis sampai Tahap 6 (penerima notifikasi) dan konfirmasi admin di Tahap 7.
- Aturan QRIS bisa berbeda antar penyedia merchant Anda. Uji dengan transaksi kecil sungguhan sebelum meluncur.
