import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeConfig,activeItems,channelItems,selectPopup,selectBanner,unreadCount,normalizePrefs,updatePrefs,canAutoOpen,safeHref,PAGES,tickerLayout} from '../announcements-core.mjs';
const raw=JSON.parse(fs.readFileSync(new URL('../announcements.json',import.meta.url),'utf8'));
const config=normalizeConfig(raw);
const empty=normalizePrefs(null);
const base=raw.announcements[0];
const now=Date.parse('2026-12-23T15:00:00Z');
const single=(patch={})=>normalizeConfig({...raw,announcements:[{...base,...patch}]});
test('production config validates; channels and CTA links are real',()=>{
 assert.equal(config.items.length,3);assert.equal(config.enabled,true);
 for(const x of config.items){const [path,fragment]=x.href.split('#');const html=fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');if(fragment)assert.ok(html.includes('id="'+fragment+'"'));}
});
test('disabled or malformed config fails closed',()=>{for(const x of [null,{}, {enabled:false,announcements:raw.announcements},{enabled:true,announcements:null}])assert.equal(normalizeConfig(x).enabled,false);});
test('speed and delay are bounded',()=>{let c=normalizeConfig({...raw,tickerSpeed:10000,popupDelayMs:0});assert.equal(c.tickerSpeed,100);assert.equal(c.popupDelayMs,3500);});
test('tool announcements reach the bell without enabling private pages',()=>{
 assert.ok(PAGES.includes('daily-tools'));
 for(const href of ['tools/bengali-calendar.html','daily-tools.html#app-update']){
  const c=single({href,pages:['*'],channels:['center']});
  assert.equal(channelItems(activeItems(c,'daily-tools',now),'center')[0].href,href);
  assert.deepEqual(activeItems(c,'analytics',now),[]);
 }
 for(const href of ['tools/other.html','tools/../analytics.html','daily-tools.html#unknown','tools/bengali-calendar.html?next=evil'])assert.equal(safeHref(href),false);
});
test('page targeting and priority order',()=>{assert.deepEqual(activeItems(config,'index',now).map(x=>x.priority),['important','success','info']);assert.equal(activeItems(config,'about',now).length,2);});
test('scheduling includes start instant and excludes expiry instant',()=>{
 const c=single({start:'2026-12-23T20:30:00+05:30',end:'2026-12-23T15:01:00Z'});
 assert.equal(activeItems(c,'index',now-1).length,0);assert.equal(activeItems(c,'index',now).length,1);assert.equal(activeItems(c,'index',now+60000).length,0);
});
for(const [name,patch] of [
 ['bad ID',{id:'<bad>'}],['bad version',{version:0}],['bad category',{category:'bogus'}],['bad priority',{priority:'bogus'}],['empty title',{title:''}],['overlong message',{message:'x'.repeat(451)}],
 ['unsafe link',{href:'javascript:alert(1)'}],['external link',{href:'https://example.com'}],['malformed target',{pages:['analytics']}],['invalid channel',{channels:['center','no']}],
 ['naive date',{start:'2026-12-23T20:00:00'}],['invalid date',{end:'not a date'}],['reversed dates',{start:'2026-12-24T00:00:00Z',end:'2026-12-23T00:00:00Z'}]
])test('reject '+name,()=>assert.equal(single(patch).items.length,0));
test('only allowed relative URLs',()=>{for(const href of ['business.html#enquiry','index.html','case-studies.html'])assert.equal(safeHref(href),true);for(const href of ['//evil.test','https://evil.test','analytics.html','../index.html','index.html?x=1','index.html#<script>'])assert.equal(safeHref(href),false);});
test('duplicate IDs rejected',()=>assert.equal(normalizeConfig({...raw,announcements:[base,base]}).items.length,1));
test('popup only on configured page and once per session',()=>{assert.equal(selectPopup(activeItems(config,'index',now),'index',empty,false).id,base.id);assert.equal(selectPopup(activeItems(config,'business',now),'business',empty,false),null);assert.equal(selectPopup(activeItems(config,'index',now),'index',empty,true),null);});
test('unread decreases when read, dismiss is permanent for version and stays in center',()=>{
 const items=activeItems(config,'index',now),item=items[0];assert.equal(unreadCount(items,empty),3);
 const read=updatePrefs(empty,item.key,'read');assert.equal(unreadCount(items,read),2);assert.ok(selectPopup(items,'index',read,false));
 const dismissed=updatePrefs(read,item.key,'dismiss');assert.equal(selectPopup(items,'index',dismissed,false),null);assert.equal(channelItems(items,'center').length,3);
 const v2=activeItems(single({version:base.version+1}),'index',now);assert.ok(selectPopup(v2,'index',dismissed,false));
});
test('banner dismissal hides banner, not center',()=>{const items=activeItems(config,'index',now),b=selectBanner(items,empty);assert.equal(b.id,'project-enquiries');assert.equal(selectBanner(items,updatePrefs(empty,b.key,'dismiss')),null);assert.equal(channelItems(items,'center').length,3);});
test('corrupt preferences are sanitized',()=>{const p=normalizePrefs({read:['bad','x@1','x@1',null],dismissed:'oops'});assert.deepEqual(p,{read:['x@1'],dismissed:[]});});
for(const [name,patch] of [['hidden',{hidden:true}],['interaction',{interacted:true}],['scroll',{scrollY:41}],['busy',{blocked:true}],['storage unavailable',{sessionAvailable:false}]])test('automatic popup suppressed on '+name,()=>assert.equal(canAutoOpen(patch),false));
test('eligible idle visit opens',()=>assert.equal(canAutoOpen({scrollY:0}),true));
test('all public pages include one shared module and stylesheet; analytics excluded',()=>{for(const page of PAGES){const s=fs.readFileSync(new URL('../'+page+'.html',import.meta.url),'utf8');assert.equal((s.match(/src="announcements\.js"/g)||[]).length,1);assert.equal((s.match(/href="announcements\.css"/g)||[]).length,1);}assert.ok(!fs.readFileSync(new URL('../analytics.html',import.meta.url),'utf8').includes('announcements.js'));});

test('ticker loops across mobile, desktop and ultrawide without gaps',()=>{
 for(const width of [280,720,1440,3840]){
  const layout=tickerLayout(600,width,42);
  assert.equal(layout.distance,600);
  assert.ok(layout.copies>=1);
  assert.ok(layout.copies*layout.distance>=width);
  assert.ok(layout.duration>=10);
 }
 assert.equal(tickerLayout(0,800,42),null);
});
