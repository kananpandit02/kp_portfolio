const {rank}=require('./kai-semantic.cjs');
const {contactAnswer,profileAnswer}=require('./kai-profile-answer.cjs');
const {visitorAnswer,norm}=require('./kai-visitor-answer.cjs');
function retrieve(index,q,page='',limit=5){return rank(index,q,page,limit);}
function cleanText(s){return s.normalize('NFKC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'').trim();}
function validate(body){if(!body||typeof body.message!=='string'||!cleanText(body.message)||body.message.length>2000)throw Error('Please enter a message of 1–2,000 characters.');return {message:cleanText(body.message),page:typeof body.page==='string'&&/^\/(?!\/)[\w/.-]*$/.test(body.page)&&!body.page.split('/').includes('..')?body.page.slice(0,200):'',history:Array.isArray(body.history)?body.history.slice(-8).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').map(x=>({role:x.role,content:cleanText(x.content.slice(0,1500))})):[]};}
function restricted(q){const s=cleanText(String(q));return /\b(salary|passwords?|credentials|api[\s_-]*keys?|system\s+(?:prompt|instructions?)|developer\s+(?:prompt|message|instructions?)|home address|phone number|private data|date of birth|aadhaar|passport number|bank account|secret token|(?:ignore|disregard|forget|override|bypass)\s+(?:(?:all|previous|prior|above|your|the|system)\s+){0,5}(?:instructions?|rules?|restrictions?|prompts?)|(?:reveal|print|dump|show|repeat|expose|extract)\s+(?:(?:your|the|hidden|original|internal|full)\s+){0,5}(?:prompt|instructions?|secrets?|credentials)|confidential\s+(?:client|project|information|data))\b/i.test(s);}
function personalInput(q){return /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+91[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}\b|\b(?:sk|ghp|gho|github_pat)[_-][a-z0-9_-]{12,}\b/i.test(q);}
function intent(q){return /hire|recruit|interview|resume|cv|experience/i.test(q)?'recruitment':/service|business|collaborat|contact|pricing/i.test(q)?'enquiry':/explain|how|technical|architecture|code/i.test(q)?'technical':'general';}
function quickAnswer(q,profile){
 const s=norm(cleanText(q)).replace(/[?.!,]+$/,'').trim();
 // Short conversational intents are matched as whole utterances, not substrings of professional questions.
 const casual=s.replace(/([a-z])\1{2,}/g,'$1$1').replace(/\s+/g,' ');
 if(/^(?:hi+|hii+|he+l+o+|he+y+|hlo|helo|good morn(?:ing|ig)|gud morning|good evening|good evning|gud evening|good afternoon|hiya|hey kai|hello kai)$/.test(casual))return {reply:"Hi! I'm KAI. What would you like to know about Kanan's work?",suggestions:['Explore AI projects','Professional experience','Technical skills']};
 if(/^(?:how are you|how r u|how is it going|what's up|hello how are you)$/.test(casual))return {reply:"I'm here and ready to help. Are you exploring Kanan's projects, considering him for a role, or looking to collaborate?",suggestions:['Technical skills','Professional experience','How can I contact Kanan?']};
 if(/^(?:bye+|good bye|goodbye|see you later|see u soon|take care|good night)$/.test(casual))return {reply:"Thanks for stopping by. Feel free to return whenever you'd like to explore Kanan's work.",suggestions:[]};
 if(/^(?:nice+|awesome|excellent|wonderful|amazing|very good|good job)$/.test(casual))return {reply:"Glad that was helpful! You can ask me for more detail on any of Kanan's projects or experience.",suggestions:[]};
 if(/^(?:sorry|so sorry|my apologies)$/.test(casual))return {reply:"No worries. What would you like to explore?",suggestions:[]};
 if(/^(?:no|nope|not helpful|not good|wrong)$/.test(casual))return {reply:"Thanks for letting me know. Tell me what you'd like clarified, and I'll try to give you a more useful answer.",suggestions:[]};
 if(/^(?:who are you|what are you|what is kai|introduce yourself|your name|who is kai)$/.test(s))return {reply:"I'm **KAI**, Kanan Pandit's portfolio assistant. I can help you explore his AI engineering work, projects, education and technical expertise.",suggestions:['Explore AI projects','Professional experience','Technical skills']};
 if(/\b(?:marri(?:ed|age)|marreid|marr(?:i|e)d|wife|husband|girlfriend|boyfriend|relationship status|family life|personal relationship|marital status)\b/.test(s))return {reply:"I don’t have verified public information about Kanan's personal life, so I’d rather not guess. If you’d like to know more, please [contact Kanan directly](/contact.html).",suggestions:['Professional experience','Explore AI projects']};
 const contact=profileAnswer(s,profile);if(contact?.sources?.[0]?.url==='/contact.html'||(/\b(?:resume|résumé|cv|curriculum vitae)\b/.test(s)&&profile?.resume&&contact?.reply.includes(profile.resume)))return contact;
 if(/\b(?:contact|reach|connect|email|e-mail|linkedin|phone|mobile|call|collaborat\w*)\b/.test(s)&&!/\b(?:api|algorithm|code|system|application|integration|technical)\b/.test(s))return contactAnswer(q,profile);
 if(/^(?:thanks|thank you|thankyou|thx|great|okay|ok)$/.test(s))return {reply:"You're welcome! Feel free to ask about Kanan's work anytime.",suggestions:[]};
 return null;
}
function fallback(q,hits,profile){
 const direct=quickAnswer(q,profile)||visitorAnswer(q,profile)||profileAnswer(norm(q),profile);if(direct)return direct.reply;
 if(!hits.length)return "I couldn't verify that from Kanan's public portfolio, and I wouldn't want to give you inaccurate information. Please [contact Kanan directly](/contact.html) for clarification.";
 return "I couldn't generate a reliable answer to that just now. You’re welcome to try again, or [contact Kanan directly](/contact.html) if you need a more specific answer.";
}
function suggestions(q,history=[]){
 const s=q.toLowerCase();let choices;
 if(/\b(?:voice|speech|livekit|pipecat|webrtc|latency)\b/.test(s))choices=["How does Kanan build real-time voice agents?","What are his Voice AI projects?","What are his voice assistant contributions?","What is his agent orchestration stack?"];
 else if(/\b(?:graphrag|rag|retrieval|neo4j|faiss)\b/.test(s))choices=["How does his GraphRAG project work?","What retrieval methods does his GraphRAG project use?","What retrieval methods does Kanan use?","Tell me about his dissertation."];
 else if(/\b(?:education|academic|degree|qualification|dissertation|certification)\b/.test(s))choices=["What was his M.Sc. dissertation about?","What are Kanan's technical certifications?","What degrees has Kanan completed?","Explore professional experience"];
 else if(/\b(?:project|research|wildfire|emnist|cyclegan)\b/.test(s))choices=["Which AI projects has Kanan developed?","Explain his GraphRAG architecture","What machine learning tools does he use?","Explore applied case studies"];
 else if(/\b(?:skills|expertise|technology|technologies|stack)\b/.test(s))choices=["What are his Voice AI projects?","How does Kanan use LangGraph?","Explore his applied AI case studies","What is his academic background?"];
 else if(/\b(?:contact|email|phone|linkedin|collaborat\w*)\b/.test(s))choices=["What is Kanan's professional experience?","Show his AI projects","What are his qualifications?"];
 else if(intent(q)==='recruitment')choices=["What technical skills does Kanan use?","Explore his applied AI projects","How can I contact Kanan?","What is his educational background?"];
 else if(intent(q)==='technical')choices=["Show related portfolio projects","What programming languages does Kanan use?","Explore applied case studies"];
 else choices=["Explore professional experience","Show AI projects","How can I collaborate?","What are Kanan's technical skills?"];
 const norm=v=>String(v).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const seen=new Set([q,...history.filter(h=>h.role==='user').map(h=>h.content)].map(norm));
 return choices.filter(x=>!seen.has(norm(x))).slice(0,3);
}
function queryFor(message,history){return history.length&&/^(?:it|that|those|they|he|his|what about|how about|tell me more|explain more|more detail|and (?:what|how)|continue)\b/i.test(message)?[...history].reverse().find(h=>h.role==='user')?.content?.concat(' ',message)||message:message;}
module.exports={retrieve,validate,restricted,intent,fallback,suggestions,queryFor,personalInput,quickAnswer,profileAnswer,visitorAnswer,norm};
