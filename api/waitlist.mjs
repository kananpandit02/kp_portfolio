import { getSql } from './_lib/db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from './_lib/http.mjs';

const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/;

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Submit from the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('waitlist', clientIp(request), { limit: 10, windowMs: 60000 })) {
    return json(429, { error: 'Too many requests. Please wait a minute and try again.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch {
    return json(400, { error: 'Invalid waitlist request.' });
  }

  if (body?.website !== undefined && body.website !== '') {
    return json(400, { error: 'Invalid request.' });
  }

  const productSlug = typeof body?.productSlug === 'string' ? body.productSlug.trim().toLowerCase() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : '';

  if (!SLUG_PATTERN.test(productSlug)) return json(400, { error: 'Invalid product.' });
  if (email.length < 3 || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return json(400, { error: 'Enter a valid email address.' });
  }

  const sql = getSql();
  if (!sql) return json(503, { error: 'Waitlist is temporarily unavailable.' });

  try {
    await sql`
      insert into public.product_waitlist (product_slug, email, note)
      values (${productSlug}, ${email}, ${note})
      on conflict (product_slug, email) do update set note = case when excluded.note <> '' then excluded.note else public.product_waitlist.note end
    `;
    return json(200, { ok: true, productSlug });
  } catch {
    return json(503, { error: 'Waitlist is temporarily unavailable.' });
  }
}
