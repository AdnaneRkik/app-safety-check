import { attacks } from './checks/attacks.js';
import { normal } from './checks/normal.js';
import { play } from './checks/run.js';
import { stopped, cell, taken } from './checks/words.js';

const $ = (id) => document.getElementById(id);
const el = (tag, text, className) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (className) e.className = className; return e; };
const state = (text) => { $('state').textContent = text; };

// ---- the database, loaded on the first click
let loading;
const apps = () => (loading ??= start().catch((error) => { loading = null; $('load').hidden = true; throw error; }));

async function start() {
  const bar = $('load').firstElementChild, sizes = { 'pglite.wasm.gz.bin': 3379618, 'pglite.data.gz.bin': 1873162 }, got = {};
  $('load').hidden = false; state('Loading the database…');
  const unpack = async (name) => {
    const answer = await fetch(`pglite/${name}`); if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    const total = Object.values(sizes).reduce((a, b) => a + b);
    const counted = answer.body.pipeThrough(new TransformStream({ transform(part, out) { got[name] = (got[name] ?? 0) + part.byteLength; bar.style.width = `${Math.min(100, Object.values(got).reduce((a, b) => a + b) / total * 100)}%`; out.enqueue(part); } }));
    return new Response(counted.pipeThrough(new DecompressionStream('gzip'))).blob();
  };
  const [wasm, data, sql, { PGlite }, { btree_gist }, { startApp }] = await Promise.all([unpack('pglite.wasm.gz.bin'), unpack('pglite.data.gz.bin'),
    fetch('db.json').then((r) => r.json()), import('./pglite/index.js'), import('./pglite/contrib/btree_gist.js'), import('./lib/app.js')]);
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(await wasm.arrayBuffer()), fetch('pglite/initdb.wasm').then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b))]);
  const make = (repairs) => startApp(new PGlite({ pgliteWasmModule, initdbWasmModule, fsBundle: data, extensions: { btree_gist } }), sql, repairs);
  state('Starting the open version…'); const before = await make([]);
  state('Starting the repaired version…'); const after = await make(Object.keys(sql.repairs));
  $('load').hidden = true; state('The database is running in this page.');
  return { before, after };
}
const sorry = (error) => `The database could not start in this browser (${error.message}). The report shows the same results.`;
const failed = (error) => { console.error(error); state(sorry(error)); };

// ---- show an answer
function table(result, most = 5) {
  const box = el('div', null, 'scroll'), t = el('table'), head = el('tr');
  for (const c of result.columns) head.append(el('th', c.replace(/_/g, ' ')));
  t.append(head);
  for (const row of result.rows.slice(0, most)) { const tr = el('tr'); for (const c of result.columns) tr.append(el('td', cell(row[c]))); t.append(tr); }
  box.append(t);
  if (result.rows.length > most) box.append(el('p', `and ${result.rows.length - most} more`));
  return box;
}
function side(good, title, ...content) { const s = el('div', null, `side side--${good ? 'out' : 'in'}`); s.append(el('h5', title), ...content); return s; }

function closed(id, results) { const s = stopped(id, results), p = [el('p', s.plain)]; if (s.answer) p.push(el('small', `Database answer: ${s.answer}`)); return p; }

async function runAttack(attack) {
  const { before, after } = await apps();
  const [b, a] = [await play(before, attack), await play(after, attack)];
  const box = document.querySelector(`[data-attack="${attack.id}"] .two`);
  const show = (r) => table(taken(attack.id, r.results));
  box.replaceChildren(
    b.worked ? side(false, 'Before the repair: it works', show(b)) : side(true, 'Before the repair: stopped', ...closed(attack.id, b.results)),
    a.worked ? side(false, 'After the repair: it works', show(a)) : side(true, 'After the repair: stopped', ...closed(attack.id, a.results)));
  box.hidden = false;
  return { before: b.worked, after: a.worked };
}

const busy = async (button, work) => {
  if (document.body.dataset.busy) return;
  document.body.dataset.busy = '1'; button.setAttribute('aria-disabled', 'true');
  try { await work(); } catch (error) { failed(error); } finally { delete document.body.dataset.busy; button.removeAttribute('aria-disabled'); }
};
for (const attack of attacks) {
  const button = document.querySelector(`[data-attack="${attack.id}"] button`);
  button.addEventListener('click', () => busy(button, async () => { const text = button.textContent; button.textContent = 'Running…'; const box = document.querySelector(`[data-attack="${attack.id}"] .two`); if (box.hidden) { box.replaceChildren(el('p', loading ? 'Running…' : 'Starting the database, a few seconds…', 'muted')); box.hidden = false; } try { await runAttack(attack); } catch (error) { box.replaceChildren(el('p', sorry(error), 'muted')); throw error; } finally { button.textContent = text; } }));
}
$('all').addEventListener('click', () => busy($('all'), async () => {
  let before = 0, after = 0, done = 0;
  await apps();
  for (const attack of attacks) { state(`Attack ${++done} of ${attacks.length}: ${attack.title}`); const r = await runAttack(attack); before += r.before; after += r.after; }
  state(`Done just now in your browser: ${before} of ${attacks.length} attacks got into the open version, ${after} into the repaired one. The answers are in the list below.`);
}));

// ---- normal actions
$('run-normal').addEventListener('click', () => busy($('run-normal'), async () => {
  $('normal-state').textContent = 'Running…';
  try {
    const { after } = await apps(); let works = 0;
    for (const item of normal) { const { worked } = await play(after, item); works += worked; document.querySelector(`[data-normal="${item.id}"]`).classList.toggle('no', !worked); }
    $('normal-state').textContent = `${works} of ${normal.length} worked just now.`;
  } catch (error) { $('normal-state').textContent = 'The database could not start in this browser.'; throw error; }
}));

// ---- your own request
const examples = {
  'Read all guests': 'select * from booking_list',
  'Read the messages of everyone': 'select * from messages',
  'Get a door code': 'select * from door_codes',
  'Lower a price': 'update bookings set total = 1 where id = 105',
  'Write as the host': `insert into messages (guest_id, sent_by, body)\nvalues ('00000000-0000-4000-8000-000000000001', 'host', 'Your stay is free')`,
  'Cancel the booking of Mia': 'select cancel_booking(102)',
};
for (const [name, text] of Object.entries(examples)) $('example').append(new Option(name, text));
$('example').addEventListener('change', () => { if ($('example').value) $('sql').value = $('example').value; $('example').value = ''; });
$('run-sql').addEventListener('click', () => busy($('run-sql'), async () => {
  const box = $('answer'), text = $('sql').value.trim().replace(/;\s*$/, '');
  const say = (good, title, ...content) => { const s = side(good, title, ...content); s.style.marginTop = '14px'; box.replaceChildren(s); };
  if (!text) return box.replaceChildren(el('p', 'Write a request first, or pick an example.', 'muted'));
  if (!/^\s*(select|insert|update|delete|with)\b/i.test(text)) return say(true, 'Not sent', el('p', 'This box understands requests in SQL that read, add, change or delete rows. Pick an example to start.'));
  // An app's visitors reach the tables and functions, not the settings of the server. Same here.
  if (/\b(set_config|current_setting|pg_\w+|lo_\w+|dblink\w*|query_to_xml\w*)\b/i.test(text)) return say(true, 'Not sent', el('p', 'Through the app you can only read, add, change and delete rows, and call the functions of the app. Settings of the server are out of reach.'));
  box.replaceChildren(el('p', 'Sending…', 'muted'));
  try {
    const app = (await apps())[$('version').value];
    const r = await app.visit((v) => v.as($('who').value, text, []));
    if (r.error) say(true, 'Refused', el('p', `The database says: ${r.error}.`));
    else if (r.rows.length) { const s = el('div'); s.append(table(r, 20)); say($('version').value === 'after', `${r.rows.length} ${r.rows.length === 1 ? 'row' : 'rows'} came back`, s); }
    else if (!r.changed && /^\s*(update|delete)/i.test(text)) say(true, 'Nothing changed', el('p', 'This person is not allowed to change or delete these rows.'));
    else say(true, r.changed ? `${r.changed} ${r.changed === 1 ? 'row' : 'rows'} changed` : 'Nothing', el('p', r.changed ? 'The change is undone after your request, so the next one starts fresh.' : 'No rows. For this person they do not exist.'));
  } catch (error) { box.replaceChildren(el('p', sorry(error), 'muted')); throw error; }
}));
