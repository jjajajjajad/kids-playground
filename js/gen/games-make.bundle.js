/* 자동 생성 — tools/build.js 묶음. 고치려면 원본(16개)을 고치고 다시 빌드 */

/* ==== js/games/make/blocks.js ==== */
/* 블록 와르르 — 풀밭에 점토 블록을 끌어 마음대로 쌓고, 친구를 창문에 쏙 넣고, 공룡·큰 공이 달려와 와장창!
   - 쌓기: 놓는 순간 '맞는 자리'를 계산해 살짝 붙여 줌(place). 놓인 블록은 물리 계산에서 '고정' → 가만히 둔 탑은 절대 떨거나 무너지지 않음.
     무게 중심이 받침 밖이면 그 블록(과 위에 얹힌 것)만 기우뚱하다 진짜로 떨어짐(checkStable → release)
   - 무너뜨리기: 닿는 순간 전부 물리(matter-js, vendor/matter.min.js — 필요할 때만 불러옴)로 바꾸고 잠깐 느리게
   - 좌표: 세상 단위 cube 한 변 = 100, 땅 y=0(위가 −). 화면 크기는 배율(V.s·V.z)만 바꾸므로 돌리거나 나갔다 와도 모양이 그대로
   - 두께: 외곽선(OUT)을 늘 오른쪽 위로 밀어 윗면(밝게)·옆면(어둡게)을 그림. 똑바로 선 블록은 미리 구운 그림, 구르는 블록은 그때그때 그림
   - 그림·외곽선: assets/blocks/*.webp, 규격은 tools/out/newgames4/blocks-assets.md (블록은 무채색 → 점토색을 곱함) */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/blocks/";
  const COL = ["#f06a5e", "#5b9fe8", "#ffd04f", "#8ac75e", "#b48de4", "#ffa3b8", "#ffb05c"]; // 시안의 부드러운 점토색
  // 앞쪽 줄: 가로 화면은 한 줄, 폰 세로는 세 줄(마지막 줄은 두 단추 사이). 두 쪽(기본 블록 / 꾸미기)
  const ROWS = {
    l: [[["b-cube", "b-arch", "b-window", "b-tower", "b-bar", "b-long", "b-tri", "b-small"]], [["b-cyl", "b-half", "d-cone", "d-roof", "d-flag", "d-door", "d-window", "d-flower", "d-star"]]],
    p: [[["b-arch", "b-window", "b-tower"], ["b-bar", "b-tri", "b-long"], ["b-cube", "b-small"]], [["d-roof", "d-cone", "d-flag"], ["b-half", "b-cyl", "d-door", "d-window"], ["d-flower", "d-star"]]],
  };
  const TRAYK = { "b-long": 0.75, "b-small": 1.25, "d-door": 1.15, "d-window": 1.15, "d-flower": 1.25, "d-star": 1.2 }; // 앞쪽 줄에서만 크기 보정
  const ALL = ROWS.l.flat(2);
  const FRIENDS = ["f-cat", "f-pig", "f-rabbit", "f-bear", "f-lion", "f-dog"];
  const DINO = ["run1", "run2", "push", "laugh", "sit", "wave"].map((x) => "dino-" + x);
  const MAX = 30, MAXD = 40; // 블록·꾸미기 최대 개수 (합쳐서 저장 상한 80 안쪽)
  const ZMIN = 0.42; // 가장 작게 보이는 배율
  const G = 1750; // 떨어지는 빠르기(세상 단위/초²) — 물리와 같은 값
  const EX = 25, EY = -17; // 두께 방향(오른쪽 위로 고정)
  /* ---------- 모양: 쌓기·물리는 단순한 볼록 조각, 그림 두께는 외곽선 ---------- */
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const rect = (w, h) => ({ w, h, parts: [box(-w / 2, -h / 2, w / 2, h / 2)] });
  const tri = (w, h) => ({ w, h, parts: [[[-w / 2, h / 2], [-w * 0.02, -h / 2], [w * 0.02, -h / 2], [w / 2, h / 2]]] });
  const SHAPE = {
    "b-cube": rect(100, 100), "b-cyl": rect(75, 100), "b-small": rect(50, 50), "b-bar": rect(200, 100), "b-long": rect(300, 50),
    "b-tri": tri(200, 100),
    "b-half": { w: 200, h: 100, parts: [[...Array(13)].map((_, i) => [-100 * Math.cos((i / 12) * Math.PI), 50 - 100 * Math.sin((i / 12) * Math.PI)])] },
    "b-arch": { w: 200, h: 100, parts: [box(-100, -50, 100, -12), box(-100, -12, -48, 50), box(48, -12, 100, 50)] },
    // 깃발은 x=깃대 자리 (그림은 오른쪽으로 뻗음)
    "b-window": { w: 150, h: 150, parts: [box(-75, -75, 75, -43), box(-75, -43, -50, 75), box(50, -43, 75, 75)] },
    "b-tower": { w: 100, h: 150, parts: [box(-50, -75, 50, -31), box(-43, -31, 43, 75)] },
    "d-cone": { w: 110, h: 104, parts: tri(98, 104).parts }, // 처마는 옆 지붕과 살짝 겹쳐도 됨(나란히 얹히게)
    "d-flag": rect(16, 118), "d-roof": { w: 150, h: 113, parts: tri(146, 113).parts },
    "d-door": rect(56, 74), "d-window": rect(62, 62), "d-flower": rect(48, 48), "d-star": rect(54, 54),
  };
  FRIENDS.forEach((f) => (SHAPE[f] = { w: 100, h: 100, parts: [box(-36, -50, 36, 50)] }));
  // 친구가 들어가는 문: 반폭·위·아래, 얼굴 그림 키
  const DOOR = { "b-arch": { x: 48, top: -12, bot: 50, ph: 98 }, "b-window": { x: 50, top: -43, bot: 75, ph: 112 } };
  const OUT = {
    "b-cube": [[0.083,0.0],[0.917,0.0],[0.978,0.033],[1.0,0.077],[1.0,0.927],[1.0,0.948],[0.963,0.983],[0.917,1.0],[0.083,1.0],[0.048,0.988],[0.018,0.963],[0.0,0.917],[0.0,0.083],[0.022,0.033]],
    "b-cyl": [[0.09,0.0],[0.917,0.0],[0.97,0.022],[0.983,0.037],[1.0,0.062],[1.0,0.932],[0.963,0.978],[0.91,1.0],[0.77,1.0],[0.097,1.0],[0.063,0.988],[0.017,0.963],[0.0,0.938],[0.0,0.058],[0.03,0.022]],
    "b-small": [[0.125,0.0],[0.885,0.0],[0.935,0.025],[0.975,0.065],[1.0,0.115],[1.0,0.895],[0.965,0.955],[0.885,1.0],[0.125,1.0],[0.035,0.945],[0.0,0.865],[0.0,0.145],[0.0,0.095],[0.045,0.045]],
    "b-half": [[0.476,0.0],[0.566,0.0],[0.651,0.043],[0.719,0.092],[0.754,0.128],[0.809,0.198],[0.886,0.343],[0.931,0.463],[0.974,0.632],[0.989,0.733],[1.0,0.818],[1.0,0.907],[0.994,0.943],[0.979,0.978],[0.961,1.0],[0.946,1.0],[0.526,1.0],[0.054,1.0],[0.021,0.978],[0.009,0.953],[0.0,0.907],[0.0,0.838],[0.014,0.733],[0.046,0.557],[0.091,0.407],[0.126,0.323],[0.156,0.263],[0.221,0.163],[0.296,0.083],[0.346,0.048],[0.396,0.022]],
    "b-arch": [[0.046,0.0],[0.954,0.0],[0.969,0.013],[0.984,0.037],[0.994,0.072],[1.0,0.138],[1.0,0.892],[1.0,0.922],[0.991,0.948],[0.976,0.983],[0.954,1.0],[0.806,1.0],[0.771,1.0],[0.756,0.988],[0.749,0.973],[0.741,0.938],[0.739,0.792],[0.734,0.738],[0.716,0.642],[0.691,0.562],[0.651,0.482],[0.614,0.432],[0.561,0.393],[0.516,0.378],[0.461,0.383],[0.429,0.398],[0.389,0.427],[0.344,0.487],[0.316,0.542],[0.294,0.603],[0.276,0.672],[0.261,0.782],[0.259,0.932],[0.251,0.968],[0.241,0.988],[0.226,1.0],[0.044,1.0],[0.024,0.983],[0.009,0.948],[0.0,0.892],[0.0,0.133],[0.006,0.072],[0.016,0.037],[0.024,0.022]],
    "b-bar": [[0.061,0.0],[0.941,0.0],[0.976,0.028],[0.994,0.077],[1.0,0.122],[1.0,0.892],[0.994,0.927],[0.981,0.968],[0.959,1.0],[0.941,1.0],[0.054,1.0],[0.026,0.978],[0.011,0.948],[0.0,0.892],[0.0,0.117],[0.006,0.077],[0.024,0.028],[0.031,0.018]],
    "b-tri": [[0.481,0.0],[0.516,0.0],[0.541,0.037],[0.986,0.843],[1.0,0.882],[1.0,0.948],[0.981,0.978],[0.966,1.0],[0.951,1.0],[0.519,1.0],[0.049,1.0],[0.019,0.978],[0.009,0.958],[0.0,0.927],[0.0,0.882],[0.006,0.858],[0.056,0.757],[0.449,0.033]],
    "b-long": [[0.026,0.0],[0.974,0.0],[0.988,0.035],[0.994,0.075],[1.0,0.155],[1.0,0.855],[0.993,0.945],[0.983,1.0],[0.974,1.0],[0.024,1.0],[0.011,0.965],[0.004,0.925],[0.0,0.875],[0.0,0.135],[0.004,0.085],[0.013,0.035]],
    "b-window": [[0.052,0.0],[0.948,0.0],[0.975,0.012],[0.992,0.028],[1.0,0.048],[1.0,0.952],[1.0,0.965],[0.978,0.988],[0.952,1.0],[0.835,1.0],[0.835,0.525],[0.822,0.448],[0.808,0.412],[0.785,0.368],[0.755,0.328],[0.718,0.292],[0.662,0.252],[0.598,0.225],[0.532,0.212],[0.442,0.215],[0.392,0.228],[0.338,0.252],[0.282,0.292],[0.222,0.358],[0.192,0.412],[0.168,0.488],[0.165,0.512],[0.165,1.0],[0.048,1.0],[0.028,0.992],[0.008,0.972],[0.0,0.948],[0.0,0.052],[0.012,0.025],[0.025,0.012]],
    "b-tower": [[0.033,0.0],[0.217,0.0],[0.237,0.008],[0.247,0.022],[0.253,0.115],[0.273,0.132],[0.287,0.135],[0.338,0.135],[0.352,0.132],[0.372,0.118],[0.378,0.022],[0.407,0.0],[0.593,0.0],[0.613,0.008],[0.623,0.022],[0.627,0.115],[0.647,0.132],[0.662,0.135],[0.713,0.135],[0.728,0.132],[0.748,0.118],[0.752,0.022],[0.772,0.0],[0.782,0.0],[0.968,0.0],[0.988,0.008],[1.0,0.022],[1.0,0.275],[0.973,0.292],[0.927,0.295],[0.927,0.752],[0.927,0.972],[0.922,0.982],[0.902,1.0],[0.887,1.0],[0.113,1.0],[0.083,0.985],[0.072,0.968],[0.072,0.295],[0.033,0.292],[0.013,0.285],[0.0,0.272],[0.0,0.022]],
  }; // 외곽선 0..1 (blocks-shapes.json 의 pts)
  const OL = {};
  for (const k in OUT) OL[k] = OUT[k].map(([x, y]) => [(x - 0.5) * SHAPE[k].w, (y - 0.5) * SHAPE[k].h]);
  OL["d-roof"] = [[-75, 44], [-70, 38], [-7, -52], [0, -56], [7, -52], [70, 38], [75, 44], [73, 54], [66, 56], [-66, 56], [-73, 54]];
  OL["d-cone"] = [[-55, 45], [-5, -49], [0, -52], [5, -49], [55, 45], [54, 50], [50, 52], [-50, 52], [-54, 50]];
  const isTint = (k) => k[0] === "b" || k === "d-cone";
  const isB = (k) => k[0] === "b", isF = (k) => k[0] === "f", isStick = (k) => /^d-(door|window|flower|star)$/.test(k);
  const area = (pts) => {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const c = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
      a += c; cx += (pts[j][0] + pts[i][0]) * c; cy += (pts[j][1] + pts[i][1]) * c;
    }
    return { a: Math.abs(a / 2), x: cx / (3 * a), y: cy / (3 * a) };
  };
  function measure(S) {
    let m = 0, x = 0, y = 0;
    S.parts.forEach((p) => { const r = area(p); m += r.a; x += r.x * r.a; y += r.y * r.a; });
    S.m = m; S.co = [x / m, y / m];
  }
  Object.values(SHAPE).forEach(measure);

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
    const fr = FRIENDS.flatMap((f) => [f, f + "-wow", f + "-peek", f + "-peek-wow", f + "-cheer"]);
    artWait = Promise.all([...ALL, ...DINO, "ball", "ball2", "fg-l", "fg-r", "g-1", "g-2", "g-3", "g-4", ...fr].map((n) => new Promise((res) => {
      if (IMG[n]) return res();
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => { artWait = null; res(); }; // 다음에 열 때 다시
      im.src = DIR + n + ".webp";
    })));
    return artWait;
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixA = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  /** 색마다 면 방향별 밝기 표: 위(왼쪽 위 빛) → 오른쪽 옆면 */
  const NB = 12;
  const SHADES = {};
  function shades(c) {
    return (SHADES[c] = SHADES[c] || [...Array(NB + 1)].map((_, i) => {
      const t = (i / NB) * 2 - 1, b = hex(c); // t: 빛을 보는 정도 -1..1
      return "rgb(" + (t > 0.35 ? mixA(b, [255, 250, 232], ((t - 0.35) / 0.65) * 0.42) : mixA(b, [88, 40, 70], Math.min(1, (0.35 - t) / 1.1) * 0.46)).join(",") + ")";
    }));
  }
  /** 두께(윗면·옆면)를 그림. q 는 '블록 가운데 = 0,0, 단위 = 세상' 으로 맞춰진 상태(회전 없음) */
  function sides(q, k, c, a) {
    const L = OL[k];
    if (!L) return;
    const sh = shades(c), cs = Math.cos(a), sn = Math.sin(a), R = L.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]);
    q.lineWidth = 0.9; q.lineJoin = "round";
    // 앞면 바로 뒤를 같은 색으로 채워, 앞면 가장자리(반투명)로 하늘이 비쳐 흰 실선이 생기지 않게
    q.fillStyle = q.strokeStyle = sh[4];
    q.beginPath(); R.forEach((p, i) => q[i ? "lineTo" : "moveTo"](p[0], p[1])); q.closePath(); q.fill(); q.stroke();
    let cur = -1, run = [];
    const flush = () => {
      if (run.length > 1) {
        q.fillStyle = q.strokeStyle = sh[cur];
        q.beginPath();
        run.forEach((p, i) => q[i ? "lineTo" : "moveTo"](p[0], p[1]));
        for (let i = run.length - 1; i >= 0; i--) q.lineTo(run[i][0] + EX, run[i][1] + EY);
        q.closePath(); q.fill(); q.stroke();
      }
      run = [];
    };
    for (let i = 0; i < R.length; i++) {
      const p = R[i], n = R[(i + 1) % R.length], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l;
      if (nx * EX + ny * EY <= 0) { flush(); cur = -1; continue; }
      const b = Math.round(((nx * -0.45 + ny * -0.89 + 1) / 2) * NB);
      if (b !== cur) { flush(); cur = b; run = [p]; }
      run.push(n);
    }
    flush();
  }

  KP.game({
    id: "blocks",
    icon: "🧱",
    badge: "NEW",
    name: "블록 와르르",
    cat: "make",
    bubble: false,
    setup(ctx) {
      KP.css("blocks", `
        .blk{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#8fc45c;touch-action:none;user-select:none;-webkit-user-select:none}
        .blkCam{position:absolute;inset:0;transform-origin:50% 60%}
        .blkCam>*{position:absolute;inset:0;width:100%;height:100%}
        .blkCam>.blkBg{inset:auto;transform-origin:0 0;background:#8fc45c 0 0/100% 100% no-repeat;will-change:transform}
        .blkCam>.blkAn{pointer-events:none;width:70px;height:70px;inset:auto}
        .blkBtn{position:absolute;border:0;padding:0;cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s;touch-action:manipulation;font-family:inherit;color:#fff;
          background:radial-gradient(circle at 35% 25%,var(--h),var(--m) 60%,var(--d));box-shadow:inset 0 3px 4px rgba(255,255,255,.55),inset 0 -6px 8px rgba(0,0,0,.14),0 5px 8px rgba(50,70,10,.35)}
        .blkBtn:active{transform:scale(.9)}
        .blkBtn img{pointer-events:none;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(90,30,0,.3))}
        .blkGo{--h:#ffd98a;--m:#ff9a3d;--d:#ee6f25;width:var(--b);height:var(--b);right:10px;bottom:10px}
        .blkGo img{width:76%;height:76%;margin-top:-18%}
        .blkGo b{position:absolute;left:-4%;right:-4%;bottom:5%;font-size:calc(var(--b)*.235);font-weight:normal;line-height:1;text-align:center;text-shadow:0 2px 0 #b84a10,0 0 5px #b84a10,2px 0 0 #b84a10,-2px 0 0 #b84a10}
        .blkGo.ready{animation:blkP 1.5s ease-in-out infinite}
        .blkGo.off{opacity:0;pointer-events:none;transition:opacity .25s}
        @keyframes blkP{0%,60%,100%{transform:none}70%{transform:scale(1.1) rotate(-4deg)}80%{transform:scale(1.02) rotate(4deg)}90%{transform:scale(1.06)}}
        .blkGo.ready:active{animation:none;transform:scale(.9)}
        .blkTab{--h:#efe2ff;--m:#c3a2f2;--d:#9a72d6;width:var(--t);height:var(--t);left:10px;bottom:10px}
        .blkTab canvas{width:72%;height:72%;object-fit:contain}
        .blkTab canvas+canvas{position:absolute;width:46%;height:46%;right:4%;top:2%}
      `);
      const host = U.el("div", "blk"), cam = U.el("div", "blkCam"), bg = U.el("div", "blkBg"), cv = document.createElement("canvas"), an = U.el("div", "blkAn");
      cam.append(bg, cv, an);
      const go = U.btn("", "blkBtn blkGo"), tab = U.btn("", "blkBtn blkTab");
      go.setAttribute("aria-label", "와르르");
      tab.setAttribute("aria-label", "블록과 꾸미기 바꾸기");
      host.append(cam, tab, go);
      ctx.body.appendChild(host);
      let g = cv.getContext("2d");

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, s: 80, z: 1, zt: 1, f: 1, fS: 1, cam: 0, camT: 0, fb: 1, cx: 0, gy: 0, gy0: 0, gyS: 0, bg: { x: 0, y: 0, w: 1, h: 1 }, d: 1, r: 1, port: false, slots: [], bt: 100, tb: 70 };
      let P = []; // 놓인 것들: {id,k,c,x,y,a, host,dx,dy,hole, body,dyn,rested, 그림용 ox,oy,sq,sv,sc,wow}
      let nid = 1, page = 0, tray = [], state = "off", act = 0, round = 0;
      let sway = 0, swayV = 0, shake = 0, T = 0, slow = 1, slowT = 0, clock = 0, seq = [], punch = 0, finger = null, fingerT = -9;
      let fps = 60, dq = 0, lastDraw = 0, lastTouch = 0, lastTalk = -99, M = null, eng = null, acc = 0, hiSaid = false;
      let who = "dino", done = false, stopX = 0, lastFin = -1, head = null, dinoB = null, wallB = [], wasCam = "", clouds = [];
      const drags = new Map(), parts = [];
      const homes = FRIENDS.map((k, i) => ({ k, i, x: 0, y: 0, wow: 0, hop: 0, off: 1, sc: 1, show: true })); // 구경하는 친구 자리
      const dino = { x: 0, y: 0, a: 0, img: "dino-wave", sq: 0, sv: 0, face: 1, mode: "home", run: 0, homeX: 0 };
      const ball = { on: false, x: 0, y: 0, a: 0, r: 85, k: "ball", vx: 0, vy: 0, sq: 0 };
      const byId = (id) => P.find((p) => p.id === id);
      const S = (p) => SHAPE[p.k];
      const K = () => V.s * V.z * V.f; // 세상 100 단위의 화면 px
      const X = (x) => V.cx + (x * K()) / 100, Y = (y) => V.gy + (y * K()) / 100;
      const iX = (x) => ((x - V.cx) / K()) * 100, iY = (y) => ((y - V.gy) / K()) * 100;
      const kids = (p) => P.filter((q) => q.host === p.id);
      const nBlocks = () => P.filter((p) => isB(p.k)).length;
      const midX = () => { const L = P.filter((p) => isB(p.k)); return L.reduce((a, p) => a + p.x / L.length, 0); };
      const topY = () => P.reduce((m, p) => (p.host ? m : Math.min(m, p.y - S(p).h / 2)), 0);

      /** 와르르 카메라 c(0 쌓기 → 1 와르르): 재료 줄이 사라진 만큼 땅을 내리고 다가가 탑과 공룡이 화면을 채움. 배경 그림도 같이 움직임 */
      function setCam(c) {
        V.cam = c;
        const e = c * c * (3 - 2 * c);
        V.f = 1 + (V.fS - 1) * e; V.gy = V.gy0 + (V.gyS - V.gy0) * e;
        V.fb = Math.max(1 + (V.f - 1) * 0.6, V.gy / (V.gy0 - V.bg.y)); // 하늘 위가 비지 않을 만큼은 키움
        bg.style.transform = c ? "translate(" + (bX(V.bg.x) - V.bg.x).toFixed(1) + "px," + (bY(V.bg.y) - V.bg.y).toFixed(1) + "px) scale(" + V.fb.toFixed(4) + ")" : "";
      }
      const bX = (x) => V.cx + (x - V.cx) * V.fb, bY = (y) => V.gy + (y - V.gy0) * V.fb; // 배경 위의 자리
      const hX = (h) => U.clamp(V.cx + (h.x - V.cx) * (1 + (V.fb - 1) * 0.3), V.W * 0.045, V.W * 0.955);
      /** 와르르 화면 기준으로 계산 (벽·멈출 자리) */
      function atCam(fn) { const c = V.cam, z = V.z; V.z = flyZ; setCam(1); const v = fn(); V.z = z; setCam(c); return v; }

      /** 말: 서로 자르지 않게 (force 는 장면이 바뀔 때만) */
      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        if (t === talked && T - lastTalk < 2.5) return; // 연타해도 같은 말을 자꾸 처음부터 하지 않게
        lastTalk = T; talked = t;
        ctx.tell(t);
      }
      let talked = "";
      /** 앞말이 끝나길 잠깐(wait 초) 기다렸다 말함 — "쿵쿵, 쿵쿵!"이 "와르르!"에 잘리지 않게 */
      function talkNext(t, wait) {
        if (wait > 0 && KP.voice.busy()) at(0.08, () => talkNext(t, wait - 0.08));
        else talk(t, true);
      }

      /* ================= 소리 ================= */
      const snd = {
        clackT: 0, tipT: -9,
        land(m, h) {
          const f = [220, 247, 262, 294, 330, 392, 440, 494, 523][Math.min(8, Math.round(h / 70))];
          A.note(f, { inst: "marimba", dur: 0.22, vol: 0.26 });
          A.tone(m > 15000 ? 95 : 140, { to: 60, dur: 0.1, vol: 0.26 });
          A.noise({ dur: 0.035, vol: 0.12, bp: 1100, q: 1 });
        },
        clack(v) {
          const n = performance.now();
          if (n - snd.clackT < 38) return;
          snd.clackT = n;
          A.tone(U.randf(300, 760), { to: 190, dur: 0.05, vol: Math.min(0.2, 0.03 + v * 0.014), type: "triangle" });
          A.noise({ dur: 0.03, vol: Math.min(0.13, 0.02 + v * 0.01), bp: U.randf(900, 2200), q: 1.4 });
        },
        step() { A.kick({ vol: 0.5 }); A.noise({ dur: 0.12, vol: 0.09, lp: 500 }); },
        crash() {
          A.kick({ vol: 0.8 });
          A.noise({ dur: 0.7, vol: 0.2, lp: 1700 });
          A.noise({ dur: 0.35, vol: 0.12, bp: 2600, bpTo: 500, q: 0.7 });
          if (KP.sampler) KP.sampler.hit("drums", "crash", { vol: 0.2, rate: 1.15 });
          for (let i = 0; i < 9; i++) A.note(U.pick([262, 330, 392, 440, 523, 659]), { inst: "marimba", dur: 0.2, vol: 0.14, when: 0.05 + i * 0.06 + Math.random() * 0.04 });
        },
        /** 까르르: 짧은 웃음 음을 통통 이어서 (친구마다 높이가 다름) */
        giggle(p = 1, when = 0) {
          for (let i = 0; i < 6; i++) {
            const f = (560 + (i % 2) * 70 - i * 14) * p;
            A.tone(f, { to: f * 0.78, dur: 0.085, vol: 0.085, type: "triangle", when: when + i * 0.105 });
            A.tone(f * 2.02, { to: f * 1.6, dur: 0.05, vol: 0.025, when: when + i * 0.105 });
          }
        },
        boing(f = 200) { A.tone(f, { to: f * 2.6, dur: 0.2, vol: 0.16, type: "triangle" }); },
      };

      /* ================= 그림 굽기 ================= */
      const spr = new Map();
      function canvas(w, h) {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
        return c;
      }
      /** 손으로 문지른 자국 결 (한 번만 만듦) */
      let grainC = null;
      function grain() {
        if (grainC) return grainC;
        const c = (grainC = canvas(420, 300)), q = c.getContext("2d");
        q.lineCap = "round";
        for (let i = 0; i < 250; i++) {
          const x = U.randf(-20, 420), y = U.randf(-20, 300), l = U.randf(14, 75), a = -0.45 + U.randf(-0.5, 0.5), dk = i % 2;
          q.strokeStyle = dk ? "rgba(60,25,40," + U.randf(0.03, 0.09) + ")" : "rgba(255,255,255," + U.randf(0.03, 0.11) + ")";
          q.lineWidth = U.randf(0.8, dk ? 2 : 3.4);
          q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 5, y + Math.sin(a) * l * 0.5 - 6, x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke();
        }
        return c;
      }
      const tintOf = (k, c) => (isTint(k) ? COL[c] : "#dd5650");
      const unit = () => (V.s * V.d) / 100;
      /** 앞면에 빛: 왼쪽 위 밝은 테, 오른쪽 아래 그늘. R = (돌린 뒤의) 외곽선 → 블록이 굴러도 빛은 늘 화면 왼쪽 위에서 */
      function light(q, R) {
        const b = bounds([R]), path = (dx, dy) => { R.forEach((p, i) => q[i ? "lineTo" : "moveTo"](p[0] + dx, p[1] + dy)); q.closePath(); };
        const l = q.createLinearGradient(b.l, b.t, b.l + (b.r - b.l) * 0.35, b.b);
        l.addColorStop(0, "rgba(255,250,225,.3)"); l.addColorStop(0.4, "rgba(255,250,225,.08)"); l.addColorStop(0.62, "rgba(80,30,60,0)"); l.addColorStop(1, "rgba(80,30,60,.13)");
        q.fillStyle = l; q.fillRect(b.l - 2, b.t - 2, b.r - b.l + 4, b.b - b.t + 4);
        q.lineJoin = "round";
        [[3.2, 3.2, 5, "rgba(255,252,232,.16)"], [2, 2, 2.6, "rgba(255,252,232,.34)"], [-4, -4, 9, "rgba(90,35,60,.07)"], [-1.6, -1.6, 4, "rgba(90,35,60,.09)"]].forEach(([dx, dy, lw, st]) => {
          q.save(); // 반대쪽으로 민 모양의 바깥만 칠해 한쪽 테만 남김
          q.beginPath(); q.rect(b.l - 9, b.t - 9, b.r - b.l + 18, b.b - b.t + 18); path(dx, dy); q.clip("evenodd");
          q.lineWidth = lw; q.strokeStyle = q.fillStyle = st;
          q.beginPath(); path(0, 0); q.stroke(); q.fillRect(b.l - 9, b.t - 9, b.r - b.l + 18, b.b - b.t + 18);
          q.restore();
        });
      }
      /** 색 입힌 블록: f0=빛 없는 앞면, f=똑바로 섰을 때 앞면, b=똑바로 섰을 때 두께 */
      function sprite(k, c) {
        const id = k + c;
        let o = spr.get(id);
        if (o) return o;
        const sh = SHAPE[k], u = unit(), w = sh.w * u, h = sh.h * u, im = IMG[k], col = tintOf(k, c);
        const f0 = canvas(w, h), q = f0.getContext("2d");
        q.imageSmoothingQuality = "high";
        if (im) q.drawImage(im, 0, 0, w, h);
        else { q.fillStyle = "#efe6d6"; q.beginPath(); OL[k].forEach((p) => q.lineTo((p[0] + sh.w / 2) * u, (p[1] + sh.h / 2) * u)); q.fill(); }
        let f = f0;
        if (isTint(k)) {
          const mask = canvas(w, h), seed = (k.length * 37 + c * 53) % 120;
          mask.getContext("2d").drawImage(f0, 0, 0);
          q.globalCompositeOperation = "multiply";
          if (im) { q.globalAlpha = 0.55; q.drawImage(im, 0, 0, w, h); q.globalAlpha = 1; } // 그림의 결·명암을 한 번 더 곱해 진하게
          q.fillStyle = col; q.fillRect(0, 0, w, h);
          q.globalCompositeOperation = "source-atop";
          q.drawImage(grain(), seed, seed / 2, 300, 170, 0, 0, 300 * u, 170 * u);
          q.globalCompositeOperation = "destination-in"; q.drawImage(mask, 0, 0);
          f = canvas(w, h);
          const z = f.getContext("2d");
          z.drawImage(f0, 0, 0);
          z.globalCompositeOperation = "source-atop"; z.setTransform(u, 0, 0, u, w / 2, h / 2);
          light(z, OL[k]);
        }
        const b = canvas(w + EX * u + 2, h - EY * u + 2), z = b.getContext("2d");
        z.setTransform(u, 0, 0, u, w / 2, h / 2 - EY * u); // 왼쪽·아래 끝 반 픽셀은 잘려도 앞면이 덮음
        sides(z, k, col, 0);
        z.setTransform(1, 0, 0, 1, 0, 0);
        z.globalCompositeOperation = "source-atop"; z.globalAlpha = 0.8;
        z.drawImage(grain(), 60, 60, 330, 220, 0, 0, 330 * u, 220 * u);
        spr.set(id, (o = { f, f0, b }));
        return o;
      }
      /** 기울어진 블록 한 장(두께+앞면+빛): 22.5도 간격으로 한 번만 굽고, 남는 각도(±11도)만 돌려 그림 */
      const NA = 16, STEP = (Math.PI * 2) / NA, PXMAX = 12e6; // 각도별 그림 합계 상한(픽셀) ≈ 48MB
      let turnPx = 0, bakeN = 0;
      const clearSpr = () => { spr.clear(); turnPx = 0; };
      /** 쌓는 동안 틈틈이(한 프레임에 3ms 까지) 미리 구움 → 와르르 순간에 몰아서 굽느라 끊기지 않게 */
      function bakeAhead() {
        const t0 = performance.now();
        for (let n = 1; n <= NA / 2; n++) for (const p of P) {
          if (!OL[p.k] || turnPx > PXMAX * 0.85) continue;
          for (const i of [n % NA, NA - n]) if (!spr.has(p.k + p.c + "/" + i)) { turned(p.k, p.c, i, true); if (performance.now() - t0 > 3) return; }
        }
      }
      function turned(k, c, i, must) {
        const id = k + c + "/" + i;
        let o = spr.get(id);
        if (o) return o;
        if (!must && ++bakeN > 2) for (let n = 1; n < 6; n++) for (const j of [(i + n) % NA, (i - n + NA) % NA]) { // 한 프레임에 두 장까지만 굽고, 넘치면 가까운 각도로
          const q = spr.get(k + c + "/" + j);
          if (q) return { ...q, da: (n * STEP) * (j === (i + n) % NA ? -1 : 1) };
        }
        const a = i * STEP, sp = sprite(k, c), u = unit(), cs = Math.cos(a), sn = Math.sin(a), R = OL[k].map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]), b = bounds([R]), sh = SHAPE[k];
        const w = b.r - b.l + EX + 4, h = b.b - b.t - EY + 4, x0 = 2 - b.l, y0 = 2 - b.t - EY, F = canvas(w * u, h * u), q = F.getContext("2d");
        q.setTransform(cs * u, sn * u, -sn * u, cs * u, x0 * u, y0 * u);
        q.drawImage(sp.f0, -sh.w / 2, -sh.h / 2, sh.w, sh.h);
        q.setTransform(u, 0, 0, u, x0 * u, y0 * u);
        if (isTint(k)) { q.globalCompositeOperation = "source-atop"; light(q, R); }
        const B = canvas(w * u, h * u), z = B.getContext("2d"); // 두께는 따로 그려 앞면 밑에 깖
        z.setTransform(u, 0, 0, u, x0 * u, y0 * u); sides(z, k, tintOf(k, c), a);
        q.globalCompositeOperation = "destination-over"; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(B, 0, 0);
        turnPx += F.width * F.height;
        if (turnPx > PXMAX) for (const [n, v] of spr) { if (n.includes("/")) { spr.delete(n); turnPx -= v.f.width * v.f.height; } if (turnPx <= PXMAX * 0.9) break; } // 오래된 것부터 비움
        spr.set(id, (o = { f: F, x: x0, y: y0, w: F.width / u, h: F.height / u, da: 0 }));
        return o;
      }
      /** 인물·꾸밈 그림을 쓸 크기로 줄여 둠(매 프레임 큰 그림을 줄이면 느림) */
      function small(n, hUnits) {
        const id = n + "@" + hUnits;
        let o = spr.get(id);
        if (o) return o;
        const im = IMG[n];
        if (!im) return null;
        const h = Math.min(im.height, (hUnits * V.s * V.d) / 100), w = (h * im.width) / im.height, c = canvas(w, h), q = c.getContext("2d");
        q.imageSmoothingQuality = "high";
        q.drawImage(im, 0, 0, c.width, c.height);
        o = { f: c, w: (hUnits * im.width) / im.height, h: hUnits };
        spr.set(id, o);
        return o;
      }
      const FX = {};
      (function bakeFx() {
        const mk = (n, w, h, fn) => { const c = canvas(w, h); fn(c.getContext("2d")); FX[n] = c; };
        mk("dust", 64, 64, (q) => {
          [[32, 34, 22], [18, 40, 13], [47, 40, 13], [26, 22, 13], [42, 24, 11]].forEach(([x, y, r]) => {
            const l = q.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
            l.addColorStop(0, "#fffdf5"); l.addColorStop(0.7, "#f6ead2"); l.addColorStop(1, "#dcc9a5");
            q.fillStyle = l; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();
          });
        });
        mk("shade", 128, 128, (q) => {
          const l = q.createRadialGradient(64, 64, 8, 64, 64, 64);
          l.addColorStop(0, "rgba(38,62,10,.55)"); l.addColorStop(0.6, "rgba(38,62,10,.34)"); l.addColorStop(1, "rgba(38,62,10,0)");
          q.fillStyle = l; q.fillRect(0, 0, 128, 128);
        });
        mk("glow", 64, 64, (q) => {
          const l = q.createRadialGradient(32, 32, 2, 32, 32, 32);
          l.addColorStop(0, "rgba(255,250,215,.95)"); l.addColorStop(0.3, "rgba(255,232,150,.5)"); l.addColorStop(1, "rgba(255,225,130,0)");
          q.fillStyle = l; q.fillRect(0, 0, 64, 64);
        });
        mk("ao", 96, 32, (q) => { // 얹힌 블록이 아래 블록 앞면에 드리우는 그늘
          const l = q.createLinearGradient(0, 0, 0, 32);
          l.addColorStop(0, "rgba(60,20,45,.42)"); l.addColorStop(0.35, "rgba(60,20,45,.2)"); l.addColorStop(1, "rgba(60,20,45,0)");
          q.fillStyle = l; q.fillRect(0, 0, 96, 32);
          const m = q.createLinearGradient(0, 0, 96, 0); // 양 끝은 부드럽게
          m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.1, "#000"); m.addColorStop(0.9, "#000"); m.addColorStop(1, "rgba(0,0,0,0)");
          q.globalCompositeOperation = "destination-in"; q.fillStyle = m; q.fillRect(0, 0, 96, 32);
        });
      })();
      /** 배경 그림 속 점토 구름을 오려(하늘색을 투명하게) 흘러가게 함 */
      const cloudC = {};
      function cloud(port) {
        const n = port ? "bg-p" : "bg-l";
        if (cloudC[n]) return;
        cloudC[n] = true;
        const im = new Image();
        im.onload = () => {
          try {
            const r = port ? [0.005, 0.005, 0.325, 0.11] : [0.005, 0, 0.215, 0.135], sw = r[2] * im.width, sh = r[3] * im.height, c = canvas(300, (300 * sh) / sw), q = c.getContext("2d", { willReadFrequently: true });
            q.drawImage(im, r[0] * im.width, r[1] * im.height, sw, sh, 0, 0, c.width, c.height);
            const D = q.getImageData(0, 0, c.width, c.height), d = D.data;
            for (let i = 0; i < d.length; i += 4) {
              const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width), edge = Math.min(1, x / 12, y / 5, (c.width - x) / 12, (c.height - y) / 12);
              let t = U.clamp((d[i] - d[i + 2] + 30) / 34, 0, 1); t = t * t * (3 - 2 * t); // 하늘은 파랑이 훨씬 큼
              d[i + 3] = 255 * t * edge;
              if (t < 1) { d[i] = Math.max(d[i], 226); d[i + 1] = Math.max(d[i + 1], 214); d[i + 2] = Math.min(d[i + 2], 214); }
            }
            q.putImageData(D, 0, 0);
            cloudC[n] = c;
          } catch (e) {}
        };
        im.src = DIR + n + ".webp";
      }
      /** 별은 부채꼴로 고르게 나눠 출발(처음부터 벌어져 있고 멀리 감), 먼지는 낮게 깔림 */
      const spot = (x, y, sp, u) => {
        if (u < 0) return { x: x + U.randf(-14, 14) * (1 + sp * 2), y, vx: U.randf(-190, 190) * sp, vy: -U.randf(30, 190) * sp };
        const a = Math.PI * (1.08 - 1.16 * u), r = U.randf(12, 55) * sp, v = U.randf(150, 330) * sp;
        return { x: x + Math.cos(a) * r, y: y - Math.sin(a) * r, vx: Math.cos(a) * v * 1.15, vy: -Math.sin(a) * v - 40 };
      };
      const puff = (x, y, n, sp = 1, kind = "dust") => {
        for (let i = 0; i < n && parts.length < 90; i++)
          parts.push({ kind, ...spot(x, y, sp, kind === "star" ? (i + Math.random()) / n : -1), r: U.randf(16, 34) * (kind === "star" ? 1.15 : 1), a: U.randf(0, 6), va: U.randf(-6, 6), t: 0, life: U.randf(0.5, 0.95) * (kind === "star" ? 1.5 : 1), g: kind === "star" ? 700 : -40 });
      };

      /* ================= 화면 배치 ================= */
      function layout() {
        const W = host.clientWidth, H = host.clientHeight;
        if (!W || !H) return;
        V.W = W; V.H = H; V.port = W < H * 0.95;
        const low = !V.port && H < 420;
        V.gy0 = V.gy = H * (V.port ? 0.655 : low ? 0.7 : 0.765);
        V.gyS = H * (V.port ? 0.84 : 0.9);
        V.s = V.port ? Math.min(W * 0.142, H * 0.09) : low ? H * 0.15 : Math.min(H * 0.142, W * 0.074);
        V.cx = W * (V.port ? 0.47 : 0.47);
        V.d = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][dq]);
        setRes();
        clearSpr();
        // 배경: 울타리 밑(그림의 fy)이 땅 선 조금 위에 오게
        const pic = V.port ? { w: 2, h: 3, fy: 0.635 } : { w: 3, h: 2, fy: 0.668 };
        const k = Math.max(W / pic.w, H / pic.h), bh = pic.h * k, bw = pic.w * k;
        const top = Math.max(H - bh, Math.min(0, V.gy - H * (V.port ? 0.075 : 0.12) - pic.fy * bh));
        bg.style.backgroundImage = 'url("' + DIR + (V.port ? "bg-p" : "bg-l") + '.webp")';
        V.bg = { x: (W - bw) / 2, y: top, w: bw, h: bh };
        [["left", V.bg.x], ["top", top], ["width", bw], ["height", bh]].forEach(([n, v]) => (bg.style[n] = v + "px"));
        cloud(V.port);
        clouds = [[0.24, 0.13, 0.2, 5], [0.66, 0.07, 0.15, 3.4], [0.9, 0.24, 0.11, 2.4]].map(([x, y, w, v]) => ({ x: x * W, y: y * H, w: w * (V.port ? 1.7 : 1) * W, v: (v * W) / 1000 }));
        V.bt = V.port ? Math.min(104, W * 0.25) : low ? 80 : Math.min(148, H * 0.2);
        V.tb = V.port ? 72 : low ? 64 : Math.min(96, H * 0.13);
        host.style.setProperty("--b", V.bt + "px");
        host.style.setProperty("--t", V.tb + "px");
        // 구경하는 친구들 (x: 화면 비율, y: 땅 선에서 위로 cube 단위)
        const spots = V.port ? [[0.1, 0.12, 1.35], [0.27, 0.9, 1.15], [0.45, 1.1, 1.02], [0.63, 0.95, 1.12], [0, 0, 1], [0, 0, 1]]
          : [[0.065, -0.3, 1.6], [0.14, 0.4, 1.4], [0.22, 0.85, 1.15], [0.705, 0.85, 1.15], [0.775, 0.3, 1.45], [0.965, 0.95, 1.2]];
        homes.forEach((h, i) => { h.x = spots[i][0] * W; h.y = V.gy0 - spots[i][1] * V.s; h.show = !V.port || i < 4; h.sc = spots[i][2]; h.front = spots[i][1] < 0; });
        V.dinoX = W * (V.port ? 0.86 : 0.885);
        slots();
        fitZoom(true); flyZ = V.z;
        aim(); setCam(V.cam);
        walls();
      }
      /** 그리는 해상도: 느린 기기는 와르르 하는 동안만 낮춤(빠르게 움직여 티가 안 남). 미리 구운 그림은 그대로 씀 */
      let lowRes = false, lagT = 0;
      function setRes() {
        const q = V.d * (lowRes && (state === "smash" || state === "clean") ? 0.68 : 1), w = Math.round(V.W * q), h = Math.round(V.H * q);
        V.r = q;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      }
      /** 와르르 때 얼마나 다가갈지: 탑 전체와 공룡이 들어오는 만큼 */
      function aim() {
        const wide = P.reduce((m, p) => (p.host ? m : Math.max(m, Math.abs(p.x) + S(p).w / 2)), 150);
        const k = Math.min(V.port ? 1.3 : 1.2, (V.gyS * 93) / V.s / (-topY() + 40), ((V.cx - 8) * 100) / V.s / (wide + 25));
        V.fS = U.clamp(k / V.z, 1, 1.7);
      }
      /** 튀어 오른 조각이 화면 위로 나가지 않게 카메라가 물러났다가, 떨어지면 천천히 다시 다가감 */
      let flyZ = 1, camOy = 0;
      function flyZoom(e) {
        let top = ball.on && ball.k === "ball2" ? (done ? ball.y - ball.r : ball.seg > 0 ? ball.peak : -1) : -1;
        P.forEach((p) => { if (p.dyn && p.body) top = Math.min(top, p.y - Math.hypot(S(p).w, S(p).h) * 0.5 + Math.min(0, p.body.velocity.y) * 9 * Math.max(0.3, slow)); });
        const oy = camOy * V.H, y0 = oy - (oy - 6) / (1 + e * 0.12 + 0.02); // 살짝 커진 화면(punch)까지 셈
        V.zt = U.clamp(((V.gy - y0) * 100) / (V.s * V.f * -top), flyZ * 0.5, flyZ);
      }
      const nextColor = () => (colN = (colN + 1 + U.rand(3)) % COL.length);
      let colN = U.rand(7);
      function slots() {
        const R = ROWS[V.port ? "p" : "l"][page], W = V.W, H = V.H, y0 = V.gy0 + V.s * (V.port ? 0.16 : 0.14), room = H - 6 - y0;
        const span = (i) => (V.port && i < R.length - 1 ? [8, W - 8] : [V.tb + 18, W - V.bt - 18]), sum = (a) => a.reduce((m, v) => m + v, 0);
        const kw = (k) => (SHAPE[k].w + (k === "d-flag" ? 60 : EX)) * (TRAYK[k] || 1), kh = (k) => (SHAPE[k].h - EY) * (TRAYK[k] || 1);
        // 모두 같은 비율로, 줄마다 다 들어가는 가장 큰 크기 (누르는 칸은 적어도 64px)
        let sc = (V.s / 100) * 1.05, cw, rh;
        for (let n = 0; n < 60; n++, sc *= 0.97) {
          cw = R.map((r) => r.map((k) => Math.max(65, kw(k) * sc + 6)));
          rh = R.map((r) => Math.max(65, Math.max(...r.map(kh)) * sc + 8));
          if (V.port) rh[rh.length - 1] = Math.max(rh[rh.length - 1], V.bt + 10); // 윗줄이 큰 단추에 가리지 않게
          if (sum(rh) <= room && cw.every((r, i) => sum(r) <= span(i)[1] - span(i)[0])) break;
        }
        const extra = Math.max(0, room - sum(rh)) / R.length, cells = [];
        let y = y0;
        R.forEach((r, i) => {
          const [a, b] = span(i), gap = Math.max(0, b - a - sum(cw[i])) / r.length, hh = rh[i] + extra;
          let x = a;
          r.forEach((k, j) => { const w = cw[i][j] + gap; cells.push({ k, x: x + w / 2, y: y + hh / 2, w, h: hh, sc: sc * (TRAYK[k] || 1), by: y + hh - extra / 2 - 6 }); x += w; });
          y += hh;
        });
        V.slots = cells;
        tray = cells.map((s, i) => (tray[i] && tray[i].k === s.k ? tray[i] : { k: s.k, c: nextColor(), pop: -i * 0.06 }));
      }
      const trayY = (s) => s.by - (SHAPE[s.k].h / 2) * s.sc; // 같은 줄은 밑선을 맞춤
      function fitZoom(now) {
        const room = (V.gy - V.H * 0.03) / V.s;
        let t = Math.min(1, (room * 100) / (-topY() + 28));
        P.forEach((p) => { if (!p.host) t = Math.min(t, (((p.x < 0 ? V.cx : V.W - V.cx) / V.s) * 100) / (Math.abs(p.x) + S(p).w / 2 + 6)); });
        V.zt = Math.max(ZMIN, t);
        if (now) V.z = V.zt;
      }

      /* ================= 쌓기 계산 ================= */
      function verts(p, x = p.x, y = p.y, a = p.a) {
        const c = Math.cos(a), s = Math.sin(a);
        return S(p).parts.map((pt) => pt.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]));
      }
      function vOf(p) {
        if (p._x !== p.x || p._y !== p.y || p._a !== p.a) { p._x = p.x; p._y = p.y; p._a = p.a; p._v = verts(p); p._b = bounds(p._v); }
        return p._v;
      }
      const bb = (p) => { vOf(p); return p._b; };
      function bounds(vs) {
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        for (const q of vs) for (const [x, y] of q) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
        return { l, r, t, b };
      }
      /** 볼록 다각형의 x 에서 위·아래 높이 */
      function env(q, x) {
        let t = 1e9, b = -1e9;
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
          const [x1, y1] = q[j], [x2, y2] = q[i];
          if (x < Math.min(x1, x2) - 1e-6 || x > Math.max(x1, x2) + 1e-6) continue;
          if (Math.abs(x2 - x1) < 1e-6) { t = Math.min(t, y1, y2); b = Math.max(b, y1, y2); continue; }
          const y = y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
          t = Math.min(t, y); b = Math.max(b, y);
        }
        return [t, b];
      }
      /** 겹치는 x 구간에서 (내 아래 → 상대 위) 틈, (상대 아래 → 내 위) 틈 */
      function pair(q, o, fn) {
        const a = bounds([q]), c = bounds([o]), l = Math.max(a.l, c.l), r = Math.min(a.r, c.r);
        if (r - l < 1) return;
        const at = (x) => { const e = env(q, x), f = env(o, x); fn(x, f[0] - e[1], e[0] - f[1]); };
        at(l + 0.2); at(r - 0.2);
        for (const v of q) if (v[0] > l && v[0] < r) at(v[0]);
        for (const v of o) if (v[0] > l && v[0] < r) at(v[0]);
      }
      const solid = (p) => !p.host && p.k !== "d-flag";
      /** (x,y) 에서 아래로 떨어뜨리면 멈추는 y. 겹쳐 있으면 위로 들어 올림. {y, lift} */
      function cast(p, x, y, others) {
        const start = y;
        for (let n = 0; n < 40; n++) {
          const vs = verts(p, x, y, 0), b0 = bounds(vs);
          let drop = -b0.b, lift = b0.b > 0.5 ? b0.b : 0;
          for (const o of others) {
            const ov = vOf(o), ob = o._b;
            if (ob.r <= b0.l + 1 || ob.l >= b0.r - 1) continue;
            for (const a of vs) for (const b of ov) {
              let dn = 1e9, up = 1e9;
              pair(a, b, (_, d, u) => { dn = Math.min(dn, d); up = Math.min(up, u); });
              if (dn === 1e9) continue;
              if (dn >= -1.5) drop = Math.min(drop, dn);
              else if (up < -1.5) lift = Math.max(lift, -dn);
            }
          }
          if (lift > 0) { y -= lift; continue; }
          return { y: y + drop, lift: Math.max(0, start - y) };
        }
        return null;
      }
      /** 받침: [{o(없으면 땅), l, r}] */
      function supports(p, x = p.x, y = p.y, a = p.a) {
        const vs = verts(p, x, y, a), out = [];
        let gl = 1e9, gr = -1e9;
        for (const q of vs) for (const [vx, vy] of q) if (vy > -2) { gl = Math.min(gl, vx); gr = Math.max(gr, vx); }
        if (gr >= gl) out.push({ o: null, l: gl, r: gr });
        for (const o of P) {
          if (o === p || !solid(o) || o.dyn) continue;
          let l = 1e9, r = -1e9;
          for (const q of vs) for (const b of vOf(o)) pair(q, b, (vx, d) => { if (Math.abs(d) < 2) { l = Math.min(l, vx); r = Math.max(r, vx); } });
          if (r >= l) out.push({ o, l, r });
        }
        return out;
      }
      const holds = (p, x, sup) => {
        if (!sup.length) return false;
        const m = 5 + S(p).w * 0.05;
        return x >= Math.min(...sup.map((s) => s.l)) - m && x <= Math.max(...sup.map((s) => s.r)) + m;
      };
      /** 놓을 자리 찾기: 근처의 '딱 맞는' 자리(가운데·모서리·옆에 붙이기·두 기둥 사이)를 우선. auto: 톡 눌렀을 때 알아서 */
      function place(p, x, y, auto) {
        const others = P.filter((o) => o !== p && solid(o) && !o.dyn), sh = S(p), w2 = sh.w / 2;
        const bl = (-(V.cx - 6) / V.s) * 100, br = ((V.W - V.cx - 6) / V.s) * 100;
        x = Math.max(bl + w2, Math.min(br - w2, x));
        if (isF(p.k)) { // 친구 → 빈 문(아치) 안에 쏙
          let best = null, bd = auto ? 1e9 : 80;
          P.forEach((o) => {
            if (!DOOR[o.k] || o.dyn || Math.abs(o.a) > 0.1 || P.some((q) => q !== p && q.host === o.id && q.hole)) return;
            const d = Math.hypot(o.x - x, (o.y + (DOOR[o.k].top + DOOR[o.k].bot) / 2 - y) * 0.9);
            if (d < bd) (bd = d), (best = o);
          });
          if (best) { const dy = (DOOR[best.k].top + DOOR[best.k].bot) / 2; return { x: best.x, y: best.y + dy, host: best.id, hole: true, ok: true, dx: 0, dy }; }
        }
        if (isStick(p.k)) { // 문·창문·꽃·별 → 블록 앞면에 붙이기
          let best = null, bd = 1e9, bo = null;
          P.forEach((o) => {
            if (!isB(o.k) || o.dyn) return;
            const c = Math.cos(-o.a), s = Math.sin(-o.a), ux = x - o.x, uy = y - o.y, lx = ux * c - uy * s, ly = ux * s + uy * c;
            const mx = Math.max(0, S(o).w / 2 - sh.w * 0.42), my = Math.max(0, S(o).h / 2 - sh.h * 0.42);
            const qx = auto ? 0 : U.clamp(lx, -mx, mx), qy = U.clamp(ly, -my, my);
            const d = auto ? kids(o).length * 300 + (S(o).h < 80 || DOOR[o.k] ? 500 : 0) + Math.random() * 60 : Math.hypot(lx - qx, ly - qy);
            if (d < bd) (bd = d), (bo = o), (best = { host: o.id, dx: qx, dy: qy, ok: true });
          });
          if (!best || (!auto && bd > 80)) return null;
          const c = Math.cos(bo.a), s = Math.sin(bo.a);
          best.x = bo.x + best.dx * c - best.dy * s; best.y = bo.y + best.dx * s + best.dy * c;
          return best;
        }
        const xs = new Set(), near = auto ? 1e9 : 95 + w2;
        others.forEach((o) => {
          const b = bb(o);
          if (b.r < x - near || b.l > x + near) return;
          [(b.l + b.r) / 2, b.l + w2, b.r - w2, b.r + w2, b.l - w2].forEach((v) => xs.add(v));
        });
        if (sh.w >= 150) for (const a of others) for (const b of others) if (a.x < b.x && Math.abs(bb(a).t - bb(b).t) < 3 && b.x - a.x < sh.w * 1.3) xs.add((bb(a).l + bb(b).r) / 2);
        if (auto) xs.add(0);
        const raw = !xs.has(x), high = -((V.gy0 - V.H * 0.03) / V.s / ZMIN) * 100 + 28; // 이보다 높으면 가장 작게 봐도 화면 밖
        xs.add(x);
        let best = null;
        xs.forEach((cx) => {
          if (cx < bl + w2 - 0.5 || cx > br - w2 + 0.5) return;
          const dx = Math.abs(cx - x);
          if (!auto && dx > 42) return;
          const c = cast(p, cx, auto ? -4000 : y, others);
          if (!c || c.y - sh.h / 2 < high) return;
          const sup = supports(p, cx, c.y, 0), ok = p.k === "d-flag" || holds(p, cx + sh.co[0], sup);
          const cost = auto
            ? Math.abs(cx) * 0.9 - c.y * (isB(p.k) ? 0.5 : -2) + Math.random() * 90 + (ok ? 0 : 5000) + (sup.some((q) => q.o && /tri|roof|cone/.test(q.o.k)) ? 1500 : 0) // 톡 눌렀을 때 뾰족한 지붕 위에 또 올리지 않게
            : dx * 0.7 + (cx === x && raw ? 14 : 0) + c.lift * 1.1 + Math.max(0, c.y - y) * 0.1 + (ok ? 0 : 55);
          if (!best || cost < best.cost) best = { x: cx, y: c.y, ok, cost };
        });
        return best;
      }
      /** 고정된 것들의 무게를 위에서 아래로 넘기며, 받침 밖으로 쏠린 것을 떨어뜨림 */
      function checkStable() {
        const L = P.filter((p) => !p.host && !p.dyn), info = new Map();
        L.forEach((p) => { p.con = supports(p); info.set(p, { sup: p.con, up: 0, loads: [[p.x + S(p).co[0], isF(p.k) ? 2500 : p.k === "d-flag" ? 500 : S(p).m]] }); });
        L.forEach((p) => info.get(p).sup.forEach((s) => s.o && info.get(s.o) && info.get(s.o).up++));
        const q = L.filter((p) => !info.get(p).up), fall = new Set();
        while (q.length) {
          const p = q.pop(), I = info.get(p);
          let m = 0, x = 0;
          I.loads.forEach((l) => { m += l[1]; x += l[0] * l[1]; });
          x /= m;
          if (p.k === "d-flag") { if (!I.sup.length) reflag(p); }
          else if (!I.sup.length || (!p.rested && !holds(p, x, I.sup))) { fall.add(p); p.tipDir = I.sup.length ? Math.sign(x - (Math.min(...I.sup.map((s) => s.l)) + Math.max(...I.sup.map((s) => s.r))) / 2) : 0; }
          const c = I.sup.map((s) => U.clamp(x, s.l, s.r)), lo = Math.min(...c), hi = Math.max(...c), xx = U.clamp(x, lo, hi);
          I.sup.forEach((s, i) => {
            const J = s.o && info.get(s.o);
            if (!J) return;
            const share = c.length < 2 || hi - lo < 1 ? 1 / c.length : c[i] === lo ? (hi - xx) / (hi - lo) : c[i] === hi ? (xx - lo) / (hi - lo) : 0;
            J.loads.push([c[i], m * share + 0.01]);
            if (--J.up === 0) q.push(s.o);
          });
        }
        if (!fall.size) return;
        for (let more = true; more; ) { // 떨어지는 것 위에 얹힌 것도 함께
          more = false;
          L.forEach((p) => { if (!fall.has(p) && p.k !== "d-flag" && info.get(p).sup.some((s) => s.o && fall.has(s.o))) { fall.add(p); more = true; } });
        }
        release([...fall]);
      }
      function reflag(p) { const r = place(p, p.x, p.y - 4); if (r) settleAt(p, r, true); }

      /* ================= 물리 ================= */
      function initWorld() {
        if (eng || !M) return;
        eng = M.Engine.create({ positionIterations: 10, velocityIterations: 8 });
        eng.gravity.y = 1; eng.gravity.scale = G / 1e6;
        M.Events.on(eng, "collisionStart", (e) => {
          for (const c of e.pairs) {
            const a = c.bodyA.parent, b = c.bodyB.parent, v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
            if (v < 1.6) continue;
            snd.clack(v);
            [a, b].forEach((o) => { const p = o.piece; if (p && isF(p.k) && v > 3) { p.sv = -5; p.wow = Math.max(p.wow, 1); if (T - (p.gT || -9) > 1.2) { p.gT = T; snd.giggle(U.randf(0.85, 1.35)); } } });
            if ((!a.piece || !b.piece) && v > 6) puff((a.piece ? a : b).position.x, 0, 2, 0.6);
          }
        });
        walls();
      }
      function walls() {
        if (!eng) return;
        const fly = state === "smash" || state === "clean", ends = () => (fly ? [iX(12), iX(V.W - 12) - EX] : [iX(-10), iX(V.W + 10)]), [l, r] = fly ? atCam(ends) : ends(), o = { isStatic: true, friction: 0.7, restitution: 0.2 }, side = fly ? { ...o, friction: 0, frictionStatic: 0 } : o;
        M.Composite.remove(eng.world, wallB);
        wallB = [M.Bodies.rectangle(0, 200, 9000, 400, o), M.Bodies.rectangle(l - 200, -3000, 400, 9000, side), M.Bodies.rectangle(r + 200, -3000, 400, 9000, side)];
        M.Composite.add(eng.world, wallB);
      }
      /** 물건 가운데 → 무게 중심 (matter 는 무게 중심 기준) */
      const cen = (p) => { const c = Math.cos(p.a), s = Math.sin(p.a), o = isF(p.k) ? [0, 6] : S(p).co; return [o[0] * c - o[1] * s, o[0] * s + o[1] * c]; };
      function setBody(p, stat) {
        dropBody(p);
        if (!eng || p.host) return;
        let b;
        if (isF(p.k)) b = M.Bodies.circle(0, 0, 44, { density: 0.0006 });
        else {
          const pt = S(p).parts.map((q) => { const c = area(q); return M.Body.create({ position: { x: c.x, y: c.y }, vertices: q.map(([x, y]) => ({ x, y })) }); });
          b = pt.length > 1 ? M.Body.create({ parts: pt }) : pt[0];
        }
        b.parts.forEach((q) => { q.friction = 0.6; q.frictionStatic = 1; q.restitution = isF(p.k) ? 0.55 : 0.16; });
        b.frictionAir = 0.008;
        M.Body.setAngle(b, p.a);
        const c = cen(p);
        M.Body.setPosition(b, { x: p.x + c[0], y: p.y + c[1] });
        if (stat) M.Body.setStatic(b, true);
        b.piece = p; p.body = b; p.pv = null;
        M.Composite.add(eng.world, b);
      }
      function dropBody(p) { if (p.body) { if (eng) M.Composite.remove(eng.world, p.body); p.body = null; } }
      function readBody(p) {
        p.a = p.body.angle;
        const c = cen(p);
        p.x = p.body.position.x - c[0]; p.y = p.body.position.y - c[1];
      }
      /** 고정 → 진짜 물리(떨어짐) */
      function release(list) {
        if (!eng) { // 물리 파일을 아직 못 불러왔으면 아래 자리에 살포시
          list.sort((a, b) => b.y - a.y).forEach((p) => { p.dyn = true; });
          list.forEach((p) => { p.dyn = false; const r = place(p, p.x, p.y); if (r) { settleAt(p, r, true); p.rested = true; } });
          return;
        }
        list.forEach((p) => { p.dyn = true; p.rested = false; p.age = 0; p.still = 0; p.fall = false; p.ox = p.oy = 0; });
        P.forEach((p) => !p.dyn && !p.host && !p.body && setBody(p, true));
        list.forEach((p) => { setBody(p, false); M.Body.setAngularVelocity(p.body, (p.tipDir || 0) * 0.012); });
        if (T - snd.tipT > 2) { snd.tipT = T; A.sfx("slide"); homes.forEach((h) => (h.wow = 1)); if (list.some((p) => p.tipDir)) talk("기우뚱!"); }
      }
      function stepWorld(dt) {
        acc += dt * slow;
        const h = 1 / 60;
        let n = 0;
        while (acc >= h && n++ < 4) {
          acc -= h;
          P.forEach((p) => { if (p.dyn && p.body) p.pv = [p.x, p.y, p.a]; });
          if (dinoB) M.Body.setPosition(dinoB, { x: dino.x, y: -105 - dino.y });
          M.Engine.update(eng, 1000 / 60);
          P.forEach((p) => { if (p.dyn && p.body) readBody(p); });
        }
        if (n > 4) acc = 0;
        if (state !== "build") return;
        let left = 0, froze = false;
        P.forEach((p) => {
          if (!p.dyn || !p.body) return;
          p.age += dt;
          p.still = p.body.speed < 0.3 && Math.abs(p.body.angularSpeed) < 0.004 ? p.still + dt : 0;
          if (p.still > 0.3 || (p.age > 5 && p.body.speed < 1) || p.age > 8) {
            p.dyn = false; p.rested = true; p.pv = null; froze = true;
            setBody(p, true);
          } else left++;
        });
        if (froze && !left) { P.forEach((p) => { if (!p.host) p.con = supports(p); }); fitZoom(); save(); ready(); }
      }
      /** 물리 파일이 없을 때(처음 켜자마자 인터넷이 끊김 등): 간단히 튀어 떨어지기 */
      function noMatter(dt) {
        P.forEach((p) => {
          if (!p.dyn) return;
          const v = p.v || (p.v = [0, 0, 0]), n = dt * 60, f = -S(p).h / 2;
          v[1] += (G / 3600) * n; p.x += v[0] * n; p.y += v[1] * n; p.a += v[2] * n;
          if (p.y > f) { p.y = f; if (Math.abs(v[1]) > 3) snd.clack(Math.abs(v[1])); v[1] *= -0.35; v[0] *= 0.7; v[2] *= 0.6; }
          p.x = Math.max(iX(30), Math.min(iX(V.W - 30), p.x));
        });
      }

      /* ================= 놓기·집기 ================= */
      function newPiece(k, c) { return { id: nid++, k, c, x: 0, y: 0, a: 0, host: 0, sq: 0, sv: 0, ox: 0, oy: 0, sc: 1, wow: 0 }; }
      function settleAt(p, r, hop) {
        const ox = p.x + p.ox, oy = p.y + p.oy;
        p.x = r.x; p.y = r.y; p.a = 0; p.dyn = false; p.rested = false; p.con = null;
        p.host = r.host || 0; p.hole = !!r.hole; p.dx = r.dx || 0; p.dy = r.dy || 0;
        p.ox = ox - r.x; p.oy = oy - r.y; p.vy = hop ? -260 : 60; p.fall = true;
        follow(p);
        setBody(p, true);
      }
      function follow(p) {
        const c = Math.cos(p.a), s = Math.sin(p.a);
        kids(p).forEach((q) => { q.x = p.x + q.dx * c - q.dy * s; q.y = p.y + q.dx * s + q.dy * c; q.a = p.a; });
      }
      function landed(p) {
        const hgt = -(p.y + S(p).h / 2);
        p.sv = -6;
        if (p.host) {
          if (p.hole) { A.sfx("pop"); snd.giggle(1.1, 0.08); p.wow = 1.6; puff(p.x, p.y, 4, 0.7, "star"); talk("까꿍!"); cheer(); }
          else { A.sfx("snap"); puff(p.x, p.y, 3, 0.6, "star"); }
        } else {
          snd.land(S(p).m, hgt);
          puff(p.x - S(p).w * 0.4, p.y + S(p).h / 2, 2, 0.5); puff(p.x + S(p).w * 0.4, p.y + S(p).h / 2, 2, 0.5);
          supports(p).forEach((s) => { if (s.o) { s.o.sv = -2.5; if (isF(s.o.k)) { s.o.wow = 1.2; snd.giggle(1.2); } } });
          if (hgt > 90) swayV += (Math.random() < 0.5 ? -1 : 1) * Math.min(1.5, 0.35 + hgt / 500);
          if (isF(p.k)) { p.wow = 1; snd.giggle(U.randf(0.9, 1.3), 0.05); }
          // 깃발은 늘 꼭대기로
          if (solid(p)) P.filter((f) => f.k === "d-flag" && Math.abs(f.x - p.x) < S(p).w / 2 && f.y + 59 > p.y - S(p).h / 2 + 3).forEach(reflag);
          checkStable();
          if (-topY() > 480 && !hiSaid) { hiSaid = true; talk("우와, 높다!"); homes.forEach((h) => { h.wow = 2; h.hop = 1; }); }
        }
        if (!p.dyn && Math.random() < 0.5) cheer();
        fitZoom(); save(); ready();
      }
      const cheer = () => { const L = homes.filter((q) => !q.gone && q.show); if (L.length) { const h = U.pick(L); h.hop = 1; h.wow = 1.1; } };
      function removePiece(p) { dropBody(p); P = P.filter((q) => q !== p); }
      function goHome(p) { // 친구는 제자리로 폴짝, 나머지는 뿅 사라짐
        kids(p).forEach(goHome);
        removePiece(p);
        if (isF(p.k)) { const h = homes[FRIENDS.indexOf(p.k)]; h.gone = false; h.off = 0; h.fx = X(p.x + p.ox); h.fy = Y(p.y + p.oy + 50); }
        else puff(p.x + p.ox, p.y + p.oy, 3, 0.5);
      }
      function hit(x, y) { // 화면 px → 놓인 것 (작은 화면은 손가락 크기만큼 넉넉히)
        const wx = iX(x), wy = iY(y), pad = Math.max(0, (32 / K()) * 100 - 25);
        let best = null, bd = 1e9;
        P.forEach((p) => {
          if (p.fall && Math.abs(p.oy) > 200) return;
          const c = Math.cos(-p.a), s = Math.sin(-p.a), ux = wx - p.x - (p.k === "d-flag" ? 20 : 0), uy = wy - p.y, sh = S(p);
          const lx = Math.abs(ux * c - uy * s), ly = Math.abs(ux * s + uy * c), q = p.hole && byId(p.host), dr = q && DOOR[q.k], hw = dr ? dr.x : p.k === "d-flag" ? 34 : sh.w / 2, hh = dr ? (dr.bot - dr.top) / 2 : sh.h / 2;
          const out = Math.hypot(Math.max(0, lx - hw), Math.max(0, ly - hh));
          if (out > pad) return;
          const d = out - (p.host ? 30 : 0) - (sh.w < 80 ? 10 : 0);
          if (d < bd) (bd = d), (best = p);
        });
        return best;
      }
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * V.W, ((e.clientY - r.top) / r.height) * V.H]; };
      function down(e) {
        e.preventDefault();
        A.unlock();
        lastTouch = T;
        const [x, y] = pos(e);
        finger = [x, y]; fingerT = T;
        if (state === "smash" || state === "clean") return tickle(x, y);
        if (state !== "build" || drags.size > 1 || drags.has(e.pointerId)) return;
        const D = { x, y, sx: x, sy: y, moved: false, p: null, from: "", tilt: 0, lift: e.pointerType === "mouse" ? 0.15 : 0.45 }, k = K();
        const si = V.slots.findIndex((s) => Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2);
        const fr = homes.filter((h) => h.show && !h.gone && h.off >= 1 && Math.abs(x - h.x) < Math.max(34, V.s * 0.42 * h.sc) && y < h.y + 12 && y > h.y - V.s * h.sc - 8).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        const pc = y < V.gy + V.s * 0.25 ? hit(x, y) : null, dh = 2.3 * k;
        if (pc) {
          if (pc.dyn || [...drags.values()].some((d) => d.p === pc)) return;
          D.p = pc; D.from = "tower"; pc.sv = -4;
          if (isF(pc.k)) { pc.wow = 1.4; snd.giggle(U.randf(0.9, 1.3)); } else A.note(U.pick(["C5", "E5", "G5", "A5"]), { inst: "marimba", dur: 0.2, vol: 0.2 });
        } else if (si >= 0 && tray[si].pop > 0.4) {
          const b = isB(tray[si].k), n = [...P, ...[...drags.values()].map((d) => d.from === "tray" && d.p)].filter((q) => q && !isF(q.k) && isB(q.k) === b).length;
          if (n >= (b ? MAX : MAXD)) { tray[si].wig = T; A.sfx("boing"); talk("와르르 해 볼까요?", true); U.replay(go, "bump"); return; }
          const sl = V.slots[si], p = newPiece(tray[si].k, tray[si].c);
          p.sc = sl.sc / (k / 100); p.x = iX(sl.x); p.y = iY(trayY(sl));
          D.p = p; D.from = "tray"; tray[si] = { k: p.k, c: nextColor(), pop: -0.25 };
          A.sfx("pick");
        } else if (fr) {
          const p = newPiece(fr.k, 0);
          p.sc = fr.sc / V.z; p.x = iX(fr.x); p.y = iY(fr.y) - 50 * p.sc; p.wow = 0.6;
          D.p = p; D.from = "home"; fr.gone = true;
          A.sfx("pick"); snd.boing(330);
        } else if (dino.mode === "home" && Math.abs(x - X(dino.x)) < dh * 0.42 && y > V.gy - dh && y < V.gy + 14) { D.dino = true; D.gx = x - X(dino.x); dino.sv = -5; A.tone(180, { to: 320, dur: 0.18, vol: 0.18, type: "triangle" }); }
        else { A.sfx("tap2"); puff(iX(x), iY(y), 3, 0.5, y < V.gy - V.s ? "star" : "dust"); cheer(); return; }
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
      function pull(D) { // 탑에서 빼기 → 위에 얹힌 것은 진짜로 떨어짐
        const p = D.p;
        if (!P.includes(p) || p.dyn) { D.p = null; return; }
        const was = P.filter((q) => q !== p && !q.host && !q.dyn && q.rested && supports(q).some((s) => s.o === p));
        D.orig = [p.x, p.y];
        dropBody(p); p.fall = false; p.ox = p.oy = 0; p.host = 0; p.hole = false; p.rested = false;
        D.kids = kids(p);
        P = P.filter((q) => q !== p && !D.kids.includes(q));
        A.sfx("pick");
        if (was.length) release(was);
        checkStable();
      }
      function up(e) {
        const D = drags.get(e.pointerId);
        if (!D) return;
        drags.delete(e.pointerId);
        lastTouch = T;
        if (state !== "build") return;
        if (D.dino) {
          if (D.moved) dino.mode = "back";
          else { dino.img = "dino-laugh"; dino.mode = "laugh"; dino.t = T; snd.giggle(0.62); dino.sv = -6; }
          return;
        }
        const p = D.p;
        if (!p || (D.from === "tower" && !D.moved)) return;
        P.push(p, ...(D.kids || []));
        follow(p);
        if (!D.moved) { // 톡 누르기만 해도 알아서 폴짝 올라감
          const r = e.type === "pointercancel" ? null : place(p, 0, 0, true);
          if (!r) return back(p);
          settleAt(p, r); p.vy = -Math.sqrt(2 * G * (Math.max(0, p.oy) + 90));
          return;
        }
        // 앞쪽(블록 놓인 줄)에 놓거나 놓을 데가 없으면 되돌리기
        const r = (e.type === "pointercancel" && D.from !== "tower") || D.y > V.gy + V.s * 0.55 ? null : place(p, p.x, p.y);
        if (r) settleAt(p, r); else back(p);
      }
      function back(p) { A.sfx("slide"); goHome(p); checkStable(); fitZoom(); save(); ready(); }
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      function cancelDrags() {
        drags.forEach((D) => {
          const p = D.p;
          if (!p || (D.from === "tower" && !D.moved)) return;
          P.push(p, ...(D.kids || []));
          const r = D.orig && place(p, D.orig[0], D.orig[1]);
          if (r) settleAt(p, r); else goHome(p);
        });
        drags.clear();
      }
      function tickle(x, y) { // 무너지는 동안에도 만지면 통통
        const p = hit(x, y);
        if (p && p.body && p.dyn) { M.Body.setVelocity(p.body, { x: U.randf(-4, 4), y: -11 }); M.Body.setAngularVelocity(p.body, U.randf(-0.15, 0.15)); snd.boing(260); if (isF(p.k)) snd.giggle(1.2); }
        else puff(iX(x), iY(y), 3, 0.6, "star");
      }
      function ready() { go.classList.toggle("ready", nBlocks() >= 4); }

      /* ================= 와르르! ================= */
      const ACTS = ["dino", "ball", "ball2"];
      const at = (t, fn) => seq.push({ t: clock + t, fn });
      function btnFace() { go.innerHTML = '<img alt="" src="' + DIR + (ACTS[act] === "dino" ? "dino-laugh" : ACTS[act]) + '.webp"><b>와르르!</b>'; }
      // 치우는 동안 누르고 있던 손가락이, 막 돌아온 단추를 누른 셈이 되지 않게 (손을 뗄 때의 click 이 거기 닿음)
      let pressAt = 0, backAt = 0;
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);
      const meant = (e) => !e.isTrusted || e.pointerType === "" || pressAt >= backAt;
      ctx.tap(go, (e) => meant(e) && smash());
      function smash(byHand) {
        if (state !== "build") return;
        if (!nBlocks()) { dino.x = dino.homeX; dino.img = "dino-laugh"; dino.mode = "laugh"; dino.t = T; dino.sv = -6; A.sfx("boing"); talk("블록부터 쌓아 봐요!", true); tray.forEach((t, i) => (t.wig = T + i * 0.07)); return; }
        cancelDrags();
        state = "smash"; seq = []; clock = 0; done = false; head = null;
        ctx.hint(null);
        go.classList.add("off"); go.classList.remove("ready"); tab.style.visibility = "hidden";
        who = byHand ? "dino" : ACTS[act];
        V.camT = 1; aim(); setRes(); lagT = 0; flyZ = V.zt * (V.port ? 0.78 : 1); camOy = 0.5; // 폰 세로는 좁아서 조금 멀리서 봐야 옆으로 퍼짐
        initWorld(); walls();
        if (eng) { eng.positionIterations = 6; eng.velocityIterations = 5; } // 날아다닐 때는 덜 꼼꼼해도 됨
        P.forEach((p) => { p.fall = false; p.ox = p.oy = 0; p.sc = 1; });
        dino.face = 1;
        homes.forEach((q, i) => at(0.2 + i * 0.09, () => { q.hop = 1; q.wow = 9; }));
        if (byHand) { dino.mode = "charge"; dino.v = -900; return; }
        if (who === "dino") {
          talk("쿵쿵, 쿵쿵!", true);
          dino.mode = "windup"; dino.img = "dino-wave";
          [0.15, 0.4, 0.65].forEach((t) => at(t, () => { dino.sv = -5; snd.step(); shake = 5; swayV += 0.5; puff(dino.x + 40, 0, 2, 0.6); }));
          at(0.95, () => { dino.mode = "charge"; dino.v = 120; A.noise({ dur: 0.5, vol: 0.12, bp: 500, bpTo: 2200, q: 0.8, attack: 0.1 }); });
        } else if (who === "ball") {
          talk("커다란 공이 굴러와요!", true);
          Object.assign(ball, { on: true, k: "ball", r: 88, x: iX(V.W) + 110, y: -88, a: 0, vx: -60, held: true, sq: 0 });
          dino.mode = "kick"; dino.x = dino.homeX; dino.img = "dino-wave";
          at(1.0, () => { ball.held = false; ball.vx = -820; dino.img = "dino-push"; dino.sv = -7; A.sfx("boom"); shake = 6; });
        } else {
          talk("통통 공이 날아와요!", true);
          const x0 = iX(-60), tx = midX(), L = tx - x0, r = 78, top = -topY();
          Object.assign(ball, { on: true, k: "ball2", r, x: x0, y: -420, a: 0, vx: 0, vy: 0, sq: 0, seg: 0, u: 0,
            pts: [[x0, -r - 260], [x0 + L * 0.38, -r], [x0 + L * 0.72, -r], [tx, -top - r * 0.6]], dur: [0.5, 0.7, 0.95], up: [40, 330, 120 + top * 0.25] });
          ball.peak = Math.min(...[...Array(20)].map((_, i) => ballY(2, i / 19))) - r; // 가장 높이 뜬 자리(카메라가 미리 물러남)
          dino.mode = "kick"; dino.x = dino.homeX; dino.img = "dino-laugh";
        }
      }
      function runAnim(dt, v) {
        const was = Math.floor(dino.run);
        dino.run += dt * Math.max(5, Math.min(11, v / 90));
        dino.img = Math.floor(dino.run) % 2 ? "dino-run1" : "dino-run2";
        dino.y = Math.abs(Math.sin(dino.run * Math.PI)) * 16;
        if (Math.floor(dino.run) !== was) { snd.step(); puff(dino.x + 60 * dino.face, 0, 2, 0.7); if (state === "smash" && !done) { shake = Math.max(shake, 6); swayV += 0.45; } }
      }
      const ballY = (i, u) => ball.pts[i][1] + (ball.pts[i + 1][1] - ball.pts[i][1]) * u - 4 * ball.up[i] * u * (1 - u);
      function moveSmasher(dt) {
        const d = dt * Math.max(0.1, slow), edge = (h) => Math.max(-1e9, ...P.filter((p) => !p.host && p.y + S(p).h / 2 > -h).map((p) => p.x + S(p).w * 0.46));
        if (dino.mode === "windup") dino.x += (dino.homeX + 30 - dino.x) * Math.min(1, dt * 4);
        if (dino.mode === "charge") {
          dino.v = Math.max(-1050, dino.v - 2600 * d);
          dino.x += dino.v * d;
          runAnim(d, Math.abs(dino.v));
          if (!done) { const e = edge(215); if (dino.x - 80 <= e) crash(e, -90, -1); else if (dino.x < iX(0)) crash(dino.x, -90, -1); }
          else if (dino.x < stopX) { dino.mode = "stop"; dino.img = "dino-sit"; dino.y = 0; dino.sv = -8; snd.step(); puff(dino.x, 0, 6, 1); }
          else if (T - dino.pushT < 1.1) { dino.img = "dino-push"; dino.y = 0; }
        }
        if (!ball.on) return;
        if (ball.k === "ball") {
          if (ball.held) ball.x += (dino.homeX - 165 - ball.x) * Math.min(1, dt * 5);
          else {
            if (!done) ball.vx -= 500 * d; else ball.vx *= 1 - d * 0.6;
            ball.x += ball.vx * d;
            if (!done && T - (ball.rT || 0) > 0.11) { ball.rT = T; A.tone(70, { to: 50, dur: 0.12, vol: 0.2 }); puff(ball.x + 60, 0, 1, 0.5); swayV += 0.12; }
            if (!done) { const e = edge(170); if (ball.x - ball.r <= e || ball.x < iX(0)) crash(Math.max(e, ball.x - ball.r), -80, -1); }
            if (ball.x < iX(-160)) ball.on = false;
          }
          ball.a = ball.x / ball.r;
        } else {
          ball.sq *= Math.exp(-dt * 9); ball.a += d * 4;
          if (!done) {
            const i = ball.seg, p = ball.pts[i], q = ball.pts[i + 1];
            ball.u += d / ball.dur[i];
            const u = Math.min(1, ball.u);
            ball.x = p[0] + (q[0] - p[0]) * u; ball.y = ballY(i, u);
            if (u >= 1) {
              if (i === 2) { crash(ball.x, ball.y + 60, 1, true); ball.vy = -700; ball.vx = 330; }
              else { ball.seg++; ball.u = 0; ball.sq = 1; snd.boing(170 + i * 40); A.kick({ vol: 0.35 }); puff(ball.x, 0, 3, 0.8); swayV += 0.4; }
            }
          } else {
            ball.vy += 1900 * d; ball.y += ball.vy * d; ball.x += ball.vx * d;
            if (ball.y > -ball.r && ball.vy > 0) { ball.y = -ball.r; ball.vy *= -0.72; ball.sq = 1; snd.boing(170); }
            if (ball.x > iX(V.W + 200)) ball.on = false;
          }
        }
      }
      /** 닿는 순간: 전부 물리로 바꾸고 튕김 + 느린 한순간 */
      function crash(cx, cy, dir, fromTop) {
        done = true;
        slow = 0.1; slowT = 0.62; punch = 1; shake = 16;
        const mid = midX(), top = Math.max(150, -topY()), k = 1 + Math.min(0.35, P.length / 80);
        stopX = atCam(() => Math.max(iX(V.W * 0.22), Math.min(iX(V.W * 0.78), mid + 40)));
        camOy = Y(-150) / V.H;
        const apex = ((V.gyS - 20) * 100) / (V.s * V.fS * flyZ * 0.55); // 가장 멀리서 봐도 보이는 높이
        cam.style.transformOrigin = (X(mid) / V.W) * 100 + "% " + (Y(-150) / V.H) * 100 + "%";
        P.forEach((p) => { if (p.host && isF(p.k)) { p.host = 0; p.hole = false; } }); // 창문 속 친구는 뿅 나옴
        P.forEach((p) => {
          if (p.host) return;
          p.dyn = true; p.rested = false; p.sq = p.sv = 0;
          if (eng) setBody(p, false);
          const hgt = -p.y / top, near = Math.max(0, 1 - Math.hypot(p.x - cx, p.y - cy) / 420);
          let vx, vy;
          if (fromTop) { vx = (p.x - mid + U.randf(-30, 30)) * 0.05 + U.randf(-4, 4); vy = -U.randf(4, 13) * (0.5 + near); }
          else { vx = dir * (4 + near * 11 + hgt * 4 + U.randf(-3, 6)); vy = -(5 + near * 10 + U.randf(0, 11)); }
          vy = Math.max(vy, -Math.max(3, Math.sqrt(2 * G * Math.max(0, apex + p.y - S(p).h / 2)) / 60) / k);
          if (Math.random() < 0.22) vx *= -0.7; // 몇 개는 반대쪽으로도 튀게
          p.v = [vx * k, vy * k, U.randf(-0.17, 0.17) + dir * 0.05];
          if (p.body) { M.Body.setVelocity(p.body, { x: p.v[0], y: p.v[1] }); M.Body.setAngularVelocity(p.body, p.v[2]); }
          if (isF(p.k)) { p.wow = 99; p.gT = T - 1; p.sv = 7; } // 창문에서 뿅
        });
        if (who === "dino") {
          dino.img = "dino-push"; dino.y = 0; dino.sv = -4; dino.pushT = T;
          if (eng) { dinoB = M.Bodies.circle(dino.x, -105, 88, { isStatic: true, restitution: 0.5, friction: 0.2 }); M.Composite.add(eng.world, dinoB); }
        }
        snd.crash();
        puff(cx, 0, 10, 1.6); puff(cx, cy, 8, 1.7); puff(cx, cy - 40, 12, 2.6, "star"); puff(mid, -top * 0.6, 8, 2.2, "star");
        at(0.12, () => talkNext("와르르!", 1));
        [0.8, 1.05, 1.35].forEach((t, i) => at(t, () => { snd.giggle([1.25, 0.95, 1.45][i]); puff(mid + U.randf(-200, 200), 0, 5, 1.2); shake = Math.max(shake, 7 - i * 2); }));
        // 덩어리째 기대서 안 무너지는 일이 없게: 잠깐 미끄럽게 → 아직 높이 남은 것은 한 번 더 들썩 → 원래대로
        const slip = (f, st) => P.forEach((p) => p.body && p.body.parts.forEach((q) => { q.friction = f; q.frictionStatic = st; }));
        slip(0.05, 0.1);
        [1.35, 1.95].forEach((t) => at(t, () => P.forEach((p) => {
          if (!p.body || !p.dyn || p.y > -Math.max(170, top * 0.38) || Math.abs(p.body.velocity.y) > 5) return;
          M.Body.setVelocity(p.body, { x: (p.x < mid - 60 ? 1 : p.x > mid + 60 ? -1 : U.pick([-1, 1])) * U.randf(2, 7), y: -U.randf(2, 6) });
          M.Body.setAngularVelocity(p.body, U.randf(-0.12, 0.12));
        })));
        at(2.7, () => slip(0.6, 1));
        at(3.1, finale);
      }
      /* 마지막 웃긴 순간 — 매번 다르게 */
      function finale() {
        if (dino.mode !== "stop") { // 공 놀이 때는 공룡이 구경하러 뛰어옴
          if (dino.mode === "charge") { dino.x = Math.min(dino.x, stopX); at(0.1, finale); return; }
          dino.mode = "come"; stopX = Math.max(iX(V.W * 0.25), Math.min(iX(V.W * 0.72), stopX + 60));
          return;
        }
        const f = (lastFin = (lastFin + 1 + U.rand(2)) % 3), fr = P.filter((p) => isF(p.k));
        dino.img = "dino-sit"; dino.y = 0;
        if (f === 0) { // 친구(없으면 작은 블록)가 공룡 머리 위로 폴짝
          const p = fr.length ? U.pick(fr) : P.filter((q) => isB(q.k)).sort((a, b) => S(a).w - S(b).w)[0];
          head = { p, t: 0, x: p.x, y: p.y, a: p.a };
          dropBody(p); p.dyn = false; snd.boing(260);
          at(0.62, () => { dino.sv = -9; A.sfx("pop"); snd.giggle(0.62, 0.1); snd.giggle(1.3, 0.25); puff(dino.x, -230, 8, 1.4, "star"); dino.img = "dino-laugh"; talkNext(isF(p.k) ? "공룡 머리에 앉았네!" : "콩!", 0.8); });
        } else if (f === 1) { // 별이 콩 → 어질어질
          head = { star: true, t: 0, x: dino.x + 30, y: iY(-60), a: 0 };
          A.sfx("slide");
          at(0.62, () => { dino.sv = -11; A.sfx("boing"); A.sfx("sparkle"); talkNext("어질어질!", 0.8); });
          at(1.7, () => { dino.img = "dino-laugh"; snd.giggle(0.6); });
        } else { // 데구르르 한 바퀴 구르고 꽈당, 모두 들썩
          dino.roll = 0.0001; A.sfx("whoosh");
          at(0.75, () => {
            dino.roll = 0; dino.a = 0; dino.y = 0; dino.sv = -12; shake = 12; snd.step(); A.sfx("boom"); puff(dino.x, 0, 12, 1.6);
            P.forEach((p) => { if (p.body && p.dyn) { M.Body.setVelocity(p.body, { x: U.randf(-2, 2), y: -U.randf(7, 14) }); M.Body.setAngularVelocity(p.body, U.randf(-0.1, 0.1)); } });
            homes.forEach((h) => { h.hop = 1; h.wow = 3; });
            talkNext("하하하!", 0.8); snd.giggle(0.62, 0.2);
          });
          at(1.5, () => (dino.img = "dino-laugh"));
        }
        at(2.8, clean);
      }
      /* 저절로 치우기 */
      function clean() {
        state = "clean"; round++;
        if (dinoB) { M.Composite.remove(eng.world, dinoB); dinoB = null; }
        if (head && head.p) { head.p.x = dino.x; head.p.y = -230 - S(head.p).h / 2; }
        const hp = head && head.p;
        head = null; dino.mode = "back"; dino.v = 0;
        if (hp) goHome(hp);
        const L = P.filter((p) => !p.host).sort((a, b) => a.x - b.x), n = Math.min(0.07, 1.5 / Math.max(1, L.length));
        L.forEach((p, i) => at(0.1 + i * n, () => {
          if (!P.includes(p)) return;
          A.note(A.SCALE[Math.min(11, Math.floor((i / L.length) * 12))], { inst: "marimba", dur: 0.18, vol: 0.14 });
          goHome(p);
        }));
        at(0.35 + L.length * n + 0.55, over);
      }
      async function over() {
        P.slice().forEach(goHome);
        ball.on = false; act = (act + 1) % ACTS.length; btnFace();
        const sess = ctx._session;
        if (round % 3 === 0 || (KP.lastRoundWaiting && KP.lastRoundWaiting())) {
          state = "party";
          if ((await ctx.win({ noLevel: true })) === false || ctx._session !== sess) return;
        }
        begin(true);
      }
      function begin(again) {
        if (V.cam > 0) tray.forEach((q, i) => (q.pop = -0.5 - i * 0.12)); // 카메라가 돌아온 뒤 앞쪽 줄이 톡톡 나타남
        V.camT = 0;
        state = "build"; seq = []; setRes(); slow = 1; slowT = 0; punch = 0; hiSaid = -topY() > 480; lastTouch = T;
        go.classList.remove("off"); tab.style.visibility = ""; backAt = performance.now();
        homes.forEach((h) => { h.gone = P.some((p) => p.k === h.k); h.wow = Math.min(h.wow, 0.5); });
        if (again) dino.mode = "back";
        dino.roll = 0; dino.a = 0;
        if (eng) { eng.positionIterations = 10; eng.velocityIterations = 8; }
        fitZoom(); walls(); save(); ready(); setHint();
        if (again) talkNext("또 쌓아 볼까요?", 2);
      }
      function setHint() {
        const many = () => nBlocks() >= 6;
        ctx.hint(() => {
          if (state !== "build" || drags.size) return null;
          if (many()) return go;
          const s = V.slots.find((q) => q.k === "b-cube") || V.slots[0];
          an.style.left = s.x - 35 + "px"; an.style.top = s.y - 35 + "px";
          return an;
        }, "블록을 끌어서 쌓아 봐요!", { dest: () => { const r = host.getBoundingClientRect(); return many() ? go : { x: r.left + V.cx, y: r.top + V.gy - V.s * 0.6 }; } });
      }
      ctx.tap(tab, (e) => {
        if (state !== "build" || !meant(e)) return;
        page = page ? 0 : 1; tray = []; slots(); A.sfx("open"); tabFace();
      });
      function tabFace() { // 단추에는 '누르면 나올 것'을 그림으로
        tab.innerHTML = "";
        (page ? [["b-cube", 1]] : [["d-window"], ["d-star"]]).forEach(([k, c]) => {
          const s = isB(k) ? sprite(k, c) : small(k, SHAPE[k].h);
          if (!s) return;
          const c2 = canvas(110, 110), q = c2.getContext("2d"), f = Math.min(100 / s.f.width, 100 / s.f.height) * (isB(k) ? 0.78 : 1), w = s.f.width * f, h = s.f.height * f;
          if (s.b) { const e = w / SHAPE[k].w; q.drawImage(s.b, 8, 100 - h + EY * e, w + EX * e, h - EY * e); q.drawImage(s.f, 8, 100 - h, w, h); } else q.drawImage(s.f, 55 - w / 2, 55 - h / 2, w, h);
          tab.appendChild(c2);
        });
      }

      /* ================= 저장 (나갔다 와도 그대로) ================= */
      function save() {
        if (state !== "build" || P.some((p) => p.dyn)) return;
        const r = (v) => Math.round((v || 0) * 1000) / 1000;
        KP.store.set("blocks:tower", P.map((p) => [p.id, p.k, p.c, r(p.x), r(p.y), Math.round(p.a * 1e5) / 1e5, p.host || 0, p.hole ? 1 : 0, r(p.dx), r(p.dy), p.rested ? 1 : 0]));
      }
      function restore() {
        const L = KP.store.get("blocks:tower", []);
        P = [];
        if (!Array.isArray(L)) return;
        L.slice(0, 80).forEach((q) => {
          if (!Array.isArray(q) || typeof q[1] !== "string" || !Object.prototype.hasOwnProperty.call(SHAPE, q[1]) || !COL[q[2] || 0] || ![0, 3, 4, 5, 6, 8, 9].every((i) => Number.isFinite(q[i]))) return;
          P.push(Object.assign(newPiece(q[1], q[2] || 0), { id: q[0], x: q[3], y: q[4], a: q[5], host: q[6], hole: !!q[7], dx: q[8], dy: q[9], rested: !!q[10] }));
        });
        nid = P.reduce((m, p) => Math.max(m, p.id), 0) + 1;
        P = P.filter((p) => !p.host || (p.host !== p.id && byId(p.host)));
      }

      /* ================= 매 프레임 ================= */
      const spring = (o, k, d, dt) => { dt = Math.min(dt, 0.034); for (let i = 0; i < 2; i++) { o.sv += ((-k * o.sq - d * o.sv) * dt) / 2; o.sq += (o.sv * dt) / 2; } o.sq = U.clamp(o.sq, -0.32, 0.32); };
      function tick(dt) {
        T += dt; clock += dt;
        if (slowT > 0) slowT = Math.max(0, slowT - dt);
        else if (slow < 1) slow = Math.min(1, slow + dt * 1.9);
        if (slowT <= 0) punch = Math.max(0, punch - dt * 1.6);
        for (let i = 0; i < seq.length; i++) if (seq[i].t <= clock) { seq.splice(i--, 1)[0].fn(); if (state === "party") break; }
        if (state === "smash" && (done || who === "ball2")) flyZoom(punch * punch * (3 - 2 * punch));
        V.z += (V.zt - V.z) * Math.min(1, dt * (state === "smash" && V.zt > V.z ? 1.8 : done ? 6 : 4));
        if (Math.abs(V.zt - V.z) < 0.001) V.z = V.zt;
        if (V.cam !== V.camT) setCam(V.camT ? Math.min(1, V.cam + dt * 1.5) : Math.max(0, V.cam - dt * 1.5));
        dino.homeX = iX(V.dinoX);
        // 탑 흔들림(그림만): 아주 작아지면 완전히 0 → 가만히 둔 탑은 움직이지 않음
        swayV += (-95 * sway - 5.5 * swayV) * dt; sway += swayV * dt;
        if (Math.abs(sway) < 0.002 && Math.abs(swayV) < 0.02) sway = swayV = 0;
        shake = shake < 0.2 ? 0 : shake * Math.exp(-dt * 7);
        drags.forEach((D) => {
          if (D.dino) { // 공룡을 직접 끌어 달리게
            if (!D.moved || state !== "build") return;
            const v = U.clamp((iX(D.x - D.gx) - dino.x) * 9, -1100, 1100);
            dino.mode = "held"; dino.x += v * dt;
            if (Math.abs(v) > 60) { runAnim(dt, Math.abs(v)); dino.face = v > 0 ? -1 : 1; } else { dino.img = "dino-wave"; dino.y = 0; }
            const f = dino.x - 80;
            if (v < -40 && P.some((p) => isB(p.k) && !p.dyn && p.y + S(p).h / 2 > -200 && f < p.x + S(p).w / 2 && f > p.x - S(p).w / 2 - 60)) { drags.clear(); smash(true); }
            return;
          }
          const p = D.p;
          if (!p || (D.from === "tower" && !D.moved)) return;
          const k = Math.min(1, dt * 26), vx = (iX(D.x) - p.x) * k;
          p.x += vx; p.y += (iY(D.y) - D.lift * 100 - p.y) * k;
          p.sc += (1.06 - p.sc) * Math.min(1, dt * 12);
          D.tilt += (U.clamp(vx * 0.012, -0.28, 0.28) - D.tilt) * Math.min(1, dt * 10);
          p.a = D.tilt;
          (D.kids || []).forEach((q) => { const c = Math.cos(p.a), s = Math.sin(p.a); q.x = p.x + q.dx * c - q.dy * s; q.y = p.y + q.dx * s + q.dy * c; q.a = p.a; });
          spring(p, 420, 16, dt);
          D.n = (D.n || 0) + 1;
          if (D.moved && D.n % 3 === 0 && (D.fresh || D.n % 12 === 0)) { D.fresh = false; D.ghost = D.y > V.gy + V.s * 0.55 ? null : place(p, p.x, p.y); }
        });
        P.slice().forEach((p) => {
          if (p.fall) {
            p.vy += G * dt; p.oy += p.vy * dt; p.ox *= Math.exp(-dt * (p.vy < 0 ? 4 : 16)); p.sc += (1 - p.sc) * Math.min(1, dt * 14);
            if (p.oy >= 0 && p.vy > 0) { p.fall = false; p.ox = p.oy = 0; p.sc = 1; landed(p); }
          }
          spring(p, 520, 17, dt);
          if (Math.abs(p.sq) < 0.0005 && Math.abs(p.sv) < 0.01) p.sq = p.sv = 0;
          if (p.wow > 0) p.wow -= dt;
        });
        moveSmasher(dt);
        if (dino.mode === "come") {
          dino.x -= 520 * dt; runAnim(dt, 600);
          if (dino.x <= stopX) { dino.x = stopX; dino.mode = "stop"; dino.img = "dino-sit"; dino.y = 0; at(0.25, finale); }
        } else if (dino.mode === "back") {
          const d = dino.homeX - dino.x;
          if (Math.abs(d) < 12) { dino.mode = "home"; dino.img = "dino-wave"; dino.face = 1; }
          else { dino.face = d > 0 ? -1 : 1; dino.x += Math.sign(d) * Math.min(Math.abs(d), 520 * dt); runAnim(dt, 420); }
        } else if (dino.mode === "home") { dino.x = dino.homeX; dino.y = 0; }
        else if (dino.mode === "laugh") { dino.x = dino.homeX; dino.y = Math.abs(Math.sin((T - dino.t) * 11)) * 8; if (T - dino.t > 1.3) { dino.mode = "home"; dino.img = "dino-wave"; } }
        if (dino.roll) { dino.roll += dt / 0.75; dino.a = -Math.min(1, dino.roll) * Math.PI * 2; dino.y = Math.sin(Math.min(1, dino.roll) * Math.PI) * 60; }
        spring(dino, 380, 13, dt);
        if (P.some((p) => p.dyn)) eng ? stepWorld(dt) : noMatter(dt * slow);
        if (head) head.t = Math.min(1, head.t + dt / 0.62);
        homes.forEach((h) => { if (h.wow > 0) h.wow -= dt; if (h.hop > 0) h.hop = Math.max(0, h.hop - dt * 1.7); if (h.off < 1) h.off = Math.min(1, h.off + dt / 0.55); });
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i], d = dt * (slow < 1 ? Math.max(slow, 0.25) : 1);
          q.t += d; q.vy += q.g * d; q.vx *= 1 - d * 1.6; q.x += q.vx * d; q.y += q.vy * d; q.a += q.va * d;
          if (q.t > q.life) parts.splice(i, 1);
        }
        clouds.forEach((c) => { c.x += c.v * dt; if (c.x > V.W + c.w * 0.6) c.x = -c.w * 0.6; });
        tray.forEach((t) => (t.pop = Math.min(1, t.pop + dt * 3.4)));
        if (state === "smash" && done && Math.random() < dt * 3) cheer(); // 무너지는 동안 계속 폴짝폴짝
        if (state === "build" && T - lastTouch > 4 && !drags.size && Math.random() < dt * 0.4) { if (tray.length) U.pick(tray).wig = T; if (Math.random() < 0.6) cheer(); }
      }

      /* ================= 그리기 ================= */
      const setT = (x, y, a, kx, ky) => { const c = Math.cos(a), s = Math.sin(a), d = V.r; g.setTransform(c * kx * d, s * kx * d, -s * ky * d, c * ky * d, x * d, y * d); };
      /** 물건 하나. x,y: 가운데(화면 px), sc: px/단위. part: "b" 두께만 · "f" 앞면만 */
      function drawK(k, c, x, y, a, sc, sq, o = {}) {
        const w = SHAPE[k].w, h = SHAPE[k].h, kx = sc * (1 - sq * 0.8), ky = sc * (1 + sq), off = (h / 2) * (sc - ky);
        x -= Math.sin(a) * off; y += Math.cos(a) * off; // 아래쪽을 붙인 채 찌그러짐
        if (OL[k]) {
          if (Math.abs(a) > 0.03 && !o.part) {
            const i = Math.round(a / STEP), s = turned(k, c, ((i % NA) + NA) % NA);
            setT(x, y, a - i * STEP + s.da, (kx + ky) / 2, (kx + ky) / 2); g.drawImage(s.f, -s.x, -s.y, s.w, s.h);
            return;
          }
          const sp = sprite(k, c), u = unit();
          if (o.part !== "f") {
            if (Math.abs(a) <= 0.03) { setT(x, y, a, kx, ky); g.drawImage(sp.b, -w / 2, -h / 2 + EY, sp.b.width / u, sp.b.height / u); }
            else { setT(x, y, 0, kx, ky); sides(g, k, tintOf(k, c), a); }
          }
          if (o.part !== "b") { setT(x, y, a, kx, ky); g.drawImage(sp.f, -w / 2, -h / 2, w, h); }
          return;
        }
        if (o.part === "b") return;
        const ch = o.cheer && IMG[k + "-cheer"], sp = ch ? small(k + "-cheer", Math.round((w * ch.height) / ch.width)) : small(k + (o.wow && IMG[k + "-wow"] ? "-wow" : ""), h);
        setT(x, y, a, kx, ky);
        if (!sp) return;
        if (ch) return g.drawImage(sp.f, -sp.w / 2, h / 2 - sp.h, sp.w, sp.h); // 만세: 서 있어서 키가 더 큼, 발 자리는 같음
        if (k === "d-flag") { // 깃발 펄럭: 세로 띠로 나눠 물결 (깃대는 왼쪽 12.5% 자리)
          const n = 10, iw = sp.f.width / n, x0 = -sp.w * 0.125;
          for (let i = 0; i < n; i++) { const f = i / n; g.drawImage(sp.f, i * iw, 0, iw, sp.f.height, x0 + f * sp.w, -h / 2 + 3 + (f > 0.25 ? Math.sin(T * 5 - f * 5) * (f - 0.2) * 9 : 0), sp.w / n + 0.5, h); }
        } else g.drawImage(sp.f, -sp.w / 2, -h / 2, sp.w, h);
      }
      /** 땅 그림자: 바로 밑은 진하게, 오른쪽으로 길게 (빛은 왼쪽 위) */
      function shade(x, y, w, al = 1) {
        if (al <= 0) return;
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        const h = w * 0.13 + 6;
        g.globalAlpha = al * 0.75; g.drawImage(FX.shade, x - w * 0.5, y - h * 0.62, w * 1.42, h * 1.25);
        g.globalAlpha = al; g.drawImage(FX.shade, x - w * 0.56, y - h * 0.4, w * 1.12, h * 0.8);
        g.globalAlpha = 1;
      }
      function draw() {
        const W = V.W, H = V.H, k = K() / 100;
        bakeN = 0;
        g.setTransform(V.r, 0, 0, V.r, 0, 0);
        g.clearRect(0, 0, W, H);
        g.imageSmoothingQuality = "low"; // 쓸 크기로 미리 구워 두므로 충분. "medium" 은 그래픽 가속이 약한 기기에서 약 4배 느림(2026-12-24 잼: 14 → 58장/초)
        const cl = cloudC[V.port ? "bg-p" : "bg-l"];
        if (cl && cl.width) clouds.forEach((c) => g.drawImage(cl, bX(c.x - c.w / 2), bY(c.y + Math.sin(T * 0.4 + c.v) * 3), c.w * V.fb, (c.w * V.fb * cl.height) / cl.width));
        if (V.bg) LIGHTS[V.port ? 1 : 0].forEach(([u, v], i) => { // 전구가 차례로 반짝
          const x = bX(V.bg.x + u * V.bg.w), y = bY(V.bg.y + v * V.bg.h), r = V.bg.w * (V.port ? 0.045 : 0.032) * V.fb;
          g.globalAlpha = 0.4 + 0.4 * Math.sin(T * 1.7 + i * 1.9);
          g.drawImage(FX.glow, x - r, y - r, r * 2, r * 2);
        });
        g.globalAlpha = 1;
        meadow();
        drawHomes(false);
        P.forEach((p) => { if (p.host || (head && head.p === p)) return; const b = bb(p), up = Math.max(0, -(b.b + p.oy)); if (up < 260) shade(X((b.l + b.r) / 2 + p.ox), V.gy, (b.r - b.l) * k, 1 - up / 260); });
        if (state !== "smash") drawDino(k);
        drags.forEach((D) => { // 놓일 자리 미리 보기
          if (!D.p || !D.moved || !D.ghost) return;
          g.globalAlpha = 0.34 + 0.1 * Math.sin(T * 7);
          drawK(D.p.k, D.p.c, X(D.ghost.x), Y(D.ghost.y), 0, k, 0, { part: "f" });
          g.globalAlpha = 1;
        });
        // 탑: 고정된 것은 두께를 모두 먼저, 앞면을 나중에 → 쌓인 자리가 깔끔. 구르는 것은 하나씩
        const L = P.filter((p) => !p.host && !(head && head.p === p)), F = L.filter((p) => !p.dyn && !p.fall).sort((a, b) => (Math.abs(bb(b).b - bb(a).b) > 0.5 ? bb(b).b - bb(a).b : a.x - b.x));
        F.forEach((p) => drawPiece(p, k, null, "b"));
        F.forEach((p) => drawPiece(p, k, null, "f"));
        L.forEach((p) => { if (p.dyn || p.fall) drawPiece(p, k); });
        const mote = (q) => {
          const t = q.t / q.life, r = q.r * k * (q.kind === "dust" ? 0.7 + t * 1.3 : 1), st = q.kind === "star" && IMG["d-star"] ? small("d-star", 54).f : FX[q.kind === "star" ? "glow" : "dust"];
          setT(X(q.x), Y(q.y), q.a, 1, 1);
          g.globalAlpha = t > 0.55 ? Math.max(0, (1 - t) / 0.45) : 1;
          g.drawImage(st, -r, -r, r * 2, r * 2);
        };
        const behind = (q) => state === "smash" && q.kind === "dust";
        parts.forEach((q) => behind(q) && mote(q)); // 와르르 먼지는 공룡 얼굴을 가리지 않게 뒤로
        g.globalAlpha = 1;
        if (state === "smash") drawDino(k); // 부딪칠 때 얼굴이 블록에 가리지 않게
        if (ball.on) drawBall(k);
        if (head) drawHead(k);
        bushes();
        drawHomes(true);
        if (state === "build") V.slots.forEach((s, i) => { // 앞쪽 줄
          const t = tray[i];
          if (!t || t.pop <= 0) return;
          const e = t.pop < 1 ? 1 - Math.pow(1 - t.pop, 3) * Math.cos(t.pop * 9) : 1, sc = s.sc * Math.max(0.05, e), w = T - (t.wig || -9), hop = w > 0 && w < 0.6 ? Math.abs(Math.sin(w * 10.5)) * V.s * 0.16 : 0;
          const sh = SHAPE[t.k], x = s.x - (t.k === "d-flag" ? 26 : OL[t.k] ? EX / 2 : 0) * sc, y = s.by - (sh.h / 2) * sc;
          shade(x, s.by, (sh.w + 6) * sc, 0.95);
          drawK(t.k, t.c, x, y - hop, hop ? Math.sin(w * 21) * 0.028 : 0, sc, hop ? 0.04 : 0);
        });
        drags.forEach((D) => { if (D.p && !(D.from === "tower" && !D.moved)) drawPiece(D.p, k, D.kids || []); });
        parts.forEach((q) => behind(q) || mote(q)); // 먼지·별
        g.globalAlpha = 1;
      }
      // 풀밭의 풀·꽃·버섯·돌: [그림, x(화면 비율), 땅 선 위 cube 수, 폭]
      const FL = [["g-1", 0.335, 0.62, 62], ["g-4", 0.625, 0.72, 66], ["g-2", 0.27, 0.12, 46], ["g-3", 0.66, 0.12, 52], ["g-4", 0.865, 1.05, 50], ["g-1", 0.02, 0.75, 60], ["g-1", 0.55, 1, 46], ["g-3", 0.42, 1, 40]];
      const FLP = [["g-1", 0.17, 0.95, 48], ["g-4", 0.54, 0.8, 52], ["g-2", 0.36, 0.55, 36], ["g-1", 0.72, 0.5, 50], ["g-3", 0.03, 0.75, 40]];
      function meadow() {
        (V.port ? FLP : FL).forEach(([n, x, y, w], i) => {
          const im = IMG[n], h = im && Math.round((w * im.height) / im.width), sp = im && small(n, h), k2 = (V.s * V.fb) / 100;
          if (!sp) return;
          setT(bX(x * V.W), bY(V.gy0 - y * V.s), n === "g-3" || n === "g-2" ? 0 : Math.sin(T * 1.3 + i * 1.7) * 0.05, k2, k2);
          g.drawImage(sp.f, -sp.w / 2, -h, sp.w, h);
        });
      }
      /** 아래 구석의 앞 풀숲: 단추 뒤에서 구석을 채움 (재료 블록보다 먼저 그려 가리지 않음) */
      function bushes() {
        ["fg-l", "fg-r"].forEach((n, i) => {
          const im = IMG[n], w = V.W * (V.port ? 0.44 : 0.2), h = im && (w * im.height) / im.width, sp = im && small(n, Math.round((h * 100) / V.s));
          if (!sp) return;
          g.setTransform(V.r, 0, 0, V.r, 0, 0); g.drawImage(sp.f, i ? V.W - w * 0.97 : -w * 0.03, V.H - h * (1 - V.cam * 0.38) + 2, w, h); // 와르르 때는 살짝 내려가 공룡·블록을 가리지 않음
        });
      }
      /** 구경하는 친구들 (front: 탑보다 앞) */
      function drawHomes(front) {
        homes.filter((h) => h.show && !h.gone && h.front === front).sort((a, b) => a.y - b.y).forEach((h) => {
          const x1 = hX(h), y1 = bY(h.y), base = ((V.s * V.f) / 100) * h.sc, fly = h.off < 1;
          let x = x1, y = y1, a = 0, sc = base;
          if (fly && h.fx != null) { const t = h.off; x = h.fx + (x1 - h.fx) * t; y = h.fy + (y1 - h.fy) * t - Math.sin(t * Math.PI) * V.s * 1.6; a = (1 - t) * -6.28; sc = K() / 100 + (base - K() / 100) * t; }
          const ph = Math.abs(Math.sin(h.hop * 2 * Math.PI)), hop = h.hop > 0 ? ph * V.s * 0.46 : 0;
          const look = finger && T - fingerT < 3 ? U.clamp((finger[0] - x1) / V.W, -1, 1) * 0.14 : Math.sin(T * 0.8 + h.i * 2) * 0.035;
          const br = Math.sin(T * 2.3 + h.i * 1.3) * 0.02 + (h.hop > 0 ? (ph < 0.3 ? -0.1 : 0.07) : 0);
          shade(x, y1 - 2, 80 * sc, 1 - hop / V.s);
          drawK(h.k, 0, x, y - hop - 50 * sc, a + (fly ? 0 : look), sc, br, { wow: h.wow > 0 || fly, cheer: !fly && (h.hop > 0 || h.wow > 0) });
        });
      }
      const LIGHTS = [
        [[0.112, 0.524], [0.151, 0.543], [0.195, 0.556], [0.237, 0.556], [0.278, 0.547], [0.319, 0.529], [0.373, 0.522], [0.403, 0.535], [0.436, 0.547], [0.471, 0.553], [0.507, 0.554], [0.543, 0.548], [0.58, 0.537], [0.615, 0.52], [0.667, 0.522], [0.706, 0.542], [0.747, 0.554], [0.787, 0.553], [0.829, 0.547], [0.87, 0.538], [0.91, 0.52]],
        [[0.172, 0.512], [0.209, 0.499], [0.291, 0.505], [0.353, 0.517], [0.42, 0.525], [0.488, 0.528], [0.557, 0.525], [0.623, 0.517], [0.683, 0.509], [0.727, 0.498], [0.78, 0.5], [0.823, 0.511]],
      ];
      function drawPiece(p, k, kd, part) {
        let x = p.x + p.ox, y = p.y + p.oy, a = p.a;
        if (p.dyn && p.pv && p.body) { const f = U.clamp(acc * 60, 0, 1); x = p.pv[0] + (p.x - p.pv[0]) * f; y = p.pv[1] + (p.y - p.pv[1]) * f; a = p.pv[2] + (p.a - p.pv[2]) * f; }
        const ks = kd || kids(p), hi = Math.max(0, -y) / 100, still = !p.dyn && !kd, sx = still ? sway * hi * hi * 1.5 : 0, aa = a + (still ? sway * hi * 0.018 : 0);
        const br = isF(p.k) ? Math.sin(T * 2.6 + p.id) * 0.018 : 0, sc = k * p.sc, px = X(x + sx);
        // 친구·깃발은 윗면 가운데에 선 것처럼 살짝 뒤로
        const deep = still && !OL[p.k] && p.con && p.con.some((s) => s.o) ? 1 : 0, py = Y(y) + deep * EY * 0.45 * k, qx = px + deep * EX * 0.45 * k;
        if (part === "f" && isB(p.k) && p.con) { // 얹힌 자리 그늘
          setT(px, py, aa, sc, sc);
          p.con.forEach((s) => { if (s.o && isB(s.o.k) && s.r - s.l > 6) g.drawImage(FX.ao, s.l - p.x, 50 * (S(p).h / 100) - 1, s.r - s.l, 15); });
        }
        const inside = ks.find((q) => q.hole);
        if (inside && part !== "b") { // 문 안쪽: 어두운 방 → 왼쪽 안벽 → 얼굴 내민 친구 → 앞면
          if (!part) drawK(p.k, p.c, px, py, aa, sc, p.sq, { part: "b" });
          g.save();
          setT(px, py, aa, sc, sc);
          const D = DOOR[p.k], x0 = -D.x - 2, bt = D.bot + 2, w = D.x * 2 + 24, ex = EX * 0.85, ey = EY * 0.85;
          g.beginPath();
          OL[p.k].forEach((v) => { if (Math.abs(v[0]) < D.x + 6 && v[1] > D.top - 5) g.lineTo(v[0], v[1]); });
          g.closePath(); g.clip();
          g.fillStyle = "rgb(" + mixA(hex(COL[p.c]), [58, 26, 34], 0.68).join(",") + ")"; g.fillRect(x0 - 10, D.top - 8, w, D.bot - D.top + 12);
          g.fillStyle = shades(COL[p.c])[2]; g.beginPath(); g.moveTo(x0, bt); g.lineTo(x0, D.top - 2); g.lineTo(x0 + ex, D.top - 8); g.lineTo(x0 + ex, bt + ey); g.closePath(); g.fill(); // 안벽
          g.fillStyle = shades(COL[p.c])[6]; g.beginPath(); g.moveTo(x0, bt); g.lineTo(x0 + ex, bt + ey); g.lineTo(-x0 + 10, bt + ey); g.lineTo(-x0 + 10, bt); g.closePath(); g.fill(); // 바닥
          const sp = small(inside.k + "-peek" + (inside.wow > 0 ? "-wow" : ""), D.ph);
          if (sp) {
            const u = inside.fall ? Math.min(1, Math.abs(inside.oy) / 60) * 60 : 0, bob = Math.sin(T * 2.2 + inside.id) * 1.2 + (inside.wow > 0 ? Math.sin(T * 14) * 2 : 0), lean = finger && T - fingerT < 3 ? U.clamp((finger[0] - px) / 200, -1, 1) * 4 : Math.sin(T * 0.9 + inside.id) * 3;
            g.drawImage(sp.f, -sp.w / 2 + lean, D.bot + 4 - sp.h * (1 + inside.sq) + u + bob, sp.w, sp.h * (1 + inside.sq));
          }
          const l = g.createLinearGradient(0, D.top - 2, 0, D.top + 26); // 문 윗부분 그늘
          l.addColorStop(0, "rgba(50,18,30,.42)"); l.addColorStop(1, "rgba(50,18,30,0)");
          g.fillStyle = l; g.fillRect(x0 - 10, D.top - 8, w, 34);
          g.restore();
          drawK(p.k, p.c, px, py, aa, sc, p.sq, { part: "f" });
        } else drawK(p.k, p.c, qx, py, aa, sc, p.sq + br, { part, wow: p.wow > 0 || (p.dyn && isF(p.k)) });
        if (part === "b") return;
        ks.forEach((q) => {
          if (q.hole) return;
          const c = Math.cos(aa), s = Math.sin(aa), qx2 = px + (q.dx * c - q.dy * s) * sc + q.ox * k, qy2 = py + (q.dx * s + q.dy * c) * sc + q.oy * k;
          drawK(q.k, 0, qx2, qy2, aa, sc * q.sc, q.sq);
        });
      }
      function drawDino(k) {
        const sp = small(dino.img, 236), x = X(dino.x), y = Y(-dino.y);
        shade(x, V.gy, 165 * k, 1 - Math.min(0.6, dino.y / 120));
        if (!sp) return;
        const sq = dino.sq + Math.sin(T * 2.1) * 0.014, w = sp.w, h = sp.h, cy = dino.roll ? h * 0.45 : 0; // 구를 때는 배를 축으로
        setT(x, y - cy * k, dino.a, k * (1 - sq * 0.7) * dino.face, k * (1 + sq));
        g.drawImage(sp.f, -w * (284 / 496), -h + cy, w, h);
      }
      function drawBall(k) {
        const sp = small(ball.k, ball.r * 2);
        shade(X(ball.x), V.gy, ball.r * 1.8 * k, U.clamp(1 + (ball.y + ball.r) / 500, 0.15, 1));
        if (!sp) return;
        setT(X(ball.x), Y(ball.y), 0, k * (1 + ball.sq * 0.2), k * (1 - ball.sq * 0.25)); g.rotate(ball.a);
        g.drawImage(sp.f, -ball.r, -ball.r, ball.r * 2, ball.r * 2);
      }
      function drawHead(k) {
        const t = head.t, hh = head.p ? S(head.p).h : 54, tx = dino.x - 22, ty = -204 - hh / 2 - dino.sq * 200 - dino.y;
        if (head.star) {
          if (t < 1) return drawK("d-star", 0, X(head.x + (tx - head.x) * t), Y(head.y + (ty - head.y) * t * t), t * 9, k * 1.2, 0);
          for (let i = 0; i < 3; i++) { const q = T * 4.5 + (i * 6.28) / 3; drawK("d-star", 0, X(tx + Math.cos(q) * 88), Y(-222 + Math.sin(q) * 20), Math.sin(q) * 0.4, k * (0.72 + Math.sin(q) * 0.16), 0); }
          return;
        }
        const x = head.x + (tx - head.x) * t, y = head.y + (ty - head.y) * t - Math.sin(t * Math.PI) * 220, a = t >= 1 ? Math.sin(T * 9) * 0.07 : (head.a + 6.28) * (1 - t);
        drawK(head.p.k, head.p.c, X(x), Y(y), a, k, t >= 1 ? dino.sq * 0.5 : 0, { wow: true });
      }

      /* ================= 켜고 끄기 ================= */
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.blk = {
        start() {
          restore();
          layout();
          loadArt().then(() => { if (ctx._active) { clearSpr(); tabFace(); } });
          loadMatter().then((m) => {
            M = m;
            if (!ctx._active || !M) return;
            initWorld();
            if (state === "build") { P.forEach((p) => !p.dyn && !p.host && setBody(p, true)); checkStable(); }
          });
          if (KP.sampler) KP.sampler.load(["drums"]);
          btnFace(); tabFace();
          Object.assign(dino, { x: iX(V.dinoX), y: 0, a: 0, mode: "home", img: "dino-wave", face: 1, sq: 0, sv: 0, roll: 0 });
          begin(false);
          ctx.noStar(); // 정답 없는 자유 놀이
          ctx.say("블록을 끌어서 쌓아 봐요!");
          let bad = 0;
          ctx.loop((dt, now) => {
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            bad = fps < 34 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2.5 && dq < 2 && state === "build" && !drags.size && !V.cam && V.z === V.zt) { bad = 0; dq = V.d > 1 ? 1 : 2; layout(); } // 느린 기기는 화질을 한 단계 내림(그림을 다시 굽느라 끊기므로 와르르 중에는 안 함)
            tick(dt);
            if (state === "smash" && !lowRes) { lagT = U.clamp(lagT + (dt > 0.0225 ? dt : -dt), 0, 1); if (lagT > 0.25) { lowRes = true; setRes(); } } // 45장 아래로 0.25초
            if (state === "build" && !drags.size && P.length && dt < 0.05) bakeAhead();
            const quiet = state === "build" && T - lastTouch > 4 && !parts.length && !P.some((p) => p.dyn || p.fall);
            if (!quiet || now - lastDraw > 30) { lastDraw = now; draw(); } // 가만히 있을 땐 초당 30장(배터리)
            const e = punch * punch * (3 - 2 * punch), s = shake ? "translate(" + ((Math.sin(T * 91) * shake * V.s) / 90).toFixed(1) + "px," + ((Math.cos(T * 77) * shake * V.s) / 120).toFixed(1) + "px) " : "";
            const t = s || e ? s + "scale(" + (1 + e * 0.12 + (shake ? 0.02 : 0)).toFixed(4) + ")" : "";
            if (t !== wasCam) cam.style.transform = wasCam = t;
          });
        },
        stop() {
          if (state === "build") { // 들고 있던 것·떨어지던 것은 얌전히 놓고 저장
            cancelDrags();
            P.filter((p) => p.dyn).forEach((p) => { p.dyn = false; const r = place(p, p.x, p.y); if (r) Object.assign(p, { x: r.x, y: r.y, a: 0, rested: true }); follow(p); });
            save();
          } else KP.store.set("blocks:tower", []);
          drags.clear();
          state = "off"; seq = []; parts.length = 0; ball.on = false; head = null; dinoB = null; slow = 1; slowT = 0; punch = shake = sway = swayV = acc = 0;
          cam.style.transform = wasCam = "";
          P = []; wallB = [];
          if (eng) { M.Events.off(eng); M.Composite.clear(eng.world, false); M.Engine.clear(eng); eng = null; }
          clearSpr(); cv.width = cv.height = 1; V.W = 0; V.cam = V.camT = 0; bg.style.transform = "";
          if (KP.sampler) KP.sampler.stopAll();
        },
        /** 점검용 */
        dbg: {
          V, X, Y, homes, dino, ball, smash,
          get P() { return P; }, get state() { return state; }, get sway() { return sway; }, get eng() { return eng; }, get tray() { return tray; }, get done() { return done; }, K,
          set act(v) { act = v; btnFace(); }, set fin(v) { lastFin = v; },
          add(k, c, x, y) { const p = newPiece(k, c); p.x = x; p.y = y; P.push(p); const r = place(p, x, y); if (r) settleAt(p, r); else removePiece(p); if (isF(k)) homes[FRIENDS.indexOf(k)].gone = true; return r; },
          art: () => Object.keys(IMG).length,
        },
      };
    },
    start(ctx) { ctx.blk.start(); },
    stop(ctx) { ctx.blk.stop(); },
  });
})();

;

/* ==== js/games/make/decal.js ==== */
/* =====================================================================
   🦋 데칼코마니
   - 가운데 세로 접는 선이 있는 종이. 왼쪽 반에 물감을 콕콕 찍거나(꾹 누르면 방울이 커짐) 문질러 올림
     (반짝이는 젖은 물감 방울, 가장자리 살짝 울퉁불퉁)
   - 팔레트: 내 물감(물감 실험실에서 담은 색)을 맨 앞에 크게 + 기본 물감
   - 📄 접기 → 종이가 반으로 접히는 3D 연출 → 꾹꾹 누르기 → 펼치면 오른쪽에 좌우 반전 무늬가 찍혀 있음
     (찍힌 쪽은 1~2px 어긋나게 낮은 투명도로 여러 번 겹쳐 그려 번진 느낌, ctx.filter 안 씀)
   - (2026-12-24) 만들던 그림 임시저장(photos "decal-draft") → 앱이 꺼졌다 켜져도 그대로 이어서 (예전엔 저장 전 그림이 사라졌음)
   - 🐛 나비 만들기(몸통·더듬이 자동), 💾 저장(내 작품 kind "decal"), 🧽 새 종이(꾹)
===================================================================== */
"use strict";
KP.game({
  id: "decal",
  icon: "🦋",
  name: "데칼코마니",
  cat: "make",
  badge: "NEW",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio,
      P = KP.paint;
    KP.css("decal", `
      .dcW{flex:1;min-height:0;display:grid;gap:10px;padding:2px 12px 12px;
        grid-template-areas:"board" "pal" "acts";grid-template-rows:minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr)}
      .dcBoard{grid-area:board;position:relative;min-height:0;min-width:0;perspective:1800px}
      .dcPaper{position:absolute;border-radius:10px;background:#fffaf0;box-shadow:0 8px 0 rgba(47,58,102,.12),0 0 0 3px #fff;touch-action:none;transform-style:preserve-3d}
      .dcPaper.folding{background:transparent;box-shadow:none}
      .dcPaper.press{animation:dcPress .28s ease-out}
      @keyframes dcPress{40%{transform:scale(.975)}}
      .dcPaper.flutter{animation:dcFlut .5s ease-in-out 3}
      @keyframes dcFlut{50%{transform:scaleX(.82)}}
      .dcLayers{position:absolute;inset:0;border-radius:10px;overflow:hidden}
      .dcLayers.half{-webkit-clip-path:inset(0 0 0 50%);clip-path:inset(0 0 0 50%)}
      .dcLayers canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
      .dcHere{position:absolute;left:50%;top:0;bottom:0;right:0;border-radius:0 10px 10px 0;background:rgba(214,224,244,.35);
        display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#9aa6c8;font-size:clamp(14px,1.8vw,18px);pointer-events:none;transition:opacity .4s}
      .dcHere .e{font-size:clamp(46px,7vw,84px);opacity:.28;filter:grayscale(.6)}
      .dcHere.off{opacity:0}
      .dcShade{position:absolute;left:50%;top:0;bottom:0;right:0;pointer-events:none;opacity:0;transition:opacity .8s;
        background:linear-gradient(90deg,rgba(47,58,102,.28),rgba(47,58,102,0) 70%)}
      .dcShade.on{opacity:1}
      .dcFlap{position:absolute;left:0;top:0;width:50%;height:100%;transform-origin:100% 50%;transform-style:preserve-3d;
        transition:transform .85s cubic-bezier(.45,.05,.35,1);z-index:3;pointer-events:none}
      .dcFlap > *{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:10px 0 0 10px;overflow:hidden}
      .dcFlap canvas{width:100%;height:100%;display:block}
      .dcFlap .bk{transform:rotateY(180deg);border-radius:0 10px 10px 0;background:linear-gradient(90deg,#f3ead6,#fffaf0 30%,#fbf3e2);box-shadow:inset 6px 0 14px rgba(0,0,0,.08)}
      .dcFlap.shut{transform:rotateY(180deg)}
      .dcHand{position:absolute;z-index:5;font-size:clamp(60px,8vw,90px);pointer-events:none;transform:translate(-50%,-60%);animation:dcHand .5s ease-out forwards}
      @keyframes dcHand{0%{transform:translate(-50%,-90%) scale(1.2);opacity:0}35%{transform:translate(-50%,-55%) scale(.9);opacity:1}100%{transform:translate(-50%,-60%) scale(1);opacity:0}}
      .dcPal{grid-area:pal;display:flex;gap:10px;align-items:center;overflow-x:auto;overflow-y:hidden;padding:10px 8px;scrollbar-width:none;min-width:0}
      .dcPal::-webkit-scrollbar{display:none}
      .dcSw{flex:0 0 auto;width:var(--s,48px);height:var(--s,48px);border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.14);position:relative;transition:transform .12s}
      .dcSw.mine{--s:clamp(56px,7.6vh,70px);border-color:#ffe7a3}
      .dcSw.base{--s:clamp(56px,7.8vh,64px)}
      .dcSw.light{border-color:#e4e8f2}
      .dcSw.sel{transform:scale(1.14);box-shadow:0 0 0 4px var(--ink),0 4px 0 rgba(0,0,0,.14)}
      .dcSw .tag{position:absolute;right:-8px;top:-8px;font-size:20px;line-height:1;pointer-events:none}
      .dcSw::before{content:"";position:absolute;left:18%;top:14%;width:30%;height:20%;border-radius:50%;background:rgba(255,255,255,.55);transform:rotate(-30deg)}
      .dcSep{flex:0 0 auto;width:3px;align-self:stretch;margin:6px 2px;border-radius:3px;background:repeating-linear-gradient(#c9d2e6 0 6px,transparent 6px 11px)}
      .dcEmpty{flex:0 0 auto;display:flex;align-items:center;gap:8px;background:#fff;border-radius:20px;padding:6px 8px 6px 12px;box-shadow:0 5px 0 rgba(47,58,102,.1);font-size:13.5px;line-height:1.25;color:var(--ink2);max-width:290px}
      .dcEmpty .e{font-size:30px;flex:0 0 auto}
      .dcEmpty button{flex:0 0 auto;background:var(--cat);color:#fff;border-radius:16px;padding:8px 10px;font-size:14px;box-shadow:0 4px 0 color-mix(in srgb,var(--cat) 60%,#000);min-height:64px;display:flex;align-items:center;gap:4px}
      .dcEmpty button .e{font-size:24px}
      .dcActs{grid-area:acts;display:flex;gap:8px;justify-content:center}
      .dcB{background:#fff;border-radius:20px;box-shadow:0 6px 0 rgba(47,58,102,.13);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 8px;min-width:72px;min-height:72px;font-size:14px;line-height:1.1;flex:1;max-width:130px}
      .dcB .e{font-size:30px}
      .dcB:active{transform:translateY(4px)}
      .dcB.main{background:var(--cat);color:#fff;box-shadow:0 6px 0 color-mix(in srgb,var(--cat) 60%,#000);flex:1.4;max-width:170px}
      .dcB.off{opacity:.4}
      .dcB.hide{display:none}
      @media (max-aspect-ratio:1/1){
        .dcSw.mine{--s:56px}
        .dcEmpty{order:9;padding:4px;background:none;box-shadow:none}
        .dcEmpty > .e,.dcEmpty > span{display:none}
        .dcSw.base{--s:clamp(50px,6.6vh,56px)}
        .dcEmpty button{flex-direction:column;min-width:64px;font-size:12px;padding:6px 8px;gap:0}
        /* 기본 물감 8색 + 실험실 단추: 한 줄로 밀면 실험실 단추가 화면 밖 → 내 물감이 없을 땐 두 줄로 감싸 다 보이게 */
        .dcPal.wrap{flex-wrap:wrap;justify-content:center;overflow-x:hidden;gap:6px 4px;padding:8px 2px}
        .dcPal.wrap .dcSw.base{--s:min(64px,calc((100vw - 70px) / 5))}
        .dcPal.wrap .dcEmpty button{min-height:min(64px,calc((100vw - 70px) / 5))}
      }
      @media (orientation:portrait) and (min-width:700px){ .dcSw.base{--s:64px} .dcPal.wrap .dcSw.base{--s:64px} }
      @media (orientation:landscape) and (min-height:500px){
        .dcW{grid-template-areas:"pal board acts";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);gap:14px;padding:2px 14px 14px}
        .dcPal{display:grid;grid-template-columns:repeat(2,auto);justify-content:center;align-content:safe center;justify-items:center;
          overflow-x:hidden;overflow-y:auto;max-height:100%;padding:10px 8px;gap:12px;width:clamp(160px,15vw,180px)}
        .dcSep{width:auto;height:3px;margin:2px 8px;grid-column:1/-1;background:repeating-linear-gradient(90deg,#c9d2e6 0 6px,transparent 6px 11px)}
        .dcEmpty{grid-column:1/-1;flex-direction:column;text-align:center;padding:10px 8px;max-width:none}
        .dcEmpty .e{font-size:34px}
        .dcActs{flex-direction:column;justify-content:center}
        .dcB{min-width:104px;flex:0 0 auto;max-width:none;min-height:84px;font-size:15px}
        .dcB .e{font-size:36px}
        .dcB.main{flex:0 0 auto;max-width:none;min-height:104px}
      }
      /* 폰 가로(키 작은 가로 화면, 2026-11-09): 예전엔 세로용 쌓기 배치라 종이가 186×116px 로 작았음
         → 물감은 왼쪽 2칸 줄, 단추는 오른쪽 세로줄, 종이가 높이를 다 씀 */
      @media (orientation:landscape) and (max-height:500px){
        .dcW{grid-template-areas:"pal board acts";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);gap:10px;padding:0 10px 8px}
        /* 기본 물감 8색(2026-11-09 2라운드) → 3칸 줄, 넘치면 위부터 보이게(safe center) */
        .dcPal{display:grid;grid-template-columns:repeat(3,auto);justify-content:center;align-content:safe center;justify-items:center;
          overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;max-height:100%;padding:8px 8px;gap:8px}
        .dcSw.base,.dcSw.mine{--s:min(16.5vh,64px)}
        .dcSep{width:auto;height:3px;margin:2px 6px;grid-column:1/-1;background:repeating-linear-gradient(90deg,#c9d2e6 0 6px,transparent 6px 11px)}
        .dcEmpty{grid-column:1/-1;padding:0;background:none;box-shadow:none;max-width:none;justify-content:center}
        .dcEmpty > .e,.dcEmpty > span{display:none}
        .dcEmpty button{flex-direction:column;min-height:64px;min-width:64px;font-size:12px;padding:6px 8px}
        .dcActs{flex-direction:column;justify-content:center;gap:8px;min-height:0}
        .dcB{flex:0 1 84px;max-width:none;min-width:84px;min-height:64px;font-size:13px}
        .dcB .e{font-size:28px}
        .dcB.main{flex:0 1 96px;max-width:none;min-height:64px}
      }
    `);

    /* ---------- 화면 ---------- */
    const W0 = U.el("div", "dcW");
    const boardCell = U.el("div", "dcBoard");
    const paper = U.el("div", "dcPaper");
    const layers = U.el("div", "dcLayers");
    const paperCv = U.el("canvas"),
      inkCv = U.el("canvas"),
      glossCv = U.el("canvas");
    layers.append(paperCv, inkCv, glossCv);
    const here = U.el("div", "dcHere", KP.E("🦋") + "<span>여기에 찍혀요</span>");
    const shade = U.el("div", "dcShade");
    paper.append(layers, here, shade);
    boardCell.appendChild(paper);
    const pal = U.el("div", "dcPal");
    const acts = U.el("div", "dcActs");
    W0.append(boardCell, pal, acts);
    ctx.body.appendChild(W0);
    const pg = paperCv.getContext("2d"),
      ig = inkCv.getContext("2d"),
      gg = glossCv.getContext("2d");

    const UIK = { "💾": "save", "🧽": "eraser" }; // 조작 단추만 스티커 아이콘
    const mk = (em, label, cls = "") => U.btn((UIK[em] ? KP.ui(UIK[em], em) : KP.E(em)) + "<span>" + label + "</span>", "dcB " + cls);
    const bFold = mk("📄", "접기", "main");
    const bFly = mk("🐛", "나비 만들기", "hide");
    const bSave = mk("💾", "저장");
    const bNew = mk("🧽", "새 종이");
    acts.append(bFold, bFly, bSave, bNew);

    /* ---------- 상태 ---------- */
    const st = { color: KP.store.get("decal:color", null), name: "", blobs: 0, folds: 0, busy: false, unsaved: false, fly: false, rev: 0 };
    Object.assign(ctx, { st, pal, bFold, bFly, bSave, paper });

    /* ---------- 크기 ---------- */
    let W = 0,
      H = 0,
      D = 1,
      keep = null;
    function fit() {
      const r = { width: boardCell.offsetWidth, height: boardCell.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      if (r.width < 40 || r.height < 40) return false;
      let w = r.width - 8,
        h = r.height - 8;
      if (w / h > 1.6) w = h * 1.6;
      if (w / h < 0.62) h = w / 0.62;
      w = Math.floor(w / 2) * 2;
      h = Math.floor(h);
      Object.assign(paper.style, { width: w + "px", height: h + "px", left: (r.width - w) / 2 + "px", top: (r.height - h) / 2 + "px" });
      if (w === W && h === H) return true;
      // 돌릴 때마다 다시 늘이고 줄이면 점점 흐려짐 → 그 뒤로 더 칠하지 않았으면 처음 크기 그림에서 옮김
      if (W && !(keep && keep.rev === st.rev)) keep = { rev: st.rev, cv: [snap(inkCv), snap(glossCv)] };
      const old = W ? keep.cv : null;
      W = w;
      H = h;
      D = Math.min(2, window.devicePixelRatio || 1);
      [paperCv, inkCv, glossCv].forEach((c) => {
        c.width = Math.round(W * D);
        c.height = Math.round(H * D);
      });
      drawPaper();
      if (old) {
        [ig, gg].forEach((g, i) => {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.drawImage(old[i], 0, 0, g.canvas.width, g.canvas.height);
        });
      }
      return true;
    }
    const snap = (cv) => {
      const c = document.createElement("canvas");
      c.width = cv.width;
      c.height = cv.height;
      c.getContext("2d").drawImage(cv, 0, 0);
      return c;
    };
    ctx.fit = fit;
    addEventListener("resize", () => ctx._active && requestAnimationFrame(fit));

    function drawPaper() {
      const g = pg;
      g.setTransform(D, 0, 0, D, 0, 0);
      g.fillStyle = "#fffaf0";
      g.fillRect(0, 0, W, H);
      // 종이 결 (아주 옅은 점)
      const r = rng(11);
      for (let i = 0; i < (W * H) / 900; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(180,160,120,.06)" : "rgba(255,255,255,.5)";
        g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
      }
      // 접는 선: 살짝 들어간 그림자 + 점선
      const gr = g.createLinearGradient(W / 2 - 10, 0, W / 2 + 10, 0);
      gr.addColorStop(0, "rgba(120,110,90,0)");
      gr.addColorStop(0.5, "rgba(120,110,90,.12)");
      gr.addColorStop(1, "rgba(120,110,90,0)");
      g.fillStyle = gr;
      g.fillRect(W / 2 - 10, 0, 20, H);
      g.strokeStyle = "rgba(120,130,170,.45)";
      g.lineWidth = 2;
      g.setLineDash([10, 9]);
      g.beginPath();
      g.moveTo(W / 2, 8);
      g.lineTo(W / 2, H - 8);
      g.stroke();
      g.setLineDash([]);
    }

    function rng(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    /* ---------- 물감 방울 ---------- */
    function blobPath(g, x, y, r, seed) {
      const R = rng(seed);
      const n = 18,
        ph = R() * 6.28,
        ph2 = R() * 6.28,
        pts = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const rr = r * (1 + 0.09 * Math.sin(3 * a + ph) + 0.06 * Math.sin(5 * a + ph2) + (R() - 0.5) * 0.1);
        pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
      }
      g.beginPath();
      const m = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
      const s = m(n - 1);
      g.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) {
        const e = m(i);
        g.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]);
      }
      g.closePath();
    }
    const clipLeft = (g) => {
      g.beginPath();
      g.rect(0, 0, W / 2, H);
      g.clip();
    };
    /** 물감 한 방울 (rim: 가장자리 진하게 정도) */
    function blob(x, y, r, color, seed, rim = 1) {
      const g = ig;
      g.save();
      g.setTransform(D, 0, 0, D, 0, 0);
      clipLeft(g);
      blobPath(g, x, y, r, seed);
      g.fillStyle = color;
      g.fill();
      if (rim > 0) {
        const gr = g.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.35, x, y, r * 1.05);
        gr.addColorStop(0, "rgba(0,0,0,0)");
        gr.addColorStop(0.75, "rgba(0,0,0,0)");
        gr.addColorStop(1, "rgba(30,20,40," + 0.2 * rim + ")");
        g.fillStyle = gr;
        g.fill();
      }
      g.restore();
    }
    /** 젖은 물감의 반짝임 */
    function gloss(x, y, r, a = 1) {
      const g = gg;
      g.save();
      g.setTransform(D, 0, 0, D, 0, 0);
      clipLeft(g);
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.32, 0, x - r * 0.3, y - r * 0.32, r * 0.7);
      gr.addColorStop(0, "rgba(255,255,255," + 0.28 * a + ")");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x - r * 0.3, y - r * 0.32, r * 0.7, 0, 6.29);
      g.fill();
      g.translate(x - r * 0.38, y - r * 0.42);
      g.rotate(-0.6);
      g.fillStyle = "rgba(255,255,255," + 0.75 * a + ")";
      g.beginPath();
      g.ellipse(0, 0, r * 0.26, r * 0.11, 0, 0, 6.29);
      g.fill();
      g.beginPath();
      g.arc(r * 0.42, r * 0.12, r * 0.06, 0, 6.29);
      g.fill();
      g.restore();
    }

    function smear(x0, y0, x1, y1, r) {
      let g = ig;
      g.save();
      g.setTransform(D, 0, 0, D, 0, 0);
      clipLeft(g);
      g.lineCap = "round";
      g.strokeStyle = st.color;
      g.lineWidth = r * 2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      g.restore();
      g = gg;
      g.save();
      g.setTransform(D, 0, 0, D, 0, 0);
      clipLeft(g);
      g.lineCap = "butt";
      g.strokeStyle = "rgba(255,255,255,.3)";
      g.lineWidth = r * 0.24;
      g.beginPath();
      g.moveTo(x0 - r * 0.32, y0 - r * 0.42);
      g.lineTo(x1 - r * 0.32, y1 - r * 0.42);
      g.stroke();
      g.restore();
    }

    /* ---------- 칠하기 ---------- */
    let down = null;
    const pos = (e) => {
      const r = paper.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    const baseR = () => Math.max(14, Math.min(W, H) * 0.065);
    paper.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (st.busy === "folded") return press(e);
      if (st.busy || down || !W) return;
      const [x, y] = pos(e);
      if (x > W / 2 + 6) {
        // 오른쪽은 찍히는 곳
        U.replay(here, "wig");
        A.sfx("tap");
        if (!st.rightTold || Date.now() - st.rightTold > 6000) {
          st.rightTold = Date.now();
          ctx.say(st.folds ? "왼쪽에 물감을 더 올리고 다시 접어 봐요!" : "물감은 왼쪽에 올려요! 오른쪽은 접으면 찍혀요.");
        }
        return;
      }
      try {
        paper.setPointerCapture(e.pointerId);
      } catch (_) {}
      const seed = (Math.random() * 2e9) | 0;
      down = { id: e.pointerId, x, y, sx: x, sy: y, r: baseR() * U.randf(0.85, 1.1), seed, moved: 0, t0: performance.now(), lastSnd: 0 };
      blob(x, y, down.r, st.color, seed);
      A.sfx("drop");
      A.noise({ dur: 0.1, vol: 0.06, bp: 700, bpTo: 300, q: 2 });
      changed();
    });
    paper.addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== down.id) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of list.length ? list : [e]) {
        const [x, y] = pos(ev);
        const d = Math.hypot(x - down.x, y - down.y);
        const r = baseR() * 0.72;
        if (d < r * 0.25) continue;
        down.moved += d;
        // 문지르기: 굵기가 조금씩 달라지는 물감 줄 + 위쪽에 젖은 반짝임 줄
        smear(down.x, down.y, x, y, r * U.randf(0.9, 1.1));
        down.x = x;
        down.y = y;
        if (down.moved - down.lastSnd > 34) {
          down.lastSnd = down.moved;
          A.noise({ dur: 0.09, vol: 0.045, bp: 420 + Math.random() * 260, q: 3 });
        }
      }
    });
    function endDown(e) {
      if (!down || e.pointerId !== down.id) return;
      if (down.moved < 8) gloss(down.sx, down.sy, down.r);
      else gloss(down.x, down.y, baseR() * 0.72, 0.6);
      down = null;
      st.blobs++;
      touch();
      if (st.blobs === 3 && !st.folds) {
        ctx.hint(() => bFold, "다 했으면 접기를 눌러 봐요!");
      }
    }
    paper.addEventListener("pointerup", endDown);
    paper.addEventListener("pointercancel", endDown);
    // 가만히 꾹 누르고 있으면 방울이 점점 커짐
    ctx.growLoop = () =>
      ctx.loop((dt) => {
        if (down && down.moved < 8 && performance.now() - down.t0 > 250 && down.r < baseR() * 1.9) {
          down.r += dt * baseR() * 0.9;
          blob(down.sx, down.sy, down.r, st.color, down.seed);
          if (Math.random() < dt * 6) A.noise({ dur: 0.08, vol: 0.03, bp: 500, q: 2 });
        }
      });

    function changed() {
      st.unsaved = true;
      touch();
    }
    /* ---------- 임시저장 ---------- */
    let draftDirty = false,
      draftT = 0;
    /** 그림이 바뀜 → 잠시 뒤 임시저장 */
    function touch() {
      st.rev++;
      draftDirty = true;
      ctx.cancel(draftT);
      draftT = ctx.after(1500, saveDraft);
    }
    function saveDraft() {
      if (!draftDirty || !W || down || st.busy) return; // 접는 중이면 다 펼친 뒤에
      draftDirty = false;
      if (leftEmpty() && !st.folds) {
        KP.db.del("photos", "decal-draft");
        return;
      }
      const png = (cv) => {
        const s = Math.min(1, 1200 / Math.max(cv.width, cv.height));
        const c = document.createElement("canvas");
        c.width = Math.round(cv.width * s);
        c.height = Math.round(cv.height * s);
        c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height);
        return c.toDataURL("image/png");
      };
      KP.db
        .put("photos", { id: "decal-draft", kind: "draft", img: jpeg(), ink: png(inkCv), gloss: png(glossCv), st: { blobs: st.blobs, winBlobs: st.winBlobs || 0, folds: st.folds, unsaved: st.unsaved, fly: st.fly }, t: Date.now() })
        .then((ok) => {
          if (ok === false) draftDirty = true;
        });
    }
    ctx.saveDraft = () => {
      down = null;
      st.busy = false;
      saveDraft();
    };
    /** 앱을 다시 켰을 때 만들던 그림 되살리기 (그사이 벌써 물감을 올렸으면 그 밑에 깔아 둘 다 지킴) */
    ctx.restore = async () => {
      const d = await KP.db.get("photos", "decal-draft");
      if (!d || !d.ink || !d.st) return;
      const ims = await Promise.all(
        [d.ink, d.gloss].map(
          (u) =>
            new Promise((res) => {
              const im = new Image();
              im.onload = () => res(im);
              im.onerror = () => res(null);
              im.src = u;
            })
        )
      );
      if (!ims[0] || !W || st.busy || st.folds || st.fresh) return;
      const n = st.blobs,
        drew = st.rev > 0;
      [ig, gg].forEach((g, i) => {
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (drew) g.globalCompositeOperation = "destination-over";
        if (ims[i]) g.drawImage(ims[i], 0, 0, g.canvas.width, g.canvas.height);
        g.globalCompositeOperation = "source-over";
      });
      st.rev++;
      Object.assign(st, d.st);
      if (drew) {
        st.blobs += n;
        st.unsaved = true;
        touch();
      }
      here.classList.toggle("off", !!st.folds);
      bFly.classList.toggle("hide", !(st.folds && !st.fly));
    };
    document.addEventListener("visibilitychange", () => document.hidden && ctx._active && saveDraft());
    addEventListener("pagehide", () => ctx._active && saveDraft());

    /* ---------- 접기 ---------- */
    function leftEmpty() {
      const c = document.createElement("canvas");
      c.width = 40;
      c.height = 50;
      const x = c.getContext("2d");
      x.drawImage(inkCv, 0, 0, inkCv.width / 2, inkCv.height, 0, 0, 40, 50);
      const d = x.getImageData(0, 0, 40, 50).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return false;
      return true;
    }
    async function fold() {
      if (st.busy || down) return;
      if (leftEmpty()) {
        ctx.miss(bFold, "먼저 왼쪽에 물감을 콕콕 올려 봐요!", { soft: true });
        ctx.hint(() => leftPoint(), "왼쪽에 물감을 콕콕 올려요!");
        return;
      }
      st.busy = "anim";
      ctx.hint(null);
      const sess = ctx._session;
      const alive = () => ctx._active && ctx._session === sess;
      // 왼쪽 반 그림 → 접히는 날개
      const flap = U.el("div", "dcFlap");
      const front = U.el("div", "fr");
      const fc = document.createElement("canvas");
      fc.width = Math.round(paperCv.width / 2);
      fc.height = paperCv.height;
      const fx = fc.getContext("2d");
      [paperCv, inkCv, glossCv].forEach((c) => fx.drawImage(c, 0, 0, fc.width, fc.height, 0, 0, fc.width, fc.height));
      front.appendChild(fc);
      // 뒷면: 얇은 종이 너머로 물감이 살짝 비쳐 보임 (펼친 뒤 찍힐 자리와 같은 모양)
      const back = U.el("div", "bk");
      const bc = document.createElement("canvas");
      bc.width = fc.width;
      bc.height = fc.height;
      const bx = bc.getContext("2d");
      bx.globalAlpha = 0.16;
      bx.setTransform(-1, 0, 0, 1, bc.width, 0);
      bx.drawImage(inkCv, 0, 0, fc.width, fc.height, 0, 0, fc.width, fc.height);
      back.appendChild(bc);
      flap.append(front, back);
      paper.appendChild(flap);
      layers.classList.add("half");
      paper.classList.add("folding");
      A.sfx("whoosh");
      ctx.say("반으로 접어요!");
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      flap.classList.add("shut");
      shade.classList.add("on");
      await ctx.wait(880);
      if (!alive()) return cleanupFlap(flap);
      A.noise({ dur: 0.12, vol: 0.08, lp: 700 });
      print(); // 접힌 종이 아래에서 찍힘
      st.busy = "folded";
      st.presses = 0;
      ctx.say("꾹꾹 눌러요!");
      ctx.hint(() => ({ x: paper.getBoundingClientRect().left + paper.getBoundingClientRect().width * 0.75, y: paper.getBoundingClientRect().top + paper.getBoundingClientRect().height * 0.5 }), "종이를 꾹꾹 눌러요!");
      // 안 누르면 저절로 꾹꾹
      st.autoT = ctx.after(4200, async () => {
        for (let i = 0; i < 2 && st.busy === "folded"; i++) {
          press(null);
          await ctx.wait(420);
        }
      });
      st.flap = flap;
    }
    function press(e) {
      if (st.busy !== "folded") return;
      st.presses++;
      const r = paper.getBoundingClientRect();
      const x = e ? e.clientX - r.left : r.width * (0.6 + Math.random() * 0.3),
        y = e ? e.clientY - r.top : r.height * (0.3 + Math.random() * 0.4);
      const h = U.el("div", "dcHand", KP.E("👐"));
      h.style.left = x + "px";
      h.style.top = y + "px";
      paper.appendChild(h);
      setTimeout(() => h.remove(), 520);
      U.replay(paper, "press");
      A.tone(150, { to: 70, dur: 0.16, vol: 0.25, type: "sine" });
      A.noise({ dur: 0.16, vol: 0.09, lp: 600 });
      if (st.presses === 1) ctx.cancel(st.autoT);
      if (st.presses >= 3) {
        st.busy = "anim";
        ctx.after(450, unfold);
      } else {
        ctx.cancel(st.autoT);
        st.autoT = ctx.after(2600, () => {
          if (st.busy === "folded") {
            st.presses = 2;
            press(null);
          }
        });
      }
    }
    async function unfold() {
      const flap = st.flap;
      if (!flap) return;
      const sess = ctx._session;
      ctx.hint(null);
      A.sfx("slide");
      ctx.say("살살 펼쳐 볼까요?");
      flap.classList.remove("shut");
      shade.classList.remove("on");
      await ctx.wait(500);
      // 펼쳐지는 동안 원래 종이 보이게
      layers.classList.remove("half");
      paper.classList.remove("folding");
      here.classList.add("off");
      await ctx.wait(420);
      cleanupFlap(flap);
      if (!ctx._active || ctx._session !== sess) return;
      st.busy = false;
      touch();
      A.sfx("sparkle");
      bFly.classList.toggle("hide", st.fly);
      const msg = U.pick(["우와, 나비가 됐어요!", "와, 양쪽이 똑같아요!", "우와, 멋진 무늬가 찍혔어요!"]);
      ctx.say(msg);
      ctx.round = (ctx.round || 0) + 1;
      // 열쇠 별: 지난 접기 뒤로 물감을 3번 이상 올렸을 때만 (방울 하나 + 접기 반복으로 별 모으기 방지)
      if (st.blobs - (st.winBlobs || 0) < 3) ctx._fewChoice = true;
      st.winBlobs = st.blobs;
      const ok = await ctx.win({ msg, big: ctx.round % 4 === 0 });
      if (!ok) return;
      ctx.say(st.fly ? "저장 단추를 눌러 내 작품에 넣어요!" : "나비 만들기를 누르면 몸통이 생겨요! 저장도 할 수 있어요.");
      ctx.hint(() => (st.fly ? bSave : bFly), st.fly ? "저장을 눌러 봐요!" : "나비 만들기를 눌러 봐요!");
    }
    function cleanupFlap(flap) {
      flap.remove();
      layers.classList.remove("half");
      paper.classList.remove("folding");
      shade.classList.remove("on");
      st.flap = null;
      if (st.busy) st.busy = false;
    }
    /** 찍기: 오른쪽 ← 왼쪽(좌우 반전, 번지게), 왼쪽 ← 오른쪽에 이미 있던 물감(약하게), 왼쪽은 눌린 느낌 */
    function print() {
      here.classList.add("off");
      st.folds++;
      st.rev++; // 접힌 채 화면을 돌려도 찍힌 무늬가 옛 그림(keep)으로 덮이지 않게
      st.unsaved = true;
      const cw = inkCv.width,
        ch = inkCv.height,
        hw = cw / 2;
      const L = document.createElement("canvas");
      L.width = hw;
      L.height = ch;
      L.getContext("2d").drawImage(inkCv, 0, 0, hw, ch, 0, 0, hw, ch);
      const R0 = document.createElement("canvas");
      R0.width = hw;
      R0.height = ch;
      R0.getContext("2d").drawImage(inkCv, hw, 0, hw, ch, 0, 0, hw, ch);
      const g = ig;
      const rr = rng((Math.random() * 1e9) | 0);
      const j = () => (rr() - 0.5) * 2 * 1.6 * D; // 1~2px 어긋남
      // 오른쪽 ← 왼쪽 거울
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath();
      g.rect(hw, 0, hw, ch);
      g.clip();
      for (let i = 0; i < 6; i++) {
        g.globalAlpha = 0.2;
        g.setTransform(-1, 0, 0, 1, cw + j(), j());
        g.drawImage(L, 0, 0);
      }
      g.globalAlpha = 0.72;
      g.setTransform(-1, 0, 0, 1, cw, 0);
      g.drawImage(L, 0, 0);
      g.restore();
      // 왼쪽 ← 오른쪽에 있던 것(두 번째 접기부터)
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath();
      g.rect(0, 0, hw, ch);
      g.clip();
      g.globalAlpha = 0.45;
      g.setTransform(-1, 0, 0, 1, hw, 0);
      g.drawImage(R0, 0, 0);
      // 왼쪽도 살짝 눌려 퍼짐
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = 0.14;
        g.drawImage(L, j() * 1.4, j() * 1.4);
      }
      g.restore();
      // 떼어 낸 물감 결: 아주 작은 빈 자국 (양쪽, 오른쪽이 더 많이)
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "destination-out";
      const n = Math.round((cw * ch) / (2600 * D * D));
      for (let i = 0; i < n; i++) {
        const right = rr() < 0.7;
        const x = (right ? hw : 0) + rr() * hw,
          y = rr() * ch;
        // 접는 선에서 바깥으로 뻗는 결
        const ang = Math.atan2(y - ch / 2, x - hw) + (rr() - 0.5) * 0.8;
        g.globalAlpha = (right ? 0.12 : 0.07) + rr() * 0.14;
        g.beginPath();
        g.ellipse(x, y, (1.5 + rr() * 4.5) * D, (0.6 + rr() * 1.2) * D, ang, 0, 6.29);
        g.fill();
      }
      g.restore();
      // 반짝임은 눌려서 줄어듦
      const G = snap(glossCv);
      gg.setTransform(1, 0, 0, 1, 0, 0);
      gg.clearRect(0, 0, cw, ch);
      gg.globalAlpha = 0.35;
      gg.drawImage(G, 0, 0);
      gg.globalAlpha = 1;
    }

    /* ---------- 나비 만들기 ---------- */
    function butterfly() {
      if (st.busy || st.fly) return;
      if (!st.folds) {
        ctx.miss(bFly, "먼저 접어서 무늬를 찍어요!", { soft: true });
        return;
      }
      st.fly = true;
      const g = ig;
      g.save();
      g.setTransform(D, 0, 0, D, 0, 0);
      const cx = W / 2,
        s = Math.min(W * 0.5, H) / 10;
      const top = H * 0.3,
        bot = H * 0.74;
      // 몸통 (마디)
      g.fillStyle = "#3b3552";
      for (let y = top + s * 1.6, k = 0; y < bot; y += s * 0.85, k++) {
        g.beginPath();
        g.ellipse(cx, y, s * (0.5 - Math.max(0, (y - (bot - s * 2)) / (s * 8))), s * 0.55, 0, 0, 6.29);
        g.fill();
      }
      // 머리
      g.beginPath();
      g.arc(cx, top + s * 0.7, s * 0.8, 0, 6.29);
      g.fill();
      // 더듬이
      g.strokeStyle = "#3b3552";
      g.lineWidth = Math.max(2.5, s * 0.16);
      g.lineCap = "round";
      [-1, 1].forEach((d) => {
        g.beginPath();
        g.moveTo(cx + d * s * 0.3, top + s * 0.1);
        g.quadraticCurveTo(cx + d * s * 0.6, top - s * 1.6, cx + d * s * 1.8, top - s * 2.1);
        g.stroke();
        g.beginPath();
        g.arc(cx + d * s * 1.8, top - s * 2.1, s * 0.32, 0, 6.29);
        g.fill();
      });
      // 눈과 웃는 입
      g.fillStyle = "#fff";
      [-1, 1].forEach((d) => {
        g.beginPath();
        g.arc(cx + d * s * 0.3, top + s * 0.55, s * 0.2, 0, 6.29);
        g.fill();
      });
      g.strokeStyle = "#fff";
      g.lineWidth = Math.max(1.5, s * 0.08);
      g.beginPath();
      g.arc(cx, top + s * 0.8, s * 0.32, 0.4, Math.PI - 0.4);
      g.stroke();
      // 몸통 반짝
      g.fillStyle = "rgba(255,255,255,.35)";
      g.beginPath();
      g.ellipse(cx - s * 0.18, top + s * 2.6, s * 0.12, s * 0.9, 0, 0, 6.29);
      g.fill();
      g.restore();
      changed();
      bFly.classList.add("hide");
      U.replay(paper, "flutter");
      A.sfx("sparkle");
      A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.12, inst: "bell", vol: 0.18 });
      ctx.say("나비 완성! 팔랑팔랑 날아요!");
      ctx.hint(() => bSave, "저장을 눌러 내 작품에 넣어요!");
    }

    /* ---------- 저장 / 새 종이 ---------- */
    function jpeg() {
      const s = Math.min(1, 1000 / Math.max(inkCv.width, inkCv.height));
      const c = document.createElement("canvas");
      c.width = Math.round(inkCv.width * s);
      c.height = Math.round(inkCv.height * s);
      const x = c.getContext("2d");
      [paperCv, inkCv, glossCv].forEach((cv) => x.drawImage(cv, 0, 0, c.width, c.height));
      return c.toDataURL("image/jpeg", 0.86);
    }
    async function save() {
      if (st.busy || bSave.dataset.busy) return;
      if (leftEmpty()) return ctx.miss(bSave, "먼저 물감을 올리고 접어 봐요!", { soft: true });
      if (!st.unsaved) {
        U.replay(bSave, "wig");
        return KP.voice.say("벌써 내 작품에 저장했어요!");
      }
      bSave.dataset.busy = "1";
      const img = jpeg();
      const at = st.rev; // 저장하는 사이 물감을 더 올렸으면 '저장됨'으로 표시하지 않음
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "decal", img, t: Date.now(), date: KP.gate.monthDay() });
      delete bSave.dataset.busy;
      if (ok === false) {
        KP.toast("저장하지 못했어요. 기기 저장공간을 확인해 주세요");
        ctx.miss(bSave, "앗, 저장이 안 됐어요. 다시 눌러 볼까요?", { soft: true });
        return;
      }
      if (st.rev === at) {
        st.unsaved = false;
        touch();
      }
      flyAway(img);
      KP.toast("🖼️ 내 작품에 저장했어요!");
      A.sfx("sticker");
      ctx.say("내 작품에 저장했어요! 새 종이에 또 해 볼까요?");
      ctx.hint(() => bNew, "새 종이를 꾹 눌러요!");
    }
    function flyAway(img) {
      const a = paper.getBoundingClientRect();
      const home = ctx.root.querySelector(".bar .home");
      const b = home ? home.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img");
      f.src = img;
      Object.assign(f.style, {
        position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", objectFit: "contain",
        zIndex: 90, borderRadius: "14px", pointerEvents: "none", boxShadow: "0 10px 30px rgba(0,0,0,.25)",
        transition: "transform .9s cubic-bezier(.5,-0.35,.6,1), opacity .9s",
      });
      document.body.appendChild(f);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.06) rotate(25deg)";
          f.style.opacity = "0.5";
        })
      );
      setTimeout(() => {
        f.remove();
        if (home) U.replay(home, "bump");
      }, 950);
    }
    function newPaper(quiet) {
      [ig, gg].forEach((g) => {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      });
      Object.assign(st, { blobs: 0, winBlobs: 0, folds: 0, unsaved: false, fly: false, fresh: true });
      touch();
      here.classList.remove("off");
      bFly.classList.add("hide");
      if (!quiet) {
        A.sfx("whoosh");
        U.replay(paper, "jump");
        ctx.say("새 종이예요! 왼쪽에 물감을 콕콕 올려요.");
        ctx.hint(() => leftPoint(), "왼쪽에 물감을 콕콕 올려요!");
      }
    }
    const leftPoint = () => {
      const r = paper.getBoundingClientRect();
      return { x: r.left + r.width * 0.28, y: r.top + r.height * 0.5 };
    };
    ctx.leftPoint = leftPoint;

    ctx.tap(bFold, fold);
    ctx.tap(bFly, butterfly);
    ctx.tap(bSave, save);
    KP.hold(
      bNew,
      700,
      () => newPaper(false),
      () => {
        if (st.busy) return;
        A.sfx("tick");
      }
    );
    let newDownAt = 0;
    bNew.addEventListener("pointerdown", () => (newDownAt = performance.now()));
    bNew.addEventListener("click", () => {
      // 짧게 톡 누른 경우만 안내 (꾹 눌러 새 종이가 된 뒤의 click 은 무시)
      if (performance.now() - newDownAt < 650) KP.voice.say("새 종이는 꾹 누르고 있어요");
    });

    /* ---------- 팔레트 ---------- */
    ctx.renderPal = () => {
      pal.innerHTML = "";
      const mine = P.mine();
      pal.classList.toggle("wrap", !mine.length);
      // 기본 물감 8색 (2026-11-09 2라운드: 4색뿐이라 무늬가 단조롭던 것 → 분홍·주황·초록·보라 추가, 검정은 맨 뒤)
      const base = [P.BASE[0], { n: "분홍", hex: "#ff7eb6" }, { n: "주황", hex: "#ff8a1f" }, P.BASE[1], { n: "초록", hex: "#22b04b" }, P.BASE[2], { n: "보라", hex: "#8a4fe0" }, P.BASE[4]];
      const all = [];
      if (!mine.length) {
        const box = U.el("div", "dcEmpty", KP.E("🧪") + "<span>물감 실험실에서 색을 만들어 담아 오세요</span>");
        const go = U.btn(KP.E("🧪") + "<span>실험실 가기</span>");
        ctx.tap(go, () => {
          A.sfx("open");
          KP.open("paintlab");
        });
        box.appendChild(go);
        pal.appendChild(box);
        ctx.goLab = go;
      } else ctx.goLab = null;
      mine.forEach((m) => all.push({ hex: m.hex, n: m.n || "내 물감", mine: true }));
      base.forEach((b) => all.push({ hex: b.hex, n: b.n }));
      if (!st.color || !all.some((c) => c.hex === st.color)) st.color = all[0].hex;
      all.forEach((c, i) => {
        const b = U.el("button", "dcSw " + (c.mine ? "mine" : "base") + (c.hex === st.color ? " sel" : ""), c.mine ? '<span class="tag">' + KP.E("🎨") + "</span>" : "");
        b.style.background = c.hex;
        const rgb = P.rgb(c.hex);
        if (rgb[0] + rgb[1] + rgb[2] > 2.7) b.classList.add("light");
        b.addEventListener("click", () => {
          A.unlock();
          st.color = c.hex;
          KP.store.set("decal:color", c.hex);
          U.$$(".dcSw", pal).forEach((x) => x.classList.toggle("sel", x === b));
          U.replay(b, "jump");
          A.note(A.SCALE[i % 8], { inst: "marimba", dur: 0.25, vol: 0.22 });
          KP.voice.say(c.mine ? "내가 만든 " + c.n : c.n);
        });
        if (mine.length && i === mine.length) pal.appendChild(U.el("span", "dcSep"));
        pal.appendChild(b);
      });
      return mine.length;
    };
    ctx.newPaper = newPaper;
  },

  start(ctx) {
    const st = ctx.st;
    const nMine = ctx.renderPal();
    // 접는 움직임 중(st.flap 이 아직 없을 때) 나가도 날개가 남아 오른쪽을 가리지 않게 화면에서 직접 찾아 치움
    ctx.paper.querySelectorAll(".dcFlap").forEach((f) => f.remove());
    st.flap = null;
    ctx.paper.querySelector(".dcLayers").classList.remove("half");
    ctx.paper.classList.remove("folding");
    ctx.paper.querySelector(".dcShade").classList.remove("on");
    st.busy = false;
    ctx.bFly.classList.toggle("hide", !(st.folds && !st.fly));
    const go = () => {
      if (!ctx._active) return;
      if (!ctx.fit()) return requestAnimationFrame(go);
      if (!ctx.restored) {
        ctx.restored = true;
        ctx.restore();
      }
      ctx.growLoop();
    };
    requestAnimationFrame(go);
    if (!nMine) {
      ctx.say("왼쪽에 물감을 콕콕 올리고 반으로 접어 봐요! 물감 실험실에서 내 물감을 만들어 와도 좋아요.");
      ctx.hint(() => ctx.leftPoint(), "왼쪽에 물감을 콕콕 올려요!");
    } else {
      ctx.say("내 물감으로 왼쪽에 콕콕 찍고, 반으로 접어 봐요!");
      ctx.hint(() => (ctx.st.blobs ? ctx.bFold : ctx.leftPoint()), ctx.st.blobs ? "접기를 눌러 봐요!" : "왼쪽에 물감을 콕콕 올려요!");
    }
  },
  stop(ctx) {
    ctx.saveDraft();
  },
});

;

/* ==== js/games/make/doll-bake.js ==== */
/* =====================================================================
   🧸 3D 인형 친구 — 종별 설정 + 도안 굽기 (시험판 lab/doll 의 species.js·bake.js·glb.js 를 앱용으로 옮김)
   - 앱에서는 미리 구운 결과(assets/doll/<종>.bin·-map.png·-lines.png, tools/doll-bake.js 가 만듦)를 읽어 씀
     → 저가 태블릿에서도 도안 고르기 즉시. 이 파일의 bake() 는 생성 도구와 '파일을 못 읽었을 때' 대체용
   - KP.DOLL 에 모아 둠 (ES 모듈이 아닌 일반 스크립트: 빌드가 js/games/** 를 그대로 불러옴)
===================================================================== */
"use strict";
(function () {
/* =====================================================================
   종별 설정 (8종) — 굽기(bake.js)·움직임(stage.js)·예시(examples.js)가 함께 씀
   모델 좌표: 키 1, 발바닥 y=0, 정면 +z, 오른쪽 +x (lab/doll/pipeline/clean.js 가 맞춤)
   그림 좌표: px = CX + x·K, py = OY − y·K  (도안·텍스처 S=1024 정사각형)
   part(x,y,z) → 부위 번호 : 모델의 '겉면 한 점'이 어느 부위인지 (같은 규칙으로 도안 경계·UV 고치기·움직임 가중치)
   face : 도안·3D 얼굴 (눈·코·입 위치는 모델의 볼록한 자리에 맞춤 — tools/out/doll8/probe.js 로 잼)
   move : 움직임 차이 (걸음 빠르기·흔들림·깡충·꼬리/코 흔들기)
===================================================================== */
const PARTS = ["bg", "head", "earR", "earL", "body", "armR", "armL", "legR", "legL", "tail", "snout", "mane", "spike"];
const P = Object.fromEntries(PARTS.map((n, i) => [n, i]));

const ell = (x, y, z, c, r) => ((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2;
const side = (x, R, L) => (x > 0 ? R : L);
/** 꺾은선(관)까지 거리 — 코끼리 코처럼 휜 관 모양 부위 */
function distLine(x, y, z, pts) {
  let best = 9;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2));
    best = Math.min(best, Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t));
  }
  return best;
}
const TRUNK = [[0, 0.68, 0.25], [0, 0.6, 0.3], [0, 0.52, 0.325], [0, 0.44, 0.335], [0, 0.38, 0.335]];

/** 흔한 몸 규칙: 꼬리 → 팔 → 다리 → 몸 */
function bodyPart(x, y, z, b) {
  const ax = Math.abs(x);
  if (b.tail && z < b.tail.z && y > b.tail.y0 && y < b.tail.y1 && ax < b.tail.ax) return P.tail;
  const T = b.arm.T0 - b.arm.k * Math.max(0, y - b.arm.Ty);
  if (y > b.arm.y0 && y < b.arm.y1 && ax > T) return side(x, P.armR, P.armL);
  if (y < b.leg) return side(x, P.legR, P.legL);
  return P.body;
}

/* 기본 움직임 값 (강아지 = 예전 그대로) */
const MOVE0 = {
  gait: 7.5, speed: 0.5, bob: 0.035, roll: 0.07, armSwing: 0.55, legLift: 0.045, legStep: 0.06,
  ear: 0.14, earBase: 0.05, earHappy: 0.25, earAx: [0, 0, 1],
  tail: 0.35, tailRate: 8, tailAx: [0, 1, 0], hop: 0, size: 1,
};

const SPECIES = {
  /* ---------- 강아지 (시험 2 그대로) ---------- */
  dog: {
    name: "강아지", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      const ax = Math.abs(x), R = x > 0;
      const hy = (y - 0.77) / 0.245, hz = (z + 0.035) / 0.25;
      const hx = 0.25 * Math.sqrt(Math.max(0, 1 - hy * hy - hz * hz));
      if (y > 0.57 && y < 0.985 && ax > 0.15 && ax > hx + 0.012 && z > -0.22 && z < 0.26) return R ? P.earR : P.earL;
      const h = (x / 0.25) ** 2 + hy * hy + hz * hz;
      if (y > 0.537 + 1.6 * x * x && h < 1.6) return P.head;
      if (z < -0.185 && y > 0.17 && y < 0.37 && ax < 0.1) return P.tail;
      const T = 0.2 - 0.6 * Math.max(0, y - 0.4);
      if (y > 0.26 && y < 0.53 && ax > T) return R ? P.armR : P.armL;
      if (y < 0.175) return R ? P.legR : P.legL;
      return P.body;
    },
    merge: { tail: "body" }, // 앞에서 안 보이는 부위 → 이 부위 색
    pivot: { arm: [0.155, 0.47, 0.04], leg: 0.2, ear: [0.215, 0.93, -0.03], head: [0, 0.53, 0], tail: [0, 0.27, -0.17] },
    face: {
      eyes: [[-0.104, 0.711], [0.104, 0.711]], eyeR: [0.026, 0.022],
      nose: { type: "tri", x: 0, y: 0.684, w: 0.072, h: 0.046 },
      mouth: { type: "w", y: 0.632, w: 0.064, h: 0.022, top: 0.656 },
      toes: [[0.085, 0.0], [0.145, 0.0]], toeH: 0.042,
    },
    move: {},
    sound: "dog",
  },

  /* ---------- 고양이: 뾰족 귀, 동그란 꼬리 ---------- */
  cat: {
    name: "고양이", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      const h = ell(x, y, z, [0, 0.705, -0.015], [0.31, 0.255, 0.285]);
      const ax = Math.abs(x);
      // 귀 밑선: 안쪽 (0.12, 0.955) → 바깥 (0.29, 0.845) 비스듬한 직선
      if (ax > 0.1 && y > 0.955 - (ax - 0.12) * 0.65 && z > -0.12 && z < 0.1) return side(x, P.earR, P.earL);
      if (y > 0.455 + 1.2 * x * x && h < 1.7) return P.head;
      return bodyPart(x, y, z, { tail: { z: -0.21, y0: 0.12, y1: 0.31, ax: 0.1 }, arm: { y0: 0.26, y1: 0.47, T0: 0.205, k: 0.55, Ty: 0.37 }, leg: 0.135 });
    },
    merge: { tail: "body" },
    pivot: { arm: [0.17, 0.42, 0.0], leg: 0.16, ear: [0.2, 0.9, -0.02], head: [0, 0.46, 0], tail: [0, 0.22, -0.2] },
    face: {
      eyes: [[-0.167, 0.646], [0.167, 0.646]], eyeR: [0.03, 0.03],
      nose: { type: "tri", x: 0, y: 0.611, w: 0.052, h: 0.032 },
      mouth: { type: "w", y: 0.566, w: 0.05, h: 0.018, top: 0.588 },
      toes: [[0.078, 0.0], [0.13, 0.0]], toeH: 0.032,
    },
    move: { gait: 8, bob: 0.03, ear: 0.08, earBase: 0.02, tail: 0.5, tailRate: 6 },
    sound: "cat",
  },

  /* ---------- 곰: 동그란 귀, 주둥이 ---------- */
  bear: {
    name: "곰", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      if (ell(x, y, z, [0, 0.672, 0.29], [0.125, 0.1, 0.08]) < 1) return P.snout;
      const h = ell(x, y, z, [0, 0.775, -0.005], [0.285, 0.225, 0.262]);
      if (y > 0.84 && Math.abs(x) > 0.13 && h > 1.02) return side(x, P.earR, P.earL);
      if (y > 0.555 + 1.0 * x * x && h < 1.7) return P.head;
      return bodyPart(x, y, z, { tail: { z: -0.27, y0: 0.18, y1: 0.36, ax: 0.1 }, arm: { y0: 0.33, y1: 0.545, T0: 0.245, k: 0.5, Ty: 0.44 }, leg: 0.165 });
    },
    merge: { tail: "body" },
    pivot: { arm: [0.21, 0.5, 0.0], leg: 0.2, ear: [0.2, 0.92, -0.02], head: [0, 0.56, 0], tail: [0, 0.27, -0.27] },
    face: {
      eyes: [[-0.121, 0.758], [0.121, 0.758]], eyeR: [0.022, 0.022],
      nose: { type: "oval", x: 0, y: 0.725, w: 0.07, h: 0.042 },
      mouth: { type: "w", y: 0.64, w: 0.055, h: 0.02, top: 0.665 },
      toes: [[0.09, 0.0], [0.15, 0.0]], toeH: 0.035,
    },
    move: { gait: 6, speed: 0.42, bob: 0.03, roll: 0.1, ear: 0.06, earBase: 0.02, earHappy: 0.12, tail: 0.25, size: 1.04 },
    sound: "bear",
  },

  /* ---------- 토끼: 긴 귀, 깡충 ---------- */
  rabbit: {
    name: "토끼", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      const h = ell(x, y, z, [0, 0.578, -0.015], [0.228, 0.185, 0.225]);
      if (y > 0.7 && h > 1.0 && Math.abs(x) > 0.02) return side(x, P.earR, P.earL);
      if (y > 0.4 + 1.0 * x * x && h < 1.7) return P.head;
      return bodyPart(x, y, z, { tail: { z: -0.18, y0: 0.12, y1: 0.28, ax: 0.09 }, arm: { y0: 0.21, y1: 0.41, T0: 0.165, k: 0.5, Ty: 0.32 }, leg: 0.13 });
    },
    merge: { tail: "body" },
    pivot: { arm: [0.13, 0.37, 0.0], leg: 0.15, ear: [0.08, 0.74, -0.05], head: [0, 0.41, 0], tail: [0, 0.2, -0.18] },
    face: {
      eyes: [[-0.113, 0.568], [0.113, 0.568]], eyeR: [0.02, 0.022],
      nose: { type: "tri", x: 0, y: 0.546, w: 0.04, h: 0.026 },
      mouth: { type: "w", y: 0.51, w: 0.04, h: 0.015, top: 0.528 },
    },
    move: { gait: 5.5, speed: 0.55, bob: 0.0, hop: 0.13, roll: 0.03, armSwing: 0.25, legLift: 0.0, legStep: 0.0, ear: 0.18, earBase: 0.0, earHappy: 0.3, earAx: [1, 0, 0], tail: 0.3, size: 0.98 },
    sound: "rabbit",
  },

  /* ---------- 돼지: 접힌 귀, 코 ---------- */
  pig: {
    name: "돼지", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      if (z > 0.21 && ell(x, y, z, [0, 0.7, 0.3], [0.115, 0.085, 0.12]) < 1) return P.snout;
      const h = ell(x, y, z, [0, 0.74, -0.03], [0.28, 0.215, 0.245]);
      const ax = Math.abs(x);
      if (ax > 0.1 && y > 0.975 - (ax - 0.1) * 0.76 && z > -0.14) return side(x, P.earR, P.earL);
      if (y > 0.535 + 1.0 * x * x && h < 2.4) return P.head;
      return bodyPart(x, y, z, { tail: { z: -0.25, y0: 0.16, y1: 0.32, ax: 0.1 }, arm: { y0: 0.28, y1: 0.54, T0: 0.232, k: 0.5, Ty: 0.42 }, leg: 0.15 });
    },
    merge: { tail: "body" },
    pivot: { arm: [0.2, 0.47, 0.0], leg: 0.18, ear: [0.2, 0.9, -0.02], head: [0, 0.54, 0], tail: [0, 0.24, -0.25] },
    face: {
      eyes: [[-0.149, 0.752], [0.149, 0.752]], eyeR: [0.022, 0.022],
      nose: { type: "pig", x: 0, y: 0.705, w: 0.024, h: 0.034, gap: 0.04 },
      mouth: { type: "smile", y: 0.6, w: 0.05, h: 0.02 },
      toes: [[0.125, 0.0]], toeH: 0.04,
    },
    move: { gait: 9, speed: 0.48, bob: 0.04, roll: 0.06, ear: 0.1, earBase: 0.03, tail: 0.6, tailRate: 14 },
    sound: "pig",
  },

  /* ---------- 사자: 갈기 ---------- */
  lion: {
    name: "사자", K: 900, CX: 512, OY: 966,
    smooth: 9, // 갈기 방울 때문에 얼굴 경계가 울퉁불퉁 → 더 매끈하게
    part(x, y, z) {
      const ax = Math.abs(x);
      if (ell(ax, y, z, [0.215, 0.866, 0.09], [0.078, 0.078, 0.14]) < 1) return side(x, P.earR, P.earL);
      // 얼굴: 정면에서 본 타원 안 + 갈기보다 앞(z) — 얼굴은 갈기 앞에 붙은 납작한 원판 모양
      const f = (x / 0.25) ** 2 + ((y - 0.665) / 0.22) ** 2;
      if (y > 0.42 && f < 1.0 && z > 0.04) return P.head;
      if (y > 0.455 + 0.8 * x * x) return P.mane;
      return bodyPart(x, y, z, { tail: { z: -0.19, y0: 0.13, y1: 0.3, ax: 0.1 }, arm: { y0: 0.22, y1: 0.39, T0: 0.18, k: 0.5, Ty: 0.34 }, leg: 0.145 });
    },
    merge: { tail: "body" },
    pivot: { arm: [0.15, 0.38, 0.0], leg: 0.17, ear: [0.215, 0.85, 0.0], head: [0, 0.43, 0], tail: [0, 0.2, -0.2] },
    face: {
      eyes: [[-0.135, 0.64], [0.135, 0.64]], eyeR: [0.022, 0.024],
      nose: { type: "tri", x: 0, y: 0.598, w: 0.06, h: 0.036 },
      mouth: { type: "w", y: 0.553, w: 0.052, h: 0.02, top: 0.576 },
      toes: [[0.06, 0.0], [0.12, 0.0]], toeH: 0.035,
    },
    move: { gait: 7, speed: 0.48, bob: 0.035, ear: 0.06, earBase: 0.0, earHappy: 0.1, tail: 0.3, size: 1.03 },
    sound: "lion",
  },

  /* ---------- 코끼리: 큰 귀, 긴 코 ---------- */
  elephant: {
    name: "코끼리", K: 840, CX: 512, OY: 940,
    part(x, y, z) {
      const ax = Math.abs(x);
      if (y > 0.36 && y < 0.72 && distLine(x, y, z, TRUNK) < 0.078) return P.snout;
      const hy = (y - 0.765) / 0.23, hz = (z - 0.0) / 0.255;
      const hx = 0.215 * Math.sqrt(Math.max(0, 1 - hy * hy - hz * hz));
      if (y > 0.54 && y < 0.96 && ax > 0.17 && ax > hx + 0.01 && z > -0.2) return side(x, P.earR, P.earL);
      const h = (x / 0.215) ** 2 + hy * hy + hz * hz;
      if (y > 0.535 + 1.0 * x * x && h < 1.7) return P.head;
      return bodyPart(x, y, z, { tail: { z: -0.24, y0: 0.15, y1: 0.32, ax: 0.1 }, arm: { y0: 0.29, y1: 0.55, T0: 0.23, k: 0.5, Ty: 0.42 }, leg: 0.15 });
    },
    merge: { tail: "body" },
    swing: "snout", // 꼬리 대신 코를 흔듦
    pivot: { arm: [0.2, 0.48, 0.0], leg: 0.18, ear: [0.19, 0.76, -0.02], head: [0, 0.54, 0], tail: [0, 0.66, 0.24] },
    face: {
      eyes: [[-0.151, 0.729], [0.151, 0.729]], eyeR: [0.02, 0.022],
      nose: { type: "none" },
      mouth: { type: "none" },
      toes: [[0.07, 0.0], [0.13, 0.0]], toeH: 0.035,
    },
    move: { gait: 5, speed: 0.36, bob: 0.02, roll: 0.1, armSwing: 0.4, ear: 0.3, earBase: 0.0, earHappy: 0.35, earAx: [0, 1, 0], tail: 0.22, tailRate: 3.2, tailAx: [0, 0, 1], size: 1.1 },
    sound: "elephant",
  },

  /* ---------- 공룡: 등 뿔, 긴 꼬리 ---------- */
  dino: {
    name: "공룡", K: 900, CX: 512, OY: 966,
    part(x, y, z) {
      const ax = Math.abs(x);
      const h = ell(x, y, z, [0, 0.7, 0.0], [0.245, 0.228, 0.235]);
      if (y > 0.46 && h > 1.12 && ax < 0.135 && (y > 0.86 || (z < -0.19 && y > 0.62 && h > 1.25))) return P.spike;
      if (y > 0.4 && y < 0.64 && z < (y > 0.5 ? -0.25 : -0.215) && ax < 0.1) return P.spike; // 목·등 뿔
      if (y > 0.47 + 1.0 * x * x && h < 1.7) return P.head;
      // 꼬리: 몸 뒤로 나온 굵은 관 + 앞에서 보이는 오른쪽 끝
      const tTop = 0.42 + (z + 0.13) * 0.55; // 꼬리 윗면 (z 가 작을수록 낮음)
      if (z < -0.18 && y < 0.44 && y > 0.06) return y > tTop + 0.025 ? P.spike : P.tail;
      if (x > 0.205 && y < 0.27 && y > 0.07 && z < 0.02) return P.tail;
      return bodyPart(x, y, z, { arm: { y0: 0.29, y1: 0.48, T0: 0.175, k: 0.5, Ty: 0.38 }, leg: 0.12 });
    },
    merge: {},
    pivot: { arm: [0.15, 0.43, 0.0], leg: 0.14, ear: [0.2, 0.9, 0.0], head: [0, 0.48, 0], tail: [0, 0.25, -0.13] },
    face: {
      eyes: [[-0.131, 0.664], [0.131, 0.664]], eyeR: [0.03, 0.032],
      nose: { type: "dots", x: 0, y: 0.615, w: 0.012, h: 0.01, gap: 0.035 },
      mouth: { type: "smile", y: 0.57, w: 0.075, h: 0.028 },
      toes: [[0.09, 0.0], [0.15, 0.0]], toeH: 0.035,
    },
    move: { gait: 6.5, speed: 0.42, bob: 0.03, roll: 0.1, tail: 0.45, tailRate: 3, ear: 0, earBase: 0, earHappy: 0, size: 1.06 },
    sound: "dino",
  },
};
const ORDER = ["dog", "cat", "bear", "rabbit", "pig", "lion", "elephant", "dino"];
for (const id of ORDER) {
  const s = SPECIES[id];
  s.id = id;
  s.move = Object.assign({}, MOVE0, s.move);
}

/* =====================================================================
   인형 굽기 — 3D 모델 하나에서 (1) 정면 투영 UV (2) 색칠 도안 (3) 칠하기용 영역 지도 를 만듦
   - 모든 그림 좌표 = 정면에서 직교 투영한 좌표 (S×S 정사각형). 아이 캔버스 = 도안 = 텍스처.
   - 부위(머리·귀·몸·팔·다리·꼬리 + 종 특징: 주둥이/코·갈기·뿔)는 종마다 손으로 정한 간단한 규칙(species.js 의 part) 으로 나눔.
     같은 규칙으로 ① 도안의 부위 경계선 ② 가려진 면의 UV 고치기 ③ 움직임 가중치 를 모두 만듦.
   - 안 보이는 면 처리:
       뒷면 = 같은 (x,y) 를 그대로 씀 → 앞 그림이 거울처럼 비침 (얼굴 눈코입은 앞면만)
       다른 부위에 가려진 면(귀 밑 머리 옆, 팔 뒤 몸 옆, 꼬리) = 그 부위의 '가장 가까운 보이는 곳' 색
       옆면 늘어짐 = 그림 바깥으로 색 번지기(bleed) + 3D 에서 옆면일수록 흐린 밉맵으로 읽기
===================================================================== */
const S = 1024; // 도안·텍스처 크기 (종 설정의 CX·OY·K 는 이 크기 기준)
const DOG = SPECIES.dog; // 예전 이름 (시험 2)

/* ---------- 거리 변환 (Felzenszwalb) : 0 인 칸에서의 제곱 거리 ---------- */
function edt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt(src, w, h) {
  // src: Uint8Array (1 = 출발 칸) → Float32Array 거리
  const INF = 1e12, g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = src[i] ? 0 : INF;
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    edt1(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    edt1(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]);
  }
  return g;
}
/** 여러 출발점 BFS: seed(칸 → 1) 에서 가장 가까운 출발 칸 번호 (8방향, 근사) */
function nearestSeed(seed, w, h, allow) {
  const near = new Int32Array(w * h).fill(-1), q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  for (let i = 0; i < w * h; i++) if (seed[i]) { near[i] = i; q[qt++] = i; }
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (near[j] >= 0 || (allow && !allow[j])) continue;
      near[j] = near[i];
      q[qt++] = j;
    }
  }
  return near;
}

/* ---------- 부위 경계 다듬기: 반지름 r 안에서 가장 많은 부위로 (실루엣은 그대로) → 계단 모양 경계를 매끈하게 ---------- */
function smoothLabels(label, W, r) {
  const nL = PARTS.length, best = new Float32Array(W * W), out = label.slice();
  const tmp = new Float32Array(W * W), acc = new Float32Array(W * W);
  for (let L = 1; L < nL; L++) {
    let any = false;
    for (let i = 0; i < W * W; i++) if (label[i] === L) { any = true; break; }
    if (!any) continue;
    // 가로 상자 합
    for (let y = 0; y < W; y++) {
      let s = 0;
      const row = y * W;
      for (let x = -r; x < W; x++) {
        if (x + r < W && label[row + x + r] === L) s++;
        if (x - r - 1 >= 0 && label[row + x - r - 1] === L) s--;
        if (x >= 0) tmp[row + x] = s;
      }
    }
    // 세로 상자 합
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y < W; y++) {
        if (y + r < W) s += tmp[(y + r) * W + x];
        if (y - r - 1 >= 0) s -= tmp[(y - r - 1) * W + x];
        if (y >= 0) acc[y * W + x] = s;
      }
    }
    for (let i = 0; i < W * W; i++) if (label[i] && acc[i] > best[i]) { best[i] = acc[i]; out[i] = L; }
  }
  label.set(out);
}

/* ---------- 작은 부위 조각 없애기: 같은 부위로 이어진 덩어리가 minA 칸보다 작으면 둘레에 가장 많은 부위로 ----------
   (예: 공룡 꼬리 뿔 끝이 앞에서 몇 칸만 보임 → 칠하기 힘든 부스러기 영역이 생기지 않게) */
function dropSpecks(label, W, minA) {
  const seen = new Uint8Array(W * W), st = new Int32Array(W * W), fix = [];
  for (let s0 = 0; s0 < W * W; s0++) {
    if (!label[s0] || seen[s0]) continue;
    const L = label[s0];
    let sp = 0, n = 0;
    st[sp++] = s0; seen[s0] = 1;
    const cells = [], around = new Map();
    while (sp) {
      const i = st[--sp], x = i % W;
      n++;
      if (n <= minA) cells.push(i);
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= W * W) continue;
        const b = label[j];
        if (b === L) { if (!seen[j]) { seen[j] = 1; st[sp++] = j; } }
        else if (b) around.set(b, (around.get(b) || 0) + 1);
      }
    }
    if (n < minA && around.size) {
      let best = 0, bn = -1;
      for (const [b, c] of around) if (c > bn) { bn = c; best = b; }
      fix.push([cells, best]);
    }
  }
  for (const [cells, b] of fix) for (const i of cells) label[i] = b;
  return fix.length;
}

/* ---------- 실루엣의 아주 좁은 틈 메우기 (닫힘 연산, 반지름 r 칸) ----------
   (예: 고양이 턱 밑과 어깨 사이 몇 칸짜리 틈 → 도안에 선이 두 줄로 겹쳐 보임) 메운 칸은 가장 가까운 부위로 */
function closeGaps(label, W, r) {
  const fg = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) fg[i] = label[i] ? 1 : 0;
  const dFg = edt(fg, W, W);
  const outD = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) outD[i] = dFg[i] > r ? 1 : 0;
  const dOut = edt(outD, W, W);
  const add = new Uint8Array(W * W);
  let n = 0;
  for (let i = 0; i < W * W; i++) if (!fg[i] && dOut[i] > r + 0.5) { add[i] = 1; n++; }
  if (!n) return 0;
  const near = nearestSeed(fg, W, W, null);
  for (let i = 0; i < W * W; i++) if (add[i]) label[i] = label[near[i]];
  return n;
}

/* ---------- 얇은 띠 없애기 (부위별 열림 연산을 한 번에) ----------
   경계(다른 부위·바깥과 닿은 칸)에서 r 보다 먼 칸 = 속. 모든 칸을 '가장 가까운 속 칸'의 부위로 다시 정함
   → 폭 2r 보다 얇은 띠(예: 고양이 턱 밑 실 같은 띠)는 옆 부위로 흡수, 두꺼운 부위 경계는 그대로 */
function openLabels(label, W, r) {
  const edge = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) {
    const L = label[i];
    if (!L) continue;
    const x = i % W;
    if ((x > 0 && label[i - 1] !== L) || (x < W - 1 && label[i + 1] !== L) || (i >= W && label[i - W] !== L) || (i < W * W - W && label[i + W] !== L)) edge[i] = 1;
  }
  const d = edt(edge, W, W), core = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) core[i] = label[i] && d[i] > r ? 1 : 0;
  const near = nearestSeed(core, W, W, null), out = label.slice();
  for (let i = 0; i < W * W; i++) if (label[i] && near[i] >= 0) out[i] = label[near[i]];
  label.set(out);
}

/* ---------- 정면 직교 래스터: 칸마다 가장 앞(z 최대) 깊이 ---------- */
function rasterFront(pos, idx, spec, W) {
  const k = (spec.K * W) / S, cx = (spec.CX * W) / S, oy = (spec.OY * W) / S;
  const depth = new Float32Array(W * W).fill(-1e9);
  const n = idx.length / 3;
  for (let t = 0; t < n; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
    const x0 = cx + pos[a] * k, y0 = oy - pos[a + 1] * k, z0 = pos[a + 2];
    const x1 = cx + pos[b] * k, y1 = oy - pos[b + 1] * k, z1 = pos[b + 2];
    const x2 = cx + pos[c] * k, y2 = oy - pos[c + 1] * k, z2 = pos[c + 2];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-9) continue;
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(W - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let py = miny; py <= maxy; py++) {
      const sy = py + 0.5;
      for (let px = minx; px <= maxx; px++) {
        const sx = px + 0.5;
        const w0 = ((x1 - sx) * (y2 - sy) - (x2 - sx) * (y1 - sy)) / area;
        const w1 = ((x2 - sx) * (y0 - sy) - (x0 - sx) * (y2 - sy)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const zz = w0 * z0 + w1 * z1 + w2 * z2, i = py * W + px;
        if (zz > depth[i]) depth[i] = zz;
      }
    }
  }
  return depth;
}

/* ---------- 굽기 본체 ---------- */
/** opt.W: 도안 크기 (기본 1024. 3D 에만 쓰는 다른 종은 512 로 약 4배 빨리) */
function bake(model, spec = DOG, opt = {}) {
  const t0 = performance.now();
  const pos = model.POSITION, idx = model.index, nv = pos.length / 3;
  const W = opt.W || S, f = W / S;
  const K = spec.K * f, CX = spec.CX * f, OY = spec.OY * f;
  // 앞에서 안 보이는 부위 → 다른 부위 색 (예: 강아지 꼬리 → 몸)
  const mergeTo = PARTS.map((n, i) => (spec.merge && spec.merge[n] ? P[spec.merge[n]] : i));
  const depth = rasterFront(pos, idx, spec, W);
  const label = new Uint8Array(W * W);
  for (let py = 0; py < W; py++)
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      if (depth[i] < -1e8) continue;
      label[i] = mergeTo[spec.part((px + 0.5 - CX) / K, (OY - py - 0.5) / K, depth[i])];
    }
  smoothLabels(label, W, Math.max(2, Math.round((spec.smooth || 5) * f)));
  closeGaps(label, W, 5 * f);
  openLabels(label, W, 4.5 * f);
  const specks = dropSpecks(label, W, Math.round(1400 * f * f));
  // 경계: 바깥(실루엣) / 안쪽(부위 사이)
  const outB = new Uint8Array(W * W), inB = new Uint8Array(W * W);
  for (let y = 0; y < W - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const i = y * W + x, a = label[i];
      for (const j of [i + 1, i + W]) {
        const b = label[j];
        if (a === b) continue;
        if (!a || !b) { outB[a ? i : j] = 1; } else { inB[i] = 1; inB[j] = 1; }
      }
    }
  const dOut = edt(outB, W, W), dIn = edt(inB, W, W);
  // 선 굵기 (도안 칸 기준): 바깥 8, 안쪽 5.5 (반지름 4 / 2.75)
  const LW_OUT = 4.2 * f, LW_IN = 2.9 * f;
  const lineC = document.createElement("canvas");
  lineC.width = lineC.height = W;
  const lg = lineC.getContext("2d");
  const im = lg.createImageData(W, W);
  for (let i = 0; i < W * W; i++) {
    const a = Math.max(Math.min(1, Math.max(0, LW_OUT - dOut[i] + 0.5)), Math.min(1, Math.max(0, LW_IN - dIn[i] + 0.5)));
    if (a <= 0) continue;
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 34;
    im.data[i * 4 + 3] = Math.round(a * 255);
  }
  lg.putImageData(im, 0, 0);
  lg.save();
  lg.scale(f, f);
  drawFace(lg, spec, "sheet");
  lg.restore();
  // 선 지도 (칠하기 막힘)
  const la = lg.getImageData(0, 0, W, W).data;
  const line = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) line[i] = la[i * 4 + 3] > 110 ? 1 : 0;

  // 칠하기 영역: 선이 아닌 칸의 4방향 연결 덩어리 (실루엣 안만)
  const region = new Int32Array(W * W).fill(-1);
  const stack = new Int32Array(W * W);
  let nReg = 0;
  const regPart = [];
  for (let s = 0; s < W * W; s++) {
    if (region[s] >= 0 || line[s] || !label[s]) continue;
    let sp = 0;
    stack[sp++] = s;
    region[s] = nReg;
    const cnt = {};
    while (sp) {
      const i = stack[--sp], x = i % W;
      cnt[label[i]] = (cnt[label[i]] || 0) + 1;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W];
      for (const j of nb) {
        if (j < 0 || j >= W * W || region[j] >= 0 || line[j] || !label[j]) continue;
        region[j] = nReg;
        stack[sp++] = j;
      }
    }
    regPart.push(+Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]);
    nReg++;
  }
  // 아주 작은 영역(선 사이 틈 — 손가락으로 못 채움)은 따로 두지 않고 가까운 큰 영역에 붙임
  const regArea = new Int32Array(nReg);
  for (let i = 0; i < W * W; i++) if (region[i] >= 0) regArea[region[i]]++;
  const minReg = Math.round(500 * f * f);
  let tiny = 0;
  for (let r = 0; r < nReg; r++) if (regArea[r] < minReg) tiny++;
  // 선 칸(실루엣 안·선 위)도 가까운 영역에 붙여 채울 때 같이 칠함 → 3D 에 흰 이음매가 안 생김
  const seedR = new Uint8Array(W * W), allowR = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) { seedR[i] = region[i] >= 0 && regArea[region[i]] >= minReg ? 1 : 0; allowR[i] = region[i] >= 0 || line[i] || label[i] ? 1 : 0; }
  const nr = nearestSeed(seedR, W, W, allowR);
  const fillOf = new Int32Array(W * W).fill(-1);
  for (let i = 0; i < W * W; i++) if (nr[i] >= 0 && (label[i] || line[i])) fillOf[i] = region[nr[i]];
  // 영역별 칸 목록 (CSR)
  const cnt = new Int32Array(nReg + 1);
  for (let i = 0; i < W * W; i++) if (fillOf[i] >= 0) cnt[fillOf[i] + 1]++;
  for (let r = 0; r < nReg; r++) cnt[r + 1] += cnt[r];
  const list = new Int32Array(cnt[nReg]), fillPos = cnt.slice();
  for (let i = 0; i < W * W; i++) if (fillOf[i] >= 0) list[fillPos[fillOf[i]]++] = i;

  // 텍스처 번지기: 실루엣 밖 칸 → 가장 가까운 실루엣 안 칸 (실루엣 가장자리 2칸 안쪽에서 가져옴: 선 자국 피함)
  const inner = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) inner[i] = label[i] && dOut[i] > 2.5 * f ? 1 : 0;
  const bleed = nearestSeed(inner, W, W, null);

  // 부위별 '가장 가까운 보이는 칸' (반 크기, 선 피해서 4칸 안쪽)
  const H = W / 2, nearPart = {};
  for (let L = 1; L < PARTS.length; L++) {
    const sd = new Uint8Array(H * H);
    let any = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const i = y * 2 * W + x * 2;
      if (label[i] === L && dIn[i] > 5 * f && dOut[i] > 5 * f) { sd[y * H + x] = 1; any = 1; }
    }
    if (any) nearPart[L] = nearestSeed(sd, H, H, null);
  }

  // 정점마다: 부위, UV, 가중치
  const part = new Uint8Array(nv), uv = new Float32Array(nv * 2), fixed = new Uint8Array(nv);
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let L = spec.part(x, y, z);
    part[v] = L;
    L = mergeTo[L];
    let px = CX + x * K, py = OY - y * K;
    const ix = Math.min(W - 1, Math.max(0, px | 0)), iy = Math.min(W - 1, Math.max(0, py | 0));
    const vis = label[iy * W + ix];
    // 이 정점이 앞에서 보이는 그 부위인가? (같은 부위면 앞·뒤 모두 그대로 = 거울)
    if (vis !== L && nearPart[L]) {
      const hi = ((iy >> 1) * H + (ix >> 1)), n = nearPart[L][hi];
      if (n >= 0) { px = (n % H) * 2 + 1; py = ((n / H) | 0) * 2 + 1; fixed[v] = 1; }
    }
    uv[v * 2] = px / W;
    uv[v * 2 + 1] = 1 - py / W;
  }
  const weights = makeWeights(model, part, spec);
  // 부위별 보이는 범위 (모델 좌표) — 예시 그림이 부위 기준으로 그리게
  const box = {};
  for (let i = 0; i < W * W; i++) {
    const L = label[i];
    if (!L) continue;
    const x = ((i % W) + 0.5 - CX) / K, y = (OY - ((i / W) | 0) - 0.5) / K;
    const b = box[PARTS[L]] || (box[PARTS[L]] = { x0: 9, x1: -9, y0: 9, y1: -9, sx: 0, sy: 0, n: 0 });
    if (x < b.x0) b.x0 = x;
    if (x > b.x1) b.x1 = x;
    if (y < b.y0) b.y0 = y;
    if (y > b.y1) b.y1 = y;
    b.sx += x; b.sy += y; b.n++;
  }
  for (const k in box) { const b = box[k]; b.cx = b.sx / b.n; b.cy = b.sy / b.n; }
  return {
    S: W, f, spec, label, line, lineC, region, fillOf, regPart, nReg, regStart: cnt, regList: list, bleed, uv, part, fixed, weights, box,
    X: (x) => CX + x * K, Y: (y) => OY - y * K,
    ms: Math.round(performance.now() - t0),
    stats: { fixedVerts: fixed.reduce((a, b) => a + b, 0), regions: nReg - tiny, tiny, specks },
  };
}

/* ---------- 움직임 가중치: 부위 표시를 이웃 평균으로 부드럽게 (이음매 찢어짐 방지) ---------- */
function makeWeights(model, part, spec) {
  const pos = model.POSITION, idx = model.index, nv = pos.length / 3;
  const nb = Array.from({ length: nv }, () => []);
  for (let t = 0; t < idx.length; t += 3)
    for (const [a, b] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], idx[t]]]) { nb[a].push(b); nb[b].push(a); }
  // 채널: armR, armL, legR, legL, earR, earL, 머리 묶음(귀·주둥이·갈기·머리 뿔), 흔들기(꼬리 — 코끼리는 코)
  // 뿔(spike)은 목(머리 중심점) 위면 머리와 함께, 아래(등·꼬리)면 꼬리와 함께 움직임
  const neckY = spec.pivot.head[1];
  const swingPart = spec.swing ? P[spec.swing] : P.tail;
  const HEAD = [P.head, P.earR, P.earL, P.snout, P.mane];
  const inHead = (v) => HEAD.includes(part[v]) || (part[v] === P.spike && pos[v * 3 + 1] > neckY);
  const inSwing = (v) => part[v] === swingPart || (part[v] === P.spike && pos[v * 3 + 1] <= neckY);
  const ch = [[P.armR], [P.armL], [P.legR], [P.legL], [P.earR], [P.earL], inHead, inSwing];
  const out = ch.map((set) => {
    let w = new Float32Array(nv);
    for (let v = 0; v < nv; v++) w[v] = (typeof set === "function" ? set(v) : set.includes(part[v])) ? 1 : 0;
    for (let k = 0; k < 6; k++) {
      const n = new Float32Array(nv);
      for (let v = 0; v < nv; v++) {
        let s = w[v];
        for (const j of nb[v]) s += w[j];
        n[v] = s / (nb[v].length + 1);
      }
      w = n;
    }
    return w;
  });
  const A = new Float32Array(nv * 4), B = new Float32Array(nv * 4);
  for (let v = 0; v < nv; v++) for (let k = 0; k < 4; k++) { A[v * 4 + k] = out[k][v]; B[v * 4 + k] = out[k + 4][v]; }
  return { A, B };
}

/* ---------- 얼굴 (도안: 검은 선/칠, 3D: 얼굴 덧칠 텍스처) — 그림 좌표는 S=1024 기준 ---------- */
function drawFace(g, spec, mode) {
  const F = spec.face, X = (x) => spec.CX + x * spec.K, Y = (y) => spec.OY - y * spec.K, L = (l) => l * spec.K;
  const sheet = mode === "sheet";
  g.save();
  const ink = sheet ? "#222" : "#1d1714", soft = sheet ? ink : "#4a3631";
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.lineCap = g.lineJoin = "round";
  // 눈
  for (const [x, y] of F.eyes) {
    g.beginPath();
    g.ellipse(X(x), Y(y), L(F.eyeR[0]), L(F.eyeR[1]), 0, 0, Math.PI * 2);
    g.fill();
    if (!sheet) {
      g.fillStyle = "rgba(255,255,255,.9)";
      g.beginPath();
      g.arc(X(x) - L(F.eyeR[0]) * 0.35, Y(y) - L(F.eyeR[1]) * 0.4, L(F.eyeR[0]) * 0.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = ink;
    }
  }
  // 코: tri(둥근 역삼각형) · oval · pig(콧구멍 둘, 돼지) · dots(작은 콧구멍) · none
  const N = F.nose || { type: "none" };
  const nx = X(N.x || 0), ny = Y(N.y || 0), nw = L(N.w || 0) / 2, nh = L(N.h || 0) / 2;
  g.fillStyle = soft;
  if (N.type === "tri" || N.type === "oval") {
    g.beginPath();
    if (N.type === "tri") {
      g.moveTo(nx - nw, ny - nh * 0.7);
      g.quadraticCurveTo(nx, ny - nh * 1.35, nx + nw, ny - nh * 0.7);
      g.quadraticCurveTo(nx + nw * 0.9, ny + nh * 0.2, nx, ny + nh);
      g.quadraticCurveTo(nx - nw * 0.9, ny + nh * 0.2, nx - nw, ny - nh * 0.7);
    } else g.ellipse(nx, ny, nw, nh, 0, 0, Math.PI * 2);
    g.fill();
  } else if (N.type === "pig" || N.type === "dots") {
    if (!sheet) g.fillStyle = N.type === "pig" ? "#8a4f55" : "#4a3631";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(nx + (s * L(N.gap)) / 2, ny, nw, nh, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  // 입: w(ω, 코 밑 줄 포함) · smile(웃는 선) · none
  const M = F.mouth || { type: "none" };
  g.lineWidth = sheet ? 5.5 : 6;
  g.strokeStyle = soft;
  if (M.type === "w") {
    const my = Y(M.y), mw = L(M.w), mh = L(M.h), top = Y(M.top);
    g.beginPath();
    g.moveTo(nx, ny + nh);
    g.lineTo(nx, top + 2);
    g.moveTo(nx - mw, my - mh * 0.6);
    g.quadraticCurveTo(nx - mw * 0.5, my + mh * 1.2, nx, top);
    g.quadraticCurveTo(nx + mw * 0.5, my + mh * 1.2, nx + mw, my - mh * 0.6);
    g.stroke();
  } else if (M.type === "smile") {
    const mx = X(M.x || 0), my = Y(M.y), mw = L(M.w), mh = L(M.h);
    g.beginPath();
    g.moveTo(mx - mw, my - mh * 0.5);
    g.quadraticCurveTo(mx, my + mh * 1.5, mx + mw, my - mh * 0.5);
    g.stroke();
  }
  // 발가락 줄 (도안에만)
  if (sheet && F.toes) {
    g.lineWidth = 4.5;
    for (const s of [-1, 1])
      for (const [x, y] of F.toes) {
        g.beginPath();
        g.moveTo(X(s * x), Y(y + 0.004));
        g.lineTo(X(s * x), Y(y + F.toeH));
        g.stroke();
      }
  }
  g.restore();
}
/** 3D 얼굴 덧칠 텍스처 (같은 종이 같이 씀) */
function faceCanvas(spec = DOG) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  drawFace(c.getContext("2d"), spec, "3d");
  return c;
}

/* 아주 작은 GLB 읽기 (한 메시·한 프리미티브, 압축 없음) — GLTFLoader 를 들이지 않으려고 직접 읽음
   models/<종>.glb 는 lab/doll/pipeline/clean.js 가 만든 파일: POSITION, NORMAL, _AO(정점 그늘, 0~255) */
const CT = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
async function loadGLB(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("모델을 못 읽었어요: " + url);
  const buf = await r.arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("GLB 가 아니에요");
  const jl = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const binOff = 20 + jl + 8;
  const acc = (i) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView];
    const T = CT[a.componentType], n = a.count * NC[a.type];
    const s = binOff + (bv.byteOffset || 0) + (a.byteOffset || 0);
    return new T(buf.slice(s, s + n * T.BYTES_PER_ELEMENT));
  };
  const p = json.meshes[0].primitives[0];
  const out = { index: acc(p.indices), extras: json.meshes[0].extras || {} };
  for (const k in p.attributes) out[k] = acc(p.attributes[k]);
  return out;
}

  KP.DOLL = Object.assign(KP.DOLL || {}, { PARTS, P, SPECIES, ORDER, S, edt, nearestSeed, bake, makeWeights, drawFace, faceCanvas, loadGLB });
})();

;

/* ==== js/games/make/doll.js ==== */
/* =====================================================================
   🧸 3D 인형 친구 — 불러오기 · 칠하기(도안 위 채우기·크레파스·지우개) · 완성 그림 만들기
   - 미리 구운 도안: assets/doll/<종>.bin(정점 UV) · <종>-map.png(부위·칠하기 영역) · <종>-lines.png(도안 선)
     (tools/doll-bake.js 가 doll-bake.js 의 bake() 로 만듦). 못 읽으면 기기에서 직접 굽기(느리지만 같은 결과)
   - 모든 그림 좌표 = 정면 직교 투영 (S×S). 아이 그림판 = 도안 = 3D 텍스처
   - 저장(동물원): KP.db "art" {kind:"zoo", tid:"doll", species, img(3D 텍스처 JPEG), thumb(정면 그림 PNG, 2D·카드용)}
===================================================================== */
"use strict";
(function () {
  const D = (KP.DOLL = KP.DOLL || {});
  const BASE = "assets/doll/";
  const CLAY = (D.CLAY = "#f6f1e8"); // 칠하지 않은 곳 = 흰 점토
  // 이름(종 설정)·울음·움직임(2D 동물원·누르기 말)
  const INFO = {
    dog: { cry: "멍멍!" }, cat: { cry: "야옹!" }, bear: { cry: "으르렁!" }, rabbit: { cry: "깡충깡충!", move: "hop" },
    pig: { cry: "꿀꿀!" }, lion: { cry: "어흥!" }, elephant: { cry: "뿌우우!" }, dino: { cry: "크아앙!" },
  };
  D.ok = (sp) => typeof sp === "string" && !!INFO[sp] && !!(D.SPECIES && D.SPECIES[sp]);
  /** 동물원용 정보 (zoo.js 의 도안 T 와 같은 모양) */
  D.tOf = (sp) => ({ name: D.SPECIES[sp].name, cry: INFO[sp].cry, move: INFO[sp].move || "walk", doll: true });
  D.thumbUrl = (sp) => BASE + "thumbs/" + sp + ".png";

  const hexRGB = (h) => {
    const n = parseInt(String(h).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const cv = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h || w;
    return c;
  };
  const loadImg = (src) =>
    new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("그림을 못 읽었어요: " + src));
      im.src = src;
    });

  /* ---------------- 미리 구운 파일: 만들기(도구용) · 읽기 ---------------- */
  /** 영역·부위 지도 검사값 (읽은 PNG 가 만든 것과 같은지 확인 — 색 관리 등으로 값이 바뀌면 직접 굽기로) */
  function sumOf(label, fillOf, inner) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < label.length; i += 7) h = Math.imul(h ^ (label[i] * 131 + (fillOf[i] + 1) * 7 + inner[i]), 16777619) >>> 0;
    return h;
  }
  function innerOf(B) {
    // 번지기 출발 칸: 실루엣 안 + 가장자리에서 2.5칸 넘게 안쪽 (bake 와 같은 규칙)
    const W = B.S, out = new Uint8Array(W * W);
    for (let y = 0; y < W - 1; y++)
      for (let x = 0; x < W - 1; x++) {
        const i = y * W + x, a = B.label[i];
        for (const j of [i + 1, i + W]) {
          const b = B.label[j];
          if (a !== b && (!a || !b)) out[a ? i : j] = 1;
        }
      }
    const d = D.edt(out, W, W), inner = new Uint8Array(W * W);
    for (let i = 0; i < W * W; i++) inner[i] = B.label[i] && d[i] > 2.5 * B.f ? 1 : 0;
    return inner;
  }
  /** 구운 결과 → 파일 3개 (bin: ArrayBuffer, map·lines: 캔버스) — tools/doll-bake.js 가 씀 */
  D.encode = function (B, model) {
    const W = B.S, inner = B.inner || innerOf(B);
    const nv = model.POSITION.length / 3;
    const mapC = cv(W), g = mapC.getContext("2d");
    const im = g.createImageData(W, W), d = im.data;
    if (B.nReg > 32766) throw new Error("영역이 너무 많아요");
    for (let i = 0; i < W * W; i++) {
      const v = B.fillOf[i] + 1;
      d[i * 4] = B.label[i];
      d[i * 4 + 1] = v & 255;
      d[i * 4 + 2] = (inner[i] << 7) | (v >> 8);
      d[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const meta = { v: 1, S: W, nReg: B.nReg, regPart: B.regPart, nv, box: B.box, sum: sumOf(B.label, B.fillOf, inner), stats: B.stats };
    const js = new TextEncoder().encode(JSON.stringify(meta));
    const head = 8 + js.length, pad = (4 - (head % 4)) % 4;
    const buf = new ArrayBuffer(head + pad + nv * 4);
    const dv = new DataView(buf);
    dv.setUint32(0, 0x3144504b, true); // "KPD1"
    dv.setUint32(4, js.length, true);
    new Uint8Array(buf, 8, js.length).set(js);
    const uv = new Uint16Array(buf, head + pad, nv * 2);
    for (let i = 0; i < nv * 2; i++) uv[i] = Math.round(Math.max(0, Math.min(1, B.uv[i])) * 65535);
    return { bin: buf, mapC, linesC: B.lineC, meta };
  };
  async function loadPre(sp, model) {
    const spec = D.SPECIES[sp];
    const [buf, mapIm, lineIm] = await Promise.all([
      fetch(BASE + sp + ".bin").then((r) => {
        if (!r.ok) throw new Error("bin " + r.status);
        return r.arrayBuffer();
      }),
      loadImg(BASE + sp + "-map.png"),
      loadImg(BASE + sp + "-lines.png"),
    ]);
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x3144504b) throw new Error("형식이 달라요");
    const jl = dv.getUint32(4, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
    const nv = model.POSITION.length / 3;
    if (meta.nv !== nv) throw new Error("모델과 도안이 맞지 않아요");
    const W = meta.S, head = 8 + jl, pad = (4 - (head % 4)) % 4;
    const uq = new Uint16Array(buf, head + pad, nv * 2), uv = new Float32Array(nv * 2);
    for (let i = 0; i < nv * 2; i++) uv[i] = uq[i] / 65535;
    const mc = cv(W), mg = mc.getContext("2d", { willReadFrequently: true });
    mg.drawImage(mapIm, 0, 0);
    const d = mg.getImageData(0, 0, W, W).data;
    const label = new Uint8Array(W * W), fillOf = new Int32Array(W * W), inner = new Uint8Array(W * W);
    for (let i = 0; i < W * W; i++) {
      label[i] = d[i * 4];
      fillOf[i] = (d[i * 4 + 1] | ((d[i * 4 + 2] & 127) << 8)) - 1;
      inner[i] = d[i * 4 + 2] >> 7;
    }
    if (sumOf(label, fillOf, inner) !== meta.sum) throw new Error("도안 지도 값이 달라요");
    const lineC = cv(W);
    lineC.getContext("2d").drawImage(lineIm, 0, 0);
    // 영역별 칸 목록 (CSR)
    const nReg = meta.nReg, cnt = new Int32Array(nReg + 1);
    for (let i = 0; i < W * W; i++) if (fillOf[i] >= 0) cnt[fillOf[i] + 1]++;
    for (let r = 0; r < nReg; r++) cnt[r + 1] += cnt[r];
    const list = new Int32Array(cnt[nReg]), at = cnt.slice();
    for (let i = 0; i < W * W; i++) if (fillOf[i] >= 0) list[at[fillOf[i]]++] = i;
    // 정점 부위·움직임 가중치 (빠름 — 굽기와 같은 규칙)
    const pos = model.POSITION, part = new Uint8Array(nv);
    for (let v = 0; v < nv; v++) part[v] = spec.part(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    const f = W / 1024, K = spec.K * f, CX = spec.CX * f, OY = spec.OY * f;
    return {
      S: W, f, spec, label, lineC, fillOf, regPart: meta.regPart, nReg, regStart: cnt, regList: list, inner, uv, part,
      weights: D.makeWeights(model, part, spec), box: meta.box || {}, X: (x) => CX + x * K, Y: (y) => OY - y * K, pre: true,
    };
  }
  const cache = {};
  /** 종 하나 준비: {model, B} (한 번만 — 같은 종은 같이 씀) */
  D.load = function (sp) {
    if (!D.ok(sp)) return Promise.reject(new Error("모르는 인형: " + sp));
    if (!cache[sp])
      cache[sp] = (async () => {
        const model = await D.loadGLB(BASE + sp + ".glb");
        let B;
        try {
          B = await loadPre(sp, model);
        } catch (e) {
          // 미리 구운 파일을 못 읽으면 기기에서 직접 (저가 기기 수 초)
          console.warn("인형 도안 직접 굽기:", sp, e && e.message);
          B = D.bake(model, D.SPECIES[sp], { W: 1024 });
          B.inner = innerOf(B);
        }
        return { model, B };
      })().catch((e) => {
        delete cache[sp];
        throw e;
      });
    return cache[sp];
  };
  /** 실루엣 밖 칸 → 가장 가까운 안쪽 칸 (3D 텍스처 번지기, 종마다 한 번) */
  D.bleedOf = (B) => B.bleed || (B.bleed = D.nearestSeed(B.inner, B.S, B.S, null));
  /** 실루엣(도안 선 포함) 가리개 — 크레파스가 동물 밖으로 안 나가게, 완성 그림 오려 내기 */
  function maskOf(B) {
    if (B._mask) return B._mask;
    const W = B.S, c = cv(W), g = c.getContext("2d");
    const la = B.lineC.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, W).data;
    const im = g.createImageData(W, W), d = im.data;
    let x0 = W, y0 = W, x1 = 0, y1 = 0;
    for (let i = 0; i < W * W; i++) {
      const a = B.label[i] ? 255 : la[i * 4 + 3];
      if (!a) continue;
      d[i * 4 + 3] = a;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    g.putImageData(im, 0, 0);
    return (B._mask = { c, box: [x0, y0, x1 + 1, y1 + 1] });
  }
  /** 얼굴(눈·코·입) 3D 덧칠 그림 — size 로 줄여서 (그래픽 메모리) */
  D.faceCanvas = function (spec, size) {
    const c = cv(size);
    const g = c.getContext("2d");
    g.scale(size / 1024, size / 1024);
    D.drawFace(g, spec, "3d");
    return c;
  };

  /* =================================================================
     칠하기 — 층: [채우기(불투명, 흰 점토 바탕)] → [크레파스(투명)] → [도안 선(맨 위)]
     좌표: 모든 층이 도안 크기 S×S = 3D 텍스처 좌표
  ================================================================= */
  const patCache = new Map();
  /** 크레파스 무늬: 색 + 칸마다 다른 진하기 + 작은 구멍 (종이 결) */
  function crayonPattern(g, col) {
    if (!patCache.has(col)) {
      const c = cv(64), x = c.getContext("2d"), im = x.createImageData(64, 64), [r, gg, b] = hexRGB(col);
      let s = 12345;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 64 * 64; i++) {
        const y = (i / 64) | 0, xx = i % 64;
        const streak = 0.5 + 0.5 * Math.sin(xx * 0.9 + Math.sin(y * 0.7) * 2 + y * 0.2);
        const a = rnd() < 0.07 ? 0 : 0.62 + 0.38 * (0.6 * rnd() + 0.4 * streak);
        im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = Math.round(a * 255);
      }
      x.putImageData(im, 0, 0);
      patCache.set(col, c);
    }
    return g.createPattern(patCache.get(col), "repeat");
  }

  D.createPainter = function (host, B) {
    const S = B.S;
    const wrap = document.createElement("div");
    wrap.className = "dollPaper";
    host.appendChild(wrap);
    const mk = (cls) => {
      const c = cv(S);
      c.className = cls;
      wrap.appendChild(c);
      return c;
    };
    const fillC = mk("lyr"), crayC = mk("lyr"), lineC = mk("lyr");
    const fg = fillC.getContext("2d", { willReadFrequently: true }), cg = crayC.getContext("2d", { willReadFrequently: true });
    lineC.getContext("2d").drawImage(B.lineC, 0, 0);
    const mask = maskOf(B);
    let fillImg = null, fill32 = null;
    const clayRGB = hexRGB(CLAY), clay32 = ((255 << 24) | (clayRGB[2] << 16) | (clayRGB[1] << 8) | clayRGB[0]) >>> 0; // Uint32Array 값과 비교하려면 양수로
    const st = { tool: "brush", color: "#ff5b6e", size: 30, onChange: null, onStroke: null };
    const changed = () => st.onChange && st.onChange();
    const reread = () => {
      fillImg = fg.getImageData(0, 0, S, S);
      fill32 = new Uint32Array(fillImg.data.buffer);
    };
    /** 동물 밖은 종이색(흰색)으로 — 그림판에 베이지 네모가 보이지 않게 (bx..: 그 부분만) */
    function paperOut(bx = 0, by = 0, bw = S, bh = S) {
      fg.save();
      // destination-in 은 그린 범위 밖을 전부 지우므로, 그 부분만 잘라서(clip) 적용
      fg.beginPath();
      fg.rect(bx, by, bw, bh);
      fg.clip();
      fg.globalCompositeOperation = "destination-in";
      fg.drawImage(mask.c, bx, by, bw, bh, bx, by, bw, bh);
      fg.globalCompositeOperation = "destination-over";
      fg.fillStyle = "#ffffff";
      fg.fillRect(bx, by, bw, bh);
      fg.restore();
    }
    function reset() {
      fg.fillStyle = CLAY;
      fg.fillRect(0, 0, S, S);
      paperOut();
      reread();
      cg.clearRect(0, 0, S, S);
    }
    /* ----- 되돌리기: 두 층을 통째로 복사 (최대 3번 — 그림 한 장 4MB 라 기기 메모리 아낌) ----- */
    const undo = [];
    function save() {
      const a = cv(S), b = cv(S);
      a.getContext("2d").drawImage(fillC, 0, 0);
      b.getContext("2d").drawImage(crayC, 0, 0);
      undo.push([a, b]);
      while (undo.length > 3) undo.shift();
    }
    function back() {
      const u = undo.pop();
      if (!u) return false;
      fg.drawImage(u[0], 0, 0);
      cg.clearRect(0, 0, S, S);
      cg.drawImage(u[1], 0, 0);
      reread();
      changed();
      return true;
    }
    /* ----- 채우기: 누른 칸의 영역(선 칸 포함)을 한 번에 — 선 위·살짝 밖을 눌러도 가까운 영역 ----- */
    function regionAt(px, py) {
      const at = (x, y) => {
        x = x | 0;
        y = y | 0;
        return x < 0 || y < 0 || x >= S || y >= S ? -1 : B.fillOf[y * S + x];
      };
      let r = at(px, py);
      for (const rad of [10, 20, 32, 46]) {
        if (r >= 0) break;
        for (let k = 0; k < 12 && r < 0; k++) r = at(px + Math.cos((k / 12) * 6.283) * rad * B.f, py + Math.sin((k / 12) * 6.283) * rad * B.f);
      }
      return r;
    }
    function fillRegion(r, col) {
      const [R, G, Bb] = hexRGB(col), v = (255 << 24) | (Bb << 16) | (G << 8) | R;
      // 크레파스로 그 영역에 그린 것도 덮음 (붓기는 그 부위를 새로 칠함)
      let x0 = S, y0 = S, x1 = 0, y1 = 0;
      for (let k = B.regStart[r]; k < B.regStart[r + 1]; k++) {
        const i = B.regList[k];
        fill32[i] = v;
        const x = i % S, y = (i / S) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      fg.putImageData(fillImg, 0, 0);
      if (x1 >= x0) {
        const w = x1 - x0 + 1, h = y1 - y0 + 1, cd = cg.getImageData(x0, y0, w, h), c32 = new Uint32Array(cd.data.buffer);
        let any = false;
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) if (c32[y * w + x] && B.fillOf[(y0 + y) * S + x0 + x] === r) { c32[y * w + x] = 0; any = true; }
        if (any) cg.putImageData(cd, x0, y0);
      }
    }
    function fillAt(px, py, col) {
      const r = regionAt(px, py);
      if (r < 0) return false;
      save();
      fillRegion(r, col);
      changed();
      return true;
    }
    /* ----- 크레파스 / 지우개 (동물 밖으로는 안 나감) ----- */
    function strokeSeg(pts, col, size, erase) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of pts) {
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      }
      const pad = size * (erase ? 1 : 0.6) + 2;
      const bx = Math.max(0, Math.floor(x0 - pad)), by = Math.max(0, Math.floor(y0 - pad)), bw = Math.min(S, Math.ceil(x1 + pad)) - bx, bh = Math.min(S, Math.ceil(y1 + pad)) - by;
      if (bw <= 0 || bh <= 0) return;
      for (const g of erase ? [cg, fg] : [cg]) {
        g.save();
        g.lineCap = g.lineJoin = "round";
        g.lineWidth = erase ? size * 1.6 : size;
        if (erase && g === cg) g.globalCompositeOperation = "destination-out";
        g.strokeStyle = erase ? (g === cg ? "#000" : CLAY) : crayonPattern(g, col);
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        if (pts.length === 1) g.lineTo(pts[0][0] + 0.1, pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.stroke();
        g.restore();
      }
      if (!erase) {
        // 그은 곳 둘레만 동물 모양으로 오려 냄
        cg.save();
        cg.beginPath(); // destination-in 이 그 둘레 밖의 이전 획까지 지우지 않게 범위를 잘라 둠
        cg.rect(bx, by, bw, bh);
        cg.clip();
        cg.globalCompositeOperation = "destination-in";
        cg.drawImage(mask.c, bx, by, bw, bh, bx, by, bw, bh);
        cg.restore();
      } else paperOut(bx, by, bw, bh); // 지우개가 동물 밖에 점토색을 남기지 않게
    }
    let cur = null,
      fillPid = null;
    const toPx = (e) => {
      const r = wrap.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S];
    };
    wrap.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (cur || fillPid !== null) return; // 다른 손가락·손바닥은 무시
      const p = toPx(e);
      if (st.tool === "fill") {
        fillPid = e.pointerId; // 이 손가락을 뗄 때까지 다른 손가락의 채우기는 무시
        try {
          wrap.setPointerCapture(e.pointerId); // 그림판 밖에서 떼도 끝났다는 소식을 받게
        } catch (_) {}
        const ok = fillAt(p[0], p[1], st.color);
        if (st.onStroke) st.onStroke(ok ? "fill" : "miss", e);
        return;
      }
      try {
        wrap.setPointerCapture(e.pointerId);
      } catch (_) {}
      save();
      cur = { id: e.pointerId, last: p };
      strokeSeg([p], st.color, st.size, st.tool === "erase");
      if (st.onStroke) st.onStroke("down", e);
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!cur || e.pointerId !== cur.id) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      const pts = [cur.last];
      for (const ev of evs.length ? evs : [e]) pts.push(toPx(ev));
      strokeSeg(pts, st.color, st.size, st.tool === "erase");
      cur.last = pts[pts.length - 1];
    });
    const end = (e) => {
      if (e.pointerId === fillPid) fillPid = null;
      if (!cur || e.pointerId !== cur.id) return;
      cur = null;
      if (st.tool === "erase") reread(); // 지운 채우기 층을 다시 읽어 둠
      changed();
    };
    wrap.addEventListener("pointerup", end);
    wrap.addEventListener("pointercancel", end);
    wrap.addEventListener("lostpointercapture", end);

    /* ----- 3D 텍스처: 채우기 + 크레파스, 실루엣 밖은 가까운 색으로 번지기 ----- */
    function compose(size = S) {
      const c = cv(S), g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(fillC, 0, 0);
      g.drawImage(crayC, 0, 0);
      const im = g.getImageData(0, 0, S, S), d = new Uint32Array(im.data.buffer), lab = B.label, bl = D.bleedOf(B);
      for (let i = 0; i < S * S; i++) if (!lab[i] && bl[i] >= 0) d[i] = d[bl[i]];
      g.putImageData(im, 0, 0);
      if (size === S) return c;
      const o = cv(size), og = o.getContext("2d");
      og.imageSmoothingQuality = "high";
      og.drawImage(c, 0, 0, size, size);
      return o;
    }
    /** 보이는 그대로(도안 선 포함) 동물 모양만 오려 낸 정면 그림 (2D 동물원·카드) — 가장 긴 변 size */
    function cutout(size) {
      const [x0, y0, x1, y1] = mask.box, w = x1 - x0, h = y1 - y0, k = size / Math.max(w, h);
      const c = cv(S), g = c.getContext("2d");
      g.drawImage(fillC, 0, 0);
      g.drawImage(crayC, 0, 0);
      g.drawImage(lineC, 0, 0);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(mask.c, 0, 0);
      const o = cv(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), og = o.getContext("2d");
      og.imageSmoothingQuality = "high";
      og.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
      return o;
    }
    /** 아무것도 안 칠했는지 (표본 검사) */
    function isEmpty() {
      const cd = cg.getImageData(0, 0, S, S).data;
      for (let i = 3; i < cd.length; i += 4 * 97) if (cd[i]) return false;
      for (let i = 0; i < fill32.length; i += 89) if (fill32[i] !== clay32 && B.label[i]) return false;
      return true;
    }
    /** 아직 흰 점토인 큰 영역 수 ('다 칠했다' 알림용) */
    function blank() {
      let n = 0;
      for (let r = 0; r < B.nReg; r++) {
        const a = B.regStart[r], b = B.regStart[r + 1];
        if (b - a < 1500 * B.f * B.f) continue; // 아주 작은 영역은 빼고
        const mid = B.regList[a + ((b - a) >> 1)];
        if (fill32[mid] !== clay32) continue;
        // 크레파스로만 칠한 칸도 칠한 것으로 (가운데 둘레 몇 곳의 크레파스 층 확인)
        const cd = cg.getImageData(mid % S, (mid / S) | 0, 1, 1).data;
        if (!cd[3]) n++;
      }
      return n;
    }
    /** '다 칠했다'·열쇠 별 판정에 쓰는 큰 영역 수 (blank() 와 같은 기준) */
    function bigRegions() {
      let n = 0;
      for (let r = 0; r < B.nReg; r++) if (B.regStart[r + 1] - B.regStart[r] >= 1500 * B.f * B.f) n++;
      return n;
    }
    /** 마법 색칠: 부위마다 다른 색 */
    function magic(colors) {
      save();
      const byPart = {};
      let k = 0;
      for (let r = 0; r < B.nReg; r++) {
        if (B.regStart[r] === B.regStart[r + 1]) continue;
        const p = B.regPart[r];
        if (!(p in byPart)) byPart[p] = colors[k++ % colors.length];
        fillRegion(r, byPart[p]);
      }
      cg.clearRect(0, 0, S, S);
      changed();
    }
    function clear() {
      save();
      reset();
      changed();
    }
    /** 칠하던 그림 보관/불러오기 (PNG dataURL 두 장) */
    function layers() {
      return { fill: fillC.toDataURL("image/png"), cray: crayC.toDataURL("image/png") };
    }
    async function setLayers(fill, cray) {
      const [a, b] = await Promise.all([fill ? loadImg(fill).catch(() => null) : null, cray ? loadImg(cray).catch(() => null) : null]);
      reset();
      if (a) fg.drawImage(a, 0, 0, S, S);
      if (b) cg.drawImage(b, 0, 0, S, S);
      reread();
    }
    reset();
    return {
      st, wrap, B, reset, compose, cutout, isEmpty, blank, bigRegions, magic, clear, back, layers, setLayers, box: mask.box,
      canUndo: () => undo.length > 0,
      destroy() {
        undo.length = 0;
        wrap.remove();
        for (const c of [fillC, crayC, lineC]) c.width = c.height = 1; // 메모리 바로 돌려줌 (iPad)
      },
    };
  };
})();

;

/* ==== js/games/make/draw.js ==== */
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
          const ok2 = await ctx.win({ msg: "내 작품에 저장했어요!" });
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
        KP.toast("저장하지 못했어요. 저장공간을 확인해 주세요");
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
            KP.toast("저장공간이 모자라 이어 그리기를 열지 못했어요. 그리던 그림은 그대로 있어요");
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

;

/* ==== js/games/make/face.js ==== */
/* 얼굴 꾸미기 — 점토 화장대 거울 앞에서 얼굴색·머리·눈·눈썹·코·입·모자·안경을 골라 꾸미기
   - 무대: 점토 화장대 그림(assets/play-clay/face/bg.jpg)을 잘라 둥근 거울이 크게 보이게, 얼굴은 거울 속에 비침
   - 모든 부위를 SVG 로 직접 그림 + 점토 느낌(부드러운 음영 그라디언트·하이라이트·약한 결·바닥 그림자) — 필터 없이(저가 기기)
     보기 단추에는 '그 부위를 바꾼 얼굴'이 같은 점토 모양으로 미리 보임
   - 부위마다 다른 반응: 코 에취(돼지 코는 꿀꿀) · 볼 빨개지며 수줍 · 눈·눈썹·안경 윙크 · 입 노래/깔깔 · 머리·모자 들썩 · 귀 쫑긋 · 옷 간지럼
   - 🎲 랜덤(새 얼굴), 📸 사진 찍기 → 내 작품(kind "face", 부위 설정 cfg 도 함께) + 친구 앨범에 폴라로이드로 걸림
   - 친구 앨범: 꾸민 얼굴 여러 명(부위 설정째 저장 → 다시 꺼내 고치기), 가족 칸(아빠·엄마·나·아기·할머니·할아버지 — 그림 표시), 가족 사진
   저장(KP.store — 백업·복원 okKey 규칙 "face:..." 에 맞음):
     face:cfg      지금 꾸미는 얼굴 {skin,hair,hairC,eyes,brows,nose,mouth,hat,glasses,shirt}
     face:cur      지금 고치는 앨범 친구 id (없으면 null = 새 얼굴) · face:who 새 얼굴을 찍으면 걸 가족 칸(선택)
     face:friends  [{id, who, t, cfg}] 최대 MAXF 명 (꽉 차면 가족 칸이 아닌 가장 오래된 친구부터 내려감)
     사진(JPEG)은 KP.db "art" {id, kind:"face", img, t, date, cfg, fid, who} — 예전 사진(cfg 없음)도 그대로 보임 */
"use strict";
KP.game({
  id: "face",
  icon: "🤡",
  name: "얼굴 꾸미기",
  cat: "make",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const BG = "assets/play-clay/face/bg.jpg";
    // 배경 그림(1344×752)의 거울: 가운데·안쪽 반지름·전구까지 바깥 반지름 (그림 픽셀)
    const IW = 1344, IH = 752, MX = 673, MY0 = 269, MR = 205, MRO = 236;
    KP.css("face", `
      .fc{flex:1;min-height:0;position:relative;display:grid;gap:12px;padding:0 14px 12px;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"face panel"}
      .fc-stage{grid-area:face;min-height:0;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);
        background:#f1c8c0 url("${BG}") no-repeat;background-size:cover;background-position:50% 30%}
      .fc-mirror{position:absolute;left:0;top:0;border-radius:50%;overflow:hidden;touch-action:none;
        background:radial-gradient(circle at 44% 34%,#fffdf8 0,#fbefe6 46%,#f1d9cc 100%);box-shadow:inset 0 0 0 3px rgba(190,120,110,.35)}
      .fc-mirror svg{position:absolute;inset:0;width:100%;height:100%;display:block}
      .fc-glass{position:absolute;inset:0;border-radius:50%;pointer-events:none;
        background:linear-gradient(128deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.26) 28%,rgba(255,255,255,0) 35%,rgba(255,255,255,0) 70%,rgba(255,255,255,.14) 74%,rgba(255,255,255,0) 78%);
        box-shadow:inset 0 0 18px 4px rgba(150,80,70,.22)}
      .fc-mirror .bounce{animation:fcBounce .7s cubic-bezier(.3,1.6,.5,1)}
      @keyframes fcBounce{30%{transform:translateY(-5%) scale(1.04)}60%{transform:scale(.97,1.03)}}
      .fc-mirror g{transform-box:fill-box;transform-origin:center}
      .fc-mirror g.eyes{transition:transform .08s}
      .fc-mirror g.eyes.blink{transform:scaleY(.12)}
      .fc-mirror g.hat,.fc-mirror g.hairF{transform-origin:50% 100%}
      .fc-mirror g.hop{animation:fcHop .65s cubic-bezier(.3,1.5,.5,1)}
      @keyframes fcHop{35%{transform:translateY(-16%) rotate(-7deg)}62%{transform:translateY(2%) rotate(3deg) scale(1.04,.96)}}
      .fc-mirror g.squish{animation:fcSquish .6s ease-out}
      @keyframes fcSquish{30%{transform:scale(1.06,.9)}60%{transform:scale(.97,1.05)}}
      .fc-mirror g.ear{transform-origin:50% 60%}
      .fc-mirror g.perk{animation:fcPerk .8s ease-out}
      @keyframes fcPerk{25%{transform:scale(1.35) rotate(var(--r,8deg))}50%{transform:scale(1.15) rotate(calc(var(--r,8deg) * -1))}75%{transform:scale(1.25)}}
      .fc-mirror g.all{transform-origin:50% 60%}
      .fc-mirror g.all.sneeze{animation:fcSneeze .55s cubic-bezier(.2,1.4,.4,1)}
      @keyframes fcSneeze{0%{transform:scale(.97) translateY(1%)}30%{transform:scale(1.07) translateY(-3%)}60%{transform:scale(.99)}}
      .fc-mirror g.all.shy{animation:fcShy 1.3s ease-in-out}
      @keyframes fcShy{20%{transform:rotate(-5deg) translateY(1%)}45%{transform:rotate(4deg)}70%{transform:rotate(-3deg)}}
      .fc-mirror g.all.tickle{animation:fcTickle .7s linear}
      @keyframes fcTickle{15%,45%,75%{transform:rotate(-3deg)}30%,60%,90%{transform:rotate(3deg)}}
      .fc-mirror g.all.sing{animation:fcSing .3s ease-in-out}
      @keyframes fcSing{50%{transform:translateY(-1.5%) rotate(2deg)}}
      .fc-mirror g.cheeks{transition:opacity .25s}
      .fc-mirror g.cheeks.hot{opacity:1!important}
      .fc-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:6}
      .fc-flash.on{animation:fcFlash .5s ease-out}
      @keyframes fcFlash{from{opacity:1}to{opacity:0}}
      /* 표정 주문 카드 (2026-11-09 2라운드): 오른쪽 위 — 표정 그림 + 바꿀 부위 그림 2개(레시피) */
      .fc-order{position:absolute;right:8px;top:8px;z-index:5;display:flex;align-items:center;gap:4px;padding:4px 8px 4px 6px;min-height:64px;border-radius:22px;background:rgba(255,250,244,.94);box-shadow:0 4px 0 rgba(120,70,60,.18)}
      .fc-order .em{font-size:clamp(36px,6vmin,48px);line-height:1}
      .fc-order .pl{font-size:20px;color:#b48a6a}
      .fc-order svg{width:clamp(40px,6.4vmin,54px);height:clamp(40px,6.4vmin,54px);background:#fff;border-radius:12px;box-shadow:inset 0 0 0 2px #f1dccb}
      .fc-order.done{animation:popBig .6s}
      .fc-order.done::after{content:"✓";position:absolute;right:-6px;top:-8px;width:28px;height:28px;border-radius:50%;background:#3ccf6e;color:#fff;font-size:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.2)}
      .fc-badge{position:absolute;left:10px;top:10px;z-index:5;width:clamp(52px,9vmin,72px);height:clamp(52px,9vmin,72px);border-radius:50%;background:rgba(255,250,244,.92);box-shadow:0 4px 0 rgba(120,70,60,.18);display:none;align-items:center;justify-content:center;font-size:clamp(30px,5.4vmin,44px)}
      .fc-badge.on{display:flex;animation:popIn .35s backwards}
      .fc-note{font-size:clamp(26px,4.4vmin,40px)}
      .fc-panel{grid-area:panel;min-height:0;display:flex;flex-direction:column;gap:10px}
      .fc-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;flex:0 0 auto}
      .fc-tab{height:clamp(54px,8vh,68px);border-radius:18px;background:rgba(255,255,255,.75);font-size:clamp(28px,4.4vh,38px);display:flex;align-items:center;justify-content:center;border-bottom:5px solid transparent;transition:transform .12s}
      .fc-tab.sel{background:#fff;border-bottom-color:var(--cat);box-shadow:var(--shadow);transform:translateY(-2px)}
      .fc-tab.hc{display:none}
      .fc-opts{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px;background:rgba(255,236,228,.6);border-radius:22px;padding:8px}
      .fc-opt{background:radial-gradient(circle at 45% 35%,#fffdf9,#f7e9e1);border-radius:16px;box-shadow:0 4px 0 rgba(140,80,70,.14);display:flex;align-items:center;justify-content:center;padding:2px;min-height:0;overflow:hidden;animation:itemIn .3s backwards;animation-delay:calc(var(--i) * 25ms)}
      .fc-opt svg{width:100%;height:100%;max-height:100%}
      .fc-opt.sel{box-shadow:0 0 0 4px var(--sun),0 4px 0 #d9a000;background:#fff8dc}
      .fc-opt:active{transform:scale(.95)}
      .fc-colors{display:flex;gap:8px;justify-content:center;flex:0 0 auto}
      .fc-col{width:clamp(36px,5.4vh,46px);height:clamp(36px,5.4vh,46px);border-radius:50%;border:4px solid #fff;box-shadow:0 3px 0 rgba(0,0,0,.14);background-image:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 45%,rgba(0,0,0,.18))!important}
      .fc-col.sel{transform:scale(1.15);box-shadow:0 0 0 3px var(--ink)}
      .fc-acts{display:flex;gap:10px;justify-content:center;flex:0 0 auto}
      .fc-act{font-size:clamp(20px,2.6vw,26px);padding:10px 18px;min-height:64px;white-space:nowrap}
      .fc-act .e{font-size:1.5em}
      /* 사진 줄 (폴라로이드) */
      .fc-line{position:relative;flex:0 0 auto;height:clamp(84px,12vh,112px);display:none}
      .fc-line .rope{position:absolute;left:0;top:0;width:100%;height:40px;pointer-events:none}
      .fc-pols{position:absolute;inset:0;display:flex;gap:10px;padding:0 10px;align-items:flex-start}
      .fc-pol{box-sizing:border-box;position:relative;flex:0 0 auto;height:calc(100% - 6px);aspect-ratio:.84;margin-top:6px;background:#fffdf7;border-radius:6px;padding:6px 6px 18px;box-shadow:0 4px 6px rgba(110,60,50,.22);transform:rotate(var(--rot,0deg));transform-origin:50% 0}
      .fc-pol .ph{width:100%;height:100%;border-radius:3px;background:linear-gradient(#cfe6d5,#b6d4c0);overflow:hidden;position:relative}
      .fc-pol .ph svg{width:100%;height:100%;display:block}
      .fc-pol .pin{position:absolute;left:50%;top:-7px;width:12px;height:20px;margin-left:-6px;border-radius:3px;background:linear-gradient(90deg,#f39ab3,#e57d99);box-shadow:0 1px 0 rgba(0,0,0,.15)}
      .fc-pol .who{position:absolute;right:-6px;bottom:-6px;font-size:26px;line-height:1}
      .fc-pol.new{animation:fcSwing 1.2s ease-out}
      @keyframes fcSwing{0%{transform:rotate(-16deg)}30%{transform:rotate(10deg)}55%{transform:rotate(-6deg)}80%{transform:rotate(3deg)}}
      .fc-pol.empty{background:rgba(255,253,247,.5);box-shadow:none;border:3px dashed rgba(200,140,130,.5)}
      .fc-pol.empty .ph{background:none;display:flex;align-items:center;justify-content:center;font-size:34px;opacity:.5}
      .fc-fly{position:fixed;z-index:90;pointer-events:none;background:#fffdf7;border-radius:8px;padding:12px 12px 40px;box-shadow:0 10px 20px rgba(80,40,30,.3);transition:transform .85s cubic-bezier(.45,-0.2,.5,1),opacity .85s;transform-origin:50% 50%}
      .fc-fly img{width:100%;height:100%;object-fit:cover;border-radius:4px;display:block}
      /* 덮개 화면 (앨범 · 누구예요?) */
      .fc-ov{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:28px;
        background:#f6d9d2 url("${BG}") no-repeat;background-size:cover;background-position:85% 20%;animation:fadeIn .25s}
      .fc-ov:before{content:"";position:absolute;inset:0;border-radius:inherit;background:rgba(255,244,238,.72);pointer-events:none}
      .fc-ov>*{position:relative}
      .fc-fam{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;flex:0 0 auto;background:rgba(255,255,255,.55);border-radius:20px;padding:12px 10px 8px}
      .fc-fam .fc-pol,.fc-grid .fc-pol{height:auto;width:100%;margin:0;cursor:pointer}
      .fc-fam .fc-pol .ph{aspect-ratio:1/1;height:auto}
      .fc-fam .fc-slot{display:flex;flex-direction:column;align-items:center;gap:4px}
      .fc-fam .tag{font-size:clamp(26px,4vmin,36px);line-height:1}
      .fc-grid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(92px,15vmin,130px),1fr));gap:16px 12px;align-content:start;padding:10px 6px}
      .fc-grid .fc-pol .ph{aspect-ratio:1/1;height:auto}
      .fc-obar{display:flex;gap:10px;justify-content:center;flex:0 0 auto;flex-wrap:wrap}
      .fc-obar .btn{min-height:64px;font-size:clamp(20px,2.6vw,26px);padding:8px 18px}
      .fc-obar .btn .e{font-size:1.4em}
      .fc-pick{flex-direction:row;align-items:center;justify-content:center;gap:clamp(16px,4vw,48px)}
      .fc-snap{position:relative;flex:0 0 auto;width:min(38vmin,300px);transform:rotate(-3deg);animation:popIn .4s backwards}
      .fc-snap img{width:100%;display:block;border-radius:8px;box-shadow:0 10px 18px rgba(90,40,30,.28)}
      .fc-snap .pin{position:absolute;left:50%;top:-10px;width:18px;height:30px;margin-left:-9px;border-radius:4px;background:linear-gradient(90deg,#f39ab3,#e57d99)}
      .fc-side{display:flex;flex-direction:column;align-items:center;gap:12px;flex:0 1 auto}
      .fc-pick .q{font-size:clamp(40px,7vmin,60px);line-height:1;animation:wig 1.6s ease-in-out infinite}
      .fc-whos{display:grid;grid-template-columns:repeat(4,auto);gap:12px}
      .fc-whos .btn{width:clamp(72px,12vmin,104px);height:clamp(72px,12vmin,104px);padding:4px;font-size:clamp(36px,6.4vmin,58px);border-radius:22px;display:flex;align-items:center;justify-content:center;animation:popIn .35s backwards;animation-delay:calc(var(--i) * 50ms)}
      .fc-empty{grid-column:1/-1;text-align:center;font-size:clamp(40px,8vmin,64px);opacity:.55;padding:20px}
      @media (min-width:600px) and (min-height:600px){.fc-line{display:block}}
      @media (max-aspect-ratio:1/1){
        .fc{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(170px,1fr) auto;grid-template-areas:"face" "panel";gap:8px;padding:0 10px 10px}
        .fc-panel{gap:7px}
        .fc-tabs{grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
        .fc-colors{gap:6px}
        .fc-col{width:min(calc((100vw - 92px) / 8),42px);height:min(calc((100vw - 92px) / 8),42px);border-width:3px}
        .fc-tab{height:56px;font-size:30px;border-radius:14px}
        .fc-opts{grid-auto-rows:clamp(62px,9vh,84px);flex:0 0 auto;padding:6px;gap:6px}
        .fc-act{min-height:56px;padding:8px 14px}
        .fc-fam{grid-template-columns:repeat(3,minmax(0,1fr))}
        .fc-pick{flex-direction:column}
        .fc-snap{width:min(56vw,300px)}
      }
      /* 폰 세로(2026-11-08): 탭 9개(머리 색 탭 추가) 5칸씩 2줄 64px, 작은 머리색 점 줄은 숨김(머리 색 탭이 대신) */
      @media (orientation:portrait) and (max-width:480px){
        .fc-tabs{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
        .fc-tab{height:64px;font-size:30px}
        .fc-tab.hc{display:flex}
        .fc-colors{display:none}
        .fc-opts{grid-auto-rows:clamp(64px,8.8vh,80px)}
        .fc-act{font-size:20px;padding:6px 12px;min-height:64px;min-width:68px}
        .fc-act .t{display:none}
        .fc-act.primary .t{display:inline}
        .fc-obar .btn{font-size:19px;padding:6px 12px;min-height:64px;min-width:64px}
      }
      @media (orientation:portrait) and (max-height:720px){
        .fc{grid-template-rows:minmax(136px,1fr) auto}
        .fc-tab{height:56px;font-size:26px}
        .fc-opts{grid-auto-rows:58px}
        .fc-col{width:40px;height:40px}
        .fc-act{min-height:56px}
      }
      /* 태블릿 세로(큰 세로 화면, 2026-11-09): 폰 크기 그대로라 탭·단추 56px → 72px */
      @media (orientation:portrait) and (min-width:700px){
        .fc-tab{height:72px;font-size:36px}
        .fc-opts{grid-auto-rows:clamp(84px,9vh,110px)}
        .fc-act{min-height:72px;font-size:24px}
        .fc-col{width:64px;height:64px}
        .fc-obar .btn{min-height:72px}
      }
      /* 폰 가로(2026-11-09): 머리색 점 36px·보기 46px·단추 52px 로 작고 보기 둘째 줄이 잘렸음
         → 폰 세로처럼 '🎨 머리 색' 탭을 쓰고(점 줄 숨김), 단추 셋은 오른쪽 세로줄로 빼서 탭·보기가 64px 두 줄씩 다 보이게 */
      @media (orientation:landscape) and (max-height:500px){
        .fc{grid-template-columns:minmax(0,1fr) minmax(300px,44vw) auto;grid-template-rows:auto minmax(0,1fr);grid-template-areas:"face tabs acts" "face opts acts";gap:6px 8px;padding:0 10px 8px}
        .fc-panel{display:contents}
        .fc-tabs{grid-area:tabs;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
        .fc-tab{height:64px;font-size:28px;border-radius:14px}
        .fc-tab.sel{transform:none}
        .fc-tab.hc{display:flex}
        .fc-colors{display:none}
        .fc-opts{grid-area:opts;grid-auto-rows:minmax(64px,1fr);overflow-y:auto;padding:6px;gap:6px}
        .fc-acts{grid-area:acts;flex-direction:column;justify-content:center;gap:8px}
        .fc-act{min-height:64px;min-width:76px;font-size:24px;padding:4px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
        .fc-act .t{display:none}
        .fc-act.primary{min-height:96px}
        .fc-act.primary .t{display:inline;font-size:14px;white-space:normal;word-break:keep-all;text-align:center;line-height:1.15}
        .fc-ov{padding:8px 10px;gap:6px}
        .fc-fam{grid-template-columns:repeat(6,minmax(0,1fr));padding:8px 8px 4px;gap:8px}
        .fc-fam .fc-pol{width:72%}
        .fc-fam .tag{font-size:24px}
        .fc-grid{grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:10px}
        .fc-obar .btn{min-height:64px;min-width:64px;font-size:18px;padding:4px 12px}
        .fc-snap{width:min(46vh,220px)}
        .fc-pick .q{font-size:34px}
        .fc-whos{gap:8px}
        .fc-whos .btn{width:64px;height:64px;font-size:36px}
      }
    `);

    /* ---------- 점토 색칠 도우미 ---------- */
    const INK = "#3b2b2f";
    const SKINS = ["#ffe0c4", "#f6c79f", "#e2a477", "#c48558", "#8f5d3b", "#ffc9de", "#b9e3ff", "#c6efa9"];
    const HAIRC = ["#3b2a20", "#7a4a26", "#e0a83a", "#f2603b", "#8e5cf7", "#2f95f5", "#ff6fae", "#f4f4f4"];
    const SHIRTS = ["#2f95f5", "#ff7452", "#2fb466", "#8a63ee", "#ffc531", "#ff5d8f"];
    const full = (c) => (/^#[0-9a-f]{3}$/i.test(c) ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c).toLowerCase();
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
    const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
    const mixc = (c, t, k) => {
      const a = rgb(c), b = rgb(t);
      return hex(a.map((v, i) => v + (b[i] - v) * k));
    };
    let pfx = "f0_", defs = null, shade = false; // 그리는 중인 SVG 의 id 앞말 · 그라디언트 모음 · 그림자 모드
    let uid = 0;
    const SHC = "#5a2e22"; // 그림자 색
    /** 점토 덩이 색: 왼쪽 위가 밝고 오른쪽 아래가 어두운 둥근 그라디언트 */
    const cl = (c) => {
      if (shade) return SHC;
      if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c)) return c;
      c = full(c);
      const id = pfx + "k" + c.slice(1);
      if (defs && !defs.has(id))
        defs.set(id, '<radialGradient id="' + id + '" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="' + mixc(c, "#fffaf0", 0.5) + '"/><stop offset=".42" stop-color="' + c + '"/><stop offset="1" stop-color="' + mixc(c, "#3a2418", 0.2) + '"/></radialGradient>');
      return "url(#" + id + ")";
    };
    const edge = (c) => (shade ? SHC : /^#/.test(c) ? mixc(full(c), "#3a2418", 0.45) : INK);
    const ink = () => (shade ? SHC : INK);
    /** 말아 붙인 점토 줄(선): 진한 줄 + 위쪽 옅은 하이라이트 */
    const S = (d, w = 6, fill = "none") => {
      if (fill !== "none") return '<path d="' + d + '" fill="' + cl(fill) + '" stroke="' + edge(fill) + '" stroke-width="' + Math.min(w, 4) + '" stroke-linejoin="round" stroke-linecap="round"/>';
      const base = '<path d="' + d + '" fill="none" stroke="' + ink() + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
      if (shade) return base;
      return base + '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="' + (w * 0.3).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + (-w * 0.1).toFixed(1) + " " + (-w * 0.2).toFixed(1) + ')"/>';
    };
    const C = (cx, cy, r, fill, sw = 0) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + cl(fill) + '"' + (sw ? ' stroke="' + edge(fill) + '" stroke-width="' + Math.min(sw, 4) + '"' : "") + "/>";
    const E = (cx, cy, rx, ry, fill, sw = 0, extra = "") => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + cl(fill) + '"' + (sw ? ' stroke="' + edge(fill) + '" stroke-width="' + Math.min(sw, 4) + '"' : "") + extra + "/>";
    const R = (x, y, w, h, rx, fill, sw = 0, extra = "") => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + cl(fill) + '"' + (sw ? ' stroke="' + edge(fill) + '" stroke-width="' + Math.min(sw, 4) + '"' : "") + extra + "/>";
    /** 반짝 하이라이트 (그림자 모드에서는 없음) */
    const HL = (cx, cy, r, o = 0.85) => (shade ? "" : '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" fill-opacity="' + o + '"/>');
    /** 붙인 부위 아래 옅은 그림자 — 같은 모양을 그림자 색으로 한 번 더 (필터 없이) */
    const shadow = (markup, dx = 3, dy = 6, op = 0.16) => {
      if (!markup) return "";
      shade = true;
      const s = markup();
      shade = false;
      return '<g transform="translate(' + dx + " " + dy + ')" opacity="' + op + '">' + s + "</g>" + markup();
    };

    /* ---------- 부위 그림 ---------- */
    const eyeL = 112,
      eyeR = 188,
      eyeY = 186;
    const heartD = (x, y, s) =>
      "M" + x + " " + (y + s * 0.9) + " C" + (x - s * 1.6) + " " + (y - s * 0.2) + " " + (x - s * 0.7) + " " + (y - s * 1.2) + " " + x + " " + (y - s * 0.35) +
      " C" + (x + s * 0.7) + " " + (y - s * 1.2) + " " + (x + s * 1.6) + " " + (y - s * 0.2) + " " + x + " " + (y + s * 0.9) + "Z";
    const heart = (x, y, s, fill) => (/^#/.test(fill) ? S(heartD(x, y, s), 3, fill) : '<path d="' + heartD(x, y, s) + '" fill="' + (shade ? SHC : fill) + '" stroke="' + ink() + '" stroke-width="3" stroke-linejoin="round"/>');
    const starD = (cx, cy, R0) => {
      const p = [];
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5,
          rad = k % 2 ? R0 * 0.45 : R0;
        p.push((cx + Math.cos(a) * rad).toFixed(1) + "," + (cy + Math.sin(a) * rad).toFixed(1));
      }
      return "M" + p.join(" L") + "Z";
    };
    const starP = (cx, cy, R0, fill, sw = 3) => (/^#/.test(fill) ? S(starD(cx, cy, R0), sw, fill) : '<path d="' + starD(cx, cy, R0) + '" fill="' + (shade ? SHC : fill) + '" stroke="' + ink() + '" stroke-width="' + sw + '" stroke-linejoin="round"/>');
    const bothEyes = (f) => f(eyeL, 1) + f(eyeR, -1);
    const pupil = (x, y, r) => C(x, y, r, INK) + HL(x - r * 0.35, y - r * 0.4, r * 0.34);

    const EYES = [
      ["dot", "점 눈", () => bothEyes((x) => pupil(x, eyeY, 11))],
      ["big", "반짝 눈", () => bothEyes((x) => C(x, eyeY, 21, "#fff", 4) + C(x, eyeY + 2, 13, "#6b4a2e") + C(x, eyeY + 2, 7, INK) + HL(x - 5, eyeY - 4, 4.5, 0.95) + HL(x + 5, eyeY + 7, 2, 0.9))],
      ["happy", "웃는 눈", () => bothEyes((x) => S("M" + (x - 16) + " " + (eyeY + 6) + " Q" + x + " " + (eyeY - 16) + " " + (x + 16) + " " + (eyeY + 6), 7))],
      ["wink", "윙크", () => C(eyeL, eyeY, 21, "#fff", 4) + C(eyeL, eyeY + 2, 12, "#3f7fd8") + C(eyeL, eyeY + 2, 6, INK) + HL(eyeL - 5, eyeY - 4, 4, 0.95) + S("M" + (eyeR - 16) + " " + eyeY + " L" + (eyeR + 14) + " " + (eyeY - 8) + " M" + (eyeR - 16) + " " + eyeY + " L" + (eyeR + 14) + " " + (eyeY + 8), 6)],
      ["star", "별 눈", () => bothEyes((x) => starP(x, eyeY, 21, "#ffd23f") + HL(x - 5, eyeY - 6, 3.5, 0.8))],
      ["heart", "하트 눈", () => bothEyes((x) => heart(x, eyeY + 2, 15, "#ff4f7b") + HL(x - 7, eyeY - 4, 3.5, 0.8))],
      ["sleepy", "졸린 눈", () => bothEyes((x) => S("M" + (x - 17) + " " + eyeY + " Q" + x + " " + (eyeY + 14) + " " + (x + 17) + " " + eyeY, 6) + S("M" + (x - 8) + " " + (eyeY + 10) + " l-3 6 M" + x + " " + (eyeY + 12) + " v7 M" + (x + 8) + " " + (eyeY + 10) + " l3 6", 3))],
      ["googly", "왕눈", () => C(eyeL, eyeY, 24, "#fff", 4) + C(eyeL + 8, eyeY + 8, 11, INK) + HL(eyeL + 5, eyeY + 4, 3.5) + C(eyeR, eyeY, 24, "#fff", 4) + C(eyeR - 9, eyeY - 6, 11, INK) + HL(eyeR - 12, eyeY - 10, 3.5)],
    ];
    // 반응 때만 잠깐 쓰는 눈 (보기에는 없음)
    const EYES_TMP = {
      shut: () => bothEyes((x, s) => S("M" + (x - 15 * s) + " " + (eyeY - 10) + " L" + (x + 9 * s) + " " + eyeY + " L" + (x - 15 * s) + " " + (eyeY + 10), 6)),
      winkR: () => C(eyeL, eyeY, 21, "#fff", 4) + C(eyeL, eyeY + 2, 12, "#6b4a2e") + C(eyeL, eyeY + 2, 6, INK) + HL(eyeL - 5, eyeY - 4, 4, 0.95) + S("M" + (eyeR - 16) + " " + (eyeY + 4) + " Q" + eyeR + " " + (eyeY - 12) + " " + (eyeR + 16) + " " + (eyeY + 4), 6),
    };
    const BROWS = [
      ["none", "없음", () => ""],
      ["normal", "보통", () => S("M92 152 Q112 140 132 150", 7) + S("M168 150 Q188 140 208 152", 7)],
      ["angry", "화난", () => S("M92 144 L132 158", 8) + S("M168 158 L208 144", 8)],
      ["up", "놀란", () => S("M94 142 Q112 124 130 138", 6) + S("M170 138 Q188 124 206 142", 6)],
      ["thick", "굵은", () => R(88, 140, 46, 14, 7, INK, 0, ' transform="rotate(-6 111 147)"') + R(166, 140, 46, 14, 7, INK, 0, ' transform="rotate(6 189 147)"') + (shade ? "" : '<path d="M94 143 H126 M172 142 H204" stroke="#fff" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>')],
      ["sad", "슬픈", () => S("M92 150 Q110 152 130 138", 6) + S("M170 138 Q190 152 208 150", 6)],
    ];
    const NOSES = [
      ["dot", "콩 코", () => E(150, 226, 11, 8, "#e58d7a") + HL(146, 223, 3, 0.7)],
      ["clown", "빨간 코", () => C(150, 226, 19, "#ff3b30", 4) + HL(143, 218, 6, 0.9)],
      ["tri", "세모 코", () => S("M150 206 L138 236 L162 236 Z", 4, "#f0b48f") + HL(147, 222, 2.5, 0.6)],
      ["pig", "돼지 코", () => E(150, 228, 22, 16, "#ffa3b8", 4) + E(142, 228, 4, 6, INK) + E(158, 228, 4, 6, INK) + HL(140, 220, 4, 0.7)],
      ["curve", "오뚝 코", () => S("M152 204 Q136 232 156 236", 5)],
    ];
    const MY = 270;
    const mouthHole = (d) => S(d, 4, "#8e2b3c");
    const MOUTHS = [
      ["smile", "웃는 입", () => S("M116 " + (MY - 8) + " Q150 " + (MY + 26) + " 184 " + (MY - 8), 7)],
      ["grin", "이 보이는 입", () => mouthHole("M108 " + (MY - 12) + " Q150 " + (MY - 8) + " 192 " + (MY - 12) + " Q186 " + (MY + 34) + " 150 " + (MY + 36) + " Q114 " + (MY + 34) + " 108 " + (MY - 12) + "Z") + (shade ? "" : '<path d="M114 ' + (MY - 9) + " Q150 " + (MY - 5) + " 186 " + (MY - 9) + " L183 " + (MY + 4) + " Q150 " + (MY + 8) + " 117 " + (MY + 4) + 'Z" fill="#fffaf2"/>')],
      ["laugh", "깔깔 입", () => mouthHole("M110 " + (MY - 10) + " Q150 " + (MY - 14) + " 190 " + (MY - 10) + " Q184 " + (MY + 42) + " 150 " + (MY + 42) + " Q116 " + (MY + 42) + " 110 " + (MY - 10) + "Z") + E(150, MY + 28, 22, 12, "#ff7d93")],
      ["o", "오 입", () => E(150, MY + 4, 15, 20, "#8e2b3c", 4) + HL(144, MY - 6, 3, 0.5)],
      ["tongue", "메롱", () => S("M136 " + (MY + 2) + " Q136 " + (MY + 34) + " 150 " + (MY + 34) + " Q164 " + (MY + 34) + " 164 " + (MY + 2) + "Z", 4, "#ff7d93") + S("M114 " + (MY - 4) + " Q150 " + (MY + 16) + " 186 " + (MY - 4), 7) + S("M150 " + (MY + 8) + " V" + (MY + 22), 3)],
      ["sad", "시무룩", () => S("M118 " + (MY + 16) + " Q150 " + (MY - 10) + " 182 " + (MY + 16), 7)],
      ["cat", "고양이 입", () => S("M122 " + MY + " Q136 " + (MY + 16) + " 150 " + MY + " Q164 " + (MY + 16) + " 178 " + MY, 6)],
      ["kiss", "뽀뽀 입", () => heart(150, MY + 2, 13, "#ff4f7b") + HL(144, MY - 2, 3, 0.7)],
      ["teeth", "토끼 이", () => S("M114 " + (MY - 8) + " Q150 " + (MY + 18) + " 186 " + (MY - 8), 7) + R(138, MY + 3, 24, 18, 4, "#fffaf2", 4) + S("M150 " + (MY + 4) + " V" + (MY + 20), 3)],
    ];
    const HAIRS = [
      ["none", "민머리", () => ({ back: "", front: "" })],
      ["short", "짧은 머리", (h) => ({ back: "", front: () => S("M50 196 Q42 86 150 78 Q258 86 250 196 Q238 128 200 118 Q150 140 100 118 Q62 128 50 196Z", 4, h) + strands(h, [[96, 96, 126, 112], [150, 88, 170, 110], [196, 98, 222, 120]]) })],
      ["spiky", "뾰족 머리", (h) => ({ back: "", front: () => S("M54 180 L58 118 L80 134 L88 80 L114 112 L128 58 L150 100 L172 58 L186 112 L212 80 L220 134 L242 118 L246 180 Q222 126 150 126 Q78 126 54 180Z", 4, h) })],
      ["bowl", "바가지 머리", (h) => ({ back: "", front: () => S("M46 204 Q38 78 150 74 Q262 78 254 204 L238 204 Q234 150 222 140 L78 140 Q66 150 62 204Z", 4, h) + strands(h, [[100, 100, 104, 136], [150, 92, 150, 136], [200, 100, 196, 136]]) })],
      ["curly", "곱슬 머리", (h) => ({ back: "", front: () => [[60, 160], [66, 124], [88, 96], [118, 80], [150, 74], [182, 80], [212, 96], [234, 124], [240, 160]].map(([x, y]) => C(x, y, 26, h, 4)).join("") + C(100, 118, 22, h) + C(150, 108, 24, h) + C(200, 118, 22, h) })],
      ["long", "긴 머리", (h) => ({ back: () => S("M38 200 Q28 64 150 64 Q272 64 262 200 L272 340 Q244 352 224 330 L76 330 Q56 352 28 340Z", 4, h), front: () => S("M52 182 Q58 92 150 86 Q242 92 248 182 Q212 122 150 128 Q122 110 100 130 Q72 140 52 182Z", 4, h) + strands(h, [[120, 100, 140, 120], [180, 98, 206, 124]]) })],
      ["pigtail", "양갈래", (h) => ({ back: () => C(34, 132, 32, h, 4) + C(266, 132, 32, h, 4) + C(58, 146, 9, "#ff5d8f", 3) + C(242, 146, 9, "#ff5d8f", 3), front: () => S("M52 186 Q48 88 150 80 Q252 88 248 186 Q232 126 150 124 Q68 126 52 186Z", 4, h) + strands(h, [[110, 96, 132, 116], [176, 94, 200, 116]]) })],
      ["mohawk", "닭벼슬", (h) => ({ back: "", front: () => S("M126 122 Q116 36 150 10 Q184 36 174 122 Q150 112 126 122Z", 4, h) })],
    ];
    /** 머리카락 결 (짧은 점토 줄 몇 개 — 머리색보다 조금 어둡게) */
    function strands(h, list) {
      if (shade) return "";
      const c = mixc(full(h), "#3a2418", 0.28);
      return list.map(([x1, y1, x2, y2]) => '<path d="M' + x1 + " " + y1 + " Q" + ((x1 + x2) / 2 - 8) + " " + ((y1 + y2) / 2) + " " + x2 + " " + y2 + '" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round" opacity=".55"/>').join("");
    }
    const HATS = [
      ["none", "없음", () => ""],
      ["crown", "왕관", () => S("M88 112 L92 50 L122 84 L150 34 L178 84 L208 50 L212 112Z", 4, "#ffd23f") + C(150, 74, 9, "#ff4f7b", 3) + HL(147, 71, 3) + C(110, 96, 7, "#4fc3ff", 3) + C(190, 96, 7, "#4fc3ff", 3) + C(92, 50, 6, "#ffd23f", 3) + C(150, 34, 6, "#ffd23f", 3) + C(208, 50, 6, "#ffd23f", 3)],
      ["tophat", "신사 모자", () => R(98, 0, 104, 100, 10, "#2a2b45", 4) + R(98, 70, 104, 18, 2, "#ff5d8f") + E(150, 100, 98, 15, "#2a2b45", 4) + (shade ? "" : '<path d="M112 10 V62" stroke="#fff" stroke-opacity=".18" stroke-width="7" stroke-linecap="round"/>')],
      ["cap", "야구 모자", () => S("M58 124 Q56 46 150 42 Q244 46 242 124Z", 4, "#2f95f5") + S("M146 116 Q246 102 292 126 Q244 140 146 128Z", 4, "#1f6fc0") + C(150, 44, 9, "#ffd23f", 3) + S("M150 46 V120", 3)],
      ["bow", "리본", () => S("M206 98 L170 70 L174 126Z", 4, "#ff5d8f") + S("M206 98 L244 70 L240 126Z", 4, "#ff5d8f") + C(206, 98, 13, "#ff8fb3", 4) + HL(202, 94, 3.5, 0.7)],
      ["party", "고깔 모자", () => S("M108 108 L150 4 L192 108Z", 4, "#8a63ee") + (shade ? "" : '<path d="M120 80 L180 76" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/><path d="M131 50 L169 48" stroke="#2fd47a" stroke-width="8" stroke-linecap="round"/>') + C(150, 6, 14, "#ffd23f", 4) + HL(145, 1, 4)],
      ["flower", "꽃 머리띠", () => S("M56 128 Q150 62 244 128", 9) + [[64, 120, "#ff5d8f"], [100, 96, "#ffd23f"], [150, 86, "#4fc3ff"], [200, 96, "#ff9f40"], [236, 120, "#8a63ee"]].map(([x, y, c]) => [0, 72, 144, 216, 288].map((a) => C(x + Math.cos((a * Math.PI) / 180) * 10, y + Math.sin((a * Math.PI) / 180) * 10, 9, c, 2)).join("") + C(x, y, 7, "#fff3a0", 2)).join("")],
    ];
    const lens = (fill) => (shade ? "none" : fill);
    const GLASSES = [
      ["none", "없음", () => ""],
      ["round", "동글 안경", () => '<circle cx="' + eyeL + '" cy="' + eyeY + '" r="31" fill="' + lens("rgba(200,235,255,.3)") + '" stroke="' + ink() + '" stroke-width="6"/><circle cx="' + eyeR + '" cy="' + eyeY + '" r="31" fill="' + lens("rgba(200,235,255,.3)") + '" stroke="' + ink() + '" stroke-width="6"/>' + S("M143 182 Q150 174 157 182", 6) + S("M81 180 L56 172 M219 180 L244 172", 6) + (shade ? "" : '<path d="M94 172 Q100 164 110 162 M170 172 Q176 164 186 162" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/>')],
      ["sun", "선글라스", () => R(74, 162, 74, 48, 18, "#1d1f33", 4) + R(152, 162, 74, 48, 18, "#1d1f33", 4) + S("M144 176 H156", 6) + (shade ? "" : '<path d="M86 172 l18 0 M164 172 l18 0" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>') + S("M74 176 L54 168 M226 176 L246 168", 6)],
      ["star", "별 안경", () => starP(eyeL, eyeY, 38, lens("rgba(255,210,63,.5)"), 5) + starP(eyeR, eyeY, 38, lens("rgba(255,210,63,.5)"), 5) + S("M144 184 H156", 5)],
      ["heart", "하트 안경", () => heart(eyeL, eyeY + 4, 25, lens("rgba(255,79,123,.45)")) + heart(eyeR, eyeY + 4, 25, lens("rgba(255,79,123,.45)")) + S("M144 182 H156", 5)],
    ];
    const PARTS = {
      skin: { em: "🙂", name: "얼굴색", list: SKINS.map((c, i) => [i, "", null]) },
      hair: { em: "💇", name: "머리", list: HAIRS },
      // 폰 세로 전용 '머리 색' 칸: 좁은 화면에선 작은 색 점 줄 대신 큰 칸(머리 색이 다른 얼굴 그림)으로 고름
      hairC: { em: "🎨", name: "머리", list: HAIRC.map((c, i) => [i, "", null]) },
      eyes: { em: "👀", name: "눈", list: EYES },
      brows: { em: "🤨", name: "눈썹", list: BROWS },
      nose: { em: "👃", name: "코", list: NOSES },
      mouth: { em: "👄", name: "입", list: MOUTHS },
      hat: { em: "🎩", name: "모자", list: HATS },
      glasses: { em: "👓", name: "안경", list: GLASSES },
    };
    const TAB_ORDER = ["skin", "hair", "hairC", "eyes", "brows", "nose", "mouth", "hat", "glasses"];
    const DEF = { skin: 0, hair: "short", hairC: 0, eyes: "big", brows: "normal", nose: "dot", mouth: "smile", hat: "none", glasses: "none", shirt: 0 };
    // 가족·친구 칸 (글자 대신 그림) — 앞 6개가 가족 칸
    const WHO = [["dad", "👨", "아빠"], ["mom", "👩", "엄마"], ["me", "🙋", "나"], ["baby", "👶", "아기"], ["grandma", "👵", "할머니"], ["grandpa", "👴", "할아버지"], ["friend", "🧒", "친구"]];
    const FAM = WHO.slice(0, 6).map((w) => w[0]);
    const whoOf = (k) => WHO.find((w) => w[0] === k) || WHO[6];
    const MAXF = 40;
    const fn = (part, id) => (PARTS[part].list.find((x) => x[0] === id) || PARTS[part].list[0])[2];
    const isInt = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
    /** 저장된 값·백업에서 온 값을 믿지 않고 아는 값만 받아들임 */
    function cleanCfg(c) {
      const o = Object.assign({}, DEF);
      if (!c || typeof c !== "object") return o;
      for (const k of ["hair", "eyes", "brows", "nose", "mouth", "hat", "glasses"]) if (PARTS[k].list.some((x) => x[0] === c[k])) o[k] = c[k];
      if (isInt(c.skin, SKINS.length)) o.skin = c.skin;
      if (isInt(c.hairC, HAIRC.length)) o.hairC = c.hairC;
      if (isInt(c.shirt, SHIRTS.length)) o.shirt = c.shirt;
      return o;
    }
    function loadFriends() {
      const raw = KP.store.get("face:friends", []);
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw
        .filter((f) => f && typeof f === "object" && typeof f.id === "string" && f.id.length <= 40 && !seen.has(f.id) && seen.add(f.id))
        .map((f) => ({ id: f.id, who: whoOf(f.who)[0], t: Number.isFinite(f.t) ? f.t : 0, cfg: cleanCfg(f.cfg) }))
        .sort((a, b) => a.t - b.t)
        .slice(-MAXF);
    }
    let friends = loadFriends();
    let cfg = cleanCfg(KP.store.get("face:cfg", null));
    let cur = KP.store.get("face:cur", null); // 고치는 중인 친구 id
    let pendWho = KP.store.get("face:who", null); // 새 얼굴을 찍으면 걸 가족 칸
    const saveFriends = () => KP.store.set("face:friends", friends);
    const friendOf = (id) => friends.find((f) => f.id === id) || null;

    /** 얼굴 SVG 전체. o.vb: 보기 영역, o.hit: 큰 누르기 영역(부위 반응)까지 */
    function faceSVG(c, o = {}) {
      pfx = "f" + uid++ + "_";
      defs = new Map();
      const skin = SKINS[c.skin] || SKINS[0];
      const hcol = HAIRC[c.hairC] || HAIRC[0];
      const hair = fn("hair", c.hair)(hcol);
      const shirt = SHIRTS[c.shirt % SHIRTS.length] || SHIRTS[0];
      const eyes = EYES_TMP[c.eyes] || fn("eyes", c.eyes);
      const call = (m) => (typeof m === "function" ? m() : m || "");
      const gid = pfx + "grain", bid = pfx + "blush";
      const blushO = c.blush ? 1 : 0.55, br = c.blush ? 27 : 19; // 수줍으면 볼이 크고 진하게
      const body =
        '<g class="all">' +
        '<g class="hairB" data-p="hair">' + shadow(typeof hair.back === "function" ? hair.back : null, 2, 5, 0.12) + "</g>" +
        '<g data-p="body">' +
        S("M60 370 Q64 316 150 308 Q236 316 240 370Z", 5, shirt) +
        (shade ? "" : '<path d="M96 346 Q150 330 204 346" stroke="#fff" stroke-opacity=".22" stroke-width="5" fill="none" stroke-linecap="round"/>') +
        S("M126 300 h48 v20 q-24 14 -48 0Z", 4, skin) +
        "</g>" +
        '<g class="ear" data-p="ears" style="--r:-10deg">' + C(52, 206, 22, skin, 4) + '<path d="M50 196 Q42 206 52 218" stroke="' + mixc(full(skin), "#3a2418", 0.3) + '" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></g>' +
        '<g class="ear" data-p="ears" style="--r:10deg">' + C(248, 206, 22, skin, 4) + '<path d="M250 196 Q258 206 248 218" stroke="' + mixc(full(skin), "#3a2418", 0.3) + '" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></g>' +
        '<g data-p="face">' + E(150, 200, 100, 112, skin, 4) + '<ellipse cx="150" cy="200" rx="98" ry="110" fill="url(#' + gid + ')"/>' + "</g>" +
        '<g class="hairF" data-p="hair">' + shadow(typeof hair.front === "function" ? hair.front : null, 2, 7, 0.16) + "</g>" +
        '<g class="cheeks" data-p="cheek" style="opacity:' + blushO + '"><circle cx="96" cy="240" r="' + br + '" fill="url(#' + bid + ')"/><circle cx="204" cy="240" r="' + br + '" fill="url(#' + bid + ')"/></g>' +
        '<g class="brows" data-p="eyes">' + fn("brows", c.brows)() + "</g>" +
        '<g class="eyes" data-p="eyes">' + eyes() + "</g>" +
        '<g class="nose" data-p="nose">' + shadow(fn("nose", c.nose), 2, 5, 0.18) + "</g>" +
        '<g class="mouth" data-p="mouth">' + fn("mouth", c.mouth)() + "</g>" +
        '<g class="glasses" data-p="eyes">' + shadow(fn("glasses", c.glasses), 2, 6, 0.12) + "</g>" +
        '<g class="hat" data-p="hat">' + shadow(fn("hat", c.hat), 3, 7, 0.18) + "</g>" +
        (o.hit
          ? '<g fill="#fff" fill-opacity="0">' +
            '<circle data-p="cheek" cx="92" cy="244" r="28"/><circle data-p="cheek" cx="208" cy="244" r="28"/>' +
            '<circle data-p="eyes" cx="' + eyeL + '" cy="' + eyeY + '" r="36"/><circle data-p="eyes" cx="' + eyeR + '" cy="' + eyeY + '" r="36"/>' +
            '<circle data-p="nose" cx="150" cy="226" r="27"/>' +
            '<ellipse data-p="mouth" cx="150" cy="' + (MY + 10) + '" rx="46" ry="30"/>' +
            '<circle data-p="ears" cx="44" cy="206" r="30"/><circle data-p="ears" cx="256" cy="206" r="30"/>' +
            "</g>"
          : "") +
        "</g>";
      const blush = '<radialGradient id="' + bid + '"><stop offset="0" stop-color="#ff5f80" stop-opacity="' + (c.blush ? 0.95 : 0.7) + '"/><stop offset=".6" stop-color="#ff7d96" stop-opacity=".4"/><stop offset="1" stop-color="#ff8aa0" stop-opacity="0"/></radialGradient>';
      // 점토 결: 아주 옅은 점 무늬 두 겹 (패턴은 한 번 그려 반복 → 가벼움)
      const grain =
        '<pattern id="' + gid + '" width="23" height="19" patternUnits="userSpaceOnUse">' +
        '<circle cx="3" cy="4" r="1.3" fill="#fff" fill-opacity=".16"/><circle cx="14" cy="9" r="1.1" fill="#5a2e22" fill-opacity=".07"/><circle cx="19" cy="2" r=".9" fill="#fff" fill-opacity=".12"/>' +
        '<circle cx="8" cy="15" r="1.2" fill="#5a2e22" fill-opacity=".06"/><circle cx="20" cy="16" r="1" fill="#fff" fill-opacity=".1"/></pattern>';
      const out =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (o.vb || "0 -14 300 384") + '" preserveAspectRatio="xMidYMid meet"><defs>' + blush + grain + Array.from(defs.values()).join("") + "</defs>" + body + "</svg>";
      defs = null;
      return out;
    }
    const MIRROR_VB = "-30 -12 360 360";
    const POL_VB = "22 52 256 256";

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "fc");
    const stage = U.el("div", "fc-stage");
    const mirror = U.el("div", "fc-mirror");
    const glass = U.el("div", "fc-glass");
    const flash = U.el("div", "fc-flash");
    const badge = U.el("div", "fc-badge");
    const order = U.btn("", "fc-order");
    stage.append(mirror, flash, badge, order);
    const panel = U.el("div", "fc-panel");
    const line = U.el("div", "fc-line", '<svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 8 Q50 30 100 8" fill="none" stroke="#c9955f" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>');
    const pols = U.el("div", "fc-pols");
    line.appendChild(pols);
    const tabs = U.el("div", "fc-tabs");
    const opts = U.el("div", "fc-opts");
    const colors = U.el("div", "fc-colors");
    const acts = U.el("div", "fc-acts");
    const bRand = U.btn(KP.ui("dice", "🎲") + '<span class="t"> 랜덤</span>', "btn fc-act");
    const bPhoto = U.btn(KP.ui("camera", "📸") + '<span class="t"> 사진 찍기</span>', "btn primary fc-act");
    const bAlbum = U.btn(KP.ui("hm-dex", "📒") + '<span class="t"> 앨범</span>', "btn fc-act fc-albumBtn");
    acts.append(bRand, bPhoto, bAlbum);
    panel.append(line, tabs, opts, colors, acts);
    wrap.append(stage, panel);
    ctx.body.appendChild(wrap);
    let tab = "eyes",
      temp = null,
      unsaved = true,
      ver = 0, // 편집 버전 (사진 찍는 동안 바뀌었는지 확인)
      shooting = false; // 사진 만드는 중(찰칵 → 저장 → 누구예요?/축하 전까지) — 편집·친구 바꾸기 잠금
    /** 사진 만드는 중이면 편집을 막고 사진 단추만 살짝 흔듦 */
    const locked = () => {
      if (!shooting) return false;
      U.replay(bPhoto, "wig");
      return true;
    };

    /* 거울 자리: 배경 그림을 잘라 거울(전구 포함)이 무대에 크게 들어오게 */
    let mGeom = { x: 0, y: 0, r: 100 };
    function layout() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      // 전구까지 다 보이게 — 옆이 넉넉하면(납작한 무대) 거울 안쪽이 높이를 꽉 채우게(위아래 전구는 조금 잘림)
      let k = Math.max(Math.min(w, h) / (2 * MRO), Math.min(w / (2 * MRO), h / (2 * MR)) * 0.98);
      k = Math.max(k, w / IW, h / IH);
      const fw = IW * k, fh = IH * k;
      const ox = Math.max(0, Math.min(fw - w, MX * k - w / 2));
      const oy = Math.max(0, Math.min(fh - h, MY0 * k - h / 2));
      stage.style.backgroundSize = fw + "px " + fh + "px";
      stage.style.backgroundPosition = -ox + "px " + -oy + "px";
      const r = MR * k * 0.985;
      mGeom = { x: MX * k - ox, y: MY0 * k - oy, r };
      Object.assign(mirror.style, { left: mGeom.x - r + "px", top: mGeom.y - r + "px", width: 2 * r + "px", height: 2 * r + "px" });
      badge.style.left = Math.max(8, mGeom.x - r * 1.05 - 20) + "px";
      badge.style.top = Math.max(8, mGeom.y - r * 1.05) + "px";
      renderLine();
    }
    // 화면은 한 번 만들어 계속 씀 → 지켜보기도 한 번만 (숨겨진 동안은 크기 0 이라 그냥 넘어감)
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => layout());
      ro.observe(stage);
      ro.observe(line);
    } else window.addEventListener("resize", layout);

    function render() {
      const c = temp ? Object.assign({}, cfg, temp) : cfg;
      mirror.innerHTML = faceSVG(c, { vb: MIRROR_VB, hit: true });
      mirror.appendChild(glass);
    }
    const svgAll = () => mirror.querySelector("g.all");
    function renderBadge() {
      const f = cur && friendOf(cur);
      const w = f ? f.who : pendWho;
      if (w && w !== "friend") {
        badge.innerHTML = KP.E(whoOf(w)[1]);
        badge.classList.add("on");
      } else badge.classList.remove("on");
    }
    // 열쇠 별: 지난 사진 뒤로 3번 이상 꾸몄을 때만 (부위 하나 바꾸고 📸 반복 방지)
    let editsSince = 0,
      fewEdits = false;
    function saveCfg() {
      KP.store.set("face:cfg", cfg);
      unsaved = true;
      ver++;
      editsSince++;
    }
    function setCur(id, who) {
      cur = id || null;
      pendWho = cur ? null : who || null;
      KP.store.set("face:cur", cur);
      KP.store.set("face:who", pendWho);
      renderBadge();
    }
    TAB_ORDER.forEach((k) => {
      const b = U.btn(KP.E(PARTS[k].em), "fc-tab" + (k === "hairC" ? " hc" : ""));
      b.dataset.k = k;
      ctx.tap(b, () => {
        tab = k;
        renderTabs();
        renderOpts();
        A.sfx("select");
        U.replay(b, "jump");
        KP.voice.say(PARTS[k].name);
      });
      tabs.appendChild(b);
    });
    function renderTabs() {
      U.$$(".fc-tab", tabs).forEach((b) => b.classList.toggle("sel", b.dataset.k === tab));
    }
    const VB = { skin: "0 -14 300 384", hair: "20 -20 260 260", hairC: "20 -20 260 260", eyes: "60 130 180 110", brows: "70 110 160 80", nose: "100 180 100 80", mouth: "90 230 120 90", hat: "20 -20 260 200", glasses: "40 130 220 110" };
    function renderOpts() {
      opts.innerHTML = "";
      colors.innerHTML = "";
      const P = PARTS[tab];
      P.list.forEach(([id, name], i) => {
        const c = Object.assign({}, cfg, { [tab]: id });
        if (tab === "brows" || tab === "eyes" || tab === "nose" || tab === "mouth" || tab === "glasses") Object.assign(c, { hat: "none", hair: tab === "glasses" ? "none" : c.hair });
        // 머리 색 칸: 민머리면 색이 안 보여 8칸이 똑같아 보임 → 미리보기는 짧은 머리로, 모자도 벗겨서 색이 잘 보이게
        if (tab === "hairC") Object.assign(c, { hat: "none", hair: cfg.hair === "none" ? "short" : cfg.hair });
        const b = U.btn(faceSVG(c, { vb: VB[tab] }), "fc-opt" + (cfg[tab] === id ? " sel" : ""));
        b.style.setProperty("--i", i);
        ctx.tap(b, () => {
          if (locked()) return;
          cfg[tab] = id;
          if (tab === "hairC" && cfg.hair === "none") cfg.hair = "short"; // 민머리에서 머리 색을 고르면 고른 색 머리가 보이게 (미리보기와 같게)
          saveCfg();
          U.$$(".fc-opt", opts).forEach((x) => x.classList.toggle("sel", x === b));
          stopReact();
          render();
          U.replay(mirror.firstChild, "bounce");
          U.replay(b, "pop");
          A.note(A.SCALE[i % 8], { inst: "marimba", dur: 0.25, vol: 0.24 });
          if (tab === "mouth" || tab === "eyes") A.sfx("boing");
          if (!checkOrder(tab) && name) KP.voice.say(name);
        });
        opts.appendChild(b);
      });
      if (tab === "hair") {
        HAIRC.forEach((c, i) => {
          const b = U.btn("", "fc-col" + (cfg.hairC === i ? " sel" : ""));
          b.style.backgroundColor = c;
          ctx.tap(b, () => {
            if (locked()) return;
            cfg.hairC = i;
            saveCfg();
            stopReact();
            render();
            renderOpts();
            A.note(A.SCALE[i], { inst: "bell", dur: 0.3, vol: 0.2 });
          });
          colors.appendChild(b);
        });
      }
    }

    /* ---------- 표정 주문: "웃는 얼굴이에요. 만들어 봐요!" — 카드의 두 부위를 골라 그 표정을 만들면 축하 ----------
       (보기 단추를 직접 눌러 맞췄을 때만 — 🎲 랜덤으로 우연히 맞은 건 세지 않음) */
    const ORDERS = [
      { k: "happy", em: "😄", w: "웃는", need: { eyes: ["happy"], mouth: ["smile", "grin", "laugh"] }, show: { eyes: "happy", mouth: "laugh" } },
      { k: "sad", em: "😢", w: "슬픈", need: { brows: ["sad"], mouth: ["sad"] }, show: { brows: "sad", mouth: "sad" } },
      { k: "angry", em: "😠", w: "화난", need: { brows: ["angry"], mouth: ["sad"] }, show: { brows: "angry", mouth: "sad" } },
      { k: "wow", em: "😮", w: "놀란", need: { brows: ["up"], mouth: ["o"] }, show: { brows: "up", mouth: "o" } },
      { k: "sleepy", em: "😴", w: "졸린", need: { eyes: ["sleepy"], mouth: ["o"] }, show: { eyes: "sleepy", mouth: "o" } },
    ];
    let ord = null,
      ordBusy = false;
    const ordOk = (o) => Object.entries(o.need).every(([p, ids]) => ids.includes(cfg[p]));
    const ordLine = () => ord.w + " 얼굴이에요. 만들어 봐요!";
    function pickOrder() {
      const left = ORDERS.filter((o) => (!ord || o.k !== ord.k) && !ordOk(o));
      // 지금 얼굴에 이미 맞는 부위가 없는 주문 먼저 (예: 졸린 → 놀란 은 입 'o' 가 같아 눈썹 하나만 눌러도 끝났음, 2026-11-09 콜드 리뷰)
      const fresh = left.filter((o) => Object.entries(o.need).every(([p, ids]) => !ids.includes(cfg[p])));
      ord = U.pick(fresh.length ? fresh : left.length ? left : ORDERS);
      KP.store.set("face:order", ord.k);
      renderOrder();
    }
    function renderOrder() {
      if (!ord) return;
      order.classList.remove("done");
      order.innerHTML =
        '<span class="em">' + KP.E(ord.em) + "</span>" +
        Object.entries(ord.show)
          .map(([p, id]) => '<span class="pl">+</span>' + faceSVG(Object.assign({}, DEF, { skin: cfg.skin, hairC: cfg.hairC }, { [p]: id }), { vb: VB[p] }))
          .join("")
          .replace(/^<span class="pl">\+<\/span>/, "");
    }
    ctx.tap(order, () => {
      if (!ord) return;
      A.sfx("tap2");
      U.replay(order, "jump");
      ctx.orderSaid = true;
      KP.voice.say(ordLine());
    });
    /** 보기를 고른 뒤: 주문한 표정이 됐으면 축하하고 다음 주문 (true 를 돌려주면 부위 이름은 말하지 않음) */
    function checkOrder(part) {
      if (!ord || ordBusy || !(part in ord.need) || !ordOk(ord)) return false; // 주문한 부위를 직접 골라 맞췄을 때만
      ordBusy = true;
      order.classList.add("done");
      A.sfx("levelup");
      ctx.hint(null);
      (async () => {
        const ok = await ctx.win({ msg: "와, 똑같아요!" });
        ordBusy = false;
        if (ok === false || !ctx._active) return;
        pickOrder();
        U.replay(order, "pop");
        ctx.after(400, () => KP.voice.say(ordLine()));
      })();
      return true;
    }
    ctx.order = () => ord; // 점검용

    /* ---------- 부위마다 다른 반응 ---------- */
    const LINES = ["안녕! 나는 멋쟁이야!", "히히, 간지러워!", "까꿍!", "나랑 같이 놀자!", "우와, 멋지게 꾸며 줘서 고마워!", "하하하! 재밌다!", "나 예뻐?"];
    let reactT = [], busyUntil = 0, mouthN = 0;
    if (KP.sampler) KP.sampler.load(["choir"]).catch(() => {}); // 입 노래(합창 '아~') — 못 불러오면 마림바
    function stopReact() {
      reactT.forEach((t) => ctx.cancel(t));
      reactT = [];
      temp = null;
      busyUntil = 0;
    }
    const later = (ms, f) => reactT.push(ctx.after(ms, f));
    /** 잠깐 다른 얼굴(temp) → ms 뒤 원래대로 */
    function face(t, ms) {
      temp = t;
      render();
      if (ms) later(ms, () => { temp = null; render(); });
    }
    /** 부위 위치(무대 기준 px) */
    function spot(sel) {
      const el = mirror.querySelector(sel), sr = stage.getBoundingClientRect();
      if (!el) return { x: mGeom.x, y: mGeom.y };
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height / 2 - sr.top };
    }
    const addCls = (sel, cls) => {
      const g = mirror.querySelectorAll(sel);
      g.forEach((x) => U.replay(x, cls));
      return g.length;
    };
    const sing = (n, when) => {
      if (KP.sampler && KP.sampler.ok("choir")) KP.sampler.note("choir", n, { when, vol: 0.5, dur: 0.32 });
      else A.note(n, { inst: "bell", dur: 0.3, vol: 0.22, when });
    };
    const note = (x, y) => KP.pfx && KP.pfx.float(stage, x, y, '<span class="fc-note">' + KP.E("🎵") + "</span>", "", 900, ctx);

    function react(part, ev) {
      const now = performance.now();
      if (now < busyUntil) return; // 반응 중 연타는 무시(다음 반응이 앞 반응을 자르지 않게)
      stopReact();
      const sr = stage.getBoundingClientRect();
      const tx = ev ? ev.clientX - sr.left : mGeom.x, ty = ev ? ev.clientY - sr.top : mGeom.y;
      const fx = KP.pfx;
      if (part === "hat" && cfg.hat === "none") part = "hair";
      if (part === "hair" && cfg.hair === "none" && cfg.hat === "none") part = "face";
      switch (part) {
        case "nose": {
          busyUntil = now + 1200;
          if (cfg.nose === "pig") {
            face({ eyes: "happy" }, 900);
            addCls("g.nose", "squish");
            A.noise({ dur: 0.12, vol: 0.28, bp: 320, q: 4 });
            A.noise({ dur: 0.14, vol: 0.28, bp: 280, q: 4, when: 0.2 });
            KP.voice.say("꿀꿀!");
            if (fx) fx.burst(stage, tx, ty, "heart", 3, ctx);
            break;
          }
          // 에취: 아… 아… (눈 질끈, 입 오) → 에취! (얼굴 앞으로, 콧바람 가루)
          face({ eyes: "shut", mouth: "o", brows: "up" }, 0);
          A.tone(300, { to: 520, dur: 0.4, vol: 0.08, type: "sine" });
          later(430, () => {
            face({ eyes: "shut", mouth: "grin", brows: "up" }, 650);
            addCls("g.all", "sneeze");
            A.noise({ dur: 0.32, vol: 0.32, bp: 2600, bpTo: 700, q: 0.9 });
            KP.voice.say("에취!");
            const n = spot("g.nose");
            if (fx) fx.burst(stage, n.x, n.y + 10, "cool", 10, ctx);
          });
          break;
        }
        case "cheek": {
          busyUntil = now + 1100;
          face({ blush: 1, eyes: "happy", mouth: cfg.mouth === "sad" ? "cat" : cfg.mouth }, 1500);
          addCls("g.cheeks", "hot");
          addCls("g.all", "shy");
          A.tone(330, { to: 620, dur: 0.35, vol: 0.12, type: "sine" });
          KP.voice.say("부끄러워요");
          if (fx) fx.hearts(stage, tx, ty - 10, 3, ctx);
          break;
        }
        case "eyes": {
          busyUntil = now + 700;
          face({ eyes: cfg.eyes === "wink" ? "winkR" : "wink" }, 750);
          A.note("E6", { inst: "bell", dur: 0.25, vol: 0.18 });
          A.note("B6", { inst: "bell", dur: 0.35, vol: 0.14, when: 0.1 });
          KP.voice.say("윙크!");
          if (fx) fx.burst(stage, tx + 20, ty - 14, "spark", 6, ctx);
          break;
        }
        case "mouth": {
          busyUntil = now + 1400;
          if (mouthN++ % 2 === 0) {
            // 노래: 도-미-솔-도 에 맞춰 입을 오므렸다 벌렸다
            ["C5", "E5", "G5", "C6"].forEach((n, i) => {
              later(i * 300, () => {
                face({ mouth: i % 2 ? "laugh" : "o", eyes: cfg.eyes === "sleepy" ? "sleepy" : "happy" }, 0);
                addCls("g.all", "sing");
                const m = spot("g.mouth");
                note(m.x + (i % 2 ? 40 : -40), m.y - 30);
              });
              sing(n, i * 0.3);
            });
            later(1250, () => { temp = null; render(); });
          } else {
            face({ mouth: "laugh", eyes: "happy", brows: cfg.brows === "angry" ? "up" : cfg.brows }, 1300);
            U.replay(mirror.firstChild, "bounce");
            A.sfx("boing");
            ["G5", "C6", "E6"].forEach((n, i) => A.note(n, { inst: "marimba", dur: 0.18, vol: 0.18, when: 0.1 + i * 0.12 }));
            KP.voice.say("하하하!");
          }
          break;
        }
        case "hat":
        case "hair": {
          busyUntil = now + 700;
          face({ eyes: "happy" }, 700);
          addCls(part === "hat" ? "g.hat" : "g.hairF", "hop");
          if (part === "hair") addCls("g.hairB", "squish");
          A.sfx("boing");
          A.note(part === "hat" ? "G6" : "C6", { inst: "marimba", dur: 0.2, vol: 0.16, when: 0.18 });
          if (fx) fx.burst(stage, tx, ty, "spark", 5, ctx);
          break;
        }
        case "ears": {
          busyUntil = now + 900;
          face({ eyes: cfg.eyes === "sleepy" ? "big" : cfg.eyes, brows: "up" }, 900);
          addCls("g.ear", "perk");
          A.note("A6", { inst: "bell", dur: 0.2, vol: 0.16 });
          A.note("E6", { inst: "bell", dur: 0.3, vol: 0.14, when: 0.14 });
          note(tx + (tx < mGeom.x ? -30 : 30), ty - 30);
          break;
        }
        case "body": {
          busyUntil = now + 900;
          face({ mouth: "laugh", eyes: "happy" }, 900);
          addCls("g.all", "tickle");
          A.note("E5", { inst: "marimba", dur: 0.12, vol: 0.16 });
          A.note("G5", { inst: "marimba", dur: 0.12, vol: 0.16, when: 0.1 });
          A.note("E5", { inst: "marimba", dur: 0.12, vol: 0.16, when: 0.2 });
          KP.voice.say("히히, 간지러워!", { pitch: 1.35 });
          break;
        }
        default: {
          busyUntil = now + 600;
          face({ mouth: "laugh", eyes: "happy", brows: cfg.brows === "angry" ? "up" : cfg.brows }, 1300);
          U.replay(mirror.firstChild, "bounce");
          A.sfx("boing");
          A.note("G5", { inst: "marimba", dur: 0.2, vol: 0.18, when: 0.1 });
          A.note("C6", { inst: "marimba", dur: 0.3, vol: 0.18, when: 0.2 });
          KP.voice.say(U.pick(LINES), { pitch: 1.35 });
        }
      }
    }
    ctx.fast(mirror, (e) => {
      const t = e.target && e.target.closest ? e.target.closest("[data-p]") : null;
      react(t ? t.getAttribute("data-p") : "face", e);
    });
    // 눈 깜빡
    ctx.blink = () => {
      if (temp) return;
      if (!["dot", "big", "googly", "wink", "star", "heart"].includes(cfg.eyes)) return;
      const g = mirror.querySelector("g.eyes");
      if (!g) return;
      g.classList.add("blink");
      ctx.after(140, () => g.classList.remove("blink"));
    };

    /* ---------- 랜덤 (새 얼굴) ---------- */
    ctx.tap(bRand, () => {
      if (locked()) return;
      const r = (k) => U.pick(PARTS[k].list)[0];
      stopReact();
      cfg = Object.assign({}, cfg, {
        skin: U.rand(SKINS.length), hair: r("hair"), hairC: U.rand(HAIRC.length), eyes: r("eyes"), brows: r("brows"), nose: r("nose"), mouth: r("mouth"),
        hat: Math.random() < 0.7 ? r("hat") : "none", glasses: Math.random() < 0.45 ? r("glasses") : "none", shirt: U.rand(SHIRTS.length),
      });
      saveCfg();
      if (cur) setCur(null, null); // 앨범 친구를 고치던 중이면 → 새 얼굴로 (친구는 그대로 남음)
      for (let i = 0; i < 6; i++) A.note(A.SCALE[U.rand(8)], { inst: "marimba", dur: 0.12, vol: 0.18, when: i * 0.06 });
      A.sfx("boing");
      render();
      renderOpts();
      U.replay(mirror.firstChild, "bounce");
      U.replay(bRand, "wig");
      KP.voice.say(U.pick(["짜잔! 누구일까요?", "우와, 재미있는 얼굴!", "하하, 웃기다!"]));
    });

    /* ---------- 사진 줄 (폴라로이드) ---------- */
    function polEl(f, cls = "", noWho) {
      const p = U.el("div", "fc-pol " + cls, '<i class="pin"></i><div class="ph">' + faceSVG(f.cfg, { vb: POL_VB }) + "</div>" + (f.who !== "friend" && !noWho ? '<span class="who">' + KP.E(whoOf(f.who)[1]) + "</span>" : ""));
      p.dataset.id = f.id;
      return p;
    }
    let lineIds = "";
    function renderLine(newId) {
      if (!line.offsetParent) {
        lineIds = "";
        pols.innerHTML = "";
        return; // 사진 줄이 안 보이는 화면(폰)
      }
      const h = line.clientHeight, w = line.clientWidth;
      const pw = (h - 6) * 0.84 + 10;
      const n = Math.max(1, Math.floor((w - 20) / pw));
      const list = friends.slice(-n).reverse();
      const ids = list.map((f) => f.id + f.t + f.who).join(",") + "|" + n;
      if (ids === lineIds && !newId) return;
      lineIds = ids;
      pols.innerHTML = "";
      list.forEach((f, i) => {
        const p = polEl(f, f.id === newId ? "new" : "");
        p.style.setProperty("--rot", (i % 2 ? 3 : -3) + "deg");
        p.style.marginTop = 6 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 10) + "px";
        p.style.height = "calc(100% - " + (6 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 10)) + "px)";
        ctx.tap(p, () => loadFriend(f.id, p));
        pols.appendChild(p);
      });
      for (let i = list.length; i < Math.min(n, 3); i++) {
        const p = U.el("div", "fc-pol empty", '<div class="ph">' + KP.E("📸") + "</div>");
        p.style.setProperty("--rot", (i % 2 ? 3 : -3) + "deg");
        p.style.marginTop = 6 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 10) + "px";
        p.style.height = "calc(100% - " + (6 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 10)) + "px)";
        ctx.tap(p, () => {
          U.replay(bPhoto, "wig");
          KP.voice.say("찰칵!");
        });
        pols.appendChild(p);
      }
    }

    /* ---------- 친구 불러오기 (다시 꾸미기) ---------- */
    function loadFriend(id, el) {
      const f = friendOf(id);
      if (!f || locked()) return;
      stopReact();
      closeOv();
      cfg = Object.assign({}, f.cfg);
      KP.store.set("face:cfg", cfg);
      setCur(f.id);
      unsaved = false; // 그대로 찍으면 '벌써 찍었어요'
      if (el) U.replay(el, "pop");
      A.sfx("open");
      render();
      renderOpts();
      U.replay(mirror.firstChild, "bounce");
      KP.voice.say(f.who !== "friend" ? whoOf(f.who)[2] + "!" : "새 친구");
      ctx.after(900, () => KP.voice.say("얼굴을 꾸며 봐요!"));
    }
    function newFace(who) {
      if (locked()) return;
      stopReact();
      closeOv();
      cfg = Object.assign({}, DEF, { shirt: U.rand(SHIRTS.length) });
      KP.store.set("face:cfg", cfg);
      setCur(null, who || null);
      unsaved = true;
      A.sfx("pop");
      render();
      renderOpts();
      U.replay(mirror.firstChild, "bounce");
      KP.voice.say(who ? whoOf(who)[2] + "!" : "새 친구");
      ctx.after(900, () => KP.voice.say("얼굴을 꾸며 봐요!"));
    }

    /* ---------- 덮개 화면 ---------- */
    let ov = null;
    function closeOv() {
      if (ov) {
        ov.remove();
        ov = null;
      }
    }
    function openOv(cls) {
      closeOv();
      ov = U.el("div", "fc-ov " + cls);
      wrap.appendChild(ov);
      return ov;
    }
    /** 앨범: 가족 칸 + 친구들 + 새 얼굴·가족 사진·닫기 */
    function openAlbum() {
      stopReact();
      render();
      const o = openOv("fc-album");
      const fam = U.el("div", "fc-fam");
      FAM.forEach((k) => {
        const w = whoOf(k);
        const f = friends.filter((x) => x.who === k).pop();
        const slot = U.el("div", "fc-slot");
        const p = f ? polEl(f, "", true) : U.el("div", "fc-pol empty", '<div class="ph">' + KP.E("➕") + "</div>");
        p.style.setProperty("--rot", (FAM.indexOf(k) % 2 ? 2 : -2) + "deg");
        const tag = U.el("span", "tag", KP.E(w[1]));
        slot.append(p, tag);
        ctx.tap(slot, () => (f ? loadFriend(f.id, p) : newFace(k)));
        fam.appendChild(slot);
      });
      const grid = U.el("div", "fc-grid");
      const list = friends.slice().reverse();
      if (!list.length) grid.appendChild(U.el("div", "fc-empty", KP.E("📸") + " " + KP.E("🙂")));
      list.forEach((f, i) => {
        const p = polEl(f);
        p.style.setProperty("--rot", (i % 3) * 2 - 2 + "deg");
        ctx.tap(p, () => loadFriend(f.id, p));
        grid.appendChild(p);
      });
      const bar = U.el("div", "fc-obar");
      const bNew = U.btn(KP.ui("plus", "➕") + '<span class="t"> 새 얼굴</span>', "btn");
      const famN = FAM.filter((k) => friends.some((x) => x.who === k)).length;
      const bFam = U.btn(KP.E("🏡") + '<span class="t"> 가족 사진</span>', "btn primary");
      const bClose = U.btn(KP.ui("undo", "↩️"), "btn");
      ctx.tap(bNew, () => newFace(null));
      ctx.tap(bFam, () => familyPhoto(bFam));
      ctx.tap(bClose, () => {
        A.sfx("back");
        closeOv();
      });
      bar.append(bNew);
      if (famN >= 2) bar.append(bFam);
      bar.append(bClose);
      o.append(fam, grid, bar);
      A.sfx("open");
      KP.voice.say("내 사진");
    }
    ctx.tap(bAlbum, () => {
      if (locked()) return;
      U.replay(bAlbum, "pop");
      openAlbum();
    });

    /* ---------- 사진 찍기 → 내 작품 + 앨범(사진 줄) ---------- */
    let bgImg = null;
    const loadImg = (src) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      });
    const svgImg = (svg) => loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    async function getBg() {
      if (!bgImg) bgImg = await loadImg(BG);
      return bgImg;
    }
    /** 거울 속 얼굴 한 장 (폴라로이드 모양 JPEG 780×940) */
    async function toJpeg(c) {
      const [im, bg] = await Promise.all([svgImg(faceSVG(c, { vb: MIRROR_VB })), getBg()]);
      if (!im) return null;
      const Wd = 780, Ht = 940, P = 36, PW = Wd - P * 2, PH = PW; // 사진 칸(정사각)
      const cv = document.createElement("canvas");
      cv.width = Wd;
      cv.height = Ht;
      const x = cv.getContext("2d");
      x.fillStyle = "#fffdf7";
      x.fillRect(0, 0, Wd, Ht);
      x.save();
      x.beginPath();
      x.rect(P, P, PW, PH);
      x.clip();
      if (bg) {
        // 배경 그림에서 거울(전구 포함) 둘레를 정사각으로
        const s = MR * 2.36;
        x.drawImage(bg, MX - s / 2, MY0 - s / 2, s, s, P, P, PW, PH);
      } else {
        x.fillStyle = "#f1c8c0";
        x.fillRect(P, P, PW, PH);
      }
      const k = PW / (MR * 2.36), r = MR * k, cx = P + PW / 2, cy = P + PH / 2;
      x.beginPath();
      x.arc(cx, cy, r, 0, Math.PI * 2);
      x.clip();
      const g = x.createRadialGradient(cx - r * 0.12, cy - r * 0.3, 0, cx, cy, r);
      g.addColorStop(0, "#fffdf8");
      g.addColorStop(0.46, "#fbefe6");
      g.addColorStop(1, "#f1d9cc");
      x.fillStyle = g;
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
      x.drawImage(im, cx - r, cy - r, r * 2, r * 2);
      x.restore();
      // 아래 여백에 작은 하트 셋
      x.fillStyle = "#ff8fab";
      [-60, 0, 60].forEach((dx, i) => {
        const hx = Wd / 2 + dx, hy = P + PH + (Ht - P - PH) / 2, s = i === 1 ? 22 : 16;
        x.beginPath();
        x.moveTo(hx, hy + s * 0.9);
        x.bezierCurveTo(hx - s * 1.6, hy - s * 0.2, hx - s * 0.7, hy - s * 1.2, hx, hy - s * 0.35);
        x.bezierCurveTo(hx + s * 0.7, hy - s * 1.2, hx + s * 1.6, hy - s * 0.2, hx, hy + s * 0.9);
        x.fill();
      });
      try {
        return cv.toDataURL("image/jpeg", 0.85);
      } catch (e) {
        return null;
      }
    }
    /** 사진이 거울에서 사진 줄(또는 앨범 단추)로 날아가 걸림 */
    let fly = null; // 날아가는 사진 {el, rafs, t} — 나가면 stop 에서 치움
    function clearFly() {
      if (!fly) return;
      fly.rafs.forEach(cancelAnimationFrame);
      if (fly.t) ctx.cancel(fly.t);
      fly.el.remove();
      fly = null;
    }
    function flyTo(img, target, done) {
      clearFly();
      const a = mirror.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const f = U.el("div", "fc-fly");
      const im = U.el("img");
      im.src = img;
      f.appendChild(im);
      const w = a.width * 0.7;
      Object.assign(f.style, { left: a.left + a.width / 2 - w / 2 + "px", top: a.top + a.height / 2 - w * 0.6 + "px", width: w + "px", height: w * 1.2 + "px" });
      document.body.appendChild(f);
      const me = (fly = { el: f, rafs: new Set(), t: 0 });
      const sc = Math.max(0.08, Math.min(1, b.height / (w * 1.2)));
      const raf = (fn) => {
        const id = requestAnimationFrame(() => {
          me.rafs.delete(id);
          fn();
        });
        me.rafs.add(id);
      };
      raf(() =>
        raf(() => {
          f.style.transform = "translate(" + (b.left + b.width / 2 - (a.left + a.width / 2)) + "px," + (b.top + b.height / 2 - (a.top + a.height / 2 - w * 0.1)) + "px) scale(" + sc + ") rotate(8deg)";
          f.style.opacity = "0.7";
        })
      );
      // ctx.after: 나가면 자동 취소(그때 사진은 stop → clearFly 가 치움)
      me.t = ctx.after(900, () => {
        if (fly === me) {
          me.t = 0;
          clearFly();
        }
        if (done) done();
      });
    }
    /** 앨범에 넣기(새 친구) 또는 고치던 친구 바꾸기 → 친구
        (사진 저장이 성공한 뒤에만 부름 — 찍기 시작할 때 고정한 shot 기준) */
    function putFriend(shot) {
      let f = friendOf(shot.fid);
      if (f) {
        f.cfg = Object.assign({}, shot.cfg);
        f.t = Date.now();
        friends = friends.filter((x) => x !== f).concat(f);
      } else {
        f = { id: shot.fid, who: shot.who, t: Date.now(), cfg: Object.assign({}, shot.cfg) };
        friends.push(f);
        // 꽉 차면: 가족 칸의 맨 마지막 사람은 지키고, 가장 오래된 사람부터 내려감
        while (friends.length > MAXF) {
          const keep = new Set(FAM.map((k) => (friends.filter((x) => x.who === k).pop() || {}).id));
          const i = friends.findIndex((x) => !keep.has(x.id));
          friends.splice(i < 0 ? 0 : i, 1);
        }
      }
      saveFriends();
      setCur(f.id);
      return f;
    }
    ctx.tap(bPhoto, async () => {
      if (bPhoto.dataset.busy) return;
      if (!unsaved) {
        U.replay(bPhoto, "wig");
        KP.voice.say("이 얼굴은 벌써 찍었어요! 바꿔서 또 찍어 봐요.");
        return;
      }
      bPhoto.dataset.busy = "1";
      shooting = true; // 사진이 끝날 때까지 편집·친구 바꾸기 잠금
      const sess = ctx._session;
      const live = () => ctx._active && ctx._session === sess;
      stopReact();
      render();
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
      U.replay(flash, "on");
      KP.voice.say("찰칵!");
      // 찍는 순간의 얼굴·친구·편집 버전을 고정 (뒤에서 cfg/cur 가 바뀌어도 사진과 저장 내용이 같게)
      const old = cur && friendOf(cur);
      const shot = { cfg: Object.assign({}, cfg), fid: old ? old.id : KP.newId(), who: old ? old.who : whoOf(pendWho)[0], ver };
      const wasNew = !old && !pendWho;
      fewEdits = editsSince < 3;
      editsSince = 0;
      const unlock = () => {
        shooting = false;
        delete bPhoto.dataset.busy;
      };
      const img = await toJpeg(Object.assign({}, shot.cfg, { mouth: shot.cfg.mouth === "sad" ? "smile" : shot.cfg.mouth }));
      if (!live()) return;
      if (!img) {
        unlock();
        KP.toast("사진을 만들지 못했어요");
        return;
      }
      // 사진(DB)이 먼저 저장된 뒤에만 친구 앨범·face:cur 를 확정 (실패하면 아무것도 바뀌지 않음)
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "face", img, t: Date.now(), date: KP.gate.monthDay(), cfg: Object.assign({}, shot.cfg), fid: shot.fid, who: shot.who });
      if (ctx._session !== sess) return; // 나갔다 다시 들어온 뒤면 새 판을 건드리지 않음
      if (ok === false) {
        if (!ctx._active) return;
        unlock();
        KP.toast("저장하지 못했어요. 저장공간을 확인해 주세요");
        return;
      }
      const f = putFriend(shot); // 나가는 중이어도(같은 판) 저장된 사진과 친구 앨범은 맞춰 둠
      if (ver === shot.ver) unsaved = false;
      if (!ctx._active) return;
      A.sfx("sticker");
      const target = line.offsetParent ? line : bAlbum;
      flyTo(img, target, () => {
        if (!live()) return;
        lineIds = "";
        renderLine(f.id);
        U.replay(bAlbum, "bump");
        A.note("C6", { inst: "bell", dur: 0.3, vol: 0.18 });
        if (wasNew) askWho(f, img);
        else finish();
      });
    });
    async function finish() {
      shooting = false;
      delete bPhoto.dataset.busy;
      KP.toast("🖼️ 내 작품에 저장했어요!");
      await ctx.wait(500);
      if (fewEdits) ctx._fewChoice = true;
      await ctx.win({ msg: "찰칵! 내 작품에 저장했어요!" });
    }
    /** 새 얼굴: 누구예요? (가족 칸 그림 고르기 — 아무거나 골라도 됨) */
    function askWho(f, img) {
      const o = openOv("fc-pick");
      const big = U.el("div", "fc-snap", '<img alt="" src="' + img + '"><i class="pin"></i>');
      const q = U.el("div", "q", KP.E("❓"));
      const whos = U.el("div", "fc-whos");
      WHO.forEach(([k, em, nm], i) => {
        const b = U.btn(KP.E(em), "btn");
        b.style.setProperty("--i", i);
        ctx.tap(b, () => {
          U.replay(b, "pop");
          f.who = k;
          saveFriends();
          renderBadge();
          lineIds = "";
          renderLine(f.id);
          A.sfx("good");
          KP.voice.say(k === "friend" ? "새 친구" : nm + "!");
          closeOv();
          finish();
        });
        whos.appendChild(b);
      });
      const side = U.el("div", "fc-side");
      side.append(q, whos);
      o.append(big, side);
      ctx.after(700, () => KP.voice.say("누구일까요?"));
      ctx.hint(() => (ov ? ov.querySelector(".fc-whos .btn") : null), "누구일까요?");
    }
    /** 가족 사진: 가족 칸 사람들을 사진 줄처럼 나란히 한 장 */
    async function familyPhoto(btn) {
      if (btn.dataset.busy) return;
      btn.dataset.busy = "1";
      const sess = ctx._session;
      const live = () => ctx._active && ctx._session === sess;
      const mem = FAM.map((k) => friends.filter((x) => x.who === k).pop()).filter(Boolean);
      // 같은 가족(사람·얼굴 그대로)을 또 찍으면 사진은 저장하되 열쇠 별은 없음
      const famKey = JSON.stringify(mem.map((f) => [f.who, f.id, cleanCfg(f.cfg)]));
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      KP.voice.say("찰칵!");
      const ims = await Promise.all(mem.map((f) => svgImg(faceSVG(f.cfg, { vb: POL_VB }))));
      const bg = await getBg();
      const Wd = 1400, Ht = 900, cv = document.createElement("canvas");
      cv.width = Wd;
      cv.height = Ht;
      const x = cv.getContext("2d");
      if (bg) {
        const kc = Math.max(Wd / IW, Ht / IH); // 꽉 채우기
        x.drawImage(bg, (Wd - IW * kc) / 2, (Ht - IH * kc) / 2, IW * kc, IH * kc);
      } else {
        x.fillStyle = "#f6d9d2";
        x.fillRect(0, 0, Wd, Ht);
      }
      x.fillStyle = "rgba(255,244,238,.55)";
      x.fillRect(0, 0, Wd, Ht);
      // 줄
      x.strokeStyle = "#c9955f";
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(0, 150);
      x.quadraticCurveTo(Wd / 2, 260, Wd, 150);
      x.stroke();
      const n = mem.length, pw = Math.min(300, (Wd - 80) / n - 24), ph = pw * 1.2;
      mem.forEach((f, i) => {
        const cx = Wd / 2 + (i - (n - 1) / 2) * (pw + 24), t = cx / Wd;
        const top = (1 - t) * (1 - t) * 150 + 2 * t * (1 - t) * 260 + t * t * 150 + 6; // 줄(2차 곡선) 위 그 자리에 집게
        x.save();
        x.translate(cx, top);
        x.rotate(((i % 2 ? 3 : -3) * Math.PI) / 180);
        x.shadowColor = "rgba(90,40,30,.3)";
        x.shadowBlur = 16;
        x.shadowOffsetY = 8;
        x.fillStyle = "#fffdf7";
        x.fillRect(-pw / 2, 0, pw, ph);
        x.shadowColor = "transparent";
        const m = pw * 0.07, s = pw - m * 2;
        const gr = x.createLinearGradient(0, m, 0, m + s);
        gr.addColorStop(0, "#cfe6d5");
        gr.addColorStop(1, "#b6d4c0");
        x.fillStyle = gr;
        x.fillRect(-pw / 2 + m, m, s, s);
        if (ims[i]) x.drawImage(ims[i], -pw / 2 + m, m, s, s);
        x.fillStyle = "#e57d99";
        x.fillRect(-9, -18, 18, 34);
        x.restore();
      });
      let img = null;
      try {
        img = cv.toDataURL("image/jpeg", 0.85);
      } catch (e) {}
      if (!live()) return;
      const ok = img && (await KP.db.put("art", { id: KP.newId(), kind: "face", img, t: Date.now(), date: KP.gate.monthDay(), fam: mem.map((f) => f.id) }));
      delete btn.dataset.busy;
      if (!live()) return;
      if (!img || ok === false) {
        KP.toast("저장하지 못했어요. 저장공간을 확인해 주세요");
        return;
      }
      // 별을 받은 가족 구성 기록(짧은 지문 최근 30개) — 두 얼굴을 번갈아 바꿔 찍어도 별은 구성마다 한 번
      let hsh = 2166136261;
      for (let i = 0; i < famKey.length; i++) hsh = Math.imul(hsh ^ famKey.charCodeAt(i), 16777619);
      const fp = (hsh >>> 0).toString(36);
      const won = KP.store.get("face:famWon", []);
      const wonList = Array.isArray(won) ? won.filter((x) => typeof x === "string").slice(-30) : [];
      const again = wonList.includes(fp);
      if (!again) KP.store.set("face:famWon", wonList.concat(fp).slice(-30));
      A.sfx("sticker");
      closeOv();
      KP.toast("🖼️ 내 작품에 저장했어요!");
      await ctx.wait(400);
      if (again) ctx._fewChoice = true; // 축하는 하되 열쇠 별은 없음 (ui.js win 의 clean 규칙)
      await ctx.win({ msg: "찰칵! 내 작품에 저장했어요!" });
    }

    // 나갈 때(def.stop): 날아가던 사진 치우기 · 사진 잠금 풀기
    ctx.cleanup = () => {
      clearFly();
      shooting = false;
    };
    ctx.init = () => {
      stopReact();
      closeOv();
      clearFly();
      shooting = false;
      ver = 0;
      friends = loadFriends();
      cfg = cleanCfg(KP.store.get("face:cfg", null));
      cur = KP.store.get("face:cur", null);
      if (typeof cur !== "string" || !friendOf(cur)) cur = null;
      pendWho = KP.store.get("face:who", null);
      if (cur || !FAM.includes(pendWho)) pendWho = null;
      // 고치던 친구를 그대로 다시 열었으면 '벌써 찍었어요' 상태
      const f = cur && friendOf(cur);
      unsaved = !(f && JSON.stringify(cleanCfg(f.cfg)) === JSON.stringify(cfg));
      delete bPhoto.dataset.busy;
      render();
      renderBadge();
      renderTabs();
      renderOpts();
      layout();
      // 표정 주문: 지난 주문을 이어서(이미 그 표정이면 새 주문)
      ordBusy = false;
      ord = ORDERS.find((o) => o.k === KP.store.get("face:order", "")) || null;
      if (!ord || ordOk(ord)) pickOrder();
      else renderOrder();
      ctx.orderSaid = false;
    };
  },
  start(ctx) {
    ctx.init();
    ctx.say("얼굴을 꾸며 봐요! 코, 볼, 입을 콕 눌러 봐요."); // 뒤 문장은 새 음성(tools/out/new-voice/face.txt)
    ctx.every(3600, () => ctx.blink());
    // 시작 안내가 끝날 즈음 표정 주문을 한 번 말해 줌 (카드를 누르면 다시)
    ctx.after(5200, () => {
      if (ctx.orderSaid || !ctx.order()) return;
      ctx.orderSaid = true;
      KP.u.replay(ctx.body.querySelector(".fc-order"), "jump");
      KP.voice.say(ctx.order().w + " 얼굴이에요. 만들어 봐요!");
    });
    ctx.hint(() => ctx.body.querySelector(".fc-opt:not(.sel)"), "그림을 눌러서 바꿔 봐요!");
  },
  stop(ctx) {
    ctx.cleanup && ctx.cleanup();
  },
});

;

/* ==== js/games/make/grow.js ==== */
/* 꽃 키우기 — 물뿌리개로 물 주고, 해님을 누르면 쑥쑥!
   - 화분 3개: 씨앗 → 싹 → 봉오리 → 꽃 (꽃 종류는 랜덤) — 물 주기·해님 3번이면 꽃 (예전 4번은 지루해서 줄임, 2026-11-08)
   - 물뿌리개를 끌어다 화분에 겹치게 대면(몸통이든 주둥이든) 물방울이 떨어짐 → 흙이 촉촉해지면 해님 누르기 → 한 단계 자람
   - 꽃이 피면 잠시 그대로 두고 감상(꽃을 콕 → 이름) → 축하 뒤 정원으로
   - 가만히 있으면 반투명 물뿌리개가 목마른 화분까지 날아가 '끌기'를 보여 줌
   - 핀 꽃은 "내 정원"(KP.store "grow:garden")에 영구 저장 → 정원이 날마다 커짐, 🌼 단추로 정원 보기
   - 화분 상태도 저장(KP.store "grow:pots") → 껐다 켜도 이어서 키우기
   - 나비·벌이 날아다님 (꽃이 많을수록 더 많이)
   - (2026-11-09 2라운드) '물→해님' 반복만 하던 것 → 물이 옆 화분으로 퍼져 여러 화분이 함께 자라고,
     꽃 한 번 피울 때마다 돌봄 일이 하나씩 끼어듦(번갈아): ☁️ 구름이 해님을 가림 → 쓱쓱 치우기 / 🐛 봉오리에 애벌레 → 콕 누르면 나비가 되어 날아감
   - (2026-12-24) 씨앗을 아이가 직접 고름(꽃 + 딸기·토마토·사과·옥수수·수박·가지) → 열매는 배고픈 동물 친구가 찾아와 톡톡 따 주면 냠냠
     (무엇이 자랄지 고르고, 다 자란 뒤 할 일이 생김 — 예전엔 늘 정해진 꽃이 피고 끝)
   - (2026-12-25) 점토 장면: 봄 밭 배경(assets/play-clay/seasons/spring.jpg) + 점토 해·구름·벌·나비·꽃·열매·동물(assets/clay).
     화분·물뿌리개·씨앗·싹·줄기·봉오리·덤불(assets/grow/*.webp)은 코드로 빚은 임시 그림 — 코덱스 그림(w01·w02)이 오면 같은 이름으로 바꿔 끼움(자리는 아래 ART 표).
     점토 그림이 아직 없는 꽃(장미·벚꽃·무궁화·히아신스)은 씨앗 고르기에 안 나옴 → assets/clay 에 그림이 생기면 저절로 다시 나옴. 꽃이 피면 무지개가 뜸 */
"use strict";
KP.game({
  id: "grow",
  icon: "🌱",
  name: "꽃 키우기",
  cat: "make",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("grow", `
      .gr{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);
        background:#bfe3f5 url(assets/play-clay/seasons/spring.jpg) 50% 100%/cover no-repeat}
      .gr-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.1) 55%,rgba(255,255,255,0))}
      .gr-sun{position:absolute;right:3%;top:3%;width:clamp(100px,21vh,180px);height:clamp(100px,21vh,180px);display:flex;align-items:center;justify-content:center;z-index:3}
      .gr-sun .e{width:100%;height:100%;animation:grSun 3.4s ease-in-out infinite}
      .gr-sun:active .e{transform:scale(.92)}
      @keyframes grSun{50%{transform:translateY(-4%) rotate(-5deg)}}
      .gr-sun.shine::before{content:"";position:absolute;inset:-60%;border-radius:50%;background:radial-gradient(circle,rgba(255,236,120,.9),rgba(255,236,120,0) 65%);animation:grGlow 1.4s ease-out}
      @keyframes grGlow{from{transform:scale(.4);opacity:1}to{transform:scale(1.6);opacity:0}}
      .gr-beam{position:absolute;pointer-events:none;z-index:1;background:linear-gradient(rgba(255,240,150,.75),rgba(255,240,150,0));transform-origin:top center;animation:grBeam 1.5s ease-out forwards;border-radius:40px}
      @keyframes grBeam{from{opacity:0}25%{opacity:1}to{opacity:0}}
      .gr-cloud{position:absolute;top:8%;font-size:clamp(50px,9vh,90px);opacity:.95;animation:grCloud 40s linear infinite}
      @keyframes grCloud{from{transform:translateX(-30vw)}to{transform:translateX(110vw)}}
      .gr-garden{position:absolute;left:12px;top:12px;z-index:3;display:flex;align-items:center;gap:6px;font-size:clamp(18px,2.4vw,24px);background:#fff7e3;border-radius:22px;padding:8px 14px;box-shadow:0 5px 0 #d7b783,0 8px 6px rgba(70,35,10,.22);min-height:64px}
      .gr-garden .e{font-size:1.6em}
      .gr-garden b{font-weight:400;color:var(--coral)}
      .gr-pots{position:absolute;left:0;right:0;bottom:3%;display:flex;justify-content:space-evenly;align-items:flex-end;z-index:2;pointer-events:none}
      .gr-pots>.gr-pot{pointer-events:auto}
      .gr-pot{position:relative;width:clamp(100px,19vw,200px);aspect-ratio:100/170;transition:transform .2s}
      .gr-pot.over{transform:scale(1.06)}
      /* 화분 한 칸(가로 W, 세로 1.7W): 아래에 화분 그림, 흙 한가운데에서 식물이 올라옴. 식물 칸은 W×W 라 안의 % 가 곧 화분 폭 기준 */
      .gr-pot::after{content:"";position:absolute;left:8%;right:8%;bottom:-2.5%;height:7%;border-radius:50%;background:rgba(60,35,15,.3);z-index:-1}
      .gr-potimg{position:absolute;left:0;bottom:0;width:100%;display:block;pointer-events:none}
      .gr-plant{position:absolute;left:0;width:100%;aspect-ratio:1;bottom:41.5%;pointer-events:none;transform-origin:50% 100%}
      .gr-plant>*{position:absolute;left:50%;transform:translateX(-50%);display:block}
      .gr-plant .e{height:auto;aspect-ratio:1}
      .gr-plant.grow{animation:grGrow .8s cubic-bezier(.3,1.5,.5,1)}
      @keyframes grGrow{from{transform:scaleY(.4) scaleX(.8)}}
      .gr-pot.over .gr-plant{animation:grSip .42s ease-in-out infinite}
      @keyframes grSip{50%{transform:scale(1.07,.93)}}
      .gr-wet{position:absolute;width:9%;pointer-events:none;animation:popIn .3s}
      .gr-need{position:absolute;left:50%;top:76%;margin-left:-.8em;z-index:1;font-size:clamp(24px,3.6vh,38px);background:#fff7e3;border-radius:50%;width:1.6em;height:1.6em;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #d7b783,0 5px 5px rgba(70,35,10,.25);animation:bob 1.6s ease-in-out infinite;pointer-events:none}
      .gr-need .e,.gr-need img{width:.95em;height:.95em;object-fit:contain}
      .gr-can{position:absolute;left:2.5%;top:19%;width:clamp(110px,27vh,220px);z-index:5;touch-action:none;cursor:grab}
      .gr-can::after{content:"";position:absolute;left:6%;right:28%;bottom:-9%;height:14%;border-radius:50%;background:rgba(60,35,15,.26);z-index:-1;transition:opacity .2s,transform .2s}
      .gr-can.drag::after{opacity:.45;transform:translateY(14px) scale(.8)}
      .gr-can img{width:100%;display:block;transition:transform .2s;transform-origin:70% 60%;pointer-events:none}
      .gr-can.drag img{transform:scale(1.08)}
      .gr-can.pour img{transform:rotate(28deg) scale(1.08)}
      .gr-rainbow{position:absolute;left:42%;top:5%;width:min(190px,30vh,44vw);margin-left:calc(min(190px,30vh,44vw) / -2);z-index:1;pointer-events:none;animation:grRainbow 4.2s ease-in-out forwards}
      @keyframes grRainbow{0%{transform:translateY(40%) scale(.3);opacity:0}14%{transform:translateY(-4%) scale(1.08);opacity:1}22%{transform:none}84%{transform:none;opacity:1}100%{transform:translateY(-10%);opacity:0}}
      .gr-can.drag{cursor:grabbing}
      .gr-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
      .gr-bug{position:absolute;left:0;top:0;font-size:clamp(34px,5vh,50px);z-index:3;pointer-events:none}
      /* 돌봄 일: 해님을 가리는 구름, 봉오리의 애벌레 */
      .gr-shade{position:absolute;right:-1%;top:-4%;width:clamp(160px,28vh,250px);height:clamp(160px,28vh,250px);z-index:4;touch-action:none;display:flex;align-items:center;justify-content:center;transition:transform .5s cubic-bezier(.3,1.2,.5,1),opacity .5s}
      .gr-shade .e{width:100%;height:100%;filter:grayscale(.55) brightness(.9);pointer-events:none}
      .gr-shade.in{animation:grShadeIn .9s cubic-bezier(.3,1.2,.5,1)}
      @keyframes grShadeIn{from{transform:translateX(-45vw);opacity:0}}
      .gr-shade.away{transform:translateX(60vw) !important;opacity:0}
      .gr-cat{position:absolute;z-index:4;width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-size:46px;animation:grCrawl 1.1s ease-in-out infinite}
      @keyframes grCrawl{50%{transform:translateX(6px) rotate(8deg)}}
      .gr-cat.fly{animation:grFlyOff 1.5s ease-in forwards;pointer-events:none}
      @keyframes grFlyOff{30%{transform:translateY(-30px) scale(1.2)}100%{transform:translate(30vw,-60vh) scale(.8) rotate(20deg);opacity:0}}
      @media (orientation:landscape) and (max-height:500px){ .gr-shade{width:clamp(110px,38vh,160px);height:clamp(110px,38vh,160px)} }
      /* 씨앗 고르기 · 배고픈 친구 */
      .gr-seeds{position:absolute;left:50%;top:15%;transform:translateX(-50%);z-index:6;display:grid;grid-template-columns:repeat(4,auto);gap:clamp(8px,1.6vw,18px);padding:clamp(8px,1.4vw,16px);background:rgba(255,250,235,.94);border-radius:28px;box-shadow:var(--shadow);animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .gr-seed{width:clamp(84px,11vw,132px);min-height:clamp(96px,19vh,156px);background:linear-gradient(#f2d9a6 0 16%,#fff7e2 16%);border-radius:14px 14px 20px 20px;box-shadow:0 6px 0 #cfa869;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:18% 4px 8px;font-size:clamp(15px,1.7vw,20px);color:var(--ink);animation:itemIn .4s backwards;animation-delay:calc(var(--i) * 80ms)}
      .gr-seed .e{width:62%;height:auto;aspect-ratio:1}
      .gr-seed:active{transform:translateY(4px)}
      .gr-pal{position:absolute;left:64.5%;bottom:5%;transform:translateX(-50%);z-index:2;width:clamp(76px,17vh,140px);height:clamp(76px,17vh,140px);animation:grPalIn .7s cubic-bezier(.3,1.4,.5,1);transition:transform .6s,opacity .6s;pointer-events:none}
      .gr-pal .e{width:100%;height:100%}
      .gr-pal::after{content:"";position:absolute;left:12%;right:12%;bottom:-8%;height:14%;border-radius:50%;background:rgba(60,35,15,.26);z-index:-1}
      .gr-pal.nom .e{animation:grNom .22s ease-in-out 3}
      .gr-pal.bye{transform:translateX(40vw);opacity:0}
      @keyframes grPalIn{from{transform:translateX(40vw)}}
      @keyframes grNom{50%{transform:scale(1.12,.88)}}
      @media (max-aspect-ratio:1/1){ .gr-seeds{top:24%;grid-template-columns:repeat(2,auto)} .gr-seed{width:clamp(104px,30vw,170px);min-height:clamp(96px,14vh,170px);padding-top:12%} .gr-pal{left:17%;bottom:3%;width:min(17vh,29vw);height:min(17vh,29vw);animation-name:grPalInL} .gr-pal.bye{transform:translateX(-70vw)} }
      @keyframes grPalInL{from{transform:translateX(-70vw)}}
      @media (orientation:landscape) and (max-height:500px){ .gr-seeds{top:4%;padding:8px} .gr-seed{width:84px;min-height:92px;padding-top:20px;font-size:14px} .gr-seed .e{width:48px} .gr-pal{width:92px;height:92px} }
      .gr-view{position:absolute;inset:0;z-index:8;display:none;flex-direction:column;background:#8fd0f0 url(assets/play-clay/seasons/summer.jpg) 50% 100%/cover no-repeat}
      .gr-view.show{display:flex;animation:enter .3s}
      .gr-vtop{display:flex;align-items:center;gap:10px;padding:12px 14px;font-size:clamp(20px,3vw,30px)}
      .gr-vtop>div{background:#fff7e3;border-radius:999px;padding:4px 16px;box-shadow:0 4px 0 #d7b783}
      .gr-vtop .btn{font-size:clamp(18px,2.4vw,22px);min-height:64px}
      .gr-vscroll{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;position:relative;z-index:1}
      .gr-vgrid{margin-top:auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:2px clamp(6px,2vw,22px);padding:20px 14px 18px}
      .gr-vgrid .gr-vf{min-width:var(--fs,74px)}
      .gr-vbug{position:absolute;left:0;top:0;font-size:clamp(32px,5vh,46px);pointer-events:none;z-index:2;animation:grFly var(--d,11s) ease-in-out infinite alternate;animation-delay:var(--dl,0s)}
      @keyframes grFly{0%{transform:translate(8vw,42vh) rotate(-8deg)}25%{transform:translate(34vw,30vh) rotate(8deg)}50%{transform:translate(58vw,46vh) rotate(-6deg)}75%{transform:translate(76vw,32vh) rotate(6deg)}100%{transform:translate(86vw,48vh) rotate(-8deg)}}
      .gr-ghost{position:absolute;z-index:6;pointer-events:none;opacity:0;width:clamp(110px,27vh,220px)}
      .gr-ghost img{width:100%;display:block}
      .gr-pot.bloom{animation:grBloom 1.2s ease-in-out infinite}
      @keyframes grBloom{50%{transform:translateY(-4%) rotate(2deg)}}
      .gr-vf{display:flex;flex-direction:column;align-items:center;font-size:var(--fs,74px);line-height:1;animation:itemIn .4s backwards;animation-delay:calc(var(--i) * 18ms)}
      .gr-vf .e{animation:grSway 3s ease-in-out infinite;animation-delay:calc(var(--i) * -0.37s);transform-origin:bottom center}
      .gr-vf small{font-size:12px;color:#2e6b2a;margin-top:2px;background:#fff7e3;border-radius:999px;padding:1px 7px}
      .gr-vgrid.many .e{animation:none} /* 꽃이 아주 많으면 살랑임을 멈춰 부드럽게 */
      @keyframes grSway{50%{transform:rotate(6deg)}}
      .gr-vempty{grid-column:1/-1;width:auto;text-align:center;font-size:22px;color:#2e6b2a;margin-top:40px;background:#fff7e3;border-radius:22px;padding:12px 18px}
      @media (prefers-reduced-motion:reduce){.gr-sun .e,.gr-cloud,.gr-vf .e{animation:none}}
      @media (max-aspect-ratio:1/1){ .gr{margin:0 10px 10px} .gr-can,.gr-ghost{width:min(36vw,25vh)} .gr-can{top:21%}
        /* 세로 화면: 화분 셋을 삼각형으로(가운데가 앞) — 한 줄이면 화분이 작고 가운데가 텅 빔 */
        .gr-pots{--pw:min(37vw,19vh);justify-content:flex-start;bottom:2.5%} .gr-pot{width:var(--pw);flex:0 0 auto}
        .gr-pot:nth-child(odd){margin-bottom:calc(var(--pw)*.92)} .gr-pot:nth-child(2){margin:0 calc((100% - var(--pw)*3)/2);z-index:1}
        .gr-rainbow{left:50%;top:21%} }
      /* 폰 가로(키 작은 가로 화면): 화분 상자가 해님 자리까지 올라가 해님을 덮던 문제(2026-11-09) → 화분·물뿌리개를 높이 기준으로 줄임 */
      @media (orientation:landscape) and (max-height:500px){ .gr-pot{width:min(19vw,25vh)} .gr-sun{width:clamp(80px,24vh,120px);height:clamp(80px,24vh,120px)} .gr-can,.gr-ghost{width:clamp(104px,28vh,130px)} .gr-can{top:27%} }
    `);

    const FLOWERS = [
      ["🌷", "튤립", "#ff5d73"], ["🌻", "해바라기", "#ffc531"], ["🌹", "장미", "#e8253f"], ["🌸", "벚꽃", "#ffb3cf"],
      ["🌼", "데이지", "#fff3a0"], ["🌺", "무궁화", "#ff6fa8"], ["🪻", "히아신스", "#9a73d4"],
      // 열매 (4번째 값 1). 저장된 화분은 번호(kind)로 기억하니 순서를 바꾸지 말고 뒤에만 추가할 것
      ["🍓", "딸기", "#ff5d73", 1], ["🍅", "토마토", "#ff5a3c", 1], ["🍎", "사과", "#e8253f", 1], ["🌽", "옥수수", "#ffd23f", 1], ["🍉", "수박", "#4cbf4a", 1], ["🍆", "가지", "#8a5fc7", 1],
    ];
    const isFruit = (p) => !!FLOWERS[p.kind][3];
    const HUNGRY = [["🐰", "토끼"], ["🐵", "원숭이"], ["🐻", "곰"], ["🐷", "돼지"], ["🐘", "코끼리"], ["🐼", "판다"], ["🐶", "강아지"]];
    const FRUITS = 3; // 화분 하나에 열리는 열매 수
    KP.loadE(FLOWERS.map((f) => f[0]).concat(["🦋", "🐝"]));
    const STAGE_NAMES = ["씨앗", "싹", "잎", "봉오리", "꽃"];
    // "튤립 꽃이 피었어요!" — 꽃 이름 + 공용 꼬리말 조각이라 모두 자연 음성 ("튤립이 피었어요!" 는 해바라기만 녹음돼 있었음, 2026-11-09)
    const bloomMsg = (n) => (n.endsWith("꽃") ? n + "! 꽃이 피었어요!" : n + " 꽃이 피었어요!");
    // 자라는 순서: 씨앗(0) → 싹(1) → 봉오리(3) → 꽃(4). '잎(2)' 단계는 건너뜀 (예전에 저장된 2 는 3 으로)
    const NEXT = { 0: 1, 1: 3, 2: 3, 3: 4 };

    /* ---------- 저장된 상태 ---------- */
    // empty: 아직 씨앗을 안 심은 빈 화분 (씨앗 고르기에서 심음)
    const newPot = () => ({ stage: 0, water: 0, kind: 0, empty: true });
    let pots = KP.store.get("grow:pots", null);
    if (!Array.isArray(pots) || pots.length !== 3) pots = [newPot(), newPot(), newPot()];
    pots = pots.map((p) => (p && FLOWERS[p.kind] ? p : newPot()));
    const savePots = () => KP.store.set("grow:pots", pots);
    const garden = () => KP.store.get("grow:garden", []);

    /* ---------- 화면 ---------- */
    const scene = U.el("div", "gr");
    scene.append(U.el("div", "gr-veil"));
    const cl1 = U.el("div", "gr-cloud", KP.E("☁️")); // 배경에 구름이 이미 있어 떠다니는 것은 하나만
    cl1.style.animationDelay = "-9s";
    scene.append(cl1);
    // 그림 자리표: [파일, 화분 폭을 100 으로 본 폭, 흙에서 올라온 높이] — 코덱스 그림으로 바꿔 끼울 때 여기만 맞추면 됨
    const GA = "assets/grow/";
    const ART = { seed: ["seed", 34, -4], sprout: ["sprout", 54, -1], leaves: ["leaves", 60, -1], bud: ["bud", 60, -1], bush: ["bush", 86, -1] };
    const BUD_TOP = 0.27; // 봉오리 그림에서 색을 입힐 윗부분(그림 높이 비율)
    const part = (k, src) => '<img alt="" draggable="false" src="' + (src || GA + ART[k][0] + ".webp") + '" style="width:' + ART[k][1] + "%;bottom:" + ART[k][2] + '%">';
    /** 봉오리는 크림색 한 장에 꽃 색을 입혀 씀(색마다 한 번만 만들어 둠) */
    const budTint = {};
    let budImg = null;
    function budSrc(col) {
      if (budTint[col]) return budTint[col];
      if (!budImg) {
        budImg = new Image();
        budImg.onload = () => ctx._active && renderAll();
        budImg.src = GA + "bud.webp";
      }
      if (!budImg.complete || !budImg.naturalWidth) return GA + "bud.webp";
      try {
        const c = document.createElement("canvas"),
          w = (c.width = budImg.naturalWidth),
          h = (c.height = budImg.naturalHeight),
          g = c.getContext("2d");
        g.drawImage(budImg, 0, 0);
        g.globalCompositeOperation = "multiply";
        const gr = g.createLinearGradient(0, 0, 0, h * (BUD_TOP + 0.05));
        gr.addColorStop(0, col);
        gr.addColorStop(BUD_TOP / (BUD_TOP + 0.05), col);
        gr.addColorStop(1, "#ffffff");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h * (BUD_TOP + 0.05));
        g.globalCompositeOperation = "destination-in";
        g.drawImage(budImg, 0, 0);
        return (budTint[col] = c.toDataURL("image/png"));
      } catch (_) {
        return GA + "bud.webp";
      }
    }
    const sun = U.el("button", "gr-sun", KP.E("☀️"));
    const bGarden = U.btn(KP.E("🌼") + "<span>내 정원</span> <b>0</b>", "gr-garden");
    const potsEl = U.el("div", "gr-pots");
    const can = U.el("div", "gr-can");
    can.innerHTML = '<img alt="" draggable="false" src="' + GA + 'can.webp">'; // 주둥이가 오른쪽 위(물 나오는 자리는 spout())
    const fx = U.el("canvas", "gr-fx");
    const view = U.el("div", "gr-view");
    scene.append(sun, bGarden, potsEl, can, fx, view);
    ctx.body.appendChild(scene);
    const fg = fx.getContext("2d");

    /* ---------- 화분 그림 ---------- */
    const pic = (src, style, cls) => '<img alt="" draggable="false"' + (cls ? ' class="' + cls + '"' : "") + ' src="' + src + '" style="' + style + '">';
    function plantHTML(p) {
      const [em, , col] = FLOWERS[p.kind];
      const wet = p.water >= 1,
        st = p.stage;
      let plant = "";
      if (p.empty) plant = "";
      else if (st === 0) plant = part("seed");
      else if (st === 1) plant = part("sprout");
      else if (st === 2) plant = part("leaves");
      else if (st === 3) plant = part("bud", budSrc(col));
      else if (isFruit(p)) {
        // 열매 나무: 둥근 잎 덤불에 열매가 주렁주렁 (딴 만큼 사라짐)
        plant = part("bush");
        [[30, 53], [70, 53], [50, 74]].slice(0, p.left == null ? FRUITS : p.left).forEach(([x, y]) => (plant += pic(KP.esrc(em), "width:29%;left:" + x + "%;bottom:" + y + "%")));
      } else plant = part("leaves") + pic(KP.esrc(em), "width:70%;bottom:50%");
      return (
        pic(GA + "pot.webp", "", "gr-potimg") +
        '<div class="gr-plant">' + plant + "</div>" +
        (wet ? pic(GA + "drop.webp", "left:24%;bottom:17%", "gr-wet") + pic(GA + "drop.webp", "left:63%;bottom:8%;width:7%", "gr-wet") : "")
      );
    }
    const potEls = [0, 1, 2].map((i) => {
      const el = U.el("div", "gr-pot");
      potsEl.appendChild(el);
      ctx.fast(el, () => {
        const p = pots[i];
        U.replay(el, "jump");
        if (seeding) return seedTell();
        if (picking && picking.pots.includes(i)) return pickOne(i);
        if (p.stage >= 4) {
          // 핀 꽃: 이름을 말하고 꽃가루가 퐁
          A.note(A.SCALE[(i * 2 + 3) % 8], { inst: "bell", dur: 0.5, vol: 0.2 });
          A.sfx("sparkle");
          KP.voice.say(FLOWERS[p.kind][1] + "!");
          puff(i, 14);
          return;
        }
        A.sfx("tap2");
        const nm = STAGE_NAMES[p.stage];
        KP.voice.say(p.water >= 1 ? nm + "! 물을 먹었어요. 해님을 눌러요!" : nm + "! 목말라요. 물을 주세요!");
      });
      return el;
    });
    function renderPot(i, grew) {
      const p = pots[i],
        el = potEls[i];
      el.innerHTML = plantHTML(p);
      if (grew) el.querySelector(".gr-plant").classList.add("grow");
      if (p.stage < 4 && !p.empty) el.appendChild(U.el("div", "gr-need", p.water >= 1 ? KP.E("☀️") : pic(GA + "drop.webp", "")));
    }
    const renderAll = () => pots.forEach((_, i) => renderPot(i));
    function updateGardenBtn() {
      bGarden.querySelector("b").textContent = garden().length;
    }

    /* ---------- 물뿌리개 끌기 ---------- */
    let drag = null,
      pourAcc = 0,
      sndAcc = 0,
      saidSun = false;
    const drops = [];
    can.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (drag) return;
      try {
        can.setPointerCapture(e.pointerId);
      } catch (_) {}
      const r = can.getBoundingClientRect();
      drag = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, x0: r.left, y0: r.top };
      can.classList.add("drag");
      A.sfx("pick");
    });
    can.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      const dx = e.clientX - drag.ox - drag.x0,
        dy = e.clientY - drag.oy - drag.y0;
      if (Math.hypot(dx, dy) > 12) drag.moved = true;
      can.style.transform = "translate(" + dx + "px," + dy + "px)";
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const tapped = !drag.moved;
      drag = null;
      if (tapped && !seeding && !busy) showHow(); // 끌지 않고 콕 누르기만 하면 끄는 법을 바로 보여 줌
      can.classList.remove("drag", "pour");
      can.style.transition = "transform .4s cubic-bezier(.3,1.3,.5,1)";
      can.style.transform = "";
      setTimeout(() => (can.style.transition = ""), 420);
      potEls.forEach((p) => p.classList.remove("over"));
    }
    can.addEventListener("pointerup", release);
    can.addEventListener("pointercancel", release);
    function spout() {
      const r = can.getBoundingClientRect(),
        s = scene.getBoundingClientRect();
      // 주둥이 끝: 그림의 오른쪽 위(88%, 26%) — 기울이면(28도) 오른쪽 가운데쯤으로 내려옴
      const pour = can.classList.contains("pour");
      return { x: r.left - s.left + r.width * (pour ? 0.97 : 0.88), y: r.top - s.top + r.height * (pour ? 0.41 : 0.26) };
    }
    /** 물 줄 화분: 주둥이 끝이 화분 위에 있거나, 물뿌리개 몸통이 화분(위쪽 공간 포함)과 겹치면 — 가장 많이 겹친 화분.
        (예전엔 주둥이 끝만 봐서 아이가 몸통을 화분 위에 올리면 물이 안 나왔음) */
    function potUnder() {
      if (!drag || seeding) return -1;
      const sp = spout(),
        s = scene.getBoundingClientRect(),
        c = can.getBoundingClientRect();
      const cx0 = c.left - s.left + c.width * 0.12,
        cx1 = c.left - s.left + c.width * 0.9,
        cy0 = c.top - s.top,
        cy1 = c.top - s.top + c.height * 0.9;
      let best = -1,
        bestA = 0,
        near = -1,
        nearD = 1e9;
      for (let i = 0; i < 3; i++) {
        const r = potEls[i].getBoundingClientRect();
        const x = r.left - s.left,
          y = r.top - s.top;
        // 주둥이가 두 화분에 함께 걸치면(세로 화면은 화분이 겹쳐 섬) 화분 입구가 더 가까운 쪽
        if (sp.x > x - 30 && sp.x < x + r.width + 30 && sp.y < y + r.height * 0.75 && sp.y > y - r.height * 0.9) {
          const d = Math.hypot(sp.x - c.width * 0.24 - x - r.width / 2, sp.y + c.height * 0.15 - y - r.height * 0.3); // 주둥이와 몸통 사이를 기준으로
          if (d < nearD) (nearD = d), (near = i);
        }
        // 화분 + 그 위 공간(화분 높이의 0.9배)과 물뿌리개 몸통이 겹친 넓이
        const ox = Math.min(cx1, x + r.width) - Math.max(cx0, x),
          oy = Math.min(cy1, y + r.height * 0.7) - Math.max(cy0, y - r.height * 0.9);
        const a = ox > 0 && oy > 0 ? ox * oy : 0;
        if (a > bestA) {
          bestA = a;
          best = i;
        }
      }
      if (near >= 0) return near;
      return bestA > c.width * c.height * 0.12 ? best : -1;
    }
    /** 물방울이 나올 자리: 주둥이가 화분 위면 주둥이, 아니면 물뿌리개 아래쪽에서 화분 가운데로 */
    function pourFrom(i) {
      const sp = spout(),
        s = scene.getBoundingClientRect(),
        r = potEls[i].getBoundingClientRect();
      const px = r.left - s.left + r.width / 2;
      if (Math.abs(sp.x - px) < r.width * 0.75) return { x: sp.x, y: sp.y, vx: 30 };
      const c = can.getBoundingClientRect();
      return { x: Math.max(c.left, Math.min(c.right, r.left + r.width / 2)) - s.left, y: c.top - s.top + c.height * 0.8, vx: (px - (c.left - s.left + c.width / 2)) * 0.3 };
    }
    /** 꽃가루 퐁 */
    function puff(i, n) {
      const s2 = scene.getBoundingClientRect(),
        pr = potEls[i].getBoundingClientRect();
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.28,
          sp = 80 + Math.random() * 200;
        drops.push({ x: pr.left - s2.left + pr.width / 2, y: pr.top - s2.top + pr.height * 0.15, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 150, life: 1.4, c: U.pick(["#ffd23f", "#ff8fb8", "#ffffff", FLOWERS[pots[i].kind][2]]), s: 3 + Math.random() * 4 });
      }
    }
    let dropsDrawn = false;
    function step(dt) {
      // 물 주기
      const i = potUnder();
      potEls.forEach((p, k) => p.classList.toggle("over", k === i));
      can.classList.toggle("pour", i >= 0);
      if (i >= 0) {
        idle = 0;
        const sp = pourFrom(i);
        for (let k = 0; k < 3; k++) drops.push({ x: sp.x + (Math.random() - 0.3) * 18, y: sp.y + 10, vx: sp.vx + Math.random() * 40, vy: 40 + Math.random() * 60, life: 1 });
        sndAcc += dt;
        if (sndAcc > 0.32) {
          sndAcc = 0;
          A.sfx("water");
        }
        // 물은 옆 화분에도 퍼짐(반 빠르기) → 가운데 화분에 주면 셋이, 끝 화분에 주면 둘이 함께 자람
        for (let k = 0; k < 3; k++) {
          const near = k === i ? 1 : Math.abs(k - i) === 1 ? 0.5 : 0;
          if (!near) continue;
          if (k !== i && Math.random() < 0.5) {
            const r2 = potEls[k].getBoundingClientRect(),
              s2 = scene.getBoundingClientRect();
            drops.push({ x: r2.left - s2.left + r2.width * (0.3 + Math.random() * 0.4), y: r2.top - s2.top + r2.height * 0.2, vx: (Math.random() - 0.5) * 30, vy: 60, life: 0.8 });
          }
          const p = pots[k];
          if (p.stage < 4 && p.water < 1) {
            p.water = Math.min(1, p.water + dt * 0.9 * near);
            if (p.water >= 1) wetDone(k);
          } else if (p.stage === 4 && k === i) pourAcc += dt;
        }
      }
      // 물방울 · 꽃가루 그리기
      const W = fx.width / D,
        H = fx.height / D;
      // 물방울이 없고 지난 장면에도 없었으면 지우지 않음 (매 장면 화면 전체를 지우던 것)
      if (drops.length || dropsDrawn) fg.clearRect(0, 0, W, H);
      dropsDrawn = drops.length > 0;
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        d.vy += 600 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt * 1.2;
        if (d.life <= 0 || d.y > H) {
          drops.splice(k, 1);
          continue;
        }
        fg.globalAlpha = Math.min(1, d.life * 1.5);
        fg.fillStyle = d.c || "#6cc8f5";
        fg.beginPath();
        if (d.c) fg.arc(d.x, d.y, d.s || 4, 0, 6.28);
        else fg.ellipse(d.x, d.y, 3.2, 5.5, 0, 0, 6.28);
        fg.fill();
      }
      fg.globalAlpha = 1;
      if (drops.length > 400) drops.splice(0, drops.length - 400);
      // 끌기 보여 주기: 9초 넘게 가만히 있고 목마른 화분이 있으면 반투명 물뿌리개가 그 화분까지 날아감
      if (!drag && !busy && !seeding && !view.classList.contains("show")) {
        idle += dt;
        if (idle > 9) {
          idle = 0;
          const k = pots.findIndex((p) => p.stage < 4 && p.water < 1);
          if (k >= 0 && !pots.some((p) => p.stage < 4 && p.water >= 1)) ghostTo(k);
        }
      } else if (drag) idle = 0;
      // 나비·벌
      bugs.forEach((b) => {
        b.t += dt * b.sp;
        const x = (b.cx + Math.sin(b.t * 0.7 + b.ph) * b.ax) * W,
          y = (b.cy + Math.sin(b.t * 1.9 + b.ph) * b.ay) * H;
        b.el.style.transform = "translate(" + x + "px," + y + "px) scaleX(" + (Math.cos(b.t * 0.7 + b.ph) > 0 ? -1 : 1) + ") rotate(" + Math.sin(b.t * 9) * 8 + "deg)";
      });
    }
    /* ---------- 씨앗 고르기 ---------- */
    let seeding = null, // 씨앗 봉투 상자
      seedPrev = [];
    const seedTell = () => {
      U.$$(".gr-seed", seeding).forEach((b) => U.replay(b, "bump"));
      KP.voice.say("씨앗을 콕 심어 봐요!");
    };
    function openSeeds(say) {
      closeSeeds();
      seeding = U.el("div", "gr-seeds");
      // 꽃 2 + 열매 2 (지난번에 나온 것은 빼고)
      // 한 번에 보이는 그림은 한 화풍으로: 점토 그림이 있는 것만(하나도 없으면 전부). 꽃이 모자라면 지난번 것도 다시
      let all = FLOWERS.map((_, i) => i).filter((i) => KP.clayAll([FLOWERS[i][0]]));
      if (all.length < 4) all = FLOWERS.map((_, i) => i);
      const two = (fruit) => {
        const mine = all.filter((i) => !!FLOWERS[i][3] === fruit),
          fresh = mine.filter((i) => !seedPrev.includes(i));
        return fresh.length >= 2 ? U.sample(fresh, 2) : fresh.concat(U.sample(mine.filter((i) => !fresh.includes(i)), 2 - fresh.length));
      };
      const four = U.shuffle(two(false).concat(two(true)));
      seedPrev = four;
      four.forEach((i, k) => {
        const b = U.btn(KP.E(FLOWERS[i][0]) + "<span>" + FLOWERS[i][1] + "</span>", "gr-seed");
        b.style.setProperty("--i", k);
        ctx.tap(b, () => plant(i, b));
        seeding.appendChild(b);
      });
      scene.insertBefore(seeding, view);
      if (say) ctx.say(say);
      setHint();
    }
    function closeSeeds() {
      if (seeding) seeding.remove();
      seeding = null;
    }
    /** 고른 씨앗을 첫 빈 화분에 심음 → 다 심으면 물 주기 */
    function plant(kind, btn) {
      const i = pots.findIndex((p) => p.empty);
      if (i < 0 || !seeding) return;
      pots[i] = { stage: 0, water: 0, kind };
      savePots();
      U.replay(btn, "jump");
      A.sfx("drop");
      A.note(["C5", "E5", "G5"][i], { inst: "marimba", dur: 0.3, vol: 0.22 });
      fly(FLOWERS[kind][0], btn, potEls[i], 0.55);
      ctx.after(450, () => {
        renderPot(i, true);
        U.replay(potEls[i], "jump");
      });
      if (pots.some((p) => p.empty)) {
        KP.voice.say(FLOWERS[kind][1] + "!");
        return setHint();
      }
      closeSeeds();
      ctx.say(FLOWERS[kind][1] + "! 새 씨앗을 심었어요! 물을 주세요!");
      setHint();
      if (!drag) idle = 6; // 3초 뒤 물 주는 시늉(글을 못 읽어도 끌어야 하는 걸 알게)
    }
    /** 그림이 한 곳에서 다른 곳으로 날아감 (단위: 초) */
    function fly(em, from, to, sec) {
      const a = from.getBoundingClientRect(),
        b = to.getBoundingClientRect(),
        z = Math.min(a.width, 70);
      const f = U.el("div", "", KP.E(em));
      Object.assign(f.style, { position: "fixed", left: a.left + a.width / 2 - z / 2 + "px", top: a.top + a.height * 0.25 + "px", fontSize: z + "px", lineHeight: 1, zIndex: 90, pointerEvents: "none", transition: "transform " + sec + "s cubic-bezier(.4,-0.3,.6,1)" });
      document.body.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => (f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height * 0.4 - a.top - a.height * 0.25) + "px) scale(.6)")));
      setTimeout(() => f.remove(), sec * 1000 + 40);
    }

    /* ---------- 열매 따 주기 ---------- */
    let picking = null; // {pots:[번호], pal:요소, res}
    /** 배고픈 친구가 옴 → 열매를 모두 따 주면 끝 */
    function harvest(list) {
      const who = U.pick(HUNGRY);
      const pal = U.el("div", "gr-pal", KP.E(who[0]));
      scene.insertBefore(pal, can);
      A.sfx("boing");
      return new Promise((res) => {
        picking = { pots: list.slice(), pal, res, n: 0 };
        ctx.say(who[1] + "! 배고파요! 열매를 톡 따 주세요!");
        setHint();
      });
    }
    function pickOne(i) {
      const p = pots[i],
        k = picking;
      p.left = (p.left == null ? FRUITS : p.left) - 1;
      const pal = k.pal;
      renderPot(i);
      A.sfx("pop");
      A.note(A.SCALE[Math.min(7, k.n++)], { inst: "marimba", dur: 0.3, vol: 0.22 });
      fly(FLOWERS[p.kind][0], potEls[i], pal, 0.5);
      ctx.after(520, () => {
        U.replay(pal, "nom");
        A.noise({ dur: 0.09, vol: 0.1, bp: 700, q: 1.5 });
      });
      if (p.left <= 0) k.pots = k.pots.filter((x) => x !== i);
      if (k.pots.length) {
        if (k.n % 2) KP.voice.say("냠냠!");
        return setHint();
      }
      picking = null;
      ctx.hint(null);
      ctx.after(620, () => {
        Promise.all([ctx.wait(1300), KP.voice.say("냠냠! 고마워요!")]).then(() => {
          pal.classList.add("bye");
          setTimeout(() => pal.remove(), 700);
          k.res();
        });
      });
    }
    function clearPick() {
      picking = null;
      U.$$(".gr-pal", scene).forEach((e) => e.remove());
    }

    /** 화분 k 가 물을 다 먹음 */
    function wetDone(k) {
      savePots();
      renderPot(k);
      A.note("C6", { inst: "bell", dur: 0.4, vol: 0.15 });
      A.note("G6", { inst: "bell", dur: 0.5, vol: 0.12, when: 0.1 });
      if (picking) return; // 열매 따 주는 중에는 구름·안내 말이 끼어들지 않게 (물 준 것은 그대로 남음)
      // 돌봄 일 ☁️: 이번 꽃의 정해진 차례면 구름이 해님을 가림
      if (plan.cloud && !plan.cloudDone && !shade && pots[k].stage >= plan.cloudAt) {
        showShade();
        ctx.say("꿀꺽꿀꺽! 구름이 몰려와요! 쓱쓱 치워 봐요!");
        saidSun = true;
        setHint();
        return;
      }
      if (shade || catEl) return setHint(); // 돌봄 일이 먼저
      // 말풍선도 바꿈 (소리를 못 들어도 다음 할 일이 보이게)
      // (2026-11-09 콜드 리뷰) 물이 옆 화분으로 퍼져 화분 2~3개가 거의 동시에 다 먹으면 말이 0.1초 간격으로 겹쳐 끊겼음 → 잠깐 모아서 한 번만
      ctx.cancel(wetSayT);
      wetSayT = ctx.after(350, () => {
        if (shade || catEl || busy) return;
        // 옆 화분이 1초쯤 뒤에 마저 젖을 때 방금 한 같은 뜻의 말을 끊고 또 말하던 것 → 말하는 중이면 넘어감
        if (saidSun && KP.voice.busy()) return;
        if (pots.some((q) => q.stage < 4 && q.water < 1)) ctx.say(saidSun ? "꿀꺽꿀꺽! 촉촉해졌어요!" : "꿀꺽꿀꺽! 이제 해님을 눌러 주세요!");
        else ctx.say("꿀꺽꿀꺽! 이제 해님을 눌러 주세요!");
        saidSun = true;
      });
      setHint();
    }
    let wetSayT = 0;

    /* ---------- 돌봄 일 (꽃 한 송이마다 하나 이상: 구름 / 애벌레 / 둘 다 — 직전과 다르게) ---------- */
    let plan = {},
      lastPlan = "",
      shade = null,
      catEl = null;
    function newPlan() {
      const kinds = ["cloud", "bug", "both"].filter((k) => k !== lastPlan);
      const k = U.pick(kinds);
      lastPlan = k;
      plan = { kind: k, cloud: k !== "bug", bug: k !== "cloud", cloudAt: U.pick([0, 1]), cloudDone: false, bugDone: false };
    }
    newPlan();
    function showShade() {
      if (shade) return;
      shade = U.el("div", "gr-shade in", KP.E("☁️"));
      scene.insertBefore(shade, can);
      A.sfx("whoosh");

      let rub = 0,
        last = null,
        taps = 0;
      const push = (d) => {
        rub += d;
        shade.style.transform = "translateX(" + Math.min(70, rub * 0.35) + "px)";
        if (rub > 150 || taps >= 3) clearShade();
      };
      shade.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        A.unlock();
        idle = 0;
        last = [e.clientX, e.clientY];
        taps++;
        A.sfx("rub");
        try {
          shade.setPointerCapture(e.pointerId);
        } catch (_) {}
        push(40);
      });
      shade.addEventListener("pointermove", (e) => {
        if (!last || !shade) return;
        const d = Math.hypot(e.clientX - last[0], e.clientY - last[1]);
        last = [e.clientX, e.clientY];
        if (d > 2) {
          if (Math.random() < 0.15) A.sfx("rub");
          push(d);
        }
      });
      const up = () => (last = null);
      shade.addEventListener("pointerup", up);
      shade.addEventListener("pointercancel", up);
    }
    function clearShade() {
      if (!shade) return;
      const s = shade;
      shade = null;
      plan.cloudDone = true;
      s.classList.add("away");
      setTimeout(() => s.remove(), 600);
      A.sfx("whoosh");
      ["G5", "C6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.4, vol: 0.14, when: i * 0.1 }));
      U.replay(sun, "shine");
      ctx.say(pots.some((p) => p.stage < 4 && p.water >= 1) ? "해님이 반짝! 이제 해님을 눌러 주세요!" : "해님이 반짝! 또 물을 주세요!");
      setHint();
    }
    function showCat(i) {
      if (catEl) return;
      catEl = U.btn(KP.E("🐛"), "gr-cat");
      const s = scene.getBoundingClientRect(),
        r = potEls[i].getBoundingClientRect();
      catEl.style.left = r.left - s.left + r.width * 0.5 + "px";
      catEl.style.top = r.top - s.top + r.height * 0.08 + "px";
      scene.insertBefore(catEl, can);
      ctx.fast(catEl, () => {
        if (!catEl || catEl.classList.contains("fly")) return;
        const c = catEl;
        c.innerHTML = KP.E("🦋");
        c.classList.add("fly");
        plan.bugDone = true;
        A.sfx("sparkle");
        A.note("E6", { inst: "bell", dur: 0.5, vol: 0.15 });
        KP.voice.say("우와, 나비가 됐어요! 팔랑팔랑 날아요!");
        setTimeout(() => c.remove(), 1500);
        catEl = null;
        idle = 0;
        ctx.after(2600, () => {
          if (busy || catEl || shade) return;
          if (pots.some((p) => p.stage < 4 && p.water >= 1)) ctx.say("이제 해님을 눌러 주세요!");
          else ctx.say("또 물을 주세요!");
        });
        setHint();
      });
    }
    function clearCare() {
      if (shade) shade.remove();
      if (catEl) catEl.remove();
      shade = catEl = null;

    }
    ctx.growDbg = () => ({ seeding: !!seeding, picking: picking ? picking.pots : null, kinds: pots.map((p) => (p.empty ? null : FLOWERS[p.kind][1])), plan, shade: !!shade, cat: !!catEl, pots: pots.map((p) => [p.stage, Math.floor(p.water * 100) / 100]) }); // 점검용
    ctx.clearShade = clearShade; // 점검용

    let idle = 0;
    /** 목마른 화분까지 반투명 물뿌리개가 날아가 물 주는 법을 보여 줌 */
    function showHow() {
      const k = pots.findIndex((p) => !p.empty && p.stage < 4 && p.water < 1);
      if (k < 0) return;
      idle = 0;
      ghostTo(k);
    }
    const ghost = U.el("div", "gr-ghost", can.innerHTML);
    function ghostTo(k) {
      if (!ghost.animate) return;
      const s = scene.getBoundingClientRect(),
        c = can.getBoundingClientRect(),
        r = potEls[k].getBoundingClientRect();
      const x0 = c.left - s.left,
        y0 = c.top - s.top;
      const x1 = r.left - s.left + r.width * 0.5 - c.width * 0.9,
        y1 = r.top - s.top - c.height * 0.6;
      Object.assign(ghost.style, { left: x0 + "px", top: y0 + "px" });
      ghost.animate(
        [
          { transform: "translate(0,0)", opacity: 0 },
          { transform: "translate(0,0)", opacity: 0.6, offset: 0.15 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px)", opacity: 0.6, offset: 0.65 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0.6, offset: 0.75 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0.6, offset: 0.92 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0 },
        ],
        { duration: 2400, easing: "ease-in-out" }
      );
      for (let n = 0; n < 9; n++)
        ctx.after(1750 + n * 60, () => {
          if (!drag) drops.push({ x: r.left - s.left + r.width * (0.44 + Math.random() * 0.16), y: r.top - s.top + r.height * 0.02, vx: 0, vy: 60, life: 0.8 });
        });
      U.replay(can, "wig");
    }
    let D = 1;
    function fit() {
      const r = scene.getBoundingClientRect();
      D = Math.min(devicePixelRatio || 1, 2);
      fx.width = Math.round(r.width * D);
      fx.height = Math.round(r.height * D);
      fg.setTransform(D, 0, 0, D, 0, 0);
    }
    addEventListener("resize", () => ctx._active && fit());

    /* ---------- 나비 · 벌 ---------- */
    let bugs = [];
    function makeBugs() {
      bugs.forEach((b) => b.el.remove());
      const n = Math.min(5, 2 + Math.floor(garden().length / 3) + pots.filter((p) => p.stage >= 3).length);
      bugs = Array.from({ length: n }, (_, i) => {
        const el = U.el("div", "gr-bug", KP.E(i % 2 ? "🐝" : "🦋"));
        scene.insertBefore(el, fx);
        return { el, t: Math.random() * 10, sp: 0.6 + Math.random() * 0.5, ph: Math.random() * 6, cx: 0.2 + Math.random() * 0.6, cy: 0.3 + Math.random() * 0.15, ax: 0.3, ay: 0.1 };
      });
    }

    /* ---------- 해님 ---------- */
    ctx.fast(sun, async () => {
      if (busy) return;
      if (seeding) return seedTell();
      // 돌봄 일이 남았으면 해님이 아직 못 비춤
      if (shade) {
        U.replay(shade, "wig");
        ctx.say("구름이 몰려와요! 쓱쓱 치워 봐요!");
        return;
      }
      if (catEl) {
        U.replay(catEl, "wig");
        ctx.say("애벌레를 콕 눌러 봐요!");
        return;
      }
      U.replay(sun, "shine");
      ["C5", "E5", "G5", "C6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.6, vol: 0.14, when: i * 0.07 }));
      const ready = pots.map((p, i) => (p.stage < 4 && p.water >= 1 ? i : -1)).filter((i) => i >= 0);
      if (!ready.length) {
        if (pots.some((p) => p.stage < 4)) ctx.say("해님이 반짝! 그런데 먼저 물을 주세요!");
        else KP.voice.say("해님이 반짝반짝!");
        U.replay(can, "jump");
        return;
      }
      // 햇살
      const s = scene.getBoundingClientRect(),
        sr = sun.getBoundingClientRect();
      ready.forEach((i) => {
        const pr = potEls[i].getBoundingClientRect();
        const x1 = sr.left - s.left + sr.width / 2,
          y1 = sr.top - s.top + sr.height / 2,
          x2 = pr.left - s.left + pr.width / 2,
          y2 = pr.top - s.top + pr.height * 0.3;
        const len = Math.hypot(x2 - x1, y2 - y1),
          ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI - 90;
        const b = U.el("div", "gr-beam");
        Object.assign(b.style, { left: x1 - 40 + "px", top: y1 + "px", width: "80px", height: len + "px", transform: "rotate(" + ang + "deg)" });
        scene.appendChild(b);
        setTimeout(() => b.remove(), 1600);
      });
      busy = true;
      await ctx.wait(700);
      let bloomed = [];
      ready.forEach((i) => {
        const p = pots[i];
        p.stage = NEXT[p.stage] || 4;
        p.water = 0;
        renderPot(i, true);
        if (p.stage === 4) bloomed.push(i);
      });
      savePots();
      A.sfx("levelup");
      makeBugs();
      if (!bloomed.length) {
        const st = pots[ready[0]].stage;
        // 돌봄 일 🐛: 봉오리가 생기면 애벌레가 기어 옴
        const bud = pots.findIndex((p) => p.stage === 3);
        if (plan.bug && !plan.bugDone && bud >= 0) {
          busy = false;
          // (2026-11-09 콜드 리뷰) 예전엔 "봉오리가 생겼어요! 곧 꽃이 필 거예요!" 를 말하는 도중 0.9초 뒤 다음 말이 끊고 들어왔음
          //   → "봉오리가 생겼어요!" 를 다 말한 뒤(최소 0.9초) 애벌레가 오며 "애벌레를 콕 눌러 봐요!"
          const pl = plan;
          Promise.all([ctx.say("봉오리가 생겼어요!"), ctx.wait(900)]).then(() => {
            if (!ctx._active || catEl || plan !== pl || pl.bugDone || pots[bud].stage !== 3) return;
            showCat(bud);
            ctx.say("애벌레를 콕 눌러 봐요!");
            setHint();
          });
          return;
        }
        ctx.say(["", "싹이 났어요!", "잎이 쑥쑥 자랐어요!", "봉오리가 생겼어요! 곧 꽃이 필 거예요!"][st] + " 또 물을 주세요!");
        busy = false;
        setHint();
        return;
      }
      for (const i of bloomed) {
        const p = pots[i];
        const [em, name] = FLOWERS[p.kind];
        const g = garden();
        g.push({ e: em, n: name, d: KP.gate.monthDay(), t: Date.now() });
        KP.store.set("grow:garden", g);
        // 꽃가루 터짐 + 꽃이 살랑살랑
        puff(i, 40);
        potEls[i].classList.add("bloom");
        A.sfx("sparkle");
        updateGardenBtn();
        U.replay(bGarden, "bump");
      }
      rainbow();
      // 여러 송이가 함께 피어도 말은 한 번 (예전엔 송이마다 말해서 앞 말이 바로 끊김 — 2026-11-09 콜드 리뷰)
      const first = pots[bloomed[0]];
      const grown = isFruit(first) ? FLOWERS[first.kind][1] + "! 열매가 열렸어요!" : bloomMsg(FLOWERS[first.kind][1]);
      // 내가 키운 꽃을 볼 시간 (꽃을 콕 누르면 이름을 말함)
      await Promise.all([ctx.wait(3200), ctx.say(grown + " 내 정원에 심었어요.")]);
      const fruits = bloomed.filter((i) => isFruit(pots[i]));
      if (fruits.length) await harvest(fruits);
      ctx.round = (ctx.round || 0) + 1;
      const ok = await ctx.win({ big: ctx.round % 3 === 0, msg: grown });
      if (!ok) return;
      // 핀 꽃은 정원으로 날아가고 빈 화분 → 씨앗 고르기
      for (const i of bloomed) {
        const a = potEls[i].getBoundingClientRect(),
          b = bGarden.getBoundingClientRect();
        const f = U.el("div", "", KP.E(FLOWERS[pots[i].kind][0]));
        Object.assign(f.style, { position: "fixed", left: a.left + a.width * 0.2 + "px", top: a.top - a.height * 0.1 + "px", fontSize: a.width * 0.6 + "px", zIndex: 90, pointerEvents: "none", transition: "transform .9s cubic-bezier(.5,-0.3,.6,1)" });
        document.body.appendChild(f);
        requestAnimationFrame(() => requestAnimationFrame(() => (f.style.transform = "translate(" + (b.left - a.left - a.width * 0.2) + "px," + (b.top - a.top + a.height * 0.1) + "px) scale(.25)")));
        setTimeout(() => f.remove(), 950);
        potEls[i].classList.remove("bloom");
        pots[i] = newPot();
        renderPot(i);
      }
      savePots();
      A.sfx("whoosh");
      // 다음 꽃은 다른 돌봄 일 (남은 돌봄 일은 정리)
      clearCare();
      newPlan();
      busy = false;
      openSeeds("씨앗을 콕 심어 봐요!");
    });
    let busy = false;
    /** 꽃이 피면 하늘에 무지개가 뿅 */
    function rainbow() {
      U.$$(".gr-rainbow", scene).forEach((e) => e.remove());
      const r = U.el("img", "gr-rainbow");
      r.alt = "";
      r.src = "assets/clay/rainbow.webp";
      scene.insertBefore(r, sun);
      ["C5", "E5", "G5", "C6", "E6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.5, vol: 0.12, when: 0.25 + i * 0.09 }));
      ctx.after(4300, () => r.remove());
    }

    /* ---------- 내 정원 ---------- */
    ctx.tap(bGarden, () => {
      A.sfx("open");
      const g = garden();
      view.innerHTML = "";
      const top = U.el("div", "gr-vtop");
      const back = U.btn(KP.ui("undo", "↩️") + " 돌아가기", "btn");
      top.append(back, U.el("div", "", KP.E("🌼") + " 내 정원 · " + g.length + "개"));
      // 여름 밭 그림 위의 정원: 꽃은 아래 풀밭부터 크게 심음 (꽃이 많아지면 조금씩 작게, 넘치면 위로 스크롤)
      const gcls = KP.clayCls(g.map((f) => f.e)); // 점토 그림이 없는 꽃이 하나라도 있으면 정원은 모두 같은 화풍으로
      const nb = Math.min(4, 1 + Math.floor(g.length / 4));
      for (let k = 0; k < nb; k++) {
        const b = U.el("div", "gr-vbug", KP.E(k % 2 ? "🐝" : "🦋"));
        b.style.setProperty("--d", 9 + k * 2.5 + "s");
        b.style.setProperty("--dl", -k * 3.1 + "s");
        view.appendChild(b);
      }
      const scroll = U.el("div", "gr-vscroll");
      const grid = U.el("div", "gr-vgrid" + (g.length > 80 ? " many" : ""));
      scroll.appendChild(grid);
      const fs = g.length > 80 ? 48 : g.length > 40 ? 62 : g.length > 16 ? 84 : 112;
      grid.style.setProperty("--fs", fs + "px");
      if (!g.length) grid.appendChild(U.el("div", "gr-vempty", "아직 핀 꽃이 없어요. 물을 주고 해님을 눌러 꽃을 피워요!"));
      requestAnimationFrame(() => (scroll.scrollTop = scroll.scrollHeight));
      g.forEach((f, i) => {
        const c = U.el("div", "gr-vf", KP.E(f.e, gcls) + "<small>" + (f.d || "") + "</small>");
        c.style.setProperty("--i", Math.min(i, 60));
        c.addEventListener("pointerdown", () => {
          U.replay(c, "jump");
          A.note(A.SCALE[i % 8], { inst: "bell", dur: 0.4, vol: 0.2 });
          KP.voice.say(f.n + "!"); // 날짜는 화면에만(숫자 날짜는 자연 음성이 없음)
        });
        grid.appendChild(c);
      });
      view.append(top, scroll);
      view.classList.add("show");
      KP.voice.say(g.length ? "내 정원에 꽃이 피었어요!" : "아직 핀 꽃이 없어요. 꽃을 피워 봐요!"); // 송이 수는 화면 위에
      back.addEventListener("click", () => {
        A.sfx("back");
        view.classList.remove("show");
      });
    });

    function setHint() {
      if (picking) ctx.hint(() => (picking ? potEls[picking.pots[0]] : null), "열매를 톡 따 주세요!");
      else if (seeding) ctx.hint(() => (seeding ? seeding.children[0] : null), "씨앗을 콕 심어 봐요!");
      else if (catEl) ctx.hint(() => catEl, "애벌레를 콕 눌러 봐요!");
      else if (shade) ctx.hint(() => shade, "쓱쓱 치워 봐요!");
      else if (pots.some((p) => p.stage < 4 && p.water >= 1)) ctx.hint(() => sun, "해님을 눌러요!");
      else ctx.hint(() => can, "물뿌리개를 화분으로 끌어 와요!", { dest: () => potEls[pots.findIndex((p) => p.stage < 4 && p.water < 1)] });
    }
    ctx.begin = () => {
      busy = false;
      // 꽃이 핀 직후 나가서 '꽃 핀 상태'로 굳은 화분은 새 씨앗으로 (꽃은 이미 정원에 저장됨)
      if (pots.some((p) => p.stage >= 4)) {
        pots = pots.map((p) => (p.stage >= 4 ? newPot() : p));
        savePots();
      }
      view.classList.remove("show");
      potEls.forEach((el) => el.classList.remove("bloom"));
      clearCare();
      clearPick();
      closeSeeds();
      newPlan();
      // 이미 봉오리까지 자란 화분이 있으면 애벌레 차례는 지나간 것으로
      if (pots.some((p) => p.stage >= 3)) plan.bugDone = true;
      idle = 0;
      if (!ghost.parentNode) scene.insertBefore(ghost, fx);
      renderAll();
      updateGardenBtn();
      requestAnimationFrame(() => {
        fit();
        makeBugs();
        ctx.loop((dt) => step(dt));
      });
      const any = pots.some((p) => p.stage > 0);
      if (pots.some((p) => p.empty)) return openSeeds("씨앗을 콕 심어 봐요!");
      idle = 5;
      ctx.say(any ? "꽃이 자라고 있어요! 물을 주고 해님을 눌러요." : "물뿌리개를 끌어서 화분에 물을 주세요!");
      setHint();
    };
  },
  start(ctx) {
    ctx.begin();
  },
});

;

/* ==== js/games/make/icecream.js ==== */
/* 아이스크림 가게 — 손님 동물의 주문대로 아이스크림 만들기 (2026-12-25 점토 디오라마로 화면을 다시 만듦)
   1단계: "딸기 주세요!"(맛 하나, 개수는 마음대로) — 가끔 자유 주문(아무거나 → 축하는 하되 열쇠 별 없음)
   2단계: "딸기 두 개 주세요!"(맛 하나·개수) / 3단계: 맛 두 가지(각 1~2개)
   4단계: 맛 두 가지 + 콘·컵, 토핑 주문 (예전 3단계 — 3~4세에 한 번에 오르면 벅차서 나눔, 2026-11-08)
   - 화면: 손님이 계산대 뒤, 큰 콘(콘 꽂이)·컵이 가운데 앞, 맛 통 6개, 토핑 그릇, 종(드리기). 자리는 layout() 이 정함
   - 통을 누르면 덩이가 날아와 쌓임(최대 5개, 높아지면 저절로 조금 작아짐) / 덩이를 콕 누르면 그 통으로 돌아감
   - 종을 땡 → 손님이 한 입씩 먹고 웃긴 일 하나(머리에 덩이 모자 / 머리가 띵 / 볼 빵빵)
   - (2026-12-24, 실제 사용 틀림 64% 원인 고침) 담는 대로 주문 그림에 ✓ / 잘못 담은 덩이는 콕 눌러 바로 빼기 /
     두 가지 맛일 때 개수는 그 맛끼리 셈 / 빈 콘에 토핑·드리기, 같은 것을 또 드린 것은 틀림으로 세지 않음
   - 그림: assets/icecream (사자·코끼리·토끼는 assets/pizza). 덩이 여섯 색은 크림색 한 장을 물들여 구운 것
   - 📸 → 내 작품(kind "icecream") */
"use strict";
KP.game({
  id: "icecream",
  icon: "🍦",
  name: "아이스크림 가게",
  cat: "make",
  levels: 4,
  score: "🍦",
  bubble: false, // 주문은 손님 말풍선 그림으로 (누르면 다시 읽어 줌)
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("icecream", `
      .ic{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#f0bb8b;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .ic img{display:block;pointer-events:none;-webkit-user-drag:none}
      .ic-wall{position:absolute;left:0;right:0;top:0;background:url(assets/icecream/wall-l.webp) 50% 22%/cover}
      .ic.tall .ic-wall{background:url(assets/icecream/wall-p.webp) 50% 30%/cover}
      .ic-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,240,215,.16) 40%,rgba(120,60,20,.2))}
      .ic-top{position:absolute;left:0;right:0;background:url(assets/icecream/counter.webp) 0 0/100% 100%;box-shadow:inset 0 3px 0 rgba(255,246,225,.65)}
      .ic-front{position:absolute;left:0;right:0;bottom:0;background:url(assets/icecream/front.webp) 0 0/100% auto #c9793f}
      /* 손님: 계산대 끝선에서 잘리는 칸 안에서 쏙 올라옴 */
      .ic-cust{position:absolute;-webkit-clip-path:inset(-60% -40% 0);clip-path:inset(-60% -40% 0);pointer-events:none}
      .ic-cs{transition:opacity .3s}
      .ic-cs.off{opacity:0}
      .ic-animal{position:absolute;bottom:0;left:50%;transition:transform .5s cubic-bezier(.25,1.45,.5,1)}
      .ic-animal.away{transform:translateY(106%);transition:transform .32s ease-in}
      .ic-body{position:absolute;inset:0;transform-origin:50% 100%;animation:icBreath 3.4s ease-in-out infinite}
      @keyframes icBreath{50%{transform:scale(.993,1.018)}}
      .ic-body img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .ic-body img.on{opacity:1}
      .ic-body svg{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .ic-body.blink svg{opacity:1}
      .ic-body.bite{animation:icBite .3s ease-in-out}
      @keyframes icBite{40%{transform:scale(1.07,.92)}}
      .ic-body.cold{animation:icCold .09s linear infinite}
      @keyframes icCold{0%{transform:translateX(-1.6%)}50%{transform:translateX(1.6%)}}
      .ic-body.puff{animation:none;transition:transform .7s cubic-bezier(.3,1.3,.5,1);transform:scale(1.2,1.03)}
      .ic-body.laugh{animation:icLaugh .34s ease-in-out infinite}
      @keyframes icLaugh{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg) scale(1.02,.98)}}
      /* 주문 카드: 크림색 점토 말풍선. 글 못 읽는 아이가 그림만 보고 맞히게 개수만큼, 크게 */
      .ic-bub{position:absolute;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;background:#fffaf0;border-radius:26px;padding:8px 10px;
        box-shadow:0 6px 0 #e7cfa8,0 12px 14px rgba(80,40,10,.24),inset 0 3px 0 #fff;color:#5b3a24;font-size:var(--fs);line-height:1.2;text-align:center;cursor:pointer}
      .ic-bub.pop{animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
      .ic-bub::after{content:"";position:absolute;left:-15px;top:62%;border:10px solid transparent;border-right:16px solid #fffaf0;border-left:0}
      .ic-ord,.ic-ord .fl{display:flex;align-items:center;justify-content:center;gap:8px}
      .ic-ord .col{display:flex;flex-direction:column;gap:8px}
      .ic-ord .fl{justify-content:flex-start}
      .ic-ord .ex{border-left:3px dashed #e3c699;padding-left:8px}
      .ic-ord .pc{position:relative;display:flex;align-items:center;justify-content:center;width:var(--ic);height:var(--ic);border-radius:18px;background:#f6e8cd;transition:background .2s}
      .ic-ord .pc img{width:92%;height:92%;object-fit:contain}
      .ic-ord .pc.ok{background:#bfe8a6}
      .ic-ord .pc.ok::after{content:"✓";position:absolute;right:-6px;bottom:-5px;width:var(--tk);height:var(--tk);border-radius:50%;background:#2f9e4f;color:#fff;font-size:calc(var(--tk) * .7);line-height:var(--tk);text-align:center;box-shadow:0 2px 0 #1d7f45;animation:popIn .3s}
      .ic-ord .pc.ask{animation:icAsk .6s ease-in-out 3}
      @keyframes icAsk{50%{transform:scale(1.18)}}
      .ic-bub > span{word-break:keep-all;text-wrap:balance}
      .ic-bub.mini > span{position:absolute;opacity:0}
      .ic-free{position:relative;font-size:calc(var(--ic) * .37);width:1.4em;height:2.7em}
      .ic-free .ice{position:absolute;left:.2em;bottom:0}
      .ic-free .hrt{position:absolute;right:-.72em;top:.6em;width:.8em}
      /* 아이스크림: 1em = 덩이 그림 한 칸. 밑(0,0) = 바닥 가운데 */
      .ice{position:relative;width:1em;height:0}
      .ice img{position:absolute;width:100%;height:100%;left:0;top:0}
      .ice > *{position:absolute}
      .ic-cone{position:absolute;z-index:4;width:0;height:0;transition:transform .55s cubic-bezier(.45,-.1,.4,1),opacity .15s}
      .ic-stack{position:absolute;left:-.5em;bottom:0;transform-origin:50% 100%;transition:transform .3s cubic-bezier(.3,1.3,.5,1)}
      .ic-cone .sc{cursor:pointer;-webkit-tap-highlight-color:transparent}
      .ic-cone .sc.bad{animation:icBad .5s ease-in-out 4}
      @keyframes icBad{25%{transform:translateX(-.06em)}75%{transform:translateX(.06em)}}
      .ic-cone .new{animation:popIn .3s cubic-bezier(.2,1.5,.4,1)}
      .ic-hold{position:absolute;width:0;height:0;transition:transform .3s cubic-bezier(.3,1.3,.5,1);pointer-events:none}
      .ic-hold img{position:absolute;left:-.46em;bottom:0;width:.92em}
      .ic-hold.b{z-index:3}.ic-hold.f{z-index:5}
      .ic-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(74,36,10,.42),rgba(74,36,10,.2) 60%,transparent)}
      .ic-hold .ic-sh{left:-.5em;width:1.16em;height:.26em;bottom:-.08em}
      /* 만질 물건 */
      .ic-b{position:absolute;z-index:2;background:none;padding:0;border:0;color:#5b3a24;font-size:var(--fs);line-height:1;-webkit-tap-highlight-color:transparent;transition:transform .09s}
      /* 보이는 것보다 넉넉하게 눌림 (작은 폰) */
      .ic-b::after{content:"";position:absolute;inset:-4px}
      .ic.tall .ic-b.lab:not(.serve)::after{inset:-4px -14px}
      .ic-b:active{transform:scale(.92)}
      .ic-b > img{position:absolute;left:50%;top:0;height:100%;width:100%;object-fit:contain;object-position:50% 100%;transform:translateX(-50%)}
      .ic-b > .ic-sh{left:8%;right:0;bottom:-3%;height:20%}
      .ic-b > span{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);background:#fff7e3;border-radius:12px;padding:4px 9px 3px;box-shadow:0 2px 0 rgba(90,45,10,.28);white-space:nowrap}
      .ic-b.lab > img{height:80%}
      .ic-b.lab > .ic-sh{bottom:14%}
      .ic-b.lab > span{bottom:0}
      .ic-b.sel::before{content:"";position:absolute;inset:-2px 0 8%;border-radius:22px;background:rgba(255,248,214,.92);box-shadow:0 0 0 4px #ffcb2e,0 5px 0 4px #d99b00}
      .ic-b.ui{border-radius:20px;background:#fff7e3;box-shadow:0 5px 0 #dcbd8d,0 8px 10px rgba(80,40,10,.2)}
      .ic-b.ui .eui{position:absolute;left:50%;top:9%;height:52%;width:60%;transform:translateX(-50%);object-position:50% 50%}
      .ic-b.ui > span{background:none;box-shadow:none;bottom:7%;padding:0}
      .ic-b.call{animation:icAsk .6s ease-in-out 3;z-index:6}
      .ic-b.serve > span{background:#2f9e4f;color:#fff;box-shadow:0 3px 0 #1d7f45;font-size:1.12em}
      .ic-b.serve.ready > img{animation:icRing .8s ease-in-out infinite}
      @keyframes icRing{0%,100%{transform:translateX(-50%) rotate(0)}15%,45%{transform:translateX(-50%) rotate(-7deg)}30%,60%{transform:translateX(-50%) rotate(7deg)}75%{transform:translateX(-50%)}}
      .ic-b.serve.ready::before{content:"";position:absolute;inset:-6%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,236,120,.95),rgba(255,214,60,.5) 60%,transparent)}
      /* 오른쪽 나무 선반(가로 화면) */
      .ic-shelf{position:absolute;z-index:1;border-radius:26px;background:linear-gradient(90deg,#c98748,#dba063 12%,#d99c5e 88%,#b87338);box-shadow:0 6px 0 #9a5c2a,0 12px 14px rgba(80,40,10,.25),inset 0 3px 0 rgba(255,235,200,.55)}
      .ic-shelf i{position:absolute;left:10px;right:10px;border-radius:16px;background:linear-gradient(#a9652f,#c07d42 30%,#cf9052);box-shadow:inset 0 6px 8px rgba(70,30,5,.35),0 4px 0 #ecc088}
      .ic.tall .ic-shelf{display:none}
      .ic-fx{position:absolute;z-index:7;pointer-events:none;will-change:transform}
      .ic-photo{border:8px solid #fff;box-sizing:border-box}
    `);

    /* 맛: 이름, 덩이 색 (바닐라는 흰 크림, 바나나는 샛노랑 — 둘이 헷갈리지 않게) */
    const FLAVORS = [
      ["딸기", [250, 146, 172]], ["초코", [140, 82, 50]], ["바닐라", [255, 247, 226]],
      ["민트", [128, 226, 190]], ["포도", [172, 130, 232]], ["바나나", [255, 214, 40]],
    ];
    /* 손님: d 그림 폴더, k 키 비율, a 가로/세로, mouth 벌린 입, top 정수리(덩이 모자 자리), lid 눈꺼풀 색, eyes [x,y,반지름] — 모두 그림 안 비율 */
    const WHO = {
      곰: { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], top: [0.5, 0.1], lid: "#b3734f", eyes: [[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]] },
      강아지: { f: "icecream/dog", k: 0.85, a: 480 / 401, mouth: [0.52, 0.53], top: [0.5, 0.05], lid: "#f0ab5e", eyes: [[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]] },
      사자: { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], top: [0.52, 0.1], lid: "#f0b843", eyes: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]] },
      코끼리: { f: "pizza/elephant", k: 0.85, a: 480 / 372, mouth: [0.55, 0.57], top: [0.5, 0.07], lid: "#84b0c5", eyes: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]] },
      토끼: { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], top: [0.53, 0.3], lid: "#f5d2ae", eyes: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]] },
    };
    const POSES = ["wait", "open", "chew", "wow", "yum", "full"];

    /* ---------- 그림 준비 ---------- */
    // 맛별 덩이(sc0~5)·통(tub0~5)·토핑 그릇·앞면은 미리 구운 그림 (굽기 tools/out/newgames4/rev-A/bake-ice.js·.py)
    // — 예전에는 열 때마다 코드로 물들여서 느린 기기에서 1초쯤 멈췄음
    const D = "assets/icecream/", PIC = {};
    for (const n of ["cone", "cup", "cherry", "sprinkles", "chips", "bell", "heart", "sc0", "sc1", "sc2", "sc3", "sc4", "sc5", "tub0", "tub1", "tub2", "tub3", "tub4", "tub5"]) PIC[n] = D + n + ".webp";
    Object.assign(PIC, { cupF: D + "cup-f.webp", bowl: "assets/pizza/bowl.webp", bowlF: D + "bowl-f.webp", bSprinkle: D + "b-sprinkle.webp", bChip: D + "b-chip.webp", bCherry: D + "b-cherry.webp" });
    const RAW = {}; // 사진 찍을 때 쓰는 그림 (찍을 때 불러옴)
    const mk = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
    const load = (src) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => {
          const c = mk(400, 400), x = c.getContext("2d"); // 그림이 없어도 놀이는 멈추지 않게
          x.fillStyle = "#e6d5b8";
          x.arc(200, 200, 180, 0, 7);
          x.fill();
          res(c);
        };
        im.src = src;
      });
    // 그림을 미리 풀어 둠 (화면 밖에서 풀어 여는 순간 멈칫하지 않음). 하나가 안 와도 놀이는 시작
    const ready = Promise.race([
      Promise.all(Object.values(PIC).map((s) => Object.assign(new Image(), { src: s }).decode().catch(() => 0))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);

    /* ---------- 아이스크림 모양 (단위: 덩이 그림 한 칸 = 1, 밑에서 위로) ---------- */
    const STEP = 0.46; // 덩이 하나가 더 높아지는 만큼
    const CONT = { cone: { s: 1.16, b: 0.06, y0: 0.83 }, cup: { s: 1.14, b: -0.085, y0: 0.53 } }; // s 그릇 칸, b 그릇 밑, y0 첫 덩이 칸의 밑
    const iceTop = (s) => CONT[s.cont].y0 + (s.scoops.length ? 0.9 + (s.scoops.length - 1) * STEP + (s.cherry ? 0.32 : 0) : 0.35);
    const box = (cls, src, l, b, w, h, more = "") => '<div class="' + cls + '" ' + more + ' style="left:' + l + "em;bottom:" + b + "em;width:" + w + "em;height:" + (h || w) + 'em"><img src="' + src + '" alt="" draggable="false">';
    function iceHTML(s, fresh) {
      const C = CONT[s.cont], l = 0.5 - C.s / 2;
      let h = box("ct", PIC[s.cont], l, C.b, C.s) + "</div>";
      s.scoops.forEach((f, i) => {
        h += box("sc", PIC["sc" + f], 0, C.y0 + i * STEP, 1, 1, 'data-i="' + i + '"');
        for (const t of ["sprinkle", "chip"])
          if (s[t]) h += '<img class="' + (fresh === t ? "new" : "") + '" src="' + PIC[t === "chip" ? "chips" : "sprinkles"] + '" alt="" style="left:.2em;top:' + (t === "chip" ? 0.2 : 0.17) + 'em;width:.6em;height:.5em">';
        h += "</div>";
      });
      if (s.cont === "cup") h += box("ctf", PIC.cupF, l, C.b, C.s, 0, "") .replace('class="ctf"', 'class="ctf" data-f="1"').replace('style="', 'style="pointer-events:none;') + "</div>";
      if (s.cherry && s.scoops.length) h += box("chr" + (fresh === "cherry" ? " new" : ""), PIC.cherry, 0.3, C.y0 + (s.scoops.length - 1) * STEP + 0.85, 0.4).replace('style="', 'style="pointer-events:none;') + "</div>";
      return '<div class="ice">' + h + "</div>";
    }
    /** 사진용: 같은 모양을 캔버스에 (x,y = 밑 가운데, S = 덩이 한 칸) */
    function paintIce(g, s, X, Y, S) {
      const C = CONT[s.cont];
      const put = (im, l, b, w, h = w) => g.drawImage(im, X + (l - 0.5) * S, Y - (b + h) * S, w * S, h * S);
      const cont = (im) => put(im, 0.5 - C.s / 2, C.b, C.s);
      if (s.cont === "cone") g.drawImage(RAW.bowl, X - 0.46 * S, Y - 0.76 * S, 0.92 * S, 0.76 * S);
      cont(RAW[s.cont]);
      s.scoops.forEach((f, i) => {
        const b = C.y0 + i * STEP;
        put(RAW["sc" + f], 0, b, 1);
        if (s.sprinkle) put(RAW.sprinkles, 0.2, b + 0.33, 0.6, 0.5);
        if (s.chip) put(RAW.chips, 0.2, b + 0.3, 0.6, 0.5);
      });
      if (s.cont === "cup") cont(RAW.cupF);
      else g.drawImage(RAW.bowlF, X - 0.46 * S, Y - 0.76 * S, 0.92 * S, 0.76 * S);
      if (s.cherry && s.scoops.length) put(RAW.cherry, 0.3, C.y0 + (s.scoops.length - 1) * STEP + 0.85, 0.4);
    }

    /* ---------- 화면 ---------- */
    const shop = U.el("div", "ic");
    const wall = U.el("div", "ic-wall"), top = U.el("div", "ic-top"), front = U.el("div", "ic-front");
    const cust = U.el("div", "ic-cust");
    const animal = U.el("div", "ic-animal away");
    const custSh = U.el("div", "ic-sh ic-cs off");
    const body = U.el("div", "ic-body");
    animal.appendChild(body);
    cust.appendChild(animal);
    const bub = U.el("div", "ic-bub");
    const holdB = U.el("div", "ic-hold b"), holdF = U.el("div", "ic-hold f");
    const cone = U.el("div", "ic-cone");
    const stack = U.el("div", "ic-stack");
    cone.appendChild(stack);
    const shelf = U.el("div", "ic-shelf", "<i></i><i></i><i></i>");
    const rowFl = U.el("div", "ic-fl");
    shop.append(wall, top, front, custSh, cust, shelf, rowFl, bub, holdB, cone, holdF);
    bub.style.display = "none";
    ctx.body.appendChild(shop);

    let st = { cont: "cone", scoops: [], sprinkle: false, cherry: false, chip: false };
    let order = null,
      who = null,
      takes = 0, // 이번 손님에게 뺀 스쿱 수 (아무 맛이나 담았다 뺐다 하며 ✓ 를 찾으면 열쇠 별 없음)
      lastBad = "", // 마지막으로 틀리게 드린 모양 (그대로 또 드리면 다시 세지 않음)
      busy = false,
      unsavedPic = false;
    const V = { S: 100, H: 300 }; // S 덩이 한 칸(px), H 아이스크림이 쓸 수 있는 높이
    /** 높이 쌓이면 조금 작게 */
    function fit() {
      const k = Math.min(1, V.H / (iceTop(st) * V.S)), t = "scale(" + k.toFixed(3) + ")";
      stack.style.transform = holdB.style.transform = holdF.style.transform = t;
      V.k = k;
    }
    function draw(fresh) {
      stack.innerHTML = iceHTML(st, fresh);
      const sh = '<div class="ic-sh"></div>';
      holdB.innerHTML = sh + (st.cont === "cone" ? '<img src="' + PIC.bowl + '" alt="">' : "");
      holdF.innerHTML = st.cont === "cone" ? '<img src="' + PIC.bowlF + '" alt="">' : "";
      fit();
      unsavedPic = true;
    }
    const scEl = (i) => cone.querySelector('.sc[data-i="' + i + '"]');
    /** 덩이가 통에서 콘 위로 포물선 → 철퍼덕 통통 */
    function dropIn(i, from) {
      const el = scEl(i);
      if (!el || !el.animate) return;
      el.style.pointerEvents = "none"; // 날아오는 동안에는 눌리지 않음
      ctx.after(520, () => (el.style.pointerEvents = ""));
      const a = from.getBoundingClientRect(), b = el.getBoundingClientRect(), k = V.k || 1;
      const dx = (a.left + a.width / 2 - b.left - b.width / 2) / k, dy = (a.top + a.height * 0.35 - b.top - b.height / 2) / k;
      const up = Math.min(dy, 0) - V.S * 0.55;
      el.style.transformOrigin = "50% 90%";
      el.animate(
        [
          { transform: `translate(${dx}px,${dy}px) scale(.75)`, easing: "cubic-bezier(.2,.6,.5,1)" },
          { transform: `translate(${dx * 0.45}px,${up}px) scale(1.04)`, offset: 0.32, easing: "cubic-bezier(.5,0,.9,.6)" },
          { transform: "translate(0,0) scale(1)", offset: 0.55 },
          { transform: "scale(1.14,.8)", offset: 0.66 },
          { transform: "scale(.95,1.07)", offset: 0.8 },
          { transform: "scale(1.03,.97)", offset: 0.9 },
          { transform: "none" },
        ],
        { duration: 520 }
      );
    }
    /** 잠깐 날아가는 조각 (끝나면 지움) */
    function fly(src, size, frames, opt) {
      const im = U.el("img", "ic-fx");
      im.src = src;
      im.alt = "";
      Object.assign(im.style, { left: -size / 2 + "px", top: -size / 2 + "px", width: size + "px", height: size + "px" });
      shop.appendChild(im);
      const done = () => im.remove();
      if (im.animate) im.animate(frames, Object.assign({ duration: 500, fill: "forwards" }, opt)).onfinish = opt && opt.keep ? null : done;
      else done();
      return im;
    }
    const at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    const spot = (el, fx = 0.5, fy = 0.5) => {
      const r = el.getBoundingClientRect(), o = shop.getBoundingClientRect();
      return [r.left - o.left + r.width * fx, r.top - o.top + r.height * fy];
    };

    /* ---------- 자리 잡기 ---------- */
    const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    let grid = [1, 1, 0]; // 주문 그림: 줄 수, 칸 수, 콘·토핑 칸이 따로 있나 (그림 크기를 정함)
    function layout() {
      const W = shop.clientWidth, H = shop.clientHeight;
      if (!W || !H) return;
      const tall = W / H < 1.05, gap = U.clamp(Math.min(W, H) * 0.014, 5, 12);
      shop.classList.toggle("tall", tall);
      const edge = Math.round(H * (tall ? (H < 620 ? 0.25 : 0.26) : H < 380 ? 0.46 : 0.42)), fr = Math.round(H * (tall ? 0.028 : 0.055));
      place(wall, 0, 0, W, edge);
      wall.style.width = "";
      place(top, 0, edge, W, H - edge - fr);
      top.style.width = "";
      Object.assign(front.style, { height: fr + 1 + "px" });
      shop.style.setProperty("--fs", U.clamp(Math.min(W, H * 1.4) * 0.024, 12, 21) + "px");
      let cx, base, cw;
      if (tall) {
        // 위: 손님 + 주문 / 가운데: 콘(양옆에 그릇) / 아래: 맛 통 3칸 2줄 / 맨 아래: 빼기·사진·종
        const wide = W >= 700, cuW = W * (wide ? 0.45 : 0.41); // wide = 태블릿 세로: 통 6개를 한 줄로 → 콘이 커짐
        V.ch = Math.min(edge * 0.92, cuW / 1.05);
        place(cust, 0, 0, cuW, edge);
        place(bub, cuW + 8, 8, W - cuW - 16, edge - 22);
        const side = U.clamp(W * 0.215, 74, 170), y0 = edge + gap * 1.6;
        const acH = U.clamp(H * 0.112, 58, 116), n = wide ? 6 : 3, rows = 6 / n, tubH = Math.min(H * (H < 620 ? 0.126 : 0.145), ((W - gap) / n - gap) * 0.95);
        const yAc = H - fr - acH + 2, yTub = yAc - tubH * rows - gap * (rows + 0.6), mid = yTub - gap - y0;
        flBtns.forEach((b, i) => place(b, gap + (i % n) * ((W - gap) / n), yTub + Math.floor(i / n) * (tubH + gap), (W - gap) / n - gap, tubH));
        const h2 = Math.min((mid - gap) / 2, side * 1.25), h3 = Math.min((mid - gap * 2) / 3, side * 1.1);
        ctBtns.forEach((b, i) => place(b, gap, y0 + i * (h2 + gap), side, h2));
        tpBtns.forEach((b, i) => place(b, W - side - gap, y0 + i * (h3 + gap), side, h3));
        const u = Math.min(W * 0.24, 150);
        place(bUndo, gap, yAc, u, acH - 8);
        place(bPic, gap * 2 + u, yAc, u, acH - 8);
        place(bServe, gap * 3 + u * 2, yAc - 10, W - u * 2 - gap * 4, acH + 6);
        cx = W / 2;
        base = yTub - gap * 0.4;
        cw = W - side * 2 - gap * 4;
        V.H = base - edge + H * 0.035;
      } else {
        // 왼쪽: 손님 + 주문, 그 앞에 맛 통 / 가운데: 큰 콘 / 오른쪽: 나무 선반
        const L = W * 0.485, R = W * 0.25, x0 = gap * 1.2;
        const cuW = Math.min(L * 0.45, edge * 1.08);
        V.ch = Math.min(edge * 0.93, cuW / 1.02);
        place(cust, 0, 0, cuW, edge);
        place(bub, cuW + 14, gap, L - cuW - 14, edge - gap - (H < 380 ? 9 : 16));
        const y0 = edge + gap, th = (H - fr * 0.5 - y0 - gap) / 2, tw = (L - x0) / 3;
        flBtns.forEach((b, i) => place(b, x0 + (i % 3) * tw, y0 + Math.floor(i / 3) * (th + gap), tw - gap * 0.6, th));
        const sx = W - R - gap, sy = gap, sh = H - gap * 2 - 6, rh = (sh - gap * 5) / 4;
        place(shelf, sx, sy, R, rh * 3 + gap * 3.6);
        U.$$("i", shelf).forEach((e, i) => Object.assign(e.style, { top: gap * 0.9 + i * (rh + gap * 0.9) + "px", height: rh - 2 + "px" }));
        const cell = (b, c, r, n = 2) => place(b, sx + 14 + c * ((R - 24) / n), sy + gap * 1.2 + r * (rh + gap * 0.9), (R - 24) / n - 8, rh - gap * 0.9);
        ctBtns.forEach((b, i) => cell(b, i, 0));
        cell(tpBtns[0], 0, 1);
        cell(tpBtns[1], 1, 1);
        cell(tpBtns[2], 0, 2);
        cell(bUndo, 1, 2);
        const by = H - gap - rh - 2;
        place(bPic, sx, by + 2, R * 0.33, rh * 0.95);
        place(bServe, sx + R * 0.36, by, R * 0.64, rh);
        cw = sx - L - gap * 2;
        cx = L + gap + cw / 2;
        base = H - fr * 1.1;
        V.H = base - H * 0.03;
      }
      V.S = Math.min(cw / 1.12, V.H / 2.05);
      for (const e of [cone, holdB, holdF]) Object.assign(e.style, { left: cx + "px", top: base + "px", fontSize: V.S + "px" });
      if (who) seat();
      const bh = parseFloat(bub.style.height), bw = parseFloat(bub.style.width) - 24, mini = bh < 165;
      bub.classList.toggle("mini", mini); // 폰 가로: 글은 빼고 그림을 크게 (말로 들려줌)
      const [r, c, x] = grid, fs = parseFloat(shop.style.getPropertyValue("--fs"));
      const ic = Math.floor(U.clamp(Math.min((bw - (c - 1) * 8 - x * 11) / c, (bh - 20 - (mini ? 0 : fs * 2.4 + 9) - (r - 1) * 8) / r), 34, 150));
      shop.style.setProperty("--ic", ic + "px");
      shop.style.setProperty("--tk", U.clamp(ic * 0.36, 18, 32) + "px");
      fit();
    }
    function seat() {
      const w = WHO[who[0]], h = V.ch * w.k;
      Object.assign(animal.style, { height: h + "px", width: h * w.a + "px", marginLeft: (-h * w.a) / 2 + "px" });
      const cw = parseFloat(cust.style.width), e = parseFloat(cust.style.height);
      place(custSh, cw / 2 - h * w.a * 0.42, e - h * 0.045, h * w.a * 0.92, h * 0.11);
    }
    if (window.ResizeObserver) new ResizeObserver(layout).observe(shop);
    else window.addEventListener("resize", layout);

    /* ---------- 손님 표정 ---------- */
    let picsOf = {};
    function getPics(name) {
      return (picsOf[name] = picsOf[name] || POSES.map((p) => {
        const im = U.el("img");
        im.src = "assets/" + WHO[name].f + "-" + p + ".webp";
        im.alt = "";
        im.dataset.p = p;
        return im;
      }));
    }
    function pose(p) {
      U.$$("img", body).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      body.classList.remove("blink");
      V.pose = p;
    }
    function setBody(name) {
      const w = WHO[name], vh = 100 / w.a;
      body.innerHTML = "";
      body.className = "ic-body";
      body.append(...getPics(name));
      body.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 100 ' + vh + '">' + w.eyes.map(([x, y, r]) => {
        const X = x * 100, Y = y * vh, q = r * 100;
        return '<ellipse cx="' + X + '" cy="' + Y + '" rx="' + q * 1.12 + '" ry="' + q * 1.2 + '" fill="' + w.lid + '"/><path d="M' + (X - q * 0.9) + " " + (Y + q * 0.1) + " Q" + X + " " + (Y + q * 1.1) + " " + (X + q * 0.9) + " " + (Y + q * 0.1) + '" fill="none" stroke="#4a2c20" stroke-width="' + q * 0.24 + '" stroke-linecap="round"/>';
      }).join("") + "</svg>");
      pose("wait");
    }
    function blink() {
      ctx.after(U.randf(2800, 5600), () => {
        if (V.pose === "wait") body.classList.add("blink");
        ctx.after(140, () => body.classList.remove("blink"));
        blink();
      });
    }

    /** 아직 할 수 없는 것을 눌러 봄(빈 콘에 토핑·드리기, 가득 참, 같은 것 또 드리기) → 알려만 주고 틀림으로 세지 않음 */
    function nudge(el, msg) {
      U.replay(el, "wrong");
      A.sfx("bad");
      KP.voice.say(msg);
    }
    function call(el) {
      if (!el) return;
      el.classList.remove("call");
      void el.offsetWidth;
      el.classList.add("call");
      ctx.after(2000, () => el.classList.remove("call"));
    }

    const pic = (src) => '<div class="ic-sh"></div><img src="' + src + '" alt="" draggable="false">';
    const btn = (name, cls) => {
      const b = U.btn("<span>" + name + "</span>", "ic-b " + cls);
      shop.appendChild(b);
      return b;
    };
    const flBtns = FLAVORS.map(([name], i) => {
      const b = btn(name, "");
      rowFl.appendChild(b);
      ctx.fast(b, () => {
        if (busy) return;
        if (st.scoops.length >= 5) {
          nudge(b, "아이스크림이 가득 찼어요!");
          return;
        }
        st.scoops.push(i);
        tookAt = performance.now(); // 손을 떼는 순간의 click 이 막 날아오르는 덩이에 닿아 도로 빠지던 것 막기 (손가락에서만 생김)
        draw();
        dropIn(st.scoops.length - 1, b);
        U.replay(b, "bump");
        A.sfx("pick");
        A.tone(500, { to: 240, dur: 0.16, vol: 0.12, when: 0.26, type: "sine" }); // 철퍼덕
        A.note(A.SCALE[st.scoops.length + 1], { inst: "marimba", dur: 0.3, vol: 0.26, when: 0.3 });
        // 그 맛이 몇 개째인지 (예전엔 전체 개수라 "바나나 하나"를 담아도 "바나나! 세 개"라고 말함)
        KP.voice.say(name + "! " + ["", "한", "두", "세", "네", "다섯"][st.scoops.filter((f) => f === i).length] + " 개");
        afterChange();
      });
      return b;
    });
    const CONTS = [["cone", "콘"], ["cup", "컵"]];
    const ctBtns = CONTS.map(([id, name]) => {
      const b = btn(name, "lab");
      ctx.fast(b, () => {
        if (busy) return;
        st.cont = id;
        draw();
        markSel();
        U.replay(b, "bump");
        A.sfx("pick");
        KP.voice.say(name);
        afterChange();
      });
      return b;
    });
    const TOPS = [["sprinkle", "스프링클", "bSprinkle", "sprinkles"], ["cherry", "체리", "bCherry", "cherry"], ["chip", "초코칩", "bChip", "chips"]];
    const tpBtns = TOPS.map(([id, name]) => {
      const b = btn(name, "lab");
      ctx.fast(b, () => {
        if (busy) return;
        if (!st.scoops.length) {
          nudge(b, "먼저 아이스크림을 담아요!");
          return;
        }
        st[id] = !st[id];
        draw(st[id] ? id : "");
        markSel();
        U.replay(b, "bump");
        if (st[id]) {
          A.sfx("sparkle");
          KP.voice.say(name + "!");
          sprinkleRain(id, b);
        } else A.sfx("slide");
        afterChange();
      });
      return b;
    });
    /** 토핑이 그릇에서 콘 위로 톡톡 */
    function sprinkleRain(id, b) {
      const src = PIC[TOPS.find((t) => t[0] === id)[3]], [x, y] = spot(b, 0.5, 0.35), t = scEl(st.scoops.length - 1);
      if (!t) return;
      const [X, Y] = spot(t, 0.5, 0.3), z = V.S * 0.4;
      fly(src, z, [{ transform: at(x, y, 0.7) }, { transform: at((x + X) / 2, Math.min(y, Y) - z * 0.7, 1.1, 90), offset: 0.55 }, { transform: at(X, Y, 1, 200), opacity: 1 }, { transform: at(X, Y, 1.3, 200), opacity: 0 }], { duration: 360 });
    }
    const bUndo = btn("빼기", "ui");
    const bPic = btn("사진", "ui");
    const bServe = btn("드리기", "serve lab");
    bUndo.insertAdjacentHTML("afterbegin", KP.ui("undo", "↩️"));
    bPic.insertAdjacentHTML("afterbegin", KP.ui("camera", "📸"));
    ready.then(() => {
      flBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC["tub" + i])));
      ctBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC[CONTS[i][0]])));
      tpBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC[TOPS[i][2]])));
      bServe.insertAdjacentHTML("afterbegin", pic(PIC.bell));
      layout();
    });
    function markSel() {
      ctBtns.forEach((b, i) => b.classList.toggle("sel", CONTS[i][0] === st.cont));
      tpBtns.forEach((b, i) => b.classList.toggle("sel", !!st[TOPS[i][0]]));
    }
    ctx.tap(bUndo, () => {
      if (busy) return;
      if (!st.scoops.length) {
        U.replay(bUndo, "wrong");
        A.sfx("bad");
        return;
      }
      takeOut(st.scoops.length - 1);
      U.replay(bUndo, "wig");
    });
    /** 스쿱 하나 빼기 (빼기 단추 = 맨 위, 스쿱을 콕 = 그 스쿱) → 제 통으로 돌아감 */
    function takeOut(i) {
      const el = scEl(i), f = st.scoops[i], z = V.S * (V.k || 1);
      if (el) {
        const [x, y] = spot(el), [X, Y] = spot(flBtns[f], 0.5, 0.4);
        fly(PIC["sc" + f], z, [{ transform: at(x, y) }, { transform: at((x + X) / 2, Math.min(y, Y) - z * 0.5, 0.9, -40), offset: 0.45 }, { transform: at(X, Y, 0.5, -90), opacity: 0.6 }], { duration: 380 });
      }
      st.scoops.splice(i, 1);
      takes++;
      if (!st.scoops.length) Object.assign(st, { sprinkle: false, cherry: false, chip: false });
      draw();
      // 위에 있던 덩이는 한 칸 내려앉음
      for (let j = i; j < st.scoops.length; j++) {
        const s = scEl(j);
        if (s && s.animate) s.animate([{ transform: `translateY(${-STEP}em)` }, { transform: "scale(1.08,.88)", offset: 0.7 }, { transform: "none" }], { duration: 300, easing: "ease-in" });
      }
      markSel();
      A.sfx("slide");
      afterChange();
    }
    let tookAt = 0;
    ctx.tap(cone, (e) => {
      const g = e.target.closest && e.target.closest(".sc");
      if (!g || busy) return;
      // 톡톡 두 번 누르면 내려온 옆 스쿱까지 빠지던 것 → 잠깐 쉬었다가 다음 것
      if (performance.now() - tookAt < 450) return;
      tookAt = performance.now();
      takeOut(+g.dataset.i);
    });

    /* ---------- 손님 · 주문 ---------- */
    function makeOrder() {
      const lv = ctx.level;
      if (lv === 1) {
        // 맛 하나만 (몇 개든 좋음). 세 번에 한 번쯤은 자유 주문
        ctx.freeN = (ctx.freeN || 0) + 1;
        if (ctx.freeN % 3 === 0) return { free: true };
        return { only: U.rand(FLAVORS.length) };
      }
      if (lv === 2) {
        const f = U.rand(FLAVORS.length);
        return { counts: { [f]: 1 + U.rand(3) } };
      }
      const [f1, f2] = U.sample([0, 1, 2, 3, 4, 5], 2);
      const o = { counts: { [f1]: 1 + U.rand(2), [f2]: 1 + U.rand(2) } };
      if (lv >= 4) {
        if (Math.random() < 0.5) o.cont = U.pick(["cone", "cup"]);
        if (Math.random() < 0.45) o.top = U.pick(["cherry", "sprinkle", "chip"]);
      }
      return o;
    }
    function orderText(o) {
      if (o.free) return U.pick(["아이스크림 주세요! 맛있게 만들어 주세요!", "제일 맛있는 아이스크림 주세요!", "아이스크림 하나 주세요!"]);
      if (o.only != null) return FLAVORS[o.only][0] + " 주세요!";
      const parts = Object.entries(o.counts).map(([f, n]) => FLAVORS[f][0] + " " + ["", "하나", "두 개", "세 개"][n]);
      let t = parts.join(", ");
      if (o.cont) t = (o.cont === "cup" ? "컵에 " : "콘에 ") + t;
      t += " 주세요!";
      if (o.top) t += " " + { cherry: "체리", sprinkle: "스프링클", chip: "초코칩" }[o.top] + " 주세요!"; // "체리도 올려 주세요!" 는 녹음이 없어 자연 음성 조각으로
      return t;
    }
    /** 주문 그림: 덩이를 개수만큼 하나씩 (+ 4단계 콘/컵·토핑). 자유 주문은 알록달록 콘 + 하트 */
    function orderRow(o) {
      if (o.free) return '<div class="ic-free">' + iceHTML({ cont: "cone", scoops: [0, 2, 3] }) + '<img class="hrt" src="' + PIC.heart + '" alt=""></div>';
      // 맛마다 한 줄(같은 맛은 나란히), 콘/컵·토핑은 오른쪽 칸에 따로
      const pc = (k, src) => '<span class="pc" data-k="' + k + '"><img src="' + src + '" alt="" draggable="false"></span>';
      const fl = o.only != null ? [pc("f" + o.only, PIC["sc" + o.only])] : Object.entries(o.counts).map(([f, n]) => pc("f" + f, PIC["sc" + f]).repeat(n));
      const ex = (o.cont ? pc("cont", PIC[o.cont]) : "") + (o.top ? pc("top", PIC[TOPS.find((t) => t[0] === o.top)[3]]) : "");
      const line = (h) => '<span class="fl">' + h + "</span>";
      return '<div class="ic-ord">' + (gridOf(o)[0] === 1 ? line(fl.join("")) : '<div class="col">' + fl.map(line).join("") + "</div>") + (ex ? '<div class="col ex">' + ex + "</div>" : "") + "</div>";
    }
    function gridOf(o) {
      if (o.free || o.only != null) return [1, 1, 0];
      const n = Object.values(o.counts), ex = (o.cont ? 1 : 0) + (o.top ? 1 : 0), most = Math.max(...n);
      if (n.length === 1 || (most === 1 && !ex)) return [1, n.length === 1 ? most : 2, 0];
      return [2, most + (ex ? 1 : 0), ex ? 1 : 0];
    }
    ctx.tap(bub, () => {
      if (busy || !order) return;
      U.replay(bub, "pop");
      KP.voice.say(orderText(order));
    });
    let nextWho = null, turn = 0;
    const pickWho = () => U.pick(Object.keys(WHO).filter((n) => !who || n !== who[0]));
    async function newCustomer(first) {
      const my = ++turn; // 준비하는 동안 나갔다 다시 들어오면 앞의 것은 그만둠
      busy = true;
      order = null;
      animal.classList.add("away");
      custSh.classList.add("off");
      bub.style.display = "none";
      if (first) blink();
      U.$$(".ic-fx", shop).forEach((e) => e.remove());
      hat = null;
      const name = nextWho && !(who && nextWho === who[0]) ? nextWho : pickWho();
      await Promise.all([ready, ...getPics(name).map((im) => im.decode().catch(() => 0))]);
      if (my !== turn || !ctx._active) return;
      who = [name, name];
      nextWho = pickWho();
      for (const n of Object.keys(picsOf)) if (n !== name && n !== nextWho) delete picsOf[n]; // 저가 기기 메모리
      getPics(nextWho);
      busy = false;
      st = { cont: "cone", scoops: [], sprinkle: false, cherry: false, chip: false };
      cone.style.transition = "none";
      cone.style.transform = "";
      cone.style.opacity = holdB.style.opacity = "";
      animal.style.transform = "";
      cone.style.zIndex = "";
      void cone.offsetWidth;
      cone.style.transition = "";
      draw();
      unsavedPic = false;
      markSel();
      order = makeOrder();
      takes = 0;
      lastBad = "";
      bServe.classList.remove("ready");
      freeHint = null;
      setBody(name);
      grid = gridOf(order);
      layout();
      ctx.after(80, () => {
        animal.classList.remove("away");
        custSh.classList.remove("off");
        A.sfx("boing");
      });
      ctx.after(520, () => {
        const txt = orderText(order);
        bub.innerHTML = orderRow(order) + "<span>" + txt + "</span>";
        bub.style.display = "";
        U.replay(bub, "pop");
        mark();
        ctx.say(name + " 손님이 왔어요! " + (order.free ? "맛있는 아이스크림을 만들어 드려요." : txt));
        hint();
      });
    }
    let freeHint = null; // 자유 주문 힌트: 손님마다 한 단추만 가리킴 (부를 때마다 바뀌면 손가락이 왔다 갔다 함)
    /** 더 담은 스쿱의 번호 (안 시킨 맛, 시킨 것보다 많은 맛의 나중 것) — 위에서부터 */
    function extras() {
      if (!order || order.free) return [];
      const left = order.only != null ? { [order.only]: 9 } : Object.assign({}, order.counts);
      const out = [];
      st.scoops.forEach((f, i) => (left[f] > 0 ? left[f]-- : out.unshift(i)));
      return out;
    }
    function need() {
      // 다음에 눌러야 할 것 (힌트용): 잘못 담은 스쿱 빼기 → 모자란 맛 → 콘/컵 → 토핑 → 드리기
      if (!order || order.free) {
        if (st.scoops.length) return bServe;
        if (!freeHint) freeHint = flBtns[U.rand(6)];
        return freeHint;
      }
      const ex = extras();
      if (ex.length) {
        const g = cone.querySelector('.sc[data-i="' + ex[0] + '"]');
        const r = g && g.getBoundingClientRect();
        return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 0.4 } : bUndo;
      }
      if (order.only != null) return st.scoops.length ? bServe : flBtns[order.only];
      const have = {};
      st.scoops.forEach((f) => (have[f] = (have[f] || 0) + 1));
      for (const [f, n] of Object.entries(order.counts)) if ((have[f] || 0) < n) return flBtns[f];
      if (order.cont && st.cont !== order.cont) return ctBtns[order.cont === "cone" ? 0 : 1];
      if (order.top && !st[order.top]) return tpBtns[TOPS.findIndex((t) => t[0] === order.top)];
      return bServe;
    }
    /** 주문 그림에 담은 만큼 ✓, 다 맞으면 드리기 단추가 반짝 */
    function mark() {
      if (!order) return;
      const have = {};
      st.scoops.forEach((f) => (have["f" + f] = (have["f" + f] || 0) + 1));
      U.$$(".pc", bub).forEach((p) => {
        const k = p.dataset.k;
        const ok = k === "cont" ? st.cont === order.cont : k === "top" ? !!st[order.top] : have[k]-- > 0;
        p.classList.toggle("ok", ok);
        p.classList.remove("ask");
      });
      bServe.classList.toggle("ready", st.scoops.length > 0 && need() === bServe);
    }
    function hint() {
      // 손가락이 다음에 누를 맛·콘/컵·토핑(정답)을 가리키면 그 판은 열쇠 별 없음. 다 맞게 만든 뒤 '드리기'를 가리키는 것은 괜찮음
      const answer = !!order && !order.free && need() !== bServe;
      const txt = !order || order.free ? "맛을 골라 아이스크림을 만들어요!" : extras().length ? "톡 눌러서 빼요!" : orderText(order);
      ctx.hint(need, txt, { answer });
    }
    function afterChange() {
      hint();
      mark();
    }
    function check() {
      if (order.free) return null;
      // 틀림 안내는 주문 문장·맛 이름 + 공용 조각으로만 (모두 자연 음성, 2026-11-09 — 예전 "딸기가 두 개 있어야 해요!" 류 47개는 기기 음성이었음)
      // 더 담은 것부터 말함 (need 의 손가락·흔들리는 스쿱과 같은 순서)
      const CN = ["", "하나", "두 개", "세 개"];
      const ex = extras();
      if (ex.length) {
        const f = st.scoops[ex[0]];
        return (order.counts && order.counts[f] ? "너무 많아요! " : FLAVORS[f][0] + "! 안 시켰어요! ") + "톡 눌러서 빼요!";
      }
      if (order.only != null) return null;
      const have = {};
      st.scoops.forEach((f) => (have[f] = (have[f] || 0) + 1));
      for (const [f, n] of Object.entries(order.counts)) if ((have[f] || 0) < n) return FLAVORS[f][0] + " " + CN[n] + " 주세요!";
      if (order.cont && st.cont !== order.cont) return (order.cont === "cup" ? "컵" : "콘") + "에 주세요!";
      if (order.top && !st[order.top]) return { cherry: "체리", sprinkle: "스프링클", chip: "초코칩" }[order.top] + " 주세요!";
      return null;
    }
    /** 틀렸을 때 어디를 고칠지 바로 보여 줌: 더 담은 스쿱은 흔들흔들, 모자란 것은 주문 그림과 단추가 콩콩 */
    function showFix() {
      const ex = extras();
      if (ex.length) return ex.forEach((i) => U.replay(cone.querySelector('.sc[data-i="' + i + '"]'), "bad"));
      const p = bub.querySelector(".pc:not(.ok)");
      if (p) U.replay(p, "ask");
      const t = need();
      if (t.classList) call(t);
    }
    ctx.tap(bServe, async () => {
      if (busy) return;
      if (!st.scoops.length) {
        nudge(bServe, "먼저 아이스크림을 담아요!");
        call(need()); // 어떤 단추를 눌러야 하는지
        if (!order.free) ctx._hinted = true; // 정답 단추를 알려 줬으니 이 판은 열쇠 별 없음
        return;
      }
      const wrong = check();
      if (wrong) {
        const sig = JSON.stringify(st);
        if (sig === lastBad) nudge(animal, wrong); // 고치지 않고 또 드림 → 다시 알려만 줌
        else ctx.miss(animal, wrong);
        lastBad = sig;
        hint();
        showFix();
        return;
      }
      busy = true;
      bServe.classList.remove("ready");
      ctx.hint(null);
      // 땡! → 아이스크림이 손님 입으로 → 한 입씩 → 웃긴 일 하나
      A.note("C6", { inst: "bell", dur: 0.6, vol: 0.3 });
      A.note("E6", { inst: "bell", dur: 0.6, vol: 0.2, when: 0.08 });
      const w = WHO[who[0]], small = Math.min(0.62, (V.ch * 0.42) / (V.S * V.k));
      const mouth = spot(animal, w.mouth[0], w.mouth[1]);
      const [bx, by] = [parseFloat(cone.style.left), parseFloat(cone.style.top)];
      const toMouth = () => {
        const c = CONT[st.cont].y0 + (st.scoops.length ? (st.scoops.length - 1) * STEP + 0.62 : 0.1);
        cone.style.transform = at(mouth[0] - bx, mouth[1] - by + c * V.S * V.k * small, small);
      };
      cone.style.zIndex = 6;
      if (st.cont === "cup") holdB.style.opacity = 0; // 컵이 떠나면 바닥 그림자도
      toMouth();
      A.sfx("whoosh");
      bub.style.display = "none";
      pose("open");
      await ctx.wait(560);
      const n = st.scoops.length, last = st.scoops[n - 1], bites = Math.min(3, n);
      const wasPic = unsavedPic;
      for (let i = 0; i <= bites; i++) {
        pose("open");
        await ctx.wait(130);
        A.noise({ dur: 0.09, vol: 0.14, bp: 700, q: 1.5 });
        A.noise({ dur: 0.07, vol: 0.1, bp: 900, q: 1.5, when: 0.13 });
        const f = st.scoops.length ? st.scoops[st.scoops.length - 1] : -1;
        crumbs(mouth, f < 0 && st.cont === "cone" ? PIC.cone : PIC["sc" + (f < 0 ? last : f)]);
        if (i < bites) {
          st.scoops.length = Math.round(((bites - 1 - i) * n) / bites);
          st.cherry = false;
          const k = V.k;
          stack.innerHTML = iceHTML(st);
          V.k = k;
          toMouth();
        } else cone.style.opacity = 0;
        pose("chew");
        U.replay(body, "bite");
        await ctx.wait(230);
      }
      unsavedPic = wasPic;
      gagN = (gagN + 1 + U.rand(2)) % 3;
      await GAGS[gagN](w, mouth, last);
      body.classList.remove("cold", "puff", "bite");
      body.classList.add("laugh");
      pose("yum");
      KP.voice.say(U.pick(["냠냠! 정말 맛있어요! 고마워요!", "우와, 맛있다! 고마워요!", "냠냠냠! 최고예요!"]));
      for (let i = 0; i < 6; i++)
        ctx.after(i * 130, () => {
          const [x, y] = spot(animal, U.randf(0.1, 0.9), 0.25), z = V.ch * 0.2;
          fly(PIC.heart, z, [{ transform: at(x, y, 0.3), opacity: 1 }, { transform: at(x + U.randf(-20, 20), y - V.ch * 0.6, 1.2, U.randf(-20, 20)), opacity: 0 }], { duration: 1200, easing: "ease-out" });
        });
      await ctx.wait(900);
      if (hat) hat.remove();
      hat = null;
      animal.style.transform = "";
      ctx.score.add();
      ctx.round = (ctx.round || 0) + 1;
      if (order.free || takes > (ctx.level === 1 ? 1 : 2)) ctx.noStar(); // 아무거나 드려도 되는 판·담았다 뺐다 하며 맞힌 판 → 축하만, 열쇠 별 없음
      const big = ctx.round % 5 === 0;
      // 평소에는 손님의 "맛있어요! 고마워요!" 가 곧 칭찬 → 축하 글자는 말하지 않음(손님 말이 중간에 잘리던 것). 5판마다는 다 듣고 나서 말함
      if (big) for (let i = 0; i < 40 && KP.voice.busy(); i++) await ctx.wait(80);
      const ok = await ctx.win({ big, quiet: !big, msg: big ? "최고의 아이스크림 가게!" : U.pick(["손님이 좋아해요!", "맛있대요!", "잘 만들었어요!"]) });
      if (!ok) return;
      animal.classList.add("away");
      await ctx.wait(450);
      newCustomer();
    });

    /* ---------- 📸 내 작품 ---------- */
    ctx.tap(bPic, async () => {
      if (busy || bPic.dataset.busy) return;
      if (!st.scoops.length) {
        nudge(bPic, "먼저 아이스크림을 만들어요!");
        return;
      }
      if (!unsavedPic) {
        KP.voice.say("벌써 찍었어요!");
        return;
      }
      bPic.dataset.busy = "1";
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
      const img = await toJpeg();
      if (img) {
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "icecream", img, t: Date.now(), date: KP.gate.monthDay() });
        if (ok) {
          flyAway(img, cone); // 저장됐을 때만 날아감
          unsavedPic = false;
          KP.toast("🖼️ 내 작품에 저장했어요!");
          KP.voice.say("찰칵! 내 작품에 저장했어요!");
          A.sfx("sticker");
        } else KP.toast("저장하지 못했어요");
      }
      delete bPic.dataset.busy;
    });
    /* ---------- 손님의 웃긴 순간 ---------- */
    let gagN = U.rand(3), hat = null;
    function crumbs([x, y], src) {
      for (let i = 0; i < 5; i++) {
        const a = U.randf(-2.8, -0.3), d = V.ch * U.randf(0.18, 0.34), z = V.ch * U.randf(0.07, 0.12);
        fly(src, z, [{ transform: at(x, y) }, { transform: at(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 120), offset: 0.5 }, { transform: at(x + Math.cos(a) * d * 1.5, y + V.ch * 0.3, 0.7, 260), opacity: 0 }], { duration: 480 });
      }
    }
    const GAGS = [
      // 1) 덩이가 뿅 튀어 올라 머리 위에 모자처럼 철퍼덕 (무거워서 몸이 쑥 내려감 → 모자가 화면 안에 다 보임)
      async (w, m, f) => {
        const z = V.ch * 0.44, [x, y0] = spot(animal, w.top[0], w.top[1]), y = Math.max(y0, z * 0.8), duck = y - y0;
        A.sfx("boing");
        hat = fly(PIC["sc" + f], z, [
          { transform: at(m[0], m[1], 0.3) },
          { transform: at(x + z * 0.5, -z * 0.2, 1, 200), offset: 0.45, easing: "ease-in" },
          { transform: at(x, y - z * 0.22, 1, 360), offset: 0.8 },
          { transform: `translate(${x}px,${y - z * 0.12}px) scale(1.2,.7) rotate(360deg)`, offset: 0.88 },
          { transform: at(x, y - z * 0.22, 1, 360) },
        ], { duration: 760, keep: true });
        await ctx.wait(610);
        A.sfx("drop");
        animal.style.transform = "translateY(" + duck + "px)";
        pose("wow");
        U.replay(body, "bite");
        await ctx.wait(750);
      },
      // 2) 너무 차가워서 머리가 띵 → 부들부들 → 에취
      async (w, m) => {
        pose("wow");
        body.classList.add("cold");
        for (let i = 0; i < 7; i++) A.note(["E6", "G6"][i % 2], { inst: "bell", dur: 0.1, vol: 0.08, when: i * 0.1 });
        await ctx.wait(850);
        body.classList.remove("cold");
        pose("open");
        await ctx.wait(160);
        KP.voice.say("에취!");
        pose("chew");
        U.replay(body, "bite");
        for (let i = 0; i < 12; i++) {
          const a = U.randf(-0.5, 0.7), d = V.ch * U.randf(0.6, 1.5), z = V.ch * U.randf(0.08, 0.16);
          fly(PIC.sc2, z, [{ transform: at(m[0], m[1], 0.4) }, { transform: at(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, 1, 300), opacity: 0 }], { duration: 620, easing: "ease-out" });
        }
        await ctx.wait(620);
        for (let i = 0; i < 12 && KP.voice.busy(); i++) await ctx.wait(80); // "에취!" 를 끝까지
      },
      // 3) 볼이 빵빵해졌다가 꿀꺽
      async () => {
        pose("chew");
        body.classList.add("puff");
        A.tone(180, { to: 420, dur: 0.6, vol: 0.12, type: "sine" });
        await ctx.wait(780);
        body.classList.remove("puff");
        A.sfx("bubble");
        pose("full");
        U.replay(body, "bite");
        await ctx.wait(560);
      },
    ];
    async function toJpeg() {
      const s = Object.assign({}, st, { scoops: st.scoops.slice() }); // 그림을 불러오는 동안 더 담아도 찍은 그대로
      await Promise.all(["cone", "cup", "cupF", "bowl", "bowlF", "cherry", "sprinkles", "chips", ...new Set(s.scoops.map((f) => "sc" + f))].map(async (n) => (RAW[n] = RAW[n] || (await load(PIC[n])))));
      const bg = await load("assets/icecream/wall-p.webp"), ct = await load("assets/icecream/counter.webp");
      const c = mk(760, 1000), g = c.getContext("2d");
      g.drawImage(bg, 0, 0, 688, 430, -170, 0, 1100, 688);
      g.drawImage(ct, 0, 0, 1024, 100, 0, 660, 760, 340);
      const S = Math.min(330, 880 / iceTop(s)), Y = 940;
      const sh = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      sh.addColorStop(0, "rgba(74,36,10,.45)");
      sh.addColorStop(1, "rgba(74,36,10,0)");
      g.save();
      g.translate(380 + S * 0.08, Y - S * 0.05);
      g.scale(S * 0.62, S * 0.14);
      g.fillStyle = sh;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
      paintIce(g, s, 380, Y, S);
      try {
        return c.toDataURL("image/jpeg", 0.85);
      } catch (e) {
        return null;
      }
    }
    function flyAway(img, fromEl) {
      const a = fromEl.getBoundingClientRect();
      const home = ctx.root.querySelector(".bar .home");
      const b = home ? home.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img", "ic-photo");
      f.src = img;
      Object.assign(f.style, {
        position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", objectFit: "contain",
        zIndex: 90, borderRadius: "18px", pointerEvents: "none", transition: "transform .9s cubic-bezier(.5,-0.35,.6,1), opacity .9s",
      });
      document.body.appendChild(f);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.06) rotate(25deg)";
          f.style.opacity = "0.5";
        })
      );
      setTimeout(() => {
        f.remove();
        if (home) U.replay(home, "bump");
      }, 950);
    }
    ctx.newCustomer = newCustomer;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.newCustomer(true);
  },
});

;

/* ==== js/games/make/paintbook.js ==== */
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
        KP.toast("저장하지 못했어요");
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
        ctx.say("🖼️ 내 작품에 저장했어요!", "내 작품에 저장했어요!");
        await ctx.wait(2300);
        ctx.round = (ctx.round || 0) + 1;
        // 열쇠 별: 칸을 충분히(4칸 이상·전체의 30% 이상) 칠했을 때만 (한 칸만 칠하고 저장 반복 방지)
        if (nColored < Math.max(4, Math.ceil(regions.length * 0.3))) ctx._fewChoice = true;
        const res = await ctx.win({ big: full, msg: "내 작품에 저장했어요!" });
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
        KP.toast("저장하지 못했어요. 저장공간을 확인해 주세요");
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

;

/* ==== js/games/make/paintlab.js ==== */
/* =====================================================================
   🧪 물감 실험실 + 📖 색깔 도감 — 점토 물감 작업실
   - 점토 작업실 배경(assets/play-clay/paint/bg.jpg) 의 흰 팔레트 접시 자리에 섞는 그릇(탁자 위처럼 살짝 눕힘)
   - 점토 물감 튜브를 누르면 한 방울 쭉, 꾹 누르면 계속 (양만큼 색이 변함 — 진짜 물감처럼 섞는 계산, core/paint.js)
   - 나무 주걱(손가락)으로 빙글빙글 저으면 걸쭉한 물감이 줄무늬로 끌리다가 한 색이 됨 (두께 음영·광택·주걱 자국)
   - 다 섞이면 색 이름을 말해 주고, 처음 만든 색이면 "새 색깔 발견!" → 도감에 기록 (못 찾은 색은 레시피 방울로 힌트)
   - 🫙 내 물감에 담기 → 🖌️ 칠하러 가기(색칠 공방, 방금 담은 색을 골라 둠)·그림 그리기·색칠 놀이·데칼코마니 팔레트
   - (2026-12-24) 🎯 색 친구 찾아 주기: 색을 잃어버린 친구(당근·포도·고래… 도감 색마다 하나)가 지금 그릇 색으로 그때그때 물듦
     → 똑같아지면 제 색을 찾고 좋아함. 다 섞였는데 다른 색이면 더 넣을 물감 통이 콩콩(KP.paint.advise), 못 찾은 색은 도감에서 골라 도전
   - 그릇 상태는 나갔다 와도, 앱을 껐다 켜도 그대로 (예전 44칸 그릇도 옮겨 담음)
===================================================================== */
"use strict";
KP.game({
  id: "paintlab",
  icon: "🧪",
  name: "물감 실험실",
  cat: "make",
  badge: "NEW",
  setup(ctx) {
    const U = KP.u,
      P = KP.paint;
    // 도감 색마다 그 색을 잃어버린 친구 [그림, 이름]
    ctx.PALS = {
      주황: ["🥕", "당근"], 귤색: ["🍊", "귤"], 다홍: ["🍅", "토마토"], 연노랑: ["🐥", "병아리"], 연두: ["🐛", "애벌레"], 초록: ["🐸", "개구리"], 진초록: ["🐊", "악어"],
      청록: ["🐬", "돌고래"], 하늘색: ["🐳", "고래"], 남색: ["🫐", "블루베리"], 보라: ["🍇", "포도"], 연보라: ["🪻", "히아신스"], 자주: ["🍠", "고구마"], 분홍: ["🐷", "돼지"],
      살구색: ["🍑", "복숭아"], 황토색: ["🦁", "사자"], 갈색: ["🐻", "곰"], 고동색: ["🍫", "초콜릿"], 회색: ["🐘", "코끼리"],
    };
    const TILT = 0.74; // 그릇을 탁자 위처럼 눕힌 정도
    KP.css("paintlab", `
      .plStage{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;margin:0 10px 10px;border-radius:26px;overflow:hidden;box-shadow:var(--shadow)}
      .plW{flex:1;min-height:0;display:grid;gap:8px;padding:8px 10px 10px;
        grid-template-areas:"jars" "bowl" "acts" "mine";grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);justify-items:center;align-items:center}
      .plBowlCell{grid-area:bowl;min-height:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative}
      .plJarsCell{grid-area:jars}
      .plActs{grid-area:acts;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
      .plB{background:rgba(255,251,242,.95);border-radius:20px;box-shadow:0 6px 0 rgba(110,70,30,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 10px;min-width:76px;min-height:66px;font-size:14px;line-height:1.1;color:var(--ink)}
      .plB .e{font-size:30px}
      .plB .pi{width:38px;height:34px;object-fit:contain}
      .plB:active{transform:translateY(4px)}
      .plB.main{background:var(--cat);color:#fff;box-shadow:0 6px 0 color-mix(in srgb,var(--cat) 60%,#000)}
      .plB.go{background:#fff3c4}
      .plMine{grid-area:mine;display:flex;align-items:center;gap:8px;max-width:100%;overflow-x:auto;padding:4px 10px;scrollbar-width:none;background:rgba(255,251,242,.85);border-radius:999px}
      .plMine::-webkit-scrollbar{display:none}
      .plMine .lb{font-size:15px;color:var(--ink2);white-space:nowrap}
      .plSw{flex:0 0 auto;width:64px;height:64px;border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.13);position:relative} /* 44 → 64px (2026-11-09 2라운드) */
      /* 오늘의 색: 아직 못 찾은 색 하나를 목표로 (레시피 방울 = 어떤 물감을 몇 번) */
      .plGoal{position:absolute;left:1%;top:1%;z-index:3;background:rgba(255,250,240,.96);border-radius:22px;box-shadow:0 5px 0 rgba(110,70,30,.18);padding:6px 12px 6px 8px;display:flex;align-items:center;gap:8px;min-height:64px;color:var(--ink)}
      .plGoal .gb{width:30px;height:30px;flex:0 0 auto;border-radius:46% 54% 50% 50%/52% 46% 54% 48%;background:var(--c);box-shadow:inset -4px -5px 0 rgba(0,0,0,.12),0 0 0 3px #fff}
      .plGoal .gn{display:flex;align-items:center;gap:6px;font-size:clamp(15px,1.7vw,20px)}
      /* 색을 잃어버린 친구: 흑백 그림 위에 지금 그릇 색(--now)을 친구 모양대로 곱하기로 입힘 */
      .plPal{position:relative;display:block;width:var(--pal,clamp(76px,13vh,112px));height:var(--pal,clamp(76px,13vh,112px));flex:0 0 auto}
      .plPal .e{position:absolute;inset:0;width:100%;height:100%;filter:grayscale(1) brightness(1.45);transition:filter .8s}
      .plPal i{position:absolute;inset:0;background:var(--now,transparent);mix-blend-mode:multiply;transition:background .5s,opacity .8s;
        -webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}
      .plPal.on .e{filter:none}
      .plPal.on i{opacity:0}
      .plBowlCell>.plPal{position:absolute;left:50%;top:50%;--pal:min(46vh,46vw,300px);margin:calc(var(--pal) / -2) 0 0 calc(var(--pal) / -2);z-index:6;pointer-events:none;filter:drop-shadow(0 10px 8px rgba(80,50,20,.35));animation:plPal 2.4s ease-in-out both}
      @keyframes plPal{0%{transform:scale(.2);opacity:0}18%{transform:scale(1);opacity:1}40%{transform:scale(1) rotate(-6deg)}55%{transform:scale(1.08) rotate(6deg)}70%{transform:scale(1) rotate(-6deg)}85%{transform:scale(1.04);opacity:1}100%{transform:scale(.3);opacity:0}}
      .psJar.call .tb{animation:plCall .6s ease-in-out 4}
      @keyframes plCall{50%{transform:translateX(-50%) translateY(-14%) rotate(180deg) scale(1.12)}}
      .plGoal .gt{display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:13px;line-height:1}
      .plGoal .dxRec i{width:15px;height:19px}
      .plGoal.done{animation:popBig .6s}
      .plGoal.done .gb::after{content:"✓";display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;font-size:22px;text-shadow:0 2px 0 rgba(0,0,0,.25)}
      .plSw.new{animation:popBig .5s}
      .plName{position:absolute;left:50%;top:2%;transform:translateX(-50%);background:#fffaf0;border-radius:999px;padding:6px 18px;font-size:clamp(20px,2.8vw,28px);box-shadow:0 5px 0 rgba(110,70,30,.18);display:none;align-items:center;gap:8px;white-space:nowrap;z-index:4}
      .plName.on{display:flex;animation:popIn .35s}
      .plName i{display:inline-block;width:1em;height:1em;border-radius:50%;box-shadow:inset -3px -4px 0 rgba(0,0,0,.12)}
      .plFly{position:fixed;z-index:80;width:60px;height:60px;border-radius:50%;border:4px solid #fff;pointer-events:none;transition:transform .7s cubic-bezier(.5,0,.6,1),opacity .7s}
      .plJarsCell .psJars{background:rgba(255,251,242,.55);border-radius:22px;padding:6px 8px 8px}
      @media (orientation:landscape) and (min-height:500px){
        .plW{grid-template-areas:"jars bowl acts" "mine mine mine";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto;padding:10px 16px 10px;gap:12px}
        .plJarsCell .psJars{display:grid;grid-template-columns:repeat(2,auto);gap:4px 6px}
        .plJarsCell .psJar{width:clamp(64px,7.8vh,82px);height:clamp(84px,12vh,112px)} /* 64px 이상 (2026-11-09 2라운드) */
        .plActs{display:grid;grid-template-columns:repeat(2,auto)}
        .plB{min-width:92px;min-height:76px;font-size:15px}
        .plB .e{font-size:34px}
        .plB .pi{width:44px;height:38px}
      }
      @media (orientation:portrait) and (max-width:480px){
        .plStage{margin:0 6px 6px}
        .plW{padding:6px 6px 8px;gap:6px}
        .plJarsCell{max-width:100%}
        .plGoal{--pal:58px;left:0;top:0;padding:4px 10px 4px 6px;gap:6px}
        .plName{left:auto;right:4px;transform:none}
        .plJarsCell .psJars{flex-wrap:nowrap;gap:4px}
        .plJarsCell .psJar{width:clamp(52px,16.5vw,64px);height:86px;flex:0 0 auto} /* 390px 폰에서 64px */
        .plJarsCell .psJar .jn{left:-3px;right:-3px;font-size:13px}
        /* (2026-11-08) 한 줄 5개(59px) → 3칸씩 2줄, 모두 64px 이상 */
        .plActs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:100%;width:100%}
        .plB{min-width:0;min-height:66px;padding:6px 2px;font-size:12.5px;word-break:keep-all;white-space:nowrap}
        .plB .pi{width:32px;height:28px}
      }
      @media (orientation:landscape) and (max-height:500px){
        .plStage{margin:0 8px 6px}
        .plGoal{--pal:52px;left:0;top:0;padding:3px 8px 3px 5px;gap:5px}
        .plW{grid-template-areas:"bowl jars" "bowl acts" "bowl mine";grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;align-content:center;padding:4px 10px 6px;gap:6px 12px}
        .plBowlCell{grid-row:1/4;align-self:stretch}
        .plJarsCell .psJars{flex-wrap:nowrap;gap:4px;padding:4px 6px 6px}
        .plJarsCell .psJar{width:64px;height:min(22vh,86px)} /* (2026-11-09) 물감 통·단추 64px 이상 */
        .plJarsCell .psJar .jn{font-size:12px}
        .plActs{flex-wrap:nowrap;gap:5px}
        .plB{min-width:66px;min-height:66px;font-size:12px;padding:4px 5px}
        .plB .e{font-size:24px}
        .plB .pi{width:30px;height:26px}
        .plMine{justify-self:stretch}
      }
      /* 도감 */
      .dxPanel{position:absolute;inset:0;z-index:30;background:#fff8ec;display:none;flex-direction:column;padding:max(10px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))} /* 아이폰 시계 줄 아래로 */
      .dxPanel.on{display:flex;animation:enter .3s}
      .dxHead{display:flex;align-items:center;gap:12px;font-size:clamp(20px,2.8vw,28px);padding:4px 4px 10px}
      .dxHead .sp{flex:1}
      .dxHead .btn{min-height:64px} /* '실험실로' 50 → 64px */
      .dxGrid{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px;align-content:start}
      .dxC{background:#fff;border-radius:22px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 5px 0 rgba(110,70,30,.1);border:3px dashed #eadfcd}
      .dxC.got{border:3px solid #fff}
      .dxBlob{width:64px;height:64px;border-radius:46% 54% 50% 50%/52% 46% 54% 48%;background:#f1ebe0;display:flex;align-items:center;justify-content:center;font-size:28px;color:#c9bca6;box-shadow:inset -5px -6px 0 rgba(0,0,0,.08)}
      .dxTop{display:flex;align-items:center;justify-content:center;gap:4px}
      .dxTop .dxBlob{width:48px;height:48px;flex:0 0 auto}
      .dxTop>.e{width:48px;height:48px}
      .dxTop>.e.gray{filter:grayscale(1) opacity(.55)}
      .dxC b{font-weight:400;font-size:17px}
      .dxC small{font-size:12px;color:var(--ink2)}
      .dxRec{display:flex;gap:2px;align-items:center;min-height:16px}
      .dxRec i{width:12px;height:15px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:var(--c);box-shadow:inset -2px -2px 0 rgba(0,0,0,.12),0 0 0 1.5px #fff}
    `);
    const stage = U.el("div", "plStage");
    const W = U.el("div", "plW");
    const bowlCell = U.el("div", "plBowlCell");
    const jarsCell = U.el("div", "plJarsCell");
    const acts = U.el("div", "plActs");
    const mine = U.el("div", "plMine");
    const nameTag = U.el("div", "plName");
    W.append(bowlCell, jarsCell, acts, mine);
    stage.appendChild(W);
    ctx.body.appendChild(stage);
    const bg = P.stageBg(stage);
    Object.assign(ctx, { W, bowlCell, mine, nameTag });

    const studio = P.studio({
      ctx,
      capacity: 60,
      tilt: TILT,
      onPour: () => {
        ctx.changed = true;
        nameTag.classList.remove("on");
        ctx.hint(() => studio.bowl.cv, "숟가락으로 빙글빙글 저어 봐요!");
      },
      onStir: () => {},
    });
    ctx.studio = studio;
    jarsCell.appendChild(studio.jarsEl);
    const goalEl = U.el("button", "plGoal");
    bowlCell.append(studio.bowlEl, nameTag, goalEl);
    ctx.goalEl = goalEl;
    goalEl.addEventListener("click", () => {
      KP.audio.sfx("tap2");
      U.replay(goalEl, "jump");
      if (!ctx.goal) return;
      KP.voice.say((ctx.PALS[ctx.goal] ? ctx.PALS[ctx.goal][1] + "! " : "") + ctx.goal + " 만들어 봐요!");
      this.callJar(ctx);
    });

    const img = (f) => '<img class="pi" alt="" draggable="false" src="' + P.ART + f + '">';
    const mk = (icon, label, cls = "") => U.btn(icon + "<span>" + label + "</span>", "plB " + cls);
    const bKeep = mk(KP.E("🫙"), "내 물감에 담기", "main");
    const bGo = mk(img("brush.png"), "칠하러 가기", "go");
    const bDrain = mk(img("cloth.png"), "비우기");
    const bDex = mk(KP.E("📖"), "색깔 도감");
    const bDecal = mk(KP.E("🦋"), "데칼코마니");
    acts.append(bKeep, bGo, bDrain, bDex, bDecal);
    Object.assign(ctx, { bKeep, bGo, bDrain });

    // 비우기: 실수로 톡 쳐서 애써 섞은 물감이 사라지지 않게 '꾹(0.6초)' 눌러야 비워짐 (데칼코마니 새 종이와 같은 방식)
    const drain = async () => {
      if (studio.bowl.volume() < 0.05) return KP.voice.say("그릇이 벌써 비어 있어요!");
      nameTag.classList.remove("on");
      KP.voice.say("쏴아! 그릇을 비웠어요.");
      await studio.drain();
      ctx.lastName = null;
      ctx.changed = false;
      this.saveBowl(ctx);
      this.jarHint(ctx);
    };
    KP.hold(bDrain, 600, drain, () => KP.audio.sfx("tick"));
    let drainDownAt = 0;
    bDrain.addEventListener("pointerdown", () => (drainDownAt = performance.now()));
    bDrain.addEventListener("click", () => {
      // 짧게 톡 누른 경우만 안내 (꾹 눌러 비운 뒤의 click 은 무시)
      if (performance.now() - drainDownAt < 550 && studio.bowl.volume() >= 0.05) KP.voice.say("꾹 누르고 있어요");
    });
    bKeep.addEventListener("click", () => this.keep(ctx));
    bGo.addEventListener("click", () => this.goPaint(ctx));
    bDex.addEventListener("click", () => this.openDex(ctx));
    bDecal.addEventListener("click", () => {
      KP.audio.sfx("open");
      if (KP.GAMES.decal) KP.open("decal");
    });

    // 도감 화면
    const dx = U.el("div", "dxPanel");
    ctx.root.appendChild(dx);
    ctx.dx = dx;

    // 크기 맞추기 + 배경의 팔레트 접시를 그릇 밑에
    ctx.fitBowl = () => {
      const r = { width: bowlCell.offsetWidth, height: bowlCell.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      const meterH = 36;
      studio.fit(Math.min(r.width * 0.96, (r.height - meterH - 8) / TILT, 760));
      requestAnimationFrame(ctx.alignBg);
    };
    // 그릇 자리가 바뀌었을 때만 배경 다시 맞춤 (글꼴·스크롤 막대 등으로 늦게 바뀌는 것도 잡게 반복에서 가끔 확인)
    let bgKey = "";
    ctx.alignBg = () => {
      const b = studio.bowl.cv.getBoundingClientRect(),
        s = stage.getBoundingClientRect();
      const key = [b.left - s.left, b.top - s.top, b.width, s.width, s.height].map(Math.round).join();
      if (key === bgKey) return;
      bgKey = key;
      bg.align(b, s);
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.fitBowl));
  },

  start(ctx) {
    ctx.dx.classList.remove("on");
    ctx._pick = false;
    ctx.nameTag.classList.remove("on");
    ctx.studio.setEnabled(true);
    ctx.studio.bowl.load(KP.store.get("lab:bowl", null));
    ctx.lastName = KP.store.get("lab:lastName", null);
    ctx.changed = false;
    this.renderMine(ctx);
    this.setGoal(ctx, KP.store.get("lab:goal", null));
    requestAnimationFrame(() => {
      ctx.fitBowl();
      let checkT = 0,
        stirTold = 0,
        saveT = 0;
      ctx.loop((dt, now) => {
        ctx.studio.tick(dt);
        checkT += dt;
        saveT += dt;
        if (saveT > 4) {
          saveT = 0;
          this.saveBowl(ctx);
        }
        if (checkT < 0.3) return;
        checkT = 0;
        ctx.alignBg();
        this.tintPal(ctx);
        const st = ctx.studio.state,
          bowl = ctx.studio.bowl;
        const vol = bowl.volume();
        if (vol < 0.6) return;
        // 부은 뒤 가만히 있으면 젓기 안내
        if (ctx.changed && st.even < 0.78 && now - st.lastPourAt > 2600 && now - st.lastStirAt > 2600 && now - stirTold > 9000) {
          stirTold = now;
          KP.voice.say("숟가락으로 빙글빙글 저어 봐요!");
        }
        // 다 섞이면 색 이름 / 새 색깔 발견
        if (st.even >= 0.8 && ctx.changed && now - st.lastPourAt > 600) {
          ctx.changed = false;
          this.announce(ctx);
        }
      });
    });
    ctx.say(
      (ctx.studio.bowl.volume() > 0.5 ? "만들던 물감이 그대로 있어요! 더 넣거나 저어 봐요." : "물감 통을 눌러서 그릇에 넣고, 손가락으로 빙글빙글 저어 봐요!") +
        " " + ctx.goal + " 만들어 봐요!"
    );
    this.jarHint(ctx);
  },
  /** 목표 색으로 가려면 다음에 넣을 물감 (없으면 null = 비우고 다시) */
  nextJar(ctx) {
    const P = KP.paint,
      g = ctx.goal && P.named(ctx.goal);
    if (!g) return null;
    const b = P.advise(ctx.studio.bowl.total(), g.v, g.rgb, 9, ctx.studio.bowl.capacity);
    return b ? b.id : null;
  },
  jarHint(ctx) {
    // 지금 그릇으로는 못 만드는 색이면 비우기부터
    if (ctx.goal && ctx.studio.bowl.volume() > 0.5 && this.nextJar(ctx) == null) return ctx.hint(() => ctx.bDrain, "비우고 다시 해 볼까요?");
    ctx.hint(() => {
      const id = this.nextJar(ctx);
      return ctx.studio.jar(id == null ? 1 : id);
    }, "물감 통을 눌러 봐요!", { answer: true });
  },
  /** 넣을 물감 통이 콩콩 */
  callJar(ctx) {
    const id = this.nextJar(ctx);
    const j = id == null ? null : ctx.studio.jar(id);
    if (j) {
      KP.u.replay(j, "call");
      ctx.after(2600, () => j.classList.remove("call"));
      ctx._hinted = true; // 넣을 통을 짚어 줬으니 손가락 힌트처럼 이 판은 열쇠 별 없음
    }
    return id;
  },
  /** 색 친구 그림 (흑백 + 지금 색) */
  palEl(ctx, name) {
    const p = ctx.PALS[name];
    if (!p || !KP.esrc(p[0])) return "";
    return '<span class="plPal" style="--m:url(&quot;' + new URL(KP.esrc(p[0]), document.baseURI).href + '&quot;)">' + KP.E(p[0]) + "<i></i></span>";
  },
  /** 목표 친구를 지금 그릇 색으로 물들임 */
  tintPal(ctx) {
    const b = ctx.studio.bowl,
      c = b.volume() > 0.3 && b.color();
    const hex = c ? KP.paint.hex(c) : "transparent";
    if (hex === ctx.nowHex) return;
    ctx.nowHex = hex;
    ctx.goalEl.style.setProperty("--now", hex);
  },
  stop(ctx) {
    this.saveBowl(ctx);
  },
  saveBowl(ctx) {
    const b = ctx.studio.bowl;
    KP.store.set("lab:bowl", b.volume() > 0.01 ? b.save() : null);
    KP.store.set("lab:lastName", ctx.lastName || null);
  },

  /** 오늘의 색(목표) 정하기: 아직 못 찾은 도감 색 중 레시피가 쉬운 것부터. 다 찾았으면 아무 색이나(직전 것 빼고) */
  setGoal(ctx, name, avoid) {
    const P = KP.paint;
    const all = P.NAMES.filter((x) => x.dex);
    let g = all.find((x) => x.n === name);
    if (!g) {
      const dex = P.dex();
      const cost = (x) => x.v.reduce((a, b) => a + b, 0) + x.v.filter((b) => b > 0).length * 2;
      const left = all.filter((x) => !dex[x.n]).sort((a, b) => cost(a) - cost(b));
      g = left[0] || KP.u.pick(all.filter((x) => x.n !== name && x.n !== ctx.goal && x.n !== avoid));
    }
    ctx.goal = g.n;
    KP.store.set("lab:goal", g.n);
    const m = Math.min(...g.v.filter((x) => x > 0));
    let h = "";
    g.v.forEach((x, i) => {
      const n = Math.min(4, Math.round(x / m));
      for (let k = 0; k < n; k++) h += '<i style="--c:' + P.BASE[i].hex + '"></i>';
    });
    ctx.goalEl.classList.remove("done");
    ctx.goalEl.style.setProperty("--c", g.hex);
    ctx.goalEl.innerHTML = this.palEl(ctx, g.n) + '<span class="gt"><span class="gn"><span class="gb"></span>' + g.n + '</span><span class="dxRec">' + h + "</span></span>";
  },

  /** 다 섞였을 때 */
  async announce(ctx) {
    const U = KP.u,
      P = KP.paint;
    const c = ctx.studio.bowl.color();
    if (!c) return;
    const nm = P.nameOf(c);
    const hex = P.hex(c);
    ctx.nameTag.innerHTML = '<i style="background:' + hex + '"></i>' + nm.n + "!";
    ctx.nameTag.classList.add("on");
    const isNew = P.discover(nm.n);
    ctx.hint(() => ctx.bKeep, "마음에 들면 내 물감에 담아요!");
    if (ctx.goal && nm.n === ctx.goal) {
      // 🎯 오늘의 색을 만들었음 → 축하, 다음 목표
      // (2026-11-09 콜드 리뷰) 다음 목표가 나오기 전(축하·4초)에 물감을 더 부어 같은 색이 또 나와도 두 번 축하하지 않게 목표를 비워 둠
      const made = ctx.goal;
      ctx.goal = null;
      KP.store.set("lab:goal", null); // 축하 중에 나가도 다음엔 새 목표
      ctx.goalEl.classList.add("done");
      KP.audio.sfx("levelup");
      ctx.lastName = nm.n;
      // 친구가 그릇 위로 크게 나와 제 색을 찾고 춤춤
      const pal = KP.esrc((ctx.PALS[made] || [""])[0]) && ctx.PALS[made];
      const sess = ctx._session;
      if (pal) {
        ctx.hint(null);
        const card = ctx.goalEl.querySelector(".plPal");
        if (card) card.classList.add("on");
        const t = U.el("div", "", this.palEl(ctx, made)).firstChild;
        t.style.setProperty("--now", hex);
        ctx.bowlCell.appendChild(t);
        setTimeout(() => t.classList.add("on"), 700);
        setTimeout(() => t.remove(), 2400);
        await Promise.all([ctx.wait(2300), KP.voice.say(pal[1] + "! 친구가 색을 찾았어요! 고마워요!")]);
        if (!ctx._active || ctx._session !== sess) return;
      }
      const ok = await ctx.win({ msg: "와, 똑같아요! " + nm.n + "! 됐어요!", big: true });
      if (!ok || !ctx._active) return;
      const me = ctx.goalEl;
      if (isNew) KP.voice.say(nm.n + "! 도감에 생겼어요! 마음에 들면 내 물감에 담아요.");
      ctx.after(isNew ? 4200 : 1200, () => {
        if (ctx.goal || me !== ctx.goalEl) return; // 그사이 다시 시작해 새 목표가 정해졌으면 그대로
        this.setGoal(ctx, null, made);
        KP.u.replay(ctx.goalEl, "pop");
        KP.voice.say(this.goalLine(ctx));
        this.jarHint(ctx);
      });
      return;
    }
    if (isNew) {
      KP.audio.sfx("levelup");
      await ctx.win({ msg: "새 색깔 발견! " + nm.n + "!", big: true });
      if (ctx._active) KP.voice.say(nm.n + "! 도감에 생겼어요! 마음에 들면 내 물감에 담아요."); // 색 이름 + 공용 조각 → 자연 음성 (2026-11-09)
    } else if (nm.n !== ctx.lastName) {
      KP.audio.sfx("sparkle");
      KP.voice.say(nm.n + "! 됐어요!");
    }
    ctx.lastName = nm.n;
    if (ctx._active && ctx.goal) this.helpNext(ctx);
  },
  /** 새 목표를 알리는 말 */
  goalLine(ctx) {
    const p = ctx.PALS[ctx.goal];
    return (p ? p[1] + "! 친구가 색을 잃어버렸어요! " : "") + ctx.goal + " 만들어 봐요!";
  },
  /** 다 섞였는데 목표 색이 아님 → 무엇을 더 넣을지 알려 줌 (앞 말이 끝난 뒤). 되돌릴 수 없으면 비우기 */
  helpNext(ctx) {
    const P = KP.paint;
    ctx.after(1500, () => {
      if (!ctx.goal || ctx.changed || KP.celebrating) return; // 그사이 물감을 더 넣었으면 그만
      const id = this.callJar(ctx);
      if (id != null) KP.voice.say(P.BASE[id].n + "! 조금 더 넣어 봐요!", { queue: true });
      else {
        KP.u.replay(ctx.bDrain, "jump");
        KP.voice.say("비우고 다시 해 볼까요?", { queue: true });
      }
      this.jarHint(ctx);
    });
  },

  /** 내 물감에 담기 */
  keep(ctx) {
    const U = KP.u,
      P = KP.paint;
    const st = ctx.studio.state,
      bowl = ctx.studio.bowl;
    if (bowl.volume() < 0.5) return ctx.miss(ctx.bKeep, "먼저 물감을 넣어 봐요!", { soft: true });
    if (st.even < 0.7) return ctx.miss(ctx.bKeep, "먼저 빙글빙글 섞어 볼까요?", { soft: true });
    const tot = bowl.total(),
      c = bowl.color(),
      hex = P.hex(c),
      nm = P.nameOf(c).n;
    P.saveMine(hex, nm, tot);
    ctx.keptHex = hex;
    // 그릇에서 물감 통으로 날아가는 연출
    const a = bowl.cv.getBoundingClientRect();
    const fly = U.el("div", "plFly");
    fly.style.background = hex;
    fly.style.left = a.left + a.width / 2 - 30 + "px";
    fly.style.top = a.top + a.height / 2 - 30 + "px";
    document.body.appendChild(fly);
    this.renderMine(ctx, hex);
    const t = ctx.mine.querySelector(".plSw");
    const b = t ? t.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    requestAnimationFrame(() => {
      fly.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.6)";
      fly.style.opacity = ".6";
    });
    setTimeout(() => fly.remove(), 750);
    KP.audio.sfx("sticker");
    KP.voice.say(nm + "! 내 물감 통에 담았어요! 그림 그릴 때 쓸 수 있어요.");
    U.replay(ctx.bGo, "jump");
    ctx.hint(() => ctx.bGo, "칠하러 가요!");
  },

  /** 🖌️ 칠하러 가기: 색칠 공방을 열고 방금(또는 마지막에) 담은 내 물감을 골라 둠 */
  goPaint(ctx) {
    const P = KP.paint;
    const list = P.mine();
    if (!list.length) return ctx.miss(ctx.bGo, "먼저 내 물감에 담아요!", { soft: true });
    this.saveBowl(ctx);
    P.pick(ctx.keptHex && list.some((m) => m.hex === ctx.keptHex) ? ctx.keptHex : list[0].hex);
    KP.audio.sfx("open");
    if (KP.GAMES.zoopaint) KP.open("zoopaint");
  },

  renderMine(ctx, newHex) {
    const U = KP.u,
      P = KP.paint;
    const list = P.mine();
    ctx.mine.innerHTML = '<span class="lb">' + KP.E("🎨") + " 내 물감</span>";
    if (!list.length) {
      ctx.mine.appendChild(U.el("span", "lb", "· 아직 없어요. 섞어서 담아 보세요!"));
      return;
    }
    list.forEach((m) => {
      const s = U.el("button", "plSw" + (m.hex === newHex ? " new" : ""));
      s.style.background = m.hex;
      s.addEventListener("click", () => {
        KP.audio.sfx("tap2");
        KP.voice.say(m.n || "내 물감");
        U.replay(s, "jump");
      });
      // 어른용: 꾹 누르면 지우기
      KP.hold(s, 1500, () => {
        P.delMine(m.hex);
        this.renderMine(ctx);
        KP.toast("물감을 지웠어요");
      });
      ctx.mine.appendChild(s);
    });
  },

  /** 색깔 도감 — 못 찾은 색은 레시피 방울(물감 색 점)로 힌트 */
  openDex(ctx) {
    const U = KP.u,
      P = KP.paint;
    KP.audio.sfx("open");
    const dex = P.dex();
    const all = P.NAMES.filter((x) => x.dex);
    const got = all.filter((x) => dex[x.n]).length;
    const dx = ctx.dx;
    dx.innerHTML = "";
    const head = U.el("div", "dxHead", KP.E("📖") + "<span>색깔 도감</span><span class=\"sp\"></span><b style=\"font-weight:400\">" + got + " / " + all.length + "</b>");
    const close = U.btn(KP.ui("undo", "↩️") + " 실험실로", "btn");
    close.addEventListener("click", () => {
      KP.audio.sfx("back");
      dx.classList.remove("on");
    });
    head.appendChild(close);
    const grid = U.el("div", "dxGrid");
    const recipe = (v) => {
      const m = Math.min(...v.filter((x) => x > 0));
      let h = "";
      v.forEach((x, i) => {
        const n = Math.min(4, Math.round(x / m));
        for (let k = 0; k < n; k++) h += '<i style="--c:' + P.BASE[i].hex + '"></i>';
      });
      return '<span class="dxRec">' + h + "</span>";
    };
    all.forEach((x, i) => {
      const has = dex[x.n];
      const c = U.el("button", "dxC" + (has ? " got" : ""));
      c.style.animation = "cardIn .4s backwards";
      c.style.animationDelay = i * 25 + "ms";
      c.innerHTML =
        '<span class="dxTop"><span class="dxBlob" style="' + (has ? "background:" + x.hex : "") + '">' + (has ? "" : "?") + "</span>" + (ctx.PALS[x.n] ? KP.E(ctx.PALS[x.n][0], has ? "" : "gray") : "") + "</span><b>" + x.n + "</b>" + (has ? "<small>" + has + "</small>" : recipe(x.v));
      c.addEventListener("click", () => {
        U.replay(c, has ? "jump" : "wrong");
        if (has) return KP.voice.say(x.n + "! 찾았다!"); // 날짜는 화면에만
        // 못 찾은 색을 고르면 그 색에 도전 (실험실로 돌아감)
        if (ctx._pick) return;
        ctx._pick = true;
        KP.audio.sfx("select");
        ctx.after(500, () => {
          ctx._pick = false;
          if (!dx.classList.contains("on")) return;
          dx.classList.remove("on");
          this.setGoal(ctx, x.n);
          U.replay(ctx.goalEl, "pop");
          ctx.say(this.goalLine(ctx));
          this.jarHint(ctx);
        });
      });
      grid.appendChild(c);
    });
    dx.append(head, grid);
    dx.classList.add("on");
    KP.voice.say("색깔 도감이에요!"); // 몇 가지 찾았는지는 화면에만(숫자 문장은 자연 음성이 없음)
  },
});

;

/* ==== js/games/make/pizza.js ==== */
/* 피자 가게 — 배고픈 동물 손님에게 피자를 처음부터 손으로 만들어 줘요 (2026-12-24)
   손님 등장 → ① 반죽 문질러 넓히기 → ② 소스 쓱쓱 → ③ 치즈 솔솔 → ④ 재료 마음대로 → ⑤ 오븐에 쏙 →
   ⑥ 보글보글(거품 톡톡·빙글 돌리기) → ⑦ 드르륵 자르기 → ⑧ 한 조각 쭈욱(치즈가 늘어나다 톡) → 와구와구 →
   ⑨ 배 콕콕 → 웃긴 마무리(꺼억 / 풍선 / 식탁 밑 친구) → 📸 내 작품(kind "pizza")
   - 틀림·시간 제한 없음(noLevel). 주문은 가끔 그림으로만, 안 따라도 맛있게 먹음
   - 반죽·소스·녹는 치즈는 작은 WebGL 판(PizzaSkin)에서 한 장으로 그려 2D 캔버스에 얹음. WebGL 이 안 되면 2D 로 단순하게
   - 좌표: 피자 단위 = 도우 반지름 1, (0,0) 가운데, y 는 아래로. 그림 640 칸에서 도우 반지름 300
   - 그림 규격: tools/out/newgames4/pizza-assets.md (assets/pizza) */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/pizza/";
  const TAU = Math.PI * 2;
  const clamp = U.clamp, lerp = U.lerp;
  const ease = (t) => t * t * (3 - 2 * t);
  const UV = 640 / 600; // 그림 칸 반쪽 = 도우 반지름의 몇 배

  /* 재료: 이름(주문 음성), 크기(피자 반지름 대비 폭), 대신 그림 색 */
  const TOPS = {
    ham: { n: "햄", s: 0.48, c: "#e58a80" },
    mushroom: { n: "버섯", s: 0.48, c: "#d9bd97" },
    pepper: { n: "피망", s: 0.5, c: "#58b536" },
    tomato: { n: "토마토", s: 0.48, c: "#e33b26" },
    olive: { n: "올리브", s: 0.3, c: "#4a4150" },
    corn: { n: "옥수수", s: 0.38, c: "#ffcf2e" },
    shrimp: { n: "새우", s: 0.5, c: "#ff9c78" },
    pineapple: { n: "파인애플", s: 0.5, c: "#ffd34a" },
    broccoli: { n: "브로콜리", s: 0.46, c: "#5fae3c" },
    egg: { n: "달걀", s: 0.55, c: "#ffd152" },
    heart: { n: "하트", s: 0.42, c: "#ff6f7f" },
    bacon: { n: "베이컨", s: 0.62, c: "#d8614f" },
  };
  const ROUND = ["ham", "tomato", "olive", "egg", "mushroom", "corn"]; // 눈이 될 만한 것
  const LONG = ["bacon", "pepper", "shrimp", "pineapple", "heart"]; // 입이 될 만한 것
  const POSES = ["wait", "open", "chew", "wow", "yum", "full"];
  const CUTOFF = { wow: 1, yum: 1, full: 1 }; // 몸 밑이 평평하게 잘린 그림 → 탁자 끝선에서 가림
  /* 손님: k 키 비율, mouth·belly·eyes([x,y,반지름]) = 그림 안 자리(비율), lid 눈꺼풀 색 */
  const WHO = {
    lion: { k: 1, mouth: [0.54, 0.6], belly: [0.52, 0.88], c: "#f3c552", lid: "#f0b843", eyes: { wait: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]], open: [[0.35, 0.47, 0.066], [0.69, 0.42, 0.066]] } },
    elephant: { k: 0.83, mouth: [0.55, 0.57], belly: [0.51, 0.88], c: "#7fb6dc", lid: "#84b0c5", eyes: { wait: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]], open: [[0.37, 0.355, 0.06], [0.66, 0.3, 0.06]] } },
    rabbit: { k: 1, mouth: [0.55, 0.59], belly: [0.51, 0.9], c: "#f3d9de", lid: "#f5d2ae", eyes: { wait: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]], open: [[0.37, 0.45, 0.068], [0.7, 0.4, 0.068]] } },
  };
  /* 배경: edge 탁자 끝선, oven 화덕 입 가운데, ow 화덕 입 폭 (비율) */
  const BG = {
    l: { img: "bg-l", w: 1024, h: 688, edge: 0.345, oven: [0.518, 0.195], ow: 0.155 },
    p: { img: "bg-p", w: 688, h: 1024, edge: 0.322, oven: [0.504, 0.2], ow: 0.21 },
  };
  const NAMES = ["dough-ball", "dough", "sauce", "cheese", "crust", "board", "pin", "ladle", "shaker", "cutter", "peel", "bowl", "bowl-sauce"]
    .concat(Object.keys(TOPS).map((k) => "t-" + k))
    .concat(Object.keys(WHO).flatMap((k) => POSES.map((p) => k + "-" + p)));

  /* ================= 그림 ================= */
  let IMG = {};
  const SPR = new Map();
  const mk = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h == null ? w : h));
    return c;
  };
  const iw = (im) => im.naturalWidth || im.width, ih = (im) => im.naturalHeight || im.height;
  function loadArt(names) {
    const box = IMG;
    return Promise.all(
      names.map(
        (n) =>
          new Promise((res) => {
            if (box[n]) return res();
            const im = new Image();
            im.onload = () => ((box[n] = im), res());
            im.onerror = () => ((box[n] = stand(n)), res()); // 그림이 없어도 놀이는 멈추지 않게
            im.src = DIR + n + ".webp";
          })
      )
    );
  }
  /** 대신 그림 (파일을 못 읽었을 때만) */
  function stand(n) {
    const c = mk(256), x = c.getContext("2d");
    const ball = (cx, cy, rx, ry, col) => {
      const g = x.createRadialGradient(cx - rx * 0.35, cy - ry * 0.4, 2, cx, cy, Math.max(rx, ry) * 1.2);
      g.addColorStop(0, "#fff4dd");
      g.addColorStop(0.35, col);
      g.addColorStop(1, "#6b3a1c");
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
      x.fill();
    };
    const t = n.startsWith("t-") && TOPS[n.slice(2)], w = WHO[n.split("-")[0]];
    if (t) ball(128, 128, 118, 104, t.c);
    else if (w) {
      ball(128, 215, 80, 40, w.c);
      ball(128, 110, 100, 92, w.c);
      x.fillStyle = "#3a2a22";
      [-36, 36].forEach((d) => (x.beginPath(), x.arc(128 + d, 95, 10, 0, TAU), x.fill()));
      x.beginPath();
      x.ellipse(128, 148, 24, /open|wow/.test(n) ? 24 : 6, 0, 0, TAU);
      x.fill();
    } else {
      const col = { sauce: "#cf2f16", cheese: "#ffd873", board: "#8a5a34", crust: "#dd9a4a", dough: "#ecd2a4", "dough-ball": "#ecd2a4" }[n];
      ball(128, 128, n === "sauce" || n === "cheese" ? 101 : 120, n === "sauce" || n === "cheese" ? 101 : n === "pin" ? 34 : 120, col || "#b9814d");
    }
    return c;
  }
  /** 쓸 크기로 미리 줄여 둔 그림 (매번 큰 그림을 줄여 그리면 저가 기기가 느림). shadow: 오른쪽 아래 그림자 포함 */
  function spr(n, w, shadow) {
    w = Math.max(4, Math.round(w));
    const key = n + "|" + w + (shadow ? "s" : "");
    let c = SPR.get(key);
    if (c) return c;
    const im = IMG[n];
    if (!im) return mk(1);
    const h = Math.round((w * ih(im)) / iw(im)), pad = shadow ? Math.ceil(w * 0.14) : 0;
    c = mk(w + pad * 2, h + pad * 2);
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    if (shadow) {
      x.shadowColor = "rgba(70,25,5,.6)";
      x.shadowBlur = w * 0.07;
      x.shadowOffsetX = w * 0.035;
      x.shadowOffsetY = w * 0.06;
    }
    x.drawImage(im, pad, pad, w, h);
    if (SPR.size > 240) SPR.clear();
    SPR.set(key, c);
    return c;
  }
  /** 부드러운 동그라미 (그림자·김·빛·붓 자국) */
  function puff(col, hard = 0) {
    const key = "puff" + col + "|" + hard;
    let c = SPR.get(key);
    if (c) return c;
    c = mk(64);
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 32 * hard, 32, 32, 32);
    g.addColorStop(0, "rgba(" + col + ",1)");
    g.addColorStop(0.5, "rgba(" + col + ",.45)");
    g.addColorStop(1, "rgba(" + col + ",0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    SPR.set(key, c);
    return c;
  }
  /** 가루 치즈 한 가닥 (모양 6가지) */
  function shred(i, L) {
    const key = "shred" + i + "|" + Math.round(L);
    let c = SPR.get(key);
    if (c) return c;
    c = mk(L * 1.5, L * 1.1);
    const x = c.getContext("2d"), w = L * 0.24, b = [0.1, -0.22, 0.3, -0.08, 0.2, -0.3][i] * L, l = L * [0.5, 0.42, 0.46, 0.34, 0.52, 0.4][i];
    x.translate(c.width / 2, c.height / 2);
    x.lineCap = "round";
    const line = (dx, dy, lw, col) => {
      x.strokeStyle = col;
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(-l + dx, dy);
      x.quadraticCurveTo(dx, b + dy, l + dx, dy);
      x.stroke();
    };
    line(w * 0.18, w * 0.42, w, "rgba(110,50,10,.38)");
    line(0, 0, w, "#e9c671");
    line(-w * 0.05, -w * 0.08, w * 0.78, "#fbe6a2");
    line(-w * 0.1, -w * 0.2, w * 0.3, "#fffbe0");
    SPR.set(key, c);
    return c;
  }
  function darker(c) {
    const d = mk(c.width, c.height), x = d.getContext("2d");
    x.drawImage(c, 0, 0);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(122,62,18,.82)";
    x.fillRect(0, 0, d.width, d.height);
    return d;
  }

  /* ================= 피자 겉면 (WebGL 한 장) =================
     mask: R 소스 두께, G 치즈 양, B 붓이 지나간 결. rad: 각도별 반죽 반지름 */
  const NA = 48, NR = 12; // 반죽 그물: 각도 × 고리
  const VS = "attribute vec2 a;attribute vec2 b;varying vec2 q;void main(){q=b;gl_Position=vec4(a.x/" + UV.toFixed(5) + ",-a.y/" + UV.toFixed(5) + ",0.,1.);}";
  const FS = `
precision highp float;
varying vec2 q;
uniform sampler2D tD,tC,tS,tH,tM;
uniform float thick,melt,bake,time;
uniform vec3 touch;
uniform vec3 bub[8];
float limit(vec2 p){float r=length(p),a=atan(p.y,p.x);return r+.012*sin(a*7.)+.009*sin(a*13.+1.);}
vec2 cov(vec2 p,vec3 m,float n){
  float l=limit(p);
  float s=smoothstep(.2,.42,m.r+n*.12)*smoothstep(.845,.815,l);
  float th=mix(1.05,.15,melt);
  float c=smoothstep(th,th+.16,m.g+n*.22)*smoothstep(.885,.85,l);
  return vec2(s,c);
}
float hgt(vec2 p,vec3 m,float n,out vec2 k){
  k=cov(p,m,n);
  float ridge=sin(m.b*22.)*.5+.5;
  return mix(k.x*(.42+.13*ridge),.74+.4*m.g,k.y);
}
void main(){
  vec2 uv=.5+q*.46875;
  float rr=length(q);
  vec4 d=texture2D(tD,uv);
  vec4 cr=texture2D(tC,uv);
  float n=texture2D(tH,.5+q.yx*.33).g-.78;
  float n2=texture2D(tS,.5+q*.31).r-.75;
  float bk=smoothstep(0.,1.,clamp(bake*1.35-.2+n*.5+rr*.12,0.,1.));
  vec4 base=mix(d,cr,bk);
  // 두꺼운 반죽일 때는 둥근 덩어리처럼
  float dome=clamp(rr/.985,0.,1.);
  vec2 dn=q*dome*dome;
  float dl=dot(normalize(vec3(dn*1.25,sqrt(max(.02,1.-dome*dome)))),normalize(vec3(-.45,-.6,.75)));
  base.rgb=mix(base.rgb,vec3(.965,.86,.69)*(.62+.46*dl)*base.a,thick*.82);
  // 누른 자리 옴폭
  vec2 td=q-touch.xy;float dent=touch.z*exp(-dot(td,td)*22.);
  base.rgb*=1.-dent*.16;
  base.rgb+=base.a*dent*.10*max(0.,dot(normalize(td+.0001),vec2(.6,.75)));
  vec3 m=texture2D(tM,uv).rgb;
  float e=.0065;
  vec2 k,kx,ky;
  float h=hgt(q,m,n,k);
  float hx=hgt(q+vec2(e*2.1,0.),texture2D(tM,uv+vec2(e,0.)).rgb,n,kx);
  float hy=hgt(q+vec2(0.,e*2.1),texture2D(tM,uv+vec2(0.,e)).rgb,n,ky);
  vec2 g=vec2(hx-h,hy-h)*1.5;
  float bubA=0.;vec2 bn=vec2(0.);float rim=0.;
  for(int i=0;i<8;i++){
    float br=bub[i].z;vec2 o=q-bub[i].xy;float l=length(o)/max(br,.0001);
    if(br>.002&&l<1.){bubA=max(bubA,smoothstep(1.,.86,l)*k.y);bn=o/br*(.35+l*.9);rim=smoothstep(.55,1.,l);}
  }
  vec3 L=normalize(vec3(-.5,-.62,.62));
  vec3 HV=normalize(L+vec3(0.,0.,1.));
  vec3 N=normalize(vec3(-g,.42));
  float dif=max(.12,dot(N,L));
  float sp=pow(max(0.,dot(N,HV)),38.);
  vec3 col=base.rgb;
  // 소스·치즈 가장자리의 옅은 그늘
  float sh=clamp(max(kx.x+ky.x,kx.y+ky.y)*.5-max(k.x,k.y),0.,1.);
  col*=1.-sh*.28;
  vec3 s=texture2D(tS,.5+q*.36).rgb;
  s=mix(s,vec3(.86,.19,.07),.45);
  s*=.74+.52*dif+n2*.2;
  s+=vec3(1.,.72,.55)*sp*.6*(1.-bake*.4);
  s*=1.-bake*.13;
  col=mix(col,s,k.x*base.a);
  // 녹은 치즈
  vec3 ht=texture2D(tH,.5+q*.335).rgb;
  float shine=sin(q.x*19.+time*1.7)*sin(q.y*17.-time*1.3);
  vec3 pale=vec3(1.,.90,.60)*(.97+n*.35+shine*.06*(1.-abs(bake-.5)));
  vec3 c=mix(pale,ht,smoothstep(.3,1.,bake));
  c*=(.74+.42*dif)*mix(vec3(1.08,.94,.66),vec3(1.),smoothstep(.12,.55,dif));
  c+=vec3(1.,.95,.8)*sp*.4;
  if(bubA>0.){
    vec3 bN=normalize(vec3(bn,.75));
    vec3 bc=mix(vec3(1.,.93,.66),vec3(.95,.68,.28),rim*.75)*(.62+.52*dot(bN,L));
    bc+=vec3(1.)*pow(max(0.,dot(bN,HV)),30.)*.85;
    c=mix(c,bc,bubA);
  }
  col=mix(col,c,k.y*base.a);
  gl_FragColor=vec4(col,base.a);
}`;
  class PizzaSkin {
    constructor(px) {
      this.cv = mk(px);
      this.out = mk(px); // 2D 에 얹을 결과
      this.ox = this.out.getContext("2d");
      this.mask = mk(256);
      this.mx = this.mask.getContext("2d");
      this.raw = mk(512); // 내려앉은 가루 치즈
      this.rx = this.raw.getContext("2d");
      this.rad = new Float32Array(NA).fill(1);
      this.bub = new Float32Array(24);
      this.touch = [0, 0, 0];
      this.drag = [0, 0];
      this.thick = 0;
      this.gl = null;
      try {
        this.initGL();
      } catch (e) {
        console.warn("피자 겉면: 2D 로 대신", e && e.message);
        this.gl = null;
      }
      if (!this.gl) (this.sa = mk(256)), (this.ca = mk(256));
      this.reset();
    }
    reset() {
      this.mx.globalCompositeOperation = "source-over";
      this.mx.globalAlpha = 1;
      this.mx.fillStyle = "#000";
      this.mx.fillRect(0, 0, 256, 256);
      this.rx.clearRect(0, 0, 512, 512);
      if (this.sa) [this.sa, this.ca].forEach((c) => c.getContext("2d").clearRect(0, 0, 256, 256));
      this.melt = this.bake = 0;
      this.bub.fill(0);
      this.touch = [0, 0, 0];
      this.drag = [0, 0];
      this.maskDirty = true;
    }
    resize(px) {
      this.cv.width = this.cv.height = this.out.width = this.out.height = px;
    }
    initGL() {
      const gl = this.cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
      if (!gl) return;
      const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader");
        return o;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(p);
      this.u = {};
      ["tD", "tC", "tS", "tH", "tM", "thick", "melt", "bake", "time", "touch", "bub"].forEach((n) => (this.u[n] = gl.getUniformLocation(p, n)));
      const tex = (unit, src) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
      };
      ["dough", "crust", "sauce", "cheese"].forEach((n, i) => {
        const c = mk(512), x = c.getContext("2d");
        x.imageSmoothingQuality = "high";
        x.drawImage(IMG[n], 0, 0, 512, 512);
        tex(i, c);
        gl.uniform1i(this.u[["tD", "tC", "tS", "tH"][i]], i);
      });
      tex(4, this.mask);
      gl.uniform1i(this.u.tM, 4);
      const idx = [], uv = (this.uv = new Float32Array(NA * (NR + 1) * 2));
      this.pos = new Float32Array(NA * (NR + 1) * 2);
      for (let k = 0; k <= NR; k++)
        for (let i = 0; i < NA; i++) {
          const o = (k * NA + i) * 2, a = (i / NA) * TAU, r = (k / NR) * 1.045;
          uv[o] = Math.cos(a) * r;
          uv[o + 1] = Math.sin(a) * r;
          if (k < NR) {
            const j = (i + 1) % NA, p0 = k * NA + i, p1 = k * NA + j;
            idx.push(p0, p0 + NA, p1, p1, p0 + NA, p1 + NA);
          }
        }
      this.n = idx.length;
      const attr = (name, data, mode) => {
        const b = gl.createBuffer(), l = gl.getAttribLocation(p, name);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, mode);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
        return b;
      };
      attr("b", uv, gl.STATIC_DRAW);
      this.pb = attr("a", this.pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      gl.clearColor(0, 0, 0, 0);
      gl.disable(gl.BLEND);
      this.gl = gl;
    }
    get lost() {
      return !!(this.gl && this.gl.isContextLost());
    }
    /** 소스 붓 자국: 붓털 여러 가닥이 지나간 방향으로 결을 남김 */
    sauce(x0, y0, x1, y1, r) {
      const g = this.mx, S = 128 / UV, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (r * 0.3)));
      const nx = d ? -(y1 - y0) / d : 0, ny = d ? (x1 - x0) / d : 1, R = r * S * 1.3;
      g.globalCompositeOperation = "lighter";
      for (let i = 1; i <= n; i++) {
        const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
        g.globalAlpha = 0.6;
        g.drawImage(puff("150,0,0"), 128 + x * S - R, 128 + y * S - R, R * 2, R * 2);
        for (let k = -3; k <= 3; k++) {
          const o = (k / 3) * r * 0.85 + Math.sin(k * 5.3) * r * 0.06, q = r * S * (0.2 + 0.1 * Math.abs(Math.sin(k * 2.7)));
          g.globalAlpha = 0.18 + 0.14 * Math.abs(Math.sin(k * 7.1));
          g.drawImage(puff("0,0,60"), 128 + (x + nx * o) * S - q, 128 + (y + ny * o) * S - q, q * 2, q * 2);
        }
        if (this.sa) this.sa.getContext("2d").drawImage(puff("0,0,0", 0.5), 128 + x * S - R * 0.8, 128 + y * S - R * 0.8, R * 1.6, R * 1.6);
      }
      g.globalAlpha = 1;
      this.maskDirty = true;
    }
    /** 치즈 한 가닥이 내려앉음 */
    cheese(x, y, rot, i, len) {
      const S = 128 / UV, g = this.mx, R = 0.18 * S, T = 256 / UV, s = shred(i, len * T), r = this.rx;
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.62;
      g.drawImage(puff("0,120,0"), 128 + x * S - R, 128 + y * S - R, R * 2, R * 2);
      g.globalAlpha = 1;
      if (this.ca) this.ca.getContext("2d").drawImage(puff("0,0,0", 0.4), 128 + x * S - R, 128 + y * S - R, R * 2, R * 2);
      r.setTransform(Math.cos(rot), Math.sin(rot), -Math.sin(rot), Math.cos(rot), 256 + x * T, 256 + y * T);
      r.drawImage(s, -s.width / 2, -s.height / 2);
      r.setTransform(1, 0, 0, 1, 0, 0);
      this.maskDirty = true;
    }
    render(time) {
      const o = this.ox, W = this.out.width, gl = this.gl;
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.globalAlpha = 1;
      o.clearRect(0, 0, W, W);
      if (gl && !gl.isContextLost()) {
        const { pos, uv, rad, touch, drag, u } = this;
        for (let k = 0; k <= NR; k++)
          for (let i = 0; i < NA; i++) {
            const c = (k * NA + i) * 2, x = uv[c] * rad[i], y = uv[c + 1] * rad[i], dx = x - touch[0], dy = y - touch[1], w = Math.exp(-(dx * dx + dy * dy) * 9);
            pos[c] = x + drag[0] * w;
            pos[c + 1] = y + drag[1] * w;
          }
        gl.viewport(0, 0, this.cv.width, this.cv.height);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.pb);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
        if (this.maskDirty) {
          gl.activeTexture(gl.TEXTURE4);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.mask);
          this.maskDirty = false;
        }
        gl.uniform1f(u.thick, this.thick);
        gl.uniform1f(u.melt, this.melt);
        gl.uniform1f(u.bake, this.bake);
        gl.uniform1f(u.time, time % 1000);
        gl.uniform3f(u.touch, touch[0], touch[1], touch[2]);
        gl.uniform3fv(u.bub, this.bub);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
        o.drawImage(this.cv, 0, 0, W, W);
      } else this.flat(o, W);
      if (this.melt < 0.66) {
        o.globalAlpha = clamp(1 - this.melt * 1.5, 0, 1);
        o.drawImage(this.raw, 0, 0, W, W);
        o.globalAlpha = 1;
      }
      return this.out;
    }
    /** WebGL 이 없을 때: 그림을 모양대로 오려 겹침 */
    flat(o, W) {
      const m = this.rad.reduce((a, b) => a + b, 0) / NA;
      o.save();
      o.translate(W / 2, W / 2);
      o.scale(m, m);
      const put = (n, a, mask) => {
        if (a <= 0) return;
        o.globalAlpha = a;
        if (!mask) return o.drawImage(IMG[n], -W / 2, -W / 2, W, W);
        const t = mk(256), x = t.getContext("2d");
        x.drawImage(mask, 0, 0);
        x.globalCompositeOperation = "source-in";
        x.drawImage(IMG[n], 0, 0, 256, 256);
        o.drawImage(t, -W / 2, -W / 2, W, W);
      };
      put("dough", 1);
      put("crust", clamp(this.bake * 1.3, 0, 1));
      if (this.sa) {
        put("sauce", 1, this.sa);
        put("cheese", this.melt, this.ca);
      }
      o.restore();
    }
    dispose() {
      const e = this.gl && this.gl.getExtension("WEBGL_lose_context");
      if (e) e.loseContext();
      this.gl = null;
      [this.cv, this.out, this.mask, this.raw].forEach((c) => (c.width = c.height = 1));
    }
  }

  /* ================= 문지르는 소리 (손이 움직이는 동안 이어짐) ================= */
  const RUB = { dough: [330, 0.9, 0.5], sauce: [760, 2.2, 0.5], cut: [1900, 1.6, 0.3], sizzle: [5200, 0.7, 0.16] }; // 가운데 주파수, Q, 크기
  class Rub {
    constructor() {
      this.on = null;
    }
    set(kind, amt) {
      const c = A.ctx();
      if (!c || c.state !== "running") return;
      if (!this.on || this.on.kind !== kind) {
        this.stop();
        const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0);
        for (let i = 0, v = 0; i < n; i++) {
          v = v * 0.55 + (Math.random() * 2 - 1) * 0.45;
          d[i] = v * (kind === "sizzle" && Math.random() < 0.002 ? 6 : 1);
        }
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = b;
        s.loop = true;
        f.type = "bandpass";
        f.frequency.value = RUB[kind][0];
        f.Q.value = RUB[kind][1];
        g.gain.value = 0;
        s.connect(f);
        f.connect(g);
        g.connect(A.dest());
        s.start();
        this.on = { kind, s, f, g };
      }
      const o = this.on, t = c.currentTime, K = RUB[kind];
      amt = clamp(amt, 0, 1);
      o.g.gain.setTargetAtTime(amt * K[2], t, 0.04);
      if (kind !== "sizzle") o.f.frequency.setTargetAtTime(K[0] * (0.7 + amt * 0.9), t, 0.05);
    }
    stop() {
      const o = this.on;
      this.on = null;
      if (!o) return;
      try {
        o.g.gain.setTargetAtTime(0, A.ctx().currentTime, 0.04);
        o.s.stop(A.ctx().currentTime + 0.2);
      } catch (e) {}
    }
  }

  /* ================= 놀이 ================= */
  const ACTIVE = ["dough", "sauce", "cheese", "tops", "carry", "bake", "cut", "pull", "full"]; // 아이가 손으로 하는 단계
  const RUBS = ["dough", "sauce", "cheese", "cut", "bake"]; // 문지르는 단계
  class Shop {
    constructor(ctx, host) {
      this.ctx = ctx;
      this.host = host;
      this.bg = U.el("div", "pzBg");
      this.glow = U.el("div", "pzGlow");
      this.cv = U.el("canvas", "pzCv");
      this.go = U.btn("<i></i><b>" + KP.ui("next", "▶️") + "</b>", "pzGo");
      this.go.setAttribute("aria-label", "오븐에 넣기");
      this.cam = U.btn(KP.ui("camera", "📸"), "pzCam");
      this.cam.setAttribute("aria-label", "사진 찍기");
      host.append(this.bg, this.glow, this.cv, this.go, this.cam);
      this.x = this.cv.getContext("2d");
      this.parts = [];
      this.an = [];
      this.rub = new Rub();
      this.q = 1; // 화질 (느리면 낮춤)
      this.t = 0;
      this.zoom = 0; // 오븐 속 들여다보기 0~1
      this.shake = 0;
      this.phase = "";
      this.finger = null;
      this.talkEnd = 0;
      this.round = 0;
      this.frames = [];
      this.boardQ = this.boardV = this.rubAmt = 0;
      this.size();
      this.skin = new PizzaSkin(this.skinPx());
      this.bind();
    }
    skinPx() {
      return clamp(Math.round(this.R * 2 * UV * this.k), 320, 640);
    }

    /* ---------- 화면 배치 (태블릿 가로 / 폰 가로 / 세로) ---------- */
    size() {
      const W = (this.W = Math.max(200, this.host.clientWidth)), H = (this.H = Math.max(160, this.host.clientHeight));
      this.k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.5e6 / (W * H))) * this.q;
      this.cv.width = Math.round(W * this.k);
      this.cv.height = Math.round(H * this.k);
      const tall = (this.tall = H > W * 1.05), low = !tall && H < 430, B = tall ? BG.p : BG.l;
      let line;
      this.cx = W / 2;
      if (tall) {
        line = H * 0.29;
        this.ky = 0.86;
        this.R = Math.min(W * 0.41, H * 0.225);
        this.cy = line + this.R * this.ky * 1.08 + H * 0.02;
        this.cyMid = Math.max(this.cy, H * 0.575); // 재료 그릇이 없을 때는 빈 탁자 가운데로
      } else {
        line = H * (low ? 0.36 : 0.37);
        this.ky = 0.67;
        this.R = Math.min((H * 0.63) / (2.2 * this.ky), W * 0.25);
        this.cy = H * 0.975 - this.R * this.ky * 1.13;
      }
      // 배경: 꽉 채우되 탁자 끝선이 line 에 오게
      const s = Math.max(W / B.w, line / (B.edge * B.h), (H - line) / ((1 - B.edge) * B.h));
      this.bgX = (W - B.w * s) / 2;
      this.bgY = clamp(line - B.edge * B.h * s, H - B.h * s, 0);
      this.line = this.bgY + B.edge * B.h * s;
      this.ov = [this.bgX + B.oven[0] * B.w * s, this.bgY + B.oven[1] * B.h * s, B.ow * B.w * s];
      Object.assign(this.bg.style, { width: B.w * s + "px", height: B.h * s + "px", backgroundImage: "url(" + DIR + B.img + ".webp)" });
      this.bgT();
      // 손님 자리: 화덕을 가리지 않게 양옆
      this.ah = tall ? Math.min(W * 0.37, this.line * 0.72) : Math.min(this.line * 1.02, W * 0.24);
      const ax = tall ? W * 0.185 : clamp(this.ov[0] - this.ov[2] * 0.95 - this.ah * 0.5, this.ah * 0.5, W * 0.33);
      this.seats = [[ax, this.line + this.ah * 0.1], [W - ax, this.line + this.ah * 0.1]];
      this.an.forEach((a) => ([a.x, a.y] = this.seats[a.seat]));
      // 재료 그릇 자리 6개
      this.spots = [];
      if (tall) {
        const y0 = this.cy + this.R * this.ky * 1.16, hh = H - y0;
        this.bw = Math.min(W * 0.31, hh * 0.56);
        for (let i = 0; i < 6; i++) this.spots.push([W * (0.18 + 0.32 * (i % 3)), y0 + hh * (i < 3 ? 0.27 : 0.75)]);
      } else {
        this.bw = Math.min(W * 0.18, (H - this.line) * 0.46);
        const room = this.cx - this.R * 1.16, bx = Math.max(this.bw * 0.54, room * 0.5);
        for (let i = 0; i < 6; i++) {
          const r = i % 3, d = bx + [0.12, -0.05, 0.08][r] * this.bw;
          this.spots.push([i < 3 ? d : W - d, lerp(this.line + this.bw * 0.36, H - this.bw * 0.42, r / 2)]);
        }
      }
      this.go.style.left = this.ov[0] + "px";
      this.go.style.top = this.ov[1] + "px";
      this.go.style.setProperty("--w", clamp(this.ov[2] * 1.2, 76, 190) + "px");
      if (this.skin && Math.abs(this.skin.out.width - this.skinPx()) > 60) this.skin.resize(this.skinPx());
      this.cyTop = this.cy;
      if (!tall) this.cyMid = this.cy;
      this.cy = lerp(this.cyMid, this.cyTop, this.bowlIn || 0);
      this.dirty = true;
    }
    /** 배경 확대: 오븐 속을 들여다보면 화덕 입이 화면 가운데로 커짐 */
    bgT() {
      const z = ease(this.zoom), s = lerp(1, Math.max((this.R * 2.7) / this.ov[2], 2), z);
      const x = lerp(this.ov[0], this.W / 2, z), y = lerp(this.ov[1], this.H * 0.4, z);
      this.bg.style.transform = "translate(" + (x - (this.ov[0] - this.bgX) * s).toFixed(1) + "px," + (y - (this.ov[1] - this.bgY) * s).toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
      this.glow.style.opacity = z.toFixed(3);
    }
    toP(x, y) {
      return [(x - this.cx) / this.R, (y - this.cy) / (this.R * this.ky)];
    }
    toS(px, py) {
      return [this.cx + px * this.R, this.cy + py * this.R * this.ky];
    }

    /* ---------- 말 (서로 자르지 않게: 말하는 중이면 덜 중요한 말은 건너뛰고, 안내는 뒤에 이어 말함) ---------- */
    talk(text, must) {
      const now = performance.now();
      if (text === this.talkNext && now >= this.talkEnd) this.talkTok++; // 기다리던 같은 말을 두 번 하지 않게
      if (now < this.talkEnd) {
        if (!must) return;
        const tok = (this.talkTok = (this.talkTok || 0) + 1), ph = this.phase;
        this.talkNext = text;
        this.ctx.after(this.talkEnd - now + 60, () => tok === this.talkTok && ph === this.phase && this.talk(text, true));
        return;
      }
      this.talkNext = null;
      const end = (this.talkEnd = now + 900 + text.length * 170);
      KP.voice.say(text).then(() => {
        if (this.talkEnd === end) this.talkEnd = performance.now() + 80;
      });
    }
    guide(text) {
      this.ctx.instr = this.guideT = text;
      this.idle = 0;
      this.talk(text, true);
    }

    /* ---------- 새 판 ---------- */
    fresh() {
      this.round++;
      const sk = this.skin;
      sk.reset();
      this.rT = new Float32Array(NA); // 반죽이 가려는 반지름 (rad 는 출렁이며 따라감)
      this.rv = new Float32Array(NA);
      const p = Math.random() * 6;
      for (let i = 0; i < NA; i++) sk.rad[i] = this.rT[i] = 0.47 + 0.015 * Math.sin((i / NA) * TAU * 2 + p) + 0.01 * Math.sin((i / NA) * TAU * 3 + p * 2);
      sk.thick = 1;
      this.ball = 1; // 처음 반죽 덩어리 그림의 진하기
      this.ballY = -this.H;
      this.ballV = 0;
      this.cover = new Uint8Array(400);
      this.falls = [];
      this.tops = [];
      this.flyTops = [];
      this.strands = [];
      this.crumbs = [];
      this.bubs = [];
      this.board = { x: 0, y: 0, s: 1 };
      this.slices = this.baked = this.snap = this.held = this.tool = this.liveFace = this.thief = this.fill = this.star = this.guideT = null;
      this.bowlK = [0, 0, 0, 0, 0, 0]; // 그릇마다 나와 있는 정도
      this.placed = this.fed = this.over = this.fails = this.peelK = this.bakeIn = this.rot = this.rotV = this.pokes = this.bowlIn = this.zoom = 0;
      this.saved = this.faceSeen = false;
      this.cam.classList.remove("on");
      this.go.classList.remove("on");
      this.bgT();
      const ks = U.shuffle(Object.keys(WHO));
      if (this.lastMain === ks[0]) ks.push(ks.shift());
      this.lastMain = ks[0];
      const side = U.rand(2);
      this.main = this.animal(ks[0], side);
      this.pal = this.animal(ks[1], 1 - side);
      this.extra = ks[2]; // 식탁 밑에 숨은 친구
      this.an = [this.main, this.pal];
      // 재료 6가지: 눈·입이 될 것을 꼭 넣어 얼굴을 만들 수 있게
      const eyes = U.sample(ROUND, 2), mouths = U.sample(LONG, 2);
      this.kinds = U.shuffle([...eyes, ...mouths, ...U.sample(Object.keys(TOPS).filter((k) => !eyes.includes(k) && !mouths.includes(k)), 2)]);
      this.bowls = this.kinds.map((k) => ({ k, sq: 0, sv: 0, seed: U.rand(1000) }));
      this.order = this.round > 1 && Math.random() < 0.45 ? { k: U.pick(this.kinds), done: false } : null;
      this.dirty = true;
      this.talkEnd = 0;
      this.setPhase("enter");
      this.main.inAt = this.t + 0.15;
      this.pal.inAt = this.t + 1;
      this.talk("배고파요!");
      this.ctx.after(700, () => this.rumble());
      this.ctx.after(1500, () => {
        this.main.hop(1);
        this.talk("피자 주세요!", true);
      });
      this.ctx.after(2300, () => this.toDough());
    }
    rumble() {
      for (let i = 0; i < 4; i++) A.tone(95 + Math.random() * 40, { to: 60 + Math.random() * 40, dur: 0.16, vol: 0.22, when: i * 0.14, type: "triangle" });
      this.main.shiver = 0.5;
    }
    animal(k, seat) {
      const s = this, w = WHO[k];
      const a = {
        k, seat, x: this.seats[seat][0], y: this.seats[seat][1], pose: "wait", poseT: 0, inAt: 1e9, in: 0, jy: 0, jv: 0, sq: 0, sv: 0, lean: 0, rot: 0, fat: 0, fatT: 0,
        blink: 1 + Math.random() * 3, bl: 0, busy: false, ox: 0, oy: 0, scale: 1, ph: Math.random() * 6,
        set(p, d) {
          if (a.pose !== p) (a.pose = p), (a.sv += 1.4);
          a.poseT = d ? s.t + d : 0;
        },
        hop(n) {
          a.jv = -Math.sqrt(n || 1) * 2.1;
          a.sv -= 2;
        },
        get h() {
          return s.ah * w.k * a.scale;
        },
        get w() {
          const im = IMG[k + "-wait"];
          return (a.h * iw(im)) / ih(im);
        },
        at(f) {
          return [a.x + a.ox + (f[0] - 0.5) * a.w * (1 + a.fat * 0.16), a.y + a.oy + (a.jy - 1 + f[1]) * a.h];
        },
        mouth: () => a.at(w.mouth),
      };
      return a;
    }
    setPhase(p) {
      this.phase = p;
      this.idle = this.noGain = 0;
      this.touched = false;
      this.rub.stop();
    }
    /** 도구 자리: 오른쪽 아래 빈 탁자 */
    takeTool(k) {
      const t = this.tall;
      this.tool = { k, hx: t ? this.W * 0.64 : Math.min(this.W - this.R * 0.5, this.cx + this.R * 1.66), hy: t ? this.H * 0.9 : this.H * 0.72, x: this.W * 1.4, y: this.H * 0.7, rot: 0, roll: 0, sh: 0, held: false };
    }

    /* ---------- ① 반죽 ---------- */
    toDough() {
      this.setPhase("dough");
      this.takeTool("pin");
      this.guide("반죽을 쭉쭉 밀어요!");
    }
    /** 문지른 방향 앞쪽 가장자리가 밀려 나감 (밀대는 더 넓게, 앞뒤 같이) */
    knead(x0, y0, x1, y1) {
      const [ax, ay] = this.toP(x0, y0), [bx, by] = this.toP(x1, y1), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
      const sk = this.skin, pin = this.tool.held, i0 = ((Math.round((Math.atan2(by, bx) / TAU) * NA) % NA) + NA) % NA;
      if (!d || Math.hypot(bx, by) > sk.rad[i0] * (pin ? 1.35 : 1.18)) return;
      sk.touch = [bx, by, 1];
      sk.drag[0] = clamp(sk.drag[0] + dx * 0.4, -0.13, 0.13);
      sk.drag[1] = clamp(sk.drag[1] + dy * 0.4, -0.13, 0.13);
      const ta = Math.atan2(by + (dy / d) * 0.75, bx + (dx / d) * 0.75), wide = pin ? 0.72 : 0.5, gain = pin ? 0.55 : 0.42;
      const mean = this.rT.reduce((a, b) => a + b, 0) / NA;
      for (let i = 0; i < NA; i++) {
        let da = Math.abs((i / NA) * TAU - ((ta + TAU) % TAU));
        if (da > Math.PI) da = TAU - da;
        let w = 0.07 + Math.exp((-da * da) / (wide * wide)); // 한 곳만 문질러도 전체가 조금씩은 넓어짐
        if (pin) w += 0.45 * Math.exp(-((Math.PI - da) ** 2) / (wide * wide));
        this.rT[i] += Math.min(d, 0.4) * gain * w * Math.pow(clamp(1.03 - this.rT[i], 0, 1), 0.7) * (this.rT[i] < mean ? 1.35 : 1);
      }
      if (Math.random() < 0.35) this.flour(x1, y1, 1);
      this.ball = Math.max(0, this.ball - d * 1.8);
      this.rubAmt = Math.min(1, this.rubAmt + d * 1.6);
      this.doughCheck();
    }
    doughCheck() {
      if (this.rT.reduce((a, b) => a + b, 0) / NA > 0.93) this.doughDone();
    }
    doughDone() {
      this.setPhase("doughEnd");
      for (let i = 0; i < NA; i++) (this.rT[i] = 1), (this.rv[i] += 1.6);
      A.tone(180, { to: 420, dur: 0.22, vol: 0.25, type: "triangle" });
      A.sfx("sparkle");
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU, [x, y] = this.toS(Math.cos(a), Math.sin(a));
        this.part({ x, y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 - 20, g: 30, life: 0.7, col: "255,250,238", s: this.R * 0.18, fade: true, gro: 1.3 });
      }
      this.cheer("wow");
      this.tool.leave = true;
      this.ctx.after(900, () => this.toSauce());
    }

    /* ---------- ② 소스 ---------- */
    toSauce() {
      this.setPhase("sauce");
      this.cover.fill(0);
      this.coverN = 0;
      this.skin.rad.fill(1);
      this.takeTool("ladle");
      this.guide("소스를 쓱쓱 발라요!");
    }
    /** 덮인 자리 세기 (피자 안쪽 20×20 칸) → 덮인 비율 */
    mark(x, y, r, lim) {
      for (let j = 0; j < 20; j++)
        for (let i = 0; i < 20; i++) {
          const gx = (i + 0.5) / 10 - 1, gy = (j + 0.5) / 10 - 1, o = j * 20 + i;
          if (gx * gx + gy * gy > 0.6 || (gx - x) ** 2 + (gy - y) ** 2 > r * r) continue;
          if (this.cover[o] < lim && ++this.cover[o] === lim) this.coverN++;
        }
      return this.coverN / 188; // 안쪽 칸 수 ≈ 188
    }
    /** 아직 덜 덮인 칸 가운데 (x, y) 에 가장 가까운 곳. 다 덮였으면 null */
    gap(x, y, lim) {
      let b = null, bd = 1e9;
      for (let o = 0; o < 400; o++) {
        const gx = ((o % 20) + 0.5) / 10 - 1, gy = (Math.floor(o / 20) + 0.5) / 10 - 1, d = (gx - x) ** 2 + (gy - y) ** 2;
        if (d < bd && this.cover[o] < lim && gx * gx + gy * gy <= 0.6) (bd = d), (b = [gx, gy]);
      }
      return b;
    }
    /** 같은 자리만 문지르거나 누르고 있어도 소스가 옆의 빈 곳으로 번져 나감 */
    ooze(x, y, amt) {
      this.over += amt;
      if (this.over < 0.3 || this.phase !== "sauce") return;
      this.over = 0;
      const q = this.gap(x, y, 1);
      if (!q) return;
      const d = Math.hypot(q[0] - x, q[1] - y) || 1, k = Math.min(0.2, d) / d;
      this.skin.sauce(q[0] + (x - q[0]) * k, q[1] + (y - q[1]) * k, q[0], q[1], 0.17);
      this.dirty = true;
      this.sauceCheck(this.mark(q[0], q[1], 0.19, 1));
    }
    spread(x0, y0, x1, y1) {
      const a = this.toP(x0, y0), b = this.toP(x1, y1), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.hypot(b[0], b[1]) > 1.05) return;
      this.skin.sauce(a[0], a[1], b[0], b[1], 0.17);
      this.skin.touch = [b[0], b[1], 0.5];
      this.dirty = true;
      const n = Math.ceil(d / 0.12) || 1, c0 = this.coverN;
      let c = 0;
      for (let i = 1; i <= n; i++) c = this.mark(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), 0.19, 1);
      this.rubAmt = Math.min(1, this.rubAmt + d * 1.7);
      if (Math.random() < d * 1.2) this.spit(x1, y1, "214,48,20", 1);
      this.sauceCheck(c);
      if (this.coverN === c0) this.ooze(b[0], b[1], d);
    }
    sauceCheck(c) {
      if (c > 0.86 && this.phase === "sauce") {
        this.setPhase("sauceEnd");
        this.fill = 1; // 남은 틈은 저절로 스르르 퍼짐
        A.sfx("sparkle");
        this.cheer("yum");
        this.tool.leave = true;
        this.ctx.after(850, () => this.toCheese());
      }
    }

    /* ---------- ③ 치즈 ---------- */
    toCheese() {
      this.setPhase("cheese");
      this.fill = null;
      this.cover.fill(0);
      this.coverN = 0;
      this.shaken = 0;
      this.takeTool("shaker");
      this.guide("치즈를 솔솔 뿌려요!");
    }
    sprinkle(x, y, n) {
      for (let i = 0; i < n && this.falls.length < 90; i++) {
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * this.R * 0.27, c = Math.cos(a) * r;
        let g = [x + c, y + Math.sin(a) * r * this.ky + this.R * 0.1];
        const p = this.toP(g[0], g[1]);
        if (Math.hypot(p[0], p[1]) < 0.86 && this.cover[clamp(Math.floor((p[1] + 1) * 10), 0, 19) * 20 + clamp(Math.floor((p[0] + 1) * 10), 0, 19)] >= 3) {
          const q = this.gap(p[0], p[1], 3); // 이미 수북한 자리면 옆의 빈 곳으로 흩어짐
          if (q) g = this.toS(q[0] + U.randf(-0.08, 0.08), q[1] + U.randf(-0.08, 0.08));
        }
        this.falls.push({ x: x + c * 0.4, y: y - this.R * 0.16, gx: g[0], gy: g[1], z: 1, v: 0, rot: Math.random() * TAU, vr: U.randf(-9, 9), i: U.rand(6) });
      }
    }
    land(f) {
      const p = this.toP(f.gx, f.gy);
      if (Math.hypot(p[0], p[1]) > 0.86) {
        if (this.crumbs.length < 60 && f.gy > this.line) this.crumbs.push(f); // 밖에 떨어진 것은 탁자에 남음
        return;
      }
      this.skin.cheese(p[0], p[1], f.rot, f.i, 0.13 + Math.random() * 0.03);
      this.dirty = true;
      if (Math.random() < 0.35) A.tone(900 + Math.random() * 700, { to: 500, dur: 0.035, vol: 0.05 });
      if (this.mark(p[0], p[1], 0.17, 3) > 0.84 && this.phase === "cheese") {
        this.setPhase("cheeseEnd");
        A.sfx("sparkle");
        this.cheer("wow");
        this.tool.leave = true;
        this.ctx.after(800, () => this.toTops());
      }
    }

    /* ---------- ④ 재료 ---------- */
    toTops() {
      this.setPhase("tops");
      this.tool = null;
      A.sfx("whoosh");
      if (this.order) this.main.hop(1);
      this.guide(this.order ? TOPS[this.order.k].n + " 많이 주세요!" : "맛있는 걸 올려 봐요!");
    }
    addTop(k, x, y) {
      const p = this.toP(x, y), L = Math.hypot(p[0], p[1]), m = Math.min(0.84, 1.03 - TOPS[k].s * 0.5);
      if (L > m) (p[0] *= m / L), (p[1] *= m / L);
      const t = { k, x: p[0], y: p[1], rot: U.randf(-0.25, 0.25), sq: 0, sv: 6 };
      this.tops.push(t);
      A.note(A.SCALE[this.tops.length % 12], { inst: "marimba", dur: 0.25, vol: 0.22 });
      A.tone(200, { to: 110, dur: 0.09, vol: 0.2 });
      this.spit(...this.toS(p[0], p[1]), "255,240,190", 3);
      for (const o of this.tops) if (o !== t && Math.hypot(o.x - t.x, o.y - t.y) < 0.4) o.sv += 1.5;
      this.an.forEach((a) => (a.sv += 0.8));
      const od = this.order;
      if (od && !od.done && this.tops.filter((q) => q.k === od.k).length >= 3) {
        od.done = true;
        this.main.set("wow", 1.6);
        this.main.hop(1.6);
        A.sfx("good");
        this.talk("우와! 고마워요!");
      } else this.checkFace();
      this.placed++;
      this.noGain = 0;
      if (this.placed >= 3 && !this.go.classList.contains("on")) {
        this.show(this.go);
        this.ctx.after(600, () => this.phase === "tops" && this.guide("오븐에 쏙 넣어요!"));
      }
      if (this.tops.length >= 34) this.toCarry();
    }
    /** 얼굴처럼 놓였나: 같은 재료 둘(눈)이 나란히 + 아래쪽 가운데에 무언가(입) */
    findFace() {
      const T = this.tops;
      for (let i = 0; i < T.length; i++)
        for (let j = i + 1; j < T.length; j++) {
          const a = T[i], b = T[j], dx = Math.abs(a.x - b.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (a.k !== b.k || Math.abs(a.y - b.y) > 0.24 || dx < 0.34 || dx > 1.15) continue;
          const mouth = T.filter((c) => c !== a && c !== b && Math.abs(c.x - mx) < 0.45 && c.y - my > 0.26 && c.y - my < 1.1);
          if (mouth.some((c) => Math.abs(c.x - mx) < 0.26)) return { eyes: [a, b], mouth };
        }
      return null;
    }
    checkFace() {
      const f = !this.faceSeen && this.findFace();
      if (!f) return;
      this.faceSeen = true;
      this.liveFace = Object.assign(f, { until: this.t + 2 });
      this.an.forEach((a, i) => this.ctx.after(i * 160, () => (a.set("wow", 2.2), a.hop(2))));
      A.sfx("levelup");
      this.talk("우와! 얼굴 피자다!", true);
    }

    /* ---------- ⑤ 오븐으로 ---------- */
    toCarry() {
      if (this.phase !== "tops") return;
      this.go.classList.remove("on");
      this.setPhase("carry");
      this.fails = 0;
      this.held = null;
      A.sfx("whoosh");
      if (this.guideT !== "오븐에 쏙 넣어요!") this.guide("오븐에 쏙 넣어요!");
    }
    ovenSpot() {
      return [this.ov[0] - this.cx, this.ov[1] + this.ov[2] * 0.2 - this.cy];
    }
    enterOven() {
      if (this.phase !== "carry") return;
      this.held = null;
      this.setPhase("into");
      A.tone(300, { to: 90, dur: 0.4, vol: 0.25 });
      A.noise({ dur: 0.6, vol: 0.2, lp: 500, attack: 0.1 });
      this.ctx.after(650, () => {
        this.setPhase("bake");
        this.bakeT = this.bakeIn = 0;
        this.nextBub = 0;
        this.board = { x: 0, y: 0, s: 1 };
        this.guide("거품을 톡톡 터뜨려요!");
      });
    }

    /* ---------- ⑥ 굽기 ---------- */
    /** 돌린 피자 위의 점 → 화면 */
    bakeS(px, py) {
      const c = Math.cos(this.rot), s = Math.sin(this.rot);
      return this.toS(px * c - py * s, px * s + py * c);
    }
    popBub(b, byHand) {
      const [x, y] = this.bakeS(b.x, b.y);
      b.dead = true;
      A.tone(360 + Math.random() * 260, { to: 1100, dur: 0.09, vol: byHand ? 0.26 : 0.08 });
      this.spit(x, y, "255,222,130", byHand ? 9 : 3);
      if (!byHand) return;
      this.bakeT += 0.055;
      this.steam(x, y, 2);
      this.boardV += 1.2;
      for (const t of this.tops) if (Math.hypot(t.x - b.x, t.y - b.y) < 0.35) t.sv += 4;
    }
    bakeDone() {
      const sk = this.skin;
      this.setPhase("ding");
      sk.melt = sk.bake = 1;
      sk.bub.fill(0);
      this.dirty = true;
      A.note("E6", { inst: "bell", dur: 1.4, vol: 0.34 });
      A.note("C6", { inst: "bell", dur: 1.4, vol: 0.2, when: 0.02 });
      this.talk("다 됐어요!", true);
      for (let i = 0; i < 14; i++) this.steam(this.cx + U.randf(-0.7, 0.7) * this.R, this.cy + U.randf(-0.4, 0.4) * this.R, 1);
      this.ctx.after(900, () => {
        this.setPhase("out");
        this.rot = Math.atan2(Math.sin(this.rot), Math.cos(this.rot));
        this.rotV = 0;
        A.sfx("whoosh");
      });
      this.ctx.after(2200, () => {
        this.rot = 0;
        this.snap = this.photo();
        this.show(this.cam);
        this.an.forEach((a, i) => (a.set("wow", 2), this.ctx.after(i * 150, () => a.hop(1.5))));
        const f = this.findFace();
        if (f) {
          // 얼굴 피자가 살아나서 인사
          this.liveFace = Object.assign(f, { until: this.t + 3.2, big: true });
          this.talk("안녕!", true);
          [0, 0.13, 0.26, 0.42, 0.55].forEach((w, i) => A.tone(520 + (i % 2) * 180, { to: 760, dur: 0.1, vol: 0.18, when: 0.7 + w, type: "triangle" }));
        } else this.talk("우와!");
        this.ctx.after(f ? 3300 : 1300, () => this.toCut());
      });
    }

    /* ---------- ⑦ 자르기 ---------- */
    toCut() {
      this.setPhase("cut");
      this.liveFace = null;
      // 구운 피자 + 재료를 한 장으로
      const S = clamp(this.skin.out.width, 400, 640), x = (this.baked = mk(S)).getContext("2d");
      this.skin.touch[2] = 0;
      x.drawImage(this.skin.render(this.t), 0, 0, S, S);
      this.paintTops(x, S / 2, S / 2, S / 2 / UV);
      this.side = darker(this.baked);
      this.cutN = this.cutP = 0;
      this.takeTool("cutter");
      this.guide("피자를 쓱쓱 잘라요!");
    }
    cutA(i) {
      return Math.PI / 6 + (i * Math.PI) / 3;
    }
    paintTops(x, cx, cy, R) {
      for (const t of this.tops) {
        const s = spr("t-" + t.k, TOPS[t.k].s * R, true);
        this.put(x, s, cx + t.x * R, cy + t.y * R, t.rot, 1, 1);
      }
    }
    /** 칼을 굴림: 문지른 만큼 선을 따라 나아감 */
    roll(x0, y0, x1, y1) {
      const d = Math.hypot(x1 - x0, y1 - y0) / this.R, a = this.cutA(this.cutN);
      this.cutP += d * 0.62;
      this.rubAmt = Math.min(1, this.rubAmt + d * 2);
      const u = this.cutP * 2 - 1;
      if (Math.random() < 0.5) this.spit(...this.toS(Math.cos(a) * u, Math.sin(a) * u), "226,160,80", 1);
      if (this.cutP < 1) return;
      const c = this.baked.width / 2, r = c / UV;
      for (const cv of [this.baked, this.side]) {
        const g = cv.getContext("2d");
        g.save();
        g.translate(c, c);
        g.rotate(a);
        g.globalCompositeOperation = "destination-out";
        g.fillRect(-r * 1.05, -r * 0.008, r * 2.1, r * 0.016);
        g.restore();
      }
      A.sfx("snap");
      this.shake = 0.35;
      this.cutP = 0;
      if (++this.cutN >= 3) this.toPull();
    }

    /* ---------- ⑧ 당기기 · 먹이기 ---------- */
    toPull() {
      this.setPhase("pull");
      this.fails = 0;
      this.tool.leave = true;
      const S = this.baked.width, r = S / 2 / UV, w = r * 1.12, h = r * 1.05;
      const angTo = (t, m) => Math.abs(Math.atan2(Math.sin(Math.atan2(t.y, t.x) - m), Math.cos(Math.atan2(t.y, t.x) - m)));
      this.slices = [];
      for (let i = 0; i < 6; i++) {
        const mid = this.cutA(i) + Math.PI / 6, cv = mk(w, h), x = cv.getContext("2d");
        // 조각 그림: 위가 도우 끝, 아래가 뾰족한 끝
        x.translate(w / 2, h);
        x.beginPath();
        x.moveTo(0, 0);
        x.arc(0, 0, r * 1.05, -Math.PI * (2 / 3) + 0.008, -Math.PI / 3 - 0.008);
        x.closePath();
        x.clip();
        x.rotate(-Math.PI / 2 - mid);
        x.drawImage(this.baked, -S / 2, -S / 2);
        this.slices.push({
          i, mid, cv, side: darker(cv), out: 0, ov: 1.4, state: "rest", x: 0, y: 0, lift: 0, ang: mid + Math.PI / 2, bend: 0, bv: 0, bites: 0,
          tops: this.tops.filter((t) => angTo(t, mid) < Math.PI / 6 + 0.04).map((t) => t.k),
        });
      }
      A.sfx("pop");
      this.guide("한 조각 쭈욱 당겨요!");
    }
    sliceRest(s) {
      const o = 0.008 + s.out * 0.024;
      return this.toS(Math.cos(s.mid) * o, Math.sin(s.mid) * o);
    }
    /** 조각 안의 점(u 옆, v 뾰족한 끝에서 도우 쪽) → 화면. 들릴수록 납작함이 풀림 */
    slicePt(s, u, v) {
      const c = Math.cos(s.ang), n = Math.sin(s.ang), R = this.R;
      return [s.x + (u * c + v * n) * R, s.y + (u * n - v * c) * R * lerp(this.ky, 1, s.lift)];
    }
    grab(s, x, y) {
      if (s.state === "rest") {
        [s.x, s.y] = s.home = this.sliceRest(s);
        s.state = "pull";
        // 치즈 가닥: 옆 조각이 남아 있는 쪽 가장자리마다
        this.strands = [];
        this.strOf = s;
        for (const side of [-1, 1]) {
          if (this.slices[(s.i + side + 6) % 6].state !== "rest") continue;
          for (let k = 0; k < 6; k++) {
            const v = 0.14 + k * 0.11 + U.randf(-0.03, 0.03), u = side * v * 0.5, p = this.slicePt(s, side * (v * 0.6 + 0.045), v);
            this.strands.push({ u, v, ax: p[0], ay: p[1], w: this.R * U.randf(0.055, 0.105), max: this.R * U.randf(0.65, 1.3), ph: Math.random() * 6, cut: 0 });
          }
        }
        this.pulled0 = this.strands.length;
        A.tone(150, { to: 210, dur: 0.16, vol: 0.2, type: "triangle" });
      } else A.sfx("pick");
      this.held = { type: "slice", s, ox: s.x - x, oy: s.y - y };
    }
    feed(a, s) {
      a.busy = true;
      if (this.held && this.held.s === s) this.held = null;
      this.fails = 0;
      if (this.strOf === s) this.strands = [];
      s.state = "eat";
      s.by = a;
      this.fed++;
      this.noGain = 0;
      const after = (ms, f) => this.ctx.after(ms, f), N = 4;
      a.set("open");
      for (let i = 0; i < N; i++)
        after(90 + i * 330, () => {
          s.bites = i + 1;
          a.set("chew");
          after(170, () => i < N - 1 && a.set("open"));
          a.sv += 4;
          A.noise({ dur: 0.09, vol: 0.3, bp: 900 + Math.random() * 500, q: 1.2 });
          A.tone(170, { to: 95, dur: 0.09, vol: 0.2, type: "triangle" });
          this.spit(...a.mouth(), U.pick(["240,180,90", "255,225,140", "210,60,30"]), 6);
          if (i === N - 1) s.state = "gone";
        });
      for (let i = 0; i < 5; i++) after(90 + N * 330 + i * 150, () => ((a.sv += i % 2 ? -2.4 : 2.4), A.noise({ dur: 0.05, vol: 0.12, bp: 700, q: 2 })));
      this.talk(U.pick(["냠냠냠!", "맛있다!", "정말 맛있어요!"]));
      a.fatT += 0.4;
      after(90 + N * 330 + 760, () => {
        this.react(a, s.tops);
        after(1500, () => {
          a.busy = false;
          if (this.phase !== "pull") return;
          if (this.fed >= 4 && !this.an.some((b) => b.busy)) this.toFull();
          else if (this.fed === 1) this.guide("한 조각 쭈욱 당겨요!");
        });
      });
    }
    /** 재료마다 다른 반응 */
    react(a, ks) {
      const after = (ms, f) => this.ctx.after(ms, f), k = ks.length ? U.pick(ks) : "cheese", R = this.R;
      const boing = () => A.sfx("boing");
      a.set("yum", 1.6);
      switch (k) {
        case "corn": // 옥수수가 팡팡
          a.set("wow", 1.5);
          for (let i = 0; i < 9; i++)
            after(i * 110, () => {
              const [x, y] = a.mouth();
              this.part({ x, y, vx: U.randf(-170, 170), vy: U.randf(-420, -240), g: 900, life: 1.1, sp: "t-corn", s: R * 0.15, vr: 8 });
              A.sfx("pop");
              a.sv += 1.5;
            });
          break;
        case "shrimp": // 팔딱팔딱 재주넘기
          [0, 520].forEach((t, i) => after(t, () => (a.hop(2.6), (a.spin = i ? -1 : 1), (a.spinT = 0), boing())));
          break;
        case "mushroom": // 커졌다 작아졌다
          a.set("wow", 1.4);
          a.grow = 0;
          boing();
          break;
        case "pineapple": // 살랑살랑 춤
          a.dance = 1.5;
          A.melody([["G4", 1], ["C5", 1], ["E5", 1], ["C5", 1], ["E5", 1], ["G5", 2]], { beat: 0.17, inst: "marimba", vol: 0.2 });
          break;
        case "pepper":
        case "broccoli": // 으으… 어? 맛있다!
          a.set("full", 0.7);
          a.shiver = 0.7;
          A.tone(300, { to: 180, dur: 0.5, vol: 0.14, type: "triangle" });
          after(750, () => (a.set("wow", 1), a.hop(2), A.sfx("good")));
          break;
        case "tomato": // 푸슉
          a.set("wow", 1);
          for (let i = 0; i < 3; i++)
            after(i * 200, () => {
              const [x, y] = a.mouth();
              for (let j = 0; j < 8; j++) this.part({ x, y, vx: U.randf(-260, 260), vy: U.randf(-300, 20), g: 800, life: 0.7, col: "226,50,28", hard: 0.6, s: R * U.randf(0.04, 0.09) });
              A.noise({ dur: 0.12, vol: 0.18, bp: 1400, bpTo: 500, q: 1.5 });
              a.sv += 3;
            });
          break;
        case "heart":
          for (let i = 0; i < 7; i++)
            after(i * 130, () => {
              const [x, y] = a.at([U.randf(0.15, 0.85), 0.25]);
              this.part({ x, y, vx: U.randf(-30, 30), vy: -120, g: -30, life: 1.3, sp: "t-heart", s: R * 0.17, fade: true });
              A.note(A.SCALE[4 + i], { inst: "bell", dur: 0.3, vol: 0.12 });
            });
          break;
        case "bacon":
        case "ham": // 귀에서 김이 칙칙
          for (let i = 0; i < 3; i++)
            after(i * 330, () => {
              for (const f of [0.08, 0.92]) {
                const [x, y] = a.at([f, 0.35]);
                for (let j = 0; j < 5; j++) this.part({ x, y, vx: (f < 0.5 ? -1 : 1) * U.randf(60, 190), vy: U.randf(-70, 10), g: -40, life: 0.7, col: "255,255,255", s: R * U.randf(0.1, 0.2), fade: true, gro: 1.4 });
              }
              A.noise({ dur: 0.22, vol: 0.16, hp: 2500 });
              a.sv += 3;
            });
          break;
        case "olive": // 어질어질
          a.dizzy = 1.4;
          A.tone(500, { to: 260, dur: 0.6, vol: 0.14 });
          A.tone(260, { to: 620, dur: 0.6, vol: 0.14, when: 0.6 });
          break;
        case "egg": // 쭈욱 길어짐
          a.set("wow", 1.4);
          [0, 500].forEach((t) => after(t, () => ((a.sv -= 9), boing())));
          break;
        default:
          a.hop(1.8);
          A.sfx("good");
      }
    }

    /* ---------- ⑨ 배불러요 → 웃긴 마무리 ---------- */
    toFull() {
      this.setPhase("full");
      if (this.held && this.held.s && this.held.s.state !== "eat") this.held.s.state = "free"; // 들고 있던 조각은 내려놓음
      this.held = null;
      this.strands = [];
      const a = (this.star = this.main.fatT >= this.pal.fatT ? this.main : this.pal);
      a.fatT = Math.max(a.fatT, 1);
      a.set("full");
      if (!this.ends || !this.ends.length) this.ends = U.shuffle(["burp", "balloon", "sneak"]); // 세 가지를 돌아가며
      this.end = this.ends.pop();
      this.talk("배불러요!", true);
      this.ctx.after(1500, () => this.phase === "full" && this.guide("배를 콕콕 눌러 봐요!"));
    }
    poke() {
      const a = this.star;
      this.pokes++;
      a.sv += 6;
      a.fatT = Math.min(1.7, a.fatT + 0.2);
      A.tone(150 + this.pokes * 60, { to: 320 + this.pokes * 90, dur: 0.18, vol: 0.28, type: "triangle" });
      this.spit(...a.at(WHO[a.k].belly), "255,250,235", 6);
      if (this.pokes < 3) {
        a.set(this.pokes === 1 ? "yum" : "full", 0.8);
        this.an.forEach((b) => b !== a && b.set("yum", 0.8));
        return;
      }
      this.setPhase("finale");
      this[this.end]();
    }
    burp() {
      const a = this.star, o = this.an.find((b) => b !== a), after = (ms, f) => this.ctx.after(ms, f);
      a.set("chew");
      a.fatT = 2;
      a.shiver = 0.6;
      for (let i = 0; i < 4; i++) A.tone(80 + i * 25, { to: 120 + i * 25, dur: 0.14, vol: 0.24, when: i * 0.14, type: "triangle" });
      after(650, () => {
        a.set("wow", 1.7);
        a.fatT = 0;
        a.sv -= 7;
        this.shake = 1.4;
        this.talkEnd = 0;
        this.talk("꺼억!");
        A.tone(130, { to: 62, dur: 0.75, vol: 0.4, type: "sawtooth", attack: 0.03 });
        A.noise({ dur: 0.7, vol: 0.2, lp: 320 });
        const [x, y] = a.mouth(), dir = o.x > a.x ? 1 : -1;
        for (let i = 0; i < 26; i++) this.part({ x, y, vx: dir * U.randf(120, 620), vy: U.randf(-160, 130), g: -30, life: U.randf(0.6, 1.3), col: U.pick(["255,250,238", "255,236,196"]), s: this.R * U.randf(0.14, 0.36), fade: true, gro: 1.6 });
        this.tops.slice(0, 8).forEach((t) => this.part({ x, y, vx: dir * U.randf(80, 480), vy: U.randf(-460, -160), g: 900, life: 1.4, sp: "t-" + t.k, s: this.R * 0.18, vr: U.randf(-9, 9) }));
        after(260, () => {
          o.set("wow", 1.2);
          o.blown = dir;
          o.bw = 0;
          o.hop(1.4);
        });
      });
      after(2700, () => this.laugh());
    }
    balloon() {
      const a = this.star, after = (ms, f) => this.ctx.after(ms, f);
      a.set("full");
      a.fatT = 2.4;
      A.tone(200, { to: 700, dur: 1, vol: 0.2, type: "triangle" });
      after(500, () => (a.fly = { t: 0 }));
      this.an.find((b) => b !== a).set("wow", 3);
      after(2100, () => {
        a.set("wow");
        A.noise({ dur: 1.7, vol: 0.26, bp: 1500, bpTo: 380, q: 3 });
        A.tone(720, { to: 140, dur: 1.7, vol: 0.12, type: "sawtooth" });
      });
      after(3900, () => {
        A.sfx("boom");
        this.shake = 0.9;
        a.sv += 9;
        this.flour(a.x, a.y, 14);
        after(500, () => this.laugh());
      });
    }
    /** 식탁 밑에 숨어 있던 친구가 남은 피자를 냠 — 콕 누르면 딴 데서 까꿍 */
    async sneak() {
      const c = this.ctx, live = () => !this.dead && c._active && this.phase === "finale";
      this.star.set("yum", 1);
      this.star.fatT = 0.8;
      const T = (this.thief = this.animal(this.extra, 0));
      Object.assign(T, { in: 1, up: 0, k2: 0, scale: 1.3 });
      await c.wait(600);
      if (!live()) return;
      this.slices.forEach((s) => s.state !== "gone" && (s.state = "steal")); // 남은 조각을 식탁 밑으로 슬금슬금
      A.sfx("slide");
      await c.wait(750);
      if (!live()) return;
      const xs = this.tall ? [0.5, 0.24, 0.76] : [0.5, 0.15, 0.85];
      for (let n = 0; n < 3; n++) {
        T.found = false;
        T.x = this.W * xs[n];
        T.up = 1;
        T.set("chew");
        A.sfx("boing");
        const t0 = this.t;
        while (live() && !T.found && this.t - t0 < (n ? 2.4 : 3.2)) {
          await c.wait(140);
          if (this.t - t0 > 1.5) continue;
          T.sv += 3;
          A.noise({ dur: 0.05, vol: 0.14, bp: 800, q: 2 });
          this.spit(T.x, this.H - this.ah * 0.42, "255,220,130", 3);
        }
        if (!live()) return;
        T.set("wow");
        T.hop(1.3);
        this.an.forEach((b) => (b.set("wow", 0.9), b.hop(1)));
        A.tone(500, { to: 1100, dur: 0.16, vol: 0.24, type: "triangle" });
        if (!n) this.talk("깜짝 놀랐지?");
        await c.wait(650);
        if (!live()) return;
        if (n === 2) break;
        T.up = 0;
        A.sfx("slide");
        await c.wait(420);
        if (!live()) return;
      }
      T.set("yum");
      for (let i = 0; i < 4; i++) c.after(i * 230, () => T.hop(0.8));
      this.laugh();
    }
    laugh() {
      this.setPhase("laugh");
      this.an.forEach((a, i) => {
        a.set("yum");
        a.fatT = 0.15;
        for (let k = 0; k < 4; k++) this.ctx.after(i * 90 + k * 230, () => a.hop(0.7));
      });
      A.sfx("good");
      this.talk("고마워요!", true);
      this.ctx.after(1500, () => this.showPhoto());
    }

    /* ---------- 📸 내 작품 ---------- */
    photo() {
      const W = 960, H = 720, c = mk(W, H), x = c.getContext("2d"), b = IMG["bg-l"], s = Math.max(W / iw(b), H / ih(b));
      const line = BG.l.edge * ih(b) * s, R = 262, P = R * UV;
      x.imageSmoothingQuality = "high";
      x.drawImage(b, (W - iw(b) * s) / 2, 0, iw(b) * s, ih(b) * s);
      x.save();
      x.beginPath();
      x.rect(0, 0, W, line + 1);
      x.clip();
      for (const a of this.an) {
        const im = IMG[a.k + "-wow"], h = 268 * WHO[a.k].k, w = (h * iw(im)) / ih(im);
        x.drawImage(im, (a.seat ? W - 180 : 180) - w / 2, line + 12 - h, w, h);
      }
      x.restore();
      const top = mk(900), tx = top.getContext("2d");
      tx.drawImage(this.skin.render(this.t), 0, 0, 900, 900);
      this.paintTops(tx, 450, 450, 450 / UV);
      x.translate(W / 2, 476);
      x.scale(1, 0.8);
      x.globalAlpha = 0.6;
      x.drawImage(puff("60,25,5", 0.45), -R * 1.3, -R * 1.15, R * 2.72, R * 2.7);
      x.globalAlpha = 1;
      x.drawImage(IMG.board, -R * 1.16, -R * 1.16, R * 2.32, R * 2.32);
      x.drawImage(darker(top), -P, -P + 16, P * 2, P * 2);
      x.drawImage(top, -P, -P, P * 2, P * 2);
      return c;
    }
    showPhoto() {
      this.setPhase("photo");
      this.cam.classList.remove("on");
      const card = (this.card = U.btn("", "pzCard")), im = U.el("img");
      card.setAttribute("aria-label", "사진 저장하기");
      im.src = this.snap.toDataURL("image/jpeg", 0.8);
      im.alt = "";
      card.append(im, U.el("i", "", this.saved ? KP.ui("check", "✅") : KP.ui("camera", "📸")));
      this.host.appendChild(card);
      this.show(card);
      A.sfx("whoosh");
      this.ctx.tap(card, (e) => this.meant(e, card) && this.save(card));
      if (!this.saved) this.guide("사진을 찰칵!");
      this.ctx.after(this.saved ? 1800 : 6500, () => this.finish());
    }
    async save(from) {
      if (this.saving || !this.snap) return;
      if (this.saved) return void this.talk("벌써 찍었어요!");
      this.saving = true;
      const me = this.round;
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
      const fl = U.el("div", "pzFlash");
      this.host.appendChild(fl);
      this.ctx.after(420, () => fl.remove());
      const img = this.snap.toDataURL("image/jpeg", 0.86);
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "pizza", img, t: Date.now(), date: KP.gate.monthDay() });
      this.saving = false;
      if (this.dead || !this.ctx._active) return;
      if (ok === false) return void KP.toast("저장하지 못했어요");
      KP.toast("🖼️ 내 작품에 저장했어요!");
      this.flyHome(img, from);
      A.sfx("sticker");
      if (me !== this.round) return;
      this.saved = true;
      this.cam.classList.remove("on");
      this.talk("찰칵! 내 작품에 저장했어요!", true);
      if (this.phase === "photo") {
        if (this.card) this.card.classList.add("gone");
        this.ctx.after(2300, () => this.finish());
      }
    }
    flyHome(img, el) {
      const r = el.getBoundingClientRect(), hb = this.ctx.root.querySelector(".bar .home"), b = hb ? hb.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img", "pzFly"), w = Math.min(this.W * 0.5, 380);
      f.src = img;
      Object.assign(f.style, { left: r.left + r.width / 2 - w / 2 + "px", top: r.top + r.height / 2 - w * 0.37 + "px", width: w + "px" });
      document.body.appendChild(f);
      const to = "translate(" + (b.left + b.width / 2 - r.left - r.width / 2) + "px," + (b.top + b.height / 2 - r.top - r.height / 2) + "px) scale(.06) rotate(20deg)";
      const an = f.animate([{ transform: "none" }, { transform: "scale(1.06) rotate(-3deg)", offset: 0.25 }, { transform: to, opacity: 0.6 }], { duration: 950, easing: "cubic-bezier(.5,0,.6,1)" });
      an.onfinish = an.oncancel = () => {
        f.remove();
        if (hb) U.replay(hb, "bump");
      };
    }
    async finish() {
      if (this.phase !== "photo") return;
      this.setPhase("done");
      if (this.card) this.card.remove();
      this.card = null;
      this.ctx.score.add();
      const big = this.round % 3 === 0;
      const ok = await this.ctx.win({ noLevel: true, big, msg: big ? "피자 가게 최고!" : U.pick(["손님이 좋아해요!", "맛있대요!"]) });
      if (ok && !this.dead) this.fresh();
    }

    /* ================= 손가락 ================= */
    bind() {
      const pt = (e) => {
        const r = this.cv.getBoundingClientRect();
        return [((e.clientX - r.left) * this.W) / (r.width || 1), ((e.clientY - r.top) * this.H) / (r.height || 1)];
      };
      this.cv.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        A.unlock();
        const f = this.finger;
        // 손바닥이 먼저 닿아 제자리에서 떨기만 하면 새 손가락이 이어받음 (끌고 있는 손가락은 지킴)
        if (f && f.far > 24 && (this.held || performance.now() - f.at < 500)) return;
        if (f) this.up(true);
        const [x, y] = pt(e);
        this.finger = { id: e.pointerId, x, y, sx: x, sy: y, far: 0, at: performance.now() };
        try {
          this.cv.setPointerCapture(e.pointerId);
        } catch (er) {}
        this.idle = 0;
        this.touched = true;
        this.down(x, y);
      });
      this.cv.addEventListener("pointermove", (e) => {
        let f = this.finger;
        // 두 손으로 문지르다 한 손을 떼면 남은 손이 이어서
        if (!f && e.buttons && RUBS.includes(this.phase)) {
          const [x, y] = pt(e);
          f = this.finger = { id: e.pointerId, x, y, sx: x, sy: y, far: 0, at: performance.now() };
          if (this.tool && !this.tool.leave) this.tool.held = this.phase !== "dough";
        }
        if (!f || f.id !== e.pointerId) return;
        const [x, y] = pt(e), ox = f.x, oy = f.y;
        if (Math.hypot(x - ox, y - oy) < 0.5) return;
        f.x = x;
        f.y = y;
        f.far = Math.max(f.far, Math.hypot(x - f.sx, y - f.sy));
        f.at = performance.now();
        this.idle = 0;
        this.move(ox, oy, x, y);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => this.cv.addEventListener(n, (e) => this.finger && this.finger.id === e.pointerId && this.up()));
      this.host.addEventListener("pointerdown", () => (this.pressAt = performance.now()), true);
      this.ctx.tap(this.go, (e) => this.meant(e, this.go) && this.toCarry());
      this.ctx.tap(this.cam, (e) => this.meant(e, this.cam) && this.save(this.cam));
    }
    show(btn) {
      btn.shownAt = performance.now();
      btn.classList.add("on");
    }
    /** 단추가 나타나기 전부터 누르고 있던 손가락이면 무시 (손을 뗄 때의 click 이 막 나타난 단추에 닿음) */
    meant(e, btn) {
      return !e.isTrusted || e.pointerType === "" || (this.pressAt || 0) >= btn.shownAt;
    }
    /** 손님을 누르면 언제든 까르르 */
    tickle(x, y) {
      const a = this.an.find((q) => Math.abs(x - q.x) < q.w * 0.5 && y < q.y && y > q.y - q.h);
      if (!a || a.fly || a.busy || this.zoom > 0.5) return false;
      a.hop(0.9);
      if (a.pose !== "full") a.set("yum", 0.9);
      A.tone(420, { to: 760, dur: 0.12, vol: 0.18, type: "triangle" });
      A.tone(500, { to: 860, dur: 0.12, vol: 0.16, type: "triangle", when: 0.13 });
      if (a === this.main && this.guideT) this.talk(this.guideT);
      return true;
    }
    down(x, y) {
      const p = this.phase, T = this.tool, [px, py] = this.toP(x, y), on = Math.hypot(px, py) < 1.1;
      if (on) this.boardV += 0.5;
      if (T && !T.leave && (p === "dough" || p === "sauce" || p === "cheese")) {
        const onTool = Math.hypot(x - T.x, y - T.y) < Math.max(64, this.R * 0.5);
        T.held = p !== "dough" || onTool; // 반죽은 맨손도, 밀대도 됨
        if (onTool) A.sfx("pick");
        if (onTool && !on) return;
      }
      if (p === "dough" && on) {
        A.tone(210, { to: 90, dur: 0.12, vol: 0.28 });
        this.skin.touch = [px, py, 1];
        this.flour(x, y, 5);
        for (let i = 0; i < NA; i++) (this.rv[i] += 0.5), (this.rT[i] += 0.05 * clamp(1.05 - this.rT[i], 0, 0.6) ** 0.5); // 콕콕 눌러도 넓어짐
        this.ball = Math.max(0, this.ball - 0.45);
        return void this.doughCheck();
      }
      if (p === "sauce" && on) {
        A.tone(320, { to: 130, dur: 0.14, vol: 0.2 });
        this.spread(x, y, x + 1, y + 1);
        return this.ooze(px, py, 0.3);
      }
      if (p === "cheese" && y > this.line) {
        A.noise({ dur: 0.08, vol: 0.12, hp: 3000 });
        return this.sprinkle(x, y, 7);
      }
      if (p === "tops" && this.downTops(x, y)) return;
      if (p === "carry") {
        this.held = { type: "board", ox: this.board.x - x, oy: this.board.y - y };
        return void A.sfx("pick");
      }
      if (p === "bake") {
        let b = null, bd = 1e9;
        for (const q of this.bubs) {
          const s = this.bakeS(q.x, q.y), d = Math.hypot(s[0] - x, s[1] - y);
          if (q.r > 0.02 && !q.dead && d < bd) (bd = d), (b = q);
        }
        if (b && bd < Math.max(44, b.r * this.R * 1.4)) this.popBub(b, true);
        else if (on) {
          A.sfx("tap2");
          this.boardV += 2;
          this.steam(x, y, 2);
          this.bakeT += 0.012;
        }
        return;
      }
      if (p === "cut") {
        A.sfx("pick");
        return this.roll(x, y, x + this.R * 0.4, y); // 콕 눌러도 조금씩 잘림
      }
      if (p === "pull") {
        const s = this.sliceAt(x, y);
        if (s) return this.grab(s, x, y);
      }
      const bi = p === "tops" ? -1 : this.spots.findIndex((q, i) => this.bowlK[i] > 0.8 && Math.hypot(q[0] - x, q[1] - y) < this.bw * 0.55);
      const th = this.thief;
      if (p === "finale" && th && th.up && Math.abs(x - th.x) < this.ah * 0.85 && y > this.H - this.ah * 1.5) return void (th.found = true);
      if (p === "full" && Math.abs(x - this.star.x) < this.star.w * 0.62 && y < this.star.y + this.ah * 0.2) return this.poke();
      if (this.tickle(x, y)) return;
      if (bi >= 0 && this.zoom < 0.5) {
        // 아직(또는 이제) 쓸 때가 아닌 그릇도 누르면 재료가 폴짝
        const b = this.bowls[bi], [bx, by] = this.spots[bi];
        b.sv += 5;
        this.part({ x: bx, y: by - this.bw * 0.2, vx: U.randf(-40, 40), vy: -330, g: 1100, life: 0.62, sp: "t-" + b.k, s: this.bw * 0.4, vr: U.randf(-7, 7), rot: 0 });
        return void A.sfx("pop");
      }
      if (on) this.tops.forEach((t) => (t.sv += 2));
      else if (y > this.line) this.flour(x, y, 4);
      A.tone(240, { to: 180, dur: 0.06, vol: 0.12 });
    }
    downTops(x, y) {
      // 놓인 재료 다시 집기 (위에 있는 것부터)
      for (let i = this.tops.length - 1; i >= 0; i--) {
        const t = this.tops[i], [sx, sy] = this.toS(t.x, t.y);
        if (Math.hypot(sx - x, (sy - y) / this.ky) > Math.max(28, TOPS[t.k].s * this.R * 0.55)) continue;
        this.tops.splice(i, 1);
        this.held = { type: "top", k: t.k, rot: t.rot, x: sx, y: sy, z: 0 };
        A.sfx("pick");
        return true;
      }
      let b = null, bd = Math.max(48, this.bw * 0.66);
      this.bowls.forEach((q, i) => {
        const d = Math.hypot(this.spots[i][0] - x, this.spots[i][1] - y);
        if (d < bd) (bd = d), (b = q);
      });
      if (!b) return false;
      b.sv += 5;
      this.held = { type: "top", k: b.k, rot: U.randf(-0.3, 0.3), x, y, z: 0, bowl: b };
      A.sfx("pick");
      A.noise({ dur: 0.05, vol: 0.1, bp: 1200 });
      return true;
    }
    sliceAt(x, y) {
      for (const s of this.slices) {
        const c = this.slicePt(s, 0, 0.55);
        if (s.state === "free" && Math.hypot(c[0] - x, c[1] - y) < this.R * 0.55) return s;
      }
      const [px, py] = this.toP(x, y), a = Math.atan2(py, px);
      if (Math.hypot(px, py) > 1.25) return null;
      let best = null, bd = 0.9;
      for (const s of this.slices) {
        const d = Math.abs(Math.atan2(Math.sin(a - s.mid), Math.cos(a - s.mid)));
        if (s.state === "rest" && d < bd) (bd = d), (best = s);
      }
      return best;
    }
    move(ox, oy, x, y) {
      const p = this.phase, h = this.held;
      if (p === "dough") return this.knead(ox, oy, x, y);
      if (p === "sauce") return this.spread(ox, oy, x, y);
      if (p === "cut") return this.roll(ox, oy, x, y);
      if (p === "cheese") {
        const d = Math.hypot(x - ox, y - oy) / this.R;
        this.shaken += d;
        this.tool.sh = Math.min(1, this.tool.sh + d * 2);
        const n = Math.min(6, Math.floor(this.shaken / 0.055));
        if (n && y > this.line) {
          this.shaken -= n * 0.055;
          this.sprinkle(x, y, n);
          if (Math.random() < 0.4) A.noise({ dur: 0.05, vol: 0.09, hp: 3500 });
        }
        return;
      }
      if (p === "bake") {
        // 빙글 돌리기 + 지나가며 닿은 거품도 톡
        const a0 = Math.atan2((oy - this.cy) / this.ky, ox - this.cx), a1 = Math.atan2((y - this.cy) / this.ky, x - this.cx), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
        if (Math.hypot(x - this.cx, y - this.cy) > this.R * 0.18) {
          this.rot += d;
          this.rotV = lerp(this.rotV, d * 40, 0.3);
          this.bakeT += Math.abs(d) * 0.018;
        }
        for (const b of this.bubs) {
          const s = this.bakeS(b.x, b.y);
          if (!b.dead && b.r > 0.03 && Math.hypot(s[0] - x, s[1] - y) < 30) this.popBub(b, true);
        }
        return;
      }
      if (h && h.type === "board") {
        this.board.x = x + h.ox;
        this.board.y = y + h.oy;
        const o = this.ovenSpot(), left = Math.hypot(this.board.x - o[0], this.board.y - o[1]) / (Math.hypot(o[0], o[1]) || 1);
        if (left < 0.45 || y < this.ov[1] + this.ov[2] * 0.6) this.enterOven();
      }
    }
    /** cancel: 다른 손가락이 이어받음 → 들고 있던 것은 조용히 제자리로 */
    up(cancel) {
      const h = this.held, f = this.finger;
      this.finger = this.held = null;
      this.skin.touch[2] = 0;
      this.dirty = this.dirty || !this.baked;
      if (this.tool) this.tool.held = false;
      if (!h) return;
      const tapped = f.far < 14;
      if (cancel) {
        if (h.type === "top" && !h.bowl) this.addTop(h.k, f.sx, f.sy);
        if (h.type === "slice" && h.s.state === "pull") h.s.state = "back";
        return;
      }
      if (h.type === "top") {
        const y = f.y - h.z * this.R * 0.16, p = this.toP(f.x, y);
        if (h.bowl && tapped) {
          // 콕 누르기만 해도 빈자리로 폴짝
          let b = [0, 0], bd = -1;
          for (let i = 0; i < 14; i++) {
            const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.7, q = [Math.cos(a) * r, Math.sin(a) * r], d = Math.min(9, ...this.tops.map((t) => Math.hypot(t.x - q[0], t.y - q[1])));
            if (d > bd) (bd = d), (b = q);
          }
          const to = this.toS(...b);
          this.flyTops.push({ k: h.k, x0: h.x, y0: h.y, x1: to[0], y1: to[1], t: 0 });
        } else if (Math.hypot(p[0], p[1]) < 1.12) this.addTop(h.k, f.x, y);
        else {
          this.part({ x: h.x, y: h.y, vx: 0, vy: -160, g: 900, life: 0.5, sp: "t-" + h.k, s: TOPS[h.k].s * this.R, vr: 5, fade: true });
          A.sfx("slide");
        }
      } else if (h.type === "board") {
        if (Math.hypot(f.x - this.ov[0], f.y - this.ov[1]) < this.ov[2]) return this.enterOven(); // 화덕을 콕 눌러도 됨
        A.tone(200, { to: 130, dur: 0.12, vol: 0.18 });
        this.boardV += 4;
        if (++this.fails >= 3) this.enterOven(); // 몇 번 해도 못 옮기면 피자가 저절로 쏙
      } else if (h.s.state === "pull" && this.strands.some((q) => !q.cut)) {
        if (++this.fails < 3) {
          h.s.state = "back"; // 아직 붙어 있으면 치즈가 도로 당김
          return void A.sfx("boing");
        }
        // 세 번째에는 치즈가 톡 끊어지고 손님 입으로
        for (const q of this.strands) if (!q.cut) (q.cut = 0.001), ([q.ex, q.ey] = this.slicePt(h.s, q.u, q.v));
        A.sfx("snap");
        this.give(h.s, 1e9);
      } else if (h.s.state !== "eat") {
        h.s.state = "free";
        A.tone(160, { to: 90, dur: 0.1, vol: 0.2 });
        this.give(h.s, tapped || ++this.fails >= 3 ? 1e9 : this.ah * 0.95); // 입 가까이에서 놓거나 콕 누르면 냠
      }
    }
    /** 가까운(reach 안) 손님이 조각을 받아먹음 */
    give(s, reach) {
      const c = this.slicePt(s, 0, 0.4), d = (a) => Math.min(Math.hypot(a.mouth()[0] - c[0], a.mouth()[1] - c[1]), Math.hypot(a.mouth()[0] - s.x, a.mouth()[1] - s.y));
      const a = this.an.filter((q) => !q.busy).sort((p, q) => d(p) - d(q))[0];
      if (!a || d(a) > reach) return void (s.state = "free");
      s.turn = true;
      this.feed(a, s);
    }

    /* ================= 작은 효과 ================= */
    part(o) {
      if (this.parts.length > 150) this.parts.shift();
      this.parts.push(Object.assign({ t: 0, rot: Math.random() * 6, vr: 0, g: 0, gro: 0 }, o));
    }
    flour(x, y, n) {
      for (let i = 0; i < n; i++) this.part({ x: x + U.randf(-14, 14), y: y + U.randf(-8, 8), vx: U.randf(-60, 60), vy: U.randf(-60, -8), g: 26, life: U.randf(0.4, 0.8), col: "255,250,238", s: this.R * U.randf(0.07, 0.17), fade: true, gro: 1.2 });
    }
    spit(x, y, col, n) {
      for (let i = 0; i < n; i++) this.part({ x, y, vx: U.randf(-130, 130), vy: U.randf(-220, -50), g: 760, life: U.randf(0.3, 0.55), col, hard: 0.6, s: this.R * U.randf(0.03, 0.06) });
    }
    steam(x, y, n) {
      for (let i = 0; i < n; i++) this.part({ x: x + U.randf(-10, 10), y, vx: U.randf(-12, 12), vy: U.randf(-70, -36), g: -8, life: U.randf(1.1, 1.9), col: "255,252,245", s: this.R * U.randf(0.16, 0.3), fade: true, gro: 1.5, a: 0.34 });
    }
    cheer(pose) {
      this.an.forEach((a, i) => this.ctx.after(i * 130, () => (a.set(pose, 1.3), a.hop(1.2))));
    }
    spring(o, dt, k, c) {
      o.sv += (-o.sq * k - o.sv * c) * dt;
      o.sq = clamp(o.sq + o.sv * dt, -0.4, 0.4);
    }

    /* ================= 매 프레임 ================= */
    step(dt) {
      this.t += dt;
      const sk = this.skin, p = this.phase, t = this.t, f = this.finger;
      this.idle += dt;
      if ((this.noGain += dt) > 13 && f && this.guideT && ACTIVE.includes(p)) {
        this.noGain = 0; // 계속 만지고는 있는데 나아가지 못하면 할 일을 다시 말해 줌
        this.talk(this.guideT);
      }
      if (this.idle > 9 && this.guideT && !f && ACTIVE.includes(p)) {
        this.idle = 2.6;
        this.talk(this.guideT);
      }
      if (p === "enter" || p === "dough" || p === "doughEnd") this.stepDough(dt);
      if (this.ball > 0 && !/^(enter|dough)$/.test(p)) this.ball = Math.max(0, this.ball - dt * 4); // 덩어리 그림이 남지 않게
      if (this.fill) {
        for (let i = 0; i < 5; i++) {
          const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.78;
          sk.sauce(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r, 0.17);
        }
        this.dirty = true;
      }
      for (let i = this.falls.length - 1; i >= 0; i--) {
        const c = this.falls[i];
        c.v += 9 * dt;
        c.z -= c.v * dt * 0.75;
        c.rot += c.vr * dt;
        if (c.z <= 0) this.falls.splice(i, 1), this.land(c);
      }
      if (p === "cheese" && f && f.y > this.line && t - (this.drip || 0) > 0.08) {
        this.drip = t; // 가만히 들고만 있어도 조금씩
        this.sprinkle(f.x, f.y, 1);
      }
      if (p === "sauce" && f) {
        const q = this.toP(f.x, f.y);
        if (Math.hypot(q[0], q[1]) < 1.05) this.ooze(q[0], q[1], dt * 1.6);
      }
      this.rubAmt = Math.max(0, this.rubAmt - dt * 3.4);
      if (p === "dough" || p === "sauce" || p === "cut") {
        if (this.rubAmt > 0.01 || this.rub.on) this.rub.set(p, f ? this.rubAmt : 0);
      } else if (p === "bake") this.rub.set("sizzle", 0.35 + 0.65 * clamp(this.bakeT * 2, 0, 1));
      for (const o of this.tops) this.spring(o, dt, 320, 15);
      for (const o of this.bowls) this.spring(o, dt, 260, 13);
      this.bowlIn += ((p === "tops" ? 1 : 0) - this.bowlIn) * Math.min(1, dt * 7);
      this.cy = lerp(this.cyMid, this.cyTop, this.bowlIn);
      const early = /^(enter|dough|sauce|cheese)/.test(p);
      for (let i = 0; i < 6; i++) {
        const on = p === "tops" || (p !== "enter" && (this.tall ? !early && i > 2 : !early || i < 3)); // 가로: 왼쪽 그릇은 처음부터, 세로: 아랫줄만 남음
        this.bowlK[i] += (on - this.bowlK[i]) * Math.min(1, dt * 7);
      }
      this.peelK = clamp(this.peelK + (/^(carry|into|bake|ding|out)$/.test(p) ? 1 : -1) * dt * 3.2, 0, 1);
      this.boardV += (-this.boardQ * 300 - this.boardV * 14) * dt;
      this.boardQ += this.boardV * dt;
      this.flyTops = this.flyTops.filter((q) => {
        q.t += dt * 2.6;
        if (q.t < 1) return true;
        if (this.phase === "tops") this.addTop(q.k, q.x1, q.y1);
        return false;
      });
      if (p === "carry" || p === "into") this.stepCarry(dt);
      if (p === "bake") this.stepBake(dt);
      if (p === "out") {
        this.rot *= Math.exp(-dt * 5);
        this.board.s = 1 - 0.3 * Math.sin(Math.PI * ease(this.zoom));
      } else if (p !== "carry" && p !== "into") this.board.s = 1;
      const zT = p === "into" || p === "bake" || p === "ding" ? 1 : 0;
      if (this.zoom !== zT) {
        this.zoom = zT ? Math.min(1, this.zoom + dt * 1.7) : Math.max(0, this.zoom - dt * 1.5);
        this.bgT();
      }
      if (this.slices) this.stepSlices(dt);
      for (const a of this.an) this.stepAnimal(a, dt);
      if (this.thief) {
        this.stepAnimal(this.thief, dt);
        this.thief.k2 += (this.thief.up - this.thief.k2) * Math.min(1, dt * 9);
      }
      if (this.tool) this.stepTool(dt);
      if ((p === "out" || p === "cut" || p === "pull") && t - (this.stAt || 0) > 0.24) {
        this.stAt = t;
        this.steam(this.cx + U.randf(-0.6, 0.6) * this.R, this.cy + U.randf(-0.45, 0.2) * this.R, 1);
      }
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const q = this.parts[i];
        if ((q.t += dt) >= q.life) {
          this.parts.splice(i, 1);
          continue;
        }
        q.vy += q.g * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.rot += q.vr * dt;
      }
      this.shake = Math.max(0, this.shake - dt * 2);
      if (this.dirty) {
        sk.render(t);
        this.dirty = false;
      }
      this.draw();
    }
    stepDough(dt) {
      const sk = this.skin, r = sk.rad, rT = this.rT;
      let mv = 0, mean = 0;
      for (let i = 0; i < NA; i++) {
        const side = (rT[(i + NA - 1) % NA] + rT[(i + 1) % NA]) / 2;
        rT[i] += Math.max(0, side - rT[i]) * Math.min(1, dt * 3);
        this.rv[i] += ((rT[i] - r[i]) * 190 - this.rv[i] * 13) * dt;
        r[i] += this.rv[i] * dt;
        mv = Math.max(mv, Math.abs(this.rv[i]));
        mean += rT[i] / NA;
      }
      sk.thick = clamp((0.97 - mean) / 0.5, 0, 1);
      sk.drag[0] *= Math.exp(-dt * 7);
      sk.drag[1] *= Math.exp(-dt * 7);
      if (mv > 0.004 || Math.abs(sk.drag[0]) + Math.abs(sk.drag[1]) > 0.002) this.dirty = true;
      if (this.ballY >= 0 || (this.phase === "enter" && this.idle < 0.8)) return;
      // 반죽 덩어리가 도마에 철퍽
      this.ballV += 2600 * dt;
      this.ballY += this.ballV * dt;
      if (this.ballY < 0) return;
      this.ballY = 0;
      for (let i = 0; i < NA; i++) this.rv[i] += 1.8;
      this.boardV = 3;
      A.tone(130, { to: 60, dur: 0.16, vol: 0.34 });
      A.noise({ dur: 0.1, vol: 0.14, lp: 700 });
      this.flour(this.cx, this.cy + this.R * 0.3, 14);
    }
    stepCarry(dt) {
      const b = this.board, o = this.ovenSpot();
      if (this.phase === "into") {
        const k = Math.min(1, dt * 9);
        b.x += (o[0] - b.x) * k;
        b.y += (o[1] - b.y) * k;
      } else if (!this.held) {
        b.x *= Math.exp(-dt * 5);
        b.y *= Math.exp(-dt * 5);
      }
      b.s = lerp(1, (this.ov[2] * 0.4) / this.R, clamp(b.y / (o[1] || -1), -0.1, 1)); // 멀어질수록 작게
    }
    stepBake(dt) {
      const sk = this.skin, t = this.t;
      this.bakeIn = Math.min(1, this.bakeIn + dt * 2.2);
      this.bakeT += dt * 0.045;
      const k = clamp(this.bakeT, 0, 1), f = Math.min(1, dt * 2.5);
      sk.melt += (clamp(k * 2.1, 0, 1) - sk.melt) * f;
      sk.bake += (clamp((k - 0.18) / 0.8, 0, 1) - sk.bake) * f;
      this.rotV *= Math.exp(-dt * 2.2);
      if (!this.finger) this.rot += (this.rotV + 0.1) * dt;
      this.bubs = this.bubs.filter((b) => !b.dead);
      if (sk.melt > 0.35 && this.bubs.length < 8 && t > this.nextBub) {
        this.nextBub = t + U.randf(0.12, 0.42);
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.7, x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (!this.bubs.some((b) => Math.hypot(b.x - x, b.y - y) < 0.26)) this.bubs.push({ x, y, r: 0, m: U.randf(0.075, 0.15), v: U.randf(0.05, 0.12), hold: 0, ph: Math.random() * 6 });
      }
      sk.bub.fill(0);
      this.bubs.forEach((b, i) => {
        b.r = Math.min(b.m, b.r + b.v * dt);
        if (b.r >= b.m && (b.hold += dt) > 1.5) this.popBub(b, false);
        if (!b.dead) sk.bub.set([b.x, b.y, b.r * (1 + 0.07 * Math.sin(t * 9 + b.ph))], i * 3);
      });
      this.alt = !this.alt;
      if (this.alt || this.q === 1) this.dirty = true; // 느린 기기: 치즈 표면은 두 번에 한 번만 다시 그림
      if (Math.random() < dt * 4) this.steam(this.cx + U.randf(-0.7, 0.7) * this.R, this.cy + U.randf(-0.4, 0.3) * this.R, 1);
      if (k >= 1 && sk.bake > 0.93) this.bakeDone();
    }
    stepSlices(dt) {
      const h = this.held;
      for (const s of this.slices) {
        s.ov += ((0.35 - s.out) * 160 - s.ov * 12) * dt;
        s.out += s.ov * dt;
        if (s.state === "gone") continue;
        if (s.state === "rest") {
          [s.x, s.y] = this.sliceRest(s);
          continue;
        }
        const px = s.x, ease1 = (r) => Math.min(1, dt * r);
        if (h && h.s === s && this.finger) this.dragSlice(s, h, dt);
        else if (s.state === "back") {
          s.x += (s.home[0] - s.x) * ease1(12);
          s.y += (s.home[1] - s.y) * ease1(12);
          s.lift *= Math.exp(-dt * 10);
          if (Math.hypot(s.x - s.home[0], s.y - s.home[1]) < 2) {
            s.state = "rest";
            s.lift = 0;
            if (this.strOf === s) this.strands = []; // 그사이 다른 조각을 집었으면 그 치즈는 그대로
            this.boardV = 2;
          }
        } else if (s.state === "free") {
          const m = this.R * 0.4;
          s.lift += (0.12 - s.lift) * ease1(9);
          s.x = clamp(s.x, m, this.W - m);
          s.y = clamp(s.y, this.line + m * 0.4, this.H - m * 0.2);
        } else if (s.state === "steal") {
          s.x += (this.cx - s.x) * ease1(5);
          s.y += this.H * 1.3 * dt;
          if (s.y > this.H + this.R * 1.3) s.state = "gone";
        } else if (s.state === "eat") {
          // 먹은 만큼 입 쪽으로 밀어 넣음
          const [mx, my] = s.by.mouth(), v = s.bites * 0.2 * this.R;
          s.x += (mx - Math.sin(s.ang) * v - s.x) * ease1(14);
          s.y += (my + Math.cos(s.ang) * v - s.y) * ease1(14);
          if (s.turn) s.ang += Math.atan2(-Math.sin(s.ang), -Math.cos(s.ang)) * ease1(9); // 저절로 날아갈 때는 뾰족한 끝이 위로
          s.lift += (1 - s.lift) * ease1(9);
        }
        s.bv += (-s.bend * 120 - s.bv * 9 - ((s.x - px) / Math.max(dt, 0.001) / this.R) * 5) * dt;
        s.bend = clamp(s.bend + s.bv * dt, -0.9, 0.9);
      }
      for (const q of this.strands) {
        if (q.cut) {
          q.cut += dt * 3.4;
          continue;
        }
        if (!h || !h.s || !this.finger) continue;
        const e = this.slicePt(h.s, q.u, q.v);
        if (Math.hypot(e[0] - q.ax, e[1] - q.ay) < q.max) continue;
        q.cut = 0.001;
        q.ex = e[0];
        q.ey = e[1];
        A.tone(500 + Math.random() * 500, { to: 220, dur: 0.06, vol: 0.14 });
        this.spit((e[0] + q.ax) / 2, (e[1] + q.ay) / 2, "255,226,140", 2);
      }
    }
    dragSlice(s, h, dt) {
      const f = this.finger, R = this.R, live = this.strands.filter((q) => !q.cut).length, tx = f.x + h.ox, ty = f.y + h.oy, E = (r) => Math.min(1, dt * r);
      if (s.state === "pull" && live) {
        // 붙어 있는 동안은 고무줄처럼 덜 따라옴
        const k = lerp(0.97, 0.72, live / Math.max(1, this.pulled0));
        s.x += (s.home[0] + (tx - s.home[0]) * k - s.x) * E(16);
        s.y += (s.home[1] + (ty - s.home[1]) * k - s.y) * E(16);
        const D = Math.hypot(s.x - s.home[0], s.y - s.home[1]) / R;
        // 손님 입 가까이 가면 가닥이 차례로 끊어짐 (피자와 손님이 가까운 화면에서도 꼭 먹일 수 있게)
        if (this.an.some((a) => !a.busy && Math.hypot(a.mouth()[0] - f.x, a.mouth()[1] - f.y) < this.ah * 0.75)) for (const q of this.strands) q.max *= Math.exp(-dt * 7);
        s.lift = clamp(D * 0.7, 0, 0.75);
        // 늘어나는 소리: 멀어질수록 높아짐
        if (this.t - (this.strT || 0) > 0.09 && Math.abs(D - (h.D || 0)) > 0.01) {
          this.strT = this.t;
          h.D = D;
          A.tone(180 + D * 420, { to: 200 + D * 470, dur: 0.1, vol: 0.09, type: "triangle" });
        }
        return;
      }
      if (s.state === "pull") {
        // 마지막 가닥이 톡
        s.state = "free";
        s.bv += 6;
        this.shake = 0.25;
        A.sfx("snap");
        A.tone(1100, { to: 300, dur: 0.12, vol: 0.22 });
        this.an.forEach((a) => !a.busy && (a.set("wow", 0.7), a.hop(1)));
        if (!this.fed) this.guide("입에 쏙 넣어 줘요!");
      }
      s.x += (tx - s.x) * E(22);
      s.y += (ty - s.y) * E(22);
      s.lift += (1 - s.lift) * E(9);
      // 뾰족한 끝이 가까운 손님 입 쪽으로 (손가락이 잡은 자리는 그대로 두고 돌림)
      const free = this.an.filter((a) => !a.busy);
      if (!free.length) return;
      const near = free.map((a) => [a, Math.hypot(a.mouth()[0] - f.x, a.mouth()[1] - f.y)]).sort((a, b) => a[1] - b[1])[0], a = near[0], d = near[1], [mx, my] = a.mouth();
      const c0 = this.slicePt(s, 0, 0.55), turn = Math.atan2(my - c0[1], mx - c0[0]) - Math.PI / 2 - s.ang;
      s.ang += Math.atan2(Math.sin(turn), Math.cos(turn)) * E(7 * clamp(1.3 - d / (this.ah * 2.4), 0, 1));
      const c1 = this.slicePt(s, 0, 0.55), ex = c0[0] - c1[0], ey = c0[1] - c1[1];
      h.ox += ex;
      h.oy += ey;
      s.x += ex;
      s.y += ey;
      if (d < this.ah * 1.5) a.set("open", 0.25);
      if (Math.hypot(s.x - mx, s.y - my) < this.ah * 0.28 || d < this.ah * 0.36) this.feed(a, s);
    }
    stepAnimal(a, dt) {
      const t = this.t, H = a.h, f = this.finger;
      if (t > a.inAt && a.in < 1) {
        if (!a.in) A.sfx("boing");
        a.in = Math.min(1, a.in + dt * 2.2);
      }
      a.jv += 13 * dt;
      a.jy += a.jv * dt;
      if (a.jy > 0) {
        if (a.jv > 0.8) a.sv += a.jv * 1.6; // 내려앉으며 찌그러짐
        a.jy = a.jv = 0;
      }
      this.spring(a, dt, 230, 11);
      a.fat += (a.fatT - a.fat) * Math.min(1, dt * 5);
      if (a.poseT && t > a.poseT) a.set(this.phase === "full" && a === this.star ? "full" : "wait");
      const look = f ? clamp((f.x - a.x) / (this.W * 0.5), -1, 1) : Math.sin(t * 0.6 + a.ph) * 0.25; // 손가락 쪽을 봄
      a.lean += (look - a.lean) * Math.min(1, dt * 5);
      a.bl = Math.max(0, a.bl - dt * 6);
      if ((a.blink -= dt) < 0) (a.blink = U.randf(1.8, 4.6)), (a.bl = 1);
      a.rot = a.lean * 0.055;
      a.ox = a.lean * H * 0.03;
      a.oy = 0;
      if (a.spin) {
        a.spinT += dt * 2.3;
        a.rot += a.spin * ease(Math.min(1, a.spinT)) * TAU;
        if (a.spinT >= 1) a.spin = 0;
      }
      if (a.dance > 0) {
        a.dance -= dt;
        a.rot += Math.sin(t * 13) * 0.17;
        a.ox += Math.sin(t * 13) * H * 0.07;
      }
      if (a.shiver > 0) {
        a.shiver -= dt;
        a.ox += Math.sin(t * 60) * H * 0.018;
      }
      if (a.dizzy > 0) {
        a.dizzy -= dt;
        a.rot += Math.sin(t * 8) * 0.13;
        a.ox += Math.cos(t * 8) * H * 0.06;
      }
      if (a.grow != null) {
        a.grow = Math.min(1, a.grow + dt / 1.3);
        a.scale = 1 + 0.3 * Math.sin(a.grow * Math.PI) + 0.04 * Math.sin(a.grow * 30) * (1 - a.grow);
        if (a.grow >= 1) (a.grow = null), (a.scale = 1);
      }
      if (a.blown) {
        a.rot += a.blown * 0.35 * Math.max(0, 1 - (a.bw += dt));
        if (a.bw > 1) a.blown = 0;
      }
      if (a.fly) this.stepFly(a, dt);
    }
    /** 배가 풍선처럼 부풀어 둥실 → 바람 빠지며 휙휙 → 제자리 */
    stepFly(a, dt) {
      const y = (a.fly.t += dt), up = this.line * 0.2, side = a.seat ? -1 : 1;
      if (y < 1.6) {
        a.oy -= ease(y / 1.6) * up;
        a.rot += Math.sin(y * 5) * 0.12;
      } else if (y < 3.4) {
        const u = (y - 1.6) / 1.8;
        a.fatT = lerp(2.2, 0, u);
        a.ox += side * Math.sin(u * Math.PI) * this.W * 0.42 + Math.sin(u * 22) * this.W * 0.04 * (1 - u);
        a.oy += -up * (1 - u) + Math.sin(u * Math.PI) * this.H * 0.22;
        a.rot += side * ease(u) * TAU * 2;
        this.part({ x: a.x + a.ox, y: a.y + a.oy - a.h * 0.2, vx: U.randf(-40, 40), vy: U.randf(-10, 60), life: 0.6, col: "255,255,255", s: this.R * 0.2, fade: true, gro: 1.2 });
      } else {
        a.fly = null;
        a.fatT = 0;
      }
    }
    stepTool(dt) {
      const T = this.tool, f = this.finger, slow = Math.min(1, dt * 7);
      T.sh = Math.max(0, T.sh - dt * 3);
      if (T.leave) {
        T.x += this.W * 1.6 * dt;
        return;
      }
      if (T.k === "cutter") {
        const a = this.cutA(this.cutN), u = clamp(this.cutP * 2 - 1, -0.86, 1), s = this.toS(Math.cos(a) * u, Math.sin(a) * u);
        T.x += (s[0] - T.x) * Math.min(1, dt * 14);
        T.y += (s[1] - T.y) * Math.min(1, dt * 14);
        T.rot = 0.22 + Math.sin(this.t * 2.4) * 0.03;
        return;
      }
      const rest = T.k === "pin" ? (this.tall ? -0.12 : -0.3) : Math.sin(this.t * 2) * 0.04;
      if (T.held && f) {
        const dx = f.x - T.x, dy = f.y - T.y, sp = Math.hypot(dx, dy), k = Math.min(1, dt * 20);
        T.x += dx * k;
        T.y += dy * k;
        T.roll += sp * 0.02;
        if (T.k === "pin" && sp > 3) {
          // 밀대는 미는 방향과 직각
          let d = (Math.atan2(dy, dx) + Math.PI / 2 - T.rot) % Math.PI;
          if (d > Math.PI / 2) d -= Math.PI;
          if (d < -Math.PI / 2) d += Math.PI;
          T.rot += d * Math.min(1, dt * 9);
        } else if (T.k === "shaker") T.rot = Math.sin(this.t * 34) * 0.16 * T.sh;
        else if (T.k === "ladle") T.rot += (clamp(dx * 0.012, -0.35, 0.35) - T.rot) * slow;
      } else {
        T.x += (T.hx - T.x) * slow;
        T.y += (T.hy - T.y) * slow;
        T.rot += (rest - T.rot) * slow;
      }
    }

    /* ================= 그리기 ================= */
    put(x, s, X, Y, rot, sc, ky) {
      x.save();
      x.translate(X, Y);
      if (ky !== 1) x.scale(1, ky);
      if (rot) x.rotate(rot);
      x.drawImage(s, (-s.width * sc) / 2, (-s.height * sc) / 2, s.width * sc, s.height * sc);
      x.restore();
    }
    draw() {
      const x = this.x, W = this.W, H = this.H, k = this.k, R = this.R, z = ease(this.zoom), t = this.t;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.globalAlpha = 1;
      x.clearRect(0, 0, W, H);
      if (this.shake > 0) x.translate(Math.sin(t * 71) * this.shake * 5, Math.cos(t * 83) * this.shake * 4);
      this.drawFire(x, z);
      if (z < 1) {
        x.save();
        x.translate(0, -z * H * 0.5);
        for (const a of this.an) if (!a.fly) this.drawAnimal(x, a, this.line, 1 - z);
        x.restore();
      }
      if (this.order && !this.order.done && this.phase === "tops") this.drawOrder(x);
      if (z < 1) {
        // 식탁 위에 남는 것(도마·부스러기·그릇): 오븐 속을 볼 때는 화면 아래로 밀려남
        x.save();
        x.globalAlpha = 1 - z;
        x.translate(0, z * H * 0.8);
        this.drawBoard(x);
        for (const c of this.crumbs) this.put(x, shred(c.i, R * 0.13), c.gx, c.gy, c.rot, 1, this.ky);
        this.drawBowls(x);
        x.restore();
      }
      this.drawPizza(x, z);
      if (this.tool) this.drawTool(x);
      for (const c of this.falls) {
        const u = clamp(c.z, 0, 1);
        this.put(x, shred(c.i, R * 0.13), lerp(c.gx, c.x, u), lerp(c.gy, c.y, u), c.rot, 1 + u * 0.3, 1);
      }
      if (this.thief && this.thief.k2 > 0.02) {
        const T = this.thief;
        T.y = H + T.h * (1 - T.k2) + T.h * 0.06;
        this.drawAnimal(x, T, H + 9, 1);
      }
      for (const a of this.an) if (a.fly) this.drawAnimal(x, a, H, 1);
      for (const q of this.flyTops) {
        const u = ease(q.t);
        this.put(x, spr("t-" + q.k, TOPS[q.k].s * R * k * 1.1, true), lerp(q.x0, q.x1, u), lerp(q.y0, q.y1, u) - Math.sin(u * Math.PI) * R * 0.7, u * 6, 1 / k, 1);
      }
      this.drawParts(x);
      const h = this.held, f = this.finger;
      if (h && h.type === "top" && f) {
        const S = TOPS[h.k].s * R;
        h.z = Math.min(1, h.z + 0.14);
        h.x += (f.x - h.x) * 0.55;
        h.y += (f.y - h.y) * 0.55;
        x.globalAlpha = 0.34;
        x.drawImage(puff("60,20,5"), h.x - S * 0.45, h.y - S * 0.1, S * 1.1, S * 0.75);
        x.globalAlpha = 1;
        this.put(x, spr("t-" + h.k, S * k * 1.25), h.x, h.y - h.z * R * 0.16, h.rot + Math.sin(t * 6) * 0.05, (0.8 + 0.2 * h.z) / k, 1);
      }
      this.drawGhost(x);
    }
    /** 화덕 불빛 일렁임 (배경 그림 위 빛) + 불티 */
    drawFire(x, z) {
      const t = this.t, b = 0.75 + 0.14 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23.7);
      const cx = lerp(this.ov[0], this.W / 2, z), cy = lerp(this.ov[1], this.H * 0.4, z), w = this.ov[2] * lerp(1.7, 6, z);
      x.globalCompositeOperation = "lighter";
      x.globalAlpha = lerp(0.42, 0.26, z) * b;
      x.drawImage(puff("255,140,40"), cx - w / 2, cy - w * 0.36, w, w * 0.72);
      x.globalAlpha = 1;
      x.globalCompositeOperation = "source-over";
      if (Math.random() < 0.1) this.part({ x: cx + U.randf(-0.3, 0.3) * this.ov[2] * lerp(1, 3, z), y: cy + this.ov[2] * 0.1, vx: U.randf(-14, 14), vy: U.randf(-60, -24) * lerp(1, 3, z), life: U.randf(0.6, 1.2), col: "255,190,80", hard: 0.3, s: lerp(5, 12, z), fade: true, add: true });
    }
    /** floor: 이 아래는 가림 (몸 밑이 잘린 그림이 탁자 앞에 떠 보이지 않게) */
    drawAnimal(x, a, floor, alpha) {
      if (a.in <= 0 || alpha <= 0) return;
      const H = a.h, w = a.w, s = spr(a.k + "-" + a.pose, w * this.k), br = Math.sin(this.t * 2.1 + a.ph) * 0.013;
      const rise = a.in < 1 ? 1 - Math.pow(1 - a.in, 3) * (1 + 1.6 * a.in) : 1, cutoff = CUTOFF[a.pose], air = a.fly || a.spin;
      x.save();
      if (!air && !cutoff && rise === 1 && a !== this.thief) {
        x.globalAlpha = 0.45 * alpha; // 탁자에 닿은 그림자
        x.drawImage(puff("70,28,8"), a.x + a.ox - w * 0.36, a.y - H * 0.07, w * 0.8, H * 0.15);
      }
      x.globalAlpha = alpha;
      if (!air && (cutoff || rise < 1)) {
        x.beginPath();
        x.rect(0, -H, this.W, floor + H);
        x.clip();
      }
      x.translate(a.x + a.ox, a.y + a.oy + a.jy * H + (1 - rise) * H);
      const mid = air ? H * 0.45 : 0;
      x.translate(0, -mid);
      x.rotate(a.rot);
      x.translate(0, mid);
      x.scale((1 - br * 0.6 + a.sq * 0.8) * (1 + a.fat * 0.16), 1 + br - a.sq);
      if (air) {
        // 공중에 떠 있을 때는 엉덩이가 둥글게
        x.fillStyle = WHO[a.k].lid;
        x.beginPath();
        x.ellipse(0, -H * 0.02, w * 0.29, H * 0.09, 0, 0, TAU);
        x.fill();
      } else if (cutoff) x.drawImage(s, 0, s.height * 0.965, s.width, s.height * 0.02, -w / 2, -H * 0.03, w, H * 0.5); // 폴짝 뛰어도 몸이 이어져 보이게
      x.drawImage(s, -w / 2, -H, w, H);
      const E = a.bl > 0 && WHO[a.k].eyes[a.pose];
      if (E && Math.sin(a.bl * Math.PI) > 0.3)
        for (const e of E) {
          const X = (e[0] - 0.5) * w, Y = (e[1] - 1) * H, r = e[2] * w;
          x.fillStyle = WHO[a.k].lid;
          x.beginPath();
          x.ellipse(X, Y, r * 1.12, r * 1.2, 0, 0, TAU);
          x.fill();
          x.strokeStyle = "#4a2c20";
          x.lineWidth = Math.max(1.5, r * 0.24);
          x.lineCap = "round";
          x.beginPath();
          x.arc(X, Y - r * 0.35, r * 0.95, 0.35, Math.PI - 0.35);
          x.stroke();
        }
      x.restore();
    }
    drawOrder(x) {
      const a = this.main, side = a.seat ? 1 : -1, tall = this.tall, S = this.ah * (tall ? 0.5 : 0.56), n = this.tops.filter((t) => t.k === this.order.k).length, b = 1 + 0.03 * Math.sin(this.t * 3);
      // 화덕(오븐 단추)을 가리지 않게: 가로는 바깥쪽 옆, 세로는 머리 위
      const X = tall ? clamp(a.x, S * 0.8, this.W - S * 0.8) : clamp(a.x + side * (a.w * 0.5 + S * 0.42), S * 0.8, this.W - S * 0.8), Y = tall ? Math.max(S * 0.55, a.y - a.h - S * 0.55) : Math.max(S * 0.6, a.y - a.h * 0.86);
      const tail = tall ? [[side * 0.1, 0.62, 0.09], [side * 0.05, 0.79, 0.055]] : [[-side * 0.64, 0.42, 0.09], [-side * 0.8, 0.56, 0.055]];
      const cloud = (dx, dy) => {
        x.beginPath();
        for (const c of [[0, 0, 0.44], [-0.4, 0.06, 0.32], [0.4, 0.06, 0.32], [-0.18, -0.2, 0.32], [0.2, -0.2, 0.3], [0, 0.18, 0.36], ...tail]) {
          x.moveTo(dx + (c[0] + c[2]) * S, dy + c[1] * S);
          x.arc(dx + c[0] * S, dy + c[1] * S, c[2] * S, 0, TAU);
        }
        x.fill();
      };
      x.save();
      x.translate(X, Y);
      x.scale(b, b);
      x.fillStyle = "rgba(90,40,10,.28)";
      cloud(3, 6);
      x.fillStyle = "#fffaf0";
      cloud(0, 0);
      [[-0.34, 0.12], [0.34, 0.12], [0, -0.14]].forEach((p, i) => {
        x.globalAlpha = i < n ? 1 : 0.72;
        this.put(x, spr("t-" + this.order.k, S * 0.5 * this.k), p[0] * S, p[1] * S, (i - 1) * 0.3, (i < n ? 1.12 : 0.9) / this.k, 1);
      });
      x.restore();
    }
    drawBoard(x) {
      const R = this.R, sq = clamp(this.boardQ, -0.2, 0.2) * 0.25, al = x.globalAlpha;
      x.save();
      x.translate(this.cx, this.cy);
      x.scale(1 + sq, this.ky * (1 - sq));
      x.globalAlpha = 0.55 * al;
      x.drawImage(puff("50,20,5", 0.45), -R * 1.28, -R * 1.14, R * 2.72, R * 2.76);
      x.globalAlpha = al;
      x.drawImage(spr("board", R * 2.32 * this.k), -R * 1.16, -R * 1.16, R * 2.32, R * 2.32);
      x.restore();
    }
    drawPizza(x, z) {
      const R = this.R, B = this.board, p = this.phase, ky = this.ky, P = R * UV, k = this.k, inn = p === "bake" ? 1 - Math.pow(1 - this.bakeIn, 3) : 1;
      const sq = clamp(this.boardQ, -0.2, 0.2) * 0.25, a = this.rot;
      if (p === "into" && z > 0.6) return;
      x.save();
      if (p === "into") x.globalAlpha = clamp((0.6 - z) * 5, 0, 1);
      const al = x.globalAlpha;
      x.translate(this.cx + B.x, this.cy + B.y + (1 - inn) * this.H * 0.75); // 오븐 속: 앞에서 쑥 밀어 넣음
      x.scale(B.s * (1 + sq) * (1.3 - 0.3 * inn), B.s * ky * (1 - sq) * (1.3 - 0.3 * inn));
      // 피자 삽: 도마 위의 피자 밑으로 스르르 들어왔다가 빠져나감
      if (this.peelK > 0) {
        const w = R * 2.36, s = spr("peel", w * k), off = (1 - ease(this.peelK)) * R * 3.4;
        x.globalAlpha = 0.5 * al * this.peelK;
        x.drawImage(puff("50,20,5", 0.45), -R * 1.28, -R * 1.14 + off, R * 2.72, R * 2.76);
        x.globalAlpha = al;
        x.drawImage(s, -w / 2, -R * 1.16 + off, w, (w * s.height) / s.width);
      }
      if (this.slices) {
        x.restore();
        return this.drawSlices(x);
      }
      if (this.ballY < 0) x.translate(0, this.ballY / ky);
      x.rotate(a);
      // 두께: 어두운 옆면을 화면 아래쪽으로 살짝
      const th = (R * (0.05 + this.skin.thick * 0.05)) / ky, src = this.baked || this.skin.out;
      let side = this.side;
      if (!this.baked) {
        side = this.edge = this.edge || mk(160);
        const g = side.getContext("2d");
        g.globalCompositeOperation = "copy";
        g.drawImage(src, 0, 0, 160, 160);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = this.skin.bake > 0.5 ? "#a5652a" : this.skin.bake > 0.1 ? "#bd8646" : "#c29a63";
        g.fillRect(0, 0, 160, 160);
      }
      x.drawImage(side, -P + Math.sin(a) * th, -P + Math.cos(a) * th, P * 2, P * 2);
      x.drawImage(src, -P, -P, P * 2, P * 2);
      if (this.ball > 0) {
        // 처음 반죽 덩어리 그림 → 문지르면 그물 반죽으로 스르르
        const w = R * 1.04 * (this.skin.rad[0] / 0.47), s = spr("dough-ball", R * 1.1 * k), h = (w * s.height) / s.width / ky;
        x.globalAlpha = clamp(this.ball * 1.6, 0, 1);
        x.drawImage(s, -w / 2, -h * 0.55, w, h);
        x.globalAlpha = 1;
      }
      if (!this.baked) this.drawTops(x, R);
      if (p === "cut") this.drawCut(x, R);
      x.restore();
    }
    drawTops(x, R) {
      const F = this.liveFace && this.t < this.liveFace.until ? this.liveFace : null, t = this.t, k = this.k;
      for (const o of this.tops) {
        const s = spr("t-" + o.k, TOPS[o.k].s * R * k, true);
        let sx = 1 + o.sq * 0.7, sy = 1 - o.sq * 0.7, dy = 0;
        if (F && F.eyes.includes(o)) {
          const g = 1 + (F.big ? 0.12 : 0.06) * Math.sin(t * 7);
          sx *= g;
          sy *= g * (1 - 0.85 * Math.max(0, Math.sin(t * 2.6)) ** 24); // 눈 깜빡
        } else if (F && F.mouth.includes(o)) {
          sy *= 1 + 0.2 * Math.sin(t * 15);
          dy = Math.sin(t * 15) * R * 0.015;
        }
        x.save();
        x.translate(o.x * R, o.y * R + dy);
        x.scale(sx / k, sy / k);
        x.rotate(o.rot);
        x.drawImage(s, -s.width / 2, -s.height / 2);
        x.restore();
      }
    }
    drawCut(x, R) {
      const u = this.cutP * 2 - 1;
      x.save();
      x.rotate(this.cutA(this.cutN));
      x.lineCap = "round";
      x.setLineDash([R * 0.045, R * 0.07]);
      x.lineDashOffset = -this.t * 30;
      x.strokeStyle = "rgba(255,255,255,.95)";
      x.lineWidth = R * 0.032;
      x.beginPath();
      x.moveTo(u * R, 0);
      x.lineTo(R * 1.08, 0);
      x.stroke();
      if (this.cutP > 0) {
        x.setLineDash([]);
        x.strokeStyle = "rgba(96,40,8,.85)";
        x.lineWidth = R * 0.022;
        x.beginPath();
        x.moveTo(-R, 0);
        x.lineTo(u * R, 0);
        x.stroke();
      }
      x.restore();
    }
    drawSlices(x) {
      const R = this.R, w = R * 1.12, H = R * 1.05, th = R * 0.05;
      for (const pass of [0, 1])
        for (const s of this.slices) {
          if (s.state !== "rest") continue;
          x.save();
          x.translate(s.x, s.y + (pass ? 0 : th));
          x.scale(1, this.ky);
          x.rotate(s.ang);
          x.drawImage(pass ? s.cv : s.side, -w / 2, -H, w, H);
          x.restore();
        }
      for (const s of this.slices) {
        if (s.state === "rest" || s.state === "gone") continue;
        if (s.state !== "eat") {
          const c = this.slicePt(s, 0, 0.55), r = R * 0.62;
          x.globalAlpha = 0.34;
          x.drawImage(puff("50,20,5"), c[0] - r * 0.9, c[1] - r * 0.6 + s.lift * R * 0.26, r * 2, r * 1.4);
          x.globalAlpha = 1;
        }
        if (this.strands.length && this.strOf === s) this.drawStrands(x, s);
        this.drawSlice(x, s, w, H, th);
      }
    }
    /** 들린 조각: 도우 쪽은 그대로, 뾰족한 끝으로 갈수록 휘어짐 (토막으로 나눠 그림) */
    drawSlice(x, s, w, H, th) {
      const N = 9, eat = s.state === "eat", cv = s.cv, gone = eat ? s.bites / 5 : 0;
      const droop = eat ? 0 : s.lift * 0.38 * Math.sin(s.ang) + s.bend * 0.55;
      for (const pass of [0, 1]) {
        const src = pass ? cv : s.side;
        x.save();
        x.translate(s.x, s.y + (pass ? 0 : th * (1 + s.lift * 0.4)));
        x.scale(1, lerp(this.ky, 1, s.lift));
        x.rotate(s.ang);
        x.translate(0, -H * 0.55);
        x.drawImage(src, 0, 0, cv.width, cv.height * 0.45, -w / 2, -H * 0.45, w, H * 0.45 + 0.8);
        for (let i = 0; i < N; i++) {
          const v0 = 0.45 + (i / N) * 0.55, dv = 0.55 / N;
          if (1 - v0 <= gone) break;
          x.rotate(droop / N);
          x.drawImage(src, 0, cv.height * v0, cv.width, cv.height * dv, -w / 2, 0, w, H * dv + 1);
          x.translate(0, H * dv);
        }
        x.restore();
      }
      if (!gone) return;
      // 베어 문 자리
      const e = this.slicePt(s, 0, gone * 1.05), half = gone * this.R * 0.5;
      x.fillStyle = "#f6dfae";
      for (let i = -2; i <= 2; i++) {
        x.beginPath();
        x.arc(e[0] + Math.cos(s.ang) * i * half * 0.45, e[1] + Math.sin(s.ang) * i * half * 0.45, this.R * 0.045, 0, TAU);
        x.fill();
      }
    }
    /** 쭈욱 늘어나는 치즈 가닥: 그림자 → 몸 → 윤기 */
    drawStrands(x, s) {
      const R = this.R;
      for (const pass of [0, 1, 2]) {
        x.fillStyle = ["rgba(110,50,10,.28)", "#f8cf68", "#fff0b4"][pass];
        const sc = pass === 2 ? 0.42 : 1;
        for (const q of this.strands) {
          if (q.cut > 1) continue;
          const now = this.slicePt(s, q.u, q.v), e = q.cut ? [q.ex, q.ey] : now, L = Math.hypot(e[0] - q.ax, e[1] - q.ay), oy = pass === 0 ? R * 0.035 : pass === 2 ? -q.w * 0.12 : 0;
          if (L < 3) continue;
          const st = clamp(L / q.max, 0, 1), W0 = q.w * (1.25 - st * 0.45) * sc, mid = q.w * lerp(0.9, 0.09, Math.pow(st, 0.55)) * sc;
          if (q.cut) {
            // 끊어진 양쪽이 출렁 줄어듦
            const c = 1 - (1 - q.cut) ** 2, wob = Math.sin(q.cut * 18) * R * 0.05 * (1 - q.cut), f = 0.48 * (1 - c);
            for (const [a, to] of [[[q.ax, q.ay], e], [now, [q.ax, q.ay]]]) {
              const tx = a[0] + (to[0] - a[0]) * f + wob, ty = a[1] + (to[1] - a[1]) * f + R * 0.05 * c + oy;
              this.tape(x, a[0], a[1] + oy, tx, ty, W0, mid * 1.5, 0.4);
              x.beginPath();
              x.arc(tx, ty, mid * 1.5 + q.w * 0.12 * sc, 0, TAU);
              x.fill();
            }
          } else {
            this.string(x, q.ax, q.ay + oy, e[0], e[1] + oy, W0, mid, R * 0.36 * (1 - st) * Math.min(1, L / (R * 0.3)) + Math.sin(this.t * 11 + q.ph) * 2);
          }
        }
      }
    }
    /** 양 끝이 도톰하고 가운데가 가는 치즈 가닥 한 줄 (sag: 아래로 처진 정도) */
    string(x, ax, ay, bx, by, w0, w1, sag) {
      const N = 22, cx = (ax + bx) / 2, cy = (ay + by) / 2 + sag, L = [], Q = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = 1 - u, X = v * v * ax + 2 * u * v * cx + u * u * bx, Y = v * v * ay + 2 * u * v * cy + u * u * by;
        const dx = v * (cx - ax) + u * (bx - cx), dy = v * (cy - ay) + u * (by - cy), d = Math.hypot(dx, dy) || 1;
        const w = lerp(w1, w0, Math.pow(Math.abs(2 * u - 1), 2.1)) / 2;
        L.push([X - (dy / d) * w, Y + (dx / d) * w]);
        Q.push([X + (dy / d) * w, Y - (dx / d) * w]);
      }
      x.beginPath();
      L.concat(Q.reverse()).forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.fill();
      x.beginPath();
      x.arc(ax, ay, w0 * 0.5, 0, TAU);
      x.moveTo(bx, by);
      x.arc(bx, by, w0 * 0.5, 0, TAU);
      x.fill();
    }
    /** 끝으로 갈수록 가늘어지는 부드러운 띠 (sag: 휘는 정도) */
    tape(x, ax, ay, bx, by, w0, w1, sag) {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L / 2, ny = dx / L / 2, cx = ax + dx * 0.4, cy = ay + dy * sag, wc = lerp(w0, w1, 0.82);
      x.beginPath();
      x.moveTo(ax + nx * w0, ay + ny * w0);
      x.quadraticCurveTo(cx + nx * wc, cy + ny * wc, bx + nx * w1, by + ny * w1);
      x.lineTo(bx - nx * w1, by - ny * w1);
      x.quadraticCurveTo(cx - nx * wc, cy - ny * wc, ax - nx * w0, ay - ny * w0);
      x.fill();
      x.beginPath();
      x.arc(ax, ay, w0 / 2, 0, TAU);
      x.fill();
    }
    /** 재료가 소복이 담긴 그릇 (한 번 그려 두고 씀) */
    bowlSprite(b) {
      const key = "bowl:" + b.k + "|" + b.seed + "|" + Math.round(this.bw * this.k);
      let c = SPR.get(key);
      if (c) return c;
      const w = this.bw * this.k, im = IMG.bowl, h = (w * ih(im)) / iw(im), pad = w * 0.14;
      c = mk(w + pad * 2, h + pad * 2.4);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.globalAlpha = 0.6;
      x.drawImage(puff("60,22,5", 0.4), pad * 0.9, pad * 1.4 + h * 0.36, w + pad * 1.1, h * 0.86);
      x.globalAlpha = 1;
      x.drawImage(im, pad, pad * 1.4, w, h);
      const S = w * clamp(TOPS[b.k].s * 0.8, 0.28, 0.4), s = spr("t-" + b.k, S, true), cx = pad + w / 2, cy = pad * 1.4 + h * 0.31, n = S / w < 0.33 ? 9 : 6, pts = [];
      const rnd = (i) => Math.sin(b.seed + i * 12.9);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.4;
        pts.push([cx + Math.cos(a) * (w * 0.4 - S * 0.42), cy + Math.sin(a) * h * 0.1, rnd(i) * 0.7]);
      }
      pts.sort((p, q) => p[1] - q[1]);
      pts.push([cx - S * 0.42, cy - h * 0.07, rnd(20) * 0.5], [cx + S * 0.4, cy - h * 0.06, rnd(21) * 0.5], [cx, cy + h * 0.02, rnd(22) * 0.3]);
      for (const p of pts) this.put(x, s, p[0], p[1], p[2], 1, 0.88);
      SPR.set(key, c);
      return c;
    }
    drawBowls(x) {
      this.bowls.forEach((b, i) => {
        const out = 1 - this.bowlK[i];
        if (out > 0.99) return;
        const s = this.bowlSprite(b), w = s.width / this.k, h = s.height / this.k, dx = this.tall ? 0 : (i < 3 ? -1 : 1) * this.bw * 2 * out, dy = this.tall ? this.bw * 2.4 * out : 0;
        x.save();
        x.translate(this.spots[i][0] + dx, this.spots[i][1] + dy + h * 0.46);
        x.scale(1 + b.sq * 0.6, 1 - b.sq * 0.6);
        x.drawImage(s, -w / 2, -h * 0.96, w, h);
        x.restore();
      });
    }
    drawTool(x) {
      // w 폭(피자 반지름 대비), tip 그림에서 피자에 닿는 자리(비율), up 닿는 자리보다 들어 올린 높이
      const T = this.tool, R = this.R, D = { pin: [1.5, 0.5, 0.5, 0], ladle: [0.98, 0.28, 0.73, 0.06], shaker: [0.5, 0.5, 1, 0.12], cutter: [0.46, 0.5, 0.95, 0] }[T.k];
      const w = D[0] * R, s = spr(T.k, w * this.k), h = (w * s.height) / s.width, live = T.held || T.k === "cutter", bob = live ? 0 : Math.sin(this.t * 3) * 3;
      if (T.k === "ladle") {
        // 국자가 나가 있을 때도 소스 그릇은 자리에
        const bw = R * 0.86, b = spr("bowl-sauce", bw * this.k), X = T.leave ? T.x : lerp(T.x, T.hx, T.held ? 1 : 0), bh = (bw * b.height) / b.width;
        x.globalAlpha = 0.5;
        x.drawImage(puff("60,22,5", 0.4), X - bw * 0.5, T.hy - bh * 0.05, bw * 1.12, bh * 0.75);
        x.globalAlpha = 1;
        x.drawImage(b, X - bw / 2, T.hy - bh * 0.38, bw, bh);
      }
      const flip = T.k === "shaker" && live;
      const cx = live ? (0.5 - D[1]) * w : 0, cy = (live ? (0.5 - D[2]) * h - D[3] * R : T.k === "ladle" ? -h * 0.24 : 0) + bob;
      if (T.k !== "ladle" || live) {
        x.globalAlpha = 0.42;
        const sw = T.k === "pin" ? w : w * 0.9, sh = T.k === "pin" ? h * 1.1 : R * 0.16;
        x.save();
        x.translate(T.x + R * 0.04, T.y + (T.k === "pin" ? h * 0.24 : live ? 0 : h * 0.46));
        if (T.k === "pin") x.rotate(T.rot);
        x.drawImage(puff("60,22,5", 0.2), -sw / 2, -sh / 2, sw, sh);
        x.restore();
        x.globalAlpha = 1;
      }
      x.save();
      x.translate(T.x + cx, T.y + cy);
      x.rotate(T.rot + (flip ? Math.PI : 0));
      if (T.k === "pin") x.scale(1, 1 + 0.04 * Math.sin(T.roll * 9));
      x.drawImage(s, -w / 2, -h / 2, w, h);
      x.restore();
    }
    drawParts(x) {
      for (const q of this.parts) {
        const u = q.t / q.life, S = q.s * (1 + q.gro * u);
        x.globalAlpha = (q.a || 1) * (q.fade ? 1 - u : u > 0.7 ? (1 - u) / 0.3 : 1);
        if (q.sp) {
          const s = spr(q.sp, Math.max(8, Math.round((q.s * this.k) / 8) * 8));
          this.put(x, s, q.x, q.y, q.rot, S / s.width, 1);
        } else {
          if (q.add) x.globalCompositeOperation = "lighter";
          x.drawImage(puff(q.col, q.hard), q.x - S / 2, q.y - S / 2, S, S);
          if (q.add) x.globalCompositeOperation = "source-over";
        }
      }
      x.globalAlpha = 1;
    }
    /** 가만히 있으면 손가락이 시범 */
    drawGhost(x) {
      const p = this.phase, wait = this.touched ? 4 : 1.6;
      if (this.finger || this.idle < wait || !ACTIVE.includes(p) || !KP.settings.get().hints) return;
      const n = Math.floor((this.idle - wait) / 2.4), u = ((this.idle - wait) % 2.4) / 2.4, e = ease(clamp(u * 1.25, 0, 1)), R = this.R;
      const mix = (a, b) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
      let P = null;
      if (p === "dough") P = this.toS(Math.sin(u * TAU * 2) * 0.55, 0.1);
      else if (p === "sauce") P = this.toS(Math.cos(u * TAU) * (0.2 + u * 0.4), Math.sin(u * TAU) * (0.2 + u * 0.4));
      else if (p === "cheese") P = this.toS(Math.sin(u * TAU * 3) * 0.3 - 0.2 + u * 0.4, 0);
      else if (p === "tops") {
        if (this.tops.length > 5) P = [this.ov[0], this.ov[1] + Math.sin(u * TAU * 2) * 6];
        else {
          const i = this.order && !this.order.done ? this.kinds.indexOf(this.order.k) : (n * 2 + 1) % 6;
          P = mix(this.spots[i], this.toS(0.1, 0.1));
          this.put(x, spr("t-" + this.kinds[i], TOPS[this.kinds[i]].s * R * this.k, true), P[0], P[1], 0, 1 / this.k, 1);
        }
      } else if (p === "carry") P = mix([this.cx, this.cy], this.ov);
      else if (p === "bake") {
        const b = this.bubs.find((q) => q.r > 0.05);
        if (b) P = this.bakeS(b.x, b.y);
      } else if (p === "cut") {
        const a = this.cutA(this.cutN);
        P = this.toS(Math.cos(a) * (e * 2 - 1), Math.sin(a) * (e * 2 - 1));
      } else if (p === "pull") {
        const s = this.slices.find((q) => q.state === "free") || this.slices.find((q) => q.state === "rest");
        if (s && !this.an.some((a) => a.busy)) P = mix(this.slicePt(s, 0, 0.6), this.main.mouth());
      } else if (p === "full") {
        P = this.star.at(WHO[this.star.k].belly);
        P[1] += Math.sin(u * TAU * 3) * 7;
      }
      if (!P) return;
      const S = clamp(R * 0.42, 54, 96);
      x.globalAlpha = clamp(Math.min(u, 1 - u) * 8, 0, 1) * 0.95;
      KP.drawE(x, "👆", P[0] + S * 0.12, P[1] + S * 0.46, S, 0);
      x.globalAlpha = 1;
    }
    /** 느리면 화질 낮추기 (90장 가운데값이 24ms 보다 길 때) */
    watch(ms) {
      const F = this.frames;
      F.push(ms);
      if (F.length < 90) return;
      const m = F.sort((a, b) => a - b)[45];
      F.length = 0;
      if (m > 24 && this.q > 0.62) {
        this.q *= 0.84;
        this.size();
      }
    }
    /** 그래픽이 끊기면 겉면 판만 새로 (모양·소스·치즈 자국은 그대로) */
    relight() {
      const o = this.skin, n = (this.skin = new PizzaSkin(o.out.width));
      n.mx.drawImage(o.mask, 0, 0);
      n.rx.drawImage(o.raw, 0, 0);
      n.rad.set(o.rad);
      ["thick", "melt", "bake"].forEach((k) => (n[k] = o[k]));
      this.dirty = true;
    }
    dispose() {
      this.dead = true;
      this.rub.stop();
      this.skin.dispose();
      this.host.querySelectorAll(".pzFlash,.pzCard").forEach((e) => e.remove());
      [this.bg, this.glow, this.cv, this.go, this.cam].forEach((e) => e.remove());
      this.cv.width = this.cv.height = 1;
      this.parts.length = 0;
    }
  }

  KP.game({
    id: "pizza",
    icon: "🍕",
    badge: "NEW",
    name: "피자 가게",
    cat: "make",
    score: "🍕",
    bubble: false,
    setup(ctx) {
      KP.css("pizza", `
        .pzBox{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#b9743c;touch-action:none;user-select:none;-webkit-user-select:none;container-type:size}
        .pzBg{position:absolute;left:0;top:0;background-size:100% 100%;transform-origin:0 0;will-change:transform}
        .pzGlow{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,rgba(255,150,50,.1) 0 30%,rgba(120,38,8,.55) 75%,rgba(56,14,2,.88))}
        .pzCv{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
        .pzGo{position:absolute;width:var(--w);height:var(--w);margin:calc(var(--w)/-2) 0 0 calc(var(--w)/-2);border:0;padding:0;background:none;border-radius:50%;opacity:0;pointer-events:none;transform:scale(.4);transition:transform .35s cubic-bezier(.3,1.6,.5,1),opacity .2s}
        .pzGo.on{opacity:1;pointer-events:auto;transform:none}
        .pzGo i{position:absolute;inset:0;border-radius:50%;border:6px solid #fff3c4;box-shadow:0 0 0 5px rgba(255,150,30,.75),0 0 26px 8px rgba(255,180,60,.7);animation:pzRing 1.1s ease-in-out infinite}
        .pzGo b{position:absolute;right:-6%;bottom:-4%;width:44%;height:44%;border-radius:50%;background:#ff7a3c;box-shadow:0 5px 0 #c64f17,inset 0 4px 0 rgba(255,255,255,.4);display:grid;place-items:center;font-size:calc(var(--w)*.24)}
        .pzGo:active b{transform:translateY(4px);box-shadow:0 1px 0 #c64f17}
        @keyframes pzRing{50%{transform:scale(1.09)}}
        .pzCam{position:absolute;right:12px;top:12px;width:76px;height:76px;padding:0;border:0;border-radius:26px;background:linear-gradient(#fffaf0,#ffe3b8);box-shadow:0 6px 0 #c98d4f,0 10px 16px rgba(80,30,0,.3);font-size:42px;display:grid;place-items:center;transform:scale(0);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
        .pzCam.on{transform:none}
        .pzCam.on:active{transform:translateY(5px);box-shadow:0 1px 0 #c98d4f}
        .pzCard{position:absolute;left:50%;top:48%;width:min(86cqw,calc((100cqh - 110px)*1.28),620px);border:0;padding:14px 14px 58px;background:#fffdf7;border-radius:14px;box-shadow:0 16px 36px rgba(60,20,0,.45),0 0 0 200vmax rgba(50,18,0,.38);transform:translate(-50%,-50%) rotate(-3deg);animation:pzCard .6s cubic-bezier(.3,1.4,.5,1);transition:opacity .3s}
        .pzCard.gone{opacity:0;pointer-events:none}
        .pzCard img{display:block;width:100%;border-radius:6px}
        .pzCard i{position:absolute;left:50%;bottom:-16px;width:86px;height:86px;margin-left:-43px;border-radius:50%;background:#ff7a3c;box-shadow:0 6px 0 #c64f17;display:grid;place-items:center;font-size:46px;font-style:normal;animation:pzRing 1.1s ease-in-out infinite}
        @keyframes pzCard{from{transform:translate(-50%,-160%) rotate(16deg)}}
        .pzFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:pzFlash .4s ease-out forwards}
        @keyframes pzFlash{to{opacity:0}}
        .pzFly{position:fixed;z-index:90;border-radius:14px;border:8px solid #fff;pointer-events:none}
        .pzLoad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(255,250,240,.92);border-radius:999px;padding:.4em 1em;font-size:22px;white-space:nowrap}
      `);
      ctx.box = U.el("div", "pzBox");
      ctx.body.appendChild(ctx.box);
    },
    async start(ctx) {
      const tok = (ctx.tok = (ctx.tok || 0) + 1), wait = U.el("div", "pzLoad", KP.E("🍕") + " 준비 중");
      const wt = ctx.after(350, () => ctx.box.appendChild(wait));
      await Promise.all([loadArt(NAMES.concat("bg-l", ctx.box.clientHeight > ctx.box.clientWidth * 1.05 ? "bg-p" : [])), KP.loadE(["👆"])]);
      ctx.cancel(wt);
      wait.remove();
      if (tok !== ctx.tok || !ctx._active) return;
      const s = (ctx.shop = new Shop(ctx, ctx.box));
      ctx.ro = new ResizeObserver(() => {
        if (ctx.shop !== s || (Math.abs(ctx.box.clientWidth - s.W) < 2 && Math.abs(ctx.box.clientHeight - s.H) < 2)) return;
        SPR.clear();
        s.size();
        s.step(0); // 빈 화면이 한 번 번쩍이지 않게 바로 그림
      });
      ctx.ro.observe(ctx.box);
      s.fresh();
      let last = 0;
      ctx.loop((dt, now) => {
        if (ctx.shop !== s || s.dead) return false;
        if (s.skin.lost) s.relight();
        if (last) s.watch(now - last); // 크기를 바꾸면 캔버스가 비므로 꼭 그리기 전에
        last = now;
        s.step(dt);
      });
    },
    stop(ctx) {
      ctx.tok++;
      if (ctx.ro) ctx.ro.disconnect();
      if (ctx.shop) ctx.shop.dispose();
      ctx.ro = ctx.shop = null;
      ctx.box.querySelectorAll(".pzLoad").forEach((e) => e.remove());
      IMG = {};
      SPR.clear();
    },
  });
})();

;

/* ==== js/games/make/robot.js ==== */
/* 변신 로봇 — 아이가 만들자고 한 놀이 (2026-11-14)
   친구 일곱: 하송(h, 비행기 — 아이가 전에 만든 캐릭터) · 삐뽀(p, 경찰차) · 소방이(f, 소방차) · 두두(c, 헬리콥터)
              쿵쿵이(d, 공룡) · 어흥이(l, 사자) · 깡총이(r, 토끼) — 동물 친구는 '로봇 ↔ 동물 모습'으로 변신(-veh = 동물 모습)
   그림은 힉스필드로 뽑아 assets/robot/*.webp 에 둠 (원본·만드는 법: tools/out/robot/hf, 굽기: hf/bake.js)
     <친구>-robot · -veh(탈것 모습) · -eat · -brush · -hello · -t-<도구> : 낱장
     <친구>-tf-veh(로봇→탈것 6칸) · <친구>-dance(춤 6칸) · h-tf-car/rocket/boat + h-car/rocket/boat(하송만 네 가지로 변신) : 3×2 시트는 칸을 차례로 넘겨 움직임
     bg-* : 배경
   ① 친구 고르기 → 도구 둘 고르기(9가지) (저장: robot:me)
   ② 시키기(집): 아침·치카·춤·인사·도구 둘·출발 단추를 누르면 로봇이 그대로 함. 곰돌이가 시킨 것을 차례로 누르면 성공
      1단계: 하나 / 2단계: 둘 / 3단계: 셋 ("아침 먹고! 치카하고! 슝 날아가요!" — 아이 주문)
      딴 단추를 눌러도 로봇은 그대로 하고 벌은 없음(두 번 넘게 딴 것을 누르면 열쇠 별만 없음)
   판이 돌아가며 나옴: 시키기 → 도구로 도와주기 → 시키기 → 출동 (2026-12-24)
   ③ 출동: 일이 생기면 알맞은 친구를 골라 보냄 — 길 잃은 오리(경찰차)·불(소방차)·나무 위 고양이(헬리콥터)·하늘 별(비행기)
      ·길 막은 바위(공룡)·당근 뽑기(토끼)·늦잠 자는 마을 깨우기(사자)
      1단계: "경찰차 친구, 출동!" 들은 친구 고르기(보기 3) / 2단계: 일을 보고 고르기(보기 4)
      3단계: 달나라·바다도 나옴 → 하송이 무엇으로 변신할지(비행기·로켓·배·자동차) 고르기
      고르는 단추는 얼굴이 아니라 탈것 모습(얼굴만 크게 자르면 날개·사다리·프로펠러가 안 보여 짐작할 수 없었음)
      틀리면 그 단추는 흐려지고 까닭을 말해 줌 → 두 번째부터는 알맞은 단추가 둥실거림
   ④ 도구로 도와주기: 내 로봇 친구가 도구 하나를 골라 써서 도와줌(우는 아기 → 풍선, 잠든 곰 → 시계 …) */
"use strict";
KP.game({
  id: "robot",
  icon: "🤖",
  name: "변신 로봇",
  cat: "make",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("robot", `
      .rb-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;width:100%}
      .rb-scene{position:relative;flex:1;min-height:0;border-radius:28px;overflow:hidden;box-shadow:0 0 0 5px #fff,0 8px 0 5px rgba(47,58,102,.14);background:#cfeeff;margin:5px}
      .rb-bg{position:absolute;inset:0;opacity:0;transition:opacity .45s;pointer-events:none;background-size:cover;background-repeat:no-repeat}
      .rb-bg.on{opacity:1}
      .rb-goal{position:absolute;left:0;top:0;white-space:nowrap;font-size:clamp(56px,15vmin,116px);margin:-.55em 0 0 -.5em;pointer-events:none;transition:opacity .3s,transform .5s;z-index:1}
      .rb-goal::before{content:"";position:absolute;left:50%;top:50%;width:1.8em;height:1.8em;margin:-.9em 0 0 -.9em;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,255,255,0) 68%);z-index:-1}
      .rb-goal>*{display:block;animation:rbGoal 1.2s ease-in-out infinite alternate}
      .rb-goal.got{opacity:0}
      .rb-goal.ride,.rb-goal.front{z-index:3} /* 태우거나 손에 든 것·다 된 그림은 로봇 앞에 */
      .rb-goal .rb-prop{width:1.7em;height:1.7em;object-fit:contain}
      .rb-fix[hidden],.rb-goal[hidden],.rb-bot[hidden]{display:none}
      @keyframes rbGoal{to{transform:translateY(-8%) scale(1.08)}}
      .rb-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4}
      .rb-flash.on{animation:rbFlash .5s}
      @keyframes rbFlash{15%{opacity:.95}100%{opacity:0}}
      .rb-scene.shake{animation:rbShake .3s}
      @keyframes rbShake{25%{transform:translateY(5px)}50%{transform:translateY(-3px)}75%{transform:translateY(3px)}}
      /* 로봇: 왼쪽 위(0,0)에서 px 로 옮김(가운데 기준). 이동은 transition */
      .rb-bot{position:absolute;left:0;top:0;width:var(--bs);height:var(--bs);margin:calc(var(--bs) / -2) 0 0 calc(var(--bs) / -2);transition:transform 1.7s cubic-bezier(.45,.05,.3,1);--bs:300px;touch-action:manipulation;cursor:pointer;z-index:2}
      .rb-bot.snap{transition:none}
      .rb-bob{width:100%;height:100%;animation:rbIdle 2.4s ease-in-out infinite alternate;transform-origin:50% 100%}
      @keyframes rbIdle{to{transform:translateY(-2.5%) scale(1.01,.99)}}
      .rb-bot.hop .rb-bob{animation:rbHop .5s}
      @keyframes rbHop{30%{transform:translateY(-12%) scale(.96,1.05)}60%{transform:translateY(0) scale(1.06,.94)}}
      .rb-bot.no .rb-bob{animation:rbNo .5s}
      @keyframes rbNo{20%,60%{transform:translateX(-5%) rotate(-5deg)}40%,80%{transform:translateX(5%) rotate(5deg)}}
      .rb-bot.chomp .rb-bob{animation:rbChomp .32s 4}
      @keyframes rbChomp{50%{transform:translateY(2.5%) scale(1.03,.96)}}
      .rb-bot.wob .rb-bob{animation:rbWob .3s ease-in-out 5 alternate}
      @keyframes rbWob{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
      .rb-bot.hover .rb-bob{animation:rbHover 1.5s ease-in-out}
      @keyframes rbHover{35%,65%{transform:translateY(-16%)}}
      .rb-bot.going .rb-bob{animation:rbGo .28s ease-in-out infinite alternate}
      @keyframes rbGo{from{transform:translateY(-1.5%) rotate(-1.5deg)}to{transform:translateY(1.5%) rotate(1.5deg)}}
      .rb-bot.in .rb-bob{animation:rbIn .45s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rbIn{from{transform:translateY(-60%) scale(.6);opacity:0}}
      .rb-pic{position:relative;width:100%;height:100%;background:center/contain no-repeat;pointer-events:none}
      /* 발밑 그림자: filter:drop-shadow 는 그림이 바뀔 때마다 다시 계산해 저가 기기에 무거워서(2026-11-14) 타원 하나로 바꿈. 날 때는 숨김 */
      .rb-sh{position:absolute;left:20%;right:20%;bottom:1.5%;height:8%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(20,30,70,.3),rgba(20,30,70,0) 70%);pointer-events:none;transition:opacity .25s}
      .rb-bot.going .rb-sh,.rb-bot.air .rb-sh,.rb-bot.hover .rb-sh{opacity:0}
      .rb-pic.pp{animation:rbPp .28s}
      @keyframes rbPp{0%{transform:scale(.9)}60%{transform:scale(1.05)}}
      /* 효과 그림(로봇 상자 안, % 자리) */
      .rb-fx{position:absolute;inset:0;pointer-events:none}
      .rb-f{position:absolute;font-size:calc(var(--bs) * .22);line-height:1;transform:translate(-50%,-50%);opacity:0}
      .rb-f.f-pop{animation:rbFpop var(--t,1.2s) forwards}
      @keyframes rbFpop{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}20%,75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(.3)}}
      .rb-f.f-rise{animation:rbFrise var(--t,1.6s) ease-in forwards}
      @keyframes rbFrise{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}35%{opacity:1;transform:translate(-50%,-50%) scale(1.2)}100%{opacity:0;transform:translate(-50%,-320%) scale(1.2)}}
      .rb-f.f-fly{animation:rbFfly var(--t,1s) ease-out forwards}
      @keyframes rbFfly{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(var(--s,1))}}
      .rb-f.f-in{animation:rbFin var(--t,.8s) ease-in forwards}
      @keyframes rbFin{0%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.2)}20%{opacity:1}100%{opacity:1;transform:translate(-50%,-50%) scale(.4)}}
      .rb-f.f-big{font-size:calc(var(--bs) * .5);animation:rbFpop var(--t,1.3s) forwards}
      /* 아래 단추 줄: 반짝 장난감 단추 */
      .rb-bar{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap;flex:none;min-height:clamp(84px,14vmin,124px);padding:2px 0 6px}
      .rb-t{--k:#5aa9ff;--k2:#2f79cf;position:relative;font-size:clamp(40px,8.2vmin,68px);line-height:1;width:clamp(76px,14.5vmin,116px);height:clamp(76px,13.5vmin,108px);border-radius:26px;border:4px solid #fff;box-sizing:border-box;padding:0;display:flex;align-items:center;justify-content:center;
        background:radial-gradient(120% 90% at 50% 0%,rgba(255,255,255,.95) 0 38%,rgba(255,255,255,0) 60%),linear-gradient(var(--k),var(--k));box-shadow:0 7px 0 var(--k2),0 12px 14px rgba(20,30,70,.22)}
      .rb-t:active{transform:translateY(5px);box-shadow:0 2px 0 var(--k2),0 4px 6px rgba(20,30,70,.2)}
      .rb-t.k-eat{--k:#ffd166;--k2:#e0a92a}.rb-t.k-brush{--k:#ff9ec4;--k2:#e06a9b}.rb-t.k-dance{--k:#c4a5ff;--k2:#8e63e6}.rb-t.k-hello{--k:#8fe3a0;--k2:#49b565}
      .rb-t.k-tool{--k:#8fd0ff;--k2:#3f93d6}.rb-t.k-go{--k:#ff9d7a;--k2:#e3623a}.rb-t.k-pick{--k:#e9f1ff;--k2:#b9c8e6}
      .rb-t.right{--k:#b9f5b9;--k2:#5fc66a}
      .rb-t.sel{--k:#ffe680;--k2:#e0b62a}
      .rb-t svg{width:74%;height:74%}
      .rb-face{width:100%;height:100%;border-radius:20px;background:50% 14%/215% no-repeat}
      .rb-face.veh{background:center/94% no-repeat}
      .rb-t.off{opacity:.4}
      .rb-t.show{--k:#ffe680;--k2:#e0b62a;animation:rbShow .6s ease-in-out infinite alternate}
      @keyframes rbShow{to{transform:translateY(-7%) scale(1.06)}}
      .rb-bar[data-many] .rb-t{width:clamp(66px,10.5vmin,98px);height:clamp(66px,10.5vmin,98px);font-size:clamp(36px,6.4vmin,58px);border-radius:22px}
      .rb-bar[data-big] .rb-t{width:clamp(80px,19vmin,170px);height:clamp(80px,19vmin,170px);border-radius:30px}
      .rb-bar[data-big] .rb-t.k-tool{font-size:clamp(50px,12.5vmin,108px)}
      @media (max-width:560px){.rb-bar{gap:9px}}
      .rb-fix{position:absolute;left:10px;top:10px;width:68px;height:68px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #fff,0 5px 0 4px rgba(47,58,102,.18);border:0;padding:0;z-index:3;overflow:visible}
      .rb-fix .rb-face{border-radius:50%}
      .rb-fix i{position:absolute;right:-6px;bottom:-6px;width:30px;height:30px;border-radius:50%;background:#ffd93d;font-size:19px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(47,58,102,.2)}
      .rb-step{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:8px;z-index:3;align-items:center;background:rgba(255,255,255,.55);border-radius:20px;padding:6px}
      .rb-step:empty{display:none}
      .rb-step b{width:48px;height:48px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;opacity:.7;box-shadow:0 3px 0 rgba(47,58,102,.12)}
      .rb-step b svg{width:80%;height:80%}
      .rb-step b.on{opacity:1;background:#d8ffd8;box-shadow:0 3px 0 #7fd67f}
      .rb-step b.now{opacity:1;outline:4px solid #ffd93d}
      @media (max-height:500px) and (min-aspect-ratio:1/1){.rb-wrap{flex-direction:row}.rb-bar{display:grid;grid-template-columns:repeat(2,auto);align-content:center;min-height:0;gap:8px;padding:0 4px}.rb-bar[data-many]{grid-template-columns:repeat(3,auto)}.rb-t,.rb-bar[data-many] .rb-t,.rb-bar[data-big] .rb-t,.rb-bar[data-big] .rb-t.k-tool{width:clamp(60px,17vh,80px);height:clamp(60px,17vh,80px);font-size:clamp(34px,10vh,50px);border-radius:20px}}
    `);
    const IMG = (ctx.IMG = (n) => (window.__RB && window.__RB[n]) || "assets/robot/" + n + ".webp");
    // 친구: [이름, 탈것 이름, 출발 단추 그림, 출발할 때 말, 날아가는지]
    ctx.CH = {
      h: { name: "하송", veh: "비행기", em: "✈️", go: "슝 날아가요!", need: "멀리 날아가는 친구가 필요해요!", fly: true },
      p: { name: "삐뽀", veh: "경찰차", em: "🚓", go: "부릉 출발해요!", need: "길을 잘 아는 친구가 필요해요!" },
      f: { name: "소방이", veh: "소방차", em: "🚒", go: "부릉 출발해요!", need: "물을 뿌리는 친구가 필요해요!" },
      c: { name: "두두", veh: "헬리콥터", em: "🚁", go: "슝 날아가요!", need: "하늘에 떠 있는 친구가 필요해요!", fly: true },
      d: { name: "쿵쿵이", veh: "공룡", em: "🦖", go: "쿵쿵 달려가요!", need: "힘이 센 친구가 필요해요!" },
      l: { name: "어흥이", veh: "사자", em: "🦁", go: "다다다 달려가요!", need: "목소리가 큰 친구가 필요해요!" },
      r: { name: "깡총이", veh: "토끼", em: "🐰", go: "깡충깡충 뛰어가요!", need: "깡충 뛰는 친구가 필요해요!" },
    };
    // 하송만 할 수 있는 변신: [단추 그림, 이름, 낱장, 시트]
    ctx.HMODE = { veh: ["✈️", "비행기", "h-veh", "h-tf-veh"], rocket: ["🚀", "로켓", "h-rocket", "h-tf-rocket"], boat: ["⛵", "배", "h-boat", "h-tf-boat"], car: ["🚗", "자동차", "h-car", "h-tf-car"] };
    // 도구: [단추 그림(null = 직접 그림), 이름, 시킬 때 말, 그림 파일 꼬리]
    ctx.TOOLS = [
      ["🔨", "망치", "망치로 쿵쿵!", "t-hammer"], ["🎈", "풍선", "풍선을 불어요!", "t-balloon"], ["⏰", "시계", "시계가 따르릉!", "t-clock"],
      ["🔫", "물총", "물총을 쏴요!", "t-water"], [null, "미사일", "미사일 발사!", "t-missile"], [null, "프로펠러", "프로펠러 빙글빙글!", "t-prop"],
      ["📷", "카메라", "사진을 찰칵!", "t-camera"], ["🛡️", "방패", "방패로 막아요!", "t-shield"], ["🧲", "자석", "자석으로 붙여요!", "t-magnet"],
    ];
    // 시키기: [단추 그림, 이어 말할 때, 끝에 말할 때]
    ctx.CMDS = { eat: ["🥣", "아침 먹고!", "아침 먹어요!"], brush: ["🪥", "치카하고!", "치카해요!"], dance: ["🎵", "춤추고!", "춤춰요!"], hello: ["👋", "인사하고!", "인사해요!"] };
    /* 배경: ax·ay = 그림을 화면에 맞출 때 기준(0~1, CSS background-position 과 같음), at = 로봇이 서는 자리
       자리: {x: 화면 가로 %} 또는 {ix: 그림 가로 비율} / {g: 그림 세로 비율(발 닿는 땅)} 또는 {iy: 그림 세로 비율(가운데)} 또는 {y: 화면 세로 %(가운데)} */
    ctx.GEO = {
      shop: { ax: 0.5, ay: 0.8, at: { x: 50, g: 0.74 } },
      home: { ax: 0.5, ay: 0.9, at: { x: 50, g: 0.86 } },
      road: { ax: 0.5, ay: 0.9, at: { x: 20, g: 0.84 } },
      sky: { ax: 0.5, ay: 0.5, at: { x: 20, g: 0.98 } },
      space: { ax: 0.5, ay: 0.8, at: { x: 20, g: 0.94 } },
      sea: { ax: 0, ay: 0.15, at: { ix: 0.085, g: 0.5 } },
      fire: { ax: 1, ay: 0.9, at: { x: 18, g: 0.84 } },
      mount: { ax: 1, ay: 0.3, at: { x: 18, g: 0.93 } },
      farm: { ax: 0.5, ay: 0.6, at: { x: 18, g: 0.64 } },
      dawn: { ax: 1, ay: 0.8, at: { x: 18, g: 0.82 } },
    };
    // 도와줄 것 그림: 이모지 → assets/robot 의 입체 그림 (파일이 없으면 이모지 그대로)
    ctx.PICS = { "😢": "x-baby-cry", "😄": "x-baby-happy", "🏚️": "x-house-broken", "🏡": "x-house-fixed", "🐻💤": "x-bear-sleep", "🐻": "x-bear-awake", "🐱": "x-cat" };
    // 태우거나 들고 오는 자리 (로봇 상자 안 %)
    ctx.CARRY = { p: [50, 8], c: [50, 92], r: [90, 48], veh: [50, 88], rocket: [92, 45], boat: [50, 10] };
    // 하송이 다른 모습을 골랐을 때 알려 줄 까닭
    ctx.NEED = { veh: "하늘 높이 가야 해요!", rocket: "우주까지 가야 해요!", boat: "바다 위로 가야 해요!", car: "길을 달려야 해요!" };
    /* 출동할 일: bg 배경, who 가야 할 친구, not 그 친구도 할 수 있을 법해서 보기에서 빼는 친구, mode(하송만) 무엇으로 변신, ask 무슨 일, q 물음(없으면 "누가 도와줄까요?"),
       prop 화면에 놓이는 것 [그림, 자리], goal 탈것이 가는 자리, how 어떻게 돕나(water 물 뿌리기·push 밀기·roar 어흥), then 다 되면 바뀌는 그림(없으면 사라짐), done 끝났을 때 말 */
    ctx.SITS = {
      duck: { bg: "road", who: "p", ask: "아기 오리가 길을 잃었어요!", prop: ["🐥", { x: 84, iy: 0.74 }], goal: { x: 66, g: 0.84 }, done: "삐뽀삐뽀! 오리를 집에 데려다줘요!" },
      dog: { bg: "dawn", who: "p", ask: "강아지가 길을 잃었어요!", prop: ["🐶", { x: 84, iy: 0.76 }], goal: { x: 64, g: 0.82 }, done: "삐뽀삐뽀! 강아지를 집에 데려다줘요!" },
      fire: { bg: "fire", who: "f", ask: "앗, 불이 났어요!", prop: ["🔥🔥", { ix: 0.86, iy: 0.2 }], goal: { x: 46, g: 0.84 }, how: "water", done: "쏴아! 불을 껐어요!" },
      field: { bg: "farm", who: "f", ask: "밭에 불이 났어요!", prop: ["🔥", { x: 80, iy: 0.56 }], goal: { x: 48, g: 0.64 }, how: "water", done: "쏴아! 불을 껐어요!" },
      flower: { bg: "mount", who: "f", not: ["r"], ask: "꽃이 목이 말라요!", prop: ["🥀", { x: 72, iy: 0.84 }], goal: { x: 42, g: 0.93 }, how: "water", then: "🌻", done: "쏴아! 꽃이 활짝 피었어요!" },
      cat: { bg: "mount", who: "c", not: ["h", "f"], ask: "고양이가 높은 나무에 올라갔어요!", prop: ["🐱", { ix: 0.86, iy: 0.17 }], goal: { ix: 0.74, iy: 0.26 }, done: "두두두! 고양이를 구했어요!" },
      sheep: { bg: "sky", who: "c", not: ["h"], ask: "아기 양이 구름 위에 있어요!", prop: ["🐑", { x: 80, y: 28 }], goal: { x: 62, y: 34 }, done: "두두두! 아기 양을 구했어요!" },
      rock: { bg: "road", who: "d", not: ["l"], ask: "큰 바위가 길을 막았어요!", prop: ["🪨", { x: 70, iy: 0.74 }], goal: { x: 50, g: 0.84 }, how: "push", done: "영차영차! 바위를 밀었어요!" },
      log: { bg: "dawn", who: "d", not: ["l"], ask: "큰 나무가 길을 막았어요!", prop: ["🪵", { x: 70, iy: 0.76 }], goal: { x: 50, g: 0.82 }, how: "push", done: "영차영차! 나무를 밀었어요!" },
      carrot: { bg: "farm", who: "r", ask: "당근을 뽑아야 해요!", prop: ["🥕", { x: 82, iy: 0.56 }], goal: { x: 62, g: 0.64 }, done: "깡충깡충! 당근을 뽑았어요!" },
      ball: { bg: "mount", who: "r", not: ["d", "l", "p"], ask: "공이 통통 튀어 가요!", prop: ["⚽", { x: 74, iy: 0.84 }], goal: { x: 58, g: 0.93 }, done: "깡충깡충! 공을 잡았어요!" },
      wake: { bg: "dawn", who: "l", not: ["p", "f", "d"], ask: "모두 늦잠을 자요!", q: "누가 깨워 줄까요?", prop: ["😴", { ix: 0.86, iy: 0.24 }], goal: { x: 42, g: 0.82 }, how: "roar", then: "😃", done: "어흥! 일어날 시간이에요!" },
      bird: { bg: "farm", who: "l", not: ["p", "f", "d"], ask: "새가 씨앗을 콕콕 먹어요!", prop: ["🐦", { x: 80, iy: 0.56 }], goal: { x: 46, g: 0.64 }, how: "roar", done: "어흥! 새가 집으로 날아갔어요!" },
      star: { bg: "sky", who: "h", not: ["c"], mode: "veh", ask: "하늘 높이 별이 떴어요!", q: "누가 가져올까요?", prop: ["⭐", { x: 80, y: 26 }], goal: { x: 72, y: 30 }, done: "슝! 별을 가져왔어요!" },
      kite: { bg: "sky", who: "h", not: ["c"], mode: "veh", ask: "연이 멀리 날아갔어요!", prop: ["🪁", { x: 82, y: 30 }], goal: { x: 72, y: 34 }, done: "슝! 연을 찾아왔어요!" },
      moon: { bg: "space", who: "h", mode: "rocket", ask: "달나라에 별이 떴어요!", prop: ["⭐", { x: 76, y: 26 }], goal: { x: 70, y: 30 }, done: "발사! 우주에서 별을 가져왔어요!" },
      alien: { bg: "space", who: "h", mode: "rocket", ask: "우주 친구가 달에서 기다려요!", prop: ["👽", { x: 82, iy: 0.84 }], goal: { x: 62, g: 0.94 }, then: "👽", done: "발사! 우주 친구를 만났어요!" },
      sea: { bg: "sea", who: "h", mode: "boat", ask: "바다 건너에 별이 있어요!", prop: ["⭐", { x: 82, g: 0.62 }], goal: { x: 72, g: 0.66 }, done: "둥실둥실! 별을 가져왔어요!" },
      whale: { bg: "sea", who: "h", mode: "boat", ask: "고래가 바다에서 기다려요!", prop: ["🐳", { x: 82, g: 0.66 }], goal: { x: 60, g: 0.7 }, then: "🐳", done: "둥실둥실! 고래를 만났어요!" },
      cake: { bg: "road", who: "h", mode: "car", ask: "친구가 생일 케이크를 기다려요!", prop: ["👦", { x: 84, iy: 0.66 }], goal: { x: 62, g: 0.84 }, then: "🥳🎂", done: "케이크를 가져다줬어요!" },
    };
    /* 도구로 도와줄 일: t 알맞은 도구(TOOLS 번호), not 그것으로도 될 법해서 보기에서 빼는 도구, how(water 물·fly 날아올라 가져오기·block 막기·pull 끌어오기·sky 불꽃놀이) */
    ctx.JOBS = {
      house: { bg: "road", t: 0, ask: "집이 망가졌어요!", prop: ["🏚️", { x: 74, iy: 0.7 }], then: "🏡", done: "집을 고쳤어요!" },
      baby: { bg: "home", t: 1, not: [2, 5, 6], ask: "아기가 울어요!", prop: ["😢", { x: 74, iy: 0.7 }], then: "😄", done: "아기가 활짝 웃어요!" },
      bear: { bg: "dawn", t: 2, not: [0, 3, 4], ask: "곰이 쿨쿨 자요!", prop: ["🐻💤", { x: 74, iy: 0.74 }], then: "🐻", done: "곰이 일어났어요!" },
      flower: { bg: "mount", t: 3, ask: "꽃이 목이 말라요!", prop: ["🥀", { x: 74, iy: 0.84 }], how: "water", then: "🌻", done: "쏴아! 꽃이 활짝 피었어요!" },
      field: { bg: "farm", t: 3, not: [7], ask: "밭에 불이 났어요!", prop: ["🔥", { x: 74, iy: 0.56 }], how: "water", done: "쏴아! 불을 껐어요!" },
      party: { bg: "dawn", t: 4, not: [1, 5], ask: "하늘에 불꽃을 만들어요!", prop: ["🎂", { x: 74, iy: 0.74 }], how: "sky", then: "🥳🎂", done: "하늘에 불꽃이 펑펑!" },
      kite: { bg: "mount", t: 5, not: [1, 4, 8], ask: "연이 나무에 걸렸어요!", prop: ["🪁", { ix: 0.86, iy: 0.17 }], how: "fly", done: "연을 찾아왔어요!" },
      cat: { bg: "mount", t: 5, not: [1, 4], ask: "고양이가 높은 나무에 올라갔어요!", prop: ["🐱", { ix: 0.86, iy: 0.17 }], how: "fly", done: "고양이를 구했어요!" },
      fly: { bg: "farm", t: 6, not: [5], ask: "나비 사진을 찍고 싶어요!", prop: ["🦋", { x: 74, iy: 0.5 }], then: "🖼️🦋", done: "멋진 사진을 찍었어요!" },
      rainbow: { bg: "sky", t: 6, not: [5], ask: "무지개 사진을 찍고 싶어요!", prop: ["🌈", { x: 72, y: 34 }], then: "🖼️🌈", done: "멋진 사진을 찍었어요!" },
      ball: { bg: "road", t: 7, not: [0, 8], ask: "공이 슝 날아와요!", prop: ["⚽", { x: 82, y: 34 }], how: "block", done: "공을 막았어요!" },
      snow: { bg: "dawn", t: 7, not: [0, 3], ask: "눈덩이가 슝 날아와요!", prop: ["❄️", { x: 82, y: 34 }], how: "block", done: "눈덩이를 막았어요!" },
      key: { bg: "road", t: 8, not: [5, 6], ask: "열쇠가 멀리 떨어졌어요!", prop: ["🔑", { x: 82, iy: 0.76 }], how: "pull", done: "열쇠를 찾았어요!" },
      bolt: { bg: "shop", t: 8, not: [0], ask: "나사가 바닥에 떨어졌어요!", prop: ["🔩🔩", { x: 80, iy: 0.74 }], how: "pull", done: "나사를 다 모았어요!" },
    };
    const w = (ctx.wrap = U.el("div", "rb-wrap"));
    const sc = (ctx.scene = U.el("div", "rb-scene"));
    ctx.bgs = {};
    Object.keys(ctx.GEO).forEach((k) => {
      const e = (ctx.bgs[k] = U.el("div", "rb-bg"));
      e.dataset.src = IMG("bg-" + k); // 처음 쓸 때 불러옴
      e.style.backgroundPosition = ctx.GEO[k].ax * 100 + "% " + ctx.GEO[k].ay * 100 + "%";
      sc.appendChild(e);
    });
    ctx.goal = U.el("div", "rb-goal");
    ctx.goal.hidden = true;
    ctx.bot = U.el("div", "rb-bot snap", '<div class="rb-sh"></div><div class="rb-bob"><div class="rb-pic"></div></div><div class="rb-fx"></div>');
    ctx.pic = ctx.bot.querySelector(".rb-pic");
    ctx.steps = U.el("div", "rb-step");
    ctx.fix = U.el("button", "rb-fix");
    ctx.fix.setAttribute("aria-label", "친구와 도구 다시 고르기");
    ctx.flash = U.el("div", "rb-flash");
    sc.append(ctx.goal, ctx.bot, ctx.steps, ctx.fix, ctx.flash);
    ctx.bar = U.el("div", "rb-bar");
    w.append(sc, ctx.bar);
    ctx.body.appendChild(w);
    ctx.loaded = {}; // 이름 → 불러오는 중/끝난 약속
    ctx.imgs = {}; // 이름 → Image (붙잡고 있어야 풀어 둔 그림이 유지됨)
    ctx.bad = {};
    ctx.seen = {}; // 이미 나온 임무 (다 나올 때까지 같은 임무가 다시 나오지 않게)
    ctx.recent = []; // 최근에 화면에 나온 친구 (그림을 붙잡아 둘 친구)
    const d = KP.store.get("robot:me", null);
    const ok = (v) => Number.isInteger(v) && v >= 0 && v < 9;
    ctx.me = d && typeof d === "object" && ctx.CH[d.c] && ok(d.t1) && ok(d.t2) && d.t1 !== d.t2 ? d : null;
    const self = this;
    ctx.fast(ctx.bot, () => !ctx.busy && self.poke(ctx));
    ctx.tap(ctx.fix, () => !ctx.busy && self.build(ctx));
    addEventListener("resize", () => ctx._active && ctx.spot && requestAnimationFrame(() => (self.place(ctx, ctx.spot, true), ctx.goalSpot && self.putGoal(ctx, ctx.goalSpot))));
  },

  /* ---------- 그림 ---------- */
  /** 그림 미리 불러오기 (움직일 때 깜빡이지 않게). 다 불러오면 resolve (실패해도 넘어감) */
  load(ctx, names) {
    return Promise.all(
      names.map(
        (n) =>
          ctx.loaded[n] ||
          (ctx.loaded[n] = new Promise((res) => {
            const im = (ctx.imgs[n] = new Image());
            // 받은 뒤 미리 풀어 둠(decode) — 큰 변신 시트를 처음 화면에 올릴 때 멈칫하지 않게
            im.onload = () => (im.decode ? im.decode().then(res, res) : res());
            im.onerror = () => ((ctx.bad[n] = 1), res()); // 그림이 없는 친구·임무는 빼고 보여 줌
            im.src = ctx.IMG(n);
          }))
      )
    );
  },
  /** 화면에 없는 친구의 그림 내려놓기 — 친구 한 명 그림이 풀면 약 33MB 라 일곱을 다 붙잡으면 저가 기기가 버거움(2026-11-14).
   *  최근 두 친구(keep)만 남기고, 얼굴 단추에 쓰는 -robot 낱장은 늘 남김 */
  drop(ctx, keep) {
    for (const n in ctx.imgs) {
      if (ctx.bad[n] || keep.includes(n.split("-")[0]) || /-robot$/.test(n)) continue;
      if (!ctx.imgs[n].complete) continue; // 받는 중인 그림은 건드리지 않음 (다음에 내려놓음)
      delete ctx.imgs[n];
      delete ctx.loaded[n];
    }
  },
  /** 아직 안 나온 임무 하나 뽑기 — 다 나왔으면 처음부터. key(k) 가 바로 앞과 같은 것(같은 친구·같은 도구)은 되도록 피함 */
  draw(ctx, box, pool, key) {
    const sv = ctx.seen[box] || (ctx.seen[box] = { did: [], last: null, lastKey: null });
    let left = pool.filter((k) => !sv.did.includes(k));
    if (!left.length) {
      sv.did = [];
      left = pool.length > 1 ? pool.filter((k) => k !== sv.last) : pool;
    }
    const other = left.filter((k) => key(k) !== sv.lastKey);
    const k = KP.u.pick(other.length ? other : left);
    sv.did.push(k);
    sv.last = k;
    sv.lastKey = key(k);
    return k;
  },
  /** 그 친구에게 필요한 그림 이름들 */
  names(ctx, c, all) {
    const a = [c + "-robot", c + "-veh", c + "-tf-veh"];
    if (all) a.push(c + "-eat", c + "-brush", c + "-hello", c + "-dance", ...(ctx.me ? [ctx.me.t1, ctx.me.t2].filter((t) => ctx.TOOLS[t]).map((t) => c + "-" + ctx.TOOLS[t][3]) : []));
    return a;
  },
  face(ctx, c) {
    return '<div class="rb-face" style="background-image:url(&quot;' + ctx.IMG(c + "-robot") + '&quot;)"></div>';
  },
  /** 탈것(동물) 모습 단추 그림 — 날개·사다리·프로펠러가 보여야 누가 갈지 짐작할 수 있음 */
  vehFace(ctx, name) {
    return '<div class="rb-face veh" style="background-image:url(&quot;' + ctx.IMG(name) + '&quot;)"></div>';
  },
  toolIcon(ctx, i) {
    const em = ctx.TOOLS[i][0];
    if (i === 4) return `<svg viewBox="-36 -36 72 72" aria-hidden="true"><g transform="rotate(45)"><path d="M-11 22v-34a11 16 0 0 1 22 0v34z" fill="#fff"/><path d="M-11 -12a11 18 0 0 1 22 0z" fill="#ff5d5d"/><path d="M-11 22l-10 8v-18zM11 22l10 8v-18z" fill="#ff5d5d"/><rect x="-11" y="2" width="22" height="7" fill="#2f79cf"/></g></svg>`;
    return em ? KP.E(em) : `<svg viewBox="-36 -36 72 72" aria-hidden="true"><ellipse rx="32" ry="8" fill="#f1b70f"/><ellipse rx="8" ry="32" fill="#f1b70f" opacity=".85"/><circle r="8" fill="#2f3a66"/></svg>`;
  },
  /** 낱장 그림으로 바꾸기 (톡) */
  show(ctx, name) {
    const p = ctx.pic;
    if (ctx.cur === name) return;
    ctx.cur = name;
    ctx.bot.classList.toggle("air", /^(h-veh|h-rocket|c-veh)$/.test(name)); // 나는 모습은 발밑 그림자 없음
    p.style.backgroundImage = 'url("' + ctx.IMG(name) + '")';
    p.style.backgroundSize = "contain";
    p.style.backgroundPosition = "center";
    KP.u.replay(p, "pp");
  },
  /** 3×2 시트의 i번째 칸(0~5) 보이기 */
  frame(ctx, sheet, i) {
    const p = ctx.pic;
    ctx.bot.classList.remove("air");
    ctx.cur = sheet + "#" + i;
    p.style.backgroundImage = 'url("' + ctx.IMG(sheet) + '")';
    p.style.backgroundSize = "300% 200%";
    p.style.backgroundPosition = (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%";
  },
  /** 변신: 시트를 차례로(back 이면 거꾸로) 넘기고 끝에 낱장 end 로. 철컥철컥 소리 */
  async morph(ctx, sheet, end, back) {
    const A = KP.audio;
    const tok = ctx.tok;
    await this.load(ctx, [sheet, end]);
    if (!ctx._active || tok !== ctx.tok) return; // 그림을 받는 사이 놀이를 나갔거나 판이 바뀜
    A.tone(back ? 620 : 260, { to: back ? 260 : 660, dur: 0.75, vol: 0.1, type: "triangle" });
    for (let k = 0; k < 6; k++) {
      this.frame(ctx, sheet, back ? 5 - k : k);
      A.sfx(k < 5 ? "snap" : "whoosh");
      await ctx.wait(k === 0 ? 160 : 125);
    }
    this.fx(ctx, "✨", 50, 50, "f-big", 600);
    this.show(ctx, end);
    return ctx.wait(260);
  },
  /* ---------- 말과 효과음이 겹치지 않게 (2026-11-15) ----------
     말하는 중에 단추를 누르면 말을 멈추고 동작 소리를, 정해진 차례에서는 말이 끝난 뒤에 소리 나는 동작을 함 */
  /** 말하기 — 끝나는 때를 기억해 둠 */
  talk(ctx, text) {
    const p = (ctx.talking = ctx.say(text));
    return p;
  },
  /** 하던 말 멈추기 (아이가 단추를 눌렀을 때) */
  quiet(ctx) {
    ctx.talking = null;
    KP.voice.stop();
  },
  /** 하던 말이 끝날 때까지 기다림 (최대 max ms). 음성 파일을 늦게 받아 말이 늦게 시작된 때를 대비해 실제로 조용해졌는지도 확인 */
  async hush(ctx, max) {
    if (!ctx.talking) return;
    const end = Date.now() + (max || 6000);
    await Promise.race([ctx.talking, ctx.wait(max || 6000)]);
    while (KP.voice.busy() && Date.now() < end) await ctx.wait(80);
  },
  /** 장면 바꾸기 */
  setScene(ctx, key) {
    ctx.scene.dataset.s = key;
    for (const k in ctx.bgs) {
      const e = ctx.bgs[k];
      if (k === key && e.dataset.src) {
        e.style.backgroundImage = 'url("' + e.dataset.src + '")';
        delete e.dataset.src;
      }
      e.classList.toggle("on", k === key);
    }
    // 지금 장면과 집(자주 돌아옴) 말고는 배경 그림을 내려놓음 — 사라지는 효과(0.45초)가 끝난 뒤에
    ctx.after(700, () => {
      const now = ctx.scene.dataset.s;
      for (const k in ctx.bgs) {
        const e = ctx.bgs[k];
        if (k === now || k === "home" || e.dataset.src) continue;
        e.dataset.src = ctx.IMG("bg-" + k);
        e.style.backgroundImage = "";
      }
    });
  },
  /** 자리 → 화면 px (로봇 가운데). 배경 그림(1280×853, cover)이 화면에 놓인 곳을 계산해 땅 높이를 맞춤 */
  xy(ctx, spot, prop) {
    const sc = ctx.scene,
      W = sc.clientWidth || 1,
      H = sc.clientHeight || 1,
      g = ctx.GEO[sc.dataset.s] || ctx.GEO.home,
      s = Math.max(W / 1280, H / 853),
      iw = 1280 * s,
      ih = 853 * s,
      ox = (W - iw) * g.ax,
      oy = (H - ih) * g.ay,
      bs = prop ? 0 : ctx.bot.offsetWidth || 200,
      half = prop ? Math.max(34, ctx.goal.offsetHeight * 0.55) : 0, // 놓인 그림이 화면 끝에서 잘리지 않게
      m = prop ? Math.max(half, ctx.goal.offsetWidth * 0.55) : bs * 0.36;
    let x = spot.ix != null ? ox + spot.ix * iw : (spot.x / 100) * W;
    x = Math.max(m, Math.min(W - m, x));
    let y = spot.g != null ? oy + spot.g * ih - bs * 0.44 : spot.iy != null ? oy + spot.iy * ih : (spot.y / 100) * H;
    if (spot.off) return [x, y]; // 화면 밖으로 나가는 자리는 그대로
    y = prop ? Math.max(half, Math.min(H - half, y)) : Math.max(bs * 0.5 + 4, Math.min(y, H - bs * 0.46)); // 머리·발이 화면 밖으로 나가지 않게
    return [x, y];
  },
  /** 로봇 크기: 화면 짧은 쪽의 52%, 장면 높이의 66% 를 넘지 않게 (가로로 넓은 화면에서 머리가 잘리지 않게) */
  size(ctx) {
    const H = ctx.scene.clientHeight || 400,
      bs = Math.round(Math.max(130, Math.min(400, Math.min(innerWidth, innerHeight) * 0.52, H * 0.66)));
    ctx.bot.style.setProperty("--bs", bs + "px");
  },
  place(ctx, spot, snap) {
    ctx.spot = spot;
    this.size(ctx);
    const [x, y] = this.xy(ctx, spot);
    ctx.bot.classList.toggle("snap", !!snap);
    ctx.bot.style.transform = "translate(" + x + "px," + y + "px)";
    if (snap) void ctx.bot.offsetWidth;
  },
  putGoal(ctx, spot) {
    ctx.goalSpot = spot;
    ctx.goal.style.margin = -ctx.goal.offsetHeight / 2 + "px 0 0 " + -ctx.goal.offsetWidth / 2 + "px"; // 그림이 둘이어도 가운데로
    const [x, y] = this.xy(ctx, spot, true);
    ctx.goal.style.transform = "translate(" + x + "px," + y + "px)";
  },
  poke(ctx) {
    // 로봇을 콕 누르면 삐리삐리 폴짝
    const A = KP.audio;
    KP.u.replay(ctx.bot, "hop");
    if (KP.voice.busy()) return; // 말하는 중에는 폴짝만
    [0, 90, 180].forEach((t, i) => ctx.after(t, () => A.note(["E5", "G5", "C6"][i], { inst: "bell", dur: 0.18, vol: 0.22 })));
  },
  /** 효과 그림 하나: 로봇 상자 안 (x%, y%) 에 cls 애니메이션으로 ms 동안 */
  fx(ctx, em, x, y, cls, ms, vars) {
    const box = ctx.bot.querySelector(".rb-fx");
    const e = KP.u.el("div", "rb-f " + cls, KP.E(em));
    e.style.left = x + "%";
    e.style.top = y + "%";
    e.style.setProperty("--t", ms / 1000 + "s");
    if (vars) for (const k in vars) e.style.setProperty(k, vars[k]);
    box.appendChild(e);
    ctx.after(ms + 60, () => e.remove());
  },
  /** 로봇에게 시키기: 동작을 보여 주고 끝나면 resolve. cmd = eat|brush|dance|hello|go|T1|T2|도구 번호(0~8) */
  async act(ctx, cmd, stay) {
    const A = KP.audio,
      U = KP.u,
      bot = ctx.bot,
      self = this,
      c = ctx.who,
      tok = ctx.tok; // 그림을 받는 사이 나갔다 다시 들어온 경우 옛 동작이 새 판의 로봇을 움직이지 않게
    const cls = (k, ms) => {
      bot.classList.add(k);
      ctx.after(ms, () => bot.classList.remove(k));
    };
    const back = () => self.show(ctx, c + "-robot");
    if (cmd === "eat") {
      self.show(ctx, c + "-eat");
      cls("chomp", 1300);
      [150, 470, 790, 1110].forEach((t) => ctx.after(t, () => A.sfx("pop")));
      await ctx.wait(1500);
      return back();
    }
    if (cmd === "brush") {
      self.show(ctx, c + "-brush");
      cls("chomp", 1300);
      [100, 400, 700, 1000].forEach((t) => ctx.after(t, () => A.sfx("rub")));
      ctx.after(1200, () => (self.fx(ctx, "✨", 50, 34, "f-pop", 500), A.sfx("sparkle")));
      await ctx.wait(1750);
      return back();
    }
    if (cmd === "dance") {
      // 춤 시트 6칸을 두 바퀴
      await self.load(ctx, [c + "-dance"]);
      if (!ctx._active || tok !== ctx.tok) return;
      A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["A5", 1], ["G5", 1], ["E5", 1], ["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.2, inst: "marimba", vol: 0.3 });
      for (let k = 0; k < 12; k++) {
        self.frame(ctx, c + "-dance", k % 6);
        U.replay(ctx.pic, "pp");
        if (k % 3 === 0) self.fx(ctx, k % 2 ? "🎶" : "🎵", k % 2 ? 90 : 10, 16, "f-rise", 900);
        await ctx.wait(200);
      }
      return back();
    }
    if (cmd === "hello") {
      self.show(ctx, c + "-hello");
      cls("wob", 1500);
      ctx.after(380, () => KP.voice.say("안녕!"));
      [0, 160].forEach((t, i) => ctx.after(t, () => A.note(["G5", "C6"][i], { inst: "bell", dur: 0.2, vol: 0.2 })));
      await ctx.wait(1750);
      return back();
    }
    if (cmd === "go") {
      // 탈것으로 변신 → 화면 밖으로 출발 (stay 가 아니면 돌아와 로봇으로)
      const home = ctx.spot,
        fly = ctx.CH[c].fly;
      await self.morph(ctx, c + "-tf-veh", c + "-veh");
      if (!ctx._active || tok !== ctx.tok) return;
      bot.classList.add("going");
      A.tone(200, { to: fly ? 900 : 500, dur: 0.9, vol: 0.14, type: "triangle" });
      A.sfx("whoosh");
      self.place(ctx, fly ? { x: 120, y: -50, off: 1 } : { x: 150, g: ctx.GEO[ctx.scene.dataset.s].at.g, off: 1 });
      await ctx.wait(1600);
      if (stay) return;
      bot.classList.remove("going");
      self.place(ctx, home, true);
      U.replay(bot, "in");
      await ctx.wait(450);
      return self.morph(ctx, c + "-tf-veh", c + "-robot", true);
    }
    // 도구 (T1/T2)
    const t = typeof cmd === "number" ? cmd : cmd === "T1" ? ctx.me.t1 : ctx.me.t2,
      bs = bot.offsetWidth;
    await self.load(ctx, [c + "-" + ctx.TOOLS[t][3]]);
    if (!ctx._active || tok !== ctx.tok) return;
    self.show(ctx, c + "-" + ctx.TOOLS[t][3]);
    if (t === 0) {
      // 망치: 쿵쿵
      cls("chomp", 1000);
      [300, 640, 980].forEach((ms) => ctx.after(ms, () => (A.kick(), U.replay(ctx.scene, "shake"), self.fx(ctx, "💥", 78, 20, "f-pop", 320))));
    } else if (t === 1) {
      // 풍선: 두둥실
      cls("hover", 1500);
      A.tone(300, { to: 700, dur: 0.6, vol: 0.1, type: "sine" });
      ctx.after(650, () => A.sfx("boing"));
    } else if (t === 2) {
      // 시계: 똑딱똑딱 따르릉
      [0, 200, 400, 600].forEach((ms) => ctx.after(ms, () => A.sfx("tick")));
      ctx.after(780, () => cls("wob", 600));
      [800, 950, 1100].forEach((ms) => ctx.after(ms, () => A.note("E6", { inst: "bell", dur: 0.15, vol: 0.2 })));
    } else if (t === 3) {
      // 물총: 물방울 쭉쭉
      A.sfx("water");
      [0, 200, 400, 600].forEach((ms, i) => ctx.after(ms, () => self.fx(ctx, "💦", 92, 52, "f-fly", 700, { "--dx": bs * (0.35 + i * 0.1) + "px", "--dy": -bs * (0.02 + (i % 2) * 0.08) + "px" })));
      ctx.after(450, () => A.sfx("water"));
    } else if (t === 4) {
      // 미사일: 슝 날아가서 하늘에 불꽃놀이 (무서운 소리 없이 반짝)
      A.sfx("whoosh");
      ctx.after(760, () => {
        A.sfx("sparkle");
        A.note("C6", { inst: "bell", dur: 0.5, vol: 0.2 });
        self.fx(ctx, "🎆", 100, -24, "f-big", 900);
      });
    } else if (t === 5) {
      // 프로펠러: 둥실 떠오름
      cls("hover", 1500);
      A.sfx("whoosh");
      A.tone(180, { to: 420, dur: 1.2, vol: 0.08, type: "triangle" });
    } else if (t === 6) {
      // 카메라: 찰칵 번쩍
      ctx.after(420, () => {
        A.sfx("snap");
        U.replay(ctx.flash, "on");
      });
    } else if (t === 7) {
      // 방패: 짠!
      cls("hop", 500);
      A.sfx("sparkle");
      [0, 140, 280].forEach((ms, i) => ctx.after(ms, () => A.note(["C5", "G5", "C6"][i], { inst: "bell", dur: 0.25, vol: 0.2 })));
    } else {
      // 자석: 별이 착착 붙음
      [[-1.1, -0.5], [0.7, -0.9], [-0.4, -1.1]].forEach(([dx, dy], i) =>
        ctx.after(150 + i * 260, () => {
          self.fx(ctx, "⭐", 74, 22, "f-in", 600, { "--dx": dx * bs + "px", "--dy": dy * bs + "px" });
          ctx.after(560, () => A.sfx("pick"));
        })
      );
    }
    await ctx.wait(1600);
    return back();
  },
  /** 화면의 로봇을 그 친구로 */
  setWho(ctx, c) {
    ctx.who = c;
    ctx.recent = [c].concat(ctx.recent.filter((x) => x !== c)).slice(0, 2);
    this.drop(ctx, ctx.recent.concat(ctx.me ? [ctx.me.c] : []));
    ctx.cur = "";
    ctx.bot.hidden = false;
    // 동작하던 중에 나갔다 오면 정리 타이머가 지워져 남는 것들(움직임 표시·효과 그림)을 치움
    ctx.bot.classList.remove("going", "chomp", "hover", "wob", "hop", "no");
    ctx.bot.querySelector(".rb-fx").innerHTML = "";
    this.show(ctx, c + "-robot");
  },

  start(ctx) {
    ctx.round = 0;
    ctx.busy = false;
    ctx.last = null;
    ctx.lastSeq = "";
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    this.load(ctx, Object.keys(ctx.CH).map((c) => c + "-robot")).then(() => {
      if (tok !== ctx.tok) return;
      ctx.pals = Object.keys(ctx.CH).filter((c) => !ctx.bad[c + "-robot"]);
      if (!ctx.pals.length) ctx.pals = Object.keys(ctx.CH); // 그림을 하나도 못 받았어도 단추는 있어야 함
      if (ctx.me && ctx.pals.includes(ctx.me.c)) {
        this.setWho(ctx, ctx.me.c);
        this.next(ctx);
      } else this.build(ctx);
    });
  },

  /* ---------- ① 친구 고르기 → 도구 둘 고르기 ---------- */
  build(ctx) {
    const U = KP.u,
      self = this;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    ctx.busy = false;
    ctx.hint(null);
    self.setScene(ctx, "shop");
    ctx.goal.hidden = true;
    ctx.goalSpot = null;
    ctx.fix.hidden = true;
    ctx.steps.innerHTML = "";
    self.setWho(ctx, (ctx.me && ctx.me.c) || "h");
    // 고르는 중인 것은 따로 둠 — 다 고른 뒤에만 ctx.me 로 (예전엔 도구를 고르기 전에 나갔다 오면 도구가 없어 오류로 멈췄음, 2026-12-24)
    const me = { c: "", t1: -1, t2: -1 };
    // 1) 누구랑 놀까요?
    ctx.say("누구랑 놀까요?");
    ctx.bar.innerHTML = "";
    ctx.bar.removeAttribute("data-big");
    ctx.bar.setAttribute("data-many", "");
    const fb = ctx.pals.map((c, i) => {
      const b = U.el("button", "item rb-t k-pick", self.face(ctx, c));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", ctx.CH[c].name);
      ctx.tap(b, async () => {
        if (tok !== ctx.tok || ctx.busy) return;
        ctx.busy = true;
        ctx.hint(null);
        fb.forEach((x) => x.classList.toggle("sel", x === b));
        KP.audio.sfx("select");
        self.setWho(ctx, c);
        U.replay(ctx.bot, "in");
        me.c = c;
        self.talk(ctx, ctx.CH[c].veh + " 로봇! " + ctx.CH[c].name + "!");
        self.load(ctx, self.names(ctx, c, true).concat(ctx.TOOLS.map((t) => c + "-" + t[3])));
        await Promise.all([ctx.wait(1300), self.hush(ctx)]); // 이름을 다 말한 뒤에 다음 말
        if (tok !== ctx.tok) return;
        ctx.busy = false;
        tools();
      });
      ctx.bar.appendChild(b);
      return b;
    });
    self.place(ctx, ctx.GEO.shop.at, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    ctx.hint(() => fb[0], "누구랑 놀까요?");
    // 2) 도구 둘
    const tools = () => {
      const picked = [];
      ctx.say("도구를 골라요!");
      ctx.bar.innerHTML = "";
      ctx.bar.setAttribute("data-many", "");
      const btns = ctx.TOOLS.map((t, i) => {
        const b = U.el("button", "item rb-t k-tool", self.toolIcon(ctx, i));
        b.style.setProperty("--i", i);
        b.setAttribute("aria-label", t[1]);
        ctx.tap(b, async () => {
          if (tok !== ctx.tok || ctx.busy || picked.includes(i)) return;
          ctx.busy = true;
          ctx.hint(null);
          picked.push(i);
          b.classList.add("sel");
          self.quiet(ctx);
          KP.audio.sfx("snap");
          self.talk(ctx, t[1] + "!");
          await self.hush(ctx, 2500); // 도구 이름을 말한 뒤에 써 봄
          if (tok !== ctx.tok) return;
          await self.act(ctx, i); // 고른 도구를 바로 써 봄
          if (tok !== ctx.tok) return;
          ctx.busy = false;
          if (picked.length < 2) {
            ctx.say("하나 더 골라요!");
            ctx.hint(() => btns.find((x, k) => !picked.includes(k)), "하나 더 골라요!");
          } else done(picked);
        });
        ctx.bar.appendChild(b);
        return b;
      });
      self.place(ctx, ctx.GEO.shop.at, true);
      ctx.hint(() => btns[0], "도구를 골라요!");
    };
    const done = async (picked) => {
      me.t1 = picked[0];
      me.t2 = picked[1];
      ctx.me = me;
      KP.store.set("robot:me", ctx.me);
      ctx.bar.innerHTML = "";
      ctx.bar.removeAttribute("data-many");
      self.place(ctx, ctx.GEO.shop.at, true);
      // 변신 쇼 (틀릴 수 없는 판 → 단계·열쇠 별 없음)
      ctx.busy = true;
      const c = ctx.me.c;
      self.talk(ctx, "짜잔! " + U.josa(ctx.CH[c].veh, "으로/로") + " 변신!");
      await self.hush(ctx);
      if (tok !== ctx.tok) return;
      await self.morph(ctx, c + "-tf-veh", c + "-veh");
      await ctx.wait(700);
      if (tok !== ctx.tok) return;
      await self.morph(ctx, c + "-tf-veh", c + "-robot", true);
      if (tok !== ctx.tok) return;
      const ok = await ctx.win({ noLevel: true, msg: "멋진 변신 로봇 친구!" });
      ctx.busy = false;
      if (ok && tok === ctx.tok) self.next(ctx);
    };
  },

  /* ---------- 판 고르기: 시키기 → 도구로 도와주기 → 시키기 → 출동 ---------- */
  next(ctx) {
    ctx.steps.innerHTML = "";
    ctx.bar.removeAttribute("data-big");
    ctx.fix.hidden = false;
    ctx.fix.innerHTML = this.face(ctx, ctx.me.c) + "<i>" + KP.E("🔧") + "</i>";
    ctx.goal.hidden = true;
    ctx.goalSpot = null;
    // 시키기 → 도구 → 시키기 → 출동 (시키기가 아이가 주문한 중심 판이라 절반은 시키기)
    if (ctx.round % 4 === 3) this.trip(ctx);
    else if (ctx.round % 4 === 1) this.job(ctx);
    else this.order(ctx);
  },

  /* ---------- ② 시키기 ---------- */
  order(ctx) {
    const U = KP.u,
      self = this,
      lv = ctx.level,
      d = ctx.me,
      ch = ctx.CH[d.c];
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    ctx.busy = false;
    self.setScene(ctx, "home");
    self.setWho(ctx, d.c);
    self.load(ctx, self.names(ctx, d.c, true));
    // 단추: 아침·치카·춤·인사 + 도구 둘 + 출발
    const keys = ["eat", "brush", "dance", "hello", "T1", "T2", "go"];
    const ti = (k) => (k === "T1" ? d.t1 : d.t2);
    const isT = (k) => k === "T1" || k === "T2";
    const icon = (k) => (isT(k) ? self.toolIcon(ctx, ti(k)) : KP.E(k === "go" ? ch.em : ctx.CMDS[k][0]));
    const word = (k, last) => (isT(k) ? ctx.TOOLS[ti(k)][2] : k === "go" ? ch.go : ctx.CMDS[k][last ? 2 : 1]);
    const label = (k) => (isT(k) ? ctx.TOOLS[ti(k)][1] : { eat: "아침", brush: "치카", dance: "춤", hello: "인사", go: "출발" }[k]);
    // 시킬 것: 단계 수만큼, '출발'은 맨 끝에만. 3단계 첫 판(과 가끔)은 아이 주문 '아침 먹고 치카하고 슝'
    let seq;
    const n = Math.min(lv, 3);
    for (let guard = 0; guard < 20; guard++) {
      if (lv >= 3 && (!ctx.did3 || U.rand(4) === 0)) seq = ["eat", "brush", "go"];
      else {
        seq = U.shuffle(keys.filter((k) => k !== "go")).slice(0, n);
        if (U.rand(3) === 0) seq[n - 1] = "go";
      }
      if (seq.join() !== ctx.lastSeq) break;
    }
    if (lv >= 3) ctx.did3 = true;
    ctx.lastSeq = seq.join();
    const q = "로봇아! " + seq.map((k, i) => word(k, i === seq.length - 1)).join(" ");
    ctx.say(q);
    // 2·3단계는 차례 그림을 위에 보여 줌 (세 가지를 귀로만 기억하기는 어려움)
    let idx = 0,
      wrong = 0;
    const chips = seq.length > 1 ? seq.map((k) => { const b = U.el("b", "", icon(k)); ctx.steps.appendChild(b); return b; }) : [];
    const mark = () => chips.forEach((c, i) => (c.classList.toggle("on", i < idx), c.classList.toggle("now", i === idx)));
    mark();
    ctx.bar.innerHTML = "";
    ctx.bar.setAttribute("data-many", "");
    const btns = {};
    keys.forEach((k, i) => {
      const b = (btns[k] = U.el("button", "item rb-t k-" + (isT(k) ? "tool" : k), icon(k)));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", label(k));
      ctx.tap(b, async () => {
        if (ctx.busy || tok !== ctx.tok) return;
        KP.audio.unlock();
        ctx.busy = true;
        ctx.hint(null);
        self.quiet(ctx); // 곰돌이 말을 멈추고 로봇이 움직임
        const hit = k === seq[idx],
          fin = hit && idx === seq.length - 1;
        KP.audio.sfx(hit ? "good" : "tap");
        if (hit) {
          U.replay(b, "jump");
          idx++;
          mark();
        } else wrong++;
        await self.act(ctx, k, fin && k === "go"); // 딴 것을 눌러도 로봇은 시킨 대로 함
        if (tok !== ctx.tok) return;
        if (fin) {
          if (wrong >= 2) ctx.noStar(); // 이것저것 눌러 보다 맞힌 판은 열쇠 별만 없음
          ctx.score.add();
          ctx.round++;
          const big = ctx.round % 4 === 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 로봇 박사!" : "말 잘 듣는 로봇!" });
          if (ok && tok === ctx.tok) self.next(ctx);
          return;
        }
        ctx.busy = false;
        if (!hit) ctx.say(q);
        setHint();
      });
      ctx.bar.appendChild(b);
    });
    self.place(ctx, ctx.GEO.home.at, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    // 처음엔 곰돌이 말만 다시, 딴 것을 누른 뒤에는 눌러야 할 단추를 가리킴(그 판은 별 없음)
    const setHint = () => ctx.hint(() => (wrong ? btns[seq[idx]] : ctx.bot), q, { answer: wrong > 0 });
    setHint();
  },

  /** 도와줄 것 그림 바꾸기 (입체 그림이 있으면 그것으로) */
  goalPic(ctx, em) {
    const g = ctx.goal,
      n = ctx.PICS[em];
    ctx.goalEm = em;
    g.innerHTML = KP.E(em);
    if (n)
      this.load(ctx, [n]).then(() => {
        if (ctx.bad[n] || ctx.goalEm !== em || g.hidden) return;
        g.innerHTML = '<img class="rb-prop" src="' + ctx.IMG(n) + '" alt="" draggable="false">';
        if (ctx.goalSpot && !g.classList.contains("ride")) this.putGoal(ctx, ctx.goalSpot);
      });
  },
  /** 임무 차리기: 배경·도와줄 것(그림)을 놓음 */
  stage(ctx, st) {
    ctx.busy = false;
    this.setScene(ctx, st.bg);
    ctx.goalSpot = null;
    ctx.goal.hidden = false;
    ctx.goal.classList.remove("got", "ride", "front");
    this.goalPic(ctx, st.prop[0]);
    if (st.then && ctx.PICS[st.then]) this.load(ctx, [ctx.PICS[st.then]]);
  },
  /** 고르는 단추 줄. onPick(값, 단추) — 이미 틀린 단추(흐린 것)는 흔들리기만 함 */
  picks(ctx, st, list, cls, render, label, onPick) {
    const U = KP.u,
      tok = ctx.tok;
    ctx.bar.innerHTML = "";
    ctx.bar.removeAttribute("data-many");
    ctx.bar.toggleAttribute("data-big", cls !== "k-go");
    const btns = list.map((v, i) => {
      const b = U.el("button", "item rb-t " + cls, render(v));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", label(v));
      ctx.tap(b, () => {
        if (ctx.busy || tok !== ctx.tok) return;
        if (b.classList.contains("off")) return U.replay(b, "wig");
        ctx.busy = true;
        this.quiet(ctx);
        onPick(v, b);
      });
      ctx.bar.appendChild(b);
      return b;
    });
    this.putGoal(ctx, st.prop[1]); // 단추 줄이 놓인 뒤의 화면 크기로
    return btns;
  },
  /** 틀렸을 때: 까닭(say)을 말하고 그 단추는 흐리게. 두 번째부터는 알맞은 단추(right)가 둥실거림 */
  wrong(ctx, b, right, say) {
    ctx.miss(b, say);
    b.classList.add("off");
    if (ctx.bar.querySelectorAll(".off").length >= 2) right.classList.add("show");
    ctx.hint(() => right, say, { answer: true });
  },
  /** 도와준 뒤: 그림이 바뀌거나(then) 사라지고 → 끝말 → 축하 → 다음 판 */
  async finish(ctx, st, fx, msg) {
    const tok = ctx.tok;
    if (st.then) {
      ctx.goal.classList.add("front");
      this.goalPic(ctx, st.then);
      this.putGoal(ctx, st.prop[1]);
    } else if (!ctx.goal.classList.contains("ride")) ctx.goal.classList.add("got");
    KP.audio.sfx("sparkle");
    this.fx(ctx, fx, 50, 10, "f-rise", 900);
    ctx.score.add();
    await ctx.wait(500);
    if (tok !== ctx.tok) return;
    this.talk(ctx, st.done); // 가는 소리·일하는 소리가 끝난 뒤에 말함
    await this.hush(ctx);
    if (tok !== ctx.tok) return;
    ctx.round++;
    const big = ctx.round % 4 === 0;
    const ok = await ctx.win({ big, msg: big ? "{부름} 출동 대장!" : msg });
    if (ok && tok === ctx.tok) this.next(ctx);
  },
  /** 도와줄 그림을 로봇 상자 안 (px%, py%) 자리로 옮김 (끌어오기·막기) */
  goalToBot(ctx, px, py, ride) {
    if (ride) ctx.goal.classList.add("ride");
    const bs = ctx.bot.offsetWidth,
      [x, y] = this.xy(ctx, ctx.spot);
    ctx.goal.style.transform = "translate(" + (x + (px / 100 - 0.5) * bs) + "px," + (y + (py / 100 - 0.5) * bs) + "px)";
  },
  /** 물을 쏴아 — 도와줄 그림 쪽으로 (1.15초) */
  spray(ctx, st, px, py) {
    const bs = ctx.bot.offsetWidth,
      [x, y] = this.xy(ctx, ctx.spot),
      [gx, gy] = this.xy(ctx, st.prop[1], true),
      dx = gx - (x + (px / 100 - 0.5) * bs),
      dy = gy - (y + (py / 100 - 0.5) * bs);
    [0, 220, 440, 660, 880].forEach((t, i) => ctx.after(t, () => (KP.audio.sfx("water"), this.fx(ctx, "💦", px, py, "f-fly", 650, { "--dx": dx + ((i % 2) * 0.1 - 0.05) * bs + "px", "--dy": dy + ((i % 3) * 0.08 - 0.08) * bs + "px" }))));
    return ctx.wait(1150);
  },

  /* ---------- ③ 출동 ---------- */
  trip(ctx) {
    const U = KP.u,
      A = KP.audio,
      self = this,
      lv = ctx.level;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    const far = (k) => /^(rocket|boat|car)$/.test(ctx.SITS[k].mode); // 하송이 특별한 모습으로 가야 하는 일은 3단계만
    const all = Object.keys(ctx.SITS).filter((k) => ctx.pals.includes(ctx.SITS[k].who) && (lv >= 3 || !far(k)));
    if (!all.length) return this.order(ctx); // 보낼 친구 그림이 하나도 없으면 시키기 판으로
    const key = self.draw(ctx, "trip", all, (k) => ctx.SITS[k].who),
      st = ctx.SITS[key],
      ch = ctx.CH[st.who];
    self.stage(ctx, st);
    ctx.bot.hidden = true; // 누가 갈지 고르면 나타남
    // 2) (3단계, 하송) 무엇으로 변신할까?
    const pickMode = (q2) => {
      ctx.busy = false;
      ctx.say(q2);
      // 답이 둘이 되지 않게: 하늘 일에는 로켓을, 바다 일에는 비행기를 보기에서 뺌 (로켓도 하늘 높이, 비행기도 바다 건너로 갈 수 있음)
      const skip = { veh: "rocket", boat: "veh" }[st.mode];
      const modes = U.shuffle(Object.keys(ctx.HMODE).filter((m) => m !== skip));
      const mb = self.picks(ctx, st, modes, "k-pick", (m) => self.vehFace(ctx, ctx.HMODE[m][2]), (m) => ctx.HMODE[m][1], async (m, b) => {
        ctx.hint(null);
        if (m !== st.mode) {
          await self.morph(ctx, ctx.HMODE[m][3], ctx.HMODE[m][2]);
          if (tok !== ctx.tok) return;
          U.replay(ctx.bot, "no");
          self.wrong(ctx, b, mb[modes.indexOf(st.mode)], ctx.HMODE[m][1] + "! 여기서는 못 가요! " + ctx.NEED[st.mode]);
          await ctx.wait(1000);
          for (let i = 0; i < 80 && KP.voice.busy(); i++) await ctx.wait(80); // 말이 끝난 뒤에 철컥철컥 돌아옴
          if (tok !== ctx.tok) return;
          await self.morph(ctx, ctx.HMODE[m][3], "h-robot", true);
          if (tok === ctx.tok) ctx.busy = false;
          return;
        }
        b.classList.add("right");
        go(m);
      });
      self.place(ctx, ctx.GEO[st.bg].at, true);
      ctx.hint(() => ctx.goal, q2);
    };
    // 3) 변신해서 출동 → 일 해결
    const go = async (mode) => {
      const c = st.who,
        sheet = c === "h" ? ctx.HMODE[mode][3] : c + "-tf-veh",
        veh = c === "h" ? ctx.HMODE[mode][2] : c + "-veh";
      await self.morph(ctx, sheet, veh);
      if (tok !== ctx.tok) return;
      ctx.bot.classList.add("going");
      if (c === "p" || c === "f") [0, 300, 600, 900].forEach((t, i) => ctx.after(t, () => A.note(i % 2 ? "A5" : "E5", { inst: "bell", dur: 0.22, vol: 0.18 }))); // 삐뽀삐뽀
      else if (ctx.CH[c].fly) A.tone(220, { to: 700, dur: 1.2, vol: 0.1, type: "triangle" });
      else [0, 280, 560, 840, 1120].forEach((t) => ctx.after(t, () => A.sfx(c === "d" ? "drop" : "boing"))); // 쿵쿵 · 깡충
      self.place(ctx, st.goal);
      await ctx.wait(1750);
      if (tok !== ctx.tok) return;
      ctx.bot.classList.remove("going");
      if (st.how === "water") await self.spray(ctx, st, 96, 30); // 물을 쏴아 → 불이 꺼짐·꽃이 핌
      else if (st.how === "push") {
        // 영차! 바위·나무가 옆으로 굴러감
        A.kick();
        U.replay(ctx.scene, "shake");
        const [gx, gy] = self.xy(ctx, st.prop[1], true);
        ctx.goal.style.transform = "translate(" + (gx + ctx.scene.clientWidth) + "px," + gy + "px) rotate(360deg)";
        await ctx.wait(650);
      } else if (st.how === "roar") {
        // 어흥! → 잠자던 얼굴이 활짝 · 새가 훨훨
        A.tone(170, { to: 110, dur: 0.6, vol: 0.16, type: "triangle" });
        U.replay(ctx.scene, "shake");
        self.fx(ctx, "💥", 100, 20, "f-pop", 500);
        await ctx.wait(650);
        if (tok !== ctx.tok) return;
        if (st.then) self.fx(ctx, "🌞", 50, -10, "f-pop", 900);
        else {
          const [gx] = self.xy(ctx, st.prop[1], true);
          ctx.goal.style.transform = "translate(" + (gx + 60) + "px,-140px)";
          A.sfx("whoosh");
          await ctx.wait(500);
        }
      }
      else if (!st.then) {
        // 구한 친구는 태우고, 찾은 것은 들고 옴
        A.sfx("pick");
        self.goalToBot(ctx, ...ctx.CARRY[c === "h" ? mode : c], true);
        await ctx.wait(550);
      }
      if (tok !== ctx.tok) return;
      self.finish(ctx, st, st.how ? "✨" : "💖", "출동 성공!");
    };
    // 1) 누가 갈까? — 1단계 3명, 2·3단계 4명
    if (far(key)) {
      // 로켓·배·자동차가 필요한 일: 비행기 모습만 보고는 짐작할 수 없으므로 하송이 먼저 나와서 무엇으로 변신할지만 물음
      self.setWho(ctx, "h");
      U.replay(ctx.bot, "in");
      return pickMode(st.ask + " 무엇으로 변신할까요?");
    }
    self.load(ctx, self.names(ctx, st.who));
    const q = lv === 1 ? ch.veh + " 친구! 출동!" : st.ask + " " + (st.q || "누가 도와줄까요?");
    ctx.say(q);
    const rest = ctx.pals.filter((c) => c !== st.who && !(st.not || []).includes(c));
    const who = U.shuffle([st.who, ...U.shuffle(rest).slice(0, lv === 1 ? 2 : 3)]);
    const fb = self.picks(ctx, st, who, "k-pick", (c) => self.vehFace(ctx, c + "-veh"), (c) => ctx.CH[c].name, async (c, b) => {
      ctx.hint(null);
      self.setWho(ctx, c);
      self.place(ctx, ctx.GEO[st.bg].at, true);
      U.replay(ctx.bot, "in");
      A.sfx("select");
      await ctx.wait(500);
      if (tok !== ctx.tok) return;
      if (c !== st.who) {
        // 다른 친구: 도리도리 하고 돌아감 (벌 없음)
        U.replay(ctx.bot, "no");
        self.wrong(ctx, b, fb[who.indexOf(st.who)], lv === 1 ? "다시 들어 봐요! " + q : ctx.CH[c].name + "! 지금은 못 도와줘요! " + ch.need);
        await ctx.wait(1000);
        if (tok !== ctx.tok) return;
        ctx.bot.hidden = true;
        ctx.busy = false;
        return;
      }
      b.classList.add("right");
      if (st.who === "h" && lv >= 3) return pickMode("무엇으로 변신할까요?");
      go(st.mode || "veh");
    });
    ctx.hint(() => ctx.goal, q);
  },

  /* ---------- ④ 도구로 도와주기: 내 로봇 친구가 도구 하나를 골라 씀 ---------- */
  job(ctx) {
    const U = KP.u,
      A = KP.audio,
      self = this,
      lv = ctx.level,
      c = ctx.me.c;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    const st = ctx.JOBS[self.draw(ctx, "job", Object.keys(ctx.JOBS), (k) => ctx.JOBS[k].t)],
      tip = ctx.TOOLS[st.t][2], // "물총을 쏴요!"
      at = ctx.GEO[st.bg].at,
      from = { x: Math.min(at.x, 24), g: at.g }; // 도와줄 것과 겹치지 않게 왼쪽에서
    self.stage(ctx, st);
    self.setWho(ctx, c);
    // 보기: 1단계는 무엇을 쓸지 말해 주고 3개, 2단계 3개, 3단계 4개
    const list = U.shuffle([st.t, ...U.shuffle(ctx.TOOLS.map((t, i) => i).filter((i) => i !== st.t && !(st.not || []).includes(i))).slice(0, lv >= 3 ? 3 : 2)]);
    // 지난 임무에서 쓴 도구 그림은 내려놓고 이번 보기만 미리 풀어 둠 (한 장이 약 1.4MB)
    const want = list.concat([ctx.me.t1, ctx.me.t2]).map((i) => c + "-" + ctx.TOOLS[i][3]);
    for (const n in ctx.imgs) if (n.startsWith(c + "-t-") && !want.includes(n) && ctx.imgs[n].complete) delete ctx.imgs[n], delete ctx.loaded[n];
    self.load(ctx, [c + "-robot"].concat(want));
    const q = st.ask + " " + (lv === 1 ? tip : "무엇으로 도와줄까요?");
    ctx.say(q);
    const btns = self.picks(ctx, st, list, "k-tool", (i) => self.toolIcon(ctx, i), (i) => ctx.TOOLS[i][1], async (i, b) => {
      ctx.hint(null);
      A.sfx("snap");
      if (i !== st.t) {
        // 다른 도구: 그래도 한번 써 보고(재미) 도리도리
        await self.act(ctx, i);
        if (tok !== ctx.tok) return;
        U.replay(ctx.bot, "no");
        self.wrong(ctx, b, btns[list.indexOf(st.t)], "다른 도구가 필요해요! " + tip);
        await ctx.wait(600);
        if (tok === ctx.tok) ctx.busy = false;
        return;
      }
      b.classList.add("right");
      await self.load(ctx, [c + "-" + ctx.TOOLS[i][3]]);
      if (tok !== ctx.tok) return;
      // 도와줄 것 앞으로 다가가기 (막기·끌어오기는 제자리에서)
      if (st.how === "fly") {
        self.show(ctx, c + "-" + ctx.TOOLS[i][3]);
        ctx.bot.classList.add("going");
        A.tone(180, { to: 520, dur: 1.4, vol: 0.1, type: "triangle" });
        const p = st.prop[1];
        self.place(ctx, { ix: p.ix - 0.13, iy: p.iy + 0.1 });
        await ctx.wait(1750);
        if (tok !== ctx.tok) return;
        ctx.bot.classList.remove("going");
        A.sfx("pick");
        self.goalToBot(ctx, 88, 62, true);
        await ctx.wait(550);
      } else {
        if (!/block|pull/.test(st.how || "")) {
          ctx.bot.classList.add("going");
          const W = ctx.scene.clientWidth || 1,
            gx = self.xy(ctx, st.prop[1], true)[0],
            gap = ctx.bot.offsetWidth * (st.how === "water" ? 0.95 : 0.62);
          self.place(ctx, { x: Math.max(from.x, ((gx - gap) / W) * 100), g: at.g });
          await ctx.wait(1500);
          if (tok !== ctx.tok) return;
          ctx.bot.classList.remove("going");
        }
        if (st.how === "block") {
          ctx.after(150, () => self.goalToBot(ctx, 92, 55)); // 날아와서 → 통! 튕겨 나감
          ctx.after(680, () => {
            A.sfx("boing");
            self.fx(ctx, "💥", 88, 52, "f-pop", 320);
            const [gx] = self.xy(ctx, st.prop[1], true);
            ctx.goal.style.transform = "translate(" + (gx + 80) + "px,-160px) rotate(300deg)";
          });
        } else if (st.how === "pull") ctx.after(700, () => (A.sfx("whoosh"), self.goalToBot(ctx, 86, 16, true)));
        if (st.how === "water") ctx.after(150, () => self.spray(ctx, st, 92, 52));
        await self.act(ctx, i);
      }
      if (tok !== ctx.tok) return;
      self.finish(ctx, st, "✨", "출동 성공!");
    });
    self.place(ctx, from, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    ctx.hint(() => ctx.goal, q);
  },
  stop(ctx) {
    ctx.tok = (ctx.tok || 0) + 1;
    ctx.busy = false;
  },
});

;

/* ==== js/games/make/wipe.js ==== */
/* 숨은 그림 찾기 — 덮개를 손가락으로 문질러 숨은 친구 찾기 (아이 최애)
   - 친구는 매번 화면 이곳저곳 랜덤 위치에 숨음
   - 친구 모양(그림의 실제 윤곽 / 사진 네모) 영역을 93% 이상 지우면 성공 → 남은 덮개는 스르륵 사라짐
   - 판마다 덮개 테마: 모래·눈·뿌연 유리·진흙·낙엽·거품 (색·질감·문지르는 소리가 다름)
   - 📷 우리 캐릭터 넣기: 사진 여러 장을 한꺼번에 등록 → KP.db "photos" kind "wipe" 로 영구 저장
     (등록 직후엔 그 사진부터 숨고, 이후 기본 친구와 섞여 나옴)
   - 썸네일 줄: 개수·저장 상태 표시, 누르면 바로 그 친구가 숨음, ✖ 꾹 누르면 삭제
   - 예전 버전 localStorage "kidsWipePhotos" 가 있으면 db 로 옮기고 지움
   - 단계: 1 큰 친구 → 3 작은 친구
   - 3단계: 친구 둘이 함께 숨음 (하나 찾으면 "하나 더!" → 둘 다 찾아야 성공, 2026-11-09 2라운드)
   - 화면(2026-12-25): 덮개는 구워 둔 점토 질감(assets/wipe/<테마>.webp, 640px 이어 붙는 무늬)을 판마다 한 번만 깔고, 그 위에 조개·눈송이·발자국·낱장 낙엽을 흩뿌림.
     문지른 자리 둘레에는 덮개 두께(왼쪽 위 그늘·오른쪽 아래 밝은 단면)가 보임 — 불투명한 선이라 겹쳐 문질러도 진해지지 않음.
     그림 굽기: tools/out/newgames4/b2-shapes/bake-wipe.py(질감·소품), wfr.py(친구 360px) */
"use strict";
KP.game({
  id: "wipe",
  icon: "🧽",
  name: "숨은 그림 찾기",
  cat: "make",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("wipe", `
      .wp-top{position:relative;z-index:4;background:linear-gradient(rgba(255,250,236,.45),rgba(255,244,220,.2)),url(assets/play-clay/table/wood-add.webp) 30% 40%/cover;border-bottom:5px solid #c79b62;box-shadow:0 6px 9px rgba(60,35,15,.3);display:flex;align-items:center;gap:10px;padding:8px 12px 8px;flex:0 0 auto;min-width:0}
      .wp-add{flex:0 0 auto;display:flex;align-items:center;gap:6px;font-size:clamp(17px,2.3vw,22px);background:var(--cat);color:#fff;border-radius:20px;padding:8px 14px;
        box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000);min-height:64px}
      .wp-add .e{font-size:1.6em}
      .wp-add:active{transform:translateY(3px)}
      .wp-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
      .wp-info{flex:0 0 auto;line-height:1.35;font-size:clamp(13px,1.8vw,16px);color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:2px}
      .wp-info b{font-weight:400;color:var(--grass)}
      .wp-info b.bad{color:#d23b3b}
      .wp-strip{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:8px 4px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;min-height:66px;align-items:center}
      .wp-strip::-webkit-scrollbar{display:none}
      .wp-th{position:relative;flex:0 0 auto;width:clamp(52px,6.4vw,62px);height:clamp(52px,6.4vw,62px);border-radius:14px;background:#fff;padding:3px;box-shadow:0 4px 0 rgba(47,58,102,.15)}
      .wp-th img{width:100%;height:100%;object-fit:cover;border-radius:11px;display:block;pointer-events:none}
      .wp-th.now{box-shadow:0 0 0 4px var(--sun),0 4px 0 rgba(47,58,102,.15)}
      .wp-th:active{transform:scale(.94)}
      .wp-del{position:absolute;top:-9px;right:-9px;width:28px;height:28px;border-radius:50%;background:#ff7b54;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.2);z-index:1}
      .wp-del.holding::before{inset:-4px;border-radius:50%}
      .wp-empty{font-size:clamp(14px,1.9vw,17px);color:var(--ink2);white-space:nowrap}
      .wp-new{flex:0 0 auto;width:64px;height:64px;border-radius:20px;background:#fff;box-shadow:var(--shadow);font-size:34px;display:flex;align-items:center;justify-content:center}
      .wp-new:active{transform:translateY(3px)}
      .wp-board{background:#e9dcc0;margin:0;border-radius:0}
      .wp-scene{position:absolute;inset:0;background-size:cover;background-position:50% 60%}
      .wp-scene::after{content:"";position:absolute;inset:0;background:rgba(255,250,238,.16)}
      .wp-char{position:absolute;display:flex;align-items:center;justify-content:center;line-height:1;pointer-events:none}
      .wp-char::before{content:"";position:absolute;left:8%;right:-4%;bottom:-5%;height:20%;background:radial-gradient(closest-side,rgba(50,30,15,.5),rgba(50,30,15,.26) 60%,rgba(50,30,15,0))}
      .wp-char img.fr{position:relative;width:100%;height:100%;object-fit:contain}
      .wp-char img.ph{width:100%;height:100%;object-fit:cover;border-radius:20%;border:5px solid #fff;box-shadow:0 8px 16px rgba(0,0,0,.25)}
      /* 찾으면: 부르르 털고 → 폴짝 두 번 */
      .wp-char.found{transform-origin:50% 90%;animation:wpShake .42s linear,wpFound .9s .42s ease-out 2}
      @keyframes wpShake{0%,100%{transform:none}12%,36%,60%,84%{transform:rotate(-8deg) scale(1.04,.97)}24%,48%,72%{transform:rotate(8deg) scale(1.04,.97)}}
      @keyframes wpFound{0%,100%{transform:none}14%{transform:scale(1.14,.84)}42%{transform:translateY(-22%) scale(.96,1.1) rotate(-5deg)}72%{transform:scale(1.1,.88)}86%{transform:scale(.97,1.04)}}
      .wp-name{position:absolute;left:50%;top:100%;transform:translate(-50%,6px);background:#fff;border-radius:999px;padding:4px 16px;font-size:clamp(22px,3.4vw,34px);white-space:nowrap;box-shadow:var(--shadow);animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .wp-name.up{top:auto;bottom:100%;transform:translate(-50%,-6px)}
      .wp-cover{transition:none}
      .wp-cover.gone{transition:opacity 1.1s ease;opacity:0}
      .wp-fx{pointer-events:none}
      .wp-spot{position:absolute;pointer-events:none;border-radius:50%}
      .wp-sponge{position:absolute;left:0;top:0;width:clamp(72px,10vw,118px);pointer-events:none;opacity:0;transition:opacity .15s;z-index:3;will-change:transform}
      .wp-sponge img{display:block;width:100%;transform:translate(-36%,-66%) rotate(-14deg)}
      .wp-sponge.on img{animation:wpSq .16s}
      @keyframes wpSq{45%{transform:translate(-36%,-62%) rotate(-14deg) scale(1.12,.82)}}
      .wp-sponge.on{opacity:1}
      /* 폰: 글자는 숨기고 그림 단추만 — 그래도 64px 이상 (2026-11-08) */
      @media (max-width:600px){ .wp-add span{display:none} .wp-add{padding:8px 12px;min-width:64px;min-height:64px;justify-content:center} .wp-new{width:64px;height:64px;font-size:32px} }
    `);

    /* ---------- 기본 친구들 ---------- */
    const FRIENDS = [
      ["🦖", "공룡", "t-rex"], ["🚂", "기차", "locomotive"], ["🐳", "고래", "spouting-whale"], ["🦒", "기린", "giraffe"], ["🐘", "코끼리", "elephant"], ["🚒", "소방차", "fire-engine"], ["🦁", "사자", "lion"], ["🐧", "펭귄", "penguin"],
      ["🚀", "로켓", "rocket"], ["🐶", "강아지", "dog-face"], ["🦄", "유니콘", "assets/egg/baby-unicorn.webp"], ["🐙", "문어", "octopus"], ["🚜", "트랙터", "tractor"], ["🐢", "거북이", "turtle"], ["🦋", "나비", "butterfly"], ["🐼", "판다", "panda"],
      ["🚓", "경찰차", "police-car"], ["🐰", "토끼", "rabbit-face"], ["🦕", "목 긴 공룡", "assets/egg/baby-sauropod.webp"], ["🐬", "돌고래", "dolphin"], ["🚁", "헬리콥터", "helicopter"], ["🐸", "개구리", "frog"], ["🍉", "수박", "watermelon"], ["⛄", "눈사람", "snowman-without-snow"],
    ];
    // 그림 불러 풀어 두기: 이름만 쓰면 assets/wipe 안의 것
    const ims = {};
    const load = (n) => {
      if (ims[n]) return ims[n].p;
      const im = new Image();
      im.src = n.includes("/") ? n : "assets/wipe/" + n + ".webp";
      const p = (im.decode ? im.decode() : new Promise((ok, no) => ((im.onload = ok), (im.onerror = no)))).then(
        () => im,
        () => (delete ims[n], null) // 못 받으면 다음에 다시
      );
      ims[n] = { im, p };
      return p;
    };
    const got = (n) => ims[n] && ims[n].im.naturalWidth && ims[n].im;

    /* ---------- 덮개 테마 ---------- */
    // scene: 아래 숨은 장소, fx: 부스러기 색, lo·hi: 문지른 자리 둘레의 덮개 두께(그늘·밝은 단면), deco: 위에 흩뿌릴 것, n: 개수·크기(짧은 변 비율), base: 그림을 못 읽었을 때 색
    const THEMES = [
      {
        id: "sand", name: "모래", scene: "assets/wipe/beach.webp", fx: ["#f7dda4", "#e2b768", "#fff0c9"], lo: "#b98a48", hi: "#f9e4b0", deco: ["shell", "assets/clay/star.webp", "shell"], n: [5, 0.105], base: "#e6c486",
        say: "모래 속에 누가 숨었을까요? 문질문질 털어 봐요!",
        snd: () => A.noise({ dur: 0.07, vol: 0.07, bp: 3800 + Math.random() * 800, q: 0.6 }),
      },
      {
        id: "snow", name: "눈", scene: "assets/play-clay/seasons/winter.jpg", fx: ["#ffffff", "#dcebfa", "#f4faff"], lo: "#9db8d8", hi: "#ffffff", deco: ["flake"], n: [6, 0.085], base: "#eaf2fb",
        say: "하얀 눈 밑에 누가 있을까요? 쓱쓱 치워 봐요!",
        snd: () => {
          A.noise({ dur: 0.08, vol: 0.08, lp: 2200, hp: 350 });
          if (Math.random() < 0.3) A.noise({ dur: 0.03, vol: 0.05, hp: 2500, when: 0.04 });
        },
      },
      {
        id: "fog", name: "뿌연 유리", scene: "assets/train/bg-l.webp", fx: ["#ffffff", "#dcecf7", "#bcd9ec"], lo: "#93aec2", hi: "#f0f8fd", deco: [], n: [0, 0], base: "#c9dbe8",
        say: "뿌연 유리창이에요. 뽀득뽀득 닦아 봐요!",
        snd: () => A.tone(1000 + Math.random() * 500, { to: 1500 + Math.random() * 600, dur: 0.07, vol: 0.03, type: "sine" }),
      },
      {
        id: "mud", name: "진흙", scene: "assets/zoo-bg/bg-B-farm.jpg", fx: ["#a86f42", "#7c4c29", "#c08a58"], lo: "#4e2d15", hi: "#b98153", deco: ["paw"], n: [6, 0.1], base: "#8a5832",
        say: "진흙 속에 누가 숨었을까요? 철벅철벅 닦아 봐요!",
        snd: () => A.noise({ dur: 0.12, vol: 0.09, bp: 240 + Math.random() * 80, bpTo: 520, q: 2.5 }),
      },
      {
        id: "leaf", name: "낙엽", scene: "assets/play-clay/seasons/autumn.jpg", fx: ["#e8923a", "#d9482e", "#f2c035"], lo: "#5f3115", hi: "#d98a45", deco: ["leaf0", "leaf1", "leaf2", "leaf3"], n: [14, 0.2], base: "#b5622c",
        say: "낙엽 밑에 누가 숨었을까요? 바스락바스락 치워 봐요!",
        snd: () => A.noise({ dur: 0.09, vol: 0.07, hp: 2800 + Math.random() * 1500 }),
      },
      {
        id: "foam", name: "거품", scene: "assets/play-clay/bath/bg.jpg", fx: ["#ffffff", "#dff0ff", "#fbe6f6"], lo: "#a3c3de", hi: "#ffffff", deco: [], n: [0, 0], base: "#eaf5fd",
        say: "보글보글 거품 속에 누가 있을까요? 문질러 봐요!",
        snd: () => A.tone(500 + Math.random() * 400, { to: 1300, dur: 0.08, vol: 0.06 }),
      },
    ];
    /** 덮개 한 장 그리기 (판마다 한 번): 이어 붙는 점토 질감 → 흩뿌린 소품 → 왼쪽 위 햇빛 */
    function drawCover(t, g, W, H, r) {
      const S0 = Math.min(W, H),
        im = got(t.id);
      g.fillStyle = t.base;
      g.fillRect(0, 0, W, H);
      if (im) {
        const k = Math.max(0.62, Math.min(1.25, S0 / 480)),
          z = 640 * k,
          x0 = -r() * z,
          y0 = -r() * z;
        for (let y = y0; y < H; y += z) for (let x = x0; x < W; x += z) g.drawImage(im, x, y, z + 0.6, z + 0.6);
      }
      const n = Math.round(t.n[0] * Math.max(1, (W * H) / (S0 * S0 * 1.6)));
      for (let i = 0; i < n; i++) {
        const d = got(t.deco[(r() * t.deco.length) | 0]);
        if (!d) continue;
        const z = S0 * t.n[1] * (0.8 + r() * 0.5);
        g.save();
        g.translate(r() * W, r() * H);
        // 점토 그림자는 오른쪽 아래로 (눌린 발자국은 없음)
        if (t.id !== "mud") {
          g.fillStyle = "rgba(60,35,15,.2)";
          g.beginPath();
          g.ellipse(z * 0.06, z * 0.1, z * 0.42, z * 0.4, 0, 0, 7);
          g.fill();
        }
        g.rotate((r() - 0.5) * (t.id === "leaf" ? 6.28 : 1.2));
        g.drawImage(d, -z / 2, -z / 2, z, (z * d.naturalHeight) / d.naturalWidth);
        g.restore();
      }
      const lg = g.createLinearGradient(0, 0, W, H);
      lg.addColorStop(0, "rgba(255,246,220,.22)");
      lg.addColorStop(0.5, "rgba(255,246,220,0)");
      lg.addColorStop(1, "rgba(50,30,20,.16)");
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
    }

    /* ---------- 화면 ---------- */
    const top = U.el("div", "wp-top");
    const bAdd = U.btn(KP.ui("camera", "📷") + "<span>우리 캐릭터 넣기</span>", "wp-add");
    const mid = U.el("div", "wp-mid");
    const info = U.el("div", "wp-info");
    const strip = U.el("div", "wp-strip");
    mid.append(info, strip);
    const bNew = U.btn(KP.ui("redo", "🔄"), "wp-new");
    top.append(bAdd, mid, bNew);
    const board = U.el("div", "board wp-board");
    const scene = U.el("div", "wp-scene");
    const charEl = U.el("div", "wp-char");
    const charEl2 = U.el("div", "wp-char"); // 3단계 두 번째 친구
    const cover = U.el("canvas", "wp-cover");
    const fx = U.el("canvas", "wp-fx");
    const sponge = U.el("div", "wp-sponge", '<img alt="" draggable="false" src="assets/wipe/sponge.webp">');
    const spot = U.el("div", "wp-spot"); // 힌트 손가락이 가리킬 자리(덮개 위, 투명)
    const spot2 = U.el("div", "wp-spot");
    board.append(scene, charEl, charEl2, cover, fx, spot, spot2, sponge);
    ctx.body.append(top, board);
    const cg = cover.getContext("2d");
    const fg = fx.getContext("2d");

    /* ---------- 사진 (영구 저장) ---------- */
    let photos = [],
      queue = [],
      saveBad = false,
      loaded = false;
    const hash = (s) => {
      let h = 0;
      for (let i = 0; i < s.length; i += 7) h = (h * 31 + s.charCodeAt(i)) | 0;
      return (h >>> 0).toString(36);
    };
    async function migrate() {
      let raw = null;
      try {
        raw = localStorage.getItem("kidsWipePhotos");
      } catch (e) {}
      if (!raw) return;
      let arr = null;
      try {
        arr = JSON.parse(raw);
      } catch (e) {}
      let ok = true;
      if (Array.isArray(arr)) {
        for (let i = 0; i < arr.length; i++) {
          const url = arr[i];
          if (typeof url !== "string" || !url.startsWith("data:image")) continue;
          const r = await KP.db.put("photos", { id: "wipe-old-" + i + "-" + hash(url), kind: "wipe", img: url, t: Date.now() - (arr.length - i) * 1000 });
          if (!r) ok = false;
        }
      }
      if (ok) {
        try {
          localStorage.removeItem("kidsWipePhotos");
        } catch (e) {}
      }
    }
    async function loadPhotos() {
      await migrate();
      photos = (await KP.db.all("photos")).filter((p) => p.kind === "wipe" && p.img);
      loaded = true;
      renderStrip();
    }
    ctx.loadPhotos = loadPhotos;
    function renderStrip() {
      strip.innerHTML = "";
      if (!photos.length) {
        info.innerHTML = "사진을 넣으면 우리 캐릭터가 숨어요";
        strip.appendChild(U.el("div", "wp-empty", KP.E("👈") + " 여러 장 한꺼번에 넣을 수 있어요"));
        return;
      }
      info.innerHTML =
        "우리 캐릭터 " + photos.length + "개 · " + (saveBad ? '<b class="bad">저장 안 됨(저장공간 부족)</b>' : "<b>" + KP.E("✅") + " 이 기기에 저장됨</b>") + " · ✖ 꾹 누르면 삭제";
      photos.forEach((p) => {
        const t = U.btn('<img src="' + KP.safeImg(p.img) + '" alt="">', "wp-th" + (cur && cur.photo && cur.photo.id === p.id ? " now" : ""));
        t.dataset.id = p.id;
        const del = U.el("span", "wp-del", "✖");
        t.appendChild(del);
        ctx.tap(t, (e) => {
          if (e.target === del) return;
          A.sfx("select");
          U.replay(t, "jump");
          newRound({ photo: p });
        });
        del.addEventListener("click", (e) => e.stopPropagation());
        KP.hold(
          del,
          800,
          async () => {
            if ((await KP.db.del("photos", p.id)) === false) return KP.toast("지우지 못했어요. 다시 해 주세요"); // 실패면 false(성공은 undefined) — 지운 척하면 다음에 다시 나타남
            photos = photos.filter((x) => x.id !== p.id);
            queue = queue.filter((id) => id !== p.id);
            KP.toast("사진을 지웠어요");
            A.sfx("whoosh");
            renderStrip();
          },
          () => KP.toast("꾹 누르고 있으면 지워져요")
        );
        strip.appendChild(t);
      });
    }
    ctx.tap(bAdd, async () => {
      A.sfx("open");
      U.replay(bAdd, "pop");
      const urls = await KP.pickPhotos(true, 600);
      if (!urls || !urls.length) return;
      const added = [];
      saveBad = false;
      for (let i = 0; i < urls.length; i++) {
        const p = { id: "wipe-" + KP.newId(), kind: "wipe", img: urls[i], t: Date.now() + i };
        const ok = await KP.db.put("photos", p);
        if (!ok) saveBad = true;
        photos.push(p);
        added.push(p.id);
      }
      queue = added.concat(queue);
      renderStrip();
      strip.scrollLeft = strip.scrollWidth;
      if (!ctx._active) return;
      A.sfx("sticker");
      KP.voice.say("우리 캐릭터들이 숨을 준비를 했어요! 찾아볼까요?");
      ctx.after(1200, () => newRound());
    });
    ctx.tap(bNew, () => {
      A.sfx("whoosh");
      U.replay(bNew, "wig");
      newRound();
    });

    /* ---------- 판 ---------- */
    let W = 0,
      H = 0,
      D = 1,
      cur = null,
      lastKey = "",
      lastTheme = "",
      lastPos = null,
      samples = [],
      rest = [], // 아직 안 지워진 표본점
      cleared = 0,
      tgs = [], // 숨은 친구들 [{el, spot, name, samples, cleared, done}] — 3단계는 2명
      done = false,
      theme = THEMES[0],
      R = 40,
      said = 0,
      busy = false;
    function fit() {
      const r = { width: board.offsetWidth, height: board.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      W = r.width;
      H = r.height;
      D = Math.min(window.devicePixelRatio || 1, 2);
      [cover, fx].forEach((c) => {
        c.width = Math.round(W * D);
        c.height = Math.round(H * D);
      });
      cg.setTransform(D, 0, 0, D, 0, 0);
      fg.setTransform(D, 0, 0, D, 0, 0);
    }
    function choose(force) {
      if (force) return force;
      while (queue.length) {
        const id = queue.shift();
        const p = photos.find((x) => x.id === id);
        if (p) return { photo: p };
      }
      if (photos.length && Math.random() < 0.5) {
        const pool = photos.length > 1 ? photos.filter((p) => "p" + p.id !== lastKey) : photos;
        return { photo: U.pick(pool) };
      }
      const pool = FRIENDS.filter((f) => "e" + f[0] !== lastKey);
      const f = U.pick(pool);
      return { em: f[0], name: f[1], file: f[2] };
    }
    let roundId = 0;
    const face = (file) => '<img class="fr" alt="" src="' + (file.includes("/") ? file : "assets/wipe/" + file + ".webp") + '">';
    /** 친구 하나 자리 잡기 (다른 친구와 겹치지 않게) */
    function place(el, sp, S, avoid) {
      const m = 12;
      let x = 0,
        y = 0;
      for (let k = 0; k < 30; k++) {
        x = m + Math.random() * Math.max(1, W - S - 2 * m);
        y = m + Math.random() * Math.max(1, H - S - 2 * m);
        const farLast = !lastPos || Math.hypot(x - lastPos[0], y - lastPos[1]) > Math.min(W, H) * 0.3;
        const farOther = !avoid || Math.hypot(x - avoid[0], y - avoid[1]) > S * 1.15;
        if (farOther && (farLast || k > 14)) break;
      }
      Object.assign(el.style, { display: "", left: x + "px", top: y + "px", width: S + "px", height: S + "px", fontSize: S + "px" });
      Object.assign(sp.style, { display: "", left: x + S * 0.2 + "px", top: y + S * 0.2 + "px", width: S * 0.6 + "px", height: S * 0.6 + "px" });
      el.classList.remove("found");
      return [x, y];
    }
    async function newRound(force) {
      if (!ctx._active) return;
      busy = false;
      done = false;
      said = 0;
      cleared = 0;
      cur = choose(force);
      lastKey = cur.photo ? "p" + cur.photo.id : "e" + cur.em;
      const themes = THEMES.filter((t) => t.id !== lastTheme);
      theme = U.pick(themes);
      lastTheme = theme.id;
      fit();
      // 크기·위치
      const lv = ctx.level;
      const S = Math.max(84, Math.min(W, H) * [0.46, 0.34, 0.25][lv - 1]);
      R = Math.max(24, Math.min(W, H) * [0.085, 0.075, 0.066][lv - 1]);
      const [x, y] = place(charEl, spot, S, null);
      // 3단계: 두 번째 친구 (그림 친구, 첫 친구와 다른 것)
      let two = null;
      if (lv >= 3) {
        const f = U.pick(FRIENDS.filter((q) => q[0] !== cur.em));
        two = { em: f[0], name: f[1], file: f[2], xy: place(charEl2, spot2, S, [x, y]) };
        charEl2.innerHTML = face(two.file);
      } else {
        charEl2.style.display = "none";
        spot2.style.display = "none";
        charEl2.innerHTML = "";
      }
      lastPos = [x, y];
      charEl.innerHTML = cur.photo ? '<img class="ph" src="' + KP.safeImg(cur.photo.img) + '" alt="">' : face(cur.file);
      scene.style.backgroundImage = "url(" + theme.scene + ")";
      U.$$(".wp-th", strip).forEach((t) => t.classList.toggle("now", !!(cur.photo && t.dataset.id === cur.photo.id)));
      // 덮개
      cover.classList.remove("gone");
      tgs = [];
      samples = [];
      rest = [];
      cg.fillStyle = theme.base; // 그림을 읽는 동안에도 친구가 먼저 보이지 않게
      cg.fillRect(0, 0, W, H);
      const rid = ++roundId;
      await Promise.all([theme.id, ...theme.deco, theme.scene, cur.file, two && two.file].filter(Boolean).map(load));
      if (!ctx._active || rid !== roundId) return; // 그림을 기다리는 사이 다른 판이 시작됐으면 그만
      const seed = (Math.random() * 1e9) | 0;
      let a = seed;
      const r = () => {
        a = (a * 1664525 + 1013904223) | 0;
        return (a >>> 0) / 4294967296;
      };
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, W, H);
      drawCover(theme, cg, W, H, r);
      // 친구 영역 표본점 (그림이면 실제 윤곽, 사진이면 둥근 네모)
      tgs = [{ el: charEl, spot, name: cur.photo ? "우리 친구" : cur.name, samples: makeSamples(x, y, S, cur.file), cleared: 0, done: false }];
      if (two) tgs.push({ el: charEl2, spot: spot2, name: two.name, samples: makeSamples(two.xy[0], two.xy[1], S, two.file), cleared: 0, done: false });
      samples = tgs[0].samples.concat(two ? tgs[1].samples : []);
      tgs.forEach((t) => t.samples.forEach((s) => (s.t = t)));
      rest = samples.slice();
      ctx.say(cur.photo && Math.random() < 0.5 ? "우리 캐릭터가 숨었어요! 어디 있을까요?" : theme.say);
      setHint();
    }
    // 친구 자리를 알려 주는 힌트 → 그 판은 열쇠 별 없음 (3단계는 아직 못 찾은 친구 자리)
    const setHint = () => ctx.hint(() => (tgs.find((t) => !t.done) || tgs[0] || { spot }).spot, "여기를 문질문질 해 봐요!", { answer: true });
    function makeSamples(x, y, S, file) {
      const N = 44,
        out = [];
      let mask = null;
      const pic = file && got(file);
      if (pic) {
        const c = document.createElement("canvas");
        c.width = c.height = N;
        const g = c.getContext("2d");
        const q = N / Math.max(pic.naturalWidth, pic.naturalHeight); // 화면의 object-fit:contain 과 같은 자리
        g.drawImage(pic, (N - pic.naturalWidth * q) / 2, (N - pic.naturalHeight * q) / 2, pic.naturalWidth * q, pic.naturalHeight * q);
        try {
          mask = g.getImageData(0, 0, N, N).data;
        } catch (e) {
          mask = null;
        }
      }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          let inside;
          if (mask) inside = mask[(j * N + i) * 4 + 3] > 60;
          else {
            // 둥근 네모(모서리 20%)
            const u = (i + 0.5) / N,
              v = (j + 0.5) / N,
              rr = 0.2;
            const dx = Math.max(rr - u, 0, u - (1 - rr)),
              dy = Math.max(rr - v, 0, v - (1 - rr));
            inside = dx * dx + dy * dy <= rr * rr;
          }
          if (inside) out.push({ x: x + ((i + 0.5) / N) * S, y: y + ((j + 0.5) / N) * S });
        }
      return out;
    }

    /* ---------- 문지르기 ---------- */
    let last = null,
      pid = null,
      sndAcc = 0,
      parts = [];
    const pos = (e) => {
      const r = cover.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    function rubSeg(x1, y1, x2, y2) {
      cg.save();
      cg.lineCap = "round";
      // 덮개 두께: 남은 덮개 위에만(source-atop) 그늘·밝은 단면을 조금 비켜 긋고, 가운데를 지움
      const e = R * 0.13;
      cg.globalCompositeOperation = "source-atop";
      cg.lineWidth = R * 2.06;
      for (const [c, d] of [[theme.lo, -e], [theme.hi, e]]) {
        cg.strokeStyle = c;
        cg.beginPath();
        cg.moveTo(x1 + d, y1 + d * 1.2);
        cg.lineTo(x2 + d + 0.01, y2 + d * 1.2);
        cg.stroke();
      }
      cg.globalCompositeOperation = "destination-out";
      cg.lineWidth = R * 2;
      cg.beginPath();
      cg.moveTo(x1, y1);
      cg.lineTo(x2 + 0.01, y2);
      cg.stroke();
      cg.restore();
      // 표본점 지우기 판정 (선분과의 거리)
      const dx = x2 - x1,
        dy = y2 - y1,
        L2 = dx * dx + dy * dy || 1,
        R2 = R * R;
      // 아직 안 지워진 점만 남겨 가며 셈 (문지를수록 가벼워짐)
      const bx0 = Math.min(x1, x2) - R,
        bx1 = Math.max(x1, x2) + R,
        by0 = Math.min(y1, y2) - R,
        by1 = Math.max(y1, y2) + R;
      let keep = 0;
      for (let i = 0; i < rest.length; i++) {
        const s = rest[i];
        if (s.x >= bx0 && s.x <= bx1 && s.y >= by0 && s.y <= by1) {
          let t = ((s.x - x1) * dx + (s.y - y1) * dy) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x1 + dx * t - s.x,
            ey = y1 + dy * t - s.y;
          if (ex * ex + ey * ey <= R2) {
            cleared++;
            if (s.t) s.t.cleared++;
            continue;
          }
        }
        rest[keep++] = s;
      }
      rest.length = keep;
      // 반짝이
      for (let i = 0; i < 2; i++)
        parts.push({ x: x2 + (Math.random() - 0.5) * R * 1.6, y: y2 + (Math.random() - 0.5) * R * 1.6, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, life: 1, s: 3 + Math.random() * 5, c: U.pick(theme.fx), im: theme.id === "leaf" && Math.random() < 0.5 ? got(U.pick(theme.deco)) : null, a: Math.random() * 6 });
      const d = Math.hypot(dx, dy);
      sndAcc += d;
      if (sndAcc > 20) {
        sndAcc = 0;
        theme.snd();
      }
      progress();
    }
    function progress() {
      if (done || !samples.length) return;
      // 친구마다 93% 이상이면 찾음 — 남은 친구가 있으면 "하나 더!", 다 찾으면 성공
      for (const t of tgs) {
        if (t.done || t.cleared / t.samples.length < 0.93) continue;
        t.done = true;
        if (tgs.some((q) => !q.done)) {
          foundOne(t);
          return;
        }
        return found(t);
      }
      const todo = tgs.filter((t) => !t.done);
      const ratio = todo.length ? Math.max(...todo.map((t) => t.cleared / t.samples.length)) : cleared / samples.length;
      if (ratio > 0.45 && said < 1) {
        said = 1;
        KP.voice.say(U.pick(["와, 조금 보여요! 누구일까?", "어? 뭔가 보여요!", "누구지? 조금 더!"]));
      } else if (ratio > 0.78 && said < 2) {
        said = 2;
        KP.voice.say("거의 다 찾았어요!");
      }
    }
    function burst(el) {
      const cx = parseFloat(el.style.left) + el.offsetWidth / 2,
        cy = parseFloat(el.style.top) + el.offsetHeight / 2;
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * 6.28,
          sp = 80 + Math.random() * 260;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1.3, s: 4 + Math.random() * 6, c: U.pick(["#ffd54a", "#ff7ac6", "#7ad7ff", "#ffffff", "#9cff8a"]), star: true });
      }
      return [cx, cy];
    }
    function nameTag(el, name) {
      el.classList.add("found");
      A.sfx("boing");
      el.appendChild(U.el("div", "wp-name" + (parseFloat(el.style.top) + el.offsetHeight + 60 > H ? " up" : ""), KP.E(name + "!")));
    }
    /** 3단계: 둘 중 하나를 찾음 → 그 자리 덮개만 걷고 "하나 더!" */
    function foundOne(t) {
      const [cx, cy] = burst(t.el);
      const rr = t.el.offsetWidth;
      cg.save();
      cg.globalCompositeOperation = "destination-out";
      cg.beginPath();
      const up = parseFloat(t.el.style.top) + t.el.offsetHeight + 60 > H; // 이름표가 위에 붙는 자리(nameTag 와 같은 기준)
      cg.ellipse(cx, cy + rr * (up ? -0.14 : 0.14), rr * 0.68, rr * 0.76, 0, 0, 6.28); // 이름표까지 보이게
      cg.fill();
      cg.restore();
      A.sfx("sparkle");
      ctx.after(250, () => {
        if (done) return;
        nameTag(t.el, t.name);
        KP.voice.say(t.name + "! 찾았다! 하나 더!");
      });
      said = 0;
      setHint();
    }
    async function found(t) {
      done = true;
      busy = true;
      sponge.classList.remove("on");
      ctx.hint(null);
      cover.classList.add("gone"); // 나머지 덮개는 스르륵
      const lastT = t || tgs[0];
      burst(lastT.el);
      A.sfx("sparkle");
      ctx.after(250, () => {
        nameTag(lastT.el, lastT.name);
        KP.voice.say(lastT.name + "! 찾았다!");
      });
      await ctx.wait(1700);
      ctx.score.add();
      ctx.round = (ctx.round || 0) + 1;
      const big = ctx.round % 5 === 0;
      const ok = await ctx.win({ big, msg: big ? "숨은 그림 박사!" : U.pick(["찾았다!", "와, 찾았어요!", "까꿍! 찾았다!"]) });
      if (ok) newRound();
    }
    cover.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (done || busy || pid !== null) return;
      pid = e.pointerId;
      try {
        cover.setPointerCapture(pid);
      } catch (_) {}
      last = pos(e);
      rubSeg(last[0], last[1], last[0], last[1]);
      moveSponge(last);
      sponge.classList.add("on");
    });
    cover.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || done) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of list.length ? list : [e]) {
        const p = pos(ev);
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue;
        rubSeg(last[0], last[1], p[0], p[1]);
        last = p;
        if (done) break;
      }
      moveSponge(last);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      sponge.classList.remove("on");
    };
    cover.addEventListener("pointerup", up);
    cover.addEventListener("pointercancel", up);
    function moveSponge(p) {
      sponge.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
    }

    /* ---------- 반짝이 그리기 ---------- */
    let fxDrawn = false; // 지난 장면에 반짝이를 그렸나 (아무것도 없으면 매 장면 지우지 않음)
    ctx.fxLoop = (dt) => {
      if (!parts.length && !fxDrawn) return;
      fg.clearRect(0, 0, W, H);
      fxDrawn = parts.length > 0;
      if (!parts.length) return;
      const next = [];
      for (const p of parts) {
        p.life -= dt * 1.4;
        if (p.life <= 0) continue;
        p.vy += 220 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        fg.globalAlpha = Math.min(1, p.life);
        fg.fillStyle = p.c;
        if (p.im) {
          const z = p.s * 5;
          fg.save();
          fg.translate(p.x, p.y);
          fg.rotate(p.a + p.life * 5);
          fg.drawImage(p.im, -z / 2, -z / 2, z, z);
          fg.restore();
        } else if (p.star) {
          fg.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 ? p.s * 0.4 : p.s * 1.3,
              an = (k * Math.PI) / 4 + p.life * 3;
            fg.lineTo(p.x + Math.cos(an) * rad, p.y + Math.sin(an) * rad);
          }
          fg.fill();
        } else {
          fg.beginPath();
          fg.arc(p.x, p.y, p.s * 0.8, 0, 6.28);
          fg.fill();
          fg.fillStyle = "rgba(60,35,15,.16)"; // 부스러기 아래쪽 그늘
          fg.beginPath();
          fg.arc(p.x, p.y, p.s * 0.8, 0.1, 2.4);
          fg.fill();
        }
        next.push(p);
      }
      fg.globalAlpha = 1;
      parts = next.length > 500 ? next.slice(-500) : next;
    };
    ctx.newRound = newRound;
    // 나머지 덮개·친구 그림은 첫 판이 시작된 뒤 천천히 (판이 바뀔 때 기다리지 않게)
    ctx.wpWarm = async () => {
      const list = ["leaf0", "leaf1", "leaf2", "leaf3", "shell", "flake", "paw"].concat(...THEMES.map((t) => [t.id, t.scene]), FRIENDS.map((f) => f[2]));
      for (const n of list) {
        if (!ctx._active) return;
        await load(n);
      }
    };
    ctx.isLoaded = () => loaded;
    // 화면 크기 변화: 회전·크게 바뀜이면 새 판, 조금(주소창·내비게이션 바)이면 닦던 덮개를 그대로 옮겨 이어 하기
    function onResize() {
      if (!ctx._active || done) return;
      const oW = W,
        oH = H,
        oD = D;
      const r = { width: board.offsetWidth, height: board.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      if (Math.abs(r.width - oW) < 1 && Math.abs(r.height - oH) < 1) return;
      const flip = oW >= oH !== r.width >= r.height;
      const big = !oW || !oH || Math.abs(r.width - oW) / oW > 0.2 || Math.abs(r.height - oH) / oH > 0.2;
      const nd = Math.min(window.devicePixelRatio || 1, 2);
      // 숨은 친구가 화면 밖으로 잘리면 끝까지 닦을 수 없으니 새 판
      const cx = parseFloat(charEl.style.left) || 0,
        cy = parseFloat(charEl.style.top) || 0,
        cs = parseFloat(charEl.style.width) || 0;
      const cut = cx + cs > r.width || cy + cs > r.height || tgs.length > 1; // 두 친구 판은 그냥 새 판
      if (flip || big || cut || nd !== oD || !samples.length) return newRound(cur && cur.photo ? { photo: cur.photo } : cur);
      const keep = document.createElement("canvas");
      keep.width = cover.width;
      keep.height = cover.height;
      keep.getContext("2d").drawImage(cover, 0, 0);
      fit();
      // 새로 생긴 가장자리는 새 덮개로, 원래 자리는 닦은 그대로
      cg.globalCompositeOperation = "source-over";
      drawCover(theme, cg, W, H, Math.random);
      cg.clearRect(0, 0, oW, oH);
      cg.setTransform(1, 0, 0, 1, 0, 0);
      cg.drawImage(keep, 0, 0);
      cg.setTransform(D, 0, 0, D, 0, 0);
    }
    addEventListener("resize", () => {
      if (ctx._active && !done) requestAnimationFrame(onResize);
    });
  },
  start(ctx) {
    ctx.round = 0;
    const go = () => {
      if (!ctx._active) return;
      ctx.newRound();
      ctx.after(1500, ctx.wpWarm);
      ctx.loop((dt) => {
        ctx.fxLoop(dt);
      });
    };
    // 사진 목록을 먼저 읽고(옛 저장 옮기기 포함) 시작
    ctx.loadPhotos().then(() => requestAnimationFrame(go));
  },
});

;

/* ==== js/games/make/zoo-clay.js ==== */
/* =====================================================================
   🐾 Clay 2.0 — 색칠 공방의 옆모습 도안 동물(SVG)을 '통통한 점토 조각' 3D 로 (시험판 lab/zoo 를 앱용으로 옮김)
   - 저장된 그림(item.svg + item.paint 크레파스)을 그대로 읽어 부위 조각으로 나누고(parseArt),
     조각마다 도안 모양을 얕게 돌출 + 둥근 모서리, 앞뒷면에 아이 그림을 그대로 붙임
   - 가짜 볼록 노멀맵·접합부 그림자(bakeClay2) → 평평한 판이지만 점토 인형처럼 빛을 받음
   - 관절 묶음(RIG)으로 다리·꼬리·머리·날개를 움직임(pose). 11종 모두 정의
   - THREE 는 zoo3d.js 가 불러온 것을 KP.CLAY2.use(THREE) 로 받음
===================================================================== */
"use strict";
(function () {
  let THREE = null;
  const INK = "#3b3355";
  const U = 0.01; // 도안 1단위 → 세상 단위

  /* ---------- 관절(뼈대) 정의: 도안 좌표 (zoo.js 의 도안과 같은 좌표, viewBox 0 0 200 170, 오른쪽을 봄) ----------
     group: 부위 → 관절 묶음. pivot: 회전 중심. thick: 두께(도안 단위). z: "back" = 몸통 뒤쪽(먼 다리), "mid" = 몸통 가운데(꼬리)
     size: 크기 배율. fly: 하늘(새·나비), swim: 연못(물고기), hop: 깡충(토끼), slow: 느림(거북이) */
  const RIG = {
    dog: {
      size: 1.0,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [53, 85], z: "mid" },
        head: { parent: "body", pivot: [134, 88] },
        ear: { parent: "head", pivot: [136, 58] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ tail: "tail", head: "head", muzzle: "head", ear: "ear" })[p] || "body",
      thick: { body: 22, head: 20, muzzle: 8, ear: 6, tail: 8, spot: 3, leg: 11 },
    },
    elephant: {
      size: 1.3,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [35, 93], z: "mid" },
        head: { parent: "body", pivot: [124, 92] },
        trunk: { parent: "head", pivot: [164, 90] },
        ear: { parent: "head", pivot: [149, 76], flap: true },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ head: "head", tusk: "head", trunk: "trunk", ear: "ear" })[p] || "body",
      decorGroup: (cx) => (cx < 50 ? "tail" : null),
      thick: { body: 26, head: 22, trunk: 11, ear: 5, tusk: 6, leg: 13 },
    },
    butterfly: {
      size: 0.72,
      fly: true,
      groups: {
        body: { parent: null },
        wingL: { parent: "body", pivot: [100, 92] },
        wingR: { parent: "body", pivot: [100, 92] },
      },
      groupOf: (p, cls) => (cls.includes("wingL") ? "wingL" : cls.includes("wingR") ? "wingR" : "body"),
      thick: { wing1: 3.5, wing2: 3.5, spot: 1.6, body: 12 },
    },
    dino: {
      size: 1.15,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [58, 94], z: "mid" },
        head: { parent: "body", pivot: [138, 88] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ tail: "tail", neck: "head", head: "head" })[p] || "body",
      thick: { body: 24, belly: 4, spike: 6, neck: 14, head: 18, tail: 10, leg: 12 },
    },
    lion: {
      size: 1.1,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [46, 92], z: "mid" },
        head: { parent: "body", pivot: [128, 92] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ tuft: "tail", mane: "head", ear: "head", head: "head", muzzle: "head" })[p] || "body",
      decorGroup: (cx) => (cx < 50 ? "tail" : null),
      thick: { body: 22, mane: 10, ear: 6, head: 18, muzzle: 8, tuft: 8, leg: 11 },
    },
    rabbit: {
      size: 0.95,
      hop: true,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [62, 104], z: "mid" },
        head: { parent: "body", pivot: [130, 100] },
        l3: { parent: "body", leg: 3 },
      },
      groupOf: (p) => ({ tail: "tail", head: "head", ear: "head", inner: "head" })[p] || "body",
      thick: { body: 24, foot: 10, tail: 10, leg: 10, ear: 6, inner: 2, head: 20 },
    },
    bear: {
      size: 1.1,
      groups: {
        body: { parent: null },
        head: { parent: "body", pivot: [130, 94] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ head: "head", ear: "head", inner: "head", muzzle: "head" })[p] || "body",
      thick: { body: 24, belly: 4, ear: 6, inner: 2, head: 20, muzzle: 8, leg: 12 },
    },
    pig: {
      size: 1.1,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [44, 90], z: "mid" },
        head: { parent: "body", pivot: [134, 100] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ head: "head", ear: "head", snout: "head" })[p] || "body",
      decorGroup: (cx) => (cx < 50 ? "tail" : null),
      thick: { body: 26, spot: 3, ear: 6, head: 20, snout: 9, leg: 11 },
    },
    fish: {
      size: 0.75,
      swim: true,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [54, 85], z: "mid" },
      },
      groupOf: (p) => (p === "tail" ? "tail" : "body"),
      thick: { body: 18, stripe: 2, fin: 4, tail: 4 },
    },
    bird: {
      size: 0.8,
      fly: true,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [62, 94], z: "mid" },
        head: { parent: "body", pivot: [124, 80] },
        wing: { parent: "body", pivot: [78, 86] },
      },
      groupOf: (p, cls) => (cls.includes("wing") ? "wing" : ({ head: "head", beak: "head", tail: "tail" })[p] || "body"),
      thick: { body: 20, belly: 4, head: 16, beak: 6, wing: 5, tail: 4 },
    },
    turtle: {
      size: 1.0,
      slow: true,
      groups: {
        body: { parent: null },
        tail: { parent: "body", pivot: [48, 108], z: "mid" },
        head: { parent: "body", pivot: [160, 100] },
        l1: { parent: "body", leg: 1 }, l2: { parent: "body", leg: 2, z: "back" },
        l3: { parent: "body", leg: 3 }, l4: { parent: "body", leg: 4, z: "back" },
      },
      groupOf: (p) => ({ head: "head", tail: "tail" })[p] || "body",
      thick: { shell: 26, plate: 3, rim: 9, head: 14, tail: 6, leg: 10 },
    },
  };

  /* ---- lab/zoo/art.js: 저장 그림 SVG → 부위 조각 + 그림판(atlas) ---- */
  /* ---------- 작은 수학: 2D 아핀 [a,b,c,d,e,f] (x' = a x + c y + e, y' = b x + d y + f) ---------- */
  const I6 = [1, 0, 0, 1, 0, 0];
  const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
  ];
  const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  function parseTransform(s) {
    let M = I6;
    if (!s) return M;
    const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
    let m;
    while ((m = re.exec(s))) {
      const v = m[2].trim().split(/[\s,]+/).map(Number);
      let T = I6;
      if (m[1] === "matrix" && v.length === 6) T = v;
      else if (m[1] === "translate") T = [1, 0, 0, 1, v[0] || 0, v[1] || 0];
      else if (m[1] === "scale") T = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0];
      else if (m[1] === "rotate") {
        const a = ((v[0] || 0) * Math.PI) / 180, c = Math.cos(a), s2 = Math.sin(a);
        T = [c, s2, -s2, c, 0, 0];
        if (v.length >= 3) T = mul(mul([1, 0, 0, 1, v[1], v[2]], T), [1, 0, 0, 1, -v[1], -v[2]]);
      } else if (m[1] === "skewX") T = [1, 0, Math.tan(((v[0] || 0) * Math.PI) / 180), 1, 0, 0];
      else if (m[1] === "skewY") T = [1, Math.tan(((v[0] || 0) * Math.PI) / 180), 0, 1, 0, 0];
      if (T.every(Number.isFinite)) M = mul(M, T);
    }
    return M;
  }

  /* ---------- SVG 모양 → 점 목록 (입체 만들기·안쪽 판정용) ---------- */
  function ellipsePts(cx, cy, rx, ry) {
    const n = Math.max(24, Math.min(64, Math.round((Math.PI * (rx + ry)) / 3)));
    const o = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return o;
  }
  function rrectPts(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    const o = [], k = 6;
    const corner = (cx, cy, a0) => {
      for (let i = 0; i <= k; i++) {
        const a = a0 + (i / k) * (Math.PI / 2);
        o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    };
    if (r < 0.01) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    corner(x + w - r, y + r, -Math.PI / 2);
    corner(x + w - r, y + h - r, 0);
    corner(x + r, y + h - r, Math.PI / 2);
    corner(x + r, y + r, Math.PI);
    return o;
  }
  /** path d → 하위 경로별 점 목록 (M L H V Q T C S Z, 대소문자) */
  function pathPts(d) {
    const tok = String(d).match(/[MmLlHhVvQqTtCcSsZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
    const subs = [];
    let cur = null, x = 0, y = 0, sx = 0, sy = 0, cmd = "", i = 0, lcx = 0, lcy = 0, lq = null;
    const num = () => +tok[i++];
    const isNum = () => i < tok.length && !/^[A-Za-z]$/.test(tok[i]);
    const push = (px, py) => cur && cur.pts.push([px, py]);
    const quad = (x1, y1, x2, y2) => {
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, u = 1 - t;
        push(u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2);
      }
    };
    const cub = (x1, y1, x2, y2, x3, y3) => {
      for (let k = 1; k <= 10; k++) {
        const t = k / 10, u = 1 - t;
        push(u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
    };
    while (i < tok.length) {
      if (/^[A-Za-z]$/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === "Z") {
        if (cur) cur.closed = true;
        x = sx; y = sy;
        cmd = "";
        lq = null;
        continue;
      }
      if (!isNum()) { i++; continue; }
      if (C === "M") {
        x = ox + num(); y = oy + num();
        sx = x; sy = y;
        cur = { pts: [[x, y]], closed: false };
        subs.push(cur);
        cmd = rel ? "l" : "L";
        lq = null;
      } else if (C === "L") { x = ox + num(); y = oy + num(); push(x, y); lq = null; }
      else if (C === "H") { x = ox + num(); push(x, y); lq = null; }
      else if (C === "V") { y = oy + num(); push(x, y); lq = null; }
      else if (C === "Q") {
        const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num();
        quad(x1, y1, x2, y2); lq = [x1, y1]; x = x2; y = y2;
      } else if (C === "T") {
        const x1 = lq ? 2 * x - lq[0] : x, y1 = lq ? 2 * y - lq[1] : y, x2 = ox + num(), y2 = oy + num();
        quad(x1, y1, x2, y2); lq = [x1, y1]; x = x2; y = y2;
      } else if (C === "C") {
        const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num();
        cub(x1, y1, x2, y2, x3, y3); lcx = x2; lcy = y2; x = x3; y = y3; lq = null;
      } else if (C === "S") {
        const x1 = 2 * x - lcx, y1 = 2 * y - lcy, x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num();
        cub(x1, y1, x2, y2, x3, y3); lcx = x2; lcy = y2; x = x3; y = y3; lq = null;
      } else i++;
    }
    // 같은 점 반복 정리
    for (const s of subs) {
      const o = [];
      for (const p of s.pts) if (!o.length || Math.hypot(p[0] - o[o.length - 1][0], p[1] - o[o.length - 1][1]) > 0.05) o.push(p);
      if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.05) o.pop();
      s.pts = o;
    }
    return subs.filter((s) => s.pts.length >= 2);
  }
  const n = (el, a) => +el.getAttribute(a) || 0;
  function shapeGeo(el, tag) {
    if (tag === "ellipse") return { subs: [{ pts: ellipsePts(n(el, "cx"), n(el, "cy"), n(el, "rx"), n(el, "ry")), closed: true }] };
    if (tag === "circle") return { subs: [{ pts: ellipsePts(n(el, "cx"), n(el, "cy"), n(el, "r"), n(el, "r")), closed: true }] };
    if (tag === "rect") return { subs: [{ pts: rrectPts(n(el, "x"), n(el, "y"), n(el, "width"), n(el, "height"), n(el, "rx") || n(el, "ry")), closed: true }] };
    if (tag === "polygon" || tag === "polyline") {
      const v = String(el.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number);
      const pts = [];
      for (let i = 0; i + 1 < v.length; i += 2) if (Number.isFinite(v[i]) && Number.isFinite(v[i + 1])) pts.push([v[i], v[i + 1]]);
      return pts.length >= 2 ? { subs: [{ pts, closed: tag === "polygon" }] } : null;
    }
    if (tag === "line") return { subs: [{ pts: [[n(el, "x1"), n(el, "y1")], [n(el, "x2"), n(el, "y2")]], closed: false }] };
    if (tag === "path") {
      const subs = pathPts(el.getAttribute("d") || "");
      return subs.length ? { subs } : null;
    }
    return null;
  }
  /** 캔버스용 모양 (요소 자기 좌표) */
  function shapePath2D(sh) {
    const el = sh.el, t = sh.tag, p = new Path2D();
    if (t === "path") return new Path2D(el.getAttribute("d") || "");
    if (t === "ellipse") p.ellipse(n(el, "cx"), n(el, "cy"), Math.max(0, n(el, "rx")), Math.max(0, n(el, "ry")), 0, 0, Math.PI * 2);
    else if (t === "circle") p.arc(n(el, "cx"), n(el, "cy"), Math.max(0, n(el, "r")), 0, Math.PI * 2);
    else {
      for (const s of sh.subs) {
        s.pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
        if (s.closed) p.closePath();
      }
    }
    return p;
  }
  function inPoly(pts, x, y) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] + 1e-9) + a[0]) c = !c;
    }
    return c;
  }
  const bboxOf = (pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    return { x0, y0, x1, y1 };
  };
  const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const isInk = (c) => /^#3b3355$/i.test(String(c || "").trim());
  const isWhite = (c) => /^#(fff|ffffff)$/i.test(String(c || "").trim());

  /* ---------- 저장 그림 SVG → 부위 조각 ---------- */
  const SHAPES = new Set(["path", "ellipse", "circle", "rect", "polygon", "polyline", "line"]);
  function parseArt(svgStr, tid) {
    const rig = RIG[tid];
    if (!rig || typeof svgStr !== "string" || svgStr.length > 300000) return null;
    let doc;
    try {
      doc = new DOMParser().parseFromString(svgStr, "image/svg+xml"); // 읽기만 함 — 화면(문서)에 넣지 않음
    } catch (e) {
      return null;
    }
    const root = doc && doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) return null;
    // 무늬 정의 (id: uid-종류(-색))
    const defs = {};
    for (const d of root.querySelectorAll("linearGradient,pattern")) {
      const id = d.getAttribute("id") || "";
      const m = /-(rainbow|glitter|dots|stripes)(?:-([0-9a-fA-F]{6}))?$/.exec(id);
      if (m) defs[id] = { kind: m[1], base: m[2] ? "#" + m[2] : "#ffffff" };
    }
    const shapes = [];
    let fbi = 0;
    const walk = (el, M, cls) => {
      for (const c of el.children) {
        const tag = c.nodeName.toLowerCase();
        if (tag === "defs" || tag === "clippath" || tag === "pattern" || tag === "lineargradient" || tag === "radialgradient" || tag === "image") continue;
        const k = c.getAttribute("class") || "";
        if (/\b(pp|ppo|zSh)\b/.test(k)) continue;
        const M2 = mul(M, parseTransform(c.getAttribute("transform")));
        const cls2 = cls.concat(k.split(/\s+/).filter(Boolean));
        if (tag === "g") {
          walk(c, M2, cls2);
          continue;
        }
        if (!SHAPES.has(tag)) continue;
        const geo = shapeGeo(c, tag);
        if (!geo) continue;
        const isFb = /\bfb\b/.test(k);
        const sh = {
          el: c, tag, M: M2, cls: cls2, isFb, p: c.getAttribute("data-p") || "", fb: isFb ? fbi++ : -1, subs: geo.subs,
          fill: c.getAttribute("fill"), stroke: c.getAttribute("stroke"), sw: c.hasAttribute("stroke-width") ? +c.getAttribute("stroke-width") || 0 : 1,
          op: c.hasAttribute("opacity") ? +c.getAttribute("opacity") : 1, cap: c.getAttribute("stroke-linecap") || "butt", join: c.getAttribute("stroke-linejoin") || "miter",
        };
        if (sh.fill == null) sh.fill = "#000";
        if (!sh.stroke || sh.stroke === "none") sh.sw = 0;
        sh.path = shapePath2D(sh);
        sh.rsubs = sh.subs.map((s) => ({ pts: s.pts.map((q) => ap(sh.M, q[0], q[1])), closed: s.closed }));
        sh.rpts = sh.rsubs.reduce((a, s) => (s.pts.length > a.length ? s.pts : a), []); // 가장 큰 하위 경로
        const all = sh.rsubs.flatMap((s) => s.pts);
        const bb = bboxOf(all);
        const pad = sh.sw / 2;
        sh.bb = { x0: bb.x0 - pad, y0: bb.y0 - pad, x1: bb.x1 + pad, y1: bb.y1 + pad };
        sh.lbb = bboxOf(sh.subs.flatMap((s) => s.pts)); // 자기 좌표 테두리 상자 (무지개 무늬용)
        sh.cx = (bb.x0 + bb.x1) / 2;
        sh.cy = (bb.y0 + bb.y1) / 2;
        shapes.push(sh);
      }
    };
    walk(root, I6, []);
    if (!shapes.some((s) => s.isFb)) return null;

    // 부위 조각
    const pieces = [];
    const parts = [];
    for (let i = 0; i < shapes.length; i++) {
      const sh = shapes[i];
      if (sh.isFb) {
        const g = rig.groupOf(sh.p, sh.cls);
        const legc = sh.cls.find((c) => /^l[1-4]$/.test(c));
        const pc = { kind: "part", shs: [sh], sh, group: sh.p === "leg" && legc ? legc : g, baked: [], bb: sh.bb, p: sh.p, order: pieces.length };
        pieces.push(pc);
        parts.push(pc);
        continue;
      }
      // 장식 (눈·코·볼·선)
      const host = [...parts].reverse().find((pc) => sh.rpts.length > 2 && inPoly(pc.sh.rpts, sh.cx, sh.cy)) || null;
      const isEye = sh.tag === "circle" && isInk(sh.fill) && n(sh.el, "r") >= 1.8 && n(sh.el, "r") <= 7 && host && /head|body/.test(host.p);
      if (isEye) {
        const nx = shapes[i + 1];
        const shs = [sh];
        if (nx && !nx.isFb && nx.tag === "circle" && isWhite(nx.fill) && Math.hypot(nx.cx - sh.cx, nx.cy - sh.cy) < n(sh.el, "r")) {
          shs.push(nx);
          i++;
        }
        pieces.push({ kind: "eye", shs, sh, group: host.group, bb: sh.bb, p: "eye", host, order: pieces.length, cx: sh.cx, cy: sh.cy });
        continue;
      }
      if (host) {
        for (const pc of parts) if (pc.group === host.group && overlap(pc.bb, sh.bb)) pc.baked.push(sh);
        continue;
      }
      // 어느 부위에도 안 들어가는 장식 → 따로 조각 (선은 끈, 면은 작은 조각)
      let near = null, best = Infinity;
      for (const pc of parts) {
        const dx = Math.max(pc.bb.x0 - sh.cx, 0, sh.cx - pc.bb.x1), dy = Math.max(pc.bb.y0 - sh.cy, 0, sh.cy - pc.bb.y1);
        const dd = dx * dx + dy * dy;
        if (dd < best) {
          best = dd;
          near = pc;
        }
      }
      const group = (rig.decorGroup && rig.decorGroup(sh.cx, sh.cy)) || (near ? near.group : "body");
      const stroke = !sh.fill || sh.fill === "none";
      pieces.push({ kind: stroke ? "tube" : "mini", shs: [sh], sh, group, bb: sh.bb, p: "decor", order: pieces.length });
    }

    // 관절 중심
    const groups = {};
    for (const [name, g] of Object.entries(rig.groups)) {
      groups[name] = { name, parent: g.parent, z: g.z || null, flap: !!g.flap, pivot: g.pivot ? g.pivot.slice() : null, leg: g.leg || 0 };
    }
    for (const pc of pieces) if (!groups[pc.group]) pc.group = "body";
    for (const g of Object.values(groups)) {
      if (g.leg) {
        const pc = pieces.find((q) => q.group === g.name && q.kind === "part");
        if (pc) {
          const b = pc.sh.lbb;
          g.pivot = ap(pc.sh.M, (b.x0 + b.x1) / 2, b.y0 + Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.42);
        }
      }
    }
    // 발 위치(몸 전체의 기준점)
    const all = pieces.map((p) => p.bb);
    const ab = { x0: Math.min(...all.map((b) => b.x0)), y0: Math.min(...all.map((b) => b.y0)), x1: Math.max(...all.map((b) => b.x1)), y1: Math.max(...all.map((b) => b.y1)) };
    const bodyPc = pieces.find((p) => p.p === "body") || pieces[0];
    let foot;
    if (rig.fly || rig.swim) foot = [(bodyPc.bb.x0 + bodyPc.bb.x1) / 2, (bodyPc.bb.y0 + bodyPc.bb.y1) / 2];
    else {
      const legs = pieces.filter((p) => /^l[1-4]$/.test(p.group));
      foot = [(bodyPc.bb.x0 + bodyPc.bb.x1) / 2, legs.length ? Math.max(...legs.map((p) => p.bb.y1)) - 2 : ab.y1];
    }
    groups.body.pivot = foot.slice();
    for (const g of Object.values(groups)) if (!g.pivot) g.pivot = foot.slice();
    return { tid, rig, pieces, groups, foot, bbox: ab, defs };
  }

  /* ---------- 캔버스에 부위 그리기 (2D 도안과 같은 모양·순서) ---------- */
  const RAINBOW = ["#ff5b6e", "#ffa14a", "#ffe14d", "#4fd37b", "#3fb0ff", "#9a6bff"];
  const tileCache = new Map();
  function tile(kind, base) {
    const key = kind + base;
    if (tileCache.has(key)) return tileCache.get(key);
    const R = 64, c = document.createElement("canvas");
    c.width = c.height = R;
    const g = c.getContext("2d");
    if (kind === "glitter") {
      const k = R / 18;
      g.fillStyle = "#ffd66b";
      g.fillRect(0, 0, R, R);
      [["#fff", 4, 4, 2], ["#ff8ad8", 13, 9, 1.5], ["#8ad1ff", 7, 14, 1.6]].forEach(([col, x, y, r]) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x * k, y * k, r * k, 0, 7);
        g.fill();
      });
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(14 * k, 2 * k); g.lineTo(15 * k, 4 * k); g.lineTo(17 * k, 5 * k); g.lineTo(15 * k, 6 * k); g.lineTo(14 * k, 8 * k);
      g.lineTo(13 * k, 6 * k); g.lineTo(11 * k, 5 * k); g.lineTo(13 * k, 4 * k);
      g.fill();
    } else if (kind === "dots") {
      const k = R / 16;
      g.fillStyle = base;
      g.fillRect(0, 0, R, R);
      g.fillStyle = "rgba(255,255,255,.85)";
      g.beginPath();
      g.arc(8 * k, 8 * k, 3.6 * k, 0, 7);
      g.fill();
    } else {
      const k = R / 14;
      g.fillStyle = base;
      g.fillRect(0, 0, R, R);
      g.fillStyle = "rgba(255,255,255,.55)";
      g.fillRect(0, 0, 6 * k, R);
    }
    tileCache.set(key, c);
    return c;
  }
  function fillStyle(g, sh, defs) {
    const f = String(sh.fill || "").trim();
    const m = /^url\(#([^)]+)\)$/.exec(f);
    if (!m) return f === "none" ? null : f;
    const d = defs[m[1]];
    if (!d) return "#cccccc";
    if (d.kind === "rainbow") {
      const b = sh.lbb, gr = g.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
      RAINBOW.forEach((c, i) => gr.addColorStop(i / (RAINBOW.length - 1), c));
      return gr;
    }
    const t = tile(d.kind, d.base), pat = g.createPattern(t, "repeat");
    const size = d.kind === "glitter" ? 18 : d.kind === "dots" ? 16 : 14;
    let M = new DOMMatrix().scale(size / 64, size / 64);
    if (d.kind === "stripes") M = new DOMMatrix().rotate(45).scale(size / 64, size / 64);
    if (pat.setTransform) pat.setTransform(M);
    return pat;
  }
  /** 대표색 (옆면 점토색) — 단색은 그대로, 무늬는 바탕색 */
  function baseColor(sh, defs) {
    const f = String(sh.fill || "").trim();
    const m = /^url\(#([^)]+)\)$/.exec(f);
    if (!m) return /^#[0-9a-f]{3,6}$/i.test(f) ? f : "#cccccc";
    const d = defs[m[1]];
    return !d ? "#cccccc" : d.kind === "rainbow" ? "#ffa14a" : d.kind === "glitter" ? "#ffd66b" : d.base;
  }
  function withM(g, M) {
    g.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
  }
  function drawShape(g, sh, defs, doFill, doStroke, soft) {
    g.save();
    withM(g, sh.M);
    if (sh.op < 1) g.globalAlpha *= sh.op;
    if (doFill) {
      const fs = fillStyle(g, sh, defs);
      if (fs) {
        g.fillStyle = fs;
        g.fill(sh.path);
      }
    }
    if (doStroke && sh.sw > 0) {
      g.strokeStyle = soft ? soft.col : sh.stroke;
      g.lineWidth = soft ? sh.sw * soft.w : sh.sw;
      g.lineCap = sh.cap;
      g.lineJoin = sh.join;
      g.stroke(sh.path);
    }
    g.restore();
  }
  /** 조각 하나를 그림 (도안 좌표계 — 호출하는 쪽이 도안→픽셀 변환을 걸어 둠)
   *  layer: "all" | "fill" (대표색 계산용: 색+크레파스만)
   *  soft: {w, col} — Clay 2.0: 도안 테두리(안내선)만 얇고 부드러운 색으로 (아이 크레파스·눈·입은 그대로) */
  function drawPiece(g, pc, art, layer = "all", soft = null) {
    const defs = art.model.defs;
    if (pc.kind === "part") {
      const sh = pc.sh;
      if (layer !== "crayon") drawShape(g, sh, defs, true, false);
      if (layer === "fill") return;
      const im = art.imgs[sh.fb];
      const pp = art.paint[sh.fb];
      if (im && pp) {
        g.save();
        withM(g, sh.M);
        g.clip(sh.path);
        g.drawImage(im, pp.x, pp.y, pp.w, pp.h);
        g.restore();
      }
      if (layer === "crayon") return;
      drawShape(g, sh, defs, false, true, soft);
      if (pc.baked.length) {
        g.save();
        const T = g.getTransform();
        withM(g, sh.M);
        g.clip(sh.path);
        g.setTransform(T);
        for (const d of pc.baked) drawShape(g, d, defs, true, true);
        g.restore();
      }
      return;
    }
    for (const sh of pc.shs) drawShape(g, sh, defs, true, true);
  }

  /* ---------- 그림판(atlas): 조각마다 칸 하나, 한 장 512px 이하 ---------- */
  const ATLAS_MAX = 512;
  const PADU = 6; // 칸 둘레 여유 (도안 단위: 테두리 반 + 둥근 모서리)
  function packAtlas(pieces, scale) {
    const W = ATLAS_MAX;
    let x = 12, y = 2, rowH = 10; // 왼쪽 위 8×8 은 흰 칸(옆면용)
    const out = [];
    const order = pieces.map((p, i) => i).sort((a, b) => pieces[b].bb.y1 - pieces[b].bb.y0 - (pieces[a].bb.y1 - pieces[a].bb.y0));
    for (const i of order) {
      const b = pieces[i].bb;
      const w = Math.ceil((b.x1 - b.x0 + PADU * 2) * scale) + 2, h = Math.ceil((b.y1 - b.y0 + PADU * 2) * scale) + 2;
      if (w > W - 4) return null;
      if (x + w > W - 2) {
        x = 2;
        y += rowH + 2;
        rowH = 0;
      }
      out[i] = { x: x + 1, y: y + 1, w: w - 2, h: h - 2, ox: b.x0 - PADU, oy: b.y0 - PADU, s: scale };
      x += w;
      rowH = Math.max(rowH, h);
    }
    const H = y + rowH + 2;
    return H <= ATLAS_MAX ? { regs: out, H: Math.ceil(H / 4) * 4 } : null;
  }
  const loadImg = (src) =>
    new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  const SAFE_IMG = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
  function cleanPaint(pt) {
    const out = {};
    if (!pt || typeof pt !== "object") return out;
    for (const [k, v] of Object.entries(pt)) {
      if (!/^\d{1,3}$/.test(k) || !v || typeof v !== "object") continue;
      if (typeof v.src !== "string" || !SAFE_IMG.test(v.src) || v.src.length > 2e6) continue;
      const nums = ["x", "y", "w", "h"].map((q) => +v[q]);
      if (!nums.every(Number.isFinite) || nums[2] <= 0 || nums[3] <= 0 || nums[2] > 400 || nums[3] > 400) continue;
      out[k] = { x: nums[0], y: nums[1], w: nums[2], h: nums[3], src: v.src };
    }
    return out;
  }
  function shadeRegion(g, r, pc) {
    // 2.5D 용 입체 음영 (앱 2D 동물원의 zShG/zShB 와 같은 값) — 그려진 곳에만
    const back = /^l[24]$/.test(pc.group);
    const b = pc.bb, s = r.s;
    const x0 = r.x + (b.x0 - r.ox) * s, y0 = r.y + (b.y0 - r.oy) * s, w = (b.x1 - b.x0) * s, h = (b.y1 - b.y0) * s;
    const R = Math.max(w, h) * 0.78;
    const gr = g.createRadialGradient(x0 + w * 0.3, y0 + h * 0.2, 0, x0 + w * 0.38, y0 + h * 0.3, R);
    if (back) {
      gr.addColorStop(0, "rgba(255,255,255,.25)");
      gr.addColorStop(0.3, "rgba(26,16,64,.14)");
      gr.addColorStop(1, "rgba(26,16,64,.42)");
    } else {
      gr.addColorStop(0, "rgba(255,255,255,.55)");
      gr.addColorStop(0.22, "rgba(255,255,255,.16)");
      gr.addColorStop(0.5, "rgba(26,16,64,0)");
      gr.addColorStop(0.82, "rgba(26,16,64,.16)");
      gr.addColorStop(1, "rgba(26,16,64,.32)");
    }
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = gr;
    g.fillRect(r.x, r.y, r.w, r.h);
    g.restore();
  }
  /** 조각을 20px 로 작게 그려 평균색 + 덮인 정도 */
  function avgOf(gt, pc, art, layer) {
    const b = pc.bb, s = 20 / Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
    gt.setTransform(1, 0, 0, 1, 0, 0);
    gt.clearRect(0, 0, 20, 20);
    gt.setTransform(s, 0, 0, s, -b.x0 * s, -b.y0 * s);
    drawPiece(gt, pc, art, layer);
    try {
      const d = gt.getImageData(0, 0, 20, 20).data;
      let R = 0, G = 0, B = 0, A = 0;
      for (let k = 0; k < d.length; k += 4) {
        const a = d[k + 3] / 255;
        R += d[k] * a; G += d[k + 1] * a; B += d[k + 2] * a; A += a;
      }
      if (A < 0.5) return null;
      return { col: "#" + [R, G, B].map((v) => Math.round(v / A).toString(16).padStart(2, "0")).join(""), cover: A };
    } catch (e) {
      return null;
    }
  }
  let artSeq = 0;
  /** 그림 한 장 준비: {id, tid, svg, paint, label, from} → art */
  async function buildArt(src) {
    const model = parseArt(src.svg, src.tid);
    if (!model) return null;
    const paint = cleanPaint(src.paint);
    const imgs = {};
    await Promise.all(Object.entries(paint).map(async ([k, v]) => (imgs[k] = await loadImg(v.src))));
    const art = { key: "a" + ++artSeq, id: src.id, tid: src.tid, label: src.label || "", from: src.from, model, paint, imgs };
    let pack = null;
    for (const s of [4, 3.5, 3, 2.6, 2.2, 1.8, 1.4, 1]) if ((pack = packAtlas(model.pieces, s))) break;
    if (!pack) return null;
    art.regs = pack.regs;
    art.AW = ATLAS_MAX;
    art.AH = pack.H;
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = art.AW;
      c.height = art.AH;
      return c;
    };
    const cC = mk(), cF = mk(); // cC: 점토 3D 앞면(배경은 테두리색) / cF: 2.5D(투명 배경 + 음영)
    const gC = cC.getContext("2d"), gF = cF.getContext("2d");
    gC.fillStyle = "#fff";
    gC.fillRect(0, 0, 10, 10);
    const tmp = document.createElement("canvas");
    tmp.width = tmp.height = 20;
    const gt = tmp.getContext("2d", { willReadFrequently: true });
    model.pieces.forEach((pc, i) => {
      const r = art.regs[i];
      gC.fillStyle = INK;
      gC.fillRect(r.x, r.y, r.w, r.h);
      for (const [g, isF] of [[gC, false], [gF, true]]) {
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        g.setTransform(r.s, 0, 0, r.s, r.x - r.ox * r.s, r.y - r.oy * r.s);
        drawPiece(g, pc, art);
        g.restore();
        if (isF && (pc.kind === "part" || pc.kind === "mini")) shadeRegion(g, r, pc);
      }
      // 대표색(옆면): 칠한 색(무늬는 평균). 색을 안 칠하고(흰색) 크레파스로 많이 칠했으면 크레파스 평균
      let col = INK;
      if (pc.kind === "part" || pc.kind === "mini") {
        const fillAvg = avgOf(gt, pc, art, "fill"), cr = pc.kind === "part" ? avgOf(gt, pc, art, "crayon") : null;
        col = (fillAvg && fillAvg.col) || baseColor(pc.sh, model.defs);
        const area = fillAvg ? fillAvg.cover : 1;
        if (cr && isWhite(baseColor(pc.sh, model.defs)) && cr.cover > area * 0.3) col = cr.col;
      }
      pc.side = col;
    });
    art.atlasC = cC;
    art.atlasF = cF;
    return art;
  }
  /** 그림 한 장 작은 미리보기 (그림 고르기 칸) */
  function thumb(art, size = 96) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const s = size / 200;
    g.setTransform(s, 0, 0, s, 0, (size - 170 * s) / 2);
    for (const pc of art.model.pieces) drawPiece(g, pc, art);
    return c;
  }
  /* ---- lab/zoo/clay2.js: Clay 2.0 굽기(볼록 노멀맵·접합부 그림자) ---- */
  const hexRgb = (h) => {
    const s = String(h || "#cccccc").replace("#", "");
    const v = s.length === 3 ? s.split("").map((c) => parseInt(c + c, 16)) : [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
    return v.map((x) => (Number.isFinite(x) ? x : 204));
  };
  const rgbHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mixHex = (a, b, t) => {
    const A = hexRgb(a), B = hexRgb(b);
    return rgbHex(A.map((v, i) => v + (B[i] - v) * t));
  };

  /** 부위 하나의 입체 치수 (geometry 와 굽기가 같은 값을 써야 함)
   *  bs: 둥근 모서리가 바깥으로 나오는 폭, bt: 앞뒤 둥근 두께, off: 앞면 = 모양 + off (테두리 바깥 일부를 둥근 모서리가 덮음) */
  function bevel2(pc) {
    const bw = pc.bb.x1 - pc.bb.x0, bh = pc.bb.y1 - pc.bb.y0, md = Math.min(bw, bh);
    const bs = Math.max(0.4, Math.min(3.4, md * 0.17));
    const half = (pc.sh.sw || 0) / 2;
    const shrink = Math.max(0, Math.min(bs * 0.5, 1.2, half - 0.3));
    return { bs, off: Math.max(0, half - shrink), bt: Math.min(pc.th * 0.44, 5.5) };
  }
  const EDGE_TILT = 0.85; // 볼록 면 가장자리 기울기(라디안, ≈49°) — 둥근 모서리 노멀이 여기서 이어짐

  /* ---------- 작은 도우미 ---------- */
  function cv(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    return c;
  }
  /** 조각 모양(채움 + 앞면 테두리 폭)을 그리기 — 변환은 호출하는 쪽 */
  function shapeMask(g, pc, strokeW) {
    const sh = pc.sh;
    g.save();
    g.transform(sh.M[0], sh.M[1], sh.M[2], sh.M[3], sh.M[4], sh.M[5]);
    g.fill(sh.path);
    if (strokeW > 0.05) {
      g.lineWidth = strokeW;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.stroke(sh.path);
    }
    g.restore();
  }
  function boxBlur(a, w, h, r, passes) {
    if (r < 1) return a;
    let src = a, tmp = new Float32Array(a.length);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < h; y++) {
        let acc = 0;
        const row = y * w;
        for (let x = -r; x <= r; x++) acc += src[row + Math.max(0, Math.min(w - 1, x))];
        for (let x = 0; x < w; x++) {
          tmp[row + x] = acc / (2 * r + 1);
          acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
        }
      }
      const out = new Float32Array(a.length);
      for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[Math.max(0, Math.min(h - 1, y)) * w + x];
        for (let y = 0; y < h; y++) {
          out[y * w + x] = acc / (2 * r + 1);
          acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
      }
      src = out;
    }
    return src;
  }
  const bil = (A, w, h, x, y) => {
    x = Math.max(0, Math.min(w - 1.001, x));
    y = Math.max(0, Math.min(h - 1.001, y));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
    return (A[i] * (1 - fx) + A[i + 1] * fx) * (1 - fy) + (A[i + w] * (1 - fx) + A[i + w + 1] * fx) * fy;
  };

  /* 점토 결: 64×64 이어지는 부드러운 잡음 높이 (한 번만) */
  let grainH = null;
  function grainField() {
    if (grainH) return grainH;
    const N = 64, small = 16, s = new Float32Array(small * small);
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < s.length; i++) s[i] = rnd();
    const h = new Float32Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const fx = (x / N) * small, fy = (y / N) * small, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const at = (i, j) => s[((j + small) % small) * small + ((i + small) % small)];
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        h[y * N + x] = (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy;
      }
    // 잔 결 섞기
    for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.8 + rnd() * 0.2;
    grainH = { h: boxBlur(h, N, N, 1, 1), N };
    return grainH;
  }

  /**
   * 그림 한 장 굽기. layout()(앞뒤 깊이·두께) 다음에 불러야 함.
   * @returns {{colorC: HTMLCanvasElement, normalC: HTMLCanvasElement, ms: number}}
   */
  function bakeClay2(art, opt = {}) {
    const t0 = performance.now();
    const AW = art.AW, AH = art.AH, pcs = art.model.pieces;
    const grain = opt.grain == null ? 1 : opt.grain;
    const bulge = opt.bulge || 0.85; // 1 = 반구, 작을수록 납작
    const maxXY = Math.sin(EDGE_TILT);
    const colorC = cv(AW, AH), g = colorC.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 10, 10);
    const nimg = g.createImageData(AW, AH), nd = nimg.data;
    for (let i = 0; i < nd.length; i += 4) {
      nd[i] = 128; nd[i + 1] = 128; nd[i + 2] = 255; nd[i + 3] = 255;
    }
    const maskC = cv(AW, AH), gm = maskC.getContext("2d", { willReadFrequently: true });
    const CMAX = 52;
    const coarse = cv(CMAX + 2, CMAX + 2), gc = coarse.getContext("2d", { willReadFrequently: true });
    const GF = grainField();
    const gAmp = [0, 0.05, 0.1][grain] || 0;

    pcs.forEach((pc, i) => {
      const r = art.regs[i];
      if (!r) return;
      const side = pc.side || "#cccccc";
      // 1) 색: 바탕 = 부위색을 조금 어둡게 (테두리 바깥이 보여도 검은 띠가 아니게), 안내선 = 얇고 부드러운 색
      g.save();
      g.beginPath();
      g.rect(r.x, r.y, r.w, r.h);
      g.clip();
      g.fillStyle = pc.kind === "part" ? mixHex(side, INK, 0.28) : pc.kind === "tube" ? INK : side;
      g.fillRect(r.x, r.y, r.w, r.h);
      g.setTransform(r.s, 0, 0, r.s, r.x - r.ox * r.s, r.y - r.oy * r.s);
      drawPiece(g, pc, art, "all", pc.kind === "part" ? { w: 0.52, col: mixHex(INK, side, 0.36) } : null);
      g.restore();
      if (pc.kind !== "part" && pc.kind !== "mini") return;

      // 2) 작은 격자에서 모양·부풀린 높이·접합부 그림자
      const k = Math.min(1, CMAX / Math.max(r.w, r.h));
      const cw = Math.max(4, Math.ceil(r.w * k)), ch = Math.max(4, Math.ceil(r.h * k));
      const cs = r.s * k; // 도안 1단위 → 작은 격자 칸
      const off = pc.c2 ? pc.c2.off : (pc.sh.sw || 0) / 2;
      gc.setTransform(1, 0, 0, 1, 0, 0);
      gc.clearRect(0, 0, coarse.width, coarse.height);
      gc.setTransform(cs, 0, 0, cs, -r.ox * cs, -r.oy * cs);
      gc.fillStyle = gc.strokeStyle = "#000";
      shapeMask(gc, pc, off * 2);
      let d = gc.getImageData(0, 0, cw, ch).data;
      const M = new Uint8Array(cw * ch);
      for (let j = 0; j < cw * ch; j++) M[j] = d[j * 4 + 3] > 110 ? 1 : 0;
      for (let x = 0; x < cw; x++) M[x] = M[(ch - 1) * cw + x] = 0;
      for (let y = 0; y < ch; y++) M[y * cw] = M[y * cw + cw - 1] = 0;
      // 풍선 높이: ∇²φ = −1 (가장자리 0), 과완화 반복
      const phi = new Float32Array(cw * ch);
      const iters = 30 + 2 * Math.max(cw, ch), w = 1.88;
      for (let it = 0; it < iters; it++)
        for (let y = 1; y < ch - 1; y++)
          for (let x = 1; x < cw - 1; x++) {
            const j = y * cw + x;
            if (!M[j]) continue;
            const v = (phi[j - 1] + phi[j + 1] + phi[j - cw] + phi[j + cw] + 1) * 0.25;
            phi[j] += w * (v - phi[j]);
          }
      const hgt = new Float32Array(cw * ch);
      for (let j = 0; j < hgt.length; j++) hgt[j] = M[j] ? 2 * Math.sqrt(Math.max(0, phi[j])) * bulge : 0;
      // 기울기 → 노멀(xy). 바깥 칸은 안쪽 값으로 채워 경계를 부드럽게
      const NX = new Float32Array(cw * ch), NY = new Float32Array(cw * ch), has = new Uint8Array(cw * ch);
      for (let y = 1; y < ch - 1; y++)
        for (let x = 1; x < cw - 1; x++) {
          const j = y * cw + x;
          if (!M[j]) continue;
          const dx = (hgt[j + 1] - hgt[j - 1]) / 2, dy = (hgt[j + cw] - hgt[j - cw]) / 2;
          let nx = -dx, ny = dy; // y: 그림판 아래 = 화면 아래 → 위쪽(+v) 성분은 +dh/dy(아래)
          const l = Math.hypot(nx, ny, 1);
          nx /= l; ny /= l;
          const q = Math.hypot(nx, ny);
          if (q > maxXY) {
            nx *= maxXY / q;
            ny *= maxXY / q;
          }
          NX[j] = nx; NY[j] = ny; has[j] = 1;
        }
      for (let pass = 0; pass < 3; pass++) {
        const add = [];
        for (let y = 0; y < ch; y++)
          for (let x = 0; x < cw; x++) {
            const j = y * cw + x;
            if (has[j]) continue;
            let sx = 0, sy = 0, c = 0;
            for (const o of [-1, 1, -cw, cw]) {
              const q = j + o;
              if (q < 0 || q >= cw * ch || (o === -1 && x === 0) || (o === 1 && x === cw - 1)) continue;
              if (has[q]) {
                sx += NX[q]; sy += NY[q]; c++;
              }
            }
            if (c) add.push([j, sx / c, sy / c]);
          }
        for (const [j, a, b] of add) {
          NX[j] = a; NY[j] = b; has[j] = 1;
        }
      }
      // 접합부 그림자: 이 부위보다 앞에 있고 겹치는 부위들의 모양 (두께 비례 진하기)
      gc.setTransform(1, 0, 0, 1, 0, 0);
      gc.clearRect(0, 0, coarse.width, coarse.height);
      gc.setTransform(cs, 0, 0, cs, -r.ox * cs, -r.oy * cs);
      let anyOcc = false;
      for (const q of pcs) {
        if (q === pc || (q.kind !== "part" && q.kind !== "mini") || q.front <= pc.front + 0.2) continue;
        const b = q.bb, a = pc.bb;
        if (!(b.x0 < a.x1 + 4 && a.x0 < b.x1 + 4 && b.y0 < a.y1 + 4 && a.y0 < b.y1 + 4)) continue;
        gc.globalAlpha = Math.min(1, 0.25 + q.th / 14);
        shapeMask(gc, q, q.sh.sw || 0);
        anyOcc = true;
      }
      gc.globalAlpha = 1;
      let AO = null;
      if (anyOcc) {
        d = gc.getImageData(0, 0, cw, ch).data;
        const occ = new Float32Array(cw * ch);
        for (let j = 0; j < occ.length; j++) occ[j] = d[j * 4 + 3] / 255;
        AO = boxBlur(occ, cw, ch, Math.max(1, Math.round(6 * cs)), 3);
      }

      // 3) 그림판 해상도로: 앞면 모양 안에서만 노멀·그림자 적기
      gm.setTransform(1, 0, 0, 1, 0, 0);
      gm.clearRect(r.x, r.y, r.w, r.h);
      gm.save();
      gm.beginPath();
      gm.rect(r.x, r.y, r.w, r.h);
      gm.clip();
      gm.setTransform(r.s, 0, 0, r.s, r.x - r.ox * r.s, r.y - r.oy * r.s);
      gm.fillStyle = gm.strokeStyle = "#000";
      shapeMask(gm, pc, off * 2 + 1.5); // 조금 넉넉히 (가장자리 거르기 여유)
      gm.restore();
      const md = gm.getImageData(r.x, r.y, r.w, r.h).data;
      const cimg = g.getImageData(r.x, r.y, r.w, r.h), cd = cimg.data;
      for (let py = 0; py < r.h; py++)
        for (let px = 0; px < r.w; px++) {
          const li = (py * r.w + px) * 4;
          if (md[li + 3] < 8) continue;
          const fx = (px + 0.5) * k - 0.5, fy = (py + 0.5) * k - 0.5;
          let nx = bil(NX, cw, ch, fx, fy), ny = bil(NY, cw, ch, fx, fy);
          if (gAmp) {
            const gx = (r.x + px) * 0.5, gy = (r.y + py) * 0.5, N = GF.N;
            const x0 = ((gx | 0) % N + N) % N, y0 = ((gy | 0) % N + N) % N;
            const hx = GF.h[y0 * N + ((x0 + 1) % N)] - GF.h[y0 * N + ((x0 + N - 1) % N)];
            const hy = GF.h[((y0 + 1) % N) * N + x0] - GF.h[((y0 + N - 1) % N) * N + x0];
            nx -= hx * gAmp * 3;
            ny += hy * gAmp * 3;
          }
          const q = Math.hypot(nx, ny);
          if (q > 0.92) {
            nx *= 0.92 / q;
            ny *= 0.92 / q;
          }
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const ai = ((r.y + py) * AW + r.x + px) * 4;
          nd[ai] = (nx * 0.5 + 0.5) * 255;
          nd[ai + 1] = (ny * 0.5 + 0.5) * 255;
          nd[ai + 2] = (nz * 0.5 + 0.5) * 255;
          if (AO) {
            const o = Math.min(1, bil(AO, cw, ch, fx, fy) * 1.15);
            const s = 1 - 0.62 * o;
            // 그림자는 살짝 보랏빛 (점토 사진의 그림자 색)
            cd[li] *= s * 0.97 + 0.03 * (1 - o);
            cd[li + 1] *= s;
            cd[li + 2] *= Math.min(1, s * 1.06);
          }
        }
      if (AO) g.putImageData(cimg, r.x, r.y);
    });
    const normalC = cv(AW, AH);
    normalC.getContext("2d").putImageData(nimg, 0, 0);
    return { colorC, normalC, ms: performance.now() - t0 };
  }

  /* ---- lab/zoo/clay3d.js: 조각 → 입체 ---- */
  /** 조각들의 앞면 깊이(z)와 두께 정하기 — 2D 그리는 순서 = 앞뒤 순서 */
  function layout(model, tf, v2) {
    const pcs = model.pieces, rig = model.rig, gap = 0.9;
    for (const pc of pcs) {
      pc.th = pc.kind === "eye" ? 1.2 : pc.kind === "tube" ? Math.max(1.5, pc.sh.sw) : pc.kind === "mini" ? 2.6 * Math.max(0.7, tf) : (rig.thick[pc.p] || 6) * tf;
    }
    pcs.forEach((pc, k) => {
      let f = 0;
      for (let j = 0; j < k; j++) {
        const q = pcs[j];
        if (q.bb.x0 < pc.bb.x1 && pc.bb.x0 < q.bb.x1 && q.bb.y0 < pc.bb.y1 && pc.bb.y0 < q.bb.y1) f = Math.max(f, q.front + gap);
      }
      pc.front = f;
      if (pc.kind === "eye") pc.front = Math.max(f, pc.host.front + 0.5);
    });
    const body = pcs.find((p) => p.p === "body" && p.group === "body") || pcs[0];
    for (const pc of pcs) {
      const gz = model.groups[pc.group] && model.groups[pc.group].z;
      if (gz === "back") pc.front = body.front - body.th * 0.62 + pc.th / 2; // 먼 다리: 몸통 뒤쪽
      else if (gz === "mid") pc.front = body.front - body.th / 2 + pc.th / 2; // 꼬리: 몸통 가운데
    }
    // 전체를 앞뒤 가운데로
    const zs = pcs.map((p) => p.front), zb = pcs.map((p) => p.front - p.th);
    const mid = (Math.max(...zs) + Math.min(...zb)) / 2;
    for (const pc of pcs) pc.front -= mid;
    for (const pc of pcs) pc.c2 = v2 && (pc.kind === "part" || pc.kind === "mini") ? bevel2(pc) : null;
  }

  function smoothSides(geo, start, count) {
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
    const acc = new Map();
    const key = (i) => Math.round(pos[i * 3] * 200) + "," + Math.round(pos[i * 3 + 1] * 200) + "," + Math.round(pos[i * 3 + 2] * 200);
    for (let i = start; i < start + count; i++) {
      const k = key(i);
      let a = acc.get(k);
      if (!a) acc.set(k, (a = [0, 0, 0]));
      a[0] += nor[i * 3]; a[1] += nor[i * 3 + 1]; a[2] += nor[i * 3 + 2];
    }
    for (let i = start; i < start + count; i++) {
      const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
      nor[i * 3] = a[0] / l; nor[i * 3 + 1] = a[1] / l; nor[i * 3 + 2] = a[2] / l;
    }
  }
  function lin(hex) {
    const c = new THREE.Color(hex);
    return [c.r, c.g, c.b];
  }
  /** 조각 하나 → 입체 (관절 중심 기준 좌표, y 는 위가 +) */
  /** Clay 2.0 눈: 작은 반짝 구슬 (검은 구슬 + 흰 광택점) — 머리 앞면 위에 반쯤 튀어나옴 */
  function eyeBead(pc) {
    const rr = Math.max(1.5, +pc.sh.el.getAttribute("r") || 5);
    const z0 = pc.host.front + rr * 0.04, dz = 0.62;
    const ball = new THREE.SphereGeometry(rr * 1.1, 14, 10).toNonIndexed();
    ball.scale(1, 1, dz);
    ball.translate(0, 0, z0);
    const hi = new THREE.SphereGeometry(rr * 0.32, 8, 6).toNonIndexed();
    hi.scale(1, 1, 0.5);
    hi.translate(rr * 0.36, rr * 0.38, z0 + rr * 1.1 * dz * 0.78);
    for (const [g, hex] of [[ball, "#251d3a"], [hi, "#ffffff"]]) {
      const c = lin(hex), n = g.attributes.position.count, cl = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        cl[i * 3] = c[0]; cl[i * 3 + 1] = c[1]; cl[i * 3 + 2] = c[2];
      }
      g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    }
    return [ball, hi];
  }
  function pieceGeo(pc, art, pv, v2) {
    if (v2 && pc.kind === "eye") return eyeBead(pc);
    const r = art.regs[art.model.pieces.indexOf(pc)];
    const wu = 5 / art.AW, wv = 1 - 5 / art.AH; // 흰 칸
    const rel = (p) => [p[0] - pv[0], -(p[1] - pv[1])];
    if (pc.kind === "tube") {
      const out = [];
      const rad = Math.max(0.8, pc.sh.sw / 2);
      for (const s of pc.sh.rsubs) {
        if (s.pts.length < 2) continue;
        const v3 = s.pts.map((p) => {
          const q = rel(p);
          return new THREE.Vector3(q[0], q[1], pc.front - pc.th / 2);
        });
        const curve = new THREE.CatmullRomCurve3(v3, false, "centripetal");
        out.push(new THREE.TubeGeometry(curve, Math.max(6, s.pts.length * 2), rad, 6, false).toNonIndexed());
        for (const e of [v3[0], v3[v3.length - 1]]) {
          const sp = new THREE.SphereGeometry(rad, 8, 6).toNonIndexed();
          sp.translate(e.x, e.y, e.z);
          out.push(sp);
        }
      }
      const col = lin(INK);
      for (const g of out) {
        g.deleteAttribute("uv");
        const n = g.attributes.position.count;
        const uv = new Float32Array(n * 2), cl = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          uv[i * 2] = wu; uv[i * 2 + 1] = wv;
          cl[i * 3] = col[0]; cl[i * 3 + 1] = col[1]; cl[i * 3 + 2] = col[2];
        }
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
      }
      return out;
    }
    const pts = pc.sh.rpts.map(rel);
    if (pts.length < 3) return [];
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const bw = pc.bb.x1 - pc.bb.x0, bh = pc.bb.y1 - pc.bb.y0;
    const c2 = v2 ? pc.c2 : null;
    const off = c2 ? c2.off : pc.kind === "eye" ? 0.3 : pc.sh.sw / 2; // 앞면 = 모양 + 테두리 바깥 절반
    const bs = c2 ? c2.bs : Math.min(1.1, Math.min(bw, bh) * 0.1);
    const bt = c2 ? c2.bt : Math.min(pc.th * 0.38, 2.4);
    const depth = Math.max(0.05, pc.th - 2 * bt);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelOffset: off, bevelSegments: c2 ? 3 : 2, steps: 1, curveSegments: 1 });
    geo.translate(0, 0, pc.front - (depth + bt));
    const pos = geo.attributes.position, n = pos.count;
    const uv = geo.attributes.uv.array, cl = new Float32Array(n * 3);
    const side = lin(pc.side || "#cccccc");
    const caps = geo.groups.find((q) => q.materialIndex === 0) || { start: 0, count: 0 };
    for (let i = 0; i < n; i++) {
      if (i >= caps.start && i < caps.start + caps.count) {
        const X = pos.getX(i) + pv[0], Y = pv[1] - pos.getY(i);
        uv[i * 2] = (r.x + (X - r.ox) * r.s) / art.AW;
        uv[i * 2 + 1] = 1 - (r.y + (Y - r.oy) * r.s) / art.AH;
        cl[i * 3] = cl[i * 3 + 1] = cl[i * 3 + 2] = 1;
      } else {
        uv[i * 2] = wu;
        uv[i * 2 + 1] = wv;
        cl[i * 3] = side[0]; cl[i * 3 + 1] = side[1]; cl[i * 3 + 2] = side[2];
      }
    }
    geo.attributes.uv.needsUpdate = true;
    geo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    const sides = geo.groups.find((q) => q.materialIndex === 1);
    if (sides) smoothSides(geo, sides.start, sides.count);
    if (sides && c2) {
      // 둥근 모서리 노멀을 앞면 볼록 노멀(가장자리 EDGE_TILT)에서 이어지게: 앞면 쪽 → 옆 가운데로 갈수록 옆을 봄
      const nor = geo.attributes.normal.array, zf = pc.front, zb = pc.front - (depth + 2 * bt);
      for (let i = sides.start; i < sides.start + sides.count; i++) {
        const z = pos.getZ(i), uf = (zf - z) / bt, ub = (z - zb) / bt;
        const u = Math.max(0, Math.min(1, Math.min(uf, ub))), sg = uf <= ub ? 1 : -1;
        const nx = nor[i * 3], ny = nor[i * 3 + 1], l = Math.hypot(nx, ny) || 1;
        const A = EDGE_TILT + (Math.PI / 2 - EDGE_TILT) * u, sa = Math.sin(A);
        nor[i * 3] = (nx / l) * sa;
        nor[i * 3 + 1] = (ny / l) * sa;
        nor[i * 3 + 2] = sg * Math.cos(A);
      }
    }
    geo.clearGroups();
    return [geo];
  }
  function merge(geos) {
    const list = geos.filter(Boolean);
    if (!list.length) return null;
    const names = ["position", "normal", "uv", "color"];
    let n = 0;
    for (const g of list) n += g.attributes.position.count;
    const out = new THREE.BufferGeometry();
    for (const nm of names) {
      const sz = nm === "uv" ? 2 : 3, arr = new Float32Array(n * sz);
      let o = 0;
      for (const g of list) {
        const a = g.attributes[nm];
        arr.set(a.array.subarray(0, a.count * sz), o);
        o += a.count * sz;
      }
      out.setAttribute(nm, new THREE.BufferAttribute(arr, sz));
    }
    for (const g of list) g.dispose();
    out.computeBoundingSphere();
    out.computeBoundingBox();
    return out;
  }
  /* ---- lab/zoo/sim.js: 자세 ---- */
  const D = Math.PI / 180;
  const ease = (t) => t * t * (3 - 2 * t);
  function pose(a, t) {
    const g = {};
    const root = { y: 0, sx: 1, sy: 1, rz: 0, ry: 0, mirror: a.faceShow };
    const tid = a.art.tid;
    const moving = !a.fly && a.state === "walk" && a.react < 0;
    const sp = Math.min(1, a.speed / 0.6);
    const ph = a.walk;
    // 돌아서기: 0→90°(옆으로 섬)에서 거울 바꾸고 다시 0°
    if (a.turn > 0) root.ry = Math.sin((1 - a.turn) * Math.PI) * 88;
    if (!a.fly) {
      const sw = Math.sin(ph) * 24 * sp;
      g.l1 = { rz: sw };
      g.l4 = { rz: sw };
      g.l2 = { rz: -sw };
      g.l3 = { rz: -sw };
      root.y = Math.abs(Math.sin(ph)) * 3.2 * sp;
      root.rz = Math.sin(ph) * 1.6 * sp;
      if (a.hopT > 0 && moving) {
        // 깡충깡충
        const hp = (ph * 0.5) % Math.PI;
        const h = Math.sin(hp);
        root.y = h * 26;
        root.sy = 1 + (h - 0.5) * 0.14;
        root.sx = 1 - (h - 0.5) * 0.1;
        g.l1 = { rz: -18 * h }; g.l2 = { rz: -18 * h }; g.l3 = { rz: 18 * h }; g.l4 = { rz: 18 * h };
      }
      g.tail = { rz: Math.sin(a.wag) * (a.react >= 0 ? 26 : 14) };
      if (a.swim) {
        g.tail = { ry: Math.sin(a.wag * 1.3) * (a.react >= 0 ? 40 : 26) };
        root.y = Math.sin(t * 2.1 + a.id) * 2.5;
        root.rz = Math.sin(t * 1.4 + a.id) * 3;
      }
      g.head = { rz: Math.sin(ph * 0.5 + 1) * 3 * sp + Math.sin(t * 0.7 + a.id) * 2 };
      if (tid === "dog") g.ear = { rz: Math.sin(ph + 0.8) * 8 * sp + Math.sin(t * 1.3 + a.id) * 3 };
      if (tid === "elephant") {
        g.trunk = { rz: Math.sin(t * 1.4 + a.id) * 10 + (a.react >= 0 ? -28 * Math.sin(Math.min(1, a.react * 2) * Math.PI * 0.5) : 0) };
        g.ear = { ry: 18 + Math.sin(t * 2.2 + a.id) * 16 };
      }
    } else {
      const f = Math.sin(a.flap);
      const open = a.react >= 0 ? 1 : 0.75;
      g.wingL = { ry: (f * 0.5 + 0.5) * 70 * open };
      g.wingR = { ry: -(f * 0.5 + 0.5) * 70 * open };
      if (tid === "bird") {
        g.wing = { rz: -14 + f * 34 * open };
        g.tail = { rz: Math.sin(a.wag) * 8 };
      }
      root.y = Math.sin(a.flap * 0.5) * 6;
      root.rz = Math.sin(t * 0.9 + a.id) * 6;
    }
    // 누르기: 꾹 찌그러졌다 → 쭉 늘며 튀어오름 → 착지 찌그러짐 → 출렁 멈춤
    if (a.react >= 0) {
      const r = a.react;
      if (r < 0.12) {
        const k = ease(r / 0.12);
        root.sy = 1 - 0.24 * k;
        root.sx = 1 + 0.16 * k;
      } else if (r < 0.52) {
        const k = (r - 0.12) / 0.4;
        root.y = Math.sin(k * Math.PI) * (a.fly ? 22 : 46);
        root.sy = 1 + 0.14 * Math.sin(Math.min(1, k * 2) * Math.PI);
        root.sx = 1 - 0.08 * Math.sin(Math.min(1, k * 2) * Math.PI);
        if (!a.fly) {
          g.l1 = { rz: -20 }; g.l2 = { rz: -14 }; g.l3 = { rz: 20 }; g.l4 = { rz: 14 };
          g.head = { rz: -10 * Math.sin(k * Math.PI) };
        }
      } else {
        const k = (r - 0.52) / 0.73;
        const w = Math.exp(-k * 4) * Math.cos(k * 18);
        root.sy = 1 - 0.16 * w;
        root.sx = 1 + 0.11 * w;
      }
    }
    const happy = a.react >= 0 && a.react < 1.1;
    const eye = happy ? 0.16 : a.blink > 0 ? Math.max(0.1, Math.abs(a.blink / 0.08 - 1)) : 1;
    return { root, g, eye, happy };
  }

  KP.CLAY2 = {
    use(T) {
      THREE = T;
    },
    RIG, U, INK, parseArt, buildArt, layout, bakeClay2, pieceGeo, merge, pose, drawPiece, thumb, mixHex,
  };
})();

;

/* ==== js/games/make/zoo.js ==== */
/* =====================================================================
   🦁 내 동물원 + 🖌️ 색칠 공방
   - 색칠 공방(zoopaint): 동물 도안(SVG)을 부위별로 눌러 색칠 → "동물원에 보내기"
   - 내 동물원(zoo): 아이가 색칠한 그대로의 동물이 걷고(다리 움직임)·날고·헤엄침
     누르면 폴짝 + 울음소리, 간식 주기, 새 친구 입장 연출
   저장: KP.db "art" {id, kind:"zoo", tid, uid, svg, t, date}
===================================================================== */
"use strict";
(function () {
  const U = KP.u;
  const INK = "#3b3355";
  const S = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const F = (p, tag, a, cls = "") => "<" + tag + ' class="fb ' + cls + '" data-p="' + p + '" fill="#ffffff" ' + S + " " + a + "/>";
  const eye = (x, y, r = 5) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/><circle cx="' + (x + 1.6) + '" cy="' + (y - 1.8) + '" r="' + r * 0.36 + '" fill="#fff"/>';
  const blush = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="6.5" ry="4" fill="#ff8fa3" opacity=".55"/>';
  const line = (d, w = 4) => '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  const leg = (n, x, y, w, h) =>
    '<g class="leg l' + n + '">' + F("leg", "rect", 'x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + Math.min(w, h) / 2.3 + '"') + "</g>";
  function starPts(cx, cy, R, r, n) {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n - Math.PI / 2,
        rr = i % 2 ? r : R;
      p.push((cx + Math.cos(a) * rr).toFixed(1) + "," + (cy + Math.sin(a) * rr).toFixed(1));
    }
    return p.join(" ");
  }

  /* ---------------- 동물 도안 (viewBox 0 0 200 170, 오른쪽을 봄) ---------------- */
  const T = {
    dino: {
      name: "공룡", cry: "크아앙!", move: "walk",
      sample: { body: "#7bd389", neck: "#7bd389", head: "#7bd389", tail: "#7bd389", spike: "#ffb347", belly: "#fff3b0", leg: "#5cbf72" },
      svg: () =>
        leg(2, 58, 110, 20, 40) + leg(4, 118, 110, 20, 38) +
        F("tail", "path", 'd="M54 82 Q24 84 6 56 Q16 94 58 108 Z"') +
        ['62,76 66,56 78,70', '80,68 88,48 98,64', '100,64 108,46 116,66', '118,70 126,52 132,78'].map((p) => F("spike", "polygon", 'points="' + p + '"')).join("") +
        F("body", "ellipse", 'cx="96" cy="98" rx="52" ry="34"') +
        F("belly", "ellipse", 'cx="104" cy="114" rx="32" ry="12"') +
        F("neck", "path", 'd="M126 82 Q132 52 146 38 L168 46 Q154 60 150 96 Z"') +
        F("head", "ellipse", 'cx="160" cy="38" rx="28" ry="19"') +
        leg(1, 72, 114, 22, 40) + leg(3, 130, 114, 22, 38) +
        eye(166, 31) + blush(170, 42) + line("M170 46 Q178 48 184 42", 3) + '<circle cx="184" cy="33" r="1.8" fill="' + INK + '"/>',
    },
    lion: {
      name: "사자", cry: "어흥!", move: "walk",
      sample: { body: "#ffc65c", mane: "#e0782f", head: "#ffd27a", ear: "#ffc65c", muzzle: "#fff1d2", tuft: "#e0782f", leg: "#ffb74a" },
      svg: () =>
        leg(2, 60, 108, 20, 40) + leg(4, 116, 108, 20, 40) +
        line("M46 92 Q22 92 22 66", 6) + F("tuft", "circle", 'cx="22" cy="60" r="10"') +
        F("body", "ellipse", 'cx="92" cy="98" rx="50" ry="30"') +
        leg(1, 74, 110, 22, 40) + leg(3, 130, 110, 22, 40) +
        F("mane", "polygon", 'points="' + starPts(150, 68, 46, 36, 14) + '"') +
        F("ear", "circle", 'cx="130" cy="46" r="10"') + F("ear", "circle", 'cx="168" cy="44" r="10"') +
        F("head", "circle", 'cx="150" cy="70" r="28"') +
        F("muzzle", "ellipse", 'cx="160" cy="82" rx="14" ry="10"') +
        eye(142, 64) + eye(162, 62) + blush(136, 78) +
        '<path d="M155 75 L165 75 L160 81 Z" fill="' + INK + '"/>' + line("M154 88 Q160 92 166 88", 3),
    },
    elephant: {
      name: "코끼리", cry: "뿌우우!", move: "walk",
      sample: { body: "#a9b8d6", head: "#b7c5e2", ear: "#f6a6c1", trunk: "#b7c5e2", tusk: "#fffaf0", leg: "#98a8c8" },
      svg: () =>
        leg(2, 56, 112, 24, 38) + leg(4, 108, 112, 24, 38) +
        line("M34 92 Q24 102 28 116", 4) +
        F("body", "ellipse", 'cx="86" cy="96" rx="54" ry="38"') +
        leg(1, 70, 116, 26, 38) + leg(3, 122, 116, 26, 38) +
        F("head", "circle", 'cx="148" cy="74" r="31"') +
        F("trunk", "path", 'd="M168 84 Q188 104 182 130 Q178 140 168 135 Q172 112 156 96 Z"') +
        F("ear", "ellipse", 'cx="132" cy="78" rx="19" ry="27"') +
        F("tusk", "path", 'd="M160 98 Q170 110 158 114 Q158 106 154 100 Z"') +
        eye(158, 66) + blush(162, 84),
    },
    rabbit: {
      name: "토끼", cry: "깡충깡충!", move: "hop",
      sample: { body: "#ffffff", head: "#ffffff", ear: "#ffffff", inner: "#ffb6c9", tail: "#ffffff", foot: "#ffe0ea", leg: "#ffffff" },
      svg: () =>
        F("tail", "circle", 'cx="54" cy="104" r="13"') +
        F("foot", "ellipse", 'cx="84" cy="140" rx="27" ry="11"') +
        F("body", "ellipse", 'cx="92" cy="108" rx="41" ry="34"') +
        leg(3, 114, 116, 17, 34) +
        F("ear", "ellipse", 'cx="132" cy="36" rx="11" ry="31" transform="rotate(-12 132 36)"') +
        F("ear", "ellipse", 'cx="156" cy="34" rx="11" ry="31" transform="rotate(14 156 34)"') +
        F("inner", "ellipse", 'cx="132" cy="38" rx="4.5" ry="20" transform="rotate(-12 132 38)"') +
        F("inner", "ellipse", 'cx="156" cy="36" rx="4.5" ry="20" transform="rotate(14 156 36)"') +
        F("head", "circle", 'cx="146" cy="80" r="29"') +
        eye(154, 74) + blush(160, 88) + '<ellipse cx="172" cy="82" rx="4" ry="3" fill="#ff7a96"/>' + line("M166 92 Q170 96 175 92", 3),
    },
    bear: {
      name: "곰", cry: "으르렁!", move: "walk",
      sample: { body: "#b27b4f", head: "#c48a5a", ear: "#b27b4f", inner: "#f0c9a0", muzzle: "#f3d7b5", belly: "#e8c39b", leg: "#a06d44" },
      svg: () =>
        leg(2, 60, 108, 22, 40) + leg(4, 116, 108, 22, 40) +
        F("body", "ellipse", 'cx="92" cy="98" rx="52" ry="34"') +
        F("belly", "ellipse", 'cx="98" cy="108" rx="28" ry="16"') +
        leg(1, 74, 112, 24, 38) + leg(3, 130, 112, 24, 38) +
        F("ear", "circle", 'cx="134" cy="50" r="12"') + F("ear", "circle", 'cx="166" cy="48" r="12"') +
        F("inner", "circle", 'cx="134" cy="50" r="5"') + F("inner", "circle", 'cx="166" cy="48" r="5"') +
        F("head", "circle", 'cx="150" cy="74" r="29"') +
        F("muzzle", "ellipse", 'cx="166" cy="84" rx="15" ry="11"') +
        '<ellipse cx="170" cy="80" rx="5" ry="4" fill="' + INK + '"/>' + eye(152, 66) + blush(146, 84) + line("M163 90 Q168 94 174 90", 3),
    },
    pig: {
      name: "돼지", cry: "꿀꿀!", move: "walk",
      sample: { body: "#ffb3c7", head: "#ffbfd0", ear: "#ff93ae", snout: "#ff93ae", spot: "#ff93ae", leg: "#ffa3bb" },
      svg: () =>
        leg(2, 62, 114, 20, 34) + leg(4, 118, 114, 20, 34) +
        line("M42 90 q-12 -4 -8 -14 q6 -8 12 0 q4 8 -6 10", 4) +
        F("body", "ellipse", 'cx="96" cy="98" rx="56" ry="36"') +
        F("spot", "ellipse", 'cx="80" cy="88" rx="13" ry="10"') +
        leg(1, 74, 118, 22, 32) + leg(3, 128, 118, 22, 32) +
        F("ear", "polygon", 'points="136,64 130,42 152,58"') + F("ear", "polygon", 'points="160,58 174,40 174,64"') +
        F("head", "circle", 'cx="152" cy="84" r="28"') +
        F("snout", "ellipse", 'cx="177" cy="90" rx="11" ry="13"') +
        '<circle cx="174" cy="87" r="2.2" fill="' + INK + '"/><circle cx="174" cy="94" r="2.2" fill="' + INK + '"/>' + eye(156, 76) + blush(150, 94),
    },
    dog: {
      name: "강아지", cry: "멍멍!", move: "walk",
      sample: { body: "#f5d6a8", head: "#f7dcb2", ear: "#a0663a", spot: "#a0663a", muzzle: "#fff4e3", tail: "#f5d6a8", leg: "#ecc897" },
      svg: () =>
        leg(2, 62, 108, 20, 40) + leg(4, 116, 108, 20, 40) +
        '<g class="tail">' + F("tail", "path", 'd="M48 88 Q30 72 34 52 Q44 70 56 80 Z"') + "</g>" +
        F("body", "ellipse", 'cx="92" cy="98" rx="50" ry="30"') +
        F("spot", "ellipse", 'cx="84" cy="88" rx="16" ry="11"') +
        leg(1, 74, 110, 22, 40) + leg(3, 128, 110, 22, 40) +
        F("head", "circle", 'cx="150" cy="70" r="28"') +
        F("ear", "path", 'd="M128 54 Q116 80 130 98 Q146 80 142 56 Z"') +
        F("muzzle", "ellipse", 'cx="167" cy="80" rx="15" ry="11"') +
        '<ellipse cx="176" cy="75" rx="5" ry="4" fill="' + INK + '"/>' + eye(156, 62) + blush(160, 90) +
        '<path d="M164 88 Q168 98 174 90" fill="#ff7a96" stroke="' + INK + '" stroke-width="2.5"/>',
    },
    fish: {
      name: "물고기", cry: "뻐끔뻐끔!", move: "swim",
      sample: { body: "#5cc6ff", tail: "#ff9f43", fin: "#ff9f43", stripe: "#ffe066" },
      svg: () =>
        '<g class="tailfin">' + F("tail", "polygon", 'points="54,85 16,56 26,85 16,114"') + "</g>" +
        F("fin", "path", 'd="M82 60 Q102 28 132 58 Z"') +
        F("fin", "path", 'd="M94 108 Q106 134 124 112 Z"') +
        F("body", "ellipse", 'cx="106" cy="85" rx="58" ry="34"') +
        F("stripe", "path", 'd="M86 56 Q76 85 86 114 L100 117 Q90 85 100 53 Z"') +
        F("stripe", "path", 'd="M114 52 Q104 85 114 118 L126 116 Q116 85 126 54 Z"') +
        F("fin", "ellipse", 'cx="122" cy="96" rx="12" ry="7" transform="rotate(-20 122 96)"') +
        eye(146, 76, 6) + line("M160 92 Q156 96 160 100", 3),
    },
    bird: {
      name: "새", cry: "짹짹!", move: "fly",
      sample: { body: "#ffd93d", head: "#ffd93d", belly: "#fff4b8", wing: "#ff9f1c", beak: "#ff7f11", tail: "#ff9f1c" },
      svg: () =>
        F("tail", "polygon", 'points="60,88 30,72 34,92 26,106 62,100"') +
        line("M90 120 L88 140 M104 120 L104 140", 4) +
        F("body", "ellipse", 'cx="96" cy="92" rx="42" ry="32"') +
        F("belly", "ellipse", 'cx="106" cy="104" rx="26" ry="15"') +
        F("head", "circle", 'cx="138" cy="66" r="25"') +
        F("beak", "polygon", 'points="158,60 182,68 158,78"') +
        '<g class="wing">' + F("wing", "path", 'd="M72 86 Q92 48 128 74 Q108 106 72 86 Z"') + "</g>" +
        eye(144, 60) + blush(142, 76),
    },
    butterfly: {
      name: "나비", cry: "팔랑팔랑!", move: "fly",
      sample: { wing1: "#ff7eb6", wing2: "#b38cff", spot: "#ffe066", body: "#5b4b8a" },
      svg: () => {
        const half = F("wing1", "path", 'd="M100 84 Q52 16 26 46 Q18 86 100 92 Z"') + F("wing2", "path", 'd="M100 94 Q40 96 46 130 Q66 152 100 102 Z"') +
          F("spot", "circle", 'cx="56" cy="56" r="9"') + F("spot", "circle", 'cx="64" cy="118" r="7"');
        return '<g class="wingL">' + half + '</g><g class="wingR"><g transform="translate(200 0) scale(-1 1)">' + half + "</g></g>" +
          line("M100 62 Q92 40 84 34 M100 62 Q108 40 116 34", 3) + '<circle cx="84" cy="34" r="3.5" fill="' + INK + '"/><circle cx="116" cy="34" r="3.5" fill="' + INK + '"/>' +
          F("body", "ellipse", 'cx="100" cy="96" rx="8" ry="32"') + F("body", "circle", 'cx="100" cy="62" r="10"') +
          '<circle cx="96.5" cy="60" r="2" fill="' + INK + '"/><circle cx="103.5" cy="60" r="2" fill="' + INK + '"/>';
      },
    },
    turtle: {
      name: "거북이", cry: "엉금엉금!", move: "walk", slow: true,
      sample: { shell: "#55b36b", plate: "#8bd99a", rim: "#3d8f52", head: "#a7d86d", leg: "#a7d86d", tail: "#a7d86d" },
      svg: () =>
        leg(2, 64, 106, 20, 26) + leg(4, 128, 106, 20, 26) +
        F("tail", "polygon", 'points="46,104 30,112 48,112"') +
        F("head", "circle", 'cx="172" cy="96" r="17"') +
        F("shell", "path", 'd="M48 106 Q58 46 110 44 Q162 46 170 106 Z"') +
        F("plate", "polygon", 'points="110,56 128,66 128,86 110,96 92,86 92,66"') +
        F("plate", "polygon", 'points="76,74 88,80 88,96 76,102 64,96 64,80"') +
        F("plate", "polygon", 'points="144,74 156,80 156,96 144,102 132,96 132,80"') +
        F("rim", "rect", 'x="44" y="100" width="130" height="13" rx="6.5"') +
        leg(1, 76, 108, 22, 28) + leg(3, 140, 108, 22, 28) +
        eye(178, 90, 4) + line("M176 102 Q181 104 186 100", 3),
    },
  };
  KP.ZOO_T = T;
  const ORDER = ["dino", "lion", "elephant", "rabbit", "bear", "pig", "dog", "fish", "bird", "butterfly", "turtle"];
  /** 동물 정보 {name, cry, move}: 도안 동물(T) 또는 🧸 3D 인형 친구(tid "doll" + species, doll.js) — 모르는 것은 null */
  const DOLL = () => (KP.DOLL && KP.DOLL.ok ? KP.DOLL : null);
  // 찾기 놀이 카드 그림 (이름 → 이모지)
  /* 부탁하는 간식 (3D 모형 이름 → 그림·말) · 동물마다 좋아하는 것 */
  const FOODS = {
    apple: { em: "🍎", say: "사과 주세요!" },
    carrot: { em: "🥕", say: "당근 주세요!" },
    corn: { em: "🌽", say: "옥수수 주세요!" },
    banana: { em: "🍌", say: "바나나 주세요!" },
    berry: { em: "🍓", say: "딸기 주세요!" },
  };
  const REST = 15000; // 부탁을 들어준 뒤 다음 부탁까지 (예전 5초는 자유롭게 놀 틈이 없었음, 2026-12-24)
  const FOOD_LIKE = { 토끼: ["carrot", "apple"], 코끼리: ["banana", "apple", "corn"], 곰: ["berry", "apple"], 돼지: ["corn", "apple", "carrot"], 거북이: ["carrot", "apple"] };
  const tOf = (it) => (!it ? null : it.tid === "doll" ? (DOLL() && DOLL().ok(it.species) ? DOLL().tOf(it.species) : null) : T[it.tid] || null);
  KP.zooT = tOf;

  /* 공통 CSS */
  KP.css("zoo-common", `
    .zSvg{width:100%;height:100%;overflow:visible;display:block}
    .zSvg .leg{transform-box:fill-box;transform-origin:50% 6%}
    .walking .zSvg .l1,.walking .zSvg .l3{animation:zLegA .42s ease-in-out infinite alternate}
    .walking .zSvg .l2,.walking .zSvg .l4{animation:zLegB .42s ease-in-out infinite alternate}
    @keyframes zLegA{from{transform:rotate(20deg)}to{transform:rotate(-20deg)}}
    @keyframes zLegB{from{transform:rotate(-20deg)}to{transform:rotate(20deg)}}
    .zSvg .tail{transform-box:fill-box;transform-origin:100% 100%;animation:zWag .5s ease-in-out infinite alternate}
    @keyframes zWag{from{transform:rotate(-12deg)}to{transform:rotate(14deg)}}
    .zSvg .tailfin{transform-box:fill-box;transform-origin:100% 50%;animation:zFin .4s ease-in-out infinite alternate}
    @keyframes zFin{from{transform:scaleY(.8) rotate(-10deg)}to{transform:scaleY(1.05) rotate(10deg)}}
    .zSvg .wing{transform-box:fill-box;transform-origin:30% 70%}
    .flying .zSvg .wing{animation:zFlap .22s ease-in-out infinite alternate}
    @keyframes zFlap{from{transform:rotate(18deg) scaleY(1.1)}to{transform:rotate(-30deg) scaleY(.75)}}
    .zSvg .wingL,.zSvg .wingR{transform-box:view-box;transform-origin:100px 92px}
    .flying .zSvg .wingL,.flying .zSvg .wingR{animation:zBfly .28s ease-in-out infinite alternate}
    @keyframes zBfly{from{transform:scaleX(1)}to{transform:scaleX(.35)}}
  `);

  /* 무늬(특수 색) 정의 */
  const RAINBOW = ["#ff5b6e", "#ffa14a", "#ffe14d", "#4fd37b", "#3fb0ff", "#9a6bff"];
  function ensureDef(svg, uid, kind, base) {
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    const id = uid + "-" + kind + (base ? "-" + base.slice(1) : "");
    if (svg.querySelector("#" + CSS.escape(id))) return "url(#" + id + ")";
    let html = "";
    if (kind === "rainbow")
      html = '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' + RAINBOW.map((c, i) => '<stop offset="' + (i / (RAINBOW.length - 1)) * 100 + '%" stop-color="' + c + '"/>').join("") + "</linearGradient>";
    else if (kind === "glitter")
      html = '<pattern id="' + id + '" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#ffd66b"/><circle cx="4" cy="4" r="2" fill="#fff"/><circle cx="13" cy="9" r="1.5" fill="#ff8ad8"/><circle cx="7" cy="14" r="1.6" fill="#8ad1ff"/><path d="M14 2 l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#fff"/></pattern>';
    else if (kind === "dots")
      html = '<pattern id="' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="' + base + '"/><circle cx="8" cy="8" r="3.6" fill="#fff" opacity=".85"/></pattern>';
    else if (kind === "stripes")
      html = '<pattern id="' + id + '" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="' + base + '"/><rect width="6" height="14" fill="#fff" opacity=".55"/></pattern>';
    defs.insertAdjacentHTML("beforeend", html);
    return "url(#" + id + ")";
  }

  /** 도안 SVG 문자열 만들기 (fills: data-p → 색, 없으면 흰색) */
  function makeSvg(tid, uid, fills) {
    const svg = '<svg class="zSvg" data-uid="' + uid + '" viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg"><defs></defs>' + T[tid].svg() + "</svg>";
    if (!fills) return svg;
    const box = document.createElement("div");
    box.innerHTML = svg;
    box.querySelectorAll(".fb").forEach((e) => {
      const c = fills[e.dataset.p];
      if (c) e.setAttribute("fill", c);
    });
    return box.innerHTML;
  }
  /** 저장된 SVG 를 새 uid 로 (같은 동물 여러 마리여도 무늬 id 충돌 없게) */
  function freshSvg(item) {
    const nu = "z" + KP.newId();
    const safe = KP.sanitizeSvg(String(item.svg || "")); // 백업 파일 등으로 들어온 값 방어
    return item.uid ? safe.split(String(item.uid)).join(nu) : safe;
  }

  /* =================================================================
     직접 칠하기(붓) 공통
     - 부위(.fb)마다 자기 좌표계의 그림판(캔버스)을 따로 둠 → 칠은 그 부위 안에만,
       나중 부위가 앞 부위를 가리는 순서도 그대로, 동물원에서 다리가 움직여도 그림이 따라감
     - 저장: item.paint = { 부위번호: {x,y,w,h,src(PNG data URL)} } (SVG 는 그대로 → 예전 그림과 호환)
  ================================================================= */
  const PK = 4; // 도안 1단위 = 4px
  const NS = "http://www.w3.org/2000/svg";
  /** 요소 자기 좌표계의 모양 (Path2D) */
  function elPath(el) {
    const t = el.tagName.toLowerCase(),
      n = (a) => +el.getAttribute(a) || 0;
    if (t === "path") return new Path2D(el.getAttribute("d") || "");
    const p = new Path2D();
    if (t === "ellipse") p.ellipse(n("cx"), n("cy"), n("rx"), n("ry"), 0, 0, Math.PI * 2);
    else if (t === "circle") p.arc(n("cx"), n("cy"), n("r"), 0, Math.PI * 2);
    else if (t === "rect") {
      const r = Math.min(n("rx") || n("ry"), n("width") / 2, n("height") / 2);
      if (p.roundRect) p.roundRect(n("x"), n("y"), n("width"), n("height"), r);
      else p.rect(n("x"), n("y"), n("width"), n("height"));
    } else if (t === "polygon") {
      const v = String(el.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number);
      if (v.length >= 4) {
        p.moveTo(v[0], v[1]);
        for (let i = 2; i + 1 < v.length; i += 2) p.lineTo(v[i], v[i + 1]);
        p.closePath();
      }
    }
    return p;
  }
  /** 저장된 칠 자료 검사 (백업 파일 등 바깥에서 들어온 값 방어) */
  function cleanPaint(pt) {
    const out = {};
    if (!pt || typeof pt !== "object") return out;
    for (const [k, v] of Object.entries(pt)) {
      if (!/^\d{1,3}$/.test(k) || !v || typeof v !== "object") continue;
      if (typeof v.src !== "string" || !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v.src) || v.src.length > 2e6) continue;
      const nums = ["x", "y", "w", "h"].map((q) => +v[q]);
      if (!nums.every(Number.isFinite) || nums[2] <= 0 || nums[3] <= 0 || nums[2] > 400 || nums[3] > 400) continue;
      out[k] = { x: nums[0], y: nums[1], w: nums[2], h: nums[3], src: v.src };
    }
    return out;
  }
  KP.zooCleanPaint = cleanPaint;
  /** SVG 안 각 부위 바로 뒤에 그 부위의 그림을 끼워 넣음 (부위 모양으로 잘라서) */
  function applyPaint(svg, paints, pre, only) {
    if (!svg || !paints) return;
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    svg.querySelectorAll(".fb").forEach((el, i) => {
      if (only !== undefined && only !== i) return;
      // 예전에 끼운 것 지우기
      while (el.nextElementSibling && /\bpp\b|\bppo\b/.test(el.nextElementSibling.getAttribute("class") || "")) el.nextElementSibling.remove();
      const pp = paints[i];
      if (!pp) return;
      const id = pre + "-cp" + i;
      let cp = defs.querySelector("#" + CSS.escape(id));
      if (!cp) {
        cp = document.createElementNS(NS, "clipPath");
        cp.setAttribute("id", id);
        defs.appendChild(cp);
      }
      cp.innerHTML = "";
      const sh = el.cloneNode(false);
      ["transform", "class", "data-p", "stroke", "stroke-width"].forEach((a) => sh.removeAttribute(a));
      cp.appendChild(sh);
      const im = document.createElementNS(NS, "image");
      im.setAttribute("class", "pp");
      im.setAttribute("x", pp.x);
      im.setAttribute("y", pp.y);
      im.setAttribute("width", pp.w);
      im.setAttribute("height", pp.h);
      im.setAttribute("preserveAspectRatio", "none");
      im.setAttribute("href", pp.src);
      im.setAttribute("clip-path", "url(#" + id + ")");
      im.setAttribute("pointer-events", "none");
      const tr = el.getAttribute("transform");
      if (tr) im.setAttribute("transform", tr);
      // 테두리는 그림 위에 다시 (칠이 선을 덮지 않게)
      const ol = el.cloneNode(false);
      ol.setAttribute("class", "ppo");
      ol.removeAttribute("data-p");
      ol.setAttribute("fill", "none");
      ol.setAttribute("pointer-events", "none");
      el.after(im, ol);
    });
  }
  KP.zooApplyPaint = applyPaint;
  /** 저장용: 화면에 끼워 넣은 칠(그림·잘라내기·테두리)을 뺀 원래 도안 */
  function plainSvg(svg) {
    const c = svg.cloneNode(true);
    c.querySelectorAll(".pp,.ppo").forEach((e) => e.remove());
    c.querySelectorAll("clipPath").forEach((e) => /-cp\d+$/.test(e.id) && e.remove());
    return c.outerHTML;
  }
  function packPaint(pp) {
    const o = {};
    for (const [k, v] of Object.entries(pp || {})) if (v && v.src) o[k] = { x: v.x, y: v.y, w: v.w, h: v.h, src: v.src };
    return o;
  }
  /** 붓 무늬 (무지개는 칠하면서 색이 바뀌고, 반짝이·물방울·줄무늬는 무늬 붓) */
  const brushTiles = new Map();
  function brushTile(kind, base) {
    const key = kind + base;
    if (brushTiles.has(key)) return brushTiles.get(key);
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const g = c.getContext("2d");
    if (kind === "glitter") {
      g.fillStyle = "#ffd66b";
      g.fillRect(0, 0, 40, 40);
      [["#fff", 8, 8, 3], ["#ff8ad8", 26, 18, 2.5], ["#8ad1ff", 14, 30, 2.6], ["#fff", 32, 34, 2]].forEach(([col, x, y, r]) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      });
    } else if (kind === "dots") {
      g.fillStyle = base;
      g.fillRect(0, 0, 40, 40);
      g.fillStyle = "rgba(255,255,255,.88)";
      [[10, 10], [30, 30]].forEach(([x, y]) => {
        g.beginPath();
        g.arc(x, y, 6, 0, 7);
        g.fill();
      });
    } else {
      g.fillStyle = base;
      g.fillRect(0, 0, 40, 40);
      g.strokeStyle = "rgba(255,255,255,.6)";
      g.lineWidth = 8;
      for (let k = -40; k < 80; k += 20) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k + 40, 40);
        g.stroke();
      }
    }
    brushTiles.set(key, c);
    return c;
  }
  /** 붓 한 획을 그리기 (점 목록, 요소 좌표) */
  function drawStroke(g, pts, paint, width, from = 1) {
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = width;
    if (paint.kind === "rainbow") {
      // 길이에 따라 색이 바뀌는 무지개 붓
      let len = paint._len || 0;
      for (let i = Math.max(1, from); i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i];
        len += Math.hypot(b.x - a.x, b.y - a.y);
        g.strokeStyle = "hsl(" + ((len * 4) % 360) + ",90%,62%)";
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
      if (pts.length === 1) {
        g.fillStyle = "hsl(0,90%,62%)";
        g.beginPath();
        g.arc(pts[0].x, pts[0].y, width / 2, 0, 7);
        g.fill();
      }
      return len;
    }
    g.strokeStyle = paint.kind === "color" ? paint.color : g.createPattern(brushTile(paint.kind, paint.base || "#5cc6ff"), "repeat");
    g.beginPath();
    g.moveTo(pts[Math.max(0, from - 1)].x, pts[Math.max(0, from - 1)].y);
    for (let i = from; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    if (pts.length === 1) g.lineTo(pts[0].x + 0.01, pts[0].y);
    g.stroke();
    return 0;
  }

  /* =================================================================
     색칠 공방
     ① 동물 고르기 화면(큰 카드) → ② 색칠 화면(그림판이 화면을 꽉 채움)
     - 태블릿 가로: 색은 왼쪽 세로줄, 버튼은 오른쪽 세로줄
     - 폰 세로: 그림판 아래에 색·버튼
     - 도안 여백을 잘라 동물이 그림판을 꽉 채우고,
       부위를 살짝 빗나가도 가장 가까운 부위가 칠해지며, 쓱쓱 문질러도 칠해짐
  ================================================================= */
  const COLORS = ["#ff5b6e", "#ff9f43", "#ffe14d", "#7bd389", "#2fb466", "#5cc6ff", "#2f6fe0", "#9a6bff", "#ff8ad8", "#b27b4f", "#f5d6a8", "#3b3355", "#a9b8d6", "#ffffff"];
  const isWhite = (e) => (e.getAttribute("fill") || "").toLowerCase() === "#ffffff";
  KP.game({
    id: "zoopaint",
    icon: "🖌️",
    name: "색칠 공방",
    cat: "make",
    badge: "NEW",
    setup(ctx) {
      KP.css("zoopaint", `
        /* ① 고르기 */
        .zpChoose{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(130px,19vw,210px),1fr));gap:clamp(10px,1.8vw,18px);padding:8px clamp(12px,2vw,22px) 20px;align-content:start}
        .zpCard{position:relative;background:#fff;border-radius:26px;padding:10px 8px 8px;box-shadow:0 7px 0 rgba(47,58,102,.12);display:flex;flex-direction:column;align-items:center;gap:2px;animation:cardIn .4s backwards;animation-delay:calc(var(--i)*35ms)}
        .zpCard:active{transform:translateY(5px)}
        .zpCard .zpThumb{width:100%;aspect-ratio:200/150}
        /* 태블릿 가로: 카드를 7칸으로 → 아래에 숨어 있던 3D 인형도 밀지 않고 바로 보임 (2026-12-24) */
        @media (orientation:landscape) and (min-height:500px){.zpChoose{grid-template-columns:repeat(auto-fill,minmax(clamp(124px,11.4vw,190px),1fr));gap:14px}}
        .zpCard b{font-weight:400;font-size:clamp(17px,2.4vw,22px)}
        .zpDraft{position:absolute;top:-6px;right:-4px;background:var(--sun);font-size:13px;padding:3px 8px;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.12)}
        /* ② 색칠 */
        .zpWork{flex:1;min-height:0;display:grid;gap:10px;padding:2px 12px 12px;grid-template-areas:"paper" "pal" "act";grid-template-rows:minmax(0,1fr) auto auto}
        .zpPaper{grid-area:paper;position:relative;min-height:0;background:radial-gradient(circle at 50% 42%,#fff 55%,#f1f9ff);border-radius:30px;box-shadow:0 8px 0 rgba(47,58,102,.12);touch-action:none;overflow:hidden}
        .zpPaper > svg{position:absolute;inset:2%;width:96%;height:96%}
        .zpPaper .fb{transition:fill .15s;stroke-width:3.2px}
        .zpPaper.fly svg{transition:transform .9s cubic-bezier(.5,-0.3,.7,1),opacity .9s;transform:translate(0,-110%) scale(.3) rotate(-12deg);opacity:0}
        .zpPal{grid-area:pal;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-content:center}
        .zpSp{font-size:22px;width:44px;height:44px;border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.14);display:flex;align-items:center;justify-content:center;flex:0 0 auto}
        .zpSp.sel{border-color:var(--ink);transform:scale(1.15)}
        .zpSp.myPaint{position:relative;border-color:#ffe7a3}
        .zpSp.myPaint.sel{border-color:var(--ink)}
        .zpSp.myPaint .tag{position:absolute;right:-10px;top:-10px;font-size:17px;line-height:1;pointer-events:none}
        .zpSep{flex:0 0 100%;height:3px;border-radius:3px;background:repeating-linear-gradient(90deg,#c9d2e6 0 6px,transparent 6px 11px)}
        .zpAct{grid-area:act;display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
        .zpB{background:#fff;border-radius:20px;box-shadow:0 6px 0 rgba(47,58,102,.13);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 10px;min-width:70px;font-size:14px;line-height:1.1}
        .zpB .e{font-size:30px}
        .zpB:active{transform:translateY(4px)}
        .zpB.send{background:var(--cat);color:#fff;box-shadow:0 6px 0 color-mix(in srgb,var(--cat) 60%,#000);min-width:110px}
        .zpSpark{position:absolute;pointer-events:none;font-size:30px;animation:zpSpark .6s forwards;z-index:2}
        .zpLive{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
        /* 🧸 3D 인형 도안 */
        .zpDollHead{grid-column:1/-1;font-size:clamp(18px,2.4vw,24px);color:#7a4a1e;display:flex;align-items:center;gap:6px;padding:6px 4px 0}
        .zpDollHead::after{content:"";flex:1;height:3px;border-radius:3px;background:repeating-linear-gradient(90deg,#e6c99a 0 8px,transparent 8px 14px)}
        .zpCard.zpDoll{background:linear-gradient(180deg,#fff 60%,#fff4dc)}
        .zpCard.zpDoll .zpThumb img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
        .zpPaper .dollPaper{position:absolute;touch-action:none;z-index:1}
        .zpPaper .dollPaper .lyr{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
        .zpPaper.fly .dollPaper{transition:transform .9s cubic-bezier(.5,-0.3,.7,1),opacity .9s;transform:translate(0,-110%) scale(.3) rotate(-12deg);opacity:0}
        .zpWait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:72px;animation:bob 1.2s ease-in-out infinite}
        .zpTools{flex:0 0 100%;display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap;grid-column:1/-1;margin-bottom:2px}
        .zpTool{background:#fff;border-radius:16px;box-shadow:0 4px 0 rgba(47,58,102,.13);padding:4px 8px;display:flex;flex-direction:column;align-items:center;font-size:12px;line-height:1.1;min-width:52px}
        .zpTool .e{font-size:26px}
        .zpTool.sel{background:#ffe79a;box-shadow:0 0 0 3px var(--ink),0 4px 0 rgba(47,58,102,.13)}
        .zpSize{width:40px;height:40px;border-radius:50%;background:#fff;box-shadow:0 3px 0 rgba(47,58,102,.13);display:flex;align-items:center;justify-content:center}
        .zpSize i{display:block;border-radius:50%;background:var(--ink)}
        .zpSize.sel{background:#ffe79a;box-shadow:0 0 0 3px var(--ink)}
        .zpTools.noSize .zpSize{display:none}
        @keyframes zpSpark{to{transform:translateY(-34px) scale(.4);opacity:0}}
        /* 가로 화면(태블릿): 색은 왼쪽, 버튼은 오른쪽 세로줄 → 그림판이 높이를 다 씀 */
        @media (orientation:landscape) and (min-height:500px){
          .zpWork{grid-template-areas:"pal paper act";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);padding:2px 14px 14px;gap:14px}
          /* (2026-11-09 2라운드) 색 44 → 64px: 2칸 → 3칸 줄 (줄 수가 줄어 높이 안에 들어감), 도구·굵기도 64px */
          .zpPal{display:grid;grid-template-columns:repeat(3,auto);gap:10px 10px;align-content:center;overflow-y:auto;padding:4px}
          .zpPal.mine3{grid-template-columns:repeat(3,auto)}
          .zpSep{grid-column:1/-1;height:3px}
          .zpSp{width:clamp(56px,7.8vh,64px);height:clamp(56px,7.8vh,64px);font-size:26px}
          .zpTools{display:grid;grid-template-columns:repeat(3,auto);justify-content:center}
          .zpTool{min-width:64px;min-height:64px;justify-content:center;padding:4px 6px}
          .zpSize{width:64px;height:64px}
          .zpAct{flex-direction:column;flex-wrap:nowrap;justify-content:center}
          .zpB{min-width:96px;padding:8px 10px;font-size:15px}
          .zpB .e{font-size:34px}
          .zpB.send{min-width:96px;padding:12px 10px}
        }
        /* 폰 가로(키 작은 가로 화면, 2026-11-09): 예전엔 세로용 쌓기 배치라 그림판이 73px 로 찌그러짐
           → 색·도구는 왼쪽(색 6칸씩 3줄, 내 물감이 있거나 아주 작은 폰이면 그 칸만 위아래로 밀기), 단추는 오른쪽 2줄, 그림판이 높이를 다 씀 */
        @media (orientation:landscape) and (max-height:500px){
          .zpWork{grid-template-areas:"pal paper act";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);padding:0 10px 8px;gap:10px}
          .zpPal{display:grid;grid-template-columns:repeat(6,auto);gap:6px;align-content:start;justify-content:center;overflow-y:auto;overscroll-behavior:contain;padding:4px 4px 8px}
          .zpSep{grid-column:1/-1;height:3px}
          .zpSp{width:64px;height:64px;font-size:24px;border-width:3px}
          .zpSp.sel{transform:scale(1.06)}
          /* (2026-11-09 2라운드) 색 50 → 64px: 도구 3개 + 굵기 3개를 한 줄(6칸)로 모아 색 3줄과 같은 폭으로 → 높이 안에 다 들어감 */
          .zpTools{display:grid;grid-template-columns:repeat(6,64px);gap:6px;margin-bottom:0}
          .zpTool{min-width:0;min-height:64px;justify-content:center;padding:3px 2px;font-size:10.5px}
          .zpTool .e{font-size:24px}
          .zpSize{width:64px;height:64px;border-radius:18px}
          .zpAct{display:grid;grid-template-columns:repeat(2,minmax(64px,auto));grid-auto-rows:minmax(64px,1fr);align-content:center;gap:6px}
          .zpB{min-width:64px;padding:4px 4px;font-size:12px}
          .zpB span{word-break:keep-all;text-align:center}
          .zpB .e{font-size:28px}
          .zpB.send{grid-column:1/-1;min-width:0}
        }
        @media (orientation:landscape) and (max-height:500px) and (max-width:720px){
          .zpPal{grid-template-columns:repeat(4,auto)}
          .zpSp{width:min(14vh,48px);height:min(14vh,48px)}
          .zpTools{grid-template-columns:repeat(3,1fr)}
          .zpTool,.zpSize{min-height:56px;height:56px;width:auto}
        }
        /* 태블릿 세로(큰 세로 화면): 폰 크기 그대로라 작던 색·도구·단추를 크게 */
        @media (orientation:portrait) and (min-width:700px){
          .zpPal{gap:10px}
          .zpSp{width:64px;height:64px;font-size:28px}
          .zpTools{gap:10px}
          .zpTool{min-width:80px;min-height:72px;justify-content:center;font-size:14px}
          .zpTool .e{font-size:32px}
          .zpSize{width:64px;height:64px}
          .zpAct{gap:12px}
          .zpB{min-width:104px;min-height:84px;font-size:16px}
          .zpB .e{font-size:36px}
          .zpB.send{min-width:150px}
        }
        /* 폰처럼 좁은 세로 화면 */
        /* (2026-11-08) 손가락이 닿기 쉽게: 색 36→최대 52px(키 작은 폰은 조금 작게), 도구·굵기 52px 이상, '보내기' 글자는 낱말 단위로 줄바꿈 */
        @media (max-width:500px){
          .zpSp{width:clamp(42px,min(6.2vh,calc((100vw - 80px) / 6)),52px);height:clamp(42px,min(6.2vh,calc((100vw - 80px) / 6)),52px);font-size:22px;border-width:3px}
          .zpTools{gap:5px}
          .zpTool{min-width:52px;min-height:clamp(48px,6.4vh,56px);justify-content:center;padding:3px 4px;font-size:11px}
          .zpTool .e{font-size:24px}
          .zpSize{width:clamp(44px,min(6.2vh,calc((100vw - 80px) / 6)),52px);height:clamp(44px,min(6.2vh,calc((100vw - 80px) / 6)),52px)}
          .zpPal{gap:6px 5px}
          .zpAct{gap:5px}
          .zpB{min-width:64px;flex:1 1 0;min-height:clamp(64px,7.6vh,66px);padding:5px 2px;font-size:12.5px}
          .zpB span{word-break:keep-all}
          .zpB .e{font-size:26px}
          .zpB.send{min-width:64px;flex:1.3 1 0}
        }
        /* 아주 좁은 폰(360px): 아래 단추 5개(64px)가 한 줄에 들어가게 양옆 여백·간격만 줄임 */
        @media (max-width:370px){ .zpWork{padding-left:1px;padding-right:1px} .zpAct{gap:3px} }
      `);
      const choose = U.el("div", "zpChoose");
      const work = U.el("div", "zpWork");
      const paper = U.el("div", "zpPaper");
      const pal = U.el("div", "zpPal");
      const act = U.el("div", "zpAct");
      work.append(paper, pal, act);
      ctx.body.append(choose, work);
      Object.assign(ctx, { choose, work, paper, pal, act, drafts: {}, undo: [], pp: {}, tool: "brush", size: 1 });
      const SIZES = [4, 8, 14]; // 붓 굵기 (도안 단위)
      const DSIZES = [16, 30, 52]; // 🧸 인형 도안 붓 굵기 (도안 1024 칸 기준)
      /** 🧸 인형 칠하기: 지금 고른 도구·색·굵기를 그림판에 */
      ctx.syncDoll = () => {
        const P = ctx.dollP;
        if (!P) return;
        P.st.tool = ctx.tool === "fill" ? "fill" : ctx.tool === "erase" ? "erase" : "brush";
        P.st.size = DSIZES[ctx.size] || 30;
        P.st.color = ctx.paint.kind === "color" ? ctx.paint.color : ctx.paint.base || "#5cc6ff";
      };

      /* 색 + 특수 색 */
      ctx.paint = { kind: "color", color: COLORS[0] };
      const sw = [];
      const sel = (b) => {
        sw.forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
        ctx.syncDoll();
      };
      // 팔레트: 내 물감(물감 실험실에서 담은 색, 최근 6개)을 맨 앞에 🎨 표시로 → 색칠 화면에 들어올 때마다 다시 그림
      ctx.renderPal = () => {
        pal.innerHTML = "";
        sw.length = 0;
        const mine = KP.paint
          ? KP.paint.mine().map((m) => ({ hex: m.hex.toLowerCase(), n: m.n })).filter((m) => !COLORS.includes(m.hex)).slice(0, 6)
          : [];
        pal.classList.toggle("mine3", mine.length > 2);
        // 도구: 크레파스(직접 칠하기) · 붓기(부위 한 번에) · 지우개 + 굵기
        const tools = U.el("div", "zpTools" + (ctx.tool === "fill" ? " noSize" : ""));
        [["brush", "🖍️", "크레파스", "crayon"], ["fill", "🪣", "붓기", "bucket"], ["erase", "🧽", "지우개", "eraser"]].forEach(([k, em, nm, ui]) => {
          const b = U.btn(KP.ui(ui, em) + "<span>" + nm + "</span>", "zpTool" + (ctx.tool === k ? " sel" : ""));
          b.addEventListener("click", () => {
            ctx.tool = k;
            KP.audio.sfx("tap");
            KP.voice.say(nm + "!");
            ctx.renderPal();
          });
          tools.appendChild(b);
        });
        SIZES.forEach((w, k) => {
          const b = U.btn('<i style="width:' + (6 + k * 7) + "px;height:" + (6 + k * 7) + 'px"></i>', "zpSize" + (ctx.size === k ? " sel" : ""));
          b.addEventListener("click", () => {
            ctx.size = k;
            KP.audio.sfx("tap");
            ctx.renderPal();
          });
          tools.appendChild(b);
        });
        pal.appendChild(tools);
        // 🧸 인형은 단색만 (무늬 붓 없음) — 무늬를 고르고 있었으면 그 바탕색으로
        if (ctx.doll && ctx.paint.kind !== "color") ctx.paint = { kind: "color", color: COLORS.includes(ctx.paint.base) ? ctx.paint.base : COLORS[0] };
        // 물감 실험실에서 '칠하러 가기'로 왔으면 방금 담은 내 물감을 골라 둠 (한 번만)
        const pk = KP.paint && KP.paint.takePick ? KP.paint.takePick() : null;
        if (pk && mine.some((m) => m.hex === pk)) ctx.paint = { kind: "color", color: pk };
        const cur = ctx.paint.kind === "color" ? ctx.paint.color : null;
        if (cur && !COLORS.includes(cur) && !mine.some((m) => m.hex === cur)) ctx.paint = { kind: "color", color: COLORS[0] };
        mine.forEach((m) => {
          const b = U.el("button", "zpSp zpMine myPaint" + (ctx.paint.color === m.hex ? " sel" : ""), '<span class="tag">' + KP.E("🎨") + "</span>");
          b.style.background = m.hex;
          b.addEventListener("click", () => {
            ctx.paint = { kind: "color", color: m.hex };
            sel(b);
            if (ctx.tool === "erase") {
              ctx.tool = "brush";
              ctx.renderPal();
            }
            KP.audio.sfx("tap");
            KP.voice.say("내가 만든 " + (m.n || "물감"));
          });
          pal.appendChild(b);
          sw.push(b);
        });
        if (mine.length) pal.appendChild(U.el("span", "zpSep"));
        COLORS.forEach((c) => {
          const b = U.el("button", "zpSp" + (ctx.paint.kind === "color" && ctx.paint.color === c ? " sel" : ""));
          b.style.background = c;
          if (c === "#ffffff") b.style.borderColor = "#e3e7f2";
          b.addEventListener("click", () => {
            ctx.paint = { kind: "color", color: c };
            sel(b);
            KP.audio.sfx("tap");
            if (ctx.tool === "erase") {
              ctx.tool = "brush";
              ctx.renderPal();
            }
          });
          pal.appendChild(b);
          sw.push(b);
        });
        if (!ctx.doll) [["rainbow", "🌈", "무지개"], ["glitter", "✨", "반짝이"], ["dots", "⚪", "물방울 무늬"], ["stripes", "〰️", "줄무늬"]].forEach(([k, em, nm]) => {
          const b = U.el("button", "zpSp" + (ctx.paint.kind === k ? " sel" : ""), KP.E(em));
          b.style.background = k === "rainbow" ? "conic-gradient(#ff5b6e,#ffa14a,#ffe14d,#4fd37b,#3fb0ff,#9a6bff,#ff5b6e)" : k === "glitter" ? "linear-gradient(135deg,#ffd56b,#ff8ad8,#8ad1ff)" : "#fff";
          b.addEventListener("click", () => {
            const base = ctx.paint.kind === "color" ? ctx.paint.color : ctx.paint.base || "#5cc6ff";
            ctx.paint = { kind: k, base: base === "#ffffff" ? "#5cc6ff" : base };
            sel(b);
            if (ctx.tool === "erase") {
              ctx.tool = "brush";
              ctx.renderPal();
            }
            KP.audio.sfx("sparkle");
            KP.voice.say(nm + "!");
          });
          pal.appendChild(b);
          sw.push(b);
        });
        ctx.syncDoll();
      };
      ctx.renderPal();

      /* 버튼 (그림 + 짧은 이름) */
      const UIK = { "↩️": "undo", "🗑️": "trash" }; // 조작 단추만 스티커 아이콘
      const mk = (em, label, cls = "") => U.btn((UIK[em] ? KP.ui(UIK[em], em) : KP.E(em)) + "<span>" + label + "</span>", "zpB " + cls);
      const bBack = mk("🐾", "다른 동물");
      const bUndo = mk("↩️", "되돌리기");
      const bMagic = mk("🪄", "마법 색칠");
      const bClear = mk("🗑️", "처음부터");
      const bSend = mk("🦁", "동물원에 보내기", "send");
      act.append(bBack, bUndo, bMagic, bClear, bSend);
      ctx.bSend = bSend;
      bBack.addEventListener("click", () => {
        KP.audio.sfx("back");
        this.showChoose(ctx);
      });
      bUndo.addEventListener("click", () => {
        if (ctx.doll) {
          // 🧸 인형: 그림판이 두 층을 통째로 되돌림
          if (!ctx.dollP || !ctx.dollP.back()) return KP.audio.sfx("bad");
          KP.audio.sfx("slide");
          return;
        }
        const u = ctx.undo.pop();
        if (!u) return KP.audio.sfx("bad");
        const svg = paper.querySelector("svg");
        const back = (e) => {
          if (e.el) e.el.setAttribute("fill", e.prev);
          if (e.i !== undefined) {
            if (e.prevPaint) ctx.pp[e.i] = Object.assign({}, e.prevPaint, { cv: null });
            else delete ctx.pp[e.i];
            applyPaint(svg, ctx.pp, ctx.uid, e.i);
          }
        };
        (u.many || [u]).forEach(back);
        KP.audio.sfx("slide");
        if (ctx.saveSoon) ctx.saveSoon();
      });
      bMagic.addEventListener("click", () => {
        const pal2 = U.shuffle(COLORS.filter((c) => c !== "#3b3355" && c !== "#ffffff"));
        if (ctx.doll) {
          if (!ctx.dollP) return;
          ctx.dollP.magic(pal2); // 부위마다 다른 색 (크레파스 칠은 지움)
          KP.audio.sfx("sparkle");
          KP.voice.say("뾰로롱! 마법 색칠!");
          U.replay(paper, "jump");
          return;
        }
        const svg = paper.querySelector("svg");
        const byPart = {};
        // 크레파스 칠도 같이 덮음 (안 지우면 마법 색이 크레파스 아래에 가려지고, 쓰지 않는 그림이 저장됨)
        const many = [];
        svg.querySelectorAll(".fb").forEach((e, i) => {
          if (!byPart[e.dataset.p]) byPart[e.dataset.p] = Math.random() < 0.15 ? ensureDef(svg, ctx.uid, U.pick(["rainbow", "glitter", "dots"]), pal2[i % pal2.length]) : pal2[Object.keys(byPart).length % pal2.length];
          many.push({ el: e, prev: e.getAttribute("fill"), i, prevPaint: ctx.pp[i] ? { x: ctx.pp[i].x, y: ctx.pp[i].y, w: ctx.pp[i].w, h: ctx.pp[i].h, src: ctx.pp[i].src } : null });
          e.setAttribute("fill", byPart[e.dataset.p]);
        });
        ctx.undo.push({ many });
        ctx.pp = {};
        applyPaint(svg, ctx.pp, ctx.uid);
        KP.audio.sfx("sparkle");
        KP.voice.say("뾰로롱! 마법 색칠!");
        U.replay(paper, "jump");
        this.checkDone(ctx);
      });
      bClear.addEventListener("click", () => {
        if (ctx.doll) {
          if (!ctx.dollP) return;
          ctx.dollP.clear();
          ctx.toldDone = false;
          KP.audio.sfx("whoosh");
          return;
        }
        const svg = paper.querySelector("svg");
        const many = [];
        paper.querySelectorAll(".fb").forEach((e, i) => {
          many.push({ el: e, prev: e.getAttribute("fill"), i, prevPaint: ctx.pp[i] ? { x: ctx.pp[i].x, y: ctx.pp[i].y, w: ctx.pp[i].w, h: ctx.pp[i].h, src: ctx.pp[i].src } : null });
          e.setAttribute("fill", "#ffffff");
        });
        ctx.undo.push({ many });
        ctx.pp = {};
        applyPaint(svg, ctx.pp, ctx.uid);
        ctx.toldDone = false;
        KP.audio.sfx("whoosh");
        if (ctx.saveSoon) ctx.saveSoon();
      });
      bSend.addEventListener("click", () => this.send(ctx));

      /* 칠하기: 누른 곳 → 없으면 가까운 부위(최대 약 40px) */
      const partAt = (x, y) => {
        const hit = (px, py) => {
          const el = document.elementFromPoint(px, py);
          const fb = el && el.closest && el.closest(".fb");
          return fb && paper.contains(fb) ? fb : null;
        };
        let f = hit(x, y);
        if (f) return f;
        for (const r of [10, 20, 30, 42]) {
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            f = hit(x + Math.cos(a) * r, y + Math.sin(a) * r);
            if (f) return f;
          }
        }
        return null;
      };
      const idxOf = (t) => [...paper.querySelectorAll(".fb")].indexOf(t);
      const ppCopy = (i) => (ctx.pp[i] ? { x: ctx.pp[i].x, y: ctx.pp[i].y, w: ctx.pp[i].w, h: ctx.pp[i].h, src: ctx.pp[i].src } : null);
      const fillPart = (t, x, y, quiet) => {
        const svg = paper.querySelector("svg");
        const fill = ctx.paint.kind === "color" ? ctx.paint.color : ensureDef(svg, ctx.uid, ctx.paint.kind, ctx.paint.base);
        const i = idxOf(t);
        if (t.getAttribute("fill") === fill && !ctx.pp[i]) return;
        // 붓기는 그 부위 전체를 새로 칠함 (크레파스로 칠한 것도 덮음)
        ctx.undo.push({ el: t, prev: t.getAttribute("fill"), i, prevPaint: ppCopy(i) });
        if (ctx.undo.length > 80) ctx.undo.shift();
        t.setAttribute("fill", fill);
        if (ctx.pp[i]) {
          delete ctx.pp[i];
          applyPaint(svg, ctx.pp, ctx.uid, i);
        }
        KP.audio.note(U.pick(KP.audio.SCALE.slice(4, 11)), { inst: "marimba", dur: 0.3, vol: quiet ? 0.12 : 0.22 });
        const r = paper.getBoundingClientRect();
        const sp = U.el("div", "zpSpark", KP.E(ctx.paint.kind === "color" ? "✨" : "🌟"));
        sp.style.left = x - r.left - 15 + "px";
        sp.style.top = y - r.top - 22 + "px";
        paper.appendChild(sp);
        setTimeout(() => sp.remove(), 650);
        this.checkDone(ctx);
      };
      /* 크레파스·지우개: 획을 시작한 부위 안에만 칠해짐 (선 밖으로 안 나감) */
      let down = null, // 누르고 있는 손가락 pointerId (다른 손가락·손바닥은 무시)
        stroke = null;
      const live = () => {
        let c = paper.querySelector(".zpLive");
        if (!c) {
          c = U.el("canvas", "zpLive");
          paper.appendChild(c);
        }
        return c;
      };
      const toEl = (el, x, y) => new DOMPoint(x, y).matrixTransform(el.getScreenCTM().inverse());
      const liveDraw = () => {
        const c = live(),
          r = paper.getBoundingClientRect(),
          d = Math.min(devicePixelRatio || 1, 2);
        if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) {
          c.width = Math.round(r.width * d);
          c.height = Math.round(r.height * d);
        }
        const g = c.getContext("2d");
        const M = stroke.el.getScreenCTM();
        g.save();
        g.setTransform(d * M.a, d * M.b, d * M.c, d * M.d, d * (M.e - r.left), d * (M.f - r.top));
        g.clip(elPath(stroke.el));
        const pt = stroke.erase ? { kind: "color", color: "rgba(255,255,255,.92)" } : stroke.paint;
        if (pt.kind === "rainbow") pt._len = stroke.len;
        const len = drawStroke(g, stroke.pts, pt, stroke.width, stroke.drawn);
        if (pt.kind === "rainbow") stroke.len = len;
        stroke.drawn = stroke.pts.length;
        g.restore();
      };
      // 같은 부위를 빠르게 두 번 그으면, 그림을 다 불러오기 전에 두 번째 획을 그렸다가 덮여 사라지던 것 방지 → 불러오기를 함께 기다림
      const loadCv = (pp) =>
        pp.loading ||
        (pp.loading = new Promise((res) => {
          pp.cv = document.createElement("canvas");
          pp.cv.width = Math.max(1, Math.ceil(pp.w * PK));
          pp.cv.height = Math.max(1, Math.ceil(pp.h * PK));
          if (!pp.src) return res();
          const im = new Image();
          im.onload = () => {
            pp.cv.getContext("2d").drawImage(im, 0, 0, pp.cv.width, pp.cv.height);
            res();
          };
          im.onerror = () => res();
          im.src = pp.src;
        }));
      // 칠하는 중에 앱을 끄거나 다른 앱으로 가도 그림이 남게: 칠할 때마다 잠시 뒤 보관 + 화면을 떠나면 바로 보관
      let saveT = 0;
      const soon = () => {
        clearTimeout(saveT);
        saveT = setTimeout(() => ctx._active && this.keepCurrent(ctx), ctx.doll ? 3000 : 1500); // 인형 그림판은 그림이 커서 조금 더 모아서
      };
      ctx.saveSoon = soon;
      const now = () => {
        clearTimeout(saveT);
        if (ctx._active) this.keepCurrent(ctx);
      };
      document.addEventListener("visibilitychange", () => document.hidden && now());
      window.addEventListener("pagehide", now);
      const commit = async (st) => {
        const svg = paper.querySelector("svg");
        if (!svg || !st.el.isConnected) return;
        const i = st.i;
        if (st.erase && !ctx.pp[i]) {
          // 크레파스 칠이 없는 부위를 지우개로 문지른 경우: 지울 것 없음
          const c = paper.querySelector(".zpLive");
          if (c && !stroke) c.getContext("2d").clearRect(0, 0, c.width, c.height);
          return;
        }
        const prevPaint = ppCopy(i);
        let pp = ctx.pp[i];
        if (!pp) {
          const bb = st.el.getBBox(),
            pad = 3;
          pp = ctx.pp[i] = { x: +(bb.x - pad).toFixed(2), y: +(bb.y - pad).toFixed(2), w: +(bb.width + pad * 2).toFixed(2), h: +(bb.height + pad * 2).toFixed(2), src: "" };
        }
        await loadCv(pp);
        const g = pp.cv.getContext("2d");
        g.save();
        g.setTransform(PK, 0, 0, PK, -pp.x * PK, -pp.y * PK);
        g.clip(elPath(st.el));
        if (st.erase) g.globalCompositeOperation = "destination-out";
        const pt = st.erase ? { kind: "color", color: "#000" } : Object.assign({}, st.paint, { _len: 0 });
        drawStroke(g, st.pts, pt, st.width, 1);
        g.restore();
        pp.src = pp.cv.toDataURL("image/png");
        ctx.undo.push({ i, prevPaint });
        if (ctx.undo.length > 80) ctx.undo.shift();
        applyPaint(svg, ctx.pp, ctx.uid, i);
        const c = paper.querySelector(".zpLive");
        if (c && !stroke) c.getContext("2d").clearRect(0, 0, c.width, c.height);
        this.checkDone(ctx);
      };
      // 🧸 인형 그림판이 바뀌면(도안 크기에 맞춰) 다시 맞춤
      if (window.ResizeObserver) new ResizeObserver(() => ctx.dollP && this.fitDoll(ctx)).observe(paper);
      paper.addEventListener("pointerdown", (e) => {
        KP.audio.unlock();
        if (ctx.doll) return; // 🧸 인형은 그림판(doll.js)이 직접 받음
        e.preventDefault();
        if (down !== null) return;
        down = e.pointerId;
        try {
          paper.setPointerCapture(e.pointerId); // 밖에서 손을 떼도 pointerup 이 와서 down 이 풀림
        } catch (_) {}
        const t = partAt(e.clientX, e.clientY);
        if (!t) return;
        if (ctx.tool === "fill") return fillPart(t, e.clientX, e.clientY);
        const q = toEl(t, e.clientX, e.clientY);
        stroke = { el: t, i: idxOf(t), pts: [{ x: q.x, y: q.y }], paint: Object.assign({}, ctx.paint), width: SIZES[ctx.size] * (ctx.tool === "erase" ? 1.6 : 1), erase: ctx.tool === "erase", drawn: 0, len: 0 };
        liveDraw();
        KP.audio.note(U.pick(KP.audio.SCALE.slice(4, 11)), { inst: "marimba", dur: 0.2, vol: 0.12 });
      });
      paper.addEventListener("pointermove", (e) => {
        if (e.pointerId !== down || ctx.doll) return;
        if (ctx.tool === "fill") {
          // 쓱쓱 문질러 붓기
          const el = document.elementFromPoint(e.clientX, e.clientY);
          const t = el && el.closest && el.closest(".fb");
          if (t && paper.contains(t)) fillPart(t, e.clientX, e.clientY, true);
          return;
        }
        if (!stroke) return;
        const q = toEl(stroke.el, e.clientX, e.clientY);
        const l = stroke.pts[stroke.pts.length - 1];
        if (Math.hypot(q.x - l.x, q.y - l.y) < 0.8) return;
        stroke.pts.push({ x: q.x, y: q.y });
        if (stroke.pts.length > 4000) stroke.pts.shift();
        liveDraw();
      });
      const end = (e) => {
        if (e.pointerId !== down) return;
        down = null;
        if (!stroke) return;
        const st = stroke;
        stroke = null;
        commit(st);
      };
      ["pointerup", "pointercancel"].forEach((ev) => paper.addEventListener(ev, end));
    },
    /* 칠하던 그림 보관 (기기 저장 → 앱을 껐다 켜도 남음) */
    keepDraft(ctx, tid, svg, uid, paint) {
      ctx.drafts[tid] = { svg, uid, paint: paint || {} };
      KP.db.put("photos", { id: "zoodraft-" + tid, kind: "zoodraft", tid, svg, uid, paint: paint || {}, t: Date.now() });
    },
    /** 🧸 인형 칠하던 그림 보관: 채우기·크레파스 두 층 (PNG) — 키 "doll-<종>" */
    keepDollDraft(ctx, key, L) {
      ctx.drafts[key] = { fill: L.fill, cray: L.cray };
      KP.db.put("photos", { id: "zoodraft-" + key, kind: "zoodraft", tid: "doll", species: key.slice(5), fill: L.fill, cray: L.cray, t: Date.now() });
    },
    dropDraft(ctx, tid) {
      if (!tid) return;
      delete ctx.drafts[tid];
      KP.db.del("photos", "zoodraft-" + tid);
    },
    /** 지금 그림판의 그림을 보관(칠한 게 있으면) 또는 보관본 삭제(다 지웠으면) */
    keepCurrent(ctx) {
      if (ctx.doll) {
        // 🧸 인형: 바뀐 게 있을 때만 (그림 두 장을 PNG 로 만드는 데 시간이 걸림)
        const P = ctx.dollP;
        if (!P || !ctx.tid || ctx.sending || !ctx.dollDirty) return;
        ctx.dollDirty = false;
        if (!P.isEmpty()) this.keepDollDraft(ctx, ctx.tid, P.layers());
        else this.dropDraft(ctx, ctx.tid);
        return;
      }
      const cur = ctx.paper.querySelector("svg");
      if (!cur || !ctx.tid || ctx.sending) return;
      const paint = packPaint(ctx.pp);
      if ([...cur.querySelectorAll(".fb")].some((e) => !isWhite(e)) || Object.keys(paint).length) this.keepDraft(ctx, ctx.tid, plainSvg(cur), ctx.uid, paint);
      else this.dropDraft(ctx, ctx.tid);
    },
    /* ① 동물 고르기 */
    showChoose(ctx) {
      this.stash(ctx);
      ctx.work.style.display = "none";
      ctx.choose.style.display = "";
      ctx.bubble.style.display = "";
      ctx.choose.innerHTML = "";
      const cards = ORDER.map((tid, i) => {
        const d = ctx.drafts[tid];
        // 썸네일은 무늬 id 를 바꿔 넣어야 그림판과 id 가 겹치지 않음(겹치면 무늬가 하얗게 보임)
        const th = d ? d.svg.split(d.uid).join("th" + tid).replace(/viewBox="[^"]*"/, 'viewBox="0 0 200 170"') : makeSvg(tid, "thumb" + tid, T[tid].sample);
        const c = U.btn('<div class="zpThumb">' + th + "</div><b>" + T[tid].name + "</b>", "zpCard");
        c.style.setProperty("--i", i);
        if (d) c.appendChild(U.el("span", "zpDraft", "칠하던 중"));
        c.addEventListener("click", () => {
          KP.audio.sfx("open");
          this.load(ctx, tid);
        });
        ctx.choose.appendChild(c);
        if (d && d.paint) applyPaint(c.querySelector("svg"), d.paint, "th" + tid);
        return c;
      });
      // 🧸 3D 인형 친구 8종 (칠하면 동물원에서 입체 인형이 됨)
      const D = DOLL();
      if (D) {
        ctx.choose.appendChild(U.el("div", "zpDollHead", KP.E("🧸") + " 3D 인형"));
        D.ORDER.forEach((sp, j) => {
          const key = "doll-" + sp;
          const c = U.btn('<div class="zpThumb"><img src="' + D.thumbUrl(sp) + '" alt="" draggable="false"></div><b>' + D.SPECIES[sp].name + "</b>", "zpCard zpDoll");
          c.style.setProperty("--i", ORDER.length + j);
          if (ctx.drafts[key]) c.appendChild(U.el("span", "zpDraft", "칠하던 중"));
          c.addEventListener("click", () => {
            KP.audio.sfx("open");
            this.load(ctx, key);
          });
          ctx.choose.appendChild(c);
        });
      }
      ctx.say("어떤 동물을 색칠할까요? 골라 보세요!");
      ctx.hint(() => cards[0], "색칠하고 싶은 동물을 콕 눌러요!");
    },
    /* 칠하던 그림 임시 보관 */
    stash(ctx) {
      this.keepCurrent(ctx);
      this.dropDoll(ctx);
      ctx.pp = {};
      ctx.paper.innerHTML = "";
      ctx.tid = null;
    },
    /** 🧸 인형 그림판 치우기 (그림판 4장 = 메모리 큼 → 바로 돌려줌) */
    dropDoll(ctx) {
      ctx._dTok = (ctx._dTok || 0) + 1; // 불러오던 중이면 그만
      if (ctx.dollP) ctx.dollP.destroy();
      ctx.dollP = null;
      ctx.doll = null;
      ctx.dollDirty = false;
      ctx.paper.classList.remove("doll");
    },
    /* ② 색칠 화면 */
    load(ctx, tid) {
      if (/^doll-/.test(tid)) return this.loadDoll(ctx, tid.slice(5));
      this.dropDoll(ctx);
      ctx.tid = tid;
      ctx.undo = [];
      ctx.toldDone = false;
      ctx.paper.classList.remove("fly");
      const d = ctx.drafts[tid];
      ctx.pp = {};
      if (d) {
        ctx.uid = d.uid;
        ctx.paper.innerHTML = d.svg;
        for (const [k, v] of Object.entries(d.paint || {})) ctx.pp[k] = { x: v.x, y: v.y, w: v.w, h: v.h, src: v.src };
        applyPaint(ctx.paper.querySelector("svg"), ctx.pp, ctx.uid);
      } else {
        ctx.uid = "z" + KP.newId();
        ctx.paper.innerHTML = makeSvg(tid, ctx.uid);
      }
      ctx.choose.style.display = "none";
      ctx.choose.innerHTML = "";
      ctx.renderPal(); // 실험실에서 새로 담아 온 내 물감도 바로 보이게
      ctx.work.style.display = "";
      ctx.bubble.style.display = "none"; // 그림판 공간 확보 (안내는 목소리로)
      // 도안 둘레 여백 잘라내기 → 동물이 그림판을 꽉 채움
      requestAnimationFrame(() => {
        const svg = ctx.paper.querySelector("svg");
        if (!svg) return;
        svg.setAttribute("viewBox", "0 0 200 170");
        try {
          const bb = svg.getBBox(),
            pad = 6;
          if (bb.width > 20) svg.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].map((v) => v.toFixed(1)).join(" "));
        } catch (e) {}
      });
      const nm = T[tid].name;
      ctx.instr = U.josa(nm, "을/를") + " 색칠해요! 색을 고르고 쓱쓱 칠해요.";
      KP.voice.say(ctx.instr);
      ctx.hint(() => ctx.paper.querySelector('.fb[fill="#ffffff"]') || ctx.bSend, "색을 고르고 그림을 콕 눌러 봐요!");
    },
    /* ②-🧸 3D 인형 색칠: 미리 구운 도안(doll.js) 위에 붓기·크레파스·지우개 */
    async loadDoll(ctx, sp) {
      const D = DOLL();
      if (!D || !D.ok(sp)) return this.showChoose(ctx);
      const key = "doll-" + sp;
      const reuse = ctx.dollP && ctx.doll === sp; // 나갔다 들어오면 그리던 그림판(되돌리기 포함) 그대로
      if (!reuse) this.dropDoll(ctx);
      ctx.tid = key;
      ctx.doll = sp;
      ctx.undo = [];
      ctx.toldDone = false;
      ctx.paper.classList.remove("fly");
      ctx.paper.classList.add("doll");
      ctx.choose.style.display = "none";
      ctx.choose.innerHTML = "";
      ctx.renderPal();
      ctx.work.style.display = "";
      ctx.bubble.style.display = "none";
      const nm = D.SPECIES[sp].name;
      if (!reuse) {
        ctx.paper.innerHTML = '<div class="zpWait">' + KP.E("🧸") + "</div>";
        const tok = ctx._dTok;
        let B;
        try {
          ({ B } = await D.load(sp));
        } catch (e) {
          if (tok !== ctx._dTok) return;
          KP.toast("인형 도안을 불러오지 못했어요");
          return this.showChoose(ctx);
        }
        if (tok !== ctx._dTok || ctx.tid !== key) return;
        ctx.paper.innerHTML = "";
        const P = (ctx.dollP = D.createPainter(ctx.paper, B));
        P.st.onChange = () => {
          ctx.dollDirty = true;
          this.checkDone(ctx);
        };
        P.st.onStroke = (k, e) => {
          if (k === "miss") return;
          KP.audio.note(U.pick(KP.audio.SCALE.slice(4, 11)), { inst: "marimba", dur: k === "fill" ? 0.3 : 0.2, vol: k === "fill" ? 0.22 : 0.12 });
          if (k !== "fill") return;
          const r = ctx.paper.getBoundingClientRect();
          const s = U.el("div", "zpSpark", KP.E("✨"));
          s.style.left = e.clientX - r.left - 15 + "px";
          s.style.top = e.clientY - r.top - 22 + "px";
          ctx.paper.appendChild(s);
          setTimeout(() => s.remove(), 650);
        };
        const d = ctx.drafts[key];
        if (d) await P.setLayers(d.fill, d.cray);
        if (tok !== ctx._dTok || ctx.dollP !== P) return;
        ctx.dollDirty = false;
        this.checkDone(ctx, true);
      }
      ctx.syncDoll();
      this.fitDoll(ctx);
      ctx.instr = U.josa(nm, "을/를") + " 색칠해요! 색을 고르고 쓱쓱 칠해요.";
      KP.voice.say(ctx.instr);
      ctx.hint(() => (ctx.dollP ? ctx.dollP.wrap : ctx.bSend), "색을 고르고 그림을 콕 눌러 봐요!");
    },
    /** 인형 도안을 그림판에 꽉 차게 (동물 둘레 여백은 잘라 냄) */
    fitDoll(ctx) {
      const P = ctx.dollP;
      if (!P) return;
      const pw = ctx.paper.clientWidth,
        ph = ctx.paper.clientHeight;
      if (!pw || !ph) return;
      const [x0, y0, x1, y1] = P.box,
        pad = 22 * P.B.f;
      const k = Math.min(pw / (x1 - x0 + pad * 2), ph / (y1 - y0 + pad * 2)),
        S = P.B.S;
      P.wrap.style.width = P.wrap.style.height = S * k + "px";
      P.wrap.style.left = pw / 2 - ((x0 + x1) / 2) * k + "px";
      P.wrap.style.top = ph / 2 - ((y0 + y1) / 2) * k + "px";
    },
    checkDone(ctx, quiet) {
      if (ctx.doll) {
        if (!ctx.dollP) return;
        if (!quiet && ctx.saveSoon) ctx.saveSoon();
        if (ctx.dollP.blank() === 0 && !ctx.toldDone) {
          ctx.toldDone = true;
          if (quiet) return;
          KP.voice.say("우와, 다 칠했다! 동물원에 보내 볼까?");
          U.replay(ctx.bSend, "jump");
          ctx.hint(() => ctx.bSend, "동물원에 보내기를 눌러요!");
        }
        return;
      }
      if (ctx.saveSoon) ctx.saveSoon(); // 칠할 때마다 잠시 뒤 자동 보관
      const left = [...ctx.paper.querySelectorAll(".fb")].filter((e, i) => isWhite(e) && !ctx.pp[i]).length;
      if (left === 0 && !ctx.toldDone) {
        ctx.toldDone = true;
        KP.voice.say("우와, 다 칠했다! 동물원에 보내 볼까?");
        U.replay(ctx.bSend, "jump");
        ctx.hint(() => ctx.bSend, "동물원에 보내기를 눌러요!");
      }
    },
    async send(ctx) {
      if (ctx.sending || !ctx.tid) return; // 두 번 눌러도 한 번만 저장
      if (ctx.doll) return this.sendDoll(ctx);
      const fbs = [...ctx.paper.querySelectorAll(".fb")];
      if (!fbs.some((e, i) => !isWhite(e) || ctx.pp[i])) {
        ctx.miss(ctx.bSend, "먼저 예쁘게 색칠해 봐요!", { soft: true });
        return;
      }
      const nPainted = fbs.filter((e, i) => !isWhite(e) || ctx.pp[i]).length; // 칠한 부위 수 (열쇠 별 기준)
      const svg = ctx.paper.querySelector("svg");
      // 동물원에서는 원래 도안 크기 기준으로 그림
      const vb = svg.getAttribute("viewBox");
      svg.setAttribute("viewBox", "0 0 200 170");
      const html = plainSvg(svg);
      svg.setAttribute("viewBox", vb);
      const item = { id: KP.newId(), kind: "zoo", tid: ctx.tid, uid: ctx.uid, svg: html, paint: packPaint(ctx.pp), t: Date.now(), date: KP.gate.monthDay() };
      ctx.sending = true; // 보내는 동안은 나가도 '칠하던 그림'으로 보관하지 않음
      const tid = ctx.tid;
      const saved = await KP.db.put("art", item);
      if (saved === false) {
        ctx.sending = false;
        KP.toast("저장하지 못했어요. 기기 저장공간을 확인해 주세요");
        ctx.miss(ctx.bSend, "앗, 저장이 안 됐어요. 다시 눌러 볼까요?", { soft: true });
        return;
      }
      this.dropDraft(ctx, tid);
      ctx.tid = null;
      ctx.undo = [];
      ctx.pp = {};
      KP.zooNew = item.id;
      ctx.paper.classList.add("fly");
      KP.audio.sfx("whoosh");
      // 열쇠 별: 부위를 3곳 이상(또는 절반 이상) 칠했을 때만 (한 부위만 칠하고 보내기 반복 방지)
      if (nPainted < Math.min(3, Math.ceil(fbs.length / 2))) ctx._fewChoice = true;
      const ok = await ctx.win({ msg: T[tid].name + " 출발!", big: true });
      ctx.paper.innerHTML = "";
      ctx.paper.classList.remove("fly");
      ctx.sending = false;
      if (ok) KP.open("zoo");
    },
    /** 🧸 인형 보내기: 3D 텍스처(JPEG, 768) + 정면 그림(PNG, 동물 모양으로 오림) 저장 */
    async sendDoll(ctx) {
      const P = ctx.dollP,
        sp = ctx.doll;
      if (!P) return;
      if (P.isEmpty()) {
        ctx.miss(ctx.bSend, "먼저 예쁘게 색칠해 봐요!", { soft: true });
        return;
      }
      ctx.sending = true; // 보내는 동안은 나가도 '칠하던 그림'으로 보관하지 않음
      let img = "",
        thumb = "";
      try {
        img = P.compose(768).toDataURL("image/jpeg", 0.86);
        thumb = P.cutout(320).toDataURL("image/png");
      } catch (e) {}
      const item = { id: KP.newId(), kind: "zoo", tid: "doll", species: sp, img, thumb, t: Date.now(), date: KP.gate.monthDay() };
      const saved = KP.safeImg(img) && KP.safeImg(thumb) ? await KP.db.put("art", item) : false;
      if (saved === false) {
        ctx.sending = false;
        KP.toast("저장하지 못했어요. 기기 저장공간을 확인해 주세요");
        ctx.miss(ctx.bSend, "앗, 저장이 안 됐어요. 다시 눌러 볼까요?", { soft: true });
        return;
      }
      const key = ctx.tid;
      ctx.dollDirty = false;
      this.dropDraft(ctx, key);
      ctx.tid = null;
      KP.zooNew = item.id;
      ctx.paper.classList.add("fly");
      KP.audio.sfx("whoosh");
      // 열쇠 별: 동물 도안과 같은 기준 — 큰 영역을 3곳 이상(또는 절반 이상) 칠했을 때만 (한 획만 칠하고 보내기 반복 방지, 2026-11-09)
      const nBig = P.bigRegions(),
        nDone = nBig - P.blank();
      if (nDone < Math.min(3, Math.ceil(nBig / 2))) ctx.fewChoice();
      const ok = await ctx.win({ msg: DOLL().SPECIES[sp].name + " 출발!", big: true });
      if (ctx.doll === sp && !ctx.tid) this.dropDoll(ctx);
      ctx.paper.innerHTML = "";
      ctx.paper.classList.remove("fly");
      ctx.sending = false;
      if (ok) KP.open("zoo");
    },
    async start(ctx) {
      if (!ctx.draftsLoaded) {
        // 앱을 다시 켰을 때 칠하던 그림 불러오기
        ctx.draftsLoaded = true;
        const list = (await KP.db.all("photos")).filter((x) => x.kind === "zoodraft" && (T[x.tid] || x.tid === "doll"));
        list.forEach((x) => {
          if (x.tid === "doll") {
            // 🧸 인형: 두 층 그림 (백업 파일로 들어온 값도 안전한 그림만)
            const fill = KP.safeImg(x.fill),
              cray = KP.safeImg(x.cray);
            if (DOLL() && DOLL().ok(x.species) && (fill || cray)) ctx.drafts["doll-" + x.species] = { fill, cray };
            return;
          }
          const svg = KP.sanitizeSvg(String(x.svg || "").replace(/^<div[^>]*>|<\/div>$/g, ""));
          if (svg) ctx.drafts[x.tid] = { svg, uid: String(x.uid || ""), paint: cleanPaint(x.paint) };
        });
        if (!ctx._active) return;
      }
      if (ctx.sending) {
        // 보내는 도중 나갔다 다시 들어온 경우
        ctx.sending = false;
        ctx.paper.innerHTML = "";
        ctx.paper.classList.remove("fly");
      }
      if (ctx.tid) this.load(ctx, ctx.tid);
      else this.showChoose(ctx);
    },
    stop(ctx) {
      // 나갔다 와도 칠하던 그림은 남겨 둠 (보내는 중인 그림 제외, 다 지운 그림은 보관본도 삭제)
      this.keepCurrent(ctx);
    },
  });

  /* =================================================================
     내 동물원 (2.5D)
     - 원근 바닥(소실점 잔디 줄무늬·흙길)·지평선 안개·먼 산/언덕
     - 나무·덤불·울타리·연못을 그라데이션 SVG 로 그려 입체감, 깊이(y)로 동물과 앞뒤 정렬
     - 아이가 칠한 색은 그대로 두고, 렌더할 때만 부위마다 빛(왼쪽 위)·그늘(오른쪽 아래) 덧칠
       (저장된 SVG 는 건드리지 않음)
     - 땅 그림자는 몸과 분리돼 깡충·폴짝 때 작아짐
  ================================================================= */
  const SHADE_DEFS =
    '<svg class="zDefs" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' +
    // 부위 입체 음영 (objectBoundingBox: 부위마다 자기 모양 기준)
    '<radialGradient id="zShG" cx=".38" cy=".3" r=".78" fx=".3" fy=".2">' +
    '<stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".22" stop-color="#fff" stop-opacity=".16"/>' +
    '<stop offset=".5" stop-color="#1a1040" stop-opacity="0"/><stop offset=".82" stop-color="#1a1040" stop-opacity=".16"/>' +
    '<stop offset="1" stop-color="#1a1040" stop-opacity=".32"/></radialGradient>' +
    // 뒤쪽 다리: 조금 더 어둡게 → 앞뒤 깊이
    '<radialGradient id="zShB" cx=".38" cy=".3" r=".78" fx=".3" fy=".2">' +
    '<stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".3" stop-color="#1a1040" stop-opacity=".14"/>' +
    '<stop offset="1" stop-color="#1a1040" stop-opacity=".42"/></radialGradient>' +
    // 나무
    '<radialGradient id="zLeaf" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b6ef7c"/><stop offset=".55" stop-color="#5fbf4a"/><stop offset="1" stop-color="#2f8a3a"/></radialGradient>' +
    '<radialGradient id="zLeaf2" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#9fe28a"/><stop offset=".6" stop-color="#3ea35a"/><stop offset="1" stop-color="#22703f"/></radialGradient>' +
    '<linearGradient id="zTrunk" x1="0" x2="1"><stop offset="0" stop-color="#b9824f"/><stop offset=".55" stop-color="#8a5a33"/><stop offset="1" stop-color="#5e3b1f"/></linearGradient>' +
    '<radialGradient id="zRock" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f1f3f7"/><stop offset=".6" stop-color="#b9c0cc"/><stop offset="1" stop-color="#7d8597"/></radialGradient>' +
    '<radialGradient id="zGShadow"><stop offset="0" stop-color="#1d4a12" stop-opacity=".42"/><stop offset=".6" stop-color="#1d4a12" stop-opacity=".18"/><stop offset="1" stop-color="#1d4a12" stop-opacity="0"/></radialGradient>' +
    // 울타리
    '<linearGradient id="zWood" x1="0" x2="1"><stop offset="0" stop-color="#f0bb78"/><stop offset=".5" stop-color="#d0904c"/><stop offset="1" stop-color="#9d6431"/></linearGradient>' +
    '<linearGradient id="zRail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eab06c"/><stop offset="1" stop-color="#a86d37"/></linearGradient>' +
    // 연못
    '<radialGradient id="zWater" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#8fdcff"/><stop offset=".6" stop-color="#4fb4ec"/><stop offset="1" stop-color="#2a7fc4"/></radialGradient>' +
    '<linearGradient id="zSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e2b0"/><stop offset="1" stop-color="#c9a76a"/></linearGradient>' +
    '<radialGradient id="zPad" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#9be27a"/><stop offset="1" stop-color="#3f9a3c"/></radialGradient>' +
    "</defs></svg>";

  // 먼 산·언덕 (지평선 위 띠, 가로로 늘려도 괜찮은 모양)
  const FAR_SVG =
    '<svg class="zFar" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="zHillG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3e48d"/><stop offset="1" stop-color="#a2dc7f"/></linearGradient></defs>' +
    '<path d="M0 20 L0 9 Q8 3 16 8 Q24 1 34 7 Q44 2 52 8 Q62 0 72 6 Q82 2 90 8 Q96 5 100 7 L100 20Z" fill="#b9dcf0"/>' +
    '<path d="M0 20 L0 10 Q10 6 18 10 Q30 4 40 9 Q52 5 62 10 Q74 4 86 9 Q94 6 100 9 L100 20Z" fill="#a9d7ea" opacity=".8"/>' +
    '<path d="M0 20 L0 14 Q15 8 30 13 Q45 17 58 12 Q75 7 100 13 L100 20Z" fill="url(#zHillG)"/></svg>';

  // 원근 바닥: 소실점으로 모이는 잔디 줄무늬 + 흙길 + 지평선 안개
  function groundSvg() {
    let s = '<svg class="zGround" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<linearGradient id="zGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6e38e"/><stop offset=".35" stop-color="#97d46c"/><stop offset="1" stop-color="#6cbd4c"/></linearGradient>' +
      '<linearGradient id="zPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe0b4"/><stop offset="1" stop-color="#d9b676"/></linearGradient>' +
      '<linearGradient id="zHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eefaff" stop-opacity=".7"/><stop offset="1" stop-color="#eefaff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="zNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4a12" stop-opacity="0"/><stop offset="1" stop-color="#1d4a12" stop-opacity=".16"/></linearGradient>' +
      '</defs><rect width="100" height="100" fill="url(#zGr)"/>';
    const k = 60 / 160; // 소실점 (50,-60)
    for (let i = -12; i < 12; i += 2) {
      const b0 = 50 + i * 9, b1 = 50 + (i + 1) * 9;
      s += '<polygon points="' + (50 + (b0 - 50) * k).toFixed(2) + ",0 " + (50 + (b1 - 50) * k).toFixed(2) + ",0 " + b1 + ",100 " + b0 + ',100" fill="#fff" opacity=".07"/>';
    }
    s += '<path d="M46.5 0 Q41 42 24 100 L50 100 Q51 44 52.5 0 Z" fill="url(#zPath)" stroke="#c8a463" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
    s += '<rect width="100" height="22" fill="url(#zHaze)"/><rect y="70" width="100" height="30" fill="url(#zNear)"/></svg>';
    return s;
  }

  // 소품 (나무·덤불·바위·꽃) — viewBox 0 0 100 120, 발바닥 = (50,112)
  const outlineBlobs = (cs, fill, ink) =>
    cs.map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + ink + '" stroke="' + ink + '" stroke-width="5"/>').join("") +
    cs.map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + fill + '"/>').join("");
  const PROP = {
    tree: () =>
      '<ellipse cx="50" cy="112" rx="34" ry="7" fill="url(#zGShadow)"/>' +
      '<path d="M43 112 L45 70 L55 70 L57 112 Z" fill="url(#zTrunk)" stroke="#4a2f1a" stroke-width="2.5" stroke-linejoin="round"/>' +
      outlineBlobs([[50, 38, 26], [30, 58, 20], [70, 58, 20], [50, 64, 22]], "url(#zLeaf)", "#2d6b2f") +
      '<ellipse cx="40" cy="30" rx="9" ry="6" fill="#fff" opacity=".28"/>',
    pine: () =>
      '<ellipse cx="50" cy="112" rx="28" ry="6" fill="url(#zGShadow)"/>' +
      '<rect x="45" y="88" width="10" height="24" rx="3" fill="url(#zTrunk)" stroke="#4a2f1a" stroke-width="2.5"/>' +
      [[96, 40, 70], [74, 32, 50], [52, 24, 30]].map((p) => '<path d="M50 ' + (p[2] - 6) + " L" + (50 + p[1]) + " " + p[0] + " Q50 " + (p[0] + 6) + " " + (50 - p[1]) + " " + p[0] + ' Z" fill="url(#zLeaf2)" stroke="#1f5a33" stroke-width="2.5" stroke-linejoin="round"/>').join("") +
      '<path d="M50 22 L40 44" stroke="#fff" stroke-width="3" opacity=".25" stroke-linecap="round"/>',
    bush: () =>
      '<ellipse cx="50" cy="112" rx="40" ry="7" fill="url(#zGShadow)"/>' +
      outlineBlobs([[30, 96, 16], [50, 88, 20], [70, 96, 16]], "url(#zLeaf)", "#2d6b2f") +
      '<circle cx="42" cy="84" r="3.5" fill="#ff7a96"/><circle cx="62" cy="92" r="3.5" fill="#ffd34d"/><circle cx="30" cy="98" r="3" fill="#fff"/>',
    rock: () =>
      '<ellipse cx="50" cy="112" rx="30" ry="6" fill="url(#zGShadow)"/>' +
      '<path d="M24 110 Q22 88 40 84 Q52 74 66 86 Q80 92 76 110 Z" fill="url(#zRock)" stroke="#5c6476" stroke-width="2.5" stroke-linejoin="round"/>',
    flower: () =>
      '<path d="M50 112 Q48 100 50 90" stroke="#3f9a3c" stroke-width="3" fill="none"/><ellipse cx="44" cy="104" rx="6" ry="3" fill="#5fbf4a" transform="rotate(-30 44 104)"/>' +
      [0, 72, 144, 216, 288].map((a) => '<circle cx="' + (50 + Math.cos((a * Math.PI) / 180) * 6).toFixed(1) + '" cy="' + (86 + Math.sin((a * Math.PI) / 180) * 6).toFixed(1) + '" r="5" fill="#ff8fb1" stroke="#c9507a" stroke-width="1.2"/>').join("") +
      '<circle cx="50" cy="86" r="4" fill="#ffd34d"/>',
    flower2: () =>
      '<path d="M50 112 Q52 100 50 92" stroke="#3f9a3c" stroke-width="3" fill="none"/>' +
      [0, 60, 120, 180, 240, 300].map((a) => '<ellipse cx="' + (50 + Math.cos((a * Math.PI) / 180) * 6).toFixed(1) + '" cy="' + (88 + Math.sin((a * Math.PI) / 180) * 6).toFixed(1) + '" rx="4.5" ry="4.5" fill="#fff" stroke="#c9c9de" stroke-width="1"/>').join("") +
      '<circle cx="50" cy="88" r="4" fill="#ffb23d"/>',
  };
  const propSvg = (k) => '<svg viewBox="0 0 100 120" aria-hidden="true">' + PROP[k]() + "</svg>";

  /** 저장된 SVG 에 렌더 전용 음영을 덧입힘 (아이 색·무늬 그대로, 저장본은 그대로) */
  function shadeSvg(str, paint) {
    const box = document.createElement("div");
    box.innerHTML = str;
    const svg = box.firstElementChild;
    if (!svg) return str;
    // 크레파스로 칠한 그림 끼워 넣기 (부위 모양으로 잘라서, 다리가 움직이면 같이 움직임)
    const pt = cleanPaint(paint);
    if (Object.keys(pt).length) applyPaint(svg, pt, "zp" + KP.newId());
    svg.querySelectorAll(".fb").forEach((e) => {
      const c = e.cloneNode(false);
      c.setAttribute("class", "zSh");
      c.removeAttribute("data-p");
      c.setAttribute("fill", e.closest(".l2,.l4") ? "url(#zShB)" : "url(#zShG)");
      // 칠 그림·테두리 뒤에 음영
      let after = e;
      while (after.nextElementSibling && /\bpp\b|\bppo\b/.test(after.nextElementSibling.getAttribute("class") || "")) after = after.nextElementSibling;
      after.after(c);
    });
    return box.innerHTML;
  }

  /* ---------- 동물 보관: 모두 보관하고 동물원에는 일부만 (나머지는 '집에서 쉬기') ----------
     item.rest: 집에서 쉬는 중 / item.outAt: 마지막으로 동물원에 나온 시각 / item.fav: 👑 단짝(자동으로 쉬러 가지 않음)
     예전 기록(필드 없음)은 '노는 중'. 동물원이 꽉 차면 오래 논 친구부터 쉬러 감(지우지 않음).
     영구 삭제는 부모 설정(동물원 정리)에서만. */
  const KEEP = (KP.zooKeep = {
    // 마당(땅·하늘)에 함께 놀 수 있는 수 — 태블릿 18 / 폰 12 (측정 후 조정), 연못(물고기)은 따로 5
    cap: () => (Math.min(screen.width, screen.height) >= 600 ? 18 : 12),
    POND: 5,
    async list() {
      // 3D 인형 친구는 그림(img: 3D 텍스처, thumb: 정면 그림)이 안전한 그림일 때만
      return (await KP.works.ofKind("zoo")).filter((x) => x && tOf(x) && (x.tid !== "doll" || (KP.safeImg(x.img) && KP.safeImg(x.thumb))));
    },
    outAt: (x) => x.outAt || x.t || 0,
    /** 저장 (실패하면 false — 실패를 무시하면 지운/쉬게 한 친구가 다음에 다시 나타남) */
    async save(x) {
      return (await KP.db.put("art", x)) !== false;
    },
    /** 넘친 만큼 오래 논 친구를 쉬게 함 (keep: 이번에 꼭 남길 id) → 쉬러 간 친구 목록 */
    async enforce(list, keep) {
      const rested = [];
      for (const pond of [false, true]) {
        const on = list.filter((x) => !x.rest && (tOf(x).move === "swim") === pond);
        let over = on.length - (pond ? KEEP.POND : KEEP.cap());
        if (over <= 0) continue;
        // 단짝이 아닌 친구가 먼저, 단짝만으로도 넘치면 오래 논 단짝부터 (아이가 모두 👑 해도 상한은 지킴)
        const cand = on.filter((x) => x.id !== keep).sort((a, b) => !!a.fav - !!b.fav || KEEP.outAt(a) - KEEP.outAt(b));
        for (const x of cand) {
          if (over <= 0) break;
          x.rest = true;
          if (await KEEP.save(x)) {
            rested.push(x);
            over--;
          } else x.rest = false;
        }
      }
      return rested;
    },
    /** 쉬기/놀기 바꾸기 → 실패면 null, 성공이면 (나가 놀면서) 대신 쉬러 간 친구 목록 */
    async setRest(x, rest, list) {
      const prev = { rest: x.rest, outAt: x.outAt };
      x.rest = !!rest;
      if (!rest) x.outAt = Date.now();
      if (!(await KEEP.save(x))) {
        Object.assign(x, prev);
        return null;
      }
      return rest ? [] : KEEP.enforce(list, x.id);
    },
    async setFav(x, fav) {
      const prev = x.fav;
      x.fav = !!fav;
      if (await KEEP.save(x)) return true;
      x.fav = prev;
      return false;
    },
  });
  /** 작은 그림(크레파스 칠 포함) — 동물 친구 집·부모 설정 동물원 정리에서 씀 */
  KP.zooThumb = (item) => {
    if (item && item.tid === "doll") return dollImg(item, "zDollTh");
    if (!document.querySelector(".zDefs")) document.body.insertAdjacentHTML("beforeend", SHADE_DEFS);
    return shadeSvg(freshSvg(item), item.paint);
  };
  /** 🧸 인형 친구 정면 그림 (아이가 칠한 그대로, 동물 모양으로 오린 것). 없으면 흰 인형 그림 */
  function dollImg(item, cls) {
    const src = KP.safeImg(item.thumb) || (DOLL() && DOLL().ok(item.species) ? DOLL().thumbUrl(item.species) : "");
    return '<img class="' + cls + '" src="' + src + '" alt="" draggable="false">';
  }

  KP.game({
    id: "zoo",
    icon: "🦁",
    name: "내 동물원",
    cat: "make",
    badge: "NEW",
    setup(ctx) {
      KP.css("zoo", `
        .zooW{flex:1;min-height:0;position:relative;margin:0 12px 10px;border-radius:26px;overflow:hidden;box-shadow:0 8px 0 rgba(47,58,102,.12);background:#9fd77a;isolation:isolate}
        .zSky{position:absolute;left:0;right:0;top:0;height:calc(var(--hz,34%) + 2px);background:linear-gradient(180deg,#6fc3f3 0%,#a9dcfa 55%,#e2f6ff 100%)}
        .zooW.night .zSky{background:linear-gradient(180deg,#141a46 0%,#2c3a78 60%,#4a5c9a 100%)}
        .zFar{position:absolute;left:0;width:100%;top:calc(var(--hz,34%) - 13%);height:13.4%;display:block}
        .zGround{position:absolute;left:0;width:100%;top:var(--hz,34%);height:calc(100% - var(--hz,34%));display:block}
        .zSun{position:absolute;right:7%;top:6%;width:clamp(56px,8vw,96px);height:clamp(56px,8vw,96px);display:flex;align-items:center;justify-content:center;font-size:clamp(40px,6vw,64px);z-index:9050;animation:bob 5s ease-in-out infinite;pointer-events:none}
        .zSun::before{content:"";position:absolute;inset:-45%;border-radius:50%;background:radial-gradient(circle,rgba(255,240,170,.75) 0%,rgba(255,240,170,.25) 40%,transparent 70%);z-index:-1}
        .zooW.night .zSun::before{background:radial-gradient(circle,rgba(220,230,255,.45) 0%,transparent 65%)}
        .zCloud{position:absolute;font-size:clamp(40px,7vw,80px);opacity:.95;animation:zCl 50s linear infinite;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(40,90,140,.18))}
        @keyframes zCl{from{transform:translateX(-30vw)}to{transform:translateX(110vw)}}
        .zooW.night .zCloud{opacity:.45}
        .zStar{position:absolute;line-height:1;pointer-events:none;z-index:9050}
        .zP{position:absolute;left:0;top:0;pointer-events:none;transform-origin:50% 100%}
        .zP svg{width:100%;height:100%;display:block;overflow:visible}
        .zProps{display:contents}
        .zFence{position:absolute;left:0;pointer-events:none}
        .zFence svg{display:block}
        .zPond{position:absolute;pointer-events:none;z-index:2}
        .zPond svg{display:block;overflow:visible}
        .zPond .zRip{transform-box:fill-box;transform-origin:50% 50%;animation:zRip 2.8s ease-in-out infinite}
        @keyframes zRip{0%{transform:scale(.6);opacity:.7}100%{transform:scale(1.25);opacity:0}}
        .zTint{position:absolute;inset:0;background:rgba(14,22,74,.36);pointer-events:none;z-index:9000;display:none}
        .zooW.night .zTint{display:block}
        .zVig{position:absolute;inset:0;pointer-events:none;z-index:8990;box-shadow:inset 0 0 60px rgba(20,60,30,.22);border-radius:inherit}
        .zSign{position:absolute;left:3%;top:calc(var(--hz,34%) - 21%);background:linear-gradient(180deg,#fff4cf,#f6dea0);border:4px solid #b9773a;border-radius:14px;padding:4px 12px;font-size:clamp(16px,2.4vw,24px);color:#7a4a1e;box-shadow:0 5px 0 #8a5528,0 9px 10px rgba(0,0,0,.18);z-index:8000;pointer-events:none}
        .zA{position:absolute;left:0;top:0;transform-origin:50% 100%;will-change:transform;cursor:pointer;touch-action:none}
        .zA .zLift,.zA .zIn,.zA .zBob{width:100%;height:100%}
        .zA .zIn{transition:transform .22s ease-in-out}
        .zA.left .zIn{transform:scaleX(-1)}
        .zA .zBob{transform-origin:50% 92%}
        .zA.walking .zBob{animation:zBob .21s ease-in-out infinite alternate}
        @keyframes zBob{from{transform:translateY(0) scale(1.02,.98)}to{transform:translateY(-4%) scale(.98,1.02)}}
        .zA.jump .zBob{animation:zJump .6s ease-out}
        @keyframes zJump{25%{transform:translateY(-6%) scale(1.08,.9)}45%{transform:translateY(-38%) scale(.94,1.08)}75%{transform:translateY(0) scale(1.1,.9)}}
        .zA.new .zBob{filter:drop-shadow(0 0 12px #fff6a8)}
        .zShadow{position:absolute;left:4%;right:4%;bottom:3%;height:18%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(20,50,10,.42) 0%,rgba(20,50,10,.2) 45%,rgba(20,50,10,0) 70%);transform:translateX(-5%)}
        .zA.jump .zShadow{animation:zShJ .6s ease-out}
        @keyframes zShJ{45%{transform:translateX(-5%) scale(.55);opacity:.55}}
        .zA .zSh{pointer-events:none}
        .zHeart{position:absolute;pointer-events:none;font-size:28px;animation:zHeart 1.2s ease-out forwards;z-index:9500}
        @keyframes zHeart{to{transform:translateY(-70px) scale(1.3);opacity:0}}
        .zTreat{position:absolute;font-size:clamp(30px,4.4vw,44px);line-height:1;pointer-events:none;transition:top .7s cubic-bezier(.4,1.6,.6,1);filter:drop-shadow(0 4px 2px rgba(20,50,10,.3))}
        .zBar{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:0 10px 12px;flex:0 0 auto}
        .zBar .btn{min-height:64px}
        @media (max-width:500px){.zBar{gap:8px}.zBar .btn{min-height:64px;padding-top:6px;padding-bottom:6px}}
        /* 단추 5개(🔍 찾기 놀이 추가, 2026-11-09 2라운드): 폰 세로는 3칸 2줄로 — 3줄이 되어 동물원이 작아지지 않게 */
        @media (max-width:500px) and (orientation:portrait){.zBar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.zBar .btn{padding-left:4px;padding-right:4px;font-size:clamp(13px,3.9vw,16px);line-height:1.15;word-break:keep-all;white-space:normal;text-align:center;gap:4px;min-width:0}}
        .zEmpty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;z-index:9700;font-size:clamp(20px,3vw,30px);color:#2f3a66;text-shadow:0 2px 0 #fff}
        .zDel{position:absolute;z-index:9999;background:#fff;border-radius:999px;padding:8px 14px;font-size:18px;box-shadow:0 4px 0 rgba(0,0,0,.15);color:#c62828}
        .z3Canvas{position:absolute;inset:0;width:100%;height:100%;display:none;touch-action:none;z-index:1}
        .zooW.mode3d .z3Canvas{display:block}
        .zooW.mode3d>.zSky,.zooW.mode3d>.zFar,.zooW.mode3d>.zGround,.zooW.mode3d>.zSun,.zooW.mode3d>.zStar,.zooW.mode3d>.zCloud,.zooW.mode3d>.zSign,.zooW.mode3d>.zPond,.zooW.mode3d>.zFence,.zooW.mode3d>.zProps,.zooW.mode3d>.zVig,.zooW.mode3d>.zTint,.zooW.mode3d>.zA,.zooW.mode3d>.zTreat{display:none}
        .z3Bg{position:absolute;inset:0;background-repeat:no-repeat;display:none;z-index:0;pointer-events:none;transition:filter .6s}
        .zooW.mode3d .z3Bg{display:block}
        .z3Bg.night{filter:brightness(.55) saturate(.8) hue-rotate(-8deg)}
        .z3BgBtn{position:absolute;left:10px;top:8px;z-index:9600;display:none;width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.9);font-size:30px;box-shadow:0 4px 0 rgba(0,0,0,.14);align-items:center;justify-content:center}
        .zooW.mode3d .z3BgBtn{display:flex}
        .z3Load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9600;background:rgba(255,255,255,.92);border-radius:999px;padding:8px 18px;font-size:clamp(17px,2.2vw,22px);color:#2f3a66;pointer-events:none}
        .zA.doll .zDoll{width:100%;height:100%;object-fit:contain;object-position:50% 100%;display:block;pointer-events:none}
        .zhPic .zDollTh{width:100%;height:100%;object-fit:contain;display:block}
        .z3Tip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:9600;background:rgba(255,255,255,.8);border-radius:999px;padding:4px 14px;font-size:clamp(13px,1.8vw,17px);color:#2f3a66;pointer-events:none;transition:opacity .6s;white-space:nowrap}
        .zCount{position:absolute;right:10px;top:8px;z-index:9600;background:#fff;border:4px solid #b9773a;border-radius:999px;padding:4px 14px;min-height:64px;min-width:72px;font-size:clamp(17px,2.2vw,21px);color:#5a3a1a;box-shadow:0 4px 0 #8a5528}
        .zCount.pulse{animation:zPulse 1s ease-in-out 4}
        @keyframes zPulse{50%{transform:scale(1.15)}}
        .zHouse{position:absolute;inset:0;z-index:9900;background:linear-gradient(180deg,#fff4dc,#ffe6b8);display:flex;flex-direction:column;border-radius:inherit}
        .zhTop{display:flex;align-items:center;gap:8px;padding:10px 12px 6px;flex-wrap:wrap}
        .zhTitle{font-size:clamp(20px,3vw,28px);color:#7a4a1e;flex:1 1 auto;white-space:nowrap}
        .zhClose{min-height:64px}
        .zhFilter{display:flex;gap:6px;padding:0 12px 6px;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}
        .zhFilter::-webkit-scrollbar{display:none}
        .zhF{flex:0 0 auto;min-width:64px;min-height:64px;border-radius:16px;background:#fff;border:3px solid #f0cf94;font-size:24px;padding:2px 8px}
        .zhF.sel{background:#ffd34d;border-color:#b9773a}
        .zhGrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(120px,17vw,170px),1fr));gap:12px;padding:6px 12px 16px;align-content:start}
        .zhCard{position:relative;border-radius:22px;border:4px solid #fff;padding:6px 4px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 5px 0 rgba(122,74,30,.25)}
        .zhCard.play{background:linear-gradient(180deg,#c8f0ff 0%,#c8f0ff 55%,#9fd77a 56%)}
        .zhCard.rest{background:linear-gradient(180deg,#5b4f8f,#8a7cc0)}
        .zhCard.rest .zhPic{opacity:.75}
        .zhPic{width:100%;aspect-ratio:200/170}
        .zhPic svg{width:100%;height:100%;display:block;overflow:visible}
        .zhState{font-size:clamp(14px,1.8vw,17px);background:rgba(255,255,255,.9);border-radius:999px;padding:1px 10px;color:#3b3355}
        .zhFav{position:absolute;right:4px;top:4px;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.85);font-size:30px;display:flex;align-items:center;justify-content:center;opacity:.45}
        .zhFav.on{opacity:1;background:#ffe27a}
        .zhCard.busy{pointer-events:none;opacity:.6}
        .zEmpty>div:not(.big-em){background:rgba(255,255,255,.92);border-radius:999px;padding:8px 22px;text-shadow:none} /* 밤 배경에서도 읽히게 */
        .zEmpty .btn{min-height:64px} /* (2026-11-09) 터치 64px 이상 */
        /* 🔍 찾기 놀이 카드 (2026-11-09 2라운드): 위 가운데 — 찾을 친구 그림·이름·진행 점 */
        .zFind{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:9650;background:#fff;border:4px solid #b9773a;border-radius:999px;padding:4px 16px 4px 10px;min-height:64px;display:flex;align-items:center;gap:8px;font-size:clamp(18px,2.4vw,24px);color:#5a3a1a;box-shadow:0 4px 0 #8a5528;white-space:nowrap}
        .zFind .e{font-size:1.9em}
        .zFind .pic{width:72px;height:60px;flex:0 0 auto}
        .zFind .pic svg,.zFind .pic img{width:100%;height:100%;object-fit:contain;display:block;overflow:visible}
        /* 💭 동물 친구의 부탁 (2026-12-24): 말풍선·흙 얼룩은 동물을 따라 transform 만 바뀜 (프레임 부담 없게 그림자 흐림·필터 없음) */
        .zWant{position:absolute;left:0;top:0;width:92px;height:92px;margin:-104px 0 0 -46px;z-index:9400;will-change:transform;pointer-events:none}
        .zWant .in{position:relative;width:100%;height:100%;border-radius:50%;background:#fff;border:4px solid #ff9ab5;display:flex;align-items:center;justify-content:center;font-size:54px;line-height:1;animation:popBig .5s}
        .zWant .in::after{content:"";position:absolute;left:50%;bottom:-17px;margin-left:-9px;border:9px solid transparent;border-top-color:#ff9ab5}
        .zWant .in.pulse{animation:zPulse .8s ease-in-out 2}
        .zMess{position:absolute;left:0;top:0;z-index:9300;will-change:transform;pointer-events:none}
        .zMess i{position:absolute;border-radius:48% 52% 60% 40%/55% 45% 55% 45%;background:#8a5a33;border:2px solid #6b4226;transition:opacity .2s}
        .zFoam{position:absolute;z-index:9350;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 30%,#dff3ff 60%,#a9dcf6);border:1px solid #9fd0ea;animation:zFoam .9s ease-out forwards}
        @keyframes zFoam{0%{transform:scale(.3)}40%{transform:scale(1)}100%{transform:translateY(-26px) scale(1.1);opacity:0}}
        .zFood{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:9640;display:flex;gap:14px;background:#fff6dc;border:4px solid #b9773a;border-radius:28px;padding:8px 12px}
        .zFood button{width:84px;height:84px;border-radius:22px;background:#fff;font-size:54px;line-height:1;display:flex;align-items:center;justify-content:center;touch-action:none;box-shadow:0 5px 0 rgba(122,74,30,.25)}
        .zFood button.right{background:#ffe27a;animation:zPulse 1s ease-in-out 3}
        .zCare{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:9280;pointer-events:none;display:flex;gap:4px;background:rgba(255,255,255,.88);border-radius:999px;padding:5px 14px;font-size:30px;line-height:1.1}
        .zCare span{opacity:.28;filter:grayscale(1)}
        .zCare span.on{opacity:1;filter:none}
        .zCare span.now{animation:popBig .6s}
        @media (max-height:500px){.zWant{width:72px;height:72px;margin:-82px 0 0 -36px}.zWant .in{font-size:42px}.zFood{bottom:4px;padding:4px 8px}.zFood button{width:66px;height:66px;font-size:42px}.zFind .pic{width:60px;height:50px}}
        @media (max-width:560px){.zCare{top:16px;font-size:24px;padding:4px 10px}.zFood{gap:10px}.zFood button{width:76px;height:76px}}
        .zFind i{font-style:normal;font-size:.75em;letter-spacing:2px;color:#e0a040}
        .zFind.ok{animation:popBig .5s}
        @media (max-width:560px){.zFind{top:auto;bottom:8px}} /* 폰 세로: 위 단추 아래에 두면 먼 친구들을 가려서 바닥 쪽으로 (2026-12-24) */
        .zBar .btn.on{background:#ffe27a}
        /* 폰 가로: 단추가 아래 2줄을 차지해 동물원이 160px 로 납작하던 것 → 단추를 오른쪽 2칸으로, 동물원이 높이를 다 씀 (2026-12-24) */
        @media (orientation:landscape) and (max-height:500px){
          .zooStage{flex-direction:row}
          .zooStage .zooW{margin:0 0 8px 10px;min-width:0}
          .zooStage .zBar{display:grid;grid-template-columns:repeat(2,78px);grid-auto-rows:minmax(64px,96px);gap:8px 6px;align-content:center;padding:0 10px 8px}
          .zooStage .zBar .btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:4px 2px;min-width:0;font-size:13px;line-height:1.1;white-space:normal;word-break:keep-all;text-align:center;border-radius:20px}
          .zooStage .zBar .btn:first-child{grid-column:1/-1}
          .zooStage .zBar .btn img{width:30px;height:30px}
        }
      `);
      if (!document.querySelector(".zDefs")) document.body.insertAdjacentHTML("beforeend", SHADE_DEFS);
      const W = U.el("div", "zooW");
      const bar = U.el("div", "zBar");
      ctx.body.classList.add("zooStage");
      ctx.body.append(W, bar);
      ctx.W = W;
      // 배경 (하늘·먼 산·원근 바닥은 고정, 소품·울타리·연못은 layout 에서 크기 맞춰 배치)
      W.innerHTML =
        '<div class="zSky"></div>' + FAR_SVG + groundSvg() +
        '<div class="zSun">' + KP.E("☀️") + "</div>" +
        Array.from({ length: 14 }, (_, i) => '<div class="zStar" style="left:' + ((i * 37) % 96 + 2) + "%;top:" + ((i * 13) % 22 + 2) + '%;font-size:' + (10 + (i % 3) * 5) + 'px">' + KP.E("✨") + "</div>").join("") +
        '<div class="zCloud" style="top:4%">' + KP.E("☁️") + '</div><div class="zCloud" style="top:13%;animation-duration:75s;animation-delay:-30s;font-size:clamp(30px,5vw,60px)">' + KP.E("☁️") + "</div>" +
        '<div class="zSign">' + KP.E("🎪") + " 우리 동물원</div>" +
        '<div class="zPond"></div><div class="zFence"></div><div class="zProps"></div>' +
        '<div class="zVig"></div><div class="zTint"></div>';
      // 오른쪽 위: 🏠 동물 친구 집 (노는 친구 수 · 쉬는 친구 수)
      ctx.count = U.btn("", "zCount");
      ctx.count.addEventListener("click", () => this.openHouse(ctx));
      W.appendChild(ctx.count);

      const bPaint = U.btn(KP.ui("brush", "🖌️") + " 새 친구 색칠하기", "btn primary");
      const bTreat = U.btn(KP.ui("apple", "🍎") + " 간식 주기", "btn");
      const bCall = U.btn(KP.ui("megaphone", "📣") + " 모두 모여라", "btn");
      const bMode = U.btn("", "btn");
      const bFind = U.btn(KP.ui("search", "🔍") + " 찾기 놀이", "btn");
      bar.append(bPaint, bTreat, bCall, bFind, bMode);
      ctx.bFind = bFind;
      ctx.bPaint = bPaint;
      ctx.bMode = bMode;
      bMode.addEventListener("click", () => {
        ctx.modeNow = ctx.use3d ? "2d" : "3d";
        KP.store.set("zooMode", ctx.modeNow);
        this.start(ctx);
      });
      bPaint.addEventListener("click", () => KP.open("zoopaint"));
      const houseOpen = () => !!U.$(".zHouse", W);
      bTreat.addEventListener("click", () => !houseOpen() && this.treats(ctx));
      bCall.addEventListener("click", () => !houseOpen() && this.callAll(ctx));
      bFind.addEventListener("click", () => !houseOpen() && (ctx.find ? this.findEnd(ctx, false) : this.findStart(ctx)));
      // 🏞️ 배경 바꾸기 (3D 동물원 — 날마다 바뀌고, 고른 배경은 그날 하루 기억)
      const bgB = U.btn(KP.ui("scene", "🏞️"), "z3BgBtn");
      W.appendChild(bgB);
      bgB.addEventListener("click", () => {
        if (!ctx.z3 || !ctx.use3d || houseOpen()) return;
        const ids = KP.zoo3d.BG_IDS,
          next = ids[(ids.indexOf(ctx.z3.bgId) + 1) % ids.length];
        KP.store.set("zoo3d:bg", { d: this.dayNo(), id: next });
        KP.audio.sfx("whoosh");
        U.$$(".zDel", W).forEach((e) => e.remove());
        ctx.z3.setBg(next);
      });
      // 찾는 친구·부탁하는 친구는 조금 빗나가도(또는 카드에 가려도) 그 친구로 — 3D·그림 동물원 같은 규칙
      W.addEventListener("pointerdown", (e) => this.touchFirst(ctx, e), true);
      W.addEventListener("pointermove", (e) => this.washMove(ctx, e), true);
      ["pointerup", "pointercancel"].forEach((ev) => window.addEventListener(ev, () => (ctx.rubAt = null)));
      // 빈 땅을 누르면 그곳에 간식
      W.addEventListener("pointerdown", (e) => {
        if (W.classList.contains("mode3d") || e.target.closest(".zA,.zDel,.zEmpty,.btn,.zCount,.zHouse,.zFind,.zFood")) return;
        const r = W.getBoundingClientRect();
        const x = e.clientX - r.left,
          y = e.clientY - r.top;
        const g = ctx.g;
        if (g && y > g.y0 - g.h * 0.06 && ctx.animals && ctx.animals.length) this.dropTreat(ctx, x, y);
      });
      // 화면 크기가 바뀌면(회전 등) 배경·동물 위치를 비율대로 다시 맞춤
      if (window.ResizeObserver) {
        let rt = 0;
        new ResizeObserver(() => {
          clearTimeout(rt);
          rt = setTimeout(() => ctx._active && !ctx.use3d && this.layout(ctx), 120);
        }).observe(W);
      }
    },
    /** 한국 날짜 번호 (배경이 날마다 바뀜) */
    dayNo: () => Math.floor((Date.now() + 9 * 3600e3) / 864e5),
    /** 오늘의 3D 배경: 오늘 고른 것 → 없으면 날짜 차례 */
    bgNow() {
      const ids = KP.zoo3d.BG_IDS,
        s = KP.store.get("zoo3d:bg", null),
        d = this.dayNo();
      return s && s.d === d && ids.includes(s.id) ? s.id : ids[d % ids.length];
    },
    /* --- 크기·지평선·연못·소품 배치 --- */
    layout(ctx) {
      const W = ctx.W,
        w = W.clientWidth,
        h = W.clientHeight;
      if (!w || !h) return;
      const old = ctx.g;
      if (old && old.w === w && old.h === h) return;
      const tall = w / h < 0.75;
      const hzf = tall ? 0.27 : 0.34;
      W.style.setProperty("--hz", hzf * 100 + "%");
      const hz = h * hzf,
        y0 = h * (hzf + 0.13),
        y1 = h * 0.95;
      const rx = Math.min(w * (tall ? 0.24 : 0.19), h * 0.3),
        ry = rx * (tall ? 0.46 : 0.38);
      const pond = { cx: w * (tall ? 0.7 : 0.76), cy: y0 + (y1 - y0) * (tall ? 0.8 : 0.74), rx, ry };
      pond.cy = Math.min(pond.cy, h - ry * 1.25);
      const g = (ctx.g = { w, h, hz, y0, y1, pond, base: U.clamp(Math.min(w, h * 1.5) * 0.2, 90, 200) });
      this.drawPond(ctx);
      this.drawFence(ctx);
      this.drawProps(ctx);
      // 동물 크기·위치 다시 맞춤
      if (old && ctx.animals) {
        const fx = w / old.w,
          fy = (v) => g.hz + ((v - old.hz) / (old.h - old.hz)) * (h - g.hz);
        for (const a of ctx.animals) {
          if (a.t.move === "swim") {
            const p = this.randPos(ctx, "swim");
            a.x = a.tx = p.x;
            a.y = a.ty = p.y;
          } else if (a.t.move === "fly") {
            a.x *= fx; a.tx *= fx;
            a.y = (a.y / old.h) * h; a.ty = (a.ty / old.h) * h;
          } else {
            a.x *= fx; a.tx *= fx;
            a.y = fy(a.y); a.ty = fy(a.ty);
          }
          this.sizeAnimal(ctx, a);
          this.place(ctx, a);
        }
      }
    },
    /** 깊이(y) → 크기 배율: 지평선 쪽은 작게, 앞쪽은 크게 */
    sc(ctx, y) {
      const g = ctx.g;
      return 0.34 + 0.78 * U.clamp((y - g.hz) / (g.y1 - g.hz), 0, 1);
    },
    inPond(ctx, x, y, m = 1) {
      const p = ctx.g.pond;
      const dx = (x - p.cx) / (p.rx * 1.12 * m),
        dy = (y - p.cy) / (p.ry * 1.35 * m);
      return dx * dx + dy * dy < 1;
    },
    crossPond(ctx, x0, y0, x1, y1) {
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        if (this.inPond(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return true;
      }
      return false;
    },
    drawPond(ctx) {
      const p = ctx.g.pond,
        el = U.$(".zPond", ctx.W);
      const R = p.rx * 1.1,
        Ry = p.ry * 1.22,
        Wv = R * 2,
        Hv = Ry * 2;
      el.style.left = p.cx - R + "px";
      el.style.top = p.cy - Ry + "px";
      let rocks = "";
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.2,
          rr = 0.92 + ((i * 7) % 3) * 0.03;
        const x = R + Math.cos(a) * R * rr,
          y = Ry + Math.sin(a) * Ry * rr;
        const s = (0.07 + ((i * 5) % 4) * 0.012) * R * (0.75 + 0.25 * Math.sin(a));
        rocks += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + s.toFixed(1) + '" ry="' + (s * 0.7).toFixed(1) + '" fill="url(#zRock)" stroke="#6d7588" stroke-width="1.5"/>';
      }
      const wx = p.rx * 0.9,
        wy = p.ry * 0.86;
      el.innerHTML =
        '<svg width="' + Wv + '" height="' + Hv + '" viewBox="0 0 ' + Wv + " " + Hv + '">' +
        '<ellipse cx="' + R + '" cy="' + (Ry + Ry * 0.08) + '" rx="' + R + '" ry="' + Ry + '" fill="rgba(29,74,18,.18)"/>' +
        '<ellipse cx="' + R + '" cy="' + Ry + '" rx="' + R * 0.97 + '" ry="' + Ry * 0.95 + '" fill="url(#zSand)"/>' +
        '<ellipse cx="' + R + '" cy="' + Ry + '" rx="' + wx + '" ry="' + wy + '" fill="url(#zWater)" stroke="#2a6fa8" stroke-width="2"/>' +
        // 먼 쪽 둑 그늘
        '<path d="M' + (R - wx) + " " + Ry + " A" + wx + " " + wy + " 0 0 1 " + (R + wx) + " " + Ry + " A" + wx + " " + wy * 0.72 + " 0 0 0 " + (R - wx) + " " + Ry + 'Z" fill="#1d5f99" opacity=".28"/>' +
        '<ellipse cx="' + (R - wx * 0.35) + '" cy="' + (Ry + wy * 0.25) + '" rx="' + wx * 0.28 + '" ry="' + wy * 0.1 + '" fill="#fff" opacity=".45"/>' +
        '<ellipse cx="' + (R + wx * 0.3) + '" cy="' + (Ry + wy * 0.5) + '" rx="' + wx * 0.15 + '" ry="' + wy * 0.06 + '" fill="#fff" opacity=".35"/>' +
        '<ellipse class="zRip" cx="' + R + '" cy="' + (Ry + wy * 0.1) + '" rx="' + wx * 0.45 + '" ry="' + wy * 0.42 + '" fill="none" stroke="#fff" stroke-width="2.5"/>' +
        // 연잎·연꽃
        '<ellipse cx="' + (R + wx * 0.45) + '" cy="' + (Ry - wy * 0.25) + '" rx="' + wx * 0.12 + '" ry="' + wy * 0.12 + '" fill="url(#zPad)" stroke="#2d6b2f" stroke-width="1.5"/>' +
        '<path d="M' + (R + wx * 0.45) + " " + (Ry - wy * 0.25) + " l" + wx * 0.12 + " " + -wy * 0.04 + " l0 " + wy * 0.08 + ' z" fill="#4f9fd9"/>' +
        '<ellipse cx="' + (R - wx * 0.6) + '" cy="' + (Ry + wy * 0.05) + '" rx="' + wx * 0.11 + '" ry="' + wy * 0.11 + '" fill="url(#zPad)" stroke="#2d6b2f" stroke-width="1.5"/>' +
        '<circle cx="' + (R - wx * 0.6) + '" cy="' + (Ry - wy * 0.02) + '" r="' + Math.max(3, wx * 0.035) + '" fill="#ff8fb1" stroke="#c9507a" stroke-width="1"/>' +
        rocks + "</svg>";
    },
    drawFence(ctx) {
      const g = ctx.g,
        el = U.$(".zFence", ctx.W);
      const fh = U.clamp(g.h * 0.075, 26, 64),
        w = g.w;
      const bottom = g.hz + g.h * 0.035;
      el.style.top = bottom - fh + "px";
      el.style.width = w + "px";
      el.style.zIndex = Math.round(bottom);
      const gap = U.clamp(fh * 1.15, 28, 60);
      let s = '<svg width="' + w + '" height="' + fh + '" viewBox="0 0 ' + w + " " + fh + '">';
      s += '<rect x="0" y="' + fh * 0.84 + '" width="' + w + '" height="' + fh * 0.16 + '" fill="rgba(29,74,18,.18)"/>';
      s += '<rect x="0" y="' + fh * 0.28 + '" width="' + w + '" height="' + fh * 0.14 + '" rx="3" fill="url(#zRail)" stroke="#7a4a1e" stroke-width="1.5"/>';
      s += '<rect x="0" y="' + fh * 0.58 + '" width="' + w + '" height="' + fh * 0.14 + '" rx="3" fill="url(#zRail)" stroke="#7a4a1e" stroke-width="1.5"/>';
      const pw = fh * 0.22;
      for (let x = gap * 0.4; x < w; x += gap)
        s += '<path d="M' + (x - pw / 2) + " " + fh * 0.9 + " L" + (x - pw / 2) + " " + fh * 0.12 + " L" + x + " 1 L" + (x + pw / 2) + " " + fh * 0.12 + " L" + (x + pw / 2) + " " + fh * 0.9 + ' Z" fill="url(#zWood)" stroke="#7a4a1e" stroke-width="1.5" stroke-linejoin="round"/>';
      el.innerHTML = s + "</svg>";
    },
    drawProps(ctx) {
      const g = ctx.g,
        box = U.$(".zProps", ctx.W);
      box.innerHTML = "";
      const big = Math.min(g.w * 0.42, g.h * 0.6);
      const back = g.hz + g.h * 0.02,
        mid = (f) => g.y0 + (g.y1 - g.y0) * f;
      const list = [
        // 울타리 너머 먼 나무 (울타리보다 뒤)
        ["tree", 0.04, back, 1], ["pine", 0.15, back - 2, 0.9], ["tree", 0.3, back, 0.85], ["pine", 0.44, back - 1, 0.8],
        ["tree", 0.6, back, 0.95], ["pine", 0.72, back - 2, 0.85], ["tree", 0.86, back, 0.9], ["pine", 0.97, back, 1],
        // 울타리 앞 덤불·바위
        ["bush", 0.24, g.hz + g.h * 0.07, 0.55], ["bush", 0.55, g.hz + g.h * 0.065, 0.5], ["rock", 0.83, g.hz + g.h * 0.08, 0.45],
        // 옆 나무 (동물이 앞뒤로 지나감)
        ["tree", 0.025, mid(0.3), 1], ["pine", 0.975, mid(0.08), 1],
        // 꽃
        ["flower", 0.14, mid(0.55), 0.3], ["flower2", 0.19, mid(0.62), 0.28], ["flower", 0.5, mid(0.95), 0.3], ["flower2", 0.36, mid(0.2), 0.26],
        ["rock", 0.42, mid(0.45), 0.32], ["flower2", 0.62, mid(0.35), 0.26],
        // 맨 앞 덤불 (화면 밖으로 살짝 잘림 → 가까움)
        ["bush", 0.03, g.h * 1.03, 0.75],
      ];
      let html = "";
      for (const [k, fx, y, f] of list) {
        const x = fx * g.w;
        if (this.inPond(ctx, x, y, 1.1)) continue;
        const ph = big * f * this.sc(ctx, y),
          pw = ph * (100 / 120);
        // 발바닥(50,112)/120 → 바닥 기준
        const top = y - ph * (112 / 120);
        html += '<div class="zP" style="width:' + pw.toFixed(1) + "px;height:" + ph.toFixed(1) + "px;transform:translate(" + (x - pw / 2).toFixed(1) + "px," + top.toFixed(1) + "px);z-index:" + Math.round(y) + '">' + propSvg(k) + "</div>";
      }
      box.innerHTML = html;
    },
    async start(ctx) {
      const W = ctx.W;
      const tok = (ctx._tok = (ctx._tok || 0) + 1);
      const h = new Date().getHours();
      const night = h >= 19 || h < 6;
      W.classList.toggle("night", night);
      U.$(".zSun", W).innerHTML = KP.E(night ? "🌙" : "☀️");
      U.$$(".zStar", W).forEach((e) => (e.style.display = night ? "" : "none"));
      U.$$(".zA,.zTreat,.zEmpty,.zDel,.zHeart,.z3Tip,.zHouse,.zFind,.zWant,.zMess,.zFoam,.zFood,.zCare", W).forEach((e) => e.remove());
      ctx.find = null;
      ctx.want = null;
      ctx.bFind.classList.remove("on");
      ctx.animals = [];
      ctx.treatsArr = [];
      // 진짜 3D (WebGL) — 안 되면 2.5D
      // 3D/그림 동물원: 이번에 고른 것 → 저장된 것(KP.store) → 예전 방식으로 저장된 것 → 3D
      let legacy = null;
      try {
        legacy = localStorage.getItem("kp-zoo-mode");
      } catch (e) {}
      const pref = ctx.modeNow || KP.store.get("zooMode", legacy || "3d");
      let use3d = false;
      if (pref !== "2d" && KP.zoo3d && KP.zoo3d.supported()) {
        try {
          await KP.zoo3d.load();
          if (tok !== ctx._tok || !ctx._active) return;
          if (!ctx.z3 || ctx.z3.lost) {
            if (ctx.z3) ctx.z3.dispose(); // 화면이 끊긴 옛 세계 정리 후 새로
            ctx.z3 = KP.zoo3d.create(ctx, W, T);
            ctx.z3.onDelete = (a) => !ctx.find && this.askDelete3(ctx, a); // 찾기 놀이 중 꾹 눌러도 쉬러 보내지 않음
            ctx.z3.onPoke = (a) => (ctx.find ? this.findTap(ctx, a) : this.pokeHungry(ctx, a)); // 찾기 놀이 중이면 누른 친구를 맞는지 봄
            ctx.z3.prefer = (a) => !!(ctx.find && ctx.find.target && a.t && a.t.name === ctx.find.target); // 겹쳐 있으면 찾는 친구를 먼저 (2026-11-09 콜드 리뷰)
            // 3D 화면이 끊기면(iPad 백그라운드·메모리 부족) 새로 만들어 다시 보여 줌
            const me = ctx.z3; // 이 3D 화면이 지금 쓰는 것일 때만 (나갔다 빨리 다시 들어와도 엉뚱하게 재시작 안 하게)
            me.onLost = () => ctx._active && ctx.use3d && ctx.z3 === me && this.start(ctx);
            // 가장 낮은 화질에서도 계속 느리면 그림 동물원으로 (3D 동물원 버튼으로 다시 켤 수 있음)
            me.onSlow = () => {
              if (!ctx._active || !ctx.use3d || ctx.z3 !== me) return;
              ctx.modeNow = "2d";
              KP.store.set("zooMode", "2d");
              // 3D 화면 자원(그래픽 메모리)도 정리 — 다시 3D 로 가면 새로 만듦
              me.dispose();
              ctx.z3 = null;
              KP.toast("기기가 바빠서 그림 동물원으로 바꿨어요 (3D 동물원 버튼으로 다시 켤 수 있어요)");
              this.start(ctx);
            };
          }
          use3d = true;
        } catch (e) {
          use3d = false;
        }
      }
      ctx.use3d = use3d;
      W.classList.toggle("mode3d", use3d);
      W.classList.remove("turned");
      ctx.bMode.innerHTML = use3d ? KP.E("🖼️") + " 그림 동물원" : KP.E("🧊") + " 3D 동물원";
      ctx.bMode.style.display = KP.zoo3d && KP.zoo3d.supported() ? "" : "none";
      if (use3d) {
        ctx.z3.clear();
        ctx.z3.setNight(night);
        ctx.z3.setBg(this.bgNow());
        ctx.z3.resize();
      } else {
        ctx.g = null;
        this.layout(ctx);
        if (!ctx.g) {
          await ctx.wait(150);
          this.layout(ctx);
          if (!ctx.g) return;
        }
      }
      // 모두 보관, 동물원에는 노는 친구만 (꽉 차면 오래 논 친구부터 집에서 쉬기 — 새 친구·단짝은 그대로)
      const all = await KEEP.list();
      if (!ctx._active || tok !== ctx._tok) return;
      const rested = await KEEP.enforce(all, KP.zooNew);
      if (!ctx._active || tok !== ctx._tok) return;
      ctx.allZoo = all;
      const items = all.filter((x) => !x.rest);
      if (!use3d && (!ctx.g || ctx.g.w !== W.clientWidth || ctx.g.h !== W.clientHeight)) this.layout(ctx);
      this.drawCount(ctx);
      if (!items.length && all.length) {
        // 모두 집에서 쉬는 중
        ctx.say("친구들이 집에서 쉬고 있어요. 집에서 데려와요!");
        const em = U.el("div", "zEmpty", '<div class="big-em">' + KP.E("🏠") + "</div><div>친구들이 집에서 쉬고 있어요</div>");
        const go = U.btn(KP.ui("home", "🏠") + " 집에서 데려오기", "btn big primary");
        go.addEventListener("click", () => this.openHouse(ctx));
        em.appendChild(go);
        W.appendChild(em);
        ctx.hint(() => go);
        if (use3d) ctx.loop((dt) => (tok === ctx._tok ? (ctx.z3.tick(dt), true) : false));
        return;
      }
      if (!items.length) {
        ctx.say("아직 동물원이 비어 있어요. 색칠 공방에서 동물을 색칠해서 보내 주세요!");
        const em = U.el("div", "zEmpty", '<div class="big-em">' + KP.E("🐻") + "</div><div>동물 친구를 데려와요!</div>");
        const go = U.btn(KP.ui("brush", "🖌️") + " 색칠하러 가기", "btn big primary");
        go.addEventListener("click", () => KP.open("zoopaint"));
        em.appendChild(go);
        W.appendChild(em);
        ctx.hint(() => go);
        if (use3d) ctx.loop((dt) => (tok === ctx._tok ? (ctx.z3.tick(dt), true) : false));
        return;
      }
      const newId = KP.zooNew;
      KP.zooNew = null;
      let newcomer = null;
      if (use3d) {
        // 인형 모양·그림, 도안 동물 점토 굽기 (처음 한 번 — 다시 꾸밀 때는 있던 것 재사용). 오래 걸리면 '준비 중' 표시
        const z = ctx.z3;
        let wait = null;
        const wt = setTimeout(() => W.appendChild((wait = U.el("div", "z3Load", KP.E("🧸") + " 준비 중"))), 400);
        await z.prepare(items);
        clearTimeout(wt);
        if (wait) wait.remove();
        if (!ctx._active || tok !== ctx._tok || z !== ctx.z3 || z.dead) return;
        items.forEach((it) => {
          const a = z.addAnimal(it, it.id === newId);
          if (it.id === newId) newcomer = a;
        });
      } else {
        items.forEach((it) => this.add(ctx, it, it.id === newId));
        newcomer = ctx.animals.find((x) => x.item.id === newId);
      }
      if (newcomer) {
        const nn = tOf(newcomer.item).name; // '새가' 는 녹음이 없어 새만 "새 친구 새! …" (자연 음성)
        ctx.say(nn === "새" ? "새 친구 새! 동물원에 왔어요! 환영해!" : "새 친구 " + U.josa(nn, "이/가") + " 동물원에 왔어요! 환영해!");
        ctx.after(600, () => KP.confetti(140));
      }
      // 자리가 꽉 차 집에서 쉬러 간 친구가 있으면: 환영 인사 뒤에 짧게 + 집 버튼 반짝
      if (rested.length) {
        KP.voice.say("집에서 쉬는 친구도 있어요!", { queue: true });
        U.replay(ctx.count, "pulse");
      } else ctx.say(U.pick(["동물 친구들을 콕 눌러 보세요!", "빈 땅을 누르면 간식을 줄 수 있어요!", "내가 색칠한 친구들이 놀고 있어요!"]));
      if (use3d) {
        const tip = U.el("div", "z3Tip", KP.E("👆") + " 콕 누르면 폴짝 · 빈 땅은 간식");
        W.appendChild(tip);
        ctx.after(6000, () => (tip.style.opacity = "0"));
        ctx.after(7000, () => tip.remove());
        ctx.loop((dt) => {
          if (tok !== ctx._tok || !ctx.z3) return false;
          ctx.z3.tick(dt);
          this.wantTick(ctx);
        });
      } else {
        ctx.loop((dt) => {
          if (tok !== ctx._tok) return false;
          this.tick(ctx, dt);
          this.wantTick(ctx);
        });
      }
      this.freeHint(ctx);
      this.wantNext(ctx, newcomer ? 9000 : 6000, newcomer);
    },
    /** 가만히 있으면 손가락이 동물 친구를 가리킴 (3D·그림 같게) */
    freeHint(ctx) {
      ctx.hint(() => {
        const a = this.findList(ctx)[0];
        return a ? this.handAt(ctx, a) : null;
      }, "동물 친구를 콕 눌러 보세요!");
    },
    /** 동물이 화면에서 차지하는 네모 (동물원 화면 기준) */
    boxOf(ctx, a) {
      if (ctx.use3d) return ctx.z3.boxOf(a);
      const s = a.s || 1,
        air = a.t.move === "swim" || a.t.move === "fly",
        hw = (a.size * s) / 2,
        h = a.size * 0.85;
      return air ? { x0: a.x - hw, x1: a.x + hw, y0: a.y - h / 2, y1: a.y + h / 2 } : { x0: a.x - hw, x1: a.x + hw, y0: a.y - h * s, y1: a.y };
    },
    handAt(ctx, a) {
      const b = this.boxOf(ctx, a),
        r = ctx.W.getBoundingClientRect();
      return { x: r.left + (b.x0 + b.x1) / 2, y: r.top + (b.y0 + b.y1) / 2 };
    },
    jumpA(ctx, a) {
      if (ctx.use3d) ctx.z3.cheer(a);
      else U.replay(a.el, "jump");
    },
    heartsA(ctx, a, n) {
      if (ctx.use3d) ctx.z3.hearts(a, n);
      else this.hearts(ctx, a, n);
    },
    /** 누르기 먼저 보기: 찾는 친구(둘레 22px 까지)·씻기거나 간지럽힐 친구 */
    touchFirst(ctx, e) {
      const r = ctx.W.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      const over = e.target.closest(".zDel,.zEmpty,.btn,.zCount,.zHouse,.zFood,.z3BgBtn");
      if (over) return;
      const near = (a, m) => {
        const b = this.boxOf(ctx, a);
        return x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m;
      };
      const f = ctx.find;
      if (f) {
        if (f.busy) return;
        const card = e.target.closest(".zFind"); // 찾는 친구가 카드 뒤에 있으면 카드를 눌러도 찾은 것
        const a = this.findList(ctx).find((q) => q.t && q.t.name === f.target && near(q, card ? 0 : 22));
        if (!a) return;
        if (card) f.cardHit = true; // 이어서 오는 click 이 질문을 다시 말하지 않게
        e.preventDefault();
        e.stopPropagation();
        KP.audio.unlock();
        this.jumpA(ctx, a);
        this.findTap(ctx, a);
        return;
      }
      const w = ctx.want;
      if (!w || w.over || w.kind === "food" || !near(w.a, 20)) return;
      e.preventDefault();
      e.stopPropagation();
      KP.audio.unlock();
      if (w.kind === "wash") {
        ctx.rubAt = { id: e.pointerId, x, y };
        this.wash(ctx, x, y, 90); // 문지르지 않고 콕콕 눌러도 씻겨짐
      } else this.tickle(ctx);
    },
    washMove(ctx, e) {
      const w = ctx.want,
        q = ctx.rubAt;
      if (!w || w.kind !== "wash" || !q || q.id !== e.pointerId) return;
      const r = ctx.W.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top,
        d = Math.hypot(x - q.x, y - q.y);
      if (d < 14) return;
      q.x = x;
      q.y = y;
      const b = this.boxOf(ctx, w.a);
      if (x > b.x0 - 30 && x < b.x1 + 30 && y > b.y0 - 30 && y < b.y1 + 30) this.wash(ctx, x, y, Math.min(d, 80));
    },
    /* ---------- 💭 동물 친구의 부탁 (2026-12-24) ----------
       한 번에 한 친구가 말풍선으로 부탁: 배고파요(간식 3개 중 고르기) / 씻겨 줘요(쓱쓱) / 간지럼(콕콕콕)
       들어주면 하트 하나, 하트 3개면 큰 축하. 정답을 겨루는 놀이가 아니라 열쇠 별·단계·틀림 기록에는 넣지 않음.
       찾기 놀이·동물 친구 집·모두 모여라 때는 쉼. 저장하는 것 없음. */
    wantNext(ctx, ms, first) {
      const id = (ctx.wantId = (ctx.wantId || 0) + 1),
        tok = ctx._tok;
      ms = Math.max(ms, (ctx.wantRest || 0) - Date.now()); // 들어준 뒤에는 자유롭게 놀 틈 (집을 열었다 닫거나 찾기를 해도 지킴)
      ctx.after(ms, async () => {
        if (id !== ctx.wantId || tok !== ctx._tok || ctx.find || ctx.want) return;
        if (U.$(".zHouse,.zDel", ctx.W)) return this.wantNext(ctx, 2500, first);
        if ((ctx.careN || 0) >= 3) {
          ctx.careN = 0;
          ctx.hint(null);
          for (let i = 0; i < 40 && KP.voice.busy(); i++) await ctx.wait(80); // '고마워요!' 를 다 말한 뒤에 축하
          if (tok !== ctx._tok || ctx.find) return void (ctx.careN = 3);
          const ok = await ctx.win({ noLevel: true, big: true, msg: "동물 친구들이 행복해요!" });
          U.$$(".zCare", ctx.W).forEach((e) => e.remove());
          if (ok === false || tok !== ctx._tok || ctx.find) return;
          this.freeHint(ctx);
          return this.wantNext(ctx, REST);
        }
        this.wantStart(ctx, first);
      });
    },
    wantStart(ctx, first) {
      const W = ctx.W,
        w = W.clientWidth,
        h = W.clientHeight;
      // 화면 안에 잘 보이는 친구만 (위쪽 단추·아래 간식 상자에 가리지 않는 친구를 먼저)
      const seen = this.findList(ctx).filter((a) => {
        const b = this.boxOf(ctx, a),
          x = (b.x0 + b.x1) / 2,
          y = (b.y0 + b.y1) / 2;
        return a.t && !a.treat && !a.isNew && x > 30 && x < w - 30 && y > 40 && y < h - 20;
      });
      if (!seen.length) return this.wantNext(ctx, 3000, first);
      const good = seen.filter((a) => {
        const b = this.boxOf(ctx, a);
        return b.y0 > 80 && b.y1 < h - 90;
      });
      let pool = (good.length ? good : seen).filter((a) => a.item.id !== ctx.wantLast);
      if (!pool.length) pool = seen;
      const a = first && seen.includes(first) ? first : U.pick(pool);
      const land = a.t.move === "walk" || a.t.move === "hop";
      const kinds = (land ? ["food", "wash", "tickle"] : ["tickle"]).filter((k) => !land || k !== ctx.wantKind);
      const kind = U.pick(kinds);
      ctx.wantLast = a.item.id;
      ctx.wantKind = kind;
      a.hold = true;
      const v = (ctx.want = { a, kind, n: 0, x: -1, y: -1, over: false, el: U.el("div", "zWant"), mess: null, tray: null });
      const nm = a.t.name;
      let pic = "💗";
      if (kind === "food") {
        const like = FOOD_LIKE[nm] || Object.keys(FOODS);
        v.food = U.pick(like);
        pic = FOODS[v.food].em;
        v.ask = nm + "! 배고파요! " + FOODS[v.food].say;
        const tray = (v.tray = U.el("div", "zFood"));
        U.shuffle([v.food].concat(U.sample(Object.keys(FOODS).filter((k) => k !== v.food), 2))).forEach((k) => {
          const b = U.btn(KP.E(FOODS[k].em), "");
          b.dataset.food = k;
          ctx.fast(b, () => this.give(ctx, k, b));
          tray.appendChild(b);
        });
        W.appendChild(tray);
      } else if (kind === "wash") {
        pic = "🧼";
        v.ask = nm + "! 깨끗이 씻겨 줘요!";
        const m = (v.mess = U.el("div", "zMess"));
        [[30, 30, 24, 17], [52, 44, 28, 20], [34, 60, 22, 16], [58, 24, 17, 13]].forEach((q) => {
          const i = U.el("i", "");
          i.style.cssText = "left:" + q[0] + "%;top:" + q[1] + "%;width:" + q[2] + "%;height:" + q[3] + "%";
          m.appendChild(i);
        });
        W.appendChild(m);
      } else v.ask = nm + "! 콕콕콕 간지럽혀 줘요!";
      v.el.innerHTML = '<div class="in">' + KP.E(pic) + "</div>";
      W.appendChild(v.el);
      this.careBar(ctx);
      this.wantTick(ctx);
      KP.audio.sfx("bubble");
      KP.voice.say(v.ask, { queue: true });
      ctx.hint(() => {
        if (ctx.want !== v || v.over) return null;
        return v.tray ? U.$('[data-food="' + v.food + '"]', v.tray) : this.handAt(ctx, a);
      }, v.ask);
    },
    /** 하트 칸 3개 */
    careBar(ctx, now) {
      let c = U.$(".zCare", ctx.W);
      if (!c) ctx.W.appendChild((c = U.el("div", "zCare")));
      const n = ctx.careN || 0;
      c.innerHTML = [1, 2, 3].map((i) => '<span class="' + (i <= n ? "on" : "") + (now && i === n ? " now" : "") + '">' + KP.E("💖") + "</span>").join("");
    },
    /** 말풍선·얼룩이 동물을 따라가게 (매 프레임 — 움직였을 때만 transform 을 바꿈) */
    wantTick(ctx) {
      const v = ctx.want;
      if (!v || v.over) return;
      if (!this.findList(ctx).includes(v.a)) return this.wantDrop(ctx, 4000); // 쉬러 간 친구
      const b = this.boxOf(ctx, v.a),
        w = ctx.use3d ? ctx.z3.w : ctx.g.w,
        top = b.y0 < 56;
      let x = (b.x0 + b.x1) / 2,
        y = Math.max(b.y0, 108);
      if (top) x += x < w / 2 ? (b.x1 - b.x0) / 2 + 40 : -(b.x1 - b.x0) / 2 - 40; // 위쪽 끝에 있으면 얼굴을 가리지 않게 옆으로
      x = U.clamp(x, 52, w - 52);
      if (Math.abs(x - v.x) < 0.5 && Math.abs(y - v.y) < 0.5) return;
      v.x = x;
      v.y = y;
      v.el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      if (v.mess) {
        const bw = Math.round(b.x1 - b.x0),
          bh = Math.round(b.y1 - b.y0);
        if (Math.abs(bw - (v.bw || 0)) > 3) {
          v.bw = bw;
          v.mess.style.width = bw + "px";
          v.mess.style.height = bh + "px";
        }
        v.mess.style.transform = "translate(" + b.x0.toFixed(1) + "px," + b.y0.toFixed(1) + "px)";
      }
    },
    give(ctx, k, btn) {
      const v = ctx.want;
      if (!v || v.over || v.given || v.kind !== "food") return;
      if (k !== v.food) {
        // 다른 간식: 고개를 젓고 다시 부탁 (겨루는 문제가 아니라 ctx.miss 로 세지 않음)
        U.replay(btn, "wrong");
        KP.audio.sfx("bad");
        KP.voice.say("안 먹어요. " + FOODS[v.food].say);
        const r = U.$('[data-food="' + v.food + '"]', v.tray);
        if (r) U.replay(r, "right");
        return;
      }
      v.given = true;
      v.tray.remove();
      v.tray = null;
      ctx.hint(null);
      KP.audio.sfx("good");
      const done = () => this.wantDone(ctx, v, "냠냠! 맛있다! 고마워요!");
      const ok = ctx.use3d ? ctx.z3.feed(v.a, k, done) : this.feed(ctx, v.a, k, done);
      ctx.after(ok ? 6000 : 300, done); // 길이 막혀 못 먹어도 부탁은 끝나게
    },
    /** 그림 동물원: 부탁한 친구 옆에 간식 */
    feed(ctx, a, k, done) {
      const g = ctx.g,
        side = a.x < g.w / 2 ? 1 : -1;
      this.dropTreat(ctx, U.clamp(a.x + side * a.size * 0.7 * a.s, 40, g.w - 40), a.y + 6, { em: FOODS[k].em, to: a, done });
      return true;
    },
    wash(ctx, x, y, d) {
      const v = ctx.want;
      if (!v || v.over) return;
      v.n += d;
      if (ctx.W.querySelectorAll(".zFoam").length < 12)
        for (let i = 0; i < 2; i++) {
          const s = U.randf(16, 34),
            f = U.el("div", "zFoam");
          f.style.cssText = "left:" + (x - s / 2 + U.randf(-22, 22)) + "px;top:" + (y - s / 2 + U.randf(-18, 18)) + "px;width:" + s + "px;height:" + s + "px";
          ctx.W.appendChild(f);
          setTimeout(() => f.remove(), 900);
        }
      const now = Date.now();
      if (now - (v.snd || 0) > 170) {
        v.snd = now;
        KP.audio.sfx("rub");
      }
      const need = 640,
        left = 4 - Math.floor((v.n / need) * 4);
      [...v.mess.children].forEach((e, i) => (e.style.opacity = i < left ? "" : "0"));
      if (v.n >= need) this.wantDone(ctx, v, "반짝반짝! 고마워요!");
    },
    tickle(ctx) {
      const v = ctx.want;
      if (!v || v.over) return;
      v.n++;
      this.jumpA(ctx, v.a);
      this.heartsA(ctx, v.a, 1);
      KP.audio.note(KP.audio.SCALE[3 + v.n * 2], { inst: "marimba", dur: 0.3, vol: 0.25 });
      if (v.n >= 3) this.wantDone(ctx, v, "히히, 간지러워! 고마워요!");
    },
    wantDone(ctx, v, say) {
      if (ctx.want !== v || v.over) return;
      v.over = true;
      ctx.careN = (ctx.careN || 0) + 1;
      this.careBar(ctx, true);
      this.jumpA(ctx, v.a);
      this.heartsA(ctx, v.a, 5);
      KP.audio.sfx("sparkle");
      KP.voice.say(say);
      ctx.wantRest = ctx.careN >= 3 ? 0 : Date.now() + REST;
      this.wantDrop(ctx, ctx.careN >= 3 ? 2600 : REST);
      this.freeHint(ctx);
    },
    /** 부탁 치우기 (ms 뒤에 다음 부탁, 없으면 멈춤) */
    wantDrop(ctx, ms) {
      const v = ctx.want;
      ctx.wantId = (ctx.wantId || 0) + 1; // 기다리던 다음 부탁도 취소
      if (v) {
        v.over = true;
        v.a.hold = false;
        [v.el, v.mess, v.tray].forEach((e) => e && e.remove());
        ctx.want = null;
        ctx.rubAt = null;
      }
      if (ms) this.wantNext(ctx, ms);
    },
    /* 🏠 동물 친구 집: 저장된 친구 모두(쉬는 친구 포함)
       카드 콕 → 나가 놀기 ↔ 집에서 쉬기 / 👑 → 단짝(자리가 꽉 차도 쉬러 가지 않음). 지우기는 부모 설정에서만 */
    async openHouse(ctx) {
      if (ctx.houseBusy || U.$(".zHouse", ctx.W)) return; // 연타해도 한 번만
      U.$$(".zDel", ctx.W).forEach((e) => e.remove());
      if (ctx.find) this.findEnd(ctx, false);
      this.wantDrop(ctx);
      ctx.hint(null);
      const tok = ctx._tok;
      // 동물원에 나와 있는 친구들과 같은 기록을 씀 (따로 불러오면 👑·쉬기가 서로 어긋남)
      ctx.houseBusy = true;
      const all = ctx.allZoo || (ctx.allZoo = await KEEP.list());
      ctx.houseBusy = false;
      if (!ctx._active || tok !== ctx._tok || U.$(".zHouse", ctx.W)) return;
      const EM = { dino: "🦖", lion: "🦁", elephant: "🐘", rabbit: "🐰", bear: "🐻", pig: "🐷", dog: "🐶", fish: "🐟", bird: "🐦", butterfly: "🦋", turtle: "🐢", doll: "🧸" };
      const box = U.el("div", "zHouse");
      const top = U.el("div", "zhTop", '<div class="zhTitle">' + KP.E("🏠") + " 동물 친구 집</div>");
      const bClose = U.btn(KP.ui("tent", "🎪") + " 동물원으로", "btn primary zhClose");
      top.appendChild(bClose);
      const filt = U.el("div", "zhFilter");
      const grid = U.el("div", "zhGrid");
      box.append(top, filt, grid);
      ctx.W.appendChild(box);
      let changed = false,
        kind = "";
      // 동물 종류 그림 탭 (만든 적 있는 종류만, 두 종류 이상일 때) — 🧸 인형 친구는 한 탭에 모두
      const kinds = ORDER.concat(["doll"]).filter((k) => all.some((x) => x.tid === k));
      const drawFilter = () => {
        filt.innerHTML = "";
        if (kinds.length < 2) return;
        [""].concat(kinds).forEach((k) => {
          const b = U.btn(k ? KP.E(EM[k] || "🐾") : KP.E("🐾"), "zhF" + (k === kind ? " sel" : ""));
          b.addEventListener("click", () => {
            kind = k;
            KP.audio.sfx("tap");
            if (k) KP.voice.say(k === "doll" ? "인형 친구!" : T[k].name);
            drawFilter();
            drawCards();
          });
          filt.appendChild(b);
        });
      };
      const cardOf = (x) => {
        const c = U.btn("", "zhCard " + (x.rest ? "rest" : "play"));
        c.innerHTML = '<div class="zhPic">' + KP.zooThumb(x) + '</div><div class="zhState">' + (x.rest ? KP.E("💤") + " 쉬는 중" : KP.E("☀️") + " 노는 중") + "</div>";
        const fav = U.btn(KP.ui("crown", "👑"), "zhFav" + (x.fav ? " on" : ""));
        c.appendChild(fav);
        fav.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!(await KEEP.setFav(x, !x.fav))) return KP.toast("저장하지 못했어요");
          fav.classList.toggle("on", !!x.fav);
          KP.audio.sfx(x.fav ? "good" : "tap");
          if (x.fav) KP.voice.say("단짝 친구!");
        });
        c.addEventListener("click", async () => {
          if (c.classList.contains("busy")) return; // 연타해도 한 번만
          c.classList.add("busy");
          const out = await KEEP.setRest(x, !x.rest, all);
          c.classList.remove("busy");
          if (out === null) return KP.toast("저장하지 못했어요. 기기 저장공간을 확인해 주세요");
          changed = true;
          KP.audio.sfx(x.rest ? "slide" : "good");
          KP.voice.say(x.rest ? "코 자자~" : "나가 놀자!");
          // 나가 놀면서 자리가 꽉 차 대신 쉬러 간 친구가 있으면 그 카드도 바꿈
          if (out.length) {
            KP.voice.say("집에서 쉬는 친구도 있어요!", { queue: true });
            drawCards();
          } else c.replaceWith(cardOf(x));
          this.drawCount(ctx);
        });
        return c;
      };
      const drawCards = () => {
        grid.innerHTML = "";
        // 최근에 만든 친구가 앞에 (상태를 바꿔도 자리가 튀지 않게 만든 순서로만 정렬)
        all
          .filter((x) => !kind || x.tid === kind)
          .slice()
          .sort((a, b) => (b.t || 0) - (a.t || 0))
          .forEach((x) => grid.appendChild(cardOf(x)));
      };
      drawFilter();
      drawCards();
      this.drawCount(ctx);
      KP.voice.say("동물 친구 집이에요! 친구를 콕 누르면 나가 놀거나 쉴 수 있어요.");
      bClose.addEventListener("click", () => {
        KP.audio.sfx("back");
        box.remove();
        if (changed) this.start(ctx); // 바뀐 대로 동물원 다시 꾸미기
        else {
          this.freeHint(ctx);
          this.wantNext(ctx, 4000);
        }
      });
    },
    /* 동물 꾹 → '집에서 쉬기' 버튼 (지우지 않음 — 🏠 집에서 다시 데려올 수 있음) */
    askDelete3(ctx, a) {
      const p = ctx.z3.toScreen(a, 1.2);
      this.restButton(ctx, a, U.clamp(p.x - 80, 4, ctx.W.clientWidth - 180), U.clamp(p.y - 60, 4, ctx.W.clientHeight - 60), () => ctx.z3.remove(a));
    },
    restButton(ctx, a, x, y, hide) {
      U.$$(".zDel", ctx.W).forEach((e) => e.remove());
      const b = U.btn(KP.ui("sleep", "💤") + " 집에서 쉬기", "zDel");
      b.style.left = x + "px";
      b.style.top = y + "px";
      ctx.W.appendChild(b);
      b.addEventListener("click", async () => {
        if (b.dataset.busy) return;
        b.dataset.busy = "1";
        // 집 화면과 같은 기록으로 (👑 단짝 표시가 옛 기록으로 덮어써지지 않게)
        const it = (ctx.allZoo || []).find((x) => x.id === a.item.id) || a.item;
        a.item = it;
        if ((await KEEP.setRest(it, true, ctx.allZoo || [])) === null) {
          b.remove();
          return KP.toast("저장하지 못했어요. 기기 저장공간을 확인해 주세요");
        }
        hide();
        b.remove();
        this.drawCount(ctx);
        KP.voice.say("코 자자~");
        // 🔍 찾기 놀이 중 찾을 친구가 쉬러 가면 다른 친구로 (그대로 두면 없는 친구를 찾느라 판이 안 끝남, 2026-11-09 콜드 리뷰)
        const f = ctx.find;
        if (f && !f.busy && !this.findList(ctx).some((q) => q.t && q.t.name === f.target)) ctx.after(900, () => ctx.find === f && !f.busy && this.findNext(ctx));
        // 마지막 친구까지 쉬러 가면 "집에서 데려오기" 화면으로
        if (!(ctx.allZoo || []).some((x) => !x.rest)) ctx.after(900, () => this.start(ctx));
      });
      ctx.after(4000, () => b.remove());
    },
    /** 🏠 버튼: 노는 친구 수 (쉬는 친구가 있으면 💤 수도) */
    drawCount(ctx) {
      const all = ctx.allZoo || [];
      const on = all.filter((x) => !x.rest).length,
        off = all.length - on;
      ctx.count.innerHTML = KP.E("🏠") + " " + KP.E("🐾") + on + (off ? " · " + KP.E("💤") + off : "");
    },
    sizeAnimal(ctx, a) {
      const g = ctx.g,
        t = a.t,
        base = g.base;
      a.size = t.move === "swim" ? Math.min(base * 0.62, g.pond.rx * 0.85) : t.move === "fly" ? base * 0.7 : t.slow ? base * 0.8 : base;
      a.el.style.width = a.size + "px";
      a.el.style.height = a.size * 0.85 + "px";
    },
    /* --- 동물 하나 배치 --- */
    add(ctx, item, isNew) {
      const W = ctx.W,
        g = ctx.g;
      const t = tOf(item);
      const el = U.el("div", "zA" + (item.tid === "doll" ? " doll" : ""));
      const ground = t.move === "walk" || t.move === "hop";
      // 🧸 인형 친구는 2D 에서 칠한 정면 그림으로
      const pic = item.tid === "doll" ? dollImg(item, "zDoll") : shadeSvg(freshSvg(item), item.paint);
      el.innerHTML = (ground ? '<div class="zShadow"></div>' : "") + '<div class="zLift"><div class="zIn"><div class="zBob">' + pic + "</div></div></div>";
      W.appendChild(el);
      const a = { el, item, t, size: 0, s: 1, x: 0, y: 0, tx: 0, ty: 0, state: "idle", wait: Math.random() * 2, dir: 1, ph: Math.random() * 6, treat: null, lift: el.querySelector(".zLift"), shadow: el.querySelector(".zShadow"), z: -1, lv: -1 };
      this.sizeAnimal(ctx, a);
      ctx.animals.push(a);
      const p = this.randPos(ctx, t.move, a);
      a.x = p.x;
      a.y = p.y;
      if (isNew && t.move !== "swim") {
        // 새 친구는 왼쪽 먼 곳에서 앞쪽으로 걸어 들어옴 (점점 커짐)
        a.x = -a.size * 0.5;
        a.y = t.move === "fly" ? g.hz * 0.6 : g.y0 + (g.y1 - g.y0) * 0.2;
        a.state = "walk";
        a.tx = g.w * 0.3;
        a.ty = t.move === "fly" ? g.hz * 0.5 : g.y0 + (g.y1 - g.y0) * 0.75;
        el.classList.add("new");
        setTimeout(() => el.classList.remove("new"), 6000);
      } else {
        a.tx = a.x;
        a.ty = a.y;
      }
      // 누르기 / 길게 누르기(보내기)
      // 주의: 누르면 poke() 가 몸통을 튀게(jump) 해서 손가락 아래가 잠깐 비므로 pointerleave 로 취소하면
      //       꾹 누르기가 절대 안 됨(2026-11-08 확인). → 12px 넘게 움직였을 때만 취소 (3D 와 같은 방식)
      let lp = 0,
        lx = 0,
        ly = 0;
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        KP.audio.unlock();
        this.poke(ctx, a, e);
        clearTimeout(lp);
        lx = e.clientX;
        ly = e.clientY;
        try {
          el.setPointerCapture(e.pointerId);
        } catch (_) {}
        lp = setTimeout(() => {
          lp = 0;
          if (el.isConnected && !ctx.find) this.askDelete(ctx, a);
        }, 1200); // 꾹 → 집에서 쉬기 버튼
      });
      el.addEventListener("pointermove", (e) => {
        if (lp && Math.hypot(e.clientX - lx, e.clientY - ly) > 12) {
          clearTimeout(lp);
          lp = 0;
        }
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) =>
        el.addEventListener(ev, () => {
          clearTimeout(lp);
          lp = 0;
        })
      );
      this.place(ctx, a);
      return a;
    },
    randPos(ctx, move, self) {
      const g = ctx.g,
        w = g.w;
      if (move === "fly") return { x: U.randf(0.1, 0.9) * w, y: U.randf(Math.max(0.1 * g.h, g.hz * 0.3), g.hz + g.h * 0.04) };
      if (move === "swim") {
        // 물고기끼리 겹쳐 쌓이지 않게: 여러 자리 중 다른 물고기와 가장 먼 곳
        const p = g.pond;
        let best = null,
          bd = -1;
        for (let i = 0; i < 12; i++) {
          const a = U.randf(0, 6.28),
            rr = Math.sqrt(Math.random()) * 0.6;
          const q = { x: p.cx + Math.cos(a) * p.rx * 0.8 * rr, y: p.cy + Math.sin(a) * p.ry * 0.7 * rr };
          let d = 1e9;
          for (const o of ctx.animals || []) if (o !== self && o.t.move === "swim") d = Math.min(d, Math.hypot(o.tx - q.x, o.ty - q.y), Math.hypot(o.x - q.x, o.y - q.y));
          if (d > bd) {
            bd = d;
            best = q;
          }
        }
        return best;
      }
      let best = null,
        bestD = -1;
      for (let i = 0; i < 30; i++) {
        const x = U.randf(0.08, 0.92) * w,
          y = U.randf(g.y0, g.y1);
        if (this.inPond(ctx, x, y)) continue;
        if (self && !this.inPond(ctx, self.x, self.y) && this.crossPond(ctx, self.x, self.y, x, y)) continue;
        // 다른 친구들과 너무 붙지 않게 (뭉침 방지)
        let d = 1e9;
        for (const o of ctx.animals || []) {
          if (o === self || o.t.move === "fly" || o.t.move === "swim") continue;
          d = Math.min(d, Math.hypot(o.tx - x, (o.ty - y) * 1.6), Math.hypot(o.x - x, (o.y - y) * 1.6));
        }
        if (d > g.base * 0.75) return { x, y };
        if (d > bestD) {
          bestD = d;
          best = { x, y };
        }
      }
      return best || { x: 0.2 * w, y: (g.y0 + g.y1) / 2 };
    },
    place(ctx, a) {
      const g = ctx.g;
      let s = 1;
      if (a.t.move === "walk" || a.t.move === "hop") s = this.sc(ctx, a.y);
      a.s = s;
      let lift = 0;
      if (a.t.move === "hop" && a.state === "walk") lift = Math.abs(Math.sin(a.ph * 2.2)) * a.size * 0.18;
      if (a.t.move === "fly") lift = Math.sin(a.ph * 1.6) * 10;
      // 땅 동물은 발(아래 가운데), 물고기·새는 몸 가운데를 기준점으로
      const anchorY = a.t.move === "swim" || a.t.move === "fly" ? a.size * 0.425 : a.size * 0.85;
      a.el.style.transform = "translate(" + (a.x - a.size / 2).toFixed(1) + "px," + (a.y - anchorY).toFixed(1) + "px) scale(" + s.toFixed(3) + ")";
      const lv = Math.round(lift);
      if (lv !== a.lv) {
        a.lv = lv;
        a.lift.style.transform = lv ? "translateY(" + -lv + "px)" : "";
        if (a.shadow) {
          const k = 1 - Math.min(0.5, lv / a.size);
          a.shadow.style.transform = "translateX(-5%) scale(" + k.toFixed(2) + ")";
          a.shadow.style.opacity = k.toFixed(2);
        }
      }
      const z = a.t.move === "fly" ? 5000 : Math.round(a.y);
      if (z !== a.z) a.el.style.zIndex = a.z = z;
    },
    tick(ctx, dt) {
      if (!ctx.g) return;
      for (const a of ctx.animals) {
        a.ph += dt * 4;
        if (a.hold && !a.treat) {
          // 부탁하는 친구·찾는 친구는 그 자리에서 기다림
          a.state = "idle";
          a.wait = 0.5;
        }
        // 먼 곳(작게 보이는 곳)에서는 화면상 속도도 느리게 → 원근감
        const speed = (a.t.move === "fly" ? 70 : a.t.move === "swim" ? 30 : a.t.slow ? 16 : a.t.move === "hop" ? 60 : 46) * (a.treat ? 1.8 : 1) * (a.t.move === "walk" || a.t.move === "hop" ? 0.35 + 0.65 * a.s : 1);
        if (a.state === "idle") {
          a.wait -= dt;
          a.el.classList.remove("walking");
          if (a.t.move === "fly") a.el.classList.add("flying");
          if (a.wait <= 0) {
            const p = a.treat || this.randPos(ctx, a.t.move, a);
            a.tx = p.x;
            a.ty = p.y;
            a.state = "walk";
          }
        } else {
          const dx = a.tx - a.x,
            dy = a.ty - a.y,
            d = Math.hypot(dx, dy);
          if (d < 4) {
            a.state = "idle";
            a.wait = a.t.move === "fly" ? U.randf(0.3, 1) : U.randf(1, 3.5);
            if (a.treat) this.eat(ctx, a);
          } else {
            const st = Math.min(d, speed * dt);
            a.x += (dx / d) * st;
            a.y += (dy / d) * st;
            if (Math.abs(dx) > 2) a.el.classList.toggle("left", dx < 0);
            a.el.classList.add(a.t.move === "fly" ? "flying" : "walking");
          }
        }
        this.place(ctx, a);
      }
    },
    /* ---------- 🔍 찾기 놀이: "토끼! 어디 있을까?" → 그 친구를 콕 (3번 찾으면 끝) ----------
       동물원 안의 친구 이름(서로 다른 것)이 2가지 이상일 때. 2가지뿐이면 찍어도 맞는 판이라 열쇠 별 없음 */
    findList(ctx) {
      return ctx.use3d ? (ctx.z3 ? ctx.z3.animals : []) : ctx.animals || [];
    },
    findStart(ctx) {
      const names = [...new Set(this.findList(ctx).map((a) => a.t && a.t.name).filter(Boolean))];
      if (names.length < 2) {
        U.replay(ctx.bPaint, "jump");
        KP.voice.say("색칠 공방에서 동물을 색칠해서 보내 주세요!");
        return;
      }
      U.$$(".zDel,.z3Tip,.zCare", ctx.W).forEach((e) => e.remove());
      this.wantDrop(ctx);
      ctx.find = { n: 0, target: null, last: null, busy: false, card: U.btn("", "zFind") };
      ctx.W.appendChild(ctx.find.card);
      ctx.find.card.addEventListener("click", () => {
        const f = ctx.find;
        if (!f || f.busy || f.cardHit) return;
        KP.voice.say(f.target + "! 어디 있을까?");
      });
      ctx.bFind.classList.add("on");
      KP.audio.sfx("open");
      this.findNext(ctx);
    },
    findNext(ctx) {
      const f = ctx.find;
      if (!f) return;
      const list = this.findList(ctx);
      const names = [...new Set(list.map((a) => a.t && a.t.name).filter(Boolean))];
      if (names.length < 2) return this.findEnd(ctx, false);
      // 직전 친구는 빼고, 자연 음성이 있는 이름을 먼저
      let pool = names.filter((n) => n !== f.last);
      const nat = pool.filter((n) => !KP.voice._natUrls || KP.voice._natUrls(n + "! 어디 있을까?"));
      if (nat.length) pool = nat;
      // 화면 밖·단추 뒤에 있는 친구는 되도록 묻지 않음 (눌러도 단추가 눌림)
      const open = (a) => {
        const b = this.boxOf(ctx, a),
          x = (b.x0 + b.x1) / 2,
          y = (b.y0 + b.y1) / 2,
          w = ctx.W.clientWidth;
        return x > 24 && x < w - 24 && y > 24 && y < ctx.W.clientHeight - 16 && !(y < 84 && (x < 90 || x > w - 160));
      };
      const vis = pool.filter((n) => list.some((a) => a.t && a.t.name === n && open(a)));
      if (vis.length) pool = vis;
      f.target = U.pick(pool);
      f.last = f.target;
      f.busy = f.cardHit = false;
      f.bad = 0;
      f.lastBad = null;
      if (f.who) f.who.hold = false;
      const same = list.filter((a) => a.t && a.t.name === f.target);
      f.who = same.find(open) || same[0];
      f.who.hold = true; // 찾을 친구는 그 자리에서 기다림
      f.card.classList.remove("ok");
      // 카드 그림 = 내가 칠한 바로 그 친구 (예전엔 노란 사자 그림인데 동물원의 내 사자는 보라색 → 못 알아봄, 2026-12-24)
      f.card.innerHTML = '<div class="pic">' + KP.zooThumb(f.who.item) + "</div><span>" + f.target + "</span><i>" + "●".repeat(f.n) + "○".repeat(3 - f.n) + "</i>";
      if (names.length < 3) ctx.fewChoice(); // 보기 2가지 → 찍어도 맞음
      ctx.say(f.target + "! 어디 있을까?");
      // 힌트: 그 친구 자리를 가리킴 → 그 판은 열쇠 별 없음
      ctx.hint(
        () => {
          if (!ctx.find) return null;
          const a = this.findList(ctx).find((q) => q.t && q.t.name === ctx.find.target);
          return a ? this.handAt(ctx, a) : null;
        },
        f.target + "! 어디 있을까?",
        { answer: true }
      );
    },
    /** 찾기 놀이 중 친구를 눌렀을 때 — true 면 원래 인사(이름·울음)는 하지 않음 */
    findTap(ctx, a, e) {
      const f = ctx.find;
      if (!f || !f.target) return false;
      if (f.busy) return true;
      // 2.5D: 겹친 친구 뒤에 '찾는 친구'가 손가락 아래 있으면 그 친구로 (큰 코끼리 뒤 토끼 등, 2026-11-09 콜드 리뷰)
      if (a.t.name !== f.target && e && !ctx.use3d) {
        const alt = (ctx.animals || []).find((q) => {
          if (!q.t || q.t.name !== f.target || !q.el) return false;
          const r = (q.el.querySelector(".zBob") || q.el).getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        if (alt) a = alt;
      }
      if (a.t.name !== f.target) {
        // 같은 친구를 연달아 톡톡 누른 것은 한 번으로 (2026-12-24: 누를 때마다 '틀림'이 쌓이던 것)
        const now = Date.now(),
          again = now - (f.badAt || 0) < (f.lastBad === a ? 2500 : 900);
        if (again) return true;
        f.lastBad = a;
        f.badAt = now;
        f.bad++;
        ctx.miss(null, a.t.name + "! 다시 찾아봐요!"); // 누른 친구 이름도 알려 줌
        if (f.bad === 2) this.findHelp(ctx, f);
        return true;
      }
      f.busy = true;
      f.n++;
      f.card.innerHTML = f.card.innerHTML.replace(/<i>.*<\/i>/, "<i>" + "●".repeat(f.n) + "○".repeat(3 - f.n) + "</i>");
      U.replay(f.card, "ok");
      if (ctx.use3d) ctx.z3.hearts(a, 4);
      else this.hearts(ctx, a, 4);
      KP.audio.sfx("sparkle");
      KP.voice.say(f.target + "! 찾았다!");
      (async () => {
        await ctx.wait(900);
        if (ctx.find !== f) return;
        const last = f.n >= 3;
        const ok = await ctx.win({ msg: last ? "모두 찾았다!" : "찾았다!", big: last });
        if (ok === false || ctx.find !== f) return;
        if (last) this.findEnd(ctx, true);
        else this.findNext(ctx);
      })();
      return true;
    },
    /** 두 번 틀리면 찾는 친구가 폴짝폴짝 뛰어 알려 줌 (알려 준 판은 열쇠 별 없음) */
    findHelp(ctx, f) {
      const tg = f.target,
        who = f.who;
      ctx.noStar();
      const hop = () => {
        if (ctx.find !== f || f.busy || f.target !== tg || !this.findList(ctx).includes(who)) return;
        this.jumpA(ctx, who);
        this.heartsA(ctx, who, 1);
        KP.audio.sfx("boing");
        ctx.after(2000, hop);
      };
      ctx.after(1300, hop);
    },
    findEnd(ctx, done) {
      if (!ctx.find) return;
      if (ctx.find.who) ctx.find.who.hold = false;
      ctx.find.card.remove();
      ctx.find = null;
      ctx.bFind.classList.remove("on");
      if (!done) KP.audio.sfx("back");
      ctx.say("동물 친구들을 콕 눌러 보세요!");
      this.freeHint(ctx);
      this.wantNext(ctx, 6000);
    },
    poke(ctx, a, e) {
      if (ctx.find && this.findTap(ctx, a, e)) {
        U.replay(a.el, "jump");
        return;
      }
      U.replay(a.el, "jump");
      if (this.pokeHungry(ctx, a)) return;
      const nm = a.t.name;
      KP.voice.say(nm + "! " + a.t.cry + " 내가 색칠한 " + U.josa(nm, "이에요/예요") + "!");
      KP.audio.sfx(U.pick(["boing", "pop", "tap2"]));
      this.hearts(ctx, a, 2);
    },
    /** 배고픈 친구를 누르면 무엇이 먹고 싶은지 다시 말해 줌 */
    pokeHungry(ctx, a) {
      const v = ctx.want;
      if (!v || v.a !== a || v.over || v.kind !== "food") return false;
      if (v.tray) {
        KP.voice.say(v.ask);
        U.replay(v.el.firstChild, "pulse");
      }
      return true;
    },
    hearts(ctx, a, n) {
      const W = ctx.W;
      for (let i = 0; i < n; i++) {
        const h = U.el("div", "zHeart", KP.E(U.pick(["💖", "💕", "⭐"])));
        h.style.left = a.x - 14 + U.randf(-20, 20) + "px";
        h.style.top = a.y - a.size * 0.9 * (a.s || 1) + "px";
        h.style.animationDelay = i * 0.15 + "s";
        W.appendChild(h);
        setTimeout(() => h.remove(), 1500);
      }
    },
    dropTreat(ctx, x, y, o = {}) {
      const W = ctx.W,
        g = ctx.g;
      y = U.clamp(y, g.y0, g.y1);
      // 연못 안이면 연못 가장자리 밖으로
      if (this.inPond(ctx, x, y)) {
        const p = g.pond;
        let dx = (x - p.cx) / p.rx,
          dy = (y - p.cy) / p.ry;
        if (!dx && !dy) dx = -1;
        const k = 1 / Math.hypot(dx, dy);
        x = p.cx + dx * k * p.rx * 1.2;
        y = p.cy + dy * k * p.ry * 1.45;
        if (y > g.y1) {
          y = p.cy - p.ry * 1.45;
        }
      }
      const em = o.em || U.pick(["🍎", "🥕", "🍌", "🐟", "🍖", "🌽"]);
      const t = U.el("div", "zTreat", KP.E(em));
      const sc = this.sc(ctx, y);
      t.style.left = x - 20 + "px";
      t.style.top = "-50px";
      t.style.zIndex = Math.round(y) - 1;
      t.style.transform = "scale(" + sc.toFixed(2) + ")";
      W.appendChild(t);
      requestAnimationFrame(() => (t.style.top = y - 34 + "px"));
      KP.audio.sfx("drop");
      const tr = { x, y, el: t, taken: false, done: o.done };
      ctx.treatsArr.push(tr);
      // 가장 가까운 땅 친구가 먹으러 감
      const free = ctx.animals.filter((a) => (a.t.move === "walk" || a.t.move === "hop") && !a.treat),
        rest = free.filter((a) => !a.hold); // 기다리는 친구밖에 없으면 그 친구라도 먹음
      const land = o.to ? [o.to] : rest.length ? rest : free;
      if (o.to && o.to.treat) {
        // 먹으러 가던 다른 간식은 치움
        o.to.treat.taken = true;
        o.to.treat.el.remove();
      }
      land.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));
      const a = land[0];
      if (a) {
        a.treat = tr;
        a.tx = x;
        a.ty = y;
        a.state = "walk";
      } else ctx.after(4000, () => t.remove());
    },
    eat(ctx, a) {
      const tr = a.treat;
      a.treat = null;
      if (!tr || tr.taken) return;
      tr.taken = true;
      tr.el.remove();
      U.replay(a.el, "jump");
      this.hearts(ctx, a, 3);
      KP.audio.sfx("bubble");
      if (tr.done) return tr.done(); // 부탁 들어주기
      KP.voice.say(U.pick(["냠냠! 맛있다!", "고마워요!", "냠냠냠!"]));
    },
    treats(ctx) {
      if (ctx.use3d) {
        if (!ctx.z3.animals.length) return;
        ctx.z3.treatTime();
        KP.voice.say("간식 시간이에요!");
        return;
      }
      if (!ctx.animals.length) return;
      for (let i = 0; i < 3; i++)
        ctx.after(i * 250, () => {
          const p = this.randPos(ctx, "walk");
          this.dropTreat(ctx, p.x, p.y);
        });
      KP.voice.say("간식 시간이에요!");
    },
    callAll(ctx) {
      if (ctx.find) this.findEnd(ctx, true);
      if (this.findList(ctx).length) this.wantDrop(ctx, 9000); // 모이는 동안은 부탁을 쉼
      if (ctx.use3d) {
        const z = ctx.z3;
        if (!z.animals.length) return;
        KP.audio.sfx("levelup");
        KP.voice.say("모두 모여라! 하나, 둘, 셋!");
        z.resetView();
        z.callAll();
        ctx.after(4200, () => {
          z.animals.forEach((a, i) => ctx.after(i * 90, () => !z.dead && z.cheer(a)));
          KP.confetti(100);
          KP.audio.jingle();
        });
        return;
      }
      if (!ctx.animals.length) return;
      const g = ctx.g;
      KP.audio.sfx("levelup");
      KP.voice.say("모두 모여라! 하나, 둘, 셋!");
      // 화면 앞쪽(가까운 곳)으로 모여 → 걸어오며 커짐
      const land = ctx.animals.filter((a) => a.t.move !== "swim" && a.t.move !== "fly");
      const cx = g.w * 0.42,
        cy = g.y0 + (g.y1 - g.y0) * 0.66;
      ctx.animals.forEach((a) => {
        if (a.t.move === "swim") return;
        if (a.treat) {
          // 먹으러 가던 간식은 치움
          a.treat.taken = true;
          a.treat.el.remove();
          a.treat = null;
        }
        if (a.t.move === "fly") {
          a.tx = U.randf(0.3, 0.6) * g.w;
          a.ty = g.hz * 0.6;
        } else {
          const i = land.indexOf(a),
            ang = Math.PI * (0.1 + (0.8 * (i + 0.5)) / land.length);
          let x = cx + Math.cos(ang) * g.w * 0.28,
            y = cy + Math.sin(ang) * (g.y1 - g.y0) * 0.26 - (g.y1 - g.y0) * 0.1;
          for (let k = 0; k < 20 && this.inPond(ctx, x, y); k++) x -= g.w * 0.03;
          a.tx = x;
          a.ty = y;
        }
        a.state = "walk";
      });
      ctx.treatsArr = ctx.treatsArr.filter((t) => !t.taken);
      ctx.after(3200, () => {
        ctx.animals.forEach((a, i) => ctx.after(i * 80, () => U.replay(a.el, "jump")));
        KP.confetti(100);
        KP.audio.jingle();
      });
    },
    askDelete(ctx, a) {
      this.restButton(ctx, a, U.clamp(a.x - 80, 4, ctx.W.clientWidth - 180), Math.max(4, a.y - a.size * (a.s || 1) - 50), () => {
        // 먹으러 가던 간식이 있으면 같이 치움 (안 치우면 화면에 영영 남음)
        if (a.treat) {
          a.treat.taken = true;
          if (a.treat.el) a.treat.el.remove();
          a.treat = null;
        }
        a.el.style.transition = "opacity .5s";
        a.el.style.opacity = "0";
        ctx.animals = ctx.animals.filter((x) => x !== a);
        setTimeout(() => a.el.remove(), 520);
      });
    },
  });
})();

;

/* ==== js/games/make/zoo3d.js ==== */
/* =====================================================================
   🦁 내 동물원 — 점토 3D (Three.js r170, vendor/three.module.min.js 를 필요할 때만 불러옴)
   - 배경: 점토 디오라마 그림 6종(assets/zoo-bg) — 날마다 바뀌고 🏞️ 버튼으로 바꿀 수 있음.
     그림과 같은 원근 카메라(bgCam)로 3D 를 그 위에 겹침 (그림은 CSS 배경 → 그리기 비용 0)
   - 🧸 3D 인형 친구(doll.js): 칠한 그림을 정면 투영으로 입힌 점토 인형, 뼈대 없이 부위 가중치로 절차적 움직임
   - 🐾 도안 동물(zoo-clay.js, Clay 2.0): 옆모습 도안을 통통한 점토 조각으로 — 다리·꼬리·머리·날개 관절
   - 동물 콕 → 폴짝 + 말, 빈 땅 콕 → 간식, 모두 모여라, 꾹 → 집에서 쉬기(zoo.js)
   - 자동 화질(zoo3d:q) · 가장 낮은 화질에서도 느리면 그림 동물원으로(onSlow) · 화면이 끊기면 새로(onLost)
   - WebGL 이 안 되면 zoo.js 의 2.5D 화면으로 자동 전환
===================================================================== */
"use strict";
(function () {
  const U = KP.u;
  let THREE = null;
  let loading = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;

  /* ---------------- 배경 그림 (1600×900) — 손으로 정한 값 (시험판 lab/zoo/bgs.js 그대로 + 연못) ----------------
     vh 지평선 높이(그림 비율) · near 맨 아래 줄에서 세상 1단위 크기 · fov 화각 · poly 걷는 풀밭(그림 좌표 0~1)
     focus 잘릴 때 남길 곳 · sun 햇빛 방향/색 · pond 그림 속 연못 물(타원, 그림 좌표) — 물고기가 헤엄침 */
  const BGS = {
    A: {
      file: "assets/zoo-bg/bg-A-zoo.jpg", vh: 0.3, near: 0.165, fov: 40, focus: [0.5, 0.66], sun: [-0.45, 1, 0.6], sunCol: "#fff3e0",
      poly: [[0.2, 0.615], [0.35, 0.615], [0.4, 0.575], [0.47, 0.545], [0.6, 0.54], [0.66, 0.555], [0.73, 0.6], [0.86, 0.61], [0.875, 0.66], [0.84, 0.71], [0.76, 0.78], [0.69, 0.86], [0.67, 0.93], [0.25, 0.93], [0.21, 0.85], [0.14, 0.76], [0.14, 0.68]],
      pond: { u: 0.255, v: 0.555, ru: 0.055, rv: 0.025 },
    },
    B: {
      file: "assets/zoo-bg/bg-B-farm.jpg", vh: -0.5, near: 0.17, fov: 40, focus: [0.52, 0.6], sun: [-0.5, 1, 0.45], sunCol: "#fff1dc",
      poly: [[0.3, 0.42], [0.36, 0.37], [0.55, 0.36], [0.62, 0.43], [0.8, 0.46], [0.83, 0.56], [0.84, 0.64], [0.79, 0.72], [0.66, 0.79], [0.6, 0.86], [0.31, 0.86], [0.28, 0.76], [0.18, 0.7], [0.16, 0.6], [0.19, 0.5], [0.26, 0.47]],
      pond: { u: 0.765, v: 0.325, ru: 0.08, rv: 0.04 },
    },
    C: {
      file: "assets/zoo-bg/bg-C-zoo.jpg", vh: 0.1, near: 0.18, fov: 40, focus: [0.5, 0.62], sun: [-0.35, 1, 0.55], sunCol: "#fff4dc",
      poly: [[0.32, 0.385], [0.45, 0.345], [0.62, 0.345], [0.76, 0.37], [0.8, 0.43], [0.86, 0.52], [0.89, 0.6], [0.86, 0.71], [0.8, 0.82], [0.7, 0.9], [0.36, 0.91], [0.27, 0.84], [0.15, 0.71], [0.11, 0.6], [0.2, 0.565], [0.29, 0.52], [0.31, 0.44]],
      pond: { u: 0.13, v: 0.43, ru: 0.095, rv: 0.055 },
    },
    D: {
      file: "assets/zoo-bg/bg-D-farm.jpg", vh: -0.12, near: 0.17, fov: 40, focus: [0.5, 0.6], sun: [-0.4, 1, 0.5], sunCol: "#fff2da",
      poly: [[0.12, 0.38], [0.24, 0.3], [0.4, 0.27], [0.6, 0.27], [0.7, 0.37], [0.84, 0.4], [0.9, 0.48], [0.88, 0.6], [0.8, 0.72], [0.66, 0.8], [0.36, 0.8], [0.24, 0.73], [0.14, 0.62], [0.11, 0.5]],
      pond: { u: 0.875, v: 0.275, ru: 0.095, rv: 0.04 },
    },
    E: {
      file: "assets/zoo-bg/bg-E-camp.jpg", vh: -0.25, near: 0.165, fov: 40, focus: [0.5, 0.6], sun: [-0.5, 1, 0.5], sunCol: "#fff6e4",
      poly: [[0.07, 0.5], [0.24, 0.43], [0.36, 0.3], [0.52, 0.24], [0.7, 0.24], [0.78, 0.34], [0.9, 0.42], [0.93, 0.52], [0.9, 0.66], [0.88, 0.9], [0.14, 0.9], [0.12, 0.76], [0.06, 0.62]],
    },
    F: {
      file: "assets/zoo-bg/bg-F-park.jpg", vh: -0.08, near: 0.17, fov: 40, focus: [0.48, 0.6], sun: [-0.6, 0.9, 0.35], sunCol: "#ffeccc",
      poly: [[0.27, 0.45], [0.36, 0.38], [0.5, 0.36], [0.68, 0.37], [0.74, 0.45], [0.8, 0.54], [0.88, 0.63], [0.86, 0.74], [0.76, 0.86], [0.62, 0.9], [0.32, 0.9], [0.25, 0.84], [0.26, 0.7], [0.18, 0.6], [0.22, 0.52]],
    },
  };
  const BG_IDS = Object.keys(BGS);
  const IA = 16 / 9;
  // 그림에 맞춘 카메라(bgCam)·다각형 안 판정은 공용 clay-stage.js (놀이 무대와 같이 씀)
  const inPoly = (pts, x, y) => KP.clayStage.inPoly(pts, x, y);
  const bgCam = (def, vw, vh) => KP.clayStage.bgCam(def, vw, vh);

  KP.zoo3d = {
    ok: null,
    BG_IDS,
    /** WebGL 지원 여부 (한 번만 검사) */
    supported() {
      if (this.ok === null) this.ok = KP.clayStage.supported();
      return this.ok;
    },
    load() {
      if (THREE) return Promise.resolve(THREE);
      if (!loading)
        loading = KP.clayStage
          .load()
          .then((m) => {
            THREE = m;
            KP.CLAY2.use(m);
            return m;
          })
          .catch((e) => {
            loading = null;
            throw e;
          });
      return loading;
    },
    create(ctx, host, T) {
      try {
        return (this._last = new World(ctx, host, T));
      } catch (e) {
        this.ok = false; // WebGL 을 아예 못 만들면 그때만 3D 끄기
        throw e;
      }
    },
  };

  /* ---------------- 함께 쓰는 작은 것들 ---------------- */
  const DOLL_H = 1.6; // 인형 키 (세상 단위, 종의 move.size 를 곱함)
  const CLAY_K = 1.3; // 도안 동물 크기 배율 (인형과 어울리게)
  const CLAY_GAIN = 1.2; // 도안 동물 밝기 맞춤 (인형과 같은 빛에서 아이 그림 색이 그대로 보이게)
  let G = null;
  function geos() {
    if (G) return G;
    G = {
      sph: new THREE.SphereGeometry(1, 18, 12),
      sphLo: new THREE.SphereGeometry(1, 10, 8),
      cone: new THREE.ConeGeometry(1, 1, 14),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
      cap: new THREE.CapsuleGeometry(0.13, 0.29, 4, 10),
      ban: new THREE.TorusGeometry(0.3, 0.085, 7, 12, 2.6),
      plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    };
    return G;
  }
  const treatMats = new Map();
  function treatMat(color, roughness) {
    const k = color + roughness;
    if (!treatMats.has(k)) treatMats.set(k, new THREE.MeshStandardMaterial({ color, roughness }));
    return treatMats.get(k);
  }
  const angDiff = (a, b) => {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  function canvasOf(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h || w;
    return c;
  }
  const loadImg = (src) =>
    new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });

  /* ================================================================= 3D 세계 */
  function World(ctx, host, T) {
    this.ctx = ctx;
    this.host = host;
    this.T = T;
    geos();
    this.hi = Math.min(screen.width || 0, screen.height || 0) >= 600;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "default" }));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0x000000, 0);
    r.domElement.className = "z3Canvas";
    // three.js 가 캔버스에 style="display:block" 을 직접 적어, 그림 동물원으로 바꿔도 멈춘 3D 동물이 겹쳐 보이고
    // 빈 땅을 누르면 그 '유령' 동물이 눌리던 것 → 지워서 CSS(.mode3d 일 때만 보임)를 따르게 (2026-12-24)
    r.domElement.style.display = "";
    this.bgEl = U.el("div", "z3Bg");
    host.appendChild(this.bgEl);
    host.appendChild(r.domElement);
    // 화면이 잠깐 끊기면(백그라운드·메모리 부족) 동물원이 새로 만들어 다시 보여 줌 (멈춘 화면으로 두지 않게) — 정리 중이면 무시
    r.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (this.dead) return;
      this.lost = true;
      if (this.onLost) this._lostT = setTimeout(() => this.onLost(), 600);
    });
    const S = (this.scene = new THREE.Scene());
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
    this.hemi = new THREE.HemisphereLight(0xeef6ff, 0xd8cfb8, 0.62 * Math.PI);
    this.sun = new THREE.DirectionalLight(0xfff3e0, 0.5 * Math.PI);
    S.add(this.hemi, this.sun, this.sun.target);
    this.cam = { az: 0, taz: 0, baseAz: 0, zoom: 1, tzoom: 1 }; // 고정 카메라 (그림과 같은 원근 — 돌리기 없음)
    this.animals = [];
    this.treats = [];
    this.kinds = {}; // 인형 종: 모양·얼굴 (같은 종이 같이 씀)
    this.res = new Map(); // 동물 하나의 그림 자원 (item.id → {…}) — 다시 꾸밀 때 재사용
    this.seq = 0;
    this.time = 0;
    this.makeShared();
    const qs = KP.store.get("zoo3d:q", null);
    this.q = qs && Number.isFinite(qs.q) ? clamp(qs.q, 0, 3) : 0;
    if (qs && this.q > 0 && Date.now() - (qs.t || 0) > 7 * 864e5) this.q--; // 7일 지나면 한 단계 올려 다시 시도
    this.applyQ(this.q);
    this.bindInput();
    this.setBg(BG_IDS[0]);
    if (window.ResizeObserver) (this.ro = new ResizeObserver(() => this.resize())).observe(host);
  }
  const W3 = World.prototype;

  W3.makeShared = function () {
    // 점토 결(인형) · 발밑 그림자 원판 — 공용 clay-stage.js 와 같은 것
    this.grainT = KP.clayStage.grainTex();
    this.blobT = KP.clayStage.blobTex();
    this.contactM = new THREE.MeshBasicMaterial({ map: this.blobT, transparent: true, depthWrite: false, color: 0x1d3a12, opacity: 0.42 });
    this.castM = new THREE.MeshBasicMaterial({ map: this.blobT, transparent: true, depthWrite: false, color: 0x1d3a12, opacity: 0.2 });
    // Clay 2.0 가장자리 하늘빛(림)
    this.rimU = { value: new THREE.Color("#eaf6ff") };
    this.eyeMat = this.clayMat({ vertexColors: true, specular: 0x8c8c8c, shininess: 70 });
  };
  /** Clay 2.0 재질: 은은한 광택 + 가장자리 하늘빛 */
  W3.clayMat = function (params) {
    const m = new THREE.MeshPhongMaterial(params);
    const rimU = this.rimU;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.rimCol = rimU;
      sh.fragmentShader =
        "uniform vec3 rimCol;\n" +
        sh.fragmentShader.replace(
          "#include <opaque_fragment>",
          "float rimK = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );\noutgoingLight += rimCol * ( rimK * rimK * rimK ) * 0.12;\n#include <opaque_fragment>"
        );
    };
    m.customProgramCacheKey = () => "clay2rim";
    return m;
  };

  /** 다 쓴 세계 정리 (화면이 끊겨 새로 만들 때·느려서 그림 동물원으로 바꿀 때) */
  W3.dispose = function () {
    if (this.dead) return;
    this.dead = this.lost = true;
    clearTimeout(this._lostT);
    clearTimeout(this._slowT);
    if (this.ro) this.ro.disconnect();
    this.clear();
    for (const R of this.res.values()) this.freeRes(R);
    this.res.clear();
    for (const k of Object.values(this.kinds)) {
      k.geo.dispose();
      k.faceT.dispose();
    }
    this.kinds = {};
    this.dropPond();
    for (const x of [this.grainT, this.blobT, this.contactM, this.castM, this.eyeMat]) x.dispose();
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss(); // 그래픽 메모리를 바로 돌려줌 (iPad)
    } catch (e) {}
    this.renderer.domElement.remove();
    this.bgEl.remove();
  };

  /* ---------- 배경 ---------- */
  W3.setBg = function (id) {
    const def = BGS[id] || BGS.A;
    if (this.bgDef === def) return;
    this.bgId = BGS[id] ? id : "A";
    this.bgDef = def;
    this.bgEl.style.backgroundImage = 'url("' + def.file + '")';
    this.sunDir = new THREE.Vector3(def.sun[0], def.sun[1], def.sun[2]).normalize();
    this.sun.position.copy(this.sunDir).multiplyScalar(10);
    this.lightUp();
    // 그림의 하늘·풀밭 평균색 → 하늘빛(위)·땅 반사빛(아래). 아이 그림 색이 너무 변하지 않게 흰색 쪽으로 많이 섞음
    const im = new Image();
    im.onload = () => {
      if (this.dead || this.bgDef !== def) return;
      const c = canvasOf(64, 36), g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(im, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data, sky = [0, 0, 0, 0], grass = [0, 0, 0, 0];
      for (let y = 0; y < 36; y++)
        for (let x = 0; x < 64; x++) {
          const i = (y * 64 + x) * 4, u = (x + 0.5) / 64, v = (y + 0.5) / 36;
          const a = inPoly(def.poly, u, v) ? grass : v < 0.12 ? sky : null;
          if (a) {
            a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++;
          }
        }
      const av = (a, f) => (a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : f);
      def.tint = { sky: av(sky, [170, 210, 240]), grass: av(grass, [120, 180, 90]) };
      this.lightUp();
    };
    im.src = def.file;
    this.w = 0; // 다음 resize 에서 카메라 다시
    this.resize();
  };
  /** 빛: 배경 그림의 해 방향·색 + 하늘/풀빛 (밤에는 어둡게) */
  W3.lightUp = function () {
    const def = this.bgDef, t = def.tint, n = !!this.night;
    this.sun.color.set(n ? "#b8c8ff" : def.sunCol || "#fff3e0");
    if (t) {
      this.hemi.color.setRGB(...t.sky.map((v) => (v / 255) * 0.35 + 0.65), THREE.SRGBColorSpace);
      this.hemi.groundColor.setRGB(...t.grass.map((v, k) => (v / 255) * 0.4 + [0.85, 0.8, 0.7][k] * 0.6), THREE.SRGBColorSpace);
      this.rimU.value.setRGB(...t.sky.map((v) => (v / 255) * 0.4 + 0.6), THREE.SRGBColorSpace);
      const gm = t.grass.map((v) => v / 255);
      this.contactM.color.setRGB(gm[0] * 0.25, gm[1] * 0.3, gm[2] * 0.2, THREE.SRGBColorSpace);
      this.castM.color.copy(this.contactM.color);
    }
    this.hemi.intensity = (n ? 0.42 : 0.62) * Math.PI;
    this.sun.intensity = (n ? 0.2 : 0.5) * Math.PI;
  };
  W3.setNight = function (n) {
    this.night = !!n;
    this.bgEl.classList.toggle("night", this.night);
    this.lightUp();
  };

  /* ---------- 크기 · 카메라 ---------- */
  W3.resize = function () {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h || (w === this.w && h === this.h)) return;
    this.w = w;
    this.h = h;
    const r = this.renderer;
    r.setSize(w, h, false);
    r.domElement.style.width = w + "px";
    r.domElement.style.height = h + "px";
    const cam = (this.bc = bgCam(this.bgDef, w, h));
    const c = this.camera;
    c.fov = cam.fov;
    c.position.set(...cam.pos);
    c.lookAt(...cam.target);
    c.aspect = cam.view.fw / cam.view.fh;
    c.setViewOffset(cam.view.fw, cam.view.fh, cam.view.ox, cam.view.oy, w, h);
    c.updateProjectionMatrix();
    this.bgEl.style.backgroundSize = cam.view.fw + "px " + cam.view.fh + "px";
    this.bgEl.style.backgroundPosition = -cam.view.ox + "px " + -cam.view.oy + "px";
    this.sk = Math.min(1, cam.scale * 1.55); // 좁은 화면(폰 세로)은 덜 줄임
    this.setupPond();
    this.placeAll();
    this.render();
  };
  /** 동물 하나의 폭·키 (세상 단위) */
  W3.dims = function (a) {
    if (a.type === "doll") a.w = a.kind.w * a.size, a.h = a.size;
    else {
      const m = a.art.model, s = 0.01 * a.size;
      a.w = (m.bbox.x1 - m.bbox.x0) * s;
      a.h = (m.foot[1] - m.bbox.y0) * s;
    }
  };
  W3.sizeOf = function (a) {
    const sk = this.sk || 1;
    if (a.type === "doll") a.size = DOLL_H * a.kind.mv.size * sk;
    else {
      a.size = a.rig.size * CLAY_K * sk;
      if (a.swim && this.pond) a.size = Math.min(a.size, this.pond.fish);
    }
    this.dims(a);
  };
  W3.inside = function (a, x, z) {
    if (!this.bc) return false;
    if (a.swim) return this.inPondXZ(x, z, 0.8);
    if (!this.bc.inside(a, x, z)) return false;
    if (this.pond && this.pond.mesh && !a.fly && this.inPondXZ(x, z, 1.25 + a.w * 0.4 / this.pond.rx)) return false;
    return true;
  };
  /** 처음 자리: 후보 여러 개 중 다른 동물과 가장 먼 곳 */
  W3.placeAll = function () {
    if (!this.bc) return;
    const done = [];
    for (const a of this.animals) {
      this.sizeOf(a);
      if (a.swim) {
        const p = this.pondPick(a);
        a.x = a.tx = p[0];
        a.z = a.tz = p[1];
        continue;
      }
      let best = null, bd = -1;
      for (let k = 0; k < 14; k++) {
        const g = this.pickFor(a);
        if (!g) continue;
        let d = 9;
        for (const q of done) d = Math.min(d, Math.hypot(g[0] - q[0], (g[1] - q[1]) * 0.8) / (q[2] + a.w));
        if (d > bd) {
          bd = d;
          best = g;
        }
      }
      if (best) {
        a.x = a.tx = best[0];
        a.z = a.tz = best[1];
        done.push([best[0], best[1], a.w]);
      }
      if (a.fly) a.y = a.ty = 0.7 + Math.random() * 0.8;
      a.state = "idle";
      a.wait = Math.random() * 1.5;
      a.isNew = 0;
      a.treat = null;
    }
  };
  W3.pickFor = function (a) {
    for (let i = 0; i < 6; i++) {
      const g = this.bc.pick(a);
      if (g && this.inside(a, g[0], g[1])) return g;
    }
    return null;
  };

  /* ---------- 연못 (물고기): 그림 속 연못이 화면에 보이면 거기, 아니면 풀밭 앞쪽에 점토 연못 ---------- */
  W3.dropPond = function () {
    const p = this.pond;
    if (p && p.mesh) {
      this.scene.remove(p.mesh);
      p.mesh.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    }
    this.pond = null;
  };
  W3.setupPond = function () {
    this.dropPond();
    if (!this.animals.some((a) => a.swim) && !this._wantPond) return;
    const bc = this.bc, d = this.bgDef.pond;
    if (d && bc.vis.u0 < d.u - d.ru * 0.3 && bc.vis.u1 > d.u + d.ru * 0.3 && bc.vis.v1 > d.v + d.rv * 0.5) {
      const c = bc.ground(d.u, d.v), l = bc.ground(d.u - d.ru, d.v), f = bc.ground(d.u, d.v - d.rv), n = bc.ground(d.u, d.v + d.rv);
      if (c && l && f && n) {
        const rx = Math.abs(c[0] - l[0]), rz = Math.abs(n[1] - f[1]) / 2;
        // 물고기 폭 ≈ 연못 반지름의 62% (물고기 도안 폭 약 150 단위 × 0.01 × size)
        this.pond = { x: c[0], z: (n[1] + f[1]) / 2, rx, rz, fish: (rx * 0.62) / 1.5 };
        return;
      }
    }
    // 점토 연못: 풀밭 앞쪽 왼쪽/오른쪽 중 들어가는 곳
    const sk = this.sk || 1, rx = 1.25 * sk, rz = 0.72 * sk;
    let at = null;
    for (const [u, v] of [[0.78, 0.8], [0.24, 0.8], [0.7, 0.7], [0.3, 0.7], [0.5, 0.78]]) {
      const uu = bc.vis.u0 + (bc.vis.u1 - bc.vis.u0) * u, vv = bc.vis.v0 + (bc.vis.v1 - bc.vis.v0) * v;
      const g = bc.ground(uu, vv);
      if (g && bc.inside({ w: rx * 2.4, h: 0.2 }, g[0], g[1])) {
        at = g;
        break;
      }
    }
    if (!at) at = bc.pick({ w: rx * 2, h: 0.2 }) || bc.ground(0.5, 0.8) || [0, -6];
    const grp = new THREE.Group();
    grp.position.set(at[0], 0, at[1]);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: "#5fb9ec", specular: 0x99bbcc, shininess: 60 }));
    water.scale.set(rx, 1, rz);
    water.position.y = 0.02;
    const deep = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2f86c8", transparent: true, opacity: 0.35, depthWrite: false }));
    deep.scale.set(rx * 0.6, 1, rz * 0.55);
    deep.position.y = 0.025;
    grp.add(water, deep);
    const stones = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, s = (0.16 + ((i * 7) % 4) * 0.025) * sk;
      const g = new THREE.IcosahedronGeometry(1, 1);
      g.scale(s * 1.3, s * 0.7, s);
      g.rotateY(a);
      g.translate(Math.cos(a) * rx * 1.04, s * 0.3, Math.sin(a) * rz * 1.08);
      stones.push(g);
    }
    const sg = mergeGeos(stones);
    const sm = new THREE.Mesh(sg, new THREE.MeshPhongMaterial({ color: "#b9c0cc", shininess: 8, flatShading: false }));
    grp.add(sm);
    this.scene.add(grp);
    this.pond = { x: at[0], z: at[1], rx, rz, mesh: grp, fish: (rx * 0.6) / 1.5 };
  };
  function mergeGeos(list) {
    let n = 0, ni = 0;
    for (const g of list) {
      n += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint32Array(ni);
    let o = 0, io = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + o;
      else for (let i = 0; i < c; i++) idx[io++] = i + o;
      o += c;
      g.dispose();
    }
    const m = new THREE.BufferGeometry();
    m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    m.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    m.setIndex(new THREE.BufferAttribute(idx, 1));
    return m;
  }
  W3.inPondXZ = function (x, z, m = 1) {
    const p = this.pond;
    if (!p) return false;
    const dx = (x - p.x) / (p.rx * m), dz = (z - p.z) / (p.rz * m);
    return dx * dx + dz * dz < 1;
  };
  W3.pondPick = function (self) {
    const p = this.pond;
    if (!p) return [0, -6];
    let best = null, bd = -1;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * 0.62;
      const q = [p.x + Math.cos(a) * p.rx * rr, p.z + Math.sin(a) * p.rz * rr];
      let d = 9;
      for (const o of this.animals) if (o !== self && o.swim) d = Math.min(d, Math.hypot(o.tx - q[0], o.tz - q[1]), Math.hypot(o.x - q[0], o.z - q[1]));
      if (d > bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  };

  /* ---------- 준비: 인형 종 모양·그림, 도안 동물 점토 굽기 (다시 꾸밀 때는 있던 것 재사용) ---------- */
  W3.prepare = async function (items) {
    const D = KP.DOLL, want = new Set(items.map((x) => x.id));
    this._wantPond = items.some((x) => this.tOf(x).move === "swim");
    // 더는 안 나오는 친구의 그림 자원 정리
    for (const [id, R] of this.res) if (!want.has(id)) {
      this.freeRes(R);
      this.res.delete(id);
    }
    const nDoll = items.filter((x) => x.tid === "doll").length;
    const texSize = nDoll > 6 || !this.hi ? 512 : 768;
    for (const it of items) {
      if (this.dead) return;
      if (this.res.has(it.id)) continue;
      try {
        if (it.tid === "doll") {
          const sp = it.species;
          if (!this.kinds[sp]) {
            const { model, B } = await D.load(sp);
            if (this.dead) return;
            this.kinds[sp] = this.addKind(sp, model, B);
          }
          const im = await loadImg(KP.safeImg(it.img));
          if (!im || this.dead) continue;
          let src = im;
          if (Math.max(im.width, im.height) > texSize) {
            src = canvasOf(texSize);
            const g = src.getContext("2d");
            g.imageSmoothingQuality = "high";
            g.drawImage(im, 0, 0, texSize, texSize);
          }
          const tex = new THREE.Texture(src);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.needsUpdate = true;
          this.res.set(it.id, { type: "doll", tex });
        } else {
          const art = await KP.CLAY2.buildArt(it);
          if (!art || this.dead) continue;
          this.res.set(it.id, this.clayRes(art));
        }
      } catch (e) {
        console.warn("동물 준비 실패", it.tid, e && e.message);
      }
      await new Promise((r) => setTimeout(r, 0)); // 한 마리씩 (화면이 멈추지 않게)
    }
  };
  W3.freeRes = function (R) {
    if (R.type === "doll") R.tex.dispose();
    else {
      R.tex.dispose();
      R.ntex.dispose();
      R.mat.dispose();
      for (const g of Object.values(R.groups)) g && g.dispose();
      for (const e of R.eyes) e.geo && e.geo.dispose();
    }
  };
  /** 도안 동물 그림 한 장 → 점토 질감·입체 (Clay 2.0) */
  W3.clayRes = function (art) {
    const C = KP.CLAY2;
    C.layout(art.model, 1.15, true);
    const bk = C.bakeClay2(art, { grain: 1 });
    const aniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const tex = new THREE.CanvasTexture(bk.colorC);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    const ntex = new THREE.CanvasTexture(bk.normalC);
    ntex.colorSpace = THREE.NoColorSpace;
    ntex.anisotropy = aniso;
    const mat = this.clayMat({ map: tex, normalMap: ntex, vertexColors: true, specular: 0x1c1a18, shininess: 14 });
    mat.color.setScalar(CLAY_GAIN);
    const groups = {}, eyes = [];
    for (const [name, gr] of Object.entries(art.model.groups)) {
      const list = [];
      for (const pc of art.model.pieces) {
        if (pc.group !== name) continue;
        if (pc.kind === "eye") eyes.push({ pc, geo: C.merge(C.pieceGeo(pc, art, [pc.cx, pc.cy], true)), group: name });
        else list.push(...C.pieceGeo(pc, art, gr.pivot, true));
      }
      groups[name] = C.merge(list);
    }
    return { type: "clay", art, tex, ntex, mat, groups, eyes };
  };
  /** 인형 종 등록: 같은 종 인형들이 모양·얼굴 텍스처를 같이 씀 */
  W3.addKind = function (id, model, B) {
    return KP.dollActor.kind(id, model, B, this.hi);
  };
  /** 인형 재질: 그림 텍스처 + 절차적 움직임 (모든 종이 같은 셰이더 하나) */
  W3.dollMat = function (tex, k) {
    return KP.dollActor.material(tex, k, this.grainT);
  };

  /* ---------- 동물 ---------- */
  W3.tOf = function (item) {
    return item.tid === "doll" ? KP.DOLL.tOf(item.species) : this.T[item.tid];
  };
  /** 동물 하나의 자기 것(재질·그림자)만 장면에서 빼고 정리 — 그림 자원(res)은 다시 꾸밀 때 재사용 */
  W3.freeAnimal = function (a) {
    this.scene.remove(a.root, a.contact, a.cast);
    if (a.type === "doll") a.mat.dispose();
  };
  W3.clear = function () {
    for (const a of this.animals) this.freeAnimal(a);
    for (const t of this.treats) this.scene.remove(t.obj);
    this.animals = [];
    this.treats = [];
  };
  W3.addAnimal = function (item, isNew) {
    const R = this.res.get(item.id);
    if (!R) return null; // 준비 못 한 친구(그림 오류 등)는 빼고
    const t = this.tOf(item);
    const a = {
      id: ++this.seq, item, t, type: R.type, x: 0, z: -5, y: 0, tx: 0, tz: -5, ty: 0, state: "idle", wait: Math.random() * 2, speed: 0,
      isNew: 0, treat: null, gather: false, look: 0, react: -1, seed: Math.random() * 100,
    };
    const S = this.scene;
    a.contact = new THREE.Mesh(G.plane, this.contactM);
    a.cast = new THREE.Mesh(G.plane, this.castM);
    a.contact.renderOrder = a.cast.renderOrder = -1;
    if (R.type === "doll") {
      const k = (a.kind = this.kinds[item.species]);
      a.mat = this.dollMat(R.tex, k);
      a.root = new THREE.Mesh(k.geo, a.mat);
      Object.assign(a, { yaw: 0, ph: Math.random() * 6, amp: 0, sq: 0, sqv: 0, happy: 0, hop: 0, M: k.mv });
      a.hopper = k.mv.hop > 0;
    } else {
      const art = (a.art = R.art), m = art.model;
      a.rig = m.rig;
      a.fly = !!m.rig.fly;
      a.swim = !!m.rig.swim;
      a.hopper = !!m.rig.hop;
      const obj = new THREE.Group(), poseO = new THREE.Group();
      obj.add(poseO);
      const joints = {};
      for (const [name, gr] of Object.entries(m.groups)) {
        const j = new THREE.Group(), parent = gr.parent ? joints[gr.parent] : null;
        const pp = parent ? m.groups[gr.parent].pivot : m.foot;
        j.position.set(gr.pivot[0] - pp[0], -(gr.pivot[1] - pp[1]), 0);
        (parent || poseO).add(j);
        joints[name] = j;
        if (R.groups[name]) j.add(new THREE.Mesh(R.groups[name], R.mat));
      }
      const eyes = [];
      for (const e of R.eyes) {
        if (!e.geo) continue;
        const pv = m.groups[e.group].pivot, mesh = new THREE.Mesh(e.geo, this.eyeMat);
        mesh.position.set(e.pc.cx - pv[0], -(e.pc.cy - pv[1]), 0);
        joints[e.group].add(mesh);
        eyes.push(mesh);
      }
      a.root = obj;
      Object.assign(a, { poseO, joints, eyes, walk: Math.random() * 6, face: Math.random() < 0.5 ? 1 : -1, turn: 0, hopT: 0, blinkT: 1 + Math.random() * 3, blink: 0, wag: Math.random() * 6, flap: Math.random() * 6, oyaw: 0 });
      a.faceShow = a.face;
    }
    S.add(a.contact, a.cast, a.root);
    this.animals.push(a);
    if (a.swim && !this.pond) this.setupPond();
    this.sizeOf(a);
    if (a.swim) {
      const p = this.pondPick(a);
      a.x = a.tx = p[0];
      a.z = a.tz = p[1];
    } else {
      // 다른 친구와 가장 먼 자리
      let best = null, bd = -1;
      for (let i = 0; i < 12; i++) {
        const g = this.pickFor(a);
        if (!g) continue;
        let d = 9;
        for (const o of this.animals) if (o !== a && !o.fly && !o.swim) d = Math.min(d, Math.hypot(o.x - g[0], (o.z - g[1]) * 0.8) / ((o.w + a.w) / 2));
        if (d > bd) {
          bd = d;
          best = g;
        }
      }
      if (best) {
        a.x = a.tx = best[0];
        a.z = a.tz = best[1];
      } else if (this.bc) {
        const g = this.bc.ground(0.5, 0.75) || [0, -5];
        a.x = a.tx = g[0];
        a.z = a.tz = g[1];
      }
      if (a.fly) a.y = a.ty = 0.7 + Math.random() * 0.8;
      if (isNew && this.bc) {
        // 새 친구: 화면 왼쪽 밖에서 걸어(날아) 들어옴
        const v = this.bc.uv(a.x, 0, a.z), zc = v[2], t = Math.tan((this.bc.fov * Math.PI) / 360);
        const xl = (this.bc.vis.u0 - 0.04 - 0.5) * 2 * zc * t * IA - a.w * 0.6;
        a.tx = a.x;
        a.tz = a.z;
        a.x = xl;
        a.state = "walk";
        a.walkT = 12;
        a.isNew = 7;
        a.face = a.faceShow = 1;
      }
    }
    this.place(a, 0);
    return a;
  };

  /* ---------- 움직임 ---------- */
  const gapOf = (a, b) => ((a.w + b.w) / 2) * 1.02;
  const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, (az - bz) * 0.8);
  /** 걸어갈 곳 고르기 — 인형: 정면~3/4 위주(얼굴이 보이게), 도안 동물: 옆모습 위주(±25°) */
  W3.pickWalk = function (a) {
    let best = null, bs = -1e9;
    const tn = Math.tan(25 * DEG);
    for (let k = 0; k < 10; k++) {
      const g = this.pickFor(a);
      if (!g) continue;
      const dx = g[0] - a.x, dz = g[1] - a.z, d = Math.hypot(dx, dz);
      if (d < 0.35) continue;
      let crowd = false;
      for (const o of this.animals) {
        if (o === a || o.fly || o.swim) continue;
        const gp = gapOf(a, o);
        if (dist2(g[0], g[1], o.x, o.z) < gp || (o.state === "walk" && dist2(g[0], g[1], o.tx, o.tz) < gp)) {
          crowd = true;
          break;
        }
      }
      if (crowd) continue;
      let score;
      if (a.type === "doll") score = (dz >= 0 ? 1 : 1 + (dz / (Math.abs(dx) + 0.01)) * 0.8) - d * 0.08 + Math.random() * 0.3;
      else {
        // 옆으로 걷기: 앞뒤가 많이 바뀌면 앞뒤만 줄여 봄
        let gz = g[1];
        if (Math.abs(dz) > Math.abs(dx) * tn) {
          gz = a.z + Math.sign(dz) * Math.abs(dx) * tn;
          if (!this.inside(a, g[0], gz)) continue;
        }
        g[1] = gz;
        score = Math.abs(dx) > 0.35 ? 1 - d * 0.05 + Math.random() * 0.3 : -1;
      }
      if (score > bs) {
        bs = score;
        best = g;
      }
    }
    return best;
  };
  W3.tick = function (dt) {
    if (this.lost || this.dead) return;
    this.measure();
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.resize();
    const t = this.time;
    for (const a of this.animals) this.stepA(a, dt, t);
    // 겹치지 않게 살짝 밀기 (땅 친구끼리)
    const land = this.animals.filter((a) => !a.fly && !a.swim && !a.isNew);
    for (let i = 0; i < land.length; i++)
      for (let j = i + 1; j < land.length; j++) {
        const a = land[i], b = land[j], dx = b.x - a.x, dz = (b.z - a.z) * 0.8, d = Math.hypot(dx, dz), min = gapOf(a, b) * 0.85;
        if (d > 0.001 && d < min) {
          const p = ((min - d) / d) * 0.5 * Math.min(1, dt * 4);
          const ax = a.x - dx * p, az = a.z - (dz / 0.8) * p * 0.5, bx = b.x + dx * p, bz = b.z + (dz / 0.8) * p * 0.5;
          if (this.inside(a, ax, az)) (a.x = ax), (a.z = az);
          if (this.inside(b, bx, bz)) (b.x = bx), (b.z = bz);
        }
      }
    for (const a of this.animals) this.place(a, dt);
    this.tickTreats(dt);
    this.render();
    this.frames = (this.frames || 0) + 1;
  };
  W3.stepA = function (a, dt, t) {
    if (a.isNew) a.isNew = Math.max(0, a.isNew - dt);
    if (a.react >= 0 && (a.react += dt) > 1.25) a.react = -1;
    if (a.type === "clay") {
      a.blinkT -= dt;
      if (a.blinkT <= 0) {
        a.blink = 0.16;
        a.blinkT = 2 + Math.random() * 3.5;
      }
      if (a.blink > 0) a.blink -= dt;
      a.wag += dt * (a.react >= 0 ? 16 : 8);
      if (a.turn > 0) {
        a.turn -= dt / 0.36;
        if (a.turn <= 0.5 && a.faceShow !== a.face) a.faceShow = a.face;
        if (a.turn < 0) a.turn = 0;
      }
    }
    const busy = a.treat || a.gather;
    if (a.fly) {
      // 하늘: 천천히 다른 곳으로
      a.flap += dt * (a.react >= 0 ? 30 : 20);
      a.wait -= dt;
      if (a.state !== "walk" || a.wait <= 0 || Math.hypot(a.tx - a.x, a.tz - a.z) < 0.25) {
        if (!a.gather || a.state !== "walk") {
          a.ty = 0.7 + Math.random() * 0.9;
          const g = this.pickFor(Object.assign({}, a, { y: a.ty }));
          if (g) (a.tx = g[0]), (a.tz = g[1]);
          a.gather = false;
        }
        a.state = "walk";
        a.wait = 2.5 + Math.random() * 2.5;
      }
      const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz) || 1, sp = 0.9 * this.sk * (a.isNew ? 1.4 : 1);
      if (d > 0.05) {
        a.x += (dx / d) * Math.min(d, sp * dt);
        a.z += (dz / d) * Math.min(d, sp * dt);
      }
      a.y += (a.ty - a.y) * dt * 0.8;
      const f = dx > 0.05 ? 1 : dx < -0.05 ? -1 : a.face;
      if (f !== a.face && a.turn === 0) (a.face = f), (a.turn = 1);
      return;
    }
    // 부탁하는 친구·찾는 친구(zoo.js 가 a.hold 를 켬)는 그 자리에서 기다림 → 아이가 누르기 쉽게
    const hold = a.hold && !busy && !a.isNew;
    if (a.swim) {
      a.wait = hold ? 0.5 : a.wait - dt;
      if (hold) a.state = "idle";
      if (a.state === "idle" && a.wait <= 0) {
        const p = this.pondPick(a);
        a.tx = p[0];
        a.tz = p[1];
        a.state = "walk";
      }
      if (a.state === "walk") {
        const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
        if (d < 0.05) {
          a.state = "idle";
          a.wait = 0.8 + Math.random() * 2;
        } else {
          const sp = 0.32 * this.sk;
          a.x += (dx / d) * Math.min(d, sp * dt);
          a.z += (dz / d) * Math.min(d, sp * dt);
          const f = dx > 0.02 ? 1 : dx < -0.02 ? -1 : a.face;
          if (f !== a.face && a.turn === 0) (a.face = f), (a.turn = 1);
        }
      }
      return;
    }
    // 땅
    if (a.react >= 0 && a.react < 0.9 && a.type === "clay") return; // 누르면 그 자리에서 반응
    if (hold) {
      a.state = "idle";
      a.wait = 0.5;
      a.look = 1; // 이쪽을 봄
    }
    if (a.state === "idle") {
      a.speed = Math.max(0, a.speed - dt * 3);
      a.wait -= dt;
      if (a.wait <= 0) {
        let g = null;
        if (a.treat) g = [a.treat.ax, a.treat.az];
        else if (!a.gather) g = this.pickWalk(a);
        if (g) {
          a.tx = g[0];
          a.tz = g[1];
          a.state = "walk";
          a.walkT = 12;
          a.hopT = a.hopper ? 99 : Math.random() < 0.25 ? 1.4 : 0;
          if (a.type === "clay") {
            const f = a.tx > a.x ? 1 : -1;
            if (f !== a.face) (a.face = f), (a.turn = 1);
          }
        } else a.wait = 0.6 + Math.random();
      }
    } else {
      const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
      // a.speed: 화면 크기와 무관한 빠르기 (도안 동물 다리 박자용) — 실제 이동은 × mul
      const doll = a.type === "doll", mul = doll ? a.size / DOLL_H : this.sk;
      const base = doll ? a.M.speed * 1.15 : (a.hopT > 0 ? 1.0 : 0.6) * (a.rig.slow ? 0.45 : 1);
      const vmax = base * (busy ? 1.8 : 1) * (a.isNew ? 1.3 : 1) * (doll && a.happy > 0.2 ? 1.4 : 1);
      a.speed = Math.min(vmax, a.speed + dt * 2.2);
      if (a.hopT > 0 && !a.hopper) a.hopT -= dt;
      a.walkT -= dt;
      if (d < 0.06 || (a.walkT <= 0 && !busy && !a.isNew)) {
        a.state = "idle";
        a.wait = busy ? 0 : 1.2 + Math.random() * 2.8;
        if (a.treat) this.eat(a);
        else if (a.gather) {
          a.gather = false;
          a.look = 4;
          a.wait = 4;
        }
      } else {
        const st = Math.min(d, a.speed * mul * dt), nx = a.x + (dx / d) * st, nz = a.z + (dz / d) * st;
        let block = false;
        if (!a.isNew && !busy)
          for (const o of this.animals) {
            if (o === a || o.fly || o.swim) continue;
            const gp = gapOf(a, o), now = dist2(a.x, a.z, o.x, o.z), next = dist2(nx, nz, o.x, o.z);
            if (next < gp && next < now) {
              block = true;
              break;
            }
          }
        if (block) {
          a.state = "idle";
          a.wait = 0.3 + Math.random() * 0.6;
        } else if (a.isNew || busy || this.inside(a, nx, nz)) {
          a.x = nx;
          a.z = nz;
        } else {
          a.state = "idle";
          a.wait = 0.5;
        }
        if (a.type === "clay") {
          const f = dx > 0.05 ? 1 : dx < -0.05 ? -1 : a.face;
          if (f !== a.face && a.turn === 0) (a.face = f), (a.turn = 1);
          a.walk += dt * a.speed * 9.5;
        }
      }
    }
    if (a.look > 0) a.look -= dt;
  };

  /** 화면에 놓기 (자세·그림자) */
  W3.place = function (a, dt) {
    const t = this.time, sun = this.sunDir || new THREE.Vector3(-0.4, 1, 0.5);
    let topY = 0;
    if (a.type === "doll") {
      KP.dollActor.pose(a, dt, t); // 인형 자세 (공용 doll-actor.js — 놀이 무대와 같이 씀)
    } else {
      const C = KP.CLAY2, m = a.art.model, s = C.U * a.size;
      const ps = C.pose(a, t);
      a.root.position.set(a.x, a.swim ? 0.06 * this.sk : a.y, a.z);
      // 옆모습 위주: 걷는 방향 쪽으로 최대 ±25°, 서 있을 땐 카메라 쪽으로 10° (입체가 보이게)
      const mir = ps.root.mirror, moving = !a.fly && a.state === "walk" && a.react < 0;
      let ty = -mir * 10 * DEG;
      if (moving) ty = clamp(-mir * Math.atan2(a.tz - a.z, Math.abs(a.tx - a.x) + 1e-6), -25 * DEG, 25 * DEG);
      if (a.turn > 0) ty = 0;
      if (a.omir !== mir) {
        a.oyaw = a.omir == null ? ty : -(a.oyaw || 0);
        a.omir = mir;
      }
      a.oyaw += (ty - a.oyaw) * Math.min(1, dt * 4);
      let ksx = 1, ksy = 1, by = 0, headBob = 0;
      const sp = Math.min(1, a.speed / 0.6);
      if (moving && !(a.hopT > 0)) {
        const c = Math.cos(2 * a.walk);
        ksy = 1 - 0.04 * c * sp;
        ksx = 1 + 0.028 * c * sp;
        by = Math.abs(Math.sin(a.walk)) * 1.6 * sp;
        headBob = Math.sin(2 * a.walk - 0.8) * 2.4 * sp;
      } else if (!a.fly && a.react < 0) {
        const b = Math.sin(t * 2.3 + a.id * 1.7);
        ksy = 1 + 0.018 * b;
        ksx = 1 - 0.012 * b;
      }
      a.root.rotation.y = ps.root.ry * DEG + a.oyaw;
      a.root.scale.set(s * ps.root.mirror, s, s);
      a.poseO.position.y = ps.root.y + by;
      a.poseO.rotation.z = -ps.root.rz * DEG;
      a.poseO.scale.set(ps.root.sx * ksx, ps.root.sy * ksy, (ps.root.sx * ksx + ps.root.sy * ksy) / 2);
      for (const [name, gr] of Object.entries(m.groups)) {
        if (!gr.parent) continue;
        const j = a.joints[name], q = ps.g[name];
        j.rotation.z = (q && q.rz ? -q.rz * DEG : 0) + (name === "head" ? -headBob * DEG : 0);
        j.rotation.y = q && q.ry ? (gr.flap ? 1 : -1) * q.ry * DEG : 0;
        j.scale.set((q && q.sx) || 1, (q && q.sy) || 1, 1);
      }
      for (const e of a.eyes) e.scale.y = ps.eye;
      a.bobY = (ps.root.y + by) * s;
      topY = a.fly ? a.y : 0;
    }
    // 그림자: 발밑 접촉 + 햇빛 반대쪽으로 길게. 하늘 친구는 높이 따라 작고 흐리게
    const hgt = a.fly ? a.y : a.bobY || 0;
    const sr = a.w * 0.62 * (a.swim ? 0.7 : 1), k = 1 - Math.min(0.6, hgt * 0.35);
    a.contact.position.set(a.x, 0.003, a.z + 0.02 * a.h);
    a.contact.scale.set(sr * k, 1, sr * 0.55 * k);
    a.contact.visible = !a.swim;
    const sl = Math.hypot(sun.x, sun.z) || 1, L = clamp(1.6 / Math.max(0.3, sun.y / sl), 0.6, 2.4) * 0.5 * a.h;
    a.cast.visible = !a.fly && !a.swim;
    a.cast.position.set(a.x - (sun.x / sl) * L * 0.55, 0.002, a.z - (sun.z / sl) * L * 0.55);
    a.cast.rotation.y = Math.atan2(-sun.x, -sun.z);
    a.cast.scale.set(sr * 0.95, 1, sr * 0.6 + L);
    void topY;
  };

  /** 화질 단계: 0 고화질 · 1 해상도↓ · 2 더↓ · 3 최저 */
  W3.applyQ = function (q) {
    this.q = q;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(dpr, [2, 1.5, 1.25, 1][q]));
    if (this.w) this.renderer.setSize(this.w, this.h, false);
  };
  /** 느린 기기면 화질을 한 단계씩 낮춤 (초당 약 28장 미만이 이어질 때) */
  W3.measure = function () {
    const now = performance.now();
    if (!this._warm) this._warm = now + 3000; // 처음 3초(불러오기)는 빼고
    const f = now - (this._lt || now);
    this._lt = now;
    if (now < this._warm || f <= 0 || f > 3000) return; // 3초 넘는 틈은 화면이 가려졌던 것
    this._fs = (this._fs || 0) + f;
    this._fn = (this._fn || 0) + 1;
    if (this._fs < 4000 || this._fn < 8) return; // 약 4초마다 판단
    const avg = this._fs / this._fn;
    this._fs = this._fn = 0;
    this.fps = Math.round(1000 / avg);
    if (avg > 36 && this.q < 3) {
      this.applyQ(this.q + 1);
      KP.store.set("zoo3d:q", { q: this.q, t: Date.now() });
      this._warm = now + 1500;
    } else if (this.q >= 3 && avg > 55) {
      // 가장 낮은 화질에서도 초당 18장도 안 나오면(두 번 연속) 그림 동물원으로
      this._slowN = (this._slowN || 0) + 1;
      if (this._slowN >= 2 && this.onSlow && !this._slowTold) {
        this._slowTold = true;
        this._slowT = setTimeout(() => this.onSlow(), 0); // 지금 그리는 장면을 마친 뒤에
      }
    } else this._slowN = 0;
  };
  W3.render = function () {
    if (this.lost || this.dead || !this.bc) return;
    this.renderer.render(this.scene, this.camera);
  };

  /* ---------- 간식 ---------- */
  W3.makeTreat = function (kind) {
    const g = new THREE.Group();
    kind = kind || U.pick(["apple", "carrot", "corn", "banana", "berry"]);
    if (kind === "apple") {
      const a = new THREE.Mesh(G.sph, treatMat("#ff4d5e", 0.35));
      a.scale.set(0.32, 0.29, 0.32);
      const s = new THREE.Mesh(G.cyl, treatMat("#6b4226", 0.7));
      s.position.y = 0.32;
      s.scale.set(0.03, 0.14, 0.03);
      const l = new THREE.Mesh(G.sphLo, treatMat("#4fae45", 0.7));
      l.position.set(0.09, 0.34, 0);
      l.scale.set(0.11, 0.03, 0.06);
      g.add(a, s, l);
      g.userData.rest = 0.29;
    } else if (kind === "carrot") {
      const c = new THREE.Mesh(G.cone, treatMat("#ff8a2b", 0.35));
      c.scale.set(0.16, 0.6, 0.16);
      c.rotation.z = Math.PI / 2;
      g.add(c);
      for (let i = 0; i < 3; i++) {
        const l = new THREE.Mesh(G.cone, treatMat("#3f9a3c", 0.7));
        l.position.set(-0.36, 0, (i - 1) * 0.05);
        l.scale.set(0.04, 0.22, 0.04);
        l.rotation.z = Math.PI / 2 + (i - 1) * 0.4;
        g.add(l);
      }
      g.userData.rest = 0.16;
    } else if (kind === "banana") {
      const b = new THREE.Mesh(G.ban, treatMat("#ffd83d", 0.4));
      const t = new THREE.Mesh(G.sphLo, treatMat("#6b4226", 0.7));
      t.position.set(0.3, 0, 0);
      t.scale.setScalar(0.07);
      const t2 = t.clone();
      t2.position.set(0.3 * Math.cos(2.6), 0.3 * Math.sin(2.6), 0);
      g.add(b, t, t2);
      b.position.y = t.position.y = -0.1;
      t2.position.y -= 0.1;
      g.userData.rest = 0.12;
    } else if (kind === "berry") {
      const b = new THREE.Mesh(G.sph, treatMat("#f2304a", 0.35));
      b.scale.set(0.25, 0.27, 0.25);
      const t = new THREE.Mesh(G.cone, treatMat("#f2304a", 0.35));
      t.rotation.x = Math.PI;
      t.position.y = -0.17;
      t.scale.set(0.215, 0.32, 0.215);
      const l = new THREE.Mesh(G.cone, treatMat("#4fae45", 0.7));
      l.position.y = 0.27;
      l.scale.set(0.2, 0.12, 0.2);
      g.add(b, t, l);
      g.userData.rest = 0.33;
    } else {
      const c = new THREE.Mesh(G.cap, treatMat("#ffd54a", 0.35));
      c.rotation.z = Math.PI / 2;
      const l = new THREE.Mesh(G.sph, treatMat("#7fc95a", 0.7));
      l.position.set(-0.12, 0.02, 0);
      l.scale.set(0.2, 0.12, 0.16);
      g.add(c, l);
      g.userData.rest = 0.14;
    }
    return g;
  };
  /** 땅 위 점을 풀밭 안으로 (풀밭 가운데 쪽으로 당김) */
  W3.toGrass = function (x, z) {
    const probe = { w: 0.6 * this.sk, h: 0.3, fly: false };
    if (this.inside(probe, x, z)) return [x, z];
    const c = this.bc.ground((this.bc.vis.u0 + this.bc.vis.u1) / 2, Math.min(this.bc.vis.v1 - 0.12, 0.8)) || [0, -6];
    for (let i = 1; i <= 20; i++) {
      const k = i / 20, px = x + (c[0] - x) * k, pz = z + (c[1] - z) * k;
      if (this.inside(probe, px, pz)) return [px, pz];
    }
    return this.bc.pick(probe);
  };
  /** o.kind 간식 종류 · o.to 이 친구에게만 · o.done 다 먹으면 부름 (부탁 들어주기, zoo.js) */
  W3.dropTreat = function (x, z, o = {}) {
    const p = this.toGrass(x, z);
    if (!p) return;
    [x, z] = p;
    const obj = this.makeTreat(o.kind), k = 0.75 * this.sk;
    obj.scale.setScalar(k);
    obj.position.set(x, 4, z);
    obj.rotation.y = Math.random() * 6;
    this.scene.add(obj);
    const tr = { x, z, obj, vy: 0, rest: obj.userData.rest * k, bounce: 2, taken: false, k, done: o.done };
    this.treats.push(tr);
    KP.audio.sfx("drop");
    const free = this.animals.filter((a) => !a.fly && !a.swim && !a.treat && !a.isNew), rest = free.filter((a) => !a.hold);
    const land = o.to ? [o.to] : rest.length ? rest : free; // 기다리는 친구밖에 없으면 그 친구라도 먹음
    if (o.to && o.to.treat) this.removeTreat(o.to.treat); // 먹으러 가던 다른 간식은 치움
    land.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
    const a = land[0];
    if (a) {
      // 간식 바로 옆에서 멈춤 (입이 간식에 닿게: 도안 동물은 옆, 인형은 앞)
      const side = a.type === "clay" ? (a.x < x ? -1 : 1) : 0;
      tr.ax = x + side * a.w * 0.55;
      tr.az = z + (side ? 0 : 0.35 * a.h);
      if (!this.inside(a, tr.ax, tr.az)) (tr.ax = x), (tr.az = z);
      a.treat = tr;
      a.gather = false;
      a.state = "idle";
      a.wait = 0;
    } else this.ctx.after(4000, () => this.removeTreat(tr));
    return tr;
  };
  /** 부탁한 친구 바로 옆에 간식을 떨어뜨려 줌 */
  W3.feed = function (a, kind, done) {
    const c = this.bc.ground((this.bc.vis.u0 + this.bc.vis.u1) / 2, 0.7) || [a.x, a.z];
    return !!this.dropTreat(a.x + (c[0] >= a.x ? 1 : -1) * a.w * 1.1, a.z + 0.2 * a.h, { kind, to: a, done });
  };
  /** 화면에서 동물이 차지하는 네모 (동물원 화면 기준, 누르기 판정과 같은 크기) */
  W3.boxOf = function (a) {
    const y0 = a.fly ? a.y : 0, b = this.project(a.x, y0, a.z), x = b.x, by = b.y, tp = this.project(a.x, y0 + a.h * 1.05, a.z).y;
    const hh = Math.max(40, by - tp), hw = Math.max(34, hh * (a.w / a.h) * 0.55);
    return { x0: x - hw, x1: x + hw, y0: a.swim ? by - hh * 1.3 : tp - 8, y1: a.swim ? by + hh * 0.5 : by + 10 };
  };
  W3.tickTreats = function (dt) {
    for (const t of this.treats) {
      if (t.vy !== undefined) {
        t.vy -= 22 * dt;
        t.obj.position.y += t.vy * dt;
        if (t.obj.position.y < t.rest) {
          t.obj.position.y = t.rest;
          t.vy = t.bounce > 0 ? -t.vy * 0.35 : 0;
          t.bounce--;
          if (t.bounce < 0) delete t.vy;
        }
      }
      if (t.eating !== undefined) {
        t.eating -= dt;
        t.obj.scale.setScalar(Math.max(0.01, (t.eating / 0.3) * t.k));
        if (t.eating <= 0) {
          this.scene.remove(t.obj);
          t.gone = true;
        }
      }
    }
    if (this.treats.some((t) => t.gone)) this.treats = this.treats.filter((t) => !t.gone);
  };
  W3.removeTreat = function (tr) {
    if (!tr || tr.gone || tr.eating !== undefined) return;
    tr.taken = true;
    tr.eating = 0.3;
  };
  W3.eat = function (a) {
    const tr = a.treat;
    a.treat = null;
    if (!tr || tr.taken) return;
    if (a.type === "clay" && Math.abs(tr.x - a.x) > 0.05) {
      const f = tr.x > a.x ? 1 : -1;
      if (f !== a.face) (a.face = f), (a.turn = 1);
    }
    this.removeTreat(tr);
    this.cheer(a);
    this.hearts(a, 3);
    KP.audio.sfx("bubble");
    if (tr.done) return tr.done(); // 부탁 들어주기: 말은 zoo.js 가
    KP.voice.say(U.pick(["냠냠! 맛있다!", "고마워요!", "냠냠냠!"]));
  };
  W3.treatTime = function () {
    for (let i = 0; i < 3; i++)
      this.ctx.after(i * 250, () => {
        if (this.dead || !this.bc) return;
        const g = this.bc.pick({ w: 0.6 * this.sk, h: 0.3 });
        if (g) this.dropTreat(g[0], g[1]);
      });
  };
  /** 📣 모두 모여라: 땅 친구는 앞쪽에 줄지어, 하늘 친구는 그 위로 */
  W3.callAll = function () {
    const bc = this.bc;
    if (!bc) return;
    this.treats.forEach((t) => this.removeTreat(t));
    const land = this.animals.filter((a) => !a.fly && !a.swim);
    land.forEach((a) => (a.treat = null));
    const uc = (bc.vis.u0 + bc.vis.u1) / 2;
    const rows = [];
    let left = land.slice().sort((p, q) => q.w - p.w);
    for (let r = 0; r < 6 && left.length; r++) {
      const v = Math.min(bc.vis.v1 - 0.08, 0.92) - r * 0.12 * (this.sk || 1);
      const c = bc.ground(uc, v);
      if (!c) break;
      // 이 줄에서 풀밭 안인 왼쪽·오른쪽 끝
      const probe = { w: 0.5, h: 0.3 };
      let x0 = c[0], x1 = c[0];
      for (let i = 0; i < 60 && this.inside(probe, x0 - 0.15, c[1]); i++) x0 -= 0.15;
      for (let i = 0; i < 60 && this.inside(probe, x1 + 0.15, c[1]); i++) x1 += 0.15;
      if (x1 - x0 < 0.5) continue;
      const row = [];
      let wsum = 0;
      for (const a of left) {
        if (wsum + a.w * 1.1 > x1 - x0 && row.length) break;
        row.push(a);
        wsum += a.w * 1.1;
      }
      left = left.slice(row.length);
      let x = (x0 + x1) / 2 - wsum / 2;
      for (const a of row) {
        const ax = x + a.w * 0.55;
        x += a.w * 1.1;
        let g = [ax, c[1]];
        if (!this.inside(a, g[0], g[1])) g = this.toGrass(g[0], g[1]) || g;
        a.tx = g[0];
        a.tz = g[1];
      }
      rows.push(row);
    }
    for (const a of land) {
      if (left.includes(a)) {
        const g = this.pickFor(a);
        if (g) (a.tx = g[0]), (a.tz = g[1]);
      }
      a.state = "walk";
      a.walkT = 12;
      a.gather = true;
      a.hopT = a.hopper ? 99 : 0;
      if (a.type === "clay") {
        const f = a.tx > a.x ? 1 : -1;
        if (f !== a.face) (a.face = f), (a.turn = 1);
      }
    }
    for (const a of this.animals)
      if (a.fly) {
        const g = bc.ground(uc + (Math.random() - 0.5) * 0.2, Math.min(bc.vis.v1 - 0.25, 0.7));
        if (g) (a.tx = g[0]), (a.tz = g[1]);
        a.ty = 1.2 + Math.random() * 0.5;
        a.state = "walk";
        a.gather = true;
        a.wait = 4;
      }
  };
  /** 다 같이 폴짝 (모여라 끝·간식 먹기) */
  W3.cheer = function (a) {
    if (a.type === "doll") {
      a.sqv = 7;
      a.happy = 1;
      a.hop = 0.0001;
    } else a.react = 0;
  };

  /* ---------- 화면 좌표 ---------- */
  const v3 = { x: 0, y: 0, z: 0 };
  W3.project = function (x, y, z) {
    const v = (this._v = this._v || new THREE.Vector3()).set(x, y, z).project(this.camera);
    v3.x = ((v.x + 1) / 2) * this.w;
    v3.y = ((1 - v.y) / 2) * this.h;
    v3.z = v.z;
    return v3;
  };
  W3.toScreen = function (a, up = 1) {
    const p = this.project(a.x, (a.fly ? a.y : 0) + a.h * up, a.z);
    return { x: p.x, y: p.y };
  };
  W3.hearts = function (a, n) {
    const p = this.toScreen(a);
    for (let i = 0; i < n; i++) {
      const h = U.el("div", "zHeart", KP.E(U.pick(["💖", "💕", "⭐"])));
      h.style.left = p.x - 14 + U.randf(-20, 20) + "px";
      h.style.top = p.y - 20 + "px";
      h.style.animationDelay = i * 0.15 + "s";
      this.host.appendChild(h);
      setTimeout(() => h.remove(), 1500);
    }
  };

  /* ---------- 터치: 동물은 화면에서 넉넉한 네모로 (어린아이 손가락), 빈 땅은 간식 ---------- */
  W3.pick = function (cx, cy) {
    const rc = this.renderer.domElement.getBoundingClientRect(), px = cx - rc.left, py = cy - rc.top;
    let best = null, bz = 9;
    for (const a of this.animals) {
      const y0 = a.fly ? a.y : 0;
      const b = this.project(a.x, y0, a.z), bx = b.x, by = b.y, bzz = b.z;
      const tp = this.project(a.x, y0 + a.h * 1.05, a.z).y;
      const hh = Math.max(40, by - tp), hw = Math.max(34, hh * (a.w / a.h) * 0.55);
      const top = a.swim ? by - hh * 1.3 : tp - 8, bot = a.swim ? by + hh * 0.5 : by + 10;
      if (px > bx - hw && px < bx + hw && py > top && py < bot) {
        if (this.prefer && this.prefer(a)) return { animal: a }; // 찾기 놀이(zoo.js): 겹친 친구 뒤에 가려진 '찾는 친구'를 눌러도 그 친구로
        if (bzz < bz) {
          best = a;
          bz = bzz;
        }
      }
    }
    if (best) return { animal: best };
    const ray = (this._ray = this._ray || new THREE.Raycaster());
    ray.setFromCamera(new THREE.Vector2((px / rc.width) * 2 - 1, -(py / rc.height) * 2 + 1), this.camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y < -1e-4) {
      const s = -o.y / d.y;
      return { ground: { x: o.x + d.x * s, z: o.z + d.z * s } };
    }
    return {};
  };
  W3.bindInput = function () {
    const el = this.renderer.domElement;
    let start = null, lp = 0;
    el.addEventListener("pointerdown", (e) => {
      KP.audio.unlock();
      if (start) return; // 두 번째 손가락은 무시
      start = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      const hit = this.pick(e.clientX, e.clientY);
      start.animal = hit.animal || null;
      if (hit.animal) {
        this.poke(hit.animal);
        clearTimeout(lp);
        lp = setTimeout(() => start && !start.moved && this.onDelete && this.onDelete(hit.animal), 1200); // 꾹 → 집에서 쉬기 버튼
      }
    });
    el.addEventListener("pointermove", (e) => {
      if (!start || e.pointerId !== start.id) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) {
        start.moved = true;
        clearTimeout(lp);
      }
    });
    const end = (e) => {
      if (!start || e.pointerId !== start.id) return;
      clearTimeout(lp);
      if (!start.moved && !start.animal && e.type === "pointerup") {
        const hit = this.pick(e.clientX, e.clientY);
        if (hit.ground && this.animals.length) this.dropTreat(hit.ground.x, hit.ground.z);
      }
      start = null;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  };
  W3.poke = function (a) {
    this.cheer(a);
    a.look = 1.8;
    if (this.onPoke && this.onPoke(a)) return; // 찾기 놀이(zoo.js)가 맡음 — 이름·울음 인사는 하지 않음
    if (a.state === "walk" && !a.treat && !a.gather && !a.isNew && !a.fly && !a.swim) {
      a.state = "idle";
      a.wait = 2;
    }
    const nm = a.t.name;
    KP.voice.say(nm + "! " + a.t.cry + " 내가 색칠한 " + U.josa(nm, "이에요/예요") + "!");
    KP.audio.sfx(U.pick(["boing", "pop", "tap2"]));
    this.hearts(a, 2);
  };
  W3.remove = function (a) {
    this.animals = this.animals.filter((x) => x !== a);
    if (a.treat) this.removeTreat(a.treat);
    // 작아지며 사라짐
    let k = 1;
    const sx = a.root.scale.x, sy = a.root.scale.y, sz = a.root.scale.z;
    const shrink = () => {
      if (this.dead) return;
      k -= 0.08;
      a.root.scale.set(sx * Math.max(0.01, k), sy * Math.max(0.01, k), sz * Math.max(0.01, k));
      a.contact.scale.multiplyScalar(0.92);
      a.cast.scale.multiplyScalar(0.92);
      this.render();
      if (k > 0) requestAnimationFrame(shrink);
      else this.freeAnimal(a);
    };
    shrink();
  };
  W3.resetView = function () {};
})();
