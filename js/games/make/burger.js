/* 햄버거 가게 — 동물 손님에게 햄버거를 처음부터 손으로 만들어 줘요 (2026-12-25)
   손님·주문 그림 → ① 고기 굽기(지글지글, 톡=뒤집기, 위로 쓸면 높이 휙, 오래 두면 살짝 탐) →
   ② 쌓기(통을 톡=날아가 얹힘 / 끌어다 놓은 자리에 삐뚤게, 치즈는 고기 위에서 녹음, 소스 병은 짜는 대로 선) →
   ③ 줄에 매달린 윗빵 톡 → ④ 꾹꾹 눌러 납작(소스 삐죽) → 높으면 '탑 버거' 깃발 →
   ⑤ 입에 쏙(한 입씩 베어 문 자국, 재료마다 다른 반응) · 감자튀김·주스 → 배불러요 → 📸 내 작품(kind "burger")
   - 틀림·시간 제한 없음(noLevel). 주문은 그림으로만, 안 따라도 맛있게 먹음. 손 놓고 있어도 굽기·먹기는 느리게 나아감
   - 피자(위에서 본 판)와 달리 옆에서 본 '층'. 층 그림은 폭 400, 윗면 타원 비율 E, 표 LAY 의 폭·두께·늘어짐과 맞아야 함
   - 그림 규격·주문: tools/out/newgames4/burger/order (assets/burger). 지금 그림은 코드로 구운 임시 그림(temp-art.js) */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/burger/";
  const TAU = Math.PI * 2, E = 0.24;
  const clamp = U.clamp, lerp = U.lerp;
  const ease = (t) => t * t * (3 - 2 * t);
  /** 둥근 네모 길 (옛 사파리에는 roundRect 가 없음) */
  const rr = (x, X, Y, w, h, r) => {
    x.beginPath();
    x.moveTo(X + r, Y);
    x.arcTo(X + w, Y, X + w, Y + h, r);
    x.arcTo(X + w, Y + h, X, Y + h, r);
    x.arcTo(X, Y + h, X, Y, r);
    x.arcTo(X, Y, X + w, Y, r);
    x.closePath();
  };

  /* 층: w 빵 폭 대비 폭, th 두께(쌓이는 높이), hang 아래로 늘어진 길이, soft 눌릴 때 납작해지는 정도 */
  const LAY = {
    "bun-b": { w: 1, th: 0.16, hang: 0, soft: 0.8 },
    "bun-t": { w: 1, th: 0.3, hang: 0, soft: 0.7 },
    patty: { w: 0.94, th: 0.13, hang: 0, soft: 0.2 },
    cheese: { w: 1, th: 0.035, hang: 0.09, soft: 0.5 },
    "cheese-melt": { w: 1, th: 0.035, hang: 0.2, soft: 0.5 },
    lettuce: { w: 1.08, th: 0.05, hang: 0.05, soft: 1 },
    tomato: { w: 0.86, th: 0.06, hang: 0, soft: 0.5 },
    onion: { w: 0.84, th: 0.05, hang: 0, soft: 0.3 },
    pickle: { w: 0.84, th: 0.04, hang: 0, soft: 0.2 },
    egg: { w: 0.98, th: 0.07, hang: 0.03, soft: 0.8 },
    bacon: { w: 1.1, th: 0.05, hang: 0.04, soft: 0.4 },
    mushroom: { w: 0.84, th: 0.07, hang: 0, soft: 0.5 },
    shrimp: { w: 0.88, th: 0.1, hang: 0, soft: 0.4 },
    pepper: { w: 0.8, th: 0.045, hang: 0, soft: 0.2 },
  };
  const FOODS = ["cheese", "lettuce", "tomato", "onion", "pickle", "egg", "bacon", "mushroom", "shrimp", "pepper"];
  const SAUCE = { ketchup: [216, 50, 28], mustard: [242, 190, 40], mayo: [255, 245, 218] };
  const HOT = { patty: 1, egg: 1, bacon: 1 }; // 이 위에 올린 치즈는 녹음
  const MAXL = 15; // 아랫빵·고기까지 합친 층 수 — 넘으면 윗빵이 저절로 덮임
  const POSES = ["wait", "open", "chew", "wow", "yum", "full"];
  const CUTOFF = { wow: 1, yum: 1, full: 1 };
  /* 손님: f 그림 폴더(피자·아이스크림 가게 손님을 다시 씀), k 키 비율, mouth·eyes([x,y,반지름]) = 그림 안 자리 */
  const WHO = {
    lion: { f: "pizza/lion", k: 1, mouth: [0.54, 0.6], lid: "#f0b843", eyes: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]] },
    elephant: { f: "pizza/elephant", k: 0.83, mouth: [0.55, 0.57], lid: "#84b0c5", eyes: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]] },
    rabbit: { f: "pizza/rabbit", k: 1, mouth: [0.55, 0.59], lid: "#f5d2ae", eyes: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]] },
    bear: { f: "icecream/bear", k: 1, mouth: [0.5, 0.6], lid: "#b3734f", eyes: [[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]] },
    dog: { f: "icecream/dog", k: 0.85, mouth: [0.52, 0.53], lid: "#f0ab5e", eyes: [[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]] },
  };
  const BG = { l: { img: "bg-l", w: 1024, h: 688, edge: 0.345 }, p: { img: "bg-p", w: 688, h: 1024, edge: 0.322 } };
  const NAMES = ["bun-b", "bun-t", "patty-raw", "patty-done", "patty-burnt", "cheese-melt", "griddle", "plate", "spatula", "fries", "drink", "flag"]
    .concat(FOODS, FOODS.map((k) => "i-" + k), Object.keys(SAUCE).map((k) => "b-" + k));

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
            const im = new Image(), w = WHO[n.split("-")[0]];
            im.onload = () => ((box[n] = im), res());
            im.onerror = () => ((box[n] = stand(n)), res()); // 그림이 없어도 놀이는 멈추지 않게
            im.src = w && POSES.includes(n.split("-")[1]) ? "assets/" + w.f + n.slice(n.indexOf("-")) + ".webp" : DIR + n + ".webp";
          })
      )
    );
  }
  /** 대신 그림 (파일을 못 읽었을 때만): 둥근 덩어리 */
  function stand(n) {
    const c = mk(256, n.startsWith("bg-") ? 256 : 160), x = c.getContext("2d");
    x.fillStyle = n.startsWith("bg-") ? "#c58a55" : "#d9a066";
    x.beginPath();
    x.ellipse(128, c.height / 2, 122, c.height / 2 - 6, 0, 0, TAU);
    x.fill();
    return c;
  }
  /** 쓸 크기에 가깝게 미리 줄여 둔 그림 (24px 단위로 올림 — 크기가 조금씩 바뀌어도 새로 만들지 않게) */
  function spr(n, w) {
    const im = IMG[n];
    if (!im) return mk(1);
    const q = Math.min(iw(im), Math.max(24, Math.ceil(w / 24) * 24)), key = n + "|" + q;
    let c = SPR.get(key);
    if (c) return c;
    c = mk(q, (q * ih(im)) / iw(im));
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(im, 0, 0, c.width, c.height);
    if (SPR.size > 220) SPR.clear();
    SPR.set(key, c);
    return c;
  }
  /* 미리 구운 그림(그늘 + 그림을 화면 픽셀 크기 그대로 한 장으로): 늘이지 않고 픽셀에 맞춰 찍으면 훨씬 가벼움.
     가만히 있는 통·층에만 씀 (2026-12-25, 태블릿 15층 느려짐) */
  const BK = new Map();
  function baked(key, k, x0, y0, x1, y1, fn) {
    let b = BK.get(key);
    if (b) return b;
    if (BK.size > 90) BK.clear();
    const c = mk(Math.ceil((x1 - x0) * k) + 2, Math.ceil((y1 - y0) * k) + 2), g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.setTransform(k, 0, 0, k, 1 - x0 * k, 1 - y0 * k);
    fn(g);
    b = { c, x0, y0 };
    BK.set(key, b);
    return b;
  }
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

  /* ================= 이어지는 소리 (지글지글·소스 짜기) ================= */
  const RUB = { sizzle: [5200, 0.7, 0.2], squirt: [900, 3, 0.35] }; // 가운데 주파수, Q, 크기
  class Rub {
    constructor() {
      this.on = null;
    }
    set(kind, amt) {
      const c = A.ctx();
      if (!c || c.state !== "running") return;
      if (!this.on || this.on.kind !== kind) {
        if (amt <= 0) return this.stop();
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
      this.on.g.gain.setTargetAtTime(clamp(amt, 0, 1) * RUB[kind][2], c.currentTime, 0.05);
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
  const ACTIVE = ["grill", "stack", "press", "eat"]; // 아이가 손으로 하는 단계
  class Shop {
    constructor(ctx, host) {
      this.ctx = ctx;
      this.host = host;
      this.bg = U.el("div", "bgrBg");
      this.cv = U.el("canvas", "bgrCv");
      this.cam = U.btn(KP.ui("camera", "📸"), "bgrCam");
      this.cam.setAttribute("aria-label", "사진 찍기");
      host.append(this.bg, this.cv, this.cam);
      this.x = this.cv.getContext("2d");
      this.parts = [];
      this.an = [];
      this.layers = [];
      this.patties = [];
      this.trays = [];
      this.flyers = [];
      this.rub = new Rub();
      this.q = 1;
      this.t = 0;
      this.s = 1; // 탑이 높아지면 물러나 보는 배율
      this.shake = 0;
      this.phase = "";
      this.finger = null;
      this.talkEnd = 0;
      this.round = 0;
      this.frames = [];
      this.size();
      this.bind();
    }

    /* ---------- 화면 배치 (태블릿 가로 / 폰 가로 / 세로) ---------- */
    size() {
      const W = (this.W = Math.max(200, this.host.clientWidth)), H = (this.H = Math.max(160, this.host.clientHeight));
      this.k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.5e6 / (W * H))) * this.q;
      this.cv.width = Math.round(W * this.k);
      this.cv.height = Math.round(H * this.k);
      BK.clear();
      const tall = (this.tall = H > W * 1.05), B = tall ? BG.p : BG.l, cx = (this.cx = W / 2);
      let line;
      this.slots = [];
      if (tall) {
        line = H * 0.27;
        this.base = H * 0.63;
        this.BW = Math.min(W * 0.5, H * 0.23);
        this.bunY = H * 0.085;
        const y0 = this.base + this.BW * 0.27, hh = H - y0;
        this.sw = Math.min(W / 4.1, hh / 2.05);
        for (let i = 0; i < 8; i++) this.slots.push([W * (0.125 + 0.25 * (i % 4)), y0 + hh * (i < 4 ? 0.27 : 0.75)]);
        const gw = Math.min(W * 0.9, (H - line) * 0.8);
        this.G = { x: cx, y: line + (H - line) * 0.36, w: gw, raw: [W * 0.27, line + (H - line) * 0.36 + gw * 0.56], rest: [W * 0.8, line + (H - line) * 0.36 + gw * 0.62] };
        this.sideAt = [[W * 0.2, this.base + this.BW * 0.95], [W * 0.8, this.base + this.BW * 0.95]];
      } else {
        line = H * 0.36;
        this.base = H * 0.86;
        this.BW = Math.min(W * 0.27, H * 0.42);
        this.bunY = H * 0.11;
        const room = cx - this.BW * 0.74;
        this.sw = Math.min(room / 2.05, (H - line) * 0.46, 200);
        for (let i = 0; i < 8; i++) {
          const c = i % 2, r = (i >> 1) % 2, x = room / 2 + (c - 0.5) * this.sw * 1.02 + (r ? this.sw * 0.06 : -this.sw * 0.04);
          this.slots.push([i < 4 ? x : W - x, line + (H - line) * (r ? 0.76 : 0.3)]);
        }
        const gw = Math.min(W * 0.58, (H - line) * 1.45), gy = line + (H - line) * 0.44;
        this.G = { x: cx, y: gy, w: gw, raw: [Math.max(gw * 0.16, cx - gw * 0.7), gy + gw * 0.14], rest: [Math.min(W - gw * 0.08, cx + gw * 0.66), gy + gw * 0.12] };
        this.sideAt = [[cx - this.BW * 1.2, this.base - this.BW * 0.02], [cx + this.BW * 1.2, this.base - this.BW * 0.02]];
      }
      // 배경: 꽉 채우되 탁자 끝선이 line 에 오게
      const s = Math.max(W / B.w, line / (B.edge * B.h), (H - line) / ((1 - B.edge) * B.h));
      const bx = (W - B.w * s) / 2, by = clamp(line - B.edge * B.h * s, H - B.h * s, 0);
      this.line = by + B.edge * B.h * s;
      Object.assign(this.bg.style, { width: B.w * s + "px", height: B.h * s + "px", backgroundImage: "url(" + DIR + B.img + ".webp)", transform: "translate(" + bx.toFixed(1) + "px," + by.toFixed(1) + "px)" });
      this.ah = tall ? Math.min(W * 0.37, this.line * 0.72) : Math.min(this.line * 1.02, W * 0.24);
      const ax = tall ? W * 0.2 : Math.max(this.ah * 0.5, W * 0.17);
      this.seats = [[ax, this.line + this.ah * 0.1], [W - ax, this.line + this.ah * 0.1]];
      this.an.forEach((a) => ([a.x, a.y] = this.seats[a.seat]));
    }

    /* ---------- 말 (서로 자르지 않게: 말하는 중이면 덜 중요한 말은 건너뛰고, 안내는 뒤에 이어 말함) ---------- */
    talk(text, must) {
      const now = performance.now();
      // 말하는 중: 어림한 끝 시간 전이거나 아직 소리가 나는 중(끝 소식이 소리보다 먼저 오기도 함). talkEnd = 0 은 '지금 바로'(아이가 막 한 일의 반응)
      const on = this.talkEnd !== 0 && (now < this.talkEnd || (KP.voice.busy() && now - (this.talkAt || 0) < 6000));
      if (text === this.talkNext && !on) this.talkTok++;
      if (on) {
        if (!must) return;
        const tok = (this.talkTok = (this.talkTok || 0) + 1), ph = this.phase;
        this.talkNext = text;
        this.ctx.after(Math.max(120, this.talkEnd - now + 60), () => tok === this.talkTok && ph === this.phase && !this.dead && this.talk(text, true));
        return;
      }
      this.talkNext = null;
      this.talkAt = now;
      const end = (this.talkEnd = now + 900 + text.length * 170);
      KP.voice.say(text).then(() => {
        if (this.talkEnd === end) this.talkEnd = performance.now() + 80;
      });
    }
    /* 앞 말이 끝난 뒤에(적어도 ms 뒤) 다음 장면 — 시간만 기다리면 느린 기기에서 앞 말이 잘림 */
    afterTalk(ms, fn) {
      let n = 0;
      const w = () => ((performance.now() < this.talkEnd || KP.voice.busy()) && n++ < 28 ? this.later(120, w) : fn());
      this.later(ms, w);
    }
    guide(text) {
      this.ctx.instr = this.guideT = text;
      this.idle = 0;
      this.talk(text, true);
    }
    /** 이 판이 살아 있을 때만 실행되는 타이머 */
    later(ms, fn) {
      const r = this.round;
      return this.ctx.after(ms, () => !this.dead && r === this.round && fn());
    }
    setPhase(p) {
      this.phase = p;
      this.idle = this.noGain = this.lull = 0;
      this.phaseAt = this.t;
      this.touched = false;
    }

    /* ---------- 새 판 ---------- */
    fresh() {
      this.round++;
      this.layers = [];
      this.flyers = [];
      this.parts.length = 0;
      this.held = this.auto = this.bk = this.snap = this.flag = this.guideT = this.star = this.crumbs = null;
      this.B = this.pressT = null;
      this.sauced = this.sqAt = this.sway = this.swayV = this.press = this.pressN = this.gK = this.pK = this.trayK = this.sideK = this.placed = this.bites = this.eatL = this.eatR = 0;
      this.s = 1;
      this.saved = this.saidFlip = this.saidBun = this.saidSauce = this.saidTall = false;
      this.bun = { state: "hidden", y: -this.H, ang: 0, av: 0, x: 0, hx: 0 };
      this.cam.classList.remove("on");
      const ks = U.shuffle(Object.keys(WHO));
      if (this.lastMain === ks[0]) ks.push(ks.shift());
      this.lastMain = ks[0];
      const side = U.rand(2);
      this.main = this.animal(ks[0], side);
      this.pal = this.animal(ks[1], 1 - side);
      this.an = [this.main, this.pal];
      this.bun.side = side ? -1 : 1; // 옆 친구(pal) 쪽
      // 통 8개: 치즈 + 소스 둘 + 나머지 다섯 (매운 고추는 가끔만)
      const rest = U.shuffle(FOODS.filter((k) => k !== "cheese" && (k !== "pepper" || this.round % 3 === 2 || Math.random() < 0.25))).slice(0, 5);
      const sc = U.shuffle(Object.keys(SAUCE)).slice(0, 2);
      const foods = U.shuffle(["cheese", ...rest]);
      // 소스 병은 안쪽(햄버거 가까이) 자리에
      const seq = this.tall ? [0, 1, 2, 4, 5, 6] : [0, 2, 4, 6, 1, 5], scAt = this.tall ? [3, 7] : [3, 7];
      this.trays = new Array(8);
      seq.forEach((i, n) => (this.trays[i] = { k: foods[n], sq: 0, sv: 0 }));
      scAt.forEach((i, n) => (this.trays[i] = { k: sc[n], sauce: true, sq: 0, sv: 0 }));
      this.order = { ks: U.sample(foods.filter((k) => k !== "pepper"), this.round > 2 ? 3 : 2), done: {}, all: false, pop: 0 };
      const n = this.round > 1 && Math.random() < 0.45 ? 2 : 1;
      this.patties = [];
      for (let i = 0; i < n; i++) this.patties.push({ i, n, state: "raw", a: 0, b: 0, up: "a", z: 0, vz: 0, ang: 0, turns: 1, sq: 0, sv: 0, fly: 0, press: false });
      this.fries = 3;
      this.fx = null;
      this.talkEnd = 0;
      this.setPhase("enter");
      this.main.inAt = this.t + 0.15;
      this.pal.inAt = this.t + 0.9;
      this.talk(this.round === 1 ? "손님이 왔어요!" : "배고파요!");
      this.later(1500, () => {
        this.main.hop(1);
        this.order.show = true;
        A.sfx("pop");
        this.talk("햄버거 주세요!", true);
      });
      this.later(2500, () => this.toGrill());
    }
    animal(k, seat) {
      const s = this, w = WHO[k];
      const a = {
        k, seat, x: this.seats[seat][0], y: this.seats[seat][1], pose: "wait", poseT: 0, inAt: 1e9, in: 0, jy: 0, jv: 0, sq: 0, sv: 0, lean: 0, rot: 0, fat: 0, fatT: 0,
        blink: 1 + Math.random() * 3, bl: 0, busy: false, ox: 0, oy: 0, scale: 1, ph: Math.random() * 6, up: 0,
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
    cheer(pose, d = 1.2) {
      this.an.forEach((a, i) => !a.busy && (a.set(pose, d), this.later(i * 130, () => a.hop(1.2))));
    }

    /* ---------- ① 고기 굽기 ---------- */
    toGrill() {
      this.setPhase("grill");
      A.sfx("whoosh");
      this.guide("고기를 지글지글 구워요!");
    }
    /** 철판 위 고기 자리 */
    spot(p) {
      const G = this.G, d = p.n > 1 ? (p.i ? 0.2 : -0.2) : 0;
      return [G.x + d * G.w, G.y + (p.n > 1 ? (p.i ? 0.02 : -0.02) : 0) * G.w];
    }
    get PW() {
      return this.G.w * (this.patties.length > 1 ? 0.33 : 0.4);
    }
    rawAt(p) {
      return [this.G.raw[0] + (p.n > 1 ? (p.i - 0.5) * this.PW * 0.25 : 0), this.G.raw[1] - p.i * this.PW * 0.14];
    }
    /** 날고기를 철판에 */
    lay(p) {
      if (p.state !== "raw") return;
      const [x, y] = this.held && this.held.p === p ? [this.held.x, this.held.y] : this.rawAt(p);
      p.state = "in";
      p.fly = 0;
      p.from = [x, y];
      A.sfx("pick");
      this.noGain = 0;
    }
    sizzleBurst(p, big) {
      const [x, y] = this.spot(p), w = this.PW;
      A.noise({ dur: big ? 0.5 : 0.25, vol: big ? 0.3 : 0.18, hp: 3800, attack: 0.01 });
      for (let i = 0; i < (big ? 12 : 6); i++) this.part({ x: x + U.randf(-0.4, 0.4) * w, y: y + U.randf(-0.05, 0.1) * w, vx: U.randf(-160, 160), vy: U.randf(-300, -120), g: 800, life: U.randf(0.3, 0.6), col: "255,232,150", hard: 0.5, s: w * U.randf(0.03, 0.06) });
      this.steam(x, y - w * 0.1, big ? 5 : 2);
      p.sv += 5;
    }
    /** 뒤집기: power 0(톡) ~ 1(위로 힘껏 쓸어 올림) */
    flip(p, power = 0) {
      if (p.state !== "on") return;
      p.state = "air";
      p.vz = 3 + power * 4.2;
      p.z = 0.001;
      p.ang = 0;
      p.turns = power > 0.55 ? 3 : 1;
      p.T = (2 * p.vz) / 9.5;
      p.airT = 0;
      p.press = false;
      p.ready = false;
      this.noGain = 0;
      A.tone(260, { to: 620 + power * 500, dur: 0.18 + power * 0.2, vol: 0.2, type: "triangle" });
      A.noise({ dur: 0.2, vol: 0.12, bp: 1200, q: 1 });
      if (power > 0.55) {
        this.an.forEach((a) => (a.set("wow", p.T + 0.3), (a.up = p.T)));
        this.talk("우와!");
      }
    }
    landPatty(p) {
      p.state = "on";
      p.z = p.vz = 0;
      p.up = p.up === "a" ? "b" : "a";
      p[p.up === "a" ? "b" : "a"] += 0.08; // 연타로 계속 뒤집기만 해도 조금씩은 익음
      p.flips = (p.flips || 0) + 1;
      this.sizzleBurst(p, true);
      if (p.turns > 1) this.shake = 0.5;
    }
    stepGrill(dt) {
      let hot = 0, all = true, pressed = false;
      for (const p of this.patties) {
        if (p.state === "raw") {
          all = false;
          if (this.idle > 4.5 && !this.held) this.lay(p), (this.idle = 2.5); // 손 놓고 있어도 느리게 나아감
        } else if (p.state === "in") {
          all = false;
          if ((p.fly += dt * 2.4) >= 1) (p.state = "on"), this.sizzleBurst(p, true);
        } else if (p.state === "air") {
          all = false;
          p.airT += dt;
          p.vz -= 9.5 * dt;
          p.z += p.vz * dt;
          p.ang = Math.PI * p.turns * clamp(p.airT / p.T, 0, 1);
          if (p.z <= 0) this.landPatty(p);
        } else if (p.state === "on") {
          hot++;
          const dn = p.up === "a" ? "b" : "a", was = p[dn];
          pressed = pressed || p.press;
          p[dn] = Math.min(1.75, p[dn] + dt * (p[dn] < 1 ? 0.34 : p.a >= 1 && p.b >= 1 ? 0.05 : 0.105) * (p.press ? 2.3 : 1));
          p[p.up] = Math.min(1.75, p[p.up] + dt * 0.012);
          if (Math.random() < dt * (p.press ? 16 : 5)) this.steam(this.spot(p)[0] + U.randf(-0.3, 0.3) * this.PW, this.spot(p)[1], 1);
          if (p.press && Math.random() < dt * 14) this.sizzleBurst(p, false);
          const done = p.a >= 1 && p.b >= 1;
          if (!done) all = false;
          if (was < 1 && p[dn] >= 1 && !done) {
            p.ready = true; // 아랫면이 다 익음 → 뒤집을 때
            A.sfx("sparkle");
            if (!this.saidFlip) (this.saidFlip = true), this.guide("휙 뒤집어요!");
          }
          if (was < 1.5 && p[dn] >= 1.5) this.burn(p, done);
        }
      }
      this.rub.set("sizzle", hot ? 0.45 + (pressed ? 0.5 : 0) : 0);
      if (all && this.phase === "grill") this.grillDone();
    }
    /** 너무 오래 두면 살짝 탐: 벌은 없고 웃긴 반응, 저절로 폴짝 뒤집힘 */
    burn(p, done) {
      const [x, y] = this.spot(p);
      for (let i = 0; i < 9; i++) this.part({ x: x + U.randf(-0.3, 0.3) * this.PW, y, vx: U.randf(-30, 30), vy: U.randf(-150, -70), g: -20, life: U.randf(0.8, 1.4), col: "70,60,60", s: this.PW * U.randf(0.2, 0.4), fade: true, gro: 1.5 });
      A.tone(700, { to: 240, dur: 0.4, vol: 0.18, type: "triangle" });
      this.an.forEach((a) => (a.set("wow", 1.4), (a.shiver = 0.6)));
      this.talkEnd = 0;
      this.talk("앗, 탔다!");
      p.burnt = true;
      if (!done) this.later(500, () => this.flip(p, 0.15));
    }
    grillDone() {
      this.setPhase("grillEnd");
      this.rub.set("sizzle", 0.2);
      A.note("E6", { inst: "bell", dur: 1.2, vol: 0.32 });
      A.note("C6", { inst: "bell", dur: 1.2, vol: 0.2, when: 0.02 });
      this.cheer("wow", 1.3);
      this.talk("완성!", true);
      this.later(900, () => this.toStack());
    }

    /* ---------- ② 쌓기 ---------- */
    toStack() {
      this.setPhase("move");
      this.rub.stop();
      A.sfx("whoosh");
      this.layers = [{ k: "bun-b", off: 0, sq: 0, sv: 3, sauce: [] }];
      this.patties.forEach((p, i) =>
        this.later(380 + i * 260, () => {
          const [x, y] = this.spot(p);
          p.state = "gone";
          this.flyers.push({ k: "patty", p, x0: x - (1 - ease(clamp(this.gK, 0, 1))) * this.W * 0.9, y0: y, t: 0, dur: 0.55, off: U.randf(-0.03, 0.03), arc: 1, w0: this.PW });
        })
      );
      this.later(380 + this.patties.length * 260 + 700, () => {
        this.setPhase("stack");
        A.sfx("pop");
        this.guide(this.round % 2 ? "맛있는 걸 올려 봐요!" : "높이 높이 쌓아요!");
      });
    }
    /** 지금 쌓인 높이(빵 폭의 몇 배) */
    tall_() {
      let h = 0;
      for (const L of this.layers) h += this.th(L);
      return h;
    }
    th(L) {
      const d = LAY[L.k];
      return d.th * (1 - this.press * d.soft * 0.34);
    }
    /** 맨 위 층의 윗면 가운데 (화면) */
    top() {
      const L = this.layers[this.layers.length - 1];
      return L && L.ty != null ? [L.lx, L.ty, L.rx] : [this.cx, this.base, this.BW * 0.4];
    }
    foods() {
      return this.layers.filter((L) => L.k !== "bun-b" && L.k !== "bun-t" && L.k !== "patty").length;
    }
    addLayer(k, off, src) {
      const n = this.layers.length, under = this.layers[n - 1];
      const L = { k, off: clamp(off + (under ? under.off * 0.35 : 0), -0.24, 0.24), sq: 0, sv: 7, sauce: [], melt: 0 };
      if (src) (L.a = src.a), (L.b = src.b), (L.burnt = src.burnt);
      this.layers.push(L);
      this.lull = 0;
      // 아래층들이 차례로 출렁, 높을수록 흔들흔들
      for (let j = n - 1; j >= 0; j--) this.later((n - j) * 38, () => this.layers[j] && (this.layers[j].sv += 4.5 * Math.pow(0.8, n - 1 - j)));
      this.swayV += (L.off * 9 + U.randf(-0.5, 0.5)) * (0.5 + n * 0.1);
      A.note(A.SCALE[n % 12], { inst: "marimba", dur: 0.25, vol: 0.22 });
      A.tone(190, { to: 100, dur: 0.09, vol: 0.22 });
      const [x, y] = this.top();
      for (let i = 0; i < 5; i++) this.part({ x: x + U.randf(-0.4, 0.4) * this.BW, y, vx: U.randf(-90, 90), vy: U.randf(-140, -40), g: 500, life: 0.4, col: "255,244,214", s: this.BW * 0.05, fade: true });
      this.an.forEach((a) => (a.sv += 0.8));
      this.noGain = 0;
      if (k === "bun-t") return this.toPress();
      if (k === "patty") return;
      this.placed++;
      const od = this.order;
      if (od.ks.includes(k) && !od.done[k]) {
        od.done[k] = this.t;
        this.main.hop(1.3);
        this.main.set("yum", 1);
        A.sfx("good");
        if (od.ks.every((q) => od.done[q]) && !od.all) {
          od.all = true;
          this.later(250, () => {
            this.main.set("wow", 1.6);
            this.main.hop(1.8);
            this.hearts(this.main, 6);
            this.talk("우와! 고마워요!");
          });
        }
      }
      if (this.placed >= 3 && this.bun.state === "hidden") this.later(300, () => this.bun.state === "hidden" && ((this.bun.state = "hang"), (this.bun.y = -this.BW), (this.bun.x = this.bunHome()), (this.bun.av = 1.2), (this.bun.at = performance.now()), A.sfx("slide")));
      if (this.foods() === 7 && !this.saidTall) {
        // 높이 쌓이면 손님들이 올려다보며 깜짝
        this.saidTall = true;
        this.an.forEach((a) => (a.set("wow", 1.5), (a.up = 1.3)));
        this.talk("우와, 높다!");
      }
      if (this.placed >= 5 && !this.saidBun) (this.saidBun = true), this.later(500, () => this.phase === "stack" && this.guide("빵을 덮어요!"));
      if (this.layers.length + this.flyers.length >= MAXL) this.later(600, () => this.dropBun(0));
    }
    hearts(a, n) {
      for (let i = 0; i < n; i++)
        this.later(i * 110, () => {
          const [x, y] = a.at([U.randf(0.15, 0.85), 0.25]);
          this.part({ x, y, vx: U.randf(-30, 30), vy: -120, g: -30, life: 1.2, heart: true, s: this.ah * 0.14, fade: true });
          A.note(A.SCALE[4 + i], { inst: "bell", dur: 0.3, vol: 0.1 });
        });
    }
    /** 통에서 톡 → 날아가 얹힘 */
    /** 재료를 더 받을 수 있는가 (빵이 떨어지는 중·덮인 뒤에는 안 받음 — 재료가 빵 위에 얹히던 문제) */
    open() {
      return this.phase === "stack" && this.bun.state !== "fall" && this.bun.state !== "on" && this.layers.length + this.flyers.length < MAXL;
    }
    toss(tr, i) {
      if (!this.open()) return void ((tr.sv += 3), this.phase === "stack" && A.sfx("slide"));
      const [x, y] = this.slots[i];
      tr.sv += 5;
      A.sfx("pick");
      this.flyers.push({ k: tr.k, x0: x, y0: y - this.sw * 0.2, t: 0, dur: 0.5, off: U.randf(-0.07, 0.07), arc: 1, w0: this.sw * 0.7 });
    }
    /** 소스: 맨 위 층 윗면에 선을 그음 (u -1~1 가로 자리) */
    squirt(k, u) {
      const L = this.layers[this.layers.length - 1];
      if (!L) return;
      let S = L.sauce[L.sauce.length - 1];
      if (!S || S.k !== k || this.t - S.at > 0.5) L.sauce.push((S = { k, pts: [], drips: [] }));
      S.at = this.t;
      const v = Math.sin(this.t * 11) * 0.62, q = S.pts[S.pts.length - 1];
      if (!q || Math.hypot(q[0] - u, (q[1] - v) * 0.5) > 0.07) {
        if (S.pts.length < 80) S.pts.push([u, v]);
        if (Math.abs(v) > 0.3 && S.drips.length < 4 && Math.random() < 0.12) S.drips.push({ u: clamp(u + U.randf(-0.1, 0.1), -0.93, 0.93), len: 0, tgt: U.randf(0.02, 0.06) });
      }
      this.sauced = (this.sauced || 0) + 1;
      this.noGain = this.lull = 0;
      this.sqAmt = 1;
      if (!this.saidSauce) (this.saidSauce = true), this.talk("소스를 쓱쓱 발라요!");
    }
    bunHome() {
      return this.bun.side * (this.tall ? this.W * 0.13 : this.BW * 0.5);
    }
    /** 윗빵을 떨어뜨림 */
    dropBun(off) {
      const b = this.bun;
      if (this.phase !== "stack" || b.state === "fall" || b.state === "on") return;
      if (b.state === "hidden") (b.y = -this.BW * 0.4), (b.x = 0);
      b.state = "fall";
      b.vy = 0;
      b.off = off;
      this.held = null;
      A.sfx("snap");
      A.tone(700, { to: 240, dur: 0.3, vol: 0.16 });
    }

    /* ---------- ④ 꾹 누르기 ---------- */
    toPress() {
      this.setPhase("press");
      this.bun.state = "on";
      this.shake = 0.5;
      A.sfx("drop");
      this.towerK = this.foods() >= 7;
      if (this.towerK) this.an.forEach((a) => (a.set("wow", 1.6), (a.up = 1.4)));
      this.guide("꾹꾹 눌러요!");
    }
    squish() {
      if (this.phase !== "press") return;
      this.pressN++;
      this.pressT = Math.min(1, this.pressN / 3);
      this.noGain = 0;
      A.tone(240 - this.pressN * 30, { to: 90, dur: 0.16, vol: 0.3, type: "triangle" });
      A.noise({ dur: 0.14, vol: 0.2, bp: 500, q: 2 });
      this.shake = 0.4;
      this.swayV *= 0.3;
      this.layers.forEach((L, i) => {
        L.sv += 7;
        L.off *= 0.7;
        // 소스가 옆으로 삐죽
        for (const S of L.sauce) {
          const c = SAUCE[S.k].join(",");
          for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) this.part({ x: L.lx + sd * L.rx * 1.1, y: L.ty, vx: sd * U.randf(90, 300), vy: U.randf(-160, 40), g: 700, life: U.randf(0.35, 0.7), col: c, hard: 0.6, s: this.BW * U.randf(0.04, 0.08) });
          for (const d of S.drips) d.tgt = Math.min(0.1, d.tgt + 0.014);
          if (S.drips.length < 6) S.drips.push({ u: U.pick([-1, 1]) * U.randf(0.5, 0.92), len: 0, tgt: U.randf(0.03, 0.07) });
        }
        if (L.k === "cheese") L.melt = Math.min(1, L.melt + 0.4);
      });
      if (this.pressN === 3) this.later(380, () => this.tada());
    }
    tada() {
      this.setPhase("tada");
      this.cheer("wow", 1.8);
      if (this.towerK) {
        A.sfx("levelup");
        const [x] = this.top();
        this.flyers.push({ k: "flag", x0: x + this.BW * 0.5, y0: -this.BW * 0.5, t: 0, dur: 0.5, off: 0, arc: 0, w0: this.BW * 0.3 });
        this.talk("탑 버거다!", true); // 앞의 안내 말을 자르지 않고 이어서
      } else {
        A.sfx("sparkle");
        this.talk("짠!");
      }
      const [x, y] = this.top();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        this.part({ x, y: y + this.BW * 0.2, vx: Math.cos(a) * 240, vy: Math.sin(a) * 200 - 60, g: 60, life: 0.8, col: U.pick(["255,240,170", "255,255,255", "255,200,120"]), s: this.BW * 0.09, fade: true, add: true });
      }
      this.later(this.towerK ? 1500 : 950, () => {
        this.snap = this.photo();
        this.show(this.cam);
        this.later(140, () => this.toEat()); // 사진 굽기와 햄버거 굽기를 한 장면에 몰지 않음(느린 기기 멈칫)
      });
    }

    /* ---------- ⑤ 먹이기 ---------- */
    toEat() {
      this.setPhase("eat");
      // 다 만든 햄버거를 한 장으로 (베어 문 자국을 파내려고)
      const P = 300, hh = this.tall_() + 0.5, cw = P * 1.6, ch = P * (hh + 0.3);
      const c = (this.bk = mk(cw, ch)), x = c.getContext("2d");
      const keep = [this.sway, this.s];
      this.sway = 0;
      this.kq = 2;
      this.drawStack(x, cw / 2, ch - P * 0.3, P, 1);
      [this.sway, this.s] = keep;
      this.bkP = { P, cw, ch, by: ch - P * 0.3 };
      this.B = { x: 0, y: 0, k: 0, to: null, st: "home", sq: 0, sv: 4 }; // k: 접시(0) ↔ 손님 입(1)
      this.fx = U.shuffle([...new Set(this.layers.map((L) => (L.burnt ? "smoke" : { pepper: "fire", pickle: "sour", shrimp: "flip", egg: "stretch", mushroom: "grow", bacon: "steam", onion: "sour" })[L.k]).filter(Boolean))]);
      if (this.fx.includes("fire")) this.fx = ["fire", ...this.fx.filter((f) => f !== "fire")]; // 매운 맛은 꼭 한 번
      A.sfx("whoosh");
      this.guide("입에 쏙 넣어 줘요!");
    }
    /** 햄버거가 손님 입 앞에 갔을 때의 자리·크기 */
    biteSpot(a) {
      const P = this.bkP, sd = a.x < this.cx ? -1 : 1, [mx, my] = a.mouth();
      const hh = this.tall_(), sc = Math.min((a.w * 0.95) / P.P, (a.h * 0.8) / ((hh + 0.15) * P.P)), wd = P.P * sc * 1.16;
      const edge = sd < 0 ? -0.5 + this.eatL : 0.5 - this.eatR; // 남은 햄버거의 손님 쪽 끝
      return { x: mx - (edge - sd * 0.1) * wd, y: my + hh * P.P * sc * 0.5, sc, sd };
    }
    bite(a) {
      const B = this.B;
      if (this.phase !== "eat" || !B || B.st === "gone" || this.an.some((q) => q.busy)) return;
      a.busy = true;
      B.to = a;
      B.st = "go";
      B.from = B.k > 0.02 && B.hx != null ? [B.hx, B.hy, B.hs] : null;
      B.k = 0;
      this.held = null;
      this.noGain = 0;
      this.idle = 0;
      a.set("open");
      if (this.towerK && !this.bites) (a.grow = 0), A.sfx("boing"); // 탑 버거는 입을 아주 크게
      A.sfx("whoosh");
    }
    chomp(a) {
      const B = this.B, P = this.bkP, sd = a.x < this.cx ? -1 : 1, left = 1 - this.eatL - this.eatR;
      this.bites++;
      const last = this.bites >= 5 || left < 0.42, take = last ? left : Math.min(0.24, left - 0.2);
      // 베어 문 자국: 가장자리에서 take 만큼 + 이빨 자국 동그라미
      const g = this.bk.getContext("2d"), X = (u) => P.cw / 2 + u * P.P * 1.16, e0 = sd < 0 ? -0.5 + this.eatL : 0.5 - this.eatR, e1 = e0 - sd * take;
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = 1;
      g.fillStyle = "#000"; // 앞서 그린 색(반투명 소스 반짝임 등)이 남아 있으면 베어 문 자리가 흐릿하게만 지워짐
      if (last) g.clearRect(0, 0, P.cw, P.ch);
      else {
        g.fillRect(sd < 0 ? 0 : X(e1) + 0, 0, sd < 0 ? X(e1) : P.cw, P.ch);
        const r = P.P * 0.11;
        for (let y = r * 0.4; y < P.ch; y += r * 1.55) (g.beginPath(), g.arc(X(e1) + sd * r * 0.25, y, r, 0, TAU), g.fill());
      }
      g.restore();
      if (sd < 0) this.eatL += take;
      else this.eatR += take;
      B.sv += 6;
      a.fatT += 0.22;
      const [mx, my] = a.mouth();
      for (let i = 0; i < 3; i++)
        this.later(i * 190, () => {
          a.set(i % 2 ? "open" : "chew");
          a.sv += 4;
          A.noise({ dur: 0.09, vol: 0.3, bp: 900 + Math.random() * 500, q: 1.2 });
          A.tone(170, { to: 95, dur: 0.09, vol: 0.2, type: "triangle" });
          for (let j = 0; j < 5; j++) this.part({ x: mx, y: my, vx: U.randf(-200, 200), vy: U.randf(-240, -40), g: 800, life: 0.5, col: U.pick(["240,180,90", "255,225,140", "150,90,50", "130,200,80"]), hard: 0.5, s: this.ah * U.randf(0.03, 0.06) });
        });
      if (this.bites === 1) this.talkEnd = 0; // 첫 입 "앙!"은 아이가 먹여 준 바로 그 순간에
      this.talk(this.bites === 1 ? "앙!" : U.pick(["냠냠냠!", "맛있다!", "정말 맛있어요!", "우와, 맛있다!"]));
      this.later(600, () => {
        a.set("chew");
        B.st = last ? "gone" : "back";
        if (last) {
          B.k = 0;
          const cols = ["214,150,70", "240,190,110", "170,105,55", "250,215,140"];
          this.crumbs = [-0.46, -0.27, -0.08, 0.1, 0.29, 0.47].map((u, i) => this.crumbAt({ u: u + U.randf(-0.05, 0.05), v: 0.03 + (i % 2 ? 0.07 : -0.02) + U.randf(-0.02, 0.02), r: U.randf(0.1, 0.14), col: cols[i % 4], at: this.t + i * 0.05 }));
        }
        this.react(a, last);
      });
      this.later(last ? 1900 : 1500, () => {
        a.busy = false;
        if (this.phase !== "eat") return;
        if (last) this.toFull();
      });
    }
    /** 재료마다 다른 반응 (한 판에 종류별로 한 번씩) */
    react(a, last) {
      const f = this.fx && this.fx.length && (this.bites > 1 || this.fx[0] === "fire") ? this.fx.shift() : "", R = this.ah, [mx, my] = a.mouth();
      a.set("yum", 1.2);
      if (f === "fire") {
        // 매운 고추: 불 뿜기 → 주스 꿀꺽
        a.set("wow", 1.5);
        a.shiver = 1.1;
        this.shake = 0.8;
        this.talk("매워요!", true); // "앙!"이 끝난 뒤에
        A.noise({ dur: 0.9, vol: 0.25, bp: 700, bpTo: 2200, q: 1 });
        const dir = a.x < this.cx ? 1 : -1;
        for (let i = 0; i < 9; i++) this.later(i * 70, () => { for (let j = 0; j < 4; j++) this.part({ x: mx, y: my, vx: dir * U.randf(200, 620), vy: U.randf(-90, 90), g: -80, life: U.randf(0.4, 0.8), col: U.pick(["255,90,20", "255,170,40", "255,230,110"]), s: R * U.randf(0.12, 0.3), fade: true, gro: 1.3, add: true }); });
        this.later(950, () => this.slurp(a));
      } else if (f === "sour") {
        a.set("full", 0.7);
        a.shiver = 0.7;
        A.tone(300, { to: 180, dur: 0.5, vol: 0.14, type: "triangle" });
        this.later(700, () => (a.set("wow", 0.8), a.hop(2), A.sfx("good")));
      } else if (f === "flip") [0, 480].forEach((t, i) => this.later(t, () => (a.hop(2.6), (a.spin = i ? -1 : 1), (a.spinT = 0), A.sfx("boing"))));
      else if (f === "stretch") (a.set("wow", 1.2), [0, 450].forEach((t) => this.later(t, () => ((a.sv -= 9), A.sfx("boing")))));
      else if (f === "grow") (a.set("wow", 1.2), (a.grow = 0), A.sfx("boing"));
      else if (f === "steam" || f === "smoke") {
        const col = f === "smoke" ? "80,70,70" : "255,255,255";
        if (f === "smoke") a.set("wow", 1.2);
        for (let i = 0; i < 3; i++)
          this.later(i * 300, () => {
            for (const s of [0.08, 0.92]) {
              const [x, y] = a.at([s, 0.35]);
              for (let j = 0; j < 5; j++) this.part({ x, y, vx: (s < 0.5 ? -1 : 1) * U.randf(60, 190), vy: U.randf(-70, 10), g: -40, life: 0.7, col, s: R * U.randf(0.1, 0.2), fade: true, gro: 1.4 });
            }
            A.noise({ dur: 0.22, vol: 0.16, hp: 2500 });
            a.sv += 3;
          });
      } else if (last && this.order.all) this.hearts(a, 6);
      else (a.hop(1.4), A.sfx("good"));
    }
    slurp(a) {
      this.drinkSv = 6;
      for (let i = 0; i < 5; i++) A.tone(300 + i * 40, { to: 220 + i * 40, dur: 0.07, vol: 0.14, when: i * 0.09, type: "triangle" });
      if (a) (a.set("yum", 1.2), this.steamAt(a));
    }
    steamAt(a) {
      const [x, y] = a.at([0.5, 0.2]);
      for (let j = 0; j < 8; j++) this.part({ x: x + U.randf(-0.3, 0.3) * a.w, y, vx: U.randf(-30, 30), vy: U.randf(-140, -60), g: -30, life: 0.9, col: "255,255,255", s: this.ah * U.randf(0.1, 0.2), fade: true, gro: 1.5 });
    }
    /** 감자튀김은 옆자리 친구에게 */
    fry() {
      const a = this.an.find((q) => !q.busy && q !== (this.B && this.B.to)) || this.pal;
      if (a.busy || this.fries <= 0) return void (this.friesSv = 4);
      this.fries--;
      this.friesSv = 7;
      A.sfx("pick");
      a.busy = true;
      a.set("open");
      const [x0, y0] = this.sideAt[0];
      for (let i = 0; i < 3; i++)
        this.later(i * 130, () => {
          const [mx, my] = a.mouth(), T = 0.42;
          this.part({ x: x0, y: y0 - this.BW * 0.5, vx: (mx - x0) / T, vy: (my - (y0 - this.BW * 0.5)) / T - 450 * T, g: 900, life: T, fryS: true, s: this.BW * 0.26, vr: 9 });
        });
      this.later(560, () => {
        for (let i = 0; i < 3; i++) this.later(i * 170, () => (a.set(i % 2 ? "open" : "chew"), (a.sv += 4), A.noise({ dur: 0.06, vol: 0.2, bp: 1500, q: 2 })));
        this.talk("냠냠!");
      });
      this.later(1200, () => ((a.busy = false), a.set("yum", 0.9), a.hop(1)));
    }

    /* ---------- 배불러요 → 웃긴 마무리 ---------- */
    /** 마무리 동안 배를 콕: 출렁 + 뽕 소리(누를수록 높게), 세 번마다 하트 */
    belly(a) {
      a.pokes = (a.pokes || 0) + 1;
      a.sv += 6;
      a.fat = Math.min(1.6, a.fat + 0.35);
      if (a.jy === 0) a.hop(0.5);
      A.tone(200 + Math.min(a.pokes, 9) * 34, { to: 110, dur: 0.15, vol: 0.26, type: "triangle" });
      A.noise({ dur: 0.05, vol: 0.12, bp: 420, q: 2 });
      const [x, y] = a.at([0.5, 0.86]);
      for (let i = 0; i < 5; i++) this.part({ x, y, vx: U.randf(-150, 150), vy: U.randf(-170, -50), g: 420, life: 0.45, col: "255,250,235", s: this.ah * U.randf(0.05, 0.09), fade: true });
      if (a.pokes % 3 === 0) this.hearts(a, 3);
    }
    /** 부스러기 자리: 접시 기준 비율(u·v·r)로 기억하고 지금 화면 크기로 풀어 씀 — 마무리 중에 화면을 돌려도 접시를 따라감 */
    crumbAt(c) {
      c.x = this.cx + c.u * this.BW;
      c.y = this.base + c.v * this.BW;
      c.s = c.r * this.BW;
      return c;
    }
    /** 접시에 남은 부스러기를 톡: 하나씩 통 튀어 사라지고, 다 치우면 반짝 */
    crumb(x, y) {
      const C = this.crumbs, BW = this.BW;
      if (!C || Math.abs(x - this.cx) > BW * 0.95 || Math.abs(y - this.base - BW * 0.04) > BW * 0.42) return false;
      if (!C.length) return false;
      let bi = 0, bd = 1e9;
      C.forEach((c, i) => {
        this.crumbAt(c);
        const d = Math.hypot(x - c.x, y - c.y);
        if (d < bd) (bd = d), (bi = i);
      });
      const c = C.splice(bi, 1)[0];
      this.part({ x: c.x, y: c.y, vx: U.randf(-60, 60), vy: -330, g: 900, life: 0.55, col: c.col, hard: 0.5, s: c.s * 1.3 });
      for (let i = 0; i < 4; i++) this.part({ x: c.x, y: c.y, vx: U.randf(-110, 110), vy: U.randf(-130, -30), g: 300, life: 0.35, col: "255,244,214", s: BW * 0.05, fade: true });
      A.note(A.SCALE[(7 - C.length + 12) % 12], { inst: "marimba", dur: 0.22, vol: 0.24 });
      if (!C.length) {
        A.sfx("sparkle");
        for (let i = 0; i < 12; i++) this.part({ x: this.cx + U.randf(-0.6, 0.6) * BW, y: this.base + U.randf(-0.08, 0.12) * BW, vx: U.randf(-40, 40), vy: U.randf(-120, -40), g: -20, life: 0.8, col: "255,250,200", s: BW * 0.1, fade: true, add: true });
        this.an.forEach((q) => !q.busy && q.hop(1));
      }
      return true;
    }
    toFull() {
      this.setPhase("full");
      this.guideT = null; // 다 먹은 뒤에 손님을 눌러도 "입에 쏙 넣어 줘요!"를 다시 말하지 않게
      const a = (this.star = this.main.fatT >= this.pal.fatT ? this.main : this.pal), o = this.an.find((b) => b !== a);
      a.fatT = Math.max(a.fatT, 1);
      a.set("full");
      this.talk("배불러요!", true);
      this.afterTalk(1400, () => {
        if (this.round % 2) {
          // 꺼억
          a.set("wow", 1.6);
          a.fatT = 0;
          a.sv -= 7;
          this.shake = 1.2;
          this.talkEnd = 0;
          this.talk("꺼억!");
          A.tone(130, { to: 62, dur: 0.75, vol: 0.4, type: "sawtooth", attack: 0.03 });
          A.noise({ dur: 0.7, vol: 0.2, lp: 320 });
          const [x, y] = a.mouth(), dir = o.x > a.x ? 1 : -1;
          for (let i = 0; i < 22; i++) this.part({ x, y, vx: dir * U.randf(120, 620), vy: U.randf(-160, 130), g: -30, life: U.randf(0.6, 1.3), col: U.pick(["255,250,238", "255,236,196"]), s: this.ah * U.randf(0.1, 0.26), fade: true, gro: 1.6 });
          this.later(260, () => (o.set("wow", 1.2), (o.blown = dir), (o.bw = 0), o.hop(1.4)));
        } else {
          // 배 통통 춤
          this.an.forEach((b) => (b.dance = 1.4));
          A.melody([["G4", 1], ["C5", 1], ["E5", 1], ["C5", 1], ["E5", 1], ["G5", 2]], { beat: 0.17, inst: "marimba", vol: 0.2 });
        }
        this.later(1700, () => this.laugh());
      });
    }
    laugh() {
      this.setPhase("laugh");
      this.an.forEach((a, i) => {
        a.set("yum");
        a.fatT = 0.15;
        for (let k = 0; k < 4; k++) this.later(i * 90 + k * 230, () => a.hop(0.7));
      });
      A.sfx("good");
      this.talk("고마워요!", true);
      this.later(1500, () => this.showPhoto());
    }

    /* ---------- 📸 내 작품 ---------- */
    photo() {
      const W = 960, H = 720, c = mk(W, H), x = c.getContext("2d"), b = IMG["bg-l"], s = Math.max(W / iw(b), H / ih(b));
      const line = BG.l.edge * ih(b) * s, P = Math.min(430, 520 / (this.tall_() + (this.flag ? 0.5 : 0.2)));
      x.imageSmoothingQuality = "high";
      x.drawImage(b, (W - iw(b) * s) / 2, 0, iw(b) * s, ih(b) * s);
      x.save();
      x.beginPath();
      x.rect(0, 0, W, line + 1);
      x.clip();
      for (const a of this.an) {
        const im = IMG[a.k + "-wow"], h = 268 * WHO[a.k].k, w = (h * iw(im)) / ih(im);
        x.drawImage(im, (a.seat ? W - 150 : 150) - w / 2, line + 12 - h, w, h);
      }
      x.restore();
      const keep = [this.sway, this.s];
      this.sway = 0;
      this.kq = 2;
      this.drawPlate(x, W / 2, 655, P, 1);
      this.drawStack(x, W / 2, 655, P, 1);
      [this.sway, this.s] = keep;
      return c;
    }
    showPhoto() {
      this.setPhase("photo");
      this.cam.classList.remove("on");
      const card = (this.card = U.btn("", "bgrCard")), im = U.el("img");
      card.setAttribute("aria-label", "사진 저장하기");
      im.src = this.snap.toDataURL("image/jpeg", 0.8);
      im.alt = "";
      card.append(im, U.el("i", "", this.saved ? KP.ui("check", "✅") : KP.ui("camera", "📸")));
      this.host.appendChild(card);
      this.show(card);
      A.sfx("whoosh");
      this.ctx.tap(card, (e) => this.meant(e, card, 350) && this.save(card)); // 카드가 내려앉기 전의 톡은 저장으로 안 침
      if (!this.saved) this.guide("사진을 찰칵!");
      this.later(this.saved ? 1800 : 6500, () => this.finish());
    }
    async save(from) {
      if (this.saving || !this.snap) return;
      if (this.saved) return void this.talk("벌써 찍었어요!");
      this.saving = true;
      const me = this.round;
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
      const fl = U.el("div", "bgrFlash");
      this.host.appendChild(fl);
      this.ctx.after(420, () => fl.remove());
      const img = this.snap.toDataURL("image/jpeg", 0.86);
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "burger", img, t: Date.now(), date: KP.gate.monthDay() });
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
        this.afterTalk(2300, () => this.finish());
      }
    }
    flyHome(img, el) {
      const r = el.getBoundingClientRect(), hb = this.ctx.root.querySelector(".bar .home"), b = hb ? hb.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img", "bgrFly"), w = Math.min(this.W * 0.5, 380);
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
      // 카드를 또 눌러 나온 말("벌써 찍었어요!")이 판 끝 칭찬에 잘리지 않게: 말이 끝난 뒤에 (한 번만, 최대 3.4초)
      if (!this.finWait && (performance.now() < this.talkEnd || KP.voice.busy())) return void ((this.finWait = true), this.afterTalk(0, () => this.finish()));
      this.finWait = false;
      this.setPhase("done");
      if (this.card) this.card.remove();
      this.card = null;
      this.ctx.score.add();
      const big = this.round % 3 === 0;
      const ok = await this.ctx.win({ noLevel: true, big, msg: big ? "햄버거 가게 최고!" : U.pick(["손님이 좋아해요!", "맛있대요!"]) });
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
        if (f && (this.held || performance.now() - f.at < 500) && f.far > 24) return;
        if (f) this.up(true);
        const [x, y] = pt(e);
        this.finger = { id: e.pointerId, x, y, sx: x, sy: y, far: 0, at: performance.now(), t0: performance.now(), vy: 0 };
        try {
          this.cv.setPointerCapture(e.pointerId);
        } catch (er) {}
        this.idle = 0;
        this.touched = true;
        this.down(x, y);
      });
      this.cv.addEventListener("pointermove", (e) => {
        const f = this.finger;
        if (!f || f.id !== e.pointerId) return;
        const [x, y] = pt(e), now = performance.now();
        if (Math.hypot(x - f.x, y - f.y) < 0.5) return;
        f.vy = lerp(f.vy, (y - f.y) / Math.max(4, now - f.at), 0.6); // px/ms
        f.x = x;
        f.y = y;
        f.far = Math.max(f.far, Math.hypot(x - f.sx, y - f.sy));
        f.at = now;
        this.idle = 0;
        this.move(x, y);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => this.cv.addEventListener(n, (e) => this.finger && this.finger.id === e.pointerId && this.up(n !== "pointerup")));
      this.onHostDown = () => (this.pressAt = performance.now());
      this.host.addEventListener("pointerdown", this.onHostDown, true);
      this.ctx.tap(this.cam, (e) => this.meant(e, this.cam) && this.save(this.cam));
    }
    show(btn) {
      btn.shownAt = performance.now();
      btn.classList.add("on");
    }
    /** 단추가 나타나기 전부터 누르고 있던 손가락이면 무시 (손을 뗄 때의 click 이 막 나타난 단추에 닿음) */
    meant(e, btn, wait = 0) {
      return !e.isTrusted || e.pointerType === "" || (this.pressAt || 0) >= btn.shownAt + wait;
    }
    animalAt(x, y) {
      return this.an.find((q) => Math.abs(x - q.x) < q.w * 0.5 && y < q.y && y > q.y - q.h);
    }
    /** 아무것도 없는 곳을 눌러도 작게 반응 (탁자는 가루가 폴싹, 벽은 반짝) */
    poke(x, y) {
      if (this.t - (this.pokeAt || -1) < 0.09) return;
      this.pokeAt = this.t;
      const tb = y > this.line;
      A.tone(tb ? 170 : 520, { to: tb ? 110 : 700, dur: 0.06, vol: 0.09, type: "triangle" });
      for (let i = 0; i < 5; i++) this.part({ x, y, vx: U.randf(-70, 70), vy: U.randf(-90, -20), g: tb ? 260 : 0, life: U.randf(0.3, 0.5), col: tb ? "255,244,214" : "255,250,200", s: this.BW * U.randf(0.05, 0.09), fade: true, add: !tb });
    }
    /** 쌓는 중에 재료를 손님에게 주면 한 입 냠 (판에는 영향 없음) */
    nibble(a, k) {
      if (a.nib) return false;
      a.nib = true;
      a.set("open", 0.4);
      A.sfx("pick");
      const hot = k === "pepper";
      for (let i = 0; i < 3; i++)
        this.later(180 + i * 170, () => {
          const [mx, my] = a.mouth();
          a.set(i % 2 ? "open" : "chew", 0.4);
          a.sv += 4;
          A.noise({ dur: 0.08, vol: 0.26, bp: 900 + Math.random() * 500, q: 1.2 });
          for (let j = 0; j < 4; j++) this.part({ x: mx, y: my, vx: U.randf(-180, 180), vy: U.randf(-220, -40), g: 800, life: 0.45, col: U.pick(["255,225,140", "130,200,80", "240,180,90"]), hard: 0.5, s: this.ah * U.randf(0.03, 0.05) });
        });
      this.later(760, () => {
        a.nib = false;
        if (hot) ((a.shiver = 0.9), a.set("wow", 1.2), this.steamAt(a), this.talk("매워요!"));
        else (a.set("yum", 1), a.hop(1.3), A.sfx("good"), this.talk("냠냠!"));
      });
      return true;
    }
    /** 뒤집개를 누르면 고기를 휙 (날고기만 있으면 철판에 올려 줌) */
    spatula() {
      this.spatT = this.t;
      A.sfx("pick");
      const on = this.patties.find((q) => q.state === "on" && q.ready) || this.patties.find((q) => q.state === "on"), raw = this.patties.find((q) => q.state === "raw");
      if (on) this.flip(on, 0.32);
      else if (raw) this.lay(raw);
    }
    tickle(a) {
      if (a.busy) return;
      a.hop(0.9);
      if (a.pose !== "full") a.set("yum", 0.9);
      A.tone(420, { to: 760, dur: 0.12, vol: 0.18, type: "triangle" });
      A.tone(500, { to: 860, dur: 0.12, vol: 0.16, type: "triangle", when: 0.13 });
      if (a === this.main && this.guideT) this.talk(this.guideT);
    }
    pattyAt(x, y, st) {
      let b = null, bd = 1e9;
      for (const p of this.patties) {
        if (p.state !== st) continue;
        const [px, py] = st === "raw" ? this.rawAt(p) : this.spot(p), d = Math.hypot(x - px, (y - py) * 1.6);
        if (d < bd) (bd = d), (b = p);
      }
      return b && [b, bd];
    }
    /** 끌던 재료를 여기서 놓으면: "stack"(탑에 올라감) / 손님(한 입) / null. 탑 가까이는 탑이 먼저 — 세로 화면에서 탑 옆에 놓으려던 재료를 손님이 먹던 문제 */
    dropAt(h) {
      if (this.phase !== "stack") return null;
      const BW = this.BW, ds = Math.abs(h.x - this.cx) / (BW * 1.05), st = ds < 1 && h.y < this.base + BW * 0.25;
      const a = h.y < this.line + this.ah * 0.12 && this.an.find((q) => Math.abs(h.x - q.x) < q.w * 0.45 && h.y > q.y - q.h * 1.05);
      if (a && st) return ds < 0.72 || Math.abs(h.x - a.x) / (a.w * 0.45) > 0.6 ? "stack" : a;
      return a || (st ? "stack" : null);
    }
    onStack(x, y, m = 1) {
      const [, ty] = this.top();
      return Math.abs(x - this.cx) < this.BW * 0.75 * m && y > ty - this.BW * 0.5 * m && y < this.base + this.BW * 0.3;
    }
    down(x, y) {
      const p = this.phase, a = this.animalAt(x, y), BW = this.BW;
      if (p === "full" || p === "laugh" || (p === "eat" && this.B && this.B.st === "gone")) {
        // 마무리는 보기만 하지 않게: 배 콕, 감자튀김·주스, 접시 부스러기
        if (a) return this.belly(a);
        if (Math.hypot(x - this.sideAt[0][0], y - (this.sideAt[0][1] - BW * 0.3)) < BW * 0.45) return this.fry();
        if (Math.hypot(x - this.sideAt[1][0], y - (this.sideAt[1][1] - BW * 0.35)) < BW * 0.45) return this.slurp(this.an.find((q) => !q.busy));
        if (!this.crumb(x, y)) this.poke(x, y);
        return;
      }
      if (p === "eat") {
        const B = this.B;
        if (a) return this.bite(a);
        if (Math.hypot(x - this.sideAt[0][0], y - (this.sideAt[0][1] - BW * 0.3)) < BW * 0.45) return this.fry();
        if (Math.hypot(x - this.sideAt[1][0], y - (this.sideAt[1][1] - BW * 0.35)) < BW * 0.45) return this.slurp(this.an.find((q) => !q.busy));
        if (B.st === "home" && this.onStack(x, y, 1.15) && !this.an.some((q) => q.busy)) {
          this.held = { type: "burger", x, y };
          B.sv += 4;
          A.sfx("pick");
        } else this.poke(x, y);
        return;
      }
      if (a && p !== "grill") return this.tickle(a);
      if (p === "grill") {
        const G = this.G, raw = this.pattyAt(x, y, "raw"), on = this.pattyAt(x, y, "on");
        if (raw && raw[1] < this.PW * 0.75) {
          const [px, py] = this.rawAt(raw[0]);
          this.held = { type: "raw", p: raw[0], x: px, y: py, ox: px - x, oy: py - y };
          return A.sfx("pick");
        }
        const inG = Math.abs(x - G.x) < G.w * 0.56 && Math.abs(y - G.y) < G.w * 0.3;
        if (on && (on[1] < this.PW * 0.75 || inG)) {
          this.held = { type: "patty", p: on[0] };
          on[0].press = true;
          on[0].sv += 5;
          return this.sizzleBurst(on[0], false);
        }
        if ((!this.tall || this.W > 500) && Math.hypot(x - G.rest[0], y - (G.rest[1] - this.PW * 0.3)) < Math.max(48, this.PW * 0.42)) return this.spatula();
        if (raw && (inG || raw[1] < this.PW * 1.5)) return this.lay(raw[0]);
        a ? this.tickle(a) : this.poke(x, y);
        return;
      }
      if (p === "stack") {
        const b = this.bun;
        if (b.state === "hang" && Math.hypot(x - (this.cx + b.x), y - b.y) < Math.max(56, BW * 0.5)) {
          if (performance.now() - (b.at || 0) < 350) return; // 막 내려온 빵을 누르던 손가락이 건드리지 않게
          this.held = { type: "bun", x, y };
          return A.sfx("pick");
        }
        let hit = -1, hd = Math.max(46, this.sw * 0.56);
        this.trays.forEach((tr, i) => {
          const d = Math.hypot(x - this.slots[i][0], y - this.slots[i][1]);
          if (tr && d < hd && !(this.auto && this.auto.i === i)) (hd = d), (hit = i);
        });
        if (hit >= 0) {
          const tr = this.trays[hit];
          this.held = { type: tr.sauce ? "sauce" : "food", k: tr.k, i: hit, x, y };
          tr.sv += 5;
          return A.sfx("pick");
        }
        if (this.onStack(x, y)) {
          // 쌓은 걸 콕 누르면 출렁·흔들
          this.swayV += (x < this.cx ? 1 : -1) * 1.6;
          this.layers.forEach((L, i) => (L.sv += 2 + i * 0.3));
          A.tone(200, { to: 120, dur: 0.1, vol: 0.2 });
        } else this.poke(x, y);
        return;
      }
      if (p === "press") {
        if (this.t - this.phaseAt < 0.3 && !this.onStack(x, y, 1.2)) return this.poke(x, y); // 통을 두드리던 손가락이 막 덮인 빵을 눌러 버리지 않게
        this.held = { type: "press" };
        return this.squish();
      }
      this.poke(x, y);
    }
    move(x, y) {
      const h = this.held, f = this.finger;
      if (!h) return;
      if (h.type === "raw") (h.x = x + h.ox), (h.y = y + h.oy);
      else if (h.type === "patty") {
        // 위로 힘껏 쓸어 올리면 높이 휙
        if (h.p.state === "on" && f.sy - y > this.PW * 0.28 && f.vy < -0.25) {
          this.flip(h.p, clamp((-f.vy - 0.25) / 1.6, 0.1, 1));
          this.held = null;
        }
      } else (h.x = x), (h.y = y);
    }
    up(cancel) {
      const f = this.finger, h = this.held, BW = this.BW;
      this.finger = null;
      this.held = null;
      if (!f || !h) return;
      const tap = f.far < 16;
      if (h.type === "raw") {
        const G = this.G;
        if (tap || cancel || Math.hypot(h.x - G.x, (h.y - G.y) * 1.5) < G.w * 0.6) (this.held = h), this.lay(h.p), (this.held = null);
      } else if (h.type === "patty") {
        h.p.press = false;
        if (!cancel && h.p.state === "on" && (h.p.ready || performance.now() - f.t0 < 260)) this.flip(h.p, 0);
      } else if (h.type === "food") {
        const tr = this.trays[h.i];
        if (cancel) return;
        if (tap) return this.toss(tr, h.i);
        const to = this.dropAt(h);
        if (to && to !== "stack" && this.nibble(to, h.k)) return;
        if (to === "stack" && this.open())
          this.flyers.push({ k: h.k, x0: h.x, y0: h.y - BW * 0.12, t: 0, dur: 0.3, off: clamp((h.x - this.cx) / (BW * this.s), -0.2, 0.2), arc: 0, w0: LAY[h.k].w * BW * this.s * 1.08 });
        else (tr.sv += 5), A.sfx("slide");
      } else if (h.type === "sauce") {
        if (tap && !cancel && !this.auto) (this.auto = { k: h.k, i: h.i, t: 0 }), A.sfx("whoosh");
      } else if (h.type === "bun") {
        if (cancel) return;
        const b = this.bun;
        if (tap) return this.dropBun(0);
        if (Math.abs(h.x - this.cx) < BW * 1.1) ((b.x = h.x - this.cx), (b.y = h.y), this.dropBun(clamp((h.x - this.cx) / (BW * this.s), -0.14, 0.14)));
        else (b.x = h.x - this.cx), (b.y = h.y), (b.back = true);
      } else if (h.type === "burger") {
        const a = this.an.filter((q) => !q.busy).sort((p, q) => Math.hypot(p.mouth()[0] - h.x, p.mouth()[1] - h.y) - Math.hypot(q.mouth()[0] - h.x, q.mouth()[1] - h.y))[0];
        if (!a) return;
        const [mx, my] = a.mouth();
        if (tap) return this.bite(this.main.busy ? a : this.main);
        this.B.hx = h.x;
        this.B.hy = h.y;
        this.B.hs = this.heldScale();
        this.B.k = 0.5;
        if (Math.hypot(mx - h.x, my - h.y) < Math.max(a.h * 0.75, 90)) this.bite(a);
        else (this.B.st = "back"), (this.B.k = 1), (this.B.to = { fake: [h.x, h.y, this.B.hs] });
      }
    }
    heldScale() {
      return ((this.BW * this.s) / this.bkP.P) * 0.8;
    }

    /* ================= 매 프레임 ================= */
    part(o) {
      if (this.parts.length < 260) this.parts.push(Object.assign({ t: 0, g: 0, rot: 0, vr: 0, gro: 0 }, o));
    }
    steam(x, y, n) {
      for (let i = 0; i < n; i++) this.part({ x: x + U.randf(-10, 10), y, vx: U.randf(-16, 16), vy: U.randf(-110, -50), g: -20, life: U.randf(0.6, 1.1), col: "255,255,255", s: this.BW * U.randf(0.1, 0.2), fade: true, gro: 1.6, a: 0.55 });
    }
    spring(o, dt, k, c) {
      o.sv += (-o.sq * k - o.sv * c) * dt;
      o.sq = clamp(o.sq + o.sv * dt, -0.4, 0.4);
    }
    step(dt) {
      this.t += dt;
      const p = this.phase, t = this.t, f = this.finger, h = this.held, BW = this.BW;
      this.idle += dt;
      if ((this.noGain += dt) > 13 && f && this.guideT && ACTIVE.includes(p)) {
        this.noGain = 0; // 계속 만지고는 있는데 나아가지 못하면 할 일을 다시 말해 줌
        this.talk(this.guideT);
      }
      if (this.idle > 9 && this.guideT && !f && ACTIVE.includes(p)) {
        this.idle = 2.6;
        this.talk(this.guideT);
      }
      // 철판 ↔ 접시 자리 바꿈
      const gT = p === "grill" || p === "grillEnd" ? 1 : 0, pT = /^(enter|grill|grillEnd)$/.test(p) ? 0 : 1;
      this.gK += (gT - this.gK) * Math.min(1, dt * 6);
      this.pK += (pT - this.pK) * Math.min(1, dt * 5);
      this.trayK += ((p === "stack" ? 1 : 0) - this.trayK) * Math.min(1, dt * 6);
      this.sideK += ((/^(eat|full|laugh)$/.test(p) ? 1 : 0) - this.sideK) * Math.min(1, dt * 6);
      if (p === "grill" || p === "grillEnd") this.stepGrill(dt);
      // 쌓인 층: 출렁임, 치즈 녹기, 소스 흘러내림
      this.layers.forEach((L, i) => {
        this.spring(L, dt, 300, 13);
        if (L.k === "cheese" && i && HOT[this.layers[i - 1].k]) L.melt = Math.min(1, L.melt + dt / 2.6);
        for (const S of L.sauce) for (const d of S.drips) d.len += (d.tgt - d.len) * Math.min(1, dt * 1.6);
      });
      // 탑의 흔들림: 높을수록 느리고 크게
      const hh = this.tall_(), K = 70 / (1 + hh * 2.2);
      this.swayV += (-this.sway * K - this.swayV * 2.1) * dt;
      if (p === "stack" && hh > 0.7) this.swayV += Math.sin(t * 1.7) * dt * hh * 0.5;
      this.sway = clamp(this.sway + this.swayV * dt, -0.3, 0.3);
      if (this.pressT != null) this.press += (this.pressT - this.press) * Math.min(1, dt * 12);
      if (p === "press" && this.idle > 7) (this.idle = 5.6), this.squish(); // 손 놓고 있어도 느리게 눌림
      if (p === "press" && f && h && h.type === "press" && performance.now() - f.t0 > 420 && t - (this.sqAt || 0) > 0.42) (this.sqAt = t), this.squish(); // 꾹 누르고만 있어도
      // 물러나 보기: 윗빵 자리(또는 화면 위)를 넘지 않게
      const b = this.bun, room = this.base - (b.state === "hang" || b.state === "hidden" ? this.bunY + BW * 0.38 : this.H * 0.05), need = (hh + (b.state === "on" ? 0.06 : 0.36) + (this.flag ? 0.3 : 0)) * BW;
      const s0 = this.s;
      this.s += (Math.min(/^(press|tada|eat|full|laugh|photo|done)$/.test(p) ? 1.3 : 1, room / need) - this.s) * Math.min(1, dt * 4);
      this.still = Math.abs(this.s - s0) * BW * this.k < 0.03 ? (this.still || 0) + 1 : 0; // 배율이 멈췄는지(구운 층 그림을 쓸 수 있는지)
      // 날아가는 재료
      this.flyers = this.flyers.filter((q) => {
        q.t += dt / q.dur;
        if (q.t < 1) return true;
        if (q.k === "flag") (this.flag = { sv: 8, sq: 0 }), A.sfx("snap");
        else if (q.k !== "patty" && (p !== "stack" || b.state === "on")) {
          // 빵이 먼저 덮였으면 늦게 온 재료는 얹지 않고 폴싹 사라짐
          const [tx, ty] = this.top();
          for (let i = 0; i < 6; i++) this.part({ x: tx + U.randf(-0.3, 0.3) * BW, y: ty - BW * 0.1, vx: U.randf(-120, 120), vy: U.randf(-160, -40), g: 300, life: 0.4, col: "255,244,214", s: BW * 0.07, fade: true });
        } else this.addLayer(q.k, q.off, q.p);
        return false;
      });
      // 윗빵: 줄에 매달려 흔들 → 떨어짐
      if (b.state === "hang") {
        const hb = h && h.type === "bun";
        if (hb) (b.x = h.x - this.cx), (b.y = h.y);
        else {
          b.y += (this.bunY - b.y) * Math.min(1, dt * 6);
          b.x += (this.bunHome() - b.x) * Math.min(1, dt * 6);
          b.av += (-b.ang * 14 - b.av * 1.2) * dt;
          b.ang += b.av * dt;
          if (Math.random() < dt * 0.4) b.av += U.randf(-0.5, 0.5);
        }
        // 탑이 빵에 닿으면 저절로 덮임
        if (!hb && p === "stack" && this.s < 0.62) this.dropBun(0);
      } else if (b.state === "fall") {
        b.vy += 2600 * dt;
        b.y += b.vy * dt;
        b.ang *= Math.exp(-dt * 8);
        const tx = b.off * BW * this.s;
        b.x += (tx - b.x) * Math.min(1, dt * 12);
        if (b.y >= this.top()[1] - BW * this.s * 0.12) this.addLayer("bun-t", b.off);
      }
      // 쌓기에서 한참 아무것도 못 올리면: 통이 통통 튀며 권하고(5초~), 더 있으면 옆 친구가 하나 올려 줌(8.5초, 그 뒤 3.5초마다) → 넉넉히 쌓이면 빵도 덮어 줌
      if (p === "stack" && !h && !this.auto && !this.flyers.length && b.state !== "fall") {
        const l0 = this.lull;
        this.lull += dt;
        const od = this.order, want = od.ks.find((q) => !od.done[q]), foods = this.trays.map((tr, i) => (tr && !tr.sauce ? i : -1)).filter((i) => i >= 0);
        let wi = this.trays.findIndex((tr) => tr && tr.k === want);
        if (wi < 0) wi = foods[Math.floor(this.lull * 3.7 + this.round) % foods.length];
        if (this.lull >= 5 && Math.floor((this.lull - 5) / 1.15) !== Math.floor((l0 - 5) / 1.15)) {
          this.trays[wi].sv -= 7; // 폴짝
          A.tone(520, { to: 780, dur: 0.07, vol: 0.07, type: "triangle" });
        }
        if (this.lull >= 8.5) {
          this.lull = 5;
          this.pal.hop(1.2);
          this.pal.set("yum", 0.9);
          if (b.state === "hang" && this.placed >= 4) this.dropBun(0);
          else this.toss(this.trays[wi], wi);
        }
      }
      // 소스 병: 들고 햄버거 위에 오면 쭉 / 톡 누르면 저절로 지그재그
      this.sqAmt = Math.max(0, (this.sqAmt || 0) - dt * 5);
      if (this.phase === "stack" && h && h.type === "sauce" && f.far >= 16) {
        const [tx, , rx] = this.top();
        if (Math.abs(h.x - tx) < rx * 1.25 && h.y < this.base + BW * 0.1) this.squirt(h.k, clamp((h.x - tx) / rx, -0.95, 0.95));
      }
      if (this.auto) {
        const a = this.auto;
        a.t += dt / 1.25;
        if (a.t > 0.25 && a.t < 0.8 && this.phase === "stack") this.squirt(a.k, lerp(-0.85, 0.85, (a.t - 0.25) / 0.55));
        if (a.t >= 1) this.auto = null;
      }
      this.rub.on && this.rub.on.kind === "sizzle" ? 0 : this.rub.set("squirt", this.sqAmt > 0.2 ? 0.6 + 0.3 * Math.sin(t * 30) : 0);
      for (const tr of this.trays) if (tr) this.spring(tr, dt, 260, 13);
      // 먹이기: 햄버거가 입 앞으로 갔다가 접시로
      const B = this.B;
      if (p === "eat" && B) {
        this.spring(B, dt, 240, 12);
        if (B.st === "go") {
          if ((B.k += dt * 3.2) >= 1) (B.k = 1), (B.st = "at"), this.chomp(B.to);
        } else if (B.st === "back") {
          if ((B.k -= dt * 2.6) <= 0) (B.k = 0), (B.st = "home"), (B.to = null), (B.from = null), (B.sv += 5), A.sfx("drop");
        }
        if (this.idle > 5 && B.st === "home" && !h && !this.an.some((q) => q.busy)) (this.idle = 0), this.bite(this.main); // 손 놓고 있어도 한 입씩
      }
      this.friesSv = (this.friesSv || 0) * Math.exp(-dt * 6);
      this.drinkSv = (this.drinkSv || 0) * Math.exp(-dt * 6);
      if (this.flag) this.spring(this.flag, dt, 200, 8);
      for (const a of this.an) this.stepAnimal(a, dt);
      for (const q of this.patties) this.spring(q, dt, 260, 12);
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
      this.draw();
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
        if (a.jv > 0.8) a.sv += a.jv * 1.6;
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
      if (a.up > 0) (a.up -= dt), (a.oy -= H * 0.04), (a.rot *= 0.3); // 높이 뜬 것을 올려다봄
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
      if (a.grow != null) {
        a.grow = Math.min(1, a.grow + dt / 1.3);
        a.scale = 1 + 0.3 * Math.sin(a.grow * Math.PI) + 0.04 * Math.sin(a.grow * 30) * (1 - a.grow);
        if (a.grow >= 1) (a.grow = null), (a.scale = 1);
      }
      if (a.blown) {
        a.rot += a.blown * 0.35 * Math.max(0, 1 - (a.bw += dt));
        if (a.bw > 1) a.blown = 0;
      }
    }

    /* ================= 그리기 ================= */
    put(x, s, X, Y, rot, w, sy = 1) {
      const h = (w * s.height) / s.width;
      x.save();
      x.translate(X, Y);
      if (rot) x.rotate(rot);
      x.drawImage(s, -w / 2, (-h * sy) / 2, w, h * sy);
      x.restore();
    }
    shadow(x, X, Y, w, a = 0.3) {
      x.globalAlpha = a;
      x.drawImage(puff("60,35,15"), X - w / 2, Y - w * 0.13, w, w * 0.26);
      x.globalAlpha = 1;
    }
    /** 층 그림 한 장: (X, yb) = 바닥 타원 가운데, w = 화면 폭, sy = 세로 눌림 */
    drawLayer(x, name, X, yb, w, sy, rot, alpha) {
      const d = LAY[name.startsWith("patty") ? "patty" : name], im = IMG[name];
      if (!im) return;
      const s = spr(name, w * (this.kq || this.k)), h = (w * ih(im)) / iw(im), bot = (w * E) / 2 + (d.hang / d.w) * w + w * 0.01;
      x.save();
      x.translate(X, yb);
      if (rot) x.rotate(rot);
      if (alpha != null) x.globalAlpha = alpha;
      x.drawImage(s, -w / 2, bot - h * sy, w, h * sy);
      x.restore();
    }
    /** 고기: 익은 정도에 따라 날것 → 익음 → 탄 색 */
    drawPatty(x, c, X, yb, w, sy, rot) {
      const burnt = clamp((c - 1.12) / 0.4, 0, 1); // 위 그림에 다 가려지는 아래 그림은 그리지 않음
      if (c < 1) this.drawLayer(x, "patty-raw", X, yb, w, sy, rot);
      if (c > 0.04 && burnt < 1) this.drawLayer(x, "patty-done", X, yb, w, sy, rot, c < 1 ? c : null);
      if (burnt > 0) this.drawLayer(x, "patty-burnt", X, yb, w, sy, rot, burnt < 1 ? burnt : null);
    }
    drawPlate(x, cx, base, BW, a) {
      const w = BW * 1.62, im = IMG.plate;
      x.globalAlpha = a;
      this.shadow(x, cx + BW * 0.04, base + BW * 0.17, w * 1.02, 0.34 * a);
      x.globalAlpha = a;
      x.drawImage(spr("plate", w * (this.kq || this.k)), cx - w / 2, base + BW * 0.07 - ((w * ih(im)) / iw(im)) * 0.5, w, (w * ih(im)) / iw(im));
      x.globalAlpha = 1;
    }
    /** 쌓인 햄버거. cx·base = 아랫빵 바닥 가운데, BW = 빵 폭, s = 배율. 층마다 윗면 자리(lx, ty, rx)를 적어 둠 */
    drawStack(x, cx, base, BW, s) {
      const U_ = BW * s, live = x === this.x, k = this.k;
      // 느린 기기(lite): 가만히 있는 층은 미리 구운 그림을 픽셀에 맞춰 찍음 (화면이 물러나는 중·흔들리는 중에는 평소대로)
      const fast = live && this.lite && this.still > 3 && !(this.shake > 0) && this.press < 0.002;
      let y = base;
      this.layers.forEach((L, i) => {
        const d = LAY[L.k], w = d.w * U_, th = this.th(L) * U_ * (1 - L.sq * 0.5), hr = (base - y) / U_;
        const lx = cx + L.off * U_ + this.sway * U_ * 0.5 * Math.pow(hr, 1.25), sy = (1 - L.sq) * (1 - this.press * d.soft * 0.12);
        let rot = this.sway * 0.3 * Math.min(1.2, hr);
        if (fast) rot = rot > 0.016 ? rot - 0.016 : rot < -0.016 ? rot + 0.016 : 0; // 아주 작은 기울기는 없는 셈
        const melt = L.k === "cheese" ? (L.melt > 0.98 ? 2 : L.melt > 0.02 ? 1 : 0) : 0;
        if (fast && !rot && Math.abs(L.sq) < 0.012 && melt !== 1) {
          const wp = Math.round(w * k), wq = wp / k, c = L.k === "patty" ? (L.burnt ? 1.5 : Math.max(L.a, L.b)) : 0;
          const name = melt ? "cheese-melt" : L.k === "patty" ? "patty-done" : L.k, im = IMG[name], h = im ? (wq * ih(im)) / iw(im) : wq * 0.4, bot = (wq * E) / 2 + (d.hang / d.w) * wq + wq * 0.01;
          const b = baked("L|" + L.k + "|" + melt + "|" + wp + "|" + (i ? 1 : 0) + "|" + c.toFixed(2) + "|" + k.toFixed(3), k, -wq / 2, Math.min(bot - h, -wq * E * 0.42), wq / 2, Math.max(bot, wq * E * 0.53), (g) => {
            if (i) ((g.globalAlpha = 0.22), g.drawImage(puff("60,30,10"), -wq * 0.5, -wq * E * 0.42, wq, wq * E * 0.95), (g.globalAlpha = 1));
            this.kq = k;
            if (L.k === "patty") this.drawPatty(g, c, 0, 0, wq, 1, 0);
            else this.drawLayer(g, name, 0, 0, wq, 1, 0);
            this.kq = 0;
          });
          x.setTransform(1, 0, 0, 1, 0, 0);
          x.drawImage(b.c, Math.round((lx + b.x0) * k) - 1, Math.round((y + b.y0) * k) - 1);
          x.setTransform(k, 0, 0, k, 0, 0);
        } else {
        if (i) {
          x.globalAlpha = 0.22; // 아래층에 닿은 그늘
          x.drawImage(puff("60,30,10"), lx - w * 0.5, y - w * E * 0.42, w, w * E * 0.95);
          x.globalAlpha = 1;
        }
        if (L.k === "patty") this.drawPatty(x, L.burnt ? 1.5 : Math.max(L.a, L.b), lx, y, w, sy, rot);
        else if (L.k === "cheese" && L.melt > 0.02) {
          this.drawLayer(x, "cheese-melt", lx, y, w, sy * (0.55 + 0.45 * L.melt), rot, clamp(L.melt * 1.6, 0, 1));
          if (L.melt < 0.98) this.drawLayer(x, "cheese", lx, y, w, sy, rot, 1 - L.melt);
        } else this.drawLayer(x, L.k, lx, y, w, sy, rot);
        }
        y -= th;
        if (live) (L.lx = lx), (L.ty = y), (L.rx = w * 0.43);
        if (L.sauce.length) this.drawSauce(x, L, lx, y, w, U_);
      });
      if (this.flag) {
        const w = U_ * 0.3, im = IMG.flag, h = (w * ih(im)) / iw(im), L = this.layers[this.layers.length - 1], lx = cx + (L ? L.off * U_ : 0) + this.sway * U_ * 0.5 * Math.pow((base - y) / U_, 1.25);
        x.save();
        x.translate(lx, y + U_ * 0.2);
        x.rotate(this.flag.sq * 0.8 + this.sway * 0.4);
        x.drawImage(spr("flag", w * (this.kq || this.k)), -w * 0.25, -h, w, h);
        x.restore();
      }
      return y;
    }
    /** 소스 선(윗면 타원 위) + 앞으로 흘러내린 방울 */
    drawSauce(x, L, lx, ty, w, U_) {
      const rx = w * 0.43, ry = w * E * 0.43, lw = Math.max(3, U_ * 0.042);
      x.lineCap = x.lineJoin = "round";
      for (const S of L.sauce) {
        const c = SAUCE[S.k], dark = "rgb(" + c.map((v) => Math.round(v * 0.72)).join(",") + ")", main = "rgb(" + c.join(",") + ")";
        const path = () => {
          x.beginPath();
          S.pts.forEach((q, i) => (i ? x.lineTo(lx + q[0] * rx, ty + q[1] * ry) : x.moveTo(lx + q[0] * rx, ty + q[1] * ry)));
          if (S.pts.length === 1) x.lineTo(lx + S.pts[0][0] * rx + 0.1, ty + S.pts[0][1] * ry);
        };
        /* 흘러내린 방울: 층 사이에서 삐져나와 고인 띠 + 위가 넓고 끝이 둥근 물방울 (막대처럼 보이지 않게 — 점토 그림과 어울리게, 2026-12-25) */
        const drop = (d, grow) => {
          const X0 = lx + d.u * w * 0.5, y0 = ty + Math.sqrt(1 - d.u * d.u) * w * E * 0.5 - lw * 0.3, L = d.len * U_ + lw * 0.3;
          if (L < lw * 0.55) return;
          const r = Math.min(lw * 0.56, L * 0.5) + grow, n = lw * 0.3 + grow, a = lw * 1.05 + grow, y1 = y0 + L + grow;
          x.beginPath();
          x.moveTo(X0 - a, y0);
          x.bezierCurveTo(X0 - n, y0 + L * 0.3, X0 - n, y1 - r * 1.7, X0 - r, y1 - r);
          x.arc(X0, y1 - r, r, Math.PI, 0, true);
          x.bezierCurveTo(X0 + n, y1 - r * 1.7, X0 + n, y0 + L * 0.3, X0 + a, y0);
          x.closePath();
          x.fill();
        };
        if (S.drips.length) {
          x.save();
          x.strokeStyle = main;
          x.lineWidth = lw * 0.6;
          for (const d of S.drips) {
            if (d.len * U_ < lw * 0.25) continue;
            const th = Math.acos(clamp(d.u, -1, 1)), sp = (lw * 2.2) / Math.max(1, w * 0.5 * Math.max(0.35, Math.sin(th)));
            x.beginPath();
            x.ellipse(lx, ty, w * 0.5, w * E * 0.5, 0, Math.max(0.04, th - sp), Math.min(Math.PI - 0.04, th + sp));
            x.stroke();
          }
          x.fillStyle = dark;
          x.save();
          x.translate(lw * 0.1, lw * 0.16);
          for (const d of S.drips) drop(d, lw * 0.07);
          x.restore();
          x.fillStyle = main;
          for (const d of S.drips) drop(d, 0);
          x.fillStyle = "rgba(255,255,255,.5)";
          for (const d of S.drips) {
            const L = d.len * U_;
            if (L < lw * 1.1) continue;
            x.beginPath();
            x.ellipse(lx + d.u * w * 0.5 - lw * 0.16, ty + Math.sqrt(1 - d.u * d.u) * w * E * 0.5 + L - lw * 0.62, lw * 0.13, lw * 0.2, 0.3, 0, TAU);
            x.fill();
          }
          x.restore();
        }
        x.save();
        x.translate(lw * 0.1, lw * 0.22);
        x.strokeStyle = dark;
        x.lineWidth = lw;
        path();
        x.stroke();
        x.restore();
        x.strokeStyle = main;
        x.lineWidth = lw * 0.86;
        path();
        x.stroke();
        x.strokeStyle = "rgba(255,255,255,.4)";
        x.lineWidth = lw * 0.22;
        x.save();
        x.translate(-lw * 0.2, -lw * 0.22);
        path();
        x.stroke();
        x.restore();
      }
    }
    draw() {
      const x = this.x, W = this.W, H = this.H, k = this.k, t = this.t, p = this.phase, BW = this.BW, f = this.finger, h = this.held;
      this.kq = 0;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.globalAlpha = 1;
      x.clearRect(0, 0, W, H);
      if (this.shake > 0) x.translate(Math.sin(t * 71) * this.shake * 5, Math.cos(t * 83) * this.shake * 4);
      for (const a of this.an) this.drawAnimal(x, a, this.line);
      if (this.order && this.order.show && /^(enter|grill|grillEnd|move|stack)$/.test(p)) this.drawOrder(x);
      if (this.gK > 0.01) this.drawGrill(x);
      if (this.trayK > 0.01) this.drawTrays(x);
      if (this.sideK > 0.01) this.drawSides(x);
      // 접시와 햄버거
      if (this.pK > 0.01) {
        const dx = (1 - ease(this.pK)) * W * 0.9, B = this.B, eat = this.bk && /^(eat|full|laugh|photo|done)$/.test(p);
        this.drawPlate(x, this.cx + dx, this.base, BW, 1);
        if (!eat) {
          this.drawStack(x, this.cx + dx, this.base, BW, this.s);
          this.drawBun(x);
        } else if (B.st !== "gone") this.drawBaked(x);
        else if (this.crumbs)
          for (const c of this.crumbs) {
            this.crumbAt(c);
            const u = clamp((t - c.at) * 5, 0, 1), S = c.s * (0.4 + 0.6 * u) * (1 + 0.06 * Math.sin(t * 5 + c.u * 40)); // 부스러기 (톡 누르면 튀어 사라짐)
            x.globalAlpha = 0.3;
            x.drawImage(puff("60,35,15"), c.x - S * 0.7, c.y + S * 0.1, S * 1.4, S * 0.6);
            x.globalAlpha = 1;
            x.drawImage(puff(c.col, 0.62), c.x - S / 2, c.y - S / 2, S, S * 0.86);
            x.drawImage(puff("255,240,200", 0.2), c.x - S * 0.3, c.y - S * 0.36, S * 0.36, S * 0.3);
          }
      }
      // 날아가는 재료
      for (const q of this.flyers) {
        const [tx, ty] = this.top(), u = ease(clamp(q.t, 0, 1)), d = LAY[q.k], w1 = (d ? d.w : 0.3) * BW * this.s, w = lerp(q.w0, w1, u);
        const X = lerp(q.x0, q.k === "flag" ? tx : this.cx + q.off * BW * this.s, u), Y = lerp(q.y0, ty, q.arc ? u : u * u) - (q.arc ? Math.sin(u * Math.PI) * BW * 0.6 : 0);
        if (q.k === "patty") this.drawPatty(x, Math.max(q.p.a, q.p.b), X, Y, w, 1, Math.sin(u * Math.PI) * 0.3);
        else if (q.k === "flag") this.put(x, spr("flag", w * k), X, Y - w, 0, w);
        else this.drawLayer(x, q.k, X, Y, w, 1, (1 - u) * 0.4);
      }
      // 들고 있는 것
      if (h && f) {
        if (h.type === "food") {
          const w = LAY[h.k].w * BW * this.s * 1.08;
          if (f.far >= 16 && this.dropAt(h) === "stack" && this.open()) {
            // 여기서 놓으면 올라가요: 맨 위에 반짝이는 고리
            const [tx, ty, rx] = this.top();
            x.globalAlpha = 0.4 + 0.2 * Math.sin(t * 9);
            x.drawImage(puff("255,240,150"), tx - rx * 1.5, ty - rx * 0.7, rx * 3, rx * 1.4);
            x.globalAlpha = 0.75 + 0.25 * Math.sin(t * 9);
            x.strokeStyle = "#fff8c8";
            x.lineWidth = Math.max(5, BW * 0.03);
            x.beginPath();
            x.ellipse(tx, ty, rx * 1.12, rx * 1.12 * E * 1.25, 0, 0, TAU);
            x.stroke();
            x.globalAlpha = 1;
          }
          this.shadow(x, h.x, Math.min(this.H - 8, h.y + BW * 0.3), w * 0.8, 0.2);
          this.drawLayer(x, h.k, h.x, h.y - BW * 0.12, w, 1, Math.sin(t * 6) * 0.04);
        } else if (h.type === "sauce") this.drawBottle(x, h.k, h.x, h.y, f.far >= 16);
      }
      if (this.auto) {
        const a = this.auto, [sx, sy] = this.slots[a.i], [tx, ty, rx] = this.top(), u = a.t;
        const X = u < 0.25 ? lerp(sx, tx - rx * 0.85, ease(u / 0.25)) : u < 0.8 ? lerp(tx - rx * 0.85, tx + rx * 0.85, (u - 0.25) / 0.55) : lerp(tx + rx * 0.85, sx, ease((u - 0.8) / 0.2));
        const Y = u < 0.25 ? lerp(sy, ty, ease(u / 0.25)) : u < 0.8 ? ty : lerp(ty, sy, ease((u - 0.8) / 0.2));
        this.drawBottle(x, a.k, X, Y, u > 0.2 && u < 0.85, u >= 0.8 ? 1 - (u - 0.8) / 0.2 : Math.min(1, u / 0.2));
      }
      this.drawParts(x);
      this.drawGhost(x);
    }
    drawAnimal(x, a, floor) {
      if (a.in <= 0) return;
      const H = a.h, w = a.w, s = spr(a.k + "-" + a.pose, w * this.k), br = Math.sin(this.t * 2.1 + a.ph) * 0.013;
      const rise = a.in < 1 ? 1 - Math.pow(1 - a.in, 3) * (1 + 1.6 * a.in) : 1, cutoff = CUTOFF[a.pose], air = a.spin;
      x.save();
      if (!air && !cutoff && rise === 1) {
        x.globalAlpha = 0.45;
        x.drawImage(puff("70,28,8"), a.x + a.ox - w * 0.36, a.y - H * 0.07, w * 0.8, H * 0.15);
        x.globalAlpha = 1;
      }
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
        x.fillStyle = WHO[a.k].lid;
        x.beginPath();
        x.ellipse(0, -H * 0.02, w * 0.29, H * 0.09, 0, 0, TAU);
        x.fill();
      } else if (cutoff) x.drawImage(s, 0, s.height * 0.965, s.width, s.height * 0.02, -w / 2, -H * 0.03, w, H * 0.5); // 폴짝 뛰어도 몸이 이어져 보이게
      x.drawImage(s, -w / 2, -H, w, H);
      if (a.pose === "wait" && a.bl > 0 && Math.sin(a.bl * Math.PI) > 0.3)
        for (const e of WHO[a.k].eyes) {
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
    /** 주문 말풍선: 먹고 싶은 재료 그림 (올리면 초록 동그라미 표시) */
    drawOrder(x) {
      const a = this.main, od = this.order, side = a.seat ? -1 : 1, tall = this.tall, n = od.ks.length;
      od.pop = Math.min(1, od.pop + 0.08);
      const S = this.ah * (tall ? 0.42 : 0.44) * (1 - Math.pow(1 - od.pop, 3) * (1 - od.pop * 1.5)), b = 1 + 0.02 * Math.sin(this.t * 3);
      const bw = S * (n * 1.02 + 0.35), bh = S * 1.12;
      // 가로: 손님 옆(가운데 쪽), 세로: 손님 바로 아래 탁자 위 (머리 위는 좁아서 그림이 너무 작아짐)
      const X = clamp(a.x + side * (tall ? bw * 0.1 : a.w * 0.48 + bw * 0.52), bw * 0.52 + 4, this.W - bw * 0.52 - 4), Y = tall ? this.line + bh * 0.78 : Math.max(bh * 0.62, a.y - a.h * 0.84);
      x.save();
      x.translate(X, Y);
      x.scale(b, b);
      const body = (dx, dy, col) => {
        x.fillStyle = col;
        rr(x, -bw / 2 + dx, -bh / 2 + dy, bw, bh, bh * 0.42);
        x.fill();
        for (const [tx, ty, tr] of tall ? [[-side * bw * 0.22, -bh * 0.66, 0.11], [-side * bw * 0.28, -bh * 0.88, 0.065]] : [[-side * (bw * 0.5 + S * 0.08), bh * 0.36, 0.11], [-side * (bw * 0.5 + S * 0.26), bh * 0.56, 0.065]]) (x.beginPath(), x.arc(tx + dx, ty + dy, S * tr, 0, TAU), x.fill());
      };
      body(3, 5, "rgba(90,45,10,.28)");
      body(0, 0, "#fff9ea");
      od.ks.forEach((k, i) => {
        const cx = (i - (n - 1) / 2) * S * 1.02, done = od.done[k], u = done ? clamp((this.t - done) * 3, 0, 1) : 0, im = IMG[k], w = S * 0.88 * (1 + 0.25 * Math.sin(u * Math.PI)), h = (w * ih(im)) / iw(im);
        x.globalAlpha = done ? 0.8 : 1;
        x.drawImage(spr(k, w * this.k), cx - w / 2, -h / 2, w, h);
        x.globalAlpha = 1;
        if (done) {
          x.strokeStyle = "#3fae4a";
          x.lineWidth = S * 0.07;
          x.lineCap = "round";
          x.beginPath();
          x.arc(cx, 0, S * 0.44, -Math.PI / 2, -Math.PI / 2 + TAU * u);
          x.stroke();
        }
      });
      x.restore();
    }
    drawGrill(x) {
      const G = this.G, z = ease(clamp(this.gK, 0, 1)), dx = (1 - z) * -this.W * 0.9, w = G.w, im = IMG.griddle, hgt = (w * ih(im)) / iw(im), PW = this.PW, t = this.t, h = this.held;
      x.save();
      x.translate(dx, 0);
      const pan = (x, X, Y) => {
        this.shadow(x, X + w * 0.03, Y + hgt * 0.58, w * 1.1, 0.36);
        x.drawImage(spr("griddle", w * this.k), X - w / 2, Y - hgt * (162 / 400), w, hgt);
      };
      if (z > 0.999 && !(this.shake > 0)) {
        // 가만히 있는 철판: 그늘째 한 장으로 구워 픽셀에 맞춰 찍음 (화면에서 가장 큰 그림)
        const k = this.k, b = baked("G|" + w.toFixed(1) + "|" + k.toFixed(3), k, -w * 0.58, -hgt * 0.42, w * 0.62, hgt * 0.86, (g) => pan(g, 0, 0));
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.drawImage(b.c, Math.round((G.x + dx + b.x0) * k) - 1, Math.round((G.y + b.y0) * k) - 1);
        x.setTransform(k, 0, 0, k, 0, 0);
        x.translate(dx, 0);
      } else pan(x, G.x, G.y);
      // 날고기 접시
      if (this.patties.some((p) => p.state === "raw")) this.drawPlate(x, G.raw[0], G.raw[1], PW * 0.78, 1);
      // 뒤집개 (쉬는 자리)
      if (!this.tall || this.W > 500) {
        const u = this.spatT != null ? t - this.spatT : 9, wig = u < 0.6 ? Math.sin(u * 26) * (1 - u / 0.6) : 0; // 누르면 까딱까딱
        this.put(x, spr("spatula", PW * 0.5 * this.k), G.rest[0], G.rest[1] - PW * (0.3 + Math.abs(wig) * 0.12), 0.5 - wig * 0.5, PW * 0.5 * (1 + Math.abs(wig) * 0.12));
      }
      const order = [...this.patties].sort((a, b) => a.z - b.z);
      for (const p of order) {
        if (p.state === "gone") continue;
        const dn = p.up === "a" ? "b" : "a";
        let X, Y, sy = 1 - p.sq, c = p[p.up], w0 = PW, lift = 0;
        if (p.state === "raw") [X, Y] = h && h.p === p && h.type === "raw" ? [h.x, h.y] : this.rawAt(p), (w0 = PW * (h && h.p === p ? 1.08 : 0.95));
        else if (p.state === "in") {
          const u = ease(p.fly), [sx, sy_] = this.spot(p);
          X = lerp(p.from[0], sx, u);
          Y = lerp(p.from[1], sy_, u) - Math.sin(u * Math.PI) * PW * 0.5;
        } else {
          [X, Y] = this.spot(p);
          lift = p.z * PW;
          if (p.state === "air") {
            const cs = Math.cos(p.ang);
            sy *= Math.max(0.14, Math.abs(cs));
            if (p.ang > Math.PI * (p.turns - 0.5)) c = p[dn]; // 마지막 반 바퀴부터는 뒤집힌 면이 보임
          }
          if (p.press) sy *= 0.86;
        }
        // 다 익어 뒤집을 때: 반짝이는 고리
        if (p.state === "on" && p.ready) {
          x.globalAlpha = 0.5 + 0.4 * Math.sin(t * 7);
          x.strokeStyle = "#fff3b0";
          x.lineWidth = 5;
          x.beginPath();
          x.ellipse(X, Y - PW * 0.06, PW * 0.6, PW * 0.6 * E * 1.6, 0, 0, TAU);
          x.stroke();
          x.globalAlpha = 1;
        }
        if (p.state !== "raw") this.shadow(x, X + lift * 0.1, Y + PW * 0.1, PW * (1 - Math.min(0.5, p.z * 0.2)), 0.4 / (1 + p.z));
        this.drawPatty(x, c, X, Y - lift, w0, sy, p.state === "air" ? Math.sin(p.ang) * 0.12 : 0);
        // 옆면에 익은 색이 올라옴
        if (p.state === "on" && p[dn] > 0.15 && c < p[dn]) {
          x.save();
          x.beginPath();
          x.rect(X - w0, Y + w0 * 0.005, w0 * 2, w0);
          x.clip();
          this.drawPatty(x, p[dn], X, Y, w0, sy, 0);
          x.restore();
        }
      }
      x.restore();
    }
    drawTrays(x) {
      const z = this.trayK, sw = this.sw;
      this.trays.forEach((tr, i) => {
        if (!tr) return;
        const [sx, sy] = this.slots[i], dir = this.tall ? [0, 1] : [sx < this.cx ? -1 : 1, 0], X = sx + dir[0] * (1 - z) * sw * 2.6, Y = sy + dir[1] * (1 - z) * sw * 2.6, gone = (this.held && this.held.type === "sauce" && this.held.i === i && this.finger && this.finger.far >= 16) || (this.auto && this.auto.i === i);
        const paint = (x) => {
          if (tr.sauce) {
            const hgt = sw * 0.98, w = hgt * (160 / 360);
            this.shadow(x, w * 0.1, hgt * 0.46, w * 1.6, gone ? 0.15 : 0.35);
            if (!gone) x.drawImage(spr("b-" + tr.k, w * this.k), -w / 2, -hgt * 0.52, w, hgt);
          } else {
            const w = sw * 0.98, hgt = w * (280 / 320);
            this.shadow(x, w * 0.03, hgt * 0.4, w * 0.95, 0.36);
            x.drawImage(spr("i-" + tr.k, w * this.k), -w / 2, -hgt * 0.56, w, hgt);
          }
        };
        if (z > 0.999 && Math.abs(tr.sq) < 0.004 && Math.abs(tr.sv) < 0.05 && !(this.shake > 0)) {
          // 가만히 있는 통: 그늘째 한 장으로 구워 픽셀에 맞춰 찍음
          const k = this.k, b = baked("T|" + tr.k + "|" + (gone ? 1 : 0) + "|" + sw.toFixed(1) + "|" + k.toFixed(3), k, -sw * 0.62, -sw * 0.56, sw * 0.62, sw * 0.6, paint);
          x.setTransform(1, 0, 0, 1, 0, 0);
          x.drawImage(b.c, Math.round((X + b.x0) * k) - 1, Math.round((Y + b.y0) * k) - 1);
          x.setTransform(k, 0, 0, k, 0, 0);
          return;
        }
        x.save();
        x.translate(X, Y);
        x.scale(1 + tr.sq * 0.7, 1 - tr.sq);
        paint(x);
        x.restore();
      });
    }
    drawBottle(x, k, X, Y, on, a = 1) {
      const hgt = Math.max(64, this.sw * 0.95), w = hgt * (160 / 360), [tx, ty, rx] = this.top(), over = on && Math.abs(X - tx) < rx * 1.25 && this.phase === "stack";
      const ny = over ? Math.min(Y, ty - this.BW * 0.14) : Y; // 주둥이 끝
      x.save();
      x.globalAlpha = a;
      if (over) {
        // 짜는 줄기
        x.strokeStyle = "rgb(" + SAUCE[k].join(",") + ")";
        x.lineWidth = Math.max(3, this.BW * 0.035);
        x.lineCap = "round";
        x.beginPath();
        x.moveTo(X, ny);
        x.lineTo(X + Math.sin(this.t * 30) * 1.5, ty + Math.sin(this.t * 11) * 0.62 * rx * E);
        x.stroke();
      }
      x.translate(X, ny);
      x.rotate(Math.PI + (over ? Math.sin(this.t * 9) * 0.06 : 0.5));
      const q = over ? 1 + 0.06 * Math.sin(this.t * 30) : 1;
      x.drawImage(spr("b-" + k, w * this.k), (-w / 2) * (2 - q), 0, w * (2 - q), hgt * q);
      x.restore();
    }
    drawSides(x) {
      const z = ease(this.sideK), BW = this.BW;
      [["fries", 260 / 320, this.friesSv, 0.62], ["drink", 220 / 360, this.drinkSv, 0.7]].forEach(([n, ar, sv, hk], i) => {
        const [sx, sy] = this.sideAt[i], hgt = BW * hk, w = hgt * ar, Y = sy + (1 - z) * this.H * 0.6, sq = Math.sin(this.t * 30) * (sv || 0) * 0.012;
        this.shadow(x, sx + w * 0.06, Y, w * 1.4, 0.34 * z);
        x.save();
        x.translate(sx, Y);
        x.scale(1 + sq, 1 - sq);
        if (n === "fries" && this.fries < 3) {
          // 먹은 만큼 감자가 줄어듦: 위쪽을 조금 가림
          x.beginPath();
          x.rect(-w, -hgt * (0.5 + this.fries * 0.17), w * 2, hgt);
          x.clip();
        }
        x.drawImage(spr(n, w * this.k), -w / 2, -hgt, w, hgt);
        x.restore();
      });
    }
    /** 줄에 매달린 윗빵 */
    drawBun(x) {
      const b = this.bun, BW = this.BW;
      if (b.state !== "hang" && b.state !== "fall") return;
      const w = BW * this.s * (b.state === "hang" ? 0.92 : 1), X = this.cx + b.x + Math.sin(b.ang) * BW * 0.3, Y = b.y + (1 - Math.cos(b.ang)) * BW * 0.2, held = this.held && this.held.type === "bun";
      if (b.state === "hang" && !held) {
        x.strokeStyle = "#b98a5a";
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(this.cx + this.bunHome(), -6);
        x.lineTo(X, Y - w * 0.26);
        x.stroke();
        x.fillStyle = "#d9483a"; // 집게
        rr(x, X - w * 0.05, Y - w * 0.31, w * 0.1, w * 0.1, 4);
        x.fill();
        if (this.placed >= 4) {
          x.globalAlpha = 0.35 + 0.25 * Math.sin(this.t * 6);
          x.drawImage(puff("255,240,150"), X - w * 0.7, Y - w * 0.5, w * 1.4, w * 0.9);
          x.globalAlpha = 1;
        }
      }
      this.drawLayer(x, "bun-t", X, Y + w * 0.12, w, 1, b.ang * 0.6);
    }
    /** 먹는 중의 햄버거 (한 장으로 구운 것): 접시 ↔ 입 앞 */
    drawBaked(x) {
      const B = this.B, P = this.bkP, h = this.held, home = { x: this.cx, y: this.base, sc: (this.BW * this.s) / P.P };
      let X = home.x, Y = home.y, sc = home.sc;
      if (h && h.type === "burger" && this.finger && this.finger.far >= 16) (X = h.x), (Y = h.y + P.by * 0.25 * this.heldScale()), (sc = this.heldScale());
      else if (B.to && B.k > 0) {
        const T = B.to.fake ? { x: B.to.fake[0], y: B.to.fake[1], sc: B.to.fake[2] } : this.biteSpot(B.to), u = ease(B.k), F = B.st === "go" && B.from ? { x: B.from[0], y: B.from[1], sc: B.from[2] } : home;
        X = lerp(F.x, T.x, u);
        Y = lerp(F.y, T.y, u) - Math.sin(u * Math.PI) * this.BW * 0.35;
        sc = lerp(F.sc, T.sc, u);
      }
      B.hx = X;
      B.hy = Y;
      B.hs = sc;
      x.save();
      x.translate(X, Y);
      x.scale(sc * (1 + B.sq * 0.5), sc * (1 - B.sq));
      x.drawImage(this.bk, -P.cw / 2, -P.by);
      x.restore();
    }
    drawParts(x) {
      for (const q of this.parts) {
        const u = q.t / q.life, S = q.s * (1 + q.gro * u);
        x.globalAlpha = (q.a || 1) * (q.fade ? 1 - u : u > 0.7 ? (1 - u) / 0.3 : 1);
        if (q.heart) {
          x.fillStyle = "#ff6f7f";
          x.beginPath();
          x.moveTo(q.x, q.y + S * 0.35);
          x.bezierCurveTo(q.x - S * 0.9, q.y - S * 0.25, q.x - S * 0.35, q.y - S * 0.75, q.x, q.y - S * 0.25);
          x.bezierCurveTo(q.x + S * 0.35, q.y - S * 0.75, q.x + S * 0.9, q.y - S * 0.25, q.x, q.y + S * 0.35);
          x.fill();
        } else if (q.fryS) {
          x.save();
          x.translate(q.x, q.y);
          x.rotate(q.rot);
          x.fillStyle = "#f2c14a";
          rr(x, -S / 2, -S * 0.09, S, S * 0.18, S * 0.06);
          x.fill();
          x.restore();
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
      const n = Math.floor((this.idle - wait) / 2.2), u = ((this.idle - wait) % 2.2) / 2.2, e = ease(clamp(u * 1.25, 0, 1)), BW = this.BW;
      const mix = (a, b) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
      let P = null;
      if (p === "grill") {
        const raw = this.patties.find((q) => q.state === "raw"), on = this.patties.find((q) => q.state === "on" && q.ready) || this.patties.find((q) => q.state === "on");
        if (raw) P = mix(this.rawAt(raw), this.spot(raw));
        else if (on) {
          const s = this.spot(on);
          P = on.ready ? [s[0], s[1] - e * this.PW * 0.9] : [s[0], s[1] + Math.sin(u * TAU * 2) * 6];
        }
      } else if (p === "stack") {
        const od = this.order, want = od.ks.find((k) => !od.done[k]), b = this.bun;
        let i = this.trays.findIndex((tr) => tr && tr.k === want);
        if (i < 0 || n % 2) i = [0, 4, 2, 6, 1, 5, 3, 7][n % 8];
        if (b.state === "hang" && (this.placed >= 5 || (this.placed >= 3 && n % 2))) P = mix([this.cx + b.x, b.y], this.top());
        else if (this.trays[i]) P = mix(this.slots[i], this.top());
      } else if (p === "press") {
        const [tx, ty] = this.top();
        P = [tx, ty + BW * 0.1 + Math.abs(Math.sin(u * TAU * 1.5)) * -BW * 0.2];
      } else if (p === "eat" && this.B && this.B.st === "home" && !this.an.some((a) => a.busy)) P = mix([this.cx, this.base - BW * 0.3], this.main.mouth());
      if (!P) return;
      const S = clamp(BW * 0.4, 54, 96);
      x.globalAlpha = clamp(Math.min(u, 1 - u) * 8, 0, 1) * 0.95;
      KP.drawE(x, "👆", P[0] + S * 0.12, P[1] + S * 0.46, S, 0, "flat");
      x.globalAlpha = 1;
    }
    /** 느리면 화질 낮추기 (90장 가운데값이 24ms 보다 길 때) */
    watch(ms) {
      const F = this.frames;
      F.push(ms);
      if (F.length < 90) return;
      const m = F.sort((a, b) => a - b)[45];
      F.length = 0;
      if (m > 24 && !this.lite) this.lite = true; // 먼저 가벼운 그리기(가만히 있는 층은 구운 그림), 그래도 느리면 화질
      else if (m > 24 && this.q > 0.62) {
        this.q *= 0.84;
        this.size();
      }
    }
    dispose() {
      this.dead = true;
      this.rub.stop();
      this.host.removeEventListener("pointerdown", this.onHostDown, true);
      this.host.querySelectorAll(".bgrFlash,.bgrCard").forEach((e) => e.remove());
      [this.bg, this.cv, this.cam].forEach((e) => e.remove());
      this.cv.width = this.cv.height = 1;
      if (this.bk) this.bk.width = this.bk.height = 1;
      if (this.snap) this.snap.width = this.snap.height = 1;
      this.bk = this.snap = this.card = null;
      this.parts.length = 0;
    }
  }

  KP.game({
    id: "burger",
    icon: "🍔",
    badge: "NEW",
    name: "햄버거 가게",
    cat: "make",
    art: "clay",
    score: "🍔",
    bubble: false,
    setup(ctx) {
      KP.css("burger", `
        .bgrBox{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#b9743c;touch-action:none;user-select:none;-webkit-user-select:none;container-type:size}
        .bgrBg{position:absolute;left:0;top:0;background-size:100% 100%;transform-origin:0 0}
        .bgrCv{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
        @keyframes bgrRing{50%{transform:scale(1.09)}}
        .bgrCam{position:absolute;right:12px;top:12px;width:76px;height:76px;padding:0;border:0;border-radius:26px;background:linear-gradient(#fffaf0,#ffe3b8);box-shadow:0 6px 0 #c98d4f,0 10px 16px rgba(80,30,0,.3);font-size:42px;display:grid;place-items:center;transform:scale(0);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
        .bgrCam.on{transform:none}
        .bgrCam.on:active{transform:translateY(5px);box-shadow:0 1px 0 #c98d4f}
        .bgrCard{position:absolute;left:50%;top:48%;width:min(86cqw,calc((100cqh - 110px)*1.28),620px);border:0;padding:14px 14px 58px;background:#fffdf7;border-radius:14px;box-shadow:0 16px 36px rgba(60,20,0,.45),0 0 0 200vmax rgba(50,18,0,.38);transform:translate(-50%,-50%) rotate(-3deg);animation:bgrCard .6s cubic-bezier(.3,1.4,.5,1);transition:opacity .3s}
        .bgrCard.gone{opacity:0;pointer-events:none}
        .bgrCard img{display:block;width:100%;border-radius:6px}
        .bgrCard i{position:absolute;left:50%;bottom:-16px;width:86px;height:86px;margin-left:-43px;border-radius:50%;background:#ff7a3c;box-shadow:0 6px 0 #c64f17;display:grid;place-items:center;font-size:46px;font-style:normal;animation:bgrRing 1.1s ease-in-out infinite}
        @keyframes bgrCard{from{transform:translate(-50%,-160%) rotate(16deg)}}
        .bgrFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:bgrFlash .4s ease-out forwards}
        @keyframes bgrFlash{to{opacity:0}}
        .bgrFly{position:fixed;z-index:90;border-radius:14px;border:8px solid #fff;pointer-events:none}
        .bgrLoad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(255,250,240,.92);border-radius:999px;padding:.4em 1em;font-size:22px;white-space:nowrap}
      `);
      ctx.box = U.el("div", "bgrBox");
      ctx.body.appendChild(ctx.box);
    },
    async start(ctx) {
      const tok = (ctx.tok = (ctx.tok || 0) + 1), wait = U.el("div", "bgrLoad", KP.E("🍔") + " 준비 중");
      const wt = ctx.after(350, () => ctx.box.appendChild(wait));
      const who = Object.keys(WHO).flatMap((k) => POSES.map((p) => k + "-" + p));
      await Promise.all([loadArt(NAMES.concat(who, "bg-l", ctx.box.clientHeight > ctx.box.clientWidth * 1.05 ? "bg-p" : [])), KP.loadE(["👆"], "flat")]);
      ctx.cancel(wt);
      wait.remove();
      if (tok !== ctx.tok || !ctx._active) return;
      const s = (ctx.shop = new Shop(ctx, ctx.box));
      ctx.ro = new ResizeObserver(() => {
        if (ctx.shop !== s || (Math.abs(ctx.box.clientWidth - s.W) < 2 && Math.abs(ctx.box.clientHeight - s.H) < 2)) return;
        SPR.clear();
        BK.clear();
        s.size();
        s.step(0); // 빈 화면이 한 번 번쩍이지 않게 바로 그림
      });
      ctx.ro.observe(ctx.box);
      s.fresh();
      let last = 0;
      ctx.loop((dt, now) => {
        if (ctx.shop !== s || s.dead) return false;
        if (last) s.watch(now - last); // 크기를 바꾸면 캔버스가 비므로 꼭 그리기 전에
        last = now;
        s.step(Math.min(dt, 0.05));
      });
    },
    stop(ctx) {
      ctx.tok++;
      if (ctx.ro) ctx.ro.disconnect();
      if (ctx.shop) ctx.shop.dispose();
      ctx.ro = ctx.shop = null;
      ctx.box.querySelectorAll(".bgrLoad").forEach((e) => e.remove());
      IMG = {};
      SPR.clear();
      BK.clear();
    },
  });
})();
