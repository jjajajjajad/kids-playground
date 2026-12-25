/* 구슬 미끄럼틀 — 나무 벽에 조각(경사로·깔때기·물레방아·실로폰·통통 버섯·종·터널)을 끌어다 놓고, 빨간 단추를 누르면 구슬이 와르르!
   - 틀리는 것 없음: 조각을 어디에 놓아도 구슬은 끝내 바구니로 감(멈춘 구슬은 살짝 밀기 → 그래도 멈추면 잠깐 조각을 통과 → 마지막엔 바구니로 데려감)
   - 좌표: 세상 단위(구슬 반지름 13). 판 크기는 화면 비율대로(세로 화면 = 세로 판, 가로 화면 = 가로 판) — 조각 자리는 판에 대한 비율로 저장(화면 방향별로 따로)
   - 물리: matter-js(vendor/matter.min.js, 필요할 때만 불러옴). 구슬이 움직일 때만 계산. 조각은 고정 물체라 굴러가는 중에 옮겨도 됨
   - 그림: assets/marbles/*.webp 가 있으면 그것을, 없으면 코드로 구운 점토 그림(임시). 주문서는 tools/out/newgames4/phys/marbles/order.md */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/marbles/";
  const R = 13, TOP = 118; // 구슬 반지름, 구슬 통 아래(조각을 놓는 곳의 위쪽 끝)
  const MC = ["#e5483f", "#f2913d", "#f2c035", "#7fb53a", "#4f8ebf", "#9566bd", "#ee8585", "#fbf3e2"]; // 구슬·조각 점토색
  const XC = ["#e5483f", "#f2913d", "#f2c035", "#7fb53a", "#3fa9a0", "#4f8ebf", "#9566bd", "#ee8585"]; // 실로폰 건반(낮은 음 → 높은 음)
  const XN = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];
  const TYPES = ["ramp", "funnel", "wheel", "xylo", "shroom", "bell", "tunnel"];
  const SZ = { ramp: [190, 22], funnel: [192, 80], wheel: [132, 132], xylo: [130, 22], shroom: [96, 88], bell: [70, 84], tunnel: [170, 66] };
  const TILT = { ramp: 0.3, xylo: 0.2, tunnel: 0.32 };
  const FR = ["bear", "rabbit", "cat", "dog", "pig"];
  const MAXP = 14; // 조각 최대 개수
  const NMIN = 18, NMAX = 48, NDEF = 36; // 구슬 개수(느린 기기는 줄어듦)
  const WALL = 1, PIECE = 2, BALL = 4;
  // 처음(또는 치운 뒤)에 놓여 있는 조각 — [종류, 가로 비율, 세로 비율, 뒤집힘, 색]
  // 세로 판: 오른쪽으로 → 실로폰 타고 왼쪽으로 → 물레방아 → 버섯. 가로 판: 경사로 둘을 이어 오른쪽으로 길게 → 실로폰 → 물레방아 → 버섯
  const starter = (V) => {
    const h = V.y1 - V.y0, X = (x) => x / V.WW;
    return V.port
      ? [["ramp", X(V.hx + 40), 0.05, 0, 4], ["ramp", X(V.WW - 98), 0.27, 1, 1], ["xylo", 0.44, 0.45, 1, 0], ["wheel", 0.3, 0.66, 0, 0], ["shroom", 2 / 3, 0.9, 0, 0]]
      : [["ramp", X(V.hx + 55), 0.04, 0, 4], ["ramp", X(V.hx + 232), 0.04 + 66 / h, 0, 1], ["xylo", X(V.hx + 400), 0.04 + 140 / h, 0, 0], ["wheel", X(V.hx + 600), 0.62, 0, 0], ["shroom", X(Math.min(V.WW - 110, V.hx + 800)), 0.86, 0, 0]];
  };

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
  /* ---------- 그림: 있으면 파일, 없으면 임시 그림 ---------- */
  const IMG = {};
  // 그림팀 그림이 들어오면 여기에 파일 이름(확장자 빼고)을 적음 — 없는 파일을 부르면 404 오류가 남으므로 있는 것만.
  // 쓸 수 있는 이름: bg-l bg-p ramp funnel wheel xylo shroom bell tunnel tunnel-back hopper button basket (규격은 order.md)
  const ART = ["bg-l", "bg-p", "ramp", "wheel", "xylo", "shroom", "bell", "tunnel", "hopper", "button", "basket"];
  let artWait = null;
  function loadArt() {
    if (artWait) return artWait;
    const one = (n, src) => new Promise((res) => {
      if (IMG[n]) return res();
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => res(); // 아직 안 온 그림은 임시 그림으로
      im.src = src;
    });
    artWait = Promise.all([...ART.map((n) => one(n, DIR + n + ".webp")), ...FR.flatMap((f) => ["stand", "happy", "wave"].map((p) => one(f + "-" + p, "assets/clay/pose/" + f + "-" + p + ".webp")))]);
    return artWait;
  }
  const rr = (q, x, y, w, h, r) => { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); };
  /** 점토 한 덩이: 바닥 그림자 + 색 + 왼쪽 위 빛 + 오른쪽 아래 그늘. path(q) 가 길을 만들고, b=[x0,y0,x1,y1] */
  function clay(q, path, col, b, o) {
    o = o || {};
    if (!o.flat) { q.save(); q.translate(4, 6); path(q); q.fillStyle = "rgba(60,35,15,.26)"; q.fill(); q.restore(); }
    path(q); q.fillStyle = col; q.fill();
    q.save(); path(q); q.clip();
    const gr = q.createLinearGradient(b[0], b[1], b[0] + (b[3] - b[1]) * 0.4, b[3]);
    gr.addColorStop(0, "rgba(255,250,235,.4)"); gr.addColorStop(0.5, "rgba(255,250,235,0)"); gr.addColorStop(1, "rgba(80,30,60,.24)");
    q.fillStyle = gr; q.fillRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8);
    q.lineWidth = 3;
    q.save(); q.translate(1.6, 2.2); path(q); q.strokeStyle = "rgba(255,255,255,.3)"; q.stroke(); q.restore();
    q.save(); q.translate(-1.6, -2.2); path(q); q.strokeStyle = "rgba(70,25,50,.2)"; q.stroke(); q.restore();
    q.restore();
  }
  const dot = (q, x, y, r, c) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fillStyle = c; q.fill(); };
  const SHROOM = (() => { // 버섯 갓 외곽(부딪히는 모양과 그림이 같게)
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; pts.push([-46 * u * u * u + -46 * 3 * u * u * t + 46 * 3 * u * t * t + 46 * t * t * t, 4 * u * u * u + -54 * 3 * u * u * t + -54 * 3 * u * t * t + 4 * t * t * t]); }
    return pts;
  })();
  /** 조각 그림(가운데 = 0,0, 세상 단위). back=true 는 터널 안쪽 */
  function drawPiece(q, t, ci, back) {
    const [w, h] = SZ[t];
    if (t === "ramp") {
      clay(q, (z) => rr(z, -w / 2, -h / 2, w, h, 11), MC[ci % 7], [-w / 2, -h / 2, w / 2, h / 2]);
      [-78, 78].forEach((x) => { dot(q, x, 0, 4, "rgba(80,40,20,.4)"); dot(q, x - 1, -1, 1.6, "rgba(255,255,255,.6)"); });
    } else if (t === "xylo") {
      clay(q, (z) => rr(z, -w / 2, -h / 2, w, h, 8), XC[ci % 8], [-w / 2, -h / 2, w / 2, h / 2]);
      [-48, 48].forEach((x) => { dot(q, x, 0, 4.6, "#fff7e3"); dot(q, x, 0, 2, "rgba(80,40,20,.45)"); });
    } else if (t === "funnel") {
      [[-65, 0.75], [65, -0.75]].forEach(([x, a]) => { q.save(); q.translate(x, 0); q.rotate(a); clay(q, (z) => rr(z, -42, -8, 84, 16, 8), "#9566bd", [-42, -8, 42, 8]); dot(q, -30, 0, 3, "rgba(60,20,60,.35)"); dot(q, 30, 0, 3, "rgba(60,20,60,.35)"); q.restore(); });
    } else if (t === "wheel") {
      [0, 1, 2].forEach((i) => { q.save(); q.rotate((i * Math.PI) / 3); clay(q, (z) => rr(z, -64, -8.5, 128, 17, 8.5), [MC[0], MC[2], MC[4]][i], [-64, -8.5, 64, 8.5], { flat: i > 0 }); q.restore(); });
      clay(q, (z) => { z.beginPath(); z.arc(0, 0, 18, 0, 7); }, "#fff0d0", [-18, -18, 18, 18], { flat: true });
      dot(q, 0, 0, 6, "#8a5a3a"); dot(q, -1.5, -1.5, 2, "rgba(255,255,255,.6)");
    } else if (t === "shroom") {
      clay(q, (z) => rr(z, -14, -2, 28, 46, 11), "#f6e3c2", [-14, -2, 14, 44]);
      const cap = (z) => { z.beginPath(); z.moveTo(-46, 4); z.bezierCurveTo(-46, -54, 46, -54, 46, 4); z.quadraticCurveTo(0, 16, -46, 4); z.closePath(); };
      clay(q, cap, "#e5483f", [-46, -40, 46, 12]);
      q.save(); cap(q); q.clip(); [[-24, -14, 9], [8, -26, 7], [27, -8, 8], [-4, -2, 5]].forEach(([x, y, r]) => dot(q, x, y, r, "#fff7e3")); q.restore();
    } else if (t === "bell") {
      dot(q, 0, 34, 7.5, "#c9862b");
      clay(q, (z) => { z.beginPath(); z.moveTo(-29, 24); z.bezierCurveTo(-27, -42, 27, -42, 29, 24); z.closePath(); }, "#f2c035", [-29, -30, 29, 24]);
      clay(q, (z) => rr(z, -34, 18, 68, 12, 6), "#f6cd52", [-34, 18, 34, 30], { flat: true });
      q.lineWidth = 5; q.strokeStyle = "#c9862b"; q.beginPath(); q.arc(0, -32, 6, 0, 7); q.stroke();
    } else if (t === "tunnel") {
      if (back) { rr(q, -85, -24, 170, 48, 16); q.fillStyle = "#4b2f24"; q.fill(); rr(q, -85, -24, 170, 22, 14); q.fillStyle = "rgba(0,0,0,.22)"; q.fill(); return; }
      clay(q, (z) => rr(z, -66, -33, 132, 66, 22), ci % 2 ? "#7fb53a" : "#4f8ebf", [-66, -33, 66, 33]);
      q.save(); rr(q, -66, -33, 132, 66, 22); q.clip();
      [-36, 0, 36].forEach((x) => { q.fillStyle = "rgba(255,247,227,.5)"; q.fillRect(x - 6, -40, 12, 80); });
      q.restore();
    }
  }

  KP.game({
    id: "marbles",
    icon: "🔮",
    badge: "NEW",
    name: "구슬 미끄럼틀",
    cat: "make",
    bubble: false,
    art: "clay",
    setup(ctx) {
      KP.css("marbles", `
        .mb{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#c98d55;touch-action:none;user-select:none;-webkit-user-select:none}
        .mbCam{position:absolute;inset:0;transform-origin:0 0}
        .mbCam>canvas{position:absolute;left:0;top:0;width:100%;height:100%}
        .mbGo{position:absolute;border:0;padding:0;background:transparent;border-radius:50%;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
        .mbBtn{position:absolute;top:8px;width:var(--b);height:var(--b);border:0;padding:0;cursor:pointer;border-radius:22px;background:#fff7e3;box-shadow:0 5px 0 #d9b98a,0 8px 10px rgba(60,35,15,.28);display:flex;align-items:center;justify-content:center;transition:transform .1s,opacity .25s;touch-action:manipulation}
        .mbBtn:active{transform:translateY(4px) scale(.94)}
        .mbBtn img{width:62%;height:62%;pointer-events:none}
        .mbBtn.off{opacity:0;pointer-events:none}
        .mbCamB.pulse{animation:mbP 1.6s ease-in-out infinite}
        @keyframes mbP{0%,60%,100%{transform:none}75%{transform:scale(1.12) rotate(-5deg)}88%{transform:scale(1.04) rotate(4deg)}}
        .mbFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:mbF .42s ease-out forwards}
        @keyframes mbF{from{opacity:.9}to{opacity:0}}
        .mbAn{position:absolute;pointer-events:none;width:10px;height:10px}
        .mbCam>.mbFg{pointer-events:none}
        .mbFrs{position:absolute;overflow:hidden;pointer-events:none}
        .mbFr{position:absolute}
        .mbFr img{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:50% 92%;animation:mbBr 3.4s ease-in-out infinite}
        .mbFr i{position:absolute;left:50%;top:-4%;width:24%;margin-left:-12%;opacity:0;transition:opacity .2s}
        .mbFr i img{position:static;animation:none;display:block}
        .mbFr.win i{opacity:1;animation:mbSt 1s ease-in-out infinite}
        .mbFr.hop{animation:mbHop .42s cubic-bezier(.3,0,.4,1)}
        .mbFr.cheer{animation:mbHop .52s cubic-bezier(.3,0,.4,1) infinite}
        @keyframes mbBr{0%,100%{transform:none}50%{transform:scale(.985,1.022)}}
        @keyframes mbHop{0%,100%{transform:none}40%{transform:translateY(-15%)}}
        @keyframes mbSt{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg) scale(1.15)}}
        .mbGo canvas{width:100%;height:100%;pointer-events:none;display:block;transition:transform .08s}
        .mbGo.dn canvas{transform:scale(.88)}
        .mbGo.ready{animation:mbG 1.5s ease-in-out infinite}
        @keyframes mbG{0%,60%,100%{transform:none}72%{transform:scale(1.09) rotate(-4deg)}86%{transform:scale(1.03) rotate(4deg)}}
        @media (prefers-reduced-motion:reduce){.mbFr img,.mbGo.ready{animation:none}}
      `);
      const host = U.el("div", "mb"), cam = U.el("div", "mbCam"), bgc = document.createElement("canvas"), cv = document.createElement("canvas"), fgc = document.createElement("canvas"), frs = U.el("div", "mbFrs"), an = U.el("div", "mbAn");
      fgc.className = "mbFg";
      cam.append(bgc, frs, cv, fgc); // 아래부터: 벽(안 바뀜) → 친구(화면이 알아서 움직임) → 움직이는 것 → 바구니 앞·담긴 구슬(가끔만 바뀜)
      const go = U.btn("", "mbGo"), camB = U.btn(KP.ui("camera", "📸"), "mbBtn mbCamB off"), clr = U.btn(KP.ui("trash", "🧹"), "mbBtn mbClr");
      go.setAttribute("aria-label", "구슬 쏟기");
      camB.setAttribute("aria-label", "사진 찍기");
      clr.setAttribute("aria-label", "새로 놓기");
      host.append(cam, an, go, camB, clr);
      ctx.body.appendChild(host);
      const g = cv.getContext("2d");

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, s: 1, d: 1, ox: 0, oy: 0, WW: 640, WH: 1000, port: true, rim: 0, floor: 0, y0: 0, y1: 0, hx: 320, bx: 520, nb: 3, tray: { x: 0, y: 0, w: 0, h: 0, cells: [] } };
      let P = [], MB = [], parts = [], fly = [], friends = [];
      let M = null, eng = null, walls = [], acc = 0, nid = 1;
      let state = "off"; // build(만들기) → pour(쏟는 중) → run(굴러가는 중) → done(다 내려옴)
      let T = 0, slow = 1, slowT = 0, shake = 0, camE = 0, camX = 0, camY = 0, wasCam = "";
      let N = NDEF, hopN = 0, spawnT = 0, runT = 0, lastSpawn = 0, round = 0, gate = 0, hopJ = 0, lastTouch = 0;
      let fps = 60, dq = 0, lite = false, lagT = 0, lastDraw = 0, // lite: 굴러가는 중에 느리면 구슬을 돌리지 않고·카메라 없이·소리 드문드문
          perf = { n: 0, sum: 0, worst: 0 }, lastPerf = null;
      let undo = null, saved = false, snapBusy = false, lastTalk = -99, lastKey = "", sess = 0, pressAt = 0, boings = [], seq = [];
      let SP = {}; // 구운 그림
      const drags = new Map(), opt = {}; // opt: 점검용 끄기 스위치
      const snd = { t: {}, ok(k, gap) { if (opt.noSnd) return false; if (lite) gap *= 2; const n = performance.now(); if (n - (this.t[k] || 0) < gap) return false; this.t[k] = n; return true; } };
      const ang = (p) => (TILT[p.t] || 0) * (p.flip ? -1 : 1);
      const at = (t, fn) => seq.push({ t: T + t, fn });
      const live = () => MB.some((m) => !m.caught);

      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        lastTalk = T;
        ctx.tell(t);
      }

      /* ================= 화면 배치 ================= */
      function layout() {
        const W = host.clientWidth, H = host.clientHeight;
        if (!W || !H) return;
        const port = H > W, was = V.port, first = !V.W, oW = V.WW, oH = V.WH;
        V.W = W; V.H = H; V.port = port;
        V.d = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1][dq]);
        const tr = V.tray;
        let bx, by, bw, bh;
        if (port) { // 조각 선반은 아래 한 줄
          const th = U.clamp((W / 7) * 1.2, 64, 96);
          Object.assign(tr, { x: 0, y: H - th, w: W, h: th });
          tr.cells = TYPES.map((t, i) => ({ t, x: (i * W) / 7, y: H - th, w: W / 7, h: th }));
          bx = 0; by = 0; bw = W; bh = H - th;
        } else { // 왼쪽 선반: 낮은 화면(폰 가로)은 두 줄
          const two = H < 480, rows = two ? 4 : 7, ch = H / rows, cw = two ? U.clamp(ch * 0.95, 60, 84) : U.clamp(ch * 1.05, 84, 110);
          Object.assign(tr, { x: 0, y: 0, w: cw * (two ? 2 : 1), h: H });
          tr.cells = TYPES.map((t, i) => ({ t, x: two ? (i % 2) * cw : 0, y: two ? Math.floor(i / 2) * ch : i * ch, w: cw, h: ch }));
          bx = tr.w; by = 0; bw = W - tr.w; bh = H;
        }
        V.s = U.clamp(Math.min(bw, bh) / (port ? 560 : 720), 0.6, 1.3);
        V.ox = bx; V.oy = by; V.WW = bw / V.s; V.WH = bh / V.s;
        V.rim = V.WH - 112; V.floor = V.rim + 54; V.y0 = TOP + 34; V.y1 = V.rim - 58;
        V.hx = port ? V.WW / 2 : Math.max(150, V.WW * 0.17); V.bx = V.hx + 196;
        V.nb = U.clamp(Math.round(V.WW / 240), 3, 5);
        frs.textContent = "";
        Object.assign(frs.style, { left: bx + "px", top: by + "px", width: bw + "px", height: (V.rim + 4) * V.s + "px" }); // 바구니 테두리 아래는 가림 → 친구가 바구니 뒤에 선 것처럼
        const fw = V.WW / V.nb, fs = Math.min(190, fw * 0.86);
        friends = [...Array(V.nb)].map((_, i) => {
          const o = friends[i] || {}, el = U.el("div", "mbFr"), img = U.el("img"), st = U.el("i", "", KP.ui("star", "⭐"));
          img.alt = ""; img.draggable = false;
          el.append(img, st); frs.appendChild(el);
          Object.assign(el.style, { left: (i * fw + fw / 2 - fs / 2) * V.s + "px", top: (V.rim + fs * 0.28 - fs * 0.92) * V.s + "px", width: fs * V.s + "px", height: fs * V.s + "px" });
          img.style.animationDelay = -i * 0.9 + "s";
          return { k: FR[i], el, img, pose: "", joy: o.joy || 0, wave: 0, n: o.n || 0, win: o.win || 0, hopAt: 0 };
        });
        cv.width = bgc.width = fgc.width = Math.round(W * V.d); cv.height = bgc.height = fgc.height = Math.round(H * V.d);
        SP = {};
        // 단추 자리
        const gr = 70 * V.s, bsz = U.clamp(Math.min(W, H) * 0.14, 48, 68);
        Object.assign(go.style, { left: V.ox + V.bx * V.s - gr + "px", top: V.oy + 58 * V.s - gr + "px", width: gr * 2 + "px", height: gr * 2 + "px" });
        host.style.setProperty("--b", bsz + "px");
        if (port) { clr.style.left = "8px"; clr.style.right = ""; camB.style.left = "8px"; camB.style.right = ""; camB.style.top = bsz + 22 + "px"; }
        else { clr.style.right = "8px"; clr.style.left = ""; camB.style.right = bsz + 20 + "px"; camB.style.left = ""; camB.style.top = "8px"; }
        const c0 = tr.cells[0];
        Object.assign(an.style, { left: c0.x + c0.w / 2 - 5 + "px", top: c0.y + c0.h / 2 - 5 + "px" });
        const same = !first && was === port && Math.abs(V.WW - oW) < 0.5 && Math.abs(V.WH - oH) < 0.5; // 화질만 바뀐 것: 구슬·조각 그대로
        if (first || was !== port) { clearBalls(); load(); }
        else if (!same) { clearBalls(); P.forEach((p) => { place(p); sync(p); }); }
        if (!same) buildWalls();
        paintStatic();
      }
      const place = (p) => { p.x = p.fx * V.WW; p.y = V.y0 + p.fy * (V.y1 - V.y0); };
      function fit(p) { // 판 안으로
        const hw = Math.min(SZ[p.t][0] / 2, 60);
        p.x = U.clamp(p.x, hw, V.WW - hw); p.y = U.clamp(p.y, V.y0, V.y1);
        p.fx = p.x / V.WW; p.fy = (p.y - V.y0) / (V.y1 - V.y0);
      }

      /* ================= 굽기 ================= */
      function bake(w, h, fn, pad) {
        pad = pad == null ? 14 : pad;
        const k = V.s * V.d, c = document.createElement("canvas");
        c.width = Math.ceil((w + pad * 2) * k); c.height = Math.ceil((h + pad * 2) * k);
        const q = c.getContext("2d");
        q.scale(k, k); q.translate(pad + w / 2, pad + h / 2);
        fn(q);
        return { c, w: w + pad * 2, h: h + pad * 2 };
      }
      function sprite(t, ci, back) {
        const key = t + ":" + ci + (back ? "b" : "");
        if (SP[key]) return SP[key];
        const [w, h] = SZ[t], im = IMG[back ? "tunnel-back" : t];
        return (SP[key] = bake(w, h, (q) => {
          if (!im) return drawPiece(q, t, ci, back);
          q.drawImage(im, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28); // 그림 파일: 가장자리 여백 14 포함(주문서 규격)
          if (t === "ramp" || t === "xylo") { // 흰 점토 그림에 색을 곱해 입힘
            q.globalCompositeOperation = "multiply"; q.fillStyle = t === "xylo" ? XC[ci % 8] : MC[ci % 7]; q.fillRect(-w, -h * 3, w * 2, h * 6);
            q.globalCompositeOperation = "destination-in"; q.drawImage(im, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28);
            q.globalCompositeOperation = "source-over";
          }
        }));
      }
      function ballSp() {
        if (SP.balls) return SP.balls;
        const k = V.s * V.d, sz = Math.ceil((R + 2) * 2 * k), mk = (fn) => { const c = document.createElement("canvas"); c.width = c.height = sz; const q = c.getContext("2d"); q.translate(sz / 2, sz / 2); q.scale(k, k); fn(q); return c; };
        const rot = MC.map((col, i) => mk((q) => {
          q.beginPath(); q.arc(0, 0, R, 0, 7); q.fillStyle = col; q.fill(); q.clip();
          q.lineCap = "round"; q.lineWidth = 4.5; q.strokeStyle = i === 7 ? "rgba(79,142,191,.75)" : "rgba(255,250,235,.6)";
          q.beginPath(); q.moveTo(-R, -3); q.bezierCurveTo(-4, -12, 4, 8, R, 1); q.stroke();
          q.lineWidth = 2.6; q.strokeStyle = i === 7 ? "rgba(229,72,63,.7)" : "rgba(80,30,60,.22)";
          q.beginPath(); q.moveTo(-R, 6); q.bezierCurveTo(-3, -2, 5, 15, R, 8); q.stroke();
        }));
        const top = mk((q) => {
          let gr = q.createRadialGradient(3, 4, R * 0.5, 0, 0, R);
          gr.addColorStop(0, "rgba(70,25,50,0)"); gr.addColorStop(1, "rgba(70,25,50,.36)");
          q.beginPath(); q.arc(0, 0, R, 0, 7); q.fillStyle = gr; q.fill();
          gr = q.createRadialGradient(-4.5, -5, 0, -4.5, -5, R * 0.62);
          gr.addColorStop(0, "rgba(255,255,255,.78)"); gr.addColorStop(1, "rgba(255,255,255,0)");
          q.fillStyle = gr; q.fill();
        });
        const sh = mk((q) => { const gr = q.createRadialGradient(0, 0, R * 0.3, 0, 0, R + 1.5); gr.addColorStop(0, "rgba(60,35,15,.36)"); gr.addColorStop(1, "rgba(60,35,15,0)"); q.beginPath(); q.arc(0, 0, R + 2, 0, 7); q.fillStyle = gr; q.fill(); });
        const flat = rot.map((c) => mk((q) => { q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(sh, 3 * k, 5 * k); q.drawImage(c, 0, 0); q.drawImage(top, 0, 0); })); // 그림자까지 합친 한 장(구르지 않는 구슬·느린 기기)
        return (SP.balls = { rot, top, sh, flat, half: sz / 2 });
      }
      /** 구슬 통 안에 보이는 자리(아래부터) */
      const SLOTS = (() => {
        const L = [];
        for (let r = 0; r < 5; r++) { const y = 84 - r * 22, use = 22 + (100 - y) * 0.78 - R, n = Math.max(1, Math.floor((2 * use) / 26) + 1); for (let i = 0; i < n; i++) L.push([(i - (n - 1) / 2) * 26, y, (r * 5 + i * 3) % 8]); }
        return L;
      })();
      const hopPath = (q) => { q.beginPath(); q.moveTo(-116, -20); q.lineTo(116, -20); q.lineTo(36, 104); q.lineTo(-36, 104); q.closePath(); };
      /** 벽·구슬 통 뒤쪽 — 한 번만 그림(움직이지 않는 것) */
      function drawBg() {
        const q = bgc.getContext("2d"), k = V.s * V.d;
        q.setTransform(V.d, 0, 0, V.d, 0, 0);
        q.fillStyle = "#c98d55"; q.fillRect(0, 0, V.W, V.H);
        q.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d);
        const im = IMG[V.port ? "bg-p" : "bg-l"] || IMG["bg-l"] || IMG["bg-p"];
        if (im) {
          const f = Math.max(V.WW / im.width, V.WH / im.height);
          q.drawImage(im, (V.WW - im.width * f) / 2, (V.WH - im.height * f) / 2, im.width * f, im.height * f);
        } else { // 임시: 세로 나무 널빤지 벽
          const pw = V.WW / Math.max(4, Math.round(V.WW / 118)), tone = ["#e2b077", "#dba76c", "#e6b780", "#d9a468"];
          let sd = 7;
          const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
          for (let i = 0; i * pw < V.WW; i++) {
            q.fillStyle = tone[(i * 3 + 1) % 4]; q.fillRect(i * pw, 0, pw + 1, V.WH);
            for (let j = 0; j < 7; j++) { const x = i * pw + 8 + rnd() * (pw - 16), y = rnd() * V.WH, l = 60 + rnd() * 240; q.strokeStyle = "rgba(120,70,30," + (0.06 + rnd() * 0.07).toFixed(3) + ")"; q.lineWidth = 1.5 + rnd() * 2; q.lineCap = "round"; q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + 5, y + l * 0.3, x - 5, y + l * 0.7, x + 2, y + l); q.stroke(); }
            q.fillStyle = "rgba(90,45,15,.22)"; q.fillRect(i * pw - 1.5, 0, 3, V.WH);
            q.fillStyle = "rgba(255,240,210,.22)"; q.fillRect(i * pw + 1.5, 0, 2, V.WH);
            [70, V.WH - 150].forEach((y) => { dot(q, i * pw + pw / 2, y, 4.5, "rgba(90,45,15,.35)"); dot(q, i * pw + pw / 2 - 1.2, y - 1.2, 1.6, "rgba(255,240,210,.6)"); });
          }
          const vg = q.createLinearGradient(0, 0, 0, V.WH);
          vg.addColorStop(0, "rgba(255,244,214,.2)"); vg.addColorStop(0.55, "rgba(255,244,214,0)"); vg.addColorStop(1, "rgba(80,40,20,.2)");
          q.fillStyle = vg; q.fillRect(0, 0, V.WW, V.WH);
        }
        // 구슬 통 뒤(안쪽)
        q.save(); q.translate(V.hx, 0);
        if (IMG.hopper) q.drawImage(IMG.hopper, -140, -24, 280, 140);
        else { q.save(); q.translate(5, 7); hopPath(q); q.fillStyle = "rgba(60,35,15,.28)"; q.fill(); q.restore(); hopPath(q); q.fillStyle = "#fbeed3"; q.fill(); q.save(); hopPath(q); q.clip(); const gr = q.createLinearGradient(-116, 0, 116, 0); gr.addColorStop(0, "rgba(120,70,30,.2)"); gr.addColorStop(0.3, "rgba(120,70,30,0)"); gr.addColorStop(1, "rgba(120,70,30,.24)"); q.fillStyle = gr; q.fillRect(-120, -20, 240, 130); q.restore(); }
        q.restore();
        // 바구니 안쪽
        const bw = V.WW / V.nb;
        for (let i = 0; i < V.nb; i++) { rr(q, i * bw + 9, V.rim + 2, bw - 18, 70, 14); q.fillStyle = "#8a5a36"; q.fill(); rr(q, i * bw + 9, V.rim + 2, bw - 18, 26, 13); q.fillStyle = "rgba(40,15,5,.22)"; q.fill(); }
        // 선반
        q.setTransform(V.d, 0, 0, V.d, 0, 0);
        const tr = V.tray;
        q.fillStyle = "#a86a3c"; q.fillRect(tr.x, tr.y, tr.w, tr.h);
        q.fillStyle = "rgba(60,30,10,.3)"; V.port ? q.fillRect(tr.x, tr.y, tr.w, 5) : q.fillRect(tr.x + tr.w - 5, tr.y, 5, tr.h);
        tr.cells.forEach((c) => { rr(q, c.x + 4, c.y + 7, c.w - 8, c.h - 12, 14); q.fillStyle = "rgba(60,30,10,.25)"; q.fill(); rr(q, c.x + 4, c.y + 5, c.w - 8, c.h - 12, 14); q.fillStyle = "#fff0d2"; q.fill(); });
        for (const c of tr.cells) { // 선반의 조각 그림
          const [pw, ph] = SZ[c.t], f = Math.min((c.w - 16) / pw, (c.h - 22) / ph, 1.1 * V.s), sp = sprite(c.t, c.t === "ramp" ? 1 : c.t === "xylo" ? 3 : 0);
          q.save(); q.translate(c.x + c.w / 2, c.y + c.h / 2 - 1); q.scale(f, f);
          if (TILT[c.t]) q.rotate(c.t === "xylo" ? -0.12 : -0.22);
          q.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
          q.restore();
        }
      }
      /** 바구니 앞·구슬 통 앞 + 담긴 구슬 — 구슬이 담길 때만 한 알씩 덧그림(매 장면 다시 그리지 않음) */
      const fq = fgc.getContext("2d");
      function drawFg() {
        const k = V.s * V.d;
        fq.setTransform(1, 0, 0, 1, 0, 0); fq.globalCompositeOperation = "source-over";
        fq.clearRect(0, 0, fgc.width, fgc.height);
        fq.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d);
        let sp = overlay("bfront"); fq.drawImage(sp.c, -4, V.rim - 4, sp.w, sp.h);
        sp = overlay("hfront"); fq.drawImage(sp.c, V.hx - sp.w / 2, -24, sp.w, sp.h);
        for (const m of MB) if (m.caught) stamp(m);
      }
      function stamp(m) { // 이미 그려진 것(바구니 앞) 뒤로 끼워 그림
        const B = ballSp(), k = V.s * V.d, x = V.ox * V.d + m.x * k, y = V.oy * V.d + m.y * k, c = Math.cos(m.a), s = Math.sin(m.a), h = B.half;
        fq.globalCompositeOperation = "destination-over";
        fq.setTransform(1, 0, 0, 1, x, y); fq.drawImage(B.top, -h, -h);
        fq.setTransform(c, s, -s, c, x, y); fq.drawImage(B.rot[m.c], -h, -h);
        fq.setTransform(1, 0, 0, 1, x + 3 * k, y + 5 * k); fq.drawImage(B.sh, -h, -h);
        fq.globalCompositeOperation = "source-over";
      }
      function paintStatic() {
        drawBg(); drawFg();
        go.textContent = ""; go.appendChild(buttonSp(false).c);
      }
      function hop(f) {
        const n = performance.now();
        if (n - f.hopAt < 380) return;
        f.hopAt = n;
        f.el.classList.remove("hop"); void f.el.offsetWidth; f.el.classList.add("hop");
      }
      function overlay(key) { // 바구니 뒤·앞, 구슬 통 앞 — 가로로 긴 그림 한 장씩
        if (SP[key]) return SP[key];
        const w = V.WW / V.nb;
        if (key === "bfront") return (SP[key] = bake(V.WW, 112, (q) => {
          q.translate(-V.WW / 2, -56);
          for (let i = 0; i < V.nb; i++) {
            const x = i * w + 5, bw = w - 10;
            if (IMG.basket) { q.drawImage(IMG.basket, x - 3, 48, bw + 6, 64); continue; }
            clay(q, (z) => rr(z, x, 54, bw, 66, 18), ["#e8b25c", "#dfa450", "#eab968"][i % 3], [x, 54, x + bw, 110], { flat: true });
            q.save(); rr(q, x, 54, bw, 66, 18); q.clip();
            q.strokeStyle = "rgba(120,65,20,.3)"; q.lineWidth = 3;
            for (let y = 70; y < 112; y += 14) { q.beginPath(); for (let xx = x; xx <= x + bw + 12; xx += 12) q.lineTo(xx, y + (((xx - x) / 12) & 1 ? 4 : -4)); q.stroke(); }
            q.restore();
            clay(q, (z) => rr(z, x - 3, 48, bw + 6, 15, 7.5), "#c98a3e", [x - 3, 48, x + bw + 3, 63], { flat: true });
          }
          for (let i = 1; i < V.nb; i++) clay(q, (z) => rr(z, i * w - 7, 2, 14, 56, 7), "#b9763a", [i * w - 7, 2, i * w + 7, 58], { flat: true }); // 칸막이 기둥
        }, 4));
        if (key === "hfront") return (SP[key] = bake(250, 140, (q) => {
          q.translate(0, -52);
          if (IMG.hopper) return;
          q.save(); hopPath(q); q.clip();
          q.fillStyle = "rgba(255,255,255,.2)"; q.beginPath(); q.moveTo(-80, -20); q.lineTo(-52, -20); q.lineTo(-10, 104); q.lineTo(-26, 104); q.closePath(); q.fill();
          q.fillStyle = "rgba(255,255,255,.1)"; q.beginPath(); q.moveTo(30, -20); q.lineTo(44, -20); q.lineTo(20, 104); q.lineTo(12, 104); q.closePath(); q.fill();
          q.restore();
          q.lineCap = "round"; q.lineJoin = "round";
          [["#9a5d30", 13, 2], ["#c98a4e", 10, 0], ["rgba(255,240,210,.35)", 3, -2.5]].forEach(([c, lw, o]) => { q.strokeStyle = c; q.lineWidth = lw; q.beginPath(); q.moveTo(-116 + o, -20); q.lineTo(-36 + o, 104 + (o > 0 ? 1 : 0)); q.moveTo(116 + o, -20); q.lineTo(36 + o, 104); q.stroke(); });
        }, 4));
      }
      function buttonSp(pressed) {
        const key = "btn" + (pressed ? 1 : 0);
        return SP[key] || (SP[key] = bake(120, 120, (q) => {
          if (IMG.button) { q.drawImage(IMG.button, -60, -60, 120, 120); return; }
          clay(q, (z) => { z.beginPath(); z.arc(0, 4, 54, 0, 7); }, "#fff0d0", [-54, -50, 54, 58]);
          const y = pressed ? 5 : -4;
          dot(q, 0, 8, 43, "#a82f28");
          clay(q, (z) => { z.beginPath(); z.arc(0, y, 43, 0, 7); }, "#e5483f", [-43, y - 43, 43, y + 43], { flat: true });
          // 그림 표시: 구슬 셋이 아래로
          [[-15, -12, 9], [13, -14, 8], [-1, 6, 10]].forEach(([x, yy, r]) => { dot(q, x, y + yy, r, "#fff7e3"); dot(q, x - r * 0.3, y + yy - r * 0.3, r * 0.3, "#fff"); });
          q.fillStyle = "#fff7e3"; q.beginPath(); q.moveTo(-12, y + 22); q.lineTo(12, y + 22); q.lineTo(0, y + 34); q.closePath(); q.fill();
        }, 10));
      }

      /* ================= 물리 ================= */
      function initWorld() {
        eng = M.Engine.create();
        eng.gravity.y = 1;
        M.Events.on(eng, "collisionStart", onHit);
        buildWalls();
        P.forEach(mk);
      }
      function buildWalls() {
        if (!eng) return;
        walls.forEach((b) => M.Composite.remove(eng.world, b));
        const o = { isStatic: true, friction: 0.002, frictionStatic: 0, restitution: 0.3, collisionFilter: { category: WALL } }, w = V.WW / V.nb;
        walls = [M.Bodies.rectangle(-60, V.WH / 2 - 200, 120, V.WH + 800, o), M.Bodies.rectangle(V.WW + 60, V.WH / 2 - 200, 120, V.WH + 800, o), M.Bodies.rectangle(V.WW / 2, V.floor + 60, V.WW + 400, 120, o), M.Bodies.rectangle(V.WW / 2, -260, V.WW + 400, 120, o)];
        for (let i = 1; i < V.nb; i++) walls.push(M.Bodies.rectangle(i * w, (V.rim + 8 + V.floor) / 2, 12, V.floor - V.rim - 8, o), M.Bodies.circle(i * w, V.rim + 8, 7, o));
        walls.forEach((b) => (b.kp = { wall: 1 }));
        M.Composite.add(eng.world, walls);
      }
      /** 조각의 물체 만들기 — off=[가운데에서 떨어진 자리 x,y, 기울기] */
      function mk(p) {
        if (!eng) return;
        unmk(p);
        const st = { isStatic: true, friction: 0.002, frictionStatic: 0, restitution: 0.25, collisionFilter: { category: PIECE } }, B = M.Bodies, L = [];
        const add = (b, off, part) => { b.kp = { p, off, part }; L.push(b); };
        if (p.t === "ramp") add(B.rectangle(0, 0, 190, 20, { ...st, chamfer: { radius: 9 } }), [0, 0, 0]);
        else if (p.t === "xylo") add(B.rectangle(0, 0, 130, 20, { ...st, restitution: 0.55, chamfer: { radius: 8 } }), [0, 0, 0]);
        else if (p.t === "funnel") { add(B.rectangle(0, 0, 84, 16, { ...st, chamfer: { radius: 7 } }), [-65, 0, 0.75]); add(B.rectangle(0, 0, 84, 16, { ...st, chamfer: { radius: 7 } }), [65, 0, -0.75]); }
        else if (p.t === "bell") add(B.circle(0, 0, 29, { ...st, restitution: 0.5 }), [0, 2, 0]);
        else if (p.t === "tunnel") { add(B.rectangle(0, 0, 170, 10, { ...st, chamfer: { radius: 4 } }), [0, 28, 0], "in"); add(B.rectangle(0, 0, 170, 10, { ...st, chamfer: { radius: 4 } }), [0, -28, 0]); }
        else if (p.t === "shroom") {
          add(B.rectangle(0, 0, 26, 40, st), [0, 24, 0]);
          const c = M.Vertices.centre(SHROOM.map(([x, y]) => ({ x, y })));
          add(B.fromVertices(0, 0, [SHROOM.map(([x, y]) => ({ x, y }))], { ...st, restitution: 0.2 }), [c.x, c.y, 0], "cap");
        } else if (p.t === "wheel") {
          const w = M.Body.create({ parts: [0, 1, 2].map((i) => B.rectangle(0, 0, 128, 16, { angle: (i * Math.PI) / 3, chamfer: { radius: 7 } })), frictionAir: 0.02, friction: 0.05, frictionStatic: 0, restitution: 0.15, density: 0.0007, collisionFilter: { category: PIECE, mask: BALL } });
          M.Body.setAngle(w, p.a || 0);
          w.kp = { p, off: [0, 0, 0], spin: 1 }; L.push(w);
        }
        p.bodies = L;
        sync(p);
        M.Composite.add(eng.world, L);
      }
      function unmk(p) { if (eng && p.bodies) p.bodies.forEach((b) => M.Composite.remove(eng.world, b)); p.bodies = null; }
      function sync(p) {
        if (!p.bodies) return;
        const a = ang(p), c = Math.cos(a), s = Math.sin(a);
        p.bodies.forEach((b) => {
          const o = b.kp.off;
          M.Body.setPosition(b, { x: p.x + o[0] * c - o[1] * s, y: p.y + o[0] * s + o[1] * c });
          if (b.kp.spin) M.Body.setVelocity(b, { x: 0, y: 0 });
          else M.Body.setAngle(b, a + o[2]);
        });
      }
      function onHit(ev) {
        for (const pr of ev.pairs) {
          const ka = pr.bodyA.kp || pr.bodyA.parent.kp, kb = pr.bodyB.kp || pr.bodyB.parent.kp;
          if (!ka || !kb) continue;
          const m = ka.m || kb.m, o = ka.m ? kb : ka;
          if (!m) continue;
          const v = m.body.speed;
          if (o.m) { if (v + o.m.body.speed > 3 && snd.ok("ck", 40)) A.tone(2300 + Math.random() * 1500, { dur: 0.03, vol: Math.min(0.07, 0.012 + (v + o.m.body.speed) * 0.004) }); continue; }
          if (o.wall) { if (v > 3 && snd.ok("wd", 40)) wood(v); continue; }
          const p = o.p;
          if (!p) continue;
          if (p.t === "xylo") { if (v > 1.2 && snd.ok("x" + p.id, 90)) { A.note(XN[p.ci % 8], { inst: "marimba", dur: 0.5, vol: Math.min(0.34, 0.14 + v * 0.02) }); p.hit = 1; p.sv = 5; spark(m.x, m.y, 1); } }
          else if (p.t === "bell") { if (v > 1.2 && snd.ok("b" + p.id, 130)) { A.note(["G6", "E6", "C7"][p.id % 3], { inst: "bell", dur: 1, vol: Math.min(0.3, 0.12 + v * 0.02) }); p.hit = 1; p.swv += (m.body.velocity.x > 0 ? 1 : -1) * Math.min(4, 1 + v * 0.3); spark(m.x, m.y, 1); } }
          else if (p.t === "shroom" && o.part === "cap") {
            const dx = m.body.position.x - p.x, dy = m.body.position.y - (p.y + 14), l = Math.hypot(dx, dy) || 1;
            if (dy < 0) { const sp = U.clamp(v * 0.95, 8.5, 14); boings.push([m, (dx / l) * sp + U.randf(-1.2, 1.2), (dy / l) * sp]); p.sv = -9; p.hit = 1; if (snd.ok("bo", 70)) A.tone(230 + Math.random() * 60, { to: 520, dur: 0.15, vol: 0.13, type: "triangle" }); }
          } else if (p.t === "wheel") { if (v > 2 && snd.ok("wh", 60)) A.tone(700 + Math.random() * 200, { to: 500, dur: 0.04, vol: 0.05 }); }
          else {
            if (p.t === "tunnel" && o.part === "in" && snd.ok("tn" + p.id, 500)) A.noise({ dur: 0.22, vol: 0.07, bp: 500, bpTo: 1400 });
            if (v > 2.5 && snd.ok("wd", 40)) wood(v);
          }
        }
      }
      const wood = (v) => A.tone(380 + Math.random() * 200, { to: 230, dur: 0.05, vol: Math.min(0.11, 0.02 + v * 0.008), type: "triangle" });
      function addBall(x, y, vx, vy, c) {
        const m = { x, y, a: 0, c, caught: false, still: 0, age: 0, ly: y, chk: 0, stuck: 0, gn: 0, homed: 0, ghost: 0, body: null, vx, vy, va: 0 };
        if (eng) {
          m.body = M.Bodies.circle(x, y, R, { restitution: 0.32, friction: 0.002, frictionStatic: 0, frictionAir: 0.004, density: 0.002, collisionFilter: { category: BALL, mask: WALL | PIECE | BALL } });
          m.body.kp = { m };
          M.Body.setVelocity(m.body, { x: vx, y: vy });
          M.Composite.add(eng.world, m.body);
        }
        MB.push(m);
        return m;
      }
      function clearBalls() {
        if (eng) MB.forEach((m) => m.body && M.Composite.remove(eng.world, m.body));
        MB = []; fly = []; boings = []; seq = [];
        hopN = N; gate = 0; slow = 1; slowT = 0; camE = 0; shake = 0;
        friends.forEach((f) => { f.n = 0; f.win = 0; f.joy = 0; });
        if (state !== "off") { state = "build"; face(); }
        if (V.W) drawFg();
      }
      const basketOf = (x) => U.clamp(Math.floor(x / (V.WW / V.nb)), 0, V.nb - 1);
      function caught(m) {
        if (m.caught) return;
        m.caught = true;
        if (m.body) { M.Body.setVelocity(m.body, { x: 0, y: 0 }); M.Body.setStatic(m.body, true); }
        const f = friends[basketOf(m.x)];
        f.n++; f.joy = Math.max(f.joy, 0.7); hop(f);
        if (!opt.sim) stamp(m);
        if (snd.ok("in", 45)) A.note(["C6", "E6", "G6", "A6", "C7"][U.rand(5)], { inst: "marimba", dur: 0.18, vol: 0.1 });
      }
      function ghost(m, t) { // 잠깐 조각을 통과
        m.ghost = Math.max(m.ghost, t);
        if (m.body) m.body.collisionFilter.mask = WALL | BALL;
      }
      /** 물리 한 걸음 뒤: 빠르기 제한·통통 튀기·물레방아 제자리 */
      function post() {
        for (const b of boings) if (!b[0].caught && b[0].body) M.Body.setVelocity(b[0].body, { x: b[1], y: b[2] });
        boings.length = 0;
        for (const m of MB) {
          if (m.caught) continue;
          const b = m.body, v = b.velocity, sp = b.speed;
          if (sp > 21) M.Body.setVelocity(b, { x: (v.x / sp) * 21, y: (v.y / sp) * 21 });
          m.x = b.position.x; m.y = b.position.y; m.a += (v.x / R) * 0.9; // 마찰을 거의 없앴으므로(구슬끼리 비벼 멈추지 않게) 구르는 모습은 빠르기로 그림
        }
        for (const p of P) if (p.t === "wheel" && p.bodies) { const b = p.bodies[0]; M.Body.setPosition(b, { x: p.x, y: p.y }); M.Body.setVelocity(b, { x: 0, y: 0 }); if (Math.abs(b.angularVelocity) > 0.35) M.Body.setAngularVelocity(b, 0.35 * Math.sign(b.angularVelocity)); p.a = b.angle; }
      }
      function stepWorld(dt) {
        acc += dt * slow;
        const h = 1 / 60;
        let n = 0;
        while (acc >= h && n < 3) { acc -= h; n++; M.Engine.update(eng, 1000 / 60); post(); }
        if (acc > h) acc = 0;
      }
      /** 물리 파일을 못 받았을 때: 곧장 떨어져 바구니에 쌓이기 */
      function noMatter(dt) {
        const n = dt * 60 * slow, w = V.WW / V.nb;
        for (const m of MB) {
          if (m.caught) continue;
          m.vy += 0.28 * n; m.x = U.clamp(m.x + m.vx * n, R, V.WW - R); m.y += m.vy * n; m.a += m.vx * 0.05 * n;
          const f = friends[basketOf(m.x)], top = V.floor - R - Math.floor(f.n / Math.max(1, Math.floor((w - 20) / 27))) * 23;
          if (m.y > top) { const i = basketOf(m.x), per = Math.max(1, Math.floor((w - 20) / 27)); m.y = top; m.x = i * w + 14 + R + (f.n % per) * 27 + (Math.floor(f.n / per) % 2) * 9; caught(m); }
        }
      }
      /** 멈춘 구슬 돌보기 — 구슬은 꼭 바구니까지 감 */
      function tend(dt) {
        const still = [];
        for (const m of MB) {
          if (m.caught) continue;
          m.age += dt * slow;
          if (m.ghost > 0 && m.ghost < 90) { m.ghost -= dt; if (m.ghost <= 0 && m.body) m.body.collisionFilter.mask = WALL | PIECE | BALL; }
          const sp = m.body ? m.body.speed : 9;
          if (m.y > V.rim + 6 && sp < 0.7) { m.still += dt; if (m.still > 0.25) caught(m); continue; }
          m.still = sp < 0.5 ? m.still + dt : 0;
          if (m.still > 0.35) still.push(m);
          if (!m.homed && (m.y > V.floor + 40 || m.x < -40 || m.x > V.WW + 40 || m.y < -400)) { home(m); continue; } // 판 밖으로 나간 구슬
          // 아래로 못 내려간 시간(멈춤·덫·끝없는 통통 모두): 2초면 살짝 밀고, 3초면 잠깐 조각을 통과
          if (m.y > m.ly + 20) { m.ly = m.y; m.chk = 0; m.stuck = 0; }
          else if (m.ghost <= 0) m.chk += dt * slow;
          if (m.chk > 2 && !m.stuck && m.body) { m.stuck = 1; M.Body.setVelocity(m.body, { x: U.randf(1.5, 3.2) * U.pick([-1, 1]), y: -U.randf(1, 2.5) }); if (snd.ok("pk", 150)) A.sfx("pop"); }
          if (m.chk > (m.gn ? 1.3 : 3)) { ghost(m, 0.55); m.gn = 1; m.chk = m.gn ? 0.6 : 2.3; } // 한 번 갇혔던 구슬은 다음 덫에서 더 빨리 통과
          if (m.age > 10 || runT > 6.5) ghost(m, 99); // 너무 오래 걸리면 남은 구슬은 조각을 지나 내려옴
          if (m.age > 12 || runT > 8) { if (!m.homed) home(m); else if ((m.homed += dt) > 1.6) { if (m.body) M.Body.setPosition(m.body, { x: m.x, y: Math.min(m.y, V.floor - R) }); caught(m); } }
        }
        // 바구니 위로 수북이 쌓인 구슬: 담긴 구슬에 기대 멈췄으면 담긴 것으로
        if (still.length) for (const m of still) if (m.y > V.rim - 90 && MB.some((o) => o.caught && Math.hypot(o.x - m.x, o.y - m.y) < R * 2 + 3)) caught(m);
      }
      function home(m) { // 마지막 보루: 바구니로 데려감
        const i = basketOf(U.clamp(m.x, 0, V.WW)), w = V.WW / V.nb;
        m.x = i * w + w / 2 + U.randf(-30, 30); m.y = V.rim - 30; m.homed = 0.01;
        if (m.body) { M.Body.setPosition(m.body, { x: m.x, y: m.y }); M.Body.setVelocity(m.body, { x: 0, y: 2 }); ghost(m, 99); }
      }

      /* ================= 조각 ================= */
      function newPiece(t, ci) {
        const n = P.filter((p) => p.t === t).length;
        return { id: nid++, t, ci: ci != null ? ci : t === "xylo" ? n % 8 : U.rand(7), x: 0, y: 0, fx: 0.5, fy: 0.5, flip: 0, a: 0, w: 0.5, va: 0, sq: 0, sv: 0, hit: 0, sw: 0, swv: 0, held: false, pop: 0, bodies: null };
      }
      function addPiece(p) { P.push(p); p.va = ang(p); mk(p); }
      function removePiece(p, quiet) {
        unmk(p);
        P = P.filter((q) => q !== p);
        if (!quiet) { puff(p.x, p.y, 7); A.sfx("whoosh"); }
      }
      function setAll(list) {
        P.slice().forEach((p) => removePiece(p, true));
        list.forEach(([t, fx, fy, flip, ci], i) => {
          const p = newPiece(typeof t === "number" ? TYPES[t] : t, ci);
          if (!SZ[p.t]) return;
          p.fx = U.clamp(+fx || 0, 0, 1); p.fy = U.clamp(+fy || 0, 0, 1); p.flip = flip ? 1 : 0; p.pop = -i * 0.12;
          place(p); addPiece(p);
        });
      }
      const key = () => "marbles:" + (V.port ? "p" : "l");
      const pack = () => P.map((p) => [TYPES.indexOf(p.t), Math.round(p.fx * 1000) / 1000, Math.round(p.fy * 1000) / 1000, p.flip, p.ci]);
      function save() { KP.store.set(key(), pack()); }
      function load() {
        const L = KP.store.get(key(), null);
        setAll(Array.isArray(L) ? L.slice(0, MAXP) : starter(V));
        undo = null; face();
      }
      function changed() { undo = null; save(); face(); }
      /** 손을 뗀 자리에 놓기 */
      function drop(p, fresh) {
        p.held = false;
        fit(p);
        if (fresh && TILT[p.t]) p.flip = p.x > V.WW * (V.port ? 0.5 : 0.7) ? 1 : 0; // 알맞게 기울기: 넓은 쪽으로 흐르게
        sync(p);
        p.sv = 7; A.sfx("drop");
        if (p.t === "xylo") A.note(XN[p.ci % 8], { inst: "marimba", dur: 0.4, vol: 0.2 });
        while (P.length > MAXP) removePiece(P.find((q) => q !== p));
        if (fresh) KP.store.set("marbles:made", 1);
        changed(); setHint();
      }
      function freeSpot() { // 톡 눌러 놓을 때: 다른 조각에서 먼 자리
        let best = null, bd = -1;
        for (let i = 0; i < 24; i++) {
          const x = U.randf(0.12, 0.88) * V.WW, y = V.y0 + U.randf(0.04, 0.96) * (V.y1 - V.y0), d = P.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, (q.y - y) * 1.4)), 1e9);
          if (d > bd) { bd = d; best = [x, y]; }
        }
        return best;
      }
      function tapPiece(p) {
        if (TILT[p.t]) { p.flip ^= 1; sync(p); A.sfx("snap"); if (p.t === "xylo") A.note(XN[p.ci % 8], { inst: "marimba", dur: 0.5, vol: 0.26 }); changed(); }
        else if (p.t === "wheel") { const d = U.pick([-1, 1]); p.w = d * 7; if (p.bodies && live()) M.Body.setAngularVelocity(p.bodies[0], d * 0.3); A.sfx("slide"); }
        else if (p.t === "bell") { A.note(["G6", "E6", "C7"][p.id % 3], { inst: "bell", dur: 1, vol: 0.26 }); p.swv += U.pick([-4, 4]); spark(p.x, p.y, 2); }
        else if (p.t === "shroom") { p.sv = -10; A.sfx("boing"); }
        else { p.sv = 8; A.sfx("tap2"); }
        p.hit = 1;
      }

      /* ================= 손가락 ================= */
      function pos(e) {
        const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) * V.W) / (r.width || 1), y = ((e.clientY - r.top) * V.H) / (r.height || 1);
        return { x, y, wx: (x - V.ox) / V.s, wy: (y - V.oy) / V.s };
      }
      const inTray = (q) => { const t = V.tray; return q.x >= t.x && q.x < t.x + t.w && q.y >= t.y && q.y < t.y + t.h; };
      function pieceAt(wx, wy) {
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i], [w, h] = SZ[p.t], a = -p.va, dx = wx - p.x, dy = wy - p.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
          const pad = Math.max(10, (56 / V.s - Math.min(w, h)) / 2);
          if (Math.abs(lx) < w / 2 + Math.min(pad, 16) && Math.abs(ly) < h / 2 + pad) return p;
        }
        return null;
      }
      function down(e) {
        if (state === "off" || drags.size > 3) return;
        const q = pos(e);
        lastTouch = T;
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        if (inTray(q)) {
          const c = V.tray.cells.find((c) => q.x >= c.x && q.x < c.x + c.w && q.y >= c.y && q.y < c.y + c.h);
          if (!c) return;
          const p = newPiece(c.t);
          p.x = q.wx; p.y = q.wy - 20; p.held = true; p.pop = 0.5; p.flip = 0;
          addPiece(p);
          A.sfx("pick");
          drags.set(e.pointerId, { p, fresh: true, moved: false, sx: q.x, sy: q.y, ox: 0, oy: -20, t0: T });
          return;
        }
        const p = pieceAt(q.wx, q.wy);
        if (p) { p.sv = 4; A.sfx("tap"); drags.set(e.pointerId, { p, moved: false, sx: q.x, sy: q.y, ox: p.x - q.wx, oy: p.y - q.wy, t0: T }); return; }
        // 빈 곳·친구·구슬 통: 뭘 눌러도 작은 반응
        if (q.wy > V.rim - 110) { const f = friends[basketOf(q.wx)]; hop(f); f.joy = 0.8; if (snd.ok("gg", 150)) A.tone(620 + basketOf(q.wx) * 90, { to: 900 + basketOf(q.wx) * 90, dur: 0.12, vol: 0.12, type: "triangle" }); }
        else if (q.wy < TOP && Math.abs(q.wx - V.hx) < 125) { hopJ = 1; if (snd.ok("rt", 120)) for (let i = 0; i < 4; i++) A.tone(2000 + Math.random() * 1600, { dur: 0.03, vol: 0.04, when: i * 0.035 }); }
        else { puff(q.wx, q.wy, 3); if (snd.ok("tp", 80)) wood(4); }
      }
      function move(e) {
        const D = drags.get(e.pointerId);
        if (!D) return;
        const q = pos(e), p = D.p;
        lastTouch = T;
        if (!D.moved && Math.hypot(q.x - D.sx, q.y - D.sy) > 11) { D.moved = true; p.held = true; if (!D.fresh) A.sfx("pick"); P = P.filter((x) => x !== p).concat(p); }
        if (!D.moved) return;
        p.x = U.clamp(q.wx + D.ox, -V.ox / V.s + 20, V.WW - 20); p.y = U.clamp(q.wy + D.oy, 20, (V.H - V.oy) / V.s - 20);
        D.over = inTray({ x: V.ox + p.x * V.s, y: V.oy + (p.y - D.oy * 0.5) * V.s });
        sync(p);
      }
      function up(e) {
        const D = drags.get(e.pointerId);
        if (!D) return;
        drags.delete(e.pointerId);
        const p = D.p;
        lastTouch = T;
        if (!P.includes(p)) return;
        if (!D.moved) {
          if (!D.fresh) { p.held = false; return tapPiece(p); }
          const s = freeSpot(); // 선반을 톡: 알아서 빈 자리에 놓임
          p.x = s[0]; p.y = s[1]; p.pop = 0;
          return drop(p, true);
        }
        if (e.type !== "pointercancel" && D.over) { removePiece(p); changed(); return; } // 선반으로 돌려놓기
        drop(p, D.fresh);
      }
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);

      /* ================= 쏟기 ================= */
      function pour() {
        if (state === "pour" || state === "run") { // 굴러가는 중에 또 누르면: 구슬이 들썩
          if (!snd.ok("js", 350)) return;
          A.sfx("boing"); shake = 5;
          MB.forEach((m) => { if (!m.caught && m.body) M.Body.setVelocity(m.body, { x: m.body.velocity.x + U.randf(-3, 3), y: m.body.velocity.y - U.randf(2, 5) }); });
          return;
        }
        if (fly.length) return;
        ctx.hint(null);
        camB.classList.add("off"); camB.classList.remove("pulse");
        A.sfx("tap");
        const begin = () => {
          if (!P.length) { setAll(starter(V)); A.sfx("pop"); changed(); at(0.5, start); } // 조각이 하나도 없으면 기본 조각이 통통 나타남
          else start();
        };
        const start = () => {
          state = "pour"; spawnT = 0; runT = 0; lastSpawn = 0; saved = false; perf = { n: 0, sum: 0, worst: 0 };
          slow = 0.3; slowT = 0.55; shake = 7; hopJ = 1; hopN = N;
          friends.forEach((f) => { f.n = 0; f.win = 0; f.wave = 1.2; });
          P.forEach((p) => p.t === "wheel" && p.bodies && M.Body.setAngle(p.bodies[0], p.a));
          A.sfx("whoosh"); A.noise({ dur: 0.9, vol: 0.14, lp: 420 }); A.kick();
          talk("와르르!", true);
          face();
        };
        if (MB.length) { // 또 쏟기: 바구니의 구슬이 통으로 날아 올라감
          MB.forEach((m, i) => { if (m.body && eng) M.Composite.remove(eng.world, m.body); const s = SLOTS[i % SLOTS.length]; fly.push({ c: m.c, x0: m.x, y0: m.y, x1: V.hx + s[0], y1: s[1], t: -i * 0.012, a: m.a }); });
          MB = []; hopN = 0;
          friends.forEach((f) => (f.n = 0));
          drawFg();
          A.sfx("slide");
          at(0.5 + fly.length * 0.012 + 0.15, begin);
        } else begin();
      }
      function spawn(dt) {
        spawnT += dt * Math.max(slow, 0.45);
        gate = Math.min(1, gate + dt * 6);
        while (hopN > 0 && spawnT > 0.052) {
          spawnT -= 0.052; hopN--;
          addBall(V.hx + U.randf(-18, 18), 100, U.randf(-1.7, 1.7), U.randf(2, 4), (N - hopN) % 8);
          if (snd.ok("sp", 50)) A.tone(1500 + Math.random() * 900, { dur: 0.03, vol: 0.04 });
        }
        if (hopN <= 0) { state = "run"; runT = 0; }
      }
      function finish() {
        state = "done"; round++;
        lastPerf = { fps: perf.n ? Math.round((perf.n / perf.sum) * 10) / 10 : 0, worst: Math.round(1 / Math.max(perf.worst, 0.001)), n: N, dq, lite, tickMs: Math.round(((perf.tk || 0) / Math.max(1, perf.n)) * 10) / 10, drawMs: Math.round(((perf.dr || 0) / Math.max(1, perf.n)) * 10) / 10 };
        // 다음 판 구슬 수: 느렸으면 줄이고, 여유 있으면 늘림
        if (lastPerf.fps && lastPerf.fps < 40) N = Math.max(NMIN, N - 8);
        else if (lastPerf.fps > 54) N = Math.min(NMAX, N + 4);
        KP.store.set("marbles:n", N);
        const best = Math.max(...friends.map((f) => f.n));
        friends.forEach((f, i) => { f.joy = 5; f.win = f.n === best && best > 0 ? 1 : 0; at(i * 0.12, () => hop(f)); });
        for (let i = 0; i < 46; i++) parts.push({ k: 2, x: U.randf(0, V.WW), y: U.randf(-60, V.rim * 0.4), vx: U.randf(-40, 40), vy: U.randf(60, 220), r: U.randf(0, 6), vr: U.randf(-6, 6), life: U.randf(1.6, 2.8), max: 2.8, c: MC[U.rand(7)], sz: U.randf(7, 12) });
        ["C5", "E5", "G5", "C6", "E6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.5, vol: 0.22, when: i * 0.09 }));
        const me = sess, r = round;
        at(1.5, async () => {
          if (state !== "done" || round !== r) return; // 그새 또 쏟았으면 축하는 건너뜀
          if ((await ctx.win({ noLevel: true })) === false || sess !== me || state !== "done" || round !== r) return;
          camB.classList.remove("off"); camB.classList.add("pulse");
          face(); setHint();
        });
        face();
      }
      function face() { // 단추 모습
        clr.innerHTML = undo ? KP.ui("undo", "↩️") : KP.ui("trash", "🧹");
        clr.setAttribute("aria-label", undo ? "되돌리기" : "새로 놓기");
        if (state !== "done") { camB.classList.add("off"); camB.classList.remove("pulse"); }
        go.classList.toggle("ready", state === "build" || state === "done");
      }
      function setHint() {
        if (state !== "build" && state !== "done") return;
        ctx.noStar();
        if (round > 0 && !KP.store.get("marbles:made", 0)) ctx.hint( // 한 번 쏟아 본 뒤, 아직 조각을 놓아 본 적이 없으면 끌어 놓기를 보여 줌
          () => an, "끌어서 놓아요!", { dest: () => { const r = cv.getBoundingClientRect(); return { x: r.left + V.ox + V.WW * 0.5 * V.s, y: r.top + V.oy + (V.y0 + (V.y1 - V.y0) * 0.5) * V.s }; } });
        else ctx.hint(() => go, "눌러 봐요!");
      }
      const meant = () => performance.now() - pressAt < 1500 || !pressAt;
      let goDown = 0;
      const press = () => { go.classList.add("dn"); ctx.after(170, () => go.classList.remove("dn")); lastTouch = T; pour(); };
      go.addEventListener("pointerdown", (e) => { e.preventDefault(); KP.audio.unlock(); goDown = performance.now(); press(); });
      go.addEventListener("click", () => { if (performance.now() - goDown > 700) press(); }); // 키보드·보조 기술
      ctx.tap(clr, () => {
        if (!meant()) return;
        if (undo) { const u = undo; setAll(u); undo = null; save(); face(); A.sfx("pop"); return; }
        const was = pack();
        P.forEach((p) => puff(p.x, p.y, 5));
        setAll(starter(V));
        save(); undo = was; face();
        A.sfx("whoosh");
      });
      /* ---------- 사진 ---------- */
      function snap() {
        const k = Math.min(1, 1100 / Math.max(cv.width, cv.height)), c = document.createElement("canvas");
        c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k);
        const q = c.getContext("2d");
        q.drawImage(bgc, 0, 0, c.width, c.height);
        q.save(); q.scale(c.width / V.W, c.height / V.H); q.beginPath(); q.rect(V.ox, V.oy, V.WW * V.s, (V.rim + 4) * V.s); q.clip();
        friends.forEach((f) => { if (f.img.complete && f.img.naturalWidth) q.drawImage(f.img, V.ox + parseFloat(f.el.style.left), V.oy + parseFloat(f.el.style.top), parseFloat(f.el.style.width), parseFloat(f.el.style.height)); });
        q.restore();
        q.drawImage(cv, 0, 0, c.width, c.height); q.drawImage(fgc, 0, 0, c.width, c.height);
        const b = buttonSp(false); q.save(); q.scale(c.width / V.W, c.height / V.H); q.drawImage(b.c, V.ox + (V.bx - b.w / 2) * V.s, V.oy + (58 - b.h / 2) * V.s, b.w * V.s, b.h * V.s); q.restore();
        return c.toDataURL("image/jpeg", 0.86);
      }
      ctx.tap(camB, async () => {
        if (!meant() || snapBusy) return;
        if (saved) return void talk("찰칵!");
        snapBusy = true;
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 }); A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        draw();
        const img = snap(), fl = U.el("div", "mbFlash"), me = sess;
        host.appendChild(fl);
        ctx.after(430, () => fl.remove());
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "marbles", img, t: Date.now(), date: KP.gate.monthDay() });
        snapBusy = false;
        if (!ctx._active || sess !== me) return;
        if (ok === false) return void KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        saved = true;
        camB.classList.remove("pulse");
        KP.toast("🖼️ 내 작품에 저장했어요!");
        A.sfx("sticker");
        talk("찰칵!", true);
        friends.forEach((f) => { f.joy = 2; hop(f); });
      });

      /* ================= 작은 효과 ================= */
      function puff(x, y, n) { for (let i = 0; i < n && parts.length < 110; i++) parts.push({ k: 0, x, y, vx: U.randf(-70, 70), vy: U.randf(-90, 10), life: 0.45, max: 0.45, sz: U.randf(5, 10), c: "rgba(255,244,214,.8)", r: 0, vr: 0 }); }
      function spark(x, y, n) { for (let i = 0; i < n && parts.length < 110; i++) parts.push({ k: 1, x, y, vx: U.randf(-90, 90), vy: U.randf(-150, -40), life: 0.6, max: 0.6, sz: U.randf(6, 10), c: "#fff3a8", r: U.randf(0, 6), vr: U.randf(-5, 5) }); }

      /* ================= 한 장면 ================= */
      function tick(dt) {
        T += dt;
        while (seq.length && seq.some((s) => s.t <= T)) { const i = seq.findIndex((s) => s.t <= T), s = seq.splice(i, 1)[0]; s.fn(); }
        if (slowT > 0) slowT = Math.max(0, slowT - dt);
        else if (slow < 1) slow = Math.min(1, slow + dt * 1.6);
        shake = Math.max(0, shake - dt * 9);
        hopJ = Math.max(0, hopJ - dt * 2.5);
        if (state === "pour") spawn(dt);
        else gate = Math.max(0, gate - dt * 4);
        const moving = live();
        if (moving) {
          if (eng) stepWorld(dt); else noMatter(dt);
          tend(dt);
          if (state === "run") { runT += dt; if (!live()) finish(); }
          rollSound(dt);
        } else if (state === "run") finish();
        // 조각 움직임
        for (const p of P) {
          p.va += (ang(p) - p.va) * Math.min(1, dt * 18);
          p.sv += (-p.sq * 260 - p.sv * 14) * dt; p.sq += p.sv * dt * 0.02;
          p.hit = Math.max(0, p.hit - dt * 3.5);
          if (p.pop < 1) p.pop = Math.min(1, p.pop + dt * 5);
          if (p.t === "bell") { p.swv += (-p.sw * 60 - p.swv * 3) * dt; p.sw += p.swv * dt; }
          if (p.t === "wheel" && !(moving && eng)) { p.w += (0.5 * Math.sign(p.w || 1) - p.w) * Math.min(1, dt * 1.2); p.a += p.w * dt; }
        }
        for (const f of friends) {
          f.joy = Math.max(0, f.joy - dt); f.wave = Math.max(0, f.wave - dt);
          const pose = f.joy > 0 ? "happy" : f.wave > 0 ? "wave" : "stand", ch = state === "done" && f.joy > 1, wn = !!f.win && state === "done";
          if (pose !== f.pose) { f.pose = pose; f.img.src = "assets/clay/pose/" + f.k + "-" + pose + ".webp"; }
          if (ch !== f.ch) f.el.classList.toggle("cheer", (f.ch = ch));
          if (wn !== f.wn) f.el.classList.toggle("win", (f.wn = wn));
        }
        if (state === "build" && Math.random() < dt / 4) U.pick(friends).wave = 1.3;
        for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt / 0.5; if (f.t >= 1) { fly.splice(i, 1); hopN++; if (snd.ok("fl", 40)) A.tone(1200 + hopN * 30, { dur: 0.03, vol: 0.05 }); } }
        for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.k === 2 ? 60 : 260) * dt; q.r += q.vr * dt; if (q.k === 2) q.vx += Math.sin(T * 5 + i) * 60 * dt; }
        // 카메라: 굴러가는 구슬 무리를 따라 살짝 다가감
        const want = state === "pour" || state === "run" ? 1 : 0;
        camE += (want - camE) * Math.min(1, dt * 2.2);
        if (moving) {
          let sx = 0, sy = 0, n = 0;
          for (const m of MB) if (!m.caught) { sx += m.x; sy += m.y; n++; }
          if (n) { camX += (sx / n - camX) * Math.min(1, dt * 3); camY += (sy / n - camY) * Math.min(1, dt * 3); }
        } else if (want === 0 && camE < 0.02) { camX = V.hx; camY = 100; camE = 0; }
      }
      let rollT = 0;
      function rollSound(dt) { // 구르는 소리: 움직이는 구슬의 빠르기·개수에 맞춰
        rollT += dt;
        if (rollT < (lite ? 0.22 : 0.13) || opt.noSnd) return;
        rollT = 0;
        let e = 0, n = 0;
        for (const m of MB) if (!m.caught && m.body) { const s = m.body.speed; if (s > 0.6) { e += Math.min(s, 12); n++; } }
        if (!n) return;
        const v = e / n;
        A.noise({ dur: lite ? 0.24 : 0.16, vol: Math.min(0.09, 0.012 + n * 0.0022 + v * 0.002) * Math.max(0.4, slow), bp: 380 + v * 110, bpTo: 300 + v * 90 });
      }
      function put(sp, x, y, a, sx, sy) {
        g.save(); g.translate(x, y);
        if (a) g.rotate(a);
        if (sx != null) g.scale(sx, sy);
        g.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
        g.restore();
      }
      function drawPieceOn(p, back) {
        const sq = p.sq, pop = p.pop < 1 ? Math.max(0, p.pop) : 1, e = pop < 1 ? 1 - Math.pow(1 - pop, 3) * (1 + 0) : 1, k = (p.held ? 1.08 : 1) * (pop < 1 ? e * (1 + 0.25 * Math.sin(pop * Math.PI)) : 1);
        if (k <= 0) return;
        if (p.t === "wheel") return put(sprite("wheel", 0), p.x, p.y, p.a, k, k);
        if (p.t === "bell") { g.save(); g.translate(p.x, p.y - 32); g.rotate(p.sw * 0.12); const sp = sprite("bell", 0); g.scale(k, k); g.drawImage(sp.c, -sp.w / 2, 32 - sp.h / 2, sp.w, sp.h); g.restore(); return; }
        if (p.t === "shroom") { g.save(); g.translate(p.x, p.y + 44); g.scale(k * (1 - sq * 0.5), k * (1 + sq)); const sp = sprite("shroom", 0); g.drawImage(sp.c, -sp.w / 2, -44 - sp.h / 2, sp.w, sp.h); g.restore(); return; }
        put(sprite(p.t, p.ci, back), p.x, p.y + (p.t === "xylo" ? sq * 6 : 0), p.va, k * (1 + sq * 0.3), k * (1 - sq * 0.5));
        if (p.hit > 0 && !back && p.t !== "tunnel") { g.save(); g.translate(p.x, p.y); g.rotate(p.va); g.globalAlpha = p.hit * 0.45; rr(g, -SZ[p.t][0] / 2, -SZ[p.t][1] / 2, SZ[p.t][0], SZ[p.t][1], 9); g.fillStyle = "#fff"; g.fill(); g.restore(); }
      }
      function drawBalls(list, fast) { // fast: 돌리지 않고 한 장으로(통 안·느린 기기)
        const B = ballSp(), k = V.s * V.d, X0 = V.ox * V.d, Y0 = V.oy * V.d, h = B.half;
        if (fast) { g.setTransform(1, 0, 0, 1, 0, 0); for (const m of list) if (!m.caught) g.drawImage(B.flat[m.c], (X0 + m.x * k - h) | 0, (Y0 + m.y * k - h) | 0); }
        else {
          g.setTransform(1, 0, 0, 1, 0, 0);
          for (const m of list) if (!m.caught) g.drawImage(B.sh, X0 + (m.x + 3) * k - h, Y0 + (m.y + 5) * k - h);
          for (const m of list) {
            if (m.caught) continue;
            const x = X0 + m.x * k, y = Y0 + m.y * k, c = Math.cos(m.a), s = Math.sin(m.a);
            g.globalAlpha = m.ghost > 0 && m.ghost < 90 ? 0.75 : 1;
            g.setTransform(c, s, -s, c, x, y); g.drawImage(B.rot[m.c], -h, -h);
            g.setTransform(1, 0, 0, 1, x, y); g.drawImage(B.top, -h, -h);
          }
          g.globalAlpha = 1;
        }
        g.setTransform(k, 0, 0, k, X0, Y0);
      }
      function draw() {
        const k = V.s * V.d;
        if (!V.W) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        g.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d);
        for (const p of P) if (p.t === "tunnel") drawPieceOn(p, true);
        for (const p of P) if (p.t !== "tunnel" && !p.held) drawPieceOn(p);
        // 통 안의 구슬
        const nShow = Math.min(hopN, SLOTS.length);
        if (nShow && hopJ <= 0 && state !== "pour" && !fly.length) { // 가만히 있는 통: 한 장으로 구워 둠
          const sp = SP["hop" + nShow] || (SP["hop" + nShow] = bake(250, 140, (q) => { const B = ballSp(), u = 1 / (V.s * V.d); for (let i = 0; i < nShow; i++) { const s = SLOTS[i]; q.save(); q.translate(s[0], s[1] - 52); q.rotate(i * 1.3); q.scale(u, u); q.drawImage(B.rot[s[2]], -B.half, -B.half); q.rotate(-i * 1.3); q.drawImage(B.top, -B.half, -B.half); q.restore(); } }, 4));
          g.drawImage(sp.c, V.hx - sp.w / 2, -24, sp.w, sp.h);
        } else if (nShow) {
          const list = [];
          for (let i = 0; i < nShow; i++) { const s = SLOTS[i], j = hopJ * 3; list.push({ x: V.hx + s[0] + Math.sin(T * 40 + i * 2.1) * j, y: s[1] + Math.cos(T * 34 + i) * j, a: 0, c: s[2], ghost: 0 }); }
          drawBalls(list, true);
        }
        drawBalls(MB, lite || dq > 0);
        if (fly.length) drawBalls(fly.filter((f) => f.t > 0).map((f) => { const t = f.t, e = t * t * (3 - 2 * t); return { x: U.lerp(f.x0, f.x1, e), y: U.lerp(f.y0, f.y1, e) - Math.sin(t * Math.PI) * 60, a: f.a + t * 6, c: f.c, ghost: 0 }; }));
        for (const p of P) if (p.t === "tunnel" && !p.held) drawPieceOn(p);
        // 통 아래 문
        put(SP.gate || (SP.gate = bake(80, 14, (q) => clay(q, (z) => rr(z, -40, -7, 80, 14, 7), "#e5483f", [-40, -7, 40, 7], { flat: true }), 4)), V.hx - gate * 58, 106);
        // 효과
        for (const q of parts) {
          const al = Math.min(1, (q.life / q.max) * 2);
          g.globalAlpha = al;
          if (q.k === 1) star(g, q.x, q.y, q.sz, q.c, q.r);
          else if (q.k === 2) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.c; g.fillRect(-q.sz / 2, -q.sz / 3, q.sz, q.sz * 0.66); g.restore(); }
          else dot(g, q.x, q.y, q.sz * (1.4 - q.life / q.max), q.c);
        }
        g.globalAlpha = 1;
        // 들고 있는 조각은 맨 위(선반 위로도 보이게)
        g.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d);
        for (const p of P) if (p.held) { g.save(); g.globalAlpha = 0.9; if (p.t === "tunnel") drawPieceOn(p, true); drawPieceOn(p); g.restore(); }
      }
      function star(q, x, y, r, c, rot) {
        q.save(); q.translate(x, y); if (rot) q.rotate(rot);
        q.beginPath();
        for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i & 1 ? r * 0.48 : r; q.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
        q.closePath(); q.fillStyle = c; q.fill();
        q.restore();
      }

      /* ================= 켜고 끄기 ================= */
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { cancel(); layout(); draw(); setHint(); } };
      function cancel() { drags.forEach((D) => { if (P.includes(D.p)) { if (D.fresh && !D.moved) removePiece(D.p, true); else { D.p.held = false; fit(D.p); sync(D.p); } } }); drags.clear(); }
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.mb = {
        start() {
          sess++;
          state = "build"; T = 0; lite = false; lagT = 0; lastTouch = 0; lastTalk = -99; round = 0; seq = []; parts = []; pressAt = 0;
          N = U.clamp(KP.store.get("marbles:n", NDEF) | 0 || NDEF, NMIN, NMAX);
          V.W = 0; friends = [];
          layout();
          loadArt().then(() => { if (ctx._active) { SP = {}; paintStatic(); friends.forEach((f) => (f.pose = "")); } });
          loadMatter().then((m) => {
            M = m;
            if (!ctx._active || !M || eng) return;
            initWorld();
          });
          ctx.noStar(); // 정답 없는 자유 놀이
          ctx.say("끌어서 놓아요!");
          setHint();
          let bad = 0;
          ctx.loop((dt, now) => {
            const raw = dt;
            dt = Math.min(dt, 0.05);
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            const moving = live();
            bad = fps < 34 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2.5 && dq < 2 && !moving && !drags.size && !fly.length) { bad = 0; dq++; layout(); draw(); } // 느린 기기: 화질 한 단계 내림(구슬이 멈춰 있을 때만)
            const t0 = performance.now();
            tick(dt);
            const t1 = performance.now();
            const quiet = !moving && !drags.size && !fly.length && !parts.length && T - lastTouch > 3;
            if ((!quiet || now - lastDraw > 30) && !opt.noDraw) { lastDraw = now; draw(); } // 가만히 있을 땐 초당 30장
            if (moving && !lite) { lagT = U.clamp(lagT + (dt > 0.0225 ? dt : -dt), 0, 1); if (lagT > 0.3 || opt.lite) lite = true; } // 45장 아래로 0.3초
            if (moving) { perf.n++; perf.sum += raw; if (raw > perf.worst) perf.worst = raw; perf.tk = (perf.tk || 0) + t1 - t0; perf.dr = (perf.dr || 0) + performance.now() - t1; }
            const z = 1 + (dq || lite ? 0 : camE) * (V.port ? 0.07 : 0.05), sx = shake ? Math.sin(T * 91) * shake * 0.6 : 0, sy = shake ? Math.cos(T * 77) * shake * 0.45 : 0;
            const cx = V.ox + camX * V.s, cy = V.oy + camY * V.s;
            const t = (z > 1.001 || shake) && !opt.noCam ? "translate(" + (cx * (1 - z) + sx).toFixed(1) + "px," + (cy * (1 - z) + sy).toFixed(1) + "px) scale(" + z.toFixed(4) + ")" : "";
            if (t !== wasCam) cam.style.transform = wasCam = t;
          });
        },
        stop() {
          cancel();
          if (V.W) save();
          sess++;
          state = "off";
          if (eng) { M.Events.off(eng); M.Composite.clear(eng.world, false); M.Engine.clear(eng); eng = null; }
          P.forEach((p) => (p.bodies = null));
          P = []; MB = []; fly = []; parts = []; seq = []; walls = []; boings = []; SP = {};
          cam.style.transform = wasCam = "";
          cv.width = cv.height = bgc.width = bgc.height = fgc.width = fgc.height = 1; V.W = 0; frs.textContent = ""; go.textContent = "";
          camB.classList.add("off");
        },
        /** 점검용 */
        dbg: {
          V, pour, pos, TYPES, opt,
          get P() { return P; }, get MB() { return MB; }, get state() { return state; }, get eng() { return eng; }, get N() { return N; }, set N(v) { N = v; hopN = v; }, get perf() { return lastPerf; }, get fps() { return fps; }, get hopN() { return hopN; }, get runT() { return runT; }, get friends() { return friends; }, get dq() { return dq; },
          add(t, fx, fy, flip) { const p = newPiece(t); p.fx = fx; p.fy = fy; p.flip = flip ? 1 : 0; place(p); addPiece(p); changed(); return p; },
          clear() { P.slice().forEach((p) => removePiece(p, true)); changed(); },
          reset: () => clearBalls(),
          sim(max) { let t = 0; opt.sim = 1; while (state !== "done" && t < max) { tick(1 / 60); t += 1 / 60; } opt.sim = 0; drawFg(); return t; }, // 그리지 않고 빨리 돌려 보기
          art: () => Object.keys(IMG),
        },
      };
    },
    start(ctx) { ctx.mb.start(); },
    stop(ctx) { ctx.mb.stop(); },
  });
})();
