const {test,expect}=require('@playwright/test');
const pages=['/','/about.html','/education.html','/experience.html','/skills.html','/projects.html','/case-studies.html','/business.html','/contact.html','/privacy.html','/analytics.html','/404.html'];
const widths=[320,360,375,390,414,768,820,1024,1366,1440,1920,2560];
test.use({reducedMotion:'reduce'});
for(const width of widths)test('responsive page matrix '+width,async({page})=>{
 test.setTimeout(120000);await page.setViewportSize({width,height:width<600?844:900});
 await page.addInitScript(()=>sessionStorage.setItem('kp-announcement-popup-shown-v1','1'));
 for(const url of pages){
  const res=await page.goto(url,{waitUntil:'domcontentloaded'});expect(res.status()).toBe(200);
  await expect(page.locator('main')).toBeVisible();
  for(const theme of ['light','dark']){
   await page.evaluate(theme=>document.documentElement.dataset.kpTheme=theme,theme);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
   expect(overflow,url+' '+theme+' '+width).toBeFalsy();
  }
 }
});
test('chat first open preserves page position; loader recovers from network failure',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.addInitScript(()=>sessionStorage.setItem('kp-announcement-popup-shown-v1','1'));
 await page.goto('/');await page.evaluate(()=>window.scrollTo(0,500));const before=await page.evaluate(()=>window.scrollY);
 await page.route('**/chatbot/chatbot.js?*',r=>r.abort());
 await page.locator('.ai-chatbot-btn').click();await expect(page.locator('.ai-chatbot-btn')).toHaveAttribute('aria-label',/retry/);
 await page.unroute('**/chatbot/chatbot.js?*');await page.locator('.ai-chatbot-btn').click();
 await expect(page.locator('.kai-x')).toBeVisible();expect(await page.evaluate(()=>window.scrollY)).toBeCloseTo(before,0);
});
test('business handoff only selects approved service',async({page})=>{
 await page.goto('/business.html?service=Voice+AI#enquiry');
 await expect(page.locator('[name="services"][value="Voice AI"]')).toBeChecked();
 await expect(page.locator('[name="services"]:checked')).toHaveCount(1);
 await page.goto('/business.html?service=invalid#enquiry');
 await expect(page.locator('[name="services"]:checked')).toHaveCount(0);
});
