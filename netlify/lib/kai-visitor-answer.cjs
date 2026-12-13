// Deterministic, source-backed visitor answers. No invented hiring terms or service promises.
const {tokens}=require('./kai-semantic.cjs');
const line=(title,body)=>'- **'+title+'** — '+body;
const result=(reply,title,url)=>({reply,sources:url?[{number:1,title,url}]:[]});
const referral='Please [contact Kanan directly](/contact.html) to discuss the details.';
const norm=q=>String(q).normalize('NFKC').toLowerCase().replace(/\b(?:experiance|experence|expereince)\b/g,'experience').replace(/\b(?:qualificaton|qualifcation|qualifcations)\b/g,'qualification').replace(/\b(?:projet|projcts|projecs)\b/g,'projects').replace(/\b(?:contcat|conatct|contect)\b/g,'contact').replace(/\b(?:availablity|availble)\b/g,'availability');
const tags=x=>x?.length?' **Stack:** '+x.map(t=>'\x60'+t.replace(/\x60/g,'')+'\x60').join(' · ')+'.':'';
function needsConfirmation(q){const s=norm(q);return /\b(?:notice period|joining date|join immediately|immediate joiner|available to join|availability|available for (?:work|hire|freelance|a call)|expected (?:ctc|salary)|current ctc|compensation|hourly rate|pricing|quote|budget|cost|charge|delivery timeline|deadline|how much (?:would|does|will)|how long (?:would|will).*take|guarantee|sla|relocat\w*|work authorization|visa sponsorship|remote work|open to relocate)\b/.test(s);}
function visitorAnswer(q,p){
 if(!p)return null;const s=norm(q);
 const contact=()=>result('I don’t have verified details about that in Kanan’s public portfolio. '+referral,'Contact Kanan','/contact.html');
 if(needsConfirmation(s))return contact();
 if(/\b(?:client names?|customer names?|confidential architecture|proprietary code|private repo)\b/.test(s))return result('Kanan’s public case studies describe anonymised engineering work. I can explain the published contributions, but I can’t share confidential client information. '+referral,'Applied case studies','/case-studies.html');
 if(/\b(?:dissertation|thesis)\b/.test(s)&&p.dissertation?.title)return result('## '+p.dissertation.title+'\n'+(p.dissertation.description||'This is the dissertation listed in Kanan’s academic portfolio.')+'\n\nFor the full research methodology or unpublished findings, '+referral.charAt(0).toLowerCase()+referral.slice(1),'Education','/education.html');
 if(/\b(?:certifications?|certificates?|nptel|iit ropar|iit delhi)\b/.test(s)&&p.certifications?.length)return result('## Published certifications\n'+p.certifications.map(x=>line(x.title,[x.institution,x.period,x.score,x.detail].filter(Boolean).join(' · '))).join('\n\n'),'Education','/education.html');
 if(/\b(?:who is kanan|about kanan|introduce kanan|tell me about kanan|summari[sz]e (?:his|kanan)|candidate profile|candidate summary|professional summary|why (?:should|would) (?:we|i) hire|suitable (?:candidate|for)|good fit|fit for)\b/.test(s)){
  const role=p.experience?.[0],degree=(p.education||[]).find(x=>/M\.Sc/i.test(x.title)),skills=(p.skills||[]).filter(x=>/agentic|rag|voice/i.test(x.title));
  if(role||degree)return {reply:'## Professional overview\n'+[role&&line(role.title,[role.company,role.period,role.description].filter(Boolean).join(' · ')),degree&&line(degree.title,[degree.institution,degree.period].filter(Boolean).join(' · ')),skills.length&&line('Relevant technical strengths',skills.map(x=>x.title).join(', ')+'.')].filter(Boolean).join('\n\n')+'\n\nFor role-specific requirements, interview availability or hiring terms, '+referral.charAt(0).toLowerCase()+referral.slice(1),sources:[{number:1,title:'Professional experience',url:'/experience.html'},{number:2,title:'Education',url:'/education.html'},{number:3,title:'Technical skills',url:'/skills.html'}]};
 }
 if(/\b(?:programming languages?|coding languages?|what languages? (?:does|can).*program|python|fastapi|docker|kubernetes|redis|azure|mlops|github actions|langfuse|pytest|sql)\b/.test(s)&&!/\b(?:write|implement|debug|code example|tutorial|difference|how to)\b/.test(s)){
  const all=[...(p.languages||[]),...(p.toolkit||[])];const broad=/programming languages?|coding languages?/.test(s);const matches=broad?p.languages:all.filter(x=>s.includes(x.title.toLowerCase()));
  if(matches?.length)return result('## '+(broad?'Programming languages':'Technical tools')+'\n'+matches.map(x=>line(x.title,x.description||'Listed in Kanan’s public technical profile.')).join('\n\n'),'Technical skills','/skills.html');
 }
 const appliedIntent=/\b(?:voice|speech|livekit|pipecat|webrtc|hotel|hospitality|concierge|restaurant|food ordering|cart|loyalty|retail|ecommerce|e-commerce|catalogue|catalog|avatar|api validation|case studies|applied work|applied ai)\b/.test(s);
 if(appliedIntent&&p.applied?.length&&!/\b(?:what is|define|difference between|tutorial)\b/.test(s)){
  const ts=new Set(tokens(s).filter(t=>!['projects','experience','skills','explain','show','build','client','ai','system'].includes(t)));
  const ranked=p.applied.map(x=>({x,score:tokens(x.title+' '+x.description+' '+x.tags.join(' ')).filter(t=>ts.has(t)).length})).sort((a,b)=>b.score-a.score);
  const broad=/case studies|applied work|applied ai/.test(s);const selected=broad?p.applied.slice(0,4):ranked.filter(r=>r.score>0).slice(0,2).map(r=>r.x);
  if(selected.length){const detailed=/how|architecture|contributions?|technical|build|built|implement|reliability/.test(s);const rows=selected.map(x=>line(x.title,x.description+(x.outcome?' **Outcome:** '+x.outcome:'')+(detailed&&x.contributions?.length?' '+x.contributions.slice(0,3).join(' '):'')+tags(x.tags)));return result('## '+(selected.length===1?selected[0].title:'Relevant applied AI work')+'\n'+rows.join('\n\n')+(/\b(?:our|my|client|hire|build us|can he|can you)\b/.test(s)?'\n\nThese are examples of published experience, not a commitment to deliver a new project. '+referral:''),'Applied case studies','/case-studies.html');}
 }
 if(/\b(?:years of experience|how much experience|how long.*(?:work|experience)|total experience|when did.*join|when did.*start|current (?:company|employer|job)|where does.*work|where is.*working|working at|job title)\b/.test(s)&&p.experience?.length){return result('## Published work history\n'+p.experience.slice(0,2).map(x=>line(x.title,[x.company,x.period,x.description].filter(Boolean).join(' · '))).join('\n\n')+'\n\nThese are the dates published in the portfolio. For current employment status or an exact experience calculation, '+referral.charAt(0).toLowerCase()+referral.slice(1),'Professional experience','/experience.html');}
 return null;
}
module.exports={visitorAnswer,norm,needsConfirmation};
