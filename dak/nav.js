/* 빠져나가기: 항상 보이는 '← 뒤로' 버튼. 폰의 뒤로 가기 버튼은 건드리지 않습니다. */
(function(){
 if(MODE==='teacher')return;
 const css=document.createElement('style');
 css.textContent=`#nav{position:fixed;z-index:8;display:none;gap:6px;white-space:nowrap}
 #nav button{font-size:14px;padding:8px 12px}
 body.nav-low #nav{left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom))}
 body.nav-low #modal{padding-bottom:66px}
 body.nav-top #nav{right:6px;top:132px;flex-direction:column;align-items:flex-end}`;
 document.head.appendChild(css);
 const bar=document.createElement('div');bar.id='nav';document.body.appendChild(bar);
 const open=()=>$('#modal').className==='on';
 const closable=()=>!phase().startsWith('ch');
 const close=()=>{modal('');try{chatOpen=false}catch(e){}};
 /* 확인창(confirm)이 막힌 앱이 있어서, 두 번 누르면 나가도록 했습니다 */
 let armedUntil=0,last='';
 const leave=()=>{if(Date.now()<armedUntil)return location.replace(location.pathname);armedUntil=Date.now()+3000;draw()};
 function draw(){
  if(!started){bar.style.display='none';return}
  const on=open(),ph=phase(),sure=Date.now()<armedUntil,canClose=on&&closable(),list=[];
  list.push([canClose?'close':'leave',sure&&!canClose?'한 번 더 누르면 나갑니다':'← 뒤로','w']);
  if(!on&&!ph.startsWith('ch')&&ph!=='lobby')list.push(['again','📄 다시 열기','']);
  if(MODE==='solo'&&canClose&&ph!=='end')list.push(['next','다음 ▶','r']);
  if(canClose)list.push(['leave',sure?'한 번 더!':'🏠 처음으로','w']);
  document.body.classList.toggle('nav-low',on);document.body.classList.toggle('nav-top',!on);
  bar.style.display='flex';
  const sig=JSON.stringify(list);if(sig===last)return;last=sig;
  bar.innerHTML=list.map(([k,t,c])=>`<button class="s ${c}" data-nav="${k}">${t}</button>`).join('');
  bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.nav;
   if(k==='close')close();else if(k==='again')intro();else if(k==='next'){close();next()}else return leave();draw()});
 }
 setInterval(draw,200);
})();
