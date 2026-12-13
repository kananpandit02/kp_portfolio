const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const cheerio=require('cheerio');
const {redact,githubSource,cvSource}=require('./kai-sources.cjs');
const approvals=require('./kai-sources.json');
const {buildSemantic}=require('../netlify/lib/kai-semantic.cjs');
const {extractProfile}=require('./kai-profile.cjs');
const root=path.resolve(__dirname,'..'), dest=path.join(root,'netlify/functions/kai-knowledge.json');
async function build({root:sourceRoot=root,dest:output=dest,sourceApprovals=approvals,loadCV=cvSource,loadGitHub=githubSource}={}){
 const root=sourceRoot,dest=output,approvals=sourceApprovals;
 const pages=[];
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name.startsWith('.')||['node_modules','netlify','scripts','chatbot','assets','vendor'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()&&/\.html$/i.test(e.name)&&!/^(google\w+|design-preview|404)\.html$/i.test(e.name))pages.push(p);}}
 walk(root);const chunks=[];
 for(const p of pages.sort()){
 const $=cheerio.load(fs.readFileSync(p,'utf8'));
 if(/noindex/i.test($('meta[name="robots"]').attr('content')||'')||!$('main').length)continue;
 const url='/'+path.relative(root,p).split(path.sep).join('/').replace(/^index\.html$/,'');
 const title=$('title').text().trim();
 $('script,style,svg,canvas,template,noscript,form,nav,footer,[hidden],[aria-hidden="true"],[data-kai-private]').remove();
 const main=$('main');const sections=main.find('section').filter((_,el)=>!$(el).parents('section').length);
 const blocks=sections.length?sections.toArray():main.toArray();
 for(const el of blocks){const heading=$(el).find('h1,h2,h3').first().text().trim()||title;
 const raw=$(el).find('h1,h2,h3,h4,p,li,td,dt,dd,figcaption,summary').toArray().map(n=>$(n).text().replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')||$(el).text();
 const safe=redact(raw).trim();
 const id=$(el).attr('id');const link=url+(id&&/^[\w-]+$/.test(id)?'#'+id:'');
 for(let start=0;start<safe.length;start+=1000){const content=safe.slice(start,start+1200).trim();if(content.length>50)chunks.push({title,heading,url:link,content});}
 }}
 // Verify that the approved CV remains linked by a published page.
 const published=new Set();
 for(const p of pages){const $=cheerio.load(fs.readFileSync(p,'utf8'));if(/noindex/i.test($('meta[name="robots"]').attr('content')||'')||!$('main').length)continue;$('a[href]').each((_,a)=>{const href=$(a).attr('href');if(href)published.add(href.replace(/^\.\//,'').replace(/^\//,''));});}
 const sources=await Promise.all([...approvals.cv.filter(name=>published.has(name)).map(name=>loadCV(root,name).catch(e=>{console.warn('KAI CV omitted:',e.message);return null;})),...approvals.github.map(repo=>loadGitHub(repo).catch(e=>{console.warn('KAI GitHub source omitted:',repo,e.message);return null;}))]);
 for(const s of sources.filter(Boolean)){for(let i=0;i<s.content.length;i+=1000){const content=s.content.slice(i,i+1200).trim();if(content.length>50)chunks.push({...s,content});}}
 if(chunks.length<5)throw Error('Insufficient public portfolio content');
 const profile=extractProfile(root);
 const version=crypto.createHash('sha256').update(JSON.stringify([chunks,profile])).digest('hex').slice(0,16);
 const index={version,chunks,profile,semantic:buildSemantic(chunks)};fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest+'.tmp',JSON.stringify(index));fs.renameSync(dest+'.tmp',dest);console.log('KAI index',version,chunks.length);return index;
}
if(require.main===module){build().then(index=>{const manifest=path.join(root,'chatbot/kai-version.json');fs.writeFileSync(manifest+'.tmp',JSON.stringify({version:index.version}));fs.renameSync(manifest+'.tmp',manifest);}).catch(e=>{console.error('Knowledge sync failed:',e.message);process.exitCode=1;});}
module.exports={build};
