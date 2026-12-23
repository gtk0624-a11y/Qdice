// 체험판(veil-demo)과 설치판(veil-dist)을 veil/index.html 에서 다시 만든다.  실행: node veil/tools/build.mjs
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const V=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), R=path.join(V,'..');
let h=fs.readFileSync(V+'/index.html','utf8');
// 그림과 QR 도구를 파일 안에 넣어 한 파일로 만든다
h=h.replace(/img\/([a-z_]+)\.png/g,(m,n)=>'data:image/png;base64,'+fs.readFileSync(`${V}/img/${n}.png`).toString('base64'));
h=h.replace(/<script src="qrcode\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(V+'/qrcode.js','utf8').replace(/<\/script/g,'<\\/script')+'</script>');
const cut=/\/\*CONFIG-START\*\/[\s\S]*?\/\*CONFIG-END\*\//, w=(d,f,s)=>{ fs.mkdirSync(`${R}/${d}`,{recursive:true}); fs.writeFileSync(`${R}/${d}/${f}`,s); };
const demo=h.replace(cut,()=>"/*CONFIG-START*/\nconst FIREBASE_CONFIG = null;   // 체험판: 서버를 쓰지 않음\nconst PIN = '1234';\n/*CONFIG-END*/").replace('<script type="module">',"<script>window.VEIL_DEMO=true;</script>\n<script type=\"module\">").replace('<title>무지의 베일 마을</title>','<title>무지의 베일 마을 (체험판)</title>');
const dist=h.replace(cut,()=>`/*CONFIG-START*/
const FIREBASE_CONFIG = null;   // ← ★ null 을 지우고 여기에 firebaseConfig 의 { ... } 를 붙여 넣으세요 (맨 끝의 ; 는 남기기)
const PIN = '1234';             // ← ★ 1234 를 선생님만 아는 숫자로 바꾸세요 (따옴표는 남기기)
/*CONFIG-END*/`);
for(const s of [demo,dist]) if(/AIza|nation-game|0624/.test(s.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g,''))) throw Error('내 서버 정보가 남아 있습니다');
w('veil-demo','index.html',demo); w('veil-dist','index.html',dist);
for(const f of ['teacher.html','board.html']) w('veil-dist',f,fs.readFileSync(`${V}/${f}`,'utf8'));
console.log('만들었습니다: veil-demo, veil-dist');
