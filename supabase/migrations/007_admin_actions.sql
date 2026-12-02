-- KELAS DIGITAL — 007: aksi admin yang aman (semua memeriksa is_admin() dan menulis audit log).
create or replace function public.admin_set_work_status(p_order uuid, p_status work_status) returns void
language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if o.payment_status <> 'paid' then raise exception 'Pesanan belum dibayar'; end if;
  if p_status not in ('in_progress', 'revision', 'completed') then raise exception 'Status tidak diizinkan'; end if;
  update orders set work_status = p_status where id = p_order;
  insert into audit_logs (actor_id, action, entity, entity_id, meta)
    values (auth.uid(), 'work_status_changed', 'orders', p_order::text, jsonb_build_object('from', o.work_status, 'to', p_status));
end $$;

create or replace function public.admin_cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if o.payment_status = 'paid' then raise exception 'Pesanan sudah dibayar; gunakan pengembalian dana'; end if;
  update payments set status = 'cancelled' where order_id = p_order and status = 'pending';
  update orders set payment_status = 'cancelled', work_status = 'cancelled' where id = p_order;
  insert into audit_logs (actor_id, action, entity, entity_id) values (auth.uid(), 'order_cancelled', 'orders', p_order::text);
end $$;

-- Hanya MENCATAT pengembalian dana. Uang dikembalikan manual oleh admin di luar sistem (tidak ada API refund).
create or replace function public.admin_mark_refunded(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Forbidden'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if o.payment_status <> 'paid' then raise exception 'Hanya pesanan berbayar yang bisa ditandai refund'; end if;
  update payments set status = 'refunded' where order_id = p_order and status = 'paid';
  update orders set payment_status = 'refunded', work_status = 'cancelled' where id = p_order;
  insert into audit_logs (actor_id, action, entity, entity_id, meta)
    values (auth.uid(), 'order_refunded', 'orders', p_order::text, jsonb_build_object('note', 'refund manual di luar sistem'));
end $$;

revoke execute on function public.admin_set_work_status(uuid, work_status) from public, anon;
revoke execute on function public.admin_cancel_order(uuid) from public, anon;
revoke execute on function public.admin_mark_refunded(uuid) from public, anon;
grant execute on function public.admin_set_work_status(uuid, work_status) to authenticated;
grant execute on function public.admin_cancel_order(uuid) to authenticated;
grant execute on function public.admin_mark_refunded(uuid) to authenticated;
