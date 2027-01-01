import test from 'node:test';
import assert from 'node:assert/strict';
import { open, repairNames, supabaseCheck } from '../lib/node-db.mjs';
import { people } from '../lib/app.mjs';
import { play } from '../checks/run.mjs';
import { attacks } from '../checks/attacks.mjs';
import { normal } from '../checks/normal.mjs';
import { ways } from '../checks/ways-around.mjs';
import { pointsAt } from '../checks/supabase-check.mjs';

const before = await open([]), after = await open(repairNames);
const names = async (app, list) => { const out = []; for (const item of list) if ((await play(app, item)).worked) out.push(item.id); return out; };
const all = (list) => list.map((x) => x.id);

test('there is one repair for each attack, in the same order, and one for the second look', () => assert.deepEqual(repairNames.slice(0, -1).map((n) => n.slice(3)), all(attacks)));
test('before the repair every attack works', async () => assert.deepEqual(await names(before, attacks), all(attacks)));
test('after the repair no attack works', async () => assert.deepEqual(await names(after, attacks), []));
test('every normal action works before the repair', async () => assert.deepEqual(await names(before, normal), all(normal)));
test('every normal action still works after the repair', async () => assert.deepEqual(await names(after, normal), all(normal)));

test('each repair is needed: leave one out and exactly its own attack works again', async () => {
  for (const left of repairNames.slice(0, -1)) {
    const app = await open(repairNames.filter((n) => n !== left));
    assert.deepEqual(await names(app, attacks), [left.slice(3)], left);
    await app.db.close();
  }
});

test('Supabase\'s own check points at 7 of the 15 holes', async () => {
  const found = await supabaseCheck(before);
  assert.deepEqual(attacks.filter((a) => found.some(pointsAt[a.id])).map((a) => a.id), ['messages', 'booking-list', 'id-scans', 'cancel', 'admins', 'invoice-number', 'reviews']);
  assert.deepEqual((await supabaseCheck(after)).map((f) => `${f.name} ${f.metadata.name}`), ['rls_enabled_no_policy coupons', 'authenticated_security_definer_function_executable cancel_booking']);
});

const REX = people.rex;
for (const { name, who, sql } of ways) test(`refused: ${name}`, () => after.visit(async (app) => { const r = await app.as(who, sql); assert.ok(r.error || (r.rows.length === 0 && r.changed === 0), JSON.stringify(r)); }));

test('a new booking that claims to be paid is stored as pending', () => after.visit(async (app) => {
  const r = await app.as('rex', `insert into bookings (guest_id, home_id, check_in, check_out, total, status) values ('${REX}', 2, current_date + 70, current_date + 72, 0, 'paid') returning total, status`);
  assert.deepEqual(r.rows, [{ total: '190.00', status: 'pending' }]);
}));
test('a new account gets a guest profile and can book', () => after.visit(async (app) => {
  people.nina = '00000000-0000-4000-8000-000000000077';
  try {
    await app.signUp(people.nina, 'nina@example.com', 'Nina Holt');
    assert.deepEqual((await app.as('nina', 'select full_name from profiles')).rows, [{ full_name: 'Nina Holt' }]);
    const r = await app.as('nina', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${people.nina}', 2, current_date + 90, current_date + 92, 0) returning total, status`);
    assert.deepEqual(r.rows, [{ total: '190.00', status: 'pending' }], r.error);
  } finally { delete people.nina; }
}));
test('a cancelled booking frees the nights, and leaves no door code', () => after.visit(async (app) => {
  await app.as('ingrid', 'select cancel_booking(102)');
  assert.equal((await app.as('mia', 'select * from door_codes')).rows.length, 0);
  assert.equal((await app.as('rex', `insert into bookings (guest_id, home_id, check_in, check_out, total) values ('${REX}', 1, current_date, current_date + 2, 0) returning id`)).rows.length, 1);
}));
test('payment notices: replayed, changed, too old, wrong amount', () => after.visit(async (app) => {
  const status = async () => (await app.as('dora', 'select status from bookings where id = 104')).rows[0].status;
  const notice = { type: 'paid', id: 'n1', booking: 104, amount: 190 };
  const old = Math.floor(Date.now() / 1000) - 3600;
  assert.equal((await app.sendNotice(notice, await app.signNotice(notice, old))).status, 400);
  assert.equal((await app.sendNotice({ ...notice, booking: 105 }, await app.signNotice(notice))).status, 400);
  for (const junk of [null, undefined, '', 't=1', 'v1=zz,t=1', 'x', `t=${Math.floor(Date.now() / 1000)},v1=`]) assert.equal((await app.sendNotice(notice, junk)).status, 400, junk);
  const small = { type: 'paid', id: 'n2', booking: 104, amount: 1 };
  await app.sendNotice(small, await app.signNotice(small));
  assert.equal(await status(), 'pending');
  await app.sendNotice(notice, await app.signNotice(notice));
  assert.equal(await status(), 'paid');
  assert.match((await app.sendNotice(notice, await app.signNotice(notice))).text, /No booking changed/);
}));
test('a payment that failed changes nothing, and money for a cancelled booking is kept for a person', () => after.visit(async (app) => {
  const status = async () => (await app.as('dora', 'select status from bookings where id = 104')).rows[0].status;
  const failed = { type: 'payment_failed', id: 'f1', booking: 104, amount: 190 }, late = { type: 'paid', id: 'l1', booking: 104, amount: 190 };
  await app.sendNotice(failed, await app.signNotice(failed));
  assert.equal(await status(), 'pending');
  await app.as('dora', 'select cancel_booking(104)');
  await app.sendNotice(late, await app.signNotice(late));
  assert.equal(await status(), 'cancelled');
  assert.deepEqual((await app.withKey('sample-secret-key-2', 'select id, result from private.payment_notices')).rows, [{ id: 'l1', result: 'look at this' }]);
}));
