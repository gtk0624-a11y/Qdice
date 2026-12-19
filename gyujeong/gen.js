/* =====================================================================
   도디쌤의 규정줍줍 — 규정에서 점검표 후보 뽑기 (gen.js)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   · AI 없이 규칙(정규식)으로만 뽑습니다. 바깥으로 아무것도 보내지 않습니다.
   · 입력: 규정집 조각(chunk: {t 제목, up 위 제목, pg 쪽, x 본문}) 목록
   · 출력: 점검 항목 후보 [{type,label,min,max,mine,maxe,unit,words,expr,hint,
            g:{doc,pg,t(조·항·호·목),up,x,q(근거 문장)}, ex[단서], also[같은 기준 다른 곳],
            conflict[같은 칸 다른 기준], neg(반대 조건일 수 있음), on(기본 체크)}]
   · 고칠 곳: 단위 UNIT, 첨부 서류 이름 끝말 DOC_END, 꾸밈말 MOD, 단서 EXC
   ===================================================================== */
(function(){
'use strict';
const C=s=>String(s||'').replace(/\s+/g,'');
const UNIT='점|년|개월|월|주|일|%|퍼센트|시간|회|명|학점|건|개|세|권|쪽|페이지|분|만\\s?원|원|배|문항|과목|차시|학급|항목|부|장|매|자|글자|단어';
const NUM='(\\d+(?:\\.\\d+)?)';
const RE_HANG=/^([①-⑳])\s*/, RE_HO=/^(\d{1,2})\.(?!\d)\s*/, RE_MOK=/^([가-하])\.\s*/, RE_SUB=/^(?:\((\d{1,2})\)|(\d{1,2})\))\s*/;
const MOD=/^(같이|함께|반드시|미리|직접|즉시|따로|별도로|위와|매월|매년|매학기|매주|최대|최고|최소|최저|상한|하한|총|각|매|연간|연|월|합산하여|합하여|모두|통산|누적|기준|각각|해당|그|이|위|본|모든|전체|단위)$/;
const DOC_END='지원서|원서|계획안|명세서|목록|대장|평가서|기록서|일지|협약서|계약서|합의서|증명서|확인서|사본|계획서|보고서|신청서|동의서|추천서|서약서|명부|명단|증빙\\s?서류|증빙자료|증빙|공문|결과서|조서|의견서|평가표|실적표|실적서|내신서|이력서|자기소개서|위촉장|임명장|수료증|이수증|자격증|상장|표창장|등본|초본|진단서|소견서|경위서|협조문|조사표|기록부|통지서|영수증';
const RE_DOC=new RegExp('([가-힣A-Za-z0-9·]*(?:'+DOC_END+'))','g');
const EXC=/^(?:다만|단[,\s])|그러하지\s*아니|제외한다|제외하며|예외로|적용하지\s*아니|인정하지\s*아니|산입하지\s*아니|포함하지\s*아니/;
const NEG_AFTER=/(제외|아니한다|아니함|해당하지|불가|없다|없음|못한다|않는다|미적용)/;

/* ---------- 한글 조사 떼기 (받침을 보고 판단해 '평가'의 '가' 같은 낱말은 살림) ---------- */
function hasB(ch){ const c=ch.charCodeAt(0)-0xAC00; return c>=0 && c<11172 && c%28!==0; }
function strip(w){ let a=String(w||''), b=strip1(a); while(b!==a){ a=b; b=strip1(a); } return b; }
function strip1(w){
  w=String(w||'').replace(/[\s,·:;()「」『』"'“”]+$/,'').replace(/^[\s,·:;()「」『』"'“”]+/,'');
  const fixed=/(으로서|으로써|에서는|에게서|으로는|이라도|에서|에게|부터|까지|마다|에는|에도|으로|의|에|란|칸)$/;
  let m=w.match(fixed); if(m && w.length-m[0].length>=2){ const base=w.slice(0,-m[0].length); if(m[0]!=='으로'||hasB(base.slice(-1))) return base; }
  if(w.length>=3){ const last=w.slice(-1), prev=w.slice(-2,-1);
    if(/[이은을과]/.test(last) && hasB(prev)) return w.slice(0,-1);
    if(/[가는를와로]/.test(last) && !hasB(prev)) return w.slice(0,-1); }
  return w;
}
const PART_END=/(?:을|를|이|가|은|는|에|에서|으로|로|와|과|에게|부터|및|또는|하여|하고|하며|하면|한|된|되는|하는|있는|없는|인|할|된다|한다|이고|이며|이나|고|며|면|서)$/;
/* 말 묶음의 끝에서 칸 이름(명사구)을 고름: 꾸밈말을 빼고 마지막 1~3낱말, 사이에 조사가 끼면 그 뒤만 */
function nounTail(pre,maxW,qual){
  let ws=String(pre||'').replace(/[「」『』"“”]/g,' ').trim().split(/\s+/).filter(Boolean).filter(w=>!/^(?:[A-Za-z]|Q\d*|A\d*)[.)]$/.test(w));
  while(ws.length && (MOD.test(ws[ws.length-1]) || /^[\d.,]+[가-힣%]{0,2}$/.test(ws[ws.length-1]) || /^[A-Za-z]\d$/.test(ws[ws.length-1]) || /^(이상|이하|이내|미만|초과|까지|부터|~)$/.test(ws[ws.length-1]))){ const q=ws.pop(); if(qual && /^(연간|1회|매회|학기당|월|연|1일|1주)$/.test(q)) qual.q=q; }
  ws=ws.slice(-(maxW||3));
  for(let i=ws.length-2;i>=0;i--){ const w=ws[i]; if(/^(시|때|중|후|전|내|간|등|외|등의)$/.test(w) ||PART_END.test(w) && strip(w)!==w || /(하는|되는|있는|없는|한|된|인|할|및|또는)$/.test(w)){ ws=ws.slice(i+1); break; } }
  ws=ws.filter(w=>!MOD.test(w));
  if(!ws.length) return '';
  ws[ws.length-1]=strip(ws[ws.length-1]);
  let s=ws.join(' ').replace(/^[\s,·:;()]+|[\s,·:;()]+$/g,'');
  if(s.length<2 || /^(자|것|경우|때|이상|이하|이내|사항|내용|다음|위|해당|각\s?호|본인|이를|그)$/.test(s)) return '';
  return s;
}
function titleName(t){ const m=String(t||'').match(/[\(（\[]([^\)）\]]{2,20})[\)）\]]/); return m? m[1].trim() : ''; }
function artNo(t){ const m=String(t||'').match(/제\s?\d+\s?조(?:\s?의\s?\d+)?/); return m? m[0].replace(/\s+/g,'') : ''; }
function refOf(t,st){
  const a=artNo(t); const base=a || String(t||'').replace(/\s+/g,' ').trim().slice(0,30);
  return [base, st.hang?st.hang+'항':'', st.ho?st.ho+'호':'', st.mok?st.mok+'목':''].filter(Boolean).join(' ');
}

/* ---------- 문장 나누기 ---------- */
function sents(text){
  return String(text||'').replace(/\s+/g,' ').trim().split(/(?<=[다함음임됨][\.。])\s+|(?<=\.)\s+(?=다만|단,)/).map(s=>s.trim()).filter(s=>s.length>=4);
}
const cellsOf=s=>s.split(/\s{2,}|\s*[│|\t]\s*/).map(x=>x.trim()).filter(Boolean);
function isRow(s){ const cs=cellsOf(s); return cs.length>=2 && cs.every(c=>c.length<=40) && !/[다함]\.$/.test(s.trim()); }

/* ---------- 숫자 기준 찾기 ---------- */
const RE_CMP=new RegExp(NUM+'\\s*('+UNIT+')\\s*(?:\\([^)]{0,12}\\)\\s*)?(이상|이하|초과|미만|이내|까지|만점|한도|을\\s*(?:초과|넘)|를\\s*(?:초과|넘)|에\\s*미달|미만으로)','g');
const RE_CAP=new RegExp('(최대|최고|상한|한도|최소|최저|하한)\\s*(?:은|는|을|를|가|이)?\\s*'+NUM+'\\s*('+UNIT+')','g');
const RE_BETWEEN=new RegExp(NUM+'\\s*('+UNIT+')?\\s*(?:~|∼|～|부터|에서)\\s*'+NUM+'\\s*('+UNIT+')(?:\\s*까지)?','g');
const RE_RATE=new RegExp(NUM+'?\\s*('+UNIT+')\\s*(?:당|마다|에\\s*대하여|에\\s*대해)\\s*'+NUM+'\\s*(점)','g');
function isDateCtx(s,idx,unit){ const pre=s.slice(Math.max(0,idx-8),idx); return (unit==='분'&&/\d\s*시\s*$/.test(pre)) || (unit==='일'&&/\d\s*월\s*$/.test(pre)) || (unit==='월'&&/\d{4}\s*년\s*$/.test(pre)) || (/^(월|일)$/.test(unit)&&/[.\-\/]\s*$/.test(pre)); }
function findNums(s){
  const out=[], used=[]; const free=(a,b)=>!used.some(([x,y])=>a<y&&b>x); const take=(a,b)=>used.push([a,b]);
  let m;
  RE_BETWEEN.lastIndex=0; while((m=RE_BETWEEN.exec(s))){ const u=m[4]||m[2]; if(isDateCtx(s,m.index,u)) continue; if(m[2]&&m[4]&&m[2]!==m[4]) continue; take(m.index,m.index+m[0].length); out.push({i:m.index,end:m.index+m[0].length,min:+m[1],max:+m[3],unit:u.replace(/\s/g,''),raw:m[0]}); }
  RE_RATE.lastIndex=0; while((m=RE_RATE.exec(s))){ if(!free(m.index,m.index+m[0].length)) continue; take(m.index,m.index+m[0].length); out.push({i:m.index,end:m.index+m[0].length,rate:m[0].trim(),unit:'점',raw:m[0]}); }
  RE_CAP.lastIndex=0; while((m=RE_CAP.exec(s))){ if(!free(m.index,m.index+m[0].length)) continue; if(isDateCtx(s,m.index+m[0].length-m[3].length-m[2].length,m[3])) continue; take(m.index,m.index+m[0].length); const lo=/최소|최저|하한/.test(m[1]); out.push({i:m.index,end:m.index+m[0].length,min:lo?+m[2]:null,max:lo?null:+m[2],unit:m[3].replace(/\s/g,''),raw:m[0]}); }
  RE_CMP.lastIndex=0; while((m=RE_CMP.exec(s))){ if(!free(m.index,m.index+m[0].length)) continue; if(isDateCtx(s,m.index,m[2])) continue; take(m.index,m.index+m[0].length);
    const n=+m[1], c=m[3].replace(/\s/g,''), o={i:m.index,end:m.index+m[0].length,min:null,max:null,unit:m[2].replace(/\s/g,''),raw:m[0]};
    if(c==='이상') o.min=n; else if(c==='초과'){ o.min=n; o.mine=1; } else if(c==='미만'||c==='미만으로'){ o.max=n; o.maxe=1; } else if(c==='에미달'){ o.min=n; o.note='미달 기준'; } else if(c==='만점'){ o.min=0; o.max=n; } else o.max=n;
    out.push(o); }
  if(/(배점|구성|만점|으로\s*한다)/.test(s)){ const re=/(\d+(?:\.\d+)?)\s*점(?![수이])/g; while((m=re.exec(s))){ if(!free(m.index,m.index+m[0].length)) continue; take(m.index,m.index+m[0].length); out.push({i:m.index,end:m.index+m[0].length,min:null,max:+m[1],unit:'점',raw:m[0],alloc:1}); } }
  out.sort((a,b)=>a.i-b.i);
  return out;
}

/* ---------- 한 문장(또는 표 한 줄)에서 후보 만들기 ---------- */
const OBL=/(하여야|해야|하여야만|반드시|필수|할\s*것|하도록|하여\s*제출|한다\.?$|하여야\s*한다|함\.?$|하고)/;
function docNames(s){ const out=[]; let m; RE_DOC.lastIndex=0; while((m=RE_DOC.exec(s))){ let w=m[1]; if(/^(?:에는|에서|에|의)(?:\s|$)/.test(s.slice(m.index+m[0].length))) continue; const before=s.slice(0,m.index).trim().split(/\s+/).pop()||''; if(w.length<=4 && before && !PART_END.test(before) && /[가-힣]$/.test(before) && before.length<=6 && !/^(다음|해당|관련|각종|기타|그|및|또는|위|같이|함께|반드시|모두|각각|별도로|따로|즉시|미리|직접|등)$/.test(before)) w=before+' '+w; w=w.replace(/^(각종|기타|해당|관련)/,''); if(w.length>=2 && !out.includes(w)) out.push(w); } return out.filter(w=>!out.some(v=>v!==w && C(v).includes(C(w)))); }
function splitList(phrase){
  let parts=String(phrase).split(/\s*[,，·ㆍ]\s*|\s+및\s+|\s+또는\s+|\s+그리고\s+/);
  const out=[]; parts.forEach(p=>{ const m=p.match(/^(.+?)([와과])\s+(.+)$/); if(m && ((m[2]==='과')===hasB(m[1].slice(-1)))) out.push(m[1],m[3]); else out.push(p); });
  return out.map(x=>x.trim()).filter(Boolean);
}
function fromSentence(s,ctx,push){
  const made=[];
  const add=o=>{ o.g=ctx.g(s); made.push(o); push(o); };
  // 1) 숫자 기준 → 숫자 범위 / 계산 실마리
  const nums=findNums(s);
  let prevR=null;
  nums.forEach(n=>{
    const after=s.slice(n.end, n.end+40);
    if(prevR && prevR._end!=null && /^\s*(?:~|∼|～|,|이고|이며|부터)?\s*$/.test(s.slice(prevR._end,n.i)) && prevR.unit===n.unit && !n.rate){
      if(n.max!=null&&prevR.max==null){ prevR.max=n.max; if(n.maxe) prevR.maxe=1; prevR._end=n.end; return; }
      if(n.min!=null&&prevR.min==null){ prevR.min=n.min; if(n.mine) prevR.mine=1; prevR._end=n.end; return; } }
    const pre=s.slice(0,n.i).replace(/^(?:다만|단)[,\s]*/,''); const qual={};
    if(/(로부터|부터|이후|후|전|뒤|사후|사전|지난|경과)\s*$/.test(pre) && /^(일|주|개월|월|년|시간)$/.test(n.unit) && n.max!=null){ const base=nounTail(pre.replace(/(로부터|으로부터|부터|이후|후|전|뒤|사후|사전|지난|경과)\s*$/,''),2); add({type:'calc',label:'',expr:'',hint:'기한: '+(base?base+'로부터 ':'')+n.raw.trim()+' — 두 날짜 칸을 일수(…)로 비교',conf:1}); return; }
    let label=nounTail(pre.split(/[,;]|다만|경우(?:에는|에)?|때(?:에는)?|으로서|로서/).pop().split(/[:：]/).pop(),3,qual);
    if(!label){ const cm=pre.match(/([^,;:：]{2,30})[:：]/); if(cm) label=nounTail(cm[1],3); }
    label=label || ctx.rowLabel || ctx.title;
    if(label && qual.q) label+=' ('+qual.q+')';
    if(n.rate){ add({type:'calc',label:'',expr:'',hint:'규정: '+n.rate+(label?' ('+label+')':''),conf:1}); return; }
    const neg=NEG_AFTER.test(after.split(/[.。]/)[0]) && !/(을|를)\s*(초과|넘)/.test(n.raw);
    if(prevR && prevR.label===label && prevR.unit===n.unit && ((prevR.min!=null&&prevR.max==null&&n.max!=null&&n.min==null)||(prevR.max!=null&&prevR.min==null&&n.min!=null&&n.max==null))){
      if(n.max!=null){ prevR.max=n.max; if(n.maxe) prevR.maxe=1; } else { prevR.min=n.min; if(n.mine) prevR.mine=1; } return; }
    const o={type:'range',label,min:n.min,max:n.max,unit:n.unit,conf:label&&!/^(같은|다른|이런|그런|어떤|모든)\s/.test(label)?2:1}; if(n.mine) o.mine=1; if(n.maxe) o.maxe=1; if(n.note) o.note=n.note;
    // "○○ 미만인 자는 신청할 수 없다"처럼 제외 조건이면 허용 범위로 뒤집음 (한쪽 기준일 때만)
    if(neg){ if(o.min!=null&&o.max==null){ o.max=o.min; o.min=null; if(o.mine){ delete o.mine; } else o.maxe=1; o.inv=1; }
             else if(o.max!=null&&o.min==null){ o.min=o.max; o.max=null; if(o.maxe){ delete o.maxe; } else o.mine=1; o.inv=1; }
             else o.neg=1; }
    o._end=n.end; add(o); prevR=o;
  });
  // 2) 필수 서류(첨부·제출) → 꼭 있어야 할 말
  if(/(제출|첨부|구비|붙임|갖추|증빙)/.test(s) && (OBL.test(s)||ctx.row)){
    if(/다음\s*각\s*호/.test(s)) ctx.listDocs();
    else { const got=docNames(s); got.forEach(w=>add({type:'word',words:w,conf:2}));
      const om=s.match(/(.{2,90}?)\s*(?:을|를)\s*(?:[가-힣]+(?:에|에게)\s*)?(?:반드시\s*)?(?:제출|첨부|구비)/);
      if(om){ splitList(om[1].split(/(?:은|는)\s/).pop()).forEach(x=>{ const w=nounTail(x,3); if(w && w.length<=20 && /(서|안|장|증|본|표|록|지|부|철)$/.test(w) && !got.some(g=>C(g).includes(C(w))||C(w).includes(C(g)))){ got.push(w); add({type:'word',words:w,conf:1}); } }); } }
  }
  // 3) 꼭 적어야 할 칸 → 칸 채움
  let m=s.match(/(.{1,60}?)\s*(?:을|를)\s*(?:반드시\s*|모두\s*|빠짐없이\s*|정확히\s*)?(?:기재|기입|명시|표기|적어|적는다|작성하여|작성한다|써야)/);
  if(m && (OBL.test(s)||/반드시|빠짐없이/.test(s)) && !/(하지\s*않|아니|없다|금지)/.test(s)){
    let ph=m[1].split(/[,]?\s*(?:에는|에|에서)\s+/).pop(); ph=ph.replace(/^(?:다만|단)[,\s]*/,'');
    splitList(ph).forEach(p=>{ const l=nounTail(p,3).replace(/란$/,''); if(l && !/서류|신청서|양식|서식/.test(l)) add({type:'need',label:l,conf:2}); });
  }
  if(/(비워\s*두어서는|빈칸\s*없이|공란으로\s*두지)/.test(s)){ const l=nounTail(s.split(/(?:을|를|은|는)\s*(?:비워|빈칸|공란)/)[0],3).replace(/란$/,''); if(l) add({type:'need',label:l,conf:1}); }
  // 4) 쓰면 안 되는 것 → 있으면 안 되는 말 (낱말 확인 필요, 기본 체크 안 함)
  m=s.match(/(.{1,40}?)\s*(?:을|를|은|는)\s*(?:[가-힣]{0,6}?(?:하여서는|해서는|어서는|아서는|여서는)\s*(?:안|아니)\s*된|(?:사용|기재|표기|기입|게재|첨부|적|쓰)[가-힣]{0,3}\s*(?:할\s*)?수\s*없|(?:사용|기재|표기|기입|게재|첨부)?\s*(?:금지|금한다|불가|하지\s*않는다|하지\s*아니한다|하지\s*못한다))/);
  if(m && !/(인정|산입|포함|적용|해당)\s*하지/.test(s)){ const w=nounTail(m[1],2); if(w && !/(자|사람|교원|교사|학생|경우|때|기간|점수|가산점)$/.test(w)) add({type:'ban',words:w,conf:1,chk:1}); }
  // 5) 계산(합산·평균·환산) → 계산 확인 (식은 선생님이 확인)
  if(/(합산|평균을|평균으로|평균하여|환산|산출|산정|더하여|더한)/.test(s) && !nums.some(n=>n.rate)){
    let res=(s.match(/(?:합산|더|평균)[가-힣]*\s*(.{1,15}?)(?:으로|로)\s*(?:한다|산정|본다|정한다)/)||[])[1]||'';
    res=res?nounTail(res,3):'';
    if(!res) res=(s.match(/(총점|합계|평정점|환산점|평균\s?점수|합산\s?점수|최종\s?점수|평점)/)||[])[1]||'';
    let expr='';
    const lm=s.match(/(.{2,60}?)(?:의\s*(?:점수|값)?)?\s*(?:을|를)\s*(?:모두\s*)?(합산|더하여|더한|평균)/);
    if(lm){ const items=splitList(lm[1].split(/\s(?:은|는)\s/).pop()).map(x=>nounTail(x,3)).filter(Boolean); if(items.length>=2){ expr=items.map(x=>'['+x+']').join('+'); if(lm[2]==='평균') expr='('+expr+')/'+items.length; } }
    if(/반올림/.test(s)){ const d=(s.match(/소수\s*(?:점\s*)?(?:이하\s*)?(첫째|둘째|셋째|넷째)/)||[])[1]; const k={첫째:0,둘째:1,셋째:2,넷째:3}[d]; if(expr && k!=null) expr='반올림('+expr+','+k+')'; }
    if(res||expr) add({type:'calc',label:res.replace(/\s/g,' '),expr,hint:'규정: '+s.slice(0,60),conf:res&&expr?2:1});
  }
  return made;
}

/* ---------- 조각 하나 분석: 조·항·호·목을 따라가며 문장/표 줄 단위로 ---------- */
function analyzeChunk(doc,c,push){
  const lines=String(c.x||'').split('\n');
  const st={hang:'',ho:'',mok:''}; const title=titleName(c.t);
  const units=[]; let cur=null;
  const open=(kind,text)=>{ cur={kind,text,st:Object.assign({},st)}; units.push(cur); };
  lines.forEach(raw=>{ const line=raw.replace(/\s+$/,''); const s=line.trim(); if(!s) return; let m;
    if((m=s.match(RE_HANG))){ st.hang=m[1]; st.ho=''; st.mok=''; open('s',s.slice(m[0].length)); return; }
    if((m=s.match(RE_HO)) && !/^\d{1,2}\.\s*\d/.test(s)){ st.ho=m[1]; st.mok=''; open('s',s.slice(m[0].length)); return; }
    if((m=s.match(RE_MOK))){ st.mok=m[1]; open('s',s.slice(m[0].length)); return; }
    if(isRow(line)){ open('row',line); cur=null; return; }
    if(cur && cur.kind==='s'){ cur.text+=(/[가-힣]$/.test(cur.text)&&/^[가-힣]/.test(s)&&cur.text.slice(-1)!==' '?' ':' ')+s; }
    else open('s',s);
  });
  let header=null, listDocsFor=null; const groupC=new Map(); // 항(또는 조) 단위 후보 → 단서 붙이기
  units.forEach(u=>{
    const gk=[u.st.hang,u.st.ho,u.st.mok].join('|'); if(!groupC.has(gk)) groupC.set(gk,[]);
    const grp=groupC.get(gk);
    const ref=refOf(c.t,u.st);
    const unitText=u.text.replace(/\s+/g,' ').trim();
    const ctx={title, row:u.kind==='row', rowLabel:'',
      g:q=>({doc:doc.name,pg:c.pg||'',t:ref,up:c.up||'',x:(c.t?c.t+'\n':'')+unitText.slice(0,1100),q:String(q).slice(0,240)}),
      listDocs:()=>{ listDocsFor=u.st.hang||'_'; }};
    const pushG=o=>{ grp.push(o); push(o); };
    if(u.kind==='row'){
      const cs=cellsOf(u.text);
      const numCells=cs.filter(x=>/^\d+(?:\.\d+)?\s*(?:점)?$/.test(x)).length;
      if(!numCells && cs.some(x=>/(항목|구분|배점|점수|기준|가산점|상한|비고|평정|서류|내용|한도|최고|최대)/.test(x)) && cs.every(x=>!/\d/.test(x))){ header=cs; return; }
      ctx.rowLabel=cs.find(x=>/[가-힣]/.test(x) && !/^\d/.test(x))||'';
      ctx.rowLabel=ctx.rowLabel.replace(/\s+/g,' ').trim();
      const before=[];
      fromSentence(cs.join(' '), ctx, o=>{ before.push(o); pushG(o); });
      // 머리줄이 '배점·상한' 같은 칸에 맨숫자만 있으면 상한으로
      if(header && !before.some(o=>o.type==='range')){
        cs.forEach((x,i)=>{ const mm=x.match(/^(\d+(?:\.\d+)?)\s*(점)?$/); const hd=header[i]||''; if(mm && /(배점|만점|상한|최고|최대|한도|가산점|점수|점)/.test(hd)){ const lo=/(최저|최소|하한)/.test(hd); const o={type:'range',label:ctx.rowLabel+(cs.filter(y=>/^\d/.test(y)).length>1&&hd?' '+hd:''),min:lo?+mm[1]:null,max:lo?null:+mm[1],unit:'점',conf:ctx.rowLabel?2:1}; o.g=ctx.g(u.text+' (표: '+header.join(' / ')+')'); pushG(o); } });
      }
      if(header && header.some(h=>/(제출|구비|서류)/.test(h))){ docNames(u.text).forEach(w=>{ const o={type:'word',words:w,conf:2}; o.g=ctx.g(u.text); pushG(o); }); }
      return;
    }
    header=null;
    // '다음 각 호의 서류'의 호 목록 → 서류 이름마다 꼭 있어야 할 말
    if(listDocsFor!==null && u.st.ho && (u.st.hang||'_')===listDocsFor && unitText.length<=70 && !/[다함]\.$/.test(unitText)){
      let w=docNames(unitText)[0] || unitText.replace(/\(.*?\)/g,'').replace(/\s*(?:각\s*)?\d+\s*부\.?$/,'').replace(/[.;,]$/,'').trim();
      if(w && w.length<=30){ const o={type:'word',words:w,conf:2}; const cm=unitText.match(/\(([^)]*(?:해당|필요|경우|한함|한한다)[^)]*)\)/); if(cm){ o.cond=1; o.ex=[cm[1]+' (조건부 서류)']; } o.g=ctx.g(unitText); pushG(o); }
      return;
    }
    if(!u.st.ho && (u.st.hang||'_')!==listDocsFor) listDocsFor=null;
    sents(unitText).forEach(s=>{
      const mid=s.match(/^(.{6,}?)(?:,\s*|\s)(하되|다만|단,)\s*(.+)$/);
      if(mid && findNums(mid[1]).length && EXC.test(mid[2]+' '+mid[3])){ const ex=(mid[2]+' '+mid[3].replace(/^[,\s]+/,'')).slice(0,200); fromSentence(mid[1],ctx,pushG).forEach(o=>{ (o.ex=o.ex||[]).includes(ex)||o.ex.push(ex); }); return; }
      if(EXC.test(s)){ const ex=s.slice(0,200); const target=grp.length? grp : null; const made=fromSentence(s,ctx,pushG); if(target) target.filter(o=>!made.includes(o)).forEach(o=>{ (o.ex=o.ex||[]).includes(ex)||o.ex.push(ex); }); made.forEach(o=>{ o.fromEx=1; }); return; }
      fromSentence(s,ctx,pushG);
    });
  });
}

/* ---------- 같은 기준 합치기 + 다른 기준 표시 + 기본 체크 ---------- */
function keyOf(o){ return [o.type,o.type==='calc'&&!o.expr?C(o.hint):'',C(o.label),o.min==null?'':o.min,o.max==null?'':o.max,o.mine?1:0,o.maxe?1:0,o.unit||'',C(o.words),C(o.expr)].join('|'); }
function finish(raw){
  const map=new Map(), out=[];
  raw.forEach(o=>{ const k=keyOf(o); const was=map.get(k);
    if(was){ const r=o.g.doc+' '+o.g.t; if(r!==was.g.doc+' '+was.g.t && !was.also.includes(r)) was.also.push(r); (o.ex||[]).forEach(e=>{ if(!was.ex.includes(e)) was.ex.push(e); }); return; }
    o.ex=o.ex||[]; o.also=[]; o.conflict=[]; map.set(k,o); out.push(o); });
  // 같은 칸 이름의 숫자 범위가 서로 다르면 서로 알려 줌
  const byL={}; out.filter(o=>o.type==='range'&&o.label).forEach(o=>{ (byL[C(o.label)+'|'+o.unit]=byL[C(o.label)+'|'+o.unit]||[]).push(o); });
  Object.values(byL).forEach(a=>{ if(a.length>1) a.forEach(o=>{ o.conflict=a.filter(x=>x!==o).map(x=>rangeText(x)+' ('+x.g.t+')'); }); });
  out.forEach((o,i)=>{ o.id='c'+i;
    o.missing= (o.type==='range'||o.type==='need'||o.type==='calc')&&!o.label? '칸 이름' : (o.type==='calc'&&!o.expr? '계산식' : '');
    o.on= !o.missing && !o.neg && !o.chk && !o.fromEx && !o.cond && !o.conflict.length && o.conf>=2; });
  return out;
}
function rangeText(o){ const u=o.unit||''; const a=o.min!=null? o.min+u+(o.mine?' 초과':' 이상'):''; const b=o.max!=null? o.max+u+(o.maxe?' 미만':' 이하'):''; return [a,b].filter(Boolean).join(' ~ '); }

/* chunks: [{doc:{name}, c:{t,up,pg,x}}] → 후보 목록 */
function extract(chunks){
  const raw=[]; const push=o=>raw.push(o);
  chunks.forEach(({doc,c})=>{ try{ analyzeChunk(doc,c,push); }catch(e){} });
  return finish(raw);
}
window.CKGEN={extract,rangeText,_t:{strip,nounTail,findNums,sents,docNames,splitList,refOf,analyzeChunk}};
})();
