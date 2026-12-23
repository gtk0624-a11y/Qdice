/* 꿈카드: 인터넷이 잠깐 끊겨도 화면은 열리도록 */
const C='kiosk-v2';
const F=['./','./index.html','./style.css','./cards.css','./data.js','./cards.js','./core.js','./teacher.js','./kiosk.js','./main.js','./qrcode.js','./jsqr.js','./icon.png','./img/bg.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kiosk-')&&k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.origin===location.origin){e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));return}
  if(/gstatic\.com|cdn\.jsdelivr\.net|fonts\.googleapis/.test(u.href)){e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r})))}});
