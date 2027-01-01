const NativeWorker=self.Worker,owned=new Set();let disposed=false,started=false,finished=false,items=[],size=0,dropped=false,flushTimer;
self.Worker=class extends NativeWorker{
 constructor(...args){super(...args);owned.add(this)}
 terminate(){owned.delete(this);return super.terminate()}
};
const send=(type,value)=>postMessage({type,value});
function flush(){clearTimeout(flushTimer);flushTimer=null;if(items.length){send('output',items);items=[]}}
function log(channel,value){
 if(disposed)return;
 const text=String(value)+'\n';
 if(size+text.length>262144){if(!dropped){dropped=true;items.push({channel:'note',text:'Output limit reached. Additional output is hidden.\n'});flush()}return}
 size+=text.length;items.push({channel,text});
 if(items.length>=40)flush();else if(!flushTimer)flushTimer=setTimeout(flush,20);
}
function dispose(){
 if(disposed)return;disposed=true;flush();
 // Let the native onExit stack unwind before terminating its pthread workers.
 setTimeout(()=>{
  const count=owned.size;
  for(const worker of [...owned])worker.terminate();
  setTimeout(()=>{
   for(const worker of [...owned])worker.terminate();
   send('disposed',{workers:count});self.close();
  },100);
 },75);
}
function fail(message){if(finished||disposed)return;finished=true;flush();send('error',String(message));dispose()}
self.onmessage=async({data})=>{
 if(data.type==='stop'){dispose();return}
 if(data.type!=='start'||started||disposed)return;started=true;
 const {module,scriptURL,source,check}=data;
 try{
  if(!(module instanceof WebAssembly.Module))throw Error('Missing compiled runtime');
  importScripts(scriptURL);
  send('starting');
  await createUEModule({
   arguments:[...(check?['--check']:[]),'--source',source],
   mainScriptUrlOrBlob:scriptURL,
   instantiateWasm(imports,success){
    WebAssembly.instantiate(module,imports).then(instance=>{if(!disposed)success(instance,module)}).catch(error=>fail(error?.message||error));return {};
   },
   print:value=>log('stdout',value),printErr:value=>log('stderr',value),
   onRuntimeInitialized:()=>send('initialized'),
   onAbort:error=>fail('Verse stopped: '+error),
   onExit:code=>{if(finished||disposed)return;finished=true;flush();send('exit',Number(code));dispose()}
  });
 }catch(error){fail(error?.message||error)}
};
self.addEventListener('unhandledrejection',event=>{event.preventDefault();fail(event.reason?.message||event.reason)});
