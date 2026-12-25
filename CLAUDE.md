# 아이 놀이터 (kids-playground) — Claude 작업 안내

만 3~4세 아이용 놀이 PWA. 순수 JS(빌드 도구 없음, 프레임워크 없음), 전역 이름공간 `KP`.
배포: GitHub Pages (main 브랜치 push → https://jjajajjajad.github.io/kids-playground/ 자동 반영).
대상 기기: iPad, 안드로이드 태블릿, iPhone·휴대폰 (세로/가로 모두).

## 대화·작업 규칙
- **답변은 항상 한국어 존댓말** — 작업 보고·요약·질문 모두 예외 없음(영어로 쓰지 말 것. 사용자가 여러 번 지적함). 사실 위주, 추정은 "(추정)"으로 표시.
- 시간·날짜는 KST 기준 (앱 내부 날짜 계산도 KST).
- 커밋 작성자: `장동훈 <285923175+jjajajjajad@users.noreply.github.com>` (GitHub 비공개 주소 — Gmail 로는 푸시가 거절됨, 2026-12-24 차장 결정). 커밋 메시지는 한국어 한 줄 요약.
- **아이 실명을 코드·주석·문서·커밋에 적지 말 것**(공개 저장소 — 2026-12-24 옛 기록까지 다시 써서 지움). 예시는 김하늘. 이름 검색은 파이썬 출력(cp949)이 아니라 UTF-8 글자로.
- 아이가 보는 문구는 쉬운 말, 짧게. 아이를 부를 때는 "형아"를 쓰지 말고 `{부름}` 자리표시를 씀 (아래 "아이 이름").
- 진짜 기기 테스트는 사용자 몫 — 변경 후 "실기기 확인 필요" 항목을 알려 줄 것.

## 명령
```bash
npm install                      # 최초 1회
npx playwright install chromium  # 최초 1회 (로컬 PC)
node tools/build.js              # 필수: js/css 바꾼 뒤 항상 실행
node tools/serve.js              # 로컬 서버 (기기에서 같은 와이파이로 접속 가능)
node tools/test.js               # 전체 87개 놀이 자동 점검 (태블릿+폰)
node tools/phone-audit.js        # 폰 화면 넘침 점검 (n100 은 알려진 예외)
```
- `build.js`가 생성: `index.html`, `sw.js`, `js/gen/{clips,version,emoji-map}.js`, `js/gen/*.bundle.js`, `assets/e/`, `fonts/`, `css/fonts.css`.
  생성 파일은 직접 고치지 말 것. 충돌 나면 `git checkout -- <생성파일>` 후 다시 빌드.
  - **묶음(번들)**: index.html 은 원본 js 107개 대신 `js/gen/core.bundle.js`(코어+`_shared`)·`games-<탭폴더>.bundle.js` 5개·`version.js`·`clips.js`·`app.js` 만 부름
    (2026-11-06: 파일을 하나씩 꺼내 읽는 대기가 시작 시간의 대부분이라 묶음으로 홈 표시 약 -40%). 원본 `js/core`·`js/games` 는 그대로 고치고 빌드하면 됨.
    묶음 파일도 커밋 대상. 브라우저 오류의 파일명·줄 번호는 묶음 기준 — 묶음 안 `/* ==== 원본경로 ==== */` 표시로 찾을 것.
  - **홈 아이콘 미리 굽기**: 놀이 `icon`·탭·마스코트·홈 버튼의 SVG 를 빌드가 `assets/ep/<슬러그>.webp`(192px) 로 구움(`tools/render-icons.js`, Playwright 필요·없으면 건너뜀).
    `KP.E(문자, 클래스, true)` 가 webp 를 씀(기기가 webp 를 못 읽으면 SVG). 큰 카드(hero)처럼 크게 보이는 곳엔 `true` 를 주지 말 것(흐려짐). `assets/ep/` 도 커밋 대상.
  - 새 이모지를 쓰면 빌드가 `assets/e/*.svg`(새 파일)·`js/gen/emoji-map.js` 를 바꿈 → 커밋 전에 `git status` 로 `??`·` M` 확인해 함께 넣을 것 (두 번 빠뜨려 아이콘이 기기 이모지로 보일 뻔함).
- 오프라인 저장(sw.js): 저장소 하나(`kp-app`) 고정, 파일마다 내용 지문(`?v=지문`). 업데이트 때 지문이 바뀐 파일만 새로 받음
  (예전엔 버전마다 640개 전부 다시 받아 업데이트 직후 렉). 점검: `tools/out/sw-update-test.js`.
  - **받은 내용은 지문을 확인**(다르면 설치 중단 → 옛 버전 유지). 지문은 줄바꿈을 LF 로 맞춰 계산(`.gitattributes` eol=lf) — CRLF 로 계산하면 업데이트가 늘 실패.
  - 화면에 알리는 건 BroadcastChannel("kp-update"). **'준비됐어요'는 activate(넘겨받은 뒤)에 보낼 것** — install 중에 보내서
    화면이 그림을 불러오면 새 서비스 워커가 '대기'에서 안 넘어가 다음 업데이트 때 앱이 안 열림(2026-10-20 시험으로 확인).
  - 업데이트 시험은 서버를 꺼야 진짜 오프라인(Playwright 오프라인은 서비스 워커에 안 걸림). 줄바꿈 다른 사본끼리 비교하지 말 것.
  - 켤 때 화면(index.html)은 **저장본 우선**(인터넷을 기다리지 않음). 예전 '인터넷 3초 기다린 뒤 저장본' 방식은 약한 와이파이에서 켜기가 3초 늦어
    2026-11-06 에 바꿈(`tools/out/boot-slownet.js` 로 3.1초→0.1초 확인). 새 버전은 install 이 새 화면을 저장 → '지금 적용' 또는 다음에 켤 때 반영.
- 축하 화면(celebrate.js)은 각 장면이 '정해진 시간'과 '앞 말이 끝남'을 둘 다 기다림 — 시간만 기다리면 긴 칭찬이 다음 말에 잘림.
  - 놀이에서도 같게: 정답 말 → 다음 판은 `await Promise.all([ctx.wait(ms), KP.voice.say(...)])`. 이어 세기("하나·둘…")도 앞 말이 끝난 뒤 다음.
  - 타이머로 나오는 권유 말("퀴즈도 해 볼까요?" 등)·틀린 뒤 다시 읽기는 `{queue:true}` — 아이가 막 누른 소리를 자르지 않게. 연달아 틀리면 타이머 하나만.
  - 정답 뒤에는 그 판의 다른 누름(사과 세기·👂 다시 듣기)을 막을 것(`solved`).
  - 점검: `node tools/out/sound-probe.js [id...]` — 마구 누르기·손 놓기·나가기 중 '손 안 댔는데 자른 말'을 찾음(실제 음성 파일로 재생).
- 새 코어 파일은 `tools/build.js`의 `CORE` 배열에 순서대로 추가. 게임 파일은 `js/games/**` 에 두면 자동 포함.
- CSP: `script-src 'self'` → 인라인 스크립트·외부 CDN 금지. 외부 라이브러리는 `vendor/`에 넣고(라이선스 파일 동봉) 동적 import.

## 구조
- `js/core/` — kp(이름공간), store(localStorage 래퍼 `KP.store`), settings, audio, voice, ui(게임 틀·win/miss), home(홈·잠금·타이머·부모 게이트), earn(열쇠 별), pages(설정 화면), notebook, paint, celebrate, app(시작).
- `js/games/{play,smart,make,music,bigkid}/` — 놀이 하나당 파일 하나, `KP.GAMES`에 등록.
- `js/games/make/zoo.js` — 색칠 공방 + 2.5D 동물원, 크레파스(직접 칠하기: 부위별 캔버스 → `item.paint`).
- 동물원 보관(`zoo.js` 의 `KP.zooKeep`): 동물은 모두 보관, 동물원에는 일부만(태블릿 18·폰 12, 연못 5 — 실기기 측정 후 조정).
  `item.rest`(집에서 쉬는 중)·`outAt`(마지막으로 나온 시각)·`fav`(👑 단짝, 자동으로 쉬러 가지 않음). 꽉 차면 오래 논 친구부터 쉬기.
  아이 화면에는 영구 삭제 없음(🏠 동물 친구 집에서 놀기/쉬기만) — 영구 삭제는 설정 → 저장된 데이터 → 동물원 정리.
  `KP.db.del` 은 성공 시 undefined, 실패 시 false — 반드시 `=== false` 로 실패를 확인할 것.
- `js/games/make/zoo3d.js` — Three.js r170 (`vendor/three.module.min.js`) 3D 동물원. 점토 배경 그림 6종(`assets/zoo-bg`, 날마다·🏞️ 버튼, `zoo3d:bg`)
  위에 그림과 같은 원근 카메라(bgCam)로 겹쳐 그림. 자동 화질(`zoo3d:q`)·느리면 2D(onSlow)·끊기면 새로(onLost).
  - 🧸 3D 인형 친구 8종(`doll-bake.js` 종 설정·도안 굽기, `doll.js` 불러오기·칠하기): 저장 `{kind:"zoo", tid:"doll", species, img(3D 텍스처 JPEG 768), thumb(정면 그림 PNG)}`.
    도안은 미리 구워 둠(`assets/doll/<종>.bin·-map.png·-lines.png`) — 모델·종 설정을 바꾸면 `node tools/doll-bake.js` 다시 실행.
  - 도안 동물은 Clay 2.0(`zoo-clay.js`: 저장 SVG → 점토 조각, 11종 관절 RIG). 시험판은 `lab/doll`, `lab/zoo`.
- `js/games/make/pizza.js` — 피자 가게(반죽→소스→치즈→재료→굽기→자르기→먹이기→사진). 그림 `assets/pizza`. 만 3세가 톡톡만 해도 느리게라도 다음 단계로 가야 함(막힘 금지).
- `js/games/make/burger.js` — 햄버거 가게(2026-12-25: 주문→굽기→쌓기→꾹 누르기→먹기→사진, 한 판 40~45초). 그림 `assets/burger`(주문서·굽기 `tools/out/newgames4/burger/order/` — `mk.py` 는 임시 그림용이라 진짜 그림을 넣은 뒤에는 돌리지 말 것). 저장 kind "burger"(내 작품 고르기는 pages.js `GAL_KIND`). 유명 햄버거 가게와 닮지 않게.
  피자 가게 다양하게(2026-12-25): 반죽 모양 6·소스 6(반반)·치즈 2·재료 22(🔄 로 그릇 바꾸기). 안 고르면 예전과 같은 동그란 토마토 피자. 새 재료 그림을 넣으면 `assets/pizza/more.svg` 목록으로 켜짐(주문 `tools/out/newgames4/pizza2/order/`).
- `js/games/make/blocks.js` — 블록 와르르. 물리 엔진 matter-js 0.20.0(`vendor/matter.min.js`), 그림 `assets/blocks`. 꾸미기는 40개까지. 느린 기기 화질 낮추기는 카메라가 멈춘 뒤에만(겹치면 화면이 튐).
- **점토 화풍**(2026-12-24 차장 결정: 모든 놀이를 점토 디오라마로): 기준은 `docs/CLAY_STYLE.md`, 함께 쓰는 소품은 `assets/clay`. 소품 색이 이모지와 다른 것이 있어 색깔 문제에는 쓰지 말 것.
  - 1차 묶음 17개(2026-12-25): icecream train candle light mole egg fruit balloon colorpop roulette bubble count add more size memory missing. 놀이 등록에 `art:"clay"` → 그 놀이 안에서만 `KP.E` 등이 점토 그림을 씀(코어 화면은 `KP.Ef`=늘 SVG). 한 문제의 그림은 `KP.clayCls([...])` 로 한 화풍.
    그림은 `assets/<놀이>/`, 탁자 놀이 공용 `js/games/_shared/clay-table.js`, 풍선 물들이기 `js/games/play/_toy.js`, 인형 자세 `node tools/doll-poses.js` → `assets/clay/pose/`. 계획·브리프·검사 기록 `tools/out/newgames4/`(style.md, batch1-brief.md, b1-review-brief.md).
  - 2·3차 묶음 28개(2026-12-25): feed rps croc candy firework fish rocket race simon colororder dots peekaboo sorter spatial maze wipe sort listen animals connect jigsaw drum inst piano xylo dress grow musicbox. 기록 `tools/out/newgames4/`(batch2-brief.md, b2-*.md, b2-rev-*.md). dress·grow·musicbox·fish·rocket·race 의 일부 소품은 코드로 구운 임시 그림(주문 목록 props-sheets2.json).
    음악 놀이는 **소리를 먼저 내고 그림은 다음 장면에** — 누를 때마다 층을 만들었다 없애면 소리가 두 배 늦어짐(실로폰 15→30ms). 관객은 `js/games/_shared/clay-crowd.js`(`KP.clayCrowd`).
  - 4차 묶음 25개(2026-12-25, 아이 작품·글자·획 판정은 그대로 두고 둘레만 점토로): 쓰기·글자 10개는 공부 책상 `js/games/_shared/clay-desk.js`(`KP.clayDesk(ctx,{who,strip})`, 배경 `assets/clay/bg/desk-*.webp`), 그리기·색 7개, 읽기·순서 8개, 내 작품·스티커북은 css/app.css 의 `#g-gallery`·`#g-stickers`. 기록 `tools/out/newgames4/`(batch4-brief.md, b4-*.md, b4-rev-*.md).
  - **그림은 제미나이로도 됨**(코인 없음): `timeout 420 agy --model gemini-4-neon-medium --mode accept-edits --print-timeout 400s -p "<영어 주문>" < /dev/null` — 시간에 `s` 단위 필수. 그림은 요청 폴더가 아니라 `~/.gemini/antigravity-cli/brain/<대화 id>/` 에 저장됨(복사만, 지우지 말 것). 그림 한도는 따로(5시간에 약 11장, 넘으면 429). 3×3 소품 시트·분홍/초록 바탕 따내기 도구 `tools/out/newgames4/gem-art/`(기록 gem-art.md).
  - 축하(celebrate.js, 2026-12-25): 점토 놀이는 장면이 비치는 크림빛 막 + 점토 인형. 단계 올라감+스티커는 "한 단계 올라갔어요!"만 말해 8.5초 → 4.8초("이제 N단계! 최고!"와 스티커 이름 말은 뺌 — 되살리면 약 8초). 말 끝 소식 뒤에도 소리가 나면 더 기다림(최대 1.6초).
  - 보기 저절로 눌림: `ctx.choices` 는 '그 단추에서 누르기 시작한 손가락'만 받음(`KP._ghostTap`, ui.js). `ctx.tap` 일반 단추는 놀이 쪽에서 `KP._ghostTap` 을 쓸 것. 사파리는 '뗀 지 0.7초 안'으로 판단(실기기 미확인).
  - **이모지만 점토로 바꾸면 허전함** — 배경·바닥·만지는 물건·그림자까지 한 장면으로. 웃긴 장면은 첫 판과 가끔만 길게, 콕 누르면 건너뛰기.
- `js/games/make/robot.js` — 변신 로봇(2026-11-14, 아이와 만듦). 친구 일곱(하송 h·삐뽀 p·소방이 f·두두 c·쿵쿵이 d·어흥이 l·깡총이 r), 도구 9가지, 시키기(집)·출동 임무.
  그림은 힉스필드(gpt_image_2_6, 투명 배경)로 뽑아 `assets/robot/*.webp`(약 12MB) — `<친구>-robot/-veh/-eat/-brush/-hello/-t-<도구>` 낱장, `<친구>-tf-veh`·`<친구>-dance` 는 3×2 시트(칸을 넘겨 움직임), `bg-*` 배경.
  원본 PNG·주문서·굽기 스크립트는 `tools/out/robot/hf/`(gitignore: `raw/`, `GEN-BRIEF*.md`, `bake.js`). 새 친구를 넣으려면 같은 이름 규칙으로 그림을 만들고 `ctx.CH`·`ctx.SITS` 에 추가 — 그림이 없는 친구·임무는 자동으로 빠짐.
  하송은 사용자가 전에 만든 캐릭터(슈퍼윙스풍)에서 로고·W 표식을 뺀 것 — 판매 전 유명 캐릭터와 닮음 여부 재확인 필요. 말은 '!' 조각으로 나눠 자연 음성을 붙임(이름·탈것 조각 재사용).
- 홈 버튼 그림(2026-11-28): `assets/icons/<놀이id|TAB-탭id|stickers|gallery|TOP-music>.webp`(힉스필드 스티커 화풍, 320px) — 빌드가 목록을 `KP.ICON_ART` 로 넣고 `KP.art(key, 이모지)` 가 그림 또는 이모지. 새 놀이는 같은 화풍(참고 job 51c8d58e-2e59-485b-a90c-dd5e2a69579a)으로 아이콘을 만들어 둘 것. 원본·굽기: `tools/out/icons/`.
- 놀이 화면 안 작은 단추 그림(2026-11-28, Gemini 시안 '미니 스티커 팝'): `assets/ui/<key>.svg` 58개 → `KP.UI_ICONS`, `KP.ui(key, 이모지)`. 단추·탭·도구·표시에만 쓰고 놀이 내용 그림에는 쓰지 말 것.
- 놀이 내용 그림(이모지 494개): 빌드가 `tools/emoji-gem/<slug>.svg`(Gemini 스티커 화풍, 검수 통과 481개)를 Fluent 보다 먼저 씀. 손 모양 등 13개는 Fluent 유지.
  새 이모지를 쓰면 Fluent 로 나옴 → 같은 화풍으로 그리려면 `tools/out/icon-design/emoji-run.js`(agy 로 Gemini 호출, `[[slug,이모지,설명]]` json 을 인자로) 후 `review.js` 로 나란히 검수.
- 낱말 그림 카드: `assets/cards/<로마자>.webp` 25장(받침 낱말, 같은 스티커 화풍) — `KP.hangul.CARDS`/`card()`, 못 읽으면 이모지(addEventListener). 원본 `tools/out/cards/`.
- 공부 탭은 `catalog.js` 의 `KP.SUBS.study` 로 숫자·한글·영어 칸을 나눔(새 공부 놀이는 칸 목록에도 넣을 것).
- 앱 안 음성 파일: `voice-clips.tsv` 주소에 `assets/voice/<이름>.wav|mp3` 를 쓸 수 있음(예: '셋' — "하나, 둘, 셋!"에서 잘라냄. 한 글자 낱말은 ElevenLabs 가 영어로 읽기도 함 → 문장 속 음성에서 잘라 쓰기).
- `js/games/smart/storybook.js` — 동화책(2026-12-06). 책장 → 책 읽기(문장마다 읽고 색 표시, 밀어 넘기기, 콕=다시 읽기, 4초 가만있으면 다음 장).
  책 데이터는 파일 안 `BOOKS`(pages[0]=표지). 그림 `assets/books/<책id>/NN.webp`(00 표지, 960px). `{이름}` 은 문장 **맨 앞**에만(이름 음성+문장 음성 이어 붙임), 이름 없으면 "우리 친구는"(2026-12-13 — "우리 친구 아빠랑"이 '친구의 아빠'로 들려 바꿈, 점검 `tools/out/noname-check.js`).
  새 책 만들기(약 16크레딧): `tools/out/book/` — `<책>.json`(문장·장면 설명) → 주인공 참고 job(아이 a8bba3f1-…, 칫솔·설탕 벌레 ef9bf308-…)으로 4:3 장면 생성
  (**장면에 나오는 캐릭터의 참고 그림만** 줄 것 — 다 주면 모든 장에 모든 캐릭터가 나옴) → `dl.sh`·`sheet.js` 로 받아 검수 → `python bake.py <책>` → `voice-need.js <책>.json` 로 없는 음성 조각 → 녹음·글자 대조 → tsv.
  **책 음성은 '들려주는 말투'**(차장 확인 2026-12-06): 목소리는 앱과 같은 Hana, 보내는 문장에만 `...`·`,`·`!` 를 넣어 쉬며 읽게(tsv 열쇠는 원래 문장).
  예: 열쇠 "그런데 이 사이에서 작은 소리가 들려요." ← 보낸 글 "그런데... 이 사이에서, 작은 소리가 들려요." 글자 대조는 문장부호·띄어쓰기 빼고. `~` 는 쓰지 말 것(읽힐 수 있음).
  목록 `voice2-<책>.json`([열쇠, 보낸 글]), 검사 `vcheck2.js`(책 문장이 새 음성으로 이어지는지).
  **녹음 뒤 반드시 `show_generation_by_ids` 가 돌려준 '실제 보낸 글'을 파일(`<책>-vsent.tsv`)로 적어 목록과 스크립트 대조** —
  보내기 전 목록이 맞아도 보내는 과정에서 글자가 바뀐 적 있음(2026-12-06 11권: "동그럳게"·"번첝" 2건, 8권 "쌩쌩"→"쌌쌌", 9권 "화르륵"→"화르륙" 4건 → 다시 녹음). 받침 있는 드문 글자(륵·쌩 등)에서 잘 틀림 — 대조는 생략하지 말 것.
  새 등장인물은 먼저 참고 그림 한 장(인물들 나란히)을 만들고, 장면에 안 나오는 인물은 "NOT in this scene" 으로 적기. 한 장에 3줄도 됨(글 칸은 책의 최대 줄 수만큼 확보).
  아이가 변기에 앉은 장면·옷 벗는 장면은 안전 검사(nsfw)에 걸려 안 만들어짐(2권 쉬야, 2026-12-06) → 처음부터 '변기 옆에 선 모습'·'얼굴만 크게' 로 그릴 것.
  목욕 장면(bath, 2026-12-13): '어깨까지 거품'은 한 번 nsfw → '거품이 턱까지, 머리만 보임'(`bath-safe.js`)으로 통과. 욕조 밖은 큰 수건으로 감쌈. nsfw 는 크레딧이 안 빠짐(추정, 잔액 계산).
  녹음 요청에 한글을 `\uXXXX` 로 손수 바꿔 적으면 글자가 바뀜(bath: 썼→썰, 어떡해→어땡해) — 스크립트 출력 한글을 그대로 붙일 것.
  옷을 거꾸로 입어 그림이 등에 가야 하는 장면은 "worn BACKWARDS" 라고 쓰면 그림이 가슴에 나옴(dress 4·5장 2번 실패) → '거꾸로'를 빼고 프롬프트 맨 앞에 "REAR VIEW: 카메라가 아이 등 뒤, 얼굴은 옆모습만"으로 구도를 정할 것.
  소품(공 등)은 모든 장에 생김새를 못박을 것 — "orange ball" 만 쓰면 축구공·농구공으로 바뀜(road). 녹음 글자 사고는 된소리 받침에서도 남(road: 번쩍→번착, shy: 찡긋→챡긋 — 책마다 1~2건 꼭 나옴). 받침 ㅎ 도 잘 틀림(sea 파랗고→파랑고, season 노랗게→노랑게·춥지→쵥지).
  공통 문구 "그 밖의 생물 없음"이 있으면 장면에만 나오는 작은 생물(매미·잠자리)은 "The one exception: ONE small …" 으로 따로 허용(season). 실내 장면(기차 안)에서 mk.js 가 "train NOT in this scene" 을 붙이면 "INSIDE the train car" 로 바꿀 것(train).
  다음 장(▶·왼쪽으로 밀기)은 그 장을 끝까지 읽어 준 뒤에만 됨(`ctx.sbHeard`, 버튼 흐림 `.wait`) — 아이가 연타로 건너뛰어서(2026-12-13 차장 요청). 이전 장·읽은 장은 자유. 점검 `tools/out/sb-nextlock.js`.
  새 책을 넣을 때(2026-12-24 부터): `storybook.js` 의 `SHELVES`(책장 그림 칸)·`QUIZ`(읽은 뒤 퀴즈)에도 등록하고, 작은 표지 `assets/books/<책>/t.webp`(가로 400px)를 만들 것.
  책장(.sb-shelf, 스크롤 grid)은 `grid-auto-rows:max-content` 필수 — 없으면 책이 화면보다 많아질 때 표지 카드가 납작한 띠로 눌림(37권 때 실기기에서 발견). 책을 넣은 뒤 책장 화면도 확인(`tools/out/shelf-shot.js`, 카드 높이 출력).
  보정 문구를 모든 장에 똑같이 붙이면 원고 동작·표정과 부딪힘(sea: '두 손으로 등딱지 잡기' vs '가리키기') → 장마다 덧붙인 글을 출력해 확인.
  보정 스크립트가 원고 낱말로 소품 설명을 덧붙일 때 "No finish line" 같은 부정문에도 걸림(lose) → 보내기 전 장마다 덧붙인 글을 눈으로 확인.
  가위로 머리 자르는 장면은 "빗으로 머리카락을 머리 위로 들어 올려 그 끝을 자름"으로 쓸 것 — 그냥 쓰면 가위 끝이 얼굴 쪽으로 옴(haircut 8장). 다시 그릴 때 공통 안전 문구와 새 자세가 부딪히지 않게.
  `show_generation_by_ids` 결과가 크면 파일로 저장됨 → 그 파일에서 스크립트로 vsent 를 만들면 손 옮김 실수가 없음.
  그래도 요청이 `\uXXXX` 로 바뀌어 나가 틀린 적 있음(dentist: 슉→쉉) → 녹음 뒤 대조는 절대 생략 금지(`dentist-vsentchk.js` 는 글자 번호도 찍음). 다시 녹음하면 `<책>-vsent.tsv` 의 틀린 옛 줄은 지울 것(`add.js` 가 멈춤).
  **캐릭터 대사**(세균·벌레 등 작은 악당): 같은 Hana 녹음을 `node tools/voice-pitch.js 입력.mp3 assets/voice/book-<책>-<이름>.wav 1.35` 로 높게(차장 선택 "C").
  대사와 해설이 한 문장에 섞이면 나눠 녹음("설탕 벌레들이" 해설 + "으악, 미끄러워!" 대사 → tsv 에서 합친 문장 줄은 지움, 낱말 단위로 이어 붙음). 칫솔 같은 착한 친구는 아직 이야기꾼 목소리.
- `js/games/smart/myname.js` — 내 이름 쓰기(2026-12-13, 공부 탭 한글 칸): 이름 퍼즐(글자 카드 차례대로 콕) → 쓰기 공책 엔진으로 모든 글자 따라 쓰기·흐린 글씨·혼자 쓰기(`it.modes`) → 혼자 쓴 획으로 이름표(`KP.db` "art", kind "myname", `nk`=이름 FNV — 내 작품에도 보임).
  이름이 없거나 한글 1~4글자가 아니면 '이름을 넣어 주세요'(어른 단추 → 설정 이름 칸). 글자 획은 hwrite.js 의 `KP.hangulWrite`. 엔진 훅(`setup/start/showBook/onCell/onDone/bookBtn`)은 notebook.js 머리말. 점검 `tools/out/myname-check.js`(MN_NAME=시험 이름).
- `js/games/bigkid/maze.js` — 미로 + 술래 도전(BFS 추적, 속도 자동 조절 `maze:chaseK`).
- 틀림·도움 규칙(2026-12-24, 자세한 것은 `docs/GAME_API.md`): 놀이마다 `hardMiss`(기본 2) — 한 판에 그만큼 틀리면 힘든 판. 두 번 틀리면 정답이 반짝이고, 힘든 판이 이어지면 단계가 내려감. `ctx.miss(el,msg,{quiet,noLevel})`·`ctx.hint(fn,msg,{dest})`.
- 내 작품은 `KP.db.all("art")` 로 통째로 읽지 말고 `KP.works.ofKind/metas/thumb` 를 쓸 것(300장일 때 13초 걸렸음).
- 판 순서 기억: 돌봄 놀이 `care:<id>:n`, `floatsink:n`. 변신 로봇은 시키기→도구→시키기→출동(절반은 아이가 시키는 판).
- 쓰기 공책(notebook.js)은 획마다 절반 이상을 직접 그어야 완성([다 썼어요]는 25%) — 겹치는 획(a·u)이 첫 획만으로 끝나던 문제. 점검 `tools/out/round3/study-first.js`.
- 로봇 임무 그림 `assets/robot/x-*.webp` 는 `tools/out/round3/art-bake.js` 로 구움. `tools/out/robot/hf/bake.js` 는 assets/robot 을 비우므로 그 뒤 다시 구울 것.
- 악기 소리: `tools/make-sounds.js`(CC0 녹음, `assets/sounds/LICENSES.md`). 시험할 때는 출력 폴더를 인자로 줄 것. 이모지 CSS 에서 변수 이름 `--r` 은 겹치니 쓰지 말 것.
- `css/app.css`, `css/games/*.css`.
- **홈 = 점토 마을**(2026-12-25 차장 결정, `js/core/village.js`): 집 6채 = 탭 6개(열린 집 낮·잠긴 집 밤, 잠긴 집은 예전 탭과 같은 `gate.ask`), 기차 3칸(또 하자·오늘의 놀이·새 놀이), 집 안 = 나무 선반에서 놀이 고르기. 놀이에서 나오면 그 집 안, 앱을 새로 켤 때만 마을(`KP.goVillage`/`KP.goCat`).
  그림은 `node tools/home-art.js` 가 기존 그림을 합쳐 `assets/home/` 에 구움(원본이 바뀌면 다시). 집 6채 원본은 `tools/home-src/house-<탭id>.png`(제미나이 그림, 2026-12-25). 시안·측정 기록 `tools/out/newgames4/home-mock/`, 작업 사본 기록 `home-build.md`.
- 홈 메뉴: 탭 6개(`KP.CATS`, id 는 잠금 설정과 묶여 있어 바꾸지 말 것). `name` 은 화면·음성용, `short` 는 폰(세로·가로)에서 보이는 짧은 이름.
  탭 안 순서는 `catalog.js` 의 `ORDER_HINT`(쉬운 것 → 어려운 것), 탭 소속은 각 놀이 파일의 `cat`. 놀이 아이콘은 서로 겹치지 않게.

## 잠금·시간 시스템 (건드릴 때 주의)
- 부모 게이트: `KP.gate.adult()` — 4자리 PIN(설정 시) 또는 날짜 문제. "잊었어요"는 5초 누르면 날짜 문제로.
- 열쇠 별(`js/core/earn.js`): 잠기지 않은 카테고리 놀이를 '깨끗이' 이기면 별 → 다 모으면 문 열기 → `gate.unlockFor(분, "earn")`.
  찍어 맞히기·6초 내 연타·같은 놀이 상한(`earnPerGame`, 별 수 기준)은 제외. 하루 상한 `earnCapMin`.
- 하루 사용 시간·잘 시간이 항상 우선(`KP.timeLeft`). 2분 무조작 시 시간 멈춤. 마지막 판 처리 `KP.lastRound`.
- 설정 마이그레이션은 `settings.js`의 `ver` 로 관리 (현재 2).

## 음성 (자연 음성 클립)
- `tools/voice-clips.tsv` (문장<TAB>…<TAB>cloudfront URL) → 빌드 시 `js/gen/clips.js`. 없는 문장은 기기 TTS로 대체됨.
- 새 문장 생성: Higgsfield MCP `generate_audio`/`generate_audio_batch`
  - model `text2speech_v2`, variant `elevenlabs`, voice_type `preset`, voice_id `c25f78a0-714e-42af-8da3-a399cef94968`
  - 1개 약 0.15 크레딧. 429(속도 제한) 나면 한 번에 3개 이하로.
  - **반드시** 보낸 문장과 필요한 문장 목록을 스크립트로 글자 단위 비교한 뒤 tsv에 추가 (과거 "펭귄을"→"폭귤을" 오타 사고, 2026-11-28 347개 중 3개 오타 — 비교로 잡아 다시 만듦).
  - 한 번에 3개까지만 동시 처리(넘치면 "Rate limit" 로 그 항목만 실패, 크레딧 안 듦) → 5개씩 보내고 끝나길 기다린 뒤 다음.
  - 기기 목소리 전수 점검(2026-11-28 347개 채움): `W=0..3 N=4 node tools/out/voice-miss.js`(실제로 돌려 봄, 무작위라 2~3번) + `voice-static.js`(코드 속 문장)
    → `devvoice-merge.js` → `devvoice-segs.js` → `devvoice-final.js`(놀이별 목록 new-voice/*.txt 와 바뀌는 문장 펼치기 합침) → `devvoice-final.tsv`.
    음성은 '!?.' 로 끊은 조각 단위로 찾으므로 조각으로 만들 것. 숫자는 읽는 대로("1부터 8까지" → "일부터 팔까지") 보내고 tsv 에는 코드 글자 그대로.
- 코드에서 `KP.voice.say("문장")` 의 문장은 tsv 문장과 정확히 같아야 클립이 재생됨.
- **아이 이름**: 문장에 `{부름}` → `KP.who()` 가 "동훈아," / "근호야,"(받침 자동)로 바꾸고, 이름이 없으면 뺌. 예: `"{부름} 퍼즐 박사!"`.
  - 이름 칸에 성까지 넣어도(예: 3글자 + 흔한 성, 4글자 + 남궁 등) 부를 때는 성을 뺌(`KP.kid.given()`) — "김하늘아" 대신 "하늘아". 쓰기 놀이(이름 쓰기)는 `KP.kid.name()` 으로 성까지. 점검 `tools/out/surname-check.js 이름…`.
  - 음성은 [이름 음성] + [공용 문장 음성]을 이어 재생 → 공용 문장("퍼즐 박사!")만 tsv 에 있으면 됨.
  - 미리 만든 이름 음성은 `settings.js` 의 `NAME_VOICES` 에 **이름을 FNV 해시로만** 적어 둠(공개 저장소에 이름 글자가 안 보이게). 이름 칸에 그 이름을 넣으면 자연 음성으로 부름.
    - 새 이름 추가: "OO아~"/"OO야~", "OO이"/"OO" 음성 2개 생성 → 글자 비교 → `fnv("OO")` 키로 NAME_VOICES 에 추가 (tsv 에는 넣지 않음).
  - 그 밖의 이름은 voice.js `sayMixed` 가 [자연 음성 앞부분] → [이름만 기기 목소리] → [자연 음성 뒷부분]으로 이어 말함.

## 사용 통계 (익명, 놀이 보완용 — 2026-11-07)
- `js/core/stats.js`: 앱 켬·놀이 열기/나감(초)·이김/틀림/단계·문 열기·오류·주요 설정 변경을 기기에 모았다가 인터넷 될 때 `KP.STATS_URL/e` 로 묶어 보냄.
  이름·사진·소리·위치는 안 보냄(이름은 있음/없음만). 설정 `stats`(기본 켜짐) 끄면 모은 것도 지우고 기기번호 새로. 점검: `tools/out/stats-test.js`.
- 서버: `server/`(Cloudflare Worker + D1). 주소는 `.env` 의 `KP_STATS_URL` → 빌드가 `js/gen/version.js` 의 `KP.STATS_URL` 로 넣음(빈 값이면 아무것도 안 보냄).
  CSP connect-src 에 `https://*.workers.dev` 허용. 집계 Excel: `node tools/stats-report.js [일수]` (`.env` 의 `KP_STATS_KEY`).
- 서버 코드를 바꾸면 `node server/test/worker.test.mjs`·`node server/test/compat.test.mjs`(지금 깔린 앱·옛 앱 묶음과 집계가 원본과 같은지). 배포는 차장 확인 뒤(`server/README.md`).
- 놀이 코드는 손대지 않음 — `KP.open`/`KP.home`/`KP.level.save`/`KP.gate.unlockFor`/`KP.settings.set` 을 감싸서 알아냄. 이 함수들 이름·역할을 바꾸면 stats.js 도 확인.

## 테스트 습관
- 모든 놀이 화면 한눈에 보기: `tools/out/round3/shots-all.js W N` 을 나눠 돌린 뒤 `sheets.py`. 화면을 찍는 스크립트는 `KP.gate.unlock()` 을 불러야 잠금 화면이 안 찍힘.
- 전체 점검은 놀이 id 를 5묶음으로 나눠 `test.js` 를 동시에 돌리면 빠름. 빈 화면·밤 배경에서 글자가 읽히는지도 볼 것.
- 기능 변경 후: build → test.js → 필요 시 Playwright 스크린샷(태블릿 1180×820, 폰 390×844)으로 눈 확인.
- 임시 점검 스크립트는 `tools/out/`(gitignore)에 두기.
- **누르기 시험은 마우스가 아니라 손가락(touch)으로도** — 누르는 순간 새로 나타난 단추·물건이 손 뗄 때의 click 을 받아 저절로 눌림(2026-12-25 아이스크림 덩이가 도로 빠짐·피자 오븐·블록 와르르). CDP `Input.dispatchTouchEvent` 로 80~150ms 눌렀다 떼기. 막을 때는 '나타난 뒤 새로 누른 것인가'로 판단(`e.detail` 은 손가락에서 0일 수 있음).
- 여러 팀이 함께 일할 때 임시 스크립트는 `tools/out/<자기 폴더>/` 에만(%TEMP% 에서 이름이 겹쳐 덮어쓴 일이 있었음).
- 말이 서로 잘리는지는 진짜 음성을 틀어 놓고 잴 것. 점검 도구는 일부러 말을 끊어 보고 잡히는지부터 확인(2026-12-25: 끊김을 못 잡는 도구로 "없음"이 나왔음).

## 2026-12-25 깊은 점검에서 바뀐 공용 규칙 (기록 `tools/out/newgames4/deep/*.md`)
- `ctx.tap` 단추는 이제 스스로 `KP._ghostTap` 을 검사함(저절로 눌림 방지). 직접 단 `addEventListener("click")` 는 놀이 쪽에서 넣을 것. `_ghostTap` 은 pointerup 의 종류도 기억(새 사파리는 손가락 click 을 mouse 로 냄).
- `ctx.say(문장, 옵션, {queue:true})` — 타이머 말·권유 말은 줄 세우기. 말 잘림 전수 점검: `node tools/out/newgames4/deep/probe/sp.js <이름> 1 [id…]`(실제 음성, 호출 위치까지 기록).
- 빈 곳 톡 반응: play 폴더는 `KP.toy.poke`(`_toy.js`), bigkid·band 는 `KP.poke`(`_shared/poke.js`). `.item` 등장 움직임이 붙은 요소는 `U.replay(el,"jump")` 가 안 보임 → `el.animate`.
- 끌기: `_shared/drag.js` 가 `KP.drag` 를 감싸 집는 순간 등장 움직임을 끝냄(나타나자마자 집어도 손가락을 따라옴).
- 놀이 start() 에서 구석 친구 자세를 되돌릴 것(정답 직후 나가면 만세로 굳음) — `ctx.desk.crowd.reset()` 등.
- 3D 인형 무대(`_shared/clay-stage.js`): 고화질(0단계)은 예전 배율 그대로, 느린 것이 측정될 때만 점 수 상한(170만)·30장 제한. **0단계에 상한을 걸면 옛 iPad 에서 눈·코 선이 뭉개짐**(stagerev.md). 조각 치우기는 `setTimeout`(놀이를 나가도 지워지게).
- 인형 번짐 지도 미리 굽기: `assets/doll/<종>-bleed.bin`(`node tools/doll-bake.js --bleed`), 1.2초 안에 못 읽으면 예전 계산.
- 입력칸은 `user-select:text`(옛 iOS 타자), 소리 풀림은 pointerup·touchend·click 에도.
- 쓰기 공책 [다 썼어요] 기준은 '전체 70% + 획마다 50% + 획마다 직접 25%'(nbcheck.md — 65%로 낮출지는 차장 결정 대기).
- **업데이트 화면·이어 받기**(2026-12-25 저녁, 미배포 시 git log 확인): sw.js 는 받은 파일을 임시 저장소에 두어 끊겨도 다음에 이어 받음(`deep/swinstall-final.patch` 적용, 시험 `KP_ROOT=… node D:/hasung/kp-sw-wt/tools/out/swtest/all.js` — 먼저 `git archive HEAD | tar -x -C tools/out/head`).
  화면(app.js): 받는 중 알림은 홈에서만·진행 막대, 멈추면 이유(`fail.why` net/full/mix), 다 받으면 '새 놀이가 도착했어요' 창(소식은 `tools/whatsnew.txt` 위 3줄 — **배포 때마다 고쳐 쓸 것**), '나중에'는 그 실행 동안 다시 안 물음, 적용 뒤 처음 켤 때 알림(`ver:seen`).
  인터넷이 돌아오면(online) 업데이트·목소리 받기를 이어서. 설정 맨 아래: 새 버전 확인·인터넷 없이 쓰기 준비 상태(`KP.checkUpdate`·`KP.offlineReport`). 화면 점검 `tools/out/newgames4/upd/shot.js`, 오프라인 전수 `upd/offall.js 0..2`.
  2차 보강(제미나이 지적 검증, `tools/out/newgames4/upd/swfix/report.md`): **저장 실패는 하나라도 설치 중단**(옛 버전 유지, `fail:full`), 설치 중 표시 `__kp_installing__`(정리와 다음 설치가 겹치지 않게), 실패한 버전의 `?v=` 코드 파일은 다음 설치 시작 때 치움, `ready.miss`(빠진 파일 수). 시험은 `swfix/all2.js`(all.js [3]은 브라우저 자동 확인과 경주해 가끔 실패) + `swfix/t1~t4.js`. 그림은 지문 없는 주소라 "옛 버전인데 그림 일부만 새 것"은 설계상 남음.
- **만들고 와르르 계열**(2026-12-25 밤): 새 놀이 5종 `js/games/make/{domino,marbles,caketower,sand,snow}.js` — 틀린 답 없음·만든 것은 남음(`KP.store` + 📸 사진은 `KP.db` art, kind=놀이 id, 설정 '내 작품'의 `GAL_KIND`)·마지막 큰 장면. 진짜 그림은 각 파일 위쪽 `const ART = [...]`(caketower 는 `EXTRA`, blocks 는 `ART2`)에 이름을 적어야 쓰임(없는 파일을 찔러 보면 404 로 test.js 실패). 그림 대기열·굽기: `tools/out/newgames4/phys/art/{run.sh,bake.py,report.md}`, 주문서 `phys/<id>/order.md`·`blocks-up/order.md`.
  블록 와르르: 📸 사진·내 블록 선반(최근 12)·↩ 다시 세우기(`blocks:last`), 부수는 친구 6종, 낮/밤(`blocks:night`), 높이 보상, 다시 보기, 따라 쌓기(`blocks:guide`, 도안 5), 세 번째 재료 쪽(얼음·젤리·바퀴 — 쌓는 중엔 보통 블록, 와르르 때만 성질 다름).
- **업데이트 소식**: `tools/whatsnew.txt`("## 날짜" 묶음, 맨 위가 이번 버전) → `KP.NEWS`/`KP.NEWS_LOG`. 배포할 때마다 맨 위에 묶음 추가. 설정 → 소리의 '최근 기기 목소리로 나온 말'(`KP.voice.whyLog()`, 이유 none/net/disk/fail/off). 커밋 검토 훅의 제미나이 모델은 `agy models` 에 있는 이름이어야 함(없어진 이름이면 검토가 조용히 실패).
- 아직 안 넣은 것(차장 결정·실기기 확인 대기): 통계 서버 새 코드(`server/`, 미배포), 용량 줄이기(size.md), 시험판 5종(`lab/salon·carwash·laundry·cake·kimbap`, 임시 그림).

## 보류 중인 아이디어 (사용자가 요청하면)
- Higgsfield 3D 소품(동물원 2단계), 서버 기능(가족 동기화 등), 앱스토어 준비(학교종·곰 세 마리 곡 교체, 라이선스 고지, 음성 자체 호스팅, 부모 확인 묶기 — `tools/out/ai-review/` 의 Gemini·Codex 판매 검토 참고).
