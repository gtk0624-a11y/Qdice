'use strict';
/* ⑥ 월드: 플레이어 상태 · 이동 · 몬스터 · 그리기 */
const VW=320,VH=240,STEP=.13;
let PL=null,ME=null;
let CFG={bet:true,timer:15,heart:5};
const S={players:{}};
const G={mode:'boot',id:'',grid:[],ents:[],tick:0,dir:'down',fx:0,fy:0,mv:0,held:null,keys:[],cam:{x:0,y:0},floats:[],shake:0,busy:false,grace:0,combo:0,banner:'',bannerT:0,seen:new Set(),dbl:0,storm:0,lastQ:'',lastSave:0};
const DIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const cvs=$('#cv'),ctx=cvs.getContext('2d');ctx.imageSmoothingEnabled=false;

/* ── 플레이어 ── */
function newPlayer(info){return{name:info.name,av:info.av,hp:CFG.heart||5,coins:30,exp:0,lv:1,cleared:{},items:{},bag:{potion:1,hint:1,shield:0},mast:{},pity:0,tmap:null,hid:[],chests:[],ped:{},kills:0,right:0,total:0,bestCombo:0,wrong:{},review:0,qdone:{},boss:0,bossPhase:0,essay:null,map:'field',x:17,y:24,t:0,joined:Date.now()}}
const maxHp=()=>(CFG.heart||5)+(PL&&PL.items.scale?1:0);
const lvOf=exp=>{let l=0;U1.LV.forEach((v,i)=>{if(exp>=v)l=i});return l+1};
const titleOf=()=>U1.TITLES[Math.min(PL.lv,U1.TITLES.length)-1];
const allCleared=()=>!!(PL.cleared.A&&PL.cleared.B&&PL.cleared.C);
const qOf=id=>U1.Q[id];
function fixPlayer(){const d=newPlayer({name:PL.name,av:PL.av});for(const k in d)if(PL[k]===undefined)PL[k]=d[k];PL.bag=Object.assign({potion:0,hint:0,shield:0},PL.bag);PL.hid=PL.hid||[];PL.mast=PL.mast||{};PL.chests=PL.chests||[];PL.wrong=PL.wrong||{};PL.ped=PL.ped||{};PL.items=PL.items||{};PL.cleared=PL.cleared||{}}

/* 학습점수: 정답률·연속 정답·판결문·남은 하트·오답 복습·개념 도감 (몬스터 사냥 횟수는 점수에 넣지 않음) */
const GRADE_MIN={S:1000,A:800,B:600};
function lsOf(p){const tot=p.total||0,acc=tot?(p.right||0)/tot:0;
 return Math.round(acc*400*Math.min(1,tot/20))+Math.min(p.bestCombo||0,15)*10+(p.essay?(p.essay.score||0)*3:0)+(p.boss?(p.hp||0)*20:0)+Math.min(p.review||0,10)*15+Math.min(Object.keys(p.mast||{}).length,30)*8}
const gradeOf=v=>v>=GRADE_MIN.S?'S':v>=GRADE_MIN.A?'A':v>=GRADE_MIN.B?'B':'C';
let saveT;
function save(immediate){if(!PL||!ME)return;PL.t=now();clearTimeout(saveT);if(immediate)return flush();saveT=setTimeout(flush,700)}
function flush(){if(!PL||!ME)return;const pub=Object.assign({},PL,{essay:PL.essay?{len:PL.essay.len||(PL.essay.text||'').length,t:PL.essay.t,score:PL.essay.score||0}:null});db.set(P('players/'+ME),pub);db.set(P('rank/'+ME),{name:PL.name,lv:PL.lv,exp:PL.exp,coins:PL.coins,ls:lsOf(PL),bt:PL.bossAt||0,bo:PL.bossOrder||0,gr:PL.grade||''})}
setInterval(()=>{if(PL&&ME&&Date.now()-G.lastSave>15000){G.lastSave=Date.now();flush()}},3000);

/* 코인·경험치·하트 */
function addCoins(n){PL.coins=Math.max(0,PL.coins+n);hud();save()}
function addExp(n){PL.exp+=n;const nl=lvOf(PL.exp);if(nl>PL.lv){PL.lv=nl;PL.hp=maxHp();PL.coins+=20;sfx('level');banner('LEVEL UP! '+titleOf());float('LEVEL UP!',PL.x,PL.y,'#ffd84d')}hud();save()}
function loseHeart(n=1){PL.hp=Math.max(0,PL.hp-n);sfx('heart');G.shake=.35;buzz(80);hud();save()}
function healHeart(n){PL.hp=Math.min(maxHp(),PL.hp+n);sfx('heal');hud();save()}
function banner(t){G.banner=t;G.bannerT=2.2}
function float(text,tx,ty,color='#fff'){G.floats.push({text,x:tx*T+8,y:ty*T-4,t:0,color})}

/* ── 지도 불러오기 ── */
function mon(m,id){const [kind,lv,x,y,r]=m;return{t:'mon',id,kind,lv,x,y,hx:x,hy:y,r,fx:x,fy:y,mv:0,cd:rand(.3,1),dead:0,back:0}}
const pedId=(id,i)=>id+'p'+i;
const allLit=R=>U1.peds[R].every((_,i)=>PL.ped[pedId('d'+R,i)]);
function openBarrier(){for(let x=9;x<=11;x++)G.grid[3][x]='_'}
function loadMap(id,x,y){
 G.id=id;const M=U1.MAPS[id];G.grid=M.rows.map(r=>r.split(''));G.ents=[];
 if(id==='field'){
  U1.NPCS.forEach(([k,nx,ny,role])=>G.ents.push({t:'npc',k,x:nx,y:ny,role}));
  U1.SIGNS.forEach(([sx,sy,sid])=>G.ents.push({t:'sign',x:sx,y:sy,id:sid}));
  U1.FIELD_CHESTS.forEach(([cx,cy],i)=>{const cid='fc'+i;if(!PL.chests.includes(cid))G.ents.push({t:'chest',x:cx,y:cy,id:cid})});
  U1.HID.forEach(([hx,hy],i)=>G.ents.push({t:'hid',x:hx,y:hy,id:'h'+i}));
  U1.FIELD_MONS.forEach((m,i)=>G.ents.push(mon(m,'fm'+i)));
 }else if(M.room){const R=M.room;
  U1.peds[R].forEach((p,i)=>G.ents.push({t:'ped',x:p.x,y:p.y,id:pedId(id,i),room:R,q:p.q,lit:!!PL.ped[pedId(id,i)]}));
  U1.ROOM_MONS[R].forEach((m,i)=>G.ents.push(mon(m,id+'m'+i)));
  const c=U1.ROOM_CHEST[R],cid=id+'c';if(!PL.chests.includes(cid))G.ents.push({t:'chest',x:c[0],y:c[1],id:cid});
  if(allLit(R)){openBarrier();if(!PL.cleared[R])G.ents.push({t:'guard',x:10,y:1,room:R})}
 }else if(M.boss){
  if(!PL.boss)G.ents.push({t:'boss',x:10,y:5});else G.ents.push({t:'npc',k:'kk',x:10,y:6,role:'win'});
 }
 PL.map=id;PL.x=x;PL.y=y;G.fx=x;G.fy=y;G.mv=0;G.grace=1.6;
 music(M.music);banner(M.name);hud();save();
}
const tileAt=(x,y)=>G.grid[y]&&G.grid[y][x];
const entAt=(x,y)=>G.ents.find(e=>e.t!=='mon'&&e.x===x&&e.y===y);
const monAt=(x,y)=>G.ents.find(e=>e.t==='mon'&&!e.dead&&e.x===x&&e.y===y);
function solid(x,y){const c=tileAt(x,y);if(c===undefined)return true;if(TILE_DEF[c][1])return true;const e=entAt(x,y);return !!e}
function isOccupied(x,y,self){return solid(x,y)||G.ents.some(e=>e!==self&&e.t==='mon'&&!e.dead&&e.x===x&&e.y===y)||(PL.x===x&&PL.y===y)}

/* ── 돌발 이벤트: 황금 슬라임 · 보물 지도 ── */
function randSpot(minD=8){if(G.id!=='field')return null;for(let n=0;n<300;n++){const x=ri(1,G.grid[0].length-2),y=ri(1,G.grid.length-2),c=tileAt(x,y);
  if(c===undefined||TILE_DEF[c][1]||TILE_DEF[c][0]==='water'||['A','B','C','E','G'].includes(c))continue;
  if(G.ents.some(e=>e.x===x&&e.y===y)||Math.abs(x-PL.x)+Math.abs(y-PL.y)<minD)continue;return[x,y]}return null}
function spawnGold(){if(G.ents.some(e=>e.gold))return;const p=randSpot(10);if(!p)return;
 const m=mon(['slime',3,p[0],p[1],99],'gold'+now());m.gold=1;m.expire=Date.now()+40000;G.ents.push(m);sfx('warn');banner('✨ 황금 슬라임 출현!');toast('✨ 황금 슬라임이 나타났어요! 40초 안에 잡으면 대박!',3500)}
function placeTreasure(){if(PL.tmap)return;const p=randSpot(12);if(!p)return;PL.tmap={x:p[0],y:p[1]};save();sfx('jackpot');toast('🗺 보물 지도를 얻었어요! 화면 아래 화살표를 따라가 보세요.',4000)}
const treasureTxt=()=>{if(!PL.tmap||G.id!=='field')return '';const dx=PL.tmap.x-PL.x,dy=PL.tmap.y-PL.y,d=Math.abs(dx)+Math.abs(dy);return `보물 ${d}칸 ${dy<-1?'↑':dy>1?'↓':''}${dx<-1?'←':dx>1?'→':''}`}
/* ── 입력 ── */
const KEYMAP={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const d=KEYMAP[e.key];if(d){e.preventDefault();G.keys=G.keys.filter(k=>k!==d);G.keys.push(d);G.held=d}
 else if([' ','Enter','e','E','z','Z'].includes(e.key)){e.preventDefault();pressA()}});
addEventListener('keyup',e=>{const d=KEYMAP[e.key];if(d){G.keys=G.keys.filter(k=>k!==d);G.held=G.keys[G.keys.length-1]||null}});
function setHeld(d,down){G.keys=G.keys.filter(k=>k!==d);if(down)G.keys.push(d);G.held=G.keys[G.keys.length-1]||null}
function pressA(){
 if(window._dlgNext&&window._dlgNext())return;
 if(G.mode!=='world'||G.busy||G.mv>0)return;
 const [dx,dy]=DIR[G.dir],nx=PL.x+dx,ny=PL.y+dy;
 const m=monAt(nx,ny);if(m)return startMonBattle(m);
 const e=entAt(nx,ny);if(e)return interact(e);
 if(tileAt(nx,ny)==='G')return interact({t:'gate',x:nx,y:ny});
}

/* ── 이동 ── */
function tryMove(d){
 G.dir=d;const [dx,dy]=DIR[d],nx=PL.x+dx,ny=PL.y+dy;
 const m=monAt(nx,ny);if(m)return startMonBattle(m);
 const e=entAt(nx,ny);if(e){if(e.t==='chest'||e.t==='hid')return interact(e);return}
 if(tileAt(nx,ny)==='G')return;
 if(solid(nx,ny))return;
 G.fx=PL.x;G.fy=PL.y;PL.x=nx;PL.y=ny;G.mv=STEP;if((PL.x+PL.y)%2)sfx('step');
}
function arrive(){
 const ch=tileAt(PL.x,PL.y);
 if(G.id==='field'){const dr=U1.DOORS[PL.x+','+PL.y];if(dr)return enterRoom(dr.to)}
 else if(ch==='E'){leaveRoom();return}
 if(G.id==='field'&&PL.tmap&&PL.tmap.x===PL.x&&PL.tmap.y===PL.y&&!G.busy)return treasure();
 const m=monAt(PL.x,PL.y);if(m&&G.grace<=0)startMonBattle(m);
 save();
}
async function enterRoom(to){
 G.busy=true;const R=U1.MAPS[to].room,rm=U1.rooms[R];sfx('door');
 if(!PL.qdone['in'+R]){PL.qdone['in'+R]=1;await cutscene(rm.cs,`【${rm.name}】\n${rm.intro}`)}
 loadMap(to,U1.MAPS[to].spawn[0],U1.MAPS[to].spawn[1]);G.busy=false;
}
function leaveRoom(){G.busy=true;sfx('door');const to=G.id,b=U1.BACK[to];loadMap('field',b[0],b[1]);G.busy=false}

/* ── 몬스터 움직임 ── */
function updateMons(dt){
 for(const m of G.ents){if(m.t!=='mon')continue;
  if(m.gold){if(Date.now()>m.expire){m.dead=1;m.back=Infinity;toast('✨ 황금 슬라임이 사라졌어요…',2000);continue}
   if(m.mv>0){m.mv=Math.max(0,m.mv-dt);continue}m.cd-=dt;if(m.cd>0)continue;m.cd=.32;
   const ds=shuffle(['up','down','left','right']).map(d=>{const [dx,dy]=DIR[d],nx=m.x+dx,ny=m.y+dy;return[d,nx,ny,Math.abs(nx-PL.x)+Math.abs(ny-PL.y)]}).sort((a,b)=>b[3]-a[3]);
   for(const [d,nx,ny] of ds){if(isOccupied(nx,ny,m)||TILE_DEF[tileAt(nx,ny)||'#'][0]==='water'||['A','B','C','E','G'].includes(tileAt(nx,ny)))continue;m.fx=m.x;m.fy=m.y;m.x=nx;m.y=ny;m.mv=STEP*1.5;break}continue}
  if(m.dead){if(Date.now()>m.back){m.dead=0;m.x=m.hx;m.y=m.hy;m.fx=m.x;m.fy=m.y;m.mv=0}continue}
  if(m.mv>0){m.mv=Math.max(0,m.mv-dt);if(m.mv===0&&m.x===PL.x&&m.y===PL.y&&G.grace<=0&&!G.busy)startMonBattle(m);continue}
  m.cd-=dt;if(m.cd>0)continue;m.cd=rand(.45,.85)-(m.lv>=3?.15:0);
  const dxp=PL.x-m.x,dyp=PL.y-m.y,dist=Math.abs(dxp)+Math.abs(dyp);
  const chase=dist<=(G.storm>now()?7:G.id==='field'?3:4)&&G.grace<=0&&(G.id!=='field'||m.lv>=2||G.storm>now());
  let dirs=['up','down','left','right'];
  if(chase){const pri=Math.abs(dxp)>Math.abs(dyp)?[dxp>0?'right':'left',dyp>0?'down':'up']:[dyp>0?'down':'up',dxp>0?'right':'left'];dirs=pri.concat(shuffle(dirs))}
  else dirs=shuffle(dirs);
  for(const d of dirs){const [dx,dy]=DIR[d],nx=m.x+dx,ny=m.y+dy;
   if(!chase&&(Math.abs(nx-m.hx)>m.r||Math.abs(ny-m.hy)>m.r))continue;
   if(nx===PL.x&&ny===PL.y){if(G.grace<=0&&!G.busy){m.fx=m.x;m.fy=m.y;m.x=nx;m.y=ny;m.mv=STEP*1.4}break}
   if(isOccupied(nx,ny,m)||TILE_DEF[tileAt(nx,ny)||'#'][0]==='water')continue;
   // 입구·출구 칸은 밟지 않음
   const tc=tileAt(nx,ny);if(['A','B','C','E','G'].includes(tc))continue;
   m.fx=m.x;m.fy=m.y;m.x=nx;m.y=ny;m.mv=STEP*1.6;break}
 }
}

/* ── 갱신 ── */
let last=performance.now();
function frame(t){
 const dt=Math.min(.05,(t-last)/1000);last=t;G.tick=t;
 if(G.mode==='world'&&PL){
  G.grace=Math.max(0,G.grace-dt);G.bannerT=Math.max(0,G.bannerT-dt);G.shake=Math.max(0,G.shake-dt);
  if(!G.busy){
   if(G.mv>0){G.mv=Math.max(0,G.mv-dt);if(G.mv===0)arrive()}
   else if(G.held)tryMove(G.held);
   updateMons(dt);
   if(G.id==='field'){if(!G.nextGold)G.nextGold=Date.now()+25000;if(Date.now()>G.nextGold){G.nextGold=Date.now()+rand(60000,90000);spawnGold()}}
  }
 }
 if(PL&&G.mode!=='boot')draw(dt);
 requestAnimationFrame(frame);
}

/* ── 그리기 ── */
const sprCache={};
function monSprite(m){return sprCache[m.kind]||(sprCache[m.kind]=MON[m.kind]())}
function drawShadow(cx,cy,w=10){ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(cx,cy,w/2,2.6,0,0,6.3);ctx.fill()}
function lerpPos(x,y,fx,fy,mv){const k=mv>0?mv/STEP:0;return[(x+(fx-x)*k)*T,(y+(fy-y)*k)*T]}
function draw(dt){
 const W_=G.grid[0].length*T,H_=G.grid.length*T;
 const [px,py]=lerpPos(PL.x,PL.y,G.fx,G.fy,G.mv);
 let cx=px+8-VW/2,cy=py+8-VH/2;cx=W_<=VW?-(VW-W_)/2:clamp(cx,0,W_-VW);cy=H_<=VH?-(VH-H_)/2:clamp(cy,0,H_-VH);
 if(G.shake>0){cx+=(Math.random()-.5)*4;cy+=(Math.random()-.5)*4}
 cx=Math.round(cx);cy=Math.round(cy);
 ctx.fillStyle=G.id==='field'?'#2d6a3c':'#0d0a1a';ctx.fillRect(0,0,VW,VH);
 const x0=Math.max(0,Math.floor(cx/T)),x1=Math.min(G.grid[0].length-1,Math.ceil((cx+VW)/T)),y0=Math.max(0,Math.floor(cy/T)),y1=Math.min(G.grid.length-1,Math.ceil((cy+VH)/T));
 const fl={gateOpen:allCleared()};
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)ctx.drawImage(tileImg(G.grid[y][x],x,y,G.tick,fl),x*T-cx,y*T-cy);
 // 물체·몬스터·플레이어를 아래쪽부터 겹쳐 그림
 const list=[];
 for(const e of G.ents){if(e.t==='mon'){if(e.dead)continue;const [mx,my]=lerpPos(e.x,e.y,e.fx,e.fy,e.mv);list.push({y:my,f:()=>{const s=monSprite(e),bob=Math.sin(G.tick/180+e.x*3)*1.2;drawShadow(mx-cx+8,my-cy+14,10);ctx.drawImage(s,Math.round(mx-cx),Math.round(my-cy-1+bob));
   if(e.gold){const t=G.tick/120;ctx.fillStyle='rgba(255,216,77,.35)';ctx.beginPath();ctx.ellipse(mx-cx+8,my-cy+9,11,9,0,0,6.3);ctx.fill();ctx.fillStyle='#fff6a8';for(let i=0;i<4;i++)ctx.fillRect(mx-cx+8+Math.cos(t+i*1.6)*11,my-cy+8+Math.sin(t+i*1.6)*9,2,2)}
   if(e.lv>1&&!e.gold){ctx.fillStyle='#ffd84d';for(let i=0;i<e.lv;i++)ctx.fillRect(mx-cx+3+i*4,my-cy-3,3,2)}}})}
  else list.push({y:e.y*T,f:()=>drawEnt(e,cx,cy)})}
 list.push({y:py+.5,f:()=>{const av=SP[avKey(PL.av)+'_m'];if(!av)return;const bob=G.mv>0?Math.abs(Math.sin(G.mv/STEP*3.14))*-2:Math.sin(G.tick/400)*.5;drawShadow(px-cx+8,py-cy+15,12);
   ctx.save();if(G.dir==='left'||(G.dir==='right'&&false)){}ctx.drawImage(av,Math.round(px-cx+8-av.width/2),Math.round(py-cy+16-av.height+bob+1));ctx.restore()}});
 list.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
 // 글자(떠오르는 숫자)
 ctx.font='8px Galmuri11,sans-serif';ctx.textAlign='center';
 for(const f of G.floats){f.t+=dt;ctx.globalAlpha=clamp(1.2-f.t,0,1);ctx.fillStyle='#000';ctx.fillText(f.text,f.x-cx+1,f.y-cy-f.t*14+1);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x-cx,f.y-cy-f.t*14);ctx.globalAlpha=1}
 G.floats=G.floats.filter(f=>f.t<1.2);
 // 어둠(방 안)·위험(하트 1)
 if(G.id!=='field'){const g=ctx.createRadialGradient(px-cx+8,py-cy+8,40,px-cx+8,py-cy+8,150);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(5,3,15,.62)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH)}
 if(PL.hp<=1&&PL.hp>0){const a=.12+.1*Math.sin(G.tick/200);const g=ctx.createRadialGradient(VW/2,VH/2,90,VW/2,VH/2,200);g.addColorStop(0,'rgba(255,0,40,0)');g.addColorStop(1,`rgba(255,0,40,${a+.25})`);ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH)}
 // 말 걸기 안내(A)
 if(!G.busy&&G.mv===0){const [fx,fy]=DIR[G.dir],ex=PL.x+fx,ey=PL.y+fy,fe=entAt(ex,ey),isG=tileAt(ex,ey)==='G';if((fe&&fe.t!=='chest'&&fe.t!=='hid')||isG){const bx=ex*T-cx+8,by=ey*T-cy-(fe&&(fe.t==='npc')?16:2);ctx.fillStyle='#fff';ctx.fillRect(bx-7,by-12,14,11);ctx.fillStyle='#2b1b3d';ctx.font='9px Galmuri11,sans-serif';ctx.textAlign='center';ctx.fillText('A',bx,by-3);ctx.fillStyle='#fff';ctx.fillRect(bx-1,by-1,2,2)}}
 // 보물 표시
 if(PL.tmap&&G.id==='field'){const tx=PL.tmap.x*T-cx,ty=PL.tmap.y*T-cy;if(tx>-16&&tx<VW&&ty>-16&&ty<VH){const a=.6+.4*Math.sin(G.tick/180);ctx.globalAlpha=a;ctx.fillStyle='#ff4d4d';ctx.fillRect(tx+3,ty+3,2,10);ctx.fillRect(tx+11,ty+3,2,10);ctx.fillRect(tx+5,ty+5,2,6);ctx.fillRect(tx+9,ty+5,2,6);ctx.fillRect(tx+7,ty+7,2,2);ctx.globalAlpha=1}
  ctx.fillStyle='rgba(15,10,40,.75)';ctx.fillRect(100,VH-18,120,14);ctx.fillStyle='#ffd84d';ctx.font='9px Galmuri11,sans-serif';ctx.textAlign='center';ctx.fillText('🗺 '+treasureTxt(),160,VH-8)}
 // 지도 이름 배너
 if(G.bannerT>0){ctx.globalAlpha=Math.min(1,G.bannerT);ctx.fillStyle='rgba(15,10,40,.75)';ctx.fillRect(60,16,200,22);ctx.strokeStyle='#ffd84d';ctx.strokeRect(60.5,16.5,199,21);ctx.fillStyle='#fff';ctx.font='10px Galmuri11,sans-serif';ctx.fillText(G.banner,160,31);ctx.globalAlpha=1}
}
function drawEnt(e,cx,cy){
 const x=e.x*T-cx,y=e.y*T-cy;
 if(e.t==='npc'){const s=SP[e.k+'_m'];if(!s)return;drawShadow(x+8,y+15,12);ctx.drawImage(s,Math.round(x+8-s.width/2),Math.round(y+16-s.height+Math.sin(G.tick/500+e.x)*.8))}
 else if(e.t==='sign')ctx.drawImage(OBJ.sign,x,y);
 else if(e.t==='chest')ctx.drawImage(OBJ.chest,x,y);
 else if(e.t==='ped'){const k=U1.MAPS[G.id].room;ctx.drawImage(OBJ.ped[k][e.lit?1:0],x,y-1+(e.lit?Math.sin(G.tick/300)*1:0))}
 else if(e.t==='hid'){const found=PL.hid.includes(e.id);if(found){ctx.drawImage(SP.kk_m,x+1,y+1,13,15)}else if(Math.abs(PL.x-e.x)+Math.abs(PL.y-e.y)<=4&&Math.sin(G.tick/120+e.x)>0){ctx.fillStyle='#fff';ctx.fillRect(x+7,y+1,2,2);ctx.fillRect(x+6,y+2,4,0);ctx.fillRect(x+4,y+8,1,1)}}
 else if(e.t==='guard'){const s=BIG[U1.guards[e.room].kind],bob=Math.sin(G.tick/250)*2;drawShadow(x+8,y+15,26);ctx.drawImage(s,x-8,y-16+bob)}
 else if(e.t==='boss'){const bob=Math.sin(G.tick/220)*2;drawShadow(x+8,y+15,40);ctx.drawImage(BOSSIMG,x-16,y-34+bob)}
}
requestAnimationFrame(frame);
