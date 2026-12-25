/* 그림 그리기 — 크레용·사인펜·무지개펜·반짝이펜·도장·지우개
   - 고해상도 캔버스(종이 층 + 그림 층), 굵기 3단계, 색 14가지, 종이 4종
   - 되돌리기 최근 20번(획을 기록해 다시 그림 → 메모리 적게 씀), 다 지우기(꾹)도 되돌리기 가능
   - 💾 저장 → 내 작품(kind "draw"), 나갈 때·그리다 멈출 때 자동 임시저장 → 다시 들어오면 복원
   - 갤러리 '이어 그리기'(KP.pendingDraw) 지원
   - (2026-12-24) 🪄 살아나라: 내 그림이 음악에 맞춰 춤춤 · 부탁 종이: 동물 친구가 "당근! 그려 주세요!" → 그려서 저장하면 냠냠/고마워요
     그림 지키기: 화면을 여러 번 돌려도 작아지지 않게(돌리기 전 그림을 기억), 이어 그리기 전에 저장 안 한 그림은 내 작품에 먼저 저장 */
"use strict";
KP.game({
  id: "draw",
  icon: "✏️",
  name: "그림 그리기",
  cat: "make",
  bubble: false,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("draw", `
      .dw{flex:1;min-height:0;display:grid;gap:10px;padding:2px 12px 12px;
        --tb:clamp(50px,8.4vh,70px);--sw:clamp(38px,6.2vh,52px);--ab:clamp(50px,8vh,64px);
        grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto;
        grid-template-areas:"tools board pal" "sizes board acts"}
      .dw .board{grid-area:board;margin:0;min-width:0;border:4px solid #fff;box-shadow:0 7px 0 rgba(47,58,102,.13),0 0 0 2px rgba(47,58,102,.06)}
      .dw-tools{grid-area:tools;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center}
      .dw-sizes{grid-area:sizes;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center}
      .dw-pal{grid-area:pal;display:grid;grid-template-columns:repeat(2,var(--sw));gap:9px;align-content:center;justify-content:center}
      .dw-acts{grid-area:acts;display:grid;grid-template-columns:repeat(2,var(--ab));gap:9px;justify-content:center}
      .dw-tool{width:var(--tb);height:var(--tb);border-radius:20px;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.14);
        font-size:calc(var(--tb) * .56);display:flex;align-items:center;justify-content:center;position:relative;transition:transform .15s,background .15s}
      .dw-tool .e{margin-top:-6px}
      .dw-tool::after{content:"";position:absolute;left:24%;right:24%;bottom:6px;height:7px;border-radius:4px;background:var(--c,transparent)}
      .dw-tool.sel{background:#fff3bf;box-shadow:0 0 0 4px var(--sun),0 5px 0 #d9a000;transform:scale(1.08)}
      .dw-tool:active{transform:translateY(3px)}
      .dw-size{width:var(--ab);height:var(--ab);border-radius:50%;background:#fff;box-shadow:0 4px 0 rgba(47,58,102,.14);display:flex;align-items:center;justify-content:center}
      .dw-size i{display:block;border-radius:50%;background:var(--c,#333)}
      .dw-size.sel{box-shadow:0 0 0 4px var(--sun),0 4px 0 #d9a000;background:#fff3bf}
      .dw-sw{width:var(--sw);height:var(--sw);border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.14);transition:transform .12s}
      .dw-sw.light{border-color:#e4e8f2}
      .dw-sw.sel{transform:scale(1.16);box-shadow:0 0 0 4px var(--ink),0 4px 0 rgba(0,0,0,.14)}
      .dw-sw.myPaint{position:relative;border-color:#ffe7a3}
      .dw-sw.myPaint .tag{position:absolute;right:-9px;top:-9px;font-size:calc(var(--sw) * .36);line-height:1;pointer-events:none}
      .dw-sep{grid-column:1/-1;height:3px;margin:1px 4px;border-radius:3px;background:repeating-linear-gradient(90deg,#c9d2e6 0 6px,transparent 6px 11px)}
      .dw-pal.mine3{grid-template-columns:repeat(3,var(--sw))}
      .dw-stamp{width:var(--sw);height:var(--sw);border-radius:14px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);font-size:calc(var(--sw) * .7);display:flex;align-items:center;justify-content:center}
      .dw-stamp.sel{background:#fff3bf;box-shadow:0 0 0 4px var(--sun)}
      .dw-act{width:var(--ab);height:var(--ab);border-radius:18px;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.14);font-size:calc(var(--ab) * .55);display:flex;align-items:center;justify-content:center;position:relative}
      .dw-act:active{transform:translateY(3px)}
      .dw-act.save{background:var(--cat);box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000)}
      .dw-act.off{opacity:.4}
      .dw-act.live{background:#e9dcff;box-shadow:0 5px 0 #a98be0}
      /* 🪄 살아나라: 그림 층만 움직임 (종이는 그대로) */
      .dw-board canvas.live{transform-origin:50% 90%;will-change:transform}
      .dw-board canvas.live0{animation:dwHop .5s ease-in-out infinite}
      .dw-board canvas.live1{animation:dwSway .9s ease-in-out infinite}
      .dw-board canvas.live2{animation:dwJelly .8s ease-in-out infinite;transform-origin:50% 60%}
      .dw-board canvas.live3{animation:dwFly 1.5s ease-in-out infinite;transform-origin:50% 50%}
      @keyframes dwHop{0%,100%{transform:scale(1.03,.95)}50%{transform:translateY(-7%) scale(.97,1.04)}}
      @keyframes dwSway{0%,100%{transform:rotate(-5deg) scale(.95)}50%{transform:rotate(5deg) scale(.95)}}
      @keyframes dwJelly{0%,100%{transform:scale(1.05,.93)}50%{transform:scale(.93,1.05)}}
      @keyframes dwFly{0%,100%{transform:translate(-4%,2%) rotate(-4deg) scale(.9)}50%{transform:translate(4%,-4%) rotate(4deg) scale(.96)}}
      .dw-paperIco{width:62%;height:62%;border-radius:6px;border:3px solid #fff;box-shadow:0 0 0 2px #c9d2e6}
      .dw-heart{position:absolute;z-index:4;font-size:44px;pointer-events:none;animation:dwHeart 1.4s ease-out forwards}
      @keyframes dwHeart{from{transform:translate(-50%,0) scale(.4);opacity:1}to{transform:translate(-50%,-150px) scale(1.2);opacity:0}}
      .dw-shake{animation:wobble .4s}
      /* 태블릿 가로: 색 51 → 64px (2줄 → 3줄 칸, 2026-11-09 2라운드) */
      @media (orientation:landscape) and (min-height:500px){ .dw{--sw:clamp(52px,7.8vh,64px)} .dw-pal,.dw-pal.mine3{grid-template-columns:repeat(3,var(--sw))} }
      @media (min-aspect-ratio:1/1){ .dw-act.live{grid-column:1/-1;width:100%;order:9} }
      @media (max-aspect-ratio:1/1){
        .dw{gap:8px;padding:2px 10px 10px;--tb:min(calc((100vw - 70px) / 6),64px);--sw:min(calc((100vw - 74px) / 7),50px);--ab:min(calc((100vw - 90px) / 7),56px);
          grid-template-columns:auto 1fr;grid-template-rows:auto auto minmax(0,1fr) auto;
          grid-template-areas:"tools tools" "sizes acts" "board board" "pal pal"}
        .dw-tools{flex-direction:row;gap:8px}
        .dw-sizes{flex-direction:row;gap:6px}
        .dw-pal,.dw-pal.mine3{grid-template-columns:repeat(7,var(--sw));gap:8px}
        .dw-acts{grid-template-columns:repeat(5,var(--ab));gap:8px;justify-content:end}
      }
      /* 태블릿 세로(큰 세로 화면, 2026-11-09): 폰 규칙 그대로라 색 50·단추 56px → 64px 이상 */
      @media (orientation:portrait) and (min-width:700px){
        .dw{--tb:72px;--sw:64px;--ab:64px;padding-top:8px}
        .dw-pal,.dw-pal.mine3{grid-template-columns:repeat(7,var(--sw));gap:10px 14px}
      }
      /* 폰 세로(2026-11-08): 도구 6 + 굵기 3 + 단추 4 를 한 줄 5칸씩 3줄로(가운데 맞춤) → 모두 폰에서 64px 안팎.
         (도구·굵기·단추 묶음은 display:contents 로 풀어서 .dw 의 10칸 격자에 2칸씩 차지) */
      @media (orientation:portrait) and (max-width:480px){
        .dw{--ab:clamp(46px,min(calc((100vw - 64px) / 5),7.7vh),72px);--tb:var(--ab);--sw:clamp(46px,min(calc((100vw - 64px) / 5),7.7vh),72px);
          gap:6px;padding:2px 8px 8px;grid-template-columns:repeat(10,minmax(0,1fr));grid-template-rows:repeat(3,auto) minmax(0,1fr) auto;grid-template-areas:none}
        .dw-tools,.dw-sizes,.dw-acts{display:contents}
        .dw-tools > *,.dw-sizes > *,.dw-acts > *{grid-column:span 2;justify-self:center}
        .dw-acts > :nth-child(2){grid-column:2 / span 2}
        .dw-tool{border-radius:18px}
        .dw-tool.sel{transform:none}
        .dw .board{grid-column:1 / -1;grid-row:4}
        .dw-pal,.dw-pal.mine3{grid-column:1 / -1;grid-row:5;grid-template-columns:repeat(5,var(--sw));gap:6px 8px}
      }
      @media (orientation:landscape) and (max-height:500px){
        /* (2026-11-09) 단추 44px → 도구 64px·색·굵기·단추 56px (키 작은 폰은 조금 작게). 내 물감이 많으면 색 칸만 위아래로 밀기
           (2026-11-09 2라운드) 색·굵기·단추도 64px (844×390 기준) */
        .dw{gap:6px 8px;padding:0 10px 8px;--tb:min(16.5vh,64px);--sw:min(16.5vh,64px);--ab:min(16.5vh,64px)}
        .dw-tools{display:grid;grid-template-columns:repeat(3,var(--tb));gap:8px;align-content:center;justify-content:center}
        .dw-tool{border-radius:16px}
        .dw-tool.sel{transform:scale(1.04)}
        .dw-sizes{flex-direction:row;gap:8px}
        .dw-pal,.dw-pal.mine3{grid-template-columns:repeat(4,var(--sw));gap:6px;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:5px;align-content:start}
        .dw-acts{grid-template-columns:repeat(4,var(--ab));gap:6px}
        .dw-act.live{height:min(var(--tb),13vh)} /* 도구 묶음 셋째 줄 (placeLive) — 종이가 좁아지지 않게 */
      }
      @media (orientation:landscape) and (max-height:500px) and (max-width:720px){
        .dw{--tb:52px;--sw:46px;--ab:46px}
      }
      /* ---- 점토 책상 (2026-12-25 4차): 종이·그림은 그대로, 바깥만 — 나무 책상, 책상에 놓인 종이 그림자, 크림색 점토 단추, 구경하는 친구 ---- */
      .stage.dwOn{background:#ecd3a4 url(assets/play-clay/table/wood-add.webp) 50% 0/cover}
      .dwOn .dw .board{box-shadow:0 4px 0 #efe3cc,0 8px 0 #dccdb0,8px 18px 18px rgba(60,35,15,.34)}
      .dwOn .dw-tool,.dwOn .dw-act,.dwOn .dw-size,.dwOn .dw-stamp{background:#fffaf0;box-shadow:0 5px 0 #d6bd92,4px 10px 9px rgba(60,35,15,.24)}
      .dwOn .dw-tool:active,.dwOn .dw-act:active,.dwOn .dw-size:active{transform:translateY(4px) scale(.94);box-shadow:0 1px 0 #d6bd92,2px 4px 5px rgba(60,35,15,.24)}
      .dwOn .dw-tool.sel,.dwOn .dw-size.sel{background:#fff3bf;box-shadow:0 0 0 4px var(--sun),0 5px 0 #d9a000,4px 11px 9px rgba(60,35,15,.26)}
      .dwOn .dw-stamp.sel{background:#fff3bf;box-shadow:0 0 0 4px var(--sun),4px 9px 8px rgba(60,35,15,.24)}
      .dwOn .dw-act.save{background:var(--cat);box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000),4px 10px 9px rgba(60,35,15,.24)}
      .dwOn .dw-act.live{background:#e9dcff;box-shadow:0 5px 0 #a98be0,4px 10px 9px rgba(60,35,15,.24)}
      .dwOn .dw-sw{box-shadow:0 4px 0 rgba(90,55,25,.3),3px 8px 7px rgba(60,35,15,.26)}
      .dwOn .dw-sw.sel{box-shadow:0 0 0 4px var(--ink),0 4px 0 rgba(90,55,25,.3),3px 8px 7px rgba(60,35,15,.26)}
      .dwOn .dw-sep{background:repeating-linear-gradient(90deg,#b08a58 0 6px,transparent 6px 11px)}
      /* 구경하는 친구: 색 칸 아래 빈 자리가 넉넉할 때만(태블릿 가로) — 종이 위로는 절대 안 나옴 */
      .dw-fr{display:none;grid-area:pal;align-self:end;justify-self:center;--fs:clamp(84px,12.5vh,108px);width:var(--fs);height:calc(var(--fs) * .86);overflow:hidden;position:relative;z-index:0}
      .dw.hasFr .dw-fr{display:block}
      .dw.hasFr .dw-pal{align-content:start;padding-top:6px}
      .dw-fr span{position:absolute;left:-50%;top:-30%;width:200%;height:calc(var(--fs) * 2);transform-origin:50% 60%;animation:dwBr 3.6s ease-in-out infinite}
      .dw-fr img{position:absolute;inset:0;width:100%;height:100%}
      .dw-fr img.hp,.dw-fr.yay img{visibility:hidden}
      .dw-fr.yay img.hp{visibility:visible}
      .dw-fr.yay span{animation:dwYay .5s ease-in-out 4}
      .dw-fr.tap span{animation:dwYay .4s ease-in-out 1}
      @keyframes dwBr{50%{transform:translateY(-1.2%) scale(1.012,1.022)}}
      @keyframes dwYay{0%,100%{transform:translateY(3%) scale(1.04,.96)}50%{transform:translateY(-5%) scale(.97,1.04)}}
      @media (prefers-reduced-motion:reduce){.dw-fr span{animation:none}}
      /* 저장했을 때: 책상 아래에서 친구가 크게 올라와 만세 — 폰에도 나옴. 누르는 것을 막지 않고(pointer-events 없음) 2초 뒤 내려감 */
      .dwBig{position:absolute;z-index:6;left:50%;bottom:0;width:min(40vh,46vw,300px);aspect-ratio:1;margin-left:calc(min(40vh,46vw,300px) / -2);pointer-events:none;visibility:hidden}
      .dwBig img{position:absolute;inset:0;width:100%;height:100%}
      .dwBig.on{visibility:visible;animation:dwBig 2.1s ease-in-out both}
      @keyframes dwBig{0%{transform:translateY(112%)}15%{transform:translateY(12%) scale(.97,1.05)}26%{transform:translateY(22%) scale(1.05,.95)}38%{transform:translateY(11%)}50%{transform:translateY(21%) scale(1.04,.96)}62%{transform:translateY(13%)}82%{transform:translateY(17%)}100%{transform:translateY(112%)}}
    `);

    const COLORS = [
      ["#ff3b30", "빨강"], ["#ff9500", "주황"], ["#ffd60a", "노랑"], ["#9be22d", "연두"], ["#1fb35a", "초록"], ["#5ac8fa", "하늘색"], ["#1e6cff", "파랑"],
      ["#8e5cf7", "보라"], ["#ff6fae", "분홍"], ["#9a5b2e", "갈색"], ["#ffd0a6", "살구색"], ["#9aa0ad", "회색"], ["#222631", "검정"], ["#ffffff", "하양"],
    ];
    const TOOLS = [
      { id: "crayon", em: "🖍️", ui: "crayon", name: "크레용" },
      { id: "marker", em: "🖊️", ui: "write", name: "사인펜" },
      { id: "rainbow", em: "🌈", name: "무지개 펜" },
      { id: "glitter", em: "✨", name: "반짝이 펜" },
      { id: "stamp", em: "⭐", name: "도장" },
      { id: "eraser", em: "🧽", ui: "eraser", name: "지우개" },
    ];
    const STAMPS = [
      ["⭐", "별"], ["❤️", "하트"], ["🌸", "꽃"], ["🦋", "나비"], ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"],
      ["🦖", "공룡"], ["🚗", "자동차"], ["🚀", "로켓"], ["🍓", "딸기"], ["🐠", "물고기"], ["🍦", "아이스크림"], ["🌈", "무지개"],
    ];
    const PAPERS = [
      { id: "white", name: "흰 종이", css: "#fffdf8" },
      { id: "sky", name: "하늘 종이", css: "linear-gradient(#9fd8ff,#e6f6ff 70%,#a5df8c 71%)" },
      { id: "grid", name: "모눈 종이", css: "repeating-linear-gradient(0deg,#cfe0f7 0 2px,#fff 2px 9px),#fff" },
      { id: "night", name: "밤하늘 종이", css: "linear-gradient(#1c2350,#3b4a96)" },
      // 따라 그리기 종이 (2026-11-09 2라운드): 점선 그림(별·하트·집·물고기·해님)을 따라 그리면 "잘 따라 그렸어요!" — 올 때마다 다른 그림
      // 부탁 종이 (2026-12-24): 친구가 무언가를 그려 달라고 함 — 올 때마다·저장하면 다음 친구 부탁
      { id: "ask", name: "부탁 종이", css: "radial-gradient(circle at 26% 76%,#ffb37a 0 28%,transparent 29%),radial-gradient(circle at 66% 34%,#fff 0 30%,transparent 31%),#cfeec0" },
      { id: "trace", name: "선 따라 그리기", css: "repeating-linear-gradient(90deg,#8d9bc4 0 5px,#fffdf8 5px 10px)" },
    ];
    /* 부탁 종이: [친구, 이름, 그려 줄 것, 이름, 먹는 것인가] */
    const ASKS = [
      ["🐰", "토끼", "🥕", "당근", 1], ["🐵", "원숭이", "🍌", "바나나", 1], ["🐻", "곰", "🐟", "물고기", 1], ["🐶", "강아지", "⚽", "공", 0], ["🐱", "고양이", "🧶", "털실", 0],
      ["🐥", "병아리", "☀️", "해님", 0], ["🐸", "개구리", "☂️", "우산", 0], ["🐷", "돼지", "🍎", "사과", 1], ["🐼", "판다", "🎈", "풍선", 0], ["🦁", "사자", "🎂", "케이크", 1],
      ["🐧", "펭귄", "🍦", "아이스크림", 1], ["🐘", "코끼리", "🌸", "꽃", 0],
    ];
    KP.loadE(ASKS.flatMap((a) => [a[0], a[2]]));
    /* 따라 그리기 그림: 가운데 기준 -0.5~0.5 좌표의 선 목록 */
    const ring = (cx, cy, rx, ry, a0 = 0, a1 = 6.2832, n = 40) => Array.from({ length: n + 1 }, (_, k) => [cx + Math.cos(a0 + ((a1 - a0) * k) / n) * rx, cy + Math.sin(a0 + ((a1 - a0) * k) / n) * ry]);
    const TRACES = [
      { n: "별", lines: [Array.from({ length: 11 }, (_, k) => { const a = ((-90 + k * 36) * Math.PI) / 180, r = k % 2 ? 0.2 : 0.47; return [Math.cos(a) * r, Math.sin(a) * r + 0.03]; })] },
      { n: "하트", lines: [Array.from({ length: 49 }, (_, k) => { const t = (k / 48) * 6.2832; return [(16 * Math.sin(t) ** 3) / 34, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 34 - 0.04]; })] },
      { n: "집", lines: [[[-0.36, 0.44], [-0.36, -0.04], [0, -0.42], [0.36, -0.04], [0.36, 0.44], [-0.36, 0.44]], [[-0.09, 0.44], [-0.09, 0.18], [0.09, 0.18], [0.09, 0.44]]] },
      { n: "물고기", lines: [ring(-0.1, 0, 0.32, 0.21, 0.35, 5.93), [[0.19, -0.07], [0.46, -0.22], [0.46, 0.22], [0.19, 0.07]]] },
      { n: "해님", lines: [ring(0, 0, 0.21, 0.21)].concat(Array.from({ length: 8 }, (_, k) => { const a = (k * 45 * Math.PI) / 180; return [[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * 0.45, Math.sin(a) * 0.45]]; })) },
      // (2026-12-24) 5 → 8가지
      { n: "풍선", lines: [ring(0, -0.14, 0.27, 0.32), [[0, 0.18], [0.05, 0.28], [-0.05, 0.38], [0, 0.47]]] },
      { n: "꽃", lines: [Array.from({ length: 61 }, (_, k) => { const a = (k / 60) * 6.2832, r = 0.2 + 0.08 * Math.cos(5 * a); return [Math.cos(a) * r, Math.sin(a) * r - 0.18]; }), [[0, 0.1], [0, 0.47]], [[0, 0.36], [0.17, 0.24]]] },
      { n: "우산", lines: [ring(0, 0, 0.42, 0.38, 3.1416, 6.2832, 24).concat([[-0.42, 0]]), [[0, 0], [0, 0.34], [0.04, 0.42], [0.12, 0.42], [0.15, 0.34]]] },
    ];
    const SIZES = { crayon: [9, 18, 34], marker: [6, 13, 26], rainbow: [8, 16, 30], glitter: [8, 16, 30], eraser: [20, 40, 72], stamp: [56, 90, 136] };
    const SIZE_NAMES = ["가늘게", "보통", "굵게"];
    KP.loadE(STAMPS.map((s) => s[0]));

    /* ---------- 상태 ---------- */
    const pref = Object.assign({ tool: "crayon", color: "#ff3b30", size: 1, stamp: "⭐", paper: "white", lastPen: "crayon", traceK: 0, askK: 0 }, KP.store.get("draw:prefs", {}));
    let traceDone = false, // 이번 따라 그리기 종이를 다 따라 그렸는지
      traceFresh = false; // 다 따라 그린 뒤 아직 저장 안 함
    const savePref = () => KP.store.set("draw:prefs", pref);

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "dw");
    const toolsEl = U.el("div", "dw-tools");
    const sizesEl = U.el("div", "dw-sizes");
    const board = U.el("div", "board dw-board");
    const palEl = U.el("div", "dw-pal");
    const actsEl = U.el("div", "dw-acts");
    const paperCv = U.el("canvas"),
      inkCv = U.el("canvas");
    board.append(paperCv, inkCv);
    wrap.append(toolsEl, sizesEl, board, palEl, actsEl);
    ctx.body.appendChild(wrap);
    /* 점토 책상 + 구경하는 고양이 (그림·종이·저장과는 무관한 꾸밈) */
    ctx.stage.classList.add("dwOn");
    const fr = U.el("div", "dw-fr", '<span><img src="assets/clay/pose/cat-stand.webp" alt="" draggable="false"><img class="hp" src="assets/clay/pose/cat-happy.webp" alt="" draggable="false"></span>');
    wrap.appendChild(fr);
    const roomy = window.matchMedia("(orientation:landscape) and (min-height:500px)");
    let frT = 0;
    /** 색 칸 아래 빈 자리가 친구 키보다 넉넉할 때만 보임 */
    function placeFr() {
      const k = palEl.children;
      const used = k.length ? k[k.length - 1].offsetTop + k[k.length - 1].offsetHeight - k[0].offsetTop : 0;
      // 친구 키는 CSS(--fs × .86)와 같은 식으로 계산 — 숨어 있을 때 잰 키(0)를 쓰면 빈 자리 96~111px 에서 보였다 숨었다 함
      const frH = U.clamp(window.innerHeight * 0.125, 84, 108) * 0.86;
      wrap.classList.toggle("hasFr", roomy.matches && used > 0 && palEl.offsetHeight - used >= Math.max(96, frH + 18));
    }
    /** 친구가 만세 (저장·따라 그리기 완성) */
    function cheer(ms) {
      fr.classList.remove("tap");
      fr.classList.add("yay");
      ctx.cancel(frT);
      frT = ctx.after(ms || 2000, () => fr.classList.remove("yay"));
    }
    /* 저장했을 때 크게 올라와 만세하는 친구 (검사에서 더함: 구석 친구가 작고 폰에는 없어서) */
    const bigFr = U.el("div", "dwBig", '<img src="assets/clay/pose/cat-happy.webp" alt="" draggable="false">');
    ctx.stage.appendChild(bigFr);
    let bigT = 0;
    const bigYay = () => {
      U.replay(bigFr, "on");
      ctx.cancel(bigT);
      bigT = ctx.after(2200, () => bigFr.classList.remove("on"));
    };
    /* 저장 직후 나가면 만세를 푸는 타이머가 지워져 '만세' 그림으로 남던 것 → 들어올 때 되돌림 */
    ctx.frReset = () => (fr.classList.remove("yay", "tap"), bigFr.classList.remove("on"));
    ctx.fast(fr, () => {
      if (fr.classList.contains("yay")) return;
      U.replay(fr, "tap");
      A.sfx("boing");
    });
    const pg = paperCv.getContext("2d");
    const ig = inkCv.getContext("2d");
    const base = document.createElement("canvas");
    const bg = base.getContext("2d");

    const toolBtns = {};
    TOOLS.forEach((t) => {
      const b = U.btn(t.ui ? KP.ui(t.ui, t.em) : KP.E(t.em), "dw-tool");
      b.dataset.t = t.id;
      ctx.tap(b, () => selectTool(t.id, true));
      toolsEl.appendChild(b);
      toolBtns[t.id] = b;
    });
    const sizeBtns = [0, 1, 2].map((i) => {
      const b = U.btn("<i></i>", "dw-size");
      const px = [9, 17, 28][i];
      Object.assign(b.firstChild.style, { width: px + "px", height: px + "px" });
      ctx.tap(b, () => {
        pref.size = i;
        savePref();
        refresh();
        A.note(["G5", "E5", "C5"][i], { inst: "marimba", dur: 0.2, vol: 0.2 });
        U.replay(b, "pop");
        KP.voice.say(SIZE_NAMES[i]);
      });
      sizesEl.appendChild(b);
      return b;
    });
    const bUndo = U.btn(KP.ui("undo", "↩️"), "dw-act");
    const bClear = U.btn(KP.ui("trash", "🗑️"), "dw-act");
    const bPaper = U.btn('<span class="dw-paperIco"></span>', "dw-act");
    const bSave = U.btn(KP.ui("save", "💾"), "dw-act save");
    const bLive = U.btn(KP.E("🪄"), "dw-act live");
    actsEl.append(bUndo, bClear, bPaper, bLive, bSave);
    /** 폰 가로는 단추 줄이 길어지면 종이가 좁아짐 → 살아나라 단추를 도구 묶음 아래로 */
    const phoneL = window.matchMedia("(orientation:landscape) and (max-height:500px)");
    const placeLive = () => (phoneL.matches ? toolsEl.appendChild(bLive) : actsEl.insertBefore(bLive, bSave));

    function renderPal() {
      palEl.innerHTML = "";
      if (pref.tool === "stamp") {
        STAMPS.forEach(([em, name]) => {
          const b = U.btn(KP.E(em), "dw-stamp" + (pref.stamp === em ? " sel" : ""));
          ctx.tap(b, () => {
            pref.stamp = em;
            savePref();
            U.$$(".dw-stamp", palEl).forEach((x) => x.classList.toggle("sel", x === b));
            toolBtns.stamp.innerHTML = KP.E(em);
            U.replay(b, "jump");
            A.sfx("pop");
            KP.voice.say(name + " 도장");
          });
          palEl.appendChild(b);
        });
        placeFr();
        return;
      }
      // 내 물감(물감 실험실에서 담은 색, 최근 6개)을 맨 앞에 🎨 표시로
      const mine = myPaints();
      palEl.classList.toggle("mine3", mine.length > 2);
      const list = mine.map((m) => [m.hex, m.n, true]).concat(COLORS);
      list.forEach(([c, name, my], i) => {
        if (mine.length && i === mine.length) palEl.appendChild(U.el("span", "dw-sep"));
        const b = U.btn(my ? '<span class="tag">' + KP.E("🎨") + "</span>" : "", "dw-sw" + (my ? " myPaint" : "") + (c === "#ffffff" || c === "#ffd0a6" ? " light" : "") + (pref.color === c && pref.tool !== "rainbow" ? " sel" : ""));
        b.style.background = c;
        ctx.tap(b, () => {
          pref.color = c;
          if (pref.tool === "eraser" || pref.tool === "rainbow") pref.tool = pref.lastPen === "rainbow" ? "crayon" : pref.lastPen || "crayon";
          savePref();
          refresh();
          U.replay(b, "jump");
          A.note(A.SCALE[i % 8], { inst: "marimba", dur: 0.25, vol: 0.22 });
          KP.voice.say(my ? "내가 만든 " + (name || "물감") : name);
        });
        palEl.appendChild(b);
      });
      placeFr();
    }
    function myPaints() {
      return KP.paint ? KP.paint.mine().map((m) => ({ hex: m.hex.toLowerCase(), n: m.n })).filter((m) => !COLORS.some((c) => c[0] === m.hex)).slice(0, 6) : [];
    }
    function refresh() {
      Object.entries(toolBtns).forEach(([id, b]) => {
        b.classList.toggle("sel", id === pref.tool);
        b.style.setProperty("--c", id === "crayon" || id === "marker" || id === "glitter" ? pref.color : id === "rainbow" ? "linear-gradient(90deg,red,orange,yellow,lime,cyan,blue,violet)" : "transparent");
      });
      toolBtns.stamp.innerHTML = KP.E(pref.stamp);
      sizeBtns.forEach((b, i) => {
        b.classList.toggle("sel", i === pref.size);
        b.style.setProperty("--c", pref.tool === "eraser" ? "#c9d2e6" : pref.tool === "rainbow" ? "#ff5d8f" : pref.color === "#ffffff" ? "#c9d2e6" : pref.color);
      });
      bPaper.firstChild.style.background = PAPERS.find((p) => p.id === pref.paper).css;
      renderPal();
    }
    function selectTool(id, speak) {
      const was = pref.tool;
      pref.tool = id;
      if (id !== "eraser" && id !== "stamp") pref.lastPen = id;
      savePref();
      refresh();
      U.replay(toolBtns[id], "jump");
      A.sfx("select");
      if (speak && !pref.toolTried) {
        pref.toolTried = true;
        savePref();
        if (ctx.toolHinted) ctx.hint(null);
      }
      if (speak) KP.voice.say(TOOLS.find((t) => t.id === id).name + (id === "stamp" && was !== "stamp" ? "! 콩콩 찍어 봐요" : ""));
    }

    /* ---------- 캔버스 크기 ---------- */
    let W = 0,
      H = 0,
      D = 1,
      rev = 0, // 그림이 바뀔 때마다 +1
      keep = null; // 돌리기 전 그림 {rev, cv, W, H, D, ops, base}
    const copyOf = (src) => {
      const c = document.createElement("canvas");
      c.width = src.width;
      c.height = src.height;
      c.getContext("2d").drawImage(src, 0, 0);
      return c;
    };
    function fit() {
      if (active) return true; // 긋는 중에 화면 크기가 바뀌면(주소창 등) 다 긋고 나서
      if (live) stopLive();
      placeLive();
      placeFr();
      const r = { width: board.offsetWidth, height: board.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      const w = Math.round(r.width - 8),
        h = Math.round(r.height - 8); // 테두리 4px 제외
      if (w < 20 || h < 20) return false;
      if (w === W && h === H) return true;
      // 그림 지키기 (2026-12-24): 돌릴 때마다 '줄어든 그림'을 또 줄여서 세 번만 돌려도 16% 크기가 되던 것
      //   → 그 뒤로 더 그리지 않았으면 처음 크기의 그림(keep)에서 다시 옮기고, 처음 크기로 돌아오면 획 기록까지 그대로 되살림
      if (W && !(keep && keep.rev === rev)) keep = { rev, cv: flatInk(), W, H, D, ops, base: copyOf(base) };
      const nd = Math.min(window.devicePixelRatio || 1, 2);
      const back = keep && keep.W === w && keep.H === h && keep.D === nd;
      const old = keep && keep.cv;
      W = w;
      H = h;
      D = nd;
      [paperCv, inkCv, base].forEach((c) => {
        c.width = Math.round(W * D);
        c.height = Math.round(H * D);
      });
      drawPaper();
      bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.clearRect(0, 0, base.width, base.height);
      if (back) bg.drawImage(keep.base, 0, 0);
      else if (old) drawContain(bg, old, base.width, base.height);
      ops = back ? keep.ops : [];
      renderInk();
      return true;
    }
    function drawContain(g, img, cw, ch) {
      const iw = img.naturalWidth || img.width,
        ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      // 크기가 거의 같으면(4칸 이내) 늘이지 않고 그대로 — 다시 열 때마다 조금씩 흐려지지 않게
      if (Math.abs(cw - iw) <= 4 && Math.abs(ch - ih) <= 4) return void g.drawImage(img, Math.round((cw - iw) / 2), Math.round((ch - ih) / 2));
      const s = Math.min(cw / iw, ch / ih);
      g.drawImage(img, (cw - iw * s) / 2, (ch - ih * s) / 2, iw * s, ih * s);
    }
    addEventListener("resize", () => {
      if (ctx._active) requestAnimationFrame(fit);
    });

    /* ---------- 종이 ---------- */
    function drawPaper() {
      const g = pg;
      g.setTransform(D, 0, 0, D, 0, 0);
      const p = pref.paper;
      if (p === "white") {
        g.fillStyle = "#fffdf8";
        g.fillRect(0, 0, W, H);
      } else if (p === "sky") {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, "#9fd8ff");
        gr.addColorStop(0.75, "#e9f7ff");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        g.fillStyle = "#a5df8c";
        g.beginPath();
        g.moveTo(0, H * 0.82);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.82 + Math.sin(x / 70) * 8);
        g.lineTo(W, H);
        g.lineTo(0, H);
        g.fill();
        g.fillStyle = "rgba(255,255,255,.85)";
        [[0.18, 0.16, 1], [0.72, 0.1, 0.8]].forEach(([fx, fy, s]) => {
          const x = W * fx,
            y = H * fy,
            r = Math.min(W, H) * 0.05 * s;
          [[0, 0, 1], [r, -r * 0.4, 1.2], [r * 2.1, 0, 0.9]].forEach(([dx, dy, k]) => {
            g.beginPath();
            g.arc(x + dx, y + dy, r * k, 0, 6.28);
            g.fill();
          });
        });
      } else if (p === "grid") {
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, W, H);
        const step = Math.max(24, Math.round(Math.min(W, H) / 16));
        g.lineWidth = 1;
        for (let x = step; x < W; x += step) {
          g.strokeStyle = (x / step) % 5 ? "#dce8f8" : "#bcd1ef";
          g.beginPath();
          g.moveTo(x + 0.5, 0);
          g.lineTo(x + 0.5, H);
          g.stroke();
        }
        for (let y = step; y < H; y += step) {
          g.strokeStyle = (y / step) % 5 ? "#dce8f8" : "#bcd1ef";
          g.beginPath();
          g.moveTo(0, y + 0.5);
          g.lineTo(W, y + 0.5);
          g.stroke();
        }
      } else if (p === "ask") {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, "#eef8ff");
        gr.addColorStop(0.72, "#fdfdf4");
        gr.addColorStop(0.72, "#d3efc2");
        gr.addColorStop(1, "#c1e6ac");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        // 왼쪽 아래 친구 + 생각 풍선(그려 줄 것) — 나머지는 넓게 비워 둠
        const a = askNow(),
          b = askBox(),
          bx = b.x + b.s * 0.72,
          by = b.y - b.s * 0.78,
          br = b.s * 0.42;
        g.fillStyle = "#fff";
        g.strokeStyle = "#c9d2e6";
        g.lineWidth = 3;
        [[b.x + b.s * 0.36, b.y - b.s * 0.42, b.s * 0.05], [b.x + b.s * 0.46, b.y - b.s * 0.52, b.s * 0.08], [bx, by, br]].forEach(([x, y, rr]) => {
          g.beginPath();
          g.arc(x, y, rr, 0, 6.29);
          g.fill();
          g.stroke();
        });
        const em = () => {
          KP.drawE(g, a[0], b.x, b.y, b.s * 0.9, 0);
          KP.drawE(g, a[2], bx, by, br * 1.25, 0);
        };
        const key = pref.askK;
        KP.loadE([a[0], a[2]]).then(() => {
          if (pref.paper !== "ask" || pref.askK !== key) return;
          g.setTransform(D, 0, 0, D, 0, 0);
          em();
        });
      } else if (p === "trace") {
        g.fillStyle = "#fffdf8";
        g.fillRect(0, 0, W, H);
        const tr = TRACES[(pref.traceK || 0) % TRACES.length];
        const { cx, cy, S } = traceBox();
        g.lineCap = g.lineJoin = "round";
        g.lineWidth = Math.max(5, S * 0.018);
        g.setLineDash(traceDone ? [] : [g.lineWidth * 1.6, g.lineWidth * 1.8]);
        g.strokeStyle = traceDone ? "rgba(255,196,40,.9)" : "#a9b4d6";
        tr.lines.forEach((ln) => {
          g.beginPath();
          ln.forEach(([x, y], k) => (k ? g.lineTo(cx + x * S, cy + y * S) : g.moveTo(cx + x * S, cy + y * S)));
          g.stroke();
        });
        g.setLineDash([]);
        // 시작점: 초록 점
        const [x0, y0] = tr.lines[0][0];
        g.fillStyle = "#3ccf6e";
        g.beginPath();
        g.arc(cx + x0 * S, cy + y0 * S, g.lineWidth * 1.4, 0, 6.28);
        g.fill();
      } else {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, "#161d48");
        gr.addColorStop(1, "#3b4a96");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        const r = rng(7);
        for (let i = 0; i < (W * H) / 5000; i++) {
          g.fillStyle = "rgba(255,255,255," + (0.3 + r() * 0.6) + ")";
          g.beginPath();
          g.arc(r() * W, r() * H * 0.9, 0.6 + r() * 1.6, 0, 6.28);
          g.fill();
        }
      }
    }

    /** 부탁 종이의 친구 자리 (가운데 x, y, 크기) */
    function askBox() {
      const s = Math.min(W * 0.34, H * 0.36, 260);
      return { x: s * 0.56, y: H - s * 0.56, s };
    }
    function traceBox() {
      return { cx: W / 2, cy: H / 2, S: Math.min(W, H) * 0.82 };
    }
    /** 따라 그리기: 점선 위 점들 중 75% 이상에 그림이 닿았으면 '잘 따라 그렸어요!' (선은 금색으로)
        (2026-11-09 콜드 리뷰) 그림의 절반 넘게가 선에서 먼 곳이면(종이 전체를 막 칠하기) 따라 그린 것으로 안 셈 */
    let traceCv = null;
    function traceMeasure() {
      const tr = TRACES[(pref.traceK || 0) % TRACES.length];
      const { cx, cy, S } = traceBox();
      const k = 160 / W;
      const tw = 160,
        th = Math.max(1, Math.round(H * k));
      if (!traceCv) traceCv = document.createElement("canvas");
      traceCv.width = tw;
      traceCv.height = th;
      const x = traceCv.getContext("2d", { willReadFrequently: true });
      x.clearRect(0, 0, tw, th);
      x.drawImage(inkCv, 0, 0, tw, th);
      const d = x.getImageData(0, 0, tw, th).data;
      const near = new Uint8Array(tw * th); // 선 가까이(선 점에서 약 5% 안)
      const NR = Math.max(4, Math.round(S * k * 0.06));
      const hit = (px, py) => {
        for (let yy = Math.max(0, py - NR); yy <= Math.min(th - 1, py + NR); yy++)
          for (let xx = Math.max(0, px - NR); xx <= Math.min(tw - 1, px + NR); xx++) near[yy * tw + xx] = 1;
        for (let yy = Math.max(0, py - 3); yy <= Math.min(th - 1, py + 3); yy++)
          for (let xx = Math.max(0, px - 3); xx <= Math.min(tw - 1, px + 3); xx++) if (d[(yy * tw + xx) * 4 + 3] > 20) return true;
        return false;
      };
      let n = 0,
        ok = 0;
      const step = S * 0.035;
      tr.lines.forEach((ln) => {
        for (let i = 1; i < ln.length; i++) {
          const ax = cx + ln[i - 1][0] * S,
            ay = cy + ln[i - 1][1] * S,
            bx = cx + ln[i][0] * S,
            by = cy + ln[i][1] * S;
          const m = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
          for (let j = 0; j < m; j++) {
            n++;
            if (hit(Math.round((ax + ((bx - ax) * j) / m) * k), Math.round((ay + ((by - ay) * j) / m) * k))) ok++;
          }
        }
      });
      let ink = 0,
        off = 0;
      for (let q = 0; q < tw * th; q++)
        if (d[q * 4 + 3] > 20) {
          ink++;
          if (!near[q]) off++;
        }
      const r = { ratio: n ? ok / n : 0, off: ink ? off / ink : 0 };
      ctx.traceRatio = r.ratio; // 점검용
      ctx.traceOff = r.off; // 점검용
      return r;
    }
    const traceOk = (m) => m.ratio >= 0.75 && m.off <= 0.5;
    function checkTrace() {
      if (pref.paper !== "trace" || traceDone || !W) return;
      if (!traceOk(traceMeasure())) return;
      traceDone = true;
      traceFresh = true; // 이번 저장은 획 수가 적어도 열쇠 별 (따라 그리기를 끝낸 그림)
      drawPaper();
      A.sfx("sparkle");
      ["C5", "E5", "G5", "C6"].forEach((nt, i) => A.note(nt, { inst: "bell", dur: 0.5, vol: 0.16, when: i * 0.08 }));
      U.replay(bSave, "jump");
      KP.voice.say("잘 따라 그렸어요! 저장을 눌러 봐요!");
      cheer(1600);
      ctx.hint(() => bSave, "저장을 눌러 봐요!");
    }
    /** 되돌리기 뒤: 따라 그린 선이 지워졌으면 금색 선·열쇠 별도 처음으로 (말 없이) */
    function recheckTrace() {
      if (pref.paper !== "trace" || !traceDone || !W || traceOk(traceMeasure())) return;
      traceDone = traceFresh = false;
      drawPaper();
    }
    ctx.checkTrace = checkTrace; // 점검용
    ctx.traceInfo = () => ({ paper: pref.paper, k: pref.traceK, done: traceDone, box: traceBox(), lines: TRACES[(pref.traceK || 0) % TRACES.length].lines, n: TRACES[(pref.traceK || 0) % TRACES.length].n }); // 점검용

    /* ---------- 붓 ---------- */
    function rng(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    // 크레용 질감: 색마다 고정된 '종이 결' 무늬 (조금씩 비고 밝기가 다른 점들)
    const crayonPat = {};
    function crayonPattern(color) {
      if (crayonPat[color]) return crayonPat[color];
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const x = c.getContext("2d");
      const r = rng(parseInt(color.slice(1), 16) || 3);
      const n = parseInt(color.slice(1), 16);
      const R = (n >> 16) & 255,
        G = (n >> 8) & 255,
        B = n & 255;
      const im = x.createImageData(96, 96);
      for (let i = 0; i < 96 * 96; i++) {
        const v = r();
        // 결 방향으로 살짝 늘어진 빈 자리
        const hole = v < 0.17 || (i % 96 > 0 && im.data[(i - 1) * 4 + 3] === 0 && v < 0.45);
        const k = 0.86 + r() * 0.22;
        im.data[i * 4] = Math.min(255, R * k);
        im.data[i * 4 + 1] = Math.min(255, G * k);
        im.data[i * 4 + 2] = Math.min(255, B * k);
        im.data[i * 4 + 3] = hole ? 0 : 255;
      }
      x.putImageData(im, 0, 0);
      return (crayonPat[color] = ig.createPattern(c, "repeat"));
    }
    function quad(g, a, c, b) {
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
      g.stroke();
    }
    /** 획 하나를 그리는 붓 (실시간·되돌리기 다시 그리기 모두 같은 결과) */
    function painter(op, g) {
      const r = rng(op.seed);
      let dist = 0;
      const P = op.pts;
      function seg(a, c, b) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.01;
        g.save();
        g.lineCap = "round";
        g.lineJoin = "round";
        const w = op.w;
        switch (op.tool) {
          case "marker":
            g.strokeStyle = op.color;
            g.lineWidth = w;
            quad(g, a, c, b);
            break;
          case "rainbow":
            g.strokeStyle = "hsl(" + ((op.hue + dist * 0.55) % 360) + ",92%,57%)";
            g.lineWidth = w;
            quad(g, a, c, b);
            break;
          case "crayon":
            g.strokeStyle = crayonPattern(op.color);
            g.lineWidth = w * (0.82 + r() * 0.3);
            quad(g, a, c, b);
            // 가장자리 거친 알갱이
            g.fillStyle = crayonPattern(op.color);
            for (let i = 0, n = Math.ceil(len / 4); i < n; i++) {
              const t = r(),
                ang = r() * 6.28,
                rr = w * (0.45 + r() * 0.2);
              g.fillRect(a[0] + (b[0] - a[0]) * t + Math.cos(ang) * rr, a[1] + (b[1] - a[1]) * t + Math.sin(ang) * rr, 1.6, 1.6);
            }
            break;
          case "glitter": {
            g.strokeStyle = op.color;
            g.globalAlpha = 0.92;
            g.lineWidth = w;
            quad(g, a, c, b);
            g.globalAlpha = 1;
            const nx = -(b[1] - a[1]) / len,
              ny = (b[0] - a[0]) / len;
            for (let i = 0, n = Math.ceil(len / 5); i < n; i++) {
              const t = r(),
                off = (r() - 0.5) * w * 1.15,
                x = a[0] + (b[0] - a[0]) * t + nx * off,
                y = a[1] + (b[1] - a[1]) * t + ny * off;
              const s = (0.8 + r() * 1.8) * Math.max(1, w / 14);
              const pick = r();
              g.fillStyle = pick < 0.45 ? "#ffffff" : pick < 0.75 ? "#fff3a0" : "hsl(" + Math.floor(r() * 360) + ",100%,85%)";
              if (r() < 0.3) {
                // 작은 반짝 별
                g.beginPath();
                for (let k = 0; k < 8; k++) {
                  const rad = k % 2 ? s * 0.45 : s * 2.2,
                    an = (k * Math.PI) / 4;
                  g.lineTo(x + Math.cos(an) * rad, y + Math.sin(an) * rad);
                }
                g.fill();
              } else {
                g.beginPath();
                g.arc(x, y, s * 0.7, 0, 6.28);
                g.fill();
              }
            }
            break;
          }
          case "eraser":
            g.globalCompositeOperation = "destination-out";
            g.strokeStyle = "#000";
            g.lineWidth = w;
            quad(g, a, c, b);
            break;
        }
        g.restore();
        dist += len;
      }
      function dot(x, y) {
        g.save();
        if (op.tool === "eraser") g.globalCompositeOperation = "destination-out";
        g.fillStyle =
          op.tool === "crayon" ? crayonPattern(op.color) : op.tool === "rainbow" ? "hsl(" + (op.hue % 360) + ",92%,57%)" : op.tool === "eraser" ? "#000" : op.color;
        g.beginPath();
        g.arc(x, y, op.w / 2, 0, 6.28);
        g.fill();
        g.restore();
        if (op.tool === "glitter") seg([x - 0.5, y], [x, y], [x + 0.5, y]);
      }
      const pt = (i) => [P[2 * i], P[2 * i + 1]];
      const mid = (i, j) => [(P[2 * i] + P[2 * j]) / 2, (P[2 * i + 1] + P[2 * j + 1]) / 2];
      return {
        point(i) {
          if (op.tool === "stamp") {
            KP.drawE(g, op.stamp, P[2 * i], P[2 * i + 1], op.w, (r() - 0.5) * 0.5);
            return;
          }
          if (i === 0) return dot(P[0], P[1]);
          seg(i === 1 ? pt(0) : mid(i - 2, i - 1), pt(i - 1), mid(i - 1, i));
        },
        end() {
          const n = P.length / 2;
          if (op.tool === "stamp" || n < 2) return;
          const m = mid(n - 2, n - 1),
            l = pt(n - 1);
          seg(m, l, l);
        },
        get dist() {
          return dist;
        },
      };
    }

    /* ---------- 기록 · 되돌리기 ---------- */
    let ops = [];
    function replay(op, g) {
      if (op.tool === "clear") {
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, g.canvas.width, g.canvas.height);
        g.restore();
        return;
      }
      const p = painter(op, g);
      for (let i = 0; i < op.pts.length / 2; i++) p.point(i);
      p.end();
    }
    function renderInk() {
      ig.setTransform(1, 0, 0, 1, 0, 0);
      ig.globalCompositeOperation = "source-over";
      ig.clearRect(0, 0, inkCv.width, inkCv.height);
      ig.drawImage(base, 0, 0);
      ig.setTransform(D, 0, 0, D, 0, 0);
      ops.forEach((op) => replay(op, ig));
      updateUndo();
    }
    let strokesSince = 0; // 지난 저장 뒤로 그린 획 수 (열쇠 별 기준)
    function commit(op) {
      strokesSince++;
      // 처음 그림을 그린 뒤에도 도구를 한 번도 안 바꿨으면 → 도구 줄(무지개 펜)을 손가락으로 한 번 알려 줌
      if (strokesSince === 3 && !pref.toolTried && !ctx.toolHinted) {
        ctx.toolHinted = true;
        ctx.hint(() => toolBtns.rainbow, "눌러 봐요!");
      }
      ops.push(op);
      if (ops.length > 20) {
        bg.setTransform(D, 0, 0, D, 0, 0);
        replay(ops.shift(), bg);
      }
      changed();
      if (pref.paper === "trace" && !traceDone && op.tool !== "clear" && op.tool !== "eraser") ctx.after(60, checkTrace);
    }
    function updateUndo() {
      bUndo.classList.toggle("off", !ops.length);
    }
    let unsaved = false,
      draftDirty = false,
      draftT = 0;
    function changed() {
      rev++;
      unsaved = true;
      draftDirty = true;
      updateUndo();
      ctx.cancel(draftT);
      draftT = ctx.after(1500, saveDraft);
    }
    const flatInk = () => copyOf(inkCv);
    function isEmpty() {
      const c = document.createElement("canvas");
      // 작은 점 하나도 '빈 종이'로 보지 않게 넉넉한 크기로 (빈 것으로 보면 임시저장이 지워짐)
      c.width = 320;
      c.height = 240;
      const x = c.getContext("2d");
      x.drawImage(inkCv, 0, 0, 320, 240);
      const d = x.getImageData(0, 0, 320, 240).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 6) return false;
      return true;
    }
    /** 종이 + 그림 → jpeg (긴 변 1000px 이하) */
    function flatJpeg() {
      const s = Math.min(1, 1000 / Math.max(inkCv.width, inkCv.height));
      const c = document.createElement("canvas");
      c.width = Math.round(inkCv.width * s);
      c.height = Math.round(inkCv.height * s);
      const x = c.getContext("2d");
      x.drawImage(paperCv, 0, 0, c.width, c.height);
      x.drawImage(inkCv, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.85);
    }
    function inkPng() {
      const s = Math.min(1, 1600 / Math.max(inkCv.width, inkCv.height));
      const c = document.createElement("canvas");
      c.width = Math.round(inkCv.width * s);
      c.height = Math.round(inkCv.height * s);
      c.getContext("2d").drawImage(inkCv, 0, 0, c.width, c.height);
      return c.toDataURL("image/png");
    }
    /** 임시저장 (그리던 그림 → 다시 들어오면 복원) */
    function saveDraft() {
      if (!draftDirty || !W) return;
      draftDirty = false;
      if (isEmpty()) {
        KP.db.del("photos", "draw-draft");
        return;
      }
      // saved: 이미 내 작품에 있는 그림인가 (이어 그리기로 다른 그림을 열 때, 아니면 먼저 내 작품에 넣어 둠)
      return KP.db
        .put("photos", { id: "draw-draft", kind: "draft", img: flatJpeg(), ink: inkPng(), paper: pref.paper, k: pref.paper === "ask" ? pref.askK : pref.traceK, saved: !unsaved, t: Date.now() })
        .then((ok) => {
          if (ok === false) draftDirty = true; // 저장 실패 → 다음 기회에 다시
        });
    }
    /** 이어 그리기로 다른 그림을 열기 전에: 저장하지 않은 그리던 그림이 있으면 내 작품에 넣어 둠 (예전엔 그대로 사라졌음) */
    ctx.rescue = async () => {
      let img = null;
      if (ctx.loadedOnce) img = unsaved && !isEmpty() ? flatJpeg() : null;
      else {
        const dr = await KP.db.get("photos", "draw-draft");
        if (dr && !dr.saved) img = dr.img;
      }
      if (!img) return true;
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "draw", img, t: Date.now(), date: KP.gate.monthDay() });
      if (ok === false) return false;
      unsaved = false;
      KP.toast("🖼️ 그리던 그림을 내 작품에 넣어 뒀어요");
      return true;
    };
    ctx.saveDraft = saveDraft;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && ctx._active) saveDraft();
    });
    addEventListener("pagehide", () => ctx._active && saveDraft());

    function loadInto(src, cb, keepOps) {
      const im = new Image();
      im.onload = () => {
        rev++;
        bg.setTransform(1, 0, 0, 1, 0, 0);
        bg.clearRect(0, 0, base.width, base.height);
        drawContain(bg, im, base.width, base.height);
        if (!keepOps) ops = []; // keepOps: 임시저장을 읽는 사이에 그린 획은 그 위에 그대로
        if (active) active.reload = true; // 긋는 중이면 다 긋고 나서 다시 그림
        else renderInk();
        cb && cb(true);
      };
      im.onerror = () => cb && cb(false);
      im.src = src;
    }
    ctx.loadInto = loadInto;

    /* ---------- 그리기 ---------- */
    let active = null,
      hue = U.rand(360),
      sndAt = 0,
      sndStep = 0;
    const pos = (e) => {
      const r = inkCv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    function sound(op, moved) {
      sndAt += moved;
      const every = { crayon: 26, marker: 34, rainbow: 46, glitter: 34, eraser: 30, stamp: 1 }[op.tool];
      if (sndAt < every) return;
      sndAt = 0;
      sndStep++;
      switch (op.tool) {
        case "crayon":
          A.noise({ dur: 0.07, vol: 0.05, bp: 2600 + Math.random() * 1400, q: 0.9 });
          break;
        case "marker":
          A.noise({ dur: 0.06, vol: 0.025, bp: 5200, q: 1.5 });
          break;
        case "rainbow":
          A.note(["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"][sndStep % 8], { inst: "bell", dur: 0.3, vol: 0.06 });
          break;
        case "glitter":
          A.note(A.hz("C6") * Math.pow(2, U.rand(12) / 12), { inst: "bell", dur: 0.25, vol: 0.05 });
          break;
        case "eraser":
          A.noise({ dur: 0.08, vol: 0.05, lp: 900 });
          break;
      }
    }
    inkCv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (active || !W) return;
      if (live) stopLive(); // 춤추는 중에 그리면 바로 멈추고 그림
      try {
        inkCv.setPointerCapture(e.pointerId);
      } catch (_) {}
      const [x, y] = pos(e);
      const op = { tool: pref.tool, color: pref.color, w: SIZES[pref.tool][pref.size], pts: [x, y], seed: (Math.random() * 2e9) | 0, hue };
      if (op.tool === "stamp") op.stamp = pref.stamp;
      ig.setTransform(D, 0, 0, D, 0, 0);
      active = { id: e.pointerId, op, p: painter(op, ig) };
      active.p.point(0);
      if (op.tool === "stamp") {
        A.sfx("pop");
        A.note(U.pick(["C5", "E5", "G5", "C6"]), { inst: "marimba", dur: 0.2, vol: 0.15, when: 0.03 });
      } else sound(op, 999);
      if (!ctx.drewOnce) {
        ctx.drewOnce = true;
        ctx.hint(null);
      }
    });
    inkCv.addEventListener("pointermove", (e) => {
      if (!active || e.pointerId !== active.id) return;
      e.preventDefault();
      const op = active.op,
        P = op.pts;
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of list.length ? list : [e]) {
        const [x, y] = pos(ev);
        const n = P.length / 2;
        const d = Math.hypot(x - P[2 * n - 2], y - P[2 * n - 1]);
        const need = op.tool === "stamp" ? op.w * 0.95 : 1.6;
        if (d < need) continue;
        P.push(x, y);
        active.p.point(n);
        if (op.tool === "stamp") {
          A.sfx("pop");
        } else sound(op, d);
      }
    });
    function end(e) {
      if (!active || e.pointerId !== active.id) return;
      const { op, p } = active;
      p.end();
      if (op.tool === "rainbow") hue = (op.hue + p.dist * 0.55) % 360;
      const again = active.reload;
      active = null;
      commit(op);
      if (again) renderInk();
      const b = board.getBoundingClientRect();
      if (Math.round(b.width - 8) !== W || Math.round(b.height - 8) !== H) fit(); // 긋는 동안 바뀐 화면 크기
    }
    inkCv.addEventListener("pointerup", end);
    inkCv.addEventListener("pointercancel", end);

    /* ---------- 버튼 ---------- */
    ctx.tap(bUndo, () => {
      if (active) return;
      if (live) stopLive();
      if (!ops.length) {
        U.replay(bUndo, "wrong");
        A.sfx("bad");
        KP.voice.say("더 되돌릴 수 없어요");
        return;
      }
      ops.pop();
      renderInk();
      changed();
      recheckTrace();
      U.replay(bUndo, "wig");
      A.sfx("slide");
    });
    KP.hold(
      bClear,
      900,
      () => {
        commit({ tool: "clear" });
        renderInk();
        traceFresh = false; // 다 지우면 따라 그리기 열쇠 별도 처음부터
        if (traceDone) {
          traceDone = false; // 다 지우면 따라 그리기도 처음부터 (금색 선 → 점선)
          drawPaper();
        }
        A.sfx("whoosh");
        U.replay(board, "dw-shake");
        KP.voice.say("깨끗해졌어요! 새로 그려 봐요");
      },
      () => {
        A.sfx("tick");
        KP.voice.say("꾹 누르고 있어요");
      }
    );
    ctx.tap(bPaper, () => {
      const i = PAPERS.findIndex((p) => p.id === pref.paper);
      const p = PAPERS[(i + 1) % PAPERS.length];
      pref.paper = p.id;
      if (p.id === "trace") pref.traceK = ((pref.traceK || 0) + 1) % TRACES.length; // 올 때마다 다른 그림
      if (p.id === "ask") pref.askK = ((pref.askK || 0) + 1) % ASKS.length;
      traceDone = false;
      savePref();
      drawPaper();
      refresh();
      draftDirty = true;
      rev++;
      unsaved = true;
      ctx.cancel(draftT);
      draftT = ctx.after(1500, saveDraft);
      U.replay(bPaper, "jump");
      A.sfx("slide");
      if (p.id === "trace") {
        KP.voice.say(TRACES[pref.traceK].n + "! 따라 그려요!");
        ctx.after(200, checkTrace); // 이미 그려 둔 그림이 선을 다 덮고 있으면 바로
      } else if (p.id === "ask") sayAsk();
      else KP.voice.say(p.name);
    });
    const askNow = () => ASKS[(pref.askK || 0) % ASKS.length];
    function sayAsk() {
      const a = askNow();
      return KP.voice.say(a[1] + "! " + a[3] + "! 그려 주세요!");
    }
    ctx.sayAsk = () => pref.paper === "ask" && sayAsk();

    /* ---------- 🪄 살아나라 ---------- */
    let live = 0,
      liveK = U.rand(4);
    function stopLive() {
      ctx.cancel(live);
      live = 0;
      inkCv.className = "";
    }
    /** 그림 층이 음악에 맞춰 4.5초 춤춤 (춤 4가지 차례로) */
    function startLive() {
      stopLive();
      liveK = (liveK + 1) % 4;
      inkCv.className = "live live" + liveK;
      A.sfx("sparkle");
      A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["F5", 1], ["A5", 1], ["G5", 2], ["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["D5", 1], ["B4", 1], ["C5", 2]], { beat: 0.27, inst: "marimba", vol: 0.2 });
      return new Promise((res) => {
        live = ctx.after(4500, () => {
          stopLive();
          res();
        });
      });
    }
    ctx.stopLive = stopLive;
    ctx.tap(bLive, () => {
      if (active) return;
      U.replay(bLive, "jump");
      if (isEmpty()) {
        A.sfx("bad");
        KP.voice.say("먼저 그림을 그려 봐요!");
        return;
      }
      if (live) return stopLive();
      startLive();
      KP.voice.say("춤춰요!");
    });
    ctx.tap(bSave, async () => {
      if (bSave.dataset.busy || active) return;
      if (isEmpty()) {
        U.replay(bSave, "wrong");
        A.sfx("bad");
        KP.voice.say("먼저 그림을 그려 봐요!"); // 눌러 본 것일 뿐 → 틀림으로 세지 않음 (2026-12-24)
        return;
      }
      if (!unsaved) {
        U.replay(bSave, "wig");
        KP.voice.say("벌써 내 작품에 저장했어요!");
        return;
      }
      bSave.dataset.busy = "1";
      const img = flatJpeg();
      const at = rev; // 저장하는 사이 더 그렸으면 '저장됨'으로 표시하지 않음
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "draw", img, t: Date.now(), date: KP.gate.monthDay() });
      if (ok) {
        flyAway(img, board); // 저장됐을 때만 '내 작품으로 날아가기' (실패해도 날아가서 저장된 줄 알던 것)
        if (rev === at) {
          unsaved = false;
          draftDirty = true; // 임시저장에도 '저장된 그림' 표시
          ctx.cancel(draftT);
          draftT = ctx.after(1500, saveDraft);
        }
        KP.toast("🖼️ 내 작품에 저장했어요!");
        A.sfx("sticker");
        cheer(2200);
        bigYay();
        delete bSave.dataset.busy; // 기다리는 중에 나가도 버튼이 잠기지 않게
        // 열쇠 별: 지난 저장 뒤로 6획 이상 그렸을 때만 (점 하나 + 💾 반복 방지)
        const few = strokesSince < 6 && !traceFresh; // 따라 그리기를 끝낸 그림은 획이 적어도 별
        traceFresh = false;
        const strokes = strokesSince;
        strokesSince = 0;
        ctx.after(900, async () => {
          // 부탁 종이면 친구가 먼저 좋아함
          if (pref.paper === "ask" && strokes >= 1) {
            thanks();
            await Promise.all([ctx.wait(1700), KP.voice.say(askNow()[4] ? "냠냠! 고마워요!" : "우와! 고마워요!")]);
            if (!ctx._active) return;
          }
          if (few) ctx._fewChoice = true;
          const ok2 = await ctx.win({ msg: U.pick(["내 작품에 저장했어요!", "우와, 정말 예뻐요!", "멋져요!", "참 잘했어요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 말)
          // 부탁 종이는 저장됐으면 새 종이 + 다음 친구 부탁 (그림은 내 작품에 있고, 되돌리기로도 다시 나옴)
          if (ok2 && pref.paper === "ask" && rev === at && !unsaved && !active) {
            commit({ tool: "clear" });
            renderInk();
            pref.askK = ((pref.askK || 0) + 1) % ASKS.length;
            savePref();
            drawPaper();
            strokesSince = 0;
            A.sfx("whoosh");
            sayAsk();
          }
        });
      } else {
        delete bSave.dataset.busy;
        KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        KP.voice.say("앗, 저장이 안 됐어요. 다시 눌러 볼까요?");
      }
    });
    /** 부탁 종이: 친구 자리에서 하트가 퐁퐁 */
    function thanks() {
      const b = askBox();
      for (let i = 0; i < 6; i++)
        ctx.after(i * 170, () => {
          const h = U.el("div", "dw-heart", KP.E(U.pick(["❤️", "💖", askNow()[4] ? "😋" : "💖"])));
          Object.assign(h.style, { left: b.x + (Math.random() - 0.5) * b.s * 0.7 + "px", top: b.y - b.s * 0.4 + "px" });
          board.appendChild(h);
          setTimeout(() => h.remove(), 1500);
        });
      A.sfx("sparkle");
    }
    /** 저장한 그림이 홈(갤러리) 쪽으로 날아가는 연출 */
    function flyAway(img, fromEl) {
      const a = fromEl.getBoundingClientRect();
      const home = ctx.root.querySelector(".bar .home");
      const b = home ? home.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img");
      f.src = img;
      Object.assign(f.style, {
        position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", objectFit: "contain",
        zIndex: 90, borderRadius: "18px", background: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,.25)", pointerEvents: "none",
        transition: "transform .9s cubic-bezier(.5,-0.35,.6,1), opacity .9s", transformOrigin: "center",
      });
      document.body.appendChild(f);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          f.style.transform =
            "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.06) rotate(25deg)";
          f.style.opacity = "0.5";
        })
      );
      setTimeout(() => {
        f.remove();
        if (home) U.replay(home, "bump");
      }, 950);
    }

    ctx.drew = () => ops.length > 0 || !!active;
    ctx.fit = fit;
    ctx.refresh = refresh;
    ctx.setPaper = (p, k) => {
      pref.paper = p;
      if (k != null && p === "ask") pref.askK = k;
      if (k != null && p === "trace") pref.traceK = k;
      traceDone = false;
      savePref();
      drawPaper();
      refresh();
    };
    ctx.markLoaded = (dirty, draft = false) => {
      unsaved = dirty;
      draftDirty = draft;
    };
    refresh();
  },
  start(ctx) {
    ctx.frReset();
    ctx.refresh();
    const go = () => {
      if (!ctx._active) return;
      if (!ctx.fit()) return requestAnimationFrame(go);
      const pend = KP.pendingDraw;
      if (pend) {
        KP.pendingDraw = null;
        const sess = ctx._session,
          first = !ctx.loadedOnce;
        ctx.rescue().then((ok) => {
          if (!ctx._active || ctx._session !== sess) return;
          if (!ok) {
            KP.toast("저장 공간이 모자라 이어 그리기를 열지 못했어요. 그리던 그림은 그대로 있어요.");
            if (first) {
              ctx.loadedOnce = false; // 그리던 그림을 다시 불러옴
              go();
            }
            return;
          }
          ctx.setPaper("white");
          ctx.loadInto(pend.img, (good) => {
            if (!good) return;
            ctx.markLoaded(false, true); // 이어 그리기: 임시저장은 하고, 그대로 다시 저장해 중복 작품이 생기지는 않게
            ctx.saveDraft();
          });
          KP.voice.say("이어서 그려 봐요!");
        });
      } else if (!ctx.loadedOnce) {
        KP.db.get("photos", "draw-draft").then((dr) => {
          if (dr) {
            // 다 읽기 전에 나갔어도 불러 둠 (예전엔 다음에 들어오면 빈 종이였고, 거기에 그리면 임시저장이 덮였음)
            const drew = ctx.drew(); // 읽는 사이에 벌써 그리기 시작했나
            if (dr.paper) ctx.setPaper(dr.paper, dr.k);
            ctx.loadInto(
              dr.ink || dr.img,
              (ok) => {
                if (!ok) return;
                ctx.markLoaded(drew || !dr.saved, drew);
                if (!ctx._active) ctx.saveDraft();
              },
              true
            );
            if (ctx._active) KP.voice.say("그리던 그림이에요. 이어서 그려 봐요!");
          } else if (ctx._active) KP.voice.say(innerWidth > innerHeight ? "손가락으로 쓱쓱 그려 봐요!" : "손가락으로 쓱쓱 그려 봐요! 아래에서 색을 골라요."); // 가로 화면은 색이 오른쪽
        });
      } else if (!ctx.sayAsk()) KP.voice.say("손가락으로 쓱쓱 그려 봐요!");
      ctx.loadedOnce = true;
    };
    requestAnimationFrame(go);
    if (!ctx.drewOnce) ctx.hint(() => ctx.body.querySelector(".dw-board"), "손가락으로 그림을 그려 봐요!");
  },
  stop(ctx) {
    ctx.stopLive();
    ctx.saveDraft();
  },
});
