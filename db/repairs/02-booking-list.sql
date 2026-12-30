-- 2. The list of bookings
-- a view reads with the rights of its owner unless you say otherwise
alter view public.booking_list set (security_invoker = on);
revoke all on public.booking_list from anon;
