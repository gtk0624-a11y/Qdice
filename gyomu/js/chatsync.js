/* v209 꿈송이 대화 기록 동기화: 대화(CH)는 원래 이 기기 메모리에만 있어 폰·PC가 따로였습니다.
   마지막 40개를 S.chatLog(문자열 하나)에 담아 두면 비밀번호 연동(pwsync.js)이 다른 기기로 함께 옮깁니다. 충돌하면 서버 쪽이 이깁니다.
   제안 카드(act)·큰 첨부는 옮기지 않고 글만 옮깁니다. 비서 열쇠·모델은 pwsync.js의 payload()가 따로 실어 나릅니다. */
(function () {
  let seen = '';
  function pack() { return CH.slice(1).filter(m => m && (m.text || (m.blocks && m.blocks.length))).slice(-40).map(m => { const o = { role: m.role, text: String(m.text || '').slice(0, 3000) }; if (m.q) o.q = String(m.q).slice(0, 300); if (m.blocks && m.blocks.length) o.blocks = m.blocks.slice(0, 4).map(b => ({ src: b.src, text: String(b.text || '').slice(0, 400), ref: b.ref })); if (m.act) o.text = (o.text || '꿈송이 제안') + ' (다른 기기에서 만든 제안 — 적용은 그 기기에서)'; return o; }); }
  function pull() { const s = S.chatLog || ''; if (!s || s === seen) return; try { const a = JSON.parse(s); if (Array.isArray(a)) { CH.length = 1; a.forEach(m => CH.push(Object.assign({ blocks: [] }, m))); seen = s; } } catch (e) { } }
  function push() { const a = pack(); if (!a.length) return; const s = JSON.stringify(a); if (s !== seen) { seen = s; S.chatLog = s; save(); } }
  const o = renderChat; renderChat = function () { pull(); const r = o.apply(this, arguments); push(); if (!localStorage.getItem('tf.claudeKey') && window.tfKeyFetch) window.tfKeyFetch().then(ok => { if (ok) renderChat(); }); return r; };
  setInterval(() => { if (typeof chatOpen !== 'undefined' && chatOpen && !busy && S.chatLog && S.chatLog !== seen) renderChat(); }, 3000);
})();
