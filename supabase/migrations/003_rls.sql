-- KELAS DIGITAL — 003: Row Level Security + Storage.
-- Prinsip: pelanggan TIDAK bisa insert order/payment langsung (harga dihitung Edge Function dengan service_role).

alter table profiles           enable row level security;
alter table categories         enable row level security;
alter table products           enable row level security;
alter table product_packages   enable row level security;
alter table vouchers           enable row level security;
alter table orders             enable row level security;
alter table order_items        enable row level security;
alter table order_requirements enable row level security;
alter table payments           enable row level security;
alter table payment_logs       enable row level security;
alter table voucher_usage      enable row level security;
alter table notifications      enable row level security;
alter table reviews            enable row level security;
alter table website_settings   enable row level security;
alter table order_files        enable row level security;
alter table audit_logs         enable row level security;

-- profiles
create policy profiles_select on profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update on profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- katalog: publik hanya yang aktif; admin kelola semua
create policy categories_read on categories for select using (is_active or public.is_admin());
create policy categories_admin on categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_read on products for select using (is_active or public.is_admin());
create policy products_admin on products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy packages_read on product_packages for select using (is_active or public.is_admin());
create policy packages_admin on product_packages for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- voucher: hanya admin (validasi voucher lewat Edge Function)
create policy vouchers_admin on vouchers for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- orders & turunannya: pemilik melihat; hanya admin yang mengubah
create policy orders_select on orders for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy orders_admin_update on orders for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy items_select on order_items for select to authenticated
  using (public.is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy requirements_select on order_requirements for select to authenticated
  using (public.is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy payments_select on payments for select to authenticated
  using (public.is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));

-- log pembayaran, pemakaian voucher, audit: admin saja (baca)
create policy payment_logs_admin on payment_logs for select to authenticated using (public.is_admin());
create policy voucher_usage_admin on voucher_usage for select to authenticated using (public.is_admin());
create policy audit_admin on audit_logs for select to authenticated using (public.is_admin());

-- notifikasi: pemilik baca & tandai dibaca (hanya kolom is_read)
create policy notif_select on notifications for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy notif_update on notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on notifications from authenticated;
grant update (is_read) on notifications to authenticated;

-- ulasan: yang dipublikasikan terlihat publik; pelanggan hanya boleh menulis untuk pesanan selesai miliknya
create policy reviews_read on reviews for select using (is_published or user_id = auth.uid() or public.is_admin());
create policy reviews_insert on reviews for insert to authenticated
  with check (user_id = auth.uid() and is_published = false and exists (
    select 1 from orders o where o.id = order_id and o.user_id = auth.uid() and o.work_status = 'completed'));
create policy reviews_admin on reviews for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- pengaturan website: publik baca, admin tulis
create policy settings_read on website_settings for select using (true);
create policy settings_admin on website_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- metadata file pesanan
create policy files_select on order_files for select to authenticated
  using (public.is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy files_insert_customer on order_files for insert to authenticated
  with check (kind = 'requirement' and uploader_id = auth.uid() and exists (
    select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy files_admin on order_files for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Storage: public-assets (thumbnail, logo, banner) & order-files (privat, path: <order_id>/<nama-file>)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('public-assets', 'public-assets', true, 5242880, array['image/png','image/jpeg','image/webp','image/svg+xml']),
  ('order-files', 'order-files', false, 10485760, array['application/pdf','image/png','image/jpeg','image/webp','application/zip',
     'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
     'application/vnd.openxmlformats-officedocument.presentationml.presentation','text/plain'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy assets_read on storage.objects for select using (bucket_id = 'public-assets');
create policy assets_admin on storage.objects for all to authenticated
  using (bucket_id = 'public-assets' and public.is_admin()) with check (bucket_id = 'public-assets' and public.is_admin());

create policy ofiles_select on storage.objects for select to authenticated
  using (bucket_id = 'order-files' and (public.is_admin() or exists (
    select 1 from public.orders o where o.id::text = (storage.foldername(name))[1] and o.user_id = auth.uid())));
create policy ofiles_insert_customer on storage.objects for insert to authenticated
  with check (bucket_id = 'order-files' and exists (
    select 1 from public.orders o where o.id::text = (storage.foldername(name))[1] and o.user_id = auth.uid()));
create policy ofiles_admin on storage.objects for all to authenticated
  using (bucket_id = 'order-files' and public.is_admin()) with check (bucket_id = 'order-files' and public.is_admin());
