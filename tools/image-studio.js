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
  batch:['Batch ZIP','একাধিক ছবি','Batch Resize & Convert (একসাথে ZIP)','Convert or resize many photos at once and download as ZIP.','Convert & ZIP (ZIP তৈরি করুন)','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']
 };
 const KEYS=Object.keys(MODES);

 const PRESETS=[
  {label:'Custom',w:0,h:0,kb:50,bgTip:''},
  {label:'SSC / Govt (45 KB)',w:413,h:531,kb:45,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG (#fff) for SSC / Govt acceptance.'},
  {label:'Signature (18 KB)',w:472,h:236,kb:18,bg:'#ffffff',bgTip:'✓ Recommended: Pure White paper BG for signatures.'},
  {label:'UPSC (90 KB)',w:350,h:350,kb:90,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG for UPSC forms.'},
  {label:'PAN Photo (20 KB)',w:213,h:213,kb:20,bg:'#ffffff',bgTip:'✓ Recommended: White BG (no shadows) for PAN Card.'},
  {label:'PAN Sign (10 KB)',w:400,h:200,kb:10,bg:'#ffffff',bgTip:'✓ Recommended: Pure White BG for PAN signature.'},
  {label:'Passport (180 KB)',w:600,h:600,kb:180,bg:'#ffffff',bgTip:'✓ Recommended: Plain White / Off-White BG for Passport.'},
  {label:'College (50 KB)',w:300,h:360,kb:50,bg:'#ffffff',bgTip:'✓ Recommended: Light / White BG for college admissions.'},
  {label:'NEET / JEE (100 KB)',w:413,h:531,kb:100,bg:'#ffffff',bgTip:'✓ Recommended: Plain White BG with clear face for NEET/JEE.'}
 ];

 let mode='resize';
 let mainImg=null;      // {file, bitmap, origBitmap, name, w, h}
 let secondImg=null;    // used for Photo+Sign (signature) & ID Card (back)
 let batchItems=[];     // [{file, bitmap, url, name}]
 let result=null;       // {blob, file, url, w, h, origBytes, ext}
 let cropBox={x:.08,y:.08,w:.84,h:.84};
 let cropDrag=null;
 let blurRects=[];      // [{x,y,w,h}] in normalized [0..1]
 let blurDrag=null;
 let activeSlot='main'; // 'main' | 'second'
 let ratioLock=true;
 let editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
 let aiSegmenterPromise=null,aiMaskCache=null,aiFailed=false,aiBusy=false;
 let bgTransparent=false;
 let histPast=[],histFuture=[];

 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const mkBtn=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;};
 const fmt=n=>n>=1e6?(n/1e6).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' KB':n+' B';
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const say=t=>{$('is-notice').textContent=t||'';if(t)$('is-notice').scrollIntoView({block:'nearest'});};
 const val=id=>$(id).value;
 const num=id=>Number($(id).value);
 const chk=id=>$(id).checked;
 const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};

 function icon(key){
  const [name,bn,,,,path]=MODES[key]||['More','আরও',,,, 'M4 12h1m6 0h1m6 0h1'];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
 }

 function clearResult(){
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
  mode=currentMode();clearResult();say('');
  $('is-more-tools').hidden=true;$('is-more').setAttribute('aria-expanded','false');
  $('is-more').innerHTML=icon(KEYS.indexOf(mode)>2?mode:'more').replace('<span>',' ▾<span>');
  $('is-more').setAttribute('aria-pressed',String(KEYS.indexOf(mode)>2));
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=!s.dataset.sec.split(' ').includes(mode));
  $('is-title').textContent=MODES[mode][2];
  $('is-hint').textContent=MODES[mode][3];
  $('is-build').textContent=MODES[mode][4];

  const dual=mode==='join'||mode==='idcard';
  $('is-drop-single').hidden=dual;
  $('is-drop-dual').hidden=!dual;
  $('is-batch-box').hidden=mode!=='batch'||!batchItems.length;
  $('is-stage-box').hidden=mode==='batch'||!mainImg;
  if(mode==='join'){
   $('is-slot1-title').textContent='① Passport Photo (ছবি)';
   $('is-slot2-title').textContent='② Signature Image (স্বাক্ষর)';
  }else if(mode==='idcard'){
   $('is-slot1-title').textContent='① Card Front (সামনের দিক)';
   $('is-slot2-title').textContent='② Card Back (পেছনের দিক)';
  }
  const hasContent=mode==='batch'?batchItems.length>0:!!mainImg;
  $('is-desk').classList.toggle('active',hasContent);
  $('is-options').hidden=!hasContent;
  $('is-drop-single').classList.toggle('compact',hasContent);
  $('is-count').hidden=!hasContent;
  $('is-fresh').hidden=!hasContent;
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
    for(const f of files){
     try{
      const loaded=await loadImage(f);
      const thumb=URL.createObjectURL(f);
      batchItems.push({...loaded,url:thumb});
     }catch{}
    }
    renderBatch();
    openMode();
    return;
   }
   const loaded=await loadImage(files[0]);
   if(activeSlot==='second'){
    secondImg=loaded;
    renderDualThumbs();
   }else{
    mainImg=loaded;
    aiMaskCache=null;
    editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
    cropBox={x:.08,y:.08,w:.84,h:.84};
    blurRects=[];
    $('is-w').value=loaded.w;
    $('is-h').value=loaded.h;
    $('is-unit').value='px';
    $('is-filename').value=(loaded.name.replace(/\.[^.]+$/,'')||'image')+'-studio';
    if(mode==='join'||mode==='idcard')renderDualThumbs();
   }
   activeSlot='main';
   openMode();
  }catch(e){say(e.message||'Could not load image.');}
 }

 function renderDualThumbs(){
  const s1=$('is-slot1-prev'),s2=$('is-slot2-prev');
  if(mainImg){s1.src=mainImg.bitmap.toDataURL('image/jpeg',.7);s1.hidden=false;}else s1.hidden=true;
  if(secondImg){s2.src=secondImg.bitmap.toDataURL('image/jpeg',.7);s2.hidden=false;}else s2.hidden=true;
 }

 function renderBatch(){
  const grid=$('is-batch-grid');grid.replaceChildren();
  batchItems.forEach((item,i)=>{
   const card=el('div',null,'is-batch-card');
   const im=el('img');im.src=item.url;im.alt=item.name;
   const nm=el('strong',item.name);nm.title=item.name;
   const info=el('small',`${item.w}×${item.h} · ${fmt(item.size)}`);
   const rm=mkBtn('Remove ×',()=>{URL.revokeObjectURL(item.url);batchItems.splice(i,1);renderBatch();openMode();},'is-chip');
   card.append(im,nm,info,rm);grid.append(card);
  });
  $('is-count').textContent=`${batchItems.length} images`;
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
  ctx.drawImage(src,0,0);
  // Adaptive local paper-brightness map removes uneven phone shadows & yellow tints.
  const bgScale=Math.min(1,64/Math.max(w,h));
  const bw=Math.max(8,Math.round(w*bgScale)),bh=Math.max(8,Math.round(h*bgScale));
  const small=makeCanvas(bw,bh),sctx=small.getContext('2d');
  sctx.filter='blur(3px)';
  sctx.drawImage(src,0,0,bw,bh);
  const bgMap=makeCanvas(w,h),bctx=bgMap.getContext('2d');
  bctx.drawImage(small,0,0,w,h);
  const bgData=bctx.getImageData(0,0,w,h).data;

  const id=ctx.getImageData(0,0,w,h),d=id.data;
  const cutoff=clamp(thresh/255,.35,.95);
  let minX=w,minY=h,maxX=0,maxY=0;
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const localBg=Math.max(40,.299*bgData[i]+.587*bgData[i+1]+.114*bgData[i+2]);
    // Normalized brightness relative to surrounding paper (1.0 = paper white)
    const ratio=lum/localBg;
    const isInk=ratio<cutoff||(lum<thresh-45);
    if(isInk){
     const strength=clamp((cutoff-ratio)/.28+.25,0,1);
     const alpha=clamp(Math.round(strength*255),110,255);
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

 function buildPassportSheet(src){
  const paper=val('is-pp-paper'),size=val('is-pp-size'),copies=clamp(num('is-pp-count')||8,1,30);
  const sheetW=paper==='A4'?2480:1800,sheetH=paper==='A4'?3508:1200; // 300 DPI
  const cellW=size==='us'?600:413,cellH=size==='us'?600:531;
  const gap=28,pad=44;
  const out=makeCanvas(sheetW,sheetH),ctx=out.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sheetW,sheetH);
  const cols=Math.max(1,Math.floor((sheetW-pad*2+gap)/(cellW+gap)));
  const rows=Math.max(1,Math.floor((sheetH-pad*2+gap)/(cellH+gap)));
  const maxFit=cols*rows,total=Math.min(copies,maxFit);
  const usedCols=Math.min(cols,total),usedRows=Math.ceil(total/cols);
  const startX=Math.round((sheetW-(usedCols*cellW+(usedCols-1)*gap))/2);
  const startY=Math.round((sheetH-(usedRows*cellH+(usedRows-1)*gap))/2);
  const drawBorder=chk('is-pp-border');
  let placed=0;
  for(let r=0;r<usedRows;r++){
   for(let c=0;c<cols&&placed<total;c++){
    const x=startX+c*(cellW+gap),y=startY+r*(cellH+gap);
    // Cover-crop photo into passport aspect ratio
    const sr=src.width/src.height,dr=cellW/cellH;
    let sx=0,sy=0,sw=src.width,sh=src.height;
    if(sr>dr){sw=src.height*dr;sx=(src.width-sw)/2;}else{sh=src.width/dr;sy=(src.height-sh)/2;}
    ctx.drawImage(src,sx,sy,sw,sh,x,y,cellW,cellH);
    if(drawBorder){ctx.strokeStyle='#333';ctx.lineWidth=2;ctx.strokeRect(x,y,cellW,cellH);}
    placed++;
   }
  }
  return out;
 }

 function buildJoinCanvas(photo,sign){
  const layout=val('is-join-dir'),labelText=val('is-join-name').trim(),dateText=val('is-join-date').trim();
  const strip=(labelText||dateText)?74:0;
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
  const sheetW=paper==='A4'?2480:1800,sheetH=paper==='A4'?3508:1200;
  const cw=1011,ch=638; // 85.6 × 54 mm at 300 DPI
  const gap=64;
  const out=makeCanvas(sheetW,sheetH),ctx=out.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sheetW,sheetH);
  const drawCard=(im,x,y,label)=>{
   if(!im)return;
   ctx.save();
   if(mono)ctx.filter='grayscale(100%) contrast(112%)';
   const sr=im.width/im.height,dr=cw/ch;
   let sx=0,sy=0,sw=im.width,sh=im.height;
   if(sr>dr){sw=im.height*dr;sx=(im.width-sw)/2;}else{sh=im.width/dr;sy=(im.height-sh)/2;}
   ctx.drawImage(im,sx,sy,sw,sh,x,y,cw,ch);
   ctx.restore();
   ctx.strokeStyle='#334155';ctx.lineWidth=3;ctx.setLineDash([12,8]);ctx.strokeRect(x,y,cw,ch);ctx.setLineDash([]);
   ctx.fillStyle='#64748b';ctx.font='600 22px sans-serif';ctx.textAlign='center';ctx.fillText(label,x+cw/2,y+ch+30);
  };
  if(layout==='side'&&sheetW>=cw*2+gap+40){
   const sx=Math.round((sheetW-(cw*2+gap))/2),sy=Math.round((sheetH-ch)/2);
   drawCard(front,sx,sy,'FRONT');
   drawCard(back,sx+cw+gap,sy,'BACK');
  }else{
   const sx=Math.round((sheetW-cw)/2),sy=Math.round((sheetH-(ch*2+gap+40))/2);
   drawCard(front,sx,sy,'FRONT');
   drawCard(back,sx,sy+ch+gap+30,'BACK');
  }
  return out;
 }

 function drawOverlayStage(){
  const cv=$('is-canvas'),ctx=cv.getContext('2d');
  const stageInfo=$('is-stage-info');
  if(!mainImg||mode==='batch'){cv.width=1;cv.height=1;cv.classList.remove('interactive');return;}

  let renderSrc=mainImg.bitmap;
  if(mode==='resize'&&chk('is-bg-replace')){
   renderSrc=getBgReplacedSource(mainImg.bitmap);
  }else if(mode==='crop'){
   renderSrc=applyFilterCanvas(getBgReplacedSource(mainImg.bitmap),editState);
  }else if(mode==='sign'){
   renderSrc=buildSignatureCanvas(mainImg.bitmap);
  }else if(mode==='blur'){
   renderSrc=buildBlurCanvas(mainImg.bitmap);
  }else if(mode==='passport'){
   renderSrc=buildPassportSheet(mainImg.bitmap);
  }else if(mode==='join'){
   renderSrc=buildJoinCanvas(mainImg.bitmap,secondImg?.bitmap||null);
  }else if(mode==='idcard'){
   renderSrc=buildIdSheet(mainImg.bitmap,secondImg?.bitmap||null);
  }

  const maxD=1000,scale=Math.min(1,maxD/Math.max(renderSrc.width,renderSrc.height));
  cv.width=Math.max(1,Math.round(renderSrc.width*scale));
  cv.height=Math.max(1,Math.round(renderSrc.height*scale));
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.drawImage(renderSrc,0,0,cv.width,cv.height);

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
  cv.classList.toggle('interactive',mode==='crop'||mode==='blur');
  stageInfo.textContent=`${mainImg.w} × ${mainImg.h} px · ${fmt(mainImg.size)}`;
  $('is-count').textContent=`${mainImg.w}×${mainImg.h} · ${fmt(mainImg.size)}`;
 }

 function updatePreview(){
  if(mode==='batch')return;
  if(!mainImg)return;
  drawOverlayStage();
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

 async function computeAiMask(src){
  if(aiMaskCache?.src===src)return aiMaskCache.mask;
  const seg=await getAiSegmenter();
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
  aiMaskCache={src,mask:maskCanvas};
  return maskCanvas;
 }

 function compositeAiBackground(src,maskCanvas,hex,tolerance,transparent=false){
  const w=src.width,h=src.height;
  const out=makeCanvas(w,h),ctx=out.getContext('2d');
  // 1. Solid target background (skip when transparent PNG is chosen)
  if(!transparent){ctx.fillStyle=hex;ctx.fillRect(0,0,w,h);}
  // 2. Crisp feathered foreground mask (tolerance controls edge tightness)
  const fg=makeCanvas(w,h),fctx=fg.getContext('2d');
  fctx.drawImage(src,0,0,w,h);
  const mctx=makeCanvas(w,h).getContext('2d');
  mctx.filter=`blur(${clamp((tolerance-15)/45,0,2.2).toFixed(1)}px)`;
  mctx.drawImage(maskCanvas,0,0,w,h);
  fctx.globalCompositeOperation='destination-in';
  fctx.drawImage(mctx.canvas,0,0,w,h);
  // 3. Draw person cleanly over the new background
  ctx.drawImage(fg,0,0,w,h);
  return out;
 }

 async function ensureAiMaskAndRedraw(){
  if(!mainImg||!chk('is-bg-replace')||aiBusy)return;
  if(aiMaskCache?.src===mainImg.bitmap){drawOverlayStage();return;}
  if(aiFailed){drawOverlayStage();return;}
  aiBusy=true;
  say('Removing background with AI (একটু অপেক্ষা করুন)…');
  try{
   await computeAiMask(mainImg.bitmap);
   say('');
  }catch{
   say('AI offline — plain-color BG mode used (এক রঙের ব্যাকগ্রাউন্ডে সেরা).');
  }finally{
   aiBusy=false;
   drawOverlayStage();
  }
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
  for(let x=0;x<w;x++)push(x,0);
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

 function resizeForOutput(src){
  const source=getBgReplacedSource(src);
  const unit=val('is-unit');
  const tw=unitToPx(num('is-w')||source.width,unit);
  const th=unitToPx(num('is-h')||source.height,unit);
  const out=makeCanvas(clamp(tw,16,6000),clamp(th,16,6000));
  const ctx=out.getContext('2d');
  const useTransparent=bgTransparent&&chk('is-bg-replace');
  if(!useTransparent&&(val('is-fmt')==='image/jpeg'||chk('is-bg-replace'))){
   ctx.fillStyle=val('is-bg');ctx.fillRect(0,0,out.width,out.height);
  }
  const sr=source.width/source.height,dr=out.width/out.height;
  if(val('is-fit')==='fit'){
   const k=Math.min(out.width/source.width,out.height/source.height);
   const dw=source.width*k,dh=source.height*k;
   ctx.drawImage(source,(out.width-dw)/2,(out.height-dh)/2,dw,dh);
  }else if(Math.abs(sr-dr)<.01){
   ctx.drawImage(source,0,0,out.width,out.height);
  }else if(sr>dr){
   const sw=source.height*dr,sx=(source.width-sw)/2;
   ctx.drawImage(source,sx,0,sw,source.height,0,0,out.width,out.height);
  }else{
   const sh=source.width/dr,sy=(source.height-sh)*.35;
   ctx.drawImage(source,0,sy,source.width,sh,0,0,out.width,out.height);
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
   cv.width=Math.max(1,Math.round(src.width*scale));cv.height=Math.max(1,Math.round(src.height*scale));
   const snap=makeCanvas(cv.width,cv.height);
   snap.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
   cropFrameCanvas=snap;
   paintCropOverlayOnly();
  }else cropFrameCanvas=null;
 };
 cv.onpointerdown=e=>{
  if(!mainImg||!e.isPrimary)return;
  const [x,y]=cvNorm(e);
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
  if(mode==='crop'&&cropDrag){cropDrag=null;paintCropOverlayOnly();}
  if(mode==='blur'&&blurDrag){
   const [x,y]=cvNorm(e);
   const rw=Math.abs(x-blurDrag.x),rh=Math.abs(y-blurDrag.y);
   if(rw>.015&&rh>.015)blurRects.push({x:Math.min(x,blurDrag.x),y:Math.min(y,blurDrag.y),w:rw,h:rh});
   blurDrag=null;drawOverlayStage();
  }
 };
 $('is-crop-ratio').onchange=()=>{cropBox=applyAspectToBox(cropBox,'se');scheduleCropPaint();};

 /* ===== Build Output ===== */
 async function build(){
  say('');clearResult();
  if(mode==='batch'){
   if(!batchItems.length)return say('Add images first (আগে ছবি বাছুন)');
   if(!window.fflate?.zipSync)return say('ZIP helper not loaded. Refresh the page.');
   const mime=val('is-batch-fmt'),ext=mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
   const maxW=num('is-batch-w')||1600,kb=num('is-batch-kb')*1000;
   const files={};let totalOrig=0,totalOut=0;
   for(const [idx,it] of batchItems.entries()){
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
   showResult(blob,'zip',0,0,totalOrig,0);
   return;
  }

  if(!mainImg)return say('Upload an image first (আগে ছবি বাছুন)');
  let outCanvas,mime='image/jpeg',targetBytes=0;
  if(mode==='resize'){
   if(chk('is-bg-replace')&&aiMaskCache?.src!==mainImg.bitmap&&!aiFailed){
    try{await computeAiMask(mainImg.bitmap);}catch{}
   }
   outCanvas=resizeForOutput(mainImg.bitmap);
   mime=(bgTransparent&&chk('is-bg-replace'))?'image/png':val('is-fmt');
   targetBytes=num('is-kb')*1000;
  }else if(mode==='crop'){
   if(chk('is-bg-replace')&&aiMaskCache?.src!==mainImg.bitmap&&!aiFailed){
    try{await computeAiMask(mainImg.bitmap);}catch{}
   }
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
   outCanvas=buildSignatureCanvas(mainImg.bitmap);
   mime=chk('is-sign-trans')?'image/png':'image/jpeg';
   targetBytes=(num('is-sign-kb')||0)*1000;
  }else if(mode==='blur'){
   outCanvas=buildBlurCanvas(mainImg.bitmap);
   mime='image/jpeg';
  }else if(mode==='idcard'){
   outCanvas=buildIdSheet(mainImg.bitmap,secondImg?.bitmap||null);
   mime='image/jpeg';
  }

  const blob=await canvasToTargetBlob(outCanvas,mime,targetBytes,val('is-bg'));
  const ext=mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
  showResult(blob,ext,outCanvas.width,outCanvas.height,mainImg.size,targetBytes);
 }

 function showResult(blob,ext,w,h,origBytes,targetBytes){
  const rawName=(val('is-filename').trim()||'image-studio').replace(/[\\/:*?"<>|]/g,'-').replace(/\.(jpg|jpeg|png|webp|zip)$/i,'');
  const file=new File([blob],`${rawName}.${ext}`,{type:blob.type});
  const url=URL.createObjectURL(file);
  result={blob,file,url,w,h,origBytes,ext};

  $('is-res-title').textContent=`✓ ${file.name} · Ready (তৈরি হয়েছে)`;
  const saving=origBytes>file.size?` · ${Math.floor(100*(1-file.size/origBytes))}% smaller`:'';
  $('is-res-stats').textContent=`${w?`${w}×${h} px · `:''}Original ${fmt(origBytes)} → ${fmt(file.size)}${saving}`;

  if(targetBytes>0){
   $('is-limit').hidden=false;
   const ok=file.size<=targetBytes;
   $('is-limit').className=ok?'ok':'missed';
   $('is-limit').textContent=`Target ${fmt(targetBytes)} · ${ok?'✓ Within limit (সীমার মধ্যে)':'Above target — try smaller width/height'} · ${file.size.toLocaleString()} bytes`;
  }else $('is-limit').hidden=true;

  $('is-dl').href=url;$('is-dl').download=file.name;
  const isImg=ext!=='zip';
  $('is-compare').hidden=!isImg||!mainImg;
  if(isImg&&mainImg){
   $('is-cmp-orig').src=mainImg.bitmap.toDataURL('image/jpeg',.75);
   $('is-cmp-out').src=url;
  }
  try{$('is-share').hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));}catch{$('is-share').hidden=true;}
  $('is-next').replaceChildren();
  if(isImg){
   for(const k of ['resize','crop','passport','sign','blur'].filter(x=>x!==mode)){
    $('is-next').append(mkBtn(`${MODES[k][0]} (${MODES[k][1]})`,async()=>{
     const loaded=await loadImage(result.file);
     mainImg=loaded;blurRects=[];editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
     navigate(k);
    },'is-chip'));
   }
  }
  $('is-result').hidden=false;
  $('is-result').scrollIntoView({block:'nearest'});
 }

 /* ===== Wire controls ===== */
 buildTabs();
 buildPresets();

 $('is-choose').onclick=()=>{activeSlot='main';$('is-file').click();};
 $('is-drop-single').onclick=e=>{if(!e.target.closest('button,input')){activeSlot='main';$('is-file').click();}};
 $('is-slot1').onclick=()=>{activeSlot='main';$('is-file').click();};
 $('is-slot2').onclick=()=>{activeSlot='second';$('is-file').click();};
 $('is-file').onchange=e=>{const fs=[...e.target.files];e.target.value='';handleFiles(fs);};
 $('is-batch-clear').onclick=()=>{batchItems.forEach(x=>URL.revokeObjectURL(x.url));batchItems=[];renderBatch();openMode();};
 $('is-build').onclick=build;
 $('is-share').onclick=async()=>{try{await navigator.share({files:[result.file]});}catch{say('Download the file and share manually.');}};
 $('is-print').onclick=()=>{if(!result)return;const tab=window.open(result.url,'_blank');if(tab){tab.opener=null;tab.addEventListener('load',()=>{try{tab.print();}catch{}},{once:true});}};
 $('is-fresh').onclick=()=>{
  mainImg=null;secondImg=null;aiMaskCache=null;bgTransparent=false;histPast=[];histFuture=[];updateUndoUI();
  batchItems.forEach(x=>URL.revokeObjectURL(x.url));batchItems=[];blurRects=[];
  $('is-bg-replace').checked=false;$('is-bg-tol-wrap').hidden=true;$('is-bg-tol').value=36;$('is-bg').value='#ffffff';$('is-bg-tip').hidden=true;markSwatch('#ffffff');
  clearResult();renderBatch();openMode();
 };

 // Aspect lock on width/height
 $('is-lock').onchange=()=>{ratioLock=chk('is-lock');};
 $('is-w').oninput=()=>{if(ratioLock&&mainImg&&val('is-unit')==='px')$('is-h').value=Math.max(1,Math.round(num('is-w')*mainImg.h/mainImg.w));clearResult();};
 $('is-h').oninput=()=>{if(ratioLock&&mainImg&&val('is-unit')==='px')$('is-w').value=Math.max(1,Math.round(num('is-h')*mainImg.w/mainImg.h));clearResult();};

 function updateUndoUI(){
  $('is-undo').disabled=!histPast.length;
  $('is-redo').disabled=!histFuture.length;
 }
 function pushHistory(){
  if(!mainImg)return;
  histPast.push({bitmap:mainImg.bitmap,w:mainImg.w,h:mainImg.h});
  if(histPast.length>15)histPast.shift();
  histFuture=[];
  updateUndoUI();
 }
 $('is-undo').onclick=()=>{
  if(!histPast.length||!mainImg)return;
  histFuture.push({bitmap:mainImg.bitmap,w:mainImg.w,h:mainImg.h});
  const prev=histPast.pop();
  mainImg={...mainImg,...prev};aiMaskCache=null;
  $('is-w').value=prev.w;$('is-h').value=prev.h;
  updateUndoUI();clearResult();drawOverlayStage();
 };
 $('is-redo').onclick=()=>{
  if(!histFuture.length||!mainImg)return;
  histPast.push({bitmap:mainImg.bitmap,w:mainImg.w,h:mainImg.h});
  const next=histFuture.pop();
  mainImg={...mainImg,...next};aiMaskCache=null;
  $('is-w').value=next.w;$('is-h').value=next.h;
  updateUndoUI();clearResult();drawOverlayStage();
 };

 // Crop & Edit controls
 $('is-apply-crop').onclick=async()=>{
  if(!mainImg)return;
  if(chk('is-bg-replace')&&aiMaskCache?.src!==mainImg.bitmap&&!aiFailed){
   try{await computeAiMask(mainImg.bitmap);}catch{}
  }
  pushHistory();
  const filtered=applyFilterCanvas(getBgReplacedSource(mainImg.bitmap),editState);
  const sx=Math.round(cropBox.x*filtered.width),sy=Math.round(cropBox.y*filtered.height);
  const sw=Math.max(10,Math.round(cropBox.w*filtered.width)),sh=Math.max(10,Math.round(cropBox.h*filtered.height));
  const out=makeCanvas(sw,sh);
  out.getContext('2d').drawImage(filtered,sx,sy,sw,sh,0,0,sw,sh);
  mainImg={...mainImg,bitmap:out,w:sw,h:sh};
  aiMaskCache=null;
  editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
  cropBox={x:.05,y:.05,w:.9,h:.9};
  $('is-bri').value=$('is-con').value=$('is-sat').value=0;$('is-filter').value='original';
  $('is-w').value=sw;$('is-h').value=sh;
  clearResult();drawOverlayStage();say('Crop applied (ক্রপ হয়েছে)');
 };
 $('is-rot-l').onclick=()=>{editState.rot-=90;drawOverlayStage();};
 $('is-rot-r').onclick=()=>{editState.rot+=90;drawOverlayStage();};
 $('is-flip-h').onclick=()=>{editState.flipH*=-1;drawOverlayStage();};
 $('is-flip-v').onclick=()=>{editState.flipV*=-1;drawOverlayStage();};
 $('is-filter').onchange=()=>{editState.filter=val('is-filter');drawOverlayStage();};
 for(const [id,key] of [['is-bri','bri'],['is-con','con'],['is-sat','sat']]){
  $(id).oninput=()=>{editState[key]=num(id);drawOverlayStage();};
 }
 $('is-edit-reset').onclick=()=>{
  if(!mainImg)return;
  mainImg={...mainImg,bitmap:mainImg.origBitmap,w:mainImg.origBitmap.width,h:mainImg.origBitmap.height};
  aiMaskCache=null;
  editState={rot:0,flipH:1,flipV:1,filter:'original',bri:0,con:0,sat:0};
  cropBox={x:.08,y:.08,w:.84,h:.84};
  $('is-bri').value=$('is-con').value=$('is-sat').value=0;$('is-filter').value='original';
  clearResult();drawOverlayStage();
 };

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
  if(!mainImg||mode!=='crop')return;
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
 for(const id of ['is-pp-paper','is-pp-size','is-pp-count','is-pp-border','is-join-dir','is-join-name','is-join-date','is-sign-thresh','is-sign-ink','is-sign-thick','is-sign-kb','is-sign-trans','is-sign-trim','is-blur-style','is-blur-str','is-id-paper','is-id-layout','is-id-gray']){
  $(id).addEventListener('input',()=>{clearResult();updatePreview();});
  $(id).addEventListener('change',()=>{clearResult();updatePreview();});
 }
 $('is-blur-undo').onclick=()=>{blurRects.pop();clearResult();drawOverlayStage();};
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

 // Camera dialog (supports laptop webcam + mobile front/back camera flip)
 let camStream=null,camFacing='environment',camDeviceId='';
 const camDlg=$('is-cam-dlg'),camVid=$('is-cam-video'),camMsg=t=>{$('is-cam-msg').textContent=t||'';};
 function stopCam(){
  if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null;}
  camVid.srcObject=null;$('is-cam-snap').disabled=true;
 }
 async function startCam(opts={}){
  stopCam();$('is-cam-stage-wrap').hidden=true;
  const media=navigator.mediaDevices;
  if(!window.isSecureContext||!media?.getUserMedia){
   camMsg('Camera needs HTTPS or localhost. Use file picker below. (নিরাপদ সংযোগে খুলুন বা ছবি বাছুন)');
   return;
  }
  camMsg('Opening camera (ক্যামেরা খুলছে)…');
  try{
   const videoConstraint=opts.deviceId?{deviceId:{exact:opts.deviceId}}:{facingMode:{ideal:camFacing}};
   const s=await media.getUserMedia({video:{...videoConstraint,width:{ideal:1920},height:{ideal:1080}},audio:false});
   if(!camDlg.open){s.getTracks().forEach(t=>t.stop());return;}
   camStream=s;camVid.srcObject=s;await camVid.play();
   $('is-cam-stage-wrap').hidden=false;$('is-cam-snap').disabled=false;
   camMsg('Ready — tap Capture (ছবি তুলুন)');
   const track=s.getVideoTracks()[0];
   camDeviceId=track.getSettings?.().deviceId||opts.deviceId||'';
   if(media.enumerateDevices){
    const cams=(await media.enumerateDevices().catch(()=>[])).filter(c=>c.kind==='videoinput'&&c.deviceId);
    const sel=$('is-cam-select');
    sel.replaceChildren(...cams.map((c,i)=>new Option(c.label||'Camera '+(i+1),c.deviceId)));
    if(camDeviceId)sel.value=camDeviceId;
    sel.hidden=cams.length<2;
   }
  }catch{
   camMsg('Camera unavailable or permission denied. Allow access or pick a photo below.');
  }
 }
 $('is-cam-btn').onclick=()=>{activeSlot='main';camDlg.showModal();startCam();};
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
 $('is-cam-snap').onclick=()=>{
  if(!camVid.videoWidth)return;
  const snap=makeCanvas(camVid.videoWidth,camVid.videoHeight);
  snap.getContext('2d').drawImage(camVid,0,0);
  snap.toBlob(async blob=>{
   if(!blob)return;
   const file=new File([blob],'camera-photo.jpg',{type:'image/jpeg'});
   camDlg.close();
   await handleFiles([file]);
  },'image/jpeg',.95);
 };
 $('is-cam-file').onclick=()=>{stopCam();camDlg.close();$('is-cam-fallback').click();};
 $('is-cam-fallback').onchange=e=>{const fs=[...e.target.files];e.target.value='';handleFiles(fs);};

 window.addEventListener('hashchange',openMode);
 window.addEventListener('pagehide',e=>{stopCam();if(!e.persisted)clearResult();});
 openMode();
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
