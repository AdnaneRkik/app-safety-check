import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { loadSql } from './files.mjs';
import { startApp } from './app.mjs';
export const sql = loadSql();
export const repairNames = Object.keys(sql.repairs);
export const open = async (repairs) => startApp(new PGlite({ extensions: { btree_gist } }), sql, repairs);
export async function supabaseCheck(app) {
  return app.db.transaction(async (tx) => { const { rows } = (await tx.exec(sql.lints)).at(-1); await tx.rollback(); return rows.filter((r) => r.categories.includes('SECURITY')); });
}
