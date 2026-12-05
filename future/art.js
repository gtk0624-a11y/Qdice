/* 도트 그림. dak/img/이름.png 파일을 넣으면 그 그림을 대신 씁니다
   (이름: chicken pig tree stump hunter wolf rabbit grass corn water sun axe fish house) */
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
 house:['.....rr.....','....rrrr....','...rrrrrr...','..rrrrrrrr..','.rrrrrrrrrr.','..tttttttt..','..tuuttbbt..','..tuuttbbt..','..ttttttbt..','..kkkkkkkk..'],
 factory:['..AA...AA.......','..AA...AA.......','..rr...rr.......','..AA...AA.......','..AA...AA.......','..AA...AA.......','kkkkkkkkkkkkkkkk','krrkkrrkkrrkkrrk','krrrrrrrrrrrrrrk','kaaaaaaaaaaaaaak','kayyaayyaayyaaak','kayyaayyaayyaaak','kaaaaaaaaaaaaaak','kaaaaaakkkaaaaak','kaaaaaakkkaaaaak','kkkkkkkkkkkkkkkk'],
 sprout:['............','............','.....LL.....','..LL.Lg.....','..LgLgL.....','...LgG......','.....G......','.....G......','...bbbbb....','..bbBBBbb...','............'],
 land:['............','............','............','............','...bbbbbb...','..bbtbbtbb..','.bbbbbbbbbb.','.bBbbtbbbBb.','..bbbbbbbb..','...BBBBBB...'],
 trash:['....kkkk....','...kaaaak...','..kkkkkkkk..','..kaAaaAak..','..kaAaaAak..','..kaAaaAak..','..kaAaaAak..','..kaaaaaak..','...kkkkkk...'],
 smoke:['...AAA......','..AaaaA.AA..','.AaaaaaAaaA.','AaakaakaaaaA','AaaaaaaaaaA.','.AaakkkaaaA.','..AaaaaaaA..','...AAAAAA...'],
 bird:['............','.....uu.....','....uuuk....','kk..uwkuoo..','.uuuuuuuu...','..uuUUUuu...','...uuuuu....','....o..o....'],
 seed:['.....LL.....','....Lg.LL...','.....GLg....','....bbbb....','...bttttb...','...bttttb...','...bbttbb...','....bbbb....'],
 box:['....rr..rr....','...rrrrrrrr...','.kkkkkrrkkkkk.','kttttkrrkttttk','kttttkrrkttttk','kkkkkkrrkkkkkk','krrrrrrrrrrrrk','kttttkrrkttttk','kttttkrrkttttk','kttttkrrkttttk','kttttkrrkttttk','kkkkkkkkkkkkkk'],
 fire:['.....r......','....rr......','....ror..r..','..r.roorrr..','..rrooyoor..','.rooyyyyoor.','.royywwyyor.','..rooyyoor..','...rrrrrr...']
 };
 window.SPR={};
 for(const name in ART){const rows=ART[name],w=Math.max(...rows.map(r=>r.length)),c=document.createElement('canvas');c.width=w;c.height=rows.length;const g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(PAL[ch]){g.fillStyle=PAL[ch];g.fillRect(x,y,1,1)}}));
  SPR[name]={img:c,url:c.toDataURL()};
  const i=new Image();i.onload=()=>SPR[name]={img:i,url:i.src};i.src='img/'+name+'.png'}
 window.BG=['../past/map1.jpg','../past/map2.jpg','../past/map3.jpg'].map(src=>{const i=new Image();i.src=src;return i});
})();
