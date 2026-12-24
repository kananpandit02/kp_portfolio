import { isAuthorizedBearer } from './http.mjs';

const COOKIE_NAME = 'kp_owner_auth';
const DEFAULT_OWNER_EMAIL = 'kananpandit02@gmail.com';
const DEFAULT_AUTH_URL = 'https://ep-odd-union-bio4nkss.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth';

export function getAuthBaseUrl(env = process.env) {
  const raw = String(env.NEON_AUTH_BASE_URL || DEFAULT_AUTH_URL).trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  return /^https:\/\//i.test(raw) ? raw : '';
}

export function getOwnerEmail(env = process.env) {
  return String(env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL).trim().toLowerCase();
}

export function isNeonAuthConfigured(env = process.env) {
  return Boolean(getAuthBaseUrl(env));
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function readUpstreamCookie(request) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const raw = cookies[COOKIE_NAME];
  if (!raw) return '';
  try {
    const decoded = decodeURIComponent(raw);
    return decoded.length <= 3500 ? decoded : '';
  } catch {
    return '';
  }
}

export function buildOwnerSetCookie(value, request, maxAge = 60 * 60 * 24 * 7) {
  let secure = false;
  try {
    secure = new URL(request.url).protocol === 'https:';
  } catch {}
  if (!secure && /^https/i.test(request.headers.get('x-forwarded-proto') || '')) {
    secure = true;
  }
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearOwnerCookie(request) {
  return buildOwnerSetCookie('', request, 0);
}

export function extractCookiePairs(response) {
  const list = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [];
  if (!list.length) {
    const single = response.headers.get('set-cookie');
    if (single) list.push(single);
  }
  const pairs = [];
  for (const line of list) {
    const pair = String(line).split(';')[0]?.trim();
    if (pair && pair.includes('=')) pairs.push(pair);
  }
  return pairs.join('; ');
}

function requestOrigin(request) {
  const explicit = request.headers.get('origin');
  if (explicit) return explicit;
  try {
    return new URL(request.url).origin;
  } catch {
    return 'https://kananpandit.vercel.app';
  }
}

export async function getNeonAuthSession(request, { env = process.env, fetchImpl = fetch } = {}) {
  const baseUrl = getAuthBaseUrl(env);
  const cookie = readUpstreamCookie(request);
  if (!baseUrl || !cookie) return null;
  try {
    const res = await fetchImpl(`${baseUrl}/get-session`, {
      method: 'GET',
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: 'application/json',
        Origin: requestOrigin(request),
        Cookie: cookie
      }
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const email = String(data?.user?.email || '').trim().toLowerCase();
    if (!email || email !== getOwnerEmail(env)) return null;
    return {
      email,
      name: String(data?.user?.name || 'Kanan Pandit').trim(),
      method: 'neon-auth'
    };
  } catch {
    return null;
  }
}

export async function verifyOwnerAccess(request, { env = process.env, fetchImpl = fetch } = {}) {
  if (isAuthorizedBearer(request, env.ANALYTICS_ADMIN_TOKEN)) {
    return { ok: true, method: 'token', email: getOwnerEmail(env) };
  }
  const session = await getNeonAuthSession(request, { env, fetchImpl });
  if (session) return { ok: true, ...session };
  return { ok: false };
}
