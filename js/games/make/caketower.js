/* 케이크 탑 — 점토 빵집 탁자 위 접시에 케이크 층을 끌어다 높이 쌓고, 크림을 쭉 짜고 과일·초·가루로 꾸민 뒤, 큰 단추 하나로 한바탕!
   - 쌓기: 놓는 순간 '맞는 자리'로 살짝 붙음(place). 많이 삐뚤면 탑이 기우뚱 흔들리고, 받침 밖이면 미끄러져 떨어져 친구가 냠 먹음(틀림 없음)
   - 꾸미기: 짤주머니를 끌면 손가락을 따라 크림 줄(층마다 작은 그림판 한 장에 구움), 가루 통을 흔들면 솔솔, 과일·초는 톡 하거나 끌어서
   - 큰 장면(단추, 차례로 돌아감): ① 냠냠 잔치(아래층부터 베어 먹어 탑이 층층이 내려앉음) ② 촛불 후(어두워짐 → 후 → 폭죽) ③ 기우뚱 와르르(천천히 기울다 넘어짐, 친구들이 받아먹음)
     물리(matter-js, vendor/matter.min.js)는 ③ 에서 넘어지는 순간부터만 켬. 못 불러오면 간단한 튀기로 대신함
   - 좌표: 세상 단위(접시 폭 440, 큰 층 폭 300), 접시 윗면 y=0(위가 −). 화면 크기는 배율(V.s·V.z·V.f)만 바꿈
   - 그림: 층·크림·초·접시는 코드로 구운 점토 그림(베어 먹은 자국·색 바꾸기 때문). 배경·짤주머니·기린은 assets/caketower/, 친구는 assets/blocks/f-*, 과일은 assets/clay/
     진짜 그림이 오면 같은 이름으로 덮어씀 — tools/out/newgames4/phys/caketower/order.md */
"use strict";
(function () {
  const U = KP.u, A = KP.audio, TAU = Math.PI * 2;
  const DIR = "assets/caketower/", FDIR = "assets/blocks/", CDIR = "assets/clay/";
  const G = 1750, MAX = 16, ZMIN = 0.3, PLATE = 440, FSZ = 135, TSZ = 62;
  const EXTRA = ["plate", "shaker", "giraffe-wow"]; // 아직 안 온 그림: 파일이 들어오면 이름을 적음("plate", "shaker", "giraffe-wow") — 없는 파일을 찾으면 404 가 찍혀 자동 점검에 걸림. 없으면 코드 그림
  const BGE = { l: 0.4444, p: 0.58 }; // 배경 그림에서 탁자 끝(위에서 몇 %)
  // 층: w·h(세상 단위), ry = 윗면 타원 반높이, sq 네모 · donut 도넛 · mac 마카롱
  const KIND = {
    L: { w: 300, h: 92, ry: 26 }, M: { w: 230, h: 86, ry: 21 }, S: { w: 164, h: 80, ry: 16 },
    Q: { w: 210, h: 88, ry: 12, sq: 1 }, D: { w: 196, h: 64, ry: 8, donut: 1 }, C: { w: 150, h: 66, ry: 6, mac: 1 },
  };
  // 맛: 빵, 속 크림, 위 크림, (도넛 위·마카롱 색)
  const FLAV = [
    { body: [246, 164, 184], fill: [255, 244, 236], ice: [255, 226, 232], don: [255, 150, 182], mac: [250, 160, 186] }, // 딸기
    { body: [142, 94, 64], fill: [246, 226, 196], ice: [104, 64, 44], don: [112, 68, 46], mac: [150, 100, 70] }, // 초코
    { body: [247, 218, 150], fill: [255, 250, 240], ice: [255, 250, 238], don: [255, 246, 230], mac: [250, 222, 130] }, // 바닐라
    { body: [250, 200, 120], fill: [255, 250, 240], ice: [255, 252, 246], don: [168, 222, 236], mac: [160, 222, 200] }, // 무지개
  ];
  const BOW = [[244, 120, 130], [250, 176, 96], [250, 220, 110], [140, 206, 130], [120, 180, 236]];
  const TOPS = ["strawberry", "cherries", "cookie", "lollipop", "kiwi-fruit", "grapes", "candy", "tangerine", "peach", "star"];
  const CREAM = [[255, 250, 240], [255, 172, 194], [128, 82, 58], [250, 216, 112]];
  const SPRK = ["#ff6b8a", "#ffd04f", "#5fb8f0", "#8ad06a", "#b48de4", "#ffffff"];
  const CANDLE = [[255, 120, 140], [255, 200, 80], [120, 190, 240], [150, 215, 150], [200, 160, 240]];
  const FRIENDS = ["f-cat", "f-pig", "f-rabbit", "f-bear", "f-lion", "f-dog"];
  const ROWS = {
    l: [[["L", "M", "S", "Q", "D", "C"]], [["bag", "shaker", "candle", "t0", "t1", "t2", "t3", "t4"]]],
    p: [[["L", "M"], ["Q", "S"], ["D", "C"]], [["bag", "shaker", "candle"], ["t0", "t1", "t2"], ["t3", "t4"]]],
  };
  const ACTS = ["feast", "candle", "topple"], ACTN = { feast: "냠냠!", candle: "후~!", topple: "와르르!" };
  const tsize = (k) => (KIND[k] ? [KIND[k].w + 16, KIND[k].h + 2 * KIND[k].ry + 8] : k === "bag" ? [92, 128] : k === "shaker" ? [84, 118] : k === "candle" ? [62, 112] : [94, 94]);
  const W = (p) => KIND[p.k].w, H = (p) => KIND[p.k].h;
  const top = (p) => p.y - H(p) / 2, bot = (p) => p.y + H(p) / 2;
  const sh = (c, k) => "rgb(" + c.map((v) => Math.round(Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) * 1.6 : v * k)))).join(",") + ")";
  const ra = (c, a) => "rgba(" + c.join(",") + "," + a + ")";

  /* ---------- matter-js: 필요할 때만 ---------- */
  let mLoad = null;
  function loadMatter() {
    if (window.Matter) return Promise.resolve(window.Matter);
    if (!mLoad)
      mLoad = new Promise((res) => {
        const s = document.createElement("script");
        s.src = "vendor/matter.min.js";
        s.onload = () => res(window.Matter || null);
        s.onerror = () => { mLoad = null; s.remove(); res(null); };
        document.head.appendChild(s);
      });
    return mLoad;
  }
  /* ---------- 그림 ---------- */
  const IMG = {};
  let artWait = null;
  function loadArt() {
    if (artWait) return artWait;
    const L = [["bg-l", DIR], ["bg-p", DIR], ["bag", DIR], ["giraffe", DIR]].concat(EXTRA.map((n) => [n, DIR, 1]));
    FRIENDS.forEach((f) => ["", "-wow", "-cheer"].forEach((x) => L.push([f + x, FDIR])));
    TOPS.forEach((t) => L.push(["c:" + t, CDIR, 0, t]));
    artWait = Promise.all(L.map(([n, dir, opt, file]) => new Promise((res) => {
      if (IMG[n] || (opt && IMG[n] === 0)) return res();
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => { if (opt) IMG[n] = 0; else artWait = null; res(); }; // 아직 안 온 그림(opt)은 코드 그림으로, 나머지는 다음에 열 때 다시
      im.src = dir + (file || n) + ".webp";
    })));
    return artWait;
  }
  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  const rr = (q, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); };
  let sd = 1;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646; // 구울 때는 늘 같은 무늬
  /** 손으로 문지른 점토 결 (한 번만 만듦) */
  let grainC = null;
  function grain() {
    if (grainC) return grainC;
    const c = (grainC = canvas(420, 300)), q = c.getContext("2d");
    sd = 11; q.lineCap = "round";
    for (let i = 0; i < 230; i++) {
      const x = rnd() * 440 - 20, y = rnd() * 320 - 20, l = 14 + rnd() * 60, a = -0.45 + rnd() - 0.5, dk = i % 2;
      q.strokeStyle = dk ? "rgba(70,30,30," + (0.025 + rnd() * 0.05) + ")" : "rgba(255,255,255," + (0.03 + rnd() * 0.09) + ")";
      q.lineWidth = 0.8 + rnd() * (dk ? 1.4 : 3);
      q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 5, y + Math.sin(a) * l * 0.5 - 6, x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke();
    }
    for (let i = 0; i < 40; i++) { // 눌린 자국
      const x = rnd() * 420, y = rnd() * 300, r = 3 + rnd() * 5;
      q.fillStyle = "rgba(80,40,20,.06)"; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill();
      q.fillStyle = "rgba(255,255,255,.07)"; q.beginPath(); q.arc(x + r * 0.4, y + r * 0.5, r * 0.8, 0, TAU); q.fill();
    }
    return c;
  }
  const capsule = (q, x, y, a, l, w, col) => { q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = col; rr(q, -l / 2, -w / 2, l, w, w / 2); q.fill(); q.fillStyle = "rgba(255,255,255,.4)"; rr(q, -l / 2 + 1, -w / 2 + 0.6, l * 0.6, w * 0.35, w / 4); q.fill(); q.restore(); };

  /* ---------- 층 그림 (가운데 = 0,0, 단위 = 세상) ---------- */
  function paintRound(q, S, F, f) {
    const a = S.w / 2, t = -S.h / 2, b = S.h / 2, ry = S.ry;
    const body = () => { q.beginPath(); q.moveTo(-a, t); q.lineTo(-a, b); q.ellipse(0, b, a, ry, 0, Math.PI, 0, true); q.lineTo(a, t); q.ellipse(0, t, a, ry, 0, 0, Math.PI, true); q.closePath(); };
    const rim = (x) => t + ry * Math.sqrt(Math.max(0, 1 - (x / a) * (x / a)));
    let l = q.createLinearGradient(-a, 0, a, 0);
    l.addColorStop(0, sh(F.body, 1.02)); l.addColorStop(0.24, sh(F.body, 1.1)); l.addColorStop(0.62, sh(F.body, 0.97)); l.addColorStop(1, sh(F.body, 0.72));
    body(); q.fillStyle = l; q.fill();
    q.save(); body(); q.clip();
    if (f === 3) { // 무지개: 아래 띠부터 겹쳐 칠함
      for (let i = 4; i >= 0; i--) {
        const yb = t + (S.h * (i + 1)) / 5;
        q.fillStyle = sh(BOW[i], 1); q.beginPath(); q.moveTo(-a, t - ry); q.lineTo(-a, yb); q.ellipse(0, yb, a, ry, 0, Math.PI, 0, true); q.lineTo(a, t - ry); q.closePath(); q.fill();
      }
      l = q.createLinearGradient(-a, 0, a, 0);
      l.addColorStop(0, "rgba(255,255,255,.05)"); l.addColorStop(0.24, "rgba(255,255,255,.2)"); l.addColorStop(0.6, "rgba(90,30,50,0)"); l.addColorStop(1, "rgba(90,30,50,.3)");
      q.fillStyle = l; q.fillRect(-a, t - ry, S.w, S.h + ry * 2);
    } else { // 속 크림 한 줄 + 빵 구멍
      q.lineWidth = S.h * 0.13; q.strokeStyle = "rgba(70,30,20,.16)"; q.beginPath(); q.ellipse(0, 5, a, ry, 0, 0, Math.PI); q.stroke();
      q.strokeStyle = sh(F.fill, 1); q.beginPath(); q.ellipse(0, 1, a, ry, 0, 0, Math.PI); q.stroke();
      q.lineWidth = 2; q.strokeStyle = "rgba(255,255,255,.55)"; q.beginPath(); q.ellipse(0, 1 - S.h * 0.045, a, ry, 0, 0.3, Math.PI - 0.2); q.stroke();
      for (let i = 0; i < 16; i++) { const x = (rnd() * 2 - 1) * a * 0.92, y = (rnd() < 0.5 ? -1 : 1) * (S.h * 0.16 + rnd() * S.h * 0.26) + rim(x) - t; q.fillStyle = "rgba(80,35,20,.13)"; q.beginPath(); q.ellipse(x, y, 2 + rnd() * 3, 1.5 + rnd() * 2, 0, 0, TAU); q.fill(); }
    }
    // 위 크림이 앞으로 흘러내림 (그늘 먼저)
    const n = Math.round(S.w / 36), drips = [...Array(n)].map(() => 5 + rnd() * rnd() * 30);
    const ice = (dy) => {
      q.beginPath(); q.moveTo(-a, t - 2);
      for (let i = 0; i < n; i++) { const x0 = -a + (S.w * i) / n, x1 = -a + (S.w * (i + 1)) / n, xm = (x0 + x1) / 2; q.quadraticCurveTo(xm, rim(xm) + 7 + drips[i] * 1.7 + dy, x1, rim(x1) + (i === n - 1 ? -2 : 7) + dy); }
      q.ellipse(0, t, a, ry, 0, 0, Math.PI, true); q.closePath();
    };
    ice(5); q.fillStyle = "rgba(70,25,30,.2)"; q.fill();
    q.restore();
    l = q.createLinearGradient(-a, 0, a, 0);
    l.addColorStop(0, sh(F.ice, 1.04)); l.addColorStop(0.3, sh(F.ice, 1.1)); l.addColorStop(1, sh(F.ice, 0.8));
    ice(0); q.fillStyle = l; q.fill();
    for (let i = 0; i < n; i += 2) { const xm = -a + (S.w * (i + 0.42)) / n; q.fillStyle = "rgba(255,255,255,.5)"; q.beginPath(); q.ellipse(xm, rim(xm) + 6 + drips[i] * 0.5, 3, 2 + drips[i] * 0.2, 0, 0, TAU); q.fill(); }
    // 윗면
    l = q.createRadialGradient(-a * 0.4, t - ry * 0.4, 4, 0, t, a);
    l.addColorStop(0, sh(F.ice, 1.16)); l.addColorStop(1, sh(F.ice, 0.95));
    q.beginPath(); q.ellipse(0, t, a - 1, ry - 1, 0, 0, TAU); q.fillStyle = l; q.fill();
    q.lineWidth = 2.5; q.strokeStyle = "rgba(255,255,255,.55)"; q.beginPath(); q.ellipse(0, t, a - 4, ry - 3, 0, Math.PI * 0.95, Math.PI * 1.6); q.stroke();
    q.strokeStyle = "rgba(90,40,40,.1)"; q.beginPath(); q.ellipse(0, t, a - 3, ry - 2, 0, 0.1, Math.PI * 0.9); q.stroke();
    if (f === 3) for (let i = 0; i < 12; i++) { const an = rnd() * TAU, r = Math.sqrt(rnd()) * 0.82; capsule(q, Math.cos(an) * a * r, t + Math.sin(an) * ry * r, rnd() * 3, 11, 4.4, SPRK[i % 5]); }
  }
  function paintSquare(q, S, F, f) {
    const ex = 34, ey = -24, x0 = -S.w / 2 - ex / 2, y0 = -S.h / 2 - ey / 2, w = S.w, h = S.h;
    let l = q.createLinearGradient(x0, 0, x0 + w, 0);
    l.addColorStop(0, sh(F.body, 1.04)); l.addColorStop(0.3, sh(F.body, 1.1)); l.addColorStop(1, sh(F.body, 0.92));
    q.fillStyle = sh(F.body, 0.7); q.beginPath(); q.moveTo(x0 + w - 4, y0); q.lineTo(x0 + w + ex, y0 + ey); q.lineTo(x0 + w + ex, y0 + h + ey - 6); q.lineTo(x0 + w - 4, y0 + h); q.closePath(); q.fill(); // 옆면
    rr(q, x0, y0 - 6, w, h + 6, 9); q.fillStyle = l; q.fill();
    q.save(); rr(q, x0, y0 - 6, w, h + 6, 9); q.clip();
    if (f === 3) { for (let i = 0; i < 5; i++) { q.fillStyle = sh(BOW[i], 1); q.fillRect(x0, y0 + (h * i) / 5, w, h / 5 + 1); } l = q.createLinearGradient(x0, 0, x0 + w, 0); l.addColorStop(0, "rgba(255,255,255,.18)"); l.addColorStop(1, "rgba(90,30,50,.12)"); q.fillStyle = l; q.fillRect(x0, y0, w, h); }
    else {
      q.fillStyle = "rgba(70,30,20,.16)"; q.fillRect(x0, y0 + h * 0.47, w, h * 0.13); q.fillStyle = sh(F.fill, 1); q.fillRect(x0, y0 + h * 0.43, w, h * 0.13);
      q.fillStyle = "rgba(255,255,255,.5)"; q.fillRect(x0, y0 + h * 0.43, w, 2);
      for (let i = 0; i < 14; i++) { q.fillStyle = "rgba(80,35,20,.13)"; q.beginPath(); q.ellipse(x0 + rnd() * w, y0 + (rnd() < 0.5 ? 0.16 + rnd() * 0.22 : 0.62 + rnd() * 0.3) * h, 2 + rnd() * 3, 1.5 + rnd() * 2, 0, 0, TAU); q.fill(); }
    }
    q.restore();
    if (f !== 3) { q.fillStyle = sh(F.fill, 0.74); q.beginPath(); q.moveTo(x0 + w, y0 + h * 0.43); q.lineTo(x0 + w + ex, y0 + h * 0.43 + ey); q.lineTo(x0 + w + ex, y0 + h * 0.56 + ey); q.lineTo(x0 + w, y0 + h * 0.56); q.fill(); }
    // 윗면 + 앞·옆으로 흘러내린 크림
    const n = 6, drips = [...Array(n + 2)].map(() => 4 + rnd() * rnd() * 30);
    const ice = (dy) => {
      q.beginPath(); q.moveTo(x0 - 1, y0 - 4);
      for (let i = 0; i < n; i++) { const a0 = x0 + (w * i) / n, a1 = x0 + (w * (i + 1)) / n; q.quadraticCurveTo((a0 + a1) / 2, y0 + 7 + drips[i] * 1.7 + dy, a1, y0 + 6 + dy); }
      q.quadraticCurveTo(x0 + w + ex * 0.5, y0 + ey * 0.5 + 8 + drips[n] + dy, x0 + w + ex, y0 + ey + 5 + dy);
      q.lineTo(x0 + w + ex, y0 + ey); q.lineTo(x0 + ex, y0 + ey); q.closePath();
    };
    ice(5); q.fillStyle = "rgba(70,25,30,.18)"; q.fill();
    l = q.createLinearGradient(x0, 0, x0 + w + ex, 0);
    l.addColorStop(0, sh(F.ice, 1.05)); l.addColorStop(0.3, sh(F.ice, 1.1)); l.addColorStop(1, sh(F.ice, 0.82));
    ice(0); q.fillStyle = l; q.fill();
    q.fillStyle = sh(F.ice, 1.13); q.beginPath(); q.moveTo(x0 + 3, y0 - 3); q.lineTo(x0 + w - 2, y0 - 3); q.lineTo(x0 + w + ex - 4, y0 + ey + 2); q.lineTo(x0 + ex + 2, y0 + ey + 2); q.closePath(); q.fill();
    for (let i = 0; i < n; i += 2) { q.fillStyle = "rgba(255,255,255,.5)"; q.beginPath(); q.ellipse(x0 + (w * (i + 0.4)) / n, y0 + 7 + drips[i] * 0.5, 3, 2 + drips[i] * 0.2, 0, 0, TAU); q.fill(); }
    if (f === 3) for (let i = 0; i < 10; i++) { const v = rnd(); capsule(q, x0 + 14 + rnd() * (w - 26) + ex * v, y0 - 3 + (ey + 4) * v, rnd() * 3, 11, 4.4, SPRK[i % 5]); }
  }
  function paintDonut(q, S, F, f) {
    const a = S.w / 2, h = S.h, dough = [226, 170, 104];
    let l = q.createLinearGradient(0, -h / 2, 0, h / 2);
    l.addColorStop(0, sh(dough, 1.08)); l.addColorStop(0.55, sh(dough, 1)); l.addColorStop(1, sh(dough, 0.72));
    rr(q, -a, -h / 2 + 2, S.w, h + 4, h * 0.52); q.fillStyle = l; q.fill();
    l = q.createLinearGradient(-a, 0, a, 0); l.addColorStop(0, "rgba(255,255,255,.1)"); l.addColorStop(0.6, "rgba(80,30,20,0)"); l.addColorStop(1, "rgba(80,30,20,.22)");
    q.fillStyle = l; q.fill();
    q.strokeStyle = "rgba(255,236,190,.55)"; q.lineWidth = 3; q.beginPath(); q.moveTo(-a + 16, h * 0.2); q.quadraticCurveTo(0, h * 0.36, a - 16, h * 0.2); q.stroke(); // 허리의 밝은 띠
    const n = 9, wav = [...Array(n)].map(() => rnd() * 12);
    const ice = (dy) => {
      q.beginPath(); q.moveTo(-a + 5, -h * 0.02);
      for (let i = 0; i < n; i++) { const x0 = -a + 5 + ((S.w - 10) * i) / n, x1 = -a + 5 + ((S.w - 10) * (i + 1)) / n; q.quadraticCurveTo((x0 + x1) / 2, h * 0.1 + wav[i] + dy, x1, -h * 0.02 + dy); }
      q.bezierCurveTo(a - 2, -h * 0.42, a * 0.6, -h / 2 - 1, 0, -h / 2 - 1); q.bezierCurveTo(-a * 0.6, -h / 2 - 1, -a + 2, -h * 0.42, -a + 5, -h * 0.02); q.closePath();
    };
    ice(4); q.fillStyle = "rgba(80,30,20,.2)"; q.fill();
    l = q.createLinearGradient(-a, -h / 2, a, 0); l.addColorStop(0, sh(F.don, 1.1)); l.addColorStop(0.5, sh(F.don, 1)); l.addColorStop(1, sh(F.don, 0.8));
    ice(0); q.fillStyle = l; q.fill();
    q.fillStyle = sh(dough, 0.55); q.beginPath(); q.ellipse(0, -h * 0.27, S.w * 0.15, h * 0.1, 0, 0, TAU); q.fill(); // 구멍
    q.fillStyle = sh(F.don, 0.78); q.beginPath(); q.ellipse(0, -h * 0.25, S.w * 0.15, h * 0.085, 0, 0, Math.PI); q.fill();
    q.strokeStyle = "rgba(255,255,255,.6)"; q.lineWidth = 3; q.lineCap = "round"; q.beginPath(); q.moveTo(-a * 0.72, -h * 0.26); q.quadraticCurveTo(-a * 0.5, -h * 0.44, -a * 0.2, -h * 0.45); q.stroke();
    for (let i = 0; i < 13; i++) { const x = (rnd() * 2 - 1) * a * 0.82, y = -h * 0.36 + rnd() * h * 0.3; if (Math.abs(x) < S.w * 0.19 && y < -h * 0.12) continue; capsule(q, x, y, rnd() * 3, 11, 4.4, f === 1 ? "#fff6e6" : SPRK[i % 5]); }
  }
  function paintMac(q, S, F) {
    const a = S.w / 2, h = S.h, c = F.mac;
    let l = q.createLinearGradient(0, 0, 0, h / 2); l.addColorStop(0, sh(c, 0.92)); l.addColorStop(1, sh(c, 0.68));
    q.beginPath(); q.ellipse(0, h * 0.13, a, h * 0.36, 0, 0, Math.PI); q.closePath(); q.fillStyle = l; q.fill(); // 아래 과자
    for (let x = -a + 7; x < a - 3; x += 9) { q.fillStyle = sh(c, 0.84); q.beginPath(); q.arc(x, h * 0.14 + (x % 2), 5.5, 0, TAU); q.fill(); }
    l = q.createLinearGradient(-a, 0, a, 0); l.addColorStop(0, "#fffaf0"); l.addColorStop(1, "#e9d6bd");
    rr(q, -a + 7, -h * 0.1, S.w - 14, h * 0.24, 8); q.fillStyle = l; q.fill(); // 크림
    for (let x = -a + 7; x < a - 3; x += 9) { q.fillStyle = sh(c, 0.94); q.beginPath(); q.arc(x, -h * 0.07 - (x % 2), 5.5, 0, TAU); q.fill(); }
    l = q.createRadialGradient(-a * 0.4, -h * 0.4, 4, 0, -h * 0.1, a * 1.1); l.addColorStop(0, sh(c, 1.16)); l.addColorStop(0.6, sh(c, 1)); l.addColorStop(1, sh(c, 0.8));
    q.beginPath(); q.ellipse(0, -h * 0.07, a, h * 0.43, 0, Math.PI, 0); q.closePath(); q.fillStyle = l; q.fill(); // 위 과자
    q.fillStyle = "rgba(255,255,255,.45)"; q.beginPath(); q.ellipse(-a * 0.42, -h * 0.34, a * 0.22, h * 0.055, -0.25, 0, TAU); q.fill();
  }
  /** 짠 크림 한 알 (줄지어 겹치면 짤주머니 줄이 됨) */
  const CR = [];
  function creamBlob(i) {
    if (CR[i]) return CR[i];
    const c = (CR[i] = canvas(64, 64)), q = c.getContext("2d"), col = CREAM[i];
    q.fillStyle = "rgba(60,30,20,.2)"; q.beginPath(); q.arc(35, 37, 24, 0, TAU); q.fill();
    const l = q.createRadialGradient(24, 21, 3, 32, 32, 26);
    l.addColorStop(0, sh(col, 1.2)); l.addColorStop(0.55, sh(col, 1)); l.addColorStop(1, sh(col, 0.76));
    q.fillStyle = l; q.beginPath(); q.arc(32, 32, 24, 0, TAU); q.fill();
    q.lineCap = "round";
    [-0.5, 0.35, 1.2].forEach((a) => { // 별 깍지 골
      q.strokeStyle = "rgba(80,35,20,.13)"; q.lineWidth = 2.6; q.beginPath(); q.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6); q.lineTo(32 + Math.cos(a + 0.5) * 22, 32 + Math.sin(a + 0.5) * 22); q.stroke();
      q.strokeStyle = "rgba(255,255,255,.3)"; q.lineWidth = 1.8; q.beginPath(); q.moveTo(31 + Math.cos(a) * 6, 30 + Math.sin(a) * 6); q.lineTo(30 + Math.cos(a + 0.5) * 21, 30 + Math.sin(a + 0.5) * 21); q.stroke();
    });
    q.fillStyle = "rgba(255,255,255,.5)"; q.beginPath(); q.ellipse(23, 21, 7, 4, -0.6, 0, TAU); q.fill();
    return c;
  }
  /** 초 (바닥 가운데 = 24,116 / 심지 끝 = 24,14) */
  const CN = [];
  function candleSpr(i) {
    if (CN[i]) return CN[i];
    const c = (CN[i] = canvas(48, 124)), q = c.getContext("2d"), col = CANDLE[i % 5], w = 22, h = 92;
    q.translate(24, 116);
    q.fillStyle = "rgb(255,250,240)"; q.beginPath(); q.ellipse(0, 0, w * 0.86, w * 0.3, 0, 0, TAU); q.fill();
    const l = q.createLinearGradient(-w / 2, 0, w / 2, 0);
    l.addColorStop(0, sh(col, 1.05)); l.addColorStop(0.3, sh(col, 1.16)); l.addColorStop(0.62, sh(col, 0.98)); l.addColorStop(1, sh(col, 0.72));
    q.fillStyle = l; q.beginPath(); q.moveTo(-w / 2, 0); q.lineTo(-w / 2, -h + w / 2); q.arc(0, -h + w / 2, w / 2, Math.PI, 0); q.lineTo(w / 2, 0); q.quadraticCurveTo(0, w * 0.22, -w / 2, 0); q.closePath(); q.fill();
    q.save(); q.clip();
    q.strokeStyle = "rgba(255,255,255,.62)"; q.lineWidth = w * 0.3;
    for (let j = -1; j < 7; j++) { q.beginPath(); q.moveTo(-w, -j * h * 0.2); q.quadraticCurveTo(0, -j * h * 0.2 - w * 0.25, w, -j * h * 0.2 - w * 1.1); q.stroke(); }
    q.fillStyle = "rgba(60,20,10,.16)"; q.fillRect(w * 0.18, -h, w, h + w);
    q.restore();
    q.fillStyle = sh(col, 1.12); q.beginPath(); q.ellipse(-w * 0.2, -h + w * 0.55, w * 0.17, w * 0.42, 0, 0, TAU); q.ellipse(w * 0.22, -h + w * 0.4, w * 0.13, w * 0.26, 0, 0, TAU); q.fill();
    q.strokeStyle = "#5a4030"; q.lineWidth = 3; q.lineCap = "round"; q.beginPath(); q.moveTo(0, -h); q.lineTo(0, -h - 8); q.stroke();
    return c;
  }
  /** 가루 통 (임시 그림, 84×118) */
  let shakerC = null;
  function shakerSpr() {
    if (shakerC) return shakerC;
    const c = (shakerC = canvas(168, 236)), q = c.getContext("2d");
    q.scale(2, 2); sd = 5;
    let l = q.createLinearGradient(8, 0, 76, 0); l.addColorStop(0, "#fff2f6"); l.addColorStop(0.3, "#ffffff"); l.addColorStop(1, "#e7c9d6");
    rr(q, 10, 34, 64, 80, 16); q.fillStyle = l; q.fill();
    q.save(); rr(q, 14, 46, 56, 64, 12); q.clip();
    for (let i = 0; i < 60; i++) capsule(q, 14 + rnd() * 56, 52 + rnd() * 58, rnd() * 3, 9, 3.6, SPRK[i % 5]);
    q.restore();
    q.fillStyle = "rgba(255,255,255,.45)"; rr(q, 17, 44, 9, 58, 4.5); q.fill();
    l = q.createLinearGradient(8, 0, 76, 0); l.addColorStop(0, "#ffc3d4"); l.addColorStop(0.35, "#ffdbe6"); l.addColorStop(1, "#e88aa8");
    q.fillStyle = l; q.beginPath(); q.moveTo(8, 40); q.quadraticCurveTo(8, 6, 42, 6); q.quadraticCurveTo(76, 6, 76, 40); q.closePath(); q.fill();
    q.fillStyle = "rgba(120,40,70,.45)"; [[30, 20], [42, 15], [54, 20], [36, 29], [48, 29]].forEach(([x, y]) => { q.beginPath(); q.arc(x, y, 2.6, 0, TAU); q.fill(); });
    return c;
  }
  const FX = {};
  (function bakeFx() {
    const mk = (n, w, h, fn) => { const c = canvas(w, h); fn(c.getContext("2d")); FX[n] = c; };
    mk("dust", 64, 64, (q) => {
      [[32, 34, 22], [18, 40, 13], [47, 40, 13], [26, 22, 13], [42, 24, 11]].forEach(([x, y, r]) => {
        const l = q.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
        l.addColorStop(0, "#fffdf5"); l.addColorStop(0.7, "#f8ecd8"); l.addColorStop(1, "#e2cfae");
        q.fillStyle = l; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();
      });
    });
    mk("shade", 128, 128, (q) => {
      const l = q.createRadialGradient(64, 64, 8, 64, 64, 64);
      l.addColorStop(0, "rgba(70,36,10,.5)"); l.addColorStop(0.6, "rgba(70,36,10,.3)"); l.addColorStop(1, "rgba(70,36,10,0)");
      q.fillStyle = l; q.fillRect(0, 0, 128, 128);
    });
    [["glow", "255,232,150"], ["g0", "255,120,150"], ["g1", "255,214,90"], ["g2", "120,200,255"], ["g3", "150,230,140"], ["g4", "200,160,255"], ["smoke", "235,235,235"]].forEach(([n, c]) => mk(n, 64, 64, (q) => {
      const l = q.createRadialGradient(32, 32, 2, 32, 32, 32);
      l.addColorStop(0, "rgba(255,255,245,.95)"); l.addColorStop(0.3, "rgba(" + c + ",.55)"); l.addColorStop(1, "rgba(" + c + ",0)");
      q.fillStyle = l; q.fillRect(0, 0, 64, 64);
    }));
    mk("star", 64, 64, (q) => {
      q.translate(32, 33); q.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 27, a = (i / 10) * TAU - Math.PI / 2; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      q.closePath(); q.lineJoin = "round"; q.lineWidth = 7; q.strokeStyle = "#f2b83a"; q.stroke();
      const l = q.createRadialGradient(-6, -8, 2, 0, 0, 28); l.addColorStop(0, "#fff6c2"); l.addColorStop(1, "#ffcf4a");
      q.fillStyle = l; q.fill();
    });
  })();

  KP.game({
    id: "caketower",
    icon: "🧁",
    badge: "NEW",
    name: "케이크 탑",
    cat: "make",
    art: "clay",
    bubble: false,
    setup(ctx) {
      KP.css("caketower", `
        .ckt{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#e2a468;touch-action:none;user-select:none;-webkit-user-select:none}
        .cktCam{position:absolute;inset:0;transform-origin:50% 60%}
        .cktCam>*{position:absolute;inset:0;width:100%;height:100%}
        .cktCam>.cktBg{inset:auto;transform-origin:0 0;background:#f3d6c4 0 0/100% 100% no-repeat;will-change:transform}
        .cktCam>.cktAn{pointer-events:none;width:70px;height:70px;inset:auto}
        .cktBtn{position:absolute;border:0;padding:0;cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s,opacity .25s;touch-action:manipulation;font-family:inherit;color:#fff;
          background:radial-gradient(circle at 35% 25%,var(--h),var(--m) 60%,var(--d));box-shadow:inset 0 3px 4px rgba(255,255,255,.55),inset 0 -6px 8px rgba(0,0,0,.14),0 5px 8px rgba(90,50,10,.35)}
        .cktBtn:active{transform:scale(.9)}
        .cktBtn canvas,.cktBtn img{pointer-events:none;width:80%;height:80%;object-fit:contain}
        .cktBtn.off{opacity:0;pointer-events:none}
        .cktGo{--h:#ffd9e4;--m:#ff8fb0;--d:#e75f8d;width:var(--b);height:var(--b);right:10px;bottom:10px}
        .cktGo canvas{margin-top:-17%}
        .cktGo b{position:absolute;left:-4%;right:-4%;bottom:6%;font-size:calc(var(--b)*.215);font-weight:normal;line-height:1;text-align:center;text-shadow:0 2px 0 #b03a66,0 0 5px #b03a66,2px 0 0 #b03a66,-2px 0 0 #b03a66}
        .cktGo.ready{animation:cktP 1.5s ease-in-out infinite}
        @keyframes cktP{0%,60%,100%{transform:none}70%{transform:scale(1.1) rotate(-4deg)}80%{transform:scale(1.02) rotate(4deg)}90%{transform:scale(1.06)}}
        .cktGo.ready:active{animation:none;transform:scale(.9)}
        .cktTab{--h:#fff5cf;--m:#ffd66e;--d:#efa83a;width:var(--t);height:var(--t);left:10px;bottom:10px}
        .cktShot{--h:#eef9ff;--m:#a9d8f6;--d:#62a8dd;width:var(--c);height:var(--c);right:10px;top:10px}
        .cktShot>*{width:62%;height:62%}
        .cktShot.pulse{animation:cktP 1.6s ease-in-out infinite}
        .cktEnd{position:absolute;left:0;right:0;top:26%;display:flex;justify-content:center;gap:7%;pointer-events:none;opacity:0;transition:opacity .3s}
        .cktEnd .cktBtn{position:relative;width:var(--e);height:var(--e);pointer-events:none}
        .cktEnd.on{opacity:1}
        .cktEnd.on .cktBtn{pointer-events:auto;animation:cktIn .45s cubic-bezier(.3,1.6,.5,1) backwards}
        .cktEnd.on .cktBtn+.cktBtn{animation-delay:.12s}
        @keyframes cktIn{from{transform:scale(.2)}}
        .cktEnd canvas{width:92%;height:92%;border-radius:50%}
        .cktAgain{--h:#e4f7cf;--m:#9dd56d;--d:#63a83c}
        .cktNew{--h:#f1e5ff;--m:#c6a6f3;--d:#9a72d6}
        .cktFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:cktF .42s ease-out forwards}
        @keyframes cktF{from{opacity:.85}to{opacity:0}}
        .cktCard{position:absolute;left:50%;top:42%;width:min(56%,340px);border:8px solid #fff;border-radius:10px;box-shadow:0 8px 18px rgba(60,30,10,.4);pointer-events:none;animation:cktC 1.9s ease-in forwards}
        @keyframes cktC{0%{transform:translate(-50%,-50%) scale(.3) rotate(8deg);opacity:0}12%{transform:translate(-50%,-50%) scale(1.05) rotate(-4deg);opacity:1}70%{transform:translate(-50%,-50%) scale(1) rotate(-4deg);opacity:1}100%{transform:translate(-140%,-170%) scale(.1) rotate(-30deg);opacity:0}}
      `);
      const host = U.el("div", "ckt"), cam = U.el("div", "cktCam"), bg = U.el("div", "cktBg"), cv = document.createElement("canvas"), an = U.el("div", "cktAn");
      cam.append(bg, cv, an);
      const go = U.btn("", "cktBtn cktGo"), tab = U.btn("", "cktBtn cktTab"), shot = U.btn(KP.ui("camera", "📸"), "cktBtn cktShot");
      const endBox = U.el("div", "cktEnd"), again = U.btn("", "cktBtn cktAgain"), fresh = U.btn("", "cktBtn cktNew");
      go.setAttribute("aria-label", "큰 장면 보기");
      tab.setAttribute("aria-label", "케이크와 꾸미기 바꾸기");
      shot.setAttribute("aria-label", "사진 찍기");
      again.setAttribute("aria-label", "다시 세우기");
      fresh.setAttribute("aria-label", "새로 하기");
      endBox.append(again, fresh);
      host.append(cam, tab, go, shot, endBox);
      ctx.body.appendChild(host);
      let g = cv.getContext("2d");

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, s: 80, z: 1, zt: 1, f: 1, fS: 1, cam: 0, camT: 0, fb: 1, cx: 0, gy: 0, gy0: 0, gyS: 0, yE: 0, bg: { x: 0, y: 0, w: 1, h: 1 }, d: 1, r: 1, port: false, low: false, slots: [], bt: 100, tb: 70 };
      let P = []; // 층: {id,k,f,x,y,a, ox,oy,vy,fall,hold, sq,sv, m(받침 여유), deco[], tops[], dc(크림·가루 그림판), eatL,eatR, body,dyn,pv,caught}
      let loose = []; // 미끄러져 떨어진 층
      let nid = 1, page = 0, tray = [], state = "off", act = 0, round = 0, scene = "";
      let sway = 0, swayV = 0, shake = 0, punch = 0, T = 0, clock = 0, seq = [], slow = 1, slowT = 0, acc = 0, tilt = 0, pivot = 0;
      let dim = 0, dimT = 0, wind = 0, finger = null, fingerT = -9, lastTouch = 0, lastTalk = -99, talked = "", hiSaid = false, maxH = 0;
      let fps = 60, dq = 0, lastDraw = 0, M = null, eng = null, wallB = [], wasCam = "", wasBg = "";
      let lean = null, snap = null, snapData = null, snapSaved = false, rev = 0, shotRev = -1, saving = false, endT = 0, lastFin = -1, flames = [], plateC = null, crumbs = [];
      const drags = new Map(), parts = [];
      const friends = FRIENDS.map((k, i) => ({ k, i, sx: 0, sy: 0, ss: 0, goal: null, hop: 0, wow: 0, cheer: 0, sq: 0, sv: 0, run: 0, lunge: 0, dir: 1, cream: [], busy: 0, show: true, roll: 0 }));
      const gir = { y: 0, vy: 0, wow: 0, tiltA: 0, col: null };
      const K = () => V.s * V.z * V.f; // 세상 100 단위의 화면 px
      const X = (x) => V.cx + (x * K()) / 100, Y = (y) => V.gy + (y * K()) / 100;
      const iX = (x) => ((x - V.cx) / K()) * 100, iY = (y) => ((y - V.gy) / K()) * 100;
      const bX = (x) => V.cx + (x - V.cx) * V.fb, bY = (y) => V.gy + (y - V.gy0) * V.fb; // 배경 위의 자리
      const topY = () => P.reduce((m, p) => Math.min(m, top(p)), 0);
      const topPiece = () => P.reduce((b, p) => (!b || top(p) < top(b) - 1 || (Math.abs(top(p) - top(b)) <= 1 && Math.abs(p.x) < Math.abs(b.x)) ? p : b), null);
      const baseHalf = () => P.reduce((m, p) => Math.max(m, Math.abs(p.x) + W(p) / 2), 160);
      const stack = () => P.slice().sort((a, b) => (Math.abs(bot(b) - bot(a)) > 0.5 ? bot(b) - bot(a) : a.x - b.x)); // 아래부터
      const unit = () => (V.s * V.d) / 100;
      const at = (t, fn) => seq.push({ t: clock + t, fn });
      const shown = () => friends.filter((f) => f.show);

      /** 말: 서로 자르지 않게 (force 는 장면이 바뀔 때만) */
      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        if (t === talked && T - lastTalk < 2.5) return;
        lastTalk = T; talked = t;
        ctx.tell(t);
      }
      /** 앞말이 끝나길 잠깐(wait 초) 기다렸다 말함 */
      function talkNext(t, wait) {
        if (wait > 0 && KP.voice.busy()) at(0.08, () => talkNext(t, wait - 0.08));
        else talk(t, true);
      }

      /* ================= 소리 ================= */
      const snd = {
        chompT: 0,
        land(w, h) {
          A.note([196, 220, 247, 262, 294, 330, 392, 440, 494, 523, 587, 659][Math.min(11, Math.round(h / 95))], { inst: "marimba", dur: 0.22, vol: 0.22 });
          A.tone(w > 250 ? 90 : 130, { to: 58, dur: 0.11, vol: 0.24 });
          A.noise({ dur: 0.05, vol: 0.08, lp: 700 });
        },
        squish(v = 1) { A.tone(U.randf(420, 560), { to: 230, dur: 0.07, vol: 0.05 * v }); A.noise({ dur: 0.04, vol: 0.035 * v, bp: 1400, q: 1 }); },
        chomp() {
          const n = performance.now();
          if (n - snd.chompT < 45) return;
          snd.chompT = n;
          A.tone(U.randf(230, 300), { to: 120, dur: 0.07, vol: 0.2, type: "triangle" });
          A.noise({ dur: 0.06, vol: 0.14, bp: U.randf(700, 1300), q: 1.2 });
        },
        giggle(p = 1, when = 0) {
          for (let i = 0; i < 6; i++) {
            const f = (560 + (i % 2) * 70 - i * 14) * p;
            A.tone(f, { to: f * 0.78, dur: 0.085, vol: 0.08, type: "triangle", when: when + i * 0.105 });
            A.tone(f * 2.02, { to: f * 1.6, dur: 0.05, vol: 0.022, when: when + i * 0.105 });
          }
        },
        boing(f = 200) { A.tone(f, { to: f * 2.6, dur: 0.2, vol: 0.16, type: "triangle" }); },
        creak(v = 1) { A.tone(150, { to: 118, dur: 0.32, vol: 0.1 * v, type: "triangle" }); A.tone(303, { to: 240, dur: 0.3, vol: 0.035 * v }); },
        thud() { A.kick({ vol: 0.45 }); A.noise({ dur: 0.1, vol: 0.08, lp: 500 }); },
        crash() {
          A.kick({ vol: 0.7 });
          A.noise({ dur: 0.5, vol: 0.14, lp: 1400 });
          for (let i = 0; i < 7; i++) A.note(U.pick([262, 330, 392, 440, 523]), { inst: "marimba", dur: 0.2, vol: 0.12, when: 0.05 + i * 0.07 + Math.random() * 0.04 });
        },
        burp() { A.tone(120, { to: 64, dur: 0.38, vol: 0.26, type: "triangle" }); A.tone(180, { to: 96, dur: 0.3, vol: 0.08, when: 0.03 }); },
      };

      /* ================= 그림 굽기 ================= */
      const spr = new Map();
      const clearSpr = () => { spr.clear(); plateC = null; P.forEach((p) => (p.dc = p.cc = null)); };
      /** 층 한 장: {c, x, y, w, h} (x,y = 그림 왼쪽 위, 단위 = 세상) */
      function sprite(k, f) {
        const id = k + f;
        let o = spr.get(id);
        if (o) return o;
        const S = KIND[k], u = unit(), l = S.w / 2 + (S.sq ? 26 : 8), r = S.w / 2 + (S.sq ? 26 : 8), t = S.h / 2 + S.ry + (S.sq ? 22 : 8), b = S.h / 2 + S.ry + (S.sq ? 12 : 8);
        const c = canvas((l + r) * u, (t + b) * u), q = c.getContext("2d");
        q.setTransform(u, 0, 0, u, l * u, t * u);
        sd = 3 + k.charCodeAt(0) * 7 + f * 131;
        (S.donut ? paintDonut : S.mac ? paintMac : S.sq ? paintSquare : paintRound)(q, S, FLAV[f], f);
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.8;
        q.drawImage(grain(), (f * 37) % 90, (f * 23) % 60, 320, 220, 0, 0, 320 * u, 220 * u);
        spr.set(id, (o = { c, x: -l, y: -t, w: l + r, h: t + b }));
        return o;
      }
      /** 그림을 쓸 크기로 줄여 둠 */
      function small(n, hUnits) {
        const id = n + "@" + hUnits;
        let o = spr.get(id);
        if (o) return o;
        const im = IMG[n];
        if (!im) return null;
        const h = Math.min(im.height, (hUnits * V.s * V.d) / 100 * 1.25), w = (h * im.width) / im.height, c = canvas(w, h), q = c.getContext("2d");
        q.imageSmoothingQuality = "high";
        q.drawImage(im, 0, 0, c.width, c.height);
        o = { f: c, w: (hUnits * im.width) / im.height, h: hUnits };
        spr.set(id, o);
        return o;
      }
      /** 접시 (임시 그림: 코드로 구움) */
      function plate() {
        if (plateC) return plateC;
        const u = unit(), w = PLATE + 30, h = 120, c = (plateC = canvas(w * u, h * u)), q = c.getContext("2d");
        q.setTransform(u, 0, 0, u, (w / 2) * u, 52 * u);
        if (IMG.plate) { q.drawImage(IMG.plate, -w / 2, -52, w, h); return c; }
        const a = PLATE / 2, ry = 40;
        q.fillStyle = "#d8c4c0"; q.beginPath(); q.ellipse(0, 12, a - 4, ry, 0, 0, TAU); q.fill(); // 두께
        q.fillStyle = "#f0a9bd"; q.beginPath(); q.ellipse(0, 22, a * 0.42, ry * 0.5, 0, 0, TAU); q.fill(); // 굽
        let l = q.createLinearGradient(-a, 0, a, 0); l.addColorStop(0, "#fffdf8"); l.addColorStop(0.35, "#ffffff"); l.addColorStop(1, "#e6dbd6");
        q.fillStyle = l; q.beginPath(); q.ellipse(0, 0, a, ry, 0, 0, TAU); q.fill();
        l = q.createRadialGradient(-a * 0.3, -ry * 0.3, 10, 0, 0, a * 0.8); l.addColorStop(0, "#fbf4ee"); l.addColorStop(1, "#eadfd9");
        q.fillStyle = l; q.beginPath(); q.ellipse(0, 2, a * 0.8, ry * 0.74, 0, 0, TAU); q.fill();
        for (let i = 0; i < 44; i++) { const an = (i / 44) * TAU; q.fillStyle = "#f6b6c8"; q.beginPath(); q.ellipse(Math.cos(an) * a * 0.92, Math.sin(an) * ry * 0.9, 3.4, 2.2, 0, 0, TAU); q.fill(); }
        q.strokeStyle = "rgba(255,255,255,.8)"; q.lineWidth = 3; q.beginPath(); q.ellipse(0, 0, a - 3, ry - 2, 0, Math.PI * 0.95, Math.PI * 1.55); q.stroke();
        q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.6; q.drawImage(grain(), 0, 0, c.width, c.height);
        return c;
      }
      /** 층에 붙은 크림·가루를 그림판 한 장에 (층마다, 필요할 때만 다시 그림) */
      const DM = 26, DT = 54, DB = 34;
      function blob(q, p, e) {
        const x = e[1] + W(p) / 2 + DM, y = e[2] + H(p) / 2 + DT;
        if (e[0] < 4) { const r = 15 + ((e[1] * 7 + e[2] * 13) & 3); q.drawImage(creamBlob(e[0]), x - r, y - r, r * 2, r * 2); }
        else capsule(q, x, y, (e[1] * 0.37 + e[2] * 0.71) % 3.14, 11, 4.4, SPRK[e[0] - 4]);
      }
      function decoOf(p) {
        if (p.dc) return p.dc;
        const u = unit(), c = (p.dc = canvas((W(p) + DM * 2) * u, (H(p) + DT + DB) * u)), q = c.getContext("2d");
        q.setTransform(u, 0, 0, u, 0, 0);
        p.deco.forEach((e) => blob(q, p, e));
        return c;
      }
      function addDeco(p, t, dx, dy) {
        const e = [t, Math.round(U.clamp(dx, -W(p) / 2 - 8, W(p) / 2 + 8)), Math.round(U.clamp(dy, -H(p) / 2 - 36, H(p) / 2 + 14))];
        p.deco.push(e); p.dt = T; p.cc = null;
        if (p.deco.length > 80) { p.deco.splice(0, 8); p.dc = null; return; }
        const q = decoOf(p).getContext("2d"), u = unit();
        q.setTransform(u, 0, 0, u, 0, 0);
        blob(q, p, e);
      }

      /** 먼지·별·부스러기 — 모두 세상 단위 */
      const spot = (x, y, sp, u) => {
        if (u < 0) return { x: x + U.randf(-14, 14) * (1 + sp * 2), y, vx: U.randf(-190, 190) * sp, vy: -U.randf(30, 190) * sp };
        const a = Math.PI * (1.08 - 1.16 * u), r = U.randf(12, 55) * sp, v = U.randf(150, 330) * sp;
        return { x: x + Math.cos(a) * r, y: y - Math.sin(a) * r, vx: Math.cos(a) * v * 1.15, vy: -Math.sin(a) * v - 40 };
      };
      function puff(x, y, n, sp = 1, kind = "dust", col) {
        for (let i = 0; i < n && parts.length < 150; i++)
          parts.push({ kind, col: col || (kind === "crumb" ? U.pick(["#f6d896", "#f2a6b8", "#8e5e40", "#fff6e8"]) : null), ...spot(x, y, sp, kind === "star" ? (i + Math.random()) / n : -1), r: kind === "crumb" ? U.randf(5, 11) : U.randf(16, 34) * (kind === "star" ? 1.1 : 1), a: U.randf(0, 6), va: U.randf(-6, 6), t: 0, life: U.randf(0.5, 0.95) * (kind === "dust" ? 1 : 1.4), g: kind === "dust" ? -40 : kind === "crumb" ? 1500 : 700 });
      }
      const fly = (o) => { if (parts.length < 170) parts.push(Object.assign({ kind: "crumb", r: 8, a: 0, va: 0, t: 0, life: 1, g: 1500, vx: 0, vy: 0 }, o)); };
      function firework(x, y, c) {
        A.sfx("boom"); A.sfx("sparkle");
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + Math.random() * 0.3, v = U.randf(260, 520); fly({ kind: "spark", col: "g" + c, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: U.randf(16, 26), life: U.randf(0.8, 1.2), g: 260, drag: 2.2 }); }
        fly({ kind: "spark", col: "glow", x, y, r: 90, life: 0.35, g: 0 });
      }
      const confetti = (n) => { for (let i = 0; i < n; i++) fly({ kind: "conf", col: U.pick(SPRK), x: iX(Math.random() * V.W), y: iY(-20 - Math.random() * 60), vx: U.randf(-60, 60), vy: U.randf(120, 260), r: U.randf(7, 12), a: U.randf(0, 6), va: U.randf(-8, 8), life: 2.6, g: 90 }); };

      /* ================= 화면 배치 ================= */
      function layout() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        V.W = w; V.H = h; V.port = w < h * 0.95;
        const low = (V.low = !V.port && h < 420);
        V.gy0 = V.gy = h * (V.port ? 0.585 : low ? 0.63 : 0.675);
        V.gyS = h * (V.port ? 0.83 : 0.875);
        V.s = V.port ? Math.min(w * 0.2, h * 0.1) : low ? h * 0.135 : Math.min(h * 0.125, w * 0.075);
        V.cx = w * 0.5;
        V.d = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][dq]);
        setRes(); clearSpr();
        // 배경: 탁자 끝이 접시 뒤쪽에 오게, 물러날 여유만큼 크게 깔아 둠
        const pic = V.port ? { w: 2, h: 3, e: BGE.p } : { w: 4, h: 3, e: BGE.l };
        const k = Math.max(w / pic.w, h / pic.h) * (V.port ? 1.5 : 1.3), bw = pic.w * k, bh = pic.h * k;
        const y0 = Math.min(0, Math.max(h - bh, V.gy0 - V.s * (V.port ? 2.2 : 1.8) - pic.e * bh));
        bg.style.backgroundImage = 'url("' + DIR + (V.port ? "bg-p" : "bg-l") + '.webp")';
        V.bg = { x: (w - bw) / 2, y: y0, w: bw, h: bh };
        V.yE = y0 + pic.e * bh;
        [["left", V.bg.x], ["top", y0], ["width", bw], ["height", bh]].forEach(([n, v]) => (bg.style[n] = v + "px"));
        V.bt = V.port ? Math.min(100, w * 0.24) : low ? 78 : Math.min(140, h * 0.19);
        V.tb = V.port ? 70 : low ? 62 : Math.min(92, h * 0.125);
        host.style.setProperty("--b", V.bt + "px");
        host.style.setProperty("--t", V.tb + "px");
        host.style.setProperty("--c", (low ? 48 : 58) + "px");
        host.style.setProperty("--e", (V.port ? Math.min(118, w * 0.3) : low ? 86 : Math.min(150, h * 0.2)) + "px");
        // 구경하는 친구들 (x: 화면 비율, up: 접시 선에서 위로 V.s 단위, 크기)
        const spots = V.port ? [[0.09, 1.7, 0.95], [0.25, 2.0, 0.85], [0.62, 2.0, 0.85], [0.92, 1.7, 0.95], [0, 0, 1], [0, 0, 1]]
          : [[0.065, -0.15, 1.5], [0.155, 0.6, 1.3], [0.245, 1.25, 1.12], [0.765, 1.25, 1.12], [0.85, 0.6, 1.3], [0.94, -0.15, 1.5]];
        friends.forEach((f, i) => { f.u = spots[i][0]; f.up = spots[i][1]; f.sc0 = spots[i][2]; f.show = !V.port || i < 4; f.side = spots[i][0] < 0.5 ? -1 : 1; });
        gir.u = V.port ? 0.78 : 0.665;
        slots();
        fitZoom(true);
        aim(); setCam(V.cam);
        friends.forEach((f) => { const d = want(f); f.sx = d[0]; f.sy = d[1]; f.ss = d[2]; });
        gir.y = girY();
        walls();
      }
      function setRes() {
        const w = Math.round(V.W * V.d), h = Math.round(V.H * V.d);
        V.r = V.d;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      }
      /** 장면 카메라 c(0 쌓기 → 1 큰 장면): 재료 줄이 사라진 만큼 탁자를 내리고 다가감. 배경도 같이 움직임 */
      function setCam(c) {
        V.cam = c;
        const e = c * c * (3 - 2 * c);
        V.f = 1 + (V.fS - 1) * e; V.gy = V.gy0 + (V.gyS - V.gy0) * e;
        setBg();
      }
      /** 탑이 높아져 카메라가 물러나면(V.z) 배경도 조금 작아짐. 화면이 비지 않을 만큼까지만 */
      function setBg() {
        const base = (1 - (1 - V.z) * 0.45) * (1 + (V.f - 1) * 0.6);
        const need = Math.max(V.gy / (V.gy0 - V.bg.y), (V.H - V.gy) / (V.bg.y + V.bg.h - V.gy0), V.cx / (V.cx - V.bg.x), (V.W - V.cx) / (V.bg.x + V.bg.w - V.cx));
        V.fb = Math.max(base, need);
        const t = "translate(" + (bX(V.bg.x) - V.bg.x).toFixed(1) + "px," + (bY(V.bg.y) - V.bg.y).toFixed(1) + "px) scale(" + V.fb.toFixed(4) + ")";
        if (t !== wasBg) bg.style.transform = wasBg = t;
      }
      /** 큰 장면 때 얼마나 다가갈지 (wide: 옆으로 보여야 하는 폭, 세상 단위) */
      function aim(wide = 420) {
        const k = Math.min(V.port ? 1.25 : 1.2, ((V.gyS - 14) * 100) / V.s / (-topY() + 110), ((V.cx - 6) * 100) / V.s / wide);
        V.fS = U.clamp(k / V.z, 0.3, 1.7);
      }
      function fitZoom(now) {
        const room = (V.gy0 - V.H * 0.03) / V.s;
        V.zt = Math.max(ZMIN, Math.min(1, (room * 100) / (-topY() + 96)));
        if (now) V.z = V.zt;
      }
      let colN = U.rand(4), topN = U.rand(10);
      const nextV = (k) => (KIND[k] ? (colN = (colN + 1 + U.rand(2)) % 4) : k === "bag" ? U.rand(4) : k === "candle" ? U.rand(5) : k[0] === "t" ? TOPS[(topN = (topN + 1) % TOPS.length)] : 0);
      function slots() {
        const R = ROWS[V.port ? "p" : "l"][page], w = V.W, h = V.H, y0 = V.gy0 + V.s * (V.port ? 0.62 : V.low ? 0.5 : 0.66), room = h - 6 - y0;
        const span = (i) => (V.port && i < R.length - 1 ? [8, w - 8] : [V.tb + 18, w - V.bt - 18]), sum = (a) => a.reduce((m, v) => m + v, 0);
        let sc = (V.s / 100) * 0.95, cw, rh;
        for (let n = 0; n < 60; n++, sc *= 0.97) {
          cw = R.map((r) => r.map((k) => Math.max(64, tsize(k)[0] * sc + 6)));
          rh = R.map((r) => Math.max(64, Math.max(...r.map((k) => tsize(k)[1])) * sc + 8));
          if (V.port) rh[rh.length - 1] = Math.max(rh[rh.length - 1], V.bt + 6);
          if (sum(rh) <= room && cw.every((r, i) => sum(r) <= span(i)[1] - span(i)[0])) break;
        }
        const extra = Math.max(0, room - sum(rh)) / R.length, cells = [];
        let y = y0;
        R.forEach((r, i) => {
          const [a, b] = span(i), gap = Math.max(0, b - a - sum(cw[i])) / r.length, hh = rh[i] + extra;
          let x = a;
          r.forEach((k, j) => { const ww = cw[i][j] + gap; cells.push({ k, x: x + ww / 2, y: y + hh / 2, w: ww, h: hh, sc, by: y + hh - extra / 2 - 5 }); x += ww; });
          y += hh;
        });
        V.slots = cells; V.trayY = y0;
        tray = cells.map((s, i) => (tray[i] && tray[i].k === s.k ? tray[i] : { k: s.k, v: nextV(s.k), pop: -i * 0.06 }));
      }

      /* ================= 쌓기 계산 ================= */
      /** x 에 놓으면 멈추는 자리: {y, sup[], m(받침 여유 0..1, 음수면 받침 밖), mid} */
      function rest(p, x, list) {
        const w = W(p), l = x - w / 2, r = x + w / 2;
        let ty = 0;
        for (const o of list) { if (o !== p && Math.min(r, o.x + W(o) / 2) - Math.max(l, o.x - W(o) / 2) > 6) ty = Math.min(ty, top(o)); }
        let sl = -PLATE / 2 - 20, sr = PLATE / 2 + 20;
        const sup = [];
        if (ty < 0) {
          sl = 1e9; sr = -1e9;
          for (const o of list) {
            if (o === p || Math.abs(top(o) - ty) > 1) continue;
            const a = Math.max(l, o.x - W(o) / 2), b = Math.min(r, o.x + W(o) / 2);
            if (b - a > 6) { sl = Math.min(sl, a); sr = Math.max(sr, b); sup.push(o); }
          }
        }
        return { y: ty - H(p) / 2, sup, m: Math.min(x - sl, sr - x) / (w / 2), mid: (sl + sr) / 2 };
      }
      /** 놓을 자리: 받침 가운데가 가까우면 가운데로 살짝 붙고, 아슬아슬하면 안쪽으로 조금 밀어 줌 */
      function place(p, x) {
        const w = W(p), L = P.filter((o) => o !== p);
        x = U.clamp(x, -PLATE / 2 - 40, PLATE / 2 + 40);
        let r = rest(p, x, L);
        if (r.sup.length === 1 && Math.abs(x - r.sup[0].x) < 36) x = r.sup[0].x;
        else if (!r.sup.length) { const lim = Math.max(0, PLATE / 2 - w / 2) + 18; x = Math.abs(x) < 34 ? 0 : U.clamp(x, -lim, lim); }
        r = rest(p, x, L);
        if (r.m < 0 && r.m > -0.3) { x += Math.sign(r.mid - x) * (-r.m * (w / 2) + 10); r = rest(p, x, L); }
        return Object.assign(r, { x });
      }
      function newPiece(k, f) { return { id: nid++, k, f, x: 0, y: 0, a: 0, ox: 0, oy: 0, vy: 0, fall: false, hold: 0, sq: 0, sv: 0, sc: 1, m: 1, deco: [], tops: [], dc: null, eatL: 0, eatR: 0 }; }
      function settleAt(p, r, hop) {
        const ox = p.x + p.ox, oy = p.y + p.oy;
        if (!P.includes(p)) P.push(p);
        p.x = r.x; p.y = r.y; p.a = 0; p.m = r.m;
        p.ox = ox - r.x; p.oy = oy - r.y; p.fall = true;
        p.vy = hop ? -Math.sqrt(2 * G * (Math.max(0, p.oy) + 90)) : 60;
      }
      const topDy = (p, k) => -H(p) / 2 - (k === "candle" ? -4 : TSZ * 0.3);
      function landed(p) {
        p.sv = -6;
        const hgt = -bot(p);
        if (state === "show") { snd.thud(); puff(p.x, bot(p), 2, 0.5, "crumb"); return; }
        if (p.quiet) { p.quiet = 0; A.note(A.SCALE[Math.min(11, Math.round(hgt / 95))], { inst: "marimba", dur: 0.18, vol: 0.14 }); return; }
        const r = rest(p, p.x, P.filter((o) => top(o) >= bot(p) - 1)); // 내 아래 것만 받침
        p.m = r.m;
        snd.land(W(p), hgt);
        puff(p.x - W(p) * 0.42, bot(p), 2, 0.5); puff(p.x + W(p) * 0.42, bot(p), 2, 0.5);
        r.sup.forEach((o) => {
          o.sv = -2.5;
          if (o.deco.some((e) => e[0] < 4 && e[2] < -H(o) / 2 + 30)) { snd.squish(2); for (let i = 0; i < 4; i++) fly({ kind: "cream", col: 0, x: p.x + (i % 2 ? 1 : -1) * W(p) * 0.46, y: bot(p), vx: (i % 2 ? 1 : -1) * U.randf(80, 220), vy: -U.randf(60, 200), r: U.randf(7, 12), life: 0.7 }); }
          // 위에 얹혀 있던 과일·초는 새 층 위로 폴짝
          for (let i = o.tops.length - 1; i >= 0; i--) { const t = o.tops[i]; if (t.top && Math.abs(o.x + t.dx - p.x) < W(p) / 2 + 4) { o.tops.splice(i, 1); t.dx = U.clamp(o.x + t.dx - p.x, -W(p) / 2 + 16, W(p) / 2 - 16); t.dy = topDy(p, t.k); t.s = -0.5; t.v = 5; p.tops.push(t); } }
        });
        if (state === "build") {
          if (r.m < 0) return slideOff(p, Math.sign(p.x - r.mid) || 1);
          if (r.m < 0.4) { swayV += Math.sign(p.x - r.mid) * 1.7; talk("기우뚱!"); snd.creak(); shown().forEach((f) => (f.wow = 1.2)); }
          else if (hgt > 80) swayV += (Math.random() < 0.5 ? -1 : 1) * Math.min(1.2, 0.3 + hgt / 600);
          const hh = -topY();
          if (hh > maxH + 1) { maxH = hh; gir.wow = 1.1; gir.vy -= V.s * 2; if (hh > 300) A.tone(520, { to: 780, dur: 0.12, vol: 0.07 }); }
          if (hh > 520 && !hiSaid) { hiSaid = true; talk("우와, 높다!"); shown().forEach((f) => { f.wow = 2; f.hop = 1; }); puff(gir.wx || 0, top(p), 5, 1, "star"); }
          else if (Math.random() < 0.5) cheerOne();
          fitZoom(); save(); ready();
        }
      }
      const cheerOne = () => { const L = shown().filter((f) => !f.goal); if (L.length) { const f = U.pick(L); f.hop = 1; f.wow = 1.1; } };
      /** 받침 밖에 놓은 층: 미끄러져 탁자로 떨어지고 가까운 친구가 달려와 먹음 */
      function slideOff(p, dir) {
        P = P.filter((q) => q !== p);
        loose.push({ p, dir, vx: dir * U.randf(170, 250), vy: -160, va: dir * U.randf(2.2, 3.4), st: 0, t: 0 });
        p.tops.splice(0).forEach((t) => popTop(p, t));
        A.sfx("slide"); talk("기우뚱!"); shown().forEach((f) => (f.wow = 1.2));
        resettle(); fitZoom(); save(); ready();
      }
      function popTop(p, t, vx) {
        fly({ kind: "top", col: t.k === "candle" ? "candle" : t.k, c: t.c, x: p.x + p.ox + t.dx, y: p.y + p.oy + t.dy, vx: vx == null ? U.randf(-260, 260) : vx, vy: -U.randf(260, 520), r: TSZ / 2, va: U.randf(-9, 9), life: 1.5, g: 1500, bounce: 1 });
      }
      /** 층이 빠진 뒤: 위에 있던 것들이 아래로 내려앉음 (quiet: 장면 중 — 미끄러져 떨어지지는 않음) */
      function resettle(quiet) {
        const done = [];
        let off = null;
        stack().forEach((p) => {
          const r = rest(p, p.x, done);
          if (Math.abs(r.y - p.y) > 0.5) { p.oy += p.y - r.y; p.y = r.y; if (!p.fall) { p.fall = true; p.vy = 0; } }
          p.m = r.m;
          if (!quiet && r.m < 0 && !off) off = [p, Math.sign(p.x - r.mid) || 1];
          else done.push(p);
        });
        if (off) slideOff(off[0], off[1]);
      }

      /* ================= 꾸미기 ================= */
      /** 세상 자리 → 가장 가까운 층 (pad 안쪽) */
      function near(wx, wy, pad) {
        let best = null, bd = pad;
        P.forEach((p) => {
          if (p.fall && Math.abs(p.oy) > 60) return;
          const d = Math.hypot(Math.max(0, Math.abs(wx - p.x) - W(p) / 2), Math.max(0, top(p) - KIND[p.k].ry - wy, wy - bot(p)));
          if (d < bd || (d === bd && best && top(p) < top(best))) { bd = d; best = p; }
        });
        return best;
      }
      function cream(col, wx, wy) {
        const p = near(wx, wy, 34);
        if (!p) { if (Math.random() < 0.3) fly({ kind: "cream", col, x: wx, y: wy, vy: 60, r: 11, life: 0.6 }); return false; }
        addDeco(p, col, wx - p.x, wy - p.y);
        if (Math.random() < 0.5) p.sv -= 0.4;
        rev++;
        return true;
      }
      function addTop(p, k, c, dx, dy, onTop) {
        const t = { k, c, dx: U.clamp(dx, -W(p) / 2 + 14, W(p) / 2 - 14), dy: onTop ? topDy(p, k) : U.clamp(dy, -H(p) / 2 + 6, H(p) / 2 - 10), top: onTop ? 1 : 0, s: -0.6, v: 6, lit: 0 };
        p.tops.push(t);
        if (p.tops.length > 7) popTop(p, p.tops.shift());
        p.sv = -3;
        A.sfx("pop"); A.note(U.pick(["E5", "G5", "A5", "C6"]), { inst: "marimba", dur: 0.2, vol: 0.16 });
        puff(p.x + t.dx, p.y + t.dy, 3, 0.6, "star");
        if (Math.random() < 0.5) cheerOne();
        save();
        return t;
      }
      function dropTop(k, c, wx, wy, auto) {
        const p = auto ? topPiece() : near(wx, wy, 80);
        if (!p) { fly({ kind: "top", col: k, c, x: wx, y: wy, vx: U.randf(-80, 80), vy: -200, r: TSZ / 2, va: U.randf(-6, 6), life: 1.3, g: 1500, bounce: 1 }); A.sfx("boing"); return; }
        if (auto) { // 빈 자리를 골라 맨 위에
          const w2 = W(p) / 2 - 22, c5 = [-0.8, -0.4, 0, 0.4, 0.8].map((v) => v * w2).filter((x) => !p.tops.some((t) => t.top && Math.abs(t.dx - x) < 30));
          return addTop(p, k, c, c5.length ? U.pick(c5) : U.randf(-w2, w2), 0, true);
        }
        return addTop(p, k, c, wx - p.x, wy - p.y, k === "candle" || wy < top(p) + 16);
      }
      /** 톡: 맨 위층 앞 테두리를 따라 물결로 한 줄 */
      function autoPipe(col) {
        const p = topPiece();
        if (!p) return noCake();
        const S = KIND[p.k], a = S.w / 2 - 10, n = Math.round((a * 2) / 11);
        for (let i = 0; i <= n; i++) at(i * 0.016, () => {
          if (!P.includes(p)) return;
          const dx = -a + (2 * a * i) / n, e = S.sq || S.mac || S.donut ? 0 : S.ry * Math.sqrt(Math.max(0, 1 - (dx / (S.w / 2)) * (dx / (S.w / 2))));
          addDeco(p, col, dx, -S.h / 2 + e + Math.sin(i * 1.1) * 4 - 2);
          if (i % 3 === 0) snd.squish(1.6);
          if (i === n) { p.sv = -3; rev++; save(); }
        });
      }
      function autoSprinkle(wx, wy) {
        const p = topPiece();
        if (!p) return noCake();
        A.noise({ dur: 0.16, vol: 0.1, hp: 3000 }); A.noise({ dur: 0.16, vol: 0.1, hp: 3000, when: 0.2 });
        for (let i = 0; i < 16; i++) sprinkleTo(p, wx == null ? p.x + U.randf(-60, 60) : wx, wy == null ? top(p) - 240 : wy, i * 0.03);
      }
      function sprinkleTo(p, x, y, wait = 0) {
        const S = KIND[p.k], dx = U.randf(-1, 1) * (S.w / 2 - 14), dy = -S.h / 2 + U.randf(-0.6, 0.5) * S.ry;
        fly({ kind: "spk", col: U.rand(6), x, y, tx: p.x + dx, ty: p.y + dy, pid: p.id, dx, dy, t: -wait, life: U.randf(0.28, 0.42), r: 6, a: U.randf(0, 3), va: 8, g: 0 });
      }
      function noCake() { A.sfx("boing"); talk("높이 높이 쌓아요!"); if (page) flip(); tray.forEach((t, i) => (t.wig = T + i * 0.07)); }

      /* ================= 물리 (기우뚱 와르르 때만) ================= */
      function initWorld() {
        if (eng || !M) return;
        eng = M.Engine.create({ positionIterations: 6, velocityIterations: 5 });
        eng.gravity.y = 1; eng.gravity.scale = G / 1e6;
        M.Events.on(eng, "collisionStart", (e) => {
          for (const c of e.pairs) {
            const a = c.bodyA, b = c.bodyB, v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
            if (v < 2.2) continue;
            if (performance.now() - snd.chompT > 40) { snd.chompT = performance.now(); A.tone(U.randf(110, 190), { to: 70, dur: 0.07, vol: Math.min(0.2, 0.04 + v * 0.012) }); A.noise({ dur: 0.04, vol: Math.min(0.1, 0.02 + v * 0.006), lp: 900 }); }
            if ((!a.piece || !b.piece) && v > 5) { const o = a.piece ? a : b; puff(o.position.x, 10, 2, 0.6, Math.random() < 0.5 ? "crumb" : "dust"); }
          }
        });
      }
      function walls() {
        if (!eng) return;
        const l = iX(10), r = iX(V.W - 10), o = { isStatic: true, friction: 0.7, restitution: 0.15 };
        M.Composite.remove(eng.world, wallB);
        wallB = [M.Bodies.rectangle(0, 214, 30000, 400, o), M.Bodies.rectangle(l - 200, -3000, 400, 9000, { ...o, friction: 0 }), M.Bodies.rectangle(r + 200, -3000, 400, 9000, { ...o, friction: 0 })];
        M.Composite.add(eng.world, wallB);
      }
      function setBody(p, v) {
        if (!eng) { p.v = v; return; }
        const b = M.Bodies.rectangle(p.x, p.y, W(p), H(p), { chamfer: { radius: 12 }, friction: 0.55, frictionStatic: 0.8, restitution: 0.22, frictionAir: 0.012 });
        M.Body.setAngle(b, p.a);
        M.Body.setVelocity(b, { x: v[0], y: v[1] }); M.Body.setAngularVelocity(b, v[2]);
        b.piece = p; p.body = b; p.pv = null;
        M.Composite.add(eng.world, b);
      }
      function dropBody(p) { if (p.body) { if (eng) M.Composite.remove(eng.world, p.body); p.body = null; } }
      function stepWorld(dt) {
        acc += dt * slow;
        const h = 1 / 60;
        let n = 0;
        while (acc >= h && n++ < 4) {
          acc -= h;
          P.forEach((p) => {
            if (!p.dyn || p.caught) return;
            p.pv = [p.x, p.y, p.a];
            if (p.body) return;
            const v = p.v; // 물리 파일이 없을 때: 간단히 튀어 떨어지기
            v[1] += G / 3600; p.x += v[0]; p.y += v[1]; p.a += v[2];
            const fl = 14 - H(p) / 2;
            if (p.y > fl) { p.y = fl; if (v[1] > 3) snd.thud(); v[1] *= -0.3; v[0] *= 0.7; v[2] *= 0.5; }
            p.x = U.clamp(p.x, iX(30), iX(V.W - 30));
          });
          if (eng) { M.Engine.update(eng, 1000 / 60); P.forEach((p) => { if (p.dyn && p.body) { p.x = p.body.position.x; p.y = p.body.position.y; p.a = p.body.angle; } }); }
        }
        if (n > 4) acc = 0;
      }

      /* ================= 손가락 ================= */
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * V.W, ((e.clientY - r.top) / r.height) * V.H]; };
      function hit(x, y) {
        const wx = iX(x), wy = iY(y), pad = Math.max(0, (30 / K()) * 100 - 20);
        let best = null, bd = 1e9;
        P.forEach((p) => {
          if (p.fall && Math.abs(p.oy) > 120) return;
          const d = Math.hypot(Math.max(0, Math.abs(wx - p.x) - W(p) / 2), Math.max(0, Math.abs(wy - p.y) - H(p) / 2 - 8));
          if (d <= pad && d < bd) { bd = d; best = p; }
        });
        return best;
      }
      const friendAt = (x, y) => shown().filter((f) => Math.abs(x - f.sx) < Math.max(32, f.ss * 0.45) && y < f.sy + 10 && y > f.sy - f.ss - 6).sort((a, b) => Math.abs(a.sx - x) - Math.abs(b.sx - x))[0];
      function down(e) {
        e.preventDefault();
        A.unlock();
        lastTouch = T;
        const [x, y] = pos(e);
        finger = [x, y]; fingerT = T;
        if (state !== "build") return tickle(x, y);
        if (drags.size > 1 || drags.has(e.pointerId)) return;
        const D = { x, y, sx: x, sy: y, moved: false, tilt: 0, lift: e.pointerType === "mouse" ? 0.15 : 0.5, n: 0 };
        const si = V.slots.findIndex((s) => Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2);
        const pc = y < V.trayY ? hit(x, y) : null, fr = friendAt(x, y);
        if (si >= 0 && tray[si].pop > 0.4) {
          const t = tray[si], sl = V.slots[si];
          if (KIND[t.k]) {
            const n = P.length + loose.length + [...drags.values()].filter((d) => d.p && d.from === "tray").length;
            if (n >= MAX) { t.wig = T; A.sfx("boing"); talk("우와, 높다!", true); U.replay(go, "bump"); return; }
            const p = newPiece(t.k, t.v);
            p.sc = sl.sc / (K() / 100); p.x = iX(sl.x); p.y = iY(sl.by) - (H(p) / 2) * p.sc;
            D.p = p; D.from = "tray";
          } else { D.tool = t.k; D.v = t.v; D.wx = iX(sl.x); D.wy = iY(sl.by - tsize(t.k)[1] * sl.sc * 0.5); D.from = "tray"; D.sc = sl.sc / (K() / 100); }
          D.si = si; tray[si] = { k: t.k, v: t.k === "bag" ? (t.v + 1) % 4 : nextV(t.k), pop: -0.25 };
          A.sfx("pick");
        } else if (pc) {
          if ([...drags.values()].some((d) => d.p === pc)) return;
          D.p = pc; D.from = "tower"; pc.sv = -4;
          A.note(U.pick(["C5", "E5", "G5", "A5"]), { inst: "marimba", dur: 0.2, vol: 0.18 }); snd.squish(1.5);
        } else if (fr) { fr.hop = 1; fr.wow = 1.2; fr.sv = -5; snd.giggle(0.8 + fr.i * 0.11); return; }
        else if (Math.abs(x - gir.sx) < V.s * 0.6 && y > gir.y - V.s * 0.7 && y < bY(V.yE)) { gir.vy -= V.s * 5; gir.wow = 1; snd.boing(150); return; }
        else { A.sfx("tap2"); puff(iX(x), iY(y), 3, 0.5, y < V.gy - V.s ? "star" : "dust"); cheerOne(); return; }
        drags.set(e.pointerId, D);
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      }
      function move(e) {
        const [x, y] = pos(e);
        finger = [x, y]; fingerT = T;
        const D = drags.get(e.pointerId);
        if (!D) return;
        lastTouch = T;
        if (!D.moved && Math.hypot(x - D.sx, y - D.sy) > 11) { D.moved = true; if (D.from === "tower") pull(D); }
        D.x = x; D.y = y; D.fresh = true;
      }
      function pull(D) { // 탑에서 빼기 → 위에 얹힌 것은 내려앉음
        const p = D.p;
        if (!P.includes(p)) { D.p = null; return; }
        D.orig = p.x;
        P = P.filter((q) => q !== p);
        p.fall = false; p.ox = p.oy = 0;
        A.sfx("pick");
        resettle();
        fitZoom();
      }
      function up(e) {
        const D = drags.get(e.pointerId);
        if (!D) return;
        drags.delete(e.pointerId);
        lastTouch = T;
        if (state !== "build") return;
        const cancel = e.type === "pointercancel";
        if (D.tool) {
          if (cancel) return;
          if (D.tool === "bag") { if (!D.moved) autoPipe(D.v); else save(); }
          else if (D.tool === "shaker") { if (!D.moved) autoSprinkle(); }
          else dropTop(D.tool === "candle" ? "candle" : D.v, D.v, D.wx, D.wy, !D.moved);
          return;
        }
        const p = D.p;
        if (!p || (D.from === "tower" && !D.moved)) return;
        if (!D.moved) { // 톡: 저절로 맨 위에 폴짝
          if (cancel) return gone(p);
          const tp = topPiece(), r = place(p, tp ? tp.x + U.randf(-9, 9) : 0);
          settleAt(p, r, true);
          return;
        }
        if ((cancel && D.from !== "tower") || D.y > V.trayY + V.s * 0.5) return gone(p); // 앞쪽 재료 줄에 놓으면 치움
        settleAt(p, place(p, p.x));
      }
      function gone(p) {
        A.sfx("slide"); puff(p.x + p.ox, p.y + p.oy, 4, 0.6);
        p.tops.splice(0).forEach((t) => popTop(p, t));
        P = P.filter((q) => q !== p);
        resettle(); fitZoom(); save(); ready();
      }
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      function cancelDrags() {
        drags.forEach((D) => { const p = D.p; if (!p || (D.from === "tower" && !D.moved)) return; if (D.orig != null) { settleAt(p, place(p, D.orig)); p.ox = p.oy = 0; p.fall = false; } });
        drags.clear();
      }
      function tickle(x, y) { // 장면 중에도 만지면 반응
        const fr = friendAt(x, y), wx = iX(x), wy = iY(y);
        if (fr) { fr.hop = 1; fr.sv = -5; snd.giggle(0.8 + fr.i * 0.11); }
        else if (scene === "candle" && dim > 0.2) { wind = Math.max(wind, 0.5); A.noise({ dur: 0.18, vol: 0.08, bp: 900, bpTo: 2400, q: 0.8 }); for (let i = 0; i < 4; i++) fly({ kind: "wind", x: wx, y: wy, vx: U.randf(-300, 300), vy: -U.randf(100, 400), r: 16, life: 0.5, g: 0 }); }
        else {
          const p = scene === "topple" && P.find((q) => q.dyn && q.body && Math.hypot(q.x - wx, q.y - wy) < W(q) * 0.6);
          if (p) { M.Body.setVelocity(p.body, { x: U.randf(-4, 4), y: -12 }); M.Body.setAngularVelocity(p.body, U.randf(-0.15, 0.15)); snd.boing(260); }
          else { A.sfx("tap2"); puff(wx, wy, 4, 0.7, "star"); }
        }
      }
      function ready() { go.classList.toggle("ready", state === "build" && P.length >= 3); shot.classList.toggle("off", !(state === "build" ? P.length : state === "end" && snap)); }

      /* ================= 큰 장면 ================= */
      // 치우는 동안 누르고 있던 손가락이, 막 돌아온 단추를 누른 셈이 되지 않게
      let pressAt = 0, backAt = 0;
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);
      const meant = (e) => !e.isTrusted || e.pointerType === "" || pressAt >= backAt;
      ctx.tap(go, (e) => meant(e) && play());
      function goFace() {
        const k = ACTS[act], c = canvas(120, 120), q = c.getContext("2d");
        go.innerHTML = "";
        if (k === "feast") { const im = IMG["f-pig-wow"]; if (im) q.drawImage(im, 8, 8, 104, 104); q.drawImage(creamBlob(0), 62, 58, 30, 30); q.drawImage(creamBlob(0), 30, 66, 22, 22); }
        else if (k === "candle") {
          q.drawImage(candleSpr(2), 44, 24, 36, 93);
          q.drawImage(FX.glow, 28, -6, 68, 68);
          q.fillStyle = "#ffb03a"; q.beginPath(); q.moveTo(62, 2); q.bezierCurveTo(74, 16, 72, 34, 62, 34); q.bezierCurveTo(52, 34, 50, 16, 62, 2); q.fill();
          q.fillStyle = "#fff4b0"; q.beginPath(); q.ellipse(62, 25, 4.5, 8, 0, 0, TAU); q.fill();
        } else [["L", 0, 60, 96, 0.05], ["M", 2, 66, 60, 0.2], ["S", 1, 78, 28, 0.38]].forEach(([kk, f, x, y, a]) => { const s = sprite(kk, f), z = 0.3; q.save(); q.translate(x, y); q.rotate(a); q.drawImage(s.c, s.x * z, s.y * z, s.w * z, s.h * z); q.restore(); });
        const b = document.createElement("b");
        b.textContent = ACTN[k];
        go.append(c, b);
      }
      function play() {
        if (state !== "build") return;
        if (!P.length) { noCake(); shown().forEach((f, i) => at(i * 0.06, () => { f.hop = 1; f.wow = 1; })); return; }
        cancelDrags();
        loose.forEach((l) => { if (l.f) l.f.goal = null; }); loose = [];
        P.forEach((p) => { p.fall = false; p.ox = p.oy = 0; p.sc = 1; p.hold = 0; });
        snapData = ser(); snap = shoot(); snapSaved = shotRev === rev;
        state = "show"; scene = ACTS[act]; seq = []; clock = 0;
        ctx.hint(null);
        go.classList.add("off"); go.classList.remove("ready"); tab.classList.add("off"); shot.classList.add("off");
        V.camT = 1;
        shown().forEach((f, i) => at(0.1 + i * 0.07, () => { f.hop = 1; f.wow = 3; }));
        ({ feast, candle, topple })[scene]();
      }
      /** 친구들이 탑 양옆으로 우르르 */
      function gather(gap = V.port ? 56 : 70, step = V.port ? 82 : 108) {
        const b = baseHalf(), n = [0, 0];
        shown().forEach((f) => { const s = f.side < 0 ? 0 : 1; f.goal = { x: f.side * (b + gap + n[s]++ * step), y: 10 + n[s] * 3 }; f.dir = -f.side; });
      }
      const mouth = (f) => [f.goal.x + f.dir * FSZ * 0.2, f.goal.y - FSZ * 0.5];
      function splat(f, col = 0) { f.cream.push({ x: U.randf(-24, 24), y: U.randf(6, 30), r: U.randf(7, 12), c: col }); if (f.cream.length > 4) f.cream.shift(); }
      function chomp(f, x, y) { f.lunge = 1; f.sv = -4; snd.chomp(); puff(x, y, 4, 0.8, "crumb"); if (Math.random() < 0.6) splat(f, Math.random() < 0.7 ? 0 : 1); }

      /* ① 냠냠 잔치: 아래층부터 양쪽에서 베어 먹어 탑이 층층이 내려앉음 */
      function feast() {
        aim(baseHalf() + (V.port ? 30 + 2 * 82 : 80 + 3 * 108));
        talk("냠냠냠!", true);
        gather();
        const n0 = P.length, bites = n0 === 1 ? 6 : 4, iv = n0 === 1 ? 0.3 : U.clamp(6.4 / (n0 * bites), 0.075, 0.24);
        let first = true;
        const next = () => {
          const p = stack()[0];
          if (!p) return at(0.25, feastEnd);
          for (let b = 0; b < bites; b++) at(b * iv, () => {
            const side = b % 2 ? 1 : -1, L = shown().filter((f) => f.side === side), f = L[Math.floor(b / 2) % L.length], amt = W(p) / bites;
            if (side < 0) p.eatL += amt; else p.eatR += amt;
            const ex = p.x + side * (W(p) / 2 - (side < 0 ? p.eatL : p.eatR));
            if (f) chomp(f, ex, p.y);
            p.sv = -2; swayV += side * 0.5;
            p.tops = p.tops.filter((t) => (t.dx > -W(p) / 2 + p.eatL + 6 && t.dx < W(p) / 2 - p.eatR - 6 ? true : (popTop(p, t, side * U.randf(120, 320)), false)));
            if (first) { first = false; punch = 0.7; shake = 6; at(0.1, () => talkNext("앙!", 1.2)); }
          });
          at(bites * iv, () => {
            P = P.filter((q) => q !== p);
            crumbs.push(...[...Array(5)].map(() => [p.x + U.randf(-1, 1) * W(p) * 0.4, U.randf(-10, 14), U.randf(4, 9), U.pick(["#f6d896", "#f2a6b8", "#8e5e40", "#fff6e8"])]));
            resettle(true);
            if (P.length) { snd.thud(); shake = Math.max(shake, 5); shown().forEach((f) => (f.sv = -3)); }
            next();
          });
        };
        at(0.95, next);
      }
      function feastEnd() {
        const L = shown();
        L.forEach((f, i) => { f.wow = 0; f.cheer = 2.4; at(i * 0.08, () => (f.hop = 1)); if (f.cream.length < 2) splat(f); });
        talkNext("배불러요!", 1);
        const v = (lastFin = (lastFin + 1 + U.rand(2)) % 3), f = U.pick(L);
        if (v === 0) at(1.0, () => { // 꺼억 → 옆 친구들이 밀려 폴짝
          snd.burp(); f.sv = 9; f.cheer = 0; f.wow = 1.2; shake = 5;
          L.forEach((q) => { if (q !== f) { q.hop = 1; q.goal.x += Math.sign(q.goal.x - f.goal.x || 1) * 60; } });
          puff(f.goal.x, f.goal.y - FSZ * 0.6, 6, 1.2, "star");
          at(0.5, () => snd.giggle(1.2));
        });
        else if (v === 1) at(0.8, () => { // 딸기가 머리에 콩
          fly({ kind: "top", col: "strawberry", x: f.goal.x, y: f.goal.y - FSZ * 3.4, vy: 200, r: TSZ / 2, va: 5, life: 0.62, g: 1700, onEnd: () => { f.sv = -9; f.hat = "strawberry"; A.sfx("pop"); snd.giggle(1.1, 0.05); talkNext("콩!", 0.5); puff(f.goal.x, f.goal.y - FSZ, 5, 1, "star"); } });
        });
        else at(0.9, () => { L.forEach((q, i) => at(i * 0.07, () => { q.roll = 0.0001; })); A.sfx("whoosh"); at(0.6, () => { snd.giggle(0.9); snd.giggle(1.3, 0.2); talkNext("하하하!", 0.5); }); }); // 다 같이 데구르르
        at(2.7, over);
      }

      /* ② 촛불 후: 초에 불 → 어두워짐 → 다 같이 후 → 폭죽 */
      const candlesOf = () => P.flatMap((p) => p.tops.filter((t) => t.k === "candle").map((t) => [p, t]));
      function candle() {
        aim(baseHalf() + (V.port ? 30 + 2 * 82 : 80 + 3 * 108));
        gather();
        let C = candlesOf();
        if (!C.length) { const p = topPiece(), n = W(p) > 200 ? 3 : W(p) > 160 ? 2 : 1; for (let i = 0; i < n; i++) at(0.15 + i * 0.16, () => addTop(p, "candle", U.rand(5), ((i - (n - 1) / 2) * W(p) * 0.5) / Math.max(1, n - 1 || 1), 0, true)); }
        at(0.75, () => {
          C = candlesOf();
          dimT = 0.56; A.sfx("whoosh");
          C.forEach(([p, t], i) => at(0.25 + i * Math.min(0.22, 1 / C.length), () => { t.lit = 1; t.pop = 1; A.note(A.SCALE[Math.min(11, 4 + i)], { inst: "bell", dur: 0.5, vol: 0.16 }); }));
          const t1 = 0.25 + Math.min(1.1, C.length * 0.22) + 0.35;
          at(t1 - 0.2, () => talk("하나, 둘, 셋!", true));
          const blow = (t0, relit) => {
            at(t0, () => { shown().forEach((f) => { f.sv = 7; f.wow = 1.6; }); A.tone(240, { to: 620, dur: 0.55, vol: 0.09 }); }); // 숨을 크게
            at(t0 + 0.6, () => {
              wind = 1; shake = 4;
              A.noise({ dur: 0.7, vol: 0.2, bp: 600, bpTo: 2600, q: 0.7, attack: 0.05 });
              shown().forEach((f) => { f.lunge = 1; f.sv = -6; const m = mouth(f); for (let i = 0; i < 5; i++) fly({ kind: "wind", x: m[0], y: m[1], vx: f.dir * U.randf(500, 900), vy: -U.randf(60, 60 + Math.min(900, -topY()) * 0.9), r: U.randf(12, 20), life: U.randf(0.4, 0.7), g: 0 }); });
              const lit = candlesOf().filter(([, t]) => t.lit), keep = relit && lit.length > 1 ? U.pick(lit) : null;
              lit.forEach(([p, t], i) => at(0.12 + i * Math.min(0.12, 0.6 / lit.length), () => { t.lit = 0; t.smoke = 1; A.tone(900, { to: 400, dur: 0.06, vol: 0.05 }); fly({ kind: "smoke", x: p.x + t.dx, y: p.y + t.dy - 90, vy: -90, vx: U.randf(-20, 20), r: 18, life: 0.9, g: -60 }); }));
              if (keep) at(1.15, () => { keep[1].lit = 1; keep[1].pop = 1; A.sfx("sparkle"); talkNext("다시 켜졌네!", 0.6); shown().forEach((f) => (f.wow = 1.5)); });
            });
          };
          const trick = round % 2 === 1 && C.length > 1;
          blow(t1 + 1.25, trick);
          if (trick) blow(t1 + 4.1, false);
          at(t1 + (trick ? 5.6 : 2.75), party);
        });
      }
      function party() {
        dimT = 0; wind = 0;
        const hh = Math.max(380, -topY() + 200), b = baseHalf() + 260;
        [0, 0.28, 0.5, 0.85, 1.1, 1.45].forEach((t, i) => at(t, () => { firework(U.randf(-b, b), -hh * U.randf(0.55, 1.05), i % 5); shake = 3; }));
        confetti(36); at(0.7, () => confetti(24));
        stack().forEach((p, i) => at(0.1 + i * 0.05, () => (p.sv = -5)));
        shown().forEach((f, i) => { f.cheer = 2.6; at(i * 0.09, () => (f.hop = 1)); at(0.9 + i * 0.09, () => (f.hop = 1)); });
        talkNext("우와아!", 0.8); snd.giggle(1.1, 0.4);
        at(2.6, over);
      }

      /* ③ 기우뚱 와르르: 천천히 기울다 넘어지고, 친구들이 떨어지는 조각을 받아먹음 */
      function topple() {
        const com = P.reduce((a, p) => a + p.x * W(p), 0) / P.reduce((a, p) => a + W(p), 0), dir = Math.abs(com) > 8 ? Math.sign(com) : U.pick([-1, 1]);
        const hh = -topY(), n = P.length, span = U.clamp(hh * 0.95, 320, V.port ? 460 : 1500), b = baseHalf();
        aim(Math.max(V.port ? 400 : 520, b + span + (V.port ? 60 : 150)));
        talk("기우뚱!", true);
        pivot = dir * Math.max(60, Math.min(b, W(stack()[0]) / 2) * 0.8);
        // 넘어질 쪽에 넷, 반대쪽에 둘
        const L = shown(), far = L.filter((f) => f.side === dir), nearS = L.filter((f) => f.side !== dir), F = far.concat(nearS.splice(0, Math.max(0, L.length - 2 - far.length)));
        F.forEach((f, i) => { f.goal = { x: dir * (b + 110 + ((i + 0.3) / F.length) * span), y: 10 + (i % 2) * 6 }; f.dir = -dir; f.wow = 4; });
        nearS.forEach((f, i) => { f.goal = { x: -dir * (b + 100 + i * 120), y: 10 }; f.dir = dir; f.wow = 4; });
        const t0 = clock;
        lean = () => { const t = Math.min(1, (clock - t0) / 2.1); tilt = dir * (t * t * 0.24 + Math.sin(t * 11) * 0.028 * (1 - t)); }; // 기우뚱… 기우뚱… (그림만 기울임)
        [0.2, 0.85, 1.45].forEach((t, i) => at(t, () => { snd.creak(1 + i * 0.4); shake = 2 + i; }));
        at(2.1, () => {
          initWorld(); walls();
          const om = dir * (n < 3 ? 2.6 : 1.25), c = Math.cos(tilt), s = Math.sin(tilt);
          P.forEach((p) => {
            const rx = p.x - pivot, ry = p.y;
            p.x = pivot + rx * c - ry * s; p.y = rx * s + ry * c; p.a = tilt; p.dyn = true; p.fall = false; p.ox = p.oy = 0;
            const qx = p.x - pivot, qy = p.y;
            setBody(p, [(-om * qy) / 60 + (n < 3 ? dir * 5 : 0), (om * qx) / 60 - (n < 3 ? 11 : 0), om / 60 + U.randf(-0.02, 0.02)]);
            p.tops.splice(0).forEach((t) => popTop(p, t, dir * U.randf(100, 520)));
          });
          lean = null; tilt = 0; slow = 0.22; slowT = 0.55; punch = 1; shake = 10;
          A.sfx("whoosh"); at(0.1, () => talkNext("와르르!", 0.8));
          at(0.75, () => snd.crash());
          [0.9, 1.3, 1.8].forEach((t, i) => at(t, () => snd.giggle([1.25, 0.95, 1.45][i])));
          const sweep = (k) => { // 남은 조각은 친구들이 찾아가 먹음
            const left = P.filter((p) => p.dyn && !p.caught);
            if (!left.length) return at(0.5, toppleEnd);
            if (k > 11) { left.forEach((p) => { puff(p.x, p.y, 6, 1, "crumb"); dropBody(p); }); P = P.filter((p) => !left.includes(p)); A.sfx("pop"); return at(0.4, toppleEnd); }
            const free = shown().filter((f) => f.busy <= 0);
            left.forEach((p) => { if (p.aim && p.aim.busy <= 0 && Math.hypot(p.aim.goal.x - p.x, 0) < 60) eat(p.aim, p); });
            free.forEach((f) => { const p = left.filter((q) => !q.aim || q.aim === f).sort((a, c2) => Math.abs(a.x - f.goal.x) - Math.abs(c2.x - f.goal.x))[0]; if (p) { p.aim = f; f.goal = { x: U.clamp(p.x - f.dir * 20, iX(40), iX(V.W - 40)), y: 10 }; } });
            at(0.32, () => sweep(k + 1));
          };
          at(2.5, () => sweep(0));
        });
      }
      function eat(f, p) {
        p.caught = { f, t: 0, x: p.x, y: p.y, a: p.a };
        dropBody(p); f.busy = 0.6; f.wow = 0.5;
      }
      function toppleEnd() {
        const L = shown();
        L.forEach((f, i) => { f.cheer = 2.4; at(i * 0.08, () => (f.hop = 1)); });
        talkNext("하하하!", 0.8); snd.giggle(0.9); snd.giggle(1.3, 0.25);
        if (Math.random() < 0.5) at(0.7, () => { const f = U.pick(L); snd.burp(); f.sv = 9; puff(f.goal.x, f.goal.y - FSZ * 0.6, 5, 1, "star"); });
        at(2.2, over);
      }

      async function over() {
        round++; act = (act + 1) % ACTS.length; KP.store.set("caketower:act", act); goFace();
        const sess = ctx._session, was = scene;
        if (round % 3 === 0 || (KP.lastRoundWaiting && KP.lastRoundWaiting())) {
          state = "party";
          if ((await ctx.win({ noLevel: true })) === false || ctx._session !== sess) return;
        }
        if (was === "candle") return begin(true);
        // 끝: '다시 세우기'(직전 탑) · '새로 하기'
        state = "end"; scene = ""; endT = T; seq = [];
        P.forEach(dropBody); P = [];
        endFace();
        endBox.classList.add("on"); backAt = performance.now();
        shot.classList.toggle("off", !snap); shot.classList.toggle("pulse", !snapSaved);
        KP.store.set("caketower:tower", snapData); // 나갔다 와도 직전 탑이 그대로
        ctx.hint(() => (state === "end" ? again : null), "또 쌓아 볼까요?");
      }
      function endFace() {
        again.innerHTML = fresh.innerHTML = "";
        const a = canvas(160, 160), q = a.getContext("2d"), b = canvas(160, 160), z = b.getContext("2d");
        if (snap) { q.save(); q.beginPath(); q.arc(80, 80, 80, 0, TAU); q.clip(); const k = 160 / snap.height; q.drawImage(snap, 80 - (snap.width * k) / 2, 0, snap.width * k, 160); q.restore(); }
        q.lineCap = q.lineJoin = "round"; // 돌아오는 화살표
        [["#3f7d22", 15], ["#fff", 9]].forEach(([c, w]) => { q.strokeStyle = q.fillStyle = c; q.lineWidth = w; q.beginPath(); q.arc(118, 118, 24, -0.4, Math.PI * 1.3); q.stroke(); q.beginPath(); q.moveTo(92, 86); q.lineTo(112, 92); q.lineTo(96, 108); q.closePath(); q.stroke(); q.fill(); });
        const pc = plate(); z.drawImage(pc, 12, 62, 136, (136 * pc.height) / pc.width);
        [[52, 44, 26], [104, 34, 34], [118, 86, 20]].forEach(([x, y, r]) => z.drawImage(FX.star, x - r, y - r, r * 2, r * 2));
        again.append(a); fresh.append(b);
      }
      ctx.tap(again, (e) => meant(e) && state === "end" && rebuild());
      ctx.tap(fresh, (e) => meant(e) && state === "end" && (A.sfx("sparkle"), puff(0, -20, 10, 1.5, "star"), begin(true)));
      /** 다시 세우기: 직전 탑이 아래층부터 하나씩 내려앉음 */
      function rebuild() {
        deser(snapData);
        stack().forEach((p, i) => { p.oy = -(V.gy / K()) * 100 - 160; p.fall = true; p.vy = 500; p.hold = i * 0.085; p.quiet = 1; });
        A.sfx("whoosh");
        begin(true);
      }
      function begin(again2) {
        V.camT = 0;
        state = "build"; scene = ""; seq = []; slow = 1; slowT = 0; punch = 0; tilt = 0; lean = null; dimT = 0; wind = 0; lastTouch = T;
        endBox.classList.remove("on"); go.classList.remove("off"); tab.classList.remove("off"); shot.classList.remove("pulse"); backAt = performance.now();
        friends.forEach((f) => { f.goal = null; f.busy = 0; f.cheer = Math.min(f.cheer, 0.6); f.wow = Math.min(f.wow, 0.5); f.roll = 0; f.hat = null; if (again2) f.cream = []; });
        P.forEach((p) => { p.dyn = false; p.caught = null; p.eatL = p.eatR = 0; dropBody(p); p.tops.forEach((t) => (t.lit = 0)); });
        if (eng) { M.Events.off(eng); M.Composite.clear(eng.world, false); M.Engine.clear(eng); eng = null; wallB = []; }
        crumbs = []; maxH = -topY(); hiSaid = maxH > 520;
        if (V.cam > 0) tray.forEach((q, i) => (q.pop = -0.5 - i * 0.1));
        fitZoom(); save(); ready(); setHint();
        if (again2) talkNext("또 쌓아 볼까요?", 2);
      }
      function setHint() {
        const big = () => P.length >= 5;
        ctx.hint(() => {
          if (state !== "build" || drags.size) return null;
          if (big()) return go;
          const s = V.slots[Math.min(V.slots.length - 1, P.length % 3)];
          an.style.left = s.x - 35 + "px"; an.style.top = s.y - 35 + "px";
          return an;
        }, "높이 높이 쌓아요!", { dest: () => { const r = host.getBoundingClientRect(); return big() ? go : { x: r.left + V.cx, y: r.top + Y(topY()) - V.s * 0.4 }; } });
      }
      function flip() { page = page ? 0 : 1; tray = []; slots(); A.sfx("open"); tabFace(); }
      ctx.tap(tab, (e) => state === "build" && meant(e) && flip());
      function tabFace() { // 단추에는 '누르면 나올 것'
        const c = canvas(110, 110), q = c.getContext("2d");
        tab.innerHTML = "";
        if (page) { const s = sprite("M", 0), z = 0.4; q.drawImage(s.c, 55 + s.x * z, 60 + s.y * z, s.w * z, s.h * z); }
        else {
          if (IMG.bag) { q.save(); q.translate(40, 58); q.rotate(-0.3); q.drawImage(IMG.bag, -26, -40, 52, 73); q.restore(); }
          const im = IMG["c:strawberry"]; if (im) q.drawImage(im, 52, 44, 54, 54);
          q.drawImage(FX.star, 58, 6, 34, 34);
        }
        tab.append(c);
      }

      /* ================= 사진 ================= */
      /** 지금 탑을 사진 한 장으로 (배경 + 접시 + 탑 + 만세하는 친구 둘) */
      function shoot() {
        const c = canvas(800, 600), q = c.getContext("2d"), keep = { ...V }, g0 = g, sw = [sway, tilt, dim];
        const im = IMG[V.port ? "bg-p" : "bg-l"], e = V.port ? BGE.p : BGE.l;
        q.fillStyle = "#e2a468"; q.fillRect(0, 0, 800, 600);
        if (im) { const k = Math.max(800 / im.width, 760 / im.height), w = im.width * k, h = im.height * k; q.drawImage(im, 400 - w / 2, 300 - e * h, w, h); }
        const hh = -topY() + 120;
        Object.assign(V, { W: 800, H: 600, cx: 400, gy: 500, r: 1, f: 1, cam: 0, z: Math.min(1.5, (455 * 100) / (V.s * hh), (330 * 100) / (V.s * baseHalf())) });
        g = q; sway = tilt = dim = 0;
        try {
          [["f-bear", 96], ["f-rabbit", 704]].forEach(([n, x], i) => { const sp = IMG[n + "-cheer"]; if (sp) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 0.22; q.drawImage(FX.shade, x - 80, 520, 160, 40); q.globalAlpha = 1; q.drawImage(sp, x - 85, 538 - 195, 170, 195); } });
          drawPlate(); drawTower(K() / 100, true); drawFlames();
        } catch (err) {}
        g = g0; Object.assign(V, keep); [sway, tilt, dim] = sw;
        return c;
      }
      ctx.tap(shot, (e) => meant(e) && photo());
      async function photo() {
        if (saving || (state !== "build" && state !== "end")) return;
        const end = state === "end";
        if (end ? snapSaved : shotRev === rev) return void talk("벌써 찍었어요!");
        const pic = end ? snap : P.length ? shoot() : null;
        if (!pic) return;
        saving = true;
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 }); A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        const fl = U.el("div", "cktFlash");
        host.appendChild(fl);
        ctx.after(420, () => fl.remove());
        const img = pic.toDataURL("image/jpeg", 0.86), r0 = rev;
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "caketower", img, t: Date.now(), date: KP.gate.monthDay() });
        saving = false;
        if (!ctx._active) return;
        if (ok === false) return void (KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."), talk("앗, 저장이 안 됐어요. 다시 눌러 볼까요?", true));
        KP.toast("🖼️ 내 작품에 저장했어요!");
        if (end) snapSaved = true; else shotRev = r0;
        shot.classList.remove("pulse");
        const card = U.el("img", "cktCard");
        card.src = img; card.alt = "";
        host.appendChild(card);
        ctx.after(1950, () => card.remove());
        A.sfx("sticker");
        talk("찰칵! 내 작품에 저장했어요!", true);
        shown().forEach((f) => { f.hop = 1; f.cheer = 1.2; });
      }

      /* ================= 저장 (나갔다 와도 그대로) ================= */
      function ser() { return P.map((p) => [p.id, p.k, p.f, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.deco.flat(), p.tops.map((t) => [t.k, t.c || 0, Math.round(t.dx), Math.round(t.dy), t.top ? 1 : 0])]); }
      function save() {
        rev++;
        if (state !== "build") return;
        KP.store.set("caketower:tower", ser());
      }
      function deser(L) {
        P = [];
        if (!Array.isArray(L)) return;
        L.slice(0, MAX).forEach((q) => {
          if (!Array.isArray(q) || !Object.prototype.hasOwnProperty.call(KIND, q[1]) || !FLAV[q[2]] || !Number.isFinite(q[3]) || !Number.isFinite(q[4])) return;
          const p = Object.assign(newPiece(q[1], q[2]), { x: q[3], y: q[4] });
          if (Array.isArray(q[5])) for (let i = 0; i + 2 < q[5].length && p.deco.length < 80; i += 3) if (q[5][i] >= 0 && q[5][i] < 10 && Number.isFinite(q[5][i + 1]) && Number.isFinite(q[5][i + 2])) p.deco.push([q[5][i] | 0, q[5][i + 1] | 0, q[5][i + 2] | 0]);
          if (Array.isArray(q[6])) q[6].slice(0, 7).forEach((t) => { if (Array.isArray(t) && (t[0] === "candle" || TOPS.includes(t[0])) && Number.isFinite(t[2]) && Number.isFinite(t[3])) p.tops.push({ k: t[0], c: t[1] | 0, dx: t[2], dy: t[3], top: t[4] ? 1 : 0, s: 0, v: 0, lit: 0 }); });
          P.push(p);
        });
        const done = []; // 자리가 어긋난 기록은 바로잡음
        stack().forEach((p) => { const r = rest(p, p.x, done); p.y = r.y; p.m = Math.max(0, r.m); done.push(p); });
      }

      /* ================= 매 프레임 ================= */
      const spring = (o, k, d, dt) => { dt = Math.min(dt, 0.034); for (let i = 0; i < 2; i++) { o.sv += ((-k * o.sq - d * o.sv) * dt) / 2; o.sq += (o.sv * dt) / 2; } o.sq = U.clamp(o.sq, -0.32, 0.32); };
      /** 친구가 있어야 할 화면 자리 [x, 발 y, 키(px)] */
      function want(f) {
        if (f.goal) return [X(f.goal.x), Y(f.goal.y), (K() * FSZ) / 100];
        return [bX(f.u * V.W), bY(V.gy0 - f.up * V.s), f.sc0 * V.s * V.fb];
      }
      const girY = () => U.clamp(Y(topY()) - V.s * 0.2, V.s * 0.7, bY(V.yE) - V.s * 1.05 * V.fb);
      function tick(dt) {
        T += dt; clock += dt;
        if (slowT > 0) slowT = Math.max(0, slowT - dt);
        else if (slow < 1) slow = Math.min(1, slow + dt * 1.9);
        punch = Math.max(0, punch - dt * 1.6);
        if (lean) lean();
        for (let i = 0; i < seq.length; i++) if (seq[i].t <= clock) { seq.splice(i--, 1)[0].fn(); if (state === "party" || state === "off") break; }
        V.z += (V.zt - V.z) * Math.min(1, dt * 4);
        if (Math.abs(V.zt - V.z) < 0.001) V.z = V.zt;
        if (V.cam !== V.camT) setCam(V.camT ? Math.min(1, V.cam + dt * 1.5) : Math.max(0, V.cam - dt * 1.5)); else setBg();
        dim += (dimT - dim) * Math.min(1, dt * 3.5); if (Math.abs(dim - dimT) < 0.004) dim = dimT;
        wind = Math.max(0, wind - dt * 1.1);
        swayV += (-95 * sway - 5.5 * swayV) * dt; sway += swayV * dt;
        if (Math.abs(sway) < 0.002 && Math.abs(swayV) < 0.02) sway = swayV = 0;
        shake = shake < 0.2 ? 0 : shake * Math.exp(-dt * 7);
        // 들고 있는 것
        drags.forEach((D) => {
          const k = Math.min(1, dt * 26);
          D.n++;
          if (D.tool) {
            const ox = D.wx, oy = D.wy;
            D.wx += (iX(D.x) - D.wx) * k; D.wy += (iY(D.y) - D.lift * 110 - D.wy) * k;
            D.sc += (1.1 - D.sc) * Math.min(1, dt * 12);
            D.tilt += (U.clamp((D.wx - ox) * 0.02, -0.4, 0.4) - D.tilt) * Math.min(1, dt * 10);
            if (!D.moved) return;
            if (D.tool === "bag") { // 손가락이 간 길을 따라 한 알씩
              if (D.lx == null) { D.lx = D.wx; D.ly = D.wy; D.cn = 0; }
              let d = Math.hypot(D.wx - D.lx, D.wy - D.ly), n = 0;
              while (d >= 10 && n++ < 8) { D.lx += ((D.wx - D.lx) / d) * 10; D.ly += ((D.wy - D.ly) / d) * 10; d -= 10; if (cream(D.v, D.lx + Math.sin(D.cn * 1.3) * 2.5, D.ly) && D.cn++ % 3 === 0) snd.squish(1.5); }
            } else if (D.tool === "shaker" && Math.hypot(D.wx - ox, D.wy - oy) > 2 && (D.st = (D.st || 0) + dt) > 0.045) {
              D.st = 0;
              const x = D.wx + U.randf(-24, 24), p = P.filter((q) => Math.abs(q.x - x) < W(q) / 2 - 6 && top(q) > D.wy - 30).sort((a, b) => top(a) - top(b))[0];
              if (D.n % 4 === 0) A.noise({ dur: 0.03, vol: 0.06, hp: 3500 });
              if (p) sprinkleTo(p, x, D.wy + 30); else fly({ kind: "crumb", col: U.pick(SPRK), x, y: D.wy + 30, vy: 200, r: 5, life: 0.5 });
            }
            return;
          }
          const p = D.p;
          if (!p || (D.from === "tower" && !D.moved)) return;
          const vx = (iX(D.x) - p.x) * k;
          p.x += vx; p.y += (iY(D.y) - D.lift * 100 - p.y) * k;
          p.sc += (1.06 - p.sc) * Math.min(1, dt * 12);
          D.tilt += (U.clamp(vx * 0.01, -0.22, 0.22) - D.tilt) * Math.min(1, dt * 10);
          p.a = D.tilt;
          spring(p, 420, 16, dt);
          if (D.moved && D.n % 3 === 0 && (D.fresh || D.n % 12 === 0)) { D.fresh = false; D.ghost = D.y > V.trayY + V.s * 0.5 ? null : place(p, p.x); }
        });
        // 층
        P.slice().forEach((p) => {
          if (p.fall) {
            if (p.hold > 0) p.hold -= dt;
            else {
              p.vy += G * dt; p.oy += p.vy * dt; p.ox *= Math.exp(-dt * (p.vy < 0 ? 4 : 16)); p.sc += (1 - p.sc) * Math.min(1, dt * 14);
              if (p.oy >= 0 && p.vy > 0) { p.fall = false; p.ox = p.oy = 0; p.sc = 1; landed(p); }
            }
          }
          spring(p, 520, 17, dt);
          if (Math.abs(p.sq) < 0.0005 && Math.abs(p.sv) < 0.01) p.sq = p.sv = 0;
          p.tops.forEach((t) => { if (t.s || t.v) { t.v += (-300 * t.s - 14 * t.v) * dt; t.s += t.v * dt; if (Math.abs(t.s) < 0.003 && Math.abs(t.v) < 0.05) t.s = t.v = 0; } if (t.pop > 0) t.pop -= dt * 3; });
          if (p.caught) { // 친구 입으로 쏙
            const c = p.caught, f = c.f, m = f.goal ? mouth(f) : [p.x, p.y];
            c.t += dt / 0.2;
            const e = Math.min(1, c.t);
            p.x = c.x + (m[0] - c.x) * e; p.y = c.y + (m[1] - c.y) * e - Math.sin(e * Math.PI) * 40; p.sc = 1 - e * 0.75; p.a = c.a * (1 - e);
            if (c.t >= 1) { P = P.filter((q) => q !== p); chomp(f, m[0], m[1]); splat(f, p.f === 1 ? 2 : p.f === 0 ? 1 : 0); f.busy = 0.35; }
          }
        });
        if (P.some((p) => p.dyn)) {
          stepWorld(dt);
          // 떨어지는 조각이 입 가까이 오면 받아먹음
          P.forEach((p) => {
            if (!p.dyn || p.caught) return;
            for (const f of friends) { if (!f.show || !f.goal || f.busy > 0 || !f.near) continue; const m = mouth(f); if (Math.hypot(p.x - m[0], (p.y - m[1]) * 0.8) < 70 + W(p) * 0.28) { eat(f, p); break; } }
          });
        }
        // 미끄러져 떨어진 층
        for (let i = loose.length - 1; i >= 0; i--) {
          const l = loose[i], p = l.p, fl = 16 - H(p) / 2;
          l.t += dt;
          if (l.st === 0) {
            l.vy += G * dt; p.x += l.vx * dt; p.y += l.vy * dt; p.a += l.va * dt;
            if (p.y >= fl) {
              p.y = fl;
              if (!l.b) { l.b = 1; l.vy *= -0.32; l.vx *= 0.5; l.va *= 0.3; snd.thud(); puff(p.x, 14, 4, 0.8); }
              else { l.st = 1; l.t = 0; p.sv = -5; const f = shown().filter((q) => !q.goal).sort((a, b) => Math.abs(a.sx - X(p.x)) - Math.abs(b.sx - X(p.x)))[0]; if (f) { l.f = f; f.dir = f.sx < X(p.x) ? 1 : -1; f.goal = { x: p.x - f.dir * (W(p) / 2 + 26), y: 12 }; f.wow = 2; } }
            }
          } else {
            p.a += (Math.round(p.a / Math.PI) * Math.PI - p.a) * Math.min(1, dt * 12);
            const f = l.f;
            if (!f || (f.near && l.t > 0.3) || l.t > 2.5) {
              l.n = (l.n || 0) + 1; l.t = 0.1;
              if (f) { chomp(f, p.x, p.y); if (f.dir > 0) p.eatL += W(p) / 3; else p.eatR += W(p) / 3; } else puff(p.x, p.y, 5, 1, "crumb");
              if (l.n >= 3 || !f) { loose.splice(i, 1); if (f) { f.goal = null; f.cheer = 1; f.hop = 1; snd.giggle(1.1); } }
            }
          }
          spring(p, 520, 17, dt);
        }
        // 친구들
        friends.forEach((f) => {
          const d = want(f), dx = d[0] - f.sx, dy = d[1] - f.sy, dist = Math.hypot(dx, dy), k = Math.min(1, dt * (f.goal ? 7 : 5));
          f.near = dist < Math.max(14, f.ss * 0.12);
          if (dist > 4) { const st = Math.max(dist * k, Math.min(dist, 260 * dt)); f.sx += (dx / dist) * st; f.sy += (dy / dist) * st; if (!f.near) f.run += dt * 9; } else { f.sx = d[0]; f.sy = d[1]; }
          if (f.near) f.run = 0;
          f.ss += (d[2] - f.ss) * Math.min(1, dt * 7);
          if (f.wow > 0) f.wow -= dt; if (f.cheer > 0) f.cheer -= dt; if (f.busy > 0) f.busy -= dt;
          if (f.hop > 0) f.hop = Math.max(0, f.hop - dt * 1.7);
          f.lunge = Math.max(0, f.lunge - dt * 5);
          if (f.roll) { f.roll += dt / 0.7; if (f.roll >= 1) { f.roll = 0; f.sv = -8; } }
          spring(f, 380, 13, dt);
        });
        // 기린: 머리가 탑 꼭대기를 따라감
        const gy = girY();
        gir.vy += ((gy - gir.y) * 60 - gir.vy * 11) * dt; gir.y += gir.vy * dt;
        if (gir.wow > 0) gir.wow -= dt;
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i], d = dt * (slow < 1 ? Math.max(slow, 0.3) : 1);
          q.t += d;
          if (q.t < 0) continue;
          if (q.kind === "spk") { // 가루: 층 위 제자리로 떨어져 붙음
            if (q.t >= q.life) { const p = P.find((o) => o.id === q.pid); if (p && state === "build") { addDeco(p, 4 + q.col, q.dx, q.dy); rev++; if (Math.random() < 0.3) A.tone(U.randf(1800, 2600), { dur: 0.02, vol: 0.03 }); } parts.splice(i, 1); }
            continue;
          }
          q.vy += q.g * d; if (q.drag) { q.vx *= 1 - d * q.drag; q.vy *= 1 - d * q.drag; } else q.vx *= 1 - d * 1.6;
          q.x += q.vx * d; q.y += q.vy * d; q.a += q.va * d;
          if (q.bounce && q.y > 10 && q.vy > 0) { q.y = 10; q.vy *= -0.45; q.va *= 0.5; q.bounce--; }
          if (q.t > q.life) { parts.splice(i, 1); if (q.onEnd) q.onEnd(); }
        }
        tray.forEach((t) => (t.pop = Math.min(1, t.pop + dt * 3.4)));
        if (state === "show" && Math.random() < dt * 2) cheerOne();
        if (state === "build" && T - lastTouch > 4 && !drags.size && Math.random() < dt * 0.4) { if (tray.length) U.pick(tray).wig = T; if (Math.random() < 0.6) cheerOne(); }
        if (state === "end" && T - endT > 12 && !saving) rebuild(); // 가만히 있으면 직전 탑이 저절로 돌아옴
      }

      /* ================= 그리기 ================= */
      const setT = (x, y, a, kx, ky) => { const c = Math.cos(a), s = Math.sin(a), d = V.r; g.setTransform(c * kx * d, s * kx * d, -s * ky * d, c * ky * d, x * d, y * d); };
      function shade(x, y, w, al = 1) {
        if (al <= 0) return;
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        const h = w * 0.13 + 6;
        g.globalAlpha = al * 0.7; g.drawImage(FX.shade, x - w * 0.5, y - h * 0.62, w * 1.36, h * 1.25);
        g.globalAlpha = al; g.drawImage(FX.shade, x - w * 0.56, y - h * 0.4, w * 1.12, h * 0.8);
        g.globalAlpha = 1;
      }
      /** 베어 먹은 자국대로 오려 냄 (단위 = 세상, 층 가운데 = 0,0) */
      function biteClip(p) {
        const S = KIND[p.k], xl = -S.w / 2 + p.eatL - (p.eatL ? 0 : 60), xr = S.w / 2 - p.eatR + (p.eatR ? 0 : 60), y0 = -S.h / 2 - 70, th = S.h + 120, r = th / 6;
        g.beginPath(); g.moveTo(xl, y0);
        for (let i = 0; i < 3; i++) g.arc(xl, y0 + r + i * 2 * r, r, -Math.PI / 2, Math.PI / 2);
        g.lineTo(xr, y0 + th);
        for (let i = 2; i >= 0; i--) g.arc(xr, y0 + r + i * 2 * r, r, Math.PI / 2, Math.PI * 1.5);
        g.closePath(); g.clip();
      }
      function drawTop(p, t, sc) {
        const s = 1 + t.s;
        if (t.k === "candle") { const c = candleSpr(t.c); g.drawImage(c, t.dx - 12 * s, t.dy - 58 * s, 24 * s, 62 * s); return; }
        const im = IMG["c:" + t.k];
        if (im) g.drawImage(im, t.dx - (TSZ / 2) * s, t.dy - (TSZ / 2) * s, TSZ * s, TSZ * s);
      }
      const half = (o) => { if (!o.h2) { o.h2 = canvas(o.c.width / 2, o.c.height / 2); const q = o.h2.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(o.c, 0, 0, o.h2.width, o.h2.height); } return o.h2; };
      function drawPiece(p, k, plain) {
        let x = p.x + p.ox, y = p.y + p.oy, a = p.a;
        if (p.dyn && p.pv && !p.caught) { const f = U.clamp(acc * 60, 0, 1); x = p.pv[0] + (p.x - p.pv[0]) * f; y = p.pv[1] + (p.y - p.pv[1]) * f; a = p.pv[2] + (p.a - p.pv[2]) * f; }
        if (tilt && !p.dyn) { const c = Math.cos(tilt), s = Math.sin(tilt), rx = x - pivot; x = pivot + rx * c - y * s; y = rx * s + y * c; a += tilt; }
        if (!p.dyn && !plain) { const hi = Math.max(0, -y) / 100, sw = sway + wob; x += sw * hi * hi * 1.2; a += sw * hi * 0.016; }
        const S = KIND[p.k], sc = k * (p.sc || 1), kx = sc * (1 - p.sq * 0.8), ky = sc * (1 + p.sq), off = (S.h / 2) * (sc - ky);
        const px = X(x) - Math.sin(a) * off, py = Y(y) + Math.cos(a) * off;
        setT(px, py, a, kx, ky);
        const bit = p.eatL || p.eatR;
        if (bit) { g.save(); biteClip(p); }
        const sp = sprite(p.k, p.f), tiny = (sc * V.r) / unit() < 0.55;
        if (!p.deco.length) g.drawImage(tiny ? half(sp) : sp.c, sp.x, sp.y, sp.w, sp.h);
        else if (T - (p.dt || -9) < 0.6) { g.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h); g.drawImage(decoOf(p), -S.w / 2 - DM, -S.h / 2 - DT, S.w + DM * 2, S.h + DT + DB); } // 크림을 짜는 중
        else { // 층 + 크림·가루를 한 장으로 (멀리서 볼 때는 반 크기 그림)
          if (!p.cc) { const d = decoOf(p), c = canvas(d.width, d.height), q = c.getContext("2d"), u = unit(); q.drawImage(sp.c, (sp.x + S.w / 2 + DM) * u, (sp.y + S.h / 2 + DT) * u); q.drawImage(d, 0, 0); p.cc = { c }; }
          g.drawImage(tiny ? half(p.cc) : p.cc.c, -S.w / 2 - DM, -S.h / 2 - DT, S.w + DM * 2, S.h + DT + DB);
        }
        for (const t of p.tops) {
          drawTop(p, t, sc);
          if (t.k === "candle" && t.lit) { const c = Math.cos(a), s = Math.sin(a), lx = t.dx * kx, ly = (t.dy - 51) * ky; flames.push([px + lx * c - ly * s, py + lx * s + ly * c, sc * 13 * (1 + (t.pop > 0 ? t.pop * 0.6 : 0)), t.dx]); }
        }
        if (bit) g.restore();
      }
      let wob = 0;
      function drawTower(k, plain) {
        // 많이 삐뚤면 가만히 있어도 기우뚱기우뚱
        const tip = plain ? 0 : P.reduce((m, p) => Math.max(m, p.m < 0.4 && !p.fall ? (0.4 - p.m) / 0.4 : 0), 0);
        wob = tip ? Math.sin(T * 1.9) * 0.5 * Math.min(1, tip + 0.3) : 0;
        stack().forEach((p) => drawPiece(p, k, plain));
      }
      function drawPlate() {
        const k = K() / 100, c = plate(), w = (PLATE + 30) * k;
        shade(X(0) + 6 * k, Y(26), PLATE * k * 1.02, 1);
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        g.drawImage(c, X(0) - w / 2, Y(0) - 52 * k, w, 120 * k);
        crumbs.forEach(([x, y, r, col]) => { g.fillStyle = col; g.beginPath(); g.ellipse(X(x), Y(y), r * k, r * k * 0.6, 0, 0, TAU); g.fill(); });
        const b = stack()[0];
        if (b && !b.dyn) shade(X(b.x), Y(8), W(b) * k * 0.9, 0.7);
      }
      function drawFlames() {
        for (const [x, y, s0, u] of flames) {
          const s = s0 * (1 + Math.sin(T * 17 + u) * 0.08), lean = wind ? Math.sin(T * 44 + u) * 0.3 * wind + (x < X(0) ? 1 : -1) * 0.5 * wind : Math.sin(T * 5 + u) * 0.08;
          g.setTransform(V.r, 0, 0, V.r, 0, 0);
          g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5 + dim * 0.4;
          g.drawImage(FX.glow, x - s * 5, y - s * 5.6, s * 10, s * 10);
          g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
          setT(x, y, lean, 1, 1);
          g.fillStyle = "#ffb03a"; g.beginPath(); g.moveTo(0, -s * 2.5); g.bezierCurveTo(s * 1.1, -s * 1.2, s * 0.95, 0, 0, 0); g.bezierCurveTo(-s * 0.95, 0, -s * 1.1, -s * 1.2, 0, -s * 2.5); g.fill();
          g.fillStyle = "#fff4b0"; g.beginPath(); g.ellipse(0, -s * 0.75, s * 0.42, s * 0.75, 0, 0, TAU); g.fill();
        }
      }
      function drawFriend(f) {
        const ch = (f.cheer > 0 || f.hop > 0) && IMG[f.k + "-cheer"], n = f.k + (ch ? "-cheer" : f.wow > 0 || f.lunge > 0.3 || f.busy > 0.25 ? "-wow" : "");
        const hU = ch ? 115 : 100, sp = small(n, hU), u = f.ss / 100;
        const ph = Math.abs(Math.sin(f.hop * 2 * Math.PI)), hop = (f.hop > 0 ? ph * 0.42 : 0) + (f.near ? 0 : Math.abs(Math.sin(f.run * Math.PI)) * 0.16) + (f.roll ? Math.sin(f.roll * Math.PI) * 0.5 : 0);
        const look = f.goal ? 0 : finger && T - fingerT < 3 ? U.clamp((finger[0] - f.sx) / V.W, -1, 1) * 0.13 : Math.sin(T * 0.8 + f.i * 2) * 0.035;
        const br = Math.sin(T * 2.3 + f.i * 1.3) * 0.018 + (f.hop > 0 ? (ph < 0.3 ? -0.1 : 0.06) : 0) + f.sq;
        const x = f.sx + f.dir * f.lunge * f.ss * 0.22, a = look + (f.roll ? f.roll * TAU * f.dir : 0) + f.dir * f.lunge * 0.18;
        shade(f.sx, f.sy - 2, 0.8 * f.ss, 1 - hop * 0.8);
        if (!sp) return;
        const cy = f.roll ? 50 : 0;
        setT(x, f.sy - hop * f.ss - cy * u, a, u * (1 - br * 0.7), u * (1 + br));
        g.drawImage(sp.f, -sp.w / 2, -hU + cy, sp.w, hU);
        const fy = (ch ? -80 : -62) + cy;
        f.cream.forEach((c) => { const b = creamBlob(c.c); g.drawImage(b, c.x - c.r, fy + c.y - c.r, c.r * 2, c.r * 2); });
        if (f.hat) { const im = IMG["c:" + f.hat]; if (im) g.drawImage(im, -24, -hU - 30 + cy, 48, 48); }
      }
      /** 키 재는 기린: 탁자 뒤에서 목이 탑 꼭대기까지 쭉 늘어남 */
      function drawGiraffe() {
        const im = (gir.wow > 0 && IMG["giraffe-wow"]) || IMG.giraffe;
        if (!im) return;
        if (!gir.col) { try { const c = canvas(1, 1), q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, im.width * 0.5, im.height * 0.975, 2, 2, 0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; gir.col = d[3] > 200 ? [d[0], d[1], d[2]] : [240, 180, 50]; } catch (e) { gir.col = [240, 180, 50]; } }
        const hs = V.s * 1.6 * V.fb, x = (gir.sx = bX(gir.u * V.W)) + sway * 30 + (gir.wow > 0 ? Math.sin(T * 22) * 3 : 0), yb = bY(V.yE), y = Math.min(gir.y, yb - hs * 0.5), nw = hs * 0.27;
        gir.wx = iX(x);
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        g.save(); g.beginPath(); g.rect(0, 0, V.W, yb); g.clip();
        const l = g.createLinearGradient(x - nw / 2, 0, x + nw / 2, 0);
        l.addColorStop(0, sh(gir.col, 1.02)); l.addColorStop(0.35, sh(gir.col, 1.1)); l.addColorStop(1, sh(gir.col, 0.8));
        g.fillStyle = l; g.fillRect(x - nw / 2, y + hs * 0.3, nw, yb - y);
        g.fillStyle = "rgba(150,88,34,.85)";
        for (let yy = yb - nw * 0.5, i = 0; yy > y + hs * 0.42; yy -= nw * 0.72, i++) { g.beginPath(); g.ellipse(x + (i % 2 ? 0.2 : -0.2) * nw, yy, nw * 0.2, nw * 0.24, i, 0, TAU); g.fill(); }
        const tl = Math.sin(T * 1.1) * 0.04 + gir.vy * 0.0004 + (gir.wow > 0 ? Math.sin(T * 16) * 0.09 : 0);
        setT(x, y + hs * 0.3, tl, 1, 1);
        g.drawImage(im, -hs / 2, -hs * 0.72, hs, hs);
        g.restore();
      }
      function drawItem(t, x, by, sc, a) { // 재료 줄의 물건 (밑 가운데 기준)
        const k = t.k;
        if (KIND[k]) { const S = KIND[k], sp = sprite(k, t.v); setT(x, by - (S.h / 2 + S.ry) * sc, a, sc, sc); g.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h); return; }
        setT(x, by, a, sc, sc);
        if (k === "bag") { if (IMG.bag) g.drawImage(IMG.bag, -42, -122, 84, 118); const b = creamBlob(t.v); g.drawImage(b, -13, -16, 26, 26); g.drawImage(b, -30, -112, 60, 34); }
        else if (k === "shaker") g.drawImage(IMG.shaker || shakerSpr(), -42, -118, 84, 118);
        else if (k === "candle") g.drawImage(candleSpr(t.v), -21, -104, 42, 108);
        else { const im = IMG["c:" + t.v]; if (im) g.drawImage(im, -43, -88, 86, 86); }
      }
      function draw() {
        const k = K() / 100;
        flames = [];
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        g.clearRect(0, 0, V.W, V.H);
        g.imageSmoothingQuality = "low";
        drawGiraffe();
        const F = shown().sort((a, b) => a.sy - b.sy);
        F.forEach((f) => { if (!f.goal && f.up > 0) drawFriend(f); });
        drawPlate();
        drags.forEach((D) => { // 놓일 자리 미리 보기
          if (!D.p || !D.moved || !D.ghost) return;
          const sp = sprite(D.p.k, D.p.f);
          g.globalAlpha = 0.32 + 0.1 * Math.sin(T * 7);
          setT(X(D.ghost.x), Y(D.ghost.y), 0, k, k); g.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h);
          g.globalAlpha = 1;
        });
        drawTower(k);
        loose.forEach((l) => { shade(X(l.p.x), Y(18), W(l.p) * k, 0.8); drawPiece(l.p, k, true); });
        F.forEach((f) => { if (f.goal || f.up <= 0) drawFriend(f); });
        if (state === "build") { // 앞쪽 재료 줄 (나무 쟁반 위)
          const S = V.slots;
          if (S.length) {
            const pad = 6, x0 = Math.min(...S.map((s) => s.x - s.w / 2)) - pad, x1 = Math.max(...S.map((s) => s.x + s.w / 2)) + pad, y0 = V.trayY + (V.port ? 2 : 8), y1 = V.H - 4, al = U.clamp(1 - V.cam * 3, 0, 1);
            g.setTransform(V.r, 0, 0, V.r, 0, 0); g.globalAlpha = al;
            g.fillStyle = "rgba(90,45,10,.25)"; rr(g, x0 + 3, y0 + 6, x1 - x0, y1 - y0, 22); g.fill();
            g.fillStyle = "#e9c58f"; rr(g, x0, y0 + 5, x1 - x0, y1 - y0 - 3, 22); g.fill();
            g.fillStyle = "#fbe9c8"; rr(g, x0, y0, x1 - x0, y1 - y0 - 5, 22); g.fill();
            g.fillStyle = "rgba(255,255,255,.5)"; rr(g, x0 + 8, y0 + 4, x1 - x0 - 16, 5, 3); g.fill();
            g.globalAlpha = 1;
            S.forEach((s, i) => {
              const t = tray[i];
              if (!t || t.pop <= 0) return;
              const e = t.pop < 1 ? 1 - Math.pow(1 - t.pop, 3) * Math.cos(t.pop * 9) : 1, sc = s.sc * Math.max(0.05, e), w = T - (t.wig || -9), hop = w > 0 && w < 0.6 ? Math.abs(Math.sin(w * 10.5)) * V.s * 0.16 : 0;
              shade(s.x, s.by, tsize(t.k)[0] * sc * 0.9, 0.8);
              drawItem(t, s.x, s.by - hop, sc, hop ? Math.sin(w * 21) * 0.03 : 0);
            });
          }
        }
        drags.forEach((D) => {
          if (D.tool) {
            const x = X(D.wx), y = Y(D.wy), sc = k * D.sc, t = { k: D.tool, v: D.v };
            if (D.tool === "bag") { const q = sc * (1 + (D.moved ? Math.sin(T * 30) * 0.03 : 0)); setT(x, y, 0.5 + D.tilt, q, q); drawBag(t); }
            else if (D.tool === "shaker") { setT(x, y, Math.PI * 0.82 + D.tilt * 1.5 + (D.moved ? Math.sin(T * 40) * 0.12 : 0), sc, sc); g.drawImage(IMG.shaker || shakerSpr(), -42, -128, 84, 118); }
            else drawItem(t, x, y + tsize(t.k)[1] * sc * 0.45, sc, D.tilt);
          } else if (D.p && !(D.from === "tower" && !D.moved)) { shade(X(D.p.x), Math.min(V.gy, Y(D.ghost ? D.ghost.y + H(D.p) / 2 : 0)), W(D.p) * k * 0.8, 0.5); drawPiece(D.p, k, true); }
        });
        // 먼지·별·부스러기
        for (const q of parts) {
          if (q.t < 0 || q.kind === "spark") continue;
          const t = q.t / q.life, r = q.r * k * (q.kind === "dust" || q.kind === "smoke" ? 0.7 + t * 1.3 : 1);
          let x = X(q.x), y = Y(q.y);
          if (q.kind === "spk") { const e = t * t; x = X(q.x + (q.tx - q.x) * t); y = Y(q.y + (q.ty - q.y) * e); }
          setT(x, y, q.a, 1, 1);
          g.globalAlpha = q.kind === "conf" || q.kind === "top" || q.kind === "spk" ? (t > 0.85 ? (1 - t) / 0.15 : 1) : t > 0.55 ? Math.max(0, (1 - t) / 0.45) : 1;
          if (q.kind === "crumb") { g.fillStyle = q.col; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill(); }
          else if (q.kind === "conf") { g.fillStyle = q.col; g.fillRect(-r * 0.6, -r * 0.3 * Math.cos(q.a * 2), r * 1.2, r * 0.6 * Math.cos(q.a * 2)); }
          else if (q.kind === "spk") capsule(g, 0, 0, 0, 11 * k, 4.4 * k, SPRK[q.col]);
          else if (q.kind === "cream") g.drawImage(creamBlob(q.col), -r, -r, r * 2, r * 2);
          else if (q.kind === "top") { const im = q.col === "candle" ? candleSpr(q.c) : IMG["c:" + q.col]; if (im) q.col === "candle" ? g.drawImage(im, -r * 0.4, -r, r * 0.8, r * 2) : g.drawImage(im, -r, -r, r * 2, r * 2); }
          else if (q.kind === "wind") { g.globalAlpha *= 0.7; g.rotate(Math.atan2(q.vy, q.vx) - q.a); g.drawImage(FX.smoke, -r * 2.2, -r * 0.5, r * 4.4, r); }
          else g.drawImage(FX[q.kind === "star" ? "star" : q.kind === "smoke" ? "smoke" : "dust"], -r, -r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
        if (dim > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "rgba(46,22,30," + dim.toFixed(3) + ")"; g.fillRect(0, 0, cv.width, cv.height); }
        drawFlames();
        for (const q of parts) { if (q.kind !== "spark" || q.t < 0) continue; const t = q.t / q.life, r = q.r * k; setT(X(q.x), Y(q.y), 0, 1, 1); g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.max(0, 1 - t); g.drawImage(FX[q.col], -r, -r, r * 2, r * 2); }
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      }
      function drawBag(t) { // 꼭지가 (0,0), 주머니는 위로
        if (IMG.bag) g.drawImage(IMG.bag, -42, -124, 84, 118);
        const b = creamBlob(t.v); g.drawImage(b, -30, -114, 60, 34); g.drawImage(b, -10, -12, 20, 20);
      }

      /* ================= 켜고 끄기 ================= */
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.ckt = {
        start() {
          deser(KP.store.get("caketower:tower", []));
          act = (KP.store.get("caketower:act", 0) | 0) % ACTS.length || 0;
          page = 0; tray = [];
          layout();
          loadArt().then(() => { if (ctx._active) { clearSpr(); goFace(); tabFace(); } });
          loadMatter().then((m) => { M = m; });
          goFace(); tabFace();
          begin(false);
          ctx.noStar(); // 정답 없는 자유 놀이
          ctx.say("높이 높이 쌓아요!");
          let bad = 0;
          ctx.loop((dt, now) => {
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            bad = fps < 34 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2.5 && dq < 2 && state === "build" && !drags.size && !V.cam && V.z === V.zt) { bad = 0; dq = V.d > 1 ? 1 : 2; layout(); } // 느린 기기는 화질을 한 단계 내림
            tick(Math.min(dt, 0.05));
            const quiet = (state === "build" || state === "end") && T - lastTouch > 4 && !parts.length && !loose.length && !P.some((p) => p.fall);
            if (!quiet || now - lastDraw > 30) { lastDraw = now; draw(); } // 가만히 있을 땐 초당 30장(배터리)
            const e = punch * punch * (3 - 2 * punch), s = shake ? "translate(" + ((Math.sin(T * 91) * shake * V.s) / 90).toFixed(1) + "px," + ((Math.cos(T * 77) * shake * V.s) / 120).toFixed(1) + "px) " : "";
            const t = s || e ? s + "scale(" + (1 + e * 0.1 + (shake ? 0.02 : 0)).toFixed(4) + ")" : "";
            if (t !== wasCam) cam.style.transform = wasCam = t;
          });
        },
        stop() {
          if (state === "build") { cancelDrags(); P.forEach((p) => { p.fall = false; p.ox = p.oy = 0; }); KP.store.set("caketower:tower", ser()); }
          else if (snapData) KP.store.set("caketower:tower", snapData); // 장면 중에 나가면 직전 탑으로
          drags.clear();
          state = "off"; scene = ""; seq = []; parts.length = 0; loose = []; crumbs = []; lean = null; slow = 1; slowT = 0; punch = shake = sway = swayV = acc = tilt = dim = dimT = wind = 0;
          cam.style.transform = wasCam = ""; bg.style.transform = wasBg = "";
          endBox.classList.remove("on");
          P.forEach((p) => { p.body = null; }); P = []; wallB = [];
          if (eng) { M.Events.off(eng); M.Composite.clear(eng.world, false); M.Engine.clear(eng); eng = null; }
          friends.forEach((f) => { f.goal = null; f.cream = []; f.hat = null; f.roll = 0; });
          clearSpr(); cv.width = cv.height = 1; V.W = 0; V.cam = V.camT = 0; snap = null;
        },
        /** 점검용 */
        dbg: {
          V, X, Y, K, friends, gir, play, photo, rebuild, shoot, draw,
          get P() { return P; }, get state() { return state; }, get scene() { return scene; }, get tray() { return tray; }, get loose() { return loose; }, get parts() { return parts; }, get eng() { return eng; }, get dim() { return dim; }, get rev() { return rev; },
          set act(v) { act = v; goFace(); },
          add(k, f, x) { const p = newPiece(k, f); p.x = x; p.y = -3000; const r = place(p, x); settleAt(p, r); p.fall = false; p.ox = p.oy = 0; p.m = r.m; return r; },
          art: () => Object.keys(IMG).length,
        },
      };
    },
    start(ctx) { ctx.ckt.start(); },
    stop(ctx) { ctx.ckt.stop(); },
  });
})();
