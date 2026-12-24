import { neon } from '@neondatabase/serverless';

function normalizeDbUrl(raw) {
  return String(raw || '').trim().replace(/^['"]|['"]$/g, '');
}

export function isDbConfigured(env = process.env) {
  try {
    const clean = normalizeDbUrl(env.DATABASE_URL);
    if (!clean) return false;
    const u = new URL(clean);
    return u.protocol === 'postgres:' || u.protocol === 'postgresql:';
  } catch {
    return false;
  }
}

export function getSql(env = process.env) {
  const clean = normalizeDbUrl(env.DATABASE_URL);
  if (!isDbConfigured({ DATABASE_URL: clean })) return null;
  return neon(clean);
}

export async function checkDbHealth(env = process.env) {
  const sql = getSql(env);
  if (!sql) return { configured: false, ok: false };
  try {
    const start = Date.now();
    await sql`select 1 as ok`;
    return { configured: true, ok: true, latencyMs: Date.now() - start };
  } catch {
    return { configured: true, ok: false };
  }
}
