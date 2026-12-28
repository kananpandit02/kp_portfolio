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
  const customTitle=val('qr-title-in');
  const title=customTitle||(isUpi?(val('upi-name')||'Scan & Pay via UPI'):'');
  const sub=isUpi?`${val('upi-id')}${val('upi-amt')?' · ₹'+val('upi-amt'):''}`:(val('qr-type')==='wifi'&&val('wifi-ssid')?`Wi-Fi: ${val('wifi-ssid')}`:val('qr-type')==='vcard'&&val('vc-name')?val('vc-name'):'');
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
 for(const id of ['qr-text','qr-title-in','qr-size','qr-fg','qr-fg2','qr-bg','qr-style','upi-id','upi-name','upi-amt','upi-note','wifi-ssid','wifi-pass','wifi-sec','vc-name','vc-phone','vc-email']){
  $(id).addEventListener('input',renderQR);
 }
 if($('qr-auto-cap'))$('qr-auto-cap').onclick=()=>{
  const t=val('qr-type');
  const cap=t==='upi'?(val('upi-name')?`Scan & Pay · ${val('upi-name')}`:'Scan & Pay via GPay / PhonePe / Paytm'):t==='wifi'?(val('wifi-ssid')?`Join Free Wi-Fi: ${val('wifi-ssid')}`:'Scan to Connect Wi-Fi'):t==='vcard'?(val('vc-name')?`Save Contact · ${val('vc-name')}`:'Scan to Save Contact'):'Scan to Open Link';
  $('qr-title-in').value=cap;
  renderQR();
  toast('✨ Smart poster caption added!');
 };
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

 /* ===== 3. WHATSAPP DIRECT & BULK QUEUE ===== */
 function renderWaBubble(text){
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let html=esc((text||'Type a message to preview…').replace(/\{name\}/g,'Rahul'));
  html=html.replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/_([^_\n]+)_/g,'<i>$1</i>').replace(/~([^~\n]+)~/g,'<s>$1</s>');
  $('wa-bubble').innerHTML=html;
 }
 function updateWa(){
  const cc=val('wa-cc').replace(/\D/g,'')||'91';
  const numStr=val('wa-num').replace(/\D/g,'');
  const msg=$('wa-msg').value;
  renderWaBubble(msg);
  const ok=numStr.length>=8;
  const cleanMsg=msg.replace(/\{name\}/g,'there');
  const url=ok?`https://wa.me/${cc}${numStr}${cleanMsg.trim()?'?text='+encodeURIComponent(cleanMsg):''}`:'#';
  $('wa-open').href=url;$('wa-open').classList.toggle('disabled',!ok);
  $('wa-preview').textContent=ok?url:'Enter a valid phone number';
 }
 for(const id of ['wa-cc','wa-num','wa-msg'])$(id).addEventListener('input',updateWa);
 all('[data-wa-tpl]').forEach(b=>b.onclick=()=>{
  $('wa-msg').value=decodeURIComponent(b.dataset.waTpl);
  updateWa();toast('✓ Template applied!');
 });
 all('[data-wa-fmt]').forEach(b=>b.onclick=()=>{
  const ta=$('wa-msg'),s=ta.selectionStart,e=ta.selectionEnd,sel=ta.value.slice(s,e);
  const wrap={bold:['*','*'],italic:['_','_'],strike:['~','~'],bullet:['\n• ',''],name:['{name}','']}[b.dataset.waFmt];
  ta.value=ta.value.slice(0,s)+wrap[0]+sel+wrap[1]+ta.value.slice(e);
  ta.focus();updateWa();
 });
 $('wa-copy').onclick=async()=>{
  const u=$('wa-open').href;if(u.endsWith('#'))return toast('Enter number first.');
  try{await navigator.clipboard.writeText(u);toast('✓ WhatsApp link copied!');}catch{}
 };
 $('wa-clear').onclick=()=>{$('wa-num').value='';$('wa-msg').value='';updateWa();};

 $('wa-bulk-imp').onclick=()=>$('wa-bulk-file').click();
 $('wa-bulk-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  $('wa-bulk-nums').value=await f.text();
  toast(`✓ Imported ${f.name}`);
 };
 $('wa-bulk-gen').onclick=()=>{
  const cc=val('wa-cc').replace(/\D/g,'')||'91',rawMsg=$('wa-msg').value;
  const rows=$('wa-bulk-nums').value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const entries=[];const seen=new Set();
  for(const line of rows){
   // Support "9876543210, Rahul" OR comma-separated numbers on one line
   const parts=line.split(/[,;]+/).map(p=>p.trim()).filter(Boolean);
   if(parts.length===2&&parts[0].replace(/\D/g,'').length>=8&&!/^\d{8,}$/.test(parts[1].replace(/\D/g,''))){
    const n=parts[0].replace(/\D/g,'');if(!seen.has(n)){seen.add(n);entries.push({n,name:parts[1]});}
   }else{
    for(const p of parts){const n=p.replace(/\D/g,'');if(n.length>=8&&!seen.has(n)){seen.add(n);entries.push({n,name:''});}}
   }
  }
  const list=$('wa-bulk-list');list.replaceChildren();
  const prog=$('wa-bulk-prog');
  if(!entries.length){prog.hidden=true;return toast('Enter at least one valid number.');}
  let sentCount=0;prog.hidden=false;prog.textContent=`0 / ${entries.length} sent`;
  entries.forEach(({n,name},idx)=>{
   const row=document.createElement('div');row.className='kps-row';
   row.style.cssText='justify-content:space-between;padding:9px 12px;border-radius:10px;border:1.5px solid var(--line-s);background:var(--surface)';
   const msg=rawMsg.replace(/\{name\}/g,name||'there');
   const link=`https://wa.me/${cc}${n}${msg.trim()?'?text='+encodeURIComponent(msg):''}`;
   const lbl=document.createElement('strong');lbl.textContent=`${idx+1}. ${name?name+' · ':''}+${cc} ${n}`;
   const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.className='kps-btn kps-chip';a.style.cssText='background:var(--pop);color:var(--ink)';a.textContent='Send →';
   a.onclick=()=>{if(!a.dataset.done){a.dataset.done='1';sentCount++;prog.textContent=`${sentCount} / ${entries.length} sent`;a.textContent='Sent ✓';row.style.opacity='.65';}};
   row.append(lbl,a);list.append(row);
  });
  toast(`✓ Generated ${entries.length} personalized link(s)!`);
 };
 $('wa-bulk-clr').onclick=()=>{$('wa-bulk-nums').value='';$('wa-bulk-list').replaceChildren();$('wa-bulk-prog').hidden=true;};

 /* ===== 4. BULK MAIL COMPOSER ===== */
 const MAIL_TPLS={
  job:['Application for [Role Name] — [Your Name]','Dear Hiring Manager / Recruitment Team,\n\nI am writing to express my strong interest in the [Role Name] position at [Company Name]. With hands-on experience in [Your Core Domain], I am confident in my ability to add immediate value to your team.\n\nKey Highlights:\n• Core Skills: [Skill 1, Skill 2, Skill 3]\n• Notable Achievement: [Brief measurable result or project]\n• Availability: [Immediate / Notice Period]\n\nPlease find my updated resume attached for your review. I would welcome the opportunity to discuss how my background aligns with your goals.\n\nThank you for your time and consideration.\n\nBest regards,\n[Your Full Name]\nPhone: [Your Mobile]\nEmail: [Your Email]\nPortfolio / LinkedIn: [Link]'],
  intern:['Internship Application — [Domain / Role] | [Your Name]','Dear [Hiring Manager / Coordinator],\n\nI am a [Year / Degree] student in [Branch / Subject] at [College / University], writing to apply for an internship opportunity in [Domain / Role] at [Company Name].\n\nWhat I Bring:\n• Technical / Practical Skills: [Skill 1, Skill 2, Skill 3]\n• Project Work: [Project Name — 1 line summary]\n• Preferred Duration: [Start Month – End Month]\n\nMy resume and portfolio link are attached for your consideration. I am eager to learn, contribute sincerely, and grow with your team.\n\nWarm regards,\n[Your Full Name]\n[College Name]\nPhone: [Your Mobile]'],
  follow:['Following Up — [Role Name] Interview | [Your Name]','Dear [Interviewer Name],\n\nThank you once again for taking the time to speak with me on [Interview Date] regarding the [Role Name] position at [Company Name]. I genuinely enjoyed learning about the team’s priorities and upcoming initiatives.\n\nOur conversation further reinforced my enthusiasm for this role, especially [mention 1 specific topic discussed].\n\nPlease let me know if you require any additional details or references from my side. I look forward to hearing about the next steps.\n\nWarm regards,\n[Your Full Name]\nPhone: [Your Mobile]\nLinkedIn: [Link]'],
  resign:['Resignation Notice — [Your Full Name] ([Your Designation])','Dear [Manager Name],\n\nPlease accept this email as formal notification that I am resigning from my position as [Your Designation] at [Company Name]. As per my notice period, my last working day will be [Last Working Date].\n\nTransition Plan:\n• I will document all ongoing responsibilities and complete pending handovers.\n• I am happy to train or brief my replacement during the notice period.\n\nThank you sincerely for the opportunities, guidance, and support I have received during my time here. I wish you and the team continued success.\n\nSincerely,\n[Your Full Name]\nEmployee ID: [ID]\nPhone: [Your Mobile]'],
  complaint:['Formal Complaint — [Issue / Reference #ID] | [Your Name]','Dear [Support Team / Concerned Authority],\n\nI am writing to formally report an issue regarding [Product / Service / Transaction] and request a prompt resolution.\n\nIssue Details:\n• Date of Incident: [Date]\n• Reference / Order / Account No: [Number]\n• Description: [Clearly explain what went wrong and how it affected you]\n• Supporting Proof: Attached (screenshot / receipt / PDF)\n\nRequested Action:\nPlease investigate this matter and provide [replacement / full refund / written update / fix] within [3–5 business days].\n\nThank you for your prompt attention. I look forward to your reply.\n\nRegards,\n[Your Full Name]\nPhone: [Your Mobile]\nEmail: [Your Email]'],
  refund:['Refund / Billing Resolution Request — Order #[ID]','Dear Customer Support Team,\n\nI am requesting assistance with a refund / billing correction for the order detailed below:\n\nOrder Summary:\n• Order / Transaction ID: [ID]\n• Amount Paid: ₹[Amount]\n• Payment Date & Mode: [Date · UPI / Card]\n• Reason: [Failed delivery / duplicate debit / defective item]\n\nThe payment receipt / screenshot is attached. Kindly process the refund to my original payment method and share the confirmation reference.\n\nThank you,\n[Your Full Name]\nPhone: [Your Mobile]'],
  proposal:['Project Proposal for [Client / Business Name] — [Project Title]','Hello [Client Name],\n\nIt was great connecting with you! Based on our discussion regarding [Project / Goal], here is a structured proposal outline:\n\nScope & Deliverables:\n• [Deliverable 1 — clear outcome]\n• [Deliverable 2 — clear outcome]\n• [Revisions / Support included]\n\nTimeline & Investment:\n• Estimated Timeline: [X Days / Weeks]\n• Total Investment: ₹[Amount] ([payment terms, e.g. 50% advance])\n\nPlease reply with your confirmation or let me know if you would like to schedule a quick call to finalize the details.\n\nBest regards,\n[Your Full Name]\n[Your Brand / Role]\nPhone: [Your Mobile]'],
  pay:['Gentle Payment Reminder — Invoice #[No] (Due: [Date])','Hello [Client Name],\n\nI hope you are doing well. This is a polite reminder regarding the pending payment for the invoice below:\n\nPayment Details:\n• Invoice Number: #[No]\n• Amount Due: ₹[Amount]\n• Original Due Date: [Date]\n• Payment Option: UPI ([yourname@upi]) / Bank Transfer\n\nIf payment has already been processed, please disregard this note. Otherwise, kindly share confirmation once completed.\n\nThank you for your cooperation,\n[Your Full Name / Business]\nPhone: [Your Mobile]'],
  invoice:['Invoice #[No] from [Your Business Name] — ₹[Amount]','Hello [Customer Name],\n\nThank you for choosing [Your Business Name]! Please find your tax invoice attached with this email.\n\nInvoice Summary:\n• Invoice No: #[No]\n• Invoice Date: [Date]\n• Total Payable: ₹[Amount]\n• Payment Method: UPI ([yourname@upi]) / Bank\n\nPlease feel free to reply if you have any questions regarding this bill.\n\nWarm regards,\n[Your Business Name]\nGSTIN / Phone: [Details]'],
  scholarship:['Request for Fee Concession / Scholarship Consideration — [Your Name]','Respected Sir / Madam,\n\nI am [Your Full Name], a student of [Class / Semester, Department], Roll No: [Roll No]. I am writing to respectfully request consideration for a fee concession / scholarship for the academic session [Year].\n\nSupporting Highlights:\n• Academic Performance: [Percentage / CGPA]\n• Family Financial Situation: [Brief honest note]\n• Documents Attached: Marksheet, Income Certificate & ID proof\n\nI am deeply committed to my studies and would be truly grateful for your kind support.\n\nYours obediently,\n[Your Full Name]\nRoll No: [Roll No]\nPhone: [Your Mobile]'],
  update:['Important Announcement — [Topic] | [Your Name / Shop]','Hello Everyone,\n\nWe are writing to share an important update regarding [Topic / Service / Schedule].\n\nKey Details:\n• What is Changing: [Brief summary]\n• Effective Date: [Date]\n• Action Required (if any): [Next step or "No action needed"]\n\nThank you for your continued trust and support. Reply directly to this email if you have any questions.\n\nBest regards,\n[Your Full Name / Organization]\nPhone: [Your Mobile]'],
  leave:['Leave Request — [Start Date] to [End Date] | [Your Name]','Dear [Manager / Principal Name],\n\nI am writing to formally request leave from [Start Date] to [End Date] ([Total Days] days) due to [personal reason / medical appointment / family commitment].\n\nHandover / Coverage:\n• Urgent tasks will be completed before [Date].\n• In my absence, [Colleague Name] can help with [Topic] / I will remain reachable for urgent matters.\n\nThank you for your understanding and approval.\n\nSincerely,\n[Your Full Name]\n[Designation / Class & Roll No]\nPhone: [Your Mobile]']
 };
 const cleanList=s=>[...new Set(s.split(/[\n,;]+/).map(x=>x.trim()).filter(x=>x.includes('@')))];
 const richEl=$('ml-rich');
 const getMailPlain=()=>(richEl.innerText||'').replace(/\n{3,}/g,'\n\n').trim();
 const getMailHtml=()=>richEl.innerHTML||'';
 const plainToHtml=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
 function updateMailLinks(){
  const toArr=cleanList($('ml-to').value),ccArr=cleanList($('ml-cc').value),bccArr=cleanList($('ml-bcc').value);
  const to=toArr.join(','),cc=ccArr.join(','),bcc=bccArr.join(',');
  const su=val('ml-sub'),body=getMailPlain(),html=getMailHtml();
  const total=toArr.length+ccArr.length+bccArr.length;
  $('ml-count').textContent=`${total} recipient(s) ready`;
  $('ml-pv-badge').textContent=`${total} recipient(s)`;
  $('ml-pv-to').textContent=to||'—';
  $('ml-pv-bcc-row').hidden=!bcc;
  $('ml-pv-bcc').textContent=bcc||'—';
  $('ml-pv-sub').textContent=su||'—';
  $('ml-pv-body').innerHTML=html||'Select a template or type your email to preview…';

  const mp=new URLSearchParams();
  if(cc)mp.set('cc',cc);if(bcc)mp.set('bcc',bcc);if(su)mp.set('subject',su);if(body)mp.set('body',body);
  $('ml-mailto').href=`mailto:${to}${mp.toString()?'?'+mp.toString().replace(/\+/g,'%20'):''}`;
  const gp=new URLSearchParams({view:'cm',fs:'1'});
  if(to)gp.set('to',to);if(cc)gp.set('cc',cc);if(bcc)gp.set('bcc',bcc);if(su)gp.set('su',su);if(body)gp.set('body',body);
  $('ml-gmail').href=`https://mail.google.com/mail/?${gp.toString()}`;
 }
 for(const id of ['ml-to','ml-cc','ml-bcc','ml-sub'])$(id).addEventListener('input',updateMailLinks);
 richEl.addEventListener('input',updateMailLinks);
 all('[data-ml-cmd]').forEach(b=>b.onclick=()=>{
  richEl.focus();
  document.execCommand(b.dataset.mlCmd,false,null);
  updateMailLinks();
 });
 all('[data-ml-tpl]').forEach(b=>b.onclick=()=>{
  const [s,body]=MAIL_TPLS[b.dataset.mlTpl]||['',''];
  $('ml-sub').value=s;
  richEl.innerHTML=plainToHtml(body).replace(/(^|<br>)((?:Dear|Hello|Respected)[^<]*|Key Highlights:|What I Bring:|Transition Plan:|Issue Details:|Requested Action:|Order Summary:|Scope &amp; Deliverables:|Timeline &amp; Investment:|Payment Details:|Invoice Summary:|Supporting Highlights:|Key Details:|Handover \/ Coverage:|Best regards,|Warm regards,|Thank you[^<]*,|Sincerely,|Regards,|Yours obediently,)(?=<br>|$)/g,'$1<b>$2</b>');
  updateMailLinks();toast('✓ Bold formatted template applied!');
 });
 all('[data-ml-ins]').forEach(b=>b.onclick=()=>{
  richEl.focus();
  document.execCommand('insertHTML',false,b.dataset.mlIns);
  updateMailLinks();
 });

 /* ===== Local Attachments (Zero Server Storage) + Rich .eml Draft with Embedded PDF ===== */
 let mailFiles=[];
 const fmtSz=n=>n>=1e6?(n/1e6).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' KB':n+' B';
 function renderAttachments(){
  const list=$('ml-att-list'),pv=$('ml-pv-att'),pvChips=$('ml-pv-att-chips');
  list.replaceChildren();pvChips.replaceChildren();
  pv.hidden=!mailFiles.length;
  $('ml-eml').hidden=!mailFiles.length;
  try{$('ml-share').hidden=!(mailFiles.length&&navigator.share&&navigator.canShare?.({files:mailFiles}));}catch{$('ml-share').hidden=true;}
  mailFiles.forEach((f,i)=>{
   const chip=document.createElement('span');chip.className='kps-pill';chip.style.gap='6px';
   chip.textContent=`📎 ${f.name} (${fmtSz(f.size)}) `;
   const rm=document.createElement('button');rm.type='button';rm.textContent='×';
   rm.style.cssText='min-height:20px;padding:0 5px;border:none;background:transparent;font-weight:900;cursor:pointer';
   rm.onclick=()=>{mailFiles.splice(i,1);renderAttachments();};
   chip.append(rm);list.append(chip);
   const pc=document.createElement('span');pc.className='kps-pill';pc.textContent=`📎 ${f.name} (${fmtSz(f.size)})`;
   pvChips.append(pc);
  });
 }
 $('ml-att-btn').onclick=()=>$('ml-att-in').click();
 $('ml-att-in').onchange=e=>{
  for(const f of e.target.files)mailFiles.push(f);
  e.target.value='';renderAttachments();
  if(mailFiles.length)toast(`📎 ${mailFiles.length} file(s) ready locally (not uploaded).`);
 };
 $('ml-share').onclick=async()=>{
  try{await navigator.share({title:val('ml-sub'),text:getMailPlain(),files:mailFiles});}
  catch{}
 };
 $('ml-eml').onclick=async()=>{
  const boundary='----=_KPVerse_'+Date.now();
  const to=cleanList($('ml-to').value).join(', '),cc=cleanList($('ml-cc').value).join(', '),bcc=cleanList($('ml-bcc').value).join(', ');
  const headers=[
   'MIME-Version: 1.0',
   `To: ${to}`,
   cc?`Cc: ${cc}`:'',
   bcc?`Bcc: ${bcc}`:'',
   `Subject: ${val('ml-sub')}`,
   'X-Unsent: 1',
   `Content-Type: multipart/mixed; boundary="${boundary}"`
  ].filter(Boolean).join('\r\n');
  const htmlDoc=`<!doctype html><html><body style="font-family:Arial,sans-serif;line-height:1.6;color:#111">${getMailHtml()}</body></html>`;
  let mime=`${headers}\r\n\r\n--${boundary}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: 8bit\r\n\r\n${htmlDoc}\r\n\r\n`;
  for(const f of mailFiles){
   const buf=new Uint8Array(await f.arrayBuffer());
   let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
   const b64=btoa(bin).replace(/(.{76})/g,'$1\r\n');
   mime+=`--${boundary}\r\nContent-Type: ${f.type||'application/octet-stream'}; name="${f.name}"\r\nContent-Disposition: attachment; filename="${f.name}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n\r\n`;
  }
  mime+=`--${boundary}--\r\n`;
  const blob=new Blob([mime],{type:'message/rfc822'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='email-draft.eml';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  toast('✓ Rich .eml draft downloaded with PDF attached!');
 };

 $('ml-copy').onclick=async()=>{
  try{
   if(window.ClipboardItem){
    await navigator.clipboard.write([new ClipboardItem({
     'text/html':new Blob([getMailHtml()],{type:'text/html'}),
     'text/plain':new Blob([`Subject: ${val('ml-sub')}\n\n${getMailPlain()}`],{type:'text/plain'})
    })]);
   }else{
    await navigator.clipboard.writeText(`Subject: ${val('ml-sub')}\n\n${getMailPlain()}`);
   }
   toast('✓ Rich formatted email copied! Paste into Gmail (Ctrl+V).');
  }catch{toast('Copy blocked — select and press Ctrl+C.');}
 };
 $('ml-clear').onclick=()=>{for(const id of ['ml-to','ml-cc','ml-bcc','ml-sub'])$(id).value='';richEl.innerHTML='';mailFiles=[];renderAttachments();updateMailLinks();};
 $('ml-mailto').addEventListener('click',()=>{if(mailFiles.length)toast('📎 Attach selected file(s) inside your Mail app.');});
 $('ml-gmail').addEventListener('click',()=>{if(mailFiles.length)toast('📎 Attach selected file(s) inside Gmail.');});
 updateMailLinks();

 window.addEventListener('hashchange',openMode);
 window.addEventListener('pagehide',stopCam);
 syncQrFields();updateWa();openMode();
})();
