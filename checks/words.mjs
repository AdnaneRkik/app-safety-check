// Turns answers from the database into plain sentences.
const money = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const plain = {
  messages: 'A stranger gets nothing.', 'booking-list': 'A stranger gets nothing.', 'door-codes': 'A stranger gets nothing.', coupons: 'A stranger gets nothing.',
  'id-scans': 'The list is empty, and the address of a file no longer opens.', cancel: 'The booking stays as it is.', 'secret-key': 'The old key no longer opens anything.',
  'own-role': 'Rex stays a guest and sees only the bookings of Rex.', admins: 'Rex gets the invoice of Rex, and no other.', 'invoice-number': 'The invoice of the other guest does not open.',
  price: (r) => (r.rows[0] ? `The booking is made at ${money(r.rows[0].total)}, not at $1.` : 'The booking is not made.'),
  paid: 'The booking stays unpaid.', reviews: 'The review is not saved.', 'double-booking': 'The second booking is not saved.', 'payment-notice': 'The fake notice is ignored.',
};
// Only for attacks that did not work: what that means, and what the database really said.
export function stopped(id, results) {
  const last = results.at(-1), error = results.find((r) => r.error)?.error, text = plain[id];
  return { plain: typeof text === 'function' ? text(last) : text, answer: error ?? (last.columns.includes('text') ? last.rows[0]?.text : last.rows.length ? null : 'no rows') };
}
export function cell(value) {
  if (value === null || value === undefined) return '';
  const date = value instanceof Date ? value : /^\d{4}-\d\d-\d\dT/.test(value) ? new Date(value) : null;
  if (date) return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return String(value);
}
// The answer that shows best what got out: normally the last one, for the ID scans the list of files.
export const taken = (id, results) => (id === 'id-scans' && results[0].rows.length ? results[0] : results.at(-1));
