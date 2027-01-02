/* 학교 알림과 평가계획서를 읽어 날짜와 항목을 뽑는다. 브라우저와 node 둘 다에서 쓴다. */
(function(G){'use strict';
const p2=n=>String(n).padStart(2,'0'),iso=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getMonth()==m-1?y+'-'+p2(m)+'-'+p2(d):null};
/* ---- 학교 알림 ---- */
const DAY='(?:\\s*[(\\[]\\s*[월화수목금토일](?:요일)?[^)\\]]{0,6}[)\\]]|\\s*[월화수목금토일]요일)?';
const ONE=`(?:(20\\d\\d|['’]?\\d\\d)\\s*(?:년|\\.|-|/)\\s*)?(\\d{1,2})\\s*(?:월|\\.|/|-)\\s*(\\d{1,2})\\s*(?:일|\\.)?${DAY}`;
const TIME='(?:(오전|오후|낮|밤)\\s*)?(\\d{1,2})\\s*(?::\\s*(\\d{2})|시(?:\\s*(\\d{1,2})\\s*분|\\s*(반))?)';
const KINDS=[['제출',/제출|마감|까지|신청|접수|회신|납부|예약/],['시험',/시험|고사|평가|지필/],['쉬는 날',/휴업|방학식|재량|공휴|대체|휴일|연휴/],['학교',/./]];
const clean=s=>s.replace(/^\s*(?:\d{1,2}|[가-하])[.)]\s+/,'').replace(/^[\s\-–—•·◦▪■□◆◇○●▶▷※*#>~:,.)\]]+|[\s\-–—:,~(\[]+$/g,'').replace(/\s{2,}/g,' ').trim();
const LAB=/^(?:\d+[.)]\s*|[가-하][.)]\s*)?(일\s*시|일\s*자|날\s*짜|기\s*간|시\s*간|때|일정|신청\s*기간|접수\s*기간|제출\s*기한|제출\s*기간|마감|운영\s*기간|대상|장소|내용|방법|준비물)\s*[:：]?\s*/;
function notice(text,base){
 const b=base?new Date(base):new Date(),lines=String(text).replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(Boolean),out=[];let head='',lastY=null;
 const year=(y,m)=>{if(y){y=y.replace(/\D/g,'');return y.length==2?2000+ +y:+y}if(lastY)return lastY;const by=b.getFullYear(),bm=b.getMonth()+1;return m<bm-3?by+1:m>bm+9?by-1:by};
 const title0=lines.find(l=>!new RegExp(ONE).test(l)&&l.length>3&&l.length<60&&!/안녕하|학부모님|가정에|귀댁|드립니다|바랍니다/.test(l))||lines[0]||'';
 for(let li=0;li<lines.length;li++){const L=lines[li];const re=new RegExp(ONE,'g');let m,hits=[];
  while(m=re.exec(L)){const pre=L[m.index-1],nx=L[re.lastIndex]||'';if(/[\d\-]/.test(pre||'')||/^\d/.test(nx)&&!/^\d{1,2}\s*(:|시)/.test(L.slice(re.lastIndex)))continue;const mo=+m[2],d=+m[3];if(mo<1||mo>12||d<1||d>31)continue;if(!/월|년|일|\(|\d\s*[.\/-]\s*\d/.test(m[0]))continue;
   if(/^\d{1,2}\.\d{1,2}$/.test(m[0].trim())&&!/[~(]/.test(nx)&&/점|%|배|cm|kg|도/.test(L.slice(re.lastIndex,re.lastIndex+3)))continue;
   const Y=year(m[1],mo);if(m[1])lastY=Y;const s=iso(Y,mo,d);if(s)hits.push({s,i:m.index,e:re.lastIndex})}
  if(!hits.length){if(L.length<60&&!LAB.test(L)&&!/안녕하|학부모님|기원|드립니다|바랍니다|습니다|세요/.test(L))head=clean(L.replace(/^\d+[.)]\s*/,''));continue}
  let pe=0;for(let h=0;h<hits.length;h++){const a=hits[h],n=hits[h+1];let end='',stop=a.e;const gap=n?L.slice(a.e,n.i):'';
   if(n&&/^[^가-힣]*(?:\d{1,2}[:시]\d{0,2}[^가-힣]*)?[~∼～\-–]\s*$|부터\s*$/.test(gap)&&gap.length<22){end=n.s;stop=n.e;h++}
   else{const t=L.slice(a.e).match(/^\s*[~∼～\-–]\s*(\d{1,2})\s*일/);if(t){const[y,mo]=a.s.split('-');end=iso(+y,+mo,+t[1])||'';stop=a.e+t[0].length+(L.slice(a.e+t[0].length).match(new RegExp('^'+DAY))||[''])[0].length}}
   const nextI=hits[h+1]?hits[h+1].i:L.length;let after=L.slice(stop,nextI),before=L.slice(pe,a.i);pe=nextI;
   const tm=after.match(new RegExp('^[\\s,(]*'+TIME+'(?:\\s*[~∼～\\-–]\\s*'+TIME+')?(?:\\s*(?:까지|부터|이후|이전|경))?'))||null;let time='';
   if(tm){const f=(ap,h1,m1,m2,hf)=>{let H=+h1;if(/오후|밤/.test(ap||'')&&H<12)H+=12;if(!ap&&H>0&&H<7)H+=12;return p2(H)+':'+p2(hf?30:+(m1||m2||0))};if(+tm[2]<25){time=f(tm[1],tm[2],tm[3],tm[4],tm[5]);if(tm[7])time+='~'+f(tm[6]||(+tm[7]<+tm[2]||/오후/.test(tm[1]||'')?'오후':''),tm[7],tm[8],tm[9],tm[10]);after=after.slice(tm[0].length)}}
   before=clean(before);const lab=LAB.exec(before+' ');let body=clean([before.replace(LAB,''),after.replace(/^\s*(까지|부터|에|은|는|의)(?=\s|$)/,' ')].filter(x=>clean(x)).join(' ').replace(/^(까지|부터)\s*/,''));
   if(/기간|기한|마감/.test(before)&&before.length>3&&body.length<2)body=before;else if(lab&&/신청|접수|제출|마감/.test(lab[1])&&body.length<4)body=(head||title0)+' '+lab[1].replace(/\s/g,'');
   const H=clean((head||title0).replace(/^\[[^\]]*\]\s*/,'').replace(/\s*(안내|알림|공지)(문|드립니다)?$/,''));let t=body;if(t.length<3)t=H;else if(t.length<5&&H&&!H.includes(t)&&H.length<40)t=H+' '+t;t=clean(t.replace(/[()]\s*$/,''));if(t.length>48)t=t.slice(0,47)+'…';
   const ctx=L.slice(0,120),k=(KINDS.find(x=>x[1].test(ctx))||['학교'])[0];
   if(!out.some(o=>o.d==a.s&&o.t==t))out.push({d:a.s,d2:end&&end>a.s?end:'',tm:time,t:t||'학교 일정',k,src:L})}}
 return out}
/* ---- 평가계획서 (학교알리미 공시 양식) ---- */
/* pdf.js 글자 조각을 줄 단위로 되살린다 */
function rows(items){const a=items.filter(i=>i.str&&i.str.trim()).map(i=>({x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||10,s:i.str})).sort((p,q)=>q.y-p.y||p.x-q.x),R=[];
 for(const i of a){const r=R.find(r=>Math.abs(r.y-i.y)<Math.max(2.6,i.h*.35));if(r)r.c.push(i);else R.push({y:i.y,c:[i]})}
 return R.sort((p,q)=>q.y-p.y).map(r=>{r.c.sort((p,q)=>p.x-q.x);let s='',x=null;for(const c of r.c){if(x!=null){const g=c.x-x;s+=g>c.h*1.6?'   ':g>c.h*.22?' ':''}s+=c.s;x=c.x+c.w}const o=new String(s.replace(/\u00a0/g,' '));o.c=r.c;return o})}
/* 표의 한 줄에서 칸을 x 위치로 묶어 시기를 읽는다 */
function cols(R){const C=[];for(const r of R)for(const i of r.c||[]){const a=i.x,b=i.x+i.w,c=C.find(c=>a<c.b+i.h&&b>c.a-i.h);if(c){c.a=Math.min(c.a,a);c.b=Math.max(c.b,b);c.t.push(i)}else C.push({a,b,t:[i]})}return C.sort((p,q)=>p.a-q.a).map(c=>{c.t.sort((p,q)=>Math.abs(p.y-q.y)>3?q.y-p.y:p.x-q.x);return c.t.map(i=>i.s).join('')})}
const norm=s=>s.replace(/[\s·・‧•().,]/g,'').replace(/[①-⑳]/g,'');
const PER=/(\d{1,2})\s*월\s*(\d)\s*(?:주?\s*[~∼～\-–]\s*(?:(\d{1,2})\s*월\s*)?(\d)\s*주|주)/g;
function monday(y,m,n){const f=new Date(y,m-1,1),w=(f.getDay()+6)%7;return new Date(y,m-1,1-w+(w>=3?7:0)+7*(n-1))}
const week=(y,m,n,end)=>{const d=monday(y,m,n);if(end)d.setDate(d.getDate()+4);return iso(d.getFullYear(),d.getMonth()+1,d.getDate())};
const SUB=[['기술','기술·가정'],['국어','국어'],['도덕','도덕'],['사회','사회'],['수학','수학'],['과학','과학'],['체육','체육'],['음악','음악'],['미술','미술'],['영어','영어'],['정보','정보'],['역사','역사'],['한문','한문'],['진로','진로']];
const HEAD=/(20\d\d)\s*학년도\s*(\d)\s*학기\s*(\d)\s*학년\s*([가-힣․·・‧\s]+?)과?\s*교수/;
function plan(lines){const S=[];let c=null;for(const l of lines){const m=l.match(HEAD);if(m){const nm=(SUB.find(x=>m[4].replace(/\s/g,'').startsWith(x[0]))||[0,m[4].trim()])[1];if(!c||c.s!=nm||c.sem!=+m[2]){c={y:+m[1],sem:+m[2],g:+m[3],s:nm,L:[]};S.push(c)}}if(c)c.L.push(l)}
 const out=[];for(const c of S){const L=c.L,A=[];L.forEach((l,i)=>{const m=l.match(/평가\s*영역\s+(.+)$/);if(!m||/선택형|정기/.test(l))return;const near=[L[i-1]||'',l,L[i+1]||''].join(' ');if(!/영역|만점|-\s*$|점/.test(near))return;if(!/^\s*\d?\s*평가\s*영역/.test(l))return;
   if(!L.slice(i,i+8).some(x=>/수행\s*과제|성취\s*기준/.test(x)))return;let nm=m[1].replace(/영역\s*만점.*$/,'').replace(/만점.*$/,'').replace(/\s*-\s*$/,'');const pm=(l.match(/영역\s*만점\s*(\d+)/)||l.match(/(\d+)\s*점\s*$/)||(L[i+1]||'').match(/만점\s*(\d+)\s*점?/)||(L[i-1]||'').match(/(\d+)\s*점\s*$/)||[])[1];nm=nm.replace(/\d+\s*점\s*$/,'').trim();A.push({i,nm,pts:pm?+pm:null})});
  if(!A.length)continue;
  /* 평가 시기 줄: 정기시험 시기를 빼고 뒤에서부터 영역 수만큼 */
  let per=[];const first=A[0].i,LB=/교육과정|성취\s*기준|평가\s*요소|평가\s*방법|세부\s*기준|반영|논술형|영역|총점/;for(let i=0;i<first;i++)if(/평가\s*시기/.test(L[i])){const R=[L[i]];for(let j=1;j<4&&i-j>=0;j++){const t=L[i-j];if(LB.test(t)||!/[월주~∼～\-–]/.test(t))break;R.unshift(t)}for(let j=1;j<4&&i+j<first;j++){const t=L[i+j];if(LB.test(t)||/^\s*[\[·⋅•]/.test(t)||!/[월주~∼～\-–]/.test(t))break;R.push(t)}const pr=[];for(const t of cols(R)){const g=[...t.replace(/\s/g,'').matchAll(PER)];if(g.length==2&&/^[~∼～\-–]$/.test(t.replace(/\s/g,'').slice(g[0].index+g[0][0].length,g[1].index)))pr.push([g[0][0]+'~'+g[1][0],g[0][1],g[0][2],g[1][1],g[1][2]]);else if(g.length)pr.push(g[0])}if(pr.length>=A.length||pr.length>per.length)per=pr}
  if(per.length>A.length)per=per.slice(-A.length);
  A.forEach((a,n)=>{const B=L.slice(a.i,A[n+1]?A[n+1].i:L.length),o={s:c.s,sem:c.sem,y:c.y,g:c.g,t:a.nm,pts:a.pts,crit:[],how:''};
   const tk=B.findIndex(x=>/수행\s*과제/.test(x));if(tk>=0){const v=B[tk].replace(/.*수행\s*과제\s*/,'').trim();if(v){o.task=v;if(norm(v).startsWith(norm(a.nm))||norm(v)==norm(a.nm))o.t=v.length<32?v:o.t}}
   const how=[];for(const x of B){for(const m of x.matchAll(/[☑■]\s*([가-힣․·・‧]+(?:\([^)]*\))?)/g))if(!/교사/.test(m[1])&&!how.includes(m[1]))how.push(m[1]);if(/평가\s*요소.*수행\s*수준/.test(x))break}o.how=how.map(x=>x.replace(/[․・‧]/g,'·')).join(', ');
   const q=per[per.length-A.length+n];if(q){const m2=+(q[3]||q[1]),n2=+(q[4]||q[2]);o.when=q[0].replace(/\s+/g,' ').replace(/\s*([월주~])\s*/g,'$1').replace(/월/g,'월 ').trim();o.d=week(c.y,+q[1],+q[2]);o.d2=week(c.y,m2,n2,1)}
   /* 채점기준: 점수가 다시 커지는 줄이 새 요소의 만점 조건 */
   const s0=B.findIndex(x=>/평가\s*요소.*수행\s*수준/.test(x));if(s0>=0){let prev=-1,buf=[];for(let i=s0+1;i<B.length;i++){const x=B[i].trim();if(/기본\s*점수|정의적|백지|미인정/.test(x))break;if(!x||/평가\s*요소.*수행/.test(x))continue;
     const m=x.match(/^(|.*?\s)(\d{1,2})\s*$/),w=x.match(/^(.*?)\s*(매우 ?우수|우수|보통|미흡|매우 ?미흡|상|중|하)\s*$/);const sc=c.sem==2||a.pts?(m?+m[2]:null):(w?({매우우수:5,우수:4,보통:3,미흡:2,매우미흡:1,상:5,중:3,하:1})[w[2].replace(/ /g,'')]:null);
     if(sc==null){buf.push(x);if(buf.length>2)buf.shift();continue}const tx=((m||w)[1]||'').trim();if(sc>=prev&&prev!=sc||prev==-1){let t=tx.length>8?tx:(buf.join(' ')+' '+tx).trim();t=t.replace(/^\(?\d+점\)?\s*/,'');o.crit.push(c.sem==2||a.pts?{n:'',c:t,p:sc}:{n:'',c:t})}prev=sc;buf=[]}}
   out.push(o)})}
 return out}
/* ---- 진도표: 표의 선으로 칸을 나눠 주마다 단원을 읽는다 ---- */
function segs(ops,O){let m=[1,0,0,1,0,0],st=[],pend=[],H=[],V=[];const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]],pt=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 const line=(a,b)=>{if(!a||!b)return;const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);if(dy<2.6&&dx>4)pend.push(['h',(a[1]+b[1])/2,Math.min(a[0],b[0]),Math.max(a[0],b[0])]);else if(dx<2.6&&dy>4)pend.push(['v',(a[0]+b[0])/2,Math.min(a[1],b[1]),Math.max(a[1],b[1])])};
 const rect=(x,y,w,h,k)=>{const a=pt(x,y),b=pt(x+w,y+h);if(Math.abs(a[0]-b[0])<2.6||Math.abs(a[1]-b[1])<2.6)line(a,b);else if(k){line(a,[b[0],a[1]]);line([a[0],b[1]],b);line(a,[a[0],b[1]]);line([b[0],a[1]],b)}};let rc=[];
 const N=Object.fromEntries(Object.entries(O).map(x=>[x[1],x[0]]));ops.fnArray.forEach((f,i)=>{const n=N[f],a=ops.argsArray[i];
  if(n=='save')st.push(m);else if(n=='restore')m=st.pop()||m;else if(n=='transform')m=mul(m,a);
  else if(n=='paintFormXObjectBegin'){st.push(m);if(a[0])m=mul(m,a[0])}else if(n=='paintFormXObjectEnd')m=st.pop()||m;
  else if(n=='constructPath'&&Array.isArray(a[0])){const c=a[1];let j=0,cur=null,s0=null,box=[];for(const o of a[0]){if(o==O.moveTo){cur=s0=pt(c[j],c[j+1]);j+=2;box=[cur]}else if(o==O.lineTo){const q=pt(c[j],c[j+1]);j+=2;line(cur,q);cur=q;box.push(q)}else if(o==O.curveTo)j+=6;else if(o==O.curveTo2||o==O.curveTo3)j+=4;else if(o==O.rectangle){rc.push([c[j],c[j+1],c[j+2],c[j+3],m]);j+=4}else if(o==O.closePath&&cur){line(cur,s0);cur=s0}}}
  else if(/troke|ill/.test(n||'')&&!/Color|Line|Alpha|Pattern/.test(n)){const sv=m;for(const r of rc){m=r[4];rect(r[0],r[1],r[2],r[3],/troke/.test(n))}m=sv;for(const l of pend)(l[0]=='h'?H:V).push(l.slice(1));pend=[];rc=[]}else if(n=='endPath'){pend=[];rc=[]}});
 return{H,V}}
const SUBN=t=>{t=t.replace(/\s/g,'');return(SUB.find(x=>t.includes(x[0]))||[0,''])[1]};
/* 한 쪽에서 진도표 줄을 읽는다. c는 쪽을 넘어 이어지는 정보(과목, 학년도, 학기, 월) */
function jpage(items,sg,c){const T=items.filter(i=>i.str&&i.str.trim()).map(i=>({x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||10,s:i.str})),out=[],R=rows(items);
 const tx=(x0,x1,y0,y1)=>{const a=T.filter(i=>{const cx=i.x+i.w/2,cy=i.y+i.h*.35;return cx>x0&&cx<x1&&cy>y0&&cy<y1}).sort((p,q)=>Math.abs(p.y-q.y)>3?q.y-p.y:p.x-q.x),L=[];for(const i of a){const l=L[L.length-1];if(l&&Math.abs(l.y-i.y)<=3){l.s+=(i.x-l.e>i.h*.22?' ':'')+i.s;l.e=i.x+i.w}else L.push({y:i.y,s:i.s,e:i.x+i.w})}return L.map(l=>l.s.trim()).filter(Boolean)};
 const marks=[];for(const r of R){const t=String(r),m=t.match(HEAD);const y=r.c[0].y;if(m)marks.push({y,s:(SUB.find(x=>m[4].replace(/\s/g,'').startsWith(x[0]))||[0,m[4].trim()])[1],Y:+m[1],sem:+m[2]});else{const g=t.match(/(20\d\d)\s*학년도/),k=t.match(/([12])\s*학기/),f=/진도|교과|과목/.test(t)&&SUBN(t);if(g||f&&/진도|과목/.test(t)&&t.length<40)marks.push({y,...(g?{Y:+g[1]}:{}),...(k?{sem:+k[1]}:{}),...(f&&t.length<40?{s:f}:{})});const mo=t.match(/^\W*(\d{1,2})\s*월\s*$/);if(mo)marks.push({y,mo:+mo[1]})}}
 const ends=[...new Set(sg.H.map(h=>Math.round(h[0])))];
 const cell=(x,y)=>{let t=1e9,b=-1e9;for(const h of sg.H)if(h[1]-1<=x&&h[2]+1>=x){if(h[0]>y&&h[0]<t)t=h[0];if(h[0]<=y&&h[0]>b)b=h[0]}return[b,t]},colx=(x,y)=>{let l=-1e9,r=1e9;for(const v of sg.V)if(v[1]-1<=y&&v[2]+1>=y){if(v[0]<x&&v[0]>l)l=v[0];if(v[0]>=x&&v[0]<r)r=v[0]}return[l,r]};
 const heads=T.filter(i=>/단원|학습내용|수업내용|진도내용|지도내용/.test(i.s.replace(/\s/g,''))&&i.s.trim().length<16).sort((p,q)=>q.y-p.y),seen=[];
 for(const h of heads){const hy=h.y+h.h*.3,hx=h.x+h.w/2,U=colx(hx,hy),hc=cell(hx,hy);if(U[0]<-1e8||U[1]>1e8||hc[0]<-1e8||hc[1]>1e8||seen.some(s=>Math.abs(s-hc[0])<4))continue;seen.push(hc[0]);
  /* 머리줄의 칸 이름 */const xs=[...new Set(sg.V.filter(v=>v[1]-1<=hy&&v[2]+1>=hy).map(v=>Math.round(v[0])))].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>4),C=[];for(let i=0;i+1<xs.length;i++)C.push({a:xs[i],b:xs[i+1],m:(xs[i]+xs[i+1])/2,t:tx(xs[i],xs[i+1],hc[0],hc[1]).join('').replace(/\s/g,'')});
  const F=re=>C.find(k=>re.test(k.t)),W=F(/^주$|주차|^주별|^주\(|시기|기간|^월\/주|^월주|날짜|일자/),M=F(/^월$/),un=C.find(k=>k.a<hx&&k.b>hx),ST=F(/성취기준/),EV=F(/평가방법|평가계획|^평가$|비고/),SX=F(/^과목|^교과$/);if(!W||!un)continue;
  const ctx=()=>{for(const k of marks)if(k.y>hc[0]){for(const z of['s','Y','sem'])if(k[z]!=null)c[z]=k[z]}let mo=null;for(const k of marks)if(k.y>hc[0]&&k.mo)mo=k.mo;if(mo)c.mo=mo};ctx();
  let y=hc[0]-1,g=0;while(g++<60){const w=cell(W.m,y);if(w[0]<-1e8||w[1]-w[0]>700)break;const my=(w[0]+w[1])/2,v=colx(W.m,my);if(v[0]<-1e8)break;y=w[0]-1;if(w[1]-w[0]<6)continue;const wt=tx(W.a,W.b,w[0],w[1]);if(M){const k=cell(M.m,my),t=tx(M.a,M.b,k[0],k[1]).join('').match(/\d{1,2}/);if(t)c.mo=+t[0]}
   /* 한 주 칸 안에서 단원이 나뉘면 모두 모은다 */const us=[],cs=[];let yy=w[1]-1,q=0;while(yy>w[0]+1&&q++<12){const k=cell(un.m,yy);if(k[0]<-1e8)break;const t=tx(un.a,un.b,k[0],k[1]).join('\u0001').trim();if(t&&!us.includes(t))us.push(t);yy=k[0]-1}
   if(ST){const k=cell(ST.m,my);cs.push(tx(ST.a,ST.b,k[0],k[1]).join('\u0001'))}const ek=EV&&cell(EV.m,my),ev=EV?tx(EV.a,EV.b,ek[0],ek[1]).join(' '):'',sx=SX?(k=>SUBN(tx(SX.a,SX.b,k[0],k[1]).join('')))(cell(SX.m,my)):'';
   if(/^(월|주|단원)/.test(wt.join('')))continue;out.push({s:sx||c.s||'',Y:c.Y,sem:c.sem,mo:c.mo,wt,u:us,c:cs.join(' '),ev})}}
 return out}
/* 칸에서 읽은 줄을 날짜가 있는 진도로 바꾼다 */
const UN=t=>(/\([^)]*$/.test(t)?t+')':t).replace(/\s+/g,' ').replace(/([가-힣]) (?=[은는을를의과와로]( |$))/g,'$1').trim();
/* 좁은 칸에서 끊긴 낱말을 문서 전체의 띄어쓰기에 맞춰 잇는다 */
function spacer(lines){const J=new Map,S=new Map,B=new Map,ad=(m,k)=>m.set(k,(m.get(k)||0)+1);for(const l of new Set((lines||[]).map(String))){const t=String(l).replace(/\s+/g,' ');for(let i=0;i+2<t.length;i++){const a=t[i],b=t[i+1],c=t[i+2];if(b==' ')ad(B,a+' '+c);else ad(B,a+b);if(a!=' '&&b!=' '&&c!=' ')ad(J,a+b+c);else if(b==' '&&t[i+3]&&t[i+3]!=' ')ad(S,a+'|'+c+t[i+3]);if(a!=' '&&b!=' '&&c==' '&&t[i+3])ad(S,a+b+'|'+t[i+3])}}
 return t=>{t=t.replace(/[ \t]*\u0001[ \t]*/g,'\u0001').replace(/ +/g,' ').trim();const n=[...t].filter(c=>c!=' '&&c!='\u0001');let o='',k=0,P=-1;for(const c of t){P++;if(c!=' '&&c!='\u0001'){o+=c;k++;continue}const a2=n[k-2]||'',a=n[k-1]||'',b=n[k]||'',b2=n[k+1]||'';if(/[),.\]]/.test(b)||/[(\[]/.test(a)){continue}if(/[.)\]]/.test(a)||/[(\[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ\d]/.test(b)){o+=' ';continue}const j=(J.get(a+b+b2)||0)+(J.get(a2+a+b)||0),s=(S.get(a+'|'+b+b2)||0)+(S.get(a2+a+'|'+b)||0);const one=/(^| )\S$/.test(o)||(()=>{const q=t.slice(0);return k+1<n.length&&/^.[ \u0001]/.test(q.slice(P+1))})();o+=c==' '?((one?j&&j>=s||/[가-힣]{2}/.test(a+b)&&(B.get(a+b)||0)>2*(B.get(a+' '+b)||0)+1:j>2*s+1)?'':' '):(j>s?'':' ')}return o}}
function jindo(raw,Y0,lines){const G={},E=[],SP=spacer(lines);let lastN={};for(const r of raw){const Y=r.Y||Y0,w0=r.wt.join(' ').replace(/\s+/g,' ').trim(),flat=r.wt.join('').replace(/\s/g,'');let n=null,n9=null,mo=r.mo,d='',d2='';
  const sem=r.sem||(mo&&(mo>7||mo<3)?2:1),yr=m=>m<3&&sem==2?Y+1:Y;
  const mw=flat.match(/^(\d{1,2})월(\d)주?/),dt=flat.match(/^(\d{1,2})[.\/월](\d{1,2})일?[^\d~∼～\-–]*[~∼～\-–](?:(\d{1,2})[.\/월])?(\d{1,2})/);
  if(mw){mo=+mw[1];n=+mw[2]}else if(dt){mo=+dt[1];d=iso(yr(mo),mo,+dt[2]);const m2=+(dt[3]||mo);d2=iso(yr(m2),m2,+dt[4])}else{const k=String(r.wt[0]||'').trim().match(/^(\d{1,2})/);if(k)n=+k[1];const q=String(r.wt[0]||'').match(/^\s*(\d)\s*[~∼～\-–,]\s*(\d)(?!\d|\/)/);if(q)n9=+q[2]}
  if(!d){if(n==null)continue;if(mo&&n<7){d=week(yr(mo),mo,n);d2=week(yr(mo),mo,n9||n,1)}else{const b=monday(Y,sem==2?8:3,sem==2?3:1);b.setDate(b.getDate()+7*(n-1));d=iso(b.getFullYear(),b.getMonth()+1,b.getDate());b.setDate(b.getDate()+4);d2=iso(b.getFullYear(),b.getMonth()+1,b.getDate())}}
  if(!d||!d2)continue;const key=Y+'|'+sem+'|'+r.s;(G[key]=G[key]||{y:Y,sem,s:r.s,rows:[]}).rows.push({d,d2,w:mo&&n&&n<7?mo+'월 '+n+(n9?'~'+n9:'')+'주':'',u:r.u.map(x=>UN(SP(x))).filter(x=>x&&!/^[-·]$/.test(x)),c:UN(SP(r.c||'')).slice(0,400),...(/수행/.test(r.ev||'')?{p:1}:{}),...(/정기시험|지필/.test((r.ev||'')+w0)?{x:1}:{})});
  for(const m of (r.ev||'').replace(/\s/g,'').matchAll(/★([가-힣\/]{2,12})\((\d{1,2})\/(\d{1,2})\)/g)){const a=iso(yr(+m[2]),+m[2],+m[3]);if(a)E.push({d:a,d2:'',t:m[1],y:Y,sem})}
  /* 주 칸에 적힌 학교 행사 */const re=/(\d{1,2})\/(\d{1,2})(?:[~∼～\-–](?:(\d{1,2})\/)?(\d{1,2}))?/g;const rest=flat.replace(/^\d(?=\d{1,2}\/)/,'');const H=[...rest.matchAll(re)];H.forEach((m,i)=>{const t=rest.slice(m.index+m[0].length,H[i+1]?H[i+1].index:undefined).replace(/^[)\],:]+|[(\[,]+$/g,'');const a=iso(yr(+m[1]),+m[1],+m[2]);if(!a||!/[가-힣]{2}/.test(t))return;const b=m[4]?iso(yr(+(m[3]||m[1])),+(m[3]||m[1]),+m[4]):'';E.push({d:a,d2:b&&b>a?b:'',t,y:Y,sem})})}
 const ev=[];for(const e of E){const o=ev.find(o=>o.d==e.d);if(o){o.v.push(e)}else ev.push({d:e.d,v:[e]})}
 return{G:Object.values(G).map(g=>{const R=g.rows.sort((a,b)=>a.d<b.d?-1:1),o=[];let pv=null;for(const x of R){if(!x.u.length){if(!x.c||!pv)continue;x.u=pv}pv=x.u;const z=o[o.length-1];if(z&&z.d==x.d&&z.d2==x.d2){for(const u of x.u)if(!z.u.includes(u))z.u.push(u);if(x.p)z.p=1;if(x.x)z.x=1}else o.push(x)}/* 띄어쓰기만 다른 같은 단원은 한 이름으로 */const nm={};for(const x of o)x.u=x.u.map(u=>{const k=u.replace(/[\s.,·()\-]/g,'');return nm[k]=nm[k]||u});return{...g,rows:o}}),ev:ev.map(o=>{const c={};for(const e of o.v)c[e.t+'|'+e.d2]=(c[e.t+'|'+e.d2]||0)+1;const k=Object.entries(c).sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0],[t,d2]=k[0].split('|');return{d:o.d,d2,t,n:o.v.length,y:o.v[0].y,sem:o.v[0].sem}})}}
/* 한글이나 엑셀에서 복사해 붙인 진도표 */
function jtext(t,Y0,s){const raw=[];let mo=null,sem=null,Y=Y0;for(const L of String(t).split('\n')){const g=L.match(/(20\d\d)\s*학년도/);if(g)Y=+g[1];const k=L.match(/([12])\s*학기/);if(k)sem=+k[1];if(g||k&&!/\t/.test(L)){s=SUBN(L)||s;continue}let c=L.split(/\t|\s{3,}|\|/).map(x=>x.trim()).filter(Boolean);if(!c.length)continue;
  let m=L.match(/^\W*(\d{1,2})\s*월\s*$/);if(m){mo=+m[1];continue}m=L.match(/^\s*(?:(\d{1,2})\s*월\s*)?(\d{1,2})\s*주(?:차)?\s*[:：]?\s*(.+)/);if(m){if(m[1])mo=+m[1];raw.push({s,Y,sem,mo:/주차/.test(m[0])&&!m[1]?null:mo,wt:[m[2]],u:[m[3].split(/\t|\s{3,}|\|/)[0].trim()],c:''});continue}
  m=L.match(/^\s*(\d{1,2}[.\/월]\s*\d{1,2}\s*일?\.?\s*(?:\([^)]*\))?\s*[~∼～\-–]\s*(?:\d{1,2}[.\/월]\s*)?\d{1,2}\s*일?\.?(?:\([^)]*\))?)\s*[:：]?\s*(.+)/);if(m){raw.push({s,Y,sem,mo:+m[1].match(/\d+/)[0],wt:[m[1].replace(/\([^)]*\)/g,'')],u:[m[2].split(/\t|\s{3,}|\|/)[0].trim()],c:''});continue}
  if(/^\d{1,2}$/.test(c[0])&&c.length>1){if(/^\d$/.test(c[1])&&c[2]){mo=+c[0];raw.push({s,Y,sem,mo,wt:[c[1]],u:[c[2]],c:''})}else if(!/^\d+$/.test(c[1]))raw.push({s,Y,sem,mo,wt:[c[0]],u:[c[1]],c:''})}}
 return raw}
const notice2=(t,b)=>{const L=notice(t,b),h=(String(t).split('\n').map(x=>x.trim()).find(x=>x)||'');if(L.length<1||/\d+\s*[월\/.]\s*\d+/.test(h))return L;const H=h.replace(/[\[<【(][^\]>】)]*[\]>】)]/g,'').replace(/\s*(안내|알림|공지)(문|장)?\s*$/,'').replace(/^[^가-힣A-Za-z0-9]+/,'').slice(0,24).trim();return H.length<2?L:L.map(e=>e.t.length<=9&&!e.t.includes(H)&&/^(신청|접수|제출|기간|일시|운영|모집|동의서|신청서|회신|납부|발표|마감|희망)/.test(e.t)?{...e,t:H+' '+e.t}:e).map(e=>({...e,t:e.t.replace(/(은|는) (제출|납부|회신)/,' $2')}))};
G.MPP={notice:notice2,rows,plan,week,norm,segs,jpage,jindo,jtext};if(typeof module!='undefined')module.exports=G.MPP})(typeof globalThis!='undefined'?globalThis:window);
