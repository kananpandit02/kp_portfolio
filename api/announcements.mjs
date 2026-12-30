import defaultConfig from '../announcements.json' with { type: 'json' };
import { normalizeConfig } from '../announcements-core.mjs';
import { activeGreetings } from '../greetings-core.mjs';
import { publicNotices } from '../notice-model.mjs';
import { clientIp, isAllowedOrigin, isRateLimited, json, readBoundedJson } from './_lib/http.mjs';
import { getSql } from './_lib/db.mjs';

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=60',
  'X-Content-Type-Options': 'nosniff'
};

const DEFAULT_CONTROLS = {
  availability: { visible: true, text: 'Open to AI/ML & Generative AI opportunities', tone: 'emerald' },
  kai: { enabled: true, model: 'openrouter/free' },
  links: { resume: '', github: '', linkedin: '' },
  upiSupport: { enabled: true, upiId: 'kananpandit@upi', payeeName: 'Kanan Pandit', amount: '', note: 'Support KP Daily Tools' },
  products: {}
};

const DEFAULT_NOTICES = {
  enabled: true,
  notices: [
    {
      id: 'jan-02-form-start',
      category: 'General',
      status: 'upcoming',
      startLabel: 'From 02 Jan',
      startLabelBn: '০২ জানু থেকে',
      startLabelHi: '02 जन से',
      endLabel: 'Starts 02 Jan',
      endLabelBn: 'শুরু ০২ জানু',
      endLabelHi: 'शुरू 02 जन',
      title: 'Online Form Fill-Up Starting from 02 Jan — Need Assistance? Contact Me',
      titleBn: '০২ জানুয়ারি থেকে অনলাইন ফর্ম ফিলাপ শুরু — সাহায্যের জন্য যোগাযোগ করুন',
      titleHi: '02 जनवरी से ऑनलाइन फ़ॉर्म भरना शुरू — मदद के लिए संपर्क करें',
      details: 'New online form fill-ups start from 02 Jan. If you need help filling out forms, resizing photos/signatures to exact KB, merging PDFs, or completing fee payments, contact me directly.',
      detailsBn: 'আগামী ০২ জানুয়ারি থেকে নতুন অনলাইন ফর্ম ফিলাপ শুরু হচ্ছে। ফর্ম ফিলাপ, ছবি/স্বাক্ষরের KB সাইজ ঠিক করা, PDF মার্জ বা ফি পেমেন্টে সাহায্য চাইলে সরাসরি যোগাযোগ করুন।',
      detailsHi: '02 जनवरी से नए ऑनलाइन फ़ॉर्म भरना शुरू हो रहे हैं। फ़ॉर्म भरने, फ़ोटो/हस्ताक्षर का KB साइज ठीक करने, PDF मर्ज करने या फ़ीस पेमेंट में मदद के लिए सीधे संपर्क करें।',
      cta: 'Contact for Assistance',
      ctaBn: 'সাহায্যের জন্য যোগাযোগ করুন',
      ctaHi: 'मदद के लिए संपर्क करें',
      href: 'contact.html#contact'
    },
    {
      id: 'admission-dec-24',
      category: 'Admission',
      status: 'active',
      startLabel: 'From 24 Dec',
      startLabelBn: '২৪ ডিসে থেকে',
      endLabel: 'Open',
      endLabelBn: 'চলছে',
      title: 'College Admission & Form Fill Assistance',
      titleBn: 'কলেজ ভর্তি ও অনলাইন ফর্ম ফিলাপ সহায়তা',
      details: 'Need help filling online admission forms, resizing photos/signatures to exact KB, merging mark-sheet PDFs, or completing application fee payments?',
      detailsBn: 'কলেজ ভর্তির অনলাইন ফর্ম ফিলাপ, ছবি/স্বাক্ষর রিসাইজ, মার্কশিট PDF মার্জ বা আবেদন ফি পেমেন্ট করতে সাহায্য লাগলে যোগাযোগ করুন।',
      cta: 'Request Form-Fill Help',
      ctaBn: 'ফর্ম ফিলাপ সাহায্য নিন',
      href: 'contact.html#contact'
    },
    {
      id: 'exam-doc-prep',
      category: 'Exam',
      status: 'active',
      startLabel: 'Daily',
      endLabel: 'Always Open',
      title: 'Exam & Portal Document Prep (Photo KB + PDF Merge)',
      details: 'Fast 1-on-1 help preparing admit card photos, signatures, caste/income PDFs, and fee receipts to portal rules.',
      cta: 'Get Document Help',
      href: 'contact.html#contact'
    }
  ]
};

export async function GET(request) {
  const url = request?.url ? new URL(request.url) : null;
  const type = url?.searchParams.get('type');
  const sql = getSql();
  if (type === 'greetings') {
    try {
      const rows = sql ? await sql`select value from public.site_settings where key = 'greetings' limit 1` : [];
      return Response.json({greetings:activeGreetings(rows[0]?.value)}, {
        headers:{...HEADERS, 'Cache-Control':'public, max-age=15'}
      });
    } catch {
      return Response.json({greetings:[]}, {status:503, headers:{'Cache-Control':'no-store'}});
    }
  }

  if (type === 'controls') {
    if (!sql) return Response.json(DEFAULT_CONTROLS, { headers: HEADERS });
    try {
      const rows = await sql`select value from public.site_settings where key = 'site_controls' limit 1`;
      const val = rows[0]?.value;
      return Response.json(val && typeof val === 'object' ? { ...DEFAULT_CONTROLS, ...val } : DEFAULT_CONTROLS, { headers: HEADERS });
    } catch {
      return Response.json(DEFAULT_CONTROLS, { headers: HEADERS });
    }
  }

  if (type === 'notices') {
    if (!sql) return Response.json(DEFAULT_NOTICES, { headers: HEADERS });
    try {
      const rows = await sql`select value from public.site_settings where key = 'daily_notices' limit 1`;
      const val = rows[0]?.value;
      return Response.json(val && typeof val === 'object' ? { ...DEFAULT_NOTICES, ...val } : DEFAULT_NOTICES, { headers: HEADERS });
    } catch {
      return Response.json(DEFAULT_NOTICES, { headers: HEADERS });
    }
  }

  if (!sql) {
    return Response.json(defaultConfig, { headers: HEADERS });
  }
  try {
    const rows = await sql`select value from public.site_settings where key = 'announcements' limit 1`;
    const candidate = rows[0]?.value;
    if (!candidate || typeof candidate !== 'object') {
      return Response.json(defaultConfig, { headers: HEADERS });
    }
    const visible=publicNotices(candidate);
    const valid=new Set(normalizeConfig(visible).items.map(x=>x.id));
    visible.announcements=visible.announcements.filter(x=>valid.has(x.id));
    return Response.json(visible, { headers: {...HEADERS,'Cache-Control':'public, max-age=15'} });
  } catch {
    return Response.json(defaultConfig, { headers: HEADERS });
  }
}

// Count events without retaining individual visitor identifiers.
export async function POST(request) {
  if(!isAllowedOrigin(request))return json(403,{ok:false});
  if(isRateLimited('notice-events',clientIp(request),{limit:60}))return json(429,{ok:false});
  let data;
  try { data=await readBoundedJson(request,512); } catch {return json(400,{ok:false});}
  const {id,event}=data||{};
  if(!/^[a-z0-9-]{1,64}$/.test(id)||!['views','clicks','dismissals'].includes(event))return json(400,{ok:false});
  const sql=getSql();
  if(!sql)return json(503,{ok:false});
  try {
    const rows=await sql`select value from public.site_settings where key='announcements'`;
    const cfg=rows[0]?.value||defaultConfig;
    if(!publicNotices(cfg).announcements.some(x=>x.id===id))return json(404,{ok:false});
    const key='notice-stats:'+id;
    await sql`insert into public.site_settings as counters (key,value,updated_at)
      values (${key},jsonb_build_object(${event}::text,1),now())
      on conflict(key) do update set value=counters.value ||
        jsonb_build_object(${event}::text,coalesce((counters.value->>${event}::text)::bigint,0)+1),updated_at=now()`;
    return json(200,{ok:true});
  }catch{return json(503,{ok:false});}
}
