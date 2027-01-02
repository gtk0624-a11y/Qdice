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
const notice2=(t,b)=>{const L=notice(t,b),h=(String(t).split('\n').map(x=>x.trim()).find(x=>x)||'');if(L.length<1||/\d+\s*[월\/.]\s*\d+/.test(h))return L;const H=h.replace(/[\[<【(][^\]>】)]*[\]>】)]/g,'').replace(/\s*(안내|알림|공지)(문|장)?\s*$/,'').replace(/^[^가-힣A-Za-z0-9]+/,'').slice(0,24).trim();return H.length<2?L:L.map(e=>e.t.length<=9&&!e.t.includes(H)&&/^(신청|접수|제출|기간|일시|운영|모집|동의서|신청서|회신|납부|발표|마감|희망)/.test(e.t)?{...e,t:H+' '+e.t}:e).map(e=>({...e,t:e.t.replace(/(은|는) (제출|납부|회신)/,' $2')}))};
G.MPP={notice:notice2,rows,plan,week,norm};if(typeof module!='undefined')module.exports=G.MPP})(typeof globalThis!='undefined'?globalThis:window);
