-- 11. Paid or not
-- only the server marks a booking as paid. A guest can still change the note
revoke update on public.bookings from anon, authenticated;
grant update (note) on public.bookings to authenticated;
