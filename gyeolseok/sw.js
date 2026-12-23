/* 결석줍줍: 인터넷이 끊겨도 열리게 앱 파일만 담아 둔다. 학생 기록은 여기에 담지 않는다. */
const C='gyeolseok-v1';
const APP=['./','index.html','style.css','vault.js','read.js','xlsx.js','app.js','icon.svg','manifest.webmanifest','lib/tesseract.min.js','lib/worker.min.js','lib/tesseract-core-simd-lstm.wasm.js','lib/kor.traineddata.gz'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(APP)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gyeolseok-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const put=r=>{if(r.ok){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,cp)))}return r};
  if(u.pathname.includes('/lib/'))e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(put)));
  else e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
