// Local camera and document correction for PDF Studio.
window.setupPdfCamera=function setupPdfCamera(addPage){
 'use strict';
 const $=id=>document.getElementById(id),d=$('scan'),video=$('scan-video'),surface=$('scan-image');
 const live=$('scan-live'),review=$('scan-review'),device=$('scan-device'),torch=$('scan-torch');
 const msg=text=>{$('scan-msg').textContent=text;};
 const full=()=>[[0,0],[1,0],[1,1],[0,1]];
 const bounded=(n,max=1)=>Math.min(max,Math.max(0,n));
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const valid=q=>q.every((p,i)=>cross(p,q[(i+1)%4],q[(i+2)%4])>.012);
 const canvas=(w,h)=>{
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;
 };
 // Find the largest region contrasting with the border. Simplify its convex hull
 // to four corners, falling back to the whole frame if confidence is low.
 function detect(photo){
  const scale=300/Math.max(photo.width,photo.height);
  const tiny=canvas(photo.width*scale,photo.height*scale),w=tiny.width,h=tiny.height;
  const ctx=tiny.getContext('2d');ctx.drawImage(photo,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const gray=new Uint8Array(w*h),edges=[];
  for(let i=0;i<gray.length;i++){
   gray[i]=(pixels[4*i]*3+pixels[4*i+1]*6+pixels[4*i+2])/10;
   if(i<w||i>=gray.length-w||i%w===0||i%w===w-1)edges.push(gray[i]);
  }
  edges.sort((a,b)=>a-b);
  const base=edges[edges.length>>1],threshold=Math.max(32,(edges[Math.floor(edges.length*.75)]-edges[Math.floor(edges.length*.25)])*1.3);
  const mask=gray.map(x=>Math.abs(x-base)>threshold?1:0);
  let largest=[],queue=new Int32Array(mask.length);
  for(let i=0;i<mask.length;i++){
   if(!mask[i])continue;
   let len=1;queue[0]=i;mask[i]=0;
   for(let j=0;j<len;j++){
    const k=queue[j];
    for(const n of [k-w,k+w,k%w?k-1:-1,(k+1)%w?k+1:-1]){
     if(mask[n]){mask[n]=0;queue[len++]=n;}
    }
   }
   if(len>largest.length)largest=queue.slice(0,len);
  }
  if(largest.length<w*h*.12)return null;
  const left=new Int32Array(h).fill(w),right=new Int32Array(h).fill(-1);
  for(const i of largest){const x=i%w,y=Math.floor(i/w);left[y]=Math.min(x,left[y]);right[y]=Math.max(x,right[y]);}
  const pts=[];
  for(let y=0;y<h;y++)if(right[y]>=0)pts.push([left[y]/w,y/h],[(right[y]+1)/w,(y+1)/h]);
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(list){
   const side=[];
   for(const p of list){
    while(side.length>1&&cross(side.at(-2),side.at(-1),p)<=0)side.pop();
    side.push(p);
   }
   side.pop();return side;
  }
  const hull=half(pts).concat(half(pts.reverse()));
  while(hull.length>4){
   const area=hull.map((p,i)=>cross(hull.at(i-1),p,hull[(i+1)%hull.length]));
   hull.splice(area.indexOf(Math.min(...area)),1);
  }
  if(hull.length!==4||!valid(hull))return null;
  const sums=hull.map(([x,y])=>x+y);
  const start=sums.indexOf(Math.min(...sums));
  const q=hull.slice(start).concat(hull.slice(0,start));
  const area=(cross(q[0],q[1],q[2])+cross(q[2],q[3],q[0]))/2;
  return area>.15&&area<.98&&largest.length/(w*h*area)>.53?q:null;
 }
 // Inverse projective mapping from a rectangular output into the captured frame.
 function rectify(src,q,max){
  const w=src.width,h=src.height;
  const [a,b,c,e]=q.map(([x,y])=>[x*(w-1),y*(h-1)]);
  const distance=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
  const width=Math.max(distance(a,b),distance(c,e)),height=Math.max(distance(a,e),distance(b,c));
  const scale=Math.min(1,max/Math.max(width,height));
  const out=canvas(width*scale,height*scale),ctx=out.getContext('2d');
  const image=ctx.createImageData(out.width,out.height),to=image.data,from=src.data;
  const dx=b[0]-c[0],ex=e[0]-c[0],dy=b[1]-c[1],ey=e[1]-c[1];
  const sx=a[0]-b[0]+c[0]-e[0],sy=a[1]-b[1]+c[1]-e[1];
  const det=dx*ey-ex*dy,g=(sx*ey-ex*sy)/det,k=(dx*sy-sx*dy)/det;
  const ax=b[0]*(1+g)-a[0],ay=b[1]*(1+g)-a[1],bx=e[0]*(1+k)-a[0],by=e[1]*(1+k)-a[1];
  const gain=1+Number($('scan-contrast').value)/100,light=Number($('scan-light').value),look=$('scan-look').value;
  let offset=0;
  for(let row=0;row<out.height;row++){
   const v=(row+.5)/out.height;
   for(let col=0;col<out.width;col++){
    const u=(col+.5)/out.width,z=1+g*u+k*v;
    const x=bounded((ax*u+bx*v+a[0])/z,w-1.001),y=bounded((ay*u+by*v+a[1])/z,h-1.001);
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,j=4*(iy*w+ix),l=j+4*w;
    for(let channel=0;channel<3;channel++){
     const t=j+channel,bottom=l+channel;
     const color=(from[t]*(1-fx)+from[t+4]*fx)*(1-fy)+(from[bottom]*(1-fx)+from[bottom+4]*fx)*fy;
     to[offset+channel]=(color-128)*gain+128+light;
    }
    if(look==='magic'){
     const r=to[offset],gr=to[offset+1],bl=to[offset+2];
     const lum=.299*r+.587*gr+.114*bl;
     const boost=c=>bounded((c-122)*1.32+136+(c-lum)*.18,255);
     to[offset]=boost(r);to[offset+1]=boost(gr);to[offset+2]=boost(bl);
    }else if(look==='light'){
     for(let c=0;c<3;c++)to[offset+c]=bounded((to[offset+c]-128)*1.08+156,255);
    }else if(look==='dark'){
     for(let c=0;c<3;c++)to[offset+c]=bounded((to[offset+c]-128)*1.48+112,255);
    }else if(look!=='color'){
     const gray=.299*to[offset]+.587*to[offset+1]+.114*to[offset+2];
     to[offset]=to[offset+1]=to[offset+2]=look==='gray'?gray:gray>150?255:0;
    }
    to[offset+3]=255;offset+=4;
   }
  }
  ctx.putImageData(image,0,0);return out;
 }
 let stream,session=0,original,pixels,corners,cropping=false,handle=-1,frame,deviceId='',count=0,saving=false,editCallback=null;
 const stop=()=>{
  session++;
  if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;video.srcObject=null;
  $('scan-shutter').disabled=true;torch.hidden=true;torch.setAttribute('aria-pressed','false');
 };
 function release(){
  cancelAnimationFrame(frame);handle=-1;original=pixels=corners=null;surface.width=surface.height=1;
 }
 function state(name){
  live.hidden=name!=='live';review.hidden=name!=='review';
  $('scan-fallback').hidden=name==='review';$('scan-retry').hidden=name!=='error';
 }
 function failed(error){
  stop();state('error');
  const info={
   NotAllowedError:'Allow camera access in site settings, then retry. (ক্যামেরার অনুমতি দিয়ে আবার চেষ্টা করুন।)',
   NotFoundError:'No camera found. Connect one or choose a photo. (ক্যামেরা পাওয়া যায়নি। ছবি বাছুন।)',
   NotReadableError:'Close other apps using your camera. (অন্য অ্যাপে ক্যামেরা বন্ধ করুন।)',
   SecurityError:'Open on HTTPS or localhost, or choose a photo. (নিরাপদ সংযোগে খুলুন বা ছবি বাছুন।)'
  };
  msg(info[error?.name]||'Camera unavailable. Retry or choose a photo. (ক্যামেরা চালু হয়নি। ছবি বাছুন।)');
 }
 async function start(id=''){
  stop();release();state('waiting');device.hidden=true;
  const request=session,media=navigator.mediaDevices;
  if(document.hidden)return failed();
  if(!window.isSecureContext||!media?.getUserMedia)return failed({name:'SecurityError'});
  msg('Allow camera access (ক্যামেরার অনুমতি দিন)…');
  try{
   const camera=id?{deviceId:{exact:id}}:{facingMode:{ideal:'environment'}};
   const active=await media.getUserMedia({video:{...camera,width:{ideal:2560},height:{ideal:1920}},audio:false});
   if(request!==session||!d.open||document.hidden){active.getTracks().forEach(t=>t.stop());if(request===session&&d.open)failed();return;}
   stream=active;
   const track=stream.getVideoTracks()[0];
   track.onended=()=>{if(request===session)failed({name:'NotReadableError'});};
   state('live');video.srcObject=stream;await video.play();
   if(request!==session)return;
   $('scan-shutter').disabled=false;
   msg((count?'✓ '+count+' added · ':'')+'Keep all corners in view (চার কোণ ফ্রেমে রাখুন)');
   torch.hidden=!track.getCapabilities?.().torch;
   deviceId=track.getSettings?.().deviceId||id;
   if(!media.enumerateDevices)return;
   const cameras=(await media.enumerateDevices().catch(()=>[])).filter(c=>c.kind==='videoinput'&&c.deviceId);
   if(request!==session)return;
   device.replaceChildren(...cameras.map((c,i)=>new Option(c.label||'Camera '+(i+1),c.deviceId)));
   device.value=deviceId;device.hidden=cameras.length<2;
  }catch(e){if(request===session)failed(e);}
 }
 device.onchange=()=>start(device.value);
 torch.onclick=async()=>{
  const on=torch.getAttribute('aria-pressed')!=='true';
  try{await stream.getVideoTracks()[0].applyConstraints({advanced:[{torch:on}]});torch.setAttribute('aria-pressed',on);}
  catch{torch.hidden=true;msg('Light unavailable (ফ্ল্যাশ নেই)');}
 };
 function paint(){
  if(!original)return;
  const src=cropping?original:rectify(pixels,corners,900);
  const scale=Math.min(1,900/Math.max(src.width,src.height));
  surface.width=Math.round(src.width*scale);surface.height=Math.round(src.height*scale);
  const ctx=surface.getContext('2d'),w=surface.width,h=surface.height;
  ctx.drawImage(src,0,0,w,h);
  if(!cropping)return;
  const radius=Math.max(7,14*w/Math.max(1,surface.clientWidth));
  ctx.beginPath();ctx.rect(0,0,w,h);
  corners.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));
  ctx.closePath();ctx.fillStyle='#0a0a2866';ctx.fill('evenodd');
  ctx.strokeStyle='#23ffd8';ctx.lineWidth=radius/5;ctx.stroke();
  corners.forEach(([x,y])=>{
   ctx.beginPath();ctx.arc(x*w,y*h,radius,0,Math.PI*2);
   ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#663bdb';ctx.stroke();
  });
 }
 function redraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);}
 function cropMode(on){
  cropping=on;handle=-1;
  $('scan-crop').setAttribute('aria-pressed',on);
  $('scan-crop').textContent=on?'Apply crop (ঠিক আছে)':'Crop (কাটুন)';
  $('scan-corners').hidden=!on;$('scan-tune').hidden=on;$('scan-save').hidden=on;
  surface.style.touchAction=on?'none':'auto';
  msg(on?'Drag the four corners (চারটি কোণ ধরে সরান)':'Check the page before adding (ছবি দেখে যোগ করুন)');
  paint();
 }
 function capture(source,w,h){
  if(w<2||h<2)return failed();
  const scale=Math.min(1,2600/Math.max(w,h));
  original=canvas(w*scale,h*scale);
  const ctx=original.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,original.width,original.height);
  ctx.drawImage(source,0,0,original.width,original.height);
  stop();state('review');
  pixels=ctx.getImageData(0,0,original.width,original.height);
  const auto=detect(original);corners=auto||full();
  cropMode(false);
  msg(auto?'Auto cropped. Check edges (অটো ক্রপ হয়েছে, কোণ দেখুন)':'Full photo. Tap Crop to adjust (ছবি কাটতে Crop চাপুন)');
 }
 $('scan-shutter').onclick=()=>capture(video,video.videoWidth,video.videoHeight);
 $('scan-crop').onclick=()=>cropMode(!cropping);
 $('scan-auto').onclick=()=>{corners=detect(original)||full();paint();};
 $('scan-full').onclick=()=>{corners=full();paint();};
 $('scan-rotate').onclick=()=>{
  const rotated=canvas(original.height,original.width),ctx=rotated.getContext('2d');
  ctx.translate(rotated.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(original,0,0);
  original=rotated;pixels=ctx.getImageData(0,0,rotated.width,rotated.height);
  corners=corners.map(([x,y])=>[1-y,x]);corners.unshift(corners.pop());paint();
 };
 surface.onpointerdown=e=>{
  if(!cropping||!e.isPrimary)return;
  const b=surface.getBoundingClientRect();
  const distances=corners.map(([x,y])=>Math.hypot(b.left+b.width*x-e.clientX,b.top+b.height*y-e.clientY));
  handle=distances.indexOf(Math.min(...distances));surface.setPointerCapture(e.pointerId);
 };
 surface.onpointermove=e=>{
  if(handle<0||!surface.hasPointerCapture(e.pointerId))return;
  const b=surface.getBoundingClientRect(),next=corners.slice();
  next[handle]=[bounded((e.clientX-b.left)/b.width),bounded((e.clientY-b.top)/b.height)];
  if(valid(next)){corners=next;redraw();}
 };
 surface.onlostpointercapture=()=>{handle=-1;};
 for(const id of ['scan-look','scan-light','scan-contrast'])$(id).oninput=redraw;
 function configureEditor(editing){
  $('scan-title').textContent=editing?'Edit scan (ক্রপ ও রঙ)':'Scan document (স্ক্যান করুন)';
  $('scan-retake').hidden=editing;$('scan-another').hidden=editing;
  $('scan-add').textContent=editing?'Save changes (সেভ করুন)':'Add page (যোগ করুন)';
  if(editing)$('scan-fallback').hidden=true;
 }
 async function save(more){
  if(saving||!pixels)return;
  saving=true;review.inert=true;const request=session;
  msg('Preparing scan (ছবি তৈরি হচ্ছে)…');
  try{
   const out=rectify(pixels,corners,2600);
   const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.96));
   if(request!==session||!d.open)return;
   if(!blob)throw Error();
   const name=editCallback?editCallback.name:'Scan-'+String(count+1).padStart(2,'0')+'.jpg';
   const file=new File([blob],name,{type:'image/jpeg'});
   if(editCallback){
    const done=editCallback.fn;
    if(!await done(file))throw Error();
    if(request===session&&d.open)d.close();
    return;
   }
   if(!await addPage(file))throw Error();
   if(request!==session||!d.open)return;
   count++;
   if(more)start(deviceId);
   else{d.close();$('summary').scrollIntoView({block:'center'});}
  }catch{if(request===session)msg('Unable to add page (পৃষ্ঠা যোগ করা যায়নি)');}
  finally{saving=false;review.inert=false;}
 }
 $('scan-add').onclick=()=>save(false);$('scan-another').onclick=()=>save(true);
 $('scan-retake').onclick=()=>start(deviceId);$('scan-retry').onclick=()=>start();
 $('scan-close').onclick=()=>d.close();
 $('scan-file').onclick=()=>{stop();state('error');msg('Choose a photo or retry the camera (ছবি বাছুন বা আবার চেষ্টা করুন)');$('photo').click();};
 $('photo').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const request=session;
  try{
   const image=new Image(),url=URL.createObjectURL(f);
   try{
    image.src=url;await image.decode();
    if(d.open&&request===session)capture(image,image.naturalWidth,image.naturalHeight);
   }finally{URL.revokeObjectURL(url);}
  }catch{if(request===session)msg('Could not open image (ছবি খোলা যায়নি)');}
 };
 $('camera').onclick=()=>{
  editCallback=null;configureEditor(false);
  count=0;deviceId='';$('scan-look').value='color';$('scan-light').value=$('scan-contrast').value=0;
  d.showModal();start();
 };
 window.editPdfPhoto=async function(file,onSave){
  stop();release();
  editCallback={fn:onSave,name:(file.name||'Photo').replace(/\.[^.]+$/,'')+'-scan.jpg'};
  configureEditor(true);
  $('scan-look').value='color';$('scan-light').value=$('scan-contrast').value=0;
  d.showModal();state('waiting');msg('Opening photo (ছবি খুলছে)…');
  const request=session;
  try{
   const image=new Image(),url=URL.createObjectURL(file);
   try{
    image.src=url;await image.decode();
    if(d.open&&request===session){
     capture(image,image.naturalWidth,image.naturalHeight);
     configureEditor(true);
    }
   }finally{URL.revokeObjectURL(url);}
  }catch{if(request===session)msg('Could not open image (ছবি খোলা যায়নি)');}
 };
 d.onclose=()=>{stop();release();editCallback=null;configureEditor(false);};
 window.addEventListener('pagehide',()=>{stop();release();if(d.open)d.close();});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&d.open&&stream){
   stop();state('error');msg('Camera paused. Tap Try again. (ক্যামেরা বন্ধ। আবার চেষ্টা করুন।)');
  }
 });
};