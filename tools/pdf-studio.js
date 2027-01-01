(()=>{
 'use strict';
 let E=window.PDFStudioEngine;const $=id=>document.getElementById(id);
 let engineLoad;
 async function ensureEngine(){
  if(E||window.PDFStudioEngine)return (E=window.PDFStudioEngine);
  if(!engineLoad)engineLoad=new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   s.src=new URL('./pdf-engine.js?v=20270102j',location.href).href;
   s.onload=()=>{E=window.PDFStudioEngine;E?resolve(E):reject(Error('PDF engine failed to initialize'));};
   s.onerror=()=>{engineLoad=null;reject(Error('Could not load PDF engine (pdf-engine.js)'));};
   document.head.append(s);
  });
  return engineLoad;
 }
 const root=$('studio'),all=q=>Array.from(root.querySelectorAll(q));
 const modes={
  merge:['Merge','যুক্ত করুন','Combine files (ফাইল জুড়ুন)','Add PDFs or photos, then arrange the pages. (ফাইল বেছে পৃষ্ঠা সাজান।)','Create PDF (তৈরি করুন)','M4 3h10v4M4 3v13h4M9 8h11v13H9zM12 14h5m-2.5-2.5v5'],
  split:['Split','ভাগ করুন','Extract pages (পৃষ্ঠা আলাদা করুন)','Select pages for one PDF or separate files. (পছন্দের পৃষ্ঠা বাছুন।)','Extract pages (আলাদা করুন)','M3 4h7v16H3zM14 4h7v16h-7zM12 2v20'],
  compress:['Compress','ছোট করুন','Reduce file size (সাইজ কমান)','Choose a size limit and check the result. (সাইজ বেছে ফল দেখুন।)','Compress PDF (সাইজ কমান)','M3 3l7 7M4 10h6V4M21 21l-7-7m6 0h-6v6M3 21l7-7m-6 0h6v6M21 3l-7 7m6 0h-6V4'],
  convert:['Convert','রূপান্তর','Photos ↔ PDF (ছবি ও PDF)','Choose PDF, JPG or PNG. Multiple images download as a ZIP. (একাধিক ছবি ZIP ফাইলে পাবেন।)','Convert (রূপান্তর করুন)','M3 7h17l-4-4m5 14H4l4 4M3 7v5m18 5v-5'],
  organize:['Organize','সাজান','Organize pages (পৃষ্ঠা সাজান)','Drag pages or use the arrows. (টেনে বা তীর চিহ্ন দিয়ে সাজান।)','Save PDF (সেভ করুন)','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  edit:['Edit','সই ও লেখা','Add a signature or text (সই বা লেখা যোগ করুন)','All pages are kept. Only selected pages get marks. (শুধু বাছা পৃষ্ঠায় লেখা বসবে।)','Apply edits (যোগ করুন)','M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4M12 21h9'],
  security:['Security','সুরক্ষা','PDF password (পাসওয়ার্ড)','Keep your password safe. Unlock requires the current password. (খুলতে বর্তমান পাসওয়ার্ড লাগবে।)','Protect PDF (সুরক্ষিত করুন)','M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3'],
  print:['Print','প্রিন্ট','Print layout (প্রিন্টের মাপ)','Fit several pages on one sheet. (এক পাতায় একাধিক পৃষ্ঠা রাখুন।)','Create print PDF (প্রিন্টের PDF)','M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 12h1']
 };
 const keys=Object.keys(modes);
 let pages=[],past=[],future=[],mode='',job,result,insertAt,drag,inked=false,version=0,openReaderAfterAdd=false;
 const inputs=new Set(),chosen=()=>pages.filter(p=>p.selected);
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const button=(name,fn,title)=>{const b=el('button',name);b.type='button';b.onclick=fn;if(title){b.title=title;b.setAttribute('aria-label',title);}return b;};
 const fmt=n=>n>=1e6?(n/1e6).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' KB':n+' B';
 const val=id=>$(id).value.trim(),num=id=>Number($(id).value),check=id=>$(id).checked;
 const go=id=>$(id).scrollIntoView({block:'nearest'});
 const say=text=>{$('notice').textContent=text;if(text)go('notice');};
 const abort=()=>{throw new DOMException('Cancelled','AbortError');};
 function ask(text,password=false){
  return new Promise(resolve=>{
   const d=$('prompt');d.returnValue='';
   $('question').textContent=text;$('key').hidden=!password;$('key').value='';$('key').required=password;
   d.onclose=()=>{resolve(d.returnValue==='ok'?(password?$('key').value:true):false);$('key').value='';};
   d.showModal();if(password)$('key').focus();
  });
 }
 function progress(label,n){
  $('activity').textContent=label;
  if(n==null)$('meter').removeAttribute('value');else $('meter').value=100*n;
 }
 async function run(label,fn){
  if(job)return;
  const controller=new AbortController();job=controller;
  say('');progress(label);$('busy').hidden=false;
  for(const id of ['desk','drop','pdf-home','result'])$(id).inert=true;
  go('busy');
  try{await fn(controller.signal);}
  catch(e){
   if(controller.signal.aborted||e.name==='AbortError')say('Cancelled (বাতিল করা হয়েছে)');
   else say(e.message||'Processing failed. Try another file. (অন্য ফাইল চেষ্টা করুন।)');
  }finally{
   for(const id of ['desk','drop','pdf-home','result'])$(id).inert=false;
   $('busy').hidden=true;job=null;
   if(currentRoute()!==route)openMode();
   if(result&&!$('result').hidden&&route){
    $('result').focus({preventScroll:true});
    $('result').scrollIntoView({block:root.classList.contains('page-workspace')?'start':'nearest'});
   }
  }
 }
 $('cancel').onclick=()=>job?.abort();
 if($('stamp-self-attest'))$('stamp-self-attest').onclick=()=>{
  $('text').value='SELF ATTESTED';
  $('date').checked=true;
  forget();
  say('✓ Self Attested + Date ready! Move or draw your signature below.');
 };
 window.addEventListener('keydown',e=>{
  if(!result||$('result').hidden||!route||document.querySelector('dialog[open]'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'){e.preventDefault();$('print').click();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('save').click();}
 });
 function forget(){
  if(result){
   URL.revokeObjectURL(result.url);
   result.doc?.destroy();result=null;
  }
  $('save').removeAttribute('href');$('result').hidden=true;
 }
 // Each card opens an existing operation. Scanner and reader share the page list.
 const groups=[
  ['Pages & layout','পৃষ্ঠা ও বিন্যাস','पेज और लेआउट',['merge','split','organize','print']],
  ['Convert & reduce','রূপান্তর ও সাইজ','बदलें और छोटा करें',['compress','convert','scanner','extract']],
  ['Read & edit','পড়ুন ও সম্পাদনা করুন','पढ़ें और बदलें',['read','editor','edit']],
  ['Passwords','পাসওয়ার্ড','पासवर्ड',['security','unlock']]
 ];
 const cards={
  merge:['Merge PDF','Combine files','ফাইল জুড়ুন','फ़ाइलें जोड़ें'],
  split:['Split PDF','Save selected pages','পৃষ্ঠা আলাদা করুন','पेज अलग करें'],
  organize:['Organize','Reorder or rotate','সাজান বা ঘোরান','क्रम बदलें या घुमाएँ'],
  print:['N-up Print','Fit pages on one sheet','এক পাতায় বহু পৃষ্ঠা','एक शीट पर कई पेज'],
  compress:['Compress','Reduce file size','ফাইলের আকার কমান','फ़ाइल छोटी करें'],
  convert:['Convert','Photos to PDF or back','ছবি থেকে PDF বা উল্টো','फ़ोटो से PDF या उल्टा'],
  scanner:['Smart Scan','Scan with camera','ক্যামেরায় স্ক্যান করুন','कैमरे से स्कैन करें'],
  extract:['Extract Info','Find emails, dates & more','ইমেল, তারিখ খুঁজুন','ईमेल, तारीख खोजें'],
  read:['PDF Reader','Read, search & zoom','পড়ুন ও খুঁজুন','पढ़ें और खोजें'],
  editor:['PDF Editor','Change text or draw','লেখা বদলান বা আঁকুন','लिखें या चित्र बनाएँ'],
  edit:['Sign PDF','Add a signature or text','সই বা লেখা যোগ করুন','हस्ताक्षर या टेक्स्ट जोड़ें'],
  security:['Protect PDF','Set a password','পাসওয়ার্ড দিন','पासवर्ड लगाएँ'],
  unlock:['Unlock PDF','Remove a known password','পাসওয়ার্ড দিয়ে খুলুন','पासवर्ड से खोलें']
 };
 const icons={merge:'merge',split:'split',organize:'layout-grid',print:'printer',compress:'minimize-2',
  convert:'arrow-right-left',scanner:'camera',extract:'file-search',read:'book-open',editor:'file-pen-line',
  edit:'signature',security:'lock-keyhole',unlock:'lock-keyhole-open'};
 $('pdf-home').querySelector('.tv-studio-mark').innerHTML=window.kpIdentity.icon('pdf-merge');
 window.kpRenderCatalog($('pdf-catalog'),groups.map(([en,bn,hi,items])=>[
  en,bn,hi,items.map(key=>[key==='editor'?'pdf-editor.html':key,...cards[key],icons[key]])
 ]));
 function navigate(key){
  if(job)return;
  if(key===mode&&location.hash==='#'+key)return;
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  openMode();
 }
 let route;
 const chat=document.querySelector('.ai-chatbot-btn');
 const compact=matchMedia('(max-width: 960px)');
 function placeChat(){
  if(!chat)return;
  if(!route&&compact.matches)$('pdf-home').querySelector('.ps-heading').append(chat);
  else if(compact.matches)root.querySelector('.ks-work-nav').append(chat);
  else if(root.contains(chat))$('ai-chatbot-root').after(chat);
 }
 compact.addEventListener('change',placeChat);
 function currentRoute(){
  const hash=location.hash.slice(1);
  if(hash==='ps-read-btn')return 'read';
  if(!hash&&new URLSearchParams(location.search).has('kb'))return 'compress';
  return Object.hasOwn(cards,hash)&&hash!=='editor'?hash:'';
 }
 function openMode(){
  if(job)return;
  const previous=route;
  route=currentRoute();
  document.body.classList.toggle('ks-browse',!route);
  $('pdf-home').hidden=!!route;
  $('pdf-work').hidden=!route;
  placeChat();
  openReaderAfterAdd=false;
  if(previous!==undefined){
   const target=route?$('work-title'):$('pdf-catalog').querySelector('a[href="#'+previous+'"]');
   target?.focus({preventScroll:true});
   if(route)window.scrollTo({top:0,behavior:'instant'});
   else target?.scrollIntoView({block:'nearest'});
  }
  if(!route){forget();mode='merge';root.classList.remove('page-workspace');delete root.dataset.route;return;}
  mode=route==='unlock'?'security':keys.includes(route)?route:'merge';
  forget();say('');
  all('[data-section]').forEach(d=>d.hidden=!d.dataset.section.split(' ').includes(mode));
  const [name,desc,bn,hi]=cards[route];
  $('work-title').textContent=name;
  $('hint').textContent=keys.includes(route)?modes[mode][3]:desc+' · '+(document.documentElement.lang==='hi'?hi:bn);
  root.dataset.route=route;
  // Share the preview strip and settings panel without duplicating controls.
  const wsRoutes=['merge','split','organize','print','compress','convert','edit','security','unlock'];
  root.classList.toggle('page-workspace',wsRoutes.includes(route));
  if(route==='split')$('options').prepend($('picker'));
  else $('files').after($('picker'));
  if(route==='organize')$('options').prepend($('organizer'));
  else $('page-strip').after($('organizer'));
  clearRange();
  if(root.classList.contains('page-workspace'))$('options').append($('result'));
  else $('desk').after($('result'));
  $('smart-extract').hidden=route!=='extract';
  $('drop').hidden=route==='extract';
  $('desk').hidden=route==='extract';
  $('secure').value=location.hash==='#unlock'?'unlock':'protect';
  $('picker').open=mode==='split';
  $('organizer').open=mode==='organize';
  $('layout').open=mode==='print';$('per').parentElement.hidden=mode==='print';
  if(mode==='print'&&val('paper')==='Original')$('paper').value='A4';
  $('camera').hidden=mode==='security';
  $('pm-files').accept=mode==='security'||route==='read'?'.pdf':'.pdf,.jpg,.jpeg,.png,.webp';
  $('password').value=$('confirm-password').value='';
  $('show-password').checked=false;showPassword();
  securityMode();update();requestAnimationFrame(measureStrip);
 }
 $('work-title').tabIndex=-1;
 window.addEventListener('hashchange',openMode);
 function securityMode(){
  const unlock=mode==='security'&&val('secure')==='unlock';
  $('passwords').hidden=unlock;$('unlock-help').hidden=!unlock;
  $('build').textContent=unlock?'Save unlocked PDF (সেভ করুন)':modes[mode][4];
 }
 function showPassword(){for(const id of ['password','confirm-password'])$(id).type=check('show-password')?'text':'password';}
 $('show-password').onchange=showPassword;
 $('secure').onchange=()=>{
  route=val('secure')==='unlock'?'unlock':'security';
  history.replaceState(null,'','#'+route);
  $('work-title').textContent=cards[route][0];
  securityMode();
 };
 for(const size of [50,100,200,300,500,1000,2000]){
  const b=button(fmt(size*1000).replace(/\.0+(?= )/,''),()=>{$('target').value=size;markSize();forget();update();});
  b.dataset.size=size;$('sizes').append(b);
 }
 function markSize(){all('[data-size]').forEach(b=>b.setAttribute('aria-pressed',num('target')===+b.dataset.size));}
 $('target').oninput=()=>{markSize();update();};markSize();
 $('nup').onchange=()=>{forget();update();};
 $('convert').onchange=()=>{forget();update();};
 $('options').addEventListener('input',forget);
 function reclaim(){
  const live=new Set([...past,pages,...future].flatMap(ps=>ps.map(p=>p.src)));
  for(const page of thumbCache.keys())if(!live.has(page.src))thumbCache.delete(page);
  for(const src of inputs)if(!live.has(src)){src.doc?.destroy();inputs.delete(src);}
 }
 function change(next){
  past.push(pages);if(past.length>25)past.shift();future=[];pages=next;reclaim();render();
 }
 $('undo').onclick=()=>{if(past.length){future.push(pages);pages=past.pop();render();}};
 $('redo').onclick=()=>{if(future.length){past.push(pages);pages=future.pop();render();}};
 function reset(){
  pages=[];past=[];future=[];reclaim();forget();insertAt=null;
  clearInk();$('filename').value='My Document';
  for(const id of ['text','water','password','confirm-password','range'])$(id).value='';
  for(const id of ['date','numbers','mono','gray','show-password'])$(id).checked=false;
  for(const id of ['quality','split','convert','orientation','fit','per','paper'])$(id).selectedIndex=0;
  $('nup').value='2';$('margin').value=0;$('target').value=200;$('image-q').value=90;markSize();
  showPassword();render();
 }
 $('fresh').onclick=$('clear').onclick=async()=>{
  if(await ask('Clear files and history? (সব ফাইল ও পরিবর্তন মুছবেন?)')){reset();go('choose');}
 };
 const newPage=(src,index)=>({src,index,turn:0,crop:[0,0,0,0],selected:true});
 async function addFiles(files){
  if(!route||route==='extract')navigate('merge');
  const at=insertAt;insertAt=null;
  if(job||!files.length)return;
  const total=files.reduce((n,f)=>n+f.size,0);
  if(total>50000000&&!await ask('Large files may exceed device memory. Continue? (বড় ফাইল, এগোবেন?)'))return;
  await run('Opening files (ফাইল খুলছে)',async signal=>{
   const eng=await ensureEngine();
   const added=[],failures=[];
   for(const [i,file] of files.entries()){
    if(signal.aborted){reclaim();abort();}
    progress('Opening '+(i+1)+' / '+files.length+' · '+file.name,i/files.length);
    try{
     const src=await eng.source(file,ask,signal);
     if(signal.aborted){src.doc?.destroy();abort();}
     inputs.add(src);
     for(let j=0;j<src.count;j++)added.push(newPage(src,j));
    }catch(e){if(e.name==='AbortError'){reclaim();throw e;}failures.push(file.name+' — '+e.message);}
   }
   if(signal.aborted){reclaim();abort();}
   if(added.length){
    const next=pages.slice();next.splice(at??pages.length,0,...added);change(next);
    if(at==null&&pages.length===added.length)$('filename').value=files.length===1?files[0].name.replace(/\.[^.]+$/,'')+' - '+mode:'My Document';
    go('summary');
   }
   if(failures.length)say(failures.join(' · '));
   else if(added.some(p=>p.src.locked)&&mode==='security'&&val('secure')==='protect')say('Password accepted. Choose Unlock to save an open copy. (খোলা কপি সেভ করতে Unlock বাছুন।)');
  });
 }
 function choose(at){insertAt=at;$('pm-files').click();}
 $('choose').onclick=()=>choose(null);
 $('pm-files').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';
  const autoRead=openReaderAfterAdd||route==='read';openReaderAfterAdd=false;
  const before=pages.length;
  await addFiles(files);
  if(autoRead&&pages.length>before)openContinuousReader();
 };
 if(!window.setupPdfCamera){
  $('camera').onclick=()=>{insertAt=null;$('photo').click();};
  $('photo').onchange=$('pm-files').onchange;
 }else window.setupPdfCamera(async file=>{
  insertAt=null;
  const before=pages.length;
  await addFiles([file]);
  return pages.length>before;
 });
 const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
 const acceptDrop=async files=>{
  insertAt=null;
  if(!files.length)return;
  const before=pages.length;
  await addFiles(files);
  if(route==='read'&&pages.length>before)openContinuousReader();
 };
 let dragDepth=0;
 $('drop').onclick=e=>{if(!e.target.closest('button,input'))choose(null);};
 $('drop').ondragover=e=>{if(!hasFiles(e))return;e.preventDefault();$('drop').classList.add('drag');};
 $('drop').ondragleave=e=>{if(!$('drop').contains(e.relatedTarget))$('drop').classList.remove('drag');};
 $('drop').ondrop=e=>{if(!hasFiles(e))return;e.preventDefault();e.stopPropagation();dragDepth=0;$('drop').classList.remove('drag');acceptDrop([...e.dataTransfer.files]);};
 window.addEventListener('dragenter',e=>{if(!hasFiles(e)||job||root.querySelector('dialog[open]'))return;dragDepth++;$('drop').classList.add('drag');});
 window.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();});
 window.addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth&&!e.relatedTarget)$('drop').classList.remove('drag');});
 window.addEventListener('drop',e=>{
  if(!hasFiles(e))return;
  e.preventDefault();dragDepth=0;$('drop').classList.remove('drag');
  if(!job&&!root.querySelector('dialog[open]'))acceptDrop([...e.dataTransfer.files]);
 });
 window.addEventListener('paste',e=>{
  if(job||root.querySelector('dialog[open]'))return;
  const target=e.target;
  if(target&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))return;
  const items=Array.from(e.clipboardData?.items||[]);
  const files=[];
  for(const item of items){
   if(item.kind!=='file')continue;
   const file=item.getAsFile();
   if(file&&(/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)||/\.(pdf|jpe?g|png|webp)$/i.test(file.name)))files.push(file);
  }
  if(!files.length&&e.clipboardData?.files?.length){
   for(const file of e.clipboardData.files){
    if(/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)||/\.(pdf|jpe?g|png|webp)$/i.test(file.name))files.push(file);
   }
  }
  if(files.length){e.preventDefault();acceptDrop(files);}
 });
 function move(from,to){
  if(!Number.isInteger(from)||from===to||to<0||to>=pages.length)return;
  const next=pages.slice();next.splice(to,0,...next.splice(from,1));change(next);
 }
 function select(match){
  pages=pages.map((p,i)=>{
   const selected=match(i,p);
   return p.selected===selected?p:{...p,selected};
  });
  forget();say('');update();
 }
 function parseRange(){
  const list=new Set();
  const raw=val('range').replace(/[০-৯]/g,c=>c.charCodeAt(0)-0x09e6)
   .replace(/[०-९]/g,c=>c.charCodeAt(0)-0x0966).replace(/[–—]/g,'-');
  for(const part of raw.split(',')){
   const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
   if(!m)return null;
   const a=Number(m[1]),b=Number(m[2]||a);
   if(a<1||a>b||b>pages.length)return null;
   for(let j=a;j<=b;j++)list.add(j-1);
  }
  return list;
 }
 function clearRange(){
  $('range').value='';
  $('range').removeAttribute('aria-invalid');
  $('range-note').hidden=true;
 }
 function pickRange(jump){
  const list=parseRange();
  const note=$('range-note');
  note.hidden=!!list||!val('range');
  $('range').setAttribute('aria-invalid',String(!note.hidden));
  if(!list){
   // Incomplete input must not discard the user's last valid selection.
   note.textContent='Use pages 1–'+pages.length+' (সঠিক পৃষ্ঠা দিন)';
   forget();update();return;
  }
  select(i=>list.has(i));
  if(jump){
   const first=$('pages').querySelector('.chosen');
   first?.scrollIntoView({block:'nearest',inline:'center'});
  }
 }
 $('pick').onclick=()=>pickRange(true);
 $('range').oninput=()=>pickRange(false);
 $('range').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();pickRange(true);}};
 all('[data-pick]').forEach(b=>b.onclick=()=>{
  clearRange();
  select(i=>({all:true,first:i===0,last:i===pages.length-1,odd:i%2===0,even:i%2===1,none:false})[b.dataset.pick]);
  if(['first','last'].includes(b.dataset.pick))$('pages').querySelector('.chosen')?.scrollIntoView({block:'nearest',inline:'center'});
 });
 $('split').onchange=()=>{forget();update();};
 $('actions').onclick=e=>{
  const op=e.target.dataset.op;if(!op)return;
  if(op==='reverse')change(pages.slice().reverse());
  else if(op==='blank')change([...pages,newPage({width:595,height:842,count:1},0)]);
  else if(!chosen().length)say('Select pages first (পৃষ্ঠা বাছুন)');
  else if(op==='remove')change(pages.filter(p=>!p.selected));
  else if(op==='duplicate')change(pages.flatMap(p=>p.selected?[p,{...p}]:[p]));
  else change(pages.map(p=>p.selected?{...p,turn:(p.turn+(op==='left'?270:90))%360}:p));
 };
 const unique=ps=>Array.from(new Set(ps.map(p=>p.src)));
 const totalBytes=ps=>unique(ps).reduce((n,s)=>n+(s.file?.size||0),0);
 const thumbCache=new Map();
 let thumbQueue=Promise.resolve();
 const observer=new IntersectionObserver(entries=>{
  for(const {target, isIntersecting} of entries){
   if(!isIntersecting){
    target.dataset.near='no';
    if(target.firstElementChild)target.replaceChildren('…');
    continue;
   }
   target.dataset.near='yes';
   if(target.dataset.queued||target.firstElementChild)continue;
   target.dataset.queued='yes';
   const epoch=version;
   thumbQueue=thumbQueue.then(async()=>{
    if(epoch!==version||!target.isConnected||target.dataset.near!=='yes')return;
    const page=pages[+target.dataset.i];
   // Reuse the last few rendered thumbnails when reordering or undoing a move.
   let cv=thumbCache.get(page);
   if(!cv){
    cv=await E.paint(page,215);
    if(epoch!==version||!target.isConnected)return;
    if(thumbCache.size>=12)thumbCache.delete(thumbCache.keys().next().value);
    thumbCache.set(page,cv);
   }
    if(epoch===version&&target.isConnected&&target.dataset.near==='yes')target.replaceChildren(cv);
   }).catch(()=>{target.textContent='Preview unavailable';}).finally(()=>delete target.dataset.queued);
  }
 },{rootMargin:'160px'});
 // Only measure the strip when the layout changes. Scrolling never renders a PDF.
 const strip=$('pages'),slider=$('page-slider');
 let stride=0,frameId=0;
 function showPosition(n){
  slider.value=String(n);
  $('page-position').textContent=n+' / '+pages.length;
  slider.setAttribute('aria-valuetext','Page '+n+' of '+pages.length);
 }
 function syncSlider(){
  frameId=0;
  if(!stride||$('page-jump').hidden)return;
  const last=strip.scrollWidth-strip.clientWidth-strip.scrollLeft<2;
  showPosition(last?pages.length:Math.min(pages.length,1+Math.round(strip.scrollLeft/stride)));
 }
 function measureStrip(){
  const visible=root.classList.contains('page-workspace')&&pages.length>1&&strip.clientWidth>0&&strip.scrollWidth>strip.clientWidth+1;
  $('page-jump').hidden=!visible;
  if(!visible)return;
  stride=strip.children[1].offsetLeft-strip.children[0].offsetLeft;
  slider.max=String(pages.length);
  syncSlider();
 }
 slider.oninput=()=>{
  const n=slider.valueAsNumber;
  showPosition(n);
  strip.scrollLeft=(n-1)*stride;
 };
 strip.addEventListener('scroll',()=>{
  if(!frameId&&!$('page-jump').hidden)frameId=requestAnimationFrame(syncSlider);
 },{passive:true});
 if(window.ResizeObserver)new ResizeObserver(measureStrip).observe(strip);
 else window.addEventListener('resize',measureStrip);
 function update(){
  const count=chosen().length;
  root.classList.toggle('has-pages',!!pages.length);
  $('pages-box').hidden=!pages.length&&!past.length;
  $('output-controls').hidden=$('count').hidden=!pages.length;
  $('choose').textContent=pages.length?'＋ Add files (আরও ফাইল)':'＋ Choose files (ফাইল বাছুন)';
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  $('count').textContent=pages.length+' pages · '+fmt(totalBytes(pages));
  const sources=unique(pages).length;
  $('summary').textContent=sources+(sources===1?' source':' sources');
  $('selection').textContent=count+' / '+pages.length+' selected (নির্বাচিত) · '+(mode==='edit'?'Mark selected, keep all':'Export selected only (শুধু নির্বাচিত পৃষ্ঠা)');
  $('build').disabled=!count||$('range').getAttribute('aria-invalid')==='true';
  $('picker').hidden=!pages.length;
  if(route==='split'){
   const zip=val('split')==='zip';
   $('selection').textContent=count+' / '+pages.length+' selected (নির্বাচিত)';
   $('split-help').textContent=zip?'One PDF per selected page · প্রতি পৃষ্ঠায় একটি PDF':'Selected pages in one file · বাছা পৃষ্ঠা একসঙ্গে';
   $('build').textContent=zip?'Create ZIP · '+count+(count===1?' PDF':' PDFs'):'Create PDF · '+count+(count===1?' page':' pages');
   $('save').textContent=zip?'Download ZIP (ডাউনলোড)':'Download PDF (ডাউনলোড)';
  }else $('save').textContent='Download (ডাউনলোড)';
  if(route==='merge'||route==='organize'){
   $('build').textContent='Create PDF · '+count+(count===1?' page':' pages');
   $('summary').textContent=sources+(sources===1?' file':' files');
  }else if(route==='print'){
   $('build').textContent='Create Print PDF · '+val('nup')+' / sheet';
   $('summary').textContent=sources+(sources===1?' file':' files');
  }else if(route==='compress'){
   $('build').textContent='Compress PDF · ≤ '+num('target')+' KB';
   $('summary').textContent=sources+(sources===1?' file':' files');
  }else if(route==='convert'){
   const fmtLabel=val('convert').toUpperCase();
   $('build').textContent='Convert to '+fmtLabel+' · '+count+(count===1?' page':' pages');
   $('summary').textContent=sources+(sources===1?' file':' files');
  }
  all('.sheet').forEach((card,i)=>{
   card.classList.toggle('chosen',pages[i].selected);card.querySelector('input').checked=pages[i].selected;
  });
 }
 function render(){
  forget();say('');version++;observer.disconnect();clearRange();
  $('files').replaceChildren();$('pages').replaceChildren();
  for(const src of unique(pages)){
   const name=src.file?.name||'Blank page';
   const b=button(name+' · '+fmt(src.file?.size||0),()=>{clearRange();select((_,p)=>p.src===src);},'Select pages from '+name);
   $('files').append(b);
  }
  const frag=document.createDocumentFragment();
  pages.forEach((p,i)=>{
   const card=el('div',null,'sheet'),line=el('div',null,'ps-row');
   const pick=el('input');pick.type='checkbox';pick.setAttribute('aria-label','Select page '+(i+1));
   pick.onchange=()=>{clearRange();select((j,v)=>j===i?pick.checked:v.selected);};
   const label=el('label',null,'ps-inline');label.append(pick,'Page '+(i+1));
   const thumb=button('…',()=>view('source',i),'Preview page '+(i+1));thumb.className='thumb';thumb.dataset.i=i;
   const name=el('small',(p.src.file?.name||'Blank')+' · '+(p.index+1));name.title=name.textContent;
   const left=button('←',()=>move(i,i-1),'Move page left'),right=button('→',()=>move(i,i+1),'Move page right');
   left.disabled=!i;right.disabled=i===pages.length-1;
   if(route==='organize'){
    const rot=button('↻',()=>change(pages.map((q,j)=>j===i?{...q,turn:(q.turn+90)%360}:q)),'Rotate page 90°');
    line.append(left,right,rot,button('＋',()=>choose(i+1),'Insert files after this page'),button('×',()=>change(pages.filter((_,j)=>i!==j)),'Remove page'));
   }else{
    line.append(left,right,button('＋',()=>choose(i+1),'Insert files after this page'),button('×',()=>change(pages.filter((_,j)=>i!==j)),'Remove page'));
   }
   card.append(label,thumb,name,line);card.draggable=true;
   card.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i));};
   card.ondragend=()=>{drag=null;};
   card.ondragover=e=>{e.preventDefault();card.classList.add('over');};
   card.ondragleave=()=>card.classList.remove('over');
   card.ondrop=e=>{e.preventDefault();move(drag,i);drag=null;};
   frag.append(card);observer.observe(thumb);
  });
  $('pages').append(frag);update();requestAnimationFrame(measureStrip);
 }
 const ink=$('ink'),pen=ink.getContext('2d');
 function clearInk(){pen.clearRect(0,0,ink.width,ink.height);inked=false;forget();}
 function point(e){const r=ink.getBoundingClientRect();return [(e.clientX-r.left)*ink.width/r.width,(e.clientY-r.top)*ink.height/r.height];}
 ink.onpointerdown=e=>{ink.setPointerCapture(e.pointerId);pen.beginPath();pen.moveTo(...point(e));pen.lineWidth=4;pen.lineCap='round';pen.strokeStyle='#14295e';};
 ink.onpointermove=e=>{if(ink.hasPointerCapture(e.pointerId)){pen.lineTo(...point(e));pen.stroke();inked=true;forget();}};
 $('erase').onclick=clearInk;
 $('sign-upload').onclick=()=>$('signature').click();
 $('signature').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
   const im=await createImageBitmap(file);
   clearInk();const k=Math.min(ink.width/im.width,ink.height/im.height);
   pen.drawImage(im,(ink.width-im.width*k)/2,(ink.height-im.height*k)/2,im.width*k,im.height*k);inked=true;im.close();
  }catch{say('Choose a signature image (সইয়ের ছবি বাছুন)');}
 };
 function options(){
  const layout=['merge','convert','print'].includes(mode);
  return {mode,split:val('split'),limit:num('target')*1000,quality:val('quality'),gray:check('gray'),
   convert:val('convert'),secure:val('secure'),password:$('password').value,
   nup:num('nup'),per:layout?num('per'):1,paper:layout?val('paper'):'Original',orientation:layout?val('orientation'):'Auto',
   margin:layout?num('margin'):0,mono:mode==='print'&&check('mono'),fit:layout?val('fit'):'Fit',q:layout?num('image-q')/100:.9,
   text:val('text'),water:val('water'),date:check('date')?new Date().toLocaleDateString('en-GB'):'',numbers:check('numbers'),
   x:num('pos-x')/100,y:num('pos-y')/100,font:num('font'),signSize:num('sign-size')/100,signature:inked?ink:null};
 }
 // Move only the transparent mark. The underlying PDF is rendered once per zoom.
 function movablePage(cv,mark,fw,fh){
  const wrap=el('div',null,'placement-page');
  const handle=button('',()=>{},'Move signature or text (সই বা লেখা সরান)');
  handle.className='move-mark';handle.append(mark);wrap.append(cv,handle);
  handle.style.width=fw*100+'%';handle.style.height=fh*100+'%';
  let start;
  function position(x,y){
   $('pos-x').value=Math.max(0,Math.min(100,x));
   $('pos-y').value=Math.max(0,Math.min(100,y));
   handle.style.left=num('pos-x')*(1-fw)+'%';
   handle.style.top=num('pos-y')*(1-fh)+'%';
  }
  position(num('pos-x'),num('pos-y'));
  handle.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   handle.setPointerCapture(e.pointerId);
   start={id:e.pointerId,x:e.clientX,y:e.clientY,left:num('pos-x'),top:num('pos-y')};
  };
  handle.onpointermove=e=>{
   if(start?.id!==e.pointerId)return;
   const box=wrap.getBoundingClientRect();
   position(start.left+100*(e.clientX-start.x)/(box.width*(1-fw)),
            start.top+100*(e.clientY-start.y)/(box.height*(1-fh)));
   forget();
  };
  handle.onlostpointercapture=()=>{start=null;};
  handle.onkeydown=e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!delta)return;
   e.preventDefault();const step=e.shiftKey?5:0.5;
   position(num('pos-x')+delta[0]*step,num('pos-y')+delta[1]*step);forget();
  };
  return wrap;
 }
 let viewing,viewRevision=0;
 const cropIds=['cl','cr','ct','cb'];
 function setCrop(i){cropIds.forEach((id,j)=>$(id).value=pages[i].crop[j]);}
 async function display(){
  if(!viewing)return;
  const seq=++viewRevision,{kind,index,zoom}=viewing;
  const output=kind==='output',compare=output&&mode==='compress',p=output?result.pages[index]:pages[index];
  const count=output?result.count:pages.length;
  $('prev').disabled=index===0;$('next-page').disabled=index+1>=count;
  $('page-num').textContent=(index+1)+' / '+count;
  $('crop').hidden=kind!=='source'||!!p?.src.doc||!p?.src.file;
  $('view-title').textContent=compare?'Compare (তুলনা করুন)':kind==='edit'?'Placement (অবস্থান)':'Preview (প্রিভিউ)';
  const box=$('canvases');
  const width=box.clientWidth||window.innerWidth-70;
  const figures=[];let moving=false;
  const add=(cv,title)=>{
   const figure=el('figure');figure.style.width=Math.max(80,(width-34)/(compare?2:1)*zoom)+'px';
   if(kind==='edit'){
    const page=cv.querySelector('canvas')||cv;
    figure.style.width=Math.min(width-34,window.innerHeight*.50*page.width/page.height)*zoom+'px';
    figure.style.margin='0 auto';
   }
   figure.append(el('figcaption',title),cv);figures.push(figure);
  };
  try{
   const max=Math.min(3200,Math.round(1200*zoom));
   if(!output||compare){
    const page=$('crop').hidden?p:{...p,crop:cropIds.map(num)};
    const cv=await E.paint(page,max);
    let preview=cv;
    if(kind==='edit'&&p.selected){
     const opt=options();
     let w=cv.width*842/max,h=cv.height*842/max;
     if(p.src.doc){
      const pdf=await p.src.doc.getPage(p.index+1);
      ({width:w,height:h}=pdf.getViewport({scale:1,rotation:(pdf.rotate+p.turn)%360}));
     }
     cv.getContext('2d').drawImage(E.overlay(w,h,opt,index,(mark,fw,fh)=>{preview=movablePage(cv,mark,fw,fh);moving=true;}),0,0,cv.width,cv.height);
    }
    add(preview,compare?'Original (আগে)':kind==='edit'&&!p.selected?'Unselected':'Page '+(index+1));
   }
   if(output){
    const cv=await E.paint({src:{doc:result.doc},index,turn:0},max);
    add(cv,compare?'Result (পরে)':'Output · '+(index+1));
   }
   if(seq===viewRevision){
    box.replaceChildren(...figures);
    $('drag-tip').hidden=!moving;
    $('close').textContent=moving?'Done (ঠিক আছে)':'Close ✕';
    if(moving)box.querySelector('.move-mark').scrollIntoView({block:'nearest',inline:'nearest'});
   }
  }catch{if(seq===viewRevision)box.textContent='Unable to preview this page (প্রিভিউ পাওয়া যায়নি)';}
 }
 function view(kind,index=0){
  viewing={kind,index,zoom:1};
  if(kind!=='output')setCrop(index);
  $('canvases').textContent='Loading…';$('viewer').showModal();display();
 }
 $('viewer').onclose=()=>{
  $('drag-tip').hidden=true;$('close').textContent='Close ✕';
  viewRevision++;viewing=null;
  $('viewer').classList.remove('drive-reader');
  $('viewer').querySelectorAll('.drv-shell').forEach(n=>n.remove());
  $('canvases').style.cssText='';$('canvases').replaceChildren();
  if(window.__kpDrvKey){window.removeEventListener('keydown',window.__kpDrvKey);window.__kpDrvKey=null;}
  if(window.__kpDrvClean){window.__kpDrvClean();window.__kpDrvClean=null;}
 };
 $('close').onclick=()=>$('viewer').close();
 for(const [id,n] of [['prev',-1],['next-page',1]])$(id).onclick=()=>{
  if(viewing?.kind==='read'){
   const next=Math.max(0,Math.min(pages.length-1,viewing.index+n));
   viewing.index=next;
   const target=$('canvases').querySelector('figure[data-pidx="'+next+'"]');
   if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
   return;
  }
  viewing.index+=n;if(viewing.kind!=='output')setCrop(viewing.index);display();
 };
 for(const [id,n] of [['zoom-in',.5],['zoom-out',-.5]])$(id).onclick=()=>{
  viewing.zoom=Math.max(.5,Math.min(5,viewing.zoom+n));
  if(viewing.kind==='read'){
   const pct=Math.round(viewing.zoom*100);
   const mw=Math.round(860*viewing.zoom);
   $('canvases').querySelectorAll('figure[data-pidx]').forEach(f=>{
    f.style.width=pct+'%';
    f.style.maxWidth=mw+'px';
   });
   return;
  }
  display();
 };
 for(const id of cropIds)$(id).onchange=display;
 $('apply-crop').onclick=()=>{
  const i=viewing.index;change(pages.map((p,j)=>i===j?{...p,crop:cropIds.map(num)}:p));$('viewer').close();
 };
 $('scan-edit-photo').onclick=()=>{
  const i=viewing?.index,p=i!=null?pages[i]:null;
  if(!p||p.src.doc||!p.src.file||!window.editPdfPhoto)return;
  $('viewer').close();
  window.editPdfPhoto(p.src.file,async edited=>{
   let ok=false;
   await run('Updating page (ছবি আপডেট হচ্ছে)',async signal=>{
    const src=await E.source(edited,ask,signal);
    if(signal.aborted){src.doc?.destroy();abort();}
    inputs.add(src);
    change(pages.map((item,j)=>j===i?newPage(src,0):item));
    ok=true;
   });
   return ok;
  });
 };
 $('placement').onclick=()=>{
  const i=pages.findIndex(p=>p.selected);
  if(i<0)return say('Select a page first (আগে পৃষ্ঠা বাছুন)');
  if(!inked&&!val('text')&&!check('date')&&!val('water')&&!check('numbers'))return say('Draw or upload your signature first (আগে সই আঁকুন বা ছবি বাছুন)');
  view('edit',i);
 };
 function filename(ext){
  const base=val('filename').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/\.(pdf|zip|png|jpg)$/i,'').replace(/[. ]+$/,'');
  return (base||'Document')+'.'+ext;
 }
 function validate(opt,ps){
  if(!ps.length)return 'Select pages first (পৃষ্ঠা বাছুন)';
  if(mode==='compress'&&(!opt.limit||!$('target').validity.valid))return 'Enter 1–500000 KB (সাইজ দিন)';
  if(!$('layout').hidden&&!$('margin').validity.valid)return 'Margin must be 0–50 mm (মার্জিন ঠিক করুন)';
  if(mode==='security'){
   if(opt.secure==='unlock'&&!ps.some(p=>p.src.locked))return 'Choose a password-protected PDF first (পাসওয়ার্ড দেওয়া PDF বাছুন)';
   if(opt.secure==='protect'&&(!opt.password.trim()||opt.password!==$('confirm-password').value))return 'Enter matching passwords (একই পাসওয়ার্ড দুবার দিন)';
  }
  if(mode==='edit'&&!opt.signature&&!opt.text&&!opt.water&&!opt.date&&!opt.numbers)return 'Add text, a signature or page numbers (সই বা লেখা দিন)';
 }
 $('build').onclick=async()=>{
  const opt=options(),ps=mode==='edit'?pages:chosen(),warning=validate(opt,ps);
  if(warning)return say(warning);
  forget();
  await run('Preparing (তৈরি হচ্ছে)',async signal=>{
   const output=await E.create(ps,opt,signal,n=>progress('Processing (কাজ চলছে) · '+Math.floor(n*95)+'%',n*.95));
   signal.throwIfAborted();
   progress('Checking output (যাচাই চলছে)',.97);
   const {bytes,ext,protectedFile}=output;
   const doc=ext==='pdf'?await E.read(bytes,protectedFile?opt.password:undefined):null;
   if(signal.aborted){doc?.destroy();abort();}
   const type={pdf:'application/pdf',jpg:'image/jpeg',png:'image/png',zip:'application/zip'}[ext];
   const file=new File([bytes],filename(ext),{type});
   const url=URL.createObjectURL(file),count=doc?.numPages||ps.length;
   result={file,url,doc,count,pages:ps};
   $('save').href=url;$('save').download=file.name;
   $('result-title').textContent='✓ '+file.name+' · Ready (তৈরি হয়েছে)';
   const original=totalBytes(ps);
   const saving=original>file.size&&ps.length===unique(ps).reduce((n,s)=>n+s.count,0)?' · '+Math.floor(100*(1-file.size/original))+'% smaller':'';
   $('stats').textContent=count+(count===1?' page':' pages')+' · Source files '+fmt(original)+' → '+fmt(file.size)+saving;
   $('quality-note').hidden=$('limit').hidden=mode!=='compress';
   $('limit').classList.toggle('missed',file.size>opt.limit);
   $('limit').textContent='PDF · Target '+fmt(opt.limit)+' · '+(file.size<=opt.limit?'✓ Within limit (সীমার মধ্যে)':'Above target (সীমার বেশি) · Try a lower quality')+' · '+file.size.toLocaleString()+' bytes'+(output.unchanged?' · Original kept (মূল ফাইল)':'');
   $('view').hidden=ext==='zip';$('view').textContent=mode==='compress'?'Compare (তুলনা করুন)':'Preview (দেখুন)';
   $('print').hidden=!doc;$('continue').hidden=!doc||protectedFile;
   try{$('share').hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));}catch{$('share').hidden=true;}
   $('share-help').hidden=!$('share').hidden;
   $('continue').open=false;
   $('next').replaceChildren();
   for(const key of keys.filter(k=>k!==mode)){
    $('next').append(button(modes[key][0]+' ('+modes[key][1]+')',async()=>{
     const file=result.file;
     await run('Opening result (ফাইল খুলছে)',async signal=>{
      const src=await E.source(file,ask,signal);inputs.add(src);
      change(Array.from({length:src.count},(_,index)=>newPage(src,index)));
      $('text').value=$('water').value='';$('numbers').checked=$('date').checked=false;clearInk();
     });
     if(!result){navigate(key);go('work-title');}
    }));
   }
   if(protectedFile)$('password').value=$('confirm-password').value='';
   $('result').hidden=false;
  });
 };
 let printingNow=false;
 async function printPdfPages(srcList,docName,btn){
  if(!srcList?.length)return say('Print unavailable for this source.');
  if(printingNow)return say('Print is already preparing…');
  printingNow=true;
  const oldLabel=btn?.textContent;
  if(btn){btn.disabled=true;btn.textContent='…';}
  say('Preparing '+srcList.length+' page'+(srcList.length===1?'':'s')+' for print…');
  let frame=null;
  try{
   const useJpeg=srcList.length>12;
   const maxPx=useJpeg?1500:1800;
   const imgs=[];
   for(let i=0;i<srcList.length;i++){
    const cv=await E.paint(srcList[i],maxPx);
    imgs.push(useJpeg?cv.toDataURL('image/jpeg',0.92):cv.toDataURL('image/png'));
   }
   frame=document.createElement('iframe');
   frame.setAttribute('aria-hidden','true');
   frame.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
   document.body.append(frame);
   const doc=frame.contentDocument;
   const safeTitle=String(docName||'Document.pdf').replace(/[<>&"]/g,'');
   const bodyHtml=imgs.map(src=>`<div class="pg"><img src="${src}" alt=""></div>`).join('');
   doc.open();
   doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>@page{margin:0}html,body{margin:0;padding:0;background:#fff}.pg{width:100%;margin:0;padding:0;page-break-after:always;break-after:page;text-align:center}.pg:last-child{page-break-after:auto;break-after:auto}img{display:block;width:100%;max-width:100%;height:auto;max-height:100vh;margin:0 auto;object-fit:contain}</style></head><body>${bodyHtml}</body></html>`);
   doc.close();
   const allImgs=Array.from(doc.images);
   await Promise.all(allImgs.map(im=>im.complete?Promise.resolve():new Promise(r=>{im.onload=r;im.onerror=r;})));
   await new Promise(r=>setTimeout(r,80));
   const win=frame.contentWindow;
   const cleanup=()=>{try{frame?.remove();}catch{}frame=null;};
   win.addEventListener('afterprint',cleanup,{once:true});
   setTimeout(cleanup,60000);
   win.focus();
   win.print();
  }catch{
   try{frame?.remove();}catch{}
   say('Unable to print. Download the PDF and print from your viewer.');
  }finally{
   printingNow=false;
   if(btn){btn.disabled=false;if(oldLabel!=null)btn.textContent=oldLabel;}
  }
 }
 async function openContinuousReader(custom){
  const list=custom?.doc
   ?Array.from({length:custom.count||custom.doc.numPages},(_,index)=>({src:{doc:custom.doc},index,turn:0}))
   :pages;
  if(!list.length){openReaderAfterAdd=true;$('pm-files').click();return;}
  const seq=++viewRevision;
  const total=list.length;
  const dlg=$('viewer');
  dlg.querySelectorAll('.drv-shell').forEach(n=>n.remove());
  dlg.classList.add('drive-reader');
  viewing={kind:'read',index:0,zoom:1,rot:0};

  const docName=custom?.name||pages[0]?.src?.name||pages[0]?.src?.file?.name||'Document.pdf';
  const shell=el('div',null,'drv-shell');

  // Top Google Drive app bar
  const top=el('header',null,'drv-top');
  const backBtn=button('←',()=>dlg.close(),'Close PDF Reader');
  backBtn.className='drv-btn';
  const titleWrap=el('div',null,'drv-title-wrap');
  const badge=el('span','PDF','drv-pdf-badge');
  const title=el('span',docName,'drv-title');
  const sub=el('span',total+' page'+(total===1?'':'s'),'drv-sub');
  titleWrap.append(badge,title,sub);

  const actions=el('div',null,'drv-actions');
  const findBtn=button('⌕',null,'Find in PDF');
  findBtn.className='drv-btn';

  const getShareFile=async()=>{
   if(custom?.file)return custom.file;
   const f=pages[0]?.src?.file;
   if(f)return f;
   if(custom?.url){
    const res=await fetch(custom.url);
    const blob=await res.blob();
    return new File([blob],custom.name||docName,{type:'application/pdf'});
   }
   return null;
  };
  const doShare=async()=>{
   try{
    const f=await getShareFile();
    if(!f)return say('Share unavailable for this source.');
    if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[f]}))){
     await navigator.share({title:f.name||docName,files:[f]});
     return;
    }
    if(navigator.share){
     await navigator.share({title:docName,url:location.href});
     return;
    }
    say('Sharing is not supported here — use Download from ⋮ menu.');
   }catch(e){
    if(e?.name!=='AbortError')say('Could not share. Try Download from ⋮ menu.');
   }
  };
  const shareBtn=el('button',null,'drv-btn');
  shareBtn.type='button';
  shareBtn.setAttribute('aria-label','Share PDF');
  shareBtn.title='Share PDF';
  shareBtn.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
  shareBtn.onclick=doShare;

  const moreBtn=button('⋮',null,'More options');
  moreBtn.className='drv-btn drv-more-btn';
  moreBtn.setAttribute('aria-haspopup','menu');
  moreBtn.setAttribute('aria-expanded','false');

  const menu=el('div',null,'drv-menu');
  menu.hidden=true;
  menu.setAttribute('role','menu');
  const closeMenu=()=>{menu.hidden=true;moreBtn.setAttribute('aria-expanded','false');};
  const mkItem=(icon,label,onClick)=>{
   const it=el('button',null,'drv-menu-item');
   it.type='button';
   it.setAttribute('role','menuitem');
   const ic=el('span',icon,'drv-mi-ico');
   const lb=el('span',label,'drv-mi-lbl');
   it.append(ic,lb);
   it.onclick=()=>{closeMenu();onClick(it,ic,lb);};
   menu.append(it);
   return {it,ic,lb};
  };

  let nightItem=null;
  const printBtn=el('button',null,'drv-menu-item');
  printBtn.type='button';printBtn.setAttribute('role','menuitem');
  const pIc=el('span','⎙','drv-mi-ico'),pLb=el('span','Print PDF','drv-mi-lbl');
  printBtn.append(pIc,pLb);
  printBtn.onclick=()=>{closeMenu();printPdfPages(list,docName,pIc);};

  const thItem=mkItem('⊞','Page Thumbnails',()=>{});
  const thBtn=thItem.it;
  const nightBtn=mkItem('☾','Night Reading Mode',()=>{});
  nightItem=nightBtn;
  const rotBtn=mkItem('↻','Rotate 90°',()=>{});
  const fitBtn=mkItem('⤢','Fit / Zoom 100%',()=>{});
  menu.append(printBtn);
  const dlBtn=mkItem('↓','Download PDF',()=>{
   if(custom?.url){
    const a=el('a');a.href=custom.url;a.download=custom.name||docName;a.click();
    return;
   }
   const f=custom?.file||pages[0]?.src?.file;
   if(f){
    const u=URL.createObjectURL(f);
    const a=el('a');a.href=u;a.download=f.name||docName;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),1500);
   }else{say('Download unavailable for this source.');}
  });
  moreBtn.onclick=e=>{
   e.stopPropagation();
   const open=menu.hidden;
   menu.hidden=!open;
   moreBtn.setAttribute('aria-expanded',String(open));
  };
  shell.addEventListener('click',e=>{
   if(!menu.hidden&&!menu.contains(e.target)&&e.target!==moreBtn)closeMenu();
  });

  actions.append(findBtn,shareBtn,moreBtn);
  top.append(backBtn,titleWrap,actions,menu);

  // Premium Chrome / Google Drive Find-in-Page pill bar (100% offline!)
  const sBar=el('div',null,'drv-search-bar');
  sBar.hidden=true;
  const sBack=button('←',null,'Close search');sBack.className='drv-btn';
  const sPill=el('div',null,'drv-search-pill');
  const sIco=el('span',null,'drv-search-ico');
  sIco.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>';
  const sIn=el('input');sIn.type='search';sIn.placeholder='Search in PDF…';
  sIn.className='drv-search-input';
  sIn.autocomplete='off';sIn.spellcheck=false;
  const sCnt=el('span','','drv-search-cnt');
  const sClear=button('×',null,'Clear search');sClear.className='drv-search-clear';sClear.hidden=true;
  sPill.append(sIco,sIn,sCnt,sClear);
  const sPrev=button('↑',null,'Previous match');sPrev.className='drv-btn drv-s-nav';
  const sNext=button('↓',null,'Next match');sNext.className='drv-btn drv-s-nav';
  sBar.append(sBack,sPill,sPrev,sNext);

  let nightOn=false,textCache=null,textLoading=false,matches=[],mIdx=-1;
  const _mCv=document.createElement('canvas');
  const _mCtx=_mCv.getContext('2d');
  const measureRatio=(str,pos,len,styles,fontName)=>{
   if(!str||pos===0&&len===str.length)return [0,1];
   try{
    const fam=styles?.[fontName]?.fontFamily||'sans-serif';
    _mCtx.font='100px '+fam;
    const full=_mCtx.measureText(str).width;
    if(full>0){
     const start=_mCtx.measureText(str.slice(0,pos)).width;
     const seg=_mCtx.measureText(str.slice(pos,pos+len)).width;
     return [start/full,seg/full];
    }
   }catch{}
   const tl=Math.max(1,str.length);
   return [pos/tl,len/tl];
  };
  const clearHighlights=()=>{
   stack.querySelectorAll('.drv-hl-layer').forEach(n=>n.remove());
  };
  const itemBox=(info,it,pos,len)=>{
   const tr=it.transform;
   if(!tr||!info.vpW||!info.vpH)return null;
   const vpT=info.vpT;
   const m=window.pdfjsLib?.Util?.transform
    ?window.pdfjsLib.Util.transform(vpT,tr)
    :[vpT[0]*tr[0]+vpT[2]*tr[1],vpT[1]*tr[0]+vpT[3]*tr[1],vpT[0]*tr[2]+vpT[2]*tr[3],vpT[1]*tr[2]+vpT[3]*tr[3],vpT[0]*tr[4]+vpT[2]*tr[5]+vpT[4],vpT[1]*tr[4]+vpT[3]*tr[5]+vpT[5]];
   const fontH=Math.hypot(m[2],m[3])||Math.abs(it.height)||12;
   const scaleX=Math.hypot(m[0],m[1])/Math.max(0.001,Math.hypot(tr[0],tr[1]));
   const baseW=Math.abs(it.width||0)*scaleX;
   const [rStart,rSeg]=measureRatio(it.str||'',pos,len,info.styles,it.fontName);
   const padX=Math.max(1.2,fontH*0.1);
   const x=m[4]+baseW*rStart-padX;
   const w=Math.max(1.5,baseW*rSeg)+padX*2;
   const y=m[5]-fontH*0.84;
   const h=fontH*1.06;
   return {
    left:Math.max(0,Math.min(100,(x/info.vpW)*100)),
    top:Math.max(0,Math.min(100,(y/info.vpH)*100)),
    width:Math.max(0.35,Math.min(100,(w/info.vpW)*100)),
    height:Math.max(0.5,Math.min(100,(h/info.vpH)*100))
   };
  };
  const focusMatch=idx=>{
   if(!matches.length)return;
   const prev=matches[mIdx];
   if(prev?.els)prev.els.forEach(s=>s.classList.remove('active'));
   mIdx=(idx+matches.length)%matches.length;
   const cur=matches[mIdx];
   sCnt.textContent=(mIdx+1)+' / '+matches.length;
   updatePageChrome(cur.page);
   if(pageEls[cur.page])paintPage(pageEls[cur.page]);
   if(cur.els?.length){
    cur.els.forEach(s=>s.classList.add('active'));
    cur.els[0].scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'});
   }else{
    jumpTo(cur.page);
   }
  };
  const renderHighlights=()=>{
   clearHighlights();
   const byPage=new Map();
   matches.forEach(m=>{
    if(!byPage.has(m.page))byPage.set(m.page,[]);
    byPage.get(m.page).push(m);
   });
   byPage.forEach((pMatches,pIdx)=>{
    const pgEl=pageEls[pIdx];
    if(!pgEl)return;
    const layer=el('div',null,'drv-hl-layer'+(nightOn?' is-night':''));
    if(viewing?.rot)layer.style.transform='rotate('+viewing.rot+'deg)';
    pMatches.forEach(m=>{
     m.els=[];
     m.boxes.forEach(b=>{
      const s=el('span',null,'drv-hl');
      s.style.cssText=`left:${b.left.toFixed(3)}%;top:${b.top.toFixed(3)}%;width:${b.width.toFixed(3)}%;height:${b.height.toFixed(3)}%`;
      layer.append(s);
      m.els.push(s);
     });
    });
    pgEl.append(layer);
   });
  };
  const loadTexts=async()=>{
   if(textCache||textLoading)return;
   textLoading=true;sCnt.textContent='…';
   const out=[];
   for(let i=0;i<list.length;i++){
    const pg=list[i];
    if(!pg?.src?.doc){out.push(null);continue;}
    try{
     const p=await pg.src.doc.getPage(pg.index+1);
     const vp=p.getViewport({scale:1});
     const tc=await p.getTextContent();
     out.push({vpW:vp.width,vpH:vp.height,vpT:vp.transform,items:tc.items||[],styles:tc.styles||{}});
    }catch{out.push(null);}
   }
   textLoading=false;textCache=out;
   if(sIn.value.trim())runFind(sIn.value.trim());else sCnt.textContent='';
  };
  const runFind=q=>{
   const needle=q.toLowerCase();
   clearHighlights();
   if(!needle){matches=[];mIdx=-1;sCnt.textContent='';syncSearchUi('',0);return;}
   if(!textCache){loadTexts();return;}
   matches=[];
   textCache.forEach((info,pIdx)=>{
    if(!info?.items?.length)return;
    let joined='';
    const spans=[];
    for(const it of info.items){
     const s=it.str||'';
     if(!s)continue;
     if(joined)joined+=' ';
     spans.push({start:joined.length,end:joined.length+s.length,it,low:s.toLowerCase()});
     joined+=s.toLowerCase();
    }
    let from=0;
    while(from<=joined.length-needle.length){
     const at=joined.indexOf(needle,from);
     if(at<0)break;
     const end=at+needle.length;
     const boxes=[];
     for(const sp of spans){
      if(sp.end<=at)continue;
      if(sp.start>=end)break;
      const sPos=Math.max(0,at-sp.start);
      const sEnd=Math.min(sp.low.length,end-sp.start);
      if(sEnd>sPos){
       const b=itemBox(info,sp.it,sPos,sEnd-sPos);
       if(b)boxes.push(b);
      }
     }
     if(boxes.length)matches.push({page:pIdx,boxes,els:[]});
     from=at+Math.max(1,needle.length);
    }
   });
   if(!matches.length){mIdx=-1;sCnt.textContent='0 / 0';syncSearchUi(needle,0);return;}
   syncSearchUi(needle,matches.length);
   renderHighlights();
   mIdx=-1;
   focusMatch(0);
  };
  const stepFind=d=>{
   if(!matches.length)return;
   focusMatch(mIdx+d);
  };
  const syncSearchUi=(q,count)=>{
   sClear.hidden=!q;
   sCnt.classList.remove('has-hit','no-hit');
   if(q&&count===0)sCnt.classList.add('no-hit');
   else if(q&&count>0)sCnt.classList.add('has-hit');
   sPrev.disabled=!count;
   sNext.disabled=!count;
  };
  sClear.onclick=()=>{sIn.value='';runFind('');sIn.focus();};
  findBtn.onclick=()=>{sBar.hidden=false;syncSearchUi(sIn.value.trim(),matches.length);sIn.focus();loadTexts();};
  sBack.onclick=()=>{sBar.hidden=true;sIn.value='';sCnt.textContent='';matches=[];mIdx=-1;syncSearchUi('',0);clearHighlights();};
  sIn.oninput=()=>runFind(sIn.value.trim());
  sIn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();stepFind(e.shiftKey?-1:1);}};
  sPrev.onclick=()=>stepFind(-1);
  sNext.onclick=()=>stepFind(1);
  nightBtn.it.onclick=()=>{
   closeMenu();
   nightOn=!nightOn;
   shell.classList.toggle('drv-night',nightOn);
   nightItem.ic.textContent=nightOn?'☀':'☾';
   nightItem.lb.textContent=nightOn?'Day Reading Mode':'Night Reading Mode';
   nightBtn.it.setAttribute('aria-pressed',String(nightOn));
   stack.querySelectorAll('.drv-page canvas').forEach(cv=>{
    cv.style.filter=nightOn?'invert(1) hue-rotate(180deg)':'none';
   });
   stack.querySelectorAll('.drv-hl-layer').forEach(l=>{
    l.classList.toggle('is-night',nightOn);
   });
  };

  // Floating page indicator pill (top-left like Google Drive)
  const pillTop=el('div','1 / '+total,'drv-pill-top');

  // Body = optional thumbnails sidebar + vertical continuous paper stack
  const body=el('div',null,'drv-body');
  const thumbs=el('aside',null,'drv-thumbs');
  thumbs.hidden=true;
  const stage=el('div',null,'drv-stage');
  const stack=el('div',null,'drv-stack');
  stage.append(stack);
  body.append(thumbs,stage);

  // Floating bottom Google Drive control bar
  const bar=el('div',null,'drv-bar');
  const upBtn=button('↑',()=>jumpTo(viewing.index-1),'Previous page');upBtn.className='drv-btn';
  const dnBtn=button('↓',()=>jumpTo(viewing.index+1),'Next page');dnBtn.className='drv-btn';
  const jumpWrap=el('span',null,'drv-jump');
  const pageInput=el('input',null,'drv-page-input');
  pageInput.type='number';pageInput.min='1';pageInput.max=String(total);pageInput.value='1';
  pageInput.setAttribute('aria-label','Jump to page');
  const totalLbl=el('span','/ '+total);
  jumpWrap.append(pageInput,totalLbl);
  const sep=el('span',null,'drv-sep');
  const zOut=button('−',()=>setZoom(viewing.zoom-0.25),'Zoom out');zOut.className='drv-btn';
  const zPct=button('100%',()=>setZoom(1),'Reset zoom to 100%');zPct.className='drv-btn drv-zoom-pct';
  const zIn=button('＋',()=>setZoom(viewing.zoom+0.25),'Zoom in');zIn.className='drv-btn';
  bar.append(upBtn,jumpWrap,dnBtn,sep,zOut,zPct,zIn);

  shell.append(top,sBar,pillTop,body,bar);
  dlg.append(shell);

  const pageEls=[];
  const thItems=[];
  const baseWidth=()=>Math.min(880,Math.max(280,stage.clientWidth-32));

  const resumeKey='kp_pdf_pos_'+docName.replace(/[^a-z0-9._-]/gi,'_').slice(0,80)+'_'+total;
  let resumeSaveTimer=0;
  function updatePageChrome(idx){
   const clamped=Math.max(0,Math.min(total-1,idx));
   if(viewing)viewing.index=clamped;
   pillTop.textContent=(clamped+1)+' / '+total;
   if(document.activeElement!==pageInput)pageInput.value=String(clamped+1);
   upBtn.disabled=clamped<=0;
   dnBtn.disabled=clamped>=total-1;
   thItems.forEach((it,i)=>it.classList.toggle('active',i===clamped));
   if(total>1){
    if(resumeSaveTimer)clearTimeout(resumeSaveTimer);
    resumeSaveTimer=setTimeout(()=>{try{localStorage.setItem(resumeKey,String(clamped));}catch{}},400);
   }
  }

  function applyLayout(){
   if(!viewing)return;
   const w=Math.round(baseWidth()*viewing.zoom);
   zPct.textContent=Math.round(viewing.zoom*100)+'%';
   pageEls.forEach(pg=>{
    pg.style.width=w+'px';
    const cv=pg.querySelector('canvas');
    if(cv)cv.style.transform=viewing.rot?'rotate('+viewing.rot+'deg)':'none';
    const hl=pg.querySelector('.drv-hl-layer');
    if(hl)hl.style.transform=viewing.rot?'rotate('+viewing.rot+'deg)':'none';
    const lk=pg.querySelector('.drv-link-layer');
    if(lk)lk.style.transform=viewing.rot?'rotate('+viewing.rot+'deg)':'none';
   });
  }

  let sharpTimer=0;
  const targetRenderPx=()=>{
   const dpr=Math.min(2.5,Math.max(1.5,window.devicePixelRatio||2));
   return Math.min(3800,Math.round(Math.max(1400,baseWidth()*(viewing?.zoom||1)*dpr)));
  };
  function sharpenPage(pg){
   if(!pg||!pg.dataset.loaded||pg.dataset.sharpening)return;
   const idx=Number(pg.dataset.pidx);
   const prevPx=Number(pg.dataset.px||0);
   const want=targetRenderPx();
   if(want<=prevPx*1.16)return;
   pg.dataset.sharpening='1';
   E.paint(list[idx],want).then(cv=>{
    pg.dataset.sharpening='';
    if(seq!==viewRevision)return;
    const old=pg.querySelector('canvas');
    cv.style.transform=viewing?.rot?'rotate('+viewing.rot+'deg)':'none';
    cv.style.filter=nightOn?'invert(1) hue-rotate(180deg)':'none';
    if(old)old.replaceWith(cv);
    else pg.prepend(cv);
    pg.dataset.px=String(want);
   }).catch(()=>{pg.dataset.sharpening='';});
  }
  function scheduleSharpen(){
   if(sharpTimer)clearTimeout(sharpTimer);
   sharpTimer=setTimeout(()=>{
    sharpTimer=0;
    if(!viewing||viewing.kind!=='read')return;
    const cur=viewing.index||0;
    for(let i=Math.max(0,cur-1);i<=Math.min(pageEls.length-1,cur+1);i++){
     sharpenPage(pageEls[i]);
    }
   },180);
  }
  function setZoom(z){
   if(!viewing)return;
   viewing.zoom=Math.max(0.5,Math.min(3.5,Math.round(z*100)/100));
   applyLayout();
   scheduleSharpen();
  }

  function jumpTo(idx){
   const clamped=Math.max(0,Math.min(total-1,idx));
   updatePageChrome(clamped);
   const target=pageEls[clamped];
   if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
  }

  async function attachLinks(pgEl,pgInfo){
   if(!pgInfo?.src?.doc||pgEl.querySelector('.drv-link-layer'))return;
   try{
    const doc=pgInfo.src.doc;
    const p=await doc.getPage(pgInfo.index+1);
    const vp=p.getViewport({scale:1});
    const annots=await p.getAnnotations({intent:'display'});
    const links=(annots||[]).filter(a=>a&&a.subtype==='Link'&&a.rect&&(a.url||a.unsafeUrl||a.dest));
    if(!links.length||seq!==viewRevision)return;
    const layer=el('div',null,'drv-link-layer');
    if(viewing?.rot)layer.style.transform='rotate('+viewing.rot+'deg)';
    for(const a of links){
     const r=vp.convertToViewportRectangle(a.rect);
     const x=Math.min(r[0],r[2]),y=Math.min(r[1],r[3]);
     const w=Math.abs(r[2]-r[0]),h=Math.abs(r[3]-r[1]);
     if(w<2||h<2)continue;
     const boxCss=`left:${(x/vp.width*100).toFixed(3)}%;top:${(y/vp.height*100).toFixed(3)}%;width:${(w/vp.width*100).toFixed(3)}%;height:${(h/vp.height*100).toFixed(3)}%`;
     const rawUrl=a.url||a.unsafeUrl;
     if(rawUrl){
      let safe='';
      try{
       const u=new URL(rawUrl);
       if(['http:','https:','mailto:','tel:'].includes(u.protocol))safe=u.href;
      }catch{}
      if(!safe)continue;
      const link=el('a',null,'drv-link');
      link.href=safe;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.title=safe;
      link.setAttribute('aria-label','Open link: '+safe);
      link.style.cssText=boxCss;
      layer.append(link);
     }else if(a.dest){
      const btn=el('button',null,'drv-link');
      btn.type='button';
      btn.title='Jump to section';
      btn.style.cssText=boxCss;
      btn.onclick=async e=>{
       e.preventDefault();
       try{
        const dest=typeof a.dest==='string'?await doc.getDestination(a.dest):a.dest;
        if(Array.isArray(dest)&&dest[0]){
         const targetIdx=await doc.getPageIndex(dest[0]);
         if(Number.isInteger(targetIdx))jumpTo(targetIdx);
        }
       }catch{}
      };
      layer.append(btn);
     }
    }
    if(layer.children.length)pgEl.append(layer);
   }catch{}
  }

  function paintPage(pg){
   if(!pg||pg.dataset.loaded)return;
   const idx=Number(pg.dataset.pidx);
   pg.dataset.loaded='1';
   const ph=pg.querySelector('.drv-page-ph');
   const maxPx=targetRenderPx();
   E.paint(list[idx],maxPx).then(cv=>{
    if(seq!==viewRevision)return;
    cv.style.transform=viewing?.rot?'rotate('+viewing.rot+'deg)':'none';
    cv.style.filter=nightOn?'invert(1) hue-rotate(180deg)':'none';
    if(ph)ph.replaceWith(cv);else pg.append(cv);
    pg.dataset.px=String(maxPx);
    attachLinks(pg,list[idx]);
   }).catch(()=>{if(ph)ph.textContent='Unable to render page '+(idx+1);});
  }

  function paintThumb(it){
   if(!it||it.dataset.loaded)return;
   const idx=Number(it.dataset.pidx);
   it.dataset.loaded='1';
   const frame=it.querySelector('.drv-th-frame');
   E.paint(list[idx],240).then(cv=>{
    if(seq!==viewRevision)return;
    frame.replaceChildren(cv);
   }).catch(()=>{});
  }

  const io=new IntersectionObserver(entries=>{
   if(seq!==viewRevision){io.disconnect();return;}
   for(const ent of entries){
    if(ent.isIntersecting)paintPage(ent.target);
   }
  },{root:stage,rootMargin:'600px 0px'});

  const liveIo=new IntersectionObserver(entries=>{
   if(seq!==viewRevision){liveIo.disconnect();return;}
   let best=null;
   for(const ent of entries){
    if(ent.isIntersecting&&(!best||ent.intersectionRatio>best.intersectionRatio))best=ent;
   }
   if(best)updatePageChrome(Number(best.target.dataset.pidx));
  },{root:stage,threshold:[0.15,0.4,0.65]});

  const thIo=new IntersectionObserver(entries=>{
   if(seq!==viewRevision){thIo.disconnect();return;}
   for(const ent of entries){
    if(ent.isIntersecting)paintThumb(ent.target);
   }
  },{root:thumbs,rootMargin:'240px 0px'});

  list.forEach((_,idx)=>{
   const pg=el('div',null,'drv-page');
   pg.dataset.pidx=String(idx);
   const ph=el('div','Loading page '+(idx+1)+'…','drv-page-ph');
   pg.append(ph);
   pg.addEventListener('dblclick',()=>setZoom(viewing.zoom>1.2?1:1.75));
   pageEls.push(pg);
   stack.append(pg);

   const it=el('button',null,'drv-th-item');
   it.type='button';
   it.dataset.pidx=String(idx);
   const frame=el('div',null,'drv-th-frame');
   const lbl=el('span',String(idx+1),'drv-th-label');
   it.append(frame,lbl);
   it.onclick=()=>{jumpTo(idx);if(window.innerWidth<=680){thumbs.hidden=true;thBtn.setAttribute('aria-pressed','false');}};
   thItems.push(it);
   thumbs.append(it);
  });

  thBtn.onclick=()=>{
   closeMenu();
   thumbs.hidden=!thumbs.hidden;
   thBtn.setAttribute('aria-pressed',String(!thumbs.hidden));
   if(!thumbs.hidden){
    thItems.slice(0,8).forEach(paintThumb);
    thItems.forEach(it=>thIo.observe(it));
    thItems[viewing.index]?.scrollIntoView({block:'nearest'});
   }
  };
  rotBtn.it.onclick=()=>{
   closeMenu();
   if(!viewing)return;
   viewing.rot=(viewing.rot+90)%360;
   applyLayout();
  };
  fitBtn.it.onclick=()=>{
   closeMenu();
   if(!viewing)return;
   setZoom(viewing.zoom===1?1.35:1);
  };
  pageInput.onchange=()=>{
   const v=parseInt(pageInput.value,10);
   if(!Number.isNaN(v))jumpTo(v-1);else pageInput.value=String(viewing.index+1);
  };
  pageInput.onkeydown=e=>{if(e.key==='Enter'){pageInput.blur();pageInput.onchange();}};

  if(window.__kpDrvKey)window.removeEventListener('keydown',window.__kpDrvKey);
  window.__kpDrvKey=e=>{
   if(!dlg.open||viewing?.kind!=='read')return;
   if(e.target===pageInput||e.target===sIn)return;
   if(e.key==='ArrowDown'||e.key==='PageDown'||e.key==='j'){e.preventDefault();jumpTo(viewing.index+1);}
   else if(e.key==='ArrowUp'||e.key==='PageUp'||e.key==='k'){e.preventDefault();jumpTo(viewing.index-1);}
   else if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(viewing.zoom+0.25);}
   else if(e.key==='-'){e.preventDefault();setZoom(viewing.zoom-0.25);}
   else if(e.key==='0'){e.preventDefault();setZoom(1);}
  };
  window.addEventListener('keydown',window.__kpDrvKey);

  // Clickable 1 / N floating pill -> quick page jump
  pillTop.title='Tap to jump to page';
  pillTop.setAttribute('role','button');
  pillTop.tabIndex=0;
  const openQuickJump=()=>{
   shell.classList.remove('drv-chrome-hidden');
   pageInput.focus();
   try{pageInput.select();}catch{}
  };
  pillTop.onclick=e=>{e.stopPropagation();openQuickJump();};
  pillTop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openQuickJump();}};

  // Single tap on page toggles fullscreen reading mode (hides/shows top & bottom bars)
  let tapTimer=0,didScroll=false,touchStartY=0,touchStartX=0;
  const onTapStart=e=>{
   if(e.touches?.length===1){didScroll=false;touchStartX=e.touches[0].clientX;touchStartY=e.touches[0].clientY;}
  };
  const onTapMove=e=>{
   if(e.touches?.length===1){
    if(Math.abs(e.touches[0].clientX-touchStartX)>10||Math.abs(e.touches[0].clientY-touchStartY)>10)didScroll=true;
   }
  };
  stage.addEventListener('touchstart',onTapStart,{passive:true});
  stage.addEventListener('touchmove',onTapMove,{passive:true});

  // Google-Drive-grade GPU pinch-to-zoom: stack-relative origin + exponential tremor filter + locked overflow!
  let pinchDist=0,pinchBaseZoom=1,pinchTargetZoom=1,pinchSmoothZoom=1,pinchLastScale=1,pinchRaf=0,pinchOriginX=0,pinchOriginY=0,pinchViewX=0,pinchViewY=0,lastTap=0;
  const applyPinchFrame=()=>{
   pinchRaf=0;
   if(!pinchDist||!viewing)return;
   // Low-pass exponential filter removes 100% of capacitive finger micro-tremor (zero shivering!)
   const next=pinchSmoothZoom+(pinchTargetZoom-pinchSmoothZoom)*0.48;
   pinchSmoothZoom=Math.abs(pinchTargetZoom-next)<0.002?pinchTargetZoom:next;
   const s=pinchSmoothZoom/pinchBaseZoom;
   if(Math.abs(s-pinchLastScale)>=0.004){
    pinchLastScale=s;
    stack.style.transform='translate3d(0,0,0) scale('+s.toFixed(4)+')';
    zPct.textContent=Math.round(pinchSmoothZoom*100)+'%';
   }
   if(Math.abs(pinchTargetZoom-pinchSmoothZoom)>=0.002){
    pinchRaf=requestAnimationFrame(applyPinchFrame);
   }
  };
  const finishPinch=()=>{
   if(!pinchDist)return;
   if(pinchRaf){cancelAnimationFrame(pinchRaf);pinchRaf=0;}
   const oldZoom=pinchBaseZoom;
   const newZoom=Math.max(0.5,Math.min(3.5,Math.round(pinchSmoothZoom*100)/100));
   const ratio=newZoom/oldZoom;
   const prevTop=stage.scrollTop;
   const prevLeft=stage.scrollLeft;
   pinchDist=0;pinchLastScale=1;
   stage.classList.remove('is-pinching');
   stack.classList.remove('is-pinching');
   stack.style.transform='';
   stack.style.transformOrigin='';
   if(viewing&&Math.abs(newZoom-oldZoom)>0.006){
    viewing.zoom=newZoom;
    const prevBeh=stage.style.scrollBehavior;
    stage.style.scrollBehavior='auto';
    applyLayout();
    stage.scrollTop=Math.max(0,(prevTop+pinchViewY)*ratio-pinchViewY);
    stage.scrollLeft=Math.max(0,(prevLeft+pinchViewX)*ratio-pinchViewX);
    stage.style.scrollBehavior=prevBeh;
    scheduleSharpen();
   }else{
    zPct.textContent=Math.round(oldZoom*100)+'%';
   }
  };
  const onTouchStart=e=>{
   if(e.touches.length===2&&viewing?.kind==='read'){
    if(tapTimer){clearTimeout(tapTimer);tapTimer=0;}
    const dx=e.touches[0].clientX-e.touches[1].clientX;
    const dy=e.touches[0].clientY-e.touches[1].clientY;
    const d=Math.hypot(dx,dy);
    if(d>18){
     pinchDist=d;pinchLastScale=1;
     pinchBaseZoom=viewing.zoom||1;
     pinchTargetZoom=pinchBaseZoom;
     pinchSmoothZoom=pinchBaseZoom;
     const midClientX=(e.touches[0].clientX+e.touches[1].clientX)/2;
     const midClientY=(e.touches[0].clientY+e.touches[1].clientY)/2;
     const stRect=stage.getBoundingClientRect();
     const skRect=stack.getBoundingClientRect();
     pinchViewX=midClientX-stRect.left;
     pinchViewY=midClientY-stRect.top;
     pinchOriginX=midClientX-skRect.left;
     pinchOriginY=midClientY-skRect.top;
     stack.style.transformOrigin=Math.round(pinchOriginX)+'px '+Math.round(pinchOriginY)+'px';
     stage.classList.add('is-pinching');
     stack.classList.add('is-pinching');
    }
   }
  };
  const onTouchMove=e=>{
   if(e.touches.length===2&&pinchDist>18&&viewing?.kind==='read'){
    e.preventDefault();
    const dx=e.touches[0].clientX-e.touches[1].clientX;
    const dy=e.touches[0].clientY-e.touches[1].clientY;
    const curDist=Math.hypot(dx,dy);
    // Ignore tiny <1.5px finger tremor so the page stays rock-steady
    if(Math.abs(curDist-pinchDist)<1.5&&pinchLastScale===1)return;
    const raw=pinchBaseZoom*(curDist/pinchDist);
    pinchTargetZoom=Math.max(0.5,Math.min(3.5,raw));
    if(!pinchRaf)pinchRaf=requestAnimationFrame(applyPinchFrame);
   }
  };
  const onTouchEnd=e=>{
   if(e.touches.length<2&&pinchDist)finishPinch();
   if(e.touches.length===0&&e.changedTouches.length===1&&viewing?.kind==='read'&&!didScroll){
    if(e.target.closest('.drv-link'))return;
    const now=Date.now();
    if(now-lastTap<280&&e.target.closest('.drv-page')){
     if(tapTimer){clearTimeout(tapTimer);tapTimer=0;}
     setZoom(viewing.zoom>1.2?1:1.75);
     lastTap=0;
    }else{
     lastTap=now;
     if(!sBar.hidden||!menu.hidden||!thumbs.hidden)return;
     if(tapTimer)clearTimeout(tapTimer);
     tapTimer=setTimeout(()=>{
      tapTimer=0;
      if(sBar.hidden&&menu.hidden)shell.classList.toggle('drv-chrome-hidden');
     },290);
    }
   }
  };
  stage.addEventListener('touchstart',onTouchStart,{passive:true});
  stage.addEventListener('touchmove',onTouchMove,{passive:false});
  stage.addEventListener('touchend',onTouchEnd,{passive:true});
  stage.addEventListener('touchcancel',onTouchEnd,{passive:true});
  window.__kpDrvClean=()=>{
   if(pinchRaf){cancelAnimationFrame(pinchRaf);pinchRaf=0;}
   if(tapTimer){clearTimeout(tapTimer);tapTimer=0;}
   if(resumeSaveTimer){clearTimeout(resumeSaveTimer);resumeSaveTimer=0;}
   if(sharpTimer){clearTimeout(sharpTimer);sharpTimer=0;}
   pinchDist=0;pinchLastScale=1;stage.classList.remove('is-pinching');stack.classList.remove('is-pinching');stack.style.transform='';
   io.disconnect();liveIo.disconnect();thIo.disconnect();
   stage.removeEventListener('touchstart',onTapStart);
   stage.removeEventListener('touchmove',onTapMove);
   stage.removeEventListener('touchstart',onTouchStart);
   stage.removeEventListener('touchmove',onTouchMove);
   stage.removeEventListener('touchend',onTouchEnd);
   stage.removeEventListener('touchcancel',onTouchEnd);
  };

  dlg.showModal();
  applyLayout();
  let startIdx=0;
  if(total>1){
   try{
    const saved=parseInt(localStorage.getItem(resumeKey)||'',10);
    if(Number.isInteger(saved)&&saved>0&&saved<total)startIdx=saved;
   }catch{}
  }
  updatePageChrome(startIdx);
  pageEls.slice(startIdx,startIdx+2).forEach(paintPage);
  if(startIdx===0)pageEls.slice(0,2).forEach(paintPage);
  pageEls.forEach(pg=>{io.observe(pg);liveIo.observe(pg);});
  if(startIdx>0){
   requestAnimationFrame(()=>{
    const prevBeh=stage.style.scrollBehavior;
    stage.style.scrollBehavior='auto';
    pageEls[startIdx]?.scrollIntoView({block:'start'});
    stage.style.scrollBehavior=prevBeh;
    say('Resumed at page '+(startIdx+1)+' of '+total);
   });
  }
 }
 if($('ps-read-btn'))$('ps-read-btn').onclick=e=>{e.stopPropagation();openContinuousReader();};
 // Support OS "Open with KP ToolVerse" for .pdf files via PWA File Handling API
 if('launchQueue' in window && typeof window.launchQueue?.setConsumer === 'function'){
  window.launchQueue.setConsumer(async params=>{
   if(!params?.files?.length)return;
   const list=[];
   for(const h of params.files){
    try{const f=await h.getFile();if(f)list.push(f);}catch{}
   }
   if(list.length){
    await addFiles(list);
    if(pages.length)openContinuousReader();
   }
  });
 }
 $('view').onclick=()=>{
  if(result.doc&&mode!=='compress')return openContinuousReader({doc:result.doc,name:result.file?.name||'Output.pdf',file:result.file,url:result.url,count:result.count});
  if(result.doc)view('output');
  else{
   const img=el('img');img.src=result.url;img.style.maxWidth='100%';img.alt='Result';
   $('canvases').replaceChildren(img);$('crop').hidden=true;$('viewer').showModal();
   $('view-title').textContent='Image preview';$('page-num').parentElement.hidden=true;
  }
 };
 $('viewer').addEventListener('close',()=>$('page-num').parentElement.hidden=false);
 $('share').onclick=async()=>{
  try{await navigator.share({files:[result.file]});}
  catch(e){if(e.name!=='AbortError')say('Download and attach the file manually (ফাইল ডাউনলোড করে পাঠান)');}
 };
 $('print').onclick=()=>{
  const list=result?.doc
   ?Array.from({length:result.count||result.doc.numPages},(_,index)=>({src:{doc:result.doc},index,turn:0}))
   :pages;
  printPdfPages(list,result?.file?.name||'Document.pdf',$('print'));
 };
 window.addEventListener('pagehide',e=>{if(!e.persisted)forget();});
 openMode();render();
 // Auto-apply ?kb=<limit> when launched from Form Studio
 try{
  const kb=Number(new URLSearchParams(location.search).get('kb'));
  if(kb>=1&&kb<=500000){$('target').value=kb;markSize();}
 }catch{}

 // Smart PDF Extractor (100% local, zero API, instant)
 let lastExtText='';
 if($('ps-ext-btn'))$('ps-ext-btn').onclick=()=>$('ps-ext-in')?.click();
 if($('ps-ext-in'))$('ps-ext-in').onchange=async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  const out=$('ps-ext-out'),pbtn=$('ps-ext-prompt');
  try{
   if(!window.pdfjsLib){
    await new Promise((res,rej)=>{
     const s=document.createElement('script');s.src='./pdf-assets/pdf.js';s.onload=res;s.onerror=rej;document.head.append(s);
    });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='./pdf-assets/pdf.worker.js';
   }
   const doc=await window.pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
   let full='';
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i);
    const tc=await page.getTextContent();
    full+=tc.items.map(it=>it.str||'').join(' ')+'\n';
   }
   full=full.trim();lastExtText=full;
   const words=(full.match(/\S+/g)||[]).length;
   const emails=[...new Set(full.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)||[])];
   const phones=[...new Set(full.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g)||[])];
   const dates=[...new Set(full.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g)||[])];
   const amts=[...new Set(full.match(/(?:₹|Rs\.?|INR)\s*[\d,]+(?:\.\d{1,2})?/gi)||[])];
   out.textContent=[
    `File: ${f.name} (${doc.numPages} page${doc.numPages>1?'s':''}, ${words} words)`,
    emails.length?`Emails: ${emails.slice(0,8).join(', ')}`:'Emails: none found',
    phones.length?`Phones: ${phones.slice(0,8).join(', ')}`:'Phones: none found',
    dates.length?`Dates: ${dates.slice(0,8).join(', ')}`:'Dates: none found',
    amts.length?`Amounts: ${amts.slice(0,8).join(', ')}`:'Amounts: none found'
   ].join('\n');
   out.hidden=false;pbtn.hidden=!full;
   say('✓ PDF scanned locally!');
  }catch{
   out.textContent='Could not read text (scanned image PDF?).';out.hidden=false;pbtn.hidden=true;
  }
 };
 if($('ps-ext-prompt'))$('ps-ext-prompt').onclick=async()=>{
  if(!lastExtText)return;
  const prompt=`Summarize this document clearly in 5 bullet points, highlight key dates, amounts, names, and any action items:\n\n${lastExtText.slice(0,12000)}`;
  try{await navigator.clipboard.writeText(prompt);say('✓ Summary prompt copied! Paste in Gemini or ChatGPT free.');}catch{}
 };
})();
