-- 9. Invoices by number
-- without "security definer" the function follows the rules of the table: own invoices only
create or replace function public.get_invoice(invoice int) returns setof public.invoices language sql stable security invoker set search_path = '' as $$
  select * from public.invoices where id = invoice $$;
revoke execute on function public.get_invoice(int) from public, anon;
grant execute on function public.get_invoice(int) to authenticated;
