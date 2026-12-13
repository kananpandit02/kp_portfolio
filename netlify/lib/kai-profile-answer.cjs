const {tokens}=require('./kai-semantic.cjs');
const source=(title,url)=>[{number:1,title,url}];
const bullet=(title,desc)=>'- **'+title+'** — '+desc;
function contactAnswer(q,profile){
 const c=profile?.contact||{},rows=[];
 if(c.email)rows.push(bullet('Email','['+c.email+'](mailto:'+c.email+')'));
 if(c.phone)rows.push(bullet('Phone','['+c.phone+'](tel:'+c.phone+')'));
 if(c.linkedin)rows.push(bullet('LinkedIn','[Kanan Pandit]('+c.linkedin+')'));
 if(c.github)rows.push(bullet('GitHub','[kananpandit02]('+c.github+')'));
 return {reply:rows.length?'## Contact Kanan Pandit\nFor professional enquiries, recruitment or collaboration, you can use these publicly listed contact details:\n\n'+rows.join('\n')+'\n\nEmail or LinkedIn is a good starting point for professional conversations.':'You can find Kanan’s published professional contact options on his [official contact page](/contact.html).',sources:source('Official contact details','/contact.html'),suggestions:['Professional experience','Explore AI projects']};
}
function profileAnswer(q,profile){
 if(!profile)return null;
 const s=q.toLowerCase().trim();
 const direct=/\b(?:contact|reach|connect|email|e-mail|linkedin|phone|mobile|call|collaborat\w*)\b/.test(s)&&!/\b(?:api|algorithm|code|system|application|integration|technical)\b/.test(s);
 if(direct)return contactAnswer(q,profile);
 if(/\b(?:resume|résumé|cv|curriculum vitae)\b/.test(s)&&profile.resume){const degrees=(profile.education||[]).map(x=>bullet(x.title,[x.institution,x.period].filter(Boolean).join(' · ')));return {reply:'## Kanan’s resume\nYou can [view the public resume]('+profile.resume+'). Here are the published academic qualifications:\n\n'+degrees.join('\n'),sources:source('Professional experience','/experience.html'),suggestions:['Technical skills','Professional experience','How can I contact Kanan?']};}
 let section='',title='',url='',rows=[];
 if(/\b(?:education|educational background|qualification[s]?|degree[s]?|academic background|studied|study background)\b/.test(s)){section='education';title='Academic background';url='/education.html';rows=(profile.education||[]).map(x=>bullet(x.title,[x.institution,x.period].filter(Boolean).join(' · ')));}
 else if(/\b(?:skills|expertise|tech stack|technical background|technologies)\b/.test(s)&&!/\b(?:project|experience|graphrag|wildfire|emnist)\b/.test(s)){section='skills';title='Technical expertise';url='/skills.html';rows=(profile.skills||[]).map(x=>bullet(x.title,x.description+(x.tags?.length?' **Tools:** '+x.tags.map(t=>'`'+t.replace(/`/g,'')+'`').join(' · ')+'.':'')));}
 else if(/\b(?:experience|career|work history|professional background|current role)\b/.test(s)&&!/\b(?:technical|project|voice|graphrag|wildfire)\b/.test(s)){section='experience';title='Professional experience';url='/experience.html';rows=(profile.experience||[]).slice(0,4).map(x=>bullet(x.title,[x.company,x.period,x.description].filter(Boolean).join(' · ')));}
 else if(/\b(?:projects?|research|portfolio work)\b/.test(s)||/\b(?:graphrag|wildfire|emnist|cyclegan)\b/.test(s)){section='projects';title='Selected projects';url='/projects.html';const projects=profile.projects||[];const t=new Set(tokens(s).filter(w=>!['projects','skills','experience','show','explore','explain','details','technical','ai'].includes(w)));let ranked=projects.map(x=>({x,score:tokens(x.title).filter(w=>t.has(w)).length})).sort((a,b)=>b.score-a.score);const specific=ranked[0]?.score>0;const selected=specific?ranked.filter(r=>r.score>0).slice(0,3).map(r=>r.x):projects.slice(0,4);if(!specific&&!/^(?:show |explore |list |what are |tell me about )?(?:his |kanan['’]s |kanan )?(?:ai |technical |personal |research )?projects(?:\s+(?:please|overview))?[?.!]*$/i.test(s)&&!/\b(?:portfolio work|research projects)\b/.test(s))return null;rows=selected.map(x=>bullet(x.title,x.description+(x.detail?' '+x.detail:'')+(x.tags?.length?' **Stack:** '+x.tags.map(t=>'`'+t.replace(/`/g,'')+'`').join(' · ')+'.':'')));}
 if(!section||!rows.length)return null;
 return {reply:'## '+title+'\n'+rows.join('\n\n'),sources:source(title,url),suggestions:section==='education'?['Professional experience','Technical skills']:['Explore AI projects','How can I contact Kanan?']};
}
module.exports={contactAnswer,profileAnswer};
