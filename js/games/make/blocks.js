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
    l: [[["b-cube", "b-arch", "b-window", "b-tower", "b-bar", "b-long", "b-tri", "b-small"]], [["b-cyl", "b-half", "d-cone", "d-roof", "d-flag", "d-door", "d-window", "d-flower", "d-star"]], [["b-ice", "b-icebar", "b-jelly", "b-jellybar", "b-wheel"]]],
    p: [[["b-arch", "b-window", "b-tower"], ["b-bar", "b-tri", "b-long"], ["b-cube", "b-small"]], [["d-roof", "d-cone", "d-flag"], ["b-half", "b-cyl", "d-door", "d-window"], ["d-flower", "d-star"]], [["b-icebar", "b-jellybar"], ["b-ice", "b-jelly"], ["b-wheel"]]],
  };
  /* 새 블록 묶음(세 번째 쪽): 얼음(미끄러움)·젤리(통통 튐)·바퀴(굴러감). 쌓는 동안은 다른 블록과 똑같이 '고정'이고(안정 판정·저장 형식 그대로),
     성질은 물리로 움직일 때(와르르·떨어질 때)만 달라짐. 그림 파일이 오기 전에는 코드로 그린 임시 그림 */
  const NEWK = ["b-ice", "b-icebar", "b-jelly", "b-jellybar", "b-wheel"];
  const isIce = (k) => k === "b-ice" || k === "b-icebar", isJelly = (k) => k === "b-jelly" || k === "b-jellybar";
  const mat = (k) => (isIce(k) ? [0.02, 0.03, 0.1] : isJelly(k) ? [0.7, 1, 0.82] : k === "b-wheel" ? [0.9, 1.2, 0.3] : [0.6, 1, 0.16]); // 마찰·정지 마찰·튐
  const TRAYK = { "b-long": 0.75, "b-small": 1.25, "d-door": 1.15, "d-window": 1.15, "d-flower": 1.25, "d-star": 1.2 }; // 앞쪽 줄에서만 크기 보정
  const ALL = ROWS.l.flat(2).filter((k) => !NEWK.includes(k));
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
    "b-ice": rect(100, 100), "b-icebar": rect(200, 100), "b-jelly": rect(100, 100), "b-jellybar": rect(200, 100),
    "b-wheel": { w: 100, h: 100, parts: [[...Array(20)].map((_, i) => [50.62 * Math.sin(((i + 0.5) / 20) * 2 * Math.PI), 50.62 * Math.cos(((i + 0.5) / 20) * 2 * Math.PI)])] }, // 바닥이 납작한 20각형(쌓기용). 물리에서는 동그라미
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
  OL["b-ice"] = OL["b-jelly"] = OL["b-cube"]; OL["b-icebar"] = OL["b-jellybar"] = OL["b-bar"]; OL["b-wheel"] = SHAPE["b-wheel"].parts[0].slice().reverse();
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
    artWait = Promise.all([loadOpt(), ...[...ALL, ...DINO, "ball", "ball2", "fg-l", "fg-r", "g-1", "g-2", "g-3", "g-4", ...fr].map((n) => new Promise((res) => {
      if (IMG[n]) return res();
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => { artWait = null; res(); }; // 다음에 열 때 다시
      im.src = DIR + n + ".webp";
    }))]);
    return artWait;
  }
  /* 주문해 둔 그림(tools/out/newgames4/blocks-up/order.md). 그림 파일을 assets/blocks/ 에 넣은 뒤 **아래 ART2 에 이름을 적으면** 그 그림을 쓰고,
     안 적힌 것은 있는 점토 그림이나 코드로 그린 임시 그림을 씀. (없는 파일을 찔러 보면 404 가 나서 점검(tools/test.js)에 걸리고 통신도 낭비라 목록으로 함) */
  const ART2 = ["b-ice", "b-icebar", "b-jelly", "b-jellybar", "b-wheel", "wballoon", "tornado", "eleph-stand", "eleph-spray", "bird-sit", "f-peek2"];
  const WAVE2 = false; // f-peek2 아랫줄(손 흔들기)은 아직 진짜 그림이 아님 → 깜빡임만 새 그림, 손 흔들기는 두 손 든 얼굴을 살랑살랑. 진짜 그림을 받으면 true
  const NOSE = ART2.includes("eleph-spray") ? [69, 232] : [10, 92]; // 물줄기가 나오는 코끝: 코끼리 가운데에서 오른쪽, 땅 위(세상 단위)
  const OPT = { wballoon: 0, tornado: 0, "eleph-stand": "pose/elephant-stand", "eleph-spray": "pose/elephant-happy", "f-peek2": 0, "bird-sit": "bird", "b-ice": 0, "b-icebar": 0, "b-jelly": 0, "b-jellybar": 0, "b-wheel": 0 };
  const CLAYS = { moon: "crescent-moon", sun: "sun", rainbow: "rainbow", "act-hose": "elephant" }; // 있는 점토 그림을 그대로 씀
  // 창문 속 친구 얼굴(f-*-peek.webp 340×300)의 눈 자리 [왼 x,y, 오른 x,y] — 깜빡임(임시: 눈꺼풀을 덧그림)
  const EYES = { "f-cat": [127, 190, 222, 188], "f-pig": [118, 183, 222, 183], "f-rabbit": [129, 190, 216, 192], "f-bear": [127, 168, 219, 166], "f-lion": [131, 172, 216, 170], "f-dog": [132, 168, 220, 168] };
  let optWait = null;
  function loadOpt() {
    if (optWait) return optWait;
    const get = (n, src, next) => new Promise((res) => {
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => (next ? next().then(res) : res());
      im.src = src;
    });
    const clay = (n) => (OPT[n] ? get(n, "assets/clay/" + OPT[n] + ".webp") : Promise.resolve());
    return (optWait = Promise.all([...Object.keys(OPT).map((n) => (ART2.includes(n) ? get(n, DIR + n + ".webp", () => clay(n)) : clay(n))), ...Object.keys(CLAYS).map((n) => get(n, "assets/clay/" + CLAYS[n] + ".webp"))]));
  }
  // 따라 쌓기 도안: [모양, 색, x, y] — 실제로 쌓아 본 자리(tools/out/newgames4/blocks-up/gen.js). 아래 것부터 적음
  const GUIDES = [
    [["b-arch", 2, -100, -50], ["b-arch", 1, 100, -50], ["b-long", 4, 0, -125], ["b-tower", 5, -100, -225], ["b-tower", 5, 100, -225], ["b-window", 6, 0, -375], ["b-tri", 0, 0, -500]], // 성
    [["b-tower", 1, -150, -75], ["b-tower", 1, 150, -75], ["b-long", 2, 0, -175], ["b-small", 0, -125, -225], ["b-small", 0, 125, -225], ["b-tri", 4, 0, -250]], // 다리
    [["b-cube", 1, -50, -50], ["b-cube", 1, 50, -50], ["b-bar", 0, 0, -150], ["b-cube", 2, 0, -250], ["b-small", 3, 0, -325]], // 로봇
    [["b-bar", 0, -110, -50], ["b-bar", 3, 90, -50], ["b-cube", 1, -160, -150], ["b-small", 2, -60, -125], ["b-tri", 5, 90, -150]], // 기차
    [["b-cube", 6, -125, -50], ["b-window", 2, 0, -75], ["b-cube", 6, 125, -50], ["b-small", 5, -125, -125], ["b-small", 5, 125, -125], ["b-tri", 0, 0, -200]], // 집
  ];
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
        .blkCam>.blkDim{pointer-events:none;opacity:0;background:rgb(12,18,60);inset:-6%;width:112%;height:112%}
        .blkCam>.blkDim+canvas+.blkDim{background:rgb(16,24,84)}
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
        .blkTop{position:absolute;right:10px;top:10px;display:flex;gap:10px;align-items:center;z-index:2}
        .blkTop>*{position:relative;width:var(--c);height:var(--c);flex:none;transition:opacity .25s,transform .1s}
        .blkTop>.off,.blkRe.off{opacity:0;pointer-events:none}
        .blkShot{--h:#e2f4ff;--m:#86c8f4;--d:#4f9bd8}
        .blkBtn.blkShot img.e{width:66%;height:66%;max-width:none;max-height:none}
        .blkSh{border:0;padding:0;cursor:pointer;border-radius:22%;background:#fffaf0;display:flex;align-items:center;justify-content:center;touch-action:manipulation;transform:rotate(-5deg);
          box-shadow:inset 0 -4px 6px rgba(120,80,30,.2),0 5px 8px rgba(50,70,10,.38)}
        .blkSh:active{transform:rotate(-5deg) scale(.9)}
        .blkSh img{width:84%;height:84%;object-fit:cover;border-radius:16%;pointer-events:none;background:#bfe3f5}
        .blkSh.got{animation:blkGot .5s}
        @keyframes blkGot{40%{transform:rotate(6deg) scale(1.25)}}
        .blkRe{--h:#ecfad2;--m:#a6d970;--d:#65ab3e;width:var(--rs);height:var(--rs);left:var(--rx);top:var(--ry);margin:calc(var(--rs)/-2) 0 0 calc(var(--rs)/-2);z-index:2;transition:opacity .25s,transform .1s;animation:blkRe 1.7s ease-in-out infinite}
        @keyframes blkRe{0%,100%{transform:none}50%{transform:scale(1.07)}}
        .blkRe:active{animation:none;transform:scale(.9)}
        .blkRe canvas{width:84%;height:84%;border-radius:50%;object-fit:cover;pointer-events:none}
        .blkRe i{position:absolute;right:-7%;bottom:-7%;width:46%;height:46%;border-radius:50%;background:#fff8e6;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 5px rgba(50,70,10,.38);pointer-events:none}
        .blkBtn.blkRe i img.e{width:72%;height:72%;max-width:none;max-height:none;filter:none}
        .blkRe.solo i{position:static;width:66%;height:66%;background:none;box-shadow:none}
        .blkFlash{position:absolute;inset:0;z-index:6;background:#fff;pointer-events:none;animation:blkFl .42s ease-out forwards}
        @keyframes blkFl{to{opacity:0}}
        .blkFly{position:absolute;z-index:6;pointer-events:none;border:5px solid #fffaf0;border-radius:12px;box-shadow:0 6px 12px rgba(40,25,5,.4);object-fit:cover}
        .blkShelf{position:absolute;inset:0;z-index:5;display:none;align-items:center;justify-content:center;background:rgba(60,40,20,.4)}
        .blkShelf.on{display:flex}
        .blkShelfIn{position:relative;padding:16px;border-radius:26px;background:linear-gradient(#cf9a60,#a9713d);animation:blkIn .28s cubic-bezier(.3,1.4,.5,1);
          box-shadow:inset 0 4px 5px rgba(255,255,255,.35),inset 0 -8px 10px rgba(70,35,10,.3),0 12px 24px rgba(40,25,5,.45)}
        @keyframes blkIn{from{transform:scale(.7);opacity:0}}
        .blkGrid{display:grid;grid-template-columns:repeat(var(--n),var(--w));gap:12px;min-width:var(--w);min-height:calc(var(--w)*.78)}
        .blkPic{border:0;padding:5px;margin:0;background:#fffaf0;border-radius:12px;box-shadow:0 4px 6px rgba(50,25,5,.42);cursor:pointer;width:var(--w);height:calc(var(--w)*.78);box-sizing:border-box;touch-action:manipulation;transition:transform .1s}
        .blkPic:nth-child(odd){transform:rotate(-2deg)}
        .blkPic:nth-child(even){transform:rotate(1.5deg)}
        .blkPic:active,.blkPic.sel{transform:scale(.92)}
        .blkPic img{width:100%;height:100%;object-fit:contain;border-radius:8px;display:block;background:#bfe3f5;pointer-events:none}
        .blkMore{position:absolute;left:10px;top:10px;display:flex;gap:10px;align-items:center;z-index:2;transition:opacity .25s}
        .blkMore.off{opacity:0;pointer-events:none}
        .blkMore>*{position:relative;width:var(--c);height:var(--c);flex:none;transition:opacity .2s,transform .1s}
        .blkMore.fold{flex-direction:column}
        .blkMore:not(.fold)>.blkFold{display:none}
        .blkMore.fold:not(.open)>:not(.blkFold){display:none}
        .blkFold{--h:#fff6d8;--m:#ffd76a;--d:#eeaa2c}
        .blkFold i{display:block;width:16%;height:16%;margin:0 4%;border-radius:50%;background:#fff;box-shadow:0 2px 0 rgba(150,90,0,.45)}
        .blkNight{--h:#dfe6ff;--m:#8d9fe6;--d:#5a68bd}
        .blkNight.on{--h:#fff3c4;--m:#ffcf5a;--d:#f09a2a}
        .blkBtn.blkNight img{width:70%;height:70%}
        .blkRp{--h:#f3e4ff;--m:#b78df0;--d:#8558cf;width:calc(var(--rs)*.64);height:calc(var(--rs)*.64);left:calc(var(--rx) + var(--rs)*.86 + 12px);top:var(--ry);margin:calc(var(--rs)*-.32) 0 0 calc(var(--rs)*-.32);z-index:2;transition:opacity .25s,transform .1s}
        .blkRp.off,.blkKeep.off{opacity:0;pointer-events:none}
        .blkRp svg{width:66%;height:66%;pointer-events:none;filter:drop-shadow(0 2px 1px rgba(60,20,110,.45))}
        .blkKeep{--h:#e2f4ff;--m:#86c8f4;--d:#4f9bd8;width:var(--b);height:var(--b);left:50%;bottom:16px;margin-left:calc(var(--b)/-2);z-index:3;transition:opacity .25s,transform .1s;animation:blkRe 1.1s ease-in-out infinite}
        .blkKeep:active{animation:none;transform:scale(.9)}
        .blkBtn.blkKeep img.e{width:62%;height:62%;max-width:none;max-height:none}
        .blkTape{position:absolute;left:12px;top:12px;z-index:3;display:none;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:99px;background:rgba(40,20,70,.6);pointer-events:none}
        .blk.rp .blkTape{display:flex}
        .blkTape svg{width:26px;height:26px}
        .blkTape i{width:11px;height:11px;border-radius:50%;background:#ff5a5a;animation:blkBl .9s steps(2) infinite}
        @keyframes blkBl{50%{opacity:.15}}
        .blk.rp::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;border-radius:18px;box-shadow:inset 0 0 0 5px rgba(255,250,235,.85),inset 0 0 46px 12px rgba(40,20,70,.4)}
        .blkGd{--h:#e9fbe4;--m:#9fdc8c;--d:#5fae52}
        .blkGd.on{--h:#fff3c4;--m:#ffcf5a;--d:#f09a2a}
        .blkGd canvas{width:78%;height:78%;pointer-events:none;opacity:.92}
        .blkPic canvas{width:100%;height:100%;border-radius:8px;display:block;background:#bfe3f5;pointer-events:none}
        .blkPic.cur{outline:5px solid #ffcf5a}
        .blkPic.no{background:#ffe0da;display:flex;align-items:center;justify-content:center}
        .blkPic.no img.e{width:46%;height:46%;max-width:none;max-height:none}
        .blkX{--h:#ffe0da;--m:#f58f80;--d:#d95c4e;width:56px;height:56px;right:-14px;top:-24px}
        .blkBtn.blkX img.e{width:58%;height:58%;max-width:none;max-height:none}
      `);
      const host = U.el("div", "blk"), cam = U.el("div", "blkCam"), bg = U.el("div", "blkBg"), cv = document.createElement("canvas"), an = U.el("div", "blkAn");
      const dim1 = U.el("div", "blkDim"), dim2 = U.el("div", "blkDim"); // 밤: 배경 덮개(진하게) · 장면 덮개(옅게)
      cam.append(bg, dim1, cv, dim2, an);
      const go = U.btn("", "blkBtn blkGo"), tab = U.btn("", "blkBtn blkTab");
      go.setAttribute("aria-label", "와르르");
      tab.setAttribute("aria-label", "블록과 꾸미기 바꾸기");
      // 오른쪽 위: 내 블록 선반(가장 최근 사진이 단추 얼굴) · 사진 찍기 / 풀밭 가운데: 다시 세우기(탑이 없을 때만)
      const topB = U.el("div", "blkTop"), shB = U.btn("", "blkSh off"), shotB = U.btn(KP.ui("camera", "📸"), "blkBtn blkShot off"), reB = U.btn("", "blkBtn blkRe off"), shelf = U.el("div", "blkShelf");
      shB.setAttribute("aria-label", "내 블록 선반");
      shotB.setAttribute("aria-label", "사진 찍어 저장하기");
      reB.setAttribute("aria-label", "다시 세우기");
      topB.append(shB, shotB);
      // 왼쪽 위: 덜 쓰는 단추 묶음(폰 세로에서는 '…' 단추 하나로 접힘) — 낮/밤
      const moreB = U.el("div", "blkMore"), foldB = U.btn("<i></i><i></i><i></i>", "blkBtn blkFold"), nightB = U.btn("", "blkBtn blkNight");
      foldB.setAttribute("aria-label", "단추 더 보기");
      nightB.setAttribute("aria-label", "낮과 밤 바꾸기");
      const guideB = U.btn("", "blkBtn blkGd");
      guideB.setAttribute("aria-label", "따라 쌓기 그림 고르기");
      moreB.append(foldB, nightB, guideB);
      // 풀밭 가운데 오른쪽: 다시 보기(방금 한 와르르를 느리게) / 다시 보기 끝: 가장 멋진 순간 사진 저장
      const RPSVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8a16 16 0 1 0 15.6 12.4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M42 5v13H29z" fill="#fff"/><path d="M20 16.5l12 7.5-12 7.5z" fill="#fff"/></svg>';
      const rpB = U.btn(RPSVG, "blkBtn blkRp off"), keepB = U.btn(KP.ui("camera", "📸"), "blkBtn blkKeep off"), tape = U.el("div", "blkTape", "<i></i>" + RPSVG);
      rpB.setAttribute("aria-label", "느린 화면으로 다시 보기");
      keepB.setAttribute("aria-label", "이 순간을 사진으로 저장하기");
      host.append(cam, tab, go, topB, moreB, reB, rpB, keepB, tape, shelf);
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
      let night = false, nt = 0, ntS = -1, dbgOff = 0, foldT = 0, lvSaid = 0, cloudA = 0, rbA = 0;
      const bird = { on: false, x: 0, y: 0, x0: 0, y0: 0, tx: 0, ty: 0, t: 0, away: 0 };
      const STARS = [...Array(30)].map((_, i) => [(i * 0.618 + 0.07) % 1, ((i * 0.377) % 1) * 0.62, 2 + (i % 4)]);
      let guide = null; // 따라 쌓기(고를 때만): {id, L:[{k,c,x,y, ok 채움, can 지금 놓을 수 있음}], n 채운 수, done 축하함}
      let rec = null, rp = null; // rec: 방금 한 와르르의 기록(자리·카메라) / rp: 다시 보기 진행
      const pool = [...Array(130)].map(() => ({ kind: "dust", x: 0, y: 0, r: 1, a: 0, t: 0, life: 1 })), KIND = ["dust", "star", "drop"];
      let fx = null, apexH = 600; // fx: 물풍선 비·회오리·코끼리 물대포의 지금 모습(숫자·글자만 — 다시 보기 때 그대로 베껴 둠)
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
      const tintOf = (k, c) => (isIce(k) ? "#bfe4f7" : k === "b-wheel" ? "#6c6879" : isTint(k) ? COL[c] : "#dd5650");
      /** 새 블록의 임시 그림(앞면에 덧그림). 단위 = 세상, 가운데 = 0,0 */
      function deco(q, k, c) {
        const w = SHAPE[k].w, h = SHAPE[k].h;
        q.lineCap = "round";
        if (isIce(k)) {
          const l = q.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          l.addColorStop(0, "rgba(255,255,255,.55)"); l.addColorStop(0.45, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(60,130,200,.28)");
          q.fillStyle = l; q.fillRect(-w / 2, -h / 2, w, h);
          q.strokeStyle = "rgba(255,255,255,.8)"; q.lineWidth = 5;
          [[-0.3, -0.34, -0.12, -0.14], [-0.34, -0.12, -0.26, -0.03], [0.12, 0.3, 0.3, 0.12]].forEach(([a, b, c2, d]) => { q.beginPath(); q.moveTo(a * w, b * h); q.lineTo(c2 * w, d * h); q.stroke(); });
          q.strokeStyle = "rgba(90,160,215,.45)"; q.lineWidth = 2.5; q.strokeRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22);
        } else if (isJelly(k)) {
          const l = q.createRadialGradient(-w * 0.2, -h * 0.25, 4, 0, 0, Math.max(w, h) * 0.7);
          l.addColorStop(0, "rgba(255,255,255,.5)"); l.addColorStop(0.5, "rgba(255,255,255,.08)"); l.addColorStop(1, "rgba(120,20,80,.22)");
          q.fillStyle = l; q.fillRect(-w / 2, -h / 2, w, h);
          q.fillStyle = "rgba(255,255,255,.85)"; q.beginPath(); q.ellipse(-w * 0.28, -h * 0.28, w * 0.11, h * 0.07, -0.6, 0, 7); q.fill();
          q.beginPath(); q.arc(-w * 0.12, -h * 0.36, 4, 0, 7); q.fill();
          q.fillStyle = "rgba(255,255,255,.3)"; [[0.2, 0.15, 7], [0.05, 0.28, 5], [0.3, -0.05, 4]].forEach(([x, y, r]) => { q.beginPath(); q.arc(x * w, y * h, r, 0, 7); q.fill(); });
        } else if (k === "b-wheel") {
          q.strokeStyle = "rgba(255,255,255,.22)"; q.lineWidth = 5;
          for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; q.beginPath(); q.moveTo(Math.cos(a) * 39, Math.sin(a) * 39); q.lineTo(Math.cos(a) * 47, Math.sin(a) * 47); q.stroke(); }
          q.fillStyle = "#f4efe6"; q.beginPath(); q.arc(0, 0, 31, 0, 7); q.fill();
          q.fillStyle = COL[c]; q.beginPath(); q.arc(0, 0, 25, 0, 7); q.fill();
          q.strokeStyle = "rgba(255,255,255,.75)"; q.lineWidth = 6;
          for (let i = 0; i < 3; i++) { const a = (i / 3) * 3.1416; q.beginPath(); q.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); q.lineTo(-Math.cos(a) * 20, -Math.sin(a) * 20); q.stroke(); }
          q.fillStyle = "#f4efe6"; q.beginPath(); q.arc(0, 0, 8, 0, 7); q.fill();
        }
      }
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
        const sh = SHAPE[k], u = unit(), w = sh.w * u, h = sh.h * u, im = IMG[k], col = tintOf(k, c), own = im && (isIce(k) || k === "b-wheel"); // own = 완성된 색으로 받은 그림(얼음·바퀴): 색을 또 곱하지 않음(두께 색은 그대로)
        const f0 = canvas(w, h), q = f0.getContext("2d");
        q.imageSmoothingQuality = "high";
        if (im) q.drawImage(im, 0, 0, w, h);
        else { q.fillStyle = "#efe6d6"; q.beginPath(); OL[k].forEach((p) => q.lineTo((p[0] + sh.w / 2) * u, (p[1] + sh.h / 2) * u)); q.fill(); }
        let f = f0;
        if (isTint(k)) {
          const mask = canvas(w, h), seed = (k.length * 37 + c * 53) % 120;
          mask.getContext("2d").drawImage(f0, 0, 0);
          q.globalCompositeOperation = own ? "source-atop" : "multiply";
          if (im && !own && !isJelly(k)) { q.globalAlpha = 0.55; q.drawImage(im, 0, 0, w, h); q.globalAlpha = 1; } // 그림의 결·명암을 한 번 더 곱해 진하게
          if (!own) { q.fillStyle = col; q.fillRect(0, 0, w, h); }
          q.globalCompositeOperation = "source-atop";
          if (!own && !(im && isJelly(k))) q.drawImage(grain(), seed, seed / 2, 300, 170, 0, 0, 300 * u, 170 * u);
          if (!im && NEWK.includes(k)) { q.globalCompositeOperation = "source-atop"; q.setTransform(u, 0, 0, u, w / 2, h / 2); deco(q, k, c); q.setTransform(1, 0, 0, 1, 0, 0); }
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
      /** 크게 늘려 그리는 그림(무지개·높은 구름)을 지금 크기로 한 번 구워 둠 → 매 프레임 늘려 그리지 않음. 화면이 움직이는 중이면 null */
      function sized(id, src, w, h) {
        if (V.z !== V.zt || V.cam) return null;
        const pw = Math.max(1, Math.round(w * V.r)), ph = Math.max(1, Math.round(h * V.r));
        let o = spr.get("#" + id);
        if (!o || o.width !== pw || o.height !== ph) { o = canvas(pw, ph); o.getContext("2d").drawImage(src, 0, 0, pw, ph); spr.set("#" + id, o); }
        return o;
      }
      const put = (id, src, x, y, w, h) => { const c = sized(id, src, w, h); if (c) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, Math.round(x * V.r), Math.round(y * V.r)); } else { g.setTransform(V.r, 0, 0, V.r, 0, 0); g.drawImage(src, x, y, w, h); } };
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
        mk("drop", 32, 32, (q) => {
          const l = q.createRadialGradient(13, 11, 1, 16, 16, 15);
          l.addColorStop(0, "#ffffff"); l.addColorStop(0.35, "#c9ecff"); l.addColorStop(0.8, "#6fbdf0"); l.addColorStop(1, "rgba(80,160,230,0)");
          q.fillStyle = l; q.fillRect(0, 0, 32, 32);
        });
        ["#f2727f", "#ffc94a", "#6fb6f2"].forEach((c, i) => mk("wb" + i, 72, 92, (q) => { // 물풍선(임시 그림): 통통한 물방울 모양 + 꼭지
          const b = hex(c), l = q.createRadialGradient(26, 40, 3, 36, 52, 36);
          l.addColorStop(0, "rgb(" + mixA(b, [255, 255, 255], 0.75).join(",") + ")"); l.addColorStop(0.35, c); l.addColorStop(1, "rgb(" + mixA(b, [70, 30, 70], 0.4).join(",") + ")");
          q.fillStyle = l; q.beginPath(); q.moveTo(36, 8); q.bezierCurveTo(48, 22, 70, 36, 70, 56); q.bezierCurveTo(70, 100, 2, 100, 2, 56); q.bezierCurveTo(2, 36, 24, 22, 36, 8); q.fill();
          q.fillStyle = "rgb(" + mixA(b, [70, 30, 70], 0.3).join(",") + ")"; q.beginPath(); q.moveTo(36, 12); q.lineTo(28, 1); q.lineTo(44, 1); q.fill();
          q.fillStyle = "rgba(255,255,255,.6)"; q.beginPath(); q.ellipse(22, 44, 6, 11, 0.5, 0, 7); q.fill();
        }));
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
      const cloudC = {}, bgIm = {}; // bgIm: 사진 찍을 때 쓰는 배경 그림
      function cloud(port) {
        const n = port ? "bg-p" : "bg-l";
        if (cloudC[n]) return;
        cloudC[n] = true;
        const im = new Image();
        im.onload = () => {
          bgIm[n] = im;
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
        if (rec && (rec.W !== W || rec.H !== H)) rec = null; // 화면 크기가 바뀌면 기록한 카메라가 안 맞음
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
        const rs = U.clamp(V.s * 1.9, 88, 150);
        host.style.setProperty("--c", (V.port ? 54 : low ? 50 : U.clamp(H * 0.09, 54, 72)) + "px");
        host.style.setProperty("--rs", rs + "px");
        host.style.setProperty("--rx", V.cx + "px");
        host.style.setProperty("--ry", V.gy0 - Math.max(V.s * 1.5, rs * 0.62) + "px");
        moreB.classList.toggle("fold", V.port);
        sizeShelf();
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
        const q = V.d * (lowRes && (state === "smash" || state === "clean" || state === "replay") ? 0.68 : 1), w = Math.round(V.W * q), h = Math.round(V.H * q);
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
        perch(); guideCheck();
      }
      /* ---------- 따라 쌓기: 흐린 도안을 보고 같은 자리에 놓으면 '딩'. 안 따라 해도 되고 틀림도 없음 ---------- */
      function guideCheck() {
        if (!guide) return;
        const fixed = P.filter((o) => solid(o) && !o.dyn);
        let n = 0;
        guide.L.forEach((s) => {
          s.ok = P.some((p) => p.k === s.k && !p.dyn && !p.host && Math.abs(p.x - s.x) < 14 && Math.abs(p.y - s.y) < 14);
          if (s.ok) { n++; s.can = false; return; }
          const c = cast({ k: s.k }, s.x, -4000, fixed);
          s.can = !!c && Math.abs(c.y - s.y) < 3;
        });
        guide.n = n;
        if (!n && guide.done) { guide.done = false; KP.store.set("blocks:guide", [guide.id, 0]); }
      }
      function setGuide(id) {
        const G = GUIDES[id];
        guide = G ? { id, n: 0, done: false, L: G.map(([k, c, x, y]) => ({ k, c, x, y, ok: false, can: false })), foot: Math.max(...G.map((q) => Math.abs(q[2]) + SHAPE[q[0]].w / 2)) + 30 } : null;
        KP.store.set("blocks:guide", guide ? [id, 0] : 0);
        guideCheck();
        if (guide && guide.n === guide.L.length) guide.done = true; // 이미 다 놓여 있으면 축하는 건너뜀
        guideFace(); setHint(); lastTouch = T;
      }
      /** 도안 한 장을 작은 그림으로 */
      function guideThumb(id, size, al = 1) {
        const G = GUIDES[id], c = canvas(size, size * 0.78), q = c.getContext("2d"), u = unit();
        let l = 1e9, r = -1e9, t = 1e9;
        G.forEach(([k, , x, y]) => { l = Math.min(l, x - SHAPE[k].w / 2); r = Math.max(r, x + SHAPE[k].w / 2 + EX); t = Math.min(t, y - SHAPE[k].h / 2 + EY); });
        const f = Math.min((c.width - 8) / (r - l), (c.height - 8) / -t), x0 = c.width / 2 - ((l + r) / 2) * f, y0 = c.height - 4;
        q.globalAlpha = al;
        ["b", "f"].forEach((part) => G.forEach(([k, col, x, y]) => {
          const sp = sprite(k, col), w = SHAPE[k].w, h = SHAPE[k].h;
          if (part === "b") q.drawImage(sp.b, x0 + (x - w / 2) * f, y0 + (y - h / 2 + EY) * f, (sp.b.width / u) * f, (sp.b.height / u) * f);
          else q.drawImage(sp.f, x0 + (x - w / 2) * f, y0 + (y - h / 2) * f, w * f, h * f);
        }));
        return c;
      }
      function guideFace() { guideB.innerHTML = ""; guideB.classList.toggle("on", !!guide); if (V.W) guideB.appendChild(guideThumb(guide ? guide.id : 0, 96, guide ? 1 : 0.7)); }
      function openGuide() {
        if (state !== "build" || shelfOn) return;
        shelfOn = true;
        cancelDrags();
        A.sfx("open");
        const inn = U.el("div", "blkShelfIn"), grid = U.el("div", "blkGrid"), x = U.btn(KP.ui("close", "✖️"), "blkBtn blkX");
        x.setAttribute("aria-label", "닫기");
        inn.append(grid, x);
        shelf.innerHTML = ""; shelf.appendChild(inn); shelf.classList.add("on");
        ctx.tap(x, () => closeShelf(true));
        const pickG = (id) => { A.sfx(id < 0 ? "back" : "sparkle"); setGuide(id); closeShelf(); if (id >= 0) homes.forEach((h) => { h.hop = 1; h.wow = 1; }); };
        GUIDES.forEach((G, i) => {
          const b = U.btn("", "blkPic" + (guide && guide.id === i ? " cur" : ""));
          b.setAttribute("aria-label", "이 그림 따라 쌓기");
          b.appendChild(guideThumb(i, 240));
          ctx.tap(b, () => pickG(i));
          grid.appendChild(b);
        });
        if (guide) { const b = U.btn(KP.ui("close", "✖️"), "blkPic no"); b.setAttribute("aria-label", "따라 쌓기 끄기"); ctx.tap(b, () => pickG(-1)); grid.appendChild(b); }
        sizeShelf();
        talk("골라 봐요!", true);
      }
      /* ---------- 높이 보상: 새가 꼭대기에 앉음(380) → 구름 위로(620) → 무지개(900) ---------- */
      function chirp(n = 3) { for (let i = 0; i < n; i++) A.tone(2300 + (i % 2) * 500, { to: 3100 - (i % 2) * 700, dur: 0.07, vol: 0.07, when: i * 0.11 }); }
      function perch() {
        if (state !== "build") return;
        const h = -topY();
        let top = null;
        P.forEach((p) => { if (!p.host && !p.dyn && solid(p) && (!top || bb(p).t < bb(top).t)) top = p; });
        if (top && h >= 380) {
          const b = bb(top), tx = /tri|roof|cone/.test(top.k) ? top.x : (b.l + b.r) / 2;
          if (!bird.on || bird.away) { Object.assign(bird, { on: true, away: 0, t: 0, x0: iX(V.W + 80), y0: b.t - 260, tx, ty: b.t }); bird.x = bird.x0; bird.y = bird.y0; chirp(); if (!(lvSaid & 1)) { lvSaid |= 1; talk("짹짹!"); } }
          else if (Math.abs(tx - bird.tx) > 1 || Math.abs(b.t - bird.ty) > 1) Object.assign(bird, { t: 0.3, x0: bird.x, y0: bird.y, tx, ty: b.t });
        } else if (bird.on && !bird.away) bird.away = 0.001;
        if (h >= 620 && !(lvSaid & 2)) { lvSaid |= 2; A.sfx("sparkle"); homes.forEach((q) => { q.hop = 1; q.wow = 1.5; }); }
        if (h >= 900 && !(lvSaid & 4)) { lvSaid |= 4; A.sfx("levelup"); talk("무지개!", true); homes.forEach((q) => { q.hop = 1; q.wow = 2; }); }
      }
      /* ---------- 낮/밤 ---------- */
      function nightFace() { nightB.innerHTML = '<img alt="" src="assets/clay/' + (night ? "sun" : "crescent-moon") + '.webp">'; nightB.classList.toggle("on", night); }
      function setNight(v) {
        night = v; KP.store.set("blocks:night", v ? 1 : 0); nightFace(); lastTouch = T;
        if (v) { [784, 659, 523, 392].forEach((f, i) => A.note(f, { inst: "marimba", dur: 0.4, vol: 0.16, when: i * 0.16 })); A.sfx("sparkle"); talk("하늘 높이 별이 떴어요!", true); }
        else { [392, 523, 659, 784].forEach((f, i) => A.note(f, { inst: "marimba", dur: 0.3, vol: 0.16, when: i * 0.1 })); talk("해님이 반짝!", true); }
        homes.forEach((q) => { q.hop = 1; q.wow = 1.2; });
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
        const GS = guide ? guide.L.filter((s) => !s.ok && s.can && s.k === p.k) : [], gfoot = guide && !guide.done && auto ? guide.foot : 0;
        const xs = new Set(), near = auto ? 1e9 : 95 + w2;
        others.forEach((o) => {
          const b = bb(o);
          if (b.r < x - near || b.l > x + near) return;
          [(b.l + b.r) / 2, b.l + w2, b.r - w2, b.r + w2, b.l - w2].forEach((v) => xs.add(v));
        });
        if (sh.w >= 150) for (const a of others) for (const b of others) if (a.x < b.x && Math.abs(bb(a).t - bb(b).t) < 3 && b.x - a.x < sh.w * 1.3) xs.add((bb(a).l + bb(b).r) / 2);
        if (auto) xs.add(0);
        GS.forEach((s) => xs.add(s.x));
        if (gfoot) [-1, 1].forEach((d) => { xs.add(d * (gfoot + w2 + 10)); xs.add(d < 0 ? bl + w2 : br - w2); }); // 톡 눌렀는데 도안에 없는 블록이면 도안 옆(좁은 화면은 가장자리)에
        const raw = !xs.has(x), high = -((V.gy0 - V.H * 0.03) / V.s / ZMIN) * 100 + 28; // 이보다 높으면 가장 작게 봐도 화면 밖
        xs.add(x);
        let best = null;
        xs.forEach((cx) => {
          if (cx < bl + w2 - 0.5 || cx > br - w2 + 0.5) return;
          const dx = Math.abs(cx - x);
          if (!auto && dx > (GS.some((s) => s.x === cx) ? 78 : 42)) return;
          const c = cast(p, cx, auto ? -4000 : y, others);
          if (!c || c.y - sh.h / 2 < high) return;
          const gs = GS.some((s) => s.x === cx && Math.abs(c.y - s.y) < 3) ? (auto ? -6000 : -45) : gfoot ? Math.max(0, gfoot + w2 - Math.abs(cx)) * 14 : 0;
          const sup = supports(p, cx, c.y, 0), ok = p.k === "d-flag" || holds(p, cx + sh.co[0], sup);
          const cost = auto
            ? Math.abs(cx) * 0.9 - c.y * (isB(p.k) ? 0.5 : -2) + Math.random() * 90 + (ok ? 0 : 5000) + (sup.some((q) => q.o && /tri|roof|cone/.test(q.o.k)) ? 1500 : 0) // 톡 눌렀을 때 뾰족한 지붕 위에 또 올리지 않게
            : dx * 0.7 + (cx === x && raw ? 14 : 0) + c.lift * 1.1 + Math.max(0, c.y - y) * 0.1 + (ok ? 0 : 55);
          if (!best || cost + gs < best.cost) best = { x: cx, y: c.y, ok, cost: cost + gs };
        });
        return best;
      }
      /** 고정된 것들의 무게를 위에서 아래로 넘기며, 받침 밖으로 쏠린 것을 떨어뜨림 */
      /** keep: 저장해 둔 탑을 되살린 직후 — 물리로 굴러 멈췄던 조각(rested)은 받침 계산에 안 잡혀도 그 자리에 둠(다시 풀면 아주 조금 움직여 저장 때와 달라짐) */
      function checkStable(keep) {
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
          else if ((!I.sup.length && !(keep && p.rested)) || (!p.rested && !holds(p, x, I.sup))) { fall.add(p); p.tipDir = I.sup.length ? Math.sign(x - (Math.min(...I.sup.map((s) => s.l)) + Math.max(...I.sup.map((s) => s.r))) / 2) : 0; }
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
        else if (p.k === "b-wheel") b = M.Bodies.circle(0, 0, 50);
        else {
          const pt = S(p).parts.map((q) => { const c = area(q); return M.Body.create({ position: { x: c.x, y: c.y }, vertices: q.map(([x, y]) => ({ x, y })) }); });
          b = pt.length > 1 ? M.Body.create({ parts: pt }) : pt[0];
        }
        b.piece = p; setMat(b);
        b.frictionAir = p.k === "b-wheel" ? 0.003 : 0.008;
        M.Body.setAngle(b, p.a);
        const c = cen(p);
        M.Body.setPosition(b, { x: p.x + c[0], y: p.y + c[1] });
        if (stat) M.Body.setStatic(b, true);
        b.piece = p; p.body = b; p.pv = null;
        M.Composite.add(eng.world, b);
      }
      function setMat(b) { const m = mat(b.piece.k); b.parts.forEach((q) => { q.friction = m[0]; q.frictionStatic = m[1]; q.restitution = isF(b.piece.k) ? 0.55 : m[2]; }); }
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
          supports(p).forEach((s) => {
            if (!s.o) return;
            s.o.sv = -2.5;
            if (isF(s.o.k)) { s.o.wow = 1.2; snd.giggle(1.2); }
            if (isIce(s.o.k) && !p.sl) { p.sl = 0.5; p.sd = Math.random() < 0.5 ? -1 : 1; A.sfx("slide"); } // 자리는 그대로, 그림만 쓱 미끄러졌다 돌아옴
            if (isJelly(s.o.k)) { s.o.sv = -13; p.sv = -9; snd.boing(240); }
          });
          if (isIce(p.k)) { A.tone(2100, { to: 2900, dur: 0.1, vol: 0.07 }); A.tone(3100, { to: 2500, dur: 0.14, vol: 0.05, when: 0.07 }); }
          if (isJelly(p.k)) { p.sv = -15; snd.boing(300); }
          if (hgt > 90) swayV += (Math.random() < 0.5 ? -1 : 1) * Math.min(1.5, 0.35 + hgt / 500);
          if (isF(p.k)) { p.wow = 1; snd.giggle(U.randf(0.9, 1.3), 0.05); }
          // 깃발은 늘 꼭대기로
          if (solid(p)) P.filter((f) => f.k === "d-flag" && Math.abs(f.x - p.x) < S(p).w / 2 && f.y + 59 > p.y - S(p).h / 2 + 3).forEach(reflag);
          checkStable();
          if (-topY() > 480 && !hiSaid) { hiSaid = true; talk("우와, 높다!"); homes.forEach((h) => { h.wow = 2; h.hop = 1; }); }
        }
        if (!p.dyn && Math.random() < 0.5) cheer();
        const gs = guide && !p.host && !p.dyn && guide.L.find((s) => !s.ok && s.k === p.k && Math.abs(p.x - s.x) < 14 && Math.abs(p.y - s.y) < 14);
        fitZoom(); save(); ready();
        if (gs && gs.ok) { // 도안 자리에 쏙 → 딩
          A.note(1319, { inst: "marimba", dur: 0.5, vol: 0.24 }); A.note(1976, { inst: "marimba", dur: 0.6, vol: 0.16, when: 0.09 });
          puff(p.x, p.y, 6, 1.1, "star"); p.sv = -9;
          if (guide.n === guide.L.length && !guide.done) { // 다 채움 → 작은 축하
            guide.done = true; KP.store.set("blocks:guide", [guide.id, 1]);
            A.sfx("levelup"); talk("완성!", true);
            guide.L.forEach((s, i) => at(0.1 + i * 0.09, () => { puff(s.x, s.y, 4, 1.3, "star"); const q = P.find((o) => o.k === s.k && Math.abs(o.x - s.x) < 14 && Math.abs(o.y - s.y) < 14); if (q) q.sv = -8; }));
            homes.forEach((h, i) => at(i * 0.08, () => { h.hop = 1; h.wow = 2.5; }));
            dino.img = "dino-laugh"; dino.mode = "laugh"; dino.t = T; dino.sv = -6; snd.giggle(0.62, 0.3);
          }
        }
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
        if (state === "replay") return void A.sfx("tap2");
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
        checkStable(); guideCheck();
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
      const ACTS = ["dino", "rain", "ball", "wind", "ball2", "hose"];
      const at = (t, fn) => seq.push({ t: clock + t, fn });
      const faces = {};
      /** 단추 얼굴: 공룡·공은 그림 파일, 새 친구는 주문한 그림(act-*.webp)이 오기 전까지 임시 그림 */
      function actFace(a) {
        if (a === "dino") return DIR + "dino-laugh.webp";
        if (a === "ball" || a === "ball2") return DIR + a + ".webp";
        if (a === "hose") return "assets/clay/elephant.webp";
        const im = IMG[a === "rain" ? "wballoon" : "tornado"];
        if (faces[a] && faces[a].im === im) return faces[a].u;
        const c = canvas(160, 160), q = c.getContext("2d");
        if (a === "rain") [[14, 30, 0, -0.2], [72, 8, 1, 0.15], [44, 62, 2, 0]].forEach(([x, y, i, r]) => { q.save(); q.translate(x + 36, y + 46); q.rotate(r); q.drawImage(im || FX["wb" + i], -36, -46, 72, 92); q.restore(); });
        else if (im) q.drawImage(im, 80 - (75 * im.width) / im.height, 5, (150 * im.width) / im.height, 150);
        else { q.translate(80, 150); tornado(q, 0, 0, 135, 1, 1, 0.6); }
        faces[a] = { im, u: DIR + "ball.webp" };
        try { faces[a].u = c.toDataURL("image/png"); } catch (e) {}
        return faces[a].u;
      }
      function btnFace() { go.innerHTML = '<img alt="" src="' + actFace(ACTS[act]) + '"><b>와르르!</b>'; }
      /** 회오리(임시 그림): 위로 갈수록 넓어지는 고리를 엇갈리게 쌓음. (x,y)=밑동, h=키(px), t=시간, al=진하기 */
      function tornado(q, x, y, h, kk, al, t) {
        for (let i = 0; i < 9; i++) {
          const f = i / 8, w = (34 + 150 * Math.pow(f, 0.8)) * (h / 300), cx = x + Math.sin(t * 7 + i * 0.8) * (4 + 22 * f) * (h / 300);
          q.globalAlpha = al * (i % 2 ? 0.8 : 0.62); q.fillStyle = i % 2 ? "#eef4f8" : "#c3d0db";
          q.beginPath(); q.ellipse(cx, y - h * f, w / 2, w * 0.17 + 2, Math.sin(t * 5 + i) * 0.08, 0, 7); q.fill();
          q.globalAlpha = al * 0.5; q.strokeStyle = "#9fb0bf"; q.lineWidth = Math.max(1, h / 150);
          q.beginPath(); q.ellipse(cx, y - h * f, w * 0.36, w * 0.1 + 1, 0, t * 9 + i, t * 9 + i + 2.2); q.stroke();
        }
        q.globalAlpha = 1;
      }
      // 치우는 동안 누르고 있던 손가락이, 막 돌아온 단추를 누른 셈이 되지 않게 (손을 뗄 때의 click 이 거기 닿음)
      let pressAt = 0, backAt = 0;
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);
      const meant = (e) => !e.isTrusted || e.pointerType === "" || pressAt >= backAt;
      ctx.tap(go, (e) => meant(e) && smash());
      function smash(byHand) {
        if (state !== "build") return;
        if (!nBlocks()) { dino.x = dino.homeX; dino.img = "dino-laugh"; dino.mode = "laugh"; dino.t = T; dino.sv = -6; A.sfx("boing"); talk("블록부터 쌓아 봐요!", true); tray.forEach((t, i) => (t.wig = T + i * 0.07)); return; }
        cancelDrags();
        keepLast();
        if (bird.on && !bird.away) { bird.away = 0.001; chirp(4); }
        moreB.classList.remove("open");
        state = "smash"; seq = []; clock = 0; done = false; head = null;
        rec = { P: P.slice(), pre: P.map((p) => [p.host, p.hole]), F: [], hit: -1, best: 0, bs: -1, last: -9, end: false, saved: false, W: V.W, H: V.H, tower: KP.store.get("blocks:last", []) };
        ctx.hint(null);
        go.classList.add("off"); go.classList.remove("ready"); tab.style.visibility = "hidden";
        who = byHand ? "dino" : ACTS[act];
        V.camT = 1; aim(); setRes(); lagT = 0; flyZ = V.zt * (V.port ? 0.78 : 1); camOy = 0.5; // 폰 세로는 좁아서 조금 멀리서 봐야 옆으로 퍼짐
        initWorld(); walls();
        if (eng) { eng.positionIterations = 6; eng.velocityIterations = 5; } // 날아다닐 때는 덜 꼼꼼해도 됨
        P.forEach((p) => { p.fall = false; p.ox = p.oy = 0; p.sc = 1; p.pop = null; });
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
        } else if (who === "rain") { // 물풍선 비: 하늘에서 후두둑 → 맞은 자리마다 팡
          talk("비가 와요", true);
          dino.mode = "kick"; dino.x = dino.homeX; dino.img = "dino-laugh";
          const L = P.filter((p) => !p.host).map(bb), l = Math.min(...L.map((q) => q.l)), r = Math.max(...L.map((q) => q.r)), y0 = Math.min(atCam(() => iY(-70)), topY() - 260);
          fx = { k: "rain", t: 0, L: [...Array(10)].map((_, i) => ({ x: i ? l + (r - l) * ((i * 0.618 + 0.2) % 1) + U.randf(-20, 20) : midX(), y: y0, t0: 0.55 + i * 0.17, c: i % 3, a: 0, pop: 0 })) };
        } else if (who === "wind") { // 회오리바람: 지나가며 빨아올려 빙글빙글 → 흩뿌림
          talk("슝!", true);
          dino.mode = "kick"; dino.x = dino.homeX; dino.img = "dino-wave";
          const L = P.filter((p) => !p.host).map(bb);
          fx = { k: "wind", t: 0, x: atCam(() => iX(-150)), l: Math.min(...L.map((q) => q.l)), mx: midX(), h: Math.max(430, -topY() + 170), hit: 0, hold: 0, al: 1, cap: 400 };
          A.sfx("whoosh");
        } else if (who === "hose") { // 코끼리 물대포: 걸어와 숨을 크게 들이쉬고 쏴아
          talk("코끼리!", true);
          dino.mode = "kick"; dino.x = dino.homeX; dino.img = "dino-wave";
          const L = P.filter((p) => !p.host).map(bb), l = Math.min(...L.map((q) => q.l)), e0 = atCam(() => iX(0));
          fx = { k: "hose", t: 0, ph: 0, x: e0 - 160, ex: Math.max(e0 + 95, Math.min(l - 300, e0 + 260)), edge: l, h: Math.max(160, -topY()), u: 0, ty: -120, sq: 0, sv: 0, y: 0, n: 0 };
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
        if (fx) moveFx(dt, d);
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
      /** 물방울 튀기기 */
      function splash(x, y, n, sp, vx = 0) {
        for (let i = 0; i < n && parts.length < 130; i++)
          parts.push({ kind: "drop", x: x + U.randf(-12, 12), y: y + U.randf(-12, 12), vx: vx + U.randf(-260, 260) * sp, vy: -U.randf(80, 420) * sp, r: U.randf(9, 20), a: 0, va: 0, t: 0, life: U.randf(0.45, 0.8), g: 1500 });
      }
      /** (x,y) 둘레의 굴러다니는 조각을 밀어냄 */
      function impulse(x, y, r, pw) {
        P.forEach((p) => {
          if (!p.dyn || !p.body) return;
          const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
          if (d > r) return;
          const f = pw * (1 - d / r), v = p.body.velocity;
          M.Body.setVelocity(p.body, { x: v.x + (dx / d) * f, y: v.y + (dy / d) * f * 0.6 - f * 0.45 });
          M.Body.setAngularVelocity(p.body, p.body.angularVelocity + U.randf(-0.03, 0.03) * f);
        });
      }
      const hoseY = (x) => { const u = U.clamp((x - fx.x - NOSE[0]) / Math.max(60, fx.tx - fx.x - NOSE[0]), 0, 1.3); return -NOSE[1] + (fx.ty + NOSE[1]) * u - 280 * u * (1 - u); };
      /** 새 친구 셋의 움직임. d = 느린 화면이 반영된 시간 */
      function moveFx(dt, d) {
        const st = dt * slow * 60; // 지나간 물리 걸음 수
        if (fx.k === "rain") {
          fx.t += d;
          let left = 0;
          fx.L.forEach((b) => {
            if (b.pop) { b.pop += dt; return; }
            left++;
            if (fx.t < b.t0) return;
            b.y += 1150 * d; b.a = Math.sin(T * 6 + b.x) * 0.16;
            let hitP = b.y > -36;
            if (!hitP) for (const p of P) { if (p.host) continue; const q = bb(p); if (b.x > q.l - 18 && b.x < q.r + 18 && b.y + 36 > q.t && b.y - 30 < q.b) { hitP = true; break; } }
            if (!hitP) return;
            b.pop = 0.001;
            splash(b.x, b.y, 8, 1); puff(b.x, b.y, 2, 1.2, "star"); A.sfx("water");
            A.sfx("pop"); A.noise({ dur: 0.16, vol: 0.14, bp: 1900, bpTo: 600, q: 0.8 }); A.tone(U.randf(420, 620), { to: 160, dur: 0.09, vol: 0.12 });
            shake = Math.max(shake, 5);
            if (!done) crash(b.x, b.y + 50, b.x < midX() ? 1 : -1, true); else impulse(b.x, b.y, 270, 9);
          });
          if (!left && done && fx.L.every((b) => b.pop > 0.4)) fx = null;
        } else if (fx.k === "wind") {
          fx.t += dt;
          if (T - (fx.sT || 0) > 0.22) { fx.sT = T; A.noise({ dur: 0.3, vol: 0.07, bp: 500 + 500 * Math.sin(T * 5), bpTo: 1300, q: 0.9, attack: 0.08 }); }
          if (!fx.hit) {
            fx.x += 640 * d;
            if (fx.x + 80 >= fx.l) { fx.hit = 1; fx.hold = 1.9; crash(fx.x + 80, -130, 1, true); fx.cap = U.clamp(fx.h + 40, 340, apexH * 0.72); }
          } else if (fx.hold > 0) {
            fx.hold -= dt * slow;
            fx.x += (fx.mx - fx.x) * Math.min(1, dt * slow * 1.6);
            P.forEach((p) => {
              if (!p.dyn || !p.body) return;
              const dx = fx.x - p.x, v = p.body.velocity;
              if (Math.abs(dx) > 420) return;
              M.Body.setVelocity(p.body, { x: v.x + (dx * 0.013 + Math.cos(T * 6 + p.id * 1.7) * 1.0 - v.x * 0.06) * st, y: v.y + ((p.y < -fx.cap ? 0.2 : -1.0) - v.y * 0.08) * st });
              M.Body.setAngularVelocity(p.body, p.body.angularVelocity + (0.16 - p.body.angularVelocity) * Math.min(1, 0.06 * st));
            });
            if (fx.hold <= 0) { // 휙 흩뿌림
              A.sfx("whoosh"); shake = Math.max(shake, 8);
              P.forEach((p) => { if (p.dyn && p.body && Math.abs(fx.x - p.x) < 460) M.Body.setVelocity(p.body, { x: U.randf(4, 12) * U.pick([-1, 1]), y: p.body.velocity.y - U.randf(1, 5) }); });
            }
          } else { fx.x += 900 * dt; fx.al -= dt * 1.6; if (fx.al <= 0) fx = null; }
        } else if (fx.k === "hose") {
          spring(fx, 380, 13, dt);
          if (fx.ph === 0) { // 걸어옴
            fx.t += dt; fx.x = Math.min(fx.ex, fx.x + 560 * dt); fx.y = Math.abs(Math.sin(fx.t * 11)) * 14;
            if (Math.floor(fx.t * 3.5) !== Math.floor((fx.t - dt) * 3.5)) { snd.step(); puff(fx.x, 0, 2, 0.6); }
            if (fx.x >= fx.ex) { fx.ph = 1; fx.t = 0; fx.y = 0; A.tone(196, { to: 392, dur: 0.38, vol: 0.14, type: "sawtooth" }); A.tone(294, { to: 587, dur: 0.38, vol: 0.06, type: "square" }); }
          } else if (fx.ph === 1) { // 숨을 흡
            fx.t += dt; fx.sq = Math.min(0.2, fx.t * 0.5); fx.sv = 0;
            if (fx.t > 0.42) { fx.ph = 2; fx.t = 0; fx.sv = -8; fx.tx = fx.edge; talk("쏴아!", true); }
          } else if (fx.ph === 2) { // 쏴아
            fx.t += d; fx.u = Math.min(1, fx.u + d * 3.6);
            fx.ty = -fx.h * (0.5 + 0.42 * Math.sin(fx.t * 3.4));
            if (T - (fx.sT || 0) > 0.16) { fx.sT = T; A.noise({ dur: 0.24, vol: 0.09, bp: 2600, bpTo: 1500, q: 0.6, attack: 0.03 }); }
            if (fx.u >= 1) {
              if (!done) crash(fx.tx, fx.ty, 1); // 아래 줄부터는 done
              else fx.tx += (fx.edge + 330 - fx.tx) * Math.min(1, dt * slow * 1.3);
              if ((fx.n += st) > 1.6) { fx.n = 0; splash(fx.tx, hoseY(fx.tx), 2, 0.9, 220); }
              P.forEach((p) => {
                if (!p.dyn || !p.body || p.x < fx.x + 40 || p.x > fx.tx + 240 || Math.abs(p.y - hoseY(Math.min(p.x, fx.tx))) > 125) return;
                const v = p.body.velocity;
                M.Body.setVelocity(p.body, { x: v.x + (v.x < 14 ? 1.15 * st : 0), y: v.y - 0.62 * st });
              });
            }
            if (fx.t > 2.0) { fx.ph = 3; fx.t = 0; fx.sv = -9; }
          } else if (fx.ph === 3) { fx.t += dt; fx.y = Math.abs(Math.sin(fx.t * 9)) * 22 * Math.max(0, 1 - fx.t * 0.5); } // 신나서 폴짝
          else { fx.t += dt; fx.x -= 620 * dt; fx.y = Math.abs(Math.sin(fx.t * 11)) * 14; if (fx.x < iX(-220)) fx = null; }
        }
      }
      /** 닿는 순간: 전부 물리로 바꾸고 튕김 + 느린 한순간 */
      function crash(cx, cy, dir, fromTop) {
        done = true;
        slow = 0.1; slowT = 0.62; punch = 1; shake = 16;
        if (rec) rec.hit = rec.F.length;
        const mid = midX(), top = Math.max(150, -topY()), k = 1 + Math.min(0.35, P.length / 80);
        stopX = atCam(() => Math.max(iX(V.W * 0.22), Math.min(iX(V.W * 0.78), mid + 40)));
        camOy = Y(-150) / V.H;
        const apex = (apexH = ((V.gyS - 20) * 100) / (V.s * V.fS * flyZ * 0.55)); // 가장 멀리서 봐도 보이는 높이
        cam.style.transformOrigin = (X(mid) / V.W) * 100 + "% " + (Y(-150) / V.H) * 100 + "%";
        if (rec) { rec.origin = cam.style.transformOrigin; rec.who = who; rec.fS = V.fS; }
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
          if (p.k === "b-wheel") vx = (Math.abs(vx) + 5) * (vx < 0 ? -1 : 1) * 1.3; // 바퀴는 데굴데굴 멀리
          p.v = [vx * k, vy * k, p.k === "b-wheel" ? vx * 0.02 : U.randf(-0.17, 0.17) + dir * 0.05];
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
        const more = who === "wind" ? 0.9 : who === "hose" ? 0.5 : 0; // 회오리·물대포는 닿은 뒤에도 한동안 밀어 줌
        at(2.7 + more, () => P.forEach((p) => p.body && setMat(p.body))); // 원래 성질로(얼음은 계속 미끄럽고 젤리는 통통)
        at(3.1 + more, finale);
      }
      /* 마지막 웃긴 순간 — 매번 다르게 */
      function finale() {
        if (rec && !rec.end) { recFrame(true); rec.end = true; if (rec.bs < 0) rec.best = rec.F.length - 1; }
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
      /* ---------- 다시 보기: 와르르 동안의 자리를 적어 두었다가 느리게 되감아 재생(물리를 다시 돌리지 않음) ---------- */
      function recFrame(must) {
        if (!rec || rec.end || rec.F.length >= 420 || (!must && clock - rec.last < 1 / 31)) return;
        rec.last = clock;
        const a = new Float32Array(rec.P.length * 3), n = Math.min(parts.length, pool.length), pt = new Float32Array(n * 6);
        let sc = 0;
        rec.P.forEach((p, i) => { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.a; if (p.dyn && !p.host) sc += U.clamp(-p.y, 0, apexH) + Math.min(300, Math.abs(p.x - a[0]) * 0.2); });
        for (let i = 0; i < n; i++) { const q = parts[i]; pt.set([q.x, q.y, q.r * (q.kind === "dust" ? 0.7 + (q.t / q.life) * 1.3 : 1), q.a, q.t / q.life, KIND.indexOf(q.kind)], i * 6); }
        if (rec.hit >= 0 && rec.F.length > rec.hit + 14 && slow >= 1 && sc > rec.bs) { rec.bs = sc; rec.best = rec.F.length; }
        rec.F.push({ t: clock, a, pt, z: V.z, cam: V.cam, punch, shake, slow, dino: [dino.x, dino.y, dino.a, dino.img, dino.face, dino.sq], ball: ball.on ? [ball.x, ball.y, ball.a, ball.k, ball.r, ball.sq] : null, fx: fx ? JSON.parse(JSON.stringify(fx)) : null });
      }
      const recOk = () => !!(rec && rec.end && rec.hit > 0 && rec.F.length > rec.hit + 20);
      function showFrame(i, u) {
        const F = rec.F, A2 = F[i], B = F[Math.min(F.length - 1, i + 1)], hit = i >= rec.hit, L = (x, y) => x + (y - x) * u;
        rec.P.forEach((p, j) => {
          p.x = L(A2.a[j * 3], B.a[j * 3]); p.y = L(A2.a[j * 3 + 1], B.a[j * 3 + 1]); p.a = L(A2.a[j * 3 + 2], B.a[j * 3 + 2]);
          p.dyn = hit && !rec.pre[j][0] || (hit && isF(p.k));
          if (isF(p.k)) { p.host = hit ? 0 : rec.pre[j][0]; p.hole = hit ? false : rec.pre[j][1]; p.wow = hit ? 9 : 0; }
        });
        V.z = V.zt = L(A2.z, B.z); V.fS = rec.fS || V.fS; V.camT = L(A2.cam, B.cam); setCam(V.camT);
        punch = A2.punch; shake = A2.shake;
        const d = A2.dino, e = B.dino;
        Object.assign(dino, { x: L(d[0], e[0]), y: L(d[1], e[1]), a: L(d[2], e[2]), img: d[3], face: d[4], sq: d[5], sv: 0, roll: 0, mode: "replay" });
        const b = A2.ball, c = B.ball || b;
        ball.on = !!b;
        if (b) Object.assign(ball, { x: L(b[0], c[0]), y: L(b[1], c[1]), a: L(b[2], c[2]), k: b[3], r: b[4], sq: b[5] });
        fx = A2.fx;
        parts.length = 0;
        for (let k2 = 0; k2 * 6 < A2.pt.length; k2++) { const q = pool[k2], o = k2 * 6; q.x = A2.pt[o]; q.y = A2.pt[o + 1]; q.r = A2.pt[o + 2]; q.a = A2.pt[o + 3]; q.t = A2.pt[o + 4]; q.life = 1; q.kind = KIND[A2.pt[o + 5]] || "dust"; parts.push(q); }
      }
      function replay() {
        if (state !== "build" || nBlocks() || drags.size || shelfOn || !recOk()) return;
        cancelDrags();
        rp = { i: Math.max(0, rec.hit - 34), keep: P, hold: false, nT: 0 };
        rp.t = rec.F[rp.i].t;
        P = rec.P;
        P.forEach((p, j) => { p.host = rec.pre[j][0]; p.hole = rec.pre[j][1]; p.dyn = p.fall = false; p.ox = p.oy = p.sq = p.sv = p.wow = 0; p.sc = 1; p.pop = p.pv = p.body = null; });
        homes.forEach((h) => { h.gone = P.some((p) => p.k === h.k); h.hop = 1; h.wow = 9; });
        state = "replay"; seq = []; clock = 0; who = rec.who; head = null;
        ctx.hint(null);
        go.classList.add("off"); go.classList.remove("ready"); tab.style.visibility = "hidden"; host.classList.add("rp");
        moreB.classList.remove("open");
        cam.style.transformOrigin = rec.origin || "";
        setRes(); showFrame(rp.i, 0);
        A.sfx("whoosh"); talk("한 번 더!", true);
      }
      function tickReplay(dt) {
        T += dt; clock += dt;
        for (let i = 0; i < seq.length; i++) if (seq[i].t <= clock) { seq.splice(i--, 1)[0].fn(); if (state !== "replay") return; }
        const F = rec.F;
        if (!rp.hold) {
          rp.t += dt * (rp.i < rec.hit ? 1 : U.clamp(0.42 / Math.max(0.1, F[rp.i].slow), 0.42, 2.2)); // 닿은 뒤부터 느리게(원래 느렸던 한순간은 겹쳐 느려지지 않게)
          while (rp.i < F.length - 2 && F[rp.i + 1].t <= rp.t) {
            if (++rp.i === rec.hit) { A.kick({ vol: 0.7 }); A.noise({ dur: 1.1, vol: 0.16, lp: 900 }); A.tone(160, { to: 55, dur: 0.9, vol: 0.2 }); homes.forEach((h) => { h.hop = 1; h.wow = 9; }); }
          }
          if (rp.i >= rec.hit && T - rp.nT > 0.34) { rp.nT = T; A.note(U.pick([262, 330, 392, 523]) / 2, { inst: "marimba", dur: 0.5, vol: 0.12 }); } // 느린 화면 느낌의 낮은 소리
          if (rp.t >= F[F.length - 1].t) { // 끝: 가장 멋진 순간에서 멈추고 사진 단추
            rp.hold = true; showFrame(rec.best, 0); punch = shake = 0;
            const fl = U.el("div", "blkFlash"); host.appendChild(fl); ctx.after(450, () => fl.remove());
            A.sfx("sparkle"); homes.forEach((h) => { h.hop = 1; h.wow = 5; });
            if (!rec.saved) { keepB.classList.remove("off"); backAt = performance.now(); }
            at(rec.saved ? 1.6 : 5.5, replayOut);
          } else showFrame(rp.i, U.clamp((rp.t - F[rp.i].t) / Math.max(0.001, F[rp.i + 1].t - F[rp.i].t), 0, 1));
        }
        if (nt !== (night ? 1 : 0)) nt = U.clamp(nt + (night ? dt : -dt) * 1.5, 0, 1);
        homes.forEach((h) => { if (h.wow > 0) h.wow -= dt; if (h.hop > 0) h.hop = Math.max(0, h.hop - dt * 1.7); if (h.off < 1) h.off = Math.min(1, h.off + dt / 0.55); });
        if (Math.random() < dt * 2.5) cheer();
        clouds.forEach((c) => { c.x += c.v * dt; if (c.x > V.W + c.w * 0.6) c.x = -c.w * 0.6; });
        ui();
      }
      /** 가장 멋진 순간을 내 작품에 (단추를 눌렀을 때만). 선반에서 고르면 부수기 전의 탑이 다시 세워짐 */
      async function saveBest() {
        if (state !== "replay" || !rp || !rp.hold || rec.saved || shotBusy) return;
        shotBusy = true; keepB.classList.add("off");
        const sess = ctx._session, r0 = rec;
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 }); A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        const fl = U.el("div", "blkFlash"); host.appendChild(fl); ctx.after(450, () => fl.remove());
        let img = "";
        try { img = snap(720).toDataURL("image/jpeg", 0.86); } catch (e) {}
        const ok = img ? await KP.db.put("art", { id: KP.newId(), kind: "blocks", img, t: Date.now(), date: KP.gate.monthDay(), tower: r0.tower }) : false;
        shotBusy = false;
        if (ctx._session !== sess || !ctx._active) return;
        if (ok === false) { KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."); if (state === "replay" && rp && rp.hold) keepB.classList.remove("off"); return; }
        r0.saved = true; shelfN++;
        KP.toast("🖼️ 내 작품에 저장했어요!"); A.sfx("sticker"); talk("찰칵! 내 작품에 저장했어요!", true);
        fly(img);
        if (state === "replay") { seq = []; at(1.5, replayOut); }
      }
      function replayOut() {
        if (state !== "replay") return;
        keepB.classList.add("off"); host.classList.remove("rp");
        P = rp.keep; rp = null; fx = null; ball.on = false; parts.length = 0; punch = shake = 0;
        Object.assign(dino, { y: 0, a: 0, sq: 0, sv: 0, roll: 0, img: "dino-wave" });
        begin(true);
      }
      /* 저절로 치우기 */
      function clean() {
        state = "clean"; round++;
        if (dinoB) { M.Composite.remove(eng.world, dinoB); dinoB = null; }
        if (head && head.p) { head.p.x = dino.x; head.p.y = -230 - S(head.p).h / 2; }
        const hp = head && head.p;
        head = null; dino.mode = "back"; dino.v = 0;
        if (fx) { if (fx.k === "hose") { fx.ph = 4; fx.t = 0; fx.u = 0; } else fx = null; }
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
        ball.on = false; fx = null; act = (act + 1) % ACTS.length; btnFace();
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
      let hintG = null;
      function setHint() {
        const many = () => nBlocks() >= 6;
        ctx.hint(() => {
          if (state !== "build" || drags.size || shelfOn) return null;
          const gs = guide && !guide.done && guide.L.find((q) => q.can && V.slots.some((v) => v.k === q.k));
          hintG = gs || null;
          if (many() && !gs) return go;
          const s = (gs && V.slots.find((q) => q.k === gs.k)) || V.slots.find((q) => q.k === "b-cube") || V.slots[0];
          an.style.left = s.x - 35 + "px"; an.style.top = s.y - 35 + "px";
          return an;
        }, "블록을 끌어서 쌓아 봐요!", { dest: () => { const r = host.getBoundingClientRect(); return hintG ? { x: r.left + X(hintG.x), y: r.top + Y(hintG.y) } : many() ? go : { x: r.left + V.cx, y: r.top + V.gy - V.s * 0.6 }; } });
      }
      ctx.tap(tab, (e) => {
        if (state !== "build" || !meant(e)) return;
        page = (page + 1) % ROWS.l.length; tray = []; slots(); A.sfx("open"); tabFace(); setHint();
      });
      function tabFace() { // 단추에는 '누르면 나올 것'을 그림으로
        tab.innerHTML = "";
        [[["d-window"], ["d-star"]], [["b-jelly", 3], ["b-wheel", 1]], [["b-cube", 1]]][page].forEach(([k, c]) => {
          const s = isB(k) ? sprite(k, c) : small(k, SHAPE[k].h);
          if (!s) return;
          const c2 = canvas(110, 110), q = c2.getContext("2d"), f = Math.min(100 / s.f.width, 100 / s.f.height) * (isB(k) ? 0.78 : 1), w = s.f.width * f, h = s.f.height * f;
          if (s.b) { const e = w / SHAPE[k].w; q.drawImage(s.b, 8, 100 - h + EY * e, w + EX * e, h - EY * e); q.drawImage(s.f, 8, 100 - h, w, h); } else q.drawImage(s.f, 55 - w / 2, 55 - h / 2, w, h);
          tab.appendChild(c2);
        });
      }

      /* ================= 저장 (나갔다 와도 그대로) =================
         쌓는 중인 탑: KP.store "blocks:tower" (줄 = [id,k,c,x,y,a,host,hole,dx,dy,rested], 세상 단위라 화면 크기와 무관)
         와르르 직전 탑: "blocks:last" (같은 형식, 한 칸 — ↩ 다시 세우기)
         사진 찍은 탑: KP.db "art" {kind:"blocks", img, tower:같은 형식} — 내 작품·🏠 선반. "blocks:shot" = 마지막으로 찍은(꺼낸) 탑의 지문(같은 탑을 두 번 저장하지 않게) */
      const rnd = (v) => Math.round((v || 0) * 1000) / 1000;
      const rows = (L = P) => L.map((p) => [p.id, p.k, p.c, rnd(p.x), rnd(p.y), Math.round(p.a * 1e5) / 1e5, p.host || 0, p.hole ? 1 : 0, rnd(p.dx), rnd(p.dy), p.rested ? 1 : 0]);
      function save() {
        if (state !== "build" || P.some((p) => p.dyn)) return;
        KP.store.set("blocks:tower", rows());
      }
      /** 저장된 줄 → 조각들 (이상한 줄·없는 모양은 버림) */
      function parse(L) {
        const out = [];
        if (!Array.isArray(L)) return out;
        L.slice(0, 80).forEach((q) => {
          if (!Array.isArray(q) || typeof q[1] !== "string" || !Object.prototype.hasOwnProperty.call(SHAPE, q[1]) || !COL[q[2] || 0] || ![0, 3, 4, 5, 6, 8, 9].every((i) => Number.isFinite(q[i]))) return;
          out.push(Object.assign(newPiece(q[1], q[2] || 0), { id: q[0], x: q[3], y: q[4], a: q[5], host: q[6], hole: !!q[7], dx: q[8], dy: q[9], rested: !!q[10] }));
        });
        return out.filter((p) => !p.host || (p.host !== p.id && out.some((o) => o.id === p.host)));
      }
      function restore() {
        P = parse(KP.store.get("blocks:tower", []));
        nid = P.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      }
      const moving = () => P.some((p) => p.dyn || p.fall || p.pop != null);
      const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + "." + t.length; };
      const sig = () => hash(JSON.stringify(rows()));
      /** 저장해 둔 탑을 풀밭에 다시 세움. 자리·고정 상태를 그대로 되살리므로 떨어지는 움직임 없이 아래부터 뿅뿅 나타나기만 함 */
      function load(L) {
        const N = parse(L);
        if (!N.some((p) => isB(p.k))) return false;
        cancelDrags();
        P.forEach(dropBody);
        P = N;
        nid = P.reduce((m, p) => Math.max(m, p.id), 0) + 1;
        if (eng) P.forEach((p) => !p.host && setBody(p, true));
        P.forEach((p) => { if (!p.host) p.con = supports(p); });
        checkStable(true);
        const low = P.filter((p) => !p.host).sort((a, b) => b.y - a.y), gap = Math.min(0.14, 1.1 / Math.max(1, low.length));
        low.forEach((p, i) => { if (!p.dyn) { p.pop = -i * gap; p.sc = 0.02; kids(p).forEach((q) => (q.pop = p.pop - 0.25)); } });
        homes.forEach((h) => { h.gone = P.some((p) => p.k === h.k); h.hop = 1; h.wow = 1.2; });
        hiSaid = -topY() > 480; lastTouch = T;
        fitZoom(); save(); ready(); setHint();
        return true;
      }
      /** 지금 탑을 그림 한 장으로: 화면에 보이는 그대로(배경 + 놀이 그림)에서 탑 둘레만 오려 냄. 앞쪽 블록 줄·단추는 안 들어감 */
      function snap(maxW) {
        draw();
        let l = 1e9, r = -1e9;
        P.forEach((p) => { if (!p.host) { const b = bb(p); l = Math.min(l, b.l); r = Math.max(r, b.r); } });
        const yb = Math.min(V.H, V.gy + V.s * 0.12);
        let h = Math.max(yb - (Y(topY()) - V.s * 0.7), V.s * 3.4), w = Math.min(V.W, Math.max((h * 4) / 3, X(r) - X(l) + V.s * 1.4));
        h = Math.min(yb, Math.max(h, w * 0.75));
        const x0 = U.clamp(X((l + r) / 2) - w / 2, 0, V.W - w), y0 = yb - h, k = Math.min(maxW / w, 2), c = canvas(w * k, h * k), q = c.getContext("2d"), im = bgIm[V.port ? "bg-p" : "bg-l"];
        const sky = q.createLinearGradient(0, 0, 0, c.height);
        sky.addColorStop(0, "#a9dcf5"); sky.addColorStop(0.7, "#d5eef7"); sky.addColorStop(0.7, "#8fc45c"); sky.addColorStop(1, "#8fc45c");
        q.fillStyle = sky; q.fillRect(0, 0, c.width, c.height); // 배경 그림을 아직 못 읽었을 때
        q.imageSmoothingQuality = "high";
        if (im) q.drawImage(im, (bX(V.bg.x) - x0) * k, (bY(V.bg.y) - y0) * k, V.bg.w * V.fb * k, V.bg.h * V.fb * k);
        if (nt > 0) { q.fillStyle = "rgba(12,18,60," + (0.56 * nt).toFixed(3) + ")"; q.fillRect(0, 0, c.width, c.height); } // 밤 덮개(화면에서는 겹으로 덮음)
        q.drawImage(cv, x0 * V.r, y0 * V.r, w * V.r, h * V.r, 0, 0, c.width, c.height);
        if (nt > 0) { q.fillStyle = "rgba(16,24,84," + (0.22 * nt).toFixed(3) + ")"; q.fillRect(0, 0, c.width, c.height); }
        return c;
      }

      /* ---------- 📸 사진 찍기 → 내 작품·선반 ---------- */
      let shotSig = "", shotBusy = false, shelfN = 0, shelfOn = false, picking = false, lastOk = false, lastPic = null, uiKey = "";
      async function shoot(auto, tries = 0) {
        if (shotBusy || state !== "build") return false;
        if (!nBlocks()) return false;
        if (!auto && moving()) { // 막 놓은 블록이 자리 잡은 뒤에 찰칵 (길어도 3초)
          if (tries < 20) ctx.after(150, () => shoot(false, tries + 1));
          return false;
        }
        const sg = sig();
        if (sg === shotSig) { // 같은 탑은 한 번만
          if (!auto) { A.sfx("boing"); U.replay(shB, "got"); talk("벌써 찍었어요!", true); }
          return true;
        }
        shotBusy = true;
        const sess = ctx._session, tower = rows(), c = snap(720);
        if (!auto) {
          A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
          A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
          const fl = U.el("div", "blkFlash");
          host.appendChild(fl);
          ctx.after(450, () => fl.remove());
        }
        const img = c.toDataURL("image/jpeg", 0.86), rec = { id: KP.newId(), kind: "blocks", img, t: Date.now(), date: KP.gate.monthDay(), tower };
        const ok = await KP.db.put("art", rec);
        shotBusy = false;
        const here = ctx._session === sess && ctx._active;
        if (ok === false) {
          if (here) { KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."); if (!auto) talk("앗, 저장이 안 됐어요. 다시 눌러 볼까요?", true); }
          return false;
        }
        shotSig = sg; KP.store.set("blocks:shot", sg);
        shelfN++;
        if (!here) return true;
        if (auto) shFace(img);
        else {
          KP.toast("🖼️ 내 작품에 저장했어요!");
          A.sfx("sticker");
          talk("찰칵! 내 작품에 저장했어요!", true);
          fly(img);
        }
        return true;
      }
      /** 선반 단추 얼굴 = 가장 최근 사진 */
      function shFace(src) {
        let im = shB.firstChild;
        if (!im) { im = U.el("img"); im.alt = ""; shB.appendChild(im); }
        if (src) im.src = KP.safeImg(src);
      }
      /** 찍은 사진이 선반 단추로 쏙 */
      function fly(img) {
        const f = U.el("img", "blkFly"), w = Math.min(V.W * 0.5, 340), h = w * 0.75, x = V.cx - w / 2, y = Math.max(8, V.gy0 * 0.55 - h / 2);
        f.src = img; f.alt = "";
        Object.assign(f.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
        host.appendChild(f);
        const hr = host.getBoundingClientRect(), b = shB.getBoundingClientRect(), end = () => { f.remove(); if (ctx._active) { shFace(img); U.replay(shB, "got"); } };
        if (!f.animate) return void ctx.after(600, end);
        const to = "translate(" + (b.left - hr.left + b.width / 2 - x - w / 2) + "px," + (b.top - hr.top + b.height / 2 - y - h / 2) + "px) scale(" + (b.width / w).toFixed(3) + ") rotate(-5deg)";
        const an = f.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.05) rotate(-3deg)", opacity: 1, offset: 0.22 }, { transform: "rotate(2deg)", opacity: 1, offset: 0.5 }, { transform: to, opacity: 0.85 }], { duration: 1050, easing: "cubic-bezier(.45,0,.55,1)" });
        an.onfinish = an.oncancel = end;
      }
      ctx.tap(shotB, (e) => meant(e) && shoot(false));
      ctx.tap(guideB, (e) => { if (state === "build" && meant(e)) { openGuide(); foldT = T; } });
      ctx.tap(nightB, (e) => { if (state === "build" && meant(e)) { setNight(!night); foldT = T; } });
      ctx.tap(foldB, (e) => { if (state === "build" && meant(e)) { moreB.classList.toggle("open"); foldT = T; A.sfx("tap2"); } });

      /* ---------- 🏠 내 블록 선반: 찍어 둔 탑을 콕 → 다시 세움 ---------- */
      const mine = async () => (await KP.works.metas()).filter((m) => m.kind === "blocks");
      function shelfStart() {
        shotSig = String(KP.store.get("blocks:shot", "") || "");
        lastOk = parse(KP.store.get("blocks:last", [])).some((p) => isB(p.k));
        reFace();
        const sess = ctx._session;
        mine().then((L) => {
          if (ctx._session !== sess) return;
          shelfN = L.length;
          if (L.length) KP.works.thumb(L[L.length - 1]).then((th) => { if (th && ctx._session === sess && !(shB.firstChild && shB.firstChild.src)) shFace(th); });
        }).catch(() => {});
      }
      function sizeShelf() {
        const g = shelf.querySelector(".blkGrid");
        if (!g) return;
        const n = Math.max(1, g.childElementCount), cols = Math.min(n, V.port ? 3 : V.H < 420 ? 6 : n === 5 || n === 6 ? 3 : 4), rws = Math.ceil(n / cols);
        const w = Math.floor(Math.min(210, (V.W * 0.94 - 32 - (cols - 1) * 12) / cols, ((V.H * 0.92 - 32 - (rws - 1) * 12) / rws) / 0.78));
        g.style.setProperty("--n", cols); g.style.setProperty("--w", Math.max(56, w) + "px");
      }
      async function openShelf() {
        if (state !== "build" || shelfOn) return;
        shelfOn = true;
        cancelDrags();
        A.sfx("open");
        const sess = ctx._session, inn = U.el("div", "blkShelfIn"), grid = U.el("div", "blkGrid"), x = U.btn(KP.ui("close", "✖️"), "blkBtn blkX");
        x.setAttribute("aria-label", "닫기");
        inn.append(grid, x);
        shelf.innerHTML = ""; shelf.appendChild(inn); shelf.classList.add("on");
        ctx.tap(x, () => closeShelf(true));
        let L = [];
        try { L = (await mine()).slice(-12).reverse(); } catch (e) {} // 최근 것부터 12개 (더 옛것은 내 작품에 그대로 있음)
        if (ctx._session !== sess || !shelfOn || !grid.isConnected) return;
        if (!L.length) { shelfN = 0; return closeShelf(); }
        L.forEach((m) => {
          const b = U.btn("", "blkPic"), im = U.el("img");
          im.alt = ""; im.decoding = "async";
          b.setAttribute("aria-label", "이 블록 꺼내기");
          b.appendChild(im);
          KP.works.thumb(m).then((th) => { if (th && b.isConnected) im.src = KP.safeImg(th); }); // 작은 그림은 한 장씩 차례로 만들어짐
          ctx.tap(b, () => pick(m, b));
          grid.appendChild(b);
        });
        sizeShelf();
        talk("골라 봐요!", true);
      }
      function closeShelf(snd) {
        if (!shelfOn) return;
        shelfOn = false; picking = false;
        shelf.classList.remove("on"); shelf.innerHTML = "";
        if (snd === true) A.sfx("tap2");
        lastTouch = T;
      }
      async function pick(m, b) {
        if (picking || state !== "build") return;
        picking = true;
        const sess = ctx._session, alive = () => ctx._session === sess && ctx._active && shelfOn && state === "build";
        A.sfx("select"); b.classList.add("sel");
        try {
          // 쌓던 탑이 있고 아직 안 찍었으면 먼저 저장(말없이 사라지지 않게). 떨어지던 것은 얌전히 놓고 찍음
          P.filter((p) => p.dyn).forEach((p) => { p.dyn = false; const r = place(p, p.x, p.y); if (r) Object.assign(p, { x: r.x, y: r.y, a: 0, rested: true }); follow(p); setBody(p, true); });
          P.forEach((p) => { p.fall = false; p.ox = p.oy = 0; p.sc = 1; p.pop = null; });
          if (nBlocks() >= 2 && (await shoot(true)) === false) { if (alive()) { A.sfx("boing"); b.classList.remove("sel"); } return; }
          const o = await KP.db.get("art", m.id);
          if (!alive()) return;
          if (!o || !load(o.tower)) { A.sfx("boing"); b.classList.remove("sel"); b.style.opacity = 0.4; return; }
          shotSig = sig(); KP.store.set("blocks:shot", shotSig);
          closeShelf();
          A.sfx("sparkle"); talk("짜잔!", true);
        } finally { picking = false; }
      }
      ctx.tap(shB, (e) => meant(e) && openShelf());
      shelf.addEventListener("click", (e) => { if (e.target === shelf && !KP._ghostTap(e, shelf)) closeShelf(true); }); // 바깥을 누르면 닫힘

      /* ---------- ↩ 다시 세우기: 와르르 직전의 탑 한 칸 ---------- */
      function keepLast() {
        const L = P.filter((p) => !p.dyn && !(p.host && (byId(p.host) || {}).dyn));
        if (!L.some((p) => isB(p.k))) return;
        KP.store.set("blocks:last", rows(L));
        lastOk = true;
        try { lastPic = snap(240); } catch (e) { lastPic = null; }
        reFace();
      }
      function reFace() { // 단추 얼굴 = 방금 부순 탑의 작은 그림 + ↩ (앱을 다시 켠 뒤에는 그림이 없어 ↩ 만)
        reB.innerHTML = "";
        reB.classList.toggle("solo", !lastPic);
        if (lastPic) reB.appendChild(lastPic);
        reB.appendChild(U.el("i", "", KP.ui("undo", "↩️")));
      }
      function rebuild() {
        if (state !== "build" || nBlocks() || drags.size || shelfOn) return;
        if (!load(KP.store.get("blocks:last", []))) { lastOk = false; return void A.sfx("boing"); } // 풀밭에 혼자 있던 친구는 제자리로 돌아감
        A.sfx("sparkle"); talkNext("짜잔!", 1.5);
      }
      ctx.tap(reB, (e) => meant(e) && rebuild());
      ctx.tap(rpB, (e) => meant(e) && replay());
      ctx.tap(keepB, (e) => meant(e) && saveBest());
      /** 단추 보이기: 사진 = 블록이 있을 때, 선반 = 찍어 둔 것이 있을 때, 다시 세우기 = 풀밭이 비었고 부순 탑이 있을 때 */
      function ui() {
        const b = state === "build", n = b ? nBlocks() : 0, held = drags.size && [...drags.values()].some((d) => d.p && (d.from !== "tower" || d.moved));
        const key = (b && n ? 1 : 0) + (b && shelfN ? 2 : 0) + (b && !n && lastOk && !held ? 4 : 0) + (b ? 8 : 0) + (b && !n && !held && recOk() ? 16 : 0);
        if (key === uiKey) return;
        uiKey = key;
        rpB.classList.toggle("off", !(key & 16));
        moreB.classList.toggle("off", !(key & 8));
        shotB.classList.toggle("off", !(key & 1));
        shB.classList.toggle("off", !(key & 2));
        reB.classList.toggle("off", !(key & 4));
      }

      /* ================= 매 프레임 ================= */
      const spring = (o, k, d, dt) => { dt = Math.min(dt, 0.034); for (let i = 0; i < 2; i++) { o.sv += ((-k * o.sq - d * o.sv) * dt) / 2; o.sq += (o.sv * dt) / 2; } o.sq = U.clamp(o.sq, -0.32, 0.32); };
      function tick(dt) {
        if (state === "replay") return tickReplay(dt);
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
          if (p.pop != null) { // 선반·다시 세우기로 나온 탑: 아래부터 차례로 뿅뿅
            const was = p.pop;
            p.pop += dt * 4.2;
            if (was <= 0 && p.pop > 0 && !p.host) A.note(A.SCALE[Math.min(11, Math.round(-p.y / 75))], { inst: "marimba", dur: 0.16, vol: 0.13 });
            if (p.pop >= 1) { p.pop = null; p.sc = 1; p.sv = -4; }
            else p.sc = p.pop <= 0 ? 0.02 : Math.max(0.02, 1 - Math.pow(1 - p.pop, 3) * Math.cos(p.pop * 7));
          }
          if (p.sl) { p.sl = Math.max(0, p.sl - dt); p.ox = p.fall ? p.ox : Math.sin((0.5 - p.sl) * 12.6) * p.sl * 26 * p.sd; if (!p.sl && !p.fall) p.ox = 0; }
          spring(p, isJelly(p.k) ? 300 : 520, isJelly(p.k) ? 9 : 17, dt);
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
        if (nt !== (night ? 1 : 0)) nt = U.clamp(nt + (night ? dt : -dt) * 1.5, 0, 1);
        if (nt !== ntS) { ntS = nt; dim1.style.opacity = (0.56 * nt).toFixed(3); dim2.style.opacity = (0.22 * nt).toFixed(3); }
        if (bird.on) {
          if (bird.away) { bird.away += dt; bird.x += 430 * dt; bird.y -= 330 * dt; if (bird.away > 1.6) bird.on = false; }
          else { bird.t = Math.min(1, bird.t + dt / 0.9); const e = bird.t * bird.t * (3 - 2 * bird.t); bird.x = bird.x0 + (bird.tx - bird.x0) * e; bird.y = bird.y0 + (bird.ty - bird.y0) * e - Math.sin(bird.t * Math.PI) * 70; }
        }
        const hi = state === "build" ? -topY() : 0;
        cloudA = U.clamp(cloudA + (hi >= 620 ? dt : -dt * 2), 0, 1); rbA = U.clamp(rbA + (hi >= 900 ? dt : -dt * 2), 0, 1);
        if (foldT && T - foldT > 6) { foldT = 0; moreB.classList.remove("open"); }
        clouds.forEach((c) => { c.x += c.v * dt; if (c.x > V.W + c.w * 0.6) c.x = -c.w * 0.6; });
        tray.forEach((t) => (t.pop = Math.min(1, t.pop + dt * 3.4)));
        if (state === "smash" && done && Math.random() < dt * 3) cheer(); // 무너지는 동안 계속 폴짝폴짝
        if (state === "smash") recFrame();
        ui();
        if (state === "build" && T - lastTouch > 4 && !drags.size && Math.random() < dt * 0.4) { const need = guide && !guide.done ? tray.filter((t) => guide.L.some((s) => s.can && s.k === t.k)) : []; if (tray.length) U.pick(need.length ? need : tray).wig = T; if (Math.random() < 0.6) cheer(); }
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
        if (nt > 0) { // 밤: 배경을 어둡게 덮고 별·달 (블록은 그 위에 그려져 덜 어두움)
          STARS.forEach(([u, v, r], i) => {
            const x = bX(u * W), y = bY(v * V.gy0 * 0.86), rr = r * (1.3 + 0.5 * Math.sin(T * 2.3 + i * 2.1)) * V.fb * (V.port ? 1 : 1.25);
            g.globalAlpha = nt * (0.55 + 0.45 * Math.sin(T * 1.9 + i * 1.3)); g.drawImage(FX.glow, x - rr, y - rr, rr * 2, rr * 2);
          });
          const mo = small("moon", 150);
          if (mo) { const mw = Math.min(W, H) * 0.15 * V.fb, mx = bX(W * (V.port ? 0.5 : 0.3)), my = bY(V.gy0 * 0.13); g.globalAlpha = nt; g.drawImage(mo.f, mx - mw / 2, my - mw / 2 + Math.sin(T * 0.7) * 3, mw, mw); }
        }
        g.globalAlpha = 1 - nt * 0.45;
        if (cl && cl.width) clouds.forEach((c) => g.drawImage(cl, bX(c.x - c.w / 2), bY(c.y + Math.sin(T * 0.4 + c.v) * 3), c.w * V.fb, (c.w * V.fb * cl.height) / cl.width));
        if (V.bg) LIGHTS[V.port ? 1 : 0].forEach(([u, v], i) => { // 전구가 차례로 반짝 (밤에는 더 크고 밝게)
          const x = bX(V.bg.x + u * V.bg.w), y = bY(V.bg.y + v * V.bg.h), r = V.bg.w * (V.port ? 0.045 : 0.032) * V.fb * (1 + nt * 0.25);
          g.globalAlpha = Math.min(1, 0.4 + 0.4 * Math.sin(T * 1.7 + i * 1.9) + nt * 0.4);
          g.drawImage(FX.glow, x - r, y - r, r * 2, r * 2);
        });
        g.globalAlpha = 1;
        if (rbA > 0 && !(dbgOff & 4)) { // 아주 높이 쌓으면 탑 뒤로 무지개
          const rb = small("rainbow", 300);
          if (rb) { const w = 780 * k, h = (w * rb.f.height) / rb.f.width; g.globalAlpha = rbA * 0.92; put("rb", rb.f, X(midX()) - w / 2, Y(topY() + 40), w, h); g.globalAlpha = 1; }
        }
        meadow();
        drawHomes(false);
        P.forEach((p) => { if (p.host || (head && head.p === p)) return; const b = bb(p), up = Math.max(0, -(b.b + p.oy)); if (up < 260) shade(X((b.l + b.r) / 2 + p.ox), V.gy, (b.r - b.l) * k, 1 - up / 260); });
        const sm = state === "smash" || state === "replay";
        if (!sm) drawDino(k);
        if (guide && state === "build") guide.L.forEach((s, i) => { // 흐린 도안: 지금 놓을 수 있는 자리는 조금 더 또렷하게 깜빡
          if (s.ok) return;
          g.globalAlpha = s.can ? 0.5 + 0.16 * Math.sin(T * 4 + i) : 0.28;
          drawK(s.k, s.c, X(s.x), Y(s.y), 0, k, 0, { part: "f" });
          g.globalAlpha = 1;
        });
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
          const t = q.t / q.life, r = q.r * k * (q.kind === "dust" ? 0.7 + t * 1.3 : 1), st = q.kind === "star" ? (IMG["d-star"] ? small("d-star", 54).f : FX.glow) : FX[q.kind];
          setT(X(q.x), Y(q.y), q.a, 1, 1);
          g.globalAlpha = t > 0.55 ? Math.max(0, (1 - t) / 0.45) : 1;
          g.drawImage(st, -r, -r, r * 2, r * 2);
        };
        const behind = (q) => sm && q.kind === "dust";
        parts.forEach((q) => behind(q) && mote(q)); // 와르르 먼지는 공룡 얼굴을 가리지 않게 뒤로
        g.globalAlpha = 1;
        if (sm) drawDino(k); // 부딪칠 때 얼굴이 블록에 가리지 않게
        if (ball.on) drawBall(k);
        if (fx) drawFx(k);
        if (head) drawHead(k);
        if (bird.on && !(dbgOff & 1)) { // 꼭대기에 앉은 새
          const sp = small("bird-sit", 80), hh = Math.max(0, -bird.y) / 100, sit = !bird.away && bird.t >= 1, hop = sit ? Math.max(0, Math.sin(T * 2.1 + 1)) ** 8 * 9 : 0;
          if (sp) { setT(X(bird.x + (sit ? sway * hh * hh * 1.5 : 0)), Y(bird.y - hop), sit ? Math.sin(T * 1.7) * 0.06 : -0.2, k * (bird.away ? -1 : 1), k * (sit ? 1 + Math.sin(T * 3.1) * 0.03 : 1 + Math.sin(T * 26) * 0.16)); g.globalAlpha = bird.away ? Math.max(0, 1 - bird.away / 1.5) : 1; g.drawImage(sp.f, -sp.w * 0.5, -sp.h * 0.9, sp.w, sp.h); g.globalAlpha = 1; }
        }
        if (cloudA > 0 && cl && cl.width && !(dbgOff & 2)) { // 구름 위로 솟은 탑
          const mx = midX();
          g.setTransform(V.r, 0, 0, V.r, 0, 0); g.globalAlpha = cloudA * 0.93 * (1 - nt * 0.3);
          [[-300, -585, 340, 0.23], [60, -640, 300, 0.31], [330, -560, 360, 0.19]].forEach(([dx, y, w, v], i) => put("cl" + i, cl, X(mx + dx + Math.sin(T * v + i * 2) * 60) - (w * k) / 2, Y(y + Math.sin(T * 0.5 + i) * 6), w * k, (w * k * cl.height) / cl.width));
          g.globalAlpha = 1;
        }
        bushes();
        drawHomes(true);
        if (nt > 0) { // 밤: 장면 전체를 한 겹 더 덮고, 창문·문에 따뜻한 불
          P.forEach((p) => {
            const D = DOOR[p.k], st = p.k === "d-window" || p.k === "d-door";
            if (!D && !st) return;
            if (head && head.p === p) return;
            g.setTransform(V.r, 0, 0, V.r, 0, 0);
            const c = Math.cos(p.a), s = Math.sin(p.a), oy = D ? (D.top + D.bot) / 2 : 0, r = (D ? 92 : 62) * k * (1 + 0.05 * Math.sin(T * 5 + p.id));
            g.globalAlpha = nt * (D ? (P.some((q) => q.host === p.id && q.hole) ? 0.4 : 0.8) : 0.7);
            g.drawImage(FX.glow, X(p.x + p.ox - oy * s) - r, Y(p.y + p.oy + oy * c) - r, r * 2, r * 2);
          });
          g.globalAlpha = 1;
        }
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
          g.fillStyle = "rgb(" + mixA(mixA(hex(COL[p.c]), [58, 26, 34], 0.68), [255, 206, 112], nt * 0.8).join(",") + ")"; g.fillRect(x0 - 10, D.top - 8, w, D.bot - D.top + 12);
          g.fillStyle = shades(COL[p.c])[2]; g.beginPath(); g.moveTo(x0, bt); g.lineTo(x0, D.top - 2); g.lineTo(x0 + ex, D.top - 8); g.lineTo(x0 + ex, bt + ey); g.closePath(); g.fill(); // 안벽
          g.fillStyle = shades(COL[p.c])[6]; g.beginPath(); g.moveTo(x0, bt); g.lineTo(x0 + ex, bt + ey); g.lineTo(-x0 + 10, bt + ey); g.lineTo(-x0 + 10, bt); g.closePath(); g.fill(); // 바닥
          const sp = small(inside.k + "-peek" + (inside.wow > 0 ? "-wow" : ""), D.ph);
          if (sp) {
            // 가끔 눈을 깜빡(3.7초마다)이고 손을 흔듦(9.5초마다 1.3초) — 주문한 그림(f-peek2: 6칸×2줄)이 오면 그 그림, 그 전에는 눈꺼풀·손을 덧그림
            const calm = !(inside.wow > 0) && !inside.fall && !p.dyn, E = EYES[inside.k], blink = calm && (T + inside.id * 1.37) % 3.7 < 0.13, wave = calm && (T * 1 + inside.id * 2.3) % 9.5 < 1.3, sh2 = IMG["f-peek2"];
            const u = inside.fall ? Math.min(1, Math.abs(inside.oy) / 60) * 60 : 0, bob = Math.sin(T * 2.2 + inside.id) * 1.2 + (inside.wow > 0 ? Math.sin(T * 14) * 2 : 0), lean = (finger && T - fingerT < 3 ? U.clamp((finger[0] - px) / 200, -1, 1) * 4 : Math.sin(T * 0.9 + inside.id) * 3) + (wave ? Math.sin(T * 13) * 2.2 : 0);
            const fx0 = -sp.w / 2 + lean, fy0 = D.bot + 4 - sp.h * (1 + inside.sq) + u + bob, fh = sp.h * (1 + inside.sq), hi2 = wave && !(sh2 && WAVE2) && small(inside.k + "-peek-wow", D.ph);
            if (sh2 && (wave ? WAVE2 : blink)) g.drawImage(sh2, FRIENDS.indexOf(inside.k) * 340, wave ? 300 : 0, 340, 300, fx0, fy0, sp.w, fh);
            else if (hi2) { g.save(); g.translate(lean, D.bot + 4); g.rotate(Math.sin(T * 13) * 0.07); g.drawImage(hi2.f, -sp.w / 2, -fh + u + bob - Math.abs(Math.sin(T * 6.5)) * 3, sp.w, fh); g.restore(); } // 임시: 두 손 든 얼굴로 살랑살랑
            else {
              g.drawImage(sp.f, fx0, fy0, sp.w, fh);
              if (E && blink) {
                const su = sp.w / 340, sv = fh / 300, fc = fur(inside.k);
                [[E[0], E[1]], [E[2], E[3]]].forEach(([ex, ey]) => {
                  const x = fx0 + ex * su, y = fy0 + ey * sv, r = 18 * su;
                  g.fillStyle = fc; g.beginPath(); g.ellipse(x, y, r, r * 1.05, 0, 0, 7); g.fill();
                  g.strokeStyle = "#4a2c22"; g.lineWidth = 3.4 * su; g.lineCap = "round"; g.beginPath(); g.arc(x, y - r * 0.3, r * 0.66, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
                });
              }
            }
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
      const FUR = {};
      function fur(k) { // 얼굴 그림의 이마 색
        if (FUR[k]) return FUR[k];
        const im = IMG[k + "-peek"], E = EYES[k];
        if (!im) return "#e8c9a0";
        let c = "#e8c9a0";
        try { const q = canvas(1, 1).getContext("2d", { willReadFrequently: true }); q.drawImage(im, (E[0] + E[2]) / 2, E[1] - 30, 1, 1, 0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; if (d[3] > 200) c = "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")"; } catch (e) {}
        return (FUR[k] = c);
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
      function drawFx(k) {
        if (fx.k === "rain") {
          const im = IMG.wballoon;
          fx.L.forEach((b) => {
            if (b.pop || fx.t < b.t0) return;
            setT(X(b.x), Y(b.y), b.a, k, k * (1.06 + Math.sin(T * 13 + b.x) * 0.05));
            g.drawImage(im || FX["wb" + b.c], -36, -58, 72, 92);
          });
        } else if (fx.k === "wind") {
          g.setTransform(V.r, 0, 0, V.r, 0, 0);
          const im = IMG.tornado, h = fx.h * k;
          if (im) { g.globalAlpha = Math.max(0, fx.al) * 0.9; const w = (h * im.width) / im.height; g.drawImage(im, X(fx.x) - w / 2 + Math.sin(T * 9) * 6 * k, V.gy - h, w, h); g.globalAlpha = 1; }
          else tornado(g, X(fx.x), V.gy, h, k, Math.max(0, fx.al), T);
        } else if (fx.k === "hose") {
          const sp = small(fx.ph === 2 || fx.ph === 3 ? "eleph-spray" : "eleph-stand", 400), x = X(fx.x), sq = fx.sq + Math.sin(T * 2.3) * 0.012;
          shade(x, V.gy, 170 * k, 1 - Math.min(0.6, fx.y / 120));
          if (fx.ph === 2 && fx.u > 0) { // 물줄기: 굵은 파란 줄 + 흰 속줄 + 흘러가는 물방울
            g.setTransform(V.r, 0, 0, V.r, 0, 0);
            const n = 14, x0 = fx.x + NOSE[0], end = x0 + (fx.tx - x0) * fx.u, pt = (i) => { const wx = x0 + ((end - x0) * i) / n; return [X(wx), Y(hoseY(wx))]; };
            g.lineCap = g.lineJoin = "round";
            [["rgba(105,180,240,.85)", 26], ["rgba(215,242,255,.9)", 10]].forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); for (let i = 0; i <= n; i++) { const q = pt(i); g[i ? "lineTo" : "moveTo"](q[0], q[1]); } g.stroke(); });
            for (let i = 0; i < 7; i++) { const q = pt(((i + (T * 5) % 1) / 7) * n), r = (13 + (i % 3) * 4) * k; g.drawImage(FX.drop, q[0] - r, q[1] - r + Math.sin(T * 20 + i * 2) * 5 * k, r * 2, r * 2); }
          }
          if (!sp) return;
          setT(x, Y(-fx.y), 0, k * (1 - sq * 0.7), k * (1 + sq));
          g.drawImage(sp.f, -sp.w / 2, -sp.h * 0.905, sp.w, sp.h);
        }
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
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { if (state === "replay") replayOut(); layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.blk = {
        start() {
          restore();
          layout();
          loadArt().then(() => { if (ctx._active) { clearSpr(); tabFace(); btnFace(); guideFace(); } });
          loadMatter().then((m) => {
            M = m;
            if (!ctx._active || !M) return;
            initWorld();
            if (state === "build") { P.forEach((p) => !p.dyn && !p.host && setBody(p, true)); checkStable(true); }
          });
          if (KP.sampler) KP.sampler.load(["drums"]);
          btnFace(); tabFace();
          { const gd = KP.store.get("blocks:guide", 0); guide = null; if (Array.isArray(gd) && GUIDES[gd[0]]) { setGuide(gd[0]); if (gd[1] && guide.n) { guide.done = true; KP.store.set("blocks:guide", [guide.id, 1]); } } guideFace(); }
          night = !!KP.store.get("blocks:night", 0); nt = night ? 1 : 0; ntS = -1; nightFace(); lvSaid = 0; bird.on = false; cloudA = rbA = 0; moreB.classList.remove("open");
          shelfStart();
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
            const quiet = state === "build" && T - lastTouch > 4 && !parts.length && !moving();
            if (!quiet || now - lastDraw > 30) { lastDraw = now; draw(); } // 가만히 있을 땐 초당 30장(배터리)
            const e = punch * punch * (3 - 2 * punch), s = shake ? "translate(" + ((Math.sin(T * 91) * shake * V.s) / 90).toFixed(1) + "px," + ((Math.cos(T * 77) * shake * V.s) / 120).toFixed(1) + "px) " : "";
            const t = s || e ? s + "scale(" + (1 + e * 0.12 + (shake ? 0.02 : 0)).toFixed(4) + ")" : "";
            if (t !== wasCam) cam.style.transform = wasCam = t;
          });
        },
        stop() {
          if (state === "replay") { P = rp.keep; state = "build"; }
          rp = rec = null; keepB.classList.add("off"); host.classList.remove("rp");
          if (state === "build") { // 들고 있던 것·떨어지던 것은 얌전히 놓고 저장
            cancelDrags();
            P.filter((p) => p.dyn).forEach((p) => { p.dyn = false; const r = place(p, p.x, p.y); if (r) Object.assign(p, { x: r.x, y: r.y, a: 0, rested: true }); follow(p); });
            save();
          } else KP.store.set("blocks:tower", []);
          drags.clear();
          closeShelf(); host.querySelectorAll(".blkFlash,.blkFly").forEach((e) => e.remove());
          state = "off"; seq = []; parts.length = 0; ball.on = false; fx = null; head = null; dinoB = null; slow = 1; slowT = 0; punch = shake = sway = swayV = acc = 0;
          cam.style.transform = wasCam = "";
          P = []; wallB = [];
          if (eng) { M.Events.off(eng); M.Composite.clear(eng.world, false); M.Engine.clear(eng); eng = null; }
          clearSpr(); cv.width = cv.height = 1; V.W = 0; V.cam = V.camT = 0; bg.style.transform = "";
          if (KP.sampler) KP.sampler.stopAll();
        },
        /** 점검용 */
        dbg: {
          V, X, Y, homes, dino, ball, smash, ACTS, bird, get night() { return night; }, get nt() { return nt; }, get lv() { return [lvSaid, cloudA, rbA]; }, set off(v) { dbgOff = v; }, get T() { return T; }, get fx() { return fx; }, get who() { return who; }, get guide() { return guide; }, get page() { return page; }, setGuide, get rec() { return rec; }, get rp() { return rp; }, replay, get fps() { return fps; },
          get P() { return P; }, get state() { return state; }, get sway() { return sway; }, get eng() { return eng; }, get tray() { return tray; }, get done() { return done; }, K,
          set act(v) { act = v; btnFace(); }, set fin(v) { lastFin = v; },
          add(k, c, x, y) { const p = newPiece(k, c); p.x = x; p.y = y; P.push(p); const r = place(p, x, y); if (r) settleAt(p, r); else removePiece(p); if (isF(k)) homes[FRIENDS.indexOf(k)].gone = true; return r; },
          art: () => Object.keys(IMG).length,
          rows: () => rows(), sig: () => sig(), shoot: (auto) => shoot(auto), moving: () => moving(), get shelfN() { return shelfN; }, get shelfOn() { return shelfOn; },
        },
      };
    },
    start(ctx) { ctx.blk.start(); },
    stop(ctx) { ctx.blk.stop(); },
  });
})();
