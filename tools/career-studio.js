/* Career & Docs Studio — Biodata/Resume, Offline ATS Matcher & Bilingual Letter Maker (KP Verse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('career-studio');
 const all=q=>Array.from(root.querySelectorAll(q));
 const MODES={
  biodata:['Biodata & CV','বায়োডাটা','Resume & Marriage Biodata Maker (A4 প্রিন্ট)','Create clean printable Job Resumes or Marriage Biodatas with photo & color theme.','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0'],
  ats:['ATS Checker','ATS স্কোর','Offline Resume ATS & Keyword Matcher','Compare your resume against any Job Description — 100% locally.','M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  letter:['Letter Maker','আবেদনপত্র','Bengali & English Letter Maker (দরখাস্ত)','Ready templates for BDO, Ration/Voter, Bank, Police GD & Leave with auto date.','M4 4h16v16H4zM8 8h8M8 12h6M8 16h4']
 };
 const KEYS=Object.keys(MODES);
 let mode='biodata',toastTimer=0,theme='#4f46e5',lastMissing=[];
 const val=id=>$(id).value.trim();
 const toast=m=>{$('cs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('cs-toast').textContent='';},3000);};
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
  if($('pv-bio-sheet'))$('pv-bio-sheet').style.borderTopColor=color;
  if($('pv-bio-tag'))$('pv-bio-tag').style.color=color;
  if($('pv-bio-hr'))$('pv-bio-hr').style.borderTopColor=color;
  for(const id of ['pv-bio-s1-lbl','pv-bio-s2-lbl','pv-bio-s3-lbl'])if($(id))$(id).style.color=color;
  if($('lt-sheet'))$('lt-sheet').style.borderTopColor=color;
  if($('ats-bar'))$('ats-bar').style.background=color;
 }
 all('[data-cs-theme]').forEach(b=>b.onclick=()=>applyTheme(b.dataset.csTheme));

 function openMode(){
  const h=location.hash.slice(1);mode=KEYS.includes(h)?h:'biodata';
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('cs-title').textContent=MODES[mode][2];$('cs-hint').textContent=MODES[mode][3];
 }

 /* ===== 1. BIODATA & CV ===== */
 function updateBio(){
  const isMarriage=val('bio-type')==='marriage';
  $('pv-bio-tag').textContent=isMarriage?'MARRIAGE BIODATA':'CURRICULUM VITAE';
  $('pv-bio-name').textContent=val('bio-name')||'Your Full Name';
  $('pv-bio-role').textContent=val('bio-role');
  $('pv-bio-contact').textContent=[val('bio-phone'),val('bio-email'),val('bio-addr')].filter(Boolean).join(' · ')||'Phone · Email · Address';
  $('pv-bio-meta').textContent=[val('bio-dob')?'DOB: '+val('bio-dob'):'',val('bio-extra')].filter(Boolean).join(' · ');
  $('pv-bio-s1-lbl').textContent=isMarriage?'Family Details':'Summary / Objective';
  $('pv-bio-s2-lbl').textContent=isMarriage?'Education & Occupation':'Education';
  $('pv-bio-s3-lbl').textContent=isMarriage?'Expectations / About Me':'Skills & Experience';
  $('pv-bio-s1').textContent=val('bio-s1')||'—';
  $('pv-bio-s2').textContent=val('bio-s2')||'—';
  $('pv-bio-s3').textContent=val('bio-s3')||'—';
  $('pv-bio-sheet').style.border=isMarriage?`2px solid ${theme}`:'1px solid #cbd5e1';
  $('pv-bio-sheet').style.borderTop=`6px solid ${theme}`;
 }
 for(const id of ['bio-type','bio-name','bio-role','bio-phone','bio-email','bio-addr','bio-dob','bio-extra','bio-s1','bio-s2','bio-s3']){
  $(id).addEventListener('input',updateBio);
  $(id).addEventListener('change',updateBio);
 }
 $('bio-photo-file').onchange=e=>{
  const f=e.target.files?.[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
   const img=$('pv-bio-photo');img.src=r.result;img.hidden=false;
   $('bio-photo-rm').hidden=false;toast('✓ Photo added (ছবি যুক্ত হয়েছে)');
  };
  r.readAsDataURL(f);
 };
 $('bio-photo-rm').onclick=()=>{
  const img=$('pv-bio-photo');img.removeAttribute('src');img.hidden=true;
  $('bio-photo-file').value='';$('bio-photo-rm').hidden=true;
 };
 $('bio-demo').onclick=()=>{
  const isM=val('bio-type')==='marriage';
  $('bio-name').value=isM?'Rahul Das':'Rahul Das';
  $('bio-role').value=isM?'Father: Mr. Bimal Das':'Junior Accountant / Office Assistant';
  $('bio-dob').value='1999-05-14';
  $('bio-phone').value='+91 9876543210';
  $('bio-email').value='rahul.das@example.com';
  $('bio-extra').value=isM?'Height: 5\'8" · Hindu, General':'Bengali, English, Hindi';
  $('bio-addr').value='Bankura, West Bengal – 722101';
  $('bio-s1').value=isM?'Father: Bimal Das (Business)\nMother: Sita Das (Homemaker)\nSibling: 1 younger sister (Student)':'Detail-oriented graduate with strong MS Excel, Tally Prime, and documentation skills.';
  $('bio-s2').value=isM?'B.Com (Hons), Bankura University\nJob: Accountant at ABC Traders, ₹28,000/month':'• B.Com (Hons) — Bankura University (2021)\n• H.S. (WBCHSE) — 82% (2018)';
  $('bio-s3').value=isM?'Simple, family-oriented & supportive partner.\nContact family between 6–9 PM.':'• Tally Prime, GST Billing, MS Excel\n• 2 yrs experience in office accounts & online portals';
  updateBio();toast('✨ Demo filled — edit with customer details');
 };
 $('bio-print').onclick=()=>window.print();
 $('bio-wa').onclick=()=>{
  const lines=[
   `*${val('bio-type')==='marriage'?'MARRIAGE BIODATA':'CURRICULUM VITAE'}*`,
   val('bio-name'),val('bio-role'),
   [val('bio-phone'),val('bio-email')].filter(Boolean).join(' · '),
   val('bio-addr'),
   val('bio-s2')?`\n*${$('pv-bio-s2-lbl').textContent}:*\n${val('bio-s2')}`:'',
   val('bio-s3')?`\n*${$('pv-bio-s3-lbl').textContent}:*\n${val('bio-s3')}`:''
  ].filter(Boolean).join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`,'_blank','noopener');
 };
 $('bio-clear').onclick=()=>{
  for(const id of ['bio-name','bio-role','bio-phone','bio-email','bio-addr','bio-dob','bio-extra','bio-s1','bio-s2','bio-s3'])$(id).value='';
  $('bio-photo-rm').click();updateBio();toast('Cleared biodata.');
 };

 /* ===== 2. ATS MATCHER ===== */
 const STOP=new Set(['and','the','for','with','from','that','this','are','will','your','have','has','you','our','not','but','can','all','any','job','role','work','team','using','into','more','also','must','good','strong','experience','years','year','knowledge','skills','skill','ability','required','preferred','about','such','their','other','been','were','when','what','where','which','who','how']);
 function tokenize(text){
  const matches=text.toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g)||[];
  return new Set(matches.filter(w=>w.length>2&&!STOP.has(w)));
 }
 function runAts(){
  const resText=val('ats-resume'),jdText=val('ats-jd');
  if(!resText||!jdText)return toast('Paste both Resume and Job Description.');
  const jdWords=[...tokenize(jdText)];
  const resSet=tokenize(resText);
  const hit=jdWords.filter(w=>resSet.has(w));
  const miss=jdWords.filter(w=>!resSet.has(w));
  lastMissing=miss;
  const score=jdWords.length?Math.round(hit.length/jdWords.length*100):0;
  const label=score>=75?'Strong Match':score>=45?'Good Match':'Needs Improvement';
  $('ats-score').textContent=`ATS Match Score: ${score}% — ${label} (${hit.length} / ${jdWords.length} keywords)`;
  $('ats-bar').style.width=score+'%';
  $('ats-bar').style.background=score>=75?'#059669':score>=45?'#f59e0b':'#dc2626';
  const hitBox=$('ats-hit'),missBox=$('ats-miss');hitBox.replaceChildren();missBox.replaceChildren();
  hit.slice(0,40).forEach(w=>{const s=document.createElement('span');s.className='kps-pill';s.textContent='✓ '+w;hitBox.append(s);});
  miss.slice(0,40).forEach(w=>{const s=document.createElement('span');s.className='kps-pill miss';s.textContent='+ '+w;missBox.append(s);});
  $('ats-out').hidden=false;
 }
 $('ats-run').onclick=runAts;
 $('ats-demo').onclick=()=>{
  $('ats-resume').value='B.Com graduate experienced in Tally Prime, GST billing, MS Excel, bank reconciliation, data entry, and client communication.';
  $('ats-jd').value='Looking for an Accounts Assistant with Tally Prime, GST filing, MS Excel, TDS, invoice generation, payroll, and communication skills.';
  runAts();
 };
 $('ats-copy-miss').onclick=async()=>{
  if(!lastMissing.length)return toast('No missing keywords!');
  try{await navigator.clipboard.writeText(lastMissing.join(', '));toast('✓ Missing keywords copied!');}catch{}
 };
 $('ats-clear').onclick=()=>{$('ats-resume').value='';$('ats-jd').value='';$('ats-out').hidden=true;lastMissing=[];};

 /* ===== 3. LETTER MAKER ===== */
 const getTpls=()=>{const d=todayStr();return {
  bdo_bn:`মাননীয় সমষ্টি উন্নয়ন আধিকারিক (BDO),\n[ব্লকের নাম], [জেলা]\n\nবিষয়: আয় ও বাসস্থান শংসাপত্রের জন্য আবেদন।\n\nমহাশয়,\nবিনীত নিবেদন এই যে, আমি [আপনার নাম], পিতা: [পিতার নাম], গ্রাম: [ঠিকানা]। আমার [কলেজ ভর্তি / স্কলারশিপ / পরীক্ষার] জন্য একটি আয় ও বাসস্থান শংসাপত্রের একান্ত প্রয়োজন।\n\nঅতএব মহাশয়ের নিকট বিনীত প্রার্থনা, আমায় উক্ত শংসাপত্র প্রদান করে বাধিত করবেন।\n\nবিনীত,\n[আপনার নাম]\nমোবাইল: [নম্বর]\nতারিখ: ${d}`,
  gd_bn:`মাননীয় ভারপ্রাপ্ত আধিকারিক (O.C.),\n[থানার নাম], [জেলা]\n\nবিষয়: গুরুত্বপূর্ণ নথি হারানো সংক্রান্ত সাধারণ ডায়েরি (G.D.)।\n\nমহাশয়,\nবিনীত নিবেদন, আমি [আপনার নাম], পিতা: [পিতার নাম], ঠিকানা: [ঠিকানা]। গত [তারিখ] তারিখে [স্থান] থেকে আমার [আধার / ভোটার / মোবাইল / সার্টিফিকেট] হারিয়ে গেছে।\n\nঅতএব অনুগ্রহ করে এই বিষয়ে একটি সাধারণ ডায়েরি (G.D.) নথিভুক্ত করে আমাকে কপি প্রদান করুন।\n\nবিনীত,\n[আপনার নাম]\nমোবাইল: [নম্বর]\nতারিখ: ${d}`,
  ration_bn:`মাননীয় খাদ্য ও সরবরাহ আধিকারিক,\n[ব্লক / পৌরসভা], [জেলা]\n\nবিষয়: রেশন কার্ড / ভোটার কার্ডের তথ্য সংশোধনের আবেদন।\n\nমহাশয়,\nবিনীত নিবেদন, আমি [আপনার নাম], কার্ড নম্বর: [কার্ড নম্বর]। আমার কার্ডে [নাম / জন্মতারিখ / ঠিকানা] ভুলভাবে মুদ্রিত হয়েছে। সঠিক প্রমাণপত্র (আধার/জন্ম শংসাপত্র) সংযুক্ত করা হলো।\n\nঅতএব অনুগ্রহ করে তথ্যটি সংশোধন করে বাধিত করবেন।\n\nবিনীত,\n[আপনার নাম]\nমোবাইল: [নম্বর]\nতারিখ: ${d}`,
  bank_en:`To,\nThe Branch Manager,\n[Bank Name], [Branch]\n\nSubject: Request for KYC / Mobile Number Update\n\nRespected Sir/Madam,\nI hold savings account number [A/C No] at your branch. Kindly update my KYC / registered mobile number to [Mobile]. Self-attested copies of Aadhaar and PAN are attached.\n\nThanking you,\nYours faithfully,\n[Your Name]\nMobile: [Mobile]\nDate: ${d}`,
  atm_en:`To,\nThe Branch Manager,\n[Bank Name], [Branch]\n\nSubject: Request for New ATM Card / Passbook Issue\n\nRespected Sir/Madam,\nI maintain savings account number [A/C No] at your branch. Kindly issue a new ATM debit card / updated passbook at the earliest.\n\nThanking you,\nYours faithfully,\n[Your Name]\nMobile: [Mobile]\nDate: ${d}`,
  leave_en:`To,\nThe Principal / Headmaster,\n[School / College Name]\n\nSubject: Application for Leave of Absence\n\nRespected Sir/Madam,\nDue to [reason], I will be unable to attend classes from [Start Date] to [End Date]. Kindly grant me leave for these days.\n\nThanking you,\nYours obediently,\n[Your Name], Class/Roll: [Details]\nDate: ${d}`,
  office_en:`To,\nThe Manager / HR,\n[Company / Office Name]\n\nSubject: Request for Leave\n\nRespected Sir/Madam,\nI kindly request leave from [Start Date] to [End Date] due to [personal/medical reason]. I will ensure pending work is managed smoothly.\n\nThanking you,\nYours sincerely,\n[Your Name]\nDate: ${d}`,
  cert_en:`To,\nThe Principal / Authority,\n[Institution Name]\n\nSubject: Request for Character / Bonafide Certificate\n\nRespected Sir/Madam,\nI am a student/alumnus of your institution (Reg No: [No]). I urgently need a Character / Bonafide Certificate for [higher studies / job / scholarship]. Kindly issue the same.\n\nThanking you,\nYours faithfully,\n[Your Name]\nDate: ${d}`
 };};
 all('[data-lt-tpl]').forEach(b=>b.onclick=()=>{
  $('lt-body').value=getTpls()[b.dataset.ltTpl]||'';updateLetter();
 });
 function updateLetter(){$('lt-sheet').textContent=$('lt-body').value||'Choose a template or write your letter…';}
 $('lt-body').addEventListener('input',updateLetter);
 $('lt-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('lt-body').value);toast('✓ Letter copied!');}catch{}};
 $('lt-wa').onclick=()=>window.open(`https://wa.me/?text=${encodeURIComponent($('lt-body').value)}`,'_blank','noopener');
 $('lt-print').onclick=()=>window.print();
 $('lt-clear').onclick=()=>{$('lt-body').value='';updateLetter();};

 window.addEventListener('hashchange',openMode);
 applyTheme('#4f46e5');updateBio();$('lt-body').value=getTpls().bdo_bn;updateLetter();openMode();
})();
