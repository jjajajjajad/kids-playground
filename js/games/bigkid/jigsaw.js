/* 조각 퍼즐 — 진짜 직소 조각을 끌어다 맞추기
   - 바탕판에 흐린 밑그림과 조각 자리 선, 맞는 자리 근처에 놓으면 착!
   - 크기 2×2 / 3×3 / 4×4 : 단계와 연동(1→2×2, 2→3×3, 3→4×4), 버튼으로도 고를 수 있음
   - 그림: 📷 내 사진(영구 저장) + 🎨 내 작품(그림 그리기·색칠 놀이에서 저장한 그림) + 내장 장면 6개
   - 📚 동화책 그림(2026-12-24): 끝까지 읽은 책의 표지가 그림 목록에 생김(storybook:done). 책 끝의 🧩 단추로 바로 시작(KP.pendingPuzzle = "book:<책id>")
   - 내 작품 화면의 "🧩 퍼즐로" 단추로 바로 그 그림 퍼즐 시작 (KP.pendingPuzzle)
   - 조각은 볼록/오목 탭이 있는 직소 모양, 완성하면 경계선이 스르륵 사라지며 큰 축하
   점토 장면(2026-12-25): 나무 탁자 위 나무 액자와 펠트 쟁반, 옆면이 보이는 도톰한 조각(그림자까지 미리 구워 둠 — 끄는 동안 흐림 계산 없음).
   그림 나라는 점토 장면 10개(CLAY: 이미 있는 배경·친구 그림을 고를 때 그 자리에서 겹쳐 그림, 새 그림 파일 없음).
   점토를 못 쓰는 기기는 예전 SVG 장면 6개. 다 맞추면 빈 쟁반에서 친구가 만세 */
"use strict";
KP.game({
  id: "jigsaw",
  icon: "🧩",
  name: "조각 퍼즐",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("jigsaw", `
      .stage.jgTable{background:linear-gradient(rgba(255,240,214,.1),rgba(120,60,10,.12)),url(assets/play-clay/table/wood-count.webp) 50% 50%/cover}
      .jgPal{position:absolute;z-index:3;overflow:hidden;pointer-events:none;border-radius:0 0 22px 22px}
      .jgPal img{position:absolute;left:50%;bottom:-2%;height:min(100%,340px);transform:translate(-50%,110%)}
      .jgTools{padding-top:8px!important;display:flex;gap:clamp(6px,1.4vw,12px);justify-content:center;align-items:center;padding:2px 10px 8px;flex:0 0 auto;flex-wrap:nowrap}
      .jgSize{min-width:clamp(72px,9vw,90px);height:clamp(64px,7.4vw,72px);border-radius:18px;background:linear-gradient(160deg,#fffdf4,#fbe9c8);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 5px 0 #b9803f,3px 9px 8px rgba(70,35,5,.3);transition:transform .08s;display:flex;align-items:center;justify-content:center;padding:6px}
      .jgSize:active,.jgPicBtn:active{transform:translateY(3px) scale(.96)}
      .jgSize.sel{background:linear-gradient(160deg,#fff3a8,#ffc93a);box-shadow:inset 2px 2px 2px #fffbe0,inset -2px -3px 4px rgba(170,110,0,.3),0 5px 0 #c98a00,3px 9px 8px rgba(70,35,5,.3)}
      .jgGrid{display:grid;gap:2px;width:clamp(30px,4.2vw,40px);height:clamp(30px,4.2vw,40px)}
      .jgGrid i{background:#6a76a3;border-radius:2px}
      .jgSize.sel .jgGrid i{background:#2f3a66}
      .jgPicBtn{height:clamp(64px,7.4vw,66px);border-radius:18px;background:linear-gradient(160deg,#fffdf4,#fbe9c8);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 5px 0 #b9803f,3px 9px 8px rgba(70,35,5,.3);display:flex;align-items:center;gap:6px;padding:5px 12px 5px 5px;font-size:clamp(17px,2.4vw,22px)}
      .jgPicBtn img.th{height:100%;aspect-ratio:1;border-radius:12px;object-fit:cover}
      .jgPicBtn .e{font-size:1.4em}
      .stage>.jgBoard{background:none;box-shadow:none;border:0}
      .board .jgSpot{position:absolute;pointer-events:none;border-radius:16px;left:0;top:0}
      .jgPick{position:absolute;inset:0;z-index:20;background:rgba(255,247,227,.97);display:none;flex-direction:column;padding:10px 14px 14px;border-radius:24px}
      .jgPick.on{display:flex;animation:popIn .3s}
      .jgPickTop{display:flex;justify-content:space-between;align-items:center;font-size:clamp(20px,3vw,28px);padding:0 4px 8px}
      .jgPickList{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(100px,16vw,160px),1fr));gap:clamp(10px,1.8vw,18px);grid-auto-rows:max-content;align-content:start;padding:6px;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      .jgTh{position:relative;aspect-ratio:1;border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 6px 0 rgba(47,58,102,.14);border:4px solid #fff}
      .jgTh>img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
      .jgTh .badge img,.jgTh .del img{width:1em;height:1em;display:block}
      .jgTh.add>img{width:52%;height:auto;aspect-ratio:auto}
      .jgTh.cur{border-color:var(--sun)}
      .jgTh.add{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:clamp(36px,5.4vw,56px);gap:2px;background:#e9f6ff;padding:4px}
      .jgTh.add span{font-size:clamp(17px,2.4vw,22px);color:var(--ocean)}
      .jgTh .del{position:absolute;right:6px;top:6px;width:48px;height:48px;border-radius:50%;background:#fff;font-size:28px;display:none;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.15)}
      .jgTh.armed .del{display:flex}
      .jgTh .badge{position:absolute;left:6px;bottom:6px;font-size:26px;line-height:1}
      .jgSec{grid-column:1/-1;font-size:clamp(17px,2.3vw,21px);color:#6a5a3a;padding:6px 4px 0}
      .jgPicBtn .lb{white-space:nowrap}
      @media (max-width:520px){.jgPicBtn .lb{display:none}}
      @media (orientation: portrait) and (max-width: 480px), (orientation: landscape) and (max-height: 500px){.jgPicBtn{flex:0 0 auto;min-width:64px;min-height:64px;padding:5px}.jgPicBtn img.th{width:52px;height:52px;flex:0 0 auto}}
    `);

    /* ---------- 화면 ---------- */
    const tools = U.el("div", "jgTools");
    const board = U.el("div", "board jgBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "jgSpot");
    // 놓을 곳 표시(힌트 두 번째부터 손가락이 쟁반 조각 → 이 자리로 움직임 — 공용 힌트의 끌기 '놓을 곳' 안내를 캔버스 조각에도)
    const spotTo = U.el("div", "jgSpot");
    spot._kpDragDest = () => spotTo;
    const pick = U.el("div", "jgPick");
    board.append(cv, spot, spotTo);
    ctx.body.classList.add("jgTable");
    ctx.body.append(tools, board, pick);
    ctx.body.style.position = "relative";
    const cx = cv.getContext("2d");

    const sizeBtns = [2, 3, 4].map((n) => {
      const b = U.btn('<div class="jgGrid" style="grid-template-columns:repeat(' + n + ',1fr)">' + "<i></i>".repeat(n * n) + "</div>", "jgSize");
      b.dataset.n = n;
      ctx.tap(b, () => {
        A.sfx("select");
        U.replay(b, "pop");
        ctx.sizePick = n;
        KP.voice.say(["", "", "네 조각!", "아홉 조각!", "열여섯 조각!"][n]);
        ctx.def.next(ctx, true);
      });
      tools.appendChild(b);
      return b;
    });
    const picBtn = U.btn("", "jgPicBtn");
    tools.appendChild(picBtn);
    ctx.tap(picBtn, () => {
      A.sfx("open");
      openPicker();
    });

    /* ---------- 내장 장면 그리기 ---------- */
    const SZ = 800;
    const SCENES = [
      {
        name: "농장",
        em: ["☀️", "🏠", "🌳", "🐄", "🐷", "🐥", "🚜", "🌼"],
        draw(g) {
          sky(g, "#8fd8ff", "#e4f7ff", 0.62);
          cloud(g, 300, 120, 1);
          cloud(g, 560, 230, 0.7);
          g.fillStyle = "#86d36e";
          g.beginPath();
          g.moveTo(0, 470);
          g.quadraticCurveTo(260, 390, 520, 460);
          g.quadraticCurveTo(700, 500, 800, 440);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          g.fillStyle = "#6cc257";
          g.fillRect(0, 640, 800, 160);
          E(g, "☀️", 660, 120, 170);
          E(g, "🏠", 190, 400, 230);
          E(g, "🌳", 640, 400, 230);
          E(g, "🐄", 390, 590, 230);
          E(g, "🐷", 650, 680, 170);
          E(g, "🐥", 140, 700, 130);
          E(g, "🌼", 280, 730, 80);
          E(g, "🌼", 500, 760, 70);
        },
      },
      {
        name: "바다",
        em: ["⛵", "☀️", "🐳", "🐠", "🐙", "🦀", "🐬", "🐚"],
        draw(g) {
          sky(g, "#bfeaff", "#e9f8ff", 0.25);
          const sea = g.createLinearGradient(0, 200, 0, 800);
          sea.addColorStop(0, "#38b6ff");
          sea.addColorStop(1, "#1a5fc4");
          g.fillStyle = sea;
          g.fillRect(0, 200, 800, 600);
          g.fillStyle = "rgba(255,255,255,.5)";
          for (let x = 0; x < 800; x += 80) {
            g.beginPath();
            g.arc(x + 40, 205, 40, Math.PI, 0);
            g.fill();
          }
          g.fillStyle = "#f6d68e";
          g.beginPath();
          g.moveTo(0, 720);
          g.quadraticCurveTo(400, 650, 800, 730);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          E(g, "☀️", 120, 90, 130);
          E(g, "⛵", 600, 120, 170);
          E(g, "🐳", 250, 360, 250);
          E(g, "🐠", 620, 330, 140);
          E(g, "🐬", 560, 510, 170);
          E(g, "🐙", 230, 610, 180);
          E(g, "🦀", 640, 720, 130);
          E(g, "🐚", 420, 735, 90);
        },
      },
      {
        name: "우주",
        em: ["🌙", "🚀", "🪐", "🛸", "🌍", "⭐"],
        draw(g) {
          sky(g, "#141a4d", "#3b2b80", 1);
          for (let k = 0; k < 120; k++) {
            g.fillStyle = "rgba(255,255,255," + (0.4 + Math.random() * 0.6) + ")";
            g.beginPath();
            g.arc(Math.random() * 800, Math.random() * 800, 1 + Math.random() * 2.5, 0, 7);
            g.fill();
          }
          E(g, "🌙", 650, 140, 190);
          E(g, "🚀", 220, 300, 250, -0.4);
          E(g, "🪐", 590, 460, 220);
          E(g, "🛸", 230, 630, 190);
          E(g, "🌍", 640, 700, 150);
          E(g, "⭐", 420, 170, 80);
          E(g, "⭐", 420, 560, 60);
          E(g, "⭐", 90, 470, 60);
        },
      },
      {
        name: "공룡 나라",
        em: ["🌋", "🦖", "🦕", "🌴", "🥚", "☁️"],
        draw(g) {
          sky(g, "#ffc98a", "#fff1d6", 0.6);
          E(g, "🌋", 590, 270, 300);
          g.fillStyle = "#9fd36a";
          g.beginPath();
          g.moveTo(0, 480);
          g.quadraticCurveTo(400, 420, 800, 490);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          g.fillStyle = "#86c257";
          g.fillRect(0, 690, 800, 110);
          E(g, "☁️", 220, 110, 150);
          E(g, "🌴", 110, 360, 230);
          E(g, "🦕", 590, 580, 270);
          E(g, "🦖", 260, 560, 270);
          E(g, "🥚", 430, 730, 100);
          E(g, "🥚", 500, 750, 80);
        },
      },
      {
        name: "자동차 마을",
        em: ["🚒", "🚓", "🚌", "🚁", "☀️", "🌳"],
        draw(g) {
          sky(g, "#9fdcff", "#eaf8ff", 0.6);
          const cols = ["#ff8a80", "#ffd54f", "#81d4fa", "#a5d6a7", "#ce93d8"];
          let x = 0;
          for (let k = 0; x < 800; k++) {
            const w = 110 + (k % 3) * 30,
              h = 200 + ((k * 73) % 160);
            g.fillStyle = cols[k % cols.length];
            g.fillRect(x, 480 - h, w - 8, h);
            g.fillStyle = "rgba(255,255,255,.75)";
            for (let yy = 480 - h + 20; yy < 450; yy += 44) for (let xx = x + 14; xx < x + w - 34; xx += 34) g.fillRect(xx, yy, 20, 24);
            x += w;
          }
          g.fillStyle = "#7cc96b";
          g.fillRect(0, 470, 800, 60);
          g.fillStyle = "#5b6475";
          g.fillRect(0, 530, 800, 270);
          g.fillStyle = "#fff";
          for (let xx = 20; xx < 800; xx += 110) g.fillRect(xx, 660, 60, 12);
          E(g, "☀️", 680, 90, 130);
          E(g, "🚁", 230, 120, 170);
          E(g, "🌳", 740, 440, 120);
          E(g, "🚌", 600, 590, 200);
          E(g, "🚒", 200, 600, 210);
          E(g, "🚓", 420, 730, 160);
        },
      },
      {
        name: "동물원",
        em: ["🦁", "🐘", "🦒", "🐒", "🌴", "🦜", "☀️"],
        draw(g) {
          sky(g, "#b6ecff", "#f2fbff", 0.55);
          g.fillStyle = "#e9c46a";
          g.beginPath();
          g.moveTo(0, 520);
          g.quadraticCurveTo(400, 470, 800, 520);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          E(g, "☀️", 110, 100, 130);
          E(g, "🌴", 700, 330, 240);
          E(g, "🦒", 160, 400, 300);
          E(g, "🦜", 640, 150, 120);
          E(g, "🐘", 440, 520, 260);
          E(g, "🦁", 220, 680, 200);
          E(g, "🐒", 640, 680, 180);
        },
      },
    ];
    function sky(g, a, b, frac) {
      const gr = g.createLinearGradient(0, 0, 0, SZ * frac);
      gr.addColorStop(0, a);
      gr.addColorStop(1, b);
      g.fillStyle = gr;
      g.fillRect(0, 0, SZ, SZ);
    }
    function cloud(g, x, y, k) {
      g.fillStyle = "rgba(255,255,255,.95)";
      [[0, 0, 50], [45, -20, 42], [85, 5, 40], [-40, 10, 34]].forEach(([dx, dy, r]) => {
        g.beginPath();
        g.arc(x + dx * k, y + dy * k, r * k, 0, 7);
        g.fill();
      });
    }
    function E(g, em, x, y, size, rot) {
      g.save();
      g.shadowColor = "rgba(0,0,0,.18)";
      g.shadowBlur = 10;
      g.shadowOffsetY = 6;
      KP.drawE(g, em, x, y, size, rot || 0, "flat"); // 예전 장면은 늘 SVG
      g.restore();
    }

    /* ---------- 점토 장면: 이미 있는 배경 + 친구를 겹쳐 그림 ----------
       bg: 배경 파일, crop: [가운데 x, 가운데 y, 한 변](배경 높이 비율), put: [그림, x, 바닥 y, 크기, 좌우 뒤집기, 풀숲] (800 칸 기준) */
    const CL = (n) => "clay/" + n,
      F = (n) => "blocks/f-" + n;
    const CLAY = [
      { name: "농장", bg: "zoo-bg/bg-D-farm.jpg", crop: [0.6, 0.46, 0.92], put: [[CL("tractor"), 610, 420, 210], [CL("cow-face"), 150, 470, 210, 0, 1], [CL("ewe"), 380, 440, 170, 0, 1], [F("dog"), 245, 740, 270], [F("pig-wow"), 545, 735, 260], [CL("chicken"), 725, 610, 150, 0, 1], [CL("front-facing-baby-chick"), 400, 775, 110], [CL("duck"), 85, 765, 130, 1]] },
      { name: "바다", bg: "animals/sea.webp", crop: [0.42, 0.5, 1], put: [[CL("spouting-whale"), 230, 330, 300], [CL("dolphin"), 610, 270, 230], [CL("tropical-fish"), 430, 460, 160], [CL("shark"), 640, 510, 190], [CL("octopus"), 420, 745, 200], [CL("turtle"), 190, 610, 160], [CL("crab"), 640, 750, 160]] },
      { name: "우주", paint: "space", put: [[CL("crescent-moon"), 650, 260, 210], [CL("rocket"), 300, 470, 300], [CL("star"), 420, 160, 90], [CL("star"), 90, 610, 80], [CL("star"), 480, 690, 80], [F("cat-wow"), 610, 790, 210]] },
      { name: "공룡 나라", bg: "play-clay/seasons/summer.jpg", crop: [0.89, 0.5, 1], put: [["blocks/dino-wave", 560, 560, 330], ["egg/nest", 220, 730, 250], ["egg/baby-t-rex", 220, 690, 190], ["egg/nest-front", 220, 730, 250], ["egg/baby-sauropod", 90, 470, 170, 0, 1], ["egg/egg", 420, 750, 110], ["egg/egg", 710, 740, 130]] },
      { name: "자동차 마을", bg: "blocks/bg-l.webp", crop: [0.62, 0.5, 1], paint: "road", put: [[CL("helicopter"), 220, 250, 190], [CL("airplane"), 600, 200, 170], [CL("bus"), 600, 610, 230], [CL("fire-engine"), 220, 620, 240], [CL("police-car"), 610, 780, 210], [CL("automobile"), 230, 785, 200, 1]] },
      { name: "동물원", bg: "zoo-bg/bg-C-zoo.jpg", crop: [0.95, 0.5, 1], put: [[CL("giraffe"), 150, 470, 240, 0, 1], [CL("elephant"), 420, 450, 230, 0, 1], [CL("monkey-face"), 660, 460, 180, 0, 1], [F("lion"), 260, 760, 300], [CL("penguin"), 500, 760, 180], [CL("panda"), 690, 740, 180, 0, 1]] },
      { name: "생일 잔치", bg: "candle/bg.webp", crop: [0.95, 0.5, 1], put: [[F("bear-cheer"), 165, 610, 300], [F("rabbit-cheer"), 640, 610, 300], ["candle/plate", 400, 792, 520], ["candle/big-straw", 400, 750, 340], ["candle/candle2", 400, 552, 90, 0, 0, 1], [CL("wrapped-gift"), 700, 780, 130], [CL("cupcake"), 100, 780, 120]] },
      { name: "눈 나라", bg: "play-clay/seasons/winter.jpg", crop: [0.89, 0.5, 1], put: [[CL("snowman-without-snow"), 400, 600, 350], [CL("penguin"), 150, 740, 230], [F("rabbit-wow"), 640, 770, 270]] },
      { name: "음악 무대", bg: "play-clay/band/bg.jpg", crop: [0.89, 0.5, 1], put: [[F("cat-wow"), 200, 580, 250], [F("dog-wow"), 600, 580, 250], [F("lion-cheer"), 400, 540, 260], ["play-clay/band/drum.png", 400, 690, 200], ["play-clay/band/guitar.png", 190, 700, 160], ["play-clay/band/piano.png", 620, 700, 180]] },
      { name: "피자 가게", bg: "pizza/bg-p.webp", crop: [0.336, 0.36, 0.672], put: [["pizza/lion-yum", 170, 440, 270], ["pizza/elephant-wow", 640, 440, 270], ["pizza/board", 400, 790, 460], [CL("pizza"), 400, 740, 330]] },
    ];
    /* 장면에 쓸 그림 한 장 → 미리 풀어 둔 그림(ImageBitmap). 파일을 받아 화면 밖에서 풀기 때문에 캔버스에 그릴 때 멈칫하지 않음
       (img 로 불러 그리면 그리는 순간 한꺼번에 풀어 느린 태블릿에서 0.1초 넘게 멈춤). 큰 배경이 메모리에 남지 않게 모아 두지 않고 그린 뒤 바로 놓아 줌 */
    const img = (f) => {
      const u = "assets/" + (/\.\w+$/.test(f) ? f : f + ".webp");
      const old = () =>
        new Promise((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = u;
        });
      if (!window.createImageBitmap || !window.fetch) return old();
      return fetch(u)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => createImageBitmap(b))
        .catch(old);
    };
    const PAINT = {
      space(g) {
        const gr = g.createRadialGradient(260, 200, 60, 400, 400, 640);
        gr.addColorStop(0, "#4a3f9e");
        gr.addColorStop(1, "#171b52");
        g.fillStyle = gr;
        g.fillRect(0, 0, SZ, SZ);
        for (let k = 0; k < 90; k++) {
          g.fillStyle = "rgba(255,248,214," + (0.45 + ((k * 37) % 50) / 100) + ")";
          g.beginPath();
          g.arc((k * 197) % 800, (k * 331 + 60) % 800, 1.4 + (k % 4), 0, 7);
          g.fill();
        }
        // 점토 별나라 둘: 왼쪽 위 빛
        const ball = (x, y, r, a, b) => {
          const q = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
          q.addColorStop(0, a);
          q.addColorStop(1, b);
          g.fillStyle = q;
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        };
        ball(170, 690, 95, "#9fe3c0", "#2f8f7c");
        const ring = (from, to) => {
          g.save();
          g.translate(620, 470);
          g.rotate(-0.3);
          g.scale(1, 0.3);
          g.lineWidth = 26;
          g.strokeStyle = "#ffd58a";
          g.beginPath();
          g.arc(0, 0, 135, from, to);
          g.stroke();
          g.restore();
        };
        ring(Math.PI, Math.PI * 2);
        ball(620, 470, 88, "#ffc09a", "#d9663f");
        ring(0, Math.PI);
      },
      road(g) {
        const q = g.createLinearGradient(0, 560, 0, 800);
        q.addColorStop(0, "#8b8f9c");
        q.addColorStop(1, "#666a78");
        g.fillStyle = "#e8cf9a";
        g.fillRect(0, 540, SZ, 260);
        g.fillStyle = q;
        g.fillRect(0, 554, SZ, 246);
        g.fillStyle = "#fff6dd";
        for (let x = 20; x < SZ; x += 130) g.beginPath(), g.ellipse(x + 40, 668, 40, 8, 0, 0, 7), g.fill();
      },
    };
    /** 장면 하나를 800×800 으로 그림 → Promise<canvas> */
    async function clayScene(sc) {
      const [bg, tuft, ...ims] = await Promise.all([sc.bg ? img(sc.bg) : null, img("fruit/grass"), ...sc.put.map((p) => img(p[0]))]);
      const c = document.createElement("canvas");
      c.width = c.height = SZ;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      if (bg) {
        const h = bg.height,
          k = Math.min(sc.crop[2] * h, bg.width, h),
          x = Math.max(0, Math.min(bg.width - k, sc.crop[0] * h - k / 2)),
          y = Math.max(0, Math.min(h - k, sc.crop[1] * h - k / 2));
        g.drawImage(bg, x, y, k, k, 0, 0, SZ, SZ);
      }
      if (sc.paint) PAINT[sc.paint](g);
      sc.put.forEach(([f, x, y, size, flip, grass], i) => {
        const im = ims[i];
        if (!im) return;
        const w = im.width >= im.height ? size : (size * im.width) / im.height,
          h = (w * im.height) / im.width;
        // 닿은 자리 그림자 (하늘·바다·우주에 뜬 것은 빼고)
        if (sc.name !== "바다" && sc.name !== "우주" && y > 380 && !/front|candle\/candle/.test(f)) {
          const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.52);
          q.addColorStop(0, "rgba(30,30,10,.42)");
          q.addColorStop(0.6, "rgba(30,30,10,.2)");
          q.addColorStop(1, "rgba(30,30,10,0)");
          g.save();
          g.translate(x + w * 0.06, y - h * (/^clay/.test(f) ? 0.09 : 0.03)); // 공용 소품은 그림 아래에 여백이 있음
          g.scale(1, 0.24);
          g.fillStyle = q;
          g.fillRect(-w, -w, w * 2, w * 2);
          g.restore();
        }
        g.save();
        g.translate(x, y - h / 2);
        if (flip) g.scale(-1, 1);
        g.drawImage(im, -w / 2, -h / 2, w, h);
        g.restore();
        if (grass && tuft) [-0.3, 0.28].forEach((d, j) => g.drawImage(tuft, x + d * w - w * 0.36, y - w * 0.25 + j * 4, w * 0.72, w * 0.36));
      });
      // 여기서 한 번 실제로 그려 두고(캔버스는 읽을 때 한꺼번에 그림) 한 박자 쉼 → 조각 만들기와 한 장면에 몰리지 않게
      try {
        g.getImageData(0, 0, 1, 1);
      } catch (e) {}
      new Set([bg, tuft, ...ims]).forEach((b) => b && b.close && b.close());
      await new Promise((r) => setTimeout(r, 0));
      return c;
    }
    const mini = (c) => {
      const t = document.createElement("canvas");
      t.width = t.height = 220;
      t.getContext("2d").drawImage(c, 0, 0, 220, 220);
      return t.toDataURL("image/jpeg", 0.8);
    };
    function clayPic(sc) {
      const o = { id: "scene:" + sc.name, kind: "scene", name: sc.name, src: null, thumb: "" };
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : clayScene(sc).then((c) => {
              o.src = c;
              return o;
            });
      // 작은 그림은 쓸 때 만듦 — 큰 그림을 그린 바로 그 순간에 같이 만들면 여는 순간이 멈칫함
      o.mini = () => o.thumb || (o.src ? (o.thumb = mini(o.src)) : "");
      return o;
    }

    ctx.pics = [];
    ctx.picIdx = 0;
    const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    const thumbOf = (p) => (p.kind === "book" ? p.thumb : KP.safeImg(p.thumb)); // 책 표지는 앱 안 파일 (safeImg 는 data: 그림만 통과)
    const allEm = SCENES.flatMap((s) => s.em);
    const useClay = KP.clayAll("🐻");
    ctx.picsReady = (useClay ? Promise.resolve() : KP.loadE(allEm, "flat")).then(async () => {
      if (useClay) CLAY.forEach((sc) => ctx.pics.push(clayPic(sc)));
      else SCENES.forEach((sc) => {
        const c = document.createElement("canvas");
        c.width = c.height = SZ;
        sc.draw(c.getContext("2d"));
        ctx.pics.push({ id: "scene:" + sc.name, kind: "scene", name: sc.name, src: c, thumb: c.toDataURL("image/jpeg", 0.7) });
      });
      const photos = (await KP.db.all("photos")).filter((p) => p.kind === "jigsaw");
      for (const p of photos) ctx.pics.push(await photoPic(p));
    });
    /** 내 작품(4:3 등)은 잘리지 않게 흰 종이 가운데에 맞춰 정사각형으로 — 고를 때 만듦(메모리 절약) */
    function artPic(m) {
      const o = { id: "art:" + m.id, kind: "art", name: "내 작품", src: null, thumb: "", meta: m }; // 목록은 가벼운 색인(KP.works), 큰 그림은 고를 때만 읽음
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : new Promise((res) => {
              const im = new Image();
              im.onload = () => {
                const c = document.createElement("canvas");
                c.width = c.height = SZ;
                const g = c.getContext("2d");
                g.fillStyle = "#fffdf6";
                g.fillRect(0, 0, SZ, SZ);
                const k = Math.min(SZ / im.width, SZ / im.height);
                g.drawImage(im, (SZ - im.width * k) / 2, (SZ - im.height * k) / 2, im.width * k, im.height * k);
                o.src = c;
                if (!o.thumb) {
                  const t = document.createElement("canvas"); // '그림 바꾸기' 단추에 보일 작은 그림
                  t.width = t.height = 160;
                  t.getContext("2d").drawImage(c, 0, 0, 160, 160);
                  o.thumb = t.toDataURL("image/jpeg", 0.8);
                }
                res(o);
              };
              im.onerror = () => res(null);
              KP.db.get("art", m.id).then((a) => {
                const u = a && KP.safeImg(a.img);
                if (u) im.src = u;
                else res(null);
              });
            });
      return o;
    }
    /** 내 작품 목록 새로 고침 (다른 놀이에서 새로 저장했을 수 있음) */
    ctx.jgRefreshArt = async () => {
      let arts = [];
      try {
        arts = (await KP.works.metas()).filter((x) => x.kind !== "zoo");
      } catch (e) {}
      const have = new Set(ctx.pics.filter((p) => p.kind === "art").map((p) => p.id));
      const ids = new Set(arts.map((a) => "art:" + a.id));
      const cur = ctx.pics[ctx.picIdx];
      ctx.pics = ctx.pics.filter((p) => p.kind !== "art" || ids.has(p.id)); // 지운 작품 빼기
      [...arts].reverse().forEach((a) => !have.has("art:" + a.id) && ctx.pics.push(artPic(a)));
      const i = cur ? ctx.pics.indexOf(cur) : -1;
      ctx.picIdx = i >= 0 ? i : 0;
    };
    /** 동화책 표지(4:3)는 가운데를 정사각형으로 잘라 씀 — 고를 때 만듦 */
    function bookPic(b) {
      const o = { id: "book:" + b.id, kind: "book", name: b.title, src: null, thumb: "assets/books/" + b.id + "/t.webp" };
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : new Promise((res) => {
              const im = new Image();
              im.onload = () => {
                const c = document.createElement("canvas");
                c.width = c.height = SZ;
                const k = Math.max(SZ / im.width, SZ / im.height);
                c.getContext("2d").drawImage(im, (SZ - im.width * k) / 2, (SZ - im.height * k) / 2, im.width * k, im.height * k);
                o.src = c;
                res(o);
              };
              im.onerror = () => res(null);
              im.src = "assets/books/" + b.id + "/00.webp";
            });
      return o;
    }
    /** 읽은 책만 목록에 (want: 방금 책에서 🧩 를 누른 그림) */
    ctx.jgRefreshBooks = (want) => {
      const done = KP.store.get("storybook:done", {}) || {};
      (KP.BOOKS || []).forEach((b) => {
        const id = "book:" + b.id;
        if ((done[b.id] || id === want) && !ctx.pics.some((p) => p.id === id)) ctx.pics.push(bookPic(b));
      });
    };
    function photoPic(p) {
      return new Promise((res) => {
        const im = new Image();
        const o = { id: p.id, kind: "photo", name: "내 사진", src: im, thumb: p.img };
        im.onload = () => res(o);
        im.onerror = () => res(o);
        im.src = p.img;
      });
    }

    /* ---------- 그림 고르기 ---------- */
    // 이름까지 녹음이 있으면 "농장 퍼즐!", 없으면 "퍼즐!"
    const sceneSay = (n) => (!KP.voice._natUrls || KP.voice._natUrls(n + " 퍼즐!") ? n + " 퍼즐!" : "퍼즐!");
    async function openPicker() {
      await ctx.jgRefreshArt();
      if (!ctx._active) return;
      ctx.jgRefreshBooks();
      pick.innerHTML = "";
      const top = U.el("div", "jgPickTop", "<span>" + KP.Ef("🖼️") + " 어떤 그림으로 할까요?</span>");
      const close = U.btn(KP.ui("close", "✖️"), "barBtn");
      ctx.tap(close, () => {
        A.sfx("back");
        pick.classList.remove("on");
      });
      top.appendChild(close);
      const list = U.el("div", "jgPickList");
      const add = U.el("button", "jgTh add", KP.ui("camera", "📷") + "<span>내 사진</span>");
      ctx.tap(add, async () => {
        A.sfx("tap");
        const got = await KP.pickPhotos(false, 800);
        if (!got || !got.length) return;
        if (!ctx._active) return;
        const rec = { id: KP.newId(), kind: "jigsaw", img: got[0], t: Date.now() };
        const saved = await KP.db.put("photos", rec);
        if (saved === false) KP.toast("사진을 저장하지 못했어요. 이번에만 쓸 수 있어요.");
        KP.persist && KP.persist();
        const p = await photoPic(rec);
        ctx.pics.push(p);
        pick.classList.remove("on");
        ctx.picIdx = ctx.pics.length - 1;
        KP.voice.say("내 사진 퍼즐이에요!");
        ctx.def.next(ctx, true);
      });
      list.appendChild(add);
      const SEC = { photo: KP.Ef("📷") + " 내 사진", art: KP.Ef("🎨") + " 내가 그린 그림", book: KP.Ef("📚") + " 읽은 동화책", scene: KP.Ef("🖼️") + " 그림 나라" };
      const order = ["photo", "art", "book", "scene"];
      const sorted = ctx.pics.map((p, k) => [p, k]).sort((a, b) => order.indexOf(a[0].kind) - order.indexOf(b[0].kind) || a[1] - b[1]);
      let lastKind = "";
      const thumbs = [];
      sorted.forEach(([p, k]) => {
        if (p.kind !== lastKind) {
          lastKind = p.kind;
          if (p.kind !== "photo") list.appendChild(U.el("div", "jgSec", SEC[p.kind]));
        }
        const th = U.el("button", "jgTh" + (k === ctx.picIdx ? " cur" : ""), '<img src="' + (thumbOf(p) || BLANK) + '" alt="" draggable="false">');
        if (p.kind === "photo") {
          th.appendChild(U.el("span", "badge", KP.Ef("📷")));
          // 어른용: 1초 꾹 누르면 지우기 버튼
          const del = U.el("span", "del", KP.ui("trash", "🗑️"));
          th.appendChild(del);
          let hold = 0;
          th.addEventListener("pointerdown", () => (hold = setTimeout(() => (th.classList.add("armed"), A.sfx("pop")), 1000)));
          ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => th.addEventListener(ev, () => clearTimeout(hold)));
          del.addEventListener("click", async (e) => {
            e.stopPropagation();
            // 지우기에 실패하면(false) 목록에서 빼지 않음 — 다음에 열면 다시 나타나는 일 방지
            if ((await KP.db.del("photos", p.id)) === false) {
              th.classList.remove("armed");
              return KP.toast("지우지 못했어요. 다시 해 주세요.");
            }
            const i = ctx.pics.indexOf(p);
            ctx.pics.splice(i, 1);
            if (ctx.picIdx >= ctx.pics.length) ctx.picIdx = 0;
            A.sfx("whoosh");
            openPicker();
          });
        }
        if (p.kind === "art") {
          th.appendChild(U.el("span", "badge", KP.Ef("🎨")));
          if (!p.thumb)
            KP.works.thumb(p.meta).then((u) => {
              if (!(p.thumb = KP.safeImg(u))) return th.remove(); // 그림이 없는 작품은 목록에서 뺌
              th.firstChild.src = p.thumb;
            });
        }
        // 점토 장면의 작은 그림은 그림 고르기를 처음 열 때 하나씩 만듦 (큰 그림은 지금 맞추는 것만 남김)
        if (p.kind === "scene" && !p.thumb) thumbs.push([p, th.firstChild]);
        ctx.tap(th, () => {
          if (th.classList.contains("armed")) return;
          A.sfx("select");
          ctx.picIdx = k;
          pick.classList.remove("on");
          KP.voice.say(p.kind === "photo" ? "내 사진 퍼즐!" : p.kind === "art" ? "내가 그린 그림 퍼즐!" : p.kind === "book" ? "동화책 퍼즐!" : sceneSay(p.name));
          ctx.def.next(ctx, true);
        });
        list.appendChild(th);
      });
      pick.append(top, list);
      pick.classList.add("on");
      for (const [p, el] of thumbs) {
        if (!ctx._active || !el.isConnected) return;
        const had = p.src;
        await p.load();
        await ctx.wait(30);
        if (!ctx._active) return;
        el.src = p.mini();
        if (!had && st.img !== p.src) p.src = null;
        await ctx.wait(20);
      }
    }
    ctx.jgClosePicker = () => pick.classList.remove("on");

    /* ---------- 조각 모양 ---------- */
    // 탭(볼록) 모양: 가장자리 방향 u(0..1), 바깥 방향 v(칸 크기 비율)
    const TAB = [
      ["L", 0.34, 0],
      ["C", 0.4, 0, 0.43, 0.04, 0.4, 0.1],
      ["C", 0.35, 0.2, 0.42, 0.28, 0.5, 0.28],
      ["C", 0.58, 0.28, 0.65, 0.2, 0.6, 0.1],
      ["C", 0.57, 0.04, 0.6, 0, 0.66, 0],
      ["L", 1, 0],
    ];
    const PADR = 0.32; // 조각 그림 여백(탭이 튀어나올 자리)
    function piecePath(pc, s) {
      const p = new Path2D();
      const C = [[0, 0], [s, 0], [s, s], [0, s]];
      const NRM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      p.moveTo(0, 0);
      for (let e = 0; e < 4; e++) {
        const [ax, ay] = C[e],
          [bx, by] = C[(e + 1) % 4],
          [nx, ny] = NRM[e],
          t = pc.edges[e];
        const m = (u, v) => [ax + (bx - ax) * u + nx * s * v * t, ay + (by - ay) * u + ny * s * v * t];
        if (!t) {
          p.lineTo(bx, by);
          continue;
        }
        for (const sg of TAB) {
          if (sg[0] === "L") p.lineTo(...m(sg[1], sg[2]));
          else p.bezierCurveTo(...m(sg[1], sg[2]), ...m(sg[3], sg[4]), ...m(sg[5], sg[6]));
        }
      }
      p.closePath();
      return p;
    }

    /* ---------- 상태 · 배치 ---------- */
    let W = 0,
      H = 0;
    const st = (ctx.jg = { pieces: [], n: 2, ready: false });
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      lastSig = ""; // 크기를 다시 넣으면 그림이 지워지므로 다음 장면은 꼭 다시 그림
      if (st.ready) layout(true);
    }
    ctx.jgFit = fit;
    addEventListener("resize", () => ctx._active && fit());

    function layout(keep) {
      const n = st.n;
      const land = W >= H * 1.05;
      const gap = 14;
      let F;
      if (land) {
        F = Math.min(H - gap * 2, W * 0.56);
        st.fx = gap + Math.max(0, (W * 0.58 - F) / 2);
        st.fy = (H - F) / 2;
        st.tray = { x: st.fx + F + gap, y: gap, w: W - (st.fx + F + gap) - gap, h: H - gap * 2 };
      } else {
        // 세로 화면: 3×3 이상은 그림 판을 조금 줄이고(56% → 48%) 쟁반을 넓혀 쟁반 조각을 크게 (폰 3단계 조각이 42~58px 로 작았음)
        F = Math.min(W - gap * 2, H * (n >= 3 && W < 600 ? 0.48 : 0.56));
        st.fx = (W - F) / 2;
        st.fy = gap;
        st.tray = { x: gap, y: st.fy + F + gap, w: W - gap * 2, h: H - (st.fy + F + gap) - gap };
      }
      st.F = F;
      const s = (st.s = F / n);
      // 조각 그림 만들기
      const pad = s * PADR,
        full = s + pad * 2,
        d = Math.min(devicePixelRatio || 1, 2);
      st.pieces.forEach((pc) => {
        pc.path = piecePath(pc, s);
        const mk = (fn) => {
          const c = document.createElement("canvas");
          c.width = c.height = Math.ceil(full * d);
          const g = c.getContext("2d");
          g.setTransform(d, 0, 0, d, 0, 0);
          g.translate(pad, pad);
          g.lineJoin = "round";
          fn(g);
          return c;
        };
        const face = (g) => {
          g.save();
          g.clip(pc.path);
          g.drawImage(st.img, -pc.i * s, -pc.j * s, F, F);
          g.restore();
        };
        // 판에 끼운 조각: 그림 + 얇은 경계선 — 끼울 때 만듦(cvOf). 처음부터 다 만들면 여는 순간 캔버스가 조각 수만큼 더 늘어 멈칫함
        pc.cv = null;
        pc.mkCv = () =>
          mk((g) => {
            face(g);
            g.strokeStyle = "rgba(255,255,255,.7)";
            g.lineWidth = 3;
            g.stroke(pc.path);
            g.strokeStyle = "rgba(60,50,40,.45)";
            g.lineWidth = 1.4;
            g.stroke(pc.path);
          });
        // 쟁반 조각: 나무색 옆면 → 그림 → 둥근 모서리 빛(왼쪽 위 밝게, 오른쪽 아래 어둡게)
        const th = U.clamp(s * 0.05, 3, 9);
        pc.cvL = mk((g) => {
          g.fillStyle = g.strokeStyle = "#b98549";
          g.lineWidth = 2;
          for (let q = th; q > 0; q--) {
            g.save();
            g.translate(q * 0.35, q);
            g.fill(pc.path);
            if (q === th) g.stroke(pc.path);
            g.restore();
          }
          face(g);
          g.save();
          g.clip(pc.path);
          const w = U.clamp(s * 0.045, 3, 7);
          g.lineWidth = w;
          g.translate(-w * 0.35, -w * 0.4);
          g.strokeStyle = "rgba(70,35,10,.36)";
          g.stroke(pc.path);
          g.translate(w * 0.8, w * 0.9);
          g.strokeStyle = "rgba(255,255,255,.62)";
          g.stroke(pc.path);
          g.restore();
          g.strokeStyle = "rgba(80,50,25,.4)";
          g.lineWidth = 1.2;
          g.stroke(pc.path);
        });
        // 그림자도 미리 한 번만 (작은 캔버스를 늘려 그려 부드럽게)
        pc.sh = document.createElement("canvas");
        pc.sh.width = pc.sh.height = 48;
        const sg = pc.sh.getContext("2d");
        sg.setTransform(48 / full, 0, 0, 48 / full, 0, 0);
        sg.translate(pad, pad);
        sg.fillStyle = "rgba(70,35,8,.5)";
        sg.fill(pc.path);
        pc.full = full;
        pc.cx = st.fx + (pc.i + 0.5) * s;
        pc.cy = st.fy + (pc.j + 0.5) * s;
      });
      // 바구니(쟁반) 자리
      const T = st.tray,
        loose = st.pieces.filter((p) => !p.placed);
      const cnt = st.pieces.length;
      let best = { c: 0, cols: 1, rows: 1 };
      for (let cols = 1; cols <= cnt; cols++) {
        const rows = Math.ceil(cnt / cols);
        const c = Math.min(T.w / cols, T.h / rows);
        if (c > best.c) best = { c, cols, rows };
      }
      // 쟁반 조각 크기: 조각 몸통(s)만 보면 탭(튀어나온 부분)끼리 겹침 → 탭 몫(PADR)까지 넣어 계산
      // (탭은 조각마다 들쭉날쭉이라 양쪽 다 튀어나오는 일은 드물어 full 전체 대신 s×(1+PADR))
      st.ts = Math.min(1, (best.c * 0.9) / (s * (1 + PADR)));
      const slots = [];
      for (let k = 0; k < cnt; k++) {
        const col = k % best.cols,
          row = Math.floor(k / best.cols);
        slots.push({
          x: T.x + (T.w - best.c * best.cols) / 2 + (col + 0.5) * best.c,
          y: T.y + (T.h - best.c * best.rows) / 2 + (row + 0.5) * best.c,
        });
      }
      // 4×4 이상은 테두리 조각을 쟁반 앞쪽(위·왼쪽)에 — 가장자리부터 맞추면 쉬워서 한 판이 짧아짐
      const edge = (p) => p.i === 0 || p.j === 0 || p.i === n - 1 || p.j === n - 1;
      const order = keep ? loose : n >= 4 ? U.shuffle(loose.filter(edge)).concat(U.shuffle(loose.filter((p) => !edge(p)))) : U.shuffle([...loose]);
      order.forEach((pc, k) => {
        const sl = slots[k];
        pc.hx = sl.x + U.randf(-0.06, 0.06) * best.c;
        pc.hy = sl.y + U.randf(-0.06, 0.06) * best.c;
        if (!keep || !pc.moved) {
          pc.x = pc.hx;
          pc.y = pc.hy;
        } else {
          pc.x = U.clamp(pc.x, 0, W);
          pc.y = U.clamp(pc.y, 0, H);
        }
        pc.sc = st.ts;
        pc.tsc = st.ts;
      });
      st.pieces.filter((p) => p.placed).forEach((pc) => {
        pc.x = pc.tx = pc.cx;
        pc.y = pc.ty = pc.cy;
        pc.sc = pc.tsc = 1;
      });
      drawBack();
      lastSig = "";
      if (st.done) palAt();
    }

    /* 탁자 위 나무 액자(파인 자리에 흐린 밑그림)와 펠트 쟁반 — 크기가 바뀔 때만 한 번 그림 */
    let back = null,
      grain = null;
    function drawBack() {
      const d = cv.width / W;
      back = document.createElement("canvas");
      back.width = cv.width;
      back.height = cv.height;
      const g = back.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0);
      const box = (x, y, w, h, r) => {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
      };
      const tex = () => {
        if (!grain || !grain.naturalWidth) return;
        g.fillStyle = g.createPattern(grain, "repeat");
        g.fill();
      };
      const { fx, fy, F } = st,
        T = st.tray,
        m = 12;
      // 쟁반
      const slab = (x, y, w, h, r, top, edge, dy) => {
        g.save();
        g.shadowColor = "rgba(70,35,5,.42)";
        g.shadowBlur = 14 * d;
        g.shadowOffsetX = 5 * d;
        g.shadowOffsetY = 9 * d;
        g.fillStyle = edge;
        box(x, y + dy, w, h, r);
        g.fill();
        g.restore();
        g.fillStyle = top;
        box(x, y, w, h, r);
        g.fill();
      };
      slab(T.x, T.y, T.w, T.h - 5, 24, "#a9dccb", "#74b29d", 5);
      tex();
      g.strokeStyle = "rgba(255,255,255,.55)";
      g.lineWidth = 3;
      box(T.x + 2, T.y + 2, T.w - 4, T.h - 9, 22);
      g.stroke();
      g.setLineDash([12, 9]);
      g.strokeStyle = "rgba(255,253,240,.85)";
      box(T.x + 9, T.y + 9, T.w - 18, T.h - 23, 17);
      g.stroke();
      g.setLineDash([]);
      // 액자
      const wd = g.createLinearGradient(fx - m, fy - m, fx + F + m, fy + F + m);
      wd.addColorStop(0, "#f0bd7a");
      wd.addColorStop(0.5, "#d9974f");
      wd.addColorStop(1, "#bd7836");
      slab(fx - m, fy - m, F + m * 2, F + m * 2 - 5, 16, wd, "#8f5522", 5);
      tex();
      g.strokeStyle = "rgba(255,238,205,.75)";
      g.lineWidth = 2.5;
      box(fx - m + 2, fy - m + 2, F + m * 2 - 4, F + m * 2 - 9, 14);
      g.stroke();
      // 파인 자리
      g.fillStyle = "#fffaf0";
      g.fillRect(fx, fy, F, F);
      g.globalAlpha = st.n === 2 ? 0.36 : 0.28;
      g.drawImage(st.img, fx, fy, F, F);
      g.globalAlpha = 1;
      [[0, 0, F, 9, 0, 9], [0, 0, 9, F, 9, 0]].forEach(([x, y, w, h, gx, gy]) => {
        const q = g.createLinearGradient(fx, fy, fx + gx, fy + gy);
        q.addColorStop(0, "rgba(90,50,15,.42)");
        q.addColorStop(1, "rgba(90,50,15,0)");
        g.fillStyle = q;
        g.fillRect(fx + x, fy + y, w, h);
      });
    }
    const gr0 = new Image();
    gr0.onload = () => {
      grain = gr0;
      if (st.ready && ctx._active) drawBack(), (lastSig = "");
    };
    gr0.src = "assets/play-clay/table/clay-tile.webp";

    const cvOf = (pc) => pc.cv || (pc.cv = pc.mkCv());
    /* ---------- 그리기 ---------- */
    // 바뀐 게 없으면 다시 그리지 않음 (그림자 그리기가 무거워 가만히 있어도 저가 태블릿이 버벅임)
    let lastSig = "";
    function draw(now, dt) {
      if (!W || !st.ready) return;
      const moving = st.done || st.order.some((pc) => pc.anim || pc.flash > 0 || Math.abs(pc.tsc - pc.sc) > 1e-3);
      const sig = moving ? "" : [cv.width, cv.height, W, H, st.fx, st.fy, st.F, st.drag ? st.drag.i + "," + st.drag.j : "-"].concat(st.order.map((pc) => pc.x + "," + pc.y + "," + pc.sc + (pc.placed ? "p" : ""))).join("|");
      if (sig && sig === lastSig) return;
      lastSig = sig;
      cx.clearRect(0, 0, W, H);
      const { fx, fy, F, s } = st;
      if (back) cx.drawImage(back, 0, 0, W, H);
      cx.save();
      cx.translate(fx, fy);
      cx.strokeStyle = "rgba(90,55,20,.4)";
      cx.lineWidth = 2;
      cx.setLineDash([6, 6]);
      st.pieces.forEach((pc) => {
        if (pc.placed) return;
        cx.save();
        cx.translate(pc.i * s, pc.j * s);
        cx.stroke(pc.path);
        cx.restore();
      });
      cx.restore();
      // 조각 (움직임 보간)
      const k = Math.min(1, dt * 14);
      for (const pc of st.order) {
        if (pc.anim) {
          pc.x += (pc.tx - pc.x) * k;
          pc.y += (pc.ty - pc.y) * k;
          if (Math.hypot(pc.tx - pc.x, pc.ty - pc.y) < 0.6) {
            pc.x = pc.tx;
            pc.y = pc.ty;
            pc.anim = false;
          }
        }
        pc.sc += (pc.tsc - pc.sc) * k;
        if (st.done && pc.placed) continue;
        const size = pc.full * pc.sc;
        if (!pc.placed || pc.anim) {
          const o = (pc === st.drag ? 0.11 : 0.045) * st.s * pc.sc;
          cx.drawImage(pc.sh, pc.x - size / 2 + o * 0.7, pc.y - size / 2 + o * 1.5, size, size);
        }
        cx.drawImage(pc.placed && !pc.anim ? cvOf(pc) : pc.cvL, pc.x - size / 2, pc.y - size / 2, size, size);
        if (pc.flash > 0) {
          pc.flash -= dt * 2;
          cx.save();
          cx.globalAlpha = Math.max(0, pc.flash) * 0.6;
          cx.translate(pc.x - (s * pc.sc) / 2, pc.y - (s * pc.sc) / 2);
          cx.scale(pc.sc, pc.sc);
          cx.fillStyle = "#fff";
          cx.fill(pc.path);
          cx.restore();
        }
      }
      // 완성: 경계선이 사라지며 온전한 그림으로
      if (st.done) {
        const a = Math.min(1, (now - st.doneAt) / 900);
        st.order.forEach((pc) => {
          if (!pc.placed) return;
          const size = pc.full;
          cx.globalAlpha = 1 - a;
          cx.drawImage(cvOf(pc), pc.x - size / 2, pc.y - size / 2, size, size);
        });
        cx.globalAlpha = a;
        cx.drawImage(st.img, fx, fy, F, F);
        cx.globalAlpha = 1;
        // 반짝 지나가기
        const sw = ((now - st.doneAt) / 1200) % 1.6;
        if (sw < 1) {
          cx.save();
          cx.beginPath();
          cx.rect(fx, fy, F, F);
          cx.clip();
          const gx = fx - F * 0.3 + sw * F * 1.6;
          const gr = cx.createLinearGradient(gx - F * 0.15, fy, gx + F * 0.15, fy + F * 0.2);
          gr.addColorStop(0, "rgba(255,255,255,0)");
          gr.addColorStop(0.5, "rgba(255,255,255,.55)");
          gr.addColorStop(1, "rgba(255,255,255,0)");
          cx.fillStyle = gr;
          cx.fillRect(fx, fy, F, F);
          cx.restore();
        }
      }
      // 힌트 자리 표시
      const hp = st.order.find((p) => !p.placed);
      if (hp) {
        spot.style.left = hp.x + "px";
        spot.style.top = hp.y + "px";
        spot.style.width = spot.style.height = s * hp.sc + "px";
        spot.style.margin = (-s * hp.sc) / 2 + "px 0 0 " + (-s * hp.sc) / 2 + "px";
        spotTo.style.left = hp.cx + "px";
        spotTo.style.top = hp.cy + "px";
        spotTo.style.width = spotTo.style.height = s + "px";
        spotTo.style.margin = -s / 2 + "px 0 0 " + -s / 2 + "px";
      }
    }
    ctx.jgDraw = draw;
    ctx.jgLayout = layout;

    /* ---------- 손가락 ---------- */
    const P = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };
    let pid = null,
      off = { x: 0, y: 0 },
      lastTalk = 0;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.done || pid !== null) return;
      const q = P(e);
      for (let k = st.order.length - 1; k >= 0; k--) {
        const pc = st.order[k];
        if (pc.placed) continue;
        const half = (st.s * pc.sc) / 2 + st.s * 0.12 * pc.sc;
        if (Math.abs(q.x - pc.x) <= half && Math.abs(q.y - pc.y) <= half) {
          pid = e.pointerId;
          try {
            cv.setPointerCapture(pid);
          } catch (_) {}
          st.drag = pc;
          pc.anim = false;
          pc.tsc = 1;
          off = { x: pc.x - q.x, y: pc.y - q.y };
          // 확대될 때 손가락 아래에 머물도록
          off.x /= Math.max(pc.sc, 0.01);
          off.y /= Math.max(pc.sc, 0.01);
          st.order.splice(k, 1);
          st.order.push(pc);
          A.sfx("pick");
          return;
        }
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || !st.drag) return;
      e.preventDefault();
      const q = P(e),
        pc = st.drag;
      pc.x = q.x + off.x * pc.sc;
      pc.y = q.y + off.y * pc.sc;
      pc.moved = true;
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      const pc = st.drag;
      st.drag = null;
      if (!pc) return;
      const near = Math.hypot(pc.x - pc.cx, pc.y - pc.cy) < st.s * 0.42;
      const inFrame = pc.x > st.fx && pc.x < st.fx + st.F && pc.y > st.fy && pc.y < st.fy + st.F;
      if (near) {
        pc.placed = true;
        pc.tx = pc.cx;
        pc.ty = pc.cy;
        pc.anim = true;
        pc.tsc = 1;
        pc.flash = 1;
        // 맞춘 조각은 아래층으로
        st.order.splice(st.order.indexOf(pc), 1);
        st.order.unshift(pc);
        A.sfx("snap");
        const left = st.pieces.filter((p) => !p.placed).length;
        if (left === 0) finish();
        else {
          if (Math.random() < 0.5) KP.voice.say(U.pick(["딱 맞아요!", "좋아요!", "맞았다!"])) // ("착!"은 자연 음성이 없어 뺌);
          setHint();
        }
      } else if (inFrame) {
        // 다른 자리: 부드럽게 쟁반으로 돌아가기
        pc.tx = pc.hx;
        pc.ty = pc.hy;
        pc.anim = true;
        pc.tsc = st.ts;
        pc.moved = false;
        A.sfx("boing");
        // 틀린 자리: 가벼운 실수로 기록(열쇠 별은 1번까지 봐줌, 조각 퍼즐은 이리저리 대 보는 게 자연스러워 단계는 안 내림)
        const now = performance.now();
        let msg = null;
        if (now - lastTalk > 3500) {
          lastTalk = now;
          msg = U.pick(["여기는 아니에요. 흐린 그림을 잘 봐요!", "다른 자리일까? 다시 해 봐요!", "아깝다! 그림이 이어지는 곳을 찾아봐요."]);
        }
        ctx.miss(null, msg, { soft: true });
      } else {
        // 쟁반 위: 놓은 자리에 그대로
        pc.hx = U.clamp(pc.x, st.s * 0.3, W - st.s * 0.3);
        pc.hy = U.clamp(pc.y, st.s * 0.3, H - st.s * 0.3);
        pc.tx = pc.hx;
        pc.ty = pc.hy;
        pc.anim = true;
        pc.tsc = st.ts;
        A.sfx("drop");
      }
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    function setHint() {
      ctx.hint(() => spot, "조각을 끌어서 그림 자리에 맞춰 봐요!");
    }
    ctx.jgSetHint = setHint;

    /* 다 맞추면 빈 쟁반에서 친구가 쑥 올라와 만세 (다음 판을 차릴 때 치움) */
    let pal = null;
    function palAt() {
      if (pal) Object.assign(pal.style, { left: st.tray.x + "px", top: st.tray.y + "px", width: st.tray.w + "px", height: st.tray.h - 5 + "px" });
    }
    ctx.jgPalOff = () => {
      if (pal) pal.remove();
      pal = null;
    };
    async function palUp() {
      ctx.jgPalOff();
      const w = (pal = U.el("div", "jgPal"));
      const im = U.el("img");
      im.alt = "";
      im.src = "assets/blocks/f-" + U.pick(["bear", "cat", "dog", "lion", "pig", "rabbit"]) + "-cheer.webp";
      w.appendChild(im);
      palAt();
      board.appendChild(w);
      try {
        im.decode && (await im.decode());
      } catch (e) {}
      if (pal !== w || !ctx._active) return;
      const m = (y, r, a, b) => ({ transform: "translate(-50%," + y + "%) rotate(" + r + "deg) scale(" + a + "," + b + ")" });
      if (!im.animate) return void (im.style.transform = "translate(-50%,0)");
      A.sfx("boing");
      im.animate([m(110, 0, 1, 1), m(-8, 0, 0.93, 1.1), m(4, 0, 1.08, 0.92), m(0, 0, 1, 1), m(-9, -6, 1, 1), m(0, 0, 1.05, 0.95), m(-9, 6, 1, 1), m(0, 0, 1, 1)], { duration: 1500, easing: "ease-out", fill: "forwards" });
    }

    async function finish() {
      st.done = true;
      st.doneAt = performance.now() + 250;
      ctx.hint(null);
      await ctx.wait(450);
      A.sfx("sparkle");
      palUp();
      const said = KP.voice.say("와! 그림이 완성됐어요!");
      ctx.score.add();
      ctx.round++;
      // 이 말(1.8초)이 끝난 뒤에 축하 — 1.3초만 기다리면 "퍼즐 완성!"에 늘 잘렸음
      await Promise.all([ctx.wait(1300), Promise.race([said, ctx.wait(3000)])]);
      if (!ctx._active) return;
      const ok = await ctx.win({ big: true, msg: ctx.round % 4 === 0 ? "{부름} 퍼즐 박사!" : "퍼즐 완성!" });
      if (ok) {
        ctx.picIdx = (ctx.picIdx + 1) % ctx.pics.length;
        ctx.def.next(ctx);
      }
    }

    ctx.jgUpdateTools = () => {
      sizeBtns.forEach((b) => b.classList.toggle("sel", +b.dataset.n === st.n));
      const p = ctx.pics[ctx.picIdx];
      picBtn.innerHTML = (p ? '<img class="th" src="' + (thumbOf(p) || BLANK) + '" alt="">' : "") + KP.Ef("🖼️") + '<span class="lb">그림 바꾸기</span>';
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.sizePick = 0;
    ctx.jgClosePicker();
    ctx.jg.ready = false;
    ctx.picsReady
      .then(() => ctx.jgRefreshArt())
      .then(() => {
        if (!ctx._active) return;
        const want = KP.pendingPuzzle;
        KP.pendingPuzzle = null;
        const book = /^book:/.test(want || "");
        ctx.jgRefreshBooks(want);
        if (want) {
          const i = ctx.pics.findIndex((p) => p.id === (book ? want : "art:" + want));
          if (i >= 0) ctx.picIdx = i;
        }
        this.next(ctx);
        if (want) KP.voice.say(book ? "동화책 퍼즐! 조각을 끌어다 그림을 맞춰 봐요!" : "내가 그린 그림 퍼즐이에요!");
      });
    ctx.loop((dt, now) => ctx.jgDraw(now, dt));
  },
  next(ctx, manual) {
    const U = KP.u;
    const st = ctx.jg;
    if (!ctx.pics.length) return;
    ctx.lastLevel = ctx.lastLevel || ctx.level;
    if (ctx.level !== ctx.lastLevel) {
      ctx.sizePick = 0; // 단계가 바뀌면 단계 크기로
      ctx.lastLevel = ctx.level;
    }
    // 폰(짧은 쪽 500px 미만)에서는 단계 크기를 3×3 까지만 — 4×4 는 쟁반 조각이 45px 정도로 너무 작아짐 (직접 고른 크기는 그대로)
    const small = Math.min(innerWidth, innerHeight) < 500;
    const n = ctx.sizePick || Math.min(ctx.level + 1, small ? 3 : 4);
    st.n = n;
    const pic = ctx.pics[ctx.picIdx % ctx.pics.length];
    if (!pic.src) {
      // 내 작품: 처음 고를 때 정사각형 그림으로 만들기
      pic.load().then((o) => {
        if (!ctx._active) return;
        if (!o) {
          ctx.pics.splice(ctx.pics.indexOf(pic), 1);
          ctx.picIdx = 0;
        }
        this.next(ctx, manual);
      });
      return;
    }
    // 지난 점토 장면의 큰 그림은 놓아 줌 (다시 고르면 그때 다시 그림)
    ctx.pics.forEach((p) => p !== pic && p.kind === "scene" && p.load && (p.src = null));
    ctx.jgPalOff();
    st.img = pic.src;
    st.done = false;
    st.drag = null;
    const H = [],
      V = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      H[j * n + i] = U.pick([1, -1]); // 오른쪽 가장자리
      V[j * n + i] = U.pick([1, -1]); // 아래 가장자리
    }
    st.pieces = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const top = j === 0 ? 0 : -V[(j - 1) * n + i],
          right = i === n - 1 ? 0 : H[j * n + i],
          bottom = j === n - 1 ? 0 : V[j * n + i],
          left = i === 0 ? 0 : -H[j * n + i - 1];
        st.pieces.push({ i, j, edges: [top, right, bottom, left], placed: false, flash: 0 });
      }
    st.order = [...st.pieces];
    ctx.jgFit();
    st.ready = true;
    ctx.jgLayout(false);
    ctx.jgUpdateTools();
    if (!manual) ctx.say("조각을 끌어다 그림을 맞춰 봐요!");
    else ctx.say("조각을 끌어다 그림을 맞춰 봐요!", false);
    ctx.jgSetHint();
    // '그림 바꾸기' 단추의 작은 그림은 조각을 다 차린 뒤 한가할 때
    if (pic.mini && !pic.thumb) {
      if (ctx.jgMiniT) ctx.cancel(ctx.jgMiniT);
      ctx.jgMiniT = ctx.after(450, () => ctx.pics[ctx.picIdx % ctx.pics.length] === pic && pic.mini() && ctx.jgUpdateTools());
    }
  },
});
