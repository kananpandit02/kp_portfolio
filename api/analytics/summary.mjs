import { getSql } from '../_lib/db.mjs';
import { clientIp, isRateLimited, json } from '../_lib/http.mjs';

export async function GET(request) {
  if (isRateLimited('analytics-summary', clientIp(request), { limit: 40, windowMs: 60000 })) {
    return json(429, { error: 'Rate limit exceeded.' });
  }
  const sql = getSql();
  if (!sql) return json(503, { error: 'Analytics unavailable.' });
  try {
    const rows = await sql`select public.kp_analytics_summary() as summary`;
    const data = rows[0]?.summary;
    if (!data || !Number.isSafeInteger(data.visitors) || data.visitors < 0) {
      return json(503, { error: 'Analytics unavailable.' });
    }
    return json(200, { visitors: data.visitors });
  } catch {
    return json(503, { error: 'Analytics unavailable.' });
  }
}
