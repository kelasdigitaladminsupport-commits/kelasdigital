-- KELAS DIGITAL — 006: tandai pembayaran kedaluwarsa tiap menit memakai pg_cron.
-- Jika perintah pertama gagal, aktifkan dulu di Dashboard → Database → Extensions → pg_cron.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('expire-payments', '* * * * *', $$select public.expire_pending_payments()$$);
