/* =====================================================================
   도디쌤의 규정줍줍 — 구형 한글(.hwp, HWP 5.0) 읽기 (hwp.js)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   · 바깥 부품 없이 브라우저 안에서만 읽습니다. 파일은 어디로도 보내지 않습니다.
   · inflateRaw/cfbRead는 「도디쌤의 바통터치」(baton/)에서 쓰던 것을 그대로 가져왔습니다.
     (한글 파일은 압축 끝에 여분 바이트가 붙어 브라우저 기본 압축 해제가 실패하므로 직접 풉니다)
   · 표는 칸 위치(열·행 주소)대로 다시 맞춰 '이름 │ 값 │ …' 줄로 돌려줍니다.
   돌려주는 값: [{s:줄 글, cells:[칸…]|null, pg:''}]
   오류 이름(err.code): hwp-pw 암호, hwp-dist 배포용(풀기 실패), hwp-drm 보안(DRM), hwp-old 한글 97 이전 형식, hwp-bad 깨진 파일
   v2.2 보강 (kordoc·rhwp 방식 참고, 둘 다 MIT):
   · 배포용(읽기 전용으로 잠근) 문서도 엽니다: ViewText 구역의 첫 레코드에서 키를 꺼내 AES-128로 풀고 압축을 풉니다.
   · 표 캡션(표 제목)을 칸으로 착각하지 않습니다: TABLE 레코드 '앞'의 목록 머리는 캡션, '뒤'만 칸.
   · 머리말·꼬리말(쪽마다 반복되는 글)은 빼고 읽습니다.
   ===================================================================== */
(function(){
'use strict';
function inflateRaw(src){
  let pos=0,bit=0,cur=0,o=new Uint8Array(src.length*4+1024),op=0;
  const bits=n=>{ let v=0; for(let i=0;i<n;i++){ if(bit===0){ if(pos>=src.length) throw new Error('압축 데이터가 잘렸습니다'); cur=src[pos++]; bit=8; } v|=(cur&1)<<i; cur>>=1; bit--; } return v; };
  const mk=lens=>{ const count=new Uint16Array(16), sym=new Uint16Array(lens.length), offs=new Uint16Array(16); lens.forEach(l=>count[l]++); count[0]=0; for(let i=1;i<16;i++) offs[i]=offs[i-1]+count[i-1]; lens.forEach((l,sy)=>{ if(l) sym[offs[l]++]=sy; }); return {count,sym}; };
  const dec=h=>{ let code=0,first=0,index=0; for(let len=1;len<16;len++){ code|=bits(1); const c=h.count[len]; if(code-c<first) return h.sym[index+(code-first)]; index+=c; first+=c; first<<=1; code<<=1; } throw new Error('압축 데이터가 손상되었습니다'); };
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let fl=null,fd=null; const fixed=()=>{ if(!fl){ const l=[]; for(let i=0;i<288;i++) l.push(i<144?8:i<256?9:i<280?7:8); fl=mk(l); fd=mk(new Array(30).fill(5)); } };
  const put=b=>{ if(op>=o.length){ const t=new Uint8Array(o.length*2); t.set(o); o=t; } o[op++]=b; };
  let last=0;
  while(!last){ last=bits(1); const type=bits(2);
    if(type===0){ bit=0; const len=src[pos]|(src[pos+1]<<8); pos+=4; for(let i=0;i<len;i++) put(src[pos++]); continue; }
    let lt,dt;
    if(type===1){ fixed(); lt=fl; dt=fd; }
    else if(type===2){ const nl=bits(5)+257, nd=bits(5)+1, nc=bits(4)+4, ord=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], cl=new Array(19).fill(0); for(let i=0;i<nc;i++) cl[ord[i]]=bits(3); const ch=mk(cl), lens=[]; while(lens.length<nl+nd){ const sy=dec(ch); if(sy<16) lens.push(sy); else { let rep,v=0; if(sy===16){ v=lens[lens.length-1]; rep=3+bits(2); } else if(sy===17) rep=3+bits(3); else rep=11+bits(7); while(rep--) lens.push(v); } } lt=mk(lens.slice(0,nl)); dt=mk(lens.slice(nl)); }
    else throw new Error('압축 데이터가 손상되었습니다');
    for(;;){ const sy=dec(lt); if(sy<256) put(sy); else if(sy===256) break; else { const k=sy-257, len=LB[k]+bits(LE[k]), ds=dec(dt), dist=DB[ds]+bits(DE[ds]); for(let i=0;i<len;i++) put(o[op-dist]); } }
  }
  return o.subarray(0,op);
}

function cfbRead(buf){
  const u=new Uint8Array(buf), dv=new DataView(buf);
  if(dv.getUint32(0,true)!==0xE011CFD0) throw new Error('한글(.hwp) 파일 형식이 아닙니다');
  const ss=1<<dv.getUint16(30,true), ms=1<<dv.getUint16(32,true), nFat=dv.getUint32(44,true), dir0=dv.getUint32(48,true), cut=dv.getUint32(56,true), mf0=dv.getUint32(60,true), nDif=dv.getUint32(72,true); let dif=dv.getUint32(68,true);
  const so=i=>(i+1)*ss; const fat=[]; const difat=[]; for(let i=0;i<109;i++){ const v=dv.getUint32(76+i*4,true); if(v<0xFFFFFFFA) difat.push(v); }
  for(let k=0;k<nDif&&dif<0xFFFFFFFA;k++){ for(let i=0;i<ss/4-1;i++){ const v=dv.getUint32(so(dif)+i*4,true); if(v<0xFFFFFFFA) difat.push(v); } dif=dv.getUint32(so(dif)+ss-4,true); }
  difat.slice(0,nFat).forEach(sec=>{ for(let i=0;i<ss/4;i++) fat.push(dv.getUint32(so(sec)+i*4,true)); });
  const chain=(st,tab)=>{ const r=[]; let c=st, g=0; while(c<0xFFFFFFFA&&g++<1e6){ r.push(c); c=tab[c]; } return r; };
  const readBig=(st,size)=>{ const ch=chain(st,fat); const o=new Uint8Array(ch.length*ss); ch.forEach((c,i)=>o.set(u.subarray(so(c),so(c)+ss),i*ss)); return o.subarray(0,size); };
  const dirb=readBig(dir0,1e9>0?chain(dir0,fat).length*ss:0), ents=[];
  for(let i=0;i*128<dirb.length;i++){ const d=new DataView(dirb.buffer,dirb.byteOffset+i*128,128); const nl=d.getUint16(64,true); if(!d.getUint8(66)) { ents.push(null); continue; } ents.push({id:i,name:new TextDecoder('utf-16le').decode(dirb.subarray(i*128,i*128+Math.max(0,nl-2))),type:d.getUint8(66),l:d.getUint32(68,true),r:d.getUint32(72,true),c:d.getUint32(76,true),st:d.getUint32(116,true),size:d.getUint32(120,true)}); }
  const root=ents[0]; let mini=null, mfat=null;
  const stream=e=>{ if(e.size<cut){ if(!mini){ mini=readBig(root.st,root.size); mfat=[]; const mb=readBig(mf0,chain(mf0,fat).length*ss); const md=new DataView(mb.buffer,mb.byteOffset,mb.byteLength); for(let i=0;i<mb.length/4;i++) mfat.push(md.getUint32(i*4,true)); } const ch=chain(e.st,mfat); const o=new Uint8Array(ch.length*ms); ch.forEach((c,i)=>o.set(mini.subarray(c*ms,c*ms+ms),i*ms)); return o.subarray(0,e.size); } return readBig(e.st,e.size); };
  const kids=id=>{ const out=[]; const walk=n=>{ if(n>=ents.length||!ents[n]) return; walk(ents[n].l); out.push(ents[n]); walk(ents[n].r); }; walk(ents[id].c); return out; };
  return {ents,stream,kids,root};
}

const T_PARA_HEADER=66, T_PARA_TEXT=67, T_CTRL_HEADER=71, T_LIST_HEADER=72, T_TABLE=77, T_DIST=28;
const ID_TBL=0x74626c20, ID_HEAD=0x68656164, ID_FOOT=0x666f6f74; // 'tbl ' 'head' 'foot'

/* ---------- 배포용 문서 풀기 (kordoc src/hwp5/crypto.ts·aes.ts, rhwp crypto.rs 방식) ---------- */
const SBOX=new Uint8Array(256), ISBOX=new Uint8Array(256);
(function(){ let p=1,q=1; do{ p=p^((p<<1)&0xff)^(p&0x80?0x1b:0); q^=q<<1; q^=q<<2; q^=q<<4; q&=0xff; if(q&0x80) q^=0x09; const x=(q^(q<<1|q>>7)^(q<<2|q>>6)^(q<<3|q>>5)^(q<<4|q>>4))&0xff^0x63; SBOX[p]=x; ISBOX[x]=p; }while(p!==1); SBOX[0]=0x63; ISBOX[0x63]=0; })();
function gmul(a,b){ let r=0; for(let i=0;i<8;i++){ if(b&1) r^=a; const h=a&0x80; a=(a<<1)&0xff; if(h) a^=0x1b; b>>=1; } return r; }
function aesKeys(key){ const w=new Uint8Array(176); w.set(key); let rc=1; for(let i=16;i<176;i+=4){ let t=[w[i-4],w[i-3],w[i-2],w[i-1]]; if(i%16===0){ t=[SBOX[t[1]]^rc,SBOX[t[2]],SBOX[t[3]],SBOX[t[0]]]; rc=gmul(rc,2); } for(let j=0;j<4;j++) w[i+j]=w[i-16+j]^t[j]; } return w; }
function aesEcbDecrypt(data,key){
  const w=aesKeys(key), out=new Uint8Array(data.length-data.length%16), s=new Uint8Array(16);
  const ark=r=>{ for(let i=0;i<16;i++) s[i]^=w[r*16+i]; };
  const isr=()=>{ let t=s[13]; s[13]=s[9]; s[9]=s[5]; s[5]=s[1]; s[1]=t; t=s[2]; s[2]=s[10]; s[10]=t; t=s[6]; s[6]=s[14]; s[14]=t; t=s[3]; s[3]=s[7]; s[7]=s[11]; s[11]=s[15]; s[15]=t; };
  const isb=()=>{ for(let i=0;i<16;i++) s[i]=ISBOX[s[i]]; };
  const imc=()=>{ for(let c=0;c<16;c+=4){ const a0=s[c],a1=s[c+1],a2=s[c+2],a3=s[c+3]; s[c]=gmul(a0,14)^gmul(a1,11)^gmul(a2,13)^gmul(a3,9); s[c+1]=gmul(a0,9)^gmul(a1,14)^gmul(a2,11)^gmul(a3,13); s[c+2]=gmul(a0,13)^gmul(a1,9)^gmul(a2,14)^gmul(a3,11); s[c+3]=gmul(a0,11)^gmul(a1,13)^gmul(a2,9)^gmul(a3,14); } };
  for(let o=0;o<out.length;o+=16){ s.set(data.subarray(o,o+16)); ark(10); for(let r=9;r>=1;r--){ isr(); isb(); ark(r); imc(); } isr(); isb(); ark(0); out.set(s,o); }
  return out;
}
/* ViewText/SectionN → 보통 본문 레코드. 첫 레코드(배포용 자료, 256바이트)를 MSVC rand()로 XOR 풀고 키 16바이트를 꺼냄 */
function distDecrypt(raw,comp){
  const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength); const h=dv.getUint32(0,true); let sz=h>>>20, hs=4;
  if((h&0x3ff)!==T_DIST) throw new Error('dist-head'); if(sz===0xfff){ sz=dv.getUint32(4,true); hs=8; }
  if(sz<256 || hs+sz>raw.length) throw new Error('dist-size');
  const pl=raw.slice(hs,hs+256); let seed=(pl[0]|pl[1]<<8|pl[2]<<16|pl[3]<<24)>>>0, n=0, key=0;
  const rnd=()=>{ seed=(Math.imul(seed,214013)+2531011)>>>0; return (seed>>>16)&0x7fff; };
  for(let i=0;i<256;i++){ if(n===0){ key=rnd()&0xff; n=(rnd()&0x0f)+1; } if(i>=4) pl[i]^=key; n--; }
  const off=4+(pl[0]&0x0f); const aes=pl.slice(off,off+16);
  const dec=aesEcbDecrypt(raw.subarray(hs+sz),aes);
  if(!comp) return dec;
  try{ return inflateRaw(dec); }catch(e){ if((((dec[0]|dec[1]<<8|dec[2]<<16)>>>0)&0x3ff)===T_PARA_HEADER) return dec; throw e; }
}
function fail(code,msg){ const e=new Error(msg); e.code=code; return e; }
/* 문단 글자(UTF-16) → 글. 조절 문자: 1칸짜리(0,10,13,24~31)와 8칸짜리(그 밖의 0~31) */
function paraText(dv,p,sz){
  let t='';
  for(let i=0;i+1<sz;){ const c=dv.getUint16(p+i,true);
    if(c>=32){ t+=String.fromCharCode(c); i+=2; }
    else if(c===10){ t+='\n'; i+=2; }
    else if(c===13){ i+=2; }
    else if(c===0||(c>=24&&c<=31)){ if(c===30||c===31) t+=' '; i+=2; }
    else { if(c===9) t+=' '; i+=16; }
  }
  return t;
}
function lines(buf){
  const u0=new Uint8Array(buf);
  if(u0.length>=17 && String.fromCharCode.apply(null,u0.subarray(0,17))==='HWP Document File') throw fail('hwp-old','한글 97 이전(옛 3.0) 형식입니다.');
  let cf; try{ cf=cfbRead(buf); }catch(e){ throw fail('hwp-bad','한글(.hwp) 파일 형식이 아니거나 깨진 파일입니다.'); }
  const top=cf.kids(0); const fh=top.find(e=>e&&e.name==='FileHeader'); if(!fh) throw fail('hwp-bad','한글 파일 정보를 찾지 못했습니다.');
  const fhd=cf.stream(fh); const fdv=new DataView(fhd.buffer,fhd.byteOffset,fhd.byteLength); const flags=fdv.getUint32(36,true);
  if(flags&2) throw fail('hwp-pw','암호가 걸린 한글 파일입니다.');
  if(flags&16) throw fail('hwp-drm','보안(DRM)이 걸린 한글 파일입니다.');
  const dist=!!(flags&4);
  const comp=!!(flags&1);
  const bt=top.find(e=>e&&e.name===(dist?'ViewText':'BodyText')); if(!bt) throw fail(dist?'hwp-dist':'hwp-bad',dist?'배포용 문서의 본문(ViewText)을 찾지 못했습니다.':'본문을 찾지 못했습니다.');
  const secs=cf.kids(bt.id).filter(e=>e&&/^Section\d+$/.test(e.name)).sort((a,b)=>+a.name.slice(7)-+b.name.slice(7));
  const out=[];
  const pushText=t=>t.split('\n').forEach(s=>{ s=s.replace(/\s+/g,' ').trim(); if(s) out.push({s,cells:null,pg:''}); });
  const tables=[];   // 안쪽 표 쌓기
  let skip=-1;       // 머리말·꼬리말 컨트롤의 수준(그보다 깊은 글은 건너뜀)
  const closeTable=()=>{ const tb=tables.pop(); const rows=tableRows(tb);
    if(tables.length){ const par=tables[tables.length-1]; if(par.cur) par.cur.t+=(par.cur.t?' ':'')+[tb.cap].concat(rows.map(r=>r.filter(Boolean).join(' '))).filter(Boolean).join(' '); return; }
    if(tb.cap && tb.cap.trim()) pushText(tb.cap);
    rows.forEach(r=>{ const cells=r.filter(x=>x!==undefined).map(x=>x||''); const fill=cells.filter(Boolean); if(!fill.length) return; out.push({s:cells.map(c=>c||'(빈칸)').join(' │ '),cells:cells.length>=2?cells:null,pg:''}); }); };
  for(const se of secs){
    let d=cf.stream(se);
    if(dist){ try{ d=distDecrypt(d,comp); }catch(e){ throw fail('hwp-dist','배포용 문서를 풀지 못했습니다.'); } }
    else if(comp){ try{ d=inflateRaw(d); }catch(e){ throw fail('hwp-bad','본문 압축을 풀지 못했습니다(깨진 파일일 수 있음).'); } }
    const dv=new DataView(d.buffer,d.byteOffset,d.byteLength); let p=0;
    while(p+4<=d.length){
      const h=dv.getUint32(p,true); p+=4; const tag=h&0x3ff, lvl=(h>>>10)&0x3ff; let sz=h>>>20; if(sz===0xfff){ if(p+4>d.length) break; sz=dv.getUint32(p,true); p+=4; }
      if(p+sz>d.length) sz=d.length-p;
      if(skip>=0 && lvl<=skip) skip=-1;
      if(skip>=0){ p+=sz; continue; }
      while(tables.length && lvl<=tables[tables.length-1].lvl) closeTable();
      const tb=tables[tables.length-1];
      const cid=(tag===T_CTRL_HEADER && sz>=4)? dv.getUint32(p,true) : 0;
      if(cid===ID_HEAD||cid===ID_FOOT){ skip=lvl; }
      else if(cid===ID_TBL){ tables.push({lvl,rows:0,cols:0,cells:[],cur:null,seen:false,cap:''}); }
      else if(tb && tag===T_TABLE && lvl===tb.lvl+1 && sz>=8){ tb.rows=dv.getUint16(p+4,true); tb.cols=dv.getUint16(p+6,true); tb.seen=true; tb.cur=null; }
      else if(tb && tag===T_LIST_HEADER && lvl===tb.lvl+1 && !tb.seen){ tb.cur={t:'',cap:true}; }   // 표 캡션(표 제목)
      else if(tb && tag===T_LIST_HEADER && lvl===tb.lvl+1){
        const rd=o=>o+8<=sz?{c:dv.getUint16(p+o,true),r:dv.getUint16(p+o+2,true),cs:dv.getUint16(p+o+4,true),rs:dv.getUint16(p+o+6,true)}:null;
        let a=rd(8); const ok=x=>x && (!tb.cols||x.c<tb.cols) && (!tb.rows||x.r<tb.rows) && x.cs>=1 && x.rs>=1;
        if(!ok(a)){ const b2=rd(6); a=ok(b2)?b2:null; }
        tb.cur={t:'',c:a?a.c:-1,r:a?a.r:-1,cs:a?a.cs:1,rs:a?a.rs:1}; tb.cells.push(tb.cur);
      }
      else if(tag===T_PARA_TEXT){ const t=paraText(dv,p,sz); if(tb){ if(tb.cur){ tb.cur.t+=(tb.cur.t?' ':'')+t.replace(/\n/g,' ').replace(/\s+/g,' ').trim(); if(tb.cur.cap) tb.cap=tb.cur.t; } } else pushText(t); }
      p+=sz;
    }
    while(tables.length) closeTable();
  }
  return out;
}
/* 표 칸을 행·열 주소대로 배치. 병합으로 덮인 자리는 undefined(건너뜀), 빈 칸은 '' */
function tableRows(tb){
  const cells=tb.cells; if(!cells.length) return [];
  if(cells.every(c=>c.c>=0)){
    const R=Math.max(tb.rows||0,...cells.map(c=>c.r+1)), Cn=Math.max(tb.cols||0,...cells.map(c=>c.c+c.cs));
    const rows=[]; for(let r=0;r<R;r++) rows.push(new Array(Cn).fill(undefined));
    cells.forEach(c=>{ if(rows[c.r]) rows[c.r][c.c]=c.t.trim(); });
    return carryRowSpan(rows,cells);
  }
  const n=tb.cols||cells.length, rows=[]; for(let i=0;i<cells.length;i+=n) rows.push(cells.slice(i,i+n).map(c=>c.t.trim())); return rows;
}
/* 위 줄에서 세로로 합친 칸(예: '출석정지' 아래 1회·2회 줄)은 아래 줄 앞에도 붙여 줌 → 그 줄만 찾아도 무엇에 대한 줄인지 보임 */
function carryRowSpan(rows,cells){
  const cover={}; cells.forEach(c=>{ for(let k=1;k<(c.rs||1);k++) cover[(c.r+k)+','+c.c]=c.t.trim(); });
  return rows.map((row,r)=>{ const pre=[]; for(let c=0;c<row.length && row[c]===undefined;c++){ const t=cover[r+','+c]; if(t!==undefined){ pre.push(t); } else if(pre.length===0) continue; }
    return pre.length? pre.concat(row) : row; });
}
window.HWP={lines,carryRowSpan,_t:{inflateRaw,cfbRead,paraText,aesEcbDecrypt,distDecrypt}};
})();
