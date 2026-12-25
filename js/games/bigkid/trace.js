/* 선 따라 그리기 — 점선 길을 손가락으로 따라가요 (깃발 → 도착)
   1단계: 직선·세로선·내리막·지그재그·번개·계단·산·네모 (길이 넓음)
   2단계: 무지개·물결·동그라미·언덕·S자 곡선·하트·달팽이·별
   3단계: 숫자 1~5, 한글 ㄱ ㄴ ㄷ ㅅ, 숫자 6~9 (두 획짜리는 획 순서대로) — 지난번에 멈춘 곳부터 이어서(trace:pos)
   - 길에서 너무 벗어나면 선이 그려지지 않고, 이어 갈 곳이 반짝 (벌칙 없음)
   - 숫자·글자와 한 바퀴 도는 모양(동그라미·하트·별 등)은 시작할 때 주황 화살표가 처음 갈 쪽으로 미끄러져 방향을 알려 줌(그리기 시작하면 사라짐)
   - 끝까지 따라가면 그림이 살아나 길을 따라 달려요 */
"use strict";
KP.game({
  id: "trace",
  icon: "〰️",
  name: "선 따라 그리기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    // 점토 책상: 종이(길·선은 그대로)를 책상에 올려놓고 옆 띠에서 친구가 지켜봄
    ctx.desk = KP.clayDesk(ctx, { who: "rabbit", strip: true });
    KP.css("trace", `
      .trBoard{background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.92),rgba(255,255,255,0) 72%),radial-gradient(#e6d6b8 1.6px,transparent 2.2px) 0 0/26px 26px,#fbf2df}
      .board .trSpot{position:absolute;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;pointer-events:none;left:0;top:0}
      .trSvg{position:absolute;width:0;height:0;overflow:hidden;visibility:hidden}
    `);
    const board = U.el("div", "board trBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "trSpot");
    board.append(cv, spot);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "trSvg");
    ctx.body.append(board, svg);
    let cx = cv.getContext("2d"); // 그리는 동안 잠깐 바탕 그림판으로 바꿔 씀 (draw 참고)
    const bg = document.createElement("canvas"),
      bcx = bg.getContext("2d");
    let bgSig = "";

    // rider: 완성 후 길을 달리는 친구, face: 그림이 보는 방향(왼쪽이면 오른쪽으로 갈 때 뒤집음)
    ctx.SHAPES = [
      [
        { name: "곧은 길", box: [100, 30], d: ["M6 15 L94 15"], rider: "🚗", face: "left", rot: { rider: "🚀", face: "rocket" } },
        { name: "로켓 길", box: [30, 100], d: ["M15 94 L15 6"], rider: "🚀", face: "rocket" },
        { name: "미끄럼틀", box: [100, 70], d: ["M8 8 L92 62"], rider: "🐧", face: null },
        { name: "지그재그 길", box: [100, 50], d: ["M5 42 L27 8 L50 42 L73 8 L95 42"], rider: "🐰", face: null, hop: true, rot: {} },
        { name: "번개 길", box: [60, 100], d: ["M42 5 L14 50 L46 50 L18 95"], rider: "⚡", face: null },
        { name: "계단 길", box: [100, 80], d: ["M6 74 L28 74 L28 52 L50 52 L50 30 L72 30 L72 8 L94 8"], rider: "🐱", face: null, hop: true },
        { name: "산 길", box: [100, 60], d: ["M6 54 L50 6 L94 54"], rider: "🚲", face: "left" },
        { name: "네모 길", box: [80, 80], d: ["M8 8 L72 8 L72 72 L8 72 L8 22"], rider: "🐞", face: null },
      ],
      [
        { name: "무지개 길", box: [100, 55], d: ["M8 50 A42 42 0 0 1 92 50"], rider: "🐞", face: null },
        { name: "물결 길", box: [100, 40], d: ["M5 20 Q 16.25 -2 27.5 20 T 50 20 T 72.5 20 T 95 20"], rider: "🐟", face: "left", rot: { rider: "🐝", face: null } },
        { name: "동그라미", box: [100, 100], d: ["M50 8 A42 42 0 1 0 50.01 8"], rider: "🐞", face: null },
        { name: "언덕 길", box: [100, 50], d: ["M5 45 Q 27.5 -15 50 45 Q 72.5 -15 95 45"], rider: "🚲", face: "left", rot: { rider: "🐞", face: null } },
        { name: "꼬불꼬불 길", box: [70, 100], d: ["M60 8 C 0 8, 0 50, 35 50 C 70 50, 70 92, 10 92"], rider: "🐝", face: null },
        { name: "하트 길", box: [100, 90], d: ["M50 26 C 50 14, 60 4, 74 10 C 98 20, 90 56, 50 84 C 10 56, 2 20, 26 10 C 40 4, 50 14, 50 24"], rider: "🐝", face: null },
        { name: "달팽이 길", box: [100, 100], d: ["M50 46 C 52 32, 72 34, 72 52 C 72 76, 30 78, 26 50 C 22 14, 86 8, 92 50 C 98 94, 18 100, 6 66"], rider: "🐌", face: "left" },
        { name: "별 길", box: [100, 96], d: ["M50 6 L61 38 L95 38 L68 58 L78 92 L50 72 L22 92 L32 58 L5 38 L39 38 L48 12"], rider: "⭐", face: null },
      ],
      [
        { name: "숫자 1", say: "숫자 일", box: [70, 100], d: ["M20 25 L40 8 L40 92"], rider: "⭐", face: null },
        { name: "숫자 2", say: "숫자 이", box: [70, 100], d: ["M12 28 C12 0, 62 0, 60 28 C58 48, 30 64, 10 92 L62 92"], rider: "⭐", face: null },
        { name: "숫자 3", say: "숫자 삼", box: [70, 100], d: ["M12 18 C25 0, 60 2, 58 26 C56 44, 36 47, 32 47 C42 47, 62 52, 60 72 C58 96, 22 98, 10 82"], rider: "⭐", face: null },
        { name: "숫자 4", say: "숫자 사", box: [70, 100], d: ["M46 8 L8 66 L64 66", "M48 40 L48 94"], rider: "⭐", face: null },
        { name: "숫자 5", say: "숫자 오", box: [70, 100], d: ["M18 10 L14 46 C30 34, 62 40, 60 66 C58 94, 22 96, 10 82", "M18 10 L58 10"], rider: "⭐", face: null },
        { name: "ㄱ", say: "기역", box: [80, 100], d: ["M12 18 L66 18 C66 50, 60 72, 44 92"], rider: "⭐", face: null },
        { name: "ㄴ", say: "니은", box: [80, 100], d: ["M16 10 L16 82 L72 82"], rider: "⭐", face: null },
        { name: "ㄷ", say: "디귿", box: [80, 100], d: ["M14 16 L68 16", "M14 16 L14 84 L70 84"], rider: "⭐", face: null },
        { name: "ㅅ", say: "시옷", box: [80, 100], d: ["M42 12 C40 50, 28 74, 8 90", "M42 46 C52 66, 62 80, 74 90"], rider: "⭐", face: null },
        // 새 모양은 맨 뒤에만 (지난번에 멈춘 곳 trace:pos 는 순번으로 저장됨)
        { name: "숫자 6", say: "숫자 육", box: [70, 100], d: ["M52 8 C24 22, 8 48, 10 68 C12 98, 60 98, 60 68 C60 44, 24 44, 13 62"], rider: "🚗", face: "left" },
        { name: "숫자 7", say: "숫자 칠", box: [70, 100], d: ["M10 12 L60 12 C46 40, 34 64, 28 92"], rider: "🚀", face: "rocket" },
        { name: "숫자 8", say: "숫자 팔", box: [70, 100], d: ["M54 22 C46 2, 14 6, 14 26 C14 46, 58 48, 58 72 C58 98, 12 98, 12 72 C12 50, 52 46, 55 28"], rider: "🐞", face: null },
        { name: "숫자 9", say: "숫자 구", box: [70, 100], d: ["M58 32 C56 4, 12 4, 12 32 C12 58, 54 56, 58 34 L54 92"], rider: "🐝", face: null },
      ],
    ];
    KP.loadE(["🚩", "🏁", "✨", "🚗", "🚀", "🐧", "🐰", "⚡", "🐞", "🐟", "🚲", "🐝", "⭐", "🐱", "🐌"]);
    const INK = ["#ff5d8f", "#2f95f5", "#ff8a1f", "#2fb466", "#8a63ee"];

    /** SVG 경로 → 단위 좌표 점 목록 (약 1.2단위 간격) */
    function sample(d) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
      const L = p.getTotalLength();
      const n = Math.max(8, Math.ceil(L / 1.2));
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const q = p.getPointAtLength((L * k) / n);
        pts.push({ x: q.x, y: q.y });
      }
      p.remove();
      return pts;
    }

    let W = 0,
      H = 0;
    const st = (ctx.tr = { ready: false });
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      if (st.ready) layout();
    }
    ctx.trFit = fit;
    addEventListener("resize", () => ctx._active && fit());
    function layout() {
      const [bw, bh] = st.shape.box;
      const m = Math.max(44, Math.min(W, H) * 0.09);
      st.u = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh);
      st.ox = (W - bw * st.u) / 2;
      st.oy = (H - bh * st.u) / 2;
      // 폰(짧은 쪽 500px 미만)은 2·3단계 길을 조금 넓게 — 길 폭 48px 은 손가락 굵기와 비슷했음
      const laneU = (Math.min(W, H) < 500 ? [9, 8.5, 7.5] : [9, 7.5, 6.5])[st.lv - 1];
      st.hw = Math.max(Math.min(W, H) < 500 ? 28 : 24, laneU * st.u); // 폰은 길 폭 최소 56px (48px 은 손가락 굵기와 비슷했음)
      st.tolU = (st.hw * 1.25 + 8) / st.u;
    }
    const X = (x) => st.ox + x * st.u,
      Y = (y) => st.oy + y * st.u;

    function polyline(pts, a, b) {
      cx.beginPath();
      cx.moveTo(X(pts[a].x), Y(pts[a].y));
      for (let k = a + 1; k <= b; k++) cx.lineTo(X(pts[k].x), Y(pts[k].y));
    }

    // 길·완성한 획·손가락 자국·도착 깃발은 바뀔 때만 바탕 그림판에 그려 두고, 매 장면에는 그 그림을 한 번 찍은 뒤
    // 반짝이는 곳만 새로 그림 (예전엔 가만히 있어도 매 장면 길 전체를 다시 그려 저가 태블릿이 버벅임)
    function draw(now) {
      if (!W || !st.ready) return;
      const t = now / 1000;
      if (st.done) return drawAll(now, t);
      const s = st.strokes[st.cur],
        li = st.inks[st.inks.length - 1];
      const sig = [cv.width, cv.height, W, H, st.ox, st.oy, st.u, st.hw, st.ink, st.cur, s.f, st.inks.length, li ? li.length : 0, document.fonts ? document.fonts.status : "", (KP.eImage("🏁") || {}).complete].join("|"); // 🏁 그림이 늦게 오면 다시
      if (sig !== bgSig) {
        bgSig = sig;
        if (bg.width !== cv.width || bg.height !== cv.height) {
          bg.width = cv.width;
          bg.height = cv.height;
        }
        bcx.setTransform(1, 0, 0, 1, 0, 0);
        bcx.clearRect(0, 0, bg.width, bg.height);
        bcx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
        const real = cx;
        cx = bcx;
        try {
          drawBase();
          const a = s.pts[0],
            b = s.pts[s.pts.length - 1];
          const fs = Math.max(40, st.hw * 1.7);
          const gap = Math.hypot(a.x - b.x, a.y - b.y);
          // 시작과 끝이 거의 붙은 모양(숫자 8 등)은 반쯤 그린 뒤에 도착 깃발 — 처음부터 있으면 시작 깃발과 겹쳐 헷갈림
          if (gap >= 3 && (gap >= 14 || s.f > s.pts.length / 2)) KP.drawE(cx, "🏁", X(b.x) + fs * 0.15, Y(b.y) - fs * 0.35, fs);
        } finally {
          cx = real;
        }
      }
      cx.clearRect(0, 0, W, H);
      cx.drawImage(bg, 0, 0, W, H);
      drawFront(now, t);
    }
    function drawAll(now, t) {
      cx.clearRect(0, 0, W, H);
      drawBase();
      drawFront(now, t);
    }
    function drawBase() {
      cx.lineCap = "round";
      cx.lineJoin = "round";
      // 길 바탕
      st.strokes.forEach((s, k) => {
        const cur = k === st.cur;
        polyline(s.pts, 0, s.pts.length - 1);
        // 모랫길처럼: 아래로 살짝 내린 어두운 테두리(그림자) + 밝은 길 (길 폭 st.hw 와 판정은 그대로)
        if (k >= st.cur && !st.done) {
          cx.save();
          cx.translate(0, Math.max(3, st.hw * 0.12));
          polyline(s.pts, 0, s.pts.length - 1);
          cx.strokeStyle = cur ? "#d9c196" : "#e9dcc2";
          cx.lineWidth = st.hw * 2 + 4;
          cx.stroke();
          cx.restore();
          polyline(s.pts, 0, s.pts.length - 1);
        }
        cx.strokeStyle = k < st.cur || st.done ? "rgba(0,0,0,0)" : cur ? "#fff3d2" : "#f8eeda";
        cx.lineWidth = st.hw * 2;
        cx.stroke();
        if (k >= st.cur && !st.done) {
          cx.strokeStyle = cur ? "#c2a36c" : "#dccdb0";
          cx.lineWidth = Math.max(5, st.hw * 0.22);
          cx.setLineDash([0.1, Math.max(14, st.hw * 0.7)]);
          cx.stroke();
          cx.setLineDash([]);
        }
      });
      // 완성한 획: 깨끗한 색 길
      st.strokes.forEach((s, k) => {
        if (!(k < st.cur || st.done)) return;
        polyline(s.pts, 0, s.pts.length - 1);
        cx.strokeStyle = st.ink;
        cx.lineWidth = st.hw * 1.5;
        cx.stroke();
        cx.strokeStyle = "rgba(255,255,255,.35)";
        cx.lineWidth = st.hw * 0.45;
        cx.stroke();
      });
      // 손가락 자국
      if (!st.done) {
        cx.strokeStyle = st.ink;
        cx.lineWidth = st.hw * 1.05;
        for (const line of st.inks) {
          if (line.length < 2) {
            if (line.length === 1) {
              cx.fillStyle = st.ink;
              cx.beginPath();
              cx.arc(X(line[0].x), Y(line[0].y), st.hw * 0.52, 0, 7);
              cx.fill();
            }
            continue;
          }
          cx.beginPath();
          cx.moveTo(X(line[0].x), Y(line[0].y));
          for (let k = 1; k < line.length; k++) cx.lineTo(X(line[k].x), Y(line[k].y));
          cx.stroke();
        }
      }
    }
    /** 처음 갈 방향: 화살표 하나가 길을 따라 조금 미끄러졌다 사라지기를 되풀이 */
    function drawGuide(s, now) {
      const n = s.pts.length,
        k = (now % 1900) / 1500;
      if (k >= 1) return; // 잠깐 쉼
      const e = k * k * (3 - 2 * k);
      const i = Math.min(n - 3, Math.round(s.f + 4 + e * Math.min(30, n * 0.3)));
      const p = s.pts[i],
        q = s.pts[Math.min(n - 1, i + 2)],
        r = Math.max(15, st.hw * 0.6);
      cx.save();
      cx.globalAlpha = Math.min(1, k * 6, (1 - k) * 5);
      cx.translate(X(p.x), Y(p.y));
      cx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      cx.fillStyle = "#ff7452";
      cx.beginPath();
      cx.arc(0, 0, r, 0, 7);
      cx.fill();
      cx.strokeStyle = "#fff";
      cx.lineWidth = r * 0.26;
      cx.lineCap = cx.lineJoin = "round";
      cx.beginPath();
      cx.moveTo(-r * 0.5, 0);
      cx.lineTo(r * 0.5, 0);
      cx.moveTo(r * 0.08, -r * 0.42);
      cx.lineTo(r * 0.5, 0);
      cx.lineTo(r * 0.08, r * 0.42);
      cx.stroke();
      cx.restore();
    }
    function drawFront(now, t) {
      // 깃발 · 도착 (🏁 는 바탕에 그려 둠)
      if (!st.done) {
        const s = st.strokes[st.cur];
        const a = s.pts[0];
        const fs = Math.max(40, st.hw * 1.7);
        // 이어 갈 곳(처음엔 깃발 자리) 반짝
        const f = s.pts[Math.min(s.f, s.pts.length - 1)];
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        const strong = st.flashUntil > now;
        cx.beginPath();
        cx.arc(X(f.x), Y(f.y), st.hw * (strong ? 1.2 + 0.35 * pulse : 0.95 + 0.15 * pulse), 0, 7);
        cx.fillStyle = "rgba(255,213,74," + (strong ? 0.22 + 0.2 * pulse : 0.12 + 0.1 * pulse) + ")";
        cx.fill();
        cx.strokeStyle = "rgba(255,170,0," + (strong ? 0.6 + 0.4 * pulse : 0.35 + 0.3 * pulse) + ")";
        cx.lineWidth = Math.max(4, st.hw * 0.22);
        cx.stroke();
        if (strong) KP.drawE(cx, "✨", X(f.x) + st.hw, Y(f.y) - st.hw, st.hw * 1.3 * (0.8 + 0.3 * pulse));
        if (s.f === 0) {
          KP.drawE(cx, "🚩", X(a.x) - fs * 0.12, Y(a.y) - fs * 0.55, fs);
          if (st.strokes.length > 1) {
            cx.fillStyle = "#ff7452";
            cx.font = Math.round(fs * 0.5) + "px Jua, sans-serif";
            cx.textAlign = "center";
            cx.textBaseline = "middle";
            cx.fillText(String(st.cur + 1), X(a.x) - fs * 0.62, Y(a.y) - fs * 0.05);
          }
        }
        // 길을 달릴 친구가 '이어 갈 곳'에서 기다리다 손가락을 따라옴 (그림만 — 판정과 상관없음)
        {
          const rs = Math.max(44, st.hw * 1.7),
            sh = st.shape,
            q2 = s.pts[Math.min(s.pts.length - 1, Math.min(s.f, s.pts.length - 1) + 3)],
            ddx = q2.x - f.x,
            ddy = q2.y - f.y;
          cx.save();
          cx.translate(X(f.x), Y(f.y) - rs * 0.28 - (pid === null ? Math.abs(Math.sin(t * 3.2)) * rs * 0.08 : 0));
          if (sh.face === "rocket") cx.rotate(Math.atan2(ddy, ddx) + Math.PI / 4);
          else if (sh.face === "left" && ddx > 0) cx.scale(-1, 1);
          KP.drawE(cx, sh.rider, 0, 0, rs);
          cx.restore();
        }
        if (st.guide && s.f < 22 && (pid === null || strong)) drawGuide(s, now);
        spot.style.left = X(f.x) + "px";
        spot.style.top = Y(f.y) + "px";
      }
      // 완성: 길을 따라 달리기
      if (st.done && st.ride) {
        const r = st.ride;
        const k = U.clamp((now - r.t0) / r.dur, 0, 1);
        const idx = Math.min(r.pts.length - 1, Math.floor(k * (r.pts.length - 1)));
        const p = r.pts[idx],
          q = r.pts[Math.min(r.pts.length - 1, idx + 2)],
          o = r.pts[Math.max(0, idx - 2)];
        const dx = q.x - o.x,
          dy = q.y - o.y;
        // 지나간 자리 반짝
        if (Math.random() < 0.5) r.sp.push({ x: p.x, y: p.y, life: 1 });
        r.sp.forEach((s) => (s.life -= 0.02));
        r.sp = r.sp.filter((s) => s.life > 0);
        r.sp.forEach((s) => {
          cx.globalAlpha = s.life;
          KP.drawE(cx, "✨", X(s.x), Y(s.y), st.hw * 0.9 * s.life + 6);
        });
        cx.globalAlpha = 1;
        const size = Math.max(56, st.hw * 2.6);
        const sh = st.shape;
        let hop = sh.hop ? Math.abs(Math.sin(k * Math.PI * 8)) * size * 0.3 : Math.sin(t * 14) * 2;
        cx.save();
        cx.translate(X(p.x), Y(p.y) - size * 0.25 - hop);
        if (sh.face === "rocket") cx.rotate(Math.atan2(dy, dx) + Math.PI / 4);
        else if (sh.face === "left") {
          if (dx > 0) cx.scale(-1, 1);
          cx.rotate(Math.atan2(dy, Math.abs(dx)) * (dx > 0 ? -1 : 1) * 0.6);
        } else if (sh.rider === "⭐") cx.rotate(t * 4);
        KP.drawE(cx, sh.rider, 0, 0, size);
        cx.restore();
      }
    }

    /* ---------- 손가락 ---------- */
    const P = (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) * W) / r.width,
        y = ((e.clientY - r.top) * H) / r.height;
      return { x: (x - st.ox) / st.u, y: (y - st.oy) / st.u };
    };
    let pid = null,
      last = null,
      lastTalk = 0,
      inkLine = null;
    function offPath() {
      const now = performance.now();
      st.flashUntil = now + 1600;
      inkLine = null;
      if (now - lastTalk > 4500) {
        lastTalk = now;
        const s = st.strokes[st.cur];
        KP.voice.say(s.f === 0 ? "깃발에서 시작해요!" : U.pick(["반짝이는 곳에서 이어서 그려요!", "길을 따라 가 봐요!"]));
      }
    }
    /** 한 점 처리: 길 위면 true */
    function visit(q) {
      const s = st.strokes[st.cur],
        pts = s.pts,
        n = pts.length;
      const K = Math.ceil(16 / 1.2);
      const tol = st.tolU;
      let on = false;
      const lo = Math.max(0, s.f - 2 * K),
        hi = Math.min(n - 1, s.f + K);
      for (let k = lo; k <= hi; k++) {
        if (Math.hypot(pts[k].x - q.x, pts[k].y - q.y) <= tol) {
          on = true;
          if (k >= s.f) s.cov[k] = 1;
        }
      }
      const before = s.f;
      while (s.f < n && s.cov[s.f]) s.f++;
      if (s.f > before && Math.floor(s.f / 14) > Math.floor(before / 14)) A.note(A.SCALE[Math.min(A.SCALE.length - 1, Math.floor((s.f / n) * 8))], { inst: "marimba", dur: 0.15, vol: 0.12 });
      return on;
    }
    function feed(q) {
      if (!last) last = q;
      const dist = Math.hypot(q.x - last.x, q.y - last.y);
      const steps = Math.max(1, Math.ceil(dist / 1.5));
      for (let i = 1; i <= steps; i++) {
        const p = { x: last.x + ((q.x - last.x) * i) / steps, y: last.y + ((q.y - last.y) * i) / steps };
        if (visit(p)) {
          if (!inkLine) {
            inkLine = [];
            st.inks.push(inkLine);
          }
          const lp = inkLine[inkLine.length - 1];
          if (!lp || Math.hypot(lp.x - p.x, lp.y - p.y) > 0.8) inkLine.push(p);
        } else {
          offPath();
          break;
        }
        const s = st.strokes[st.cur];
        if (s.f >= s.pts.length - 2) {
          strokeDone();
          break;
        }
      }
      last = q;
    }
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.done || pid !== null) return;
      pid = e.pointerId;
      try {
        cv.setPointerCapture(pid);
      } catch (_) {}
      last = null;
      inkLine = null;
      A.sfx("tap");
      feed(P(e));
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || st.done) return;
      e.preventDefault();
      feed(P(e));
      const now = performance.now();
      if (now - (st.hintAt || 0) > 1000) {
        st.hintAt = now;
        setHint();
      }
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      last = null;
      inkLine = null;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    function strokeDone() {
      pid = null;
      inkLine = null;
      if (st.cur < st.strokes.length - 1) {
        st.cur++;
        st.inks = [];
        A.sfx("good");
        // "이번엔 두 번째 깃발에서 시작!" 은 자연 음성이 없어 "다음 깃발에서 시작해요!"(자연 음성)로 — 깃발은 화면에서 반짝여 알려 줌
      KP.voice.say("좋아요! 다음 깃발에서 시작해요!");
        setHint();
        return;
      }
      finish();
    }
    async function finish() {
      st.done = true;
      ctx.hint(null);
      A.sfx("sparkle");
      const sh = st.shape;
      const i3 = ctx.SHAPES[2].findIndex((x) => x.name === sh.name);
      if (st.lv === 3 && i3 >= 0) KP.store.set("trace:pos", (i3 + 1) % ctx.SHAPES[2].length); // 다 그렸으면 다음 모양부터
      KP.voice.say(sh.say ? sh.say + "! 멋지게 그렸어요!" : "끝까지 왔어요! 우와, 달려간다!");
      const pts = st.strokes.flatMap((s) => s.pts);
      st.ride = { pts, t0: performance.now() + 200, dur: 2300, sp: [] };
      ctx.score.add();
      ctx.round++;
      await ctx.wait(2700);
      if (!ctx._active) return;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 그리기 대장!" : sh.say ? sh.name + " 완성!" : "잘 따라 그렸어요!", say: !big && sh.say ? sh.say + " 완성!" : "" }); // 말은 "기역 완성!"(화면은 "ㄱ 완성!")
      if (ok) ctx.def.next(ctx);
    }
    function setHint() {
      ctx.hint(() => spot, st.strokes[st.cur].f === 0 ? "깃발에서 시작해서 점선을 따라 그려요!" : "반짝이는 곳부터 이어서 그려요!");
    }

    ctx.trBuild = (shape, lv) => {
      bgSig = ""; // 새 모양 → 바탕 그림 다시 (틀 크기·잉크 색이 같아도)
      st.ready = false;
      fit();
      // 세로로 긴 화면에서 가로로 긴 모양은 세워서(아래 → 위) 크게
      const [bw, bh] = shape.box;
      const turn = shape.rot && H > W * 1.2 && bw > bh * 1.4;
      if (turn) shape = Object.assign({}, shape, { box: [bh, bw] }, shape.rot);
      st.shape = shape;
      st.lv = lv;
      st.strokes = shape.d.map((d) => {
        let pts = sample(d);
        if (turn) pts = pts.map((p) => ({ x: p.y, y: bw - p.x }));
        return { pts, cov: new Array(pts.length).fill(0), f: 0 };
      });
      // 방향 화살표: 숫자·글자(3단계)와, 시작·끝이 가까워 어느 쪽으로 갈지 모르는 모양만
      const s0 = st.strokes[0].pts,
        z0 = s0[s0.length - 1];
      st.guide = lv === 3 || Math.hypot(s0[0].x - z0.x, s0[0].y - z0.y) < 16;
      st.cur = 0;
      st.inks = [];
      st.done = false;
      st.ride = null;
      st.flashUntil = 0;
      st.ink = U.pick(INK);
      fit();
      st.ready = true;
      layout();
      setHint();
    };
    ctx.trDraw = draw;
  },
  start(ctx) {
    // 정답 직후 바로 나갔다 오면 구석 친구가 '만세' 그림으로 남던 것 되돌리기 (만세를 푸는 타이머가 나갈 때 지워짐)
    try {
      ctx.desk && ctx.desk.crowd.reset();
    } catch (e) {}
    ctx.round = 0;
    ctx.bag = {};
    this.next(ctx);
    ctx.loop((dt, now) => ctx.trDraw(now));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    // 같은 단계 안에서는 모양이 골고루 나오도록 주머니에서 뽑기
    if (!ctx.bag[lv] || !ctx.bag[lv].length) {
      // 3단계는 차례(숫자 1 → … → ㅅ)대로지만, 지난번에 멈춘 곳부터 이어서 (매일 '숫자 1'부터 하지 않게)
      const S3 = ctx.SHAPES[2],
        p0 = ((+KP.store.get("trace:pos", 0) || 0) % S3.length + S3.length) % S3.length;
      ctx.bag[lv] = lv === 3 ? S3.slice(p0).concat(S3.slice(0, p0)) : U.shuffle([...ctx.SHAPES[lv - 1]]);
      // 다시 채운 주머니의 첫 모양이 바로 앞 판과 같으면 뒤로 (같은 모양 연달아 방지)
      if (ctx.bag[lv].length > 1 && ctx.bag[lv][0] === ctx.lastShape) ctx.bag[lv].push(ctx.bag[lv].shift());
    }
    const shape = ctx.bag[lv].shift();
    ctx.lastShape = shape;
    if (lv === 3) KP.store.set("trace:pos", ctx.SHAPES[2].indexOf(shape)); // 다 그리지 않고 나가도 이 모양부터 다시
    ctx.trBuild(shape, lv);
    if (shape.say) {
      // 화면은 "ㄱ 따라 그려요!", 말(말풍선 다시 듣기·힌트 포함)은 "기역을 따라 그려요!"
      ctx.say("🚩 깃발에서 시작해서 " + shape.name + U.josa(shape.say, "을/를").slice(-1) + " 따라 그려요!", "깃발에서 시작해서 " + U.josa(shape.say, "을/를") + " 따라 그려요!");
    } else {
      // "무지개 길을" 처럼 자연 음성이 없는 이름은 "무지개 길! 깃발에서 시작해서 따라 그려요!"(조각마다 자연 음성)
      const full = "깃발에서 시작해서 " + U.josa(shape.name, "을/를") + " 따라 그려요!";
      const has = (t) => !KP.voice._natUrls || !!KP.voice._natUrls(t);
      // 이름 음성도 없으면(새로 넣은 길) 이름을 빼고 말함 — 기기 목소리 섞이지 않게
      ctx.say("🚩 " + full, has(full) ? full : has(shape.name + "!") ? shape.name + "! 깃발에서 시작해서 따라 그려요!" : "깃발에서 시작해서 따라 그려요!");
    }
  },
});
