// The payment company calls this address when a guest has paid. It signs every notice with a secret that only it and we know.
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (text) => new Uint8Array((text.match(/^([0-9a-f]{2})+$/) ? text.match(/../g) : []).map((h) => parseInt(h, 16)));
const keyFor = (secret, use) => crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);

export async function sign(body, secret, time = Math.floor(Date.now() / 1000)) {
  const mac = await crypto.subtle.sign('HMAC', await keyFor(secret, 'sign'), new TextEncoder().encode(`${time}.${body}`));
  return `t=${time},v1=${hex(mac)}`;
}

export async function paymentNotice({ body, signature }, { query, secret, now = Math.floor(Date.now() / 1000) }) {
  const { t, v1 } = Object.fromEntries((signature ?? '').split(',').map((part) => part.split('=')));
  const real = t && v1 && await crypto.subtle.verify('HMAC', await keyFor(secret, 'verify'), bytes(v1), new TextEncoder().encode(`${t}.${body}`));
  if (!real) return { status: 400, text: 'The signature is missing or wrong' };
  if (Math.abs(now - Number(t)) > 300) return { status: 400, text: 'The notice is too old' };

  const notice = JSON.parse(body);
  if (notice.type !== 'paid') return { status: 200, text: 'Nothing to do for this kind of notice' };
  // One statement: the booking is locked, the notice is remembered and the booking changed together, or neither.
  // Money that fits no open booking (cancelled, wrong amount) is kept, so a person can look at it.
  const done = await query(`
    with open_booking as (select id from public.bookings where id = $2::int and status = 'pending' and total = $3::numeric for update),
    first_time as (insert into private.payment_notices (id, booking, amount, result)
      values ($1::text, $2::int, $3::numeric, case when exists (select 1 from open_booking) then 'paid' else 'look at this' end) on conflict do nothing returning result)
    update public.bookings set status = 'paid' where id in (select id from open_booking) and exists (select 1 from first_time where result = 'paid') returning id`, [notice.id, notice.booking, notice.amount]);
  return { status: 200, text: done.rows.length ? 'Booking marked as paid' : 'No booking changed: this notice was here before, or a person has to look at it' };
}
