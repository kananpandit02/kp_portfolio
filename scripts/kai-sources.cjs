const fs=require('node:fs'),path=require('node:path');
const allowedRepo=/^kananpandit02\/[A-Za-z0-9_.-]+$/;
const allowedPdf=/^[A-Za-z0-9_-]+\.pdf$/i;
function redact(text){
 return String(text).split(/\r?\n/).filter(line=>!/\b(?:date of birth|dob|marital status|father'?s name|mother'?s name|nationality|passport|aadhaar|pan card|home address|residential address|roll number|student id|team members|members\s*:|password|secret key|api key|access token|credentials)\b/i.test(line)).map(line=>line.replace(/\b[A-Z]\d{7,}\b/g,'[redacted]').replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'[contact page]').replace(/(?:\+91[\s.-]?)?(?:[6-9]\d{4}[\s.-]?\d{5})\b/g,'[contact page]').replace(/https?:\/\/[^\s)>]+/gi,'[link]').trim()).filter(Boolean).join('\n');
}
function cleanReadme(markdown){
 return redact(String(markdown).replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,' ').replace(/^\s*(```|~~~)[^\n]*\n[\s\S]*?^\s*(?:```|~~~)[^\n]*$/gm,'').replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^[#>*\s]+/gm,'').replace(/^\s*[-|:]{3,}\s*$/gm,''));
}
async function boundedJson(url,fetcher=fetch){
 const response=await fetcher(url,{headers:{Accept:'application/vnd.github+json','User-Agent':'KAI-public-portfolio-index'},signal:AbortSignal.timeout(6500),redirect:'error'});
 if(!response.ok){const e=new Error('GitHub HTTP '+response.status);e.status=response.status;throw e;}
 if(Number(response.headers.get('content-length'))>500000)throw Error('GitHub response too large');
 const reader=response.body.getReader();let bytes=0,parts=[];try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>500000){await reader.cancel();throw Error('GitHub response too large');}parts.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
async function githubSource(repo,fetcher=fetch){
 if(!allowedRepo.test(repo))throw Error('Repository is not approved');
 const base='https://api.github.com/repos/'+repo;
 let metadata;try{metadata=await boundedJson(base,fetcher);}catch(e){if(e.status===404||e.status===410)return null;throw e;}
 if(metadata.private!==false||metadata.visibility!=='public'||metadata.full_name?.toLowerCase()!==repo.toLowerCase())return null;
 let readme;try{readme=await boundedJson(base+'/readme',fetcher);}catch(e){if(e.status!==404)throw e;}
 const raw=readme?.encoding==='base64'&&typeof readme.content==='string'?Buffer.from(readme.content,'base64').toString('utf8'):'';
 const heading=repo.split('/')[1];const content=redact([metadata.description,metadata.language&&'Language: '+metadata.language,cleanReadme(raw)].filter(Boolean).join('\n')).slice(0,18000);
 return content.length>50?{title:'Public GitHub project: '+heading,heading,url:'https://github.com/'+repo,content,kind:'github'}:null;
}
async function cvSource(root,name,extract=pdfText){
 if(!allowedPdf.test(name))throw Error('CV path is not approved');
 const p=path.join(root,name);
 if(!fs.existsSync(p))return null;
 const stat=fs.lstatSync(p);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>5000000)throw Error('Invalid CV file');
 const text=await extract(fs.readFileSync(p));
 // Only professional sections are retained; skip the personal/contact header.
 const lines=String(text).split(/\n/);let active=false;const selected=[];
 for(const line of lines){const s=line.trim();if(/^(?:personal (?:details|information)|contact (?:details|information)|references|declaration|interests|hobbies)\s*:?\s*$/i.test(s)){active=false;continue;}
 if(/^(?:(?:professional |career )?(?:summary|profile|objective)|(?:professional |work |industry |employment )?experience|education(?:al qualifications)?|(?:technical |core )?skills|projects|academic projects|certifications|achievements|publications|training|internships)\s*:?\s*$/i.test(s))active=true;
 if(active)selected.push(s);}
 const content=redact(selected.join('\n')).slice(0,24000);
 if(content.length<50)throw Error('No approved professional CV sections extracted');
 return {title:'Public professional CV',heading:'Kanan Pandit – public CV',url:'/'+name,content,kind:'cv'};
}
async function pdfText(bytes){
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const doc=await getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false,disableFontFace:true}).promise;
 try{if(doc.numPages>20)throw Error('CV page limit');const pages=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const content=await p.getTextContent();let text='',lastY=null;for(const item of content.items){if(typeof item.str!=='string')continue;const y=item.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>2)text+='\n';text+=item.str+(item.hasEOL?'\n':' ');lastY=y;}pages.push(text);}return pages.join('\n');}finally{await doc.destroy();}
}
module.exports={redact,cleanReadme,githubSource,cvSource};
