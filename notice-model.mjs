export const tools = 'age-calculator ats-checker bengali-calendar biodata-maker cheque-helper form-pad gst-invoice hardware-tester id-card-sheet image-resizer investment-calc letter-maker math-studio notice-maker passport-sheet pdf-compressor pdf-editor pdf-merge pdf-nup pdf-organizer pdf-reader pdf-unlocker percentage-emi photo-sign-joiner privacy-blur qr-generator qr-scanner receipt-cash self-attested signature-cleaner ssc-photo-resizer unit-converter whatsapp-direct word-counter'.split(' ').map(name=>'tools/'+name+'.html');
export const types = {
  General:['ℹ','General information','#2563eb'], Feature:['✦','New feature','#047857'],
  Special:['★','Special announcement','#7c3aed'], Maintenance:['⚙','Maintenance','#b45309'],
  Urgent:['!','Urgent alert','#be123c'], Offer:['🎁','Special offer','#a21caf'],
  Fix:['✓','Bug fixed','#0f766e'], Update:['↑','App update','#4338ca']
};
export const states={live:'Live / scheduled',draft:'Draft',paused:'Paused',archived:'Archived'};
export const destinations={none:'No link · Information only','daily-tools.html':'KP ToolVerse Home',
  'daily-tools.html#app-update':'App Update · Android','tools/bengali-calendar.html':'Bengali Calendar · বাংলা পঞ্জিকা',
  external:'Custom website',youtube:'YouTube',whatsapp:'WhatsApp',document:'PDF / Document'};
export const externalKinds=['external','youtube','whatsapp','document'];
export function httpsURL(value, kind='external'){
  if(typeof value!=='string'||value.length>1024||!/^https:\/\//i.test(value)||/[\s\\]/.test(value))return false;
  try{
    const u=new URL(value);
    if(u.username||u.password||!u.hostname)return false;
    if(kind==='youtube')return ['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(u.hostname);
    if(kind==='whatsapp')return ['wa.me','api.whatsapp.com','www.whatsapp.com','chat.whatsapp.com','whatsapp.com'].includes(u.hostname);
    return true;
  }catch{return false;}
}
export function targetOK(x){
  return externalKinds.includes(x.href)?httpsURL(x.url,x.href):Object.hasOwn(destinations,x.href)||tools.includes(x.href);
}
export function targetURL(x){
  if(x.href==='none')return '';
  return externalKinds.includes(x.href)?x.url:'/'+x.href;
}
export const periods={once:0,daily:86400000,weekly:604800000};
export const languages={auto:'Any language',bn:'বাংলা',en:'English',hi:'हिन्दी'};
export function localize(item,language){
  const copy=item.translations?.[language];
  return copy?.title?{...item,...copy,lang:language}:item;
}
export function extras(x){
  const {state='live',kind='General',lang='auto',repeat='once',image='',until=null}=x;
  if(!Object.hasOwn(states,state)||!Object.hasOwn(types,kind)||!Object.hasOwn(languages,lang)||!Object.hasOwn(periods,repeat))throw Error('Invalid notice settings.');
  if(image!==''&&!httpsURL(image))throw Error('Enter an HTTPS image URL.');
  const start=x.start??null,end=x.end??null;
  for(const date of [start,end,until]){
    if(date===null)continue;
    if(typeof date!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(date)||!Number.isFinite(Date.parse(date)))throw Error('Invalid date.');
  }
  if(start&&end&&Date.parse(start)>=Date.parse(end))throw Error('Expiry must be after start.');
  if(repeat!=='once'&&(!start||!end||Date.parse(end)-Date.parse(start)>periods[repeat]))throw Error('Set the first start and end within one repeat period.');
  if(until&&(!start||Date.parse(until)<=Date.parse(start)))throw Error('Stop repeating must be after start.');
  const translations={};
  for(const code of ['bn','hi','en']){
    const copy=x.translations?.[code];
    if(!copy)continue;
    const data={};
    for(const [field,max] of [['title',120],['message',450],['cta',60]]){
      const value=copy[field];
      if(!value)continue;
      if(typeof value!=='string'||value.length>max)throw Error('Invalid '+code+' '+field);
      if(value.trim())data[field]=value.trim();
    }
    if(!Object.keys(data).length)continue;
    if(!data.title||!data.message)throw Error('Complete the '+languages[code]+' title and message.');
    translations[code]=data;
  }
  return {state,kind,lang,repeat,image,translations,until:repeat==='once'?null:until,start,end,pinned:x.pinned===true,once:x.once===true,
    ...(externalKinds.includes(x.href)?{url:x.url}:{})};
}
// Only send active windows to the browser and the legacy Android polling client.
export function publicNotices(config,now=Date.now()){
  const list=[];
  for(const x of config.enabled?config.announcements:[]){
    let opts;
    try{opts=extras(x);}catch{continue;}
    if(opts.state!=='live'||(opts.start&&Date.parse(opts.start)>now)||(opts.until&&now>=Date.parse(opts.until)))continue;
    const item={...x};
    if(opts.repeat!=='once'){
      const period=periods[opts.repeat],n=Math.floor((now-Date.parse(opts.start))/period);
      item.start=new Date(Date.parse(opts.start)+n*period).toISOString();
      item.end=new Date(Math.min(Date.parse(opts.end)+n*period,opts.until?Date.parse(opts.until):Infinity)).toISOString();
      item.id=x.id.slice(0,53)+'-r'+n;
      item.metricId=x.id;
      item.repeat='once';
      item.until=null;
    }
    if(item.end&&now>=Date.parse(item.end))continue;
    if(!externalKinds.includes(item.href))item.url=targetURL(item);
    list.push(item);
  }
  // Retain publication order for Android, which only reads the first entry.
  return {...config,announcements:list};
}
