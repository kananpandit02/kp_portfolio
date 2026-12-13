// Autonomous portfolio answer routing: independent, deterministic and grounded in the public profile.
// No model downloads, inference services, prompt forwarding or raw source excerpts.
const core=require('./kai-core.cjs');
const {needsConfirmation}=require('./kai-visitor-answer.cjs');
const {tokens}=require('./kai-semantic.cjs');
const lexicon=['experience','education','qualification','qualifications','projects','project','portfolio','technical','skills','certification','certifications','dissertation','graphrag','wildfire','emnist','cyclegan','livekit','pipecat','langgraph','python','contact','resume','career','mathematics','programming','restaurant','concierge','retail','catalog','architecture','technology','technologies','availability','recruiter','research'];
function oneEdit(a,b){if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;if(a.length===b.length){const d=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])d.push(i);return d.length===1||d.length===2&&d[1]===d[0]+1&&a[d[0]]===b[d[1]]&&a[d[1]]===b[d[0]];}if(a.length>b.length)[a,b]=[b,a];let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i)===b.slice(i+1);}
function normalize(q){return core.norm(q).replace(/\b[a-z]{5,}\b/g,w=>{if(lexicon.includes(w))return w;const matches=lexicon.filter(x=>oneEdit(w,x));return matches.length===1?matches[0]:w;});}
const casual=/^(?:hi+|hii+|he+l+o+|he+y+|hlo|helo|good (?:morning|evening|afternoon|night)|gud (?:morning|evening)|thanks+|thank ?you|thx|great|nice+|awesome|excellent|wonderful|amazing|very good|good job|ok(?:ay)?|yes|yep|no|nope|bye+|good ?bye|see you later|take care|sorry|how are you|how r u)[?.!, ]*$/i;
const follow=/^(?:tell me more|explain more|more details?|continue|elaborate|what (?:about|stack|tools?|technologies|methods?|was the outcome|did he use)|which (?:tools|technologies|methods)|how (?:did he|does it|was it)|and (?:what|how)|(?:it|that|those|his|he)\b)/i;
const topic=/\b(?:graphrag|wildfire|emnist|cyclegan|voice|speech|livekit|pipecat|hotel|concierge|restaurant|food ordering|retail|catalog|case studies|projects?|experience|education|qualification|skills|certification|dissertation|programming)\b/i;
function topicOf(history){for(const h of [...history].reverse()){if(h.role!=='user'||core.restricted(h.content)||core.personalInput(h.content))continue;const s=normalize(h.content);if(casual.test(s)||needsConfirmation(s))continue;const m=s.match(/\b(?:graphrag|wildfire|emnist|cyclegan|voice|speech|livekit|pipecat|hotel|concierge|restaurant|food ordering|retail|catalog|dissertation|certification)\b/i)||s.match(topic);if(m)return m[0];}return '';}
function shape(q){return q.replace(/\b(?:academic credentials|academic record|educational qualifications|academic qualifications|where did (?:he|kanan) study|what did (?:he|kanan) study|which college did (?:he|kanan) attend)\b/g,'educational background').replace(/\b(?:employment history|work background|career path|career history|professional journey|past roles|work record)\b/g,'professional experience').replace(/\b(?:specialities|specialties|specializations|tech competencies|technical abilities|tech abilities|areas of expertise|technical capabilities|skill set|skillset)\b/g,'technical skills').replace(/\b(?:portfolio projects|personal projects|research portfolio|what (?:has|did) (?:he|kanan) (?:built|build|developed|develop))\b/g,'projects').replace(/\b(?:get in touch|reach out to|connect with)\b/g,'contact');}
function result(reply,title,url){return {reply,sources:url?[{number:1,title,url}]:[]};}
function comparisons(q,p){if(!/\b(?:compare|comparison|versus|vs\.?|difference between)\b/.test(q))return null;const named=(p.projects||[]).filter(x=>{const key=x.title.toLowerCase().match(/\b(?:graphrag|wildfire|emnist|cyclegan)\b/);return key&&q.includes(key[0]);});if(named.length<2)return null;return result('## Project comparison\n'+named.slice(0,3).map(x=>'- **'+x.title+'** — '+x.description+(x.tags?.length?' **Stack:** '+x.tags.join(' · ')+'.':'')).join('\n\n')+'\n\nThese are distinct published projects; their outcomes should not be compared as if they used the same evaluation task.','Selected projects','/projects.html');}
function resolve(raw,p,history=[],index=null){const q=normalize(raw),s=shape(q);const direct=core.quickAnswer(s,p);if(direct&&!/\b(?:can he build|can kanan build|can you build|for our|for my)\b/.test(s))return direct;
 if(needsConfirmation(s))return core.visitorAnswer(s,p);
 const comp=comparisons(s,p);if(comp)return comp;
 // Ground follow-ups in the previous user's recognized topic, never in assistant text or fabricated claims.
 const context=follow.test(s)&&!topic.test(s)?topicOf(history):'';
 const target=context?context+' '+s:s;
 if(context&&/\b(?:stack|tools?|technologies|methods?|outcome|contributions?)\b/.test(s)){
  const project=(p.projects||[]).find(x=>x.title.toLowerCase().includes(context));
  if(project&&project.tags?.length)return result('## '+project.title+'\n'+project.description+'\n\n- **Published technical stack** — '+project.tags.join(' · ')+'.'+(project.detail?'\n\n'+project.detail:''),'Selected projects','/projects.html');
  const applied=(p.applied||[]).find(x=>x.title.toLowerCase().includes(context));if(applied)return core.visitorAnswer('technical contributions '+context,p);
 }
 const appliedQuestion=target.replace(/^what is (?:kanan['’]s |his )?(?:experience (?:with|in)|work (?:with|in)) /,'experience in ');
 const known=core.visitorAnswer(appliedQuestion,p)||core.profileAnswer(target,p);if(known)return known;
 // Match a named published skill or tool only when the visitor is asking about its actual use.
 if(/\b(?:does|uses?|know|familiar|experience|worked|skills?|expertise|explain|how|what|tell)\b/.test(target)&&!/\b(?:salary|private|guarantee|write|code example|tutorial|benchmark|exact|pricing|version|how many|how much|compare|difference)\b/.test(target)){
  const words=new Set(tokens(target));const candidates=(p.skills||[]).filter(x=>[x.title,...(x.tags||[])].some(t=>{const ts=t.toLowerCase().match(/[a-z0-9]{3,}/g)||[];return ts.length&&ts.every(w=>words.has(w)||target.includes(w));}));if(candidates.length===1){const x=candidates[0];return result('## '+x.title+'\n'+x.description+(x.tags?.length?'\n\n- **Published tools** — '+x.tags.join(' · ')+'.':''),'Technical skills','/skills.html');}
 }
 // Use lexical + local LSA retrieval as a tie-breaker for a named, published skill,
 // not as a licence to answer unsupported factual claims or expose raw excerpts.
 if(index&&/\b(?:what|tell|explain|describe|experience|familiar|know|use|worked)\b/.test(target)&&!/\b(?:private|salary|benchmark|exact|version|how many|how much|write|tutorial|compare|difference|guarantee|invent|unpublished)\b/.test(target)){
  const meaningful=target.match(/[a-z0-9]{3,}/g)||[];
  const matching=(p.skills||[]).filter(x=>[x.title,...(x.tags||[])].some(label=>{const l=label.toLowerCase().trim();return l.length>=4&&l.split(/\s+/).every(w=>meaningful.includes(w));}));
  if(matching.length>1){const hits=core.retrieve(index,target,'',5).filter(h=>h.url.split('#')[0]==='/skills.html'&&h.matched>=2);const hit=hits[0];if(hit){const named=matching.filter(x=>hit.heading.toLowerCase().includes(x.title.toLowerCase()));if(named.length===1){const x=named[0];return result('## '+x.title+'\n'+x.description+(x.tags?.length?'\n\n- **Published tools** — '+x.tags.join(' · ')+'.':''),'Technical skills','/skills.html');}}}
 }
 return null;
}
module.exports={normalize,resolve,topicOf};
