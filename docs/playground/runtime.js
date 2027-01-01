const manifestURL=new URL('../runtime/manifest.json',import.meta.url);
const loaderURL=new URL('./loader.js',import.meta.url),executorURL=new URL('./executor.js',import.meta.url);
const readyKey='verse-standalone-coi-v1',pendingKey='verse-standalone-pending-run-v1';
function sameOriginFile(base,relative){
 if(typeof relative!=='string'||!relative||relative.includes('..')||relative.startsWith('/')||relative.includes(':'))throw Error('The runtime manifest is invalid.');
 const url=new URL(relative,base);
 if(url.origin!==base.origin||!url.href.startsWith(new URL('./',base).href))throw Error('The runtime manifest points outside this site.');
 return url.href;
}
async function waitForController(signal){
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');if(navigator.serviceWorker.controller)return;
 await new Promise((resolve,reject)=>{
  let timer;
  const done=error=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',change);signal.removeEventListener('abort',abort);error?reject(error):resolve()};
  const change=()=>{if(navigator.serviceWorker.controller)done()};
  const abort=()=>done(new DOMException('Cancelled','AbortError'));
  navigator.serviceWorker.addEventListener('controllerchange',change);signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>done(Error('Could not prepare browser isolation. Reload and try again.')),8000);change();
 });
}
async function isolation(task,beforeReload){
 if(!isSecureContext)throw Error('Verse requires HTTPS or a local development server.');
 if(crossOriginIsolated&&typeof SharedArrayBuffer==='function')return true;
 if(!('serviceWorker'in navigator))throw Error('This browser does not support the isolation required by Verse.');
 try{if(sessionStorage.getItem(readyKey)==='1')throw Error('Browser isolation could not be enabled. Try a supported browser or download Verse for Windows.')}catch(error){if(error instanceof Error&&error.message.includes('could not be enabled'))throw error}
 await navigator.serviceWorker.register(new URL('../coi-worker.js',import.meta.url),{scope:new URL('../',import.meta.url).pathname});
 await waitForController(task.abort.signal);
 if(task.abort.signal.aborted)return false;
 try{sessionStorage.setItem(readyKey,'1');sessionStorage.setItem(pendingKey,JSON.stringify({source:task.source,check:task.check,at:Date.now()}))}catch{throw Error('Reload the page to finish enabling browser isolation, then run again.')}
 beforeReload();location.reload();return false;
}
export function takePendingRun(){
 try{
  const raw=sessionStorage.getItem(pendingKey);sessionStorage.removeItem(pendingKey);
  if(crossOriginIsolated)sessionStorage.removeItem(readyKey);
  const p=JSON.parse(raw||'null');
  if(p&&Date.now()-p.at<60000&&typeof p.source==='string'&&crossOriginIsolated)return p;
 }catch{}
 return null;
}
export class Runtime{
 constructor(notify,beforeReload=()=>{}){this.notify=notify;this.beforeReload=beforeReload;this.module=null;this.manifest=null;this.active=null;this.generation=0;this.retry=false}
 get busy(){return !!this.active}
 async start(source,check=false){
  if(this.active)return;
  const task={id:++this.generation,source,check,abort:new AbortController(),timer:null,loader:null,executor:null,result:null,stopping:false};
  this.active=task;this.notify({type:'working',check});
  this.arm(task,120000,'The runtime did not load within two minutes. Retry.');
  try{
   if(typeof WebAssembly==='undefined'||typeof WebAssembly.compileStreaming!=='function'||typeof Worker!=='function')throw Error('This browser does not support the WebAssembly runtime required by Verse.');
   if(!await isolation(task,this.beforeReload)||!this.isActive(task))return;
   if(!this.manifest){
    const response=await fetch(manifestURL,{cache:'no-cache',credentials:'same-origin',signal:task.abort.signal});
    if(!response.ok)throw Error('Verse runtime is not available (HTTP '+response.status+').');
    const m=await response.json();if(m.version!=='0.1.0'||!Number.isSafeInteger(m.wasmBytes)||m.wasmBytes<1)throw Error('The runtime manifest is invalid.');
    this.manifest={...m,wasmURL:sameOriginFile(manifestURL,m.wasm),scriptURL:sameOriginFile(manifestURL,m.script)};
    this.notify({type:'manifest',value:this.manifest});
   }
   if(!this.module)await this.load(task);
   if(this.isActive(task))this.execute(task);
  }catch(error){if(this.isActive(task))this.fail(task,error?.message||String(error))}
 }
 isActive(task){return this.active===task&&!task.stopping&&!task.abort.signal.aborted}
 arm(task,ms,message){clearTimeout(task.timer);task.timer=setTimeout(()=>{if(this.active===task)this.finishWithCleanup(task,{type:'error',message})},ms)}
 load(task){
  return new Promise((resolve,reject)=>{
   const worker=new Worker(loaderURL,{name:'verse-loader'});task.loader=worker;
   const stop=()=>{worker.terminate();task.loader=null;task.abort.signal.removeEventListener('abort',cancel)};
   const cancel=()=>{stop();reject(new DOMException('Cancelled','AbortError'))};
   task.abort.signal.addEventListener('abort',cancel,{once:true});
   worker.onerror=event=>{event.preventDefault();stop();reject(Error(event.message||'Runtime loader failed.'))};
   worker.onmessage=event=>{
    if(!this.isActive(task))return;const {type,value}=event.data;
    if(type==='ready'){if(!(value instanceof WebAssembly.Module)){stop();reject(Error('Runtime compilation did not produce a module.'));return}this.module=value;this.retry=false;stop();resolve()}
    else if(type==='error'){stop();reject(Error(value))}
    else this.notify({type,value});
   };
   worker.postMessage({url:this.manifest.wasmURL,decodedBytes:this.manifest.wasmBytes,reload:this.retry});
  });
 }
 execute(task){
  clearTimeout(task.timer);this.notify({type:'starting'});this.arm(task,60000,'Execution exceeded the 60-second browser limit.');
  const worker=new Worker(executorURL,{name:'verse-execution'});task.executor=worker;
  worker.onerror=event=>{event.preventDefault();if(this.isActive(task))this.fail(task,event.message||'The runtime worker failed.')};
  worker.onmessage=event=>{
   if(this.active!==task)return;const {type,value}=event.data;
   if(type==='disposed'){this.complete(task,task.result||{type:'error',message:'Verse stopped without an exit result.'});return}
   if(task.stopping)return;
   if(type==='exit'){task.result={type:'exit',code:value};this.arm(task,1200,'The execution ended but the worker did not finish cleanup.')}
   else if(type==='error'){task.result={type:'error',message:value};this.arm(task,1200,'Verse failed and did not finish cleanup.')}
   else this.notify({type,value,check:task.check});
  };
  worker.postMessage({type:'start',module:this.module,scriptURL:this.manifest.scriptURL,source:task.source,check:task.check});
 }
 fail(task,message){this.retry=!this.module;this.finishWithCleanup(task,{type:'error',message})}
 finishWithCleanup(task,result){
  if(this.active!==task)return;task.stopping=true;task.result=result;clearTimeout(task.timer);task.abort.abort();if(task.loader){task.loader.terminate();task.loader=null}
  if(task.executor){try{task.executor.postMessage({type:'stop'})}catch{}task.timer=setTimeout(()=>this.complete(task,result),350)}
  else this.complete(task,result);
 }
 complete(task,result){
  if(this.active!==task)return;clearTimeout(task.timer);task.abort.abort();task.loader?.terminate();task.executor?.terminate();this.active=null;this.notify({...result,check:task.check});
 }
 stop(){if(this.active)this.finishWithCleanup(this.active,{type:'cancelled'})}
 release(){this.stop();this.module=null;this.manifest=null}
}
