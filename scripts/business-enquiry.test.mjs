import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, config } from '../netlify/functions/business-enquiry.mjs';

const url = 'https://preview.example.test/api/business-enquiry';
const env = {BUSINESS_RESEND_API_KEY:'test-secret',BUSINESS_EMAIL_FROM:'Owner <owner@example.test>',BUSINESS_EMAIL_TO:'owner@example.test'};
const good = {clientType:'Startup',services:['Generative AI','Voice AI'],title:'Customer assistant',requirements:'Build a grounded multilingual customer assistant.',budget:'To be discussed',timeline:'Flexible',name:'Test Client',email:'client@example.test',company:'',phone:'',consent:true,website:'',submissionId:'5f232477-4271-4bd9-8786-984871f7141d'};
function req(data=good,headers={},method='POST') {
 return new Request(url,{method,headers:{origin:'https://preview.example.test','content-type':'application/json',...headers},...(method==='POST'?{body:typeof data==='string'?data:JSON.stringify(data)}:{})});
}
const sent = () => Response.json({id:'fake-provider-id'});
function harness(result=sent) {
 const calls=[];
 const handler=createHandler({env,fetchImpl:async (u,options)=>{calls.push({u,options,body:JSON.parse(options.body)});return result();}});
 return {handler,calls};
}

test('rate limit config covers the dedicated endpoint',()=>{
 assert.equal(config.path,'/api/business-enquiry');assert.deepEqual(config.rateLimit,{windowLimit:5,windowSize:60,aggregateBy:['ip','domain']});
});
test('valid enquiry accepts optional blank phone/company, sends fixed recipient and returns reference',async()=>{
 const {handler,calls}=harness();const r=await handler(req());const body=await r.json();
 assert.equal(r.status,200);assert.equal(body.ok,true);assert.match(body.reference,/^KP-[A-F0-9]{24}$/);
 assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(calls.length,1);
 assert.equal(calls[0].u,'https://api.resend.com/emails');assert.deepEqual(calls[0].body.to,['owner@example.test']);
 assert.equal(calls[0].body.reply_to,good.email);assert.match(calls[0].body.text,/Phone: Not provided/);
 assert.match(calls[0].body.text,new RegExp(body.reference));assert.equal(calls[0].body.html,undefined);
 assert.equal(JSON.stringify(body).includes(good.email),false);
});
test('valid international phone and Unicode input',async()=>{
 const {handler,calls}=harness();assert.equal((await handler(req({...good,name:'কানন',phone:'+44 20 7946 0958',budget:'₹25,000–50,000'}))).status,200);
 assert.match(calls[0].body.text,/\+44 20 7946 0958/);
});
test('unchanged retries use same key and reference; changed content gets a new key',async()=>{
 const {handler,calls}=harness();const a=await(await handler(req())).json();const b=await(await handler(req())).json();
 assert.equal(a.reference,b.reference);assert.equal(calls[0].options.headers['Idempotency-Key'],calls[1].options.headers['Idempotency-Key']);
 await handler(req({...good,title:'Changed project'}));assert.notEqual(calls[0].options.headers['Idempotency-Key'],calls[2].options.headers['Idempotency-Key']);
});
for(const [label,patch] of [
 ['no consent',{consent:false}],['honeypot',{website:'spam'}],['invalid service',{services:['Unknown']}],
 ['missing services',{services:[]}],['duplicate services',{services:['Voice AI','Voice AI']}],
 ['invalid type',{clientType:'Unknown'}],['invalid budget',{budget:'unknown'}],['invalid timeline',{timeline:'unknown'}],
 ['invalid email',{email:'no-at'}],['header injection',{email:'client@example.test\r\nBcc: x@y.test'}],
 ['invalid phone',{phone:'call me'}],['too short phone',{phone:'123'}],['too long phone',{phone:'1234567890123456'}],
 ['short requirements',{requirements:'short'}],['long requirements',{requirements:'x'.repeat(3001)}],
 ['blank title',{title:'  '}],['blank name',{name:' '}],['invalid submission ID',{submissionId:'fake'}],
 ['recipient injection',{to:'attacker@example.test'}],['wrong JSON field type',{name:123}]
]) test('rejects '+label+' without sending email',async()=>{
 const {handler,calls}=harness();const r=await handler(req({...good,...patch}));assert.equal(r.status,400);assert.equal(calls.length,0);
});
test('rejects non-POST, incorrect and missing origins, and non-JSON',async()=>{
 const {handler,calls}=harness();
 assert.equal((await handler(req(good,{},'GET'))).status,405);
 assert.equal((await handler(req(good,{origin:'https://other.example.test'}))).status,403);
 assert.equal((await handler(new Request(url,{method:'POST',body:JSON.stringify(good),headers:{'content-type':'application/json'}}))).status,403);
 assert.equal((await handler(req(good,{'content-type':'text/plain'}))).status,415);assert.equal(calls.length,0);
});
test('rejects malformed and oversized JSON',async()=>{
 const {handler,calls}=harness();
 assert.equal((await handler(req('{bad json'))).status,400);
 assert.equal((await handler(req('x'.repeat(17000)))).status,413);
 assert.equal((await handler(req(good,{'content-length':'17000'}))).status,413);
 assert.equal(calls.length,0);
});
test('missing environment never claims success or calls provider',async()=>{
 const handler=createHandler({env:{},fetchImpl:()=>assert.fail('Must not call provider')});const r=await handler(req());assert.equal(r.status,503);assert.equal((await r.json()).reference,undefined);
});
for(const [label,result] of [
 ['provider rejection',()=>Response.json({error:'secret'}, {status:401})],
 ['provider malformed success',()=>Response.json({})],['provider invalid JSON',()=>new Response('not-json')],
 ['provider network failure',()=>{throw new Error('private-data');}]
]) test(label+' returns generic error without a reference',async()=>{
 const {handler}=harness(result);const r=await handler(req());const body=await r.json();assert.equal(r.status,502);assert.equal(body.reference,undefined);assert.equal(JSON.stringify(body).includes('private-data'),false);assert.equal(JSON.stringify(body).includes('secret'),false);
});
