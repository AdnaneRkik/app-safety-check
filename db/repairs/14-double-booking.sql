-- 14. Double bookings
-- the database refuses two bookings of one home for the same night, also when they arrive at the same moment
create extension if not exists btree_gist with schema extensions;
alter table public.bookings add constraint one_guest_per_night exclude using gist (home_id with =, daterange(check_in, check_out) with &&) where (status <> 'cancelled');
