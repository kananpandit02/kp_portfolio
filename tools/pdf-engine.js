// PDF Studio: local adapters and export pipeline. No document data leaves the tab.
window.PDFStudioEngine=(()=>{
 'use strict';
 const base=new URL('./pdf-assets/',(document.currentScript&&document.currentScript.src)||location.href);
 const loads=new Map();
 function load(name){
  if(!loads.has(name))loads.set(name,new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src=new URL(name+'.js',base);
   script.onload=resolve;
   script.onerror=()=>{loads.delete(name);reject(Error('Missing offline library: '+name+' (লাইব্রেরি পাওয়া যায়নি)'));};
   document.head.append(script);
  }));
  return loads.get(name);
 }
 const pause=()=>new Promise(r=>setTimeout(r,0));
 async function read(bytes,password){
  await load('pdf');
  if(location.protocol==='file:')await load('pdf.worker');
  pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.js',base).href;
  const task=pdfjsLib.getDocument({data:bytes.slice(),password,isEvalSupported:false,enableXfa:false,useSystemFonts:true,stopAtErrors:true,maxImageSize:50000000});
  try{return await task.promise;}catch(e){await task.destroy();throw e;}
 }
 async function security(bytes,args,signal){
  await load('security');
  signal.throwIfAborted();
  const url=URL.createObjectURL(new Blob([window.pdfSecurityWorker],{type:'text/javascript'}));
  let worker,abort;
  try{
   return await new Promise((resolve,reject)=>{
    worker=new Worker(url);
    abort=()=>reject(signal.reason);
    signal.addEventListener('abort',abort,{once:true});
    worker.onerror=()=>reject(Error('PDF security engine unavailable (পাসওয়ার্ড টুল চালু হয়নি)'));
    worker.onmessage=e=>e.data?resolve(e.data):reject(Error('Check the password and PDF (পাসওয়ার্ড ও PDF যাচাই করুন)'));
    worker.postMessage({bytes,args});
   });
  }finally{
   signal.removeEventListener('abort',abort);worker?.terminate();URL.revokeObjectURL(url);
  }
 }
 async function source(file,ask,signal){
  const raw=new Uint8Array(await file.arrayBuffer());
  if(!raw.length)throw Error('Empty file (খালি ফাইল)');
  if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
   let bytes=raw,doc,locked=false;
   try{doc=await read(raw);}
   catch(e){
    if(e.name!=='PasswordException')throw Error('Cannot read PDF (PDF পড়া যাচ্ছে না)');
    signal.throwIfAborted();
    const password=await ask('Password for '+file.name+' (ফাইলের পাসওয়ার্ড)',true);
    if(!password)throw new DOMException('Cancelled','AbortError');
    bytes=await security(raw,['--password='+password,'--decrypt'],signal);
    doc=await read(bytes);
    locked=true;
   }
   if(!doc.numPages){await doc.destroy();throw Error('No pages (পৃষ্ঠা নেই)');}
   return {file,bytes,doc,locked,count:doc.numPages};
  }
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)&&!/[.](jpe?g|png|webp)$/i.test(file.name))throw Error('Use a PDF, JPG, PNG or WebP (সঠিক ফাইল বাছুন)');
  let image;
  try{image=await createImageBitmap(file);}catch{throw Error('Cannot open this image (ছবি পড়া যাচ্ছে না)');}
  const width=image.width,height=image.height;
  image.close();
  return {file,width,height,count:1};
 }
 function canvas(w,h){
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(w));cv.height=Math.max(1,Math.round(h));
  const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  return cv;
 }
 const rotation=n=>(n%360+360)%360;
 function size(w,h,angle){return angle%180?[h,w]:[w,h];}
 function crop(page){
  const [l,r,t,b]=page.crop;
  return [page.src.width*l/100,page.src.height*t/100,page.src.width*(100-l-r)/100,page.src.height*(100-t-b)/100];
 }
 async function paint(page,max=1200,signal){
  signal?.throwIfAborted();
  if(page.src.doc){
   const pdf=await page.src.doc.getPage(page.index+1);
   const angle=rotation(pdf.rotate+page.turn);
   const box=pdf.getViewport({scale:1,rotation:angle});
   const viewport=pdf.getViewport({scale:max/Math.max(box.width,box.height),rotation:angle});
   const cv=canvas(viewport.width,viewport.height);
   const task=pdf.render({canvasContext:cv.getContext('2d'),viewport});
   const abort=()=>task.cancel();
   signal?.addEventListener('abort',abort,{once:true});
   try{await task.promise;}finally{signal?.removeEventListener('abort',abort);pdf.cleanup();}
   return cv;
  }
  const [x,y,w,h]=crop(page);
  const [vw,vh]=size(w,h,page.turn),ratio=max/Math.max(vw,vh);
  const cv=canvas(vw*ratio,vh*ratio);
  if(page.src.file){
   const image=await createImageBitmap(page.src.file);
   const ctx=cv.getContext('2d');
   ctx.translate(cv.width/2,cv.height/2);ctx.rotate(page.turn*Math.PI/180);
   ctx.drawImage(image,x,y,w,h,-w*ratio/2,-h*ratio/2,w*ratio,h*ratio);image.close();
  }
  return cv;
 }
 async function bytesOf(cv,kind='jpg',quality=.9){
  const blob=await new Promise(resolve=>cv.toBlob(resolve,kind==='png'?'image/png':'image/jpeg',quality));
  if(!blob)throw Error('Image too large (ছবি খুব বড়)');
  return new Uint8Array(await blob.arrayBuffer());
 }
 // Transparent canvas overlays preserve selectable PDF text, including on rotated pages.
 function overlay(w,h,opt,index,onMark){
  const scale=Math.min(3,2200/Math.max(w,h));
  const cv=canvas(w*scale,h*scale),c=cv.getContext('2d');
  c.clearRect(0,0,cv.width,cv.height);c.scale(scale,scale);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#15172c';
  if(opt.water){
   c.save();c.translate(w/2,h/2);c.rotate(-Math.PI/6);c.globalAlpha=.26;
   c.font='bold '+w*.12+'px sans-serif';c.fillText(opt.water,0,0,w*.94);c.restore();
  }
  const font=Math.min(opt.font,w/12,h/10),line=[opt.text,opt.date].filter(Boolean).join('   ');
  c.font=font+'px sans-serif';
  const sw=opt.signature?Math.min(w*opt.signSize,h*2):0,sh=sw*200/720;
  const tw=line?Math.min(c.measureText(line).width,w*.94):0;
  const width=Math.max(sw,tw),height=sh+(line?font*1.6:0);
  const cx=width/2+(w-width)*opt.x,top=(h-height)*opt.y;
  if(width&&height){
   // Use identical dimensions in the interactive preview and final PDF.
   const mark=document.createElement('canvas');
   mark.width=Math.ceil(width*scale);mark.height=Math.ceil(height*scale);
   const ctx=mark.getContext('2d');
   ctx.scale(mark.width/width,mark.height/height);
   ctx.font=c.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#15172c';
   if(opt.signature)ctx.drawImage(opt.signature,(width-sw)/2,0,sw,sh);
   if(line)ctx.fillText(line,width/2,sh+font*.8,w*.94);
   if(onMark)onMark(mark,width/w,height/h);
   else c.drawImage(mark,cx-width/2,top,width,height);
  }
  if(opt.numbers){c.font='bold '+Math.min(13,h/18)+'px sans-serif';c.fillText(String(index+1),w/2,h*.966);}
  return cv;
 }
 const paper={A4:[595.28,841.89],A3:[841.89,1190.55],Letter:[612,792]};
 function dims(opt,w,h){
  let [a,b]=paper[opt.paper]||[w,h];
  if((opt.orientation==='Landscape'||(opt.orientation==='Auto'&&w>h))!==(a>b))[a,b]=[b,a];
  return [a,b];
 }
 async function sheet(out,group,opt,per,signal){
  const cols=per===1?1:per===2?1:2,rows=Math.ceil(per/cols);
  const first=await paint(group[0],Math.min(2200,Math.max(1100,2600/Math.sqrt(per))),signal);
  const [w,h]=per===1&&opt.paper==='Original'&&!group[0].src.doc?size(...crop(group[0]).slice(2),group[0].turn):[595,842];
  const [pw,ph]=dims(opt,w,h),wide=pw>ph;
  const nx=wide?rows:cols,ny=wide?cols:rows;
  const margin=Math.min(opt.margin*72/25.4,pw*.35,ph*.35);
  const cw=(pw-margin*2)/nx,ch=(ph-margin*2)/ny;
  const page=out.addPage([pw,ph]);
  for(let i=0;i<group.length;i++){
   const cv=i?await paint(group[i],Math.round(2600/Math.sqrt(per)),signal):first;
   let pic=cv;
   if(opt.fit!=='Fit'||opt.mono){
    const k=Math.min(cv.width/cw,cv.height/ch);
    const tw=opt.fit==='Fit'?cv.width:cw*k,th=opt.fit==='Fit'?cv.height:ch*k;
    pic=canvas(tw,th);
    const ctx=pic.getContext('2d');if(opt.mono)ctx.filter='grayscale(1)';
    ctx.drawImage(cv,(tw-cv.width)/2,(th-cv.height)/2);
   }
   const img=await out.embedJpg(await bytesOf(pic,'jpg',opt.q));
   const ratio=Math.min(cw/img.width,ch/img.height),width=img.width*ratio,height=img.height*ratio;
   page.drawImage(img,{x:margin+(i%nx)*cw+(cw-width)/2,y:ph-margin-Math.floor(i/nx)*ch-(ch+height)/2,width,height});
   cv.width=pic.width=1;
  }
 }
 async function assemble(pages,opt,signal,progress){
  await load('write');
  const {PDFDocument,degrees}=PDFLib,out=await PDFDocument.create(),docs=new Map();
  // Group unique pages from a source into batches so shared fonts/images are copied once.
  // Duplicated pages need their own copy to keep rotations and edits independent.
  let copies=[],batchStart=0;
  for(let i=0;i<pages.length;){
   signal.throwIfAborted();
   const p=pages[i],src=p.src;
   const per=opt.mode==='print'?opt.nup:opt.per;
   if(opt.mode==='print'||(!src.doc&&opt.mode!=='edit')){
    const group=[p];
    while(group.length<per&&i+group.length<pages.length&&(opt.mode==='print'||!pages[i+group.length].src.doc))group.push(pages[i+group.length]);
    await sheet(out,group,opt,per,signal);i+=group.length;
   }else{
    let page;
    if(src.doc){
     if(!docs.has(src))docs.set(src,await PDFDocument.load(src.bytes,{updateMetadata:false}));
     if(i>=batchStart+copies.length){
      const indices=new Set();
      for(let j=i;j<pages.length&&indices.size<48;j++){
       if(pages[j].src!==src||indices.has(pages[j].index))break;
       indices.add(pages[j].index);
      }
      copies=await out.copyPages(docs.get(src),[...indices]);batchStart=i;
     }
     page=out.addPage(copies[i-batchStart]);page.setRotation(degrees(rotation(page.getRotation().angle+p.turn)));
    }else{
     const cv=await paint(p,2000,signal),img=await out.embedJpg(await bytesOf(cv));
     const k=842/Math.max(cv.width,cv.height);
     page=out.addPage([cv.width*k,cv.height*k]);
     page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()});
    }
    if(opt.mode==='edit'&&p.selected){
     const angle=page.getRotation().angle;
     const {x,y,width,height}=page.getCropBox(),[w,h]=size(width,height,angle);
     const layer=overlay(w,h,opt,i);
     const pic=await out.embedPng(await bytesOf(layer,'png'));
     page.drawImage(pic,{x:x+([90,180].includes(angle)?width:0),y:y+([180,270].includes(angle)?height:0),width:w,height:h,rotate:degrees(angle)});
     layer.width=1;
    }
    i++;
   }
   progress(i/pages.length);await pause();
  }
  signal.throwIfAborted();
  return out.save({objectsPerTick:25});
 }
 async function compress(pages,opt,signal,progress){
  await load('write');
  const presets={high:[[2600,.95],[2200,.89],[1900,.84],[1650,.79]],balanced:[[2000,.87],[1600,.78],[1250,.68],[1000,.57],[800,.48]],small:[[1300,.74],[1000,.6],[800,.47],[660,.38],[510,.3]]};
  const passes=presets[opt.quality];
  let best;
  const src=pages[0].src;
  if(!opt.gray&&src.doc&&pages.length===src.count&&pages.every((p,i)=>p.src===src&&p.index===i&&!p.turn)){
   best=src.bytes;
   if(best.length<=opt.limit)return {bytes:best,unchanged:true};
  }
  for(let k=0;k<passes.length;k++){
   const [max,q]=passes[k],result=await PDFLib.PDFDocument.create();
   for(let i=0;i<pages.length;i++){
    signal.throwIfAborted();
    const p=pages[i],cv=await paint(p,max,signal);
    if(opt.gray){
     const ctx=cv.getContext('2d');ctx.filter='grayscale(1)';ctx.drawImage(cv,0,0);
    }
    const img=await result.embedJpg(await bytesOf(cv,'jpg',q));
    let width,height;
    if(p.src.doc){
     const original=await p.src.doc.getPage(p.index+1);
     ({width,height}=original.getViewport({scale:1,rotation:rotation(original.rotate+p.turn)}));
    }
    else [width,height]=size(...crop(p).slice(2),p.turn);
    result.addPage([width,height]).drawImage(img,{x:0,y:0,width,height});
    cv.width=1;progress((k+(i+1)/pages.length)/passes.length);await pause();
   }
   const bytes=await result.save();
   if(!best||bytes.length<best.length)best=bytes;
   if(best.length<=opt.limit)break;
  }
  return {bytes:best,unchanged:best===src.bytes};
 }
 async function create(pages,opt,signal,progress){
  const pdf=opt.mode!=='convert'||opt.convert==='pdf';
  const split=opt.mode==='split'&&opt.split==='zip';
  const ext=pdf?'pdf':opt.convert;
  if(split||!pdf){
   const entries={},zip=split||pages.length>1;
   for(const [i,p] of pages.entries()){
    signal.throwIfAborted();
    const bytes=pdf?await assemble([p],opt,signal,()=>{}):await bytesOf(await paint(p,2200,signal),ext,opt.q);
    if(!zip)return {bytes,ext};
    entries['page-'+String(i+1).padStart(3,'0')+'.'+ext]=bytes;
    progress((i+1)/pages.length);await pause();
   }
   await load('zip');
   return {bytes:fflate.zipSync(entries,{level:0}),ext:'zip'};
  }
  if(opt.mode==='compress')return {...await compress(pages,opt,signal,progress),ext};
  let bytes;
  if(opt.mode==='security'&&pages[0].src.doc&&pages.length===pages[0].src.count&&pages.every((p,i)=>p.src===pages[0].src&&p.index===i&&!p.turn)){
   bytes=pages[0].src.bytes;
  }else bytes=await assemble(pages,opt,signal,progress);
  const protectedFile=opt.mode==='security'&&opt.secure==='protect';
  if(protectedFile){
   const owner=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
   bytes=await security(bytes,['--encrypt',opt.password,owner,'256','--'],signal);
  }
  return {bytes,ext,protectedFile};
 }
 return {read,source,paint,create,overlay,canvas};
})();