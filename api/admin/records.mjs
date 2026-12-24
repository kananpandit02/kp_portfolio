import { getSql } from '../_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { verifyOwnerAccess } from '../_lib/owner-auth.mjs';

const MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'];
const ENQUIRY_STATUSES = ['new', 'replied', 'won', 'closed'];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the website.' });
  if (isRateLimited('admin-records', clientIp(request), { limit: 40, windowMs: 60000 })) {
    return json(429, { error: 'Too many requests.' });
  }
  const auth = await verifyOwnerAccess(request);
  if (!auth.ok) {
    return json(401, { error: 'Access denied.' });
  }
  const sql = getSql();
  if (!sql) return json(503, { error: 'Database unavailable.' });

  let body;
  try {
    body = await readBoundedJson(request, 4096);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const action = body?.action;
  const table = body?.table;

  try {
    if (action === 'list') {
      if (table === 'messages') {
        const rows = await sql`
          select id, name, email, phone, message, status, email_sent, created_at
          from public.contact_messages
          order by created_at desc
          limit 100
        `;
        return json(200, { ok: true, table, rows });
      }
      if (table === 'enquiries') {
        const rows = await sql`
          select id, reference, source, client_type, services, title, requirements,
                 budget, timeline, name, email, company, phone, status, email_sent, created_at
          from public.enquiries
          order by created_at desc
          limit 100
        `;
        return json(200, { ok: true, table, rows });
      }
      if (table === 'waitlist') {
        const rows = await sql`
          select id, product_slug, email, note, created_at
          from public.product_waitlist
          order by created_at desc
          limit 200
        `;
        return json(200, { ok: true, table, rows });
      }
      if (table === 'kai') {
        const [modes, recent] = await Promise.all([
          sql`
            select mode,
              count(*) filter (where rating = 'up')::int as up,
              count(*) filter (where rating = 'down')::int as down
            from public.kai_feedback
            group by mode
            order by count(*) desc
          `.catch(() => []),
          sql`
            select id, rating, mode, page, created_at
            from public.kai_feedback
            order by created_at desc
            limit 80
          `.catch(() => [])
        ]);
        return json(200, { ok: true, table, modes, rows: recent });
      }
      if (table === 'rag') {
        const [rows, totals] = await Promise.all([
          sql`
            select source_id, url, source_type, chunk_count, updated_at
            from public.rag_sync_state
            order by updated_at desc
            limit 200
          `,
          sql`select count(*)::int as total_chunks from public.kai_documents`
        ]);
        return json(200, { ok: true, table, totalChunks: totals[0]?.total_chunks ?? 0, rows });
      }
      return json(400, { error: 'Invalid table.' });
    }

    if (action === 'updateStatus') {
      const id = typeof body?.id === 'string' ? body.id.trim() : '';
      const status = typeof body?.status === 'string' ? body.status.trim() : '';
      if (!UUID_PATTERN.test(id)) return json(400, { error: 'Invalid record id.' });

      if (table === 'messages') {
        if (!MESSAGE_STATUSES.includes(status)) return json(400, { error: 'Invalid status.' });
        const rows = await sql`
          update public.contact_messages
          set status = ${status}
          where id = ${id}::uuid
          returning id, status
        `;
        if (!rows.length) return json(404, { error: 'Record not found.' });
        return json(200, { ok: true, record: rows[0] });
      }

      if (table === 'enquiries') {
        if (!ENQUIRY_STATUSES.includes(status)) return json(400, { error: 'Invalid status.' });
        const rows = await sql`
          update public.enquiries
          set status = ${status}, updated_at = now()
          where id = ${id}::uuid
          returning id, status
        `;
        if (!rows.length) return json(404, { error: 'Record not found.' });
        return json(200, { ok: true, record: rows[0] });
      }

      return json(400, { error: 'Invalid table.' });
    }

    if (action === 'delete') {
      const id = typeof body?.id === 'string' ? body.id.trim() : '';
      if (!UUID_PATTERN.test(id)) return json(400, { error: 'Invalid record id.' });
      if (table === 'messages') {
        const rows = await sql`delete from public.contact_messages where id = ${id}::uuid returning id`;
        return rows.length ? json(200, { ok: true, id }) : json(404, { error: 'Record not found.' });
      }
      if (table === 'enquiries') {
        const rows = await sql`delete from public.enquiries where id = ${id}::uuid returning id`;
        return rows.length ? json(200, { ok: true, id }) : json(404, { error: 'Record not found.' });
      }
      if (table === 'waitlist') {
        const rows = await sql`delete from public.product_waitlist where id = ${id}::uuid returning id`;
        return rows.length ? json(200, { ok: true, id }) : json(404, { error: 'Record not found.' });
      }
      return json(400, { error: 'Invalid table.' });
    }

    return json(400, { error: 'Invalid action.' });
  } catch {
    return json(503, { error: 'Could not load records.' });
  }
}
