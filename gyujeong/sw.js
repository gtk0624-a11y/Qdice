/* 도디쌤의 규정줍줍 - 서비스 워커
   하는 일: 인터넷이 될 때는 항상 새 파일을 받아 오고(그래서 깃허브에 올린 수정이 바로 반영됨),
            인터넷이 안 될 때만 지난번에 받아 둔 파일로 화면을 띄웁니다.
   넣은 PDF 내용은 여기서 다루지 않습니다(브라우저 안 저장소에만 있음). */
const CACHE='gyujeong-v19';
const SHELL=['./','index.html','look.css','look.js','look/n-board.webp','look/n-book.webp','look/n-cal.webp','look/n-chart.webp','look/n-clip.webp','look/n-clock.webp','look/n-folder.webp','look/n-gear.webp','look/n-horn.webp','look/n-pen.webp','look/n-target.webp','look/p-board.webp','look/p-book.webp','look/p-cal.webp','look/p-chart.webp','look/p-clip.webp','look/p-clock.webp','look/p-folder.webp','look/p-gear.webp','look/p-horn.webp','look/p-pen.webp','look/p-target.webp','look/s-board.webp','look/s-book.webp','look/s-cal.webp','look/s-chart.webp','look/s-clip.webp','look/s-clock.webp','look/s-folder.webp','look/s-gear.webp','look/s-horn.webp','look/s-pen.webp','look/s-target.webp','look/night.webp','look/sky.webp','look/jump.webp','look/read.webp','look/face.webp','look/t-night.webp','look/t-poster.webp','look/t-sky.webp','look/t-block.webp','check.js','hwp.js','gen.js','law.js','relay/apps-script.gs','manifest.webmanifest','dodi.jpg','ggumsong.png','icon-192.png','icon-512.png','lib/pdf.min.js','lib/pdf.worker.min.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET' || new URL(req.url).origin!==location.origin) return;
  e.respondWith(
    fetch(req).then(res=>{ if(res && res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{}); } return res; })
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('index.html')))
  );
});
