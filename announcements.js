import {normalizeConfig,normalizePrefs,updatePrefs,activeItems,channelItems,selectPopup,selectBanner,unreadCount,canAutoOpen,tickerLayout} from './announcements-core.mjs';
import {greetingCard} from './greeting-card.mjs';

const nav=document.querySelector('.topbar .nav'),topbar=document.querySelector('.topbar');
const page=location.pathname.startsWith('/tools/')?'daily-tools':(location.pathname.split('/').filter(Boolean).pop()||'index').replace(/\.html$/i,'');
if(nav&&topbar)start().catch(()=>{ /* The site remains usable if announcements cannot load. */ });

async function start(){
 let interacted=false;
 const interact=()=>{interacted=true;};
 ['pointerdown','keydown','touchstart','submit'].forEach(event=>document.addEventListener(event,interact,{capture:true,passive:true,once:true}));
 window.addEventListener('scroll',()=>{if(window.scrollY>40)interacted=true;},{passive:true});
 let rawConfig=null;
 try{const live=await fetch('/api/announcements',{cache:'no-cache',signal:AbortSignal.timeout(6000)});if(live.ok)rawConfig=await live.json();}catch{}
 if(!rawConfig){const response=await fetch(new URL('./announcements.json',import.meta.url),{cache:'no-cache',signal:AbortSignal.timeout(8000)});if(!response.ok)return;rawConfig=await response.json();}
 const config=normalizeConfig(rawConfig);
 let greetings=[],loading=false;
 const storeKey='kp-announcements-v1',sessionKey='kp-announcement-popup-shown-v1';
 let prefs=normalizePrefs(null),sessionAvailable=true,shown=false,items=[],signature=null,opened=null,trigger=null,paused=false;
 try{prefs=normalizePrefs(JSON.parse(localStorage.getItem(storeKey)||'null'));}catch{}
 try{shown=sessionStorage.getItem(sessionKey)==='yes';sessionStorage.setItem(sessionKey,shown?'yes':'no');}catch{sessionAvailable=false;}
 const element=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const button=(text,cls)=>{const b=element('button',text,cls);b.type='button';return b;};
 const focus=(el)=>{if(el?.isConnected)el.focus({preventScroll:true});};
 const persist=()=>{try{localStorage.setItem(storeKey,JSON.stringify(prefs));}catch{}};
 const mark=(item,action='read')=>{prefs=updatePrefs(prefs,item.key,action);persist();updateBadge();};
 const bell=button('','kp-ann-bell');
 bell.setAttribute('aria-label','Notifications');bell.setAttribute('aria-haspopup','dialog');bell.setAttribute('aria-expanded','false');bell.setAttribute('aria-controls','kp-ann-dialog');
 bell.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
 const badge=element('span','','kp-ann-count');badge.hidden=true;badge.setAttribute('aria-hidden','true');bell.append(badge);
 const theme=nav.querySelector('.kp-theme');nav.insertBefore(bell,theme||null);topbar.classList.add('kp-ann-ready');
 // Retain the existing CV action in the expanded menu on narrow screens.
 const cv=nav.querySelector(':scope > .pill'),menu=nav.querySelector('.navlinks');
 if(cv&&menu){const mobileCV=cv.cloneNode(true);mobileCV.className='kp-ann-mobile-cv';mobileCV.addEventListener('click',()=>nav.querySelector('.menu-toggle[aria-expanded="true"]')?.click());menu.append(mobileCV);}
 const region=element('section',undefined,'kp-ann-region');region.setAttribute('aria-label','Website announcements');topbar.after(region);
 const ticker=element('div',undefined,'kp-ann-ticker'),tickerLabel=element('span','Updates','kp-ann-ticker-label');
 const viewport=element('div',undefined,'kp-ann-viewport'),track=element('div',undefined,'kp-ann-track'),pause=button('Pause','kp-ann-pause');
 viewport.tabIndex=0;viewport.setAttribute('aria-label','Announcement links');pause.setAttribute('aria-pressed','false');pause.setAttribute('aria-label','Pause announcement ticker');
 viewport.append(track);ticker.append(tickerLabel,viewport,pause);region.append(ticker);
 const banner=element('article',undefined,'kp-ann-banner');region.append(banner);
 const dialog=element('dialog',undefined,'kp-ann-dialog');dialog.id='kp-ann-dialog';dialog.setAttribute('aria-labelledby','kp-ann-heading');document.body.append(dialog);
 function updateBadge(){const n=unreadCount(items,prefs);badge.textContent=n>99?'99+':String(n);badge.hidden=!n;bell.setAttribute('aria-label','Notifications'+(n?', '+n+' unread':''));}
 function link(item,label=item.cta,cls='kp-ann-action'){
  const a=element('a',label,cls);a.href='/'+item.href;
  a.addEventListener('click',()=>{mark(item);if(dialog.open)dialog.close();});
  return a;
 }
 // Repeat the measured original group enough to cover any viewport, including wide desktops.
 function sizeTicker(){
  const group=track.firstElementChild;if(!group)return;
  const width=group.getBoundingClientRect().width;
  const layout=tickerLayout(width,viewport.clientWidth,config.tickerSpeed);if(!layout)return;
  const {copies,distance,duration}=layout;
  track.style.setProperty('--kp-ticker-distance',distance+'px');
  track.style.setProperty('--kp-ticker-duration',duration+'s');
  if(track.children.length===copies+1)return;
  track.querySelectorAll('.kp-ann-copy').forEach(el=>el.remove());
  for(let i=0;i<copies;i++){
   const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.classList.add('kp-ann-copy');
   clone.querySelectorAll('a').forEach((a,j)=>{a.tabIndex=-1;a.addEventListener('click',()=>mark(channelItems(items,'ticker')[j]));});
   track.append(clone);
  }
 }
 function renderTicker(){
  track.replaceChildren();const list=channelItems(items,'ticker');ticker.hidden=!list.length;if(!list.length)return;
  const group=element('div',undefined,'kp-ann-group');
  list.forEach(x=>{const a=link(x,x.title,'kp-ann-ticker-link');group.append(a);});
  track.append(group);requestAnimationFrame(sizeTicker);
 }
 function setPause(value){paused=value;ticker.classList.toggle('kp-ann-paused',paused);pause.textContent=paused?'Resume':'Pause';pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',(paused?'Resume':'Pause')+' announcement ticker');}
 pause.addEventListener('click',()=>setPause(!paused));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const onMotion=()=>{pause.hidden=motion.matches;};
 onMotion();motion.addEventListener?.('change',onMotion);
 window.addEventListener('resize',sizeTicker);
 if(globalThis.ResizeObserver)new ResizeObserver(sizeTicker).observe(viewport);
 document.fonts?.ready.then(sizeTicker);
 function renderBanner(){banner.replaceChildren();const item=selectBanner(items,prefs);banner.hidden=!item;region.hidden=ticker.hidden&&banner.hidden;if(!item)return;
  banner.dataset.priority=item.priority;
  const copy=element('div',undefined,'kp-ann-banner-copy');copy.append(element('strong',item.title),element('p',item.message));
  const close=button('×','kp-ann-close');close.setAttribute('aria-label','Dismiss '+item.title);close.addEventListener('click',()=>{mark(item,'dismiss');renderBanner();focus(bell);});
  banner.append(item.festival?greetingCard(item,false):copy,link(item),close);
 }
 function refresh(){
  const now=Date.now();
  items=[...greetings.filter(g=>g.start<=now && now<g.end),...activeItems(config,page,now)];
  const next=items.map(i=>i.festival?JSON.stringify(i):i.key).join('|');
  if(next!==signature){signature=next;renderTicker();renderBanner();if(dialog.open&&opened?.kind==='center')renderCenter();else if(dialog.open&&opened?.kind==='popup'&&!items.some(i=>i.key===opened.item.key))dialog.close();}
  region.hidden=!channelItems(items,'ticker').length&&!selectBanner(items,prefs);
  updateBadge();
 }
 function dialogHeader(title){
  const head=element('div',undefined,'kp-ann-dialog-head'),heading=element('h2',title);heading.id='kp-ann-heading';
  const close=button('×','kp-ann-close');close.setAttribute('aria-label','Close announcement');close.addEventListener('click',()=>dialog.close());head.append(heading,close);return head;
 }
 function renderCenter(){
  dialog.replaceChildren(dialogHeader('Notifications'));
  const list=channelItems(items,'center'),all=button('Mark all as read','kp-ann-secondary');all.disabled=!unreadCount(items,prefs);all.addEventListener('click',()=>{list.forEach(x=>mark(x));renderCenter();focus(dialog.querySelector('.kp-ann-close'));});
  dialog.append(all);
  const feed=element('div',undefined,'kp-ann-feed');
  if(!list.length)feed.append(element('p','No current announcements.'));
  list.forEach(x=>{
   const card=element('article',undefined,'kp-ann-notice');card.dataset.priority=x.priority;
   const top=element('div',undefined,'kp-ann-notice-head');top.append(element('span',x.category,'kp-ann-category'));
   if(!prefs.read.includes(x.key))top.append(element('span','Unread','kp-ann-unread'));
   if(x.festival)card.append(top,greetingCard(x,false));
   else card.append(top,element('h3',x.title),element('p',x.message));
   const actions=element('div',undefined,'kp-ann-actions');actions.append(link(x));
   if(!prefs.read.includes(x.key)){const read=button('Mark as read','kp-ann-secondary');read.addEventListener('click',()=>{mark(x);renderCenter();focus(dialog.querySelector('.kp-ann-close'));});actions.append(read);}
   if(prefs.dismissed.includes(x.key))card.append(element('small','Dismissed from popups and banners'));
   card.append(actions);feed.append(card);
  });dialog.append(feed);
 }
 function showDialog(kind,item=null){
  if(dialog.open||typeof dialog.showModal!=='function')return false;
  trigger=document.activeElement;opened={kind,item};
  dialog.classList.toggle('kp-ann-popup',kind==='popup');
  if(kind==='center')renderCenter();
  else{
   dialog.replaceChildren(dialogHeader("What's new"));
   const icon=element('div','✦','kp-ann-symbol');icon.setAttribute('aria-hidden','true');
   const title=element('h3',item.title,'kp-ann-popup-title'),copy=element('p',item.message);
   const never=element('label',undefined,'kp-ann-never'),check=document.createElement('input');check.type='checkbox';never.append(check,element('span',"Don't show this announcement again"));
   const later=button('Maybe later','kp-ann-secondary');
   const action=link(item);
   const dismiss=()=>{if(check.checked){mark(item,'dismiss');renderBanner();}else mark(item);};
   check.addEventListener('change',()=>{if(check.checked){mark(item,'dismiss');renderBanner();}else{prefs.dismissed=prefs.dismissed.filter(x=>x!==item.key);persist();renderBanner();}});
   later.addEventListener('click',()=>{dismiss();dialog.close();});
   if(item.festival)dialog.append(greetingCard(item),action,later);
   else dialog.append(icon,element('span',item.category,'kp-ann-category'),title,copy,action,never,later);
  }
  try{dialog.showModal();}catch{opened=null;return false;}
  bell.setAttribute('aria-expanded','true');focus(dialog.querySelector('.kp-ann-close'));return true;
 }
 dialog.addEventListener('close',()=>{bell.setAttribute('aria-expanded','false');if(opened?.kind==='popup')mark(opened.item);opened=null;if(trigger&&trigger!==document.body)focus(trigger);trigger=null;});
 bell.addEventListener('click',()=>{interacted=true;refresh();showDialog('center');});
 const busy=()=>Boolean(document.querySelector('.kai-x:not([hidden]),.ai-chatbot-btn.opened,#kp-welcome:not([hidden]),#kp-knowledge-bubble:not([hidden]),dialog[open],.navlinks.open,form[aria-busy="true"],#contact-form button[type="submit"]:disabled, #business-enquiry-form[aria-busy="true"]'))||
   Boolean(document.activeElement?.closest('form,input,textarea,select,[contenteditable="true"],.portrait-frame'));
 // Never surprise a visitor who has already begun interacting or entered a deep link.
 function offerPopup(){
  refresh();
  try{shown=shown||sessionStorage.getItem(sessionKey)==='yes';}catch{}
  const eligible=items.filter(i=>!i.festival||!prefs.read.includes(i.key));
  const item=selectPopup(eligible,page,prefs,shown);
  if(!item||location.hash||!canAutoOpen({hidden:document.hidden,interacted,scrollY:window.scrollY,blocked:busy(),sessionAvailable}))return;
  if(showDialog('popup',item)){
   shown=true;
   if(item.festival)mark(item);
   try{sessionStorage.setItem(sessionKey,'yes');}catch{}
  }
 }
 async function loadGreetings(){
  if(loading||document.hidden)return;
  loading=true;
  try{
   const res=await fetch('/api/announcements?type=greetings',{signal:AbortSignal.timeout(6000)});
   if(!res.ok)return;
   const {greetings:list}=await res.json();
   if(!Array.isArray(list))return;
   const previous=greetings;
   greetings=list.filter(g=>g.channels.some(c=>['popup','center','banner'].includes(c))).map(g=>({
    ...g,festival:true,key:g.id+'@1',category:'Festival',priority:'success',popupPages:['*'],
    href:'tools/bengali-calendar.html',cta:({bn:'পঞ্জিকা দেখুন',hi:'कैलेंडर देखें',en:'View calendar'})[g.lang]
   }));
   refresh();
   if(greetings.some(g=>!previous.some(p=>p.key===g.key)))setTimeout(offerPopup,config.popupDelayMs);
  }catch{ /* Already visible greetings still expire locally when offline. */ }
  finally{loading=false;}
 }
 refresh();setInterval(refresh,30000);
 loadGreetings();setInterval(loadGreetings,60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();loadGreetings();}});
 window.addEventListener('storage',event=>{if(event.key===storeKey){try{prefs=normalizePrefs(JSON.parse(event.newValue||'null'));}catch{prefs=normalizePrefs(null);}updateBadge();renderBanner();if(dialog.open&&opened?.kind==='center'){renderCenter();focus(dialog.querySelector('.kp-ann-close'));}}});
 setTimeout(offerPopup,config.popupDelayMs);
}
