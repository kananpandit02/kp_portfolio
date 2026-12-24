import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { getAuthBaseUrl, getOwnerEmail } from '../_lib/owner-auth.mjs';

const GENERIC_OK = { ok: true, message: 'If that matches the owner account, a reset link has been sent to your email.' };

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('owner-forgot', clientIp(request), { limit: 3, windowMs: 15 * 60 * 1000 })) {
    return json(429, { error: 'Too many reset requests. Please wait a few minutes.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 1024);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return json(400, { error: 'Enter a valid email address.' });
  }

  // Always return generic OK to avoid leaking whether an email is the owner account.
  if (email !== getOwnerEmail()) {
    return json(200, GENERIC_OK);
  }

  const baseUrl = getAuthBaseUrl();
  if (!baseUrl) return json(503, { error: 'Password reset is unavailable right now.' });

  let origin = 'https://kananpandit.vercel.app';
  try { origin = request.headers.get('origin') || new URL(request.url).origin; } catch {}

  try {
    await fetch(`${baseUrl}/request-password-reset`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: origin
      },
      body: JSON.stringify({ email, redirectTo: `${origin}/analytics.html` })
    });
    return json(200, GENERIC_OK);
  } catch {
    return json(503, { error: 'Could not send reset email right now.' });
  }
}
