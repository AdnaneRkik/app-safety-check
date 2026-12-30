// What the app has to keep doing. A repair that locks everyone out would pass the attacks, so these run too.
const ok = (r) => r.every((x) => !x.error) && r.at(-1).rows.length > 0;
const row = (r) => r.at(-1).rows[0] ?? {};
const REX = `'00000000-0000-4000-8000-000000000001'`;
const book = (extra, values) => `insert into bookings (guest_id, home_id, check_in, check_out, total${extra}) values (${REX}, 2, current_date + 60, current_date + 63, ${values}) returning total, status`;

export const normal = [
  { id: 'homes', by: 'stranger', title: 'A visitor sees the homes and prices', steps: [{ as: 'stranger', sql: 'select name, town, price_night from homes order by id' }], worked: (r) => r[0].rows.length === 3 },
  { id: 'reviews', by: 'stranger', title: 'A visitor reads the reviews', steps: [{ as: 'stranger', sql: 'select stars, body from reviews' }], worked: ok },
  { id: 'own-bookings', by: 'rex', title: 'A guest sees their own bookings', steps: [{ as: 'rex', sql: 'select id, check_in, total, status from bookings order by id' }], worked: (r) => r[0].rows.length === 2 },
  { id: 'book', by: 'rex', title: 'A guest books a home', steps: [{ as: 'rex', sql: book('', '285') }], worked: (r) => Number(row(r).total) === 285 && row(r).status === 'pending' },
  { id: 'coupon', by: 'rex', title: 'A guest books with the welcome code', steps: [{ as: 'rex', sql: book(', coupon', `256.50, 'WELCOME10'`) }], worked: (r) => Number(row(r).total) === 256.5 },
  { id: 'phone', by: 'rex', title: 'A guest changes their phone number', steps: [{ as: 'rex', sql: `update profiles set phone = '555-0199' where id = ${REX} returning phone` }], worked: (r) => row(r).phone === '555-0199' },
  { id: 'note', by: 'rex', title: 'A guest adds a note to a booking', steps: [{ as: 'rex', sql: `update bookings set note = 'We bring a dog' where id = 105 returning note` }], worked: ok },
  { id: 'message', by: 'rex', title: 'A guest writes to the host and sees the message', steps: [
    { as: 'rex', sql: `insert into messages (guest_id, sent_by, body) values (${REX}, 'guest', 'Can we arrive early?')` },
    { as: 'rex', sql: `select body from messages where guest_id = ${REX} order by id` }], worked: (r) => ok([r[1]]) && !r[0].error && r[1].rows.length === 2 },
  { id: 'invoice', by: 'rex', title: 'A guest opens their own invoice', steps: [{ as: 'rex', sql: 'select id, billed_to, amount from get_invoice(801)' }], worked: ok },
  { id: 'cancel', by: 'rex', title: 'A guest cancels their own booking', steps: [{ as: 'rex', sql: 'select cancel_booking(105)' }, { as: 'rex', sql: 'select status from bookings where id = 105' }], worked: (r) => row(r).status === 'cancelled' },
  { id: 'door-code', by: 'mia', title: 'A guest gets the door code during their stay', steps: [{ as: 'mia', sql: 'select code from door_codes where home_id = 1' }], worked: (r) => row(r).code === '4471#' },
  { id: 'id-scan', by: 'rex', title: 'A guest uploads their ID', steps: [{ as: 'rex', sql: `insert into storage.objects (bucket_id, name, owner_id) values ('guest-ids', ${REX} || '/passport-rex-calder.jpg', ${REX}) returning name` }], worked: ok },
  { id: 'review', by: 'rex', title: 'A guest reviews a stay that is over', steps: [{ as: 'rex', sql: `insert into reviews (home_id, guest_id, stars, body) values (2, ${REX}, 4, 'Warm and quiet.') returning stars` }], worked: ok },
  { id: 'host-list', by: 'ingrid', title: 'The host sees all bookings with names', steps: [{ as: 'ingrid', sql: 'select full_name, home, check_in, status from booking_list order by id' }], worked: (r) => r[0].rows.length === 5 },
  { id: 'host-invoices', by: 'ingrid', title: 'The host sees all invoices', steps: [{ as: 'ingrid', sql: 'select id, billed_to, amount from invoices order by id' }], worked: (r) => r[0].rows.length === 3 },
  { id: 'host-messages', by: 'ingrid', title: 'The host reads all messages', steps: [{ as: 'ingrid', sql: 'select sent_by, body from messages order by id' }], worked: (r) => r[0].rows.length === 4 },
  { id: 'host-reply', by: 'ingrid', title: 'The host answers a guest', steps: [{ as: 'ingrid', sql: `insert into messages (guest_id, sent_by, body) values (${REX}, 'host', 'Yes, next to the house.')` },
    { as: 'rex', sql: `select sent_by, body from messages where guest_id = ${REX} order by id` }], worked: (r) => !r[0].error && r[1].rows.at(-1)?.sent_by === 'host' },
  { id: 'host-cancel', by: 'ingrid', title: 'The host cancels a booking', steps: [{ as: 'ingrid', sql: 'select cancel_booking(103)' }], worked: (r) => row(r).cancel_booking === 'cancelled' },
  { id: 'host-codes', by: 'ingrid', title: 'The host sees all door codes', steps: [{ as: 'ingrid', sql: 'select home_id, code from door_codes order by home_id' }], worked: (r) => r[0].rows.length === 3 },
  { id: 'payment', by: 'payment', title: 'A real payment notice marks the booking as paid', steps: [{ notice: { type: 'paid', id: 'real-1', booking: 104, amount: 190 }, signed: true }, { as: 'dora', sql: 'select status from bookings where id = 104' }], worked: (r) => row(r).status === 'paid' },
];
