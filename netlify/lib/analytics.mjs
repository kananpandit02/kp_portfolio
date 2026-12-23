import {createHmac,createHash,timingSafeEqual} from 'node:crypto';

const pages = ['index','about','education','skills','projects','experience','case-studies','business','contact'];
const kinds = ['page_view','resume_click','kai_open','enquiry_success','heartbeat'];
const devices = ['desktop','tablet','mobile','unknown'];
const sources = ['direct','internal','search','social','external'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const bot = /bot\b|crawler|spider|headless|python-requests|curl\/|wget\/|preview|lighthouse|slurp|facebookexternalhit/i;
export const json = (status,payload,extra={})=>Response.json(payload,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const unavailable = ()=>json(503,{error:'Analytics unavailable.'});
const sameOrigin = req=>req.headers.get('origin')===new URL(req.url).origin;
const privacy = req=>req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1';
function configured(env) {
 try { const u=new URL(env.ANALYTICS_SUPABASE_URL);return u.protocol==='https:'&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash&&!!env.ANALYTICS_SUPABASE_KEY&&typeof env.ANALYTICS_HASH_SECRET==='string'&&env.ANALYTICS_HASH_SECRET.length>=32;}catch{return false;}
}
export async function rpc(env,fetchImpl,name,body) {
 const key=env.ANALYTICS_SUPABASE_KEY;
 const headers={'Content-Type':'application/json',apikey:key};
 // Legacy service-role JWTs require Authorization; secret keys use the apikey header.
 if(!key.startsWith('sb_secret_')) headers.Authorization='Bearer '+key;
 const response=await fetchImpl(new URL('/rest/v1/rpc/'+name,env.ANALYTICS_SUPABASE_URL),{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
 if(!response.ok) throw Error('Analytics storage unavailable');
 return await response.json();
}
async function read(req) {
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))throw Error('format');
 if(Number(req.headers.get('content-length')||0)>4096)throw Error('size');
 const reader=req.body?.getReader();if(!reader)throw Error('body');
 const decoder=new TextDecoder('utf-8',{fatal:true});let text='',size=0;
 try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();throw Error('size');}text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}finally{reader.releaseLock();}
}
function validPublic(data) {
 return data && ['visitors','views','today','active','countries'].every(k=>Number.isSafeInteger(data[k])&&data[k]>=0)&&typeof data.since==='string'&&Number.isFinite(Date.parse(data.since));
}
export function makeEvent({env=process.env,fetchImpl=fetch}={}) {
 return async(req,context={})=>{
  if(req.method!=='POST')return json(405,{error:'Use POST.'},{Allow:'POST'});
  if(!sameOrigin(req))return json(403,{error:'Use the website.'});
  if(privacy(req)||bot.test(req.headers.get('user-agent')||'')||!req.headers.get('user-agent'))return json(200,{recorded:false});
  let d;
  try {d=await read(req);if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!['consent','visitor','id','kind','page','device','source'].includes(k))||
    d.consent!==true||typeof d.visitor!=='string'||!uuid.test(d.visitor)||typeof d.id!=='string'||!uuid.test(d.id)||
    !kinds.includes(d.kind)||!pages.includes(d.page)||!devices.includes(d.device)||!sources.includes(d.source)||
    (d.kind==='enquiry_success'&&d.page!=='business'))throw Error('invalid');}catch{return json(400,{error:'Invalid analytics event.'});}
  if(!configured(env))return unavailable();
  // Store only an HMAC of the random opt-in browser ID, never IP, full URL, raw UA or referrer.
  const visitor=createHmac('sha256',env.ANALYTICS_HASH_SECRET).update(d.visitor.toLowerCase()).digest('hex');
  const country=context.geo?.country?.code;
  try {
   const recorded=await rpc(env,fetchImpl,'kp_analytics_record',{p_id:d.id.toLowerCase(),p_visitor:visitor,p_kind:d.kind,p_page:d.page,p_device:d.device,p_source:d.source,p_country:typeof country==='string'&&/^[A-Z]{2}$/.test(country)?country:null});
   if(typeof recorded!=='boolean')return unavailable();
   return json(200,{recorded});
  }catch{return unavailable();}
 };
}
export function makeSummary({env=process.env,fetchImpl=fetch}={}) {
 return async req=>{
  if(req.method!=='GET')return json(405,{error:'Use GET.'},{Allow:'GET'});
  if(!configured(env))return unavailable();
  try{const d=await rpc(env,fetchImpl,'kp_analytics_summary',{});if(!validPublic(d))return unavailable();
   const {visitors,views,today,active,countries,since}=d;return json(200,{visitors,views,today,active,countries,since});
  }catch{return unavailable();}
 };
}
function authorized(req,token) {
 if(typeof token!=='string'||token.length<32)return false;
 const value=req.headers.get('authorization')||'';
 if(!value.startsWith('Bearer ')||value.length>1024)return false;
 const digest=s=>createHash('sha256').update(s).digest();
 return timingSafeEqual(digest(value.slice(7)),digest(token));
}
export function makeAdmin({env=process.env,fetchImpl=fetch}={}) {
 return async req=>{
  if(req.method!=='POST')return json(405,{error:'Use POST.'},{Allow:'POST'});
  if(!sameOrigin(req))return json(403,{error:'Use the website.'});
  if(!authorized(req,env.ANALYTICS_ADMIN_TOKEN))return json(401,{error:'Access denied.'});
  if(!configured(env))return unavailable();
  let range;try{const d=await read(req);range=d?.days;if(![0,1,7,30].includes(range)||Object.keys(d).length!==1)throw Error('range');}catch{return json(400,{error:'Invalid range.'});}
  try{const data=await rpc(env,fetchImpl,'kp_analytics_report',{p_days:range});
   if(!data||typeof data!=='object'||!Array.isArray(data.daily)||!Array.isArray(data.pages)||!Array.isArray(data.devices)||!Array.isArray(data.sources)||!Array.isArray(data.countries)||!data.totals)return unavailable();
   return json(200,data);
  }catch{return unavailable();}
 };
}
