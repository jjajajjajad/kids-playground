/* 피자 가게 — 배고픈 동물 손님에게 피자를 처음부터 손으로 만들어 줘요 (2026-12-24)
   손님 등장 → ① 반죽 문질러 넓히기 → ② 소스 쓱쓱 → ③ 치즈 솔솔 → ④ 재료 마음대로 → ⑤ 오븐에 쏙 →
   ⑥ 보글보글(거품 톡톡·빙글 돌리기) → ⑦ 드르륵 자르기 → ⑧ 한 조각 쭈욱(치즈가 늘어나다 톡) → 와구와구 →
   ⑨ 배 콕콕 → 웃긴 마무리(꺼억 / 풍선 / 식탁 밑 친구) → 📸 내 작품(kind "pizza")
   - 틀림·시간 제한 없음(noLevel). 주문은 가끔 그림으로만, 안 따라도 맛있게 먹음
   - 반죽·소스·녹는 치즈는 작은 WebGL 판(PizzaSkin)에서 한 장으로 그려 2D 캔버스에 얹음. WebGL 이 안 되면 2D 로 단순하게
   - 좌표: 피자 단위 = 도우 반지름 1, (0,0) 가운데, y 는 아래로. 그림 640 칸에서 도우 반지름 300
   - 그림 규격: tools/out/newgames4/pizza-assets.md (assets/pizza)
   - 여러 가지 피자(2026-12-25): 반죽 모양 6 · 소스 6 · 치즈 2 · 재료는 그릇을 바꿔 가며. 고르는 것은 가로 화면 왼쪽 줄 / 세로 화면 아래 줄.
     안 골라도 기본값으로 흘러감. 좌표가 둘: 화면 피자 좌표 p(모양대로 눌린 것) ↔ 그림 좌표 q(동그라미, 소스·치즈·거품) — toQ / fromQ
   - 주문한 그림은 assets/pizza/more.svg 에 이름이 적혀 있을 때만 켜짐 (tools/out/newgames4/pizza2/order) */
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
    // 점토 소품(assets/clay)을 그대로 씀. src 그림 자리, sweet 달콤한 것, like 먹고 난 반응(react 의 갈래), f 얼굴의 눈(e)·입(m)이 될 만한 것
    strawberry: { n: "딸기", s: 0.44, c: "#e5463c", src: "clay/strawberry", sweet: 1, like: "heart", f: "e" },
    banana: { n: "바나나", s: 0.58, c: "#ffd23f", src: "clay/banana", sweet: 1, like: "pineapple", f: "m" },
    cherry: { n: "체리", s: 0.5, c: "#d9342b", src: "clay/cherries", sweet: 1, like: "heart" },
    kiwi: { n: "키위", s: 0.42, c: "#8fbf3a", src: "clay/kiwi-fruit", sweet: 1, like: "pepper", f: "e" },
    cookie: { n: "쿠키", s: 0.42, c: "#c98a4b", src: "clay/cookie", sweet: 1, like: "pop", f: "e" },
    candy: { n: "사탕", s: 0.52, c: "#ef5a5a", src: "clay/candy", sweet: 1, like: "shrimp", f: "m" },
    sweetpotato: { n: "고구마", s: 0.56, c: "#a2506a", src: "clay/roasted-sweet-potato", like: "ham", f: "m" },
    carrot: { n: "당근", s: 0.52, c: "#f08a2c", src: "clay/carrot", like: "egg", f: "m" },
    star: { n: "별", s: 0.44, c: "#ffd43a", src: "clay/star", like: "pop", f: "e" },
    watermelon: { n: "수박", s: 0.52, c: "#e8504a", src: "clay/watermelon", sweet: 1, like: "tomato", f: "m" },
    // 주문한 그림(more: 파일이 생겨 more.svg 에 이름이 적히면 켜짐). puff 구우면 부푸는 정도
    sausage: { n: "소시지", s: 0.5, c: "#d9765a", more: 1, like: "ham", f: "m" },
    potato: { n: "감자", s: 0.5, c: "#e8c36a", more: 1, like: "egg", f: "m" },
    pepperoni: { n: "페퍼로니", s: 0.4, c: "#c8402c", more: 1, like: "ham", f: "e" },
    onion: { n: "양파", s: 0.46, c: "#efe3f0", more: 1, like: "pepper", f: "e" },
    paprika: { n: "파프리카", s: 0.5, c: "#ffc531", more: 1, like: "pepper", f: "m" },
    meatball: { n: "고기", s: 0.38, c: "#9a5a3a", more: 1, like: "mushroom", f: "e" },
    cheeseball: { n: "치즈", s: 0.38, c: "#fff3d6", more: 1, like: "egg", f: "e" },
    basil: { n: "바질", s: 0.46, c: "#4f9a3a", more: 1, like: "pineapple", f: "m" },
    fish: { n: "물고기", s: 0.54, c: "#5f9fe0", more: 1, like: "shrimp", f: "m" },
    marshmallow: { n: "마시멜로", s: 0.4, c: "#fff4ea", more: 1, sweet: 1, like: "mushroom", f: "e", puff: 0.42 },
    blueberry: { n: "블루베리", s: 0.36, c: "#4a5fc0", more: 1, sweet: 1, like: "pop", f: "e" },
    chocolate: { n: "초콜릿", s: 0.42, c: "#6a3c20", more: 1, sweet: 1, like: "olive", f: "e" },
    bananaslice: { n: "바나나", s: 0.38, c: "#ffe08a", more: 1, sweet: 1, like: "pineapple", f: "e" },
    cream: { n: "생크림", s: 0.44, c: "#fffaf0", more: 1, sweet: 1, like: "mushroom", f: "e", puff: 0.15 },
    jelly: { n: "젤리", s: 0.44, c: "#ff7aa8", more: 1, sweet: 1, like: "shrimp", f: "m" },
    apple: { n: "사과", s: 0.5, c: "#f2d59a", more: 1, sweet: 1, like: "heart", f: "m" },
    peach: { n: "복숭아", s: 0.5, c: "#ffb38a", more: 1, sweet: 1, like: "heart", f: "m" },
    sprinkles: { n: "별사탕", s: 0.46, c: "#ffb3d0", more: 1, sweet: 1, like: "pop", f: "m" },
  };
  const ROUND = ["ham", "tomato", "olive", "egg", "mushroom", "corn"].concat(Object.keys(TOPS).filter((k) => TOPS[k].f === "e")); // 눈이 될 만한 것
  const LONG = ["bacon", "pepper", "shrimp", "pineapple", "heart"].concat(Object.keys(TOPS).filter((k) => TOPS[k].f === "m")); // 입이 될 만한 것
  /* 고르는 것 — 반죽 모양(말 이름), 소스(색), 치즈. 안 골라도 기본값으로 흘러감 */
  const SHAPE_N = { circle: "동그라미", heart: "하트", star: "별", square: "네모", bear: "곰돌이", flower: "꽃" };
  const SAUCES = { tomato: [219, 48, 18], cream: [255, 247, 228], basil: [118, 164, 54], choco: [118, 66, 32], berry: [246, 128, 160], sweet: [250, 186, 58] };
  const SAUCE_N = { tomato: "토마토", choco: "초코", berry: "딸기", sweet: "고구마" }; // 음성이 있는 이름만
  const SWEET_SAUCE = { choco: 1, berry: 1 };
  const rgb = (k) => SAUCES[k].join(",");
  let MORE = new Set(); // 주문한 그림 가운데 지금 있는 것 (assets/pizza/more.svg)
  const clip = (t) => !!(KP.VOICE_CLIPS && KP.VOICE_CLIPS[t]); // 녹음된 말이 있나 (없으면 그 말은 쓰지 않음)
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
    .concat(Object.keys(TOPS).filter((k) => !TOPS[k].src && !TOPS[k].more).map((k) => "t-" + k)) // 나머지 재료 그림은 쓰는 판에 그때 불러옴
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
            const t = n.startsWith("t-") && TOPS[n.slice(2)];
            im.src = (t && t.src && !MORE.has(n) ? "assets/" + t.src : DIR + n) + ".webp"; // 주문한 그림이 왔으면 점토 소품 대신 그것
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
  function shred(i, L, ched) {
    const key = "shred" + i + "|" + Math.round(L) + (ched ? "c" : "");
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
    line(0, 0, w, ched ? "#e08a24" : "#e9c671");
    line(-w * 0.05, -w * 0.08, w * 0.78, ched ? "#f8ac3c" : "#fbe6a2");
    line(-w * 0.1, -w * 0.2, w * 0.3, ched ? "#ffd58a" : "#fffbe0");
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

  /** 토마토 소스 그림(그릇·국자)의 소스 자리만 다른 색으로, 치즈 통은 노란 치즈로 — 밝기 결은 그대로 둠. 주문한 그림이 있으면 그것을 씀 */
  const SAUCE_AT = { "bowl-sauce": [0.506, 0.417, 0.374, 0.292], ladle: [0.296, 0.73, 0.201, 0.117] }; // 소스 자리(타원: 가운데·반지름, 비율)
  function tinted(n, kind) {
    if (!kind || kind === "tomato" || kind === "mozz") return n;
    const key = n + "-" + kind, im = IMG[n];
    if (IMG[key] || !im) return IMG[key] ? key : n;
    const c = mk(iw(im), ih(im)), x = c.getContext("2d"), W = c.width, H = c.height, E = SAUCE_AT[n], col = SAUCES[kind];
    x.drawImage(im, 0, 0);
    try {
      // 소스 자리(타원)를 둘러싼 네모만 읽고 씀 (그림 전체를 돌면 소스 단계 시작이 멈칫함)
      const X0 = E ? Math.max(0, Math.floor((E[0] - E[2] * 1.12) * W)) : 0, Y0 = E ? Math.max(0, Math.floor((E[1] - E[3] * 1.12) * H)) : 0;
      const X1 = E ? Math.min(W, Math.ceil((E[0] + E[2] * 1.12) * W) + 1) : W, Y1 = E ? Math.min(H, Math.ceil((E[1] + E[3] * 1.12) * H) + 1) : H;
      const d = x.getImageData(X0, Y0, X1 - X0, Y1 - Y0), p = d.data;
      for (let j = Y0, o = 0; j < Y1; j++)
        for (let i = X0; i < X1; i++, o += 4) {
          const r = p[o], g = p[o + 1], b = p[o + 2];
          if (!p[o + 3]) continue;
          if (!E) {
            // 치즈 통: 노르스름한 곳만 진한 노랑으로
            const mx = Math.max(r, g, b), w = clamp(((mx - Math.min(r, g, b)) / Math.max(mx, 1) - 0.16) / 0.14, 0, 1) * clamp((r - b) / 40, 0, 1) * (g > b);
            p[o] = r + (Math.min(255, r * 1.03) - r) * w;
            p[o + 1] = g - g * 0.2 * w;
            p[o + 2] = b - b * 0.58 * w;
            continue;
          }
          const e = Math.hypot((i / W - E[0]) / E[2], (j / H - E[1]) / E[3]);
          if (e > 1.12) continue;
          const w = e < 0.88 ? 1 : clamp((0.52 - g / Math.max(r, 1)) / 0.14, 0, 1) * clamp((r - 90) / 50, 0, 1) * clamp((1.12 - e) / 0.08, 0, 1);
          const k = clamp((0.5 * r + 0.4 * g + 0.1 * b) / 115, 0.45, 1.5), lo = Math.min(k, 1), hi = clamp(k - 1, 0, 1) * 0.9;
          for (let q = 0; q < 3; q++) p[o + q] += (col[q] * lo + (255 - col[q]) * hi - p[o + q]) * w;
        }
      x.putImageData(d, X0, Y0);
    } catch (e) {
      return n;
    }
    IMG[key] = c;
    return key;
  }

  /* ================= 반죽 모양 =================
     각도마다 가운데에서 가장자리까지의 거리(가장 먼 곳 = 1). 그물(rad)이 이 값을 따라가서 테두리·소스·치즈·자른 조각·사진이 모두 모양대로 나옴 */
  const NA = 96, NR = 12; // 반죽 그물: 각도 × 고리
  const SHAPES = (() => {
    const make = (f, soft) => {
      let r = Array.from({ length: NA }, (_, i) => f((i / NA) * TAU));
      for (let n = 0; n < soft; n++) r = r.map((v, i) => (r[(i + NA - 1) % NA] + v * 2 + r[(i + 1) % NA]) / 4);
      const m = Math.max(...r);
      return Float32Array.from(r, (v) => v / m);
    };
    // 동그라미 여럿을 합친 모양 (곰 얼굴: 머리 + 귀 둘)
    const blobs = (L) => (a) => {
      const dx = Math.cos(a), dy = Math.sin(a);
      let best = 0.2;
      for (const [cx, cy, rr] of L) {
        const b = dx * cx + dy * cy, D = rr * rr - cx * cx - cy * cy + b * b;
        if (D >= 0) best = Math.max(best, b + Math.sqrt(D));
      }
      return best;
    };
    // 별: 꼭짓점 n 개 (위로 하나), inner 안쪽 꼭짓점 거리
    const starF = (n, inner) => (a) => {
      const seg = TAU / n;
      let t = (((a + Math.PI / 2) % seg) + seg) % seg;
      if (t > seg / 2) t = seg - t;
      const x1 = inner * Math.cos(seg / 2), y1 = inner * Math.sin(seg / 2);
      return y1 / (Math.cos(t) * y1 + Math.sin(t) * (1 - x1));
    };
    // 하트: 곡선 위의 점을 각도별로 (가운데는 위아래 한가운데)
    const H = [];
    for (let i = 0; i < 1800; i++) {
      const t = (i / 1800) * TAU, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 2.5;
      H.push([Math.atan2(y, x), Math.hypot(x, y)]);
    }
    const heart = (a) => {
      let b = 1, bd = 9;
      for (const h of H) {
        const d = Math.abs(Math.atan2(Math.sin(h[0] - a), Math.cos(h[0] - a)));
        if (d < bd) (bd = d), (b = h[1]);
      }
      return b;
    };
    return {
      circle: new Float32Array(NA).fill(1),
      heart: make(heart, 1),
      star: make(starF(5, 0.56), 2),
      square: make((a) => Math.min(0.75 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 0.99), 2),
      bear: make(blobs([[0, 0.1, 0.86], [-0.53, -0.5, 0.31], [0.53, -0.5, 0.31]]), 2),
      flower: make((a) => 0.74 + 0.26 * Math.pow(0.5 + 0.5 * Math.cos(6 * a), 0.8), 1),
    };
  })();
  /** 각도 a 쪽 가장자리까지의 거리 (rad: 각도별 반지름 표) */
  function radAt(rad, a) {
    const f = ((((a / TAU) % 1) + 1) % 1) * NA, i = Math.floor(f) % NA;
    return lerp(rad[i], rad[(i + 1) % NA], f - Math.floor(f));
  }

  /* ================= 피자 겉면 (WebGL 한 장) =================
     mask: R 소스 두께, G 치즈 양, B 붓이 지나간 결. tint: 소스 색. rad: 각도별 반죽 반지름. ched: 노란 치즈의 비율 */
  const VS = "attribute vec2 a;attribute vec2 b;varying vec2 q;void main(){q=b;gl_Position=vec4(a.x/" + UV.toFixed(5) + ",-a.y/" + UV.toFixed(5) + ",0.,1.);}";
  const FS = `
precision highp float;
varying vec2 q;
uniform sampler2D tD,tC,tS,tH,tM,tK;
uniform float thick,melt,bake,time,ched;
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
  vec3 kc=texture2D(tK,uv).rgb;
  float kw=smoothstep(.03,.14,distance(kc,vec3(.86,.19,.07))); // 토마토가 아닌 소스
  float sl=mix(1.,clamp(dot(s,vec3(.5,.4,.1))/.45,.55,1.4),.75);
  s=mix(mix(s,vec3(.86,.19,.07),.45),kc*min(sl,1.)+(1.-kc)*clamp(sl-1.,0.,1.)*.8,kw);
  s*=.74+.52*dif+n2*.2;
  s+=vec3(1.,.72,.55)*sp*.6*(1.-bake*.4);
  s*=1.-bake*.13;
  col=mix(col,s,k.x*base.a);
  // 녹은 치즈
  vec3 ht=texture2D(tH,.5+q*.335).rgb;
  float shine=sin(q.x*19.+time*1.7)*sin(q.y*17.-time*1.3);
  vec3 pale=vec3(1.,.90,.60)*(.97+n*.35+shine*.06*(1.-abs(bake-.5)));
  vec3 c=mix(pale,ht,smoothstep(.3,1.,bake));
  float cw=ched<=0.?0.:(ched>=1.?1.:smoothstep(.38,.62,ched+n*2.4)); // 노란 치즈 (섞이면 얼룩덜룩)
  c=mix(c,c*vec3(1.03,.76,.38)+vec3(.05,.015,0.),cw);
  c=mix(c,s,kw*k.x*(.14+.26*smoothstep(-.06,.1,n2))*(1.-.4*cw)); // 다른 소스는 치즈 사이로 은은히 비침
  c*=(.74+.42*dif)*mix(vec3(1.08,.94,.66),vec3(1.),smoothstep(.12,.55,dif));
  c+=vec3(1.,.95,.8)*sp*.4;
  if(bubA>0.){
    vec3 bN=normalize(vec3(bn,.75));
    vec3 bc=mix(vec3(1.,.93,.66),vec3(.95,.68,.28),rim*.75)*(.62+.52*dot(bN,L));
    bc=mix(bc,bc*vec3(1.,.8,.48),cw);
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
      this.tint = mk(256); // 소스 색 (칠한 자리마다)
      this.kx = this.tint.getContext("2d");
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
      this.fillTint("tomato");
      this.ched = 0;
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
    /** 아직 아무것도 안 발랐을 때: 판 전체를 그 소스 색으로 (칠한 가장자리에 딴 색이 비치지 않게) */
    fillTint(kind) {
      this.kx.globalAlpha = 1;
      this.kx.fillStyle = "rgb(" + rgb(kind) + ")";
      this.kx.fillRect(0, 0, 256, 256);
      this.tinted = kind !== "tomato";
      this.tintDirty = true;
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
      ["tD", "tC", "tS", "tH", "tM", "tK", "thick", "melt", "bake", "time", "ched", "touch", "bub"].forEach((n) => (this.u[n] = gl.getUniformLocation(p, n)));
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
      tex(5, this.tint);
      gl.uniform1i(this.u.tK, 5);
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
    /** 소스 붓 자국: 붓털 여러 가닥이 지나간 방향으로 결을 남김. kind: 소스 색(없으면 색은 그대로 두고 두께만) */
    sauce(x0, y0, x1, y1, r, kind) {
      const g = this.mx, S = 128 / UV, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (r * 0.3)));
      const nx = d ? -(y1 - y0) / d : 0, ny = d ? (x1 - x0) / d : 1, R = r * S * 1.3;
      g.globalCompositeOperation = "lighter";
      for (let i = 1; i <= n; i++) {
        const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
        g.globalAlpha = 0.6;
        g.drawImage(puff("150,0,0"), 128 + x * S - R, 128 + y * S - R, R * 2, R * 2);
        if (kind) this.kx.drawImage(puff(rgb(kind), 0.6), 128 + x * S - R * 1.5, 128 + y * S - R * 1.5, R * 3, R * 3);
        for (let k = -3; k <= 3; k++) {
          const o = (k / 3) * r * 0.85 + Math.sin(k * 5.3) * r * 0.06, q = r * S * (0.2 + 0.1 * Math.abs(Math.sin(k * 2.7)));
          g.globalAlpha = 0.18 + 0.14 * Math.abs(Math.sin(k * 7.1));
          g.drawImage(puff("0,0,60"), 128 + (x + nx * o) * S - q, 128 + (y + ny * o) * S - q, q * 2, q * 2);
        }
        if (this.sa) this.sa.getContext("2d").drawImage(puff("0,0,0", 0.5), 128 + x * S - R * 0.8, 128 + y * S - R * 0.8, R * 1.6, R * 1.6);
      }
      g.globalAlpha = 1;
      this.maskDirty = true;
      if (kind) (this.tintDirty = true), (this.tinted = this.tinted || kind !== "tomato");
    }
    /** 치즈 한 가닥이 내려앉음 */
    cheese(x, y, rot, i, len, ched) {
      const S = 128 / UV, g = this.mx, R = 0.18 * S, T = 256 / UV, s = shred(i, len * T, ched), r = this.rx;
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
        if (this.tintDirty) {
          gl.activeTexture(gl.TEXTURE5);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.tint);
          this.tintDirty = false;
        }
        gl.uniform1f(u.ched, this.ched);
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
      const shaped = this.shape && this.shape !== SHAPES.circle, m = shaped ? Math.max(...this.rad) : this.rad.reduce((a, b) => a + b, 0) / NA;
      o.save();
      o.translate(W / 2, W / 2);
      if (shaped) {
        o.beginPath();
        for (let i = 0; i < NA; i++) o.lineTo((Math.cos((i / NA) * TAU) * this.rad[i] * W) / 2 / UV, (Math.sin((i / NA) * TAU) * this.rad[i] * W) / 2 / UV);
        o.clip();
      }
      o.scale(m, m);
      const put = (n, a, mask) => {
        if (a <= 0) return;
        o.globalAlpha = a;
        if (!mask) return o.drawImage(IMG[n], -W / 2, -W / 2, W, W);
        const t = mk(256), x = t.getContext("2d");
        x.drawImage(mask, 0, 0);
        x.globalCompositeOperation = "source-in";
        x.drawImage(IMG[n], 0, 0, 256, 256);
        if (n === "sauce" && this.tinted) {
          x.globalCompositeOperation = "source-atop";
          x.globalAlpha = 0.82;
          x.drawImage(this.tint, 0, 0);
        }
        o.drawImage(t, -W / 2, -W / 2, W, W);
      };
      put("dough", 1);
      put("crust", clamp(this.bake * 1.3, 0, 1));
      if (this.sa) {
        if (shaped) {
          // 모양 반죽: 소스·치즈는 가장자리 조금 안쪽까지만 → 도우 테두리가 모양을 따라 보임
          o.scale(1 / m, 1 / m);
          o.beginPath();
          for (let i = 0; i < NA; i++) o.lineTo((Math.cos((i / NA) * TAU) * this.rad[i] * 0.86 * W) / 2 / UV, (Math.sin((i / NA) * TAU) * this.rad[i] * 0.86 * W) / 2 / UV);
          o.clip();
          o.scale(m, m);
        }
        put("sauce", 1, this.sa);
        put("cheese", this.melt, this.ca);
      }
      o.restore();
    }
    dispose() {
      const e = this.gl && this.gl.getExtension("WEBGL_lose_context");
      if (e) e.loseContext();
      this.gl = null;
      [this.cv, this.out, this.mask, this.raw, this.tint].forEach((c) => (c.width = c.height = 1));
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
      this.more = U.btn(KP.ui("redo", "🔄"), "pzMore");
      this.more.setAttribute("aria-label", "다른 재료 보기");
      host.append(this.bg, this.glow, this.cv, this.go, this.cam, this.more);
      this.x = this.cv.getContext("2d");
      this.parts = [];
      this.an = [];
      this.rub = new Rub();
      this.q = Q_KEEP; // 화질 (느리면 낮춤). 한 번 낮춘 기기는 다시 열어도 그 화질에서 시작 — 열 때마다 처음부터 다시 낮추느라 한참 끊기던 것
      this.t = 0;
      this.zoom = 0; // 오븐 속 들여다보기 0~1
      this.shake = 0;
      this.phase = "";
      this.finger = null;
      this.talkEnd = 0;
      this.round = 0;
      this.frames = [];
      this.boardQ = this.boardV = this.rubAmt = 0;
      this.sh = SHAPES.circle;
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
    /** 화면 피자 좌표 p → 그림 좌표 q (모양대로 눌린 것을 동그라미로 폄). snap: 도마 위인데 반죽 밖이면 가까운 가장자리로 */
    toQ(px, py, snap) {
      const r = radAt(this.sh, Math.atan2(py, px)), L = Math.hypot(px, py), k = snap && L > r * 0.94 && L < 1.12 ? 0.94 / (L || 1) : 1 / r;
      return [px * k, py * k];
    }
    fromQ(qx, qy) {
      const r = radAt(this.sh, Math.atan2(qy, qx));
      return [qx * r, qy * r];
    }
    /** 덜 밀린 반죽은 덜 뾰족하게 (동그란 덩어리 → 모양) */
    shf(i) {
      return lerp(1, this.sh[i], 0.6 + 0.4 * clamp((this.rT[i] - 0.47) / 0.4, 0, 1));
    }
    setShape(k) {
      this.shapeK = k;
      this.sh = this.skin.shape = SHAPES[k];
    }

    /* ---------- 고르기: 반죽 모양 · 소스 · 치즈 (가로: 왼쪽 세로줄, 세로: 피자 아래 한 줄) ---------- */
    setOpts(kind, list, sel) {
      this.opts = { kind, list, sel: Math.max(0, sel), k: 0, out: false, used: false, next: this.t + 1.4, hop: 0, sq: list.map(() => ({ sq: 0, sv: 0 })) };
    }
    /** i 번째 자리 [x, y, 크기] */
    optSpot(i, n) {
      if (!this.tall) {
        const t = n === 3 ? i / 2 : n === 2 ? 0.2 + i * 0.6 : 0.5, a = this.spots[0], b = this.spots[2];
        return [lerp(a[0], b[0], t) + (i === 1 ? -0.07 : 0.05) * this.bw, lerp(a[1], b[1], t), this.bw * 0.9];
      }
      const y0 = this.cyMid + this.R * this.ky * 1.16, z = Math.min(this.W * 0.23, (this.H - y0) * 0.54);
      return [this.W * (0.5 + (i - (n - 1) / 2) * 0.3), y0 + z * 0.5, z];
    }
    optAt(x, y) {
      const o = this.opts;
      if (!o || o.out || o.k < 0.6 || o.kind !== this.phase) return -1;
      let b = -1, bd = 1e9;
      o.list.forEach((_, i) => {
        const q = this.optSpot(i, o.list.length), d = Math.hypot(x - q[0], y - q[1]);
        if (d < Math.max(40, q[2] * 0.62) && d < bd) (bd = d), (b = i);
      });
      return b;
    }
    choose(i) {
      const o = this.opts, k = o.list[i], q = this.optSpot(i, o.list.length);
      o.sq[i].sv += 6;
      o.used = true;
      this.idle = 0;
      if (o.sel === i) return void A.sfx("tap2");
      o.sel = i;
      A.sfx("select");
      A.tone(260, { to: 520, dur: 0.12, vol: 0.18, type: "triangle" });
      if (o.kind === "dough") {
        this.setShape(k);
        this.ballGo = true; // 덩어리 그림을 걷어 모양이 바로 보이게
        for (let j = 0; j < NA; j++) this.rv[j] += 1.1;
        this.flour(this.cx, this.cy, 8);
        if (clip(SHAPE_N[k])) this.talk(SHAPE_N[k]);
      } else if (o.kind === "sauce") {
        this.sauceK = k;
        if (!this.coverN) this.skin.fillTint(k);
        this.spit(q[0], q[1] - q[2] * 0.15, rgb(k), 8);
        A.tone(320, { to: 130, dur: 0.14, vol: 0.2 });
        if (SAUCE_N[k] && clip(SAUCE_N[k])) this.talk(SAUCE_N[k]);
      } else {
        this.cheeseK = k;
        A.noise({ dur: 0.08, vol: 0.12, hp: 3000 });
      }
      this.dirty = true;
    }
    stepOpts(dt) {
      const o = this.opts;
      o.k += ((o.out ? 0 : 1) - o.k) * Math.min(1, dt * 7);
      if (o.out && o.k < 0.02) return void (this.opts = null);
      for (const q of o.sq) this.spring(q, dt, 260, 13);
      if (!o.out && !o.used && !this.finger && this.t > o.next) {
        o.next = this.t + 2.3; // 안 고른 것이 차례로 '나도 있어요' 하고 들썩
        const i = (o.sel + 1 + (o.hop++ % (o.list.length - 1))) % o.list.length;
        o.sq[i].sv += 5;
        A.tone(520, { to: 700, dur: 0.07, vol: 0.06, type: "triangle" });
      }
    }
    /** 작은 도마 위의 반죽 모양 (모양 고르기 단추) */
    chipSprite(k, z) {
      const w = Math.round(z * this.k), key = "chip:" + k + "|" + w;
      let c = SPR.get(key);
      if (c) return c;
      const pad = w * 0.12;
      c = mk(w + pad * 2, w * 0.8 + pad * 2);
      const x = c.getContext("2d"), r = w * 0.34, S = SHAPES[k];
      x.imageSmoothingQuality = "high";
      x.translate(c.width / 2, c.height / 2);
      x.scale(1, 0.78);
      x.globalAlpha = 0.55;
      x.drawImage(puff("50,20,5", 0.45), -w * 0.55, -w * 0.47, w * 1.16, w * 1.16);
      x.globalAlpha = 1;
      x.drawImage(IMG.board, -w / 2, -w / 2, w, w);
      const path = (dy) => {
        x.beginPath();
        for (let i = 0; i < NA; i++) x.lineTo(Math.cos((i / NA) * TAU) * S[i] * r, Math.sin((i / NA) * TAU) * S[i] * r + dy);
        x.closePath();
      };
      x.lineJoin = "round";
      x.fillStyle = x.strokeStyle = "#b98f58";
      x.lineWidth = r * 0.16;
      path(r * 0.13);
      x.fill();
      x.stroke();
      const g = x.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.05, 0, 0, r * 1.15);
      g.addColorStop(0, "#fffaf0");
      g.addColorStop(0.45, "#f6e4c0");
      g.addColorStop(1, "#dfbf8b");
      x.fillStyle = x.strokeStyle = g;
      path(0);
      x.fill();
      x.stroke();
      SPR.set(key, c);
      return c;
    }
    drawOpts(x) {
      const o = this.opts, n = o.list.length, k = this.k, t = this.t;
      o.list.forEach((key, i) => {
        const [X, Y, z] = this.optSpot(i, n), sel = i === o.sel, out = 1 - o.k, q = o.sq[i].sq;
        if (o.kind === "cheese" && sel) return; // 고른 치즈 통은 손에 든 도구가 그 자리에 서 있음
        x.save();
        x.translate(X + (this.tall ? 0 : -z * 2.4 * out), Y + (this.tall ? z * 3 * out : 0));
        if (sel) {
          const b = 0.7 + 0.3 * Math.sin(t * 5);
          x.globalAlpha *= 0.75 * b;
          x.drawImage(puff("255,244,170", 0.3), -z * 0.8, -z * 0.62, z * 1.6, z * 1.3);
          x.globalAlpha /= 0.75 * b;
          x.strokeStyle = "rgba(255,247,196," + (0.55 + 0.4 * b).toFixed(2) + ")"; // 고른 것: 밝은 테
          x.lineWidth = Math.max(3, z * 0.05);
          x.beginPath();
          x.ellipse(0, z * 0.02, z * 0.57, z * 0.46, 0, 0, TAU);
          x.stroke();
        }
        x.translate(0, z * 0.36);
        x.scale((1 + q * 0.6) * (sel && o.kind === "dough" ? 1.1 : 1), (1 - q * 0.6) * (sel && o.kind === "dough" ? 1.1 : 1));
        x.translate(0, -z * 0.36);
        if (o.kind === "dough") {
          const c = this.chipSprite(key, z);
          x.drawImage(c, -c.width / k / 2, -c.height / k / 2, c.width / k, c.height / k);
        } else if (o.kind === "sauce") {
          const c = spr(tinted("bowl-sauce", key), z * k), h = (z * c.height) / c.width;
          x.globalAlpha *= 0.5;
          x.drawImage(puff("60,22,5", 0.4), -z * 0.5, z * 0.05, z * 1.12, h * 0.75);
          x.globalAlpha /= 0.5;
          x.drawImage(c, -z / 2, -h / 2, z, h);
        } else {
          const w = z * 0.62, c = spr(tinted("shaker", key), w * k), h = (w * c.height) / c.width;
          x.globalAlpha *= 0.42;
          x.drawImage(puff("60,22,5", 0.2), -w * 0.5, h * 0.36, w, h * 0.22);
          x.globalAlpha /= 0.42;
          x.drawImage(c, -w / 2, -h / 2, w, h);
        }
        x.restore();
      });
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
      // 이번 판에 고를 수 있는 것 셋씩. 첫 판은 늘 보던 동그란 토마토 피자가 기본, 그 뒤로는 기본이 가끔 바뀜
      const first = this.round === 1, base = (L) => (first || Math.random() < 0.4 ? L[0] : U.pick(L.slice(1)));
      this.shapes = ["circle", ...U.sample(Object.keys(SHAPES).filter((k) => k !== "circle"), 2)];
      this.sauces = ["tomato", ...U.sample(Object.keys(SAUCES).filter((k) => k !== "tomato"), 2)];
      this.setShape(base(this.shapes));
      this.sauceK = base(this.sauces);
      this.cheeseK = first || Math.random() < 0.6 ? "mozz" : "cheddar";
      this.chedN = this.cheeseN = this.swap = 0;
      this.opts = null;
      this.ballGo = false;
      this.more.classList.remove("on");
      loadArt(this.sauces.flatMap((k) => ["bowl-sauce-" + k, "ladle-" + k]).concat("shaker-cheddar").filter((q) => MORE.has(q))); // 주문한 그림이 있으면 색 바꾼 것 대신
      // 소스 그릇·국자·치즈 통의 색은 손님이 들어오는 동안 하나씩 미리 만들어 둠 (소스 단계를 시작할 때 한꺼번에 만들면 느린 기기에서 멈칫)
      const warm = this.round;
      this.sauces.flatMap((k) => [["bowl-sauce", k], ["ladle", k]]).concat([["shaker", "cheddar"]]).forEach((q, i) =>
        this.ctx.after(600 + i * 220, () => {
          if (warm !== this.round || this.dead) return;
          const n = tinted(q[0], q[1]); // 화면에 놓일 크기의 그림까지
          if (q[0] !== "shaker") spr(n, (q[0] === "ladle" ? 0.98 * this.R : this.optSpot(0, 3)[2]) * this.k);
        })
      );
      for (let i = 0; i < NA; i++) (this.rT[i] = 0.47 + 0.015 * Math.sin((i / NA) * TAU * 2 + p) + 0.01 * Math.sin((i / NA) * TAU * 3 + p * 2)), (sk.rad[i] = this.rT[i] * this.shf(i));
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
      // 재료 6가지: 눈·입이 될 것을 꼭 넣어 얼굴을 만들 수 있게. 나머지는 다음 그릇 묶음으로 (🔄 로 넘겨 봄)
      const all = Object.keys(TOPS).filter((k) => !TOPS[k].more || MORE.has("t-" + k)), has = (L) => L.filter((k) => all.includes(k));
      const eyes = U.sample(has(ROUND), 2), mouths = U.sample(has(LONG), 2), rest = U.shuffle(all.filter((k) => !eyes.includes(k) && !mouths.includes(k)));
      this.pages = [U.shuffle([...eyes, ...mouths, ...rest.splice(0, 2)])];
      while (rest.length) {
        const pg = rest.splice(0, 6);
        if (pg.length < 6) pg.push(...U.sample(all.filter((k) => !pg.includes(k)), 6 - pg.length));
        this.pages.push(pg);
      }
      this.page = 0;
      this.setKinds(this.pages[0]);
      const can = this.kinds.filter((k) => clip(TOPS[k].n)); // 이름 음성이 있는 재료만 주문
      this.order = this.round > 1 && can.length && Math.random() < 0.45 ? { k: U.pick(can), done: false } : null;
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
    /** 그릇 6개에 담을 재료. 그림은 그때 불러옴 (오기 전에는 그릇이 안 나옴) */
    setKinds(kinds) {
      this.kinds = kinds;
      this.bowls = kinds.map((k) => ({ k, sq: 0, sv: 0, seed: U.rand(1000) }));
      return loadArt(kinds.map((k) => "t-" + k));
    }
    /** 다른 재료 그릇으로 바꾸기: 그릇이 물러났다가 새 그릇이 들어옴 */
    nextPage() {
      if (this.phase !== "tops" || this.swap) return;
      this.swap = 1;
      this.idle = 0;
      A.sfx("whoosh");
      this.ctx.after(250, () => {
        if (this.phase !== "tops") return void (this.swap = 0);
        const me = this.round;
        this.page = (this.page + 1) % this.pages.length;
        const pg = this.pages[this.page].slice(), od = this.order;
        if (od && !od.done && !pg.includes(od.k)) pg[U.rand(6)] = od.k; // 주문받은 재료는 늘 보이게
        this.setKinds(pg).then(() => me === this.round && ((this.swap = 0), A.sfx("pop")));
      });
    }
    /** 도구 물러나기 + 고르던 것 치우기 */
    toolOff() {
      const T = this.tool;
      if (this.opts) this.opts.out = true;
      if (!T) return;
      T.leave = true;
      T.vx = (!this.tall && T.x < this.W / 2 ? -1 : 1) * this.W * 1.6;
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
    /** 도구 자리 [x, y, 쉴 때 크기]: 국자·치즈 통은 고른 그릇 자리, 밀대는 오른쪽 아래(세로 화면은 맨 아래) 빈 탁자 */
    toolHome(k) {
      const t = this.tall, o = this.opts;
      if (o && !o.out && ((k === "ladle" && o.kind === "sauce") || (k === "shaker" && o.kind === "cheese"))) {
        const [x, y, z] = this.optSpot(o.sel, o.list.length);
        return k === "ladle" ? [x, y - z * 0.103, z / (this.R * 0.86)] : [x, y, (z * 0.62) / (this.R * 0.5)];
      }
      if (k === "pin" && t) return [this.W * 0.5, Math.max(this.H * 0.9, this.H - this.R * 0.22), 1];
      return [t ? this.W * 0.64 : Math.min(this.W - this.R * 0.5, this.cx + this.R * 1.66), t ? this.H * 0.9 : this.H * 0.72, 1];
    }
    takeTool(k) {
      const h = this.toolHome(k);
      this.tool = { k, hx: h[0], hy: h[1], sc: h[2], x: !this.tall && h[0] < this.W / 2 ? -this.W * 0.4 : this.W * 1.4, y: this.H * 0.7, rot: 0, roll: 0, sh: 0, held: false };
    }

    /* ---------- ① 반죽 ---------- */
    toDough() {
      this.setPhase("dough");
      this.setOpts("dough", this.shapes, this.shapes.indexOf(this.shapeK));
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
        const a = (i / 24) * TAU, r = radAt(this.sh, a), [x, y] = this.toS(Math.cos(a) * r, Math.sin(a) * r);
        this.part({ x, y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 - 20, g: 30, life: 0.7, col: "255,250,238", s: this.R * 0.18, fade: true, gro: 1.3 });
      }
      this.cheer("wow");
      this.toolOff();
      this.ctx.after(900, () => this.toSauce());
    }

    /* ---------- ② 소스 ---------- */
    toSauce() {
      this.setPhase("sauce");
      this.cover.fill(0);
      this.coverN = 0;
      this.skin.rad.set(this.sh);
      this.skin.fillTint(this.sauceK);
      this.setOpts("sauce", this.sauces, this.sauces.indexOf(this.sauceK));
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
      this.skin.sauce(q[0] + (x - q[0]) * k, q[1] + (y - q[1]) * k, q[0], q[1], 0.17, this.sauceK);
      this.dirty = true;
      this.sauceCheck(this.mark(q[0], q[1], 0.19, 1));
    }
    spread(x0, y0, x1, y1) {
      const a = this.toQ(...this.toP(x0, y0), true), b = this.toQ(...this.toP(x1, y1), true), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.hypot(b[0], b[1]) > 1.05) return;
      this.skin.sauce(a[0], a[1], b[0], b[1], 0.17, this.sauceK);
      this.skin.touch = [b[0], b[1], 0.5];
      this.dirty = true;
      const n = Math.ceil(d / 0.12) || 1, c0 = this.coverN;
      let c = 0;
      for (let i = 1; i <= n; i++) c = this.mark(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), 0.19, 1);
      this.rubAmt = Math.min(1, this.rubAmt + d * 1.7);
      if (Math.random() < d * 1.2) this.spit(x1, y1, this.sauceK === "tomato" ? "214,48,20" : rgb(this.sauceK), 1);
      this.sauceCheck(c);
      if (this.coverN === c0) this.ooze(b[0], b[1], d);
    }
    sauceCheck(c) {
      if (c > 0.86 && this.phase === "sauce") {
        this.setPhase("sauceEnd");
        this.fill = 1; // 남은 틈은 저절로 스르르 퍼짐
        A.sfx("sparkle");
        this.cheer("yum");
        this.toolOff();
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
      this.setOpts("cheese", ["mozz", "cheddar"], this.cheeseK === "cheddar" ? 1 : 0);
      this.takeTool("shaker");
      this.guide("치즈를 솔솔 뿌려요!");
    }
    sprinkle(x, y, n) {
      for (let i = 0; i < n && this.falls.length < 90; i++) {
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * this.R * 0.27, c = Math.cos(a) * r;
        let g = [x + c, y + Math.sin(a) * r * this.ky + this.R * 0.1];
        const pp = this.toP(g[0], g[1]), far = Math.hypot(pp[0], pp[1]);
        let p = this.toQ(pp[0], pp[1]);
        if (Math.hypot(p[0], p[1]) > 0.84 && far < 0.98 && this.sh !== SHAPES.circle) {
          // 모양 반죽: 도마 위 빈 데로 떨어질 것은 가까운 반죽 가장자리로
          const k = U.randf(0.6, 0.82) / Math.hypot(p[0], p[1]);
          p = [p[0] * k, p[1] * k];
          g = this.toS(...this.fromQ(p[0], p[1]));
        }
        if (Math.hypot(p[0], p[1]) < 0.86 && this.cover[clamp(Math.floor((p[1] + 1) * 10), 0, 19) * 20 + clamp(Math.floor((p[0] + 1) * 10), 0, 19)] >= 3) {
          const q = this.gap(p[0], p[1], 3); // 이미 수북한 자리면 옆의 빈 곳으로 흩어짐
          if (q) g = this.toS(...this.fromQ(q[0] + U.randf(-0.08, 0.08), q[1] + U.randf(-0.08, 0.08)));
        }
        this.falls.push({ x: x + c * 0.4, y: y - this.R * 0.16, gx: g[0], gy: g[1], z: 1, v: 0, rot: Math.random() * TAU, vr: U.randf(-9, 9), i: U.rand(6), ched: this.cheeseK === "cheddar" });
      }
    }
    land(f) {
      const p = this.toQ(...this.toP(f.gx, f.gy));
      if (Math.hypot(p[0], p[1]) > 0.86) {
        if (this.crumbs.length < 60 && f.gy > this.line) this.crumbs.push(f); // 밖에 떨어진 것은 탁자에 남음
        return;
      }
      this.skin.cheese(p[0], p[1], f.rot, f.i, 0.13 + Math.random() * 0.03, f.ched);
      this.cheeseN++;
      if (f.ched) this.chedN++;
      this.skin.ched = this.chedN / this.cheeseN; // 두 가지를 다 뿌리면 섞인 치즈
      this.dirty = true;
      if (Math.random() < 0.35) A.tone(900 + Math.random() * 700, { to: 500, dur: 0.035, vol: 0.05 });
      if (this.mark(p[0], p[1], 0.17, 3) > 0.84 && this.phase === "cheese") {
        this.setPhase("cheeseEnd");
        A.sfx("sparkle");
        this.cheer("wow");
        this.toolOff();
        this.ctx.after(800, () => this.toTops());
      }
    }

    /* ---------- ④ 재료 ---------- */
    toTops() {
      this.setPhase("tops");
      this.tool = null;
      if (this.opts) this.opts.out = true;
      A.sfx("whoosh");
      if (this.pages.length > 1) {
        this.more.classList.toggle("l", this.main.seat === 1); // 손님의 주문 구름을 가리지 않는 쪽
        this.ctx.after(900, () => this.phase === "tops" && this.show(this.more));
      }
      if (this.order) this.main.hop(1);
      this.guide(this.order ? TOPS[this.order.k].n + " 많이 주세요!" : "맛있는 걸 올려 봐요!");
    }
    addTop(k, x, y) {
      const p = this.toP(x, y), L = Math.hypot(p[0], p[1]), r = radAt(this.sh, Math.atan2(p[1], p[0])), m = Math.max(0.08, Math.min(0.84 * r, 1.03 * r - TOPS[k].s * 0.5)); // 모양 반죽은 그 가장자리 안으로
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
      this.more.classList.remove("on");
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
    /** 거품(그림 좌표)의 화면 자리 */
    bubS(b) {
      return this.bakeS(...this.fromQ(b.x, b.y));
    }
    popBub(b, byHand) {
      const [x, y] = this.bubS(b), bp = this.fromQ(b.x, b.y);
      b.dead = true;
      A.tone(360 + Math.random() * 260, { to: 1100, dur: 0.09, vol: byHand ? 0.26 : 0.08 });
      this.spit(x, y, "255,222,130", byHand ? 9 : 3);
      if (!byHand) return;
      this.bakeT += 0.055;
      this.steam(x, y, 2);
      this.boardV += 1.2;
      for (const t of this.tops) if (Math.hypot(t.x - bp[0], t.y - bp[1]) < 0.35) t.sv += 4;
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
        } else if (this.shapeK !== "circle" && clip("피자다!")) this.talk("우와! " + SHAPE_N[this.shapeK] + " 피자다!", true);
        else this.talk("우와!");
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
        this.put(x, s, cx + t.x * R, cy + t.y * R, t.rot, 1 + (TOPS[t.k].puff || 0), 1);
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
      this.toolOff();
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
          const lim = radAt(this.sh, s.mid + (side * Math.PI) / 6) * 0.76; // 모양 반죽: 자른 선이 짧은 쪽은 가닥도 그 안에서
          for (let k = 0; k < 6; k++) {
            const v = Math.min(lim, 0.14 + k * 0.11) + U.randf(-0.03, 0.03), u = side * v * 0.5, p = this.slicePt(s, side * (v * 0.6 + 0.045), v);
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
          if (i === N - 1) {
            s.state = "gone";
            if (this.sauceK !== "tomato" && this.sauceK !== "basil") a.smear = { c: rgb(this.sauceK), until: this.t + 8 }; // 입가에 소스가 묻음 (초록 바질은 얼굴에 묻으면 지저분해 보여 뺌)
          }
        });
      for (let i = 0; i < 5; i++) after(90 + N * 330 + i * 150, () => ((a.sv += i % 2 ? -2.4 : 2.4), A.noise({ dur: 0.05, vol: 0.12, bp: 700, q: 2 })));
      const sweet = SWEET_SAUCE[this.sauceK] || s.tops.some((k) => TOPS[k].sweet);
      this.talk(sweet && clip("달콤해요!") && Math.random() < 0.6 ? "달콤해요!" : U.pick(["냠냠냠!", "맛있다!", "정말 맛있어요!"]));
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
      const after = (ms, f) => this.ctx.after(ms, f), k0 = ks.length ? U.pick(ks) : "cheese", k = (TOPS[k0] && TOPS[k0].like) || k0, R = this.R;
      const boing = () => A.sfx("boing");
      a.set("yum", 1.6);
      switch (k) {
        case "pop":
        case "corn": // 옥수수가 팡팡 (별·쿠키도 제 모양으로)
          a.set("wow", 1.5);
          for (let i = 0; i < 9; i++)
            after(i * 110, () => {
              const [x, y] = a.mouth();
              this.part({ x, y, vx: U.randf(-170, 170), vy: U.randf(-420, -240), g: 900, life: 1.1, sp: "t-" + k0, s: R * 0.15, vr: 8 });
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
      if (ok === false) return void (KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."), this.talk("앗, 저장이 안 됐어요. 다시 눌러 볼까요?", true));
      KP.toast("🖼️ 내 작품에 저장했어요!");
      this.flyHome(img, from);
      A.sfx("sticker");
      if (me !== this.round) return;
      this.saved = true;
      this.cam.classList.remove("on");
      this.talk("찰칵! 내 작품에 저장했어요!", true);
      if (this.phase === "photo") {
        if (this.card) this.card.classList.add("gone");
        // "사진을 찰칵!" 이 끝나기 전에 찍으면 "찰칵! 내 작품에…" 가 뒤로 밀림 → 그 말이 끝난 뒤에 마무리 (다음 말에 잘리지 않게, 길어도 6초)
        const t0 = performance.now(), go = () => (performance.now() - t0 < 6000 && (this.talkNext || performance.now() < this.talkEnd) ? this.ctx.after(150, go) : this.finish());
        this.ctx.after(2300, go);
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
      this.onHostDown = () => (this.pressAt = performance.now());
      this.host.addEventListener("pointerdown", this.onHostDown, true);
      this.ctx.tap(this.go, (e) => this.meant(e, this.go) && this.toCarry());
      this.ctx.tap(this.cam, (e) => this.meant(e, this.cam) && this.save(this.cam));
      this.ctx.tap(this.more, (e) => this.meant(e, this.more) && this.nextPage());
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
      const p = this.phase, T = this.tool, [px, py] = this.toP(x, y), [qx, qy] = this.toQ(px, py, true), on = Math.hypot(px, py) < 1.1;
      if (on) this.boardV += 0.5;
      const onPin = p === "dough" && T && !T.leave && Math.abs(x - T.x) < this.R * 0.62 && Math.abs(y - T.y) < this.R * 0.2; // 밀대 몸통은 모양 단추보다 먼저 (세로 화면: 단추 줄 바로 아래)
      const oi = on || onPin ? -1 : this.optAt(x, y);
      if (oi >= 0) {
        this.choose(oi);
        if (T && !T.leave && p !== "dough") T.held = true; // 고른 그릇에서 바로 끌고 나올 수 있게
        return;
      }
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
        return this.ooze(qx, qy, 0.3);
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
          const s = this.bubS(q), d = Math.hypot(s[0] - x, s[1] - y);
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
      if (this.swap) return false; // 그릇을 바꾸는 중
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
          const s = this.bubS(b);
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
            const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.7, q = this.fromQ(Math.cos(a) * r, Math.sin(a) * r), d = Math.min(9, ...this.tops.map((t) => Math.hypot(t.x - q[0], t.y - q[1])));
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
      if (this.ball > 0 && (this.ballGo || !/^(enter|dough)$/.test(p))) this.ball = Math.max(0, this.ball - dt * 4); // 덩어리 그림이 남지 않게
      if (this.opts) this.stepOpts(dt);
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
        const q = this.toQ(...this.toP(f.x, f.y), true);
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
        // 가로: 오른쪽 그릇은 소스 때부터(왼쪽 줄은 고르는 자리), 세로: 재료 단계 뒤 아랫줄만 남음. 그릇을 바꾸는 동안은 모두 물러남
        const on = !this.swap && (p === "tops" || (this.tall ? !early && i > 2 : !early || (i > 2 && /^(sauce|cheese)/.test(p))));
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
        this.rv[i] += ((rT[i] * this.shf(i) - r[i]) * 190 - this.rv[i] * 13) * dt;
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
        T.x += (T.vx || this.W * 1.6) * dt;
        return;
      }
      const hm = this.toolHome(T.k);
      T.hx = hm[0];
      T.hy = hm[1];
      T.sc += ((T.held && f ? 1 : hm[2]) - T.sc) * Math.min(1, dt * 12);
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
        for (const c of this.crumbs) this.put(x, shred(c.i, R * 0.13, c.ched), c.gx, c.gy, c.rot, 1, this.ky);
        this.drawBowls(x);
        if (this.opts) this.drawOpts(x);
        x.restore();
      }
      this.drawPizza(x, z);
      if (this.tool) this.drawTool(x);
      for (const c of this.falls) {
        const u = clamp(c.z, 0, 1);
        this.put(x, shred(c.i, R * 0.13, c.ched), lerp(c.gx, c.x, u), lerp(c.gy, c.y, u), c.rot, 1 + u * 0.3, 1);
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
      if (a.smear && this.t < a.smear.until) {
        // 입가에 묻은 소스 (크림 수염, 초코 수염)
        const m = WHO[a.k].mouth, r = w * 0.13;
        x.globalAlpha = alpha * 0.9 * clamp((a.smear.until - this.t) / 1.5, 0, 1);
        x.drawImage(puff(a.smear.c, 0.6), (m[0] - 0.5) * w - r * 1.3, (m[1] - 1) * H - r * 0.45, r * 2.6, r * 1.25);
        x.globalAlpha = alpha;
      }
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
        const w = R * 1.04 * (this.skin.rad[0] / this.shf(0) / 0.47), s = spr("dough-ball", R * 1.1 * k), h = (w * s.height) / s.width / ky;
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
        const pf = 1 + (TOPS[o.k].puff || 0) * this.skin.bake; // 구우면 부푸는 재료
        let sx = (1 + o.sq * 0.7) * pf, sy = (1 - o.sq * 0.7) * pf, dy = 0;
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
        x.fillStyle = (this.skin.ched > 0.5 ? ["rgba(110,50,10,.28)", "#f3a53c", "#ffd590"] : ["rgba(110,50,10,.28)", "#f8cf68", "#fff0b4"])[pass];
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
      if (!IMG["t-" + b.k]) return null; // 그림이 아직 안 옴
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
        const s = this.bowlSprite(b);
        if (!s) return;
        const w = s.width / this.k, h = s.height / this.k, dx = this.tall ? 0 : (i < 3 ? -1 : 1) * this.bw * 2 * out, dy = this.tall ? this.bw * 2.4 * out : 0;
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
      const name = T.k === "ladle" ? tinted("ladle", this.sauceK) : T.k === "shaker" ? tinted("shaker", this.cheeseK) : T.k; // 국자·치즈 통은 고른 색으로
      const w = D[0] * R * (T.sc || 1), s = spr(name, D[0] * R * this.k), h = (w * s.height) / s.width, live = T.held || T.k === "cutter", bob = live ? 0 : Math.sin(this.t * 3) * 3;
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
      const o = this.opts;
      if (o && !o.out && !o.used && o.kind === p && n === 0 && this.round <= 4) {
        // 처음 몇 판: 고를 수 있는 것을 먼저 한 번 콕 가리킴 (안 눌러도 그다음부터는 하던 대로 시범)
        const q = this.optSpot((o.sel + 1) % o.list.length, o.list.length);
        P = [q[0], q[1] + Math.sin(u * TAU * 3) * 6];
      } else if (p === "dough") P = this.toS(Math.sin(u * TAU * 2) * 0.55, 0.1);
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
        if (b) P = this.bubS(b);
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
      // 아주 느릴 때(가운데값 50ms 넘음)는 90장(=5~10초)을 기다리지 않고 24장 만에 낮춤. 그 밖에는 예전과 같음
      if (F.length < 90 && !(F.length % 24 === 0 && this.t > 1.5 && this.q > 0.62 && [...F].sort((a, b) => a - b)[12] > 50)) return;
      const m = F.sort((a, b) => a - b)[F.length >> 1];
      F.length = 0;
      if (m > 24 && this.q > 0.62) {
        this.q *= 0.84;
        Q_KEEP = this.q;
        this.size();
      }
    }
    /** 그래픽이 끊기면 겉면 판만 새로 (모양·소스·치즈 자국은 그대로) */
    relight() {
      const o = this.skin, n = (this.skin = new PizzaSkin(o.out.width));
      n.mx.drawImage(o.mask, 0, 0);
      n.rx.drawImage(o.raw, 0, 0);
      n.rad.set(o.rad);
      n.kx.drawImage(o.tint, 0, 0);
      n.tintDirty = true;
      ["thick", "melt", "bake", "ched", "tinted", "shape"].forEach((k) => (n[k] = o[k]));
      this.dirty = true;
    }
    dispose() {
      this.dead = true;
      this.rub.stop();
      this.skin.dispose();
      this.host.removeEventListener("pointerdown", this.onHostDown, true); // 나갔다 들어올 때마다 쌓이지 않게
      this.host.querySelectorAll(".pzFlash,.pzCard").forEach((e) => e.remove());
      [this.bg, this.glow, this.cv, this.go, this.cam, this.more].forEach((e) => e.remove());
      this.cv.width = this.cv.height = 1;
      this.parts.length = 0;
    }
  }

  let Q_KEEP = 1; // 이번에 앱을 켠 동안 낮춰 둔 화질 (앱을 다시 켜면 처음부터)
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
        .pzBox{flex:1;min-height:0;position:relative;overflow:hidden;overflow:clip;border-radius:inherit;background:#b9743c;touch-action:none;user-select:none;-webkit-user-select:none;container-type:size}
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
        .pzMore{position:absolute;right:12px;top:12px;width:min(76px,25cqh,19cqw);height:min(76px,25cqh,19cqw);padding:0;border:0;border-radius:34%;background:linear-gradient(#fffaf0,#ffe3b8);box-shadow:0 6px 0 #c98d4f,0 10px 16px rgba(80,30,0,.3);font-size:min(42px,14cqh,10.5cqw);display:grid;place-items:center;transform:scale(0);pointer-events:none;transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
        .pzMore.l{right:auto;left:12px}
        .pzMore.on{transform:none;pointer-events:auto}
        .pzMore.on>*{animation:pzRing 1.6s ease-in-out infinite}
        .pzMore.on:active{transform:translateY(5px);box-shadow:0 1px 0 #c98d4f}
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
      // 주문한 그림 가운데 와 있는 것의 이름 (없으면 빈 목록 → 그 재료는 안 나옴)
      const more = fetch(DIR + "more.svg")
        .then((r) => (r.ok ? r.text() : ""))
        .then((t) => {
          const m = /<desc>([^<]*)<\/desc>/.exec(t);
          MORE = new Set(m ? m[1].trim().split(/\s+/).filter(Boolean) : []);
        })
        .catch(() => {});
      await Promise.all([loadArt(NAMES.concat("bg-l", ctx.box.clientHeight > ctx.box.clientWidth * 1.05 ? "bg-p" : [])), KP.loadE(["👆"]), Promise.race([more, ctx.wait(1500)])]);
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
