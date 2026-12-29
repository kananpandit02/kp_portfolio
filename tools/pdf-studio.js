(()=>{
 'use strict';
 const E=window.PDFStudioEngine,$=id=>document.getElementById(id);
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
  for(const id of ['desk','drop','modes','more-tools','result'])$(id).inert=true;
  go('busy');
  try{await fn(controller.signal);}
  catch(e){
   if(controller.signal.aborted||e.name==='AbortError')say('Cancelled (বাতিল করা হয়েছে)');
   else say(e.message||'Processing failed. Try another file. (অন্য ফাইল চেষ্টা করুন।)');
  }finally{
   for(const id of ['desk','drop','modes','more-tools','result'])$(id).inert=false;
   $('busy').hidden=true;job=null;
   if(currentMode()!==mode)openMode();
   if(result&&!$('result').hidden)go('result');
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
  if(!result||$('result').hidden)return;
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
 function icon(key){
  const [name,bn,,,,path]=modes[key]||['More','আরও',,,, 'M4 12h1m6 0h1m6 0h1'];
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'+name+'<span>'+bn+'</span>';
 }
 function navigate(key){
  if(job)return;
  if(key===mode&&location.hash==='#'+key){$('more-tools').hidden=true;more.setAttribute('aria-expanded','false');return;}
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  openMode();
 }
 const currentMode=()=>location.hash==='#unlock'?'security':keys.includes(location.hash.slice(1))?location.hash.slice(1):'merge';
 function openMode(){
  if(job)return;
  mode=currentMode();forget();say('');
  $('more-tools').hidden=true;$('more').setAttribute('aria-expanded','false');
  $('more').innerHTML=icon(keys.indexOf(mode)>2?mode:'more').replace('<span>', ' ▾<span>');
  $('more').setAttribute('aria-pressed',keys.indexOf(mode)>2);
  all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===mode));
  all('[data-section]').forEach(d=>d.hidden=!d.dataset.section.split(' ').includes(mode));
  $('work-title').textContent=modes[mode][2];$('hint').textContent=modes[mode][3];
  $('secure').value=location.hash==='#unlock'?'unlock':'protect';
  $('picker').open=mode==='split';
  $('organizer').open=mode==='organize';
  $('layout').open=mode==='print';$('per').parentElement.hidden=mode==='print';
  if(mode==='print'&&val('paper')==='Original')$('paper').value='A4';
  $('camera').hidden=mode==='security';
  $('pm-files').accept=mode==='security'?'.pdf':'.pdf,.jpg,.jpeg,.png,.webp';
  $('password').value=$('confirm-password').value='';
  $('show-password').checked=false;showPassword();
  securityMode();update();
 }
 keys.forEach((key,i)=>{
  function make(){const b=button('',()=>navigate(key));b.innerHTML=icon(key);b.dataset.tool=key;return b;}
  $('modes').append(make());if(i>2)$('more-tools').append(make());
 });
 const more=button('',()=>{$('more-tools').hidden=!$('more-tools').hidden;more.setAttribute('aria-expanded',!$('more-tools').hidden);});
 more.id='more';more.setAttribute('aria-controls','more-tools');more.setAttribute('aria-label','More tools (আরও টুল)');$('modes').append(more);
 window.addEventListener('hashchange',openMode);
 function securityMode(){
  const unlock=mode==='security'&&val('secure')==='unlock';
  $('passwords').hidden=unlock;$('unlock-help').hidden=!unlock;
  $('build').textContent=unlock?'Save unlocked PDF (সেভ করুন)':modes[mode][4];
 }
 function showPassword(){for(const id of ['password','confirm-password'])$(id).type=check('show-password')?'text':'password';}
 $('show-password').onchange=showPassword;
 $('secure').onchange=()=>{history.replaceState(null,'',val('secure')==='unlock'?'#unlock':'#security');securityMode();};
 for(const size of [50,100,200,300,500,1000,2000]){
  const b=button(fmt(size*1000).replace(/\.0+(?= )/,''),()=>{$('target').value=size;markSize();forget();});
  b.dataset.size=size;$('sizes').append(b);
 }
 function markSize(){all('[data-size]').forEach(b=>b.setAttribute('aria-pressed',num('target')===+b.dataset.size));}
 $('target').oninput=markSize;markSize();
 $('options').addEventListener('input',forget);
 function reclaim(){
  const live=new Set([...past,pages,...future].flatMap(ps=>ps.map(p=>p.src)));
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
  const at=insertAt;insertAt=null;
  if(job||!files.length)return;
  const total=files.reduce((n,f)=>n+f.size,0);
  if(total>50000000&&!await ask('Large files may exceed device memory. Continue? (বড় ফাইল, এগোবেন?)'))return;
  await run('Opening files (ফাইল খুলছে)',async signal=>{
   const added=[],failures=[];
   for(const [i,file] of files.entries()){
    if(signal.aborted){reclaim();abort();}
    progress('Opening '+(i+1)+' / '+files.length+' · '+file.name,i/files.length);
    try{
     const src=await E.source(file,ask,signal);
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
  const autoRead=openReaderAfterAdd;openReaderAfterAdd=false;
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
 const acceptDrop=files=>{insertAt=null;if(files.length)addFiles(files);};
 let dragDepth=0;
 $('drop').onclick=e=>{if(!e.target.closest('button,input'))choose(null);};
 $('drop').ondragover=e=>{if(!hasFiles(e))return;e.preventDefault();$('drop').classList.add('drag');};
 $('drop').ondragleave=e=>{if(!$('drop').contains(e.relatedTarget))$('drop').classList.remove('drag');};
 $('drop').ondrop=e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth=0;$('drop').classList.remove('drag');acceptDrop([...e.dataTransfer.files]);};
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
  pages=pages.map((p,i)=>({...p,selected:match(i,p)}));forget();say('');update();
 }
 function parseRange(){
  const list=new Set();
  for(const part of val('range').split(',')){
   const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
   if(!m)return null;
   const a=Number(m[1]),b=Number(m[2]||a);
   if(a<1||a>b||b>pages.length)return null;
   for(let j=a;j<=b;j++)list.add(j-1);
  }
  return list;
 }
 function pickRange(){
  const list=parseRange();
  if(!list){select(()=>false);say('Use pages 1–'+pages.length+', e.g. 1, 3-5. (সঠিক পৃষ্ঠা দিন)');return;}
  select(i=>list.has(i));
 }
 $('pick').onclick=pickRange;
 $('range').oninput=()=>{forget();select(()=>false);};
 $('range').onkeydown=e=>{if(e.key==='Enter')pickRange();};
 all('[data-pick]').forEach(b=>b.onclick=()=>{
  $('range').value='';select(i=>({all:true,first:i===0,last:i===pages.length-1,odd:i%2===0,even:i%2===1,none:false})[b.dataset.pick]);
 });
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
    const cv=await E.paint(pages[+target.dataset.i],215);
    if(target.isConnected&&target.dataset.near==='yes')target.replaceChildren(cv);
   }).catch(()=>{target.textContent='Preview unavailable';}).finally(()=>delete target.dataset.queued);
  }
 },{rootMargin:'160px'});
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
  $('build').disabled=!count;
  all('.sheet').forEach((card,i)=>{
   card.classList.toggle('chosen',pages[i].selected);card.querySelector('input').checked=pages[i].selected;
  });
 }
 function render(){
  forget();say('');version++;observer.disconnect();$('range').value='';
  $('files').replaceChildren();$('pages').replaceChildren();
  for(const src of unique(pages)){
   const name=src.file?.name||'Blank page';
   const b=button(name+' · '+fmt(src.file?.size||0),()=>{$('range').value='';select((_,p)=>p.src===src);},'Select pages from '+name);
   $('files').append(b);
  }
  const frag=document.createDocumentFragment();
  pages.forEach((p,i)=>{
   const card=el('div',null,'sheet'),line=el('div',null,'ps-row');
   const pick=el('input');pick.type='checkbox';pick.setAttribute('aria-label','Select page '+(i+1));
   pick.onchange=()=>{$('range').value='';select((j,v)=>j===i?pick.checked:v.selected);};
   const label=el('label',null,'ps-inline');label.append(pick,'Page '+(i+1));
   const thumb=button('…',()=>view('source',i),'Preview page '+(i+1));thumb.className='thumb';thumb.dataset.i=i;
   const name=el('small',(p.src.file?.name||'Blank')+' · '+(p.index+1));name.title=name.textContent;
   const left=button('←',()=>move(i,i-1),'Move page left'),right=button('→',()=>move(i,i+1),'Move page right');
   left.disabled=!i;right.disabled=i===pages.length-1;
   line.append(left,right,button('＋',()=>choose(i+1),'Insert files after this page'),button('×',()=>change(pages.filter((_,j)=>i!==j)),'Remove page'));
   card.append(label,thumb,name,line);card.draggable=true;
   card.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i));};
   card.ondragend=()=>{drag=null;};
   card.ondragover=e=>{e.preventDefault();card.classList.add('over');};
   card.ondragleave=()=>card.classList.remove('over');
   card.ondrop=e=>{e.preventDefault();move(drag,i);drag=null;};
   frag.append(card);observer.observe(thumb);
  });
  $('pages').append(frag);update();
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
  const nightBtn=button('☾',null,'Night reading mode');
  nightBtn.className='drv-btn';nightBtn.setAttribute('aria-pressed','false');
  const printBtn=button('⎙',()=>{
   const u=custom?.url;
   if(u){
    const w=window.open(u,'_blank');
    if(w){w.opener=null;w.addEventListener('load',()=>{try{w.print();}catch{}},{once:true});}
    return;
   }
   const f=custom?.file||pages[0]?.src?.file;
   if(f){
    const bu=URL.createObjectURL(f);
    const w=window.open(bu,'_blank');
    if(w){w.opener=null;w.addEventListener('load',()=>{try{w.print();}catch{}},{once:true});}
    setTimeout(()=>URL.revokeObjectURL(bu),60000);
   }else{say('Print unavailable for this source.');}
  },'Print PDF');
  printBtn.className='drv-btn';
  const thBtn=button('⊞',null,'Toggle page thumbnails');
  thBtn.className='drv-btn';thBtn.setAttribute('aria-pressed','false');
  const rotBtn=button('↻',null,'Rotate view 90°');
  rotBtn.className='drv-btn';
  const fitBtn=button('⤢',null,'Fit to width / 100%');
  fitBtn.className='drv-btn';
  const dlBtn=button('↓',()=>{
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
  },'Download PDF');
  dlBtn.className='drv-btn';
  const closeBtn=button('✕',()=>dlg.close(),'Close PDF Reader');
  closeBtn.className='drv-btn drv-close';
  actions.append(findBtn,nightBtn,printBtn,thBtn,rotBtn,fitBtn,dlBtn,closeBtn);
  top.append(backBtn,titleWrap,actions);

  // Sleek Find-in-Page bar overlay (uses PDF.js getTextContent — 100% offline!)
  const sBar=el('div',null,'drv-search-bar');
  sBar.hidden=true;
  sBar.style.cssText='position:absolute;top:0;left:0;right:0;min-height:56px;z-index:10;display:flex;align-items:center;gap:6px;padding:6px 10px;background:#20242a;border-bottom:1px solid rgba(255,255,255,.12);box-shadow:0 4px 16px rgba(0,0,0,.45)';
  const sBack=button('←',null,'Close search');sBack.className='drv-btn';
  const sIn=el('input');sIn.type='search';sIn.placeholder='Find in PDF…';
  sIn.style.cssText='flex:1 1 auto;min-width:0;height:38px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:#0f172a;color:#fff;font-size:15px;outline:none';
  const sCnt=el('span','','drv-search-cnt');
  sCnt.style.cssText='font-size:12px;font-weight:800;color:#9aa0a6;white-space:nowrap;padding:0 4px';
  const sPrev=button('↑',null,'Previous match');sPrev.className='drv-btn';
  const sNext=button('↓',null,'Next match');sNext.className='drv-btn';
  sBar.append(sBack,sIn,sCnt,sPrev,sNext);

  let nightOn=false,textCache=null,textLoading=false,matches=[],mIdx=-1;
  const loadTexts=async()=>{
   if(textCache||textLoading)return;
   textLoading=true;sCnt.textContent='…';
   const out=[];
   for(let i=0;i<list.length;i++){
    const pg=list[i];
    if(!pg?.src?.doc){out.push('');continue;}
    try{
     const p=await pg.src.doc.getPage(pg.index+1);
     const tc=await p.getTextContent();
     out.push(tc.items.map(it=>it.str||'').join(' ').toLowerCase());
    }catch{out.push('');}
   }
   textLoading=false;textCache=out;
   if(sIn.value.trim())runFind(sIn.value.trim());else sCnt.textContent='';
  };
  const runFind=q=>{
   const needle=q.toLowerCase();
   if(!needle){matches=[];mIdx=-1;sCnt.textContent='';return;}
   if(!textCache){loadTexts();return;}
   matches=[];
   textCache.forEach((t,i)=>{if(t.includes(needle))matches.push(i);});
   if(!matches.length){mIdx=-1;sCnt.textContent='0 / 0';return;}
   mIdx=0;sCnt.textContent='1 / '+matches.length;jumpTo(matches[0]);
  };
  const stepFind=d=>{
   if(!matches.length)return;
   mIdx=(mIdx+d+matches.length)%matches.length;
   sCnt.textContent=(mIdx+1)+' / '+matches.length;
   jumpTo(matches[mIdx]);
  };
  findBtn.onclick=()=>{sBar.hidden=false;sIn.focus();loadTexts();};
  sBack.onclick=()=>{sBar.hidden=true;sIn.value='';sCnt.textContent='';matches=[];mIdx=-1;};
  sIn.oninput=()=>runFind(sIn.value.trim());
  sIn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();stepFind(e.shiftKey?-1:1);}};
  sPrev.onclick=()=>stepFind(-1);
  sNext.onclick=()=>stepFind(1);
  nightBtn.onclick=()=>{
   nightOn=!nightOn;
   nightBtn.textContent=nightOn?'☀':'☾';
   nightBtn.setAttribute('aria-pressed',String(nightOn));
   stack.querySelectorAll('.drv-page canvas').forEach(cv=>{
    cv.style.filter=nightOn?'invert(1) hue-rotate(180deg)':'none';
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

  function updatePageChrome(idx){
   const clamped=Math.max(0,Math.min(total-1,idx));
   if(viewing)viewing.index=clamped;
   pillTop.textContent=(clamped+1)+' / '+total;
   if(document.activeElement!==pageInput)pageInput.value=String(clamped+1);
   upBtn.disabled=clamped<=0;
   dnBtn.disabled=clamped>=total-1;
   thItems.forEach((it,i)=>it.classList.toggle('active',i===clamped));
  }

  function applyLayout(){
   if(!viewing)return;
   const w=Math.round(baseWidth()*viewing.zoom);
   zPct.textContent=Math.round(viewing.zoom*100)+'%';
   pageEls.forEach(pg=>{
    pg.style.width=w+'px';
    const cv=pg.querySelector('canvas');
    if(cv)cv.style.transform=viewing.rot?'rotate('+viewing.rot+'deg)':'none';
   });
  }

  function setZoom(z){
   if(!viewing)return;
   viewing.zoom=Math.max(0.5,Math.min(3.5,Math.round(z*100)/100));
   applyLayout();
  }

  function jumpTo(idx){
   const clamped=Math.max(0,Math.min(total-1,idx));
   updatePageChrome(clamped);
   const target=pageEls[clamped];
   if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
  }

  function paintPage(pg){
   if(!pg||pg.dataset.loaded)return;
   const idx=Number(pg.dataset.pidx);
   pg.dataset.loaded='1';
   const ph=pg.querySelector('.drv-page-ph');
   const maxPx=Math.min(2400,Math.round(Math.max(1200,baseWidth()*2)));
   E.paint(list[idx],maxPx).then(cv=>{
    if(seq!==viewRevision)return;
    cv.style.transform=viewing?.rot?'rotate('+viewing.rot+'deg)':'none';
    cv.style.filter=nightOn?'invert(1) hue-rotate(180deg)':'none';
    if(ph)ph.replaceWith(cv);else pg.append(cv);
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
   thumbs.hidden=!thumbs.hidden;
   thBtn.setAttribute('aria-pressed',String(!thumbs.hidden));
   if(!thumbs.hidden){
    thItems.slice(0,8).forEach(paintThumb);
    thItems.forEach(it=>thIo.observe(it));
    thItems[viewing.index]?.scrollIntoView({block:'nearest'});
   }
  };
  rotBtn.onclick=()=>{
   if(!viewing)return;
   viewing.rot=(viewing.rot+90)%360;
   applyLayout();
  };
  fitBtn.onclick=()=>{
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

  // Two-finger pinch-to-zoom + crisp double-tap zoom on mobile
  let pinchDist=0,pinchBaseZoom=1,lastTap=0;
  const onTouchStart=e=>{
   if(e.touches.length===2){
    const dx=e.touches[0].clientX-e.touches[1].clientX;
    const dy=e.touches[0].clientY-e.touches[1].clientY;
    pinchDist=Math.hypot(dx,dy);
    pinchBaseZoom=viewing?.zoom||1;
   }
  };
  const onTouchMove=e=>{
   if(e.touches.length===2&&pinchDist>10&&viewing?.kind==='read'){
    e.preventDefault();
    const dx=e.touches[0].clientX-e.touches[1].clientX;
    const dy=e.touches[0].clientY-e.touches[1].clientY;
    const ratio=Math.hypot(dx,dy)/pinchDist;
    setZoom(pinchBaseZoom*ratio);
   }
  };
  const onTouchEnd=e=>{
   if(e.touches.length<2)pinchDist=0;
   if(e.touches.length===0&&e.changedTouches.length===1&&viewing?.kind==='read'){
    const now=Date.now();
    if(now-lastTap<280&&e.target.closest('.drv-page')){
     setZoom(viewing.zoom>1.2?1:1.75);
     lastTap=0;
    }else{lastTap=now;}
   }
  };
  stage.addEventListener('touchstart',onTouchStart,{passive:true});
  stage.addEventListener('touchmove',onTouchMove,{passive:false});
  stage.addEventListener('touchend',onTouchEnd,{passive:true});
  stage.addEventListener('touchcancel',onTouchEnd,{passive:true});
  window.__kpDrvClean=()=>{
   io.disconnect();liveIo.disconnect();thIo.disconnect();
   stage.removeEventListener('touchstart',onTouchStart);
   stage.removeEventListener('touchmove',onTouchMove);
   stage.removeEventListener('touchend',onTouchEnd);
   stage.removeEventListener('touchcancel',onTouchEnd);
  };

  dlg.showModal();
  applyLayout();
  updatePageChrome(0);
  pageEls.slice(0,2).forEach(paintPage);
  pageEls.forEach(pg=>{io.observe(pg);liveIo.observe(pg);});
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
  const tab=window.open(result.url,'_blank');
  if(!tab)return say('Allow a new tab, then use Print (নতুন ট্যাব খুলতে দিন)');
  tab.opener=null;tab.addEventListener('load',()=>{try{tab.print();}catch{}},{once:true});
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