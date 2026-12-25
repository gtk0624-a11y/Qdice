// 다른 선생님용 설치판(fleet-dist)과 체험판(fleet-demo)을 fleet/index.html 에서 다시 만든다.  실행: node fleet/tools/build.mjs
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const V=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), R=path.join(V,'..'), read=f=>fs.readFileSync(`${V}/${f}`,'utf8');
let h=read('index.html');
// 내용, QR 도구, 그림을 파일 안에 넣어 한 파일로 만든다
for(const f of ['qrcode.js','content.js']) h=h.replace(new RegExp(`<script src="${f.replace('.','\\.')}[^"]*"></script>`),()=>'<script>'+read(f).replace(/<\/script/g,'<\\/script')+'</script>');
h=h.replace(/img\/([a-z_]+)\.png/g,(m,n)=>'data:image/png;base64,'+fs.readFileSync(`${V}/img/${n}.png`).toString('base64'));
const raw=h, cut=/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//;
// 체험판(fleet-demo): 서버와 저장 없이 한 파일로 혼자 써 보기
const demo=raw.replace(cut,()=>"/*CONFIG-START*/\nconst FIREBASE_CONFIG = null;   // 체험판: 서버를 쓰지 않음\nconst PIN = '1234';\n/*CONFIG-END*/")
  .replace(',viewport-fit=cover','').replace('<title>꿈결 함대전</title>','<title>꿈결 함대전 (체험판)</title>\n<meta name="claude:search" content="모둠이 쓴 글의 허점을 찾아 쏘는 협동 슈팅 수업 게임의 체험판. 도덕 판단의 기준을 다룬다. 혼자서 학생, 선생님, 전광판 화면을 바꿔 가며 써 볼 수 있고 아무것도 저장하지 않는다. 우주 배경의 도트풍 화면에 고양이 함선이 나온다.">')
  .replace('<script type="module">','<script>window.FLEET_DEMO=true;</script>\n<script type="module">');
h=h.replace(/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//,()=>`/*CONFIG-START*/
const FIREBASE_CONFIG = null;   // ← ★ null 을 지우고 여기에 firebaseConfig 의 { ... } 를 붙여 넣으세요 (맨 끝의 ; 는 남기기)
const PIN = '1234';             // ← ★ 1234 를 선생님만 아는 숫자로 바꾸세요 (따옴표는 남기기)
/*CONFIG-END*/`);
for(const s of [h,demo]){ const bare=s.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g,'');
if(/AIza|nation-game|0624/.test(bare)) throw Error('내 서버 정보가 남아 있습니다');
if(/src="(qrcode|content)\.js/.test(bare)||/img\/[a-z_]+\.png/.test(bare)) throw Error('파일 안에 들어가지 못한 그림이나 도구가 있습니다'); }
const D=`${R}/fleet-dist`; fs.mkdirSync(D,{recursive:true}); fs.writeFileSync(D+'/index.html',h);
for(const f of ['teacher.html','board.html']) fs.writeFileSync(`${D}/${f}`,read(f));
const T=`${R}/fleet-demo`; fs.mkdirSync(T,{recursive:true}); fs.writeFileSync(T+'/index.html',demo);
console.log('만들었습니다: fleet-dist, fleet-demo', Math.round(h.length/1024)+'KB');
