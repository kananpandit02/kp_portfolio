const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

test('Offline Lahiri Moon, city selection, local clock and sign boundary',async t=>{
 const browser=await chromium.launch({executablePath:process.env.RASHI_CHROMIUM||undefined});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:360,height:720},timezoneId:'America/New_York'});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/^https?:/,route=>route.abort());
 await page.goto(pathToFileURL(path.resolve(__dirname,'../tools/age-calculator.html')).href);
 await page.click('#rashi-tab');
 await page.waitForFunction(()=>window.birthCities?.length);
 await page.fill('#rc-city','Kolkata');
 assert.equal(await page.inputValue('#rc-zone'),'Asia/Kolkata');
 async function check(date,hour,minute,period,second=''){
  await page.fill('#rc-dob',date);
  for(const [key,value] of Object.entries({hour,minute,period}))await page.selectOption('#rc-'+key,value);
  await page.fill('#rc-sec',second);
  await page.click('#rc-check');
  await page.waitForFunction(()=>document.querySelector('#rc-note').textContent.includes('Swiss Ephemeris'),null,{timeout:6000});
  return page.textContent('#rc-rashi');
 }
 // Drik Panchang, 1 Jan 2000, 17:30 IST: Tula, Swati fourth pada.
 assert.match(await check('2000-01-01','05','30','PM'),/Tula/);
 assert.match(await page.textContent('#rc-star'),/Swati/);
 assert.equal(await page.textContent('#rc-pada'),'4');
 assert.equal(await page.textContent('#rc-lon'),'199.47053°');
 assert.match(await check('2000-01-02','02','37','PM','19'),/Tula/);
 assert.match(await check('2000-01-02','02','37','PM','23'),/Vrishchika/);
 await check('2000-01-01','12','00','AM');
 const midnight=await page.textContent('#rc-lon');
 await check('2000-01-01','12','00','PM');
 assert.notEqual(await page.textContent('#rc-lon'),midnight);
 await page.fill('#rc-city','Dhaka');
 assert.equal(await page.inputValue('#rc-zone'),'Asia/Dhaka');
 assert.equal(await page.textContent('#rc-rashi'),'—');
 assert.deepEqual(errors,[]);
});

test('Age calendar, accessible tabs, numerology, FAQ and sharing',async t=>{
 const browser=await chromium.launch({executablePath:process.env.RASHI_CHROMIUM||undefined});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:360,height:800},timezoneId:'America/New_York'});
 page.setDefaultTimeout(4000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:/,route=>route.abort());
 await page.goto(pathToFileURL(path.resolve(__dirname,'../tools/age-calculator.html')).href);
 assert.equal(await page.locator('h1').count(),1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
 assert.ok(await page.evaluate(()=>document.querySelector('#ag-dob').getBoundingClientRect().bottom<800));
 assert.deepEqual(await page.locator('details summary').allTextContents(),await page.evaluate(()=>JSON.parse(document.querySelectorAll('script[type*=ld]')[1].textContent).mainEntity.map(q=>q.name)));
 for(const [birth,target,expected] of [
  ['2025-01-31','2025-03-01',[0,1,1]],
  ['2000-02-29','2026-02-28',[26,0,0]],
  ['2024-03-09','2024-03-11',[0,0,2]],
  ['2003-05-15','2026-12-28',[23,7,13]]
 ]){
  await page.fill('#ag-dob',birth);
  await page.fill('#ag-asof',target);
  assert.deepEqual((await page.textContent('#ag-exact')).match(/-?\d+/g).map(Number),expected);
  if(birth==='2024-03-09')assert.equal(await page.textContent('#ag-days'),'2');
 }
 const file=page.waitForEvent('download');
 await page.click('#age-download');
 assert.equal((await file).suggestedFilename(),'ToolVerse-Age.png');
 await page.click('#ag-wa');
 await page.waitForSelector('#age-save[href]');
 assert.match(await page.getAttribute('#age-text','href'),/^https:\/\/wa.me/);
 await page.click('#age-share button');
 await page.click('#numbers-tab');
 assert.equal(await page.textContent('#num-day'),'6');
 assert.equal(await page.textContent('#num-full'),'7');
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.inputValue('#rc-dob'),'2003-05-15');
 await page.click('#age-tab');
 await page.fill('#ag-asof','2000-01-01');
 assert.equal(await page.textContent('#ag-prog-pct'),'—');
 assert.ok(await page.isDisabled('#ag-wa'));
 assert.deepEqual(errors,[]);
});
