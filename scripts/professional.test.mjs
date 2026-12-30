import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {PAGES,SEARCH,VISITOR_PATHS,HOME,search,isShortcut,shareUrl,safePublicHref} from '../professional-core.mjs';
import security from '../contact-security.cjs';
const {allowedOrigin,ownerAllowed,validateContact,createStore}=security;
const read=f=>fs.readFile(new URL('../'+f,import.meta.url),'utf8');

test('search indexes every public page and its links exist',async()=>{
 const pages=new Set();
 for(const item of SEARCH){assert.ok(safePublicHref(item.href));const [filename,fragment]=item.href.split('#');pages.add(filename.replace('.html',''));const html=await read(filename);if(fragment)assert.ok(html.includes('id="'+fragment+'"'),item.href);}
 assert.deepEqual([...pages].sort(),Object.keys(PAGES).sort());
 for(const item of VISITOR_PATHS){const [file,fragment]=item.href.split('#');assert.ok((await read(file)).includes('id="'+fragment+'"'));}
});
test('search matches case-insensitive multi-term expertise and prioritizes titles',()=>{
 assert.ok(search('GRAPHRAG').some(x=>x.href.includes('projects')));
 assert.ok(search('voice ai').some(x=>x.href.includes('skills')));
 assert.equal(search('project enquiry')[0].href,'business.html#enquiry');
 assert.deepEqual(search('not-a-real-portfolio-term'),[]);
 assert.ok(search('').length<=12);
});
test('rejects non-portfolio link targets',()=>{for(const href of ['javascript:alert(1)','//evil.test','analytics.html','../about.html','https://evil.test'])assert.equal(safePublicHref(href),false);});
test('keyboard shortcut works without hijacking other keys',()=>{assert.equal(isShortcut({key:'K',ctrlKey:true}),true);assert.equal(isShortcut({key:'k',metaKey:true}),true);assert.equal(isShortcut({key:'k',ctrlKey:true,altKey:true}),false);assert.equal(isShortcut({key:'k'}),false);});
test('share URL is canonical and ignores private or invalid paths',()=>{assert.equal(shareUrl('/'),HOME);assert.equal(shareUrl('/business'),HOME+'business.html');assert.equal(shareUrl('/analytics.html'),HOME);assert.equal(shareUrl('/arbitrary'),HOME);});
test('canonical URLs, social image and shared utility scripts',async()=>{
 for(const name of Object.keys(PAGES)){
  const html=await read(name+'.html'),canonical=HOME+(name==='index'?'':name+'.html');
  const canon=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];assert.equal(canon.length,1,name);assert.equal(canon[0][1],canonical,name);
  assert.equal((html.match(/property="og:url"/g)||[]).length,1,name);assert.ok(html.includes(HOME+'kp-orbit.png'),name);
  assert.ok(html.includes('professional.js'),name);assert.ok(html.includes('professional.css'),name);
  assert.ok(!html.includes('https://kananpandit02.github.io/kp-portfolio/'),name);
 }
});
test('sitemap exactly covers public pages and excludes analytics and 404',async()=>{
 const toolPaths=['blog.html','daily-tools.html','tools/image-resizer.html','tools/pdf-merge.html','tools/pdf-editor.html','tools/pdf-reader.html','tools/ssc-photo-resizer.html','tools/bengali-calendar.html','tools/qr-generator.html','tools/age-calculator.html','tools/math-studio.html','tools/word-counter.html','tools/percentage-emi.html','tools/unit-converter.html','tools/biodata-maker.html','tools/gst-invoice.html','tools/form-pad.html','tools/investment-calc.html','tools/hardware-tester.html'];
 for(const [slug,tab] of Object.entries({compressor:'compress',organizer:'organize',unlocker:'unlock',nup:'print'})){
  const shortcut=await read('tools/pdf-'+slug+'.html');
  assert.ok(shortcut.includes('href="pdf-merge.html#'+tab+'"'));
 }
 for(const [file,tab] of Object.entries({'passport-sheet':'passport','signature-cleaner':'sign','privacy-blur':'blur','id-card-sheet':'idcard','photo-sign-joiner':'join'})){
  const shortcut=await read('tools/'+file+'.html');
  assert.ok(shortcut.includes('href="image-resizer.html#'+tab+'"'));
 }
 assert.ok((await read('tools/self-attested.html')).includes('href="form-pad.html#stamp"'));
 for(const [file,target] of Object.entries({'qr-scanner':'qr-generator.html#scan','whatsapp-direct':'qr-generator.html#whatsapp','receipt-cash':'gst-invoice.html#receipt','cheque-helper':'gst-invoice.html#cheque','notice-maker':'gst-invoice.html#notice','ats-checker':'biodata-maker.html#ats','letter-maker':'form-pad.html#letter'})){
  const shortcut=await read('tools/'+file+'.html');
  assert.ok(shortcut.includes('href="'+target+'"'));
 }
 const expected=[...Object.keys(PAGES).map(n=>HOME+(n==='index'?'':n+'.html')),...toolPaths.map(p=>HOME+p)].sort();
 const sitemap=await read('sitemap.xml'),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);assert.deepEqual(urls.sort(),expected);
 assert.match(await read('robots.txt'),/Sitemap: https:\/\/kananpandit\.vercel\.app\/sitemap\.xml/);
 assert.match(await read('analytics.html'),/noindex,nofollow/);assert.match(await read('404.html'),/noindex,nofollow/);
});
test('contact card has QR and VCF assets, public email, no private phone',async()=>{
 const contact=await read('contact.html');assert.match(contact,/id="professional-identity"/);assert.match(contact,/portfolio-qr\.png/);assert.match(contact,/kanan-pandit\.vcf/);
 const png=await fs.readFile(new URL('../portfolio-qr.png',import.meta.url));assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),370);assert.equal(png.readUInt32BE(20),370);
 const vcf=await read('kanan-pandit.vcf');assert.match(vcf,/BEGIN:VCARD\r\n/);assert.match(vcf,/EMAIL;TYPE=INTERNET:kananpandit02@gmail.com/);assert.ok(!vcf.includes('TEL'));
});
test('privacy disables both prior consent and stored identifier',async()=>{const js=await read('professional.js');assert.match(js,/setItem\('kp-analytics-consent-v1','no'\)/);assert.match(js,/removeItem\('kp-analytics-browser-v1'\)/);});
test('offline worker does not cache or intercept API/private report',async()=>{const js=await read('portfolio-offline.js');assert.match(js,/request.mode!=='navigate'/);assert.match(js,/\/api\//);assert.match(js,/analytics/);assert.doesNotMatch(js,/caches\.open|cache\.put/);});
test('headers do not disable microphone and private routes are noindex',async()=>{const headers=await read('_headers');assert.match(headers,/X-Frame-Options: DENY/);assert.match(headers,/X-Content-Type-Options: nosniff/);assert.doesNotMatch(headers,/microphone=\(\)/);assert.match(headers,/X-Robots-Tag: noindex/);const netlify=await read('netlify.toml');assert.match(netlify,/from = "\/messages.json"\s+to = "\/404.html"\s+status = 404\s+force = true/);});
test('owner auth fails closed and compares equal-length hashes',()=>{const token='a'.repeat(40);assert.equal(ownerAllowed('Bearer '+token,token),true);for(const value of [undefined,'Bearer wrong','Bearer '+token+'x',token])assert.equal(ownerAllowed(value,token),false);assert.equal(ownerAllowed('Bearer short','short'),false);});
test('contact origin restrictions accept only site/explicit preview origins',()=>{assert.ok(allowedOrigin('https://kananpanditportfolio.netlify.app'));assert.ok(allowedOrigin('https://deploy-preview-4--kananpanditportfolio.netlify.app'));assert.ok(allowedOrigin('http://localhost:8000','http://localhost:8000'));assert.equal(allowedOrigin('https://kananpanditportfolio.netlify.app.evil.test'),false);assert.equal(allowedOrigin('https://evil.netlify.app'),false);});
const valid={name:' Test Client ',email:'client@example.test',phone:'1234567890',message:'Hello'};
test('legacy contact validates required fields, trims and rejects bad inputs',()=>{assert.equal(validateContact(valid).name,'Test Client');for(const patch of [{name:''},{email:'invalid'},{phone:'123'},{message:'x'.repeat(5001)},{name:'bad\nname'},{name:7}])assert.equal(validateContact({...valid,...patch}),null);assert.equal(validateContact(null),null);});
test('atomic store serializes concurrent writes and never overwrites corrupt data',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kp-contact-test-'));try{const filename=path.join(dir,'messages.json'),store=createStore(filename);
 await Promise.all(Array.from({length:8},(_,i)=>store.append({id:i})));assert.deepEqual((await store.list()).map(x=>x.id),[0,1,2,3,4,5,6,7]);
 await fs.writeFile(filename,'invalid');await assert.rejects(store.append({id:9}));assert.equal(await fs.readFile(filename,'utf8'),'invalid');}finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('legacy backend gates list before data access and avoids logging submitted data',async()=>{const source=await read('server.js');assert.match(source,/app\.get\('\/messages'[\s\S]*?if\(!ownerAllowed[\s\S]*?status\(401\)[\s\S]*?store\.list\(\)/);assert.doesNotMatch(source,/console\.log\([^\n]*(?:contact|message|req\.body)/i);});
