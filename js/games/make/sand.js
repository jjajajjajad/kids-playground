/* 모래성 바닷가 — 점토 바닷가에서 모래를 찍고·파고·긋고·꾸민 다음, 큰 파도를 불러 한 번에 스르르!
   - 모래 느낌: 알갱이를 하나하나 계산하지 않음(느린 태블릿에서 수천 개는 무리). 두 가지를 섞음
     ① 높이 지도(GW×GH 칸): 삽·손가락 자국, 도랑의 물, 젖은 자리 → 칸마다 기울기로 밝고 어두움을 계산해 작은 그림 한 장으로 만들고 늘려 그림
     ② 찍힌 모양 조각: 양동이 탑·틀 모양은 미리 구운 그림 → 파도 때 조각마다 따로 주저앉음
   - 좌표: 모래밭 안의 자리는 0..1 로 저장 → 화면을 돌리거나 나갔다 와도 그대로
   - 파도: 물리 엔진 없이 시간표로(멀리서 물마루 → 밀려옴 → 잠김 → 빠짐 → 선물). 처음 닿는 순간만 잠깐 느리게
   - 그림: 지금은 모두 여기서 그린 임시 그림(게만 assets/clay). 진짜 그림은 아래 ART 목록 참고 (주문서: tools/out/newgames4/phys/sand/order.md) */
"use strict";
(function () {
  const U = KP.u, A = KP.audio;
  const DIR = "assets/sand/";
  const GW = 192, GH = 108, N = GW * GH;
  const MAXP = 36, MAXD = 28, MAXC = 4, TIERS = 4;
  const MOLDS = ["round", "wall", "star", "fish"], DECOS = ["shell", "flag", "starfish", "crab"];
  const SZ = { bucket: [1, 1.02], round: [0.92, 1.32], wall: [1.55, 0.84], star: [1.22, 0.74], fish: [1.42, 0.68], mound: [1.25, 0.42] }; // 폭·높이(기준 크기의 배)
  const TOPK = { bucket: 0.8, wall: 0.76 }; // 위에 얹을 수 있는 모양: 얹는 높이
  const MOLDC = { round: "#5aa7e6", wall: "#f08a5c", star: "#f4c63d", fish: "#6cc58a" };
  const FLAGC = ["#e8544a", "#4f8ebf", "#f2c035", "#769e2f", "#9566bd"];
  const RIDERS = ["🐢", "🐬", "🐙", "🐠", "🐡", "🦆", "🐟", "🐳"];
  // 진짜 그림: assets/sand/<이름>.webp 를 넣고 아래 ART 에 이름을 적으면 그 그림을 씀. 안 적힌 것은 여기서 그린 임시 그림
  // (없는 파일을 불러 보면 404 가 찍혀 tools/test.js 가 오류로 세므로, 있는 것만 적어 둠)
  // 쓸 수 있는 이름: bg · p-bucket p-round p-wall p-star p-fish p-mound · d-shell d-shell2 d-starfish d-crab · t-bucket t-shovel t-water
  const ART = ["bg", "p-bucket", "p-round", "p-wall", "p-star", "p-fish", "p-mound", "d-shell", "d-shell2", "d-starfish", "d-crab", "t-bucket", "t-shovel", "t-water"];
  const PD = ["#f9e8ba", "#e9c98c", "#c99d61", "#a47641"], PW = ["#deba7d", "#c09458", "#94693a", "#6c4a27"]; // 마른 모래 / 젖은 모래
  const C0 = [236, 206, 150]; // 모래밭 바탕색(높이 지도 그림자 계산의 기준)
  const NOTES = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5"];
  const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ss = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const back = (t) => { t = U.clamp(t, 0, 1) - 1; return 1 + 2.9 * t * t * t + 1.9 * t * t; };

  /* ---------- 그림 파일(있으면) ---------- */
  const IMG = {};
  let artWait = null;
  function loadArt() {
    if (artWait) return artWait;
    const one = (n, src) => new Promise((res) => {
      const im = new Image();
      im.onload = () => { IMG[n] = im; res(); };
      im.onerror = () => res();
      im.src = src;
    });
    return (artWait = Promise.all([...ART.map((n) => one(n, DIR + n + ".webp")), one("crab", "assets/clay/crab.webp")]));
  }

  /* ---------- 임시 그림: 모래 조각 ---------- */
  function grain(q, x0, y0, x1, y1, n, seed, wet) {
    const r = rnd(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = 0.6 + r() * 1.1, t = r();
      q.fillStyle = t < 0.5 ? (wet ? "rgba(236,206,150,.35)" : "rgba(255,251,230,.62)") : t < 0.85 ? "rgba(150,105,60,.3)" : "rgba(110,75,40,.28)";
      q.fillRect(x, y, s, s);
    }
  }
  /** 지금 그려 둔 길(path)을 모래로 채움. 밝기는 조각 전체 폭(w)에 맞춰 왼쪽이 밝게 */
  function sand(q, w, h, wet, seed, tone) {
    const p = wet ? PW : PD;
    q.save();
    q.clip();
    const gr = q.createLinearGradient(0, 0, w, h * 0.25);
    gr.addColorStop(0, p[0]); gr.addColorStop(0.45, p[1]); gr.addColorStop(1, p[2]);
    q.fillStyle = gr;
    q.fillRect(0, 0, w, h);
    if (tone) { q.fillStyle = tone; q.fillRect(0, 0, w, h); }
    grain(q, 0, 0, w, h, Math.round((w * h) / 26), seed, wet);
    q.restore();
  }
  function rr(q, x, y, w, h, r) {
    q.beginPath();
    q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r);
    q.closePath();
  }
  function starPath(q, cx, cy, R, ky) {
    q.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5, r = i % 2 ? R * 0.52 : R;
      q[i ? "lineTo" : "moveTo"](cx + Math.sin(a) * r, cy - Math.cos(a) * r * ky);
    }
    q.closePath();
  }
  function fishPath(q, cx, cy, rx, ry) { // 머리가 왼쪽
    q.beginPath();
    q.moveTo(cx - rx, cy);
    q.bezierCurveTo(cx - rx, cy - ry * 1.3, cx + rx * 0.3, cy - ry * 1.2, cx + rx * 0.52, cy - ry * 0.22);
    q.lineTo(cx + rx, cy - ry * 0.9);
    q.quadraticCurveTo(cx + rx * 0.84, cy, cx + rx, cy + ry * 0.9);
    q.lineTo(cx + rx * 0.52, cy + ry * 0.22);
    q.bezierCurveTo(cx + rx * 0.3, cy + ry * 1.2, cx - rx, cy + ry * 1.3, cx - rx, cy);
    q.closePath();
  }
  function drawPiece(q, k, w, h, wet) {
    const p = wet ? PW : PD, line = wet ? "rgba(70,42,18,.3)" : "rgba(120,80,40,.24)", hi = wet ? "rgba(255,240,205,.2)" : "rgba(255,253,238,.5)";
    const im = IMG["p-" + k];
    if (im) {
      q.drawImage(im, 0, 0, w, h);
      if (wet) { q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(96,60,28,.32)"; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "source-over"; }
      return;
    }
    q.lineCap = q.lineJoin = "round";
    const dark = (x, y, ww, hh) => { // 문·창: 쏙 들어간 자리
      q.beginPath(); q.moveTo(x, y + hh); q.lineTo(x, y + ww / 2); q.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); q.lineTo(x + ww, y + hh); q.closePath();
      q.fillStyle = p[3]; q.fill();
      q.save(); q.clip(); q.fillStyle = "rgba(60,35,12,.35)"; q.fillRect(x, y, ww * 0.4, hh); q.restore();
    };
    if (k === "bucket") {
      const by = h * 0.2;
      [0.25, 0.5, 0.75].forEach((c, i) => { rr(q, w * (c - 0.09), h * 0.02, w * 0.18, h * 0.24, w * 0.035); sand(q, w, h, wet, 31 + i); });
      q.beginPath();
      q.moveTo(w * 0.03, h * 0.95); q.quadraticCurveTo(w * 0.03, h, w * 0.1, h); q.lineTo(w * 0.9, h); q.quadraticCurveTo(w * 0.97, h, w * 0.97, h * 0.95);
      q.lineTo(w * 0.86, by + h * 0.03); q.quadraticCurveTo(w * 0.85, by, w * 0.8, by); q.lineTo(w * 0.2, by); q.quadraticCurveTo(w * 0.15, by, w * 0.14, by + h * 0.03);
      q.closePath();
      sand(q, w, h, wet, 11);
      [0.44, 0.7].forEach((t) => {
        const y = h * t, x0 = w * (0.14 - (t - 0.2) * 0.13), x1 = w - x0;
        q.beginPath(); q.moveTo(x0, y); q.quadraticCurveTo(w / 2, y + h * 0.05, x1, y);
        q.strokeStyle = line; q.lineWidth = h * 0.022; q.stroke();
        q.beginPath(); q.moveTo(x0 + 2, y + h * 0.025); q.quadraticCurveTo(w / 2, y + h * 0.075, x1 - 2, y + h * 0.025);
        q.strokeStyle = hi; q.lineWidth = h * 0.014; q.stroke();
      });
      dark(w * 0.41, h * 0.74, w * 0.18, h * 0.26);
    } else if (k === "round") {
      rr(q, w * 0.2, h * 0.4, w * 0.6, h * 0.6, w * 0.07);
      sand(q, w, h, wet, 12);
      const sh = q.createLinearGradient(0, h * 0.44, 0, h * 0.56);
      sh.addColorStop(0, "rgba(80,48,20,.4)"); sh.addColorStop(1, "rgba(80,48,20,0)");
      q.save(); rr(q, w * 0.2, h * 0.4, w * 0.6, h * 0.6, w * 0.07); q.clip(); q.fillStyle = sh; q.fillRect(0, h * 0.4, w, h * 0.2); q.restore();
      q.beginPath();
      q.moveTo(w * 0.5, h * 0.01); q.quadraticCurveTo(w * 0.56, h * 0.03, w * 0.97, h * 0.43); q.quadraticCurveTo(w * 0.5, h * 0.53, w * 0.03, h * 0.43); q.quadraticCurveTo(w * 0.44, h * 0.03, w * 0.5, h * 0.01);
      q.closePath();
      sand(q, w, h, wet, 13, "rgba(255,246,214,.12)");
      [0.22, 0.42, 0.6, 0.8].forEach((t) => { q.beginPath(); q.moveTo(w * 0.5, h * 0.05); q.quadraticCurveTo(w * (0.5 + (t - 0.5) * 0.5), h * 0.25, w * (0.06 + t * 0.88), h * 0.44); q.strokeStyle = line; q.lineWidth = w * 0.02; q.stroke(); });
      dark(w * 0.42, h * 0.62, w * 0.16, h * 0.16);
    } else if (k === "wall") {
      [0.1, 0.3, 0.5, 0.7, 0.9].forEach((c, i) => { rr(q, w * (c - 0.07), h * 0.03, w * 0.14, h * 0.32, w * 0.02); sand(q, w, h, wet, 41 + i); });
      rr(q, w * 0.02, h * 0.27, w * 0.96, h * 0.73, w * 0.035);
      sand(q, w, h, wet, 14);
      q.strokeStyle = line; q.lineWidth = h * 0.022;
      [0.52, 0.76].forEach((t, r) => {
        q.beginPath(); q.moveTo(w * 0.05, h * t); q.lineTo(w * 0.95, h * t); q.stroke();
        for (let i = 0; i < 4; i++) { const x = w * (0.16 + i * 0.22 + (r ? 0.11 : 0)); q.beginPath(); q.moveTo(x, h * (t - 0.22)); q.lineTo(x, h * t); q.stroke(); }
      });
      for (let i = 0; i < 4; i++) { const x = w * (0.16 + i * 0.22); q.beginPath(); q.moveTo(x, h * 0.78); q.lineTo(x, h * 0.97); q.stroke(); }
    } else if (k === "star" || k === "fish") {
      const th = h * 0.2, cy = h * 0.4, path = (dy, sc) => (k === "star" ? starPath(q, w / 2, cy + dy + h * 0.03, w * 0.48 * sc, 0.6) : fishPath(q, w / 2, cy + dy, w * 0.47 * sc, h * 0.25 * sc));
      for (let i = 4; i >= 1; i--) { path((th * i) / 4, 1); q.fillStyle = i > 2 ? p[3] : p[2]; q.fill(); q.strokeStyle = q.fillStyle; q.lineWidth = 2; q.stroke(); }
      path(0, 1);
      sand(q, w, h, wet, 15);
      path(0, 1); q.strokeStyle = hi; q.lineWidth = w * 0.012; q.stroke();
      if (k === "star") {
        path(-h * 0.005, 0.5); q.strokeStyle = line; q.lineWidth = w * 0.022; q.stroke();
        path(h * 0.012, 0.5); q.strokeStyle = hi; q.lineWidth = w * 0.012; q.stroke();
      } else {
        q.fillStyle = p[3]; q.beginPath(); q.ellipse(w * 0.2, cy - h * 0.05, w * 0.028, w * 0.028, 0, 0, 7); q.fill();
        q.strokeStyle = line; q.lineWidth = w * 0.018;
        [0.34, 0.46, 0.58].forEach((x) => { q.beginPath(); q.arc(w * x, cy, h * 0.14, -1.0, 1.0); q.stroke(); });
        q.beginPath(); q.arc(w * 0.13, cy + h * 0.02, w * 0.05, 0.3, 1.5); q.stroke();
      }
    } else { // mound: 주저앉은 모래 더미
      q.beginPath();
      q.moveTo(0, h); q.bezierCurveTo(w * 0.1, h * 0.5, w * 0.28, 0, w * 0.5, 0); q.bezierCurveTo(w * 0.72, 0, w * 0.9, h * 0.5, w, h);
      q.closePath();
      sand(q, w, h, wet, 16);
    }
  }
  /* ---------- 임시 그림: 도구·꾸미기·바다 ---------- */
  function drawPail(q, w, h, col, fill) { // 양동이(위가 넓음)
    const dk = "rgba(0,0,0,.2)";
    q.lineCap = "round";
    q.strokeStyle = "#f7f1e2"; q.lineWidth = w * 0.05;
    q.beginPath(); q.ellipse(w * 0.5, h * 0.36, w * 0.36, h * 0.3, 0, Math.PI, 0); q.stroke();
    q.beginPath(); q.moveTo(w * 0.14, h * 0.36); q.lineTo(w * 0.86, h * 0.36); q.lineTo(w * 0.73, h * 0.92); q.quadraticCurveTo(w * 0.5, h * 0.98, w * 0.27, h * 0.92); q.closePath();
    q.fillStyle = col; q.fill();
    q.save(); q.clip();
    q.fillStyle = "rgba(255,255,255,.28)"; q.fillRect(w * 0.2, h * 0.3, w * 0.12, h * 0.7);
    q.fillStyle = dk; q.fillRect(w * 0.64, h * 0.3, w * 0.3, h * 0.7);
    q.restore();
    q.beginPath(); q.ellipse(w * 0.5, h * 0.36, w * 0.37, h * 0.085, 0, 0, 7);
    q.fillStyle = col; q.fill(); q.fillStyle = "rgba(255,255,255,.3)"; q.fill();
    q.beginPath(); q.ellipse(w * 0.5, h * 0.365, w * 0.31, h * 0.06, 0, 0, 7);
    if (fill === "water") { q.fillStyle = "#8fdcea"; q.fill(); q.fillStyle = "rgba(255,255,255,.7)"; q.beginPath(); q.ellipse(w * 0.42, h * 0.355, w * 0.1, h * 0.014, 0, 0, 7); q.fill(); }
    else {
      q.fillStyle = PD[2]; q.fill();
      q.beginPath(); q.moveTo(w * 0.2, h * 0.37); q.bezierCurveTo(w * 0.26, h * 0.1, w * 0.74, h * 0.1, w * 0.8, h * 0.37); q.quadraticCurveTo(w * 0.5, h * 0.45, w * 0.2, h * 0.37); q.closePath();
      sand(q, w, h, false, 21);
    }
  }
  function drawSpade(q, w, h) {
    q.lineCap = "round";
    q.strokeStyle = "#f2c035"; q.lineWidth = w * 0.1;
    q.beginPath(); q.moveTo(w * 0.76, h * 0.16); q.lineTo(w * 0.48, h * 0.52); q.stroke();
    q.strokeStyle = "rgba(255,255,255,.4)"; q.lineWidth = w * 0.03;
    q.beginPath(); q.moveTo(w * 0.73, h * 0.15); q.lineTo(w * 0.47, h * 0.49); q.stroke();
    q.strokeStyle = "#f2c035"; q.lineWidth = w * 0.09;
    q.beginPath(); q.moveTo(w * 0.66, h * 0.09); q.lineTo(w * 0.86, h * 0.24); q.stroke();
    q.save(); q.translate(w * 0.36, h * 0.66); q.rotate(0.66);
    q.beginPath(); q.moveTo(-w * 0.2, -h * 0.2); q.lineTo(w * 0.2, -h * 0.2); q.quadraticCurveTo(w * 0.24, h * 0.12, 0, h * 0.3); q.quadraticCurveTo(-w * 0.24, h * 0.12, -w * 0.2, -h * 0.2); q.closePath();
    q.fillStyle = "#e8544a"; q.fill();
    q.clip(); q.fillStyle = "rgba(255,255,255,.3)"; q.fillRect(-w * 0.16, -h * 0.2, w * 0.1, h * 0.5); q.fillStyle = "rgba(0,0,0,.16)"; q.fillRect(w * 0.06, -h * 0.2, w * 0.2, h * 0.5);
    q.restore();
  }
  const SHELLC = [["#fbe1d6", "#f3a99f"], ["#f1e8fb", "#c1a8e6"], ["#fff3d6", "#f2bd77"], ["#fff6b8", "#f0b92e"]];
  function drawShell(q, w, h, v) {
    const im = IMG[v === 1 ? "d-shell2" : "d-shell"];
    if (im && v < 2) return void q.drawImage(im, 0, 0, w, h);
    const c = SHELLC[v] || SHELLC[0], cx = w / 2, by = h * 0.9, R = w * 0.44;
    const a0 = Math.PI * 1.1, da = (Math.PI * 0.8) / 5;
    q.beginPath(); q.moveTo(cx - w * 0.1, by);
    q.lineTo(cx + Math.cos(a0) * R, by + Math.sin(a0) * R * 1.3);
    for (let i = 0; i < 5; i++) { const a1 = a0 + da * (i + 1), am = a0 + da * (i + 0.5); q.quadraticCurveTo(cx + Math.cos(am) * R * 1.18, by + Math.sin(am) * R * 1.52, cx + Math.cos(a1) * R, by + Math.sin(a1) * R * 1.3); }
    q.lineTo(cx + w * 0.1, by);
    q.closePath();
    const gr = q.createRadialGradient(cx - w * 0.12, h * 0.3, w * 0.04, cx, by, w * 0.75);
    gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, c[0]); gr.addColorStop(1, c[1]);
    q.fillStyle = gr; q.fill();
    q.strokeStyle = "rgba(120,60,50,.22)"; q.lineWidth = w * 0.022; q.lineCap = "round";
    for (let i = 1; i < 5; i++) { const a = a0 + da * i; q.beginPath(); q.moveTo(cx, by - h * 0.04); q.lineTo(cx + Math.cos(a) * R * 0.94, by + Math.sin(a) * R * 1.22); q.stroke(); }
    rr(q, cx - w * 0.14, by - h * 0.07, w * 0.28, h * 0.12, w * 0.05); q.fillStyle = c[1]; q.fill();
  }
  function drawStarfish(q, w, h, v) {
    const im = IMG["d-starfish"];
    if (im && !v) return void q.drawImage(im, 0, 0, w, h);
    const c = v ? ["#ffb9c9", "#e8607f"] : ["#ffc27a", "#ee7a3a"], cx = w / 2, cy = h * 0.54, R = w * 0.47;
    q.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5, b = a + Math.PI / 5, x = cx + Math.sin(a) * R, y = cy - Math.cos(a) * R, ix = cx + Math.sin(b) * R * 0.4, iy = cy - Math.cos(b) * R * 0.4, pa = a - Math.PI / 5;
      const jx = cx + Math.sin(pa) * R * 0.4, jy = cy - Math.cos(pa) * R * 0.4;
      if (!i) q.moveTo(jx, jy);
      q.quadraticCurveTo(x - (x - cx) * 0.12 + (jx - ix) * 0.08, y - (y - cy) * 0.12 + (jy - iy) * 0.08, x, y);
      q.quadraticCurveTo(x - (x - cx) * 0.12 - (jx - ix) * 0.08, y - (y - cy) * 0.12 - (jy - iy) * 0.08, ix, iy);
    }
    q.closePath();
    const gr = q.createRadialGradient(cx - w * 0.1, cy - h * 0.12, w * 0.03, cx, cy, R);
    gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
    q.fillStyle = gr; q.lineJoin = "round"; q.strokeStyle = c[1]; q.lineWidth = w * 0.07; q.stroke(); q.fill();
    q.fillStyle = "rgba(255,255,255,.55)";
    for (let i = 0; i < 5; i++) for (let j = 1; j < 4; j++) { const a = (i * 2 * Math.PI) / 5, r = R * 0.24 * j; q.beginPath(); q.arc(cx + Math.sin(a) * r, cy - Math.cos(a) * r, w * 0.022, 0, 7); q.fill(); }
  }
  function drawCrab(q, w, h) {
    const im = IMG["d-crab"] || IMG.crab;
    if (im) return void q.drawImage(im, 0, 0, w, h);
    q.strokeStyle = "#c93f33"; q.lineWidth = w * 0.06; q.lineCap = "round";
    [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(w * (0.5 + s * 0.25), h * (0.6 + i * 0.07)); q.lineTo(w * (0.5 + s * 0.44), h * (0.72 + i * 0.09)); q.stroke(); } q.beginPath(); q.arc(w * (0.5 + s * 0.36), h * 0.34, w * 0.1, 0, 7); q.fillStyle = "#e8544a"; q.fill(); });
    q.beginPath(); q.ellipse(w * 0.5, h * 0.6, w * 0.32, h * 0.24, 0, 0, 7); q.fillStyle = "#e8544a"; q.fill();
    [-1, 1].forEach((s) => { q.beginPath(); q.arc(w * (0.5 + s * 0.12), h * 0.36, w * 0.07, 0, 7); q.fillStyle = "#fff"; q.fill(); q.beginPath(); q.arc(w * (0.5 + s * 0.12), h * 0.37, w * 0.035, 0, 7); q.fillStyle = "#2b1d14"; q.fill(); });
  }
  function drawCloud(q, w, h) {
    q.fillStyle = "#fff";
    [[0.3, 0.62, 0.22], [0.5, 0.45, 0.28], [0.7, 0.6, 0.22], [0.5, 0.7, 0.3]].forEach(([x, y, r]) => { q.beginPath(); q.ellipse(w * x, h * y, w * r, h * r * 1.25, 0, 0, 7); q.fill(); });
    q.fillStyle = "rgba(150,190,220,.25)";
    q.beginPath(); q.ellipse(w * 0.5, h * 0.82, w * 0.36, h * 0.12, 0, 0, 7); q.fill();
  }
  function drawBoat(q, w, h) {
    q.fillStyle = "#fff8ea"; q.beginPath(); q.moveTo(w * 0.52, h * 0.05); q.lineTo(w * 0.9, h * 0.62); q.lineTo(w * 0.52, h * 0.62); q.closePath(); q.fill();
    q.fillStyle = "#ffd98a"; q.beginPath(); q.moveTo(w * 0.46, h * 0.2); q.lineTo(w * 0.46, h * 0.62); q.lineTo(w * 0.16, h * 0.62); q.closePath(); q.fill();
    q.fillStyle = "#d9483a"; q.beginPath(); q.moveTo(w * 0.06, h * 0.68); q.lineTo(w * 0.94, h * 0.68); q.quadraticCurveTo(w * 0.86, h * 0.96, w * 0.7, h * 0.96); q.lineTo(w * 0.3, h * 0.96); q.quadraticCurveTo(w * 0.12, h * 0.96, w * 0.06, h * 0.68); q.fill();
    q.fillStyle = "rgba(255,255,255,.3)"; q.fillRect(w * 0.12, h * 0.7, w * 0.76, h * 0.06);
  }

  KP.game({
    id: "sand",
    icon: "🏖️",
    badge: "NEW",
    name: "모래성 바닷가",
    cat: "make",
    bubble: false,
    art: "clay",
    setup(ctx) {
      KP.css("sand", `
        .snd{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:18px;background:#ecce96;touch-action:none;user-select:none;-webkit-user-select:none}
        .sndCam{position:absolute;inset:0}
        .sndCam canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
        .sndTray{position:absolute;z-index:3;display:grid;gap:6px;padding:8px;border-radius:20px;background:linear-gradient(#dba066,#c27f45);box-shadow:inset 0 3px 0 rgba(255,255,255,.28),inset 0 -5px 0 rgba(90,45,10,.22),0 6px 10px rgba(70,40,10,.3);transition:opacity .25s,transform .25s}
        .sndT{width:var(--b);height:var(--b);border:0;padding:0;margin:0;border-radius:24%;background:#fff7e3;box-shadow:0 4px 0 #b98a52;display:flex;align-items:center;justify-content:center;position:relative;transition:transform .1s;touch-action:manipulation;cursor:pointer}
        .sndT canvas,.sndT img{width:84%;height:84%;pointer-events:none;object-fit:contain}
        .sndT:active{transform:scale(.92)}
        .sndT.sel{background:#fff;box-shadow:0 0 0 4px #ffc928,0 4px 0 4px #d49a12;transform:scale(1.07);z-index:1}
        .sndT.sel:active{transform:scale(.97)}
        .sndBtn{position:absolute;z-index:3;border:0;padding:0;cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s,opacity .25s;touch-action:manipulation;
          background:radial-gradient(circle at 35% 25%,var(--h),var(--m) 60%,var(--d));box-shadow:inset 0 3px 4px rgba(255,255,255,.55),inset 0 -6px 8px rgba(0,0,0,.14),0 5px 8px rgba(60,40,10,.35)}
        .sndBtn:active{transform:scale(.9)}
        .sndBtn img{width:66%;height:66%;pointer-events:none;object-fit:contain}
        .sndGo{--h:#c9f1ff;--m:#4fb3e8;--d:#2a86c9}
        .sndGo img{width:74%;height:74%}
        .sndGo.ready{animation:sndP 1.6s ease-in-out infinite}
        .sndGo.ready:active{animation:none;transform:scale(.9)}
        @keyframes sndP{0%,60%,100%{transform:none}70%{transform:scale(1.1) rotate(-4deg)}80%{transform:scale(1.02) rotate(4deg)}90%{transform:scale(1.06)}}
        .sndShot{--h:#fff;--m:#fff3d6;--d:#f0d49a}
        .sndRe{--h:#fff3c4;--m:#ffc94a;--d:#f09a1e;animation:sndP 1.6s ease-in-out infinite}
        .sndRe i{position:absolute;right:-4%;top:-6%;width:44%;height:44%;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 3px rgba(0,0,0,.25)}
        .sndRe i img{width:74%;height:74%}
        .sndOff{opacity:0!important;pointer-events:none!important;animation:none!important}
        .sndSpot{position:absolute;width:4px;height:4px;pointer-events:none;z-index:1}
        .sndFlash{position:absolute;inset:0;z-index:6;background:#fff;pointer-events:none;animation:sndFl .42s ease-out forwards}
        @keyframes sndFl{from{opacity:.9}to{opacity:0}}
        @media (prefers-reduced-motion:reduce){.sndGo.ready,.sndRe{animation:none}}
      `);
      const host = U.el("div", "snd"), cam = U.el("div", "sndCam"), cv = document.createElement("canvas"), spot = U.el("div", "sndSpot");
      cam.appendChild(cv);
      const tray = U.el("div", "sndTray");
      const TOOLS = ["bucket", "mold", "shovel", "finger", "deco", "water"], TNAME = { bucket: "양동이로 모래 탑 찍기", mold: "모양 틀 찍기", shovel: "삽으로 파기", finger: "손가락으로 긋기", deco: "꾸미기", water: "물 붓기" };
      const tb = {};
      TOOLS.forEach((k) => {
        const b = (tb[k] = U.btn("", "sndT"));
        b.setAttribute("aria-label", TNAME[k]);
        if (k === "finger") b.innerHTML = KP.E("👆", "flat");
        else { const c = document.createElement("canvas"); c.width = c.height = 128; b.appendChild(c); }
        tray.appendChild(b);
      });
      const go = U.btn(KP.E("🌊", "flat"), "sndBtn sndGo"), shotB = U.btn(KP.ui("camera", "📸"), "sndBtn sndShot"), reB = U.btn(KP.E("🏰", "flat") + "<i>" + KP.E("↩️", "flat") + "</i>", "sndBtn sndRe sndOff");
      go.setAttribute("aria-label", "파도 부르기");
      shotB.setAttribute("aria-label", "사진 찍어 저장하기");
      reB.setAttribute("aria-label", "다시 세우기");
      host.append(cam, spot, tray, reB, shotB, go);
      ctx.body.appendChild(host);
      const g = cv.getContext("2d");
      const calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

      /* ================= 상태 ================= */
      const V = { W: 0, H: 0, d: 1, port: false, shore: 0, hor: 0, u: 100, x0: 0.03, y1: 1, sx: 0, sy: 0 }, R = { x: 0, y: 0, w: 1, h: 1 };
      const h = new Float32Array(N), wa = new Float32Array(N), wet = new Float32Array(N), tmp = new Float32Array(N);
      const rc = document.createElement("canvas");
      rc.width = GW; rc.height = GH;
      const rg = rc.getContext("2d"), rid = rg.createImageData(GW, GH);
      const rc2 = document.createElement("canvas"); // 3배로 한 번 늘려 둠 → 화면에 늘릴 때 칸 모서리(계단)가 덜 보임
      rc2.width = GW * 3; rc2.height = GH * 3;
      const rg2 = rc2.getContext("2d");
      let bgC = null, dirty = [0, 0, GW - 1, GH - 1], SPR = {}, cb = null; // cb: 자국·물이 있는 범위(그 부분만 그림)
      let P = [], D = [], nid = 1, tool = "bucket", mi = 0, di = 0, state = "off", round = 0, prev = null;
      let T = 0, seq = [], parts = [], stamps = [], clouds = [], glints = [];
      let fps = 60, dq = 0, lite = false, lagT = 0, lastDraw = 0, lastTouch = -99, lastTalk = -99, talked = "", demo = false;
      let waterT = 0, flowN = 0, wetAny = false, dryT = 0, dryRate = 0.05, saveAt = 0, slow = 1, slowT = 0, punch = 0, shake = 0, wasCam = "";
      let wv = null;
      const drags = new Map();
      const X = (x) => R.x + x * R.w, Y = (y) => R.y + y * R.h, ds = (y) => 0.8 + 0.2 * y;
      const nx = (sx) => U.clamp((sx - R.x) / R.w, V.x0 + 0.03, 0.97), ny = (sy) => U.clamp((sy - R.y) / R.h, 0.03, V.y1); // 화면 → 모래밭 자리(놀 수 있는 범위 안)
      const cx = (x) => U.clamp(x, V.x0 + 0.04, 0.95);
      const byId = (id) => P.find((p) => p.id === id);
      const baseOf = (p) => { for (let q; p.on && (q = byId(p.on)); ) p = q; return p; };
      const colOf = (b) => { const L = [b]; for (let i = 0; i < L.length; i++) P.forEach((q) => q.on === L[i].id && L.push(q)); return L; };
      const at = (t, fn) => seq.push({ t: T + t, fn });
      const mark = (x0, y0, x1, y1) => { dirty = dirty ? [Math.min(dirty[0], x0), Math.min(dirty[1], y0), Math.max(dirty[2], x1), Math.max(dirty[3], y1)] : [x0, y0, x1, y1]; };
      const markAll = () => (dirty = [0, 0, GW - 1, GH - 1]);
      function talk(t, force) {
        if (!force && (KP.voice.busy() || T - lastTalk < 3)) return;
        if (t === talked && T - lastTalk < 2.5) return;
        lastTalk = T; talked = t;
        ctx.tell(t);
      }
      /** 앞말이 끝나길 잠깐 기다렸다 말함(말이 서로 자르지 않게) */
      function talkNext(t, wait) {
        if (wait > 0 && KP.voice.busy()) at(0.1, () => talkNext(t, wait - 0.1));
        else talk(t, true);
      }
      const snd = {
        t: {},
        lim(k, ms) { const n = performance.now(); if (n - (this.t[k] || 0) < ms) return false; this.t[k] = n; return true; },
        stamp(x, lv) {
          A.note(NOTES[U.clamp(Math.floor(x * 5) + lv * 2, 0, NOTES.length - 1)], { inst: "marimba", dur: 0.22, vol: 0.24 });
          A.tone(150, { to: 62, dur: 0.11, vol: 0.26 });
          A.noise({ dur: 0.1, vol: 0.15, hp: 2600 });
        },
        dig() { if (this.lim("dig", 80)) A.noise({ dur: 0.11, vol: 0.13, bp: 1300 + Math.random() * 900, q: 0.9 }); },
        fin() { if (this.lim("fin", 70)) A.noise({ dur: 0.07, vol: 0.07, hp: 4200 }); },
        water() { if (this.lim("wat", 240)) A.sfx("water"); },
        deco(k) { k === "crab" ? A.sfx("boing") : k === "flag" ? A.sfx("snap") : A.sfx("drop"); A.note(U.pick(["E5", "G5", "A5", "C6"]), { inst: "bell", dur: 0.3, vol: 0.14, when: 0.05 }); },
        full() { A.sfx("boing"); },
        hit() { A.kick({ vol: 0.5 }); A.tone(230, { to: 70, dur: 0.36, vol: 0.2 }); A.noise({ dur: 0.3, vol: 0.2, bp: 900, bpTo: 2600, q: 0.6 }); },
      };

      /* ================= 화면 맞추기 ================= */
      function layout() {
        const W = host.clientWidth, H = host.clientHeight;
        if (!W || !H) return;
        V.W = W; V.H = H; V.port = W < H * 0.95;
        const low = !V.port && H < 460;
        V.shore = Math.round(H * (V.port ? 0.27 : 0.31)); V.hor = Math.round(V.shore * 0.46);
        const top = V.shore + H * 0.035;
        let bs, gb;
        if (V.port) {
          bs = Math.floor(U.clamp((W - 20 - 5 * 6) / 6, 44, 74));
          const th = bs + 16;
          tray.style.cssText = "--b:" + bs + "px;grid-template-columns:repeat(6," + bs + "px);left:50%;bottom:6px;margin-left:" + -(6 * bs + 30 + 16) / 2 + "px";
          Object.assign(R, { x: 0, y: top, w: W, h: H - top });
          V.x0 = 0.03; V.y1 = (H - th - 12 - top) / (H - top);
          gb = Math.round(U.clamp(W * 0.2, 64, 104));
          V.gbY = th + 16;
        } else {
          const cols = low ? 2 : 1, rows = 6 / cols;
          bs = Math.floor(U.clamp((H - 28 - (rows - 1) * 6) / rows, 44, low ? 64 : 82));
          const tw = cols * bs + (cols - 1) * 6 + 16, tH = rows * bs + (rows - 1) * 6 + 16;
          tray.style.cssText = "--b:" + bs + "px;grid-template-columns:repeat(" + cols + "," + bs + "px);left:8px;top:" + Math.max(4, (H - tH) / 2) + "px";
          Object.assign(R, { x: 0, y: top, w: W, h: H - top });
          V.x0 = (tw + 16) / W; V.y1 = 0.985;
          gb = Math.round(U.clamp(H * 0.17, 64, 116));
          V.gbY = 10;
        }
        const sb = Math.round(U.clamp(gb * 0.6, 48, 66)), rb = Math.round(U.clamp(gb * 0.76, 52, 88));
        go.style.cssText = "width:" + gb + "px;height:" + gb + "px;right:10px;bottom:" + V.gbY + "px";
        shotB.style.cssText = "width:" + sb + "px;height:" + sb + "px;right:" + (10 + (gb - sb) / 2) + "px;bottom:" + (V.gbY + gb + 10) + "px";
        reB.style.cssText = "width:" + rb + "px;height:" + rb + "px;right:" + (gb + 22) + "px;bottom:" + (V.gbY + (gb - rb) / 2) + "px";
        V.sx = X(V.x0 + (1 - V.x0) * 0.45); V.sy = Y(V.y1 * 0.56);
        spot.style.left = V.sx + "px"; spot.style.top = V.sy + "px";
        V.u = U.clamp(Math.min(R.w * (1 - V.x0) * 0.2, R.h * V.y1 * (low ? 0.4 : 0.3)), 44, 140); // 폰 가로는 모래밭이 낮아 조금 더 크게
        V.d = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][dq]);
        cv.width = Math.round(W * V.d); cv.height = Math.round(H * V.d);
        SPR = {};
        bakeBg();
        const r = rnd(5);
        clouds = [[0.2, 0.2, 0.2, 5], [0.62, 0.1, 0.15, 3.2], [0.9, 0.3, 0.12, 2.2]].map(([x, y, w, v]) => ({ x: x * W, y: y * V.hor * 1.6, w: w * (V.port ? 1.8 : 1) * W, v: (v * W) / 1000 }));
        glints = [...Array(16)].map(() => { const k = r(); return { x: r() * W, y: V.hor + 4 + k * (V.shore - V.hor - 10), w: (6 + k * 22) * (W / 1000 + 0.4), ph: r() * 7 }; });
        faces();
        posAll();
      }
      function spr(key, w, h, fn) {
        let c = SPR[key];
        if (c) return c;
        c = document.createElement("canvas");
        c.width = Math.max(2, Math.ceil(w * V.d)); c.height = Math.max(2, Math.ceil(h * V.d));
        const q = c.getContext("2d");
        q.scale(c.width / w, c.height / h);
        fn(q, w, h);
        return (SPR[key] = c);
      }
      const sPiece = (k, wt) => spr("p" + k + (wt ? "w" : ""), SZ[k][0] * V.u, SZ[k][1] * V.u, (q, w, hh) => drawPiece(q, k, w, hh, wt));
      const sMold = (k) => spr("m" + k, SZ[k][0] * V.u, SZ[k][1] * V.u, (q, w, hh) => { // 틀: 조각 모양의 색 플라스틱
        drawPiece(q, k, w, hh, false);
        q.globalCompositeOperation = "source-atop";
        q.fillStyle = MOLDC[k]; q.fillRect(0, 0, w, hh);
        q.fillStyle = "rgba(255,255,255,.3)"; q.fillRect(w * 0.12, 0, w * 0.14, hh);
        q.fillStyle = "rgba(0,0,0,.16)"; q.fillRect(w * 0.7, 0, w * 0.3, hh);
      });
      const sDeco = (k, v) => spr("d" + k + v, V.u * 0.5, V.u * 0.5, (q, w, hh) => (k === "shell" ? drawShell(q, w, hh, v) : k === "starfish" ? drawStarfish(q, w, hh, v) : drawCrab(q, w, hh)));
      const sTool = (k) => spr("t" + k, V.u * 0.8, V.u * 0.8, (q, w, hh) => toolArt(q, k, w, hh));
      function toolArt(q, k, w, hh) {
        const im = IMG["t-" + k];
        if (im) q.drawImage(im, 0, 0, w, hh);
        else if (k === "shovel") drawSpade(q, w, hh);
        else drawPail(q, w, hh, k === "water" ? "#39b6a8" : "#4f8ebf", k === "water" ? "water" : "sand");
      }
      /** 도구 단추 얼굴 (틀·꾸미기는 '다음에 나올 것') */
      function faces() {
        TOOLS.forEach((k) => {
          const c = tb[k].firstChild;
          if (!c || !c.getContext) return;
          const q = c.getContext("2d");
          q.setTransform(1, 0, 0, 1, 0, 0);
          q.clearRect(0, 0, 128, 128);
          if (k === "mold") { const m = MOLDS[mi], z = SZ[m], s = 112 / Math.max(z[0], z[1]); q.translate(64 - (z[0] * s) / 2, 64 - (z[1] * s) / 2); drawPiece(q, m, z[0] * s, z[1] * s, false); }
          else if (k === "deco") {
            const d = DECOS[di];
            q.translate(10, 10);
            if (d === "flag") { q.translate(0, 0); drawFlag(q, 40, 104, 100, 0, 0); }
            else d === "shell" ? drawShell(q, 108, 108, 0) : d === "starfish" ? drawStarfish(q, 108, 108, 0) : drawCrab(q, 108, 108);
          } else { q.translate(6, 6); toolArt(q, k, 116, 116); }
          tb[k].classList.toggle("sel", tool === k);
        });
        tb.finger.classList.toggle("sel", tool === "finger");
      }
      /** 깃발: (x, y) = 깃대 밑. hh = 깃대 길이 */
      function drawFlag(q, x, y, hh, v, t) {
        const fw = hh * 0.62, fh = hh * 0.42, wv2 = Math.sin(t * 5) * fh * 0.1;
        q.lineCap = "round";
        q.strokeStyle = "#a56a3a"; q.lineWidth = Math.max(2, hh * 0.06);
        q.beginPath(); q.moveTo(x, y); q.lineTo(x, y - hh); q.stroke();
        q.beginPath(); q.moveTo(x, y - hh * 0.98);
        q.quadraticCurveTo(x + fw * 0.5, y - hh * 0.98 + wv2, x + fw, y - hh * 0.98 + fh * 0.5 + wv2 * 0.6);
        q.quadraticCurveTo(x + fw * 0.5, y - hh * 0.98 + fh - wv2, x, y - hh * 0.98 + fh);
        q.closePath();
        q.fillStyle = FLAGC[v % FLAGC.length]; q.fill();
        q.fillStyle = "rgba(255,255,255,.28)"; q.beginPath(); q.moveTo(x, y - hh * 0.98); q.quadraticCurveTo(x + fw * 0.4, y - hh * 0.96 + wv2, x + fw * 0.6, y - hh * 0.98 + fh * 0.3 + wv2 * 0.5); q.lineTo(x, y - hh * 0.98 + fh * 0.3); q.closePath(); q.fill();
        q.fillStyle = "#f2c035"; q.beginPath(); q.arc(x, y - hh, Math.max(2, hh * 0.05), 0, 7); q.fill();
      }
      /** 배경 한 장: 그림 파일이 있으면 그 그림(물가 선 = 위에서 38%), 없으면 임시 그림 */
      function bgCover() {
        const im = IMG.bg, W = V.W, H = V.H, SF = 0.38;
        const k = Math.max(W / im.width, (H - V.shore) / (im.height * (1 - SF)), V.shore / (im.height * SF));
        return { x: (W - im.width * k) / 2, y: V.shore - SF * im.height * k, w: im.width * k, h: im.height * k };
      }
      function bakeBg() {
        const W = V.W, H = V.H;
        bgC = bgC || document.createElement("canvas");
        bgC.width = cv.width; bgC.height = cv.height;
        const q = bgC.getContext("2d");
        q.setTransform(V.d, 0, 0, V.d, 0, 0);
        if (IMG.bg) { const b = bgCover(); q.drawImage(IMG.bg, b.x, b.y, b.w, b.h); return; }
        let gr = q.createLinearGradient(0, 0, 0, V.hor);
        gr.addColorStop(0, "#7cc4ee"); gr.addColorStop(1, "#d6eefa");
        q.fillStyle = gr; q.fillRect(0, 0, W, V.hor + 1);
        gr = q.createRadialGradient(W * 0.13, V.hor * 0.38, 2, W * 0.13, V.hor * 0.38, V.hor * 1.1);
        gr.addColorStop(0, "rgba(255,246,196,.95)"); gr.addColorStop(0.22, "rgba(255,242,180,.55)"); gr.addColorStop(1, "rgba(255,242,180,0)");
        q.fillStyle = gr; q.fillRect(0, 0, W, V.hor);
        q.fillStyle = "#fff3b4"; q.beginPath(); q.arc(W * 0.13, V.hor * 0.38, V.hor * 0.2, 0, 7); q.fill();
        // 먼 섬
        q.fillStyle = "#9cc7a2"; q.beginPath(); q.ellipse(W * 0.84, V.hor + 2, W * 0.09, V.hor * 0.2, 0, Math.PI, 0); q.fill();
        q.fillStyle = "#b7d9b0"; q.beginPath(); q.ellipse(W * 0.8, V.hor + 2, W * 0.05, V.hor * 0.11, 0, Math.PI, 0); q.fill();
        gr = q.createLinearGradient(0, V.hor, 0, V.shore + 4);
        gr.addColorStop(0, "#2f86c4"); gr.addColorStop(0.55, "#4ab2d8"); gr.addColorStop(1, "#8ddbe0");
        q.fillStyle = gr; q.fillRect(0, V.hor, W, V.shore - V.hor + 4);
        const r = rnd(3);
        q.fillStyle = "rgba(255,255,255,.14)";
        for (let i = 0; i < 9; i++) { const k = r(), y = V.hor + 5 + k * (V.shore - V.hor - 8); q.beginPath(); q.ellipse(r() * W, y, (0.05 + k * 0.12) * W, 1.2 + k * 2.4, 0, 0, 7); q.fill(); }
        gr = q.createLinearGradient(0, V.shore, 0, H);
        gr.addColorStop(0, "#f4deab"); gr.addColorStop(0.5, "rgb(" + C0 + ")"); gr.addColorStop(1, "#e3c083");
        q.fillStyle = gr; q.fillRect(0, V.shore, W, H - V.shore);
        for (let i = 0; i < 7; i++) { // 완만한 모래 언덕 결
          q.fillStyle = i % 2 ? "rgba(255,248,220,.1)" : "rgba(170,120,60,.06)";
          q.beginPath(); q.ellipse(r() * W, V.shore + r() * (H - V.shore), (0.2 + r() * 0.3) * W, (0.03 + r() * 0.05) * H, r() * 0.3 - 0.15, 0, 7); q.fill();
        }
        gr = q.createLinearGradient(0, V.shore, 0, V.shore + H * 0.06);
        gr.addColorStop(0, "rgba(150,108,62,.42)"); gr.addColorStop(1, "rgba(150,108,62,0)");
        q.fillStyle = gr; q.fillRect(0, V.shore, W, H * 0.06);
        grain(q, 0, V.shore, W, H, Math.min(9000, Math.round((W * (H - V.shore)) / 110)), 9, false);
      }

      /* ================= 높이 지도 ================= */
      /** 칸마다 밝고 어두움을 계산해 작은 그림(rc)에 씀. 평평하고 마른 칸은 투명 → 배경 모래가 그대로 보임 */
      function shade(x0, y0, x1, y1) {
        x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(GW - 1, x1 | 0); y1 = Math.min(GH - 1, y1 | 0);
        if (x1 < x0 || y1 < y0) return;
        const px = rid.data, r0 = C0[0], g0 = C0[1], b0 = C0[2], full = !x0 && !y0 && x1 === GW - 1 && y1 === GH - 1;
        let bx0 = GW, by0 = GH, bx1 = -1, by1 = -1;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const i = y * GW + x, hc = h[i], o = i * 4;
            const xl = x > 0 ? -1 : 0, xr = x < GW - 1 ? 1 : 0, yu = y > 0 ? -GW : 0, yd = y < GH - 1 ? GW : 0;
            const s = ((h[i + xr] - h[i + xl]) * 2 + h[i + xr + yu] - h[i + xl + yu] + h[i + xr + yd] - h[i + xl + yd] + (h[i + yd] - h[i + yu]) * 2 + h[i + yd + xl] - h[i + yu + xl] + h[i + yd + xr] - h[i + yu + xr]) * 0.36;
            let r = r0, gg = g0, b = b0, keep = 1, a;
            if (hc < -0.012) { a = Math.min(0.44, -hc * 0.46); r += (150 - r) * a; gg += (104 - gg) * a; b += (58 - b) * a; keep *= 1 - a; }
            if (s < -0.006) { a = Math.min(0.62, -s); r += (88 - r) * a; gg += (54 - gg) * a; b += (26 - b) * a; keep *= 1 - a; }
            else if (s > 0.006) { a = Math.min(0.55, s * 0.85); r += (255 - r) * a; gg += (249 - gg) * a; b += (226 - b) * a; keep *= 1 - a; }
            const wt = wet[i];
            if (wt > 0.01) { a = (wt > 1 ? 1 : wt) * 0.32; r += (128 - r) * a; gg += (88 - gg) * a; b += (48 - b) * a; keep *= 1 - a; }
            const wd = wa[i];
            if (wd > 0.012) { a = Math.min(0.88, wd * 7); const dp = Math.min(1, wd * 2.4); r += (128 - 78 * dp - r) * a; gg += (212 - 60 * dp - gg) * a; b += (226 - 22 * dp - b) * a; keep *= 1 - a; }
            const al = 1 - keep;
            if (al < 0.006) px[o + 3] = 0;
            else {
              px[o] = (r - r0 * keep) / al; px[o + 1] = (gg - g0 * keep) / al; px[o + 2] = (b - b0 * keep) / al; px[o + 3] = al * 255;
              if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
            }
          }
        if (bx1 < 0) { if (full) cb = null; }
        else if (full || !cb) cb = [bx0, by0, bx1, by1];
        else cb = [Math.min(cb[0], bx0), Math.min(cb[1], by0), Math.max(cb[2], bx1), Math.max(cb[3], by1)];
        rg.putImageData(rid, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      }
      /** 화면의 (sx, sy)를 반지름 rpx 로 파냄. rate: 한 번에 다가가는 정도, deep: 가장 깊은 곳(음수), rim: 둘레에 쌓이는 둑 */
      function dab(sx, sy, rpx, rate, deep, rim) {
        const cx = ((sx - R.x) / R.w) * GW, cy = ((sy - R.y) / R.h) * GH, rx = Math.max(1.3, (rpx / R.w) * GW), ry = Math.max(1.3, (rpx / R.h) * GH), E = rim ? 1.6 : 1;
        const x0 = Math.max(0, Math.floor(cx - rx * E)), x1 = Math.min(GW - 1, Math.ceil(cx + rx * E)), y0 = Math.max(0, Math.floor(cy - ry * E)), y1 = Math.min(GH - 1, Math.ceil(cy + ry * E));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy;
            if (d2 >= E * E) continue;
            const i = y * GW + x;
            if (d2 < 1) { const f = 1 - d2, t = deep * f * f * (3 - 2 * f); if (h[i] > t) h[i] += (t - h[i]) * rate; }
            else if (rim) { const k = 1 - Math.abs(Math.sqrt(d2) - 1.28) / 0.32; if (k > 0 && h[i] > -0.08 && h[i] < 0.26) h[i] += rim * k; }
          }
        mark(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
        if (waterT < 1.5) waterT = 1.5;
        saveAt = T + 1.2;
      }
      function pour(sx, sy, amt) {
        const cx = ((sx - R.x) / R.w) * GW, cy = ((sy - R.y) / R.h) * GH, rx = Math.max(2, ((V.u * 0.2) / R.w) * GW), ry = Math.max(2, ((V.u * 0.2) / R.h) * GH);
        const x0 = Math.max(0, Math.floor(cx - rx * 1.4)), x1 = Math.min(GW - 1, Math.ceil(cx + rx * 1.4)), y0 = Math.max(0, Math.floor(cy - ry * 1.4)), y1 = Math.min(GH - 1, Math.ceil(cy + ry * 1.4));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy, i = y * GW + x;
            if (d2 < 1) wa[i] = Math.min(1.4, wa[i] + amt * (1 - d2));
            if (d2 < 1.96 && wet[i] < 1) wet[i] = 1;
          }
        waterT = 4; wetAny = true; saveAt = T + 1.2;
        mark(x0, y0, x1, y1);
      }
      /** 물이 낮은 쪽으로 흐름. 평평한 모래 위의 물은 스며들어 젖은 자국만 남김 */
      function flow() {
        for (let pass = 0; pass < 2; pass++) {
          const rev = flowN++ & 1;
          for (let k = 0; k < N; k++) {
            const i = rev ? N - 1 - k : k;
            let wi = wa[i];
            if (wi <= 0) continue;
            if (wi < 0.004) { wa[i] = 0; continue; }
            const hi = h[i], x = i % GW;
            if (hi > -0.05) { wi = wi * 0.9 - 0.003; if (wi < 0) wi = 0; }
            let t = hi + wi, n, f;
            if (x > 0) { n = i - 1; f = (t - h[n] - wa[n]) * 0.25; if (f > 0.0015) { if (f > wi) f = wi; wa[n] += f; wi -= f; t -= f; if (wet[n] < 1) wet[n] = 1; } }
            if (x < GW - 1) { n = i + 1; f = (t - h[n] - wa[n]) * 0.25; if (f > 0.0015) { if (f > wi) f = wi; wa[n] += f; wi -= f; t -= f; if (wet[n] < 1) wet[n] = 1; } }
            if (i >= GW) { n = i - GW; f = (t - h[n] - wa[n]) * 0.25; if (f > 0.0015) { if (f > wi) f = wi; wa[n] += f; wi -= f; t -= f; if (wet[n] < 1) wet[n] = 1; } }
            if (i < N - GW) { n = i + GW; f = (t - h[n] - wa[n]) * 0.25; if (f > 0.0015) { if (f > wi) f = wi; wa[n] += f; wi -= f; if (wet[n] < 1) wet[n] = 1; } }
            wa[i] = wi;
          }
        }
        wetAny = true;
        markAll();
      }
      function dry(dt) {
        dryT += dt;
        if (dryT < 0.15 || !wetAny) return;
        const r = dryT * dryRate;
        let any = false;
        dryT = 0;
        for (let i = 0; i < N; i++) {
          const v = wet[i];
          if (v > 0 && wa[i] <= 0.012) { wet[i] = v > r ? v - r : 0; any = any || v > r; }
        }
        wetAny = any;
        if (!any) dryRate = 0.05;
        markAll();
      }
      /* ---------- 저장 ---------- */
      function pack(a, lo, hi) {
        const qv = (v) => Math.round(U.clamp((v - lo) / (hi - lo), 0, 1) * 250), z = qv(0);
        let s = "", any = false, i = 0;
        while (i < N) {
          const v = qv(a[i]);
          let n = 1;
          while (i + n < N && n < 255 && qv(a[i + n]) === v) n++;
          if (v !== z) any = true;
          s += String.fromCharCode(v, n);
          i += n;
        }
        return any ? btoa(s) : "";
      }
      function unpack(s, a, lo, hi) {
        a.fill(0);
        if (!s || typeof s !== "string") return;
        try {
          const b = atob(s);
          for (let j = 0, i = 0; j + 1 < b.length && i < N; j += 2) {
            const v = lo + (b.charCodeAt(j) / 250) * (hi - lo), n = b.charCodeAt(j + 1);
            a.fill(Math.abs(v) < 0.004 ? 0 : v, i, Math.min(N, i + n));
            i += n;
          }
        } catch (e) { a.fill(0); }
      }
      const r4 = (v) => Math.round(v * 1e4) / 1e4;
      function serialize() {
        return {
          v: 1,
          P: P.filter((p) => !p.melting).map((p) => [p.id, p.k, r4(p.x), r4(p.y), p.on, p.lv]),
          D: D.map((d) => [d.id, d.k, d.v, r4(d.x), r4(d.y), d.on, r4(d.ox || 0), r4(d.oy || 0)]),
          h: pack(h, -1, 0.6), w: pack(wa, 0, 1.5),
        };
      }
      function save() { saveAt = 0; if (state === "build") KP.store.set("sand:beach", serialize()); }
      const mkP = (a, add, b) => ({ id: a[0] + add, k: a[1], x: a[2], y: a[3], on: a[4] ? a[4] + add : 0, lv: a[5] | 0, b, sq: 0, sv: 0, m: 0, md: 0, melting: false, fade: 1, wet: 0 });
      const mkD = (a, add, b) => ({ id: a[0] + add, k: a[1], v: a[2] | 0, x: a[3], y: a[4], on: a[5] ? a[5] + add : 0, ox: a[6] || 0, oy: a[7] || 0, b, sq: 0, sv: 0, a: 0, fl: null, tx: a[3], wait: 1 + Math.random() * 3, walk: 0, hy: 0, hv: 0, pan: 0 });
      const okP = (a) => Array.isArray(a) && SZ[a[1]] && a[1] !== "mound" && isFinite(a[2]) && isFinite(a[3]);
      const okD = (a) => Array.isArray(a) && DECOS.includes(a[1]) && isFinite(a[3]) && isFinite(a[4]);
      function restore() {
        const s = KP.store.get("sand:beach", null);
        P = []; D = []; nid = 1;
        h.fill(0); wa.fill(0); wet.fill(0);
        if (s && s.v === 1) {
          P = (s.P || []).filter(okP).slice(0, MAXP + 4).map((a) => mkP(a, 0, -9));
          D = (s.D || []).filter(okD).slice(0, MAXD + 6).map((a) => mkD(a, 0, -9));
          P = P.filter((p) => !p.on || P.some((q) => q.id === p.on));
          D.forEach((d) => { if (d.on && !P.some((q) => q.id === d.on)) d.on = 0; });
          unpack(s.h, h, -1, 0.6); unpack(s.w, wa, 0, 1.5);
          for (let i = 0; i < N; i++) if (wa[i] > 0.012) wet[i] = 1;
        } else D.push(mkD([1, "crab", 0, 0.72, 0.5, 0], 0, -9), mkD([2, "shell", 0, 0.3, 0.74, 0], 0, -9));
        prev = KP.store.get("sand:prev", null);
        if (!prev || prev.v !== 1) prev = null;
        const ids = (L) => (Array.isArray(L) ? L.map((a) => +(a && a[0]) || 0) : []); // 번호는 예전 기록과도 겹치지 않게
        nid = Math.max(0, ...P.map((p) => p.id), ...D.map((d) => d.id), ...(prev ? [...ids(prev.P), ...ids(prev.D)] : [])) + 1;
        markAll();
      }

      /* ================= 조각 ================= */
      function setPos(p, x, y, sc, by) {
        const z = SZ[p.k], k = V.u * sc * Math.pow(0.82, p.lv), age = T - p.b, pop = age < 0 ? 0 : age < 0.24 ? back(age / 0.24) : 1;
        p._x = x; p._y = y; p._by = by; p._sc = sc; p._w = z[0] * k; p._h = z[1] * k; p._pop = pop; p._ok = true;
        p._hc = p._h * (1 - 0.25 * p.sq) * (1 - 0.8 * ss(p.m)) * pop * Math.min(1, p.fade * 1.5);
        for (const c of P) if (c.on === p.id) setPos(c, x, y - p._hc * (TOPK[p.k] || 0.8), sc, by);
      }
      function posAll() {
        for (const p of P) p._ok = false;
        for (const p of P) if (!p.on) setPos(p, X(p.x), Y(p.y), ds(p.y), Y(p.y));
      }
      function pieceAt(sx, sy) {
        let best = null;
        for (const p of P) {
          if (!p._ok || p.melting || T < p.b) continue;
          if (Math.abs(sx - p._x) < p._w * 0.5 && sy < p._y + 3 && sy > p._y - p._hc && (!best || p._by > best._by || (p._by === best._by && p.lv > best.lv))) best = p;
        }
        return best;
      }
      function burst(x, y, n, o) {
        o = o || {};
        const cap = lite ? 110 : 240, u = V.u;
        for (let i = 0; i < n && parts.length < cap; i++) {
          const a = Math.random() * 6.283, sp = (o.sp || 1) * u * (0.6 + Math.random() * 2);
          parts.push({ x: x + Math.cos(a) * (o.r || 0), y: y + Math.sin(a) * (o.r || 0) * 0.4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.45 - u * (o.lift == null ? 2 : o.lift) * (0.5 + Math.random()), g: u * (o.g == null ? 11 : o.g), t: 0, life: (o.life || 0.42) * (0.7 + Math.random() * 0.6), r: (o.size || 1) * u * (0.012 + Math.random() * 0.02), k: o.k || 0, c: o.c || U.pick(PD) });
        }
      }
      function stampAt(sx, sy, k, drag) {
        const hit = drag ? null : pieceAt(sx, sy);
        let o;
        if (hit) {
          const base = baseOf(hit), col = colOf(base), top = col[col.length - 1];
          if (TOPK[top.k] && col.length < TIERS) o = { on: top.id, lv: top.lv + 1, x: base.x, y: base.y };
          else { // 더 못 올림: 통통 흔들리고, 꼭대기에 깃발이 없으면 깃발 선물
            col.forEach((q) => (q.sv += 6));
            snd.full();
            burst(top._x, top._y - top._hc, 8, { lift: 2.4 });
            if (col.length >= TIERS && !D.some((d) => d.on === top.id)) addDeco("flag", top._x, top._y - top._hc * 0.9, top);
            return null;
          }
        } else o = { on: 0, lv: 0, x: nx(sx), y: ny(sy) };
        const p = mkP([nid++, k, o.x, o.y, o.on, o.lv], 0, T + 0.07);
        p.sv = 8;
        P.push(p);
        posAll();
        stamps.push({ x: p._x, y: p._y, k, t: T, w: p._w, h: p._h });
        burst(p._x, p._y - 2, lite ? 8 : 14, { r: p._w * 0.45, sp: 0.9 });
        snd.stamp(p.x, p.lv);
        if (P.length > MAXP) { const old = P.find((q) => !q.on && !q.melting && q !== baseOf(p)); if (old) crumble(old, false); }
        if (colOf(baseOf(p)).length === 3) talk("우와, 높다!");
        if (!go.classList.contains("ready")) { go.classList.add("ready"); ctx.hint(() => go, "파도를 불러 볼까요?"); }
        saveAt = T + 1.2;
        return p;
      }
      /** 탑 하나가 위층부터 차례로 주저앉음 (wave: 파도에 젖어서) */
      function crumble(base, wave) {
        const col = colOf(base).filter((q) => !q.melting).sort((a, b) => b.lv - a.lv);
        col.forEach((q, i) => { q.melting = true; q.md = i * (wave ? 0.24 : 0.17); q.byWave = wave; });
      }
      function meltStart(p) {
        D.forEach((d) => {
          if (d.on !== p.id) return;
          const [x, y] = decoPos(d);
          d.on = 0;
          if (p.byWave) floatOff(d, x, y);
          else { d.x = nx(x + (Math.random() - 0.5) * V.u * 0.3); d.y = ny(p._by + V.u * 0.08); d.sv = 7; d.tx = d.x; }
        });
        burst(p._x, p._y - p._hc * 0.5, lite ? 6 : 12, { r: p._w * 0.4, lift: 1.4, sp: 1.1, c: p.byWave ? U.pick(PW) : undefined });
        if (p.byWave) { burst(p._x, p._y - p._hc * 0.3, lite ? 5 : 10, { k: 1, r: p._w * 0.5, lift: 2.6, c: "#fff", size: 2.2, life: 0.6 }); A.tone(180 - p.lv * 20, { to: 60, dur: 0.3, vol: 0.16 }); shake = Math.max(shake, 5); }
        else A.noise({ dur: 0.25, vol: 0.12, bp: 1600, bpTo: 500, q: 0.7 });
      }

      /* ================= 꾸미기 ================= */
      function decoPos(d) {
        if (d.fl) return [d.fl.x, d.fl.y, 1];
        if (d.on) { const p = byId(d.on); if (p && p._ok) return [p._x + d.ox * p._w, p._y - d.oy * p._hc, p._sc * Math.pow(0.88, p.lv)]; }
        return [X(d.x), Y(d.y), ds(d.y)];
      }
      function addDeco(k, sx, sy, host2, v) {
        const crabs = D.filter((d) => d.k === "crab").length;
        if (k === "crab" && crabs >= MAXC) k = "shell";
        if (D.length >= MAXD) { const i = D.findIndex((d) => d.k !== "crab" && !d.fl); if (i >= 0) { const [x, y] = decoPos(D[i]); burst(x, y, 6, { k: 2 }); D.splice(i, 1); } }
        const d = mkD([nid++, k, v == null ? (k === "flag" ? U.rand(FLAGC.length) : k === "shell" ? U.rand(3) : U.rand(2)) : v, nx(sx), ny(sy), 0], 0, T);
        if (host2) {
          const top = k === "flag" || k === "crab" ? colOf(baseOf(host2)).pop() : host2;
          d.on = top.id;
          if (k === "flag" || k === "crab") { d.ox = 0; d.oy = top.k === "star" || top.k === "fish" ? 0.55 : 0.97; }
          else { d.ox = U.clamp((sx - top._x) / top._w, -0.4, 0.4); d.oy = U.clamp((top._y - sy) / Math.max(1, top._hc), 0.1, 0.9); }
        }
        d.sv = 8;
        D.push(d);
        saveAt = T + 1.2;
        return d;
      }
      function floatOff(d, x, y) {
        d.fl = { x, y, ph: Math.random() * 7, va: (Math.random() - 0.5) * 3, away: d.k === "flag" || (d.k !== "crab" && Math.random() < 0.45), vx: (Math.random() - 0.5) * V.u * 0.5 };
        d.on = 0;
        if (snd.lim("bub", 90)) A.sfx("bubble");
      }
      function land(d) {
        if (!d.fl) return;
        d.x = nx(d.fl.x); d.y = Math.max(0.08, ny(d.fl.y));
        d.fl = null; d.a = 0; d.sv = 6; d.tx = d.x; d.pan = 0; d.wait = 1.2 + Math.random() * 2;
        if (d.k === "crab") d.dizzy = 1.4;
      }
      function crabHop(c) {
        c.hv = V.u * 3.2; c.sv = 6;
        c.tx = cx(c.x + (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.1)); c.wait = 2;
        A.sfx("boing");
        const [x, y] = decoPos(c);
        burst(x, y, 6, { lift: 1.6 });
      }

      /* ================= 손가락 ================= */
      const pt = (e) => { const b = cv.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * V.W, y: ((e.clientY - b.top) / b.height) * V.H }; };
      function splash(x, y, n) {
        burst(x, y, n || 6, { k: 2, c: "#bfeaf5", lift: 2.2, sp: 0.7, life: 0.5, size: 1.6 });
        if (snd.lim("spl", 160)) A.sfx("water");
      }
      function press(s) {
        demo = false; lastTouch = T;
        const c = D.find((d) => { if (d.k !== "crab" || d.fl) return false; const [x, y, sc] = decoPos(d), r = V.u * 0.34 * sc; return Math.abs(s.x - x) < r && s.y > y - r * 2 && s.y < y + r * 0.4; });
        if (c) { s.t = "none"; return void crabHop(c); }
        if (s.y < R.y - V.u * 0.12) { s.t = "sea"; return void splash(s.x, Math.max(s.y, V.hor + 4)); }
        if (s.t === "bucket" || s.t === "mold") {
          const k = s.t === "bucket" ? "bucket" : MOLDS[mi];
          if (stampAt(s.x, s.y, k, false) && s.t === "mold") { mi = (mi + 1) % MOLDS.length; faces(); }
          s.px = s.x; s.py = s.y;
        } else if (s.t === "deco") putDeco(s);
        else if (s.t === "shovel") { dab(s.x, s.y, V.u * 0.2, 0.55, -1, 0.07); burst(s.x, s.y, 7, { lift: 2.6 }); snd.dig(); }
        else if (s.t === "finger") { dab(s.x, s.y, fingerR(), 0.8, -0.34, 0.03); burst(s.x, s.y, 3, { lift: 1.2, sp: 0.5 }); snd.fin(); }
        else if (s.t === "water") { pour(s.x, s.y, 0.22); splash(s.x, s.y, 5); }
      }
      const fingerR = () => Math.max(V.u * 0.075, (R.w / GW) * 1.7);
      function putDeco(s) {
        let k = DECOS[di];
        if (k === "crab" && D.filter((d) => d.k === "crab").length >= MAXC) k = "shell";
        const hit = pieceAt(s.x, s.y);
        const d = addDeco(k, s.x, s.y, hit);
        di = (di + 1) % DECOS.length;
        faces();
        snd.deco(d.k);
        burst(s.x, s.y, 6, { k: 3, c: "#fff6b0", lift: 1.6, sp: 0.8, g: 2, life: 0.6, size: 2.4 });
        s.px = s.x; s.py = s.y;
      }
      function drag(s, x, y) {
        lastTouch = T;
        const lx = s.x, ly = s.y;
        s.x = x; s.y = y;
        if (s.t === "sea") { if (Math.hypot(x - lx, y - ly) > 6 && snd.lim("sea", 120)) splash(x, Math.max(Math.min(y, R.y), V.hor + 4), 3); return; }
        if (s.t === "bucket" || s.t === "mold") {
          if (y > R.y && Math.hypot(x - s.px, y - s.py) > V.u * 1.15 * ds(ny(y))) {
            if (stampAt(x, y, s.t === "bucket" ? "bucket" : MOLDS[mi], true) && s.t === "mold") { mi = (mi + 1) % MOLDS.length; faces(); }
            s.px = x; s.py = y;
          }
        } else if (s.t === "deco") { if (y > R.y && Math.hypot(x - s.px, y - s.py) > V.u * 0.75) putDeco(s); }
        else if (s.t === "shovel" || s.t === "finger") {
          const sh = s.t === "shovel", r = sh ? V.u * 0.2 : fingerR(), L = Math.hypot(x - lx, y - ly), n = Math.max(1, Math.ceil(L / (r * 0.45)));
          for (let i = 1; i <= n; i++) dab(lx + ((x - lx) * i) / n, ly + ((y - ly) * i) / n, r, sh ? 0.3 : 0.8, sh ? -1 : -0.34, sh ? 0.035 : 0.02);
          if (L > 2) { burst(x, y, sh ? 3 : 1, { lift: sh ? 2.4 : 1, sp: sh ? 1 : 0.4 }); sh ? snd.dig() : snd.fin(); }
        }
      }
      cv.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        A.unlock();
        const p = pt(e);
        if (state === "wave") return void splash(p.x, p.y, 5);
        if (state !== "build") return;
        try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 이미 사라진 손가락 */ }
        const s = { x: p.x, y: p.y, px: p.x, py: p.y, t: tool, t0: T };
        drags.set(e.pointerId, s);
        press(s);
      });
      cv.addEventListener("pointermove", (e) => {
        const s = drags.get(e.pointerId);
        if (!s || state !== "build") return;
        const p = pt(e);
        drag(s, p.x, p.y);
      });
      const up = (e) => { if (drags.delete(e.pointerId)) saveAt = T + 0.8; };
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      TOOLS.forEach((k) => ctx.fast(tb[k], () => {
        if (state !== "build") return;
        demo = false; lastTouch = T;
        if (tool === k) { // 고른 것을 또 누르면 다음 모양으로
          if (k === "mold") mi = (mi + 1) % MOLDS.length;
          if (k === "deco") di = (di + 1) % DECOS.length;
        }
        tool = k;
        A.sfx("select");
        U.replay(tb[k], "pop");
        faces();
      }));

      /* ================= 파도 ================= */
      const frontAt = (x, base) => base + Math.sin(x * 0.011 + wv.t * 2.1) * V.u * 0.16 + Math.sin(x * 0.027 - wv.t * 3.3) * V.u * 0.07 - Math.pow((x - V.W / 2) / V.W, 2) * V.u * 0.5;
      const TP = 0.75, TA = 2.4, TH = 1.1, TB = 2.5; // 다가옴 · 밀려옴 · 잠김 · 빠짐(초)
      function ui(on) {
        [tray, go, shotB].forEach((b) => b.classList.toggle("sndOff", !on));
        reB.classList.toggle("sndOff", !on || !prev);
      }
      function callWave() {
        if (state !== "build") return;
        drags.clear();
        const snap = serialize();
        if (snap.P.length || snap.h) { prev = snap; KP.store.set("sand:prev", prev); } // 아무것도 안 만들었으면 예전 것을 지키고 있음
        state = "wave"; round++; demo = false;
        ctx.hint(null);
        ui(false);
        const n = Math.min(MAXD - D.filter((d) => d.k === "crab").length - 4, 2 + U.rand(3)), gold = Math.random() < 0.15;
        wv = { t: 0, ph: 0, y: V.shore, hit: false, first: null, done: false,
          gifts: [...Array(Math.max(2, n))].map((_, i) => ({ k: Math.random() < 0.6 ? "shell" : "starfish", v: gold && !i ? 3 : U.rand(2), x: V.x0 + 0.06 + Math.random() * (0.88 - V.x0), y: (0.22 + Math.random() * 0.7) * V.y1 })).map((gf) => (gf.x > 0.72 && gf.y > V.y1 * 0.6 ? Object.assign(gf, { x: gf.x - 0.3 }) : gf)),
          rider: { em: U.pick(RIDERS), x: V.W * (0.3 + Math.random() * 0.4), y: V.shore, a: 0, jump: -1, s: 1 } };
        wv.gifts.forEach((gf) => { if (gf.k === "shell" && gf.v < 3) gf.v = U.rand(3); });
        A.noise({ dur: 1.1, vol: 0.13, bp: 260, bpTo: 900, q: 0.6, attack: 0.6 });
        D.forEach((d) => { if (d.k === "crab" && !d.on) { d.hv = V.u * 2.4; d.pan = 0.01; } });
        A.sfx("whoosh");
      }
      ctx.tap(go, () => { if (state === "build") { U.replay(go, "pop"); callWave(); } });
      function tickWave(dt) {
        const d = dt * slow, w = wv, W = V.W, H = V.H, u = V.u, was = w.t;
        w.t += d;
        const t = w.t, bottom = H + u * 0.7;
        if (was < TP && t >= TP) {
          A.noise({ dur: 2.7, vol: 0.3, bp: 600, bpTo: 2300, q: 0.5, attack: 0.5 });
          A.noise({ dur: 2.3, vol: 0.13, hp: 3200, attack: 0.9 });
          talk("쏴아아!", true);
        }
        if (t < TP) { w.ph = 0; w.y = V.shore; }
        else if (t < TP + TA) { // 밀려옴
          w.ph = 1;
          const k = (t - TP) / TA;
          w.y = V.shore + (bottom - V.shore) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
          for (const p of P) {
            if (p.on || p.melting || !p._ok) continue;
            if (frontAt(p._x, w.y) > p._y - p._h * 0.12) {
              crumble(p, true);
              snd.hit();
              shake = Math.max(shake, 9);
              burst(p._x, p._y, lite ? 8 : 16, { k: 1, r: p._w * 0.6, lift: 3.4, c: "#fff", size: 2.6, life: 0.7 });
              if (!w.hit) { // 처음 닿는 순간: 잠깐 느리게 + 그쪽으로 다가감
                w.hit = true; slow = 0.22; slowT = 0.6; punch = 1;
                const col = colOf(p), top = col[col.length - 1];
                cam.style.transformOrigin = p._x.toFixed(0) + "px " + ((p._y + top._y - top._hc) / 2).toFixed(0) + "px";
              }
            }
          }
          for (const c of D) {
            if (c.fl || c.on) continue;
            const [x, y] = decoPos(c), f = frontAt(x, w.y);
            if (c.k === "crab" && !c.pan && f > y - H * 0.24) { c.pan = 0.01; c.hv = u * 2; }
            if (f > y - u * 0.1) { floatOff(c, x, y); burst(x, y, 5, { k: 1, c: "#fff", lift: 2, size: 2 }); }
          }
        } else if (t < TP + TA + TH) { // 다 잠김: 자국이 스르르 펴짐
          if (w.ph !== 2) {
            w.ph = 2;
            for (let i = 0; i < N; i++) { wa[i] = 0; wet[i] = 0.8 + 0.8 * (1 - ((i / GW) | 0) / (GH - 1)); }
            P.forEach((p) => { if (!p.melting) crumble(baseOf(p), true); });
            D.forEach((c) => { if (!c.fl) { const [x, y] = decoPos(c); floatOff(c, x, y); } });
          }
          w.y = bottom;
          if (!lite && Math.random() < d * 14) burst(X(V.x0) + Math.random() * (W - X(V.x0)), R.y + (0.3 + Math.random() * 0.7) * R.h, 1, { k: 1, c: "rgba(255,255,255,.55)", lift: 0.5, g: -4, sp: 0.15, life: 1, size: 1.5 }); // 보글보글
          const k = Math.exp(-d * 5.5);
          for (let i = 0; i < N; i++) h[i] *= k;
          markAll();
        } else if (t < TP + TA + TH + TB) { // 빠짐
          if (w.ph !== 3) {
            w.ph = 3;
            h.fill(0); markAll();
            wetAny = true; dryRate = 0.17;
            A.noise({ dur: 2.5, vol: 0.2, bp: 2400, bpTo: 420, q: 0.5, attack: 0.35 });
          }
          const k = (t - TP - TA - TH) / TB;
          w.y = bottom + (V.shore - bottom) * ss(k);
          w.gifts.forEach((gf, i) => {
            if (gf.done || frontAt(X(gf.x), w.y) > Y(gf.y) - u * 0.2) return;
            gf.done = true;
            const dd = addDeco(gf.k, X(gf.x), Y(gf.y), null, gf.v);
            dd.gift = T;
            A.note(NOTES[5 + (i % 5)], { inst: "bell", dur: 0.5, vol: 0.2 });
            burst(X(gf.x), Y(gf.y) - u * 0.1, 8, { k: 3, c: "#fff6b0", lift: 1.8, sp: 0.7, g: 2, life: 0.8, size: 2.6 });
          });
        } else if (!w.done) { w.done = true; waveDone(); return; }
        // 떠다니는 것들
        for (let i = D.length - 1; i >= 0; i--) {
          const c = D[i], f = c.fl;
          if (!f) continue;
          const fy = frontAt(f.x, w.y);
          f.x = U.clamp(f.x + (Math.sin(T * 1.7 + f.ph) * u * 0.5 + f.vx) * d, X(V.x0) + u * 0.2, W - u * 0.2);
          c.a += f.va * d;
          if (w.ph === 1) f.y += (Math.min(fy - u * 0.3, H - u * 0.25) - f.y) * Math.min(1, d * 2.4);
          else if (w.ph === 2) f.y += Math.cos(T * 1.3 + f.ph) * u * 0.3 * d;
          else if (w.ph === 3) {
            if (f.away) {
              if (fy - u * 0.35 < f.y) f.y += (fy - u * 0.35 - f.y) * Math.min(1, d * 4);
              if (f.y < V.shore + u * 0.25) { splash(f.x, V.shore, 4); D.splice(i, 1); }
            } else if (fy < f.y - u * 0.08) { land(c); if (c.k === "crab") burst(X(c.x), Y(c.y), 5, { lift: 1.5 }); }
          }
        }
        // 파도 타는 친구
        const rd = w.rider;
        if (rd) {
          if (rd.jump >= 0) {
            rd.jump += d / 0.75;
            const j = rd.jump;
            rd.x += u * 0.9 * d; rd.y = rd.y0 - Math.sin(Math.min(1, j) * Math.PI) * u * 1.3 - (V.shore - V.hor) * 0.45 * j - (rd.y0 - V.shore) * j; rd.a = j * 5; rd.s = 1 - 0.45 * j;
            if (j >= 1) { splash(rd.x, rd.y, 10); w.rider = null; }
          } else if (w.ph >= 1) {
            const ty = frontAt(rd.x, w.y) - u * (w.ph === 3 ? 0.55 : 0.5);
            rd.y += (Math.min(ty, H - u * 0.5) - rd.y) * Math.min(1, d * 5);
            rd.x += Math.sin(T * 1.4) * u * 0.5 * d;
            rd.a = Math.sin(T * 5) * 0.16 + (w.ph === 2 ? ss((t - TP - TA) / TH) * 6.283 : 0); // 잠긴 동안 한 바퀴 빙글
            if (w.ph === 3 && rd.y < V.shore + u * 0.5) { rd.jump = 0; rd.y0 = rd.y; A.sfx("boing"); }
          }
        }
      }
      function settle() { // 파도 뒤 모습으로 정리 (끝났을 때·도중에 나갈 때)
        P = [];
        D = D.filter((c) => !(c.fl && c.fl.away));
        D.forEach(land);
        if (wv) wv.gifts.forEach((gf) => { if (!gf.done) { gf.done = true; addDeco(gf.k, X(gf.x), Y(gf.y), null, gf.v); } });
        D.forEach((c) => (c.dizzy = 0));
        h.fill(0); wa.fill(0);
        markAll();
      }
      async function waveDone() {
        settle();
        wv = null; slow = 1; slowT = 0; punch = 0;
        state = "build";
        go.classList.remove("ready");
        ui(true);
        save();
        talkNext("선물이다!", 1.2);
        ctx.hint(() => (prev ? reB : spot), prev ? "또 해 볼까?" : null);
        const sess = ctx._session;
        if (round % 3 === 0 || (KP.lastRoundWaiting && KP.lastRoundWaiting())) {
          state = "party";
          if ((await ctx.win({ noLevel: true })) === false || ctx._session !== sess) return;
          state = "build";
          ctx.noStar();
        }
      }
      /** 다시 세우기: 파도 전 모습이 차례로 퐁퐁 돌아옴 (지금 있는 것은 그대로 둠) */
      function rebuild() {
        if (state !== "build" || !prev) return;
        const s = prev, add = nid;
        prev = null;
        KP.store.set("sand:prev", null);
        reB.classList.add("sndOff");
        unpack(s.h, tmp, -1, 0.6);
        for (let i = 0; i < N; i++) h[i] = U.clamp(h[i] + tmp[i], -1, 0.6);
        unpack(s.w, tmp, 0, 1.5);
        for (let i = 0; i < N; i++) if (tmp[i] > wa[i]) { wa[i] = tmp[i]; wet[i] = 1; }
        waterT = 2; wetAny = true;
        markAll();
        const L = (s.P || []).filter(okP).sort((a, b) => a[5] - b[5] || a[3] - b[3]).slice(0, Math.max(0, MAXP - P.length));
        let mx = 0;
        L.forEach((a, i) => {
          const p = mkP(a, add, T + 0.15 + i * 0.11);
          p.sv = 8;
          P.push(p);
          mx = Math.max(mx, p.id);
          at(0.15 + i * 0.11, () => { if (p._ok) { snd.stamp(p.x, p.lv); burst(p._x, p._y, 8, { r: p._w * 0.45, sp: 0.9 }); } });
        });
        P = P.filter((p) => !p.on || P.some((q) => q.id === p.on));
        const t0 = 0.2 + L.length * 0.11;
        (s.D || []).filter((a) => okD(a) && a[1] !== "crab" && !D.some((d) => d.id === a[0])).slice(0, Math.max(0, MAXD - D.length)).forEach((a, i) => {
          const d = mkD(a, add, T + t0 + i * 0.07);
          if (d.on && !P.some((q) => q.id === d.on)) d.on = 0;
          d.sv = 7;
          D.push(d);
          mx = Math.max(mx, d.id);
        });
        nid = Math.max(nid, mx + 1);
        posAll();
        A.sfx("sparkle");
        at(t0 + 0.3, () => { talk("짜잔!", true); A.sfx("good"); });
        if (P.length) go.classList.add("ready");
        ctx.hint(() => go, "파도를 불러 볼까요?");
        saveAt = T + t0 + 0.5;
      }
      ctx.tap(reB, () => { U.replay(reB, "pop"); rebuild(); });

      /* ================= 사진 ================= */
      let shotBusy = false, shotSig = "";
      async function shoot() {
        if (shotBusy || state !== "build") return;
        const sv = serialize(), sg = JSON.stringify([sv.P, sv.D.filter((a) => a[1] !== "crab"), sv.h]); // 게는 돌아다니므로 빼고 견줌
        if (sg === shotSig) { A.sfx("boing"); return void talk("벌써 찍었어요!", true); }
        shotBusy = true;
        draw();
        const k = Math.min(1, 960 / cv.width), c = document.createElement("canvas");
        c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k);
        c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height);
        A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
        A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
        const fl = U.el("div", "sndFlash");
        host.appendChild(fl);
        ctx.after(450, () => fl.remove());
        const sess = ctx._session;
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "sand", img: c.toDataURL("image/jpeg", 0.86), t: Date.now(), date: KP.gate.monthDay() });
        shotBusy = false;
        if (ctx._session !== sess || !ctx._active) return;
        if (ok === false) return void KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        shotSig = sg;
        KP.toast("🖼️ 내 작품에 저장했어요!");
        A.sfx("sticker");
        talk("찰칵!", true);
      }
      ctx.tap(shotB, () => { U.replay(shotB, "pop"); shoot(); });

      /* ================= 매 장면 ================= */
      function tick(dt) {
        T += dt;
        for (let i = seq.length - 1; i >= 0; i--) if (seq[i].t <= T) { const f = seq[i].fn; seq.splice(i, 1); f(); }
        if (slowT > 0) slowT = Math.max(0, slowT - dt);
        else if (slow < 1) slow = Math.min(1, slow + dt * 2.2);
        if (slowT <= 0) punch = Math.max(0, punch - dt * 1.5);
        shake = Math.max(0, shake - dt * 22);
        const d = dt * (state === "wave" ? slow : 1), u = V.u;
        // 물 붓는 중
        if (state === "build") drags.forEach((s) => { if (s.t === "water" && s.y > R.y - u * 0.1) { pour(s.x, s.y, dt * 1.5); snd.water(); if (Math.random() < 0.5) burst(s.x, s.y, 1, { k: 2, c: "#bfeaf5", lift: 1.6, sp: 0.5, size: 1.4 }); } });
        if (waterT > 0 && state !== "wave") { waterT -= dt; flow(); }
        if (state !== "wave" || (wv && wv.ph === 3)) dry(dt);
        // 조각: 통통·주저앉기
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.sv += (-p.sq * 230 - p.sv * 15) * dt; p.sq += p.sv * dt;
          if (!p.melting) continue;
          if (p.md > 0) { p.md -= d; if (p.md <= 0) meltStart(p); continue; }
          if (p.m < 1) { p.m = Math.min(1, p.m + d / (p.byWave ? 0.85 : 0.6)); p.wet = p.byWave ? 1 : 0; }
          else if (!p.byWave || (wv && wv.ph === 3 && frontAt(p._x, wv.y) < p._by - u * 0.1) || state !== "wave") { p.fade -= d / 1.1; if (p.fade <= 0) P.splice(i, 1); }
        }
        // 꾸미기·게
        for (const c of D) {
          c.sv += (-c.sq * 230 - c.sv * 15) * dt; c.sq += c.sv * dt;
          if (c.k !== "crab") continue;
          if (c.hv || c.hy > 0) { c.hy += c.hv * dt; c.hv -= u * 16 * dt; if (c.hy <= 0) { c.hy = 0; c.hv = 0; c.sv = 5; } }
          if (c.dizzy > 0) { c.dizzy -= dt; c.a = Math.sin(c.dizzy * 14) * 0.35 * Math.min(1, c.dizzy); if (c.dizzy <= 0) c.a = 0; continue; }
          if (c.fl || c.on) continue;
          if (c.pan) { // 허둥지둥
            c.pan += dt;
            if (((c.pan * 2.6) | 0) !== (((c.pan - dt) * 2.6) | 0)) { c.tx = cx(c.x + (Math.random() < 0.5 ? -1 : 1) * 0.16); if (!lite) burst(X(c.x), Y(c.y) - u * 0.4, 2, { k: 2, c: "#bfeaf5", lift: 2, sp: 0.5 }); }
          } else if (!calm) {
            c.wait -= dt;
            let near = false;
            drags.forEach((s) => { if (s.t !== "none" && Math.hypot(s.x - X(c.x), s.y - Y(c.y)) < u * 0.8) near = s.x < X(c.x) ? 1 : -1; });
            if (near) { c.tx = cx(c.x + near * 0.12); c.wait = 2.5; }
            else if (c.wait <= 0) { c.tx = cx(c.x + (Math.random() - 0.5) * 0.3); c.wait = 2 + Math.random() * 5; }
          }
          const dx = c.tx - c.x, v = (c.pan ? 0.3 : 0.07) * dt;
          if (Math.abs(dx) > 0.004) { c.x += Math.abs(dx) < v ? dx : Math.sign(dx) * v; c.walk += dt * (c.pan ? 30 : 15); }
        }
        if (state === "wave" && wv) tickWave(dt);
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i];
          q.t += d;
          if (q.t >= q.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
          q.vy += q.g * d; q.x += q.vx * d; q.y += q.vy * d;
        }
        while (stamps.length && T - stamps[0].t > 0.34) stamps.shift();
        if (!calm) for (const c of clouds) { c.x += c.v * dt; if (c.x - c.w / 2 > V.W) c.x = -c.w / 2; }
        posAll();
        if (saveAt && T > saveAt && !drags.size && state === "build") save();
      }
      function drawSea() {
        const W = V.W, u = V.u, cs = spr("cloud", 200, 100, drawCloud);
        g.globalAlpha = 0.92;
        for (const c of clouds) g.drawImage(cs, c.x - c.w / 2, c.y - c.w / 4, c.w, c.w / 2);
        g.globalAlpha = 1;
        if (!IMG.bg) {
          const bw = Math.max(26, u * 0.42), bx = W * 0.66 + Math.sin(T * 0.16) * W * 0.05, by = V.hor + (V.shore - V.hor) * 0.26 + Math.sin(T * 1.3) * 1.5;
          g.save(); g.translate(bx, by); g.rotate(Math.sin(T * 1.1) * 0.05); g.drawImage(spr("boat", 80, 80, drawBoat), -bw / 2, -bw * 0.86, bw, bw); g.restore();
        }
        g.strokeStyle = "#fff"; g.lineCap = "round";
        for (const q of glints) {
          const a = Math.sin(T * 1.5 + q.ph);
          if (a <= 0.05) continue;
          g.globalAlpha = a * 0.5; g.lineWidth = 1.2 + q.w * 0.07;
          g.beginPath(); g.moveTo(q.x - q.w / 2, q.y); g.lineTo(q.x + q.w / 2, q.y); g.stroke();
        }
        g.globalAlpha = 1;
        if (wv && wv.ph === 0) { // 멀리서 물마루가 다가옴
          const k = ss(wv.t / TP), y = V.hor + 4 + (V.shore - V.hor - 4) * k, th = 3 + k * u * 0.22;
          g.fillStyle = "rgba(28,104,170,.6)";
          g.beginPath(); g.moveTo(0, y);
          for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y - th - Math.sin(x * 0.02 + T * 4) * th * 0.3);
          g.lineTo(W, y); g.closePath(); g.fill();
          g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 2 + k * u * 0.05; g.lineJoin = "round";
          g.beginPath();
          for (let x = 0; x <= W + 20; x += 20) g[x ? "lineTo" : "moveTo"](x, y - th - Math.sin(x * 0.02 + T * 4) * th * 0.3);
          g.stroke();
        }
        if (!wv || wv.ph === 0) { // 물가에서 찰랑이는 잔물결
          const lap = (calm ? 0.5 : Math.sin(T * 0.9) * 0.5 + 0.5) * V.H * 0.02 + 3, e = (x) => V.shore + lap + Math.sin(x * 0.016 + T * 0.7) * 3;
          g.fillStyle = "rgba(141,219,224,.86)";
          g.beginPath(); g.moveTo(0, V.shore - 1); g.lineTo(W, V.shore - 1);
          for (let x = W + 24; x >= -24; x -= 24) g.lineTo(x, e(x));
          g.closePath(); g.fill();
          g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = Math.max(2.5, u * 0.035); g.lineJoin = "round";
          g.beginPath();
          for (let x = -24; x <= W + 24; x += 24) g[x > -24 ? "lineTo" : "moveTo"](x, e(x));
          g.stroke();
        }
      }
      function drawWater() {
        const W = V.W, u = V.u, w = wv, st = lite ? 36 : 22, top = V.shore - 1;
        if (lite) g.fillStyle = "rgba(84,190,220,.78)";
        else {
          const gr = g.createLinearGradient(0, top, 0, Math.max(top + 10, w.y));
          gr.addColorStop(0, "rgba(141,219,224,1)"); gr.addColorStop(0.12, "rgba(92,196,222,.82)"); gr.addColorStop(1, "rgba(70,178,214,.7)");
          g.fillStyle = gr;
        }
        g.beginPath(); g.moveTo(0, top); g.lineTo(W, top);
        for (let x = W + st; x >= -st; x -= st) g.lineTo(x, Math.max(top, frontAt(x, w.y)));
        g.closePath(); g.fill();
        if (!lite) { // 물결 줄
          g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = u * 0.04; g.lineCap = "round";
          [0.6, 1.3, 2.2].forEach((o, j) => {
            g.beginPath();
            let on = false;
            for (let x = -st; x <= W + st; x += st) { const y = frontAt(x + j * 40, w.y) - u * o + Math.sin(x * 0.03 + T * 2 + j) * u * 0.06; if (y < top + 4) { on = false; continue; } g[on ? "lineTo" : "moveTo"](x, y); on = true; }
            g.stroke();
          });
        }
        if (w.ph !== 3 && !lite) { // 물마루의 두께(짙은 띠)
          g.strokeStyle = "rgba(36,128,196,.42)"; g.lineWidth = u * 0.3; g.lineJoin = g.lineCap = "round";
          g.beginPath();
          for (let x = -st; x <= W + st; x += st) g[x > -st ? "lineTo" : "moveTo"](x, Math.max(top, frontAt(x, w.y) - u * 0.24));
          g.stroke();
        }
        // 거품
        g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = u * (w.ph === 3 ? 0.09 : 0.18); g.lineJoin = g.lineCap = "round";
        g.beginPath();
        for (let x = -st; x <= W + st; x += st) g[x > -st ? "lineTo" : "moveTo"](x, Math.max(top, frontAt(x, w.y)));
        g.stroke();
        if (!lite && w.ph !== 3) {
          g.fillStyle = "#fff";
          const sp = u * 0.34;
          for (let x = 0; x <= W; x += sp) { const r = u * (0.07 + 0.06 * Math.abs(Math.sin(x * 0.7 + T * 3))); g.beginPath(); g.arc(x, Math.max(top, frontAt(x, w.y)) - r * 0.3, r, 0, 7); g.fill(); }
        }
      }
      function drawCol(p) {
        if (!p._ok || p._pop <= 0) return;
        const e = ss(p.m), w = p._w * (1 + 0.25 * p.sq + 0.42 * e) * p._pop, hh = p._hc, a1 = 1 - ss((e - 0.45) / 0.4), fa = Math.min(1, p.fade * 2);
        if (a1 > 0.01) { g.globalAlpha = a1; g.drawImage(sPiece(p.k, p.wet > 0.5), p._x - w / 2, p._y - hh, w, hh); }
        if (e > 0.3) { const mw = p._w * 1.3, mh = p._w * 0.4 * Math.min(1, p.fade * 1.2); g.globalAlpha = ss((e - 0.3) / 0.4) * fa; g.drawImage(sPiece("mound", p.wet > 0.5), p._x - mw / 2, p._y - mh, mw, mh); }
        g.globalAlpha = 1;
        for (const d of D) if (d.on === p.id && !d.fl) drawDeco(d);
        for (const c of P) if (c.on === p.id) drawCol(c);
      }
      function drawDeco(d) {
        const age = T - d.b;
        if (age < 0) return;
        const [x, y, sc] = decoPos(d), u = V.u, pop = (age < 0.24 ? back(age / 0.24) : 1) * (1 + d.sq * 0.2), f = d.fl;
        const bob = f ? Math.sin(T * 3.2 + f.ph) * u * 0.035 : 0;
        if (f) { g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.ellipse(x, y + u * 0.06, u * 0.2, u * 0.06, 0, 0, 7); g.fill(); }
        if (d.k === "flag") {
          g.save(); g.translate(x, y + bob); g.rotate(f ? 1.1 + Math.sin(d.a) * 0.3 : 0); g.scale(pop, pop);
          drawFlag(g, 0, 0, u * 0.6 * sc, d.v, calm ? 0 : T + d.id);
          g.restore();
          return;
        }
        const crab = d.k === "crab", s = u * (crab ? 0.52 : d.v === 3 ? 0.5 : 0.36) * sc * pop;
        if (!f && !d.on) { g.fillStyle = "rgba(60,35,15,.24)"; g.beginPath(); g.ellipse(x + s * 0.06, y, s * 0.42, s * 0.11, 0, 0, 7); g.fill(); }
        g.save();
        g.translate(x, y + bob - (crab ? d.hy : 0) - (crab ? Math.abs(Math.sin(d.walk)) * s * 0.05 : 0));
        g.rotate((f ? Math.sin(d.a) * 0.5 : d.a) + (crab && !f ? Math.sin(d.walk) * 0.09 : 0));
        g.drawImage(sDeco(d.k, d.v), -s / 2, -s * (crab ? 0.86 : 0.8), s, s);
        g.restore();
        if (d.gift && T - d.gift < 2.2 && !lite) { // 선물 반짝
          const k = (T - d.gift) / 2.2;
          g.globalAlpha = (1 - k) * 0.9; g.fillStyle = "#fffbe0";
          for (let i = 0; i < 4; i++) { const a = T * 2 + i * 1.57, r = s * (0.5 + 0.2 * Math.sin(T * 5 + i)); star4(x + Math.cos(a) * r, y - s * 0.4 + Math.sin(a) * r * 0.6, s * 0.12); }
          g.globalAlpha = 1;
        }
      }
      function star4(x, y, r) {
        g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
      }
      function draw() {
        if (!V.W || !bgC) return;
        const u = V.u, W = V.W;
        g.setTransform(V.d, 0, 0, V.d, 0, 0);
        g.globalAlpha = 1;
        g.drawImage(bgC, 0, 0, W, V.H);
        drawSea();
        if (dirty) {
          shade(dirty[0], dirty[1], dirty[2], dirty[3]);
          const x0 = Math.max(0, dirty[0] - 1), y0 = Math.max(0, dirty[1] - 1), w = Math.min(GW, dirty[2] + 2) - x0, hh = Math.min(GH, dirty[3] + 2) - y0;
          if (w > 0 && hh > 0) { rg2.clearRect(x0 * 3, y0 * 3, w * 3, hh * 3); rg2.drawImage(rc, x0, y0, w, hh, x0 * 3, y0 * 3, w * 3, hh * 3); }
          dirty = null;
        }
        if (cb) { // 자국이 있는 범위만 (평평한 모래밭은 배경 그대로)
          const x0 = Math.max(0, cb[0] - 1), y0 = Math.max(0, cb[1] - 1), w = Math.min(GW, cb[2] + 2) - x0, hh = Math.min(GH, cb[3] + 2) - y0;
          g.imageSmoothingEnabled = true;
          g.drawImage(rc2, x0 * 3, y0 * 3, w * 3, hh * 3, R.x + (x0 / GW) * R.w, R.y + (y0 / GH) * R.h, (w / GW) * R.w, (hh / GH) * R.h);
        }
        if (demo) { // 처음: 여기를 톡
          const x = V.sx, y = V.sy, k = (T * 0.9) % 1;
          g.strokeStyle = "rgba(255,255,255," + (0.85 * (1 - k)).toFixed(2) + ")"; g.lineWidth = 4;
          g.beginPath(); g.ellipse(x, y, u * (0.25 + 0.4 * k), u * (0.1 + 0.16 * k), 0, 0, 7); g.stroke();
          const s = u * 0.7, b = Math.abs(Math.sin(T * 3)) * u * 0.16;
          g.save(); g.translate(x, y - u * 0.25 - b); g.rotate(Math.PI); g.drawImage(sTool("bucket"), -s / 2, -s, s, s); g.restore();
        }
        // 뒤에서 앞으로
        const L = [];
        for (const p of P) if (!p.on && p._ok) L.push({ y: p._by, p });
        for (const d of D) if (!d.on && !d.fl) L.push({ y: Y(d.y), d });
        L.sort((a, b) => a.y - b.y);
        const wave = wv && wv.ph > 0;
        const one = (it) => {
          if (it.d) return drawDeco(it.d);
          const p = it.p;
          if (p._pop > 0 && p.m < 0.9) { g.fillStyle = "rgba(60,35,15," + (0.26 * (1 - p.m)).toFixed(2) + ")"; g.beginPath(); g.ellipse(p._x + p._w * 0.07, p._y, p._w * 0.54 * p._pop, p._w * 0.12 * p._pop, 0, 0, 7); g.fill(); }
          drawCol(p);
        };
        if (wave) { // 다 주저앉은 더미는 물 밑, 서 있는 것은 물 위로
          for (const it of L) if (it.p && it.p.m >= 1) one(it);
          drawWater();
          for (const it of L) {
            if (it.p && it.p.m >= 1) continue;
            one(it);
            if (it.p && it.p.melting && !lite) { g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = u * 0.05; g.beginPath(); g.ellipse(it.p._x, it.p._y, it.p._w * 0.6, it.p._w * 0.13, 0, 0, 7); g.stroke(); }
          }
          for (const d of D) if (d.fl) drawDeco(d);
          const rd = wv.rider;
          if (rd && wv.ph >= 1) KP.drawE(g, rd.em, rd.x, rd.y + Math.sin(T * 4) * u * 0.04, u * 0.85 * rd.s, rd.a);
        } else for (const it of L) one(it);
        // 찍는 순간의 양동이·틀
        for (const s of stamps) {
          const k = (T - s.t) / 0.34, lift = ss((k - 0.2) / 0.8);
          g.globalAlpha = 1 - ss((k - 0.55) / 0.45);
          if (s.k === "bucket") { const z = s.w * 1.15; g.save(); g.translate(s.x + lift * u * 0.25, s.y - s.h * 0.1 - lift * u * 0.7); g.rotate(Math.PI + lift * 0.5); g.drawImage(sTool("bucket"), -z / 2, -z * 1.0, z, z); g.restore(); }
          else g.drawImage(sMold(s.k), s.x - s.w / 2 + lift * u * 0.2, s.y - s.h - lift * u * 0.65, s.w, s.h);
          g.globalAlpha = 1;
        }
        // 손에 든 도구
        if (state === "build") drags.forEach((s) => {
          if (s.t === "shovel") { const z = u * 0.8; g.save(); g.translate(s.x + u * 0.1, s.y - u * 0.05); g.rotate(-0.25 + Math.sin(T * 18) * 0.06); g.drawImage(sTool("shovel"), -z * 0.3, -z * 0.92, z, z); g.restore(); }
          else if (s.t === "water" && s.y > R.y - u * 0.1) {
            const z = u * 0.75, bx = s.x + u * 0.38, by = s.y - u * 0.85;
            g.strokeStyle = "rgba(120,205,232,.85)"; g.lineWidth = u * 0.07; g.lineCap = "round";
            g.beginPath(); g.moveTo(bx - z * 0.34, by + z * 0.02); g.quadraticCurveTo(s.x + u * 0.02, by + u * 0.2, s.x, s.y); g.stroke();
            g.save(); g.translate(bx, by); g.rotate(-1.15); g.drawImage(sTool("water"), -z / 2, -z * 0.6, z, z); g.restore();
          }
        });
        for (const q of parts) {
          const k = q.t / q.life;
          g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
          g.fillStyle = q.c;
          if (q.k === 3) star4(q.x, q.y, q.r * 2.2 * (1 - k * 0.5));
          else if (q.k) { g.beginPath(); g.arc(q.x, q.y, q.r * (q.k === 1 ? 1 + k : 1), 0, 7); g.fill(); }
          else g.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
        }
        g.globalAlpha = 1;
      }
      const resized = () => { if (ctx._active && (host.clientWidth !== V.W || host.clientHeight !== V.H)) { layout(); draw(); } };
      if (window.ResizeObserver) new ResizeObserver(resized).observe(host);
      else window.addEventListener("resize", resized);

      ctx.snd = {
        start() {
          restore();
          tool = "bucket"; state = "build"; lite = false; lagT = 0; slow = 1; slowT = punch = shake = 0; wv = null; seq = []; parts = []; stamps = []; drags.clear();
          T = 0; lastTouch = lastTalk = -99; saveAt = 0; waterT = 1; wetAny = true; shotSig = "";
          demo = !P.length;
          layout();
          loadArt().then(() => { if (ctx._active && V.W) { SPR = {}; bakeBg(); faces(); } });
          KP.loadE(RIDERS);
          ui(true);
          go.classList.toggle("ready", P.length > 0);
          ctx.noStar(); // 정답 없는 자유 놀이
          ctx.say("모래를 톡톡! 모래성을 만들어요!");
          P.length ? ctx.hint(() => go, "파도를 불러 볼까요?") : ctx.hint(() => spot, null);
          let bad = 0;
          ctx.loop((dt, now) => {
            dt = Math.min(dt, 0.1);
            fps += (1 / Math.max(dt, 0.004) - fps) * 0.05;
            bad = fps < 34 ? bad + dt : Math.max(0, bad - dt);
            if (bad > 2.5 && dq < 2 && state === "build" && !drags.size) { bad = 0; dq = V.d > 1 ? 1 : 2; layout(); } // 느린 기기: 화질을 한 단계 내림
            if (state === "wave" && !lite) { lagT = U.clamp(lagT + (dt > 0.0225 ? dt : -dt), 0, 1); if (lagT > 0.25) lite = true; } // 파도 중 45장 아래로 0.25초 → 거품·알갱이 줄임
            tick(dt);
            const quiet = state === "build" && T - lastTouch > 4 && !parts.length && waterT <= 0;
            if (!quiet || now - lastDraw > 30) { lastDraw = now; draw(); } // 가만히 있을 땐 초당 30장
            const e = punch * punch * (3 - 2 * punch), sh = shake ? "translate(" + ((Math.sin(T * 91) * shake * V.u) / 110).toFixed(1) + "px," + ((Math.cos(T * 77) * shake * V.u) / 140).toFixed(1) + "px) " : "";
            const tr = sh || e ? sh + "scale(" + (1 + e * 0.16).toFixed(4) + ")" : "";
            if (tr !== wasCam) cam.style.transform = wasCam = tr;
          });
        },
        stop() {
          if (state === "wave" || wv) { settle(); wv = null; }
          if (state !== "off") { state = "build"; P = P.filter((p) => !p.melting); save(); }
          state = "off";
          drags.clear(); seq = []; parts = []; stamps = [];
          slow = 1; slowT = punch = shake = 0;
          cam.style.transform = wasCam = "";
          host.querySelectorAll(".sndFlash").forEach((e) => e.remove());
          P = []; D = [];
          cv.width = cv.height = 1; if (bgC) bgC.width = bgC.height = 1;
          SPR = {}; V.W = 0;
        },
        /** 점검용 */
        dbg: {
          V, R, h, wa, wet,
          get P() { return P; }, get D() { return D; }, get state() { return state; }, get wv() { return wv; }, get prev() { return prev; }, get lite() { return lite; }, get fps() { return fps; }, get T() { return T; }, get parts() { return parts; },
          get tool() { return tool; }, callWave, rebuild, shoot, serialize, draw, tick,
          art: () => Object.keys(IMG),
        },
      };
    },
    start(ctx) { ctx.snd.start(); },
    stop(ctx) { ctx.snd.stop(); },
  });
})();
