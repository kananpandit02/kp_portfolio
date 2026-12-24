(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const root=document.documentElement;
 try{root.dataset.kpTheme=localStorage.getItem('kp-verse-theme')==='dark'?'dark':'light';}catch{}
 $('ka-theme').addEventListener('click',()=>{root.dataset.kpTheme=root.dataset.kpTheme==='dark'?'light':'dark';try{localStorage.setItem('kp-verse-theme',root.dataset.kpTheme);}catch{}});
 let token='',report=null,pending=false,requestVersion=0;
 const metrics={visitors:'Unique browsers',views:'Page views',business:'Business page views',resume:'Resume link clicks',kai:'KAI opens',enquiries:'Confirmed enquiry submissions',new:'New browsers',returning:'Returning browsers'};
 const labels={index:'Home','case-studies':'Applied Work'};
 const MESSAGE_STATUSES=['new','read','replied','archived'];
 const ENQUIRY_STATUSES=['new','replied','won','closed'];
 function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
 function count(n){return Number.isSafeInteger(n)&&n>=0?n.toLocaleString('en-IN'):'Unavailable';}
 function fmtDate(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}):'';}
 function setBadge(id,value){const b=$(id);if(!b)return;if(Number.isSafeInteger(value)&&value>0){b.textContent=String(value);b.hidden=false;}else{b.hidden=true;}}
 function bars(id,rows){
  const target=$(id);target.replaceChildren();const valid=rows.filter(r=>typeof r.label==='string'&&Number.isSafeInteger(r.count)&&r.count>=0);
  if(!valid.length){target.append(el('p','No tracked activity in this period.'));return;}
  const max=Math.max(1,...valid.map(r=>r.count));
  valid.forEach(r=>{const bar=el('div',undefined,'ka-bar'),line=el('div'),track=el('div',undefined,'ka-track'),fill=el('span');
   line.append(el('span',labels[r.label]||r.label),el('strong',count(r.count)));fill.style.width=(r.count/max*100)+'%';track.append(fill);bar.append(line,track);target.append(bar);});
 }
 function render(data){
  const cards=document.querySelector('.ka-metrics');cards.replaceChildren();
  Object.entries(metrics).forEach(([key,label])=>{const c=el('article',undefined,'ka-card ka-metric');c.append(el('span',label),el('strong',count(data.totals[key])));cards.append(c);});
  $('ka-since').textContent='Tracking started: '+new Date(data.since).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'});
  const table=el('table'),header=el('thead'),tr=el('tr');
  ['Date','Unique browsers','Page views'].forEach(t=>tr.append(el('th',t)));header.append(tr);table.append(header);
  const body=el('tbody');data.daily.forEach(r=>{const row=el('tr');row.append(el('td',r.day),el('td',count(r.visitors)),el('td',count(r.views)));body.append(row);});table.append(body);$('ka-daily').replaceChildren(table);
  ['pages','devices','sources','countries'].forEach(k=>bars('ka-'+k,data[k]));
  if(data.ownerSummary){
   setBadge('ka-badge-messages',data.ownerSummary.new_messages);
   setBadge('ka-badge-enquiries',data.ownerSummary.new_enquiries);
   setBadge('ka-badge-waitlist',data.ownerSummary.waitlist_count);
   setBadge('ka-badge-rag',data.ownerSummary.rag_sources);
   const up=data.ownerSummary.kai_up,down=data.ownerSummary.kai_down;
   if(Number.isSafeInteger(up)&&Number.isSafeInteger(down)){
    $('ka-since').textContent+=' · KAI Feedback: 👍 '+count(up)+' · 👎 '+count(down);
   }
  }
  $('ka-report').hidden=false;$('ka-login').hidden=true;
 }
 function showTab(name){
  document.querySelectorAll('[data-ka-tab]').forEach(btn=>{
   const active=btn.dataset.kaTab===name;
   btn.classList.toggle('is-active',active);btn.setAttribute('aria-pressed',String(active));
  });
  ['visitors','messages','enquiries','waitlist','rag'].forEach(k=>{const p=$('ka-panel-'+k);if(p)p.hidden=k!==name;});
  if(token&&name!=='visitors')loadRecords(name);
 }
 async function updateStatus(table,id,status,select){
  if(!token)return;select.disabled=true;
  try{
   const r=await fetch('/api/admin/records',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action:'updateStatus',table,id,status})});
   if(r.status===401){lock('Access denied. Check your token.');return;}
   if(!r.ok)throw Error();
   $('ka-status').textContent='Status updated to "'+status+'".';
  }catch{$('ka-status').textContent='Could not update status.';}
  finally{select.disabled=false;}
 }
 function statusSelect(table,id,current,options){
  const sel=el('select');options.forEach(v=>{const o=el('option',v);o.value=v;if(v===current)o.selected=true;sel.append(o);});
  sel.setAttribute('aria-label','Status');
  sel.addEventListener('change',()=>updateStatus(table,id,sel.value,sel));
  return sel;
 }
 async function loadRecords(table){
  if(!token)return;
  const target=table==='messages'?$('ka-messages-list'):table==='enquiries'?$('ka-enquiries-list'):table==='waitlist'?$('ka-waitlist-list'):$('ka-rag-list');
  if(!target)return;
  target.replaceChildren(el('p','Loading…'));
  try{
   const r=await fetch('/api/admin/records',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action:'list',table})});
   if(r.status===401){lock('Access denied. Check your token.');return;}
   if(!r.ok)throw Error();
   const data=await r.json();
   const rows=Array.isArray(data.rows)?data.rows:[];
   if(table==='waitlist'){
    setBadge('ka-badge-waitlist',rows.length);
    if(!rows.length){target.replaceChildren(el('p','No waitlist signups yet.'));return;}
    const tbl=el('table'),thead=el('thead'),hr=el('tr');
    ['Product','Email','Note','Joined'].forEach(t=>hr.append(el('th',t)));thead.append(hr);tbl.append(thead);
    const tb=el('tbody');rows.forEach(item=>{const tr=el('tr');tr.append(el('td',item.product_slug),el('td',item.email),el('td',item.note||'—'),el('td',fmtDate(item.created_at)));tb.append(tr);});tbl.append(tb);target.replaceChildren(tbl);
    return;
   }
   if(table==='rag'){
    $('ka-rag-summary').textContent='Total live chunks in Neon pgvector: '+count(data.totalChunks)+' across '+count(rows.length)+' sources.';
    setBadge('ka-badge-rag',rows.length);
    if(!rows.length){target.replaceChildren(el('p','No synced RAG sources yet.'));return;}
    const tbl=el('table'),thead=el('thead'),hr=el('tr');
    ['Source','Type','Chunks','Updated'].forEach(t=>hr.append(el('th',t)));thead.append(hr);tbl.append(thead);
    const tb=el('tbody');rows.forEach(item=>{const tr=el('tr');tr.append(el('td',item.url||item.source_id),el('td',item.source_type),el('td',count(item.chunk_count)),el('td',fmtDate(item.updated_at)));tb.append(tr);});tbl.append(tb);target.replaceChildren(tbl);
    return;
   }
   if(!rows.length){target.replaceChildren(el('p','No records yet.'));return;}
   const wrap=el('div',undefined,'ka-records');
   rows.forEach(item=>{
    const card=el('article',undefined,'ka-record'),head=el('div',undefined,'ka-record-head'),titleWrap=el('div');
    if(table==='messages'){
     titleWrap.append(el('strong',item.name));
     const meta=el('div',undefined,'ka-record-meta');
     meta.append(el('span',item.email),el('span',item.phone),el('span',fmtDate(item.created_at)),el('span',item.email_sent?'Email sent':'Email pending',item.email_sent?'ka-chip ok':'ka-chip'));
     titleWrap.append(meta);head.append(titleWrap,statusSelect('messages',item.id,item.status,MESSAGE_STATUSES));
     card.append(head,el('p',item.message,'ka-record-body'));
    }else{
     titleWrap.append(el('strong',item.title+' · '+item.reference));
     const meta=el('div',undefined,'ka-record-meta');
     meta.append(el('span',item.name),el('span',item.email),item.phone?el('span',item.phone):el('span',''),el('span',item.source+' · '+item.client_type),el('span',item.budget+' · '+item.timeline),el('span',fmtDate(item.created_at)),el('span',item.email_sent?'Email sent':'Email pending',item.email_sent?'ka-chip ok':'ka-chip'));
     titleWrap.append(meta);head.append(titleWrap,statusSelect('enquiries',item.id,item.status,ENQUIRY_STATUSES));
     const svc=el('div',undefined,'ka-record-meta');
     (Array.isArray(item.services)?item.services:[]).forEach(s=>svc.append(el('span',s,'ka-chip')));
     card.append(head,svc,el('p',item.requirements,'ka-record-body'));
    }
    wrap.append(card);
   });
   target.replaceChildren(wrap);
  }catch{target.replaceChildren(el('p','Could not load records right now.'));}
 }
 function lock(message='Hub locked.'){
  requestVersion++;token='';report=null;pending=false;
  $('ka-token').value='';$('ka-login').hidden=false;$('ka-report').hidden=true;$('ka-unlock').disabled=false;$('ka-refresh').disabled=false;$('ka-range').disabled=false;$('ka-export').disabled=false;
  document.querySelector('.ka-metrics').replaceChildren();['daily','pages','devices','sources','countries'].forEach(k=>$('ka-'+k).replaceChildren());
  ['ka-messages-list','ka-enquiries-list','ka-waitlist-list','ka-rag-list'].forEach(id=>{const n=$(id);if(n)n.replaceChildren();});
  ['ka-badge-messages','ka-badge-enquiries','ka-badge-waitlist','ka-badge-rag'].forEach(id=>setBadge(id,0));
  $('ka-since').textContent='';$('ka-status').textContent=message;showTab('visitors');
 }
 async function load(){
  if(pending||!token)return;pending=true;const version=++requestVersion;
  $('ka-unlock').disabled=true;$('ka-refresh').disabled=true;$('ka-range').disabled=true;$('ka-export').disabled=true;$('ka-status').textContent='Loading Owner Hub…';
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch('/api/analytics/admin',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({days:Number($('ka-range').value)}),signal:controller.signal});
   if(version!==requestVersion)return;
   if(r.status===401){lock('Access denied. Check your token.');return;}
   if(!r.ok)throw Error();
   const data=await r.json();if(version!==requestVersion)return;
   if(!data.totals||!Number.isFinite(Date.parse(data.since))||!['daily','pages','devices','sources','countries'].every(k=>Array.isArray(data[k])))throw Error();
   report=data;render(data);$('ka-token').value='';$('ka-status').textContent='Owner Hub synced with Neon.';
  }catch{if(version===requestVersion){lock('Owner Hub unavailable. Check configuration or try again later.');}}
  finally{clearTimeout(timer);if(version===requestVersion){pending=false;$('ka-unlock').disabled=false;$('ka-refresh').disabled=false;$('ka-range').disabled=false;$('ka-export').disabled=false;}}
 }
 document.querySelectorAll('[data-ka-tab]').forEach(btn=>btn.addEventListener('click',()=>showTab(btn.dataset.kaTab)));
 document.querySelectorAll('[data-ka-reload]').forEach(btn=>btn.addEventListener('click',()=>loadRecords(btn.dataset.kaReload)));
 $('ka-login').addEventListener('submit',e=>{e.preventDefault();token=$('ka-token').value.trim();if(token.length>=32)load();});
 $('ka-refresh').addEventListener('click',load);$('ka-range').addEventListener('change',load);$('ka-lock').addEventListener('click',()=>lock());
 $('ka-export').addEventListener('click',()=>{
  if(!report)return;const rows=[['Category','Label','Value'],...Object.entries(metrics).map(([key,label])=>['Summary',label,report.totals[key]])];
  report.daily.forEach(d=>{rows.push(['Daily visitors',d.day,d.visitors],['Daily page views',d.day,d.views]);});
  ['pages','devices','sources','countries'].forEach(k=>report[k].forEach(r=>rows.push([k,r.label,r.count])));
  const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(cell).join(',')).join('\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='kp-verse-analytics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 window.addEventListener('pagehide',()=>lock());
})();
