/* 뒤로가기(폰 뒤로 버튼·제스처, 컴 브라우저 뒤로)를 누르면 열린 창(일정 기록창·하루 페이지·대화상자·꿈송이 채팅)을 먼저 닫습니다.
   원리: 창이 하나라도 열리면 히스토리에 항목 1개를 쌓고, 뒤로가기가 오면 맨 위 창을 닫습니다. 창이 모두 닫히면 그 항목을 정리합니다. */
(() => {
  const stack = []; let has = false, skip = 0, timer = 0;
  const ensure = () => { if (stack.length && !has) { try { history.pushState({ tfov: 1 }, ''); has = true; } catch (e) { } } };
  const release = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (stack.length || !has) return;
      has = false;
      if (history.state && history.state.tfov) { skip++; history.back(); }
    }, 80);
  };
  const drop = l => { const i = stack.indexOf(l); if (i >= 0) stack.splice(i, 1); release(); };
  const add = l => { stack.push(l); clearTimeout(timer); ensure(); };

  const _sm = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    const d = this, was = d.open;
    _sm.apply(d, arguments);
    if (was) return;
    const l = { d };
    add(l);
    d.addEventListener('close', () => drop(l), { once: true });
  };

  // 꿈송이 채팅
  const chatLayer = { chat: true };
  const _oc = openChat; openChat = function () { _oc.apply(this, arguments); if (chatOpen && !stack.includes(chatLayer)) add(chatLayer); };
  const _rc = renderChat; renderChat = function () { const r = _rc.apply(this, arguments); if (!chatOpen && stack.includes(chatLayer)) drop(chatLayer); return r; };

  window.addEventListener('popstate', () => {
    if (skip > 0) { skip--; return; }
    if (!has) return;
    has = false;
    const top = stack[stack.length - 1];
    if (top) {
      if (top.chat) { chatOpen = false; renderChat(); }
      else if (top.d && top.d.open) top.d.close();
      else drop(top);
    }
    if (stack.length) ensure();
  });
})();
