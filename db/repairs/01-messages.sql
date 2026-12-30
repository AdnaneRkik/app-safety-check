-- 1. Messages
alter table public.messages enable row level security;
revoke all on public.messages from anon;
create policy "Own messages" on public.messages for select to authenticated using (guest_id = (select auth.uid()));
create policy "Write to the host" on public.messages for insert to authenticated with check (guest_id = (select auth.uid()) and sent_by = 'guest');
revoke update, delete on public.messages from authenticated;
