# 가져다 쓴 부품
- `rhwp.js` — @rhwp/core 0.9.3 (MIT, © Edward Kim, https://github.com/edwardkim/rhwp). 한글 파일을 원본 모양 그대로 그린다. 짝이 되는 `rhwp_bg.wasm`(30MB, 받을 때 9MB)은 jsdelivr에서 같은 판을 받고 해시로 확인한다. 판을 올릴 때는 두 파일과 `paper.js`의 WASM 주소·해시를 함께 바꾼다.
- `docx-preview.min.js` 0.4.1 (Apache-2.0, https://github.com/VolodymyrBaydalka/docxjs), `jszip.min.js` 3.10.1 (MIT). 워드 파일을 그린다.
