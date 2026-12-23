/* 서류 읽기: 사진 바로 세우기 → 기기 안 글자인식 → 학생·날짜·사유·서류 종류 찾기 → 주민번호 뒷자리 가리기
   사진과 글자는 이 기기 밖으로 나가지 않는다. 읽은 글자 전체는 저장하지 않고 필요한 칸만 돌려준다. */
const Reader=(()=>{
'use strict';
const base=new URL('lib/',document.baseURI).href;
let wk=null;
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.append(s)});
const worker=()=>wk||(wk=(async()=>{if(!self.Tesseract)await script(base+'tesseract.min.js');
  const w=await Tesseract.createWorker('kor',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-simd-lstm.wasm.js',langPath:base.slice(0,-1),gzip:true,cacheMethod:'none',errorHandler:()=>{}});
  await w.setParameters({preserve_interword_spaces:'1'});return w})().catch(e=>{wk=null;throw e}));
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const blobOf=(c,q=.78)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',q));

async function load(blob,max=2300){let s;
  try{s=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch(e){s=await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(blob);i.onload=()=>{ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('image'))};i.src=u})}
  const w=s.width||s.naturalWidth,h=s.height||s.naturalHeight,r=Math.min(1,max/Math.max(w,h)),c=mk(w*r,h*r),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(s,0,0,c.width,c.height);s.close&&s.close();return c}
function turn(c,deg){const a=deg*Math.PI/180,sw=Math.abs(deg%180)===90,o=mk(sw?c.height:c.width,sw?c.width:c.height),g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.translate(o.width/2,o.height/2);g.rotate(a);g.drawImage(c,-c.width/2,-c.height/2);return o}
/* 기운 각도 찾기: 줄이 수평일 때 가로줄별 검은 점 수가 가장 들쭉날쭉해진다 */
function skew(c){const r=560/Math.max(c.width,c.height),s=mk(c.width*r,c.height*r),g=s.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,s.width,s.height);
  const W=s.width,H=s.height,p=g.getImageData(0,0,W,H).data,I=new Float64Array((W+1)*(H+1)),v=new Uint8Array(W*H);
  for(let y=0;y<H;y++){let t=0;for(let x=0;x<W;x++){const i=(y*W+x)*4,l=v[y*W+x]=(p[i]*3+p[i+1]*6+p[i+2])/10;t+=l;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+t}}
  const P=[],k=9;for(let y=k;y<H-k;y++)for(let x=k;x<W-k;x++){const m=(I[(y+k)*(W+1)+x+k]-I[(y-k)*(W+1)+x+k]-I[(y+k)*(W+1)+x-k]+I[(y-k)*(W+1)+x-k])/(4*k*k);if(v[y*W+x]<m-14)P.push(x-W/2,y-H/2)}
  if(P.length<400)return 0;const N=Math.ceil(W+H);
  const sc=d=>{const a=d*Math.PI/180,co=Math.cos(a),si=Math.sin(a),h=new Float64Array(N);for(let i=0;i<P.length;i+=2)h[(P[i+1]*co-P[i]*si+N/2)|0]++;let z=0;for(let i=1;i<N;i++)z+=(h[i]-h[i-1])**2;return z};
  let b=0,m=sc(0)*1.02;for(let d=-9;d<=9;d++){const q=sc(d);if(q>m){m=q;b=d}}const c0=b;for(let d=c0-.75;d<=c0+.75;d+=.25){const q=sc(d);if(q>m){m=q;b=d}}return b}
/* 그림자 없애기: 둘레 밝기로 나눠 종이를 고르게 희게 */
function flat(c){const W=c.width,H=c.height,t=mk(W/40,H/40);t.getContext('2d').drawImage(c,0,0,t.width,t.height);const b=mk(W,H),bg=b.getContext('2d',{willReadFrequently:true});bg.imageSmoothingEnabled=true;bg.drawImage(t,0,0,W,H);const o=mk(W,H),g=o.getContext('2d');g.drawImage(c,0,0);
  const A=g.getImageData(0,0,W,H),a=A.data,B=bg.getImageData(0,0,W,H).data;for(let i=0;i<a.length;i+=4){const l=(a[i]*3+a[i+1]*6+a[i+2])/10,m=(B[i]*3+B[i+1]*6+B[i+2])/10||1;a[i]=a[i+1]=a[i+2]=Math.min(255,l/m*232)}g.putImageData(A,0,0);return o}

/* 표 줄 지우기: 칸막이 선이 글자에 붙어 잘못 읽히는 것을 막는다 */
function noLines(o){const g=o.getContext('2d'),W=o.width,H=o.height,A=g.getImageData(0,0,W,H),d=A.data,D=new Uint8Array(W*H),X=new Uint8Array(W*H),L=Math.round(W/18);for(let i=0;i<D.length;i++)D[i]=d[i*4]<175?1:0;
  const run=(n,m,a,b)=>{for(let q=0;q<m;q++){let s=-1;for(let k=0;k<=n;k++){const on=k<n&&D[k*a+q*b];if(on){if(s<0)s=k}else if(s>=0){if(k-s>=L)for(let z=s;z<k;z++)X[z*a+q*b]=1;s=-1}}}};run(W,H,1,W);run(H,W,W,1);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(X[i]||X[i-1]||X[i+1]||X[i-W]||X[i+W])d[i*4]=d[i*4+1]=d[i*4+2]=235}g.putImageData(A,0,0);return o}

async function ocr(c,psm){const w=await worker();await w.setParameters({tessedit_pageseg_mode:psm});const r=await w.recognize(c,{},{text:true,blocks:true});const lines=[];
  for(const b of r.data.blocks||[])for(const p of b.paragraphs)for(const l of p.lines){const ch=[];l.words.forEach((o,i)=>{if(i)ch.push({t:' '});for(const s of o.symbols||[])ch.push({t:s.text,b:s.bbox})});lines.push(ch)}
  return{text:r.data.text||'',conf:r.data.confidence||0,lines}}
/* 주민등록번호 뒷자리 자리 찾기 */
function rrn(lines){const out=[];const cover=q=>{const b=q.filter(o=>o.b).map(o=>o.b);if(!b.length)return;const h=Math.max(...b.map(o=>o.y1-o.y0));out.push({x:Math.min(...b.map(o=>o.x0))-h*.25,y:Math.min(...b.map(o=>o.y0))-h*.25,w:Math.max(...b.map(o=>o.x1))-Math.min(...b.map(o=>o.x0))+h*.5,h:h*1.5})};
  for(const L of lines){const idx=[];let s='';L.forEach((o,i)=>{for(const ch of o.t){s+=ch;idx.push(i)}});let hit=false;
    for(const m of s.matchAll(/(\d[\d ]{4,8}\d\s*[-–—~=_.·:]\s*)([0-9OIlB*][0-9OIlBSZ ]{5,9})/g)){if(m[1].replace(/\D/g,'').length!==6)continue;const st=m.index+m[1].length;cover(L.slice(idx[st],idx[Math.min(st+m[2].trimEnd().length-1,idx.length-1)]+1));hit=true}
    if(!hit)for(const m of s.matchAll(/(?<!\d)\d{6}[1-8]\d{6}(?!\d)/g)){cover(L.slice(idx[m.index+6],idx[m.index+12]+1));hit=true}
    // 글자가 뭉개졌어도 '주민등록번호' 칸이면 앞 6자리 뒤 숫자를 가린다
    if(!hit){const m=/주\s*민\s*(등\s*록\s*)?번\s*호/.exec(s);if(m){const q=[];let n=0;for(let i=m.index+m[0].length;i<s.length;i++){if(/\d/.test(s[i]))n++;else if(/[가-힣]/.test(s[i])&&n)break;if(n>6&&s[i]!==' ')q.push(L[idx[i]])}if(q.length>=3)cover(q)}}}
  return out}
const paint=(c,bx)=>{const g=c.getContext('2d');g.fillStyle='#000';for(const b of bx)g.fillRect(b.x,b.y,b.w,b.h)};

/* ---------- 글에서 필요한 것 찾기 ---------- */
const TYPES=[['체험학습 신청서',/체험학습.{0,8}신청/],['체험학습 보고서',/체험학습.{0,8}(보고|결과)/],['진료확인서',/진료(사실)?확인|통원.{0,2}확인|입퇴원.{0,2}확인|진료확/],['진단서·소견서',/진단서|소견서/],['처방전',/처방전|질병분류기호/],['약봉투·영수증',/약제비|복약안내|조제약|약국|진료비.{0,8}영수/],['학부모 의견서',/(학부모|보호자)(의견|확인)서/],['담임 확인서',/담임(교사)?(의견|확인)서/],['결석신고서',/결석(신고서|신고|계|사유서|확인서)/],['공문·기타',/참가확인|출전확인|협조요청|부고|사망진단|청첩/]];
function docType(text){const c=text.replace(/[\s|]/g,'');const at=s=>{let b=null,p=1e9;for(const[t,r]of TYPES){const i=s.search(r);if(i>=0&&i<p){p=i;b=t}}return b};return at(c.slice(0,Math.max(70,c.length*.22)))||at(c)||''}
const JM=s=>[...s].flatMap(ch=>{const k=ch.charCodeAt(0)-0xAC00;return k>=0&&k<11172?[k/588|0,100+(k%588/28|0),200+k%28]:[ch]});
function dist(a,b){let p=b.map((_,i)=>i+1);p.unshift(0);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]}
function student(text,roster){const c=text.replace(/[^가-힣0-9]/g,''),sc=new Map(),add=(s,n)=>sc.set(s,(sc.get(s)||0)+n);
  const lab=[];for(const m of c.matchAll(/성명|이름|환자|학생|환자명/g))lab.push(m.index+m[0].length);
  for(const s of roster){const n=s.name.replace(/\s/g,'');if(n.length<2)continue;let i=c.indexOf(n);if(i>=0){let v=10;for(;i>=0;i=c.indexOf(n,i+1))if(lab.some(l=>i-l>=0&&i-l<=6))v=14;add(s,v);continue}
    const J=JM(n);let best=9;for(const l of lab)for(let k=0;k<=5;k++)for(const w of [n.length,n.length-1]){const t=c.slice(l+k,l+k+w);if(t.length<2||t.length<w)continue;best=Math.min(best,dist(JM(t),J))}
    if(best<=3&&n.length>=3)add(s,7-best*1.4)}
  const nm=/학년\D{0,3}\d{1,2}반(\d{1,2})번/.exec(c)||/(?<!\d)(\d{1,2})번(?!호)/.exec(c);if(nm){const s=roster.find(o=>o.no===+nm[1]);if(s)add(s,4)}
  const r=[...sc].sort((a,b)=>b[1]-a[1]);if(!r.length||(r[1]&&r[1][1]===r[0][1]))return null;return{s:r[0][0],sure:r[0][1]>=10}}
const pad=n=>String(n).padStart(2,'0');
function dates(text,today){const T=Date.parse(today),ok=(y,m,d)=>{if(m<1||m>12||d<1||d>31)return null;const t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1?`${y}-${pad(m)}-${pad(d)}`:null},near=(m,d)=>{const y=+today.slice(0,4);return[y-1,y,y+1].map(k=>ok(k,m,d)).filter(Boolean).sort((a,b)=>Math.abs(Date.parse(a)-T)-Math.abs(Date.parse(b)-T))[0]||null},sane=k=>k&&Date.parse(k)>T-400*864e5&&Date.parse(k)<T+150*864e5;
  const find=s=>{const o=[];const re=/(20\d\d)\s*[년.\-/,]\s*(\d{1,2})\s*[월.\-/,]\s*(\d{1,2})(?!\d)|(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*[일익임잃밀]|~\s*(\d{1,2})\s*일(?!\s*간)|(?<![\d.\-/])(\d{1,2})\s*(?:\/|\.(?=\s*\d{1,2}\.?\s*[(~]))\s*(\d{1,2})(?![\d/])/g;
    for(const m of s.matchAll(re)){let k;if(m[1])k=ok(+m[1],+m[2],+m[3]);else if(m[4])k=near(+m[4],+m[5]);else if(m[6]){const p=o[o.length-1];k=p&&ok(+p.k.slice(0,4),+p.k.slice(5,7),+m[6])}else k=near(+m[7],+m[8]);
      if(k&&!sane(k)&&m[1])k=near(+m[2],+m[3]);if(sane(k))o.push({k,i:m.index,e:m.index+m[0].length})}return o};
  const L=text.split('\n').map(s=>s.trim()).filter(Boolean),bad=/생년|주민|등록번호|교부|발행|발급|작성|신청일|제출/;
  const pair=(s,D)=>{for(let i=0;i+1<D.length;i++)if(/[~∼〜～]|부터|에서|\s[-–—]\s/.test(s.slice(D[i].e,D[i+1].i+1))&&D[i+1].k>=D[i].k&&Date.parse(D[i+1].k)-Date.parse(D[i].k)<62*864e5)return[D[i].k,D[i+1].k]};
  const len=s=>{const m=/(\d{1,2})\s*일\s*간/.exec(s);return m?+m[1]:0};
  const lbl=/기\s*간|결\s*석\s*(일|한\s*날)|일\s*시|일\s*자|진\s*료\s*일|날\s*짜/;
  for(let i=0;i<L.length;i++)if(lbl.test(L[i])&&!bad.test(L[i]))for(const s of [L[i],L[i]+' '+(L[i+1]||'')]){const D=find(s),p=pair(s,D);if(p)return{from:p[0],to:p[1],sure:true};if(D.length===2&&D[1].k>D[0].k&&Date.parse(D[1].k)-Date.parse(D[0].k)<31*864e5)return{from:D[0].k,to:D[1].k,sure:true};
    if(D.length){const half=/[~∼〜～]|부터|까지/.test(s)||len(s)>1||(s.match(/20\d\d/g)||[]).length>1||(s.match(/월/g)||[]).length>1;return{from:D[0].k,to:D[0].k,n:/[~∼〜～]|부터|까지/.test(s)?0:len(s),sure:!half}}}
  for(const s of L)if(!bad.test(s)){const p=pair(s,find(s));if(p)return{from:p[0],to:p[1],sure:true}}
  let z=null;for(const s of L){if(/생년|주민/.test(s))continue;const D=find(s);if(D.length&&(!z||(!bad.test(s)&&z.bad)))z={from:D[0].k,to:D[0].k,sure:false,bad:bad.test(s)}}return z}
const INF=/인플루엔자|독감|코로나|수두|수족구|볼거리|이하선염|성홍열|백일해|홍역|결핵|노로|유행성|감염병/;
function category(text,type){
  /* 네모 칸이 나란한 줄: 다른 칸은 모두 빈 네모인데 하나만 네모가 아니면 거기에 표시한 것 */
  const keep=[];for(const s of text.split('\n')){if(!/질\s*병/.test(s)||!/미\s*인\s*정/.test(s)){keep.push(s);continue}
    const t=s.replace(/\s/g,''),pos=[['질병',/질병/],['미인정',/미인정/],['기타',/기타/],['인정',/출석인정|(?<!미)인정/]].map(([n,r])=>[n,t.search(r)]).filter(p=>p[1]>0);
    const un=pos.filter(p=>!/[ㅁ□口ㅇ○◯]/.test(t[p[1]-1]));if(pos.length>=3&&un.length===1)return{v:un[0][0],sure:true}}
  text=keep.join('\n');
  const c=text.replace(/\s/g,'').replace(/질병분류|질병(결석)?출석/g,'');
  if(/체험학습/.test(type)||INF.test(c)||/경조사|조부상|조모상|부고|출전|생리통|생리결석|월경/.test(c))return{v:'인정'};
  if(/진료확인서|진단서|처방전|약봉투/.test(type)||/감기|몸살|고열|발열|복통|두통|장염|구토|설사|비염|골절|염좌|치과|병원/.test(c))return{v:'질병'};return null}
function reason(text,type){const c=text.replace(/\s/g,'');if(/체험학습/.test(type)){const m=/학습 *형태[ |:ㅣ\]]*([가-힣·,]{2,12})/.exec(text);return{v:'교외체험학습'+(m?`(${m[1].trim()})`:'')}}
  for(const s of text.split('\n')){const m=/(?:사\s*유|병\s*명|상\s*병\s*명?|진\s*단\s*명|증\s*상)\s*[)\]:：|ㅣl]*\s*(.+)$/.exec(s);if(!m||/^로|신고|같은/.test(m[1])||/같은\s*사\s*유/.test(s))continue;const v=m[1].replace(/[|ㅣ_\[\]{}<>]/g,' ').replace(/\([A-Z0-9][\d.A-Z ]{1,7}\)?/g,'').replace(/\s+/g,' ').trim();const ko=(v.match(/[가-힣]/g)||[]).length;if(ko>=2&&ko/v.replace(/\s/g,'').length>.55)return{v:v.slice(0,40)}}
  for(const[k,r]of [['독감',/인플루엔자|독감/],['코로나19',/코로나/],['수두',/수두/],['장염',/장염/],['감기·몸살',/감기|몸살|비염|인후염|편도/],['생리통',/생리통|월경/],['복통',/복통/]])if(r.test(c))return{v:k};return null}
const parse=(text,roster,today)=>{const type=docType(text),D=dates(text,today),c=text.replace(/\s/g,'').slice(0,60);return{type,student:student(text,roster),date:D,cat:category(text,type),reason:reason(text,type),kind:/조퇴(계|신청|확인|사유)/.test(c)?'조퇴':/지각(계|신청|확인|사유)/.test(c)?'지각':'결석'}};

return{load,turn,blobOf,parse,paint,
 /* 한 장을 서로 다른 방식으로 두세 번 읽고, 칸마다 많이 나온 답을 고른다 */
 async read(blob,roster,today){const c=await load(blob);let k=c,A;const T=Date.parse(today);
  const go=async(im,psm)=>{const r=await ocr(im,psm);return{...r,p:parse(r.text,roster,today)}},good=o=>o.p.type||o.p.student&&o.conf>60;
  const up=im=>{const a=skew(im);return Math.abs(a)>=1?turn(im,-a):im};
  k=up(c);A=await go(k,'6');
  if(!good(A)){let b={s:A.conf,k,A};for(const deg of [90,270,180]){const t=up(turn(c,deg)),o=await go(t,'6'),s=o.conf+(good(o)?50:0);if(s>b.s)b={s,k:t,A:o};if(good(o))break}k=b.k;A=b.A}
  const N=noLines(flat(k)),all=[A,await go(N,'6')];
  const vote=(f,key,w)=>{const m=new Map();for(const o of all){const v=o.p[f];if(!v)continue;const q=key(v),e=m.get(q)||{n:0,c:0,v};e.n+=w(v);e.c++;if(v.sure)e.v=v;m.set(q,e)}const l=[...m.values()].sort((a,b)=>b.n-a.n);return l[0]?{v:l[0].v,sure:l[0].c>1||l[0].n>=3&&!(l[1]&&l[1].n>=l[0].n),both:l[0].c>1,clash:!!(l[1]&&l[1].v.sure)}:null};
  const sum=()=>({type:vote('type',v=>v,()=>1),student:vote('student',v=>v.s.no+v.s.name,v=>v.sure?3:1),date:vote('date',v=>v.from+v.to,v=>(v.sure?3:.7)*(Math.abs(Date.parse(v.from)-T)>70*864e5?.3:1)+(v.to>v.from?1:0)),cat:vote('cat',v=>v.v,v=>v.sure?3:1),reason:vote('reason',v=>v.v.replace(/\s/g,''),v=>1+(v.v.length>4?.2:0))});
  let z=sum();if(!(z.type&&z.student&&z.student.both&&z.date&&z.date.both)){all.push(await go(N,'11'));z=sum();if(!z.type||!z.student||!z.date||!z.date.both){all.push(await go(k,'4'));z=sum()}}
  const bx=all.flatMap(o=>rrn(o.lines));paint(k,bx);const m=Math.min(1,1700/Math.max(k.width,k.height)),o=mk(k.width*m,k.height*m);o.getContext('2d').drawImage(k,0,0,o.width,o.height);
  const S=f=>z[f]&&{...z[f].v,sure:z[f].sure&&(f!=='date'||z[f].v.sure&&!z[f].clash)};   // 작성일·발행일에서 짐작한 날짜는 늘 '짐작'으로
  return{type:z.type?z.type.v:'',student:S('student'),date:S('date'),cat:S('cat'),reason:S('reason'),kind:(all.find(o=>o.p.kind!=='결석')||A).p.kind,masked:bx.length,blob:await blobOf(o)}},
 async pdf(file){const P=await import(base+'pdf/pdf.min.mjs');P.GlobalWorkerOptions.workerSrc=base+'pdf/pdf.worker.min.mjs';
  const task=P.getDocument({data:await file.arrayBuffer(),cMapUrl:base+'pdf/cmaps/',cMapPacked:true,wasmUrl:base+'pdf/wasm/',isEvalSupported:false}),d=await task.promise,out=[];
  for(let i=1;i<=Math.min(d.numPages,12);i++){const g=await d.getPage(i),v=g.getViewport({scale:1}),s=g.getViewport({scale:2200/Math.max(v.width,v.height)}),c=mk(s.width,s.height),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await g.render({canvasContext:x,viewport:s,canvas:c}).promise;out.push(await blobOf(c,.88))}
  const n=d.numPages;await task.destroy();out.total=n;return out},
 async bytes(b){return new Uint8Array(await b.arrayBuffer())},
 stop(){const w=wk;wk=null;w&&w.then(x=>x.terminate()).catch(()=>{})}
}})();
