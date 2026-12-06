'use strict';
/* ① 설정 · 공통 도구 · 소리 · 저장소 (Firebase 또는 이 기기 안) */
const FIREBASE_CONFIG={apiKey:"AIzaSyAPJAMUITr6w0H63Ze1L1eViCsuq3zXlbE",authDomain:"nation-game-cf684.firebaseapp.com",
 databaseURL:"https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"nation-game-cf684",
 storageBucket:"nation-game-cf684.firebasestorage.app",messagingSenderId:"947361689624",appId:"1:947361689624:web:9f09cd27fbd2334ae0136d"};
const PIN='0624';              // 교사 비밀번호
const APP='ow';                // Firebase 경로: rooms/방코드/ow/...
const qs=new URLSearchParams(location.search);
const MODE=qs.get('mode')==='teacher'?'teacher':qs.get('mode')==='solo'?'solo':'student';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.random()*a.length|0];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let toastT;function toast(m,ms=2600){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms)}
function modal(html,cls=''){const m=$('#modal');m.className=html?'on':'';m.innerHTML=html?`<div class="box ${cls}">${html}</div>`:''}
const on=(s,f,root=document)=>root.querySelectorAll(s).forEach(e=>e.onclick=()=>f(e));
function copyText(t){const done=()=>toast('복사했습니다.'),old=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done()};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()}

/* ② 소리 (효과음 + 간단한 8비트 배경음) */
let AC,MUTE=ls.get('ow_mute')==='1';
function ac(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
const hz=n=>440*Math.pow(2,(n-69)/12);
function beep(f,d=.09,type='square',v=.05,at=0){if(MUTE)return;try{const a=ac();if(!a)return;const t=a.currentTime+at,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function slide(f1,f2,d=.2,type='square',v=.05){if(MUTE)return;try{const a=ac(),t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const SFX={
 step:()=>beep(180,.04,'triangle',.02),
 pick:()=>beep(660,.05,'square',.04),
 ok:()=>{beep(660,.09,'square',.06);beep(880,.14,'square',.06,.09)},
 bad:()=>{slide(300,90,.35,'sawtooth',.07)},
 coin:()=>{beep(988,.06,'square',.05);beep(1319,.12,'square',.05,.06)},
 hit:()=>{slide(500,60,.25,'sawtooth',.08)},
 heart:()=>{beep(120,.12,'sine',.2);beep(100,.14,'sine',.2,.14)},
 tick:()=>beep(1000,.03,'square',.03),
 level:()=>[523,659,784,1047,1319].forEach((f,i)=>beep(f,.16,'square',.06,i*.08)),
 chest:()=>[392,523,659,784].forEach((f,i)=>beep(f,.12,'triangle',.08,i*.07)),
 spin:()=>beep(700+Math.random()*500,.03,'square',.03),
 jackpot:()=>[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>beep(f,.14,'square',.07,i*.07)),
 heal:()=>[523,659,784].forEach((f,i)=>beep(f,.1,'triangle',.07,i*.06)),
 boom:()=>{slide(200,30,.5,'sawtooth',.12)},
 door:()=>{slide(140,260,.25,'triangle',.08)},
 allin:()=>{slide(200,900,.5,'sawtooth',.06)},
 warn:()=>beep(220,.1,'square',.05),
 win:()=>[523,523,523,659,784,1047].forEach((f,i)=>beep(f,.15,'square',.06,i*.1)),
};
const sfx=n=>{try{SFX[n]&&SFX[n]()}catch(e){}};
const buzz=v=>{try{navigator.vibrate&&navigator.vibrate(v)}catch(e){}};
/* 배경음: 직접 만든 짧은 반복 곡 (저작권 없음) */
const N=null;
const TRACKS={
 field:{bpm:132,lead:[72,N,76,N,79,76,74,N,72,N,69,N,67,69,72,N,74,N,77,N,81,77,76,N,74,72,71,N,67,N,N,N],
        bass:[48,N,N,N,55,N,N,N,45,N,N,N,52,N,N,N,50,N,N,N,57,N,N,N,43,N,N,N,50,N,N,N]},
 dungeon:{bpm:100,lead:[60,N,N,63,N,N,67,N,66,N,N,63,N,N,60,N,58,N,N,62,N,N,65,N,64,N,N,60,N,N,N,N],
        bass:[36,N,N,N,N,N,N,N,36,N,N,N,N,N,N,N,34,N,N,N,N,N,N,N,32,N,N,N,N,N,N,N]},
 battle:{bpm:172,lead:[69,72,76,72,69,72,76,72,67,71,74,71,67,71,74,71,65,69,72,69,65,69,72,69,64,68,71,68,64,68,71,76],
        bass:[45,45,45,45,45,45,45,45,43,43,43,43,43,43,43,43,41,41,41,41,41,41,41,41,40,40,40,40,40,40,40,40]},
 boss:{bpm:184,lead:[64,N,64,67,64,N,71,N,64,N,64,67,64,N,70,N,62,N,62,65,62,N,69,N,61,63,64,N,68,N,71,N],
        bass:[40,40,N,40,40,N,40,N,40,40,N,40,40,N,40,N,38,38,N,38,38,N,38,N,37,37,N,37,40,N,35,N]},
};
const BGM={name:'',timer:null,i:0};
function music(name){
 if(BGM.name===name)return;BGM.name=name;clearInterval(BGM.timer);BGM.timer=null;BGM.i=0;
 if(!name||MUTE)return;const t=TRACKS[name];if(!t)return;
 BGM.timer=setInterval(()=>{if(MUTE)return;const k=BGM.i++%t.lead.length;
  if(t.lead[k]!=null)beep(hz(t.lead[k]),.11,'square',.018);
  if(t.bass[k]!=null&&(name!=='battle'||k%2===0))beep(hz(t.bass[k]),.16,'triangle',.05)},30000/t.bpm);
}
function setMute(m){MUTE=m;ls.set('ow_mute',m?'1':'0');if(m){clearInterval(BGM.timer);BGM.timer=null;const n=BGM.name;BGM.name='';BGM._want=n}else{const n=BGM._want||BGM.name;BGM.name='';music(n)}}
addEventListener('pointerdown',()=>ac(),{once:true});

/* ③ 저장소: 실수업은 Firebase, ?mode=solo·연결 실패 시 이 기기 안에 저장 */
let db,LIVE=false,OFF=0;
function memory(persist){const KEY='ow_demo';let tree={};const subs=[];
 if(persist){try{tree=JSON.parse(ls.get(KEY))||{}}catch(e){}}
 const get=p=>p.split('/').reduce((o,k)=>o==null?null:o[k]??null,tree),copy=v=>v==null?null:JSON.parse(JSON.stringify(v));
 const fire=p=>subs.forEach(s=>{if(s.p.startsWith(p)||p.startsWith(s.p))s.cb(copy(get(s.p)))});
 const put=(p,v)=>{const ks=p.split('/');let o=tree;ks.slice(0,-1).forEach(k=>o=o[k]=o[k]||{});if(v==null)delete o[ks.at(-1)];else o[ks.at(-1)]=copy(v);if(persist)ls.set(KEY,JSON.stringify(tree));setTimeout(()=>fire(p),0)};
 const bc=persist&&window.BroadcastChannel?new BroadcastChannel(KEY):null;if(bc)bc.onmessage=e=>put(e.data.p,e.data.v);
 return{get:p=>Promise.resolve(copy(get(p))),set:(p,v)=>{put(p,v);bc&&bc.postMessage({p,v:copy(v)});return Promise.resolve()},on:(p,cb)=>{subs.push({p,cb});setTimeout(()=>cb(copy(get(p))),0)}}}
async function initDB(){
 if(MODE==='solo'){db=memory(false);return}
 if(qs.get('demo')!=='1'){try{
  const wait=new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),8000));
  const[A,D]=await Promise.race([Promise.all([import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js')]),wait]);
  const f=D.getDatabase(A.initializeApp(FIREBASE_CONFIG,APP)),fail=()=>toast('⚠️ 저장 실패. 인터넷과 Firebase 규칙을 확인해 주세요.',5000);
  db={get:p=>D.get(D.ref(f,p)).then(s=>s.val()).catch(()=>null),set:(p,v)=>D.set(D.ref(f,p),v).catch(fail),on:(p,cb)=>D.onValue(D.ref(f,p),s=>cb(s.val()),fail)};
  D.onValue(D.ref(f,'.info/serverTimeOffset'),s=>OFF=+s.val()||0);LIVE=true;return}catch(e){console.error(e)}}
 db=memory(true);
 if(qs.get('demo')!=='1')setTimeout(()=>toast('⚠️ 서버에 연결하지 못해 이 기기에서만 동작합니다. 인터넷을 확인해 주세요.',6000),500);
}
const now=()=>Date.now()+OFF;
let ROOM=(qs.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const P=p=>`rooms/${ROOM}/${APP}/${p}`;
const joinURL=()=>location.origin+location.pathname+'?room='+ROOM+(qs.get('demo')?'&demo=1':'');
