'use strict';
/* ⑩ 교사 화면: PIN → 방 만들기/이어 쓰기 → 진행표·설정·이벤트·서논술 내려받기 */
let TP={};let tsig='',tshow='';
function newRoomCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return [0,0,0,0].map(()=>A[Math.random()*A.length|0]).join('')}
function teacherStart(){
 stageEl.classList.add('tv');
 modal(`${TITLE_HTML()}<h2>교사 화면</h2><input id="pin" type="password" inputmode="numeric" placeholder="교사 비밀번호" maxlength="8"><button id="ok" class="big">들어가기</button>${FOOT}`,'title');
 const go=()=>{if($('#pin').value!==PIN)return toast('비밀번호가 다릅니다.');const last=ls.get('ow_host');
  modal(`<h2>수업 방</h2>${last?`<button id="res" class="big">지난 방 ${last} 이어서 열기</button>`:''}<button id="mk" class="big">새 방 만들기</button><div class="row"><input id="rc" maxlength="4" placeholder="방 코드 4자리"><button id="rgo" class="w s">이 코드로 열기</button></div>`,'title');
  const open=c=>{ROOM=c;ls.set('ow_host',c);teacherMain()};
  on('#res',()=>open(last));on('#mk',()=>open(newRoomCode()));on('#rgo',()=>{const c=$('#rc').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==4)return toast('방 코드 4자리를 넣어 주세요.');open(c)})};
 on('#ok',go);$('#pin').onkeydown=e=>{if(e.key==='Enter')go()};
}
function teacherMain(){
 modal('');history.replaceState(0,'','?mode=teacher&room='+ROOM+(qs.get('demo')?'&demo=1':''));
 $('#tp').style.display='block';
 db.on(P('players'),v=>{TP=v||{};tpaint()});db.on(P('cfg'),v=>{if(v)Object.assign(CFG,v);tshow=''; tpaint()});
 setInterval(tpaint,5000);tpaint();
}
const ago=t=>{if(!t)return'-';const s=Math.max(0,Math.round((now()-t)/1000));return s<60?'방금':s<3600?Math.floor(s/60)+'분 전':'오래전'};
function tpaint(){
 const arr=Object.entries(TP).filter(([k,v])=>v&&v.name).sort((a,b)=>(b[1].exp||0)-(a[1].exp||0));
 const live=arr.filter(([k,v])=>now()-(v.t||0)<120000).length,done=arr.filter(([k,v])=>v.boss).length;
 const rows=arr.map(([k,v],i)=>{const sh=['A','B','C'].map(r=>v.cleared&&v.cleared[r]?'<b class="g">●</b>':'<b>○</b>').join(' ');const acc=v.total?Math.round(v.right/v.total*100):0;const wr=Object.keys(v.wrong||{}).length;const act=now()-(v.t||0)<120000;
  return `<tr><td>${i+1}</td><td>${act?'🟢':'⚪'} ${esc(v.name)}</td><td>Lv.${v.lv||1}</td><td>${v.exp||0}</td><td>${v.coins||0}</td><td>${sh}</td><td>${v.boss?'🏆 클리어':v.bossPhase?'보스 '+v.bossPhase+'/3':'-'}</td><td>${lsOf(v)}</td><td>${v.bossOrder?v.bossOrder+'번째 · '+(v.grade||''):'-'}</td><td>${acc}%<small> (${v.right||0}/${v.total||0})</small></td><td>${wr}</td><td>${v.bestCombo||0}</td><td><small>${ago(v.t)}</small></td></tr>`}).join('');
 const sig=JSON.stringify([rows,CFG,ROOM]);if(sig===tsig)return;tsig=sig;
 $('#tp').innerHTML=`<div class="tph"><div><h1>${U1.title}</h1><small>${U1.sub} · 방 코드 <b class="rc">${ROOM}</b></small></div><div class="tpb"><button class="w s" id="tq">QR·주소</button><button class="w s" id="ts">⚙️ 설정</button><button class="w s" id="te">🎁 이벤트</button><button class="w s" id="ta">📝 서논술 내려받기</button><button class="w s" id="tw">🏆 시상</button><button class="w s" id="tx">진행표 CSV</button></div></div>
 <div class="tps"><span>참여 <b>${arr.length}</b>명</span><span>접속 중 <b>${live}</b>명</span><span>보스 클리어 <b>${done}</b>명</span></div>
 <div class="tpt"><table><thead><tr><th>#</th><th>학생</th><th>레벨</th><th>EXP</th><th>코인</th><th>조각 A B C</th><th>보스</th><th>학습점수</th><th>격파</th><th>정답률</th><th>오답</th><th>콤보</th><th>접속</th></tr></thead><tbody>${rows||'<tr><td colspan="13">아직 접속한 학생이 없어요. QR을 보여 주세요.</td></tr>'}</tbody></table></div>${FOOT}`;
 on('#tq',qrBox);on('#ts',tsettings);on('#te',tevents);on('#ta',essays);on('#tx',csvOut);on('#tw',awardBox);
}
function qrBox(){const q=qrcode(0,'M');q.addData(joinURL());q.make();
 modal(`<h2>학생 접속</h2><div class="row"><div class="qr">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><div><p>방 코드</p><div class="bigcode">${ROOM}</div><button class="w s" id="cp">주소 복사</button><p class="small">${esc(joinURL())}</p></div></div><button id="x" class="w">닫기</button>`,'dark wide');
 on('#cp',()=>copyText(joinURL()));on('#x',()=>modal(''))}
function tsettings(){
 modal(`<h2>⚙️ 게임 설정</h2><div class="setrow">문제 제한 시간(초, 0=없음) <input id="st" type="number" min="0" max="60" value="${CFG.timer??15}"></div><div class="setrow">기본 하트 수 <input id="sh" type="number" min="3" max="9" value="${CFG.heart??5}"></div><p class="small">새로 시작하는 학생부터 하트 수가 적용돼요. </p><button id="sv" class="big">저장</button><button id="x" class="w">닫기</button>`,'dark');

 on('#sv',()=>{const c={timer:clamp(+$('#st').value||0,0,60),heart:clamp(+$('#sh').value||5,3,9)};db.set(P('cfg'),c);Object.assign(CFG,c);toast('저장했습니다.');modal('')});on('#x',()=>modal(''))}
function tevents(){
 modal(`<h2>🎁 라이브 이벤트</h2><div class="evs"><button class="big" data-e="bonus">🎁 전체 보너스 코인 +50</button><button class="big" data-e="double">⚡ 더블 코인 (60초)</button><button class="big" data-e="storm">🌪️ 몬스터 폭풍 (60초)</button></div><div class="row"><input id="mt" maxlength="40" placeholder="학생 화면에 띄울 공지"><button id="mg" class="w s">공지</button></div><button id="x" class="w">닫기</button>`,'dark');
 const fire=ev=>{ev.id=String(now());db.set(P('event'),ev);toast('보냈습니다!');modal('')};
 on('[data-e]',b=>{const t=b.dataset.e;fire(t==='bonus'?{type:'bonus',amount:50}:{type:t,until:now()+60000})});
 on('#mg',()=>{const t=$('#mt').value.trim();if(t)fire({type:'msg',text:t})});on('#x',()=>modal(''))}
function dl(name,text,mime){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+text],{type:mime||'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();a.remove()}
function awardBox(){const arr=Object.values(TP).filter(v=>v&&v.name&&v.boss),m=['🥇','🥈','🥉'];
 const a=[...arr].sort((x,y)=>lsOf(y)-lsOf(x)).slice(0,5),b=[...arr].sort((x,y)=>(x.bossAt||0)-(y.bossAt||0)).slice(0,5);
 modal(`<h2>🏆 시상</h2><div class="qrow"><b>배움왕 (학습점수 TOP5)</b>${a.map((v,i)=>`<div class="rk"><b>${m[i]||i+1}</b> ${esc(v.name)} <small>${lsOf(v)}점 · ${v.grade||''}</small></div>`).join('')||'<small>아직 없음</small>'}</div><div class="qrow"><b>군주 격파 순서</b>${b.map((v,i)=>`<div class="rk"><b>${m[i]||i+1}</b> ${esc(v.name)}</div>`).join('')||'<small>아직 없음</small>'}</div><button id="x" class="w">닫기</button>`,'dark');on('#x',()=>modal(''))}
const csv=r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',');
async function essays(){const v=await db.get(P('essays'));const arr=Object.values(v||{});if(!arr.length)return toast('아직 제출된 판결문이 없어요.');
 dl(`판결문_${ROOM}.csv`,[csv(['번호·별명','글자수','자동점검점수','제출시각','주제','판결문'])].concat(arr.map(e=>csv([e.name,(e.text||'').length,e.score||'',new Date(e.t).toLocaleString('ko-KR'),e.topic,e.text]))).join('\r\n'),'text/csv;charset=utf-8');
 dl(`판결문_${ROOM}.txt`,arr.map(e=>`■ ${e.name} (${(e.text||'').length}자)\r\n${e.text}\r\n`).join('\r\n----------\r\n'));
 toast('CSV와 TXT를 내려받았습니다. 하이러닝 AI 채점에 붙여 넣어 쓰세요.',5000)}
function csvOut(){const arr=Object.values(TP).filter(v=>v&&v.name);dl(`진행표_${ROOM}.csv`,[csv(['학생','레벨','EXP','코인','조각A','조각B','조각C','보스','정답','전체','최고콤보','오답수','학습점수','격파순서','학습등급','도감'])].concat(arr.map(v=>csv([v.name,v.lv,v.exp,v.coins,v.cleared&&v.cleared.A?1:0,v.cleared&&v.cleared.B?1:0,v.cleared&&v.cleared.C?1:0,v.boss?1:0,v.right,v.total,v.bestCombo,Object.keys(v.wrong||{}).length,lsOf(v),v.bossOrder||'',v.grade||'',Object.keys(v.mast||{}).length]))).join('\r\n'),'text/csv;charset=utf-8')}
