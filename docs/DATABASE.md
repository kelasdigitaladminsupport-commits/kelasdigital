# Database (Tahap 2)
Jalankan berurutan di Supabase → SQL Editor: `001_schema.sql`, `002_functions_triggers.sql`, `003_rls.sql`, `004_seed.sql`.

Catatan desain:
- Order dan payment hanya dibuat Edge Function (service_role); klien hanya bisa membaca miliknya.
- `allocate_unique_code`, `_confirm_payment`, `expire_pending_payments` hanya bisa dipanggil service_role.
- Admin mengonfirmasi lewat `rpc('admin_confirm_payment')`. Status PAID tidak bisa diubah pelanggan.
- Tabel `roles` diganti kolom `profiles.role` + `is_admin()`.
- Jadwalkan `expire_pending_payments()` tiap menit/5 menit (Edge Function terjadwal atau pg_cron) di Tahap 6.
