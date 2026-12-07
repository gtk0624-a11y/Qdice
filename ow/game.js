'use strict';
/* ⑨ 시작·불러오기·교사 이벤트 */
async function refreshRank(){const v=await db.get(P('rank')),old=S.players||{};S.players=v||{};
 if(PL&&G.mode==='world'&&Object.keys(old).length)for(const k in S.players){const n=S.players[k];if(k!==ME&&n&&n.bt&&!(old[k]&&old[k].bt)){toast(`⚔️ ${n.name} 님이 변덕 군주를 ${n.bo}번째로 격파했어요!`,4000);sfx('warn')}}
 return S.players}
async function startGame(info){
 G.mode='loading';modal('<h2>불러오는 중…</h2><p class="small">잠시만 기다려 주세요.</p>','dark');
 const cfg=await Promise.race([db.get(P('cfg')),sleep(3500).then(()=>null)]);if(cfg)Object.assign(CFG,cfg);
 const rec=await Promise.race([db.get(P('players/'+ME)),sleep(4000).then(()=>null)]);
 const isNew=!rec;PL=rec?rec:newPlayer(info);PL.name=info.name;PL.av=info.av;fixPlayer();
 refreshRank();setInterval(refreshRank,25000);
 db.on(P('cfg'),v=>{if(v)Object.assign(CFG,v)});
 db.on(P('event'),ev=>{if(G.mode!=='world'||!ev||!ev.id||ev.id===G.lastEv)return;G.lastEv=ev.id;if(ev.until&&ev.until<now())return;
  if(ev.type==='bonus'){const k='ev'+ev.id;if(!PL.qdone[k]){PL.qdone[k]=1;PL.coins+=ev.amount||50;hud();save();sfx('jackpot');toast(`🎁 선생님의 보너스! 코인 +${ev.amount||50}`,4000)}}
  else if(ev.type==='double'){G.dbl=ev.until;sfx('level');toast('⚡ 더블 코인 이벤트! 지금 얻는 보상이 2배!',4000)}
  else if(ev.type==='storm'){G.storm=ev.until;G.ents.forEach(e=>{if(e.t==='mon'&&e.dead){e.dead=0;e.x=e.hx;e.y=e.hy;e.mv=0}});sfx('warn');toast('🌪️ 몬스터 폭풍! 몬스터가 몰려와요!',4000)}
  else if(ev.type==='msg'){toast('📢 '+ev.text,6000)}});
 modal('');G.mode='world';music('field');
 loadMap(U1.MAPS[PL.map]?PL.map:'field',PL.x,PL.y);
 if(solid(PL.x,PL.y)||tileAt(PL.x,PL.y)==='E')loadMap('field',17,24);
 if(PL.map==='boss'&&PL.boss)loadMap('field',8,6);
 hud();save(true);
 if(isNew){G.busy=true;await say(U1.intro.map(([w,t])=>[w,t]));G.busy=false}
}
async function boot(){
 await Promise.all([initDB(),loadSprites(),document.fonts&&document.fonts.ready?document.fonts.ready.catch(()=>0):0]);
 if(MODE==='teacher')return teacherStart();
 if(MODE==='solo'){ROOM='SOLO';ME='solo';return joinScreen()}
 const saved=ROOM&&ls.get('ow_me_'+ROOM),pid=ROOM&&ls.get('ow_pid_'+ROOM);
 if(saved&&pid){ME=pid;try{const info=JSON.parse(saved);modal(`${TITLE_HTML()}<p>${esc(info.name)} 님, 이어서 할까요?</p><button id="go" class="big">▶ 이어하기</button><button id="nw" class="w s">다른 캐릭터로</button>${FOOT}`,'title');
  on('#go',()=>startGame(info));on('#nw',()=>{ls.set('ow_me_'+ROOM,'');ls.set('ow_pid_'+ROOM,'');joinScreen()});return}catch(e){}}
 joinScreen();
}
/* 터치 조이스틱: 화면 어디든 누르면 그 자리에서 시작(플로팅), 조금만 밀어도 반응 */
(function(){const pad=$('#pad'),knob=pad.firstElementChild,st=$('#stage');let id=null,ox=0,oy=0,dir=null;
 const dirs=['up','down','left','right'];
 const set=d=>{if(d===dir)return;dir=d;dirs.forEach(n=>setHeld(n,false));if(d)setHeld(d,true)};
 const move=(x,y)=>{const dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy),r=pad.clientWidth/2,k=Math.min(d,r*.6);knob.style.transform=d?`translate(${dx/d*k}px,${dy/d*k}px)`:'';
  if(d<8){set(null);return}
  let nd;if(Math.abs(dx)>Math.abs(dy)*1.15)nd=dx>0?'right':'left';else if(Math.abs(dy)>Math.abs(dx)*1.15)nd=dy>0?'down':'up';else nd=dir&&((dir==='left'||dir==='right')===(Math.abs(dx)>=Math.abs(dy)))?dir:(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  set(nd)};
 const free=e=>{if(e.pointerType==='mouse')return false;if(G.mode!=='world'||G.busy)return false;const t=e.target;return !t.closest('button,#modal.on,#dlg.on,#act,#hud button')};
 st.addEventListener('pointerdown',e=>{if(id!==null||!free(e))return;id=e.pointerId;const b=st.getBoundingClientRect();ox=e.clientX;oy=e.clientY;
  pad.style.left=(ox-b.left-pad.offsetWidth/2)+'px';pad.style.bottom='auto';pad.style.top=(oy-b.top-pad.offsetHeight/2)+'px';pad.classList.add('float');try{st.setPointerCapture(id)}catch(_){}move(e.clientX,e.clientY);e.preventDefault()});
 st.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e.clientX,e.clientY)});
 const up=e=>{if(e.pointerId!==id)return;id=null;set(null);knob.style.transform='';pad.classList.remove('float');pad.style.cssText=''};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 $('#act').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();pressA()});
 // 마우스(PC)는 키보드가 기본
})();
boot();
