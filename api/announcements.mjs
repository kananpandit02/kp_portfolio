import defaultConfig from '../announcements.json' with { type: 'json' };
import { normalizeConfig } from '../announcements-core.mjs';
import { getSql } from './_lib/db.mjs';

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=60',
  'X-Content-Type-Options': 'nosniff'
};

export async function GET() {
  const sql = getSql();
  if (!sql) {
    return Response.json(defaultConfig, { headers: HEADERS });
  }
  try {
    const rows = await sql`select value from public.site_settings where key = 'announcements' limit 1`;
    const candidate = rows[0]?.value;
    if (!candidate || typeof candidate !== 'object') {
      return Response.json(defaultConfig, { headers: HEADERS });
    }
    // Validate strictly before serving publicly; disabled configs are still respected.
    if (candidate.enabled === false) {
      return Response.json({ ...candidate, enabled: false }, { headers: HEADERS });
    }
    const normalized = normalizeConfig(candidate);
    if (!normalized.enabled) {
      return Response.json(defaultConfig, { headers: HEADERS });
    }
    return Response.json(candidate, { headers: HEADERS });
  } catch {
    return Response.json(defaultConfig, { headers: HEADERS });
  }
}
