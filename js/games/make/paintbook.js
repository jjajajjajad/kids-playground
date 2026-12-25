/* 색칠 놀이 — 그림 칸을 톡 눌러 색 채우기 + 🖍️ 크레파스로 칸 안에 쓱쓱 칠하기
   - 장면 8개(쉬운 것 → 칸이 많은 것: 집·자동차·물고기·로켓·꽃·성·나비·공룡), 장면 고르기는 썸네일 창
   - 도구: 🪣 붓기(칸 한 번에) / 🖍️ 크레파스(누른 칸 안에서만 칠해짐 — 칸 모양 clipPath)
   - 작은 칸(꽃잎·공룡 점)은 살짝 빗나가도 가까운 작은 칸이 칠해짐
   - 색 12가지 + 무지개·반짝이 특수색, 되돌리기, 처음처럼(꾹)
   - 칠한 상태는 장면마다 자동 저장(KP.store "paintbook:fills") → 껐다 켜도 그대로
   - ✅ 완성 → 내 작품(kind "paint") 저장 → 그림을 액자로 크게 보여 주고 → 축하 → 그다음 새 종이
   - 🖨️ 장면 고르기 화면에서 빈 도안 출력(종이에 크레파스로 칠하기) */
"use strict";
KP.game({
  id: "paintbook",
  icon: "🖍️",
  name: "색칠 놀이",
  cat: "make",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("paintbook", `
      .pb{flex:1;min-height:0;display:grid;gap:10px;padding:2px 12px 12px;
        --sw:clamp(40px,6.6vh,54px);--ab:clamp(54px,8.6vh,68px);
        grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"acts board pal"}
      .pb .board{grid-area:board;margin:0;background:#fff;border:4px solid #fff}
      .pb-acts{grid-area:acts;display:flex;flex-direction:column;gap:10px;justify-content:center;align-items:center}
      .pb-pal{grid-area:pal;display:grid;grid-template-columns:repeat(2,var(--sw));gap:10px;align-content:center;justify-content:center}
      .pb-act{width:var(--ab);height:var(--ab);border-radius:20px;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.14);font-size:calc(var(--ab) * .56);display:flex;align-items:center;justify-content:center;position:relative}
      .pb-act:active{transform:translateY(3px)}
      .pb-act.done{background:var(--grass);box-shadow:0 5px 0 #1d7f45}
      .pb-act.off{opacity:.4}
      .pb-act.scn svg{width:80%;height:80%}
      .pb-tools{grid-column:1/-1;display:flex;gap:8px;justify-content:center}
      .pb-tool{min-width:var(--sw);height:var(--sw);padding:0 6px;border-radius:16px;background:#fff;box-shadow:0 4px 0 rgba(47,58,102,.14);display:flex;align-items:center;justify-content:center;gap:4px;font-size:calc(var(--sw) * .5);line-height:1}
      .pb-tool span{display:none;font-size:14px;color:var(--ink)}
      .pb-tool.sel{background:#ffe79a;box-shadow:0 0 0 3px var(--ink),0 4px 0 rgba(47,58,102,.14)}
      .pb-card .lv{font-size:.8em;opacity:.85;margin-left:2px}
      .pb-polar{position:fixed;left:50%;top:46%;z-index:90;width:min(74vw,520px);background:#fff;border-radius:18px;padding:12px 12px 8px;box-shadow:0 16px 40px rgba(0,0,0,.3);
        transform:translate(-50%,-50%) rotate(-3deg);animation:pbPolar .45s cubic-bezier(.3,1.5,.6,1) backwards;pointer-events:none;text-align:center;font-size:clamp(18px,2.6vw,26px);color:var(--ink)}
      .pb-polar img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;border-radius:10px;background:#fff;box-shadow:inset 0 0 0 2px #eef1f7}
      .pb-polar b{display:block;font-weight:400;padding-top:6px}
      .pb-polar.go{transition:transform .9s cubic-bezier(.5,-0.35,.6,1),opacity .9s}
      @keyframes pbPolar{from{transform:translate(-50%,-50%) scale(.3) rotate(-14deg);opacity:0}}
      .pb-board.wipe svg{animation:pbWipe .7s ease-in-out}
      @keyframes pbWipe{0%{transform:none}45%{transform:translateX(-8%) rotate(-3deg);opacity:.2}55%{transform:translateX(8%) rotate(3deg);opacity:.2}100%{transform:none;opacity:1}}
      .pb-sw{width:var(--sw);height:var(--sw);border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.14);transition:transform .12s}
      .pb-sw.light{border-color:#e4e8f2}
      .pb-sw.sel{transform:scale(1.18);box-shadow:0 0 0 4px var(--ink),0 4px 0 rgba(0,0,0,.14)}
      .pb-sw.myPaint{position:relative;border-color:#ffe7a3}
      .pb-sw.myPaint .tag{position:absolute;right:-9px;top:-9px;font-size:calc(var(--sw) * .36);line-height:1;pointer-events:none}
      .pb-sep{grid-column:1/-1;height:3px;margin:1px 4px;border-radius:3px;background:repeating-linear-gradient(90deg,#c9d2e6 0 6px,transparent 6px 11px)}
      .pb-pal.mine3{grid-template-columns:repeat(3,var(--sw))}
      /* 내 물감 묶음: 넓은 화면에선 격자에 그대로 섞임(display:contents), 폰에선 한 줄 가로 스크롤 */
      .pb-mine{display:contents}
      .pb-svg .pb-r{cursor:pointer;transition:fill .18s}
      .pb-svg .pb-r.pop{animation:pbPop .35s ease-out;transform-box:fill-box;transform-origin:center}
      @keyframes pbPop{40%{transform:scale(1.06)}}
      .pb-spark{position:fixed;pointer-events:none;z-index:40;font-size:34px;animation:pbSpark .7s ease-out forwards}
      @keyframes pbSpark{from{transform:translate(-50%,-50%) scale(.3);opacity:1}to{transform:translate(-50%,-120%) scale(1.3);opacity:0}}
      .pb-pick{position:absolute;inset:0;z-index:20;background:rgba(238,249,255,.97);display:none;flex-direction:column;align-items:center;padding:10px 14px 16px;gap:10px}
      .pb-pick.show{display:flex;animation:enter .3s}
      .pb-pick h3{font-weight:400;font-size:clamp(22px,3.4vw,32px);color:var(--ink)}
      .pb-grid{flex:1;min-height:0;width:100%;max-width:980px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;align-content:center;overflow-y:auto}
      .pb-card{background:#fff;border-radius:20px;padding:8px;box-shadow:var(--shadow);display:flex;flex-direction:column;align-items:center;gap:4px;font-size:clamp(16px,2.2vw,22px);animation:cardIn .4s backwards;animation-delay:calc(var(--i) * 40ms)}
      .pb-card svg{width:100%;aspect-ratio:4/3;display:block;border-radius:12px;background:#fff}
      .pb-card.now{box-shadow:0 0 0 5px var(--sun),var(--shadow)}
      .pb-card:active{transform:scale(.96)}
      /* 세로 화면(폰·세로 태블릿): 위 단추 줄 / 그림 / 아래 도구+색. 폰에서도 단추·색 64px 안팎 (2026-11-08) */
      @media (max-aspect-ratio:1/1){
        .pb{gap:8px;padding:2px 6px 8px;--sw:clamp(52px,min(calc((100vw - 50px) / 5 - 4px),8vh),72px);--ab:clamp(56px,min(calc((100vw - 56px) / 5),9vh),86px);
          grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"acts" "board" "pal"}
        .pb-acts{flex-direction:row;gap:6px}
        .pb-pal,.pb-pal.mine3{grid-template-columns:repeat(auto-fit,var(--sw));gap:6px 5px}
        /* 내 물감이 많아도 그림판이 작아지지 않게: 한 줄로 두고 옆으로 밀어 봄 (2026-11-08) */
        .pb-mine{grid-column:1/-1;display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding:8px 10px;margin:-6px 0;scrollbar-width:none;touch-action:pan-x}
        .pb-mine::-webkit-scrollbar{display:none}
        .pb-mine>.pb-sw{flex:none}
        .pb-mine>:first-child{margin-left:auto}
        .pb-mine>:last-child{margin-right:auto}
      }
      /* 폰 세로 + 내 물감: 도구 2개(글자 숨김)와 내 물감 줄을 한 줄에 → 그림판이 덜 줄어듦 */
      @media (max-aspect-ratio:1/1) and (max-width:560px){
        .pb-pal.hasMine .pb-tools{grid-column:1/span 2;gap:5px}
        .pb-pal.hasMine .pb-tool{padding:0;width:var(--sw)}
        .pb-pal.hasMine .pb-tool span{display:none}
        .pb-pal.hasMine .pb-mine{grid-column:3/-1;padding:8px 6px;margin:-8px 0}
        .pb-tool span{display:inline}
        .pb-tool{padding:0 14px}
        .pb-grid{grid-template-columns:repeat(2,1fr);gap:10px}
      }
      @media (orientation:landscape) and (max-height:500px){
        /* 폰 가로: 5칸 격자 → 기본 14색이 3줄에 다 보임(무지개·반짝이 안 잘림), 내 물감은 위 한 줄 가로 스크롤 (2026-11-08) */
        .pb{gap:8px;padding:2px 10px 8px;--sw:min(14.4vh,56px);--ab:min(16.4vh,64px)}
        .pb-tool{min-width:var(--ab);height:var(--ab);font-size:calc(var(--ab) * .5)} /* 도구(🪣/🖍️) 64px (2026-11-09) */
        .pb-acts{gap:6px}
        .pb-pal,.pb-pal.mine3{grid-template-columns:repeat(5,var(--sw));gap:6px;align-content:center;overflow-y:auto;padding:8px 10px}
        .pb-mine{grid-column:1/-1;display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:7px 9px;margin:-7px -9px;scrollbar-width:none;touch-action:pan-x}
        .pb-mine::-webkit-scrollbar{display:none}
        .pb-mine>.pb-sw{flex:none}
      }
      /* ---- 점토 책상 (2026-12-25 4차): 도안 선·칠한 색은 그대로, 바깥만 — 나무 책상, 책상에 놓인 종이 그림자, 점토 단추, 종이 뒤에서 구경하는 친구 ---- */
      .stage.pbOn{background:#d9a066 url(assets/play-clay/table/wood-count.webp) 50% 0/cover}
      .pbOn .pb{position:relative}
      .pbOn .pb .board{z-index:1;box-shadow:0 4px 0 #efe3cc,0 8px 0 #d8c4a0,8px 18px 18px rgba(60,35,15,.36)}
      .pbOn .pb-act,.pbOn .pb-tool{background:#fffaf0;box-shadow:0 5px 0 #cfb284,4px 10px 9px rgba(60,35,15,.28)}
      .pbOn .pb-act:active,.pbOn .pb-tool:active{transform:translateY(4px) scale(.94);box-shadow:0 1px 0 #cfb284,2px 4px 5px rgba(60,35,15,.28)}
      .pbOn .pb-act.done{background:var(--grass);box-shadow:0 5px 0 #1d7f45,4px 10px 9px rgba(60,35,15,.28)}
      .pbOn .pb-tool.sel{background:#ffe79a;box-shadow:0 0 0 3px var(--ink),0 5px 0 #cfb284,4px 10px 9px rgba(60,35,15,.28)}
      .pbOn .pb-sw{box-shadow:0 4px 0 rgba(90,50,20,.34),3px 9px 7px rgba(60,35,15,.3)}
      .pbOn .pb-sw.sel{box-shadow:0 0 0 4px var(--ink),0 4px 0 rgba(90,50,20,.34),3px 9px 7px rgba(60,35,15,.3)}
      .pbOn .pb-sep{background:repeating-linear-gradient(90deg,#8a5a34 0 6px,transparent 6px 11px)}
      .pbOn .pb-pick{background:#ecd3a4 url(assets/play-clay/table/wood-add.webp) 50% 0/cover}
      .pbOn .pb-pick h3{background:#fff7e3;border-radius:999px;padding:2px 22px;box-shadow:0 4px 0 #d6bd92}
      .pbOn .pb-card{background:#fffaf0;box-shadow:0 6px 0 #d6bd92,5px 12px 11px rgba(60,35,15,.26)}
      .pbOn .pb-card.now{box-shadow:0 0 0 5px var(--sun),0 6px 0 5px #d9a000,5px 12px 11px rgba(60,35,15,.26)}
      /* 단추 줄 위아래가 넉넉한 화면(태블릿 가로)에서만: 종이 뒤에서 빼꼼 보는 강아지, 아래엔 걸레와 막대 */
      .pb-fr,.pb-prop{display:none;position:absolute;z-index:0}
      @media (orientation:landscape) and (min-height:760px){
        .pb-fr{display:block;left:6px;top:1.2vh;--fs:13vh;width:var(--fs);height:calc(var(--fs) * .9);overflow:hidden}
        .pb-prop{display:block;left:2px;bottom:1.6vh;width:10.5vh;height:9vh;pointer-events:none}
      }
      .pb-fr span{position:absolute;left:-50%;top:-30%;width:200%;height:calc(var(--fs) * 2);transform-origin:50% 60%;animation:pbBr 3.4s ease-in-out infinite}
      .pb-fr img{position:absolute;inset:0;width:100%;height:100%}
      .pb-fr img.hp,.pb-fr.yay img{visibility:hidden}
      .pb-fr.yay img.hp{visibility:visible}
      .pb-fr.yay span{animation:pbYay .5s ease-in-out 4}
      .pb-fr.tap span{animation:pbYay .4s ease-in-out 1}
      @keyframes pbBr{50%{transform:translateY(-1.2%) scale(1.012,1.022)}}
      @keyframes pbYay{0%,100%{transform:translateY(3%) scale(1.04,.96)}50%{transform:translateY(-5%) scale(.97,1.04)}}
      .pb-prop img{position:absolute;left:0;bottom:0;width:100%;height:auto}
      .pb-prop::after{content:"";position:absolute;z-index:-1;left:8%;right:-6%;bottom:-6%;height:36%;background:radial-gradient(closest-side,rgba(60,35,15,.36),rgba(60,35,15,0))}
      @media (prefers-reduced-motion:reduce){.pb-fr span{animation:none}}
      /* 저장했을 때: 책상 아래에서 친구가 크게 올라와 만세 — 폰에도 나옴. 누르는 것을 막지 않고(pointer-events 없음) 2초 뒤 내려감 */
      .pbBig{position:absolute;z-index:6;left:24%;bottom:0;width:min(40vh,46vw,300px);aspect-ratio:1;margin-left:calc(min(40vh,46vw,300px) / -2);pointer-events:none;visibility:hidden}
      .pbBig img{position:absolute;inset:0;width:100%;height:100%}
      .pbBig.on{visibility:visible;animation:pbBig 2.1s ease-in-out both}
      @keyframes pbBig{0%{transform:translateY(112%)}15%{transform:translateY(12%) scale(.97,1.05)}26%{transform:translateY(22%) scale(1.05,.95)}38%{transform:translateY(11%)}50%{transform:translateY(21%) scale(1.04,.96)}62%{transform:translateY(13%)}82%{transform:translateY(17%)}100%{transform:translateY(112%)}}
    `);

    /* ---------- 장면 ---------- */
    const LINE = "#3b3552";
    const at = (o) =>
      Object.entries(o)
        .map(([k, v]) => k + '="' + v + '"')
        .join(" ");
    const r = (tag, o) => "<" + tag + ' class="pb-r" fill="#ffffff" stroke="' + LINE + '" stroke-width="4" stroke-linejoin="round" ' + at(o) + "/>";
    const bgR = (o) => "<rect class=\"pb-r\" fill=\"#ffffff\" stroke=\"none\" " + at(Object.assign({ x: 0, y: 0, width: 400, height: 300 }, o || {})) + "/>";
    const l = (d, w) => '<path d="' + d + '" fill="none" stroke="' + LINE + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
    const dk = (tag, o) => "<" + tag + ' fill="' + LINE + '" pointer-events="none" ' + at(o) + "/>";
    const star = (cx, cy, R, rr = 0.45) => {
      const p = [];
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5,
          rad = k % 2 ? R * rr : R;
        p.push((cx + Math.cos(a) * rad).toFixed(1) + "," + (cy + Math.sin(a) * rad).toFixed(1));
      }
      return r("polygon", { points: p.join(" ") });
    };
    const cloud = (x, y, s = 1) =>
      r("path", { d: `M${x} ${y} a${16 * s} ${16 * s} 0 0 1 ${22 * s} ${-18 * s} a${22 * s} ${22 * s} 0 0 1 ${40 * s} ${2 * s} a${16 * s} ${16 * s} 0 0 1 ${8 * s} ${30 * s} h${-62 * s} a${12 * s} ${12 * s} 0 0 1 ${-8 * s} ${-14 * s}z` });
    const smallFlower = (x, y) =>
      [0, 72, 144, 216, 288].map((a) => r("circle", { cx: x + Math.cos((a * Math.PI) / 180) * 9, cy: y + Math.sin((a * Math.PI) / 180) * 9, r: 7 })).join("") + r("circle", { cx: x, cy: y, r: 6 });

    const SCENES = [
      {
        id: "house", em: "🏠", name: "집", hard: 0,
        svg: () =>
          bgR() + r("path", { d: "M0 228 Q200 205 400 228 L400 300 L0 300Z" }) +
          r("circle", { cx: 58, cy: 56, r: 28 }) + l("M58 16 V6 M58 96 V106 M18 56 H8 M98 56 H108 M30 28 L23 21 M86 84 L93 91 M86 28 L93 21 M30 84 L23 91", 4) +
          cloud(278, 64, 1.1) +
          r("rect", { x: 240, y: 70, width: 24, height: 48 }) +
          r("polygon", { points: "92,138 200,58 308,138" }) +
          r("rect", { x: 112, y: 138, width: 176, height: 104 }) +
          r("rect", { x: 180, y: 176, width: 42, height: 66, rx: 6 }) + dk("circle", { cx: 213, cy: 211, r: 3.5 }) +
          r("rect", { x: 128, y: 156, width: 38, height: 36, rx: 4 }) + l("M147 156 V192 M128 174 H166", 3) +
          r("rect", { x: 236, y: 156, width: 38, height: 36, rx: 4 }) + l("M255 156 V192 M236 174 H274", 3) +
          r("path", { d: "M186 242 L216 242 L240 300 L162 300Z" }) +
          r("rect", { x: 338, y: 176, width: 16, height: 58, rx: 3 }) + r("circle", { cx: 346, cy: 156, r: 34 }) +
          smallFlower(40, 262) + smallFlower(80, 280) + smallFlower(300, 270),
      },
      {
        id: "flower", em: "🌻", name: "꽃", hard: 1,
        svg: () =>
          bgR() + r("path", { d: "M0 238 Q110 214 210 236 T400 230 L400 300 L0 300Z" }) +
          r("circle", { cx: 352, cy: 50, r: 24 }) + cloud(40, 60, 0.9) +
          r("path", { d: "M195 128 Q188 196 198 250 L208 250 Q198 196 207 128Z" }) +
          r("path", { d: "M200 206 Q160 174 136 196 Q162 224 200 212Z" }) +
          r("path", { d: "M205 184 Q246 152 268 172 Q242 202 205 192Z" }) +
          [0, 45, 90, 135, 180, 225, 270, 315].map((a) => r("ellipse", { cx: 200, cy: 58, rx: 19, ry: 33, transform: "rotate(" + a + " 200 98)" })).join("") +
          r("circle", { cx: 200, cy: 98, r: 27 }) + dk("circle", { cx: 191, cy: 92, r: 3.5 }) + dk("circle", { cx: 209, cy: 92, r: 3.5 }) + l("M190 104 Q200 113 210 104", 3) +
          r("rect", { x: 144, y: 240, width: 112, height: 16, rx: 6 }) + r("path", { d: "M152 256 H248 L236 298 H164Z" }) +
          smallFlower(60, 262) + smallFlower(340, 266),
      },
      {
        id: "fish", em: "🐠", name: "물고기", hard: 0,
        svg: () =>
          bgR() + r("path", { d: "M0 262 Q100 248 200 262 T400 258 L400 300 L0 300Z" }) +
          r("path", { d: "M40 262 Q20 222 42 190 Q60 160 44 130 Q74 160 60 190 Q46 224 58 262Z" }) +
          r("path", { d: "M356 262 Q336 230 352 200 Q368 176 356 152 Q384 176 372 204 Q360 232 372 262Z" }) +
          r("path", { d: "M262 150 L338 96 Q326 150 338 204Z" }) +
          r("path", { d: "M150 98 Q190 50 242 98Z" }) + r("path", { d: "M168 198 Q200 238 228 200Z" }) +
          r("ellipse", { cx: 180, cy: 150, rx: 100, ry: 58 }) +
          r("path", { d: "M196 94 Q178 150 196 206 L222 202 Q206 150 220 98Z" }) +
          r("path", { d: "M240 104 Q228 150 240 196 L258 186 Q250 150 258 114Z" }) +
          l("M122 120 Q138 150 122 180", 3) + r("circle", { cx: 108, cy: 136, r: 13 }) + dk("circle", { cx: 105, cy: 137, r: 6 }) + l("M82 162 Q92 168 100 162", 3) +
          r("circle", { cx: 70, cy: 88, r: 10 }) + r("circle", { cx: 52, cy: 58, r: 14 }) + r("circle", { cx: 78, cy: 30, r: 8 }) +
          star(300, 272, 18, 0.5),
      },
      {
        id: "car", em: "🚗", name: "자동차", hard: 0,
        svg: () =>
          bgR() + r("rect", { x: 0, y: 236, width: 400, height: 64 }) + '<path d="M10 272 H390" stroke="' + LINE + '" stroke-width="4" stroke-dasharray="26 18" pointer-events="none"/>' +
          r("circle", { cx: 340, cy: 52, r: 26 }) + cloud(50, 62, 1) +
          r("path", { d: "M118 140 L150 90 H252 L292 140Z" }) +
          r("path", { d: "M140 136 L162 100 H196 V136Z" }) + r("path", { d: "M206 136 V100 H244 L270 136Z" }) +
          r("rect", { x: 54, y: 136, width: 294, height: 66, rx: 22 }) + l("M201 140 V198", 3) + l("M180 156 H192 M220 156 H232", 3) +
          r("circle", { cx: 332, cy: 158, r: 10 }) + r("rect", { x: 58, y: 150, width: 12, height: 18, rx: 3 }) +
          r("rect", { x: 40, y: 184, width: 30, height: 14, rx: 6 }) + r("rect", { x: 332, y: 184, width: 30, height: 14, rx: 6 }) +
          r("circle", { cx: 120, cy: 206, r: 30 }) + r("circle", { cx: 120, cy: 206, r: 12 }) +
          r("circle", { cx: 284, cy: 206, r: 30 }) + r("circle", { cx: 284, cy: 206, r: 12 }),
      },
      {
        id: "castle", em: "🏰", name: "성", hard: 1,
        svg: () =>
          bgR() + r("path", { d: "M0 250 Q200 232 400 250 L400 300 L0 300Z" }) + cloud(300, 60, 0.9) + r("circle", { cx: 50, cy: 44, r: 22 }) +
          r("path", { d: "M118 150 V132 H136 V146 H152 V132 H170 V146 H186 V132 H214 V146 H230 V132 H248 V146 H264 V132 H282 V252 H118Z" }) +
          r("rect", { x: 58, y: 118, width: 60, height: 134 }) + r("polygon", { points: "50,120 88,48 126,120" }) + l("M88 48 V22", 3) + r("polygon", { points: "88,22 114,30 88,38" }) +
          r("rect", { x: 282, y: 118, width: 60, height: 134 }) + r("polygon", { points: "274,120 312,48 350,120" }) + l("M312 48 V22", 3) + r("polygon", { points: "312,22 338,30 312,38" }) +
          r("rect", { x: 166, y: 92, width: 68, height: 160 }) + r("polygon", { points: "158,94 200,26 242,94" }) + l("M200 26 V8", 3) + r("polygon", { points: "200,8 222,15 200,22" }) +
          r("path", { d: "M178 252 V214 a22 22 0 0 1 44 0 V252Z" }) + l("M200 194 V252", 3) +
          r("circle", { cx: 200, cy: 134, r: 13 }) +
          r("path", { d: "M78 178 v-16 a10 10 0 0 1 20 0 v16Z" }) + r("path", { d: "M302 178 v-16 a10 10 0 0 1 20 0 v16Z" }) +
          smallFlower(30, 276) + smallFlower(370, 276),
      },
      {
        id: "rocket", em: "🚀", name: "로켓", hard: 0,
        svg: () =>
          bgR() + r("circle", { cx: 332, cy: 60, r: 32 }) + r("circle", { cx: 322, cy: 50, r: 7 }) + r("circle", { cx: 344, cy: 74, r: 5 }) +
          r("circle", { cx: 72, cy: 228, r: 36 }) + r("path", { d: "M14 246 Q72 214 132 214 Q140 220 128 226 Q72 240 18 256 Q8 254 14 246Z" }) +
          star(60, 60, 16) + star(126, 126, 11) + star(352, 172, 14) + star(300, 262, 12) + star(360, 120, 8) +
          r("path", { d: "M176 238 Q200 300 224 238Z" }) + r("path", { d: "M188 238 Q200 272 212 238Z" }) +
          r("path", { d: "M168 186 L130 238 L172 232Z" }) + r("path", { d: "M232 186 L270 238 L228 232Z" }) +
          r("path", { d: "M200 40 Q250 92 236 240 H164 Q150 92 200 40Z" }) +
          r("path", { d: "M200 40 Q222 60 232 86 H168 Q178 60 200 40Z" }) +
          r("rect", { x: 166, y: 210, width: 68, height: 22, rx: 4 }) +
          r("circle", { cx: 200, cy: 134, r: 22 }) + r("circle", { cx: 200, cy: 134, r: 13 }),
      },
      {
        id: "dino", em: "🦕", name: "공룡", hard: 1,
        svg: () =>
          bgR() + r("path", { d: "M0 246 Q200 230 400 246 L400 300 L0 300Z" }) + r("circle", { cx: 60, cy: 50, r: 24 }) +
          r("path", { d: "M276 248 L330 132 H356 L400 210 V248Z" }) + r("path", { d: "M330 132 Q343 112 356 132 L350 146 Q343 136 336 146Z" }) + cloud(330, 70, 0.7) +
          r("rect", { x: 110, y: 200, width: 24, height: 46, rx: 9 }) + r("rect", { x: 142, y: 206, width: 24, height: 42, rx: 9 }) +
          r("rect", { x: 182, y: 204, width: 24, height: 44, rx: 9 }) + r("rect", { x: 210, y: 198, width: 24, height: 48, rx: 9 }) +
          r("path", { d: "M106 184 Q44 198 12 150 Q56 182 112 162Z" }) +
          r("polygon", { points: "108,152 116,128 128,148" }) + r("polygon", { points: "128,142 140,116 152,138" }) + r("polygon", { points: "152,136 166,110 178,136" }) + r("polygon", { points: "178,140 192,116 202,146" }) +
          r("path", { d: "M198 168 Q214 86 248 72 L268 90 Q238 102 232 178Z" }) +
          r("ellipse", { cx: 164, cy: 180, rx: 72, ry: 46 }) +
          r("ellipse", { cx: 266, cy: 78, rx: 28, ry: 19 }) + dk("circle", { cx: 274, cy: 72, r: 4 }) + l("M270 88 Q280 92 290 84", 3) +
          r("circle", { cx: 140, cy: 168, r: 11 }) + r("circle", { cx: 172, cy: 154, r: 8 }) + r("circle", { cx: 192, cy: 186, r: 10 }) + r("circle", { cx: 124, cy: 194, r: 7 }),
      },
      {
        id: "butterfly", em: "🦋", name: "나비", hard: 1,
        svg: () =>
          bgR() + r("path", { d: "M0 262 Q200 246 400 262 L400 300 L0 300Z" }) +
          r("path", { d: "M196 140 Q120 36 68 68 Q38 110 90 150 Q140 170 196 152Z" }) + r("path", { d: "M204 140 Q280 36 332 68 Q362 110 310 150 Q260 170 204 152Z" }) +
          r("path", { d: "M196 158 Q122 168 100 218 Q118 262 160 236 Q190 212 196 168Z" }) + r("path", { d: "M204 158 Q278 168 300 218 Q282 262 240 236 Q210 212 204 168Z" }) +
          r("circle", { cx: 106, cy: 98, r: 17 }) + r("circle", { cx: 294, cy: 98, r: 17 }) + r("circle", { cx: 152, cy: 128, r: 10 }) + r("circle", { cx: 248, cy: 128, r: 10 }) +
          r("circle", { cx: 140, cy: 212, r: 13 }) + r("circle", { cx: 260, cy: 212, r: 13 }) +
          r("ellipse", { cx: 200, cy: 166, rx: 11, ry: 50 }) + r("circle", { cx: 200, cy: 108, r: 15 }) +
          l("M195 96 Q180 70 170 64 M205 96 Q220 70 230 64", 3) + r("circle", { cx: 168, cy: 62, r: 6 }) + r("circle", { cx: 232, cy: 62, r: 6 }) +
          smallFlower(40, 274) + smallFlower(120, 282) + smallFlower(290, 280) + smallFlower(364, 272),
      },
    ];
    // 고르기 화면 순서: 칸이 큰 쉬운 그림 먼저 → 칸이 많은 그림(성·나비·공룡)은 뒤에 ⭐ 표시 (저장된 칠은 id 로 찾으니 순서와 무관)
    const EASY_ORDER = ["house", "car", "fish", "rocket", "flower", "castle", "butterfly", "dino"];
    SCENES.sort((a, b) => EASY_ORDER.indexOf(a.id) - EASY_ORDER.indexOf(b.id));
    const DEFS =
      '<defs><linearGradient id="pbRainbow" x1="0" y1="0" x2="1" y2="1">' +
      ["#ff3b30", "#ff9500", "#ffd60a", "#34c759", "#5ac8fa", "#1e6cff", "#8e5cf7"].map((c, i) => '<stop offset="' + (i / 6).toFixed(2) + '" stop-color="' + c + '"/>').join("") +
      '</linearGradient><pattern id="pbGlitter" patternUnits="userSpaceOnUse" width="36" height="36">' +
      '<rect width="36" height="36" fill="#ffd56b"/><rect width="18" height="18" fill="#ffb0e6"/><rect x="18" y="18" width="18" height="18" fill="#a8dcff"/>' +
      '<circle cx="6" cy="7" r="2" fill="#fff"/><circle cx="27" cy="12" r="1.5" fill="#fff"/><circle cx="14" cy="28" r="2.2" fill="#fff"/><circle cx="31" cy="30" r="1.3" fill="#fff"/>' +
      '<path d="M22 2 L23.2 6 L27 7 L23.2 8 L22 12 L20.8 8 L17 7 L20.8 6Z" fill="#fff"/><path d="M8 18 L9 21 L12 22 L9 23 L8 26 L7 23 L4 22 L7 21Z" fill="#fff"/></pattern></defs>';
    const svgFor = (sc) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet">' + DEFS + sc.svg() + "</svg>";

    const COLORS = [
      ["#ff3b30", "빨강"], ["#ff9500", "주황"], ["#ffd60a", "노랑"], ["#9be22d", "연두"], ["#1fb35a", "초록"], ["#5ac8fa", "하늘색"],
      ["#1e6cff", "파랑"], ["#8e5cf7", "보라"], ["#ff8fc1", "분홍"], ["#9a5b2e", "갈색"], ["#3b3552", "검정"], ["#ffffff", "하양"],
      ["url(#pbRainbow)", "무지개"], ["url(#pbGlitter)", "반짝이"],
    ];

    /* ---------- 상태 (장면별 칠한 색 영구 저장) ---------- */
    const fills = KP.store.get("paintbook:fills", {});
    let sceneId = KP.store.get("paintbook:scene", "house");
    if (!SCENES.find((s) => s.id === sceneId)) sceneId = "house";
    let color = KP.store.get("paintbook:color", "#ff3b30");
    let tool = KP.store.get("paintbook:tool", "fill"); // "fill" 붓기 | "crayon" 크레파스
    // 크레파스 획: 장면마다 [[칸 번호, 색, 굵기, 경로], ...] (오래된 것부터, 장면당 최근 MAX_STROKES 개·MAX_CHARS 글자까지만 저장)
    // 저장 용량(2026-11-08): 좌표는 정수, 획을 뗄 때 거의 일직선인 점은 빼고(간략화), 장면당 약 90KB 이하
    //   → iPad Safari localStorage(약 5MB)를 크레파스가 다 차지해 설정·사용 시간 저장까지 실패하는 일 방지
    let strokes = KP.store.get("paintbook:strokes", {});
    if (!strokes || typeof strokes !== "object" || Array.isArray(strokes)) strokes = {};
    const MAX_STROKES = 120,
      MAX_CHARS = 90000;
    /** 저장된 획 하나가 쓸 수 있는 모양인지 ([칸 번호, 색 글자, 굵기, 경로 글자]) — 깨진 백업이 와도 놀이가 안 터지게 */
    const okStroke = (x) =>
      Array.isArray(x) && x.length === 4 && Number.isInteger(x[0]) && x[0] >= 0 && typeof x[1] === "string" && x[1].length < 40 && Number.isFinite(+x[2]) && typeof x[3] === "string" && /^M[-\d. ML]+$/.test(x[3]);
    /** 경로 간략화: "M x y L x y …" → 정수 좌표 + 1.2px 안쪽으로 일직선인 점 빼기(더글러스-포커). 점 하나(콕 찍기)는 1px 짧은 선으로 */
    function simplify(d) {
      const n = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      const pts = [];
      for (let i = 0; i + 1 < n.length; i += 2) {
        const q = [Math.round(n[i]), Math.round(n[i + 1])];
        const last = pts[pts.length - 1];
        if (!last || last[0] !== q[0] || last[1] !== q[1]) pts.push(q);
      }
      if (!pts.length) return d;
      if (pts.length === 1) return "M" + pts[0][0] + " " + pts[0][1] + "L" + (pts[0][0] + 1) + " " + pts[0][1];
      const keep = new Uint8Array(pts.length);
      keep[0] = keep[pts.length - 1] = 1;
      const stack = [[0, pts.length - 1]];
      while (stack.length) {
        const [a, b] = stack.pop();
        const [ax, ay] = pts[a],
          [bx, by] = pts[b];
        const L = Math.hypot(bx - ax, by - ay);
        let best = -1,
          bd = 1.2;
        for (let i = a + 1; i < b; i++) {
          // 양 끝이 거의 같은 점(동그라미처럼 시작점으로 돌아온 획)이면 선까지의 거리 대신 시작점에서 떨어진 거리로 — 아니면 중간 점이 전부 지워짐
          const dd = L < 0.5 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L;
          if (dd > bd) {
            bd = dd;
            best = i;
          }
        }
        if (best > 0) {
          keep[best] = 1;
          stack.push([a, best], [best, b]);
        }
      }
      let out = "";
      pts.forEach((q, i) => keep[i] && (out += (out ? "L" : "M") + q[0] + " " + q[1]));
      return out;
    }
    /** 장면 하나의 획 목록 → 최근 것부터 MAX_STROKES 개·MAX_CHARS 글자까지 (오래된 획부터 빠짐) */
    function capList(list) {
      let chars = 0,
        k = list.length;
      while (k > 0 && list.length - k < MAX_STROKES) {
        const c = JSON.stringify(list[k - 1]).length + 1;
        if (chars + c > MAX_CHARS) break;
        chars += c;
        k--;
      }
      return list.slice(k);
    }
    // 예전 저장값(간략화 전)은 한 번만 줄여 둠 — 읽기는 그대로 되고, 모양이 이상한 획만 빠짐
    if (KP.store.get("paintbook:strokesV", 0) < 2) {
      try {
        for (const k of Object.keys(strokes)) {
          const list = Array.isArray(strokes[k]) ? strokes[k].filter(okStroke).map(([ri, c, w, d]) => [ri, c, w, simplify(d)]) : [];
          if (list.length) strokes[k] = capList(list);
          else delete strokes[k];
        }
        KP.store.set("paintbook:strokes", strokes);
        KP.store.set("paintbook:strokesV", 2);
      } catch (_) {}
    }
    let undo = []; // {f:[[칸, 이전 색]...], p:[[획, 층]...] (지운 획 되살리기), add:획(새 획 지우기)}
    let regions = [];
    let doneSaid = false,
      unsaved = false,
      saving = false,
      loadGen = 0; // 그림판을 새로 열 때마다 +1 (저장 축하 뒤 '새 종이'가 다른 그림을 지우지 않게)
    const NS = "http://www.w3.org/2000/svg";
    /** 칸 바로 뒤의 크레파스 층(<g class="pb-lay">) — 칸 모양으로 잘려서 밖으로 안 나감, 뒤에 그려지는 칸에는 가려짐 */
    const layOf = (e) => (e && e.nextSibling && e.nextSibling.classList && e.nextSibling.classList.contains("pb-lay") ? e.nextSibling : null);
    const colored = (e) => e.getAttribute("fill") !== "#ffffff" || !!(layOf(e) && layOf(e).firstChild);
    function strokeEl(svg, sid, regs, ri, c, w, d) {
      const reg = regs[ri];
      if (!reg) return null;
      let lay = layOf(reg);
      if (!lay) {
        const cid = "pbc-" + sid + "-" + ri;
        if (!svg.querySelector("[id='" + cid + "']")) {
          const cp = document.createElementNS(NS, "clipPath");
          cp.setAttribute("id", cid);
          const sh = reg.cloneNode(false);
          sh.removeAttribute("class");
          cp.appendChild(sh);
          svg.querySelector("defs").appendChild(cp);
        }
        lay = document.createElementNS(NS, "g");
        lay.setAttribute("class", "pb-lay");
        lay.setAttribute("clip-path", "url(#" + cid + ")");
        lay.setAttribute("pointer-events", "none");
        reg.after(lay);
      }
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", c);
      p.setAttribute("stroke-width", w);
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      p.setAttribute("stroke-opacity", ".92");
      lay.appendChild(p);
      return p;
    }
    /** 저장된 획 그리기 — 모양이 깨진 획은 조용히 건너뜀(예외 없음) */
    const drawSaved = (svg, sid, regs) => {
      const list = strokes[sid];
      if (!Array.isArray(list)) return;
      list.forEach((x) => {
        if (!okStroke(x)) return;
        try {
          strokeEl(svg, sid, regs, x[0], x[1], x[2], x[3]);
        } catch (_) {}
      });
    };
    /** 칸 색 저장 (작아서 바로) */
    const saveFills = () => {
      fills[sceneId] = regions.map((e) => e.getAttribute("fill"));
      KP.store.set("paintbook:fills", fills);
    };
    /** 크레파스 획 저장 — 지금 그림판(sceneId)의 획을 모아 씀 */
    let strokeT = 0;
    const saveStrokes = () => {
      clearTimeout(strokeT);
      strokeT = 0;
      const list = [];
      regions.forEach((e, i) => {
        const lay = layOf(e);
        if (lay) [...lay.children].forEach((p) => list.push([i, p.getAttribute("stroke"), +p.getAttribute("stroke-width"), p.getAttribute("d")]));
      });
      if (list.length) strokes[sceneId] = capList(list);
      else delete strokes[sceneId];
      KP.store.set("paintbook:strokes", strokes);
    };
    /** 획을 뗄 때마다 전체를 다시 쓰지 않고 0.8초 모았다가 한 번에 (저가 태블릿 멈칫 방지) */
    const saveStrokesSoon = () => {
      clearTimeout(strokeT);
      strokeT = setTimeout(saveStrokes, 800);
    };
    /** 모아 둔 획 저장이 남아 있으면 지금 저장 (그림 바꾸기·나가기·앱 숨김 전에) */
    const flushStrokes = () => strokeT && saveStrokes();
    const saveAll = () => {
      saveFills();
      saveStrokes();
    };
    document.addEventListener("visibilitychange", () => document.hidden && flushStrokes());
    window.addEventListener("pagehide", flushStrokes);
    ctx.flushStrokes = flushStrokes;

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "pb");
    const acts = U.el("div", "pb-acts");
    const board = U.el("div", "board pb-board");
    const pal = U.el("div", "pb-pal");
    wrap.append(acts, board, pal);
    const picker = U.el("div", "pb-pick");
    ctx.body.append(wrap, picker);
    /* 점토 책상 + 종이 뒤에서 구경하는 강아지 + 걸레 (도안·저장과는 무관한 꾸밈) */
    ctx.stage.classList.add("pbOn");
    const fr = U.el("div", "pb-fr", '<span><img src="assets/clay/pose/dog-stand.webp" alt="" draggable="false"><img class="hp" src="assets/clay/pose/dog-happy.webp" alt="" draggable="false"></span>');
    const prop = U.el("div", "pb-prop", '<img src="assets/play-clay/paint/cloth.png" alt="" draggable="false">');
    wrap.append(fr, prop);
    let frT = 0;
    const cheer = (ms) => {
      fr.classList.remove("tap");
      fr.classList.add("yay");
      ctx.cancel(frT);
      frT = ctx.after(ms || 2000, () => fr.classList.remove("yay"));
    };
    /* 저장했을 때 크게 올라와 만세하는 친구 (검사에서 더함: 구석 친구가 작고 폰에는 없어서) */
    const bigFr = U.el("div", "pbBig", '<img src="assets/clay/pose/dog-happy.webp" alt="" draggable="false">');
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
    const bScene = U.btn("", "pb-act scn");
    const bUndo = U.btn(KP.ui("undo", "↩️"), "pb-act");
    const bReset = U.btn(KP.ui("trash", "🗑️"), "pb-act");
    const bDone = U.btn(KP.ui("check", "✅"), "pb-act done");
    acts.append(bScene, bUndo, bReset, bDone);

    /** 팔레트: 내 물감(물감 실험실에서 담은 색, 최근 6개)을 맨 앞에 🎨 표시로 → 열 때마다 다시 그림 */
    function renderPal() {
      pal.innerHTML = "";
      const mine = KP.paint
        ? KP.paint.mine().map((m) => ({ hex: m.hex.toLowerCase(), n: m.n })).filter((m) => !COLORS.some((c) => c[0] === m.hex)).slice(0, 6)
        : [];
      pal.classList.toggle("mine3", mine.length > 2);
      pal.classList.toggle("hasMine", mine.length > 0);
      // 도구: 🪣 붓기(칸 한 번에) / 🖍️ 크레파스(칸 안에서만 쓱쓱)
      const tools = U.el("div", "pb-tools");
      [["fill", "🪣", "붓기", "bucket"], ["crayon", "🖍️", "크레파스", "crayon"]].forEach(([k, em, nm, ui]) => {
        const b = U.btn(KP.ui(ui, em) + "<span>" + nm + "</span>", "pb-tool" + (tool === k ? " sel" : ""));
        b.dataset.tool = k;
        ctx.tap(b, () => {
          tool = k;
          KP.store.set("paintbook:tool", k);
          U.$$(".pb-tool", pal).forEach((x) => x.classList.toggle("sel", x === b));
          U.replay(b, "jump");
          A.sfx("tap");
          KP.voice.say(nm + "!");
          ctx.hint(() => regions[Math.min(regions.length - 1, 2)], k === "crayon" ? "색을 고르고 쓱쓱 칠해요." : "그림을 톡 눌러 칠해 봐요!");
        });
        tools.appendChild(b);
      });
      pal.appendChild(tools);
      const mineBox = mine.length ? pal.appendChild(U.el("div", "pb-mine")) : null;
      mine.map((m) => [m.hex, m.n, true]).concat(COLORS).forEach(([c, name, my], i) => {
        if (mine.length && i === mine.length) pal.appendChild(U.el("span", "pb-sep"));
        const b = U.btn(my ? '<span class="tag">' + KP.E("🎨") + "</span>" : "", "pb-sw" + (my ? " myPaint" : "") + (c === "#ffffff" ? " light" : "") + (c === "url(#pbRainbow)" ? " rainbow swatch" : "") + (c === "url(#pbGlitter)" ? " glitter swatch" : ""));
        if (!c.startsWith("url")) b.style.background = c;
        b.dataset.c = c;
        ctx.tap(b, () => {
          color = c;
          KP.store.set("paintbook:color", c);
          U.$$(".pb-sw", pal).forEach((x) => x.classList.toggle("sel", x === b));
          U.replay(b, "jump");
          A.note(A.SCALE[i % 8], { inst: "marimba", dur: 0.25, vol: 0.22 });
          if (c === "url(#pbGlitter)") A.sfx("sparkle");
          KP.voice.say(my ? "내가 만든 " + (name || "물감") : name);
        });
        (my ? mineBox : pal).appendChild(b);
      });
    }
    renderPal();
    ctx.renderPal = renderPal;
    const markColor = () => U.$$(".pb-sw", pal).forEach((x) => x.classList.toggle("sel", x.dataset.c === color));

    function load(id) {
      flushStrokes(); // 앞 그림의 모아 둔 획부터 저장 (sceneId 가 바뀌기 전에)
      loadGen++;
      sceneId = id;
      KP.store.set("paintbook:scene", id);
      const sc = SCENES.find((s) => s.id === id);
      board.innerHTML = svgFor(sc);
      const svg = board.firstChild;
      svg.classList.add("pb-svg");
      regions = U.$$(".pb-r", svg);
      const saved = fills[id] || [];
      regions.forEach((e, i) => {
        if (saved[i]) e.setAttribute("fill", saved[i]);
      });
      drawSaved(svg, id, regions);
      bScene.innerHTML = svgFor(sc);
      undo = [];
      saving = false;
      st = null;
      board.classList.remove("wipe");
      doneSaid = isComplete();
      unsaved = regions.some(colored);
      updateUndo();
      svg.addEventListener("pointerdown", onPaint);
      svg.addEventListener("pointermove", onMove);
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => svg.addEventListener(ev, endStroke));
    }
    function isComplete() {
      return regions.length && regions.every(colored);
    }
    /** 누른 칸 찾기: 작은 칸(화면에서 28px 미만 — 폰의 꽃잎·공룡 점)은 12px 안쪽으로 빗나가도 그 칸으로 */
    function pickRegion(e) {
      const t = e.target && e.target.closest ? e.target.closest(".pb-r") : null;
      const small = (r) => Math.max(r.width, r.height) < 28;
      if (t && small(t.getBoundingClientRect())) return t;
      const ti = t ? regions.indexOf(t) : -1;
      let best = null,
        bd = 12;
      regions.forEach((g, i) => {
        if (i <= ti) return; // 누른 칸보다 위에 그려진(가리는) 칸만
        const r = g.getBoundingClientRect();
        if (!small(r)) return;
        const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
        if (d < bd) {
          bd = d;
          best = g;
        }
      });
      return best || t;
    }
    /* 🖍️ 크레파스 획 */
    let st = null; // {p:획, d, x, y, n, id:pointerId, svg, t}
    const svgPt = (svg, e) => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return { x: Math.round(q.x), y: Math.round(q.y) };
    };
    function onMove(e) {
      if (!st || e.pointerId !== st.id) return;
      const q = svgPt(st.svg, e);
      if (!q || Math.hypot(q.x - st.x, q.y - st.y) < 3 || st.n > 400) return;
      st.d += "L" + q.x + " " + q.y;
      st.x = q.x;
      st.y = q.y;
      st.n++;
      st.p.setAttribute("d", st.d);
      if (st.n % 6 === 0) A.noise({ dur: 0.07, vol: 0.035, bp: 2600, bpTo: 1400, q: 1 });
    }
    function endStroke(e) {
      if (!st || (e && e.pointerId !== st.id)) return;
      const done = st;
      st = null;
      const p = done.p;
      const d2 = simplify(p.getAttribute("d") || "");
      if (d2) p.setAttribute("d", d2);
      saveStrokesSoon();
      afterPaint();
    }
    function updateUndo() {
      bUndo.classList.toggle("off", !undo.length);
    }
    function onPaint(e) {
      e.preventDefault();
      A.unlock();
      if (saving || st) return;
      const t = pickRegion(e);
      if (!t) return;
      if (tool === "crayon") {
        const svg = board.firstChild;
        const q = svgPt(svg, e);
        if (!q) return;
        const d = "M" + q.x + " " + q.y + "L" + (q.x + 0.5) + " " + q.y;
        const p = strokeEl(svg, sceneId, regions, regions.indexOf(t), color, 14, d);
        if (!p) return;
        st = { p, d, x: q.x, y: q.y, n: 0, id: e.pointerId, svg };
        try {
          svg.setPointerCapture(e.pointerId);
        } catch (_) {}
        undo.push({ add: p });
        if (undo.length > 60) undo.shift();
        updateUndo();
        unsaved = true;
        const i = Math.max(0, COLORS.findIndex((c) => c[0] === color));
        A.note(["C5", "D5", "E5", "G5", "A5", "C6"][i % 6], { inst: "marimba", dur: 0.25, vol: 0.2 });
        if (color.startsWith("url")) A.sfx("sparkle");
        ctx.hint(null);
        return;
      }
      const prev = t.getAttribute("fill");
      if (prev === color) {
        U.replay(t, "pop");
        A.sfx("tap");
        return;
      }
      undo.push({ f: [[t, prev]] });
      if (undo.length > 60) undo.shift();
      t.setAttribute("fill", color);
      U.replay(t, "pop");
      updateUndo();
      saveFills();
      unsaved = true;
      const i = Math.max(0, COLORS.findIndex((c) => c[0] === color));
      A.note(["C5", "D5", "E5", "G5", "A5", "C6"][i % 6], { inst: "marimba", dur: 0.3, vol: 0.25 });
      if (color.startsWith("url")) A.sfx("sparkle");
      else A.noise({ dur: 0.12, vol: 0.05, bp: 1800, bpTo: 600, q: 1 });
      const sp = U.el("div", "pb-spark", KP.E(color === "url(#pbGlitter)" ? "✨" : color === "url(#pbRainbow)" ? "🌈" : "⭐"));
      sp.style.left = e.clientX + "px";
      sp.style.top = e.clientY + "px";
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 800);
      ctx.hint(null);
      afterPaint();
    }
    function afterPaint() {
      if (!doneSaid && isComplete()) {
        doneSaid = true;
        ctx.after(500, () => {
          ctx.say("우와, 다 칠했어요! ✅ 초록 단추를 누르면 내 작품에 저장돼요.", "우와, 다 칠했어요! 초록 단추를 누르면 내 작품에 저장돼요.");
          U.replay(bDone, "jump");
          ctx.hint(() => bDone, "초록 단추를 눌러 저장해요!");
        });
      }
    }

    ctx.tap(bUndo, () => {
      const op = undo.pop();
      if (!op) {
        U.replay(bUndo, "wrong");
        A.sfx("bad");
        KP.voice.say("더 되돌릴 수 없어요");
        return;
      }
      if (op.add) op.add.remove();
      (op.f || []).forEach(([t, prev]) => {
        t.setAttribute("fill", prev);
        U.replay(t, "pop");
      });
      (op.p || []).forEach(([p, lay]) => lay.appendChild(p));
      saveAll();
      updateUndo();
      U.replay(bUndo, "wig");
      A.sfx("slide");
      doneSaid = isComplete();
    });
    KP.hold(
      bReset,
      900,
      () => {
        if (saving) return;
        const f = regions.filter((t) => t.getAttribute("fill") !== "#ffffff").map((t) => [t, t.getAttribute("fill")]);
        const p = [];
        regions.forEach((t) => {
          const lay = layOf(t);
          if (lay) [...lay.children].forEach((x) => p.push([x, lay]));
        });
        if (!f.length && !p.length) return;
        undo.push({ f, p });
        regions.forEach((t) => t.setAttribute("fill", "#ffffff"));
        p.forEach(([x]) => x.remove());
        saveAll();
        updateUndo();
        doneSaid = false;
        A.sfx("whoosh");
        KP.voice.say("처음처럼 하얗게 되었어요!");
      },
      () => KP.voice.say("꾹 누르고 있어요")
    );

    /* ---------- 장면 고르기 ---------- */
    function openPicker() {
      picker.innerHTML = "<h3>" + KP.E("🖼️") + " 어떤 그림을 칠할까요?</h3>";
      const bPrint = U.btn(KP.E("🖨️") + " 지금 그림 빈 도안 출력", "btn");
      bPrint.style.cssText = "position:absolute;right:14px;top:10px;font-size:clamp(14px,1.8vw,18px);min-height:64px"; // 어른용 보조 단추도 64px (2026-11-09 2라운드)
      ctx.tap(bPrint, async () => {
        const sc = SCENES.find((s) => s.id === sceneId);
        const tmp = U.el("div");
        tmp.innerHTML = svgFor(sc);
        const img = await toJpeg(tmp.firstChild);
        if (img) KP.printImg(img, "색칠 도안 - " + sc.name);
      });
      picker.appendChild(bPrint);
      const grid = U.el("div", "pb-grid");
      SCENES.forEach((sc, i) => {
        const c = U.btn(svgFor(sc) + "<span>" + KP.E(sc.em) + " " + sc.name + (sc.hard ? '<i class="lv">' + KP.E("⭐") + "</i>" : "") + "</span>", "pb-card" + (sc.id === sceneId ? " now" : ""));
        c.style.setProperty("--i", i);
        const saved = fills[sc.id] || [];
        const cr = U.$$(".pb-r", c);
        cr.forEach((e, k) => saved[k] && e.setAttribute("fill", saved[k]));
        drawSaved(c.querySelector("svg"), sc.id, cr);
        ctx.tap(c, () => {
          A.sfx("open");
          picker.classList.remove("show");
          load(sc.id);
          ctx.say(U.josa(sc.name, "을/를") + " 예쁘게 칠해 봐요! 색을 고르고 그림을 톡!");
          ctx.hint(() => regions[Math.min(regions.length - 1, 2)], "그림을 톡 눌러 칠해 봐요!");
        });
        grid.appendChild(c);
      });
      picker.appendChild(grid);
      picker.classList.add("show");
      KP.voice.say("어떤 그림을 칠할까요?");
    }
    ctx.tap(bScene, () => {
      if (saving || bDone.dataset.busy) {
        // 액자·축하 중: 다른 그림을 고르면 '새 종이'가 그 그림을 지워 버리던 문제 → 잠깐 막음
        U.replay(bScene, "wig");
        return;
      }
      A.sfx("open");
      openPicker();
    });

    /* ---------- 완성 → 저장 ---------- */
    ctx.tap(bDone, async () => {
      if (bDone.dataset.busy || saving) return;
      const nColored = regions.filter(colored).length;
      if (!nColored) {
        ctx.miss(bDone, "먼저 색을 칠해 봐요!");
        return;
      }
      if (!unsaved) {
        U.replay(bDone, "wig");
        KP.voice.say("벌써 내 작품에 저장했어요!");
        return;
      }
      bDone.dataset.busy = "1";
      const img = await toJpeg(board.firstChild);
      if (!img) {
        delete bDone.dataset.busy;
        KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        KP.voice.say("앗, 저장이 안 됐어요. 다시 눌러 볼까요?");
        return;
      }
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "paint", img, t: Date.now(), date: KP.gate.monthDay() });
      if (ok) {
        unsaved = false;
        saving = true; // 축하가 끝날 때까지 그림은 그대로 보여 주고 칠하기는 잠시 멈춤
        const gen = loadGen; // 저장한 그림판 — 그사이 다른 그림(또는 다시 연 그림판)이면 지우지 않음
        clearTimeout(strokeT); // 모아 둔 획 저장은 버림 (이 그림 기록은 아래에서 비움)
        strokeT = 0;
        const full = isComplete();
        // 칠한 기록은 바로 비워 둠 (축하 중에 나가도 다음엔 새 종이) — 화면의 그림은 축하 뒤에 지움
        delete fills[sceneId];
        delete strokes[sceneId];
        KP.store.set("paintbook:fills", fills);
        KP.store.set("paintbook:strokes", strokes);
        undo = [];
        updateUndo();
        doneSaid = false;
        delete bDone.dataset.busy; // 기다리는 중에 나가도 버튼이 잠기지 않게
        // 내 그림을 액자로 크게 보여 준 뒤 → 홈(내 작품) 쪽으로 날아감
        showSaved(img);
        A.sfx("sticker");
        cheer(2200);
        bigYay();
        ctx.say("🖼️ 내 작품에 저장했어요!", "내 작품에 저장했어요!");
        await ctx.wait(2300);
        ctx.round = (ctx.round || 0) + 1;
        // 열쇠 별: 칸을 충분히(4칸 이상·전체의 30% 이상) 칠했을 때만 (한 칸만 칠하고 저장 반복 방지)
        if (nColored < Math.max(4, Math.ceil(regions.length * 0.3))) ctx._fewChoice = true;
        const res = await ctx.win({ big: full, msg: U.pick(["우와, 정말 예뻐요!", "멋져요!", "참 잘했어요!"]) }); // 바로 앞에서 "내 작품에 저장했어요!" 를 이미 말함 → 축하는 칭찬으로(모두 녹음된 말)
        if (res === false) return;
        if (gen !== loadGen) return; // 그사이 다른 그림을 열었음 → 그 그림은 그대로 (load 가 saving 을 풀어 둠)
        // 새 종이: 종이를 휙 바꾸는 연출과 함께 하얗게
        board.classList.remove("wipe");
        void board.offsetWidth;
        board.classList.add("wipe");
        A.sfx("whoosh");
        await ctx.wait(330);
        if (gen !== loadGen) return;
        // 다음 그림으로 저절로 넘김 (2026-11-09 2라운드: 저장 뒤 같은 그림이 하얗게 다시 나와 다른 그림으로 가려면 🖼️ 를 알아야 했음)
        //   쉬운 순서대로, 아직 칠하지 않은(저장된 칠이 없는) 다음 그림 — 모두 칠하던 중이면 그냥 다음 그림
        const nextId = nextScene(sceneId);
        load(nextId); // saving 도 풀림
        ctx.say("새 종이가 준비됐어요. " + U.josa(ctx.sceneName(), "을/를") + " 칠해 볼까요?");
        ctx.hint(() => regions[Math.min(regions.length - 1, 2)], "그림을 톡 눌러 칠해 봐요!");
        await ctx.wait(500);
        board.classList.remove("wipe");
      } else {
        delete bDone.dataset.busy;
        KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        KP.voice.say("앗, 저장이 안 됐어요. 다시 눌러 볼까요?");
      }
    });
    function nextScene(id) {
      const i = SCENES.findIndex((s) => s.id === id);
      for (let k = 1; k <= SCENES.length; k++) {
        const sc = SCENES[(i + k) % SCENES.length];
        if (sc.id !== id && !(fills[sc.id] || []).some((c) => c && c !== "#ffffff") && !(strokes[sc.id] || []).length) return sc.id;
      }
      return SCENES[(i + 1) % SCENES.length].id;
    }
    /** 저장한 그림을 액자처럼 가운데 크게 1.6초 → 홈 단추(내 작품) 쪽으로 날아감 (화면을 나가도 저절로 사라짐) */
    function showSaved(img) {
      const f = U.el("div", "pb-polar", '<img alt="" draggable="false"><b>' + KP.E("🖼️") + " 내 작품</b>");
      f.querySelector("img").src = img;
      document.body.appendChild(f);
      setTimeout(() => {
        const a = f.getBoundingClientRect();
        const home = ctx.root.querySelector(".bar .home");
        const b = home ? home.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
        f.classList.add("go");
        f.style.transform =
          "translate(calc(-50% + " + (b.left + b.width / 2 - a.left - a.width / 2) + "px), calc(-50% + " + (b.top + b.height / 2 - a.top - a.height / 2) + "px)) scale(.06) rotate(25deg)";
        f.style.opacity = "0.4";
        setTimeout(() => {
          f.remove();
          if (home) U.replay(home, "bump");
        }, 950);
      }, 1600);
    }
    function toJpeg(svgEl) {
      return new Promise((res) => {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("width", "1000");
        clone.setAttribute("height", "750");
        const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
        const im = new Image();
        im.onload = () => {
          const c = document.createElement("canvas");
          c.width = 1000;
          c.height = 750;
          const x = c.getContext("2d");
          x.fillStyle = "#fff";
          x.fillRect(0, 0, 1000, 750);
          x.drawImage(im, 0, 0, 1000, 750);
          try {
            res(c.toDataURL("image/jpeg", 0.85));
          } catch (e) {
            res(null);
          }
        };
        im.onerror = () => res(null);
        im.src = src;
      });
    }
    ctx.load = () => load(sceneId);
    ctx.markColor = markColor;
    ctx.picker = picker;
    ctx.sceneName = () => SCENES.find((s) => s.id === sceneId).name;
    ctx.firstRegion = () => regions[Math.min(regions.length - 1, 2)];
  },
  start(ctx) {
    ctx.frReset();
    ctx.picker.classList.remove("show");
    ctx.renderPal();
    ctx.load();
    ctx.markColor();
    ctx.say("색을 고르고 그림을 톡 눌러 칠해 봐요! " + KP.u.josa(ctx.sceneName(), "을/를") + " 칠해 볼까요?");
    ctx.hint(() => ctx.firstRegion(), "그림을 톡 눌러 칠해 봐요!");
  },
  stop(ctx) {
    ctx.flushStrokes(); // 모아 둔 크레파스 획 저장
  },
});
