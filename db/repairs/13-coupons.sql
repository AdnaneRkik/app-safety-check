-- 13. Discount codes
-- nobody can list the codes any more. A code that a guest types is still checked when they book
drop policy "Read coupons" on public.coupons;
revoke all on public.coupons from anon, authenticated;
alter table public.coupons add column staff_only boolean not null default false;
update public.coupons set staff_only = true where code = 'STAFF70';
create function private.check_coupon() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.jwt() ->> 'role' = 'service_role' then return new; end if;
  if new.coupon is not null and not exists (select 1 from public.coupons where code = new.coupon and not staff_only) then raise exception 'This code is not valid'; end if;
  return new;
end $$;
create trigger check_coupon before insert on public.bookings for each row execute function private.check_coupon();
