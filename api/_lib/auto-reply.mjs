import nodemailer from 'nodemailer';

const SITE_URL = 'https://kananpanditportfolio.netlify.app/';
const OWNER_NAME = 'Kanan Pandit';
const BRAND = 'KP Verse';

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function cleanHeader(value) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
}

function wrapHtml({ preheader, badge, accent, heading, greeting, bodyHtml, refLabel, reference, metaRows = [], ctaLabel, ctaUrl, note }) {
  const rowsHtml = metaRows.length
    ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin:18px 0;background:#f8f7ff;border:1px solid #e4dff7;border-radius:10px;overflow:hidden;">${metaRows
        .filter(([, v]) => String(v ?? '').trim())
        .map(
          ([k, v]) =>
            `<tr><td style="padding:9px 14px;font-size:13px;color:#5b5470;border-bottom:1px solid #ece8fb;width:36%;font-weight:600;">${esc(k)}</td><td style="padding:9px 14px;font-size:13px;color:#18162a;border-bottom:1px solid #ece8fb;">${esc(v)}</td></tr>`
        )
        .join('')}</table>`
    : '';

  const refBlock = reference
    ? `<div style="margin:18px 0;padding:12px 16px;border-radius:10px;background:#f2effe;border:1px dashed ${esc(accent)};">
        <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#5b5470;font-weight:700;">${esc(refLabel || 'Reference Number')}</div>
        <div style="margin-top:4px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:16px;font-weight:700;color:#18162a;">${esc(reference)}</div>
      </div>`
    : '';

  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<p style="margin:22px 0 8px;"><a href="${esc(ctaUrl)}" style="display:inline-block;padding:11px 20px;border-radius:999px;background:${esc(accent)};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;">${esc(ctaLabel)}</a></p>`
      : '';

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f4f3fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#18162a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e4dff7;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(24,22,42,0.06);">
    <div style="height:5px;background:linear-gradient(90deg,#5833b7,#0891b2,#10b981,#c026d3);"></div>
    <div style="padding:26px 28px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${esc(accent)};margin-bottom:8px;">${esc(badge)}</div>
      <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#18162a;">${esc(heading)}</h1>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#2e2b42;">${esc(greeting)}</p>
      <div style="font-size:14px;line-height:1.65;color:#3d3955;">${bodyHtml}</div>
      ${refBlock}
      ${rowsHtml}
      ${ctaBlock}
      ${note ? `<p style="margin:18px 0 0;padding:10px 14px;border-left:3px solid ${esc(accent)};background:#faf9ff;font-size:12.5px;line-height:1.55;color:#4f4965;">${esc(note)}</p>` : ''}
      <hr style="border:0;border-top:1px solid #ece8fb;margin:24px 0 16px;">
      <p style="margin:0;font-size:13px;line-height:1.6;color:#5b5470;">
        Warm regards,<br>
        <strong style="color:#18162a;">${esc(OWNER_NAME)}</strong> · AI/ML Engineer · ${esc(BRAND)}<br>
        <a href="${esc(SITE_URL)}" style="color:${esc(accent)};text-decoration:none;">Portfolio</a> ·
        <a href="https://github.com/kananpandit02" style="color:${esc(accent)};text-decoration:none;">GitHub</a> ·
        <a href="https://www.linkedin.com/in/kananpandit02/" style="color:${esc(accent)};text-decoration:none;">LinkedIn</a>
      </p>
    </div>
  </div>
  <p style="max-width:580px;margin:12px auto 0;text-align:center;font-size:11px;color:#7a7490;">This is an automated confirmation from ${esc(BRAND)}. You can reply directly to this email if you'd like to add more details.</p>
</body>
</html>`;
}

// 1. General Contact Message Auto-Reply
export function buildContactAutoReply({ name, reference }) {
  const safeName = cleanHeader(name || 'there');
  const subject = `Thanks for reaching out — ${BRAND} (${reference})`;
  const text = [
    `Hi ${safeName},`,
    '',
    'Thank you for getting in touch through KP Verse! Your message has been received safely.',
    `Reference number: ${reference}`,
    '',
    'I will review your message and reply to you personally as soon as possible.',
    'If you have anything extra to share, feel free to reply directly to this email.',
    '',
    `Explore my work: ${SITE_URL}`,
    '',
    `Warm regards,`,
    `${OWNER_NAME} · ${BRAND}`
  ].join('\n');

  const html = wrapHtml({
    preheader: `We received your message (${reference}). I'll reply soon.`,
    badge: 'KP Verse · Message Received',
    accent: '#5833b7',
    heading: 'Thanks for reaching out!',
    greeting: `Hi ${safeName},`,
    bodyHtml: '<p style="margin:0 0 10px;">Your contact message has been received safely. I will review it and get back to you personally as soon as possible.</p><p style="margin:0;">Please keep your reference number below handy — and feel free to reply directly to this email if you would like to add anything.</p>',
    refLabel: 'Message Reference',
    reference,
    ctaLabel: 'Explore KP Verse →',
    ctaUrl: SITE_URL
  });

  return { subject, text, html };
}

// 2. Client / Business Enquiry Auto-Reply
export function buildClientAutoReply({ name, reference, clientType, services = [], title, budget, timeline }) {
  const safeName = cleanHeader(name || 'there');
  const serviceText = Array.isArray(services) ? services.join(', ') : '';
  const subject = `Project enquiry received — ${reference} | ${BRAND}`;
  const text = [
    `Hi ${safeName},`,
    '',
    'Thank you for submitting your project enquiry with KP Verse Innovation Hub!',
    `Reference number: ${reference}`,
    '',
    'Enquiry summary:',
    `- Project: ${cleanHeader(title)}`,
    `- Client type: ${cleanHeader(clientType)}`,
    serviceText ? `- Services: ${serviceText}` : '',
    budget ? `- Budget: ${cleanHeader(budget)}` : '',
    timeline ? `- Timeline: ${cleanHeader(timeline)}` : '',
    '',
    'Next steps: I will review the scope, feasibility, and technical fit, then reply personally to discuss timelines and deliverables.',
    'Please avoid sending passwords, API keys, or confidential documents by email.',
    '',
    `Warm regards,`,
    `${OWNER_NAME} · AI/ML Engineer · ${BRAND}`
  ].filter(Boolean).join('\n');

  const html = wrapHtml({
    preheader: `Project enquiry ${reference} received — scope review next.`,
    badge: 'KP Innovation Hub · Client Enquiry',
    accent: '#0369a1',
    heading: 'We received your project enquiry',
    greeting: `Hi ${safeName},`,
    bodyHtml: '<p style="margin:0 0 10px;">Thank you for sharing your project details with <strong>KP Verse Innovation Hub</strong>. I will review the scope, feasibility, and technical fit, then follow up personally to discuss next steps.</p><p style="margin:0;">Please quote the reference number below in any follow-up communication.</p>',
    refLabel: 'Enquiry Reference',
    reference,
    metaRows: [
      ['Project', title],
      ['Client type', clientType],
      ['Services', serviceText],
      ['Budget', budget],
      ['Timeline', timeline]
    ],
    ctaLabel: 'View Client Services →',
    ctaUrl: SITE_URL + 'hub-clients.html',
    note: 'Please do not reply with passwords, API keys, or confidential documents. Detailed NDAs and technical specs can be discussed after initial alignment.'
  });

  return { subject, text, html };
}

// 3. Student Mentoring Enquiry Auto-Reply
export function buildStudentAutoReply({ name, reference, title, services = [], company }) {
  const safeName = cleanHeader(name || 'there');
  const focusText = Array.isArray(services) ? services.join(', ') : '';
  const subject = `Learning enquiry received — ${reference} | ${BRAND} Students`;
  const text = [
    `Hi ${safeName},`,
    '',
    'Thank you for reaching out to KP Verse for Math, Python, or AI learning support!',
    `Reference number: ${reference}`,
    '',
    'Your request summary:',
    `- Topic / Goal: ${cleanHeader(title)}`,
    company ? `- School / College / Class: ${cleanHeader(company)}` : '',
    focusText ? `- Track: ${focusText}` : '',
    '',
    'Next steps: I will review your learning goal and get back to you soon with a clear plan, suitable session format, and available timing.',
    'Integrity note: All mentoring focuses on concept clarity, guided problem-solving, and mock tests — not completing graded homework or exams on your behalf.',
    '',
    `Warm regards,`,
    `${OWNER_NAME} · ${BRAND} Students`
  ].filter(Boolean).join('\n');

  const html = wrapHtml({
    preheader: `Learning enquiry ${reference} received — excited to help you learn!`,
    badge: 'KP Verse · For Students & Learners',
    accent: '#047857',
    heading: 'Your learning request is in!',
    greeting: `Hi ${safeName},`,
    bodyHtml: '<p style="margin:0 0 10px;">Thank you for reaching out for <strong>Math, Python, or AI mentoring</strong>. I will review your goal and reply soon with a clear topic roadmap, session format, and schedule options.</p><p style="margin:0;">Save your reference number below — you can reply directly to this email anytime with extra syllabus or exam details.</p>',
    refLabel: 'Student Reference',
    reference,
    metaRows: [
      ['Goal / Topic', title],
      ['Class / College', company],
      ['Focus area', focusText]
    ],
    ctaLabel: 'Explore Student Tracks →',
    ctaUrl: SITE_URL + 'hub-students.html',
    note: 'Academic integrity first: sessions focus on understanding concepts, hands-on practice, code reviews, and mock vivas — never doing graded assignments or exams for students.'
  });

  return { subject, text, html };
}

export function isGmailSmtpConfigured(env = process.env) {
  const user = String(env.GMAIL_USER || '').trim();
  const pass = String(env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user) && pass.length >= 16;
}

export async function sendVisitorAutoReply({ to, subject, text, html, env = process.env, createTransportImpl = nodemailer.createTransport }) {
  if (!isGmailSmtpConfigured(env)) {
    return { configured: false, sent: false, provider: 'gmail-smtp' };
  }
  const user = String(env.GMAIL_USER).trim();
  const pass = String(env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');
  try {
    const transporter = createTransportImpl({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: { user, pass }
    });
    const info = await transporter.sendMail({
      from: `"${BRAND} — ${OWNER_NAME}" <${user}>`,
      to: cleanHeader(to),
      replyTo: user,
      subject: cleanHeader(subject),
      text,
      html
    });
    return { configured: true, sent: Boolean(info?.messageId), provider: 'gmail-smtp' };
  } catch {
    return { configured: true, sent: false, provider: 'gmail-smtp' };
  }
}
