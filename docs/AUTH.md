# Autentikasi (Tahap 3)
1. Isi `.env`: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API; pakai anon/public key, JANGAN service_role).
2. Supabase → Authentication → URL Configuration:
   - Site URL: `http://localhost:5173` (nanti ganti ke domain Anda).
   - Redirect URLs: tambahkan `http://localhost:5173/reset-password` dan versi domain produksi.
3. Authentication → Providers → Email: pilih apakah "Confirm email" aktif. Aktif = pengguna wajib klik tautan di email.
4. Daftar di website, lalu jadikan admin lewat SQL Editor:
   `update profiles set role = 'admin' where email = 'emailanda@contoh.com';`
   Muat ulang halaman; tombol "Admin" akan muncul di navbar.

Catatan keamanan: guard `RequireAdmin` hanya menyembunyikan halaman. Data admin dilindungi RLS (`is_admin()`), jadi
mengakalinya lewat browser tidak memberi akses ke data.

## Captcha (Cloudflare Turnstile) + kode OTP email

### 1. Captcha
1. dash.cloudflare.com → Turnstile → Add site. Domain: `localhost` dan `kelasdigital.sbs`. Salin **Site Key** dan **Secret Key**.
2. `.env`: `VITE_TURNSTILE_SITE_KEY=<site key>` (untuk uji lokal bisa pakai kunci uji Cloudflare; cek dokumentasi Turnstile untuk pasangan kunci uji).
3. Supabase → Authentication → Attack Protection (nama menu bisa sedikit berbeda) → aktifkan CAPTCHA, pilih Cloudflare Turnstile, tempel **Secret Key**.
   PENTING: begitu diaktifkan di Supabase, login, daftar, lupa password, dan kirim ulang kode semuanya wajib captcha.
   Aplikasi sudah memasang captcha di semua form itu. Jangan aktifkan di Supabase sebelum `VITE_TURNSTILE_SITE_KEY` terisi.

### 2. Kode OTP (bukan tautan)
1. Authentication → Providers → Email: pastikan **Confirm email** aktif.
2. Authentication → Email Templates → **Confirm signup**: ganti isi dengan kode, contoh:
   ```html
   <h2>Kode verifikasi KELAS DIGITAL</h2>
   <p>Masukkan kode ini di halaman pendaftaran:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Kode berlaku terbatas. Abaikan email ini jika Anda tidak mendaftar.</p>
   ```
   Jangan memakai `{{ .ConfirmationURL }}` jika ingin OTP saja. Aplikasi mengharapkan kode **6 digit**
   (cek/atur panjang kode OTP di pengaturan Auth Supabase; jika Anda ubah, sesuaikan juga validasi di `pages/Auth.tsx`).
3. Email bawaan Supabase sangat dibatasi (hanya beberapa email per jam, untuk uji coba saja). Untuk produksi,
   atur **Custom SMTP** (Authentication → SMTP Settings) dengan penyedia email pilihan Anda, lalu tes pendaftaran.
