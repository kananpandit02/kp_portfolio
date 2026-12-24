import { createHash } from 'node:crypto';
import { getSql } from './_lib/db.mjs';
import { buildClientAutoReply, buildStudentAutoReply, sendVisitorAutoReply } from './_lib/auto-reply.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson, sendResendEmail } from './_lib/http.mjs';

// Must remain aligned with business.html and netlify/lib/kai-business.mjs.
const clients = ['Individual', 'Startup', 'Small business', 'Enterprise', 'Researcher', 'Institution'];
const services = ['Generative AI', 'Agentic AI', 'Voice AI', 'Data & ML', 'Web & API development', 'Research & consulting'];
const budgets = ['To be discussed', 'Under ₹25,000', '₹25,000–50,000', '₹50,000–1,00,000', '₹1,00,000+', 'International / custom'];
const timelines = ['Flexible', 'Within 2 weeks', 'Within 1 month', '1–3 months', '3+ months'];
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class Invalid extends Error {}

function string(value, label, min, max, multiline = false) {
  if (typeof value !== 'string') throw new Invalid('Check ' + label + '.');
  const clean = value.trim();
  if (
    clean.length < min ||
    clean.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(clean) ||
    (!multiline && /[\r\n\t]/.test(clean))
  ) {
    throw new Invalid('Check ' + label + '.');
  }
  return clean;
}

function option(value, allowed, label) {
  if (!allowed.includes(value)) throw new Invalid('Choose a valid ' + label + '.');
  return value;
}

export function validateEnquiry(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Invalid('Invalid enquiry.');
  const fields = new Set(['clientType', 'services', 'title', 'requirements', 'budget', 'timeline', 'name', 'email', 'company', 'phone', 'consent', 'website', 'submissionId']);
  if (Object.keys(data).some(key => !fields.has(key))) throw new Invalid('Invalid enquiry fields.');
  if (data.website !== '' || data.consent !== true) throw new Invalid('Check your enquiry and contact consent.');
  if (typeof data.submissionId !== 'string' || !uuidPattern.test(data.submissionId)) throw new Invalid('Invalid submission reference.');
  const requested = data.services;
  if (!Array.isArray(requested) || !requested.length || requested.length > services.length || new Set(requested).size !== requested.length || requested.some(x => !services.includes(x))) {
    throw new Invalid('Choose at least one valid service.');
  }
  const email = string(data.email, 'your email address', 3, 254);
  if (!emailPattern.test(email)) throw new Invalid('Enter a valid email address.');
  const phone = string(data.phone ?? '', 'your phone number', 0, 35);
  if (phone && (!/^\+?[0-9(). -]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15)) {
    throw new Invalid('Enter a valid phone number or leave it blank.');
  }
  return {
    submissionId: data.submissionId.toLowerCase(),
    clientType: option(data.clientType, clients, 'client type'),
    services: services.filter(s => requested.includes(s)),
    title: string(data.title, 'your project title', 3, 120),
    requirements: string(data.requirements, 'your project requirements (20–3000 characters)', 20, 3000, true),
    budget: option(data.budget, budgets, 'budget'),
    timeline: option(data.timeline, timelines, 'timeline'),
    name: string(data.name, 'your name', 2, 100),
    email,
    company: string(data.company ?? '', 'your organization', 0, 140),
    phone
  };
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Submit from the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('business-enquiry', clientIp(request), { limit: 5, windowMs: 60000 })) {
    return json(429, { error: 'Too many enquiries. Please wait a minute and try again.' });
  }

  let data;
  try {
    data = validateEnquiry(await readBoundedJson(request, 16384));
  } catch (error) {
    if (error instanceof RangeError) return json(413, { error: 'Your enquiry is too large.' });
    return json(400, { error: error instanceof Invalid ? error.message : 'Invalid enquiry.' });
  }

  const digest = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const reference = 'KP-' + digest.slice(0, 24).toUpperCase();
  const source = /student/i.test(request.headers.get('referer') || '') ? 'student' : 'business';

  // 1. Persist to Neon PostgreSQL first so leads are never lost even if email fails.
  const sql = getSql();
  let saved = false;
  if (sql) {
    try {
      await sql`
        insert into public.enquiries (
          submission_id, reference, source, client_type, services, title,
          requirements, budget, timeline, name, email, company, phone
        )
        values (
          ${data.submissionId}, ${reference}, ${source}, ${data.clientType}, ${data.services}, ${data.title},
          ${data.requirements}, ${data.budget}, ${data.timeline}, ${data.name}, ${data.email}, ${data.company}, ${data.phone}
        )
        on conflict (submission_id) do nothing
      `;
      saved = true;
    } catch {
      saved = false;
    }
  }

  // 2. Send email alert via Resend.
  const message = [
    'New KP Verse ' + source + ' enquiry',
    'Reference: ' + reference,
    '',
    'Client type: ' + data.clientType,
    'Services: ' + data.services.join(', '),
    'Title: ' + data.title,
    'Budget: ' + data.budget,
    'Timeline: ' + data.timeline,
    '',
    'Name: ' + data.name,
    'Email: ' + data.email,
    'Organization: ' + (data.company || 'Not provided'),
    'Phone: ' + (data.phone || 'Not provided'),
    '',
    'Project requirements:',
    data.requirements,
    '',
    'Contact consent: given'
  ].join('\n');

  const emailResult = await sendResendEmail({
    from: process.env.BUSINESS_EMAIL_FROM,
    to: process.env.BUSINESS_EMAIL_TO,
    replyTo: data.email,
    subject: 'KP Verse business enquiry ' + reference,
    text: message,
    idempotencyKey: 'kp-business/' + digest
  });

  if (sql && saved && emailResult.sent) {
    await sql`update public.enquiries set email_sent = true, updated_at = now() where reference = ${reference}`.catch(() => {});
  }

  if (!saved && !emailResult.sent) {
    return json(503, { error: 'Enquiry delivery is unavailable. Please email Kanan directly.' });
  }

  // Send tailored Student OR Client confirmation email with KP-... reference number.
  const template = source === 'student'
    ? buildStudentAutoReply({ name: data.name, reference, title: data.title, services: data.services, company: data.company })
    : buildClientAutoReply({ name: data.name, reference, clientType: data.clientType, services: data.services, title: data.title, budget: data.budget, timeline: data.timeline });

  const autoReply = await sendVisitorAutoReply({
    to: data.email,
    ...template
  });

  return json(200, { ok: true, reference, source, saved, emailed: emailResult.sent, autoReplied: autoReply.sent });
}
