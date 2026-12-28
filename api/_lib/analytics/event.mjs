import { createHmac } from 'node:crypto';
import { getSql } from '../db.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from '../http.mjs';

const pages = [
  'index', 'about', 'education', 'skills', 'projects', 'experience', 'case-studies',
  'business', 'hub-products', 'hub-clients', 'hub-students', 'hub-research', 'hub-startups', 'contact', 'daily-tools'
];
const kinds = ['page_view', 'resume_click', 'kai_open', 'enquiry_success', 'heartbeat'];
const devices = ['desktop', 'tablet', 'mobile', 'unknown'];
const sources = ['direct', 'internal', 'search', 'social', 'external'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const bot = /bot\b|crawler|spider|headless|python-requests|curl\/|wget\/|preview|lighthouse|slurp|facebookexternalhit/i;

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Use the website.' });
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') {
    return json(200, { recorded: false });
  }
  const ua = request.headers.get('user-agent') || '';
  if (!ua || bot.test(ua)) return json(200, { recorded: false });
  if (isRateLimited('analytics-event', clientIp(request), { limit: 40, windowMs: 60000 })) {
    return json(429, { error: 'Rate limit exceeded.' });
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(400, { error: 'Invalid analytics event.' });
  }

  let d;
  try {
    d = await readBoundedJson(request, 4096);
    if (
      !d || typeof d !== 'object' || Array.isArray(d) ||
      Object.keys(d).some(k => !['consent', 'visitor', 'id', 'kind', 'page', 'device', 'source'].includes(k)) ||
      d.consent !== true ||
      typeof d.visitor !== 'string' || !uuid.test(d.visitor) ||
      typeof d.id !== 'string' || !uuid.test(d.id) ||
      !kinds.includes(d.kind) || !pages.includes(d.page) ||
      !devices.includes(d.device) || !sources.includes(d.source) ||
      (d.kind === 'enquiry_success' && !['business', 'hub-students', 'daily-tools'].includes(d.page))
    ) {
      return json(400, { error: 'Invalid analytics event.' });
    }
  } catch {
    return json(400, { error: 'Invalid analytics event.' });
  }

  const secret = process.env.ANALYTICS_HASH_SECRET;
  const sql = getSql();
  if (!sql || typeof secret !== 'string' || secret.length < 32) {
    return json(503, { error: 'Analytics unavailable.' });
  }

  const visitor = createHmac('sha256', secret).update(d.visitor.toLowerCase()).digest('hex');
  const rawCountry = request.headers.get('x-vercel-ip-country') || '';
  const country = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : null;

  try {
    const rows = await sql`
      select public.kp_analytics_record(
        ${d.id.toLowerCase()}::uuid, ${visitor}, ${d.kind}, ${d.page}, ${d.device}, ${d.source}, ${country}
      ) as recorded
    `;
    if (typeof rows[0]?.recorded !== 'boolean') return json(503, { error: 'Analytics unavailable.' });
    return json(200, { recorded: rows[0].recorded });
  } catch {
    return json(503, { error: 'Analytics unavailable.' });
  }
}
