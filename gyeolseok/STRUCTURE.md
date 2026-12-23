# 도디쌤의 결석줍줍 (gyeolseok/)
담임 혼자 쓰는 결석계·증빙 정리 도구. 서버 없음. 실주소: https://gtk0624-a11y.github.io/Qdice/gyeolseok/

| 파일 | 하는 일 |
|---|---|
| index.html | 틀 + 보안 규칙(CSP `connect-src 'self'`: 바깥으로 아무것도 못 보냄). 외부 글꼴·CDN을 넣지 말 것 |
| vault.js | 비밀번호, 복구 코드, AES-GCM 암호화 저장(IndexedDB `dodi-gyeolseok`), 옮기기 파일 |
| read.js | 사진 바로 세우기, 글자인식(기기 안 Tesseract), 학생·날짜·사유·서류 종류 찾기, 주민번호 뒷자리 가리기, PDF |
| app.js | 화면 전부. 맨 위 "자주 고칠 곳"에 공휴일(HOL), 서류 종류(DOCS), 사유 목록 |
| xlsx.js | 엑셀 만들기 |
| sw.js | 인터넷 없이 열기. 파일을 고치면 `C`의 번호 올리기 |
| lib/ | tesseract.js 7.0.0, tesseract.js-core 6.1.2, 한글 자료(kor 4.0.0_best_int), pdfjs-dist 6.5 (모두 Apache-2.0) |

- 저장 이름: `cfg` 설정·명단, `rec:` 결석 기록, `img:` 사진, `inbox:` 확인 전 서류, `draft` 자동 잠금 때 쓰던 글. 모두 암호화.
- 빠진 서류 규칙은 app.js `missing()`. 근거: 2026 학교생활기록부 기재요령(5일 이내 제출, 2일 이내 단기결석은 의견서·처방전·담임 확인서 가능).
- 비밀번호도 복구 코드도 잃으면 되살릴 방법이 없음(일부러 그렇게 만듦).
- 새 해가 되면 HOL에 공휴일 한 줄 추가.
