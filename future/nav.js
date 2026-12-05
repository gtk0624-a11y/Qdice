/* 빠져나가기: 닫기 · 다시 열기 · 처음으로 · 혼자 하기 '다음' · 폰의 뒤로 가기 버튼 */
(function(){
 if(MODE==='teacher')return;
 const css=document.createElement('style');
 css.textContent=`#nav{position:fixed;z-index:8;display:none;gap:6px;white-space:nowrap}
 body.nav-low #nav{left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom))}
 body.nav-low #modal{padding-bottom:62px}
 body.nav-top #nav{right:6px;top:132px;flex-direction:column;align-items:flex-end}
`;
 document.head.appendChild(css);
 const bar=document.createElement('div');bar.id='nav';document.body.appendChild(bar);
 const open=()=>$('#modal').className==='on';
 const closable=()=>!phase().startsWith('ch');
 const close=()=>{modal('');try{chatOpen=false}catch(e){}};
 const home=()=>{if(confirm('처음 화면으로 나갈까요?'))location.href=location.pathname};
 let last='';
 function draw(){
  if(!started){bar.style.display='none';return}
  const on=open(),ph=phase(),list=[];
  if(on&&closable())list.push(['close','✕ 닫기','w']);
  if(!on&&!ph.startsWith('ch')&&ph!=='lobby')list.push(['again','📄 다시 열기','']);
  if(MODE==='solo'&&on&&closable()&&ph!=='end')list.push(['next','다음 ▶','r']);
  list.push(['home',on?'🏠 처음으로':'🏠','w']);
  document.body.classList.toggle('nav-low',on);document.body.classList.toggle('nav-top',!on);
  bar.style.display='flex';
  const sig=JSON.stringify(list);if(sig===last)return;last=sig;
  bar.innerHTML=list.map(([k,t,c])=>`<button class="s ${c}" data-nav="${k}">${t}</button>`).join('');
  bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.nav;
   if(k==='close')close();else if(k==='again')intro();else if(k==='next'){close();next()}else home();draw()});
 }
 setInterval(draw,200);
 /* 폰의 뒤로 가기: 창이 열려 있으면 닫고, 아니면 나갈지 묻습니다 */
 let armed=false;
 addEventListener('pointerdown',()=>{if(!armed&&started){armed=true;history.pushState({game:1},'')}},true);
 addEventListener('popstate',()=>{if(!armed)return;history.pushState({game:1},'');if(open()&&closable())close();else home()});
})();
