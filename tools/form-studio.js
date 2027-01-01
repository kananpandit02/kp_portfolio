/* Form Studio — Govt, Exam, College & Cyber Café Form Fill-Up Helper (KP Verse / ToolVerse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('form-studio');
 const all=q=>Array.from(root.querySelectorAll(q));

 const MODES={
  check:['Checklists','চেকলিস্ট','Document Checklists (কাগজপত্রের তালিকা)','Pick a Govt, Exam or Admission form to see exact documents & sizes.','M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  stamp:['Self-Attest','স্ট্যাম্প','SELF ATTESTED & KYC Stamper (সিল ও তারিখ)','Stamp Aadhaar, PAN or marksheet copies privately before submission.','M12 2l3 3-8 8H4v-3l8-8zM4 20h16'],
  pad:['Scratchpad','ফর্ম প্যাড','Form-Fill Scratchpad (দ্রুত কপি প্যাড)','Keep applicant details ready and copy any field in 1 click.','M4 4h16v16H4zM8 9h8M8 13h8M8 17h5'],
  format:['Formatter','ফরম্যাটার','Name, Address, Date & CGPA Formatter','Split long names/addresses, convert dates & calculate CGPA %.','M4 7V4h16v3M9 20h6M12 4v16'],
  letter:['Letters','আবেদনপত্র','Quick Application Templates (আবেদন)','Copy ready templates for BDO, Bank, School, Police GD & Leave.','M4 4h16v16H4zM8 8h8M8 12h6M8 16h4'],
  prep:['File Prep','ফাইল তৈরি','Photo & PDF Prep Hub (ইমেজ ও পিডিএফ)','1-click jump to Image Studio & PDF Studio to hit portal size limits.','M3 7h18v12H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2']
 };
 const KEYS=Object.keys(MODES);

 const CHECKLISTS={
  pan:{
   label:'PAN Card',
   tip:'NSDL / UTIITSL Standard: Photo + Sign + Supporting PDF',
   quick:{pw:213,ph:213,pkb:20,sw:400,sh:200,skb:10},
   specs:[
    {kind:'Photo (ছবি)',rule:'2.5×3.5 cm (213×213 px) · JPG · ≤ 20–50 KB · White BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?preset=4#resize'},
    {kind:'Signature (স্বাক্ষর)',rule:'2×4.5 cm (400×200 px) · JPG · ≤ 10–20 KB · Pure White',btn:'Open in Sign Studio →',href:'/tools/image-resizer.html?kb=10#sign'},
    {kind:'ID / Address PDF',rule:'PDF · ≤ 300 KB (Aadhaar / Voter / 10th Admit)',btn:'Compress PDF →',href:'/tools/pdf-merge.html?kb=300#compress'},
    {kind:'Self-Attested Copy',rule:'Stamp SELF ATTESTED + Date on photocopy',btn:'Add Stamp →',href:'#stamp'}
   ],
   items:['Aadhaar Card (Name & DOB matching)','2 Passport-size recent colour photos (White BG)','Signature on clean white paper (Black/Dark Blue pen)','Active Mobile Number (Aadhaar-linked for OTP)','Valid Email ID (for e-PAN PDF)','Proof of DOB if different (Birth Cert / 10th Admit)']
  },
  voter:{
   label:'Voter ID (EPIC)',
   tip:'NVSP / ECI Portal Standard',
   quick:{pw:413,ph:531,pkb:180,sw:400,sh:200,skb:20},
   specs:[
    {kind:'Photo (ছবি)',rule:'3.5×4.5 cm · JPG · ≤ 200 KB · White/Light BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?kb=180#resize'},
    {kind:'Age / Address Proof',rule:'PDF / JPG · ≤ 2 MB (Clear readable scan)',btn:'Scan / Compress PDF →',href:'/tools/pdf-merge.html?kb=2000#compress'},
    {kind:'ID Card Print Sheet',rule:'Front & Back PVC card print at exact size',btn:'ID Card Sheet →',href:'/tools/image-resizer.html#idcard'}
   ],
   items:['Passport-size colour photo (light/white BG)','Age proof (10th Admit / Birth Cert / Aadhaar)','Address proof (Aadhaar / Ration / Electricity bill)','Family member Voter ID number (recommended)','Active Mobile Number for OTP']
  },
  aadhaar:{
   label:'Aadhaar Update',
   tip:'UIDAI myAadhaar Portal Standard',
   specs:[
    {kind:'Supporting Doc PDF',rule:'PDF · ≤ 2 MB (Self-attested PoI / PoA / PoB)',btn:'Merge & Compress →',href:'/tools/pdf-merge.html?kb=2000#compress'},
    {kind:'Unlock e-Aadhaar',rule:'Save print-ready unlocked PDF copy',btn:'Unlock PDF →',href:'/tools/pdf-merge.html#unlock'},
    {kind:'Privacy Blur',rule:'Mask Aadhaar digits before sharing copy',btn:'Blur Aadhaar →',href:'/tools/image-resizer.html#blur'},
    {kind:'Self-Attested Stamp',rule:'Stamp SELF ATTESTED + Date on copy',btn:'Add Stamp →',href:'#stamp'}
   ],
   items:['Existing Aadhaar Card / Number','Aadhaar-linked Mobile Number for OTP','Valid PoI / PoA / PoB document (Gazetted / Passport / Voter / 10th Marksheet)','Clear self-attested scan (if uploading online)','Exact spelling check before final submit']
  },
  passport:{
   label:'Passport',
   tip:'Passport Seva (PSK) Standard',
   specs:[
    {kind:'Passport Photo Sheet',rule:'3.5×4.5 cm (300 DPI) · White BG · 4×6 / A4 print',btn:'Print Sheet →',href:'/tools/image-resizer.html#passport'},
    {kind:'Supporting Docs PDF',rule:'Combine Aadhaar, 10th & Bank passbook PDF',btn:'Merge PDF →',href:'/tools/pdf-merge.html#merge'},
    {kind:'Self-Attested Set',rule:'Stamp photocopies for PSK verification',btn:'Add Stamp →',href:'#stamp'}
   ],
   items:['Aadhaar Card (with complete DOB & address)','PAN Card (optional extra ID)','10th / Madhyamik Admit & Marksheet (for Non-ECR)','Birth Certificate (if born after 1989 & no 10th)','Bank Passbook / Electricity Bill / Voter ID (address proof)','Appointment Receipt printout']
  },
  exam:{
   label:'SSC / Rail / Govt',
   tip:'SSC, RRB, WBPSC & State Govt Exam Standard',
   quick:{pw:413,ph:531,pkb:45,sw:472,sh:236,skb:18},
   specs:[
    {kind:'Photo (ছবি)',rule:'3.5×4.5 cm (413×531 px) · JPG · 20–50 KB · White BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?preset=1#resize'},
    {kind:'Signature (স্বাক্ষর)',rule:'4×2 cm · JPG · 10–20 KB · Pure White Paper',btn:'Open in Sign Studio →',href:'/tools/image-resizer.html?kb=18#sign'},
    {kind:'Photo + Sign Joined',rule:'Single JPG if portal asks combined image',btn:'Join Photo+Sign →',href:'/tools/image-resizer.html#join'},
    {kind:'Certificate PDF',rule:'PDF · 100–500 KB (Marksheet / Caste / EWS)',btn:'Compress PDF →',href:'/tools/pdf-merge.html?kb=500#compress'}
   ],
   items:['Recent Passport Photo (no cap/glasses, plain White BG)','Clean Signature on white paper (10–20 KB JPG)','Left Thumb Impression (if portal asks — 10–30 KB)','10th Admit Card (exact Name, Father Name & DOB)','12th / Graduation Marksheets & Passing Certificates','Caste / EWS / PwD Certificate (latest valid format)','Aadhaar / Voter / PAN photo ID']
  },
  upsc:{
   label:'UPSC',
   tip:'UPSC OTR / Exam Portal Standard',
   quick:{pw:350,ph:350,pkb:90,sw:350,sh:350,skb:90},
   specs:[
    {kind:'Photo (ছবি)',rule:'350×350 to 1000×1000 px · JPG · 20–300 KB · White BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?preset=3#resize'},
    {kind:'Signature (স্বাক্ষর)',rule:'350×350 to 1000×1000 px · JPG · 20–300 KB · White BG',btn:'Open in Sign Studio →',href:'/tools/image-resizer.html?kb=90#sign'},
    {kind:'Photo ID PDF',rule:'PDF · 20–300 KB (Aadhaar / Voter / PAN / DL)',btn:'Compress PDF →',href:'/tools/pdf-merge.html?kb=300#compress'}
   ],
   items:['Passport photo with plain White BG (name & date if notified)','Clean signature on white paper','Government Photo ID (exact number entered in form)','10th / Graduation Marksheets & Degree Certificate','Category / EWS / PwBD Certificate (if applicable)','Exact Age Cutoff check (Age Calculator)']
  },
  neet:{
   label:'NEET / JEE',
   tip:'NTA Portal Standard (Passport + Postcard + Sign)',
   quick:{pw:413,ph:531,pkb:100,sw:472,sh:236,skb:25},
   specs:[
    {kind:'Passport Photo',rule:'JPG · 10–200 KB · 80% face clear · White BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?preset=8#resize'},
    {kind:'Signature (স্বাক্ষর)',rule:'JPG · 4–30 KB · Pure White Paper',btn:'Open in Sign Studio →',href:'/tools/image-resizer.html?kb=25#sign'},
    {kind:'Category / PwD PDF',rule:'PDF · 50–300 KB (Clear single PDF)',btn:'Compress PDF →',href:'/tools/pdf-merge.html?kb=300#compress'}
   ],
   items:['Recent Passport Photo (80% face visible, White BG)','Postcard size photo (4×6 inch — keep ready for exam day)','Signature on white paper (Black pen)','Left & Right hand fingers/thumb impression (if asked)','Class 10 & 12 Marksheet / Passing Certificate','Category / EWS Certificate (NTA format)']
  },
  college:{
   label:'College Admission',
   tip:'UG / PG / University Admission Standard',
   quick:{pw:300,ph:360,pkb:45,sw:400,sh:200,skb:20},
   specs:[
    {kind:'Photo (ছবি)',rule:'300×360 px · JPG · 20–50 KB · Light/White BG',btn:'Open in Image Studio →',href:'/tools/image-resizer.html?preset=7#resize'},
    {kind:'Signature (স্বাক্ষর)',rule:'JPG · 10–30 KB · Pure White Paper',btn:'Open in Sign Studio →',href:'/tools/image-resizer.html?kb=20#sign'},
    {kind:'Marksheet Bundle PDF',rule:'Scan & merge 10th/12th/TC under 200–500 KB PDF',btn:'Scan & Merge PDF →',href:'/tools/pdf-merge.html#merge'}
   ],
   items:['10th Admit Card & Marksheet','12th / HS Admit Card & Marksheet','School Leaving / Transfer Certificate (TC) & Character Cert','Caste / Domicile / EWS Certificate (if applicable)','Recent Passport Photo + Clean Signature','Bank Account Passbook (for refund / scholarship)','Active Mobile Number & Email ID']
  },
  scholarship:{
   label:'Scholarship',
   tip:'SVMCM / NSP / Oasis / State Portal Standard',
   quick:{pw:413,ph:531,pkb:45,sw:400,sh:200,skb:20},
   specs:[
    {kind:'Marksheet & Income PDF',rule:'PDF · 100–400 KB (legible white-paper scan)',btn:'Scan & Compress →',href:'/tools/pdf-merge.html?kb=400#compress'},
    {kind:'Bank Passbook PDF',rule:'PDF / JPG · ≤ 300 KB (clear IFSC & A/C No)',btn:'Resize / Compress →',href:'/tools/pdf-merge.html?kb=300#compress'},
    {kind:'Photo + Sign',rule:'Recent photo (20–50 KB) + clean sign (10–20 KB)',btn:'Image Studio →',href:'/tools/image-resizer.html#resize'}
   ],
   items:['Last Exam Marksheet & Admission Receipt','Annual Family Income Certificate (BDO / SDO / Competent Auth)','Bank Passbook front page (matching applicant name, IFSC)','Aadhaar Card (DBT-seeded bank account)','Caste Certificate (if SC / ST / OBC)','Domicile / Residence Certificate','Institution Verification Form (signed & stamped)']
  }
 };

 const LETTERS=[
  {title:'Bank Mobile / KYC Update',text:'To,\nThe Branch Manager,\n[Bank Name], [Branch Name]\n\nSubject: Request to update Mobile Number / KYC in my account\n\nRespected Sir/Madam,\nI am holding a savings account (A/C No: [Account Number]) at your branch. I kindly request you to update my registered mobile number / complete KYC using the attached self-attested copies of my Aadhaar and PAN card.\n\nThanking you,\nYours faithfully,\n[Your Name]\nMobile: [Mobile]\nDate: [Date]'},
  {title:'BDO / Pradhan Income & Residence Request',text:'To,\nThe Block Development Officer (BDO) / Pradhan,\n[Block / GP Name]\n\nSubject: Request for issuance of Income / Residence Certificate\n\nRespected Sir/Madam,\nI am [Your Name], S/O or D/O [Father Name], resident of [Full Address]. I need an Income / Residence Certificate for [College Admission / Scholarship / Govt Exam]. Copies of my Aadhaar, Voter ID and Ration Card are enclosed for verification.\n\nThanking you,\nYours faithfully,\n[Your Name]\nMobile: [Mobile]\nDate: [Date]'},
  {title:'College / School Bonafide Certificate',text:'To,\nThe Principal / Headmaster,\n[School / College Name]\n\nSubject: Request for Bonafide / Character Certificate\n\nRespected Sir/Madam,\nI am a student of Class / Semester [Class], Roll No: [Roll No], Registration No: [Reg No]. I kindly request you to issue a Bonafide / Character Certificate required for [Scholarship / Exam / Passport].\n\nThanking you,\nYours obediently,\n[Your Name]\nDate: [Date]'},
  {title:'General Leave Application',text:'To,\nThe Principal / Manager,\n[Organization Name]\n\nSubject: Application for [Number] days leave\n\nRespected Sir/Madam,\nDue to [Reason — e.g. personal work / fever], I will not be able to attend from [Start Date] to [End Date]. Kindly grant me leave for these days.\n\nThanking you,\nYours faithfully,\n[Your Name]\nDate: [Date]'}
 ];

 let mode='check';
 let activeCheck='exam';
 let checkState={}; // {key: Set(indices)}
 let customChecks={}; // {key: [text]}
 let stampImg=null;
 let toastTimer=0;
 let qpPhotoUrl='',qpSignUrl='';
 let stampSignHasInk=false,stampSignImg=null;

 const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const mkBtn=(txt,fn,cls)=>{const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b;};
 const val=id=>$(id).value;
 const num=id=>Number($(id).value);
 const chk=id=>$(id).checked;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

 function toast(msg){
  $('fs-notice').textContent=msg;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{$('fs-notice').textContent='';},3200);
 }

 async function copyText(txt,label='Copied'){
  if(!txt){toast('Nothing to copy yet.');return;}
  try{
   await navigator.clipboard.writeText(txt);
   toast(`✓ ${label}! Paste with Ctrl+V.`);
  }catch{
   toast('Copy blocked — select and press Ctrl+C.');
  }
 }

 function icon(key){
  const [name,bn,,,path]=MODES[key];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
 }

 function currentMode(){
  const h=location.hash.slice(1);
  return KEYS.includes(h)?h:'check';
 }

 function navigate(key){
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  openMode();
 }

 function openMode(){
  mode=currentMode();
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('fs-title').textContent=MODES[mode][2];
  $('fs-hint').textContent=MODES[mode][3];
  if(mode==='stamp')drawStamp();
 }

 /* ===== Build Tabs ===== */
 KEYS.forEach(key=>{
  const b=mkBtn('',()=>navigate(key));
  b.innerHTML=icon(key);b.dataset.mode=key;
  $('fs-modes').append(b);
 });

 /* ===== 1. CHECKLISTS (with localStorage auto-save) ===== */
 const CHECK_KEY='kp_form_studio_checks';
 try{
  const saved=JSON.parse(localStorage.getItem(CHECK_KEY)||'{}');
  if(saved.done)Object.entries(saved.done).forEach(([k,arr])=>{checkState[k]=new Set(arr);});
  if(saved.custom)customChecks=saved.custom;
 }catch{}
 function saveChecks(){
  try{
   const done={};Object.entries(checkState).forEach(([k,set])=>{done[k]=[...set];});
   localStorage.setItem(CHECK_KEY,JSON.stringify({done,custom:customChecks}));
  }catch{}
 }
 function renderCheckTabs(){
  const wrap=$('fs-check-tabs');wrap.replaceChildren();
  Object.entries(CHECKLISTS).forEach(([k,info])=>{
   const b=mkBtn(info.label,()=>{activeCheck=k;renderCheckTabs();renderChecklist();},'fs-chip');
   b.setAttribute('aria-pressed',String(k===activeCheck));
   wrap.append(b);
  });
 }
 function renderChecklist(){
  const info=CHECKLISTS[activeCheck];
  const allItems=[...info.items,...(customChecks[activeCheck]||[])];
  const doneSet=checkState[activeCheck]||(checkState[activeCheck]=new Set());
  $('fs-check-tip').textContent=`📌 Standard Specs: ${info.tip}`;
  const specGrid=$('fs-spec-grid');specGrid.replaceChildren();
  (info.specs||[]).forEach(sp=>{
   const card=el('div',null,'fs-spec-card');
   const a=el('a',sp.btn);a.href=sp.href;
   if(sp.href.startsWith('#'))a.onclick=e=>{e.preventDefault();navigate(sp.href.slice(1));};
   card.append(el('strong',sp.kind),el('span',sp.rule),a);
   specGrid.append(card);
  });
  const qp=$('fs-quick-prep');
  if(info.quick){
   qp.hidden=false;
   $('fs-qp-title').textContent=`⚡ Instant ${info.label} Formatter (Upload → Download)`;
   $('fs-qp-photo-spec').textContent=`Auto output: ${info.quick.pw}×${info.quick.ph} px · ≤ ${info.quick.pkb} KB JPG`;
   $('fs-qp-sign-spec').textContent=`Auto output: Pure White JPG · ≤ ${info.quick.skb} KB`;
   $('fs-qp-photo-out').hidden=true;
   $('fs-qp-sign-out').hidden=true;
  }else qp.hidden=true;
  const list=$('fs-check-list');list.replaceChildren();
  allItems.forEach((txt,idx)=>{
   const row=el('div',null,'fs-check-item'+(doneSet.has(idx)?' done':''));
   const lbl=el('label');
   const cb=el('input');cb.type='checkbox';cb.checked=doneSet.has(idx);
   cb.onchange=()=>{if(cb.checked)doneSet.add(idx);else doneSet.delete(idx);saveChecks();renderChecklist();};
   lbl.append(cb,el('span',txt));
   row.append(lbl);
   if(idx>=info.items.length){
    row.append(mkBtn('×',()=>{
     customChecks[activeCheck].splice(idx-info.items.length,1);
     doneSet.delete(idx);saveChecks();renderChecklist();
    },'fs-chip'));
   }
   list.append(row);
  });
  const pct=allItems.length?Math.round(doneSet.size/allItems.length*100):0;
  $('fs-check-prog').textContent=`${doneSet.size} / ${allItems.length} ready (${pct}%)`;
  $('fs-check-bar').style.width=pct+'%';
 }
 $('fs-check-add').onclick=()=>{
  const v=val('fs-check-new').trim();if(!v)return;
  (customChecks[activeCheck]||(customChecks[activeCheck]=[])).push(v);
  $('fs-check-new').value='';saveChecks();renderChecklist();
 };
 $('fs-check-new').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('fs-check-add').click();}};
 $('fs-check-reset').onclick=()=>{checkState[activeCheck]=new Set();saveChecks();renderChecklist();};
 $('fs-check-print').onclick=()=>window.print();

 /* ===== Instant In-Page Auto-Format & Download (Photo + Pure White Signature) ===== */
 async function encodeTargetJpg(canvas,targetKB){
  const target=targetKB*1000,enc=q=>new Promise(r=>canvas.toBlob(r,'image/jpeg',q));
  let lo=.1,hi=.95,best=null;
  for(let i=0;i<8;i++){
   const mid=(lo+hi)/2,b=await enc(mid);
   if(b.size<=target){best=b;lo=mid;}else hi=mid;
  }
  return best||await enc(.15);
 }
 async function quickFormatPhoto(file){
  const q=CHECKLISTS[activeCheck]?.quick;if(!q||!file)return;
  const url=URL.createObjectURL(file),img=new Image();
  try{
   img.src=url;await img.decode();
   const c=document.createElement('canvas');c.width=q.pw;c.height=q.ph;
   const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,q.pw,q.ph);
   const sr=img.naturalWidth/img.naturalHeight,dr=q.pw/q.ph;
   if(sr>dr){const sw=img.naturalHeight*dr;ctx.drawImage(img,(img.naturalWidth-sw)/2,0,sw,img.naturalHeight,0,0,q.pw,q.ph);}
   else{const sh=img.naturalWidth/dr;ctx.drawImage(img,0,(img.naturalHeight-sh)*.35,img.naturalWidth,sh,0,0,q.pw,q.ph);}
   const blob=await encodeTargetJpg(c,q.pkb);
   if(qpPhotoUrl)URL.revokeObjectURL(qpPhotoUrl);
   const outUrl=qpPhotoUrl=URL.createObjectURL(blob);
   $('fs-qp-photo-img').src=outUrl;
   $('fs-qp-photo-stat').textContent=`✓ ${q.pw}×${q.ph} px · ${(blob.size/1000).toFixed(1)} KB (limit ${q.pkb} KB)`;
   const dl=$('fs-qp-photo-dl');dl.href=outUrl;dl.download=`${activeCheck}-photo-${q.pkb}kb.jpg`;
   $('fs-qp-photo-out').hidden=false;
   toast(`✓ ${CHECKLISTS[activeCheck].label} Photo ready!`);
  }catch{toast('Could not format photo.');}
  finally{URL.revokeObjectURL(url);}
 }
 async function quickFormatSign(file){
  const q=CHECKLISTS[activeCheck]?.quick;if(!q||!file)return;
  const url=URL.createObjectURL(file),img=new Image();
  try{
   img.src=url;await img.decode();
   const w=img.naturalWidth,h=img.naturalHeight;
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
   // Adaptive local paper normalization for pure white paper signature
   const bs=Math.min(1,64/Math.max(w,h)),bw=Math.max(8,Math.round(w*bs)),bh=Math.max(8,Math.round(h*bs));
   const sm=document.createElement('canvas');sm.width=bw;sm.height=bh;
   const sc=sm.getContext('2d');sc.filter='blur(3px)';sc.drawImage(img,0,0,bw,bh);
   const bm=document.createElement('canvas');bm.width=w;bm.height=h;
   const bc=bm.getContext('2d');bc.drawImage(sm,0,0,w,h);
   const bg=bc.getImageData(0,0,w,h).data;
   const id=ctx.getImageData(0,0,w,h),d=id.data;
   for(let i=0;i<d.length;i+=4){
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const lb=Math.max(40,.299*bg[i]+.587*bg[i+1]+.114*bg[i+2]);
    if(lum/lb<0.74||lum<125){d[i]=15;d[i+1]=28;d[i+2]=75;}
    else{d[i]=255;d[i+1]=255;d[i+2]=255;}
    d[i+3]=255;
   }
   ctx.putImageData(id,0,0);
   const out=document.createElement('canvas');out.width=q.sw;out.height=q.sh;
   const oc=out.getContext('2d');oc.fillStyle='#ffffff';oc.fillRect(0,0,q.sw,q.sh);
   const k=Math.min(q.sw/w,q.sh/h);
   oc.drawImage(c,(q.sw-w*k)/2,(q.sh-h*k)/2,w*k,h*k);
   const blob=await encodeTargetJpg(out,q.skb);
   if(qpSignUrl)URL.revokeObjectURL(qpSignUrl);
   const outUrl=qpSignUrl=URL.createObjectURL(blob);
   $('fs-qp-sign-img').src=outUrl;
   $('fs-qp-sign-stat').textContent=`✓ ${q.sw}×${q.sh} px · ${(blob.size/1000).toFixed(1)} KB (Pure White)`;
   const dl=$('fs-qp-sign-dl');dl.href=outUrl;dl.download=`${activeCheck}-sign-${q.skb}kb.jpg`;
   $('fs-qp-sign-out').hidden=false;
   toast(`✓ ${CHECKLISTS[activeCheck].label} Signature ready!`);
  }catch{toast('Could not format signature.');}
  finally{URL.revokeObjectURL(url);}
 }
 $('fs-qp-photo-btn').onclick=()=>$('fs-qp-photo-in').click();
 $('fs-qp-photo-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)quickFormatPhoto(f);};
 $('fs-qp-sign-btn').onclick=()=>$('fs-qp-sign-in').click();
 $('fs-qp-sign-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)quickFormatSign(f);};
 $('fs-qp-clear').onclick=()=>{
  if(qpPhotoUrl){URL.revokeObjectURL(qpPhotoUrl);qpPhotoUrl='';}
  if(qpSignUrl){URL.revokeObjectURL(qpSignUrl);qpSignUrl='';}
  $('fs-qp-photo-img').removeAttribute('src');$('fs-qp-sign-img').removeAttribute('src');
  $('fs-qp-photo-out').hidden=true;$('fs-qp-sign-out').hidden=true;
  toast('Cleared Quick Prep previews.');
 };
 // Drag & drop directly onto Photo / Signature Quick Prep slots
 for(const [btnId,handler] of [['fs-qp-photo-btn',quickFormatPhoto],['fs-qp-sign-btn',quickFormatSign]]){
  const slot=$(btnId).closest('.fs-qp-slot');
  slot.ondragover=e=>{e.preventDefault();slot.classList.add('drag');};
  slot.ondragleave=e=>{if(!slot.contains(e.relatedTarget))slot.classList.remove('drag');};
  slot.ondrop=e=>{e.preventDefault();slot.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)handler(f);};
 }

 renderCheckTabs();renderChecklist();

 /* ===== 2. SELF-ATTEST STAMP ===== */
 $('fs-st-date').value=new Date().toLocaleDateString('en-GB');
 let stampPdfDoc=null,stampPdfPage=1,stampPdfTotal=1;
 async function ensurePdfJs(){
  if(!window.pdfjsLib){
   await new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='./pdf-assets/pdf.js';s.onload=res;s.onerror=rej;document.head.append(s);
   });
   window.pdfjsLib.GlobalWorkerOptions.workerSrc='./pdf-assets/pdf.worker.js';
  }
 }
 async function renderStampPdfPage(n){
  if(!stampPdfDoc)return;
  stampPdfPage=Math.max(1,Math.min(stampPdfTotal,n));
  const page=await stampPdfDoc.getPage(stampPdfPage);
  const vp=page.getViewport({scale:2});
  const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  stampImg=c;
  const nav=$('fs-pdf-nav'),pos=$('fs-pdf-pos'),prev=$('fs-pdf-prev'),next=$('fs-pdf-next');
  if(nav)nav.hidden=stampPdfTotal<=1;
  if(pos)pos.textContent=stampPdfPage+' / '+stampPdfTotal;
  if(prev)prev.disabled=stampPdfPage<=1;
  if(next)next.disabled=stampPdfPage>=stampPdfTotal;
  drawStamp();
 }
 $('fs-pdf-prev')?.addEventListener('click',()=>{if(stampPdfPage>1)renderStampPdfPage(stampPdfPage-1);});
 $('fs-pdf-next')?.addEventListener('click',()=>{if(stampPdfPage<stampPdfTotal)renderStampPdfPage(stampPdfPage+1);});
 async function loadStampFile(file){
  const isPdf=file&&(file.type==='application/pdf'||/\.pdf$/i.test(file.name));
  const isImg=file&&(/^image\/(jpeg|png|webp)$/.test(file.type)||/\.(jpe?g|png|webp)$/i.test(file.name));
  if(!isPdf&&!isImg)return toast('Choose JPG, PNG, WebP or PDF file.');
  if(isPdf){
   try{
    toast('Opening PDF…');
    await ensurePdfJs();
    const buf=await file.arrayBuffer();
    if(stampPdfDoc?.destroy)try{stampPdfDoc.destroy();}catch{}
    stampPdfDoc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;
    stampPdfTotal=stampPdfDoc.numPages||1;
    stampPdfPage=1;
    $('fs-stamp-drop').hidden=true;$('fs-stamp-work').hidden=false;
    await renderStampPdfPage(1);
    toast(stampPdfTotal>1?`✓ PDF loaded (${stampPdfTotal} pages) — use ‹ › to switch page!`:'✓ PDF loaded — drag stamp & download!');
   }catch{toast('Could not read PDF. Try Visual PDF Editor for multi-page PDFs.');}
   return;
  }
  if(stampPdfDoc?.destroy)try{stampPdfDoc.destroy();}catch{}
  stampPdfDoc=null;stampPdfTotal=1;stampPdfPage=1;
  if($('fs-pdf-nav'))$('fs-pdf-nav').hidden=true;
  const url=URL.createObjectURL(file),img=new Image();
  try{
   img.src=url;await img.decode();
   stampImg=img;
   $('fs-stamp-work').hidden=false;
   $('fs-stamp-drop').hidden=true;
   drawStamp();
  }catch{toast('Could not open image.');}
  finally{URL.revokeObjectURL(url);}
 }
 function drawStamp(){
  if(!stampImg)return;
  const cv=$('fs-stamp-cv'),ctx=cv.getContext('2d');
  const iw=stampImg.naturalWidth||stampImg.width,ih=stampImg.naturalHeight||stampImg.height;
  const maxW=1400,scale=Math.min(1,maxW/Math.max(iw,ih));
  cv.width=Math.max(1,Math.round(iw*scale));
  cv.height=Math.max(1,Math.round(ih*scale));
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.drawImage(stampImg,0,0,cv.width,cv.height);

  const label=val('fs-st-label').trim()||'SELF ATTESTED';
  const sign=val('fs-st-sign').trim();
  const date=val('fs-st-date').trim();
  const purpose=val('fs-st-purpose').trim();
  const color=val('fs-st-color');
  const alpha=clamp(num('fs-st-alpha')/100,.1,1);
  const angle=num('fs-st-angle')*Math.PI/180;
  const sizePx=Math.max(18,Math.round(cv.width*num('fs-st-size')/1000));
  const px=cv.width*num('fs-st-x')/100;
  const py=cv.height*num('fs-st-y')/100;

  const signOnly=!!($('fs-st-signonly')&&$('fs-st-signonly').checked);
  const hasRealSign=stampSignHasInk||!!stampSignImg;
  ctx.save();
  ctx.translate(px,py);ctx.rotate(angle);ctx.globalAlpha=alpha;
  ctx.fillStyle=color;ctx.strokeStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
  if(signOnly){
   // Signature Only mode: ZERO box, ZERO SELF ATTESTED label!
   if(hasRealSign){
    ctx.save();
    ctx.globalCompositeOperation='multiply';
    const src=stampSignImg||$('fs-st-pad');
    const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;
    const targetW=Math.max(sizePx*4.5,cv.width*num('fs-st-size')/260);
    const targetH=targetW*(sh/Math.max(1,sw));
    ctx.drawImage(src,-targetW/2,-targetH/2,targetW,targetH);
    ctx.restore();
   }else{
    const txt=sign||'Your Signature';
    ctx.font=`italic 700 ${Math.round(sizePx*1.15)}px Georgia,serif`;
    ctx.fillText(txt,0,0);
   }
   ctx.restore();
   return;
  }
  const lines=[label];
  if(purpose)lines.push(purpose);
  if(sign)lines.push(sign);
  if(date)lines.push('Date: '+date);
  const maxTW=Math.max(...lines.map((l,i)=>{ctx.font=i===0?`800 ${sizePx}px sans-serif`:`650 ${Math.round(sizePx*.62)}px sans-serif`;return ctx.measureText(l).width;}));
  const sigW=hasRealSign?Math.max(sizePx*4,maxTW*0.95):0;
  const sigH=hasRealSign?Math.round(sizePx*1.35):0;
  const lh=Math.round(sizePx*.82);
  const boxW=Math.max(maxTW,sigW)+sizePx*1.1;
  const boxH=sizePx*1.2+(lines.length-1)*lh+(hasRealSign?sigH+sizePx*.25:0)+sizePx*.55;
  ctx.lineWidth=Math.max(2,Math.round(sizePx*.09));
  ctx.strokeRect(-boxW/2,-boxH/2,boxW,boxH);
  let y=-boxH/2+sizePx*.85;
  // Draw top label
  ctx.font=`800 ${sizePx}px sans-serif`;
  ctx.fillText(lines[0],0,y);
  y+=sizePx*.95;
  // Draw real signature image/pad right below SELF ATTESTED using multiply blend (white vanishes!)
  if(hasRealSign){
   ctx.save();
   ctx.globalCompositeOperation='multiply';
   const src=stampSignImg||$('fs-st-pad');
   const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;
   const k=Math.min(sigW/Math.max(1,sw),sigH/Math.max(1,sh));
   ctx.drawImage(src,-sw*k/2,y-sizePx*.35,sw*k,sh*k);
   ctx.restore();
   y+=sigH;
  }
  lines.slice(1).forEach(l=>{
   ctx.font=`650 ${Math.round(sizePx*.62)}px sans-serif`;
   ctx.fillText(l,0,y);
   y+=lh;
  });
  ctx.restore();
 }
 $('fs-stamp-drop').onclick=()=>$('fs-stamp-file').click();
 $('fs-stamp-file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f){const n=$('fs-stamp-name');if(n)n.value=(f.name.replace(/\.[^.]+$/,'')||'document')+'-attested';loadStampFile(f);}};
 $('fs-stamp-clear').onclick=()=>{stampImg=null;if(stampPdfDoc?.destroy)try{stampPdfDoc.destroy();}catch{}stampPdfDoc=null;stampPdfTotal=1;if($('fs-pdf-nav'))$('fs-pdf-nav').hidden=true;$('fs-stamp-work').hidden=true;$('fs-stamp-drop').hidden=false;};
 function jpgBytesToPdfBlob(jpgBytes,wPx,hPx){
  const pw=Math.max(1,wPx),ph=Math.max(1,hPx);
  const enc=new TextEncoder();
  const parts=[];let off=0;const offs=[0];
  const push=s=>{const b=typeof s==='string'?enc.encode(s):s;parts.push(b);off+=b.length;};
  const obj=(n,body)=>{offs[n]=off;push(n+' 0 obj\n'+body+'\nendobj\n');};
  push('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,`<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pw} ${ph}] /Contents 5 0 R >>`);
  offs[4]=off;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`);
  push(jpgBytes);
  push('\nendstream\nendobj\n');
  const stream=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  const xrefOff=off;
  push('xref\n0 6\n0000000000 65535 f \n');
  for(let i=1;i<=5;i++)push(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOff}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
 }
 function getStampBaseName(){
  return ($('fs-stamp-name')?.value||'self-attested-doc').trim().replace(/[\\/:*?"<>|]+/g,'-').replace(/\.(jpe?g|pdf)$/i,'')||'self-attested-doc';
 }
 $('fs-stamp-pdf')?.addEventListener('click',()=>{
  if(!stampImg)return;
  const cv=$('fs-stamp-cv'),fname=getStampBaseName()+'.pdf';
  cv.toBlob(async b=>{
   if(!b)return;
   const bytes=new Uint8Array(await b.arrayBuffer());
   const pdfBlob=jpgBytesToPdfBlob(bytes,cv.width,cv.height);
   const a=el('a');a.href=URL.createObjectURL(pdfBlob);a.download=fname;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   toast('✓ Downloaded '+fname);
  },'image/jpeg',.92);
 });
 $('fs-stamp-dl').onclick=()=>{
  if(!stampImg)return;
  const fname=getStampBaseName()+'.jpg';
  $('fs-stamp-cv').toBlob(b=>{
   if(!b)return;
   const a=el('a');a.href=URL.createObjectURL(b);a.download=fname;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   toast('✓ Downloaded '+fname);
  },'image/jpeg',.94);
 };
 $('fs-stamp-print').onclick=()=>{
  if(!stampImg)return;
  const u=$('fs-stamp-cv').toDataURL('image/jpeg',.92);
  const w=window.open('','_blank');
  if(!w)return toast('Allow popup to print.');
  w.document.write(`<img src="${u}" style="max-width:100%" onload="window.print()">`);w.document.close();
 };
 for(const id of ['fs-st-signonly','fs-st-label','fs-st-purpose','fs-st-sign','fs-st-date','fs-st-color','fs-st-alpha','fs-st-angle','fs-st-size','fs-st-x','fs-st-y']){
  if($(id))$(id).addEventListener('input',drawStamp);
  if($(id))$(id).addEventListener('change',drawStamp);
 }
 // Direct smooth drag-to-move stamp on the preview canvas (mouse + touch, rAF throttled)
 const stampCv=$('fs-stamp-cv');
 let stampDragging=false,stampRaf=0;
 const moveStampTo=e=>{
  const r=stampCv.getBoundingClientRect();
  $('fs-st-x').value=Math.round(clamp((e.clientX-r.left)/Math.max(1,r.width)*100,10,90));
  $('fs-st-y').value=Math.round(clamp((e.clientY-r.top)/Math.max(1,r.height)*100,10,90));
  if(!stampRaf)stampRaf=requestAnimationFrame(()=>{stampRaf=0;drawStamp();});
 };
 stampCv.onpointerdown=e=>{
  if(!stampImg||!e.isPrimary)return;
  stampDragging=true;stampCv.setPointerCapture(e.pointerId);moveStampTo(e);
 };
 stampCv.onpointermove=e=>{
  if(!stampDragging||!stampCv.hasPointerCapture(e.pointerId))return;
  moveStampTo(e);
 };
 stampCv.onpointerup=()=>{stampDragging=false;};
 stampCv.onlostpointercapture=()=>{stampDragging=false;};
 // Real signature draw pad + upload for Self-Attest stamp
 const stPad=$('fs-st-pad'),stPen=stPad.getContext('2d');
 const padPt=e=>{const r=stPad.getBoundingClientRect();return [(e.clientX-r.left)*stPad.width/r.width,(e.clientY-r.top)*stPad.height/r.height];};
 stPad.onpointerdown=e=>{
  if(!e.isPrimary)return;
  stampSignImg=null;stPad.setPointerCapture(e.pointerId);
  stPen.beginPath();stPen.moveTo(...padPt(e));
  stPen.lineWidth=3.2;stPen.lineCap='round';stPen.lineJoin='round';stPen.strokeStyle=val('fs-st-color');
 };
 stPad.onpointermove=e=>{
  if(!stPad.hasPointerCapture(e.pointerId))return;
  stPen.lineTo(...padPt(e));stPen.stroke();stampSignHasInk=true;drawStamp();
 };
 $('fs-st-sign-clr').onclick=()=>{stPen.clearRect(0,0,stPad.width,stPad.height);stampSignHasInk=false;stampSignImg=null;drawStamp();};
 $('fs-st-sign-up').onclick=()=>$('fs-st-sign-in').click();
 $('fs-st-sign-in').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const u=URL.createObjectURL(f),im=new Image();
  try{
   im.src=u;await im.decode();
   // Clean paper background into transparent ink so no gray box shows inside the stamp
   const w=im.naturalWidth,h=im.naturalHeight;
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
   const bs=Math.min(1,64/Math.max(w,h)),bw=Math.max(8,Math.round(w*bs)),bh=Math.max(8,Math.round(h*bs));
   const sm=document.createElement('canvas');sm.width=bw;sm.height=bh;
   const sc=sm.getContext('2d');sc.filter='blur(3px)';sc.drawImage(im,0,0,bw,bh);
   const bm=document.createElement('canvas');bm.width=w;bm.height=h;
   const bc=bm.getContext('2d');bc.drawImage(sm,0,0,w,h);
   const bg=bc.getImageData(0,0,w,h).data;
   const id=ctx.getImageData(0,0,w,h),d=id.data;
   const hex=val('fs-st-color'),ri=parseInt(hex.slice(1,3),16),gi=parseInt(hex.slice(3,5),16),bi=parseInt(hex.slice(5,7),16);
   // Pure adaptive threshold + 3×3 despeckle → zero gray box, zero black dust specks!
   const mask=new Uint8Array(w*h);
   for(let idx=0;idx<w*h;idx++){
    const i=idx*4;
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const lb=Math.max(55,.299*bg[i]+.587*bg[i+1]+.114*bg[i+2]);
    if(lum/lb<0.74||(lum<45&&lum/lb<0.90))mask[idx]=1;
   }
   for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
     const idx=y*w+x,i=idx*4;
     let keep=mask[idx];
     if(keep&&x>0&&x<w-1&&y>0&&y<h-1){
      const nb=mask[idx-1]+mask[idx+1]+mask[idx-w]+mask[idx+w]+mask[idx-w-1]+mask[idx-w+1]+mask[idx+w-1]+mask[idx+w+1];
      if(nb<=1)keep=0;
     }
     if(keep){d[i]=ri;d[i+1]=gi;d[i+2]=bi;d[i+3]=245;}
     else{d[i]=255;d[i+1]=255;d[i+2]=255;d[i+3]=0;}
    }
   }
   ctx.putImageData(id,0,0);
   stPen.clearRect(0,0,stPad.width,stPad.height);
   const k=Math.min(stPad.width/w,stPad.height/h);
   stPen.drawImage(c,(stPad.width-w*k)/2,(stPad.height-h*k)/2,w*k,h*k);
   stampSignImg=c;stampSignHasInk=true;drawStamp();
   toast('✓ Clean signature added (zero gray background)!');
  }catch{toast('Could not load signature image.');}
  finally{URL.revokeObjectURL(u);}
 };
 // Drag & drop + Ctrl+V for Stamp tab
 const sDrop=$('fs-stamp-drop');
 sDrop.ondragover=e=>{e.preventDefault();sDrop.classList.add('drag');};
 sDrop.ondragleave=()=>sDrop.classList.remove('drag');
 sDrop.ondrop=e=>{e.preventDefault();sDrop.classList.remove('drag');if(e.dataTransfer.files[0])loadStampFile(e.dataTransfer.files[0]);};
 window.addEventListener('paste',e=>{
  if(mode!=='stamp')return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  const f=Array.from(e.clipboardData?.files||[])[0];
  if(f){e.preventDefault();loadStampFile(f);}
 });

 /* ===== 3. SCRATCHPAD ===== */
 const PAD_KEY='kp_form_studio_pad';
 const PAD_IDS=['pf-name','pf-father','pf-mother','pf-dob','pf-cat','pf-mobile','pf-email','pf-pin','pf-addr','pf-roll','pf-marks','pf-total'];
 function updatePct(){
  const m=num('pf-marks'),tot=num('pf-total');
  $('pf-pct').textContent=tot>0&&m>=0?`Auto %: ${(m/tot*100).toFixed(2)}%`:'Auto %: —';
 }
 all('[data-copy-id]').forEach(b=>b.onclick=()=>copyText(val(b.dataset.copyId).trim(),'Copied'));
 function updateAge(){
  const el=$('pf-age-out'),v=val('pf-dob');
  if(!el)return;
  if(!v){el.textContent='';return;}
  const dob=new Date(v+'T00:00:00'),now=new Date();
  if(dob>now){el.textContent='';return;}
  let y=now.getFullYear()-dob.getFullYear(),m=now.getMonth()-dob.getMonth(),d=now.getDate()-dob.getDate();
  if(d<0){m--;d+=new Date(now.getFullYear(),now.getMonth(),0).getDate();}
  if(m<0){y--;m+=12;}
  el.textContent=`(${y}y ${m}m ${d}d)`;
 }
 if($('pf-dob'))$('pf-dob').addEventListener('input',updateAge);
 if($('fs-check-wa'))$('fs-check-wa').onclick=()=>{
  const title=($('fs-check-title')?.textContent||'Required Documents').trim();
  const items=Array.from(root.querySelectorAll('#fs-check-list label')).map(l=>'• '+l.textContent.trim()).filter(x=>x.length>2);
  if(!items.length)return toast('Open a checklist first.');
  const msg=`*${title}*\n\n${items.join('\n')}\n\n_(Please bring clear originals/copies)_`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,'_blank','noopener');
 };
 $('pf-marks').oninput=updatePct;$('pf-total').oninput=updatePct;
 $('pf-save').onclick=()=>{
  try{
   const obj={};PAD_IDS.forEach(id=>obj[id]=val(id));
   localStorage.setItem(PAD_KEY,JSON.stringify(obj));
   toast('✓ Saved locally in this browser.');
  }catch{toast('Storage unavailable.');}
 };
 $('pf-load').onclick=()=>{
  try{
   const raw=localStorage.getItem(PAD_KEY);if(!raw)return toast('No saved data found.');
   const obj=JSON.parse(raw);PAD_IDS.forEach(id=>{if(obj[id]!=null)$(id).value=obj[id];});
   updatePct();toast('✓ Loaded saved details.');
  }catch{toast('Could not load.');}
 };
 $('pf-copy-all').onclick=()=>{
  const lines=PAD_IDS.map(id=>{const lbl=$(id).previousElementSibling?.textContent||id;const v=val(id).trim();return v?`${lbl}: ${v}`:'';}).filter(Boolean);
  copyText(lines.join('\n'),'All fields copied');
 };
 $('pf-clear').onclick=()=>{PAD_IDS.forEach(id=>$(id).value='');updatePct();toast('Cleared scratchpad.');};

 /* ===== 4. FORMATTERS ===== */
 function runNameFmt(){
  const raw=val('fm-name').trim().replace(/\s+/g,' ');
  const upper=raw.toUpperCase();
  const title=raw.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  const parts=raw?raw.split(' '):[];
  const first=parts[0]||'',last=parts.length>1?parts[parts.length-1]:'',mid=parts.length>2?parts.slice(1,-1).join(' '):'';
  $('fm-name-upper').textContent=upper||'—';
  $('fm-name-title').textContent=title||'—';
  $('fm-name-first').textContent=first||'—';
  $('fm-name-mid').textContent=mid||'—';
  $('fm-name-last').textContent=last||'—';
 }
 $('fm-name').oninput=runNameFmt;
 all('[data-copy-text]').forEach(b=>b.onclick=()=>{
  const t=$(b.dataset.copyText).textContent;
  copyText(t==='—'?'':t,'Copied');
 });
 $('fm-addr').oninput=()=>{
  const raw=val('fm-addr').trim().replace(/\s+/g,' ');
  const pinMatch=raw.match(/\b[1-9][0-9]{5}\b/);
  $('fm-pin-out').textContent=pinMatch?pinMatch[0]:'—';
  const words=raw.split(' '),lines=['','',''];let li=0;
  for(const w of words){
   if(!w)continue;
   if((lines[li]+' '+w).trim().length<=40||li===2)lines[li]=(lines[li]+' '+w).trim();
   else{li++;lines[li]=w;}
  }
  $('fm-addr-1').textContent=lines[0]||'—';
  $('fm-addr-2').textContent=lines[1]||'—';
  $('fm-addr-3').textContent=lines[2]||'—';
 };
 $('fm-date').oninput=()=>{
  const v=val('fm-date');if(!v)return;
  const [y,m,d]=v.split('-');
  const mons=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  $('fm-date-dmy').textContent=`${d}/${m}/${y}`;
  $('fm-date-dash').textContent=`${d}-${m}-${y}`;
  $('fm-date-txt').textContent=`${d} ${mons[Number(m)-1]} ${y}`;
 };
 function calcCgpa(){
  const c=num('fm-cgpa'),rule=val('fm-cgpa-rule');
  if(!c||c<0||c>10){$('fm-cgpa-out').textContent='—';return;}
  const pct=rule==='cbse'?c*9.5:rule==='makaut'?(c-0.75)*10:c*10;
  $('fm-cgpa-out').textContent=clamp(pct,0,100).toFixed(2)+'%';
 }
 $('fm-cgpa').oninput=calcCgpa;$('fm-cgpa-rule').onchange=calcCgpa;
 $('fm-clear').onclick=()=>{
  $('fm-name').value='';$('fm-addr').value='';$('fm-date').value='';$('fm-cgpa').value='';
  runNameFmt();
  $('fm-addr-1').textContent=$('fm-addr-2').textContent=$('fm-addr-3').textContent=$('fm-pin-out').textContent='—';
  $('fm-date-dmy').textContent=$('fm-date-dash').textContent=$('fm-date-txt').textContent='—';
  $('fm-cgpa-out').textContent='—';
  toast('Cleared formatter.');
 };

 /* ===== 5. SMART FORM-DRIVEN LETTERHEAD BUILDER (Color + B&W + Word .doc) ===== */
 let ltTheme='#4f46e5',ltLang='auto';
 const escHtml=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const ltDateStr=()=>{
  const v=val('fs-lt-date');
  if(v){const [y,m,d]=v.split('-');return `${d}/${m}/${y}`;}
  const d=new Date();return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
 };
 const ltOr=(id,fb)=>val(id).trim()||fb;
 function convertLetterLang(d,lang){
  const name=ltOr('fs-lt-name',lang==='bn'?'[আপনার নাম]':lang==='hi'?'[आपका नाम]':'[Your Name]');
  const father=ltOr('fs-lt-father',lang==='bn'?'[পিতার নাম]':lang==='hi'?'[पिता का नाम]':'[Father Name]');
  const mob=ltOr('fs-lt-mobile',lang==='bn'?'[মোবাইল নম্বর]':lang==='hi'?'[मोबाइल नंबर]':'[Mobile Number]');
  const ref=val('fs-lt-ref').trim();
  const off=ltOr('fs-lt-office',lang==='bn'?'[অফিস / ব্যাংক / স্কুলের নাম]':lang==='hi'?'[कार्यालय / बैंक / स्कूल का नाम]':'[Office / Bank / School Name]');
  const reason=ltOr('fs-lt-reason',lang==='bn'?'প্রয়োজনীয় কাজ':lang==='hi'?'आवश्यक कार्य':'Official Work');
  const addrBase=val('fs-lt-addr').trim(),dist=val('fs-lt-dist').trim(),state=val('fs-lt-state').trim(),pin=val('fs-lt-pin').trim();
  const addrParts=[addrBase,dist,state].filter(Boolean).join(', ');
  const addr=addrParts?(pin?`${addrParts} – ${pin}`:addrParts):(lang==='bn'?'[ঠিকানা]':lang==='hi'?'[पूरा पता]':'[Full Address]');
  const dt=ltDateStr();
  if(lang==='hi'){
   return {
    head:'आवेदन पत्र (OFFICIAL APPLICATION)',
    to:`सेवा में,\nसक्षम प्राधिकारी / प्रबंधक,\n${off}`,
    sub:d.sub,
    sal:'महोदय / महोदया,',
    body:`सविनय निवेदन है कि मैं ${name}, पिता: ${father}, निवासी: ${addr}${ref?` (संदर्भ / खाता सं.: ${ref})`:''}। मुझे ${reason} के लिए उपरोक्त विषय के संबंध में सहायता की आवश्यकता है।\n\nअतः आपसे विनम्र अनुरोध है कि आवश्यक कार्यवाही कर मुझे अनुगृहीत करें। सत्यापन हेतु संबंधित दस्तावेज़ों की स्व-प्रमाणित प्रतियाँ संलग्न हैं।`,
    sign:'भवदीय / प्रार्थी,',
    name,mob,addr,ref,dt,isBn:false,isHi:true
   };
  }
  if(lang==='bn'){
   return {
    head:'আবেদনপত্র (OFFICIAL APPLICATION)',
    to:`মাননীয় সংশ্লিষ্ট আধিকারিক / ম্যানেজার,\n${off}`,
    sub:d.sub,
    sal:'মহাশয় / মহাশয়া,',
    body:`বিনীত নিবেদন এই যে, আমি ${name}, পিতা: ${father}, ঠিকানা: ${addr}${ref?` (নম্বর / অ্যাকাউন্ট: ${ref})`:''}। আমার ${reason}-এর জন্য উক্ত বিষয়ে প্রয়োজনীয় ব্যবস্থা গ্রহণের একান্ত প্রয়োজন।\n\nঅতএব মহাশয়ের নিকট বিনীত প্রার্থনা, অনুগ্রহ করে প্রয়োজনীয় পদক্ষেপ গ্রহণ করে বাধিত করবেন। যাচাইয়ের জন্য প্রমাণপত্রের স্বপ্রত্যয়িত কপি সংযুক্ত করা হলো।`,
    sign:'বিনীত,',
    name,mob,addr,ref,dt,isBn:true,isHi:false
   };
  }
  return {
   head:'OFFICIAL APPLICATION',
   to:`The Concerned Authority / Manager,\n${off}`,
   sub:d.sub,
   sal:'Respected Sir/Madam,',
   body:`I, ${name} (S/O / D/O ${father}), residing at ${addr}${ref?` (Ref / A/C No: ${ref})`:''}, kindly request your support regarding the above subject for ${reason}.\n\nSelf-attested copies of the required supporting documents are enclosed for verification. I shall be grateful for your prompt action.`,
   sign:'Yours faithfully,',
   name,mob,addr,ref,dt,isBn:false,isHi:false
  };
 }
 function getLetterDataRaw(){
  const t=val('fs-lt-tpl')||'bdo_bn';
  const isBn=t.endsWith('_bn');
  const name=ltOr('fs-lt-name',isBn?'[আপনার নাম]':'[Your Name]');
  const father=ltOr('fs-lt-father',isBn?'[পিতার নাম]':'[Father Name]');
  const mob=ltOr('fs-lt-mobile',isBn?'[মোবাইল নম্বর]':'[Mobile Number]');
  const ref=val('fs-lt-ref').trim();
  const off=ltOr('fs-lt-office',isBn?'[অফিস / ব্যাংক / স্কুলের নাম]':'[Office / Bank / School Name]');
  const reason=ltOr('fs-lt-reason',isBn?'কলেজ ভর্তি / স্কলারশিপ':'Higher Studies / Official Work');
  const addrBase=val('fs-lt-addr').trim();
  const dist=val('fs-lt-dist').trim(),state=val('fs-lt-state').trim(),pin=val('fs-lt-pin').trim();
  const addrParts=[addrBase,dist,state].filter(Boolean).join(', ');
  const addrFull=addrParts?(pin?`${addrParts} – ${pin}`:addrParts):(pin?`PIN – ${pin}`:'');
  const addr=addrFull||(isBn?'[ঠিকানা]':'[Full Address]');
  const dt=ltDateStr();
  const map={
   bdo_bn:{head:'আবেদনপত্র (OFFICIAL APPLICATION)',to:`মাননীয় সমষ্টি উন্নয়ন আধিকারিক (BDO) / প্রধান,\n${off}`,sub:`আয় ও বাসস্থান শংসাপত্রের জন্য আবেদন।`,sal:'মহাশয়,',body:`বিনীত নিবেদন এই যে, আমি ${name}, পিতা: ${father}, ঠিকানা: ${addr}। আমার ${reason}-এর জন্য একটি আয় ও বাসস্থান শংসাপত্রের একান্ত প্রয়োজন। যাচাইয়ের জন্য আধার, ভোটার ও রেশন কার্ডের স্বপ্রত্যয়িত কপি সংযুক্ত করা হলো।\n\nঅতএব মহাশয়ের নিকট বিনীত প্রার্থনা, আমায় উক্ত শংসাপত্র প্রদান করে বাধিত করবেন।`,sign:'বিনীত,',name,mob,addr,ref,dt,isBn},
   gd_bn:{head:'সাধারণ ডায়েরি আবেদন (GENERAL DIARY)',to:`মাননীয় ভারপ্রাপ্ত আধিকারিক (O.C.),\n${off}`,sub:`গুরুত্বপূর্ণ নথি হারানো সংক্রান্ত সাধারণ ডায়েরি (G.D.)।`,sal:'মহাশয়,',body:`বিনীত নিবেদন, আমি ${name}, পিতা: ${father}, ঠিকানা: ${addr}। গত ${dt} তারিখে আমার ${reason}${ref?` (নম্বর: ${ref})`:''} হারিয়ে গেছে।\n\nঅতএব অনুগ্রহ করে এই বিষয়ে একটি সাধারণ ডায়েরি (G.D.) নথিভুক্ত করে আমাকে একটি কপি প্রদান করে বাধিত করবেন।`,sign:'বিনীত,',name,mob,addr,ref,dt,isBn},
   ration_bn:{head:'তথ্য সংশোধনের আবেদনপত্র',to:`মাননীয় খাদ্য ও সরবরাহ আধিকারিক / সংশ্লিষ্ট কর্তৃপক্ষ,\n${off}`,sub:`রেশন কার্ড / ভোটার কার্ডের তথ্য সংশোধনের আবেদন।`,sal:'মহাশয়,',body:`বিনীত নিবেদন, আমি ${name}, পিতা: ${father}, ঠিকানা: ${addr}${ref?`, কার্ড নম্বর: ${ref}`:''}। আমার কার্ডে ${reason} সংক্রান্ত তথ্যটি ভুলভাবে মুদ্রিত হয়েছে। সঠিক প্রমাণপত্রের কপি সংযুক্ত করা হলো।\n\nঅতএব অনুগ্রহ করে তথ্যটি সংশোধন করে বাধিত করবেন।`,sign:'বিনীত,',name,mob,addr,ref,dt,isBn},
   bank_en:{head:'OFFICIAL BANK APPLICATION',to:`The Branch Manager,\n${off}`,sub:'Request for KYC / Mobile Number Update',sal:'Respected Sir/Madam,',body:`I, ${name} (S/O / D/O ${father}), hold a savings account${ref?` (A/C No: ${ref})`:''} at your branch. Kindly update my KYC / registered mobile number to ${mob} for ${reason}.\n\nSelf-attested copies of my Aadhaar and PAN card are attached for verification.`,sign:'Yours faithfully,',name,mob,addr,ref,dt,isBn},
   bdo_en:{head:'OFFICIAL APPLICATION',to:`The Block Development Officer (BDO) / Pradhan,\n${off}`,sub:'Request for Income & Residence Certificate',sal:'Respected Sir/Madam,',body:`I, ${name}, S/O or D/O ${father}, resident of ${addr}, urgently need an Income & Residence Certificate for ${reason}. Copies of my Aadhaar, Voter ID, and Ration Card are enclosed for verification.\n\nKindly issue the certificate at the earliest.`,sign:'Yours faithfully,',name,mob,addr,ref,dt,isBn},
   bonafide_en:{head:'STUDENT APPLICATION',to:`The Principal / Headmaster,\n${off}`,sub:'Request for Bonafide / Character Certificate',sal:'Respected Sir/Madam,',body:`I, ${name} (S/O / D/O ${father})${ref?`, Roll/Reg No: ${ref}`:''}, kindly request you to issue a Bonafide / Character Certificate required for ${reason}.\n\nI shall remain grateful for your kind cooperation.`,sign:'Yours obediently,',name,mob,addr,ref,dt,isBn},
   leave_en:{head:'LEAVE APPLICATION',to:`The Principal / Manager,\n${off}`,sub:'Application for Leave of Absence',sal:'Respected Sir/Madam,',body:`Due to ${reason}, I (${name}${ref?`, Ref/Roll: ${ref}`:''}) am unable to attend from ${dt}. Kindly grant me leave accordingly and oblige.`,sign:'Yours faithfully,',name,mob,addr,ref,dt,isBn},
   domicile_bn:{head:'বাসস্থান শংসাপত্র আবেদন (DOMICILE)',to:`মাননীয় সমষ্টি উন্নয়ন আধিকারিক (BDO) / মহকুমা শাসক (SDO),\n${off}`,sub:`স্থায়ী বাসিন্দা শংসাপত্রের (Domicile / Residential Certificate) জন্য আবেদন।`,sal:'মহাশয়,',body:`বিনীত নিবেদন এই যে, আমি ${name}, পিতা: ${father}, স্থায়ী ঠিকানা: ${addr}। আমি দীর্ঘদিন ধরে উক্ত ঠিকানায় বসবাস করছি। আমার ${reason}-এর জন্য একটি স্থায়ী বাসিন্দা শংসাপত্রের একান্ত প্রয়োজন।\n\nপ্রমাণপত্র হিসেবে আধার কার্ড, ভোটার কার্ড ও জমির/বাসস্থানের নথির স্বপ্রত্যয়িত কপি সংযুক্ত করা হলো। অতএব অনুগ্রহ করে উক্ত শংসাপত্র প্রদান করে বাধিত করবেন।`,sign:'বিনীত,',name,mob,addr,ref,dt,isBn},
   cheque_en:{head:'OFFICIAL BANK APPLICATION',to:`The Branch Manager,\n${off}`,sub:'Request for Cheque Book Issue / Account Closure',sal:'Respected Sir/Madam,',body:`I, ${name} (S/O / D/O ${father}), maintain savings account${ref?` (A/C No: ${ref})`:''} at your branch. I kindly request you to process ${reason} for my account at the earliest.\n\nSelf-attested KYC copies and passbook details are enclosed for verification.`,sign:'Yours faithfully,',name,mob,addr,ref,dt,isBn},
   tc_en:{head:'STUDENT APPLICATION',to:`The Principal / Headmaster,\n${off}`,sub:'Request for Transfer / CLC / Migration Certificate',sal:'Respected Sir/Madam,',body:`I, ${name} (S/O / D/O ${father})${ref?`, Roll/Reg No: ${ref}`:''}, am/was a bonafide student of your institution. I urgently require my Transfer / CLC / Migration Certificate for ${reason}.\n\nAll library and institutional dues have been cleared. Kindly issue the certificate at the earliest.`,sign:'Yours obediently,',name,mob,addr,ref,dt,isBn},
   fee_en:{head:'SCHOLARSHIP / FEE APPLICATION',to:`The Principal / Competent Authority,\n${off}`,sub:'Request for Tuition Fee Concession / Scholarship Verification',sal:'Respected Sir/Madam,',body:`I, ${name} (S/O / D/O ${father})${ref?`, Roll/App ID: ${ref}`:''}, humbly request fee concession / scholarship verification due to ${reason}. My family income certificate and latest marksheet are enclosed for your kind consideration.`,sign:'Yours obediently,',name,mob,addr,ref,dt,isBn},
   office_leave_en:{head:'LEAVE APPLICATION',to:`The Manager / HR Department,\n${off}`,sub:'Request for Casual / Medical Leave',sal:'Respected Sir/Madam,',body:`I, ${name}${ref?` (Employee ID: ${ref})`:''}, kindly request leave starting from ${dt} due to ${reason}. Pending tasks will be coordinated smoothly during my absence. Kindly approve my leave.`,sign:'Yours sincerely,',name,mob,addr,ref,dt,isBn},
   resign_en:{head:'RESIGNATION LETTER',to:`The Manager / HR Department,\n${off}`,sub:'Formal Notice of Resignation',sal:'Respected Sir/Madam,',body:`Please accept this letter as formal notice of my resignation from my position${ref?` (Emp ID: ${ref})`:''}, effective as per notice policy from ${dt}, due to ${reason}.\n\nI sincerely appreciate the opportunities and support provided during my tenure and will ensure a smooth handover.`,sign:'Yours sincerely,',name,mob,addr,ref,dt,isBn},
   atm_en:{head:'OFFICIAL BANK APPLICATION',to:`The Branch Manager,\n${off}`,sub:'Request for New ATM Debit Card / Passbook',sal:'Respected Sir/Madam,',body:`I, ${name}, hold a savings account${ref?` (A/C No: ${ref})`:''} at your branch. Kindly issue a new ATM Debit Card / updated Passbook for ${reason}.`,sign:'Yours faithfully,',name,mob,addr,ref,dt,isBn}
  };
  return map[t]||map.bdo_bn;
 }
 function getLetterData(){
  const base=getLetterDataRaw();
  if(ltLang==='auto')return base;
  if(ltLang==='bn'&&base.isBn)return base;
  if(ltLang==='en'&&!base.isBn&&!base.isHi)return base;
  return convertLetterLang(base,ltLang);
 }
 function buildFormLetter(){
  const d=getLetterData();
  return `${d.isBn?'':'To,\n'}${d.to}\n\n${d.isBn?'বিষয়: ':'Subject: '}${d.sub}\n\n${d.sal}\n${d.body}\n\n${d.sign}\n${d.name}\n${d.isBn?'ঠিকানা':'Address'}: ${d.addr}\n${d.isBn?'মোবাইল':'Mobile'}: ${d.mob}\n${d.isBn?'তারিখ':'Date'}: ${d.dt}`;
 }
 function renderLetterHtml(d){
  const isBW=ltTheme==='#111827';
  const bandBg=isBW?'#f3f4f6':ltTheme+'14';
  const borderCol=ltTheme;
  return `<div style="font-family:'DM Sans','Noto Sans Bengali',Georgia,serif;color:#111827;line-height:1.8;font-size:15px;border:${isBW?'1.5px solid #111827':'1px solid #cbd5e1'};border-top:${isBW?'5px solid #111827':`7px solid ${borderCol}`};padding:26px 28px;border-radius:6px;background:#fff">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:${isBW?'3px double':'2.5px solid'} ${borderCol};padding-bottom:12px;margin-bottom:20px;gap:12px;flex-wrap:wrap">
      <div>
        <div style="font-weight:900;font-size:19px;letter-spacing:.04em;color:${borderCol}">${escHtml(d.head)}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px">${d.ref?`Ref / No: <strong>${escHtml(d.ref)}</strong>`:(d.isBn?'সংশ্লিষ্ট কর্তৃপক্ষের নিকট আবেদন':'Formal Written Request')}</div>
      </div>
      <div style="font-size:13px;font-weight:700;color:#1e293b;background:${bandBg};padding:4px 10px;border-radius:6px">${d.isBn?'তারিখ':'Date'}: ${escHtml(d.dt)}</div>
    </div>
    <div style="margin-bottom:16px;white-space:pre-line;padding-left:10px;border-left:2px solid #cbd5e1"><strong>${d.isBn?'':'To,'}</strong>${d.isBn?'':'\n'}${escHtml(d.to)}</div>
    <div style="background:${bandBg};border-left:4px solid ${borderCol};padding:10px 14px;margin:16px 0;font-weight:800;color:#0f172a;border-radius:0 8px 8px 0">
      ${d.isBn?'বিষয়: ':'Subject: '}${escHtml(d.sub)}
    </div>
    <p style="margin:16px 0 8px;font-weight:700">${escHtml(d.sal)}</p>
    <p style="margin:0 0 26px;white-space:pre-line;text-align:justify">${escHtml(d.body)}</p>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:36px;gap:16px;flex-wrap:wrap">
      <div style="font-size:12px;color:#64748b;border-top:1px dashed #cbd5e1;padding-top:6px">
        ${d.isBn?'<strong>সংযুক্তি:</strong> স্বপ্রত্যয়িত প্রমাণপত্রের কপি':'<strong>Enclosures:</strong> Self-attested supporting copies'}
      </div>
      <div style="min-width:225px;border-top:1.8px solid ${borderCol};padding-top:8px">
        <div style="font-size:13px;color:#475569">${escHtml(d.sign)}</div>
        <div style="font-weight:900;font-size:16.5px;color:${borderCol}">${escHtml(d.name)}</div>
        <div style="font-size:13px;color:#334155">${d.isBn?'মোবাইল':'Mobile'}: ${escHtml(d.mob)}</div>
        <div style="font-size:12.5px;color:#475569">${escHtml(d.addr)}</div>
      </div>
    </div>
  </div>`;
 }
 function updateLetterView(){
  const d=getLetterData();
  if($('fs-lt-sheet'))$('fs-lt-sheet').style.borderTopColor=ltTheme;
  if($('fs-lt-pv'))$('fs-lt-pv').innerHTML=renderLetterHtml(d);
 }
 all('[data-lt-theme]').forEach(b=>b.onclick=()=>{
  ltTheme=b.dataset.ltTheme;
  all('[data-lt-theme]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ltTheme===ltTheme)));
  updateLetterView();
 });
 all('[data-lt-lang]').forEach(b=>b.onclick=()=>{
  ltLang=b.dataset.ltLang;
  all('[data-lt-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ltLang===ltLang)));
  updateLetterView();
 });
 const ltIds=['fs-lt-tpl','fs-lt-date','fs-lt-name','fs-lt-father','fs-lt-mobile','fs-lt-ref','fs-lt-office','fs-lt-reason','fs-lt-dist','fs-lt-state','fs-lt-addr','fs-lt-pin'];
 if($('fs-lt-date'))$('fs-lt-date').value=new Date().toISOString().slice(0,10);
 ltIds.forEach(id=>{if($(id)){$(id).addEventListener('input',updateLetterView);$(id).addEventListener('change',updateLetterView);}});
 if($('fs-lt-pull'))$('fs-lt-pull').onclick=()=>{
  if(val('pf-name'))$('fs-lt-name').value=val('pf-name');
  if(val('pf-father'))$('fs-lt-father').value=val('pf-father');
  if(val('pf-mobile'))$('fs-lt-mobile').value=val('pf-mobile');
  if(val('pf-addr'))$('fs-lt-addr').value=val('pf-addr');
  if(val('pf-pin')&&$('fs-lt-pin'))$('fs-lt-pin').value=val('pf-pin');
  if(val('pf-roll'))$('fs-lt-ref').value=val('pf-roll');
  updateLetterView();toast('✓ Auto-filled from Scratchpad!');
 };
 async function buildLetterPdfBlob(){
  if(!window.PDFLib){
   await new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='./pdf-assets/write.js';s.onload=res;s.onerror=rej;document.head.append(s);
   });
  }
  const d=getLetterData();
  const isBW=ltTheme==='#111827';
  const lblDate=d.isBn?'তারিখ':d.isHi?'दिनांक':'Date';
  const lblSub=d.isBn?'বিষয়: ':d.isHi?'विषय: ':'Subject: ';
  const lblMob=d.isBn?'মোবাইল':d.isHi?'मोबाइल':'Mobile';
  const lblEnc=d.isBn?'সংযুক্তি: স্বপ্রত্যয়িত প্রমাণপত্রের কপি':d.isHi?'संलग्नक: स्व-प्रमाणित दस्तावेज़ की प्रतियाँ':'Enclosures: Self-attested supporting copies';
  const lblRefSub=d.isBn?'সংশ্লিষ্ট কর্তৃপক্ষের নিকট আবেদন':d.isHi?'सक्षम प्राधिकारी के समक्ष आवेदन':'Formal Written Request';
  const W=1240,H=1754,M=92,CW=W-M*2;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  // Subtle executive A4 border + top accent bar
  ctx.strokeStyle=isBW?'#111827':'#cbd5e1';ctx.lineWidth=isBW?2.5:1.5;ctx.strokeRect(40,40,W-80,H-80);
  ctx.fillStyle=ltTheme;ctx.fillRect(40,40,W-80,isBW?10:16);
  const ff='"DM Sans","Noto Sans Bengali","Noto Sans Devanagari",Georgia,sans-serif';
  let y=96;
  // Header
  ctx.fillStyle=ltTheme;ctx.font=`800 31px ${ff}`;ctx.textBaseline='top';
  ctx.fillText(d.head,M,y,CW-260);
  const dtTxt=`${lblDate}: ${d.dt}`;
  ctx.font=`700 21px ${ff}`;
  const dtW=ctx.measureText(dtTxt).width+28;
  ctx.fillStyle=isBW?'#f3f4f6':ltTheme+'16';ctx.fillRect(W-M-dtW,y-2,dtW,38);
  ctx.fillStyle='#1e293b';ctx.textAlign='center';
  ctx.fillText(dtTxt,W-M-dtW/2,y+7);
  ctx.textAlign='left';y+=46;
  ctx.fillStyle='#475569';ctx.font=`600 19px ${ff}`;
  ctx.fillText(d.ref?`Ref / No: ${d.ref}`:lblRefSub,M,y);
  y+=38;
  ctx.strokeStyle=ltTheme;ctx.lineWidth=isBW?3:3.5;
  ctx.beginPath();ctx.moveTo(M,y);ctx.lineTo(W-M,y);ctx.stroke();
  if(isBW){ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(M,y+7);ctx.lineTo(W-M,y+7);ctx.stroke();y+=8;}
  y+=44;
  // Helper for crisp word wrapping (supports Bengali, Hindi & English!)
  const wrap=(text,font,maxW)=>{
   ctx.font=font;const out=[];
   for(const para of String(text||'').split('\n')){
    if(!para.trim()){out.push('');continue;}
    let line='';
    for(const word of para.split(' ')){
     const test=line?line+' '+word:word;
     if(ctx.measureText(test).width>maxW&&line){out.push(line);line=word;}
     else line=test;
    }
    if(line)out.push(line);
   }
   return out;
  };
  // To block with subtle left accent rule
  const toStartY=y;
  ctx.fillStyle='#111827';
  const toTxt=(d.isBn||d.isHi?'':'To,\n')+d.to;
  for(const ln of wrap(toTxt,`700 24px ${ff}`,CW-24)){ctx.fillText(ln,M+18,y);y+=36;}
  ctx.fillStyle='#cbd5e1';ctx.fillRect(M,toStartY+2,4,Math.max(24,y-toStartY-8));
  y+=32;
  // Subject highlight band
  const subLines=wrap(`${lblSub}${d.sub}`,`800 24px ${ff}`,CW-48);
  const subH=subLines.length*36+26;
  ctx.fillStyle=isBW?'#f3f4f6':ltTheme+'16';ctx.fillRect(M,y,CW,subH);
  ctx.fillStyle=ltTheme;ctx.fillRect(M,y,8,subH);
  ctx.fillStyle='#0f172a';let sy=y+14;
  for(const ln of subLines){ctx.fillText(ln,M+26,sy);sy+=36;}
  y+=subH+42;
  // Salutation
  ctx.fillStyle='#111827';ctx.font=`700 24px ${ff}`;ctx.fillText(d.sal,M,y);y+=44;
  // Body (balanced, tight line-height — zero awkward voids!)
  ctx.fillStyle='#1f2937';ctx.font=`500 24px ${ff}`;
  for(const ln of wrap(d.body,`500 24px ${ff}`,CW)){
   if(!ln){y+=18;continue;}
   ctx.fillText(ln,M,y);y+=40;
  }
  // Natural Signature + Enclosures block right below the body (NO huge empty bottom gap!)
  y+=92;
  const sx=W-M-390;
  ctx.fillStyle='#64748b';ctx.font=`600 19px ${ff}`;
  ctx.fillText(lblEnc,M,y+24,CW-420);
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(M,y+10);ctx.lineTo(M+380,y+10);ctx.stroke();
  ctx.strokeStyle=ltTheme;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(sx,y);ctx.lineTo(W-M,y);ctx.stroke();
  y+=16;
  ctx.fillStyle='#475569';ctx.font=`600 21px ${ff}`;ctx.fillText(d.sign,sx,y);y+=34;
  ctx.fillStyle=ltTheme;ctx.font=`800 26px ${ff}`;ctx.fillText(d.name,sx,y,390);y+=36;
  ctx.fillStyle='#334155';ctx.font=`600 20px ${ff}`;ctx.fillText(`${lblMob}: ${d.mob}`,sx,y,390);y+=30;
  ctx.fillStyle='#475569';ctx.font=`500 19px ${ff}`;
  for(const ln of wrap(d.addr,`500 19px ${ff}`,390)){ctx.fillText(ln,sx,y);y+=27;}

  const jpg=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.93));
  const pdfDoc=await window.PDFLib.PDFDocument.create();
  const img=await pdfDoc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
  const page=pdfDoc.addPage([595.28,841.89]); // A4 exact pt
  page.drawImage(img,{x:0,y:0,width:595.28,height:841.89});
  const bytes=await pdfDoc.save();
  return new Blob([bytes],{type:'application/pdf'});
 }
 if($('fs-lt-pdf'))$('fs-lt-pdf').onclick=async()=>{
  const btn=$('fs-lt-pdf'),orig=btn.textContent;
  btn.disabled=true;btn.textContent='Building PDF…';
  try{
   const blob=await buildLetterPdfBlob();
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);
   a.download=`${(val('fs-lt-name')||'application').replace(/[^a-zA-Z0-9_-]/g,'_')}-${val('fs-lt-tpl')}.pdf`;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   toast('✓ A4 Letter PDF downloaded!');
  }catch{toast('Could not generate PDF — try Print or Word (.doc).');}
  finally{btn.disabled=false;btn.textContent=orig;}
 };
 if($('fs-lt-view'))$('fs-lt-view').onclick=()=>{
  const inner=renderLetterHtml(getLetterData());
  $('fs-lt-dlg-body').innerHTML=inner;
  $('fs-lt-dlg').showModal();
 };
 if($('fs-lt-dlg-close'))$('fs-lt-dlg-close').onclick=()=>$('fs-lt-dlg').close();
 if($('fs-lt-dlg-print'))$('fs-lt-dlg-print').onclick=()=>$('fs-lt-print').click();
 if($('fs-lt-copy'))$('fs-lt-copy').onclick=()=>copyText(buildFormLetter(),'Letter copied');
 if($('fs-lt-wa'))$('fs-lt-wa').onclick=()=>window.open(`https://wa.me/?text=${encodeURIComponent(buildFormLetter())}`,'_blank','noopener');
 if($('fs-lt-print'))$('fs-lt-print').onclick=()=>{
  const inner=renderLetterHtml(getLetterData());
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Official Application</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{margin:0;background:#fff}</style></head><body onload="setTimeout(()=>{window.focus();window.print();},150)">${inner}</body></html>`;
  const tab=window.open('','_blank');
  if(!tab)return toast('Popup blocked — copy or download Word (.doc).');
  tab.opener=null;tab.document.open();tab.document.write(html);tab.document.close();
 };
 if($('fs-lt-doc'))$('fs-lt-doc').onclick=()=>{
  const inner=renderLetterHtml(getLetterData());
  const wordHtml=`<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'><title>Application</title></head><body style="padding:20px">${inner}</body></html>`;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',wordHtml],{type:'application/msword'}));
  a.download=`${(val('fs-lt-name')||'application').replace(/[^a-zA-Z0-9_-]/g,'_')}-${val('fs-lt-tpl')}.doc`;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('✓ Word (.doc) file downloaded!');
 };
 if($('fs-lt-polish'))$('fs-lt-polish').onclick=()=>{
  const el=$('fs-lt-reason');
  if(!el||!el.value.trim())return toast('Write a brief reason/message first.');
  let s=el.value.trim().replace(/\s{2,}/g,' ').replace(/\s+([,.;:?!])/g,'$1');
  s=s.replace(/\bpls\b|\bplz\b/gi,'please').replace(/\bthx\b|\bty\b/gi,'thank you').replace(/\bi\b/g,'I').replace(/\bamt\b/gi,'amount').replace(/\bac\b|\ba\/c\b/gi,'account').replace(/\bno\b(?=\s*\d)/gi,'No.');
  if(!/[.।?!]$/.test(s))s+=/[\u0980-\u09ff\u0900-\u097f]/.test(s)?'।':'.';
  el.value=s.charAt(0).toUpperCase()+s.slice(1);
  updateLetterView();toast('⚡ Letter tone cleaned & polished!');
 };
 if($('fs-lt-copy-ai'))$('fs-lt-copy-ai').onclick=async()=>{
  const d=getLetterData();
  const langName=d.lang==='bn'?'Bengali (বাংলা)':d.lang==='hi'?'Hindi (हिन्दी)':'English';
  const prompt=[
   `You are an expert official letter writer in India. Write a crisp, polite, ready-to-print ${langName} formal application.`,
   `To / Office: ${d.office||'[Office / Bank / BDO / School]'}`,
   `Subject / Purpose: ${d.reason||'[Purpose]'}`,
   `Applicant Name: ${d.name||'[Name]'}`,
   d.addr?`Address: ${d.addr}`:'',
   d.mobile?`Mobile: ${d.mobile}`:'',
   '',
   'Keep it concise (1 A4 page), respectful, grammatically spotless, and include a clear Request & Enclosures line.'
  ].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(prompt);toast('✓ AI Prompt copied! Paste in Gemini or ChatGPT free.');}catch{toast('Copy failed — try again.');}
 };
 if($('fs-lt-clear'))$('fs-lt-clear').onclick=()=>{
  ['fs-lt-name','fs-lt-father','fs-lt-mobile','fs-lt-ref','fs-lt-office','fs-lt-reason','fs-lt-dist','fs-lt-addr','fs-lt-pin'].forEach(id=>{if($(id))$(id).value='';});
  updateLetterView();toast('Cleared letter form.');
 };
 updateLetterView();

 window.addEventListener('hashchange',openMode);
 openMode();
})();
