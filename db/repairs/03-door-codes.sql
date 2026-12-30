-- 3. Door codes
drop policy "Read door codes" on public.door_codes;
-- only during a paid stay: the guest before you may still be inside the day before
create policy "Code of your own stay" on public.door_codes for select to authenticated using (exists (
  select 1 from public.bookings b where b.home_id = door_codes.home_id and b.guest_id = (select auth.uid())
    and b.status = 'paid' and current_date between b.check_in and b.check_out));
