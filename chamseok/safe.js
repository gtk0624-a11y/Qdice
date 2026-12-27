/* 참석줍줍 · 여는 비밀번호와 자동 잠금
   보관함 열쇠와 담임 링크를 비밀번호로 잠가 `chamseok.lock`에 둡니다. 비밀번호는 어디에도 저장하지 않습니다.
   잠근 글의 모양: 소금.첨자.암호문 (PBKDF2 60만 번 + AES-GCM). 다른 기기 링크(#k=)도 같은 모양입니다. */
const SAFE = (() => {
  const LK = 'chamseok.lock', IDLE = 10 * 60 * 1000; let key = null, salt = '', last = Date.now(), timer = 0;
  const mk = async (pw, s) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(s), iterations: 600000 }, await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const enc = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)); return salt + '.' + b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))); };
  const dec = async (k, s) => { const [, iv, d] = s.split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(iv) }, k, un64(d)))); };
  const locked = () => LS.get(LK, null);
  async function keep(o) { if (!key) return false; const s = await enc(o); localStorage.setItem(LK, JSON.stringify(s)); LS.del('chamseok.box'); LS.del('chamseok.cls'); return true; }
  /* 비밀번호 화면. mode: new(처음 정하기) | open(열기) | link(다른 기기 링크 열기) */
  function gate(mode, blob) {
    const app = $('#app'), isNew = mode === 'new', T = { new: '여는 비밀번호를 정해 주세요', open: '비밀번호를 넣어 주세요', link: '행사 목록을 이 기기에서 엽니다' }[mode];
    app.innerHTML = `<div class="wrap p"><form class="card gate" id="gate"><h2>${T}</h2><p class="mu">${isNew ? '명단과 서명을 다른 사람이 이 컴퓨터에서 열어 보지 못하게 합니다. 10분 동안 쓰지 않으면 저절로 잠깁니다.' : mode === 'link' ? '이 링크를 만들 때 쓰던 비밀번호를 넣어 주세요.' : '개인정보가 있어 잠가 두었습니다.'}</p>
      <input type="text" name="username" autocomplete="username" value="참석줍줍" hidden><label class="f">비밀번호<input type="password" id="pw" autocomplete="${isNew ? 'new-password' : 'current-password'}" maxlength="60" autofocus></label>${isNew ? '<label class="f" style="margin-top:10px">한 번 더<input type="password" id="pw2" autocomplete="new-password" maxlength="60"></label><p class="mu sm" style="margin-top:8px">8자 이상으로 정해 주세요. 서버에도 저장하지 않아 대신 찾아 드릴 수 없습니다.</p>' : ''}
      <p class="note r" id="ge" role="alert" hidden></p><button class="btn red big wide" id="gb">${isNew ? '이 비밀번호로 정하기' : '열기'}</button>${mode === 'open' ? '<p style="margin:14px 0 0"><button type="button" class="btn s" id="gx">비밀번호를 잊었어요</button></p>' : ''}</form>${FOOT}</div>`; $('#pw').focus();
    return new Promise(ok => {
      let n = 0; const bad = m => { const e = $('#ge'); e.textContent = m; e.hidden = false; $('#gb').disabled = false; };
      $('#gate').onsubmit = async e => {
        e.preventDefault(); const pw = $('#pw').value; if (isNew) { if (pw.length < 8) return bad('8자 이상으로 정해 주세요.'); if (/^(.)\1+$/.test(pw) || '01234567890123456789'.includes(pw)) return bad('너무 쉬운 비밀번호입니다. 다른 것으로 정해 주세요.'); if (pw !== $('#pw2').value) return bad('두 비밀번호가 다릅니다.'); }
        $('#gb').disabled = true;
        if (isNew) { salt = b64(crypto.getRandomValues(new Uint8Array(16))); key = await mk(pw, salt); watch(); return ok({ pw }); }
        if (n > 2) await new Promise(r => setTimeout(r, Math.min(30, 2 ** (n - 2)) * 1000));
        try { const s = blob.split('.')[0], k = await mk(pw, s), v = await dec(k, blob); if (mode === 'open' || !key) { key = k; salt = s; } watch(); ok({ pw, v }); } catch (x) { n++; bad('비밀번호가 맞지 않습니다.'); $('#pw').select(); }
      };
      const x = $('#gx'); if (x) x.onclick = async () => { if (await ask('이 기기의 잠금을 지울까요?', '이 기기에서 여는 열쇠만 지워지고 서버 자료는 그대로입니다. 담당 선생님은 보관해 둔 비상 열쇠로, 담임 선생님은 담당 선생님께 받은 링크로 다시 열 수 있습니다. 비상 열쇠가 없으면 지금 자료는 다시 열 수 없습니다.', '잠금 지우기', 1)) { LS.del(LK); ok(null); } };
    });
  }
  const tryPw = async (pw, blob) => { try { return await dec(await mk(pw, blob.split('.')[0]), blob); } catch (e) { return null; } };
  function watch() {
    if (timer) return; last = Date.now(); const on = () => { last = Date.now(); }; ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focus'].forEach(t => addEventListener(t, e => { if (e.type !== 'focus') on(); }, { passive: true, capture: true }));
    const chk = () => { if (Date.now() - last > IDLE) now(); }; timer = setInterval(chk, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) chk(); });
  }
  let before = async () => { }, going = false;
  async function now() { if (going) return; going = true; $('#app').innerHTML = ''; $$('dialog').forEach(d => d.remove()); try { await Promise.race([before(), new Promise(r => setTimeout(r, 4000))]); } catch (e) { } location.replace(location.pathname + location.search); location.reload(); }
  const read = s => dec(key, s).catch(() => null);
  return { locked, read, gate, keep, enc, tryPw, now, touch: () => { last = Date.now(); }, get on() { return !!key; }, set before(f) { before = f; } };
})();
