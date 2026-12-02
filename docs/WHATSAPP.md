# Notifikasi WhatsApp resmi (Tahap 8)

Memakai **WhatsApp Business Platform (Cloud API) dari Meta** — jalur resmi, tidak berisiko memblokir nomor.
Fitur ini OPSIONAL: tanpa konfigurasi di bawah, situs tetap berjalan dan notifikasi dashboard tetap muncul.

## Yang harus Anda siapkan (di luar kode)
1. Akun Meta Business + aplikasi WhatsApp Business Platform (developers.facebook.com). Daftarkan SATU nomor yang
   belum dipakai di aplikasi WhatsApp biasa. Verifikasi bisnis mungkin diminta untuk batas kirim lebih besar.
2. Ambil `Phone number ID` dan buat **token akses permanen** (System User) — token sementara kedaluwarsa dalam jam.
3. Buat **message template** (kategori Utility, bahasa Indonesia), nama `status_pesanan`, isi persis:
   `Halo {{1}}, pembaruan pesanan {{2}}: {{3}}`
   Tunggu status Approved. Pesan ke pelanggan di luar jendela 24 jam WAJIB memakai template.
4. Biaya dan kebijakan pesan ditentukan Meta dan bisa berubah; cek halaman harga resminya sebelum aktif.
5. Persetujuan (opt-in): checkout menampilkan pemberitahuan bahwa pembaruan dikirim ke nomor WhatsApp pelanggan.
   Sesuaikan juga Kebijakan Privasi.

## Deploy
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # → WA_HOOK_SECRET
npx supabase secrets set WA_HOOK_SECRET="..." WA_PHONE_NUMBER_ID="..." WA_ACCESS_TOKEN="..." ADMIN_WA_NUMBER="08xxxxxxxxxx"
npx supabase functions deploy notify-whatsapp --no-verify-jwt
```
Opsional: `WA_TEMPLATE_NAME`, `WA_TEMPLATE_LANG` (default `status_pesanan` / `id`), `WA_API_VERSION` (default `v21.0`;
cek versi terbaru di dokumentasi Meta).

## Hubungkan ke database (Dashboard Supabase → Database → Webhooks → Create)
| Nama | Tabel | Event | Tipe | URL | Header |
|---|---|---|---|---|---|
| wa-customer | `notifications` | Insert | HTTP Request (POST) | `https://PROJECT_REF.supabase.co/functions/v1/notify-whatsapp` | `x-webhook-secret: <WA_HOOK_SECRET>` |
| wa-admin | `payments` | Update | HTTP Request (POST) | URL yang sama | `x-webhook-secret: <WA_HOOK_SECRET>` |

## Uji
Ubah status pesanan lewat dashboard admin → pelanggan menerima WhatsApp. Hasil tiap kirim tercatat di `audit_logs`
(`whatsapp_sent` / `whatsapp_failed` beserta pesan galat dari Meta, nomor hanya 4 digit terakhir).
Jika gagal, galat Meta biasanya menyebut template belum disetujui, nama/bahasa tidak cocok, atau token salah.
