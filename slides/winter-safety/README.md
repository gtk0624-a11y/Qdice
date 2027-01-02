# 겨울방학 안전 약속 6가지 · 시네마틱 모션그래픽 슬라이드 — 구조 설명

주소: https://gtk0624-a11y.github.io/Qdice/slides/winter-safety/
(특정 장면 바로 열기: 주소 끝에 `#5` 처럼 장면 번호)

## 1. 파일 구조
```
slides/winter-safety/
├─ index.html   ← 슬라이드 전부(모양 CSS + 장면 12개 + 움직임 JS)가 이 한 파일에 있음
├─ README.md    ← 이 문서
└─ img/
   ├─ bg_*.webp       ← 장면 배경(종업식 릴스 영상 장면을 흐리게 만든 것)
   ├─ trio / trio_end / pm / fire / gamble / night.webp ← 영상 장면에서 오려 낸 캐릭터(배경 투명)
   └─ ggum / irum / dream.webp ← 꿈송이·이룸·드림 전신 캐릭터(꿈송이 릴스 작업 파일)
```
서버·저장소 없음. 인터넷 주소만 열면 끝(글꼴만 인터넷에서 불러옴).

## 2. 한 장면의 층(뒤 → 앞)
`.bg` 배경 → `.mega` 큰 영문 글자 → `.cut` 오려 낸 캐릭터 → `.shade` 아래 어둠 → 한글 제목·정보 칩
캐릭터가 큰 글자 앞을 가려서 입체감이 생김(로켓 PPT 기법).

## 3. 교사·학생 데이터 흐름
- 교사 화면 하나만 있음(발표용). 학생 입력·저장 없음 → 개인정보 없음.
- 정리 장면의 체크 표시는 화면에만 잠깐 보이고 저장되지 않음.

## 4. 자주 고칠 곳 (index.html 안에서 찾기)
- 한글 문구: 각 `<section class="slide ...">` 안의 `<h2>`, `<p>`, `.chip`
- 큰 영문 글자: `<div class="mega ...">STOP</div>` (색: tint-red / tint-fire / tint-ice / tint-gold)
- 큰 글자 크기·높이: CSS `.s-pm .mega{font-size:..;top:..}` 처럼 장면 이름별
- 캐릭터 크기·위치: CSS `.s-pm .cut{height:..;left:..}`
- 전환 효과: section의 `data-trans` = smoke(연기) / snow(눈보라) / fire(불꽃 연기) / flash(번쩍)
- 떠다니는 입자: `data-fx` = snow(눈) / ember(불씨) / spark(반짝이)
- 숫자 올라가기: `data-count="117"` (내려가기는 `data-from="100" data-count="0"`)
- 클릭해야 나오는 정보: `class="step"` 이 붙은 요소(같은 묶음은 한 번에 나옴)

## 5. 조작
클릭·→·스페이스·리모컨 = 다음(정보 칩이 있으면 먼저 칩), ←·오른쪽 클릭 = 이전, F 전체 화면, B 화면 잠깐 끄기, ? 조작법

## 6. 오류·주의 지점
- 학교망에서 구글 글꼴(Anton)·Pretendard가 막히면 비슷한 기본 글꼴로 바뀜(내용은 그대로).
- 오래된 TV 브라우저에서 흐림 효과(backdrop-filter)가 안 되면 칩 배경만 조금 덜 흐려짐.
- 캐릭터 그림은 영상 장면에서 오려서 해상도가 아주 높지는 않음(교실 TV 거리에서는 괜찮은 수준).
