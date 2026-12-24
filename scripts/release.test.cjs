const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cheerio=require('cheerio');
const root=path.resolve(__dirname,'..');
const pages=['index','about','education','experience','skills','projects','case-studies','business','hub-products','hub-clients','hub-students','hub-research','hub-startups','contact','privacy','analytics','404'];
const documents=new Map(pages.map(name=>[name+'.html',cheerio.load(fs.readFileSync(path.join(root,name+'.html'),'utf8'))]));
for(const name of pages)test('release page audit: '+name,()=>{
 const $=documents.get(name+'.html');
 assert.equal($('main').length,1);assert.equal($('h1').length,1);assert($('title').text().trim());assert.equal($('meta[name="viewport"]').length,1);
 const ids=$('[id]').toArray().map(e=>$(e).attr('id'));assert.equal(new Set(ids).size,ids.length,'duplicate IDs');
 assert.equal($('img:not([alt])').length,0);
 for(const e of $('a[target="_blank"]').toArray())assert.match($(e).attr('rel')||'',/\bnoopener\b/);
 for(const e of $('[href],[src]').toArray())for(const attr of ['href','src']){
  const raw=$(e).attr(attr);if(!raw||/^(https?:|mailto:|tel:|data:|\/\/)/i.test(raw))continue;
  const [pathname,fragment]=raw.split('#');const file=decodeURIComponent(pathname.split('?')[0]).replace(/^\//,'')||name+'.html';
  const resolved=path.resolve(root,file);assert(resolved.startsWith(root+path.sep));assert(fs.existsSync(resolved),name+' broken path: '+raw);
  if(fragment&&documents.has(file)){const target=documents.get(file);assert(target('[id]').toArray().some(el=>target(el).attr('id')===fragment),name+' broken fragment: '+raw);}
 }
 for(const e of $('script:not([src])').toArray()){const type=$(e).attr('type');if(type==='application/ld+json')JSON.parse($(e).text());else if(!type||type==='text/javascript')new vm.Script($(e).text(),{filename:name+'.html'});}
 if(!['analytics','404','privacy'].includes(name)){
  assert.equal($('link[href^="/chatbot/kai.css"]').length,1,'chat stylesheet must load before opening');
  assert.match($('script').text(),/s\.onerror\s*=/,'chat loader must recover from failed downloads');
 }
});
test('generated public knowledge snapshot has profile, approved sources and semantic data',()=>{
 const k=JSON.parse(fs.readFileSync(path.join(root,'netlify/functions/kai-knowledge.json'),'utf8'));
 assert(k.profile.education.length>=3);assert(k.profile.projects.length>=3);assert(k.profile.applied.length>=5);assert(k.semantic.vectors.length===k.chunks.length);assert(k.chunks.some(c=>c.url.startsWith('/business.html')));
 for(const c of k.chunks)assert(!/\/analytics\.html|\/404\.html/.test(c.url));
});
test('chat is rendered under body, not inside site layout; focus avoids page jumps',()=>{
 const s=fs.readFileSync(path.join(root,'chatbot/chatbot.js'),'utf8');assert.match(s,/document\.body\.append\(box\)/);assert.match(s,/focus\(\{preventScroll:true\}\)/);assert.match(s,/kp-dismiss-popup/);
});

test('Innovation Hub nav is consistent and existing business URLs remain intact',()=>{
 const {load}=require('cheerio');
 for(const name of ['index','about','education','skills','projects','experience','case-studies','business','contact']){
  const $=load(fs.readFileSync(path.join(__dirname,'..',name+'.html'),'utf8'));
  const a=$('.navlinks a[href="business.html"]');assert.equal(a.length,1);assert.match(a.text(),/Innovation Hub/);assert.equal(a.find('.kp-hub-spark').length,1);
 }
 const $=load(fs.readFileSync(path.join(__dirname,'..','business.html'),'utf8'));
 for(const id of ['hub-sections','learning','services','enquiry'])assert.equal($('#'+id).length,1);
});

test('Innovation Hub motion selector survives production clean URL rewriting',()=>{
 const $=cheerio.load('<div class="topbar"><div class="navlinks"><a href="/business"><span class="kp-hub-spark">✦</span>Innovation Hub</a><a href="/contact">Contact</a></div></div>');
 const css=fs.readFileSync(path.join(root,'announcements.css'),'utf8');
 const selector=css.match(/(\.topbar \.navlinks a[^{}]+)\{animation:kpHubPulse/)[1].trim();
 assert.equal($(selector).length,1);
 assert.equal($(selector).attr('href'),'/business');
 $('.navlinks a').first().attr('href','/innovation');
 assert.equal($(selector).length,1);
 assert.equal($(selector).attr('href'),'/innovation');
});
