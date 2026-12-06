'use strict';
/* ④ 도트 그림: 타일·몬스터·아이콘은 코드로 그리고, 캐릭터·컷신은 sprites/ 그림을 씁니다 */
const T=16;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const mk=(fn,w=16,h=16)=>{const c=cv(w,h),x=c.getContext('2d');x.imageSmoothingEnabled=false;fn(x);return c};
const F=(x,c,a,b,w=1,h=1)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
const lcg=s=>()=>((s=(s*1664525+1013904223)>>>0)/4294967296);

/* ── 지형 타일 ── */
function grassBase(x,seed,base='#5fbf68'){const r=lcg(seed);F(x,base,0,0,16,16);
 for(let i=0;i<8;i++)F(x,'#52ad5d',r()*15|0,r()*15|0);for(let i=0;i<5;i++)F(x,'#80dc89',r()*15|0,r()*15|0);
 for(let i=0;i<2;i++){const a=r()*14|0,b=r()*13|0;F(x,'#4aa356',a,b,1,2);F(x,'#4aa356',a+1,b+1,1,1)}}
const TILES={};
TILES.grass=[1,2,3,4].map(s=>mk(x=>grassBase(x,s)));
TILES.tall=[1,2].map(s=>mk(x=>{const r=lcg(s*7);F(x,'#3d9948',0,0,16,16);
 for(let a=0;a<16;a+=2){const h=5+(r()*6|0);F(x,'#2b7a39',a,16-h,1,h);F(x,'#56b861',a+1,17-h,1,h-1);F(x,'#aaf2a3',a,16-h,1,1)}}));
TILES.path=[1,2].map(s=>mk(x=>{const r=lcg(s*11);F(x,'#e5c88f',0,0,16,16);for(let i=0;i<9;i++)F(x,'#d3b078',r()*15|0,r()*15|0,1,1);for(let i=0;i<5;i++)F(x,'#f2e0b2',r()*15|0,r()*15|0,2,1)}));
TILES.water=[0,1].map(f=>mk(x=>{F(x,'#3f9be0',0,0,16,16);F(x,'#58b0f0',0,((f*8)+3)%16,16,2);F(x,'#58b0f0',0,((f*8)+11)%16,16,2);
 for(let i=0;i<4;i++)F(x,'#a8dcff',(i*5+f*3)%15,(i*4+2+f*2)%15,3,1)}));
TILES.tree=mk(x=>{grassBase(x,5);F(x,'#7a4b25',6,11,4,5);F(x,'#5e3818',6,11,1,5);
 for(let y=0;y<14;y++)for(let xx=0;xx<16;xx++){const dx=xx-7.5,dy=y-6.5,d=dx*dx/42+dy*dy/38;if(d<=1){let c='#2f8f48';if(dx+dy<-3)c='#55c06d';else if(dx+dy>4)c='#237a3b';if(d>.78)c='#1f6b36';F(x,c,xx,y)}}
 F(x,'#86e496',4,2,2,1);F(x,'#86e496',3,3,1,1)});
TILES.bush=mk(x=>{grassBase(x,9);for(let y=3;y<15;y++)for(let xx=1;xx<15;xx++){const dx=xx-7.5,dy=y-9.5,d=dx*dx/42+dy*dy/30;if(d<=1){let c='#37a257';if(dx+dy<-2)c='#5fcb7b';if(d>.8)c='#24803f';F(x,c,xx,y)}}
 F(x,'#ff8aa8',5,8);F(x,'#ffd84d',10,10);F(x,'#ff8aa8',8,12);F(x,'#fff',6,6)});
TILES.flower=[1,2].map(s=>mk(x=>{grassBase(x,20+s);const r=lcg(s*5);const cols=['#ff8aa8','#ffd84d','#fff','#b69cff'];for(let i=0;i<4;i++){const a=2+(r()*11|0),b=2+(r()*11|0),c=cols[i%4];F(x,c,a,b);F(x,c,a-1,b);F(x,c,a+1,b);F(x,c,a,b-1);F(x,c,a,b+1);F(x,'#ffec9a',a,b)}}));
TILES.fence=mk(x=>{grassBase(x,31);F(x,'#a9743c',0,5,16,2);F(x,'#a9743c',0,10,16,2);F(x,'#7c5226',0,7,16,1);F(x,'#7c5226',0,12,16,1);F(x,'#8d5d2e',1,3,3,12);F(x,'#8d5d2e',12,3,3,12);F(x,'#b8844a',1,3,1,12);F(x,'#b8844a',12,3,1,12)});
const roof=(base,dark,hi)=>mk(x=>{F(x,base,0,0,16,16);for(let y=0;y<16;y+=4){F(x,dark,0,y+3,16,1);for(let a=(y/4%2)*4;a<16;a+=8)F(x,dark,a,y,1,4)}F(x,hi,0,0,16,1)});
TILES.roofR=roof('#d9534f','#a93a37','#f08a86');TILES.roofB=roof('#4f7fd9','#3a5fa8','#8fb2f0');
TILES.wall=mk(x=>{F(x,'#f5e8c7',0,0,16,16);for(let y=3;y<16;y+=4)F(x,'#e2cf9f',0,y,16,1);for(let y=0;y<16;y+=4)for(let a=(y/4%2)*4+2;a<16;a+=8)F(x,'#e2cf9f',a,y,1,4);F(x,'#c9b27a',0,15,16,1)});
TILES.wallWin=mk(x=>{TILES.wall&&x.drawImage(TILES.wall,0,0);F(x,'#7c5226',3,2,10,10);F(x,'#8fd3ff',4,3,8,8);F(x,'#fff',5,4,2,2);F(x,'#6fb7e8',8,7,3,3);F(x,'#7c5226',7,3,2,8);F(x,'#7c5226',4,7,8,1)});
TILES.door=mk(x=>{x.drawImage(TILES.wall,0,0);F(x,'#5e3818',3,1,10,15);F(x,'#8a5a2e',4,2,8,14);F(x,'#a9743c',4,2,3,14);F(x,'#ffd84d',10,9,2,2)});
TILES.stone=[1,2].map(s=>mk(x=>{const r=lcg(s*3);F(x,'#a7a4c2',0,0,16,16);F(x,'#8d8aab',0,0,16,1);F(x,'#8d8aab',0,8,16,1);F(x,'#8d8aab',0,0,1,8);F(x,'#8d8aab',8,8,1,8);for(let i=0;i<6;i++)F(x,'#b9b6d4',r()*15|0,r()*15|0)}));
TILES.temple=mk(x=>{F(x,'#9a97b8',0,0,16,16);for(let y=3;y<16;y+=4)F(x,'#7c799c',0,y,16,1);for(let y=0;y<16;y+=4)for(let a=(y/4%2)*4+2;a<16;a+=8)F(x,'#7c799c',a,y,1,4);F(x,'#c1bfdc',0,0,16,1)});
TILES.templeTop=mk(x=>{F(x,'#5b5878',0,0,16,16);F(x,'#6d6a8e',0,0,16,3);for(let a=0;a<16;a+=4)F(x,'#4a4766',a,6,2,10);F(x,'#f2c230',0,13,16,1)});
TILES.gateL=mk(x=>{x.drawImage(TILES.temple,0,0);F(x,'#3a2566',2,1,12,15);F(x,'#5b3a8c',3,2,10,14);F(x,'#7a52b8',3,2,3,14);F(x,'#f2c230',3,6,10,1);F(x,'#f2c230',3,11,10,1);F(x,'#f2c230',7,2,2,14);F(x,'#ff4d6d',6,8,4,4);F(x,'#ffb3c0',7,9,1,1)});
TILES.gateO=[0,1].map(f=>mk(x=>{x.drawImage(TILES.temple,0,0);F(x,'#1a1030',2,1,12,15);F(x,f?'#ffe27a':'#ffd84d',4,3,8,13);F(x,'#fff6c9',6,5,4,11);F(x,'#f2c230',2,1,1,15);F(x,'#f2c230',13,1,1,15)}));
const cave=(col)=>mk(x=>{grassBase(x,41);for(let y=1;y<16;y++)for(let xx=0;xx<16;xx++){const dx=xx-7.5,dy=y-15,d=dx*dx/56+dy*dy/200;if(d<=1){let c='#7a7791';if(dx+dy*.5<-4)c='#9c99b4';if(d>.85)c='#55526d';F(x,c,xx,y)}}
 F(x,'#14121f',4,7,8,9);F(x,'#241f3a',5,8,6,8);F(x,'#0b0a14',6,10,4,6);F(x,col,6,3,4,2);F(x,'#fff',7,3,2,1);F(x,col,2,13);F(x,col,13,13)});
TILES.caveA=cave('#5aa8ff');TILES.caveB=cave('#ff7bb5');TILES.caveC=cave('#62e08a');
TILES.floor=[1,2,3].map(s=>mk(x=>{const r=lcg(s*13);F(x,'#3a3359',0,0,16,16);F(x,'#2f2a4a',0,0,16,1);F(x,'#2f2a4a',0,0,1,16);F(x,'#453d6a',1,1,14,1);for(let i=0;i<3;i++)F(x,'#4b4373',r()*14|0,r()*14|0,2,1)}));
TILES.carpet=mk(x=>{F(x,'#5b2a6e',0,0,16,16);F(x,'#7a3b92',1,1,14,14);F(x,'#f2c230',0,0,16,1);F(x,'#f2c230',0,15,16,1);F(x,'#a35bc0',6,6,4,4)});
TILES.dwall=mk(x=>{F(x,'#1d1833',0,0,16,16);for(let y=3;y<16;y+=4)F(x,'#2e2750',0,y,16,1);for(let y=0;y<16;y+=4)for(let a=(y/4%2)*4+2;a<16;a+=8)F(x,'#2e2750',a,y,1,4);F(x,'#0f0c1d',0,15,16,1)});
TILES.dwallTop=mk(x=>{F(x,'#2a2348',0,0,16,16);F(x,'#3d3466',0,0,16,3);F(x,'#16122b',0,13,16,3)});
TILES.torch=[0,1].map(f=>mk(x=>{x.drawImage(TILES.dwall,0,0);F(x,'#6b4a2a',7,8,2,6);F(x,'#ff7a1a',6,4,4,4);F(x,'#ffd84d',7,3+f,2,4);F(x,'#fff3b0',7,5,1,2)}));
TILES.pillar=mk(x=>{x.drawImage(TILES.floor[0],0,0);F(x,'#6e6a8f',3,2,10,13);F(x,'#8f8bb3',4,2,4,13);F(x,'#55527a',11,2,2,13);F(x,'#a5a1c9',2,1,12,2);F(x,'#55527a',2,13,12,2)});
TILES.barrier=[0,1].map(f=>mk(x=>{x.drawImage(TILES.floor[1],0,0);for(let y=0;y<16;y++){const o=(y+f*2)%4;F(x,y%2?'#c78bff':'#8f5be0',o,y,12,1)}F(x,'#e8c8ff',0,0,1,16);F(x,'#e8c8ff',15,0,1,16)}));
TILES.exit=[0,1].map(f=>mk(x=>{x.drawImage(TILES.floor[0],0,0);F(x,'#7ad7ff',2,2,12,12);F(x,'#bfeaff',4+f,4,8-f*2,8);F(x,'#fff',6,6,4,4)}));
TILES.warp=TILES.exit;

/* 타일 문자 → [그림 이름, 막힘 여부] */
const TILE_DEF={
 '.':['grass',0],',':['tall',0],'=':['path',0],'~':['water',1],'#':['tree',1],'b':['bush',1],'f':['flower',0],'F':['fence',1],
 'r':['roofR',1],'R':['roofB',1],'w':['wall',1],'v':['wallWin',1],'D':['door',1],'s':['stone',0],
 't':['temple',1],'u':['templeTop',1],'G':['gate',1],'A':['caveA',0],'B':['caveB',0],'C':['caveC',0],
 '_':['floor',0],'X':['barrier',1],'W':['dwall',1],'V':['dwallTop',1],'L':['torch',1],'o':['pillar',1],'E':['exit',0],'p':['carpet',0],
};
/* 칸 그리기: 변형·애니메이션 프레임 선택 */
function tileImg(ch,x,y,tick,flags){
 const d=TILE_DEF[ch];if(!d)return TILES.grass[0];let t=TILES[d[0]];
 if(d[0]==='gate')t=flags&&flags.gateOpen?TILES.gateO[(tick/300|0)%2]:TILES.gateL;
 else if(Array.isArray(t)){const h=(x*7+y*13)&15;t=['water','torch','barrier','exit'].includes(d[0])?t[(tick/(d[0]==='water'?420:260)|0)%2]:t[h%t.length]}
 return t;
}

/* ── 아이콘 (글자 그림 → 도트) ── */
function sprFrom(rows,pal,scale=1){const w=rows[0].length,h=rows.length;
 return mk(x=>{rows.forEach((row,j)=>{if(row.length!==w)throw new Error('도트 줄 길이 오류: '+row);[...row].forEach((ch,i)=>{if(pal[ch])F(x,pal[ch],i,j)})})},w,h)}
const URL_OF=c=>c.toDataURL();
const ICONP={k:'#2b1b3d',R:'#ff4d6d',W:'#fff',Y:'#ffd84d',O:'#e0a21c',G:'#f2c230',B:'#5aa8ff',n:'#8a5a2e',C:'#62e08a',D:'#2fa86a'};
const ICONROWS={
 heart:["..kk...kk..",".kRRk.kRRk.","kRWRRkRRRRk","kRRRRRRRRRk","kRRRRRRRRRk",".kRRRRRRRk.","..kRRRRRk..","...kRRRk...","....kRk....",".....k....."],
 coin:["..kkkkkk..",".kYYYYYYk.","kYWWYYYYOk","kYWYYYYYOk","kYYYYYYYOk","kYYYYYYYOk","kYYYYYYOOk",".kYYYYOOk.","..kOOOOk..","...kkkk..."],
 scale:["............",".....kk.....","....kGGk....","kkkkkGGkkkkk","kGGGGGGGGGGk","kk..kGGk..kk","kB..kGGk..Bk","kBB.kGGk.BBk","kBBBkGGkBBBk",".kkk.kk.kkk.",".....kk.....","...kGGGGk..."],
 lens:["...kkkkk....","..kBBBBBk...",".kBWWBBBBk..","kBWBBBBBBBk.","kBWBBBBBBBk.","kBBBBBBBBBk.","kBBBBBBBBBk.",".kBBBBBBBkk.","..kBBBBBkGk.","...kkkkk.kGk",".........kGk","..........k."],
 sword:["..........kk",".........kWk","........kWWk",".......kWWk.","......kWWk..","..k..kWWk...","..kkkWWk....","...kGGk.....","..kGGkk.....",".kGGk.kk....",".kkk........","............"],
 potion:["....kkkk....","....knnk....","....kWWk....","....kWWk....","...kWWWWk...","..kWRRRRWk..",".kWRRRRRRWk.",".kRRRWRRRRk.",".kRRRRRRRRk.",".kRRRRRRRRk.","..kRRRRRRk..","...kkkkkk..."],
 bulb:["...kkkkkk...","..kYYYYYYk..",".kYYWWYYYYk.",".kYWYYYYYYk.",".kYYYYYYYYk.",".kYYYYYYYYk.","..kYYYYYYk..","...kYYYYk...","...kGGGGk...","...kkkkkk...","....kGGk....",".....kk....."],
 shield:["..kkkkkkkk..",".kBBBBBBBBk.","kBWWBBBBBBBk","kBWBBGGBBBBk","kBBBBGGBBBBk","kBBGGGGGGBBk",".kBBBGGBBBk.",".kBBBGGBBBk.","..kBBBBBBk..","...kBBBBk...","....kBBk....",".....kk....."],
 shard:[".....kk.....","....kWWk....","...kWWCCk...","..kWCCCCCk..",".kWCCCCCCCk.","kCCCCCDDCCCk",".kCCCCDDCCk.","..kCCCDDCk..","...kCCDDk...","....kCDk....",".....kk....."],
};
const ICON={};
for(const k in ICONROWS)ICON[k]=URL_OF(sprFrom(ICONROWS[k],ICONP));
ICON.heartE=URL_OF(sprFrom(ICONROWS.heart,Object.assign({},ICONP,{R:'#4a4660',W:'#6a6688'})));
ICON.shardA=URL_OF(sprFrom(ICONROWS.shard,Object.assign({},ICONP,{C:'#5aa8ff',D:'#2f6fd0'})));
ICON.shardB=URL_OF(sprFrom(ICONROWS.shard,Object.assign({},ICONP,{C:'#ff7bb5',D:'#d0407f'})));
ICON.shardC=URL_OF(sprFrom(ICONROWS.shard,Object.assign({},ICONP,{C:'#62e08a',D:'#2fa86a'})));
ICON.shardOff=URL_OF(sprFrom(ICONROWS.shard,Object.assign({},ICONP,{C:'#4a4660',D:'#38354d',W:'#5c5878'})));
ICON.scaleOff=URL_OF(sprFrom(ICONROWS.scale,Object.assign({},ICONP,{G:'#4a4660',B:'#38354d'})));
ICON.lensOff=URL_OF(sprFrom(ICONROWS.lens,Object.assign({},ICONP,{B:'#38354d',W:'#4a4660',G:'#4a4660'})));
ICON.swordOff=URL_OF(sprFrom(ICONROWS.sword,Object.assign({},ICONP,{W:'#4a4660',G:'#38354d'})));

/* ── 물체 (투명 배경) ── */
const OBJ={};
OBJ.chest=mk(x=>{F(x,'#2b1b3d',2,5,12,10);F(x,'#a0622d',3,6,10,8);F(x,'#c0813f',3,6,10,3);F(x,'#f2c230',7,6,2,8);F(x,'#ffe27a',7,9,2,2);F(x,'#6e3f18',3,13,10,1)});
OBJ.chestOpen=mk(x=>{F(x,'#2b1b3d',2,7,12,8);F(x,'#a0622d',3,8,10,6);F(x,'#ffd84d',4,8,8,3);F(x,'#fff3b0',6,8,2,1);F(x,'#2b1b3d',2,2,12,5);F(x,'#c0813f',3,3,10,3)});
OBJ.sign=mk(x=>{F(x,'#7c5226',7,8,2,7);F(x,'#2b1b3d',2,2,12,7);F(x,'#c9965a',3,3,10,5);F(x,'#8d5d2e',4,5,8,1)});
const pedImg=(col,on)=>mk(x=>{F(x,'#2b1b3d',3,10,10,5);F(x,'#8b86a8',4,11,8,3);F(x,'#a9a4c4',5,9,6,3);F(x,'#6e6a8f',6,6,4,4);
 for(let y=0;y<8;y++)for(let xx=0;xx<8;xx++){const dx=xx-3.5,dy=y-3.5;if(dx*dx+dy*dy<=12){F(x,on?col:'#5b5870',4+xx,0+y)}}F(x,on?'#fff':'#7a7790',5,1,2,1)});
OBJ.ped={A:[pedImg('#5aa8ff',0),pedImg('#5aa8ff',1)],B:[pedImg('#ff7bb5',0),pedImg('#ff7bb5',1)],C:[pedImg('#62e08a',0),pedImg('#62e08a',1)],X:[pedImg('#ffd84d',0),pedImg('#ffd84d',1)]};

/* ── 몬스터 (16×16 → 필요하면 2배) ── */
function blob(x,cx,cy,rx,ry,fill,out,shade,hi){for(let y=0;y<16;y++)for(let a=0;a<16;a++){const dx=(a-cx)/rx,dy=(y-cy)/ry;if(dx*dx+dy*dy<=1){const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>{const ex=(a+i-cx)/rx,ey=(y+j-cy)/ry;return ex*ex+ey*ey>1});
 F(x,edge?out:(dx+dy>.9&&shade?shade:(dx+dy<-.9&&hi?hi:fill)),a,y)}}}
const eye=(x,a,b,c='#fff')=>{F(x,c,a,b,2,2);F(x,'#2b1b3d',a+1,b+1,1,1)};
const MON={
 slime:()=>mk(x=>{blob(x,8,10,6.6,4.8,'#ffcf4a','#2b1b3d','#e0a21c','#fff0a0');eye(x,5,8);eye(x,9,8);F(x,'#2b1b3d',5,7,2,1);F(x,'#2b1b3d',10,7,2,1);F(x,'#e8453c',7,12,3,1);F(x,'#fff',7,11,1,1)}),
 goblin:()=>mk(x=>{F(x,'#5b3a1e',5,12,6,3);F(x,'#2b1b3d',5,15,2,1);F(x,'#2b1b3d',9,15,2,1);blob(x,8,8,5.5,5,'#6fcf5f','#2b1b3d','#4fa845','#a8ee98');
  F(x,'#6fcf5f',1,6,3,3);F(x,'#2b1b3d',0,6,1,3);F(x,'#6fcf5f',12,6,3,3);F(x,'#2b1b3d',15,6,1,3);F(x,'#fff36e',5,7,2,2);F(x,'#fff36e',9,7,2,2);F(x,'#2b1b3d',6,8);F(x,'#2b1b3d',10,8);F(x,'#2b1b3d',4,6,3,1);F(x,'#2b1b3d',9,6,3,1);F(x,'#fff',6,11,1,2);F(x,'#fff',9,11,1,2);F(x,'#2b1b3d',6,11,4,1)}),
 bat:()=>mk(x=>{for(let i=0;i<6;i++){F(x,'#6b3fb0',1+i,4+(i>>1),1,5+(i>>1));F(x,'#6b3fb0',14-i,4+(i>>1),1,5+(i>>1))}F(x,'#2b1b3d',0,6,1,5);F(x,'#2b1b3d',15,6,1,5);blob(x,8,9,3.6,4.2,'#9a6bd9','#2b1b3d','#7a4fb5','#c6a4f2');
  F(x,'#9a6bd9',5,3,2,3);F(x,'#9a6bd9',9,3,2,3);F(x,'#2b1b3d',5,2,1,1);F(x,'#2b1b3d',10,2,1,1);F(x,'#ff5d5d',6,8,1,2);F(x,'#ff5d5d',9,8,1,2);F(x,'#fff',7,12);F(x,'#fff',9,12)}),
 golem:()=>mk(x=>{F(x,'#2b1b3d',1,6,3,7);F(x,'#2b1b3d',12,6,3,7);F(x,'#8b93aa',2,7,1,5);F(x,'#8b93aa',13,7,1,5);F(x,'#2b1b3d',3,2,10,13);F(x,'#a1a9bf',4,3,8,11);F(x,'#c6cde0',4,3,8,2);F(x,'#7c849c',4,12,8,2);
  F(x,'#ff4d4d',5,6,2,2);F(x,'#ff4d4d',9,6,2,2);F(x,'#fff',5,6);F(x,'#fff',9,6);F(x,'#2b1b3d',6,10,4,1);F(x,'#6b7390',7,3);F(x,'#6b7390',5,12);F(x,'#2b1b3d',4,15,3,1);F(x,'#2b1b3d',9,15,3,1)}),
};
const crown=(x,a,b,s=1)=>{F(x,'#2b1b3d',a,b+2*s,10*s,3*s);F(x,'#ffd84d',a+s,b+3*s,8*s,2*s);for(const i of [0,4,8]){F(x,'#2b1b3d',a+i*s,b,2*s,3*s);F(x,'#ffd84d',a+i*s,b+s,2*s,2*s)}F(x,'#ff4d6d',a+4*s,b+3*s,2*s,s)};
const BIG={};   // 수호자·보스(32×32)
function big(kind,aura){const base=MON[kind]();return mk(x=>{x.drawImage(base,0,0,16,16,0,2,32,30);crown(x,11,0,1);
  if(aura){x.globalAlpha=.9;F(x,aura,0,30,32,2);x.globalAlpha=1}},32,32)}
const BOSSIMG=mk(x=>{ // 변덕 군주: 흔들리는 저울을 든 큰 보라 괴물
 const b=cv(16,16),bx=b.getContext('2d');blob(bx,8,9,7,6,'#8a4fd0','#2b1b3d','#6633a8','#b98af0');
 F(bx,'#ffe27a',3,3,1,2);F(bx,'#ffe27a',12,3,1,2);F(bx,'#ff4d6d',4,8,3,3);F(bx,'#fff',4,8);F(bx,'#fff36e',10,7,3,3);F(bx,'#2b1b3d',11,8);F(bx,'#2b1b3d',4,10,2,1);F(bx,'#2b1b3d',5,7,3,1);F(bx,'#2b1b3d',10,6,3,1);
 F(bx,'#2b1b3d',4,13,8,1);F(bx,'#fff',5,13);F(bx,'#fff',7,13);F(bx,'#fff',9,13);F(bx,'#fff',11,13);
 x.drawImage(b,0,0,16,16,2,6,44,44);crown(x,14,0,2);
 F(x,'#2b1b3d',0,2,10,2);F(x,'#f2c230',0,3,10,1);F(x,'#5aa8ff',0,5,4,3);F(x,'#ff7bb5',38,0,8,2)},48,50);
for(const k of ['slime','goblin','bat','golem'])BIG[k]=big(k,'#ffd84d33');

/* ── 그림 파일(캐릭터·컷신) 불러오기 ── */
const SP={};
const SPRITE_FILES=['dodi_m','kk_m','av_girl_m','teacherF_m','av_boy_m','av_hood_m','av_vest_m','dodi_p','kk_p','av_girl_p','teacherF_p','av_boy_p','av_hood_p','av_vest_p','cs_music','cs_class','cs_run_g','cs_run_b','cs_study','title_bg'];
function loadSprites(){return Promise.all(SPRITE_FILES.map(n=>new Promise(ok=>{const i=new Image();i.onload=()=>{SP[n]=i;ok()};i.onerror=()=>ok();i.src='sprites/'+n+'.png?v=1'})))}
const AVATARS=[['boy','남학생','av_boy'],['girl','여학생 점퍼','av_girl'],['hood','여학생 후디','av_hood'],['vest','여학생 조끼','av_vest']];
const avKey=id=>(AVATARS.find(a=>a[0]===id)||AVATARS[0])[2];
const pic=(n,h,cls='')=>SP[n]?`<img class="px ${cls}" src="${SP[n].src}" style="height:${h}em" alt="">`:'';
