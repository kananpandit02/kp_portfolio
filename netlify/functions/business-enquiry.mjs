import { createHash } from 'node:crypto';

export const config = {
  path: '/api/business-enquiry',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

const clients = ['Individual','Startup','Small business','Enterprise','Researcher','Institution'];
const services = ['Generative AI','Agentic AI','Voice AI','Data & ML','Web & API development','Research & consulting'];
const budgets = ['To be discussed','Under ₹25,000','₹25,000–50,000','₹50,000–1,00,000','₹1,00,000+','International / custom'];
const timelines = ['Flexible','Within 2 weeks','Within 1 month','1–3 months','3+ months'];
const maxBytes = 16384;
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json = (status, payload, extra = {}) => Response.json(payload, {
  status, headers: {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff', ...extra}
});

class Invalid extends Error {}
function string(value, label, min, max, multiline = false) {
  if (typeof value !== 'string') throw new Invalid('Check ' + label + '.');
  const clean = value.trim();
  if (clean.length < min || clean.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(clean) ||
      (!multiline && /[\r\n\t]/.test(clean))) throw new Invalid('Check ' + label + '.');
  return clean;
}
function option(value, allowed, label) {
  if (!allowed.includes(value)) throw new Invalid('Choose a valid ' + label + '.');
  return value;
}
function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Invalid('Invalid enquiry.');
  const fields = new Set(['clientType','services','title','requirements','budget','timeline','name','email','company','phone','consent','website','submissionId']);
  if (Object.keys(data).some(key => !fields.has(key))) throw new Invalid('Invalid enquiry fields.');
  if (data.website !== '' || data.consent !== true) throw new Invalid('Check your enquiry and contact consent.');
  if (typeof data.submissionId !== 'string' || !uuidPattern.test(data.submissionId)) throw new Invalid('Invalid submission reference.');
  const requested = data.services;
  if (!Array.isArray(requested) || !requested.length || requested.length > services.length ||
      new Set(requested).size !== requested.length || requested.some(x => !services.includes(x))) throw new Invalid('Choose at least one valid service.');
  const email = string(data.email,'your email address',3,254);
  if (!emailPattern.test(email)) throw new Invalid('Enter a valid email address.');
  const phone = string(data.phone ?? '', 'your phone number',0,35);
  if (phone && (!/^\+?[0-9(). -]+$/.test(phone) || phone.replace(/\D/g,'').length < 7 || phone.replace(/\D/g,'').length > 15)) throw new Invalid('Enter a valid phone number or leave it blank.');
  return {
    submissionId: data.submissionId.toLowerCase(), clientType: option(data.clientType,clients,'client type'),
    services: services.filter(s => requested.includes(s)),
    title: string(data.title,'your project title',3,120),
    requirements: string(data.requirements,'your project requirements (20–3000 characters)',20,3000,true),
    budget: option(data.budget,budgets,'budget'), timeline: option(data.timeline,timelines,'timeline'),
    name: string(data.name,'your name',2,100), email,
    company: string(data.company ?? '', 'your organization',0,140), phone
  };
}
async function readJson(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > maxBytes) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new Invalid('Missing enquiry.');
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let size = 0, raw = '';
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new RangeError(); }
      raw += decoder.decode(value,{stream:true});
    }
    raw += decoder.decode();
    return JSON.parse(raw);
  } finally { reader.releaseLock(); }
}

// No database, no payload logging and no client-controlled mail recipient.
export function createHandler({env = process.env, fetchImpl = fetch} = {}) {
  return async function handle(request) {
    if (request.method !== 'POST') return json(405,{error:'Use POST.'},{Allow:'POST'});
    if (request.headers.get('origin') !== new URL(request.url).origin) return json(403,{error:'Submit from the KP Verse website.'});
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return json(415,{error:'Unsupported request format.'});
    let data;
    try { data = validate(await readJson(request)); }
    catch (error) {
      if (error instanceof RangeError) return json(413,{error:'Your enquiry is too large.'});
      return json(400,{error:error instanceof Invalid ? error.message : 'Invalid enquiry.'});
    }
    const key = env.BUSINESS_RESEND_API_KEY, from = env.BUSINESS_EMAIL_FROM, to = env.BUSINESS_EMAIL_TO;
    if (!key || !from || !to || !emailPattern.test(to)) return json(503,{error:'Enquiry delivery is unavailable. Please email Kanan directly.'});
    // Stable across retries: same validated data and submission nonce => same reference and provider key.
    const digest = createHash('sha256').update(JSON.stringify(data)).digest('hex');
    const reference = 'KP-' + digest.slice(0,24).toUpperCase();
    const message = [
      'New KP Verse business enquiry', 'Reference: ' + reference, '',
      'Client type: ' + data.clientType, 'Services: ' + data.services.join(', '),
      'Title: ' + data.title, 'Budget: ' + data.budget, 'Timeline: ' + data.timeline, '',
      'Name: ' + data.name, 'Email: ' + data.email, 'Organization: ' + (data.company || 'Not provided'),
      'Phone: ' + (data.phone || 'Not provided'), '', 'Project requirements:', data.requirements,
      '', 'Contact consent: given'
    ].join('\n');
    try {
      const response = await fetchImpl('https://api.resend.com/emails',{
        method:'POST', signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'kp-business/'+digest},
        body:JSON.stringify({from,to:[to],reply_to:data.email,subject:'KP Verse business enquiry '+reference,text:message})
      });
      if (!response.ok) return json(502,{error:'Enquiry delivery failed. Please retry or email Kanan directly.'});
      const result = await response.json();
      if (!result || typeof result.id !== 'string' || !result.id) return json(502,{error:'Delivery could not be confirmed. Please retry or email Kanan directly.'});
      return json(200,{ok:true,reference});
    } catch {
      return json(502,{error:'Delivery could not be confirmed. Please retry or email Kanan directly.'});
    }
  };
}
export default createHandler();
