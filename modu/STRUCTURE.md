# 도디쌤의 모두통신문 (modu/)
한글 가정통신문을 넣으면 여러 나라 말로 옮겨 QR로 보내고, 학부모가 읽고 듣고 회신하는 앱.

- `index.html` 모양(CSS), `app.js` 선생님·학부모 화면, `read.js` 파일 읽기·정리·쉬운 한국어·숫자 점검, `lang.js` 언어 목록과 고정 문구, `demo.js` 예시, `hwp.js`(규정줍줍), `qrcode.js`(상담주간 예약), PDF 부품은 `../gyomu/lib`.
- 주소: 선생님 `modu/`, 학부모 `?n=코드`, 예시 `?n=demo`, 다른 기기에서 이어 쓰기 `#t=보관함.x.y.d`(회신을 여는 열쇠가 들어 있어 선생님만).
- 서버(Firebase RTDB `rooms/`): `modu_<코드>/pub {j: JSON}` 공개용 통신문, `modu_<코드>/re/<id>` 잠근 회신(ECDH P-256 + AES-GCM), `modubox_<보관함>/<코드>` 선생님 원본(잠금).
- 이 기기(localStorage): `modu.box` 열쇠, `modu.docs` 통신문, `modu.set` 설정(Gemini 키 포함, 서버로 안 올라감).
- 번역은 선생님 화면에서만 하고 학부모 화면은 저장된 번역만 보여 준다. 방법 3가지: 크롬 내장 번역기, 선생님 Gemini 키, 다른 AI에 붙여넣기. Gemini는 18세 미만 대상 화면에 넣지 않는다.
- 날짜·금액·전화는 번역기를 거치지 않고 `keyText()`가 직접 쓴다. 숫자가 빠진 번역은 `READ.lost()`가 잡고, 확인 전에는 학부모 화면에 원문이 함께 나온다.
- 언어 추가: `lang.js`의 LANGS와 UI0에 같은 순서로 한 줄씩.
