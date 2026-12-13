const fs=require('node:fs'),path=require('node:path');
const dest=path.resolve(__dirname,'../chatbot/vendor/katex'),src=path.dirname(require.resolve('katex/dist/katex.min.js'));
fs.mkdirSync(dest,{recursive:true});
for(const name of ['katex.min.js','katex.min.css'])fs.copyFileSync(path.join(src,name),path.join(dest,name));
fs.copyFileSync(path.join(src,'contrib/auto-render.min.js'),path.join(dest,'auto-render.min.js'));
fs.cpSync(path.join(src,'fonts'),path.join(dest,'fonts'),{recursive:true});
