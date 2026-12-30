import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults,validateGreetings,activeGreetings,presetText } from '../greetings-core.mjs';
const run=(cfg,stamp)=>activeGreetings(cfg, Date.parse(stamp+'+05:30'));
const enabled=()=>({...defaults(),enabled:true});
test('No greetings are published on first load. Eid requires confirmation.',()=>{
 assert.deepEqual(run(defaults(),'2027-01-01T10:00'),[]);
 assert.deepEqual(run(enabled(),'2027-03-10T10:00'),[]);
 assert.ok(presetText('puja','hi').title.includes('दुर्गा'));
});
test('IST boundaries and occurrence identifiers for fixed holidays',()=>{
 const c=enabled();
 assert.deepEqual(run(c,'2026-12-31T23:59'),[]);
 const a=run(c,'2027-01-01T00:00')[0];
 assert.equal(a.id,'fest-new-year-2027');
 assert.equal(a.android,true);
 assert.equal(run(c,'2027-01-01T23:59')[0].id,a.id);
 assert.deepEqual(run(c,'2027-01-02T00:00'),[]);
 assert.notEqual(run(c,'2028-01-01T00:00')[0].id,a.id);
 assert.equal(run(c,'2027-10-07T11:00').length,1);
 assert.deepEqual(run(c,'2028-10-07T11:00'),[]);
});
test('Custom yearly events can cross midnight and New Year with automatic festivals paused',()=>{
 const c=enabled();c.automatic=false;
 c.events.unshift({...c.events[0],id:'custom-1',start:'2026-12-31T20:00',end:'2027-01-01T08:00',channels:['center']});
 assert.deepEqual(run(c,'2025-12-31T23:00'),[]);
 assert.equal(run(c,'2028-01-01T01:00')[0].android,false);
 assert.equal(run(c,'2028-01-01T01:00')[0].id,'fest-custom-1-2027');
 assert.deepEqual(run(c,'2028-01-01T08:00'),[]);
});
test('Invalid dates, ranges, themes, channels and duplicates are rejected',()=>{
 const c=enabled();
 for(const change of [{start:'2027-02-29T12:00'},{end:'2027-01-01T00:00'},{theme:'url'},{title:' '},{channels:[]},{channels:['push']}])
   assert.throws(()=>validateGreetings({...c,events:[{...c.events[0],...change}]}));
 assert.throws(()=>validateGreetings({...c,events:[c.events[0],c.events[0]]}));
});
test('Recurring dates skip invalid leap days and preserve the original duration',()=>{
 const c=enabled();
 c.events=[{...c.events[0],start:'2028-02-29T00:00',end:'2028-03-01T00:00'}];
 assert.deepEqual(run(c,'2029-03-01T00:00'),[]);
 assert.equal(run(c,'2032-02-29T10:00').length,1);
 c.events[0].start='2027-02-28T00:00';
 c.events[0].end='2027-03-01T00:00';
 assert.deepEqual(run(c,'2028-02-29T00:00'),[]);
});
