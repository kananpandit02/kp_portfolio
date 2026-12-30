// Pure announcement validation and selection shared by browser and tests.
import {extras,targetOK} from './notice-model.mjs';
export const PAGES=['index','about','education','skills','projects','experience','case-studies','business','contact','daily-tools'];
const CHANNELS=['ticker','banner','popup','center'];
const PRIORITIES={important:4,warning:3,success:2,info:1};
const CATEGORIES=['Business','Innovation','Career','Research','Projects','Website update','General'];
const ID=/^[a-z0-9][a-z0-9-]{0,63}$/;
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
function date(value){
 if(value===null||value===undefined)return null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)||!Number.isFinite(Date.parse(value)))return NaN;
 return Date.parse(value);
}
function pages(value){return Array.isArray(value)&&value.length>0&&value.every(x=>x==='*'||PAGES.includes(x))&&new Set(value).size===value.length;}
const target=(list,page)=>list.includes('*')||list.includes(page);
export function safeHref(value){
 if(value==='tools/bengali-calendar.html'||value==='daily-tools.html#app-update')return true;
 if(typeof value!=='string'||value.length>150)return false;
 return /^(?:index|about|education|skills|projects|experience|case-studies|business|contact)\.html(?:#[A-Za-z][\w-]{0,80})?$/.test(value);
}
export function normalizeConfig(raw){
 if(!raw||raw.enabled!==true||!Array.isArray(raw.announcements))return {enabled:false,tickerSpeed:52,popupDelayMs:6000,items:[]};
 const items=[],ids=new Set();
 for(const x of raw.announcements.slice(0,50)){
  if(!x||typeof x!=='object'||!ID.test(x.id||'')||ids.has(x.id)||!Number.isInteger(x.version)||x.version<1||x.version>9999||
    !CATEGORIES.includes(x.category)||!Object.hasOwn(PRIORITIES,x.priority)||!text(x.title,120)||!text(x.message,450)||
    (x.href!=='none'&&!text(x.cta,60))||(!safeHref(x.href)&&!targetOK(x))||!pages(x.pages)||!Array.isArray(x.channels)||!x.channels.length||
    !x.channels.every(c=>CHANNELS.includes(c))||new Set(x.channels).size!==x.channels.length||
    (x.popupPages!==undefined&&!pages(x.popupPages)))continue;
  const start=date(x.start),end=date(x.end);
  if(Number.isNaN(start)||Number.isNaN(end)||(start!==null&&end!==null&&end<=start))continue;
  let options;
  try{options=extras(x);}catch{continue;}
  if(options.state!=='live')continue;
  ids.add(x.id);
  items.push({...options,id:x.id,metricId:x.metricId||x.id,key:x.id+'@'+x.version,category:x.category,priority:x.priority,title:x.title.trim(),message:x.message.trim(),cta:x.href==='none'?'':x.cta.trim(),href:x.href,start,end,pages:x.pages.slice(),popupPages:(x.popupPages||x.pages).slice(),channels:x.channels.slice()});
 }
 return {enabled:true,tickerSpeed:Number.isFinite(raw.tickerSpeed)?Math.min(100,Math.max(24,raw.tickerSpeed)):52,popupDelayMs:Number.isFinite(raw.popupDelayMs)?Math.min(30000,Math.max(3500,raw.popupDelayMs)):6000,items};
}
export const activeItems=(config,page,now=Date.now())=>config.enabled&&PAGES.includes(page)?config.items.filter(x=>target(x.pages,page)&&(x.start===null||now>=x.start)&&(x.end===null||now<x.end)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||PRIORITIES[b.priority]-PRIORITIES[a.priority]):[];
export const channelItems=(items,channel)=>items.filter(x=>x.channels.includes(channel));
export const selectPopup=(items,page,prefs,shown)=>shown?null:items.find(x=>x.channels.includes('popup')&&target(x.popupPages,page)&&!prefs.dismissed.includes(x.key))||null;
export const selectBanner=(items,prefs)=>items.find(x=>x.channels.includes('banner')&&!prefs.dismissed.includes(x.key))||null;
export const unreadCount=(items,prefs)=>channelItems(items,'center').filter(x=>!prefs.read.includes(x.key)).length;
const KEY=/^[a-z0-9][a-z0-9-]{0,63}@[1-9]\d{0,3}$/;
export function normalizePrefs(raw){
 const list=x=>Array.isArray(x)?[...new Set(x.filter(v=>typeof v==='string'&&KEY.test(v)))].slice(-250):[];
 return {read:list(raw?.read),dismissed:list(raw?.dismissed)};
}
export function updatePrefs(prefs,key,action){
 const next=normalizePrefs(prefs);
 if(typeof key!=='string'||!KEY.test(key))return next;
 if(action==='read'||action==='dismiss')next.read.push(key);
 if(action==='dismiss')next.dismissed.push(key);
 return normalizePrefs(next);
}
export function canAutoOpen({hidden=false,interacted=false,scrollY=0,blocked=false,sessionAvailable=true}={}){
 return sessionAvailable&&!hidden&&!interacted&&scrollY<=40&&!blocked;
}

// One original group plus enough copies to cover a full viewport after one scroll cycle.
export function tickerLayout(groupWidth,viewportWidth,speed){
 if(!Number.isFinite(groupWidth)||groupWidth<=0||!Number.isFinite(viewportWidth)||viewportWidth<=0||!Number.isFinite(speed)||speed<=0)return null;
 return {copies:Math.max(1,Math.ceil(viewportWidth/groupWidth)),distance:groupWidth,duration:Math.max(10,groupWidth/speed)};
}
