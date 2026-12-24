import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GET as healthGet } from '../api/health.mjs';
import { POST as contactPost, validateContactPayload } from '../api/contact.mjs';
import { POST as enquiryPost, validateEnquiry } from '../api/business-enquiry.mjs';
import { GET as summaryGet } from '../api/_lib/analytics/summary.mjs';
import { POST as eventPost } from '../api/_lib/analytics/event.mjs';
import { POST as adminPost } from '../api/_lib/analytics/admin.mjs';
import { POST as ragSyncPost } from '../api/rag/sync.mjs';
import { POST as adminRecordsPost } from '../api/admin/records.mjs';
import { POST as kaiFeedbackPost } from '../api/kai/feedback.mjs';
import { POST as waitlistPost } from '../api/waitlist.mjs';
import { POST as chatPost } from '../api/chat.mjs';
import { POST as authLoginPost } from '../api/_lib/auth/login.mjs';
import { GET as authSessionGet } from '../api/_lib/auth/session.mjs';
import { POST as authForgotPost } from '../api/_lib/auth/forgot-password.mjs';
import { POST as authResetPost } from '../api/_lib/auth/reset-password.mjs';
import { GET as announcementsGet } from '../api/announcements.mjs';
import { buildContactAutoReply, buildClientAutoReply, buildStudentAutoReply, sendVisitorAutoReply } from '../api/_lib/auto-reply.mjs';
import { services as kaiServices } from '../netlify/lib/kai-business.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const makeJsonReq = (url, body, origin = 'https://kp-verse.vercel.app', headers = {}) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: JSON.stringify(body)
  });

test('vercel.json is valid JSON, protects preview URLs, and blocks legacy files', async () => {
  const cfg = JSON.parse(await fs.readFile(path.join(root, 'vercel.json'), 'utf8'));
  assert.equal(cfg.cleanUrls, false);
  assert.ok(cfg.rewrites.some(r => r.source === '/.netlify/functions/chat' && r.destination === '/api/chat'));
  assert.ok(cfg.rewrites.some(r => r.source === '/messages.json' && r.destination === '/404.html'));
  assert.ok(cfg.rewrites.some(r => r.source === '/server.js' && r.destination === '/404.html'));
  assert.ok(cfg.rewrites.some(r => r.source === '/contact-security.cjs' && r.destination === '/404.html'));
  const previewIdx = cfg.headers.findIndex(h => h.has?.some(c => c.type === 'host' && c.value.includes('vercel')) && h.headers.some(x => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));
  const prodIdx = cfg.headers.findIndex(h => h.has?.some(c => c.type === 'host' && c.value === 'kananpandit\\.vercel\\.app') && h.headers.some(x => x.key === 'X-Robots-Tag' && x.value === 'index, follow'));
  const analyticsIdx = cfg.headers.findIndex(h => h.source === '/analytics(.*)' && h.headers.some(x => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));
  const apiIdx = cfg.headers.findIndex(h => h.source === '/api/(.*)' && h.headers.some(x => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));
  assert.ok(previewIdx >= 0 && prodIdx > previewIdx && analyticsIdx > prodIdx && apiIdx > prodIdx);
});

test('Neon SQL schema includes all required tables and analytics RPC functions', async () => {
  const sql = await fs.readFile(path.join(root, 'scripts/neon-schema.sql'), 'utf8');
  for (const name of [
    'kp_analytics_meta',
    'kp_analytics_visitors',
    'kp_analytics_events',
    'kp_analytics_record',
    'kp_analytics_summary',
    'kp_analytics_report',
    'contact_messages',
    'enquiries',
    'product_waitlist',
    'kai_feedback',
    'rag_sync_state',
    'kai_documents',
    'kai_hybrid_search'
  ]) {
    assert.ok(sql.includes(name), `Missing ${name} in neon-schema.sql`);
  }
});

test('AI SEO files exist and contain verified public identity facts', async () => {
  const llms = await fs.readFile(path.join(root, 'llms.txt'), 'utf8');
  const full = await fs.readFile(path.join(root, 'llms-full.txt'), 'utf8');
  const robots = await fs.readFile(path.join(root, 'robots.txt'), 'utf8');
  assert.match(llms, /Kanan Pandit/);
  assert.match(llms, /KP Verse/);
  assert.match(llms, /M\.Sc\. Big Data Analytics/);
  assert.match(full, /GraphRAG — A Comparative Study/);
  assert.match(robots, /OAI-SearchBot/);
  assert.match(robots, /PerplexityBot/);
  assert.match(robots, /ClaudeBot/);
  assert.match(robots, /Disallow: \/analytics\.html/);
  assert.match(robots, /Disallow: \/api\//);
});

test('GET /api/health returns clean JSON status when services are unconfigured', async () => {
  const res = await healthGet();
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.platform, 'vercel');
  assert.equal(data.ok, true);
  assert.equal(data.checks.neon.configured, false);
  assert.equal(data.checks.pgvector.configured, false);
  assert.equal(data.checks.pgvector.engine, 'neon-pgvector');
});

test('validateContactPayload enforces fields and honeypot', () => {
  const valid = validateContactPayload({
    name: 'Test User',
    email: 'test@example.com',
    phone: '+91 9876543210',
    message: 'Hello Kanan!'
  });
  assert.equal(valid.name, 'Test User');
  assert.equal(validateContactPayload({ name: 'A', email: 'bad', phone: '123', message: 'Hi' }), null);
  assert.equal(validateContactPayload({ name: 'Bot', email: 'b@x.com', phone: '1234567890', message: 'Spam', website: 'http://spam' }), null);
});

test('POST /api/contact rejects cross-origin and fails cleanly (503) without DB/email keys', async () => {
  const badOrigin = await contactPost(makeJsonReq('https://kp-verse.vercel.app/api/contact', {}, 'https://evil.example'));
  assert.equal(badOrigin.status, 403);
  const res = await contactPost(makeJsonReq('https://kp-verse.vercel.app/api/contact', {
    name: 'Test User',
    email: 'test@example.com',
    phone: '9876543210',
    message: 'Checking Vercel API contact validation.'
  }));
  assert.equal(res.status, 503);
});

test('validateEnquiry preserves exact 6 collaboration services from kai-business.mjs', () => {
  const allowed = kaiServices.map(([name]) => name);
  const parsed = validateEnquiry({
    submissionId: '11111111-1111-4111-8111-111111111111',
    clientType: 'Startup',
    services: allowed,
    title: 'AI Knowledge Assistant',
    requirements: 'We need a grounded RAG knowledge assistant for our internal documentation.',
    budget: 'To be discussed',
    timeline: 'Within 1 month',
    name: 'Founder Name',
    email: 'founder@example.com',
    company: 'Example Co',
    phone: '',
    consent: true,
    website: ''
  });
  assert.deepEqual(parsed.services, allowed);
});

test('POST /api/business-enquiry fails closed without env keys', async () => {
  const res = await enquiryPost(makeJsonReq('https://kp-verse.vercel.app/api/business-enquiry', {
    submissionId: '22222222-2222-4222-8222-222222222222',
    clientType: 'Individual',
    services: ['Generative AI'],
    title: 'Portfolio RAG Demo',
    requirements: 'Looking to discuss a grounded RAG assistant prototype and timeline.',
    budget: 'To be discussed',
    timeline: 'Flexible',
    name: 'Visitor',
    email: 'visitor@example.com',
    company: '',
    phone: '',
    consent: true,
    website: ''
  }));
  assert.equal(res.status, 503);
});

test('Analytics and RAG sync routes fail closed without secrets', async () => {
  const summary = await summaryGet(new Request('https://kp-verse.vercel.app/api/analytics/summary'));
  assert.equal(summary.status, 503);
  const event = await eventPost(makeJsonReq('https://kp-verse.vercel.app/api/analytics/event', {
    consent: true,
    visitor: '11111111-1111-4111-8111-111111111111',
    id: '22222222-2222-4222-8222-222222222222',
    kind: 'page_view',
    page: 'index',
    device: 'desktop',
    source: 'direct'
  }, 'https://kp-verse.vercel.app', { 'User-Agent': 'Mozilla/5.0 TestBrowser' }));
  assert.equal(event.status, 503);
  const admin = await adminPost(makeJsonReq('https://kp-verse.vercel.app/api/analytics/admin', { days: 7 }));
  assert.equal(admin.status, 401);
  const rag = await ragSyncPost(makeJsonReq('https://kp-verse.vercel.app/api/rag/sync', { sourceId: 'test', content: 'hello' }));
  assert.equal(rag.status, 401);
  const badAdminOrigin = await adminRecordsPost(makeJsonReq('https://kp-verse.vercel.app/api/admin/records', { action: 'list', table: 'messages' }, 'https://evil.example'));
  assert.equal(badAdminOrigin.status, 403);
  const adminRecords = await adminRecordsPost(makeJsonReq('https://kp-verse.vercel.app/api/admin/records', { action: 'list', table: 'messages' }));
  assert.equal(adminRecords.status, 401);
});

test('analytics.html includes Owner Hub tabs, Neon Auth login, and noindex protection', async () => {
  const html = await fs.readFile(path.join(root, 'analytics.html'), 'utf8');
  assert.match(html, /noindex,nofollow/);
  assert.ok(html.includes('id="ka-login-password"'));
  for (const tab of ['visitors', 'messages', 'enquiries', 'waitlist', 'kai', 'announcements', 'controls', 'rag']) {
    assert.ok(html.includes(`data-ka-tab="${tab}"`), `Missing Owner Hub tab ${tab}`);
  }
});

test('Owner Neon Auth endpoints enforce origin and owner-only allowlist', async () => {
  const badOrigin = await authLoginPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/login', { email: 'kananpandit02@gmail.com', password: 'test' }, 'https://evil.example'));
  assert.equal(badOrigin.status, 403);
  const empty = await authLoginPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/login', { email: '', password: '' }));
  assert.equal(empty.status, 400);
  const wrongEmail = await authLoginPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/login', { email: 'stranger@example.com', password: 'secretpassword' }));
  assert.equal(wrongEmail.status, 401);
  const session = await authSessionGet(new Request('https://kp-verse.vercel.app/api/auth/session'));
  assert.equal(session.status, 200);
  const body = await session.json();
  assert.equal(body.authenticated, false);
  const forgotOther = await authForgotPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/forgot-password', { email: 'stranger@example.com' }));
  assert.equal(forgotOther.status, 200);
  const resetBad = await authResetPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/reset-password', { token: 'short', newPassword: 'newpassword123' }));
  assert.equal(resetBad.status, 400);
  const resetShortPw = await authResetPost(makeJsonReq('https://kp-verse.vercel.app/api/auth/reset-password', { token: 'valid-length-token', newPassword: '123' }));
  assert.equal(resetShortPw.status, 400);
});

test('Auto-reply templates are tailored for Contact, Client, and Student and escape HTML safely', async () => {
  const contact = buildContactAutoReply({ name: '<script>x</script>', reference: 'KC-1234567890AB' });
  assert.match(contact.subject, /KC-1234567890AB/);
  assert.doesNotMatch(contact.html, /<script>/i);
  assert.match(contact.html, /&lt;script&gt;/);

  const client = buildClientAutoReply({
    name: 'Founder',
    reference: 'KP-CLIENTREF01',
    clientType: 'Startup',
    services: ['Generative AI', 'Voice AI'],
    title: 'AI Concierge <b>MVP</b>',
    budget: 'To be discussed',
    timeline: '1–3 months'
  });
  assert.match(client.subject, /KP-CLIENTREF01/);
  assert.match(client.html, /Project enquiry/i);
  assert.match(client.html, /Generative AI, Voice AI/);
  assert.doesNotMatch(client.html, /<b>MVP<\/b>/i);

  const student = buildStudentAutoReply({
    name: 'Aarav',
    reference: 'KP-STUDENTREF1',
    title: 'Linear Algebra & Python',
    services: ['Data & ML'],
    company: 'Class XII'
  });
  assert.match(student.subject, /KP-STUDENTREF1/);
  assert.match(student.html, /Academic integrity/i);
  assert.match(student.html, /Class XII/);

  const skipped = await sendVisitorAutoReply({
    to: 'visitor@example.com',
    ...contact,
    env: {}
  });
  assert.equal(skipped.configured, false);
  assert.equal(skipped.sent, false);
});

test('POST /api/kai/feedback validates origin, rating, and fails closed without DB', async () => {
  const badOrigin = await kaiFeedbackPost(makeJsonReq('https://kp-verse.vercel.app/api/kai/feedback', { rating: 'up' }, 'https://evil.example'));
  assert.equal(badOrigin.status, 403);
  const badRating = await kaiFeedbackPost(makeJsonReq('https://kp-verse.vercel.app/api/kai/feedback', { rating: 'maybe', mode: 'auto', page: '/index.html' }));
  assert.equal(badRating.status, 400);
  const noDb = await kaiFeedbackPost(makeJsonReq('https://kp-verse.vercel.app/api/kai/feedback', { rating: 'up', mode: 'research', page: '/projects.html' }));
  assert.equal(noDb.status, 503);
});

test('POST /api/waitlist validates slug, email, honeypot, and fails closed without DB', async () => {
  const badOrigin = await waitlistPost(makeJsonReq('https://kp-verse.vercel.app/api/waitlist', { productSlug: 'mathstep', email: 'a@b.com' }, 'https://evil.example'));
  assert.equal(badOrigin.status, 403);
  const badSlug = await waitlistPost(makeJsonReq('https://kp-verse.vercel.app/api/waitlist', { productSlug: 'Bad Slug!', email: 'a@b.com' }));
  assert.equal(badSlug.status, 400);
  const badEmail = await waitlistPost(makeJsonReq('https://kp-verse.vercel.app/api/waitlist', { productSlug: 'mathstep', email: 'not-email' }));
  assert.equal(badEmail.status, 400);
  const spam = await waitlistPost(makeJsonReq('https://kp-verse.vercel.app/api/waitlist', { productSlug: 'mathstep', email: 'a@b.com', website: 'http://spam' }));
  assert.equal(spam.status, 400);
  const noDb = await waitlistPost(makeJsonReq('https://kp-verse.vercel.app/api/waitlist', { productSlug: 'mathstep-lab', email: 'user@example.com', note: 'Need calculus help' }));
  assert.equal(noDb.status, 503);
});

test('GET /api/announcements serves valid fallback config and controls without DB', async () => {
  const res = await announcementsGet(new Request('https://kp-verse.vercel.app/api/announcements'));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.enabled, true);
  assert.ok(Array.isArray(data.announcements) && data.announcements.length >= 1);
  const ctrlRes = await announcementsGet(new Request('https://kp-verse.vercel.app/api/announcements?type=controls'));
  assert.equal(ctrlRes.status, 200);
  const ctrl = await ctrlRes.json();
  assert.equal(ctrl.availability?.visible, true);
  assert.equal(ctrl.kai?.enabled, true);
});

test('POST /api/chat NDJSON stream never returns an empty answer on gibberish input', async () => {
  const res = await chatPost(makeJsonReq(
    'https://kp-verse.vercel.app/api/chat',
    { message: 'hhghj', history: [], page: '/index.html', mode: 'personal' },
    'https://kp-verse.vercel.app',
    { Accept: 'application/x-ndjson' }
  ));
  assert.equal(res.status, 200);
  const raw = await res.text();
  const events = raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  const reply = events.filter(e => e.type === 'delta').map(e => e.text).join('').trim();
  const done = events.find(e => e.type === 'done');
  assert.ok(reply.length > 0, 'Expected non-empty reply delta for gibberish query');
  assert.equal(done?.complete, true);
});
