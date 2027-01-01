const send=(type,value)=>postMessage({type,value});
self.onmessage=async({data})=>{
 try{
  const {url,decodedBytes,reload}=data;
  send('fetch');
  const response=await fetch(url,{credentials:'same-origin',cache:reload?'reload':'default'});
  if(!response.ok)throw Error('Could not download Verse (HTTP '+response.status+').');
  if(!response.body)throw Error('The browser cannot stream the Verse runtime.');
  const encoding=response.headers.get('content-encoding')||'identity',length=Number(response.headers.get('content-length'));
  const total=Number.isSafeInteger(decodedBytes)&&decodedBytes>0?decodedBytes:(encoding==='identity'&&Number.isSafeInteger(length)&&length>0?length:null);
  const reader=response.body.getReader();let loaded=0,lastUpdate=0;
  send('progress',{loaded,total});
  const stream=new ReadableStream({
   async pull(controller){
    try{
     const {value,done}=await reader.read();
     if(done){if(total!==null&&loaded!==total)throw Error('The runtime download is incomplete. Retry to download a fresh copy.');send('progress',{loaded,total});send('compiling');controller.close();return}
     loaded+=value.byteLength;
     if(total!==null&&loaded>total)throw Error('The runtime version does not match its manifest. Retry.');
     if(performance.now()-lastUpdate>=100){lastUpdate=performance.now();send('progress',{loaded,total})}
     controller.enqueue(value);
    }catch(error){controller.error(error)}
   },cancel(reason){return reader.cancel(reason)}
  });
  const module=await WebAssembly.compileStreaming(new Response(stream,{headers:{'Content-Type':'application/wasm'}}));
  send('ready',module);
 }catch(error){send('error',String(error?.message||error))}
};
