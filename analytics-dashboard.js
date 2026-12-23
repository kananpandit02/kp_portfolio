(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const root=document.documentElement;
 try{root.dataset.kpTheme=localStorage.getItem('kp-verse-theme')==='dark'?'dark':'light';}catch{}
 $('ka-theme').addEventListener('click',()=>{root.dataset.kpTheme=root.dataset.kpTheme==='dark'?'light':'dark';try{localStorage.setItem('kp-verse-theme',root.dataset.kpTheme);}catch{}});
 let token='',report=null,pending=false,requestVersion=0;
 const metrics={visitors:'Unique browsers',views:'Page views',business:'Business page views',resume:'Resume link clicks',kai:'KAI opens',enquiries:'Confirmed enquiry submissions',new:'New browsers',returning:'Returning browsers'};
 const labels={index:'Home','case-studies':'Applied Work'};
 function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
 function count(n){return Number.isSafeInteger(n)&&n>=0?n.toLocaleString('en-IN'):'Unavailable';}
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
  $('ka-report').hidden=false;$('ka-login').hidden=true;
 }
 function lock(message='Dashboard locked.'){
  requestVersion++;token='';report=null;pending=false;
  $('ka-token').value='';$('ka-login').hidden=false;$('ka-report').hidden=true;$('ka-unlock').disabled=false;$('ka-refresh').disabled=false;$('ka-range').disabled=false;$('ka-export').disabled=false;
  document.querySelector('.ka-metrics').replaceChildren();['daily','pages','devices','sources','countries'].forEach(k=>$('ka-'+k).replaceChildren());$('ka-since').textContent='';$('ka-status').textContent=message;
 }
 async function load(){
  if(pending||!token)return;pending=true;const version=++requestVersion;
  $('ka-unlock').disabled=true;$('ka-refresh').disabled=true;$('ka-range').disabled=true;$('ka-export').disabled=true;$('ka-status').textContent='Loading analytics…';
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch('/api/analytics/admin',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({days:Number($('ka-range').value)}),signal:controller.signal});
   if(version!==requestVersion)return;
   if(r.status===401){lock('Access denied. Check your token.');return;}
   if(!r.ok)throw Error();
   const data=await r.json();if(version!==requestVersion)return;
   if(!data.totals||!Number.isFinite(Date.parse(data.since))||!['daily','pages','devices','sources','countries'].every(k=>Array.isArray(data[k])))throw Error();
   report=data;render(data);$('ka-token').value='';$('ka-status').textContent='Analytics updated.';
  }catch{if(version===requestVersion){lock('Analytics unavailable. Check configuration or try again later.');}}
  finally{clearTimeout(timer);if(version===requestVersion){pending=false;$('ka-unlock').disabled=false;$('ka-refresh').disabled=false;$('ka-range').disabled=false;$('ka-export').disabled=false;}}
 }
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
