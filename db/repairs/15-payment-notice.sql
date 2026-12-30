-- 15. Payment notices
-- the check is in app/payment-notice.after.js. This table makes sure each notice counts once, and keeps the ones that do not fit
create table private.payment_notices (id text primary key, booking int, amount numeric(8,2), result text not null, received_at timestamptz not null default now());
grant usage on schema private to service_role; grant insert, select on private.payment_notices to service_role;
