import {PAGES,HOME,SEARCH,VISITOR_PATHS,AVAILABILITY,search,isShortcut,shareUrl} from './professional-core.mjs';
const page=(location.pathname.split('/').filter(Boolean).pop()||'index').replace(/\.html$/i,'');
const main=document.querySelector('main');
if(main&&Object.hasOwn(PAGES,page))init();
function init(){
 applySiteControls();
 const e=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const button=(label,cls='kp-pro-button')=>{const b=e('button',label,cls);b.type='button';return b;};
 const link=(label,href,cls='kp-pro-button')=>{const a=e('a',label,cls);a.href=href;return a;};
 const focus=node=>{if(node?.isConnected)node.focus({preventScroll:true});};
 const rail=e('div',undefined,'kp-pro-rail wrap'),crumb=e('nav',undefined,'kp-pro-crumb');crumb.setAttribute('aria-label','Breadcrumb');
 const home=link('Home','/','kp-pro-crumb-link');if(page==='index'){home.setAttribute('aria-current','page');crumb.append(home);}else{crumb.append(home,e('span','/'),e('span',PAGES[page]));crumb.lastChild.setAttribute('aria-current','page');}
 const controls=e('div',undefined,'kp-pro-controls'),searchBtn=button('Search ⌕','kp-pro-button'),quick=button('Quick actions','kp-pro-button');
 searchBtn.setAttribute('aria-haspopup','dialog');quick.setAttribute('aria-haspopup','dialog');
 controls.append(searchBtn,quick);rail.append(crumb,controls);main.before(rail);
 const skip=link('Skip to main content','#kp-pro-main','kp-pro-skip');main.id=main.id||'kp-pro-main';skip.href='#'+main.id;main.tabIndex=-1;document.body.prepend(skip);
 const progress=e('div',undefined,'kp-pro-progress');progress.setAttribute('aria-hidden','true');const fill=e('div');progress.append(fill);document.body.append(progress);
 let raf=0;function onScroll(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const max=document.documentElement.scrollHeight-innerHeight;fill.style.width=(max>0?Math.max(0,Math.min(1,scrollY/max)):0)*100+'%';});}
 addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
 const offline=e('div','You are offline. Live features may be unavailable.','kp-pro-offline');offline.setAttribute('role','status');rail.after(offline);
 const setOnline=()=>offline.hidden=navigator.onLine!==false;addEventListener('online',setOnline);addEventListener('offline',setOnline);setOnline();
 const dialog=e('dialog',undefined,'kp-pro-dialog');dialog.setAttribute('aria-labelledby','kp-pro-dialog-title');document.body.append(dialog);
 let trigger=null,mode='',current=[],selected=-1;
 const close=()=>dialog.open&&dialog.close();
 dialog.addEventListener('close',()=>{focus(trigger);trigger=null;mode='';});
 function header(title){const h=e('div',undefined,'kp-pro-dialog-head'),heading=e('h2',title);heading.id='kp-pro-dialog-title';const x=button('×','kp-pro-button kp-pro-close');x.setAttribute('aria-label','Close');x.addEventListener('click',close);h.append(heading,x);return h;}
 function open(type,from){
  if(dialog.open||document.querySelector('dialog[open]')||typeof dialog.showModal!=='function')return;
  trigger=from||document.activeElement;mode=type;dialog.replaceChildren(header(type==='search'?'Search KP Verse':'Quick actions'));
  if(type==='search')buildSearch();else buildQuick();
  try{dialog.showModal();}catch{mode='';return;}
  focus(type==='search'?dialog.querySelector('input'):dialog.querySelector('.kp-pro-close'));
 }
 function buildSearch(){
  const input=e('input');input.type='search';input.placeholder='Search projects, skills, experience…';input.setAttribute('aria-label','Search public portfolio');input.autocomplete='off';
  const status=e('p','','kp-pro-help');status.setAttribute('role','status');const list=e('div',undefined,'kp-pro-results');
  function render(){current=search(input.value);selected=-1;list.replaceChildren();status.textContent=current.length?current.length+' matches':'No matching results.';
   current.forEach(item=>{const a=link(item.title,item.href,'kp-pro-result');a.append(e('small',item.description));list.append(a);});
  }
  input.addEventListener('input',render);input.addEventListener('keydown',event=>{
   const links=[...list.querySelectorAll('a')];if(!links.length)return;
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();selected=event.key==='ArrowDown'?(selected+1)%links.length:(selected<0?links.length-1:(selected-1+links.length)%links.length);links.forEach((a,i)=>a.classList.toggle('kp-pro-highlight',i===selected));links[selected].scrollIntoView({block:'nearest',behavior:'instant'});}
   if(event.key==='Enter'){event.preventDefault();links[Math.max(0,selected)].click();}
  });
  dialog.append(input,status,list,e('p','Ctrl / Cmd + K · ↑ ↓ to choose · Enter to open','kp-pro-help'));render();
 }
 async function copy(status,url=shareUrl(location.pathname)){try{await navigator.clipboard.writeText(url);status.textContent='Portfolio link copied.';}catch{status.textContent='Copy this link: '+url;}
 }
 async function share(status,url=shareUrl(location.pathname)){if(navigator.share){try{await navigator.share({title:'KP Verse — Kanan Pandit',url});status.textContent='Link shared.';}catch(error){if(error?.name!=='AbortError')await copy(status,url);}}else await copy(status,url);
 }
 function buildQuick(){const group=e('div',undefined,'kp-pro-quick'),status=e('p','','kp-pro-help');status.setAttribute('role','status');
  const shareBtn=button('Share this page'),copyBtn=button('Copy page link'),print=button('Print this page');
  shareBtn.addEventListener('click',()=>share(status));copyBtn.addEventListener('click',()=>copy(status));print.addEventListener('click',()=>{close();setTimeout(()=>window.print(),100);});
  group.append(link('Download CV','/KananPandit_Resume.pdf'),link('Email Kanan','mailto:kananpandit02@gmail.com'),link('GitHub','https://github.com/kananpandit02'),link('LinkedIn','https://www.linkedin.com/in/kananpandit02/'),link('Digital identity card','/contact.html#professional-identity'),shareBtn,copyBtn,print);
  dialog.append(group,status);
 }
 searchBtn.addEventListener('click',()=>open('search',searchBtn));quick.addEventListener('click',()=>open('quick',quick));
 document.addEventListener('keydown',event=>{if(!isShortcut(event)||event.defaultPrevented)return;if(document.querySelector('dialog[open]:not(.kp-pro-dialog),.kai-x:not([hidden])'))return;event.preventDefault();if(dialog.open)close();else open('search',document.activeElement);});
 if(page==='index'){
  const block=e('section',undefined,'kp-pro-card wrap kp-pro-paths');block.setAttribute('aria-labelledby','kp-pro-path-heading');const title=e('h2','How would you like to connect?');title.id='kp-pro-path-heading';block.append(title);
  if(AVAILABILITY.enabled){const availability=e('div',undefined,'kp-pro-availability');availability.append(e('strong',AVAILABILITY.label),e('small',AVAILABILITY.description));block.append(availability);}
  const grid=e('div',undefined,'kp-pro-path-grid');VISITOR_PATHS.forEach(item=>{const a=link(item.title,item.href,'kp-pro-path');a.append(e('small',item.description));grid.append(a);});block.append(grid);
  const target=main.querySelector('.page-directory')||main.querySelector('section:last-child');if(target)target.before(block);else main.append(block);
 }
 if(page==='contact'){
  const status=document.getElementById('kp-card-status');
  const shareButton=document.getElementById('kp-card-share'),copyButton=document.getElementById('kp-card-copy');
  shareButton?.addEventListener('click',()=>share(status,HOME));copyButton?.addEventListener('click',()=>copy(status,HOME));
 }
 if(page==='privacy'){
  const status=document.getElementById('kp-privacy-status'),off=document.getElementById('kp-privacy-off');
  const show=()=>{try{status.textContent=localStorage.getItem('kp-analytics-consent-v1')==='yes'?'A previous analytics opt-in preference is saved in this browser, though public tracking is currently disabled.':'Analytics is disabled for this browser.';}catch{status.textContent='Browser preferences are unavailable.';}};
  off?.addEventListener('click',()=>{try{localStorage.setItem('kp-analytics-consent-v1','no');localStorage.removeItem('kp-analytics-browser-v1');show();}catch{status.textContent='Browser preferences could not be changed.';}});if(status)show();
 }
 const footer=document.querySelector('footer.kp-gw-footer')||document.querySelector('footer.kp-pro-footer');
 if(footer&&page!=='privacy'&&!footer.querySelector('a[href="/privacy.html"]')){const a=link('Privacy','/privacy.html','kp-pro-privacy-link');const bottom=footer.querySelector('.footer-bottom');if(bottom){const topBtn=bottom.querySelector('.back-to-top');bottom.insertBefore(a,topBtn||null);}else footer.append(a);}
 if(!document.querySelector('.back-to-top')&&footer){const a=link('Back to top ↑','#top','kp-pro-button');footer.append(a);}
 // Only navigation requests are handled by the worker, and no application data is cached.
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/portfolio-offline.js').catch(()=>{});
}
async function applySiteControls(){
 try{
  const res=await fetch('/api/announcements?type=controls',{cache:'no-cache',signal:AbortSignal.timeout(5000)});
  if(!res.ok)return;
  const c=await res.json();
  if(!c||typeof c!=='object')return;
  // 1. Homepage Availability pill
  const avail=c.availability;
  if(avail&&typeof avail==='object'){
   const pill=document.querySelector('.kp-availability');
   if(pill){
    pill.hidden=avail.visible===false;
    if(avail.text){const dot=pill.querySelector('span');pill.textContent='';if(dot)pill.append(dot);pill.append(document.createTextNode(avail.text));}
    const dot=pill.querySelector('span');
    if(dot&&avail.tone){const col={emerald:'#10b981',amber:'#f59e0b',violet:'#8b5cf6'}[avail.tone];if(col){dot.style.background=col;dot.style.boxShadow='0 0 0 4px '+col+'33';}}
   }
  }
  // 2. Global KAI floating button toggle
  if(c.kai&&c.kai.enabled===false){
   const btn=document.querySelector('.ai-chatbot-btn');
   if(btn)btn.hidden=true;
  }
  // 3. Public Resume / GitHub / LinkedIn link overrides
  const links=c.links;
  if(links&&typeof links==='object'){
   if(links.resume&&(/^(?:https:\/\/|[a-z0-9._/-]+\.pdf$)/i.test(links.resume))){
    document.querySelectorAll('a[href*="KananPandit_Resume.pdf"]').forEach(a=>{a.href=links.resume;});
   }
   if(links.github&&/^https:\/\//i.test(links.github)){
    document.querySelectorAll('a[href="https://github.com/kananpandit02"]').forEach(a=>{a.href=links.github;});
   }
   if(links.linkedin&&/^https:\/\//i.test(links.linkedin)){
    document.querySelectorAll('a[href^="https://www.linkedin.com/in/kananpandit02"]').forEach(a=>{a.href=links.linkedin;});
   }
  }
  // 4. Planned Product status & live URL overrides on hub-products.html
  if(c.products&&typeof c.products==='object'&&page==='hub-products'){
   const slugify=t=>String(t||'').toLowerCase().replace(/&/g,' ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,78).replace(/-+$/,'');
   document.querySelectorAll('.hub-product-card[data-hub-status="soon"]').forEach(card=>{
    const h3=card.querySelector('h3');if(!h3)return;
    const ov=c.products[slugify(h3.textContent)];if(!ov)return;
    const badge=card.querySelector('.hub-status');
    if(ov.status==='live'){card.dataset.hubStatus='live';if(badge){badge.className='hub-status live';badge.textContent='Live Now';}}
    else if(ov.status==='beta'){card.dataset.hubStatus='live';if(badge){badge.className='hub-status open';badge.textContent='Beta';}}
    if(ov.url&&/^https:\/\//i.test(ov.url)){
     const actions=card.querySelector('.biz-actions');
     if(actions&&!actions.querySelector('[data-kp-live-link]')){
      const a=document.createElement('a');a.className='biz-btn primary sm';a.href=ov.url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.kpLiveLink='1';a.textContent='Open Live App ↗';actions.prepend(a);
     }
    }
   });
  }
 }catch{}
}
(()=>{
 document.querySelectorAll('.topbar a[href*="KananPandit_Resume.pdf"]').forEach(a=>{
  a.setAttribute('download','KananPandit_Resume.pdf');
  a.removeAttribute('target');
 });
 if(!window.__kpPrefetchInit&&!navigator.connection?.saveData){
  window.__kpPrefetchInit=true;
  const prefetched=new Set([location.href.split('#')[0]]);
  const warm=e=>{
   const link=e.target.closest?.('a[href]');
   if(!link||link.target==='_blank'||link.hasAttribute('download'))return;
   let url;try{url=new URL(link.href,location.href);}catch{return;}
   if(url.origin!==location.origin)return;
   const clean=url.origin+url.pathname+url.search;
   if(prefetched.has(clean)||!/(?:\/|\.html)$/i.test(url.pathname))return;
   prefetched.add(clean);
   const hint=document.createElement('link');hint.rel='prefetch';hint.as='document';hint.href=clean;
   document.head.append(hint);
  };
  document.addEventListener('pointerenter',warm,{capture:true,passive:true});
  document.addEventListener('touchstart',warm,{capture:true,passive:true});
 }
})();
