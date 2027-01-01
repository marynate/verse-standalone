self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url), scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||event.request.method!=='GET')return;
 if(event.request.cache==='only-if-cached'&&event.request.mode!=='same-origin')return;
 event.respondWith((async()=>{
  const response=await fetch(event.request);if(response.status===0||response.redirected)return response;
  const headers=new Headers(response.headers);headers.set('Cross-Origin-Opener-Policy','same-origin');headers.set('Cross-Origin-Embedder-Policy','require-corp');headers.set('Cross-Origin-Resource-Policy','same-origin');
  // Fetch exposes the decoded stream; synthetic response length/encoding cannot describe wire bytes.
  if(headers.has('Content-Encoding')&&headers.get('Content-Encoding')!=='identity'){headers.delete('Content-Length');headers.delete('Content-Encoding')}
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 })());
});
