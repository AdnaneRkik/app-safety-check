-- 5. Cancelling
-- a guest: only their own booking, and only before the stay starts. The host: any booking
create or replace function public.cancel_booking(booking int) returns text language plpgsql security definer set search_path = '' as $$
begin
  update public.bookings set status = 'cancelled' where id = booking and status <> 'cancelled' and (
    (guest_id = auth.uid() and check_in > current_date)
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
  if not found then raise exception 'You cannot cancel this booking'; end if;
  return 'cancelled';
end $$;
revoke execute on function public.cancel_booking(int) from public, anon;
grant execute on function public.cancel_booking(int) to authenticated;
