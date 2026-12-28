/* Business & Bill Studio — GST Invoice, Receipt/Cash Counter, Cheque Words & Notice Poster (KP Verse). */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('biz-studio');
 const all=q=>Array.from(root.querySelectorAll(q));
 const MODES={
  invoice:['GST Invoice','GST বিল','A4 GST Tax Invoice & Quotation (বিল তৈরি)','Add items, auto CGST/SGST calculation & clean printable A4 invoice.','M4 4h16v16H4zM8 8h8M8 12h8M8 16h5'],
  receipt:['Receipt & Cash','রসিদ ও নোট','Cash Receipt & Note Counter (নোট গণনা)','Generate quick receipts and tally ₹500, ₹200, ₹100 currency notes.','M2 7h20v10H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'],
  cheque:['Cheque Helper','চেক হেল্পার','Bank Cheque & Amount in Words (কথায় টাকা)','Convert INR amounts to Lakh/Crore words for cheques & challans.','M3 5h18v14H3zM7 10h6M7 14h10'],
  notice:['Notice Poster','নোটিশ পোস্টার','TO-LET & Notice Poster Maker (পোস্টার)','Create bold printable TO-LET, Tuition, Shop & Notice flyers.','M12 3l9 4v6c0 5-4 8-9 9-5-1-9-4-9-9V7l9-4z']
 };
 const KEYS=Object.keys(MODES);
 let mode='invoice',toastTimer=0;
 let items=[{desc:'Service / Product',qty:1,rate:500,gst:18}];
 let themeC1='#4f46e5',themeC2='#7c3aed';
 let shopLogo=null,shopSign=null,shopLogoUrl='',shopSignUrl='',qrLibPromise=null,lastTotal=0;
 function ensureQrLib(){
  if(typeof window.qrcode==='function')return Promise.resolve();
  if(!qrLibPromise){
   qrLibPromise=new Promise((res,rej)=>{
    const s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
    s.async=true;s.onload=res;s.onerror=()=>{qrLibPromise=null;rej();};
    document.head.appendChild(s);
   });
  }
  return qrLibPromise;
 }
 function drawUpiQrOnCanvas(canvas,upi,name,amount,note,color){
  if(!upi||typeof window.qrcode!=='function')return false;
  const p=new URLSearchParams({pa:upi,pn:name||'Shop',cu:'INR'});
  if(amount>0)p.set('am',amount.toFixed(2));
  if(note)p.set('tn',note);
  const qr=window.qrcode(0,'M');qr.addData('upi://pay?'+p.toString());qr.make();
  const n=qr.getModuleCount(),sz=canvas.width,pad=6,cell=(sz-pad*2)/n;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sz,sz);
  ctx.fillStyle=color||'#111827';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect(pad+c*cell,pad+r*cell,Math.ceil(cell),Math.ceil(cell));
  return true;
 }
 function refreshInvoiceQr(){
  const upi=val('inv-upi'),cv=$('pv-upi-qr');
  if(!upi){cv.hidden=true;return;}
  ensureQrLib().then(()=>{
   cv.hidden=!drawUpiQrOnCanvas(cv,upi,val('inv-biz'),lastTotal,val('inv-no'),themeC1);
  }).catch(()=>{cv.hidden=true;});
 }
 const val=id=>$(id).value.trim(),num=id=>Number($(id).value)||0;
 const toast=m=>{$('bs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('bs-toast').textContent='';},3000);};
 const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
 function applyTheme(c1,c2){
  themeC1=c1;themeC2=c2;
  root.querySelectorAll('.bs-banner').forEach(el=>el.style.background=`linear-gradient(120deg,${c1},${c2})`);
  root.querySelectorAll('.bs-thead').forEach(el=>el.style.background=c1);
  root.querySelectorAll('.bs-accent-txt').forEach(el=>el.style.color=c1);
  $('nt-pv-head').style.color=c1;
  refreshInvoiceQr();
  if($('nt-sheet'))updateNotice();
 }
 all('[data-bstm]').forEach(b=>b.onclick=()=>{
  const [c1,c2]=b.dataset.bstm.split('|');applyTheme(c1,c2);toast('✓ Receipt color theme updated!');
 });

 KEYS.forEach(k=>{
  const [name,bn,,,path]=MODES[k];
  const b=document.createElement('button');b.type='button';b.dataset.mode=k;
  b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
  b.onclick=()=>{if(location.hash!=='#'+k)history.pushState(null,'','#'+k);openMode();};
  $('bs-modes').append(b);
 });

 function openMode(){
  const h=location.hash.slice(1);mode=KEYS.includes(h)?h:'invoice';
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('bs-title').textContent=MODES[mode][2];$('bs-hint').textContent=MODES[mode][3];
 }

 /* ===== Indian Number to Words ===== */
 const ONES=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
 const TENS=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 function two(n){return n<20?ONES[n]:TENS[Math.floor(n/10)]+(n%10?' '+ONES[n%10]:'');}
 function three(n){return n>=100?ONES[Math.floor(n/100)]+' Hundred'+(n%100?' '+two(n%100):''):two(n);}
 function inWords(amount){
  const total=Math.max(0,Number(amount)||0);
  const n=Math.floor(total);
  const paise=Math.round((total-n)*100);
  if(!n&&!paise)return 'Zero Rupees Only';
  const crore=Math.floor(n/10000000),lakh=Math.floor((n%10000000)/100000),thou=Math.floor((n%100000)/1000),rest=n%1000;
  const parts=[];
  if(crore)parts.push(three(crore)+' Crore');
  if(lakh)parts.push(two(lakh)+' Lakh');
  if(thou)parts.push(two(thou)+' Thousand');
  if(rest)parts.push(three(rest));
  const rs=parts.length?parts.join(' ')+' Rupees':'';
  const ps=paise?two(paise)+' Paise':'';
  return [rs,ps].filter(Boolean).join(' and ')+' Only';
 }

 /* ===== Auto Sequential Invoice & Receipt Numbering (localStorage) ===== */
 const SEQ_KEY='kp_business_seq';
 const year=new Date().getFullYear();
 function getSeqState(){try{return JSON.parse(localStorage.getItem(SEQ_KEY)||'{}');}catch{return {};}}
 function fmtSeq(prefix,n){return `${prefix}-${year}-${String(n).padStart(3,'0')}`;}
 function loadCurrentSeq(){
  const s=getSeqState();
  $('inv-no').value=fmtSeq('INV',(s.inv||0)+1);
  $('rc-no').value=fmtSeq('RCP',(s.rc||0)+1);
 }
 function bumpSeq(type){
  try{
   const s=getSeqState();
   s[type]=(s[type]||0)+1;
   localStorage.setItem(SEQ_KEY,JSON.stringify(s));
  }catch{}
 }
 loadCurrentSeq();

 /* ===== 1. GST INVOICE ===== */
 $('inv-date').valueAsDate=new Date();
 function renderItems(){
  const wrap=$('inv-items');wrap.replaceChildren();
  items.forEach((it,i)=>{
   const row=document.createElement('div');row.className='kps-fields-3';row.style.alignItems='end';
   row.innerHTML=`<label>Item<input data-i="${i}" data-k="desc" value="${it.desc.replace(/"/g,'&quot;')}"></label>
    <div class="kps-fields"><label>Qty<input type="number" min="1" data-i="${i}" data-k="qty" value="${it.qty}"></label><label>Rate ₹<input type="number" min="0" data-i="${i}" data-k="rate" value="${it.rate}"></label></div>
    <div class="kps-row" style="flex-wrap:nowrap"><label style="flex:1">GST %<select data-i="${i}" data-k="gst"><option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option></select></label><button type="button" class="kps-chip" data-rm="${i}">×</button></div>`;
   row.querySelector('select').value=String(it.gst);
   wrap.append(row);
  });
  wrap.querySelectorAll('input,select').forEach(el=>el.oninput=()=>{
   const i=Number(el.dataset.i),k=el.dataset.k;
   items[i][k]=k==='desc'?el.value:Number(el.value)||0;renderInvoice();
  });
  wrap.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{if(items.length>1){items.splice(Number(b.dataset.rm),1);renderItems();renderInvoice();}});
 }
 const shopContactLine=()=>[val('inv-biz-addr'),val('inv-biz-mob')?'Mob: '+val('inv-biz-mob'):'',val('inv-biz-email')].filter(Boolean).join('  ·  ');
 function renderInvoice(){
  $('pv-biz').textContent=val('inv-biz')||'Your Business Name';
  $('pv-biz-addr').textContent=shopContactLine();
  $('pv-gstin').textContent=val('inv-gstin')?'GSTIN: '+val('inv-gstin'):'';
  $('pv-type').textContent=val('inv-type')||'TAX INVOICE';
  $('pv-no').textContent=val('inv-no')||'INV-001';
  $('pv-date').textContent=val('inv-date');
  $('pv-client').textContent=val('inv-client')||'Customer Name';
  $('pv-client-addr').textContent=val('inv-client-addr');
  const pm=val('inv-paymode')||'Paid · Cash';
  $('pv-paymode').textContent=pm;
  $('pv-paymode').style.color=pm.includes('Due')?'#b91c1c':'#059669';
  const tb=$('pv-tbody');tb.replaceChildren();
  let sub=0,tax=0;
  items.forEach((it,idx)=>{
   const amt=it.qty*it.rate,gstAmt=amt*it.gst/100;
   sub+=amt;tax+=gstAmt;
   const tr=document.createElement('tr');
   tr.innerHTML=`<td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;color:#64748b">${idx+1}</td><td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;font-weight:650;color:#0f172a">${it.desc||'Item'}</td><td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;text-align:right">${it.qty}</td><td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;text-align:right">${inr(it.rate)}</td><td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;text-align:right">${it.gst}%</td><td style="border:none;border-bottom:1px solid #e2e8f0;padding:10px 12px;text-align:right;font-weight:750;color:#0f172a">${inr(amt+gstAmt)}</td>`;
   tb.append(tr);
  });
  const discPct=Math.max(0,Math.min(99,num('inv-disc')));
  const discAmt=sub*discPct/100;
  const total=Math.max(0,sub-discAmt+tax*(1-discPct/100));
  $('pv-sub').textContent=inr(sub);
  $('pv-disc-wrap').hidden=discAmt<=0;
  $('pv-disc').textContent='-'+inr(discAmt);
  $('pv-cgst').textContent=inr(tax*(1-discPct/100)/2);
  $('pv-sgst').textContent=inr(tax*(1-discPct/100)/2);
  $('pv-total').textContent=inr(total);
  $('pv-words').textContent=inWords(Math.round(total));
  const upi=val('inv-upi');
  lastTotal=total;
  $('pv-upi').hidden=!upi;
  $('pv-upi').textContent=upi?`Scan & Pay via UPI: ${upi}`:'';
  $('pv-upi-top').textContent=upi?`UPI: ${upi}`:'';
  refreshInvoiceQr();
  if($('nt-sheet'))updateNotice();
 }
 // Save / Load shop details (localStorage) incl. optional logo & signature
 const SHOP_KEY='kp_business_shop';
 function applyShopMedia(type,dataUrl){
  if(!dataUrl)return;
  const im=new Image();
  im.onload=()=>{
   if(type==='logo'){shopLogo=im;shopLogoUrl=dataUrl;$('pv-logo').src=dataUrl;$('pv-logo').hidden=false;$('rc-pv-logo').src=dataUrl;$('rc-pv-logo').hidden=false;}
   else{shopSign=im;shopSignUrl=dataUrl;$('pv-sign').src=dataUrl;$('pv-sign').hidden=false;}
  };
  im.src=dataUrl;
 }
 function readMediaFile(file,type){
  const r=new FileReader();
  r.onload=()=>{applyShopMedia(type,r.result);toast(`✓ ${type==='logo'?'Shop logo':'Signature'} added!`);};
  r.readAsDataURL(file);
 }
 $('inv-logo-btn').onclick=()=>$('inv-logo-in').click();
 $('inv-sign-btn').onclick=()=>$('inv-sign-in').click();
 $('inv-logo-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)readMediaFile(f,'logo');};
 $('inv-sign-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)readMediaFile(f,'sign');};
 try{
  const s=JSON.parse(localStorage.getItem(SHOP_KEY)||'{}');
  if(s.biz)$('inv-biz').value=s.biz;
  if(s.addr)$('inv-biz-addr').value=s.addr;
  if(s.mob)$('inv-biz-mob').value=s.mob;
  if(s.email)$('inv-biz-email').value=s.email;
  if(s.gstin)$('inv-gstin').value=s.gstin;
  if(s.upi)$('inv-upi').value=s.upi;
  if(s.logo)applyShopMedia('logo',s.logo);
  if(s.sign)applyShopMedia('sign',s.sign);
 }catch{}
 $('inv-save-biz').onclick=()=>{
  try{
   localStorage.setItem(SHOP_KEY,JSON.stringify({biz:val('inv-biz'),addr:val('inv-biz-addr'),mob:val('inv-biz-mob'),email:val('inv-biz-email'),gstin:val('inv-gstin'),upi:val('inv-upi'),logo:shopLogoUrl,sign:shopSignUrl}));
   toast('✓ Shop details, logo & sign saved!');
  }catch{toast('Saved text (images too large for storage).');}
 };
 $('inv-add').onclick=()=>{items.push({desc:'Item '+(items.length+1),qty:1,rate:0,gst:18});renderItems();renderInvoice();};
 for(const id of ['inv-type','inv-biz','inv-biz-addr','inv-biz-mob','inv-biz-email','inv-gstin','inv-upi','inv-disc','inv-no','inv-date','inv-client','inv-client-addr','inv-paymode'])$(id).addEventListener('input',renderInvoice);
 /* ===== Colorful Canvas -> Real PDF Exporter (uses bundled offline pdf-lib!) ===== */
 function makeA4Canvas(drawFn){
  const c=document.createElement('canvas');c.width=1240;c.height=1754; // crisp A4 ~150 DPI
  const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);
  drawFn(ctx,c.width,c.height);
  return c;
 }
 function drawInvoiceCanvas(ctx,w){
  // Executive corporate layout: crisp thin accent top bar + clean white letterhead
  const grad=ctx.createLinearGradient(0,0,w,0);grad.addColorStop(0,themeC1);grad.addColorStop(1,themeC2);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,16);
  const tx=shopLogo?176:68;
  if(shopLogo){ctx.strokeStyle='#e2e8f0';ctx.strokeRect(68,52,92,92);ctx.drawImage(shopLogo,74,58,80,80);}
  ctx.fillStyle='#0f172a';ctx.font='800 44px sans-serif';ctx.fillText(val('inv-biz')||'Your Business Name',tx,90);
  ctx.font='500 20px sans-serif';ctx.fillStyle='#475569';ctx.fillText(shopContactLine().slice(0,72),tx,124);
  ctx.font='700 19px sans-serif';ctx.fillStyle='#334155';ctx.fillText(val('inv-gstin')?'GSTIN: '+val('inv-gstin'):'',tx,154);
  ctx.textAlign='right';ctx.font='900 34px sans-serif';ctx.fillStyle=themeC1;ctx.fillText(val('inv-type')||'TAX INVOICE',w-68,90);
  ctx.font='600 21px sans-serif';ctx.fillStyle='#475569';ctx.fillText(`Invoice No: ${val('inv-no')||'INV-001'}`,w-68,124);
  ctx.fillText(`Date: ${val('inv-date')}`,w-68,154);
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(68,186);ctx.lineTo(w-68,186);ctx.stroke();

  ctx.textAlign='left';ctx.fillStyle='#f8fafc';ctx.fillRect(68,214,w-136,118);ctx.strokeStyle='#e2e8f0';ctx.strokeRect(68,214,w-136,118);
  ctx.fillStyle='#64748b';ctx.font='800 16px sans-serif';ctx.fillText('BILLED TO',92,244);
  ctx.fillStyle='#0f172a';ctx.font='800 28px sans-serif';ctx.fillText(val('inv-client')||'Customer Name',92,282);
  ctx.fillStyle='#475569';ctx.font='500 20px sans-serif';ctx.fillText(val('inv-client-addr')||'',92,314);
  ctx.textAlign='right';ctx.fillStyle='#64748b';ctx.font='800 16px sans-serif';ctx.fillText('PAYMENT STATUS',w-92,244);
  const pm2=val('inv-paymode')||'Paid · Cash';
  ctx.fillStyle=pm2.includes('Due')?'#b91c1c':'#059669';ctx.font='800 23px sans-serif';ctx.fillText(pm2,w-92,280);
  if(val('inv-upi')){ctx.fillStyle='#475569';ctx.font='600 19px sans-serif';ctx.fillText('UPI: '+val('inv-upi'),w-92,312);}
  ctx.textAlign='left';
  // Table header
  let y=375;ctx.fillStyle=themeC1;ctx.fillRect(64,y,w-128,58);
  ctx.fillStyle='#fff';ctx.font='800 22px sans-serif';
  ctx.fillText('#',86,y+37);ctx.fillText('ITEM',140,y+37);ctx.fillText('QTY',680,y+37);ctx.fillText('RATE',790,y+37);ctx.fillText('GST',930,y+37);ctx.fillText('TOTAL',1040,y+37);
  y+=58;let sub=0,tax=0;
  items.forEach((it,i)=>{
   const amt=it.qty*it.rate,gstAmt=amt*it.gst/100;sub+=amt;tax+=gstAmt;
   ctx.fillStyle=i%2?'#f8fafc':'#fff';ctx.fillRect(64,y,w-128,54);
   ctx.strokeStyle='#e2e8f0';ctx.strokeRect(64,y,w-128,54);
   ctx.fillStyle='#111827';ctx.font='600 21px sans-serif';
   ctx.fillText(String(i+1),86,y+35);ctx.fillText((it.desc||'Item').slice(0,32),140,y+35);
   ctx.fillText(String(it.qty),680,y+35);ctx.fillText(inr(it.rate),790,y+35);
   ctx.fillText(it.gst+'%',930,y+35);ctx.fillText(inr(amt+gstAmt),1030,y+35);
   y+=54;
  });
  const total=sub+tax;y+=44;
  ctx.textAlign='right';ctx.fillStyle='#334155';ctx.font='600 24px sans-serif';
  ctx.fillText(`Subtotal: ${inr(sub)}`,w-64,y);y+=38;
  ctx.fillText(`CGST: ${inr(tax/2)}  ·  SGST: ${inr(tax/2)}`,w-64,y);y+=54;
  ctx.fillStyle=themeC1;ctx.font='800 38px sans-serif';
  ctx.fillText(`Grand Total: ${inr(total)}`,w-64,y);y+=42;
  ctx.fillStyle='#475569';ctx.font='700 22px sans-serif';
  ctx.fillText(inWords(Math.round(total)),w-64,y);
  // Embed live theme-colored UPI Payment QR on the left side of the footer
  if(val('inv-upi')&&typeof window.qrcode==='function'){
   const qcv=document.createElement('canvas');qcv.width=190;qcv.height=190;
   if(drawUpiQrOnCanvas(qcv,val('inv-upi'),val('inv-biz'),total,val('inv-no'),themeC1)){
    ctx.drawImage(qcv,64,y-140,170,170);
    ctx.textAlign='left';ctx.fillStyle=themeC1;ctx.font='800 18px sans-serif';
    ctx.fillText('SCAN TO PAY',84,y+52);
   }
  }
  ctx.textAlign='left';ctx.strokeStyle='#cbd5e1';ctx.beginPath();ctx.moveTo(64,y+70);ctx.lineTo(w-64,y+70);ctx.stroke();
  ctx.fillStyle='#64748b';ctx.font='600 20px sans-serif';
  ctx.fillText('Thank you for your business!',64,y+110);
  ctx.textAlign='right';
  if(shopSign){ctx.save();ctx.globalCompositeOperation='multiply';const k=Math.min(200/shopSign.width,72/shopSign.height);ctx.drawImage(shopSign,w-64-shopSign.width*k,y+80-shopSign.height*k,shopSign.width*k,shopSign.height*k);ctx.restore();}
  ctx.fillText('Authorised Signatory',w-64,y+110);
 }
 function drawReceiptCanvas(ctx,w){
  const grad=ctx.createLinearGradient(0,0,w,200);grad.addColorStop(0,themeC1);grad.addColorStop(1,themeC2);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,200);
  const tx=shopLogo?166:64;
  if(shopLogo){ctx.fillStyle='#fff';ctx.fillRect(64,54,84,84);ctx.drawImage(shopLogo,68,58,76,76);}
  ctx.fillStyle='#fff';ctx.font='800 46px sans-serif';ctx.fillText('PAYMENT RECEIPT',tx,98);
  ctx.font='600 22px sans-serif';ctx.fillStyle='#eef2ff';ctx.fillText([val('inv-biz'),val('inv-biz-mob'),`No: ${$('rc-pv-no').textContent}`,$('rc-pv-date').textContent].filter(Boolean).join('  ·  '),tx,142);
  ctx.fillStyle='#111827';ctx.font='600 28px sans-serif';
  ctx.fillText(`Received with thanks from:  ${$('rc-pv-from').textContent}`,64,300);
  ctx.fillStyle=themeC1;ctx.font='800 44px sans-serif';
  ctx.fillText(`Amount: ${$('rc-pv-amt').textContent}`,64,380);
  ctx.fillStyle='#334155';ctx.font='700 26px sans-serif';
  ctx.fillText(`(${$('rc-pv-words').textContent})`,64,430);
  ctx.fillStyle='#111827';ctx.font='600 26px sans-serif';
  ctx.fillText(`Payment Mode: ${$('rc-pv-mode').textContent}   ·   For: ${$('rc-pv-for').textContent}`,64,510);
  ctx.strokeStyle='#cbd5e1';ctx.beginPath();ctx.moveTo(64,610);ctx.lineTo(w-64,610);ctx.stroke();
  ctx.fillStyle='#64748b';ctx.font='600 22px sans-serif';
  ctx.fillText('Generated locally · KP Verse Business Studio',64,654);
  ctx.textAlign='right';
  if(shopSign){ctx.save();ctx.globalCompositeOperation='multiply';const k=Math.min(200/shopSign.width,72/shopSign.height);ctx.drawImage(shopSign,w-64-shopSign.width*k,626-shopSign.height*k,shopSign.width*k,shopSign.height*k);ctx.restore();}
  ctx.fillText('Authorised Signature',w-64,654);
 }
 async function canvasToPdfFile(canvas,filename){
  const jpgBytes=new Uint8Array(await (await new Promise(r=>canvas.toBlob(r,'image/jpeg',.94))).arrayBuffer());
  const pdfDoc=await window.PDFLib.PDFDocument.create();
  const page=pdfDoc.addPage([595.28,841.89]); // A4 pt
  const jpg=await pdfDoc.embedJpg(jpgBytes);
  page.drawImage(jpg,{x:0,y:0,width:595.28,height:841.89});
  const pdfBytes=await pdfDoc.save();
  return new File([pdfBytes],filename,{type:'application/pdf'});
 }
 async function exportPdf(drawFn,filename,shareText,doShare){
  try{
   if(!window.PDFLib)return toast('PDF engine still loading — try again.');
   const file=await canvasToPdfFile(makeA4Canvas(drawFn),filename);
   if(doShare&&navigator.share&&navigator.canShare?.({files:[file]})){
    await navigator.share({title:filename,text:shareText,files:[file]});
    toast('✓ Shared colorful PDF!');
    return;
   }
   const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   toast(`✓ Downloaded ${filename}`);
   if(doShare)window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`,'_blank','noopener');
  }catch(e){if(e?.name!=='AbortError')toast('Could not create PDF.');}
 }

 $('inv-print').onclick=()=>window.print();
 const invSummary=()=>{
  const lines=[`*${val('inv-biz')||'Invoice'}* (${val('inv-no')||'INV-001'})`,`Date: ${val('inv-date')}`,`Bill To: ${val('inv-client')||'Customer'}`,'',...items.map((it,i)=>`${i+1}. ${it.desc} ×${it.qty} = ${inr(it.qty*it.rate*(1+it.gst/100))}`),'',`*Grand Total: ${$('pv-total').textContent}*`,$('pv-words').textContent];
  return lines.join('\n');
 };
 function openView(drawFn,title){
  const cv=makeA4Canvas(drawFn);
  $('bs-view-title').textContent=title;
  $('bs-view-img').src=cv.toDataURL('image/jpeg',.92);
  $('bs-view-dlg').showModal();
 }
 $('bs-view-close').onclick=()=>$('bs-view-dlg').close();
 $('inv-view').onclick=()=>openView(drawInvoiceCanvas,`${val('inv-type')||'TAX INVOICE'} Preview (প্রিভিউ)`);
 $('rc-view').onclick=()=>openView(drawReceiptCanvas,'Payment Receipt Preview (প্রিভিউ)');
 $('inv-pdf').onclick=async()=>{await exportPdf(drawInvoiceCanvas,`${(val('inv-no')||'invoice').replace(/[^a-z0-9_-]/gi,'-')}.pdf`,invSummary(),false);bumpSeq('inv');};
 $('inv-wa').onclick=async()=>{await exportPdf(drawInvoiceCanvas,`${(val('inv-no')||'invoice').replace(/[^a-z0-9_-]/gi,'-')}.pdf`,invSummary(),true);bumpSeq('inv');};
 if($('inv-remind'))$('inv-remind').onclick=()=>{
  const biz=val('inv-biz')||'Our Shop',cust=val('inv-client')||'Sir/Madam',no=val('inv-no')||'INV-001',tot=$('pv-total').textContent||'₹0.00',upi=val('inv-upi');
  const msg=[
   `Hello ${cust},`,
   `Gentle reminder from *${biz}* regarding Bill *${no}* (${val('inv-date')}).`,
   `Pending Amount: *${tot}*`,
   upi?`You can pay via UPI: *${upi}*`:'',
   `Kindly share the screenshot once paid. Thank you! 🙏`
  ].filter(Boolean).join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,'_blank','noopener');
  toast('💬 Payment reminder ready in WhatsApp!');
 };
 $('inv-copy').onclick=async()=>{try{await navigator.clipboard.writeText(invSummary());toast('✓ Bill summary copied!');}catch{}};
 $('inv-clear').onclick=()=>{items=[{desc:'Service / Product',qty:1,rate:0,gst:18}];loadCurrentSeq();renderItems();renderInvoice();toast('Ready for next invoice!');};

 /* ===== 2. PAYMENT RECEIPT & CASH NOTE COUNTER ===== */
 const DENOMS=[500,200,100,50,20,10,5,1];
 $('rc-pv-date').textContent=new Date().toLocaleDateString('en-GB');
 function updateReceipt(cashTotal=0){
  const amt=num('rc-amt')>0?num('rc-amt'):cashTotal;
  $('rc-pv-shop').textContent=[val('inv-biz'),val('inv-biz-mob')].filter(Boolean).join(' · ');
  $('rc-pv-no').textContent=val('rc-no')||'RCP-001';
  $('rc-pv-from').textContent=val('rc-from')||'Customer Name';
  $('rc-pv-mode').textContent=val('rc-mode')||'Cash';
  $('rc-pv-for').textContent=val('rc-for')||'Payment';
  $('rc-pv-amt').textContent=inr(amt);
  $('rc-pv-words').textContent=inWords(Math.round(amt));
 }
 function updateCash(){
  let total=0,notes=0;
  DENOMS.forEach(d=>{const c=Math.max(0,num('note-'+d));total+=c*d;notes+=c;$('ntot-'+d).textContent=inr(c*d);});
  $('cash-total').textContent=inr(total);
  $('cash-count').textContent=`${notes} notes / coins`;
  $('cash-words').textContent=inWords(total);
  updateReceipt(total);
 }
 for(const id of ['rc-no','rc-from','rc-mode','rc-for','rc-amt'])$(id).addEventListener('input',()=>updateCash());
 const rcSummary=()=>`*PAYMENT RECEIPT* (${$('rc-pv-no').textContent})\nDate: ${$('rc-pv-date').textContent}\nReceived From: ${$('rc-pv-from').textContent}\nAmount: *${$('rc-pv-amt').textContent}*\n(${$('rc-pv-words').textContent})\nMode: ${$('rc-pv-mode').textContent}\nFor: ${$('rc-pv-for').textContent}`;
 $('rc-print').onclick=()=>window.print();
 $('rc-pdf').onclick=async()=>{await exportPdf(drawReceiptCanvas,`${($('rc-pv-no').textContent||'receipt').replace(/[^a-z0-9_-]/gi,'-')}.pdf`,rcSummary(),false);bumpSeq('rc');};
 $('rc-wa').onclick=async()=>{await exportPdf(drawReceiptCanvas,`${($('rc-pv-no').textContent||'receipt').replace(/[^a-z0-9_-]/gi,'-')}.pdf`,rcSummary(),true);bumpSeq('rc');};
 DENOMS.forEach(d=>$('note-'+d).addEventListener('input',updateCash));
 $('cash-copy').onclick=async()=>{
  const lines=['*CASH NOTE TALLY*','----------------'];
  let total=0;
  DENOMS.forEach(d=>{const c=Math.max(0,num('note-'+d));if(c){total+=c*d;lines.push(`₹${d} × ${c} = ${inr(c*d)}`);}});
  lines.push('----------------',`*Total: ${inr(total)}*`,inWords(total));
  try{await navigator.clipboard.writeText(lines.join('\n'));toast('✓ Cash tally copied!');}catch{}
 };
 $('cash-clear').onclick=()=>{DENOMS.forEach(d=>$('note-'+d).value='');$('rc-amt').value='';updateCash();toast('Cleared note counts.');};

 /* ===== 3. CHEQUE HELPER ===== */
 function updateCheque(){
  const amt=num('chq-amt'),words=inWords(amt);
  $('chq-pv-pay').textContent=val('chq-pay')||'PAYEE NAME';
  $('chq-pv-date').textContent=val('chq-date')||new Date().toLocaleDateString('en-GB');
  $('chq-pv-amt').textContent=inr(amt);
  $('chq-pv-words').textContent=words;
  $('chq-ac-mark').hidden=!$('chq-acpayee').checked;
 }
 $('chq-acpayee').onchange=updateCheque;
 for(const id of ['chq-pay','chq-date','chq-amt'])$(id).addEventListener('input',updateCheque);
 $('chq-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('chq-pv-words').textContent);toast('✓ Words copied!');}catch{}};
 $('chq-clear').onclick=()=>{$('chq-pay').value='';$('chq-amt').value='';updateCheque();};

 /* ===== 4. NOTICE POSTER ===== */
 function updateNotice(){
  const style=val('nt-style')||'frame';
  const accent=style==='alert'?'#b91c1c':themeC1;
  $('nt-pv-head').textContent=val('nt-head')||'TO-LET';
  $('nt-pv-head').style.color=style==='banner'?'#fff':accent;
  $('nt-pv-head').style.background=style==='banner'?`linear-gradient(120deg,${themeC1},${themeC2})`:'transparent';
  $('nt-pv-head').style.padding=style==='banner'?'22px 14px':'0';
  $('nt-pv-head').style.borderRadius=style==='banner'?'12px':'0';
  $('nt-sheet').style.borderColor=accent;
  $('nt-pv-sub').textContent=val('nt-sub')||'';
  $('nt-pv-body').textContent=val('nt-body')||'';
  $('nt-pv-addr').textContent=val('nt-addr')?'📍 '+val('nt-addr'):'';
  $('nt-pv-phone').textContent=val('nt-phone')?'📞 '+val('nt-phone'):'';
 }
 for(const id of ['nt-head','nt-sub','nt-body','nt-addr','nt-phone','nt-style'])$(id).addEventListener('input',updateNotice);
 $('nt-print').onclick=()=>window.print();
 function renderNoticeCanvas(){
  const style=val('nt-style')||'frame';
  const accent=style==='alert'?'#b91c1c':themeC1,accent2=style==='alert'?'#ef4444':themeC2;
  const c=document.createElement('canvas');c.width=1080;c.height=1080;
  const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,1080,1080);g.addColorStop(0,accent);g.addColorStop(1,accent2);
  ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080);
  ctx.fillStyle='#fff';ctx.fillRect(52,52,976,976);
  ctx.strokeStyle=accent;ctx.lineWidth=12;ctx.strokeRect(72,72,936,936);
  ctx.textAlign='center';
  if(style==='banner'){
   ctx.fillStyle=g;ctx.fillRect(72,72,936,290);
   ctx.fillStyle='#fff';ctx.font='900 108px sans-serif';ctx.fillText(val('nt-head')||'TO-LET',540,260);
  }else{
   ctx.fillStyle=accent;ctx.font='900 118px sans-serif';ctx.fillText(val('nt-head')||'TO-LET',540,300);
  }
  ctx.fillStyle='#0f172a';ctx.font='800 50px sans-serif';ctx.fillText(val('nt-sub')||'',540,455);
  ctx.fillStyle='#334155';ctx.font='600 36px sans-serif';
  const words=(val('nt-body')||'').split(/\s+/);let line='',y=560;
  for(const w of words){const test=(line+' '+w).trim();if(ctx.measureText(test).width>820){ctx.fillText(line,540,y);line=w;y+=52;}else line=test;}
  if(line)ctx.fillText(line,540,y);
  if(val('nt-addr')){ctx.fillStyle='#475569';ctx.font='700 32px sans-serif';ctx.fillText(val('nt-addr'),540,805);}
  if(val('nt-phone')){ctx.fillStyle=accent;ctx.font='900 56px sans-serif';ctx.fillText('Call: '+val('nt-phone'),540,910);}
  return c;
 }
 $('nt-png').onclick=()=>{
  renderNoticeCanvas().toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='notice-poster.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('✓ Poster PNG downloaded!');},'image/png');
 };
 $('nt-wa').onclick=()=>{
  renderNoticeCanvas().toBlob(async b=>{
   if(!b)return;
   const file=new File([b],'notice-poster.png',{type:'image/png'});
   if(navigator.share&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:val('nt-head')||'Notice'});return;}catch{}}
   const txt=`*${val('nt-head')||'NOTICE'}*\n${val('nt-sub')}\n${val('nt-body')}\n${val('nt-phone')?'Call: '+val('nt-phone'):''}`;
   window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`,'_blank','noopener');
  },'image/png');
 };
 all('[data-nt-tpl]').forEach(b=>b.onclick=()=>{
  const [h,s,body]=b.dataset.ntTpl.split('|');
  $('nt-head').value=h;$('nt-sub').value=s;$('nt-body').value=body;updateNotice();
 });

 window.addEventListener('hashchange',openMode);
 renderItems();renderInvoice();updateCash();updateCheque();updateNotice();openMode();
})();
