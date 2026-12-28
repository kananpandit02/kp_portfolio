// Run after installing Playwright Chromium: node --test scripts/pdf-studio.test.cjs
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {PDFDocument}=require('../tools/pdf-assets/write.js');
const {unzipSync}=require('../tools/pdf-assets/zip.js');
const base=path.resolve(__dirname,'../tools');
const file=slug=>pathToFileURL(path.join(base,'pdf-'+slug+'.html')).href;
async function fixture(t){
 const browser=await chromium.launch({executablePath:process.env.PDF_CHROMIUM||undefined});
 t.after(()=>browser.close());
 const p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:850}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:/,r=>r.abort());
 p.setDefaultTimeout(6500);
 await p.goto(file('merge'));
 const click=s=>p.click(s);
 const mode=id=>click('#modes [data-tool='+id+']');
 const input=async files=>{
  await p.setInputFiles('#pm-files',files);
  await p.waitForFunction(()=>document.querySelector('#busy').hidden);
  assert.equal(await p.textContent('#notice'),'');
 };
 const build=async()=>{
  await click('#build');
  await p.waitForFunction(()=>document.querySelector('#busy').hidden);
  assert.equal(await p.textContent('#notice'),'');
  assert.equal(await p.isVisible('#result'),true);
  const download=p.waitForEvent('download');await click('#save');
  const item=await download;return fs.readFileSync(await item.path());
 };
 const pdf=async(n=3)=>{
  const doc=await PDFDocument.create();
  for(let i=0;i<n;i++)doc.addPage([400+i,600]).drawText('Fixture '+i,{x:35,y:380});
  return {name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
 };
 t.after(()=>assert.deepEqual(errors,[]));
 return {p,click,mode,input,build,pdf};
}
test('merge, ranges, preview, split ZIP, history and print layout',async t=>{
 const {p,click,mode,input,build,pdf}=await fixture(t);
 await input([await pdf(),await pdf(1)]);
 assert.equal(await p.locator('.sheet').count(),4);
 await click('#organizer summary');await click('[data-op=reverse]');await click('#undo');await click('#redo');await click('#undo');
 await click('[data-op=right]');await click('[data-op=left]');
 let out=await PDFDocument.load(await build());
 assert.equal(out.getPageCount(),4);
 await click('#view');await p.waitForSelector('#canvases canvas');await click('#close');
 await click('#next button:text("Split")');
 await p.fill('#range','1-999999999');await click('#pick');
 assert.ok(await p.isDisabled('#build'));
 await p.fill('#range','2-3');await click('#pick');
 out=await PDFDocument.load(await build());
 assert.deepEqual(out.getPages().map(x=>x.getWidth()),[401,402]);
 await p.selectOption('#split','zip');
 const zip=unzipSync(await build());
 assert.equal(Object.keys(zip).length,2);
 for(const bytes of Object.values(zip))assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
 await mode('print');await click('#picker summary');await click('[data-pick=all]');
 assert.equal((await PDFDocument.load(await build())).getPageCount(),2);
});
test('photos, crop, compress, edit, PDF to images',async t=>{
 const {p,click,mode,input,build,pdf}=await fixture(t);
 const photo={name:'sample.png',mimeType:'image/png',buffer:await p.screenshot()};
 await input([photo,await pdf(1)]);
 await click('.thumb');await p.waitForSelector('#canvases canvas');await click('#apply-crop');
 assert.equal((await PDFDocument.load(await build())).getPageCount(),2);
 await mode('compress');await p.fill('#target','1');await p.selectOption('#quality','small');
 const compressed=await build();
 assert.ok(compressed.length>1000);assert.match(await p.textContent('#limit'),/Above target/);
 await click('#view');await p.waitForSelector('#canvases figure:nth-child(2) canvas');await click('#close');
 await mode('edit');await p.fill('#text','Test');await p.fill('#water','নমুনা');await p.check('#numbers');
 await click('#placement');await p.waitForSelector('#canvases canvas');await click('#close');
 assert.equal((await PDFDocument.load(await build())).getPageCount(),2);
 await mode('convert');await p.selectOption('#convert','jpg');
 assert.equal(Object.keys(unzipSync(await build())).length,2);
 await click('#picker summary');await click('[data-pick=first]');await p.selectOption('#convert','png');
 assert.equal((await build()).subarray(1,4).toString(),'PNG');
});
test('protect and reopen only with supplied password',async t=>{
 const {p,click,mode,input,build,pdf}=await fixture(t);
 await mode('security');await input([await pdf(1)]);
 await p.fill('#password','example-pass123');await p.fill('#confirm-password','example-pass123');
 const buffer=await build();assert.match(buffer.toString('latin1'),/\/Encrypt/);
 await p.goto(file('unlocker'));await p.waitForURL(/#unlock$/);
 await p.setInputFiles('#pm-files',{name:'locked.pdf',mimeType:'application/pdf',buffer});
 await p.fill('#key','different');await click('#prompt button[value=ok]');
 await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('password'));
 assert.equal(await p.locator('.sheet').count(),0);
 await p.setInputFiles('#pm-files',{name:'locked.pdf',mimeType:'application/pdf',buffer});
 await p.fill('#key','example-pass123');await click('#prompt button[value=ok]');
 await p.waitForSelector('.sheet');
 const out=await PDFDocument.load(await build());
 assert.equal(out.getPageCount(),1);
});
test('direct links, mobile tabs and keyboard file selection',async t=>{
 const {p,click}=await fixture(t);
 await p.setViewportSize({width:360,height:780});
 for(const [slug,hash] of Object.entries({compressor:'compress',organizer:'organize',nup:'print'})){
  await p.goto(file(slug));await p.waitForURL(u=>u.hash==='#'+hash);
  await p.waitForSelector('#choose');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.ok(await p.evaluate(()=>document.querySelector('#choose').getBoundingClientRect().bottom<780));
 }
 await click('#more');await click('#more-tools [data-tool=convert]');
 assert.equal(new URL(p.url()).hash,'#convert');
});
test('cancel, clear, reject corrupt documents, drawing and duplicates',async t=>{
 const {p,input,pdf,mode,click,build}=await fixture(t);
 await p.setInputFiles('#pm-files',{name:'broken.pdf',mimeType:'application/pdf',buffer:Buffer.from('bad')});
 await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Cannot read PDF'));
 await input([await pdf(5)]);
 await mode('organize');await click('[data-op=duplicate]');
 assert.equal(await p.locator('.sheet').count(),10);
 await click('#picker summary');await click('[data-pick=first]');await click('[data-op=right]');await click('[data-pick=all]');
 const copy=await PDFDocument.load(await build());
 assert.equal(copy.getPage(0).getRotation().angle,90);
 assert.equal(copy.getPage(1).getRotation().angle,0);
 await mode('edit');
 await p.locator('#ink').scrollIntoViewIfNeeded();
 const box=await p.locator('#ink').boundingBox();
 await p.mouse.move(box.x+20,box.y+20);await p.mouse.down();await p.mouse.move(box.x+95,box.y+40,{steps:5});await p.mouse.up();
 assert.equal((await PDFDocument.load(await build())).getPageCount(),10);
 await mode('compress');await p.check('#gray');await p.fill('#target','2');
 await click('#build');await click('#cancel');
 await p.waitForFunction(()=>document.querySelector('#busy').hidden);
 assert.match(await p.textContent('#notice'),/Cancelled/);
 assert.ok(await p.isHidden('#result'));
 await click('#clear');await click('#prompt button[value=ok]');
 await p.waitForSelector('#pages-box',{state:'hidden'});
 assert.equal(await p.locator('.sheet').count(),0);
});

test('long documents render a rolling set of thumbnails and export all pages',async t=>{
 const {p,input,pdf,build}=await fixture(t);
 await input([await pdf(100)]);
 await p.waitForSelector('.thumb canvas');
 assert.ok(await p.locator('.thumb canvas').count()<40);
 await p.locator('.thumb').last().scrollIntoViewIfNeeded();
 await p.locator('.thumb').last().locator('canvas').waitFor();
 assert.ok(await p.locator('.thumb canvas').count()<40);
 const out=await PDFDocument.load(await build());
 assert.equal(out.getPageCount(),100);
 assert.equal(out.getPage(99).getWidth(),499);
});

test('drag signature by mouse and touch, verify exported ink position',async t=>{
 const {p,pdf,input,click,mode,build}=await fixture(t);
 await input([await pdf(1)]);await mode('edit');
 await p.locator('#ink').scrollIntoViewIfNeeded();
 const ink=await p.locator('#ink').boundingBox();
 await p.mouse.move(ink.x+ink.width*.3,ink.y+ink.height*.55);
 await p.mouse.down();await p.mouse.move(ink.x+ink.width*.7,ink.y+ink.height*.55,{steps:6});await p.mouse.up();
 await click('#placement');
 const handle=p.locator('.move-mark');
 await handle.waitFor();
 const box=await handle.boundingBox();
 await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await p.mouse.down();await p.mouse.move(box.x-40,box.y-90,{steps:6});await p.mouse.up();
 assert.ok(Number(await p.inputValue('#pos-x'))<60);
 await click('#close');
 await p.setViewportSize({width:390,height:844});
 await click('#placement');await handle.waitFor();
 const m=await handle.boundingBox();
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:m.x+m.width/2,y:m.y+m.height/2+dy}]});
 const old=Number(await p.inputValue('#pos-y'));
 await touch('touchStart',0);await touch('touchMove',-75);await touch('touchEnd');
 await p.waitForFunction(before=>+document.querySelector('#pos-y').value<before-8,old);
 await handle.press('ArrowRight');
 const expected=await p.evaluate(()=>{
  const a=document.querySelector('.placement-page').getBoundingClientRect(),b=document.querySelector('.move-mark').getBoundingClientRect();
  return [(b.x+b.width/2-a.x)/a.width,(b.y+b.height*.55-a.y)/a.height];
 });
 await click('#close');await build();await click('#view');await p.waitForSelector('#canvases canvas');
 const inkFound=await p.evaluate(([x,y])=>{
  const cv=document.querySelector('#canvases canvas');
  return cv.getContext('2d').getImageData(Math.round(x*cv.width)-8,Math.round(y*cv.height)-8,16,16).data.some((red,i,data)=>i%4===0&&data[i+2]-red>20);
 },expected);
 assert.ok(inkFound);
});
