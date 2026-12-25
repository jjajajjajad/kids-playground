/* 도미노 길 — 풀밭에 손가락으로 길을 쭉 그으면 점토 도미노가 줄지어 서고, 큰 단추를 누르면 처음부터 끝까지 차르르!
   - 틀리는 것이 없음: 도미노·장치는 '차례 목록(E)' 하나. 가까우면 넘어지며 다음 것을 치고, 멀면 별이 통통 튀어 건너감 → 어떻게 놓아도 끝까지 감
   - 넘어가는 장면은 물리가 아니라 '시간표'(plan): 각 조각이 넘어지기 시작하는 때(t0)를 미리 정하고, 기울기는 시간의 함수(tiltAt)
     → 느린 기기에서도 늘 같은 결과, 거꾸로 일어서기(다시 세우기)도 같은 표로 됨
   - 좌표: 세상 = 진짜 땅 위 자리(x 오른쪽, y 앞쪽), 도미노 키 = 100. 화면에는 비스듬히(px = x + y·SX, py = y·F − 높이) 그려 도미노 얼굴이 보임
   - 그림: assets/domino/<이름>.webp 가 오면 ART 목록에 이름을 적음(없는 파일을 부르면 404 가 점검에 걸리므로 목록으로 관리).
     그때까지는 있는 점토 그림(assets/clay, assets/blocks)과 코드로 그린 임시 그림. 규격은 tools/out/newgames4/phys/domino/order.md */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const ART = ["bell", "balloon", "drum", "box", "flag", "ball", "star", "slide", "stairs"]; // 그림팀이 넣은 파일 이름(확장자 없이): "bg", "bell", "balloon", "drum", "box", "flag", "ball", "star", "slide", "stairs"
  const SRC = {
    bell: "assets/clay/bell.webp", balloon: "assets/clay/balloon.webp", drum: "assets/clay/drum.webp", box: "assets/clay/wrapped-gift.webp",
    flag: "assets/blocks/d-flag.webp", ball: "assets/blocks/ball.webp", star: "assets/clay/star.webp", fly: "assets/clay/butterfly.webp",
    "bg-l": "assets/blocks/bg-l.webp", "bg-p": "assets/blocks/bg-p.webp",
  };
  ART.forEach((n) => (SRC[n] = "assets/domino/" + n + ".webp"));
  const AV = (n, a, b) => (ART.includes(n) ? a : b); // 크기·자리 수치: 진짜 그림(assets/domino)이면 a, 빌려 쓰는 그림이면 b
  // 배경: ar = 가로/세로, fy = 울타리 밑(풀밭이 시작되는 곳)의 높이 비율
  const BG = ART.includes("bg") ? { l: { k: "bg", ar: 4 / 3, fy: 0.36 }, p: { k: "bg", ar: 4 / 3, fy: 0.36 } } : { l: { k: "bg-l", ar: 1.5, fy: 0.668 }, p: { k: "bg-p", ar: 2 / 3, fy: 0.635 } };
  const COL = ["#f06a5e", "#ffa24f", "#ffd04f", "#8ac75e", "#5b9fe8", "#b48de4", "#ffa3b8"]; // 무지개 차례
  const FRIENDS = ["rabbit", "cat", "lion", "pig", "dog", "elephant"];
  const TRAY = ["bell", "balloon", "drum", "slide", "stairs", "flag", "box"];
  const GD = { // 장치: r = 차지하는 자리(반지름), dur = 움직이는 시간(초)
    bell: { r: 40, dur: 0.55 }, balloon: { r: 34, dur: 0.34 }, drum: { r: 46, dur: 0.5 }, slide: { r: 80, dur: 1.15 },
    stairs: { r: 76, dur: 1.0 }, flag: { r: 36, dur: 0.6 }, box: { r: 42, dur: 0.85 },
  };
  const MAXD = 60, MAXG = 8; // 도미노·장치 상한
  const DH = 100, DW = 54, DT = 16, SP = 50; // 도미노 키·폭·두께, 줄 간격
  const F = 0.6, SX = -0.3; // 앞뒤 눌림, 앞으로 올수록 왼쪽으로
  const REACH = 90; // 이만큼 떨어져 있으면 넘어지며 닿음(그보다 멀면 별이 건너감)
  const PI2 = Math.PI / 2;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const NB = 10, SH = {};
  /** 면이 빛(왼쪽 위 앞)을 보는 정도별 색 */
  function shades(c) {
    return (SH[c] = SH[c] || [...Array(NB + 1)].map((_, i) => {
      const t = i / NB, b = hex(c);
      return "rgb(" + (t > 0.6 ? mix(b, [255, 250, 232], ((t - 0.6) / 0.4) * 0.4) : mix(b, [88, 40, 70], ((0.6 - t) / 0.6) * 0.42)).join(",") + ")";
    }));
  }
  const IMG = {};
  let artWait = null;
  function loadArt() {
    if (artWait) return artWait;
    const L = Object.keys(SRC).map((k) => [k, SRC[k]]);
    ["bear", ...FRIENDS].forEach((s) => ["stand", "happy", "wave"].forEach((p) => L.push([s + "-" + p, "assets/clay/pose/" + s + "-" + p + ".webp"])));
    artWait = Promise.all(L.map(([k, src]) => new Promise((res) => {
      if (IMG[k]) return res();
      const im = new Image();
      im.onload = () => { IMG[k] = im; res(); };
      im.onerror = () => { artWait = null; res(); };
      im.src = src;
    })));
    return artWait;
  }

  KP.game({
    id: "domino",
    icon: "🎲",
    badge: "NEW",
    name: "도미노 길",
    cat: "make",
    bubble: false,
    art: "clay",
    setup(ctx) {
      KP.css("domino", `
        .dmn{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#8fc45c;touch-action:none;user-select:none;-webkit-user-select:none}
        .dmnCam{position:absolute;inset:0}
        .dmnBg{position:absolute;transform-origin:0 0;background:#8fc45c 0 0/100% 100% no-repeat;will-change:transform}
        .dmnCam canvas{position:absolute;inset:0;width:100%;height:100%}
        .dmnBtn{position:absolute;border:0;padding:0;cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s,opacity .25s;touch-action:manipulation;font-family:inherit;color:#fff;
          background:radial-gradient(circle at 35% 25%,var(--h),var(--m) 60%,var(--d));box-shadow:inset 0 3px 4px rgba(255,255,255,.55),inset 0 -6px 8px rgba(0,0,0,.14),0 5px 8px rgba(50,70,10,.35)}
        .dmnBtn:active{transform:scale(.9)}
        .dmnBtn img{pointer-events:none;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(90,30,0,.3))}
        .dmnBtn.off{opacity:0;pointer-events:none}
        .dmnGo{--h:#ffd98a;--m:#ff9a3d;--d:#ee6f25;width:var(--b);height:var(--b);right:10px;bottom:var(--gb)}
        .dmnGo img{width:74%;height:74%;margin-top:-16%}
        .dmnGo b{position:absolute;left:-4%;right:-4%;bottom:6%;font-size:calc(var(--b)*.25);font-weight:normal;line-height:1;text-align:center;text-shadow:0 2px 0 #b84a10,0 0 5px #b84a10,2px 0 0 #b84a10,-2px 0 0 #b84a10}
        .dmnGo.ready{animation:dmnP 1.5s ease-in-out infinite}
        .dmnGo.ready:active{animation:none;transform:scale(.9)}
        @keyframes dmnP{0%,60%,100%{transform:none}70%{transform:scale(1.1) rotate(-4deg)}80%{transform:scale(1.02) rotate(4deg)}90%{transform:scale(1.06)}}
        .dmnUndo{--h:#fff7e3;--m:#f3dfb4;--d:#d9b87a;width:var(--t);height:var(--t);left:10px;top:10px}
        .dmnUndo img{width:56%;height:56%}
        .dmnEnd{position:absolute;left:0;right:0;bottom:14px;display:flex;justify-content:center;align-items:flex-end;gap:clamp(12px,3.5vw,34px);pointer-events:none;transform-origin:50% 100%;transition:opacity .3s,transform .3s}
        .dmnEnd.off{opacity:0;visibility:hidden;transform:scale(.85)}
        .dmnEnd .dmnBtn{position:relative;pointer-events:auto;width:var(--e);height:var(--e)}
        .dmnEnd.off .dmnBtn{pointer-events:none}
        .dmnEnd .dmnBtn img{width:58%;height:58%}
        .dmnEnd .dmnBtn canvas{width:76%;height:76%;pointer-events:none}
        .dmnRise{--h:#d9f5b0;--m:#8ac75e;--d:#5e9f3a;--e:calc(var(--b)*1.0)!important}
        .dmnNew{--h:#efe2ff;--m:#c3a2f2;--d:#9a72d6}
        .dmnPic{--h:#d6ecff;--m:#7db4ee;--d:#4f8ebf}
        .dmnRise.ready{animation:dmnP 1.5s ease-in-out infinite}
        .dmnFlash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:dmnF .42s ease-out forwards}
        @keyframes dmnF{from{opacity:.9}to{opacity:0}}
        .dmnFly{position:fixed;z-index:60;border-radius:14px;border:5px solid #fff;box-shadow:0 8px 18px rgba(0,0,0,.3);pointer-events:none}
      `);
      const host = U.el("div", "dmn"), camEl = U.el("div", "dmnCam"), bg = U.el("div", "dmnBg"), cv = document.createElement("canvas");
      camEl.append(bg, cv);
      const go = U.btn('<img alt="" src="assets/clay/pose/bear-wave.webp"><b>톡!</b>', "dmnBtn dmnGo"), undo = U.btn(KP.ui("undo", "↩️", "flat"), "dmnBtn dmnUndo off");
      go.setAttribute("aria-label", "도미노 넘어뜨리기");
      undo.setAttribute("aria-label", "하나 되돌리기");
      const end = U.el("div", "dmnEnd off");
      const bNew = U.btn(KP.E("✨", "flat"), "dmnBtn dmnNew"), bRise = U.btn("", "dmnBtn dmnRise"), bPic = U.btn(KP.ui("camera", "📸", "flat"), "dmnBtn dmnPic");
      bNew.setAttribute("aria-label", "새로 하기");
      bRise.setAttribute("aria-label", "다시 세우기");
      bPic.setAttribute("aria-label", "사진 찍기");
      const riseIc = document.createElement("canvas");
      riseIc.width = riseIc.height = 160;
      bRise.appendChild(riseIc);
      end.append(bNew, bRise, bPic);
      host.append(camEl, undo, go, end);
      ctx.body.appendChild(host);
      const g = cv.getContext("2d");

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, K: 0.6, hpx: 60, ox: 0, oy: 0, ly: 0, d: 1, r: 1, port: false, lawn: { l: 0, t: 0, r: 1, b: 1 }, bg: { x: 0, y: 0, w: 1, h: 1, im: "" }, slots: [], trayY: 0, trayH: 60, base: { x: 0, y: 0, z: 1 } };
      const cam = { x: 0, y: 0, z: 1 };
      let E = []; // 차례 목록: {t:"d"|장치, x, y, ax, ay, c, s(묶음), pop, lk, t0, hit, thHit, thRest, set}
      let state = "off", T = 0, clock = 0, seq = [], grp = 0, colN = 0, round = 0;
      let runT = 0, total = 0, evs = [], evI = 0, hops = [], riseT = 0, riseStep = 0.04, front = 0;
      let fps = 60, dq = 0, lowRes = false, lagT = 0, lastDraw = 0, lastTouch = 0, lastTalk = -99, talked = "", shake = 0, punch = 0, wasCam = "", wasBg = "";
      let saved = false, saving = false, fullT = -9, trayOff = 0, pressAt = 0, backAt = 0, runFps = 0, runN = 0, runMin = 99, drawMs = 0, rate = 1, wasLow = false;
      let sprS = 1, trayC = null, trayKey = "";
      const drags = new Map(), parts = [];
      const friends = FRIENDS.map((k, i) => ({ k, i, x: 0, y: 0, hop: 0, hv: 0, happy: 0, wave: 0, show: true, seed: i * 1.7 }));
      const bear = { x: 0, y: 0, tx: 0, ty: 0, hop: 0, hv: 0, happy: 0, wave: 0, seed: 0.4, k: "bear" };
      const ghost = { on: false, a: 0, pts: [] };
      const fly = { x: 0, y: 0, t: 0 };
      const XX = {}; // 점검용 끄기 단추(dbg.XX): nf 친구, ng 장치, nd 도미노, nsh 그림자, ns 테두리, np 점, live 굽지 않고 그리기
      const isD = (e) => e.t === "d";
      const rad = (e) => (isD(e) ? DT / 2 : GD[e.t].r);
      const rdist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
      const nDom = () => E.reduce((n, e) => n + (isD(e) ? 1 : 0), 0);
      const Kz = () => V.K * cam.z;
      const PX = (x, y) => x + y * SX, PY = (y, z) => y * F - (z || 0);
      const sX = (px) => V.ox + (px - cam.x) * Kz(), sY = (py) => V.oy + (py - cam.y) * Kz();
      /** 화면 점 → 땅 위 자리 */
      const toW = (sx, sy) => { const py = (sy - V.oy) / Kz() + cam.y, px = (sx - V.ox) / Kz() + cam.x, y = py / F; return { x: px - y * SX, y }; };
      const scr = (e) => [sX(PX(e.x, e.y)), sY(PY(e.y))];
      const at = (t, fn) => seq.push({ t: clock + t, fn });
      const ease = (x) => { x = U.clamp(x, 0, 1); return x * x * (3 - 2 * x); };

      /** 말: 서로 자르지 않게 */
      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        if (t === talked && T - lastTalk < 2.5) return;
        lastTalk = T; talked = t;
        ctx.tell(t);
      }
      function talkNext(t, wait) {
        if (wait > 0 && KP.voice.busy()) at(0.08, () => talkNext(t, wait - 0.08));
        else talk(t, true);
      }

      /* ================= 소리 ================= */
      const PENTA = [0, 2, 4, 7, 9];
      const snd = {
        /** i 번째 조각의 높이(반음): 길수록 조금씩 올라감. 60개여도 두 옥타브 반 안쪽 */
        semi(i, n) { return i * Math.min(1, 30 / Math.max(1, n - 1)); },
        /** 도미노 딸깍: 나무 부딪는 소리 + 조금씩 올라가는 음 */
        click(i, n, v = 1) {
          const s = snd.semi(i, n), f = 392 * Math.pow(2, s / 12);
          const q = Math.round(s), oct = Math.floor(q / 12), deg = PENTA.reduce((b, d) => (Math.abs(d - (q - oct * 12)) < Math.abs(b - (q - oct * 12)) ? d : b), 0);
          A.note(261.63 * Math.pow(2, oct + deg / 12), { inst: "marimba", dur: 0.2, vol: 0.2 * v });
          A.tone(f * 2, { to: f * 1.4, dur: 0.045, vol: 0.09 * v, type: "triangle" });
          A.noise({ dur: 0.03, vol: 0.1 * v, bp: 1500 + s * 60, q: 1.6 });
        },
        thud() { A.kick({ vol: 0.55 }); A.noise({ dur: 0.14, vol: 0.12, lp: 600 }); },
        boing(f = 260) { A.tone(f, { to: f * 2.6, dur: 0.2, vol: 0.16, type: "triangle" }); },
        pop() { A.noise({ dur: 0.09, vol: 0.4, hp: 700 }); A.tone(320, { to: 70, dur: 0.12, vol: 0.3 }); },
        giggle(p = 1, when = 0) {
          for (let i = 0; i < 6; i++) {
            const f = (560 + (i % 2) * 70 - i * 14) * p;
            A.tone(f, { to: f * 0.78, dur: 0.085, vol: 0.08, type: "triangle", when: when + i * 0.105 });
          }
        },
        boom(v = 1) { A.kick({ vol: 0.5 * v }); A.noise({ dur: 0.5, vol: 0.16 * v, lp: 1600 }); A.noise({ dur: 0.9, vol: 0.05 * v, bp: 5200, q: 0.6, when: 0.08 }); },
        whistle() { A.tone(500, { to: 1900, dur: 0.32, vol: 0.07 }); },
      };

      /* ================= 화면 크기 ================= */
      function layout() {
        const W = host.clientWidth, H = host.clientHeight;
        if (!W || !H) return;
        V.W = W; V.H = H; V.port = W < H * 0.95;
        const low = !V.port && H < 420;
        V.hpx = V.port ? Math.min(W * 0.15, H * 0.09) : low ? H * 0.16 : Math.min(H * 0.115, W * 0.07);
        V.K = V.hpx / 100;
        V.trayH = V.port ? Math.max(56, Math.min(66, W / 6.4)) : low ? 56 : U.clamp(H * 0.12, 64, 92);
        V.ly = H * (V.port ? 0.38 : low ? 0.33 : 0.38);
        const bt = V.port ? Math.min(100, W * 0.25) : low ? 78 : Math.min(140, H * 0.19), tb = V.port ? 52 : low ? 48 : 60;
        host.style.setProperty("--b", bt + "px");
        host.style.setProperty("--t", tb + "px");
        host.style.setProperty("--e", Math.max(60, bt * 0.78) + "px");
        host.style.setProperty("--gb", (V.port ? V.trayH + 14 : 10) + "px");
        V.bt = bt; V.goX = W - bt - 10 - V.hpx * 0.45; V.goY = H - (V.port ? V.trayH + 14 : 10) - bt - 6;
        V.lawn = { l: 10 + V.hpx * 0.3, r: W - 10 - V.hpx * 0.3, t: V.ly + V.hpx * 0.75, b: H - V.trayH - 12 };
        V.ox = W / 2; V.oy = (V.lawn.t + V.lawn.b) / 2;
        V.d = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][dq]);
        small.clear();
        sprS = V.K * Math.min(V.d, 1.25) * 1.3; // 구워 두는 도미노 그림의 크기(큰 장면에서 다가가도 덜 흐리게)
        setRes();
        // 배경: 울타리 밑이 풀밭 선(ly)에 오고 화면을 다 덮게
        const pic = BG[V.port ? "p" : "l"], bh = Math.max(V.ly / pic.fy, (H - V.ly) / (1 - pic.fy), W / pic.ar), bw = bh * pic.ar;
        V.bg = { x: (W - bw) / 2, y: V.ly - pic.fy * bh, w: bw, h: bh, im: pic.k };
        bg.style.backgroundImage = 'url("' + SRC[pic.k] + '")';
        [["left", V.bg.x], ["top", V.bg.y], ["width", bw], ["height", bh]].forEach(([n, v]) => (bg.style[n] = v + "px"));
        wasBg = "?";
        // 재료 선반: 가로는 단추 왼쪽까지, 세로는 맨 아래 한 줄
        const tw = V.port ? W - 12 : W - bt - 36, n = TRAY.length, s = Math.min(V.trayH - 4, tw / n), x0 = (V.port ? W / 2 : (W - bt - 24) / 2) - (s * n) / 2;
        V.trayY = H - V.trayH;
        V.slots = TRAY.map((k, i) => ({ k, x: x0 + s * (i + 0.5), y: H - V.trayH / 2, s, wig: -9 }));
        V.plank = { x: x0 - 8, w: s * n + 16 };
        fitView(true);
        // 구경하는 친구들: 풀밭 맨 뒤(울타리 앞)
        const fx = V.port ? [0.1, 0.36, 0.64, 0.9] : low ? [0.06, 0.26, 0.5, 0.74, 0.94] : [0.06, 0.2, 0.37, 0.63, 0.8, 0.94];
        const keep = cam.x + "," + cam.y + "," + cam.z;
        Object.assign(cam, { x: 0, y: 0, z: 1 });
        friends.forEach((f, i) => { f.show = i < fx.length; if (f.show) Object.assign(f, toW(fx[i] * W, V.ly + V.hpx * (0.18 + (i % 2) * 0.16))); });
        makeGhost();
        const c = keep.split(",").map(Number);
        Object.assign(cam, state === "run" ? { x: c[0], y: c[1], z: c[2] } : V.base);
        bearHome(true);
        drawRiseIcon();
      }
      function setRes() {
        const q = V.d * (lowRes && (state === "run" || state === "fin") ? 0.7 : 1), w = Math.round(V.W * q), h = Math.round(V.H * q);
        V.r = q;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      }
      /** 만든 것이 풀밭 안에 다 보이게(돌린 화면에서 넘칠 때만 작아짐) */
      function fitView(snap) {
        const L0 = (V.lawn.l - V.ox) / V.K, R0 = (V.lawn.r - V.ox) / V.K, T0 = (V.lawn.t - V.oy) / V.K, B0 = (V.lawn.b - V.oy) / V.K;
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        E.forEach((e) => { const px = PX(e.x, e.y), py = PY(e.y); l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py); });
        if (!E.length || (l >= L0 - 4 && r <= R0 + 4 && t >= T0 - 4 && b <= B0 + 4)) V.base = { x: 0, y: 0, z: 1 };
        else {
          const z = U.clamp(Math.min((R0 - L0) / (r - l + 40), (B0 - T0) / (b - t + 40)), 0.4, 1);
          V.base = { x: (l + r) / 2 - (L0 + R0) / 2 / z, y: (t + b) / 2 - (T0 + B0) / 2 / z, z };
        }
        if (snap) Object.assign(cam, V.base);
      }
      /** 친구가 보여 주는 길: 풀밭을 가로지르는 물결 */
      function makeGhost() {
        const L = V.lawn, pts = [], n = 80;
        let last = null;
        for (let i = 0; i <= n; i++) {
          const u = i / n, w = toW(L.l + (L.r - L.l) * (0.16 + u * 0.68), (L.t + L.b) / 2 + Math.sin(u * Math.PI * 2) * (L.b - L.t) * 0.2);
          if (!last || rdist(last, w) >= SP) { pts.push(w); last = w; }
          if (pts.length >= 14) break;
        }
        ghost.pts = pts;
      }
      function bearHome(snap) {
        const e = E[0];
        let p;
        if (e) p = { x: e.x - e.ax * (rad(e) + 88), y: e.y - e.ay * (rad(e) + 88) - 6 };
        else p = ghost.pts[0] ? { x: ghost.pts[0].x - 95, y: ghost.pts[0].y - 10 } : { x: 0, y: 0 };
        if (state !== "run") { const sx = U.clamp(sX(PX(p.x, p.y)), V.hpx * 0.8, V.W - V.hpx * 0.8), sy = U.clamp(sY(PY(p.y)), V.lawn.t - V.hpx * 0.3, V.lawn.b); p = toW(sx, sy); }
        bear.tx = p.x; bear.ty = p.y;
        if (snap) { bear.x = p.x; bear.y = p.y; }
      }

      /* ================= 차례 목록 ================= */
      const linked = (a, b) => rdist(a, b) - rad(a) - rad(b) <= REACH;
      /** 이웃과 이어졌는지·어느 쪽으로 넘어질지 */
      function relink() {
        E.forEach((e, i) => {
          const n = E[i + 1], p = E[i - 1];
          e.lk = !!(n && linked(e, n));
          let dx = 0, dy = 0;
          if (e.lk) { dx = n.x - e.x; dy = n.y - e.y; }
          else if (p && p.lk) { dx = e.x - p.x; dy = e.y - p.y; }
          else if (n) { dx = n.x - e.x; dy = n.y - e.y; }
          else if (p) { dx = e.x - p.x; dy = e.y - p.y; }
          const l = Math.hypot(dx, dy);
          if (l > 1) { e.ax = dx / l; e.ay = dy / l; }
        });
        bearHome(false);
      }
      function save() {
        const r = (v) => Math.round(v * 10) / 10;
        KP.store.set("domino:course", { v: 1, e: E.map((e) => [e.t, r(e.x), r(e.y), Math.round(e.ax * 1000), Math.round(e.ay * 1000), e.c, e.s]) });
      }
      function restore() {
        const o = KP.store.get("domino:course", null), L = o && Array.isArray(o.e) ? o.e : [];
        E = L.filter((a) => Array.isArray(a) && (a[0] === "d" || GD[a[0]]) && isFinite(a[1]) && isFinite(a[2])).slice(0, MAXD + MAXG)
          .map((a) => ({ t: a[0], x: +a[1], y: +a[2], ax: (+a[3] || 1000) / 1000, ay: (+a[4] || 0) / 1000, c: (+a[5] || 0) % COL.length, s: +a[6] || 0, pop: -9, seed: Math.random() * 6 }));
        grp = E.reduce((m, e) => Math.max(m, e.s), 0);
        colN = E.length ? E.reduce((m, e, i) => (isD(e) ? i : m), 0) + 1 : 0;
        colN = nDom();
        relink();
      }
      function changed() { relink(); save(); ui(); }
      function ui() {
        const b = state === "build";
        go.classList.toggle("off", !b);
        undo.classList.toggle("off", !b || !E.length);
        go.classList.toggle("ready", b && (E.length >= 3 || ghost.on));
        end.classList.toggle("off", state !== "end");
        if (b) ctx.hint(E.length >= 2 ? () => go : null, "눌러 봐요!");
        else if (state === "end") ctx.hint(() => bRise);
        else ctx.hint(null);
      }
      /** 그 자리에 도미노를 세움(겹치면 안 세움) */
      function placeDom(w, s) {
        if (nDom() >= MAXD) { full(); return null; }
        for (const e of E) if (rdist(e, w) < (isD(e) ? SP * 0.62 : GD[e.t].r + 12)) return null;
        const e = { t: "d", x: w.x, y: w.y, ax: 1, ay: 0, c: colN++ % COL.length, s, pop: T, seed: Math.random() * 6 };
        let li = -1; // 같은 줄(한 번 그은 것)끼리는 차례가 붙어 있게 — 두 손가락으로 같이 그어도 줄이 섞이지 않음
        for (let i = E.length - 1; i >= 0; i--) if (E[i].s === s) { li = i; break; }
        if (li >= 0 && li < E.length - 1) E.splice(li + 1, 0, e); else E.push(e);
        relink();
        snd.click(nDom() - 1, Math.max(nDom(), 24), 0.9);
        puff(PX(e.x, e.y), PY(e.y), 2, 0.5);
        if (E.length === 1) bearHome(false);
        return e;
      }
      function full() {
        if (T - fullT < 1.2) return;
        fullT = T; A.sfx("tick"); U.replay(go, "jump"); talk("눌러 봐요!");
      }
      /** 장치를 길에 끼움: 그 자리의 도미노는 비키고, 가까운 조각 바로 뒤 차례로 */
      function placeGadget(k, w, s) {
        if (E.filter((e) => !isD(e)).length >= MAXG) { full(); return null; }
        const r = GD[k].r;
        if (E.some((e) => !isD(e) && rdist(e, w) < r + GD[e.t].r - 6)) return null; // 다른 장치와 겹침
        let idx = -1;
        for (let i = E.length - 1; i >= 0; i--) if (isD(E[i]) && rdist(E[i], w) < r + 14) { idx = i; puff(PX(E[i].x, E[i].y), PY(E[i].y, 50), 4, 0.9); E.splice(i, 1); }
        if (idx < 0) {
          let best = 170;
          E.forEach((e, i) => { const d = rdist(e, w) - rad(e); if (d < best) { best = d; idx = i + 1; } });
          if (idx < 0) idx = E.length;
        }
        const e = { t: k, x: w.x, y: w.y, ax: 1, ay: 0, c: 0, s, pop: T, seed: Math.random() * 6 };
        E.splice(idx, 0, e);
        A.sfx("drop"); A.note(["E5", "G5", "C6"][U.rand(3)], { inst: "marimba", dur: 0.25, vol: 0.22 });
        puff(PX(w.x, w.y), PY(w.y), 6, 0.9);
        changed();
        return e;
      }
      /** 톡만 누른 장치는 길 끝에 저절로 */
      function autoGadget(k) {
        const L = V.lawn, last = E[E.length - 1], inLawn = (w) => { const p = [sX(PX(w.x, w.y)), sY(PY(w.y))]; const m = Math.max(20, GD[k].r * Kz() * 0.9); return p[0] > L.l + m && p[0] < L.r - m && p[1] > L.t + 4 && p[1] < L.b - 4 && !(p[0] > V.goX - 20 && p[1] > V.goY - 10); };
        let w = null;
        if (last) {
          const d = rad(last) + GD[k].r + 44, base = Math.atan2(last.ay, last.ax);
          for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
            const c = { x: last.x + Math.cos(base + da) * d, y: last.y + Math.sin(base + da) * d };
            if (inLawn(c) && !E.some((e) => !isD(e) && rdist(e, c) < GD[k].r + GD[e.t].r)) { w = c; break; }
          }
        }
        for (let n = 0; !w && n < 30; n++) {
          const c = toW(U.randf(L.l + 40, L.r - 40), U.randf(L.t + 10, L.b - 10));
          if (inLawn(c) && !E.some((e) => rdist(e, c) < GD[k].r + rad(e) + 20)) w = c;
        }
        return w ? placeGadget(k, w, ++grp) : null;
      }
      function undoLast() {
        if (state !== "build" || !E.length) return;
        const s = E.reduce((m, e) => Math.max(m, e.s), 0);
        E.filter((e) => e.s === s).forEach((e) => puff(PX(e.x, e.y), PY(e.y, 50), 3, 0.8));
        E = E.filter((e) => e.s !== s);
        colN = nDom();
        A.sfx("slide"); A.sfx("pop");
        changed();
      }

      /* ================= 손가락 ================= */
      function pos(e) { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * V.W, ((e.clientY - r.top) / r.height) * V.H]; }
      const inLawnS = (x, y) => { // 풀밭 안으로(큰 단추 밑은 빼고)
        x = U.clamp(x, V.lawn.l, V.lawn.r); y = U.clamp(y, V.lawn.t, V.lawn.b);
        if (x > V.goX && y > V.goY) { if (x - V.goX < y - V.goY) x = V.goX; else y = V.goY; }
        return [x, y];
      };
      function gadgetAt(x, y) {
        let best = null, bd = 1e9;
        E.forEach((e) => {
          if (isD(e)) return;
          const [ex, ey] = scr(e), h = 130 * Kz(), d = Math.hypot(x - ex, y - (ey - h * 0.45));
          if (Math.abs(x - ex) < Math.max(26, GD[e.t].r * Kz() * 1.1) && y < ey + 14 && y > ey - h && d < bd) { bd = d; best = e; }
        });
        return best;
      }
      function down(e) {
        A.unlock && A.unlock();
        const [x, y] = pos(e);
        lastTouch = T;
        if (state === "run" || state === "fin" || state === "end") { const w = [(x - V.ox) / Kz() + cam.x, (y - V.oy) / Kz() + cam.y]; burst(w[0], w[1], 5, 160, true); A.sfx("sparkle"); return; }
        if (state !== "build" || drags.size >= 2) return;
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        if (ghost.on) { ghost.on = false; ui(); }
        const sl = y > V.trayY - 4 ? V.slots.find((q) => Math.abs(x - q.x) < q.s / 2) : null;
        if (sl) { drags.set(e.pointerId, { kind: "g", k: sl.k, x, y, x0: x, y0: y, from: "tray", moved: false }); sl.wig = T; A.sfx("pick"); return; }
        if (y > V.trayY - 4) return;
        const hg = gadgetAt(x, y);
        if (hg) { drags.set(e.pointerId, { kind: "g", k: hg.t, el: hg, x, y, x0: x, y0: y, from: "field", moved: false }); hg.pv = T; A.sfx("pick"); return; }
        const w = toW(...inLawnS(x, y)), D = { kind: "s", last: w, s: ++grp, n: 0 };
        drags.set(e.pointerId, D);
        const near = E.find((q) => isD(q) && rdist(q, w) < SP * 0.5);
        if (near) { near.pop = T; snd.click(E.filter(isD).indexOf(near), Math.max(nDom(), 24), 0.8); }
        else if (placeDom(w, D.s)) D.n++;
      }
      function move(e) {
        const D = drags.get(e.pointerId);
        if (!D || state !== "build") return;
        const [x, y] = pos(e);
        lastTouch = T;
        if (D.kind === "g") {
          D.x = x; D.y = y;
          if (!D.moved && Math.hypot(x - D.x0, y - D.y0) > 9) {
            D.moved = true;
            if (D.el) { D.idx = E.indexOf(D.el); E.splice(D.idx, 1); relink(); }
          }
          return;
        }
        const w = toW(...inLawnS(x, y));
        let d = rdist(D.last, w), guard = 0;
        while (d >= SP && guard++ < 12) {
          D.last = { x: D.last.x + ((w.x - D.last.x) * SP) / d, y: D.last.y + ((w.y - D.last.y) * SP) / d };
          if (placeDom(D.last, D.s)) D.n++;
          d = rdist(D.last, w);
        }
      }
      function up(e) {
        const D = drags.get(e.pointerId);
        if (!D) return;
        drags.delete(e.pointerId);
        if (state !== "build") return;
        if (D.kind === "s") { if (D.n) changed(); return; }
        if (!D.moved) {
          if (D.from === "tray" && e.type !== "pointercancel") { if (!autoGadget(D.k)) A.sfx("tick"); }
          else if (D.el) preview(D.el);
          return;
        }
        const ly = D.y - V.hpx * 0.5, ok = e.type !== "pointercancel" && D.y < V.trayY - 6 && D.x > 0 && D.x < V.W;
        const el = ok ? placeGadget(D.k, toW(...inLawnS(D.x, ly)), D.el ? D.el.s : ++grp) : null;
        if (!el) {
          if (D.el && e.type === "pointercancel") { E.splice(Math.min(D.idx, E.length), 0, D.el); }
          else if (ok && D.el) { // 겹쳐서 못 놓음 → 제자리로
            E.splice(Math.min(D.idx, E.length), 0, D.el);
          }
          A.sfx("slide");
          changed();
        }
      }
      /** 놓인 장치를 톡: 소리만 살짝 */
      function preview(e) {
        e.pv = T;
        if (e.t === "bell") A.note("G6", { inst: "bell", dur: 0.8, vol: 0.2 });
        else if (e.t === "drum") { A.kick({ vol: 0.5 }); A.tone(170, { to: 90, dur: 0.2, vol: 0.2, type: "triangle" }); }
        else if (e.t === "balloon") snd.boing(420);
        else if (e.t === "stairs") ["C5", "E5", "G5"].forEach((n, i) => A.note(n, { inst: "marimba", dur: 0.2, vol: 0.2, when: i * 0.09 }));
        else A.sfx("boing");
      }
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      host.addEventListener("pointerdown", () => (pressAt = performance.now()), true);
      const meant = (e) => !e.isTrusted || e.pointerType === "" || pressAt >= backAt; // 장면이 바뀌는 동안 누르고 있던 손가락은 새 단추를 누른 것이 아님
      ctx.tap(go, (e) => meant(e) && start());
      ctx.tap(undo, (e) => meant(e) && undoLast());
      ctx.tap(bRise, (e) => meant(e) && rise());
      ctx.tap(bNew, (e) => meant(e) && fresh());
      ctx.tap(bPic, (e) => meant(e) && photo());

      /* ================= 차르르! ================= */
      /** 시간표: 조각마다 넘어지기 시작하는 때·기울기 */
      function plan(again) {
        relink();
        const N = E.length, nd = nDom();
        let base = U.clamp(4.2 / Math.max(1, nd), 0.085, 0.36), t = 0;
        if (!again) { // 길면 도미노 간격을 줄여 넘어가는 장면을 8.5초 안쪽으로(장치·별이 쓰는 시간은 그대로)
          plan(true);
          const sd = E.reduce((a, e) => a + (isD(e) && e.lk ? e.hit : 0), 0);
          if (total > 8 && sd > 0) base *= Math.max(0.4, (8 - (total - sd)) / sd);
        }
        evs = []; hops = [];
        E.forEach((e, i) => {
          e.sr = null;
          const n = E[i + 1], d = n ? rdist(e, n) : 0, gap = n ? d - rad(e) - rad(n) : 0;
          e.t0 = t;
          if (isD(e)) {
            let iv = base * (1.35 - 0.55 * (N > 1 ? i / (N - 1) : 0));
            if (N - i <= 3 && nd > 5) iv *= 1.7; // 마지막은 천천히
            e.hit = e.lk ? iv : 0.34;
            e.thHit = e.lk ? Math.asin(U.clamp(gap / DH, 0.18, 0.98)) : PI2;
            e.thRest = !e.lk ? PI2 : isD(n) ? Math.max(e.thHit, Math.acos(U.clamp(DT / d, 0, 1))) : e.thHit + 0.05;
            e.set = e.lk ? Math.max(0.24, iv * 2) : 0.34;
            if (!e.lk) evs.push({ t: t + e.hit, fn: () => { snd.thud(); shake = Math.max(shake, i === N - 1 ? 9 : 4); puff(PX(e.x + e.ax * 60, e.y + e.ay * 60), PY(e.y + e.ay * 60), 5, 0.9); } });
          } else e.hit = GD[e.t].dur;
          evs.push({ t, fn: () => fire(e, i) });
          t += e.hit;
          if (n && !e.lk) { // 멀리 있는 다음 조각으로 별이 통통
            const tf = 0.34 + d / 2400, from = isD(e) ? { x: e.x + e.ax * 70, y: e.y + e.ay * 70, z: 20 } : e.t === "slide" ? { x: e.x + (e.ax < 0 ? -128 : 128), y: e.y, z: 22 } : { x: e.x, y: e.y, z: 90 };
            const h = { t0: t, t1: t + tf, a: from, b: { x: n.x, y: n.y, z: isD(n) ? 80 : 110 }, h: 90 + d * 0.22 };
            hops.push(h);
            evs.push({ t, fn: () => { snd.boing(300 + Math.random() * 80); } });
            evs.push({ t: t + tf, fn: () => { A.sfx("pop"); burst(PX(n.x, n.y), PY(n.y, h.b.z), 5, 140, true); } });
            t += tf;
          }
        });
        total = t;
        evs.sort((a, b) => a.t - b.t);
        evI = 0;
      }
      /** 조각 하나가 넘어지기(움직이기) 시작 */
      function fire(e, i) {
        front = i;
        friends.concat(bear).forEach((f) => { if (f.show !== false && f.hop <= 0 && Math.hypot(f.x - e.x, f.y - e.y) < 330) { f.hv = 260; f.hop = 0.01; f.happy = 1.1; } });
        if (isD(e)) { snd.click(E.slice(0, i).filter(isD).length, nDom()); if (!lowRes) puff(PX(e.x, e.y), PY(e.y), 1, 0.5); return; }
        const px = PX(e.x, e.y), py = PY(e.y), k = e.t;
        punch = Math.max(punch, 0.5);
        if (k === "bell") { A.note("G6", { inst: "bell", dur: 1.4, vol: 0.3 }); A.note("C7", { inst: "bell", dur: 1, vol: 0.13, when: 0.02 }); burst(px, py - 90, 6, 170, true); }
        else if (k === "balloon") { evs.push({ t: e.t0 + 0.07, fn: () => { snd.pop(); burst(px, py - 150, lowRes ? 10 : 18, 330); shake = Math.max(shake, 5); } }); evs.sort((a, b) => a.t - b.t); }
        else if (k === "drum") { A.kick({ vol: 0.7 }); A.noise({ dur: 0.18, vol: 0.15, lp: 900 }); A.tone(170, { to: 90, dur: 0.25, vol: 0.3, type: "triangle" }); shake = Math.max(shake, 5); burst(px, py - 80, 5, 200, true); }
        else if (k === "slide") { A.sfx("whoosh"); A.tone(1150, { to: 330, dur: 0.62, vol: 0.1, type: "triangle", when: 0.15 }); }
        else if (k === "stairs") ["C5", "E5", "G5", "C6"].forEach((n, j) => { A.note(n, { inst: "marimba", dur: 0.3, vol: 0.28, when: 0.08 + j * 0.2 }); A.noise({ dur: 0.03, vol: 0.08, bp: 1800, q: 1.6, when: 0.08 + j * 0.2 }); });
        else if (k === "flag") { ["G4", "C5", "E5", "G5"].forEach((n, j) => A.note(n, { inst: "bell", dur: j === 3 ? 0.6 : 0.2, vol: 0.2, when: j * 0.1 })); burst(px + 20, py - 120, lowRes ? 8 : 14, 260); }
        else if (k === "box") {
          snd.whistle();
          evs.push({ t: e.t0 + 0.3, fn: () => { snd.boom(0.8); shake = Math.max(shake, 8); for (let j = 0; j < 3; j++) burst(px + (j - 1) * 90, py - 230 - (j % 2) * 70, lowRes ? 9 : 16, 300, j === 1); } });
          evs.sort((a, b) => a.t - b.t);
        }
      }
      function tiltAt(e, tt) {
        if (tt <= 0) return 0;
        if (tt < e.hit) { const k = tt / e.hit; return e.thHit * k * k; }
        const x = Math.min(1, (tt - e.hit) / e.set);
        if (e.thHit >= PI2 - 0.01) return PI2 - 0.13 * Math.abs(Math.sin(x * Math.PI * 2)) * (1 - x); // 바닥에 쿵, 통통
        return e.thHit + (e.thRest - e.thHit) * (1 - (1 - x) * (1 - x));
      }
      function start() {
        if (state !== "build") return;
        drags.clear();
        if (!E.length) return autoBuild();
        plan();
        state = "run"; runT = -0.95; saved = false; shake = 0; runFps = 0; runN = 0; runMin = 99; lagT = 0; drawMs = 0; wasLow = false;
        rate = U.clamp(total / 7.5, 1, 1.6); // 장치가 많아 길어지면 조금 빠르게 돌림
        ghost.on = false;
        ui();
        A.sfx("select");
        talk("출발!", true);
        bear.happy = 0.9; bear.hv = 300; bear.hop = 0.01;
        at(0.55, () => { bear.hv = 220; bear.hop = 0.01; });
      }
      /** 아무것도 안 세웠으면 친구가 길을 세워 줌 */
      function autoBuild() {
        state = "auto"; ghost.on = false; ui();
        const s = ++grp;
        ghost.pts.forEach((w, i) => at(0.1 + i * 0.075, () => { if (state === "auto") placeDom(w, s); }));
        at(0.1 + ghost.pts.length * 0.075 + 0.35, () => { if (state !== "auto") return; state = "build"; save(); start(); });
      }
      function finale() {
        state = "fin";
        setRes();
        const n = lowRes ? 6 : 10;
        for (let i = 0; i < n; i++) at(0.1 + i * 0.27, () => {
          const x = (0.12 + ((i * 0.37) % 0.76)) * V.W, y = U.randf(0.08, 0.5) * V.H;
          burstS(x, y, lowRes ? 16 : 30);
          snd.boom(0.55 + Math.random() * 0.3); A.sfx("sparkle");
          shake = Math.max(shake, 5);
        });
        friends.concat(bear).forEach((f, i) => { f.happy = 3.6; at(0.1 + i * 0.09, () => { f.hv = 330; f.hop = 0.01; }); at(1.2 + i * 0.07, () => { f.hv = 300; f.hop = 0.01; }); at(2.3 + i * 0.05, () => { f.hv = 280; f.hop = 0.01; }); });
        for (let i = 0; i < (lowRes ? 24 : 44); i++) parts.push({ scr: true, x: Math.random() * V.W, y: -20 - Math.random() * V.H * 0.5, vx: U.randf(-30, 30), vy: U.randf(150, 260), g: 0, t: 0, life: 3.1, r: U.randf(4, 7), col: U.pick(COL), conf: Math.random() * 6 });
        snd.giggle(1.2, 0.5); snd.giggle(0.9, 1.3); snd.giggle(1.4, 2.1);
        ["C5", "E5", "G5", "C6", "E6"].forEach((nn, i) => A.note(nn, { inst: "bell", dur: 0.5, vol: 0.2, when: 0.1 + i * 0.11 }));
        at(0.5, () => talkNext(U.pick(["우와, 대단해!", "최고!", "멋져요!", "우와아!", "짜잔!"]), 1));
        at(3.1, over);
      }
      async function over() {
        if (state !== "fin") return;
        round++;
        const sess = ctx._session;
        if (round % 3 === 0 || (KP.lastRoundWaiting && KP.lastRoundWaiting())) {
          state = "party";
          if ((await ctx.win({ noLevel: true })) === false || ctx._session !== sess) return;
        }
        state = "end"; backAt = performance.now(); lowRes = false; setRes();
        bPic.innerHTML = KP.ui("camera", "📸", "flat");
        bRise.classList.add("ready");
        ui();
      }
      /** 다시 세우기: 끝에서부터 거꾸로 차르르 일어남 */
      function rise() {
        if (state !== "end") return;
        state = "rise"; riseT = 0; riseStep = Math.min(0.05, 1.5 / Math.max(1, E.length));
        const N = E.length, nd = nDom();
        E.forEach((e, i) => {
          e.r0 = (N - 1 - i) * riseStep;
          at(e.r0, () => { if (state !== "rise") return; if (isD(e)) snd.click(E.slice(0, i).filter(isD).length, nd, 0.8); else { e.pop = T; A.sfx("pop"); } });
        });
        A.sfx("whoosh");
        ui();
        at(N * riseStep + 0.35, () => { if (state !== "rise") return; state = "build"; E.forEach((e) => (e.sr = null)); backAt = performance.now(); A.sfx("good"); ui(); lastTouch = T; });
      }
      /** 새로 하기: 톡톡 사라지고 빈 풀밭 */
      function fresh() {
        if (state !== "end") return;
        state = "clear"; ui();
        const L = E.slice().reverse(), st = Math.min(0.04, 1 / Math.max(1, L.length));
        L.forEach((e, i) => at(i * st, () => {
          const k = E.indexOf(e);
          if (state !== "clear" || k < 0) return;
          E.splice(k, 1);
          burst(PX(e.x, e.y), PY(e.y, 40), 3, 150, true);
          A.tone(500 + i * 18, { to: 900 + i * 18, dur: 0.06, vol: 0.1 });
        }));
        at(L.length * st + 0.4, () => {
          if (state !== "clear") return;
          E = []; colN = 0; state = "build"; backAt = performance.now(); lastTouch = T - 9;
          fitView(false); changed();
          talkNext("손가락으로 쓱쓱 그려 봐요!", 1.5);
        });
      }
      /* ---------- 사진: 다 세워 놓은 모습으로 '내 작품'에 ---------- */
      async function photo() {
        if (state !== "end" || saving) return;
        if (saved) return void talk("벌써 찍었어요!", true);
        saving = true;
        const q = Math.min(2, (V.port ? 760 : 1120) / V.W), c = document.createElement("canvas");
        c.width = Math.round(V.W * q); c.height = Math.round(V.H * q);
        const x = c.getContext("2d");
        x.fillStyle = "#8fc45c"; x.fillRect(0, 0, c.width, c.height);
        if (IMG[V.bg.im]) x.drawImage(IMG[V.bg.im], V.bg.x * q, V.bg.y * q, V.bg.w * q, V.bg.h * q);
        const keep = Object.assign({}, cam);
        Object.assign(cam, V.base);
        scene(x, q, true);
        Object.assign(cam, keep);
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 }); A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        const fl = U.el("div", "dmnFlash");
        host.appendChild(fl);
        ctx.after(450, () => fl.remove());
        const img = c.toDataURL("image/jpeg", 0.86), sess = ctx._session;
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "domino", img, t: Date.now(), date: KP.gate.monthDay() });
        saving = false;
        if (!ctx._active || ctx._session !== sess) return;
        if (ok === false) return void (KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요."), talk("앗, 저장이 안 됐어요. 다시 눌러 볼까요?", true));
        saved = true;
        KP.toast("🖼️ 내 작품에 저장했어요!");
        A.sfx("sticker");
        bPic.innerHTML = KP.ui("check", "✅", "flat");
        talk("찰칵! 내 작품에 저장했어요!", true);
        // 찍은 사진이 집 단추로 날아감
        const r = host.getBoundingClientRect(), hb = ctx.root.querySelector(".bar .home"), b = hb ? hb.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
        const f = U.el("img", "dmnFly"), w = Math.min(r.width * 0.5, 380), h = (w * c.height) / c.width;
        f.src = img; f.alt = "";
        Object.assign(f.style, { left: r.left + r.width / 2 - w / 2 + "px", top: r.top + r.height / 2 - h / 2 + "px", width: w + "px" });
        document.body.appendChild(f);
        const to = "translate(" + (b.left + b.width / 2 - r.left - r.width / 2) + "px," + (b.top + b.height / 2 - r.top - r.height / 2) + "px) scale(.06) rotate(20deg)";
        const an = f.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.04) rotate(-3deg)", opacity: 1, offset: 0.2 }, { transform: "scale(1) rotate(-2deg)", opacity: 1, offset: 0.6 }, { transform: to, opacity: 0.6 }], { duration: 1500, easing: "cubic-bezier(.5,0,.6,1)" });
        an.onfinish = an.oncancel = () => f.remove();
        flying = f;
      }
      let flying = null;

      /* ================= 알갱이 ================= */
      function puff(px, py, n, k) { // 풀밭 먼지
        for (let i = 0; i < n && parts.length < 220; i++) parts.push({ x: px + U.randf(-14, 14), y: py + U.randf(-4, 4), vx: U.randf(-70, 70) * k, vy: U.randf(-110, -30) * k, g: 160, t: 0, life: U.randf(0.3, 0.55), r: U.randf(5, 10) * k, col: "rgba(255,255,240,", dust: true });
      }
      function burst(px, py, n, v, star) { // 색종이·별 (세상 자리)
        for (let i = 0; i < n && parts.length < 220; i++) {
          const a = Math.random() * 6.283, s = v * U.randf(0.35, 1);
          parts.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.35, g: 520, t: 0, life: U.randf(0.5, 0.95), r: U.randf(5, 9), col: star && i % 2 ? "#fff3a8" : U.pick(COL), star: !!star && i % 2 === 0, rot: Math.random() * 6 });
        }
      }
      function burstS(x, y, n) { // 하늘 폭죽 (화면 자리)
        const c1 = U.pick(COL), c2 = U.pick(COL), k = Math.min(V.W, V.H) / 700;
        for (let i = 0; i < n && parts.length < 260; i++) {
          const a = (i / n) * 6.283 + Math.random() * 0.2, s = U.randf(230, 420) * k * (i % 3 ? 1 : 0.55);
          parts.push({ scr: true, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 130 * k, drag: 1.6, t: 0, life: U.randf(0.9, 1.4), r: U.randf(5, 8.5) * Math.max(0.75, k), col: i % 2 ? c1 : c2, glow: true });
        }
        parts.push({ scr: true, x, y, vx: 0, vy: 0, g: 0, t: 0, life: 0.25, r: 70 * k, col: "#fffbe0", flash: true });
      }

      /* ================= 매 프레임 ================= */
      function tick(dt) {
        T += dt; clock += dt;
        for (let i = 0; i < seq.length; i++) if (seq[i].t <= clock) { const f = seq[i].fn; seq.splice(i--, 1); f(); }
        if (state === "run") {
          const dr = dt * (runT < 0 ? 1 : rate);
          runT += dr;
          if (runT - dr < 0 && runT >= 0) { A.sfx("tap"); A.tone(700, { to: 300, dur: 0.07, vol: 0.2, type: "triangle" }); }
          while (evI < evs.length && evs[evI].t <= runT) evs[evI++].fn();
          if (runT > 0) { runFps += dt; runN++; runMin = Math.min(runMin, 1 / Math.max(dt, 0.001)); }
          if (runT >= total + 0.45) finale();
        } else if (state === "fin" || state === "end" || state === "party") runT += dt;
        else if (state === "rise") riseT += dt;
        // 카메라
        let tx = V.base.x, ty = V.base.y, tz = V.base.z, sp = 4;
        if (state === "run") {
          const N = E.length, z = V.base.z * (N <= 6 ? 2 : 1.65), f = frontPos();
          tz = z; tx = PX(f.x, f.y); ty = PY(f.y, f.z) - 40 - (V.H * 0.56 - V.oy) / (V.K * z); sp = runT < 0 ? 3.5 : 6.5;
          if (z >= 1) {
            const k = 1 - 1 / z;
            tx = U.clamp(tx, (-V.ox / V.K) * k, ((V.W - V.ox) / V.K) * k);
            ty = U.clamp(ty, (-V.oy / V.K) * k, ((V.H - V.oy) / V.K) * k);
          }
        }
        const kk = 1 - Math.exp(-dt * sp);
        cam.x += (tx - cam.x) * kk; cam.y += (ty - cam.y) * kk; cam.z += (tz - cam.z) * kk;
        if (Math.abs(cam.z - tz) < 0.002 && state !== "run") Object.assign(cam, { x: tx, y: ty, z: tz });
        shake = Math.max(0, shake - dt * 22); punch = Math.max(0, punch - dt * 2.4);
        trayOff += ((state === "build" || state === "auto" ? 0 : 1) - trayOff) * (1 - Math.exp(-dt * 9));
        // 친구들
        friends.concat(bear).forEach((f) => {
          if (f.hop > 0 || f.hv) { f.hop += f.hv * dt; f.hv -= 1500 * dt; if (f.hop <= 0) { f.hop = 0; f.hv = 0; } }
          f.happy = Math.max(0, f.happy - dt); f.wave = Math.max(0, f.wave - dt);
        });
        if (state === "build" && Math.random() < dt / 5) { const f = U.pick(friends.filter((q) => q.show).concat(bear)); f.wave = 1.4; }
        bear.x += (bear.tx - bear.x) * (1 - Math.exp(-dt * 5)); bear.y += (bear.ty - bear.y) * (1 - Math.exp(-dt * 5));
        // 길 보여 주기: 15초 동안 아무것도 안 그으면
        if (state === "build" && !E.length && !ghost.on && T - lastTouch > 15 && !drags.size) { ghost.on = true; ghost.t = T; A.sfx("sparkle"); bear.wave = 2.5; bear.hv = 240; bear.hop = 0.01; talk("손가락으로 쓱쓱 그려 봐요!"); ui(); }
        if (ghost.on && E.length) { ghost.on = false; }
        ghost.a += ((ghost.on ? 1 : 0) - ghost.a) * (1 - Math.exp(-dt * 5));
        fly.t += dt;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.t += dt;
          if (p.t >= p.life) { parts.splice(i, 1); continue; }
          if (p.drag) { const d = Math.exp(-dt * p.drag); p.vx *= d; p.vy *= d; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        }
      }
      /** 지금 넘어지는 맨 앞 자리(카메라가 따라감) */
      function frontPos() {
        if (runT < 0) return { x: E[0].x, y: E[0].y, z: 0 };
        for (const h of hops) if (runT >= h.t0 && runT < h.t1) return hopAt(h, (runT - h.t0) / (h.t1 - h.t0));
        const e = E[Math.min(front, E.length - 1)], n = E[front + 1];
        if (!n || !e.lk) return { x: e.x, y: e.y, z: 0 };
        const k = U.clamp((runT - e.t0) / e.hit, 0, 1);
        return { x: e.x + (n.x - e.x) * k, y: e.y + (n.y - e.y) * k, z: 0 };
      }
      const hopAt = (h, k) => ({ x: h.a.x + (h.b.x - h.a.x) * k, y: h.a.y + (h.b.y - h.a.y) * k, z: h.a.z + (h.b.z - h.a.z) * k + Math.sin(k * Math.PI) * h.h });

      /* ================= 그리기 ================= */
      const VD = [-SX, 1, F], LT = (() => { const v = [-0.5, 0.42, 0.76], l = Math.hypot(...v); return v.map((a) => a / l); })();
      function shadow(q, px, py, rx, ry, a) {
        q.fillStyle = "rgba(60,35,15," + (a || 0.26) + ")";
        q.beginPath(); q.ellipse(px, py, rx, ry, 0, 0, 6.283); q.fill();
      }
      /** 도미노 하나: 여섯 면 가운데 보이는 면만, 빛 방향에 맞는 색으로 */
      /** 도미노 그림자: 넘어질수록 넘어지는 쪽으로 길어짐. 반환 = [가운데 x, y, 반지름 x, y] (e 기준) */
      function domShadow(q, e, th) {
        const s = Math.sin(th) * 62, pa = PX(e.ax, e.ay), cx = PX(e.x, e.y) + pa * s * 0.5 + 6, cy = PY(e.y) + e.ay * F * s * 0.5 + 2, rx = 30 + Math.abs(pa) * s * 0.55, ry = 11 + Math.abs(e.ay) * F * s * 0.5;
        if (q) shadow(q, cx, cy, rx, ry, 0.24);
        return [cx, cy, rx, ry];
      }
      function corners(e, th, sc) {
        const ax = e.ax, ay = e.ay, s = Math.sin(th), c = Math.cos(th), W2 = (DW / 2) * sc, hh = DH * sc, tt = DT;
        const bx = e.x + (ax * tt) / 2, by = e.y + (ay * tt) / 2;
        const C = (sp, t, u) => { const gx = bx - sp * ay * W2 - t * ax * c * tt + u * ax * s * hh, gy = by + sp * ax * W2 - t * ay * c * tt + u * ay * s * hh; return [gx + gy * SX, gy * F - (t * s * tt + u * c * hh)]; };
        return [C(-1, 0, 0), C(1, 0, 0), C(1, 0, 1), C(-1, 0, 1), C(-1, 1, 0), C(1, 1, 0), C(1, 1, 1), C(-1, 1, 1)];
      }
      /** 가만히 있는 도미노(서 있거나 다 넘어진 것)는 한 번 구워 둔 그림으로 — 60개를 매번 면마다 그리면 느린 기기에서 버거움 */
      function domSpr(e, th, idx, slot) {
        const key = sprS + "|" + e.c + "|" + (idx % 6) + "|" + e.ax.toFixed(3) + "|" + e.ay.toFixed(3) + "|" + th.toFixed(3);
        let o = e[slot];
        if (o && o.key === key) return o;
        const f = { x: 0, y: 0, ax: e.ax, ay: e.ay, c: e.c }, P = corners(f, th, 1);
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        P.forEach((p) => { l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); b = Math.max(b, p[1]); });
        const sd = domShadow(null, f, th);
        l = Math.min(l, sd[0] - sd[2]) - 5; t = Math.min(t, sd[1] - sd[3]) - 5; r = Math.max(r, sd[0] + sd[2]) + 5; b = Math.max(b, sd[1] + sd[3]) + 5;
        const c = (o && o.c) || document.createElement("canvas");
        c.width = Math.ceil((r - l) * sprS); c.height = Math.ceil((b - t) * sprS);
        const q = c.getContext("2d");
        q.setTransform(sprS, 0, 0, sprS, -l * sprS, -t * sprS);
        domShadow(q, f, th);
        drawDom(q, f, th, 1, idx);
        return (e[slot] = { key, c, x: l, y: t, w: c.width / sprS, h: c.height / sprS });
      }
      function drawDom(q, e, th, sc, idx) {
        const ax = e.ax, ay = e.ay, s = Math.sin(th), c = Math.cos(th);
        const sh = shades(COL[e.c]);
        const P = corners(e, th, sc);
        const faces = [
          [ax * c, ay * c, -s, 0, 1, 2, 3, 1], [-ax * c, -ay * c, s, 5, 4, 7, 6, 1], [ax * s, ay * s, c, 3, 2, 6, 7, 0],
          [-ax * s, -ay * s, -c, 0, 1, 5, 4, 0], [-ay, ax, 0, 1, 5, 6, 2, 0], [ay, -ax, 0, 4, 0, 3, 7, 0],
        ];
        q.lineJoin = "round"; q.lineWidth = 4;
        for (const f of faces) {
          if (f[0] * VD[0] + f[1] * VD[1] + f[2] * VD[2] <= 0.02) continue;
          const b = U.clamp((f[0] * LT[0] + f[1] * LT[1] + f[2] * LT[2]) * 0.5 + 0.5, 0, 1);
          q.fillStyle = q.strokeStyle = sh[Math.round(b * NB)];
          q.beginPath(); q.moveTo(P[f[3]][0], P[f[3]][1]); q.lineTo(P[f[4]][0], P[f[4]][1]); q.lineTo(P[f[5]][0], P[f[5]][1]); q.lineTo(P[f[6]][0], P[f[6]][1]); q.closePath(); q.fill(); if (!XX.ns) q.stroke();
          if (!f[7] || XX.np) continue;
          // 얼굴: 가운데 줄과 점
          const o = P[f[3]], u1 = P[f[4]], v1 = P[f[6]];
          q.save();
          q.transform((u1[0] - o[0]) / DW, (u1[1] - o[1]) / DW, (v1[0] - o[0]) / DH, (v1[1] - o[1]) / DH, o[0], o[1]);
          q.strokeStyle = "rgba(70,30,50,.2)"; q.lineWidth = 3; q.lineCap = "round";
          q.beginPath(); q.moveTo(9, 50); q.lineTo(DW - 9, 50); q.stroke();
          q.fillStyle = "rgba(255,250,232,.95)";
          const top = (idx % 3) + 1, bot = ((idx + 1) % 2) + 1;
          q.beginPath();
          for (let i = 0; i < top; i++) { const x = top === 1 ? 27 : top === 2 ? 16 + i * 22 : 13 + i * 14, y = top === 1 ? 74 : top === 2 ? 66 + i * 16 : 63 + i * 11; q.moveTo(x + 6, y); q.arc(x, y, 6, 0, 6.283); }
          for (let i = 0; i < bot; i++) { const x = bot === 1 ? 27 : 17 + i * 20, y = bot === 1 ? 26 : 32 - i * 12; q.moveTo(x + 6, y); q.arc(x, y, 6, 0, 6.283); }
          q.fill();
          q.restore();
          q.lineWidth = 4;
        }
      }
      const iw = (im) => im.naturalWidth || im.width, ih = (im) => im.naturalHeight || im.height;
      const small = new Map();
      /** 큰 그림을 쓸 크기로 한 번 줄여 둠(매번 줄여 그리면 느림). w = 세상 단위 폭 */
      function fit(k, w) {
        const im = IMG[k];
        if (!im) return null;
        const pw = Math.min(iw(im), Math.ceil(w * sprS)), id = k + "|" + pw;
        let c = small.get(id);
        if (!c) {
          c = document.createElement("canvas");
          c.width = pw; c.height = Math.max(1, Math.round((pw * ih(im)) / iw(im)));
          const x = c.getContext("2d");
          x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height);
          if (small.size > 90) small.clear();
          small.set(id, c);
        }
        return c;
      }
      function pic(q, k, x, y, w, h) { // 가운데 아래 기준
        const im = fit(k, w);
        if (!im) { q.fillStyle = "#efe6d6"; q.beginPath(); q.ellipse(x, y - (h || w) / 2, w / 2, (h || w) / 2, 0, 0, 6.283); q.fill(); return; }
        const hh = h || (w * im.height) / im.width;
        q.drawImage(im, x - w / 2, y - hh, w, hh);
      }
      function rr(q, x, y, w, h, r) { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); }
      /** 점토 막대(둥근 선 + 밝은 줄) */
      function bar(q, x0, y0, x1, y1, w, col, hi) {
        q.lineCap = "round"; q.strokeStyle = col; q.lineWidth = w;
        q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke();
        q.strokeStyle = hi || "rgba(255,255,255,.28)"; q.lineWidth = w * 0.28;
        q.beginPath(); q.moveTo(x0 - w * 0.18, y0 - w * 0.18); q.lineTo(x1 - w * 0.18, y1 - w * 0.18); q.stroke();
      }
      /** 장치 하나. 땅에 닿는 자리가 (0,0), 위가 −. tau<0 이면 기다리는 모습, tau>=0 이면 움직이는 중. tgt = 미끄럼틀 공이 굴러갈 곳 */
      function drawG(q, e, k, tau, f, tgt) {
        const seed = (e && e.seed) || 0, on = tau >= 0;
        if (k === "bell") {
          bar(q, -42, 0, -42, -132, 12, "#b9793f"); bar(q, 42, 0, 42, -132, 12, "#b9793f"); bar(q, -50, -132, 50, -132, 13, "#c98a4b");
          const sw = on ? 0.6 * Math.exp(-2.4 * tau) * Math.sin(tau * 13) : Math.sin(T * 1.3 + seed) * 0.035;
          q.save(); q.translate(0, -128); q.rotate(sw); pic(q, "bell", 0, AV("bell", 88, 92), AV("bell", 72, 84)); q.restore();
        } else if (k === "balloon") {
          if (on && tau >= 0.07) { // 터진 뒤: 말뚝과 늘어진 끈
            q.strokeStyle = "#f4ecd8"; q.lineWidth = 3; q.lineCap = "round"; q.beginPath(); q.moveTo(0, -4); q.quadraticCurveTo(16, -22, 26, -2); q.stroke();
            q.fillStyle = "#b9793f"; q.beginPath(); q.ellipse(0, -4, 7, 7, 0, 0, 6.283); q.fill();
          } else {
            const sc = on ? 1 + tau * 5 : 1;
            q.save(); q.rotate(Math.sin(T * 1.1 + seed) * 0.06); q.scale(sc, sc); pic(q, "balloon", 0, 0, AV("balloon", 88, 104)); q.restore();
          }
        } else if (k === "drum") {
          const sq = on ? 0.24 * Math.exp(-7 * tau) * Math.cos(tau * 28) : 0;
          q.save(); q.scale(1 + sq * 0.5, 1 - sq); pic(q, "drum", 0, 8, AV("drum", 126, 118)); q.restore();
        } else if (k === "box") {
          const sq = on ? 0.3 * Math.exp(-5 * tau) * Math.cos(tau * 22) : Math.sin(T * 2.2 + seed) * 0.012;
          q.save(); q.scale(1 + sq * 0.5, 1 - sq); pic(q, "box", 0, 4, AV("box", 114, 100)); q.restore();
        } else if (k === "flag") {
          const im = IMG.flag, w = 110, h = im ? (w * ih(im)) / iw(im) : 150;
          const jump = on && tau < 0.9 ? -46 * Math.abs(Math.sin((tau / 0.9) * Math.PI * 2)) * (1 - tau / 0.9) : 0;
          q.save(); q.translate(0, jump); q.rotate(Math.sin(T * 2 + seed) * 0.04 + (on ? 0.22 * Math.exp(-3 * tau) * Math.sin(tau * 16) : 0));
          if (im) q.drawImage(fit("flag", w), -w * AV("flag", 0.125, 0.09), -h, w, h); else { bar(q, 0, 0, 0, -150, 9, "#b9793f"); q.fillStyle = "#ffd04f"; q.fillRect(4, -150, 80, 46); }
          q.restore();
        } else if (k === "slide") {
          q.save(); q.scale(f, 1);
          if (IMG.slide) pic(q, "slide", 6, 4, 190);
          else {
            bar(q, 12, 0, 12, -52, 11, "#b9793f");
            bar(q, -72, 0, -72, -122, 11, "#b9793f"); bar(q, -46, 0, -46, -116, 11, "#b9793f");
            for (let i = 1; i < 4; i++) bar(q, -72, -28 * i, -46, -28 * i, 7, "#c98a4b");
            bar(q, -80, -118, -36, -118, 13, "#ffd04f");
            bar(q, -44, -108, 76, -6, 20, "#f06a5e", "rgba(255,255,255,.35)");
          }
          q.restore();
          // 공
          const R = 22, d = GD.slide.dur;
          const B = IMG.slide ? [-53, -129, 33, -1, 106, 94] : [-58, -146, 26, 22, 120, 100];
          let bx = B[0], by = B[1], rot = 0;
          if (on) {
            const a = U.clamp(tau / (d * 0.14), 0, 1), b = U.clamp((tau - d * 0.14) / (d * 0.5), 0, 1), c = U.clamp((tau - d * 0.64) / (d * 0.36), 0, 1);
            bx = B[0] + B[2] * a + B[4] * b * b; by = B[1] + B[3] * a + B[5] * b * b; rot = (B[2] * a + Math.hypot(B[4], B[5]) * b * b) / R;
            bx *= f;
            if (c > 0) { const tx = tgt ? tgt[0] : f * 128, ty = tgt ? tgt[1] - R : -R, cc = 1 - (1 - c) * (1 - c); bx = bx + (tx - bx) * cc; by = by + (ty - by) * cc; rot += (Math.hypot(tx - f * 88, ty + 24) * cc) / R; }
            rot *= f;
          } else { bx *= f; by += Math.abs(Math.sin(T * 2.4 + seed)) * -3; }
          q.save(); q.translate(bx, by); q.rotate(rot); pic(q, "ball", 0, R, R * 2, R * 2); q.restore();
        } else if (k === "stairs") {
          q.save(); q.scale(f, 1);
          if (IMG.stairs) pic(q, "stairs", 0, 4, 160);
          else for (let i = 0; i < 4; i++) {
            const x = -68 + 34 * i, h = 27 * (i + 1), sh = shades(COL[(i * 2 + 1) % 7]);
            q.fillStyle = sh[6]; rr(q, x, -h, 36, h + 2, 7); q.fill();
            q.fillStyle = sh[9]; rr(q, x + 2, -h, 32, 9, 4); q.fill();
            q.fillStyle = "rgba(80,30,60,.1)"; q.fillRect(x + 28, -h + 8, 6, h - 8);
          }
          for (let i = 0; i < 4; i++) { // 계단 위 꼬마 도미노
            const x = IMG.stairs ? -62 + 37 * i : -68 + 34 * i + 14, y = IMG.stairs ? -33 - 27.4 * i : -27 * (i + 1), a = on ? 1.2 * ease((tau - 0.08 - i * 0.2) / 0.2) : 0;
            q.save(); q.translate(x + 5, y); q.rotate(a);
            q.fillStyle = shades(COL[(i * 2) % 7])[7]; rr(q, -10, -34, 10, 34, 3); q.fill();
            q.fillStyle = "rgba(255,255,255,.4)"; q.fillRect(-9, -32, 3, 28);
            q.restore();
          }
          q.restore();
        }
      }
      function drawFriend(q, f, snap) {
        const pose = snap || f.happy > 0 || state === "end" ? "happy" : f.wave > 0 ? "wave" : "stand", im = IMG[f.k + "-" + pose] || IMG[f.k + "-stand"];
        const px = PX(f.x, f.y), py = PY(f.y), h = f === bear ? 190 : 205, br = 1 + Math.sin(T * 1.7 + f.seed) * 0.018;
        shadow(q, px, py, 44 * (1 - f.hop / 600), 13 * (1 - f.hop / 600), 0.24);
        if (!im) return;
        const w = (h * iw(im)) / ih(im);
        q.save(); q.translate(px, py - f.hop); q.scale(2 - br, br);
        q.drawImage(fit(IMG[f.k + "-" + pose] ? f.k + "-" + pose : f.k + "-stand", w), -w / 2, -h * 0.92, w, h);
        q.restore();
      }
      /** 장면 전체. q = 그릴 곳, r = 화소 배율, snap = 사진용(모두 서 있고 친구는 만세) */
      function scene(q, r, snap) {
        const kz = Kz();
        q.setTransform(r * kz, 0, 0, r * kz, r * (V.ox - cam.x * kz), r * (V.oy - cam.y * kz));
        const fallen = !snap && (state === "run" || state === "fin" || state === "end" || state === "party");
        // 그리는 차례: 뒤에서 앞으로
        const L = [];
        let di = 0;
        E.forEach((e, i) => {
          let th = 0, tau = -1;
          if (fallen) { th = isD(e) ? tiltAt(e, runT - e.t0) : 0; tau = runT - e.t0; }
          else if (state === "rise" && !snap) { const k = ease((riseT - e.r0) / 0.2); th = isD(e) ? (e.thRest || 0) * (1 - k) : 0; tau = k > 0 ? -1 : 99; }
          if (!isD(e) && !fallen && e.pv && T - e.pv < 0.5 && e.t !== "balloon" && e.t !== "slide" && e.t !== "stairs") tau = T - e.pv; // 톡 눌러 본 장치
          L.push({ y: e.y + (isD(e) ? Math.sin(th) * e.ay * 46 : 2), e, th, tau, i: isD(e) ? di++ : 0, live: snap || XX.live || T - e.pop < 0.22 || (fallen ? tau > 0 && tau < e.hit + e.set + 0.02 : th > 0 && th < (e.thRest || 0)) });
        });
        friends.forEach((f) => f.show && L.push({ y: f.y, f }));
        L.push({ y: bear.y, f: bear });
        L.sort((a, b) => a.y - b.y);
        // 그림자 먼저 (도미노·장치)
        for (const o of L) {
          const e = o.e;
          if (!e || XX.nsh) continue;
          if (isD(e)) { if (o.live) domShadow(q, e, o.th); } // 구워 둔 그림에는 그림자가 들어 있음
          else shadow(q, PX(e.x, e.y) + 4, PY(e.y) + 2, GD[e.t].r * 1.05, GD[e.t].r * 0.34, 0.24);
        }
        // 친구가 보여 주는 길
        if (ghost.a > 0.02 && !snap) {
          q.globalAlpha = ghost.a * 0.75;
          ghost.pts.forEach((w, i) => {
            const px = PX(w.x, w.y), py = PY(w.y), k = (Math.sin(T * 4 - i * 0.55) + 1) / 2;
            q.fillStyle = "rgba(255,252,235," + (0.55 + k * 0.45) + ")";
            q.beginPath(); q.ellipse(px, py, 19 + k * 5, 9 + k * 2.5, 0, 0, 6.283); q.fill();
          });
          const n = ghost.pts.length, u = ((T - (ghost.t || 0)) * 0.32) % 1.25, k = Math.min(0.999, u) * (n - 1), i = Math.floor(k), a = ghost.pts[i], b = ghost.pts[Math.min(n - 1, i + 1)];
          if (a && u < 1) { const x = a.x + (b.x - a.x) * (k - i), y = a.y + (b.y - a.y) * (k - i); q.globalAlpha = ghost.a; hand(q, PX(x, y), PY(y)); }
          q.globalAlpha = 1;
        }
        for (const o of L) {
          if (o.f) { if (!XX.nf) drawFriend(q, o.f, snap); continue; }
          if (XX.nd && isD(o.e)) continue;
          if (XX.ng && !isD(o.e)) continue;
          const e = o.e, pop = snap ? 1 : U.clamp((T - e.pop) / 0.22, 0, 1), sc = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.25 - (1 - pop) * 0.5 : 1;
          if (isD(e)) {
            if (o.live) drawDom(q, e, o.th, sc, o.i);
            else { const sp = domSpr(e, o.th, o.i, o.th ? "sr" : "sp"); q.drawImage(sp.c, PX(e.x, e.y) + sp.x, PY(e.y) + sp.y, sp.w, sp.h); }
            continue;
          }
          q.save(); q.translate(PX(e.x, e.y), PY(e.y)); q.scale(sc, 2 - sc > 0.5 ? sc : 1);
          let tgt = null;
          if (e.t === "slide") { const n = E[E.indexOf(e) + 1]; if (n && e.lk) tgt = [PX(n.x, n.y) - PX(e.x, e.y) - (e.ax < 0 ? -1 : 1) * (rad(n) + 20), PY(n.y) - PY(e.y)]; }
          drawG(q, e, e.t, snap ? -1 : o.tau, e.ax < 0 ? -1 : 1, tgt);
          q.restore();
        }
        if (snap) return;
        // 건너가는 별
        if (state === "run") for (const h of hops) if (runT >= h.t0 && runT < h.t1) {
          const p = hopAt(h, (runT - h.t0) / (h.t1 - h.t0)), px = PX(p.x, p.y);
          shadow(q, px, PY(p.y), 18, 7, 0.2);
          q.save(); q.translate(px, PY(p.y, p.z)); q.rotate(runT * 9); pic(q, "star", 0, 26, 52, 52); q.restore();
        }
        // 나비
        if (IMG.fly && state === "build" && !lowRes) {
          const fx = Math.sin(fly.t * 0.31) * 0.42 * (V.W / V.K), fy = Math.sin(fly.t * 0.47 + 1) * 60 - 20, fl = Math.abs(Math.sin(fly.t * 9));
          q.save(); q.translate(fx, fy - 150 + Math.sin(fly.t * 3) * 12); q.scale(0.25 + fl * 0.75, 1); pic(q, "fly", 0, 26, 52); q.restore();
        }
        // 세상 알갱이
        for (const p of parts) if (!p.scr) part(q, p);
        // 화면에 붙은 것
        q.setTransform(r, 0, 0, r, 0, 0);
        for (const p of parts) if (p.scr) part(q, p);
        if (trayOff < 0.98) tray(q);
        drags.forEach((D) => {
          if (D.kind !== "g" || !D.moved) return;
          const s = V.K * cam.z * 1.08;
          shadow(q, D.x, D.y - V.hpx * 0.5 + 12, 34 * s, 10 * s, 0.18);
          q.save(); q.translate(D.x, D.y - V.hpx * 0.5 - 14); q.scale(s, s); drawG(q, null, D.k, -1, 1); q.restore();
        });
      }
      function part(q, p) {
        const k = p.t / p.life;
        if (p.dust) { q.fillStyle = p.col + (0.5 * (1 - k)).toFixed(2) + ")"; q.beginPath(); q.arc(p.x, p.y, p.r * (0.6 + k), 0, 6.283); q.fill(); return; }
        if (p.flash) { q.globalAlpha = (1 - k) * 0.8; q.fillStyle = p.col; q.beginPath(); q.arc(p.x, p.y, p.r * (0.4 + k), 0, 6.283); q.fill(); q.globalAlpha = 1; return; }
        if (p.conf != null) { q.fillStyle = p.col; q.save(); q.translate(p.x + Math.sin(p.t * 3 + p.conf) * 14, p.y); q.rotate(p.conf + p.t * 4); q.scale(1, Math.cos(p.t * 7 + p.conf)); q.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); q.restore(); return; }
        q.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
        if (p.star && IMG.star) { q.save(); q.translate(p.x, p.y); q.rotate(p.rot + p.t * 5); q.drawImage(fit("star", 30), -p.r * 1.6, -p.r * 1.6, p.r * 3.2, p.r * 3.2); q.restore(); }
        else { q.fillStyle = p.col; q.beginPath(); q.arc(p.x, p.y, p.r * (p.glow ? 1 - k * 0.5 : 1), 0, 6.283); q.fill(); }
        q.globalAlpha = 1;
      }
      /** 손가락(길 보여 주기) */
      function hand(q, x, y) {
        q.fillStyle = "#fff7e3"; q.strokeStyle = "rgba(120,70,30,.55)"; q.lineWidth = 3;
        q.save(); q.translate(x, y); q.rotate(-0.35);
        rr(q, -11, -4, 22, 62, 11); q.fill(); q.stroke();
        rr(q, -24, 34, 48, 44, 16); q.fill(); q.stroke();
        q.fillStyle = "#fff7e3"; q.fillRect(-9, 30, 18, 12);
        q.restore();
      }
      /** 재료 선반: 나무판 위에 장치가 놓여 있음 */
      function tray(q) {
        const oy = trayOff * (V.trayH + 20);
        let live = V.slots.some((s) => T - s.wig < 0.32);
        drags.forEach((D) => (live = live || (D.kind === "g" && D.from === "tray")));
        if (live || XX.live) return trayLive(q, oy);
        const key = V.W + "x" + V.H + "|" + V.r + "|" + Object.keys(IMG).length; // 가만히 있을 때는 구워 둔 한 장
        if (key !== trayKey) {
          trayKey = key; trayC = trayC || document.createElement("canvas");
          trayC.width = Math.ceil(V.W * V.r); trayC.height = Math.ceil((V.trayH + 22) * V.r);
          const c = trayC.getContext("2d");
          c.setTransform(V.r, 0, 0, V.r, 0, -(V.trayY - 16) * V.r);
          trayLive(c, 0);
        }
        q.drawImage(trayC, 0, V.trayY - 16 + oy, V.W, trayC.height / V.r);
      }
      function trayLive(q, oy) {
        const P = V.plank, y = V.trayY + oy, h = V.trayH;
        q.fillStyle = "rgba(60,35,15,.25)"; rr(q, P.x + 3, y + 8, P.w, h - 8, 16); q.fill();
        const gr = q.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, "#e2a468"); gr.addColorStop(0.18, "#d08c50"); gr.addColorStop(1, "#b9733c");
        q.fillStyle = gr; rr(q, P.x, y + 3, P.w, h - 6, 16); q.fill();
        q.fillStyle = "rgba(255,240,210,.35)"; rr(q, P.x + 8, y + 6, P.w - 16, 5, 3); q.fill();
        const held = new Set(); drags.forEach((D) => D.kind === "g" && D.from === "tray" && D.moved && held.add(D.k));
        V.slots.forEach((s) => {
          const k = (s.s * 0.86) / 150, w = T - s.wig < 0.3 ? 1 + Math.sin(((T - s.wig) / 0.3) * Math.PI) * 0.18 : 1;
          q.save(); q.translate(s.x, y + h - 9); q.globalAlpha = held.has(s.k) ? 0.35 : 1;
          shadow(q, 0, 0, s.s * 0.3, s.s * 0.08, 0.22);
          q.scale(k * w, k * w); drawG(q, null, s.k, -1, 1);
          q.restore();
        });
      }
      function draw() {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        scene(g, V.r, false);
        // 배경도 카메라를 따라감. 돌린 화면에 다 안 들어가 작게 보일 때(r<1)는 배경은 그대로 둠(가장자리가 비지 않게)
        const r = cam.z, tx = V.ox * (1 - r) - cam.x * V.K * r, ty = V.oy * (1 - r) - cam.y * V.K * r;
        const b = r < 1 || (Math.abs(r - 1) < 0.001 && Math.abs(tx) < 0.2 && Math.abs(ty) < 0.2) ? "" : "translate(" + (tx + V.bg.x * (r - 1)).toFixed(1) + "px," + (ty + V.bg.y * (r - 1)).toFixed(1) + "px) scale(" + r.toFixed(4) + ")";
        if (b !== wasBg) bg.style.transform = wasBg = b;
        const e = punch * punch, s = shake ? "translate(" + ((Math.sin(T * 91) * shake * V.hpx) / 90).toFixed(1) + "px," + ((Math.cos(T * 77) * shake * V.hpx) / 120).toFixed(1) + "px) " : "";
        const t = s || e > 0.001 ? s + "scale(" + (1 + e * 0.05 + (shake ? 0.02 : 0)).toFixed(4) + ")" : "";
        if (t !== wasCam) camEl.style.transform = wasCam = t;
      }
      function drawRiseIcon() { // '다시 세우기' 단추 그림: 누운 도미노가 일어서는 모습
        const q = riseIc.getContext("2d");
        q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 160, 160);
        q.setTransform(0.62, 0, 0, 0.62, 30, 118);
        [[0, 1.25, 0], [62, 0.7, 2], [124, 0, 4]].forEach(([x, th, c], i) => drawDom(q, { x, y: 0, ax: 1, ay: 0, c }, th, 1, i));
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.strokeStyle = "#fff"; q.lineWidth = 9; q.lineCap = "round"; q.lineJoin = "round";
        q.beginPath(); q.arc(74, 66, 44, Math.PI * 1.15, Math.PI * 1.75); q.stroke();
        q.beginPath(); q.moveTo(86, 14); q.lineTo(106, 30); q.lineTo(82, 40); q.stroke();
      }

      /* ================= 켜고 끄기 ================= */
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { drags.clear(); layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);
      ctx.dmn = {
        start() {
          restore();
          state = "build"; T = clock = 0; seq = []; parts.length = 0; lastTouch = 0; lastTalk = -99; trayOff = 0; shake = punch = 0; saved = false; ghost.on = false; ghost.a = 0; round = 0; lowRes = false;
          layout();
          E.forEach((e) => (e.pop = -9));
          loadArt().then(() => { if (ctx._active) { drawRiseIcon(); draw(); } });
          ctx.noStar(); // 정답 없는 자유 놀이
          ui();
          ctx.tell(E.length ? "눌러 봐요!" : "손가락으로 쓱쓱 그려 봐요!");
          let bad = 0;
          ctx.loop((dt, now) => {
            dt = Math.min(dt, 0.1);
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            bad = fps < 34 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2.5 && dq < 2 && state === "build" && !drags.size) { bad = 0; dq = V.d > 1 ? 1 : 2; layout(); } // 느린 기기는 화질을 한 단계 내림
            tick(dt);
            if (state === "run" && !lowRes) { lagT = U.clamp(lagT + (dt > 0.0225 ? dt : -dt), 0, 1); if (lagT > 0.25) { lowRes = wasLow = true; setRes(); } } // 45장 아래로 0.25초 → 큰 장면 동안만 낮은 해상도
            const quiet = state === "build" && T - lastTouch > 4 && !parts.length && !drags.size && Math.abs(cam.z - V.base.z) < 0.001;
            if (!quiet || now - lastDraw > 30) { lastDraw = now; const t0 = performance.now(); draw(); if (state === "run" && runT > 0) drawMs += performance.now() - t0; } // 가만히 있을 땐 초당 30장(배터리)
          });
        },
        stop() {
          if (state !== "off") { if (state === "clear") E = []; save(); } // 넘어뜨린 뒤 나가도 다음에는 다시 서 있음
          drags.clear();
          state = "off"; seq = []; evs = []; hops = []; parts.length = 0; shake = punch = 0;
          camEl.style.transform = wasCam = ""; bg.style.transform = wasBg = "";
          Object.assign(cam, { x: 0, y: 0, z: 1 });
          if (flying) { flying.remove(); flying = null; }
          cv.width = cv.height = 1; V.W = 0;
          small.clear(); trayC = null; trayKey = ""; E.forEach((e) => (e.sp = e.sr = null));
        },
        /** 점검용 */
        dbg: {
          XX, V, cam, ghost, friends, bear, scr, toW, start, rise, fresh, photo, plan,
          get E() { return E; }, get state() { return state; }, get runT() { return runT; }, get total() { return total; }, get hops() { return hops; }, get parts() { return parts.length; },
          get lowRes() { return wasLow; }, get fps() { return { avg: Math.round(runN / Math.max(0.001, runFps)), min: Math.round(runMin), n: runN, drawMs: +(drawMs / Math.max(1, runN)).toFixed(2), rate: +rate.toFixed(2) }; },
          set idle(v) { lastTouch = T - v; }, set round(v) { round = v; },
          art: () => Object.keys(IMG).length,
        },
      };
    },
    start(ctx) { ctx.dmn.start(); },
    stop(ctx) { ctx.dmn.stop(); },
  });
})();
