-- 8. Who is an admin
-- user_metadata can be changed by the user, so it must not decide anything
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
grant usage on schema private to authenticated; revoke execute on function private.is_admin() from public; grant execute on function private.is_admin() to authenticated;
drop policy "Admins see all invoices" on public.invoices; drop policy "Admins see all bookings" on public.bookings;
create policy "Admins see all invoices" on public.invoices for select to authenticated using ((select private.is_admin()));
create policy "Admins see all bookings" on public.bookings for select to authenticated using ((select private.is_admin()));
create policy "Admins see all profiles" on public.profiles for select to authenticated using ((select private.is_admin()));
create policy "Admins read messages" on public.messages for select to authenticated using ((select private.is_admin()));
create policy "Admins answer messages" on public.messages for insert to authenticated with check ((select private.is_admin()) and sent_by = 'host');
create policy "Admins see door codes" on public.door_codes for select to authenticated using ((select private.is_admin()));
create policy "Admins read ID scans" on storage.objects for select to authenticated using (bucket_id = 'guest-ids' and (select private.is_admin()));
