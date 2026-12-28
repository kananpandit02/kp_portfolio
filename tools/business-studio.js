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
 const val=id=>$(id).value.trim(),num=id=>Number($(id).value)||0;
 const toast=m=>{$('bs-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('bs-toast').textContent='';},3000);};
 const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});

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
  const n=Math.floor(Math.max(0,amount));
  if(!n)return 'Zero Rupees Only';
  const crore=Math.floor(n/10000000),lakh=Math.floor((n%10000000)/100000),thou=Math.floor((n%100000)/1000),rest=n%1000;
  const parts=[];
  if(crore)parts.push(three(crore)+' Crore');
  if(lakh)parts.push(two(lakh)+' Lakh');
  if(thou)parts.push(two(thou)+' Thousand');
  if(rest)parts.push(three(rest));
  return parts.join(' ')+' Rupees Only';
 }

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
 function renderInvoice(){
  $('pv-biz').textContent=val('inv-biz')||'Your Business Name';
  $('pv-gstin').textContent=val('inv-gstin')?'GSTIN: '+val('inv-gstin'):'';
  $('pv-no').textContent=val('inv-no')||'INV-001';
  $('pv-date').textContent=val('inv-date');
  $('pv-client').textContent=val('inv-client')||'Customer Name';
  const tb=$('pv-tbody');tb.replaceChildren();
  let sub=0,tax=0;
  items.forEach((it,idx)=>{
   const amt=it.qty*it.rate,gstAmt=amt*it.gst/100;
   sub+=amt;tax+=gstAmt;
   const tr=document.createElement('tr');
   tr.innerHTML=`<td>${idx+1}</td><td>${it.desc||'Item'}</td><td>${it.qty}</td><td>${inr(it.rate)}</td><td>${it.gst}%</td><td>${inr(amt+gstAmt)}</td>`;
   tb.append(tr);
  });
  const total=sub+tax;
  $('pv-sub').textContent=inr(sub);
  $('pv-cgst').textContent=inr(tax/2);
  $('pv-sgst').textContent=inr(tax/2);
  $('pv-total').textContent=inr(total);
  $('pv-words').textContent=inWords(Math.round(total));
 }
 $('inv-add').onclick=()=>{items.push({desc:'Item '+(items.length+1),qty:1,rate:0,gst:18});renderItems();renderInvoice();};
 for(const id of ['inv-biz','inv-gstin','inv-no','inv-date','inv-client'])$(id).addEventListener('input',renderInvoice);
 $('inv-print').onclick=()=>window.print();
 $('inv-clear').onclick=()=>{items=[{desc:'Service / Product',qty:1,rate:0,gst:18}];renderItems();renderInvoice();toast('Reset invoice.');};

 /* ===== 2. CASH NOTE COUNTER ===== */
 const DENOMS=[500,200,100,50,20,10,5,1];
 function updateCash(){
  let total=0,notes=0;
  DENOMS.forEach(d=>{const c=Math.max(0,num('note-'+d));total+=c*d;notes+=c;$('ntot-'+d).textContent=inr(c*d);});
  $('cash-total').textContent=inr(total);
  $('cash-count').textContent=`${notes} notes / coins`;
  $('cash-words').textContent=inWords(total);
 }
 DENOMS.forEach(d=>$('note-'+d).addEventListener('input',updateCash));
 $('cash-clear').onclick=()=>{DENOMS.forEach(d=>$('note-'+d).value='');updateCash();toast('Cleared note counts.');};

 /* ===== 3. CHEQUE HELPER ===== */
 function updateCheque(){
  const amt=num('chq-amt'),words=inWords(amt);
  $('chq-pv-pay').textContent=val('chq-pay')||'PAYEE NAME';
  $('chq-pv-date').textContent=val('chq-date')||new Date().toLocaleDateString('en-GB');
  $('chq-pv-amt').textContent=inr(amt);
  $('chq-pv-words').textContent=words;
 }
 for(const id of ['chq-pay','chq-date','chq-amt'])$(id).addEventListener('input',updateCheque);
 $('chq-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('chq-pv-words').textContent);toast('✓ Words copied!');}catch{}};
 $('chq-clear').onclick=()=>{$('chq-pay').value='';$('chq-amt').value='';updateCheque();};

 /* ===== 4. NOTICE POSTER ===== */
 function updateNotice(){
  $('nt-pv-head').textContent=val('nt-head')||'TO-LET';
  $('nt-pv-sub').textContent=val('nt-sub')||'Room Available for Rent';
  $('nt-pv-body').textContent=val('nt-body')||'2 BHK, Water & Electricity 24×7. Near Main Road.';
  $('nt-pv-phone').textContent=val('nt-phone')?'Contact: '+val('nt-phone'):'';
 }
 for(const id of ['nt-head','nt-sub','nt-body','nt-phone'])$(id).addEventListener('input',updateNotice);
 $('nt-print').onclick=()=>window.print();
 all('[data-nt-tpl]').forEach(b=>b.onclick=()=>{
  const [h,s,body]=b.dataset.ntTpl.split('|');
  $('nt-head').value=h;$('nt-sub').value=s;$('nt-body').value=body;updateNotice();
 });

 window.addEventListener('hashchange',openMode);
 renderItems();renderInvoice();updateCash();updateCheque();updateNotice();openMode();
})();
