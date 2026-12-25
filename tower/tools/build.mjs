// 설치판(tower-dist)과 체험판(tower-demo)을 tower/index.html 에서 다시 만든다.  실행: node tower/tools/build.mjs
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const V=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), O=path.join(V,'..','tower-dist');
let h=fs.readFileSync(V+'/index.html','utf8');
// 그림과 QR 도구를 넣어 한 파일로 만든다
h=h.replace(/img\/([a-z0-9_]+)\.png/g,(m,n)=>'data:image/png;base64,'+fs.readFileSync(`${V}/img/${n}.png`).toString('base64'));
h=h.replace(/<script src="qrcode\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(V+'/qrcode.js','utf8').replace(/<\/script/g,'<\\/script')+'</script>');
const raw=h, cut=/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//;
// 체험판(tower-demo): 서버와 저장 없이 한 파일로 혼자 써 보기
const demo=raw.replace(cut,()=>"/*CONFIG-START*/\nconst FIREBASE_CONFIG = null;   // 체험판: 서버를 쓰지 않음\nconst PIN = '1234';\n/*CONFIG-END*/")
  .replace(',viewport-fit=cover','').replace('<title>꿈결 수비대</title>','<title>꿈결 수비대 (체험판)</title>\n<meta name="claude:search" content="단원 문제를 맞혀 코인을 벌고 가치의 탑을 세워 마을을 지키는 타워 디펜스 수업 게임의 체험판. 혼자서 학생, 선생님, 전광판 화면을 바꿔 가며 써 볼 수 있고 아무것도 저장하지 않는다. 남색과 노랑의 도트풍 화면에 고양이 캐릭터가 나온다.">')
  .replace('<script type="module">','<script>window.TOWER_DEMO=true;</script>\n<script type="module">');
h=h.replace(/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//,()=>`/*CONFIG-START*/
const FIREBASE_CONFIG = null;   // ← ★ null 을 지우고 여기에 firebaseConfig 의 { ... } 를 붙여 넣으세요 (맨 끝의 ; 는 남기기)
const PIN = '1234';             // ← ★ 1234 를 선생님만 아는 숫자로 바꾸세요 (따옴표는 남기기)
/*CONFIG-END*/`);
for(const s of [h,demo]) if(/AIza|nation-game|0624/.test(s.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g,''))) throw Error('내 서버 정보가 남아 있습니다');
fs.mkdirSync(O,{recursive:true}); fs.writeFileSync(O+'/index.html',h);
for(const f of ['teacher.html','guide.html','install.html','pack-template.csv']) fs.copyFileSync(`${V}/${f}`,`${O}/${f}`);
const T=path.join(V,'..','tower-demo'); fs.mkdirSync(T,{recursive:true}); fs.writeFileSync(T+'/index.html',demo);
console.log('만들었습니다: tower-dist, tower-demo');
