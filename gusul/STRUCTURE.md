# 도디쌤의 구술 채점실 구조

교사 전용 구술평가 도구. 주소 `/Qdice/gusul/`, 체험판 `?demo=1`. 학생 화면은 없다.

| 파일 | 하는 일 |
|---|---|
| app.js | 화면, 저장, 연동, 녹음, 채점, AI 초안, 점수표 |
| plan.js | 평가계획서(hwp·hwpx·docx·pdf)와 붙여넣은 표에서 구술 문항·평가요소·배점 찾기 |
| analyze.js | 말 빠르기·멈춤·크기·길게 끈 소리(참고값, 받아쓰기 안 함) |
| files.js | 엑셀·zip 만들기, 소리를 16kHz로 풀기, 올린 파일 줄이기(Ogg Opus) |
| demo.ogg | 체험판 4번 학생 녹음 예시(espeak-ng 컴퓨터 목소리) |
| hwp.js, qrcode.js, vendor/ | gyujeong, gyobok, baton에서 가져온 부품 |

## 저장
- 기본은 이 기기(IndexedDB `gusul`)에만 AES-GCM으로 잠가 저장. 열쇠는 localStorage `gs.room` {c 방, s 비밀, sync}.
- 연동을 켜면 Firebase RTDB `rooms/gusul_<방>/x`(자료)·`/a`(녹음)에 잠긴 글자만 올림. 연동 링크 `#t=방.비밀`. 비밀을 잃으면 복구 불가.
- 칸: `m` 학교·반 명단, `e/<평가>`, `r/<평가>_<학생>` 녹음 정보, `d/…` AI 초안, `g/…` 채점(ok가 있어야 확정).
- 녹음 중 창이 닫히면 `live` 칸에서 되살림.

## AI 초안
- Gemini API. 열쇠는 localStorage `gs.ai`에만(연동·백업에 안 들어감). 모델은 열쇠 저장 때 가장 새 `gemini-N-flash`를 고름.
- 약관: 만 18세 이상만, 18세 미만이 쓰는 서비스 금지, 무료 등급에 개인정보 금지. 그래서 학생 화면을 만들면 안 되고, 유료·학교 확인·동의 세 칸을 모두 눌러야 켜진다.
- 이름·번호·반은 보내지 않음. 확정하지 않은 점수는 엑셀에 안 들어감.

## 고친 뒤
- `sw.js`의 V 숫자를 올린다.
