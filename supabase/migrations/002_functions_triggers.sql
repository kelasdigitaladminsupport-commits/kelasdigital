-- KELAS DIGITAL — 002: fungsi & trigger (harus sebelum RLS karena policy memakai is_admin()).

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Profil otomatis saat registrasi (role selalu 'customer').
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.raw_user_meta_data->>'phone', ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Cegah pelanggan menaikkan role sendiri (service role / SQL editor tidak terkena karena auth.uid() null).
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Tidak diizinkan mengubah role';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on profiles for each row execute function public.guard_profile_role();

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger orders_updated before update on orders for each row execute function public.set_updated_at();

-- Notifikasi dashboard otomatis saat status berubah.
create or replace function public.notify_order_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text; b text;
begin
  if new.user_id is null then return new; end if;
  if new.payment_status is distinct from old.payment_status and new.payment_status = 'paid' then
    t := 'Pembayaran berhasil'; b := 'Pesanan ' || new.order_code || ' sudah dibayar dan segera diproses.';
  elsif new.work_status is distinct from old.work_status then
    case new.work_status
      when 'in_progress' then t := 'Pesanan mulai dikerjakan'; b := 'Pesanan ' || new.order_code || ' sedang diproses.';
      when 'revision'    then t := 'Pesanan membutuhkan revisi'; b := 'Pesanan ' || new.order_code || ' masuk tahap revisi.';
      when 'completed'   then t := 'Pesanan selesai'; b := 'Hasil pekerjaan ' || new.order_code || ' tersedia di dashboard Anda.';
      else return new;
    end case;
  else return new;
  end if;
  insert into notifications (user_id, order_id, title, body) values (new.user_id, new.id, t, b);
  return new;
end $$;
create trigger orders_notify after update of payment_status, work_status on orders for each row execute function public.notify_order_status();

-- Kode unik 1..p_max agar nominal (dasar + kode) belum dipakai pembayaran pending lain.
create or replace function public.allocate_unique_code(p_base bigint, p_max int default 999) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  for i in 1..60 loop
    c := 1 + floor(random() * p_max)::int;
    if not exists (select 1 from payments where status = 'pending' and amount = p_base + c) then return c; end if;
  end loop;
  raise exception 'Tidak ada kode unik tersedia, coba lagi';
end $$;

-- Inti konfirmasi pembayaran (idempoten). Hanya service_role (Edge Function) & wrapper admin.
create or replace function public._confirm_payment(p_payment_id uuid, p_source text, p_actor uuid default null, p_ref text default null)
returns text language plpgsql security definer set search_path = public as $$
declare pay payments%rowtype;
begin
  select * into pay from payments where id = p_payment_id for update;
  if not found then raise exception 'Pembayaran tidak ditemukan'; end if;
  if pay.status = 'paid' then return 'already_paid'; end if;
  if pay.status in ('cancelled', 'refunded') then raise exception 'Pembayaran berstatus %', pay.status; end if;
  if pay.status = 'expired' and p_source = 'notification' then return 'expired'; end if;  -- hanya admin yang boleh menghidupkan kembali

  update payments set status = 'paid', paid_at = now(), confirmed_by = p_source,
         confirmed_by_user = p_actor, notification_ref = p_ref where id = pay.id;
  update orders set payment_status = 'paid', work_status = 'paid' where id = pay.order_id;
  insert into payment_logs (payment_id, order_id, source, event, amount, accepted)
    values (pay.id, pay.order_id, p_source, 'confirmed', pay.amount, true);
  insert into audit_logs (actor_id, action, entity, entity_id, meta)
    values (p_actor, 'payment_confirmed', 'payments', pay.id::text, jsonb_build_object('source', p_source));
  return 'paid';
end $$;

create or replace function public.admin_confirm_payment(p_payment_id uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  return public._confirm_payment(p_payment_id, 'admin', auth.uid());
end $$;

-- Tandai pembayaran kedaluwarsa (panggil berkala dari Edge Function terjadwal atau pg_cron).
create or replace function public.expire_pending_payments() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with e as (update payments set status = 'expired' where status = 'pending' and expires_at < now() returning order_id)
  update orders set payment_status = 'expired' where id in (select order_id from e) and payment_status = 'pending';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public._confirm_payment(uuid, text, uuid, text) from public, anon, authenticated;
revoke execute on function public.allocate_unique_code(bigint, int) from public, anon, authenticated;
revoke execute on function public.expire_pending_payments() from public, anon, authenticated;
revoke execute on function public.admin_confirm_payment(uuid) from public, anon;
grant execute on function public._confirm_payment(uuid, text, uuid, text) to service_role;
grant execute on function public.allocate_unique_code(bigint, int) to service_role;
grant execute on function public.expire_pending_payments() to service_role;
grant execute on function public.admin_confirm_payment(uuid) to authenticated;
