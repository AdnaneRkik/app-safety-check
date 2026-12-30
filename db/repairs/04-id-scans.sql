-- 4. ID scans
update storage.buckets set public = false where id = 'guest-ids';
drop policy "Read ID scans" on storage.objects; drop policy "Upload ID scan" on storage.objects;
-- each guest has a folder with their own id as its name
create policy "Read own ID scan" on storage.objects for select to authenticated using (bucket_id = 'guest-ids' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Upload own ID scan" on storage.objects for insert to authenticated with check (bucket_id = 'guest-ids' and name not like '%..%' and (storage.foldername(name))[1] = (select auth.uid())::text);
