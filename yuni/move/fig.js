/* 캐릭터와 동작 그림. 동작마다 pose/이름N.webp 를 차례로 보여 준다. n 이름, d 한 장면 시간(ms), s 순서, k 대표 장면, o 흔들림 */
(function(){
const R=Math.PI/180;
const A={
idle:{n:'서 있기',d:0,s:[1],k:0,o:'sway'},
note:{n:'적기',d:0,s:[1],k:0,o:'sway'},
march:{n:'제자리 걷기 박수',d:375,s:[1,2,3,2],k:0,o:''},
oneleg:{n:'한 발 서기',d:2600,s:[1,2],k:0,o:''},
linewalk:{n:'일자 걷기',d:800,s:[1,2],k:0,o:''},
elbow:{n:'팔꿈치와 무릎',d:1000,s:[1,2],k:0,o:''},
sock:{n:'공 던져 받기',d:130,s:[1,1,2,3,4,5,6,7,7],k:4,o:''},
sock1:{n:'한 발로 공 받기',d:130,s:[1,1,2,3,4,5,6,7,7],k:4,o:''},
sock2:{n:'공 두 개',d:150,s:[1,2,3,4,5,6,7,8,8,7,6,9,10,3,2,1],k:3,o:''},
toss:{n:'셔틀콕 던져 받기',d:130,s:[1,1,2,3,4,5,6,7,7],k:4,o:''},
toss1:{n:'한 발로 셔틀콕 받기',d:130,s:[1,1,2,3,4,5,6,7,7],k:4,o:''},
follow:{n:'따라 하기',d:800,s:[1,2,3,2],k:0,o:''},
warm:{n:'몸풀기',d:300,s:[1,2,1,2,3,3],k:0,o:''},
rbal:{n:'라켓 들고 한 발',d:0,s:[1],k:0,o:'sway'},
rcarry:{n:'셔틀콕 나르기',d:0,s:[1],k:0,o:'bob'},
shuttle:{n:'셔틀콕 튕기기',d:[380, 520],s:[1,2],k:1,o:''},
sidestep:{n:'옆걸음',d:480,s:[1,2],k:0,o:''},
swing:{n:'라켓 스윙',d:[700, 260, 800],s:[1,2,3],k:1,o:''},
rally:{n:'셔틀콕 치기',d:[800, 800],s:[1,2],k:1,o:''},
rope:{n:'줄넘기',d:330,s:[1,2],k:0,o:''},
run:{n:'달리기',d:170,s:[1,2,3,2],k:0,o:''},
squat:{n:'스쿼트',d:1300,s:[1,2],k:1,o:''},
lunge:{n:'런지',d:1300,s:[1,2],k:1,o:''},
kpush:{n:'무릎 푸시업',d:1100,s:[1,2],k:0,o:''},
push:{n:'푸시업',d:1100,s:[1,2],k:0,o:''},
plank:{n:'플랭크',d:0,s:[1],k:0,o:''},
hang:{n:'매달리기',d:0,s:[1],k:0,o:'hang'},
burpee:{n:'버피',d:[700, 600, 800, 600, 500],s:[1,2,3,2,4],k:1,o:''},
wall:{n:'벽에 공',d:700,s:[1,2],k:0,o:''},
ladder:{n:'사다리',d:330,s:[1,2],k:0,o:''},
hop:{n:'두 발 뛰기',d:330,s:[1,2],k:0,o:''},
hop1:{n:'한 발 뛰기',d:0,s:[1],k:0,o:'hop'},
jack:{n:'팔벌려뛰기',d:550,s:[1,2],k:1,o:''},
cross:{n:'걸으며 박수',d:550,s:[1,2],k:0,o:''},
turn:{n:'방향 바꾸기',d:900,s:[1,2],k:0,o:''},
throw:{n:'공 던지기',d:[900, 700],s:[1,2],k:0,o:''},
bat:{n:'야구 스윙',d:[900, 700],s:[1,2],k:1,o:''},
swim:{n:'수영',d:0,s:[1],k:0,o:'swim'},
bike:{n:'자전거',d:0,s:[1],k:0,o:'bob'},
hike:{n:'등산',d:0,s:[1],k:0,o:''},
stretch:{n:'스트레칭',d:1700,s:[1,2],k:0,o:''},
soccer:{n:'축구',d:[700, 800],s:[1,2],k:0,o:''},
dribble:{n:'농구',d:300,s:[1,2],k:0,o:''},
sockw:{n:'양말 신기',d:0,s:[1],k:0,o:''},
cups:{n:'물컵 나르기',d:0,s:[1],k:0,o:'bob'},
towel:{n:'수건 개기',d:0,s:[1],k:0,o:'sway'},
walk:{n:'걷기',d:420,s:[1,2],k:0,o:''},
brush:{n:'양치',d:0,s:[1],k:0,o:''},
egg:{n:'달걀 깨기',d:0,s:[1],k:0,o:''}
};
const pic=k=>A[k]||({wave:A.note,cheer:A.jack}[k]||A.idle),nameOf=a=>Object.keys(A).find(k=>A[k]==a);
const LOOK=[
{n:'첫걸음',at:0},
{n:'새싹 선수',at:1},
{n:'연습생',at:4,shoe:'red'},
{n:'운동장 단골',at:8,shoe:'red',top:'blue'},
{n:'후보 선수',at:14,shoe:'red',top:'blue',cap:'blue'},
{n:'주전 선수',at:21,shoe:'red',top:'red',cap:'red'},
{n:'팀의 에이스',at:29,shoe:'red',top:'navy',cap:'navy'},
{n:'주장',at:37,shoe:'red',top:'navy',cap:'navy',mark:1},
{n:'대표 선수',at:45,shoe:'red',top:'red',cap:'navy',mark:1,medal:'#d7dde2'},
{n:'챔피언',at:54,shoe:'gold',top:'gold',cap:'navy',mark:1,medal:'#ffcb3d'}];
const INK='#17120f',SHOE={red:'#d63a30',gold:'#ffbe28'},TOP={blue:['#2f74cc','#22579b'],red:['#d43a32','#9f2a24'],navy:['#263e80','#1a2b5c'],gold:['#f0b020','#b98412']},CAP={blue:['#2f74cc','#22579b','#86b4ea'],red:['#d43a32','#a02a24','#f08a80'],navy:['#2a4590','#1c3069','#6d86cf']};
function capGear(L){if(!L.cap)return'';const[c,d,l]=CAP[L.cap];return`<g stroke-linejoin="round" stroke-linecap="round">
<path d="M150 372Q300 318 470 330L452 368Q300 372 160 424Z" fill="#000" opacity=".28"/>
<path d="M139 350C116 246 178 148 330 130C500 112 628 184 632 338Q632 352 618 346C552 316 420 296 330 304C250 310 180 330 139 350Z" fill="${c}"/>
<path d="M470 142C588 180 630 250 632 338Q632 352 616 344C594 334 572 326 536 318C560 250 530 180 470 142Z" fill="${d}"/>
<path d="M176 256C190 200 236 168 286 158C250 186 222 220 214 262C204 280 172 276 176 256Z" fill="${l}" opacity=".75"/>
<path d="M352 130C300 176 262 236 258 306M352 130C440 160 500 230 508 312" fill="none" stroke="${INK}" stroke-width="5" opacity=".7"/>
<circle cx="232" cy="206" r="5" fill="${INK}" opacity=".7"/><circle cx="446" cy="196" r="5" fill="${INK}" opacity=".7"/>
<path d="M139 350C116 246 178 148 330 130C500 112 628 184 632 338Q632 352 618 346C552 316 420 296 330 304C250 310 180 330 139 350Z" fill="none" stroke="${INK}" stroke-width="10"/>
<path d="M330 132Q352 108 378 131Z" fill="${c}" stroke="${INK}" stroke-width="8"/>
<path d="M343 190L372 226L400 188M372 226L374 270" fill="none" stroke="${INK}" stroke-width="30"/><path d="M343 190L372 226L400 188M372 226L374 270" fill="none" stroke="#fff" stroke-width="17"/>
<path d="M146 346C210 312 360 288 482 306C492 322 470 338 446 340C330 330 214 356 120 410C84 426 60 404 74 384C92 364 118 358 146 346Z" fill="${c}" stroke="${INK}" stroke-width="10"/>
<path d="M120 410C84 426 60 404 74 384C160 350 330 316 478 322C470 336 458 339 446 340C330 330 214 356 120 410Z" fill="${d}"/>
<path d="M146 346C210 312 360 288 482 306C492 322 470 338 446 340C330 330 214 356 120 410C84 426 60 404 74 384C92 364 118 358 146 346Z" fill="none" stroke="${INK}" stroke-width="10"/></g>`}
/* 원 안의 배경. 단계가 오를수록 운동장에서 큰 경기장으로 간다 */
const seg=(y,c)=>{const h=Math.sqrt(152100-(y-640)*(y-640)).toFixed(0);return`<path d="M${420-h} ${y}A390 390 0 0 0 ${420+ +h} ${y}Z" fill="${c}"/>`};
const cloud=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-70 20C-90 20-92-8-66-10C-62-38-22-44-8-22C8-42 46-32 46-6C74-8 76 20 54 20Z" fill="#fff" opacity=".9"/>`;
const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0V-44H9V0Z" fill="#96603c"/><path d="M0-150C-34-150-46-124-44-112C-70-104-70-66-46-58C-34-36 34-36 46-58C70-66 70-104 44-112C46-124 34-150 0-150Z" fill="#6cab52"/><path d="M-44-112C-70-104-70-66-46-58C-34-36 34-36 46-58C10-52-30-62-44-112Z" fill="#54913f"/></g>`;
const sprout=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#4f9a3c"><path d="M-3 0V-34H3V0Z"/><path d="M0-32C-30-30-36-50-34-60C-12-62 0-50 0-32Z"/><path d="M0-32C30-30 36-50 34-60C12-62 0-50 0-32Z" fill="#6bbb52"/></g>`;
const stand_=(a,b)=>{let h=`<path d="M52 ${760}V600Q420 520 788 600V760Z" fill="${a}"/>`;for(let r=0;r<4;r++)for(let i=0;i<17;i++){const x=72+i*43.5+(r%2)*20,q=(x-420)/368;if(x<780)h+=`<circle cx="${x.toFixed(0)}" cy="${(590+r*38+q*q*34).toFixed(0)}" r="11" fill="${b[(i*3+r*5)%b.length]}"/>`}return h};
const lamp=x=>`<path d="M${x-4} 640V400H${x+4}V640Z" fill="#8fa0c4"/><rect x="${x-44}" y="352" width="88" height="52" rx="6" fill="#8fa0c4"/>`+[-28,0,28].map(d=>`<circle cx="${x+d}" cy="378" r="11" fill="#fff7cf"/>`).join('');
const field=(g,c)=>seg(760,g)+`<path d="M116 880L420 790L724 880Q590 1020 420 1030Q250 1020 116 880Z" fill="${c}"/><path d="M420 796L150 876M420 796L690 876" stroke="#fff" stroke-width="7"/><path d="M420 784L442 796L420 808L398 796Z" fill="#fff"/>`;
const SCENE=[
()=>['#dfeaf0',cloud(200,440,.8)+seg(800,'#cdd9cf')],
()=>['#cfeaf7',cloud(690,460,.8)+seg(790,'#a9d98a')+sprout(110,812,1)+sprout(196,900,1.2)+sprout(668,846,1.25)+sprout(738,800,.9)],
()=>['#cfeaf7',cloud(170,430,.8)+tree(130,768,.9)+tree(716,768,1)+seg(766,'#a9d98a')+seg(810,'#d9705f')+'<path d="M80 858H760M126 920H714" stroke="#fff" stroke-width="7"/>'],
()=>['#bfe2f7',cloud(690,420,.9)+tree(104,756,1.1)+tree(208,756,.8)+'<path d="M580 756V640H770V756" fill="none" stroke="#fff" stroke-width="11"/><path d="M612 640V756M644 640V756M676 640V756M708 640V756M740 640V756M580 670H768M580 700H766M580 730H764" stroke="#fff" stroke-width="3" opacity=".8"/>'+seg(756,'#e0b57c')+'<path d="M84 850H756" stroke="#fff" stroke-width="7"/>'],
()=>['#bfe2f7',cloud(170,420,.8)+tree(120,766,.8)+tree(720,766,.9)+field('#8fcb72','#dba870')],
()=>['#bfe2f7',cloud(160,410,.8)+'<path d="M54 764V690H786V764Z" fill="#2f7a55"/><path d="M60 690H780" stroke="#ffd34d" stroke-width="8"/><rect x="590" y="560" width="150" height="100" rx="8" fill="#23423a"/><path d="M620 660V692M710 660V692" stroke="#23423a" stroke-width="10"/><path d="M612 592H718M612 624H718" stroke="#ffd34d" stroke-width="9" stroke-dasharray="16 12"/>'+field('#8fcb72','#dba870')],
()=>['#a9d8f5',cloud(180,390,.8)+stand_('#5b76a8',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#8fcb72','#dba870')],
()=>['#a9d8f5',stand_('#5b76a8',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+'<path d="M92 440Q420 330 748 440" fill="none" stroke="#fff" stroke-width="5"/>'+[[120,430],[190,412],[640,410],[710,428]].map((q,i)=>`<path d="M${q[0]} ${q[1]}L${q[0]+44} ${q[1]-(i<2?10:-12)}L${q[0]+26} ${q[1]+46}Z" fill="${['#e8685c','#ffd34d','#ffd34d','#e8685c'][i]}"/>`).join('')+field('#8fcb72','#dba870')],
()=>['#2b3c74',lamp(120)+lamp(720)+stand_('#3f5596',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#6fae5c','#c79660')],
()=>{let f='';for(const[x,y,c,r]of[[130,450,'#ffd34d',62],[712,440,'#ff8a7a',66],[640,330,'#8fd0ff',44],[210,330,'#a7e58c',44]])for(let i=0;i<10;i++)f+=`<path d="M${(x+Math.sin(i*36*R)*r*.4).toFixed(0)} ${(y-Math.cos(i*36*R)*r*.4).toFixed(0)}L${(x+Math.sin(i*36*R)*r).toFixed(0)} ${(y-Math.cos(i*36*R)*r).toFixed(0)}" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`;return['#22305f',f+stand_('#3f5596',['#f4c9a4','#fff','#e8685c','#ffd34d','#86b4ea'])+field('#6fae5c','#c79660')]}];
const mark=L=>L.mark&&!L.medal?`<path d="M372 762A25 27 0 1 0 372 798" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M372 762A25 27 0 1 0 372 798" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`:'';
const medal=L=>L.medal?`<path d="M338 700L396 838L462 700" fill="none" stroke="${INK}" stroke-width="30" stroke-linejoin="round"/><path d="M338 700L396 838L462 700" fill="none" stroke="#f4f5f5" stroke-width="16" stroke-linejoin="round"/><path d="M338 700L396 838L462 700" fill="none" stroke="#d43a32" stroke-width="6" stroke-linejoin="round"/><circle cx="396" cy="864" r="36" fill="${L.medal}" stroke="${INK}" stroke-width="9"/><path d="M371 868A25 25 0 0 1 396 839" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>${L.cap&&L.medal=='#ffcb3d'?'<path d="M388 852L400 846V882" fill="none" stroke="#17120f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>':''}`:'';
/* 보내 준 그림 그대로 쓰는 캐릭터. kind: run 달리기, stand 서기 / mode: disc 원 배경, scene 운동장 그림, go·jump 움직임 */
function char(kind,st,mode,cls){
 const L=LOOK[st]||LOOK[0],scene=mode=='scene',disc=/disc/.test(mode||''),k=scene?1:.86+.14*st/9;let back='',body,front='';
 if(disc){const s=(SCENE[st]||SCENE[0])();back=`<circle cx="420" cy="640" r="390" fill="${s[0]}"/>${s[1]}`}
 const im=n=>`<image href="c-${n}.webp" width="832" height="1240"/>`;
 if(kind=='stand')body='<image href="c-stand.webp" x="-55" y="150" width="960" height="1050"/>';
 else{body=im('run')+(L.top?im('top-'+L.top):'')+(L.shoe?im('shoe-'+L.shoe):'');front=mark(L)+medal(L)+capGear(L)}
 const sh=scene?'':`<ellipse class="csh" cx="440" cy="1196" rx="230" ry="26" fill="rgba(20,35,29,.18)"/>`;
 return `<svg class="fig chr ${mode||''} ${cls||''}" viewBox="${scene?'0 20 832 1220':'20 10 800 1220'}" ${scene?'preserveAspectRatio="xMidYMid slice"':''} aria-hidden="true">${scene?'<image href="c-scene.webp" width="832" height="1240"/>':''}${back}${sh}<g transform="translate(${(430*(1-k)).toFixed(1)} ${(1196*(1-k)).toFixed(1)}) scale(${k.toFixed(3)})"><g class="cmv">${body}${front}</g></g></svg>`}
const V='?v=5';
function html(k,s,cls,anim){const a=pic(k),n=nameOf(a),u=i=>`<image href="pose/${n}${i}.webp${V}" width="200" height="194"`;
 if(!anim)return`<svg class="fig ${cls||''}" viewBox="0 0 200 194" data-fig="${n}" aria-hidden="true">${u(a.s[a.k])}/></svg>`;
 return`<svg class="fig ${cls||''}" viewBox="0 0 200 194" data-fig="${n}" data-live="1" aria-hidden="true"><g class="mv-${a.o}">${[...new Set(a.s)].map(i=>u(i)+` data-i="${i}" ${i==a.s[a.k]?'':'visibility="hidden"'}/>`).join('')}</g></svg>`}
const live=new Set();let tm=0;
function tick(){const now=performance.now();for(const e of live){if(!e.isConnected){live.delete(e);continue}const a=A[e.dataset.fig],D=Array.isArray(a.d)?a.d:a.s.map(()=>a.d),all=D.reduce((x,y)=>x+y,0);let t=(now-e._t)%all,j=0;while(t>=D[j])t-=D[j++];const i=a.s[j];if(e._i!==i){e._i=i;e.querySelectorAll('image').forEach(m=>m.setAttribute('visibility',+m.dataset.i==i?'visible':'hidden'))}}if(!live.size){clearInterval(tm);tm=0}}
window.FIG={A,LOOK,char,html,scan:root=>{root.querySelectorAll('svg[data-live]').forEach(e=>{if(A[e.dataset.fig].s.length>1&&!live.has(e)){e._t=performance.now();live.add(e)}});if(live.size&&!tm)tm=setInterval(tick,40)}};
})();
