import { isAllowedOrigin, json } from '../_lib/http.mjs';
import { clearOwnerCookie, getAuthBaseUrl, readUpstreamCookie } from '../_lib/owner-auth.mjs';

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the website.' });
  const baseUrl = getAuthBaseUrl();
  const cookie = readUpstreamCookie(request);
  if (baseUrl && cookie) {
    let origin = 'https://kananpandit.vercel.app';
    try { origin = request.headers.get('origin') || new URL(request.url).origin; } catch {}
    try {
      await fetch(`${baseUrl}/sign-out`, {
        method: 'POST',
        signal: AbortSignal.timeout(5000),
        headers: { Origin: origin, Cookie: cookie }
      });
    } catch {}
  }
  return json(200, { ok: true }, { 'Set-Cookie': clearOwnerCookie(request) });
}
