// Times in the editor are Kolkata wall times. Never use the host's time zone.
export const themes = ['gold','lotus','sky','forest'];
export const channels = ['center','banner','popup','android'];
// West Bengal Finance Department 2027 holiday schedule. Only fixed holidays repeat.
// https://images.assettype.com/eisamay/2026-12-03/wic4stzg/West_Bengal_Holiday_List_2027.pdf
const holidays = [
  ['new-year','01-01','gold','Happy New Year!','শুভ নববর্ষ!','नव वर्ष की शुभकामनाएँ!'],
  ['republic','01-26','forest','Happy Republic Day!','শুভ প্রজাতন্ত্র দিবস!','गणतंत्र दिवस की शुभकामनाएँ!'],
  ['saraswati','2027-02-11','gold','Happy Saraswati Puja!','শুভ সরস্বতী পূজা!','सरस्वती पूजा की शुभकामनाएँ!'],
  ['eid','2027-03-10','forest','Eid Mubarak!','ঈদ মোবারক!','ईद मुबारक!'],
  ['dol','2027-03-22','lotus','Happy Dol Jatra!','শুভ দোলযাত্রা!','दोल यात्रा की शुभकामनाएँ!'],
  ['holi','2027-03-23','lotus','Happy Holi!','শুভ হোলি!','होली की शुभकामनाएँ!'],
  ['poila','2027-04-15','lotus','Shubho Noboborsho!','শুভ বাংলা নববর্ষ!','बंगाली नव वर्ष की शुभकामनाएँ!'],
  ['independence','08-15','forest','Happy Independence Day!','শুভ স্বাধীনতা দিবস!','स्वतंत्रता दिवस की शुभकामनाएँ!'],
  ['teachers','09-05','sky','Happy Teachers’ Day!','শুভ শিক্ষক দিবস!','शिक्षक दिवस की शुभकामনाएँ!'],
  ['puja','2027-10-07','lotus','Happy Durga Puja!','শুভ দুর্গাপূজা!','दुर्गा पूजा की शुभकामनाएँ!'],
  ['bijoya','2027-10-10','gold','Shubho Bijoya!','শুভ বিজয়া!','विजयादशमी की शुभकामनाएँ!'],
  ['kali','2027-10-28','lotus','Happy Kali Puja!','শুভ কালীপূজা!','काली पूजा की शुभकामनाएँ!'],
  // https://www.timeanddate.com/holidays/india/2027
  ['diwali','2027-10-29','gold','Happy Diwali!','শুভ দীপাবলি!','दीपावली की शुभकामनाएँ!'],
  ['christmas','12-25','forest','Merry Christmas!','শুভ বড়দিন!','क्रिसमस की शुभकामनाएँ!']
];
const messages = {
  bn:'আপনার আর আপনার প্রিয়জনদের দিনটি আনন্দে কাটুক। KP ToolVerse-এর পক্ষ থেকে আন্তরিক শুভেচ্ছা।',
  en:'Wishing you and your loved ones a joyful day, from everyone at KP ToolVerse.',
  hi:'आपका दिन अपनों के साथ खुशियों से भरा रहे। KP ToolVerse की ओर से हार्दिक शुभकामनाएँ।'
};
export function presetText(id, lang) {
  const row = holidays.find(h => h[0] === id);
  return { title:row[{en:3,bn:4,hi:5}[lang]], message:messages[lang] };
}
export function istDate(ms = Date.now()) {
  return new Date(ms + 330 * 60000).toISOString().slice(0,10);
}
export function defaults() {
  return {enabled:false, automatic:true, events:holidays.map(([id,day,theme]) => {
    const yearly = day.length === 5;
    const date = yearly ? '2027-' + day : day;
    return {id, enabled:id !== 'eid', lang:'bn', theme, yearly, start:date+'T00:00',
      end:istDate(Date.parse(date+'T00:00+05:30')+86400000)+'T00:00',
      channels:[...channels], ...presetText(id,'bn')};
  })};
}
export const isPreset = id => holidays.some(h => h[0] === id);
function parse(s) {
  if (typeof s !== 'string' || !/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(s)) return NaN;
  const n = Date.parse(s+'Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0,16) === s ? n-19800000 : NaN;
}
export function validateGreetings(raw) {
  if (!raw || typeof raw.enabled !== 'boolean' || typeof raw.automatic !== 'boolean' ||
      !Array.isArray(raw.events) || raw.events.length > 33) throw Error('Use up to 33 greetings.');
  const ids = new Set();
  const events = raw.events.map((e,i) => {
    const fail = msg => { throw Error('Greeting '+(i+1)+': '+msg); };
    if (!e || typeof e.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(e.id) || ids.has(e.id)) fail('Invalid or duplicate ID.');
    ids.add(e.id);
    if (!['bn','hi','en'].includes(e.lang) || !themes.includes(e.theme) ||
        typeof e.enabled !== 'boolean' || typeof e.yearly !== 'boolean') fail('Invalid settings.');
    const start = parse(e.start), end = parse(e.end);
    if (!(end > start) || end-start > 31*86400000) fail('End must follow start by at most 31 days.');
    if (!Array.isArray(e.channels) || !e.channels.length || !e.channels.every(c => channels.includes(c))) fail('Choose a destination.');
    for (const [key,max] of [['title',100],['message',320]]) {
      if (typeof e[key] !== 'string' || !e[key].trim() || e[key].length>max) fail('Check '+key+' (1–'+max+').');
    }
    return {id:e.id, title:e.title.trim(), message:e.message.trim(), lang:e.lang, theme:e.theme,
      enabled:e.enabled, yearly:e.yearly, start:e.start, end:e.end, channels:[...new Set(e.channels)]};
  });
  return {enabled:raw.enabled, automatic:raw.automatic, events};
}
export function activeGreetings(config, now=Date.now()) {
  if (!config?.enabled) return [];
  const year = Number(istDate(now).slice(0,4));
  const result = [];
  for (const e of validateGreetings(config).events) {
    if (!e.enabled || (!config.automatic && isPreset(e.id))) continue;
    const first = Number(e.start.slice(0,4));
    for (const y of e.yearly ? [year-1, year] : [first]) {
      if (y < first) continue;
      const start = parse(y+e.start.slice(4));
      // Preserve the duration even when a recurring overnight window spans leap day.
      const end = start + (parse(e.end)-parse(e.start));
      if (!(start <= now && now < end)) continue;
      result.push({...e, id:'fest-'+e.id+'-'+y, start, end, android:e.channels.includes('android')});
    }
  }
  return result;
}
