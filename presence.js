(() => {
 'use strict';
 const footer=document.querySelector('footer.kp-gw-footer');
 if(!footer)return;
 const page=(location.pathname.split('/').filter(Boolean).pop()||'index').replace(/\.html$/i,'');
 const allowed=['index','about','education','skills','projects','experience','case-studies','business','hub-products','hub-clients','hub-students','hub-research','hub-startups','contact','daily-tools'];
 if(!allowed.includes(page))return;
 const box=document.createElement('section');
 box.className='kp-presence';
 box.setAttribute('aria-label','Website status');
 box.innerHTML='<div class="kp-presence-row"><div class="kp-clock"><span class="kp-live-dot" aria-hidden="true"></span><div class="kp-clock-meta"><span class="kp-clock-label" id="kp-clock-zone">IST</span><time id="kp-clock-time"></time><span class="kp-clock-sep kp-clock-sep-date" aria-hidden="true">·</span><span id="kp-clock-date"></span></div><button type="button" id="kp-clock-switch" class="kp-presence-link" title="Switch between India time and your local time">Local</button></div><div class="kp-presence-stat" id="kp-public-visitors" hidden><span class="kp-clock-sep" aria-hidden="true">|</span><span class="kp-presence-icon" aria-hidden="true">◎</span><strong data-stat="visitors"></strong><span>visitors</span></div></div>';
 footer.prepend(box);
 const get=id=>document.getElementById(id);
 let local=false;
 function clock(){
  const now=new Date(),zone=local?{}:{timeZone:'Asia/Kolkata'};
  get('kp-clock-time').textContent=now.toLocaleTimeString('en-IN',{...zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
  get('kp-clock-time').dateTime=now.toISOString();
  get('kp-clock-date').textContent=now.toLocaleDateString('en-IN',{...zone,weekday:'short',day:'numeric',month:'short',year:'numeric'});
  document.querySelectorAll('[data-kp-year]').forEach(el=>{el.textContent=now.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',year:'numeric'});});
 }
 get('kp-clock-switch').addEventListener('click',()=>{local=!local;get('kp-clock-zone').textContent=local?'Local':'IST';get('kp-clock-switch').textContent=local?'IST':'Local';clock();});
 clock();setInterval(clock,1000);

 // Privacy-respecting analytics event sender (honors DNT/GPC and opt-out toggle)
 const analyticsBlocked=()=>{
  try{
   if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return true;
   return localStorage.getItem('kp-analytics-consent')==='denied';
  }catch{return true;}
 };
 const getVisitorId=()=>{
  try{
   let v=localStorage.getItem('kp_visitor_id')||'';
   if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v)){
    v=crypto.randomUUID();
    localStorage.setItem('kp_visitor_id',v);
   }
   return v;
  }catch{return '';}
 };
 const getSource=()=>{
  try{
   if(!document.referrer)return 'direct';
   const r=new URL(document.referrer);
   if(r.origin===location.origin)return 'internal';
   if(/google\.|bing\.|duckduckgo\.|yahoo\./i.test(r.hostname))return 'search';
   if(/facebook\.|instagram\.|linkedin\.|twitter\.|x\.com|t\.co|whatsapp\.|youtube\./i.test(r.hostname))return 'social';
   return 'external';
  }catch{return 'direct';}
 };
 const getDevice=()=>innerWidth<640?'mobile':innerWidth<1024?'tablet':'desktop';
 function sendAnalytics(kind){
  if(analyticsBlocked()||!crypto?.randomUUID)return Promise.resolve();
  const visitor=getVisitorId();
  if(!visitor)return Promise.resolve();
  return fetch('/api/analytics?action=event',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({consent:true,visitor,id:crypto.randomUUID(),kind,page,device:getDevice(),source:getSource()}),
   keepalive:true
  }).catch(()=>{});
 }

 // Read-only public visitor count (shows ONLY real backend data; hidden if backend is unconfigured)
 let fetching=false;
 async function loadCount(){
  if(fetching||document.hidden)return;
  fetching=true;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const r=await fetch('/api/analytics?action=summary',{cache:'no-store',signal:controller.signal});
   if(!r.ok)throw Error();
   const data=await r.json();
   if(!Number.isSafeInteger(data.visitors)||data.visitors<0)throw Error();
   box.querySelector('[data-stat="visitors"]').textContent=data.visitors.toLocaleString('en-IN');
   get('kp-public-visitors').hidden=false;
  }catch{
   get('kp-public-visitors').hidden=true;
  }finally{clearTimeout(timer);fetching=false;}
 }
 sendAnalytics('page_view').then(()=>loadCount());
 setInterval(()=>{if(!document.hidden){sendAnalytics('heartbeat');loadCount();}},60000);
})();
