// Runs the booking app's database the way Supabase does: every request gets a role and the claims of the person who sends it.
import { config as openConfig } from '../app/config.before.js';
import { config as repairedConfig } from '../app/config.after.js';
import { paymentNotice as openNotice } from '../app/payment-notice.before.js';
import { paymentNotice as repairedNotice, sign } from '../app/payment-notice.after.js';

export const people = {
  stranger: null,
  rex: '00000000-0000-4000-8000-000000000001',
  mia: '00000000-0000-4000-8000-000000000002',
  noel: '00000000-0000-4000-8000-000000000003',
  dora: '00000000-0000-4000-8000-000000000004',
  ingrid: '00000000-0000-4000-8000-000000000009',
};
const PAYMENT_SECRET = 'sample-payment-secret';

export async function startApp(db, sql, repairs = []) {
  await db.exec(sql.platform); await db.exec(sql.app); await db.exec(sql.seed);
  for (const name of repairs) await db.exec(sql.repairs[name]);
  const has = (part) => repairs.some((name) => name.includes(part));
  const config = has('secret-key') ? repairedConfig : openConfig;
  const validSecretKey = has('secret-key') ? 'sample-secret-key-2' : 'sample-secret-key-1';
  const notice = has('payment-notice') ? repairedNotice : openNotice;

  // One visit: everything in it happens for real, and is undone at the end so the next visit starts fresh.
  async function visit(work) {
    let result;
    await db.transaction(async (tx) => {
      const run = async (role, claims, text, params) => {
        await tx.exec('savepoint request');
        try {
          await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
          await tx.exec(`set local role ${role}`);
          const answers = params ? [await tx.query(text, params)] : await tx.exec(text);
          const last = answers.at(-1) ?? { rows: [] };
          await tx.exec('reset role');
          return { sql: text, rows: last.rows, columns: (last.fields ?? []).map((f) => f.name), changed: last.affectedRows ?? 0 };
        } catch (error) {
          await tx.exec('rollback to savepoint request; reset role');
          return { sql: text, rows: [], columns: [], changed: 0, error: error.message };
        }
      };
      const app = {
        page: config,
        async as(person, text, params) {
          const id = people[person];
          if (!id) return run('anon', { role: 'anon' }, text, params);
          const { rows: [user] } = await tx.query('select email, raw_user_meta_data as user_metadata, raw_app_meta_data as app_metadata from auth.users where id = $1', [id]);
          return run('authenticated', { sub: id, role: 'authenticated', ...user }, text, params);
        },
        async withKey(key, text, params) {
          if (key !== validSecretKey) return { sql: text, rows: [], columns: [], changed: 0, error: key ? 'Invalid API key' : 'There is no secret key in the page' };
          return run('service_role', { role: 'service_role' }, text, params);
        },
        // The public address of a file: it works for anyone as long as the folder is marked as public
        async openPublicFile(name) {
          const { rows } = await tx.query('select o.name as opened from storage.objects o join storage.buckets b on b.id = o.bucket_id where b.public and o.name = $1', [name]);
          return { rows, columns: ['opened'], changed: 0, error: rows.length ? undefined : 'This folder is not public' };
        },
        async signUp(id, email, name) { await tx.query('insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3, $4)', [id, email, JSON.stringify({ name }), '{}']); },
        // Supabase lets every signed-in user change their own user_metadata
        async updateUser(person, data) { await tx.query('update auth.users set raw_user_meta_data = raw_user_meta_data || $1 where id = $2', [JSON.stringify(data), people[person]]); },
        async sendNotice(body, signature) {
          return notice({ body: JSON.stringify(body), signature }, { secret: PAYMENT_SECRET, query: async (text, params) => { const r = await run('service_role', { role: 'service_role' }, text, params); if (r.error) throw new Error(r.error); return r; } });
        },
        signNotice: (body, time) => sign(JSON.stringify(body), PAYMENT_SECRET, time),
      };
      result = await work(app);
      await tx.rollback();
    });
    return result;
  }
  return { visit, db };
}
