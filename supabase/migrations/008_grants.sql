-- KELAS DIGITAL — 008: hak akses tabel untuk Data API (PostgREST).
-- Pada proyek Supabase tertentu, tabel baru di schema public TIDAK otomatis diberi hak akses ke role anon/authenticated
-- sehingga permintaan dari browser ditolak 403 ("permission denied for table ..."). RLS tetap menjadi penjaga baris data.
grant usage on schema public to anon, authenticated, service_role;

-- katalog & pengaturan: dibaca publik (RLS membatasi ke baris aktif)
grant select on categories, products, product_packages, website_settings, reviews to anon, authenticated;

-- pengguna login: baca data (RLS membatasi ke milik sendiri / admin)
grant select on profiles, orders, order_items, order_requirements, payments, notifications, order_files,
                vouchers, voucher_usage, payment_logs, audit_logs to authenticated;

-- tulis: hanya yang memang punya policy (admin / pemilik)
grant insert, update, delete on categories, products, product_packages, vouchers, website_settings to authenticated;
grant update on profiles, orders to authenticated;
grant insert, update, delete on reviews to authenticated;
grant insert, update, delete on order_files to authenticated;
revoke update on notifications from authenticated;
grant update (is_read) on notifications to authenticated;

-- Edge Function (service_role) memerlukan akses penuh
grant all on all tables in schema public to service_role;
grant execute on function public.is_admin() to anon, authenticated;
