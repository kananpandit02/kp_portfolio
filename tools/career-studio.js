/* Career & Docs Studio — Biodata/Resume, Offline ATS Matcher & Bilingual Letter Maker (KP Verse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('career-studio');
 const all=q=>Array.from(root.querySelectorAll(q));
 const MODES={
  biodata:['Biodata & CV','বায়োডাটা','Resume & Marriage Biodata Maker (A4 প্রিন্ট)','Create clean printable Job Resumes or Marriage Biodatas in minutes.','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0'],
  ats:['ATS Checker','ATS স্কোর','Offline Resume ATS & Keyword Matcher','Compare your resume against any Job Description — 100% locally.','M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  letter:['Letter Maker','আবেদনপত্র','Bengali & English Letter Maker (দরখাস্ত)','Ready templates for BDO, Bank, School, Police GD & Leave.','M4 4h16v16H4zM8 8h8M8 12h6M8 16h4']
 };
 const KEYS=Object.keys(MODES);
 let mode='biodata',toastTimer=0;
 const val=id=>$(id).value.trim();
 const toast=m=>{$('cs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('cs-toast').textContent='';},3000);};

 KEYS.forEach(k=>{
  const [name,bn,,,path]=MODES[k];
  const b=document.createElement('button');b.type='button';b.dataset.mode=k;
  b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
  b.onclick=()=>{if(location.hash!=='#'+k)history.pushState(null,'','#'+k);openMode();};
  $('cs-modes').append(b);
 });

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
  $('pv-bio-contact').textContent=[val('bio-phone'),val('bio-email'),val('bio-addr')].filter(Boolean).join(' · ')||'Phone · Email · Address';
  $('pv-bio-meta').textContent=[val('bio-dob')?'DOB: '+val('bio-dob'):'',val('bio-extra')].filter(Boolean).join(' · ');
  $('pv-bio-s1-lbl').textContent=isMarriage?'Family Details':'Summary / Objective';
  $('pv-bio-s1').textContent=val('bio-s1')||'—';
  $('pv-bio-s2-lbl').textContent=isMarriage?'Education & Occupation':'Education';
  $('pv-bio-s2').textContent=val('bio-s2')||'—';
  $('pv-bio-s3-lbl').textContent=isMarriage?'Expectations / About Me':'Skills & Experience';
  $('pv-bio-s3').textContent=val('bio-s3')||'—';
 }
 for(const id of ['bio-type','bio-name','bio-phone','bio-email','bio-addr','bio-dob','bio-extra','bio-s1','bio-s2','bio-s3']){
  $(id).addEventListener('input',updateBio);
 }
 $('bio-print').onclick=()=>window.print();
 $('bio-clear').onclick=()=>{
  for(const id of ['bio-name','bio-phone','bio-email','bio-addr','bio-dob','bio-extra','bio-s1','bio-s2','bio-s3'])$(id).value='';
  updateBio();toast('Cleared biodata.');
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
  const score=jdWords.length?Math.round(hit.length/jdWords.length*100):0;
  $('ats-score').textContent=`ATS Match Score: ${score}% (${hit.length} / ${jdWords.length} keywords)`;
  const hitBox=$('ats-hit'),missBox=$('ats-miss');hitBox.replaceChildren();missBox.replaceChildren();
  hit.slice(0,40).forEach(w=>{const s=document.createElement('span');s.className='kps-pill';s.textContent='✓ '+w;hitBox.append(s);});
  miss.slice(0,40).forEach(w=>{const s=document.createElement('span');s.className='kps-pill miss';s.textContent='+ '+w;missBox.append(s);});
  $('ats-out').hidden=false;
 }
 $('ats-run').onclick=runAts;
 $('ats-clear').onclick=()=>{$('ats-resume').value='';$('ats-jd').value='';$('ats-out').hidden=true;};

 /* ===== 3. LETTER MAKER ===== */
 const TPLS={
  bdo_bn:`মাননীয় সমষ্টি উন্নয়ন আধিকারিক (BDO),\n[ব্লকের নাম], [জেলা]\n\nবিষয়: আয় ও বাসস্থান শংসাপত্রের জন্য আবেদন।\n\nমহাশয়,\nবিনীত নিবেদন এই যে, আমি [আপনার নাম], পিতা: [পিতার নাম], গ্রাম: [ঠিকানা]। আমার [কলেজ ভর্তি / স্কলারশিপ / পরীক্ষার] জন্য একটি আয় ও বাসস্থান শংসাপত্রের একান্ত প্রয়োজন।\n\nঅতএব মহাশয়ের নিকট বিনীত প্রার্থনা, আমায় উক্ত শংসাপত্র প্রদান করে বাধিত করবেন।\n\nবিনীত,\n[আপনার নাম]\nমোবাইল: [নম্বর]\nতারিখ: [তারিখ]`,
  bank_en:`To,\nThe Branch Manager,\n[Bank Name], [Branch]\n\nSubject: Request for KYC / Mobile Number Update\n\nRespected Sir/Madam,\nI hold savings account number [A/C No] at your branch. Kindly update my KYC / registered mobile number to [Mobile]. Self-attested copies of Aadhaar and PAN are attached.\n\nThanking you,\nYours faithfully,\n[Your Name]\nDate: [Date]`,
  leave_en:`To,\nThe Principal / Manager,\n[School / Office Name]\n\nSubject: Application for Leave\n\nRespected Sir/Madam,\nDue to [reason], I will be unable to attend from [Start Date] to [End Date]. Kindly grant me leave for these days.\n\nThanking you,\nYours faithfully,\n[Your Name]\nDate: [Date]`,
  gd_bn:`মাননীয় ভারপ্রাপ্ত আধিকারিক (O.C.),\n[থানার নাম], [জেলা]\n\nবিষয়: গুরুত্বপূর্ণ নথি হারানো সংক্রান্ত সাধারণ ডায়েরি (G.D.)।\n\nমহাশয়,\nবিনীত নিবেদন, আমি [আপনার নাম], পিতা: [পিতার নাম], ঠিকানা: [ঠিকানা]। গত [তারিখ] তারিখে [স্থান] থেকে আমার [আধার / ভোটার / মোবাইল / সার্টিফিকেট] হারিয়ে গেছে।\n\nঅতএব অনুগ্রহ করে এই বিষয়ে একটি সাধারণ ডায়েরি (G.D.) নথিভুক্ত করে আমাকে কপি প্রদান করুন।\n\nবিনীত,\n[আপনার নাম]\nমোবাইল: [নম্বর]`
 };
 all('[data-lt-tpl]').forEach(b=>b.onclick=()=>{
  $('lt-body').value=TPLS[b.dataset.ltTpl]||'';updateLetter();
 });
 function updateLetter(){$('lt-pv').textContent=$('lt-body').value||'Choose a template or write your letter…';}
 $('lt-body').addEventListener('input',updateLetter);
 $('lt-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('lt-body').value);toast('✓ Letter copied!');}catch{}};
 $('lt-print').onclick=()=>window.print();
 $('lt-clear').onclick=()=>{$('lt-body').value='';updateLetter();};

 window.addEventListener('hashchange',openMode);
 updateBio();$('lt-body').value=TPLS.bdo_bn;updateLetter();openMode();
})();
