const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {PDFDocument}=require('../tools/pdf-assets/write.js');
async function setup(t,width){
 const browser=await chromium.launch({executablePath:process.env.PDF_CHROMIUM||undefined,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 t.after(()=>browser.close());
 const p=await browser.newPage({viewport:{width,height:830},hasTouch:true});
 p.setDefaultTimeout(8000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
 await p.route(/^https?:/,r=>r.abort());
 await p.goto(pathToFileURL(path.resolve(__dirname,'../tools/pdf-merge.html')).href);
 return p;
}
test('camera stream, retake, adjustments, multipage export, stream cleanup',async t=>{
 const p=await setup(t,1280);
 const capture=async()=>{
  await p.waitForFunction(()=>document.getElementById('scan-video').videoWidth>0);
  await p.evaluate(()=>{window.track=document.getElementById('scan-video').srcObject.getVideoTracks()[0]});
  await p.click('#scan-shutter');await p.waitForSelector('#scan-image');
  assert.equal(await p.evaluate(()=>window.track.readyState),'ended');
 };
 await p.click('#camera');await capture();
 await p.click('#scan-retake');await capture();
 await p.click('#scan-rotate');await p.selectOption('#scan-look','bw');
 await p.click('#scan-another');await capture();await p.click('#scan-add');
 await p.waitForSelector('#scan',{state:'hidden'});
 assert.equal(await p.locator('.sheet').count(),2);
 await p.click('#build');await p.waitForSelector('#result');
 const d=p.waitForEvent('download');await p.click('#save');
 const doc=await PDFDocument.load(require('fs').readFileSync(await (await d).path()));
 assert.equal(doc.getPageCount(),2);
 await p.click('#camera');await p.waitForFunction(()=>document.querySelector('#scan-video').srcObject);
 await p.evaluate(()=>{window.track=document.querySelector('#scan-video').srcObject.getVideoTracks()[0]});
 await p.keyboard.press('Escape');await p.waitForFunction(()=>window.track.readyState==='ended');
});
test('mobile permission denial, photo fallback, automatic perspective crop and rotation',async t=>{
 const p=await setup(t,360);
 const photo=await p.evaluate(()=>{
  navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')};
  const c=document.createElement('canvas');c.width=800;c.height=600;
  const ctx=c.getContext('2d');ctx.fillStyle='#292931';ctx.fillRect(0,0,800,600);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(80,80);ctx.lineTo(736,53);ctx.lineTo(686,516);ctx.lineTo(120,542);ctx.fill();
  ctx.fillStyle='#222';ctx.font='48px sans-serif';ctx.fillText('Test document',200,200);
  return c.toDataURL();
 });
 await p.click('#camera');await p.waitForSelector('#scan-retry');assert.match(await p.textContent('#scan-msg'),/Allow/);
 await p.setInputFiles('#photo',{name:'document.png',mimeType:'image/png',buffer:Buffer.from(photo.split(',')[1],'base64')});
 await p.waitForSelector('#scan-image');
 assert.match(await p.textContent('#scan-msg'),/Auto cropped/);
 const dimensions=()=>p.evaluate(()=>{const c=document.getElementById('scan-image');return [c.width,c.height]});
 const [w,h]=await dimensions();assert.ok(w>625&&w<675&&h>440&&h<490);
 await p.click('#scan-crop');await p.click('#scan-full');await p.click('#scan-crop');
 assert.deepEqual(await dimensions(),[799,599]);
 await p.click('#scan-rotate');assert.deepEqual(await dimensions(),[599,799]);
 assert.ok(await p.evaluate(()=>document.querySelector('#scan').scrollWidth<=document.querySelector('#scan').clientWidth));
 await p.click('#scan-add');await p.waitForSelector('.sheet');
});
test('camera picker and torch with simulated device capabilities',async t=>{
 const p=await setup(t,390);
 await p.evaluate(()=>{
  const media=navigator.mediaDevices,open=media.getUserMedia.bind(media);
  window.cameraRequests=[];
  media.enumerateDevices=async()=>['front','back'].map(deviceId=>({kind:'videoinput',deviceId,label:deviceId}));
  media.getUserMedia=async constraints=>{
   window.cameraRequests.push(constraints);
   const stream=await open({video:true,audio:false}),track=stream.getVideoTracks()[0];
   track.getSettings=()=>({deviceId:constraints.video.deviceId?.exact||'back'});
   track.getCapabilities=()=>({torch:true});
   track.applyConstraints=async opts=>{window.flash=opts.advanced[0].torch};
   if(!window.firstCamera)window.firstCamera=track;
   return stream;
  };
 });
 await p.click('#camera');await p.waitForSelector('#scan-device');
 assert.equal(await p.inputValue('#scan-device'),'back');
 await p.click('#scan-torch');assert.ok(await p.evaluate(()=>window.flash));
 await p.selectOption('#scan-device','front');
 await p.waitForSelector('#scan-device');
 assert.equal(await p.evaluate(()=>window.firstCamera.readyState),'ended');
 const calls=await p.evaluate(()=>window.cameraRequests);
 assert.equal(calls[0].video.facingMode.ideal,'environment');
 assert.equal(calls[1].video.deviceId.exact,'front');
 assert.ok(calls.every(c=>c.audio===false));
 await p.click('#scan-close');
});
