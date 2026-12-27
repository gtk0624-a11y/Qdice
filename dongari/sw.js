/* 동아리줍줍: 신호가 약해도 화면이 열리도록. 파일을 고치면 아래 숫자를 올린다 */
const C='dongari-v3';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./style.css','./qrcode.js','./xlsx.js','./core.js','./docread.js','./import.js','./print.js','./teacher.js','./admin.js','./leader.js','./demo.js','./main.js','./icon-192.png']).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.origin===location.origin){e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));return}
  if(/gstatic\.com\/firebasejs|cdn\.jsdelivr\.net/.test(u.href)){e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r})))}});
