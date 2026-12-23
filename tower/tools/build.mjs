// 설치판(tower-dist)을 tower/index.html 에서 다시 만든다.  실행: node tower/tools/build.mjs
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const V=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), O=path.join(V,'..','tower-dist');
let h=fs.readFileSync(V+'/index.html','utf8');
// 그림과 QR 도구를 넣어 한 파일로 만든다
h=h.replace(/img\/([a-z0-9_]+)\.png/g,(m,n)=>'data:image/png;base64,'+fs.readFileSync(`${V}/img/${n}.png`).toString('base64'));
h=h.replace(/<script src="qrcode\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(V+'/qrcode.js','utf8').replace(/<\/script/g,'<\\/script')+'</script>');
h=h.replace(/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//,()=>`/*CONFIG-START*/
const FIREBASE_CONFIG = null;   // ← ★ null 을 지우고 여기에 firebaseConfig 의 { ... } 를 붙여 넣으세요 (맨 끝의 ; 는 남기기)
const PIN = '1234';             // ← ★ 1234 를 선생님만 아는 숫자로 바꾸세요 (따옴표는 남기기)
/*CONFIG-END*/`);
if(/AIza|nation-game|0624/.test(h.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g,''))) throw Error('내 서버 정보가 남아 있습니다');
fs.mkdirSync(O,{recursive:true}); fs.writeFileSync(O+'/index.html',h);
for(const f of ['teacher.html','guide.html','install.html','pack-template.csv']) fs.copyFileSync(`${V}/${f}`,`${O}/${f}`);
console.log('만들었습니다: tower-dist');
