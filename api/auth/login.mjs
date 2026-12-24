import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { buildOwnerSetCookie, extractCookiePairs, getAuthBaseUrl, getOwnerEmail } from '../_lib/owner-auth.mjs';

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Sign in from the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('owner-login', clientIp(request), { limit: 8, windowMs: 60000 })) {
    return json(429, { error: 'Too many sign-in attempts. Please wait a minute.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch {
    return json(400, { error: 'Invalid sign-in request.' });
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const ownerEmail = getOwnerEmail();

  if (!email || !password || password.length > 256) {
    return json(400, { error: 'Enter your email and password.' });
  }
  // Strict owner-only gate: reject non-owner emails before contacting auth backend.
  if (email !== ownerEmail) {
    return json(401, { error: 'Invalid email or password.' });
  }

  const baseUrl = getAuthBaseUrl();
  if (!baseUrl) {
    return json(503, { error: 'Neon Auth is not configured.' });
  }

  let origin = 'https://kananpandit.vercel.app';
  try { origin = request.headers.get('origin') || new URL(request.url).origin; } catch {}

  try {
    const res = await fetch(`${baseUrl}/sign-in/email`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: origin
      },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      return json(401, { error: 'Invalid email or password.' });
    }
    const cookiePairs = extractCookiePairs(res);
    const data = await res.json().catch(() => null);
    if (!cookiePairs || String(data?.user?.email || '').trim().toLowerCase() !== ownerEmail) {
      return json(401, { error: 'Invalid email or password.' });
    }
    return json(
      200,
      { ok: true, method: 'neon-auth', email: ownerEmail, name: String(data?.user?.name || 'Kanan Pandit') },
      { 'Set-Cookie': buildOwnerSetCookie(cookiePairs, request) }
    );
  } catch {
    return json(503, { error: 'Sign-in service is temporarily unavailable.' });
  }
}
