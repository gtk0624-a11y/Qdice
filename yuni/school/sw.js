const C='ms-5';
self.addEventListener('install',()=>self.skipWaiting());
/* 예전 화면을 띄워 둔 기기는 새 화면으로 한 번 다시 연다 */
self.addEventListener('activate',e=>e.waitUntil((async()=>{const old=(await caches.keys()).filter(k=>/^ms-\d+$/.test(k)&&k!==C);await Promise.all(old.map(k=>caches.delete(k)));await self.clients.claim();if(old.includes('ms-1'))for(const w of await self.clients.matchAll({type:'window'}))if(/\/school\//.test(w.url))w.navigate(w.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
 if(e.request.method==='POST'&&u.pathname.endsWith('/share'))return e.respondWith((async()=>{const f=await e.request.formData(),c=await caches.open('ms-share');await c.put('text',new Response([f.get('title'),f.get('text'),f.get('url')].filter(Boolean).join('\n')));const L=f.getAll('files').filter(x=>x&&x.size),m=[];for(let i=0;i<L.length;i++){await c.put('file'+i,new Response(L[i]));m.push({i,n:L[i].name,t:L[i].type})}await c.put('files',new Response(JSON.stringify(m)));return Response.redirect('./?shared=1',303)})());
 if(e.request.method!=='GET'||/ver\.json/.test(u.pathname))return;const q=e.request.mode==='navigate'?fetch(e.request.url,{cache:'no-store',credentials:'same-origin'}):fetch(e.request);
 e.respondWith(q.then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
