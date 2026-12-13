// Parse OpenRouter's SSE data events without exposing reasoning or raw provider errors.
export async function* providerDeltas(body){
 const reader=body.getReader(),decoder=new TextDecoder();let pending='',doneMarker=false;
 function parse(line){
  if(!line.startsWith('data:'))return null;
  const data=line.slice(5).trim();if(!data)return null;
  if(data==='[DONE]')return {done:true};
  const event=JSON.parse(data);
  if(event.error||event.choices?.[0]?.finish_reason==='error')throw Error('Provider stream error');
  if(['length','content_filter','tool_calls'].includes(event.choices?.[0]?.finish_reason))throw Error('Provider response incomplete');
  return {text:event.choices?.[0]?.delta?.content};
 }
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done){pending+=decoder.decode();break;}
   pending+=decoder.decode(value,{stream:true});
   if(pending.length>262144)throw Error('Provider event too large');
   let i;while((i=pending.indexOf('\n'))!==-1){const line=pending.slice(0,i).replace(/\r$/,'');pending=pending.slice(i+1);const event=parse(line);if(event?.done){doneMarker=true;return;}if(typeof event?.text==='string'&&event.text)yield event.text;}
  }
  if(pending.trim()){const event=parse(pending.replace(/\r$/,''));if(event?.done)doneMarker=true;if(typeof event?.text==='string'&&event.text)yield event.text;}
  if(!doneMarker)throw Error('Provider stream ended without completion');
 }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
}
