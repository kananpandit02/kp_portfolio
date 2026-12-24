import defaultAnnouncements from '../../announcements.json' with { type: 'json' };
import { safeHref } from '../../announcements-core.mjs';
import { getSql } from '../_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { verifyOwnerAccess } from '../_lib/owner-auth.mjs';

const ANN_CATEGORIES = ['Business', 'Innovation', 'Career', 'Research', 'Projects', 'Website update', 'General'];
const ANN_PRIORITIES = ['important', 'warning', 'success', 'info'];
const ANN_CHANNELS = ['ticker', 'banner', 'popup', 'center'];
const ANN_PAGES = ['index', 'about', 'education', 'skills', 'projects', 'experience', 'case-studies', 'business', 'contact'];
const ANN_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

function sanitizeAnnouncementsConfig(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Invalid configuration.' };
  const enabled = Boolean(raw.enabled);
  const tickerSpeed = Number.isFinite(Number(raw.tickerSpeed)) ? Math.min(100, Math.max(24, Math.round(Number(raw.tickerSpeed)))) : 42;
  const popupDelayMs = Number.isFinite(Number(raw.popupDelayMs)) ? Math.min(30000, Math.max(3500, Math.round(Number(raw.popupDelayMs)))) : 6000;
  if (!Array.isArray(raw.announcements) || raw.announcements.length > 25) {
    return { error: 'Provide up to 25 announcements.' };
  }
  const seen = new Set();
  const list = [];
  for (const x of raw.announcements) {
    const id = typeof x?.id === 'string' ? x.id.trim().toLowerCase() : '';
    const version = Number.isInteger(x?.version) && x.version >= 1 && x.version <= 9999 ? x.version : 1;
    const category = ANN_CATEGORIES.includes(x?.category) ? x.category : 'General';
    const priority = ANN_PRIORITIES.includes(x?.priority) ? x.priority : 'info';
    const title = typeof x?.title === 'string' ? x.title.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    const message = typeof x?.message === 'string' ? x.message.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    const cta = typeof x?.cta === 'string' ? x.cta.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    const href = typeof x?.href === 'string' ? x.href.trim() : '';
    const channels = [...new Set((Array.isArray(x?.channels) ? x.channels : []).filter(c => ANN_CHANNELS.includes(c)))];
    const pages = [...new Set((Array.isArray(x?.pages) ? x.pages : ['*']).filter(p => p === '*' || ANN_PAGES.includes(p)))];
    const popupPages = [...new Set((Array.isArray(x?.popupPages) ? x.popupPages : ['index']).filter(p => p === '*' || ANN_PAGES.includes(p)))];

    if (!ANN_ID.test(id) || seen.has(id)) return { error: `Invalid or duplicate ID: "${id || 'empty'}".` };
    if (!title || title.length > 120) return { error: `Announcement "${id}" needs a title (1–120 chars).` };
    if (!message || message.length > 450) return { error: `Announcement "${id}" needs a message (1–450 chars).` };
    if (!cta || cta.length > 60) return { error: `Announcement "${id}" needs a button label (1–60 chars).` };
    if (!safeHref(href)) return { error: `Announcement "${id}" has an unsafe link "${href}". Use e.g. business.html#enquiry.` };
    if (!channels.length) return { error: `Announcement "${id}" needs at least one channel.` };
    if (!pages.length) return { error: `Announcement "${id}" needs at least one page.` };
    seen.add(id);
    list.push({
      id,
      version,
      category,
      priority,
      title,
      message,
      cta,
      href,
      start: null,
      end: null,
      pages,
      popupPages: popupPages.length ? popupPages : ['index'],
      channels
    });
  }
  return { config: { enabled, tickerSpeed, popupDelayMs, announcements: list } };
}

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
    body = await readBoundedJson(request, 32768);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const action = body?.action;
  const table = body?.table;

  try {
    if (action === 'getAnnouncements') {
      const rows = await sql`select value, updated_at from public.site_settings where key = 'announcements' limit 1`;
      return json(200, {
        ok: true,
        config: rows[0]?.value || defaultAnnouncements,
        updatedAt: rows[0]?.updated_at || null
      });
    }

    if (action === 'saveAnnouncements') {
      const { config, error } = sanitizeAnnouncementsConfig(body?.config);
      if (error) return json(400, { error });
      await sql`
        insert into public.site_settings (key, value, updated_at)
        values ('announcements', ${JSON.stringify(config)}::jsonb, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `;
      return json(200, { ok: true, config, updatedAt: new Date().toISOString() });
    }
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
