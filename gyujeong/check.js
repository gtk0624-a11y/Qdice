/* =====================================================================
   도디쌤의 규정줍줍 — 📝 서류 점검 (check.js)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)

   하는 일 (AI 없음, 서버 없음)
   ① 조항 맞대기 : 서류를 넣으면 항목별로 나누고, 항목마다 이미 넣어 둔 규정집에서
                   관련 조항을 자동으로 옆에 띄움. 맞는지 틀린지는 선생님이 판단.
   ② 규칙 점검표 : 문서 종류(전보 내신서, 다면평가 실적 서류, 가정통신문 …)마다
                   점검 항목을 만들어 두면, 넣은 서류에서 어긋난 곳을 표시.
                   점검 항목은 반드시 규정 근거(규정집·조항)를 연결해야 저장됨.

   지키는 것
   · 넣은 서류는 저장하지 않음(메모리에만). 창을 닫으면 사라짐. 어디로도 보내지 않음.
   · 점검표만 이 컴퓨터 브라우저 저장소(kv 'checklists')에 저장.
   · 3단계 AI 점검 자리는 맨 아래 [3단계 자리]에 비워 둠(키를 코드에 넣지 않음).
   ===================================================================== */
(function(){
'use strict';
const G=window.GJ; if(!G || typeof Engine==='undefined') return;
const esc=G.esc, $=id=>document.getElementById(id), C=s=>Engine.compact(s);

/* ===== [화면 꾸밈] 서류 점검 창 (파스텔) ===== */
const CSS=`
#ck{position:fixed;inset:0;z-index:25;background:var(--bg);display:flex;flex-direction:column;max-width:640px;margin:0 auto;border-left:1px solid var(--line);border-right:1px solid var(--line)}
#ck[hidden]{display:none}
.ckh{display:flex;align-items:center;gap:6px;padding:8px 8px;background:var(--navy);color:#fff;flex:none}
.ckh .t{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}
.ckh .t b{font-size:15px}.ckh .t span{font-size:11.5px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ckb{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:9px;min-width:34px;height:34px;font-size:15px;flex:none;padding:0 6px}
.ckb:hover{background:rgba(255,255,255,.3)}
#ckIn{flex:none;padding:8px 10px 0}
.ckdz{border:2px dashed #b9b3e8;background:#f3f1fd;border-radius:12px;padding:10px;text-align:center;color:#3b3486;cursor:pointer;font-size:14px}
.ckdz:hover{background:#ebe7fc}.ckdz small{display:block;color:var(--sub);font-size:12px;margin-top:2px}
.ckdoc{display:flex;align-items:center;gap:6px;background:#f3f1fd;border:1px solid #ddd8f7;border-radius:10px;padding:6px 8px;font-size:13px}
.ckdoc .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ckdoc .n b{color:#3b3486}
.cksel{border:1.5px solid var(--line);border-radius:8px;padding:4px 6px;font:inherit;font-size:12.5px;background:#fff;max-width:100%}
.ckrow{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:6px}
.ckrow .lb{font-size:12px;color:var(--sub)}
.ckpaste summary{cursor:pointer;font-size:13px;color:var(--navy);margin-top:6px}
.ckpaste textarea{min-height:90px;margin-top:4px}
.ckhint{font-size:12px;color:var(--sub);margin:5px 0 0;line-height:1.5}
.cktabs{display:flex;gap:4px;padding:8px 10px 0;flex:none;border-bottom:1px solid var(--line)}
.cktabs button{flex:1;border:1px solid var(--line);border-bottom:0;background:#fff;border-radius:10px 10px 0 0;padding:7px 4px;font-size:13px;color:var(--sub);font-weight:600}
.cktabs button.on{background:#ece9fb;color:#2e2870;border-color:#cfc8f3}
.cktabs i{font-style:normal;font-size:11px;background:#fff;border-radius:8px;padding:0 5px;margin-left:3px;color:#2e2870}
#ckBody{flex:1;overflow-y:auto;padding:8px 10px 14px}
.cktool{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-bottom:6px}
.cktool .sp{flex:1}
.chip{border:1px solid var(--line);background:#fff;border-radius:14px;padding:2px 9px;font-size:12px;color:var(--navy)}
.chip.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.cki{border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:6px;overflow:hidden}
.cki.ok{border-left:4px solid #5cc99a}.cki.fix{border-left:4px solid #f08a8a}
.ckit{display:flex;gap:7px;align-items:flex-start;padding:7px 8px;cursor:pointer}
.ckit:hover{background:#faf9ff}
.ckn{flex:none;min-width:22px;height:20px;border-radius:6px;background:#ece9fb;color:#2e2870;font-size:11.5px;font-weight:700;text-align:center;line-height:20px}
.ckx{flex:1;min-width:0;font-size:13.5px;line-height:1.45}
.ckx .q{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ckx .r{display:block;font-size:12px;color:#4b5a7a;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ckx .r b{color:var(--navy)}
.ckx .r.no{color:#98a2b3}
.ckmk{flex:none;font-size:12px;font-weight:700;border-radius:8px;padding:1px 6px}
.ckmk.ok{background:#e3f6ee;color:#15734a}.ckmk.fix{background:#fdecec;color:#b42318}
.ckexp{border-top:1px dashed #e4e1f5;padding:7px 8px 8px;background:#fcfbff}
.ckfull{font-size:13px;line-height:1.55;white-space:pre-wrap;background:#f6f8fc;border-radius:8px;padding:6px 8px;max-height:96px;overflow:auto;color:#344054}
.ckcl{margin-top:6px;border:1px solid #d6e2f7;border-left:4px solid var(--navy);border-radius:8px;background:#f5f8ff;padding:6px 8px}
.ckcl .h{font-size:12px;color:var(--sub);display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.ckcl .tt{font-weight:800;color:#0b2a5b;font-size:13.5px;margin:2px 0}
.ckcl .tx{font-size:13px;line-height:1.6;white-space:pre-wrap;max-height:190px;overflow:auto}
.ckbtn{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;align-items:center}
.ckmemo{width:100%;border:1.5px solid var(--line);border-radius:8px;padding:5px 8px;font:inherit;font-size:13px;margin-top:6px}
.ckq{display:flex;gap:4px;margin-top:6px}.ckq input{flex:1;min-width:0;border:1.5px solid var(--line);border-radius:8px;padding:5px 8px;font:inherit;font-size:13px}
.cksum{display:flex;gap:6px;margin:2px 0 6px}
.cksum span{flex:1;text-align:center;border-radius:10px;padding:6px 2px;font-size:12.5px;font-weight:700}
.s-bad{background:#fdecec;color:#b42318}.s-warn{background:#fff4d6;color:#8a5a00}.s-ok{background:#e3f6ee;color:#15734a}.s-skip{background:#eef1f6;color:#667085}
.ckr{border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:6px;padding:7px 9px;font-size:13.5px}
.ckr.bad{border-left:4px solid #f08a8a;background:#fffafa}.ckr.warn{border-left:4px solid #f5c35b}.ckr.ok{border-left:4px solid #5cc99a}.ckr.skip{border-left:4px solid #c9d0dc}
.ckr .rt{font-weight:700;color:#1c2533}
.ckr .rd{font-size:12.5px;color:#475467;margin-top:2px;overflow-wrap:anywhere}
.ckr .rd code{background:#f2f4f7;border-radius:4px;padding:0 4px;font-family:inherit}
.ckr .gr{font-size:12px;color:#3b3486;background:#f3f1fd;border-radius:6px;padding:3px 7px;margin-top:5px;overflow-wrap:anywhere}
.ckr .gx{font-size:12.5px;line-height:1.55;white-space:pre-wrap;background:#f6f8fc;border-radius:6px;padding:5px 7px;margin-top:4px;max-height:130px;overflow:auto}
.ckok{font-size:12.5px;color:#15734a;margin-top:6px}
.ckok summary{cursor:pointer}
.ckln{display:flex;gap:6px;font-size:13px;line-height:1.5;padding:2px 4px;border-radius:5px}
.ckln .no{flex:none;width:30px;text-align:right;color:#98a2b3;font-size:11.5px;padding-top:1px}
.ckln .tx{flex:1;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap}
.ckln.bad{background:#fbd9d9;box-shadow:inset 3px 0 0 #f08a8a}
#ckMore[hidden]{display:none}.ckln.flash{outline:2px solid #f59e0b}
.ckln .pg{font-size:10.5px;padding:0 4px}
.ckpg{font-size:11.5px;color:#7a6fd0;font-weight:700;margin:8px 0 2px}
.ckf{display:inline;background:#ece9fb;border-radius:4px;padding:0 2px}
.ced{border:1px solid #ddd8f7;background:#fff;border-radius:10px;padding:7px 8px;margin-top:6px}
.ced.need{border-color:#f5b8b8;background:#fffafa}
.ced .row1{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.ced .row1 select.ci[data-e="type"]{flex:0 0 112px}
.ced .row1 input.ci{flex:1 1 110px}
.ced .row1 input.sm{flex:0 1 62px}
.ced .gbox{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.ckgen{display:block;width:100%;text-align:left;border:1.5px solid #b9b0ef;background:linear-gradient(135deg,#f1eeff,#e9f8f1);border-radius:12px;padding:9px 11px;margin-top:8px;color:#2e2870;font-size:14px;font-weight:700}
.ckgen small{display:block;font-weight:400;color:var(--sub);font-size:12px;margin-top:2px}
.ckgen:hover{filter:brightness(.98)}
.ckstep{display:flex;flex-wrap:wrap;gap:3px;align-items:center;font-size:11.5px;color:#98a2b3;margin:0 0 6px}
.ckstep span{padding:1px 7px;border-radius:999px;background:#f2f4f7}
.ckstep span.ok{background:#e3f6ec;color:#1f7a4d;font-weight:700}
.ckstep span.now{background:#ece9fb;color:#2e2870;font-weight:700}
.ckgf{display:flex;flex-wrap:wrap;gap:4px}
.ckgf button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:2px 9px;font:inherit;font-size:12px;color:#475467;cursor:pointer}
.ckgf button.on{background:#ece9fb;border-color:#b9b0ef;color:#2e2870;font-weight:700}
.cgl{margin-top:6px}
.cg{border:1px solid var(--line);border-radius:9px;padding:5px 8px;margin-top:5px;background:#fff;font-size:13px}
.cg.on{border-color:#b9b0ef;background:#faf9ff}
.cg label{display:flex;gap:6px;align-items:flex-start;cursor:pointer;line-height:1.45}
.cg label input{margin-top:3px;flex:none}
.cg .ty{flex:none;font-size:11px;border-radius:6px;padding:1px 5px;background:#eef0f3;color:#475467;margin-top:1px}
.cg .ty.range{background:#fff1e6;color:#9a4a00}.cg .ty.need{background:#e6f4ff;color:#175cd3}.cg .ty.word{background:#e3f6ec;color:#1f7a4d}.cg .ty.ban{background:#fdecec;color:#b42318}.cg .ty.calc{background:#f3eefe;color:#5b3fc4}
.cg .cv{color:#9a4a00;font-weight:700}
.cg .ref{margin-left:auto;flex:none;font-size:11.5px;color:#7a6fd0;white-space:nowrap}
.cg .q{font-size:12px;color:#667085;margin:2px 0 0 22px;line-height:1.45}
.cg .bd{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 0 22px}
.cg .bd span,.cg .bd a{font-size:11px;border-radius:6px;padding:0 6px;background:#f2f4f7;color:#475467;text-decoration:none}
.cg .bd .w{background:#fff4d6;color:#8a5a00}.cg .bd .r{background:#fdecec;color:#b42318}
.cg .exs{margin:3px 0 0 22px;font-size:12px;background:#fffbeb;border-radius:7px;padding:4px 7px;color:#7a5200}
.ckgbar{position:sticky;bottom:-10px;background:var(--bg);padding:8px 0 4px;margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;border-top:1px solid var(--line)}
.ckgbar input{flex:1 1 140px;border:1.5px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit;font-size:13px}
.gr .ex{display:block;color:#8a5a00;font-size:11.5px}
.ckdrop{background:#fdecec;color:#b42318;border-radius:9px;padding:6px 9px;font-size:12.5px;margin:4px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ced .row1 .no{flex:none;font-size:11.5px;color:#7a6fd0;font-weight:700}
.ced input.ci,.ced select.ci{border:1.5px solid var(--line);border-radius:7px;padding:4px 7px;font:inherit;font-size:13px;min-width:0}
.ced .grid{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
.ced .grid input.ci{flex:1 1 120px}
.ced .gbox{margin-top:6px;font-size:12.5px;border-radius:7px;padding:5px 7px;background:#f3f1fd;color:#2e2870;overflow-wrap:anywhere}
.ced .gbox.no{background:#fdecec;color:#b42318}
.ced .gbox b{color:#2e2870}
.ckpick{margin-top:6px;border:1px solid #cfc8f3;border-radius:8px;padding:6px;background:#faf9ff}
.ckpick .pi{display:block;width:100%;text-align:left;border:1px solid var(--line);background:#fff;border-radius:7px;padding:5px 7px;margin-top:4px;font-size:12.5px;line-height:1.45}
.ckpick .pi:hover{background:var(--yel2)}
.ckpick .pi b{color:var(--navy)}
.cktpl{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.cktpl button{border:1px solid #ddd8f7;background:#f8f7fe;border-radius:10px;padding:8px;font-size:13px;text-align:left;color:#2e2870}
.cktpl button small{display:block;color:var(--sub);font-size:11.5px;margin-top:2px}
.cktpl button:hover{background:#ece9fb}
.ckintro{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:4px}
.ckintro div{border-radius:10px;padding:8px 9px;font-size:12.5px;line-height:1.5;color:#344054}
.ckintro .hd{display:block;font-size:13.5px;margin-bottom:2px;color:#2e2870;font-weight:800}
.ckintro .a{background:#eef4ff}.ckintro .b2{background:#f3f1fd}
@media (max-width:420px){ .ckintro,.cktpl{grid-template-columns:1fr} }
.cklabel{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.cklabel label{font-size:12.5px;border:1px solid var(--line);border-radius:12px;padding:2px 8px;background:#fff;cursor:pointer}
`;
const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);

/* ===== 화면 틀 ===== */
const box=document.createElement('div'); box.id='ck'; box.hidden=true; box.setAttribute('role','dialog'); box.setAttribute('aria-label','서류 점검');
box.innerHTML='<div class="ckh"><button type="button" class="ckb" data-ck="close" aria-label="닫기">✕</button>'
 +'<div class="t"><b>📝 서류 점검</b><span>규정에 맞대어 서류의 틀린 곳을 찾아요 · AI 없음 · 서류는 저장 안 함</span></div>'
 +'<button type="button" class="ckb" data-ck="help" title="사용법">?</button></div>'
 +'<div id="ckIn"></div>'
 +'<div class="cktabs"><button type="button" data-ck="tab" data-t="m">📘 조항 맞대기<i id="ckTm">-</i></button><button type="button" data-ck="tab" data-t="r">✅ 점검표<i id="ckTr">-</i></button><button type="button" data-ck="tab" data-t="d">📄 서류 글</button></div>'
 +'<div id="ckBody"></div>'
 +'<input type="file" id="ckFile" accept=".pdf,.hwpx,.docx,.txt,.hwp,.csv" hidden><input type="file" id="ckListFile" accept=".json,application/json" hidden>';
document.body.appendChild(box);

/* ===== 상태 (서류는 여기 메모리에만 있음) ===== */
const K={doc:null,items:[],fields:[],match:[],busy:false,tab:'m',open:-1,filter:'all',scope:'',corpus:null,
  lists:[],cur:'',res:null,editing:null,gen:null,pick:null,pickQ:'',showMask:false,runId:0};

/* =====================================================================
   1. 파일 읽기 : PDF · 한글(.hwpx) · 워드(.docx) · 글(.txt) · 붙여넣기
   결과: lines=[{s:글, cells:[칸들]|null, pg:'p.3'|''}]
   ===================================================================== */
async function readAny(file){
  const nm=file.name||'';
  if(/\.hwp$/i.test(nm)){ await needHWP(); return window.HWP.lines(await file.arrayBuffer()); }
  if(/\.pdf$/i.test(nm)) return readPdfLines(file);
  if(/\.(hwpx|docx)$/i.test(nm)) return readZipDoc(file,/\.hwpx$/i.test(nm)?'hwpx':'docx');
  if(/\.(txt|csv)$/i.test(nm) || /^text\//.test(file.type)) return textLines(await file.text());
  throw new Error('type');
}
let hwpP=null;
function needHWP(){ if(window.HWP) return Promise.resolve(); if(!hwpP) hwpP=new Promise((res,rej)=>{ const sc=document.createElement('script'); sc.src='hwp.js?v=2'; sc.onload=()=>res(); sc.onerror=()=>{ hwpP=null; rej(new Error('hwplib')); }; document.head.appendChild(sc); }); return hwpP; }
function textLines(t){
  return String(t||'').replace(/\r/g,'').split('\n').map(s=>{
    let cells=s.includes('\t')? s.split('\t').map(x=>x.trim()) : null;
    if(cells){ while(cells.length && !cells[cells.length-1]) cells.pop(); if(cells.length<2) cells=null; }
    return {s:cells?cells.map(c=>c||'(빈칸)').join(' │ '):s.trim(),cells,pg:''};
  }).filter(l=>l.s);
}
async function readPdfLines(file){
  await G.needPDF();
  const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),cMapUrl:'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',cMapPacked:true}).promise;
  const sheets=[];
  for(let p=1;p<=pdf.numPages;p++){
    const pg=await pdf.getPage(p), vp=pg.getViewport({scale:1}), tc=await pg.getTextContent();
    sheets.push({W:vp.width,H:vp.height,items:tc.items.map(it=>({s:it.str,x:it.transform[4],y:it.transform[5],w:it.width,h:it.height||Math.abs(it.transform[3])}))});
    pg.cleanup();
  }
  try{ pdf.destroy(); }catch(e){}
  const pages=Engine.buildPages(sheets), out=[];
  pages.forEach(p=>p.lines.forEach(s=>{ const parts=s.split(/\s{2,}/).map(x=>x.trim()).filter(Boolean); out.push({s:parts.join(parts.length>1?' │ ':''),cells:parts.length>=2?parts:null,pg:p.label}); }));
  if(out.reduce((a,l)=>a+l.s.length,0)<12*sheets.length) throw new Error('scan');
  return out;
}
/* --- 압축(zip) 풀기: .hwpx/.docx는 zip 안에 XML이 든 파일 --- */
async function unzip(buf,want){
  const u=new Uint8Array(buf), dv=new DataView(buf); let e=-1;
  for(let i=u.length-22;i>=Math.max(0,u.length-70000);i--){ if(dv.getUint32(i,true)===0x06054b50){ e=i; break; } }
  if(e<0) throw new Error('zip');
  const n=dv.getUint16(e+10,true); let p=dv.getUint32(e+16,true); const out={};
  const td=new TextDecoder('utf-8');
  for(let k=0;k<n;k++){
    if(dv.getUint32(p,true)!==0x02014b50) break;
    const method=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), xl=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    const name=td.decode(u.subarray(p+46,p+46+nl)); p+=46+nl+xl+cl;
    if(!want(name)) continue;
    const ds=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true); const raw=u.subarray(ds,ds+csz);
    let data;
    if(method===0) data=raw;
    else if(method===8){ if(typeof DecompressionStream==='undefined') throw new Error('old'); try{ data=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }catch(e){ out[name]=null; continue; } }
    else continue;
    out[name]=td.decode(data);
  }
  return out;
}
async function readZipDoc(file,kind){
  const files=await unzip(await file.arrayBuffer(), kind==='hwpx'? n=>/^Contents\/section\d+\.xml$/i.test(n)||n==='META-INF/manifest.xml' : n=>n==='word/document.xml');
  // 암호 건 .hwpx: manifest에 encryption-data가 있음(kordoc 방식). 본문이 암호문이라 읽을 수 없음
  if(kind==='hwpx'){ const mf=files['META-INF/manifest.xml']||''; delete files['META-INF/manifest.xml']; if(/encryption-data/.test(mf)){ const e=new Error('암호가 걸린 한글 파일입니다.'); e.code='hwp-pw'; throw e; } }
  if(Object.values(files).some(v=>v===null)) throw new Error('zip');
  const names=Object.keys(files).sort((a,b)=>(+((a.match(/\d+/)||[0])[0]))-(+((b.match(/\d+/)||[0])[0])));
  if(!names.length) throw new Error('zip');
  const out=[];
  names.forEach(n=>{ const x=new DOMParser().parseFromString(files[n],'application/xml'); xmlLines(x.documentElement,out); });
  return out;
}
/* 한글·워드 XML 공통: 문단 p, 표 tbl › tr › tc, 글자 t, 탭 tab, 줄바꿈 br/lineBreak
   머리말·꼬리말·바탕쪽(쪽마다 반복되는 글)은 빼고 읽음(v2.2) */
const SKIPX=new Set(['header','footer','masterPage','headerReference','footerReference']);
function xmlLines(root,out){
  const ln=n=>n.localName;
  function txt(node){ let s=''; node.childNodes.forEach(c=>{ if(c.nodeType===3){ if(c.parentNode && ln(c.parentNode)==='t') s+=c.nodeValue; } else if(c.nodeType===1){ const L=ln(c); if(L==='tab') s+=' '; else if(L==='br'||L==='lineBreak') s+=' '; else if(L==='t') s+=txt(c); else if(L==='p'||L==='tc'||L==='tbl'||L==='tr'){ const t=txt(c); if(t) s+=(s?' ':'')+t; } else if(SKIPX.has(L)||L==='cellAddr'||L==='cellSpan') return; else s+=txt(c); } }); return s; }
  function table(tb){
    // 한글(.hwpx)은 칸마다 cellAddr(열·행)·cellSpan(합침)이 있음 → 세로로 합친 칸 글을 아래 줄 앞에도 붙임(v2.2, kordoc 표 방식 참고)
    const cover={}; let ri=0;
    Array.from(tb.children).filter(c=>ln(c)==='tr').forEach(tr=>{
      const tcs=Array.from(tr.children).filter(c=>ln(c)==='tc');
      const addr=tc=>{ const a=Array.from(tc.children).find(x=>ln(x)==='cellAddr'), sp=Array.from(tc.children).find(x=>ln(x)==='cellSpan'); return a? {c:+a.getAttribute('colAddr'),r:+a.getAttribute('rowAddr'),rs:sp?+(sp.getAttribute('rowSpan')||1):1} : null; };
      const A=tcs.map(addr);
      let cells=tcs.map(tc=>txt(tc).replace(/\s+/g,' ').trim());
      if(A.length && A.every(Boolean)){
        const r=A[0].r; A.forEach((a,i)=>{ for(let k=1;k<a.rs;k++) cover[(a.r+k)+','+a.c]=cells[i]; });
        const first=Math.min(...A.map(a=>a.c)), pre=[]; for(let c=0;c<first;c++){ const t=cover[r+','+c]; if(t!==undefined) pre.push(t); }
        if(pre.length) cells=pre.concat(cells);
      }
      ri++;
      const fill=cells.filter(Boolean);   // 빈 칸도 자리를 지켜야 '이름 | (빈칸)'을 알아봄
      if(fill.length) out.push({s:cells.map(c=>c||'(빈칸)').join(' │ '),cells:cells.length>=2?cells:null,pg:''});
    });
  }
  function para(p){
    let cur='';
    const walk=n=>{ n.childNodes.forEach(c=>{ if(c.nodeType===3){ if(c.parentNode && ln(c.parentNode)==='t') cur+=c.nodeValue; return; } if(c.nodeType!==1) return; const L=ln(c);
      if(L==='tbl'){ if(cur.trim()) out.push({s:cur.replace(/\s+/g,' ').trim(),cells:null,pg:''}); cur=''; table(c); return; }
      if(L==='tab'){ cur+=' '; return; } if(L==='br'||L==='lineBreak'){ cur+='\n'; return; }
      if(SKIPX.has(L)) return;
      walk(c); }); };
    walk(p);
    cur.split('\n').forEach(s=>{ s=s.replace(/\s+/g,' ').trim(); if(s) out.push({s,cells:null,pg:''}); });
  }
  const go=n=>{ Array.from(n.children).forEach(c=>{ const L=ln(c); if(SKIPX.has(L)) return; if(L==='p') para(c); else if(L==='tbl') table(c); else go(c); }); };
  go(root);
}

/* =====================================================================
   2. 항목 나누기 + 칸(이름: 값) 찾기
   ===================================================================== */
const RE_HEAD=/^(?:제\s?\d+\s?[조장절항]|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+[\.\s]|\d{1,2}\.\s|\d{1,2}\)|\(\d{1,2}\)|[가-하]\.\s|[가-하]\)|[①-⑳]|[□■○●◦▶►◆◇※❍❏]\s?)/;
const DATE_RE=/('?\d{4}|'\d{2})\s*([.\-\/년])\s*(\d{1,2})\s*([.\-\/월])\s*(\d{1,2})\s*(\.|일)?/g;
function isDateStr(s){ DATE_RE.lastIndex=0; return DATE_RE.test(s); }
function labelish(c){ c=String(c||'').trim(); return c.length>=1 && c.length<=18 && /[가-힣A-Za-z]/.test(c) && (!/^\d/.test(c) || /^\d{1,2}\s?[가-힣]/.test(c)) && !isDateStr(c) && !/[다요]\.?$/.test(c) && !/\d{3,}/.test(c) && !/[○◯]{2,}/.test(c); }
const numish=c=>/\d/.test(c);
function splitItems(lines){
  const items=[]; let cur=null;
  const push=(i)=>{ cur={n:items.length+1,lines:[i],t:lines[i].s}; items.push(cur); };
  const anyHead=lines.some(l=>!l.cells && RE_HEAD.test(l.s));
  const isField=s=>{ const m=s.match(/^(?:[□■○●◦▶►◆◇※\-·]\s*)?([^:：]{1,18})[:：]/); return !!(m && /[가-힣]/.test(m[1]) && !/\d$/.test(m[1].trim())); };
  lines.forEach((l,i)=>{
    if(l.cells){ push(i); cur=null; return; }
    if(!cur || RE_HEAD.test(l.s) || isField(l.s) || (!anyHead && cur.t.length>160) || cur.t.length>420){ push(i); return; }
    cur.lines.push(i); cur.t+='\n'+l.s;
  });
  return items;
}
function extractFields(lines){
  const F=[]; const add=(label,value,i,group,src)=>{ label=String(label||'').replace(/[:：]\s*$/,'').trim(); if(!label) return; F.push({label,value:String(value||'').trim(),line:i,group:group||'',src}); };
  let colHead=null;
  lines.forEach((l,i)=>{
    const cs=l.cells;
    if(cs){
      // 열 머리줄(구분 | 학교명 | 발령일 …) + 아래 자료줄
      const nx=lines[i+1]&&lines[i+1].cells;
      if(colHead && cs.length===colHead.length && !cs.every(labelish)){ cs.forEach((v,j)=>{ if(j===0 && labelish(v)) add(colHead[0],v,i,'','col'); else add(colHead[j],v,i,labelish(cs[0])&&j>0?cs[0]:'','col'); }); return; }
      colHead=null;
      if(cs.every(labelish) && nx && nx.length===cs.length && (cs.length%2===1 || nx.some((v,j)=>j>=2 && j%2===0 && numish(v)))){ colHead=cs; return; }
      // 이름 | 값 | 이름 | 값
      const odd=cs.length%2===1;
      const st=(odd && cs.length>=3 && labelish(cs[0]) && labelish(cs[1]) && !labelish(cs[2]))?1:0;   // '인적 사항 | 성명 | 홍길동'
      const grp=st?cs[0]:'';
      for(let j=st;j+1<cs.length;j+=2){ if(labelish(cs[j])) add(cs[j],cs[j+1],i,grp,'pair'); }
      if(odd && !st && labelish(cs[cs.length-1])) add(cs[cs.length-1],'',i,'','alone');   // 짝 없는 마지막 이름 = 값이 빈 칸
      cs.forEach(c=>{ const m=c.match(/^([^:：]{1,18})[:：]\s*(.+)$/); if(m && /[가-힣]/.test(m[1]) && !/\d$/.test(m[1])) add(m[1],m[2],i,'','colon'); });
      return;
    }
    colHead=null;
    const m=l.s.match(/^(?:[□■○●◦▶►◆◇※\-·]\s*)?([^:：]{1,18})[:：]\s*(.*)$/);
    if(m && /[가-힣]/.test(m[1]) && !/\d$/.test(m[1].trim())) add(m[1],m[2],i,'','colon');
  });
  // 비어 있는 칸: '이름 | (빈칸)'이 짝 없이 끝난 줄(한글 표의 빈 칸은 글자가 없어 빠짐)
  lines.forEach((l,i)=>{ const cs=l.cells; if(cs && cs.length===1 && labelish(cs[0])) add(cs[0],'',i,'','alone'); });
  return F;
}
function findField(name){
  const t=C(name); if(!t) return null;
  const pri={pair:0,colon:1,col:2,alone:3};
  const score=f=>{ const a=C(f.label), g=C(f.group+f.label);
    if(a===t||g===t) return 100-pri[f.src]; if(g.endsWith(t)||a.endsWith(t)) return 80-pri[f.src]; if(a.includes(t)||g.includes(t)) return 60-pri[f.src]; if(t.includes(a) && a.length>=2) return 40-pri[f.src]; return 0; };
  let best=null,bs=0; K.fields.forEach(f=>{ const s=score(f); if(s>bs){ bs=s; best=f; } });
  return best;
}
const blankVal=v=>{ const c=String(v||'').replace(/[\s\.\-–—_~:：\/()\[\]·]+/g,''); return !c || /^(년월일|년월|월일|[○◯OoＯ〇]+|□+|▢+|x+|X+|없음없음)$/.test(c) || /^[년월일○◯]+$/.test(c); };

/* =====================================================================
   3. ① 조항 맞대기 : 항목마다 규정집에서 관련 조항 찾기
   ===================================================================== */
const DFCACHE=new Map();
function corpusNow(){
  if(!K.scope) return G.S.corpus;
  if(!K.corpus || K.corpus.scope!==K.scope){ const d=G.S.docs.filter(x=>x.id===K.scope); K.corpus=Engine.buildCorpus(d.map(x=>Object.assign({},x,{on:true}))); K.corpus.scope=K.scope; DFCACHE.clear(); }
  return K.corpus;
}
function liveRuleDocs(){ return K.scope? G.S.docs.filter(d=>d.id===K.scope) : G.liveDocs(); }
function keywords(text,corpus){
  const N=corpus.length||1, has=corpus.hasText||(()=>true); const seen=new Set(), out=[];
  String(text||'').split(/[\s,\.\?!·ㆍ\/\(\)\[\]「」"'“”‘’~│:：]+/).forEach((w,ix)=>{
    let c=C(w); if(!c || /^\d/.test(c)) return; c=Engine.stripJosa(c); if(!c || c.length<2 || /\d{2,}/.test(c) || seen.has(c)) return; seen.add(c);
    if(!has(c)) return;
    let df=DFCACHE.get(c); if(df===undefined){ df=0; for(const e of corpus){ if(e.cx.includes(c)||e.ct.includes(c)) df++; } DFCACHE.set(c,df); }
    if(df>N*0.35 && N>20) return;
    out.push({w:c,s:Math.log(1+N/Math.max(1,df))+(ix<4?0.6:0)});
  });
  return out.sort((a,b)=>b.s-a.s).slice(0,7).map(x=>x.w);
}
async function runMatch(){
  const id=++K.runId; K.match=K.items.map(it=>({q:'',hits:[],alt:0,mark:'',memo:'',done:false}));
  const corpus=corpusNow();
  if(!corpus || !corpus.length){ K.match.forEach(m=>m.done=true); render(); return; }
  for(let i=0;i<K.items.length;i++){
    if(id!==K.runId) return;
    const it=K.items[i], m=K.match[i];
    m.q=keywords(it.t,corpus).join(' ');
    if(m.q){ const r=Engine.search(m.q,corpus,G.S.synGroups); const top=r.hits.length?r.hits[0].score:0; m.hits=r.hits.filter(h=>h.score>=top*0.3).slice(0,5); }
    m.done=true;
    if(i%6===5){ setBadge(); if(K.tab==='m') renderMatchList(true); await new Promise(r=>setTimeout(r,0)); }
  }
  render();
}
function researchItem(i,q){ const m=K.match[i]; if(!m) return; const corpus=corpusNow(); m.q=q; const r=Engine.search(q,corpus,G.S.synGroups); const top=r.hits.length?r.hits[0].score:0; m.hits=r.hits.filter(h=>h.score>=top*0.3).slice(0,5); m.alt=0; }

/* =====================================================================
   4. ② 규칙 점검표
   점검 항목 종류
     need  : 칸이 비어 있으면 안 됨            {label}
     word  : 꼭 들어가야 하는 말(첨부 등)        {words: 'A, B' (하나라도 있으면 통과)}
     ban   : 들어가면 안 되는 말                 {words}
     date  : 날짜 형식                           {fmt, label(비우면 서류 전체)}
     range : 숫자 범위                           {label, min, max}
     calc  : 계산 확인  [칸] = 식                {label, expr, tol}
   근거(g): {doc, pg, t, x(조항 글 일부)} — 없으면 저장 안 됨
   ===================================================================== */
const TYPES={need:'칸 채움',word:'꼭 있어야 할 말',ban:'있으면 안 되는 말',date:'날짜 형식',range:'숫자 범위',calc:'계산 확인'};
const FMTS={
  dsp:{label:'2026. 3. 1. (공문서식)',re:/^\d{4}\. (?:[1-9]|1[0-2])\. (?:[1-9]|[12]\d|3[01])\.$/,mk:(y,m,d)=>y+'. '+m+'. '+d+'.'},
  dpad:{label:'2026.03.01.',re:/^\d{4}\.\d{2}\.\d{2}\.$/,mk:(y,m,d)=>y+'.'+p2(m)+'.'+p2(d)+'.'},
  dnp:{label:'2026.3.1.',re:/^\d{4}\.(?:[1-9]|1[0-2])\.(?:[1-9]|[12]\d|3[01])\.$/,mk:(y,m,d)=>y+'.'+m+'.'+d+'.'},
  dash:{label:'2026-03-01',re:/^\d{4}-\d{2}-\d{2}$/,mk:(y,m,d)=>y+'-'+p2(m)+'-'+p2(d)},
  kor:{label:'2026년 3월 1일',re:/^\d{4}년 (?:[1-9]|1[0-2])월 (?:[1-9]|[12]\d|3[01])일$/,mk:(y,m,d)=>y+'년 '+m+'월 '+d+'일'}
};
function p2(n){ return (n<10?'0':'')+n; }
function findDates(s){ const out=[]; DATE_RE.lastIndex=0; let m; while((m=DATE_RE.exec(s))){ let y=m[1].replace("'",''); if(y.length===2) y='20'+y; const Y=+y,M=+m[3],D=+m[5]; const valid=M>=1&&M<=12&&D>=1&&D<=new Date(Y,M,0).getDate(); out.push({raw:m[0].trim(),Y,M,D,valid}); } return out; }
function dateOf(v){ const d=findDates(String(v||''))[0]; return d&&d.valid? d : null; }
function numU(v,unit){ v=String(v||''); if(unit==='년'||unit==='개월'){ const y=v.match(/(\d+(?:\.\d+)?)\s*년/), mo=v.match(/(\d+)\s*개월/); if((y||mo) && !isDateStr(v)){ const Y=y?+y[1]:0, M=mo?+mo[1]:0; return unit==='년'? Y+M/12 : Y*12+M; } } return numOf(v); }
function numOf(v){ v=String(v||''); const y=v.match(/(\d+)\s*년/), mo=v.match(/(\d+)\s*개월/);
  if(y&&mo && !isDateStr(v)) return (+y[1])*12+(+mo[1]); if(y && !isDateStr(v) && !mo) return +y[1]; if(mo && !y) return +mo[1];
  const n=v.replace(/,/g,'').match(/-?\d+(?:\.\d+)?/); return n? +n[0] : null; }
/* 계산식: 숫자, [칸 이름], + - * / ( ), 함수 연수(a,b) 개월(a,b) 일수(a,b) 오늘() 반올림(x,n) 버림(x,n) — eval 쓰지 않음 */
function calc(expr,get){
  const tk=[]; let s=String(expr||''), i=0;
  while(i<s.length){ const c=s[i];
    if(/\s/.test(c)){ i++; continue; }
    if(c==='['){ const j=s.indexOf(']',i); if(j<0) throw new Error('[ ] 짝이 안 맞아요'); tk.push({k:'ref',v:s.slice(i+1,j).trim()}); i=j+1; continue; }
    if(/[\d.]/.test(c)){ let j=i; while(j<s.length && /[\d.]/.test(s[j])) j++; tk.push({k:'num',v:+s.slice(i,j)}); i=j; continue; }
    if('+-*/(),'.includes(c)){ tk.push({k:c}); i++; continue; }
    if(/[가-힣a-zA-Z]/.test(c)){ let j=i; while(j<s.length && /[가-힣a-zA-Z]/.test(s[j])) j++; tk.push({k:'fn',v:s.slice(i,j)}); i=j; continue; }
    throw new Error('알 수 없는 글자: '+c);
  }
  let p=0; const peek=()=>tk[p], eat=k=>{ if(!tk[p]||tk[p].k!==k) throw new Error('식이 올바르지 않아요'); return tk[p++]; };
  const num=v=>{ if(typeof v==='number') return v; if(v&&v.Y) throw new Error('날짜는 연수·개월·일수 안에서만 쓸 수 있어요'); throw new Error('숫자가 아니에요'); };
  function expr0(){ let v=term(); while(peek()&&(peek().k==='+'||peek().k==='-')){ const o=tk[p++].k; const r=term(); v= o==='+'? num(v)+num(r) : num(v)-num(r); } return v; }
  function term(){ let v=fac(); while(peek()&&(peek().k==='*'||peek().k==='/')){ const o=tk[p++].k; const r=fac(); v= o==='*'? num(v)*num(r) : num(v)/num(r); } return v; }
  function fac(){ const t=peek(); if(!t) throw new Error('식이 끝났어요');
    if(t.k==='-'){ p++; return -num(fac()); }
    if(t.k==='num'){ p++; return t.v; }
    if(t.k==='ref'){ p++; return get(t.v); }
    if(t.k==='('){ p++; const v=expr0(); eat(')'); return v; }
    if(t.k==='fn'){ p++; eat('('); const a=[]; if(peek()&&peek().k!==')'){ a.push(expr0()); while(peek()&&peek().k===','){ p++; a.push(expr0()); } } eat(')'); return fn(t.v,a); }
    throw new Error('식이 올바르지 않아요'); }
  const dd=v=>{ if(v&&v.Y) return v; throw new Error('날짜 칸이 필요해요'); };
  function fn(n,a){
    if(n==='오늘'){ const t=new Date(); return {Y:t.getFullYear(),M:t.getMonth()+1,D:t.getDate()}; }
    if(n==='연수'||n==='개월'||n==='일수'){ const x=dd(a[0]), y=dd(a[1]);
      if(n==='일수') return Math.round((Date.UTC(y.Y,y.M-1,y.D)-Date.UTC(x.Y,x.M-1,x.D))/864e5);
      const mo=(y.Y-x.Y)*12+(y.M-x.M)-(y.D<x.D?1:0); return n==='개월'? mo : Math.floor(mo/12); }
    if(n==='반올림'||n==='버림'){ const k=Math.pow(10,a.length>1?num(a[1]):0); const v=num(a[0])*k; return (n==='반올림'?Math.round(v):Math.floor(v))/k; }
    throw new Error('모르는 함수: '+n+' (쓸 수 있는 것: 연수, 개월, 일수, 오늘, 반올림, 버림)');
  }
  const v=expr0(); if(p<tk.length) throw new Error('식이 올바르지 않아요'); return v;
}
function lineRef(i){ const l=K.doc&&K.doc.lines[i]; return l? (i+1)+'번째 줄'+(l.pg?' ('+l.pg+')':'') : ''; }
function ruleName(r){
  const L=r.label?'「'+r.label+'」':'';
  if(r.type==='need') return L+' 칸 채움';
  if(r.type==='word') return '꼭 있어야 할 말: '+(r.words||'');
  if(r.type==='ban') return '있으면 안 되는 말: '+(r.words||'');
  if(r.type==='date') return (L||'서류 전체')+' 날짜 형식 '+(FMTS[r.fmt]||FMTS.dsp).label;
  if(r.type==='range') return L+' '+rangeTxt(r);
  if(r.type==='calc') return L+' = '+(r.expr||'');
  return '';
}
function rangeTxt(r){ const u=r.unit||'', has=v=>v!==''&&v!=null; const a=has(r.min)?r.min+u+(r.mine?' 초과':' 이상'):'', b=has(r.max)?r.max+u+(r.maxe?' 미만':' 이하'):''; return [a,b].filter(Boolean).join(' ~ ')||'범위'; }
function hasGround(r){ return !!(r.g && r.g.doc && String(r.g.doc).trim() && ((r.g.t&&String(r.g.t).trim())||(r.g.pg&&String(r.g.pg).trim()))); }
function ruleProblem(r){
  if(!hasGround(r)) return '근거 조항 연결 필요';
  if((r.type==='need'||r.type==='range'||r.type==='calc') && !String(r.label||'').trim()) return '칸 이름 필요';
  if((r.type==='word'||r.type==='ban') && !String(r.words||'').split(/[,，]/).some(w=>w.trim())) return '낱말 필요';
  if(r.type==='range' && (r.min===''||r.min==null) && (r.max===''||r.max==null)) return '최소·최대 중 하나 필요';
  if(r.type==='calc'){ if(!String(r.expr||'').trim()) return '계산식 필요'; try{ calc(r.expr,()=>1); }catch(e){ if(!/날짜/.test(e.message)) return '계산식 오류: '+e.message; } }
  return '';
}
function runRule(r){
  const D=K.doc, out={r,state:'ok',msg:'',lines:[]};
  if(!hasGround(r)){ out.state='skip'; out.msg='근거 조항이 연결되지 않아 점검하지 않았어요.'; return out; }
  const words=String(r.words||'').split(/[,，]/).map(w=>w.trim()).filter(Boolean);
  if(r.type==='need'){
    const f=findField(r.label);
    if(!f){ out.state='warn'; out.msg='서류에서 「'+r.label+'」 칸을 찾지 못했어요. 칸 이름이 서류와 같은지 확인해 주세요.'; return out; }
    out.lines=[f.line];
    if(blankVal(f.value)){ out.state='bad'; out.msg='「'+f.label+'」 칸이 비어 있어요. ('+lineRef(f.line)+')'; }
    else out.msg='「'+f.label+'」 = '+f.value;
    return out;
  }
  if(r.type==='word'||r.type==='ban'){
    const hitL=[]; const found=[];
    D.lines.forEach((l,i)=>{ const c=C(l.s); words.forEach(w=>{ if(c.includes(C(w))){ if(!found.includes(w)) found.push(w); if(!hitL.includes(i)) hitL.push(i); } }); });
    if(r.type==='word'){ if(found.length){ out.msg='있음: '+found.join(', ')+' ('+lineRef(hitL[0])+')'; out.lines=hitL.slice(0,1); } else { out.state='bad'; out.msg=words.join(' 또는 ')+' — 서류 어디에도 없어요.'; } }
    else { if(found.length){ out.state='bad'; out.msg=found.join(', ')+' — '+hitL.slice(0,5).map(lineRef).join(', ')+(hitL.length>5?' 외 '+(hitL.length-5)+'곳':''); out.lines=hitL; } else out.msg='없음'; }
    return out;
  }
  if(r.type==='date'){
    const F=FMTS[r.fmt]||FMTS.dsp; let src=[];
    if(r.label){ const f=findField(r.label); if(!f){ out.state='warn'; out.msg='「'+r.label+'」 칸을 찾지 못했어요.'; return out; } src=[[f.value,f.line]]; }
    else src=D.lines.map((l,i)=>[l.s,i]);
    const bad=[]; let n=0;
    src.forEach(([s,i])=>findDates(s).forEach(d=>{ n++; if(!d.valid) bad.push('<code>'+esc(d.raw)+'</code> 없는 날짜 ('+lineRef(i)+')'); else if(!F.re.test(d.raw)) bad.push('<code>'+esc(d.raw)+'</code> → <b>'+esc(F.mk(d.Y,d.M,d.D))+'</b> ('+lineRef(i)+')'); if(bad.length && !out.lines.includes(i) && (!d.valid||!F.re.test(d.raw))) out.lines.push(i); }));
    if(!n){ out.state= r.label?'bad':'warn'; out.msg= r.label?'「'+r.label+'」 칸에 날짜가 없어요.':'서류에서 날짜를 찾지 못했어요.'; return out; }
    if(bad.length){ out.state='bad'; out.html=bad.slice(0,8).join('<br>')+(bad.length>8?'<br>외 '+(bad.length-8)+'곳':''); }
    else out.msg='날짜 '+n+'개 모두 맞아요.';
    return out;
  }
  if(r.type==='range'){
    const f=findField(r.label); if(!f){ out.state='warn'; out.msg='「'+r.label+'」 칸을 찾지 못했어요.'; return out; }
    out.lines=[f.line]; const v=numU(f.value,r.unit);
    if(v==null){ out.state='bad'; out.msg='「'+f.label+'」 칸에 숫자가 없어요. ('+lineRef(f.line)+')'; return out; }
    const lo=r.min===''||r.min==null?null:+r.min, hi=r.max===''||r.max==null?null:+r.max;
    if((lo!=null&&(r.mine?v<=lo:v<lo))||(hi!=null&&(r.maxe?v>=hi:v>hi))){ out.state='bad'; out.msg='「'+f.label+'」 = '+fmtN(v)+(r.unit||'')+' — 기준('+rangeTxt(r)+')을 벗어나요. ('+lineRef(f.line)+')'; }
    else out.msg='「'+f.label+'」 = '+v;
    return out;
  }
  if(r.type==='calc'){
    const f=findField(r.label); if(!f){ out.state='warn'; out.msg='결과 칸 「'+r.label+'」을 찾지 못했어요.'; return out; }
    const miss=[];
    const get=nm=>{ const x=findField(nm); if(!x||blankVal(x.value)){ miss.push(nm); return 0; } const d=dateOf(x.value); if(d && isDateStr(x.value)) return d; const n=numOf(x.value); if(n==null){ miss.push(nm); return 0; } return n; };
    let v; try{ v=calc(r.expr,get); }catch(e){ out.state='warn'; out.msg='계산하지 못했어요: '+e.message; return out; }
    if(miss.length){ out.state='warn'; out.msg='계산에 쓸 칸 '+miss.map(x=>'「'+x+'」').join(', ')+'을(를) 찾지 못했거나 비어 있어요.'; return out; }
    const w=numOf(f.value); out.lines=[f.line];
    if(typeof v!=='number'){ out.state='warn'; out.msg='계산 결과가 숫자가 아니에요.'; return out; }
    const tol=+r.tol||0;
    if(w==null){ out.state='bad'; out.msg='「'+f.label+'」 칸에 숫자가 없어요. 계산하면 '+fmtN(v)+'입니다.'; }
    else if(Math.abs(w-v)>tol+1e-9){ out.state='bad'; out.msg='「'+f.label+'」 적힌 값 '+fmtN(w)+' ≠ 계산한 값 '+fmtN(v)+' ('+lineRef(f.line)+')'; }
    else out.msg='「'+f.label+'」 = '+fmtN(w)+' (계산과 같음)';
    return out;
  }
  return out;
}
const fmtN=v=>Math.round(v*1000)/1000;
function runChecks(){ const L=curList(); if(!L||!K.doc){ K.res=null; return; } K.res=L.rules.map(runRule); }

/* ----- 점검표 저장 (이 컴퓨터 kv 'checklists') ----- */
const newId=()=>'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
async function loadLists(){ try{ const v=await G.DB.get('checklists'); if(Array.isArray(v)) K.lists=v.filter(x=>x&&Array.isArray(x.rules)); const c=await G.DB.get('checkCur'); if(typeof c==='string') K.cur=c; }catch(e){} if(!K.lists.some(l=>l.id===K.cur)) K.cur=K.lists[0]?K.lists[0].id:''; }
function saveLists(){ G.DB.set('checklists',K.lists).catch(()=>G.toast('점검표를 저장하지 못했어요.')); G.DB.set('checkCur',K.cur).catch(()=>{}); }
function curList(){ return K.lists.find(l=>l.id===K.cur)||null; }
const thisYear=()=>{ const d=new Date(); return d.getMonth()>=2? d.getFullYear() : d.getFullYear()-1; };
/* 기본 틀: 칸 이름·기준 수치·근거는 비워 둠(학교·교육청 규정에 맞게 선생님이 채움) */
const TEMPLATES={
  blank:{name:'',rules:[]},
  transfer:{name:'전보 내신서',rules:[
    {type:'need',hint:'예) 성명'},{type:'need',hint:'예) 현임교 발령일'},
    {type:'date',fmt:'dsp',hint:''},
    {type:'calc',hint:'예) 현임교 근무 연수',xh:'예) 연수([현임교 발령일],[기준일])'},
    {type:'range',hint:'예) 가산점 합계'},
    {type:'word',hint:'예) 첨부 서류 이름'},
    {type:'ban',words:'○○, OOO, ◯◯'}]},
  peer:{name:'다면평가 실적 서류',rules:[
    {type:'need',hint:'예) 실적 항목명'},{type:'need',hint:'예) 기간'},
    {type:'range',hint:'예) 항목 점수'},
    {type:'calc',hint:'예) 점수 합계',xh:'예) [항목1 점수]+[항목2 점수]'},
    {type:'word',hint:'예) 증빙 서류 이름'},
    {type:'date',fmt:'dsp',hint:''},
    {type:'ban',words:'○○, OOO, ◯◯'}]}
};

/* =====================================================================
   5. 화면 그리기
   ===================================================================== */
function setBadge(){
  const m=K.match.filter(x=>x.mark==='fix').length, done=K.match.filter(x=>x.done).length;
  $('ckTm').textContent= !K.doc? '-' : (done<K.items.length? done+'/'+K.items.length : (m? '✖'+m : K.items.length));
  const bad=K.res? K.res.filter(x=>x.state==='bad').length : 0;
  $('ckTr').textContent= !K.doc||!K.res? '-' : (bad? '❌'+bad : '✓');
  box.querySelectorAll('.cktabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===K.tab));
}
function renderIn(){
  const docsN=G.S.docs.length;
  const scopeSel='<select class="cksel" id="ckScope" aria-label="맞댈 규정"><option value="">켜 둔 규정 전체 ('+G.liveDocs().length+'개)</option>'+G.S.docs.map(d=>'<option value="'+esc(d.id)+'"'+(K.scope===d.id?' selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select>';
  if(!K.doc){
    $('ckIn').innerHTML='<div class="ckdz" data-ck="pick" role="button" tabindex="0"><b>📄 점검할 서류를 끌어다 놓거나 눌러서 고르세요</b><small>한글(.hwp·.hwpx) · PDF · 워드(.docx) · 글(.txt) — 끌어다 놓아도 돼요</small></div>'
     +'<details class="ckpaste"><summary>✍ 글로 붙여넣기 (한글 표를 복사해 붙여도 돼요)</summary><textarea id="ckPaste" placeholder="서류 내용을 붙여넣으세요"></textarea><div class="ckrow"><button class="b s" type="button" data-ck="paste">이 글 점검하기</button></div></details>'
     +'<p class="ckhint">한글 파일(.hwp·.hwpx)을 그대로 넣으면 돼요. 표 안 글자도 칸별로 읽어요. 넣은 서류는 <b>저장하지 않고</b> 어디로도 보내지 않아요.</p>';
    return;
  }
  const D=K.doc;
  $('ckIn').innerHTML='<div class="ckdoc"><span class="n">📄 <b>'+esc(D.name)+'</b> · 항목 '+K.items.length+' · 칸 '+K.fields.length+'</span><button class="b g s" type="button" data-ck="pick">다른 서류</button><button class="b g s" type="button" data-ck="unload" title="서류 내리기">✕</button></div>'
   +(K.tab==='m'&&docsN?'<div class="ckrow"><span class="lb">맞댈 규정</span>'+scopeSel+'</div>':'');
}
function render(){ renderIn(); setBadge(); if(K.tab==='m') renderMatchList(); else if(K.tab==='r') renderRules(); else renderDoc(); }

function introCards(){
  return '<div class="ckintro"><div class="a"><span class="hd">📘 ① 조항 맞대기</span>서류를 항목별로 나누고, 항목마다 넣어 둔 규정집의 <b>관련 조항을 옆에</b> 띄워요. 맞는지는 선생님이 ✔/✖로 판단해요.</div>'
   +'<div class="b2"><span class="hd">✅ ② 점검표</span><b>🪄 규정에서 점검표를 뽑고</b>(숫자 기준·필수 서류·기재 사항) 체크만 하면, 서류의 <b>어긋난 곳을 근거 조항과 함께</b> 표시해요.</div></div>';
}
function renderMatchList(soft){
  const B=$('ckBody');
  if(!K.doc){ B.innerHTML=introCards()+(G.S.docs.length?'':'<p class="ckhint" style="color:#b42318">조항 맞대기를 하려면 먼저 [📚 내 문서]에 <b>규정집 PDF</b>를 넣어 주세요. (점검표는 규정 없이도 만들 수 있지만, 근거 조항을 연결하려면 규정집이 필요해요)</p>'); return; }
  if(!G.S.docs.length){ B.innerHTML='<p class="ckhint" style="color:#b42318">넣어 둔 규정집이 없어서 조항을 맞댈 수 없어요. 창을 닫고 [📚 내 문서]에 규정집 PDF를 먼저 넣어 주세요.</p>'; return; }
  const cnt={all:K.items.length,fix:K.match.filter(m=>m.mark==='fix').length,todo:K.match.filter(m=>!m.mark).length,ok:K.match.filter(m=>m.mark==='ok').length};
  let h='<div class="cktool">'+[['all','전체'],['todo','아직 안 봄'],['fix','✖ 고칠 곳'],['ok','✔ 맞음']].map(([k,t])=>'<button type="button" class="chip'+(K.filter===k?' on':'')+'" data-ck="filter" data-f="'+k+'">'+t+' '+cnt[k]+'</button>').join('')
   +'<span class="sp"></span><button class="b g s" type="button" data-ck="copyM">📋 결과 복사</button><button class="b g s" type="button" data-ck="printM">🖨</button></div>';
  K.items.forEach((it,i)=>{
    const m=K.match[i]||{}; if(K.filter==='fix'&&m.mark!=='fix') return; if(K.filter==='todo'&&m.mark) return; if(K.filter==='ok'&&m.mark!=='ok') return;
    const hit=m.hits&&m.hits[m.alt||0];
    const r= !m.done? '<span class="r no">조항 찾는 중…</span>' : hit? '<span class="r">📘 <b>'+esc(hit.e.doc.name)+'</b> '+esc(hit.e.c.pg)+' · '+esc(hit.e.c.t)+'</span>' : '<span class="r no">맞댈 조항을 못 찾았어요'+(m.q?'':' (찾을 낱말 없음)')+'</span>';
    h+='<div class="cki'+(m.mark?' '+m.mark:'')+'" data-i="'+i+'"><div class="ckit" data-ck="toggle"><span class="ckn">'+(i+1)+'</span><span class="ckx"><span class="q">'+esc(it.t.split('\n')[0])+'</span>'+r+'</span>'
      +(m.mark?'<span class="ckmk '+m.mark+'">'+(m.mark==='ok'?'✔ 맞음':'✖ 고칠 곳')+'</span>':'')+'</div>';
    if(K.open===i) h+=expandHTML(i);
    h+='</div>';
  });
  if(!K.items.length) h+='<p class="ckhint">서류에서 글을 찾지 못했어요.</p>';
  const y=B.scrollTop; B.innerHTML=h; if(soft) B.scrollTop=y;
}
function expandHTML(i){
  const it=K.items[i], m=K.match[i]; const hit=m.hits[m.alt||0];
  let h='<div class="ckexp">'+(it.t.length>it.t.split('\n')[0].length?'<div class="ckfull">'+esc(it.t)+'</div>':'');
  if(hit){
    const c=hit.e.c, x=G.reflow(c.x||''); const R=Engine.hlRegex(hit.words||[]);
    h+='<div class="ckcl c" data-doc="'+esc(hit.e.doc.id)+'" data-i="'+c.i+'"><div class="h"><span class="pg">'+esc(c.pg)+'</span>📘 「'+esc(hit.e.doc.name)+'」'+(m.hits.length>1?' · 후보 '+((m.alt||0)+1)+'/'+m.hits.length:'')+'</div>'
      +(c.up?'<div class="h">'+esc(c.up)+'</div>':'')+'<div class="tt">'+esc(c.t)+'</div><div class="tx">'+hlText(x.slice(0,1600),R)+(x.length>1600?' …':'')+'</div></div>';
  } else h+='<p class="ckhint">맞댈 조항을 못 찾았어요. 아래 칸에 규정에 나올 법한 낱말을 넣어 다시 찾아 보세요.</p>';
  h+='<div class="ckbtn">'+(m.hits.length>1?'<button class="b g s" type="button" data-ck="alt" data-d="-1">◀</button><button class="b g s" type="button" data-ck="alt" data-d="1">다른 후보 ▶</button>':'')
    +(hit?'<button class="b g s" type="button" data-ck="pdf">📄 원문</button><button class="b g s" type="button" data-ck="copyCl">복사</button>':'')+'</div>'
    +'<div class="ckq"><input id="ckQ" value="'+esc(m.q)+'" placeholder="찾을 낱말 (예: 전보 유예 기간)" aria-label="찾을 낱말"><button class="b s" type="button" data-ck="requery">🔎 다시 찾기</button></div>'
    +'<div class="ckbtn"><button class="b s" type="button" data-ck="mark" data-m="ok" style="background:#1a8f55;border-color:#1a8f55">✔ 규정에 맞아요</button><button class="b r s" type="button" data-ck="mark" data-m="fix">✖ 고칠 곳</button>'+(m.mark?'<button class="b g s" type="button" data-ck="mark" data-m="">표시 지우기</button>':'')+'</div>'
    +'<input class="ckmemo" data-ck="memo" value="'+esc(m.memo)+'" placeholder="메모 (예: 제12조 ②항 기준일과 다름)">';
  return h+'</div>';
}
function hlText(t,R){ if(!R) return esc(t); R.lastIndex=0; let o='',last=0,m; while((m=R.exec(t))){ if(m[0]===''){ R.lastIndex++; continue; } o+=esc(t.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>'; last=m.index+m[0].length; } return o+esc(t.slice(last)); }

/* ----- ② 점검표 화면 ----- */
function listOptions(){ return K.lists.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===K.cur?' selected':'')+'>'+esc(l.name)+(l.year?' · '+esc(l.year)+'학년도':'')+' ('+l.rules.length+')</option>').join(''); }
function renderRules(){
  const B=$('ckBody');
  if(K.gen){ renderGen(); return; }
  if(K.editing){ renderEditor(); return; }
  if(!K.lists.length){
    B.innerHTML=(K.doc?'':introCards())+stepHTML()+'<h3 style="margin-top:6px">✅ 점검표 만들기</h3><p class="ckhint">문서 종류마다 점검표를 하나씩 만들어요. <b>규정에서 뽑기</b>를 누르면 넣어 둔 규정의 숫자 기준·필수 서류·기재 사항을 조항 번호와 함께 찾아 줘요. 체크만 하면 점검표가 돼요.</p>'+genBtn()+'<p class="ckhint" style="margin-top:10px">또는 빈 틀에서 직접 만들기 (칸 이름·기준·근거는 직접)</p>'+tplButtons()
      +'<div class="ckrow"><button class="b g s" type="button" data-ck="importL">⬆ 받은 점검표 가져오기</button></div>';
    return;
  }
  const L=curList();
  let h=stepHTML()+'<div class="cktool"><select class="cksel" id="ckList" aria-label="점검표 고르기">'+listOptions()+'</select><span class="sp"></span>'
   +'<button class="b g s" type="button" data-ck="edit">✏ 고치기</button><button class="b g s" type="button" data-ck="newL">＋ 새로</button><button class="b g s" type="button" data-ck="more">⋯</button></div>'
   +'<div id="ckMore" hidden class="ckrow" style="margin-top:0;margin-bottom:6px"><button class="b g s" type="button" data-ck="copyYear">📅 복사해 새 학년도용 만들기</button><button class="b g s" type="button" data-ck="exportL">⬇ 이 점검표 내보내기</button><button class="b g s" type="button" data-ck="exportAll">⬇ 모두 내보내기</button><button class="b g s" type="button" data-ck="importL">⬆ 가져오기</button></div>';
  if(L && L.year && +L.year<thisYear()) h+='<p class="ckhint" style="color:#8a5a00;margin-top:0">⚠ '+esc(L.year)+'학년도 기준 점검표예요. 올해 규정이 바뀌었으면 [⋯ → 복사해 새 학년도용 만들기]로 고쳐 쓰세요.</p>';
  if(!K.doc){ B.innerHTML=h+'<p class="ckhint">위에서 서류를 넣으면 이 점검표로 바로 검사해요.</p>'+(L?rulesPreview(L):''); return; }
  runChecks();
  const R=K.res||[]; const n=s=>R.filter(x=>x.state===s).length;
  h+='<div class="cksum"><span class="s-bad">❌ 어긋남 '+n('bad')+'</span><span class="s-warn">⚠ 확인 필요 '+n('warn')+'</span><span class="s-ok">✅ 통과 '+n('ok')+'</span>'+(n('skip')?'<span class="s-skip">근거 없음 '+n('skip')+'</span>':'')+'</div>';
  if(!R.length) h+='<p class="ckhint">이 점검표에 점검 항목이 없어요. [✏ 고치기]로 더해 주세요.</p>';
  const order={bad:0,warn:1,skip:2,ok:3};
  const rows=R.map((x,i)=>Object.assign({i},x)).sort((a,b)=>order[a.state]-order[b.state]||a.i-b.i);
  const okRows=rows.filter(x=>x.state==='ok'), other=rows.filter(x=>x.state!=='ok');
  other.forEach(x=>h+=resHTML(x));
  if(okRows.length) h+='<details class="ckok"'+(other.length?'':' open')+'><summary>✅ 통과한 항목 '+okRows.length+'개 보기</summary>'+okRows.map(resHTML).join('')+'</details>';
  if(R.length) h+='<div class="ckrow"><button class="b g s" type="button" data-ck="copyR">📋 결과 복사</button><button class="b g s" type="button" data-ck="printR">🖨 결과 인쇄</button></div>';
  B.innerHTML=h; setBadge();
}
function groundHTML(g,open,ex){ if(!g) return ''; return '<div class="gr">📘 근거: 「'+esc(g.doc)+'」 '+esc(g.pg||'')+' '+esc(g.t||'')+(g.x?' <a href="#" data-ck="gx" style="font-size:11.5px">조항 보기</a>':'')+(ex?'<span class="ex">⚠ 단서: '+esc(ex)+'</span>':'')+'</div>'+(g.x?'<div class="gx" '+(open?'':'hidden')+'>'+esc(g.x)+'</div>':''); }
function resHTML(x){
  const icon={bad:'❌',warn:'⚠',ok:'✅',skip:'⏸'}[x.state];
  return '<div class="ckr '+x.state+'" data-ri="'+x.i+'"><div class="rt">'+icon+' '+esc(x.r.name||ruleName(x.r))+' <span style="font-weight:400;color:var(--sub);font-size:11.5px">· '+TYPES[x.r.type]+'</span></div>'
    +'<div class="rd">'+(x.html||esc(x.msg))+'</div>'+groundHTML(x.r.g,false,x.r.ex)
    +(x.lines&&x.lines.length&&x.state!=='ok'?'<div class="ckbtn"><button class="b g s" type="button" data-ck="goLine" data-l="'+x.lines[0]+'">서류에서 보기</button></div>':'')+'</div>';
}
function rulesPreview(L){ return '<div class="ckhint" style="margin-top:8px"><b>'+esc(L.name)+'</b> 점검 항목 '+L.rules.length+'개</div>'+L.rules.map((r,i)=>'<div class="ckr'+(hasGround(r)?'':' skip')+'"><div class="rt">'+(i+1)+'. '+esc(r.name||ruleName(r))+' <span style="font-weight:400;color:var(--sub);font-size:11.5px">· '+TYPES[r.type]+'</span></div>'+groundHTML(r.g)+'</div>').join(''); }
function tplButtons(){ return '<div class="cktpl"><button type="button" data-ck="tpl" data-k="transfer">🏫 전보 내신서 틀<small>빈 틀 · 근거·기준은 직접</small></button><button type="button" data-ck="tpl" data-k="peer">📊 다면평가 실적 서류 틀<small>빈 틀 · 근거·기준은 직접</small></button><button type="button" data-ck="tpl" data-k="blank">📝 빈 점검표<small>가정통신문·계획서 등 아무 서류</small></button></div>'; }

/* ----- 🪄 규정에서 점검표 뽑기 (뽑는 규칙은 gen.js) ----- */
let genP=null;
function needGEN(){ if(window.CKGEN) return Promise.resolve(); if(!genP) genP=new Promise((res,rej)=>{ const sc=document.createElement('script'); sc.src='gen.js?v=2'; sc.onload=()=>res(); sc.onerror=()=>{ genP=null; rej(new Error('genlib')); }; document.head.appendChild(sc); }); return genP; }
function genBtn(){ return '<button type="button" class="ckgen" data-ck="gen">🪄 규정에서 점검표 뽑기<small>넣어 둔 규정에서 숫자 기준·필수 서류·꼭 적을 칸을 조항 번호와 함께 찾아 후보로 보여 줘요</small></button>'; }
function stepHTML(){ const a=G.S.docs.length>0, b=K.lists.length>0, c=!!K.doc, d=!!(K.doc&&curList());
  const sp=(ok,now,t)=>'<span class="'+(ok?'ok':now?'now':'')+'">'+(ok?'✓ ':'')+t+'</span>';
  return '<div class="ckstep">'+sp(a,!a,'① 규정 넣기')+'›'+sp(b,a&&!b,'② 점검표')+'›'+sp(c,a&&b&&!c,'③ 서류 넣기')+'›'+sp(d,false,'④ 결과')+'</div>'; }
const GT={range:'숫자 범위',need:'칸 채움',word:'첨부 서류',ban:'금지 낱말',calc:'계산'};
function candVal(o){ if(o.type==='range') return CKGEN.rangeText(o); if(o.type==='word'||o.type==='ban') return '「'+o.words+'」'; if(o.type==='calc') return o.expr? '= '+o.expr : ''; return '빈칸 안 됨'; }
function renderGen(){
  const B=$('ckBody'), E=K.gen;
  let h='<div class="cktool"><b style="color:#2e2870">🪄 규정에서 점검표 뽑기</b><span class="sp"></span><button class="b g s" type="button" data-ck="genX">닫기</button></div>';
  if(!G.S.docs.length){ B.innerHTML=h+'<p class="ckhint">먼저 규정집(PDF·한글)을 넣어야 해요. 넣어 둔 규정에서 점검 항목을 뽑아요.</p><div class="ckrow"><button class="b s" type="button" data-ck="goDocs">📚 규정집 넣으러 가기</button></div>'; return; }
  h+='<div class="ckrow" style="margin-top:0"><select class="cksel" id="ckGDocSel" aria-label="뽑을 규정"><option value="">켜 둔 규정 전체 ('+G.liveDocs().length+'개)</option>'+G.S.docs.map(d=>'<option value="'+esc(d.id)+'"'+(E.doc===d.id?' selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select></div>'
   +'<div class="ckq"><input id="ckGKw" value="'+esc(E.kw||'')+'" placeholder="어느 부분만? 예: 전보, 다면평가, 가산점 (비우면 전체)"><button class="b s" type="button" data-ck="genGo">🔎 뽑기</button></div>';
  if(!E.cands){ h+='<p class="ckhint">숫자 기준(이상·이하·이내·만점·최대), 꼭 낼 서류(제출·첨부), 꼭 적을 칸(기재·기입), 쓰면 안 되는 말, 합산·평균 계산을 조·항·호·목 번호와 함께 찾아요. 표(가산점표·배점표)도 줄마다 읽어요. AI 없이 규칙으로 찾으니 <b>후보</b>로 보고 골라 주세요.</p>'; B.innerHTML=h; return; }
  const C0=E.cands, on=C0.filter(o=>o.on).length, n=t=>C0.filter(o=>o.type===t).length, merged=C0.reduce((a,o)=>a+o.also.length,0);
  if(!C0.length){ B.innerHTML=h+'<p class="ckhint" style="color:#b42318">조각 '+E.nChunks+'개를 읽었지만 점검 항목이 될 문장을 찾지 못했어요. 낱말을 바꾸거나 비우고 다시 뽑아 보세요. (스캔한 PDF는 글자가 없어 읽지 못해요)</p>'; return; }
  h+='<p class="ckhint" style="margin:4px 0">조각 '+E.nChunks+'개에서 후보 <b>'+C0.length+'개</b>'+(merged?' (같은 기준 '+merged+'곳은 하나로 합침)':'')+'. 확실한 것만 미리 체크해 뒀어요.</p>'
   +'<div class="ckgf">'+[['all','전체 '+C0.length],['on','체크 '+on]].concat(Object.keys(GT).filter(t=>n(t)).map(t=>[t,GT[t]+' '+n(t)])).map(([k,l])=>'<button type="button" class="'+(E.f===k?'on':'')+'" data-ck="genF" data-f="'+k+'">'+l+'</button>').join('')+'</div>';
  const list=C0.map((o,i)=>[o,i]).filter(([o])=>E.f==='all'||(E.f==='on'?o.on:o.type===E.f));
  h+='<div class="cgl">'+list.map(([o,i])=>{
    const bd=[];
    if(o.ex.length) bd.push('<a href="#" class="w" data-ck="genEx" data-gi="'+i+'">⚠ 단서 '+o.ex.length+'</a>');
    if(o.also.length) bd.push('<span title="'+esc(o.also.join(', '))+'">같은 기준 '+(o.also.length+1)+'곳</span>');
    if(o.conflict.length) bd.push('<span class="r" title="'+esc(o.conflict.join(' / '))+'">다른 기준도 있음: '+esc(o.conflict[0])+'</span>');
    if(o.inv) bd.push('<span class="w">제외 조건을 허용 범위로 바꿈</span>');
    if(o.fromEx) bd.push('<span class="w">단서에서 나온 기준</span>');
    if(o.cond) bd.push('<span class="w">해당자만 내는 서류</span>');
    if(o.neg) bd.push('<span class="r">반대 뜻일 수 있음</span>');
    if(o.chk) bd.push('<span class="w">서류에 그대로 나오는 낱말인지 확인</span>');
    if(o.missing) bd.push('<span class="r">'+o.missing+' 직접 채우기</span>');
    if(o.type==='calc' && o.hint && !o.expr) bd.push('<span>'+esc(o.hint)+'</span>');
    return '<div class="cg'+(o.on?' on':'')+'"><label><input type="checkbox" data-gi="'+i+'"'+(o.on?' checked':'')+'><span class="ty '+o.type+'">'+GT[o.type]+'</span><span><b>'+esc(o.label||(o.type==='word'||o.type==='ban'?'':'(칸 이름 없음)'))+'</b> <span class="cv">'+esc(candVal(o))+'</span></span><span class="ref">'+esc(o.g.t)+'</span></label>'
      +'<div class="q">“'+esc(o.g.q.length>110?o.g.q.slice(0,110)+'…':o.g.q)+'”</div>'+(bd.length?'<div class="bd">'+bd.join('')+'</div>':'')
      +(E.openEx===i?'<div class="exs">'+o.ex.map(esc).join('<br>')+'</div>':'')+'</div>'; }).join('')+'</div>';
  h+='<div class="ckgbar"><input id="ckGName" maxlength="30" value="'+esc(E.name||'')+'" placeholder="점검표 이름 (예: 전보 내신서)"><button class="b s" type="button" data-ck="genMake">☑ '+on+'개로 점검표 만들기</button></div>';
  const y=B.scrollTop; B.innerHTML=h; B.scrollTop=y;
}
async function genRun(){
  const E=K.gen; const sel=$('ckGDocSel'), kw=$('ckGKw'); if(sel) E.doc=sel.value; if(kw) E.kw=kw.value.trim();
  try{ await needGEN(); }catch(e){ G.toast('뽑기 부품을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  const docs=E.doc? G.S.docs.filter(d=>d.id===E.doc) : G.liveDocs();
  const want=E.kw? E.kw.split(/[,\s]+/).filter(Boolean).map(C) : [];
  const chunks=[]; docs.forEach(d=>(d.chunks||[]).forEach(c=>{ if(!c||typeof c.x!=='string') return; if(want.length){ const all=C((c.up||'')+' '+c.t+' '+c.x); if(!want.some(w=>all.includes(w))) return; } chunks.push({doc:d,c}); }));
  E.nChunks=chunks.length; E.cands=CKGEN.extract(chunks); E.f='all'; E.openEx=-1;
  if(!E.name) E.name= E.kw? E.kw.split(/[,\s]+/)[0]+' 점검표' : (docs.length===1? docs[0].name.replace(/\.(pdf|hwpx?|docx)$/i,'').slice(0,24) : '');
  renderGen();
}
function genMake(){
  const E=K.gen; const nm=$('ckGName'); if(nm) E.name=nm.value.trim();
  const pick=E.cands.filter(o=>o.on); if(!pick.length){ G.toast('체크한 후보가 없어요.'); return; }
  const rules=pick.map(o=>{ const r={type:o.type,g:Object.assign({},o.g)}; ['label','min','max','unit','words','expr'].forEach(k=>{ if(o[k]!=null && o[k]!=='') r[k]=String(o[k]); }); if(o.mine) r.mine='1'; if(o.maxe) r.maxe='1'; if(o.hint) r.xh=o.hint; if(o.ex.length) r.ex=o.ex.join(' / ').slice(0,400); return r; });
  K.gen=null; startEdit({name:E.name,year:String(thisYear()),rules},true);
  if(E.name && !rules.some(ruleProblem)){ saveEditor(); G.toast('점검표를 저장했어요. 서류를 넣으면 바로 검사해요. [✏ 고치기]로 언제든 고칠 수 있어요.'); }
  else { K.saveTried=rules.some(ruleProblem); renderEditor(); G.toast(E.name?'빨간 칸(칸 이름·계산식)을 채운 뒤 [저장]을 누르세요.':'점검표 이름을 적고 [저장]을 누르세요.'); }
}

/* ----- 점검표 편집 ----- */
function startEdit(L,isNew){ K.saveTried=false; K.editing={isNew:!!isNew,id:L.id||newId(),name:L.name||'',year:L.year||String(thisYear()),rules:JSON.parse(JSON.stringify(L.rules||[])).map(r=>Object.assign({id:newId()},r))}; K.pick=null; K.tab='r'; render(); }
function renderEditor(){
  const E=K.editing, B=$('ckBody');
  let h='<div class="cktool"><b style="color:#2e2870">✏ 점검표 '+(E.isNew?'만들기':'고치기')+'</b><span class="sp"></span><button class="b g s" type="button" data-ck="cancelE">취소</button><button class="b s" type="button" data-ck="saveE">저장</button></div>'
   +'<div class="ckrow" style="margin-top:0"><input class="tin" id="ckEName" style="flex:2 1 160px;margin:0" maxlength="30" placeholder="문서 종류 (예: 다면평가 실적 서류)" value="'+esc(E.name)+'"><input class="tin" id="ckEYear" style="flex:1 1 70px;margin:0" maxlength="4" inputmode="numeric" placeholder="학년도" value="'+esc(E.year)+'"><span class="lb">학년도</span></div>'
   +'<p class="ckhint">점검 항목마다 <b>📘 근거 조항</b>을 꼭 연결해야 저장돼요. 칸 이름은 서류에 적힌 그대로(띄어쓰기는 상관없음) 써 주세요.</p>';
  const nBad=E.rules.filter(r=>ruleProblem(r)).length;
  if(K.saveTried && nBad) h+='<div class="ckdrop">덜 채운 항목 '+nBad+'개(빨간 칸)가 있어 저장하지 못했어요.<span style="flex:1"></span><button class="b r s" type="button" data-ck="dropBad">그 항목 빼고 저장</button></div>';
  E.rules.forEach((r,i)=>{ h+=ruleEditHTML(r,i); });
  h+='<div class="ckrow"><select class="cksel" id="ckAddT">'+Object.keys(TYPES).map(k=>'<option value="'+k+'">'+TYPES[k]+'</option>').join('')+'</select><button class="b s" type="button" data-ck="addR">＋ 점검 항목 더하기</button>'
   +(K.doc&&K.fields.length?'<button class="b g s" type="button" data-ck="fromDoc">📋 넣은 서류의 칸으로 만들기</button>':'')+'</div>';
  if(K.fromDoc && K.doc){ const labs=[...new Set(K.fields.map(f=>(f.group&&f.src==='col'?f.group+' ':'')+f.label))].slice(0,80);
    h+='<div class="ckpick"><b style="font-size:12.5px">채워야 할 칸을 고르세요 → [칸 채움] 항목이 생겨요</b><div class="cklabel">'+labs.map(l=>'<label><input type="checkbox" value="'+esc(l)+'"> '+esc(l)+'</label>').join('')+'</div><div class="ckrow"><button class="b s" type="button" data-ck="fromDocOk">고른 칸 더하기</button><button class="b g s" type="button" data-ck="fromDocNo">닫기</button></div></div>'; }
  h+='<details class="ckok" style="color:var(--sub)"><summary>계산식 쓰는 법</summary><div class="ckhint">· 칸은 대괄호로: <code>[가산점1]+[가산점2]</code><br>· 날짜 칸 사이: <code>연수([발령일],[기준일])</code> 만 연수, <code>개월(…)</code> 만 개월 수, <code>일수(…)</code> 날짜 차이(시작일 포함이면 +1)<br>· <code>오늘()</code>, <code>반올림(x,1)</code> 소수 첫째 자리, <code>버림(x,0)</code><br>· 결과 칸에 「4년 3개월」이라 적혀 있으면 51(개월)로 읽어요 → 이때는 개월()을 쓰세요.<br>· 허용 오차: 소수점 계산이면 0.01처럼 넣어요.</div></details>';
  if(!E.isNew) h+='<div class="ckrow" style="margin-top:14px"><button class="b r s" type="button" data-ck="delL">이 점검표 지우기</button></div>';
  const y=B.scrollTop; B.innerHTML=h; B.scrollTop=y;
}
function ruleEditHTML(r,i){
  const prob=ruleProblem(r);
  const inp=(k,ph,cls,extra)=>'<input class="ci'+(cls?' '+cls:'')+'" data-e="'+k+'" placeholder="'+esc(ph)+'" value="'+esc(r[k]==null?'':r[k])+'"'+(extra||'')+'>';
  let h='<div class="ced'+(prob?' need':'')+'" data-ri="'+i+'"><div class="row1"><span class="no">'+(i+1)+'</span><select class="ci" data-e="type" aria-label="점검 종류">'+Object.keys(TYPES).map(k=>'<option value="'+k+'"'+(r.type===k?' selected':'')+'>'+TYPES[k]+'</option>').join('')+'</select>';
  if(r.type==='need') h+=inp('label',r.hint||'칸 이름 (예: 성명)');
  if(r.type==='word'||r.type==='ban') h+=inp('words',r.type==='word'?(r.hint||'낱말 (쉼표로 여럿 · 하나라도 있으면 통과)'):'낱말 (쉼표로 여럿)');
  if(r.type==='date') h+='<select class="ci" data-e="fmt" aria-label="날짜 형식">'+Object.keys(FMTS).map(k=>'<option value="'+k+'"'+((r.fmt||'dsp')===k?' selected':'')+'>'+FMTS[k].label+'</option>').join('')+'</select>'+inp('label','칸 (비우면 서류 전체)');
  if(r.type==='range') h+=inp('label',r.hint||'칸 이름 (예: 점수)')+inp('min',r.mine?'초과':'최소','sm',' inputmode="decimal" title="'+(r.mine?'이 값 초과':'이 값 이상')+'"')+inp('max',r.maxe?'미만':'최대','sm',' inputmode="decimal" title="'+(r.maxe?'이 값 미만':'이 값 이하')+'"')+inp('unit','단위','sm');
  if(r.type==='calc') h+=inp('label',r.hint||'결과 칸 (예: 합계)')+'<span>=</span>'+inp('expr',r.xh||'식 (예: [항목1]+[항목2])')+inp('tol','오차','sm',' inputmode="decimal"');
  h+='<button class="b g s" type="button" data-ck="upR" title="위로" aria-label="위로">▲</button><button class="b r s" type="button" data-ck="delR" aria-label="지우기">🗑</button></div>';
  if(hasGround(r)) h+='<div class="gbox">📘 <b>「'+esc(r.g.doc)+'」 '+esc(r.g.pg||'')+'</b> '+esc(r.g.t||'')+'<span style="flex:1"></span><button class="b g s" type="button" data-ck="pickG">바꾸기</button><button class="b g s" type="button" data-ck="clrG">빼기</button></div>';
  else h+='<div class="gbox no">📘 근거 조항 없음 — 있어야 저장돼요<span style="flex:1"></span><button class="b s" type="button" data-ck="pickG">규정에서 근거 찾기</button></div>';
  if(r.ex) h+='<div class="ckhint" style="color:#8a5a00;margin-top:3px">⚠ 단서: '+esc(r.ex)+'</div>';
  if(r.xh && r.type==='calc' && !r.expr) h+='<div class="ckhint" style="margin-top:3px">'+esc(r.xh)+'</div>';
  if(K.pick===i) h+=pickHTML(r);
  if(prob && hasGround(r)) h+='<div class="ckhint" style="color:#b42318">'+esc(prob)+'</div>';
  return h+'</div>';
}
function pickHTML(r){
  const q=K.pickQ||[r.label,r.words,r.name].filter(Boolean).join(' ');
  let h='<div class="ckpick"><div class="ckq" style="margin-top:0"><input id="ckPQ" value="'+esc(q)+'" placeholder="규정에서 찾을 낱말 (예: 근무 연수 계산)"><button class="b s" type="button" data-ck="pickGo">🔎 찾기</button></div>';
  if(!G.S.docs.length) return h+'<p class="ckhint" style="color:#b42318">넣어 둔 규정집이 없어요. 먼저 [📚 내 문서]에 규정집 PDF를 넣어 주세요.</p>'+manualG()+'</div>';
  if(q){ const r2=Engine.search(q,G.S.corpus.length?G.S.corpus:Engine.buildCorpus(G.S.docs),G.S.synGroups); const hits=r2.hits.slice(0,6);
    h+= hits.length? hits.map((x,j)=>'<button type="button" class="pi" data-ck="pickOne" data-j="'+j+'"><span class="pg">'+esc(x.e.c.pg)+'</span> <b>'+esc(x.e.c.t)+'</b> · 「'+esc(x.e.doc.name)+'」<br><span style="color:#475467">'+esc(G.reflow(x.e.c.x||'').replace(/\s+/g,' ').slice(0,110))+'…</span></button>').join('') : '<p class="ckhint">맞는 조항이 없어요. 다른 낱말로 찾아 보세요.</p>';
    K.pickHits=hits; }
  return h+manualG()+'</div>';
}
function manualG(){ return '<details style="margin-top:6px"><summary class="ckhint" style="cursor:pointer">규정집이 이 컴퓨터에 없으면 직접 적기</summary><div class="grid" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px"><input class="ci" id="ckGDoc" placeholder="규정집 이름 (필수)" style="flex:1 1 150px"><input class="ci" id="ckGJo" placeholder="조항 (필수, 예: 제12조 ②항)" style="flex:1 1 120px"></div><textarea id="ckGX" style="min-height:50px;margin-top:4px" placeholder="조항 내용 (붙여넣기 권장)"></textarea><button class="b s" type="button" data-ck="manualOk" style="margin-top:4px">이 근거로 연결</button></details>'; }
function readEditor(){
  const E=K.editing; if(!E) return; const n=$('ckEName'), y=$('ckEYear'); if(n) E.name=n.value.trim(); if(y) E.year=y.value.replace(/\D/g,'').slice(0,4);
  document.querySelectorAll('#ckBody .ced').forEach(el=>{ const r=E.rules[+el.dataset.ri]; if(!r) return; el.querySelectorAll('[data-e]').forEach(f=>{ r[f.dataset.e]=f.value; }); });
  const pq=$('ckPQ'); if(pq) K.pickQ=pq.value;
}
function saveEditor(){
  readEditor(); const E=K.editing;
  if(!E.name){ G.toast('문서 종류(이름)를 적어 주세요.'); $('ckEName')&&$('ckEName').focus(); return; }
  if(!/^\d{4}$/.test(E.year)){ G.toast('학년도를 네 자리로 적어 주세요. (예: '+thisYear()+')'); return; }
  const probs=E.rules.map((r,i)=>[i,ruleProblem(r)]).filter(x=>x[1]);
  if(probs.length){ K.saveTried=true; G.toast((probs[0][0]+1)+'번 항목: '+probs[0][1]+' — 모두 채워야 저장돼요.'); const el=document.querySelector('#ckBody .ced[data-ri="'+probs[0][0]+'"]'); if(el) el.scrollIntoView({block:'center'}); renderEditor(); return; }
  const clean=E.rules.map(r=>{ const o={type:r.type,name:String(r.name||'').trim(),g:r.g}; ['label','words','fmt','min','max','expr','tol','unit','mine','maxe','ex'].forEach(k=>{ if(r[k]!=null && String(r[k]).trim()!=='') o[k]=String(r[k]).trim(); }); return o; });
  const L={id:E.id,name:E.name,year:E.year,rules:clean,at:Date.now()};
  const ix=K.lists.findIndex(l=>l.id===E.id); if(ix>=0) K.lists[ix]=L; else K.lists.push(L);
  K.cur=L.id; K.editing=null; K.pick=null; K.fromDoc=false; K.saveTried=false; saveLists(); render(); G.toast('점검표를 저장했어요.');
}

/* ----- 서류 글 보기 ----- */
function renderDoc(){
  const B=$('ckBody');
  if(!K.doc){ B.innerHTML=introCards(); return; }
  const bad=new Set(); (K.res||[]).forEach(x=>{ if(x.state==='bad') (x.lines||[]).forEach(l=>bad.add(l)); }); K.match.forEach((m,i)=>{ if(m.mark==='fix') K.items[i].lines.forEach(l=>bad.add(l)); });
  const fl=new Set(K.fields.map(f=>f.line));
  let h='<div class="cktool"><label class="ckhint" style="margin:0"><input type="checkbox" data-ck="mask"'+(K.showMask?' checked':'')+'> 🙈 개인정보 가려 보기</label><span class="sp"></span><button class="b g s" type="button" data-ck="copyD">📋 '+(K.showMask?'가린 글 복사':'글 복사')+'</button></div>'
   +'<p class="ckhint" style="margin-top:0">빨간 줄은 점검표·조항 맞대기에서 <b>고칠 곳</b>으로 나온 줄이에요.'+(K.showMask?' 이름·주민번호·전화·전자우편·생년월일을 가렸어요(자동이라 빠질 수 있어요).':'')+'</p>';
  let lastPg=null; const lines=K.showMask? maskLines() : K.doc.lines;
  lines.forEach((l,i)=>{ if(l.pg && l.pg!==lastPg){ h+='<div class="ckpg">'+esc(l.pg)+'</div>'; lastPg=l.pg; } h+='<div class="ckln'+(bad.has(i)?' bad':'')+'" data-l="'+i+'"><span class="no">'+(i+1)+'</span><span class="tx">'+(fl.has(i)&&!K.showMask?'<span class="ckf">'+esc(l.s)+'</span>':esc(l.s))+'</span></div>'; });
  B.innerHTML=h;
}
function goLine(i){ K.tab='d'; render(); const el=document.querySelector('#ckBody .ckln[data-l="'+i+'"]'); if(el){ el.scrollIntoView({block:'center'}); el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),1800); } }

/* =====================================================================
   6. 결과 복사·인쇄
   ===================================================================== */
function matchText(){
  const out=['[조항 맞대기] '+K.doc.name+' · '+new Date().toLocaleDateString('ko-KR')];
  K.items.forEach((it,i)=>{ const m=K.match[i]; if(m.mark!=='fix' && !m.memo) return; const h=m.hits[m.alt||0];
    out.push('\n'+(m.mark==='fix'?'✖ 고칠 곳':m.mark==='ok'?'✔ 맞음':'· 메모')+' ('+(i+1)+') '+it.t.split('\n')[0]+(h?'\n  근거: 「'+h.e.doc.name+'」 '+h.e.c.pg+' '+h.e.c.t:'')+(m.memo?'\n  메모: '+m.memo:'')); });
  if(out.length===1) out.push('(✖ 고칠 곳이나 메모로 표시한 항목이 없어요)');
  return out.join('\n');
}
function rulesText(){
  const L=curList(); const out=['[점검표] '+(L?L.name+(L.year?' ('+L.year+'학년도)':''):'')+' · '+K.doc.name+' · '+new Date().toLocaleDateString('ko-KR')];
  (K.res||[]).forEach(x=>{ const t={bad:'❌ 어긋남',warn:'⚠ 확인 필요',ok:'✅ 통과',skip:'⏸ 근거 없음'}[x.state]; const d=x.html? x.html.replace(/<br>/g,' / ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'") : x.msg;
    out.push('\n'+t+' · '+(x.r.name||ruleName(x.r))+'\n  '+d+(x.r.g?'\n  근거: 「'+x.r.g.doc+'」 '+(x.r.g.pg||'')+' '+(x.r.g.t||''):'')); });
  return out.join('\n');
}
function printText(title,t){
  const f=document.createElement('iframe'); f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d=f.contentDocument; d.open(); d.write('<!doctype html><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font-family:"Malgun Gothic",sans-serif;font-size:11pt;line-height:1.6;margin:18mm}pre{white-space:pre-wrap;font-family:inherit}</style><pre>'+esc(t)+'</pre><p style="font-size:9pt;color:#888">도디쌤의 규정줍줍 · 서류 점검 (규정 원문과 함께 꼭 확인)</p>'); d.close();
  setTimeout(()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){} setTimeout(()=>f.remove(),1500); },250);
}

/* =====================================================================
   7. 서류 넣기
   ===================================================================== */
async function loadDoc(name,lines){
  K.doc={name,lines}; K.items=splitItems(lines); K.fields=extractFields(lines); K.open=-1; K.filter='all'; K.res=null; K.showMask=false;
  if(K.tab==='d') K.tab='m';
  render(); runMatch();
}
async function addFile(f){
  if(!f) return; if(K.busy){ G.toast('지금 읽는 서류가 끝난 뒤에 넣어 주세요.'); return; }
  K.busy=true; $('ckBody').innerHTML='<p class="ckhint">「'+esc(f.name)+'」 읽는 중…</p>';
  try{ const lines=await readAny(f); if(!lines.length) throw new Error('empty'); await loadDoc(f.name.replace(/\.(pdf|hwpx|hwp|docx|txt|csv)$/i,''),lines); }
  catch(e){ const m=e&&e.message;
    const hc=e&&e.code;
    const msg= hc==='hwp-pw'? '<b>암호가 걸린 한글 파일</b>이라 읽을 수 없어요. 한글에서 열어 <b>[보안] → [문서 암호 변경/해제]</b>로 암호를 푼 뒤 저장해 넣어 주세요.'
      : hc==='hwp-dist'? '<b>배포용 한글 파일</b>을 풀지 못했어요. 한글에서 열어 내용을 복사해 [✍ 글로 붙여넣기]로 넣거나 PDF로 저장해 넣어 주세요.'
      : hc==='hwp-drm'? '<b>보안(DRM)이 걸린 한글 파일</b>이라 읽을 수 없어요. 보안을 푼 원본이나 PDF로 넣어 주세요.'
      : hc==='hwp-old'? '<b>한글 97 이전(옛 형식)</b> 파일이에요. 한글에서 열어 <b>[다른 이름으로 저장]</b>으로 새 형식(.hwp 또는 .hwpx)으로 저장해 넣어 주세요.'
      : hc==='hwp-bad'? '한글 파일을 읽지 못했어요: '+esc(e.message)+' 한글에서 열어 다시 저장하거나 .hwpx·PDF로 저장해 넣어 주세요.'
      : m==='hwplib'? '한글 읽기 부품(hwp.js)을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고침(F5) 해 주세요.'
      : m==='type'? '한글(.hwp·.hwpx) · PDF · 워드(.docx) · 글(.txt) 파일만 넣을 수 있어요.'
      : m==='scan'? '글자를 읽을 수 없는 PDF예요(스캔한 그림 PDF). 원본 파일을 PDF나 .hwpx로 다시 저장해 넣어 주세요.'
      : m==='old'? '이 브라우저는 .hwpx를 풀 수 없어요. <b>최신 크롬</b>에서 열어 주세요.'
      : (/password/i.test(m||'')||(e&&e.name==='PasswordException'))? '암호가 걸린 PDF예요. 암호를 푼 파일을 넣어 주세요.'
      : m==='empty'? '서류에서 글자를 찾지 못했어요.' : '파일을 읽지 못했어요. 파일이 깨졌거나 형식이 다를 수 있어요.';
    renderIn(); $('ckBody').innerHTML='<p class="ckhint" style="color:#b42318;font-size:13.5px">'+msg+'</p>'+introCards(); }
  K.busy=false;
}

/* =====================================================================
   8. 누르기
   ===================================================================== */
function open(){ box.hidden=false; G.closePanels(); render(); }
function close(){ box.hidden=true; }
box.addEventListener('click',async e=>{
  const t=e.target.closest('[data-ck]'); if(!t) return; const a=t.dataset.ck;
  if(a==='gx'){ e.preventDefault(); const gx=t.closest('.gr').nextElementSibling; if(gx) gx.hidden=!gx.hidden; return; }
  if(a==='mask') return;
  if(K.editing && !['saveE','cancelE','delL'].includes(a)) readEditor();
  const iEl=t.closest('.cki'), i=iEl?+iEl.dataset.i:-1;
  const rEl=t.closest('.ced'), ri=rEl?+rEl.dataset.ri:-1;
  if(a==='close') close();
  else if(a==='help') { K.tab=K.tab||'m'; $('ckBody').innerHTML=helpHTML(); }
  else if(a==='tab'){ if(K.editing && t.dataset.t!=='r'){ G.toast('점검표를 [저장]하거나 [취소]한 뒤 옮겨 주세요.'); return; } K.tab=t.dataset.t; render(); }
  else if(a==='pick') $('ckFile').click();
  else if(a==='paste'){ const v=$('ckPaste').value; if(!v.trim()){ G.toast('붙여넣은 글이 없어요.'); return; } loadDoc('붙여넣은 글',textLines(v)); }
  else if(a==='unload'){ K.runId++; K.doc=null; K.items=[]; K.fields=[]; K.match=[]; K.res=null; render(); G.toast('서류를 내렸어요. (저장된 적 없음)'); }
  else if(a==='filter'){ K.filter=t.dataset.f; renderMatchList(); }
  else if(a==='toggle'){ K.open= K.open===i? -1 : i; renderMatchList(true); const el=document.querySelector('#ckBody .cki[data-i="'+i+'"]'); if(el&&K.open===i) el.scrollIntoView({block:'nearest'}); }
  else if(a==='alt'){ const m=K.match[i]; m.alt=((m.alt||0)+(+t.dataset.d)+m.hits.length)%m.hits.length; renderMatchList(true); }
  else if(a==='requery'){ const q=$('ckQ').value.trim(); if(!q) return; researchItem(i,q); renderMatchList(true); }
  else if(a==='mark'){ K.match[i].mark=t.dataset.m; setBadge(); renderMatchList(true); }
  else if(a==='pdf'||a==='copyCl'){ const m=K.match[i], h=m.hits[m.alt||0]; if(!h) return;
    if(a==='copyCl'){ G.copyText('「'+h.e.doc.name+'」 '+h.e.c.pg+'\n'+(h.e.c.up?h.e.c.up+' › ':'')+h.e.c.t+'\n'+G.reflow(h.e.c.x)); return; }
    let blob=null; try{ blob=await G.DB.getPdf(h.e.doc.id); }catch(err){} if(!blob){ G.toast('이 규정집은 원본 PDF가 저장되어 있지 않아요. [📚 내 문서]에서 같은 PDF를 다시 넣어 주세요.'); return; }
    G.openViewer(h.e.doc,blob,h.e.c.sh||1,h.e.c,h.words||[]); }
  else if(a==='copyM') G.copyText(matchText());
  else if(a==='printM') printText('조항 맞대기 결과',matchText());
  else if(a==='copyR') G.copyText(rulesText());
  else if(a==='printR') printText('점검표 결과',rulesText());
  else if(a==='goLine') goLine(+t.dataset.l);
  else if(a==='copyD') G.copyText((K.showMask?maskLines():K.doc.lines).map(l=>l.s).join('\n'));
  else if(a==='more'){ $('ckMore').hidden=!$('ckMore').hidden; }
  else if(a==='edit'){ const L=curList(); if(L) startEdit(L,false); }
  else if(a==='newL'){ $('ckBody').innerHTML='<div class="cktool"><b style="color:#2e2870">＋ 새 점검표</b><span class="sp"></span><button class="b g s" type="button" data-ck="tab" data-t="r">취소</button></div>'+genBtn()+'<p class="ckhint" style="margin-top:10px">또는 빈 틀에서 직접 만들기 — 틀에는 점검 항목 모양만 있고 <b>칸 이름·기준 수치·규정 근거는 비어 있어요.</b></p>'+tplButtons(); }
  else if(a==='tpl'){ const T=TEMPLATES[t.dataset.k]; startEdit({name:T.name,rules:T.rules},true); }
  else if(a==='copyYear'){ const L=curList(); if(!L) return; const ny=String(Math.max(+L.year||thisYear(),thisYear()-1)+1); startEdit({name:L.name,year:ny,rules:L.rules},true); G.toast(ny+'학년도용으로 복사했어요. 바뀐 기준과 근거를 고친 뒤 저장하세요.'); }
  else if(a==='exportL'||a==='exportAll'){ const ls=a==='exportAll'?K.lists:[curList()].filter(Boolean); if(!ls.length) return; const pack={app:'dodi-gyujeong-check',v:1,made:new Date().toISOString().slice(0,10),lists:ls.map(l=>({name:l.name,year:l.year,rules:l.rules}))};
    const el=document.createElement('a'); el.href=URL.createObjectURL(new Blob([JSON.stringify(pack,null,1)],{type:'application/json'})); el.download='점검표_'+(ls.length===1?ls[0].name.replace(/[\\\/:*?"<>|]/g,'')+'_'+(ls[0].year||''):'모음')+'.json'; document.body.appendChild(el); el.click(); setTimeout(()=>{ URL.revokeObjectURL(el.href); el.remove(); },600); G.toast('내려받기 폴더에 저장했어요. 받는 선생님은 [⬆ 가져오기]로 넣으면 돼요.'); }
  else if(a==='importL') $('ckListFile').click();
  else if(a==='addR'){ const ty=$('ckAddT').value; K.editing.rules.push({id:newId(),type:ty,fmt:ty==='date'?'dsp':undefined}); K.pick=K.editing.rules.length-1; K.pickQ=''; renderEditor(); const els=document.querySelectorAll('#ckBody .ced'); if(els.length) els[els.length-1].scrollIntoView({block:'center'}); }
  else if(a==='delR'){ K.editing.rules.splice(ri,1); K.pick=null; renderEditor(); }
  else if(a==='upR'){ if(ri>0){ const R=K.editing.rules; [R[ri-1],R[ri]]=[R[ri],R[ri-1]]; K.pick=null; renderEditor(); } }
  else if(a==='pickG'){ K.pick= K.pick===ri? null : ri; K.pickQ=''; renderEditor(); }
  else if(a==='pickGo'){ renderEditor(); }
  else if(a==='pickOne'){ const x=K.pickHits&&K.pickHits[+t.dataset.j]; const r=K.editing.rules[K.pick]; if(!x||!r) return; r.g={doc:x.e.doc.name,pg:x.e.c.pg,t:x.e.c.t,up:x.e.c.up||'',x:G.reflow(x.e.c.x||'').slice(0,1200)}; K.pick=null; renderEditor(); G.toast('근거 조항을 연결했어요.'); }
  else if(a==='manualOk'){ const d=$('ckGDoc').value.trim(), j=$('ckGJo').value.trim(), x=$('ckGX').value.trim(); if(!d||!j){ G.toast('규정집 이름과 조항을 모두 적어 주세요.'); return; } K.editing.rules[K.pick].g={doc:d,pg:'',t:j,x:x.slice(0,1200),manual:1}; K.pick=null; renderEditor(); }
  else if(a==='clrG'){ delete K.editing.rules[ri].g; renderEditor(); }
  else if(a==='fromDoc'){ K.fromDoc=true; renderEditor(); }
  else if(a==='fromDocNo'){ K.fromDoc=false; renderEditor(); }
  else if(a==='fromDocOk'){ const v=Array.from(document.querySelectorAll('#ckBody .cklabel input:checked')).map(x=>x.value); v.forEach(l=>K.editing.rules.push({id:newId(),type:'need',label:l})); K.fromDoc=false; renderEditor(); if(v.length) G.toast('[칸 채움] '+v.length+'개를 더했어요. 각각 근거 조항을 연결해 주세요.'); }
  else if(a==='gen'){ K.editing=null; K.gen={doc:(K.gen&&K.gen.doc)||'',kw:'',cands:null,f:'all',name:''}; K.tab='r'; render(); }
  else if(a==='genX'){ K.gen=null; render(); }
  else if(a==='genGo'){ genRun(); }
  else if(a==='genF'){ K.gen.f=t.dataset.f; renderGen(); }
  else if(a==='genEx'){ e.preventDefault(); const gi=+t.dataset.gi; K.gen.openEx= K.gen.openEx===gi? -1 : gi; renderGen(); }
  else if(a==='genMake'){ genMake(); }
  else if(a==='goDocs'){ close(); const b=document.getElementById('btnDocs'); if(b) b.click(); }
  else if(a==='saveE') saveEditor();
  else if(a==='dropBad'){ const before=K.editing.rules.length; K.editing.rules=K.editing.rules.filter(r=>!ruleProblem(r)); K.pick=null; G.toast((before-K.editing.rules.length)+'개를 뺐어요.'); renderEditor(); saveEditor(); }
  else if(a==='cancelE'){ K.saveTried=false; K.editing=null; K.pick=null; K.fromDoc=false; render(); }
  else if(a==='delL'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='정말 지우기'; setTimeout(()=>{ if(t.isConnected){ t.dataset.sure=''; t.textContent='이 점검표 지우기'; } },3000); return; } K.lists=K.lists.filter(l=>l.id!==K.editing.id); K.cur=K.lists[0]?K.lists[0].id:''; K.editing=null; saveLists(); render(); G.toast('점검표를 지웠어요.'); }
});
box.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='ckFile'){ const f=t.files[0]; t.value=''; if(f) addFile(f); }
  else if(t.id==='ckListFile'){ const f=t.files[0]; t.value=''; if(f) importLists(f); }
  else if(t.id==='ckScope'){ K.scope=t.value; K.corpus=null; DFCACHE.clear(); runMatch(); }
  else if(t.id==='ckList'){ K.cur=t.value; saveLists(); renderRules(); }
  else if(t.dataset && t.dataset.ck==='mask'){ K.showMask=t.checked; renderDoc(); }
  else if(t.dataset && t.dataset.e==='type'){ readEditor(); renderEditor(); }
  else if(t.dataset && t.dataset.gi!=null && K.gen && K.gen.cands && t.type==='checkbox'){ const o=K.gen.cands[+t.dataset.gi]; if(o){ o.on=t.checked; const nm=$('ckGName'); if(nm) K.gen.name=nm.value; renderGen(); } }
  else if(t.id==='ckGDocSel' && K.gen){ K.gen.doc=t.value; }
});
box.addEventListener('input',e=>{ const t=e.target; if(t.dataset && t.dataset.ck==='memo'){ const i=+t.closest('.cki').dataset.i; K.match[i].memo=t.value; } });
box.addEventListener('keydown',e=>{ if(e.key==='Enter'){ if(e.target.id==='ckQ'){ e.preventDefault(); box.querySelector('[data-ck="requery"]').click(); } if(e.target.id==='ckPQ'){ e.preventDefault(); readEditor(); renderEditor(); } if(e.target.id==='ckGKw'){ e.preventDefault(); genRun(); } } });
box.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ') && e.target.classList && e.target.classList.contains('ckdz')){ e.preventDefault(); $('ckFile').click(); } });

async function importLists(f){
  try{ const p=JSON.parse(await f.text()); if(!p||p.app!=='dodi-gyujeong-check'||!Array.isArray(p.lists)) throw 0;
    let n=0, cut=0;
    p.lists.forEach(l=>{ if(!l||typeof l.name!=='string'||!Array.isArray(l.rules)) return;
      const rules=l.rules.filter(r=>r&&TYPES[r.type]).map(r=>{ const o={type:r.type}; ['name','label','words','fmt','min','max','expr','tol','unit','mine','maxe','ex'].forEach(k=>{ if(r[k]!=null) o[k]=String(r[k]).slice(0,400); }); if(r.g&&typeof r.g==='object') o.g={doc:String(r.g.doc||'').slice(0,120),pg:String(r.g.pg||'').slice(0,40),t:String(r.g.t||'').slice(0,200),up:String(r.g.up||'').slice(0,200),x:String(r.g.x||'').slice(0,1200),q:r.g.q?String(r.g.q).slice(0,240):undefined,manual:r.g.manual?1:undefined}; if(o.fmt&&!FMTS[o.fmt]) o.fmt='dsp'; return o; });
      const ok=rules.filter(r=>!ruleProblem(r)); cut+=rules.length-ok.length;
      let name=l.name.slice(0,30); const year=String(l.year||'').replace(/\D/g,'').slice(0,4);
      if(K.lists.some(x=>x.name===name&&x.year===year)) name=name.slice(0,25)+' (받음)';
      const L={id:newId(),name,year,rules:ok,at:Date.now()}; K.lists.push(L); K.cur=L.id; n++; });
    if(!n) throw 0; saveLists(); K.tab='r'; render(); G.toast('점검표 '+n+'개를 가져왔어요.'+(cut?' 근거가 없거나 덜 채운 항목 '+cut+'개는 뺐어요.':''));
  }catch(e){ G.toast('규정줍줍 점검표 파일(점검표_….json)이 아니에요.'); }
}
function helpHTML(){
  return '<div class="ckhint" style="font-size:13px;color:#344054;line-height:1.65"><b style="color:#2e2870;font-size:14px">📝 서류 점검 사용법</b><ol style="padding-left:1.3em;margin:6px 0">'
   +'<li><b>규정집을 먼저 넣어요.</b> 처음 화면의 [📚 내 문서]에 전보 규정·다면평가 지침 같은 PDF를 넣어 둬요.</li>'
   +'<li><b>점검할 서류를 넣어요.</b> 한글(.hwp·.hwpx)·PDF·.docx·.txt 파일을 끌어다 놓거나 고르고, 글 붙여넣기도 돼요. 암호·배포용 한글 파일은 읽지 못해요.</li>'
   +'<li><b>📘 조항 맞대기</b>: 항목을 누르면 관련 조항이 펼쳐져요. [다른 후보]·[다시 찾기]로 맞는 조항을 고르고 ✔/✖와 메모를 남겨요.</li>'
   +'<li><b>🪄 규정에서 점검표 뽑기</b>: [✅ 점검표] 탭에서 누르면 넣어 둔 규정의 숫자 기준(이상·이하·만점), 꼭 낼 서류, 꼭 적을 칸, 금지 낱말, 합산 계산을 조·항·호·목 번호와 함께 후보로 보여 줘요. 표(배점표·가산점표)도 줄마다 읽고, 같은 기준은 하나로 합치고, "다만·제외" 단서는 그 항목에 붙여요. 확실한 것만 미리 체크돼 있으니 고르고 [점검표 만들기]를 누르세요.</li>'
   +'<li><b>✅ 점검표</b>: 문서 종류별로 한 번 만들어 두면 서류를 넣을 때마다 바로 검사해요. 점검 항목마다 <b>규정 근거 조항</b>을 연결해야 저장돼요. 해마다 [복사해 새 학년도용 만들기]로 고쳐 써요.</li>'
   +'<li><b>나눠 쓰기</b>: 점검표는 [⋯ → 내보내기] 파일로 다른 선생님께 줄 수 있어요(서류 내용은 들어가지 않아요).</li></ol>'
   +'<b style="color:#b42318">꼭 알아 두세요</b><ul style="padding-left:1.2em;margin:4px 0"><li>AI가 아니라 <b>규칙과 낱말</b>로 찾아요. 최종 판단은 <b>규정 원문</b>을 보고 선생님이 해요.</li><li>넣은 서류는 저장하지 않아요. 창을 닫거나 [✕]를 누르면 사라져요.</li><li>공용 PC에서는 개인정보가 든 서류를 넣지 마세요.</li></ul>'
   +'<div class="ckrow"><button class="b g s" type="button" data-ck="tab" data-t="'+(K.tab||'m')+'">돌아가기</button></div></div>';
}

/* =====================================================================
   [3단계 자리] AI 점검 — 지금은 꺼져 있음
   붙일 때: maskText()로 개인정보를 가린 글만 보냄. 키는 코드에 넣지 말고
   설정 창에서 이 컴퓨터에만 저장(규정줍줍 AI 한 줄 답의 localStorage 'gj.aiKey' 재사용 가능).
   CK_AI.run = async (maskedText, rules, clauses) => [{msg, ground}] 형태로 채우면
   점검표 화면에 [🤖 AI 점검] 단추를 붙일 수 있게 남겨 둠.
   ===================================================================== */
const CK_AI={ready:false,run:null};
const NAME_LABEL=/^(성명|이름|성 명|교사명|작성자|신청자|본인|대상자|학생명|학생)$/;
function maskText(s){
  return String(s||'')
    .replace(/\d{6}\s*-\s*[1-8]\d{6}/g,'######-#######')
    .replace(/\b01[016789][\s\-\.]?\d{3,4}[\s\-\.]?\d{4}\b/g,'010-****-****')
    .replace(/\b0\d{1,2}[\s\-\)]\d{3,4}[\s\-]\d{4}\b/g,'0**-****-****')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g,'****@****');
}
function maskLines(){
  const hide=new Map();
  K.fields.forEach(f=>{ const l=C(f.label); if((NAME_LABEL.test(f.label.replace(/\s/g,''))||/생년월일|주민|주소|연락처|휴대/.test(l)) && f.value) hide.set(f.value,'○○○'); });
  return K.doc.lines.map(l=>{ let s=maskText(l.s); hide.forEach((v,k)=>{ if(k.length>=2) s=s.split(k).join(v); }); return {s,pg:l.pg,cells:null}; });
}

/* ===== 밖에서 쓰는 문 ===== */
window.CK={open,close,isOpen:()=>!box.hidden,addFile,readLines:readAny,ai:CK_AI,
  /* 시험용 */ _t:{readAny,genRun,genMake,renderGen,rangeTxt,numU,render,startEdit,TEMPLATES,saveEditor,splitItems,extractFields,textLines,calc,findDates,FMTS,ruleProblem,runRule,loadDoc,K,maskText,unzip,readZipDoc,xmlLines,numOf,keywords}};
loadLists();
})();
