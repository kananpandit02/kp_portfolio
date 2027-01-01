/* Pro Visual PDF Editor — Click-to-Replace Text (auto font & BG match), Whiteout, Redact, Highlight, Pen, Stamps & Signature. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('pdf-editor');
 const all=q=>Array.from(root.querySelectorAll(q));
 const cv=$('pe-canvas'),ctx=cv.getContext('2d');

 let pdfDoc=null,sourceName='edited-document',pageCount=1,curPage=0,zoom=1;
 let tool='edittext',baseFrames=[],textBoxes=[],pageItems=[],past=[],future=[];
 let drag=null,hoverBox=null,selectedItem=null,toastTimer=0;
 const toast=m=>{$('pe-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('pe-toast').textContent='';},3200);};
 const todayStr=()=>{const d=new Date();return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;};
 const fontStack=k=>k==='serif'?'Georgia,"Times New Roman",Times,serif':k==='mono'?'"Courier New",Courier,monospace':'"DM Sans","Noto Sans Bengali",Arial,sans-serif';
 const guessFont=name=>{
  const n=String(name||'').toLowerCase().replace(/sans[-\s]?serif/g,'sansonly');
  if(/courier|mono|consolas|menlo|code|lucide|fixed|inconsolata|dejavusansmono/.test(n))return 'mono';
  if(/helvetica|arial|calibri|roboto|inter|verdana|tahoma|segoe|opensans|open sans|lato|poppins|noto sans|sansonly/.test(n))return 'sans';
  if(/times|serif|georgia|garamond|cambria|palatino|baskerville|book|century|minion|roman|tmr|tiro/.test(n))return 'serif';
  return 'sans';
 };
 const toHex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');

 if(window.pdfjsLib)window.pdfjsLib.GlobalWorkerOptions.workerSrc='./pdf-assets/pdf.worker.js';

 function items(){if(!pageItems[curPage])pageItems[curPage]=[];return pageItems[curPage];}
 function snapshot(){
  past.push(JSON.stringify(pageItems.map(list=>(list||[]).map(x=>x.type==='img'?{...x,imgObj:undefined}:x))));
  if(past.length>30)past.shift();
  future=[];
 }
 function restoreJson(str){
  const parsed=JSON.parse(str);
  const imgMap=new Map();
  pageItems.flat().forEach(x=>{if(x?.type==='img'&&x.imgObj)imgMap.set(x.id,x.imgObj);});
  pageItems=parsed.map(list=>(list||[]).map(x=>x.type==='img'?{...x,imgObj:imgMap.get(x.id)}:x));
  paint();
 }

 function sampleBgColor(frame,nx,ny,nw,nh){
  try{
   const c=frame.canvas,cx=c.getContext('2d');
   const pts=[
    [Math.max(0,Math.round(nx*c.width)-4),Math.max(0,Math.round(ny*c.height)-3)],
    [Math.min(c.width-1,Math.round((nx+nw)*c.width)+4),Math.max(0,Math.round(ny*c.height)-3)],
    [Math.max(0,Math.round(nx*c.width)-4),Math.min(c.height-1,Math.round((ny+nh)*c.height)+3)]
   ];
   let rs=0,gs=0,bs=0;
   for(const [px,py] of pts){const d=cx.getImageData(px,py,1,1).data;rs+=d[0];gs+=d[1];bs+=d[2];}
   return toHex(rs/pts.length,gs/pts.length,bs/pts.length);
  }catch{return '#ffffff';}
 }

 function sampleInkColor(frame,nx,ny,nw,nh,bgHex){
  try{
   const br=parseInt(bgHex.slice(1,3),16),bg=parseInt(bgHex.slice(3,5),16),bb=parseInt(bgHex.slice(5,7),16);
   const c=frame.canvas,cx=c.getContext('2d');
   const x0=Math.max(0,Math.floor(nx*c.width)),y0=Math.max(0,Math.floor(ny*c.height));
   const rw=Math.max(1,Math.min(c.width-x0,Math.ceil(nw*c.width)));
   const rh=Math.max(1,Math.min(c.height-y0,Math.ceil(nh*c.height)));
   const data=cx.getImageData(x0,y0,rw,rh).data;
   const step=Math.max(1,Math.floor((rw*rh)/1200));
   const samples=[];
   for(let i=0;i<data.length;i+=4*step){
    const r=data[i],g=data[i+1],b=data[i+2];
    const dist=Math.hypot(r-br,g-bg,b-bb);
    if(dist>28)samples.push([dist,r,g,b]);
   }
   if(!samples.length)return '#111827';
   samples.sort((a,b)=>b[0]-a[0]);
   const top=samples.slice(0,Math.max(3,Math.floor(samples.length*0.25)));
   let rs=0,gs=0,bs=0;
   for(const [,r,g,b] of top){rs+=r;gs+=g;bs+=b;}
   return toHex(rs/top.length,gs/top.length,bs/top.length);
  }catch{return '#111827';}
 }

 function openTextModal({title='Edit Text',text='',font='sans',size=20,color='#111827',bg='#ffffff',bold=false,showBg=true}){
  const dlg=$('pe-edit-dlg');
  if(dlg.open)return Promise.resolve(null);
  return new Promise(resolve=>{
   $('pe-dlg-title').textContent=title;
   $('pe-dlg-text').value=text;
   $('pe-dlg-font').value=font;
   $('pe-dlg-size').value=Math.round(size);
   $('pe-dlg-color').value=color;
   $('pe-dlg-bg').value=bg;
   $('pe-dlg-bold').checked=bold;
   $('pe-dlg-bg-wrap').hidden=!showBg;
   dlg.returnValue='cancel';
   let done=false;
   const finish=val=>{if(done)return;done=true;resolve(val);};
   $('pe-dlg-cancel').onclick=()=>{dlg.returnValue='cancel';dlg.close('cancel');};
   $('pe-dlg-ok').onclick=e=>{
    e.preventDefault();
    dlg.returnValue='ok';
    dlg.close('ok');
   };
   $('pe-dlg-text').onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('pe-dlg-ok').click();}
    else if(e.key==='Escape'){e.preventDefault();$('pe-dlg-cancel').click();}
   };
   dlg.onclose=()=>{
    if(dlg.returnValue==='ok'){
     finish({
      text:$('pe-dlg-text').value,
      font:$('pe-dlg-font').value,
      size:Math.max(8,Math.min(96,Number($('pe-dlg-size').value)||20)),
      color:$('pe-dlg-color').value,
      bg:$('pe-dlg-bg').value,
      bold:$('pe-dlg-bold').checked
     });
    }else finish(null);
   };
   dlg.showModal();
   $('pe-dlg-text').focus();
   $('pe-dlg-text').select();
  });
 }

 function setTool(t){
  tool=t;hoverBox=null;if(t!=='select')selectedItem=null;
  all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===t)));
  cv.style.cursor=t==='select'?'grab':t==='text'||t==='edittext'?'text':'crosshair';
  paint();
 }
 all('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));

 async function loadFile(file){
  if(!file)return;
  sourceName=(file.name||'document').replace(/\.[^.]+$/,'');
  baseFrames=[];textBoxes=[];pageItems=[];past=[];future=[];curPage=0;zoom=1;hoverBox=null;
  try{
   if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
    if(!window.pdfjsLib)return toast('PDF engine not loaded. Refresh page.');
    const buf=await file.arrayBuffer();
    pdfDoc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;
    pageCount=pdfDoc.numPages;
    for(let i=0;i<pageCount;i++){baseFrames[i]=null;textBoxes[i]=[];pageItems[i]=[];}
    await renderBasePage(0);
    setTool('edittext');
    toast(`✓ Loaded ${pageCount} page(s)! Click any text to edit/replace it.`);
   }else if(/^image\//.test(file.type)){
    pdfDoc=null;pageCount=1;
    const url=URL.createObjectURL(file);
    const img=new Image();img.src=url;await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    c.getContext('2d').drawImage(img,0,0);
    URL.revokeObjectURL(url);
    baseFrames[0]={canvas:c,ptW:595.28,ptH:595.28*c.height/Math.max(1,c.width)};
    textBoxes[0]=[];pageItems[0]=[];
    setTool('whiteout');
    toast('✓ Image loaded! Use Whiteout + Add Text or Signature.');
   }else return toast('Please choose a PDF, JPG, PNG or WebP file.');
   $('pe-drop').hidden=true;$('pe-workspace').hidden=false;
   updateNav();paint();
  }catch(err){toast('Could not open file: '+(err.message||'Invalid file'));}
 }

 async function renderBasePage(idx){
  if(baseFrames[idx])return baseFrames[idx];
  const page=await pdfDoc.getPage(idx+1);
  const baseVp=page.getViewport({scale:1});
  const targetScale=Math.min(2.2,Math.max(1.5,1400/Math.max(1,baseVp.width)));
  const vp=page.getViewport({scale:targetScale});
  const c=document.createElement('canvas');
  c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  baseFrames[idx]={canvas:c,ptW:baseVp.width,ptH:baseVp.height};

  // Extract clickable text boxes via pdf.js getTextContent() for Click-to-Replace!
  try{
   const tc=await page.getTextContent();
   const styles=tc.styles||{};
   const boxes=[];
   for(const it of tc.items){
    const s=String(it.str||'');
    if(!s.trim())continue;
    const tx=window.pdfjsLib.Util.transform(vp.transform,it.transform);
    const fontH=Math.hypot(tx[2],tx[3])||Math.abs(tx[0])||14;
    const bx=tx[4]/vp.width;
    const by=(tx[5]-fontH)/vp.height;
    const bw=Math.max(0.015,(it.width*targetScale)/vp.width);
    const bh=(fontH*1.2)/vp.height;
    const st=styles[it.fontName]||{};
    let realName='';
    try{
     if(page.commonObjs?.has?.(it.fontName)){
      realName=page.commonObjs.get(it.fontName)?.name||'';
     }
    }catch{}
    const meta=(realName+' '+(st.fontFamily||'')+' '+(it.fontName||'')).trim();
    const fam=guessFont(meta);
    const bold=/bold|black|heavy|demi|semi|700|800|900|-b\b|bd\b/i.test(meta);
    const normSize=Math.max(9,Math.min(90,Math.round(fontH*(900/vp.width))));
    boxes.push({str:s,x:bx,y:Math.max(0,by),w:bw,h:bh,font:fam,size:normSize,bold});
   }
   textBoxes[idx]=boxes;
  }catch{textBoxes[idx]=[];}
  return baseFrames[idx];
 }

 function drawItem(c,it,w,h){
  c.save();
  if(it.type==='whiteout'){
   c.fillStyle=it.bg||'#ffffff';c.fillRect(it.x*w,it.y*h,it.w*w,it.h*h);
  }else if(it.type==='blackout'){
   c.fillStyle='#111111';c.fillRect(it.x*w,it.y*h,it.w*w,it.h*h);
  }else if(it.type==='highlight'){
   c.fillStyle=it.color?it.color+'66':'#fde04770';c.fillRect(it.x*w,it.y*h,it.w*w,it.h*h);
  }else if(it.type==='pen'&&it.pts?.length>1){
   c.strokeStyle=it.color||'#dc2626';c.lineWidth=Math.max(2,(it.size||4)*(w/900));
   c.lineCap='round';c.lineJoin='round';
   c.beginPath();c.moveTo(it.pts[0][0]*w,it.pts[0][1]*h);
   for(let i=1;i<it.pts.length;i++)c.lineTo(it.pts[i][0]*w,it.pts[i][1]*h);
   c.stroke();
  }else if(it.type==='text'){
   const fs=Math.max(9,Math.round((it.size||20)*(w/900)));
   c.fillStyle=it.color||'#111827';
   c.font=`${it.bold?'700':'500'} ${fs}px ${fontStack(it.font)}`;
   c.textBaseline='top';
   String(it.text||'').split('\n').forEach((ln,i)=>c.fillText(ln,it.x*w,it.y*h+i*fs*1.25));
  }else if(it.type==='stamp'){
   const fs=Math.max(12,Math.round((it.size||24)*(w/900)));
   c.font=`800 ${fs}px "Space Grotesk",sans-serif`;
   const tw=c.measureText(it.text).width;
   const padX=fs*0.55,padY=fs*0.32;
   const bx=it.x*w,by=it.y*h,bw=tw+padX*2,bh=fs+padY*2;
   c.strokeStyle=it.color||'#1e3a8a';c.lineWidth=Math.max(2,fs*0.1);
   c.fillStyle='#ffffffcc';c.fillRect(bx,by,bw,bh);c.strokeRect(bx,by,bw,bh);
   c.fillStyle=it.color||'#1e3a8a';c.textBaseline='top';c.fillText(it.text,bx+padX,by+padY);
  }else if(it.type==='img'&&it.imgObj){
   const ix=it.x*w,iy=it.y*h,iw=it.w*w,ih=it.h*h;
   const rot=(it.rot||0)*Math.PI/180;
   if(rot){
    const cx=ix+iw/2,cy=iy+ih/2;
    c.translate(cx,cy);c.rotate(rot);c.drawImage(it.imgObj,-iw/2,-ih/2,iw,ih);
   }else{
    c.drawImage(it.imgObj,ix,iy,iw,ih);
   }
  }
  c.restore();
 }

 function paint(){
  const frame=baseFrames[curPage];if(!frame)return;
  const maxShow=Math.min(920,Math.max(160,($('pe-workspace').clientWidth||900)-36));
  const stageHeight=parseFloat(getComputedStyle(cv.parentElement).maxHeight);
  const fitHeight=matchMedia('(max-width: 820px)').matches && stageHeight>20
   ? (stageHeight-20)*frame.canvas.width/frame.canvas.height : maxShow;
  const dw=Math.max(1,Math.round(Math.min(maxShow,fitHeight)*zoom));
  const dh=Math.round(dw*frame.canvas.height/Math.max(1,frame.canvas.width));
  if(cv.width!==dw||cv.height!==dh){cv.width=dw;cv.height=dh;}
  ctx.drawImage(frame.canvas,0,0,dw,dh);
  for(const it of items())drawItem(ctx,it,dw,dh);
  if(drag&&drag.preview)drawItem(ctx,drag.preview,dw,dh);
  if(tool==='select'&&selectedItem){
   const box=selectedItem.type==='text'||selectedItem.type==='stamp'?{x:selectedItem.x,y:selectedItem.y,...measureTextNorm(selectedItem)}:selectedItem;
   if(box.w&&box.h){
    const bx=box.x*dw,by=box.y*dh,bw=box.w*dw,bh=box.h*dh;
    const cx=bx+bw/2,cy=by+bh/2;
    const rot=selectedItem.type==='img'?((selectedItem.rot||0)*Math.PI/180):0;
    ctx.save();
    if(rot){ctx.translate(cx,cy);ctx.rotate(rot);ctx.translate(-cx,-cy);}
    ctx.strokeStyle='#4f46e5';ctx.lineWidth=2;ctx.setLineDash([5,4]);
    ctx.strokeRect(bx-3,by-3,bw+6,bh+6);
    if(selectedItem.type==='img'){
     // Smooth Mobile-Friendly Rotate Handle (top center stem + circular knob)
     const rx=cx,ry=by-34;
     ctx.setLineDash([]);
     ctx.beginPath();ctx.moveTo(cx,by-3);ctx.lineTo(rx,ry+12);ctx.strokeStyle='#4f46e5';ctx.lineWidth=2;ctx.stroke();
     ctx.beginPath();ctx.arc(rx,ry,13,0,Math.PI*2);ctx.fillStyle='#4f46e5';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
     ctx.fillStyle='#fff';ctx.font='700 14px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↻',rx,ry+0.5);
     // Corner Resize Handle (bottom right)
     ctx.beginPath();ctx.arc(bx+bw+3,by+bh+3,10,0,Math.PI*2);ctx.fillStyle='#0ea5e9';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.restore();
    if(drag&&drag.kind==='rotate'&&selectedItem.type==='img'){
     const deg=Math.round(selectedItem.rot||0);
     ctx.save();
     ctx.font='700 12px system-ui,sans-serif';
     const lbl=(deg>0?'+':'')+deg+'°';
     const tw=ctx.measureText(lbl).width+16;
     const px=Math.max(8,Math.min(dw-tw-8,cx-tw/2)),py=Math.max(8,by-68);
     ctx.fillStyle='#0f172a';ctx.beginPath();ctx.roundRect(px,py,tw,24,12);ctx.fill();
     ctx.fillStyle='#fde047';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,px+tw/2,py+12);
     ctx.restore();
    }
   }
  }
  if(tool==='edittext'&&hoverBox){
   ctx.save();
   ctx.strokeStyle='#6d28d9';ctx.lineWidth=1.8;ctx.setLineDash([4,3]);
   ctx.fillStyle='#a78bfa28';
   ctx.fillRect(hoverBox.x*dw-2,hoverBox.y*dh-2,hoverBox.w*dw+4,hoverBox.h*dh+4);
   ctx.strokeRect(hoverBox.x*dw-2,hoverBox.y*dh-2,hoverBox.w*dw+4,hoverBox.h*dh+4);
   ctx.restore();
  }
 }

 const ptNorm=e=>{
  const r=cv.getBoundingClientRect();
  return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
 };
 function findTextBox(x,y){
  const list=textBoxes[curPage]||[];
  for(let i=list.length-1;i>=0;i--){
   const b=list[i];
   if(x>=b.x-0.005&&x<=b.x+b.w+0.005&&y>=b.y-0.004&&y<=b.y+b.h+0.004)return b;
  }
  return null;
 }
 function measureTextNorm(it){
  const w=cv.width||900,h=cv.height||1200;
  const fs=Math.max(9,Math.round((it.size||20)*(w/900)));
  ctx.save();
  ctx.font=`${it.type==='stamp'?'800':(it.bold?'700':'500')} ${fs}px ${it.type==='stamp'?'"Space Grotesk",sans-serif':fontStack(it.font)}`;
  const lines=String(it.text||'').split('\n');
  let maxW=0;
  for(const ln of lines)maxW=Math.max(maxW,ctx.measureText(ln).width);
  ctx.restore();
  const padX=it.type==='stamp'?fs*1.1:8,padY=it.type==='stamp'?fs*0.64:4;
  return {w:Math.max(0.04,(maxW+padX)/w),h:Math.max(0.025,(lines.length*fs*1.25+padY)/h)};
 }
 function imgHandlesHit(it,x,y){
  if(!it||it.type!=='img')return '';
  const dw=cv.width||1,dh=cv.height||1;
  const cx=(it.x+it.w/2)*dw,cy=(it.y+it.h/2)*dh;
  const px=x*dw,py=y*dh;
  const rad=(it.rot||0)*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
  // Rotate handle point (top center, 34px above box)
  const rlx=0,rly=-(it.h*dh/2+34);
  const rx=cx+rlx*cos-rly*sin,ry=cy+rlx*sin+rly*cos;
  if(Math.hypot(px-rx,py-ry)<=28)return 'rotate';
  // Bottom-right resize handle
  const sx=it.w*dw/2+3,sy=it.h*dh/2+3;
  const hx=cx+sx*cos-sy*sin,hy=cy+sx*sin+sy*cos;
  if(Math.hypot(px-hx,py-hy)<=24)return 'resize';
  return '';
 }
 function hitTest(x,y){
  const list=items();
  for(let i=list.length-1;i>=0;i--){
   const it=list[i];
   if(it.type==='img'){
    const dw=cv.width||1,dh=cv.height||1;
    const cx=(it.x+it.w/2)*dw,cy=(it.y+it.h/2)*dh;
    const rad=-(it.rot||0)*Math.PI/180,dx=x*dw-cx,dy=y*dh-cy;
    const lx=dx*Math.cos(rad)-dy*Math.sin(rad),ly=dx*Math.sin(rad)+dy*Math.cos(rad);
    if(Math.abs(lx)<=it.w*dw/2+6&&Math.abs(ly)<=it.h*dh/2+6)return it;
   }else if(it.type==='whiteout'||it.type==='blackout'||it.type==='highlight'){
    if(x>=it.x&&x<=it.x+it.w&&y>=it.y&&y<=it.y+it.h)return it;
   }else if(it.type==='text'||it.type==='stamp'){
    const m=measureTextNorm(it);
    if(x>=it.x-0.01&&x<=it.x+m.w+0.01&&y>=it.y-0.01&&y<=it.y+m.h+0.01)return it;
   }
  }
  return null;
 }
 function findAddedText(x,y){
  const list=items();
  for(let i=list.length-1;i>=0;i--){
   const it=list[i];
   if(it.type!=='text')continue;
   const m=measureTextNorm(it);
   if(x>=it.x-0.01&&x<=it.x+m.w+0.01&&y>=it.y-0.01&&y<=it.y+m.h+0.01)return it;
  }
  return null;
 }

 cv.onpointerdown=async e=>{
  const frame=baseFrames[curPage];if(!frame)return;
  const [x,y]=ptNorm(e);

  if(tool==='edittext'){
   // 1) First check if user clicked an ALREADY-added/edited text item → re-edit it in place!
   const existing=findAddedText(x,y);
   if(existing){
    const res=await openTextModal({
     title:'Edit Text (আবার বদলান)',
     text:existing.text,font:existing.font||'sans',size:existing.size||20,color:existing.color||'#111827',bg:$('pe-bg').value,bold:!!existing.bold,showBg:false
    });
    if(!res)return;
    snapshot();
    if(!res.text.trim()){
     const idx=items().indexOf(existing);if(idx>=0)items().splice(idx,1);
    }else{
     existing.text=res.text;existing.font=res.font;existing.size=res.size;existing.color=res.color;existing.bold=res.bold;
    }
    paint();toast('✓ Text updated!');
    return;
   }
   // 2) Otherwise check original PDF text box → replace seamlessly!
   const box=findTextBox(x,y);
   if(!box){
    toast('No editable text here (scan PDF? Use Whiteout + Add Text).');
    return;
   }
   const bg=sampleBgColor(frame,box.x,box.y,box.w,box.h);
   const ink=sampleInkColor(frame,box.x,box.y,box.w,box.h,bg);
   const res=await openTextModal({
    title:'Replace PDF Text (লেখা বদলান)',
    text:box.str,font:box.font,size:box.size,color:ink,bg,bold:box.bold,showBg:true
   });
   if(!res)return;
   snapshot();
   // Seamless auto-cover old text with sampled background color + drop matched new text
   items().push({type:'whiteout',x:Math.max(0,box.x-0.003),y:Math.max(0,box.y-0.002),w:box.w+0.008,h:box.h+0.004,bg:res.bg});
   if(res.text.trim()){
    items().push({type:'text',x:box.x,y:box.y+0.001,text:res.text,font:res.font,color:res.color,size:res.size,bold:res.bold});
   }
   hoverBox=null;paint();toast('✓ Text replaced! Click again to re-edit or ↖ Move to nudge.');
   return;
  }
  if(tool==='select'){
   if(selectedItem&&selectedItem.type==='img'){
    const hKind=imgHandlesHit(selectedItem,x,y);
    if(hKind==='rotate'){
     snapshot();
     const dw=cv.width||1,dh=cv.height||1;
     const cx=(selectedItem.x+selectedItem.w/2)*dw,cy=(selectedItem.y+selectedItem.h/2)*dh;
     const startAng=Math.atan2(y*dh-cy,x*dw-cx)*180/Math.PI;
     drag={kind:'rotate',item:selectedItem,cx,cy,startAng,baseRot:selectedItem.rot||0};
     cv.style.touchAction='none';
     cv.setPointerCapture(e.pointerId);
     paint();return;
    }
    if(hKind==='resize'){
     snapshot();
     const aspect=selectedItem.h/Math.max(0.001,selectedItem.w);
     drag={kind:'resize',item:selectedItem,sx:x,sy:y,bw:selectedItem.w,bh:selectedItem.h,aspect};
     cv.style.touchAction='none';
     cv.setPointerCapture(e.pointerId);
     paint();return;
    }
   }
   const hit=hitTest(x,y);
   selectedItem=hit||null;
   if(hit){snapshot();drag={kind:'move',item:hit,ox:x-hit.x,oy:y-hit.y};cv.style.touchAction='none';cv.setPointerCapture(e.pointerId);toast(hit.type==='img'?'Drag to move · ↻ top knob to rotate · corner to resize':'Selected — drag to move or press Delete to remove.');}
   paint();
   return;
  }
  if(tool==='text'){
   const preset=$('pe-text-in').value.trim();
   let res;
   if(preset){
    res={text:preset,font:$('pe-font').value,size:Number($('pe-size').value)||20,color:$('pe-color').value,bold:$('pe-bold').checked};
    $('pe-text-in').value='';
   }else{
    res=await openTextModal({
     title:'Add New Text (নতুন লেখা)',
     text:'',font:$('pe-font').value,size:Number($('pe-size').value)||20,color:$('pe-color').value,bold:$('pe-bold').checked,showBg:false
    });
   }
   if(!res||!res.text.trim())return;
   snapshot();
   items().push({type:'text',x,y,text:res.text,font:res.font,color:res.color,size:res.size,bold:res.bold});
   paint();toast('✓ Text added! Click again to add more.');return;
  }
  if(tool==='pen'){
   snapshot();
   const it={type:'pen',color:$('pe-color').value,size:Math.max(2,Math.round((Number($('pe-size').value)||14)/4)),pts:[[x,y]]};
   items().push(it);drag={kind:'pen',item:it};cv.setPointerCapture(e.pointerId);paint();return;
  }
  if(tool==='whiteout'||tool==='blackout'||tool==='highlight'){
   snapshot();
   const p={type:tool,x,y,w:0,h:0};
   if(tool==='whiteout')p.bg=$('pe-bg').value;
   if(tool==='highlight')p.color='#fde047';
   drag={kind:'box',type:tool,sx:x,sy:y,preview:p};
   cv.setPointerCapture(e.pointerId);
  }
 };
 cv.onpointermove=e=>{
  const [x,y]=ptNorm(e);
  if(tool==='edittext'&&!drag){
   const b=findTextBox(x,y);
   if(b!==hoverBox){hoverBox=b;cv.style.cursor=b?'pointer':'default';paint();}
   return;
  }
  if(!drag)return;
  if(drag.kind==='rotate'){
   const dw=cv.width||1,dh=cv.height||1;
   const ang=Math.atan2(y*dh-drag.cy,x*dw-drag.cx)*180/Math.PI;
   let rot=drag.baseRot+(ang-drag.startAng);
   while(rot>180)rot-=360;while(rot<=-180)rot+=360;
   // Gentle ±4° magnetic snap to 0°, ±90°, 180° for perfectly straight signatures
   for(const s of [0,90,-90,180,-180]){if(Math.abs(rot-s)<=4){rot=s;break;}}
   drag.item.rot=Math.round(rot*2)/2;
   paint();
  }else if(drag.kind==='resize'){
   const dx=x-drag.sx;
   const nw=Math.max(0.05,Math.min(0.95,drag.bw+dx));
   const nh=Math.max(0.02,nw*drag.aspect);
   drag.item.w=nw;drag.item.h=nh;
   paint();
  }else if(drag.kind==='move'){
   drag.item.x=Math.max(0,Math.min(0.96,x-drag.ox));
   drag.item.y=Math.max(0,Math.min(0.96,y-drag.oy));
   paint();
  }else if(drag.kind==='pen'){
   drag.item.pts.push([x,y]);paint();
  }else if(drag.kind==='box'){
   drag.preview={...drag.preview,x:Math.min(x,drag.sx),y:Math.min(y,drag.sy),w:Math.abs(x-drag.sx),h:Math.abs(y-drag.sy)};
   paint();
  }
 };
 cv.onpointerup=()=>{
  cv.style.touchAction='';
  if(!drag)return;
  if(drag.kind==='box'&&drag.preview.w>0.008&&drag.preview.h>0.008)items().push(drag.preview);
  drag=null;paint();
 };

 $('pe-stamp-sel').onchange=()=>{
  const v=$('pe-stamp-sel').value;$('pe-stamp-sel').value='';
  if(!v||!baseFrames[curPage])return;
  snapshot();
  const text=v==='__TODAY__'?`Date: ${todayStr()}`:v;
  items().push({type:'stamp',x:0.55,y:0.78,text,color:v==='PAID'?'#059669':v==='CONFIDENTIAL'?'#dc2626':'#1e3a8a',size:24});
  setTool('select');paint();toast(`✓ Added "${text}" — drag to move anywhere!`);
 };

 $('pe-add-img').onclick=()=>$('pe-img-input').click();
 $('pe-img-input').onchange=e=>{
  const f=e.target.files?.[0];e.target.value='';
  if(!f||!baseFrames[curPage])return;
  const r=new FileReader();
  r.onload=()=>{
   const im=new Image();
   im.onload=()=>{
    snapshot();
    const ar=im.naturalHeight/Math.max(1,im.naturalWidth);
    const w=0.26,h=w*ar*baseFrames[curPage].canvas.width/Math.max(1,baseFrames[curPage].canvas.height);
    items().push({type:'img',id:Date.now()+Math.random(),imgObj:im,x:0.58,y:0.72,w,h});
    setTool('select');paint();toast('✓ Image/Signature added — drag to move!');
   };
   im.src=r.result;
  };
  r.readAsDataURL(f);
 };

 function updateNav(){
  $('pe-page-info').textContent=`Page ${curPage+1} / ${pageCount}`;
  $('pe-prev').disabled=curPage<=0;
  $('pe-next').disabled=curPage>=pageCount-1;
  $('pe-zoom-lbl').textContent=`${Math.round(zoom*100)}%`;
 }
 $('pe-prev').onclick=async()=>{if(curPage>0){curPage--;hoverBox=null;await renderBasePage(curPage);updateNav();paint();}};
 $('pe-next').onclick=async()=>{if(curPage<pageCount-1){curPage++;hoverBox=null;await renderBasePage(curPage);updateNav();paint();}};
 window.addEventListener('resize',()=>{if(!$('pe-workspace').hidden)paint();});
 $('pe-zoom-in').onclick=()=>{zoom=Math.min(2.2,zoom+0.15);updateNav();paint();};
 $('pe-zoom-out').onclick=()=>{zoom=Math.max(0.55,zoom-0.15);updateNav();paint();};

 $('pe-undo').onclick=()=>{if(!past.length)return;future.push(JSON.stringify(pageItems.map(l=>(l||[]).map(x=>x.type==='img'?{...x,imgObj:undefined}:x))));restoreJson(past.pop());};
 $('pe-redo').onclick=()=>{if(!future.length)return;past.push(JSON.stringify(pageItems.map(l=>(l||[]).map(x=>x.type==='img'?{...x,imgObj:undefined}:x))));restoreJson(future.pop());};
 $('pe-clear-page').onclick=()=>{if(!items().length)return;snapshot();pageItems[curPage]=[];paint();toast('Page cleared (can Undo)');};
 $('pe-new').onclick=()=>{pdfDoc=null;baseFrames=[];textBoxes=[];pageItems=[];past=[];future=[];hoverBox=null;$('pe-workspace').hidden=true;$('pe-drop').hidden=false;};

 async function buildEditedPdfBlob(){
  const btn=$('pe-export'),orig=btn.textContent;
  btn.disabled=true;btn.textContent='Saving PDF…';
  try{
   const doc=await window.PDFLib.PDFDocument.create();
   for(let i=0;i<pageCount;i++){
    const frame=pdfDoc?await renderBasePage(i):baseFrames[i];
    const out=document.createElement('canvas');
    out.width=frame.canvas.width;out.height=frame.canvas.height;
    const octx=out.getContext('2d');
    octx.drawImage(frame.canvas,0,0);
    for(const it of (pageItems[i]||[]))drawItem(octx,it,out.width,out.height);
    const jpg=await new Promise(r=>out.toBlob(r,'image/jpeg',0.93));
    const img=await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
    const page=doc.addPage([frame.ptW,frame.ptH]);
    page.drawImage(img,{x:0,y:0,width:frame.ptW,height:frame.ptH});
   }
   const bytes=await doc.save();
   return new Blob([bytes],{type:'application/pdf'});
  }finally{btn.disabled=false;btn.textContent=orig;}
 }
 $('pe-export').onclick=async()=>{
  try{
   const blob=await buildEditedPdfBlob();
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);
   a.download=`${sourceName}-edited.pdf`;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   toast('✓ Edited PDF downloaded!');
  }catch(err){toast('Export failed: '+(err.message||'Try again'));}
 };
 $('pe-print').onclick=async()=>{
  try{const blob=await buildEditedPdfBlob();window.open(URL.createObjectURL(blob),'_blank','noopener');}catch{}
 };

 $('pe-choose').onclick=()=>$('pe-file').click();
 $('pe-file').onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(f)loadFile(f);};
 const drop=$('pe-drop');
 drop.onclick=e=>{if(!e.target.closest('button'))$('pe-file').click();};
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag');};
 drop.ondragleave=()=>drop.classList.remove('drag');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');const f=e.dataTransfer.files?.[0];if(f)loadFile(f);};

 window.addEventListener('keydown',e=>{
  if($('pe-workspace').hidden||$('pe-edit-dlg').open)return;
  if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('pe-undo').click();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();$('pe-redo').click();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('pe-export').click();}
  else if((e.key==='Delete'||e.key==='Backspace')&&selectedItem){
   e.preventDefault();
   const idx=items().indexOf(selectedItem);
   if(idx>=0){snapshot();items().splice(idx,1);selectedItem=null;paint();toast('Item deleted (Ctrl+Z to undo)');}
  }else if(e.key==='Escape'&&selectedItem){selectedItem=null;paint();}
 });
})();
