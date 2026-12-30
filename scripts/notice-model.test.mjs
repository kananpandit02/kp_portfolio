import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tools,targetURL,targetOK,publicNotices,extras,localize} from '../notice-model.mjs';
import {activeItems,normalizeConfig} from '../announcements-core.mjs';
const base=JSON.parse(fs.readFileSync(new URL('../announcements.json',import.meta.url),'utf8')).announcements[0];
const now=Date.parse('2027-01-01T10:00:00+05:30');
const feed=(patch,t=now)=>publicNotices({enabled:true,announcements:[{...base,...patch}]},t).announcements;
test('inactive, private and expired notices are absent from public data',()=>{
 for(const state of ['draft','paused','archived','invalid'])assert.deepEqual(feed({state}),[]);
 assert.deepEqual(feed({start:new Date(now+1).toISOString()}),[]);
 assert.deepEqual(feed({end:new Date(now).toISOString()}),[]);
 assert.deepEqual(publicNotices({enabled:false,announcements:[base]}).announcements,[]);
 assert.equal(feed({start:new Date(now).toISOString()}).length,1);
});
test('weekly and daily windows repeat without dead time leaking to Android',()=>{
 for(const repeat of ['weekly','daily']){
  const period=(repeat==='daily'?1:7)*86400000;
  const patch={repeat,start:new Date(now).toISOString(),end:new Date(now+3600000).toISOString(),until:new Date(now+period*2).toISOString()};
  const first=feed(patch)[0],second=feed(patch,now+period)[0];
  assert.notEqual(first.id,second.id);
  assert.equal(first.metricId,base.id);
  assert.equal(second.metricId,base.id);
  assert.equal(feed(patch,now+3600000).length,0);
  assert.equal(feed(patch,now+2*period).length,0);
  assert.equal(normalizeConfig({enabled:true,announcements:[second]}).items.length,1);
 }
 assert.throws(()=>extras({repeat:'weekly'}));
});
test('all tools resolve, no link has no destination and HTTPS targets are checked',()=>{
 for(const href of tools){
   assert.ok(fs.existsSync(new URL('../'+href,import.meta.url)));
   assert.ok(targetOK({href}));assert.equal(targetURL({href}),'/'+href);
 }
 assert.equal(targetURL({href:'none'}),'');
 assert.ok(targetOK({href:'daily-tools.html'}));
 assert.ok(targetOK({href:'youtube',url:'https://youtu.be/video'}));
 assert.ok(targetOK({href:'whatsapp',url:'https://wa.me/123'}));
 assert.ok(targetOK({href:'document',url:'https://example.org/test.pdf'}));
 assert.ok(!targetOK({href:'youtube',url:'https://youtube.com.example.org'}));
 for(const url of ['javascript:alert(0)','//example.org','http://example.org','https://name@example.org']){
  assert.equal(targetOK({href:'external',url}),false);
  assert.throws(()=>extras({image:url}));
 }
});
test('pinning wins over priority and translated text falls back to the main copy',()=>{
 const x={...base,id:'other',pinned:true,href:'none',cta:'',priority:'info',translations:{bn:{title:'খবর',message:'নতুন'}}};
 const [item]=activeItems(normalizeConfig({enabled:true,announcements:[base,x]}),'index',now);
 assert.equal(item.id,'other');assert.equal(localize(item,'bn').title,'খবর');assert.equal(localize(item,'hi').title,base.title);
 assert.throws(()=>extras({translations:{bn:{title:'খবর'}}}));
});
