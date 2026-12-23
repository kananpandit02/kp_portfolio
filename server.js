'use strict';
const express=require('express');
const cors=require('cors');
const path=require('node:path');
const {allowedOrigin,ownerAllowed,validateContact,createStore}=require('./contact-security.cjs');

const app=express();
const PORT=process.env.PORT||5000;
const store=createStore(process.env.CONTACT_DATA_FILE||path.join(__dirname,'messages.json'));
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});next();});
app.use(cors({origin:(origin,callback)=>callback(null,allowedOrigin(origin,process.env.CONTACT_ALLOWED_ORIGINS||'')),methods:['GET','POST','OPTIONS'],allowedHeaders:['Content-Type','Authorization']}));
app.use(express.json({limit:'16kb'}));
app.post('/contact',async(req,res)=>{
 // Browser callers must use approved site origins. Non-browser callers cannot be trusted by Origin alone.
 if(req.get('Origin')&&!allowedOrigin(req.get('Origin'),process.env.CONTACT_ALLOWED_ORIGINS||''))return res.status(403).json({error:'Origin not allowed.'});
 const contact=validateContact(req.body);
 if(!contact)return res.status(400).json({error:'Check name, email, 10-digit phone and message.'});
 try{await store.append({...contact,receivedAt:new Date().toISOString()});return res.status(200).json({message:'Message received successfully!'});}
 catch{return res.status(503).json({error:'Contact delivery is unavailable.'});}
});
app.get('/messages',async(req,res)=>{
 // No public access. Without an independent owner token this route is disabled.
 if(!ownerAllowed(req.get('Authorization'),process.env.CONTACT_ADMIN_TOKEN))return res.status(401).json({error:'Access denied.'});
 try{return res.json(await store.list());}catch{return res.status(503).json({error:'Message storage unavailable.'});}
});
app.get('/',(req,res)=>res.send('Welcome to the Contact Form Backend!'));
app.use((err,req,res,next)=>res.status(err.type==='entity.too.large'?413:400).json({error:'Invalid request.'}));
if(require.main===module)app.listen(PORT,()=>console.log('Server listening'));
module.exports=app;
