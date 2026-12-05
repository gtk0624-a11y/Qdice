/* 도트 탑다운 맵. 같은 폴더에 map1.jpg·map2.jpg·map3.jpg(4:3)를 넣으면 그 그림을 대신 씁니다. */
(function(){
 const W=640,H=480;
 const rnd=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 function make(n){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=rnd(n*77+5);
  const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x|0,y|0,w|0,h|0)};
  const base=[['#6a9a47','#5d8b3e','#79a852'],['#1f3b45','#193139','#28505a'],['#5c5f7a','#52556e','#686b88']][n-1];
  R(0,0,W,H,base[0]);
  for(let i=0;i<2600;i++){const x=r()*W,y=r()*H;R(x,y,4,2,base[1+(i%2)])}
  const path=['#c9a46c','#4b5a73','#7d809a'][n-1],edge=['#a8844f','#35425a','#4a4d66'][n-1];
  const road=(x,y,w,h)=>{R(x-3,y-3,w+6,h+6,edge);R(x,y,w,h,path);for(let i=0;i<w*h/220;i++)R(x+r()*(w-5),y+r()*(h-4),5,3,edge)};
  road(40,226,560,44);road(298,50,44,390);
  if(n===3){for(let x=0;x<W;x+=32)for(let y=0;y<H;y+=32){R(x,y,32,2,'#474a63');R(x+(y/32%2)*16,y,2,32,'#474a63')}}
  const tree=(x,y,gold)=>{R(x-12,y+10,24,6,'#0004');R(x-3,y-2,7,16,'#6b4326');const col=gold?['#e8a91c','#ffd428','#ffe27a']:n===2?['#102a33','#1b4650','#2d6b6b']:['#2f6130','#3f7d3a','#5a9c47'];
   [[-16,-14,32,18],[-11,-24,22,14],[-6,-30,13,9]].forEach((b,i)=>R(x+b[0],y+b[1],b[2],b[3],col[i]));for(let i=0;i<12;i++)R(x-14+r()*28,y-26+r()*26,3,3,col[2])};
  const house=(x,y,roof)=>{R(x-4,y+40,78,8,'#0004');R(x,y+18,70,28,'#d9b98a');R(x+30,y+28,12,18,'#5a3520');R(x+8,y+26,12,10,'#ffe27a');R(x+51,y+26,12,10,'#ffe27a');for(let i=0;i<7;i++)R(x-6+i*5,y+18-i*4,82-i*10,4,i%2?roof:'#7d3a2e')};
  if(n===1){R(540,0,50,H,'#3f74b8');for(let i=0;i<60;i++)R(544+r()*40,r()*H,9,2,'#8fc0f0');R(534,224,62,48,'#8a5a32');for(let x=536;x<596;x+=10)R(x,224,2,48,'#5a3520');
   [[60,80],[170,60],[60,340],[180,350],[420,70],[430,350]].forEach((p,i)=>house(p[0],p[1],i%2?'#a8473a':'#b9862f'));
   R(300,226,40,34,'#8d8f9c');R(306,232,28,22,'#21406e');R(298,208,4,34,'#6b4326');R(338,208,4,34,'#6b4326');R(292,202,56,9,'#a8473a');
   [[385,190],[430,190]].forEach((p,i)=>{R(p[0],p[1],36,22,'#d9b98a');for(let k=0;k<6;k++)R(p[0]+k*6,p[1]-10,6,12,k%2?'#fff':i?'#3f74b8':'#d8483f');R(p[0]+6,p[1]+5,8,6,'#d8483f');R(p[0]+20,p[1]+5,10,6,'#e8c06a')})}
  if(n===2){for(let y=-60;y<=60;y+=4){const w=Math.sqrt(1-(y/64)**2)*92;R(320-w,248+y,w*2,4,'#3aa0d8')}for(let i=0;i<40;i++)R(250+r()*140,200+r()*96,7,2,'#bfeaff');
   [[110,110],[520,100],[100,380],[530,370]].forEach(p=>{R(p[0]-18,p[1]-34,36,54,'#8d8f9c');R(p[0]-13,p[1]-28,26,44,'#a9dcff');R(p[0]-8,p[1]-22,5,24,'#fff')});for(let i=0;i<70;i++)R(r()*W,r()*H,2,2,'#ffe98a')}
  if(n===3){R(0,0,W,34,'#33364e');for(let x=0;x<W;x+=24)R(x,30,14,12,'#33364e');[90,200,440,550].forEach(x=>{R(x,10,4,22,'#6b4326');R(x-3,2,10,10,'#ff9c2c');R(x-1,5,6,6,'#ffe27a')});R(296,0,48,40,'#171a30')}
  const trees=n===3?6:n===2?60:38;
  for(let i=0;i<trees;i++){let x=20+r()*600,y=40+r()*420;const edgeT=x<45||x>595||y<80||y>430;if(n!==2&&!edgeT)continue;if(x>525&&x<600&&n===1)continue;if(Math.abs(y-248)<46||Math.abs(x-320)<46)continue;if(n===2&&Math.hypot(x-320,y-248)<150)continue;tree(x,y,n!==2&&i%3===0)}
  for(let i=0;i<16;i++)tree(i*42+10,478,n===1&&i%4===0);
  return c;
 }
 window.MAPS=[1,2,3].map(n=>{const m={img:make(n)};const i=new Image();i.onload=()=>m.img=i;i.src='map'+n+'.jpg';return m});
})();
