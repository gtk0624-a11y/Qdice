/* 캘린더 위 검색창: 키워드를 치면 제목·구분·메모가 맞는 일정이 날짜순으로 쭉 나옵니다(앞으로 → 지난 일정) */
(() => {
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  function results(q) {
    const k = norm(q); if (!k) return '';
    const t = today(), seen = new Set(), hit = [];
    allEvents().forEach(e => {
      const it = e.id ? S.items.find(x => x.id === e.id) : null;
      if (!norm([e.t, e.kind, it && it.memo, e.date].join(' ')).includes(k)) return;
      const key = (e.id || e.note || '') + '|' + e.date + '|' + e.t; if (seen.has(key)) return; seen.add(key); hit.push({ e, it });
    });
    if (!hit.length) return `<p class="mu">「${esc(q)}」에 맞는 일정이 없습니다.</p>`;
    const row = ({ e, it }) => {
      const att = e.note ? `data-act="ncOpen" data-note="${e.note}"` : it ? `data-act="ncOpen" data-id="${it.id}"` : `data-act="ncOpen" data-d="${e.date}"`;
      const memo = it && it.memo ? String(it.memo).split('\n')[0].replace(/(?:https?:\/\/|www\.)\S+/g, '').trim() : '';
      return `<div class="ncrow cqrow ${e.date < t ? 'cqpast' : ''}" ${att} role="button" tabindex="0"><b>${esc(e.t || memo || '제목 없음')}</b><i style="background:${NC_COL(e.kind)}">${esc(e.kind)}</i><span class="mu">${esc(memo)}</span><span class="ncd">${md(e.date)} ${DOW[new Date(e.date + 'T00:00:00').getDay()]}${e.date >= t ? ' · ' + ddText(dd(e.date)) : ''}</span></div>`;
    };
    const up = hit.filter(x => x.e.date >= t).sort((a, b) => a.e.date.localeCompare(b.e.date)), past = hit.filter(x => x.e.date < t).sort((a, b) => b.e.date.localeCompare(a.e.date));
    return `<p class="mu"><b>${hit.length}건</b> 찾았습니다.</p>${up.length ? `<h3 class="h3">앞으로 (${up.length})</h3>${up.slice(0, 150).map(row).join('')}` : ''}${past.length ? `<h3 class="h3">지난 일정 (${past.length})</h3>${past.slice(0, 150).map(row).join('')}` : ''}`;
  }
  const _nm = ncMonth;
  ncMonth = function () {
    const q = UI.cq || '';
    return `<div class="cqbox"><input id="cqin" type="search" placeholder="🔎 일정 검색 (제목·구분·메모, 예: 회의, 연수, 시험)" value="${esc(q)}" aria-label="일정 검색" autocomplete="off"><button class="btn sm" data-act="cqClear" ${q ? '' : 'hidden'} id="cqx">지우기</button><button class="btn sm" data-act="clsTools" title="전광판 타이머·주사위·모둠 점수판">🏫 교실 도구</button></div><div id="cqres" class="cqres">${results(q)}</div>` + _nm.apply(this, arguments);
  };
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'cqin') return;
    UI.cq = e.target.value; const r = document.getElementById('cqres'), x = document.getElementById('cqx');
    if (r) r.innerHTML = results(UI.cq); if (x) x.hidden = !UI.cq;
  });
  Object.assign(A, { cqClear() { UI.cq = ''; const i = document.getElementById('cqin'); if (i) { i.value = ''; i.focus(); } const r = document.getElementById('cqres'), x = document.getElementById('cqx'); if (r) r.innerHTML = ''; if (x) x.hidden = true; } });
})();
