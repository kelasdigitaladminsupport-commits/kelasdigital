-- KELAS DIGITAL — 009: foto profil + ulasan publik dengan foto.
-- Jalankan di Supabase SQL Editor setelah 001–008.

-- 1) Kolom foto profil. Yang disimpan hanya PATH di bucket (bukan URL bebas) supaya orang tidak bisa
--    menautkan gambar dari situs lain ke profilnya. Path wajib diawali id pemilik profil.
alter table profiles add column if not exists avatar_path text;
alter table profiles drop constraint if exists profiles_avatar_path_chk;
alter table profiles add constraint profiles_avatar_path_chk
  check (avatar_path is null or (avatar_path like id::text || '/%' and length(avatar_path) <= 200));

-- 2) Bucket publik 'avatars' (maks 2 MB, hanya JPG/PNG/WebP). Setiap pengguna hanya boleh menulis di folder <user_id>/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_select_own on storage.objects;
drop policy if exists avatars_insert_own on storage.objects;
drop policy if exists avatars_delete_own on storage.objects;
drop policy if exists avatars_admin on storage.objects;
-- File avatar tetap bisa dilihat lewat URL publik tanpa policy select; policy ini hanya untuk pemilik (daftar/hapus).
create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_admin on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and public.is_admin()) with check (bucket_id = 'avatars' and public.is_admin());

-- 3) Ulasan publik untuk beranda. Tabel profiles bersifat privat (email & nomor HP), jadi data yang boleh tampil
--    dikembalikan lewat fungsi ini: hanya ulasan yang sudah ditayangkan admin, nama disingkat ("Rina A."),
--    tanpa email/nomor HP/id pengguna.
create or replace function public.get_public_reviews(p_limit int default 12)
returns table (id uuid, rating int, comment text, created_at timestamptz, display_name text, avatar_path text, service text)
language sql stable security definer set search_path = public as $$
  select r.id, r.rating, r.comment, r.created_at,
         case
           when coalesce(trim(p.full_name), '') = '' then 'Pelanggan'
           when position(' ' in trim(p.full_name)) > 0
             then split_part(trim(p.full_name), ' ', 1) || ' ' || upper(left(regexp_replace(trim(p.full_name), '^.*\s', ''), 1)) || '.'
           else trim(p.full_name)
         end,
         p.avatar_path,
         pr.name
  from reviews r
  join profiles p on p.id = r.user_id
  left join products pr on pr.id = r.product_id
  where r.is_published and coalesce(trim(r.comment), '') <> ''
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 12), 50))
$$;
grant execute on function public.get_public_reviews(int) to anon, authenticated;

notify pgrst, 'reload schema';
