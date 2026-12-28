/* QR & Chat Studio — UPI Poster, Link/Wi-Fi/vCard QR, Live Scanner & WhatsApp Direct (KP Verse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('qr-studio');
 const all=q=>Array.from(root.querySelectorAll(q));

 const MODES={
  generate:['QR Maker','QR তৈরি','QR & UPI Poster Generator (QR তৈরি করুন)','Create Link, UPI Scan & Pay Poster, Wi-Fi, Contact vCard or Text QR.','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18h3'],
  scan:['Scanner','QR স্ক্যান','QR Code Scanner (ক্যামেরা ও ছবি)','Scan QR codes using webcam, mobile camera, image upload or Ctrl+V.','M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M4 12h16'],
  whatsapp:['WhatsApp','হোয়াটসঅ্যাপ','WhatsApp Direct & Bulk Queue (নম্বর সেভ না করেই)','Message one or multiple phone numbers via official safe wa.me links.','M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.5A8.5 8.5 0 1 1 21 11.5z'],
  mail:['Bulk Mail','ইমেইল','Bulk Mail & Formatted Composer (ইমেইল)','Prepare formatted emails for multiple recipients and open in Mail or Gmail.','M2 5h20v14H2zM2 5l10 8L22 5']
 };
 const KEYS=Object.keys(MODES);
 let mode='generate',toastTimer=0,camStream=null,scanTimer=0,qrLoaded=null,qrLogo=null;

 const val=id=>$(id).value.trim();
 const num=id=>Number($(id).value);
 const toast=m=>{$('qs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('qs-toast').textContent='';},3200);};

 function icon(key){
  const [name,bn,,,path]=MODES[key];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
 }
 KEYS.forEach(k=>{
  const b=document.createElement('button');b.type='button';b.innerHTML=icon(k);b.dataset.mode=k;
  b.onclick=()=>{if(location.hash!=='#'+k)history.pushState(null,'','#'+k);openMode();};
  $('qs-modes').append(b);
 });

 function stopCam(){
  clearInterval(scanTimer);scanTimer=0;
  if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null;}
  $('qs-cam-vid').srcObject=null;$('qs-cam-vid').hidden=true;
  $('qs-cam-stop').hidden=true;$('qs-cam-start').hidden=false;
 }

 function openMode(){
  const h=location.hash.slice(1);
  mode=KEYS.includes(h)?h:'generate';
  if(mode!=='scan')stopCam();
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('qs-title').textContent=MODES[mode][2];
  $('qs-hint').textContent=MODES[mode][3];
  if(mode==='generate')renderQR();
 }

 /* ===== 1. QR MAKER & UPI POSTER ===== */
 function loadQrLib(){
  if(typeof window.qrcode==='function')return Promise.resolve();
  if(qrLoaded)return qrLoaded;
  qrLoaded=new Promise((res,rej)=>{
   const s=document.createElement('script');
   s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
   s.async=true;s.onload=res;s.onerror=()=>{qrLoaded=null;rej(new Error('QR library failed to load'));};
   document.head.appendChild(s);
  });
  return qrLoaded;
 }

 function getQrPayload(){
  const t=val('qr-type');
  if(t==='upi'){
   const pa=val('upi-id'),pn=val('upi-name')||'KP Verse',am=val('upi-amt'),tn=val('upi-note');
   if(!pa)return '';
   const p=new URLSearchParams({pa,pn,cu:'INR'});
   if(am&&Number(am)>0)p.set('am',Number(am).toFixed(2));
   if(tn)p.set('tn',tn);
   return `upi://pay?${p.toString()}`;
  }
  if(t==='wifi'){
   const s=val('wifi-ssid'),pw=val('wifi-pass'),sec=val('wifi-sec')||'WPA';
   return s?`WIFI:T:${sec};S:${s};P:${pw};;`:'';
  }
  if(t==='vcard'){
   const n=val('vc-name'),ph=val('vc-phone'),em=val('vc-email');
   if(!n&&!ph)return '';
   return `BEGIN:VCARD\nVERSION:3.0\nFN:${n}\nTEL:${ph}\nEMAIL:${em}\nEND:VCARD`;
  }
  return val('qr-text');
 }

 function syncQrFields(){
  const t=val('qr-type');
  all('[data-qrt]').forEach(el=>el.hidden=el.dataset.qrt!==t);
  renderQR();
 }

 async function renderQR(){
  const data=getQrPayload();
  const cv=$('qs-qr-cv'),ctx=cv.getContext('2d');
  if(!data){cv.width=320;cv.height=240;ctx.fillStyle='#f1f5f9';ctx.fillRect(0,0,320,240);ctx.fillStyle='#475569';ctx.font='700 15px sans-serif';ctx.textAlign='center';ctx.fillText('Enter details to generate QR',160,124);return;}
  try{await loadQrLib();}catch{return toast('Check internet to load QR generator.');}
  const qr=window.qrcode(0,qrLogo?'H':'M');qr.addData(data);qr.make();
  const count=qr.getModuleCount(),size=Math.max(240,Math.min(800,num('qr-size')||440));
  const fg=val('qr-fg')||'#6d28d9',fg2=val('qr-fg2')||fg,bg=val('qr-bg')||'#ffffff';
  const style=val('qr-style')||'round';
  const isUpi=val('qr-type')==='upi';
  const title=isUpi?(val('upi-name')||'Scan & Pay via UPI'):'';
  const sub=isUpi?`${val('upi-id')}${val('upi-amt')?' · ₹'+val('upi-amt'):''}`:'';
  const pad=30,header=title?66:0,footer=sub?48:0;
  cv.width=size+pad*2;cv.height=size+pad*2+header+footer;
  ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
  // Subtle colorful gradient for QR modules
  const grad=ctx.createLinearGradient(pad,pad+header,pad+size,pad+header+size);
  grad.addColorStop(0,fg);grad.addColorStop(1,fg2);
  // Outer decorative frame border for UPI / styled poster feel
  ctx.strokeStyle=grad;ctx.lineWidth=6;
  ctx.strokeRect(8,8,cv.width-16,cv.height-16);
  if(title){
   ctx.fillStyle=grad;ctx.textAlign='center';ctx.font=`800 ${Math.round(size*.068)}px 'Space Grotesk',sans-serif`;
   ctx.fillText(title,cv.width/2,pad+38);
  }
  const cell=size/count,gap=style==='square'?0:cell*0.1;
  ctx.fillStyle=grad;
  const drawRound=(x,y,w,r)=>{
   ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+w,r);ctx.arcTo(x+w,y+w,x,y+w,r);
   ctx.arcTo(x,y+w,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fill();
  };
  for(let r=0;r<count;r++){
   for(let c=0;c<count;c++){
    if(!qr.isDark(r,c))continue;
    const x=pad+c*cell+gap/2,y=pad+header+r*cell+gap/2,w=cell-gap;
    if(style==='dot'){
     ctx.beginPath();ctx.arc(x+w/2,y+w/2,w*0.48,0,Math.PI*2);ctx.fill();
    }else if(style==='round'){
     drawRound(x,y,w,w*0.32);
    }else{
     ctx.fillRect(pad+c*cell,pad+header+r*cell,Math.ceil(cell),Math.ceil(cell));
    }
   }
  }
  if(qrLogo){
   const ls=Math.round(size*.22),lx=(cv.width-ls)/2,ly=pad+header+(size-ls)/2;
   ctx.fillStyle='#ffffff';
   drawRound(lx-8,ly-8,ls+16,14);
   ctx.save();ctx.beginPath();ctx.arc(cv.width/2,ly+ls/2,ls/2,0,Math.PI*2);ctx.clip();
   ctx.drawImage(qrLogo,lx,ly,ls,ls);
   ctx.restore();
  }
  if(sub){
   ctx.fillStyle=grad;ctx.textAlign='center';ctx.font=`700 ${Math.round(size*.044)}px sans-serif`;
   ctx.fillText(sub,cv.width/2,pad+header+size+32);
  }
 }

 $('qr-type').onchange=syncQrFields;
 all('[data-qrtm]').forEach(b=>b.onclick=()=>{
  const [c1,c2,bg]=b.dataset.qrtm.split('|');
  $('qr-fg').value=c1;$('qr-fg2').value=c2;$('qr-bg').value=bg;
  renderQR();
 });
 for(const id of ['qr-text','qr-size','qr-fg','qr-fg2','qr-bg','qr-style','upi-id','upi-name','upi-amt','upi-note','wifi-ssid','wifi-pass','wifi-sec','vc-name','vc-phone','vc-email']){
  $(id).addEventListener('input',renderQR);
 }
 $('qr-logo-btn').onclick=()=>$('qr-logo-in').click();
 $('qr-logo-in').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const u=URL.createObjectURL(f),im=new Image();
  try{im.src=u;await im.decode();qrLogo=im;$('qr-logo-clr').hidden=false;renderQR();toast('✓ Center logo added!');}
  catch{toast('Could not load logo.');}finally{URL.revokeObjectURL(u);}
 };
 $('qr-logo-clr').onclick=()=>{qrLogo=null;$('qr-logo-clr').hidden=true;renderQR();};
 $('qs-qr-copy').onclick=async()=>{
  try{
   const b=await new Promise(r=>$('qs-qr-cv').toBlob(r,'image/png'));
   await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);
   toast('✓ QR image copied! Paste anywhere with Ctrl+V.');
  }catch{toast('Copy not supported here — use Download PNG.');}
 };
 $('qs-qr-dl').onclick=()=>{
  const cv=$('qs-qr-cv');
  cv.toBlob(b=>{
   if(!b)return;
   const a=document.createElement('a');a.href=URL.createObjectURL(b);
   a.download=`kp-qr-${val('qr-type')}.png`;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   toast('✓ QR PNG downloaded!');
  },'image/png');
 };
 $('qs-qr-print').onclick=()=>{
  const u=$('qs-qr-cv').toDataURL('image/png');
  const w=window.open('','_blank');if(!w)return toast('Allow popup to print.');
  w.document.write(`<div style="text-align:center;padding:20px"><img src="${u}" style="max-width:420px" onload="window.print()"></div>`);w.document.close();
 };
 $('qs-qr-clear').onclick=()=>{
  for(const id of ['qr-text','upi-id','upi-name','upi-amt','upi-note','wifi-ssid','wifi-pass','vc-name','vc-phone','vc-email'])$(id).value='';
  renderQR();toast('Cleared QR fields.');
 };

 /* ===== 2. QR SCANNER ===== */
 function showDecoded(text){
  $('qs-scan-out').textContent=text;
  $('qs-scan-res').hidden=false;
  const openBtn=$('qs-scan-open');
  if(/^https?:\/\//i.test(text)){openBtn.href=text;openBtn.hidden=false;}
  else openBtn.hidden=true;
  toast('✓ QR Code decoded!');
 }
 async function decodeImageSource(img){
  if('BarcodeDetector' in window){
   try{
    const det=new BarcodeDetector({formats:['qr_code']});
    const res=await det.detect(img);
    if(res[0]?.rawValue)return res[0].rawValue;
   }catch{}
  }
  // Fallback: lazy-load jsQR
  if(!window.jsQR){
   await new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
    s.onload=res;s.onerror=rej;document.head.appendChild(s);
   });
  }
  const c=document.createElement('canvas');
  const w=img.videoWidth||img.naturalWidth||img.width,h=img.videoHeight||img.naturalHeight||img.height;
  if(!w||!h)return null;
  c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,w,h);
  const d=ctx.getImageData(0,0,w,h);
  return window.jsQR?.(d.data,w,h)?.data||null;
 }
 async function scanFile(file){
  if(!file)return;
  const u=URL.createObjectURL(file),im=new Image();
  try{
   im.src=u;await im.decode();
   const txt=await decodeImageSource(im);
   if(txt)showDecoded(txt);else toast('No QR code found in image.');
  }catch{toast('Could not scan image.');}
  finally{URL.revokeObjectURL(u);}
 }
 $('qs-scan-drop').onclick=()=>$('qs-scan-in').click();
 $('qs-scan-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)scanFile(f);};
 $('qs-scan-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('qs-scan-out').textContent);toast('✓ Copied!');}catch{toast('Copy blocked.');}
 };
 $('qs-cam-start').onclick=async()=>{
  if(!navigator.mediaDevices?.getUserMedia)return toast('Camera unavailable here.');
  try{
   camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   const v=$('qs-cam-vid');v.srcObject=camStream;v.hidden=false;await v.play();
   $('qs-cam-start').hidden=true;$('qs-cam-stop').hidden=false;
   scanTimer=setInterval(async()=>{
    if(!camStream||!v.videoWidth)return;
    try{const t=await decodeImageSource(v);if(t){showDecoded(t);stopCam();}}catch{}
   },500);
  }catch{toast('Allow camera permission or upload an image.');}
 };
 $('qs-cam-stop').onclick=stopCam;
 window.addEventListener('paste',e=>{
  if(mode!=='scan')return;
  const f=Array.from(e.clipboardData?.files||[])[0];
  if(f){e.preventDefault();scanFile(f);}
 });

 /* ===== 3. WHATSAPP DIRECT ===== */
 function updateWa(){
  const cc=val('wa-cc').replace(/\D/g,'')||'91';
  const numStr=val('wa-num').replace(/\D/g,'');
  const msg=val('wa-msg');
  const ok=numStr.length>=8;
  const url=ok?`https://wa.me/${cc}${numStr}${msg?'?text='+encodeURIComponent(msg):''}`:'#';
  $('wa-open').href=url;$('wa-open').classList.toggle('disabled',!ok);
  $('wa-preview').textContent=ok?url:'Enter a valid phone number';
 }
 for(const id of ['wa-cc','wa-num','wa-msg'])$(id).addEventListener('input',updateWa);
 all('[data-wa-tpl]').forEach(b=>b.onclick=()=>{$('wa-msg').value=b.dataset.waTpl;updateWa();});
 $('wa-copy').onclick=async()=>{
  const u=$('wa-open').href;if(u.endsWith('#'))return toast('Enter number first.');
  try{await navigator.clipboard.writeText(u);toast('✓ WhatsApp link copied!');}catch{}
 };
 $('wa-clear').onclick=()=>{$('wa-num').value='';$('wa-msg').value='';updateWa();};
 $('wa-bulk-gen').onclick=()=>{
  const cc=val('wa-cc').replace(/\D/g,'')||'91',msg=val('wa-msg');
  const raw=$('wa-bulk-nums').value.split(/[\n,;]+/).map(s=>s.replace(/\D/g,'')).filter(s=>s.length>=8);
  const uniq=[...new Set(raw)];
  const list=$('wa-bulk-list');list.replaceChildren();
  if(!uniq.length)return toast('Enter at least one valid number.');
  uniq.forEach((n,idx)=>{
   const row=document.createElement('div');row.className='kps-row';
   row.style.cssText='justify-content:space-between;padding:8px 11px;border-radius:10px;border:1.5px solid var(--line-s);background:var(--surface)';
   const link=`https://wa.me/${cc}${n}${msg?'?text='+encodeURIComponent(msg):''}`;
   const lbl=document.createElement('strong');lbl.textContent=`${idx+1}. +${cc} ${n}`;
   const actions=document.createElement('div');actions.className='kps-row';actions.style.gap='6px';
   const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.className='kps-btn kps-chip';a.style.cssText='background:var(--pop);color:var(--ink)';a.textContent='Send →';
   a.onclick=()=>{a.textContent='Sent ✓';row.style.opacity='.68';};
   actions.append(a);row.append(lbl,actions);list.append(row);
  });
  toast(`✓ Generated ${uniq.length} WhatsApp link(s)!`);
 };
 $('wa-bulk-clr').onclick=()=>{$('wa-bulk-nums').value='';$('wa-bulk-list').replaceChildren();};

 /* ===== 4. BULK MAIL COMPOSER ===== */
 const MAIL_TPLS={
  job:['Application for [Role Name] — [Your Name]','Respected Hiring Team,\n\nI am writing to apply for the [Role Name] position. Please find my resume attached.\n\nKey highlights:\n• [Skill / Experience 1]\n• [Skill / Experience 2]\n\nBest regards,\n[Your Name]\nPhone: [Your Mobile]'],
  pay:['Gentle Payment Reminder — Invoice #[No]','Hello [Name],\n\nThis is a friendly reminder regarding payment of ₹[Amount] for Invoice #[No] due on [Date].\n\nPlease share confirmation once completed.\n\nRegards,\n[Your Business Name]'],
  update:['Important Update from [Your Name / Shop]','Hello,\n\nWe are sharing a quick update regarding [Topic].\n\nDetails:\n• [Point 1]\n• [Point 2]\n\nFeel free to reply for any questions.\n\nBest regards,\n[Your Name]'],
  invoice:['Invoice #[No] — [Your Business Name]','Hello [Customer Name],\n\nThank you for your business! Please find your invoice #[No] for ₹[Amount] attached.\n\nRegards,\n[Your Business Name]\nUPI / Contact: [Details]']
 };
 const cleanEmails=s=>s.split(/[\n,;]+/).map(x=>x.trim()).filter(x=>x.includes('@')).join(',');
 function updateMailLinks(){
  const to=cleanEmails($('ml-to').value),bcc=cleanEmails($('ml-bcc').value);
  const su=val('ml-sub'),body=$('ml-body').value;
  const mp=new URLSearchParams();if(bcc)mp.set('bcc',bcc);if(su)mp.set('subject',su);if(body)mp.set('body',body);
  $('ml-mailto').href=`mailto:${to}${mp.toString()?'?'+mp.toString().replace(/\+/g,'%20'):''}`;
  const gp=new URLSearchParams({view:'cm',fs:'1'});
  if(to)gp.set('to',to);if(bcc)gp.set('bcc',bcc);if(su)gp.set('su',su);if(body)gp.set('body',body);
  $('ml-gmail').href=`https://mail.google.com/mail/?${gp.toString()}`;
 }
 for(const id of ['ml-to','ml-bcc','ml-sub','ml-body'])$(id).addEventListener('input',updateMailLinks);
 all('[data-ml-tpl]').forEach(b=>b.onclick=()=>{
  const [s,body]=MAIL_TPLS[b.dataset.mlTpl]||['',''];
  $('ml-sub').value=s;$('ml-body').value=body;updateMailLinks();
 });
 $('ml-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(`Subject: ${val('ml-sub')}\n\n${$('ml-body').value}`);toast('✓ Email copied!');}catch{}
 };
 $('ml-clear').onclick=()=>{for(const id of ['ml-to','ml-bcc','ml-sub','ml-body'])$(id).value='';updateMailLinks();};
 updateMailLinks();

 window.addEventListener('hashchange',openMode);
 window.addEventListener('pagehide',stopCam);
 syncQrFields();updateWa();openMode();
})();
