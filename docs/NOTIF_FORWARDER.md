# Penerima Notifikasi Pembayaran (Tahap 5-6)

Alur: HP merchant menerima notifikasi "dana masuk" → aplikasi otomasi Android meneruskan teksnya ke
`payment-webhook` → server mencocokkan NOMINAL PERSIS dengan pembayaran pending → status menjadi PAID.

## 1. Deploy
```bash
openssl rand -hex 32                      # hasilnya = WEBHOOK_SECRET (simpan; jangan dibagikan)
supabase secrets set WEBHOOK_SECRET="<hasil di atas>" NOTIF_KEYWORDS="diterima,masuk,received"
supabase functions deploy payment-webhook --no-verify-jwt
```
Jalankan juga `006_cron_expire.sql` (kedaluwarsa otomatis tiap menit).
`NOTIF_KEYWORDS` (opsional tapi disarankan): notifikasi harus memuat salah satu kata ini; sesuaikan dengan teks asli
notifikasi aplikasi merchant Anda agar notifikasi uang keluar tidak ikut terproses.

## 2. Uji tanpa HP (curl)
Buat pesanan, lihat nominal di halaman pembayaran (misal 75.237), lalu:
```bash
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/payment-webhook \
  -H "x-webhook-secret: <WEBHOOK_SECRET>" -H "Content-Type: application/json" \
  -d '{"app":"uji","text":"Dana masuk Rp 75.237 dari Budi"}'
```
Respons `{"status":"paid"}` → halaman pembayaran berubah menjadi BERHASIL dalam ≤ 8 detik.
Kirim ulang perintah yang sama → `duplicate` atau `already_paid` (aman, tidak diproses dua kali).

## 3. Hubungkan HP merchant
Pakai aplikasi otomasi Android yang bisa (a) membaca notifikasi aplikasi bank/e-wallet merchant dan
(b) mengirim HTTP POST (misalnya Tasker atau MacroDroid). Atur:
- URL: `https://PROJECT_REF.supabase.co/functions/v1/payment-webhook`
- Header: `x-webhook-secret: <WEBHOOK_SECRET>` dan `Content-Type: application/json`
- Body: `{"app":"<nama aplikasi>","text":"<isi notifikasi>","timestamp":"<waktu>"}`
Matikan penghematan baterai untuk aplikasi otomasi dan aplikasi bank agar notifikasi tidak terlewat.

## Status respons
`paid` berhasil · `already_paid`/`duplicate` aman diulang · `unmatched` tidak ada tagihan dengan nominal itu ·
`late` datang setelah batas bayar (admin periksa manual) · `ignored` tanpa nominal/kata kunci · `ambiguous` hubungi admin.
Semua kejadian tercatat di `payment_logs` (akan tampil di dashboard admin, Tahap 7).

## Risiko yang tetap ada (jujur)
- Siapa pun yang tahu WEBHOOK_SECRET bisa menandai pesanan lunas. Simpan rahasia; ganti jika bocor.
- Transfer biasa dengan nominal yang sama persis bisa dikira pembayaran QRIS (peluang kecil karena kode unik acak).
- Jika HP mati atau notifikasi tak terkirim, pembayaran tetap harus dikonfirmasi admin (Tahap 7).
- Teks notifikasi disimpan di `payment_logs`; batasi akses admin dan sesuaikan Kebijakan Privasi.
