/* Image Studio — 100% browser-based multi-mode image workspace (KP Verse / ToolVerse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('img-studio');
 const all=q=>Array.from(root.querySelectorAll(q));

 const MODES={
  resize:['Resize & KB','সাইজ ও KB','Resize, Compress & Background (সাইজ ও ব্যাকগ্রাউন্ড)','Shrink JPG, PNG, or WebP to exact KB, cm/mm, change BG or use exam presets.','Build & Check Size (তৈরি করুন)','M3 3l7 7M4 10h6V4M21 21l-7-7m6 0h-6v6M3 21l7-7m-6 0h6v6M21 3l-7 7m6 0h-6V4'],
  crop:['Crop & Edit','ক্রপ ও রঙ','Crop, Rotate & Filters (কাটুন ও রঙ ঠিক করুন)','Drag to crop, rotate, flip or apply clean color presets.','Apply & Export (সেভ করুন)','M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2'],
  passport:['Passport','পাসপোর্ট প্রিন্ট','Print Passport Photo Sheet — 4×6 / A4 (পাসপোর্ট ছবি প্রিন্ট)','Tile passport photos at 300 DPI with cut guides for printing.','Create Print Sheet (প্রিন্ট শিট তৈরি করুন)','M3 3h7v8H3zM14 3h7v8h-7zM3 13h7v8H3zM14 13h7v8h-7z'],
  join:['Photo+Sign','ছবি+সই','Photo + Signature Joiner (একসাথে জুড়ুন)','Combine passport photo and signature into 1 exact-KB JPG.','Join & Export (জুড়ে দিন)','M4 4h16v10H4zM4 16h16v4H4z'],
  sign:['Signature','স্বাক্ষর','Signature Background Cleaner (সই পরিষ্কার)','Remove paper background cleanly with black or blue ink.','Export Clean Sign (সই সেভ করুন)','M4 17l4-1 10-10-3-3L5 13l-1 4zM14 6l3 3M4 21h16'],
  blur:['Blur','ব্লার','Aadhaar & Privacy Blur (তথ্য লুকান)','Drag over sensitive details to blur, pixelate or blackout.','Save Safe Copy (সেভ করুন)','M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  idcard:['ID Card','আইডি কার্ড','ID / PVC Card Print Sheet (সামনে ও পেছনে)','Print Front & Back of Aadhaar, PAN, or Voter card at exact size.','Create ID Sheet (শিট তৈরি করুন)','M2 5h20v14H2zM6 10h4M6 14h6M15 9h3v5h-3z'],
  draw:['Draw & Text','আঁকুন ও লিখুন','Draw & Text (ছবিতে আঁকুন ও লিখুন)','Draw with your finger, highlight a detail or tap to place a name.','Create marked PNG (তৈরি করুন)','M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3'],
  batch:['Batch ZIP','একাধিক ছবি','Batch Resize & Convert (একসাথে ZIP)','Convert or resize many photos at once and download as ZIP.','Convert & ZIP (ZIP তৈরি করুন)','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']
 };
 const KEYS=Object.keys(MODES);
 const launch=new URLSearchParams(location.search);
 const exam=['photo','sign'].includes(launch.get('exam'))&&['w','h','kb'].every(k=>{
  const n=Number(launch.get(k));
  return Number.isInteger(n)&&n>=(k==='kb'?1:16)&&n<=(k==='kb'?50000:6000);
 });

 const PRESETS=[
  {label:'Custom',w:0,h:0,kb:50,bgTip:''},
  {label:'SSC / Govt (45 KB)',w:413,h:531,kb:45,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG (#fff) for SSC / Govt acceptance.'},
  {label:'Signature (18 KB)',w:472,h:236,kb:18,bg:'#ffffff',bgTip:'✓ Recommended: Pure White paper BG for signatures.'},
  {label:'UPSC (90 KB)',w:350,h:350,kb:90,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG for UPSC forms.'},
  {label:'PAN Photo (20 KB)',w:213,h:213,kb:20,bg:'#ffffff',bgTip:'✓ Recommended: White BG (no shadows) for PAN Card.'},
  {label:'PAN Sign (10 KB)',w:400,h:200,kb:10,bg:'#ffffff',bgTip:'✓ Recommended: Pure White BG for PAN signature.'},
  {label:'Passport (180 KB)',w:600,h:600,kb:180,bg:'#ffffff',bgTip:'✓ Recommended: Plain White / Off-White BG for Passport.'},
  {label:'College (50 KB)',w:300,h:360,kb:50,bg:'#ffffff',bgTip:'✓ Recommended: Light / White BG for college admissions.'},
  {label:'NEET / JEE (100 KB)',w:413,h:531,kb:100,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG with clear face for NEET/JEE.'},
  {label:'WBCS / PSC (50 KB)',w:413,h:531,kb:50,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG for WBPSC / WBCS forms.'},
  {label:'IBPS / Bank (40 KB)',w:200,h:230,kb:40,bg:'#ffffff',bgTip:'✓ Recommended: Light / White BG for IBPS / SBI / Bank exams.'},
  {label:'Railway RRB (50 KB)',w:350,h:450,kb:50,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG for RRB NTPC / Group D.'},
  {label:'Aadhaar Photo (100 KB)',w:413,h:531,kb:100,bg:'#ffffff',bgTip:'✓ Recommended: Clean White BG, front-facing photo.'}
 ];

 let mode='resize';
 let mainImg=null;      // shared photo for resize, crop, passport, join (photo), blur
 let signImg=null;      // separate slot strictly for Signature mode
 let idFrontImg=null;   // separate slot strictly for ID Card front
 let idBackImg=null;    // separate slot strictly for ID Card back
 let secondImg=null;    // used for Photo+Sign (signature)
 const activeMain=()=>mode==='sign'?signImg:mode==='idcard'?idFrontImg:mainImg;
 const activeSecond=()=>mode==='idcard'?idBackImg:secondImg;
 let batchItems=[];     // [{file, bitmap, url, name}]
 let result=null;       // {blob, file, url, w, h, origBytes, ext}
 let cropBox={x:.08,y:.08,w:.84,h:.84};
 let cropDrag=null;
 let blurRects=[];      // [{x,y,w,h}] in normalized [0..1]
 let blurDrag=null;
 let marks=[],draft=null;
 let activeSlot='main'; // 'main' | 'second'
 let ratioLock=true;
 let editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
 let aiSegmenterPromise=null,aiMaskCache=null,aiFailed=false,maskJob=null;
 let building=false,revision=0;
 let bgTransparent=false;
 let histPast=[],histFuture=[];

 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const mkBtn=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;};
 const fmt=n=>n>=1e6?(n/1e6).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' KB':n+' B';
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 let noticeTimer;
 const say=(t,brief=false)=>{
  clearTimeout(noticeTimer);
  const notice=$('is-notice');
  notice.classList.toggle('is-reset-note',brief);
  notice.textContent=t||'';
  if(brief)noticeTimer=setTimeout(()=>say(''),3500);
  else if(t)notice.scrollIntoView({block:'nearest'});
 };
 const val=id=>$(id).value;
 const num=id=>Number($(id).value);
 const chk=id=>$(id).checked;
 const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};

 function icon(key){
  const [name,bn,,,,path]=MODES[key]||['More','আরও',,,, 'M4 12h1m6 0h1m6 0h1'];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
 }

 function clearResult(){
  revision++;
  if(maskJob&&!building&&!needsMask(maskJob.src))progress();
  if(result){URL.revokeObjectURL(result.url);result=null;}
  $('is-result').hidden=true;
 }

 function currentMode(){
  const h=location.hash.slice(1);
  return KEYS.includes(h)?h:'resize';
 }

 function navigate(key){
  if(key===mode&&location.hash==='#'+key){$('is-more-tools').hidden=true;$('is-more').setAttribute('aria-expanded','false');return;}
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  openMode();
 }

 function buildTabs(){
  KEYS.forEach((key,i)=>{
   const make=()=>{const b=mkBtn('',()=>navigate(key));b.innerHTML=icon(key);b.dataset.mode=key;return b;};
   $('is-modes').append(make());
   if(i>2)$('is-more-tools').append(make());
  });
  const more=mkBtn('',()=>{
   const open=$('is-more-tools').hidden;
   $('is-more-tools').hidden=!open;
   more.setAttribute('aria-expanded',String(open));
  });
  more.id='is-more';more.setAttribute('aria-controls','is-more-tools');more.setAttribute('aria-label','More tools');
  $('is-modes').append(more);
 }

 function buildPresets(){
  PRESETS.forEach((p,idx)=>{
   const b=mkBtn(p.label,()=>{
    $('is-kb').value=p.kb;
    if(p.w>0){$('is-unit').value='px';$('is-w').value=p.w;$('is-h').value=p.h;}
    else if(mainImg){$('is-unit').value='px';$('is-w').value=mainImg.w;$('is-h').value=mainImg.h;}
    const tip=$('is-bg-tip');
    if(p.bg){$('is-bg').value=p.bg;markSwatch(p.bg);}
    if(p.bgTip){tip.textContent=p.bgTip;tip.hidden=false;}else{tip.hidden=true;}
    all('[data-preset]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    clearResult();updatePreview();
   },'is-chip');
   b.dataset.preset=String(idx);
   if(idx===0)b.setAttribute('aria-pressed','true');
   $('is-presets').append(b);
  });
 }

 function openMode(){
  draft=null;
  mode=currentMode();
  if(mode==='draw')updateMarkTools();
  if(maskJob&&!building&&!needsMask(maskJob.src))progress();
  const nextGroup=['batch','idcard','sign'].includes(mode)?mode:'photo';
  if(group!==nextGroup){current=null;group=nextGroup;}
  clearResult();say('');
  $('is-more-tools').hidden=true;$('is-more').setAttribute('aria-expanded','false');
  $('is-more').innerHTML=icon(KEYS.indexOf(mode)>2?mode:'more').replace('<span>',' ▾<span>');
  $('is-more').setAttribute('aria-pressed',String(KEYS.indexOf(mode)>2));
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=!s.dataset.sec.split(' ').includes(mode));
  $('is-title').textContent=MODES[mode][2];
  $('is-hint').textContent=MODES[mode][3];
  if(exam&&mode==='resize'){
   $('is-title').textContent=launch.get('exam')==='sign'?'Exam Signature':'Exam Photo';
   $('is-hint').textContent=launch.get('w')+' × '+launch.get('h')+' px · '+launch.get('kb')+' KB · JPG';
  }
  $('is-build').textContent=MODES[mode][4];

  if(mode!=='crop'){
   if($('is-apply-to-rs'))$('is-apply-to-rs').hidden=true;
   if($('is-apply-to-pp'))$('is-apply-to-pp').hidden=true;
  }
  const dual=mode==='join'||mode==='idcard';
  $('is-drop-single').hidden=dual;
  $('is-drop-dual').hidden=!dual;
  const cur=activeMain();
  const inBatch=mode==='batch'&&(batchItems.length>0||!!current);
  $('is-batch-box').hidden=!inBatch;
  $('is-stage-box').hidden=mode==='batch'||!cur;
  if(mode==='join'){
   $('is-slot1-title').textContent='① Passport Photo (ছবি)';
   $('is-slot2-title').textContent='② Signature Image (স্বাক্ষর)';
  }else if(mode==='idcard'){
   $('is-slot1-title').textContent='① Card Front (সামনের দিক)';
   $('is-slot2-title').textContent='② Card Back (পেছনের দিক)';
  }
  const hasContent=mode==='batch'?inBatch:!!cur;
  $('is-desk').dataset.mode=mode;
  $('is-desk').dataset.title=MODES[mode][0];
  $('is-desk').classList.toggle('active',hasContent);
  $('is-options').hidden=!hasContent;
  $('is-drop-single').classList.toggle('compact',hasContent);
  $('is-count').hidden=!hasContent;
  $('is-history').hidden=!hasContent;
  if(!current||!hasContent)resetHistory();
  $('is-file').multiple=mode==='batch';
  updatePreview();
 }

 async function loadImage(file){
  if(!file||(!/^image\/(jpeg|png|webp)$/.test(file.type)&&!/\.(jpe?g|png|webp)$/i.test(file.name))){
   throw new Error('Please choose JPG, PNG or WebP image (সঠিক ছবি বাছুন).');
  }
  const url=URL.createObjectURL(file);
  const img=new Image();
  try{
   img.src=url;await img.decode();
   const bitmap=makeCanvas(img.naturalWidth,img.naturalHeight);
   bitmap.getContext('2d').drawImage(img,0,0);
   return {file,bitmap,origBitmap:bitmap,name:file.name||'image.jpg',w:img.naturalWidth,h:img.naturalHeight,size:file.size};
  }finally{URL.revokeObjectURL(url);}
 }

 async function handleFiles(files){
  if(!files.length)return;
  say('');clearResult();
  try{
   if(mode==='batch'){
    const previousCount=batchItems.length;
    for(const f of files){
     try{
      const loaded=await loadImage(f);
      batchItems.push(loaded);
     }catch{}
    }
    if(batchItems.length===previousCount)return say('Choose a JPG, PNG or WebP image.');
    renderBatch();
    record();openMode();
    $('is-desk').dispatchEvent(new Event('is-files-loaded'));
    return;
   }
   const loaded=await loadImage(files[0]);
   if(mode==='sign'){
    signImg=loaded;
    $('is-filename').value=(loaded.name.replace(/\.[^.]+$/,'')||'sign')+'-clean';
   }else if(mode==='idcard'){
    if(activeSlot==='second')idBackImg=loaded;
    else{idFrontImg=loaded;$('is-filename').value=(loaded.name.replace(/\.[^.]+$/,'')||'id-card')+'-sheet';}
    renderDualThumbs();
   }else if(activeSlot==='second'){
    secondImg=loaded;
    renderDualThumbs();
   }else{
    mainImg=loaded;
    aiMaskCache=null;
    editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
    cropBox={x:.08,y:.08,w:.84,h:.84};
    blurRects=[];marks=[];draft=null;
    $('is-w').value=loaded.w;
    $('is-h').value=loaded.h;
    $('is-unit').value='px';
    if(mode==='resize'){
     const preset=PRESETS[Number(launch.get('preset'))];
     if(exam){
      $('is-w').value=launch.get('w');$('is-h').value=launch.get('h');
      $('is-kb').value=launch.get('kb');$('is-fmt').value='image/jpeg';
      $('is-fit').value='fit';
     }else if(preset?.w){
      $('is-w').value=preset.w;$('is-h').value=preset.h;
     }
    }
    $('is-filename').value=(loaded.name.replace(/\.[^.]+$/,'')||'image')+'-studio';
    if(mode==='join')renderDualThumbs();
   }
   if(activeSlot==='second')record();else current=null;
   activeSlot='main';
   openMode();
   $('is-desk').dispatchEvent(new Event('is-files-loaded'));
  }catch(e){say(e.message||'Could not load image.');}
 }

 function renderDualThumbs(){
  const s1=$('is-slot1-prev'),s2=$('is-slot2-prev');
  const m=activeMain(),sec=activeSecond();
  if(m){s1.src=m.bitmap.toDataURL('image/jpeg',.7);s1.hidden=false;}else s1.hidden=true;
  if(sec){s2.src=sec.bitmap.toDataURL('image/jpeg',.7);s2.hidden=false;}else s2.hidden=true;
 }

 function renderBatch(){
  const grid=$('is-batch-grid');
  grid.querySelectorAll('img').forEach(im=>URL.revokeObjectURL(im.src));
  grid.replaceChildren();
  if(!batchItems.length)grid.textContent='Queue empty. Undo to restore images or add files.';
  batchItems.forEach((item,i)=>{
   const card=el('div',null,'is-batch-card');
   const im=el('img');im.src=URL.createObjectURL(item.file);im.alt=item.name;
   const nm=el('strong',item.name);nm.title=item.name;
   const info=el('small',`${item.w}×${item.h} · ${fmt(item.size)}`);
   const rm=mkBtn('Remove ×',()=>{batchItems.splice(i,1);record();renderBatch();openMode();},'is-chip');
   card.append(im,nm,info,rm);grid.append(card);
  });
  $('is-count').textContent=`${batchItems.length} ${batchItems.length===1?'image':'images'}`;
 }

 /* ===== Core rendering helpers ===== */
 function unitToPx(v,unit){
  if(unit==='cm')return Math.round(v*300/2.54);
  if(unit==='mm')return Math.round(v*300/25.4);
  return Math.round(v);
 }

 function applyFilterCanvas(src,st){
  const rot=((st.rot%360)+360)%360;
  const swap=rot===90||rot===270;
  const out=makeCanvas(swap?src.height:src.width,swap?src.width:src.height);
  const ctx=out.getContext('2d');
  ctx.save();
  ctx.translate(out.width/2,out.height/2);
  ctx.rotate(rot*Math.PI/180);
  ctx.scale(st.flipH,st.flipV);
  const filters=[];
  if(st.bri)filters.push(`brightness(${100+st.bri}%)`);
  if(st.con)filters.push(`contrast(${100+st.con}%)`);
  if(st.sat)filters.push(`saturate(${100+st.sat}%)`);
  if(st.filter==='vibrant')filters.push('contrast(112%) saturate(132%)');
  if(st.filter==='gray')filters.push('grayscale(100%)');
  if(st.filter==='warm')filters.push('sepia(24%) saturate(118%)');
  if(st.filter==='cool')filters.push('hue-rotate(12deg) saturate(108%) brightness(103%)');
  ctx.filter=filters.length?filters.join(' '):'none';
  ctx.drawImage(src,-src.width/2,-src.height/2);
  ctx.restore();
  if(st.filter==='bw'){
   const id=ctx.getImageData(0,0,out.width,out.height),d=id.data;
   for(let i=0;i<d.length;i+=4){
    const g=.299*d[i]+.587*d[i+1]+.114*d[i+2]>145?255:0;
    d[i]=d[i+1]=d[i+2]=g;
   }
   ctx.putImageData(id,0,0);
  }
  return out;
 }

 function buildSignatureCanvas(src){
  const thresh=num('is-sign-thresh'),inkHex=val('is-sign-ink'),transparent=chk('is-sign-trans');
  const rInk=parseInt(inkHex.slice(1,3),16),gInk=parseInt(inkHex.slice(3,5),16),bInk=parseInt(inkHex.slice(5,7),16);
  const w=src.width,h=src.height;
  const tmp=makeCanvas(w,h),ctx=tmp.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
  ctx.drawImage(src,0,0);
  // Adaptive local paper-brightness map removes uneven phone shadows & yellow tints.
  const bgScale=Math.min(1,64/Math.max(w,h));
  const bw=Math.max(8,Math.round(w*bgScale)),bh=Math.max(8,Math.round(h*bgScale));
  const small=makeCanvas(bw,bh),sctx=small.getContext('2d');
  sctx.fillStyle='#ffffff';sctx.fillRect(0,0,bw,bh);
  sctx.filter='blur(3px)';
  sctx.drawImage(tmp,0,0,bw,bh);
  const bgMap=makeCanvas(w,h),bctx=bgMap.getContext('2d');
  bctx.drawImage(small,0,0,w,h);
  const bgData=bctx.getImageData(0,0,w,h).data;

  // Step 1: Slightly lower default cutoff so high-res paper grain never triggers ink.
  const id=ctx.getImageData(0,0,w,h),d=id.data;
  const cutoff=clamp(0.50+(thresh-90)/150*0.35,0.50,0.86);
  const inkMask=new Uint8Array(w*h);
  const inkAlpha=new Uint8Array(w*h);
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    const idx=y*w+x,i=idx*4;
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const localBg=Math.max(60,.299*bgData[i]+.587*bgData[i+1]+.114*bgData[i+2]);
    const ratio=lum/localBg;
    if(ratio<cutoff||(lum<45&&ratio<0.90)){
     inkMask[idx]=1;
     const strength=clamp((cutoff-ratio)/0.16+0.45,0.45,1);
     inkAlpha[idx]=clamp(Math.round(strength*255),140,255);
    }
   }
  }
  // Step 2: Gentle despeckle — wipes tiny dust without erasing thin pen strokes or dots.
  const totalPx=w*h;
  const minBlob=Math.max(4,Math.min(28,Math.round(totalPx/60000)));
  const visited=new Uint8Array(totalPx);
  const queue=new Int32Array(Math.min(totalPx,65536));
  const members=[];
  for(let start=0;start<totalPx;start++){
   if(!inkMask[start]||visited[start])continue;
   let qh=0,qt=0;
   members.length=0;
   visited[start]=1;
   queue[qt++]=start;
   members.push(start);
   let big=false;
   while(qh<qt){
    const cur=queue[qh++];
    const cx=cur%w,cy=(cur-cx)/w;
    for(let dy=-1;dy<=1;dy++){
     const ny=cy+dy;if(ny<0||ny>=h)continue;
     for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;
      const nx=cx+dx;if(nx<0||nx>=w)continue;
      const nb=ny*w+nx;
      if(inkMask[nb]&&!visited[nb]){
       visited[nb]=1;
       if(qt<queue.length)queue[qt++]=nb;
       if(!big){
        members.push(nb);
        if(members.length>=minBlob)big=true;
       }
      }
     }
    }
   }
   if(!big){
    for(let k=0;k<members.length;k++)inkMask[members[k]]=0;
   }
  }
  let anyInk=false;
  for(let k=0;k<totalPx;k++){if(inkMask[k]){anyInk=true;break;}}
  if(!anyInk){
   const fb=Math.max(120,thresh);
   for(let k=0;k<totalPx;k++){
    const i=k*4,lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    if(lum<fb){inkMask[k]=1;inkAlpha[k]=clamp(Math.round((fb-lum)/fb*255+120),150,255);}
   }
  }
  let minX=w,minY=h,maxX=0,maxY=0;
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    const idx=y*w+x,i=idx*4;
    if(inkMask[idx]){
     const alpha=inkAlpha[idx];
     if(transparent){d[i]=rInk;d[i+1]=gInk;d[i+2]=bInk;d[i+3]=alpha;}
     else{
      const f=alpha/255;
      d[i]=Math.round(rInk*f+255*(1-f));
      d[i+1]=Math.round(gInk*f+255*(1-f));
      d[i+2]=Math.round(bInk*f+255*(1-f));
      d[i+3]=255;
     }
     if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y;
    }else{
     d[i]=255;d[i+1]=255;d[i+2]=255;d[i+3]=transparent?0:255;
    }
   }
  }
  ctx.putImageData(id,0,0);
  // Optional ink thickening for faint ballpoint signatures
  const thick=num('is-sign-thick')||0;
  let resultCv=tmp;
  for(let pass=0;pass<thick;pass++){
   const bold=makeCanvas(w,h),bctx2=bold.getContext('2d');
   if(!transparent){bctx2.fillStyle='#ffffff';bctx2.fillRect(0,0,w,h);bctx2.globalCompositeOperation='multiply';}
   bctx2.drawImage(resultCv,0,0);
   bctx2.drawImage(resultCv,1,0);
   bctx2.drawImage(resultCv,0,1);
   resultCv=bold;
  }
  if(chk('is-sign-trim')&&maxX>minX&&maxY>minY){
   const pad=14,cw=Math.min(w,maxX-minX+pad*2+thick),ch=Math.min(h,maxY-minY+pad*2+thick);
   const out=makeCanvas(cw,ch);
   out.getContext('2d').drawImage(resultCv,Math.max(0,minX-pad),Math.max(0,minY-pad),cw,ch,0,0,cw,ch);
   return out;
  }
  return resultCv;
 }

 function buildBlurCanvas(src){
  const out=makeCanvas(src.width,src.height),ctx=out.getContext('2d');
  ctx.drawImage(src,0,0);
  const style=val('is-blur-style'),strength=num('is-blur-str');
  for(const r of blurRects){
   const x=Math.round(r.x*out.width),y=Math.round(r.y*out.height);
   const w=Math.max(4,Math.round(r.w*out.width)),h=Math.max(4,Math.round(r.h*out.height));
   if(style==='black'){
    ctx.fillStyle='#111118';ctx.fillRect(x,y,w,h);
   }else if(style==='pixel'){
    const px=Math.max(6,Math.round(strength*.9));
    const sw=Math.max(1,Math.round(w/px)),sh=Math.max(1,Math.round(h/px));
    const tiny=makeCanvas(sw,sh),tc=tiny.getContext('2d');
    tc.drawImage(src,x,y,w,h,0,0,sw,sh);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(tiny,0,0,sw,sh,x,y,w,h);
    ctx.imageSmoothingEnabled=true;
   }else{
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.filter=`blur(${strength}px)`;
    ctx.drawImage(src,0,0);
    ctx.restore();
   }
  }
  return out;
 }

 function getPassportMetrics(){
  const paper=val('is-pp-paper'),size=val('is-pp-size'),copies=clamp(num('is-pp-count')||8,1,30);
  const sheetW=paper==='A4'?2480:1800,sheetH=paper==='A4'?3508:1200; // 300 DPI exact
  const cellW=size==='us'?600:413,cellH=size==='us'?600:531; // 2×2 in or 35×45 mm @ 300 DPI
  // Standard 4×6 fits 4×2 = 8 India passport photos (pad=36, gap=20 → 1784×1154 ≤ 1800×1200).
  // US 2×2 in on 4×6 requires borderless (pad=0, gap=0 → 3×2 = 6 exact 2×2 in photos).
  const borderless=paper==='4x6'&&size==='us';
  const pad=borderless?0:36,gap=borderless?0:20;
  const cols=Math.max(1,Math.floor((sheetW-pad*2+gap)/(cellW+gap)));
  const rows=Math.max(1,Math.floor((sheetH-pad*2+gap)/(cellH+gap)));
  const maxFit=cols*rows,total=Math.min(copies,maxFit);
  return {paper,size,copies,sheetW,sheetH,cellW,cellH,pad,gap,cols,rows,maxFit,total,borderless};
 }
 function updatePassportInfo(){
  const el=$('is-pp-info'),cntEl=$('is-pp-count');if(!el)return;
  const m=getPassportMetrics();
  const sheetTxt=m.paper==='A4'?'A4 (210×297 mm)':'6×4 in';
  if(cntEl){
   cntEl.max=String(m.maxFit);
   const raw=Number(cntEl.value);
   if(raw>m.maxFit){
    cntEl.value=String(m.maxFit);
    say(`Max ${m.maxFit} photos fit on ${sheetTxt} (সর্বোচ্চ ${m.maxFit}টি বসবে)`);
   }else if(cntEl.value!==''&&raw<1){
    cntEl.value='1';
   }
  }
  const note=m.borderless?' · Borderless print':'';
  el.textContent=`Fits: ${m.cols}×${m.rows} = max ${m.maxFit} photos on ${sheetTxt} @ 300 DPI${note}`;
 }
 let ppSecondImg=null,ppActivePerson=1;
 const defaultPpProfile=()=>({zoom:1,posX:50,posY:25,bri:0,con:0,warm:0,sat:0,sharp:0,look:'natural',label:''});
 const ppProfiles={1:defaultPpProfile(),2:defaultPpProfile()};
 function saveActivePpProfile(){
  const p=ppProfiles[ppActivePerson];
  p.zoom=Number($('is-pp-zoom')?.value)||1;
  p.posX=Number($('is-pp-pos-x')?.value??50);
  p.posY=Number($('is-pp-pos')?.value??25);
  p.bri=Number($('is-pp-bri')?.value)||0;
  p.con=Number($('is-pp-con')?.value)||0;
  p.warm=Number($('is-pp-warm')?.value)||0;
  p.sat=Number($('is-pp-sat')?.value)||0;
  p.sharp=Number($('is-pp-sharp')?.value)||0;
  p.look=root.querySelector('[data-pp-look][aria-pressed="true"]')?.dataset.ppLook||'natural';
  p.label=($('is-pp-label')?.value||'').trim();
 }
 function loadActivePpProfile(who){
  ppActivePerson=who;
  const p=ppProfiles[who];
  if($('is-pp-zoom'))$('is-pp-zoom').value=p.zoom;
  if($('is-pp-pos-x'))$('is-pp-pos-x').value=p.posX;
  if($('is-pp-pos'))$('is-pp-pos').value=p.posY;
  if($('is-pp-bri'))$('is-pp-bri').value=p.bri;
  if($('is-pp-con'))$('is-pp-con').value=p.con;
  if($('is-pp-warm'))$('is-pp-warm').value=p.warm;
  if($('is-pp-sat'))$('is-pp-sat').value=p.sat;
  if($('is-pp-sharp'))$('is-pp-sharp').value=p.sharp;
  if($('is-pp-label'))$('is-pp-label').value=p.label;
  all('[data-pp-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppLook===p.look)));
  all('[data-pp-person]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ppPerson)===who)));
 }
 function buildFilterFromProfile(p){
  const f=[];
  if(p.look==='bw')f.push('grayscale(100%)');
  if(p.bri!==0)f.push(`brightness(${100+p.bri}%)`);
  if(p.con!==0)f.push(`contrast(${100+p.con}%)`);
  if(p.warm>0&&p.look!=='bw')f.push(`sepia(${p.warm}%)`);
  else if(p.warm<0&&p.look!=='bw')f.push(`hue-rotate(${Math.round(p.warm*0.9)}deg) saturate(${100+Math.round(Math.abs(p.warm)*0.5)}%)`);
  if(p.sat!==0&&p.look!=='bw')f.push(`saturate(${100+p.sat}%)`);
  return f.join(' ');
 }
 function sharpenCanvas(src,amount){
  if(amount<=0)return src;
  const maxD=1200,scale=Math.min(1,maxD/Math.max(src.width,src.height));
  const w=Math.max(1,Math.round(src.width*scale)),h=Math.max(1,Math.round(src.height*scale));
  const out=makeCanvas(w,h),ctx=out.getContext('2d');
  ctx.drawImage(src,0,0,w,h);
  const imgData=ctx.getImageData(0,0,w,h),d=imgData.data,copy=new Uint8ClampedArray(d);
  const k=amount/100*0.8;
  for(let y=1;y<h-1;y++){
   for(let x=1;x<w-1;x++){
    const i=(y*w+x)*4;
    for(let c=0;c<3;c++){
     const avg=(copy[i-4+c]+copy[i+4+c]+copy[i-w*4+c]+copy[i+w*4+c])*0.25;
     d[i+c]=clamp(Math.round(copy[i+c]+(copy[i+c]-avg)*k),0,255);
    }
   }
  }
  ctx.putImageData(imgData,0,0);
  return out;
 }
 function drawCutMarks(ctx,x,y,w,h,len=12){
  ctx.save();ctx.strokeStyle='#64748b';ctx.lineWidth=1.5;
  ctx.beginPath();
  // TL
  ctx.moveTo(x-len,y);ctx.lineTo(x-2,y);ctx.moveTo(x,y-len);ctx.lineTo(x,y-2);
  // TR
  ctx.moveTo(x+w+2,y);ctx.lineTo(x+w+len,y);ctx.moveTo(x+w,y-len);ctx.lineTo(x+w,y-2);
  // BL
  ctx.moveTo(x-len,y+h);ctx.lineTo(x-2,y+h);ctx.moveTo(x,y+h+2);ctx.lineTo(x,y+h+len);
  // BR
  ctx.moveTo(x+w+2,y+h);ctx.lineTo(x+w+len,y+h);ctx.moveTo(x+w,y+h+2);ctx.lineTo(x+w,y+h+len);
  ctx.stroke();ctx.restore();
 }
 const _sharpCache=new Map();
 function getCachedSharpened(src,amount,key){
  if(amount<=0)return src;
  const hit=_sharpCache.get(key);
  if(hit&&hit.src===src&&hit.amount===amount)return hit.cv;
  const cv=sharpenCanvas(src,amount);
  _sharpCache.set(key,{src,amount,cv});
  return cv;
 }
 function buildPassportSheet(src,isPreview=false){
  saveActivePpProfile();
  const m=getPassportMetrics();
  const {sheetW,sheetH,cellW,cellH,pad,gap,cols,maxFit,total,borderless}=m;
  // Use AI-replaced background directly inside Passport tab (fallback to white paper if Clear PNG chosen)
  const useBg=chk('is-bg-replace');
  let photoSrc=src;
  if(useBg){
   const prevTrans=bgTransparent;
   if(prevTrans)bgTransparent=false;
   photoSrc=getBgReplacedSource(src);
   if(prevTrans)bgTransparent=true;
  }
  const p1=ppProfiles[1],p2=ppProfiles[2];
  const src1=getCachedSharpened(photoSrc,p1.sharp,'p1');
  const src2=ppSecondImg?getCachedSharpened(ppSecondImg.bitmap,p2.sharp,'p2'):null;
  const splitAt=src2?Math.ceil(total/2):total;
  const flt1=buildFilterFromProfile(p1),flt2=buildFilterFromProfile(p2);

  const bStyle=val('is-pp-border-style')||'hairline';
  const bColor=val('is-pp-border-col')||'#94a3b8';
  const framePad=bStyle==='frame'&&!borderless?8:0;

  // Live preview renders at ~1000px (up to 12× fewer pixels on A4!) for buttery 60 FPS sliders.
  // Final export/download/PDF ALWAYS renders at full 300 DPI.
  const pScale=isPreview?Math.min(1,1000/Math.max(sheetW,sheetH)):1;
  const out=makeCanvas(Math.max(1,Math.round(sheetW*pScale)),Math.max(1,Math.round(sheetH*pScale))),ctx=out.getContext('2d');
  if(pScale!==1)ctx.scale(pScale,pScale);
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sheetW,sheetH);
  const usedCols=Math.min(cols,total),usedRows=Math.ceil(total/cols);
  const startX=Math.round((sheetW-(usedCols*cellW+(usedCols-1)*gap))/2);
  // Zero-waste cyber-cafe mode: partial sheets start at the TOP so the unused lower paper can be reused.
  const usedH=usedRows*cellH+(usedRows-1)*gap;
  const startY=total<maxFit?Math.max(pad,borderless?0:36):Math.round((sheetH-usedH)/2);
  let placed=0;
  for(let r=0;r<usedRows;r++){
   for(let c=0;c<cols&&placed<total;c++){
    const x=startX+c*(cellW+gap),y=startY+r*(cellH+gap);
    const isP2=placed>=splitAt;
    const activeSrc=isP2?src2:src1;
    const prof=isP2?p2:p1;
    const activeFilter=isP2?flt2:flt1;
    const labelText=prof.label;
    const stripH=labelText?Math.round(cellH*0.13):0;
    const ix=x+framePad,iy=y+framePad,iw=cellW-framePad*2,ih=cellH-framePad*2-stripH;
    const sr=activeSrc.width/activeSrc.height,dr=iw/ih;
    let baseW=activeSrc.width,baseH=activeSrc.height;
    if(sr>dr){baseW=activeSrc.height*dr;}else{baseH=activeSrc.width/dr;}
    const sw=baseW/clamp(prof.zoom,1,2),sh=baseH/clamp(prof.zoom,1,2);
    const sx=clamp((activeSrc.width-sw)*(prof.posX/100),0,Math.max(0,activeSrc.width-sw));
    const sy=clamp((activeSrc.height-sh)*(prof.posY/100),0,Math.max(0,activeSrc.height-sh));
    ctx.save();
    if(activeFilter)ctx.filter=activeFilter;
    ctx.drawImage(activeSrc,sx,sy,sw,sh,ix,iy,iw,ih);
    ctx.restore();
    if(stripH){
     ctx.fillStyle='#ffffff';ctx.fillRect(ix,iy+ih,iw,stripH);
     ctx.fillStyle='#111111';ctx.textAlign='center';ctx.textBaseline='middle';
     const fs=Math.max(14,Math.round(iw*(labelText.length>22?0.055:0.068)));
     ctx.font=`700 ${fs}px sans-serif`;
     ctx.fillText(labelText,ix+iw/2,iy+ih+stripH/2,iw-12);
    }
    if(bStyle==='hairline'){
     ctx.strokeStyle=bColor;
     ctx.lineWidth=borderless?1:1.8;
     ctx.strokeRect(x+(borderless?0.5:0),y+(borderless?0.5:0),cellW-(borderless?1:0),cellH-(borderless?1:0));
    }else if(bStyle==='dashed'){
     ctx.save();ctx.strokeStyle=bColor;ctx.lineWidth=borderless?1:1.6;ctx.setLineDash([7,5]);
     ctx.strokeRect(x+(borderless?0.5:0),y+(borderless?0.5:0),cellW-(borderless?1:0),cellH-(borderless?1:0));
     ctx.restore();
    }else if(bStyle==='frame'){
     ctx.strokeStyle=bColor;ctx.lineWidth=1.5;ctx.strokeRect(x,y,cellW,cellH);
     if(!borderless)drawCutMarks(ctx,x,y,cellW,cellH,10);
    }else if(bStyle==='cutter'){
     ctx.strokeStyle=bColor;ctx.lineWidth=1;ctx.strokeRect(x,y,cellW,cellH);
    }
    placed++;
   }
  }
  // Full-sheet Paper Cutter / Scale trim guides in outer margins (slice a full row/column in 1 stroke!)
  if(bStyle==='cutter'&&!borderless){
   ctx.save();ctx.strokeStyle=bColor;ctx.lineWidth=1.2;ctx.setLineDash([6,4]);
   const botY=startY+usedH;
   for(let c=0;c<usedCols;c++){
    const lx=startX+c*(cellW+gap),rx=lx+cellW;
    ctx.beginPath();ctx.moveTo(lx,6);ctx.lineTo(lx,Math.max(8,startY-6));
    ctx.moveTo(rx,6);ctx.lineTo(rx,Math.max(8,startY-6));
    ctx.moveTo(lx,botY+6);ctx.lineTo(lx,Math.min(sheetH-38,botY+28));
    ctx.moveTo(rx,botY+6);ctx.lineTo(rx,Math.min(sheetH-38,botY+28));
    ctx.stroke();
   }
   for(let r=0;r<usedRows;r++){
    const ty=startY+r*(cellH+gap),by=ty+cellH;
    const endX=startX+usedCols*cellW+(usedCols-1)*gap;
    ctx.beginPath();ctx.moveTo(6,ty);ctx.lineTo(Math.max(8,startX-6),ty);
    ctx.moveTo(6,by);ctx.lineTo(Math.max(8,startX-6),by);
    ctx.moveTo(endX+6,ty);ctx.lineTo(Math.min(sheetW-6,endX+32),ty);
    ctx.moveTo(endX+6,by);ctx.lineTo(Math.min(sheetW-6,endX+32),by);
    ctx.stroke();
   }
   ctx.restore();
  }
  updatePassportInfo();
  // Real Photo-Lab micro footer in the safe bottom margin (never overlaps photos, skipped on borderless)
  if(chk('is-pp-footer')&&!borderless&&sheetH-(startY+usedH)>=28){
   let shopName=($('is-pp-shop')?.value||'').trim();
   if(!shopName){try{shopName=JSON.parse(localStorage.getItem('kp_business_shop')||'{}').name||'';}catch{}}
   const szLabel=m.size==='us'?'2×2 in':'35×45 mm';
   const paperLabel=m.paper==='A4'?'A4':'4×6 in';
   const d=new Date(),dt=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
   const txt=[shopName||'KP PHOTO STUDIO',`${szLabel} · ${paperLabel} · 300 DPI · ${total} Copies`,dt].join('   •   ');
   ctx.save();
   ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(44,sheetH-34);ctx.lineTo(sheetW-44,sheetH-34);ctx.stroke();
   ctx.fillStyle='#64748b';ctx.font='600 18px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(txt,sheetW/2,sheetH-17,sheetW-88);
   ctx.restore();
  }
  return out;
 }
 async function setJpegDpi(blob,dpi=300){
  if(blob.type!=='image/jpeg')return blob;
  const buf=new Uint8Array(await blob.arrayBuffer());
  if(buf.length<4||buf[0]!==0xFF||buf[1]!==0xD8)return blob;
  const hi=(dpi>>8)&0xFF,lo=dpi&0xFF;
  if(buf[2]===0xFF&&buf[3]===0xE0&&buf.length>=18&&buf[6]===0x4A&&buf[7]===0x46&&buf[8]===0x49&&buf[9]===0x46&&buf[10]===0x00){
   buf[13]=1;buf[14]=hi;buf[15]=lo;buf[16]=hi;buf[17]=lo;
   return new Blob([buf],{type:'image/jpeg'});
  }
  const app0=new Uint8Array([0xFF,0xE0,0x00,0x10,0x4A,0x46,0x49,0x46,0x00,0x01,0x01,0x01,hi,lo,hi,lo,0x00,0x00]);
  const out=new Uint8Array(buf.length+app0.length);
  out.set(buf.subarray(0,2),0);out.set(app0,2);out.set(buf.subarray(2),2+app0.length);
  return new Blob([out],{type:'image/jpeg'});
 }

 let _joinSignCache={src:null,cv:null};
 function buildJoinCanvas(photo,sign){
  const layout=val('is-join-dir'),labelText=val('is-join-name').trim(),dateText=val('is-join-date').trim();
  const strip=(labelText||dateText)?74:0;
  // Auto-clean raw phone signature photo to Pure White #FFFFFF (cached so typing name/date stays 60 FPS!)
  if(sign&&chk('is-join-clean')){
   if(_joinSignCache.src!==sign){
    const prevTrans=$('is-sign-trans').checked,prevTrim=$('is-sign-trim').checked;
    $('is-sign-trans').checked=false;$('is-sign-trim').checked=true;
    _joinSignCache={src:sign,cv:buildSignatureCanvas(sign)};
    $('is-sign-trans').checked=prevTrans;$('is-sign-trim').checked=prevTrim;
   }
   sign=_joinSignCache.cv;
  }
  if(layout==='side'){
   const pw=420,ph=500,sw=340,sh=160;
   const out=makeCanvas(pw+sw+24,ph+strip+16),ctx=out.getContext('2d');
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,out.width,out.height);
   ctx.drawImage(photo,8,8,pw,ph);
   if(sign){
    const k=Math.min(sw/sign.width,sh/sign.height);
    const dw=sign.width*k,dh=sign.height*k;
    ctx.drawImage(sign,pw+16+(sw-dw)/2,8+(ph-dh)/2,dw,dh);
   }
   if(strip){
    ctx.fillStyle='#111';ctx.textAlign='center';ctx.font='700 22px sans-serif';
    ctx.fillText([labelText,dateText].filter(Boolean).join(' · '),out.width/2,ph+48);
   }
   return out;
  }
  const w=413,ph=500,sh=150;
  const out=makeCanvas(w,ph+strip+sh+20),ctx=out.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,out.width,out.height);
  const sr=photo.width/photo.height,dr=w/ph;
  let sx=0,sy=0,sw=photo.width,shh=photo.height;
  if(sr>dr){sw=photo.height*dr;sx=(photo.width-sw)/2;}else{shh=photo.width/dr;sy=(photo.height-shh)/2;}
  ctx.drawImage(photo,sx,sy,sw,shh,0,0,w,ph);
  if(strip){
   ctx.fillStyle='#fff';ctx.fillRect(0,ph,w,strip);
   ctx.fillStyle='#111';ctx.textAlign='center';
   if(labelText){ctx.font='700 22px sans-serif';ctx.fillText(labelText,w/2,ph+32);}
   if(dateText){ctx.font='600 18px sans-serif';ctx.fillText(dateText,w/2,ph+(labelText?60:42));}
  }
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(16,ph+strip+6);ctx.lineTo(w-16,ph+strip+6);ctx.stroke();
  if(sign){
   const maxW=w-28,maxH=sh-18,k=Math.min(maxW/sign.width,maxH/sign.height);
   const dw=sign.width*k,dh=sign.height*k;
   ctx.drawImage(sign,(w-dw)/2,ph+strip+14+(maxH-dh)/2,dw,dh);
  }
  return out;
 }

 function buildIdSheet(front,back){
  const paper=val('is-id-paper'),layout=val('is-id-layout'),mono=chk('is-id-gray');
  const idBri=clamp(Number($('is-id-bri')?.value)||0,-40,60);
  const idCon=clamp(Number($('is-id-con')?.value)||0,-30,60);
  const idFilters=[];
  if(mono)idFilters.push('grayscale(100%)');
  if(idBri!==0)idFilters.push(`brightness(${100+idBri}%)`);
  if(idCon!==0||mono)idFilters.push(`contrast(${100+(mono?Math.max(12,idCon):idCon)}%)`);
  const idFilterStr=idFilters.join(' ');
  const sheetW=paper==='A4'?2480:1800,sheetH=paper==='A4'?3508:1200;
  const cw=1011,ch=638; // 85.6 × 54 mm exact at 300 DPI
  const gap=64;
  const out=makeCanvas(sheetW,sheetH),ctx=out.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sheetW,sheetH);
  const drawCard=(im,x,y,label,rotate90=false)=>{
   if(!im)return;
   const dw=rotate90?ch:cw,dh=rotate90?cw:ch;
   ctx.save();
   if(idFilterStr)ctx.filter=idFilterStr;
   if(rotate90){
    ctx.translate(x+dw/2,y+dh/2);
    ctx.rotate(-Math.PI/2);
    const sr=im.width/im.height,dr=cw/ch;
    let sx=0,sy=0,sw=im.width,sh=im.height;
    if(sr>dr){sw=im.height*dr;sx=(im.width-sw)/2;}else{sh=im.width/dr;sy=(im.height-sh)/2;}
    ctx.drawImage(im,sx,sy,sw,sh,-cw/2,-ch/2,cw,ch);
   }else{
    const sr=im.width/im.height,dr=cw/ch;
    let sx=0,sy=0,sw=im.width,sh=im.height;
    if(sr>dr){sw=im.height*dr;sx=(im.width-sw)/2;}else{sh=im.width/dr;sy=(im.height-sh)/2;}
    ctx.drawImage(im,sx,sy,sw,sh,x,y,cw,ch);
   }
   ctx.restore();
   ctx.strokeStyle='#334155';ctx.lineWidth=3;ctx.setLineDash([12,8]);ctx.strokeRect(x,y,dw,dh);ctx.setLineDash([]);
   ctx.fillStyle='#64748b';ctx.font='600 22px sans-serif';ctx.textAlign='center';ctx.fillText(label,x+dw/2,y+dh+30);
  };
  if(paper==='4x6'){
   // Rotate both cards 90° side-by-side so BOTH fit on 4×6 at exact 85.6×54 mm with zero clipping.
   const rw=ch,rh=cw,g46=60;
   const sx=Math.round((sheetW-(rw*2+g46))/2),sy=Math.round((sheetH-rh)/2)-12;
   drawCard(front,sx,sy,'FRONT',true);
   drawCard(back,sx+rw+g46,sy,'BACK',true);
  }else if(layout==='side'&&sheetW>=cw*2+gap+40){
   // Zero-waste top align on A4 so lower 75% of the page stays clean for reuse.
   const sx=Math.round((sheetW-(cw*2+gap))/2),sy=90;
   drawCard(front,sx,sy,'FRONT');
   drawCard(back,sx+cw+gap,sy,'BACK');
  }else{
   const sx=Math.round((sheetW-cw)/2),sy=90;
   drawCard(front,sx,sy,'FRONT');
   drawCard(back,sx,sy+ch+gap+30,'BACK');
  }
  return out;
 }

 function runOfficialPhotoCheck(src){
  const box=$('is-photo-check');if(!box)return;
  if(!src||!(mode==='resize'||mode==='crop'||mode==='passport')){box.hidden=true;box.replaceChildren();return;}
  const sw=src.width,sh=src.height;
  // Fast 64×64 sample (<2ms) for face lighting & plain white BG check
  const c=makeCanvas(64,64),cx=c.getContext('2d');
  cx.drawImage(src,0,0,64,64);
  const d=cx.getImageData(0,0,64,64).data;
  let fSum=0,fCnt=0;
  for(let y=12;y<46;y++){
   for(let x=16;x<48;x++){
    const p=(y*64+x)*4;fSum+=0.299*d[p]+0.587*d[p+1]+0.114*d[p+2];fCnt++;
   }
  }
  const faceLum=fCnt?fSum/fCnt:128;
  const lightOk=faceLum>=90&&faceLum<=218;
  const lightTxt=faceLum<90?'! Dark face (tap HD Restore)':faceLum>218?'! Too bright':'✓ Good light';
  const resOk=Math.min(sw,sh)>=240;
  const resTxt=resOk?`✓ Clear (${sw}×${sh})`:`! Low-res (${sw}×${sh})`;
  const corners=[[2,2],[61,2],[2,61],[61,61]];
  const whiteCorners=corners.filter(([x,y])=>{const p=(y*64+x)*4;return d[p]>222&&d[p+1]>222&&d[p+2]>222;}).length;
  const bgOk=(chk('is-bg-replace')&&val('is-bg').toLowerCase()==='#ffffff'&&!bgTransparent)||whiteCorners>=3;
  const bgTxt=bgOk?'✓ White BG':'! Turn on White BG';
  const targetRatio=mode==='passport'?(val('is-pp-size')==='us'?1:35/45):(num('is-h')>0?num('is-w')/num('is-h'):sw/sh);
  const curRatio=sw/sh;
  const ratioDiff=Math.abs(curRatio-targetRatio)/(targetRatio||1);
  const ratioOk=ratioDiff<=0.26;
  const ratioTxt=ratioOk?'✓ Ratio OK':'! Tap Crop & Frame';
  box.replaceChildren();
  [[lightTxt,lightOk],[resTxt,resOk],[bgTxt,bgOk],[ratioTxt,ratioOk]].forEach(([t,ok])=>{
   const sp=document.createElement('span');
   sp.textContent=t;
   sp.style.cssText=`font-size:11.5px;font-weight:800;padding:3px 9px;border-radius:999px;border:1.5px solid ${ok?'#16a34a':'#d97706'};background:${ok?'#dcfce7':'#fef3c7'};color:${ok?'#14532d':'#78350f'}`;
   box.append(sp);
  });
  box.hidden=false;
 }

 function drawOverlayStage(){
  const cv=$('is-canvas'),ctx=cv.getContext('2d');
  const stageInfo=$('is-stage-info');
  const cur=activeMain();
  if(!cur||mode==='batch'){cv.width=1;cv.height=1;cv.classList.remove('interactive');if($('is-photo-check'))$('is-photo-check').hidden=true;return;}

  let renderSrc=cur.bitmap;
  if(mode==='resize'){
   renderSrc=resizeForOutput(cur.bitmap);
  }else if(mode==='crop'){
   renderSrc=applyFilterCanvas(getBgReplacedSource(cur.bitmap),editState);
  }else if(mode==='sign'){
   renderSrc=buildSignatureCanvas(cur.bitmap);
  }else if(mode==='blur'){
   renderSrc=buildBlurCanvas(cur.bitmap);
  }else if(mode==='passport'){
   renderSrc=buildPassportSheet(cur.bitmap,true);
  }else if(mode==='join'){
   renderSrc=buildJoinCanvas(cur.bitmap,secondImg?.bitmap||null);
  }else if(mode==='idcard'){
   renderSrc=buildIdSheet(cur.bitmap,idBackImg?.bitmap||null);
  }

  const maxD=1000,scale=Math.min(1,maxD/Math.max(renderSrc.width,renderSrc.height));
  const nw=Math.max(1,Math.round(renderSrc.width*scale));
  const nh=Math.max(1,Math.round(renderSrc.height*scale));
  // Only reallocate canvas backing store when dimensions actually change (prevents white/checkerboard flashing!)
  if(cv.width!==nw||cv.height!==nh){cv.width=nw;cv.height=nh;}
  ctx.clearRect(0,0,nw,nh);
  if(mode==='sign'&&chk('is-sign-trans')){
   cv.style.background='repeating-conic-gradient(#e2e8f0 0% 25%,#ffffff 0% 50%) 50% / 16px 16px';
  }else{
   cv.style.background='';
  }
  if(mode==='sign'){
   cv.style.maxHeight='220px';cv.style.width='auto';cv.style.maxWidth='100%';cv.style.margin='auto';cv.style.display='block';
  }
  ctx.drawImage(renderSrc,0,0,nw,nh);
  if(mode==='draw')paintMarks(cv);
  runOfficialPhotoCheck(cur.bitmap);

  if(mode==='crop'){
   const x=cropBox.x*cv.width,y=cropBox.y*cv.height,w=cropBox.w*cv.width,h=cropBox.h*cv.height;
   ctx.save();
   ctx.fillStyle='#0a0a2877';
   ctx.beginPath();ctx.rect(0,0,cv.width,cv.height);ctx.rect(x,y,w,h);ctx.fill('evenodd');
   ctx.strokeStyle='#23ffd8';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
   ctx.fillStyle='#fff';
   [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([hx,hy])=>{
    ctx.beginPath();ctx.arc(hx,hy,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6d28d9';ctx.lineWidth=2.5;ctx.stroke();
   });
   ctx.restore();
  }
  cv.classList.toggle('interactive',mode==='crop'||mode==='blur'||mode==='draw');
  stageInfo.textContent=`${cur.w} × ${cur.h} px · ${fmt(cur.size)}`;
  $('is-count').textContent=`${cur.w}×${cur.h} · ${fmt(cur.size)}`;
 }

 let _previewRaf=0;
 function updatePreview(){
  if(mode==='batch'||!activeMain())return;
  if(_previewRaf)return;
  _previewRaf=requestAnimationFrame(()=>{
   _previewRaf=0;
   drawOverlayStage();
  });
 }

 /* ===== Exact-KB Canvas Exporter ===== */
 async function canvasToTargetBlob(canvas,mime,targetBytes,bgColor='#ffffff'){
  const encode=(cv,m,q)=>new Promise(r=>cv.toBlob(r,m,q));
  if(mime==='image/png'){
   let blob=await encode(canvas,'image/png');
   if(targetBytes>0&&blob.size>targetBytes){
    let s=.9;
    while(s>=.25&&blob.size>targetBytes){
     const tmp=makeCanvas(canvas.width*s,canvas.height*s);
     tmp.getContext('2d').drawImage(canvas,0,0,tmp.width,tmp.height);
     blob=await encode(tmp,'image/png');s-=.12;
    }
   }
   return blob;
  }
  let work=canvas;
  if(mime==='image/jpeg'){
   work=makeCanvas(canvas.width,canvas.height);
   const c=work.getContext('2d');c.fillStyle=bgColor;c.fillRect(0,0,work.width,work.height);c.drawImage(canvas,0,0);
  }
  if(!targetBytes||targetBytes<=0)return encode(work,mime,.92);

  let lo=.08,hi=.96,best=null;
  for(let i=0;i<9;i++){
   const mid=(lo+hi)/2;
   const b=await encode(work,mime,mid);
   if(b.size<=targetBytes){best=b;lo=mid;}else hi=mid;
  }
  if(best)return best;

  // Still above target: step down dimensions gently
  let scale=.88;
  while(scale>=.25){
   const tmp=makeCanvas(work.width*scale,work.height*scale);
   const tc=tmp.getContext('2d');
   if(mime==='image/jpeg'){tc.fillStyle=bgColor;tc.fillRect(0,0,tmp.width,tmp.height);}
   tc.drawImage(work,0,0,tmp.width,tmp.height);
   const b=await encode(tmp,mime,.55);
   if(b.size<=targetBytes)return b;
   scale-=.12;
  }
  return encode(work,mime,.15);
 }

 function markSwatch(hex){
  all('[data-bg]').forEach(s=>s.setAttribute('aria-pressed',String(bgTransparent?s.dataset.bg==='transparent':s.dataset.bg.toLowerCase()===hex.toLowerCase())));
 }

 /* Lazy-load Google MediaPipe Selfie Segmentation (free, runs 100% locally in browser). */
 function loadScript(src){
  return new Promise((resolve,reject)=>{
   const existing=document.querySelector(`script[src="${src}"]`);
   if(existing){resolve();return;}
   const s=document.createElement('script');
   s.src=src;s.crossOrigin='anonymous';s.async=true;
   s.onload=resolve;s.onerror=()=>reject(new Error('AI model load failed'));
   document.head.appendChild(s);
  });
 }

 async function getAiSegmenter(){
  if(aiFailed)throw new Error('AI unavailable');
  if(!aiSegmenterPromise){
   aiSegmenterPromise=(async()=>{
    const base='https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation';
    await loadScript(`${base}/selfie_segmentation.js`);
    if(typeof window.SelfieSegmentation!=='function')throw new Error('SelfieSegmentation missing');
    const seg=new window.SelfieSegmentation({locateFile:file=>`${base}/${file}`});
    seg.setOptions({modelSelection:1,selfieMode:false});
    await seg.initialize?.();
    return seg;
   })().catch(e=>{aiFailed=true;aiSegmenterPromise=null;throw e;});
  }
  return aiSegmenterPromise;
 }

 const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
 const needsMask=src=>mainImg?.bitmap===src&&chk('is-bg-replace')&&['resize','crop','passport'].includes(mode);
 function progress(title='',note=''){
  const btn=$('is-build'),busy=!!title;
  $('is-progress-title').textContent=title;
  $('is-progress-note').textContent=note;
  $('is-progress').hidden=!busy;
  btn.disabled=busy;
  btn.setAttribute('aria-busy',String(busy));
  btn.textContent=title||MODES[mode][4];
 }
 function computeAiMask(src){
  if(aiMaskCache?.src===src)return Promise.resolve(aiMaskCache.mask);
  if(maskJob?.src===src){
   if($('is-progress').hidden)progress(languageText('Changing background…','ব্যাকগ্রাউন্ড বদলাচ্ছে…','बैकग्राउंड बदल रहा है…'));
   return maskJob.promise;
  }
  // MediaPipe has one results callback. Serialize requests when the photo changes.
  const previous=maskJob?.promise;
  const job={src};
  job.promise=(async()=>{
   if(previous)await previous.catch(()=>{});
   if(!needsMask(src))return;
   const first=!aiSegmenterPromise;
   progress(first?languageText('Loading background AI…','ব্যাকগ্রাউন্ড AI লোড হচ্ছে…','बैकग्राउंड AI लोड हो रहा है…')
    :languageText('Changing background…','ব্যাকগ্রাউন্ড বদলাচ্ছে…','बैकग्राउंड बदल रहा है…'),
    first?languageText('The first use may take longer.','প্রথমবার একটু বেশি সময় লাগতে পারে।','पहली बार थोड़ा समय लग सकता है।'):'');
   await nextPaint();
   return runMask(src);
  })().finally(()=>{
   if(maskJob===job){
    maskJob=null;
    if(!building)progress();
   }
  });
  maskJob=job;
  return job.promise;
 }
 async function runMask(src){
  if(aiMaskCache?.src===src)return aiMaskCache.mask;
  let timer,seg;
  try{
   seg=await Promise.race([getAiSegmenter(),new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(new Error('AI load timeout')),30000);
   })]);
  }catch(error){aiFailed=true;throw error;}
  finally{clearTimeout(timer);}
  if(!needsMask(src))return;
  progress(languageText('Changing background…','ব্যাকগ্রাউন্ড বদলাচ্ছে…','बैकग्राउंड बदल रहा है…'),
   languageText('Processing on your device','আপনার ডিভাইসেই কাজ চলছে','आपके डिवाइस पर काम जारी है'));
  await nextPaint();
  const maxSide=960,scale=Math.min(1,maxSide/Math.max(src.width,src.height));
  const input=makeCanvas(src.width*scale,src.height*scale);
  input.getContext('2d').drawImage(src,0,0,input.width,input.height);
  const maskCanvas=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('AI timeout')),20000);
   seg.onResults(res=>{
    clearTimeout(timer);
    if(!res?.segmentationMask)return reject(new Error('No mask'));
    const mc=makeCanvas(src.width,src.height);
    mc.getContext('2d').drawImage(res.segmentationMask,0,0,src.width,src.height);
    resolve(mc);
   });
   Promise.resolve(seg.send({image:input})).catch(err=>{clearTimeout(timer);reject(err);});
  });
  if(mainImg?.bitmap===src)aiMaskCache={src,mask:maskCanvas};
  return maskCanvas;
 }

 function cleanAiMask(maskCanvas,tolerance){
  const mw=maskCanvas.width,mh=maskCanvas.height;
  const maxS=280,sc=Math.min(1,maxS/Math.max(mw,mh));
  const cw=Math.max(1,Math.round(mw*sc)),ch=Math.max(1,Math.round(mh*sc));
  const mc=makeCanvas(cw,ch),mx=mc.getContext('2d');
  mx.drawImage(maskCanvas,0,0,cw,ch);
  const img=mx.getImageData(0,0,cw,ch),d=img.data;
  const total=cw*ch;
  // Slightly tighten threshold as tolerance increases to kill faint corner/halo spots
  const thresh=clamp(120+(tolerance-30)*0.85,95,185);
  const bin=new Uint8Array(total);
  for(let i=0;i<total;i++){if(d[i*4+3]>=thresh)bin[i]=1;}
  // Connected-component labeling: keep only the main person (drop stray corner islands)
  const label=new Int32Array(total);
  const sizes=[0];
  let cur=0;
  const stack=new Int32Array(total);
  for(let i=0;i<total;i++){
   if(!bin[i]||label[i])continue;
   cur++;let sp=0,cnt=0;
   label[i]=cur;stack[sp++]=i;
   while(sp>0){
    const idx=stack[--sp];cnt++;
    const x=idx%cw,y=(idx-x)/cw;
    if(x>0&&bin[idx-1]&&!label[idx-1]){label[idx-1]=cur;stack[sp++]=idx-1;}
    if(x<cw-1&&bin[idx+1]&&!label[idx+1]){label[idx+1]=cur;stack[sp++]=idx+1;}
    if(y>0&&bin[idx-cw]&&!label[idx-cw]){label[idx-cw]=cur;stack[sp++]=idx-cw;}
    if(y<ch-1&&bin[idx+cw]&&!label[idx+cw]){label[idx+cw]=cur;stack[sp++]=idx+cw;}
   }
   sizes.push(cnt);
  }
  let maxSize=0;
  for(let k=1;k<sizes.length;k++)if(sizes[k]>maxSize)maxSize=sizes[k];
  // Safety: if segmentation mask is nearly empty, fall back to original mask instead of blanking the whole photo to white
  if(maxSize<total*0.01)return maskCanvas;
  const minKeep=Math.max(8,maxSize*0.14);
  for(let i=0;i<total;i++){
   const p=i*4;
   if(label[i]&&sizes[label[i]]>=minKeep){
    // Keep foreground alpha smoothly
    d[p+3]=d[p+3]>=thresh?255:0;
   }else{
    d[p+3]=0;
   }
  }
  mx.putImageData(img,0,0);
  return mc;
 }

 function compositeAiBackground(src,maskCanvas,hex,tolerance,transparent=false){
  const w=src.width,h=src.height;
  const out=makeCanvas(w,h),ctx=out.getContext('2d');
  // 1. Solid target background (skip when transparent PNG is chosen)
  if(!transparent){ctx.fillStyle=hex;ctx.fillRect(0,0,w,h);}
  // 2. Smart spot-free foreground mask (drops stray corner/rooftop islands)
  const cleanMask=cleanAiMask(maskCanvas,tolerance);
  const fg=makeCanvas(w,h),fctx=fg.getContext('2d');
  fctx.drawImage(src,0,0,w,h);
  const mctx=makeCanvas(w,h).getContext('2d');
  mctx.filter=`blur(${clamp((tolerance-15)/45,0,2.0).toFixed(1)}px)`;
  mctx.drawImage(cleanMask,0,0,w,h);
  fctx.globalCompositeOperation='destination-in';
  fctx.drawImage(mctx.canvas,0,0,w,h);
  // 3. Draw person cleanly over the new background
  ctx.drawImage(fg,0,0,w,h);
  return out;
 }

 async function ensureAiMaskAndRedraw(){
  if(!mainImg||!chk('is-bg-replace'))return;
  if(aiMaskCache?.src===mainImg.bitmap){drawOverlayStage();return;}
  const src=mainImg.bitmap;
  say('');
  if(!aiFailed)try{await computeAiMask(src);}catch{}
  if(!needsMask(src))return;
  drawOverlayStage();
  if(aiMaskCache?.src===src)say(languageText('✓ Background updated','✓ ব্যাকগ্রাউন্ড বদলেছে','✓ बैकग्राउंड बदल गया'),true);
  else say(languageText('AI unavailable. Using basic background removal. Check the edges.',
   'AI লোড হয়নি। সাধারণ পদ্ধতি ব্যবহার করা হয়েছে। ছবির কিনারা দেখে নিন।',
   'AI उपलब्ध नहीं है। सामान्य तरीके से बैकग्राउंड हटाया है। किनारे जाँचें।'));
 }

 /* Fallback flood-fill plain photo background from top/left/right borders (when offline). */
 function replaceBackgroundCanvas(src,hex,tolerance){
  const out=makeCanvas(src.width,src.height),ctx=out.getContext('2d');
  ctx.drawImage(src,0,0);
  const w=out.width,h=out.height;
  const img=ctx.getImageData(0,0,w,h),d=img.data;
  const tr=parseInt(hex.slice(1,3),16),tg=parseInt(hex.slice(3,5),16),tb=parseInt(hex.slice(5,7),16);
  const corners=[[2,2],[w-3,2],[2,h-3],[w-3,h-3]].map(([cx,cy])=>{
   const i=(clamp(cy,0,h-1)*w+clamp(cx,0,w-1))*4;
   return [d[i],d[i+1],d[i+2]];
  });
  const distToBg=(r,g,b)=>Math.min(...corners.map(c=>Math.hypot(r-c[0],g-c[1],b-c[2])));
  const visited=new Uint8Array(w*h);
  const stack=new Int32Array(w*h);let sp=0;
  const soft=tolerance*1.35;
  const push=(x,y)=>{
   if(x<0||y<0||x>=w||y>=h)return;
   const idx=y*w+x;if(visited[idx])return;
   const p=idx*4;if(d[p+3]<25||distToBg(d[p],d[p+1],d[p+2])<=soft){visited[idx]=1;stack[sp++]=idx;}
  };
  for(let x=0;x<w;x++){push(x,0);push(x,h-1);}
  for(let y=0;y<h;y++){push(0,y);push(w-1,y);}
  while(sp>0){
   const idx=stack[--sp],x=idx%w,y=(idx-x)/w,p=idx*4;
   const dist=distToBg(d[p],d[p+1],d[p+2]);
   const mix=dist<=tolerance?1:clamp((soft-dist)/(soft-tolerance),0,1);
   d[p]=Math.round(d[p]*(1-mix)+tr*mix);
   d[p+1]=Math.round(d[p+1]*(1-mix)+tg*mix);
   d[p+2]=Math.round(d[p+2]*(1-mix)+tb*mix);
   d[p+3]=255;
   if(dist<=tolerance){push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1);}
  }
  ctx.putImageData(img,0,0);
  return out;
 }

 function getBgReplacedSource(src){
  if(!chk('is-bg-replace'))return src;
  if(aiMaskCache?.src===src)return compositeAiBackground(src,aiMaskCache.mask,val('is-bg'),num('is-bg-tol'),bgTransparent);
  return replaceBackgroundCanvas(src,val('is-bg'),num('is-bg-tol'));
 }

 function getStudioFilter(){
  return buildFilterFromProfile({
   bri:clamp(Number($('is-pp-bri')?.value)||0,-40,50),
   con:clamp(Number($('is-pp-con')?.value)||0,-30,60),
   warm:clamp(Number($('is-pp-warm')?.value)||0,-20,35),
   sat:clamp(Number($('is-pp-sat')?.value)||0,-40,50),
   look:root.querySelector('[data-pp-look][aria-pressed="true"]')?.dataset.ppLook||'natural'
  });
 }
 function resizeForOutput(src){
  let source=getBgReplacedSource(src);
  const sharp=clamp(Number($('is-pp-sharp')?.value)||0,0,100);
  if(sharp>0)source=getCachedSharpened(source,sharp,'resize');
  const unit=val('is-unit');
  const tw=unitToPx(num('is-w')||source.width,unit);
  const th=unitToPx(num('is-h')||source.height,unit);
  const out=makeCanvas(clamp(tw,16,6000),clamp(th,16,6000));
  const ctx=out.getContext('2d');
  const useTransparent=bgTransparent&&chk('is-bg-replace');
  const labelText=($('is-pp-label')?.value||'').trim();
  const stripH=labelText?Math.max(22,Math.round(out.height*0.13)):0;
  const drawH=out.height-stripH;
  if(!useTransparent&&(val('is-fmt')==='image/jpeg'||chk('is-bg-replace')||stripH>0)){
   ctx.fillStyle=val('is-bg');ctx.fillRect(0,0,out.width,out.height);
  }
  const sr=source.width/source.height,dr=out.width/drawH;
  const sf=getStudioFilter();
  ctx.save();
  if(sf)ctx.filter=sf;
  if(val('is-fit')==='fit'){
   const k=Math.min(out.width/source.width,drawH/source.height);
   const dw=source.width*k,dh=source.height*k;
   ctx.drawImage(source,(out.width-dw)/2,(drawH-dh)/2,dw,dh);
  }else if(Math.abs(sr-dr)<.01){
   ctx.drawImage(source,0,0,out.width,drawH);
  }else if(sr>dr){
   const sw=source.height*dr,sx=(source.width-sw)/2;
   ctx.drawImage(source,sx,0,sw,source.height,0,0,out.width,drawH);
  }else{
   const sh=source.width/dr,sy=(source.height-sh)*.35;
   ctx.drawImage(source,0,sy,source.width,sh,0,0,out.width,drawH);
  }
  ctx.restore();
  if(stripH){
   ctx.fillStyle='#ffffff';ctx.fillRect(0,drawH,out.width,stripH);
   ctx.fillStyle='#111111';ctx.textAlign='center';ctx.textBaseline='middle';
   const fs=Math.max(11,Math.round(out.width*(labelText.length>22?0.055:0.068)));
   ctx.font=`700 ${fs}px sans-serif`;
   ctx.fillText(labelText,out.width/2,drawH+stripH/2,out.width-10);
  }
  return out;
 }

 /* ===== Interactive Crop (60 FPS cached) & Blur ===== */
 const cv=$('is-canvas');
 let cropFrameCanvas=null,cropRaf=0;
 const cvNorm=e=>{
  const r=cv.getBoundingClientRect();
  return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)];
 };
 function paintCropOverlayOnly(){
  if(!cropFrameCanvas||mode!=='crop')return;
  const ctx=cv.getContext('2d'),w=cv.width,h=cv.height;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(cropFrameCanvas,0,0,w,h);
  const bx=cropBox.x*w,by=cropBox.y*h,bw=cropBox.w*w,bh=cropBox.h*h;
  ctx.save();
  // Darkened mask outside crop
  ctx.fillStyle='#09091f8c';
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(bx,by,bw,bh);ctx.fill('evenodd');
  // Rule-of-thirds grid
  ctx.strokeStyle='#ffffff66';ctx.lineWidth=1;
  ctx.beginPath();
  ctx.moveTo(bx+bw/3,by);ctx.lineTo(bx+bw/3,by+bh);
  ctx.moveTo(bx+bw*2/3,by);ctx.lineTo(bx+bw*2/3,by+bh);
  ctx.moveTo(bx,by+bh/3);ctx.lineTo(bx+bw,by+bh/3);
  ctx.moveTo(bx,by+bh*2/3);ctx.lineTo(bx+bw,by+bh*2/3);
  ctx.stroke();
  // Crisp crop border
  ctx.strokeStyle='#23ffd8';ctx.lineWidth=2.5;ctx.strokeRect(bx,by,bw,bh);
  // Corner handles (large enough for touch)
  const hr=Math.max(7,Math.min(11,w/55));
  [[bx,by],[bx+bw,by],[bx,by+bh],[bx+bw,by+bh]].forEach(([hx,hy])=>{
   ctx.beginPath();ctx.arc(hx,hy,hr,0,Math.PI*2);
   ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#6d28d9';ctx.lineWidth=2.5;ctx.stroke();
  });
  ctx.restore();
 }
 function scheduleCropPaint(){
  if(cropRaf)return;
  cropRaf=requestAnimationFrame(()=>{cropRaf=0;paintCropOverlayOnly();});
 }
 function cropHitTest(x,y){
  const tol=.055;
  const corners={
   nw:[cropBox.x,cropBox.y],
   ne:[cropBox.x+cropBox.w,cropBox.y],
   sw:[cropBox.x,cropBox.y+cropBox.h],
   se:[cropBox.x+cropBox.w,cropBox.y+cropBox.h]
  };
  let best=null,bestD=tol;
  for(const [k,[cx,cy]] of Object.entries(corners)){
   const d=Math.hypot(x-cx,y-cy);
   if(d<bestD){bestD=d;best=k;}
  }
  if(best)return best;
  if(x>=cropBox.x&&x<=cropBox.x+cropBox.w&&y>=cropBox.y&&y<=cropBox.y+cropBox.h)return 'move';
  return 'new';
 }
 function applyAspectToBox(box,anchor){
  const ratio=val('is-crop-ratio');
  if(ratio==='free')return box;
  const target=Number(ratio),imgR=cv.width/Math.max(1,cv.height);
  let {x,y,w,h}=box;
  h=w*imgR/target;
  if(y+h>1){h=1-y;w=h*target/imgR;}
  if(x+w>1){w=1-x;h=w*imgR/target;}
  if(anchor==='nw'){x=box.x+box.w-w;y=box.y+box.h-h;}
  else if(anchor==='ne'){y=box.y+box.h-h;}
  else if(anchor==='sw'){x=box.x+box.w-w;}
  return {x:clamp(x,0,1-.05),y:clamp(y,0,1-.05),w:Math.max(.05,Math.min(w,1-x)),h:Math.max(.05,Math.min(h,1-y))};
 }
 function cacheCropFrame(){
  if(!mainImg||mode!=='crop'){cropFrameCanvas=null;return;}
  const c=makeCanvas(cv.width,cv.height);
  c.getContext('2d').drawImage(cv,0,0);
  cropFrameCanvas=c;
 }
 // Wrap drawOverlayStage to keep crop frame cached automatically
 const _origDraw=drawOverlayStage;
 drawOverlayStage=function(){
  _origDraw();
  if(mode==='crop'&&mainImg){
   const src=applyFilterCanvas(getBgReplacedSource(mainImg.bitmap),editState);
   const scale=Math.min(1,1000/Math.max(src.width,src.height));
   const nw=Math.max(1,Math.round(src.width*scale)),nh=Math.max(1,Math.round(src.height*scale));
   if(cv.width!==nw||cv.height!==nh){cv.width=nw;cv.height=nh;}
   const snap=makeCanvas(nw,nh);
   snap.getContext('2d').drawImage(src,0,0,nw,nh);
   cropFrameCanvas=snap;
   paintCropOverlayOnly();
  }else cropFrameCanvas=null;
 };
 // Committed strokes use normalized coordinates and are shared across undo states.
 // Only the in-progress stroke is mutable. Export paints at source resolution.
 const markTool=$('is-mark-tool');
 function updateMarkTools(){
  const text=markTool.value==='text';
  $('is-mark-label').hidden=!text;
  $('is-mark-help').textContent=text
   ?languageText('Type a name, then tap the photo to place it.','নাম লিখে ছবির যেখানে চান সেখানে চাপুন।','नाम लिखें और तस्वीर पर टैप करें।')
   :languageText('Drag on the image. Undo removes the last mark.','ছবিতে আঙুল টানুন। শেষ দাগ মুছতে Undo চাপুন।','तस्वीर पर खींचें। आखिरी निशान हटाने के लिए Undo दबाएँ।');
  $('is-mark-remove').disabled=!marks.length;
  $('is-mark-apply').disabled=!marks.length;
  for(const sw of $('is-mark-swatches').children)sw.setAttribute('aria-pressed',String(sw.value===val('is-mark-color')));
 }
 for(const [name,color] of Object.entries({Red:'#e11d48',Blue:'#2563eb',Green:'#059669',Yellow:'#facc15',Black:'#111827',White:'#ffffff'})){
  const sw=mkBtn('',()=>{$('is-mark-color').value=color;updateMarkTools();});
  sw.title=name;sw.setAttribute('aria-label',name);sw.value=color;
  sw.style.setProperty('--mark',color);
  $('is-mark-swatches').append(sw);
 }
 markTool.onchange=updateMarkTools;
 $('is-mark-color').oninput=updateMarkTools;
 $('is-rs-draw').onclick=()=>navigate('draw');
 $('is-mark-remove').onclick=()=>{marks=[];updateMarkTools();updatePreview();};
 $('is-mark-apply').onclick=()=>{
  if(!mainImg||!marks.length)return;
  mainImg={...mainImg,bitmap:markedBitmap()};marks=[];aiMaskCache=null;
  record();navigate('resize');
 };
 function paintMarks(target){
  const ctx=target.getContext('2d'),w=target.width,h=target.height;
  const unit=Math.min(w,h)/500;
  for(const mark of draft?[...marks,draft]:marks){
   const {tool,color,size,points,text}=mark;
   const [a,b]=points[0],[u,v]=points[points.length-1];
   const x=a*w,y=b*h,endX=u*w,endY=v*h;
   ctx.save();
   ctx.strokeStyle=ctx.fillStyle=color;
   ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=size*unit;
   ctx.beginPath();
   if(tool==='text'){
    const px=(size*3+14)*unit;
    ctx.font='bold '+px+'px "Noto Sans Bengali",system-ui,sans-serif';
    ctx.textBaseline='middle';
    const width=Math.min(ctx.measureText(text).width,w*.96);
    ctx.fillText(text,clamp(endX-width/2,0,w-width),clamp(endY,px*.65,h-px*.65),w*.96);
   }else if(tool==='box'){
    ctx.strokeRect(x,y,endX-x,endY-y);
   }else if(tool==='arrow'){
    const angle=Math.atan2(endY-y,endX-x);
    const length=Math.min(Math.hypot(endX-x,endY-y)*.5,unit*(size*2+15));
    ctx.moveTo(x,y);ctx.lineTo(endX,endY);
    for(const dir of [-.55,.55]){
     ctx.moveTo(endX,endY);
     ctx.lineTo(endX-length*Math.cos(angle+dir),endY-length*Math.sin(angle+dir));
    }
    ctx.stroke();
   }else{
    if(tool==='highlight'){ctx.globalAlpha=.4;ctx.lineWidth*=4;}
    ctx.moveTo(x,y);
    for(const [px,py] of points)ctx.lineTo(px*w,py*h);
    ctx.stroke();
   }
   ctx.restore();
  }
 }
 function markedBitmap(){
  const out=makeCanvas(mainImg.bitmap.width,mainImg.bitmap.height);
  out.getContext('2d').drawImage(mainImg.bitmap,0,0);
  paintMarks(out);
  return out;
 }
 cv.onpointercancel=()=>{if(draft){draft=null;updatePreview();}};

 cv.onpointerdown=e=>{
  if(!mainImg||!e.isPrimary)return;
  const [x,y]=cvNorm(e);
  if(mode==='draw'){
   const tool=markTool.value,text=val('is-mark-text').trim();
   if(tool==='text'&&!text){
    say(languageText('Enter text first.','??? ??? ?? ???? ????','???? ??? ??????'),true);
    if($('is-mark-text').getClientRects().length)$('is-mark-text').focus();
    return;
   }
   draft={tool,text,size:num('is-mark-size'),color:val('is-mark-color'),points:[[x,y]]};
   cv.setPointerCapture(e.pointerId);updatePreview();return;
  }
  if(mode==='crop'){
   if(!cropFrameCanvas)drawOverlayStage();
   const hit=cropHitTest(x,y);
   cropDrag={kind:hit,x,y,start:{...cropBox}};
   cv.setPointerCapture(e.pointerId);
  }else if(mode==='blur'){
   blurDrag={x,y};cv.setPointerCapture(e.pointerId);
  }
 };
 cv.onpointermove=e=>{
  if(draft&&cv.hasPointerCapture(e.pointerId)){
   draft.points.push(cvNorm(e));updatePreview();return;
  }
  const [x,y]=cvNorm(e);
  if(mode==='crop'&&!cropDrag&&mainImg){
   const hit=cropHitTest(x,y);
   cv.style.cursor=hit==='move'?'move':(hit==='nw'||hit==='se')?'nwse-resize':(hit==='ne'||hit==='sw')?'nesw-resize':'crosshair';
   return;
  }
  if(mode==='crop'&&cropDrag&&cv.hasPointerCapture(e.pointerId)){
   const s=cropDrag.start,minS=.06;
   if(cropDrag.kind==='move'){
    const dx=x-cropDrag.x,dy=y-cropDrag.y;
    cropBox={x:clamp(s.x+dx,0,1-s.w),y:clamp(s.y+dy,0,1-s.h),w:s.w,h:s.h};
   }else if(cropDrag.kind==='new'){
    const raw={x:Math.min(x,cropDrag.x),y:Math.min(y,cropDrag.y),w:Math.max(minS,Math.abs(x-cropDrag.x)),h:Math.max(minS,Math.abs(y-cropDrag.y))};
    cropBox=applyAspectToBox(raw,'se');
   }else{
    let l=s.x,t=s.y,r=s.x+s.w,b=s.y+s.h;
    if(cropDrag.kind.includes('w'))l=clamp(x,0,r-minS);
    if(cropDrag.kind.includes('e'))r=clamp(x,l+minS,1);
    if(cropDrag.kind.includes('n'))t=clamp(y,0,b-minS);
    if(cropDrag.kind.includes('s'))b=clamp(y,t+minS,1);
    cropBox=applyAspectToBox({x:l,y:t,w:r-l,h:b-t},cropDrag.kind);
   }
   scheduleCropPaint();
  }else if(mode==='blur'&&blurDrag&&cv.hasPointerCapture(e.pointerId)){
   drawOverlayStage();
   const ctx=cv.getContext('2d');
   ctx.strokeStyle='#ef4444';ctx.lineWidth=3;ctx.setLineDash([6,4]);
   ctx.strokeRect(Math.min(x,blurDrag.x)*cv.width,Math.min(y,blurDrag.y)*cv.height,Math.abs(x-blurDrag.x)*cv.width,Math.abs(y-blurDrag.y)*cv.height);
   ctx.setLineDash([]);
  }
 };
 cv.onpointerup=e=>{
  if(draft&&e.isPrimary){
   draft.points.push(cvNorm(e));
   marks=[...marks,draft];draft=null;
   updateMarkTools();record();updatePreview();return;
  }
  if(mode==='crop'&&cropDrag){cropDrag=null;paintCropOverlayOnly();record();}
  if(mode==='blur'&&blurDrag){
   const [x,y]=cvNorm(e);
   const rw=Math.abs(x-blurDrag.x),rh=Math.abs(y-blurDrag.y);
   if(rw>.015&&rh>.015)blurRects.push({x:Math.min(x,blurDrag.x),y:Math.min(y,blurDrag.y),w:rw,h:rh});
   blurDrag=null;drawOverlayStage();record();
  }
 };
 $('is-crop-ratio').onchange=()=>{cropBox=applyAspectToBox(cropBox,'se');scheduleCropPaint();};

 /* ===== Build Output ===== */
 async function loadPdfLibForBatch(){
  if(window.PDFLib)return window.PDFLib;
  await new Promise((res,rej)=>{
   const s=document.createElement('script');s.src='./pdf-assets/write.js';s.onload=res;s.onerror=rej;document.head.append(s);
  });
  return window.PDFLib;
 }
 async function build(){
  if(building||(maskJob&&needsMask(maskJob.src)))return;
  say('');clearResult();
  const version=revision;
  const title=mode==='batch'?languageText('Preparing files…','ফাইল তৈরি হচ্ছে…','फ़ाइलें बन रही हैं…')
   :mode==='resize'?languageText('Checking file size…','ফাইলের সাইজ যাচাই হচ্ছে…','फ़ाइल का आकार जाँच रहे हैं…')
   :languageText('Preparing image…','ছবি তৈরি হচ্ছে…','तस्वीर बन रही है…');
  building=true;
  progress(title);
  try{
   await nextPaint();
   if(version!==revision)return;
   if(['resize','crop','passport'].includes(mode)&&mainImg&&chk('is-bg-replace')&&aiMaskCache?.src!==mainImg.bitmap&&!aiFailed){
    try{await computeAiMask(mainImg.bitmap);}catch{}
    if(version!==revision)return;
    progress(title);
   }
   await createOutput(version);
  }catch{
   if(version===revision)say(languageText('Could not prepare the file. Try again with a smaller image.',
    'ফাইল তৈরি হয়নি। ছোট ছবি দিয়ে আবার চেষ্টা করুন।','फ़ाइल नहीं बनी। छोटी तस्वीर के साथ फिर कोशिश करें।'));
  }finally{
   building=false;
   if(!maskJob||!needsMask(maskJob.src))progress();
  }
 }

 async function createOutput(version){
  function finish(...args){
   if(version===revision)showResult(...args);
  }
  const batchProgress=i=>progress(languageText('Preparing files…','ফাইল তৈরি হচ্ছে…','फ़ाइलें बन रही हैं…'),
   languageText('Image','ছবি','तस्वीर')+' '+(i+1)+' / '+batchItems.length);
  if(mode==='batch'){
   if(!batchItems.length)return say('Add images first (আগে ছবি বাছুন)');
   const mime=val('is-batch-fmt');
   const maxW=num('is-batch-w')||1600,kb=num('is-batch-kb')*1000;
   if(mime==='application/pdf'){
    const PDFLib=await loadPdfLibForBatch();
    const doc=await PDFLib.PDFDocument.create();
    let totalOrig=0;
    for(const [i,it] of batchItems.entries()){
     if(version!==revision)return;
     batchProgress(i);
     totalOrig+=it.size;
     const scale=Math.min(1,maxW/it.bitmap.width);
     const out=makeCanvas(it.bitmap.width*scale,it.bitmap.height*scale);
     out.getContext('2d').drawImage(it.bitmap,0,0,out.width,out.height);
     const jpg=await canvasToTargetBlob(out,'image/jpeg',kb);
     const img=await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
     const page=doc.addPage([595.28,841.89]); // A4 portrait
     const s=Math.min((595.28-40)/img.width,(841.89-40)/img.height);
     const dw=img.width*s,dh=img.height*s;
     page.drawImage(img,{x:(595.28-dw)/2,y:(841.89-dh)/2,width:dw,height:dh});
    }
    const bytes=await doc.save();
    finish(new Blob([bytes],{type:'application/pdf'}),'pdf',0,0,totalOrig,0);
    return;
   }
   if(!window.fflate?.zipSync)return say('ZIP helper not loaded. Refresh the page.');
   const ext=mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
   const files={};let totalOrig=0,totalOut=0;
   for(const [idx,it] of batchItems.entries()){
    if(version!==revision)return;
    batchProgress(idx);
    totalOrig+=it.size;
    const scale=Math.min(1,maxW/it.bitmap.width);
    const out=makeCanvas(it.bitmap.width*scale,it.bitmap.height*scale);
    out.getContext('2d').drawImage(it.bitmap,0,0,out.width,out.height);
    const blob=await canvasToTargetBlob(out,mime,kb);
    totalOut+=blob.size;
    const base=(it.name.replace(/\.[^.]+$/,'')||`image-${idx+1}`).replace(/[^a-zA-Z0-9_-]/g,'_');
    files[`${base}.${ext}`]=new Uint8Array(await blob.arrayBuffer());
   }
   const zipped=window.fflate.zipSync(files);
   const blob=new Blob([zipped],{type:'application/zip'});
   finish(blob,'zip',0,0,totalOrig,0);
   return;
  }

  const curMain=activeMain();
  if(!curMain)return say('Upload an image first (আগে ছবি বাছুন)');
  let outCanvas,mime='image/jpeg',targetBytes=0;
  if(mode==='resize'){
   outCanvas=resizeForOutput(mainImg.bitmap);
   mime=(bgTransparent&&chk('is-bg-replace'))?'image/png':val('is-fmt');
   targetBytes=num('is-kb')*1000;
  }else if(mode==='crop'){
   outCanvas=applyFilterCanvas(getBgReplacedSource(mainImg.bitmap),editState);
   mime=(bgTransparent&&chk('is-bg-replace'))?'image/png':'image/jpeg';
  }else if(mode==='passport'){
   outCanvas=buildPassportSheet(mainImg.bitmap);
   mime='image/jpeg';
  }else if(mode==='join'){
   outCanvas=buildJoinCanvas(mainImg.bitmap,secondImg?.bitmap||null);
   mime='image/jpeg';
   targetBytes=num('is-join-kb')*1000;
  }else if(mode==='sign'){
   outCanvas=buildSignatureCanvas(signImg.bitmap);
   mime=chk('is-sign-trans')?'image/png':'image/jpeg';
   targetBytes=(num('is-sign-kb')||0)*1000;
  }else if(mode==='draw'){
   outCanvas=markedBitmap();
   mime='image/png';
  }else if(mode==='blur'){
   outCanvas=buildBlurCanvas(mainImg.bitmap);
   mime='image/jpeg';
  }else if(mode==='idcard'){
   outCanvas=buildIdSheet(idFrontImg.bitmap,idBackImg?.bitmap||null);
   mime='image/jpeg';
  }

  let blob=await canvasToTargetBlob(outCanvas,mime,targetBytes,val('is-bg'));
  if(mime==='image/jpeg'&&(mode==='passport'||mode==='idcard'||(mode==='resize'&&val('is-unit')!=='px'))){
   blob=await setJpegDpi(blob,300);
  }
  const ext=mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
  finish(blob,ext,outCanvas.width,outCanvas.height,curMain.size,targetBytes);
 }

 function showResult(blob,ext,w,h,origBytes,targetBytes){
  const rawName=(val('is-filename').trim()||'image-studio').replace(/[\\/:*?"<>|]/g,'-').replace(/\.(jpg|jpeg|png|webp|zip)$/i,'');
  const file=new File([blob],`${rawName}.${ext}`,{type:blob.type});
  const url=URL.createObjectURL(file);
  result={blob,file,url,w,h,origBytes,ext};

  const over=targetBytes>0&&file.size>targetBytes;
  const ready=$('is-ready');
  ready.classList.toggle('over-limit',over);
  ready.textContent=over
   ?languageText('Above target. Reduce the dimensions and rebuild.','সাইজ বেশি। মাপ কমিয়ে আবার তৈরি করুন।','आकार ज़्यादा है। माप घटाकर फिर बनाएँ।')
   :languageText('✓ Ready to download','✓ ডাউনলোডের জন্য তৈরি','✓ डाउनलोड के लिए तैयार');
  ready.textContent+=' · '+ext.toUpperCase()+' · '+fmt(file.size);
  $('is-res-title').textContent=file.name;
  const saving=origBytes>file.size?` · ${Math.floor(100*(1-file.size/origBytes))}% smaller`:'';
  $('is-res-stats').textContent=`${w?`${w}×${h} px · `:''}Original ${fmt(origBytes)} → ${fmt(file.size)}${saving}`;

  if(targetBytes>0){
   $('is-limit').hidden=false;
   const ok=file.size<=targetBytes;
   $('is-limit').className=ok?'ok':'missed';
   $('is-limit').textContent=`Target ${fmt(targetBytes)} · ${ok?'✓ Within limit (সীমার মধ্যে)':'Above target — try smaller width/height'} · ${file.size.toLocaleString()} bytes`;
  }else $('is-limit').hidden=true;

  $('is-dl').href=url;$('is-dl').download=file.name;
  if($('is-view-btn'))$('is-view-btn').hidden=ext==='zip';
  const isSheetMode=mode==='passport'||mode==='idcard';
  if($('is-dl-pdf'))$('is-dl-pdf').hidden=!(isSheetMode&&ext!=='zip'&&ext!=='pdf');
  const isImg=ext!=='zip'&&ext!=='pdf';
  const cmpSrc=activeMain();
  $('is-compare').hidden=!isImg||!cmpSrc;
  if(isImg&&cmpSrc){
   $('is-cmp-orig').src=cmpSrc.bitmap.toDataURL('image/jpeg',.75);
   $('is-cmp-out').src=url;
  }
  try{$('is-share').hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));}catch{$('is-share').hidden=true;}
  $('is-next').replaceChildren();
  if(isImg){
   for(const k of ['resize','crop','passport','sign','blur','draw'].filter(x=>x!==mode)){
    $('is-next').append(mkBtn(`${MODES[k][0]} (${MODES[k][1]})`,async()=>{
     const loaded=await loadImage(result.file);
     current=null;mainImg=loaded;blurRects=[];marks=[];editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
     navigate(k);
    },'is-chip'));
   }
  }
  $('is-result').hidden=false;
  $('is-result').scrollIntoView({block:'start'});
 }

 /* ===== Wire controls ===== */
 buildTabs();
 buildPresets();

 $('is-choose').onclick=()=>{activeSlot='main';$('is-file').click();};
 $('is-drop-single').onclick=e=>{if(!e.target.closest('button,input')){activeSlot='main';$('is-file').click();}};
 $('is-slot1').onclick=()=>{activeSlot='main';$('is-file').click();};
 $('is-slot2').onclick=()=>{activeSlot='second';$('is-file').click();};
 $('is-file').onchange=e=>{const fs=[...e.target.files];e.target.value='';handleFiles(fs);};
 $('is-build').onclick=build;
 $('is-share').onclick=async()=>{try{await navigator.share({files:[result.file]});}catch{say('Download the file and share manually.');}};
 $('is-view-btn').onclick=()=>{
  if(!result||result.ext==='zip')return;
  if(result.ext==='pdf'){window.open(result.url,'_blank','noopener');return;}
  $('is-view-title').textContent=`${result.file.name} (${result.w}×${result.h} px)`;
  $('is-view-img').src=result.url;
  $('is-view-dlg').showModal();
 };
 $('is-view-close').onclick=()=>$('is-view-dlg').close();
 $('is-view-print').onclick=()=>$('is-print').click();
 $('is-dl-pdf').onclick=async()=>{
  if(!result||result.ext==='zip'||result.ext==='pdf')return;
  const btn=$('is-dl-pdf'),orig=btn.textContent;
  btn.disabled=true;btn.textContent='Building PDF…';
  try{
   const PDFLib=await loadPdfLibForBatch();
   const doc=await PDFLib.PDFDocument.create();
   const paper=mode==='idcard'?val('is-id-paper'):val('is-pp-paper');
   // Exact physical PDF page size in points (72 pt = 1 inch): 6×4 in = 432×288 pt, A4 = 595.28×841.89 pt
   const pw=paper==='A4'?595.28:432,ph=paper==='A4'?841.89:288;
   const img=await doc.embedJpg(new Uint8Array(await result.blob.arrayBuffer()));
   const page=doc.addPage([pw,ph]);
   page.drawImage(img,{x:0,y:0,width:pw,height:ph});
   const pdfBytes=await doc.save();
   const a=document.createElement('a');
   const base=result.file.name.replace(/\.[^.]+$/,'');
   a.href=URL.createObjectURL(new Blob([pdfBytes],{type:'application/pdf'}));
   a.download=`${base}-${paper}.pdf`;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),4000);
   say(`✓ ${paper==='A4'?'A4':'4×6 in'} PDF download started`,true);
  }catch{say('Could not build PDF — try Download JPG.');}
  finally{btn.disabled=false;btn.textContent=orig;}
 };
 $('is-print').onclick=()=>{
  if(!result||result.ext==='zip')return;
  if(result.ext==='pdf'){window.open(result.url,'_blank','noopener');return;}
  const isSheet=mode==='passport'||mode==='idcard';
  const paper=mode==='idcard'?val('is-id-paper'):val('is-pp-paper');
  const pageSize=isSheet?(paper==='A4'?'A4 portrait':'6in 4in'):'auto';
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Print — Image Studio</title><style>@page{size:${pageSize};margin:0}html,body{margin:0;padding:0;width:100%;height:100%;background:#fff;display:flex;align-items:center;justify-content:center}img{width:100%;height:100%;object-fit:contain;display:block}</style></head><body><img src="${result.url}" alt="Print sheet" onload="setTimeout(()=>{window.focus();window.print();},120)"></body></html>`;
  const tab=window.open('','_blank');
  if(!tab)return say('Popup blocked — download and print directly.');
  tab.opener=null;tab.document.open();tab.document.write(html);tab.document.close();
 };
 // Aspect lock on width/height
 $('is-lock').onchange=()=>{ratioLock=chk('is-lock');};
 $('is-w').oninput=()=>{if(ratioLock&&mainImg&&val('is-unit')==='px')$('is-h').value=Math.max(1,Math.round(num('is-w')*mainImg.h/mainImg.w));clearResult();};
 $('is-h').oninput=()=>{if(ratioLock&&mainImg&&val('is-unit')==='px')$('is-w').value=Math.max(1,Math.round(num('is-h')*mainImg.w/mainImg.h));clearResult();};

 // Keep canvas references, never copies of the pixels, for up to 15 edits.
 const fields=all('#is-options input:not([type=file]),#is-options select');
 const toggles=all('[data-pp-look],[data-preset],[data-pp-person]');
 const readFields=()=>fields.map(f=>f.type==='checkbox'?f.checked:f.value);
 const defaults=readFields();
 const pressed=()=>toggles.map(b=>b.getAttribute('aria-pressed'));
 const initialPressed=pressed();
 function writeControls(values,states){
  fields.forEach((f,i)=>{if(f.type==='checkbox')f.checked=values[i];else f.value=values[i];});
  toggles.forEach((b,i)=>states[i]==null?b.removeAttribute('aria-pressed'):b.setAttribute('aria-pressed',states[i]));
  updateMarkTools();
  ratioLock=chk('is-lock');
  $('is-bg-tol-wrap').hidden=!chk('is-bg-replace');
  $('is-pp-person-switch').hidden=$('is-pp-p2-rm').hidden=!ppSecondImg;
  $('v-sign-th').textContent=val('is-sign-thresh');
  markSwatch(val('is-bg'));updateSliderBadges();
 }
 function snapshot(){
  return {
   mainImg,signImg,idFrontImg,idBackImg,secondImg,ppSecondImg,marks,batch:batchItems.slice(),
   data:JSON.stringify({values:readFields(),states:pressed(),editState,cropBox,blurRects,
    bgTransparent,ppProfiles,ppActivePerson,tip:$('is-bg-tip').textContent,hideTip:$('is-bg-tip').hidden})
  };
 }
 let current=null,group='',editing=null;
 function updateUndoUI(){
  $('is-undo').disabled=!histPast.length;
  $('is-redo').disabled=!histFuture.length;
 }
 function resetHistory(){
  histPast=[];histFuture=[];editing=null;
  current=$('is-history').hidden?null:snapshot();
  updateUndoUI();
 }
 function record(field=null){
  if(!current)return;
  const next=snapshot();
  if(next.data===current.data && next.marks===current.marks && ['mainImg','signImg','idFrontImg','idBackImg','secondImg','ppSecondImg'].every(k=>next[k]===current[k])
    && next.batch.length===current.batch.length && next.batch.every((item,i)=>item===current.batch[i]))return;
  if(!field||field!==editing){
   histPast.push(current);
   if(histPast.length>15)histPast.shift();
  }
  editing=field;current=next;histFuture=[];
  clearResult();updateUndoUI();
 }
 function step(from,to){
  if(!from.length)return;
  to.push(current);current=from.pop();editing=null;
  const data=JSON.parse(current.data);
  ({mainImg,signImg,idFrontImg,idBackImg,secondImg,ppSecondImg,marks}=current);
  draft=null;
  ({editState,cropBox,blurRects,bgTransparent,ppActivePerson}=data);
  Object.assign(ppProfiles,data.ppProfiles);
  batchItems=current.batch.slice();
  if(aiMaskCache?.src!==mainImg?.bitmap)aiMaskCache=null;
  $('is-bg-tip').textContent=data.tip;$('is-bg-tip').hidden=data.hideTip;
  writeControls(data.values,data.states);
  if(mode==='batch')renderBatch();
  if(mode==='join'||mode==='idcard')renderDualThumbs();
  say('');clearResult();updateUndoUI();updatePreview();
  if(mainImg&&chk('is-bg-replace')&&!aiMaskCache&&!aiFailed)ensureAiMaskAndRedraw();
 }
 $('is-undo').onclick=()=>step(histPast,histFuture);
 $('is-redo').onclick=()=>step(histFuture,histPast);
 // A slider gesture or a typed value is one edit, independent of event count.
 const options=$('is-options');
 options.addEventListener('input',e=>{if(fields.includes(e.target))record(e.target);});
 options.addEventListener('change',e=>{
  if(fields.includes(e.target)){record(e.target);editing=null;}
 });
 options.addEventListener('focusout',()=>{editing=null;});
 options.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button&&button.id!=='is-build')record();
 });

 // Reset the shared photo without changing a separate signature, ID or batch job.
 function resetPhotoEdits(){
  if(mainImg){
   const bitmap=mainImg.origBitmap;
   if(mainImg.bitmap!==bitmap)mainImg={...mainImg,bitmap,w:bitmap.width,h:bitmap.height};
   $('is-w').value=bitmap.width;$('is-h').value=bitmap.height;$('is-unit').value='px';
  }
  aiMaskCache=null;cropFrameCanvas=null;cropDrag=blurDrag=null;
  blurRects=[];if(marks.length)marks=[];draft=null;bgTransparent=false;ppActivePerson=1;
  ppProfiles[1]=defaultPpProfile();ppProfiles[2]=defaultPpProfile();
  editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
  cropBox={x:.08,y:.08,w:.84,h:.84};
  $('is-bg-tip').hidden=true;$('is-bg-tip').textContent='';
 }
 const languageText=(en,bn,hi)=>({bn,hi}[document.documentElement.lang]||en);
 $('is-reset').onclick=()=>{
  const values=readFields();
  fields.forEach((field,i)=>{
   const section=field.closest('[data-sec]')?.dataset.sec.split(' ')[0];
   if(!section||field.id==='is-pp-shop')return;
   const owner=['batch','sign','idcard'].includes(section)?section:'photo';
   if(owner===group)values[i]=defaults[i];
  });
  writeControls(values,group==='photo'?initialPressed:pressed());
  if(group==='photo'){
   resetPhotoEdits();updateMarkTools();
   if(mode==='join')renderDualThumbs();
  }
  const previous=current;
  record();
  if(previous!==current)updatePreview();
  say(previous===current
   ?languageText('Already at the starting settings.','আগের সেটিংসই আছে।','सेटिंग पहले से मूल स्थिति में है।')
   :languageText('Images kept. Undo to restore edits.','ছবি রাখা হয়েছে। এডিট ফেরাতে Undo চাপুন।','तस्वीरें सुरक्षित हैं। बदलाव वापस पाने के लिए Undo दबाएँ।'),true);
 };

 const clearDialog=$('is-clear-dialog');
 $('is-fresh').onclick=()=>{
  const images=[mainImg,secondImg,ppSecondImg,signImg,idFrontImg,idBackImg,...batchItems].filter(Boolean);
  $('is-clear-files').replaceChildren(...images.map(image=>el('li',image.name)));
  $('is-clear-title').textContent=languageText('Clear Image Studio?','সব ছবি সরাবেন?','सभी तस्वीरें हटाएँ?');
  $('is-clear-note').textContent=languageText(
   'This removes all images and edits from Image Studio. You can’t undo this. Files on your device are safe. To keep your images, cancel and choose Reset.',
   'স্টুডিওর সব ছবি ও এডিট সরানো হবে। Undo করা যাবে না। ডিভাইসের ফাইল অক্ষত থাকবে। ছবি রাখতে চাইলে বাতিল করে Reset চাপুন।',
   'स्टूडियो से सभी तस्वीरें और बदलाव हट जाएँगे। इसे वापस नहीं कर सकते। डिवाइस की फ़ाइलें सुरक्षित रहेंगी। तस्वीरें रखने के लिए रद्द करें और Reset दबाएँ।');
  clearDialog.querySelector('[value=cancel]').textContent=languageText('Cancel','বাতিল','रद्द करें');
  clearDialog.querySelector('[value=clear]').textContent=languageText('Clear all','সব সরান','सब हटाएँ');
  clearDialog.returnValue='';clearDialog.showModal();
 };
 clearDialog.onclose=()=>{
  $('is-clear-files').replaceChildren();
  if(clearDialog.returnValue!=='clear')return;
  mainImg=signImg=idFrontImg=idBackImg=secondImg=ppSecondImg=aiMaskCache=null;
  activeSlot='main';_joinSignCache={src:null,cv:null};batchItems=[];
  resetPhotoEdits();
  writeControls(defaults,initialPressed);
  $('is-bg-tip').hidden=true;
  for(const id of ['is-slot1-prev','is-slot2-prev']){
   $(id).hidden=true;$(id).removeAttribute('src');
  }
  cv.width=cv.height=1;
  current=null;renderBatch();openMode();
  requestAnimationFrame(()=>$(mode==='join'||mode==='idcard'?'is-slot1':'is-choose').focus());
 };


 function transformBitmap(src,deg,flipH){
  const rot=((deg%360)+360)%360;
  const swap=rot===90||rot===270;
  const out=makeCanvas(swap?src.height:src.width,swap?src.width:src.height);
  const ctx=out.getContext('2d');
  ctx.translate(out.width/2,out.height/2);
  ctx.rotate(rot*Math.PI/180);
  ctx.scale(flipH,1);
  ctx.drawImage(src,-src.width/2,-src.height/2);
  return out;
 }
 // Quick Edit toolbar right inside Resize & KB (1-stop full editor!)
 if($('is-rs-crop'))$('is-rs-crop').onclick=()=>{
  if(!mainImg)return say('Upload a photo first.');
  if($('is-apply-to-rs'))$('is-apply-to-rs').hidden=false;
  if($('is-apply-to-pp'))$('is-apply-to-pp').hidden=true;
  if(location.hash!=='#crop')history.pushState(null,'','#crop');
  openMode();
 };
 if($('is-apply-to-rs'))$('is-apply-to-rs').onclick=async()=>{
  await $('is-apply-crop').onclick();
  $('is-apply-to-rs').hidden=true;
  if(location.hash!=='#resize')history.pushState(null,'','#resize');
  openMode();
  say('✓ Cropped! Ready to adjust BG, tone & exact KB.');
 };
 if($('is-rs-rotl'))$('is-rs-rotl').onclick=()=>{
  if(!mainImg)return;
  const out=transformBitmap(mainImg.bitmap,-90,1);
  mainImg={...mainImg,bitmap:out,w:out.width,h:out.height};aiMaskCache=null;
  $('is-w').value=out.width;$('is-h').value=out.height;
  clearResult();drawOverlayStage();say('↶ Rotated 90° left');
 };
 if($('is-rs-rotr'))$('is-rs-rotr').onclick=()=>{
  if(!mainImg)return;
  const out=transformBitmap(mainImg.bitmap,90,1);
  mainImg={...mainImg,bitmap:out,w:out.width,h:out.height};aiMaskCache=null;
  $('is-w').value=out.width;$('is-h').value=out.height;
  clearResult();drawOverlayStage();say('↷ Rotated 90° right');
 };
 if($('is-rs-fliph'))$('is-rs-fliph').onclick=()=>{
  if(!mainImg)return;
  const out=transformBitmap(mainImg.bitmap,0,-1);
  mainImg={...mainImg,bitmap:out,w:out.width,h:out.height};aiMaskCache=null;
  clearResult();drawOverlayStage();say('↔ Flipped horizontally');
 };

 // Crop & Edit controls
 $('is-apply-crop').onclick=async()=>{
  if(!mainImg)return;
  const hadBgReplace=chk('is-bg-replace');
  if(hadBgReplace&&aiMaskCache?.src!==mainImg.bitmap&&!aiFailed){
   try{await computeAiMask(mainImg.bitmap);}catch{}
  }

  const filtered=applyFilterCanvas(getBgReplacedSource(mainImg.bitmap),editState);
  const sx=Math.round(cropBox.x*filtered.width),sy=Math.round(cropBox.y*filtered.height);
  const sw=Math.max(10,Math.round(cropBox.w*filtered.width)),sh=Math.max(10,Math.round(cropBox.h*filtered.height));
  const out=makeCanvas(sw,sh);
  out.getContext('2d').drawImage(filtered,sx,sy,sw,sh,0,0,sw,sh);
  mainImg={...mainImg,bitmap:out,w:sw,h:sh};
  aiMaskCache=null;
  // Prevent double BG-removal flood-fill from wiping the cropped photo white after baking the BG
  if(hadBgReplace){
   $('is-bg-replace').checked=false;
   if($('is-bg-tol-wrap'))$('is-bg-tol-wrap').hidden=true;
  }
  editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
  cropBox={x:.05,y:.05,w:.9,h:.9};
  $('is-bri').value=$('is-con').value=$('is-sat').value=0;$('is-filter').value='original';
  $('is-w').value=sw;$('is-h').value=sh;
  record();clearResult();drawOverlayStage();say('Crop applied (ক্রপ হয়েছে)');
 };
 $('is-rot-l').onclick=()=>{editState.rot-=90;drawOverlayStage();};
 $('is-rot-r').onclick=()=>{editState.rot+=90;drawOverlayStage();};
 $('is-flip-h').onclick=()=>{editState.flipH*=-1;drawOverlayStage();};
 $('is-flip-v').onclick=()=>{editState.flipV*=-1;drawOverlayStage();};
 $('is-filter').onchange=()=>{editState.filter=val('is-filter');drawOverlayStage();};
 for(const [id,key] of [['is-bri','bri'],['is-con','con'],['is-sat','sat']]){
  $(id).oninput=()=>{editState[key]=num(id);drawOverlayStage();};
 }

 // Live BG swatches & replace toggle (uses AI segmentation with graceful offline fallback)
 markSwatch(val('is-bg'));
 all('[data-bg]').forEach(sw=>{
  sw.onclick=()=>{
   if(sw.dataset.bg==='transparent'){
    bgTransparent=true;
    $('is-fmt').value='image/png';
   }else{
    bgTransparent=false;
    $('is-bg').value=sw.dataset.bg;
   }
   markSwatch(val('is-bg'));
   $('is-bg-replace').checked=true;
   $('is-bg-tol-wrap').hidden=false;
   clearResult();ensureAiMaskAndRedraw();
  };
 });
 $('is-bg').oninput=()=>{bgTransparent=false;markSwatch(val('is-bg'));clearResult();updatePreview();};
 $('is-fit').onchange=()=>{clearResult();updatePreview();};
 $('is-copy-img').onclick=async()=>{
  if(!result||result.ext==='zip')return;
  try{
   let blob=result.blob;
   if(blob.type!=='image/png'){
    const img=await loadImage(result.file);
    blob=await new Promise(r=>img.bitmap.toBlob(r,'image/png'));
   }
   await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
   say('✓ Image copied! Paste anywhere with Ctrl+V.');
  }catch{say('Copy not supported here — use Download.');}
 };
 // Interactive Before / After split slider
 const setSplit=pct=>{
  const p=clamp(pct,0,100);
  $('is-split-range').value=p;
  $('is-split-before').style.clipPath=`inset(0 ${100-p}% 0 0)`;
  $('is-split-line').style.left=p+'%';
 };
 $('is-split-range').oninput=e=>setSplit(Number(e.target.value));
 const splitStage=$('is-split-stage');
 splitStage.onpointerdown=e=>{splitStage.setPointerCapture(e.pointerId);const r=splitStage.getBoundingClientRect();setSplit((e.clientX-r.left)/r.width*100);};
 splitStage.onpointermove=e=>{if(!splitStage.hasPointerCapture(e.pointerId))return;const r=splitStage.getBoundingClientRect();setSplit((e.clientX-r.left)/r.width*100);};
 window.addEventListener('keydown',e=>{
  if($('is-history').hidden||root.closest('.ks-browse')||clearDialog.open||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();$('is-undo').click();}
  else if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='y'||(e.shiftKey&&e.key.toLowerCase()==='z'))){e.preventDefault();$('is-redo').click();}
 });
 $('is-bg-replace').onchange=()=>{
  const on=chk('is-bg-replace');
  $('is-bg-tol-wrap').hidden=!on;
  clearResult();
  if(on)ensureAiMaskAndRedraw();else{say('');updatePreview();}
 };
 $('is-bg-tol').oninput=()=>{clearResult();updatePreview();};

 // Live redraw for Passport / Join / Sign / Blur / ID controls
 for(const id of ['is-pp-paper','is-pp-size','is-pp-count','is-pp-border-style','is-pp-border-col','is-join-dir','is-join-name','is-join-date','is-join-clean','is-sign-thresh','is-sign-ink','is-sign-thick','is-sign-kb','is-sign-trans','is-sign-trim','is-blur-style','is-blur-str','is-id-paper','is-id-layout','is-id-gray']){
  $(id).addEventListener('input',()=>{clearResult();updatePreview();});
  $(id).addEventListener('change',()=>{clearResult();updatePreview();});
 }
 $('is-blur-clear').onclick=()=>{blurRects=[];clearResult();drawOverlayStage();};

 // Pro Drag & Drop (box + whole page, no flicker, Files guard) + Ctrl+V Paste
 const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
 const dropBox=$('is-drop-single');
 let dragDepth=0;
 dropBox.ondragover=e=>{if(!hasFiles(e))return;e.preventDefault();dropBox.classList.add('drag');};
 dropBox.ondragleave=e=>{if(!dropBox.contains(e.relatedTarget))dropBox.classList.remove('drag');};
 dropBox.ondrop=e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth=0;dropBox.classList.remove('drag');activeSlot='main';handleFiles([...e.dataTransfer.files]);};
 window.addEventListener('dragenter',e=>{if(!hasFiles(e))return;dragDepth++;dropBox.classList.add('drag');});
 window.addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});
 window.addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth&&!e.relatedTarget)dropBox.classList.remove('drag');});
 window.addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth=0;dropBox.classList.remove('drag');handleFiles([...e.dataTransfer.files]);});
 window.addEventListener('paste',e=>{
  const t=e.target;
  if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  const files=[];
  for(const item of Array.from(e.clipboardData?.items||[])){
   if(item.kind!=='file')continue;
   const f=item.getAsFile();
   if(f&&(/^image\/(jpeg|png|webp)$/.test(f.type)||/\.(jpe?g|png|webp)$/i.test(f.name)))files.push(f);
  }
  if(files.length){e.preventDefault();handleFiles(files);}
 });

 // CamScanner-style camera dialog (front/back flip, flashlight/torch, fast scan modes & flash feedback)
 let camStream=null,camFacing='environment',camDeviceId='',camScanMode='photo';
 const camDlg=$('is-cam-dlg'),camVid=$('is-cam-video'),camTorch=$('is-cam-torch'),camMsg=t=>{$('is-cam-msg').textContent=t||'';};
 function stopCam(){
  camRequest++;
  if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null;}
  camVid.srcObject=null;$('is-cam-snap').disabled=true;
  if(camTorch){camTorch.hidden=true;camTorch.setAttribute('aria-pressed','false');}
 }
 // Use the same sRGB transform for the live viewfinder and captured pixels.
 const luma=[.299,.587,.114];
 const scanFilters={
  doc:{color:1.5,gray:-.16,offset:142-118*1.34},
  bw:{color:0,gray:255/47,offset:-105*255/47}
 };
 for(const [key,{color,gray,offset}] of Object.entries(scanFilters)){
  const rows=luma.map((_,i)=>[...luma.map((weight,j)=>weight*gray+(i===j?color:0)),0,offset/255]);
  $('scan-'+key).querySelector('feColorMatrix').setAttribute('values',[...rows.flat(),0,0,0,1,0].join(' '));
 }
 const scanModes={
  photo:()=>[languageText('Photo','ছবি','फ़ोटो'),languageText('Keep the original colors. Use for portraits and photos.','ছবি বা মুখের স্বাভাবিক রং রাখুন।','फ़ोटो और चेहरे के असली रंग रखें।')],
  doc:()=>[languageText('Document','রঙিন নথি','दस्तावेज़'),languageText('Boost contrast on forms and IDs while keeping color.','ফর্ম ও আইডির রং রেখে লেখা স্পষ্ট করুন।','फ़ॉर्म और आईडी के रंग रखते हुए लिखावट उभारें।')],
  bw:()=>[languageText('B&W','সাদাকালো','ब्लैक व्हाइट'),languageText('Make printed text stand out. Removes color.','ছাপা লেখা স্পষ্ট করুন। সব রং বাদ যাবে।','छपे अक्षर उभारें। रंग हट जाएँगे।')]
 };
 function selectScanMode(key){
  camScanMode=key;
  camVid.style.filter=key==='photo'?'none':'url(#scan-'+key+')';
  $('is-cam-help').textContent=scanModes[key]()[1];
  camDlg.querySelectorAll('[data-cmode]').forEach(btn=>{
   btn.textContent=scanModes[btn.dataset.cmode]()[0];
   btn.setAttribute('aria-pressed',String(btn.dataset.cmode===key));
  });
 }
 camDlg.querySelectorAll('[data-cmode]').forEach(btn=>btn.onclick=()=>selectScanMode(btn.dataset.cmode));
 const soundButton=$('is-cam-sound');
 let shutterAudio,camRequest=0;
 function setSound(on){
  soundButton.setAttribute('aria-pressed',String(on));
  soundButton.title=on?languageText('Mute shutter','ক্লিকের শব্দ বন্ধ করুন','शटर की आवाज़ बंद करें'):languageText('Enable shutter sound','ক্লিকের শব্দ চালু করুন','शटर की आवाज़ चालू करें');
 }
 soundButton.onclick=()=>{
  const on=soundButton.getAttribute('aria-pressed')!=='true';
  setSound(on);
  try{localStorage.setItem('kp-scan-sound',on?'on':'off');}catch{}
 };
 // A short mechanical shutter with separate opening and closing clicks.
 function shutterClick(){
  if(soundButton.getAttribute('aria-pressed')!=='true')return;
  try{
   const ctx=shutterAudio??=new (window.AudioContext||window.webkitAudioContext)();
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.17),ctx.sampleRate);
   const samples=buffer.getChannelData(0);
   for(const [delay,level,hz] of [[0,.34,1250],[.012,.13,2000],[.068,.43,780],[.081,.1,480]]){
    const start=Math.floor(delay*ctx.sampleRate);
    for(let i=start;i<samples.length;i++){
     const t=(i-start)/ctx.sampleRate;
     samples[i]+=level*Math.exp(-t*120)*(Math.random()*2-1+.4*Math.sin(2*Math.PI*hz*t));
    }
   }
   const source=ctx.createBufferSource();
   source.buffer=buffer;source.connect(ctx.destination);source.start();
  }catch{} // Silent devices can still capture.
 }

 async function startCam(opts={}){
  stopCam();
  const request=camRequest;
  $('is-cam-select').hidden=true;
  $('is-cam-flip').disabled=true;
  const media=navigator.mediaDevices;
  if(!window.isSecureContext||!media?.getUserMedia){
   camMsg(languageText('Use HTTPS to open the camera, or choose a photo from Gallery.','নিরাপদ সংযোগে খুলুন বা গ্যালারি থেকে ছবি নিন।','सुरक्षित कनेक्शन खोलें या गैलरी से फ़ोटो चुनें।'));
   return;
  }
  camMsg(languageText('Opening camera…','ক্যামেরা খুলছে…','कैमरा खुल रहा है…'));
  try{
   const videoConstraint=opts.deviceId?{deviceId:{exact:opts.deviceId}}:{facingMode:{ideal:camFacing}};
   const s=await media.getUserMedia({video:{...videoConstraint,width:{ideal:1920},height:{ideal:1080}},audio:false});
   if(request!==camRequest||!camDlg.open){s.getTracks().forEach(t=>t.stop());return;}
   camStream=s;camVid.srcObject=s;await camVid.play();
   if(request!==camRequest||!camDlg.open)return;
   $('is-cam-snap').disabled=false;
   $('is-cam-flip').disabled=false;
   camMsg('');
   const track=s.getVideoTracks()[0];
   if(camTorch){
    const caps=track.getCapabilities?track.getCapabilities():{};
    camTorch.hidden=!caps.torch;
    camTorch.setAttribute('aria-pressed','false');
   }
   camDeviceId=track.getSettings?.().deviceId||opts.deviceId||'';
   if(media.enumerateDevices){
    const cams=(await media.enumerateDevices().catch(()=>[])).filter(c=>c.kind==='videoinput'&&c.deviceId);
    if(request!==camRequest)return;
    $('is-cam-flip').disabled=cams.length===1;
    const sel=$('is-cam-select');
    sel.replaceChildren(...cams.map((c,i)=>new Option(c.label||'Camera '+(i+1),c.deviceId)));
    if(camDeviceId)sel.value=camDeviceId;
    sel.hidden=cams.length<2;
   }
  }catch{
   if(request!==camRequest)return;
   stopCam();
   camMsg(languageText('Allow camera access or choose a photo from Gallery.','ক্যামেরার অনুমতি দিন বা গ্যালারি থেকে ছবি নিন।','कैमरे की अनुमति दें या गैलरी से फ़ोटो चुनें।'));
  }
 }
 if(camTorch){
  camTorch.onclick=async()=>{
   const track=camStream?.getVideoTracks?.()[0];
   if(!track)return;
   const on=camTorch.getAttribute('aria-pressed')!=='true';
   try{
    await track.applyConstraints({advanced:[{torch:on}]});
    camTorch.setAttribute('aria-pressed',String(on));
    camMsg('');
   }catch{
    camTorch.hidden=true;
    camMsg('Flashlight unavailable on this camera.');
   }
  };
 }
 $('is-cam-btn').onclick=()=>{
  if(camDlg.open)return;
  activeSlot='main';
  selectScanMode('photo');
  let sound=true;
  try{sound=localStorage.getItem('kp-scan-sound')!=='off';}catch{}
  setSound(sound);
  $('is-cam-file').querySelector('span').textContent=languageText('Gallery','গ্যালারি','गैलरी');
  $('is-cam-flip').querySelector('span').textContent=languageText('Flip','ক্যামেরা বদল','कैमरा बदलें');
  $('is-cam-snap').setAttribute('aria-label',languageText('Capture photo','ছবি তুলুন','फ़ोटो लें'));
  camDlg.showModal();startCam();
 };
 $('is-cam-close').onclick=()=>camDlg.close();
 camDlg.onclose=stopCam;
 $('is-cam-flip').onclick=()=>{
  const sel=$('is-cam-select');
  if(!sel.hidden&&sel.options.length>1){
   const nextIdx=(sel.selectedIndex+1)%sel.options.length;
   sel.selectedIndex=nextIdx;startCam({deviceId:sel.value});
  }else{
   camFacing=camFacing==='environment'?'user':'environment';
   startCam();
  }
 };
 $('is-cam-select').onchange=e=>startCam({deviceId:e.target.value});
 function applyScanModeFilter(cvs,mode){
  if(mode==='photo')return;
  const {color,gray,offset}=scanFilters[mode];
  const ctx=cvs.getContext('2d'),im=ctx.getImageData(0,0,cvs.width,cvs.height),d=im.data;
  for(let i=0;i<d.length;i+=4){
   const base=(luma[0]*d[i]+luma[1]*d[i+1]+luma[2]*d[i+2])*gray+offset;
   d[i]=color*d[i]+base;d[i+1]=color*d[i+1]+base;d[i+2]=color*d[i+2]+base;
  }
  ctx.putImageData(im,0,0);
 }
 async function prepareScan(snap,key){
  applyScanModeFilter(snap,key);
  const blob=await new Promise(resolve=>snap.toBlob(resolve,'image/jpeg',.95));
  if(!blob)throw new Error('Capture failed');
  return new File([blob],'scan-'+key+'.jpg',{type:'image/jpeg'});
 }
 $('is-cam-snap').onclick=async()=>{
  if(!camVid.videoWidth||!camStream||$('is-cam-snap').disabled)return;
  const request=camRequest,key=camScanMode;
  $('is-cam-snap').disabled=true;
  try{
   const snap=makeCanvas(camVid.videoWidth,camVid.videoHeight);
   snap.getContext('2d').drawImage(camVid,0,0);
   shutterClick();
   try{navigator.vibrate?.(25);}catch{}
   const fl=$('is-cam-flash');
   fl.classList.remove('pop');void fl.offsetWidth;fl.classList.add('pop');
   await nextPaint();
   const file=await prepareScan(snap,key);
   if(request!==camRequest||!camDlg.open)return;
   camDlg.close();
   await handleFiles([file]);
  }catch{
   if(request!==camRequest)return;
   $('is-cam-snap').disabled=false;
   camMsg(languageText('Capture failed. Try again.','ছবি তোলা যায়নি। আবার চেষ্টা করুন।','फ़ोटो नहीं ली जा सकी। फिर कोशिश करें।'));
  }
 };
 $('is-cam-file').onclick=()=>$('is-cam-fallback').click();
 $('is-cam-fallback').onchange=async e=>{
  const file=e.target.files[0],key=camScanMode;e.target.value='';
  if(!file)return;
  stopCam();camDlg.close();
  try{
   const photo=key==='photo'?file:await prepareScan((await loadImage(file)).bitmap,key);
   await handleFiles([photo]);
  }catch{say(languageText('Could not read this image.','ছবিটি খোলা যায়নি।','तस्वीर नहीं खुली।'));}
 };


  $('is-pp-paper').addEventListener('change',updatePassportInfo);
  $('is-pp-size').addEventListener('change',updatePassportInfo);
  $('is-pp-count').addEventListener('input',updatePassportInfo);
  function updateSliderBadges(){
   const fmtSigned=v=>(Number(v)>0?'+':'')+v;
   if($('v-bri'))$('v-bri').textContent=fmtSigned($('is-pp-bri').value);
   if($('v-con'))$('v-con').textContent=fmtSigned($('is-pp-con').value);
   if($('v-warm'))$('v-warm').textContent=$('is-pp-warm').value;
   if($('v-sat'))$('v-sat').textContent=fmtSigned($('is-pp-sat').value);
   if($('v-sharp'))$('v-sharp').textContent=$('is-pp-sharp').value+'%';
   if($('v-zoom'))$('v-zoom').textContent=Number($('is-pp-zoom').value).toFixed(2)+'×';
  }
  for(const id of ['is-pp-zoom','is-pp-pos-x','is-pp-pos','is-pp-bri','is-pp-con','is-pp-warm','is-pp-sat','is-pp-sharp','is-pp-label','is-pp-shop','is-id-bri','is-id-con']){
   $(id).addEventListener('input',()=>{updateSliderBadges();clearResult();updatePreview();});
  }
  updateSliderBadges();
  $('is-pp-footer').addEventListener('change',()=>{clearResult();updatePreview();});
  try{
   const savedShop=localStorage.getItem('kp_photo_studio_name');
   if(savedShop&&$('is-pp-shop'))$('is-pp-shop').value=savedShop;
   $('is-pp-shop').addEventListener('input',()=>{try{localStorage.setItem('kp_photo_studio_name',$('is-pp-shop').value);}catch{}});
  }catch{}
  $('is-pp-border-style').addEventListener('change',()=>{clearResult();updatePreview();});
  $('is-pp-p2').onchange=async e=>{
   const f=e.target.files?.[0];e.target.value='';
   if(!f)return;
   try{
    saveActivePpProfile();
    ppSecondImg=await loadImage(f);
    $('is-pp-p2-rm').hidden=false;
    $('is-pp-person-switch').hidden=false;record();
    clearResult();updatePreview();
    say('✓ 2nd person added! Switch Person 1 / Person 2 to adjust separately.');
   }catch(err){say(err.message);}
  };
  $('is-pp-p2-rm').onclick=()=>{
   ppSecondImg=null;ppProfiles[2]=defaultPpProfile();
   $('is-pp-p2-rm').hidden=true;$('is-pp-person-switch').hidden=true;
   loadActivePpProfile(1);updateSliderBadges();
   clearResult();updatePreview();
  };
  all('[data-pp-person]').forEach(b=>b.onclick=()=>{
   saveActivePpProfile();
   loadActivePpProfile(Number(b.dataset.ppPerson));
   updateSliderBadges();
   clearResult();
  });
  all('[data-join-preset]').forEach(b=>b.onclick=()=>{
   const [dir,kb]=b.dataset.joinPreset.split(',');
   $('is-join-dir').value=dir;$('is-join-kb').value=kb;
   clearResult();updatePreview();say(`Preset applied: ${b.textContent}`);
  });
  $('is-id-enhance').onclick=()=>{
   $('is-id-bri').value=14;$('is-id-con').value=24;
   clearResult();updatePreview();say('🪄 Card scan enhanced (Bright +14, Contrast +24)');
  };
  $('is-id-reset').onclick=()=>{
   $('is-id-bri').value=0;$('is-id-con').value=0;$('is-id-gray').checked=false;
   clearResult();updatePreview();say('ID card adjustments reset');
  };
  all('[data-sign-preset]').forEach(b=>b.onclick=()=>{
   const [kb,ink,thick]=b.dataset.signPreset.split(',');
   $('is-sign-kb').value=kb;$('is-sign-ink').value=ink;$('is-sign-thick').value=thick;
   $('is-sign-trans').checked=false;$('is-sign-trim').checked=true;
   clearResult();updatePreview();say(`✓ Pure White Sign preset: ${b.textContent}`);
  });
  $('is-sign-thresh').addEventListener('input',()=>{if($('v-sign-th'))$('v-sign-th').textContent=$('is-sign-thresh').value;});
  window.addEventListener('keydown',e=>{
   if(!result||$('is-result').hidden)return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'){e.preventDefault();$('is-print').click();}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('is-dl').click();}
  });
  const PP_LOOKS={
   natural:{bri:0,con:0,warm:0,sat:0},
   passport:{bri:8,con:12,warm:-6,sat:2},
   glow:{bri:12,con:14,warm:8,sat:12},
   skin:{bri:18,con:8,warm:5,sat:8},
   vivid:{bri:6,con:22,warm:4,sat:24},
   warm:{bri:14,con:8,warm:18,sat:10},
   cool:{bri:10,con:16,warm:-12,sat:-4},
   bw:{bri:8,con:28,warm:0,sat:0}
  };
  const setPpLook=k=>{
   const p=PP_LOOKS[k]||PP_LOOKS.natural;
   $('is-pp-bri').value=p.bri;$('is-pp-con').value=p.con;$('is-pp-warm').value=p.warm;$('is-pp-sat').value=p.sat;
   updateSliderBadges();
   all('[data-pp-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppLook===k)));
   clearResult();updatePreview();
  };
  all('[data-pp-look]').forEach(b=>b.onclick=()=>setPpLook(b.dataset.ppLook));
  $('is-tone-reset').onclick=()=>{
   $('is-pp-sharp').value=0;
   setPpLook('natural');say('Tone & sharpness reset');
  };
  $('is-add-today').onclick=()=>{
   const d=new Date(),dt=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
   const cur=$('is-pp-label').value.trim();
   $('is-pp-label').value=cur?(cur.includes(dt)?cur:`${cur} · ${dt}`):dt;
   clearResult();updatePreview();
  };
  if($('is-hd-restore'))$('is-hd-restore').onclick=()=>{
   if(!mainImg)return say('Upload a photo first (আগে ছবি বাছুন)');
   const btn=$('is-hd-restore'),orig=btn.textContent;
   btn.disabled=true;btn.textContent='Restoring…';
   requestAnimationFrame(()=>{
    try{

     const src=mainImg.bitmap;
     const sw=src.width,sh=src.height,maxSide=Math.max(sw,sh);
     // 1. Smart 2x upscale for low-res webcam / WhatsApp photos (cap at 1600px)
     const upScale=maxSide<900?Math.min(2,1600/maxSide):Math.min(1,1600/maxSide);
     const w=Math.max(1,Math.round(sw*upScale)),h=Math.max(1,Math.round(sh*upScale));
     const work=makeCanvas(w,h),wx=work.getContext('2d');
     wx.imageSmoothingEnabled=true;wx.imageSmoothingQuality='high';
     wx.drawImage(src,0,0,w,h);
     const img=wx.getImageData(0,0,w,h),d=img.data;
     // 2. Measure center-weighted (face region) luminance & RGB means for auto white-balance + shadow lift
     let sum=0,rSum=0,gSum=0,bSum=0,cnt=0;
     const x0=Math.round(w*0.24),x1=Math.round(w*0.76),y0=Math.round(h*0.16),y1=Math.round(h*0.74);
     const step=Math.max(1,Math.floor(Math.max(w,h)/200));
     for(let y=y0;y<y1;y+=step){
      for(let x=x0;x<x1;x+=step){
       const p=(y*w+x)*4;
       rSum+=d[p];gSum+=d[p+1];bSum+=d[p+2];
       sum+=0.299*d[p]+0.587*d[p+1]+0.114*d[p+2];cnt++;
      }
     }
     const faceLum=cnt?sum/cnt:128;
     const rAvg=cnt?rSum/cnt:128,gAvg=cnt?gSum/cnt:128,bAvg=cnt?bSum/cnt:128;
     const grayAvg=(rAvg+gAvg+bAvg)/3||128;
     // Gentle clamped auto white-balance removes yellow/green/blue webcam color casts
     const rGain=clamp(grayAvg/(rAvg||1),0.90,1.12);
     const gGain=clamp(grayAvg/(gAvg||1),0.90,1.10);
     const bGain=clamp(grayAvg/(bAvg||1),0.90,1.12);
     // Adaptive gamma lifts dark faces strongly while highlight roll-off protects bright white BG
     const gamma=faceLum<82?0.58:faceLum<112?0.70:faceLum<142?0.83:faceLum>202?1.08:0.92;
     const lut=new Uint8Array(256);
     for(let i=0;i<256;i++){
      let v=Math.pow(i/255,gamma);
      // Crisp portrait S-curve micro-contrast
      v=v+(0.11*(v-0.5)*(1-Math.abs(v-0.5)*2));
      lut[i]=clamp(Math.round(v*255),0,255);
     }
     // 3. Apply tone LUT + clamped auto white-balance + subtle vibrance lift
     for(let i=0;i<d.length;i+=4){
      let r=lut[d[i]]*rGain,g=lut[d[i+1]]*gGain,b=lut[d[i+2]]*bGain;
      const lum=0.299*r+0.587*g+0.114*b;
      const vib=1.10;
      r=lum+(r-lum)*vib;g=lum+(g-lum)*vib;b=lum+(b-lum)*vib;
      d[i]=clamp(Math.round(r),0,255);
      d[i+1]=clamp(Math.round(g),0,255);
      d[i+2]=clamp(Math.round(b),0,255);
     }
     // 4. 8-neighbor edge-preserving bilateral-style denoise (smooths skin & JPEG grain, keeps eyes/hair crisp)
     const copy=new Uint8ClampedArray(d);
     const tol=32*3;
     for(let y=1;y<h-1;y++){
      for(let x=1;x<w-1;x++){
       const p=(y*w+x)*4;
       const cr=copy[p],cg=copy[p+1],cb=copy[p+2];
       let sr=cr*3,sg=cg*3,sb=cb*3,wt=3;
       const o=w*4;
       const nbs=[p-4,p+4,p-o,p+o,p-o-4,p-o+4,p+o-4,p+o+4];
       for(let k=0;k<8;k++){
        const q=nbs[k];
        const diff=Math.abs(copy[q]-cr)+Math.abs(copy[q+1]-cg)+Math.abs(copy[q+2]-cb);
        if(diff<tol){const kw=k<4?1.0:0.65;sr+=copy[q]*kw;sg+=copy[q+1]*kw;sb+=copy[q+2]*kw;wt+=kw;}
       }
       d[p]=sr/wt;d[p+1]=sg/wt;d[p+2]=sb/wt;
      }
     }
     wx.putImageData(img,0,0);
     // 5. Crisp studio unsharp clarity pass (makes eyes, eyebrows, hair & beard pop)
     const prevMask=aiMaskCache?.src===mainImg.bitmap?aiMaskCache.mask:null;
     const sharpOut=sharpenCanvas(work,75);
     mainImg={...mainImg,bitmap:sharpOut,w:sharpOut.width,h:sharpOut.height};
     // Keep exact same AI mask (framing is unchanged!) so BG Replace never wipes the photo white
     aiMaskCache=prevMask?{src:sharpOut,mask:prevMask}:null;
     $('is-w').value=sharpOut.width;$('is-h').value=sharpOut.height;
     $('is-pp-bri').value=0;$('is-pp-con').value=5;$('is-pp-warm').value=4;$('is-pp-sat').value=6;$('is-pp-sharp').value=15;
     updateSliderBadges();record();clearResult();drawOverlayStage();
     if(chk('is-bg-replace')&&!aiMaskCache&&!aiFailed)ensureAiMaskAndRedraw();
     say(`✨ Studio HD Restore done (${sw}×${sh} → ${sharpOut.width}×${sharpOut.height}px: WB, face lift, smooth skin & HD sharp)! Tap ↶ Undo to compare.`);
    }catch(e){
     say('HD Restore failed — try 🪄 Auto Enhance.');
    }finally{
     btn.disabled=false;btn.textContent=orig;
    }
   });
  };
  $('is-smart-enhance').onclick=()=>{
   if(!mainImg)return say('Upload a photo first (আগে ছবি বাছুন)');
   // Fast 96×96 luminance & contrast analysis directly in browser (<2ms)
   const t=makeCanvas(96,96),tx=t.getContext('2d');
   tx.drawImage(mainImg.bitmap,0,0,96,96);
   const data=tx.getImageData(0,0,96,96).data;
   let sum=0,sumSq=0;const n=data.length/4;
   for(let i=0;i<data.length;i+=4){
    const lum=0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];
    sum+=lum;sumSq+=lum*lum;
   }
   const mean=sum/n,std=Math.sqrt(Math.max(0,sumSq/n-mean*mean));
   let bri=0,con=12,warm=6,sat=10,sharp=25;
   if(mean<95)bri=Math.min(30,Math.round((135-mean)*0.42));
   else if(mean<125)bri=Math.round((138-mean)*0.32);
   else if(mean>195)bri=Math.max(-18,Math.round((170-mean)*0.35));
   else bri=6;
   if(std<42){con=22;sat=14;sharp=30;}
   else if(std>75){con=6;sat=6;sharp=20;}
   $('is-pp-bri').value=clamp(bri,-40,50);
   $('is-pp-con').value=clamp(con,-30,60);
   $('is-pp-warm').value=warm;
   $('is-pp-sat').value=clamp(sat,-40,50);
   $('is-pp-sharp').value=sharp;
   updateSliderBadges();
   all('[data-pp-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppLook==='glow')));
   clearResult();updatePreview();
   say(`🪄 Smart Enhance applied (Bright ${bri>=0?'+':''}${bri}, Contrast +${con}, Sharp +${sharp})`);
  };
  $('is-pp-reset').onclick=()=>{
   $('is-pp-zoom').value=1;$('is-pp-pos-x').value=50;$('is-pp-pos').value=25;
   updateSliderBadges();clearResult();updatePreview();say('Face position reset');
  };
  $('is-pp-go-crop').onclick=()=>{
   navigate('crop');
   $('is-crop-ratio').value=val('is-pp-size')==='us'?'1':'0.777';
   cropBox=applyAspectToBox({x:.1,y:.05,w:.8,h:.9},'se');
   $('is-apply-to-pp').hidden=false;
   scheduleCropPaint();
   say('Exact Passport ratio locked! Drag box & tap "Apply & Print Passport →"');
  };
  $('is-apply-to-pp').onclick=async()=>{
   await $('is-apply-crop').onclick();
   $('is-apply-to-pp').hidden=true;
   if($('is-pp-zoom'))$('is-pp-zoom').value=1;
   if($('is-pp-pos-x'))$('is-pp-pos-x').value=50;
   if($('is-pp-pos'))$('is-pp-pos').value=25;
   record();navigate('passport');
   say('✓ Exact Passport crop applied — ready to print!');
  };
  updatePassportInfo();
  const checkScanHash=()=>{
   if(location.hash==='#scan'&&$('is-cam-btn')){
    setTimeout(()=>{try{$('is-cam-btn').click();}catch{}},120);
   }
  };
  window.addEventListener('hashchange',()=>{openMode();checkScanHash();});
 window.addEventListener('pagehide',e=>{stopCam();if(!e.persisted)clearResult();});
 openMode();
 checkScanHash();
 // Auto-apply ?preset=<index>&kb=<target> when launched from Form Studio
 try{
  const sp=new URLSearchParams(location.search);
  const pIdx=sp.get('preset'),kbVal=sp.get('kb');
  if(pIdx!=null&&PRESETS[Number(pIdx)]){
   const btn=root.querySelector(`[data-preset="${Number(pIdx)}"]`);
   if(btn)btn.click();
  }
  if(kbVal&&Number(kbVal)>0){
   $('is-kb').value=Number(kbVal);
   if($('is-sign-kb'))$('is-sign-kb').value=Number(kbVal);
  }
 }catch{}
})();
