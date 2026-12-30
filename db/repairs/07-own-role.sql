-- 7. The role of a user
-- a rule for rows cannot protect one column, a right on columns can
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
