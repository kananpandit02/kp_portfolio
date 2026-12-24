import defaultConfig from '../announcements.json' with { type: 'json' };
import { normalizeConfig } from '../announcements-core.mjs';
import { getSql } from './_lib/db.mjs';

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=60',
  'X-Content-Type-Options': 'nosniff'
};

const DEFAULT_CONTROLS = {
  availability: { visible: true, text: 'Open to AI/ML & Generative AI opportunities', tone: 'emerald' },
  kai: { enabled: true, model: 'openrouter/free' },
  links: { resume: '', github: '', linkedin: '' },
  products: {}
};

export async function GET(request) {
  const url = request?.url ? new URL(request.url) : null;
  const isControls = url?.searchParams.get('type') === 'controls';
  const sql = getSql();

  if (isControls) {
    if (!sql) return Response.json(DEFAULT_CONTROLS, { headers: HEADERS });
    try {
      const rows = await sql`select value from public.site_settings where key = 'site_controls' limit 1`;
      const val = rows[0]?.value;
      return Response.json(val && typeof val === 'object' ? { ...DEFAULT_CONTROLS, ...val } : DEFAULT_CONTROLS, { headers: HEADERS });
    } catch {
      return Response.json(DEFAULT_CONTROLS, { headers: HEADERS });
    }
  }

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
