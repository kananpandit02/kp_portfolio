import {types} from './notice-model.mjs';

const sent=new Set();
export function count(item,event){
  if(!item.metricId || navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
  const key=item.key+'-'+event;
  if(sent.has(key))return;
  sent.add(key);
  fetch('/api/announcements',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:item.metricId,event}),keepalive:true}).catch(()=>{});
}
const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting && entry.intersectionRatio>=0.25 && !document.hidden){
      count(entry.target.noticeItem,'views');
      observer.unobserve(entry.target);
    }
  }
},{threshold:0.25}):null;
export function watch(node,item){
  node.noticeItem=item;
  if(item.metricId && !sent.has(item.key+'-views'))observer?.observe(node);
}
export function decorate(node,item){
  if(item.festival)return;
  const [icon,label,color]=types[item.kind];
  const badge=document.createElement('span');
  badge.textContent=(item.pinned?'📌 ':'')+icon+' '+label;
  badge.style.cssText='display:inline-block;border-radius:20px;padding:4px 10px;font-size:.78rem;font-weight:700;margin:0 0 8px;background:'+color+';color:white';
  if(item.lang!=='auto')node.lang=item.lang;
  if(item.image){
    const img=document.createElement('img');
    img.alt='';img.referrerPolicy='no-referrer';img.loading='lazy';
    img.style.cssText='display:block;max-height:190px;width:100%;object-fit:cover;border-radius:12px;margin:4px 0 10px';
    img.onerror=()=>img.remove();img.src=item.image;node.prepend(img);
  }
  node.prepend(badge);
}
const historyKey='kp-notice-history', optionsKey='kp-notice-settings';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}
}
function store(key,obj){try{localStorage.setItem(key,JSON.stringify(obj));}catch{}}
export const settings=read(optionsKey,{});
export function rememberNotices(list){
  if(!list.length)return;
  const fresh=list.map(({key,title,message})=>({key,title,message,time:Date.now()}));
  const old=read(historyKey,[]);
  store(historyKey,[...fresh,...(Array.isArray(old)?old:[]).filter(x=>!fresh.some(y=>y.key===x?.key))].slice(0,30));
}
export function preferences(dialog,refresh){
  const section=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent='Web preferences & history';
  section.style.cssText='text-align:left;margin:14px 0;overflow-wrap:anywhere';
  summary.style.cursor='pointer';
  section.append(summary);
  for(const key of ['popup','banner','ticker','center']){
    const label=document.createElement('label'),box=document.createElement('input');
    label.style.cssText='display:inline-flex;gap:6px;align-items:center;padding:10px 10px 10px 0;text-transform:capitalize';
    box.type='checkbox';box.checked=settings[key]!==false;
    box.onchange=()=>{settings[key]=box.checked;store(optionsKey,settings);refresh();};
    label.append(box,key==='center'?'Bell':key);section.append(label);
  }
  const history=document.createElement('div');
  const list=read(historyKey,[]);
  const caption=document.createElement('p');
  caption.textContent='Recent bell notices · saved on this device';
  history.append(caption);
  for(const item of Array.isArray(list)?list:[]){
    if(!item?.title)continue;
    const row=document.createElement('details'),heading=document.createElement('summary'),copy=document.createElement('p');
    heading.textContent=item.title;heading.style.cssText='font-weight:600;cursor:pointer;margin:8px 0';
    copy.textContent=item.message;row.append(heading,copy);history.append(row);
  }
  const clear=document.createElement('button');
  clear.type='button';clear.className='kp-ann-secondary';clear.textContent='Clear history';
  clear.onclick=()=>{store(historyKey,[]);history.replaceChildren();};
  history.append(clear);section.append(history);dialog.append(section);
}
export function enableSwipe(card,dismiss){
  let start;
  card.style.touchAction='pan-y';
  card.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||e.target.closest('button,a'))return;
    start=[e.clientX,e.clientY];card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointercancel',()=>{start=null;});
  card.addEventListener('pointerup',e=>{
    if(!start)return;
    const [x,y]=start;start=null;
    if(Math.abs(e.clientX-x)>75 && Math.abs(e.clientY-y)<40)dismiss();
  });
}
