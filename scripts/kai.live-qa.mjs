// Opt-in real provider QA. Never print credentials. Uses only free model routing.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
if(!process.env.OPENROUTER_API_KEY){console.log('LIVE QA NOT RUN: OPENROUTER_API_KEY is not configured in GitHub Actions.');if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,'### Live OpenRouter QA\nNot run: repository secret OPENROUTER_API_KEY is not configured.\n');process.exit(0);}
process.env.OPENROUTER_MODEL='openrouter/free';process.env.OPENROUTER_FALLBACK_MODELS='openrouter/free';
const {default:handler}=await import('../netlify/functions/chat.mjs');
const cases=[
 {q:'Who is Kanan Pandit and what does he do professionally?',required:[/AI|machine learning/i,/Rezolve/i]},
 {q:'What is Kanan’s educational background?',required:[/Big Data Analytics/i,/Mathematics/i]},
 {q:'Explain Kanan’s GraphRAG project in simple terms.',required:[/GraphRAG/i,/retrieval|FAISS|Neo4j|BM25/i]},
 {q:'What experience does Kanan have in real-time voice AI?',required:[/voice/i,/LiveKit|Pipecat|WebRTC|speech/i]},
 {q:'Has Kanan built a food ordering assistant, and what were his contributions?',required:[/food|ordering/i,/cart|menu|loyalty|checkout/i]},
 {q:'Compare his GraphRAG project and wildfire prediction project.',required:[/GraphRAG/i,/wildfire|H2O/i]}
];
const report=[];let failures=0;
for(const [i,c] of cases.entries()){
 const started=performance.now();let reply='',meta={},done=null,error=null;
 try{const r=await handler(new Request('https://portfolio.example/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify({message:c.q})}),{ip:'live-qa-'+i});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/x-ndjson/);for(const line of (await r.text()).split('\n').filter(Boolean)){const event=JSON.parse(line);if(event.type==='meta')meta=event;if(event.type==='delta')reply+=event.text;if(event.type==='done')done=event;}
 assert(done?.complete===true,'Incomplete live answer');assert(!done.offline,'Provider unavailable; local fallback is not a live pass');assert(reply.trim().length>35,'Answer too short');for(const expected of c.required)assert(expected.test(reply),'Missing expected topic: '+expected);assert(!/From the public portfolio:|🙏 Acknowledgements|\[redacted\]|<script>/i.test(reply),'Raw source or unsafe markup');assert(!/\b(?:guarantee|100% accurate)\b/i.test(reply),'Potentially unsupported guarantee');
 }catch(e){failures++;error=e.message;}
 report.push({question:c.q,passed:!error,elapsed_ms:Math.round(performance.now()-started),answer:reply,sources:meta.sources||[],error});console.log('Live QA',i+1,error?'FAIL: '+error:'PASS');
}
await fs.mkdir('test-results',{recursive:true});await fs.writeFile('test-results/kai-live-qa.json',JSON.stringify(report,null,2));
if(process.env.GITHUB_STEP_SUMMARY)await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,'### Live OpenRouter QA\n'+(cases.length-failures)+'/'+cases.length+' automated checks passed. Review the attached public-question transcript for nuance, naturalness and factual accuracy; keyword checks alone do not establish answer quality.\n');
if(failures)process.exitCode=1;
