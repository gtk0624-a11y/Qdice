/* =====================================================================
   도디쌤의 규정줍줍 — ⚖ 법령 원문 찾기 (law.js, v2.2)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   · 국가법령정보센터(법제처) Open API로 법령·자치법규 '원문'을 받아 조항 번호와 함께 보여 줍니다.
   · 없는 조항은 만들지 않습니다. 법제처에서 받은 글만 보여 주고, 못 찾으면 "못 찾음"이라고 말합니다.
   · 브라우저는 법제처를 바로 부를 수 없어서 '중계'(relay/apps-script.gs 또는 relay/supabase-gyujeong-law.ts)를 거칩니다.
   · 인증키(OC)·중계 주소는 이 컴퓨터 브라우저(localStorage)에만 저장합니다.
   · 받은 법령 원문은 IndexedDB의 kv 칸('law:종류:이름')에 저장해 두고 14일마다 새로 받습니다.
   · 조문 JSON 풀이(항·호·목 평탄화)와 헤더 처리 방식은 korean-law-mcp(MIT, chrisryugj)를 참고했습니다.
   ===================================================================== */
(function(){
'use strict';
const G=window.GJ; if(!G) return;
const $=id=>document.getElementById(id);
const esc=G.esc;
const C=s=>String(s||'').replace(/[\s·ㆍ‧∙•・.]/g,'');
const KEY_OC='gj.lawOC', KEY_RELAY='gj.lawRelay', KEY_LIST='gj.lawList';
const DEFAULT_RELAY='https://script.google.com/macros/s/AKfycbxTNKAXVXPWTdpMfSihY-LLvBoMMHDI1WNTVBHok4DPx-PMMiHEDVKxt9J-p8QIfG6slw/exec';   // 기본 중계 주소(비어 있으면 선생님이 만든 Apps Script 주소를 씀)
/* [자주 고칠 곳] 처음에 받아 둘 법령 목록 — kind: law(법률·시행령) / ordin(자치법규·조례) */
const DEFAULT_LIST=[
  {q:'초·중등교육법',kind:'law'},
  {q:'초·중등교육법 시행령',kind:'law'},
  {q:'학교폭력예방 및 대책에 관한 법률',kind:'law'},
  {q:'학교폭력예방 및 대책에 관한 법률 시행령',kind:'law'},
  {q:'교원의 지위 향상 및 교육활동 보호를 위한 특별법',kind:'law'},
  {q:'경기도 학생인권 조례',kind:'ordin'}
];
const REFRESH_MS=14*24*3600*1000;
const ls={get:k=>{ try{ return localStorage.getItem(k)||''; }catch(e){ return ''; } },set:(k,v)=>{ try{ if(v) localStorage.setItem(k,v); else localStorage.removeItem(k); }catch(e){} }};
const oc=()=>ls.get(KEY_OC).trim();
const relay=()=>(ls.get(KEY_RELAY).trim()||DEFAULT_RELAY);
const on=()=>!!(oc() && relay());
function list(){ try{ const a=JSON.parse(ls.get(KEY_LIST)||'null'); if(Array.isArray(a)) return a.filter(x=>x&&x.q); }catch(e){} return DEFAULT_LIST.slice(); }
function saveList(a){ ls.set(KEY_LIST,JSON.stringify(a)); }

/* ---------- 1. 중계 부르기 ---------- */
function err(code,msg){ const e=new Error(msg||code); e.code=code; return e; }
async function call(ep,params){
  const base=relay(); if(!base) throw err('no-relay');
  const k=oc(); if(!k) throw err('no-oc');
  const u=new URL(base); u.searchParams.set('ep',ep); u.searchParams.set('OC',k);
  Object.keys(params).forEach(n=>{ if(params[n]!=null && params[n]!=='') u.searchParams.set(n,params[n]); });
  let r; try{ r=await fetch(u.toString(),{cache:'no-store'}); }catch(e){ throw err('net','중계에 연결하지 못했어요'); }
  const text=await r.text();
  if(/사용자 정보 검증/.test(text)) throw err('oc-bad','인증키를 법제처가 받아 주지 않았어요');
  let j; try{ j=JSON.parse(text); }catch(e){ if(/<html|<!doctype/i.test(text)) throw err(/accounts\.google|ServiceLogin/.test(text)?'relay-auth':'none','법제처가 자료 대신 안내 페이지를 줬어요'); throw err('none'); }
  if(j && j.error) throw err(j.error==='oc'?'oc-form':'relay-'+j.error, j.detail||j.error);
  return j;
}
const arr=v=>v==null?[]:Array.isArray(v)?v:[v];
function findKey(o,k,d){ if(!o||typeof o!=='object'||d>4) return undefined; if(k in o) return o[k]; for(const x of Object.keys(o)){ const r=findKey(o[x],k,d+1); if(r!==undefined) return r; } return undefined; }

/* ---------- 2. 법령 찾기 → 고르기 ---------- */
async function searchNames(q,kind){
  const j=await call('search',{target:kind==='ordin'?'ordin':'law',query:q,display:30});
  return arr(findKey(j,'law',0)).map(x=>kind==='ordin'
    ? {kind:'ordin',name:String(x['자치법규명']||''),mst:String(x['자치법규일련번호']||''),org:String(x['지자체기관명']||''),ef:String(x['시행일자']||'')}
    : {kind:'law',name:String(x['법령명한글']||''),abbr:String(x['법령약칭명']||''),mst:String(x['법령일련번호']||''),type:String(x['법령구분명']||''),ef:String(x['시행일자']||'')}).filter(x=>x.name&&x.mst);
}
function pick(items,q){
  const t=C(q);
  return items.find(x=>C(x.name)===t) || items.find(x=>x.abbr && C(x.abbr)===t) || items.find(x=>C(x.name).startsWith(t) && C(x.name).length-t.length<=2) || null;
}

/* ---------- 3. 원문 받기 → 조 단위로 ---------- */
function flat(v){ if(typeof v==='string') return v; if(!Array.isArray(v)) return ''; return v.map(x=>typeof x==='string'? (/^<\/?img/.test(x)?'':x) : flat(x)).filter(Boolean).join('\n'); }
function clean(s){ return String(s||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<\/?[A-Za-z][^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim(); }
function hangText(h){
  let out='';
  arr(h).forEach(x=>{ if(!x||typeof x!=='object') return;
    if(x['항내용']){ const t=flat(x['항내용']); if(t) out+=(out?'\n':'')+t; }
    const hos=arr(x['호']), moks=arr(x['목']);
    hos.forEach(ho=>{ if(!ho||typeof ho!=='object') return; if(ho['호내용']){ const t=flat(ho['호내용']); if(t) out+='\n'+t; } arr(ho['목']).forEach(m=>{ if(m&&m['목내용']){ const t=flat(m['목내용']); if(t) out+='\n'+t; } }); });
    if(moks.length) moks.forEach(m=>{ if(m&&m['목내용']){ const t=flat(m['목내용']); if(t) out+='\n'+t; } });
  });
  return out;
}
const JO_RE=/제\s*(\d+)\s*조(?:\s*의\s*(\d+))?/;
function joKey(s){ const m=String(s||'').match(JO_RE); return m? (+m[1])+(m[2]?'-'+(+m[2]):'') : ''; }
function joLabel(k){ const [a,b]=String(k).split('-'); return '제'+a+'조'+(b?'의'+b:''); }
function parseLaw(j){
  const units=arr(findKey(j,'조문단위',0)); const arts=[];
  units.forEach(u=>{ if(!u||u['조문여부']!=='조문') return;
    const n=String(u['조문번호']||''), b=String(u['조문가지번호']||''); if(!n) return;
    const key=(+n)+(b&&b!=='0'?'-'+(+b):'');
    let body=u['조문내용']? flat(u['조문내용']) : '';
    const hm=body.match(/^\s*제\s*\d+\s*조(?:\s*의\s*\d+)?\s*(?:\([^)]*\))?/); if(hm) body=body.slice(hm[0].length).trim();
    const hang=u['항']? hangText(u['항']) : '';
    arts.push({key,title:String(u['조문제목']||'').trim(),text:clean(body? body+(hang?'\n'+hang:'') : hang)});
  });
  return arts;
}
function parseOrdin(j){
  const js=arr(findKey(j,'조',0)); const arts=[];
  js.forEach(a=>{ if(!a||typeof a!=='object') return;
    const head=String(a['조제목']||''), body=clean(flat(a['조내용'])||String(a['조내용']||''));
    const key=joKey(head)||joKey(body); if(!key) return;
    const tm=(head||body).match(/제\s*\d+\s*조(?:\s*의\s*\d+)?\s*\(([^)]*)\)/);
    arts.push({key,title:tm?tm[1].trim():'',text:body.replace(/^\s*제\s*\d+\s*조(?:\s*의\s*\d+)?\s*(?:\([^)]*\))?\s*/,'')});
  });
  return arts;
}
async function fetchFull(item){
  const j=await call('service',{target:item.kind==='ordin'?'ordin':'law',MST:item.mst});
  const arts=item.kind==='ordin'? parseOrdin(j) : parseLaw(j);
  if(!arts.length) throw err('none','조문을 받지 못했어요');
  return {name:item.name,kind:item.kind,mst:item.mst,ef:item.ef||'',at:Date.now(),arts};
}
/* 이름으로: 저장본 → 없거나 오래되면 새로 받기 */
const MEM={};
async function getLaw(q,kind,opt){
  opt=opt||{}; const ck='law:'+kind+':'+C(q);
  let L=MEM[ck]; if(!L){ try{ L=await G.DB.get(ck); }catch(e){} if(L) MEM[ck]=L; }
  const stale=!L || (Date.now()-(L.at||0)>REFRESH_MS);
  if(L && !stale && !opt.force) return L;
  if(L && stale && !opt.force && !opt.wait){ refresh(q,kind,ck).catch(()=>{}); return L; }
  return refresh(q,kind,ck);
}
async function refresh(q,kind,ck){
  const items=await searchNames(q,kind); const it=pick(items,q);
  if(!it){ const e=err('not-found','법제처에서 「'+q+'」을(를) 찾지 못했어요'); e.cands=items.slice(0,5).map(x=>x.name); throw e; }
  const L=await fetchFull(it); L.q=q; MEM[ck]=L; try{ await G.DB.set(ck,L); }catch(e){}
  LAW._corpus=null; return L;
}
function lawLink(L,key){ return 'https://www.law.go.kr/'+(L.kind==='ordin'?'자치법규':'법령')+'/'+encodeURIComponent(L.name)+(key?'/'+encodeURIComponent(joLabel(key)):''); }

/* ---------- 4. 찾기: 목록 법령 안에서 질문 낱말로 ---------- */
async function loadedLaws(){
  const out=[]; for(const e of list()){ const ck='law:'+e.kind+':'+C(e.q); let L=MEM[ck]; if(!L){ try{ L=await G.DB.get(ck); }catch(x){} if(L) MEM[ck]=L; } if(L&&L.arts) out.push(L); } return out;
}
async function corpus(){
  if(LAW._corpus) return LAW._corpus;
  const Ls=await loadedLaws();
  const docs=Ls.map(L=>({id:'law:'+L.kind+':'+C(L.name),name:L.name,on:true,law:L,chunks:L.arts.map((a,i)=>({i,t:joLabel(a.key)+(a.title?'('+a.title+')':''),x:a.text,pg:joLabel(a.key),up:'',key:a.key}))}));
  LAW._corpus=Engine.buildCorpus(docs); LAW._corpus.n=Ls.length; return LAW._corpus;
}
async function findByWords(q){
  const cp=await corpus(); if(!cp.length) return [];
  const r=Engine.search(q,cp,G.S.synGroups||[]); if(!r.hits.length) return [];
  const top=r.hits[0].score, live=r.groups.filter(g=>!g.none&&!g.name).length;
  return r.hits.filter(h=>h.score>=top*0.5 && (h.matched>=Math.min(2,live)||live<=1)).slice(0,3).map(h=>({L:h.e.doc.law,key:h.e.c.key,words:h.words}));
}
/* 규정 글 속 「법령」 제N조 인용 뽑기 */
function citations(texts){
  const out=[], seen=new Set(); const names=list().map(e=>e.q);
  const add=(name,jo)=>{ name=String(name).replace(/\s+/g,' ').trim(); const k=joKey(jo); if(!name||!k) return; const id=C(name)+'#'+k; if(seen.has(id)) return; seen.add(id); out.push({name,key:k}); };
  texts.forEach(t=>{ t=String(t||'');
    let m; const re1=/「([^」]{2,60}?)」\s*(제\s*\d+\s*조(?:\s*의\s*\d+)?)/g; while((m=re1.exec(t))) { if(/(법|률|령|규칙|조례)$/.test(m[1])) add(m[1],m[2]); }
    names.forEach(n=>{ const re=new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s*').replace(/·/g,'[·ㆍ‧.]?')+'\\s*(제\\s*\\d+\\s*조(?:\\s*의\\s*\\d+)?)','g'); while((m=re.exec(t))) add(n,m[1]); });
  });
  return out.slice(0,4);
}
function kindOf(name){ const e=list().find(x=>C(x.q)===C(name)); if(e) return e.kind; return /조례$/.test(name)||(/규칙$/.test(name)&&/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/.test(name))? 'ordin' : 'law'; }
async function lookup(name,key){
  const L=await getLaw(name,kindOf(name),{});
  const a=L.arts.find(x=>x.key===key);
  return {L,key,a:a||null};
}

/* ---------- 5. 화면: 결과 카드 ---------- */
function artCard(L,key,words,tag){
  const a=L.arts.find(x=>x.key===key); if(!a) return '';
  const re=words&&words.length? Engine.hlRegex(words) : null;
  const full=a.text||'(본문 없음)', cut=full.length>520;
  const body=t=>G.hl? G.hl(t,{re,re2:null}) : esc(t);
  return '<div class="c lawc" data-law="'+esc(L.kind+'|'+L.name+'|'+key)+'">'
    +'<div class="ch"><span class="pg lawpg">⚖ '+esc(L.kind==='ordin'?'자치법규':'법령')+' 원문</span>'+(tag?'<b>· '+esc(tag)+'</b>':'')+'</div>'
    +'<div class="src">⚖ 「'+esc(L.name)+'」 '+esc(joLabel(key))+(a.title?'('+esc(a.title)+')':'')+'</div>'
    +'<div class="cx lawx'+(cut?' cut':'')+'" data-full="'+(cut?'0':'1')+'">'+body(cut? full.slice(0,520)+'…' : full).replace(/\n/g,'<br>')+'</div>'
    +'<div class="cb">'+(cut?'<button class="b g s" type="button" data-lawact="full">전체 보기</button>':'')
    +'<a class="b s" href="'+esc(lawLink(L,key))+'" target="_blank" rel="noopener">법제처 원문 ↗</a><button class="b g s" type="button" data-lawact="copy">복사</button></div>'
    +'<div class="w">출처: 국가법령정보센터 · '+(L.ef?'시행 '+esc(String(L.ef).replace(/(\d{4})(\d{2})(\d{2})/,'$1.$2.$3'))+' · ':'')+'받은 날 '+esc(new Date(L.at).toLocaleDateString('ko-KR'))+'</div></div>';
}
function setupHint(){ return '<div class="w">⚖ 법령 원문 찾기는 아직 꺼져 있어요. [⚙ 설정] → <b>⚖ 법령 원문 찾기</b>에서 인증키와 중계 주소를 넣으면 켜져요.</div>'; }
function errLine(e,name){
  const c=e&&e.code;
  return c==='not-found'? '「'+esc(name||'')+'」은(는) 법제처에서 <b>찾지 못했어요</b>.'+(e.cands&&e.cands.length?' 비슷한 이름: '+e.cands.map(esc).join(', '):'')+' 이름을 정확히 적어 주세요.'
    : c==='oc-bad'? '법제처가 <b>인증키를 받아 주지 않았어요</b>. 키 철자를 확인하거나, 법제처 Open API 신청에서 <b>법령·자치법규</b>를 체크했는지 봐 주세요.'
    : c==='net'||c==='relay-auth'? '<b>중계에 연결하지 못했어요</b>. 중계 주소가 맞는지, Apps Script 배포 때 액세스 권한을 <b>모든 사용자</b>로 했는지 봐 주세요.'
    : c==='no-relay'||c==='no-oc'? '법령 원문 찾기 설정(인증키·중계 주소)이 비어 있어요.'
    : '법제처에서 원문을 받지 못했어요('+esc(e&&e.message||'오류')+'). 잠시 뒤 다시 해 보세요.';
}

/* ---------- 6. 답에 붙이기 (index.html의 ask()가 부름) ---------- */
/* id: 답 번호, q: 질문, hits: 규정 검색 결과. 돌려주는 값: AI에 넘길 [{name,no,title,text}] */
async function attach(id,q,hits){
  if(!on()) return [];
  const box=document.querySelector('[data-lawbox="'+id+'"]'); if(!box) return [];
  box.innerHTML='<div class="w">⚖ 법제처 원문 찾는 중…</div>';
  const shown=new Set(), ctx=[]; let html='';
  const put=(L,key,words,tag)=>{ const id2=L.name+'#'+key; if(shown.has(id2)) return; const h=artCard(L,key,words,tag); if(!h) return; shown.add(id2); html+=h; const a=L.arts.find(x=>x.key===key); ctx.push({name:L.name,no:joLabel(key),title:a.title,text:a.text}); };
  // ① 규정에 적힌 법 조항이 실제로 있는지
  const cites=citations((hits||[]).slice(0,6).map(h=>(h.e.c.t||'')+'\n'+(h.e.c.x||'')));
  const miss=[];
  for(const c of cites){ try{ const r=await lookup(c.name,c.key); if(r.a) put(r.L,c.key,null,'규정에 적힌 조항'); else miss.push('「'+esc(r.L.name)+'」 '+esc(joLabel(c.key))+': 지금 법령에 <b>없는 조항</b>이에요(번호가 바뀌었거나 잘못 적혔을 수 있어요).'); }
    catch(e){ if(e.code==='not-found') miss.push('「'+esc(c.name)+'」: 법제처에서 찾지 못했어요(법령 이름이 바뀌었을 수 있어요).'); else { miss.push(errLine(e)); break; } } }
  // ② 받아 둔 법령에서 질문 낱말로
  let word=[]; try{ await ensureLoaded(); word=await findByWords(q); }catch(e){ if(!cites.length){ box.innerHTML='<div class="lawbox"><b>⚖ 관련 법령 원문</b><div class="w">'+errLine(e)+'</div></div>'; return []; } }
  word.forEach(w=>put(w.L,w.key,w.words,''));
  if(!html && !miss.length){ box.innerHTML=''; return []; }
  box.innerHTML='<div class="lawbox"><b>⚖ 관련 법령 원문</b> <span class="aiw">법제처 국가법령정보센터에서 받은 글 그대로예요.</span>'
    +(miss.length?'<div class="lawmiss">'+miss.map(m=>'<div>⚠ '+m+'</div>').join('')+'</div>':'')+html+'</div>';
  return ctx;
}
/* 목록에 있는데 아직 안 받은 법령을 받아 둠 (한 번 실패한 이름은 이번 창에서는 다시 안 부름) */
let loadP=null; const tried=new Set();
function ensureLoaded(){
  if(loadP) return loadP;
  loadP=(async()=>{ let got=0, lastErr=null;
    for(const e of list()){ const ck='law:'+e.kind+':'+C(e.q); if(MEM[ck]||tried.has(ck)) continue; let L=null; try{ L=await G.DB.get(ck); }catch(x){} if(L){ MEM[ck]=L; continue; }
      tried.add(ck); try{ await getLaw(e.q,e.kind,{force:true}); got++; }catch(x){ if(x.code!=='not-found'){ lastErr=x; tried.delete(ck); break; } } }
    if(got) LAW._corpus=null;
    if(lastErr && !(await loadedLaws()).length) throw lastErr;
  })().finally(()=>{ loadP=null; });
  return loadP;
}
async function downloadAll(onProg){
  const L=list(); const bad=[]; let i=0, lastErr=null;
  for(const e of L){ i++; if(onProg) onProg(i,L.length,e.q);
    try{ await getLaw(e.q,e.kind,{force:true}); }catch(x){ if(x.code==='not-found') bad.push(e.q); else { lastErr=x; break; } } }
  LAW._corpus=null;
  if(lastErr) throw lastErr;
  return bad;
}
/* "초·중등교육법 제18조"처럼 물으면 그 조항을 바로 */
function directRef(q){
  const m=String(q).match(/^\s*「?([가-힣A-Za-z0-9·ㆍ\s]{2,60}?(?:법|법률|령|규칙|조례))」?\s*(제\s*\d+\s*조(?:\s*의\s*\d+)?)\s*(?:원문|전문|내용|찾아\s*줘|보여\s*줘|알려\s*줘)?\s*\??\s*$/);
  return m? {name:m[1].trim(),key:joKey(m[2])} : null;
}
async function direct(ref){
  if(!on()){ G.bot('⚖ 법령 조항은 <b>법령 원문 찾기</b>를 켜면 바로 보여 드려요.'+setupHint()+'<div class="row"><button class="b s" type="button" data-lawact="setup">⚖ 설정 열기</button></div>'); return; }
  const id='lw'+Date.now();
  G.bot('<div data-lawbox="'+id+'"><div class="w">⚖ 법제처에서 「'+esc(ref.name)+'」 '+esc(joLabel(ref.key))+' 찾는 중…</div></div>');
  const box=document.querySelector('[data-lawbox="'+id+'"]');
  try{ const r=await lookup(ref.name,ref.key);
    box.innerHTML= r.a? artCard(r.L,ref.key,null,'') : '<b>「'+esc(r.L.name)+'」에는 '+esc(joLabel(ref.key))+'가 없어요.</b> (총 '+r.L.arts.length+'개 조, 마지막 '+esc(joLabel(r.L.arts[r.L.arts.length-1].key))+') <a class="b g s" href="'+esc(lawLink(r.L,''))+'" target="_blank" rel="noopener">법제처에서 전체 보기 ↗</a>';
  }catch(e){ box.innerHTML='<div class="w">'+errLine(e,ref.name)+'</div>'; }
}

/* ---------- 7. 설정 창 ---------- */
let relayCode='';
function state(){
  const s=$('lawState'); if(!s) return;
  s.innerHTML= on()? '✅ 켜짐 (인증키·중계 주소 저장됨)' : !oc()&&!relay()? '꺼짐 — 인증키와 중계 주소를 넣어 주세요' : !oc()? '인증키가 비어 있어요' : '중계 주소가 비어 있어요';
  if($('lawOcIn')) $('lawOcIn').value=oc(); if($('lawRelayIn')) $('lawRelayIn').value=ls.get(KEY_RELAY);
  renderList();
}
async function renderList(){
  const b=$('lawList'); if(!b) return;
  const rows=[]; for(const e of list()){ const ck='law:'+e.kind+':'+C(e.q); let L=MEM[ck]; if(!L){ try{ L=await G.DB.get(ck); }catch(x){} }
    rows.push('<span class="lawchip" title="'+(L?esc(L.name+' · 조 '+L.arts.length+'개 · 받은 날 '+new Date(L.at).toLocaleDateString('ko-KR')):'아직 안 받음')+'">'+(L?'✅':'▫')+' '+esc(e.q)+(e.kind==='ordin'?' <small>조례</small>':'')+'<button type="button" data-lawact="del" data-q="'+esc(e.q)+'" aria-label="빼기">✕</button></span>'); }
  b.innerHTML=rows.join('');
}
async function test(){
  const s=$('lawTest'); s.innerHTML='연결 확인 중…';
  try{
    const u=new URL(relay()); u.searchParams.set('ping','1');
    const r=await fetch(u.toString(),{cache:'no-store'}); const j=JSON.parse(await r.text());
    if(!j.ok) throw err('net');
    if(!oc()){ s.innerHTML='✅ 중계는 연결됐어요. 이제 인증키를 넣어 주세요.'; return; }
    const it=await searchNames('초·중등교육법','law');
    if(!it.length) throw err('none','검색 결과가 비었어요');
    s.innerHTML='✅ 법제처 연결 성공! 법령을 받아 둘게요…';
    const bad=await downloadAll((i,n,q)=>{ s.innerHTML='⬇ 법령 받는 중 ('+i+'/'+n+') '+esc(q); });
    s.innerHTML='✅ 준비 끝! 이제 질문하면 관련 법령 원문이 함께 나와요.'+(bad.length?'<br>⚠ 못 찾은 이름: '+bad.map(esc).join(', ')+' (✕로 빼고 정확한 이름으로 다시 넣어 주세요)':'');
    renderList();
  }catch(e){ s.innerHTML='⚠ '+errLine(e); }
}
async function addName(){
  const inp=$('lawAddIn'), q=inp.value.trim(); if(!q) return;
  const s=$('lawTest'); if(!on()){ s.innerHTML='⚠ 먼저 인증키와 중계 주소를 저장해 주세요.'; return; }
  s.innerHTML='「'+esc(q)+'」 찾는 중…';
  try{
    let items=await searchNames(q,'law'); let kind='law';
    let it=pick(items,q); if(!it){ const o=await searchNames(q,'ordin'); const it2=pick(o,q); if(it2){ it=it2; kind='ordin'; items=o; } else items=items.concat(o); }
    if(!it){ s.innerHTML='⚠ 딱 맞는 이름이 없어요. 아래에서 고르세요.<div class="dchips">'+items.slice(0,8).map(x=>'<button type="button" data-lawact="addpick" data-q="'+esc(x.name)+'" data-k="'+x.kind+'">'+esc(x.name)+'</button>').join('')+'</div>'; return; }
    await addPicked(it.name,kind); inp.value='';
  }catch(e){ s.innerHTML='⚠ '+errLine(e,q); }
}
async function addPicked(name,kind){
  const s=$('lawTest'); const L=list(); if(!L.some(e=>C(e.q)===C(name))){ L.push({q:name,kind}); saveList(L); }
  s.innerHTML='⬇ 「'+esc(name)+'」 받는 중…';
  try{ const x=await getLaw(name,kind,{force:true}); s.innerHTML='✅ 「'+esc(x.name)+'」 ('+x.arts.length+'개 조)을 넣었어요.'; }catch(e){ s.innerHTML='⚠ '+errLine(e,name); }
  LAW._corpus=null; renderList();
}
async function copyRelay(){
  try{ if(!relayCode){ const r=await fetch('relay/apps-script.gs',{cache:'no-store'}); relayCode=await r.text(); } G.copyText(relayCode); }catch(e){ G.toast('중계 코드를 불러오지 못했어요. 새로 고침(F5) 해 주세요.'); }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-lawact]'); if(!b) return;
  const a=b.dataset.lawact;
  if(a==='full'){ const c=b.closest('.lawc'); const [k,n,key]=c.dataset.law.split('|'); const L=Object.values(MEM).find(x=>x&&x.name===n&&x.kind===k); const art=L&&L.arts.find(x=>x.key===key); if(art){ const x=c.querySelector('.lawx'); x.innerHTML=esc(art.text).replace(/\n/g,'<br>'); x.classList.remove('cut'); b.remove(); } }
  else if(a==='copy'){ const c=b.closest('.lawc'); const [k,n,key]=c.dataset.law.split('|'); const L=Object.values(MEM).find(x=>x&&x.name===n&&x.kind===k); const art=L&&L.arts.find(x=>x.key===key); if(art) G.copyText('「'+n+'」 '+joLabel(key)+(art.title?'('+art.title+')':'')+'\n'+art.text+'\n(출처: 국가법령정보센터 '+lawLink(L,key)+')'); }
  else if(a==='setup'){ G.openPanel&&G.openPanel('pSet'); setTimeout(()=>{ const h=$('lawHead'); if(h) h.scrollIntoView({block:'start'}); },60); }
  else if(a==='ocSave'){ const v=$('lawOcIn').value.trim(); if(v && !/^[A-Za-z0-9_.@\-]{2,64}$/.test(v)){ G.toast('인증키는 영문·숫자로 된 아이디 모양이에요. 다시 확인해 주세요.'); return; } ls.set(KEY_OC,v); const rv=$('lawRelayIn').value.trim(); if(rv && !/^https:\/\//.test(rv)){ G.toast('중계 주소는 https:// 로 시작해요.'); return; } ls.set(KEY_RELAY,rv); state(); G.toast('저장했어요.'); if(on()) test(); }
  else if(a==='ocClear'){ ls.set(KEY_OC,''); state(); G.toast('인증키를 지웠어요.'); }
  else if(a==='test') test();
  else if(a==='add') addName();
  else if(a==='addpick') addPicked(b.dataset.q,b.dataset.k);
  else if(a==='del'){ saveList(list().filter(e=>e.q!==b.dataset.q)); LAW._corpus=null; renderList(); }
  else if(a==='reload'){ test(); }
  else if(a==='copyRelay') copyRelay();
  else if(a==='resetList'){ saveList(DEFAULT_LIST.slice()); LAW._corpus=null; renderList(); G.toast('처음 목록으로 되돌렸어요. [연결 확인]을 누르면 받아 둬요.'); }
});
document.addEventListener('keydown',ev=>{ if(ev.key==='Enter' && ev.target && ev.target.id==='lawAddIn'){ ev.preventDefault(); addName(); } });

const LAW={on,attach,direct,directRef,state,citations,_corpus:null,_t:{parseLaw,parseOrdin,pick,joKey,directRef,citations,hangText}};
window.LAW=LAW;
})();
