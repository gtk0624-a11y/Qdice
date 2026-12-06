'use strict';
/* ⑨ 시작·불러오기·교사 이벤트 */
async function refreshRank(){const v=await db.get(P('rank'));S.players=v||{};return S.players}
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
/* 터치 조이스틱·A 버튼 */
(function(){const pad=$('#pad'),knob=pad.firstElementChild;let id=null,cx=0,cy=0;
 const setDir=(x,y)=>{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),r=pad.clientWidth/2;let k=Math.min(d,r*.5);const nx=d?dx/d*k:0,ny=d?dy/d*k:0;knob.style.transform=`translate(${nx}px,${ny}px)`;
  ['up','down','left','right'].forEach(n=>setHeld(n,false));if(d>r*.22){const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');setHeld(dir,true)}};
 pad.addEventListener('pointerdown',e=>{id=e.pointerId;pad.setPointerCapture(id);const b=pad.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;setDir(e.clientX,e.clientY);e.preventDefault()});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===id)setDir(e.clientX,e.clientY)});
 const up=e=>{if(e.pointerId!==id)return;id=null;knob.style.transform='';['up','down','left','right'].forEach(n=>setHeld(n,false))};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
 $('#act').addEventListener('pointerdown',e=>{e.preventDefault();pressA()});
 $('#stage').addEventListener('pointerdown',e=>{if(window._dlgNext&&e.target.closest('#dlg'))return});
})();
boot();
