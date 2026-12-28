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
 async function loadStampFile(file){
  if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)&&!/\.(jpe?g|png|webp)$/i.test(file.name)){
   return toast('Choose JPG, PNG or WebP document copy.');
  }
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
  const maxW=1400,scale=Math.min(1,maxW/Math.max(stampImg.naturalWidth,stampImg.naturalHeight));
  cv.width=Math.max(1,Math.round(stampImg.naturalWidth*scale));
  cv.height=Math.max(1,Math.round(stampImg.naturalHeight*scale));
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

  ctx.save();
  ctx.translate(px,py);ctx.rotate(angle);ctx.globalAlpha=alpha;
  ctx.fillStyle=color;ctx.strokeStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=[label];
  if(purpose)lines.push(purpose);
  if(sign)lines.push(sign);
  if(date)lines.push('Date: '+date);
  const maxTW=Math.max(...lines.map((l,i)=>{ctx.font=i===0?`800 ${sizePx}px sans-serif`:`650 ${Math.round(sizePx*.62)}px sans-serif`;return ctx.measureText(l).width;}));
  const hasRealSign=stampSignHasInk||!!stampSignImg;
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
 $('fs-stamp-file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadStampFile(f);};
 $('fs-stamp-clear').onclick=()=>{stampImg=null;$('fs-stamp-work').hidden=true;$('fs-stamp-drop').hidden=false;};
 $('fs-stamp-dl').onclick=()=>{
  if(!stampImg)return;
  $('fs-stamp-cv').toBlob(b=>{
   if(!b)return;
   const a=el('a');a.href=URL.createObjectURL(b);a.download='self-attested-doc.jpg';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   toast('✓ Downloaded self-attested-doc.jpg');
  },'image/jpeg',.94);
 };
 $('fs-stamp-print').onclick=()=>{
  if(!stampImg)return;
  const u=$('fs-stamp-cv').toDataURL('image/jpeg',.92);
  const w=window.open('','_blank');
  if(!w)return toast('Allow popup to print.');
  w.document.write(`<img src="${u}" style="max-width:100%" onload="window.print()">`);w.document.close();
 };
 for(const id of ['fs-st-label','fs-st-purpose','fs-st-sign','fs-st-date','fs-st-color','fs-st-alpha','fs-st-angle','fs-st-size','fs-st-x','fs-st-y']){
  $(id).addEventListener('input',drawStamp);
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
   for(let i=0;i<d.length;i+=4){
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const lb=Math.max(40,.299*bg[i]+.587*bg[i+1]+.114*bg[i+2]);
    if(lum/lb<0.78||lum<120){d[i]=ri;d[i+1]=gi;d[i+2]=bi;d[i+3]=245;}
    else{d[i]=255;d[i+1]=255;d[i+2]=255;d[i+3]=0;}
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

 /* ===== 5. QUICK LETTERS ===== */
 const lWrap=$('fs-letter-list');
 LETTERS.forEach(item=>{
  const card=el('div',null,'fs-card');
  const head=el('div',null,'fs-row');head.style.justifyContent='space-between';
  head.append(el('h3',item.title),mkBtn('Copy Template',()=>copyText(item.text,item.title),'fs-chip'));
  const pre=el('textarea');pre.readOnly=true;pre.value=item.text;pre.rows=6;
  card.append(head,pre);lWrap.append(card);
 });

 window.addEventListener('hashchange',openMode);
 openMode();
})();
