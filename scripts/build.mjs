// Runs every attack and every normal action on both versions, writes down what happened, and prepares the files of the page.
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { open, repairNames, sql, supabaseCheck } from '../lib/node-db.mjs';
import { play } from '../checks/run.mjs';
import { attacks } from '../checks/attacks.mjs';
import { normal } from '../checks/normal.mjs';
import { pointsAt } from '../checks/supabase-check.mjs';
import { ways } from '../checks/ways-around.mjs';
import { report } from './report.mjs';

const root = new URL('../', import.meta.url), out = (p) => new URL(`public/${p}`, root);
const before = await open([]), after = await open(repairNames), notes = await supabaseCheck(before);
const results = { date: new Date().toISOString().slice(0, 10), attacks: {}, normal: {} }, proof = {};
for (const a of attacks) {
  const [b, r] = [await play(before, a), await play(after, a)]; proof[a.id] = { before: b.results, after: r.results };
  results.attacks[a.id] = { before: b.worked, after: r.worked, supabaseCheck: notes.some(pointsAt[a.id]) };
}
for (const n of normal) results.normal[n.id] = { before: (await play(before, n)).worked, after: (await play(after, n)).worked };

for (const d of ['app', 'checks', 'lib', 'pglite/contrib']) mkdirSync(out(d), { recursive: true });
const copy = (from, to) => writeFileSync(out(to), readFileSync(new URL(from, root), 'utf8').replace(/\.mjs'/g, `.js'`));
for (const f of readdirSync(new URL('app/', root))) copy(`app/${f}`, `app/${f}`);
for (const f of ['attacks', 'normal', 'run', 'words']) copy(`checks/${f}.mjs`, `checks/${f}.js`);
copy('lib/app.mjs', 'lib/app.js');
const { lints, ...rest } = sql;
writeFileSync(out('db.json'), JSON.stringify(rest));
writeFileSync(out('results.json'), JSON.stringify(results, null, 1) + '\n');

// The database itself (PGlite, Postgres in the browser). The two large files are packed, the page unpacks them.
const pg = new URL('node_modules/@electric-sql/pglite/', root), dist = new URL('dist/', pg);
for (const f of readdirSync(dist).filter((f) => /^(index|chunk-\w+)\.js$/.test(f))) writeFileSync(out(`pglite/${f}`), readFileSync(new URL(f, dist), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m, ''));
writeFileSync(out('pglite/contrib/btree_gist.js'), readFileSync(new URL('contrib/btree_gist.js', dist), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m, ''));
for (const f of ['initdb.wasm', 'btree_gist.tar.gz']) cpSync(new URL(f, dist), out(`pglite/${f}`));
for (const f of ['pglite.wasm', 'pglite.data']) writeFileSync(out(`pglite/${f}.gz.bin`), gzipSync(readFileSync(new URL(f, dist)), { level: 9 }));
cpSync(new URL('LICENSE', pg), out('pglite/LICENSE'));

writeFileSync(out('report.html'), report({ attacks, normal, results, proof, repairs: sql.repairs, date: results.date }));

// The page: the results are written into it, so it says something before any script runs.
const count = (list, key) => Object.values(list).filter((x) => x[key]).length;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stepText = (step) => step.sql ?? (step.updateUser ? `-- change your own account settings\nauth.updateUser({ data: ${JSON.stringify(step.updateUser)} })` : step.notice ? `POST /payment-notice\n${JSON.stringify(step.notice)}` : step.openFile ? `-- open the public address of a file\nGET /storage/guest-ids/${step.openFile}` : '-- read config.js, which every visitor downloads');
const attackHtml = (a, i) => `<article class="a" data-attack="${a.id}"><div class="a__top"><div><h4>${esc(a.title)}</h4><p>${esc(a.harm)}</p></div><button class="btn" type="button" aria-label="Try it: ${esc(a.title)}">Try it</button></div><div class="two" aria-live="polite" hidden></div><details class="more"><summary>The attack and the repair</summary><h5>What is sent</h5><pre>${esc(a.steps.map(stepText).join('\n\n'))}</pre><h5>${esc(a.fixed)}</h5><pre>${esc(sql.repairs[repairNames[i]].split('\n').slice(1).join('\n').trim())}</pre></details></article>`;
const listFor = (who) => attacks.map((a, i) => (a.by === who ? attackHtml(a, i) : '')).join('');
const fill = { total: attacks.length, normalTotal: normal.length, open: count(results.attacks, 'before'), left: count(results.attacks, 'after'), stopped: attacks.length - count(results.attacks, 'after'),
  keptBefore: count(results.normal, 'before'), kept: count(results.normal, 'after'), seen: count(results.attacks, 'supabaseCheck'), extra: ways.length,
  strangerList: listFor('stranger'), rexList: listFor('rex'), normalList: normal.map((n) => `<li data-normal="${n.id}">${esc(n.title)}</li>`).join(''),
  seenRows: attacks.map((a) => `<tr><td>${esc(a.title)}</td><td>${results.attacks[a.id].supabaseCheck ? 'Points at it' : 'Silent'}</td><td>Gets in</td></tr>`).join('') };
writeFileSync(out('index.html'), readFileSync(new URL('scripts/page.html', root), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]));
cpSync(new URL('scripts/page.js', root), out('page.js'));
console.log(`attacks that work: ${count(results.attacks, 'before')} before, ${count(results.attacks, 'after')} after, of ${attacks.length}`);
console.log(`normal actions that work: ${count(results.normal, 'before')} before, ${count(results.normal, 'after')} after, of ${normal.length}`);
console.log(`Supabase's own check points at ${count(results.attacks, 'supabaseCheck')} of the ${attacks.length} holes`);
process.exit(0);
