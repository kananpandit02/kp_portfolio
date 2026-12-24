export const HOME='https://kananpanditportfolio.netlify.app/';
export const PAGES=Object.freeze({
 index:'Home',about:'About',education:'Education',skills:'Skills',projects:'Projects',experience:'Experience','case-studies':'Applied Work',business:'Innovation Hub','hub-products':'Hub · Products','hub-clients':'Hub · Clients','hub-students':'Hub · Students','hub-research':'Hub · Research','hub-startups':'Hub · Startups',contact:'Contact',privacy:'Privacy'
});
export const SEARCH=[
 ['Home','Explore KP Verse and AI/ML engineering expertise','index.html#home','portfolio career recruiter'],
 ['About Kanan Pandit','Professional journey, background and interests','about.html#about','biography mathematics'],
 ['Academic milestones','Degrees, education and academic qualifications','education.html#degrees','MSc BSc BEd RKMVERI mathematics'],
 ['Coursework','Academic learning and technical foundations','education.html#coursework','statistics machine learning big data'],
 ['Research & dissertation','GraphRAG research and academic projects','education.html#research-spotlight','thesis question answering retrieval knowledge graph'],
 ['Skills & technical expertise','AI, data science, software engineering and systems','skills.html#skills','Python FastAPI LangGraph LangChain RAG LLM agentic AI deep learning computer vision Voice AI'],
 ['Connected expertise','Machine learning, big data, mathematics and statistics','skills.html#skill-universe','distributed computing neural networks NLP tools'],
 ['Projects & research gallery','Explore research and engineering projects','projects.html#project-archive','GraphRAG wildfire prediction H2O Spark EMNIST computer vision regression'],
 ['Professional experience','AI/ML engineering and industry experience','experience.html#industry','Rezolve AI voice concierge retail restaurant automation'],
 ['Earlier experience','Education and earlier professional foundations','experience.html#earlier-experience','teaching coaching technical assistant'],
 ['Applied Work','Engineering examples, applied AI and production-oriented systems','case-studies.html#ai-gallery','voice AI QSR multi agent retail conversations'],
 ['Business services','Generative AI, automation, voice AI and software development','business.html#services','consulting RAG agentic AI LLM'],
 ['Client categories','Business, research and individual collaborations','business.html#clients','startup enterprise institution'],
 ['Project enquiry','Discuss project requirements, budget and timeline','business.html#enquiry','client contact collaboration quote'],
 ['Business FAQs','Collaboration process, scope and expectations','business.html#faq','pricing timeline remote work confidentiality'],
 ['Hub · Products & AI Tools','Live AI tools, open-source releases and upcoming product slots','hub-products.html#product-grid','products tools apps KAI GraphRAG wildfire EMNIST individual'],
 ['Hub · For Clients & Businesses','AI engineering, automation, Voice AI, Data & ML and APIs','hub-clients.html','clients business services consulting RAG agentic'],
 ['Hub · For Students & Learners','Mathematics, Python, AI/ML foundations and project guidance','hub-students.html','students mentorship learning mathematics Python'],
 ['Hub · For Researchers & Academics','GraphRAG, applied ML benchmarking and research collaboration','hub-research.html','research academic lab experiments paper'],
 ['Hub · For Startups & Founders','Idea to working AI prototype with 4-step build process','hub-startups.html','startups MVP prototype founder sprint'],
 ['Contact Kanan','Email, LinkedIn and professional enquiries','contact.html#contact','message networking'],
 ['Digital identity card','Share portfolio, QR, contact card and resume','contact.html#professional-identity','vcard QR resume share download'],
 ['Privacy and analytics preferences','Learn how the website handles optional analytics and enquiries','privacy.html','privacy consent opt out']
].map(([title,description,href,keywords])=>({title,description,href,keywords}));
export const VISITOR_PATHS=[
 {title:"I'm a Recruiter",description:'Experience, technical expertise and resume',href:'experience.html#industry'},
 {title:"I'm a Business or Client",description:'AI solutions and project enquiries',href:'business.html#services'},
 {title:"I'm a Researcher",description:'Research and academic collaboration',href:'education.html#research-spotlight'},
 {title:"I'm a Visitor",description:'Explore my professional journey',href:'about.html#about'}
];
export const AVAILABILITY={enabled:true,label:'Open to discussing relevant opportunities',description:'Professional collaboration and availability can be discussed directly.'};
export function search(query,limit=12){
 const normalized=String(query??'').toLowerCase().trim().slice(0,160);
 const tokens=normalized.split(/\s+/).filter(Boolean).slice(0,12);
 if(!tokens.length)return SEARCH.slice(0,Math.max(0,limit));
 return SEARCH.map(item=>{
  const title=item.title.toLowerCase(),desc=item.description.toLowerCase(),keywords=item.keywords.toLowerCase();
  let score=0;for(const token of tokens){if(title.includes(token))score+=4;else if(desc.includes(token))score+=2;else if(keywords.includes(token))score+=1;else return null;}
  return {item,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.item);
}
export function isShortcut({key,ctrlKey,metaKey,altKey,shiftKey}){
 return typeof key==='string'&&key.toLowerCase()==='k'&&Boolean(ctrlKey||metaKey)&&!altKey&&!shiftKey;
}
export function safePublicHref(href){return typeof href==='string'&&/^(?:index|about|education|skills|projects|experience|case-studies|business|hub-products|hub-clients|hub-students|hub-research|hub-startups|contact|privacy)\.html(?:#[A-Za-z][\w-]*)?$/.test(href);}
export function shareUrl(path){const name=String(path).split('/').filter(Boolean).pop()||'index';const key=name.replace(/\.html$/i,'');return Object.hasOwn(PAGES,key)?HOME+(key==='index'?'':key+'.html'):HOME;}
