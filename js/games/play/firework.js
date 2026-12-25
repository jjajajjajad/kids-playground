/* 반짝반짝 불꽃 — 하늘을 누르면 로켓이 올라가 터진다 (아이 최애 놀이)
   - 아래 버튼으로 불꽃 모양 고르기: 랜덤/하트/별/웃는얼굴/꽃/무지개고리/버드나무/그림불꽃
   - 손가락으로 쓸면 반짝이 꼬리
   - 위쪽 별 8칸: 한 번 쏠 때마다 하나씩 켜짐 → 다 켜지면 피날레(7발 + 동요) + 커다란 그림 불꽃("짠! 토끼!") → 하늘 배경이 다음 곳으로
     (점토 마을 → 연못 → 눈 언덕 → 깃발 놀이 마당). 그림·배경 차례는 저장(firework:n)해 열 때마다 새로운 것부터
   - 불꽃이 터지면 마을이 환해지고(풍경 띠를 한 번 더 '빛 더하기'로 그림) 구경하는 인형 친구들이 만세
   풍경 그림 assets/firework/{town,pond,snow,park}.webp — 위쪽이 하늘색으로 스르르 사라지는 띠. 굽기 tools/out/newgames4/b2-crocandy/bake.py
   - 가만히 있으면 저절로 불꽃이 올라감 */
"use strict";
KP.game({
  id: "firework",
  icon: "🎆",
  name: "반짝반짝 불꽃",
  cat: "play",
  bubble: false,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("firework", `
      .fwBoard{background:#0b1030}
      .fwTools{position:absolute;left:0;right:0;bottom:10px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:0 10px;z-index:2;pointer-events:none}
      .fwBtn{pointer-events:auto;font-size:clamp(26px,4.2vw,40px);width:clamp(64px,9vw,72px);height:clamp(64px,9vw,72px);border-radius:50%;background:radial-gradient(circle at 36% 28%,#6a70b8,#474c8e 58%,#363a74);border:3px solid #6f75bd;box-shadow:0 5px 0 #23264f,0 9px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;transition:transform .1s}
      .fwBtn:active{transform:translateY(4px) scale(.93)}
      .fwBtn.sel{background:radial-gradient(circle at 36% 28%,#fffdf6,#fbeecb 60%,#ecd5a0);border-color:#ffd54a;box-shadow:0 5px 0 #b98a2a,0 9px 10px rgba(0,0,0,.35);transform:scale(1.1)}
      /* 폰 세로: 두 줄로 하늘 아래를 가리지 않게 — 왼쪽·오른쪽 가장자리에 4개씩 세로로 */
      @media (max-width:600px) and (orientation:portrait){
        .fwTools{left:8px;right:8px;bottom:8px;padding:0;display:grid;grid-template-columns:64px 1fr 64px;grid-template-rows:repeat(4,64px);gap:8px}
        .fwBtn{width:64px;height:64px;font-size:30px}
        .fwBtn:nth-child(-n+4){grid-column:1}
        .fwBtn:nth-child(n+5){grid-column:3}
        .fwBtn:nth-child(4n+1){grid-row:1}
        .fwBtn:nth-child(4n+2){grid-row:2}
        .fwBtn:nth-child(4n+3){grid-row:3}
        .fwBtn:nth-child(4n){grid-row:4}
      }
      .fwHint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:clamp(24px,4vw,40px);pointer-events:none;text-shadow:0 2px 8px #000;transition:opacity .6s}
      .fwBoard.dragHint .fwHint{opacity:0}
      .fwStars{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:clamp(4px,.8vw,10px);padding:6px 12px;border-radius:999px;background:rgba(60,66,130,.62);border:3px solid rgba(120,128,200,.45);pointer-events:none;z-index:2}
      .fwStars i{display:block;width:clamp(24px,3.4vw,38px);height:clamp(24px,3.4vw,38px);font-size:clamp(24px,3.4vw,38px);line-height:1}
      .fwStars i>*{width:100%;height:100%;display:block;filter:grayscale(1) brightness(.8);opacity:.4;transition:opacity .2s}
      .fwStars i.on>*{filter:none;opacity:1}
      .fwStars i.on{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      /* 구경하는 친구들: 평소엔 밤빛으로 어둑하게, 불꽃이 터지면 밝은 그림(.b)이 겹쳐졌다 사라짐 */
      .fwPal{position:absolute;bottom:var(--b,2%);left:var(--x);width:var(--w);height:var(--w);margin-left:calc(var(--w) / -2);z-index:1;pointer-events:none;transition:opacity .35s}
      .fwPal::before{content:"";position:absolute;left:18%;width:72%;bottom:3%;height:11%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,12,.55),rgba(0,0,12,0))}
      .fwPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:fwBr 3.2s ease-in-out infinite}
      .fwPal img{position:absolute;inset:0;width:100%;height:100%;filter:brightness(.64) saturate(.85)}
      .fwPal .h,.fwPal .b{opacity:0}
      .fwPal .b{filter:none}
      .fwPal.wow .s{opacity:0}.fwPal.wow .h{opacity:1}
      .fwPal.wow .b{animation:fwLit .9s ease-out}
      .fwPal.wow div{animation:fwHop .45s cubic-bezier(.3,.6,.4,1) 2}
      @keyframes fwBr{50%{transform:scale(1.01,.98)}}
      @keyframes fwLit{0%{opacity:.95}100%{opacity:0}}
      @keyframes fwHop{0%,100%{transform:scale(1.05,.94)}45%{transform:translateY(-13%) scale(.97,1.04)}}
      .fwBoard.turn .fwPal{opacity:0}
      .fwBoard canvas{transition:opacity .35s}
      .fwBoard.turn canvas{opacity:0}
      .fwStars.full{animation:fw-full .5s ease-in-out 4}
      @keyframes fw-full{50%{transform:translateX(-50%) scale(1.12)}}
      .fwName{position:absolute;left:0;right:0;top:clamp(60px,8%,96px);text-align:center;color:#fff;font-size:clamp(34px,6vw,64px);-webkit-text-stroke:6px #8a63ee;paint-order:stroke;pointer-events:none;z-index:2;opacity:0}
      /* 가로 화면: 이름은 그림 왼쪽에 (위에 두면 그림과 겹침) */
      @media (orientation:landscape){.fwName{left:3%;right:auto;width:28%;top:36%}}
      .fwName.show{animation:fw-name 3s ease-out forwards}
      @keyframes fw-name{0%{opacity:0;transform:scale(.4)}12%{opacity:1;transform:scale(1.1)}20%{transform:none}80%{opacity:1}100%{opacity:0}}
    `);
    const board = U.el("div", "board fwBoard");
    const cv = U.el("canvas");
    const hint = U.el("div", "fwHint", KP.E("👆") + " 하늘을 콕! 눌러 보세요");
    const tools = U.el("div", "fwTools");
    const starBox = U.el("div", "fwStars", ('<i><img src="assets/clay/star.webp" alt=""></i>').repeat(8));
    const nameEl = U.el("div", "fwName");
    // 친구 넷(폰은 둘) — 단추가 없는 자리에 섬
    const pals = [0, 1, 2, 3].map(() => U.el("div", "fwPal"));
    const PALS = [["bear", "rabbit", "dog", "elephant"], ["cat", "pig", "lion", "dino"]];
    const setPals = () =>
      pals.forEach((e, i) => {
        const f = PALS[n % 2][i];
        if (e.dataset.f === f) return;
        e.dataset.f = f;
        const im = (p, c) => '<img class="' + c + '" src="assets/clay/pose/' + f + "-" + p + '.webp" alt="" draggable="false">';
        e.innerHTML = "<div>" + im("stand", "s") + im("happy", "h") + im("happy", "b") + "</div>";
        U.$$("img", e).forEach((i) => i.decode && i.decode().catch(() => {}));
      });
    // 다음 배경의 친구들 그림도 미리 받아 둠
    const warmPals = () => PALS[(n + 1) % 2].forEach((f) => ["stand", "happy"].forEach((p) => (new Image().src = "assets/clay/pose/" + f + "-" + p + ".webp")));
    const cheer = () =>
      pals.forEach((e, i) => {
        if (e.classList.contains("wow")) return;
        ctx.after(120 + i * 70, () => {
          e.classList.add("wow");
          ctx.after(900, () => e.classList.remove("wow"));
        });
      });
    board.append(cv, hint, tools, starBox, nameEl, ...pals);
    ctx.body.appendChild(board);
    const cx = cv.getContext("2d");
    ctx.cv = cv;
    ctx.cx = cx;
    ctx.board = board;

    const TYPES = [
      ["🎲", "random"], ["❤️", "heart"], ["⭐", "star"], ["😀", "smile"], ["🌸", "flower"], ["🌈", "ring"], ["🌟", "willow"], ["🎈", "emoji"],
    ];
    ctx.type = "random";
    TYPES.forEach(([em, t], i) => {
      const b = U.btn(KP.E(em), "fwBtn" + (i === 0 ? " sel" : ""));
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        A.unlock();
        ctx.type = t;
        U.$$(".fwBtn", tools).forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
        A.sfx("select");
      });
      tools.appendChild(b);
    });

    // 그림 불꽃에 쓸 작은 그림들 미리 불러오기
    ctx.EMOJI_BITS = ["⭐", "💖", "🌟", "🎈", "🦋", "🍭", "💎", "🌸"];
    KP.loadE(ctx.EMOJI_BITS);
    // 피날레의 커다란 그림 불꽃 (이름은 모두 자연 음성 있음)
    const PICS = [
      ["🐰", "토끼"], ["🚗", "자동차"], ["🦋", "나비"], ["🦖", "공룡"], ["🐱", "고양이"], ["🚀", "로켓"], ["🐟", "물고기"], ["🍓", "딸기"],
      ["🦁", "사자"], ["🚂", "기차"], ["🌻", "해바라기"], ["🐘", "코끼리"], ["🍦", "아이스크림"], ["🦄", "유니콘"], ["🐼", "판다"], ["🚒", "소방차"],
    ];

    /* ---------- 상태 ---------- */
    let W = 0,
      H = 0,
      parts = [],
      rockets = [],
      stars = [],
      taps = 0,
      idle = 0,
      n = 0, // 지금까지 본 피날레 수 (저장) → 다음 그림·배경
      big = false; // 피날레 중 (별 칸을 더 세지 않음)
    const showStars = () => [...starBox.children].forEach((e, i) => e.classList.toggle("on", i < taps));
    ctx.resetState = () => {
      parts = [];
      rockets = [];
      taps = 0;
      idle = 2.2;
      big = false;
      n = Math.max(0, Math.floor(+KP.store.get("firework:n", 0)) || 0);
      KP.loadE([PICS[n % PICS.length][0]]);
      showStars();
      starBox.classList.remove("full");
      board.classList.remove("turn");
      nameEl.classList.remove("show");
      lit = 0;
      pals.forEach((e) => e.classList.remove("wow"));
      setPals();
      warmPals();
    };
    function fit() {
      const r = board.getBoundingClientRect();
      W = r.width;
      H = r.height;
      // 큰 화면에서 화소 수가 너무 많아지지 않게 (약 130만 화소 이하)
      // 배율은 정수만 (소수 배율은 확대·축소 계산이 매 프레임 붙어 오히려 느려짐을 측정으로 확인)
      // 화소가 많은 큰 화면(태블릿)은 1배, 작은 화면은 기기 배율(최대 2)
      const dpr = Math.min(2, Math.round(devicePixelRatio || 1)) || 1;
      const d = W * H * dpr * dpr > 1.6e6 ? 1 : dpr;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
      stars = Array.from({ length: Math.min(70, Math.round((W * H) / 12000)) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.75,
        r: Math.random() * 1.5 + 0.4,
        t: Math.random() * 6,
      }));
      paintSky(d);
    }
    /* 배경 4가지: 하늘색(rgb) + 아래쪽 점토 풍경 띠 */
    const SCENES = [
      { bg: [11, 17, 65], art: "town" },
      { bg: [10, 30, 66], art: "pond", cut: 0.66 },
      { bg: [28, 22, 66], art: "snow" },
      { bg: [44, 14, 54], art: "park" },
    ];
    const pic = (S) => {
      if (!S.im) {
        S.im = new Image();
        S.im.src = "assets/firework/" + S.art + ".webp";
        S.ok = S.im.decode().then(() => true, () => false);
      }
      return S;
    };
    let bg = SCENES[0].bg,
      lit = 0; // 불꽃 빛을 받아 풍경이 환해진 정도 (0~1)
    function paintSky(d) {
      const S = pic(SCENES[n % SCENES.length]);
      pic(SCENES[(n + 1) % SCENES.length]); // 다음 배경 미리
      bg = S.bg;
      cv.style.background = "rgb(" + bg + ")";
      cx.globalCompositeOperation = "source-over";
      cx.globalAlpha = 1;
      cx.fillStyle = "rgb(" + bg + ")";
      cx.fillRect(0, 0, W, H);
      // 풍경은 한 번만 그려 두고 매 장면 한 번에 찍음. 그림이 아직이면 하늘만 먼저
      skyH = 0;
      const paint = () => {
        const iw = S.im.naturalWidth,
          ih = S.im.naturalHeight,
          use = ih * (S.cut || 1); // 연못은 물가 풀밭까지만 (친구들이 물 위에 서지 않게)
        if (!iw || !W) return;
        // 가로는 화면을 채우고, 세로 화면은 높이 36%에 맞춰 가운데만. 화면 절반보다 높으면 아래 땅을 자름
        const k = Math.max(W / iw, H > W ? (H * 0.36) / use : 0),
          SH = Math.round(Math.min(use * k, H * 0.52));
        sky.width = Math.round(W * d);
        sky.height = Math.round(SH * d);
        const g = sky.getContext("2d");
        g.setTransform(d, 0, 0, d, 0, 0);
        g.imageSmoothingQuality = "high";
        g.drawImage(S.im, (W - iw * k) / 2, 0, iw * k, ih * k);
        skyH = SH;
      };
      if (S.im.complete && S.im.naturalWidth) paint();
      else S.ok.then((ok) => ok && S === SCENES[n % SCENES.length] && ctx._active && paint());
      // 친구 자리: 폰 세로는 단추 사이, 가로는 단추 양옆
      const tall = W < 600 && H > W;
      const w = tall ? Math.min((W - 150) / 2, 92) : U.clamp(Math.min(W * 0.1, H * 0.24), 60, 150);
      const side = W / 2 - Math.min(W * 0.46, (8 * Math.min(72, Math.max(64, W * 0.09)) + 70) / 2 + 12); // 단추 줄 왼쪽에 남는 너비
      const two = !tall && side > w * 1.75;
      const xs = tall ? [W / 2 - w * 0.5, W / 2 + w * 0.5] : two ? [side - w * 1.45, side - w * 0.52, W - side + w * 0.52, W - side + w * 1.45] : [side / 2, W - side / 2];
      pals.forEach((e, i) => {
        e.style.display = xs[i] == null ? "none" : "";
        if (xs[i] == null) return;
        e.style.setProperty("--w", Math.round(!tall && !two ? Math.min(w, side * 1.02) : w) + "px");
        e.style.setProperty("--x", Math.round(xs[i]) + "px");
        e.style.setProperty("--b", (two && (i === 0 || i === 3) ? 5 : 1.5) + "%");
      });
    }
    const sky = document.createElement("canvas");
    let skyH = 0;
    ctx.fit = fit;
    addEventListener("resize", () => ctx._active && fit());

    /* ---------- 소리 ---------- */
    const whistle = () => A.tone(500 + Math.random() * 200, { to: 1400 + Math.random() * 500, dur: 0.55, vol: 0.05, type: "sine" });
    const boom = (big) => {
      A.kick({ vol: big ? 0.65 : 0.45 });
      A.noise({ dur: 0.6, vol: 0.13, lp: 1600 });
      // 반짝이는 오르골 소리
      const base = A.hz(U.pick(["C5", "D5", "E5", "G5", "A5"]));
      [1, 1.5].forEach((m, i) => A.note(base * m, { inst: "marimba", dur: 0.6, vol: 0.08, when: 0.05 + i * 0.07 }));
    };
    const crackle = () => {
      for (let i = 0; i < 3; i++) A.noise({ dur: 0.03, vol: 0.07, hp: 3000, when: 0.25 + Math.random() * 0.5 });
    };

    /* ---------- 입자 ---------- */
    let q = 1; // 화질 계수 (버벅이면 자동으로 낮아짐)
    let ema = 16;
    // 색 문자열 미리 만들어 두기 (매 프레임 수천 번 만들지 않게)
    const COL = new Map();
    const col = (h, l) => {
      const key = (Math.round(h / 10) % 36) * 10 + Math.round((l - 55) / 6);
      let c = COL.get(key);
      if (!c) COL.set(key, (c = "hsl(" + (Math.round(h / 10) % 36) * 10 + ",100%," + l.toFixed(0) + "%)"));
      return c;
    };
    // 번쩍임용 빛 덩어리 그림 (한 번만 만들기)
    const glow = document.createElement("canvas");
    glow.width = glow.height = 128;
    {
      const g = glow.getContext("2d");
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,250,235,1)");
      gr.addColorStop(0.35, "rgba(255,230,180,.45)");
      gr.addColorStop(1, "rgba(255,200,120,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    }
    function P(x, y, vx, vy, hue, o) {
      // 부가 입자(꼬리·잔불)는 기기가 버거우면 덜 만든다
      if (o && o.extra && Math.random() > q) return;
      parts.push(Object.assign({ x, y, vx, vy, hue, life: 1, decay: 0.009 + Math.random() * 0.007, size: 2.2 + Math.random() * 2, grav: 0.04, glitter: false, crackle: false, trail: false }, o || {}));
    }
    function shapeBurst(x, y, pts, scale, hue, opt) {
      pts.forEach(([px, py]) => P(x, y, px * scale, py * scale, hue + U.rand(20), Object.assign({ decay: 0.0095, grav: 0.025 }, opt)));
    }
    const SHAPES = {
      heart: () => Array.from({ length: 46 }, (_, i) => {
        const t = (i / 46) * Math.PI * 2;
        return [16 * Math.pow(Math.sin(t), 3) / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16];
      }),
      star: () => {
        const out = [];
        for (let k = 0; k < 5; k++) {
          const a1 = -Math.PI / 2 + (k * 2 * Math.PI) / 5,
            a2 = a1 + Math.PI / 5,
            a3 = a1 + (2 * Math.PI) / 5;
          for (let s = 0; s < 6; s++) {
            const t = s / 6;
            out.push([U.lerp(Math.cos(a1), 0.42 * Math.cos(a2), t), U.lerp(Math.sin(a1), 0.42 * Math.sin(a2), t)]);
            out.push([U.lerp(0.42 * Math.cos(a2), Math.cos(a3), t), U.lerp(0.42 * Math.sin(a2), Math.sin(a3), t)]);
          }
        }
        return out;
      },
      smile: () => {
        const out = [];
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          out.push([Math.cos(a), Math.sin(a)]);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.PI * 0.15 + (i / 13) * Math.PI * 0.7;
          out.push([Math.cos(a) * 0.6, Math.sin(a) * 0.6]);
        }
        [[-0.35, -0.3], [0.35, -0.3], [-0.35, -0.38], [0.35, -0.38]].forEach((p) => out.push(p));
        return out;
      },
      flower: () => Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2,
          r = 0.55 + 0.45 * Math.abs(Math.cos(a * 3));
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
    };
    function glowTown(k = 0.55) {
      lit = Math.min(1, lit + k);
      cheer();
    }
    function explode(x, y, type, hue) {
      if (hue == null) hue = U.rand(360);
      const sc = Math.min(W, H) / 110;
      if (type === "random") type = U.pick(["peony", "peony", "ring", "double", "heart", "star", "smile", "flower", "willow", "emoji", "crossette"]);
      switch (type) {
        case "heart":
          shapeBurst(x, y, SHAPES.heart(), sc * 1.05, 340, { glitter: true });
          break;
        case "star":
          shapeBurst(x, y, SHAPES.star(), sc * 1.1, 48, { glitter: true });
          break;
        case "smile":
          shapeBurst(x, y, SHAPES.smile(), sc * 1.05, 50);
          break;
        case "flower":
          shapeBurst(x, y, SHAPES.flower(), sc * 1.1, hue);
          for (let i = 0; i < 16; i++) {
            const a = Math.random() * 6.28;
            P(x, y, Math.cos(a) * 0.8, Math.sin(a) * 0.8, 55, { decay: 0.012 });
          }
          break;
        case "ring":
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            P(x, y, Math.cos(a) * sc * 1.05, Math.sin(a) * sc * 1.05, (i / 64) * 360, { glitter: i % 3 === 0, decay: 0.009 });
          }
          break;
        case "double": {
          const h2 = (hue + 160) % 360;
          for (let i = 0; i < 50; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * 0.5 * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue);
          }
          for (let i = 0; i < 60; i++) {
            const a = Math.random() * 6.28,
              s = (0.8 + Math.random() * 0.35) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, h2, { glitter: Math.random() < 0.5 });
          }
          break;
        }
        case "willow":
          for (let i = 0, n = Math.round(80 * (0.5 + 0.5 * q)); i < n; i++) {
            const a = Math.random() * 6.28,
              s = (0.3 + Math.random() * 0.75) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, 42, { decay: 0.0045, grav: 0.03, glitter: true, trail: true, size: 1.8 });
          }
          break;
        case "emoji":
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * 6.28,
              s = (0.35 + Math.random() * 0.65) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, 0, { emoji: U.pick(ctx.EMOJI_BITS), size: 18 + Math.random() * 16, decay: 0.008, grav: 0.03, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2 });
          }
          for (let i = 0; i < 30; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue, { glitter: true });
          }
          break;
        case "crossette":
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.28;
            P(x, y, Math.cos(a) * sc * 0.7, Math.sin(a) * sc * 0.7, hue, { split: true, decay: 0.02, size: 3 });
          }
          break;
        default: // peony
          for (let i = 0, n = Math.round(90 * (0.5 + 0.5 * q)); i < n; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * sc * 1.1;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue + U.rand(40), { glitter: Math.random() < 0.3, crackle: Math.random() < 0.1 });
          }
      }
      glowTown();
      // 터지는 순간 번쩍
      parts.push({ flash: true, x, y, life: 1, decay: 0.08, r: sc * 9, hue });
      boom(type === "willow" || type === "double");
      if (type === "willow" || Math.random() < 0.3) crackle();
    }
    /* 그림 불꽃: 그림을 26칸으로 잘게 나눠 그 색 그대로 점을 퍼뜨림 */
    const picCv = document.createElement("canvas");
    function picBurst(x, y, em) {
      const G = q > 0.7 ? 26 : 20;
      picCv.width = picCv.height = G;
      const g = picCv.getContext("2d", { willReadFrequently: true });
      g.clearRect(0, 0, G, G);
      let px = null;
      try {
        const im = KP.eImage(em);
        if (im && im.complete && im.naturalWidth) {
          g.drawImage(im, 0, 0, G, G);
          px = g.getImageData(0, 0, G, G).data;
        }
      } catch (e) {}
      if (!px) return explode(x, y, "double"); // 그림을 못 읽으면 큰 겹불꽃으로
      const half = Math.min(W * 0.4, H * 0.36), // 다 퍼졌을 때 반지름
        k = 0.0141; // 매 장면 0.986배씩 느려짐 → 멈출 때까지 가는 거리 = 속도 / k
      for (let j = 0; j < G; j++)
        for (let i = 0; i < G; i++) {
          const o = (j * G + i) * 4;
          if (px[o + 3] < 140) continue;
          const dx = ((i + 0.5) / G) * 2 - 1,
            dy = ((j + 0.5) / G) * 2 - 1;
          parts.push({ x, y, vx: dx * half * k * 1.35, vy: dy * half * k * 1.35, hue: 0, rgb: "rgb(" + px[o] + "," + px[o + 1] + "," + px[o + 2] + ")", life: 1.35, decay: 0.0062 + Math.random() * 0.002, size: ((half * 2) / G) * 0.6, grav: 0.002 });
        }
      glowTown(1);
      parts.push({ flash: true, x, y, life: 1, decay: 0.05, r: half, hue: 0 });
      boom(true);
      crackle();
    }
    function launch(x, ty, type) {
      rockets.push({ x, y: H + 10, ty: Math.max(60, Math.min(ty, H - 80)), vy: -(H / 85 + Math.random() * 2), hue: U.rand(360), type, wob: Math.random() * 6 });
      whistle();
    }
    ctx.launch = launch;
    async function finale() {
      const said = KP.voice.say(U.pick(["우와아! 최고다!", "멋지다아!", "불꽃 대잔치!"]));
      for (let i = 0; i < 7; i++) ctx.after(i * 260, () => launch(60 + Math.random() * (W - 120), 60 + Math.random() * H * 0.45, "random"));
      ctx.after(400, () => A.jingle());
      const [em, name] = PICS[n % PICS.length];
      await Promise.all([ctx.wait(2900), said, KP.loadE([em])]);
      if (!ctx._active) return;
      // 커다란 그림 불꽃
      ctx.onPic = () => {
        nameEl.textContent = name + "!";
        U.replay(nameEl, "show");
        KP.voice.say("짠! " + name + "!");
      };
      launch(W / 2, H * 0.46, "pic:" + em);
      await ctx.wait(4600);
      if (!ctx._active) return;
      // 다음 배경으로
      n++;
      KP.store.set("firework:n", n);
      board.classList.add("turn");
      A.sfx("sparkle");
      await ctx.wait(350);
      if (!ctx._active) return;
      paintSky(Math.round(cv.width / W) || 1);
      setPals();
      board.classList.remove("turn");
      KP.loadE([PICS[n % PICS.length][0]]);
      taps = 0;
      big = false;
      starBox.classList.remove("full");
      showStars();
    }

    /* ---------- 터치 ---------- */
    let lastTrail = 0;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      board.classList.add("dragHint");
      const r = cv.getBoundingClientRect();
      launch(e.clientX - r.left, e.clientY - r.top, ctx.type);
      idle = 0;
      if (big) return;
      taps++;
      showStars();
      if (taps >= 8) {
        big = true;
        starBox.classList.add("full");
        ctx.after(700, finale);
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (!e.buttons && e.pointerType === "mouse") return;
      if (e.pointerType !== "mouse" && e.pointerType !== "touch" && e.pressure === 0) return; // 펜이 떠 있을 때만 무시 (손가락은 압력 0 을 주는 기기가 있음)
      const r = cv.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      for (let i = 0; i < 3; i++) P(x, y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (performance.now() / 8) % 360, { glitter: true, decay: 0.03, size: 2 });
      const now = performance.now();
      if (now - lastTrail > 90) {
        lastTrail = now;
        A.note(A.hz("C6") * Math.pow(2, U.rand(12) / 12), { inst: "bell", dur: 0.2, vol: 0.03 });
      }
      idle = 0;
    });

    /* ---------- 그리기 ---------- */
    ctx.frame = (dt) => {
      // 기기 속도 측정 → 버벅이면 입자 수 줄이기, 여유 있으면 다시 늘리기
      ema = ema * 0.94 + dt * 1000 * 0.06;
      if (ema > 24) q = Math.max(0.35, q - 0.02);
      else if (ema < 18) q = Math.min(1, q + 0.005);
      const k = Math.min(3, dt * 60); // 60Hz 기준 걸음 (120Hz 화면에서도 같은 속도)
      const damp = Math.pow(0.986, k);

      cx.globalCompositeOperation = "source-over";
      cx.globalAlpha = 1;
      cx.fillStyle = "rgba(" + bg + "," + Math.min(0.6, 0.22 * k).toFixed(3) + ")";
      cx.fillRect(0, 0, W, H);
      // 별 (작은 네모가 원보다 훨씬 빠름)
      const t = performance.now() / 1000;
      cx.fillStyle = "#fff";
      for (const st of stars) {
        cx.globalAlpha = 0.35 + Math.sin(t * 2 + st.t) * 0.3;
        cx.fillRect(st.x, st.y, st.r * 1.6, st.r * 1.6);
      }
      cx.globalAlpha = 1;
      if (skyH && sky.width && sky.height) cx.drawImage(sky, 0, H - skyH, W, skyH);

      cx.globalCompositeOperation = "lighter";
      // 불꽃 빛에 풍경이 환해졌다가 서서히 어두워짐
      // (빛 더하기로 넓은 띠를 한 번 더 그리는 일이라 느린 기기에 무거움 → 0.5초쯤 만에 꺼지게, 흐릿해지면 그만 그림)
      if (lit > 0.07) {
        if (skyH) {
          cx.globalAlpha = lit * 0.75;
          cx.drawImage(sky, 0, H - skyH, W, skyH);
          cx.globalAlpha = 1;
        }
        lit *= Math.pow(0.935, k);
      }
      rockets = rockets.filter((r) => {
        r.y += r.vy * k;
        r.wob += 0.3 * k;
        const x = r.x + Math.sin(r.wob) * 1.5;
        P(x, r.y + 6, (Math.random() - 0.5) * 0.6, 1 + Math.random(), 40, { decay: 0.05, size: 1.8, grav: 0.01, extra: true });
        cx.fillStyle = col(r.hue, 85);
        cx.fillRect(x - 3, r.y - 3, 6, 6);
        if (r.y <= r.ty) {
          if (String(r.type).startsWith("pic:")) {
            picBurst(x, r.ty, r.type.slice(4));
            ctx.onPic && ctx.onPic();
          } else explode(x, r.ty, r.type, r.hue);
          return false;
        }
        return true;
      });
      const cap = Math.round(500 + 800 * q);
      if (parts.length > cap) parts.splice(0, parts.length - cap);
      const next = [];
      for (const p of parts) {
        if (p.flash) {
          p.life -= p.decay * k;
          if (p.life > 0) {
            cx.globalAlpha = p.life * 0.55;
            cx.drawImage(glow, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
            next.push(p);
          }
          continue;
        }
        p.vx *= damp;
        p.vy = p.vy * damp + p.grav * k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.life -= p.decay * k;
        if (p.life <= 0) continue;
        if (p.split && p.life < 0.55) {
          p.split = false;
          for (let i = 0; i < 6; i++) {
            const a = Math.random() * 6.28;
            P(p.x, p.y, Math.cos(a) * 2.2, Math.sin(a) * 2.2, (p.hue + 40) % 360, { decay: 0.02, glitter: true });
          }
          if (Math.random() < 0.5) A.noise({ dur: 0.04, vol: 0.05, hp: 3000 });
          continue;
        }
        if (p.crackle && p.life < 0.4) {
          p.crackle = false;
          for (let i = 0; i < 5; i++) {
            const a = Math.random() * 6.28;
            P(p.x, p.y, Math.cos(a) * 1.4, Math.sin(a) * 1.4, p.hue, { decay: 0.035, size: 1.4, extra: true });
          }
        }
        if (p.trail && Math.random() < 0.25) P(p.x, p.y, 0, 0.3, p.hue, { decay: 0.04, size: 1.1, grav: 0.01, extra: true });
        if (p.rgb) {
          // 그림 불꽃은 제 색 그대로 (빛 더하기로 그리면 겹쳐서 하얗게 됨)
          cx.globalCompositeOperation = "source-over";
          cx.globalAlpha = Math.min(1, p.life * 1.8);
          cx.fillStyle = p.rgb;
          cx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          cx.globalCompositeOperation = "lighter";
        } else if (p.emoji) {
          cx.globalCompositeOperation = "source-over";
          cx.globalAlpha = Math.min(1, p.life * 1.6);
          p.rot += p.vr * k;
          KP.drawE(cx, p.emoji, p.x, p.y, p.size, p.rot);
          cx.globalCompositeOperation = "lighter";
        } else {
          const al = p.glitter ? (Math.random() < 0.5 ? p.life : p.life * 0.15) : p.life;
          cx.globalAlpha = al > 0 ? al : 0;
          cx.fillStyle = col(p.hue, 58 + p.life * 25);
          const z = p.size * (0.7 + p.life * 0.5);
          cx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
        }
        next.push(p);
      }
      parts = next;
      cx.globalAlpha = 1;
      // 가만히 있으면 자동 불꽃
      idle += dt;
      if (idle > 3.2) {
        idle = Math.random();
        launch(60 + Math.random() * (W - 120), 60 + Math.random() * H * 0.45, "random");
      }
    };
  },
  start(ctx) {
    ctx.board.classList.remove("dragHint");
    ctx.resetState();
    requestAnimationFrame(() => {
      ctx.fit();
      ctx.loop((dt) => ctx.frame(dt));
    });
    ctx.after(500, () => KP.voice.say("하늘을 콕 눌러 보세요! 아래에서 불꽃 모양도 고를 수 있어요."));
  },
});
