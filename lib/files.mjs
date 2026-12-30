import { readFileSync, readdirSync } from 'node:fs';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
export function loadSql() {
  const names = readdirSync(new URL('../db/repairs/', import.meta.url)).filter((n) => n.endsWith('.sql')).sort();
  return { platform: read('db/platform.sql'), app: read('db/app.sql'), seed: read('db/seed.sql'), lints: read('db/supabase-lints.sql'),
    repairs: Object.fromEntries(names.map((n) => [n.replace('.sql', ''), read(`db/repairs/${n}`)])) };
}
