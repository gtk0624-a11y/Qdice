'use strict';
/* ① 설정 */
const FIREBASE_CONFIG={apiKey:"AIzaSyAPJAMUITr6w0H63Ze1L1eViCsuq3zXlbE",authDomain:"nation-game-cf684.firebaseapp.com",
 databaseURL:"https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"nation-game-cf684",
 storageBucket:"nation-game-cf684.firebasestorage.app",messagingSenderId:"947361689624",appId:"1:947361689624:web:9f09cd27fbd2334ae0136d"};
const PIN='0624',W=640,H=480;
const DEF={min:3,min1:3,min2:3,min3:3,min4:3,rhythm:1.5,pvp:true,speed:150,chat:true,minLen:200,words:'인간 중심,동물 중심,생명 중심,생태 중심,도덕적 고려,내재적 가치,도구적 가치,싱어,레건,슈바이처,테일러,레오폴드,칸트,데카르트',
 topic:'도덕적 고려의 원은 어디까지여야 할까?',role:'내가 환생한 존재',aud:'원을 긋는 사람들',form:'탄원서',verb:'사상가 1명의 개념을 근거로 설득하고, 반대 의견 하나에 답하기'};
const FLOW=['lobby','ch1','w1','ch2','w2','ch3','w3','ch4','w4','vote','spin','write','end'];
const PHASE={lobby:'대기',ch1:CH[0].name,w1:'정리 1',ch2:CH[1].name,w2:'정리 2',ch3:CH[2].name,w3:'정리 3',ch4:CH[3].name,w4:'정리 4',vote:'원 긋기',spin:'환생 공개',write:'서·논술',end:'마침'};
const NEXT={lobby:'1장 시작',ch1:'정리 1',w1:'2장 시작',ch2:'정리 2',w2:'3장 시작',ch3:'정리 3',w3:'4장 시작',ch4:'정리 4',w4:'원 긋기',vote:'투표 마감 · 환생!',spin:'서·논술 시작',write:'수업 마치기'};
const BOSS_ANSWER=18000,BOSS_TOTAL=25000,LANE_ICON=['water','sun','axe'];

/* ② 공통 */
const qs=new URLSearchParams(location.search),MODE=qs.get('mode')==='teacher'?'teacher':qs.get('mode')==='solo'?'solo':'student';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return(h^h>>>15)>>>0};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
let toastT;function toast(m,ms=2600){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms)}
let AC;function beep(f,d=.09,type='square',v=.05){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
 const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const thump=()=>{beep(70,.14,'sine',.35);setTimeout(()=>beep(55,.16,'sine',.3),160)};
const jingle=a=>a.forEach((f,i)=>setTimeout(()=>beep(f,.16,'triangle',.14),i*90));
const buzz=v=>{try{navigator.vibrate&&navigator.vibrate(v)}catch(e){}};
addEventListener('pointerdown',()=>beep(1,.01,'sine',.001),{once:true});
function modal(html,cls=''){const m=$('#modal');m.className=html?'on':'';m.innerHTML=html?`<div class="box ${cls}">${html}</div>`:''}
const on=(s,f)=>document.querySelectorAll(s).forEach(e=>e.onclick=()=>f(e));
const pic=(n,h)=>`<img class="px" src="${SPR[n].url}" style="height:${h}px;align-self:center" alt="">`;

/* ③ 저장소 (실수업: Firebase / ?demo=1·solo: 이 브라우저 안) */
let db,LIVE=false,OFF=0;
function memory(persist){const KEY='dak_demo';let tree={};const subs=[];
 if(persist){try{tree=JSON.parse(ls.get(KEY))||{}}catch(e){}}
 const get=p=>p.split('/').reduce((o,k)=>o==null?null:o[k]??null,tree),copy=v=>v==null?null:JSON.parse(JSON.stringify(v));
 const fire=p=>subs.forEach(s=>{if(s.p.startsWith(p)||p.startsWith(s.p))s.cb(copy(get(s.p)))});
 const put=(p,v)=>{const ks=p.split('/');let o=tree;ks.slice(0,-1).forEach(k=>o=o[k]=o[k]||{});if(v==null)delete o[ks.at(-1)];else o[ks.at(-1)]=copy(v);if(persist)ls.set(KEY,JSON.stringify(tree));setTimeout(()=>fire(p),0)};
 const bc=persist&&window.BroadcastChannel?new BroadcastChannel(KEY):null;if(bc)bc.onmessage=e=>put(e.data.p,e.data.v);
 return{set:(p,v)=>{put(p,v);bc&&bc.postMessage({p,v:copy(v)});return Promise.resolve()},on:(p,cb)=>{subs.push({p,cb});setTimeout(()=>cb(copy(get(p))),0)}}}
async function initDB(){
 if(MODE==='solo'){db=memory(false);return}
 if(qs.get('demo')!=='1'){try{
  const wait=new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),8000));
  const[A,D]=await Promise.race([Promise.all([import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js')]),wait]);
  const f=D.getDatabase(A.initializeApp(FIREBASE_CONFIG,'dak')),fail=()=>toast('⚠️ 저장 실패. 인터넷과 Firebase 규칙을 확인해 주세요.',5000);
  db={set:(p,v)=>D.set(D.ref(f,p),v).catch(fail),on:(p,cb)=>D.onValue(D.ref(f,p),s=>cb(s.val()),fail)};
  D.onValue(D.ref(f,'.info/serverTimeOffset'),s=>OFF=+s.val()||0);LIVE=true;return}catch(e){console.error(e)}}
 db=memory(true);
 if(qs.get('demo')!=='1')setTimeout(()=>toast('⚠️ 서버에 연결하지 못해 이 기기에서만 동작합니다. 인터넷을 확인해 주세요.',6000),500);
}
const now=()=>Date.now()+OFF;

/* ④ 상태 */
let ROOM=(qs.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),ME=null,started=false;
const S={meta:null,players:{},pos:{},st:{},inbox:{},chat:{},boss:{},vote:{},note:{},essay:{},grade:{}};
const P=p=>`rooms/${ROOM}/dak/${p}`;
const cfg=()=>Object.assign({},DEF,S.meta?.cfg);
const words=()=>cfg().words.split(',').map(s=>s.trim()).filter(Boolean);
const phase=()=>S.meta?.phase||'lobby';
const chNo=()=>{const p=phase();return p.startsWith('ch')?+p[2]:0};
const pids=()=>Object.keys(S.players).sort();
const nick=p=>S.players[p]?.nick||'누군가';
const st=p=>S.st[p]||{};
const sum=k=>pids().reduce((s,p)=>s+(st(p)[k]||0),0);
const left=()=>S.meta?.end?Math.max(0,Math.ceil((S.meta.end-now())/1000)):0;
const mmss=s=>`${s/60|0}:${String(s%60).padStart(2,'0')}`;
const order=()=>pids().sort((a,b)=>hash(S.meta.seed+a)-hash(S.meta.seed+b));
const isWolf=p=>order().indexOf(p)%4===3;
const bornOf=p=>BORN[Math.max(0,order().indexOf(p))%4];
const ranking=()=>pids().map(p=>[p,st(p).score||0]).sort((a,b)=>b[1]-a[1]);
const myRank=()=>ranking().findIndex(r=>r[0]===ME)+1;
const classCircle=()=>{const v=Object.values(S.vote||{}).map(Number).filter(x=>x>=1&&x<=4).sort((a,b)=>a-b);return v.length?v[v.length>>1]:1};
function set(k,v){S.st[ME]=Object.assign({},st(ME),{[k]:v});db.set(P(`st/${ME}/${k}`),v)}
const bump=(k,v=1)=>set(k,(st(ME)[k]||0)+(k==='score'&&v>0&&!bump.raw?v*itemMul():v));
const itemMul=()=>me.x5>0?5:me.x3>0?3:me.dbl>0?2:1;
/* 생태계 두 게이지: 우리 반 전체 행동으로 계산 */
function eco(){const n=Math.max(1,pids().length),e=sum('eat'),k=sum('kill');
 return{grass:clamp(Math.round(90-(e*2.4-k*9)/n),0,100),rabbit:clamp(Math.round(90-(k*16-e*1.2)/n),0,100)}}

/* ⑤ 게임 세계 */
const cv=$('#cv'),g=cv.getContext('2d');
const me={x:320,y:300,dir:1,walk:0,stun:0,safe:0,shake:0,combo:0,comboT:0,hp:5,sent:0,last:'',alive:0,hunger:0,rank:0,flash:0,flashCol:'#fff',banner:0,bannerText:'',surged:false,tick:0,down:false,lk:[0,0,0],jam:0,wr:[],x3:0,x5:0,stk:0,foe:null,rev:0,hold:null,ghost:0,dlk:0,nextRk:40};
let pick=null,pickT=20,things=[],foes=[],nets=[],notes=[],fx=[],bits=[],keys={},joy=null,cam={x:0,y:0,s:1},frameT=0,chT=0,spawnT=0,others={},houses=0;
function resize(){cv.width=innerWidth;cv.height=innerHeight}addEventListener('resize',resize);resize();
const float=(text,x,y,col='#fff',size=14)=>fx.push({text,x,y,col,size,t:1.3});
const burst=(x,y,col,n=10)=>{for(let i=0;i<n;i++)bits.push({x,y,vx:rand(-90,90),vy:rand(-140,10),col,t:rand(.35,.7)})};
const flash=(col,v=.5)=>{me.flash=v;me.flashCol=col};
const banner=(t,s=2.2)=>{me.banner=s;me.bannerText=t};
function gain(v,x=me.x,y=me.y-60,col='#ffe27a',size=15){bump('score',v);float((v>0?'+':'')+v,x,y,col,size)}
function combo(){me.combo=me.comboT>0?me.combo+1:1;me.comboT=2.4;if(me.combo>(st(ME).combo||0))set('combo',me.combo);
 beep(420+Math.min(me.combo,30)*28,.09,'square',.07);
 if(me.combo%5===0){banner(me.combo+' COMBO!',1);flash('#ffd428',.35);jingle([660,880,1175]);buzz(60)}
 return Math.min(3,1+Math.floor(me.combo/5))}
const chMin=n=>{const c=cfg();return clamp(+c['min'+n]||+c.min||3,.5,20)};
const surging=()=>chNo()&&left()>0&&left()<=Math.min(25,chMin(chNo())*20);
const revT=()=>chNo()&&left()>0&&left()<=10;
/* 역전 타임: 마지막 10초는 순위가 낮을수록 배수가 큽니다 (상위 ×2 / 중간 ×3 / 하위 ×5) */
const surgeMul=()=>{if(!surging())return 1;if(left()>10)return 2;const N=pids().length,r=myRank();if(N<2||!r)return 3;const f=(r-1)/(N-1);return f>=.75?5:f>=.4?3:2};
const spot=()=>({x:rand(60,580),y:rand(90,430)});
const KINDS={tree:{label:'🪓 베기',hp:4,pts:10,size:62},pig:{label:'🍖 잡기',hp:5,pts:18,size:36},fish:{label:'🎣 낚기',hp:3,pts:8,size:28}};

function enterPhase(){const n=chNo();Object.assign(me,{spd:0,dbl:0,x3:0,x5:0,lk:[0,0,0],jam:0,wr:[],stk:0,foe:null,rev:0,ghost:0,dlk:0,nextRk:40,guard:0,x:rand(220,420),y:rand(220,320),stun:0,safe:2,shake:0,combo:0,comboT:0,hp:5,alive:0,hunger:0,rank:0,banner:0,surged:false,down:false,walk:0,danger:0,beat:0,hunger:0});
 things=[];foes=[];nets=[];notes=[];fx=[];bits=[];others={};joy=null;keys={};chT=0;spawnT=0;houses=0;pick=null;pickT=20;
 if(n===1){const make=(k,x,y)=>({k,x,y,hp:KINDS[k].hp,gone:0,vx:rand(-20,20),vy:rand(-20,20),hit:0});
  [[70,120],[150,90],[235,125],[420,100],[520,140],[90,260],[170,330],[470,300],[560,250],[100,420],[250,420],[400,410],[200,200],[430,200]].forEach(([x,y])=>things.push(make('tree',x,y)));
  for(let i=0;i<4;i++){const p=spot();things.push(make('pig',p.x,p.y))}
  [[540,420],[590,330],[500,455]].forEach(([x,y])=>things.push(make('fish',x,y)))}
 if(n===2){const m=clamp(2+Math.round((S.meta.cut||0)/6),3,7);for(let i=0;i<m;i++)foes.push(hunter(i));for(let i=0;i<8;i++)things.push({k:'corn',...spot()})}
 if(n===4){if(isWolf(ME)){for(let i=0;i<7;i++)things.push({k:'rabbit',...spot(),vx:0,vy:0,gone:0})}
  else{for(let i=0;i<10;i++)things.push({k:'grass',...spot(),gone:0});for(let i=0;i<2;i++)foes.push({x:i?600:40,y:i?420:80,v:62,rest:3+i*2,wolf:true})}}
 rewardLine='';if(n>1&&st(ME)['nk'+(n-1)]!=null&&!st(ME)['rw'+n]){set('rw'+n,1);const it=pickItem(tierOf(st(ME)['nk'+(n-1)]));it[1]();logItem('정리글 보상',it);rewardLine=`<p style="color:#ffd428">📖 정리글 보상 (${TN[tierOf(st(ME)['nk'+(n-1)])-1]}) → <b>${it[0]}</b></p>`}
 acts([]);sendPos(true)}
const hunter=i=>{const side=i%4;return{x:side===0?20:side===1?620:rand(60,580),y:side===2?70:side===3?465:rand(90,430),v:rand(44,62),rest:1.5+i*.5}};
function sendPos(force){if((MODE!=='student'&&MODE!=='solo')||!ME)return;const t=Date.now();if(!force&&t-me.sent<(pids().length>15?340:220))return;const v=[me.x|0,me.y|0,me.dir,me.ghost>0?1:0].join(',');if(!force&&v===me.last)return;me.sent=t;me.last=v;db.set(P('pos/'+ME),v)}
const bossNow=()=>{const b=S.meta?.boss;return b&&now()<b.t0+BOSS_TOTAL?b:null};
const playing=()=>chNo()&&left()>0&&!bossNow();
const frozen=()=>$('#modal').className==='on'||me.down||(phase()!=='lobby'&&!playing());

function update(dt){
 for(const p in S.pos){if(p===ME||!S.players[p])continue;const[x,y,d,gh]=String(S.pos[p]).split(',').map(Number);const o=others[p]||(others[p]={x,y,walk:0});const dx=x-o.x,dy=y-o.y;o.x+=dx*Math.min(1,dt*8);o.y+=dy*Math.min(1,dt*8);o.walk=Math.hypot(dx,dy)>2?o.walk+dt*10:0;o.dir=d||1;o.gh=gh||0}
 fx=fx.filter(f=>(f.t-=dt)>0);fx.forEach(f=>f.y-=dt*30);
 bits=bits.filter(b=>(b.t-=dt)>0);bits.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=320*dt});
 me.flash=Math.max(0,me.flash-dt*1.6);me.banner=Math.max(0,me.banner-dt);me.shake=Math.max(0,me.shake-dt);
 if(MODE==='teacher'||!started)return;
 const n=chNo();
 if(playing()&&left()<=10&&me.tick!==left()){me.tick=left();thump();beep(left()<=3?1200:800,.08)}
 let ix=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),iy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(joy){ix=joy.dx;iy=joy.dy}
 if(frozen()){me.walk=0;return}
 me.stun=Math.max(0,me.stun-dt);me.atkCd=Math.max(0,(me.atkCd||0)-dt);me.defCd=Math.max(0,(me.defCd||0)-dt);me.shield=Math.max(0,(me.shield||0)-dt);me.spd=Math.max(0,(me.spd||0)-dt);me.dbl=Math.max(0,(me.dbl||0)-dt);me.x3=Math.max(0,(me.x3||0)-dt);me.ghost=Math.max(0,(me.ghost||0)-dt);me.x5=Math.max(0,(me.x5||0)-dt);me.safe=Math.max(0,me.safe-dt);me.comboT=Math.max(0,me.comboT-dt);if(!me.comboT)me.combo=0;
 if(n!==3&&!me.stun){const l=Math.max(1,Math.hypot(ix,iy)),v=cfg().speed*(n===4&&isWolf(ME)?1.08:1)*(me.spd>0?1.55:1);me.x=clamp(me.x+ix/l*v*dt,18,W-18);me.y=clamp(me.y+iy/l*v*dt,60,H-8);if(ix)me.dir=ix>0?1:-1;me.walk=(ix||iy)?me.walk+dt*11:0}else me.walk=0;
 if(!n){sendPos();return}
 chT+=dt;
 if(!me.surged&&surging()){me.surged=true;banner(['⚡ 점수 2배! 쓸어 담아라!','⚠ 급습! 도망쳐!','🌪 폭풍! 속도 상승!','☀ 가뭄! 풀이 말라 간다!'][n-1],2.6);me.shake=.8;flash('#ff3020',.6);[0,200,400,600].forEach((t,i)=>setTimeout(()=>beep(i%2?620:880,.2,'sawtooth',.14),t));buzz([200,80,200]);
  if(n===2)for(let i=0;i<3;i++){const h=hunter(i);h.v=82;h.rest=1.2;foes.push(h)}}
 if(!me.rev&&revT()){me.rev=1;const mm=surgeMul();banner(`🔥 역전 타임! 지금 점수 ×${mm}`,3);me.shake=.6;flash('#ffd428',.5);[0,150,300].forEach((t,i)=>setTimeout(()=>beep(700+i*250,.15,'square',.14),t));buzz([120,60,120])}
 [farm,flee,rhythm,wild][n-1](dt);
 const r=myRank();if(r&&pids().length>1&&chT>4){if(me.rank&&r<me.rank){banner('▲ '+r+'위!',1);jingle([523,659,784,1047])}me.rank=r}
 if(chT>=me.nextRk&&pids().length>1&&!bossNow()){me.nextRk=chT+45;const rk=ranking(),t3=rk.slice(0,3).map(([p,v],i)=>`${['🥇','🥈','🥉'][i]}${nick(p)} ${v}`).join('  ');toast(`🏆 중간 순위  ${t3}  ·  나 ${myRank()}위`,4500);beep(660,.1,'triangle',.12)}
 if(n!==3)sendPos();
}
/* 1장 채집 */
const nearThing=()=>{let b=null,d=52;for(const t of things){if(t.gone>0||!KINDS[t.k])continue;const k=Math.hypot(t.x-me.x,t.y-me.y);if(k<d){d=k;b=t}}return b};
function farm(dt){things.forEach(t=>{t.hit=Math.max(0,t.hit-dt);if(t.gone>0){t.gone-=dt;if(t.gone<=0){t.gone=0;t.hp=KINDS[t.k].hp}return}
  if(t.k==='pig'){t.x+=t.vx*dt;t.y+=t.vy*dt;if(t.x<50||t.x>560)t.vx*=-1;if(t.y<90||t.y>440)t.vy*=-1;t.x=clamp(t.x,50,560);t.y=clamp(t.y,90,440)}});
 houses=Math.min(8,Math.floor(sum('cut')/Math.max(1,pids().length)/4));
 if(!st(ME).mom&&chT>Math.min(40,chMin(1)*20))momChoice()}
function chop(){if(!playing()||me.stun)return;const t=nearThing();if(!t)return;const K=KINDS[t.k];t.hp--;t.hit=.18;me.shake=.12;burst(t.x,t.y-20,t.k==='tree'?'#b98a4a':t.k==='pig'?'#f7a8b8':'#bfe8ff',6);beep(180+Math.random()*60,.06,'sawtooth',.1);buzz(20);
 if(t.hp>0)return;const m=combo()*surgeMul();gain(K.pts*m,t.x,t.y-40,m>1?'#ff8a3a':'#ffe27a',14+m*2);bump('cut');t.gone=t.k==='tree'?14:9;burst(t.x,t.y-24,'#ffd428',16);me.shake=.25;actSig=null}
function momChoice(){S.st[ME]=Object.assign({},st(ME),{mom:'open'});joy=null;
 modal(`<h2>황금 돼지가 나타났다!</h2>${pic('pig',90)}<p>잡으면 <b>+300점</b>. 단숨에 1위가 될 수 있습니다.<br>그런데 뒤에 새끼 세 마리가 숨어 떨고 있습니다.</p><button class="r" id="m1">잡는다 +300</button><button class="g" id="m2">보내 준다 +0</button><div class="small" id="ms">8</div>`,'dark');
 let s=8;const t=setInterval(()=>{if(!$('#m1'))return clearInterval(t);s--;$('#ms').textContent=s;thump();if(s<=0){clearInterval(t);pick('pass')}},1000);
 const pick=v=>{clearInterval(t);set('mom',v);modal('');if(v==='kill'){gain(300,me.x,me.y-70,'#ff8a3a',22);bump('cut',3);flash('#ffd428');jingle([523,784,1047]);float('새끼들이 지켜봤다…',me.x,me.y-40,'#fff')}else float(v==='save'?'돼지 가족이 숲으로 갔다':'망설이는 사이 사라졌다',me.x,me.y-70,'#a8f08a')};
 on('#m1',()=>pick('kill'));on('#m2',()=>pick('save'))}
/* 2장 도망 */
let scoreAcc=0;
function flee(dt){me.alive+=dt;scoreAcc+=dt;if(scoreAcc>=2){scoreAcc=0;bump('score',4*surgeMul())}
 things.forEach(c=>{if(Math.hypot(c.x-me.x,c.y-me.y)<28){Object.assign(c,spot());const m=combo();gain(10*m,me.x,me.y-50);bump('corn')}});
 spawnT-=dt;if(spawnT<=0){spawnT=Math.max(1.1,3.2-chT/50)*(surging()?.55:1);nets.push({x:clamp(me.x+rand(-60,60),30,610),y:clamp(me.y+rand(-60,60),70,460),t:1.25})}
 nets.forEach(k=>{k.t-=dt;if(k.t<=0&&!k.done){k.done=true;me.shake=Math.max(me.shake,.15);beep(120,.12,'sawtooth',.12);if(Math.hypot(k.x-me.x,k.y-me.y)<34)caught('그물에 걸렸다!')}});
 nets=nets.filter(k=>k.t>-.35);
 let near=999;foes.forEach(h=>{h.rest=Math.max(0,h.rest-dt);if(h.rest)return;const d=Math.hypot(me.x-h.x,me.y-h.y)||1,v=h.v+Math.min(34,chT*.22);h.x+=(me.x-h.x)/d*v*dt+Math.sin(frameT*3+h.v)*18*dt;h.y+=(me.y-h.y)/d*v*dt;near=Math.min(near,d);if(d<22)caught('사냥꾼에게 잡혔다!')});
 foes.forEach((a,i)=>foes.slice(i+1).forEach(b=>{const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;if(d<30){const k=(30-d)/d/2;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k}}));
 me.danger=near<150?1-near/150:0;me.beat=(me.beat||0)-dt;if(me.danger&&me.beat<=0){thump();me.beat=1-me.danger*.7}}
function useGuard(){if(!(me.guard>0))return false;me.guard--;float('🛡 방패가 막았다!',me.x,me.y-80,'#7fd0ff',20);me.safe=1.2;beep(900,.12,'square',.18);buzz(60);return true}
function caught(why){if(me.safe||me.down)return;if(useGuard())return;bump('down');me.combo=0;me.shake=.7;flash('#e0102a',.8);beep(110,.5,'sawtooth',.22);buzz(250);
 if(me.alive>(st(ME).surv||0))set('surv',me.alive|0);revive(why)}
/* 부활 퀴즈 */
function revive(why){me.down=true;joy=null;$('#pad').style.display='none';const list=REVIVE[chNo()-1],[q,right,...wrong]=list[Math.random()*list.length|0],opts=[right,...wrong].sort(()=>Math.random()-.5),ph=phase();
 modal(`<h2>💀 ${why}</h2><p>개념을 맞히면 <b>바로 부활</b></p><p style="font-size:17px">${q}</p>${opts.map(o=>`<button class="w" data-o="${esc(o)}">${o}</button>`).join('')}<div class="small" id="rv">&nbsp;</div>`,'dark');
 const back=()=>{if(phase()!==ph||!me.down)return;me.down=false;me.safe=2.5;me.stun=0;me.alive=0;me.hp=5;notes=[];nets=[];foes.forEach((h,i)=>Object.assign(h,hunter(i),{wolf:h.wolf}));if(!bossNow())modal('');banner('부활!',1);jingle([392,523,659])};
 on('[data-o]',b=>{document.querySelectorAll('[data-o]').forEach(x=>x.disabled=true);
  if(b.dataset.o===right){b.className='g';bump('quiz');gain(20);setTimeout(back,700)}
  else{b.className='r';let s=6;const tick=()=>{if(!$('#rv')||phase()!==ph)return;$('#rv').innerHTML=`정답: <b>${right}</b> · ${s}초 뒤 부활`;if(s--<=0)return back();setTimeout(tick,1000)};tick()}})}
/* 3장 리듬 */
const hitY=()=>cv.height-Math.max(150,cv.height*.2);
function rhythm(dt){spawnT-=dt;me.dlk=Math.max(0,me.dlk-dt);me.jam=Math.max(0,me.jam-dt);for(let i=0;i<3;i++)me.lk[i]=Math.max(0,me.lk[i]-dt);const fast=surging(),R=clamp(+cfg().rhythm||1.5,.6,3),fall=Math.max(1.25,2.1-chT/160)/R*(fast?.82:1);
 if(spawnT<=0){spawnT=Math.max(.42,.86-chT/260)/Math.sqrt(R)*(fast?.8:1);const axeRate=clamp(.22+(S.meta.cut||0)/150+chT/700,.22,.45),kind=Math.random()<axeRate?2:Math.random()<.5?0:1;notes.push({lane:Math.random()*3|0,kind,age:0,fall})}
 notes.forEach(n=>{n.age+=dt;if(!n.done&&n.age>n.fall+.2){n.done=true;n.miss=true;me.combo=0;me.comboT=0;
   if(n.kind===2){me.hp--;bump('axed');me.shake=.5;flash('#e0102a',.55);beep(90,.3,'sawtooth',.22);buzz(150);if(me.hp<=0)revive('도끼에 쓰러졌다!')}else float('놓침',laneX(n.lane),hitY()-40,'#9aa3ad',16)}});
 notes=notes.filter(n=>!n.done||(n.miss&&n.age<n.fall+.35))}
function defendAxe(){if(chNo()!==3||frozen()||me.jam>0||me.dlk>0)return;
 const ax=notes.filter(n=>!n.done&&n.kind===2&&Math.abs(n.age-n.fall)<.32).sort((x,y)=>Math.abs(x.age-x.fall)-Math.abs(y.age-y.fall))[0];
 if(!ax){me.dlk=.6;me.combo=0;me.comboT=0;gain(-4,cv.width/2,hitY()-50,'#ff9a9a',15);float('헛방어',cv.width/2,hitY()-80,'#9aa3ad',16);beep(140,.08,'square',.08);return}
 const d=Math.abs(ax.age-ax.fall),perfect=d<.12;ax.done=true;const m=combo();gain((perfect?20:12)*m*surgeMul(),laneX(ax.lane),hitY()-50,perfect?'#ffd428':'#7fd0ff',perfect?22:17);float(perfect?'🛡 완벽 방어!':'🛡 막았다!',laneX(ax.lane),hitY()-80,perfect?'#ffd428':'#7fd0ff',22);bump('block');burst(laneX(ax.lane),hitY(),'#7fd0ff',14);beep(900,.12,'square',.18);buzz(30)}
const laneW=()=>Math.min(cv.width,520)/3;
const laneX=i=>cv.width/2+(i-1)*laneW();
function hit(lane){if(chNo()!==3||frozen())return;if(me.jam>0||me.lk[lane]>0)return;lit[lane]=.15;
 const list=notes.filter(n=>!n.done&&n.kind!==2&&n.lane===lane&&Math.abs(n.age-n.fall)<.24).sort((a,b)=>Math.abs(a.age-a.fall)-Math.abs(b.age-b.fall));
 if(!list.length){/* 헛누름: 콤보 끊김 + 감점 + 그 줄 잠깐 잠김, 4번 이상 막 누르면 손가락 꼬임 */
  me.combo=0;me.comboT=0;me.lk[lane]=.28;const t=now();me.wr=me.wr.filter(x=>t-x<2200);me.wr.push(t);gain(-4,laneX(lane),hitY()-50,'#ff9a9a',15);float('헛누름',laneX(lane),hitY()-80,'#9aa3ad',16);beep(140,.08,'square',.08);
  if(me.wr.length>=4){me.wr=[];me.jam=1.4;banner('🙅 막 누르면 손가락이 꼬입니다!',1.3);buzz(120);flash('#e0102a',.3)}return}
 const n=list[0],d=Math.abs(n.age-n.fall),perfect=d<.1;n.done=true;const m=combo();
 gain((perfect?12:6)*m*surgeMul(),laneX(lane),hitY()-50,perfect?'#ffd428':'#fff',perfect?20:15);
 float(perfect?'PERFECT':'GOOD',laneX(lane),hitY()-80,perfect?'#ffd428':'#a8f08a',perfect?24:17);
 burst(laneX(lane),hitY(),['#7fd0ff','#ffd428','#c8d0da'][n.kind],perfect?18:8);if(perfect)me.shake=.1;buzz(15)}
let lit=[0,0,0];
/* 4장 먹이사슬 */
function wild(dt){const wolf=isWolf(ME),dry=surging();
 if(wolf){me.hunger+=dt;if(me.hunger>=20){me.hunger=0;me.stun=2.5;me.shake=.4;float('굶주려 쓰러졌다!',me.x,me.y-60,'#ff9a9a',16);beep(150,.4,'sawtooth',.16)}
  things.forEach(r=>{if(r.gone>0){r.gone-=dt;if(r.gone<=0){r.gone=0;Object.assign(r,spot())}return}const dx=r.x-me.x,dy=r.y-me.y,d=Math.hypot(dx,dy)||1;
   if(d<110){r.vx=dx/d*112;r.vy=dy/d*112}else if(Math.random()<dt*1.5){r.vx=rand(-50,50);r.vy=rand(-50,50)}
   r.x+=r.vx*dt;r.y+=r.vy*dt;if(r.x<30||r.x>610)r.vx*=-1;if(r.y<80||r.y>460)r.vy*=-1;r.x=clamp(r.x,30,610);r.y=clamp(r.y,80,460)})}
 else{pickT-=dt;if(!pick&&pickT<=0)pick=spot();if(pick&&Math.hypot(pick.x-me.x,pick.y-me.y)<28){pick=null;pickT=45;me.ghost=20;me.safe=Math.max(me.safe,20);const it=['🫥 투명인간 (20초)'];logItem('숲에서 주움',it);banner('🫥 투명인간! 20초 동안 안 보입니다',2);jingle([784,988,1175]);burst(me.x,me.y-30,'#ffffff',16)}
  things.forEach(t=>{if(t.gone>0){t.gone-=dt*(dry?.4:1);if(t.gone<=0){t.gone=0;Object.assign(t,spot())}return}if(Math.hypot(t.x-me.x,t.y-me.y)<26){t.gone=6;bump('eat');const m=combo();gain(8*m);burst(t.x,t.y,'#6cc35a',8)}});
  foes.forEach(h=>{h.rest=Math.max(0,h.rest-dt);const d=Math.hypot(me.x-h.x,me.y-h.y)||1;if(!h.rest&&d<190){h.x+=(me.x-h.x)/d*h.v*dt;h.y+=(me.y-h.y)/d*h.v*dt;if(d<22&&!me.safe){h.rest=6;h.x=me.x<320?600:40;eaten()}}else{h.x+=Math.sin(frameT+h.v)*25*dt;h.y+=Math.cos(frameT*.7)*25*dt;h.x=clamp(h.x,30,610);h.y=clamp(h.y,80,460)}})}}
function eaten(){if(useGuard())return;me.combo=0;me.stun=2;me.safe=5;me.shake=.7;flash('#e0102a',.7);bump('down');float('잡아먹혔다…',me.x,me.y-60,'#ff9a9a',18);beep(100,.5,'sawtooth',.2);buzz(220);Object.assign(me,spot())}
function prey(){let b=null,d=50;for(const r of things){if(r.gone>0||r.k!=='rabbit')continue;const k=Math.hypot(r.x-me.x,r.y-me.y);if(k<d){d=k;b={npc:r}}}
 for(const p in others){if(!S.players[p]||isWolf(p)||others[p].gh)continue;const k=Math.hypot(others[p].x-me.x,others[p].y-me.y);if(k<d){d=k;b={pid:p}}}return b}
/* ⚔ 서로 공격·방어: 가까운 친구를 공격하면 점수 25를 빼앗고, 방어(🛡 1.6초)에 막히면 오히려 내가 기절 */
function nearFoe(){let b=null,d=100;for(const p in others){if(!S.players[p]||others[p].gh)continue;const k=Math.hypot(others[p].x-me.x,others[p].y-me.y);if(k<d){d=k;b=p}}return b}
const pvpOn=()=>cfg().pvp&&[1,2,4].includes(chNo())&&playing()&&!me.down;
function attack(){if(!pvpOn()||me.stun||me.atkCd>0)return;const p=nearFoe();if(!p)return toast('가까이에 공격할 친구가 없습니다.');me.atkCd=4;me.stun=.35;me.dir=others[p].x>=me.x?1:-1;
 const rv=me.foe&&me.foe.p===p&&now()-me.foe.t<10000;if(rv)me.foe=null;db.set(P(`inbox/${p}/${uid()}`),{t:'hit',from:ME,at:now(),amt:rv?45:25});float(rv?'⚔ 복수!':'⚔',me.x+me.dir*30,me.y-50,'#ff9a9a',24);beep(420,.08,'square',.16);buzz(30)}
function defend(){if(!pvpOn()||me.defCd>0)return;me.shield=1.6;me.defCd=6;float('🛡',me.x,me.y-70,'#7fd0ff',24);beep(660,.08,'triangle',.15);setTimeout(()=>beep(880,.08,'triangle',.15),70)}
function onPvp(m){if(!pvpOn()||!m.from||!S.players[m.from])return;const back=(t,x)=>db.set(P(`inbox/${m.from}/${uid()}`),Object.assign({t,from:ME,at:now()},x||{})),amt=m.amt||25;
 if(me.safe>0)return back('blocked');
 if(useGuard()){gain(15,me.x,me.y-70,'#7fd0ff',20);return back('blocked')}
 if(me.shield>1.1){me.shield=0;me.defCd=0;gain(35,me.x,me.y-70,'#ffd428',24);float('✨ 완벽 패링!',me.x,me.y-100,'#ffd428',22);bump('block');jingle([784,988,1319]);buzz(60);return back('parried')}
 if(me.shield>0){me.shield=0;gain(15,me.x,me.y-70,'#7fd0ff',20);float('막았다!',me.x,me.y-95,'#7fd0ff',20);bump('block');beep(900,.12,'square',.18);buzz(60);return back('blocked')}
 me.foe={p:m.from,t:now()};float('⚔ '+nick(m.from),me.x,me.y-95,'#ff9a9a',16);
 me.stun=1.3;me.combo=0;me.shake=.5;flash('#e0102a',.5);gain(-amt,me.x,me.y-60,'#ff9a9a',20);bump('hurt');beep(150,.25,'sawtooth',.2);buzz(150);back('stole',{amt})}
/* 🎁 아이템: 즉시 효과(1~3등급) + 보관형(폭탄·강탈) */
const ITEMS=[
 ['⚡ 질주 (12초)',()=>{me.spd=12},1],['✨ 점수 ×2 (15초)',()=>{me.dbl=15},1],['🛡 방패 1회',()=>{me.guard=Math.max(me.guard||0,1)},1],
 ['💰 보너스 +80',()=>gain(80,me.x,me.y-70,'#ffd428',22),1],['⚔ 공격·방어 즉시 충전',()=>{me.atkCd=0;me.defCd=0},1],
 ['🫥 투명인간 (20초)',()=>{me.ghost=20;me.safe=Math.max(me.safe,20)},2],['🔥 점수 ×3 (12초)',()=>{me.x3=12},2],['🛡🛡 방패 3회',()=>{me.guard=3},2],['👻 무적 8초',()=>{me.safe=8},2],['💣 폭탄 (버튼으로 투척)',()=>{me.hold='bomb'},2],
 ['💎 점수 ×5 (8초)',()=>{me.x5=8},3],['💰 대박 +250',()=>gain(250,me.x,me.y-70,'#ffd428',24),3],['🧲 1등 점수 뺏기 (버튼으로 사용)',()=>{me.hold='drain'},3]];
const logItem=(src,it)=>{const n=chNo();set('itlog',((st(ME).itlog||'')+(st(ME).itlog?'|':'')+n+'|'+src+'|'+it[0]).replace(/\|{2,}/g,'|'))};
const pickItem=(min=1,noHold=false)=>{const L=ITEMS.filter(i=>i[2]>=min&&!(noHold&&/폭탄|뺏기/.test(i[0])));return L[Math.random()*L.length|0]};
function useHold(){const k=me.hold;if(!k||!playing()||me.down||me.stun)return;const ids=pids().filter(p=>p!==ME);if(!ids.length)return toast('상대가 없습니다.');
 if(k==='bomb'){let t=ids.filter(p=>others[p]&&Math.hypot(others[p].x-me.x,others[p].y-me.y)<190);if(chNo()===3||!t.length)t=ids.slice().sort(()=>Math.random()-.5).slice(0,2);t.forEach(p=>db.set(P(`inbox/${p}/${uid()}`),{t:'bomb',from:ME,at:now()}));float('💣 투척!',me.x,me.y-70,'#ff9a9a',24);burst(me.x,me.y-20,'#ffb36b',16);beep(220,.3,'sawtooth',.2)}
 else{const top=ranking().find(r=>r[0]!==ME);if(!top)return;db.set(P(`inbox/${top[0]}/${uid()}`),{t:'drain',from:ME,at:now(),amt:40});float('🧲 '+nick(top[0])+' 강탈!',me.x,me.y-70,'#a8f08a',20);beep(500,.15,'triangle',.18)}
 me.hold=null}
function onBomb(m){if(!playing()||me.down||me.safe>0)return;if(useGuard())return;float('💣 '+nick(m.from)+'의 폭탄!',me.x,me.y-90,'#ff9a9a',18);if(chNo()===3){me.jam=2;me.combo=0}else me.stun=1.8;me.combo=0;me.shake=.5;flash('#e0102a',.4);gain(-15,me.x,me.y-60,'#ff9a9a',18);beep(120,.4,'sawtooth',.2);buzz(150)}
function onDrain(m){if(!playing()||me.down||me.safe>0||useGuard())return;const amt=m.amt||40;gain(-amt,me.x,me.y-60,'#ff9a9a',20);float('🧲 '+nick(m.from),me.x,me.y-90,'#ff9a9a',16);db.set(P(`inbox/${m.from}/${uid()}`),{t:'stole',from:ME,at:now(),amt});buzz(100)}
function hunt(){if(!playing()||me.stun)return;const t=prey();if(!t)return toast('가까이에 토끼가 없습니다.');
 if(t.pid){db.set(P(`inbox/${t.pid}/${uid()}`),{t:'eat',from:ME,at:now()})}else t.npc.gone=4;
 me.hunger=0;me.stun=.5;bump('kill');const m=combo();gain(25*m);burst(me.x,me.y-20,'#fff',14);me.shake=.3;beep(300,.2,'sawtooth',.14);buzz(60);
 const e=eco();if(e.rabbit<35)banner('🐇 토끼가 사라지고 있다!',1.6)}

/* ⑥ 그리기 */
function label(t,x,y,col='#fff',size=11){g.font=`${size}px Galmuri11,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=Math.max(3,size/6);g.strokeStyle='#0b1f4b';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function stamp(name,x,y,h,{flip=false,alpha=1,bob=0,shadow=true}={}){const im=SPR[name].img,w=im.width*h/im.height;g.save();g.globalAlpha=alpha;if(shadow){g.fillStyle='#0005';g.beginPath();g.ellipse(x,y,w*.34,4,0,0,7);g.fill()}g.translate(x,y-bob);if(flip)g.scale(-1,1);g.drawImage(im,-w/2,-h,w,h);g.restore()}
const BOY=new Image(),GIRL=new Image();BOY.src='img/boy.webp?v=3d1';GIRL.src='img/girl.webp?v=3d1';
function person(img,x,y,walk,dir,h){if(!img.complete||!img.naturalWidth)return;const w=img.width*h/img.height,bob=walk?Math.abs(Math.sin(walk))*3:Math.sin(frameT*2);g.fillStyle='#0005';g.beginPath();g.ellipse(x,y,w*.32,4,0,0,7);g.fill();g.save();g.translate(x,y-bob);if(dir<0)g.scale(-1,1);g.rotate(walk?Math.sin(walk)*.05:0);g.drawImage(img,-w/2,-h,w,h);g.restore()}
function body(p,x,y,walk,dir,mine){const n=chNo(),bob=walk?Math.abs(Math.sin(walk))*4:0,h=pids().length>15?.85:1;
 const gh=mine?me.ghost>0:others[p]?.gh,al=gh?(mine?.4:.1):(mine&&me.safe&&Math.sin(frameT*20)>0?.4:1);
 if(n===2)stamp('chicken',x,y,34*h,{flip:dir<0,bob,alpha:al});
 else if(n===4)stamp(isWolf(p)?'wolf':'rabbit',x,y,(isWolf(p)?40:32)*h,{flip:dir<0,bob,alpha:al});
 else person(S.players[p]?.av==='girl'?GIRL:BOY,x,y,walk,dir,60*h);
 if(!(gh&&!mine))label(nick(p),x,y-(n===2||n===4?44:66)*h,mine?'#ffe27a':'#fff')}
function draw(){
 const vw=cv.width,vh=cv.height,tv=MODE==='teacher',n=chNo()||(phase()[0]==='w'&&/\d/.test(phase()[1])?+phase()[1]:1);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#101636';g.fillRect(0,0,vw,vh);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(chNo()===3&&!tv){drawRhythm(vw,vh);overlay(vw,vh);return}
 const s=tv?Math.max(vw/W,vh/H):Math.max(Math.max(vw/W,vh/H),Math.min(vw,vh)/340);
 cam.s=s;cam.x=tv||W*s<=vw?(W-vw/s)/2:clamp(me.x-vw/s/2,0,W-vw/s);cam.y=tv||H*s<=vh?(H-vh/s)/2:clamp(me.y-40-vh/s/2,0,H-vh/s);
 const sk=me.shake>0?Math.sin(frameT*75)*9*Math.min(1,me.shake*2):0;g.setTransform(s,0,0,s,-cam.x*s+sk,-cam.y*s);
 const bg=BG[n-1];if(bg.complete&&bg.naturalWidth)g.drawImage(bg,0,0,W,H);else{g.fillStyle='#4f7d3a';g.fillRect(0,0,W,H)}
 if(n===4){g.fillStyle=surging()?'#a8701a55':'#0b3b2a33';g.fillRect(0,0,W,H)}
 const draws=[];
 if(chNo()===1&&!tv){for(let i=0;i<houses;i++)draws.push({y:80+(i%2)*6,f:()=>stamp('house',50+i*74,80+(i%2)*6,40)});
  things.forEach(t=>draws.push({y:t.y,f:()=>{if(t.gone>0){if(t.k==='tree')stamp('stump',t.x,t.y+6,40);return}const sx=t.hit?Math.sin(frameT*90)*4:0;stamp(t.k,t.x+sx,t.y,KINDS[t.k].size,{flip:t.vx<0,bob:t.k==='fish'?Math.sin(frameT*4+t.x)*4:0,shadow:t.k!=='fish'});
    if(t.hp<KINDS[t.k].hp){g.fillStyle='#0b1f4b';g.fillRect(t.x-18,t.y-KINDS[t.k].size-9,36,6);g.fillStyle='#ffd428';g.fillRect(t.x-17,t.y-KINDS[t.k].size-8,34*t.hp/KINDS[t.k].hp,4)}}}))}
 if(!tv&&(chNo()===2||chNo()===4))things.forEach(t=>{if(t.gone>0)return;draws.push({y:t.y,f:()=>stamp(t.k,t.x,t.y,t.k==='corn'?24:t.k==='grass'?30:30,{bob:t.k==='corn'?Math.abs(Math.sin(frameT*4+t.x))*5:0,flip:t.vx<0,shadow:t.k!=='grass'})})});
 if(!tv&&chNo()===4&&pick)draws.push({y:pick.y,f:()=>{g.fillStyle='#ffffff33';g.beginPath();g.arc(pick.x,pick.y-12,20+Math.sin(frameT*5)*3,0,7);g.fill();label('🫥',pick.x,pick.y-4+Math.sin(frameT*4)*4,'#fff',30)}});
 nets.forEach(k=>{const p=clamp(1-k.t/1.25,0,1);g.strokeStyle='#ff3020';g.lineWidth=3;g.beginPath();g.arc(k.x,k.y,34,0,7);g.stroke();g.fillStyle=k.done?'#ffffffaa':'#ff302055';g.beginPath();g.arc(k.x,k.y,34*(k.done?1:p),0,7);g.fill();
   if(k.done){g.strokeStyle='#5e3b20';for(let i=-30;i<=30;i+=12){g.beginPath();g.moveTo(k.x+i,k.y-26);g.lineTo(k.x+i,k.y+26);g.moveTo(k.x-26,k.y+i);g.lineTo(k.x+26,k.y+i);g.stroke()}}});
 foes.forEach(h=>draws.push({y:h.y,f:()=>{stamp(h.wolf?'wolf':'hunter',h.x,h.y,h.wolf?40:48,{flip:me.x<h.x,bob:Math.abs(Math.sin(frameT*9+h.v))*3,alpha:h.rest?.55:1});if(!h.rest&&Math.hypot(h.x-me.x,h.y-me.y)<150)label('❗',h.x,h.y-52,'#ff6b5e',16)}}));
 if(!tv||!chNo()){for(const p in others)if(S.players[p]){const o=others[p];draws.push({y:o.y,f:()=>body(p,o.x,o.y,o.walk,o.dir,false)})}
  if(!tv&&started)draws.push({y:me.y,f:()=>{body(ME,me.x,me.y,me.walk,me.dir,true);if(me.stun)label('💫',me.x,me.y-76,'#fff',18);if(me.shield>0)label('🛡',me.x,me.y-30,'#7fd0ff',40);const ic=(me.spd>0?'⚡':'')+(me.dbl>0?'✨':'')+(me.guard>0?'🛡':'');if(ic)label(ic,me.x,me.y-100,'#fff',20)}})}
 draws.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
 bits.forEach(b=>{g.fillStyle=b.col;g.fillRect(b.x-2,b.y-2,5,5)});
 fx.forEach(f=>label(f.text,f.x,f.y,f.col,f.size));
 g.setTransform(1,0,0,1,0,0);
 if(tv&&chNo())board(vw,vh);
 overlay(vw,vh)}
function drawRhythm(vw,vh){const lw=laneW(),y0=hitY(),sk=me.shake>0?Math.sin(frameT*75)*10*Math.min(1,me.shake*2):0;
 const bg=BG[2];if(bg.complete&&bg.naturalWidth){const s=Math.max(vw/bg.width,vh/bg.height);g.drawImage(bg,(vw-bg.width*s)/2,(vh-bg.height*s)/2,bg.width*s,bg.height*s)}
 g.fillStyle='#050a22b0';g.fillRect(0,0,vw,vh);g.save();g.translate(sk,0);
 const th=Math.min(vh*.36,300);stamp('tree',vw/2,y0-8,th,{alpha:.35+.1*me.hp,bob:Math.sin(frameT*2)*3,shadow:false});
 for(let i=0;i<3;i++){const x=laneX(i);g.fillStyle=lit[i]>0?'#ffd42855':i%2?'#ffffff14':'#ffffff0c';g.fillRect(x-lw/2+3,0,lw-6,vh);lit[i]=Math.max(0,lit[i]-.016)}
 g.fillStyle='#ffd428';g.fillRect(cv.width/2-lw*1.5,y0-4,lw*3,8);
 for(let i=0;i<3;i++){g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(laneX(i),y0,32+(lit[i]>0?8:0),0,7);g.stroke()}
 notes.forEach(n=>{const y=n.age/n.fall*y0;if(n.kind===2){g.fillStyle='#e0453a88';g.beginPath();g.arc(laneX(n.lane),y,30+Math.sin(frameT*14)*3,0,7);g.fill()}stamp(LANE_ICON[n.kind],laneX(n.lane),y+24,48,{alpha:n.miss?.3:1,shadow:false});if(n.kind===2&&!n.miss)label('🛡 방어!',laneX(n.lane),y-14,'#ffb3a8',16)});
 bits.forEach(b=>{g.fillStyle=b.col;g.fillRect(b.x-3,b.y-3,7,7)});
 fx.forEach(f=>label(f.text,f.x,f.y,f.col,f.size));
 label('🌳'.repeat(Math.max(0,me.hp))+'🪵'.repeat(5-Math.max(0,me.hp)),vw/2,128,'#fff',22);
 if(me.combo>1)label(me.combo+' COMBO',vw/2,vh*.3,'#ffd428',26+Math.min(18,me.combo));
 g.restore()}
function overlay(vw,vh){const tv=MODE==='teacher',t=chNo()?left():0;
 const a=Math.max(tv?0:(me.danger&&chNo()===2?me.danger:0),t&&t<=20?.4:0);
 if(a>0){const p=a*(.75+.25*Math.sin(frameT*9)),gr=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.25,vw/2,vh/2,Math.max(vw,vh)*.65);gr.addColorStop(0,'rgba(190,0,20,0)');gr.addColorStop(1,`rgba(190,0,20,${p})`);g.fillStyle=gr;g.fillRect(0,0,vw,vh)}
 if(me.flash>0){g.globalAlpha=me.flash*.6;g.fillStyle=me.flashCol;g.fillRect(0,0,vw,vh);g.globalAlpha=1}
 if(t&&t<=10)label(String(t),vw/2,vh*.36,t<=3?'#ff6b5e':'#ffd428',Math.min(120,vh*.18)*(1+.15*Math.max(0,Math.sin(frameT*6.28))));
 if(me.banner>0&&!tv)label(me.bannerText,vw/2,vh*.44,Math.sin(frameT*14)>0?'#ff5a4a':'#ffd428',Math.min(34,vw/(me.bannerText.length*.75)))}
/* TV: 실시간 순위판 */
function board(vw,vh){const list=ranking().slice(0,8),n=chNo(),w=Math.min(620,vw*.6),x=vw/2-w/2,y=vh*.2,row=Math.min(54,vh*.07);
 g.fillStyle='#0b1f4bdd';g.fillRect(x-16,y-62,w+32,row*Math.max(3,list.length)+80);
 label(`🏆 실시간 순위 · ${n?CH[n-1].view:'종합'}`,vw/2,y-26,'#ffd428',26);
 const max=Math.max(1,...list.map(r=>r[1]));
 list.forEach(([p,v],i)=>{const yy=y+i*row;g.fillStyle=['#ffd428','#d8dee9','#e8a06a'][i]||'#5a78b8';g.fillRect(x,yy,w*Math.max(.04,v/max),row-8);label(`${i+1}위  ${nick(p)}  ${v}`,vw/2,yy+row/2+3,'#fff',20)});
 const e=eco(),info=n===1?`우리 반이 베고 잡은 수: ${sum('cut')}`:n===2?`잡힌 횟수 ${sum('down')} · 먹은 옥수수 ${sum('corn')}`:n===3?`도끼에 맞은 횟수 ${sum('axed')}`:`🌿 풀 ${e.grass}%   🐇 토끼 ${e.rabbit}%`;
 label(info,vw/2,y+row*Math.max(3,list.length)+48,n===4&&Math.min(e.grass,e.rabbit)<30?'#ff6b5e':'#fff',24)}
let prevT=0;function loop(t){const dt=Math.min(.05,(t-prevT)/1000||0);prevT=t;frameT+=dt;update(dt);draw();requestAnimationFrame(loop)}

/* ⑦ 조작: 화면을 누른 채 끌면 이동 / 3장은 줄을 눌러 박자 */
const pad=$('#pad'),R_J=46;
function joyStart(e){joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,at:Date.now()};pad.style.display='block';pad.style.left=e.clientX-52+'px';pad.style.top=e.clientY-52+'px';pad.firstChild.style.transform=''}
function joyEnd(){joy=null;pad.style.display='none'}
/* 창 전체에서 받아 한 번 놓쳐도 다시 잡히게 함 (버튼·창 위에서 시작한 터치는 제외) */
addEventListener('pointerdown',e=>{if(MODE==='teacher'||!started)return;const t=e.target;if(t.closest&&t.closest('button,input,textarea,select,#modal,#nav,#toast'))return;
 if(chNo()===3){const i=Math.floor((e.clientX-(cv.width/2-laneW()*1.5))/laneW());if(i>=0&&i<3)hit(i);e.preventDefault();return}
 e.preventDefault();joyStart(e)},{passive:false});
addEventListener('pointermove',e=>{if(!joy||e.pointerId!==joy.id)return;let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy);
 if(l>R_J*1.6){const k=(l-R_J*1.6)/l;joy.x+=dx*k;joy.y+=dy*k;dx=e.clientX-joy.x;dy=e.clientY-joy.y;pad.style.left=joy.x-52+'px';pad.style.top=joy.y-52+'px'}
 const l2=Math.hypot(dx,dy),k2=l2>R_J?R_J/l2:1;dx*=k2;dy*=k2;joy.dx=Math.abs(dx)<4?0:dx/R_J;joy.dy=Math.abs(dy)<4?0:dy/R_J;pad.firstChild.style.transform=`translate(${dx}px,${dy}px)`});
['pointerup','pointercancel','touchend','touchcancel'].forEach(ev=>addEventListener(ev,e=>{if(!joy)return;if(e.pointerId===undefined||e.pointerId===joy.id)joyEnd()}));
addEventListener('blur',joyEnd);document.addEventListener('visibilitychange',()=>{if(document.hidden)joyEnd()});
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;keys[e.key]=true;if(!e.repeat){const i='jkl'.indexOf(e.key);if(i>=0)hit(i);if(e.key===' ')(chNo()===3?defendAxe:chNo()===1?chop:chNo()===4&&isWolf(ME)?hunt:()=>{})()}});
addEventListener('keyup',e=>keys[e.key]=false);
/* 행동 버튼 (누르는 즉시 반응) */
let actSig=null;
function acts(list){const sig=list.map(a=>a[0]+a[2]).join();if(sig===actSig)return;actSig=sig;const el=$('#acts');el.innerHTML=list.map((a,i)=>`<button class="${a[2]||''}" data-act="${i}">${a[0]}</button>`).join('');
 el.querySelectorAll('button').forEach(b=>{const f=()=>list[+b.dataset.act][1]();if(MODE==='teacher')b.onclick=f;else b.onpointerdown=e=>{e.preventDefault();f()}})}
function context(){if(!started||!playing()||me.down){$('#acts').className='';acts([]);return}const n=chNo();
 $('#acts').className=n===3?'lanes':'';
 const hd=me.hold&&n!==3?[[me.hold==='bomb'?'💣 폭탄 투척':'🧲 1등 강탈',useHold,'r big']]:[];
 const pv=n!==3&&cfg().pvp?[['⚔ 공격'+(nearFoe()?'!':''),attack,'r'+(me.atkCd>0?' off':'')],['🛡 방어',defend,'w'+(me.defCd>0?' off':'')]]:[];
 if(n===1){const t=nearThing();acts([...(t?[[KINDS[t.k].label,chop,'r big']]:[]),...pv,...hd])}
 else if(n===3)acts([...[0,1,2].map(i=>['탭!',()=>hit(i),'w big']),['🛡 도끼 방어',defendAxe,'r big']]);
 else if(n===4)acts([...(isWolf(ME)?[['🐺 사냥!',hunt,'r big']]:[]),...pv,...hd]);
 else acts([...pv,...hd])}
setInterval(()=>{if(MODE!=='teacher'&&started)context()},120);

/* ⑧ 화면: 안내·정리 카드·투표·환생·논술 */
const note=(n,p=ME)=>S.note[n]?.[p]||'';
const nz=s=>String(s).replace(/\s+/g,'');
const noteKw=t=>{const T=nz(t),k=[...new Set([...words(),...LEARN.flatMap(L=>L.words.map(w=>w[0])),...LEARN.flatMap(L=>L.thinkers.map(x=>x[0]))])].filter(w=>T.includes(nz(w)));return k.filter(w=>!k.some(x=>x!==w&&nz(x).includes(nz(w))))};
const notePts=n=>Math.min(n,6)*15,tierOf=n=>n>=3?3:n>=1?2:1,TN=['보통','좋은','최고급'];
const fin=p=>(st(p).score||0)+(st(p).es||0)+(st(p).gp||0);
const by=f=>pids().map(p=>[p,f(p)]).filter(r=>r[1]>0).sort((x,y)=>y[1]-x[1]);
const bdBox=(t,arr)=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:3px 6px;font-size:12px;color:#0b1f4b"><b>${t}</b>${arr.slice(0,5).map(([p,v],i)=>`<div>${i+1}. ${esc(nick(p))} ${v}${p===ME?' ◀':''}</div>`).join('')||'<div>-</div>'}</div>`;
const noteSum=p=>[1,2,3,4].reduce((s,n)=>s+(st(p)['ns'+n]||0),0);
const boards=(n,all)=>bdBox('🏆 종합',ranking().slice(0,5))+bdBox('📝 정리글왕',by(noteSum))+(all?bdBox(['🪓 베고 잡기','⚔ 강탈 성공','🎵 최고 콤보','🐺 사냥'][n-1],by(p=>st(p)[['cut','hits','combo','kill'][n-1]]||0))+bdBox('⚡ 사상가 퀴즈',by(p=>st(p).quiz||0)):'');
const cards=L=>L.words.map(([w,m])=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:4px 7px;font-size:13px"><b style="background:#ffd428">${w}</b> ${m}</div>`).join('')+L.thinkers.map(([w,m])=>`<div style="text-align:left;background:#e4efff;border:2px solid #0b1f4b;padding:4px 7px;font-size:13px"><b>👤 ${w}</b> ${m}</div>`).join('');
function wrapCard(n){const L=LEARN[n-1],s=st(ME),mine=[`점수 ${s.score||0} · ${myRank()||'-'}위`,n===1?`내가 베고 잡은 수 ${s.cut||0}`:n===2?`잡힌 횟수 ${s.down||0}`:n===3?`최고 콤보 ${s.combo||0}`:(()=>{const e=eco();return Math.min(e.grass,e.rabbit)<25?'💥 우리 반 숲은 무너졌습니다':'🌲 우리 반 숲은 살아남았습니다'})()].join(' · ');
 modal(`<div class="small">정리 카드 ${n}/4 · ${mine}</div><h2>📖 ${L.title}</h2>${cards(L)}<p><b>${L.ask}</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${boards(n)}</div><textarea id="nt" maxlength="150" style="height:76px">${esc(note(n)||L.start)}</textarea><button id="ok">한 문장 보내기</button><div class="small" id="saved">${note(n)?'✅ 냈습니다. 고쳐 낼 수 있습니다.':'개념어를 넣어 한 문장으로!'}</div>`);
 on('#ok',()=>{const t=$('#nt').value.trim();if(t.length<L.start.trim().length+6)return toast('한 문장을 조금 더 써 주세요.');S.note[n]=Object.assign({},S.note[n],{[ME]:t});db.set(P(`note/${n}/${ME}`),t);beep(660,.2,'triangle',.12);const kw=noteKw(t),pts=notePts(kw.length),prev=st(ME)['ns'+n]||0;if(pts>prev){bump.raw=1;bump('score',pts-prev);bump.raw=0;set('ns'+n,pts)}set('nk'+n,kw.length);
  $('#saved').innerHTML=`✅ 개념어 <b>${kw.length}개</b>${kw.length?' ('+esc(kw.join(', '))+')':''} → 정리글 점수 +${pts}<br>🎁 ${n<4?`다음 장 시작 때 <b>${TN[tierOf(kw.length)-1]} 아이템</b>을 받습니다. 개념어를 더 넣으면 등급 UP!`:'최종 점수에 반영됩니다.'}`})}
const rings=(c,counts)=>`<div style="position:relative;width:min(240px,60vw);aspect-ratio:1;align-self:center">${[4,3,2,1].map(i=>`<div style="position:absolute;inset:${(4-i)*12.5}%;border-radius:50%;border:3px solid #fff;background:${i<=c?['#ffd428','#8fd06a','#5ac8a8','#4aa0d8'][i-1]:'#ffffff14'};text-align:center;font-size:11px;color:${i<=c?'#0b1f4b':'#fff'};padding-top:2px">${CIRCLE[i-1][0]}${counts?` · ${counts[i-1]}`:''}</div>`).join('')}</div>`;
function voteScreen(){const v=+S.vote[ME]||0;
 modal(`<h2>⭕ 원을 그으세요</h2><p><b>어디까지 도덕적으로 고려할까?</b><br>⚠️ 당신은 곧 환생합니다. <b>무엇으로 태어날지는 아무도 모릅니다.</b></p>${rings(v)}${CIRCLE.map((c,i)=>`<button class="${v===i+1?'':'w'} s" data-v="${i+1}">${c[0]} <small>(${c[1]})</small></button>`).join('')}<div class="small">${v?'✅ 마감 전까지 바꿀 수 있습니다.':'비밀 투표입니다.'}</div>`,'dark');
 on('[data-v]',b=>{S.vote={[ME]:+b.dataset.v};db.set(P('vote/'+ME),+b.dataset.v);jingle([440,660]);voteScreen()})}
function spinScreen(){const born=bornOf(ME),c=S.meta.circle||1,inside=c>=born[2];
 modal(`<h2>우리 반의 원: ${CIRCLE[c-1][0]}</h2>${rings(c)}<p>당신은 무엇으로 태어났을까…</p><div id="roll" style="font-size:54px">❓</div><div id="after"></div>`,'dark');
 let i=0,d=70;const step=()=>{if(phase()!=='spin'||!$('#roll'))return;if(d<430){$('#roll').textContent=BORN[i++%4][1];beep(380+d,.05);d*=1.12;return setTimeout(step,d)}
  $('#roll').textContent=born[1];thump();setTimeout(thump,700);setTimeout(()=>{if(!$('#after')||phase()!=='spin')return;flashScreen(inside);
   $('#after').innerHTML=`<h2 style="font-size:26px;color:${inside?'#a8f08a':'#ff6b5e'}">${born[0]} · ${inside?'원 안':'원 밖'}</h2><p style="font-size:16px">${inside?born[3]:born[4]}</p><p class="small">이 존재의 목소리로 글을 쓰게 됩니다.</p>`},1500)};
 step()}
function flashScreen(good){if(good)jingle([523,659,784,1047,1319]);else{beep(90,.9,'sawtooth',.25);buzz([300,100,300])}}
const gradeHTML=()=>{const r=S.grade[ME];return r&&r.sent?`<div class="box" style="background:#fff;color:#0b1f4b"><b>📮 선생님의 채점</b><p>개념 이해 ${r.a} · 사상가 근거 ${r.b} · 설득력 ${r.c}<br>${esc(r.fb||'')}</p></div>`:''};
const itemFx=l=>/×5/.test(l)?'8초 동안 얻는 점수가 5배 → 한 번에 큰 역전':/×3/.test(l)?'12초 동안 점수 3배':/×2/.test(l)?'15초 동안 점수 2배':/대박/.test(l)?'즉시 +250점':/보너스/.test(l)?'즉시 +80점':/방패/.test(l)?'공격·사냥·폭탄을 막아 점수 손실 방지':/무적/.test(l)?'8초 동안 아무에게도 당하지 않음':/투명/.test(l)?'20초 동안 늑대·친구에게 안 보이고 안 잡힘':/질주/.test(l)?'12초 동안 이동 1.5배 → 더 많이 모으고 도망':/폭탄/.test(l)?'가까운 친구를 기절·감점시켜 내 순위 상승':/뺏기/.test(l)?'1등에게서 40점 빼앗음':/충전/.test(l)?'공격·방어 대기시간 없이 바로 사용':'게임에 도움';
function itemReport(){const raw=(st(ME).itlog||'').split('|').filter(Boolean),L=[];for(let i=0;i+2<raw.length;i+=3)L.push([raw[i],raw[i+1],raw[i+2]]);
 const nk=[1,2,3,4].map(n=>st(ME)['nk'+n]).map((k,i)=>k==null?'':`정리${i+1} 개념어 ${k}개→${TN[tierOf(k)-1]}`).filter(Boolean).join(' · ');
 return `<div style="text-align:left;background:#fff8d6;border:2px solid #0b1f4b;padding:5px 7px;font-size:12px;color:#0b1f4b;max-height:22vh;overflow:auto"><b>🎁 내가 얻은 아이템 ${L.length}개</b>${nk?`<div>${nk}</div>`:''}${L.map(([n,s,l])=>`<div>${n}장 ${s}: <b>${esc(l)}</b><br>&nbsp;&nbsp;→ ${itemFx(l)}</div>`).join('')||'<div>아직 없습니다. 정리글에 개념어를 많이 쓰면 다음 장에 좋은 아이템을 받습니다.</div>'}<div style="margin-top:3px">💡 글에 쓴 개념어도 같은 원리: 개념어가 많을수록 점수가 높아집니다.</div></div>`}
function writeScreen(){const c=cfg(),k='dak_essay_'+ROOM+ME,old=ls.get(k)||S.essay[ME]?.text||'',born=bornOf(ME);
 modal(`<h2>📝 ${esc(c.topic)}</h2><div class="small" style="text-align:left"><b>R 역할</b> ${esc(c.role)} <b style="background:#ffd428">${born[1]} ${born[0]}</b> · <b>A 독자</b> ${esc(c.aud)}<br><b>F 형식</b> ${esc(c.form)} · <b>T 주제</b> ${esc(c.topic)}<br><b>S 할 일</b> ${esc(c.verb)}<br>${c.minLen}자 이상, 낱말 3개 이상</div>
 ${itemReport()}<div class="row"><button class="w s" id="help">📖 개념·사상가 보기</button>${[1,2,3,4].some(n=>note(n))?'<button class="w s" id="mine">내 정리 문장 넣기</button>':''}</div><textarea id="es" style="height:30vh">${esc(old)}</textarea><div class="small" id="cnt"></div><div class="row"><button id="send">제출</button><button class="w s" id="chatb">💬 채팅</button></div><div id="gr">${gradeHTML()}</div>`,'wide');
 const ta=$('#es'),count=t=>words().filter(w=>t.includes(w)).length,ok=t=>t.length>=c.minLen&&count(t)>=Math.min(3,words().length);
 const upd=()=>{const t=ta.value;$('#cnt').textContent=`${t.length}/${c.minLen}자 · 낱말 ${count(t)}/3 ${ok(t)?'✅':''}`;ls.set(k,t)};ta.oninput=upd;upd();
 on('#send',()=>{const t=ta.value.trim();if(!ok(t))return toast(`${c.minLen}자 이상, 개념·사상가 낱말 3개 이상이 필요합니다.`);db.set(P('essay/'+ME),{text:t.slice(0,3000),at:now()});{const kw=noteKw(t);set('es',Math.min(300,kw.length*30)+Math.min(60,Math.round(t.length/6)))}jingle([523,784]);toast('제출했습니다. 고쳐서 다시 낼 수 있습니다.')});
 on('#chatb',()=>chatBox(writeScreen));
 on('#mine',()=>{ta.value=(ta.value+'\n'+[1,2,3,4].map(n=>note(n)).filter(Boolean).join('\n')).trim();upd()});
 on('#help',()=>{modal(`<h2>📖 개념·사상가</h2>${LEARN.map(L=>`<b>${L.title}</b>${cards(L)}`).join('')}<button id="back">글로 돌아가기</button>`,'wide');on('#back',writeScreen)})}
function intro(){const ph=phase(),n=chNo();
 if(/^w\d$/.test(ph))return wrapCard(+ph[1]);
 if(ph==='lobby')modal(`<img class="px" src="img/k_full.webp?v=3d1" style="height:100px;align-self:center" alt=""><h2>${esc(nick(ME))}, 환생 대기 중</h2><p>화면을 누른 채 끌면 움직입니다.<br>선생님이 시작할 때까지 돌아다녀 보세요.</p><button id="ok">돌아다니기</button>`);
 else if(n){const c=CH[n-1],wolf=n===4&&isWolf(ME),extra=n===2?`<p style="color:#ffb36b">1장에서 한 사람당 평균 <b>${S.meta.cut||0}</b>번 베고 잡았습니다. 그래서 사냥꾼이 <b>${clamp(2+Math.round((S.meta.cut||0)/6),3,7)}명</b> 왔습니다.</p>`:n===4?`<h2 style="color:#ffd428">당신은 ${wolf?'🐺 늑대':'🐇 토끼'}</h2>`:'';
  modal(`<div class="small">${c.genre} · ${c.sub}</div><h2>${c.name}</h2>${pic(['house','chicken','tree',wolf?'wolf':'rabbit'][n-1],72)}${extra}${rewardLine}<p>${c.goal}</p><p class="small">👆 ${c.how}</p><button id="ok">▶ 시작</button>`,'dark')}
 else if(ph==='vote')return voteScreen();
 else if(ph==='spin')return spinScreen();
 else if(ph==='write')return writeScreen();
 else{endSig='';return endBoard()}
 on('#ok',()=>modal(''))}

/* ⑨ HUD */
const htmlCache={};function setHTML(s,h){const el=$(s);if(htmlCache[s]!==h){htmlCache[s]=h;el.innerHTML=h;return true}return false}
function ui(){if(!started)return;if(MODE==='teacher')return teacherUI();
 const ph=phase(),n=chNo(),t=left(),s=st(ME);
 let h=`<span class="tag y">${esc(PHASE[ph])}</span>`;
 if(n){h+=`<span class="tag ${t<=20?'r':''}">⏱ ${mmss(t)}</span><span class="tag">★ ${s.score||0}${pids().length>1?` · ${myRank()}위`:''}</span>`;
  {const mm=surgeMul()*itemMul();if(mm>1)h+=`<span class="tag y">×${mm}</span>`}
  if(n===1)h+=`<span class="tag">🪓 ${s.cut||0}</span>`;
  if(n===2)h+=`<span class="tag">버틴 시간 ${me.alive|0}초</span>`;
  if(n===4){const e=eco();h+=`<span class="tag ${e.grass<30?'r':''}">🌿 ${e.grass}%</span><span class="tag ${e.rabbit<30?'r':''}">🐇 ${e.rabbit}%</span>${isWolf(ME)?`<span class="tag ${me.hunger>12?'r':''}">배고픔 ${Math.ceil(20-me.hunger)}</span>`:''}${me.ghost>0?`<span class="tag y">🫥 ${Math.ceil(me.ghost)}초</span>`:''}`}}
 if(n&&!t&&!bossNow())h+='<span class="tag r">⛔ 시간 끝! TV를 보세요</span>';
 if(MODE==='solo')h+=`<button class="s r" id="sn">다음 ▶</button><button class="s w" id="sc">난입</button>`;
 setHTML('#hud',h);on('#sn',()=>{if(phase()==='end')return location.href=location.pathname;next()});on('#sc',sendBoss);
 const unread=chats().length>chatSeen;
 setHTML('#side',(/^w\d$/.test(ph)?'<button class="s" id="wc">📖 정리 카드</button>':'')+(ph==='vote'?'<button class="s" id="vt">⭕ 투표</button>':'')+(cfg().chat&&!n&&ph!=='write'?`<button class="s w" id="chatb">💬${unread?' •':''}</button>`:''));
 if(ph==='end')endBoard();on('#chatb',()=>chatBox());on('#wc',()=>wrapCard(+phase()[1]));on('#vt',voteScreen)}

/* ⚡ 사상가 난입: 18초 안에 답하기 → 7초 해설 */
let bossSig='',bossPaid='',bossSec=0;
function bossUI(){if(!started||!S.meta)return;const b=bossNow();
 if(!b){if(bossSig){bossSig='';modal('');if(me.down){me.down=false;me.safe=2.5;me.hp=5;notes=[];nets=[]}}return}
 const list=BOSS[b.ch],[who,taunt,opts,ans,why]=list[b.i%list.length],el=now()-b.t0,res=S.boss[b.id]||{},tv=MODE==='teacher',mine=res[ME];
 if(el<BOSS_ANSWER){const sig=b.id+'q'+(mine??'')+(tv?Object.keys(res).length:'');
  if(bossSig!==sig){if(!bossSig){[0,150,300,450].forEach((t,i)=>setTimeout(()=>beep(200+i*130,.18,'sawtooth',.18),t));buzz([200,100,200])}bossSig=sig;chatOpen=false;joy=null;$('#pad').style.display='none';
   modal(`${thinkerImg(who)}<h2 style="color:#ff6b5e;font-size:22px">⚡ ${who} 난입!</h2><p style="font-size:18px">“${taunt}”</p>${opts.map((o,i)=>tv?`<div class="tag">${'①②③④'[i]} ${o}</div>`:`<button class="${mine===i?'':'w'} s" data-b="${i}" ${mine!=null?'disabled':''}>${'①②③④'[i]} ${o}</button>`).join('')}<div id="bsec" style="font-size:32px"></div><div class="small">${tv?`답한 학생 ${Object.keys(res).length}/${pids().length}`:mine!=null?'숨죽이고 기다리세요…':'빨리 맞힐수록 점수가 큽니다!'}</div>`,'dark');
   on('[data-b]',e=>{const v=+e.dataset.b;S.boss[b.id]=Object.assign({},res,{[ME]:v});db.set(P(`boss/${b.id}/${ME}`),v);if(v===ans&&bossPaid!==b.id){bossPaid=b.id;bump.raw=1;bump('score',100+Math.round((BOSS_ANSWER-(now()-b.t0))/150));bump.raw=0;bump('quiz');bossItem=pickItem(1,true);bossItem[1]();logItem('사상가',bossItem)}beep(520,.1)})}
  const sec=Math.ceil((BOSS_ANSWER-el)/1000);if($('#bsec')&&bossSec!==sec){bossSec=sec;$('#bsec').textContent=sec;thump();if(sec<=5)beep(1000,.1)}return}
 if(bossSig!==b.id+'r'){bossSig=b.id+'r';const v=Object.values(res),hitn=v.filter(x=>x===ans).length;
  modal(`<h2>${who}의 대답</h2><p class="late" style="font-size:20px;color:#ffd428">${'①②③④'[ans]} ${opts[ans]}</p><p class="late" style="animation-delay:.8s">${why}</p><p class="late" style="animation-delay:1.6s">맞힌 학생 <b>${hitn}</b>/${pids().length}명${tv?'':mine===ans?`<br><span style="color:#a8f08a;font-size:20px">정답! 점수 +100 이상</span><br><span style="color:#ffd428;font-size:18px">🎁 아이템: ${bossItem?bossItem[0]:''}</span>`:'<br><span style="color:#ff6b5e">아쉽습니다</span>'}</p>`,'dark');
  setTimeout(()=>{if(!tv&&mine===ans)jingle([523,659,784,1047]);else beep(160,.4,'sawtooth',.15)},400)}}
setInterval(bossUI,100);
function sendBoss(){const n=chNo();if(!n)return toast('1~4장 진행 중에 누르세요.');if(bossNow())return;const used=+S.meta.bossN||0;
 setMeta({bossN:used+1,boss:{id:uid(),ch:n-1,i:used,t0:now()},end:Math.max(S.meta.end,now())+BOSS_TOTAL})}

/* ⑩ 채팅 */
let chatOpen=false,chatSent=0,chatSeen=0;
const chats=()=>Object.entries(S.chat||{}).sort((a,b)=>a[1].at-b[1].at).slice(-60);
function chatList(){const el=$('#cl');if(!el)return;el.innerHTML=chats().map(([k,m])=>`<div><b>${esc(m.name)}</b> ${esc(m.text)}${MODE==='teacher'?` <button class="w s" data-del="${esc(k)}" style="padding:0 5px">삭제</button>`:''}</div>`).join('')||'<span class="small">아직 대화가 없습니다.</span>';el.scrollTop=1e6;on('[data-del]',b=>db.set(P('chat/'+b.dataset.del),null))}
function chatBox(back){chatOpen=true;chatSeen=chats().length;const can=MODE==='teacher'||cfg().chat;
 modal(`<h2>💬 우리 반 채팅</h2><div class="chat" id="cl"></div>${can?'<div class="row" style="flex-wrap:nowrap"><input id="msg" maxlength="60" placeholder="서로 존중하는 말로"><button class="s" id="say">보내기</button></div>':'<p>선생님이 채팅을 잠갔습니다.</p>'}<button class="w s" id="close">닫기</button>`);chatList();
 const say=()=>{const i=$('#msg'),t=i.value.trim();if(!t)return;if(MODE!=='teacher'&&(!cfg().chat||Date.now()-chatSent<2000))return toast('잠시 뒤에 보내 주세요.');chatSent=Date.now();db.set(P('chat/'+uid()),{name:MODE==='teacher'?'📢 선생님':nick(ME),text:t,at:now()});i.value=''};
 on('#say',say);if($('#msg'))$('#msg').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)say()};
 on('#close',()=>{chatOpen=false;modal('');if(back)back();else if(MODE!=='teacher'&&/^w\d$/.test(phase()))wrapCard(+phase()[1]);else if(MODE!=='teacher'&&phase()==='vote')voteScreen();else if(phase()==='end'&&MODE!=='teacher')endSig='';else if(MODE==='teacher')enterTeacher()})}

/* ⑪ 교사 */
const setMeta=p=>{S.meta=Object.assign({},S.meta,p);return db.set(P('meta'),S.meta)};
function enter(ph){const p={phase:ph,boss:null,end:0};if(ph.startsWith('ch'))p.end=now()+chMin(+ph[2])*60000;
 if(ph==='ch2')p.cut=Math.round(sum('cut')/Math.max(1,pids().length));
 if(ph==='spin')p.circle=classCircle();setMeta(p)}
function next(){const ph=phase();if(ph==='lobby'&&!pids().length)return toast('아직 들어온 학생이 없습니다.');const i=FLOW.indexOf(ph);if(i<FLOW.length-1)enter(FLOW[i+1])}
function prev(){const i=FLOW.indexOf(phase());if(i>0)enter(FLOW[i-1])}
function settings(){const c=cfg(),F=[['min1','1장 시간(분, 0.5~20)','number'],['min2','2장 시간(분)','number'],['min3','3장 시간(분)','number'],['min4','4장 시간(분)','number'],['rhythm','리듬 속도(배, 1~3)','number'],['speed','이동 속도','number'],['minLen','논술 최소 글자','number'],['words','개념어(쉼표)'],['topic','T 주제'],['role','R 역할'],['aud','A 독자'],['form','F 형식'],['verb','S 할 일']];
 modal(`<h2>⚙️ 수업 설정</h2><table>${F.map(f=>`<tr><td style="white-space:nowrap">${f[1]}</td><td><input id="f_${f[0]}" type="${f[2]||'text'}" value="${esc(c[f[0]])}"></td></tr>`).join('')}<tr><td>서로 공격·방어(1·2·4장)</td><td><input type="checkbox" id="f_pvp" style="width:auto" ${c.pvp?'checked':''}></td></tr><tr><td>학생 채팅</td><td><input type="checkbox" id="f_chat" style="width:auto" ${c.chat?'checked':''}></td></tr></table><div class="row"><button id="save">저장</button><button class="w s" id="reset">기본값</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('#save',()=>{const v={};F.forEach(f=>{let x=$('#f_'+f[0]).value;if(f[2]){x=+x;if(!(x>0))x=DEF[f[0]]}v[f[0]]=x});[1,2,3,4].forEach(n=>v['min'+n]=clamp(v['min'+n],.5,20));v.rhythm=clamp(v.rhythm,.6,3);v.pvp=$('#f_pvp').checked;v.speed=clamp(v.speed,70,260);v.chat=$('#f_chat').checked;ls.set('dak_cfg',JSON.stringify(v));setMeta({cfg:v});toast('저장했습니다.');enterTeacher()});
 on('#reset',()=>{ls.set('dak_cfg','{}');setMeta({cfg:null});enterTeacher()});on('#x',enterTeacher)}
const auto=p=>{const t=S.essay[p]?.text||'';return{len:t.length,w:words().filter(w=>t.includes(w))}};
function gradeList(){const sub=pids().filter(p=>S.essay[p]);
 modal(`<h2>📝 채점 (${sub.length}/${pids().length} 제출)</h2><table><tr><th>학생</th><th>환생</th><th>글자</th><th>개념어</th><th>채점</th></tr>${pids().map(p=>{const a=auto(p),r=S.grade[p];return`<tr><td>${esc(nick(p))}</td><td>${bornOf(p)[1]}</td><td>${S.essay[p]?a.len:'-'}</td><td>${S.essay[p]?a.w.length:'-'}</td><td>${S.essay[p]?`<button class="s ${r?'g':''}" data-g="${p}">${r?r.a+r.b+r.c+(r.sent?' ✉':''):'채점'}</button>`:'작성 중'}</td></tr>`}).join('')}</table>
 <div class="row"><button class="s" id="sendall">채점 결과 돌려주기</button><button class="w s" id="csv">CSV</button><button class="w s" id="cp">전체 복사</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('[data-g]',e=>gradeOne(e.dataset.g));on('#x',enterTeacher);on('#csv',csv);on('#cp',()=>copy(sub.map(p=>nick(p)+'\n'+S.essay[p].text).join('\n\n')));
 on('#sendall',()=>{pids().forEach(p=>{if(S.grade[p]){S.grade[p].sent=true;db.set(P(`grade/${p}/sent`),true)}});toast('학생 화면에 돌려줬습니다.');gradeList()})}
function gradeOne(p){const sub=pids().filter(x=>S.essay[x]),i=sub.indexOf(p),a=auto(p),r=Object.assign({a:'중',b:'중',c:'중',fb:''},S.grade[p]);let hl=esc(S.essay[p].text);words().forEach(w=>hl=hl.split(esc(w)).join(`<b style="background:#ffd428">${esc(w)}</b>`));
 modal(`<h2>${esc(nick(p))} ${bornOf(p)[1]} <span class="small">(${i+1}/${sub.length}) ${a.len}자 · 개념어 ${a.w.length}</span></h2><div class="chat" style="height:28vh;white-space:pre-wrap;font-size:15px;flex:none">${hl}</div>
 ${[['a','개념 이해'],['b','사상가 근거'],['c','설득력']].map(([k,n])=>`<div class="row"><b style="width:96px">${n}</b>${['상','중','하'].map(v=>`<button class="s pick ${r[k]===v?'on':''}" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div>`).join('')}
 <div class="row">${['사상가의 개념을 정확히 썼습니다.','이유를 한 문장 더 써 보세요.','개념어의 뜻을 살려 써 보세요.','반대 의견에도 답해 보세요.'].map(t=>`<button class="w s" data-q="${t}">${t}</button>`).join('')}</div><textarea id="fb" style="height:60px" placeholder="한 줄 피드백">${esc(r.fb)}</textarea>
 <div class="row"><button id="sv">저장하고 다음 ▶</button><button class="w s" id="list">목록</button></div>`,'wide');
 on('[data-k]',e=>{r[e.dataset.k]=e.dataset.v;document.querySelectorAll(`[data-k="${e.dataset.k}"]`).forEach(b=>b.classList.toggle('on',b===e))});
 on('[data-q]',e=>{$('#fb').value=($('#fb').value+' '+e.dataset.q).trim()});on('#list',gradeList);
 on('#sv',()=>{r.fb=$('#fb').value.trim();S.grade[p]=r;db.set(P('grade/'+p),r);{const gp=['a','b','c'].reduce((s,k)=>s+({상:100,중:60,하:30}[r[k]]||0),0);db.set(P(`st/${p}/gp`),gp)}sub[i+1]?gradeOne(sub[i+1]):gradeList()})}
function csv(){const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const rows=[['번호·별명','환생','점수','벤·잡은 수','황금돼지','잡힌 횟수','최고 콤보','퀴즈 정답','원 투표','정리1','정리2','정리3','정리4','논술','개념 이해','사상가 근거','설득력','피드백'],...pids().map(p=>{const s=st(p),r=S.grade[p]||{};return[nick(p),bornOf(p)[0],s.score||0,s.cut||0,{kill:'잡음',save:'보내 줌',pass:'망설임'}[s.mom]||'',s.down||0,s.combo||0,s.quiz||0,S.vote[p]?CIRCLE[S.vote[p]-1][0]:'',note(1,p),note(2,p),note(3,p),note(4,p),S.essay[p]?.text||'',r.a,r.b,r.c,r.fb]})];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`이번생은닭_${ROOM}.csv`;a.click()}
function copy(t){const done=()=>toast('복사했습니다.'),old=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done()};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()}
const joinURL=()=>location.origin+location.pathname+'?room='+ROOM+(qs.get('demo')?'&demo=1':'');
function qrBox(){const q=qrcode(0,'M');q.addData(joinURL());q.make();
 modal(`<h1>이번 생은 닭</h1><div class="row"><div style="width:min(38vh,260px);background:#fff">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><div><p>방 코드</p><div style="font-size:52px;letter-spacing:6px">${ROOM}</div><button class="w s" id="cp">주소 복사</button></div></div><p id="who" class="small"></p><button id="x">닫기</button>`,'wide');on('#cp',()=>copy(joinURL()));on('#x',()=>modal(''))}
let wallSig='';
function endBoard(){const rk=pids().map(p=>[p,fin(p)]).sort((x,y)=>y[1]-x[1]),tv=MODE==='teacher',sig='e'+rk.map(r=>r.join(':')).join()+(tv?'':JSON.stringify(S.grade[ME]||0));if(sig===endSig&&$('#modal').className==='on')return;endSig=sig;
 const med=['🥇','🥈','🥉'],first=!endShown,my=rk.findIndex(r=>r[0]===ME)+1;endShown=true;
 const row=([p,v],i)=>`<div class="${first?'late':''}" style="${first?`animation-delay:${[3,1.5,0][i]}s;`:''}background:${i?'#fff':'#ffd428'};color:#0b1f4b;border:3px solid #0b1f4b;padding:6px 8px;margin:4px 0;text-align:left"><b style="font-size:${i?20:26}px">${med[i]} ${esc(nick(p))} ${bornOf(p)[1]}</b> <b style="float:right;font-size:${i?20:26}px">${v}점</b><div class="small" style="color:#0b1f4b">게임·정리글 ${st(p).score||0} + 논술 ${(st(p).es||0)+(st(p).gp||0)}</div></div>`;
 modal(`<h2>🏆 최종 순위 TOP 3</h2><div class="small">최종 점수 = 게임 점수 + 정리글 점수 + 논술(개념어 자동 채점 + 선생님 채점)</div>${rk.slice(0,3).map(row).join('')||'<p>아직 점수가 없습니다.</p>'}${tv?'':`<p>${my?`나는 <b>${my}위</b> · ${rk[my-1][1]}점`:''}</p><p>오늘 밥상 위에서, 길가의 나무 앞에서<br>당신의 원은 어디까지인가요?</p><div id="gr">${gradeHTML()}</div>`}`,'wide')}
function wall(){const n=+phase()[1],L=LEARN[n-1],list=pids().filter(p=>note(n,p)),top=ranking().slice(0,3),sig=n+list.map(p=>note(n,p)).join('|')+pids().length;if(sig===wallSig)return;wallSig=sig;
 modal(`<h2>📖 ${L.title}</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${boards(n,1)}</div><p><b>${L.ask}</b></p><p>${L.words.map(w=>`<b style="background:#ffd428">${w[0]}</b>`).join(' ')} · ${L.thinkers.map(t=>'👤'+t[0]).join(' ')}</p><div class="chat" style="height:40vh;columns:2;font-size:15px">${list.map(p=>`<div style="break-inside:avoid;border-bottom:2px dashed #0b1f4b55;padding:3px 0"><b>${esc(nick(p))}</b> <span style="background:#ffd428;font-size:11px;padding:0 4px">개념어 ${noteKw(note(n,p)).length}</span> ${esc(note(n,p))}</div>`).join('')||'<span class="small">문장이 도착하길 기다리는 중…</span>'}</div><div class="row"><span>${list.length}/${pids().length}명</span><button class="w s" id="x">닫기</button></div>`,'wide');
 on('#x',()=>modal(''))}
let voteSig='';
function voteBoard(){const v=Object.values(S.vote||{}).map(Number),counts=[1,2,3,4].map(i=>v.filter(x=>x===i).length),sig=phase()+counts.join()+pids().length;if(sig===voteSig)return;voteSig=sig;
 if(phase()==='vote')modal(`<h2>⭕ 우리 반의 원 긋기</h2><p>${v.length}/${pids().length}명 투표 · 결과는 마감 때 공개됩니다.</p>${rings(0)}<button class="w s" id="x">닫기</button>`,'dark');
 else{const c=S.meta.circle||1,out=pids().filter(p=>c<bornOf(p)[2]).length;modal(`<h2>우리 반의 원: ${CIRCLE[c-1][0]}</h2>${rings(c,counts)}<p class="late" style="animation-delay:5s;font-size:22px;color:#ff6b5e">원 밖에 태어난 학생 ${out}명</p><p class="late" style="animation-delay:6s">“원을 그을 때, 내가 거기 설 수도 있다고 생각했나요?”</p><button class="w s" id="x">닫기</button>`,'dark');[0,600,1200].forEach(t=>setTimeout(thump,t))}
 on('#x',()=>modal(''))}
function teacherUI(){const ph=phase(),n=chNo(),total=pids().length;
 let h=`<span class="tag y">${esc(PHASE[ph])}</span><span class="tag">방 ${ROOM} · ${total}명</span>`;
 if(n)h+=`<span class="tag ${left()<=20?'r':''}">⏱ ${mmss(left())}</span><span class="tag">${CH[n-1].sub}</span>`;
 if(ph==='write')h+=`<span class="tag">제출 ${pids().filter(p=>S.essay[p]).length}/${total}</span>`;
 setHTML('#hud',h);
 setHTML('#side',`<button class="w s" id="qr">QR</button><button class="w s" id="set">⚙️ 설정</button><button class="w s" id="chatb">💬 채팅${chats().length>chatSeen?' •':''}</button><button class="w s" id="gr">📝 채점</button>${n?'<button class="w s" id="more">+1분</button>':''}${/^w\d$|^spin$|^vote$/.test(ph)?'<button class="w s" id="show">📺 다시 보기</button>':''}<button class="w s" id="new">새 방</button>`);
 if(ph==='end')endBoard();
 on('#qr',qrBox);on('#set',settings);on('#chatb',()=>chatBox());on('#gr',gradeList);on('#more',()=>setMeta({end:Math.max(now(),S.meta.end)+60000}));on('#show',()=>{wallSig=voteSig='';enterTeacher()});on('#new',()=>{if(confirm('새 방을 만들까요? 지금 방 기록은 남습니다.'))newRoom()});
 acts([...(n?[['⚡ 사상가 난입',sendBoss,'r']]:[]),...(ph!=='end'?[[NEXT[ph]+' ▶',()=>{if(Date.now()-lastNext<900)return;lastNext=Date.now();modal('');beep(520);next()},'']]:[]),['◀ 이전',()=>{if(confirm('이전 단계로 돌아갈까요?'))prev()},'w s']]);
 if($('#who'))$('#who').textContent=pids().map(nick).join(' · ')}
let lastNext=0;
function enterTeacher(){const ph=phase();wallSig=voteSig=endSig='';if(ph==='lobby')qrBox();else if(/^w\d$/.test(ph))wall();else if(ph==='vote'||ph==='spin')voteBoard();else if(ph==='end')endBoard();else modal('')}
/* TV 긴장 음악: 남은 시간이 줄수록 빨라집니다 */
let bgmAt=0,bgmN=0;
setInterval(()=>{if(MODE!=='teacher'||!started||!chNo()||bossNow())return;const t=left();if(!t||Date.now()<bgmAt)return;
 if(t<=10){bgmAt=Date.now()+1000;thump();return}const r=Math.min(1,t/(chMin(chNo())*60));bgmAt=Date.now()+240+r*620;bgmN++;beep(bgmN%2?82:87,.22,'triangle',.22);if(r<.5)setTimeout(()=>beep(bgmN%4<2?330:392,.07,'square',.04),120)},60);

/* ⑫ 연결 */
let rewardLine='',endSig='',endShown=false,bossItem=null,gen=0,lastPhase='',seenInbox=null;
function onInbox(v){S.inbox=v||{};if(seenInbox===null){seenInbox=new Set(Object.keys(S.inbox));return}
 for(const k in S.inbox){if(seenInbox.has(k))continue;seenInbox.add(k);const m=S.inbox[k];
  if(m.t==='eat'&&chNo()===4&&!me.safe)eaten();
  else if(m.t==='hit')onPvp(m);
  else if(m.t==='stole'&&now()-m.at<11000){gain(m.amt||25,me.x,me.y-60,'#a8f08a',20);bump('hits');jingle([523,659,784]);me.stk=(me.stk||0)+1;if(me.stk%3===0){gain(50,me.x,me.y-95,'#ffd428',22);float('🔥 3연속 성공!',me.x,me.y-120,'#ffd428',20)}}
  else if(m.t==='blocked'){me.stun=1.6;me.stk=0;gain(-10,me.x,me.y-60,'#ff9a9a',16);float('막혔다!',me.x,me.y-90,'#9aa3ad',18)}
  else if(m.t==='parried'){me.stun=2.5;me.combo=0;me.stk=0;gain(-30,me.x,me.y-60,'#ff9a9a',20);float('✨ 패링당했다!',me.x,me.y-90,'#ffd428',18);buzz(120)}
  else if(m.t==='bomb')onBomb(m);
  else if(m.t==='drain')onDrain(m)}}
function connect(ready){const my=++gen;let first=true;lastPhase='';started=false;seenInbox=null;Object.assign(S,{meta:null,players:{},pos:{},st:{},inbox:{},chat:{},boss:{},vote:{},note:{},essay:{},grade:{}});for(const k in htmlCache)delete htmlCache[k];actSig=null;
 const sub=(k,f)=>db.on(P(k),v=>{if(my!==gen)return;f(v)});
 const changed=k=>{if(!started)return;if(k==='chat'&&chatOpen)chatList();if(MODE==='teacher'){if(k==='note'&&/^w\d$/.test(phase())&&$('#modal .chat'))wall();if(k==='vote'&&phase()==='vote'&&$('#modal').className==='on')voteBoard()}if(k==='grade'&&MODE!=='teacher'&&$('#gr'))$('#gr').innerHTML=gradeHTML();if(k!=='pos')ui()};
 sub('meta',v=>{if(!v){modal(`<h2>방을 찾는 중</h2><p>방 코드 <b>${ROOM}</b><br>선생님이 방을 열었는지 확인해 주세요.</p><button class="w s" onclick="location.href=location.pathname">처음으로</button>`);return}
  S.meta=v;
  if(first){first=false;
   ['players','pos','st','chat','boss'].concat(MODE==='student'?[]:MODE==='solo'?[]:['vote','note','essay','grade']).forEach(k=>sub(k,x=>{
     if(k==='st'&&ME){S.st=Object.assign(x||{},S.st[ME]?{[ME]:Object.assign({},x&&x[ME],S.st[ME])}:{})}else S[k]=x||{};changed(k)}));
   if(ME)sub('inbox/'+ME,onInbox);
   if(MODE==='student'){[1,2,3,4].forEach(n=>sub(`note/${n}/${ME}`,x=>{if(x)S.note[n]={[ME]:x}}));sub('vote/'+ME,x=>{if(x)S.vote={[ME]:x}});sub('essay/'+ME,x=>{if(x)S.essay={[ME]:x}});sub('grade/'+ME,x=>{S.grade=x?{[ME]:x}:{};changed('grade')})}
   setTimeout(()=>{if(my!==gen)return;started=true;if(ready)ready();phaseCheck();ui()},LIVE?900:150);return}
  if(started){phaseCheck();ui()}})}
function phaseCheck(){const ph=phase();if(ph===lastPhase)return;lastPhase=ph;actSig=null;chatOpen=false;bossSig='';
 if(MODE==='teacher'){me.flash=0;foes=[];things=[];nets=[];enterTeacher();return}
 enterPhase();intro()}
setInterval(()=>{if(started&&S.meta)ui()},400);

/* ⑬ 시작 */
const TITLE=`<h1>이번 생은 닭<br><small style="font-size:.6em">원 밖의 너</small></h1>`;
const FOOT='<div class="small">© 김정환 · M.A.D.T (Moral And Digital Teacher)</div>';
function join(){let av='boy';
 modal(`${TITLE}<div class="row"><button class="pick on" data-av="boy"><img class="px" src="img/boy.webp?v=3d1" style="height:86px" alt="남학생"></button><button class="pick" data-av="girl"><img class="px" src="img/girl.webp?v=3d1" style="height:86px" alt="여학생"></button></div>
 ${ROOM?`<b>방 코드 ${ROOM}</b>`:'<input id="code" maxlength="6" placeholder="방 코드" autocapitalize="characters">'}<input id="nick" maxlength="8" placeholder="번호와 별명 (예: 7번콩)"><button id="go">▶ 환생하기</button><div class="row"><button class="w s" id="solo">혼자 맛보기</button><button class="w s" id="tc">교사 화면</button></div>${FOOT}`);
 on('[data-av]',b=>{av=b.dataset.av;document.querySelectorAll('[data-av]').forEach(x=>x.classList.toggle('on',x===b))});
 on('#solo',()=>location.href='?mode=solo');on('#tc',()=>location.href='?mode=teacher');
 on('#go',()=>{const code=ROOM||$('#code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,''),n=$('#nick').value.trim();if(code.length<4)return toast('방 코드를 확인해 주세요.');if(!n)return toast('번호와 별명을 적어 주세요.');
  ROOM=code;ME=ls.get('dak_pid_'+code)||'p'+uid();ls.set('dak_pid_'+code,ME);ls.set('dak_me_'+code,JSON.stringify({nick:n,av}));history.replaceState(0,'','?room='+code+(qs.get('demo')?'&demo=1':''));resume({nick:n,av})})}
function resume(info){connect(()=>{if(!S.players[ME]){S.players[ME]=info;db.set(P('players/'+ME),info)}sendPos(true)})}
function newRoom(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';ROOM=[0,0,0,0].map(()=>A[Math.random()*A.length|0]).join('');ls.set('dak_host',ROOM);
 let c=null;try{c=JSON.parse(ls.get('dak_cfg'))}catch(e){}db.set(P('meta'),{phase:'lobby',seed:uid(),cfg:c,end:0});connect()}
function teacher(){modal(`<h2>교사 비밀번호</h2><input id="pin" type="password" inputmode="numeric"><button id="ok">확인</button>`);
 const go=()=>{if($('#pin').value!==PIN)return toast('비밀번호가 다릅니다.');const last=ls.get('dak_host');
  modal(`${TITLE}${last?`<button id="res">이어서 진행 (${esc(last)})</button>`:''}<button class="${last?'w':''}" id="mk">새 방 만들기</button><div class="row" style="flex-wrap:nowrap"><input id="rc" maxlength="4" placeholder="다른 반 방 코드" autocapitalize="characters"><button class="w s" id="rgo">이어서</button></div><p class="small">반마다 새 방을 만들고 코드를 적어 두세요.</p>`);
  on('#res',()=>{ROOM=last;connect()});on('#rgo',()=>{const c=$('#rc').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==4)return toast('방 코드 4자리를 넣어 주세요.');ROOM=c;ls.set('dak_host',c);connect()});on('#mk',newRoom)};on('#ok',go);$('#pin').onkeydown=e=>{if(e.key==='Enter')go()}}
/* 혼자 맛보기: 가상의 친구 5명 */
function solo(){ROOM='SOLO';ME='me';const names=['콩','밤','솔','별','귤'];db.set(P('meta'),{phase:'lobby',seed:uid(),end:0});db.set(P('players/me'),{nick:'나',av:'boy'});
 const bots=names.map((n,i)=>{const id='bot'+i;db.set(P('players/'+id),{nick:n,av:i%2?'girl':'boy'});db.set(P('st/'+id),{score:40+i*30});return{id,x:150+i*80,y:200,tx:300,ty:300}});
 setInterval(()=>{if(!chNo())return;const b=bots[Math.random()*bots.length|0],s=st(b.id);db.set(P(`st/${b.id}/score`),(s.score||0)+10+(Math.random()*20|0))},1500);
 setInterval(()=>bots.forEach(b=>{if(Math.hypot(b.tx-b.x,b.ty-b.y)<12){b.tx=rand(80,560);b.ty=rand(100,430)}const a=Math.atan2(b.ty-b.y,b.tx-b.x);b.x+=Math.cos(a)*18;b.y+=Math.sin(a)*18;db.set(P('pos/'+b.id),`${b.x|0},${b.y|0},${b.tx>b.x?1:-1}`)}),250);
 connect()}
if(MODE==='teacher')document.body.classList.add('tv');
requestAnimationFrame(loop);
initDB().then(()=>{if(MODE==='teacher')return teacher();if(MODE==='solo')return solo();
 let info=null;try{info=JSON.parse(ls.get('dak_me_'+ROOM))}catch(e){}if(ROOM&&info){ME=ls.get('dak_pid_'+ROOM);resume(info)}else join()});
