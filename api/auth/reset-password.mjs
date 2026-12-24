import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../_lib/http.mjs';
import { getAuthBaseUrl } from '../_lib/owner-auth.mjs';

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('owner-reset', clientIp(request), { limit: 8, windowMs: 60000 })) {
    return json(429, { error: 'Too many attempts. Please wait a minute.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
  if (token.length < 8 || token.length > 512) {
    return json(400, { error: 'Invalid or expired reset link.' });
  }
  if (newPassword.length < 8 || newPassword.length > 256) {
    return json(400, { error: 'Password must be at least 8 characters.' });
  }

  const baseUrl = getAuthBaseUrl();
  if (!baseUrl) return json(503, { error: 'Password reset is unavailable right now.' });

  let origin = 'https://kananpandit.vercel.app';
  try { origin = request.headers.get('origin') || new URL(request.url).origin; } catch {}

  try {
    const res = await fetch(`${baseUrl}/reset-password`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: origin
      },
      body: JSON.stringify({ token, newPassword })
    });
    if (!res.ok) {
      return json(400, { error: 'Invalid or expired reset link. Please request a new one.' });
    }
    return json(200, { ok: true, message: 'Password updated! Sign in with your new password.' });
  } catch {
    return json(503, { error: 'Could not reset password right now.' });
  }
}
