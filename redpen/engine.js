/* 도디쌤의 공문서 바로쓰기 검사기 — 검사 엔진
   기준: 행정업무운영 편람(행정안전부), 「행정 효율과 협업 촉진에 관한 규정」 시행규칙,
         국립국어원 「한눈에 알아보는 공공언어 바로 쓰기」·한글 맞춤법
   모든 검사는 이 기기 안에서만 돌아갑니다. */
(function (root) {
  'use strict';
  const WD = '일월화수목금토';
  const HSEQ = '가나다라마바사아자차카타파하거너더러머버서어저처커터퍼허';
  const NB = '(?<![가-힣])';
  const SRC_P = '행정업무운영 편람';
  const SRC_L = '공공언어 바로 쓰기(국립국어원)';
  const SRC_S = '한글 맞춤법';

  const jong = c => { if (!c) return -1; const k = c.charCodeAt(0) - 0xAC00; return (k < 0 || k > 11171) ? -1 : k % 28; };
  const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  /* ---------- 금액 한글 ---------- */
  function toHangul(num) {
    num = Math.floor(Number(num));
    if (!isFinite(num) || num < 0) return '';
    if (num === 0) return '영';
    const d = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    const s = ['', '십', '백', '천'];
    const big = ['', '만', '억', '조', '경'];
    let out = '', i = 0;
    while (num > 0) {
      const part = num % 10000;
      if (part) {
        let p = '';
        const ds = String(part).padStart(4, '0');
        for (let k = 0; k < 4; k++) {
          const v = +ds[k];
          if (v) p += d[v] + s[3 - k];
        }
        out = p + big[i] + out;
      }
      num = Math.floor(num / 10000); i++;
    }
    return out;
  }
  function moneyFull(n) { return `금${commas(n)}원(금${toHangul(n)}원)`; }
  function normHan(h) {
    h = h.replace(/\s/g, '').replace(/^금/, '').replace(/원$/, '').replace(/일(?=[십백천])/g, '');
    if (/^[만억조]/.test(h)) h = '일' + h;
    return h;
  }
  function parseKoMoney(str) {
    const mult = { '조': 1e12, '억': 1e8, '천만': 1e7, '백만': 1e6, '십만': 1e5, '만': 1e4, '천': 1e3, '백': 100 };
    let total = 0, m; const re = /(\d[\d,]*)\s*(조|억|천만|백만|십만|만|천|백)?/g;
    while ((m = re.exec(str))) {
      const n = +m[1].replace(/,/g, '');
      if (!m[2]) { total += n; continue; }
      // "1억 2천만"처럼 큰 단위 안의 작은 단위
      total += n * mult[m[2]];
    }
    return total;
  }
  function parseAmount(str) {
    str = String(str || '').replace(/\s/g, '').replace(/원$/, '').replace(/^금/, '');
    if (!str) return NaN;
    if (/[조억만천백]/.test(str)) return parseKoMoney(str);
    const n = +str.replace(/,/g, '');
    return isFinite(n) ? n : NaN;
  }

  /* ---------- 날짜 ---------- */
  const daysIn = (y, m) => new Date(y, m, 0).getDate();
  const wdOf = (y, m, d) => WD[new Date(y, m - 1, d).getDay()];
  function fmtDate(y, m, d, wd) { return `${y}. ${m}. ${d}.` + (wd ? `(${wdOf(y, m, d)})` : ''); }

  /* ---------- 쉬운 말·맞춤법 사전 ---------- */
  // [정규식 원문, 바꿀 말(문자열 또는 null), 설명, 출처, 분류]
  const EASY = [
    [NB + '금번(?=[\\s가-힣]|$)', '이번', '‘금번’은 ‘이번’으로 써요.'],
    [NB + '금회(?=[\\s가-힣]|$)', '이번', '‘금회’는 ‘이번’으로 써요.'],
    [NB + '금일(?=[\\s,.을은이까부중자]|$)', '오늘', '‘금일’은 ‘오늘’로 써요.'],
    [NB + '명일(?=[\\s,.을은이까부]|$)', '내일', '‘명일’은 ‘내일’로 써요.'],
    [NB + '작일(?=[\\s,.을은이까부]|$)', '어제', '‘작일’은 ‘어제’로 써요.'],
    [NB + '익일(?=[\\s,.을은이까부]|$)', '다음 날', '‘익일’은 ‘다음 날’로 써요.'],
    [NB + '익월(?=[\\s,.을은이까부]|$)', '다음 달', '‘익월’은 ‘다음 달’로 써요.'],
    [NB + '익년(?=[\\s,.을은이까부도]|$)', '다음 해', '‘익년’은 ‘다음 해’로 써요.'],
    [NB + '차기(?=\\s)', '다음', '‘차기’는 ‘다음’으로 써요.'],
    [NB + '상기(?=\\s(?:내용|사항|일정|계획|학생|교원|문서|공문|기간|행사|건|와|과)|의\\s)', '위', '‘상기’는 ‘위’로 써요.'],
    [NB + '하기(와 같이|의 내용|의 사항)', m => '다음' + m[1].replace(/^와/, '과'), '‘하기와 같이’는 ‘다음과 같이’로 써요.'],
    [NB + '동 (?=(?:계획|사업|기간|행사|건|문서|공문|규정|위원회|회의|학생|교원|기관|사항|연수|대회)(?![가-힣]{3}))', '이 ', '앞에서 말한 것을 가리키는 ‘동’은 ‘이’로 써요.'],
    [NB + '기 (?=(?:제출|시행|통보|안내|보고|발송|배부|송부|지급|실시)(?:한|된|하))', '이미 ', '‘기 제출한’은 ‘이미 제출한’으로 써요.'],
    [NB + '기히(?![가-힣])', '이미', '‘기히’는 ‘이미’로 써요.'],
    ['득하여', '받아', '‘득하여’는 ‘받아’로 써요.'],
    ['득한 후', '받은 후', '‘득한 후’는 ‘받은 후’로 써요.'],
    ['득한', '받은', '‘득한’은 ‘받은’으로 써요.'],
    ['득하기', '받기', '‘득하기’는 ‘받기’로 써요.'],
    ['득해야', '받아야', '‘득해야’는 ‘받아야’로 써요.'],
    ['시건장치', '잠금장치', '‘시건장치’는 ‘잠금장치’로 써요.'],
    ['송부하오니', '보내 드리니', '‘송부’는 ‘보냄’으로 써요.'],
    ['송부합니다', '보냅니다', '‘송부’는 ‘보냄’으로 써요.'],
    ['송부하여 주시기', '보내 주시기', '‘송부’는 ‘보냄’으로 써요.'],
    ['송부하시기 바랍니다', '보내 주시기 바랍니다', '‘송부’는 ‘보냄’으로 써요.'],
    ['송부 바랍니다', '보내 주시기 바랍니다', '‘송부’는 ‘보냄’으로 써요.'],
    ['구비하여', '갖추어', '‘구비하여’는 ‘갖추어’로 써요.'],
    ['구비 서류', '갖출 서류', '‘구비 서류’는 ‘갖출 서류’로 써요.'],
    [NB + '제반(?=\\s)', '여러', '‘제반’은 ‘여러’로 써요.'],
    [NB + '당해 (?=연도|학년도|학기|학교|기관|학생)', '해당 ', '‘당해’는 ‘해당’으로 써요.'],
    ['에 의거하여', '에 따라', '‘의거하여’는 ‘따라’로 써요.'],
    ['에 의거,', '에 따라', '‘의거’는 ‘따라’로 써요.'],
    ['에 의거한', '에 따른', '‘의거한’은 ‘따른’으로 써요.'],
    ['에 의거', '에 따라', '‘의거’는 ‘따라’로 써요.'],
    ['에 있어서', '에서', '‘~에 있어서’는 ‘~에서’로 써요.'],
    [NB + '필히(?![가-힣])', '반드시', '‘필히’는 ‘반드시’로 써요.'],
    [NB + '시달(?=하|된|합|함)', '전달', '‘시달’은 ‘전달’로 써요.'],
    ['별첨과 같이', '붙임과 같이', '공문서는 ‘별첨’ 대신 ‘붙임’을 써요.', SRC_P],
    ['첨부와 같이', '붙임과 같이', '공문서는 ‘첨부’ 대신 ‘붙임’을 써요.', SRC_P],
    ['감안하여', '고려하여', '‘감안’은 ‘고려’로 써요.'],
    [NB + '지득(?=한|하|된)', '알게', '‘지득한’은 ‘알게 된’으로 써요.', SRC_L, null],
    ['적의 조치', '알맞게 조치', '‘적의’는 ‘알맞게’로 써요.'],
    [NB + '미연에', '미리', '‘미연에’는 ‘미리’로 써요.'],
    ['사료됩니다', '생각합니다', '‘사료됩니다’는 ‘생각합니다’로 써요.'],
    ['사료됨', '생각함', '‘사료됨’은 ‘생각함’으로 써요.'],
    ['의 일환으로', '의 하나로', '‘일환으로’는 ‘하나로’로 써요.'],
    ['수범사례', '모범 사례', '‘수범사례’는 ‘모범 사례’로 써요.'],
    [NB + '불요(?![가-힣])', '필요 없음', '‘불요’는 ‘필요 없음’으로 써요.'],
    [NB + '내교(?=하|시|를|$|\\s)', '학교 방문', '‘내교’는 ‘학교 방문’으로 써요.'],
    [NB + '내방(?=하|객|시|을|$|\\s)', '방문', '‘내방’은 ‘방문’으로 써요.'],
    [NB + '상이한', '다른', '‘상이한’은 ‘다른’으로 써요.'],
    [NB + '소정의', '정해진', '‘소정의’는 ‘정해진’으로 써요.'],
    [NB + '여하한', '어떠한', '‘여하한’은 ‘어떠한’으로 써요.'],
    [NB + '공히(?![가-힣])', '모두', '‘공히’는 ‘모두’로 써요.'],
    ['만전을 기하여 주시기', '빈틈없이 준비해 주시기', '‘만전을 기하다’는 ‘빈틈없이 준비하다’로 써요.'],
    ['만전을 기하시기', '빈틈없이 준비하시기', '‘만전을 기하다’는 ‘빈틈없이 준비하다’로 써요.'],
    ['철저를 기하여 주시기', '철저히 해 주시기', '‘철저를 기하다’는 ‘철저히 하다’로 써요.'],
    ['철저를 기하시기', '철저히 하시기', '‘철저를 기하다’는 ‘철저히 하다’로 써요.'],
    ['철저를 기하', '철저히 하', '‘철저를 기하다’는 ‘철저히 하다’로 써요.'],
    [NB + '엄금(?![가-힣])', '금지', '‘엄금’은 ‘금지’로 써요.'],
    ['([가-힣]+) 요망(\\.?)(?=\\s|$)', m => m[1] + ' 바랍니다' + m[2], '‘요망’은 ‘바랍니다’로 써요.'],
    [NB + '([가-힣]{2,})할 것(\\.)(?=\\s|$)', m => m[1] + '하시기 바랍니다' + m[2], '명령하는 ‘~할 것.’보다 ‘~하시기 바랍니다.’가 부드러워요.'],
    // 외래어
    ['매뉴얼', '지침서', '‘매뉴얼’은 ‘지침서’나 ‘설명서’로 써요.'],
    ['가이드라인', '지침', '‘가이드라인’은 ‘지침’으로 써요.'],
    ['가이드북', '안내서', '‘가이드북’은 ‘안내서’로 써요.'],
    ['로드맵', '단계별 계획', '‘로드맵’은 ‘단계별 계획’으로 써요.'],
    ['인프라', '기반 시설', '‘인프라’는 ‘기반 시설’로 써요.'],
    ['워크숍', '연수회', '‘워크숍’은 ‘연수회’나 ‘공동 연수’로 써요.'],
    ['워크샵', '연수회', '‘워크샵’은 ‘연수회’로 써요(표기도 ‘워크숍’이 맞아요).'],
    ['컨설팅', '자문', '‘컨설팅’은 ‘자문’으로 써요.'],
    ['홈페이지', '누리집', '‘홈페이지’는 ‘누리집’으로 써요.'],
    ['스케줄', '일정', '‘스케줄’은 ‘일정’으로 써요.'],
    ['피드백', '의견', '‘피드백’은 ‘의견’이나 ‘반응’으로 써요.'],
    ['모니터링', '점검', '‘모니터링’은 ‘점검’으로 써요.'],
    ['벤치마킹', '우수 사례 견학', '‘벤치마킹’은 ‘우수 사례 견학’으로 써요.'],
    ['프로세스', '절차', '‘프로세스’는 ‘절차’로 써요.'],
    ['체크리스트', '점검표', '‘체크리스트’는 ‘점검표’로 써요.'],
    ['마스터플랜', '종합 계획', '‘마스터플랜’은 ‘종합 계획’으로 써요.'],
    ['핫라인', '직통 전화', '‘핫라인’은 ‘직통 전화’로 써요.'],
    ['오리엔테이션', '예비 교육', '‘오리엔테이션’은 ‘예비 교육’이나 ‘안내’로 써요.'],
    ['리플릿', '안내지', '‘리플릿’은 ‘안내지’로 써요.'],
    ['리플렛', '안내지', '‘리플렛’은 ‘안내지’로 써요.'],
    ['팸플릿', '안내 책자', '‘팸플릿’은 ‘안내 책자’로 써요.'],
    ['팜플렛', '안내 책자', '‘팜플렛’은 ‘안내 책자’로 써요.'],
    ['인센티브', '유인책', '‘인센티브’는 ‘유인책’이나 ‘성과급’으로 써요.'],
    ['태스크포스', '전담 조직', '‘태스크포스’는 ‘전담 조직’으로 써요.'],
    [NB + 'TF ?팀', '전담팀', '‘TF팀’은 ‘전담팀’으로 써요.'],
    ['노하우', '비법', '‘노하우’는 ‘비법’으로 써요.'],
    ['데드라인', '마감', '‘데드라인’은 ‘마감’으로 써요.'],
    ['원스톱', '한자리', '‘원스톱’은 ‘한자리’로 써요.'],
    ['브리핑', '보고', '‘브리핑’은 ‘보고’로 써요.'],
    ['업로드', '올리기', '‘업로드’는 ‘올리기’로 써요.', SRC_L, null],
    ['다운로드', '내려받기', '‘다운로드’는 ‘내려받기’로 써요.', SRC_L, null],
    ['서포터즈', '지원단', '‘서포터즈’는 ‘지원단’으로 써요.'],
    ['드레스코드', '복장 규정', '‘드레스코드’는 ‘복장 규정’으로 써요.'],
    ['스태프', '진행 요원', '‘스태프’는 ‘진행 요원’으로 써요.'],
    // 차별·권위적 표현
    ['학부형', '학부모', '‘학부형’은 ‘학부모’로 써요.'],
    ['결손 ?가정', '한부모 가정', '‘결손 가정’은 차별 표현이에요.'],
    ['장애우', '장애인', '‘장애우’보다 ‘장애인’이 바른 표현이에요.'],
    ['정상인', '비장애인', '장애인과 견줄 때는 ‘비장애인’으로 써요.'],
    ['살색', '살구색', '‘살색’은 ‘살구색’으로 써요.'],
    ['유모차', '유아차', '‘유모차’는 ‘유아차’로 써요.'],
    ['자매결연', '상호 교류', '‘자매결연’은 ‘상호 교류’로 써요.']
  ].map(e => ({ re: new RegExp(e[0], 'g'), fix: e[1], msg: e[2], src: e[3] || SRC_L, cat: '쉬운 말' }));

  const SPELL = [
    ['몇일', '며칠', '‘몇일’은 ‘며칠’이 맞아요.'],
    ['금새', '금세', '‘금새’는 ‘금세’가 맞아요.'],
    ['역활', '역할', '‘역활’은 ‘역할’이 맞아요.'],
    ['오랫만', '오랜만', '‘오랫만’은 ‘오랜만’이 맞아요.'],
    ['제작년', '재작년', '‘제작년’은 ‘재작년’이 맞아요.'],
    ['(있|없|았|었|였|겠)슴(?=[\\s.,)]|$)', m => m[1] + '음', '‘-슴’은 ‘-음’이 맞아요(있음·없음).'],
    ['(있|없|했|였|겠)읍니다', m => m[1] + '습니다', '‘-읍니다’는 ‘-습니다’가 맞아요.'],
    ['할께요', '할게요', '‘-ㄹ께요’는 ‘-ㄹ게요’가 맞아요.'],
    ['드릴께요', '드릴게요', '‘-ㄹ께요’는 ‘-ㄹ게요’가 맞아요.'],
    ['할려고', '하려고', '‘할려고’는 ‘하려고’가 맞아요.'],
    ['삼가해', '삼가', '‘삼가하다’는 ‘삼가다’가 맞아요(삼가 주시기).'],
    ['구지', '굳이', '‘구지’는 ‘굳이’가 맞아요.'],
    ['희안', '희한', '‘희안’은 ‘희한’이 맞아요.'],
    ['일일히', '일일이', '‘일일히’는 ‘일일이’가 맞아요.'],
    ['깨끗히', '깨끗이', '‘깨끗히’는 ‘깨끗이’가 맞아요.'],
    ['틈틈히', '틈틈이', '‘틈틈히’는 ‘틈틈이’가 맞아요.'],
    ['곰곰히', '곰곰이', '‘곰곰히’는 ‘곰곰이’가 맞아요.'],
    ['번번히', '번번이', '‘번번히’는 ‘번번이’가 맞아요.'],
    ['꼼꼼이', '꼼꼼히', '‘꼼꼼이’는 ‘꼼꼼히’가 맞아요.'],
    ['익숙치', '익숙지', '‘익숙치’는 ‘익숙지’가 맞아요.'],
    ['넉넉치', '넉넉지', '‘넉넉치’는 ‘넉넉지’가 맞아요.'],
    ['서슴치', '서슴지', '‘서슴치’는 ‘서슴지’가 맞아요.'],
    ['생각컨대', '생각건대', '‘생각컨대’는 ‘생각건대’가 맞아요.'],
    ['하므로써', '함으로써', '‘-므로써’는 ‘-ㅁ으로써’가 맞아요.'],
    ['되어집니다', '됩니다', '‘되어지다’는 겹친 피동이라 ‘되다’로 써요.'],
    ['되어지는', '되는', '‘되어지다’는 겹친 피동이라 ‘되다’로 써요.'],
    ['보여집니다', '보입니다', '‘보여지다’는 겹친 피동이라 ‘보이다’로 써요.'],
    ['생각되어집니다', '생각됩니다', '겹친 피동이에요.'],
    ['결제(?=\\s*(?:를|가)?\\s*(?:받|올리|요청|라인|권자|과정))', '결재', '문서를 승인받는 것은 ‘결재’예요(‘결제’는 돈을 치르는 것).'],
    ['웬지', '왠지', '‘웬지’는 ‘왠지’가 맞아요.'],
    ['어떻해', '어떡해', '‘어떻해’는 ‘어떡해’가 맞아요.'],
    ['설겆이', '설거지', '‘설겆이’는 ‘설거지’가 맞아요.'],
    ['([가-힣])(율|률)(?![가-힣]*[가-힣]{0}[다])', null, '']
  ].map(e => ({ re: new RegExp(e[0], 'g'), fix: e[1], msg: e[2], src: SRC_S, cat: '맞춤법' }))
    .filter(e => e.msg); // 율/률은 아래에서 따로

  /* 의존 명사 띄어쓰기 */
  const DEP = [
    ['(제출|신청|참석|방문|접수|발생|이용|위반|필요|변경|작성|시행|도착|출발|입실|퇴실|결석|지각|조퇴|완료|확인|요청|응시|수정|유고|등교|하교|귀가|이동|분실|사용|미제출|미참석|불참|비상|수업|점검|출장|확진)(시)(?=[\\s,.)에의는]|$)', '’시‘(時)는 앞말과 띄어 써요.'],
    ['(회의|수업|방학|근무|진행|검토|운영|출장|연수|교육|시험|학기|재학|공사|점검|기간|이번 주|이번 달|금주|금월|오늘|내일|업무|상담|통화|외출|휴가|조사)(중)(?=[\\s,.)에의인이]|$)', '‘중’은 앞말과 띄어 써요.'],
    ['(기간|기한|학교|시간|범위|예산|교실|정원|구역|당일|당월|금주|이번 주|부서|학년|학급|교내외|1주일|일주일)(내)(?=[\\s,.)에의로]|$)', '‘내’(內)는 앞말과 띄어 써요.'],
    ['(학생|교사|교원|학교|기관|부서|학년|교과|지역|상호|학부모|교직원|가족|친구|동료|남녀|세대|국가)(간)(?=[\\s,.)에의의]|$)', '‘간’(사이)은 앞말과 띄어 써요.'],
    ['(종료|완료|제출|도착|확인|수업|회의|퇴근|출근|방과|식사|점심|연수|행사|검토|결재|귀가|등교|하교|시험|접수|발표|협의|상담|조사|입학|졸업|방학)(후)(?=[\\s,.)에의]|$)', '‘후’는 앞말과 띄어 써요.'],
    ['(수업|회의|행사|시작|출발|제출|도착|마감|시험|방학|접수|연수|결재|퇴근|출근|입학|졸업)(전)(?=[\\s,.)에의까]|$)', '‘전’은 앞말과 띄어 써요.']
  ].map(e => ({ re: new RegExp(NB + e[0], 'g'), msg: e[1] }));
  const DEUNG_STOP = /(평|균|초|중|고|차|동|열|우|일|이|삼|전|광|신호|갈|비|상|하|대|특|가로|조명|형광|외|후|촛|석|무)$/;

  /* ---------- 항목 기호 ---------- */
  const LV_NAME = ['', '1.', '가.', '1)', '가)', '(1)', '(가)', '①', '㉮'];
  function symOf(lv, n) {
    switch (lv) {
      case 1: return n + '.';
      case 2: return (HSEQ[n - 1] || '?') + '.';
      case 3: return n + ')';
      case 4: return (HSEQ[n - 1] || '?') + ')';
      case 5: return '(' + n + ')';
      case 6: return '(' + (HSEQ[n - 1] || '?') + ')';
      case 7: return String.fromCharCode(0x2460 + n - 1);
      case 8: return String.fromCharCode(0x326E + n - 1);
    }
    return '';
  }
  const reItem = /^([ \t　]*)(?:(\d{1,2})\.(?!\d)|([가-힣])\.(?![가-힣])|(\d{1,2})\)|([가-힣])\)|\((\d{1,2})\)|\(([가-힣])\)|([①-⑳])|([㉮-㉻]))([ \t　]*)(.*)$/;
  function parseItem(line) {
    const m = reItem.exec(line);
    if (!m) return null;
    let lv, n;
    if (m[2]) { lv = 1; n = +m[2]; }
    else if (m[3]) { n = HSEQ.indexOf(m[3]) + 1; if (!n) return null; lv = 2; }
    else if (m[4]) { lv = 3; n = +m[4]; }
    else if (m[5]) { n = HSEQ.indexOf(m[5]) + 1; if (!n) return null; lv = 4; }
    else if (m[6]) { lv = 5; n = +m[6]; }
    else if (m[7]) { n = HSEQ.indexOf(m[7]) + 1; if (!n) return null; lv = 6; }
    else if (m[8]) { lv = 7; n = m[8].charCodeAt(0) - 0x2460 + 1; }
    else if (m[9]) { lv = 8; n = m[9].charCodeAt(0) - 0x326E + 1; }
    // 줄 맨 앞 날짜(12. 13.)는 항목이 아님
    if (lv === 1 && /^\s*\d{1,2}\.\s*\d{1,2}\./.test(line)) return null;
    const indent = m[1];
    const sym = m[0].slice(indent.length, m[0].length - m[10].length - m[11].length);
    return { lv, n, indent, sym, gap: m[10], body: m[11] };
  }

  /* ========== 검사 ========== */
  function check(text, opt) {
    opt = Object.assign({ indent: false, end: true, moneyHan: true, pmAuto: true, privacy: true }, opt || {});
    const out = [];
    const add = (s, e, fix, cat, lv, msg, src, pri) => {
      out.push({ s, e, orig: text.slice(s, e), fix, cat, lv, msg, src: src || SRC_P, pri: pri || 5 });
    };
    // 줄 정보
    const lines = []; { let p = 0; for (const t of text.split('\n')) { lines.push({ t, s: p, e: p + t.length }); p += t.length + 1; } }

    /* 붙임 줄 찾기 */
    let attIdx = -1;
    for (let i = lines.length - 1; i >= 0; i--) {
      if (/^[ \t　]*(붙[ \t]?임|첨[ \t]?부|별[ \t]?첨)(?![가-힣])/.test(lines[i].t)) { attIdx = i; break; }
    }
    let lastIdx = -1;
    for (let i = lines.length - 1; i >= 0; i--) if (lines[i].t.trim()) { lastIdx = i; break; }
    const nonEmpty = lines.filter(l => l.t.trim()).length;

    /* --- 1. 날짜 --- */
    let lastYear = null, lastMonth = null;
    const dateHits = [];
    const reD = /(?<![\d.,])(\d{4}|\d{2})([ \t]*)([.\-/])([ \t]*)(\d{1,2})([ \t]*)\3([ \t]*)(\d{1,2})(?!\d)((?:[ \t]*\.)(?![\d]))?(?:([ \t]*)\([ \t]*([월화수목금토일])(요일)?[ \t]*\))?/g;
    const reDK = /(?<!\d)(\d{4})[ \t]*년[ \t]*(\d{1,2})[ \t]*월[ \t]*(\d{1,2})[ \t]*일(?![가-힣]*간)(?:([ \t]*)\([ \t]*([월화수목금토일])(요일)?[ \t]*\))?/g;
    const reDY = /(?<=~[ \t]*)(\d{1,2})([ \t]*)\.([ \t]*)(\d{1,2})(?!\d)((?:[ \t]*\.)(?![\d]))?(?:([ \t]*)\([ \t]*([월화수목금토일])(요일)?[ \t]*\))?/g;
    let m;
    while ((m = reD.exec(text))) {
      let y = m[1], sep = m[3];
      const spaced = (m[2] + m[4] + m[6] + m[7]).length > 0;
      if (y.length === 2 && (sep !== '.' || spaced)) continue;
      if (sep === '.' && y.length === 4 && +y < 1900) continue;
      const Y = y.length === 2 ? 2000 + +y : +y, M = +m[5], D = +m[8];
      dateHits.push({ i: m.index, Y, M, D, m, kind: 'dot' });
    }
    while ((m = reDK.exec(text))) dateHits.push({ i: m.index, Y: +m[1], M: +m[2], D: +m[3], m, kind: 'ko' });
    while ((m = reDY.exec(text))) dateHits.push({ i: m.index, Y: null, M: +m[1], D: +m[4], m, kind: 'ny' });
    dateHits.sort((a, b) => a.i - b.i);
    for (const h of dateHits) {
      const m = h.m, s = h.i, e = s + m[0].length;
      let Y = h.Y;
      if (h.kind === 'ny') {
        if (lastYear == null) Y = null; else Y = (h.M < lastMonth) ? lastYear + 1 : lastYear;
      }
      if (h.M < 1 || h.M > 12 || h.D < 1 || h.D > (Y ? daysIn(Y, h.M) : 31)) {
        if (h.kind === 'dot' && h.m[1].length === 2) continue;
        add(s, e, null, '날짜', 'err', `없는 날짜예요(${h.M}월 ${h.D}일). 숫자를 확인해 주세요.`, SRC_P, 2);
        continue;
      }
      if (Y) { lastYear = Y; lastMonth = h.M; }
      const reasons = [];
      let wdGiven, wdSpace, wdLong;
      let canon;
      if (h.kind === 'dot') {
        wdSpace = m[10]; wdGiven = m[11]; wdLong = m[12];
        if (m[3] !== '.') reasons.push('연·월·일은 온점(.)으로 구분해요');
        if (m[1].length === 2) reasons.push('연도는 네 자리로 써요');
        if (/^0\d/.test(m[5]) || /^0\d/.test(m[8])) reasons.push('월·일 앞의 0은 빼요');
        if (m[3] === '.' && (m[4] !== ' ' || m[7] !== ' ' || m[2] || m[6])) reasons.push('온점 뒤에 한 칸씩 띄워요');
        if (!m[9]) reasons.push('마지막 ‘일’ 뒤에도 온점을 찍어요');
        else if (m[9] !== '.') reasons.push('‘일’ 뒤 온점은 붙여 써요');
        canon = `${Y}. ${h.M}. ${h.D}.`;
      } else if (h.kind === 'ko') {
        wdSpace = m[4]; wdGiven = m[5]; wdLong = m[6];
        reasons.push('공문서 날짜는 ‘년·월·일’ 글자 대신 온점으로 써요');
        canon = `${Y}. ${h.M}. ${h.D}.`;
      } else {
        wdSpace = m[6]; wdGiven = m[7]; wdLong = m[8];
        if (/^0\d/.test(m[1]) || /^0\d/.test(m[4])) reasons.push('월·일 앞의 0은 빼요');
        if (m[3] !== ' ' || m[2]) reasons.push('온점 뒤에 한 칸 띄워요');
        if (!m[5]) reasons.push('마지막 ‘일’ 뒤에도 온점을 찍어요');
        canon = `${h.M}. ${h.D}.`;
      }
      let lv = 'err';
      if (wdGiven) {
        const real = Y ? wdOf(Y, h.M, h.D) : wdGiven;
        if (wdSpace) reasons.push('요일 괄호는 날짜에 붙여 써요');
        if (wdLong) reasons.push('요일은 한 글자로 줄여 써요');
        if (real !== wdGiven) reasons.unshift(`요일이 틀렸어요. ${Y}. ${h.M}. ${h.D}.은 ${real}요일이에요(날짜가 틀렸을 수도 있으니 확인해 주세요)`);
        canon += `(${real})`;
      }
      const orig = m[0];
      if (canon !== orig && reasons.length) add(s, e, canon, '날짜', lv, reasons.join(' · ') + '.', SRC_P, 2);
    }

    /* --- 2. 시간 --- */
    const reT = /(?<![\d가-힣:])(?:(오전|오후|낮|밤|저녁|아침|새벽)[ \t]*)?(\d{1,2})[ \t]*시(?!간|각|기|대|도|점|청|장|행|작|설|험|민|급|조|범|안|책|공|군|의|키|켜|켰|킨|킬|선|상|위|일|월|화|수|목|금|토|트|즌|스|리|럽|련|판|비|외|내|립|중|정|계|사|효|절|니|술|합|료|력|기|각|용|퀀|그|티)(?:[ \t]*(\d{1,2})[ \t]*분|[ \t]*(반))?/g;
    let lastPM = { line: -1, pm: false };
    while ((m = reT.exec(text))) {
      const s = m.index, e = s + m[0].length;
      let h = +m[2]; const ap = m[1]; let mm = m[3] ? +m[3] : (m[4] ? 30 : 0);
      if (h > 24 || mm > 59) { add(s, e, null, '시간', 'err', '없는 시각이에요.', SRC_P, 3); continue; }
      const lineNo = text.slice(0, s).split('\n').length;
      let note = '';
      if (ap === '오후' || ap === '저녁' || ap === '밤') { if (h < 12) h += 12; lastPM = { line: lineNo, pm: true }; }
      else if (ap === '낮') { if (h < 6) h += 12; lastPM = { line: lineNo, pm: true }; }
      else if (ap === '오전' || ap === '아침' || ap === '새벽') { if (h === 12) h = 0; lastPM = { line: lineNo, pm: false }; }
      else {
        const before = text.slice(Math.max(0, s - 3), s);
        if (/~[ \t]*$/.test(before) && lastPM.line === lineNo && lastPM.pm && h < 12) { h += 12; }
        else if (opt.pmAuto && h >= 1 && h <= 6) { h += 12; note = ' 학교 일과 기준으로 오후로 보고 바꿨어요. 오전이면 직접 고쳐 주세요.'; }
      }
      const canon = `${h}:${String(mm).padStart(2, '0')}`;
      add(s, e, canon, '시간', 'err', '시각은 24시각제로 ‘시·분’ 글자 대신 쌍점(:)으로 써요.' + note, SRC_P, 3);
    }
    const reTs = /(?<![\d:])(\d{1,2})([ \t]*):([ \t]*)(\d{2})(?![\d])/g;
    while ((m = reTs.exec(text))) {
      if (!(m[2] || m[3])) continue;
      if (+m[1] > 24 || +m[4] > 59) continue;
      add(m.index, m.index + m[0].length, `${m[1]}:${m[4]}`, '시간', 'err', '시각의 쌍점 앞뒤는 붙여 써요.', SRC_P, 3);
    }
    const reTsi = /(\d{1,2}:\d{2})([ \t]*)시(?![간작])/g;
    while ((m = reTsi.exec(text))) {
      const s = m.index + m[1].length;
      add(s, s + m[2].length + 1, '', '시간', 'err', '‘14:00시’처럼 쌍점 뒤에 ‘시’를 또 쓰지 않아요.', SRC_P, 3);
    }
    const reTr = /(\d{1,2}:\d{2})([ \t]*[-–—][ \t]*)(?=\d{1,2}:\d{2})/g;
    while ((m = reTr.exec(text))) {
      const s = m.index + m[1].length;
      add(s, s + m[2].length, '~', '시간', 'err', '시간 범위는 물결표(~)로 이어 써요.', SRC_P, 3);
    }

    /* --- 3. 물결표 --- */
    const reTil = /(?<=\S)([ \t]*)([~～∼〜])([ \t]*)(?=\S)/g;
    while ((m = reTil.exec(text))) {
      if (m[0] === '~') continue;
      add(m.index, m.index + m[0].length, '~', '문장부호', 'err', m[2] !== '~' ? '물결표는 반각 ‘~’로 써요.' : '기간을 나타내는 물결표(~)는 앞뒤를 붙여 써요.', SRC_P, 6);
    }
    const reRng = /(?<![\d\-])(\d{1,2})([ \t]*[-–][ \t]*)(?=\d{1,2}[ \t]*(?:월|일|교시|학년|명|개|차시|쪽|주|회|시간)(?![가-힣]*반))/g;
    while ((m = reRng.exec(text))) {
      const s = m.index + m[1].length;
      add(s, s + m[2].length, '~', '문장부호', 'warn', '범위는 붙임표(-) 대신 물결표(~)로 써요.', SRC_P, 6);
    }

    /* --- 4. 금액 --- */
    const JOSA = '(?=$|[^가-힣]|을|이(?!용|하|상|내|전|동)|은|의|과|와|씩|까지|으로|부터|에|정도|이내|이하|이상|내외|가량|만|도|짜리|입니다|임|으로)';
    const reMk = new RegExp('(금[ \\t]?)?(?<![\\d,])((?:\\d[\\d,]*[ \\t]*(?:조|억|천만|백만|십만|만|천|백)[ \\t]*)+(?:\\d[\\d,]*)?)[ \\t]*원' + JOSA, 'g');
    while ((m = reMk.exec(text))) {
      const n = parseKoMoney(m[2]);
      if (!n) continue;
      add(m.index, m.index + m[0].length, (m[1] ? '금' : '') + commas(n) + '원', '금액', 'warn', '금액은 아라비아 숫자로 써요(만·천 같은 단위 글자 대신 숫자와 쉼표).', SRC_P, 4);
    }
    const reM = new RegExp('(금[ \\t]?)?(?<![\\d,.])(\\d[\\d,]*)([ \\t]?)원' + JOSA + '([ \\t]*\\([ \\t]*(금)?[ \\t]*([일이삼사오육칠팔구십백천만억조영 \\t]+)[ \\t]*(원)?[ \\t]*\\))?', 'g');
    while ((m = reM.exec(text))) {
      const raw = m[2]; const n = +raw.replace(/,/g, '');
      if (!isFinite(n)) continue;
      const s = m.index, e = s + m[0].length;
      const canonNum = commas(n);
      const reasons = []; let fix = null, lv = 'err';
      if (raw !== canonNum) reasons.push('천 단위마다 쉼표를 찍어요');
      if (m[4]) {
        const ok = normHan(m[6]) === normHan(toHangul(n));
        if (!ok) reasons.unshift(`괄호 안 한글 금액이 숫자와 달라요(바른 한글: 금${toHangul(n)}원)`);
        if (!m[1] || !m[5]) reasons.push('숫자와 한글 금액 앞에 ‘금’을 써요');
        if (m[3]) reasons.push('숫자와 ‘원’은 붙여 써요');
        if (reasons.length) fix = moneyFull(n);
      } else if (n >= 1000 && opt.moneyHan) {
        // 한글 병기 권장
        if (raw !== canonNum) { fix = (m[1] ? '금' : '') + canonNum + '원'; }
        else {
          add(s, e, moneyFull(n), '금액', 'info', '금액은 고쳐 쓰지 못하도록 숫자 뒤 괄호에 한글로 함께 써요. 예: 금113,560원(금일십일만삼천오백육십원)', SRC_P, 9);
          continue;
        }
      } else if (raw !== canonNum) fix = (m[1] ? '금' : '') + canonNum + (m[3] || '') + '원';
      if (reasons.length && fix) add(s, e, fix, '금액', lv, reasons.join(' · ') + '.', SRC_P, 4);
    }

    /* --- 5. 항목 기호 --- */
    {
      const stack = []; // {lv, exp, count}
      const closeGroup = g => {
        if (g.count === 1 && g.firstPos) add(g.firstPos[0], g.firstPos[1], null, '항목 기호', 'info', `같은 단계 항목이 하나뿐이에요. 하나만 있을 때는 항목 기호(${LV_NAME[g.lv]})를 붙이지 않아도 돼요.`, SRC_P, 8);
      };
      let first = true;
      const endLine = attIdx >= 0 ? attIdx : lines.length;
      for (let i = 0; i < endLine; i++) {
        const L = lines[i]; const it = parseItem(L.t);
        if (!it) continue;
        const symS = L.s + it.indent.length, symE = symS + it.sym.length;
        // 기호 뒤 한 칸
        if (it.body && it.gap !== ' ') {
          add(symE, symE + it.gap.length, ' ', '항목 기호', 'err', '항목 기호와 내용 사이는 한 칸(1타) 띄워요.', SRC_P, 5);
        }
        // 들여쓰기
        if (opt.indent) {
          const want = ' '.repeat((it.lv - 1) * 2);
          if (it.indent !== want) add(L.s, L.s + it.indent.length, want, '항목 기호', 'warn', it.lv === 1 ? '첫째 항목은 왼쪽 기본선에서 시작해요.' : `하위 항목은 상위 항목보다 2타(한글 한 글자)씩 오른쪽에서 시작해요(${it.lv - 1}단계 → ${want.length}칸).`, SRC_P, 5);
        }
        // 단계·순서
        let top = stack[stack.length - 1];
        if (!top) {
          if (first && it.lv !== 1) add(symS, symE, null, '항목 기호', 'warn', `첫째 항목은 ‘1.’부터 시작해요. 순서: 1. → 가. → 1) → 가) → (1) → (가) → ① → ㉮`, SRC_P, 5);
          stack.push({ lv: it.lv, exp: it.n + 1, count: 1, firstPos: [symS, symE] });
        } else if (it.lv > top.lv) {
          if (it.lv !== top.lv + 1) add(symS, symE, null, '항목 기호', 'warn', `‘${LV_NAME[top.lv]}’ 다음 단계는 ‘${LV_NAME[top.lv + 1]}’예요. 단계를 건너뛰었어요.`, SRC_P, 5);
          if (it.n !== 1) add(symS, symE, symOf(it.lv, 1), '항목 기호', 'warn', '하위 항목은 첫 번호부터 시작해요.', SRC_P, 5);
          stack.push({ lv: it.lv, exp: 2, count: 1, firstPos: [symS, symE] });
        } else {
          while (stack.length && stack[stack.length - 1].lv > it.lv) closeGroup(stack.pop());
          top = stack[stack.length - 1];
          if (top && top.lv === it.lv) {
            if (it.n !== top.exp) add(symS, symE, symOf(it.lv, top.exp), '항목 기호', 'err', it.n < top.exp ? `번호가 겹쳐요. 이 자리는 ‘${symOf(it.lv, top.exp)}’예요.` : `번호를 건너뛰었어요. 이 자리는 ‘${symOf(it.lv, top.exp)}’예요.`, SRC_P, 5);
            top.exp++; top.count++;
          } else {
            add(symS, symE, null, '항목 기호', 'warn', `항목 기호 순서가 맞지 않아요. 순서: 1. → 가. → 1) → 가) → (1) → (가) → ① → ㉮`, SRC_P, 5);
            stack.push({ lv: it.lv, exp: it.n + 1, count: 1, firstPos: [symS, symE] });
          }
        }
        first = false;
      }
      while (stack.length) { const g = stack.pop(); if (g.lv > 1) closeGroup(g); }
    }

    /* --- 6. 붙임 --- */
    if (attIdx >= 0) {
      const L = lines[attIdx];
      const mm = /^([ \t　]*)(붙[ \t]?임|첨[ \t]?부|별[ \t]?첨)([ \t]*[:：]?[ \t]*)(.*)$/.exec(L.t);
      const kS = L.s + mm[1].length, kE = kS + mm[2].length;
      if (mm[2] !== '붙임') add(kS, kE, '붙임', '붙임·끝', 'err', '첨부물은 ‘붙임’으로 표시해요.', SRC_P, 1);
      if (mm[4] && mm[3] !== '  ') add(kE, kE + mm[3].length, '  ', '붙임·끝', 'err', '‘붙임’ 다음에는 쌍점 없이 2타(두 칸) 띄우고 첨부물 이름을 써요.', SRC_P, 1);
      const items = [];
      if (mm[4]) items.push({ s: kE + mm[3].length, t: mm[4] });
      for (let i = attIdx + 1; i < lines.length; i++) { const t = lines[i].t; if (t.trim()) { const lead = t.length - t.trimStart().length; items.push({ s: lines[i].s + lead, t: t.trimStart() }); } }
      if (items.length > 1 && items.some(x => !/^\d{1,2}\.\s/.test(x.t))) add(kS, kE, null, '붙임·끝', 'warn', '첨부물이 둘 이상이면 1. 2. 처럼 번호를 붙여요.', SRC_P, 1);
      for (const it of items) {
        const body = it.t.replace(/[ \t]*끝[ \t]*\.?[ \t]*$/, '').replace(/[ \t]+$/, '');
        const bE = it.s + body.length;
        const q = /(\d+)[ \t]*(부|매|권|장|개|건|점|식|종|세트|철)(\.?)$/.exec(body);
        if (!q) {
          if (body) add(bE, bE, ' 1부.', '붙임·끝', 'warn', '첨부물 이름 뒤에 수량(예: 1부.)을 적어요.', SRC_P, 1);
        } else if (!q[3] && (it !== items[items.length - 1] || /끝[ \t]*\.?[ \t]*$/.test(it.t))) add(bE, bE, '.', '붙임·끝', 'err', '수량 뒤에 온점을 찍어요(1부.).', SRC_P, 1);
      }
      // 붙임 앞 본문에 끝. 이 있으면
      for (let i = 0; i < attIdx; i++) {
        const t = lines[i].t; const k = /([ \t]*)끝[ \t]*\.[ \t]*$/.exec(t);
        if (k) {
          add(lines[i].s + k.index, lines[i].e, '', '붙임·끝', 'err', '붙임이 있으면 ‘끝.’은 본문 끝이 아니라 붙임 표시 뒤에 써요.', SRC_P, 1);
        }
      }
    }

    /* --- 7. 끝 표시 --- */
    if (opt.end && lastIdx >= 0 && nonEmpty >= 2) {
      const L = lines[lastIdx];
      const t = L.t;
      if (/이하[ \t]*빈[ \t]*칸/.test(t)) { /* 표 끝 */ }
      else {
        const k = /^(.*?\S)?([ \t]*)끝[ \t]*(\.?)[ \t]*$/.exec(t);
        if (k && (k[1] !== undefined || true)) {
          if (k[1] === undefined) {
            if (!k[3]) add(L.s, L.e, (t.match(/^\s*/)[0]) + '끝.', '붙임·끝', 'err', '‘끝’ 뒤에 온점을 찍어요(끝.).', SRC_P, 1);
          } else if (k[2] !== '  ' || !k[3] || t.slice(k[1].length + k[2].length) !== '끝.') {
            add(L.s + k[1].length, L.e, '  끝.', '붙임·끝', 'err', '본문(또는 붙임) 마지막 글자에서 2타(두 칸) 띄우고 ‘끝.’을 써요.', SRC_P, 1);
          }
        } else {
          const tr = t.replace(/[ \t]+$/, '');
          const needDot = lastIdx >= attIdx && attIdx >= 0 && /\d[ \t]*(부|매|권|장|개|건|점|식|종|세트|철)$/.test(tr);
          add(L.s + tr.length, L.e, needDot ? '.  끝.' : '  끝.', '붙임·끝', 'err', '문서 끝에는 2타(두 칸) 띄우고 ‘끝.’을 표시해요.', SRC_P, 1);
        }
      }
    }

    /* --- 8. 쌍점 --- */
    const reCol = /(?<=[가-힣)\]])([ \t]*)[:：]([ \t]*)(?=[^\s/])/g;
    while ((m = reCol.exec(text))) {
      if (m[0] === ': ') continue;
      const lineStart = text.lastIndexOf('\n', m.index) + 1;
      if (attIdx >= 0 && lineStart === lines[attIdx].s) continue;
      add(m.index, m.index + m[0].length, ': ', '문장부호', 'err', '쌍점(:)은 앞말에 붙이고 뒤는 한 칸 띄워요(예: 일시: 2026. 12. 13.).', SRC_P, 6);
    }

    /* --- 9. 띄어쓰기 --- */
    const sp = (re, fn, msg, src, pri) => { let x; while ((x = re.exec(text))) { const r = fn(x); if (r && r.fix !== x[0].slice(r.off || 0, (r.off || 0) + (r.len != null ? r.len : x[0].length))) { const s = x.index + (r.off || 0); add(s, s + (r.len != null ? r.len : x[0].length - (r.off || 0)), r.fix, '띄어쓰기', 'warn', r.msg || msg, src || SRC_S, pri || 7); } } };
    sp(/([가-힣])(바랍니다|바라며|바라오니|바랍니다만)/g, x => ({ off: 1, len: x[2].length, fix: ' ' + x[2] }), '‘바랍니다’는 앞말과 띄어 써요(협조 바랍니다).');
    sp(/(협조|제출|참고|회신|참석|협력|확인|양지|이해|조치|안내)(바람)(?=[.\s]|$)/g, x => ({ off: x[1].length, len: 2, fix: ' 바람' }), '‘바람’은 앞말과 띄어 써요.');
    sp(/([가-힣])([ \t]?)수([ \t]?)(있|없)/g, x => {
      if (jong(x[1]) !== 8) return null;
      if (/[실일철결필별]/.test(x[1])) return null;
      if (x[2] === ' ' && x[3] === ' ') return null;
      return { off: 1, len: x[0].length - 1 - x[4].length, fix: ' 수 ' };
    }, '‘할 수 있다’의 ‘수’는 띄어 써요.');
    sp(/([가-힣])것(?=[이은을도만으에과][가-힣\s]|[\s,.]|$)/g, x => {
      const j = jong(x[1]);
      if (!(j === 4 || j === 8)) return null;
      if (/[그이저]/.test(x[1])) return null;
      return { off: 1, len: 0, fix: ' ' };
    }, '‘할 것’의 ‘것’은 띄어 써요.');
    sp(/([가-힣])때(?=[에는도부까의가][가-힣\s]?|[\s,.]|$)/g, x => (jong(x[1]) === 8 && !/[그이저]/.test(x[1]) ? { off: 1, len: 0, fix: ' ' } : null), '‘할 때’의 ‘때’는 띄어 써요.');
    sp(/([가-힣])([ \t]*)및([ \t]*)(?=[가-힣])/g, x => (x[2] === ' ' && x[3] === ' ') ? null : { off: 1, len: x[0].length - 1, fix: ' 및 ' }, '‘및’은 앞뒤를 띄어 써요.');
    sp(/(?<![가-힣])([가-힣]{1,6})등(?=[\s,.)을이은의에과]|$)/g, x => (DEUNG_STOP.test(x[1]) || /등$/.test(x[1]) ? null : { off: x[1].length, len: 0, fix: ' ' }), '‘등’은 앞말과 띄어 써요.');
    for (const d of DEP) sp(new RegExp(d.re.source, 'g'), x => ({ off: x[1].length, len: 0, fix: ' ' }), d.msg);
    sp(/제[ \t]+(\d+)[ \t]*(회|차|조|항|호|장|기|학년|학기|권)(?![가-힣])/g, x => ({ fix: '제' + x[1] + x[2] }), '‘제-’는 뒷말에 붙여 써요(제1회).');
    sp(/(?<=[가-힣A-Za-z0-9])[ \t]+(?=\()/g, x => {
      const pre = text.slice(Math.max(0, x.index - 3), x.index);
      if (/(및|또는|와|과)$/.test(pre)) return null;
      const ls = text.lastIndexOf('\n', x.index) + 1;
      if (/^[ \t　]*$/.test(text.slice(ls, x.index))) return null;
      return { fix: '' };
    }, '괄호는 앞말에 붙여 써요(계획(안)).');
    sp(/(?<=[가-힣A-Za-z0-9)])[ \t]+(?=,)/g, () => ({ fix: '' }), '쉼표는 앞말에 붙여 써요.');
    sp(/(?<=[가-힣)])[ \t]+(?=\.(?![\d.]))/g, () => ({ fix: '' }), '온점은 앞말에 붙여 써요.');
    sp(/(?<=\d)[ \t]+(?=%)/g, () => ({ fix: '' }), '%는 숫자에 붙여 써요.');
    // 두 칸 이상 공백
    {
      const re = /(?<=\S)[ \t]{2,}(?=\S)/g;
      while ((m = re.exec(text))) {
        const after = text.slice(m.index + m[0].length, m.index + m[0].length + 2);
        if (after === '끝.' || after === '끝') continue;
        const ls = text.lastIndexOf('\n', m.index) + 1;
        const before = text.slice(ls, m.index);
        if (/^[ \t　]*(붙[ \t]?임|첨[ \t]?부|별[ \t]?첨)$/.test(before)) continue;
        if (attIdx >= 0 && ls >= lines[attIdx].s) continue;
        const it = parseItem(before + ' x');
        if (it && it.indent + it.sym === before) continue;
        if (/\t/.test(m[0])) continue;
        add(m.index, m.index + m[0].length, ' ', '띄어쓰기', 'warn', '낱말 사이는 한 칸만 띄워요.', SRC_S, 7);
      }
    }

    /* --- 10. 맞춤법 --- */
    for (const w of SPELL) {
      const re = new RegExp(w.re.source, 'g');
      while ((m = re.exec(text))) {
        const fix = typeof w.fix === 'function' ? w.fix(m) : w.fix;
        if (fix === m[0]) continue;
        add(m.index, m.index + m[0].length, fix, '맞춤법', 'warn', w.msg, SRC_S, 8);
      }
    }
    // -율/-률
    {
      const re = /([가-힣])(율|률)(?=[\s,.)을이은의에과도]|$)/g;
      while ((m = re.exec(text))) {
        const j = jong(m[1]);
        if (j < 0) continue;
        const want = (j === 0 || j === 4) ? '율' : '률';
        if (want !== m[2]) add(m.index + 1, m.index + 2, want, '맞춤법', 'warn', `받침 없는 말·ㄴ 받침 뒤에는 ‘율’, 그 밖에는 ‘률’을 써요(참석률, 참여율).`, SRC_S, 8);
      }
    }

    /* --- 11. 쉬운 말 --- */
    for (const w of EASY) {
      const re = new RegExp(w.re.source, 'g');
      while ((m = re.exec(text))) {
        if (!m[0]) { re.lastIndex++; continue; }
        const fix = typeof w.fix === 'function' ? w.fix(m) : w.fix;
        add(m.index, m.index + m[0].length, fix, '쉬운 말', 'sug', w.msg, w.src, 9);
      }
    }

    /* --- 12. 개인정보 --- */
    if (opt.privacy) {
      const P = [
        [/(?<!\d)(\d{6})[ \t]*-[ \t]*([1-4]\d{6})(?!\d)/g, x => x[1] + '-' + x[2][0] + '******', '주민등록번호가 들어 있어요. 공문서에 그대로 쓰면 개인정보 유출이에요.'],
        [/(?<!\d)(01[016789])[ \t-]?(\d{3,4})[ \t-]?(\d{4})(?!\d)/g, x => x[1] + '-****-' + x[3], '휴대 전화 번호가 들어 있어요. 꼭 필요한 경우가 아니면 가려서 보내세요.'],
        [/[\w.+-]+@[\w-]+\.[\w.]+/g, null, '전자우편 주소가 들어 있어요. 개인 주소라면 지우거나 가려 주세요.'],
        [/(?<!\d)\d{2,6}-\d{2,6}-\d{2,7}(?=\s*\(?(?:계좌|농협|국민|신한|우리|하나|기업|우체국|새마을))|(?:계좌|통장)[^\n]{0,12}?(\d[\d-]{9,})/g, null, '계좌 번호처럼 보여요. 개인 계좌라면 공문 본문에 쓰지 않아요.']
      ];
      for (const [re, fn, msg] of P) {
        while ((m = re.exec(text))) add(m.index, m.index + m[0].length, fn ? fn(m) : null, '개인정보', 'warn', msg, '개인정보 보호법', 0);
      }
    }

    return resolve(out);
  }

  function resolve(list) {
    list.sort((a, b) => a.pri - b.pri || a.s - b.s || (b.e - b.s) - (a.e - a.s));
    const kept = [];
    const ov = (a, b) => {
      if (a.s === a.e && b.s === b.e) return a.s === b.s;
      if (a.s === a.e) return a.s > b.s && a.s < b.e;
      if (b.s === b.e) return b.s > a.s && b.s < a.e;
      return a.s < b.e && b.s < a.e;
    };
    for (const it of list) {
      if (it.fix != null && it.fix === it.orig) continue;
      if (kept.some(k => ov(k, it))) continue;
      kept.push(it);
    }
    kept.sort((a, b) => a.s - b.s || a.e - b.e);
    kept.forEach((k, i) => { k.id = i; k.key = k.cat + '|' + k.orig + '|' + k.fix + '|' + k.msg.slice(0, 20); });
    return kept;
  }

  function applyFixes(text, issues) {
    const list = issues.filter(i => i.fix != null).sort((a, b) => b.s - a.s || b.e - a.e);
    let t = text;
    for (const i of list) t = t.slice(0, i.s) + i.fix + t.slice(i.e);
    return t;
  }

  root.RP = { check, applyFixes, toHangul, moneyFull, commas, parseAmount, fmtDate, wdOf, symOf, LV_NAME, WD };
  if (typeof module !== 'undefined') module.exports = root.RP;
})(typeof window !== 'undefined' ? window : globalThis);
