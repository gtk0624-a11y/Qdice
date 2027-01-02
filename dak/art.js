/* 그림. dak/img/이름.webp(3D 그림)를 먼저 쓰고, 파일이 없거나 못 불러오면 아래 도트 그림을 씁니다
   (이름: chicken pig tree stump hunter wolf rabbit grass corn water sun axe fish house)
   배경: img/bg1~bg4.webp (장 번호 순서). 사상가 초상: img/t_영문이름.webp (THINKER 표) */
(function(){
 const PAL={k:'#241a14',w:'#ffffff',y:'#ffd428',o:'#f08a24',r:'#e0453a',p:'#f7a8b8',P:'#d9788c',g:'#3f9a45',G:'#256b35',L:'#6cc35a',b:'#8a5a32',B:'#5e3b20',s:'#f2c49a',a:'#9aa3ad',A:'#626c78',u:'#3aa0e8',U:'#bfe8ff',n:'#2b3a67',t:'#d9b98a'};
 const ART={
 chicken:['.....rr.....','....rrrr....','...kwwwwk...','..kwwwwwwk..','..kwkwwkwk..','..kwwooww k.','.kwwwoowwwk.','kwwwwwwwwwwk','kwwwwwwwwwwk','.kwwwwwwwwk.','..kkwwwwkk..','...oo..oo...'],
 pig:['..kk....kk..','.kppk..kppk.','.kpppkkpppk.','kppppppppppk','kpkppppppkpk','kpppPPPPpppk','kppPkPPkPppk','kpppPPPPpppk','.kppppppppk.','..kppppppk..','..kk.kk.kk..','............'],
 tree:['.....GGGG.....','...GGggggGG...','..GggLLggggG..','.GgLLggggLggG.','GggLggggggLggG','GgggggLLgggggG','GggggLggggLggG','.GgggggggggGG.','..GGgggggGG...','....GGbbGG....','......bB......','......bB......','.....bbBB.....','....bbbBBB....'],
 stump:['............','............','............','............','............','............','...kkkkkk...','..kttbbttk..','..kbttttbk..','..kbbBBbbk..','.kbbbBBbbbk.','............'],
 hunter:['...BBBBBB...','..BBBBBBBB..','.BBBBBBBBBB.','..kssssssk..','..kskssksk..','..kssrrssk..','...kssssk...','..nnnnnnnn..','.snnnnnnnns.','.s.nnnnnn.s.','...nn..nn...','..kk....kk..'],
 wolf:['.kk......kk.','.kAk....kAk.','.kAAkkkkAAk.','kAAAAAAAAAAk','kAyAAAAAAyAk','kAAAaaaaAAAk','.kAaakkaaAk.','.kAaaaaaaAk.','..kAAaaAAk..','..kAAAAAAk..','..kk.kk.kk..','............'],
 rabbit:['..kk....kk..','.kwpk..kpwk.','.kwpk..kpwk.','.kwwkkkkwwk.','..kwwwwwwk..','.kwkwwwwkwk.','.kwwwppwwwk.','..kwwwwwwk..','.kwwwwwwwwk.','.kwwwwwwwwk.','..kkwkkwkk..','............'],
 grass:['............','............','............','............','.....L......','..L..L...L..','..LL.Lg.LL..','...LgLgLL...','..GgLgggLG..','.GGggggggGG.','..GGGGGGGG..','............'],
 corn:['.....gg.....','....gyyg....','...gyoyyg...','...gyyoyg...','..ggyoyygg..','..ggyyoygg..','..gggyyggg..','...ggggggg..','....gggg....','.....GG.....'],
 water:['.....kk.....','....kUuk....','....kUuk....','...kUuuuk...','..kUuuuuuk..','.kUUuuuuuuk.','.kUuuuuuuuk.','.kuuuuuuuuk.','..kuuuuuuk..','...kkkkkk...'],
 sun:['.....oo.....','..o..oo..o..','...oyyyyo...','...yyyyyy...','ooyywyyyyyoo','ooyyyyyyyyoo','...yyyyyy...','...oyyyyo...','..o..oo..o..','.....oo.....'],
 axe:['....kkkk....','..kkaaaakk..','.kaaaaaaaak.','.kaaAAAAabk.','.kaAAAk.bbk.','..kkkk.bbk..','......bbk...','.....bbk....','....bbk.....','...bbk......','..kkk.......'],
 fish:['............','....kkkk....','..kkuuuukk.k','.kuwkuuuuukk','kuuuuuuuuuuk','.kuuuuuuuukk','..kkuuuukk.k','....kkkk....','............'],
 house:['.....rr.....','....rrrr....','...rrrrrr...','..rrrrrrrr..','.rrrrrrrrrr.','..tttttttt..','..tuuttbbt..','..tuuttbbt..','..ttttttbt..','..kkkkkkkk..']
 };
 window.SPR={};
 for(const name in ART){const rows=ART[name],w=Math.max(...rows.map(r=>r.length)),c=document.createElement('canvas');c.width=w;c.height=rows.length;const g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(PAL[ch]){g.fillStyle=PAL[ch];g.fillRect(x,y,1,1)}}));
  SPR[name]={img:c,url:c.toDataURL()};
  const i=new Image();i.onload=()=>SPR[name]={img:i,url:i.src};i.src='img/'+name+'.webp?v=3d1'}
 window.BG=[1,2,3,4].map(n=>{const i=new Image();i.onerror=()=>{i.onerror=null;i.src=n%2?'../past/map1.jpg':'../past/map2.jpg'};i.src='img/bg'+n+'.webp?v=3d1';return i});
 window.THINKER={'데카르트':'descartes','칸트':'kant','아퀴나스':'aquinas','베이컨':'bacon','싱어':'singer','레건':'regan','슈바이처':'schweitzer','테일러':'taylor','레오폴드':'leopold'};
 window.thinkerImg=who=>THINKER[who]?`<img src="img/t_${THINKER[who]}.webp?v=3d1" style="width:96px;height:96px;object-fit:cover;object-position:50% 20%;align-self:center;border-radius:50%;background:#fff;border:3px solid #ffd428;box-shadow:0 4px 14px #0006" alt="" onerror="this.remove()">`:'';
})();
