-- KELAS DIGITAL — 005: pemakaian voucher atomik (hanya service_role).
create or replace function public.consume_voucher(p_voucher uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update vouchers set used_count = used_count + 1
   where id = p_voucher and is_active and (usage_limit is null or used_count < usage_limit);
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke execute on function public.consume_voucher(uuid) from public, anon, authenticated;
grant execute on function public.consume_voucher(uuid) to service_role;
