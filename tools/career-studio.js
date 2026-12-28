/* Career & Docs Studio — Pro Resume/Biodata Builder (4 Templates, Photo, Sign, PDF/Word), ATS Matcher & Letters. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('career-studio');
 const all=q=>Array.from(root.querySelectorAll(q));
 const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const MODES={
  biodata:['Biodata & CV','বায়োডাটা','Pro Resume & Marriage Biodata Studio (10 Free Pro Templates + PDF/Word)','Build executive Job Resumes, Fresher Biodatas or Marriage Biodatas with 40+ roles (or custom), photo, signature & PDF/Word export.','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0'],
  ats:['ATS Checker','ATS স্কোর','Offline Resume ATS & Keyword Matcher','Compare your resume against any Job Description — 100% locally.','M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11']
 };
 const KEYS=Object.keys(MODES);
 let mode='biodata',toastTimer=0,theme='#4f46e5',lastMissing=[];
 let bioPhotoUrl='',bioSignUrl='';
 const val=id=>$(id)?.value?.trim()||'';
 const toast=m=>{$('cs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('cs-toast').textContent='';},3200);};
 const todayStr=()=>{const d=new Date();return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;};

 KEYS.forEach(k=>{
  const [name,bn,,,path]=MODES[k];
  const b=document.createElement('button');b.type='button';b.dataset.mode=k;
  b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
  b.onclick=()=>{if(location.hash!=='#'+k)history.pushState(null,'','#'+k);openMode();};
  $('cs-modes').append(b);
 });

 function applyTheme(color){
  theme=color;
  all('[data-cs-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.csTheme===color)));
  if($('cs-theme-custom')&&/^#[0-9a-f]{6}$/i.test(color))$('cs-theme-custom').value=color;
  if($('ats-bar'))$('ats-bar').style.background=color;
  renderBio();
 }
 all('[data-cs-theme]').forEach(b=>b.onclick=()=>applyTheme(b.dataset.csTheme));
 if($('cs-theme-custom'))$('cs-theme-custom').oninput=e=>applyTheme(e.target.value);

 function openMode(){
  const h=location.hash.slice(1);mode=KEYS.includes(h)?h:'biodata';
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('cs-title').textContent=MODES[mode][2];$('cs-hint').textContent=MODES[mode][3];
 }

 /* ===== 1. PRO BIODATA & CV BUILDER ===== */
 const FONT_MAP={
  sans:"'DM Sans','Noto Sans Bengali',sans-serif",
  geo:"'Space Grotesk','DM Sans','Noto Sans Bengali',sans-serif",
  serif:"Georgia,'Noto Sans Bengali',serif",
  times:"'Times New Roman','Noto Sans Bengali',serif"
 };
 function updateBioLabels(){
  const type=val('bio-type')||'cv';
  const isM=type==='marriage',isF=type==='fresher';
  if($('lbl-bio-s1'))$('lbl-bio-s1').childNodes[0].textContent=isM?'Family Details (পারিবারিক তথ্য)':isF?'Career Objective (ক্যারিয়ার লক্ষ্য)':'Professional Summary (সারসংক্ষেপ)';
  if($('lbl-bio-s2'))$('lbl-bio-s2').childNodes[0].textContent=isM?'Education & Occupation (শিক্ষা ও পেশা)':'Education (শিক্ষাগত যোগ্যতা)';
  if($('lbl-bio-s3'))$('lbl-bio-s3').childNodes[0].textContent=isM?'Expectations / About Me (প্রত্যাশা)':isF?'Technical & Soft Skills (দক্ষতা)':'Skills & Experience (দক্ষতা ও অভিজ্ঞতা)';
  if($('lbl-bio-s4'))$('lbl-bio-s4').childNodes[0].textContent=isM?'Hobbies & Interests (শখ — ঐচ্ছিক)':'Projects / Achievements (ঐচ্ছিক)';
  if($('lbl-bio-extra'))$('lbl-bio-extra').childNodes[0].textContent=isM?'Height / Religion / Caste':'Languages / Extra Info';
 }
 function getBioData(){
  const type=val('bio-type')||'cv';
  const tpl=val('bio-tpl')||'modern';
  const fontKey=val('bio-font')||'sans';
  const photoShape=val('bio-photo-shape')||'rounded';
  const isM=type==='marriage',isF=type==='fresher';
  const tag=isM?'MARRIAGE BIODATA':isF?'FRESHER BIODATA':'CURRICULUM VITAE';
  const s1Lbl=isM?'Family Details':isF?'Career Objective':'Professional Summary';
  const s2Lbl=isM?'Education & Occupation':'Education';
  const s3Lbl=isM?'Expectations / About Me':isF?'Technical & Soft Skills':'Skills & Experience';
  const dob=val('bio-dob');
  const dobFmt=dob?dob.split('-').reverse().join('/'):'';
  return {
   type,tpl,fontKey,fontCss:FONT_MAP[fontKey]||FONT_MAP.sans,photoShape,isM,tag,
   name:val('bio-name')||'Your Full Name',
   role:val('bio-role'),
   phone:val('bio-phone'),
   email:val('bio-email'),
   addr:val('bio-addr'),
   link:val('bio-link'),
   place:val('bio-place'),
   dob:dobFmt,
   status:val('bio-status'),
   extra:val('bio-extra'),
   s1Lbl,s1:val('bio-s1')||'—',
   s2Lbl,s2:val('bio-s2')||'—',
   s3Lbl,s3:val('bio-s3')||'—',
   s4Lbl:isM?'Hobbies & Interests':'Projects / Achievements',
   s4:val('bio-s4'),
   decl:!!$('bio-decl')?.checked,
   dt:todayStr(),
   photo:bioPhotoUrl,
   sign:bioSignUrl
  };
 }

 function buildBioHtml(d){
  const col=d.tpl==='classic'?'#111827':theme;
  const soft=d.tpl==='classic'?'#f3f4f6':col+'14';
  const ff=d.tpl==='classic'?"Georgia,'Times New Roman','Noto Sans Bengali',serif":d.tpl==='royal'&&d.fontKey==='sans'?"Georgia,'Noto Sans Bengali',serif":d.fontCss;
  const pRad=d.photoShape==='circle'?'50%':d.photoShape==='square'?'0px':d.photoShape==='arch'?'50% 50% 10px 10px':'8px';
  const pSize=d.photoShape==='circle'?'width:104px;height:104px;':'width:96px;height:118px;';
  const pBorder=d.tpl==='sidebar'||d.tpl==='banner'||d.tpl==='creative'?'#fff':col;
  const photoHtml=d.photo?`<img src="${d.photo}" alt="Photo" style="${pSize}object-fit:cover;border-radius:${d.tpl==='royal'&&d.photoShape==='rounded'?'50% 50% 10px 10px':pRad};border:2.5px solid ${pBorder};flex-shrink:0;background:#fff">`:'';
  const signHtml=d.sign?`<img src="${d.sign}" alt="Signature" style="max-height:46px;max-width:160px;object-fit:contain;display:block;margin-left:auto">`:'';
  const declBlock=d.decl?`
   <div style="margin-top:22px;padding-top:12px;border-top:1.5px solid #cbd5e1;font-size:12.5px;color:#334155">
    <div style="margin-bottom:14px"><strong>Declaration:</strong> I hereby declare that all information provided above is true and correct to the best of my knowledge and belief.</div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
     <div><strong>Place:</strong> ${esc(d.place||d.addr||'—')}<br><strong>Date:</strong> ${esc(d.dt)}</div>
     <div style="text-align:right;min-width:150px">${signHtml}<div style="border-top:1.5px solid ${col};margin-top:4px;padding-top:3px;font-weight:800;color:${col}">${esc(d.name)}</div></div>
    </div>
   </div>`:'';

  if(d.tpl==='sidebar'){
   return `<div style="font-family:${ff};display:grid;grid-template-columns:215px 1fr;min-height:600px;background:#fff;color:#1f2937">
    <div style="background:${col};color:#fff;padding:22px 16px;display:flex;flex-direction:column;gap:14px">
     ${photoHtml?`<div style="text-align:center">${photoHtml}</div>`:''}
     <div>
      <div style="font-size:10.5px;letter-spacing:.14em;opacity:.85;font-weight:800">${esc(d.tag)}</div>
      <div style="font-size:21px;font-weight:900;line-height:1.15;margin-top:4px">${esc(d.name)}</div>
      ${d.role?`<div style="font-size:12.5px;opacity:.92;margin-top:4px;font-weight:600">${esc(d.role)}</div>`:''}
     </div>
     <div style="border-top:1px solid #ffffff44;padding-top:10px;font-size:12px;line-height:1.65;word-break:break-word">
      <div style="font-weight:800;letter-spacing:.08em;font-size:10.5px;opacity:.85;margin-bottom:4px">CONTACT</div>
      ${d.phone?`<div>📞 ${esc(d.phone)}</div>`:''}
      ${d.email?`<div>✉ ${esc(d.email)}</div>`:''}
      ${d.link?`<div>🔗 ${esc(d.link)}</div>`:''}
      ${d.addr?`<div>📍 ${esc(d.addr)}</div>`:''}
     </div>
     <div style="border-top:1px solid #ffffff44;padding-top:10px;font-size:12px;line-height:1.65">
      <div style="font-weight:800;letter-spacing:.08em;font-size:10.5px;opacity:.85;margin-bottom:4px">PERSONAL</div>
      ${d.dob?`<div><strong>DOB:</strong> ${esc(d.dob)}</div>`:''}
      ${d.status?`<div>${esc(d.status)}</div>`:''}
      ${d.extra?`<div>${esc(d.extra)}</div>`:''}
     </div>
    </div>
    <div style="padding:24px;display:flex;flex-direction:column;gap:14px">
     <div><div style="font-size:12px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:7px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
     <div><div style="font-size:12px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:7px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
     <div><div style="font-size:12px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:7px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
     ${d.s4?`<div><div style="font-size:12px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:7px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
     ${declBlock}
    </div>
   </div>`;
  }

  if(d.tpl==='creative'){
   const contactPills=[d.phone,d.email,d.link,d.addr].filter(Boolean).map(x=>`<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:#ffffff1c;border:1px solid #ffffff33;font-size:11.5px;color:#f8fafc">${esc(x)}</span>`).join(' ');
   const meta=[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join('  •  ');
   return `<div style="font-family:${ff};background:#fff;color:#0f172a;overflow:hidden">
    <div style="background:#0f172a;color:#fff;padding:24px 26px;border-bottom:6px solid ${col};display:flex;justify-content:space-between;align-items:center;gap:16px">
     <div style="flex:1;min-width:0">
      <div style="display:inline-block;padding:2px 9px;border-radius:999px;background:${col};color:#fff;font-size:10.5px;font-weight:800;letter-spacing:.12em">${esc(d.tag)}</div>
      <h2 style="font-size:30px;margin:8px 0 2px;line-height:1.12;color:#fff">${esc(d.name)}</h2>
      ${d.role?`<div style="font-size:15px;font-weight:700;color:#cbd5e1;margin-bottom:8px">${esc(d.role)}</div>`:''}
      <div style="display:flex;flex-wrap:wrap;gap:5px">${contactPills}</div>
      ${meta?`<div style="font-size:11.5px;color:#94a3b8;margin-top:6px">${meta}</div>`:''}
     </div>
     ${photoHtml}
    </div>
    <div style="padding:22px 26px;display:grid;gap:14px">
     <div><div style="display:flex;align-items:center;gap:8px;color:#0f172a;font-weight:900;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase"><span style="width:10px;height:10px;border-radius:2px;background:${col};display:inline-block"></span>${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6;padding-left:18px;border-left:2px solid #e2e8f0">${esc(d.s1)}</p></div>
     <div><div style="display:flex;align-items:center;gap:8px;color:#0f172a;font-weight:900;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase"><span style="width:10px;height:10px;border-radius:2px;background:${col};display:inline-block"></span>${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6;padding-left:18px;border-left:2px solid #e2e8f0">${esc(d.s2)}</p></div>
     <div><div style="display:flex;align-items:center;gap:8px;color:#0f172a;font-weight:900;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase"><span style="width:10px;height:10px;border-radius:2px;background:${col};display:inline-block"></span>${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6;padding-left:18px;border-left:2px solid #e2e8f0">${esc(d.s3)}</p></div>
     ${d.s4?`<div><div style="display:flex;align-items:center;gap:8px;color:#0f172a;font-weight:900;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase"><span style="width:10px;height:10px;border-radius:2px;background:${col};display:inline-block"></span>${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6;padding-left:18px;border-left:2px solid #e2e8f0">${esc(d.s4)}</p></div>`:''}
     ${declBlock}
    </div>
   </div>`;
  }

  if(d.tpl==='split'){
   return `<div style="font-family:${ff};background:#fff;color:#0f172a;border-left:10px solid ${col};padding:24px 26px">
    <div style="display:grid;grid-template-columns:1fr auto;gap:16px;align-items:center;padding-bottom:14px;border-bottom:2px solid ${col}">
     <div>
      <div style="font-size:11px;font-weight:800;letter-spacing:.14em;color:${col}">${esc(d.tag)}</div>
      <h2 style="font-size:29px;margin:3px 0 2px;line-height:1.12">${esc(d.name)}</h2>
      ${d.role?`<div style="font-size:15px;font-weight:700;color:#334155">${esc(d.role)}</div>`:''}
     </div>
     ${photoHtml}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;background:${soft};padding:10px 14px;border-radius:8px;margin:12px 0 16px;font-size:12px;color:#334155">
     ${d.phone?`<div><strong>Phone:</strong> ${esc(d.phone)}</div>`:''}
     ${d.email?`<div><strong>Email:</strong> ${esc(d.email)}</div>`:''}
     ${d.dob?`<div><strong>DOB:</strong> ${esc(d.dob)}</div>`:''}
     ${d.status?`<div><strong>Status:</strong> ${esc(d.status)}</div>`:''}
     ${d.extra?`<div><strong>Info:</strong> ${esc(d.extra)}</div>`:''}
     ${d.link?`<div><strong>Link:</strong> ${esc(d.link)}</div>`:''}
     ${d.addr?`<div style="grid-column:1/-1"><strong>Address:</strong> ${esc(d.addr)}</div>`:''}
    </div>
    <div style="display:grid;gap:14px">
     <div><div style="font-weight:900;font-size:12px;letter-spacing:.1em;color:${col};text-transform:uppercase;border-bottom:1.5px solid #e2e8f0;padding-bottom:3px">${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
     <div><div style="font-weight:900;font-size:12px;letter-spacing:.1em;color:${col};text-transform:uppercase;border-bottom:1.5px solid #e2e8f0;padding-bottom:3px">${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
     <div><div style="font-weight:900;font-size:12px;letter-spacing:.1em;color:${col};text-transform:uppercase;border-bottom:1.5px solid #e2e8f0;padding-bottom:3px">${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
     ${d.s4?`<div><div style="font-weight:900;font-size:12px;letter-spacing:.1em;color:${col};text-transform:uppercase;border-bottom:1.5px solid #e2e8f0;padding-bottom:3px">${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
    </div>
    ${declBlock}
   </div>`;
  }

  if(d.tpl==='timeline'){
   const secs=[[d.s1Lbl,d.s1],[d.s2Lbl,d.s2],[d.s3Lbl,d.s3],...(d.s4?[[d.s4Lbl,d.s4]]:[])];
   return `<div style="font-family:${ff};background:#fff;color:#0f172a;padding:26px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px;padding-bottom:14px;border-bottom:2px solid #e2e8f0">
     <div style="flex:1">
      <div style="font-size:11px;font-weight:800;letter-spacing:.15em;color:${col}">${esc(d.tag)}</div>
      <h2 style="font-size:30px;margin:2px 0;line-height:1.12">${esc(d.name)}</h2>
      ${d.role?`<div style="font-size:15px;font-weight:700;color:${col}">${esc(d.role)}</div>`:''}
      <div style="font-size:12px;color:#475569;margin-top:6px">${[d.phone,d.email,d.link,d.addr].filter(Boolean).map(esc).join('  •  ')}</div>
      <div style="font-size:11.5px;color:#64748b;margin-top:2px">${[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join('  •  ')}</div>
     </div>
     ${photoHtml}
    </div>
    <div style="position:relative;margin-left:8px;padding-left:22px;border-left:2.5px solid ${col}44;display:grid;gap:16px">
     ${secs.map(([lbl,txt])=>`<div style="position:relative">
      <span style="position:absolute;left:-29px;top:3px;width:12px;height:12px;border-radius:50%;background:${col};border:2.5px solid #fff;box-shadow:0 0 0 2px ${col}55"></span>
      <div style="font-weight:900;font-size:12.5px;letter-spacing:.08em;color:${col};text-transform:uppercase">${esc(lbl)}</div>
      <p style="white-space:pre-line;margin:5px 0 0;font-size:13.5px;line-height:1.6">${esc(txt)}</p>
     </div>`).join('')}
    </div>
    ${declBlock}
   </div>`;
  }

  if(d.tpl==='compact'){
   return `<div style="font-family:${ff};padding:18px 22px;background:#fff;color:#0f172a;border-top:5px solid ${col}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1.5px solid ${col};padding-bottom:8px;margin-bottom:10px">
     <div style="flex:1">
      <h2 style="font-size:24px;margin:0;line-height:1.1">${esc(d.name)} <span style="font-size:13px;font-weight:700;color:${col}">${d.role?'— '+esc(d.role):''}</span></h2>
      <div style="font-size:11.5px;color:#334155;margin-top:3px">${[d.phone,d.email,d.link,d.addr].filter(Boolean).map(esc).join(' | ')}</div>
      <div style="font-size:11px;color:#64748b;margin-top:1px">${[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join(' | ')}</div>
     </div>
     ${d.photo?`<img src="${d.photo}" alt="Photo" style="width:68px;height:82px;object-fit:cover;border-radius:${pRad};border:1.5px solid ${col}">`:''}
    </div>
    <div style="display:grid;gap:9px">
     <div><div style="font-size:11px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:1px solid ${col}44;text-transform:uppercase">${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:3px 0 0;font-size:12.5px;line-height:1.45">${esc(d.s1)}</p></div>
     <div><div style="font-size:11px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:1px solid ${col}44;text-transform:uppercase">${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:3px 0 0;font-size:12.5px;line-height:1.45">${esc(d.s2)}</p></div>
     <div><div style="font-size:11px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:1px solid ${col}44;text-transform:uppercase">${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:3px 0 0;font-size:12.5px;line-height:1.45">${esc(d.s3)}</p></div>
     ${d.s4?`<div><div style="font-size:11px;font-weight:900;letter-spacing:.08em;color:${col};border-bottom:1px solid ${col}44;text-transform:uppercase">${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:3px 0 0;font-size:12.5px;line-height:1.45">${esc(d.s4)}</p></div>`:''}
    </div>
    ${declBlock}
   </div>`;
  }

  if(d.tpl==='royal'){
   return `<div style="font-family:${ff};padding:24px;background:#fffbf5;color:#1f2937;border:4px double ${col}">
    <div style="text-align:center;border-bottom:2px solid ${col};padding-bottom:12px;margin-bottom:14px">
     <div style="font-size:13px;font-weight:800;color:${col};letter-spacing:.12em">${d.isM?'॥ শুভ বিবাহ বায়োডাটা ॥':esc(d.tag)}</div>
     ${photoHtml?`<div style="margin:10px auto">${photoHtml}</div>`:''}
     <h2 style="font-size:26px;margin:4px 0;color:${col}">${esc(d.name)}</h2>
     ${d.role?`<div style="font-weight:700;color:#475569;font-size:14px">${esc(d.role)}</div>`:''}
     <div style="font-size:12.5px;color:#334155;margin-top:6px">${[d.dob?`DOB: ${d.dob}`:'',d.status,d.extra].filter(Boolean).map(esc).join('  •  ')}</div>
     <div style="font-size:12.5px;color:#334155;margin-top:2px">${[d.phone,d.email,d.addr].filter(Boolean).map(esc).join('  •  ')}</div>
    </div>
    <div style="display:grid;gap:12px">
     <div style="background:${soft};padding:10px 14px;border-left:4px solid ${col};border-radius:4px"><strong style="color:${col};font-size:12.5px;letter-spacing:.06em;text-transform:uppercase">${esc(d.s1Lbl)}</strong><p style="white-space:pre-line;margin:4px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
     <div style="background:${soft};padding:10px 14px;border-left:4px solid ${col};border-radius:4px"><strong style="color:${col};font-size:12.5px;letter-spacing:.06em;text-transform:uppercase">${esc(d.s2Lbl)}</strong><p style="white-space:pre-line;margin:4px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
     <div style="background:${soft};padding:10px 14px;border-left:4px solid ${col};border-radius:4px"><strong style="color:${col};font-size:12.5px;letter-spacing:.06em;text-transform:uppercase">${esc(d.s3Lbl)}</strong><p style="white-space:pre-line;margin:4px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
     ${d.s4?`<div style="background:${soft};padding:10px 14px;border-left:4px solid ${col};border-radius:4px"><strong style="color:${col};font-size:12.5px;letter-spacing:.06em;text-transform:uppercase">${esc(d.s4Lbl)}</strong><p style="white-space:pre-line;margin:4px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
    </div>
    ${declBlock}
   </div>`;
  }

  if(d.tpl==='banner'){
   return `<div style="font-family:${ff};background:#fff;color:#111827;overflow:hidden">
    <div style="background:${col};color:#fff;padding:24px 26px;display:flex;justify-content:space-between;align-items:center;gap:16px">
     <div style="flex:1;min-width:0">
      <div style="font-size:11px;letter-spacing:.16em;opacity:.85;font-weight:800">${esc(d.tag)}</div>
      <h2 style="font-size:29px;margin:4px 0 2px;line-height:1.12;color:#fff">${esc(d.name)}</h2>
      ${d.role?`<div style="font-size:14.5px;opacity:.95;font-weight:600;margin-bottom:6px">${esc(d.role)}</div>`:''}
      <div style="font-size:12px;opacity:.9">${[d.phone,d.email,d.link,d.addr].filter(Boolean).map(esc).join('  •  ')}</div>
      <div style="font-size:11.5px;opacity:.85;margin-top:2px">${[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join('  •  ')}</div>
     </div>
     ${photoHtml}
    </div>
    <div style="padding:22px 26px;display:grid;gap:14px">
     <div><div style="color:${col};font-weight:900;font-size:12.5px;letter-spacing:.1em;border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
     <div><div style="color:${col};font-weight:900;font-size:12.5px;letter-spacing:.1em;border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
     <div><div style="color:${col};font-weight:900;font-size:12.5px;letter-spacing:.1em;border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
     ${d.s4?`<div><div style="color:${col};font-weight:900;font-size:12.5px;letter-spacing:.1em;border-bottom:2px solid ${col};padding-bottom:3px;text-transform:uppercase">${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
     ${declBlock}
    </div>
   </div>`;
  }

  if(d.tpl==='minimal'){
   return `<div style="font-family:${ff};padding:28px 30px;background:#fff;color:#0f172a">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;border-bottom:1.5px solid #e2e8f0;padding-bottom:14px;margin-bottom:18px">
     <div style="flex:1">
      <h2 style="font-size:30px;margin:0;letter-spacing:-.03em;color:#0f172a">${esc(d.name)}</h2>
      ${d.role?`<div style="font-size:14.5px;font-weight:700;color:${col};margin-top:2px">${esc(d.role)}</div>`:''}
      <div style="font-size:12px;color:#475569;margin-top:6px">${[d.phone,d.email,d.link,d.addr].filter(Boolean).map(esc).join('  |  ')}</div>
      <div style="font-size:11.5px;color:#64748b;margin-top:2px">${[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join('  |  ')}</div>
     </div>
     ${photoHtml}
    </div>
    <div style="display:grid;gap:16px">
     <div style="display:grid;grid-template-columns:138px 1fr;gap:14px"><strong style="font-size:11.5px;letter-spacing:.08em;color:${col};text-transform:uppercase;padding-top:2px">${esc(d.s1Lbl)}</strong><p style="white-space:pre-line;margin:0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
     <div style="display:grid;grid-template-columns:138px 1fr;gap:14px"><strong style="font-size:11.5px;letter-spacing:.08em;color:${col};text-transform:uppercase;padding-top:2px">${esc(d.s2Lbl)}</strong><p style="white-space:pre-line;margin:0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
     <div style="display:grid;grid-template-columns:138px 1fr;gap:14px"><strong style="font-size:11.5px;letter-spacing:.08em;color:${col};text-transform:uppercase;padding-top:2px">${esc(d.s3Lbl)}</strong><p style="white-space:pre-line;margin:0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
     ${d.s4?`<div style="display:grid;grid-template-columns:138px 1fr;gap:14px"><strong style="font-size:11.5px;letter-spacing:.08em;color:${col};text-transform:uppercase;padding-top:2px">${esc(d.s4Lbl)}</strong><p style="white-space:pre-line;margin:0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
    </div>
    ${declBlock}
   </div>`;
  }

  // Modern Executive or Classic B&W Govt
  const isCls=d.tpl==='classic';
  return `<div style="font-family:${ff};padding:26px;background:#fff;color:#111827;border-top:${isCls?'4px solid #111827':`7px solid ${col}`}">
   <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;border-bottom:${isCls?'3px double':'2px solid'} ${col};padding-bottom:12px;margin-bottom:14px">
    <div style="flex:1;min-width:0">
     <div style="font-size:11.5px;font-weight:800;letter-spacing:.14em;color:${col}">${esc(d.tag)}</div>
     <h2 style="font-size:28px;margin:4px 0 2px;line-height:1.15;color:#0f172a">${esc(d.name)}</h2>
     ${d.role?`<div style="font-weight:700;color:${col};font-size:14.5px;margin-bottom:4px">${esc(d.role)}</div>`:''}
     <div style="font-size:12.5px;color:#334155">${[d.phone,d.email,d.addr].filter(Boolean).map(esc).join(' · ')||'Phone · Email · Address'}</div>
     <div style="font-size:12px;color:#475569;margin-top:2px">${[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).map(esc).join(' · ')}</div>
    </div>
    ${photoHtml}
   </div>
   <div style="display:grid;gap:13px">
    <div><div style="background:${soft};border-left:4px solid ${col};padding:4px 10px;font-weight:800;font-size:12px;letter-spacing:.08em;color:${col};text-transform:uppercase">${esc(d.s1Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s1)}</p></div>
    <div><div style="background:${soft};border-left:4px solid ${col};padding:4px 10px;font-weight:800;font-size:12px;letter-spacing:.08em;color:${col};text-transform:uppercase">${esc(d.s2Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s2)}</p></div>
    <div><div style="background:${soft};border-left:4px solid ${col};padding:4px 10px;font-weight:800;font-size:12px;letter-spacing:.08em;color:${col};text-transform:uppercase">${esc(d.s3Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s3)}</p></div>
    ${d.s4?`<div><div style="background:${soft};border-left:4px solid ${col};padding:4px 10px;font-weight:800;font-size:12px;letter-spacing:.08em;color:${col};text-transform:uppercase">${esc(d.s4Lbl)}</div><p style="white-space:pre-line;margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(d.s4)}</p></div>`:''}
   </div>
   ${declBlock}
  </div>`;
 }

 function renderBio(){
  updateBioLabels();
  const d=getBioData();
  if($('pv-bio-sheet'))$('pv-bio-sheet').innerHTML=buildBioHtml(d);
 }
 if($('bio-role-preset'))$('bio-role-preset').onchange=()=>{
  const v=val('bio-role-preset');
  if(v==='__custom__'){
   $('bio-role').value='';$('bio-role').focus();
   toast('✎ Type your custom role name below!');
  }else if(v){
   $('bio-role').value=v;
  }
  renderBio();
 };
 for(const id of ['bio-type','bio-tpl','bio-font','bio-photo-shape','bio-name','bio-role','bio-phone','bio-email','bio-link','bio-addr','bio-place','bio-dob','bio-status','bio-extra','bio-s1','bio-s2','bio-s3','bio-s4','bio-decl']){
  if($(id)){$(id).addEventListener('input',renderBio);$(id).addEventListener('change',renderBio);}
 }
 $('bio-photo-file').onchange=e=>{
  const f=e.target.files?.[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{bioPhotoUrl=r.result;$('bio-photo-rm').hidden=false;renderBio();toast('✓ Photo added!');};
  r.readAsDataURL(f);
 };
 $('bio-photo-rm').onclick=()=>{bioPhotoUrl='';$('bio-photo-file').value='';$('bio-photo-rm').hidden=true;renderBio();};

 $('bio-sign-file').onchange=async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
   const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();
   const w=im.naturalWidth,h=im.naturalHeight;
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const cx=c.getContext('2d');cx.drawImage(im,0,0);URL.revokeObjectURL(u);
   const id=cx.getImageData(0,0,w,h),d=id.data;
   for(let i=0;i<d.length;i+=4){
    const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    if(lum<165){d[i]=15;d[i+1]=23;d[i+2]=42;d[i+3]=245;}else{d[i]=255;d[i+1]=255;d[i+2]=255;d[i+3]=0;}
   }
   cx.putImageData(id,0,0);
   bioSignUrl=c.toDataURL('image/png');
   $('bio-sign-rm').hidden=false;renderBio();toast('✓ Clean signature added!');
  }catch{toast('Could not load signature.');}
 };
 $('bio-sign-rm').onclick=()=>{bioSignUrl='';$('bio-sign-file').value='';$('bio-sign-rm').hidden=true;renderBio();};

 $('bio-demo').onclick=()=>{
  const t=val('bio-type');
  $('bio-name').value='Rahul Das';
  $('bio-dob').value='1999-05-14';
  $('bio-phone').value='+91 9876543210';
  $('bio-email').value='rahul.das@example.com';
  $('bio-place').value='Bankura, West Bengal';
  $('bio-addr').value='Main Road, Bankura, West Bengal – 722101';
  if(t==='marriage'){
   $('bio-tpl').value='royal';
   $('bio-role').value='Accountant at ABC Traders';
   $('bio-status').value='Male · Unmarried';
   $('bio-extra').value='Height: 5\'8" · Hindu, General';
   $('bio-s1').value='Father: Mr. Bimal Das (Business)\nMother: Mrs. Sita Das (Homemaker)\nSibling: 1 younger sister (Student)';
   $('bio-s2').value='B.Com (Hons), Bankura University (2021)\nWorking as Accountant — ₹32,000/month';
   $('bio-s3').value='Simple, educated & family-oriented partner.\nContact family between 6–9 PM.';
  }else if(t==='fresher'){
   $('bio-tpl').value='sidebar';
   $('bio-role').value='Fresher Graduate';
   $('bio-status').value='Male · Unmarried';
   $('bio-extra').value='Bengali, English, Hindi';
   $('bio-s1').value='Motivated fresher seeking an entry-level role to apply analytical, computer, and communication skills.';
   $('bio-s2').value='• B.Sc / B.Com — Bankura University (2024) — 78%\n• H.S. (WBCHSE) — 84% (2021)\n• Madhyamik (WBBSE) — 88% (2019)';
   $('bio-s3').value='• MS Office (Excel, Word, PowerPoint), Basic Tally\n• Good typing speed (40 WPM)\n• Teamwork, punctuality & quick learner';
  }else{
   $('bio-tpl').value='sidebar';
   $('bio-role').value='Accountant / Tally Operator';
   $('bio-status').value='Male · Unmarried';
   $('bio-extra').value='Bengali, English, Hindi';
   $('bio-s1').value='Detail-oriented accounting professional with 2+ years of hands-on experience in GST billing, Tally Prime, reconciliation & office documentation.';
   $('bio-s2').value='• B.Com (Hons) — Bankura University (2021) — 74%\n• H.S. (WBCHSE) — 82% (2018)';
   $('bio-s3').value='• Tally Prime, GST Filing, MS Excel (VLOOKUP/Pivot)\n• ABC Traders (2022–Present): Accounts & Billing Executive';
  }
  renderBio();toast('✨ Demo filled — customize & export PDF/Word!');
 };

 $('bio-view').onclick=()=>{
  $('bio-dlg-body').innerHTML=buildBioHtml(getBioData());
  $('bio-view-dlg').showModal();
 };
 $('bio-dlg-close').onclick=()=>$('bio-view-dlg').close();
 $('bio-dlg-print').onclick=()=>$('bio-print').click();

 $('bio-print').onclick=()=>{
  const inner=buildBioHtml(getBioData());
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(getBioData().name)} - Resume</title><style>@page{size:A4;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{margin:0;background:#fff}</style></head><body onload="setTimeout(()=>{window.focus();window.print();},150)">${inner}</body></html>`;
  const tab=window.open('','_blank');
  if(!tab)return toast('Popup blocked — use Word (.doc) or Download PDF.');
  tab.opener=null;tab.document.open();tab.document.write(html);tab.document.close();
 };

 $('bio-doc').onclick=()=>{
  const inner=buildBioHtml(getBioData());
  const word=`<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'><title>Resume</title></head><body>${inner}</body></html>`;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',word],{type:'application/msword'}));
  a.download=`${(val('bio-name')||'resume').replace(/[^a-zA-Z0-9_-]/g,'_')}.doc`;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('✓ Word (.doc) downloaded!');
 };

 async function buildBioPdfBlob(){
  if(!window.PDFLib){
   await new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='./pdf-assets/write.js';s.onload=res;s.onerror=rej;document.head.append(s);
   });
  }
  const d=getBioData(),col=d.tpl==='classic'?'#111827':theme;
  const W=1240,H=1754,M=76;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,W,H);
  const ff=d.tpl==='classic'?'Georgia,"Times New Roman","Noto Sans Bengali",serif':d.fontCss.replace(/'/g,'"');
  const wrap=(text,font,maxW)=>{
   cx.font=font;const out=[];
   for(const para of String(text||'').split('\n')){
    if(!para.trim()){out.push('');continue;}
    let line='';
    for(const w of para.split(' ')){
     const t=line?line+' '+w:w;
     if(cx.measureText(t).width>maxW&&line){out.push(line);line=w;}else line=t;
    }
    if(line)out.push(line);
   }
   return out;
  };
  const drawDataImg=async(dataUrl,x,y,w,h)=>{
   if(!dataUrl)return;
   const im=new Image();im.src=dataUrl;await im.decode();
   cx.drawImage(im,x,y,w,h);
  };
  if(d.tpl==='sidebar'){
   const SW=390;cx.fillStyle=col;cx.fillRect(0,0,SW,H);
   let sy=70;
   if(d.photo){await drawDataImg(d.photo,95,sy,200,245);cx.strokeStyle='#fff';cx.lineWidth=4;cx.strokeRect(95,sy,200,245);sy+=280;}
   cx.fillStyle='#fff';cx.font=`800 18px ${ff}`;cx.fillText(d.tag,36,sy);sy+=32;
   cx.font=`900 36px ${ff}`;for(const ln of wrap(d.name,`900 36px ${ff}`,SW-72)){cx.fillText(ln,36,sy);sy+=44;}
   if(d.role){cx.font=`600 22px ${ff}`;cx.fillStyle='#ffffffdd';for(const ln of wrap(d.role,`600 22px ${ff}`,SW-72)){cx.fillText(ln,36,sy);sy+=30;}}
   sy+=30;cx.fillStyle='#fff';cx.font=`800 17px ${ff}`;cx.fillText('CONTACT',36,sy);sy+=30;
   cx.font=`500 19px ${ff}`;
   for(const s of [d.phone,d.email,d.addr].filter(Boolean))for(const ln of wrap(s,`500 19px ${ff}`,SW-72)){cx.fillText(ln,36,sy);sy+=28;}
   sy+=26;cx.font=`800 17px ${ff}`;cx.fillText('PERSONAL',36,sy);sy+=30;
   cx.font=`500 19px ${ff}`;
   for(const s of [d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean))for(const ln of wrap(s,`500 19px ${ff}`,SW-72)){cx.fillText(ln,36,sy);sy+=28;}
   let my=86;const MX=SW+58,MW=W-MX-64;
   for(const [lbl,txt] of [[d.s1Lbl,d.s1],[d.s2Lbl,d.s2],[d.s3Lbl,d.s3],...(d.s4?[[d.s4Lbl,d.s4]]:[])]){
    cx.fillStyle=col;cx.font=`900 22px ${ff}`;cx.fillText(lbl.toUpperCase(),MX,my);my+=12;
    cx.fillStyle=col;cx.fillRect(MX,my,MW,3);my+=30;
    cx.fillStyle='#1f2937';for(const ln of wrap(txt,`500 22px ${ff}`,MW)){if(!ln){my+=14;continue;}cx.fillText(ln,MX,my);my+=34;}
    my+=30;
   }
   if(d.decl){
    my+=44;
    cx.fillStyle='#cbd5e1';cx.fillRect(MX,my,MW,2);my+=24;
    cx.fillStyle='#334155';for(const ln of wrap('Declaration: I hereby declare that all information provided above is true and correct to the best of my knowledge.',`500 19px ${ff}`,MW)){cx.fillText(ln,MX,my);my+=26;}
    my+=36;cx.fillText(`Place: ${d.place||d.addr||'—'}   |   Date: ${d.dt}`,MX,my);
    if(d.sign)await drawDataImg(d.sign,W-280,my-50,180,56);
    cx.fillStyle=col;cx.font=`800 21px ${ff}`;cx.fillText(d.name,W-280,my+24,220);
   }
  }else{
   const isBanner=d.tpl==='banner'||d.tpl==='creative';
   const isCreative=d.tpl==='creative';
   const isSplit=d.tpl==='split';
   const isTimeline=d.tpl==='timeline';
   const isCompact=d.tpl==='compact';
   let y=92;
   if(isBanner){
    cx.fillStyle=isCreative?'#0f172a':col;cx.fillRect(0,0,W,300);
    if(isCreative){cx.fillStyle=col;cx.fillRect(0,292,W,12);}
    if(d.photo)await drawDataImg(d.photo,W-M-175,45,175,210);
    const hW=d.photo?W-M*2-200:W-M*2;
    cx.fillStyle=isCreative?col:'#ffffffcc';cx.font=`800 18px ${ff}`;cx.fillText(d.tag,M,56);
    cx.fillStyle='#fff';cx.font=`900 46px ${ff}`;cx.fillText(d.name,M,104,hW);
    if(d.role){cx.fillStyle='#e2e8f0';cx.font=`700 25px ${ff}`;cx.fillText(d.role,M,152,hW);}
    cx.fillStyle='#ffffffdc';cx.font=`500 19px ${ff}`;
    for(const ln of wrap([d.phone,d.email,d.link,d.addr].filter(Boolean).join('  •  '),`500 19px ${ff}`,hW)){cx.fillText(ln,M,198);break;}
    const meta=[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).join('  •  ');
    if(meta)cx.fillText(meta,M,232,hW);
    y=346;
   }else{
    if(isSplit){cx.fillStyle=col;cx.fillRect(0,0,18,H);}
    else{cx.fillStyle=col;cx.fillRect(0,0,W,d.tpl==='royal'?14:isCompact?12:16);}
    if(d.tpl==='royal'){cx.strokeStyle=col;cx.lineWidth=6;cx.strokeRect(26,26,W-52,H-52);cx.lineWidth=2;cx.strokeRect(38,38,W-76,H-76);}
    if(d.photo)await drawDataImg(d.photo,W-M-(isCompact?130:180),y,isCompact?130:180,isCompact?160:220);
    const hW=d.photo?W-M*2-(isCompact?160:210):W-M*2;
    cx.fillStyle=col;cx.font=`800 ${isCompact?17:20}px ${ff}`;cx.fillText(d.isM?'॥ শুভ বিবাহ বায়োডাটা ॥':d.tag,M,y);y+=isCompact?30:38;
    cx.fillStyle='#0f172a';cx.font=`900 ${isCompact?38:46}px ${ff}`;cx.fillText(d.name,M,y,hW);y+=isCompact?42:52;
    if(d.role){cx.fillStyle=col;cx.font=`700 ${isCompact?21:26}px ${ff}`;cx.fillText(d.role,M,y,hW);y+=isCompact?30:38;}
    cx.fillStyle='#334155';cx.font=`500 ${isCompact?18:20}px ${ff}`;
    for(const ln of wrap([d.phone,d.email,d.link,d.addr].filter(Boolean).join('  •  '),`500 ${isCompact?18:20}px ${ff}`,hW)){cx.fillText(ln,M,y);y+=isCompact?24:28;}
    const meta=[d.dob?'DOB: '+d.dob:'',d.status,d.extra].filter(Boolean).join('  •  ');
    if(meta){cx.fillStyle='#475569';cx.fillText(meta,M,y,hW);y+=isCompact?24:28;}
    y=Math.max(y+(isCompact?16:24),d.photo?(isCompact?265:340):y+(isCompact?16:24));
    cx.fillStyle=col;cx.fillRect(M,y,W-M*2,isCompact?3:4);y+=isCompact?34:44;
   }
   const tlStart=y;
   for(const [lbl,txt] of [[d.s1Lbl,d.s1],[d.s2Lbl,d.s2],[d.s3Lbl,d.s3],...(d.s4?[[d.s4Lbl,d.s4]]:[])]){
    if(isTimeline){
     cx.fillStyle=col;cx.beginPath();cx.arc(M+6,y+10,8,0,Math.PI*2);cx.fill();
     cx.font=`800 22px ${ff}`;cx.fillText(lbl.toUpperCase(),M+30,y+18);y+=48;
     cx.fillStyle='#1f2937';for(const ln of wrap(txt,`500 23px ${ff}`,W-M*2-34)){if(!ln){y+=14;continue;}cx.fillText(ln,M+30,y);y+=35;}
     y+=30;
    }else if(isCompact){
     cx.fillStyle=col;cx.font=`800 18px ${ff}`;cx.fillText(lbl.toUpperCase(),M,y+10);y+=20;
     cx.fillStyle=col+'44';cx.fillRect(M,y,W-M*2,2);y+=26;
     cx.fillStyle='#1f2937';for(const ln of wrap(txt,`500 20px ${ff}`,W-M*2-10)){if(!ln){y+=10;continue;}cx.fillText(ln,M,y);y+=29;}
     y+=20;
    }else{
     cx.fillStyle=d.tpl==='classic'?'#f3f4f6':col+'14';cx.fillRect(M,y-6,W-M*2,42);
     cx.fillStyle=col;cx.fillRect(M,y-6,8,42);
     cx.font=`800 22px ${ff}`;cx.fillText(lbl.toUpperCase(),M+22,y+22);y+=62;
     cx.fillStyle='#1f2937';for(const ln of wrap(txt,`500 24px ${ff}`,W-M*2-10)){if(!ln){y+=16;continue;}cx.fillText(ln,M,y);y+=38;}
     y+=32;
    }
   }
   if(isTimeline){cx.fillStyle=col+'44';cx.fillRect(M+4,tlStart+10,4,Math.max(40,y-tlStart-40));}
   if(d.decl){
    y+=44;
    cx.fillStyle='#cbd5e1';cx.fillRect(M,y,W-M*2,2);y+=26;
    cx.fillStyle='#334155';cx.font=`500 20px ${ff}`;
    cx.fillText('Declaration: I hereby declare that all details above are true to the best of my knowledge.',M,y);y+=56;
    cx.fillText(`Place: ${d.place||d.addr||'—'}   |   Date: ${d.dt}`,M,y);
    if(d.sign)await drawDataImg(d.sign,W-M-210,y-58,190,60);
    cx.fillStyle=col;cx.font=`800 23px ${ff}`;cx.fillText(d.name,W-M-210,y+24,220);
   }
  }
  const jpg=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.93));
  const pdfDoc=await window.PDFLib.PDFDocument.create();
  const img=await pdfDoc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
  const page=pdfDoc.addPage([595.28,841.89]);
  page.drawImage(img,{x:0,y:0,width:595.28,height:841.89});
  return new Blob([await pdfDoc.save()],{type:'application/pdf'});
 }
 $('bio-pdf').onclick=async()=>{
  const btn=$('bio-pdf'),orig=btn.textContent;
  btn.disabled=true;btn.textContent='Building PDF…';
  try{
   const blob=await buildBioPdfBlob();
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);
   a.download=`${(val('bio-name')||'resume').replace(/[^a-zA-Z0-9_-]/g,'_')}-${val('bio-tpl')}.pdf`;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   toast('✓ A4 Resume / Biodata PDF downloaded!');
  }catch{toast('PDF failed — try Print or Word (.doc).');}
  finally{btn.disabled=false;btn.textContent=orig;}
 };

 $('bio-wa').onclick=()=>{
  const d=getBioData();
  const lines=[`*${d.tag}*`,d.name,d.role,[d.phone,d.email].filter(Boolean).join(' · '),d.addr,d.dob?`DOB: ${d.dob}`:'',d.s2?`\n*${d.s2Lbl}:*\n${d.s2}`:'',d.s3?`\n*${d.s3Lbl}:*\n${d.s3}`:''].filter(Boolean).join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`,'_blank','noopener');
 };
 const BIO_DRAFT_KEY='kp_career_bio_draft';
 const BIO_IDS=['bio-type','bio-tpl','bio-font','bio-photo-shape','bio-role-preset','bio-name','bio-role','bio-phone','bio-email','bio-link','bio-addr','bio-place','bio-dob','bio-status','bio-extra','bio-s1','bio-s2','bio-s3','bio-s4'];
 $('bio-save').onclick=()=>{
  try{
   const obj={theme,decl:!!$('bio-decl')?.checked};
   BIO_IDS.forEach(id=>obj[id]=val(id));
   localStorage.setItem(BIO_DRAFT_KEY,JSON.stringify(obj));
   toast('✓ Draft saved locally in this browser!');
  }catch{toast('Storage unavailable.');}
 };
 $('bio-load').onclick=()=>{
  try{
   const raw=localStorage.getItem(BIO_DRAFT_KEY);if(!raw)return toast('No saved draft found.');
   const obj=JSON.parse(raw);
   BIO_IDS.forEach(id=>{if(obj[id]!=null&&$(id))$(id).value=obj[id];});
   if(obj.decl!=null&&$('bio-decl'))$('bio-decl').checked=!!obj.decl;
   if(obj.theme)applyTheme(obj.theme);else renderBio();
   toast('✓ Saved draft loaded!');
  }catch{toast('Could not load draft.');}
 };
 $('bio-clear').onclick=()=>{
  for(const id of ['bio-name','bio-role','bio-phone','bio-email','bio-link','bio-addr','bio-place','bio-dob','bio-status','bio-extra','bio-s1','bio-s2','bio-s3','bio-s4'])if($(id))$(id).value='';
  $('bio-photo-rm').click();$('bio-sign-rm').click();renderBio();toast('Cleared biodata.');
 };

 /* ===== Smart Local Resume Helpers (Free for Lifetime, Zero API) ===== */
 if($('bio-autowrite'))$('bio-autowrite').onclick=()=>{
  const t=val('bio-type')||'cv';
  const role=val('bio-role')||val('bio-role-preset')||'Professional';
  if(t==='marriage'){
   if(!val('bio-s1'))$('bio-s1').value='Father: Mr. [Father Name] ([Occupation])\nMother: Mrs. [Mother Name] (Homemaker)\nSiblings: [Details]';
   if(!val('bio-s2'))$('bio-s2').value=`${role}\nHighest Qualification: [Degree / University / Year]`;
   if(!val('bio-s3'))$('bio-s3').value='Looking for a simple, caring, educated, and family-oriented partner.';
   if(!val('bio-s4'))$('bio-s4').value='Reading, music, travelling, and spending time with family.';
   renderBio();return toast('✓ Smart Marriage Biodata draft filled!');
  }
  const rLow=role.toLowerCase();
  let presetKey='';
  for(const [k,v] of Object.entries(ATS_PRESETS)){
   const first=v.toLowerCase().split(' ').slice(0,4).join(' ');
   if(rLow.includes(k)||first.includes(rLow.split(' ')[0])){presetKey=k;break;}
  }
  const kwLine=presetKey?ATS_PRESETS[presetKey].replace(/^.*?(skilled in|proficient in|experienced with|needed with)\s+/i,'').replace(/\.$/,''):'communication, problem solving, MS Office, Excel, documentation, teamwork, time management';
  const skills=kwLine.split(',').map(s=>s.trim()).filter(Boolean).slice(0,10);
  if(t==='fresher'){
   $('bio-s1').value=`Motivated ${role} fresher seeking an entry-level opportunity to apply strong foundational skills, quick learning ability, and problem-solving mindset to contribute to team goals.`;
   if(!val('bio-s2'))$('bio-s2').value='• [Degree / Diploma] — [University / Board] ([Year]) — [Score%]\n• H.S. (12th) — [Board] ([Year]) — [Score%]\n• Madhyamik (10th) — [Board] ([Year]) — [Score%]';
   $('bio-s3').value=`• Core Skills: ${skills.join(', ')}\n• Strong teamwork, adaptability, and clear communication`;
   if(!val('bio-s4'))$('bio-s4').value=`• Academic / Personal Project: Built a practical project related to ${role}`;
  }else{
   $('bio-s1').value=`Results-driven ${role} with hands-on expertise in ${skills.slice(0,4).join(', ')}. Proven track record of improving workflow accuracy, delivering timely results, and collaborating effectively with teams.`;
   if(!val('bio-s2'))$('bio-s2').value='• [Degree / Diploma] — [University / Board] ([Year]) — [Score%]';
   $('bio-s3').value=`• Technical & Core Skills: ${skills.join(', ')}\n• [Company Name] ([Year–Present]): Managed daily ${role} operations, improving efficiency and maintaining 100% quality standards`;
   if(!val('bio-s4'))$('bio-s4').value='• Delivered key projects/targets ahead of schedule with strong stakeholder feedback';
  }
  renderBio();toast(`✨ Auto-written for "${role}" — customize with your real numbers!`);
 };

 if($('bio-polish'))$('bio-polish').onclick=()=>{
  const replacements=[
   [/\bworked on\b/gi,'Delivered hands-on work on'],
   [/\bresponsible for\b/gi,'Managed'],
   [/\bhelped\b/gi,'Assisted'],
   [/\bdid\b/gi,'Executed'],
   [/\bmade\b/gi,'Built'],
   [/\blooked after\b/gi,'Oversaw'],
   [/\bhandled\b/gi,'Managed']
  ];
  let changed=0;
  for(const id of ['bio-s1','bio-s2','bio-s3','bio-s4']){
   const el=$(id);if(!el||!el.value.trim())continue;
   const lines=el.value.split('\n').map(l=>{
    let s=l.trim().replace(/\s{2,}/g,' ');
    if(!s)return'';
    replacements.forEach(([re,rep])=>{if(re.test(s)){s=s.replace(re,rep);changed++;}});
    if(id!=='bio-s1'&&!/^[•\-*]/.test(s))s='• '+s;
    else s=s.replace(/^[\-*]\s+/,'• ');
    return s.replace(/^([•]\s*)?([a-z])/,(_,b,c)=>(b||'')+c.toUpperCase());
   }).filter((l,i,arr)=>l||arr[i-1]!=='');
   el.value=lines.join('\n').trim();
  }
  renderBio();
  toast(changed?`⚡ Polished text & upgraded ${changed} weak phrase(s)!`:'⚡ Text cleaned & bullet formatting polished!');
 };

 if($('bio-copy-ai'))$('bio-copy-ai').onclick=async()=>{
  const d=getBioData();
  const prompt=[
   `You are a Senior Resume Writer & ATS Specialist. Improve my ${d.tag} for the target role "${d.role||'General Professional'}".`,
   '',
   'Please generate:',
   '1. A crisp 3-line ATS-friendly Professional Summary.',
   '2. 6-10 high-impact bullet points with action verbs and measurable metrics placeholders (%, ₹, time saved).',
   '3. Top 12 role-specific keywords to include in my Skills section.',
   '',
   'Current Details:',
   `Name: ${d.name}`,
   `Education: ${d.s2}`,
   `Skills/Experience: ${d.s3}`,
   d.s4?`Projects/Achievements: ${d.s4}`:''
  ].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(prompt);toast('✓ AI Prompt copied! Paste in Gemini or ChatGPT free.');}catch{toast('Copy failed — try again.');}
 };

 if($('bio-check-ats'))$('bio-check-ats').onclick=()=>{
  const d=getBioData();
  const txt=[d.name,d.role,d.email,d.phone,d.link,d.addr,d.extra,d.s1,d.s2,d.s3,d.s4].filter(Boolean).join('\n');
  if(!val('bio-name')&&!val('bio-s1')&&!val('bio-s2'))return toast('Fill your Resume first (or click Auto-Write / Demo).');
  $('ats-resume').value=txt;
  $('ats-file-info').textContent='✓ Pulled from your built CV';
  if(!val('ats-jd')&&val('bio-role')){
   const rLow=val('bio-role').toLowerCase();
   for(const [k,v] of Object.entries(ATS_PRESETS)){
    if(rLow.includes(k)||v.toLowerCase().split(' ').slice(0,4).join(' ').includes(rLow.split(' ')[0])){
     $('ats-role-preset').value=k;$('ats-jd').value=v;break;
    }
   }
  }
  history.pushState(null,'','#ats');openMode();
  if(val('ats-jd'))runAts();else toast('✓ Resume loaded in ATS Checker! Pick a role or paste JD.');
 };

 /* ===== 2. PRO ATS MATCHER (PDF Upload + 39 Standard Job Presets + 8-Point Audit) ===== */
 const ATS_PRESETS={
  dev:'Software / Web Developer skilled in HTML, CSS, JavaScript, TypeScript, React, Node.js, Python, SQL, REST API, Git, GitHub, responsive design, debugging, deployment, unit testing, and problem solving.',
  frontend:'Frontend / React Developer proficient in HTML5, CSS3, Tailwind, JavaScript, TypeScript, React, Next.js, Redux, responsive UI, accessibility, REST API integration, Vite, Webpack, Git, and performance optimization.',
  backend:'Backend / Node.js Developer experienced with Node.js, Express, Python, FastAPI, Django, PostgreSQL, MySQL, MongoDB, Redis, REST API, GraphQL, authentication, JWT, Docker, caching, and system design.',
  fullstack:'Full Stack Developer skilled in React, Next.js, Node.js, Express, TypeScript, SQL, MongoDB, REST API, authentication, Git, Docker, CI/CD, cloud deployment, debugging, and agile teamwork.',
  data:'Data Analyst proficient in Python, SQL, Excel, Power BI, Tableau, Pandas, NumPy, statistics, data cleaning, data visualization, dashboards, KPI reporting, A/B testing, and business storytelling.',
  aiml:'Python / AI / ML Engineer experienced in Python, PyTorch, TensorFlow, scikit-learn, NLP, LLM, RAG, embeddings, Pandas, NumPy, SQL, model evaluation, fine-tuning, FastAPI, Docker, and MLOps.',
  qa:'QA / Software Tester skilled in manual testing, automation testing, Selenium, Playwright, Cypress, API testing, Postman, test cases, regression testing, bug tracking, Jira, SQL, and agile QA.',
  devops:'DevOps / Cloud Engineer experienced with Linux, Docker, Kubernetes, AWS, GCP, Azure, Terraform, CI/CD, GitHub Actions, Nginx, monitoring, Prometheus, Grafana, bash scripting, and security.',
  itsupport:'IT Support / Network Engineer skilled in Windows, Linux, hardware troubleshooting, networking, TCP/IP, DNS, DHCP, routing, switching, Active Directory, ticketing, remote support, and backup.',
  cyber:'Cybersecurity Analyst skilled in network security, SIEM, SOC, vulnerability assessment, penetration testing, OWASP, firewall, incident response, Wireshark, Linux, compliance, and risk analysis.',
  accountant:'Accountant skilled in Tally Prime, GST filing, TDS, billing, invoice generation, Excel, VLOOKUP, Pivot Table, bank reconciliation, balance sheet, journal entries, payroll, audit, and communication.',
  sr_accountant:'Senior Accountant / CA proficient in GST returns, GSTR-1, GSTR-3B, TDS, ITR, statutory audit, internal audit, SAP, Tally Prime, financial statements, MIS reporting, budgeting, compliance, and taxation.',
  bank:'Bank / Finance Executive proficient in KYC, AML, compliance, accounting, financial analysis, customer service, loan processing, MS Excel, reconciliation, core banking, cross-selling, and interpersonal skills.',
  cashier:'Cashier / Billing Executive skilled in POS billing, cash handling, Tally, GST invoice, UPI, card reconciliation, daily closing report, Excel, customer service, accuracy, and inventory.',
  insurance:'Loan / Insurance / Mutual Fund Advisor skilled in financial planning, KYC, lead generation, client advisory, life insurance, health insurance, SIP, mutual funds, documentation, CRM, and target achievement.',
  office:'Office Assistant / Clerk / Data Entry Operator needed with MS Office, Excel, Word, typing speed, documentation, filing, email handling, customer support, data entry, record keeping, and communication.',
  backoffice:'Computer Operator / Back Office Executive skilled in MS Excel, Word, Google Sheets, data entry, MIS reports, email correspondence, scanning, printing, portal uploads, and fast accurate typing.',
  csc:'Cyber Cafe / CSC Operator skilled in online form fill-up, PAN, Aadhaar, Voter, Ration, passport, scholarship portals, PDF editing, photo resizing, scanning, printing, lamination, typing, and customer care.',
  receptionist:'Receptionist / Front Desk Executive skilled in visitor management, phone handling, scheduling, appointment booking, MS Office, email, customer service, record keeping, and polite communication.',
  hr:'HR / Recruiter Executive proficient in recruitment, sourcing, onboarding, payroll, attendance, employee relations, interviewing, policy compliance, MS Excel, HRIS, communication, and administration.',
  store:'Store Keeper / Warehouse / Logistics Manager skilled in inventory management, stock register, FIFO, dispatch, GRN, PO, ERP, Excel, barcode, vendor coordination, shipping, and safety.',
  legal:'Legal Assistant / Paralegal skilled in legal drafting, contracts, agreements, court filing, documentation, legal research, compliance, notary, record management, MS Word, and confidentiality.',
  teacher:'Teacher / Tutor skilled in lesson planning, classroom management, curriculum, assessment, mentoring, communication, patience, subject mastery, student engagement, and educational technology.',
  professor:'Assistant Professor / Lecturer skilled in higher education teaching, research, publications, curriculum design, mentoring, thesis supervision, seminars, evaluation, LMS, and academic administration.',
  nurse:'Staff Nurse / ANM / GNM skilled in patient care, vitals monitoring, medication administration, IV cannulation, emergency care, triage, documentation, hygiene, empathy, and clinical protocols.',
  pharma:'Pharmacist / Medical Representative skilled in prescription dispensing, pharmacology, inventory, drug safety, patient counseling, sales calls, doctor detailing, CRM, compliance, and reporting.',
  labtech:'Lab Technician / Healthcare Worker skilled in sample collection, pathology, blood testing, biochemistry, microscopy, equipment calibration, sterilization, safety, quality control, and lab reporting.',
  sales:'Sales & Marketing Executive skilled in lead generation, negotiation, CRM, target achievement, client relationship, digital marketing, social media, presentation, field sales, and reporting.',
  digital:'Digital Marketing Executive skilled in SEO, Google Ads, Meta Ads, social media marketing, content strategy, email marketing, Google Analytics, copywriting, keyword research, Canva, and conversion.',
  bpo:'Customer Support / BPO Executive skilled in inbound outbound calls, ticket resolution, CRM, troubleshooting, active listening, English Hindi Bengali communication, typing, SLA, and empathy.',
  field_sales:'Field Sales / Business Development Executive skilled in territory management, cold calling, client visits, distributor network, negotiation, order booking, payment follow-up, CRM, and targets.',
  design:'UI/UX Designer skilled in Figma, wireframing, prototyping, user research, usability testing, design systems, responsive design, typography, accessibility, handoff, and visual hierarchy.',
  graphic:'Graphic Designer / Video Editor skilled in Photoshop, Illustrator, Canva, Premiere Pro, After Effects, typography, branding, social media creatives, thumbnails, color grading, and storytelling.',
  content:'Content Writer / Social Media Manager skilled in copywriting, blogging, SEO writing, social media calendars, captions, scripts, editing, proofreading, research, Canva, and audience growth.',
  civil:'Civil / Site Engineer skilled in AutoCAD, surveying, site supervision, BBS, BOQ, estimation, concrete testing, quality control, safety compliance, billing, MS Project, and structural drawings.',
  electrical:'Electrical Engineer skilled in AutoCAD Electrical, PLC, SCADA, power distribution, transformer, switchgear, wiring, load calculation, troubleshooting, maintenance, safety, and testing.',
  mechanical:'Mechanical / Production Engineer skilled in SolidWorks, AutoCAD, CAD/CAM, CNC, manufacturing, quality assurance, Lean, Six Sigma, maintenance, GD&T, root cause analysis, and safety.',
  technician:'Electrician / ITI / HVAC Technician skilled in electrical wiring, panel board, motor repair, multimeter, AC refrigeration, plumbing, preventive maintenance, fault finding, and safety norms.',
  hospitality:'Hotel / Hospitality / Retail Staff skilled in guest service, front office, housekeeping, food beverage service, POS billing, merchandising, teamwork, hygiene, grooming, and communication.',
  fresher_gen:'Fresher Graduate skilled in MS Office, Excel, Word, PowerPoint, email writing, teamwork, problem solving, time management, adaptability, research, presentation, and communication.'
 };
 const STOP=new Set(['and','the','for','with','from','that','this','are','will','your','have','has','you','our','not','but','can','all','any','job','role','work','team','using','into','more','also','must','good','strong','experience','years','year','knowledge','skills','skill','ability','required','preferred','about','such','their','other','been','were','when','what','where','which','who','how','seeking','looking','hiring','needed','skilled','proficient','qualified','experienced']);
 const SYN_MAP={
  js:'javascript',mjs:'javascript',cjs:'javascript',
  ts:'typescript',py:'python',ml:'machine-learning',
  reactjs:'react','react.js':'react',nodejs:'node','node.js':'node',nextjs:'next','next.js':'next',
  postgres:'postgresql',psql:'postgresql',k8s:'kubernetes','ci/cd':'cicd','ci-cd':'cicd',
  spreadsheets:'excel',spreadsheet:'excel',gstr:'gst','gstr-1':'gst','gstr-3b':'gst',
  'tally.erp9':'tally','tallyprime':'tally',
  'ui/ux':'uiux',ux:'uiux',bi:'powerbi','power-bi':'powerbi',
  seo:'seo','search-engine':'seo',deo:'data-entry',
  html5:'html',css3:'css',scss:'css',sass:'css',
  nlp:'nlp',llms:'llm',genai:'llm',
  photoshop:'photoshop',ps:'photoshop',illustrator:'illustrator',ai:'ai',
  github:'git',gitlab:'git',bitbucket:'git'
 };
 let lastAuditLines=[],lastScoreText='',lastBreakdownText='',lastTips=[];
 function normToken(w){
  const clean=w.toLowerCase().replace(/[.,;:()]+$/g,'');
  return SYN_MAP[clean]||clean;
 }
 function tokenize(text){
  const raw=text.toLowerCase()
   .replace(/\bms\s+excel\b/g,'excel')
   .replace(/\bms\s+word\b/g,'word')
   .replace(/\bms\s+office\b/g,'office')
   .replace(/\btally\s+prime\b/g,'tally')
   .replace(/\bmachine\s+learning\b/g,'machine-learning')
   .replace(/\bpower\s+bi\b/g,'powerbi')
   .replace(/\bdata\s+entry\b/g,'data-entry')
   .replace(/\brest\s+api\b/g,'restapi')
   .replace(/\bfull\s+stack\b/g,'fullstack');
  const matches=raw.match(/[a-z][a-z0-9+#./-]{1,}/g)||[];
  return new Set(matches.map(normToken).filter(w=>w.length>1&&!STOP.has(w)));
 }
 function runAtsAudit(resText){
  const box=$('ats-audit');if(!box)return{structPts:0,impactPts:0,tips:[]};box.replaceChildren();
  const lvl=val('ats-level')||'mid';
  const minW=lvl==='fresher'?90:lvl==='senior'?220:140;
  const maxW=lvl==='senior'?1200:950;
  const words=(resText.trim().match(/\S+/g)||[]).length;
  const hasEmail=/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resText);
  const hasPhone=/(?:\+?\d[\d\s-]{8,14}\d)/.test(resText);
  const okLen=words>=minW&&words<=maxW;
  const hasEdu=/education|b\.?tech|b\.?sc|b\.?com|b\.?a|m\.?sc|m\.?tech|mba|mca|bca|degree|diploma|iti|university|college|hs|wbchse|wbbse|madhyamik/i.test(resText);
  const hasSkills=/skills?|experience|project|intern|tally|excel|python|java|sql|office|react|node|audit|sales|teaching/i.test(resText);
  const hasVerbs=/\b(built|developed|managed|created|led|improved|increased|reduced|designed|implemented|analyzed|handled|prepared|executed|delivered|achieved|optimized|trained|maintained|assisted|completed)\b/i.test(resText);
  const hasMetrics=/(\d+\s*%|\d+\+|₹\s*\d+|\$\s*\d+|\b\d+\s*(years?|yrs?|months?|projects?|clients?|users?|students?|sales?)\b)/i.test(resText);
  const hasLink=/linkedin|github|portfolio|behance|dribbble|http|www\.|\.com|\.in/i.test(resText);
  const checks=[
   ['Email',hasEmail],
   ['Phone / Mobile',hasPhone],
   [`Length (${words} words · ideal ${minW}-${maxW})`,okLen],
   ['Education',hasEdu],
   ['Skills / Experience',hasSkills],
   ['Action Verbs',hasVerbs],
   ['Numbers / Metrics (%, ₹, +)',hasMetrics],
   ['LinkedIn / Portfolio / GitHub',hasLink]
  ];
  const structPts=(hasEmail?5:0)+(hasPhone?4:0)+(okLen?4:0)+(hasEdu?4:0)+(hasSkills?5:0)+(hasLink?3:0);
  const impactPts=(hasVerbs?7:0)+(hasMetrics?8:0);
  const tips=[];
  if(!hasEmail||!hasPhone)tips.push('Add both a valid Email and Phone number at the top of your resume.');
  if(words<minW)tips.push(`Your resume is short (${words} words). Aim for ${minW}–${maxW} words with concrete project/work details.`);
  else if(words>maxW)tips.push(`Your resume is long (${words} words). Trim to ${minW}–${maxW} words for better ATS readability.`);
  if(!hasVerbs)tips.push('Start bullet points with strong action verbs (e.g., Built, Managed, Improved, Delivered, Reduced).');
  if(!hasMetrics)tips.push('Add measurable numbers/results (e.g., "Reduced errors by 25%", "Handled 40+ clients", "2+ years").');
  if(!hasLink)tips.push('Include a LinkedIn, GitHub, or portfolio link if applying for corporate/tech roles.');
  lastAuditLines=checks.map(([lbl,ok])=>`${ok?'[PASS]':'[TIP]'} ${lbl}`);
  checks.forEach(([lbl,ok])=>{
   const s=document.createElement('span');
   s.className='kps-pill'+(ok?'':' miss');
   s.textContent=(ok?'✓ ':'! ')+lbl;
   box.append(s);
  });
  return {structPts,impactPts,tips};
 }
 function runAts(){
  const resText=val('ats-resume'),jdText=val('ats-jd');
  if(!resText||!jdText)return toast('Upload/paste Resume and pick a role or paste Job Description.');
  const jdWords=[...tokenize(jdText)],resSet=tokenize(resText);
  const hit=jdWords.filter(w=>resSet.has(w)),miss=jdWords.filter(w=>!resSet.has(w));
  lastMissing=miss;
  const kwRatio=jdWords.length?hit.length/jdWords.length:0;
  const kwPts=Math.round(kwRatio*60);
  const {structPts,impactPts,tips}=runAtsAudit(resText);
  const score=Math.min(100,kwPts+structPts+impactPts);
  if(miss.length)tips.unshift(`Add top missing keywords naturally into Skills/Experience: ${miss.slice(0,6).join(', ')}.`);
  lastTips=tips;
  const label=score>=78?'Strong ATS Match':score>=52?'Good Match — Polish':'Needs Improvement';
  lastScoreText=`Smart ATS Score: ${score}/100 — ${label} (${hit.length}/${jdWords.length} keywords matched)`;
  lastBreakdownText=`Keywords: ${kwPts}/60  •  Structure: ${structPts}/25  •  Impact: ${impactPts}/15`;
  $('ats-score').textContent=lastScoreText;
  $('ats-bar').style.width=score+'%';
  $('ats-bar').style.background=score>=78?'#059669':score>=52?'#f59e0b':'#dc2626';
  const brk=$('ats-breakdown');
  if(brk){
   brk.replaceChildren();
   [[`Keywords: ${kwPts}/60`,kwPts>=36],[`Structure: ${structPts}/25`,structPts>=18],[`Impact: ${impactPts}/15`,impactPts>=8]].forEach(([t,ok])=>{
    const sp=document.createElement('span');sp.className='kps-pill'+(ok?'':' miss');sp.textContent=t;brk.append(sp);
   });
  }
  const tw=$('ats-tips-wrap'),tl=$('ats-tips');
  if(tw&&tl){
   tl.replaceChildren();
   if(tips.length){tips.forEach(t=>{const li=document.createElement('li');li.textContent=t;tl.append(li);});tw.hidden=false;}
   else tw.hidden=true;
  }
  const hitBox=$('ats-hit'),missBox=$('ats-miss');hitBox.replaceChildren();missBox.replaceChildren();
  hit.slice(0,45).forEach(w=>{const s=document.createElement('span');s.className='kps-pill';s.textContent='✓ '+w;hitBox.append(s);});
  miss.slice(0,45).forEach(w=>{const s=document.createElement('span');s.className='kps-pill miss';s.textContent='+ '+w;missBox.append(s);});
  $('ats-out').hidden=false;
 }
 async function extractPdfText(file){
  if(!window.pdfjsLib){
   await new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='./pdf-assets/pdf.js';s.onload=res;s.onerror=rej;document.head.append(s);
   });
   window.pdfjsLib.GlobalWorkerOptions.workerSrc='./pdf-assets/pdf.worker.js';
  }
  const buf=await file.arrayBuffer();
  const doc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;
  let full='';
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i);
   const tc=await page.getTextContent();
   full+=tc.items.map(it=>it.str||'').join(' ')+'\n';
  }
  return full.trim();
 }
 $('ats-pdf-in').onchange=async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  try{
   toast('Reading resume file…');
   const text=/\.pdf$/i.test(f.name)||f.type==='application/pdf'?await extractPdfText(f):await f.text();
   if(!text)return toast('No readable text found (scanned image PDF?). Paste text manually.');
   $('ats-resume').value=text;
   $('ats-file-info').textContent=`✓ Loaded: ${f.name} (${(text.match(/\S+/g)||[]).length} words)`;
   if(val('ats-jd'))runAts();else toast('✓ Resume loaded! Pick a job role or paste JD.');
  }catch{toast('Could not read file — try pasting text manually.');}
 };
 $('ats-role-preset').onchange=()=>{
  const k=val('ats-role-preset');
  if(!k){
   $('ats-jd').focus();
   toast('✎ Paste or type the specific Job Description below!');
   return;
  }
  if(ATS_PRESETS[k]){
   $('ats-jd').value=ATS_PRESETS[k];
   if(val('ats-resume'))runAts();else toast('✓ Standard JD loaded! Upload PDF or paste Resume.');
  }
 };
 if($('ats-level'))$('ats-level').onchange=()=>{if(val('ats-resume')&&val('ats-jd'))runAts();};
 $('ats-pull-bio').onclick=()=>{
  const d=getBioData();
  const txt=[d.name,d.role,d.email,d.phone,d.link,d.addr,d.extra,d.s1,d.s2,d.s3,d.s4].filter(Boolean).join('\n');
  if(!val('bio-name')&&!val('bio-s1')&&!val('bio-s2'))return toast('Fill your Biodata/CV first (or click Demo).');
  $('ats-resume').value=txt;
  $('ats-file-info').textContent='✓ Pulled from your built CV';
  if(val('ats-jd'))runAts();else toast('✓ Built CV loaded into ATS Checker!');
 };
 $('ats-run').onclick=runAts;
 $('ats-demo').onclick=()=>{
  $('ats-resume').value='Rahul Das\nrahul.das@example.com | +91 9876543210 | linkedin.com/in/rahul-das\nB.Com (Hons) graduate with 2 years experience. Managed Tally Prime, GST billing, MS Excel, and bank reconciliation for 40+ clients. Reduced billing errors by 30%.';
  $('ats-role-preset').value='accountant';
  $('ats-jd').value=ATS_PRESETS.accountant;
  runAts();
 };
 $('ats-copy-miss').onclick=async()=>{
  if(!lastMissing.length)return toast('No missing keywords!');
  try{await navigator.clipboard.writeText(lastMissing.join(', '));toast('✓ Missing keywords copied!');}catch{}
 };
 if($('ats-copy-ai'))$('ats-copy-ai').onclick=async()=>{
  const res=val('ats-resume'),jd=val('ats-jd');
  if(!res||!jd)return toast('Run ATS check first!');
  const roleLbl=$('ats-role-preset')?.selectedOptions?.[0]?.text||'Target Role';
  const lvl=val('ats-level')||'mid';
  const prompt=[
   `You are a Senior Technical Recruiter & ATS Resume Expert. Review my resume for the role "${roleLbl}" (${lvl} level) and help me pass ATS + impress hiring managers.`,
   '',
   `Current Local ATS Score: ${lastScoreText}`,
   `Breakdown: ${lastBreakdownText}`,
   lastMissing.length?`Missing Keywords to integrate naturally: ${lastMissing.slice(0,20).join(', ')}`:'All core JD keywords matched.',
   '',
   'Please provide:',
   '1. Honest shortlist verdict (0-10) & top 3 weaknesses.',
   '2. Rewrite my Professional Summary (3 crisp lines, ATS-optimized).',
   '3. Rewrite 4 weak bullet points with strong action verbs + measurable metrics.',
   '4. Exact placement suggestions for the missing keywords (without stuffing).',
   '',
   '--- MY RESUME ---',
   res,
   '',
   '--- JOB DESCRIPTION ---',
   jd
  ].join('\n');
  try{await navigator.clipboard.writeText(prompt);toast('✓ AI Prompt copied! Paste in Gemini or ChatGPT free.');}catch{toast('Copy failed — try again.');}
 };
 if($('ats-copy-report'))$('ats-copy-report').onclick=async()=>{
  if(!lastScoreText)return toast('Run ATS check first!');
  const rep=[lastScoreText,lastBreakdownText,'','Essentials Audit:',...lastAuditLines,'',lastTips.length?'Improvement Tips:':'',...lastTips.map(t=>'- '+t),'',lastMissing.length?`Missing Keywords:\n${lastMissing.join(', ')}`:'No missing keywords!'].filter(x=>x!==undefined).join('\n');
  try{await navigator.clipboard.writeText(rep);toast('✓ Full ATS report copied!');}catch{}
 };
 $('ats-clear').onclick=()=>{$('ats-resume').value='';$('ats-jd').value='';$('ats-role-preset').value='';$('ats-file-info').textContent='';$('ats-out').hidden=true;if($('ats-tips-wrap'))$('ats-tips-wrap').hidden=true;lastMissing=[];lastAuditLines=[];lastScoreText='';lastBreakdownText='';lastTips=[];};

 window.addEventListener('hashchange',openMode);
 applyTheme('#4f46e5');renderBio();openMode();
})();
