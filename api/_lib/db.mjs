import { neon } from '@neondatabase/serverless';

export function isDbConfigured(env = process.env) {
  try {
    if (!env.DATABASE_URL) return false;
    const u = new URL(env.DATABASE_URL);
    return u.protocol === 'postgres:' || u.protocol === 'postgresql:';
  } catch {
    return false;
  }
}

export function getSql(env = process.env) {
  if (!isDbConfigured(env)) return null;
  return neon(env.DATABASE_URL);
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
