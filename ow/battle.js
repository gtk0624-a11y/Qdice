'use strict';
/* ⑧ 대결·룰렛·보스·상호작용 */
const dblOn=()=>G.dbl>now();
const rw=n=>Math.round(n*(dblOn()?2:1));
const scaleBadge=()=>dblOn()?'<span class="dbl">⚡ 더블 이벤트 ×2</span>':'';
const comboMul=()=>1+Math.min(G.combo,10)*.1;
const hasHintFree=()=>!!PL.items.lens;
const critRate=()=>.15+(PL.items.sword?.2:0);

/* 문제 한 개를 풀게 하는 공통 화면
   opt: {enemy:{name,line,img}, bet:true/false, timer:초, noHeart:true(복습), free:true(힌트 무료)} → {ok,faint,crit,bet} */
function askQ(qid,opt={}){return new Promise(async res=>{
 const q=qOf(qid);let bet=0,shield=false,hinted=false,answered=false,tleft=0,tmr;
 const useBet=false;
 const timerMax=opt.timer===0?0:(opt.timer||CFG.timer||0)*(q.t==='match'?2.2:1);
 let freeHint=hasHintFree()&&!opt.noHeart;
 const order=q.t==='mcq'?shuffle(q.o.map((t,i)=>i)):[];
 const opts=[];
 const en=opt.enemy;
 const render=()=>{
  const sh=PL.bag.shield>0&&!opt.noHeart?`<button class="s ${shield?'y':'w'}" id="bsh"><img class="px" src="${ICON.shield}" alt=""> 방패 ${shield?'켜짐':PL.bag.shield}</button>`:'';
  const hn=q.t==='mcq'&&!opt.noHeart&&(PL.bag.hint>0||freeHint)?`<button class="s w" id="bhn"><img class="px" src="${ICON.bulb}" alt=""> 힌트 ${freeHint?'(무료)':PL.bag.hint}</button>`:'';
  const betRow='';
  const body=q.t==='mcq'?`<div class="opts">${order.map((oi,k)=>`<button class="op" data-o="${oi}" id="o${oi}"><b>${'①②③④⑤'[k]}</b> ${esc(q.o[oi])}</button>`).join('')}</div>`:`<div class="match" id="mt"></div>`;
  modal(`<div class="bhead">${en?`<div class="en">${en.img?`<img class="px" src="${en.img}" alt="">`:''}<div><b>${esc(en.name)}</b><br><small>${esc(en.line||'')}</small></div></div>`:`<div class="en"><b>${esc(opt.title||'문제')}</b></div>`}${opt.hp?`<div class="hpb"><u style="width:${opt.hp()}%"></u><i>${opt.hpLabel||'HP'} ${opt.hp()}%</i></div>`:''}${scaleBadge()}${timerMax?'<div class="tbar"><u id="tb"></u></div>':''}</div>
   ${q.img&&SP[q.img]?`<img class="px qimg" src="${SP[q.img].src}" alt="">`:''}<div class="qq">${esc(q.q)}</div>${body}<div class="tools">${betRow}<div class="tl">${hn}${sh}</div></div>`,'dark battle');
  on('#bsh',()=>{shield=!shield;sfx('pick');render()});
  on('#bhn',()=>{if(hinted)return;if(freeHint)freeHint=false;else PL.bag.hint--;hinted=true;sfx('heal');const wrong=order.filter(i=>i!==q.a);shuffle(wrong).slice(0,2).forEach(i=>{const e=$('#o'+i);if(e){e.disabled=true;e.classList.add('gone')}});hud();save()});
  if(q.t==='mcq'){on('.op',b=>finish(+b.dataset.o===q.a,+b.dataset.o,b));if(hinted){const wrong=order.filter(i=>i!==q.a);shuffle(wrong).slice(0,2).forEach(i=>{const e=$('#o'+i);if(e){e.disabled=true;e.classList.add('gone')}})}}
  else matchUI();
  if(timerMax&&!tmr){tleft=timerMax;tick()}
 };
 const tick=()=>{tmr=setInterval(()=>{if(answered){clearInterval(tmr);return}tleft-=.1;const t=$('#tb');if(t){t.style.width=Math.max(0,tleft/timerMax*100)+'%';t.className=tleft<4?'hot':''}
  if(tleft<=3.05&&Math.abs(tleft*10%10)<1.1&&tleft>0)sfx('tick');if(tleft<=0){clearInterval(tmr);finish(false,-1,null,true)}},100)};
 let mistakes=0;
 function matchUI(){
  const L=q.pairs.map((p,i)=>[i,p[0]]),Rr=shuffle(q.pairs.map((p,i)=>[i,p[1]]));let sel=-1;const done=new Set();
  const draw=()=>{$('#mt').innerHTML=`<div class="col">${L.map(([i,t])=>`<button class="mb ${done.has(i)?'ok':''}${sel===i?' sel':''}" data-l="${i}" ${done.has(i)?'disabled':''}>${esc(t)}</button>`).join('')}</div><div class="col">${Rr.map(([i,t])=>`<button class="mb ${done.has(i)?'ok':''}" data-r="${i}" ${done.has(i)?'disabled':''}>${esc(t)}</button>`).join('')}</div><div class="mm">실수 ${mistakes}/2</div>`;
   on('[data-l]',b=>{sel=+b.dataset.l;sfx('pick');draw()});
   on('[data-r]',b=>{if(sel<0)return toast('왼쪽 카드를 먼저 눌러 주세요.',1200);const r=+b.dataset.r;
    if(r===sel){done.add(r);sfx('ok');sel=-1;draw();if(done.size===q.pairs.length)finish(mistakes<=1)}
    else{mistakes++;sfx('bad');buzz(60);sel=-1;draw();if(mistakes>=3)finish(false)}})};
  draw()};
 async function finish(ok,picked,btn,timeout){
  if(answered)return;answered=true;clearInterval(tmr);
  document.querySelectorAll('.op').forEach(b=>b.disabled=true);
  // ── 쪼는 맛: 판정 연출
  if(btn)btn.classList.add('pick2');
  if(!opt.noHeart){const m=$('.bhead');if(m){const d=document.createElement('div');d.className='judge';d.textContent='판정 중…';m.appendChild(d)}
   for(let i=0;i<4;i++){sfx('tick');await sleep(i<2?230:380)}}
  if(q.t==='mcq'){const c=$('#o'+q.a);if(c)c.classList.add('right');if(btn&&!ok)btn.classList.add('wrong')}
  PL.total++;let crit=false,lost=0,gain=0,shielded=false;
  if(ok){if(!PL.mast[qid]){PL.mast[qid]=1;setTimeout(checkMast,2000);toast(`📖 새 개념 도감 등록! (${Object.keys(PL.mast).length}/${Object.keys(U1.Q).length})`,1800)}PL.right++;G.combo++;PL.bestCombo=Math.max(PL.bestCombo,G.combo);crit=!opt.noHeart&&Math.random()<critRate();
   if(bet>0){gain=bet*(bet===PL.coins&&bet>=20?3:1)*(dblOn()?2:1);PL.coins+=gain}
   sfx(crit?'jackpot':G.combo>=3?'win':'ok');if(crit)buzz(120)}
  else{G.combo=0;if(!opt.noHeart){PL.wrong[qid]=(PL.wrong[qid]||0)+1;if(bet>0){lost=bet;PL.coins=Math.max(0,PL.coins-bet)}
    if(shield&&PL.bag.shield>0){PL.bag.shield--;shielded=true}else loseHeart(opt.hurt||1);sfx('bad')}else sfx('bad')}
  hud();save();checkQuests();
  const faint=!opt.noHeart&&PL.hp<=0;
  const msg=ok?`<div class="res ok">${crit?'💥 크리티컬! 정답!':'⭕ 정답!'}${G.combo>=2?` 🔥${G.combo}연속`:''}</div>`
   :`<div class="res no">${timeout?'⏰ 시간 초과!':'❌ 아쉬워요!'}${shielded?'<br><small>🛡 방패가 하트를 지켰어요!</small>':(!ok&&!opt.noHeart?`<br><small>💔 하트 -${opt.hurt||1}</small>`:'')}</div>`;
  const ans=q.t==='mcq'?`<div class="ans">정답: ${esc(q.o[q.a])}</div>`:'';
  const tl=document.querySelector('.tools');if(tl)tl.style.display='none';const qi=document.querySelector('.qimg');if(qi)qi.style.display='none';const box=document.querySelector('#modal .box');
  box.insertAdjacentHTML('beforeend',`<div class="fb">${msg}${ans}<div class="ex">💡 ${esc(q.ex||'')}</div><button id="nx" class="big">${faint?'정신을 잃었어요… ▶':'계속 ▶'}</button></div>`);
  box.scrollTop=box.scrollHeight;
  on('#nx',()=>{modal('');res({ok,faint,crit,bet:gain,lost})});
 }
 render();
})}

/* ── 쓰러짐 ── */
async function faint(){
 G.busy=true;const lose=Math.floor(PL.coins/2);PL.coins-=lose;PL.hp=maxHp();G.combo=0;
 await say([['kk',`앗, 쓰러졌어요! 코인 ${lose}개를 흘렸지만 하트는 가득 채웠어요. 틀린 문제는 오답 노트에서 복습하면 코인을 돌려받을 수 있어요!`]]);
 loadMap('field',17,24);G.busy=false;music('field');hud();save(true)}

/* ── 몬스터와 대결 ── */
async function startMonBattle(m){
 if(G.busy||m.dead||G.mode!=='world')return;if(m.gold)return goldBattle(m);G.busy=true;const def=U1.mons[m.kind],pool=U1.pools[def.pool].filter(id=>qOf(id).t==='mcq'||Math.random()<.3);
 const qid=pick(pool.filter(id=>id!==G.lastQ))||pick(pool);G.lastQ=qid;
 music('battle');sfx('warn');
 const img=monSprite(m).toDataURL();
 const r=await askQ(qid,{enemy:{name:`Lv.${m.lv} ${def.name}`,line:def.line,img}});
 if(r.faint){await faint();return}
 if(r.ok){m.dead=1;m.back=Date.now()+30000;PL.kills++;
  if(PL.kills%5===0){const g=rw(30);PL.coins+=g;PL.bag.potion++;setTimeout(()=>toast(`🎁 처치 ${PL.kills}마리 확정 보상! 코인 +${g}, 포션 +1`,3200),1500)}
  const base=rw(Math.round((8+m.lv*5)*comboMul()*(r.crit?2:1)));PL.coins+=base;addExp(rw(10+m.lv*6));
  float(`+${base}`,m.x,m.y,'#ffd84d');sfx('coin');
  if(Math.random()<.12){PL.bag.potion++;toast('🧪 몬스터가 포션을 떨어뜨렸어요!')}
  if(PL.kills%8===0)setTimeout(placeTreasure,2500);
  hud();save();checkQuests();
 }else{G.grace=2.2}
 music(G.id==='field'?'field':'dungeon');G.busy=false;
}

/* ── 황금 슬라임(돌발 이벤트): 문제 2개 연속 정답 → 확정 대박 + 룰렛 + 보물 지도 ── */
async function goldBattle(m){G.busy=true;music('battle');sfx('warn');
 const ids=[].concat(U1.pools.A,U1.pools.B,U1.pools.C).filter(id=>qOf(id).t==='mcq'),img=monSprite(m).toDataURL();
 await say([['sys','✨ 황금 슬라임이다! 문제 2개를 연달아 맞히면 확정 대박이에요!']]);
 for(let i=0;i<2;i++){const r=await askQ(pick(ids.filter(id=>id!==G.lastQ)),{enemy:{name:`✨ 황금 슬라임 (${i+1}/2)`,line:'반짝반짝! 놓치지 마!',img}});
  if(r.faint){m.dead=1;m.back=Infinity;await faint();return}
  if(!r.ok){m.dead=1;m.back=Infinity;await say([['sys','황금 슬라임이 반짝이며 도망쳐 버렸어요… 해설을 읽고 다음엔 꼭 잡아요!']]);music('field');G.busy=false;return}}
 m.dead=1;m.back=Infinity;PL.kills++;const c=rw(150);PL.coins+=c;addExp(rw(40));sfx('jackpot');float(`✨ +${c}`,m.x,m.y,'#fff6a8');hud();save();checkQuests();
 await spinRoulette();placeTreasure();music('field');G.busy=false}
/* ── 보물 상자(지도): 문제 1개 정답 → 코인 120 + 포션/방패 + 룰렛 ── */
async function treasure(){G.busy=true;sfx('chest');
 await say([['sys','📍 여기가 지도에 표시된 곳이에요! 땅속에서 보물 상자가 나타났어요.']]);
 const ids=[].concat(U1.pools.A,U1.pools.B,U1.pools.C).filter(id=>qOf(id).t==='mcq');
 const r=await askQ(pick(ids),{title:'🗺 보물 상자의 자물쇠 문제!'});
 if(r.faint){await faint();return}
 if(!r.ok){await say([['sys','자물쇠가 열리지 않았어요. 이 자리에서 다시 도전할 수 있어요. (한 칸 나갔다 들어오세요)']]);G.busy=false;return}
 PL.tmap=null;const c=rw(120);PL.coins+=c;PL.bag.potion++;PL.bag.shield++;addExp(rw(30));sfx('jackpot');hud();save();
 await say([['sys',`🗺 보물 발견! 코인 +${c}, 포션 +1, 방패 +1`]]);await spinRoulette();G.busy=false}
/* ── 개념 도감 (학습 보상) ── */
const MAST=[[.25,'m25','포션 1 + 코인 30',{potion:1,coins:30}],[.5,'m50','방패 1 + 힌트 1 + 코인 60',{shield:1,hint:1,coins:60}],[.75,'m75','방패 1 + 코인 100',{shield:1,coins:100}],[1,'m100','포션 2 + 코인 150',{potion:2,coins:150}]];
function checkMast(){if(!PL)return;const n=Object.keys(PL.mast).length,tot=Object.keys(U1.Q).length;
 for(const [f,k,t,r] of MAST){if(PL.qdone[k]||n<Math.ceil(tot*f))continue;PL.qdone[k]=1;if(r.coins)PL.coins+=r.coins;for(const x of ['potion','hint','shield'])if(r[x])PL.bag[x]+=r[x];sfx('jackpot');toast(`📖 개념 도감 ${Math.round(f*100)}% 달성! ${t}`,4200)}hud();save()}
/* 군주 격파 순서 보상(고정) + 학습점수 등급 보너스(고정) — 교사가 바꾸려면 아래 숫자만 수정 */
const ORDER_RW=[500,300,200,120,120,60];
const GRADE_RW={S:{c:250,potion:2,shield:2},A:{c:150,potion:1,shield:1},B:{c:80,potion:1,shield:0},C:{c:0,potion:0,shield:0}};
const rewardInfo=()=>`<div class="qrow"><b>✨ 돌발 이벤트</b><br><small>1~1.5분마다 들판에 황금 슬라임 출현(문제 2개 연속 정답 → 코인 150+룰렛). 몬스터 8마리마다 보물 지도 → 표시된 곳에서 코인 120+포션+방패</small></div>`+`<div class="qrow"><b>👑 군주 격파 순위 보상</b><br><small>1등 코인 500 · 2등 300 · 3등 200 · 4~5등 120 · 이후 60<br>+ 학습점수 등급 보너스 S ${GRADE_RW.S.c}(포션2·방패2) · A ${GRADE_RW.A.c} · B ${GRADE_RW.B.c}<br>내 학습점수 <b>${lsOf(PL)}</b> (${gradeOf(lsOf(PL))}등급 후보) · 정답률·콤보·판결문·하트·복습·도감으로 정해져요</small></div><div class="qrow"><b>📖 개념 도감 ${Object.keys(PL.mast).length}/${Object.keys(U1.Q).length}</b><br><small>처음 맞힌 문제가 도감에 등록돼요. 25% 포션+코인 · 50% 방패+힌트 · 75% 방패+코인100 · 100% 포션2+코인150</small></div>`;

/* ── 상자 + 룰렛 ── */
const PRIZES=[
 {id:'c20',w:34,icon:'coin',name:'코인 20',f:()=>PL.coins+=rw(20)},
 {id:'c50',w:22,icon:'coin',name:'코인 50',f:()=>PL.coins+=rw(50)},
 {id:'potion',w:12,icon:'potion',name:'회복 포션',f:()=>PL.bag.potion++},
 {id:'hint',w:10,icon:'bulb',name:'힌트 전구',f:()=>PL.bag.hint++},
 {id:'shield',w:8,icon:'shield',name:'수호 방패',f:()=>PL.bag.shield++},
 {id:'heart',w:9,icon:'heart',name:'하트 회복',f:()=>{PL.hp=maxHp()}},
 {id:'jackpot',w:5,icon:'coin',name:'💎 대박 코인 200',f:()=>PL.coins+=rw(200)},
];
function spinRoulette(){return new Promise(async res=>{
 const tot=PRIZES.reduce((a,p)=>a+p.w,0);let r=Math.random()*tot,win=PRIZES[0];for(const p of PRIZES){if((r-=p.w)<0){win=p;break}}
 if((PL.pity||0)>=3){const good=PRIZES.filter(p=>['shield','heart','jackpot'].includes(p.id));win=pick(good);PL.pity=0}else PL.pity=['c20','c50'].includes(win.id)?(PL.pity||0)+1:0;
 modal(`<h2>🎰 행운 룰렛</h2><div class="rl"><div class="slot"><img class="px" id="ri" src="${ICON.coin}" alt=""></div><div id="rn">돌리는 중…</div></div>`,'dark roul');
 sfx('spin');let i=0,delay=55;const total=26+ri(0,6);
 for(let n=0;n<total;n++){i=(i+1)%PRIZES.length;const p=n===total-1?win:PRIZES[i];$('#ri').src=ICON[p.icon];$('#rn').textContent=p.name;sfx('tick');delay=n>total-9?delay*1.28:delay;await sleep(delay);}
  win.f();hud();save();sfx(win.id==='jackpot'?'jackpot':'chest');if(win.id==='jackpot')buzz(200);
 $('#rn').innerHTML=`<b class="big2">${win.name}</b><br><small>획득!</small>`;
 $('.roul').insertAdjacentHTML('beforeend','<button id="rk" class="big">좋아요! ▶</button>');
 on('#rk',()=>{modal('');res(win)});
})}
async function openChest(e){
 G.busy=true;sfx('chest');
 const ids=[].concat(U1.pools.A,U1.pools.B,U1.pools.C).filter(id=>qOf(id).t==='mcq');
 const r=await askQ(pick(ids),{title:'📦 보물 상자의 자물쇠 문제!'});
 if(r.faint){await faint();return}
 if(r.ok){PL.chests.push(e.id);G.ents=G.ents.filter(x=>x!==e);G.busy=true;await spinRoulette();checkQuests();save()}
 else{await say([['sys','앗! 미믹이었어요! 하트가 깎였지만 상자는 아직 남아 있어요. 다시 도전해 보세요.']])}
 G.busy=false;
}

/* ── 석판(퍼즐) ── */
async function pedestal(e){
 if(e.lit)return say([['sys','이 석판은 이미 깨어났어요. ✨']]);
 G.busy=true;music('battle');
 await say([['sys','석판에 새겨진 문제가 빛납니다! 모두 맞혀야 석판이 깨어나요.']]);
 for(const qid of e.q){const r=await askQ(qid,{title:'🗿 석판의 문제'});
  if(r.faint){await faint();return}
  if(!r.ok){await say([['kk','아깝네요! 해설을 읽고 다시 도전해요. 하트는 쉬면서 회복 포션을 써도 좋아요.']]);music('dungeon');G.busy=false;return}
  PL.coins+=rw(6);addExp(rw(8))}
 e.lit=true;PL.ped[e.id]=1;sfx('jackpot');float('석판 각성!',e.x,e.y,'#8ff');addExp(rw(15));
 const R=e.room;
 if(allLit(R)){openBarrier();G.ents.push({t:'guard',x:10,y:1,room:R});sfx('boom');G.shake=.8;await say([['sys','쿠르릉! 안쪽 결계가 풀리고 수호자가 모습을 드러냈어요!']])}
 save();music('dungeon');G.busy=false}

/* ── 수호자 ── */
async function guardian(e){
 const R=e.room,g=U1.guards[R],rm=U1.rooms[R];G.busy=true;music('boss');sfx('warn');
 await say([['sys',`「${g.name}」: ${g.line}`],['kk','세 문제를 모두 맞히면 조각을 얻을 수 있어요!']]);
 const img=BIG[g.kind].toDataURL();
 for(let i=0;i<3;i++){const r=await askQ(U1.guardQ[R][i],{enemy:{name:`${g.name} (${i+1}/3)`,line:g.line,img}});
  if(r.faint){await faint();return}
  if(!r.ok){await say([['sys',`${g.name}가 비웃습니다. 「덤벼 보라고!」`]]);music('dungeon');G.grace=1.5;G.busy=false;return}
  PL.coins+=rw(15);addExp(rw(12))}
 PL.cleared[R]=1;PL.items[rm.item]=1;PL.coins+=rw(60);addExp(rw(50));G.ents=G.ents.filter(x=>x!==e);
 if(R==='A')PL.hp=maxHp();
 sfx('jackpot');await cutscene(rm.cs,`✨ ${rm.itemName} 획득!\n효과: ${rm.perk}\n(코인 +${rw(60)}, 경험치 +${rw(50)})`);
 hud();save(true);music('dungeon');
 if(allCleared())await say([['kk','저울 조각이 세 개 모두 모였어요! 마을 북서쪽 신전의 문이 열렸을 거예요!']]);
 G.busy=false}

/* ── 보스 ── */
const BOSS_MAX=100,PH_START=[100,64,28],PH_DMG=[6,9];
const bossBar=()=>Math.max(0,Math.round((PL.bossHp==null?BOSS_MAX:PL.bossHp)/BOSS_MAX*100));
async function bossFaint(){const ps=PH_START[Math.min(PL.bossPhase||0,2)];PL.bossHp=ps;PL.bossTry=(PL.bossTry||0)+1;save(true);
 await say([['sys',`쓰러졌습니다… 「${U1.boss.name}」가 웃습니다. 이번 단계 체력이 되돌아갔어요. (코인 절반을 잃었고, 하트는 다시 채워졌어요)`]]);await faint()}
async function bossBattle(){
 if(PL.boss)return;G.busy=true;music('boss');
 if(PL.bossHp==null||PL.bossHp<=0||PL.bossPhase==null)PL.bossHp=PH_START[PL.bossPhase||0];
 await say([['sys',`「${U1.boss.name}」: ${U1.boss.line}`],['dodi','수업 시간에 배운 개념과 판단력으로 싸우는 거야. 맞히면 군주의 체력이 깎이고, 틀리면 하트가 2개씩 깎이면서 군주가 체력을 회복해!'],['dodi','1단계 개념 6문제 → 2단계 딜레마 4문제 → 3단계 논술 판결문. 쓰러지면 코인이 절반 줄고 그 단계부터 다시 해야 한단다.'],['dodi','🏆 군주를 격파한 순서대로 보상이 정해져 있어! 1등 코인 500, 2등 300, 3등 200, 4~5등 120, 그 뒤는 60. 거기에 학습점수 등급(S·A·B) 보너스도 받는단다. 서두르기보다 정확하게 배운 걸 쓰는 게 점수가 더 높아!']]);
 const img=BOSSIMG.toDataURL();
 const mcqs=r=>shuffle(U1.pools[r].filter(id=>qOf(id).t==='mcq')).slice(0,2);
 const sets=[()=>shuffle([...mcqs('A'),...mcqs('B'),...mcqs('C')]),()=>shuffle([...U1.bossQ.p2,'M1'])];
 const names=['1단계 · 개념의 시험','2단계 · 딜레마의 시험'];
 for(let pi=Math.min(PL.bossPhase||0,2);pi<2;pi++){
  PL.bossHp=PH_START[pi];hud();
  for(const qid of sets[pi]()){
   const r=await askQ(qid,{enemy:{name:`${U1.boss.name} · ${names[pi]}`,line:U1.boss.line,img},timer:CFG.timer?CFG.timer+5:0,hurt:2,hp:bossBar,hpLabel:'변덕 군주'});
   if(r.faint){await bossFaint();return}
   if(r.ok){const d=Math.round(PH_DMG[pi]*comboMul()*(r.crit?2:1));PL.bossHp=Math.max(PH_START[pi+1],PL.bossHp-d);const c=rw(25);PL.coins+=c;addExp(rw(20));sfx('hit');toast(`⚔️ 군주에게 ${d} 피해! (코인 +${c})`,1400)}
   else{PL.bossHp=Math.min(PH_START[pi],PL.bossHp+3);toast('😈 군주가 체력을 3 회복했어요!',1600)}
   save()}
  PL.bossPhase=pi+1;PL.bossHp=PH_START[pi+1];PL.hp=Math.min(maxHp(),PL.hp+2);const bn=rw(40+pi*30);PL.coins+=bn;hud();save(true);sfx('boom');G.shake=.6;
  await say([['sys',`${names[pi]} 돌파! 하트 +2, 보너스 코인 ${bn}!`]])}
 await essayBattle();
}
const CONN=['왜냐하면','때문','따라서','그러므로','그래서','이므로'],OPP=['하지만','그러나','반면','다른 입장','다른 사람','반대로'],END=['결론적으로','판결합니다','판단합니다','판결하겠습니다','판결은'];
function essayScore(text){const E=U1.essay,len=text.replace(/\s/g,'').length;
 const w=E.words.map(k=>text.includes(k)),conn=CONN.filter(k=>text.includes(k)).length,opp=OPP.some(k=>text.includes(k)),end=END.some(k=>text.includes(k));
 const c={len:len>=E.min,w:w.filter(Boolean).length,conn:conn>=2,opp,end};
 const score=Math.round(Math.min(len/(E.min*1.5),1)*20+w.filter(Boolean).length*10+Math.min(conn,2)*10+(opp?15:0)+(end?15:0));
 return{score,c,len,w}}
function essayBattle(){return new Promise(res=>{
 const E=U1.essay,key='ow_essay_'+ROOM+'_'+ME;let txt=ls.get(key)||'';
 modal(`<h2>⚔️ 마지막 3단계 · 판결문</h2><div class="hpb"><u style="width:${bossBar()}%"></u><i>변덕 군주 ${bossBar()}%</i></div><div class="rafts"><b>R</b> ${E.role} · <b>A</b> ${E.aud} · <b>F</b> ${E.form} · <b>T</b> ${E.topic} · <b>S</b> ${E.verb}</div>
 <div class="case">${esc(E.case)}</div><ol class="stp">${E.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
 <textarea id="es" placeholder="판결문을 써 주세요 (${E.min}자 이상)">${esc(txt)}</textarea><div class="chk" id="ck"></div><div class="cnt"><span id="ct"></span><button id="sub" class="y" disabled>판결문 제출 · 60점 이상이면 군주 격파</button></div>`,'dark essay');
 const up=()=>{txt=$('#es').value;ls.set(key,txt);const r=essayScore(txt);$('#ct').textContent=`${r.len}/${E.min}자 · 현재 ${r.score}점`;
  const items=[[E.words[0],r.w[0]],[E.words[1],r.w[1]],[E.words[2],r.w[2]],['이유 연결어 2개 이상 (왜냐하면·따라서 등)',r.c.conn],['다른 입장 고려 (하지만·반면 등)',r.c.opp],['판결 결론 (판결합니다·결론적으로 등)',r.c.end]];
  $('#ck').innerHTML=items.map(([n,o])=>`<i class="${o?'on':''}">${o?'✔':'○'} ${esc(n)}</i>`).join('');$('#sub').disabled=r.len<E.min};
 $('#es').oninput=up;up();
 on('#sub',async()=>{const text=$('#es').value.trim(),r=essayScore(text);modal('');
  if(r.score<60){sfx('bad');loseHeart(2);G.busy=true;
   await say([['sys',`판결문이 약해요! (${r.score}점) 군주의 반격으로 하트 -2. 아래 체크 항목을 채워서 다시 제출해 보세요. 쓴 글은 저장돼 있어요.`]]);
   if(PL.hp<=0){await bossFaint();return}
   return essayBattle().then(res)}
  return bossWin(r,text).then(res)})})}
async function bossWin(r,text){const E=U1.essay,key='ow_essay_'+ROOM+'_'+ME;
  PL.essay={text,len:text.length,t:now(),score:r.score};db.set(P('essays/'+ME),{name:PL.name,text,t:now(),topic:E.topic,score:r.score});
  PL.bossHp=0;PL.boss=1;PL.bossPhase=3;
  await refreshRank();
  const t0=now(),before=Object.entries(S.players).filter(([k,v])=>k!==ME&&v&&v.bt>0&&v.bt<t0).length;
  PL.bossAt=t0;PL.bossOrder=before+1;
  const ls=lsOf(PL),gr=gradeOf(ls),G_=GRADE_RW[gr],ob=ORDER_RW[Math.min(PL.bossOrder,ORDER_RW.length)-1];PL.grade=gr;
  const heartB=PL.hp*20,scB=r.score,total=300+heartB+scB+ob+G_.c;
  PL.coins+=rw(total);addExp(rw(300));PL.bag.potion+=G_.potion;PL.bag.shield+=G_.shield;PL.bossReward=total;save(true);ls_set(key);
  S.players[ME]=Object.assign({},S.players[ME],{name:PL.name,lv:PL.lv,exp:PL.exp,coins:PL.coins,ls,bt:PL.bossAt,bo:PL.bossOrder,gr});
  return ending(r.score,heartB,total,{order:PL.bossOrder,ob,gr,G_,ls});
}
const ls_set=key=>ls.set(key,'');
async function ending(score,heartB,total,X){
 sfx('jackpot');music('field');
 await say([['sys',`「${U1.boss.name}」가 쓰러졌습니다.`],['kk',U1.boss.win],['dodi','판결문은 선생님께 잘 전달됐단다. 정말 수고했어! 🎉']]);
 await refreshRank();S.players[ME]=Object.assign({},S.players[ME],{name:PL.name,lv:PL.lv,exp:PL.exp,coins:PL.coins,ls:X.ls,bt:PL.bossAt,bo:PL.bossOrder,gr:X.gr});
 modal(`<h2>🎉 1단원 클리어!</h2><div class="stat"><div>${portrait('me')}</div><div><b>${esc(PL.name)}</b> · Lv.${PL.lv} ${titleOf()}<br><small>정답 ${PL.right}/${PL.total} · 최고 콤보 ${PL.bestCombo}<br>코인 ${PL.coins} · 꿈송이 ${PL.hid.length}/${U1.HID.length}</small></div></div>
 <div class="qrow"><b>🏆 군주 격파 ${X.order}번째!</b><br><small>기본 300 + 남은 하트 ${heartB} + 판결문 ${score}점 + 격파 순위 ${X.ob} + 학습등급 ${X.gr}(${X.ls}점) ${X.G_.c} = <b>코인 ${total}</b><br>경험치 300${X.G_.potion?' · 포션 +'+X.G_.potion:''}${X.G_.shield?' · 방패 +'+X.G_.shield:''} · 칭호 「도덕 판관」</small></div>${rankHTML()}<p class="small">오답 노트를 복습하면 코인을 더 받아요. 다음 단원은 공사 중입니다. 🚧</p><button id="x" class="big">마을로 돌아가기</button>`,'dark');
 on('#x',()=>{modal('');loadMap('field',8,6);G.busy=false});
}

/* ── 오답 복습 ── */
async function reviewQ(id){G.busy=true;const r=await askQ(id,{title:'📝 오답 노트 복습',noHeart:true,timer:0});
 if(r.ok){delete PL.wrong[id];PL.review++;PL.coins+=rw(20);toast('복습 성공! 코인 +'+rw(20));checkQuests();hud();save()}G.busy=false}

/* ── 상호작용 ── */
async function interact(e){
 if(G.busy)return;
 if(e.t==='npc'){G.busy=true;
  if(e.role==='shop'){await say([['dodi','어서 오렴! 코인으로 필요한 걸 사 가거라.']]);G.busy=false;return openShop()}
  if(e.role==='quest'){G.busy=false;return openQuests()}
  if(e.role==='win'){await say([['kk','1단원 클리어 축하해요! 오답 노트로 복습하고 숨은 꿈송이를 더 찾아봐요!']]);G.busy=false;return}
  const n=['A','B','C'].filter(r=>PL.cleared[r]).length;
  const tip=n===3?'신전의 문이 열렸어요! 마을 북서쪽 신전으로 가요!':n===0?'동쪽 끝, 북쪽 위, 서쪽 왼쪽에 동굴이 있어요. 세 방을 돌며 저울 조각을 모아요!':`저울 조각 ${n}/3! 남은 방도 도전해요!`;
  await say([['kk',tip],['kk','숨은 꿈송이는 수풀 근처에서 반짝여요. 가까이 가면 보일 거예요.']]);G.busy=false;return}
 if(e.t==='sign'){G.busy=true;await say([['sys',U1.signs[e.id]]]);G.busy=false;return}
 if(e.t==='chest')return openChest(e);
 if(e.t==='hid'){if(PL.hid.includes(e.id))return;PL.hid.push(e.id);sfx('jackpot');const c=rw(15);PL.coins+=c;addExp(rw(8));float(`꿈송이 +${c}`,e.x,e.y,'#ffd84d');hud();save();checkQuests();
  if(PL.hid.length===U1.HID.length){G.busy=true;PL.coins+=rw(100);await say([['kk','숨은 꿈송이를 모두 찾았어요! 보너스 코인 100!']]);G.busy=false}return}
 if(e.t==='ped')return pedestal(e);
 if(e.t==='guard')return guardian(e);
 if(e.t==='boss')return bossBattle();
 if(e.t==='gate'){G.busy=true;
  if(!allCleared()){const n=['A','B','C'].filter(r=>PL.cleared[r]).length;await say([['sys',`🏛️ 신전의 문은 굳게 잠겨 있어요. (저울 조각 ${n}/3)`]]);G.busy=false;return}
  sfx('door');await cutscene('cs_run_g','세 개의 조각이 빛나며 신전의 문이 활짝 열립니다.\n저울의 신전 안쪽에서 변덕 군주가 기다리고 있어요!');
  loadMap('boss',10,13);G.busy=false}
}
