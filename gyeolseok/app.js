(()=>{
'use strict';
/* ===== 자주 고칠 곳 ===== */
const APP='결석줍줍', LOCKS=[1,3,5,10];
const CATS=['질병','인정','미인정','기타'], KINDS=['결석','지각','조퇴','결과'];
const DOCS=['결석신고서','진료확인서','진단서·소견서','처방전','약봉투·영수증','학부모 의견서','담임 확인서','체험학습 신청서','체험학습 보고서','공문·기타'];
const REASONS=['감기·몸살','복통·장염','두통','독감','코로나19','병원 진료','생리통','교외체험학습','경조사','대회·행사 참가','가정 사정','늦잠'];
/* 평일에 든 공휴일·대체공휴일. 새 해가 되면 한 줄 추가. 재량휴업일·방학은 설정 화면에서 넣는다. */
const HOL={2026:'0101신정 0216설연휴 0217설날 0218설연휴 0302대체휴일 0501노동절 0505어린이날 0525대체휴일 0603지방선거 0717제헌절 0817대체휴일 0924추석연휴 0925추석 1005대체휴일 1009한글날 1225성탄절',
2027:'0101신정 0208설연휴 0209대체휴일 0301삼일절 0503대체휴일 0505어린이날 0513부처님오신날 0719대체휴일 0816대체휴일 0914추석연휴 0915추석 0916추석연휴 1004대체휴일 1011대체휴일 1227대체휴일',
2028:'0126설연휴 0127설날 0128설연휴 0301삼일절'};
const DEF={year:0,grade:'',ban:'',students:[],lock:3,due:5,cert:3,etcDocs:false,off:'',keep:true};
/* ======================== */
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),pad=n=>String(n).padStart(2,'0');
const uid=()=>[...crypto.getRandomValues(new Uint8Array(9))].map(b=>b.toString(36).padStart(2,'0')).join('');
const app=$('#app'),ed=$('#ed'),dg=$('#dg'),cam=$('#cam');
const now=()=>{const d=new Date();return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const U=k=>new Date(k+'T00:00:00Z'),K=d=>d.toISOString().slice(0,10),plus=(k,n)=>{const d=U(k);d.setUTCDate(d.getUTCDate()+n);return K(d)},dow=k=>U(k).getUTCDay(),W='일월화수목금토';
const md=k=>`${+k.slice(5,7)}/${+k.slice(8)}`,mdw=k=>`${md(k)}(${W[dow(k)]})`,span=r=>r.from===r.to?mdw(r.from):`${mdw(r.from)}~${mdw(r.to)}`;
const holi=k=>{const m=new RegExp('(?:^| )'+k.slice(5,7)+k.slice(8)+'(\\S+)').exec(HOL[k.slice(0,4)]||'');return m?m[1]:''};
let S,R,X,V,E,busy=false,imgUrl=new Map(),chan=null;
const fresh=()=>{S={...DEF};R=new Map();X=[];V={tab:'cal',ym:now().slice(0,7),day:now(),all:false,cat:'',q:'',st:0};E=null;for(const u of imgUrl.values())URL.revokeObjectURL(u);imgUrl.clear()};fresh();

/* ---------- 셈 ---------- */
let offs=[];
const readOff=()=>{offs=[];for(const m of (S.off||'').matchAll(/(20\d\d)[.\-/ ]+(\d{1,2})[.\-/ ]+(\d{1,2})\.?(?:\s*~\s*(20\d\d)[.\-/ ]+(\d{1,2})[.\-/ ]+(\d{1,2}))?/g)){const a=`${m[1]}-${pad(m[2])}-${pad(m[3])}`;offs.push([a,m[4]?`${m[4]}-${pad(m[5])}-${pad(m[6])}`:a])}};
const isOff=k=>dow(k)%6===0||!!holi(k)||offs.some(o=>k>=o[0]&&k<=o[1]);
const daysOf=(a,b)=>{let n=0;for(let k=a,i=0;k<=b&&i<400;k=plus(k,1),i++)if(!isOff(k))n++;return n};
const count=r=>r.kind!=='결석'?1:r.days||daysOf(r.from,r.to)||1;
const inRange=(r,a,b)=>r.from<=b&&r.to>=a;
const daysIn=(r,a,b)=>r.from>=a&&r.to<=b?count(r):r.kind!=='결석'?1:daysOf(r.from<a?a:r.from,r.to>b?b:r.to);
const on=(r,k)=>r.from<=k&&r.to>=k&&(!isOff(k)||r.from===r.to||k===r.from&&isOff(r.from));
const isTrip=r=>/체험학습/.test(r.reason)||r.docs.some(d=>/^체험학습/.test(d));
/* 빠진 서류: 2일 이내는 의견서·처방전 등으로도 되고, 3일 이상은 병원 서류 (일수는 설정에서 변경) */
const EVID=['진료확인서','진단서·소견서','처방전','약봉투·영수증','학부모 의견서','담임 확인서'];
function missing(r){if(r.waive)return[];const h=d=>r.docs.includes(d),any=a=>a.some(h),m=[];
  if(r.kind!=='결석'&&!S.etcDocs)return m;
  if(isTrip(r)){if(!h('체험학습 신청서'))m.push('체험학습 신청서');if(!h('체험학습 보고서'))m.push('체험학습 보고서');return m}
  if(!h('결석신고서'))m.push(r.kind==='결석'?'결석신고서':r.kind+' 확인 서류');
  if(r.cat==='질병'){if(count(r)>=S.cert&&r.kind==='결석'){if(!any(['진단서·소견서','진료확인서']))m.push('진단서·소견서')}else if(!any(EVID))m.push('증빙(처방전·의견서 등)')}
  else if(r.cat==='인정'){if(!any([...EVID,'공문·기타']))m.push('인정 증빙')}
  else if(r.cat==='기타'){if(!any([...EVID,'공문·기타']))m.push('증빙(학부모 의견서 등)')}
  return m}
const due=r=>plus(isTrip(r)?r.to:r.from,S.due),late=r=>due(r)<now();
const nmOf=r=>`${r.no?r.no+'번 ':''}${r.name}`;
const list=()=>[...R.values()].filter(r=>!r.del).sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:a.no-b.no);
const yr=()=>[`${S.year}-03-01`,plus(`${S.year+1}-03-01`,-1)],mon=ym=>[ym+'-01',plus(plus(ym+'-28',4).slice(0,7)+'-01',-1)];
const missAll=()=>list().filter(r=>missing(r).length);
const cls=()=>S.grade?`${S.grade}학년 ${S.ban}반`:'';

/* ---------- 도구 ---------- */
let tt;const toast=s=>{const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3200)};
const ask=(html,btn='확인',o={})=>new Promise(ok=>{dg.innerHTML=`<form class="dlg" method="dialog">${html}<div class="err" id="dgE" ${o.err?'':'hidden'}></div><div class="row"><span class="sp"></span>${o.no===null?'':`<button type="button" class="btn" id="dgN">${esc(o.no||'그만두기')}</button>`}<button class="btn ${o.bad?'bad':'pri'}">${esc(btn)}</button></div></form>`;
  let done=false;const fin=v=>{if(!done){done=true;if(dg.open)dg.close();dg.innerHTML='';ok(v)}};dg.oncancel=e=>{e.preventDefault();if(o.no!==null)fin(null)};dg.onclose=()=>{if(!dg.open&&dg.firstChild&&!done){if(o.no===null)dg.showModal();else fin(null)}};const n=$('#dgN');if(n)n.onclick=()=>fin(null);
  dg.firstChild.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries([...dg.querySelectorAll('[name]')].filter(i=>i.type!=='radio'||i.checked).map(i=>[i.name,i.type==='checkbox'?i.checked:i.type==='file'?i.files[0]:i.value]));if(o.check){const m=await o.check(v);if(m){$('#dgE').hidden=false;$('#dgE').textContent=m;return}}fin(v)};dg.showModal()});
const save=(blob,name)=>{const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
const copy=async(t,msg)=>{try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;(dg.open?dg:ed.open?ed:document.body).append(a);a.select();document.execCommand('copy');a.remove()}toast(msg)};
const imgSrc=async id=>{if(imgUrl.has(id))return imgUrl.get(id);const b=await Vault.getBytes('img:'+id);if(!b)return'';const u=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));if(!Vault.isOpen()){URL.revokeObjectURL(u);return''}imgUrl.set(id,u);return u};
const setImg=async(id,blob)=>{await Vault.putBytes('img:'+id,await Reader.bytes(blob));if(imgUrl.has(id)){URL.revokeObjectURL(imgUrl.get(id));imgUrl.delete(id)}};
const delImg=async id=>{await Vault.del('img:'+id);if(imgUrl.has(id)){URL.revokeObjectURL(imgUrl.get(id));imgUrl.delete(id)}};
const tell=()=>{if(chan&&!Vault.isDemo())chan.postMessage('changed')};
const saveS=async()=>{await Vault.put('cfg',S);readOff();tell()};
const saveR=async r=>{r.up=Date.now();R.set(r.id,r);await Vault.put('rec:'+r.id,r);S.dirty=Date.now();await Vault.put('cfg',S);tell()};
const saveX=x=>Vault.put('inbox:'+x.id,x);

/* ---------- 잠금 ---------- */
let last=Date.now(),hid=0,grace=0;
const touch=()=>{last=Date.now()};for(const t of ['pointerdown','keydown','scroll','input'])addEventListener(t,touch,{passive:true,capture:true});
async function lock(why){if(!Vault.isOpen())return;const demo=Vault.isDemo();
  if(why&&E&&E.touched&&!demo)try{await Vault.put('draft',{rec:E.rec,imgs:E.imgs,inbox:E.inbox,base:E.base,attach:E.attach})}catch(e){}
  Vault.lock();Reader.stop();busy=false;camOff();for(const d of [ed,dg,cam]){if(d.open)d.close();d.innerHTML=''}fresh();app.innerHTML='';gate(why)}
setInterval(()=>{if(Vault.isOpen()&&!Vault.isDemo()&&Date.now()-last>S.lock*6e4&&Date.now()>grace)lock('auto')},5000);
document.addEventListener('visibilitychange',()=>{const h=document.hidden;document.body.classList.toggle('veil',h);if(h){hid=Date.now();return}
  if(Vault.isOpen()&&!Vault.isDemo()&&Date.now()>grace&&(Date.now()-hid>3e4||Date.now()-last>S.lock*6e4))lock('auto')});
const pick=el=>{grace=Date.now()+4*6e4;last=Date.now();el.value='';el.click()};   // 파일·카메라 고르는 동안은 잠그지 않음
const pwRule=p=>p.length<8?'8자 이상으로 정해 주세요.':/^(.)\1+$/.test(p)||/^(0?123456789?0?|12345678|password|qwertyui?o?p?)$/i.test(p)?'너무 쉬운 비밀번호입니다. 다른 것으로 정해 주세요.':'';

async function gate(why){
  let has;try{has=await Vault.exists()}catch(e){app.innerHTML='<div class="gate"><div class="gbox"><h1>저장 공간을 열 수 없습니다</h1><p>사파리·크롬의 "비공개(시크릿) 모드"를 끄고 다시 열어 주세요.</p></div></div>';return}
  app.innerHTML=`<div class="gate"><form class="gbox" id="gf">${has?`<div><p class="mu">도디쌤의 결석줍줍</p><h1>${why==='auto'?'자리를 비워 잠갔습니다':'잠겨 있습니다'}</h1></div>
  <label>비밀번호<input type="password" name="p" autocomplete="current-password" autofocus></label><div class="err" id="ge" role="alert"></div><button class="btn pri" id="gb">열기</button>
  <div class="or"><button type="button" class="lnk" data-act="forgot">비밀번호를 잊었어요</button></div>`
  :`<div><p class="mu">담임 전용</p><h1>도디쌤의 결석줍줍</h1></div><p>결석계와 증빙 서류를 찍으면 달력과 표로 정리됩니다.</p>
  <ul class="facts"><li>사진과 기록은 이 기기 안에만, 잠긴 상태로 저장됩니다.</li><li>관리자 화면이 없습니다. 만든 사람도 볼 수 없습니다.</li></ul>
  <label>비밀번호 정하기 (8자 이상)<input type="password" name="p" autocomplete="new-password"></label><label>한 번 더<input type="password" name="q" autocomplete="new-password"></label><div class="err" id="ge" role="alert"></div><button class="btn pri" id="gb">시작하기</button>
  <div class="or"><button type="button" class="lnk" data-act="demo">예시로 먼저 둘러보기</button><button type="button" class="lnk" data-act="import">다른 기기에서 옮겨 오기</button></div>`}</form></div>`;
  $('#gf').onsubmit=async e=>{e.preventDefault();const f=e.target,b=$('#gb'),er=$('#ge'),p=f.p.value;er.textContent='';if(!p)return;b.disabled=true;
    try{if(has){const r=await Vault.unlock(p);f.p.value='';if(r.ok){await enter();if(r.byCode){toast('복구 코드로 열었습니다. 새 비밀번호를 정해 주세요.');newPw(p)}}else er.textContent=r.ok===false?`비밀번호가 맞지 않습니다.${r.wait?` ${r.wait}초 뒤에 다시 해 주세요.`:''}`:`${r.wait}초 뒤에 다시 해 주세요.`}
    else{const m=pwRule(p)||(p!==f.q.value?'두 비밀번호가 다릅니다.':'');if(m)er.textContent=m;else{const c=await Vault.create(p);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();S={...DEF,year:+now().slice(0,4)-(now().slice(5,7)<'03'?1:0)};await saveS();await showCode(c);await enter();V.tab='set';draw()}}}
    catch(x){er.textContent='열지 못했습니다. 새로고침한 뒤 다시 해 주세요.'}b.disabled=false}}
const showCode=c=>ask(`<h2>복구 코드를 적어 두세요</h2><p>비밀번호를 잊었을 때 여는 유일한 열쇠입니다. 지금 한 번만 보입니다. 종이에 적어 학교 밖 안전한 곳에 두세요.</p><div class="code">${c}</div><label class="ck"><input type="checkbox" name="ok">적어 두었습니다</label>`,'계속',{no:null,err:1,check:v=>v.ok?'':'적은 뒤 체크해 주세요.'});
async function newPw(cur){const v=await ask(`<h2>비밀번호 바꾸기</h2>${cur?'':'<label>지금 비밀번호<input type="password" name="c" autocomplete="current-password"></label>'}<label>새 비밀번호 (8자 이상)<input type="password" name="p" autocomplete="new-password"></label><label>한 번 더<input type="password" name="q" autocomplete="new-password"></label>`,'바꾸기',{err:1,check:async v=>{const m=pwRule(v.p)||(v.p!==v.q?'두 비밀번호가 다릅니다.':'');if(m)return m;const c=await Vault.changePw(cur||v.c,v.p);if(!c)return'지금 비밀번호가 맞지 않습니다.';newPw.code=c;return''}});if(v){await showCode(newPw.code);newPw.code='';toast('비밀번호를 바꿨습니다.')}}

async function loadAll(){S={...DEF,...(await Vault.get('cfg')||{})};R=new Map();for(const k of await Vault.keys('rec:')){const r=await Vault.get(k);if(r)R.set(r.id,r)}X=[];for(const k of await Vault.keys('inbox:')){const x=await Vault.get(k);if(x)X.push(x)}X.sort((a,b)=>a.t-b.t);readOff()}
async function enter(){last=Date.now();await loadAll();draw();work();
  if(!Vault.isDemo()){const d=await Vault.get('draft');if(d){await Vault.del('draft');edit(d.rec,d.imgs,d.inbox,d);toast('쓰던 내용을 다시 열었습니다.')}}}
if('BroadcastChannel'in self){chan=new BroadcastChannel('dodi-gyeolseok');chan.onmessage=async()=>{if(Vault.isOpen()&&!Vault.isDemo()&&!busy&&!ed.open){const v=V;await loadAll();V=v;draw()}}}

/* ---------- 그리기 ---------- */
const TABS=[['cal','달력'],['tab','표'],['miss','빠진 서류'],['stu','학생별'],['set','설정']];
function draw(){if(!Vault.isOpen())return;const n=missAll().length,w=X.filter(x=>x.st==='wait').length;
  app.innerHTML=`<header class="top"><b>${APP}</b><span class="cls">${esc(cls())}</span><span class="sp"></span><button class="btn sm" data-act="lock">${Vault.isDemo()?'나가기':'잠그기'}</button></header>
  ${Vault.isDemo()?'<div class="demo">예시판입니다. 지어낸 학생이고, 나가면 모두 지워집니다. <button class="lnk" data-act="sample">예시 진료확인서 읽혀 보기</button></div>':''}
  <nav>${TABS.map(([k,t])=>`<button data-act="tab" data-v="${k}" class="${V.tab===k?'on':''}" ${V.tab===k?'aria-current="page"':''}>${t}${k==='miss'&&n?`<span class="n">${n}</span>`:''}</button>`).join('')}</nav>
  <main>${V.tab==='set'?'':`<div class="add"><button class="btn pri" data-act="shoot">사진 찍기</button><button class="btn" data-act="file">파일 넣기</button><button class="btn" data-act="new">직접 입력</button><span class="mu">찍은 사진은 사진첩에 남지 않습니다. 파일은 끌어다 놓아도 됩니다.</span></div>
  ${X.length?`<div class="inbox" id="ib"><b>${w?`서류 읽는 중 (${X.length-w}/${X.length}장)`:`확인할 서류 ${X.length}장`}</b><span class="mu sp">${w?'읽은 것부터 확인할 수 있습니다.':'읽은 내용이 맞는지 보고 저장하세요.'}</span>${X.length>w?'<button class="btn pri sm" data-act="review">확인하기</button>':''}</div>`:''}`}
  ${V.tab==='set'?vSet():!S.students.length&&!R.size?`<div class="card empty"><p>먼저 우리 반 명단을 넣어 주세요. 이름을 알아야 서류에서 학생을 찾습니다.</p><br><button class="btn pri" data-act="tab" data-v="set">명단 넣기</button></div>`:({cal:vCal,tab:vTab,miss:vMiss,stu:vStu})[V.tab]()}</main>`}
const tag=r=>`<span class="tag c${esc(r.cat)}">${esc(r.cat)}${esc(r.kind)}</span>`;
const mhd=(extra='')=>`<div class="mhd"><button class="btn ar" data-act="mv" data-v="-1" aria-label="이전 달">‹</button><h2>${+V.ym.slice(0,4)}년 ${+V.ym.slice(5)}월</h2><button class="btn ar" data-act="mv" data-v="1" aria-label="다음 달">›</button><button class="btn sm" data-act="mv" data-v="0">오늘</button>${extra}</div>`;
function vCal(){const[a,b]=mon(V.ym),rs=list().filter(r=>inRange(r,a,b)),t=now();let c='';for(const w of W)c+=`<div class="w ${w==='일'?'sun':w==='토'?'sat':''}">${w}</div>`;
  for(let i=0;i<dow(a);i++)c+='<div class="d off"></div>';
  for(let k=a;k<=b;k=plus(k,1)){const q=rs.filter(r=>on(r,k)).sort((x,y)=>x.no-y.no),h=holi(k),w=dow(k),mx=q.length>4?3:4;
    c+=`<button class="d ${isOff(k)?'off':''} ${k===t?'today':''} ${k===V.day?'sel':''}" data-act="day" data-v="${k}" aria-label="${mdw(k)} ${q.length?`${q.length}명`:''}"><div class="dn ${h||w===0?'hol':w===6?'sat':''}"><span>${+k.slice(8)}</span>${h?`<i>${h}</i>`:''}</div>${q.slice(0,mx).map(r=>`<span class="ev c${esc(r.cat)} ${missing(r).length?'miss':''}"><span class="no">${r.no} </span>${esc(r.name)}</span>`).join('')}${q.length>mx?`<span class="mu">+${q.length-mx}명</span>`:''}</button>`}
  for(let i=dow(b);i<6;i++)c+='<div class="d off"></div>';
  return`${mhd()}<div class="calwrap"><div><div class="cal">${c}</div><div class="lg">${CATS.map(x=>`<span class="ev c${x}">${x}</span>`).join('')}<span class="ev miss">빠진 서류 있음</span></div></div><section class="card day" id="day">${vDay()}</section></div>`}
function vDay(){const k=V.day,q=list().filter(r=>on(r,k)).sort((x,y)=>x.no-y.no);
  return`<h2>${+k.slice(5,7)}월 ${+k.slice(8)}일 ${W[dow(k)]}요일${q.length?` · ${q.length}명`:''}</h2>${q.map(item).join('')||'<p class="mu">이날은 기록이 없습니다.</p>'}<div class="it"><button class="btn sm" data-act="new" data-v="${k}">이 날짜로 입력</button></div>`}
const item=r=>{const m=missing(r);return`<div class="it"><div class="row"><span class="nm">${esc(nmOf(r))}</span>${tag(r)}<span class="sp"></span><button class="btn sm" data-act="open" data-v="${esc(r.id)}">열기</button></div><p>${esc(r.reason||'사유 없음')} <span class="mu">${span(r)}${r.kind==='결석'?` · ${count(r)}일`:''}</span></p>${m.length?`<p class="need">빠짐: ${m.map(esc).join(', ')} <span style="font-weight:400">(${md(due(r))}까지${late(r)?', 지남':''})</span></p>`:'<p class="good">서류 다 있음</p>'}</div>`};
function rowsNow(){const[a,b]=V.all?yr():mon(V.ym);return list().filter(r=>inRange(r,a,b)&&(!V.cat||r.cat===V.cat)&&(!V.q||(r.name+r.no+r.reason).includes(V.q)))}
function vTab(){const q=rowsNow();return`${V.all?`<div class="mhd"><h2 style="min-width:0">${S.year}학년도 전체</h2></div>`:mhd()}<div class="filt"><button class="fc ${V.all?'on':''}" data-act="all">학년도 전체</button>${['',...CATS].map(c=>`<button class="fc ${V.cat===c?'on':''}" data-act="cat" data-v="${c}">${c||'모든 구분'}</button>`).join('')}<input type="search" id="q" placeholder="이름·사유 찾기" aria-label="이름·사유 찾기" value="${esc(V.q)}"><span class="sp"></span><button class="btn sm" data-act="tsv">표 복사</button><button class="btn pri sm" data-act="xlsx">엑셀로 저장</button></div><div id="tl">${tbl(q)}</div>`}
const tbl=q=>q.length?`<div class="tw tl"><table><thead><tr><th>번호</th><th>이름</th><th>날짜</th><th>일수</th><th>구분</th><th>사유</th><th>낸 서류</th><th>빠진 서류</th><th>나이스 입력</th></tr></thead><tbody>${q.map(r=>{const m=missing(r);return`<tr data-act="open" data-v="${esc(r.id)}"><td class="num">${r.no||''}</td><td class="nw"><b>${esc(r.name)}</b></td><td class="nw">${span(r)}</td><td class="num nw">${r.kind==='결석'?count(r)+'일':'-'}</td><td>${tag(r)}</td><td class="full">${esc(r.reason)}</td><td class="full mu">${r.docs.length?'<span class="ml">받음: </span>':''}${r.docs.map(esc).join(', ')}</td><td class="full">${m.length?`<span class="need"><span class="ml">빠짐: </span>${m.map(esc).join(', ')}</span>`:'<span class="good"><span class="ml">빠진 서류 </span>없음</span>'}</td><td class="full"><label class="ck" data-stop><input type="checkbox" data-neis="${esc(r.id)}" ${r.neis?'checked':''} aria-label="${esc(r.name)} 나이스 입력함"><span class="mu"><span class="ml">나이스 </span>입력함</span></label></td></tr>`}).join('')}</tbody></table></div>`:'<div class="card empty">해당하는 기록이 없습니다.</div>';
function vMiss(){const q=missAll().sort((a,b)=>due(a)<due(b)?-1:1);if(!q.length)return'<div class="card empty">빠진 서류가 없습니다.</div>';
  const g=new Map();for(const r of q){const k=r.no+r.name;if(!g.has(k))g.set(k,[]);g.get(k).push(r)}
  return`<div class="set">${[...g.values()].map(a=>`<div class="card" style="gap:0"><div class="row"><h2>${esc(nmOf(a[0]))}</h2><span class="sp"></span><button class="btn sm" data-act="msg" data-v="${esc(a[0].id)}">안내 문자 복사</button></div>${a.map(item).join('')}</div>`).join('')}</div>`}
const stuRows=(a,b)=>{const m=new Map(S.students.map(s=>[s.no+'|'+s.name,{no:s.no,name:s.name}]));for(const r of list()){const k=r.no+'|'+r.name;if(inRange(r,a,b)&&!m.has(k))m.set(k,{no:r.no,name:r.name})}
  return[...m.values()].sort((x,y)=>x.no-y.no).map(s=>{const q=list().filter(r=>r.no===s.no&&r.name===s.name&&inRange(r,a,b)),c={};for(const k of KINDS)for(const t of CATS)c[k+t]=q.filter(r=>r.kind===k&&r.cat===t).reduce((n,r)=>n+daysIn(r,a,b),0);return{...s,c,abs:CATS.reduce((n,t)=>n+c['결석'+t],0),miss:q.filter(r=>missing(r).length).length}})};
function vStu(){const[a,b]=V.st?mon(V.ym):yr(),q=stuRows(a,b),z=(n,x='')=>`<td class="num ${n?'':'z'} ${x}">${n||'·'}</td>`;
  return`${V.st?mhd():`<div class="mhd"><h2 style="min-width:0">${S.year}학년도 전체</h2></div>`}<div class="filt"><button class="fc ${V.st?'':'on'}" data-act="st" data-v="0">학년도 전체</button><button class="fc ${V.st?'on':''}" data-act="st" data-v="1">달마다</button><span class="sp"></span><button class="btn pri sm" data-act="xlsx">엑셀로 저장</button></div>
  <div class="tw st"><table><thead><tr><th rowspan="2">번호</th><th rowspan="2">이름</th><th colspan="4">결석(일)</th>${KINDS.slice(1).map(k=>`<th rowspan="2">${k}</th>`).join('')}<th rowspan="2">빠진 서류</th></tr><tr>${CATS.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${q.map(s=>`<tr data-act="who" data-v="${esc(s.name)}"><td class="num">${s.no||''}</td><td class="nw"><b>${esc(s.name)}</b></td>${CATS.map(t=>z(s.c['결석'+t])).join('')}${KINDS.slice(1).map(k=>z(CATS.reduce((n,t)=>n+s.c[k+t],0))).join('')}<td class="num">${s.miss?`<span class="need">${s.miss}건</span>`:'<span class="mu">·</span>'}</td></tr>`).join('')}</tbody></table></div>`}
function vSet(){const d=Vault.isDemo(),bk=S.bak?`마지막으로 옮기기 파일을 만든 날: ${S.bak}`:'아직 옮기기 파일을 만든 적이 없습니다.';
  return`<div class="set"><form class="card" id="sf"><h2>우리 반</h2><div class="two" style="grid-template-columns:1fr 1fr 1fr"><label>학년도<input name="year" inputmode="numeric" value="${S.year||''}"></label><label>학년<input name="grade" value="${esc(S.grade)}"></label><label>반<input name="ban" value="${esc(S.ban)}"></label></div>
  <label>명단 (한 줄에 한 명, 엑셀에서 복사해 붙여도 됩니다)<textarea name="stu" rows="9" placeholder="1 김하늘&#10;2 박바다">${esc(S.students.map(s=>s.no+' '+s.name).join('\n'))}</textarea></label>
  <label>학교가 쉬는 날 (재량휴업일·방학)<textarea name="off" style="min-height:76px" placeholder="2027-01-06 ~ 2027-03-01&#10;2027-05-04">${esc(S.off)}</textarea></label><button class="btn pri">저장</button></form>
  <div style="display:grid;gap:14px"><form class="card" id="rf"><h2>서류 규칙</h2><label>결석한 날부터 며칠 안에 내나요<input name="due" type="number" min="1" max="60" value="${S.due}"></label><label>며칠 이상이면 병원 서류가 꼭 있어야 하나요<input name="cert" type="number" min="1" max="30" value="${S.cert}"></label><label class="ck"><input type="checkbox" name="etcDocs" ${S.etcDocs?'checked':''}>지각·조퇴·결과도 서류를 챙깁니다</label><p class="mu">처음 값은 학교생활기록부 기재요령의 5일 이내, 2일 이내 단기결석 기준입니다. 학교 규정이 다르면 바꾸세요.</p><button class="btn pri">저장</button></form>
  <div class="card"><h2>잠금</h2><label>손대지 않으면 잠그기<select id="lk">${LOCKS.map(n=>`<option value="${n}" ${n===S.lock?'selected':''}>${n}분 뒤</option>`).join('')}</select></label><p class="mu">다른 앱으로 나갔다가 30초 뒤에 돌아와도 잠깁니다.</p>${d?'':'<button class="btn" data-act="pw">비밀번호 바꾸기</button>'}</div></div>
  <div style="display:grid;gap:14px"><div class="card"><h2>휴대폰 ↔ 컴퓨터 옮기기</h2><p class="mu">휴대폰에서 찍고 컴퓨터에서 정리할 때, 그리고 보관용으로 씁니다. 파일도 잠겨 있어 비밀번호 없이는 열리지 않습니다.</p>${d?'<p class="mu">예시판에서는 쓸 수 없습니다.</p>':`<button class="btn pri" data-act="pack">옮기기 파일 만들기</button><button class="btn" data-act="import">옮기기 파일 가져와 합치기</button><p class="mu">${bk}</p>`}</div>
  <div class="card"><h2>사진과 기록 지우기</h2><label class="ck"><input type="checkbox" id="kp" ${S.keep?'checked':''}>확인을 마친 사진도 보관합니다</label><p class="mu">끄면 표에 옮긴 뒤 사진은 바로 지워집니다.</p><button class="btn" data-act="purge">보관한 사진 모두 지우기</button>${d?'':'<button class="btn bad" data-act="wipe">기록까지 전부 지우기</button>'}</div></div></div>`}

/* ---------- 확인·입력 창 ---------- */
const blank=(o={})=>({id:uid(),no:0,name:'',kind:'결석',cat:'',from:V.day,to:V.day,days:0,reason:'',docs:[],imgs:[],waive:false,neis:false,memo:'',up:0,...o});
const adj=(a,b)=>a.from<=plus(b.to,3)&&a.to>=plus(b.from,-3);
function matches(){return E.base?[]:list().filter(r=>r.name===E.rec.name&&r.no===E.rec.no&&E.rec.name&&E.rec.from&&adj(r,E.rec)).sort((a,b)=>(b.from<=E.rec.to&&b.to>=E.rec.from)-(a.from<=E.rec.to&&a.to>=E.rec.from))}
function edit(rec,imgs,inbox,o={}){E={rec:structuredClone(rec),imgs:imgs||[],inbox:inbox||null,base:o.base||false,attach:o.attach??null,g:o.g||{},note:o.note||'',touched:!!o.touched,mask:null,z:0};
  if(!ed.open)ed.showModal();drawEd();ed.scrollTop=0}
const curMatch=()=>{const m=matches();return m.length&&E.attach!==false&&E.inbox?m[0]:null};
function drawEd(){const r=E.rec,m=curMatch(),all=matches(),i=E.inbox?X.filter(x=>x.st!=='wait').findIndex(x=>x.id===E.inbox)+1:0,n=X.filter(x=>x.st!=='wait').length,g=k=>E.g[k]?'guess':'';
  const chips=(k,a)=>`<div class="chips">${a.map(c=>`<button type="button" class="fc ${r[k]===c?'on':''}" data-ed="${k}" data-v="${c}" aria-pressed="${r[k]===c}">${c}</button>`).join('')}</div>`;
  const known=S.students.some(s=>s.no===r.no&&s.name===r.name);
  ed.innerHTML=`<div class="edh"><h2>${E.inbox?`서류 확인 ${i}/${n}`:E.base?'기록 고치기':'직접 입력'}</h2><span class="sp"></span>${E.base?'<button class="btn sm bad" data-ed="del">기록 지우기</button>':''}<button class="btn sm" data-ed="close">닫기</button></div>
  <div class="edb ${E.imgs.length?'':'solo'}">${E.imgs.length?`<div class="pics">${E.imgs.map((p,j)=>`<div><div class="pic ${E.mask===j?'mask':''}" data-pic="${j}"><img alt="서류 사진 ${j+1}" data-img="${esc(p.id)}"></div><div class="row" style="margin-top:6px"><select data-ptype="${j}" style="width:auto;flex:1;min-width:140px" class="${g('type')}" aria-label="서류 종류"><option value="">서류 종류 고르기</option>${DOCS.map(d=>`<option ${p.type===d?'selected':''}>${d}</option>`).join('')}</select><button type="button" class="btn sm" data-ed="rot" data-v="${j}">돌리기</button><button type="button" class="btn sm ${E.mask===j?'pri':''}" data-ed="mask" data-v="${j}">${E.mask===j?'가리기 끝':'가리기'}</button><button type="button" class="btn sm bad" data-ed="delimg" data-v="${j}">사진 빼기</button></div></div>`).join('')}${E.note?`<p class="mu">${esc(E.note)}</p>`:''}</div>`:''}
  <div class="edf">${Object.values(E.g).some(Boolean)?'<div class="box y">노란 칸은 글씨가 흐려 짐작한 곳입니다. 사진과 맞는지 봐 주세요.</div>':''}
  <div><div class="fl">학생</div><select data-f="stu" class="${g('stu')}"><option value="">학생 고르기</option>${r.name&&!known?`<option value="*" selected>${esc(nmOf(r))}</option>`:''}${S.students.map((s,j)=>`<option value="${j}" ${s.no===r.no&&s.name===r.name?'selected':''}>${s.no}번 ${esc(s.name)}</option>`).join('')}</select></div>
  ${m?`<div class="box g"><b>${span(m)} ${esc(m.cat+m.kind)}</b> 기록이 이미 있습니다. 저장하면 이 서류를 그 기록에 붙입니다.${(m.from!==r.from||m.to!==r.to)&&!E.g.date?`<label class="ck" style="margin-top:8px"><input type="checkbox" data-f="redate" ${E.redate?'checked':''}>기록 날짜를 서류에 적힌 ${span(r)}로 바꾸기</label>`:''}<br><button type="button" class="lnk" data-ed="apart">따로 새 기록으로 만들기</button></div>`
  :`${E.inbox&&all.length&&E.attach===false?'<div><button type="button" class="lnk" data-ed="together">이미 있는 기록에 붙이기</button></div>':''}
  <div><div class="fl">무엇</div>${chips('kind',KINDS)}</div>
  <div><div class="fl">구분</div><div class="${E.g.cat?'box y':''}">${chips('cat',CATS)}</div></div>
  <div><div class="two"><label>시작<input type="date" data-f="from" class="${g('date')}" value="${esc(r.from)}"></label><label>끝<input type="date" data-f="to" class="${g('date')}" value="${esc(r.to)}"></label><label>수업일<input type="number" min="1" data-f="days" value="${r.kind==='결석'&&r.from?count(r):''}" ${r.kind==='결석'?'':'disabled'}></label></div></div>
  <div><div class="fl">사유</div><input data-f="reason" class="${g('reason')}" maxlength="80" value="${esc(r.reason)}" placeholder="직접 쓰거나 아래에서 고르기"><div class="chips" style="margin-top:6px">${REASONS.map(t=>`<button type="button" class="fc" data-ed="rsn" data-v="${t}">${t}</button>`).join('')}</div></div>
  <div><div class="fl">받은 서류 <span class="mu" style="font-weight:400">종이로 받은 것도 눌러 두세요</span></div><div class="chips">${DOCS.map(d=>{const h=docsNow().includes(d);return`<button type="button" class="fc ${h?'on':''}" data-ed="doc" data-v="${d}" aria-pressed="${h}">${d}</button>`}).join('')}</div></div>
  <div id="ms">${msBox()}</div>
  <label class="ck"><input type="checkbox" data-f="waive" ${r.waive?'checked':''}>서류를 더 받지 않아도 됩니다 (학기 초 진단서로 대신하는 경우 등)</label>
  <div><div class="fl">메모</div><input data-f="memo" maxlength="200" value="${esc(r.memo)}"></div>`}</div></div>
  <div class="edft">${E.inbox?'<button class="btn bad" data-ed="drop">이 사진 버리기</button>':E.base&&!m?'<button class="btn" data-ed="addimg">서류 사진 더하기</button>':''}<span class="sp"></span><button class="btn pri" data-ed="save">${m?'이 기록에 붙이기':E.inbox&&n>1?'저장하고 다음':'저장'}</button></div>`;
  for(const im of ed.querySelectorAll('[data-img]'))imgSrc(im.dataset.img).then(u=>{if(u)im.src=u}).catch(()=>{})}
const docsNow=()=>[...new Set([...E.rec.docs,...E.imgs.map(p=>p.type).filter(Boolean)])];
const msBox=()=>{const r={...E.rec,docs:docsNow()};if(!r.cat||!r.from)return'';const m=missing(r);return m.length?`<div class="box r"><b>빠진 서류:</b> ${m.map(esc).join(', ')} · ${mdw(due(r))}까지</div>`:'<div class="box g">빠진 서류가 없습니다.</div>'};
const reMs=()=>{const b=$('#ms');if(b)b.innerHTML=msBox()};
const keepScroll=()=>{const t=ed.scrollTop;drawEd();ed.scrollTop=t};
ed.addEventListener('input',e=>{const f=e.target.dataset.f,r=E&&E.rec;if(!r)return;E.touched=true;
  if(f==='reason'){r.reason=e.target.value;E.g.reason=false;e.target.classList.remove('guess');reMs()}else if(f==='memo')r.memo=e.target.value;else if(f==='days'){r.days=Math.min(200,Math.max(0,parseInt(e.target.value)||0));reMs()}});
ed.addEventListener('change',e=>{const f=e.target.dataset.f,v=e.target.value;if(!E)return;const r=E.rec;E.touched=true;
  if(f==='stu'){const s=S.students[v];if(s){r.no=s.no;r.name=s.name}E.g.stu=false;E.attach=null;keepScroll()}
  else if(f==='from'||f==='to'){if(!v)return;r[f]=v;if(r.to<r.from)r[f==='from'?'to':'from']=v;r.days=0;E.g.date=false;keepScroll()}
  else if(f==='redate')E.redate=e.target.checked;
  else if(f==='waive'){r.waive=e.target.checked;reMs()}
  else if(e.target.dataset.ptype!==undefined){const p=E.imgs[e.target.dataset.ptype];r.docs=r.docs.filter(d=>d!==p.type);p.type=v;E.g.type=false;keepScroll()}});
ed.addEventListener('cancel',e=>{e.preventDefault();closeEd()});
ed.addEventListener('click',async e=>{const b=e.target.closest('[data-ed]');if(!b||!E||b.disabled)return;const a=b.dataset.ed,v=b.dataset.v,r=E.rec;if(a!=='close')E.touched=true;
  if(a==='kind'||a==='cat'){r[a]=v;E.g[a]=false;if(a==='kind'&&v!=='결석')r.to=r.from;keepScroll()}
  else if(a==='rsn'){r.reason=v;E.g.reason=false;if(!r.cat||E.g.cat){r.cat=/독감|코로나|생리|체험|경조|대회/.test(v)?'인정':/감기|복통|두통|병원/.test(v)?'질병':v==='늦잠'?'미인정':'기타';E.g.cat=false}keepScroll()}
  else if(a==='doc'){if(docsNow().includes(v)){r.docs=r.docs.filter(d=>d!==v);if(E.imgs.some(p=>p.type===v))toast('사진으로 붙은 서류입니다. 사진 아래에서 종류를 바꾸세요.')}else r.docs.push(v);keepScroll()}
  else if(a==='apart'){E.attach=false;keepScroll()}else if(a==='together'){E.attach=null;keepScroll()}
  else if(a==='close')closeEd();
  else if(a==='rot'){b.disabled=true;const p=E.imgs[v],k=Reader.turn(await Reader.load(new Blob([await Vault.getBytes('img:'+p.id)])),90);await setImg(p.id,await Reader.blobOf(k,.86));if(E)keepScroll()}
  else if(a==='mask'){E.mask=E.mask===+v?null:+v;keepScroll();if(E.mask!==null)toast('가릴 곳을 손가락이나 마우스로 끌어 주세요.')}
  else if(a==='delimg'){if(E.inbox)return dropX();if(!await ask('<h2>이 사진을 뺄까요?</h2><p>사진은 바로 지워집니다.</p>','빼기',{bad:1}))return;const p=E.imgs.splice(v,1)[0];r.imgs=E.imgs;const o=R.get(r.id);if(o){o.imgs=o.imgs.filter(q=>q.id!==p.id);await saveR(o)}await delImg(p.id);E.mask=null;keepScroll()}
  else if(a==='drop')dropX();
  else if(a==='addimg'){if(!await saveEd(true))return;V.to=r.id;const w=await ask('<h2>서류 사진 더하기</h2><label class="ck"><input type="radio" name="w" value="cam" checked>지금 찍기</label><label class="ck"><input type="radio" name="w" value="file">파일에서 고르기</label>','다음');if(w)w.w==='cam'?shoot():pick($('#fIn'))}
  else if(a==='del'){if(!await ask(`<h2>${esc(nmOf(r))} ${span(r)} 기록을 지울까요?</h2><p>붙은 사진도 함께 지워집니다.</p>`,'지우기',{bad:1}))return;for(const p of R.get(r.id).imgs)await delImg(p.id);await saveR({id:r.id,del:true});shutEd();toast('지웠습니다.')}
  else if(a==='save'){b.disabled=true;try{if(!await saveEd())b.disabled=false}catch(x){b.disabled=false;toast(saveErr(x))}}});
const saveErr=x=>/quota/i.test(x&&x.name||'')?'저장 공간이 꽉 찼습니다. 설정에서 보관한 사진을 지워 주세요.':'저장하지 못했습니다. 다시 눌러 주세요.';
const shutEd=()=>{E=null;ed.close();ed.innerHTML='';draw()};
async function closeEd(){if(E&&E.touched&&!E.inbox&&!await ask('<h2>저장하지 않고 닫을까요?</h2>','닫기'))return;
  if(E&&E.inbox&&E.touched){const x=X.find(x=>x.id===E.inbox);if(x){x.rec=E.rec;x.g=E.g;x.type=E.imgs[0]&&E.imgs[0].type;await saveX(x)}}if(E)shutEd()}
async function dropX(){if(!await ask('<h2>이 사진을 버릴까요?</h2>','버리기',{bad:1}))return;const x=X.find(x=>x.id===E.inbox);await delImg(x.img);await Vault.del('inbox:'+x.id);X=X.filter(o=>o!==x);next()}
async function saveEd(stay){const r=E.rec,m=curMatch(),bad=!r.name?'학생을 골라 주세요.':m?'':!r.cat?'구분을 골라 주세요.':!r.from||!r.to?'날짜를 넣어 주세요.':'';if(bad){toast(bad);return false}
  if(E.inbox&&E.imgs[0]&&!E.imgs[0].type&&S.keep===false){toast('서류 종류를 골라 주세요.');return false}
  const docs=docsNow(),imgs=S.keep?E.imgs.map(p=>({id:p.id,type:p.type})):[];let o;
  if(m){o=m;o.docs=[...new Set([...o.docs,...E.imgs.map(p=>p.type).filter(Boolean)])];o.imgs=[...o.imgs,...imgs];o.reason=o.reason||r.reason;if(E.redate){o.from=r.from;o.to=r.to;o.days=0}}else{o={...r,docs,imgs,days:r.kind!=='결석'||r.days===daysOf(r.from,r.to)?0:r.days}}
  await saveR(o);if(!S.keep)for(const p of E.imgs)await delImg(p.id);
  if(E.inbox){await Vault.del('inbox:'+E.inbox);X=X.filter(x=>x.id!==E.inbox)}
  V.day=o.from;V.ym=o.from.slice(0,7);toast(m?`${o.name} 기록에 붙였습니다.`:`${o.name} 저장했습니다.`);
  if(stay){E=null;ed.close();ed.innerHTML='';draw()}else if(E.inbox)next();else shutEd();return true}
function next(){const x=X.find(x=>x.st!=='wait');E=null;if(x)review(x);else{if(ed.open)ed.close();ed.innerHTML='';draw()}}
function review(x){let rec=x.rec;const to=x.to&&R.get(x.to);if(to&&!to.del&&!rec.touched){rec={...rec,no:to.no,name:to.name,from:to.from,to:to.to}}
  edit(rec,[{id:x.img,type:x.type}],x.id,{g:{...x.g,...(to?{stu:false,date:false}:{})},note:x.note})}
/* 가리기: 끌어서 네모를 그리면 사진 자체를 검게 덮어 다시 저장한다(되돌릴 수 없음) */
let mk=null;
ed.addEventListener('pointerdown',e=>{const p=e.target.closest('.pic.mask');if(!p)return;e.preventDefault();const b=p.getBoundingClientRect(),d=document.createElement('div');d.className='bx';p.append(d);mk={p,b,d,x:e.clientX-b.left,y:e.clientY-b.top,j:+p.dataset.pic};p.setPointerCapture(e.pointerId)});
ed.addEventListener('pointermove',e=>{if(!mk)return;const x=Math.max(0,Math.min(mk.b.width,e.clientX-mk.b.left)),y=Math.max(0,Math.min(mk.b.height,e.clientY-mk.b.top));mk.r={x:Math.min(x,mk.x),y:Math.min(y,mk.y),w:Math.abs(x-mk.x),h:Math.abs(y-mk.y)};mk.d.style.cssText=`left:${mk.r.x}px;top:${mk.r.y}px;width:${mk.r.w}px;height:${mk.r.h}px`});
const mkEnd=async()=>{const m=mk;mk=null;if(!m)return;if(!m.r||m.r.w<6||m.r.h<4){m.d.remove();return}const p=E.imgs[m.j],c=await Reader.load(new Blob([await Vault.getBytes('img:'+p.id)])),k=c.width/m.b.width;Reader.paint(c,[{x:m.r.x*k,y:m.r.y*k,w:m.r.w*k,h:m.r.h*k}]);await setImg(p.id,await Reader.blobOf(c,.86));const im=ed.querySelector(`[data-img="${p.id}"]`);if(im)im.src=await imgSrc(p.id);m.d.remove()};
ed.addEventListener('pointerup',mkEnd);ed.addEventListener('pointercancel',()=>{if(mk){mk.d.remove();mk=null}});

/* ---------- 넣기 ---------- */
async function take(blobs){const to=V.to||null;V.to=null;for(const b of blobs){const id=uid(),img=uid();await setImg(img,b);const x={id,img,t:Date.now()+X.length/1000,st:'wait',to,rec:blank({from:now(),to:now()}),g:{},type:''};X.push(x);await saveX(x)}draw();work()}
async function addFiles(fs){const out=[];for(const f of fs){try{if(/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name)){toast('PDF를 여는 중입니다.');const p=await Reader.pdf(f);out.push(...p);if(p.total>p.length)toast(`${p.total}쪽 가운데 앞 ${p.length}쪽만 넣었습니다.`)}
    else if(/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i.test(f.name))out.push(await Reader.blobOf(await Reader.load(f,2600),.88));else toast(`${f.name}: 사진이나 PDF로 저장해서 넣어 주세요.`)}
    catch(e){toast(/password/i.test(e&&e.name||'')?`${f.name}: 암호가 걸린 PDF입니다. 암호를 풀고 넣어 주세요.`:`${f.name}: 열지 못했습니다. 화면을 찍은 사진으로 넣어 주세요.`)}}
  if(out.length&&Vault.isOpen())try{await take(out)}catch(e){toast(saveErr(e))}}
async function work(){if(busy)return;busy=true;const demo=Vault.isDemo();try{for(;;){const x=X.find(x=>x.st==='wait');if(!x||!Vault.isOpen())break;
    const b=await Vault.getBytes('img:'+x.img);let o=null;try{o=b&&await Reader.read(new Blob([b]),S.students,now())}catch(e){if(!Vault.isOpen())return}
    if(!Vault.isOpen()||Vault.isDemo()!==demo||!X.includes(x))return;
    if(o){await setImg(x.img,o.blob);const r=x.rec,g=x.g;x.type=o.type;g.type=!o.type;if(o.student){r.no=o.student.s.no;r.name=o.student.s.name;g.stu=!o.student.sure}else g.stu=true;
      if(o.date){r.from=o.date.from;r.to=o.date.to;if(o.date.n>1){let k=r.from,n=1;while(n<o.date.n&&n<60){k=plus(k,1);if(!isOff(k))n++}r.to=k}g.date=!o.date.sure}else g.date=true;
      r.kind=o.kind;if(o.cat){r.cat=o.cat.v;g.cat=!o.cat.sure}else g.cat=true;if(o.reason){r.reason=o.reason.v;g.reason=!o.reason.sure}
      x.note=o.masked?'주민등록번호 뒷자리로 보이는 곳을 검게 가렸습니다. 덜 가려졌으면 "가리기"로 덮어 주세요.':'주민등록번호가 보이면 "가리기"로 덮어 주세요.'}
    else{x.g={type:true,stu:true,date:true,cat:true};x.note='글자를 읽지 못했습니다. 사진을 보고 채워 주세요.'}
    x.st='ok';await saveX(x);if(!ed.open)draw()}}catch(e){if(Vault.isOpen())toast(saveErr(e))}finally{busy=false}}
$('#fIn').onchange=e=>{grace=0;touch();const f=[...e.target.files];if(f.length)addFiles(f)};
$('#fCam').onchange=$('#fIn').onchange;for(const i of ['#fIn','#fCam','#fBak'])$(i).addEventListener('cancel',()=>{grace=0;touch();V.to=null});
addEventListener('dragover',e=>{if(Vault.isOpen()){e.preventDefault();document.body.classList.add('drop')}});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drop')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drop');if(Vault.isOpen()&&!ed.open&&!dg.open)addFiles([...e.dataTransfer.files])});
addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])];if(f.length&&Vault.isOpen()&&!ed.open&&!dg.open)addFiles(f)});

/* 앱 안 카메라: 휴대폰 사진첩에 서류 사진이 남지 않게 한다 */
let stream=null;const camOff=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}};
async function shoot(){try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}}})}catch(e){toast('카메라 권한이 없어 휴대폰 기본 카메라로 엽니다.');return pick($('#fCam'))}
  if(!Vault.isOpen())return camOff();const got=[];cam.innerHTML='<video autoplay playsinline muted></video><div class="cb"><button class="btn" id="cx">닫기</button><button class="sh" id="cs" aria-label="찍기"></button><button class="btn" id="cd">끝 (0장)</button></div>';const v=cam.querySelector('video');v.srcObject=stream;cam.showModal();
  const end=ok=>{camOff();if(cam.open)cam.close();cam.innerHTML='';if(ok&&got.length)take(got).catch(e=>toast(saveErr(e)));else V.to=null};
  $('#cs').onclick=async()=>{if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);v.style.opacity=.2;setTimeout(()=>v.style.opacity=1,120);got.push(await Reader.blobOf(c,.9));const d=$('#cd');if(d)d.textContent=`끝 (${got.length}장)`};
  $('#cd').onclick=()=>end(true);$('#cx').onclick=async()=>{if(!got.length||await ask(`<h2>찍은 ${got.length}장을 버릴까요?</h2>`,'버리기',{bad:1}))end(false)};cam.oncancel=e=>{e.preventDefault();$('#cx')&&$('#cx').click()}}

/* ---------- 엑셀·복사·문자 ---------- */
const HEAD=['번호','이름','시작일','종료일','일수','종류','구분','사유','낸 서류','빠진 서류','제출 기한','나이스 입력','메모'];
const line=(r,why)=>{const m=missing(r);return[r.no||'',r.name,r.from,r.to,r.kind==='결석'?count(r):'',r.kind,r.cat+r.kind,why?r.reason:'',r.docs.join(', '),m.join(', '),m.length?due(r):'',r.neis?'O':'',why?r.memo:'']};
async function excel(){const v=await ask(`<h2>엑셀로 저장</h2><label>기간<select name="t"><option value="m">${+V.ym.slice(0,4)}년 ${+V.ym.slice(5)}월</option><option value="y" ${V.all||V.tab==='stu'&&!V.st?'selected':''}>${S.year}학년도 전체</option></select></label><label class="ck"><input type="checkbox" name="why" checked>사유와 메모도 넣기</label><p class="mu">엑셀 파일은 잠기지 않습니다. 다른 사람에게 줄 때는 사유를 빼고 저장하세요.</p>`,'저장');if(!v)return;
  const[a,b]=v.t==='y'?yr():mon(V.ym),T=`${v.t==='y'?S.year+'학년도':`${+V.ym.slice(0,4)}년 ${+V.ym.slice(5)}월`} ${cls()}`.trim(),q=list().filter(r=>inRange(r,a,b)),cut=x=>v.why?x:x.filter((_,i)=>i!==7&&i!==12);
  save(makeXlsx([{name:'결석 목록',title:T+' 결석 목록',cols:cut([6,10,12,12,6,7,11,26,28,26,12,8,20]),rows:[cut(HEAD),...q.map(r=>cut(line(r,v.why)))]},
  {name:'학생별 집계',title:T+' 학생별 집계',cols:[6,10,...Array(16).fill(8),10],rows:[['번호','이름',...KINDS.flatMap(k=>CATS.map(c=>c+' '+k)),'결석 합계'],...stuRows(a,b).map(s=>[s.no||'',s.name,...KINDS.flatMap(k=>CATS.map(c=>s.c[k+c])),s.abs])]},
  {name:'빠진 서류',title:T+' 빠진 서류',cols:[6,10,24,12,36,12],rows:[['번호','이름','날짜','구분','빠진 서류','제출 기한'],...q.filter(r=>missing(r).length).map(r=>[r.no||'',r.name,span(r),r.cat+r.kind,missing(r).join(', '),due(r)])]}]),`${T.replace(/\s/g,'_')}_결석정리.xlsx`);toast('엑셀 파일을 저장했습니다.')}
const msg=r=>{const q=missAll().filter(x=>x.no===r.no&&x.name===r.name);return`안녕하세요. ${cls()?cls()+' ':''}담임입니다.\n${r.name} 학생의 아래 서류가 아직 들어오지 않아 안내드립니다.\n\n${q.map(x=>`${span(x)} ${x.kind}\n${missing(x).map(m=>'- '+m).join('\n')}\n제출 기한: ${mdw(due(x))}${late(x)?' (지남)':''}`).join('\n\n')}\n\n학생 편에 보내 주시면 됩니다. 감사합니다.`};

/* ---------- 옮기기 ---------- */
async function pack(){const b=await Vault.pack(),n=`결석줍줍_옮기기_${now()}.txt`;S.bak=now();S.dirty=0;await saveS();const f=new File([b],n,{type:'text/plain'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){grace=Date.now()+4*6e4;try{await navigator.share({files:[f]});draw();return}catch(e){if(e.name==='AbortError')return}}save(b,n);draw();toast('옮기기 파일을 저장했습니다.')}
$('#fBak').onchange=async e=>{grace=0;touch();const f=e.target.files[0];if(!f)return;const open=Vault.isOpen();let P;
  const v=await ask(`<h2>옮기기 파일 열기</h2><p class="mu">${esc(f.name)}</p><label>이 파일을 만든 기기의 비밀번호<input type="password" name="p" autocomplete="off"></label>`,'열기',{err:1,check:async v=>{try{P=await Vault.readPack(f,v.p)}catch(x){return'결석줍줍 옮기기 파일이 아니거나 깨진 파일입니다.'}return P?'':'비밀번호가 맞지 않습니다.'}});if(!v||!P)return;
  try{if(!open){await Vault.install(P);await enter();toast('옮겨 왔습니다. 비밀번호는 이전 기기와 같습니다.');return}
    let n=0;const by=new Map(P.names.map(o=>[o.name,o])),cp=async id=>{const o=by.get('img:'+id);if(o&&!await Vault.getBytes('img:'+id))await Vault.putBytes('img:'+id,await P.bytes(o))};
    for(const o of P.names)if(o.name.startsWith('rec:')){const r=await P.json(o),c=R.get(r.id);if(c&&c.up>=r.up)continue;if(!r.del){for(const p of r.imgs)await cp(p.id)}else if(c&&c.imgs)for(const p of c.imgs)await delImg(p.id);if(c||!r.del)n++;R.set(r.id,r);await Vault.put('rec:'+r.id,r)}
      else if(o.name.startsWith('inbox:')){const x=await P.json(o);if(X.some(y=>y.id===x.id)||[...R.values()].some(r=>(r.imgs||[]).some(p=>p.id===x.img)))continue;await cp(x.img);X.push(x);await saveX(x);n++}
      else if(o.name==='cfg'&&!S.students.length){const c=await P.json(o);S={...S,...c,lock:S.lock}}
    await saveS();draw();work();toast(n?`${n}건을 합쳤습니다.`:'새로 합칠 기록이 없습니다.')}catch(x){toast(saveErr(x))}};

/* ---------- 누르기 ---------- */
const parseStu=t=>{const o=[];let n=0;for(const l of t.split('\n')){const c=l.replace(/\d+\s*학년|\d+\s*반(?=\s|\t)/g,' ').trim();if(!c)continue;const nm=(c.match(/[가-힣]{2,}|[A-Za-z][A-Za-z .'-]+/g)||[]).filter(x=>!/^(남|여|번호|이름|성명|남자|여자|성별)$/.test(x))[0];if(!nm)continue;const d=/(?<!\d)(\d{1,2})(?!\d)/.exec(c);n=d?+d[1]:n+1;o.push({no:n,name:nm.trim()})}return o.sort((a,b)=>a.no-b.no)};
app.addEventListener('submit',async e=>{const f=e.target;if(f.id==='gf')return;e.preventDefault();if(f.id==='sf'){S.year=Math.min(2099,Math.max(2020,parseInt(f.year.value)||+now().slice(0,4)));S.grade=f.grade.value.trim();S.ban=f.ban.value.trim();S.students=parseStu(f.stu.value);S.off=f.off.value;await saveS();draw();toast(`학생 ${S.students.length}명을 저장했습니다.`)}
  if(f.id==='rf'){S.due=Math.max(1,parseInt(f.due.value)||5);S.cert=Math.max(1,parseInt(f.cert.value)||3);S.etcDocs=f.etcDocs.checked;await saveS();draw();toast('규칙을 저장했습니다.')}});
app.addEventListener('change',async e=>{const t=e.target;if(t.dataset.neis){const r=R.get(t.dataset.neis);r.neis=t.checked;await saveR(r)}if(t.id==='lk'){S.lock=+t.value;await saveS();toast(`${S.lock}분 뒤에 잠급니다.`)}if(t.id==='kp'){S.keep=t.checked;await saveS()}});
app.addEventListener('input',e=>{if(e.target.id==='q'){V.q=e.target.value.trim();$('#tl').innerHTML=tbl(rowsNow())}});
app.addEventListener('click',async e=>{if(e.target.closest('[data-stop]'))return;const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,v=b.dataset.v;
  if(a==='demo')return demo();if(a==='import')return pick($('#fBak'));
  if(a==='forgot'){const o=await ask('<h2>복구 코드로 열기</h2><p>처음에 적어 둔 복구 코드를 비밀번호 칸에 그대로 넣으면 열립니다. 새 비밀번호도 바로 정할 수 있습니다.</p><p class="mu">복구 코드도 없다면 기록을 열 방법이 없습니다. 이때는 이 기기의 기록을 지우고 새로 시작합니다.</p>','기록 지우고 새로 시작',{bad:1,no:'닫기'});if(o)wipe();return}
  if(!Vault.isOpen())return;
  if(a==='lock')lock('');else if(a==='tab'){V.tab=v;V.cat='';V.q='';draw();scrollTo(0,0)}
  else if(a==='mv'){if(v==='0'){V.ym=now().slice(0,7);V.day=now()}else V.ym=+v>0?plus(mon(V.ym)[1],1).slice(0,7):plus(V.ym+'-01',-1).slice(0,7);draw()}
  else if(a==='day'){V.day=v;draw();if(innerWidth<=900)$('#day').scrollIntoView({block:'nearest',behavior:'smooth'})}
  else if(a==='all'){V.all=!V.all;draw()}else if(a==='cat'){V.cat=v;draw()}else if(a==='st'){V.st=+v;draw()}
  else if(a==='who'){V.tab='tab';V.all=true;V.cat='';V.q=v;draw()}
  else if(a==='open'){const r=R.get(v);edit(r,structuredClone(r.imgs),null,{base:true})}
  else if(a==='new')edit(blank(v?{from:v,to:v}:V.tab==='cal'?{}:{from:now(),to:now()}));
  else if(a==='shoot')shoot();else if(a==='file')pick($('#fIn'));else if(a==='review')next();
  else if(a==='xlsx')excel();else if(a==='tsv')copy([HEAD,...rowsNow().map(r=>line(r,1))].map(l=>l.map(c=>String(c).replace(/[\t\n]/g,' ')).join('\t')).join('\n'),'표를 복사했습니다. 엑셀에 붙여 넣으세요.');
  else if(a==='msg')copy(msg(R.get(v)),'안내 문자를 복사했습니다. 사유는 넣지 않았습니다.');
  else if(a==='pw')newPw();else if(a==='pack')pack();else if(a==='wipe')wipe();
  else if(a==='purge'){if(!await ask('<h2>보관한 사진을 모두 지울까요?</h2><p>표와 달력의 기록은 그대로 남습니다.</p>','지우기',{bad:1}))return;for(const r of list())if(r.imgs.length){for(const p of r.imgs)await delImg(p.id);r.imgs=[];await saveR(r)}draw();toast('사진을 지웠습니다.')}
  else if(a==='sample')sample()});
async function wipe(){const v=await ask('<h2>모두 지웁니다</h2><p>이 기기의 기록과 사진이 전부 사라지고 되돌릴 수 없습니다. 계속하려면 <b>삭제</b>라고 써 주세요.</p><label>확인<input name="t" autocomplete="off"></label>','모두 지우기',{bad:1,err:1,check:v=>v.t.trim()==='삭제'?'':'"삭제"라고 써 주세요.'});if(!v)return;await Vault.wipe();Reader.stop();fresh();gate();toast('모두 지웠습니다.')}

/* ---------- 예시판 ---------- */
async function demo(){Vault.demo();fresh();S={...DEF,year:+now().slice(0,4)-(now().slice(5,7)<'03'?1:0),grade:'2',ban:'3',students:'강하람 권도현 김도윤 김서아 김하진 문지호 박서연 박시우 배준서 손예린 신유나 오민재 윤채원 이하준 임수빈 장태오 정다은 조은성 최지우 한결'.split(' ').map((name,i)=>({no:i+1,name}))};readOff();await Vault.put('cfg',S);
  const back=n=>{let k=now();while(n>0||isOff(k)){k=plus(k,-1);if(!isOff(k))n--}return k},add=async(n,a,b,cat,reason,docs,kind='결석',o={})=>{const s=S.students[n-1],r=blank({no:s.no,name:s.name,from:back(a),to:back(b),cat,reason,docs,kind,...o});await saveR(r)};
  await add(3,12,8,'인정','독감',['결석신고서','진료확인서'],'결석',{neis:true});await add(7,6,5,'질병','감기·몸살',['결석신고서']);await add(14,5,4,'인정','교외체험학습(가족여행)',['체험학습 신청서']);await add(11,3,3,'질병','복통',['결석신고서','처방전']);await add(19,3,3,'미인정','늦잠',[],'지각');await add(5,1,1,'질병','두통',[]);await add(9,1,1,'질병','병원 진료',['진료확인서'],'조퇴');await add(16,2,0,'질병','장염',['결석신고서','처방전']);await add(2,0,0,'기타','가정 사정',['결석신고서','학부모 의견서']);
  V.day=back(3);V.ym=V.day.slice(0,7);draw();scrollTo(0,0)}
function sample(){const c=document.createElement('canvas');c.width=1500;c.height=1900;const g=c.getContext('2d'),t=(s,x,y,z=36,w='')=>{g.font=`${w} ${z}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;g.fillText(s,x,y)};g.fillStyle='#fdfdfb';g.fillRect(0,0,1500,1900);g.fillStyle='#222';t('진 료 확 인 서',530,190,64,'bold');
  const b=now(),d=K=>`${K.slice(0,4)}년 ${+K.slice(5,7)}월 ${+K.slice(8)}일`,s=S.students[4]||{name:'김하진'};let a=b;while(isOff(a)||a===b)a=plus(a,-1);[['환자 성명',s.name],['주민등록번호','120415-3000000'],['병명','급성 편두통'],['진료기간',`${d(a)} ~ ${d(a)}`],['비고','안정이 필요함']].forEach(([k,v],i)=>{const y=290+i*120;g.strokeStyle='#444';g.lineWidth=2;g.strokeRect(120,y,1260,120);g.beginPath();g.moveTo(450,y);g.lineTo(450,y+120);g.stroke();t(k,150,y+74);t(v,490,y+74)});t('위와 같이 진료하였음을 확인합니다.',150,1010);t(`발행일 ${d(b)}`,560,1150);t('예시의원 (지어낸 서류입니다)',820,1290);
  Reader.blobOf(c,.9).then(b=>take([b]))}

try{if(top!==self)void top.location.href}catch(e){document.body.textContent='이 화면은 다른 사이트 안에서 열 수 없습니다.';return}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
gate();
})();
