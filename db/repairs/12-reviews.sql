-- 12. Reviews
drop policy "Write a review" on public.reviews;
create policy "Review your own stay" on public.reviews for insert to authenticated with check (guest_id = (select auth.uid()) and exists (
  select 1 from public.bookings b where b.home_id = reviews.home_id and b.guest_id = (select auth.uid()) and b.status = 'paid' and b.check_out <= current_date));
