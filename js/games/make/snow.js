/* 눈사람 마을 — 눈밭을 문질러 눈덩이를 굴리고(굴릴수록 커지고 길이 남음), 올려 붙여 눈사람을 만들고, 꾸미면 살아남. 큰 단추 = 눈싸움·해님·춤
   - 틀리는 것 없음: 톡톡만 해도 진행(눈밭 톡 = 새 눈덩이, 눈덩이 톡 = 커짐/옆 눈덩이에 올라붙음, 꾸미기 톡 = 알맞은 눈사람에게 날아감)
   - 좌표: 세상 단위(눈덩이 반지름 30~88), 가운데 x=0, 땅은 hill(x)(위가 −). 화면 크기는 배율(V.K·V.z)만 바꿈 → 돌리거나 나갔다 와도 그대로
   - 눈사람 = 눈덩이 묶음(S: {x, b:[{r,dx,a}], d:{꾸미기}}). 눈덩이 하나도 '묶음 1개'
   - 큰 장면에서만 묶음을 풀어 낱개 물체(Q)로 바꾸고 작은 원 물리(손으로 짠 것 — 눈덩이 12개라 matter 를 부르지 않아도 됨)로 굴림
   - 그림: assets/snow/<이름>.webp 가 있으면 쓰고 없으면 코드로 그린 임시 그림 (주문서 tools/out/newgames4/phys/snow/order.md) */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/snow/";
  const MAXS = 4, MAXB = 12, RMIN = 30, RMAX = 88, R0 = 34; // 눈사람(묶음)·눈덩이 상한, 반지름
  const G = 1700;
  const DECO = ["eyes", "carrot", "hat", "beanie", "scarf", "twig", "mitten"];
  const NAME = { eyes: "단추 눈", carrot: "당근 코", hat: "모자", beanie: "털모자", scarf: "목도리", twig: "나뭇가지 팔", mitten: "장갑" };
  /** 그림팀 그림이 assets/snow/ 에 들어오면 여기에 이름을 적음(없는 파일을 부르면 오류가 찍히므로 있는 것만). 쓸 수 있는 이름: bg ball coal carrot hat beanie scarf twig mitten sun */
  const ART = ["bg", "ball", "coal", "carrot", "hat", "beanie", "scarf", "twig", "mitten", "sun"];
  const TINT = ["#d9483a", "#4f8ebf", "#769e2f", "#f2c035", "#9566bd", "#ee8585"]; // 목도리·털모자·장갑·모자 띠
  const FR = ["bear", "cat", "rabbit"], POSES = ["stand", "happy", "wave"];
  const ACTS = ["fight", "sun", "dance"];
  const hill = (x) => -52 * Math.exp(-(x * x) / 259200); // 가운데가 살짝 솟은 언덕
  const slope = (x) => (hill(x + 1) - hill(x - 1)) / 2;
  const ease = (t) => t * t * (3 - 2 * t);

  /* ---------- 그림 파일 (없으면 임시 그림) ---------- */
  const IMG = {};
  let artWait = null;
  function loadArt() {
    if (artWait) return artWait;
    const one = (n, src, opt) => new Promise((res) => {
      if (IMG[n]) return res();
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => { if (!opt) artWait = null; res(); };
      im.src = src;
    });
    artWait = Promise.all([
      ...ART.map((n) => one(n, DIR + n + ".webp", true)),
      one("sun0", "assets/clay/sun.webp"),
      ...FR.flatMap((f) => POSES.map((p) => one(f + "-" + p, "assets/clay/pose/" + f + "-" + p + ".webp"))),
    ]);
    return artWait;
  }

  /* ---------- 임시 그림: 꾸미기 (100 칸 기준, 붙는 자리 = 0,0) ---------- */
  const lg = (q, x0, y0, x1, y1, ...c) => { const l = q.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
  const rg = (q, x, y, r0, r1, ...c) => { const l = q.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t) => { const b = hex(h), to = t > 0 ? [255, 250, 235] : [70, 35, 60], k = Math.abs(t); return "rgb(" + b.map((v, i) => Math.round(v + (to[i] - v) * k)).join(",") + ")"; };
  const rr = (q, x, y, w, h, r) => { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); };
  const DRAW = {
    coal(q) { // 가운데
      q.fillStyle = rg(q, -4, -5, 2, 19, "#6a6478", "#3a3644", "#232029");
      q.beginPath();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, r = 15 + (i % 3 === 1 ? 2.2 : i % 3 === 2 ? -1.4 : 0); q.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      q.closePath(); q.fill();
      q.fillStyle = "rgba(255,255,255,.75)"; q.beginPath(); q.ellipse(-5, -6, 4, 3, -0.6, 0, 7); q.fill();
    },
    carrot(q) { // 굵은 쪽이 0,0, 오른쪽으로 뾰족
      q.fillStyle = lg(q, 0, -16, 0, 16, "#ffb659", "#f58a2c", "#d9611a");
      q.beginPath(); q.moveTo(0, -15); q.quadraticCurveTo(48, -11, 80, 0); q.quadraticCurveTo(48, 11, 0, 15); q.quadraticCurveTo(-9, 0, 0, -15); q.fill();
      q.strokeStyle = "rgba(150,62,8,.4)"; q.lineWidth = 2.2; q.lineCap = "round";
      [[16, 11], [34, 8], [52, 5]].forEach(([x, h]) => { q.beginPath(); q.moveTo(x, -h * 0.2); q.quadraticCurveTo(x + 3, h * 0.4, x - 1, h); q.stroke(); });
      q.strokeStyle = "rgba(255,244,214,.55)"; q.lineWidth = 3; q.beginPath(); q.moveTo(6, -9); q.quadraticCurveTo(38, -8, 62, -3); q.stroke();
    },
    hat(q, c) { // 챙 가운데 아래가 0,0
      q.fillStyle = lg(q, -46, 0, 46, 0, "#5b5670", "#3b3749", "#27242f");
      q.beginPath(); q.ellipse(0, -5, 47, 11, 0, 0, 7); q.fill();
      q.beginPath(); q.moveTo(-29, -8); q.lineTo(-31, -60); q.quadraticCurveTo(0, -72, 31, -60); q.lineTo(29, -8); q.quadraticCurveTo(0, 2, -29, -8); q.fill();
      q.fillStyle = lg(q, -30, 0, 30, 0, mix(TINT[c], 0.25), TINT[c], mix(TINT[c], -0.3));
      q.beginPath(); q.moveTo(-29.5, -24); q.quadraticCurveTo(0, -14, 29.5, -24); q.lineTo(29, -10); q.quadraticCurveTo(0, 0, -29, -10); q.closePath(); q.fill();
      q.fillStyle = "rgba(255,255,255,.14)"; q.beginPath(); q.ellipse(-2, -62, 27, 6.5, 0, 0, 7); q.fill();
      q.strokeStyle = "rgba(255,255,255,.2)"; q.lineWidth = 3; q.lineCap = "round"; q.beginPath(); q.moveTo(-23, -54); q.lineTo(-22, -30); q.stroke();
    },
    beanie(q, c) {
      q.fillStyle = rg(q, -10, -40, 4, 52, mix(TINT[c], 0.3), TINT[c], mix(TINT[c], -0.28));
      q.beginPath(); q.moveTo(-36, -12); q.bezierCurveTo(-38, -62, 38, -62, 36, -12); q.closePath(); q.fill();
      q.strokeStyle = mix(TINT[c], -0.2); q.lineWidth = 2; q.globalAlpha = 0.5;
      [-18, 0, 18].forEach((x) => { q.beginPath(); q.moveTo(x, -14); q.quadraticCurveTo(x * 0.8, -40, x * 0.3, -50); q.stroke(); });
      q.globalAlpha = 1;
      q.fillStyle = lg(q, 0, -20, 0, 2, "#fffaf0", "#eadfce"); rr(q, -40, -19, 80, 20, 9); q.fill();
      q.strokeStyle = "rgba(160,140,115,.35)"; q.lineWidth = 1.6;
      for (let x = -30; x <= 30; x += 10) { q.beginPath(); q.moveTo(x, -16); q.lineTo(x, -3); q.stroke(); }
      q.fillStyle = rg(q, -3, -62, 1, 14, "#ffffff", "#f1e7d8", "#d9cbb6"); q.beginPath(); q.arc(0, -58, 12, 0, 7); q.fill();
    },
    scarf(q, c) { // 목 가운데가 0,0, 반폭 40
      const col = TINT[c];
      q.fillStyle = lg(q, 0, 0, 30, 0, col, mix(col, -0.25));
      q.save(); q.translate(20, 6); q.rotate(-0.12); rr(q, -10, 0, 21, 46, 6); q.fill();
      q.strokeStyle = mix(col, 0.45); q.lineWidth = 4; q.beginPath(); q.moveTo(-9, 30); q.lineTo(10, 30); q.stroke();
      q.strokeStyle = mix(col, -0.2); q.lineWidth = 2; for (let x = -6; x <= 7; x += 4.3) { q.beginPath(); q.moveTo(x, 44); q.lineTo(x, 52); q.stroke(); }
      q.restore();
      q.lineCap = "round"; q.lineWidth = 19; q.strokeStyle = lg(q, -40, 0, 40, 10, mix(col, 0.22), col, mix(col, -0.25));
      q.beginPath(); q.moveTo(-40, -5); q.quadraticCurveTo(0, 15, 40, -5); q.stroke();
      q.lineWidth = 3; q.strokeStyle = mix(col, 0.45);
      [-22, 0, 22].forEach((x) => { q.beginPath(); q.moveTo(x - 2, -3 + (20 - Math.abs(x)) * 0.25); q.lineTo(x + 2, 11 + (20 - Math.abs(x)) * 0.2); q.stroke(); });
    },
    twig(q) { // 몸에 꽂는 쪽이 0,0, 오른쪽 위로
      q.lineCap = "round"; q.lineJoin = "round";
      const path = () => { q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(40, -2, 80, -16); q.moveTo(50, -6); q.lineTo(68, -32); q.moveTo(60, -9); q.lineTo(84, 3); };
      q.strokeStyle = "#5f3b22"; q.lineWidth = 9; path(); q.stroke();
      q.save(); q.translate(-0.8, -1.4); q.strokeStyle = "#9a6a42"; q.lineWidth = 5; path(); q.stroke(); q.restore();
    },
    mitten(q, c) { // 가운데
      const col = TINT[c];
      q.fillStyle = rg(q, -6, -10, 2, 30, mix(col, 0.3), col, mix(col, -0.28));
      q.save(); q.translate(-16, 1); q.rotate(-0.55); q.beginPath(); q.ellipse(0, 0, 8, 13, 0, 0, 7); q.fill(); q.restore();
      q.beginPath(); q.ellipse(0, -5, 17, 21, 0, 0, 7); q.fill();
      q.fillStyle = lg(q, 0, 12, 0, 26, "#fffaf0", "#e6dac8"); rr(q, -16, 12, 32, 13, 6); q.fill();
    },
  };
  /** 꾸미기 그림 굽기(칸에 딱 맞게, 1.5배 — 큰 빈 칸을 줄여 그리면 느린 기기에서 무거움). 그림 파일이 오면 같은 칸에 그 그림을 놓음. 칸 = [왼쪽, 위, 폭, 높이], 0,0 = 붙는 자리 */
  const BOX = { coal: [-17, -17, 34, 34], carrot: [-18, -20, 107, 39.5], hat: [-49, -73, 98, 81], beanie: [-48.5, -83, 97, 86.6], scarf: [-49, -10, 102, 78], twig: [-3, -31, 92, 44.2], mitten: [-28, -28, 48, 56] };
  const hasCol = (k) => k === "beanie" || k === "scarf" || k === "mitten" || k === "hat";
  const SPR = {};
  function spr(k, c) {
    const id = k + (hasCol(k) ? c || 0 : "");
    if (SPR[id]) return SPR[id];
    const cv = document.createElement("canvas"), im = IMG[k], b = BOX[k];
    cv.width = Math.ceil(b[2] * 1.5); cv.height = Math.ceil(b[3] * 1.5);
    const q = cv.getContext("2d");
    q.scale(1.5, 1.5); q.translate(-b[0], -b[1]);
    if (im) {
      q.drawImage(im, b[0], b[1], b[2], b[3]);
      if (hasCol(k) && k !== "hat") { // 크림색 점토 그림에 색을 곱함
        q.globalCompositeOperation = "multiply"; q.fillStyle = TINT[c || 0]; q.fillRect(b[0], b[1], b[2], b[3]);
        q.globalCompositeOperation = "destination-in"; q.drawImage(im, b[0], b[1], b[2], b[3]);
      }
    } else DRAW[k](q, c || 0);
    return (SPR[id] = cv);
  }

  KP.game({
    id: "snow",
    icon: "⛄",
    badge: "NEW",
    name: "눈사람 마을",
    cat: "make",
    art: "clay",
    bubble: false,
    setup(ctx) {
      KP.css("snow", `
        .snw{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#bfdcf0;touch-action:none;user-select:none;-webkit-user-select:none}
        .snw>canvas{position:absolute;inset:0;width:100%;height:100%}
        .snwAn{position:absolute;width:70px;height:70px;pointer-events:none}
        .snwBtn{position:absolute;border:0;padding:0;cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s,opacity .25s;touch-action:manipulation;
          background:radial-gradient(circle at 35% 25%,var(--h),var(--m) 60%,var(--d));box-shadow:inset 0 3px 4px rgba(255,255,255,.6),inset 0 -6px 8px rgba(0,0,0,.14),0 5px 8px rgba(40,70,110,.35)}
        .snwBtn:active{transform:scale(.9)}
        .snwBtn canvas,.snwBtn img{width:78%;height:78%;pointer-events:none}
        .snwBtn.off{opacity:0;pointer-events:none}
        .snwGo{--h:#ffe2a0;--m:#ffa53d;--d:#ee7425;width:var(--b);height:var(--b);right:10px;bottom:10px}
        .snwGo.ready{animation:snwP 1.6s ease-in-out infinite}
        .snwGo.ready:active{animation:none;transform:scale(.9)}
        @keyframes snwP{0%,60%,100%{transform:none}70%{transform:scale(1.1) rotate(-4deg)}80%{transform:scale(1.02) rotate(4deg)}90%{transform:scale(1.06)}}
        .snwCam{--h:#ffffff;--m:#e6f0fb;--d:#b9cde6;width:54px;height:54px;right:10px;top:10px}
        .snwEnd{position:absolute;left:0;right:0;bottom:12px;display:flex;justify-content:center;gap:clamp(12px,4vw,34px);pointer-events:none;opacity:0;visibility:hidden;transform:translateY(30px);transition:opacity .3s,transform .3s,visibility 0s .3s}
        .snwEnd.on{opacity:1;visibility:visible;transform:none;transition:opacity .3s,transform .3s}
        .snwEnd.on .snwBtn:not(.off){pointer-events:auto}
        .snwEnd .snwBtn{position:relative;width:var(--e);height:var(--e)}
        .snwEnd .snwBtn.off{display:none}
        .snwRe{--h:#dff5c8;--m:#9fd46c;--d:#6fae3f}
        .snwNew{--h:#e3f1ff;--m:#8fc4f2;--d:#5a98d6}
        .snwPic{--h:#fff0c8;--m:#ffcb5c;--d:#eda52c}
        .snwRe.pulse{animation:snwP 1.6s ease-in-out infinite}
        .snwFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:snwF .42s ease-out forwards}
        @keyframes snwF{from{opacity:.9}to{opacity:0}}
        .snwPol{position:absolute;left:50%;top:44%;width:min(46%,300px);border:7px solid #fff;border-bottom-width:20px;border-radius:6px;box-shadow:0 8px 18px rgba(30,50,90,.4);pointer-events:none;transform:translate(-50%,-50%) rotate(-4deg);animation:snwPo 1.7s ease-in forwards}
        @keyframes snwPo{0%{transform:translate(-50%,-50%) scale(.6) rotate(-10deg);opacity:0}14%{transform:translate(-50%,-50%) scale(1.04) rotate(-4deg);opacity:1}62%{transform:translate(-50%,-50%) scale(1) rotate(-4deg);opacity:1}100%{transform:translate(-50%,-190%) scale(.2) rotate(8deg);opacity:0}}
      `);
      const host = U.el("div", "snw"), cv = document.createElement("canvas"), an = U.el("div", "snwAn");
      const goB = U.btn("", "snwBtn snwGo"), camB = U.btn(KP.ui("camera", "📸"), "snwBtn snwCam");
      const endBox = U.el("div", "snwEnd"), reB = U.btn("", "snwBtn snwRe pulse"), newB = U.btn("", "snwBtn snwNew"), picB = U.btn(KP.ui("camera", "📸"), "snwBtn snwPic");
      goB.setAttribute("aria-label", "큰 장면 보기");
      camB.setAttribute("aria-label", "사진 찍기"); picB.setAttribute("aria-label", "사진 찍기");
      reB.setAttribute("aria-label", "다시 세우기"); newB.setAttribute("aria-label", "새로 하기");
      endBox.append(reB, newB, picB);
      host.append(cv, an, camB, goB, endBox);
      ctx.body.appendChild(host);
      const g0 = cv.getContext("2d");
      let g = g0;

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, d: 1, K: 1, z: 1, zt: 1, cx: 0, gy: 0, XR: 500, lim: 400, port: false, sz: 70, trayH: 90, go: 90, slots: [], planks: [], fh: 150 };
      const cam = { z: 1, zt: 1, x: 0, xt: 0, y: 0, yt: 0 }; // 큰 장면: 꾸미기 줄이 사라진 만큼 땅을 내리고 다가감
      let S = [], Q = [], remains = [], trails = [], shots = [], parts = [], flakes = [], seq = [];
      let state = "off", act = 0, round = 0, scene = "", nid = 1, D = null, demo = null, snap = null, shot = null;
      let T = 0, clock = 0, slow = 1, slowT = 0, shake = 0, trayOff = 0, trayT = 0, fps = 60, dq = 0, bad = 0, flakeN = 70, flakeA = 1, snowing = true;
      let lastTouch = 0, lastTalk = -99, talked = "", lastDraw = 0, nextDemo = 0, crunchAcc = 0, crunchAt = 0, dirty = false, saving = false, saidHi = 0, burstDone = false, melting = false, rumbleT = 0, warm = 0;
      const ptr = { x: 0, y: 0, t: -9 };
      const sun = { on: false, t: 0 };
      const F = FR.map((sp, i) => ({ sp, i, x: 0, home: 0, pose: "stand", pt: 0, tx: 0, hop: 0, hv: 0, walk: 0, show: true }));
      const tray = DECO.map((k) => ({ k, press: -9, c: 0 }));
      const clouds = [{ x: 0.2, y: 0.1, v: 0.006, s: 1 }, { x: 0.72, y: 0.2, v: 0.004, s: 0.7 }];
      const kk = () => V.K * V.z * cam.z, OPT = {};
      let FC = {}, trayC = null, sunC = null, bgS = null, lowFx = false, lag = 0;
      let shx = 0, shy = 0;
      const X = (x) => V.cx + shx + (x - cam.x) * kk(), Y = (y) => V.gy + cam.y + shy + y * kk();
      const iX = (px) => (px - V.cx) / kk() + cam.x, iY = (py) => (py - V.gy - cam.y) / kk();
      const clampX = (x) => U.clamp(x, -V.lim, V.lim);
      const nBalls = () => S.reduce((n, s) => n + s.b.length, 0);
      const men = () => S.filter((s) => s.b.length >= 2);
      const at = (t, fn) => seq.push({ t: clock + t, fn });

      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        if (t === talked && T - lastTalk < 2.5) return;
        lastTalk = T; talked = t;
        ctx.tell(t);
      }
      /** 앞말이 끝나길 잠깐 기다렸다 말함 (말이 서로 자르지 않게) */
      function talkNext(t, wait) {
        if (wait > 0 && KP.voice.busy()) at(0.1, () => talkNext(t, wait - 0.1));
        else talk(t, true);
      }

      /* ================= 소리 ================= */
      const snd = {
        /** 뽀드득: 굴리는 빠르기(v 0..1)에 맞춰 높이·세기가 달라짐 */
        crunch(v) {
          A.noise({ dur: 0.07, vol: 0.05 + v * 0.07, bp: 1500 + v * 1300, bpTo: 900 + v * 500, q: 2.2 });
          A.tone(300 + v * 260 + Math.random() * 60, { to: 210 + v * 120, dur: 0.05, vol: 0.022 + v * 0.02, type: "triangle" });
        },
        pat() { A.noise({ dur: 0.05, vol: 0.09, lp: 900 }); A.tone(240, { to: 150, dur: 0.06, vol: 0.07 }); },
        /** 폭: 눈덩이가 붙음 */
        pok(r = 50) {
          A.tone(230 - r, { to: 70, dur: 0.14, vol: 0.3 });
          A.noise({ dur: 0.09, vol: 0.16, lp: 700 });
          A.noise({ dur: 0.05, vol: 0.06, bp: 2200, q: 1.5, when: 0.02 });
        },
        grow(r) { A.tone(260 + (RMAX - r) * 5, { to: 520 + (RMAX - r) * 6, dur: 0.11, vol: 0.14, type: "triangle" }); A.noise({ dur: 0.05, vol: 0.06, bp: 2000, q: 2 }); },
        thud(v) { A.tone(120, { to: 55, dur: 0.1, vol: Math.min(0.26, 0.08 + v * 0.0003) }); A.noise({ dur: 0.06, vol: Math.min(0.12, v * 0.0002), lp: 600 }); },
        splat() { A.noise({ dur: 0.09, vol: 0.15, bp: 1200, bpTo: 500, q: 0.9 }); A.tone(190, { to: 90, dur: 0.07, vol: 0.14 }); },
        crash() {
          A.kick({ vol: 0.75 }); A.noise({ dur: 0.6, vol: 0.2, lp: 1500 }); A.noise({ dur: 0.3, vol: 0.1, bp: 2400, bpTo: 600, q: 0.7 });
          for (let i = 0; i < 7; i++) A.note(U.pick([262, 330, 392, 523, 659]), { inst: "marimba", dur: 0.2, vol: 0.12, when: 0.06 + i * 0.07 });
        },
        giggle(p = 1, when = 0) {
          for (let i = 0; i < 6; i++) {
            const f = (560 + (i % 2) * 70 - i * 14) * p;
            A.tone(f, { to: f * 0.78, dur: 0.085, vol: 0.08, type: "triangle", when: when + i * 0.105 });
          }
        },
        plop() { A.tone(760, { to: 280, dur: 0.1, vol: 0.16 }); A.tone(300, { to: 620, dur: 0.08, vol: 0.1, when: 0.09 }); },
        drip() { A.tone(U.randf(900, 1500), { to: 500, dur: 0.05, vol: 0.035 }); },
      };

      /* ================= 굽는 그림 ================= */
      const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
      let ballC = null, shadeC = null, cloudC = null, grainP = null, bgC = null, shadowC = null;
      function bake() {
        // 눈덩이 바탕(굴리면 돌아감): 손으로 뭉친 울퉁불퉁
        ballC = canvas(256, 256);
        let q = ballC.getContext("2d");
        q.beginPath(); q.arc(128, 128, 126, 0, 7); q.clip();
        if (IMG.ball) q.drawImage(IMG.ball, 0, 0, 256, 256);
        else {
          q.fillStyle = "#f7f9fd"; q.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 46; i++) {
            const a = U.randf(0, 6.283), d = Math.sqrt(Math.random()) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = U.randf(9, 30), dk = i % 2;
            q.fillStyle = rg(q, x, y, 0, r, dk ? "rgba(140,168,210,.30)" : "rgba(255,255,255,.95)", dk ? "rgba(140,168,210,0)" : "rgba(255,255,255,0)");
            q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();
          }
          q.lineCap = "round";
          for (let i = 0; i < 26; i++) { // 손자국
            const a = U.randf(0, 6.283), d = Math.sqrt(Math.random()) * 105, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = U.randf(8, 26), b = U.randf(0, 3.14);
            q.strokeStyle = i % 2 ? "rgba(120,150,195,.22)" : "rgba(255,255,255,.8)"; q.lineWidth = U.randf(1.5, 4);
            q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(b) * l * 0.5 + 3, y + Math.sin(b) * l * 0.5 - 3, x + Math.cos(b) * l, y + Math.sin(b) * l); q.stroke();
          }
        }
        // 빛(돌지 않음): 왼쪽 위 밝게, 오른쪽 아래 푸른 그늘
        shadeC = canvas(256, 256);
        q = shadeC.getContext("2d");
        q.beginPath(); q.arc(128, 128, 123, 0, 7); q.clip();
        q.fillStyle = lg(q, 60, 40, 210, 230, "rgba(105,140,195,0)", "rgba(105,140,195,0)", "rgba(96,130,188,.22)", "rgba(80,112,172,.5)"); q.fillRect(0, 0, 256, 256);
        q.fillStyle = rg(q, 128, 128, 86, 126, "rgba(90,120,175,0)", "rgba(90,120,175,.26)"); q.fillRect(0, 0, 256, 256);
        q.fillStyle = rg(q, 86, 74, 4, 92, "rgba(255,255,255,.9)", "rgba(255,255,255,.3)", "rgba(255,255,255,0)"); q.fillRect(0, 0, 256, 256);
        q.fillStyle = rg(q, 184, 206, 2, 46, "rgba(230,242,255,.4)", "rgba(230,242,255,0)"); q.fillRect(0, 0, 256, 256); // 눈밭에서 되비친 빛
        shadowC = canvas(128, 48);
        q = shadowC.getContext("2d"); q.scale(1, 0.375);
        q.fillStyle = rg(q, 64, 64, 6, 64, "rgba(62,92,150,.5)", "rgba(62,92,150,.28)", "rgba(62,92,150,0)"); q.fillRect(0, 0, 128, 128);
        cloudC = canvas(300, 130);
        q = cloudC.getContext("2d");
        [[70, 84, 44], [128, 62, 56], [196, 78, 48], [245, 96, 30], [150, 96, 44], [96, 98, 36]].forEach(([x, y, r]) => {
          q.fillStyle = rg(q, x - r * 0.3, y - r * 0.4, r * 0.1, r * 1.1, "#ffffff", "#f3f8fd", "#d5e3f2"); q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();
        });
        const gc = canvas(180, 120);
        q = gc.getContext("2d"); q.lineCap = "round";
        for (let i = 0; i < 70; i++) {
          const x = U.randf(0, 180), y = U.randf(0, 120), l = U.randf(8, 34), a = -0.2 + U.randf(-0.4, 0.4), dk = i % 2;
          q.strokeStyle = dk ? "rgba(120,155,205," + U.randf(0.05, 0.14) + ")" : "rgba(255,255,255," + U.randf(0.25, 0.6) + ")"; q.lineWidth = U.randf(1, 3.4);
          q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke();
        }
        grainP = g.createPattern(gc, "repeat");
      }
      /** 배경(하늘·먼 언덕·마을)을 한 장으로 — 그림 파일이 있으면 그것, 없으면 임시 그림 */
      function bakeBg() {
        const W = V.W, H = V.H, d = V.d, K = V.K, gy = V.gy;
        bgC = canvas(W * d, H * d);
        const q = bgC.getContext("2d"); q.scale(d, d);
        const im = IMG.bg;
        if (im) { // 그림의 눈밭 선(위에서 62%)을 땅 높이에 맞춰 덮음
          const s = Math.max(W / im.width, gy / (im.height * 0.62), (H - gy) / (im.height * 0.38));
          q.drawImage(im, W / 2 - (im.width * s) / 2, gy - im.height * 0.62 * s, im.width * s, im.height * s);
          return;
        }
        q.fillStyle = lg(q, 0, 0, 0, gy, "#6aa3d8", "#9cc6e8", "#dcecf7"); q.fillRect(0, 0, W, H);
        q.fillStyle = rg(q, W * 0.1, H * 0.04, 10, Math.max(W, H) * 0.5, "rgba(255,246,208,.75)", "rgba(255,246,208,.2)", "rgba(255,246,208,0)"); q.fillRect(0, 0, W, H);
        const ridge = (y0, amp, f, ph, c0, c1) => {
          q.beginPath(); q.moveTo(-10, H);
          for (let x = -10; x <= W + 10; x += 12) q.lineTo(x, y0 - amp * (Math.sin((x / K) * f + ph) * 0.6 + Math.sin((x / K) * f * 2.3 + ph * 2) * 0.4));
          q.lineTo(W + 10, H); q.closePath(); q.fillStyle = lg(q, 0, y0 - amp, 0, y0 + 90 * K, c0, c1); q.fill();
        };
        ridge(gy - 150 * K, 44 * K, 0.0052, 1.2, "#c3d8ee", "#d9e8f5");
        const tree = (x, y, h) => {
          q.fillStyle = "#7a5a3c"; q.fillRect(x - h * 0.04, y - h * 0.12, h * 0.08, h * 0.14);
          for (let i = 0; i < 3; i++) {
            const w = h * (0.46 - i * 0.1), t = y - h * (0.36 + i * 0.26), b = y - h * (0.08 + i * 0.22);
            q.fillStyle = lg(q, x - w, 0, x + w, 0, "#7fae78", "#5d9166", "#3f7458");
            q.beginPath(); q.moveTo(x - w, b); q.quadraticCurveTo(x - w * 0.3, (t + b) / 2, x, t); q.quadraticCurveTo(x + w * 0.3, (t + b) / 2, x + w, b); q.quadraticCurveTo(x, b + h * 0.05, x - w, b); q.fill();
            q.fillStyle = "#f6fafe"; // 눈 모자
            q.beginPath(); q.moveTo(x - w * 0.5, t + (b - t) * 0.55); q.quadraticCurveTo(x - w * 0.2, (t + b) / 2 - h * 0.02, x, t - h * 0.012); q.quadraticCurveTo(x + w * 0.2, (t + b) / 2 - h * 0.02, x + w * 0.5, t + (b - t) * 0.55);
            q.quadraticCurveTo(x + w * 0.25, t + (b - t) * 0.42, x, t + (b - t) * 0.56); q.quadraticCurveTo(x - w * 0.25, t + (b - t) * 0.42, x - w * 0.5, t + (b - t) * 0.55); q.fill();
          }
        };
        const house = (x, y, w, col) => {
          const h = w * 0.7;
          q.fillStyle = "#b98a66"; q.fillRect(x + w * 0.2, y - h - w * 0.5, w * 0.14, w * 0.3); // 굴뚝
          q.fillStyle = lg(q, x - w / 2, 0, x + w / 2, 0, mix(col, 0.22), col, mix(col, -0.22)); rr(q, x - w / 2, y - h, w, h, w * 0.08); q.fill();
          q.fillStyle = mix(col, -0.3); q.beginPath(); q.moveTo(x - w * 0.62, y - h + 3); q.lineTo(x, y - h - w * 0.5); q.lineTo(x + w * 0.62, y - h + 3); q.closePath(); q.fill();
          q.strokeStyle = "#f8fbff"; q.lineWidth = w * 0.17; q.lineCap = q.lineJoin = "round"; // 지붕 눈
          q.beginPath(); q.moveTo(x - w * 0.6, y - h); q.lineTo(x, y - h - w * 0.5); q.lineTo(x + w * 0.6, y - h); q.stroke();
          q.fillStyle = "#f8fbff"; q.beginPath(); q.ellipse(x + w * 0.27, y - h - w * 0.5, w * 0.1, w * 0.05, 0, 0, 7); q.fill();
          q.fillStyle = rg(q, x - w * 0.2, y - h * 0.55, 1, w * 0.34, "rgba(255,236,160,.7)", "rgba(255,236,160,0)"); q.fillRect(x - w * 0.6, y - h, w * 0.8, h);
          q.fillStyle = "#ffe9a3"; rr(q, x - w * 0.32, y - h * 0.72, w * 0.24, w * 0.24, w * 0.05); q.fill(); // 창문 불빛
          q.fillStyle = "#8a5a3a"; rr(q, x + w * 0.08, y - h * 0.62, w * 0.22, h * 0.62, w * 0.06); q.fill();
        };
        tree(W * 0.06, gy - 118 * K, 120 * K); tree(W * 0.4, gy - 128 * K, 96 * K); tree(W * 0.93, gy - 120 * K, 130 * K);
        ridge(gy - 62 * K, 30 * K, 0.0075, 4, "#e6f0f9", "#f2f7fc");
        house(W * 0.2, gy - 62 * K, 96 * K, "#d6695c"); house(W * 0.63, gy - 70 * K, 80 * K, "#e3b458"); house(W * 0.84, gy - 54 * K, 104 * K, "#6f9cc4");
        tree(W * 0.31, gy - 48 * K, 150 * K); tree(W * 0.52, gy - 56 * K, 112 * K); tree(W * 0.73, gy - 44 * K, 136 * K); tree(W * 0.985, gy - 40 * K, 170 * K); tree(W * 0.02, gy - 36 * K, 180 * K);
        q.fillStyle = "rgba(214,235,247,.2)"; q.fillRect(0, 0, W, H); // 먼 곳은 한 단계 옅게
      }
      /** 단추 그림 */
      function icon(el, fn) {
        const c = canvas(132, 132), q = c.getContext("2d"), keep = g;
        g = q; q.translate(66, 66);
        try { fn(q); } finally { g = keep; }
        el.innerHTML = ""; el.appendChild(c);
      }
      const mini = (x, y, s, d) => { ballS(x, y + 20 * s, 26 * s, 0); ballS(x, y - 16 * s, 19 * s, 0); if (d) face(x, y - 16 * s, 19 * s, 0, d, {}); };
      function btnFace() {
        icon(goB, (q) => {
          const k = ACTS[act];
          if (k === "fight") {
            q.strokeStyle = "rgba(255,255,255,.9)"; q.lineWidth = 5; q.lineCap = "round";
            [[-50, 26, -24, 10], [-46, -4, -16, -14], [-30, 46, -6, 32]].forEach(([a, b, c, d]) => { q.beginPath(); q.moveTo(a, b); q.lineTo(c, d); q.stroke(); });
            ballS(22, -12, 34, 0.4); ballS(-12, 28, 17, 1); ballS(-26, -30, 13, 2);
          } else if (k === "sun") drawSun(0, 0, 44, 0.3, 1);
          else {
            q.save(); q.rotate(0.22); mini(-8, 6, 1.25, { eyes: 1, carrot: 1, hat: 1, hc: 0 }); q.restore();
            q.fillStyle = "#fff"; q.strokeStyle = "#fff"; q.lineWidth = 5; q.lineCap = "round";
            [[36, -30], [48, 8]].forEach(([x, y]) => { q.beginPath(); q.ellipse(x, y, 8, 6, -0.4, 0, 7); q.fill(); q.beginPath(); q.moveTo(x + 7, y - 1); q.lineTo(x + 7, y - 24); q.lineTo(x + 16, y - 18); q.stroke(); });
          }
        });
      }
      function endFaces() {
        icon(reB, (q) => {
          mini(-4, 4, 1.25, { eyes: 1, carrot: 1 });
          q.strokeStyle = "#fff"; q.lineWidth = 7; q.lineCap = "round"; q.beginPath(); q.arc(4, 0, 52, -1.3, 0.9); q.stroke();
          q.fillStyle = "#fff"; q.beginPath(); q.moveTo(18, -60); q.lineTo(4, -42); q.lineTo(26, -40); q.closePath(); q.fill();
        });
        icon(newB, (q) => {
          q.fillStyle = "#fff"; q.beginPath(); q.ellipse(0, 40, 56, 18, 0, 0, 7); q.fill();
          ballS(-6, 12, 30, 0.6);
          q.fillStyle = "#fff8c8";
          [[34, -30, 15], [-36, -34, 9]].forEach(([x, y, r]) => { q.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, rr2 = i % 2 ? r * 0.36 : r; q.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } q.fill(); });
        });
      }

      /* ================= 화면 맞추기 ================= */
      function layout() {
        const W = host.clientWidth, H = host.clientHeight;
        if (!W || !H) return;
        V.W = W; V.H = H; V.port = H > W * 1.1;
        V.d = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][dq]);
        cv.width = Math.round(W * V.d); cv.height = Math.round(H * V.d);
        const go = (V.go = V.port ? 84 : U.clamp(H * 0.2, 64, 108));
        const rows = V.port ? [[0, 1, 2, 3], [4, 5, 6]] : [[0, 1, 2, 3, 4, 5, 6]];
        const sz = (V.sz = V.port ? Math.min(80, (W - 28) / 4) : Math.min(U.clamp(H * 0.15, 50, 90), (W - go - 44) / 7));
        V.trayH = rows.length * (sz + 6) + 14;
        V.gy = H - V.trayH - (V.port ? 64 : U.clamp(H * 0.11, 30, 76));
        V.K = Math.min(W / 470, V.gy / (V.gy < 260 ? 330 : 400));
        V.cx = W / 2; V.XR = W / V.K / 2; V.lim = Math.max(60, V.XR - 62);
        V.fh = V.port ? 118 : 150;
        V.slots = []; V.planks = [];
        rows.forEach((row, r) => {
          const y = H - V.trayH + 7 + r * (sz + 6) + sz / 2, l = 10, rgt = r === rows.length - 1 ? W - go - 22 : W - 10, w = Math.min(rgt - l, row.length * (sz + 14)), x0 = l + (rgt - l - w) / 2;
          V.planks.push({ x: x0, y: y - sz / 2, w, h: sz });
          row.forEach((i, j) => (V.slots[i] = { x: x0 + ((j + 0.5) * w) / row.length, y }));
        });
        host.style.setProperty("--b", go + "px"); host.style.setProperty("--e", (V.port ? 76 : U.clamp(H * 0.2, 64, 96)) + "px");
        const e = Math.min(V.XR - 58, 470);
        F[0].home = -e; F[2].home = e; F[1].home = e - 125; F[1].show = !V.port && V.XR > 330;
        F.forEach((f) => { f.tx = f.home; if (!demo || demo.f !== f) f.x = f.home; });
        S.forEach((s) => (s.x = clampX(s.x)));
        if (!ballC) bake();
        FC = {}; trayC = null; bgS = null; sunC = null;
        bakeBg(); fit(true);
        if (flakes.length !== flakeN) seedFlakes();
      }
      function seedFlakes() {
        flakes = [...Array(flakeN)].map((_, i) => ({ x: Math.random(), y: Math.random(), v: U.randf(0.05, 0.13), r: U.randf(1.6, 4.4), ph: U.randf(0, 6.283), f: i % 3 === 0 }));
      }
      /** 키 큰 눈사람이 화면 위로 나가지 않게 살짝 물러남 */
      function fit(now) {
        let top = 330;
        S.forEach((s) => { if (D && D.s === s && s.b.length === 1 && s.lift > 0) return; const p = stackPos(s, true), t = p[p.length - 1]; top = Math.max(top, -(t.y - t.r) + (s.d.hat ? 62 : 22)); });
        V.zt = U.clamp((V.gy - 6) / (top * V.K), 0.55, 1);
        if (now) V.z = V.zt;
      }

      /* ================= 눈덩이·눈사람 ================= */
      const newStack = (x, r) => ({ id: nid++, x, b: [{ r, dx: 0, a: U.randf(0, 6.283) }], d: {}, sq: 0, sv: 0, lean: 0, lv: 0, leanT: 0, hop: 0, hv: 0, lift: 0, fv: 0, melt: 0, bl: T + U.randf(1, 4), wow: 0, arm: -9 });
      /** 눈덩이들의 세상 자리 (기울기·찌그러짐·들림 반영). 날아오는 중(an)은 그 중간 자리 */
      function stackPos(s, raw) {
        const out = [], m = s.melt, mr = 1 - 0.7 * m * m, base = hill(s.x) - (raw ? 0 : s.lift + s.hop);
        const sq = raw ? 1 : 1 - s.sq - (s.d.eyes ? Math.sin(T * 1.9 + s.id) * 0.012 : 0), cs = Math.cos(raw ? 0 : s.lean), sn = Math.sin(raw ? 0 : s.lean);
        let x = 0, y = 0;
        for (let i = 0; i < s.b.length; i++) {
          const b = s.b[i], r = b.r * mr;
          if (!i) y = -r * 0.9;
          else { const d = (s.b[i - 1].r * mr + r) * 0.78, dx = U.clamp(b.dx * mr, -d * 0.55, d * 0.55); x += dx; y -= Math.sqrt(d * d - dx * dx); }
          const ys = y * sq, o = { x: s.x + x * cs - ys * sn, y: base + x * sn + ys * cs, r, b, sc: 1 };
          if (b.an && !raw) {
            const t = U.clamp(b.an.t, 0, 1), e = ease(t);
            o.x = b.an.x + (o.x - b.an.x) * e; o.y = b.an.y + (o.y - b.an.y) * e - Math.sin(e * Math.PI) * b.an.arc; o.sc = b.an.s0 + (1 - b.an.s0) * e;
          }
          out.push(o);
        }
        return out;
      }
      function front(s) { const i = S.indexOf(s); if (i >= 0) { S.splice(i, 1); S.push(s); } }
      function cheer(n = 1) { F.forEach((f, i) => at(i * 0.08, () => { f.hv = 300 * n; f.pose = "happy"; f.pt = T + 0.9; })); }
      function puff(x, y, n, sp = 1, kind = "snow") {
        for (let i = 0; i < n && parts.length < 130; i++) {
          const a = U.randf(-3.0, -0.14), v = U.randf(90, 330) * sp;
          parts.push({ k: kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: kind === "snow" ? U.randf(4, 11) : U.randf(8, 13), t: 0, life: U.randf(0.45, 0.9), a: U.randf(0, 6.283) });
        }
      }
      function addBall(x, r = R0) {
        const s = newStack(clampX(x), r);
        s.sv = 4; S.push(s);
        puff(s.x, hill(s.x) - 6, 5, 0.6);
        A.sfx("pop"); snd.pat();
        return s;
      }
      const room = () => S.length < MAXS && nBalls() < MAXB;
      function full() { U.replay(goB, "bump"); A.sfx("boing"); S.forEach((s) => (s.hv = 220)); if (men().length) talk("와르르 해 볼까요?"); }
      function trail(x0, x1, r) {
        const w = r * 0.5, L = trails[trails.length - 1], a = Math.min(x0, x1), b = Math.max(x0, x1);
        if (L && L[3] === (D ? D.tid : 0) && a <= L[1] + 4 && b >= L[0] - 4) { L[0] = Math.min(L[0], a); L[1] = Math.max(L[1], b); L[2] = Math.max(L[2], w); }
        else { trails.push([a, b, w, D ? D.tid : 0]); if (trails.length > 28) trails.shift(); }
      }
      /** 굴리기: 굴릴수록 커지고, 길이 남고, 빠르기에 맞춰 뽀드득 */
      function roll(s, dx, dt) {
        const b = s.b[0];
        if (!dx) return;
        b.a += dx / b.r;
        if (b.r < RMAX) b.r = Math.min(RMAX, b.r + Math.abs(dx) * 0.085 * (1.25 - b.r / RMAX));
        trail(s.x - dx, s.x, b.r);
        crunchAcc += Math.abs(dx);
        if (crunchAcc > 15 && T - crunchAt > 0.045) {
          const v = U.clamp(crunchAcc / Math.max(0.03, T - crunchAt) / 900, 0, 1);
          crunchAcc = 0; crunchAt = T; snd.crunch(v);
          if (parts.length < 60) puff(s.x - Math.sign(dx) * b.r * 0.5, hill(s.x) - 4, 1, 0.35);
        }
      }
      /** 올려놓을 수 있는 눈사람: 가로로 가까우면(굴려 가도) 그 위에 올라탐 */
      function cand(s) {
        const r = s.b[0].r;
        let best = null, bd = 1e9;
        S.forEach((t) => {
          if (t === s || t.b.length >= 3 || t.lift > 0) return;
          const p = stackPos(t, true), tp = p[p.length - 1], dx = s.x - tp.x, lim2 = (tp.r + r) * 0.6;
          if (Math.abs(dx) < lim2 && Math.abs(dx) < bd) {
            const d = (tp.r + r) * 0.78, ddx = U.clamp(dx, -d * 0.55, d * 0.55);
            bd = Math.abs(dx); best = { t, dx: ddx, y: tp.y - Math.sqrt(d * d - ddx * ddx) };
          }
        });
        return best;
      }
      /** 폭! s(눈덩이 하나)를 t 위에 붙임. from 이 있으면 거기서 날아옴 */
      function attach(s, t, dx, from) {
        const b = s.b[0];
        S.splice(S.indexOf(s), 1);
        b.dx = dx;
        t.b.push(b);
        for (const k in s.d) if (s.d[k] && (!t.d[k] || k === "eyes" || k === "carrot" || k === "hat")) t.d[k] = s.d[k];
        const land = () => {
          if (!S.includes(t)) return;
          const p = stackPos(t, true), q = p[p.length - 1];
          t.sv = -5; t.lv += U.clamp(dx / 40, -1, 1) * 0.5;
          snd.pok(b.r); puff(q.x, q.y + q.r * 0.7, 7, 0.7);
          cheer(t.b.length === 3 ? 1.3 : 1);
          if (t.b.length === 2 && !demo) talk("우와!");
          fit();
        };
        if (from) { b.an = { x: from.x, y: from.y, t: 0, dur: 0.42, arc: 90, s0: 1, fn: land }; A.tone(300, { to: 700, dur: 0.2, vol: 0.1, type: "triangle" }); }
        else land();
        front(t); ready();
      }
      /** 톡: 혼자 있는 눈덩이는 커지고, 가까이 다른 눈덩이가 있으면 올라붙음. 눈사람은 통통 */
      function tapBall(s) {
        if (s.b.length === 1) {
          let t = null, bd = 270;
          S.forEach((o) => { if (o !== s && o.b.length < 3 && !o.lift && Math.abs(o.x - s.x) < bd) { bd = Math.abs(o.x - s.x); t = o; } });
          if (t) {
            let a = s, base = t;
            if (t.b.length === 1 && t.b[0].r < s.b[0].r * 0.85) { a = t; base = s; } // 작은 것이 큰 것 위로
            const from = stackPos(a, true)[0];
            return attach(a, base, U.clamp((a.x - base.x) * 0.08, -14, 14) + U.randf(-5, 5), from);
          }
          const b = s.b[0];
          if (b.r >= RMAX - 0.5) { s.hv = 300; A.sfx("boing"); return; }
          b.r = Math.min(RMAX, b.r + 9); s.sv = 5; snd.grow(b.r); puff(s.x, hill(s.x) - 4, 3, 0.5);
          fit();
          return;
        }
        s.hv = 330; s.sv = -3; s.wow = T + 0.5;
        s.b.forEach((b, i) => (b.r = Math.min(RMAX - i * 12, b.r * 1.035)));
        A.tone(330, { to: 620, dur: 0.14, vol: 0.14, type: "triangle" });
        if (s.d.eyes) snd.giggle(1 + (s.id % 3) * 0.12, 0.05);
        fit();
      }
      /** 꾸미기 붙이기 (같은 것을 또 주면 색·모양이 바뀜) */
      function deco(s, k) {
        const d = s.d, nextC = (v) => ((v || 0) % TINT.length) + 1;
        if (k === "eyes") { if (d.eyes) s.wow = T + 0.6; d.eyes = 1; s.bl = T + 0.5; }
        else if (k === "carrot") d.carrot = d.carrot ? (d.carrot % 2) + 1 : 1; // 한 번 더 = 코 방향 바꾸기
        else if (k === "hat" || k === "beanie") { const v = k === "hat" ? 1 : 2; d.hc = d.hat === v ? nextC(d.hc) : d.hc || 1 + U.rand(TINT.length); d.hat = v; }
        else if (k === "scarf") d.scarf = d.scarf ? nextC(d.scarf) : 1 + U.rand(TINT.length);
        else if (k === "twig") d.twig = d.twig ? (d.twig % 2) + 1 : 1; // 한 번 더 = 팔 올리기/내리기
        else if (k === "mitten") d.mitten = d.mitten ? nextC(d.mitten) : 1 + U.rand(TINT.length);
        s.sv = -3.5; s.hv = 200; s.arm = T;
        A.sfx("snap"); A.note(U.pick(["E5", "G5", "A5", "C6"]), { inst: "marimba", dur: 0.25, vol: 0.2 });
        const p = stackPos(s, true), tp = p[p.length - 1];
        puff(tp.x, tp.y, 4, 0.6, "star");
        if (k === "eyes" && T - saidHi > 6) { saidHi = T; snd.giggle(1.15, 0.15); talk("안녕!", true); cheer(); }
        front(s); fit(); ready(); save();
      }
      /** 꾸미기를 톡 하면: 그것이 없는 눈사람(큰 것 먼저)에게 날아감 */
      function autoDeco(i) {
        const k = DECO[i], has = (s) => !!s.d[k === "beanie" ? "hat" : k];
        const L = S.slice().sort((a, b) => b.b.length - a.b.length || a.id - b.id);
        const s = L.find((o) => !has(o)) || L[L.length - 1 - (tray[i].c++ % Math.max(1, L.length))];
        if (!s) { A.sfx("boing"); talk("눈을 콕 눌러요!", true); return; }
        const p = stackPos(s, true), tp = p[p.length - 1];
        shots.push({ deco: k, c: 0, x0: iX(V.slots[i].x), y0: iY(V.slots[i].y), x1: tp.x, y1: tp.y, t: 0, dur: 0.38, s, arc: 120 });
        A.sfx("whoosh");
      }
      function ready() { goB.classList.toggle("ready", men().some((s) => s.d.eyes)); }

      /* ================= 손가락 ================= */
      const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      function hit(px, py) {
        const pad = Math.max(0, 30 - R0 * kk()); // 작은 화면에서도 잡히게
        for (let i = S.length - 1; i >= 0; i--) {
          const p = stackPos(S[i]);
          for (let j = p.length - 1; j >= 0; j--) if (Math.hypot(px - X(p[j].x), py - Y(p[j].y)) < p[j].r * kk() + pad + 6) return { s: S[i], i: j, p: p[j] };
        }
        // 눈덩이 바로 밑 눈밭을 만져도 그 눈덩이를 잡음(아이는 눈덩이 밑을 문지름)
        for (let i = S.length - 1; i >= 0; i--) {
          const s = S[i], gy = Y(hill(s.x));
          if (!s.lift && py > gy - 8 && py < V.H - V.trayH + 4 && Math.abs(px - X(s.x)) < s.b[0].r * kk() + pad) return { s, i: 0, p: stackPos(s)[0] };
        }
        return null;
      }
      function trayHit(px, py) {
        if (trayOff > 0.2) return -1;
        let b = -1, bd = V.sz * 0.62;
        V.slots.forEach((s, i) => { const d = Math.hypot(px - s.x, py - s.y); if (d < bd) { bd = d; b = i; } });
        return b;
      }
      function down(e) {
        const [px, py] = pt(e);
        lastTouch = T; stopDemo();
        ptr.x = iX(px); ptr.y = iY(py); ptr.t = T;
        if (state === "scene" || state === "end") return tickle(px, py);
        if (state !== "build") return;
        if (D) { puff(iX(px), iY(py), 3, 0.5); return; }
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        const base = { id: e.pointerId, sx: px, sy: py, px, py, moved: false, tid: nid++ };
        const ti = trayHit(px, py);
        if (ti >= 0) { D = Object.assign(base, { kind: "deco", ti, k: DECO[ti] }); tray[ti].press = T; A.sfx("pick"); return; }
        const h = hit(px, py);
        if (h) {
          const s = h.s, n = s.b.length;
          D = Object.assign(base, { kind: n === 1 ? "ball" : h.i === n - 1 ? "top" : "move", s, gx: iX(px) - (n === 1 || h.i === n - 1 ? h.p.x : s.x), gy: iY(py) - h.p.y });
          front(s); s.sv = 2.2; snd.pat();
          return;
        }
        if (py > Y(hill(iX(px))) - 26 && py < V.H - V.trayH + 4) { // 눈밭 → 새 눈덩이 (그대로 문지르면 굴러감)
          if (!room()) return full();
          const s = addBall(iX(px));
          D = Object.assign(base, { kind: "ball", s, gx: 0, gy: 0, isNew: true, ground: true });
          ready(); save();
          return;
        }
        puff(iX(px), iY(py), 4, 0.45, "star"); A.sfx("tap2"); // 하늘을 톡: 눈가루
      }
      function move(e) {
        const [px, py] = pt(e);
        ptr.x = iX(px); ptr.y = iY(py); ptr.t = T;
        if (!D || e.pointerId !== D.id || state !== "build") return;
        lastTouch = T;
        const d = D;
        d.px = px; d.py = py;
        if (!d.moved) {
          if (Math.hypot(px - d.sx, py - d.sy) < 9) return;
          d.moved = true;
          if (d.kind === "top") { // 맨 위 눈덩이를 떼어 냄(얼굴 꾸미기는 머리를 따라감)
            const s = d.s, p = stackPos(s, true), tp = p[p.length - 1], b = s.b.pop(), ns = newStack(clampX(tp.x), b.r);
            ns.b[0] = b; b.dx = 0;
            ["eyes", "carrot", "hat", "hc"].forEach((k) => { if (s.d[k]) { ns.d[k] = s.d[k]; delete s.d[k]; } });
            ns.lift = hill(ns.x) - b.r * 0.9 - tp.y;
            S.push(ns); s.sv = 3;
            Object.assign(d, { kind: "ball", s: ns, gx: iX(px) - ns.x, gy: iY(py) - tp.y });
            A.sfx("pick"); ready();
          }
        }
        const s = d.s;
        if (d.kind === "ball") {
          const b = s.b[0], prev = s.x;
          s.x = clampX(iX(px) - d.gx);
          const base = hill(s.x) - b.r * 0.9, dead = b.r * 0.4 + 12 / kk();
          let lift = d.ground && py > Y(hill(s.x)) - b.r * 2.2 * kk() ? 0 : Math.max(0, base - (iY(py) - d.gy) - dead);
          if (lift > 0) d.ground = false; // 눈밭에서 문지르기 시작한 것은 위로 한참 들어야 들림
          const c = cand(s);
          d.c = c;
          if (c) lift = Math.max(lift, base - c.y);
          else if (lift === 0) roll(s, s.x - prev);
          s.lift = lift; s.fv = 0;
          fit();
        } else if (d.kind === "move") {
          const prev = s.x;
          s.x = clampX(iX(px) - d.gx);
          const dx = s.x - prev;
          s.lv += U.clamp(-dx * 0.01, -0.5, 0.5);
          trail(prev, s.x, s.b[0].r);
          crunchAcc += Math.abs(dx);
          if (crunchAcc > 22 && T - crunchAt > 0.06) { crunchAcc = 0; crunchAt = T; snd.crunch(0.25); }
        }
      }
      function up(e) {
        if (!D || e.pointerId !== D.id) return;
        const d = D;
        D = null;
        if (state !== "build") return;
        if (d.kind === "deco") {
          if (!d.moved) return autoDeco(d.ti);
          const wx = iX(d.px), wy = iY(d.py - V.sz * 0.5);
          let best = null, bd = 150;
          S.forEach((s) => stackPos(s, true).forEach((p) => { const dd = Math.hypot(wx - p.x, wy - p.y) - p.r; if (dd < bd) { bd = dd; best = s; } }));
          if (best) deco(best, d.k); else A.sfx("slide");
          return;
        }
        if (!d.moved) { if (!d.isNew) tapBall(d.s); save(); return; }
        if (d.kind === "ball" && S.includes(d.s)) {
          const s = d.s, c = cand(s);
          if (c) attach(s, c.t, c.dx, null);
          else if (s.lift <= 0) s.sv = 2;
        }
        fit(); ready(); save();
      }
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      function cancelDrag() { D = null; }
      /** 큰 장면 중에도 만지면 통통 */
      function tickle(px, py) {
        const wx = iX(px), wy = iY(py);
        const q = Q.find((o) => Math.hypot(wx - o.x, wy - o.y) < o.r + 26 / kk());
        if (q) { q.vy = -520; q.vx += U.randf(-160, 160); q.va += U.randf(-5, 5); q.rest = 0; A.tone(220, { to: 560, dur: 0.16, vol: 0.14, type: "triangle" }); if (q.face) snd.giggle(1.2, 0.05); }
        else { puff(wx, wy, 4, 0.5, "star"); A.sfx("tap2"); }
      }

      /* ================= 큰 장면 ================= */
      let pressAt = 0, backAt = 0;
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);
      const meant = (e) => !e.isTrusted || e.pointerType === "" || pressAt >= backAt;
      ctx.tap(goB, (e) => meant(e) && go());
      ctx.tap(camB, (e) => meant(e) && savePhoto());
      ctx.tap(picB, (e) => meant(e) && savePhoto());
      ctx.tap(reB, (e) => meant(e) && rebuild());
      ctx.tap(newB, (e) => meant(e) && fresh());
      function settle() {
        S.forEach((s) => { s.b.forEach((b) => { if (b.an) { const fn = b.an.fn; b.an = null; if (fn) fn(); } }); s.lift = s.hop = s.hv = s.fv = 0; s.lean = s.lv = s.leanT = 0; s.sq = s.sv = 0; });
        shots.filter((o) => o.deco).forEach((o) => S.includes(o.s) && deco(o.s, o.deco));
        shots = [];
      }
      function go() {
        if (state !== "build") return;
        lastTouch = T;
        if (!men().length) { // 아직 눈사람이 없음 → 다 같이 통통, 할 일을 알려 줌
          U.replay(goB, "bump"); A.sfx("boing"); S.forEach((s) => (s.hv = 260)); F.forEach((f) => (f.hv = 260));
          talk("눈을 콕콕 눌러 눈사람을 만들어요!", true);
          return;
        }
        cancelDrag(); stopDemo(); settle();
        save(true); snap = ser(); shot = photo();
        state = "scene"; scene = ACTS[act]; seq = []; clock = 0; burstDone = false; melting = false;
        ctx.hint(null);
        goB.classList.add("off"); goB.classList.remove("ready"); camB.classList.add("off");
        trayT = 1;
        const xs = S.map((s) => s.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
        cam.yt = Math.max(0, V.H * (V.port ? 0.8 : 0.86) - V.gy);
        cam.zt = Math.min(V.port ? 1.12 : 1.22, (V.gy + cam.yt) / V.gy); cam.xt = U.clamp(mid * 0.5, -V.XR * 0.06, V.XR * 0.06);
        const half = V.XR / (V.zt * cam.zt); // 친구들도 화면 안쪽으로 다가옴
        F.forEach((f, i) => (f.tx = U.clamp(f.home, cam.xt - half + 70, cam.xt + half - (i === 1 ? 190 : 70))));
        ({ fight, sun: sunny, dance })[scene]();
      }
      /** 묶음을 낱개 물체로 (fn 이 처음 빠르기를 정함) */
      function toBodies(fn) {
        S.forEach((s, si) => {
          const p = stackPos(s), n = p.length, d = s.d, tp = p[n - 1], ab = p[Math.max(0, n - 2)];
          const add = (q) => { Object.assign(q, { vx: 0, vy: 0, va: 0, rest: 0 }); fn(q, s); Q.push(q); };
          p.forEach((o, bi) => add({ t: "ball", uid: si + ":" + bi, x: o.x, y: o.y, r: o.r, a: o.b.a || 0, a0: o.b.a || 0, fa: s.lean - (o.b.a || 0), face: bi === n - 1 && (d.eyes || d.carrot) ? { eyes: d.eyes, carrot: d.carrot } : null }));
          if (d.hat) add({ t: d.hat === 1 ? "hat" : "beanie", c: (d.hc || 1) - 1, x: tp.x, y: tp.y - tp.r, r: 18, a: -0.14, sc: tp.r * 0.0135, oy: 16 });
          if (d.scarf && n > 1) add({ t: "scarf", c: d.scarf - 1, x: tp.x, y: tp.y + tp.r * 0.7, r: 12, a: 0, sc: tp.r * 0.02 });
          if (d.twig) [-1, 1].forEach((sg) => add({ t: "twig", x: ab.x + sg * ab.r, y: ab.y - ab.r * 0.2, r: 10, a: sg > 0 ? -0.3 : 0.3, sc: ab.r * 0.011, fx: sg, ox: -40 }));
          if (d.mitten) [-1, 1].forEach((sg) => add({ t: "mitten", c: d.mitten - 1, x: ab.x + sg * ab.r * 1.5, y: ab.y - ab.r * 0.5, r: 12, a: 0, sc: ab.r * 0.012, fx: sg }));
        });
        S = [];
      }
      /* ① 눈싸움: 친구들이 눈 뭉치를 팡팡 → 와르르 → 다 같이 웃음 */
      function fight() {
        talk("눈싸움이다!", true);
        const L = F.filter((f) => f.show);
        L.forEach((f, i) => at(0.1 + i * 0.12, () => { f.hv = 420; f.pose = "happy"; f.pt = T + 0.6; }));
        const toss = (f, big) => {
          if (!S.length) return;
          const s = U.pick(S), p = U.pick(stackPos(s));
          f.pose = "happy"; f.pt = T + 0.4; f.hv = 240;
          shots.push({ x0: f.x, y0: hill(f.x) - V.fh * 0.72, x1: p.x, y1: p.y, t: 0, dur: big ? 0.44 : 0.5, r: big ? 27 : 15, s, big, arc: big ? 150 : 110 });
          A.noise({ dur: 0.16, vol: 0.07, bp: 700, bpTo: 1900, q: 1 });
        };
        for (let i = 0; i < 8; i++) at(0.75 + i * 0.3, () => toss(L[i % L.length]));
        at(3.3, () => { L.forEach((f) => toss(f, true)); A.sfx("whoosh"); });
        at(5.5, () => { F.forEach((f, i) => { f.hv = 380; f.pose = "happy"; f.pt = T + 2; snd.giggle(0.9 + i * 0.16, i * 0.18); }); talkNext("하하, 웃기다!", 1.2); });
        at(7.6, finish);
      }
      function burst(x, y) {
        if (burstDone) return;
        burstDone = true;
        slow = 0.2; slowT = 0.75; shake = 9;
        snd.crash();
        toBodies((q) => {
          const dx = q.x - x, dy = q.y - y, l = Math.hypot(dx, dy) || 1, f = U.randf(380, 760);
          q.vx = (dx / l) * f + U.randf(-240, 240); q.vy = -Math.abs((dy / l) * f) - U.randf(280, 620); q.va = U.randf(-10, 10);
          if (q.t === "ball") for (let i = 0; i < 3; i++) puff(q.x, q.y, 2, 1.2);
        });
        F.forEach((f, i) => at(0.3 + i * 0.1, () => { f.hv = 460; f.pose = "happy"; f.pt = T + 3; }));
      }
      /* ② 해님: 해가 떠서 스르르 녹고, 물웅덩이와 당근·모자만 남음 */
      function sunny() {
        talk("해님이 반짝!", true);
        sun.on = true; snowing = false;
        A.sfx("sparkle");
        [0, 0.25, 0.5].forEach((t, i) => A.note(["C5", "E5", "G5"][i], { inst: "bell", dur: 0.6, vol: 0.14, when: 0.4 + t }));
        at(1.5, () => { melting = true; S.forEach((s) => (s.wow = T + 9)); A.sfx("water"); talkNext("스르르 녹아요!", 1); });
        at(7.3, () => { F.forEach((f, i) => { f.hv = 400; f.pose = "happy"; f.pt = T + 1.6; snd.giggle(0.9 + i * 0.16, i * 0.18); }); remains.filter((o) => o.k === "puddle").forEach((o) => puff(o.x, hill(o.x), 5, 0.6, "drop")); A.sfx("water"); talkNext("하하, 웃기다!", 1.2); });
        at(9.2, finish);
      }
      function melted(s) {
        const p = stackPos(s), tp = p[p.length - 1], d = s.d, gx = s.x, gyy = hill(gx);
        const drop = (k, c, x, y, tx, rot, sc, oy = 0) => remains.push({ k, c, x, y, tx, ty: gyy + oy + 6, rot0: 0, rot, sc, t: 0 });
        remains.unshift({ k: "puddle", x: gx, w: s.b[0].r * 1.7, t: 1 });
        const R = s.b[0].r;
        if (d.scarf) drop("scarf", d.scarf - 1, tp.x, tp.y, gx - R * 0.2, 0.2, R * 0.018, 4);
        if (d.twig) { drop("twig", 0, gx - R, tp.y, gx - R * 1.2, 0.25, R * 0.011, 8); drop("twig", 0, gx + R, tp.y, gx + R * 0.5, -0.1, R * 0.011, 12); }
        if (d.mitten) { drop("mitten", d.mitten - 1, gx - R, tp.y, gx - R * 1.3, -1.2, R * 0.012, 2); drop("mitten", d.mitten - 1, gx + R, tp.y, gx + R * 1.35, 1.3, R * 0.012, 6); }
        if (d.eyes) { drop("coal", 0, tp.x - 8, tp.y, gx - R * 0.5, 0.5, R * 0.0095, 12); drop("coal", 0, tp.x + 8, tp.y, gx + R * 0.1, 1, R * 0.0095, 16); }
        if (d.carrot) drop("carrot", 0, tp.x, tp.y, gx - R * 0.1, 0.12, R * 0.0105, 6);
        if (d.hat) drop(d.hat === 1 ? "hat" : "beanie", (d.hc || 1) - 1, tp.x, tp.y - tp.r, gx + R * 0.55, 0.5, R * 0.0135, 8);
        S.splice(S.indexOf(s), 1);
        snd.plop(); puff(gx, gyy, 6, 0.5, "drop");
      }
      /* ③ 춤: 눈사람이 살아나 춤추다 미끄러져 데굴데굴 */
      function dance() {
        talk("춤춰요!", true);
        const beat = 0.3, tune = ["C5", "E5", "G5", "E5", "F5", "A5", "G5", 0, "E5", "G5", "C6", "G5", "A5", "G5", "E5", "C5"];
        tune.forEach((n, i) => at(0.6 + i * beat, () => {
          if (n) A.note(n, { inst: "marimba", dur: 0.28, vol: 0.24 });
          if (i % 2 === 0) { A.kick({ vol: 0.26 }); A.note(i % 8 < 4 ? "C3" : "F3", { inst: "bass", dur: 0.25, vol: 0.16 }); } else A.noise({ dur: 0.04, vol: 0.06, hp: 5000 });
          S.forEach((s, j) => { s.hv = 300 + (i % 4 === 0 ? 130 : 0); s.leanT = ((i + j) % 2 ? 1 : -1) * 0.17; s.arm = T; s.wow = 0; });
          F.forEach((f, j) => { if ((i + j) % 2 === 0) f.hv = 300; f.pose = (i + j) % 4 < 2 ? "happy" : "wave"; f.pt = T + 1; });
          const s = U.pick(S);
          if (s && parts.length < 100) { const p = stackPos(s); parts.push({ k: "note", x: p[p.length - 1].x + U.randf(-30, 30), y: p[p.length - 1].y - 50, vx: U.randf(-30, 30), vy: -120, r: 13, t: 0, life: 1.1, a: 0 }); }
        }));
        const t1 = 0.6 + tune.length * beat;
        at(t1, () => {
          A.sfx("slide"); A.tone(700, { to: 240, dur: 0.45, vol: 0.14, type: "triangle" });
          S.forEach((s, j) => { s.leanT = (j % 2 ? 1 : -1) * 0.8; s.wow = T + 5; s.hv = 0; });
          slow = 0.45; slowT = 0.35;
        });
        at(t1 + 0.42, () => {
          shake = 5; snd.thud(600); talk("데굴데굴!", true);
          toBodies((q, s) => {
            const dir = Math.sign(s.leanT) || 1;
            q.vx = dir * U.randf(240, 540) * (q.t === "ball" ? 1 : 0.6); q.vy = -U.randf(120, 380); q.va = q.vx / Math.max(20, q.r);
          });
        });
        at(t1 + 3.3, () => { F.forEach((f, i) => { f.hv = 380; f.pose = "happy"; f.pt = T + 2; snd.giggle(0.9 + i * 0.16, i * 0.18); }); talkNext("하하하!", 1.2); });
        at(t1 + 4.7, finish);
      }
      async function finish() {
        if (state !== "scene") return;
        state = "end"; round++; act = (act + 1) % ACTS.length; btnFace();
        save();
        const sess = ctx._session;
        if (round % 3 === 0 || (KP.lastRoundWaiting && KP.lastRoundWaiting())) {
          if ((await ctx.win({ noLevel: true })) === false || ctx._session !== sess) return;
        }
        if (state !== "end") return;
        endBox.classList.add("on"); backAt = performance.now();
        picB.classList.toggle("off", !dirty);
        A.sfx("open");
        ctx.hint(() => (state === "end" ? reB : null));
      }
      function backToBuild() {
        endBox.classList.remove("on");
        Q = []; remains = []; shots = []; seq = [];
        sun.on = false; snowing = true; melting = false; slow = 1; slowT = 0;
        state = "build"; trayT = 0; cam.zt = 1; cam.xt = cam.yt = 0; lastTouch = T; nextDemo = T + 15;
        goB.classList.remove("off"); camB.classList.remove("off"); backAt = performance.now();
        F.forEach((f) => { f.pose = "stand"; f.tx = f.home; });
        fit(); ready(); save(true); setHint();
      }
      /** 다시 세우기: 직전 모습으로 눈덩이들이 날아와 착착 */
      function rebuild() {
        if (state !== "end" || !snap) return;
        const from = {};
        Q.forEach((q) => { if (q.uid) from[q.uid] = q; });
        load(snap);
        let n = 0;
        S.forEach((s, si) => {
          const p = stackPos(s, true);
          s.b.forEach((b, bi) => {
            const q = from[si + ":" + bi], i = n++;
            b.an = { x: q ? q.x : p[bi].x, y: q ? q.y : hill(s.x), t: -i * 0.09 - 0.1, dur: 0.5, arc: q ? 110 : 30, s0: q ? 1 : 0, fn: () => { snd.pok(b.r); s.sv = -3; A.note(A.SCALE[Math.min(11, i)], { inst: "marimba", dur: 0.2, vol: 0.16 }); if (bi === s.b.length - 1 && s.d.eyes) { s.hv = 260; s.wow = T + 0.5; } } };
          });
        });
        A.sfx("whoosh");
        backToBuild();
        at(0.3 + n * 0.09, () => { cheer(); talkNext("또 해 볼까?", 1.5); });
      }
      /** 새로 하기: 깨끗한 눈밭 */
      function fresh() {
        if (state !== "end") return;
        Q.forEach((q) => q.t === "ball" && puff(q.x, q.y, 5, 0.8));
        remains.forEach((o) => puff(o.tx || o.x, hill(o.tx || o.x) - 10, 3, 0.6));
        S = []; trails = []; snap = null; shot = null; dirty = false;
        A.sfx("whoosh"); A.sfx("sparkle");
        backToBuild();
        talkNext("눈사람 만들자!", 1.5);
      }

      /* ================= 시범 (가만있으면 친구가 굴려 보여 줌) ================= */
      function startDemo() {
        const f = F[0], t = S.find((s) => s.b.length < 3);
        if (!room() && !t) return;
        const s = addBall(f.home + 64, RMIN);
        demo = { f, s, t, x1: t ? t.x : U.clamp(U.randf(-90, 40), f.home + 200, V.lim), ph: 0, at: T };
        f.pose = "happy";
        if (t && t.x < s.x + 40) { attach(s, t, U.randf(-8, 8), stackPos(s, true)[0]); demo.ph = 1; f.pose = "wave"; f.hv = 380; } // 이미 바로 옆이면 굴리지 않고 톡 올림
      }
      function stopDemo() {
        if (!demo) return;
        demo.f.pose = "stand"; demo = null; nextDemo = T + 15; save();
      }
      function tickDemo(dt) {
        const f = demo.f, s = demo.s;
        if (!S.includes(s)) return stopDemo();
        if (demo.ph === 0) {
          const dx = 150 * dt;
          f.x += dx; f.walk += dt; s.x = clampX(f.x + 64 + s.b[0].r * 0.4);
          const c = demo.t && S.includes(demo.t) ? cand(s) : null;
          if (c) { attach(s, c.t, c.dx, stackPos(s, true)[0]); demo.ph = 1; }
          else { roll(s, dx); if (s.x >= demo.x1 || s.x >= V.lim - 1) demo.ph = 1; }
          if (demo.ph === 1) { demo.at = T; f.pose = "wave"; f.hv = 380; if (!c) { s.hv = 200; A.sfx("sparkle"); } }
        } else if (T - demo.at > 1.2) { f.pose = "stand"; demo = null; nextDemo = T + 12; fit(); ready(); save(); }
      }

      /* ================= 저장·사진 ================= */
      const r1 = (v) => Math.round((v || 0) * 10) / 10;
      const ser = () => ({ v: 1, s: S.map((s) => [r1(s.x), s.b.map((b) => [r1(b.r), r1(b.dx), Math.round((b.a || 0) * 100) / 100]), Object.assign({}, s.d)]), tr: trails.map((t) => [r1(t[0]), r1(t[1]), r1(t[2])]) });
      function load(o) {
        S = []; trails = [];
        if (!o || !Array.isArray(o.s)) return;
        o.s.slice(0, MAXS + 2).forEach((q) => {
          if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Array.isArray(q[1]) || !q[1].length) return;
          const bs = q[1].slice(0, 3).filter((b) => Array.isArray(b) && Number.isFinite(b[0]) && b[0] > 5);
          if (!bs.length) return;
          const s = newStack(clampX(q[0]), 1);
          s.b = bs.map((b) => ({ r: U.clamp(b[0], RMIN * 0.8, RMAX), dx: Number.isFinite(b[1]) ? b[1] : 0, a: Number.isFinite(b[2]) ? b[2] : 0 }));
          const d = q[2] && typeof q[2] === "object" ? q[2] : {};
          ["eyes", "carrot", "hat", "hc", "scarf", "twig", "mitten"].forEach((k) => { const v = d[k] | 0; if (v > 0 && v <= TINT.length) s.d[k] = v; });
          if (s.d.hat > 2) s.d.hat = 1;
          if (s.d.hat && !s.d.hc) s.d.hc = 1;
          S.push(s);
        });
        if (Array.isArray(o.tr)) trails = o.tr.filter((t) => Array.isArray(t) && t.slice(0, 3).every(Number.isFinite)).slice(-28).map((t) => [t[0], t[1], t[2], 0]);
      }
      function save(same) {
        if (state !== "build") return;
        if (!same) dirty = true; // 달라진 것이 있어야 사진을 또 찍음
        KP.store.set("snow:town", Object.assign(ser(), { act, round }));
      }
      /** 지금 장면을 단추·꾸미기 줄 없이 한 장으로 (긴 변 960) */
      function photo() {
        if (!V.W) return null;
        draw(true);
        const sh = Math.round(Math.min(V.H, V.gy + Math.max(40, V.gy * 0.2)) * V.d); // 꾸미기 줄이 있던 빈 눈밭은 잘라 냄
        const f = Math.min(1, 960 / Math.max(cv.width, sh)), c = canvas(cv.width * f, sh * f);
        c.getContext("2d").drawImage(cv, 0, 0, cv.width, sh, 0, 0, c.width, c.height);
        draw();
        return c;
      }
      async function savePhoto() {
        if (saving || (state !== "build" && state !== "end")) return;
        lastTouch = T;
        if (state === "build" && !S.length) { A.sfx("boing"); talk("눈을 콕 눌러요!", true); return; }
        if (!dirty) { A.sfx("boing"); talk("벌써 찍었어요!", true); return; }
        const c = state === "end" ? shot : (settle(), photo());
        if (!c) return;
        saving = true;
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 }); A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        const fl = U.el("div", "snwFlash");
        host.appendChild(fl);
        ctx.after(430, () => fl.remove());
        const img = c.toDataURL("image/jpeg", 0.86);
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "snow", img, t: Date.now(), date: KP.gate.monthDay() });
        saving = false;
        if (!ctx._active) return;
        if (ok === false) { KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."); talk("앗, 저장이 안 됐어요. 다시 눌러 볼까요?", true); return; }
        dirty = false; picB.classList.add("off");
        KP.toast("🖼️ 내 작품에 저장했어요!"); A.sfx("sticker"); talk("찰칵!", true);
        const im = U.el("img", "snwPol");
        im.alt = ""; im.src = img;
        host.appendChild(im);
        ctx.after(1750, () => im.remove());
      }
      function setHint() {
        const where = () => {
          const m = men()[0];
          if (m && m.d.eyes) return { el: goB };
          if (m) { const p = stackPos(m, true), tp = p[p.length - 1]; return { x: V.slots[0].x, y: V.slots[0].y, tx: X(tp.x), ty: Y(tp.y) }; }
          const s = S[0];
          if (s && S[1]) { const p = stackPos(S[1], true)[0]; return { x: X(s.x), y: Y(hill(s.x) - s.b[0].r), tx: X(p.x), ty: Y(p.y - p.r) }; }
          const x = s ? s.x : -Math.min(120, V.lim * 0.5), dir = x > V.lim * 0.3 ? -1 : 1;
          return { x: X(x), y: Y(hill(x)) + (s ? -s.b[0].r * 0.5 * kk() : 8), tx: X(x + dir * 220), ty: Y(hill(x + dir * 220)) + 6 };
        };
        ctx.hint(() => {
          if (state !== "build" || D || demo) return null;
          const w = where();
          if (w.el) return w.el;
          an.style.left = w.x - 35 + "px"; an.style.top = w.y - 35 + "px";
          return an;
        }, "눈을 콕콕 눌러 눈사람을 만들어요!", { dest: () => { const w = where(), r = host.getBoundingClientRect(); return w.el || { x: r.left + w.tx, y: r.top + w.ty }; } });
      }

      /* ================= 매 프레임 ================= */
      function physics(dt) {
        const h = dt / 2, wall = V.XR / (V.z * cam.z) - 10, soft = V.port ? 0 : Math.min(150, wall * 0.3);
        let sp = 0;
        for (let it = 0; it < 2; it++) {
          for (const q of Q) {
            if (q.rest > 0.5) continue;
            q.vy += G * h; q.x += q.vx * h; q.y += q.vy * h; q.a += q.va * h;
            const gyq = hill(q.x), pen = q.y + q.r * 0.9 - gyq;
            if (pen > 0) {
              const sl = slope(q.x), l = Math.hypot(sl, 1), nx = sl / l, ny = -1 / l, vn = q.vx * nx + q.vy * ny;
              q.y -= pen;
              if (vn < 0) {
                const e = vn < -160 ? (q.t === "ball" ? 0.3 : 0.2) : 0;
                if (vn < -260 && it === 0) { snd.thud(-vn * (q.t === "ball" ? 1 : 0.3)); if (q.t === "ball") puff(q.x, gyq - 4, 2, 0.5); }
                q.vx -= (1 + e) * vn * nx; q.vy -= (1 + e) * vn * ny;
              }
              const tx = -ny, ty = nx, vt = q.vx * tx + q.vy * ty;
              if (q.t === "ball") { q.va += (vt / q.r - q.va) * 0.25; const f = 1 - 0.8 * h; q.vx *= f; q.vy *= f; sp += Math.abs(vt); }
              else { const f = 1 - 5 * h; q.vx *= f; q.va *= f; }
              if (Math.abs(q.vx) + Math.abs(q.vy) < 22) q.rest += h; else q.rest = 0;
              if (q.rest > 0.5) { q.vx = q.vy = q.va = 0; }
            } else q.rest = 0;
            if (q.x < cam.x - wall + q.r) { q.x = cam.x - wall + q.r; q.vx = Math.abs(q.vx) * 0.55; }
            else if (q.x > cam.x + wall - q.r) { q.x = cam.x + wall - q.r; q.vx = -Math.abs(q.vx) * 0.55; }
            const ov = Math.abs(q.x - cam.x) + q.r - (wall - soft); // 구경하는 친구들 앞은 푹신한 눈 둔덕(살살 밀어냄)
            if (ov > 0) { q.vx -= Math.sign(q.x - cam.x) * ov * 60 * h; q.vx *= 1 - 2.5 * h; q.rest = 0; }
          }
          for (let i = 0; i < Q.length; i++) {
            const a = Q[i];
            if (a.t !== "ball") continue;
            for (let j = i + 1; j < Q.length; j++) {
              const b = Q[j];
              if (b.t !== "ball") continue;
              const dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.9, d2 = dx * dx + dy * dy;
              if (d2 >= min * min || d2 < 0.01) continue;
              const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, pa = mb / (ma + mb), ov = min - d;
              a.x -= nx * ov * pa; a.y -= ny * ov * pa; b.x += nx * ov * (1 - pa); b.y += ny * ov * (1 - pa);
              const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
              if (rv < 0) {
                const jn = (-(1.3) * rv) / (1 / ma + 1 / mb);
                a.vx -= (jn / ma) * nx; a.vy -= (jn / ma) * ny; b.vx += (jn / mb) * nx; b.vy += (jn / mb) * ny;
                if (rv < -220 && it === 0) { snd.splat(); puff((a.x + b.x) / 2, (a.y + b.y) / 2, 2, 0.5); }
                a.rest = b.rest = 0;
              }
            }
          }
        }
        if (sp > 300 && T - rumbleT > 0.1) { rumbleT = T; A.noise({ dur: 0.1, vol: Math.min(0.09, sp / 22000), lp: 420 }); } // 데굴데굴
      }
      function tick(dt) {
        T += dt; clock += dt;
        if (slowT > 0) slowT -= dt; else if (slow < 1) slow = Math.min(1, slow + dt * 2);
        const sd = dt * slow;
        for (let i = 0; i < seq.length; i++) if (seq[i].t <= clock) { const fn = seq[i].fn; seq.splice(i--, 1); fn(); }
        shake = Math.max(0, shake - dt * 14);
        V.z += (V.zt - V.z) * Math.min(1, dt * 5);
        if (Math.abs(V.z - V.zt) < 0.002) V.z = V.zt;
        { // 다 움직이면 딱 멈춤(멈춘 화면은 배경을 한 번만 구워 그대로 옮겨 그림)
          const e = Math.min(1, dt * 2.6);
          cam.z += (cam.zt - cam.z) * e; cam.x += (cam.xt - cam.x) * e; cam.y += (cam.yt - cam.y) * e;
          if (Math.abs(cam.y - cam.yt) < 0.4 && Math.abs(cam.z - cam.zt) < 0.003 && Math.abs(cam.x - cam.xt) < 0.4) { cam.y = cam.yt; cam.z = cam.zt; cam.x = cam.xt; }
        }
        trayOff += (trayT - trayOff) * Math.min(1, dt * 6);
        flakeA += ((snowing ? 1 : 0) - flakeA) * Math.min(1, dt * 1.2);
        sun.t = U.clamp(sun.t + (sun.on ? dt / 2.2 : -dt / 0.9), 0, 1);
        warm += ((sun.on ? 1 : 0) - warm) * Math.min(1, dt * 0.9);
        // 묶음: 통통·기울기·떨어지기
        for (const s of S) {
          const h = Math.min(dt, 0.034);
          s.sv += (-260 * s.sq - 15 * s.sv) * h; s.sq = U.clamp(s.sq + s.sv * h, -0.3, 0.3);
          const lt = s.leanT || (s.d.eyes && state === "build" ? Math.sin(T * 1.2 + s.id * 2) * 0.03 : 0);
          s.lv += (-70 * (s.lean - lt) - 9 * s.lv) * h; s.lean += s.lv * h;
          if (s.hv || s.hop > 0) { s.hop += s.hv * h; s.hv -= 2400 * h; if (s.hop <= 0) { s.hop = 0; s.hv = 0; s.sv = 3.2; } }
          if (s.lift > 0 && !(D && D.s === s) && !(demo && demo.s === s)) {
            s.fv += G * h; s.lift -= s.fv * h;
            if (s.lift <= 0) { s.lift = 0; s.sv = Math.min(7, s.fv * 0.006); snd.thud(s.fv); puff(s.x, hill(s.x) - 4, 4, 0.5); s.fv = 0; fit(); }
          }
          for (const b of s.b) if (b.an) { b.an.t += dt / b.an.dur; if (b.an.t >= 1) { const fn = b.an.fn; b.an = null; if (fn) fn(); } }
          if (T > s.bl + 0.14) s.bl = T + U.randf(2.4, 5.5);
          if (melting) {
            s.melt = Math.min(1, s.melt + (dt / 4.6) * (0.9 + (s.id % 3) * 0.12));
            if (Math.random() < dt * 9 && parts.length < 110) { const p = U.pick(stackPos(s)); parts.push({ k: "drop", x: p.x + U.randf(-1, 1) * p.r, y: p.y + p.r * 0.3, vx: 0, vy: 40, r: U.randf(4, 7), t: 0, life: 0.6, a: 0 }); if (Math.random() < 0.3) snd.drip(); }
          }
        }
        if (melting) S.filter((s) => s.melt >= 1).forEach(melted);
        for (const o of remains) if (o.t < 1) o.t = Math.min(1, o.t + dt / 0.5);
        // 날아가는 눈 뭉치·꾸미기
        for (let i = shots.length - 1; i >= 0; i--) {
          const o = shots[i];
          o.t += sd / o.dur;
          if (o.t < 1) continue;
          shots.splice(i, 1);
          if (o.deco) { if (S.includes(o.s)) deco(o.s, o.deco); continue; }
          snd.splat(); puff(o.x1, o.y1, o.big ? 10 : 6, o.big ? 1.2 : 0.8);
          if (S.includes(o.s)) { o.s.lv += (o.x1 > o.x0 ? 1 : -1) * 1.5; o.s.sv = -2.5; o.s.wow = T + 0.7; }
          if (o.big) burst(o.x1, o.y1);
        }
        if (Q.length) physics(Math.min(sd, 0.034));
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.t += sd;
          if (p.t > p.life) { parts.splice(i, 1); continue; }
          if (p.k !== "note") p.vy += (p.k === "star" ? 300 : 900) * sd;
          p.x += p.vx * sd; p.y += p.vy * sd; p.a += sd * 3;
        }
        for (const f of F) {
          if (f.hv || f.hop > 0) { f.hop += f.hv * dt; f.hv -= 1900 * dt; if (f.hop <= 0) { f.hop = 0; f.hv = 0; } }
          if (f.pt && T > f.pt && !(demo && demo.f === f)) { f.pt = 0; f.pose = "stand"; }
          if (!(demo && demo.f === f) && f.x !== f.tx) { const dx = f.tx - f.x, st = 260 * dt; f.x = Math.abs(dx) < st ? f.tx : f.x + Math.sign(dx) * st; f.walk += dt; }
        }
        if (demo) tickDemo(dt);
        else if (state === "build" && !D && T - lastTouch > 15 && T > nextDemo && !men().length && S.length < 2 && !KP.voice.busy()) startDemo();
        for (const c of clouds) { c.x += c.v * dt; if (c.x > 1.25) c.x = -0.3; }
        for (const f of flakes) { f.y += f.v * dt * (f.f ? 1.5 : 1); f.x += Math.sin(T * 0.9 + f.ph) * 0.012 * dt + 0.006 * dt; if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } if (f.x > 1.02) f.x = -0.02; }
      }

      /* ---------- 그리기 ---------- */
      /** o(눈덩이 기록)를 주면 크기·돌린 각도가 그대로인 동안 한 번 구운 그림을 씀 → 가만히 선 눈사람은 눈덩이마다 한 번만 옮겨 그림 */
      function ballS(x, y, r, a, sx = 1, sy = 1, al = 1, o) {
        if (r < 0.6 || al <= 0.01) return;
        if (o && sx === 1 && sy === 1 && al === 1 && g === g0) {
          const n = Math.ceil(r * 2 * V.d) + 2;
          if (!o._c || o._n !== n || o._a !== a) {
            const c = o._c && o._n === n ? o._c : canvas(n, n), q = c.getContext("2d"), h = n / 2;
            q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, n);
            q.translate(h, h); q.rotate(a); q.drawImage(ballC, -h + 1, -h + 1, n - 2, n - 2); q.rotate(-a); q.drawImage(shadeC, -h + 1, -h + 1, n - 2, n - 2);
            o._c = c; o._n = n; o._a = a;
          }
          g.drawImage(o._c, x - n / 2 / V.d, y - n / 2 / V.d, n / V.d, n / V.d);
          return;
        }
        g.save(); g.translate(x, y);
        if (sx !== 1 || sy !== 1) g.scale(sx, sy);
        if (al < 1) g.globalAlpha = al;
        g.rotate(a); g.drawImage(ballC, -r, -r, r * 2, r * 2); g.rotate(-a);
        g.drawImage(shadeC, -r * 1.03, -r * 1.03, r * 2.06, r * 2.06);
        g.restore();
      }
      function sprS(k, c, x, y, rot, sc, fx = 1, fy = 1) {
        g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sc * fx, sc * fy);
        const b = BOX[k];
        g.drawImage(spr(k, c), b[0], b[1], b[2], b[3]);
        g.restore();
      }
      /** 얼굴(눈·입·코·모자). r 은 화면 px. o: blink·lx·ly(보는 쪽)·wow(놀람)·slide(녹아 흘러내림) */
      function face(x, y, r, rot, d, o) {
        g.save(); g.translate(x, y); g.rotate(rot);
        const sl = (o.slide || 0) * r;
        if (d.eyes) {
          const lx = (o.lx || 0) * r * 0.05, ly = (o.ly || 0) * r * 0.04;
          for (const sg of [-1, 1]) sprS("coal", 0, sg * r * 0.31 + lx, -r * 0.17 + ly + sl * (sg > 0 ? 1 : 0.7), 0, r * 0.0098, 1, o.blink ? 0.14 : 1);
          if (o.wow) sprS("coal", 0, lx * 0.5, r * 0.42 + sl, 0, r * 0.0075, 1, 1.25);
          else for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; sprS("coal", 0, Math.sin(a) * r * 0.4 + lx * 0.5, r * 0.26 + Math.cos(a) * r * 0.2 + sl, 0, r * 0.0042); }
        }
        if (d.carrot) sprS("carrot", 0, 0, r * 0.07 + sl * 0.6, d.carrot === 2 ? 0 : 0.14, r * 0.0105, d.carrot === 2 ? -1 : 1);
        if (d.hat) sprS(d.hat === 1 ? "hat" : "beanie", (d.hc || 1) - 1, r * 0.04, -r * (d.hat === 1 ? 0.74 : 0.6) + sl * 0.3, -0.14, r * (d.hat === 1 ? 0.0135 : 0.0145));
        g.restore();
      }
      function drawSun(x, y, r, rot, on) {
        g.save(); g.translate(x, y);
        g.fillStyle = rg(g, 0, 0, r * 0.5, r * 2.6, "rgba(255,238,150,.55)", "rgba(255,238,150,0)"); g.beginPath(); g.arc(0, 0, r * 2.6, 0, 7); g.fill();
        if (on !== 2) { // 2 = 햇살 없이(햇살은 따로 돌려 그림)
          g.rotate(rot);
          g.fillStyle = "#ffc93c";
          for (let i = 0; i < 10; i++) { g.rotate(0.6283); g.beginPath(); g.moveTo(-r * 0.2, -r * 1.02); g.quadraticCurveTo(0, -r * (1.5 + (i % 2) * 0.16), r * 0.2, -r * 1.02); g.closePath(); g.fill(); }
          g.rotate(-rot);
        }
        const im = IMG.sun || IMG.sun0;
        if (im && on !== 1) g.drawImage(im, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
        else {
          g.fillStyle = rg(g, -r * 0.3, -r * 0.35, r * 0.1, r * 1.2, "#fff3a8", "#ffd84a", "#f5a623"); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
          g.fillStyle = "#6b4226"; [-1, 1].forEach((s) => { g.beginPath(); g.arc(s * r * 0.34, -r * 0.12, r * 0.09, 0, 7); g.fill(); });
          g.strokeStyle = "#6b4226"; g.lineWidth = r * 0.08; g.lineCap = "round"; g.beginPath(); g.arc(0, r * 0.1, r * 0.4, 0.5, 2.64); g.stroke();
          g.fillStyle = "rgba(240,120,110,.5)"; [-1, 1].forEach((s) => { g.beginPath(); g.arc(s * r * 0.58, r * 0.18, r * 0.13, 0, 7); g.fill(); });
        }
        g.restore();
      }
      function drawStack(s) {
        const k = kk(), p = stackPos(s), n = p.length, d = s.d, m = s.melt, R = s.b[0].r;
        const gx = X(s.x), gyy = Y(hill(s.x)), up = (s.lift + s.hop) / (R * 2.2);
        if (m > 0) { // 물웅덩이
          const w = R * (0.5 + 1.2 * m) * k, y = gyy + 14 * k;
          g.fillStyle = "rgba(96,140,196,.35)"; g.beginPath(); g.ellipse(gx, y + 3 * k, w * 1.04, w * 0.25, 0, 0, 7); g.fill();
          g.fillStyle = lg(g, gx - w, y - w * 0.2, gx + w, y + w * 0.2, "#c9e8f8", "#8fc6ea", "#6fb0e0"); g.beginPath(); g.ellipse(gx, y, w, w * 0.22, 0, 0, 7); g.fill();
        }
        const sw = R * 1.25 * k * (1 + m * 0.3) / (1 + up);
        g.globalAlpha = (1 - m * 0.7) / (1 + up * 1.3);
        g.drawImage(shadowC, gx - sw + 5 * k, gyy - sw * 0.24, sw * 2, sw * 0.5);
        g.globalAlpha = 1;
        const al = m > 0.82 ? Math.max(0, 1 - (m - 0.82) / 0.18) : 1, mx = 1 + m * 0.4, my = 1 - m * 0.32;
        const ai = Math.max(0, n - 2), ab = p[ai], wave = Math.max(0, 1 - (T - s.arm) * 1.4), up2 = d.twig === 2 ? -0.55 : 0;
        const armA = (sg) => -0.25 + up2 - wave * (0.55 + 0.3 * Math.sin(T * 16 + sg)) + m * 0.9;
        for (let i = 0; i < n; i++) {
          const o = p[i], bx = X(o.x), by = Y(o.y), br = o.r * k * o.sc;
          if (i === ai && d.twig && al > 0) for (const sg of [-1, 1]) {
            g.save(); g.translate(bx + sg * br * 0.8, by - br * 0.12); g.rotate(s.lean); g.scale(sg, 1);
            sprS("twig", 0, 0, 0, armA(sg), br * 0.011);
            g.restore();
          }
          if (i > 0 && al > 0.5) { g.globalAlpha = 0.3 * al; g.drawImage(shadowC, bx - br * 0.8, by + br * 0.62, br * 1.6, br * 0.44); g.globalAlpha = 1; } // 아래 눈덩이에 드리운 그늘
          if (m > 0 && o.b._c && g === g0) { // 녹는 중: 구워 둔 그림을 납작하게 늘려 한 번에 그림
            if (al > 0.01 && br > 0.6) { g.globalAlpha = al; g.drawImage(o.b._c, bx - br * mx, by - br * my, br * 2 * mx, br * 2 * my); g.globalAlpha = 1; }
          } else ballS(bx, by, br, o.b.a || 0, mx, my, al, o.b);
        }
        const tp = p[n - 1], tx = X(tp.x), ty = Y(tp.y), tr = tp.r * k * tp.sc;
        if (d.scarf) {
          if (n > 1) { const q = p[n - 2], f = q.r / (q.r + tp.r), w = Math.min(q.r, tp.r) * 0.86 * k * mx; sprS("scarf", d.scarf - 1, X(q.x + (tp.x - q.x) * f), Y(q.y + (tp.y - q.y) * f) + m * 20 * k, s.lean, w / 40, 1, U.clamp(w / 40, 0.7, 1.25)); }
          else sprS("scarf", d.scarf - 1, tx, ty + tr * 0.62, s.lean, (tr * 0.74) / 40);
        }
        if (d.mitten) {
          const o = p[ai], bx = X(o.x), by = Y(o.y), br = o.r * k * o.sc;
          for (const sg of [-1, 1]) {
            let hx = bx + sg * br * 0.98, hy = by;
            if (d.twig) { const a = armA(sg) - 0.2, l = 82 * br * 0.011; hx = bx + sg * (br * 0.8 + Math.cos(a) * l); hy = by - br * 0.12 + Math.sin(a) * l; }
            sprS("mitten", d.mitten - 1, hx, hy + m * br, sg * (0.5 + (d.twig ? armA(sg) * 0.6 : 0)), br * 0.012, sg);
          }
        }
        const look = T - ptr.t < 2.5;
        face(tx, ty, tr * (m > 0 ? 1 - m * 0.25 : 1), s.lean, d, { blink: T > s.bl, wow: T < s.wow || m > 0.15, slide: m * 0.5, lx: look ? U.clamp((ptr.x - tp.x) / 200, -1, 1) : 0, ly: look ? U.clamp((ptr.y - tp.y) / 200, -1, 1) : 0 });
      }
      function drawFriend(f) {
        if (!f.show) return;
        const im = IMG[f.sp + "-" + f.pose] || IMG[f.sp + "-stand"], k = kk(), h = V.fh * k, x = X(f.x), moving = f.x !== f.tx;
        const y = Y(hill(f.x)) - (4 + Math.sin(T * 1.7 + f.i) * 1.2) * k - f.hop * k - (moving ? Math.abs(Math.sin(f.walk * 9)) * 9 * k : 0);
        g.globalAlpha = 0.6 / (1 + f.hop / 60); g.drawImage(shadowC, x - h * 0.36, Y(hill(f.x)) - h * 0.1, h * 0.72, h * 0.17); g.globalAlpha = 1;
        if (!im) return;
        const w = (h * im.width) / im.height, key = f.sp + "-" + f.pose;
        let c = FC[key]; // 화면 크기에 맞춰 한 번 줄여 둔 그림
        if (!c || c.im !== im) { c = FC[key] = canvas((V.fh * V.K * V.d * im.width) / im.height, V.fh * V.K * V.d); c.im = im; const q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(im, 0, 0, c.width, c.height); }
        if (moving) { g.save(); g.translate(x, y); g.rotate(Math.sin(f.walk * 9) * 0.06); g.drawImage(c, -w / 2, -h * 0.92, w, h); g.restore(); }
        else g.drawImage(c, x - w / 2, y - h * 0.92, w, h);
      }
      function draw(clean) {
        const W = V.W, H = V.H, d = V.d;
        if (!W || !bgC) return;
        g.setTransform(d, 0, 0, d, 0, 0);
        shx = shake ? (Math.sin(T * 91) * shake * V.K) : 0; shy = shake ? (Math.cos(T * 77) * shake * V.K * 0.7) : 0;
        const k = kk(), bz = Math.max(1, 1 + (V.z * cam.z - 1) * 0.35, 1 + cam.y / V.gy);
        // 배경(살짝만 따라 움직임)
        const bx = V.cx * (1 - bz) - cam.x * V.K * 0.25, by = V.gy * (1 - bz) + cam.y;
        if (bz === 1 && !bx && !by) g.drawImage(bgC, shx * 0.4, shy * 0.4, W, H);
        else if (cam.z === cam.zt && cam.y === cam.yt && cam.x === cam.xt && V.z === V.zt && g === g0) { // 카메라가 멈춘 큰 장면: 키운 배경을 한 번 구워 둠
          const key = bz.toFixed(4) + "," + bx.toFixed(1) + "," + by.toFixed(1);
          if (!bgS || bgS.key !== key) { bgS = canvas(bgC.width, bgC.height); bgS.key = key; bgS.getContext("2d").drawImage(bgC, bx * d, by * d, W * bz * d, H * bz * d); }
          g.drawImage(bgS, shx * 0.4, shy * 0.4, W, H);
        } else g.drawImage(bgC, bx + shx * 0.4, by + shy * 0.4, W * bz, H * bz);
        for (const c of clouds) { const w = 190 * V.K * c.s; g.globalAlpha = 0.9; g.drawImage(cloudC, c.x * W - w / 2, c.y * V.gy, w, w * 0.433); }
        g.globalAlpha = 1;
        if (sun.t > 0) { // 해님: 빛무리·얼굴은 한 번 구워 두고 햇살만 돌림
          const e = ease(sun.t), r = Math.round(U.clamp(74 * V.K, 34, 84)), sx = W * (0.02 + 0.2 * e), sy = -r * 2 + (r * 2 + V.gy * 0.24) * e, n = Math.ceil(r * 5.4 * d);
          if (!sunC || sunC.width !== n) { sunC = canvas(n, n); const keep = g; g = sunC.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); try { drawSun(r * 2.7, r * 2.7, r, 0, 2); } finally { g = keep; } }
          g.save(); g.translate(sx, sy); g.rotate(T * 0.35); g.fillStyle = "#ffc93c";
          for (let i = 0; i < 10; i++) { g.rotate(0.6283); g.beginPath(); g.moveTo(-r * 0.2, -r * 1.02); g.quadraticCurveTo(0, -r * (1.5 + (i % 2) * 0.16), r * 0.2, -r * 1.02); g.closePath(); g.fill(); }
          g.restore();
          g.drawImage(sunC, sx - r * 2.7, sy - r * 2.7 + Math.sin(T * 3) * 1.5, n / d, n / d);
        }
        // 뒤쪽 눈발
        if (flakeA > 0.02 && !OPT.noFlake) { g.globalAlpha = 0.8 * flakeA; g.fillStyle = "#fff"; g.beginPath(); for (const f of flakes) if (!f.f) { const x = f.x * W, y = f.y * H; g.moveTo(x + f.r * 0.8, y); g.arc(x, y, f.r * 0.8, 0, 6.3); } g.fill(); g.globalAlpha = 1; }
        // 눈밭
        const x0 = iX(-30), x1 = iX(W + 30), N = 30;
        g.beginPath(); g.moveTo(X(x0), H + 60);
        for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N; g.lineTo(X(x), Y(hill(x))); }
        g.lineTo(X(x1), H + 60); g.closePath();
        g.fillStyle = OPT.flat ? "#eef4fb" : lg(g, 0, Y(-60), 0, H, "#ffffff", "#f3f8fd", "#dbe8f6", "#c4d8ee"); g.fill();
        if (grainP && !OPT.noGrain && !dq) { g.save(); g.translate(X(0) % 180, Y(0) % 120); g.fillStyle = grainP; g.globalAlpha = 0.8; g.fill(); g.restore(); }
        g.beginPath();
        for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N; g.lineTo(X(x), Y(hill(x)) + 2); }
        g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 5; g.lineJoin = "round"; g.stroke();
        // 굴린 길
        if (trails.length) {
          g.lineCap = "round";
          for (let pass = 0; pass < 2; pass++) {
            g.strokeStyle = pass ? "rgba(255,255,255,.9)" : "rgba(124,158,208,.26)";
            for (const t of trails) {
              const w = t[2] * k, n = Math.max(1, Math.ceil((t[1] - t[0]) / 40));
              g.lineWidth = pass ? Math.max(1.5, w * 0.08) : w * 0.34;
              g.beginPath();
              for (let i = 0; i <= n; i++) { const x = t[0] + ((t[1] - t[0]) * i) / n; g.lineTo(X(x), Y(hill(x)) + w * (pass ? 0.56 : 0.34)); }
              if (n === 1 && t[1] - t[0] < 1) g.lineTo(X(t[1]) + 0.5, Y(hill(t[1])) + w * (pass ? 0.56 : 0.34));
              g.stroke();
            }
          }
        }
        for (const f of F) drawFriend(f);
        // 녹고 남은 것
        for (const o of remains) {
          if (o.k === "puddle") {
            const w = o.w * k, x = X(o.x), y = Y(hill(o.x)) + 14 * k;
            g.fillStyle = "rgba(96,140,196,.35)"; g.beginPath(); g.ellipse(x, y + 3 * k, w * 1.04, w * 0.25, 0, 0, 7); g.fill();
            g.fillStyle = lg(g, x - w, y - w * 0.2, x + w, y + w * 0.2, "#c9e8f8", "#8fc6ea", "#6fb0e0"); g.beginPath(); g.ellipse(x, y, w, w * 0.22, 0, 0, 7); g.fill();
            g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.ellipse(x - w * 0.15, y - w * 0.02, w * 0.6, w * 0.11, 0, 3.5, 4.7); g.stroke();
          } else {
            const e = o.t * o.t, x = o.x + (o.tx - o.x) * ease(o.t), y = o.y + (o.ty - o.y) * e;
            sprS(o.k, o.c, X(x), Y(y), o.rot * ease(o.t), o.sc * k);
          }
        }
        if (!OPT.noStack) for (const s of S) drawStack(s);
        // 낱개 물체
        for (const q of Q) {
          const x = X(q.x), y = Y(q.y);
          if (q.t === "ball") {
            g.globalAlpha = 0.8 / (1 + Math.max(0, hill(q.x) - q.y - q.r) / 90); const sw = q.r * 1.2 * k; g.drawImage(shadowC, x - sw, Y(hill(q.x)) - sw * 0.24, sw * 2, sw * 0.5); g.globalAlpha = 1;
            if (lowFx) ballS(x, y, q.r * k, q.a0 || 0, 1, 1, 1, q); // 느린 기기: 눈덩이 무늬는 돌리지 않고(구운 그림 그대로) 얼굴·꾸미기만 돌림
            else ballS(x, y, q.r * k, q.a);
            if (q.face) {
              face(x, y, q.r * k, q.a + q.fa, q.face, { wow: q.rest < 0.4, blink: q.rest > 0.4 && Math.sin(T * 3 + q.x) > 0.9 });
              if (scene === "dance" && q.rest > 0.4) for (let i = 0; i < 3; i++) { const a = T * 4 + i * 2.094; star(x + Math.cos(a) * q.r * k * 0.9, y - q.r * k * 1.1 + Math.sin(a) * q.r * k * 0.2, 7 * V.K + 3, a); }
            }
          } else sprS(q.t, q.c, x + (q.ox || 0) * q.sc * k * Math.cos(q.a) * (q.fx || 1), y + (q.oy || 0) * q.sc * k, q.a, q.sc * k, q.fx || 1);
        }
        // 날아가는 것
        for (const o of shots) {
          const t = U.clamp(o.t, 0, 1), x = X(o.x0 + (o.x1 - o.x0) * t), y = Y(o.y0 + (o.y1 - o.y0) * t - Math.sin(t * Math.PI) * o.arc);
          if (o.deco) trayItem(o.deco, x, y, (V.sz / 118) * (1 + Math.sin(t * Math.PI) * 0.4));
          else ballS(x, y, o.r * k, t * 9);
        }
        for (const p of parts) {
          const a = 1 - p.t / p.life, x = X(p.x), y = Y(p.y);
          g.globalAlpha = Math.min(1, a * 1.6);
          if (p.k === "snow") { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, p.r * k * (0.5 + a * 0.4), 0, 6.3); g.fill(); }
          else if (p.k === "star") star(x, y, p.r * k * a + 2, p.a);
          else if (p.k === "drop") { g.fillStyle = "#a9d6f2"; g.beginPath(); g.ellipse(x, y, p.r * k * 0.6, p.r * k, 0, 0, 7); g.fill(); }
          else { g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, p.r * k * 0.6, p.r * k * 0.45, -0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + p.r * k * 0.5, y); g.lineTo(x + p.r * k * 0.5, y - p.r * k * 1.7); g.lineTo(x + p.r * k * 1.1, y - p.r * k * 1.3); g.stroke(); }
        }
        g.globalAlpha = 1;
        if (warm > 0.01) { g.fillStyle = "rgba(255,214,120," + (0.17 * warm).toFixed(3) + ")"; g.fillRect(0, 0, W, H); }
        if (flakeA > 0.02 && !OPT.noFlake) { g.globalAlpha = 0.95 * flakeA; g.fillStyle = "#fff"; g.beginPath(); for (const f of flakes) if (f.f) { const x = f.x * W, y = f.y * H, r = f.r * 1.2; g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); } g.fill(); g.globalAlpha = 1; }
        if (!clean && trayOff < 0.98 && !OPT.noTray) drawTray();
      }
      function star(x, y, r, a) {
        g.fillStyle = "#ffe98a";
        g.beginPath();
        for (let i = 0; i < 10; i++) { const b = a + (i / 10) * 6.283, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); }
        g.closePath(); g.fill();
      }
      /** 꾸미기 줄: 나무 쟁반 위에 놓인 꾸미기 */
      function drawTray() {
        const off = trayOff * (V.trayH + 30), sz = V.sz, u = sz / 118, top = V.H - V.trayH - 8;
        if (!trayC) { // 쟁반과 꾸미기는 한 번만 그려 둠
          trayC = canvas(V.W * V.d, (V.trayH + 8) * V.d);
          const keep = g;
          g = trayC.getContext("2d"); g.setTransform(V.d, 0, 0, V.d, 0, -top * V.d);
          try { trayBake(u); } finally { g = keep; }
        }
        g.drawImage(trayC, 0, top + off, V.W, V.trayH + 8);
        V.slots.forEach((s, i) => { const pr = Math.max(0, 1 - (T - tray[i].press) * 4); if (pr > 0) trayItem(DECO[i], s.x, s.y + off - pr * 8, u * (1 + pr * 0.22)); }); // 누르면 통
        if (D && D.kind === "deco" && D.moved) trayItem(D.k, D.px, D.py - sz * 0.5, u * 1.25);
      }
      function trayBake(u) {
        const sz = V.sz;
        for (const p of V.planks) {
          g.fillStyle = "rgba(60,90,140,.22)"; rr(g, p.x - 4, p.y + 3, p.w + 8, p.h + 6, 18); g.fill();
          g.fillStyle = lg(g, 0, p.y, 0, p.y + p.h, "#e0a772", "#c98850", "#b0703d"); rr(g, p.x - 4, p.y - 2, p.w + 8, p.h + 4, 18); g.fill();
          g.fillStyle = "rgba(255,236,205,.5)"; rr(g, p.x + 2, p.y + 1, p.w - 4, 5, 3); g.fill();
          g.strokeStyle = "rgba(120,70,30,.16)"; g.lineWidth = 2;
          for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(p.x + 10, p.y + (p.h * i) / 3); g.lineTo(p.x + p.w - 10, p.y + (p.h * i) / 3 + 2); g.stroke(); }
        }
        V.slots.forEach((s, i) => {
          g.drawImage(shadowC, s.x - sz * 0.38, s.y + sz * 0.26, sz * 0.76, sz * 0.2);
          trayItem(DECO[i], s.x, s.y, u);
        });
      }
      function trayItem(k, x, y, sc) {
        if (k === "eyes") { sprS("coal", 0, x - 19 * sc, y, 0, sc * 1.15); sprS("coal", 0, x + 19 * sc, y + 2 * sc, 0.6, sc * 1.15); }
        else if (k === "carrot") sprS(k, 0, x - 34 * sc, y + 10 * sc, -0.35, sc);
        else if (k === "hat") sprS(k, 0, x, y + 36 * sc, 0, sc);
        else if (k === "beanie") sprS(k, 1, x, y + 36 * sc, 0, sc * 1.05);
        else if (k === "scarf") sprS(k, 0, x - 4 * sc, y - 14 * sc, 0, sc * 0.95);
        else if (k === "twig") sprS(k, 0, x - 40 * sc, y + 16 * sc, 0, sc * 0.98);
        else sprS(k, 2, x, y, 0.2, sc * 1.6);
      }

      /* ================= 켜고 끄기 ================= */
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.snw = {
        start() {
          const o = KP.store.get("snow:town", null);
          if (!ballC) bake();
          load(o);
          act = o && ACTS[o.act | 0] ? o.act | 0 : 0; round = (o && o.round | 0) || 0;
          Q = []; remains = []; shots = []; parts = []; seq = []; D = null; demo = null; snap = null; shot = null;
          T = clock = 0; slow = 1; slowT = 0; shake = 0; trayOff = trayT = 0; sun.on = false; sun.t = 0; warm = 0; snowing = true; flakeA = 1; melting = false;
          cam.z = cam.zt = 1; cam.x = cam.xt = cam.y = cam.yt = 0; lastTouch = 0; lastTalk = -99; nextDemo = 0; dirty = S.length > 0; saidHi = -9;
          state = "build";
          layout();
          loadArt().then(() => { if (!ctx._active) return; for (const k in SPR) delete SPR[k]; trayC = null; sunC = null; if (IMG.ball) bake(); if (IMG.bg) { bakeBg(); bgS = null; } btnFace(); endFaces(); });
          btnFace(); endFaces();
          endBox.classList.remove("on"); goB.classList.remove("off"); camB.classList.remove("off");
          ready(); setHint();
          ctx.noStar(); // 정답 없는 자유 놀이
          ctx.say("눈사람 만들자!");
          ctx.loop((dt, now) => {
            dt = Math.min(dt, 0.05);
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            bad = fps < 40 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2) { // 느린 기기: 눈송이를 먼저 줄이고, 그래도 느리면 화질을 내림
              bad = 0;
              if (flakeN > 18) { flakeN = flakeN > 36 ? 36 : 18; seedFlakes(); }
              else if (dq < 2 && state === "build" && !D) { dq++; layout(); }
            }
            const t0 = performance.now();
            tick(dt);
            if (state === "scene" && !lowFx) { lag = U.clamp(lag + (dt > 0.024 ? dt : -dt), 0, 1); if (lag > 0.4) lowFx = true; } // 큰 장면이 0.4초쯤 버벅이면 가볍게
            const t1 = performance.now();
            const quiet = state === "build" && !D && !demo && T - lastTouch > 4 && !parts.length && !shots.length;
            if (!quiet || now - lastDraw > 30) { lastDraw = now; draw(); OPT.tick = (OPT.tick || 0) * 0.9 + (t1 - t0) * 0.1; OPT.draw = (OPT.draw || 0) * 0.9 + (performance.now() - t1) * 0.1; } // 가만히 있을 땐 초당 30장쯤
          });
        },
        stop() {
          if (state === "build") { cancelDrag(); settle(); save(true); } // 장면 중·끝난 뒤에 나가면 직전 모습(이미 저장됨)으로 돌아옴
          state = "off"; S = []; Q = []; remains = []; shots = []; parts = []; seq = []; D = null; demo = null; snap = null; shot = null;
          endBox.classList.remove("on");
          host.querySelectorAll(".snwFlash,.snwPol").forEach((e) => e.remove());
          bgC = null; trayC = null; bgS = null; sunC = null; FC = {}; cv.width = cv.height = 1; V.W = 0;
        },
        /** 점검용 */
        dbg: {
          V, X, Y, hill, OPT, F, sun, cam, go, rebuild, fresh, stackPos, DECO, NAME,
          get S() { return S; }, get Q() { return Q; }, get state() { return state; }, get scene() { return scene; }, get fps() { return fps; }, get flakeN() { return flakeN; }, get dq() { return dq; }, get lowFx() { return lowFx; },
          get remains() { return remains; }, get trails() { return trails; }, get demo() { return demo; }, get dirty() { return dirty; }, get T() { return T; },
          set act(v) { act = v; btnFace(); }, set idle(v) { lastTouch = T - v; nextDemo = 0; }, set touch(v) { lastTouch = T; },
          art: () => Object.keys(IMG),
        },
      };
    },
    start(ctx) { ctx.snw.start(); },
    stop(ctx) { ctx.snw.stop(); },
  });
})();
