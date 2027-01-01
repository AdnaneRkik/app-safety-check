// The report that comes with a check like this one. It is written for the owner of the app; the SQL is there for the developer.
import { stopped, cell, taken } from '../checks/words.mjs';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// A report gets forwarded, so personal details in the proof are shortened.
const shorten = (column, value) => {
  const text = cell(value);
  if (column === 'code') return '•••••';
  if (column === 'file') return `${text.split('/').pop().slice(0, 13)}…`;
  if (column === 'body') return text.split(' ').length > 6 ? `${text.split(' ').slice(0, 6).join(' ')}…` : text;
  return /name|email|phone|billed_to/.test(column) ? `${text.slice(0, 3)}…` : text;
};
const table = (r) => `<div class="scroll"><table><tr>${r.columns.map((c) => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr>${r.rows.slice(0, 3).map((row) => `<tr>${r.columns.map((c) => `<td>${esc(shorten(c, row[c]))}</td>`).join('')}</tr>`).join('')}</table></div>${r.rows.length > 3 ? `<p class="muted">and ${r.rows.length - 3} more</p>` : ''}`;
const who = { stranger: 'Nobody needs an account for this', rex: 'Any guest with an account can do this' };
const order = { critical: 0, high: 1, medium: 2 };

export function report({ attacks, normal, results, proof, repairs, date }) {
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const sorted = [...attacks].sort((a, b) => order[a.level] - order[b.level]);
  const n = (level) => attacks.filter((a) => a.level === level).length;
  const noAccount = attacks.filter((a) => a.by === 'stranger').length;
  const kept = normal.filter((x) => results.normal[x.id].after).length;
  const closed = attacks.filter((a) => !results.attacks[a.id].after).length;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Sample report: safety check of Quillmere Stays | Adnane R. Automations</title><meta name="robots" content="noindex" />
<meta name="description" content="A sample of the report that comes with an app safety check. The app is an example." />
<link rel="icon" type="image/png" href="/assets/favicon.png" /><link rel="stylesheet" href="demo.css?v=1" />
<style>
.page { max-width: 860px; } .panel h3 { font-size: 1.08rem; line-height: 1.35; } .find { margin-bottom: 14px; } .find__top { display: flex; gap: 12px; justify-content: space-between; align-items: flex-start; } .find p { margin: 8px 0 0; } .find dl { margin: 14px 0 0; display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 10px 16px; } .find dt { color: var(--ink-faint); font-size: .9rem; } .find dd { margin: 0; } .find pre { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; } td, th { white-space: nowrap; } .list td, .list th { white-space: normal; } .list td:last-child { white-space: nowrap; }
@media (max-width: 560px) { .find dl { grid-template-columns: minmax(0, 1fr); gap: 4px; } .find dd { margin-bottom: 8px; } }
@media print { .top, .foot, .noprint { display: none; } body { background: #fff; font-size: 13px; } .page { padding: 0; max-width: none; } .panel { border: 0; padding: 0; margin-bottom: 22px; } .find { break-inside: avoid; border-top: 1px solid var(--line); border-radius: 0; padding-top: 14px; } }
</style></head><body>
<header class="top"><div class="top__in"><a class="top__brand" href="https://adnaneautomations.com/">Adnane R. Automations</a><span class="top__side"><a class="top__back" href="./">← Back to the project</a></span></div></header>
<main class="page">
<span class="tag">Sample report. The app is an example with sample guests</span>
<h1>Safety check: Quillmere Stays</h1>
<p class="lead">Checked on ${day}. ${attacks.length} ways in were found, and ${noAccount} of them need no account. After the repair ${closed === attacks.length ? 'none of them works' : `${attacks.length - closed} still work`}, and ${kept} of ${normal.length} normal actions of guests and the host still do.</p>
<section class="panel"><h2>What to know first</h2><ul class="plain">
<li>${n('critical')} findings are critical: private data of guests was open, or a guest could become an admin.</li>
<li>${n('high')} are high: someone could avoid paying, or change and read what belongs to another guest.</li>
<li>${n('medium')} are medium: they cost money or trust, but expose no private data.</li>
<li>The secret key was public, so it was replaced. Still to do today: look in the logs for anyone who read the guest list or the ID scans. If someone did, ask a lawyer whether you have to tell the guests.</li></ul></section>
<section class="panel"><h2>All findings</h2><table class="list"><tr><th>Finding</th><th>Who can do it</th><th>Level</th></tr>${sorted.map((a) => `<tr><td><a href="#${a.id}">${esc(a.title)}</a></td><td>${a.by === 'stranger' ? 'Anyone' : 'Any guest'}</td><td><span class="pill pill--${a.level}">${a.level}</span></td></tr>`).join('')}</table></section>
${sorted.map((a, i) => { const p = proof[a.id], last = taken(a.id, p.before); return `<section class="panel find" id="${a.id}"><div class="find__top"><h3>${i + 1}. ${esc(a.title)}</h3><span class="pill pill--${a.level}">${a.level}</span></div><p>${esc(a.harm)}</p><dl>
<dt>Who</dt><dd>${who[a.by]}</dd>
<dt>Proof</dt><dd>${table(last)}</dd>
<dt>Repair</dt><dd>${esc(a.fixed)}<pre style="margin-top:8px">${esc(repairs[`${String(attacks.indexOf(a) + 1).padStart(2, '0')}-${a.id}`].split('\n').slice(1).join('\n').trim())}</pre></dd>
<dt>Tried again</dt><dd>${((s) => `${esc(s.plain)}${s.answer ? `<br><span class="muted">Database answer: ${esc(s.answer)}</span>` : ''}`)(stopped(a.id, p.after))}</dd></dl></section>`; }).join('\n')}
<section class="panel"><h2>The second look</h2><p style="margin-top:0">After the repair, a second reviewer attacked the repaired app. Nobody could reach the data of another guest or pay less. Four smaller holes were found and closed:</p><ul class="plain"><li>A guest could choose the number of a new booking or message, and so block the next guest.</li><li>A guest could hold a home for years without paying. Now a stay is 28 nights at most, with three unpaid bookings per guest.</li><li>A guest could cancel a stay that was over, and ask for the money back.</li><li>A guest could review one home hundreds of times.</li></ul><p class="muted" style="margin-bottom:0">Still open, for the owner to decide: unpaid bookings should expire after some time, and door codes should change after each stay.</p></section>
<section class="panel"><h2>What still works after the repair</h2><p class="muted" style="margin-top:0">Each of these was done on the repaired app.</p><ul class="plain">${normal.map((x) => `<li>${esc(x.title)}${results.normal[x.id].after ? '' : ' (does not work)'}</li>`).join('')}</ul></section>
<section class="panel"><h2>What was not checked</h2><ul class="plain"><li>The sign-in itself: password rules, reset emails, two-step login.</li><li>The computers of the team, and who has access to the accounts.</li><li>Heavy traffic and attempts to take the site down.</li></ul><p class="muted">A check finds what it looks for. Nobody can promise that an app has no other holes.</p></section>
<p class="noprint row"><a class="btn btn--main" href="https://adnaneautomations.com/#contact">Ask about your app</a><a class="btn" href="./">Try the attacks yourself</a></p>
</main><footer class="foot">Prepared by Adnane Rkik.</footer></body></html>
`;
}
