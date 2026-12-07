'use strict';
/* ⑦ 화면: 크기 맞춤 · HUD · 대화 · 컷신 · 메뉴 · 상점 · 퀘스트 · 로그인 */
const stageEl=$('#stage');
function fit(){const w=innerWidth,h=innerHeight;
 if(MODE==='teacher'){stageEl.classList.add('tv');stageEl.style.width=w+'px';stageEl.style.height=h+'px';stageEl.style.fontSize=clamp(w/70,13,19)+'px';return}
 const touch=matchMedia('(pointer:coarse)').matches||qs.get('pad')==='1';document.body.classList.toggle('touch',touch);
 if(h>w*1.15){ // 세로 화면: 위에 게임, 아래에 조작·문제 공간
  const sh=Math.min(h,w*1.75);stageEl.style.width=w+'px';stageEl.style.height=sh+'px';stageEl.style.fontSize=clamp(w/24,12,22)+'px';cvs.style.cssText=`position:absolute;left:0;top:0;width:${w}px;height:${w*.75}px`;return}
 const sw=Math.min(w,h*4/3);stageEl.style.width=sw+'px';stageEl.style.height=sw*3/4+'px';stageEl.style.fontSize=sw/40+'px';cvs.style.cssText=''}
addEventListener('resize',fit);fit();

/* HUD */
let hudSig='';
function hud(){
 if(!PL||MODE==='teacher')return;
 const mh=maxHp(),need=U1.LV[PL.lv],base=U1.LV[PL.lv-1],pct=need?clamp(Math.round((PL.exp-base)/(need-base)*100),0,100):100;
 const hearts=Array.from({length:mh},(_,i)=>`<img class="px h" src="${i<PL.hp?ICON.heart:ICON.heartE}" alt="">`).join('');
 const sh=['A','B','C'].map(r=>`<img class="px" src="${PL.cleared[r]?ICON['shard'+r]:ICON.shardOff}" alt="">`).join('');
 const html=`<div class="hl"><div class="hearts${PL.hp<=1?' low':''}">${hearts}</div><div class="cn"><img class="px" src="${ICON.coin}" alt=""><b>${PL.coins}</b></div><div class="lv">Lv.${PL.lv} ${titleOf()}<i class="bar"><u style="width:${pct}%"></u></i></div></div>
 <div class="hr"><div class="sh">${sh}</div><div class="bt2"><button id="bm" aria-label="메뉴">☰</button><button id="bs" aria-label="소리">${MUTE?'🔇':'🔊'}</button></div></div>${G.combo>=2?`<div class="combo">🔥 COMBO ×${G.combo}</div>`:''}`;
 if(html===hudSig)return;hudSig=html;$('#hud').innerHTML=html;
 $('#bm').onclick=()=>{if(!G.busy&&G.mode==='world')openMenu()};$('#bs').onclick=()=>{setMute(!MUTE);hudSig='';hud()};
}

/* 대화 상자 (탭하거나 A 버튼으로 넘김) */
function portrait(who){const k=who==='me'?avKey(PL.av):who;return SP[k+'_p']?`<img class="px por" src="${SP[k+'_p'].src}" alt="">`:''}
const NAMES={kk:'꿈송이',dodi:'도디쌤',teacherF:'게시판 지기',me:'나',sys:''};
function say(lines){return new Promise(res=>{
 const el=$('#dlg'),wasBusy=G.busy;G.busy=true;let i=0,pos=0,txt='',timer;
 const draw=()=>{const [who,t]=lines[i];el.querySelector('.tx').textContent=txt.slice(0,pos)};
 const show=()=>{const [who,t]=lines[i];txt=t;pos=0;el.className='on';
  el.innerHTML=`${who==='sys'?'':portrait(who)}<div class="bx">${who==='sys'?'':`<b class="nm">${esc(who==='me'?PL.name:NAMES[who]||'')}</b>`}<div class="tx"></div><i class="nx">▼</i></div>`;
  clearInterval(timer);timer=setInterval(()=>{pos+=2;draw();if(pos>=txt.length)clearInterval(timer)},26);draw()};
 const next=()=>{if(pos<txt.length){pos=txt.length;clearInterval(timer);draw();return true}i++;sfx('pick');if(i>=lines.length){clearInterval(timer);el.className='';el.innerHTML='';window._dlgNext=null;G.busy=wasBusy;res();return true}show();return true};
 window._dlgNext=next;el.onclick=e=>{e.stopPropagation();next()};show()})}
function ask(who,text,choices){return new Promise(res=>{
 const el=$('#dlg'),wasBusy=G.busy;G.busy=true;window._dlgNext=null;el.className='on';
 el.innerHTML=`${portrait(who)}<div class="bx"><b class="nm">${esc(NAMES[who]||'')}</b><div class="tx">${esc(text)}</div><div class="ch">${choices.map((c,i)=>`<button data-i="${i}">${esc(c)}</button>`).join('')}</div></div>`;el.onclick=null;
 on('.ch button',b=>{el.className='';el.innerHTML='';G.busy=wasBusy;sfx('pick');res(+b.dataset.i)},el)})}
/* 그림 컷신 */
function cutscene(img,text){return new Promise(res=>{const wasBusy=G.busy;G.busy=true;
 modal(`<div class="cs">${SP[img]?`<img class="px csimg" src="${SP[img].src}" alt="">`:''}<div class="cst"><div class="tx">${esc(text).replace(/\n/g,'<br>')}</div><button id="go">계속 ▶</button></div></div>`,'dark');
 on('#go',()=>{modal('');G.busy=wasBusy;sfx('pick');res()})})}

/* 상점 */
function openShop(){
 G.busy=true;
 const rows=U1.SHOP.map(it=>`<div class="shop"><img class="px" src="${ICON[it.icon]}" alt=""><div><b>${it.name}</b><br><small>${it.desc}</small></div><button class="y" data-b="${it.id}" ${PL.coins<it.cost?'disabled':''}><img class="px" src="${ICON.coin}" alt=""> ${it.cost}</button></div>`).join('');
 modal(`<h2>꿈결 상점</h2><p class="small">내 코인 <b>${PL.coins}</b> · 포션 ${PL.bag.potion} · 힌트 ${PL.bag.hint} · 방패 ${PL.bag.shield}</p>${rows}<button id="x" class="w">닫기</button>`,'dark');
 on('[data-b]',b=>{const it=U1.SHOP.find(s=>s.id===b.dataset.b);if(PL.coins<it.cost)return;PL.coins-=it.cost;sfx('coin');
  if(it.id==='roulette'){hud();save();modal('');spinRoulette().then(()=>{G.busy=false;openShop()});return}
  PL.bag[it.id]++;hud();save();openShop()});
 on('#x',()=>{modal('');G.busy=false})}
/* 퀘스트 */
const questVal=k=>k==='kills'?PL.kills:k==='hid'?PL.hid.length:k==='combo'?PL.bestCombo:PL.review;
function checkQuests(){for(const q of U1.quests){const key='q:'+q.id;if(PL.qdone[key])continue;if(questVal(q.key)>=q.need){PL.qdone[key]=1;const r=q.reward;
  if(r.coins)PL.coins+=r.coins;for(const k of ['potion','hint','shield'])if(r[k])PL.bag[k]+=r[k];
  sfx('jackpot');toast(`🎉 퀘스트 완료! 「${q.name}」 보상을 받았어요.`,3600);hud();save()}}}
function questHTML(){return rewardInfo()+U1.quests.map(q=>{const v=Math.min(questVal(q.key),q.need),done=PL.qdone['q:'+q.id];
 const rw=Object.entries(q.reward).map(([k,n])=>({coins:'코인',potion:'포션',hint:'힌트',shield:'방패'}[k])+' '+n).join(' · ');
 return `<div class="qrow${done?' done':''}"><b>${done?'✅':'📌'} ${q.name}</b> <small>${q.desc} (${v}/${q.need})</small><br><small>보상: ${rw}</small></div>`}).join('')}
function openQuests(){G.busy=true;modal(`<h2>📜 퀘스트 게시판</h2>${questHTML()}<button id="x" class="w">닫기</button>`,'dark');on('#x',()=>{modal('');G.busy=false})}

/* 랭킹 */
function rankRows(n=5){const arr=Object.entries(S.players).filter(([k,v])=>v&&v.name).map(([k,v])=>[k,v]);arr.sort((a,b)=>(b[1].exp||0)-(a[1].exp||0)||(b[1].coins||0)-(a[1].coins||0));
 const me=arr.findIndex(([k])=>k===ME);
 return {top:arr.slice(0,n),me:me+1,total:arr.length}}
function bossBoard(){const arr=Object.entries(S.players).filter(([k,v])=>v&&v.bt>0);if(!arr.length)return '<div class="qrow"><b>⚔️ 변덕 군주 격파</b><br><small>아직 아무도 격파하지 못했어요. 첫 번째 주인공이 되어 보세요!</small></div>';
 const byLs=[...arr].sort((a,b)=>(b[1].ls||0)-(a[1].ls||0)),byT=[...arr].sort((a,b)=>a[1].bt-b[1].bt),row=(k,t)=>`<div class="rk${k===ME?' me':''}">${t}</div>`;
 return `<div class="qrow"><b>🏆 배움왕 (학습점수)</b>${byLs.slice(0,5).map(([k,v],i)=>row(k,`<b>${i+1}</b> ${esc(v.name)} <small>${v.ls||0}점 · ${v.gr||''}등급</small>`)).join('')}</div><div class="qrow"><b>⚔️ 군주 격파 순서</b>${byT.slice(0,5).map(([k,v],i)=>row(k,`<b>${i+1}</b> ${esc(v.name)} <small>${v.gr||''}등급</small>`)).join('')}</div>`}
function rankHTML(){const r=rankRows(5);return `<p class="small">우리 반 ${r.total}명 중 내 순위 <b>${r.me||'-'}위</b> (경험치 순)</p>`+r.top.map(([k,v],i)=>`<div class="rk${k===ME?' me':''}"><b>${i+1}</b> ${esc(v.name)} <small>Lv.${v.lv||1} · ${v.exp||0}EXP · ${v.coins||0}코인</small></div>`).join('')+bossBoard()}

/* 메뉴 */
let menuTab='bag';
function openMenu(tab,fresh){
 menuTab=tab||menuTab;G.busy=true;
 if(menuTab==='rank'&&!fresh)refreshRank().then(()=>{if(menuTab==='rank'&&$('#modal').classList.contains('on'))openMenu('rank',true)});
 const tabs=[['bag','가방'],['wrong','오답노트'],['quest','퀘스트'],['rank','랭킹'],['set','설정']];
 let body='';
 if(menuTab==='bag'){
  const I=[['scale','정의의 저울',U1.rooms.A.perk],['lens','헤아림의 렌즈',U1.rooms.B.perk],['sword','이유의 검',U1.rooms.C.perk]];
  body=`<div class="stat"><div>${portrait('me')}</div><div><b>${esc(PL.name)}</b> · Lv.${PL.lv} ${titleOf()}<br><small>정답 ${PL.right}/${PL.total} · 최고 콤보 ${PL.bestCombo} · 몬스터 ${PL.kills}마리<br>숨은 꿈송이 ${PL.hid.length}/${U1.HID.length} · 오답 노트 ${Object.keys(PL.wrong).length}개</small></div></div>
  <div class="items">${I.map(([k,n,p])=>`<div class="${PL.items[k]?'':'off'}"><img class="px" src="${PL.items[k]?ICON[k]:ICON[k+'Off']}" alt=""><br><b>${n}</b><br><small>${PL.items[k]?p:'아직 없음'}</small></div>`).join('')}</div>
  <div class="bag"><span><img class="px" src="${ICON.potion}" alt=""> 포션 ${PL.bag.potion} <button class="s y" id="usep" ${PL.bag.potion&&PL.hp<maxHp()?'':'disabled'}>하트 +2</button></span><span><img class="px" src="${ICON.bulb}" alt=""> 힌트 ${PL.bag.hint}</span><span><img class="px" src="${ICON.shield}" alt=""> 방패 ${PL.bag.shield}</span></div>`}
 else if(menuTab==='wrong'){
  const ids=Object.keys(PL.wrong);
  body=ids.length?`<p class="small">틀린 문제를 다시 풀어 맞히면 <b>코인 +20</b>을 받고 노트에서 지워져요. (하트는 깎이지 않아요)</p>`+ids.map(id=>`<div class="wr"><span>${esc((qOf(id).q||'').slice(0,46))}…</span><button class="s y" data-r="${id}">다시 풀기</button></div>`).join(''):'<p>🎉 오답 노트가 비어 있어요!</p>'}
 else if(menuTab==='quest')body=questHTML();
 else if(menuTab==='rank')body=rankHTML();
 else body=`<div class="setrow"><button id="sm" class="${MUTE?'w':'y'}">${MUTE?'🔇 소리 꺼짐':'🔊 소리 켜짐'}</button></div><div class="setrow"><button id="sw" class="w">다른 캐릭터로 시작하기</button></div><p class="small">교사 화면에서 학급 진행 상황을 볼 수 있어요.<br>© 김정환 · M.A.D.T (Moral And Digital Teacher)</p>`;
 modal(`<div class="tabs">${tabs.map(([k,n])=>`<button class="${k===menuTab?'y':'w'} s" data-t="${k}">${n}</button>`).join('')}</div><div class="mbody">${body}</div><button id="x" class="w">닫기 (게임으로)</button>`,'dark menu');
 on('[data-t]',b=>openMenu(b.dataset.t));on('#x',()=>{modal('');G.busy=false});
 on('#usep',()=>{if(PL.bag.potion&&PL.hp<maxHp()){PL.bag.potion--;healHeart(2);openMenu()}});
 on('[data-r]',b=>{modal('');reviewQ(b.dataset.r).then(()=>openMenu('wrong'))});
 on('#sm',()=>{setMute(!MUTE);hud();openMenu()});
 on('#sw',()=>{ls.set('ow_me_'+ROOM,'');ls.set('ow_pid_'+ROOM,'');location.href='?room='+ROOM});
}

/* 시작 화면 */
const TITLE_HTML=()=>`<div class="ttl"><small>${esc(U1.sub)}</small><h1>${U1.title}</h1></div>`;
const FOOT='<div class="small">© 김정환 · M.A.D.T (Moral And Digital Teacher)</div>';
function joinScreen(){
 let av='boy';
 const av_html=AVATARS.map(([id,nm,k])=>`<button class="pick${id===av?' on':''}" data-av="${id}"><img class="px" src="${SP[k+'_p']?SP[k+'_p'].src:''}" alt="${nm}"><small>${nm}</small></button>`).join('');
 modal(`${TITLE_HTML()}<div class="row avs">${av_html}</div>
  ${ROOM?`<b class="rc">방 코드 ${ROOM}</b>`:'<input id="code" maxlength="6" placeholder="방 코드" autocapitalize="characters">'}
  <input id="nick" maxlength="8" placeholder="번호와 별명 (예: 7번콩)"><button id="go" class="big">▶ 모험 시작</button>
  <div class="row"><button class="w s" id="solo">혼자 맛보기</button><button class="w s" id="tc">교사 화면</button></div>${FOOT}`,'title');
 $('#modal .box').style.backgroundImage=`linear-gradient(#0d0a1ae6,#0d0a1ae6),url(${SP.title_bg?SP.title_bg.src:''})`;
 on('[data-av]',b=>{av=b.dataset.av;document.querySelectorAll('[data-av]').forEach(x=>x.classList.toggle('on',x===b));sfx('pick')});
 on('#solo',()=>location.href='?mode=solo');on('#tc',()=>location.href='?mode=teacher');
 on('#go',()=>{const code=ROOM||(($('#code')||{}).value||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,''),n=$('#nick').value.trim();
  if(MODE!=='solo'&&code.length<3)return toast('방 코드를 확인해 주세요.');if(!n)return toast('번호와 별명을 적어 주세요.');
  ROOM=MODE==='solo'?'SOLO':code;ME=ls.get('ow_pid_'+ROOM)||'p'+uid();ls.set('ow_pid_'+ROOM,ME);ls.set('ow_me_'+ROOM,JSON.stringify({name:n,av}));
  if(MODE!=='solo')history.replaceState(0,'','?room='+ROOM+(qs.get('demo')?'&demo=1':''));
  startGame({name:n,av})})}
