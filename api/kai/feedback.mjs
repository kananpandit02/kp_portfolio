import { getSql } from '../_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';

const ALLOWED_MODES = ['auto', 'personal', 'recruitment', 'business', 'research'];
const ALLOWED_RATINGS = ['up', 'down'];

// Saves strictly anonymous quality signals (page, mode, rating) — never chat messages or PII.
export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('kai-feedback', clientIp(request), { limit: 20, windowMs: 60000 })) {
    return json(429, { error: 'Too many requests.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 1024);
  } catch {
    return json(400, { error: 'Invalid feedback payload.' });
  }

  const rating = typeof body?.rating === 'string' ? body.rating.trim() : '';
  const mode = ALLOWED_MODES.includes(body?.mode) ? body.mode : 'auto';
  const rawPage = typeof body?.page === 'string' ? body.page.split('/').filter(Boolean).pop() || 'index' : 'index';
  const page = rawPage.replace(/\.html$/i, '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'index';

  if (!ALLOWED_RATINGS.includes(rating)) {
    return json(400, { error: 'Rating must be "up" or "down".' });
  }

  const sql = getSql();
  if (!sql) return json(503, { error: 'Feedback storage unavailable.' });

  try {
    await sql`
      insert into public.kai_feedback (page, mode, rating)
      values (${page}, ${mode}, ${rating})
    `;
    return json(200, { ok: true, rating });
  } catch {
    return json(503, { error: 'Feedback storage unavailable.' });
  }
}
