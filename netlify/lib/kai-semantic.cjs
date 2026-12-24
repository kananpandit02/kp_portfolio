// Corpus-trained latent semantic indexing. No external model, network or database.
const stop=new Set('the is are of to a an in and for on about tell me what who how does his her can you please kanan pandit with from by as at it this that which their was were be or has have'.split(' '));
const concepts={speech:'voice',audio:'voice',spoken:'voice',stt:'voice',tts:'voice',vocal:'voice',academic:'education',degree:'education',degrees:'education',qualification:'education',qualifications:'education',university:'education',studied:'education',study:'education',college:'education',job:'experience',employment:'experience',career:'experience',worked:'experience',work:'experience',professional:'experience',recruitment:'experience',hire:'experience',hiring:'experience',employer:'experience',abilities:'skills',expertise:'skills',technologies:'skills',technology:'skills',stack:'skills',tools:'skills',competencies:'skills',repository:'projects',repositories:'projects',project:'projects',built:'projects',build:'projects',developed:'projects',research:'projects',reach:'contact',email:'contact',collaborate:'contact',collaboration:'contact',connect:'contact',enquiries:'contact',enquiry:'contact',retrieval:'rag',graphrag:'rag',grounding:'rag',llms:'llm',agents:'agent',agentic:'agent',mathematics:'math',mathematical:'math'};
function tokens(text){return (String(text).toLowerCase().match(/[a-z0-9]{2,}/g)||[]).filter(t=>!stop.has(t)).map(t=>Object.hasOwn(concepts,t)?concepts[t]:t);}
function dot(a,b){let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;}
function normalize(a){const n=Math.sqrt(dot(a,a));return n>1e-10?a.map(x=>x/n):a.map(()=>0);}
function sparse(tokens,idf){const tf=new Map();for(const t of tokens)if(Object.hasOwn(idf,t))tf.set(t,(tf.get(t)||0)+1);let norm=0;for(const [t,n] of tf){const w=(1+Math.log(n))*idf[t];tf.set(t,w);norm+=w*w;}norm=Math.sqrt(norm)||1;for(const [t,w] of tf)tf.set(t,w/norm);return tf;}
function sparseDot(a,b){let s=0;for(const [k,v] of a)if(b.has(k))s+=v*b.get(k);return s;}
function buildSemantic(chunks,maxDims=20){
 const docs=chunks.map(c=>tokens(c.heading+' '+c.heading+' '+c.content));
 const df=new Map();for(const d of docs)for(const t of new Set(d))df.set(t,(df.get(t)||0)+1);
 const idf=Object.fromEntries([...df].map(([t,n])=>[t,1+Math.log((docs.length+1)/(n+1))]));
 const sparseDocs=docs.map(d=>sparse(d,idf)),n=docs.length;
 const gram=sparseDocs.map(a=>sparseDocs.map(b=>sparseDot(a,b)));
 const eigen=[],basis=[];
 for(let dim=0;dim<Math.min(maxDims,n);dim++){
  let v=normalize(Array.from({length:n},(_,i)=>Math.sin((i+1)*(dim+2)*1.618)+Math.cos((i+1)*(dim+1)*.77)));
  for(let iter=0;iter<26;iter++){
   let w=gram.map(row=>dot(row,v));
   for(const prev of eigen){const d=dot(w,prev);w=w.map((x,i)=>x-d*prev[i]);}
   v=normalize(w);
  }
  const lambda=dot(v,gram.map(row=>dot(row,v)));if(lambda<1e-7)break;
  eigen.push(v);const coeff=new Map();
  for(let i=0;i<n;i++)for(const [t,w] of sparseDocs[i])coeff.set(t,(coeff.get(t)||0)+v[i]*w/Math.sqrt(lambda));
  basis.push(Object.fromEntries([...coeff].filter(([,w])=>Math.abs(w)>1e-6).map(([t,w])=>[t,Math.round(w*1e6)/1e6])));
 }
 const model={kind:'local-lsa-v1',idf,basis};
 return {...model,vectors:sparseDocs.map(d=>projectSparse(model,d))};
}
function projectSparse(model,d){return normalize(model.basis.map(b=>{let score=0;for(const [t,w] of d)if(Object.hasOwn(b,t))score+=w*b[t];return score;})).map(x=>Math.round(x*1e6)/1e6);}
function embed(model,text){return projectSparse(model,sparse(tokens(text),model.idf));}
function rank(index,q,page='',limit=5){
 const ts=[...new Set(tokens(q))];if(!ts.length)return [];
 const semantic=index.semantic?.kind==='local-lsa-v1'?index.semantic:null;
 const queryVector=semantic?embed(semantic,q):null;
 const rows=index.chunks.map((c,i)=>{const heading=new Set(tokens(c.heading)),body=new Set(tokens(c.content));let lexical=0,matched=0;for(const t of ts){if(heading.has(t)||body.has(t)){matched++;const weight=semantic&&Object.hasOwn(semantic.idf,t)?semantic.idf[t]:1;lexical+=weight*(heading.has(t)?1.6:1);}}
 const sem=queryVector&&semantic.vectors[i]?.length===queryVector.length?Math.max(0,dot(queryVector,semantic.vectors[i])):0;
 return {...c,matched,sem,score:lexical/Math.sqrt(ts.length)+sem*.8+(matched&&page&&c.url.split('#')[0]===page?.2:0)};});
 // Refuse semantic-only hallucination when none of the query's normalized terms appear anywhere.
 if(!rows.some(r=>r.matched))return [];
 const ranked=rows.filter(r=>r.matched||r.sem>.64).sort((a,b)=>b.score-a.score);
 // Promote source diversity (1 best chunk per page/URL first, then backfill if needed).
 const seen=new Map(),picked=[],overflow=[];
 for(const r of ranked){const key=String(r.url||'').split('#')[0],n=seen.get(key)||0;if(n<1){seen.set(key,n+1);picked.push(r);}else overflow.push(r);}
 return picked.concat(overflow).slice(0,limit);
}
module.exports={tokens,buildSemantic,embed,rank};
