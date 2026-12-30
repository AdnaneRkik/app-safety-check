-- 10. The price
-- the app may send a total, but the database works it out again
create function private.set_price() returns trigger language plpgsql security definer set search_path = '' as $$
declare price int; off int := 0;
begin
  if auth.jwt() ->> 'role' = 'service_role' then return new; end if;
  select price_night into price from public.homes where id = new.home_id;
  if new.coupon is not null then
    select percent into off from public.coupons where code = new.coupon;
  end if;
  new.total := (new.check_out - new.check_in) * price * (100 - coalesce(off, 0)) / 100.0;
  new.status := 'pending';
  return new;
end $$;
create trigger set_price before insert on public.bookings for each row execute function private.set_price();
