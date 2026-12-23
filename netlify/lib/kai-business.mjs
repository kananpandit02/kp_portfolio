// Public collaboration catalogue mirrors business.html; no personal data or commitments.
export const modes = ['auto','personal','recruitment','business','research'];
export const normalizeMode = mode => modes.includes(mode) ? mode : 'auto';
export const services = [
 ['Generative AI', /\b(?:generative ai|gen ai|rag|graphrag|llm|knowledge (?:base|assistant)|document (?:search|assistant|qa)|chatbot)\b/i, 'Grounded LLM applications, RAG, GraphRAG and knowledge assistants.'],
 ['Agentic AI', /\b(?:agents?|agentic|automation|automate|workflow|multi.agent)\b/i, 'Tool-using agents, workflow integration and human-in-the-loop controls.'],
 ['Voice AI', /\b(?:voice|vocal|speech|telephone|phone bot|call center|call centre|ivr|tts|stt|voicebot)\b/i, 'Real-time voice assistants, speech integration and conversation reliability.'],
 ['Data & ML', /\b(?:machine learning|data science|data analytics|forecast(?:ing|s)?|predict(?:ion|ive)|ml|model training|classification)\b/i, 'Data analysis, predictive modelling and applied machine learning.'],
 ['Web & API development', /\b(?:website|web app|web development|api|mvp|software|dashboard)\b/i, 'Web applications, APIs, prototypes and system integration.'],
 ['Research & consulting', /\b(?:research|consulting|consultation|feasibility|architecture|experiment|prototype)\b/i, 'AI feasibility assessments, architecture choices and research prototypes.']
];
const clean = q => String(q || '').toLowerCase().replace(/\b(?:busines|buisness|bussiness)\b/g,'business').replace(/\b(?:servces|serivces|sevrices)\b/g,'services').replace(/\b(?:enqury|inqury|enquary)\b/g,'enquiry').replace(/\b(?:voce|vocie)\b/g,'voice').replace(/\b(?:chat bot|chatboot)\b/g,'chatbot').replace(/\b(?:autmation|automtion)\b/g,'automation').replace(/\b(?:prcing|prise)\b/g,'pricing');
const businessSignal = /\b(?:business|clients?|customers?|services?|enquir(?:y|ies)|inquir(?:y|ies)|freelance|collaborat\w*|project quote|startup|company|enterprise|agency|pricing|budget|quote|cost|charge|timeline|delivery|build (?:me|us|a|an)|develop (?:me|us|a|an)|we (?:need|want|are looking)|i need|can (?:you|kanan|he) (?:build|help|develop|create|automate|integrate))\b/;
const recruitmentSignal = /\b(?:recruit\w*|hire|hiring|candidate|resume|cv|interview|job|notice period|ctc|salary|joining|professional experience)\b/;
const researchSignal = /\b(?:research|dissertation|thesis|paper|publication|academic|experiment|explain|architecture)\b/;
const clientType = /^(?:i(?: am|'m)|we(?: are|'re)|as)?\s*(?:an?\s+)?(individual|startup|enterprise|team|researcher|agency|small business)[.!]?$/;
const followup = /^(?:and\b|what about\b|how about\b|tell me more\b|more details?\b|how much\b|how long\b|what (?:is|are) the (?:cost|pricing|timeline|process|next steps)\b|yes\b|that\b|it\b)/;
const matchServices = q => services.filter(([,pattern]) => pattern.test(q));
export function resolveMode(message, mode, page, history=[]){
 const q=clean(message), selected=normalizeMode(mode);
 if(selected!=='auto')return selected;
 if(recruitmentSignal.test(q))return 'recruitment';
 if(businessSignal.test(q))return 'business';
 if(followup.test(q)||clientType.test(q)){
  const prior=[...history].reverse().find(h=>h.role==='user'&&!followup.test(clean(h.content)));
  if(prior) return resolveMode(prior.content,'auto',page,[]);
 }
 if(researchSignal.test(q))return 'research';
 if(page==='/business.html' && (matchServices(q).length||followup.test(q)||/\b(?:help|start|contact|process)\b/.test(q)))return 'business';
 if(page==='/education.html' && /\b(?:degree|study|course|qualification)\b/.test(q))return 'research';
 return 'personal';
}
export function businessAnswer(message,mode,page,history=[]){
 const q=clean(message);
 if(resolveMode(q,mode,page,history)!=='business')return null;
 // Explicit profile questions still belong to the existing public profile answer engine.
 if(/\b(?:client names|confidential|private|who are (?:his|the) clients)\b/.test(q)||recruitmentSignal.test(q)||/\b(?:his|kanan.s) (?:experience|skills|education|projects?|background)\b/.test(q))return null;
 const prior=[...history].reverse().find(h=>h.role==='user'&&matchServices(clean(h.content)).length&&resolveMode(h.content,mode,page,[])==='business');
 let matches=matchServices(q);
 if(!matches.length && prior && (followup.test(q)||clientType.test(q)))matches=matchServices(clean(prior.content));
 // Prefer concrete voice intent over generic chatbot or API keywords.
 if(matches.some(([name])=>name==='Voice AI')&&/\b(?:voice|speech|telephone|call center|call centre|ivr)\b/.test(q))matches=matches.filter(([name])=>name!=='Generative AI'||/\b(?:rag|llm|generative ai|graphrag)\b/.test(q));
 const sources=[{number:1,title:'Business & collaboration',url:'/business.html#services'},{number:2,title:'Contact Kanan',url:'/contact.html'}];
 const terms=/\b(?:pricing|quote|budget|cost|charge|timeline|deadline|delivery|availability|guarantee|sla|rate|how much|how long|free|price)\b/.test(q);
 const action=matches.length===1?matches[0][0]:undefined;
 const next=action?['What is the typical collaboration process?','How much would it cost?']:['Can Kanan help with Voice AI?','Can Kanan build an AI knowledge assistant?','How do I submit an enquiry?'];
 const result=(reply)=>({reply,sources,suggestions:next,mode:'business',...(action?{service:action}:{}),complete:true});
 if(terms)return result('Pricing, delivery timelines and availability are not published commitments. They depend on the scope, integrations and requirements. '+(action?'For **'+action+'**, ':'')+'Please share your requirements through the [business enquiry form](/business.html#enquiry), or [contact Kanan directly](/contact.html) to confirm the details.');
 if(/\b(?:submit|enquiry|inquiry|contact|next steps|process|how (?:do|can) i (?:start|work|collaborate))\b/.test(q))return result('Start with the [business enquiry form](/business.html#enquiry). Select your client type and relevant services, describe the project, and optionally include your budget and timeline. You can review everything before you submit. Kanan can then discuss feasibility and next steps.');
 if(clientType.test(q)&&matches.length)return result('For your '+q.match(clientType)[1]+' collaboration, **'+matches.map(([name])=>name).join(' and ')+'** may be a useful starting point. The next step is to describe the business goal, existing systems and desired outcome in the [business enquiry form](/business.html#enquiry). You can select your client type and review the requirements before submitting.');
 if(matches.length)return result('Based on your question, '+(matches.length===1?'**'+matches[0][0]+'** is a relevant collaboration area.\n\n'+matches[0][2]:'these collaboration areas may fit:\n\n'+matches.map(([name,,description])=>'- **'+name+'** — '+description).join('\n'))+'\n\nWhat outcome are you aiming for, and are you an individual, startup, enterprise/team or researcher? Please avoid sharing confidential details here.');
 if(/\b(?:services?|business|collaborat\w*|startup|enterprise|clients?|help|offer|freelance)\b/.test(q))return result('Kanan’s public collaboration areas include:\n\n'+services.map(([name,,description])=>'- **'+name+'** — '+description).join('\n')+'\n\nTell me what you want to build, or explore the [business page](/business.html).');
 return null;
}
