import { getSql } from '../_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { verifyOwnerAccess } from '../_lib/owner-auth.mjs';

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the website.' });
  if (isRateLimited('analytics-admin', clientIp(request), { limit: 15, windowMs: 60000 })) {
    return json(429, { error: 'Too many requests.' });
  }
  const auth = await verifyOwnerAccess(request);
  if (!auth.ok) {
    return json(401, { error: 'Access denied.' });
  }
  const sql = getSql();
  if (!sql) return json(503, { error: 'Analytics unavailable.' });

  let range;
  try {
    const body = await readBoundedJson(request, 4096);
    range = body?.days;
    if (![0, 1, 7, 30].includes(range) || Object.keys(body).length !== 1) {
      return json(400, { error: 'Invalid range.' });
    }
  } catch {
    return json(400, { error: 'Invalid range.' });
  }

  try {
    const [reportRows, countsRows, kaiModesRows] = await Promise.all([
      sql`select public.kp_analytics_report(${range}) as report`,
      sql`select
        (select count(*)::int from public.contact_messages where status = 'new') as new_messages,
        (select count(*)::int from public.contact_messages) as total_messages,
        (select count(*)::int from public.enquiries where status = 'new') as new_enquiries,
        (select count(*)::int from public.enquiries) as total_enquiries,
        (select count(*)::int from public.rag_sync_state) as rag_sources,
        (select count(*)::int from public.kai_documents) as rag_chunks,
        (select count(*)::int from public.product_waitlist) as waitlist_count,
        (select count(*)::int from public.kai_feedback where rating = 'up') as kai_up,
        (select count(*)::int from public.kai_feedback where rating = 'down') as kai_down
      `.catch(() => [{
        new_messages: 0, total_messages: 0,
        new_enquiries: 0, total_enquiries: 0,
        rag_sources: 0, rag_chunks: 0,
        waitlist_count: 0, kai_up: 0, kai_down: 0
      }]),
      sql`
        select mode,
          count(*) filter (where rating = 'up')::int as up,
          count(*) filter (where rating = 'down')::int as down
        from public.kai_feedback
        group by mode
        order by count(*) desc
      `.catch(() => [])
    ]);
    const report = reportRows[0]?.report;
    if (!report || typeof report !== 'object' || !Array.isArray(report.daily) || !report.totals) {
      return json(503, { error: 'Analytics unavailable.' });
    }
    return json(200, {
      ...report,
      authMethod: auth.method,
      ownerSummary: countsRows[0] || {},
      kaiByMode: Array.isArray(kaiModesRows) ? kaiModesRows : []
    });
  } catch {
    return json(503, { error: 'Analytics unavailable.' });
  }
}
