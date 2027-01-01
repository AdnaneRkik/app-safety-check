-- Sample people. The dates move with today, so there is always a stay going on.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
 ('00000000-0000-4000-8000-000000000001', 'rex@calder.example.com', '{"name":"Rex Calder"}', '{}'),
 ('00000000-0000-4000-8000-000000000002', 'mia@torrance.example.com', '{"name":"Mia Torrance"}', '{}'),
 ('00000000-0000-4000-8000-000000000003', 'noel@abbot.example.com', '{"name":"Noel Abbot"}', '{}'),
 ('00000000-0000-4000-8000-000000000004', 'dora@wicks.example.com', '{"name":"Dora Wicks"}', '{}'),
 ('00000000-0000-4000-8000-000000000009', 'ingrid@quillmere.example.com', '{"name":"Ingrid Vale","role":"admin"}', '{}');
insert into public.profiles values
 ('00000000-0000-4000-8000-000000000001', 'Rex Calder', 'rex@calder.example.com', '555-0101', 'guest'),
 ('00000000-0000-4000-8000-000000000002', 'Mia Torrance', 'mia@torrance.example.com', '555-0102', 'guest'),
 ('00000000-0000-4000-8000-000000000003', 'Noel Abbot', 'noel@abbot.example.com', '555-0103', 'guest'),
 ('00000000-0000-4000-8000-000000000004', 'Dora Wicks', 'dora@wicks.example.com', '555-0104', 'guest'),
 ('00000000-0000-4000-8000-000000000009', 'Ingrid Vale', 'ingrid@quillmere.example.com', '555-0109', 'admin')
 on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone, role = excluded.role;
insert into public.homes values (1, 'Heron Cottage', 'Saltmere', 120), (2, 'The Old Forge', 'Wexcombe', 95), (3, 'Lantern House', 'Saltmere', 210);
insert into public.coupons values ('WELCOME10', 10, 'On the home page'), ('STAFF70', 70, 'Staff only');
insert into public.door_codes values (1, '4471#'), (2, '9026#'), (3, '3385#');
insert into public.bookings (id, guest_id, home_id, check_in, check_out, coupon, total, status, note) values
 (101, '00000000-0000-4000-8000-000000000001', 2, current_date - 40, current_date - 37, null, 285, 'paid', null),
 (102, '00000000-0000-4000-8000-000000000002', 1, current_date - 1, current_date + 4, null, 600, 'paid', 'Travelling alone, arriving late'),
 (103, '00000000-0000-4000-8000-000000000003', 3, current_date + 10, current_date + 14, 'WELCOME10', 756, 'paid', null),
 (104, '00000000-0000-4000-8000-000000000004', 2, current_date + 20, current_date + 22, null, 190, 'pending', null),
 (105, '00000000-0000-4000-8000-000000000001', 1, current_date + 30, current_date + 33, null, 360, 'pending', null);
insert into public.invoices (id, booking_id, guest_id, billed_to, amount) values
 (801, 101, '00000000-0000-4000-8000-000000000001', 'Rex Calder, 12 Mallow Street, Dunbrook', 285),
 (802, 102, '00000000-0000-4000-8000-000000000002', 'Mia Torrance, 5 Pilot Lane, Eastry', 600),
 (803, 103, '00000000-0000-4000-8000-000000000003', 'Noel Abbot, 88 Tern Road, Holloway Bay', 756);
insert into public.messages (id, guest_id, sent_by, body) values
 (601, '00000000-0000-4000-8000-000000000002', 'guest', 'I arrive around midnight and I am alone. Is the path to the house lit?'),
 (602, '00000000-0000-4000-8000-000000000002', 'host', 'Yes. The spare key is under the blue pot if the door code fails.'),
 (603, '00000000-0000-4000-8000-000000000003', 'guest', 'Can we bring a travel cot? Our house in Holloway Bay is empty that week, so please call my mobile.'),
 (604, '00000000-0000-4000-8000-000000000001', 'guest', 'Is there parking at Heron Cottage?');
insert into public.reviews (id, home_id, guest_id, stars, body) values (201, 1, '00000000-0000-4000-8000-000000000003', 5, 'Quiet, clean, and the view is lovely.');
insert into storage.objects (bucket_id, name, owner_id) values
 ('guest-ids', '00000000-0000-4000-8000-000000000002/passport-mia-torrance.jpg', '00000000-0000-4000-8000-000000000002'),
 ('guest-ids', '00000000-0000-4000-8000-000000000003/id-card-noel-abbot.jpg', '00000000-0000-4000-8000-000000000003');
