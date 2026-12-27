# 도디쌤의 모두통신문 (modu/)
한글 가정통신문을 넣으면 여러 나라 말로 옮겨 QR로 보내고, 학부모가 읽고 듣고 회신하는 앱.

- `index.html` 모양(CSS), `app.js` 선생님·학부모 화면, `read.js` 파일 읽기·정리·쉬운 한국어·숫자 점검, `lang.js` 언어 목록과 고정 문구, `demo.js` 예시, `hwp.js`(규정줍줍), `qrcode.js`(상담주간 예약), PDF 부품은 `../gyomu/lib`.
- 주소: 선생님 `modu/`, 학부모 `?n=코드`, 예시 `?n=demo`, 다른 기기에서 이어 쓰기 `#t=보관함.x.y.d`(회신을 여는 열쇠가 들어 있어 선생님만).
- 서버(Firebase RTDB `rooms/`): `modu_<코드>/pub {j: JSON}` 공개용 통신문, `modu_<코드>/re/<id>` 잠근 회신(ECDH P-256 + AES-GCM), `modubox_<보관함>/<코드>` 선생님 원본(잠금).
- 이 기기(localStorage): `modu.box` 열쇠, `modu.docs` 통신문, `modu.set` 설정(Gemini 키 포함, 서버로 안 올라감).
- 번역은 선생님 화면에서만 하고 학부모 화면은 저장된 번역만 보여 준다. 방법 3가지: 크롬 내장 번역기, 선생님 Gemini 키, 다른 AI에 붙여넣기. Gemini는 18세 미만 대상 화면에 넣지 않는다.
- 날짜·금액·전화는 번역기를 거치지 않고 `keyText()`가 직접 쓴다. 숫자가 빠진 번역은 `READ.lost()`가 잡고, 확인 전에는 학부모 화면에 원문이 함께 나온다.
- 언어 추가: `lang.js`의 LANGS와 UI0에 같은 순서로 한 줄씩.

## 크롬 번역기 다루기 (2026-12-23 실제 크롬 159로 확인)
- 크롬은 새 언어를 「클릭 한 번에 하나」만 받게 한다(NotAllowedError). 그래서 내용 확인 화면의 클릭마다 하나씩 미리 받고(`fetchLang`), 남으면 번역 확인 화면에 「○○어 받기」 단추가 나온다.
- 번역기가 틀리는 학교말은 `read.js`의 PRE(번역 전에 풀어 쓰기), `lang.js`의 TERMS(이름표), SCHOOL(학교 이름 로마자), POST(대학생 → 학생)에서 고친다.
  예: 「등교 후」가 after school로, 「신입생」이 대학생으로, 「곡선중」이 뜻으로 번역되던 것.

## 종이에 QR 넣기 (`paper.js`, 2026-12-25)
- 핵심은 학교가 나눠 주는 가정통신문 종이 자체에 QR이 들어가는 것. QR을 만들면 원본을 모양 그대로 띄우고 QR을 얹어 전체 쪽을 인쇄한다.
- 원본 파일은 이 기기 IndexedDB `modu/orig`에만 있다. 다른 기기에서는 「원본 파일 넣기」로 다시 고른다. QR 자리는 `doc.qp`(mm)로 통신문과 함께 저장된다.
- 그리는 부품: hwp·hwpx는 rhwp(`lib/`), PDF는 pdf.js, docx는 docx-preview. 그리지 못하거나 글만 넣었으면 `letter()`가 기본 모양을 만든다.
- 자리 잡기: 1mm 칸으로 빈 곳을 찾고(`find`), 없으면 통신문을 조금 줄여 위나 아래에 자리를 낸다(`fit`). 절취선이 있는 통신문은 잘려 나가지 않게 위쪽부터 찾는다.
- `PAPER.kit`은 동의줍줍(`../dongui/`)이 빌려 쓴다. `open·find·strip·lay` 등의 인자나 돌려주는 모양을 바꾸면 `dongui/sheet.js`, `dongui/teacher.js`도 함께 시험할 것. `read.js`, `hwp.js`, `qrcode.js`도 같이 쓴다.
- `qrcode.js`는 참석줍줍(`../chamseok/`)도 쓴다.
