/* Math Studio — Interactive Graph Plotter, Scientific Calculator, Equation Solver, 2x2 Matrix, Stats & Unit Converter. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('math-studio');
 const all=q=>Array.from(root.querySelectorAll(q));
 const MODES={
  graph:['Graph','গ্রাফ','Interactive Graph Plotter (গ্রাফ ও সমীকরণ)','Plot up to 3 curves, shade definite integrals, spot roots/intercepts & save PNG.','M3 19l5-10 4 6 4-9 5 13M3 19h18'],
  sci:['Scientific','সায়েন্টিফিক','Scientific Calculator (সায়েন্টিফিক)','Fast, touch-friendly calculator with DEG/RAD, auto-close brackets & history.','M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2'],
  solver:['Solver','সমীকরণ','Quadratic & Linear Equation Solver','Instant step-by-step roots, discriminant Δ, vertex & 2×2 system solver.','M4 17l6-10 4 7 6-10'],
  matrix:['Matrix','ম্যাট্রিক্স','2×2 Matrix Calculator','Compute Determinant, Inverse, Transpose, A+B, A−B and A×B instantly.','M5 4H3v16h2M19 4h2v16h-2M8 9h2M14 9h2M8 15h2M14 15h2'],
  stats:['Stats','পরিসংখ্যান','Statistics & Live Bar Chart','Mean, Median, Mode, Sum, Range, Variance, Std Dev with live SVG chart.','M4 20V10M10 20V4M16 20v-7M22 20H2'],
  convert:['Units','একক','Quick Unit Converter','Convert Length, Weight, Temperature, Speed & Data instantaneously.','M4 7h16M16 3l4 4-4 4M20 17H4M8 13l-4 4 4 4']
 };
 const KEYS=Object.keys(MODES);
 let mode='graph',toastTimer=0;
 const toast=m=>{$('ms-toast').textContent=m||'';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('ms-toast').textContent='';},2800);};
 const fmt=(n,d=4)=>Number.isFinite(n)?String(Math.round(n*Math.pow(10,d))/Math.pow(10,d)):'—';

 KEYS.forEach(k=>{
  const [name,bn,,,path]=MODES[k];
  const b=document.createElement('button');b.type='button';b.dataset.mode=k;
  b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>${name}<span>${bn}</span>`;
  b.onclick=()=>{if(location.hash!=='#'+k)history.pushState(null,'','#'+k);openMode();};
  $('ms-modes').append(b);
 });

 function openMode(){
  const h=location.hash==='#units'?'convert':location.hash.slice(1);mode=KEYS.includes(h)?h:'graph';
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  all('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==mode);
  $('ms-title').textContent=MODES[mode][2];$('ms-hint').textContent=MODES[mode][3];
  if(mode==='graph')drawGraph();
  if(mode==='stats')updateStats();
  if(mode==='solver'){solveQuad();solveLin();}
  if(mode==='matrix')runMat('det');
 }

 /* ===== 1. GRAPH PLOTTER ===== */
 const cv=$('mg-cv'),gMsg=$('mg-msg'),gCoord=$('mg-coord');
 let grRange=10,grCx=0,grCy=0,grHover=null,grDrag=null;
 function compileFn(expr){
  const s=String(expr||'').trim().replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi');
  if(!s)return null;
  if(!/^[0-9xX+\-*/^().\s,a-zA-Z]+$/.test(s))throw new Error('bad');
  const js=s.replace(/\^/g,'**').replace(/\bpi\b/gi,'Math.PI').replace(/\be\b/g,'Math.E')
   .replace(/\bsin\(/gi,'Math.sin(').replace(/\bcos\(/gi,'Math.cos(').replace(/\btan\(/gi,'Math.tan(')
   .replace(/\bsqrt\(/gi,'Math.sqrt(').replace(/\babs\(/gi,'Math.abs(').replace(/\blog\(/gi,'Math.log10(')
   .replace(/\bln\(/gi,'Math.log(').replace(/\bexp\(/gi,'Math.exp(')
   .replace(/(\d)(x)/gi,'$1*$2').replace(/\bX\b/g,'x');
  return new Function('x',`"use strict";return (${js});`);
 }
 function drawGraph(){
  if(!cv)return;
  const ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  const xMin=grCx-grRange,xMax=grCx+grRange,ySpan=grRange*(H/W),yMin=grCy-ySpan,yMax=grCy+ySpan;
  const toX=x=>(x-xMin)/(xMax-xMin)*W,toY=y=>H-(y-yMin)/(yMax-yMin)*H;
  const rawStep=grRange/5,pow=Math.pow(10,Math.floor(Math.log10(rawStep)));
  const step=rawStep/pow>5?pow*5:rawStep/pow>2?pow*2:pow;
  ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;ctx.beginPath();
  for(let x=Math.ceil(xMin/step)*step;x<=xMax;x+=step){const px=toX(x);ctx.moveTo(px,0);ctx.lineTo(px,H);}
  for(let y=Math.ceil(yMin/step)*step;y<=yMax;y+=step){const py=toY(y);ctx.moveTo(0,py);ctx.lineTo(W,py);}
  ctx.stroke();
  ctx.strokeStyle='#334155';ctx.lineWidth=2;ctx.beginPath();
  const ox=toX(0),oy=toY(0);
  if(ox>=0&&ox<=W){ctx.moveTo(ox,0);ctx.lineTo(ox,H);}
  if(oy>=0&&oy<=H){ctx.moveTo(0,oy);ctx.lineTo(W,oy);}
  ctx.stroke();
  ctx.fillStyle='#475569';ctx.font='600 11px system-ui,sans-serif';
  for(let x=Math.ceil(xMin/step)*step;x<=xMax;x+=step){if(Math.abs(x)<1e-9)continue;ctx.fillText(fmt(x,2),toX(x)+3,Math.min(H-6,Math.max(14,oy+14)));}
  for(let y=Math.ceil(yMin/step)*step;y<=yMax;y+=step){if(Math.abs(y)<1e-9)continue;ctx.fillText(fmt(y,2),Math.min(W-34,Math.max(4,ox+5)),toY(y)-4);}
  const doShade=!!$('mg-shade')?.checked,doPts=!!$('mg-pts')?.checked;
  $('mg-area').textContent='';
  const eqs=[[$('mg-eq1').value,'#4f46e5'],[$('mg-eq2').value,'#e11d48'],[$('mg-eq3').value,'#059669']];
  const fns=[],errs=[];
  eqs.forEach(([expr,col],idx)=>{
   if(!expr.trim())return;
   try{
    const fn=compileFn(expr);fns.push([fn,col]);
    if(idx===0&&doShade){
     let a=Number($('mg-a').value)||0,b=Number($('mg-b').value)||0;
     if(a>b){const t=a;a=b;b=t;}
     const steps=320,dx=(b-a)/steps;let sum=0;
     ctx.fillStyle='#4f46e533';ctx.beginPath();ctx.moveTo(toX(a),toY(0));
     for(let i=0;i<=steps;i++){
      const x=a+i*dx;let y=0;try{const v=fn(x);if(Number.isFinite(v))y=v;}catch{}
      sum+=i>0&&i<steps?y:y*0.5;ctx.lineTo(toX(x),toY(y));
     }
     ctx.lineTo(toX(b),toY(0));ctx.closePath();ctx.fill();
     $('mg-area').textContent=`∫ y₁ dx ≈ ${(sum*dx).toFixed(4)}`;
    }
    ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();
    let started=false,prevY=null,prevVal=null,prevX=null;const roots=[];
    for(let i=0;i<=W*2;i++){
     const x=xMin+(i/(W*2))*(xMax-xMin);let y=NaN;try{y=fn(x);}catch{}
     if(typeof y!=='number'||!Number.isFinite(y)||Math.abs(y-yMin)>ySpan*8){started=false;prevY=null;prevVal=null;continue;}
     if(doPts&&prevVal!==null&&prevVal*y<=0&&Math.abs(y-prevVal)<ySpan*2&&roots.length<12){
      const rx=prevX+(-prevVal/(y-prevVal||1))*(x-prevX);if(Math.abs(rx)>1e-4)roots.push(rx);
     }
     const px=toX(x),py=toY(y);
     if(prevY!==null&&Math.abs(py-prevY)>H*0.9)started=false;
     if(!started){ctx.moveTo(px,py);started=true;}else ctx.lineTo(px,py);
     prevY=py;prevVal=y;prevX=x;
    }
    ctx.stroke();
    if(doPts){
     try{const y0=fn(0);if(Number.isFinite(y0)&&y0>=yMin&&y0<=yMax){ctx.fillStyle='#fff';ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(toX(0),toY(y0),5,0,Math.PI*2);ctx.fill();ctx.stroke();}}catch{}
     roots.forEach(rx=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(toX(rx),toY(0),4.5,0,Math.PI*2);ctx.fill();});
    }
   }catch{errs.push(`y${idx+1}`);}
  });
  gMsg.textContent=errs.length?`Check syntax in: ${errs.join(', ')}`:'Scroll wheel to zoom · Supports + - * / ^ sin cos tan sqrt abs log ln exp pi e';
  if(grHover){
   const hx=xMin+(grHover.px/W)*(xMax-xMin);
   ctx.strokeStyle='#94a3b8';ctx.lineWidth=1;ctx.setLineDash([4,4]);
   ctx.beginPath();ctx.moveTo(grHover.px,0);ctx.lineTo(grHover.px,H);ctx.stroke();ctx.setLineDash([]);
   const parts=[`x=${hx.toFixed(2)}`];
   fns.forEach(([fn,col],idx)=>{try{const y=fn(hx);if(Number.isFinite(y)){const py=toY(y);if(py>=0&&py<=H){ctx.fillStyle=col;ctx.beginPath();ctx.arc(grHover.px,py,5,0,Math.PI*2);ctx.fill();}parts.push(`y${idx+1}=${y.toFixed(2)}`);}}catch{}});
   gCoord.textContent=parts.join('  ·  ');
  }
 }
 ['mg-eq1','mg-eq2','mg-eq3','mg-shade','mg-a','mg-b','mg-pts'].forEach(id=>{$(id).addEventListener('input',drawGraph);$(id).addEventListener('change',drawGraph);});
 all('[data-mg]').forEach(b=>b.onclick=()=>{$('mg-eq1').value=b.dataset.mg;drawGraph();});
 $('mg-zin').onclick=()=>{grRange=Math.max(1,grRange*0.65);drawGraph();};
 $('mg-zout').onclick=()=>{grRange=Math.min(200,grRange*1.5);drawGraph();};
 $('mg-rst').onclick=()=>{grRange=10;grCx=0;grCy=0;grHover=null;gCoord.textContent='Drag to pan · Hover for (x, y)';drawGraph();};
 $('mg-dl').onclick=()=>cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='math-studio-graph.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('✓ Graph PNG saved!');},'image/png');
 cv.addEventListener('wheel',e=>{e.preventDefault();grRange=Math.max(1,Math.min(200,grRange*(e.deltaY>0?1.18:0.85)));drawGraph();},{passive:false});
 cv.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;grDrag={x:e.clientX,y:e.clientY,cx:grCx,cy:grCy};cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointerup',()=>{grDrag=null;});
 cv.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect();
  if(grDrag){grCx=grDrag.cx-(e.clientX-grDrag.x)/r.width*(grRange*2);grCy=grDrag.cy+(e.clientY-grDrag.y)/r.height*(grRange*2*(cv.height/cv.width));drawGraph();return;}
  grHover={px:(e.clientX-r.left)/r.width*cv.width};drawGraph();
 });
 cv.addEventListener('pointerleave',()=>{grDrag=null;grHover=null;gCoord.textContent='Drag to pan · Hover for (x, y)';drawGraph();});

 /* ===== 2. SCIENTIFIC CALCULATOR ===== */
 let scDeg=true,scHist=[];
 const fact=n=>{n=Math.floor(n);if(n<0||n>170)return NaN;let r=1;for(let i=2;i<=n;i++)r*=i;return r;};
 function calcSci(save=false){
  try{
   let cleaned=$('sc-in').value.trim().replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi');
   if(!cleaned){$('sc-ans').textContent='= 0';return;}
   if(!/^[0-9+\-*/^().!%\s,a-z]+$/i.test(cleaned))throw 1;
   const o=(cleaned.match(/\(/g)||[]).length,c=(cleaned.match(/\)/g)||[]).length;
   if(o>c)cleaned+=')'.repeat(o-c);
   const js=cleaned.replace(/(\d+(?:\.\d+)?)!/g,'fact($1)').replace(/(\d+(?:\.\d+)?)%/g,'($1/100)').replace(/\^/g,'**')
    .replace(/\bpi\b/gi,'Math.PI').replace(/\be\b/g,'Math.E').replace(/\bsqrt\(/gi,'Math.sqrt(')
    .replace(/\blog\(/gi,'Math.log10(').replace(/\bln\(/gi,'Math.log(')
    .replace(/\bsin\(/gi,scDeg?'_sin(':'Math.sin(').replace(/\bcos\(/gi,scDeg?'_cos(':'Math.cos(').replace(/\btan\(/gi,scDeg?'_tan(':'Math.tan(');
   const v=new Function('fact','_sin','_cos','_tan',`"use strict";return (${js});`)(fact,x=>Math.sin(x*Math.PI/180),x=>Math.cos(x*Math.PI/180),x=>Math.tan(x*Math.PI/180));
   if(typeof v!=='number'||!Number.isFinite(v))throw 1;
   const r=Math.round(v*1e10)/1e10;$('sc-ans').textContent='= '+r;
   if(save){
    const entry=`${$('sc-in').value} = ${r}`;scHist=[entry,...scHist.filter(x=>x!==entry)].slice(0,5);$('sc-in').value=String(r);
    $('sc-hist').replaceChildren();
    scHist.forEach(h=>{const b=document.createElement('button');b.type='button';b.className='kps-chip';b.textContent=h;b.onclick=()=>{$('sc-in').value=h.split(' = ')[1];calcSci(false);};$('sc-hist').append(b);});
   }
  }catch{if(save)$('sc-ans').textContent='Error';}
 }
 $('sc-deg').onclick=()=>{scDeg=true;$('sc-deg').setAttribute('aria-pressed','true');$('sc-deg').style.cssText='background:#a3f5d1;color:#151530';$('sc-rad').setAttribute('aria-pressed','false');$('sc-rad').style.cssText='';calcSci(false);};
 $('sc-rad').onclick=()=>{scDeg=false;$('sc-rad').setAttribute('aria-pressed','true');$('sc-rad').style.cssText='background:#a3f5d1;color:#151530';$('sc-deg').setAttribute('aria-pressed','false');$('sc-deg').style.cssText='';calcSci(false);};
 $('sc-keys').onclick=e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k;if(k==='C'){$('sc-in').value='';$('sc-ans').textContent='= 0';}else if(k==='DEL'){$('sc-in').value=$('sc-in').value.slice(0,-1);calcSci(false);}else if(k==='=')calcSci(true);else{$('sc-in').value+=k;calcSci(false);}$('sc-in').focus();};
 $('sc-in').oninput=()=>calcSci(false);
 $('sc-in').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();calcSci(true);}else if(e.key==='Escape'){$('sc-in').value='';$('sc-ans').textContent='= 0';}};
 $('sc-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('sc-ans').textContent.replace(/^=\s*/,''));toast('✓ Answer copied!');}catch{}};

 /* ===== 3. EQUATION SOLVER ===== */
 function solveQuad(){
  const a=Number($('q-a').value),b=Number($('q-b').value),c=Number($('q-c').value);
  if(!a){$('q-out').textContent='Enter non-zero a for quadratic equation.';return;}
  const D=b*b-4*a*c,vx=-b/(2*a),vy=a*vx*vx+b*vx+c;
  const lines=[`Equation: ${a}x² ${b>=0?'+':'−'} ${Math.abs(b)}x ${c>=0?'+':'−'} ${Math.abs(c)} = 0`,`Discriminant Δ = b² − 4ac = ${fmt(D)}`];
  if(D>0){lines.push(`Two real roots:`,`  x₁ = ${fmt((-b+Math.sqrt(D))/(2*a))}`,`  x₂ = ${fmt((-b-Math.sqrt(D))/(2*a))}`);}
  else if(D===0){lines.push(`One repeated real root: x = ${fmt(vx)}`);}
  else{lines.push(`Two complex roots:`,`  x = ${fmt(vx)} ± ${fmt(Math.sqrt(-D)/(2*Math.abs(a)))}i`);}
  lines.push(`Vertex (turning point): (${fmt(vx)}, ${fmt(vy)})`);
  $('q-out').textContent=lines.join('\n');
 }
 function solveLin(){
  const a1=Number($('l-a1').value),b1=Number($('l-b1').value),c1=Number($('l-c1').value);
  const a2=Number($('l-a2').value),b2=Number($('l-b2').value),c2=Number($('l-c2').value);
  const det=a1*b2-a2*b1;
  if(Math.abs(det)<1e-12){$('l-out').textContent='No unique solution (lines are parallel or identical).';return;}
  const x=(c1*b2-c2*b1)/det,y=(a1*c2-a2*c1)/det;
  $('l-out').textContent=`${a1}x + ${b1}y = ${c1}\n${a2}x + ${b2}y = ${c2}\n\nDeterminant D = ${fmt(det)}\nx = ${fmt(x)}\ny = ${fmt(y)}`;
 }
 ['q-a','q-b','q-c'].forEach(id=>$(id).addEventListener('input',solveQuad));
 ['l-a1','l-b1','l-c1','l-a2','l-b2','l-c2'].forEach(id=>$(id).addEventListener('input',solveLin));

 /* ===== 4. 2x2 MATRIX ===== */
 const getM=p=>[0,1,2,3].map(i=>Number($(p+'-'+i).value)||0);
 const fmtM=m=>`[  ${fmt(m[0],3)}   ${fmt(m[1],3)}  ]\n[  ${fmt(m[2],3)}   ${fmt(m[3],3)}  ]`;
 function runMat(op){
  const A=getM('ma'),B=getM('mb'),det=A[0]*A[3]-A[1]*A[2];
  let out='';
  if(op==='det')out=`det(A) = (${A[0]}×${A[3]}) − (${A[1]}×${A[2]}) = ${fmt(det,4)}\nTrace(A) = ${fmt(A[0]+A[3],4)}`;
  else if(op==='inv')out=Math.abs(det)<1e-12?'Matrix A is singular (det = 0), no inverse.':`A⁻¹ =\n${fmtM([A[3]/det,-A[1]/det,-A[2]/det,A[0]/det])}`;
  else if(op==='trans')out=`Aᵀ =\n${fmtM([A[0],A[2],A[1],A[3]])}`;
  else if(op==='add')out=`A + B =\n${fmtM([A[0]+B[0],A[1]+B[1],A[2]+B[2],A[3]+B[3]])}`;
  else if(op==='sub')out=`A − B =\n${fmtM([A[0]-B[0],A[1]-B[1],A[2]-B[2],A[3]-B[3]])}`;
  else if(op==='mul')out=`A × B =\n${fmtM([A[0]*B[0]+A[1]*B[2],A[0]*B[1]+A[1]*B[3],A[2]*B[0]+A[3]*B[2],A[2]*B[1]+A[3]*B[3]])}`;
  $('mat-out').textContent=out;
 }
 all('[data-mat]').forEach(b=>b.onclick=()=>runMat(b.dataset.mat));

 /* ===== 5. STATISTICS ===== */
 function updateStats(){
  const nums=($('st-in').value.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).filter(Number.isFinite);
  const g=$('st-grid'),svg=$('st-svg');g.replaceChildren();svg.replaceChildren();
  if(!nums.length)return;
  const n=nums.length,sum=nums.reduce((a,b)=>a+b,0),mean=sum/n;
  const sorted=[...nums].sort((a,b)=>a-b);
  const med=n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2;
  const freq={};nums.forEach(x=>freq[x]=(freq[x]||0)+1);
  const maxF=Math.max(...Object.values(freq));
  const modeVal=maxF>1?Object.keys(freq).filter(k=>freq[k]===maxF).join(', '):'None';
  const variance=nums.reduce((a,b)=>a+(b-mean)**2,0)/n,sd=Math.sqrt(variance);
  [['Count',n],['Sum',fmt(sum,3)],['Mean',fmt(mean,3)],['Median',fmt(med,3)],['Mode',modeVal],['Min / Max',`${sorted[0]} / ${sorted[n-1]}`],['Variance',fmt(variance,3)],['Std Dev',fmt(sd,3)]].forEach(([l,v])=>{
   const d=document.createElement('div');d.className='ms-stat-box';d.innerHTML=`<small>${l}</small><strong>${v}</strong>`;g.append(d);
  });
  const cols=['#4f46e5','#059669','#0284c7','#e11d48','#ea580c','#7c3aed'];
  const maxV=Math.max(...nums.map(Math.abs),1),bw=Math.min(48,(560/n)-8);
  nums.slice(0,24).forEach((v,i)=>{
   const h=Math.max(6,(Math.abs(v)/maxV)*130),x=24+i*(560/Math.min(n,24)),y=154-h;
   svg.innerHTML+=`<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" fill="${cols[i%cols.length]}"/><text x="${x+bw/2}" y="${y-4}" text-anchor="middle" font-size="10" font-weight="800" fill="#1e293b">${v}</text>`;
  });
 }
 $('st-in').oninput=updateStats;

 /* ===== 6. QUICK UNIT CONVERTER ===== */
 const UNITS={
  len:{m:['Meter (m)',1],km:['Kilometer (km)',1000],cm:['Centimeter (cm)',0.01],mm:['Millimeter (mm)',0.001],ft:['Feet (ft)',0.3048],in:['Inch (in)',0.0254],mi:['Mile (mi)',1609.344]},
  wt:{kg:['Kilogram (kg)',1],g:['Gram (g)',0.001],mg:['Milligram (mg)',1e-6],lb:['Pound (lb)',0.45359237],oz:['Ounce (oz)',0.0283495],t:['Tonne (t)',1000]},
  spd:{ms:['m/s',1],kmh:['km/h',1/3.6],mph:['mph',0.44704]},
  data:{B:['Byte (B)',1],KB:['KB',1024],MB:['MB',1024**2],GB:['GB',1024**3],TB:['TB',1024**4]},
  temp:{c:['Celsius (°C)'],f:['Fahrenheit (°F)'],k:['Kelvin (K)']}
 };
 function fillUnits(){
  const cat=$('cv-cat').value,sel=$('cv-from');sel.replaceChildren();
  Object.entries(UNITS[cat]).forEach(([k,[l]])=>{const o=document.createElement('option');o.value=k;o.textContent=l;sel.append(o);});
  runConv();
 }
 function runConv(){
  const cat=$('cv-cat').value,v=Number($('cv-val').value)||0,from=$('cv-from').value,g=$('cv-grid');g.replaceChildren();
  if(cat==='temp'){
   const c=from==='c'?v:from==='f'?(v-32)*5/9:v-273.15;
   [['Celsius (°C)',fmt(c,2)],['Fahrenheit (°F)',fmt(c*9/5+32,2)],['Kelvin (K)',fmt(c+273.15,2)]].forEach(([l,val])=>{
    const d=document.createElement('div');d.className='ms-stat-box';d.innerHTML=`<small>${l}</small><strong>${val}</strong>`;g.append(d);
   });
   return;
  }
  const base=v*UNITS[cat][from][1];
  Object.values(UNITS[cat]).forEach(([l,f])=>{
   const d=document.createElement('div');d.className='ms-stat-box';d.innerHTML=`<small>${l}</small><strong>${fmt(base/f,5)}</strong>`;g.append(d);
  });
 }
 $('cv-cat').onchange=fillUnits;$('cv-val').oninput=runConv;$('cv-from').onchange=runConv;

 window.addEventListener('hashchange',openMode);
 fillUnits();openMode();
})();
