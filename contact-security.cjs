'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const allowedOrigin=(origin,extra='')=>{
 if(!origin)return false;
 if(origin==='https://kananpanditportfolio.netlify.app'||/^https:\/\/[a-z0-9-]+--kananpanditportfolio\.netlify\.app$/.test(origin))return true;
 return extra.split(',').map(s=>s.trim()).filter(Boolean).includes(origin);
};
const ownerAllowed=(authorization,token)=>{
 if(typeof token!=='string'||token.length<32||typeof authorization!=='string'||!authorization.startsWith('Bearer ')||authorization.length>1024)return false;
 const digest=s=>createHash('sha256').update(s).digest();
 return timingSafeEqual(digest(authorization.slice(7)),digest(token));
};
function validateContact(body){
 if(!body||typeof body!=='object'||Array.isArray(body))return null;
 const read=(key,min,max)=>{const v=body[key];return typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)?v.trim():null;};
 const name=read('name',1,100),email=read('email',3,254),phone=read('phone',10,10),message=read('message',1,5000);
 if(!name||!email||!phone||!message||/[\r\n\t]/.test(name)||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)||!/^\d{10}$/.test(phone))return null;
 return {name,email,phone,message};
}
// Serial, atomic writes; never acknowledge success before persistence.
function createStore(filename){
 let tail=Promise.resolve();
 async function list(){
  try{const value=JSON.parse(await fs.readFile(filename,'utf8'));if(!Array.isArray(value))throw Error('Invalid message store');return value;}catch(error){if(error.code==='ENOENT')return [];throw error;}
 }
 function append(message){
  const operation=tail.then(async()=>{const existing=await list();await fs.mkdir(path.dirname(filename),{recursive:true});const tmp=filename+'.'+process.pid+'.tmp';try{await fs.writeFile(tmp,JSON.stringify([...existing,message],null,2),{mode:0o600});await fs.rename(tmp,filename);}finally{await fs.rm(tmp,{force:true});}});
  tail=operation.catch(()=>{});return operation;
 }
 return {append,list};
}
module.exports={allowedOrigin,ownerAllowed,validateContact,createStore};
