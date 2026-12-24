import { createHash, timingSafeEqual } from 'node:crypto';

const buckets = new Map();

export function json(status, payload, extra = {}) {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  });
}

export function clientIp(request) {
  const xff = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || '';
  return xff.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

// Per-instance best-effort rate limiter (pair with Upstash Redis later for strict multi-region limits).
export function isRateLimited(bucket, key, { limit = 10, windowMs = 60000 } = {}) {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.until < now) buckets.delete(k);
    }
  }
  const id = `${bucket}:${key}`;
  const current = buckets.get(id);
  if (!current || current.until < now) {
    buckets.set(id, { count: 1, until: now + windowMs });
    return false;
  }
  current.count += 1;
  return current.count > limit;
}

export function isAllowedOrigin(request, env = process.env) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    if (origin === new URL(request.url).origin) return true;
  } catch {
    return false;
  }
  const extra = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

export function isAuthorizedBearer(request, secret) {
  if (typeof secret !== 'string' || secret.length < 32) return false;
  const value = request.headers.get('authorization') || '';
  if (!value.startsWith('Bearer ') || value.length > 1024) return false;
  const digest = s => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(value.slice(7)), digest(secret));
}

export async function readBoundedJson(request, maxBytes = 16384) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > maxBytes) throw new RangeError('Payload too large');
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let raw = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new RangeError('Payload too large');
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    return JSON.parse(raw);
  } finally {
    reader.releaseLock();
  }
}

export async function sendResendEmail({ from, to, replyTo, subject, text, idempotencyKey, env = process.env, fetchImpl = fetch }) {
  const key = env.BUSINESS_RESEND_API_KEY;
  if (!key || !from || !to) return { configured: false, sent: false };
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {})
      },
      body: JSON.stringify({
        from,
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text
      })
    });
    if (!res.ok) return { configured: true, sent: false };
    const body = await res.json();
    return { configured: true, sent: typeof body?.id === 'string' && body.id.length > 0 };
  } catch {
    return { configured: true, sent: false };
  }
}
