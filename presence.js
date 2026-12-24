(() => {
 'use strict';
 const footer=document.querySelector('footer.kp-gw-footer');
 if(!footer)return;
 const page=(location.pathname.split('/').filter(Boolean).pop()||'index').replace(/\.html$/i,'');
 const allowed=['index','about','education','skills','projects','experience','case-studies','business','contact'];
 if(!allowed.includes(page))return;
 const box=document.createElement('section');box.className='kp-presence';box.setAttribute('aria-label','Website information');
 box.innerHTML='<div class="kp-presence-row"><div class="kp-clock"><span class="kp-presence-icon" aria-hidden="true">◷</span><div><div class="kp-clock-label" id="kp-clock-zone">India Standard Time (IST)</div><time id="kp-clock-time"></time><div id="kp-clock-date"></div></div><button type="button" id="kp-clock-switch" class="kp-presence-link">Local time</button></div><div class="kp-presence-stat" id="kp-public-visitors" hidden><span class="kp-presence-icon" aria-hidden="true">◎</span><div><strong data-stat="visitors"></strong><span>Visitors <small>(opt-in browsers)</small></span></div></div><details class="kp-presence-settings"><summary>Privacy settings</summary><p>Optional analytics records anonymous browser activity. The visitor count estimates opted-in browsers, not individual people. <a href="privacy.html">Privacy policy</a></p><div class="kp-presence-controls"><button type="button" id="kp-analytics-allow">Allow analytics</button><button type="button" id="kp-analytics-decline">Decline analytics</button></div><small id="kp-consent-status" role="status"></small></details></div>';
 footer.prepend(box);
 if(location.hash==='#analytics-controls')box.querySelector('details').open=true;
 window.addEventListener('hashchange',()=>{if(location.hash==='#analytics-controls')box.querySelector('details').open=true;});
 const get=id=>document.getElementById(id);
 let local=false;
 function clock(){
  const now=new Date(),zone=local?{}:{timeZone:'Asia/Kolkata'};
  get('kp-clock-time').textContent=now.toLocaleTimeString('en-IN',{...zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
  get('kp-clock-time').dateTime=now.toISOString();
  get('kp-clock-date').textContent=now.toLocaleDateString('en-IN',{...zone,weekday:'long',day:'numeric',month:'long',year:'numeric'});
  document.querySelectorAll('[data-kp-year]').forEach(el=>{el.textContent=now.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',year:'numeric'});});
 }
 get('kp-clock-switch').addEventListener('click',()=>{local=!local;get('kp-clock-zone').textContent=local?'Your local time':'India Standard Time (IST)';get('kp-clock-switch').textContent=local?'India time':'Local time';clock();});
 clock();setInterval(clock,1000);
 let fetching=false;
 async function summary(){
  if(fetching||document.hidden)return;fetching=true;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try {
   const r=await fetch('/api/analytics/summary',{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error();
   const data=await r.json();
   if(!Number.isSafeInteger(data.visitors)||data.visitors<0)throw Error();
   box.querySelector('[data-stat="visitors"]').textContent=data.visitors.toLocaleString('en-IN');
   get('kp-public-visitors').hidden=false;
  }catch{get('kp-public-visitors').hidden=true;}
  finally{clearTimeout(timer);fetching=false;}
 }
 summary();setInterval(summary,60000);
 const preferenceKey='kp-analytics-consent-v1',idKey='kp-analytics-browser-v1';
 let consent=false,visitor='',viewConfirmed=false,viewId='',inFlight=false;
 const respected=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
 function stored(key){try{return localStorage.getItem(key);}catch{return null;}}
 function write(key,value){try{localStorage.setItem(key,value);}catch{}}
 function remove(key){try{localStorage.removeItem(key);}catch{}}
 function device(){const ua=navigator.userAgent||'';return /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'tablet':/Mobile|Android|iPhone/i.test(ua)?'mobile':ua?'desktop':'unknown';}
 function source(){try{if(!document.referrer)return'direct';const u=new URL(document.referrer);if(u.origin===location.origin)return'internal';const host=u.hostname.toLowerCase();if(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host))return'search';if(/(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|reddit\.com)$/.test(host))return'social';return'external';}catch{return'external';}}
 function status(){
  const blocked=respected()||!globalThis.crypto?.randomUUID;
  get('kp-analytics-allow').disabled=blocked||consent;
  get('kp-analytics-decline').disabled=blocked||(!consent&&stored(preferenceKey)==='no');
  get('kp-consent-status').textContent=blocked?'Analytics disabled by privacy settings or browser support.':consent?'Analytics enabled. You can decline at any time.':stored(preferenceKey)==='no'?'Analytics declined.':'Optional analytics: choose whether to allow counting this browser.';
 }
 async function record(kind,id=crypto.randomUUID()){
  if(!consent||respected()||!visitor||document.hidden)return false;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const r=await fetch('/api/analytics/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,visitor,id,kind,page,device:device(),source:source()}),signal:controller.signal,keepalive:true});
   if(!r.ok)return false;const data=await r.json();return data.recorded===true;
  }catch{return false;}finally{clearTimeout(timer);}
 }
 async function ensureView(){
  if(!consent||viewConfirmed||inFlight||document.hidden)return;
  inFlight=true;if(!viewId)viewId=crypto.randomUUID();
  const current=visitor,id=viewId;
  const result=await record('page_view',id);
  if(consent&&visitor===current&&viewId===id){viewConfirmed=result;if(result)summary();}
  inFlight=false;
 }
 function enable(){
  if(respected()||!globalThis.crypto?.randomUUID)return;
  const existing=stored(idKey);
  visitor=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(existing||'')?existing:crypto.randomUUID();
  write(idKey,visitor);write(preferenceKey,'yes');consent=true;status();ensureView();
 }
 function disable(){
  consent=false;visitor='';viewId='';viewConfirmed=false;write(preferenceKey,'no');remove(idKey);status();
 }
 get('kp-analytics-allow').addEventListener('click',enable);
 get('kp-analytics-decline').addEventListener('click',disable);
 if(stored(preferenceKey)==='yes'&&!respected())enable();else status();
 window.addEventListener('storage',e=>{if(e.key===preferenceKey&&e.newValue!=='yes'){consent=false;visitor='';viewConfirmed=false;viewId='';status();}else if(e.key===preferenceKey&&e.newValue==='yes'&&!consent)enable();});
 async function engagement(kind){if(!consent||respected())return;await ensureView();if(viewConfirmed)record(kind);}
 document.addEventListener('click',e=>{const target=e.target.closest?.('a[href],button.ai-chatbot-btn');if(!target)return;if(target.matches('button.ai-chatbot-btn'))engagement('kai_open');else {try{const href=new URL(target.href,location.href);if(href.origin===location.origin&&/\/KananPandit_Resume\.pdf$/i.test(href.pathname))engagement('resume_click');}catch{}}});
 document.addEventListener('kp:enquiry-success',()=>engagement('enquiry_success'));
 setInterval(()=>{if(consent&&!document.hidden){if(viewConfirmed)record('heartbeat');else ensureView();}},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){summary();if(consent){if(viewConfirmed)record('heartbeat');else ensureView();}}});
})();
