const C='ms-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
 if(e.request.method==='POST'&&u.pathname.endsWith('/share'))return e.respondWith((async()=>{const f=await e.request.formData(),c=await caches.open('ms-share');await c.put('text',new Response([f.get('title'),f.get('text'),f.get('url')].filter(Boolean).join('\n')));const L=f.getAll('files').filter(x=>x&&x.size),m=[];for(let i=0;i<L.length;i++){await c.put('file'+i,new Response(L[i]));m.push({i,n:L[i].name,t:L[i].type})}await c.put('files',new Response(JSON.stringify(m)));return Response.redirect('./?shared=1',303)})());
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
