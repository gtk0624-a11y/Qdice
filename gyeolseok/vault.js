/* 금고: 모든 기록을 AES-256-GCM으로 잠가 이 기기(IndexedDB)에만 저장한다.
   비밀번호 → PBKDF2 → 자물쇠 열쇠 → (금고 열쇠를 품). 비밀번호 자체는 어디에도 저장하지 않는다. */
const Vault=(()=>{
'use strict';
const DB='dodi-gyeolseok',ITER=600000,te=new TextEncoder(),td=new TextDecoder();
let key=null,mem=null;                       // key: 열려 있는 동안만 메모리에 있음 / mem: 예시판(저장 안 함)
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=u=>{let s='';u=new Uint8Array(u);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let dbp;
const db=()=>dbp||(dbp=new Promise((ok,no)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>{dbp=null;no(q.error)}}));
const tx=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
const raw={get:k=>tx('readonly',s=>s.get(k)),put:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k)),keys:()=>tx('readonly',s=>s.getAllKeys()),clear:()=>tx('readwrite',s=>s.clear())};
const lockKey=async(pw,salt,iter)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},await crypto.subtle.importKey('raw',te.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const wrap=async(dek,pw)=>{const salt=rnd(16),iv=rnd(12);return{salt,iv,iter:ITER,ct:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await lockKey(pw,salt,ITER),dek))}};
const unwrap=async(w,pw)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:w.iv},await lockKey(pw,w.salt,w.iter),w.ct));
const imp=d=>crypto.subtle.importKey('raw',d,'AES-GCM',false,['encrypt','decrypt']);
const seal=async(k,name,bytes)=>{const iv=rnd(12);return{iv,ct:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(name)},k,bytes))}};
const open=async(k,name,o)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.iv,additionalData:te.encode(name)},k,o.ct));
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>[...rnd(20)].map((b,i)=>(i&&i%4===0?'-':'')+ABC[b%32]).join('');
const normCode=s=>'R:'+s.toUpperCase().replace(/[^A-Z0-9]/g,'');
const need=()=>{if(!key&&!mem)throw new Error('locked');return key};
// 비밀번호 또는 복구 코드로 열기
const tryOpen=async(m,secret)=>{try{return await unwrap(m.pw,secret)}catch(e){}try{return await unwrap(m.rc,normCode(secret))}catch(e){return null}};
return{
 exists:async()=>!!(await raw.get('meta')),
 isOpen:()=>!!(key||mem),isDemo:()=>!!mem,
 demo(){mem=new Map();key=null},
 async create(pw){const dek=rnd(32),code=newCode();await raw.clear();await raw.put('meta',{v:1,pw:await wrap(dek,pw),rc:await wrap(dek,normCode(code)),fail:0,until:0});key=await imp(dek);dek.fill(0);return code},
 async unlock(secret){const m=await raw.get('meta'),now=Date.now();if(m.until>now)return{wait:Math.ceil((m.until-now)/1000)};
  const d=await tryOpen(m,secret);
  if(!d){m.fail++;m.until=m.fail>=5?now+Math.min(30*2**(m.fail-5),3600)*1000:0;await raw.put('meta',m);return{ok:false,fail:m.fail,wait:m.until?Math.ceil((m.until-now)/1000):0}}
  if(m.fail){m.fail=0;m.until=0;await raw.put('meta',m)}
  let byCode=true;if(!/^[A-Za-z0-9]{4}(-?[A-Za-z0-9]{4}){4}$/.test(secret.trim()))byCode=false;else try{await unwrap(m.pw,secret);byCode=false}catch(e){}
  key=await imp(d);d.fill(0);return{ok:true,byCode}},
 lock(){key=null;mem=null},
 async changePw(cur,next){const m=await raw.get('meta'),d=await tryOpen(m,cur);if(!d)return null;const code=newCode();m.pw=await wrap(d,next);m.rc=await wrap(d,normCode(code));await raw.put('meta',m);d.fill(0);return code},
 async put(name,obj){return this.putBytes(name,te.encode(JSON.stringify(obj)))},
 async get(name){const b=await this.getBytes(name);return b&&JSON.parse(td.decode(b))},
 async putBytes(name,b){const k=need();if(mem){mem.set(name,b);return}const o=await seal(k,name,b);if(key!==k)throw new Error('locked');await raw.put(name,o)},
 async getBytes(name){const k=need();if(mem)return mem.get(name)||null;const o=await raw.get(name);return o?open(k,name,o):null},
 async del(name){need();if(mem)mem.delete(name);else await raw.del(name)},
 async keys(p){need();return(mem?[...mem.keys()]:await raw.keys()).filter(k=>k!=='meta'&&k.startsWith(p))},
 wipe:async()=>{key=null;mem=null;await raw.clear()},
 // 옮기기 파일: 잠긴 상태 그대로 담는다. 파일만 주워서는 열 수 없다.
 async pack(){need();if(mem)throw new Error('demo');const m=await raw.get('meta'),W=w=>({salt:b64(w.salt),iv:b64(w.iv),iter:w.iter,ct:b64(w.ct)});
  const parts=[JSON.stringify({app:'gyeolseok',v:1,pw:W(m.pw),rc:W(m.rc)})];
  for(const k of await raw.keys()){if(k==='meta'||k==='draft')continue;const o=await raw.get(k);if(o)parts.push('\n'+JSON.stringify([k,b64(o.iv),b64(o.ct)]))}
  return new Blob(parts,{type:'text/plain'})},
 async readPack(file,secret){let L;const bad=()=>{throw new Error('format')};
  try{L=(await file.text()).split('\n');const h=JSON.parse(L[0]);if(h.app!=='gyeolseok')bad();const U=w=>({salt:un64(w.salt),iv:un64(w.iv),iter:Math.min(+w.iter||ITER,5e6),ct:un64(w.ct)});L.h={pw:U(h.pw),rc:U(h.rc)}}catch(e){bad()}
  const d=await tryOpen(L.h,secret);if(!d)return null;const k=await imp(d);d.fill(0);
  return{meta:L.h,k,names:L.slice(1).filter(Boolean).map(s=>{const a=JSON.parse(s);return{name:a[0],iv:un64(a[1]),ct:un64(a[2])}}),bytes(o){return open(k,o.name,o)},async json(o){return JSON.parse(td.decode(await open(k,o.name,o)))}}},
 // 새 기기: 파일을 그대로 금고로 삼는다(비밀번호도 같아짐)
 async install(p){for(const o of p.names)await p.bytes(o);await raw.clear();for(const o of p.names)await raw.put(o.name,{iv:o.iv,ct:o.ct});await raw.put('meta',{v:1,pw:p.meta.pw,rc:p.meta.rc,fail:0,until:0});key=p.k}
}})();
