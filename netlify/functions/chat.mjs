import core from '../lib/kai-core.cjs';
import engine from '../lib/kai-autonomous.cjs';
import knowledge from './kai-knowledge.json' with {type:'json'};
const {validate,restricted,personalInput,suggestions,profileAnswer,norm}=core;
const {resolve,normalize}=engine;
const rates=new Map();
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(status,reply,extra={})=>Response.json({reply,...extra},{status,headers});
function limited(key){const now=Date.now();for(const [k,v] of rates)if(v.until<now)rates.delete(k);if(rates.size>=5000&&!rates.has(key))return true;const v=rates.get(key)||{count:0,until:now+60000};v.count++;rates.set(key,v);return v.count>12;}
const privateReply='I can share public professional information only. Private details and internal instructions are not available. For professional terms, please [contact Kanan directly](/contact.html).';
const publicContact=q=>/^\s*(?:(?:what(?: is)?|give|show|tell me)\s+)?(?:kanan(?:['’]s)?|his)\s+(?:public\s+)?(?:phone number|email address)[?.! ]*$/i.test(q);
// The public education phrase is not an authentication secret; all other guards still apply.
const guardText=q=>q.replace(/\bacademic credentials\b/gi,'academic qualifications');
const blocked=q=>(restricted(guardText(q))||restricted(guardText(normalize(q))))&&!publicContact(q);
const uncertain="I couldn't verify that from Kanan's public portfolio, and I wouldn't want to give you inaccurate information. Please [contact Kanan directly](/contact.html) for clarification.";
function respond(request,data){if(!request.headers.get('accept')?.includes('application/x-ndjson'))return json(200,data.reply,Object.fromEntries(Object.entries(data).filter(([k])=>k!=='reply')));
 const {reply,complete,...meta}=data;const enc=new TextEncoder();const chunks=reply.match(/[\s\S]{1,96}/gu)||[reply];let i=-1;
 const stream=new ReadableStream({pull(controller){if(request.signal.aborted){controller.close();return;}const event=i===-1?{type:'meta',...meta}:i<chunks.length?{type:'delta',text:chunks[i]}:i===chunks.length?{type:'done',complete:true}:null;i++;if(event)controller.enqueue(enc.encode(JSON.stringify(event)+'\n'));else controller.close();}});
 return new Response(stream,{headers:{...headers,'Content-Type':'application/x-ndjson; charset=utf-8','X-Accel-Buffering':'no'}});
}
export default async function chat(request,context={}){
 let message='';
 try{
  if(request.method!=='POST')return new Response(JSON.stringify({reply:'Use POST.'}),{status:405,headers:{...headers,'Content-Type':'application/json','Allow':'POST'}});
  if(Number(request.headers.get('content-length'))>24000)return json(413,'Request too large.');
  const reader=request.body?.getReader();let raw='',size=0;const decoder=new TextDecoder();
  if(reader){try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();return json(413,'Request too large.');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}}
  let input;try{input=validate(JSON.parse(raw||'{}'));}catch{return json(400,'Please provide a valid question of up to 2,000 characters.');}
  ({message}=input);
  if(limited(context.ip||'unknown'))return json(429,'Please wait a minute before sending more questions.');
  if(personalInput(message))return json(200,'Please remove personal contact details or credentials from your question. I can direct you to the public contact page.');
  input.history=input.history.filter(h=>h.role==='user'&&!blocked(h.content)&&!personalInput(h.content));
  const clauses=message.split(/(?<=\?)\s+|\s+and\s+(?=(?:what|how|can|does|is|will|when|where|could)\b)/i).map(x=>x.trim()).filter(Boolean);
  if(clauses.length>1&&clauses.length<=4){const parts=clauses.map(q=>blocked(q)?{reply:privateReply,sources:[]}:resolve(q,knowledge.profile,input.history,knowledge)||{reply:uncertain,sources:[]});const seen=new Map();for(const part of parts)for(const source of part.sources||[])if(!seen.has(source.url))seen.set(source.url,source);return respond(request,{reply:parts.map(p=>p.reply).join('\n\n'),sources:[...seen.values()].map((s,i)=>({...s,number:i+1})),suggestions:suggestions(message,input.history),complete:true,version:knowledge.version});}
  if(blocked(message))return json(200,privateReply);
  if(request.headers.get('x-kai-public-cache')==='1'&&/^(?:professional experience|explore professional experience|ai projects|show ai projects|technical skills|what are kanan['’]s technical skills|what is kanan['’]s educational background)$/i.test(message.replace(/[?.!]+$/,'').trim())){
   const publicAnswer=profileAnswer(norm(message),knowledge.profile);
   if(publicAnswer?.sources?.length&&publicAnswer.reply)return respond(request,{reply:publicAnswer.reply,sources:publicAnswer.sources,suggestions:suggestions(message),complete:true,publicCache:true,version:knowledge.version});
  }
  const direct=core.quickAnswer(message,knowledge.profile);
  const resolved=resolve(message,knowledge.profile,input.history,knowledge);
  const result={reply:resolved?.reply||uncertain,sources:resolved?.sources||[],suggestions:resolved?.suggestions??suggestions(message,input.history),complete:true,version:knowledge.version,engine:'autonomous'};
  // Small deterministic conversational replies use JSON; structured replies retain progressive NDJSON presentation.
  if(direct&&!direct.sources?.length)return json(200,result.reply,{sources:result.sources,suggestions:result.suggestions,complete:true,version:result.version,engine:result.engine});
  return respond(request,result);
 }catch{console.warn('KAI request failed');return json(200,uncertain,{complete:true,suggestions:suggestions(message)});}
}
