'use strict';
/* ① 설정 */
const FIREBASE_CONFIG={apiKey:"AIzaSyAPJAMUITr6w0H63Ze1L1eViCsuq3zXlbE",authDomain:"nation-game-cf684.firebaseapp.com",
 databaseURL:"https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"nation-game-cf684",
 storageBucket:"nation-game-cf684.firebasestorage.app",messagingSenderId:"947361689624",appId:"1:947361689624:web:9f09cd27fbd2334ae0136d"};
const PIN='0624',W=640,H=480;
const DEF={min:3,min1:3,pvp:true,min2:3,min3:3,speed:150,chat:true,minLen:200,words:'환경 위기,기후 변화,인간 중심,생태 중심,공존,천인합일,연기,무위자연,책임,미래 세대,지속 가능,요나스',
 topic:'우리는 100년 뒤 사람에게 어떤 책임이 있을까?',role:'2026년의 나',aud:'2126년의 아이',form:'답장 편지',verb:'자연관 하나와 책임 개념을 근거로, 내가 지킬 약속 쓰기'};
const FLOW=['lobby','ch1','w1','ch2','w2','ch3','w3','vote','open','write','end'];
const PHASE={lobby:'대기',ch1:CH[0].name,w1:'정리 1',ch2:CH[1].name,w2:'정리 2',ch3:CH[2].name,w3:'정리 3',vote:'우리의 약속',open:'택배 개봉',write:'서·논술',end:'마침'};
const NEXT={lobby:'1장 시작',ch1:'정리 1',w1:'2장 시작',ch2:'정리 2',w2:'3장 시작',ch3:'정리 3',w3:'우리의 약속',vote:'📦 택배 개봉!',open:'서·논술 시작',write:'수업 마치기'};
const BOSS_ANSWER=18000,BOSS_TOTAL=25000;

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
function memory(persist){const KEY='fut_demo';let tree={};const subs=[];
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
  const f=D.getDatabase(A.initializeApp(FIREBASE_CONFIG,'future')),fail=()=>toast('⚠️ 저장 실패. 인터넷과 Firebase 규칙을 확인해 주세요.',5000);
  db={set:(p,v)=>D.set(D.ref(f,p),v).catch(fail),on:(p,cb)=>D.onValue(D.ref(f,p),s=>cb(s.val()),fail)};
  D.onValue(D.ref(f,'.info/serverTimeOffset'),s=>OFF=+s.val()||0);LIVE=true;return}catch(e){console.error(e)}}
 db=memory(true);
 if(qs.get('demo')!=='1')setTimeout(()=>toast('⚠️ 서버에 연결하지 못해 이 기기에서만 동작합니다. 인터넷을 확인해 주세요.',6000),500);
}
const now=()=>Date.now()+OFF;

/* ④ 상태 */
let ROOM=(qs.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),ME=null,started=false;
const S={meta:null,players:{},pos:{},st:{},spot:{},inbox:{},chat:{},boss:{},vote:{},note:{},essay:{},grade:{}};
const P=p=>`rooms/${ROOM}/future/${p}`;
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
const isDev=p=>order().indexOf(p)%5===1;
const ranking=()=>pids().map(p=>[p,st(p).score||0]).sort((a,b)=>b[1]-a[1]);
const myRank=()=>ranking().findIndex(r=>r[0]===ME)+1;
function set(k,v){S.st[ME]=Object.assign({},st(ME),{[k]:v});db.set(P(`st/${ME}/${k}`),v)}
const bump=(k,v=1)=>set(k,(st(ME)[k]||0)+(k==='score'&&v>0&&!bump.raw?v*itemMul():v));
const itemMul=()=>me.x5>0?5:me.x3>0?3:me.dbl>0?2:1;
/* 우리 반 공동 수치: 바다 높이(1장)와 숲 건강(2장) */
const chMin=n=>{const c=cfg();return clamp(+c['min'+n]||+c.min||3,1,20)};
const seaNow=()=>{const n=Math.max(1,pids().length),t=chNo()===1?clamp(chMin(1)*60-left(),0,1200):0;return clamp(Math.round((sum('smoke')*.4-sum('tree')*2.2)/n+t/(chMin(1)*60)*36),0,100)};
const SPOTS=[[90,130],[220,110],[420,115],[560,140],[130,250],[290,230],[470,250],[570,320],[80,380],[230,370],[390,390],[520,430]];
const spotGood=i=>{const v=S.spot[i];if(v==null)return i%2===0?1:0;const[s,at]=String(v).split(',').map(Number);if(s===2&&now()-at<45000)return 1;if(s===0)return 0;return s===2?(i%2===0?1:0):0};
const health=()=>Math.round(SPOTS.reduce((n,_,i)=>n+spotGood(i),0)/SPOTS.length*100);

/* ⑤ 게임 세계 */
const cv=$('#cv'),g=cv.getContext('2d');
const me={x:320,y:300,dir:1,walk:0,stun:0,safe:0,shake:0,combo:0,comboT:0,hp:5,sent:0,last:'',alive:0,air:4,rank:0,flash:0,flashCol:'#fff',banner:0,bannerText:'',surged:false,tick:0,down:false,job:0,jobSpot:-1,used:0,accT:0,lk:0,jam:0,wr:[],x3:0,x5:0,dbl:0,spd:0,guard:0,shield:0,atkCd:0,defCd:0,stk:0,foe:null,rev:0,hold:null,nextRk:40};
let things=[],falls=[],fires=[],fx=[],bits=[],keys={},joy=null,cam={x:0,y:0,s:1},frameT=0,chT=0,spawnT=0,others={},pending=[];
function resize(){cv.width=innerWidth;cv.height=innerHeight}addEventListener('resize',resize);resize();
const float=(text,x,y,col='#fff',size=14)=>fx.push({text,x,y,col,size,t:1.3});
const burst=(x,y,col,n=10)=>{for(let i=0;i<n;i++)bits.push({x,y,vx:rand(-90,90),vy:rand(-140,10),col,t:rand(.35,.7)})};
const flash=(col,v=.5)=>{me.flash=v;me.flashCol=col};
const banner=(t,s=2.2)=>{me.banner=s;me.bannerText=t};
function gain(v,x=me.x,y=me.y-60,col='#ffe27a',size=15){bump('score',v);float((v>0?'+':'')+v,x,y,col,size)}
function combo(){me.combo=me.comboT>0?me.combo+1:1;me.comboT=2.2;if(me.combo>(st(ME).combo||0))set('combo',me.combo);
 beep(420+Math.min(me.combo,30)*28,.09,'square',.07);
 if(me.combo%5===0){banner(me.combo+' COMBO!',1);flash('#ffd428',.35);jingle([660,880,1175]);buzz(60)}
 return Math.min(3,1+Math.floor(me.combo/5))}
const surging=()=>chNo()&&left()>0&&left()<=Math.min(25,chMin(chNo())*20);
const FACT=[[100,420],[320,350],[540,410],[170,200]],TREES=[[500,170],[330,130],[60,260],[420,300],[250,450]];
/* 기습 해일: 26초마다 한 번, 언제 올지는 모름. 방 전체가 같은 순간에 맞습니다 */
function wave(){if(chNo()!==1||!S.meta?.end||left()<=0)return null;const el=chMin(1)*60-(S.meta.end-now())/1000;if(el<0)return null;
 const k=Math.floor(el/26),d=el-(k*26+9+hash(S.meta.seed+'w'+k)%12);return d>=-3&&d<4.5?{k,d}:null}
const waterY=()=>{const w=wave();return Math.max(w&&w.d>0?120:60,H+10-seaNow()/100*(H-110)-(w&&w.d>0?290*Math.sin(Math.PI*w.d/4.5):0))};
/* 막판 2배, 하위권은 역전 찬스 3배 */
/* 역전 타임: 마지막 10초는 순위가 낮을수록 배수가 큽니다 (상위 ×2 / 중간 ×3 / 하위 ×5) */
const boost=()=>{if(!surging())return 1;if(left()>10)return 2;const N=pids().length,r=myRank();if(N<2||!r)return 3;const f=(r-1)/(N-1);return f>=.75?5:f>=.4?3:2};
const revT=()=>chNo()&&left()>0&&left()<=10;
/* 욕심 게이지: 챙기기 전까지는 내 점수가 아닙니다 */
const potX=()=>Math.min(8,2**Math.floor((me.run||0)/6));
function news(text){const v={p:ME,text,at:now()};db.set(P('news'),v)}
function bank(){if(!playing()||me.down||!me.pot)return;const v=me.pot;me.pot=0;me.run=0;gain(v,me.x,me.y-70,'#a8f08a',24);if(v>(st(ME).best||0))set('best',v);
 jingle([523,659,784,1047,1319]);flash('#6cc35a',.5);burst(me.x,me.y-40,'#ffd428',26);buzz([40,40,80]);banner(`💰 ${v}점 챙겼다!`,1.4);if(v>=300)news(`💰 ${nick(ME)} ${v}점 챙겼습니다!`)}
function lose(why){const v=me.pot;if(!v)return;me.pot=0;me.run=0;bump('lost',v);banner(`💸 ${v}점 날아감!`,2.2);float(why,me.x,me.y-80,'#ff9a9a',16);
 flash('#e0102a',.8);me.shake=.9;beep(300,.2,'sawtooth',.2);setTimeout(()=>beep(180,.3,'sawtooth',.2),180);setTimeout(()=>beep(90,.6,'sawtooth',.22),400);buzz([300,100,300]);if(v>=200)news(`😱 ${nick(ME)} ${v}점이 파도에 날아갔습니다!`)}

function enterPhase(){const n=chNo();Object.assign(me,{x:rand(220,420),y:rand(180,260),stun:0,safe:2,shake:0,combo:0,comboT:0,hp:5,alive:0,air:4,rank:0,banner:0,surged:false,down:false,walk:0,job:0,jobSpot:-1,used:0,meetUsed:0,lk:0,jam:0,wr:[],spd:0,dbl:0,x3:0,x5:0,guard:0,shield:0,atkCd:0,defCd:0,stk:0,foe:null,rev:0,nextRk:40,pot:0,run:0,warn:-1,over:null});
 things=[];falls=[];fires=[];fx=[];bits=[];others={};joy=null;keys={};chT=0;spawnT=0;
 if(n===1){FACT.forEach(([x,y])=>things.push({k:'factory',x,y,hit:0}));TREES.forEach(([x,y])=>things.push({k:'sprout',x,y,hit:0,gone:0}))}
 rewardLine='';if(n>1&&st(ME)['nk'+(n-1)]!=null&&!st(ME)['rw'+n]){set('rw'+n,1);const it=pickItem(tierOf(st(ME)['nk'+(n-1)]));it[1]();logItem('정리글 보상',it);rewardLine=`<p style="color:#ffd428">📖 정리글 보상 (${TN[tierOf(st(ME)['nk'+(n-1)])-1]}) → <b>${it[0]}</b></p>`}
 acts([]);sendPos(true)}
function sendPos(force){if((MODE!=='student'&&MODE!=='solo')||!ME)return;const t=Date.now();if(!force&&t-me.sent<(pids().length>15?340:220))return;const v=[me.x|0,me.y|0,me.dir].join(',');if(!force&&v===me.last)return;me.sent=t;me.last=v;db.set(P('pos/'+ME),v)}
const bossNow=()=>{const b=S.meta?.boss;return b&&now()<b.t0+BOSS_TOTAL?b:null};
const MEET_VOTE=25000,MEET_TOTAL=34000;
const meetNow=()=>{const m=S.meta?.meet;return m&&now()<m.t0+MEET_TOTAL?m:null};
const playing=()=>chNo()&&left()>0&&!bossNow()&&!meetNow();
const frozen=()=>$('#modal').className==='on'||me.down||(phase()!=='lobby'&&!playing());
function update(dt){
 for(const p in S.pos){if(p===ME||!S.players[p])continue;const[x,y,d]=String(S.pos[p]).split(',').map(Number);const o=others[p]||(others[p]={x,y,walk:0});const dx=x-o.x,dy=y-o.y;o.x+=dx*Math.min(1,dt*8);o.y+=dy*Math.min(1,dt*8);o.walk=Math.hypot(dx,dy)>2?o.walk+dt*10:0;o.dir=d||1}
 fx=fx.filter(f=>(f.t-=dt)>0);fx.forEach(f=>f.y-=dt*30);
 bits=bits.filter(b=>(b.t-=dt)>0);bits.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=320*dt});
 me.flash=Math.max(0,me.flash-dt*1.6);me.banner=Math.max(0,me.banner-dt);me.shake=Math.max(0,me.shake-dt);
 if(MODE==='teacher'||!started)return;
 const n=chNo();
 if(playing()&&left()<=10&&me.tick!==left()){me.tick=left();thump();beep(left()<=3?1200:800,.08)}
 let ix=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),iy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(joy){ix=joy.dx;iy=joy.dy}
 if(n===1&&me.pot&&!left())lose('시간 끝! 챙기지 못했다');
 if(frozen()){me.walk=0;return}
 me.stun=Math.max(0,me.stun-dt);me.safe=Math.max(0,me.safe-dt);for(const k of['atkCd','defCd','shield','spd','dbl','x3','x5'])me[k]=Math.max(0,(me[k]||0)-dt);me.comboT=Math.max(0,me.comboT-dt);if(!me.comboT)me.combo=0;
 if(n!==3&&!me.stun){const l=Math.max(1,Math.hypot(ix,iy)),v=cfg().speed*(n===1&&me.y>waterY()?.6:1)*(me.spd>0?1.55:1);me.x=clamp(me.x+ix/l*v*dt,18,W-18);me.y=clamp(me.y+iy/l*v*dt,60,H-8);if(ix)me.dir=ix>0?1:-1;me.walk=(ix||iy)?me.walk+dt*11:0}else me.walk=0;
 if(!n){sendPos();return}
 chT+=dt;
 if(!me.surged&&surging()){me.surged=true;banner((boost()>2?'역전 찬스 3배! ':'점수 2배! ')+['폭풍 해일!','범인을 찾아!','쓰레기 폭풍!'][n-1],2.6);me.shake=.8;flash('#ff3020',.6);[0,200,400,600].forEach((t,i)=>setTimeout(()=>beep(i%2?620:880,.2,'sawtooth',.14),t));buzz([200,80,200])}
 if(!me.rev&&revT()){me.rev=1;banner(`🔥 역전 타임! 지금 점수 ×${boost()}`,3);me.shake=.6;flash('#ffd428',.5);[0,150,300].forEach((t,i)=>setTimeout(()=>beep(700+i*250,.15,'square',.14),t));buzz([120,60,120])}
 [flood,shadow,shooter][n-1](dt);
 const rk=myRank();if(rk&&pids().length>1&&chT>4){if(me.rank&&rk<me.rank){banner('▲ '+rk+'위!',1);jingle([523,659,784,1047])}
  else if(me.rank&&rk>me.rank&&chT-(me.over||0)>6){me.over=chT;const who=ranking()[rk-2];if(who){toast(`💢 ${nick(who[0])}이(가) 나를 제쳤습니다! 지금 ${rk}위`,1800);beep(220,.15,'sawtooth',.12);setTimeout(()=>beep(160,.25,'sawtooth',.12),130);buzz(80)}}me.rank=rk}
 if(chT>=me.nextRk&&pids().length>1&&!bossNow()){me.nextRk=chT+45;const t3=ranking().slice(0,3).map(([p,v],i)=>`${['🥇','🥈','🥉'][i]}${nick(p)} ${v}`).join('  ');toast(`🏆 중간 순위  ${t3}  ·  나 ${myRank()}위`,4500);beep(660,.1,'triangle',.12)}
 if(n!==3)sendPos();
}
/* 1장: 잠기는 섬 */
function flood(dt){const wy=waterY(),sea=seaNow(),w=wave();
 if(w&&w.d<0){const c=Math.ceil(-w.d);if(me.warn!==w.k*10+c){me.warn=w.k*10+c;banner(`‼ 해일 ${c}`,1);me.shake=.25;beep(600+(3-c)*250,.18,'square',.14);thump();buzz(90)}}
 else if(w&&me.warn!==-2-w.k){me.warn=-2-w.k;banner('🌊 해일이다!',1.2);me.shake=1;flash('#1f6fc8',.7);beep(70,1.2,'sawtooth',.25);buzz([200,60,200,60,300])}
 if(me.pot&&me.y>wy&&!me.safe)lose('파도에 휩쓸렸다');
 if(me.pot>=60&&me.y<=wy){me.beat=(me.beat||0)-dt;if(me.beat<=0){thump();buzz(25);me.beat=Math.max(.28,1.1-me.pot/700-sea/200)}}
 things.forEach(t=>{t.hit=Math.max(0,t.hit-dt);if(t.gone>0){t.gone-=dt;if(t.gone<=0)t.gone=0}});
 if(me.y>wy&&!me.safe){me.air-=dt*(surging()?1.4:1);me.shake=Math.max(me.shake,.05);me.beat=(me.beat||0)-dt;if(me.beat<=0){thump();me.beat=.45}if(me.air<=0)down('물에 잠겼다!')}else me.air=Math.min(4,me.air+dt*2);
 spawnT-=dt;if(spawnT<=0){spawnT=Math.max(.9,4-sea/28)*(surging()?.55:1);fires.push({x:clamp(me.x+rand(-90,90),30,610),y:clamp(me.y+rand(-80,80),80,Math.min(460,wy)),t:1.3})}
 fires.forEach(k=>{k.t-=dt;if(k.t<=0&&!k.done){k.done=true;beep(120,.12,'sawtooth',.12);if(Math.hypot(k.x-me.x,k.y-me.y)<34&&!me.safe){me.stun=1.4;me.combo=0;me.shake=.6;flash('#ff7a20',.6);gain(-30,me.x,me.y-60,'#ff9a9a',18);lose('불벼락!');buzz(180)}}});
 fires=fires.filter(k=>k.t>-.4);
 for(const lv of[30,55,80])if(sea>=lv&&!me['w'+lv]){me['w'+lv]=true;banner(`🌊 바다 ${lv}% 돌파!`,2);me.shake=.7;beep(80,.7,'sawtooth',.2)}}
const nearThing=()=>{let b=null,d=54;for(const t of things){if(t.gone>0||t.y>waterY()+4)continue;const k=Math.hypot(t.x-me.x,t.y-me.y);if(k<d){d=k;b=t}}return b};
function work(){if(!playing()||me.stun||me.down)return;const t=nearThing();if(!t)return;t.hit=.15;
 if(t.k==='factory'){combo();me.run=(me.run||0)+1;const x=potX(),v=5*x*boost();me.pot=(me.pot||0)+v;float('+'+v,t.x,t.y-70,x>=4?'#ff8a3a':'#ffd428',14+x*2);if(me.run%6===0&&x<=8&&me.run<=18){banner(`🔥 ${x}배!`,1);flash('#ff8a3a',.45);jingle([440,660,880,1320]);buzz(70)}bump('smoke');burst(t.x-10,t.y-55,'#8a94a0',5);me.shake=.08}
 else{t.gone=7;bump('tree');gain(6,t.x,t.y-40,'#a8f08a');burst(t.x,t.y-20,'#6cc35a',12);beep(660,.15,'triangle',.12);actSig=null}}
/* 2장: 숲속의 그림자 */
const nearSpot=()=>{let b=-1,d=46;SPOTS.forEach(([x,y],i)=>{const k=Math.hypot(x-me.x,y-me.y);if(k<d){d=k;b=i}});return b};
const nearMan=()=>{let b=null,d=56;for(const p in others){if(!S.players[p])continue;const k=Math.hypot(others[p].x-me.x,others[p].y-me.y);if(k<d){d=k;b=p}}return b};
function dig(){if(!playing()||me.stun||me.down)return;const i=nearSpot();if(i<0)return;const dev=isDev(ME);
 if(!dev&&spotGood(i))return toast('이미 살아 있는 땅입니다.');if(dev&&!spotGood(i))return toast('이미 망가진 땅입니다.');
 if(me.jobSpot!==i){me.jobSpot=i;me.job=0}me.job++;beep(300+me.job*80,.07,'square',.08);burst(SPOTS[i][0],SPOTS[i][1]-8,'#d9b98a',5);buzz(15);
 if(me.job<3)return;me.job=0;me.jobSpot=-1;const m=combo()*boost();gain((dev?35:20)*m,SPOTS[i][0],SPOTS[i][1]-40);bump(dev?'harm':'fix');
 /* 결과는 3초 뒤에 나타나서, 누가 했는지 바로 알 수 없습니다 */
 pending.push({t:dev?3:.6,i,v:dev?0:2})}
function shadow(dt){pending.forEach(p=>{p.t-=dt;if(p.t<=0){const v=p.v+','+now();S.spot[p.i]=v;db.set(P('spot/'+p.i),v)}});pending=pending.filter(p=>p.t>0);
 const h=health();me.beat=(me.beat||0)-dt;if(h<35&&me.beat<=0){thump();me.beat=.5+h/70}
 if(h<35&&!me.low){me.low=true;banner('🔥 숲이 죽어 간다!',2)}if(h>=50)me.low=false;
 if(!isDev(ME)&&playing()){me.accT+=dt;if(me.accT>=3){me.accT=0;if(h>=60)bump('score',5)}}}
function accuse(){if(!playing()||me.stun||me.down)return;const p=nearMan();if(!p)return;if(me.used>=3)return toast('고발은 한 장에 3번까지입니다.');
 me.used++;me.stun=2.2;joy=null;$('#pad').style.display='none';const ph=phase();
 modal(`<h2>🚨 ${esc(nick(p))} 고발!</h2><p class="late">두구두구…</p><p class="late" style="animation-delay:.9s;font-size:20px">정체는…</p><div id="ac"></div>`,'dark');[0,500,900,1200,1450].forEach(t=>setTimeout(thump,t));
 setTimeout(()=>{if(phase()!==ph||!$('#ac'))return;const yes=isDev(p);
  $('#ac').innerHTML=`<h2 style="font-size:26px;color:${yes?'#a8f08a':'#ff6b5e'}">${yes?'🏭 개발업자였다!':'😨 무고한 사람이었다…'}</h2>`;
  if(yes){gain(120);bump('catch');db.set(P(`inbox/${p}/${uid()}`),{t:'caught',at:now()});jingle([523,659,784,1047]);flash('#6cc35a')}else{gain(-60,me.x,me.y-60,'#ff9a9a',20);bump('wrong');beep(100,.6,'sawtooth',.2);buzz(250)}
  setTimeout(()=>{if(phase()===ph&&$('#ac'))modal('')},1300)},1700)}
function caughtDev(){me.stun=6;me.safe=6;me.shake=.8;flash('#e0102a',.8);gain(-100,me.x,me.y-60,'#ff9a9a',20);bump('down');banner('🚨 들켰다!',2);beep(900,.6,'sawtooth',.15);buzz(300)}
/* 3장: 상자를 지켜라 */
const boxY=()=>cv.height-Math.max(120,cv.height*.17);
const FALL={trash:{bad:true,hp:1,pts:8},smoke:{bad:true,hp:2,pts:15},seed:{bad:false,pts:20},bird:{bad:false,pts:25}};
function shooter(dt){spawnT-=dt;me.jam=Math.max(0,me.jam-dt);me.lk=Math.max(0,me.lk-dt);const fast=surging();
 if(spawnT<=0){spawnT=Math.max(.34,.9-chT/220)*(fast?.65:1);const r=Math.random(),k=r<.45?'trash':r<.74?'smoke':r<.89?'seed':'bird',w=Math.min(cv.width,560);
  falls.push({k,x:cv.width/2+rand(-w/2+34,w/2-34),y:-30,v:(cv.height/rand(3.2,4.4))*(1+chT/300)*(fast?1.3:1),hp:FALL[k].hp||1,hit:0})}
 falls.forEach(f=>{f.y+=f.v*dt;f.hit=Math.max(0,f.hit-dt);if(f.y>=boxY()&&!f.done){f.done=true;
   if(FALL[f.k].bad){me.hp--;me.combo=0;bump('leak');me.shake=.5;flash('#e0102a',.5);beep(90,.3,'sawtooth',.22);buzz(150);if(me.hp<=0)down('상자가 부서졌다!')}
   else{gain(FALL[f.k].pts,f.x,f.y-40,'#a8f08a',18);bump('keep');burst(f.x,f.y,'#6cc35a',14);jingle([660,880])}}});
 falls=falls.filter(f=>!f.done)}
function tapFall(x,y){if(chNo()!==3||frozen())return;if(me.jam>0||me.lk>0)return;const f=falls.filter(f=>!f.done&&Math.hypot(f.x-x,f.y-y)<48).sort((a,b)=>b.y-a.y)[0];if(!f){me.combo=0;me.comboT=0;me.lk=.28;const t=now();me.wr=me.wr.filter(q=>t-q<2200);me.wr.push(t);gain(-4,x,y,'#ff9a9a',15);float('헛탭',x,y-24,'#9aa3ad',16);beep(140,.08,'square',.08);if(me.wr.length>=4){me.wr=[];me.jam=1.4;banner('🙅 막 누르면 손가락이 꼬입니다!',1.3);buzz(120);flash('#e0102a',.3)}return}
 if(!FALL[f.k].bad){f.done=true;me.combo=0;gain(-25,f.x,f.y,'#ff9a9a',20);float('지켜야 할 것을 없앴다!',f.x,f.y-24,'#fff');me.shake=.4;beep(100,.3,'sawtooth',.18);return}
 f.hp--;f.hit=.12;burst(f.x,f.y,'#c8d0da',8);buzz(15);if(f.hp>0){beep(260,.07,'square',.09);return}
 f.done=true;const m=combo();gain(FALL[f.k].pts*m*boost(),f.x,f.y-20,m>1?'#ff8a3a':'#ffe27a',15+m*3);burst(f.x,f.y,'#ffd428',12)}
/* 쓰러짐 → 부활 퀴즈 */
function down(why){if(me.safe||me.down)return;bump('down');me.combo=0;me.shake=.7;flash('#e0102a',.8);beep(110,.5,'sawtooth',.22);buzz(250);me.down=true;joy=null;$('#pad').style.display='none';
 const list=REVIVE[chNo()-1],[q,right,...wrong]=list[Math.random()*list.length|0],opts=[right,...wrong].sort(()=>Math.random()-.5),ph=phase();
 modal(`<h2>💀 ${why}</h2><p>개념을 맞히면 <b>바로 부활</b></p><p style="font-size:17px">${q}</p>${opts.map(o=>`<button class="w" data-o="${esc(o)}">${o}</button>`).join('')}<div class="small" id="rv">&nbsp;</div>`,'dark');
 const back=()=>{if(phase()!==ph||!me.down)return;me.down=false;me.safe=3;me.stun=0;me.hp=5;me.air=4;falls=[];fires=[];if(chNo()===1)me.y=Math.max(75,Math.min(me.y,waterY()-45));if(!bossNow())modal('');banner('부활!',1);jingle([392,523,659])};
 on('[data-o]',b=>{document.querySelectorAll('[data-o]').forEach(x=>x.disabled=true);
  if(b.dataset.o===right){b.className='g';bump('quiz');gain(20);setTimeout(back,700)}
  else{b.className='r';let s=6;const tick=()=>{if(!$('#rv')||phase()!==ph)return;$('#rv').innerHTML=`정답: <b>${right}</b> · ${s}초 뒤 부활`;if(s--<=0)return back();setTimeout(tick,1000)};tick()}})}

/* ⑥ 그리기 */
function label(t,x,y,col='#fff',size=11){g.font=`${size}px Galmuri11,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=Math.max(3,size/6);g.strokeStyle='#0b1f4b';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function stamp(name,x,y,h,{flip=false,alpha=1,bob=0,shadow=true}={}){const im=SPR[name].img,w=im.width*h/im.height;g.save();g.globalAlpha=alpha;if(shadow){g.fillStyle='#0005';g.beginPath();g.ellipse(x,y,w*.34,4,0,0,7);g.fill()}g.translate(x,y-bob);if(flip)g.scale(-1,1);g.drawImage(im,-w/2,-h,w,h);g.restore()}
const BOY=new Image(),GIRL=new Image();BOY.src='boy.png';GIRL.src='girl.png';
function person(img,x,y,walk,dir,h){if(!img.complete||!img.naturalWidth)return;const w=img.width*h/img.height,bob=walk?Math.abs(Math.sin(walk))*3:Math.sin(frameT*2);g.fillStyle='#0005';g.beginPath();g.ellipse(x,y,w*.32,4,0,0,7);g.fill();g.save();g.translate(x,y-bob);if(dir<0)g.scale(-1,1);g.rotate(walk?Math.sin(walk)*.05:0);g.drawImage(img,-w/2,-h,w,h);g.restore()}
function body(p,x,y,walk,dir,mine){const h=pids().length>15?.85:1;person(S.players[p]?.av==='girl'?GIRL:BOY,x,y,walk,dir,58*h);label(nick(p),x,y-64*h,mine?'#ffe27a':'#fff')}
function draw(){
 const vw=cv.width,vh=cv.height,tv=MODE==='teacher',ph=phase(),n=chNo()||(/^w\d$/.test(ph)?+ph[1]:1);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#101636';g.fillRect(0,0,vw,vh);g.imageSmoothingEnabled=false;
 if(chNo()===3&&!tv){drawShooter(vw,vh);overlay(vw,vh);return}
 const s=tv?Math.max(vw/W,vh/H):Math.max(Math.max(vw/W,vh/H),Math.min(vw,vh)/340);
 cam.s=s;cam.x=tv||W*s<=vw?(W-vw/s)/2:clamp(me.x-vw/s/2,0,W-vw/s);cam.y=tv||H*s<=vh?(H-vh/s)/2:clamp(me.y-40-vh/s/2,0,H-vh/s);
 const sk=me.shake>0?Math.sin(frameT*75)*9*Math.min(1,me.shake*2):0;g.setTransform(s,0,0,s,-cam.x*s+sk,-cam.y*s);
 const bg=BG[n-1];if(bg.complete&&bg.naturalWidth)g.drawImage(bg,0,0,W,H);else{g.fillStyle='#4f7d3a';g.fillRect(0,0,W,H)}
 const draws=[];
 if(chNo()===1)(tv?[...FACT.map(([x,y])=>({k:'factory',x,y})),...TREES.map(([x,y])=>({k:'sprout',x,y}))]:things).forEach(t=>draws.push({y:t.y,f:()=>{if(t.gone>0){stamp('tree',t.x,t.y,44);return}const f=t.k==='factory';stamp(t.k,t.x+(t.hit?Math.sin(frameT*90)*3:0),t.y,f?58:34);
   if(f){for(let i=0;i<3;i++){const a=(frameT*.7+i/3)%1;g.fillStyle=`rgba(90,96,104,${.6*(1-a)})`;g.beginPath();g.arc(t.x-14+a*16,t.y-60-a*34,5+a*9,0,7);g.fill()}}}}));
 if(chNo()===2)SPOTS.forEach(([x,y],i)=>draws.push({y:y-1,f:()=>{if(spotGood(i))stamp('tree',x,y+6,50);else{stamp('land',x,y+8,26,{shadow:false});stamp('factory',x,y+2,34,{alpha:.95})}
   if(me.jobSpot===i&&me.job){g.fillStyle='#0b1f4b';g.fillRect(x-18,y-56,36,6);g.fillStyle='#ffd428';g.fillRect(x-17,y-55,34*me.job/3,4)}}}));
 if(!tv||!chNo()||chNo()===1||chNo()===2){for(const p in others)if(S.players[p]){const o=others[p];draws.push({y:o.y,f:()=>body(p,o.x,o.y,o.walk,o.dir,false)})}
  if(!tv&&started)draws.push({y:me.y,f:()=>{body(ME,me.x,me.y,me.walk,me.dir,true);if(me.stun)label('💫',me.x,me.y-76,'#fff',18);if(chNo()===1&&me.air<4){g.fillStyle='#0b1f4b';g.fillRect(me.x-22,me.y-86,44,8);g.fillStyle=me.air<2?'#ff4a3a':'#4ac8ff';g.fillRect(me.x-21,me.y-85,42*Math.max(0,me.air)/4,6)}}})}
 draws.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
 if(chNo()===1){const wy=waterY();g.fillStyle='#1f6fc8b8';g.beginPath();g.moveTo(-20,H+40);g.lineTo(-20,wy);for(let x=-20;x<=W+20;x+=20)g.lineTo(x,wy+Math.sin(x/38+frameT*3)*(surging()?11:5));g.lineTo(W+20,H+40);g.fill();g.strokeStyle='#cdeeff';g.lineWidth=3;g.beginPath();for(let x=-20;x<=W+20;x+=20)g.lineTo(x,wy+Math.sin(x/38+frameT*3)*(surging()?11:5));g.stroke()
  fires.forEach(k=>{const p=clamp(1-k.t/1.3,0,1);g.strokeStyle='#ff6a20';g.lineWidth=3;g.beginPath();g.arc(k.x,k.y,34,0,7);g.stroke();g.fillStyle='#ff6a2055';g.beginPath();g.arc(k.x,k.y,34*p,0,7);g.fill();if(k.done)stamp('fire',k.x,k.y+16,44,{shadow:false})})}
 if(chNo()===1&&!tv&&me.pot){const x=potX();label(`💰${me.pot}  ×${x}`,me.x,me.y-92,x>=4?'#ff8a3a':'#ffe27a',15+x*1.5+(Math.sin(frameT*10)>0?1:0))}
 bits.forEach(b=>{g.fillStyle=b.col;g.fillRect(b.x-2,b.y-2,5,5)});
 fx.forEach(f=>label(f.text,f.x,f.y,f.col,f.size));
 g.setTransform(1,0,0,1,0,0);
 if(tv&&chNo())board(vw,vh);
 overlay(vw,vh)}
function drawShooter(vw,vh){const y0=boxY(),sk=me.shake>0?Math.sin(frameT*75)*10*Math.min(1,me.shake*2):0,bg=BG[2];
 if(bg.complete&&bg.naturalWidth){const s=Math.max(vw/bg.width,vh/bg.height);g.drawImage(bg,(vw-bg.width*s)/2,(vh-bg.height*s)/2,bg.width*s,bg.height*s)}
 g.fillStyle=surging()?'#3a0a10b8':'#050a22a8';g.fillRect(0,0,vw,vh);g.save();g.translate(sk,0);
 g.fillStyle='#ffd428';g.fillRect(0,y0+2,vw,4);stamp('box',vw/2,y0+Math.min(96,vh*.13),Math.min(92,vh*.12),{bob:Math.sin(frameT*3)*2});
 label('2126년의 아이에게',vw/2,y0+Math.min(116,vh*.155),'#fff',13);
 falls.forEach(f=>{const bad=FALL[f.k].bad;if(!bad){g.fillStyle='#8fff9a55';g.beginPath();g.arc(f.x,f.y,34+Math.sin(frameT*8)*3,0,7);g.fill()}stamp(f.k,f.x+(f.hit?Math.sin(frameT*90)*5:0),f.y+24,f.k==='smoke'?(f.hp>1?52:40):46,{shadow:false})});
 bits.forEach(b=>{g.fillStyle=b.col;g.fillRect(b.x-3,b.y-3,7,7)});
 fx.forEach(f=>label(f.text,f.x,f.y,f.col,f.size));
 label('❤'.repeat(Math.max(0,me.hp))+'♡'.repeat(5-Math.max(0,me.hp)),vw/2,128,'#ff6b5e',24);
 if(me.combo>1)label(me.combo+' COMBO',vw/2,vh*.3,'#ffd428',26+Math.min(18,me.combo));
 g.restore()}
function overlay(vw,vh){const tv=MODE==='teacher',t=chNo()?left():0;
 const w=wave(),a=Math.max(!tv&&chNo()===1&&me.air<4?(4-me.air)/4:0,t&&t<=20?.4:0,w?.65:0,!tv&&chNo()===1&&me.pot?Math.min(.5,me.pot/800):0);
 if(a>0){const p=a*(.75+.25*Math.sin(frameT*9)),gr=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.25,vw/2,vh/2,Math.max(vw,vh)*.65);gr.addColorStop(0,'rgba(190,0,20,0)');gr.addColorStop(1,`rgba(190,0,20,${p})`);g.fillStyle=gr;g.fillRect(0,0,vw,vh)}
 if(me.flash>0){g.globalAlpha=me.flash*.6;g.fillStyle=me.flashCol;g.fillRect(0,0,vw,vh);g.globalAlpha=1}
 if(t&&t<=10)label(String(t),vw/2,vh*.36,t<=3?'#ff6b5e':'#ffd428',Math.min(120,vh*.18)*(1+.15*Math.max(0,Math.sin(frameT*6.28))));
 if(w&&w.d<0&&tv)label(`‼ 해일 ${Math.ceil(-w.d)}`,vw/2,vh*.5,'#ff5a4a',Math.min(90,vh*.12));
 if(me.banner>0&&!tv)label(me.bannerText,vw/2,vh*.44,Math.sin(frameT*14)>0?'#ff5a4a':'#ffd428',Math.min(34,vw/(me.bannerText.length*.75)))}
/* TV */
function board(vw,vh){const n=chNo();
 if(n!==3){const v=n===1?seaNow():health(),bad=n===1?v>=60:v<=35,w=Math.min(700,vw*.7),x=vw/2-w/2,y=vh*.12;
  g.fillStyle='#0b1f4bdd';g.fillRect(x-14,y-44,w+28,92);label(n===1?`🌊 바다 높이 ${v}%`:`🌳 숲의 건강 ${v}%`,vw/2,y-14,bad?'#ff6b5e':'#fff',28);
  g.fillStyle='#fff3';g.fillRect(x,y,w,30);g.fillStyle=bad?'#ff4a3a':n===1?'#4ac8ff':'#6cc35a';g.fillRect(x,y,w*v/100,30);
  label(n===1?`공장 ${sum('smoke')}번 · 나무 ${sum('tree')}그루`:`개발업자 검거 ${sum('catch')} · 억울한 고발 ${sum('wrong')}`,vw/2,y+70,'#ffd428',22);return}
 const list=ranking().slice(0,8),w=Math.min(620,vw*.6),x=vw/2-w/2,y=vh*.2,row=Math.min(54,vh*.07),max=Math.max(1,...list.map(r=>r[1]));
 g.fillStyle='#0b1f4bdd';g.fillRect(x-16,y-62,w+32,row*Math.max(3,list.length)+80);label('📦 상자를 지킨 순위',vw/2,y-26,'#ffd428',26);
 list.forEach(([p,v],i)=>{const yy=y+i*row;g.fillStyle=['#ffd428','#d8dee9','#e8a06a'][i]||'#5a78b8';g.fillRect(x,yy,w*Math.max(.04,v/max),row-8);label(`${i+1}위  ${nick(p)}  ${v}`,vw/2,yy+row/2+3,'#fff',20)})}
let prevT=0;function loop(t){const dt=Math.min(.05,(t-prevT)/1000||0);prevT=t;frameT+=dt;update(dt);draw();requestAnimationFrame(loop)}

/* ⑦ 조작 */
const pad=$('#pad');
cv.onpointerdown=e=>{if(MODE==='teacher')return;e.preventDefault();
 if(chNo()===3)return tapFall(e.clientX,e.clientY);
 try{cv.setPointerCapture(e.pointerId)}catch(_){}joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};pad.style.display='block';pad.style.left=e.clientX-52+'px';pad.style.top=e.clientY-52+'px';pad.firstChild.style.transform=''};
cv.onpointermove=e=>{if(!joy||e.pointerId!==joy.id)return;let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),k=l>40?40/l:1;dx*=k;dy*=k;joy.dx=Math.abs(dx)<7?0:dx/40;joy.dy=Math.abs(dy)<7?0:dy/40;pad.firstChild.style.transform=`translate(${dx}px,${dy}px)`};
cv.onpointerup=cv.onpointercancel=e=>{if(joy&&e.pointerId===joy.id){joy=null;pad.style.display='none'}};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;keys[e.key]=true;if(e.key===' '){if(chNo()===1)work();if(chNo()===2)dig()}});
addEventListener('keyup',e=>keys[e.key]=false);
let actSig=null;
function acts(list){const sig=list.map(a=>a[0]+a[2]).join();if(sig===actSig)return;actSig=sig;const el=$('#acts');el.innerHTML=list.map((a,i)=>`<button class="${a[2]||''}" data-act="${i}">${a[0]}</button>`).join('');
 el.querySelectorAll('button').forEach(b=>{const f=()=>list[+b.dataset.act][1]();if(MODE==='teacher')b.onclick=f;else b.onpointerdown=e=>{e.preventDefault();f()}})}
function context(){if(!started||!playing()||me.down){acts([]);return}const n=chNo();
 const hd=me.hold?[[me.hold==='bomb'?'💣 폭탄 투척':'🧲 1등 강탈',useHold,'r big']]:[];
 const pv=n!==3&&cfg().pvp?[['⚔ 공격'+(nearFoe()?'!':''),attack,'r'+(me.atkCd>0?' off':'')],['🛡 방어',defend,'w'+(me.defCd>0?' off':'')]]:[];
 if(n===1){const t=nearThing(),list=me.pot?[['💰 챙기기',bank,'big']]:[];if(t)list.push(t.k==='factory'?['🏭 돌리기',work,'r big']:['🌱 심기',work,'g big']);acts([...list,...pv,...hd])}
 else if(n===2){const list=[];if(nearSpot()>=0)list.push(isDev(ME)?['🏭 몰래 짓기',dig,'r big']:['🌱 살리기',dig,'g big']);if(nearMan()&&me.used<3)list.push([`🚨 고발 ${3-me.used}`,accuse,'w']);if(!me.meetUsed)list.push(['🔔 긴급 회의',callMeet,'w s']);acts([...list,...pv,...hd])}
 else acts(hd)}
setInterval(()=>{if(MODE!=='teacher'&&started)context()},120);

/* ⚔ 서로 공격·방어 + 🎁 아이템 */
function nearFoe(){let b=null,d=100;for(const p in others){if(!S.players[p])continue;const k=Math.hypot(others[p].x-me.x,others[p].y-me.y);if(k<d){d=k;b=p}}return b}
const pvpOn=()=>cfg().pvp&&[1,2].includes(chNo())&&playing()&&!me.down;
function useGuard(){if(!(me.guard>0))return false;me.guard--;float('🛡 방패가 막았다!',me.x,me.y-80,'#7fd0ff',20);me.safe=1.2;beep(900,.12,'square',.18);buzz(60);return true}
function attack(){if(!pvpOn()||me.stun||me.atkCd>0)return;const p=nearFoe();if(!p)return toast('가까이에 공격할 친구가 없습니다.');me.atkCd=4;me.stun=.35;me.dir=others[p].x>=me.x?1:-1;
 const rv=me.foe&&me.foe.p===p&&now()-me.foe.t<10000;if(rv)me.foe=null;db.set(P(`inbox/${p}/${uid()}`),{t:'hit',from:ME,at:now(),amt:rv?45:25});float(rv?'⚔ 복수!':'⚔',me.x+me.dir*30,me.y-50,'#ff9a9a',24);beep(420,.08,'square',.16);buzz(30)}
function defend(){if(!pvpOn()||me.defCd>0)return;me.shield=1.6;me.defCd=6;float('🛡',me.x,me.y-70,'#7fd0ff',24);beep(660,.08,'triangle',.15);setTimeout(()=>beep(880,.08,'triangle',.15),70)}
function onPvp(m){if(!pvpOn()||!m.from||!S.players[m.from])return;const back=(t,x)=>db.set(P(`inbox/${m.from}/${uid()}`),Object.assign({t,from:ME,at:now()},x||{})),amt=m.amt||25;
 if(me.safe>0)return back('blocked');
 if(useGuard()){gain(15,me.x,me.y-70,'#7fd0ff',20);return back('blocked')}
 if(me.shield>1.1){me.shield=0;me.defCd=0;gain(35,me.x,me.y-70,'#ffd428',24);float('✨ 완벽 패링!',me.x,me.y-100,'#ffd428',22);bump('block');jingle([784,988,1319]);buzz(60);return back('parried')}
 if(me.shield>0){me.shield=0;gain(15,me.x,me.y-70,'#7fd0ff',20);float('막았다!',me.x,me.y-95,'#7fd0ff',20);bump('block');beep(900,.12,'square',.18);buzz(60);return back('blocked')}
 me.foe={p:m.from,t:now()};float('⚔ '+nick(m.from),me.x,me.y-95,'#ff9a9a',16);
 const cut=Math.floor((me.pot||0)*.3);if(cut){me.pot-=cut;float('💰 '+cut+' 털렸다!',me.x,me.y-115,'#ff9a9a',16)}
 me.stun=1.3;me.combo=0;me.shake=.5;flash('#e0102a',.5);gain(-amt,me.x,me.y-60,'#ff9a9a',20);bump('hurt');beep(150,.25,'sawtooth',.2);buzz(150);back('stole',{amt:amt+cut})}
const ITEMS=[
 ['⚡ 질주 (12초)',()=>{me.spd=12},1],['✨ 점수 ×2 (15초)',()=>{me.dbl=15},1],['🛡 방패 1회',()=>{me.guard=Math.max(me.guard||0,1)},1],
 ['💰 보너스 +80',()=>gain(80,me.x,me.y-70,'#ffd428',22),1],['⚔ 공격·방어 즉시 충전',()=>{me.atkCd=0;me.defCd=0},1],
 ['🔥 점수 ×3 (12초)',()=>{me.x3=12},2],['🛡🛡 방패 3회',()=>{me.guard=3},2],['👻 무적 8초',()=>{me.safe=8},2],['💣 폭탄 (버튼으로 투척)',()=>{me.hold='bomb'},2],
 ['💎 점수 ×5 (8초)',()=>{me.x5=8},3],['💰 대박 +250',()=>gain(250,me.x,me.y-70,'#ffd428',24),3],['🧲 1등 점수 뺏기 (버튼으로 사용)',()=>{me.hold='drain'},3]];
const logItem=(src,it)=>{const n=chNo();set('itlog',((st(ME).itlog||'')+(st(ME).itlog?'|':'')+n+'|'+src+'|'+it[0]).replace(/\|{2,}/g,'|'))};
const pickItem=(min=1,noHold=false)=>{const L=ITEMS.filter(i=>i[2]>=min&&!(noHold&&/폭탄|뺏기/.test(i[0])));return L[Math.random()*L.length|0]};
function useHold(){const k=me.hold;if(!k||!playing()||me.down||me.stun)return;const ids=pids().filter(p=>p!==ME);if(!ids.length)return toast('상대가 없습니다.');
 if(k==='bomb'){let t=ids.filter(p=>others[p]&&Math.hypot(others[p].x-me.x,others[p].y-me.y)<190);if(chNo()===3||!t.length)t=ids.slice().sort(()=>Math.random()-.5).slice(0,2);t.forEach(p=>db.set(P(`inbox/${p}/${uid()}`),{t:'bomb',from:ME,at:now()}));float('💣 투척!',me.x,me.y-70,'#ff9a9a',24);burst(me.x,me.y-20,'#ffb36b',16);beep(220,.3,'sawtooth',.2)}
 else{const top=ranking().find(r=>r[0]!==ME);if(!top)return;db.set(P(`inbox/${top[0]}/${uid()}`),{t:'drain',from:ME,at:now(),amt:40});float('🧲 '+nick(top[0])+' 강탈!',me.x,me.y-70,'#a8f08a',20);beep(500,.15,'triangle',.18)}
 me.hold=null}
function onBomb(m){if(!playing()||me.down||me.safe>0)return;if(useGuard())return;float('💣 '+nick(m.from)+'의 폭탄!',me.x,me.y-90,'#ff9a9a',18);if(chNo()===3){me.jam=2;me.combo=0}else me.stun=1.8;me.combo=0;me.shake=.5;flash('#e0102a',.4);gain(-15,me.x,me.y-60,'#ff9a9a',18);beep(120,.4,'sawtooth',.2);buzz(150)}
function onDrain(m){if(!playing()||me.down||me.safe>0||useGuard())return;const amt=m.amt||40;gain(-amt,me.x,me.y-60,'#ff9a9a',20);float('🧲 '+nick(m.from),me.x,me.y-90,'#ff9a9a',16);db.set(P(`inbox/${m.from}/${uid()}`),{t:'stole',from:ME,at:now(),amt});buzz(100)}

/* ⑧ 화면 */
const note=(n,p=ME)=>S.note[n]?.[p]||'';
const nz=s=>String(s).replace(/\s+/g,'');
const noteKw=t=>{const T=nz(t),k=[...new Set([...words(),...LEARN.flatMap(L=>L.words.map(w=>w[0])),...LEARN.flatMap(L=>L.thinkers.map(x=>x[0]))])].filter(w=>T.includes(nz(w)));return k.filter(w=>!k.some(x=>x!==w&&nz(x).includes(nz(w))))};
const notePts=n=>Math.min(n,6)*15,tierOf=n=>n>=3?3:n>=1?2:1,TN=['보통','좋은','최고급'];
const fin=p=>(st(p).score||0)+(st(p).es||0)+(st(p).gp||0);
const by=f=>pids().map(p=>[p,f(p)]).filter(r=>r[1]>0).sort((x,y)=>y[1]-x[1]);
const bdBox=(t,arr)=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:3px 6px;font-size:12px;color:#0b1f4b"><b>${t}</b>${arr.slice(0,5).map(([p,v],i)=>`<div>${i+1}. ${esc(nick(p))} ${v}${p===ME?' ◀':''}</div>`).join('')||'<div>-</div>'}</div>`;
const noteSum=p=>[1,2,3].reduce((s,n)=>s+(st(p)['ns'+n]||0),0);
const boards=(n,all)=>bdBox('🏆 종합',ranking().slice(0,5))+bdBox('📝 정리글왕',by(noteSum))+(all?bdBox(['🌱 심은 나무','🌱 살린 땅','🎵 최고 콤보'][n-1],by(p=>st(p)[['tree','fix','combo'][n-1]]||0))+bdBox('⚡ 사상가 퀴즈',by(p=>st(p).quiz||0)):'');
const cards=L=>L.words.map(([w,m])=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:4px 7px;font-size:13px"><b style="background:#ffd428">${w}</b> ${m}</div>`).join('')+L.thinkers.map(([w,m])=>`<div style="text-align:left;background:#e4efff;border:2px solid #0b1f4b;padding:4px 7px;font-size:13px"><b>👤 ${w}</b> ${m}</div>`).join('');
function wrapCard(n){const L=LEARN[n-1],s=st(ME),mine=[`점수 ${s.score||0} · ${myRank()||'-'}위`,n===1?`공장 ${s.smoke||0}번 · 나무 ${s.tree||0}그루 · 바다 ${S.meta.sea??0}% · 날린 점수 ${s.lost||0}`:n===2?`숲 ${S.meta.health??0}% · 내 정체: ${isDev(ME)?'개발업자':'지킴이'}`:`놓친 쓰레기 ${s.leak||0} · 담은 생명 ${s.keep||0}`].join(' · ');
 modal(`<div class="small">정리 카드 ${n}/3 · ${mine}</div><h2>📖 ${L.title}</h2>${cards(L)}<p><b>${L.ask}</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${boards(n)}</div><textarea id="nt" maxlength="150" style="height:76px">${esc(note(n)||L.start)}</textarea><button id="ok">한 문장 보내기</button><div class="small" id="saved">${note(n)?'✅ 냈습니다. 고쳐 낼 수 있습니다.':'개념어를 넣어 한 문장으로!'}</div>`);
 on('#ok',()=>{const t=$('#nt').value.trim();if(t.length<L.start.trim().length+6)return toast('한 문장을 조금 더 써 주세요.');S.note[n]=Object.assign({},S.note[n],{[ME]:t});db.set(P(`note/${n}/${ME}`),t);beep(660,.2,'triangle',.12);const kw=noteKw(t),pts=notePts(kw.length),prev=st(ME)['ns'+n]||0;if(pts>prev){bump.raw=1;bump('score',pts-prev);bump.raw=0;set('ns'+n,pts)}set('nk'+n,kw.length);
  $('#saved').innerHTML=`✅ 개념어 <b>${kw.length}개</b>${kw.length?' ('+esc(kw.join(', '))+')':''} → 정리글 점수 +${pts}<br>🎁 ${n<3?`다음 장 시작 때 <b>${TN[tierOf(kw.length)-1]} 아이템</b>을 받습니다. 개념어를 더 넣으면 등급 UP!`:'최종 점수에 반영됩니다.'}`})}
const bars=counts=>{const max=Math.max(1,...counts);return PLEDGE.map((p,i)=>`<div style="text-align:left;font-size:14px">${p} · ${counts[i]}<div style="height:12px;background:#ffd428;width:${Math.max(3,counts[i]/max*100)}%"></div></div>`).join('')};
function voteScreen(){const v=+S.vote[ME]||0;
 modal(`<h2>📦 상자에 약속 하나를 넣으세요</h2><p>이 상자는 <b>100년 뒤</b>에 열립니다.<br>내가 오늘부터 지킬 수 있는 것 하나!</p>${PLEDGE.map((c,i)=>`<button class="${v===i+1?'':'w'} s" data-v="${i+1}">${c}</button>`).join('')}<div class="small">${v?'✅ 넣었습니다. 마감 전까지 바꿀 수 있습니다.':''}</div>`,'dark');
 on('[data-v]',b=>{S.vote={[ME]:+b.dataset.v};db.set(P('vote/'+ME),+b.dataset.v);jingle([440,660]);voteScreen()})}
const endingNo=()=>{const m=S.meta;return((m.sea??60)<50?1:0)+((m.health??40)>=50?1:0)};
const seals=()=>[['🌊 바다',(S.meta.sea??60)<50,`${S.meta.sea??0}%`],['🌳 숲',(S.meta.health??0)>=50,`${S.meta.health??0}%`]].map(([n,ok,v],i)=>`<div class="late" style="animation-delay:${1.6+i*1.5}s;background:${ok?'#2f7d3a':'#b8302a'};color:#fff;border:3px solid #fff;padding:7px;font-size:18px">${n} ${v} … <b>${ok?'지켰다':'무너졌다'}</b></div>`).join('');
const resultLine=()=>`🌊 바다 ${S.meta.sea??0}% · 🌳 숲 ${S.meta.health??0}% · ✊ 약속 ${S.meta.pledged??0}개`;
function openScreen(){const e=ENDING[endingNo()],ph=phase();
 modal(`<h2>쿵… 100년 뒤에서 택배가 왔습니다</h2><div id="bx" style="font-size:80px">📦</div><p class="small">보낸 사람: 2126년의 아이 · 반품 불가</p>${seals()}<div id="after"></div>`,'dark');
 [200,1300,2200,2900,3400,3800].forEach((t,i)=>setTimeout(()=>{if(phase()!==ph||!$('#bx'))return;thump();beep(70+i*25,.3,'sawtooth',.16);buzz(60+i*20);$('#bx').animate([{transform:'rotate(-14deg) scale(1.15)'},{transform:'rotate(14deg)'},{transform:'none'}],{duration:260})},t));
 setTimeout(()=>{if(phase()!==ph||!$('#after'))return;const good=endingNo()===2;if(good)jingle([523,659,784,1047,1319]);else beep(90,.9,'sawtooth',.2);
  $('#bx').textContent=e[1];$('#after').innerHTML=`<h2 style="font-size:23px;color:${good?'#a8f08a':'#ff6b5e'}">${e[0]}</h2><p style="font-size:16px">“${e[2]}”</p><p class="small">${resultLine()}<br>이 아이에게 답장을 씁니다.</p>`},5200)}
const gradeHTML=()=>{const r=S.grade[ME];return r&&r.sent?`<div class="box" style="background:#fff;color:#0b1f4b"><b>📮 선생님의 채점</b><p>개념 이해 ${r.a} · 근거 ${r.b} · 설득력 ${r.c}<br>${esc(r.fb||'')}</p></div>`:''};
const itemFx=l=>/×5/.test(l)?'8초 동안 얻는 점수가 5배 → 한 번에 큰 역전':/×3/.test(l)?'12초 동안 점수 3배':/×2/.test(l)?'15초 동안 점수 2배':/대박/.test(l)?'즉시 +250점':/보너스/.test(l)?'즉시 +80점':/방패/.test(l)?'공격·폭탄을 막아 점수 손실 방지':/무적/.test(l)?'8초 동안 아무에게도 당하지 않음':/질주/.test(l)?'12초 동안 이동 1.5배':/폭탄/.test(l)?'가까운 친구를 기절·감점시켜 내 순위 상승':/뺏기/.test(l)?'1등에게서 40점 빼앗음':/충전/.test(l)?'공격·방어 대기시간 없이 바로 사용':'게임에 도움';
function itemReport(){const raw=(st(ME).itlog||'').split('|').filter(Boolean),L=[];for(let i=0;i+2<raw.length;i+=3)L.push([raw[i],raw[i+1],raw[i+2]]);
 const nk=[1,2,3].map(n=>st(ME)['nk'+n]).map((k,i)=>k==null?'':`정리${i+1} 개념어 ${k}개→${TN[tierOf(k)-1]}`).filter(Boolean).join(' · ');
 return `<div style="text-align:left;background:#fff8d6;border:2px solid #0b1f4b;padding:5px 7px;font-size:12px;color:#0b1f4b;max-height:22vh;overflow:auto"><b>🎁 내가 얻은 아이템 ${L.length}개</b>${nk?`<div>${nk}</div>`:''}${L.map(([n,s,l])=>`<div>${n}장 ${s}: <b>${esc(l)}</b><br>&nbsp;&nbsp;→ ${itemFx(l)}</div>`).join('')||'<div>아직 없습니다. 정리글에 개념어를 많이 쓰면 다음 장에 좋은 아이템을 받습니다.</div>'}<div style="margin-top:3px">💡 글에 쓴 개념어도 같은 원리: 개념어가 많을수록 점수가 높아집니다.</div></div>`}
function writeScreen(){const c=cfg(),k='fut_essay_'+ROOM+ME,old=ls.get(k)||S.essay[ME]?.text||'',e=ENDING[endingNo()];
 modal(`<h2>📝 ${esc(c.topic)}</h2><p class="small" style="background:#fff;border:2px dashed #d8483f;padding:6px;text-align:left">${e[1]} <b>${e[0]}</b> “${e[2]}”</p><div class="small" style="text-align:left"><b>R 역할</b> ${esc(c.role)} · <b>A 독자</b> ${esc(c.aud)}<br><b>F 형식</b> ${esc(c.form)} · <b>T 주제</b> ${esc(c.topic)}<br><b>S 할 일</b> ${esc(c.verb)}<br>${c.minLen}자 이상, 낱말 3개 이상</div>
 ${itemReport()}<div class="row"><button class="w s" id="help">📖 개념 보기</button>${[1,2,3].some(n=>note(n))?'<button class="w s" id="mine">내 정리 문장 넣기</button>':''}</div><textarea id="es" style="height:28vh">${esc(old)}</textarea><div class="small" id="cnt"></div><div class="row"><button id="send">상자에 넣어 보내기</button><button class="w s" id="chatb">💬 채팅</button></div><div id="gr">${gradeHTML()}</div>`,'wide');
 const ta=$('#es'),count=t=>words().filter(w=>t.includes(w)).length,ok=t=>t.length>=c.minLen&&count(t)>=Math.min(3,words().length);
 const upd=()=>{const t=ta.value;$('#cnt').textContent=`${t.length}/${c.minLen}자 · 낱말 ${count(t)}/3 ${ok(t)?'✅':''}`;ls.set(k,t)};ta.oninput=upd;upd();
 on('#send',()=>{const t=ta.value.trim();if(!ok(t))return toast(`${c.minLen}자 이상, 개념어 3개 이상이 필요합니다.`);db.set(P('essay/'+ME),{text:t.slice(0,3000),at:now()});{const kw=noteKw(t);set('es',Math.min(300,kw.length*30)+Math.min(60,Math.round(t.length/6)))}jingle([523,784]);toast('보냈습니다. 고쳐서 다시 낼 수 있습니다.')});
 on('#chatb',()=>chatBox(writeScreen));
 on('#mine',()=>{ta.value=(ta.value+'\n'+[1,2,3].map(n=>note(n)).filter(Boolean).join('\n')).trim();upd()});
 on('#help',()=>{modal(`<h2>📖 개념</h2>${LEARN.map(L=>`<b>${L.title}</b>${cards(L)}`).join('')}<button id="back">글로 돌아가기</button>`,'wide');on('#back',writeScreen)})}
function intro(){const ph=phase(),n=chNo();
 if(/^w\d$/.test(ph))return wrapCard(+ph[1]);
 if(ph==='lobby')modal(`<img class="px" src="k_full.png" style="height:100px;align-self:center" alt=""><h2>${esc(nick(ME))}, 택배 기다리는 중</h2><p>화면을 누른 채 끌면 움직입니다.<br>선생님이 시작할 때까지 돌아다녀 보세요.</p><button id="ok">돌아다니기</button>`);
 else if(n){const c=CH[n-1],dev=n===2&&isDev(ME),extra=n===2?`<h2 style="color:${dev?'#ff6b5e':'#a8f08a'};font-size:22px">당신은 ${dev?'🏭 몰래 개발업자':'🌱 지킴이'}</h2>${dev?'<p class="small">들키지 마세요. 땅을 망치면 큰 점수! 결과는 3초 뒤에 나타납니다.</p>':'<p class="small">숲 건강이 60% 이상이면 점수가 계속 쌓입니다.</p>'}`:n===3?`<p style="color:#ffb36b">2장이 끝났을 때 숲 건강 ${S.meta.health??0}%</p>`:'';
  modal(`<div class="small">${c.genre} · ${c.sub}</div><h2>${c.name}</h2>${pic(['factory','tree','box'][n-1],70)}${extra}${rewardLine}<p>${c.goal}</p><p class="small">👆 ${c.how}</p><button id="ok">▶ 시작</button>`,'dark')}
 else if(ph==='vote')return voteScreen();
 else if(ph==='open')return openScreen();
 else if(ph==='write')return writeScreen();
 else{endSig='';return endBoard()}
 on('#ok',()=>modal(''))}

/* ⑨ HUD */
const t0hint=()=>0;
function hint(n){if(!started||!playing())return'';
 if(n===1){if(me.pot&&me.pot>=150)return'점수가 쌓였어요! 💰챙기기를 눌러야 내 점수!';const t=nearThing();return t?(t.k==='factory'?'🏭 돌리기를 연타! (많이 돌릴수록 바다가 차오름)':'🌱 심기를 누르면 바다가 천천히 차올라요'):'공장(🏭)이나 묘목(🌱) 쪽으로 걸어가세요. 파도가 오면 위쪽으로!'}
 if(n===2){const sp=nearSpot();if(isDev(ME))return sp>=0?'🏭 몰래 짓기! (3번 누르면 숲이 망가짐, 들키지 않게)':'빈 땅(갈색 원)으로 가서 몰래 공장을 지으세요';return sp>=0?'🌱 살리기 연타 → 나무가 자랍니다':'땅으로 가서 살리거나, 수상한 사람 옆에서 🚨고발!'}
 return'떨어지는 쓰레기·매연을 톡! 씨앗·새는 건드리지 마세요'}
const htmlCache={};function setHTML(s,h){const el=$(s);if(htmlCache[s]!==h){htmlCache[s]=h;el.innerHTML=h;return true}return false}
function ui(){if(!started)return;if(MODE==='teacher')return teacherUI();
 const ph=phase(),n=chNo(),t=left(),s=st(ME);
 let h=`<span class="tag y">${esc(PHASE[ph])}</span>`;
 if(n){h+=`<span class="tag ${t<=20?'r':''}">⏱ ${mmss(t)}</span><span class="tag">★ ${s.score||0}${pids().length>1?` · ${myRank()}위`:''}</span>`;
  {const mm=boost()*itemMul();if(mm>1)h+=`<span class="tag y">×${mm}</span>`}
  if(n){const hh=hint(n);if(hh)h+=`<span class="tag y" style="flex-basis:100%">👉 ${hh}</span>`}
  if(n===1){if(me.pot)h+=`<span class="tag r">💰 ${me.pot} (못 챙김)</span>`;const v=seaNow();h+=`<span class="tag ${v>=60?'r':''}">🌊 바다 ${v}%</span>`}
  if(n===2){const v=health();h+=`<span class="tag ${v<=35?'r':''}">🌳 숲 ${v}%</span><span class="tag y">${isDev(ME)?'🏭 개발업자':'🌱 지킴이'}</span>`}}
 if(n&&!t&&!bossNow())h+='<span class="tag r">⛔ 시간 끝! TV를 보세요</span>';
 if(MODE==='solo')h+=`<button class="s r" id="sn">다음 ▶</button><button class="s w" id="sc">난입</button>`;
 setHTML('#hud',h);on('#sn',()=>{if(phase()==='end')return location.href=location.pathname;next()});on('#sc',sendBoss);
 const unread=chats().length>chatSeen;
 setHTML('#side',(/^w\d$/.test(ph)?'<button class="s" id="wc">📖 정리 카드</button>':'')+(ph==='vote'?'<button class="s" id="vt">📦 약속</button>':'')+(cfg().chat&&!n&&ph!=='write'?`<button class="s w" id="chatb">💬${unread?' •':''}</button>`:''));
 if(ph==='end')endBoard();on('#chatb',()=>chatBox());on('#wc',()=>wrapCard(+phase()[1]));on('#vt',voteScreen)}

/* ⚡ 사상가 난입: 18초 안에 답하기 → 7초 해설 */
let rewardLine='',endSig='',endShown=false,bossItem=null,bossSig='',bossPaid='',bossSec=0;
function bossUI(){if(!started||!S.meta)return;const b=bossNow();
 if(!b){if(bossSig){bossSig='';modal('');if(me.down){me.down=false;me.safe=2.5;me.hp=5;falls=[];fires=[]}}return}
 const list=BOSS[b.ch],[who,taunt,opts,ans,why]=list[b.i%list.length],el=now()-b.t0,res=S.boss[b.id]||{},tv=MODE==='teacher',mine=res[ME];
 if(el<BOSS_ANSWER){const sig=b.id+'q'+(mine??'')+(tv?Object.keys(res).length:'');
  if(bossSig!==sig){if(!bossSig){[0,150,300,450].forEach((t,i)=>setTimeout(()=>beep(200+i*130,.18,'sawtooth',.18),t));buzz([200,100,200])}bossSig=sig;chatOpen=false;joy=null;$('#pad').style.display='none';
   modal(`<h2 style="color:#ff6b5e;font-size:22px">⚡ ${who} 난입!</h2><p style="font-size:18px">“${taunt}”</p>${opts.map((o,i)=>tv?`<div class="tag">${'①②③④'[i]} ${o}</div>`:`<button class="${mine===i?'':'w'} s" data-b="${i}" ${mine!=null?'disabled':''}>${'①②③④'[i]} ${o}</button>`).join('')}<div id="bsec" style="font-size:32px"></div><div class="small">${tv?`답한 학생 ${Object.keys(res).length}/${pids().length}`:mine!=null?'숨죽이고 기다리세요…':'빨리 맞힐수록 점수가 큽니다!'}</div>`,'dark');
   on('[data-b]',e=>{const v=+e.dataset.b;S.boss[b.id]=Object.assign({},res,{[ME]:v});db.set(P(`boss/${b.id}/${ME}`),v);if(v===ans&&bossPaid!==b.id){bossPaid=b.id;bump.raw=1;bump('score',50+Math.round((BOSS_ANSWER-(now()-b.t0))/200));bump.raw=0;bump('quiz');bossItem=pickItem(1,true);bossItem[1]();logItem('사상가',bossItem)}beep(520,.1)})}
  const sec=Math.ceil((BOSS_ANSWER-el)/1000);if($('#bsec')&&bossSec!==sec){bossSec=sec;$('#bsec').textContent=sec;thump();if(sec<=5)beep(1000,.1)}return}
 if(bossSig!==b.id+'r'){bossSig=b.id+'r';const v=Object.values(res),hitn=v.filter(x=>x===ans).length;
  modal(`<h2>${who}의 대답</h2><p class="late" style="font-size:20px;color:#ffd428">${'①②③④'[ans]} ${opts[ans]}</p><p class="late" style="animation-delay:.8s">${why}</p><p class="late" style="animation-delay:1.6s">맞힌 학생 <b>${hitn}</b>/${pids().length}명${tv?'':mine===ans?`<br><span style="color:#a8f08a;font-size:20px">정답! 점수 획득</span><br><span style="color:#ffd428;font-size:18px">🎁 아이템: ${bossItem?bossItem[0]:''}</span>`:'<br><span style="color:#ff6b5e">아쉽습니다</span>'}</p>`,'dark');
  setTimeout(()=>{if(!tv&&mine===ans)jingle([523,659,784,1047]);else beep(160,.4,'sawtooth',.15)},400)}}
setInterval(bossUI,100);
/* 🔔 긴급 회의: 25초 토론 후 투표 → 가장 많이 지목된 사람 공개 */
let meetSig='',meetDone='',meetBots='';
function meetUI(){if(!started||!S.meta)return;const m=meetNow();
 if(!m){if(meetSig){meetSig='';modal('')}return}
 const el=now()-m.t0,V=S.meetv?.[m.id]||{},tv=MODE==='teacher',ps=pids(),mine=V[ME];
 if(MODE==='solo'&&meetBots!==m.id&&el>3000){meetBots=m.id;ps.filter(p=>p!==ME).forEach(p=>{const d=ps.filter(isDev);db.set(P(`meetv/${m.id}/${p}`),Math.random()<.5&&d.length?d[0]:ps[Math.random()*ps.length|0])})}
 if(el<MEET_VOTE){const sig=m.id+'q'+(mine??'')+(tv?Object.keys(V).length:'');
  if(meetSig!==sig){if(!meetSig){[0,200,400].forEach((t,i)=>setTimeout(()=>beep(300+i*200,.2,'square',.15),t));buzz([200,100,200])}meetSig=sig;chatOpen=false;joy=null;$('#pad').style.display='none';
   modal(`<h2 style="color:#ff6b5e;font-size:22px">🔔 긴급 회의!</h2><p style="font-size:15px">${esc(nick(m.by))}님이 소집했습니다.<br>누가 개발업자일까요? <b>말로 토론</b>하고 25초 안에 한 명을 지목하세요.</p>${tv?`<div class="tag">투표 ${Object.keys(V).length}/${ps.length}명</div>`:ps.filter(p=>p!==ME).map(p=>`<button class="${mine===p?'':'w'} s" data-mv="${esc(p)}" style="margin:2px">${esc(nick(p))}</button>`).join('')+`<button class="${mine==='skip'?'':'w'} s" data-mv="skip">🤷 기권</button>`}<div id="msec" style="font-size:30px"></div><div class="small">${tv?'학생들이 토론하는 중…':mine!=null?'투표 완료! 바꿀 수 있습니다.':'맞게 지목하면 +100, 억울한 사람을 지목하면 -40'}</div>`,'dark');
   on('[data-mv]',e=>{const v=e.dataset.mv;S.meetv=Object.assign({},S.meetv,{[m.id]:Object.assign({},V,{[ME]:v})});db.set(P(`meetv/${m.id}/${ME}`),v);beep(520,.1)})}
  const sec=Math.ceil((MEET_VOTE-el)/1000);if($('#msec'))$('#msec').textContent=sec;return}
 const cnt={};Object.values(V).forEach(v=>{if(v!=='skip')cnt[v]=(cnt[v]||0)+1});const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]),tie=top.length>1&&top[0][1]===top[1][1],out=!tie&&top[0]?top[0][0]:null,yes=out&&isDev(out);
 if(meetSig!==m.id+'r'){meetSig=m.id+'r';
  modal(`<h2>투표 결과</h2>${top.slice(0,4).map(([p,c])=>`<div class="tag">${esc(nick(p))} ${c}표</div>`).join('')||'<p>아무도 지목하지 않았습니다.</p>'}<p class="late" style="animation-delay:1.2s;font-size:20px">${out?`${esc(nick(out))}님은…`:'동점! 아무도 쫓겨나지 않았습니다.'}</p>${out?`<h2 class="late" style="animation-delay:2.6s;color:${yes?'#a8f08a':'#ff6b5e'}">${yes?'🏭 개발업자였다!':'🌱 억울한 지킴이였다…'}</h2>`:''}`,'dark');
  [1200,2600].forEach(t=>setTimeout(()=>{thump();if(t>2000)yes?jingle([523,659,784,1047]):beep(110,.6,'sawtooth',.2)},t));
  if(meetDone!==m.id&&MODE!=='teacher'){meetDone=m.id;setTimeout(()=>{
   if(out&&mine===out){if(yes){gain(100,me.x,me.y-60,'#a8f08a',20);bump('catch')}else{gain(-40,me.x,me.y-60,'#ff9a9a',18);bump('wrong')}}
   if(out&&yes&&isDev(ME)&&mine!==out&&!isDev(out)){}
   if(out===ME&&yes)caughtDev();if(out&&!yes&&isDev(ME))gain(80,me.x,me.y-60,'#ffd428',18)},2700)}}}
setInterval(meetUI,150);
function callMeet(){if(!chNo()||chNo()!==2||bossNow()||meetNow())return;if((+S.meta.meetN||0)>=3)return toast('회의는 한 장에 3번까지입니다.');if(MODE!=='teacher'){if(me.meetUsed)return toast('회의 소집은 한 장에 한 번입니다.');me.meetUsed=1}
 setMeta({meetN:(+S.meta.meetN||0)+1,meet:{id:uid(),by:MODE==='teacher'?'📢':ME,t0:now()},end:Math.max(S.meta.end,now())+MEET_TOTAL})}
function sendBoss(){const n=chNo();if(!n)return toast('1~3장 진행 중에 누르세요.');if(bossNow())return;const used=+S.meta.bossN||0;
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
function enter(ph){const p={phase:ph,boss:null,end:0};if(ph==='w1')p.sea=seaNow();if(ph==='w2')p.health=health();if(ph==='open')p.pledged=Object.keys(S.vote||{}).length;if(ph==='ch2'){S.spot={};db.set(P('spot'),null);p.meetN=0;p.meet=null}if(ph.startsWith('ch'))p.end=now()+chMin(+ph[2])*60000;
 setMeta(p)}
function next(){const ph=phase();if(ph==='lobby'&&!pids().length)return toast('아직 들어온 학생이 없습니다.');const i=FLOW.indexOf(ph);if(i<FLOW.length-1)enter(FLOW[i+1])}
function prev(){const i=FLOW.indexOf(phase());if(i>0)enter(FLOW[i-1])}
function settings(){const c=cfg(),F=[['min1','1장 시간(분)','number'],['min2','2장 시간(분)','number'],['min3','3장 시간(분)','number'],['speed','이동 속도','number'],['minLen','논술 최소 글자','number'],['words','개념어(쉼표)'],['topic','T 주제'],['role','R 역할'],['aud','A 독자'],['form','F 형식'],['verb','S 할 일']];
 modal(`<h2>⚙️ 수업 설정</h2><table>${F.map(f=>`<tr><td style="white-space:nowrap">${f[1]}</td><td><input id="f_${f[0]}" type="${f[2]||'text'}" value="${esc(c[f[0]])}"></td></tr>`).join('')}<tr><td>서로 공격·방어(1·2장)</td><td><input type="checkbox" id="f_pvp" style="width:auto" ${c.pvp?'checked':''}></td></tr><tr><td>학생 채팅</td><td><input type="checkbox" id="f_chat" style="width:auto" ${c.chat?'checked':''}></td></tr></table><div class="row"><button id="save">저장</button><button class="w s" id="reset">기본값</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('#save',()=>{const v={};F.forEach(f=>{let x=$('#f_'+f[0]).value;if(f[2]){x=+x;if(!(x>0))x=DEF[f[0]]}v[f[0]]=x});[1,2,3].forEach(n=>v['min'+n]=clamp(v['min'+n],1,20));v.speed=clamp(v.speed,70,260);v.pvp=$('#f_pvp').checked;v.chat=$('#f_chat').checked;ls.set('fut_cfg',JSON.stringify(v));setMeta({cfg:v});toast('저장했습니다.');enterTeacher()});
 on('#reset',()=>{ls.set('fut_cfg','{}');setMeta({cfg:null});enterTeacher()});on('#x',enterTeacher)}
const auto=p=>{const t=S.essay[p]?.text||'';return{len:t.length,w:words().filter(w=>t.includes(w))}};
function gradeList(){const sub=pids().filter(p=>S.essay[p]);
 modal(`<h2>📝 채점 (${sub.length}/${pids().length} 제출)</h2><table><tr><th>학생</th><th>정체</th><th>글자</th><th>개념어</th><th>채점</th></tr>${pids().map(p=>{const a=auto(p),r=S.grade[p];return`<tr><td>${esc(nick(p))}</td><td>${isDev(p)?'🏭':'🌱'}</td><td>${S.essay[p]?a.len:'-'}</td><td>${S.essay[p]?a.w.length:'-'}</td><td>${S.essay[p]?`<button class="s ${r?'g':''}" data-g="${p}">${r?r.a+r.b+r.c+(r.sent?' ✉':''):'채점'}</button>`:'작성 중'}</td></tr>`}).join('')}</table>
 <div class="row"><button class="s" id="sendall">채점 결과 돌려주기</button><button class="w s" id="csv">CSV</button><button class="w s" id="cp">전체 복사</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('[data-g]',e=>gradeOne(e.dataset.g));on('#x',enterTeacher);on('#csv',csv);on('#cp',()=>copy(sub.map(p=>nick(p)+'\n'+S.essay[p].text).join('\n\n')));
 on('#sendall',()=>{pids().forEach(p=>{if(S.grade[p]){S.grade[p].sent=true;db.set(P(`grade/${p}/sent`),true)}});toast('학생 화면에 돌려줬습니다.');gradeList()})}
function gradeOne(p){const sub=pids().filter(x=>S.essay[x]),i=sub.indexOf(p),a=auto(p),r=Object.assign({a:'중',b:'중',c:'중',fb:''},S.grade[p]);let hl=esc(S.essay[p].text);words().forEach(w=>hl=hl.split(esc(w)).join(`<b style="background:#ffd428">${esc(w)}</b>`));
 modal(`<h2>${esc(nick(p))} <span class="small">(${i+1}/${sub.length}) ${a.len}자 · 개념어 ${a.w.length}</span></h2><div class="chat" style="height:28vh;white-space:pre-wrap;font-size:15px;flex:none">${hl}</div>
 ${[['a','개념 이해'],['b','근거'],['c','설득력']].map(([k,n])=>`<div class="row"><b style="width:96px">${n}</b>${['상','중','하'].map(v=>`<button class="s pick ${r[k]===v?'on':''}" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div>`).join('')}
 <div class="row">${['개념을 정확히 썼습니다.','이유를 한 문장 더 써 보세요.','개념어의 뜻을 살려 써 보세요.','반대 의견에도 답해 보세요.'].map(t=>`<button class="w s" data-q="${t}">${t}</button>`).join('')}</div><textarea id="fb" style="height:60px" placeholder="한 줄 피드백">${esc(r.fb)}</textarea>
 <div class="row"><button id="sv">저장하고 다음 ▶</button><button class="w s" id="list">목록</button></div>`,'wide');
 on('[data-k]',e=>{r[e.dataset.k]=e.dataset.v;document.querySelectorAll(`[data-k="${e.dataset.k}"]`).forEach(b=>b.classList.toggle('on',b===e))});
 on('[data-q]',e=>{$('#fb').value=($('#fb').value+' '+e.dataset.q).trim()});on('#list',gradeList);
 on('#sv',()=>{r.fb=$('#fb').value.trim();S.grade[p]=r;db.set(P('grade/'+p),r);{const gp=['a','b','c'].reduce((s,k)=>s+({상:100,중:60,하:30}[r[k]]||0),0);db.set(P(`st/${p}/gp`),gp)}sub[i+1]?gradeOne(sub[i+1]):gradeList()})}
function csv(){const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const rows=[['번호·별명','2장 정체','점수','공장','나무','최고 챙김','날린 점수','검거','억울한 고발','쓰러짐','퀴즈 정답','약속','정리1','정리2','정리3','논술','개념 이해','근거','설득력','피드백'],...pids().map(p=>{const s=st(p),r=S.grade[p]||{};return[nick(p),isDev(p)?'개발업자':'지킴이',s.score||0,s.smoke||0,s.tree||0,s.best||0,s.lost||0,s.catch||0,s.wrong||0,s.down||0,s.quiz||0,PLEDGE[(S.vote[p]||0)-1]||'',note(1,p),note(2,p),note(3,p),S.essay[p]?.text||'',r.a,r.b,r.c,r.fb]})];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`100년뒤택배_${ROOM}.csv`;a.click()}
function copy(t){const done=()=>toast('복사했습니다.'),old=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done()};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()}
const joinURL=()=>location.origin+location.pathname+'?room='+ROOM+(qs.get('demo')?'&demo=1':'');
function qrBox(){const q=qrcode(0,'M');q.addData(joinURL());q.make();
 modal(`<h1>100년 뒤에서 온 택배</h1><div class="row"><div style="width:min(38vh,260px);background:#fff">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><div><p>방 코드</p><div style="font-size:52px;letter-spacing:6px">${ROOM}</div><button class="w s" id="cp">주소 복사</button></div></div><p id="who" class="small"></p><button id="x">닫기</button>`,'wide');on('#cp',()=>copy(joinURL()));on('#x',()=>modal(''))}
let wallSig='';
function endBoard(){const rk=pids().map(p=>[p,fin(p)]).sort((x,y)=>y[1]-x[1]),tv=MODE==='teacher',sig='e'+rk.map(r=>r.join(':')).join()+(tv?'':JSON.stringify(S.grade[ME]||0));if(sig===endSig&&$('#modal').className==='on')return;endSig=sig;
 const med=['🥇','🥈','🥉'],first=!endShown,my=rk.findIndex(r=>r[0]===ME)+1;endShown=true;
 const row=([p,v],i)=>`<div class="${first?'late':''}" style="${first?`animation-delay:${[3,1.5,0][i]}s;`:''}background:${i?'#fff':'#ffd428'};color:#0b1f4b;border:3px solid #0b1f4b;padding:6px 8px;margin:4px 0;text-align:left"><b style="font-size:${i?20:26}px">${med[i]} ${esc(nick(p))}</b> <b style="float:right;font-size:${i?20:26}px">${v}점</b><div class="small" style="color:#0b1f4b">게임·정리글 ${st(p).score||0} + 논술 ${(st(p).es||0)+(st(p).gp||0)}</div></div>`;
 modal(`<h2>🏆 최종 순위 TOP 3</h2><div class="small">최종 점수 = 게임 점수 + 정리글 점수 + 논술(개념어 자동 채점 + 선생님 채점)</div>${rk.slice(0,3).map(row).join('')||'<p>아직 점수가 없습니다.</p>'}${tv?'':`<p>${my?`나는 <b>${my}위</b> · ${rk[my-1][1]}점`:''}</p><p>100년 뒤의 아이는<br>오늘 당신이 한 일로 만들어집니다.</p><div id="gr">${gradeHTML()}</div>`}`,'wide')}
let revealAt=0;
function devReveal(){const d=pids().filter(isDev);if(!d.length)return'<p>이번 반에는 개발업자가 없었습니다.</p>';
 const fresh=Date.now()-revealAt<500;return`<p style="font-size:20px">🕵️ 개발업자 공개 ${d.map((p,i)=>`<b class="${fresh?'late':''}" style="animation-delay:${2+i*1.6}s;background:#d8483f;color:#fff;padding:2px 8px;margin:0 3px;display:inline-block">🏭 ${esc(nick(p))}</b>`).join('')}</p>`}
function wall(){const n=+phase()[1],L=LEARN[n-1],list=pids().filter(p=>note(n,p)),top=ranking().slice(0,3),sig=n+list.map(p=>note(n,p)).join('|')+pids().length;if(sig===wallSig)return;wallSig=sig;
 if(n===2&&!revealAt){revealAt=Date.now();pids().filter(isDev).forEach((p,i)=>{[0,500,900].forEach(t=>setTimeout(thump,900+i*1600+t));setTimeout(()=>{beep(90,.6,'sawtooth',.2)},2000+i*1600)})}
 modal(`<h2>📖 ${L.title}</h2>${n===2?devReveal():''}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${boards(n,1)}</div><p><b>${L.ask}</b></p><p>${L.words.map(w=>`<b style="background:#ffd428">${w[0]}</b>`).join(' ')} · ${L.thinkers.map(t=>'👤'+t[0]).join(' ')}</p><div class="chat" style="height:40vh;columns:2;font-size:15px">${list.map(p=>`<div style="break-inside:avoid;border-bottom:2px dashed #0b1f4b55;padding:3px 0"><b>${esc(nick(p))}</b> <span style="background:#ffd428;font-size:11px;padding:0 4px">개념어 ${noteKw(note(n,p)).length}</span> ${esc(note(n,p))}</div>`).join('')||'<span class="small">문장이 도착하길 기다리는 중…</span>'}</div><div class="row"><span>${list.length}/${pids().length}명</span><button class="w s" id="x">닫기</button></div>`,'wide');
 on('#x',()=>modal(''))}
let voteSig='';
function voteBoard(){const v=Object.values(S.vote||{}).map(Number),counts=PLEDGE.map((_,i)=>v.filter(x=>x===i+1).length),sig=phase()+counts.join()+pids().length;if(sig===voteSig)return;voteSig=sig;
 if(phase()==='vote')modal(`<h2>📦 상자에 담긴 우리의 약속</h2><p>${v.length}/${pids().length}명</p>${bars(counts)}<button class="w s" id="x">닫기</button>`,'dark');
 else{const e=ENDING[endingNo()];modal(`<h2>100년 뒤에서 온 택배</h2><div style="font-size:80px" class="late">📦</div>${seals()}<div class="late" style="animation-delay:5.2s"><div style="font-size:60px">${e[1]}</div><h2 style="color:${endingNo()===2?'#a8f08a':'#ff6b5e'}">${e[0]}</h2><p style="font-size:18px">“${e[2]}”</p></div><button class="w s" id="x">닫기</button>`,'dark');[200,1000,1600,2400,3100,3900,4400,4800].forEach(t=>setTimeout(thump,t))}
 on('#x',()=>modal(''))}
function teacherUI(){const ph=phase(),n=chNo(),total=pids().length;
 let h=`<span class="tag y">${esc(PHASE[ph])}</span><span class="tag">방 ${ROOM} · ${total}명</span>`;
 if(n)h+=`<span class="tag ${left()<=20?'r':''}">⏱ ${mmss(left())}</span><span class="tag">${CH[n-1].sub}</span>`;
 if(ph==='write')h+=`<span class="tag">제출 ${pids().filter(p=>S.essay[p]).length}/${total}</span>`;
 setHTML('#hud',h);
 setHTML('#side',`<button class="w s" id="qr">QR</button><button class="w s" id="set">⚙️ 설정</button><button class="w s" id="chatb">💬 채팅${chats().length>chatSeen?' •':''}</button><button class="w s" id="gr">📝 채점</button>${n?'<button class="w s" id="more">+1분</button>':''}${/^w\d$|^open$|^vote$/.test(ph)?'<button class="w s" id="show">📺 다시 보기</button>':''}<button class="w s" id="new">새 방</button>`);
 if(ph==='end')endBoard();
 on('#qr',qrBox);on('#set',settings);on('#chatb',()=>chatBox());on('#gr',gradeList);on('#more',()=>setMeta({end:Math.max(now(),S.meta.end)+60000}));on('#show',()=>{wallSig=voteSig='';enterTeacher()});on('#new',()=>{if(confirm('새 방을 만들까요? 지금 방 기록은 남습니다.'))newRoom()});
 acts([...(n?[['⚡ 사상가 난입',sendBoss,'r']]:[]),...(n===2?[['🔔 긴급 회의',callMeet,'w']]:[]),...(ph!=='end'?[[NEXT[ph]+' ▶',()=>{if(Date.now()-lastNext<900)return;lastNext=Date.now();modal('');beep(520);next()},'']]:[]),['◀ 이전',()=>{if(confirm('이전 단계로 돌아갈까요?'))prev()},'w s']]);
 if($('#who'))$('#who').textContent=pids().map(nick).join(' · ')}
let lastNext=0;
function enterTeacher(){const ph=phase();wallSig=voteSig=endSig='';if(ph==='lobby')qrBox();else if(/^w\d$/.test(ph))wall();else if(ph==='vote'||ph==='open')voteBoard();else if(ph==='end')endBoard();else modal('')}
/* TV 긴장 음악: 남은 시간이 줄수록 빨라집니다 */
let bgmAt=0,bgmN=0;
setInterval(()=>{if(MODE!=='teacher'||!started||!chNo()||bossNow())return;const t=left();if(!t||Date.now()<bgmAt)return;
 if(t<=10){bgmAt=Date.now()+1000;thump();return}const r=Math.min(1,t/(chMin(chNo())*60));bgmAt=Date.now()+240+r*620;bgmN++;beep(bgmN%2?82:87,.22,'triangle',.22);if(r<.5)setTimeout(()=>beep(bgmN%4<2?330:392,.07,'square',.04),120)},60);

/* ⑫ 연결 */
let gen=0,lastPhase='',seenInbox=null;
function onInbox(v){S.inbox=v||{};if(seenInbox===null){seenInbox=new Set(Object.keys(S.inbox));return}
 for(const k in S.inbox){if(seenInbox.has(k))continue;seenInbox.add(k);const m=S.inbox[k];
  if(m.t==='caught'){if(chNo()===2&&!me.safe)caughtDev()}
  else if(m.t==='hit')onPvp(m);
  else if(m.t==='stole'&&now()-m.at<11000){gain(m.amt||25,me.x,me.y-60,'#a8f08a',20);bump('hits');jingle([523,659,784]);me.stk=(me.stk||0)+1;if(me.stk%3===0){gain(50,me.x,me.y-95,'#ffd428',22);float('🔥 3연속 성공!',me.x,me.y-120,'#ffd428',20)}}
  else if(m.t==='blocked'){me.stun=1.6;me.stk=0;gain(-10,me.x,me.y-60,'#ff9a9a',16);float('막혔다!',me.x,me.y-90,'#9aa3ad',18)}
  else if(m.t==='parried'){me.stun=2.5;me.combo=0;me.stk=0;gain(-30,me.x,me.y-60,'#ff9a9a',20);float('✨ 패링당했다!',me.x,me.y-90,'#ffd428',18);buzz(120)}
  else if(m.t==='bomb')onBomb(m);
  else if(m.t==='drain')onDrain(m)}}
function connect(ready){const my=++gen;let first=true;lastPhase='';started=false;seenInbox=null;Object.assign(S,{meta:null,players:{},pos:{},st:{},spot:{},inbox:{},chat:{},boss:{},news:{},meetv:{},vote:{},note:{},essay:{},grade:{}});for(const k in htmlCache)delete htmlCache[k];actSig=null;
 const sub=(k,f)=>db.on(P(k),v=>{if(my!==gen)return;f(v)});
 const changed=k=>{if(!started)return;if(k==='chat'&&chatOpen)chatList();if(MODE==='teacher'){if(k==='note'&&/^w\d$/.test(phase())&&$('#modal .chat'))wall();if(k==='vote'&&phase()==='vote'&&$('#modal').className==='on')voteBoard()}if(k==='grade'&&MODE!=='teacher'&&$('#gr'))$('#gr').innerHTML=gradeHTML();if(k!=='pos')ui()};
 sub('meta',v=>{if(!v){modal(`<h2>방을 찾는 중</h2><p>방 코드 <b>${ROOM}</b><br>선생님이 방을 열었는지 확인해 주세요.</p><button class="w s" onclick="location.href=location.pathname">처음으로</button>`);return}
  S.meta=v;
  if(first){first=false;
   ['players','pos','st','spot','chat','boss','news','meetv'].concat(MODE==='student'?[]:MODE==='solo'?[]:['vote','note','essay','grade']).forEach(k=>sub(k,x=>{
     if(k==='st'&&ME){S.st=Object.assign(x||{},S.st[ME]?{[ME]:Object.assign({},x&&x[ME],S.st[ME])}:{})}else S[k]=x||{};if(k==='news')onNews();changed(k)}));
   if(ME)sub('inbox/'+ME,onInbox);
   if(MODE==='student'){[1,2,3].forEach(n=>sub(`note/${n}/${ME}`,x=>{if(x)S.note[n]={[ME]:x}}));sub('vote/'+ME,x=>{if(x)S.vote={[ME]:x}});sub('essay/'+ME,x=>{if(x)S.essay={[ME]:x}});sub('grade/'+ME,x=>{S.grade=x?{[ME]:x}:{};changed('grade')})}
   setTimeout(()=>{if(my!==gen)return;started=true;if(ready)ready();phaseCheck();ui()},LIVE?900:150);return}
  if(started){phaseCheck();ui()}})}
function onNews(){const v=S.news;if(started&&v&&v.text&&v.p!==ME&&now()-v.at<5000){toast(v.text,2200);beep(740,.1,'square',.08);setTimeout(()=>beep(988,.14,'square',.08),90)}}
function phaseCheck(){const ph=phase();if(ph===lastPhase)return;if(ph!=='w2')revealAt=0;lastPhase=ph;actSig=null;chatOpen=false;bossSig='';pending=[];
 if(MODE==='teacher'){me.flash=0;things=[];falls=[];fires=[];enterTeacher();return}
 enterPhase();intro()}
setInterval(()=>{if(started&&S.meta)ui()},400);

/* ⑬ 시작 */
const TITLE=`<h1>100년 뒤에서<br>온 택배</h1>`;
const FOOT='<div class="small">© 김정환 · M.A.D.T (Moral And Digital Teacher)</div>';
function join(){let av='boy';
 modal(`${TITLE}<div class="row"><button class="pick on" data-av="boy"><img class="px" src="boy.png" style="height:86px" alt="남학생"></button><button class="pick" data-av="girl"><img class="px" src="girl.png" style="height:86px" alt="여학생"></button></div>
 ${ROOM?`<b>방 코드 ${ROOM}</b>`:'<input id="code" maxlength="6" placeholder="방 코드" autocapitalize="characters">'}<input id="nick" maxlength="8" placeholder="번호와 별명 (예: 7번콩)"><button id="go">▶ 택배 받기</button><div class="row"><button class="w s" id="solo">혼자 맛보기</button><button class="w s" id="tc">교사 화면</button></div>${FOOT}`);
 on('[data-av]',b=>{av=b.dataset.av;document.querySelectorAll('[data-av]').forEach(x=>x.classList.toggle('on',x===b))});
 on('#solo',()=>location.href='?mode=solo');on('#tc',()=>location.href='?mode=teacher');
 on('#go',()=>{const code=ROOM||$('#code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,''),n=$('#nick').value.trim();if(code.length<4)return toast('방 코드를 확인해 주세요.');if(!n)return toast('번호와 별명을 적어 주세요.');
  ROOM=code;ME=ls.get('fut_pid_'+code)||'p'+uid();ls.set('fut_pid_'+code,ME);ls.set('fut_me_'+code,JSON.stringify({nick:n,av}));history.replaceState(0,'','?room='+code+(qs.get('demo')?'&demo=1':''));resume({nick:n,av})})}
function resume(info){connect(()=>{if(!S.players[ME]){S.players[ME]=info;db.set(P('players/'+ME),info)}sendPos(true)})}
function newRoom(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';ROOM=[0,0,0,0].map(()=>A[Math.random()*A.length|0]).join('');ls.set('fut_host',ROOM);
 let c=null;try{c=JSON.parse(ls.get('fut_cfg'))}catch(e){}db.set(P('meta'),{phase:'lobby',seed:uid(),cfg:c,end:0});connect()}
function teacher(){modal(`<h2>교사 비밀번호</h2><input id="pin" type="password" inputmode="numeric"><button id="ok">확인</button>`);
 const go=()=>{if($('#pin').value!==PIN)return toast('비밀번호가 다릅니다.');const last=ls.get('fut_host');
  modal(`${TITLE}${last?`<button id="res">이어서 진행 (${esc(last)})</button>`:''}<button class="${last?'w':''}" id="mk">새 방 만들기</button><div class="row" style="flex-wrap:nowrap"><input id="rc" maxlength="4" placeholder="다른 반 방 코드" autocapitalize="characters"><button class="w s" id="rgo">이어서</button></div><p class="small">반마다 새 방을 만들고 코드를 적어 두세요.</p>`);
  on('#res',()=>{ROOM=last;connect()});on('#rgo',()=>{const c=$('#rc').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==4)return toast('방 코드 4자리를 넣어 주세요.');ROOM=c;ls.set('fut_host',c);connect()});on('#mk',newRoom)};on('#ok',go);$('#pin').onkeydown=e=>{if(e.key==='Enter')go()}}
/* 혼자 맛보기: 가상의 친구 5명 */
function solo(){ROOM='SOLO';ME='me';const names=['콩','밤','솔','별','귤'];let sd;for(let i=0;;i++){sd='solo'+i+uid();const ids=['me','bot0','bot1','bot2','bot3','bot4'].sort((a,b)=>hash(sd+a)-hash(sd+b));if(ids.indexOf('me')%5!==1)break}db.set(P('meta'),{phase:'lobby',seed:sd,end:0});db.set(P('players/me'),{nick:'나',av:'boy'});
 const bots=names.map((n,i)=>{const id='bot'+i;db.set(P('players/'+id),{nick:n,av:i%2?'girl':'boy'});db.set(P('st/'+id),{score:40+i*30});return{id,x:150+i*80,y:200,tx:300,ty:300}});
 setInterval(()=>{if(!chNo())return;const b=bots[Math.random()*bots.length|0],s=st(b.id);db.set(P(`st/${b.id}/score`),(s.score||0)+10+(Math.random()*20|0));if(chNo()===1){const k=Math.random()<.75?'smoke':'tree';db.set(P(`st/${b.id}/${k}`),(s[k]||0)+(k==='smoke'?8:1))}if(chNo()===2){const i=Math.random()*12|0;db.set(P('spot/'+i),(isDev(b.id)?0:2)+','+now())}},1500);
 setInterval(()=>bots.forEach(b=>{if(Math.hypot(b.tx-b.x,b.ty-b.y)<12){b.tx=rand(80,560);b.ty=rand(100,430)}const a=Math.atan2(b.ty-b.y,b.tx-b.x);b.x+=Math.cos(a)*18;b.y+=Math.sin(a)*18;db.set(P('pos/'+b.id),`${b.x|0},${b.y|0},${b.tx>b.x?1:-1}`)}),250);
 connect()}
if(MODE==='teacher')document.body.classList.add('tv');
requestAnimationFrame(loop);
initDB().then(()=>{if(MODE==='teacher')return teacher();if(MODE==='solo')return solo();
 let info=null;try{info=JSON.parse(ls.get('fut_me_'+ROOM))}catch(e){}if(ROOM&&info){ME=ls.get('fut_pid_'+ROOM);resume(info)}else join()});
