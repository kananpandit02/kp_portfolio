import { createHash } from 'node:crypto';
import { getSql } from './_lib/db.mjs';
import { buildContactAutoReply, sendVisitorAutoReply } from './_lib/auto-reply.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson, sendResendEmail } from './_lib/http.mjs';

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function cleanString(value, min, max, multiline = false) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) return null;
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(trimmed)) return null;
  if (!multiline && /[\r\n\t]/.test(trimmed)) return null;
  return trimmed;
}

export function validateContactPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  // Honeypot check if provided by a form.
  if (body.website !== undefined && body.website !== '') return null;
  const name = cleanString(body.name, 2, 120);
  const email = cleanString(body.email, 3, 254);
  const message = cleanString(body.message, 2, 5000, true);
  const isToolFeedback = Boolean(message && message.startsWith('[Daily Tools Feedback'));
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
  let phone = 'Not provided';
  if (rawPhone) {
    const cleaned = cleanString(rawPhone, 7, 35);
    const digits = rawPhone.replace(/\D/g, '');
    if (!cleaned || !/^\+?[0-9(). -]+$/.test(cleaned) || digits.length < 7 || digits.length > 15) return null;
    phone = cleaned;
  } else if (!isToolFeedback) {
    return null;
  }
  if (!name || !email || !emailPattern.test(email) || !message) return null;
  return { name, email, phone, message };
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json(403, { error: 'Submit from the KP Verse website.' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return json(415, { error: 'Unsupported request format.' });
  }
  if (isRateLimited('contact', clientIp(request), { limit: 6, windowMs: 60000 })) {
    return json(429, { error: 'Too many requests. Please wait a minute and try again.' });
  }

  let data;
  try {
    data = validateContactPayload(await readBoundedJson(request, 16384));
  } catch (error) {
    if (error instanceof RangeError) return json(413, { error: 'Your message is too large.' });
    return json(400, { error: 'Invalid request.' });
  }
  if (!data) return json(400, { error: 'Check your name, email, phone number and message.' });

  const sql = getSql();
  const to = process.env.BUSINESS_EMAIL_TO;
  const from = process.env.BUSINESS_EMAIL_FROM;

  let savedId = null;
  if (sql) {
    try {
      const rows = await sql`
        insert into public.contact_messages (name, email, phone, message)
        values (${data.name}, ${data.email}, ${data.phone}, ${data.message})
        returning id
      `;
      savedId = rows[0]?.id || null;
    } catch {
      return json(503, { error: 'Contact storage is temporarily unavailable. Please email Kanan directly.' });
    }
  }

  const refSeed = savedId || createHash('sha256').update(`${data.email}|${data.message}|${Date.now()}`).digest('hex');
  const reference = 'KC-' + refSeed.replace(/-/g, '').slice(0, 12).toUpperCase();

  const emailResult = await sendResendEmail({
    from,
    to,
    replyTo: data.email,
    subject: `New KP Verse contact message (${reference}) from ${data.name}`,
    text: [
      'New KP Verse contact message',
      'Reference: ' + reference,
      savedId ? 'Record ID: ' + savedId : '',
      '',
      'Name: ' + data.name,
      'Email: ' + data.email,
      'Phone: ' + data.phone,
      '',
      'Message:',
      data.message
    ].filter(line => line !== '').join('\n')
  });

  if (sql && savedId && emailResult.sent) {
    await sql`update public.contact_messages set email_sent = true where id = ${savedId}`.catch(() => {});
  }

  if (!savedId && !emailResult.sent) {
    return json(503, { error: 'Contact delivery is unavailable. Please email kananpandit02@gmail.com directly.' });
  }

  // Send tailored Contact confirmation email to visitor (never fails the submission if SMTP is unset or slow).
  const autoReply = await sendVisitorAutoReply({
    to: data.email,
    ...buildContactAutoReply({ name: data.name, reference })
  });

  return json(200, {
    ok: true,
    id: savedId,
    reference,
    emailed: emailResult.sent,
    autoReplied: autoReply.sent,
    message: 'Message received successfully!'
  });
}
