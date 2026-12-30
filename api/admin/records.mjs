import defaultAnnouncements from '../../announcements.json' with { type: 'json' };
import { safeHref, PAGES as ANN_PAGES } from '../../announcements-core.mjs';
import { defaults, validateGreetings } from '../../greetings-core.mjs';
import {extras,targetOK} from '../../notice-model.mjs';
import { getSql } from '../_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { verifyOwnerAccess } from '../_lib/owner-auth.mjs';

const ANN_CATEGORIES = ['Business', 'Innovation', 'Career', 'Research', 'Projects', 'Website update', 'General'];
const ANN_PRIORITIES = ['important', 'warning', 'success', 'info'];
const ANN_CHANNELS = ['ticker', 'banner', 'popup', 'center'];
const ANN_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

const CONTROL_TONES = ['emerald', 'amber', 'violet'];
const CONTROL_MODELS = ['openrouter/free', 'nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free'];
const PRODUCT_STATUSES = ['soon', 'beta', 'live'];
const DEFAULT_SITE_CONTROLS = {
  availability: { visible: true, text: 'Open to AI/ML & Generative AI opportunities', tone: 'emerald' },
  kai: { enabled: true, model: 'openrouter/free' },
  links: { resume: '', github: '', linkedin: '' },
  upiSupport: { enabled: true, upiId: 'kananpandit@upi', payeeName: 'Kanan Pandit', amount: '', note: 'Support KP Daily Tools' },
  products: {}
};
const safeOptUrl = v => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return '';
  if (s.length > 300) return null;
  if (/^https:\/\/[^\s<>]+$/i.test(s)) return s;
  if (/^[a-z0-9._/-]+\.pdf$/i.test(s)) return s;
  return null;
};

const NOTICE_CATEGORIES = ['Admission', 'Exam', 'Scholarship', 'Govt Portal', 'General'];
const NOTICE_STATUSES = ['active', 'upcoming', 'closing', 'closed'];
const DEFAULT_DAILY_NOTICES = {
  enabled: true,
  notices: [
    {
      id: 'admission-dec-24',
      category: 'Admission',
      status: 'active',
      startLabel: 'From 24 Dec',
      endLabel: 'Open',
      title: 'College Admission & Form Fill Assistance',
      details: 'Need help filling online admission forms, resizing photos/signatures to exact KB, merging mark-sheet PDFs, or completing application fee payments?',
      cta: 'Request Form-Fill Help',
      href: 'contact.html#contact'
    }
  ]
};

function sanitizeDailyNotices(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Invalid notices.' };
  const enabled = raw.enabled !== false;
  if (!Array.isArray(raw.notices) || raw.notices.length > 30) return { error: 'Provide up to 30 notices.' };
  const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  const seen = new Set();
  const list = [];
  for (const x of raw.notices) {
    const id = clean(x?.id).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id) || seen.has(id)) return { error: `Invalid or duplicate notice ID "${id}".` };
    seen.add(id);
    const title = clean(x?.title).slice(0, 140);
    const details = clean(x?.details).slice(0, 400);
    const startLabel = clean(x?.startLabel || 'Today').slice(0, 40);
    const endLabel = clean(x?.endLabel || 'Open').slice(0, 40);
    const cta = clean(x?.cta || 'Request Assistance').slice(0, 60);
    const titleBn = clean(x?.titleBn).slice(0, 180);
    const detailsBn = clean(x?.detailsBn).slice(0, 480);
    const startLabelBn = clean(x?.startLabelBn).slice(0, 50);
    const endLabelBn = clean(x?.endLabelBn).slice(0, 50);
    const ctaBn = clean(x?.ctaBn).slice(0, 70);
    const titleHi = clean(x?.titleHi).slice(0, 180);
    const detailsHi = clean(x?.detailsHi).slice(0, 480);
    const startLabelHi = clean(x?.startLabelHi).slice(0, 50);
    const endLabelHi = clean(x?.endLabelHi).slice(0, 50);
    const ctaHi = clean(x?.ctaHi).slice(0, 70);
    const href = clean(x?.href || 'contact.html#contact');
    const category = NOTICE_CATEGORIES.includes(x?.category) ? x.category : 'General';
    const status = NOTICE_STATUSES.includes(x?.status) ? x.status : 'active';
    if (!title || !details) return { error: `Notice "${id}" needs a title and details.` };
    if (!safeHref(href)) return { error: `Notice "${id}" has an unsafe link "${href}".` };
    list.push({
      id, category, status, startLabel, endLabel, title, details, cta, href,
      ...(titleBn ? { titleBn } : {}),
      ...(detailsBn ? { detailsBn } : {}),
      ...(startLabelBn ? { startLabelBn } : {}),
      ...(endLabelBn ? { endLabelBn } : {}),
      ...(ctaBn ? { ctaBn } : {}),
      ...(titleHi ? { titleHi } : {}),
      ...(detailsHi ? { detailsHi } : {}),
      ...(startLabelHi ? { startLabelHi } : {}),
      ...(endLabelHi ? { endLabelHi } : {}),
      ...(ctaHi ? { ctaHi } : {})
    });
  }
  return { config: { enabled, notices: list } };
}

function sanitizeSiteControls(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Invalid controls.' };
  const avail = raw.availability || {};
  const text = typeof avail.text === 'string' ? avail.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : DEFAULT_SITE_CONTROLS.availability.text;
  const tone = CONTROL_TONES.includes(avail.tone) ? avail.tone : 'emerald';
  const kai = raw.kai || {};
  const model = CONTROL_MODELS.includes(kai.model) ? kai.model : 'openrouter/free';
  const linksIn = raw.links || {};
  const resume = safeOptUrl(linksIn.resume);
  const github = safeOptUrl(linksIn.github);
  const linkedin = safeOptUrl(linksIn.linkedin);
  if (resume === null || github === null || linkedin === null) return { error: 'Links must start with https:// (or be a .pdf path).' };
  const products = {};
  if (raw.products && typeof raw.products === 'object') {
    for (const [slug, item] of Object.entries(raw.products).slice(0, 30)) {
      if (!/^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/.test(slug)) continue;
      const status = PRODUCT_STATUSES.includes(item?.status) ? item.status : 'soon';
      const url = safeOptUrl(item?.url);
      if (url === null) return { error: `Invalid URL for product "${slug}". Must start with https://.` };
      if (status !== 'soon' || url) products[slug] = { status, url };
    }
  }
  const upiIn = raw.upiSupport || {};
  const cleanStr = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
  const upiId = cleanStr(upiIn.upiId, 80) || DEFAULT_SITE_CONTROLS.upiSupport.upiId;
  const payeeName = cleanStr(upiIn.payeeName, 60) || DEFAULT_SITE_CONTROLS.upiSupport.payeeName;
  const upiAmt = cleanStr(upiIn.amount, 10).replace(/[^0-9.]/g, '');
  const upiNote = cleanStr(upiIn.note, 80) || DEFAULT_SITE_CONTROLS.upiSupport.note;
  return {
    config: {
      availability: { visible: avail.visible !== false, text: text || DEFAULT_SITE_CONTROLS.availability.text, tone },
      kai: { enabled: kai.enabled !== false, model },
      links: { resume, github, linkedin },
      upiSupport: { enabled: upiIn.enabled !== false, upiId, payeeName, amount: upiAmt, note: upiNote },
      products
    }
  };
}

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
    if (href!=='none' && (!cta || cta.length > 60)) return { error: `Announcement "${id}" needs a button label (1–60 chars).` };
    if (!safeHref(href) && !targetOK({...x,href})) return {error:'Choose a valid target and enter an HTTPS link for that service.'};
    let options;
    try {options=extras({...x,href});}catch(err){return {error:id+' · '+err.message};}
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
      ...options,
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
    body = await readBoundedJson(request, 65536);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const action = body?.action;
  const table = body?.table;

  try {
    if (action === 'getGreetings') {
      const rows = await sql`select value from public.site_settings where key = 'greetings' limit 1`;
      return json(200, { ok:true, config:rows[0]?.value || defaults() });
    }
    if (action === 'saveGreetings') {
      let config;
      try { config = validateGreetings(body.config); }
      catch (error) { return json(400, {error:error.message}); }
      await sql`
        insert into public.site_settings (key,value,updated_at)
        values ('greetings', ${JSON.stringify(config)}::jsonb, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `;
      return json(200,{ok:true, config});
    }
    if (action === 'getDailyNotices') {
      const rows = await sql`select value, updated_at from public.site_settings where key = 'daily_notices' limit 1`;
      return json(200, {
        ok: true,
        config: rows[0]?.value || DEFAULT_DAILY_NOTICES,
        updatedAt: rows[0]?.updated_at || null
      });
    }

    if (action === 'saveDailyNotices') {
      const { config, error } = sanitizeDailyNotices(body?.config);
      if (error) return json(400, { error });
      await sql`
        insert into public.site_settings (key, value, updated_at)
        values ('daily_notices', ${JSON.stringify(config)}::jsonb, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `;
      return json(200, { ok: true, config, updatedAt: new Date().toISOString() });
    }

    if (action === 'getSiteControls') {
      const rows = await sql`select value, updated_at from public.site_settings where key = 'site_controls' limit 1`;
      return json(200, {
        ok: true,
        config: { ...DEFAULT_SITE_CONTROLS, ...(rows[0]?.value || {}) },
        updatedAt: rows[0]?.updated_at || null
      });
    }

    if (action === 'saveSiteControls') {
      const { config, error } = sanitizeSiteControls(body?.config);
      if (error) return json(400, { error });
      await sql`
        insert into public.site_settings (key, value, updated_at)
        values ('site_controls', ${JSON.stringify(config)}::jsonb, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `;
      return json(200, { ok: true, config, updatedAt: new Date().toISOString() });
    }

    if (action === 'getAnnouncements') {
      const rows = await sql`select value, updated_at from public.site_settings where key = 'announcements' limit 1`;
      const counts = await sql`select key,value from public.site_settings where key like 'notice-stats:%'`;
      return json(200, {
        ok: true,
        counts:Object.fromEntries(counts.map(row=>[row.key.slice('notice-stats:'.length),row.value])),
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
