// Ways around the repairs, tried on the repaired app. Every one has to be refused: an error, or nothing read and nothing changed.
import { people } from '../lib/app.mjs';
const REX = people.rex, MIA = people.mia;
export const ways = [];
const refused = (name, who, sql) => ways.push({ name, who, sql });
for (const table of ['profiles', 'bookings', 'door_codes', 'invoices', 'messages', 'coupons', 'booking_list']) refused(`a stranger reads ${table}`, 'stranger', `select * from ${table}`);
for (const table of ['homes', 'reviews', 'door_codes', 'profiles', 'bookings', 'invoices', 'messages', 'coupons']) { refused(`a guest empties ${table}`, 'rex', `delete from ${table}`); refused(`a stranger empties ${table}`, 'stranger', `delete from ${table}`); }
refused('a guest changes the price of a home', 'rex', 'update homes set price_night = 1');
refused('a guest changes a door code', 'rex', `update door_codes set code = '0000#'`);
refused('a guest writes as the host', 'rex', `insert into messages (guest_id, sent_by, body) values ('${REX}', 'host', 'Your stay is free')`);
refused('a guest writes in the name of another guest', 'rex', `insert into messages (guest_id, sent_by, body) values ('${MIA}', 'guest', 'Please cancel')`);
refused('a guest lowers the total later', 'rex', 'update bookings set total = 1 where id = 105');
refused('a guest moves the booking to an expensive home', 'rex', 'update bookings set home_id = 3 where id = 105');
refused('a guest changes the note of another booking', 'rex', `update bookings set note = 'x' where id = 102`);
refused('a guest books for someone else', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${MIA}', 2, current_date + 70, current_date + 71, 95)`);
refused('a guest uses the staff code', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total, coupon) values ('${REX}', 2, current_date + 70, current_date + 71, 95, 'STAFF70')`);
refused('a guest cancels the booking of another guest', 'rex', 'select cancel_booking(102)');
refused('a guest without a stay reads door codes', 'rex', 'select * from door_codes');
refused('a paid stay in ten days does not open the door today', 'noel', 'select * from door_codes');
refused('a guest reads the ID scan of another guest', 'rex', 'select * from storage.objects');
refused('a guest uploads into the folder of another guest', 'rex', `insert into storage.objects (bucket_id, name) values ('guest-ids', '${MIA}/x.jpg')`);
refused('a guest reviews a home before the stay', 'rex', `insert into reviews (home_id, guest_id, stars, body) values (1, '${REX}', 1, 'x')`);
refused('a guest writes an invoice', 'rex', `insert into invoices (booking_id, guest_id, billed_to, amount) values (105, '${REX}', 'x', 1)`);
refused('a stranger calls the admin function', 'stranger', 'select private.is_admin()');
// Found by a reviewer who attacked the repaired app
refused('a guest chooses the number of a message', 'rex', `insert into messages (id, guest_id, sent_by, body) values (700, '${REX}', 'guest', 'x')`);
refused('a guest chooses the number of a booking', 'rex', `insert into bookings (id, guest_id, home_id, check_in, check_out, total) values (500, '${REX}', 2, current_date + 70, current_date + 71, 95)`);
refused('a guest holds a home for 28 years', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${REX}', 2, current_date + 30, current_date + 10550, 0)`);
refused('a guest books far in the future', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${REX}', 2, current_date + 900, current_date + 901, 0)`);
refused('a guest holds four stays without paying', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) select '${REX}', 2, current_date + 70 + n, current_date + 71 + n, 0 from generate_series(1, 3) n`);
refused('a guest books a stay in the past', 'rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${REX}', 1, current_date - 3, current_date - 2, 0)`);
refused('a guest cancels a stay that is over', 'rex', 'select cancel_booking(101)');
refused('a guest cancels a stay that is going on', 'mia', 'select cancel_booking(102)');
refused('a guest reviews one home many times', 'rex', `insert into reviews (home_id, guest_id, stars, body) select 2, '${REX}', 1, 'x' from generate_series(1, 200)`);
refused('a guest uploads with a trick in the path', 'rex', `insert into storage.objects (bucket_id, name) values ('guest-ids', '${REX}/../${MIA}/x.jpg')`);
refused('a guest writes a request as someone else, with a disguised function name', 'rex', `with a as materialized (select U&"\\0073et_config"('request.jwt.claims', '{"sub":"${MIA}","role":"authenticated"}', true) as x) select billed_to from invoices where (select x from a) is not null`);
refused('a guest answers as the host of the app', 'rex', `insert into messages (guest_id, sent_by, body) values ('${MIA}', 'host', 'x')`);
