// Rebuild offline browser assets with Node 22 after npm ci and:
// npm install --prefix node_modules/.pdfbuild --ignore-scripts --no-audit --no-fund pdf-lib@1.17.1 fflate@0.8.2 @neslinesli93/qpdf-wasm@0.3.1 @esbuild/win32-x64@0.25.5
// On other platforms set ESBUILD_BINARY_PATH to a local esbuild executable.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const root='node_modules/.pdfbuild/node_modules/',out='tools/pdf-assets/';
const esbuild=process.env.ESBUILD_BINARY_PATH||root+'@esbuild/win32-x64/esbuild.exe';
fs.mkdirSync(out,{recursive:true});
function copy(source,name){fs.copyFileSync(source,out+name);}
copy(root+'pdf-lib/dist/pdf-lib.min.js','write.js');
copy(root+'fflate/umd/index.js','zip.js');
const q=root+'@neslinesli93/qpdf-wasm/';
for(const [dir,name] of [[root+'pdf-lib','pdf-lib'],[root+'fflate','fflate'],[q,'qpdf-wrapper'],['node_modules/pdfjs-dist','pdfjs']])copy(dir+'/LICENSE'+(name==='pdf-lib'?'.md':''),name+'-LICENSE.txt');
for(const [name,global] of [['pdf','pdfjsLib'],['pdf.worker','pdfjsWorker']]){
 execFileSync(esbuild,['node_modules/pdfjs-dist/build/'+name+'.mjs','--minify','--format=iife','--global-name='+global,'--outfile='+out+name+'.js','--log-level=error']);
}
// A blob worker keeps passwords, temporary files and synchronous qpdf work off the UI thread.
// Embed the binary so this works even when the page is opened from disk.
const source=fs.readFileSync(q+'dist/qpdf.js','utf8');
const wasm=fs.readFileSync(q+'dist/qpdf.wasm','base64');
const worker=source+'\n'+`self.onmessage=async({data:{bytes,args}})=>{
 try{
  const instance=await Module({noInitialRun:true,print:()=>{},printErr:()=>{},locateFile:()=>URL.createObjectURL(new Blob([Uint8Array.from(atob('${wasm}'),c=>c.charCodeAt(0))],{type:'application/wasm'}))});
  instance.FS.writeFile('/source.pdf',bytes);
  const status=instance.callMain([...args,'/source.pdf','/result.pdf']);
  if(status!==0&&status!==3)throw Error();
  const output=instance.FS.readFile('/result.pdf');
  postMessage(output,[output.buffer]);
 }catch{postMessage(null)}
};`;
fs.writeFileSync(out+'security.js','window.pdfSecurityWorker='+JSON.stringify(worker)+';\n');

