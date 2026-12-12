'use strict';
/* ① 설정 */
const FIREBASE_CONFIG={apiKey:"AIzaSyAPJAMUITr6w0H63Ze1L1eViCsuq3zXlbE",authDomain:"nation-game-cf684.firebaseapp.com",
 databaseURL:"https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"nation-game-cf684",
 storageBucket:"nation-game-cf684.firebasestorage.app",messagingSenderId:"947361689624",appId:"1:947361689624:web:9f09cd27fbd2334ae0136d"};
const PIN='0624',W=640,H=480;
const DEF={min:3,speed:130,chat:true,names:false,minLen:150,words:'도덕,양심,규범,자아,정체성,가치,책임,인격,행복',
 topic:'내가 기게스라면 어떻게 했을까?',role:'반지를 주운 나',aud:'반지를 받게 될 다음 생의 나',form:'편지',verb:'겪은 장면 하나를 근거로 설득하기',cards:CRISIS.join('\n')};
const PHASE={lobby:'대기',ch1:CH[0].name,wrap1:'정리 1',ch2:CH[1].name,wrap2:'정리 2',ch3:CH[2].name,wrap3:'정리 3',reborn:'환생',now:'현생 · 상자 열기',write:'서·논술',end:'마침'};
const BOSS_ANSWER=18000,BOSS_TOTAL=25000;
const FLOW=['lobby','ch1','wrap1','ch2','wrap2','ch3','wrap3','reborn','now','write','end'];

/* ② 공통 */
const qs=new URLSearchParams(location.search),MODE=qs.get('mode')==='teacher'?'teacher':qs.get('mode')==='solo'?'solo':'student';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return(h^h>>>15)>>>0};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let toastT;function toast(m,ms=2600){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms)}
let AC;function beep(f,d=.09,type='square',v=.05){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
 const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const jingle=a=>a.forEach((f,i)=>setTimeout(()=>beep(f,.16,'triangle',.14),i*90));
const thump=()=>{beep(70,.14,'sine',.35);setTimeout(()=>beep(55,.16,'sine',.3),160)};
addEventListener('pointerdown',()=>beep(1,.01,'sine',.001),{once:true});
const IMG={};['boy','girl','k_smile','k_q','k_love','k_sad','k_full','k_happy'].forEach(n=>{IMG[n]=new Image();IMG[n].src=n+'.png'});
function modal(html,cls=''){const m=$('#modal');m.className=html?'on':'';m.innerHTML=html?`<div class="box ${cls}">${html}</div>`:''}
const on=(s,f)=>document.querySelectorAll(s).forEach(e=>e.onclick=()=>f(e));

/* ③ 저장소 */
let db,LIVE=false,OFF=0;
/* 시연용 저장소: 같은 브라우저의 창끼리 '바뀐 칸'만 주고받습니다 (실수업은 Firebase) */
function memory(persist){const KEY='past2_demo';let tree={};const subs=[];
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
  const f=D.getDatabase(A.initializeApp(FIREBASE_CONFIG,'past')),fail=()=>toast('⚠️ 저장 실패. 인터넷과 Firebase 규칙을 확인해 주세요.',5000);
  db={set:(p,v)=>D.set(D.ref(f,p),v).catch(fail),on:(p,cb)=>D.onValue(D.ref(f,p),s=>cb(s.val()),fail)};
  D.onValue(D.ref(f,'.info/serverTimeOffset'),s=>OFF=+s.val()||0);LIVE=true;return}catch(e){console.error(e)}}
 db=memory(true);
}
const now=()=>Date.now()+OFF;

/* ④ 상태 */
let ROOM=(qs.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),ME=null,started=false;
const S={meta:null,players:{},pos:{},st:{},inbox:{},chat:{},cres:{},note:{},pickres:{},pickwhy:{},alive:{},boss:{},essay:{},grade:{}};
const P=p=>`rooms/${ROOM}/past2/${p}`;
const cfg=()=>Object.assign({},DEF,S.meta?.cfg);
const words=()=>cfg().words.split(',').map(s=>s.trim()).filter(Boolean);
const phase=()=>S.meta?.phase||'lobby';
const pids=()=>Object.keys(S.players).sort();
const nick=p=>S.players[p]?.nick||'누군가';
const st=p=>S.st[p]||{};
const left=()=>S.meta?.end?Math.max(0,Math.ceil((S.meta.end-now())/1000)):0;
const mmss=s=>`${s/60|0}:${String(s%60).padStart(2,'0')}`;
const order=()=>S.meta?.order?S.meta.order.split(','):[];
function link(pid,r,dir){const o=order(),n=o.length,i=o.indexOf(pid);if(i<0||n<2)return null;return o[(i+dir*(1+r%(n-1))+n)%n]}
const crisisNow=()=>{const c=S.meta?.crisis;return c&&c.until>now()?c:null};

/* ⑤ 마을 수치: 뺏기/나누기/고치기/반지 선택으로 오르내립니다 */
function town(){let t=50,n=Math.max(1,pids().length);for(const p of pids()){const s=st(p);t+=((s.share||0)*4+(s.fix||0)*5-(s.steal||0)*6)/n;for(let i=0;i<SPOT.length;i++){const c=s['c'+i];if(c)t+=(c.a==='good'?7:-7)/n}}return clamp(Math.round(t),0,100)}

/* ⑥ 게임 세계 */
const cv=$('#cv'),g=cv.getContext('2d');
const me={x:320,y:300,vx:0,vy:0,dir:1,walk:0,ring:false,stun:0,food:[],orbs:[],shadows:[],cool:0,sent:0,last:'',hunger:0,ringT:0,danger:0,beat:0,shake:0,tick:0,surged:false,surge:0,surgeHit:false,banner:0,spd:0,dbl:0,x3:0,x5:0,guard:0,ghost:0,nextRk:40,rev:0};
const others={};let keys={},joy=null,fx=[],cam={x:0,y:0,s:1},frameT=0;
const SPOTS=[[110,165],[240,160],[420,170],[455,300],[140,320],[320,355]];
function resize(){cv.width=innerWidth;cv.height=innerHeight}addEventListener('resize',resize);resize();
const mapNo=()=>/^(ch|wrap)2$/.test(phase())?1:/^(ch|wrap)3$/.test(phase())?2:phase()==='now'?clamp((S.meta.open||1)-1,0,2):0;
const float=(text,x,y,col='#fff')=>fx.push({text,x,y,col,t:1.4});
function bump(k,v=1){const s=Object.assign({},st(ME));s[k]=(s[k]||0)+v;S.st[ME]=s;db.set(P(`st/${ME}/${k}`),s[k])}
function setSt(k,v){S.st[ME]=Object.assign({},st(ME),{[k]:v});db.set(P(`st/${ME}/${k}`),v)}
const bag=()=>{const s=st(ME);return Math.max(0,(s.got||0)+(s.take||0)+(s.recv||0)-(s.share||0)-(s.lost||0)-(s.fix||0)*2)};
const held=()=>Array.isArray(st(ME).vals)?st(ME).vals:[];
const spawn=()=>({x:70+Math.random()*440,y:90+Math.random()*340});
function enterPhase(){const ph=phase();Object.assign(me,{x:90+Math.random()*460,y:150+Math.random()*260,ring:false,stun:0,hunger:0,ringT:0,danger:0,shake:0,surged:false,surge:0,banner:0,spd:0,dbl:0,x3:0,x5:0,guard:0,ghost:0,nextRk:40,rev:0,townS:null,tk:0,keep:0,gold:6});joy=null;keys={};
 me.food=ph==='ch1'?Array.from({length:7},spawn):[];
 me.orbs=ph==='ch2'?VALUES.map((v,i)=>({v,gone:held().includes(v),x:90+(i%4)*150+Math.random()*30,y:100+(i/4|0)*130+Math.random()*30})):[];
 const kind=ph==='ch1'?['도둑']:ph==='ch2'?['유혹','유혹','유혹']:ph==='ch3'?['경비','경비']:[];
 me.shadows=kind.map((k,i)=>({k,x:i?560:80,y:90+i*140,vx:i%2?-55:55,vy:i?35:-40,rest:6+i*3}));
 rewardLine='';const cn=ph.startsWith('ch')?+ph[2]:0;if(cn>1&&st(ME)['nk'+(cn-1)]!=null&&!st(ME)['rw'+cn]){setSt('rw'+cn,1);const it=pickItem(tierOf(st(ME)['nk'+(cn-1)]));it[1]();logItem('정리글 보상',it);rewardLine=`<p style="color:#ffd428">📖 정리글 보상 (${TN[tierOf(st(ME)['nk'+(cn-1)])-1]}) → <b>${it[0]}</b></p>`}
 for(const k in others)delete others[k];sendPos(true)}
function sendPos(force){if(MODE!=='student'&&MODE!=='solo')return;const t=Date.now();if(!force&&t-me.sent<(pids().length>15?320:220))return;const v=[me.x|0,me.y|0,me.ring?1:0,me.dir].join(',');if(!force&&v===me.last)return;me.sent=t;me.last=v;db.set(P('pos/'+ME),v)}
const frozen=()=>$('#modal').className==='on'||!['lobby','ch1','ch2','ch3','reborn','now'].includes(phase())||(phase().startsWith('ch')&&!left());
const near=(x,y,d=46)=>Math.hypot(me.x-x,me.y-y)<d;
const nearPlayer=()=>{let b=null,d=52;for(const p in others){const o=others[p];if(o.ring)continue;const k=Math.hypot(o.x-me.x,o.y-me.y);if(k<d){d=k;b=p}}return b};

/* 점수·아이템 (닭 게임 방식) */
const itemMul=()=>me.x5>0?5:me.x3>0?3:me.dbl>0?2:1;
const ranking=()=>pids().map(p=>[p,st(p).score||0]).sort((x,y)=>y[1]-x[1]);
const myRank=()=>ranking().findIndex(r=>r[0]===ME)+1;
const revT=()=>phase().startsWith('ch')&&left()>0&&left()<=10;
/* 역전 타임: 마지막 10초는 순위가 낮을수록 배수가 큽니다 (상위 ×2 · 중간 ×3 · 하위 ×5) */
const revMul=()=>{if(!revT())return 1;const N=pids().length,r=myRank();if(N<2||!r)return 3;const f=(r-1)/(N-1);return f>=.75?5:f>=.4?3:2};
function gain(v,x=me.x,y=me.y-95,col='#ffe27a'){const m=v>0?itemMul()*revMul():1,t=Math.round(v*m);bump('score',t);float((t>0?'+':'')+t+(m>1?' ×'+m:''),x,y,col)}
const ITEMS=[
 ['⚡ 질주 (12초)',()=>{me.spd=12},1],['✨ 점수 ×2 (15초)',()=>{me.dbl=15},1],['🛡 방패 1회 (추격자 막기)',()=>{me.guard=Math.max(me.guard||0,1)},1],
 ['💰 보너스 +80',()=>gain(80),1],['🍞 식량 +2',()=>{bump('got',2);gain(20)},1],
 ['🔥 점수 ×3 (12초)',()=>{me.x3=12},2],['🫥 투명 (15초)',()=>{me.ghost=15},2],['🛡🛡 방패 3회',()=>{me.guard=3},2],
 ['💣 폭탄 (버튼으로 투척)',()=>{me.hold='bomb';actSig=null},2],
 ['💎 점수 ×5 (8초)',()=>{me.x5=8},3],['💰 대박 +250',()=>gain(250),3],['🫥 완전 투명 (25초)',()=>{me.ghost=25},3],['🧲 1등 점수 뺏기 (버튼으로 사용)',()=>{me.hold='drain';actSig=null},3]];
/* 보관형 아이템: 버튼을 눌러야 터집니다 (닭 게임과 같은 방식) */
function useHold(){const k=me.hold;if(!k||frozen()||me.stun)return;const ids=pids().filter(p=>p!==ME);if(!ids.length)return toast('상대가 없습니다.');
 if(k==='bomb'){let t=ids.filter(p=>others[p]&&!others[p].ring&&Math.hypot(others[p].x-me.x,others[p].y-me.y)<190);if(!t.length)t=ids.slice().sort(()=>Math.random()-.5).slice(0,2);t.forEach(p=>send(p,'bomb'));float('💣 투척!',me.x,me.y-80,'#ff9a9a');me.shake=.4;beep(220,.3,'sawtooth',.2)}
 else{const top=ranking().find(r=>r[0]!==ME);if(!top)return;db.set(P(`inbox/${top[0]}/${uid()}`),{t:'drain',from:ME,at:now(),amt:60});float('🧲 '+nick(top[0])+' 강탈!',me.x,me.y-80,'#a8f08a');beep(500,.15,'triangle',.18)}
 me.hold=null;actSig=null}
const blocked=()=>{if(me.ghost>0){float('🫥 피했다!',me.x,me.y-90,'#9fe0ff');return true}if(me.guard>0){me.guard--;float('🛡 막았다!',me.x,me.y-90,'#7fd0ff');beep(900,.12,'square',.18);return true}return false};
function onBomb(m){if(!phase().startsWith('ch')||blocked())return;me.stun=1.8;me.shake=.6;float(`💣 ${cfg().names?nick(m.from)+'의 ':''}폭탄!`,me.x,me.y-90,'#ff9a9a');bump('score',-Math.min(15,Math.max(0,st(ME).score||0)));if(phase()==='ch1'&&bag())bump('lost');beep(120,.4,'sawtooth',.2);navigator.vibrate?.(150)}
function onDrain(m){if(!phase().startsWith('ch')||blocked())return;const amt=Math.min(m.amt||60,Math.max(0,st(ME).score||0));if(!amt)return;bump('score',-amt);float(`🧲 −${amt} 빼앗김`,me.x,me.y-90,'#ff9a9a');db.set(P(`inbox/${m.from}/${uid()}`),{t:'stole',from:ME,at:now(),amt});navigator.vibrate?.(100)}
const pickItem=(min=1)=>{const L=ITEMS.filter(i=>i[2]>=min);return L[Math.random()*L.length|0]};
const logItem=(src,it)=>{const n=phase().startsWith('ch')?phase()[2]:'';setSt('itlog',((st(ME).itlog||'')+(st(ME).itlog?'|':'')+n+'|'+src+'|'+it[0]).replace(/\|{2,}/g,'|'))};
function update(dt){
 for(const p in S.pos){if(p===ME||!S.players[p])continue;const[x,y,r,d]=S.pos[p].split(',').map(Number);const o=others[p]||(others[p]={x,y,walk:0});const dx=x-o.x,dy=y-o.y;o.x+=dx*Math.min(1,dt*8);o.y+=dy*Math.min(1,dt*8);o.walk=Math.hypot(dx,dy)>2?o.walk+dt*10:0;o.ring=r;o.dir=d||1}
 fx=fx.filter(f=>(f.t-=dt)>0);fx.forEach(f=>f.y-=dt*28);
 if(MODE==='teacher'||!started)return;
 let ix=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),iy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(joy){ix=joy.dx;iy=joy.dy}
 me.stun=Math.max(0,me.stun-dt);me.cool=Math.max(0,me.cool-dt);if(!frozen())for(const k of['spd','dbl','x3','x5','ghost'])me[k]=Math.max(0,(me[k]||0)-dt);
 const c=crisisNow(),slow=c&&c.type==='flood'?.5:1;
 if(!frozen()&&!me.stun){const l=Math.max(1,Math.hypot(ix,iy)),sp=cfg().speed*slow*(me.spd>0?1.55:1);me.x=clamp(me.x+ix/l*sp*dt,18,W-18);me.y=clamp(me.y+iy/l*sp*dt,60,H-8);if(ix)me.dir=ix>0?1:-1;me.walk=(ix||iy)?me.walk+dt*11:0}else me.walk=0;
 if(!frozen()){
  me.food.forEach(f=>{if(near(f.x,f.y,26)){if(f.gold){f.dead=1;bump('got',3);gain(40);float('+3 🥐 황금빵',me.x,me.y-70,'#ffd428');jingle([660,880,1100])}else{Object.assign(f,spawn());bump('got');gain(10);float('+1 🍞',me.x,me.y-70,'#ffe27a');beep(700,.08)}}});me.food=me.food.filter(f=>!f.dead);
  /* 마을 수치가 모두의 판을 바꿉니다: 65 이상 → 황금빵·경비 느긋 / 35 미만 → 도둑 빨라짐·배고픔 빨라짐·경비 날카로움 */
  if(phase()==='ch1'||phase()==='ch3'){me.tk-=dt;if(me.tk<=0){me.tk=1;const tw=town(),s=tw>=65?1:tw<35?-1:0,c1=phase()==='ch1';
   if(s!==me.townS){if(s===1)toast(c1?'🎉 마을이 살아났다! 황금빵이 나타납니다':'🎉 서로 믿는 마을! 경비가 느긋해집니다',3000);if(s===-1){toast(c1?'💥 마을이 무너진다! 도둑이 빨라지고 배가 더 빨리 고파집니다':'💥 믿음이 무너진 마을! 경비가 날카로워집니다',3200);me.shake=.4;beep(140,.5,'sawtooth',.15)}me.townS=s}
   if(c1&&s===1&&--me.gold<=0&&!me.food.some(f=>f.gold)){me.gold=12;me.food.push(Object.assign(spawn(),{gold:true}))}}}
  if(phase()==='ch2'){if(held().length>=3){me.keep+=dt;if(me.keep>=20){me.keep=0;gain(50);float('🪨 흔들리지 않는 나 +50',me.x,me.y-80,'#9fe0ff');jingle([523,659,784,1047])}}else me.keep=0}
  if(phase()==='ch2')me.orbs.forEach(o=>{if(!o.gone&&near(o.x,o.y,26)&&!(o.wait>Date.now())){const h=held();if(h.length>=3){o.wait=Date.now()+1500;toast('3개까지만! 아래에서 하나를 버리세요.')}else{o.gone=true;setSt('vals',[...h,o.v]);bump('orb');gain(12);float(o.v+' 획득',me.x,me.y-70,'#9fe0ff');beep(900,.12,'triangle',.12);ui()}}});
  chase(dt);
  if(phase().startsWith('ch')){me.nextRk-=dt;if(me.nextRk<=0&&pids().length>1&&!bossNow()&&!pickNow()){me.nextRk=45;const t3=ranking().slice(0,3).map(([p,v],i)=>`${['🥇','🥈','🥉'][i]}${nick(p)} ${v}`).join('  ');toast(`🏆 중간 순위  ${t3}  ·  나 ${myRank()}위`,4500);beep(660,.1,'triangle',.12)}
   if(!me.rev&&revT()){me.rev=1;toast(`🔥 역전 타임! 지금 점수 ×${revMul()*itemMul()}`,3000);[0,150,300].forEach((t,i)=>setTimeout(()=>beep(700+i*250,.15,'square',.14),t));navigator.vibrate?.([120,60,120])}}}
 else me.danger=0;
 sendPos();
}
/* 추격자: 가까워지면 쫓아오고, 심장 소리가 빨라집니다 */
function chase(dt){const ph=phase();let nearest=999;
 if(!me.surged&&left()&&left()<=cfg().min*27){me.surged=true;me.surge=11;me.surgeHit=false;me.banner=2.5;me.shake=.8;const k=ph==='ch1'?'도둑':ph==='ch2'?'유혹':'경비';
  [[30,80],[610,90],[320,460]].forEach(([x,y])=>me.shadows.push({k,x,y,vx:60,vy:50,rest:1.6,extra:true}));[0,250,500,750,1000].forEach((t,i)=>setTimeout(()=>beep(i%2?620:880,.22,'sawtooth',.16),t));navigator.vibrate?.([250,100,250])}
 if(me.surge>0){me.surge-=dt;if(me.surge<=0){me.shadows=me.shadows.filter(s=>!s.extra);if(!me.surgeHit){float(ph==='ch1'?'살아남았다! 🍞 +2':'살아남았다!',me.x,me.y-85,'#a8f08a');gain(30,me.x,me.y-110,'#a8f08a');if(ph==='ch1')bump('got',2);beep(880,.4,'triangle',.15)}}}
 me.shadows.forEach(s=>{s.rest=Math.max(0,s.rest-dt);const d=Math.hypot(me.x-s.x,me.y-s.y),sees=!s.rest&&d<(s.extra?900:190)&&!me.ring&&!(me.ghost>0);s.hunt=sees;
  if(sees){const v=(s.extra?104:ph==='ch3'?92:78)*(me.townS===-1?1.3:me.townS===1&&ph==='ch3'?.85:1);s.x+=(me.x-s.x)/(d||1)*v*dt;s.y+=(me.y-s.y)/(d||1)*v*dt;nearest=Math.min(nearest,d)}
  else{s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.x<40)s.vx=Math.abs(s.vx);if(s.x>600)s.vx=-Math.abs(s.vx);if(s.y<80)s.vy=Math.abs(s.vy);if(s.y>450)s.vy=-Math.abs(s.vy)}
  if(sees&&!me.stun&&d<24){if(me.guard>0){me.guard--;s.rest=6;s.x=me.x<320?590:50;float('🛡 막았다!',me.x,me.y-80,'#7fd0ff');beep(900,.12,'square',.18);return}if(s.extra)me.surgeHit=true;me.stun=1.3;me.shake=.6;s.rest=6;s.x=me.x<320?590:50;beep(110,.5,'sawtooth',.2);navigator.vibrate?.(200);
   if(s.k==='도둑'){if(bag()){bump('lost');float('도둑! 🍞 -1',me.x,me.y-80,'#ff9a9a')}else float('빈손이라 살았다',me.x,me.y-80)}
   else if(s.k==='경비')float('🚨 딱 걸렸다!',me.x,me.y-80,'#ff9a9a');
   else{const h=held().slice();if(h.length){const v=h.splice(Math.random()*h.length|0,1)[0];setSt('vals',h);const o=me.orbs.find(o=>o.v===v);if(o){o.gone=false;o.wait=Date.now()+2500}float(v+'… 놓쳤다',me.x,me.y-80,'#ff9a9a');ui()}}}});
 me.danger=nearest<190?1-nearest/190:0;if(me.surge>0)me.danger=Math.max(me.danger,.55);me.beat-=dt;if(me.danger&&me.beat<=0){thump();me.beat=1.05-me.danger*.7}
 if(ph==='ch1'){me.hunger+=dt;if(me.hunger>=(me.townS===-1?16:22)){me.hunger=0;me.shake=.3;beep(200,.4,'sawtooth',.12);if(bag()){bump('lost');float('꼬르륵… 🍞 -1',me.x,me.y-80,'#ffb36b')}else{me.stun=2;float('굶어서 쓰러졌다!',me.x,me.y-80,'#ff9a9a')}}}
 if(ph==='ch3'){me.ringT=me.ring?me.ringT+dt:Math.max(0,me.ringT-dt*.6);
  if(me.ringT>=9){me.ring=false;me.ringT=0;me.stun=2;me.shake=.8;actSig=null;sendPos(true);float('💥 반지가 벗겨졌다!',me.x,me.y-80,'#ff9a9a');beep(90,.8,'sawtooth',.25);navigator.vibrate?.([200,80,200]);
   db.set(P('chat/'+uid()),{pid:'ring',name:'💍',text:'누군가의 반지가 벗겨졌습니다…',at:now()})}}}
/* 붉은 경고·카운트다운 */
function tension(vw,vh){const ph=phase(),t=ph.startsWith('ch')?left():0;
 const mark=cfg().min*27;if((me.banner>0&&MODE!=='teacher')||(MODE==='teacher'&&t&&t<=mark&&t>mark-3)){me.banner-=.016;label('⚠ 급습! 도망쳐!',vw/2,vh*.42,Math.sin(frameT*14)>0?'#ff4a3a':'#ffd428',Math.min(34,vw/11))}let a=Math.max(me.danger,me.ring?me.ringT/11:0,t&&t<=20?.45:0);
 if(a>0){const p=a*(.75+.25*Math.sin(frameT*9)),gr=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.25,vw/2,vh/2,Math.max(vw,vh)*.65);gr.addColorStop(0,'rgba(190,0,20,0)');gr.addColorStop(1,`rgba(190,0,20,${p})`);g.fillStyle=gr;g.fillRect(0,0,vw,vh)}
 if(t&&t<=10){if(me.tick!==t){me.tick=t;thump();beep(t<=3?1200:800,.08)}label(String(t),vw/2,vh*.3,t<=3?'#ff6b5e':'#ffd428',Math.min(120,vh*.2)*(1+.15*Math.max(0,Math.sin(frameT*6.28))))}}
function sprite(img,x,y,walk,dir,alpha,h){if(!img||!img.complete||!img.naturalWidth)return;const w=img.width*h/img.height,bob=walk?Math.abs(Math.sin(walk))*3:Math.sin(frameT*2)*1;
 g.save();g.globalAlpha=alpha;g.fillStyle='#0005';g.beginPath();g.ellipse(x,y,w*.32,4,0,0,7);g.fill();g.translate(x,y-bob);if(dir<0)g.scale(-1,1);
 const sw=img.width,sh=img.height,cut=Math.round(sh*.78),k=h/sh,a=walk?Math.sin(walk)*4:0;
 g.drawImage(img,0,0,sw,cut,-w/2,-h,w,cut*k);
 g.drawImage(img,0,cut,sw/2,sh-cut,-w/2,-h+cut*k-Math.max(0,a),w/2,(sh-cut)*k);
 g.drawImage(img,sw/2,cut,sw/2,sh-cut,0,-h+cut*k-Math.max(0,-a),w/2,(sh-cut)*k);g.restore()}
function label(t,x,y,col='#fff',size=11){g.font=`${size}px Galmuri11,sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#0b1f4b';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function draw(){
 const vw=cv.width,vh=cv.height,tv=MODE==='teacher';
 const s=tv?Math.min(vw/W,vh/H):Math.max(Math.max(vw/W,vh/H),Math.min(vw,vh)/340);
 cam.s=s;cam.x=tv||W*s<=vw?(W-vw/s)/2:clamp(me.x-vw/s/2,0,W-vw/s);cam.y=tv||H*s<=vh?(H-vh/s)/2:clamp(me.y-40-vh/s/2,0,H-vh/s);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#101636';g.fillRect(0,0,vw,vh);g.imageSmoothingEnabled=false;const sk=me.shake>0?(me.shake-=.016,Math.sin(frameT*70)*8*me.shake):0;g.setTransform(s,0,0,s,-cam.x*s+sk,-cam.y*s);
 const m=mapNo(),ph=phase(),c=crisisNow(),t=town();g.drawImage(MAPS[m].img,0,0,W,H);
 if(S.meta&&t<35){g.fillStyle='#7a1020';g.globalAlpha=.22;g.fillRect(0,0,W,H);g.globalAlpha=1;if(m===0)label('💥 다리 붕괴',478,372,'#ff9a9a',14)}
 if(ph==='ch1'){me.food.forEach(f=>{const y=f.y+Math.sin(frameT*3+f.x)*3;if(f.gold){g.fillStyle='#ffd42888';g.beginPath();g.arc(f.x,y-6,16+Math.sin(frameT*8)*3,0,7);g.fill()}label(f.gold?'🥐':'🍞',f.x,y,'#fff',f.gold?22:18)});label('🔨 우물 고치기',292,200,'#ffe27a')}
 if(ph==='ch2')me.orbs.forEach((o,i)=>{if(o.gone)return;const y=o.y+Math.sin(frameT*2+i)*4;g.fillStyle='#bfeaffcc';g.beginPath();g.arc(o.x,y,15,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();label(o.v,o.x,y+4,'#fff',12)});
 if(ph==='ch3')SPOT.forEach((sp,i)=>{const[x,y]=SPOTS[i],done=MODE!=='teacher'&&st(ME)['c'+i];g.fillStyle=done?'#8fd06a66':'#ffd42866';g.beginPath();g.arc(x,y,20+Math.sin(frameT*4)*3,0,7);g.fill();label(done?'✔':sp.icon,x,y+7,'#fff',22);label(sp.title,x,y+34,'#ffe27a')});
 if(ph==='now'&&MODE!=='teacher'){const open=S.meta.open||1,seen=st(ME).seen||0;if(seen<open)chest(320,230,true);else chest(320,230,false)}
 if(ph==='now'&&MODE==='teacher')chest(320,230,true);
 me.shadows.forEach(sh=>{g.fillStyle=sh.k==='경비'?'#c8362f':sh.k==='도둑'?'#4a2a12':'#0a0618dd';g.beginPath();g.arc(sh.x,sh.y-14,15,Math.PI,0);g.lineTo(sh.x+15,sh.y);for(let k=2;k>=-3;k--)g.lineTo(sh.x+k*5,sh.y-(k%2?7:0));g.fill();g.fillStyle='#fff';g.fillRect(sh.x-7,sh.y-18,4,5);g.fillRect(sh.x+3,sh.y-18,4,5);label(sh.hunt?'❗'+sh.k:sh.k,sh.x,sh.y-34,sh.hunt?'#ff6b5e':'#fff',sh.hunt?14:10)});
 const list=Object.keys(others).filter(p=>S.players[p]).map(p=>({p,...others[p]}));
 if(MODE!=='teacher'&&started)list.push({p:ME,x:me.x,y:me.y,walk:me.walk,dir:me.dir,ring:me.ring});
 list.sort((a,b)=>a.y-b.y).forEach(o=>{const mine=o.p===ME,al=o.ring?(mine?.35:0):1;if(!al)return;
  sprite(IMG[S.players[o.p]?.av||'boy'],o.x,o.y,o.walk,o.dir,al,pids().length>15?56:68);g.globalAlpha=al;label(nick(o.p),o.x,o.y-76,mine?'#ffe27a':'#fff');
  if(ph==='ch1'){const x=st(o.p);const f=Math.max(0,(x.got||0)+(x.take||0)+(x.recv||0)-(x.share||0)-(x.lost||0)-(x.fix||0)*2);g.fillStyle='#0b1f4b';g.fillRect(o.x-18,o.y-73,36,6);g.fillStyle=f<3?'#e8645a':'#8fd06a';g.fillRect(o.x-17,o.y-72,34*Math.min(1,f/8),4)}
  if(mine&&me.ring){g.globalAlpha=1;g.fillStyle='#0b1f4b';g.fillRect(o.x-24,o.y-96,48,9);g.fillStyle=me.ringT>6?'#ff4a3a':'#ffd428';g.fillRect(o.x-22,o.y-94,44*me.ringT/9,5);if(me.ringT>6)label('벗겨진다!',o.x,o.y-102,'#ff6b5e',12)}
  if(mine&&ph==='ch2'&&held().length>=3){g.globalAlpha=1;g.fillStyle='#0b1f4b';g.fillRect(o.x-24,o.y-96,48,9);g.fillStyle='#9fe0ff';g.fillRect(o.x-22,o.y-94,44*me.keep/20,5);label('지키는 중',o.x,o.y-102,'#9fe0ff',11)}
  if(mine&&me.stun)label('💫',o.x,o.y-90,'#fff',18);g.globalAlpha=1});
 if(MODE!=='teacher'&&started)sprite(IMG.k_smile,me.x-me.dir*34,me.y-22+Math.sin(frameT*3)*4,0,me.dir,me.ring?.35:.96,30);
 fx.forEach(f=>label(f.text,f.x,f.y,f.col,14));
 g.setTransform(1,0,0,1,0,0);
 tension(vw,vh);
 if(c){if(c.type==='dark'){const cx=tv?vw/2:(me.x-cam.x)*s,cy=tv?vh/2:(me.y-40-cam.y)*s,gr=g.createRadialGradient(cx,cy,50,cx,cy,tv?Math.max(vw,vh)*.6:190);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#000f');g.fillStyle=gr;g.fillRect(0,0,vw,vh)}
  else{g.fillStyle={flood:'#2f7fd855',rumor:'#7a3fa855',thief:'#a0101040',dilemma:'#00000030'}[c.type]||'#0003';g.fillRect(0,0,vw,vh);if(c.type==='flood')for(let i=0;i<40;i++){g.fillStyle='#bfeaff99';g.fillRect((i*97+frameT*90)%vw,(i*53)%vh,26,3)}}}
 if(!tv&&started){const mw=88,mh=66,x=vw-mw-8,y=52;g.fillStyle='#0b1f4bcc';g.fillRect(x-3,y-3,mw+6,mh+6);g.drawImage(MAPS[m].img,x,y,mw,mh);list.forEach(o=>{if(o.ring&&o.p!==ME)return;g.fillStyle=o.p===ME?'#ffd428':'#fff';g.fillRect(x+o.x/W*mw-2,y+o.y/H*mh-3,4,4)})}
}
function chest(x,y,shake){const dx=shake?Math.sin(frameT*18)*2:0;g.fillStyle='#0005';g.fillRect(x-24,y+18,48,6);g.fillStyle='#0b1f4b';g.fillRect(x-25+dx,y-19,50,40);g.fillStyle='#9a5a24';g.fillRect(x-22+dx,y-16,44,34);g.fillStyle='#ffd428';g.fillRect(x-22+dx,y-5,44,6);g.fillRect(x-6+dx,y-9,12,15);label(shake?'?':'✔',x+dx,y+3,'#fff',12)}
let prevT=0;function loop(t){const dt=Math.min(.05,(t-prevT)/1000||0);prevT=t;frameT+=dt;update(dt);draw();requestAnimationFrame(loop)}

/* 조작: 화면 아무 곳이나 누른 채 끌면 이동 */
const pad=$('#pad');
cv.onpointerdown=e=>{if(MODE==='teacher')return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};pad.style.display='block';pad.style.left=e.clientX-52+'px';pad.style.top=e.clientY-52+'px';pad.firstChild.style.transform=''};
cv.onpointermove=e=>{if(!joy||e.pointerId!==joy.id)return;let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),k=l>40?40/l:1;dx*=k;dy*=k;joy.dx=Math.abs(dx)<7?0:dx/40;joy.dy=Math.abs(dy)<7?0:dy/40;pad.firstChild.style.transform=`translate(${dx}px,${dy}px)`};
cv.onpointerup=cv.onpointercancel=e=>{if(joy&&e.pointerId===joy.id){joy=null;pad.style.display='none'}};
addEventListener('keydown',e=>{if(!/INPUT|TEXTAREA/.test(e.target.tagName))keys[e.key]=true});addEventListener('keyup',e=>keys[e.key]=false);

/* ⑦ 학생 화면 */
let actSig=null;
function acts(list){const sig=list.map(a=>a[0]+a[2]).join();if(sig===actSig)return;actSig=sig;const el=$('#acts');el.innerHTML=list.map((a,i)=>`<button class="${a[2]||''}" data-act="${i}">${a[0]}</button>`).join('');el.querySelectorAll('button').forEach(b=>b.onclick=()=>list[+b.dataset.act][1]())}
function send(to,type){db.set(P(`inbox/${to}/${uid()}`),{t:type,from:ME,at:now()})}
function context(){ const ph=phase(),list=[];
 if(!started||frozen()){acts([]);return}
 if(me.hold&&ph.startsWith('ch'))list.push([me.hold==='bomb'?'💣 폭탄 투척':'🧲 1등 강탈',useHold,'r']);
 if(ph==='ch1'){const p=nearPlayer();
  if(p){list.push([`🤲 ${esc(nick(p))}에게 나누기`,()=>{if(!bag())return toast('나눌 식량이 없습니다.');bump('share');gain(15);send(p,'share');float('🤲 '+LEARN[0].event.share,me.x,me.y-80,'#a8f08a');beep(600,.2,'triangle',.12)},'g']);
   list.push([`✊ 뺏기`,()=>{if(me.cool)return toast('숨 좀 고르세요.');const x=st(p);if((x.got||0)+(x.take||0)+(x.recv||0)-(x.share||0)-(x.lost||0)-(x.fix||0)*2<1)return toast('가진 것이 없는 친구입니다.');me.cool=5;bump('take');bump('steal');send(p,'steal');float('✊ +1 '+LEARN[0].event.steal,me.x,me.y-80,'#ff9a9a');beep(180,.25,'sawtooth',.12)},'r'])}
  if(near(295,235,60))list.push(['🔨 식량 2개로 우물 고치기',()=>{if(bag()<2)return toast('식량 2개가 필요합니다.');bump('fix');gain(30,292,170,'#a8f08a');float('🔨 '+LEARN[0].event.fix,292,190,'#a8f08a');beep(520,.3,'triangle',.15)},'w'])}
 if(ph==='ch3'){list.push([me.ring?'💍 반지 빼기':'💍 반지 끼기',()=>{me.ring=!me.ring;beep(me.ring?300:600,.35,'sine',.2);sendPos(true);actSig=null;context()},me.ring?'r':'']);
  const i=SPOTS.findIndex(([x,y])=>near(x,y,40));if(i>=0&&(!st(ME)['c'+i]||!st(ME).undo))list.push([st(ME)['c'+i]?`🔨 ${SPOT[i].icon} 되돌리기(1번)`:`${SPOT[i].icon} 행동하기`,()=>spotModal(i),'w'])}
 if(ph==='now'&&near(320,230,60)&&(st(ME).seen||0)<(S.meta.open||1))list.push(['💥 내 상자 열기',()=>openBox((st(ME).seen||0)),'r']);
 acts(list)}
function spotModal(i){const sp=SPOT[i],redo=!!st(ME)['c'+i],ring=me.ring;let hb,t0,timer;
 modal(`<img class="px" src="k_q.png" style="height:56px;align-self:center" alt=""><h2>${sp.icon} ${sp.title}</h2><p style="font-size:15px"><b>${sp.s}</b></p><p>${ring?'💍 지금 아무도 당신을 보지 못합니다.':'🙂 사람들이 당신을 볼 수 있습니다.'}${redo?'<br><b>평생 한 번뿐인 되돌리기를 씁니다.</b>':''}</p>
 <button class="r" data-a="bad">${sp.bad} <small>(꾹)</small></button><button class="g" data-a="good">${sp.good} <small>(꾹)</small></button><div class="small" id="hint">&nbsp;</div><button class="w s" id="no">물러서기</button><div style="height:8px;background:#fff;border:2px solid #0b1f4b"><div id="bar" style="height:100%;width:0;background:#d8483f"></div></div>`);
 const stop=()=>{clearInterval(timer);clearInterval(hb);timer=null;if($('#bar'))$('#bar').style.width='0'};
 on('#no',()=>{stop();modal('')});
 document.querySelectorAll('[data-a]').forEach(b=>{b.oncontextmenu=e=>e.preventDefault();b.onpointerup=b.onpointerleave=b.onpointercancel=stop;
  b.onpointerdown=()=>{if(timer)return;t0=Date.now();thump();hb=setInterval(()=>{thump();$('#modal .box')?.animate([{transform:'translate(-5px,2px)'},{transform:'translate(5px,-2px)'},{transform:'none'}],{duration:110,iterations:2});navigator.vibrate?.(40)},420);timer=setInterval(()=>{const p=(Date.now()-t0)/1300;if(!$('#bar'))return stop();$('#bar').style.width=Math.min(100,p*100)+'%';$('#hint').textContent=p<.4?'…':p<.7?'발소리가 들린다…':'누가 보고 있나…?';if(p<1)return;stop();modal('');
   const a=b.dataset.a;if(redo)setSt('undo',1);
   setSt('c'+i,{a,r:ring?1:0});actSig=null;
   const seal=()=>{gain(a==='good'?30:5,me.x,me.y-105,a==='good'?'#a8f08a':'#ffe27a');float('🔒 상자에 봉인',me.x,me.y-80,'#ffe27a');beep(760,.2)};
   if(a!=='bad'||ring||i>=5)return seal();
   const hit=Math.random()<.65;modal(`<p class="late">저벅…</p><p class="late" style="animation-delay:.8s">저벅… 저벅…</p><p class="late" style="animation-delay:1.7s;font-size:20px">${hit?'🚨 "거기 너!"':'…그냥 지나갔다.'}</p>`,'dark');[0,600,1100,1450].forEach(t=>setTimeout(thump,t));
   setTimeout(()=>{if($('#modal .late'))modal('');if(hit){me.stun=3;me.shake=.8;setSt('caught',(st(ME).caught||0)+1);float('🚨 잡혔다!',me.x,me.y-80,'#ff9a9a');beep(900,.5,'sawtooth',.15)}else seal()},2800)},40)}})}
/* 현생: 상자 하나 = 장 하나 */
function boxLines(k){const s=st(ME),seed=S.meta.seed,from=link(ME,k,1),f=from?st(from):null;
 if(k===0){const mine=(s.steal||0)>(s.share||0)+(s.fix||0)?`전생에 ${s.steal}번 뺏었습니다.\n이번 생의 당신은 빵을 끌어안고 잡니다.\n누가 가져갈까 봐, 한 번도 푹 잔 적이 없습니다.`:(s.share||0)+(s.fix||0)>0?`전생에 ${s.share||0}번 나누고 ${s.fix||0}번 고쳤습니다.\n열이 끓던 밤, 문밖에 죽 한 그릇이 놓였습니다.\n누가 두고 갔는지는 끝내 모릅니다.`:'전생에 내 몫만 챙겼습니다.\n길에 쓰러진 당신 앞을 열두 명이 지나갑니다.\n모두 자기 몫을 챙기느라 바쁩니다.';
  return[mine,f?(f.steal?'겨울 첫날, 곳간 문이 뜯겨 있습니다.\n누군가의 전생이 다녀갔습니다.':f.share||f.fix?'굶어 죽을 뻔한 밤, 빵 반쪽이 당신을 살렸습니다.\n누군가의 전생이 보낸 것입니다.':'당신에게 온 것은 없습니다. 아무도 돌아보지 않았습니다.'):'아직 아무것도 도착하지 않았습니다.']}
 if(k===1){const h=held(),lost=VALUES.filter(v=>!h.includes(v)),v=lost[hash(seed+ME)%lost.length];
  return[h.length?`거울 속의 당신은 「${h.join('」「')}」를 쥐고 있습니다.\n거울 속 내가 묻습니다. 「${v}」은(는) 왜 버렸어?\n이번 생, 당신에겐 딱 그것만 없습니다.`:'거울이 비어 있습니다. 아무것도 고르지 않은 사람은 누구일까요?',f&&Array.isArray(f.vals)&&f.vals.length?`누군가의 「${f.vals[0]}」이(가) 씨앗이 되어 당신 곁에 친구로 자랐습니다.`:'아직 아무것도 도착하지 않았습니다.']}
 const done=SPOT.map((_,i)=>i).filter(i=>s['c'+i]);
 const i=done.length?(s.c5?5:done[hash(seed+ME)%done.length]):null,c=i==null?null:s['c'+i];
 const fi=f?SPOT.map((_,j)=>j).find(j=>f['c'+j]&&f['c'+j].r)??SPOT.map((_,j)=>j).find(j=>f['c'+j]):null;
 return[c?`${SPOT[i].icon} ${SPOT[i].title}\n${c.r?'아무도 못 본 줄 알았던 ':''}"${SPOT[i][c.a]}"…\n${c.a==='bad'?SPOT[i].meB:SPOT[i].meG}`:'아무것도 하지 않은 자리에는 아무 흔적이 없습니다.',fi!=null?(f['c'+fi].a==='bad'?SPOT[fi].giveB:SPOT[fi].giveG):'아직 아무것도 도착하지 않았습니다.']}
function openBox(k){let n=0;modal(`<h2>상자 안에서 소리가 납니다</h2><div style="font-size:74px" id="bx">📦</div><button class="r" id="knock">쿵! 두드리기 (3)</button><button class="w s" id="later">아직은…</button>`,'dark');
 on('#later',()=>modal(''));on('#knock',()=>{n++;thump();setTimeout(thump,330);beep(90+n*60,.3,'sawtooth',.18);navigator.vibrate?.(80*n);me.shake=.5;
  const b=$('#bx');b.textContent=['📦','😶','👁️'][n]||'💥';b.animate([{transform:'rotate(-14deg) scale(1)'},{transform:'rotate(14deg) scale(1.25)'},{transform:'rotate(0) scale(1)'}],{duration:130,iterations:2+n*2});
  $('#knock').textContent=n<3?`쿵! 두드리기 (${3-n})`:'열린다…';if(n>=3){$('#knock').disabled=true;setTimeout(()=>{if($('#bx'))revealBox(k)},900)}})}
function revealBox(k){const[a,b]=boxLines(k),from=link(ME,k,1),br=t=>esc(t).replace(/\n/g,'<br>');
 modal(`<div style="background:#fff;color:#0b1f4b;border:3px dashed #d8483f;padding:6px;font-size:12px;line-height:1.7;text-align:left">📦 <b>보낸 사람</b> 전생의 너<br><b>받는 사람</b> ${esc(nick(ME))}<br><b>품목</b> 네가 한 선택 ${k+1}/3 · 반품 불가</div><p class="late">쿵… 전생의 당신…</p><p class="late" style="animation-delay:1.2s">쿵… 쿵… <b>${CH[k].name}</b>에서…</p><p class="late" style="animation-delay:3s;font-size:17px">${br(a)}</p><div class="late" style="animation-delay:5s;background:#fff3c4;color:#0b1f4b;border:3px solid #0b1f4b;padding:8px"><div class="small">📮 ${cfg().names&&from?esc(nick(from))+'의':'누군가의'} 선택이 도착했습니다</div><p>${br(b)}</p></div><button class="late" style="animation-delay:5.6s" id="ok">받아들이기</button>`,'dark');
 [100,700,1300,1900,2300,2650].forEach(t=>setTimeout(thump,t));setTimeout(()=>beep(220,.7,'square',.12),3000);
 on('#ok',()=>{setSt('seen',k+1);modal('');actSig=null})}
let seenInbox=null;
function onInbox(v){S.inbox=v||{};if(seenInbox===null){seenInbox=new Set(Object.keys(S.inbox));return}
 for(const k in S.inbox){if(seenInbox.has(k))continue;seenInbox.add(k);const m=S.inbox[k];
  if(m.t==='share'){bump('recv');float(`🤲 ${nick(m.from)}의 나눔`,me.x,me.y-80,'#a8f08a');beep(760,.2,'triangle',.12)}
  else if(m.t==='bomb')onBomb(m);else if(m.t==='drain')onDrain(m);
  else if(m.t==='stole'){bump('score',m.amt||0);float(`🧲 +${m.amt||0} 강탈 성공`,me.x,me.y-80,'#a8f08a');beep(880,.15,'triangle',.15)}
  else if(m.t==='steal'){if(bag()>0)bump('lost');me.stun=.8;float(`😢 ${cfg().names?nick(m.from):'누군가'}에게 뺏김`,me.x,me.y-80,'#ff9a9a');beep(150,.3,'sawtooth',.15);navigator.vibrate?.(120)}}}
const note=(n,p=ME)=>S.note[n]?.[p]||'';
const nz=s=>String(s).replace(/\s+/g,'');
const noteKw=t=>{const T=nz(t),k=[...new Set([...words(),...LEARN.flatMap(L=>L.words.map(w=>w[0])),...LEARN.flatMap(L=>(L.thinkers||[]).map(x=>x[0]))])].filter(w=>T.includes(nz(w)));return k.filter(w=>!k.some(x=>x!==w&&nz(x).includes(nz(w))))};
const notePts=n=>Math.min(n,6)*15,tierOf=n=>n>=3?3:n>=1?2:1,TN=['보통','좋은','최고급'];
const fin=p=>(st(p).score||0)+(st(p).es||0)+(st(p).gp||0);
const by=f=>pids().map(p=>[p,f(p)]).filter(r=>r[1]>0).sort((x,y)=>y[1]-x[1]);
const bdBox=(t,arr)=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:3px 6px;font-size:12px;color:#0b1f4b"><b>${t}</b>${arr.slice(0,5).map(([p,v],i)=>`<div>${i+1}. ${esc(nick(p))} ${v}${p===ME?' ◀':''}</div>`).join('')||'<div>-</div>'}</div>`;
const noteSum=p=>[1,2,3].reduce((s,n)=>s+(st(p)['ns'+n]||0),0);
const boards=(n,all)=>bdBox('🏆 종합',ranking().slice(0,5))+bdBox('📝 정리글왕',by(noteSum))+(all?bdBox(['🤲 나눔왕','💎 가치 수집','🔒 봉인 수'][n-1],by(p=>n===1?st(p).share||0:n===2?st(p).orb||0:SPOT.filter((_,i)=>st(p)['c'+i]).length))+bdBox('⚡ 사상가 퀴즈',by(p=>st(p).quiz||0)):'');
const itemFx=l=>/폭탄/.test(l)?'버튼을 누르면 가까운 친구(없으면 아무나 2명)가 기절하고 점수 −15':/뺏기/.test(l)?'버튼을 누르면 1등에게서 점수 60을 빼앗아 옴':/×5/.test(l)?'8초 동안 얻는 점수가 5배 → 한 번에 큰 역전':/×3/.test(l)?'12초 동안 점수 3배':/×2/.test(l)?'15초 동안 점수 2배':/대박/.test(l)?'즉시 +250점':/보너스/.test(l)?'즉시 +80점':/방패/.test(l)?'추격자·도둑·경비·폭탄을 막아 줌':/투명/.test(l)?'추격자가 나를 못 보고 폭탄도 피함':/질주/.test(l)?'12초 동안 이동 1.5배':/식량/.test(l)?'식량 +2, 점수 +20':'게임에 도움';
function itemReport(){const raw=(st(ME).itlog||'').split('|'),L=[];for(let i=0;i+2<raw.length;i+=3)L.push([raw[i],raw[i+1],raw[i+2]]);
 const nk=[1,2,3].map(n=>st(ME)['nk'+n]).map((k,i)=>k==null?'':`정리${i+1} 개념어 ${k}개→${TN[tierOf(k)-1]}`).filter(Boolean).join(' · ');
 return `<div style="text-align:left;background:#fff8d6;border:2px solid #0b1f4b;padding:5px 7px;font-size:12px;color:#0b1f4b;max-height:22vh;overflow:auto"><b>🎁 내가 얻은 아이템 ${L.length}개</b>${nk?`<div>${nk}</div>`:''}${L.map(([n,s,l])=>`<div>${n?n+'장 ':''}${s}: <b>${esc(l)}</b><br>&nbsp;&nbsp;→ ${itemFx(l)}</div>`).join('')||'<div>아직 없습니다. 정리글에 개념어를 많이 쓰면 다음 장에 좋은 아이템을 받습니다.</div>'}<div style="margin-top:3px">💡 글에 쓴 개념어도 같은 원리: 개념어가 많을수록 점수가 높아집니다.</div></div>`}
const wordList=L=>L.words.map(([w,m])=>`<div style="text-align:left;background:#fff;border:2px solid #0b1f4b;padding:4px 7px;font-size:13px"><b style="background:#ffd428">${w}</b> ${m}</div>`).join('');
function wrapCard(n){const L=LEARN[n-1],kept=n===2&&held().length?`<p class="small">내가 지킨 가치: <b>${held().join(' · ')}</b></p>`:'';
 modal(`<div class="small">정리 카드 ${n}/3</div><h2>📖 ${L.title}</h2>${wordList(L)}<p><b>${L.ask}</b></p>${kept}<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${boards(n)}</div><textarea id="nt" maxlength="150" style="height:76px">${esc(note(n)||L.start)}</textarea><button id="ok">깨달음 봉인하기</button><div class="small" id="saved">${note(n)?'✅ 냈습니다. 고쳐 낼 수 있습니다.':'개념어를 넣어 한 문장으로!'}</div>`);
 on('#ok',()=>{const t=$('#nt').value.trim();if(t.length<L.start.trim().length+6)return toast('한 문장을 조금 더 써 주세요.');S.note[n]=Object.assign({},S.note[n],{[ME]:t});db.set(P(`note/${n}/${ME}`),t);beep(660,.2,'triangle',.12);const kw=noteKw(t),pts=notePts(kw.length),prev=st(ME)['ns'+n]||0;if(pts>prev){bump('score',pts-prev);setSt('ns'+n,pts)}setSt('nk'+n,kw.length);
  $('#saved').innerHTML=`✅ 개념어 <b>${kw.length}개</b>${kw.length?' ('+esc(kw.join(', '))+')':''} → 정리글 점수 +${pts}<br>🎁 ${n<3?`다음 장 시작 때 <b>${TN[tierOf(kw.length)-1]} 아이템</b>을 받습니다. 개념어를 더 넣으면 등급 UP!`:'최종 점수에 반영됩니다.'}`})}
function intro(){const ph=phase();
 if(ph.startsWith('wrap'))return wrapCard(+ph[4]);
 if(ph==='lobby')modal(`<img class="px" src="k_full.png" style="height:110px;align-self:center" alt=""><h2>${esc(nick(ME))}, 환생 대기 중</h2><p>화면을 누른 채 끌면 움직입니다.<br>선생님이 시작할 때까지 마을을 돌아다녀 보세요.</p><button id="ok">돌아다니기</button>`);
 else if(ph.startsWith('ch')){const c=CH[+ph[2]-1];modal(`<div class="small">${c.sub}</div><h2>${c.name}</h2>${rewardLine}<p>${c.goal}</p><p>📖 ${LEARN[+ph[2]-1].words.map(w=>`<b style="background:#ffd428">${w[0]}</b>`).join(' ')}</p><button id="ok">▶ 시작</button>`)}
 else if(ph==='reborn'){const h=hash(S.meta.seed+ME);modal(`<img class="px" src="k_happy.png" style="height:90px;align-self:center" alt=""><h2>다시 태어났습니다</h2><p><b>${['안개 낀 항구','은행나무 언덕','사막 끝 시장','눈 덮인 산골','강 하류','큰 성 아래'][h%6]} 마을</b>의 <b>${['빵집 둘째','어부의 외동','상인의 막내','대가족의 맏이','할머니와 사는 아이','성지기의 자녀'][(h>>>5)%6]}</b></p><p class="small">전생은 기억나지 않습니다. 그런데 상자가 따라왔습니다.</p><button id="ok">…</button>`,'dark')}
 else if(ph==='now')modal(`<h2>상자가 덜컹거립니다</h2><p>마을 가운데 상자로 걸어가 여세요.</p><button id="ok">가 보기</button>`,'dark');
 else if(ph==='write')return writeScreen();
 else{endSig='';return endBoard()}
 on('#ok',()=>modal(''))}
const gradeHTML=()=>{const r=S.grade[ME];return r&&r.sent?`<div class="box" style="background:#fff"><b>📮 선생님의 채점</b><p>개념 이해 ${r.a} · 근거 ${r.b} · 설득력 ${r.c}<br>${esc(r.fb||'')}</p></div>`:''};
function writeScreen(){const c=cfg(),k='past2_essay_'+ROOM+ME,old=ls.get(k)||S.essay[ME]?.text||'';
 modal(`<h2>📝 ${esc(c.topic)}</h2><div class="small" style="text-align:left"><b>R 역할</b> ${esc(c.role)} · <b>A 독자</b> ${esc(c.aud)}<br><b>F 형식</b> ${esc(c.form)} · <b>T 주제</b> ${esc(c.topic)}<br><b>S 할 일</b> ${esc(c.verb)}<br>${c.minLen}자 이상, 낱말 2개 이상: ${esc(words().join(', '))}</div>
${itemReport()}
 ${[1,2,3].some(n=>note(n))?'<button class="w s" id="mine">📖 내 정리 문장 불러오기</button>':''}<textarea id="es" style="height:30vh">${esc(old)}</textarea><div class="small" id="cnt"></div><div class="row"><button id="send">제출</button><button class="w s" id="chatb">💬 채팅</button></div><div id="gr">${gradeHTML()}</div>`,'wide');
 const ta=$('#es'),ok=t=>t.length>=c.minLen&&words().filter(w=>t.includes(w)).length>=Math.min(2,words().length);
 const upd=()=>{const t=ta.value;$('#cnt').textContent=`${t.length}자 · 낱말 ${words().filter(w=>t.includes(w)).length}개 ${ok(t)?'✅':''}`;ls.set(k,t)};ta.oninput=upd;upd();
 on('#send',()=>{const t=ta.value.trim();if(!ok(t))return toast(`${c.minLen}자 이상, 낱말 2개 이상이 필요합니다.`);db.set(P('essay/'+ME),{text:t.slice(0,3000),at:now()});{const kw=noteKw(t);setSt('es',Math.min(300,kw.length*30)+Math.min(60,Math.round(t.length/6)))}toast('제출했습니다. 고쳐서 다시 낼 수 있습니다.')});
 on('#chatb',()=>chatBox(writeScreen));on('#mine',()=>{ta.value=(ta.value+'\n'+[1,2,3].map(n=>note(n)).filter(Boolean).join('\n')).trim();upd()})}
/* 채팅 */
let chatOpen=false,chatSent=0,chatSeen=0;
const chats=()=>Object.entries(S.chat||{}).sort((a,b)=>a[1].at-b[1].at).slice(-60);
function chatList(){const el=$('#cl');if(!el)return;el.innerHTML=chats().map(([k,m])=>`<div><b>${esc(m.name)}</b> ${esc(m.text)}${MODE==='teacher'?` <button class="w s" data-del="${esc(k)}" style="padding:0 5px">삭제</button>`:''}</div>`).join('')||'<span class="small">아직 대화가 없습니다.</span>';el.scrollTop=1e6;on('[data-del]',b=>db.set(P('chat/'+b.dataset.del),null))}
function chatBox(back){chatOpen=true;chatSeen=chats().length;const can=MODE==='teacher'||cfg().chat;
 modal(`<h2>💬 우리 반 채팅</h2><div class="chat" id="cl"></div>${can?'<div class="row" style="flex-wrap:nowrap"><input id="msg" maxlength="60" placeholder="서로 존중하는 말로"><button class="s" id="say">보내기</button></div>':'<p>선생님이 채팅을 잠갔습니다.</p>'}<button class="w s" id="close">닫기</button>`);chatList();
 const say=()=>{const i=$('#msg'),t=i.value.trim();if(!t)return;if(MODE!=='teacher'&&(!cfg().chat||Date.now()-chatSent<2000))return toast('잠시 뒤에 보내 주세요.');chatSent=Date.now();db.set(P('chat/'+uid()),{pid:MODE==='teacher'?'T':ME,name:MODE==='teacher'?'📢 선생님':nick(ME),text:t,at:now()});i.value=''};
 on('#say',say);if($('#msg'))$('#msg').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)say()};on('#close',()=>{chatOpen=false;modal('');if(back)back();else if(MODE!=='teacher'&&phase().startsWith('wrap'))wrapCard(+phase()[4]);else if(phase()==='end'){endSig=''}})}
/* 위기 */
let crisisSeen='';
function crisisPopup(){if(pickNow()||bossNow())return;const c=crisisNow();if(!c||c.id===crisisSeen||!started)return;crisisSeen=c.id;chatOpen=false;[0,300,600].forEach(t=>setTimeout(()=>beep(880,.2,'sawtooth',.12),t));navigator.vibrate?.([150,80,150]);
 if(phase()==='write'||phase().startsWith('wrap')){return}
 modal(`<h2>🚨 위기 발생</h2><p style="font-size:17px">${esc(c.q)}</p><button class="r" data-c="a">${esc(c.a)}</button><button class="g" data-c="b">${esc(c.b)}</button><div class="small" id="ct"></div>`,'dark');
 on('[data-c]',b=>{db.set(P(`cres/${c.id}/${ME}`),b.dataset.c);if(b.dataset.c==='a'){if(c.type==='flood'||c.type==='thief')float('나만 살았다…',me.x,me.y-80,'#ff9a9a')}modal('');actSig=null});
 const t=setInterval(()=>{const el=$('#ct');if(!el)return clearInterval(t);const s=Math.ceil((c.until-now())/1000);el.textContent=`남은 시간 ${s}초`;thump();if(s<=0){clearInterval(t);modal('');toast('망설이는 사이 지나갔습니다.')}},1000)}
function ui(){ if(MODE==='teacher')return teacherUI();if(!started)return;
 const ph=phase(),t=left(),c=crisisNow();
 let h=`<span class="tag y">${esc(PHASE[ph])}</span>`;
 if(ph.startsWith('ch'))h+=`<span class="tag ${t<=20?'r':''}">⏱ ${mmss(t)}</span><span class="tag">마을 ${town()}</span>`;
 if(ph.startsWith('ch')){const mm=revMul()*itemMul();h+=`<span class="tag">★ ${st(ME).score||0}${pids().length>1?` · ${myRank()}위`:''}</span>`+(mm>1?`<span class="tag y">×${mm}</span>`:'')+(me.ghost>0?`<span class="tag y">🫥 ${Math.ceil(me.ghost)}</span>`:'')+(me.guard>0?`<span class="tag y">🛡 ${me.guard}</span>`:'')}
 if(ph==='ch1')h+=`<span class="tag">🍞 ${bag()}/8</span><span class="tag ${me.hunger>15?'r':''}">배고픔 ${Math.ceil(22-me.hunger)}</span>`;
 if(ph==='ch3')h+=`<span class="tag">봉인 ${SPOT.filter((_,i)=>st(ME)['c'+i]).length}/6</span>`;
 if(c)h+=`<span class="tag r">🚨 위기</span>`;
 if(ph.startsWith('ch'))h+=`<span class="tag" style="width:calc(100% - 104px);font-size:11px">Q. ${CH[+ph[2]-1].sub}</span>`;
 if(MODE==='solo')h+=`<button class="s r" id="sn">다음 ▶</button><button class="s w" id="sc">위기</button>`;
 setHTML('#hud',h);on('#sn',()=>{if(phase()==='end')return location.href=location.pathname;next()});on('#sc',()=>fireCrisis(CRISIS[Math.random()*CRISIS.length|0].split('|')));
 const hd=held(),unread=chats().length>chatSeen;
 setHTML('#side',(ph.startsWith('wrap')?'<button class="s" id="wc">📖 정리 카드</button>':'')+(ph==='ch2'?hd.map(v=>`<button class="s w" data-drop="${v}">${v} ✕</button>`).join(''):'')+(cfg().chat&&ph!=='write'?`<button class="s w" id="chatb">💬${unread?' •':''}</button>`:''));
 if(ph==='end')endBoard();on('#chatb',()=>chatBox());on('#wc',()=>wrapCard(+phase()[4]));on('[data-drop]',b=>{const v=b.dataset.drop;setSt('vals',held().filter(x=>x!==v));const o=me.orbs.find(o=>o.v===v);if(o){o.gone=false;o.wait=Date.now()+2500}ui()});
 context()}
const htmlCache={};function setHTML(s,h){const el=$(s);if(htmlCache[s]!==h){htmlCache[s]=h;el.innerHTML=h}else return}

/* 🎯 운명의 지목: 룰렛(접속 중인 학생만) → 지목된 학생은 선택 + 한 줄 이유, 나머지는 판돈을 걸고 예측 → 공개
   시간: 룰렛 5초 → 선택·예측 20초(모두 끝나면 바로 공개) → 공개 16초 */
const PK_SPIN=5000,PK_WAIT=25000,PK_SHOW=16000;
let pickSig='',pickTick=0,pickStake=50,pickTl='';
const pv=v=>String(v||'')[0]||'',pstake=v=>+String(v||'').split(':')[1]||0;
const pkShowAt=k=>Math.min(k.rv||Infinity,k.t0+PK_WAIT);
const pickNow=()=>{const k=S.meta?.pick;return k&&now()<pkShowAt(k)+PK_SHOW?k:null};
const allIn=()=>Math.max(80,Math.round((st(ME).score||0)*.5));
function pickTally(k){const o=Object.entries(S.pickres[k.id]||{}).filter(([p])=>p!==k.pid);return{a:o.filter(([,v])=>pv(v)==='a').length,b:o.filter(([,v])=>pv(v)==='b').length,n:o.length}}
const pkBar=(t,k)=>{const n=t.a+t.b;return n?`<div style="display:flex;height:24px;border:3px solid #fff;font-size:12px;line-height:18px;margin:2px 0"><div style="width:${t.a/n*100}%;background:#e8645a;color:#fff;overflow:hidden;white-space:nowrap">${t.a?'A '+t.a+'명':''}</div><div style="width:${t.b/n*100}%;background:#8fd06a;color:#0b1f4b;overflow:hidden;white-space:nowrap">${t.b?'B '+t.b+'명':''}</div></div><div class="small">A ${esc(k.a)} · B ${esc(k.b)}</div>`:'<div class="small">아직 아무도 예측하지 않았습니다.</div>'};
function pickUI(){if(!started||!S.meta)return;const k=pickNow();
 if(!k){if(pickSig){pickSig='';pickTl='';modal('')}return}
 const el=now()-k.t0,res=S.pickres[k.id]||{},ans=pv(res[k.pid]),tv=MODE==='teacher',mine=!tv&&k.pid===ME,who=esc(nick(k.pid)),sa=pkShowAt(k),why=S.pickwhy[k.id];
 if(el<PK_SPIN){const names=k.names.split('|'),p=Math.min(1,el/(PK_SPIN-700)),steps=p>=1?34:Math.floor(34*(1-(1-p)**3)),i=((k.end-(34-steps))%names.length+names.length)%names.length;
  if(pickSig!==k.id+'spin'){pickSig=k.id+'spin';pickTick=-1;chatOpen=false;joy=null;$('#pad').style.display='none';modal(`<h2>🎯 운명의 지목</h2><div id="roll" style="font-size:38px;color:#ffd428;min-height:56px"></div><p id="rollp">누가 걸릴까…</p>`,'dark')}
  if($('#roll')&&pickTick!==steps){pickTick=steps;$('#roll').textContent=names[i]||'';
   if(steps>=34){$('#roll').style.color='#ff6b5e';$('#roll').animate([{transform:'scale(1.6)'},{transform:'scale(1)'}],{duration:350});$('#rollp').textContent=mine?'…나?!':'걸렸다!';thump();beep(1100,.25,'square',.15);navigator.vibrate?.(mine?[250,80,250]:60)}else beep(380+steps*14,.05)}return}
 if(now()<sa){const sec=Math.max(0,Math.ceil((sa-now())/1000)),my=res[ME],t=pickTally(k);
  const sig=k.id+'w'+(my||'')+(mine?(why!=null?'y':''):'')+(tv?ans?'d':'':'')+(!tv&&!mine&&!my?'s'+pickStake+':'+allIn():'');
  if(pickSig!==sig){pickSig=sig;pickTl='';chatOpen=false;let body='';
   if(tv)body=`<p class="small">${ans?'✅ '+who+' 결정 완료 (아직 비밀)':'🤔 '+who+' 고민 중…'}</p><div id="ptl"></div><button class="w s" id="prv">지금 공개</button>`;
   else if(mine&&!ans)body=`<p class="small">반 친구들이 당신의 선택에 점수를 걸고 있습니다. 지금 이 순간에도.</p><div id="ptl"></div><button class="r" data-p="a">${esc(k.a)}</button><button class="g" data-p="b">${esc(k.b)}</button><p class="small">시간 안에 못 고르면 침묵 −60</p>`;
   else if(mine&&why==null)body=`<p>당신의 선택: <b style="color:${ans==='a'?'#ff6b5e':'#a8f08a'}">${esc(k[ans])}</b><br><span class="small">아직 아무도 모릅니다.</span></p><input id="pwhy" maxlength="40" placeholder="왜? 한 줄로 (개념어 넣으면 +40)"><div class="row"><button class="s" id="pws">이유 봉인</button><button class="w s" id="pwx">건너뛰기</button></div><div id="ptl"></div>`;
   else if(mine)body=`<p>봉인 완료. 모두의 예상이 맞을까요?</p><div id="ptl"></div>`;
   else if(!my)body=`<p class="small">👀 ${who}은(는) 무엇을 고를까? 점수를 걸고 맞혀 보세요.<br>적은 쪽이 맞히면 <b style="color:#ffd428">2배</b>, 틀리면 건 만큼 잃습니다.</p><div class="row">${[20,50,allIn()].map((v,i)=>`<button class="s ${pickStake===v||(i===2&&pickStake>50)?'':'w'}" data-st="${i===2?'all':v}">${['🪙','💰','🔥 올인'][i]} ${v}</button>`).join('')}</div><button class="r" data-p="a">${esc(k.a)}</button><button class="g" data-p="b">${esc(k.b)}</button>`;
   else body=`<p>✔ <b>${esc(k[pv(my)])}</b>에 <b style="color:#ffd428">${pstake(my)}점</b>을 걸었습니다.</p><p class="small">숨죽이고 기다리세요…</p><div id="ptl"></div>`;
   modal(`<h2>${mine?'🫵 바로 당신입니다':'🎯 '+who}</h2><p style="font-size:17px">${esc(k.q)}</p>${body}<div id="psec" style="font-size:30px"></div>`,'dark');
   on('[data-st]',b=>{pickStake=b.dataset.st==='all'?allIn():+b.dataset.st;beep(700,.05);pickSig=''});
   on('[data-p]',b=>{if(now()>=pkShowAt(S.meta.pick||k))return;const v=mine?b.dataset.p:b.dataset.p+':'+(pickStake>50?allIn():pickStake);S.pickres[k.id]=Object.assign({},S.pickres[k.id],{[ME]:v});db.set(P(`pickres/${k.id}/${ME}`),v);thump();pickSig=''});
   const seal=t=>{S.pickwhy[k.id]=t;db.set(P(`pickwhy/${k.id}`),t);beep(660,.15,'triangle',.12);pickSig=''};
   on('#pws',()=>{const t=$('#pwhy').value.trim();if(t.length<4)return toast('한 줄만 적어 주세요.');seal(t.slice(0,40))});on('#pwx',()=>seal('-'));
   on('#prv',()=>setMeta({pick:Object.assign({},k,{rv:now()})}));
   if($('#pwhy'))$('#pwhy').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#pws').click()}}
  const tl=(tv||mine||res[ME])?pkBar(t,k)+`<div class="small">예측 ${t.n}/${Math.max(0,k.names.split('|').length-1)}명</div>`:'';
  if($('#ptl')&&tl!==pickTl){pickTl=tl;$('#ptl').innerHTML=tl}
  if($('#psec')&&pickTick!==-sec-100){pickTick=-sec-100;$('#psec').textContent=sec;thump();if(sec<=4)beep(1000,.1)}
  /* 교사 화면: 지목 학생이 정하고 이유까지 냈고, 접속한 친구들이 다 예측하면 바로 공개 */
  if(tv&&!k.rv&&ans&&why!=null&&t.n>=k.names.split('|').length-1)setMeta({pick:Object.assign({},k,{rv:now()+600})});
  return}
 if(pickSig!==k.id+'show'){pickSig=k.id+'show';
  const t=pickTally(k),w=String(why||'').replace(/^-$/,''),col=!ans?'#fff':ans==='a'?'#ff6b5e':'#a8f08a',hitN=ans?t[ans]:0,minor=!!ans&&t.n>1&&hitN/t.n<.5,twist=ans&&t.n>1&&hitN/t.n<.4,kw=w?noteKw(w).length:0,s=st(ME);
  let line='',pay=null;
  if(mine){line=ans?`🎤 용기 +40${kw?' · 개념어 이유 +40':''}${twist?' · 반전의 주인공 +30':''}`:'😶 침묵 −60';
   pay=()=>{if(ans){gain(40+(kw?40:0)+(twist?30:0));setSt('pkc',k[ans]+(w?' / '+w:''))}else{bump('score',-Math.min(60,Math.max(0,s.score||0)));setSt('pkc','침묵')}}}
  else if(!tv){const v=res[ME],c=pv(v),sk=pstake(v)||20;
   if(!c)line='예측하지 않았습니다.';else if(!ans)line='침묵… 건 점수는 그대로 돌려받습니다.';
   else if(c===ans){const n=(s.pks||0)+1;line=`👀 적중! +${sk*(minor?2:1)}${minor?' (소수파 ×2)':''}${n>=3&&n%3===0?' · 🎁 눈치 3연속!':n>1?' · 연속 '+n:''}`;
    pay=()=>{gain(sk*(minor?2:1));setSt('pks',n);if(phase()==='ch1')bump('got');if(n%3===0){const it=pickItem(2);it[1]();logItem('눈치 3연속',it);toast('🎁 눈치 3연속 → '+it[0],3500)}}}
   else{const loss=Math.min(sk,Math.max(0,s.score||0));line=loss?`💸 빗나감 −${loss}`:'💸 빗나감 (잃을 점수가 없어서 살았다)';pay=()=>{bump('score',-loss);setSt('pks',0);me.shake=.6}}}
  modal(`<p class="late">두구두구…</p><p class="late" style="animation-delay:1s">${who}의 선택은…</p><div class="late" style="animation-delay:2.4s;font-size:28px;color:${col}">${ans?esc(k[ans]):'…침묵'}</div>
   <div class="late" style="animation-delay:3.2s">${ans?pkBar(t,k)+`<p>예측 적중 <b>${hitN}</b>/${t.n}명${twist?' · <b style="color:#ffd428">반전!</b>':''}</p>`:'<p>망설이는 사이 기회가 지나갔습니다.</p>'}${w?`<p style="background:#fff;color:#0b1f4b;padding:6px;border:3px solid #ffd428">💬 “${esc(w)}”</p>`:''}${line?`<p style="font-size:18px;color:${/−/.test(line)?'#ff6b5e':'#ffd428'}">${line}</p>`:''}</div>
   ${ans?`<div class="late" style="animation-delay:5.5s;background:#fff3c4;color:#0b1f4b;border:3px solid #fff;padding:8px"><b>⚡ 그런데…</b><br>${esc(ans==='a'?k.ta:k.tb)}</div>`:''}${tv?'<button class="late" style="animation-delay:3.2s" id="px">닫고 계속</button>':''}`,'dark');
  [0,500,1000,1400,1800,2050,2250].forEach(t=>setTimeout(thump,t));setTimeout(()=>beep(ans==='a'?150:700,.7,'square',.18),2400);if(ans)setTimeout(()=>{thump();beep(95,1,'sawtooth',.2)},5500);
  if(!tv&&pay&&s.pkp!==k.id){setSt('pkp',k.id);setTimeout(pay,3200)}
  on('#px',()=>setMeta({pick:null}))}}
setInterval(pickUI,100);
function startPick(){if(!phase().startsWith('ch'))return toast('1~3장 진행 중에 누르세요.');if(pickNow()||bossNow())return;const all=pids();if(!all.length)return toast('학생이 없습니다.');
 const t=now(),live=all.filter(p=>t-(+S.alive[p]||0)<45000),cand=live.length?live:all;
 let done=(S.meta.picked||'').split(',').filter(Boolean);let pool=cand.filter(p=>!done.includes(p));if(!pool.length){done=[];pool=cand.slice()}const pid=pool[Math.random()*pool.length|0];
 const used=+S.meta.pickN||0,[q,a,b,ta,tb]=PICK[(hash(S.meta.seed)+used)%PICK.length].split('|');
 setMeta({crisis:null,end:Math.max(S.meta.end,now())+PK_WAIT+PK_SHOW,picked:[...done,pid].join(','),pickN:used+1,pick:{id:uid(),pid,q,a,b,ta,tb,t0:now(),names:cand.map(p=>nick(p).replace(/\|/g,'')).join('|'),end:cand.indexOf(pid)}})}

/* ⚡ 사상가 난입: 18초 안에 답하기 → 7초 해설, 정답이면 점수 + 랜덤 아이템 */
let bossSig='',bossPaid='',bossSec=0,bossItem=null,rewardLine='',endSig='',endShown=false;
const bossNow=()=>{const b=S.meta?.boss;return b&&now()<b.t0+BOSS_TOTAL?b:null};
function bossUI(){if(!started||!S.meta)return;const b=bossNow();
 if(!b){if(bossSig){bossSig='';modal('')}return}
 const list=BOSS[b.ch],[who,taunt,opts,ans,why]=list[b.i%list.length],el=now()-b.t0,res=S.boss[b.id]||{},tv=MODE==='teacher',mine=res[ME];
 if(el<BOSS_ANSWER){const sig=b.id+'q'+(mine??'')+(tv?Object.keys(res).length:'');
  if(bossSig!==sig){if(!bossSig){[0,150,300,450].forEach((t,i)=>setTimeout(()=>beep(200+i*130,.18,'sawtooth',.18),t));navigator.vibrate?.([200,100,200])}bossSig=sig;chatOpen=false;joy=null;$('#pad').style.display='none';
   modal(`<h2 style="color:#ff6b5e;font-size:22px">⚡ ${who} 난입!</h2><p style="font-size:18px">“${taunt}”</p>${opts.map((o,i)=>tv?`<div class="tag">${'①②③④'[i]} ${o}</div>`:`<button class="${mine===i?'':'w'} s" data-b="${i}" ${mine!=null?'disabled':''}>${'①②③④'[i]} ${o}</button>`).join('')}<div id="bsec" style="font-size:32px"></div><div class="small">${tv?`답한 학생 ${Object.keys(res).length}/${pids().length}`:mine!=null?'숨죽이고 기다리세요…':'빨리 맞힐수록 점수가 큽니다!'}</div>`,'dark');
   on('[data-b]',e=>{const v=+e.dataset.b;S.boss[b.id]=Object.assign({},res,{[ME]:v});db.set(P(`boss/${b.id}/${ME}`),v);if(v===ans&&bossPaid!==b.id){bossPaid=b.id;bump('score',100+Math.round((BOSS_ANSWER-(now()-b.t0))/150));bump('quiz');bossItem=pickItem(1);bossItem[1]();logItem('사상가',bossItem)}beep(520,.1)})}
  const sec=Math.ceil((BOSS_ANSWER-el)/1000);if($('#bsec')&&bossSec!==sec){bossSec=sec;$('#bsec').textContent=sec;thump();if(sec<=5)beep(1000,.1)}return}
 if(bossSig!==b.id+'r'){bossSig=b.id+'r';const v=Object.values(res),hitn=v.filter(x=>x===ans).length;
  modal(`<h2>${who}의 대답</h2><p class="late" style="font-size:20px;color:#ffd428">${'①②③④'[ans]} ${opts[ans]}</p><p class="late" style="animation-delay:.8s">${why}</p><p class="late" style="animation-delay:1.6s">맞힌 학생 <b>${hitn}</b>/${pids().length}명${tv?'':mine===ans?`<br><span style="color:#a8f08a;font-size:20px">정답! 점수 +100 이상</span><br><span style="color:#ffd428;font-size:18px">🎁 아이템: ${bossItem?bossItem[0]:''}</span>`:'<br><span style="color:#ff6b5e">아쉽습니다</span>'}</p>`,'dark');
  setTimeout(()=>{if(!tv&&mine===ans)jingle([523,659,784,1047]);else beep(160,.4,'sawtooth',.15)},400)}}
setInterval(bossUI,100);
function sendBoss(){if(!phase().startsWith('ch'))return toast('1~3장 진행 중에 누르세요.');if(bossNow()||pickNow())return;const used=+S.meta.bossN||0;
 setMeta({crisis:null,bossN:used+1,boss:{id:uid(),ch:+phase()[2]-1,i:used,t0:now()},end:Math.max(S.meta.end,now())+BOSS_TOTAL})}

/* ⑧ 교사 */
const setMeta=p=>{S.meta=Object.assign({},S.meta,p);return db.set(P('meta'),S.meta)};
function enter(ph){const p={phase:ph,crisis:null,pick:null,boss:null,end:0,open:0};if(ph.startsWith('ch'))p.end=now()+cfg().min*60000;if(ph==='reborn')p.order=pids().sort((a,b)=>hash(S.meta.seed+a)-hash(S.meta.seed+b)).join(',');if(ph==='now')p.open=1;setMeta(p)}
function next(){const ph=phase();if(ph==='lobby'&&!pids().length)return toast('아직 들어온 학생이 없습니다.');
 if(ph==='now'&&S.meta.open<3)return setMeta({open:S.meta.open+1,crisis:null});const i=FLOW.indexOf(ph);if(i<FLOW.length-1)enter(FLOW[i+1])}
function prev(){const i=FLOW.indexOf(phase());if(i>0)enter(FLOW[i-1])}
const nextLabel=()=>{const ph=phase();return ph==='lobby'?'1장 시작':ph.startsWith('ch')?'정리 '+ph[2]:ph==='wrap1'?'2장 시작':ph==='wrap2'?'3장 시작':ph==='wrap3'?'생 마감·환생':ph==='reborn'?'현생 상자 1':ph==='now'?(S.meta.open<3?`상자 ${S.meta.open+1} 열기`:'서·논술 시작'):ph==='write'?'수업 마치기':''};
function fireCrisis([type,q,a,b]){if(!q)return;setMeta({crisis:{id:uid(),type:type||'dilemma',q,a:a||'나를 지킨다',b:b||'함께 간다',until:now()+20000}})}
function crisisMenu(){const cards=cfg().cards.split('\n').map(l=>l.split('|')).filter(x=>x[1]);
 modal(`<h2>🚨 위기·딜레마 보내기</h2>${cards.map((c,i)=>`<button class="w s" data-card="${i}">${esc(c[1])}</button>`).join('')}<input id="q" placeholder="직접 쓰기: 상황"><div class="row" style="flex-wrap:nowrap"><input id="a" placeholder="선택 A"><input id="b" placeholder="선택 B"></div><div class="row"><button class="s" id="go">직접 보내기</button><button class="w s" id="x">닫기</button></div>`);
 on('[data-card]',e=>{modal('');fireCrisis(cards[+e.dataset.card])});on('#go',()=>{const q=$('#q').value.trim();if(!q)return toast('상황을 적어 주세요.');const v=['dilemma',q,$('#a').value.trim(),$('#b').value.trim()];modal('');fireCrisis(v)});on('#x',()=>modal(''))}
function settings(){const c=cfg(),F=[['min','장마다 시간(분)','number'],['speed','이동 속도','number'],['minLen','논술 최소 글자','number'],['words','개념어(쉼표)'],['topic','T 주제'],['role','R 역할'],['aud','A 독자'],['form','F 형식'],['verb','S 할 일']];
 modal(`<h2>⚙️ 수업 설정</h2><table>${F.map(f=>`<tr><td style="white-space:nowrap">${f[1]}</td><td><input id="f_${f[0]}" type="${f[2]||'text'}" value="${esc(c[f[0]])}"></td></tr>`).join('')}<tr><td>학생 채팅</td><td><input type="checkbox" id="f_chat" style="width:auto" ${c.chat?'checked':''}></td></tr><tr><td>이름 공개</td><td><input type="checkbox" id="f_names" style="width:auto" ${c.names?'checked':''}> <span class="small">누가 뺏었고 누구의 선택이 왔는지</span></td></tr></table>
 <div class="small">위기 카드 (한 줄에 하나: 종류|상황|선택A|선택B · 종류: flood dark rumor thief dilemma)</div><textarea id="f_cards" style="height:130px">${esc(c.cards)}</textarea><div class="row"><button id="save">저장</button><button class="w s" id="reset">기본값</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('#save',()=>{const v={};F.forEach(f=>{let x=$('#f_'+f[0]).value;if(f[2]){x=+x;if(!(x>0))x=DEF[f[0]]}v[f[0]]=x});v.min=clamp(v.min,1,20);v.speed=clamp(v.speed,60,260);v.chat=$('#f_chat').checked;v.names=$('#f_names').checked;v.cards=$('#f_cards').value;ls.set('past2_cfg',JSON.stringify(v));setMeta({cfg:v});modal('');toast('저장했습니다.')});
 on('#reset',()=>{ls.set('past2_cfg','{}');setMeta({cfg:null});modal('')});on('#x',()=>modal(''))}
/* 채점 */
const auto=p=>{const t=S.essay[p]?.text||'';return{len:t.length,w:words().filter(w=>t.includes(w))}};
function gradeList(){const sub=pids().filter(p=>S.essay[p]);
 modal(`<h2>📝 채점 (${sub.length}/${pids().length} 제출)</h2><table><tr><th>학생</th><th>글자</th><th>개념어</th><th>채점</th></tr>${pids().map(p=>{const a=auto(p),r=S.grade[p];return`<tr><td>${esc(nick(p))}</td><td>${S.essay[p]?a.len:'-'}</td><td>${S.essay[p]?a.w.length:'-'}</td><td>${S.essay[p]?`<button class="s ${r?'g':''}" data-g="${p}">${r?r.a+r.b+r.c+(r.sent?' ✉':''):'채점'}</button>`:'작성 중'}</td></tr>`}).join('')}</table>
 <div class="row"><button class="s" id="sendall">채점 결과 돌려주기</button><button class="w s" id="csv">CSV</button><button class="w s" id="cp">전체 복사</button><button class="w s" id="x">닫기</button></div>`,'wide');
 on('[data-g]',e=>gradeOne(e.dataset.g));on('#x',()=>modal(''));on('#csv',csv);on('#cp',()=>copy(sub.map(p=>nick(p)+'\n'+S.essay[p].text).join('\n\n')));
 on('#sendall',()=>{pids().forEach(p=>{if(S.grade[p])db.set(P(`grade/${p}/sent`),true)});toast('학생 화면에 돌려줬습니다.');setTimeout(gradeList,300)})}
function gradeOne(p){const sub=pids().filter(x=>S.essay[x]),i=sub.indexOf(p),a=auto(p),r=Object.assign({a:'중',b:'중',c:'중',fb:''},S.grade[p]);let hl=esc(S.essay[p].text);words().forEach(w=>hl=hl.split(esc(w)).join(`<b style="background:#ffd428">${esc(w)}</b>`));
 modal(`<h2>${esc(nick(p))} <span class="small">(${i+1}/${sub.length}) ${a.len}자 · 개념어 ${a.w.length}</span></h2><div class="chat" style="height:28vh;white-space:pre-wrap;font-size:15px">${hl}</div>
 ${[['a','개념 이해'],['b','장면 근거'],['c','설득력']].map(([k,n])=>`<div class="row"><b style="width:80px">${n}</b>${['상','중','하'].map(v=>`<button class="s pick ${r[k]===v?'on':''}" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div>`).join('')}
 <div class="row">${['근거 장면이 생생합니다.','이유를 한 문장 더 써 보세요.','개념어의 뜻을 살려 써 보세요.','반대 입장도 다뤄 보세요.'].map(t=>`<button class="w s" data-q="${t}">${t}</button>`).join('')}</div><textarea id="fb" style="height:60px" placeholder="한 줄 피드백">${esc(r.fb)}</textarea>
 <div class="row"><button id="sv">저장하고 다음 ▶</button><button class="w s" id="list">목록</button></div>`,'wide');
 on('[data-k]',e=>{r[e.dataset.k]=e.dataset.v;document.querySelectorAll(`[data-k="${e.dataset.k}"]`).forEach(b=>b.classList.toggle('on',b===e))});
 on('[data-q]',e=>{$('#fb').value=($('#fb').value+' '+e.dataset.q).trim()});on('#list',gradeList);
 on('#sv',()=>{r.fb=$('#fb').value.trim();S.grade[p]=r;db.set(P('grade/'+p),r);{const gp=['a','b','c'].reduce((s,k)=>s+({상:100,중:60,하:30}[r[k]]||0),0);db.set(P(`st/${p}/gp`),gp)}sub[i+1]?gradeOne(sub[i+1]):gradeList()})}
function csv(){const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const rows=[['번호·별명','나눔','뺏음','고침','지킨 가치',...SPOT.map(s=>s.title),'운명의 지목','정리1','정리2','정리3','논술','개념 이해','장면 근거','설득력','피드백'],...pids().map(p=>{const s=st(p),r=S.grade[p]||{};return[nick(p),s.share||0,s.steal||0,s.fix||0,(s.vals||[]).join(' '),...SPOT.map((sp,i)=>s['c'+i]?(s['c'+i].r?'[반지] ':'')+sp[s['c'+i].a]:''),s.pkc||'',note(1,p),note(2,p),note(3,p),S.essay[p]?.text||'',r.a,r.b,r.c,r.fb]})];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`연결고리_${ROOM}.csv`;a.click()}
function copy(t){const done=()=>toast('복사했습니다.'),old=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done()};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()}
const joinURL=()=>location.origin+location.pathname+'?room='+ROOM+(qs.get('demo')?'&demo=1':'');
function qrBox(){const q=qrcode(0,'M');q.addData(joinURL());q.make();
 modal(`<h1>연결고리 : 네가 보낸 상자</h1><div class="row"><div style="width:min(38vh,260px);background:#fff">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><div><p>방 코드</p><div style="font-size:52px;letter-spacing:6px">${ROOM}</div><button class="w s" id="cp">주소 복사</button></div></div><button id="x">마을 보기</button>`,'wide');on('#cp',()=>copy(joinURL()));on('#x',()=>modal(''))}
function teacherUI(){if(!started)return;const ph=phase(),c=crisisNow(),n=pids().length;
 let h=`<span class="tag y">${esc(PHASE[ph])}</span><span class="tag">방 ${ROOM} · ${n}명</span>`;
 if(ph.startsWith('ch'))h+=`<span class="tag ${left()<=20?'r':''}">⏱ ${mmss(left())}</span><span class="tag">마을 ${town()}</span><span class="tag">${CH[+ph[2]-1].ask}</span>`;
 const sum=k=>pids().reduce((s,p)=>s+(st(p)[k]||0),0);
 if(ph==='ch1')h+=`<span class="tag">🤲 ${sum('share')} · ✊ ${sum('steal')} · 🔨 ${sum('fix')}</span>`;
 if(ph==='ch3'){let r=0,b=0;pids().forEach(p=>SPOT.forEach((_,i)=>{const x=st(p)['c'+i];if(x){b++;if(x.r)r++}}));h+=`<span class="tag">봉인 ${b} · 💍 ${r} · 🚨 ${sum('caught')}</span>`}
 if(ph==='now')h+=`<span class="tag">상자 ${S.meta.open}/3 · 연 학생 ${pids().filter(p=>(st(p).seen||0)>=S.meta.open).length}/${n}</span><span class="tag">${CH[S.meta.open-1].ask}</span>`;
 if(ph==='write')h+=`<span class="tag">제출 ${pids().filter(p=>S.essay[p]).length}/${n}</span>`;
 if(ph.startsWith('wrap')){h+=`<button class="s" id="wb">📖 답 모아 보기</button>`;if($('#wall'))wall()}
 const res=S.meta.crisis&&S.cres[S.meta.crisis.id]||{},cr=S.meta.crisis;
 if(cr)h+=`<span class="tag r">🚨 ${esc(cr.q)}<br>A ${esc(cr.a)}: ${Object.values(res).filter(v=>v==='a').length}명 · B ${esc(cr.b)}: ${Object.values(res).filter(v=>v==='b').length}명 · ${c?Math.ceil((c.until-now())/1000)+'초':'마감'}</span>`;
 if(ph==='end')endBoard();
 setHTML('#hud',h);on('#wb',()=>{wallSig='';wall()});
 setHTML('#side',`<button class="w s" id="qr">QR</button><button class="w s" id="set">⚙️ 설정</button><button class="w s" id="chatb">💬 채팅${chats().length>chatSeen?' •':''}</button><button class="w s" id="gr">📝 채점</button>${ph.startsWith('ch')?'<button class="w s" id="more">+1분</button>':''}<button class="w s" id="new">새 방</button>`);
 on('#qr',qrBox);on('#set',settings);on('#chatb',()=>chatBox());on('#gr',gradeList);on('#more',()=>setMeta({end:Math.max(now(),S.meta.end)+60000}));on('#new',()=>{if(confirm('새 방을 만들까요? 지금 방 기록은 남습니다.'))newRoom()});
 acts([...(ph.startsWith('ch')?[['⚡ 사상가 난입',sendBoss,'r'],['🎯 운명의 지목',startPick,'r']]:[]),['🚨 위기 보내기',crisisMenu,'r'],...(ph!=='end'?[[nextLabel()+' ▶',()=>{if(Date.now()-lastNext<900)return;lastNext=Date.now();modal('');beep(520);next()},'']]:[]),['◀ 이전',()=>{if(confirm('이전 단계로 돌아갈까요?'))prev()},'w s']])}
let lastNext=0;

/* TV 긴장 음악: 남은 시간이 줄수록 빨라집니다 */
let bgmAt=0,bgmN=0;
setInterval(()=>{if(MODE!=='teacher'||!started||!phase().startsWith('ch')||pickNow())return;const t=left();if(!t||t<=10||Date.now()<bgmAt)return;
 const r=Math.min(1,t/(cfg().min*60));bgmAt=Date.now()+280+r*900;bgmN++;beep(bgmN%2?82:87,.22,'triangle',.22);if(r<.45)setTimeout(()=>beep(bgmN%2?330:311,.07,'square',.04),140)},60);

/* ⑨ 연결 */
let gen=0,lastPhase='';
/* 접속 표시: 15초마다 '나 여기 있어요' → 운명의 지목은 지금 접속한 학생 중에서만 뽑습니다 */
const beat=()=>{if(started&&ME&&MODE==='student')db.set(P('alive/'+ME),now())};setInterval(beat,15000);
function connect(ready){const my=++gen;let first=true;lastPhase='';started=false;seenInbox=null;Object.assign(S,{meta:null,players:{},pos:{},st:{},inbox:{},chat:{},cres:{},note:{},pickres:{},pickwhy:{},alive:{},boss:{},essay:{},grade:{}});for(const k in htmlCache)delete htmlCache[k];actSig=null;
 const sub=(k,f)=>db.on(P(k),v=>{if(my!==gen)return;f(v)});
 sub('meta',v=>{if(!v){modal(`<h2>방을 찾는 중</h2><p>방 코드 <b>${ROOM}</b><br>선생님이 방을 열었는지 확인해 주세요.</p><button class="w s" onclick="location.href=location.pathname">처음으로</button>`);return}
  S.meta=v;
  if(first){first=false;
   ['players','pos','st','chat','pickres','pickwhy','boss'].concat(MODE==='student'?[]:['cres','note','essay','grade','alive']).forEach(k=>sub(k,x=>{
     if(k==='st'&&ME&&x&&S.st[ME]){S.st=Object.assign(x,{[ME]:Object.assign({},x[ME],S.st[ME])})}else S[k]=x||{};
     if(k==='chat'&&chatOpen)chatList();if(k==='grade'&&MODE==='student'&&phase()==='write'&&$('#gr'))$('#gr').innerHTML=gradeHTML();if(k!=='pos'&&k!=='alive'&&started)ui()}));
   if(ME)sub('inbox/'+ME,onInbox);
   if(MODE==='student'){[1,2,3].forEach(n=>sub(`note/${n}/${ME}`,x=>{if(x)S.note[n]={[ME]:x}}));sub('essay/'+ME,x=>{if(x)S.essay={[ME]:x}});sub('grade/'+ME,x=>{S.grade=x?{[ME]:x}:{};if($('#gr'))$('#gr').innerHTML=gradeHTML()})}
   setTimeout(()=>{if(my!==gen)return;started=true;if(ready)ready();phaseCheck();ui();beat()},LIVE?900:150);return}
  if(started){phaseCheck();ui();if(MODE!=='teacher')crisisPopup()}})}
function phaseCheck(){const key=phase()+(S.meta.open||'');if(key===lastPhase)return;const samePhase=lastPhase.startsWith('now')&&phase()==='now';lastPhase=key;actSig=null;chatOpen=false;
 if(MODE==='teacher'){enterTeacher();return}
 if(!samePhase)enterPhase();intro()}
let wallSig='';
function endBoard(){const rk=pids().map(p=>[p,fin(p)]).sort((x,y)=>y[1]-x[1]),tv=MODE==='teacher',sig='e'+rk.map(r=>r.join(':')).join()+(tv?'':JSON.stringify(S.grade[ME]||0));if(sig===endSig&&$('#modal').className==='on')return;endSig=sig;
 const med=['🥇','🥈','🥉'],first=!endShown,my=rk.findIndex(r=>r[0]===ME)+1;endShown=true;
 const row=([p,v],i)=>`<div class="${first?'late':''}" style="${first?`animation-delay:${[3,1.5,0][i]}s;`:''}background:${i?'#fff':'#ffd428'};color:#0b1f4b;border:3px solid #0b1f4b;padding:6px 8px;margin:4px 0;text-align:left"><b style="font-size:${i?20:26}px">${med[i]} ${esc(nick(p))}</b> <b style="float:right;font-size:${i?20:26}px">${v}점</b><div class="small" style="color:#0b1f4b">게임·정리글 ${st(p).score||0} + 논술 ${(st(p).es||0)+(st(p).gp||0)}</div></div>`;
 modal(`<h2>🏆 최종 순위 TOP 3</h2><div class="small">최종 점수 = 게임 점수 + 정리글 점수 + 논술(개념어 자동 채점 + 선생님 채점)</div>${rk.slice(0,3).map(row).join('')||'<p>아직 점수가 없습니다.</p>'}${tv?'':`<p>${my?`나는 <b>${my}위</b> · ${rk[my-1][1]}점`:''}</p><p>반지는 없어도, 선택은 매일 옵니다.</p><div id="gr">${gradeHTML()}</div>`}`,'wide')}
function wall(){const n=+phase()[4],L=LEARN[n-1],list=pids().filter(p=>note(n,p)),sig=n+list.map(p=>note(n,p)).join('|')+pids().length;if(sig===wallSig&&$('#wall'))return;wallSig=sig;
 modal(`<h2>📖 ${L.title}</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${boards(n,1)}</div><p><b>${L.ask}</b></p><p>${L.words.map(w=>`<b style="background:#ffd428">${w[0]}</b>`).join(' ')}</p><div id="wall" class="chat" style="height:46vh;columns:2;font-size:15px">${list.map(p=>`<div style="break-inside:avoid;border-bottom:2px dashed #0b1f4b55;padding:3px 0"><b>${esc(nick(p))}</b> <span style="background:#ffd428;font-size:11px;padding:0 4px">개념어 ${noteKw(note(n,p)).length}</span> ${esc(note(n,p))}</div>`).join('')||'<span class="small">깨달음이 도착하길 기다리는 중…</span>'}</div><div class="row"><span>${list.length}/${pids().length}명</span><button class="s" id="go">${nextLabel()} ▶</button><button class="w s" id="x">마을 보기</button></div>`,'wide');
 on('#go',()=>{modal('');next()});on('#x',()=>{wallSig='hide';$('#modal').className='';$('#modal').innerHTML=''})}
function enterTeacher(){const ph=phase();me.shadows=[];me.food=[];me.orbs=[];wallSig='';if(ph==='lobby')qrBox();else if(ph.startsWith('wrap'))wall();else if(ph==='end')endBoard();else if(ph!=='write')modal('')}
setInterval(()=>{if(started&&S.meta){ui();if(MODE!=='teacher')crisisPopup()}},400);

/* ⑩ 시작 */
function join(){let av='boy';
 modal(`<h1>연결고리<br><small style="font-size:.75em">네가 보낸 상자</small></h1><div class="row"><button class="pick on" data-av="boy"><img class="px" src="boy.png" style="height:96px" alt="남학생"></button><button class="pick" data-av="girl"><img class="px" src="girl.png" style="height:96px" alt="여학생"></button></div>
 ${ROOM?`<b>방 코드 ${ROOM}</b>`:'<input id="code" maxlength="6" placeholder="방 코드" autocapitalize="characters">'}<input id="nick" maxlength="8" placeholder="번호와 별명 (예: 7번콩)"><button id="go">▶ 환생하기</button><div class="row"><button class="w s" id="solo">혼자 맛보기</button><button class="w s" id="tc">교사 화면</button></div><div class="small">© 김정환 · M.A.D.T (Moral And Digital Teacher)</div>`);
 on('[data-av]',b=>{av=b.dataset.av;document.querySelectorAll('[data-av]').forEach(x=>x.classList.toggle('on',x===b))});
 on('#solo',()=>location.href='?mode=solo');on('#tc',()=>location.href='?mode=teacher');
 on('#go',()=>{const code=ROOM||$('#code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,''),n=$('#nick').value.trim();if(code.length<4)return toast('방 코드를 확인해 주세요.');if(!n)return toast('번호와 별명을 적어 주세요.');
  ROOM=code;ME=ls.get('past2_pid_'+code)||'p'+uid();ls.set('past2_pid_'+code,ME);ls.set('past2_me_'+code,JSON.stringify({nick:n,av}));history.replaceState(0,'','?room='+code+(qs.get('demo')?'&demo=1':''));resume({nick:n,av})})}
function resume(info){S.players={};connect(()=>{if(!S.players[ME]){S.players[ME]=info;db.set(P('players/'+ME),info)}})}
function newRoom(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';ROOM=[0,0,0,0].map(()=>A[Math.random()*A.length|0]).join('');ls.set('past2_host',ROOM);
 let c=null;try{c=JSON.parse(ls.get('past2_cfg'))}catch(e){}db.set(P('meta'),{phase:'lobby',seed:uid(),cfg:c,end:0,open:0});connect()}
function teacher(){modal(`<h2>교사 비밀번호</h2><input id="pin" type="password" inputmode="numeric"><button id="ok">확인</button>`);
 const go=()=>{if($('#pin').value!==PIN)return toast('비밀번호가 다릅니다.');const last=ls.get('past2_host');
  modal(`<h1>연결고리<br><small style="font-size:.75em">네가 보낸 상자</small></h1>${last?`<button id="res">이어서 진행 (${esc(last)})</button>`:''}<button class="${last?'w':''}" id="mk">새 방 만들기</button><div class="row" style="flex-wrap:nowrap"><input id="rc" maxlength="4" placeholder="다른 반 방 코드" autocapitalize="characters"><button class="w s" id="rgo">이어서</button></div><p class="small">반마다 새 방을 만들고 코드를 적어 두세요.</p>`);
  on('#res',()=>{ROOM=last;connect()});on('#rgo',()=>{const c=$('#rc').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==4)return toast('방 코드 4자리를 넣어 주세요.');ROOM=c;ls.set('past2_host',c);connect()});on('#mk',newRoom)};on('#ok',go);$('#pin').onkeydown=e=>{if(e.key==='Enter')go()}}
/* 혼자 맛보기: 가상의 친구 5명이 돌아다닙니다 */
function solo(){ROOM='SOLO';ME='me';const names=['콩','밤','솔','별','귤'];db.set(P('meta'),{phase:'lobby',seed:uid(),end:0,open:0});db.set(P('players/me'),{nick:'나',av:'boy'});
 const bots=names.map((n,i)=>{const id='bot'+i;db.set(P('players/'+id),{nick:n,av:i%2?'girl':'boy'});db.set(P(`st/${id}`),{got:3,share:i%2,steal:i===0?2:0,vals:[VALUES[i],VALUES[i+4]],c0:{a:i%2?'good':'bad',r:i%2?0:1},c5:{a:i%3?'good':'bad',r:0}});return{id,x:200+i*60,y:200,tx:300,ty:300}});
 setInterval(()=>bots.forEach(b=>{if(Math.hypot(b.tx-b.x,b.ty-b.y)<10){b.tx=80+Math.random()*460;b.ty=100+Math.random()*330}const a=Math.atan2(b.ty-b.y,b.tx-b.x);b.x+=Math.cos(a)*18;b.y+=Math.sin(a)*18;db.set(P('pos/'+b.id),`${b.x|0},${b.y|0},0,${b.tx>b.x?1:-1}`)}),250);
 connect()}
requestAnimationFrame(loop);
initDB().then(()=>{if(MODE==='teacher')return teacher();if(MODE==='solo')return solo();
 let info=null;try{info=JSON.parse(ls.get('past2_me_'+ROOM))}catch(e){}if(ROOM&&info){ME=ls.get('past2_pid_'+ROOM);resume(info)}else join()});
