-- 16. Second look: what was still possible when the repaired app was attacked again
-- a guest could choose the number of a new row, and block the next guest who gets that number
revoke insert, update, delete on public.homes, public.door_codes, public.invoices, public.booking_list from anon, authenticated;
revoke insert, delete on public.bookings, public.messages, public.reviews, public.profiles from anon, authenticated;
grant insert (guest_id, home_id, check_in, check_out, coupon, total, status, note) on public.bookings to authenticated;
grant insert (guest_id, sent_by, body) on public.messages to authenticated;
grant insert (home_id, guest_id, stars, body) on public.reviews to authenticated;

-- a guest could hold every home for years without paying, or book a stay in the past to be allowed to review it
create function private.check_stay() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.jwt() ->> 'role' = 'service_role' then return new; end if;
  if new.check_in < current_date or new.check_in > current_date + 540 then raise exception 'Choose a date between today and 18 months from now'; end if;
  if new.check_out - new.check_in > 28 then raise exception 'A stay is 28 nights at most'; end if;
  if (select count(*) from public.bookings where guest_id = new.guest_id and status = 'pending') >= 3 then raise exception 'Pay for your other bookings first'; end if;
  return new;
end $$;
create trigger check_stay before insert on public.bookings for each row execute function private.check_stay();

-- a guest could review one home hundreds of times
alter table public.reviews add constraint one_review_per_guest unique (home_id, guest_id);
