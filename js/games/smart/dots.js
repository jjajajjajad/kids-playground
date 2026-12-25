/* 숫자 순서 놀이 — 흩어진 숫자를 1부터 차례로 눌러요. 누를 때마다 도레미가 올라가고 선이 이어져요.
   다 이으면 풍선들이 하늘로 날아가요.
   1단계: 1~5 / 2단계: 1~8 / 3단계: 1~10
   풍선 자리: 앞 번호와 너무 멀지 않게, 이은 선이 서로 엇갈리지 않게 고름(선이 지저분해 보이던 판 줄이기)
   그림 점잇기: 2단계 판 셋 중 하나는 하트, 3단계 판 둘 중 하나는 별 모양 자리 — 끝까지 이으면 선이 닫히며 그 그림이 '짠'
   점토 화면(2026-12-25): 풍선 = assets/balloon 을 물들임(_toy.js), 연못·밤하늘 배경과 연잎은 assets/dots, 별·개구리·로켓은 assets/clay. 숫자는 코드 글자
   무대 세 가지(2026-12-24, 그림 판이 아닌 판마다 돌아가며): 풍선 → 연못(누른 연잎으로 개구리가 폴짝) → 밤하늘(누른 별로 로켓이 슝)
   틀림: 한 번호에서 처음 헛누른 것만 진짜 틀림(한 판에 2번까지), 그 뒤는 가벼운 실수 — 예전엔 10개를 다 맞게 이어도
         중간에 5번 헛누르면 그 자리에서 단계가 내려갔음. 같은 번호에서 두 번 헛누르면 눌러야 할 것이 통통 뜀 */
"use strict";
KP.game({
  id: "dots",
  icon: "1️⃣",
  name: "숫자 순서 놀이",
  cat: "study",
  levels: 3,
  art: "clay",
  hardMiss: 3, // 한 판에 5~10번 고르는 놀이 — 두 번 틀린 판까지는 '힘든 판'으로 치지 않음
  score: "⭐",
  setup(ctx) {
    // 화면 크기가 바뀌면: 진짜 회전(가로↔세로)이나 크게 바뀐 경우만 새 판으로 다시 배치하고,
    // 주소창이 숨겨지거나 나타나는 정도의 작은 변화는 풍선·선 위치만 비율로 옮겨 하던 판을 이어 감
    let rt = null;
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (rt) ctx.cancel(rt);
      rt = ctx.after(350, () => this.refit(ctx));
    });
    const U = KP.u;
    KP.css("dots", `
      .dtBoard{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;background:#a9d8ee url(assets/balloon/bg-sky.webp) 50% 100%/cover no-repeat}
      .dtBoard img{pointer-events:none;-webkit-user-drag:none}
      .dtSvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .25s}
      .dtBoard.fin .dtSvg{opacity:0}
      .dtSvg line{stroke:#fff4d6;stroke-width:9;stroke-linecap:round;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:dtDraw .35s forwards}
      .dtSvg line.sh{stroke:rgba(50,40,30,.28);stroke-width:10;transform:translate(3px,6px)}
      @keyframes dtDraw{to{stroke-dashoffset:0}}
      .dtB{position:absolute;width:var(--b);height:calc(var(--b) * 1.18);margin:calc(var(--b) * -.55) 0 0 calc(var(--b) * -.5);padding:0;display:block;background:none;border-radius:50%;
        animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*60ms)}
      .dtBody{position:absolute;left:0;top:0;width:100%;height:calc(var(--b) * 1.1);animation:dtBob 3s ease-in-out infinite;animation-delay:calc(var(--i) * -.37s)}
      .dtBody .ty-ball{clip-path:inset(0 0 13% 0)}
      @keyframes dtBob{50%{transform:translateY(-5px) rotate(2deg)}}
      /* 숫자는 늘 코드 글자: 크림색 둥근 이름표 위 남색 (별만 별 위에 바로) */
      .dtN{position:absolute;left:50%;top:52%;width:calc(var(--b)*.62);height:calc(var(--b)*.62);margin:calc(var(--b)*-.31) 0 0 calc(var(--b)*-.31);border-radius:50%;background:#fffaf0;box-shadow:0 2px 4px rgba(50,30,10,.35),inset 0 0 0 2px rgba(255,255,255,.9);
        display:flex;align-items:center;justify-content:center;color:#25306e;font-size:calc(var(--b) * .47);line-height:1}
      .dtN.two{font-size:calc(var(--b) * .4)}
      .dtB[data-done] .dtN{background:#ffe071;box-shadow:0 0 0 4px #fff,0 3px 6px rgba(50,30,10,.4)}
      .dtB:active .dtBody{animation:none;transform:scale(1.08,.9)}
      .dtB.wrong .dtBody{animation:none}
      .dtB.pop{animation:dtPop .42s}
      @keyframes dtPop{0%{transform:scale(1.16,.82)}40%{transform:scale(1.2,1.26)}70%{transform:scale(1.06,.95)}}
      .dtPic{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--w);margin:calc(var(--w) * -.5) 0 0 calc(var(--w) * -.5);z-index:3;pointer-events:none;animation:popBig .6s cubic-bezier(.2,1.6,.4,1)}
      .dtPic img,.dtPic .e{width:100%;height:100%;object-fit:contain;display:block}
      .dtSvg polygon{fill:var(--pf);opacity:0;animation:dtFill .6s .2s forwards}
      @keyframes dtFill{to{opacity:.45}}
      .dtB.help{z-index:2;animation:dtHelp .55s ease-in-out 5 alternate}
      @keyframes dtHelp{from{transform:scale(1)}to{transform:scale(1.18)}}
      /* 하늘: 풀밭에서 기다리는 바구니 손님 */
      .dtRide{position:absolute;bottom:2.5%;left:var(--x);width:var(--rw);height:calc(var(--rw)*1.1);margin-left:calc(var(--rw)/-2);touch-action:none}
      .dtRide.up,.dtRide.yay{pointer-events:none}
      .dtRide img{pointer-events:none}
      .dtRide::before{content:"";position:absolute;left:4%;bottom:-5%;width:108%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,45,20,.5),rgba(20,45,20,.22) 62%,transparent)}
      .dtRide.up::before{opacity:0}
      .dtRide img{position:absolute;left:0;bottom:0;width:100%}
      .dtRide .pal{left:4%;width:92%;bottom:31%;transform-origin:50% 100%;animation:dtPal 3.4s ease-in-out infinite}
      .dtRide .pal.w{opacity:0}
      .dtRide.yay .pal.w,.dtRide.pk .pal.w{opacity:1}
      .dtRide.pk .pal.s{opacity:0}
      .dtRide.pk{animation:dtPk .36s cubic-bezier(.3,1.5,.5,1)}
      @keyframes dtPk{0%{transform:scale(1.1,.88)}45%{transform:translateY(-7%) scale(.96,1.05)}75%{transform:scale(1.03,.97)}}
      .dtRide.yay .pal.s{opacity:0}
      @keyframes dtPal{50%{transform:scale(1.015,.975)}}
      /* 연못 */
      .dtBoard.pond{background:#6fc4dd url(assets/dots/bg-pond.webp) 50% 50%/100% 100% no-repeat}
      @media (max-aspect-ratio:1/1){.dtBoard.pond{background-image:url(assets/dots/bg-pond-p.webp)}}
      .dtBoard.pond .dtBody,.dtBoard.night .dtBody{height:var(--b)}
      .dtBoard.pond .dtB,.dtBoard.night .dtB{height:var(--b);margin-top:calc(var(--b) * -.5)}
      .dtBoard.pond .dtN,.dtBoard.night .dtN{top:50%}
      .dtLily{position:absolute;left:-7%;top:-7%;width:114%;height:114%;transform:rotate(var(--lr))}
      .dtBoard.pond .dtB::before{content:"";position:absolute;left:0;top:10%;width:112%;height:106%;border-radius:50%;background:radial-gradient(closest-side,rgba(8,62,84,.5) 72%,transparent)}
      .dtLily.on{opacity:0;transition:opacity .25s}
      .dtB[data-done] .dtLily.on{opacity:1}
      /* 밤하늘 */
      .dtBoard.night{background:#27306b url(assets/dots/bg-night.webp) 50% 100%/cover no-repeat}
      .dtStar{position:absolute;left:-19%;top:-20%;width:138%;height:138%}
      .dtBoard.night .dtB::before{content:"";position:absolute;inset:-45%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,226,120,.85),rgba(255,214,90,.3) 60%,transparent);opacity:.25;transition:opacity .25s}
      .dtBoard.night .dtB[data-done]::before{opacity:1}
      .dtBoard.night .dtN,.dtBoard.night .dtB[data-done] .dtN{background:none;box-shadow:none;color:#3b2500;top:53%}
      .dtBoard.night .dtSvg line{stroke:#ffe27a}
      /* 길을 따라가는 친구 (개구리·로켓) */
      .dtGo{position:absolute;left:0;top:0;width:calc(var(--b) * .78);height:calc(var(--b) * .78);margin:calc(var(--b) * -1.04) 0 0 calc(var(--b) * -.39);z-index:3;pointer-events:none;transition:left .42s ease-in-out,top .42s ease-in-out}
      .dtGo .e{display:block;width:100%;height:100%;object-fit:contain}
      .dtGo.hop .e{animation:dtHop .42s ease-in-out}
      @keyframes dtHop{0%{transform:scale(1.12,.86)}50%{transform:translateY(-60%) scale(1.02,1.14)}88%{transform:scale(1.12,.86)}}
      .dtGo .dtLid{position:absolute;left:8%;top:-46%;width:84%;transform:rotate(-9deg) scaleY(.55);opacity:0}
      .dtGo.wet .dtLid{opacity:1}
      .dtGo.dive .e{animation:dtDive 1.5s ease-in both}
      @keyframes dtDive{0%{transform:scale(1.15,.8)}18%{transform:translateY(-95%) rotate(0)}34%{transform:translateY(0) rotate(180deg) scale(1)}40%,62%{transform:translateY(20%) rotate(180deg) scale(0)}63%{transform:translateY(30%) scale(.2)}78%{transform:translateY(-22%) scale(1.1,1.2)}100%{transform:none}}
      .dtDrop{position:absolute;width:var(--s);height:var(--s);border-radius:55% 45% 52% 48%;background:radial-gradient(circle at 34% 28%,#e9fbff,#8fd9ee 45%,#4fb0cf);z-index:4;pointer-events:none}
      .dtRing{position:absolute;width:calc(var(--b)*1.5);height:calc(var(--b)*1);margin:calc(var(--b)*-.5) 0 0 calc(var(--b)*-.75);border-radius:50%;border:7px solid rgba(233,251,255,.9);z-index:1;pointer-events:none;animation:dtRing .9s ease-out forwards}
      @keyframes dtRing{from{transform:scale(.2)}to{transform:scale(1.5);opacity:0}}
      @media (prefers-reduced-motion:reduce){.dtBody,.dtRide .pal{animation:none}}
    `);
    ctx.board = U.el("div", "dtBoard");
    ctx.body.appendChild(ctx.board);
    // 점토 풍선 한 장을 색마다 한 번 물들여 씀 (_toy.js) — [색, 밝은색, 어두운색]
    ctx.COLORS = [["#f5464f", "#ffaaa6", "#b8182a"], ["#ff9a2e", "#ffd6a3", "#d06a00"], ["#ffd23f", "#fff3b0", "#d6a400"], ["#3cc46c", "#b9f5cd", "#1f9a4c"], ["#3aa0ff", "#bfe0ff", "#1f6fd0"],
      ["#9a6bff", "#ddd0ff", "#6a3fd4"], ["#ff7ab8", "#ffd0e7", "#d33f8a"], ["#1fb8a8", "#b0f2e8", "#0c8377"], ["#c98552", "#f0cfae", "#8f5528"], ["#5f7cf5", "#c6d0ff", "#3450c4"]];
    ctx.COLORS.forEach((c) => KP.toy.tint(c).catch(() => {}));
    ctx.SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 말할 숫자 + 조사 ("삼이에요", "이예요") — 말로만 쓰므로 숫자도 글자로(자연 음성 조각으로 이어 말하기) */
  nj(ctx, n, pair) {
    return KP.u.josa(ctx.SINO[n], pair);
  },
  /** 선분 ab 와 cd 가 엇갈리나 (끝점 공유는 제외) */
  cross(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  },
  /** inset: 가장자리에서 더 들어올 만큼(연못은 조약돌 안쪽) */
  place(W, H, n, B, inset = 0) {
    const U = KP.u;
    const pad = 8 + inset;
    const far = Math.hypot(W, H) * 0.45; // 앞 번호와 이만큼 안쪽이면 좋음
    for (let tries = 0; tries < 60; tries++) {
      const pts = [];
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        let placed = false;
        for (let k = 0; k < 300; k++) {
          const x = U.randf(B / 2 + pad, W - B / 2 - pad),
            y = U.randf(B * 0.6 + pad, H - B * 0.75 - pad);
          const prev = pts[i - 1];
          // 처음 200번은 '가깝고 안 엇갈리는' 자리만, 그다음은 겹치지만 않으면
          if (k < 200 && prev) {
            if (U.dist(prev.x, prev.y, x, y) > far) continue;
            const c = { x, y };
            let bad = false;
            for (let j = 0; j + 1 < i - 1 && !bad; j++) bad = this.cross(pts[j], pts[j + 1], prev, c);
            if (bad) continue;
          }
          if (pts.every((p) => U.dist(p.x, p.y, x, y) > B * 1.25)) {
            pts.push({ x, y });
            placed = true;
            break;
          }
        }
        if (!placed) ok = false;
      }
      if (ok) return pts;
      B *= 0.95;
    }
    // 안 되면 격자
    const cols = Math.ceil(Math.sqrt((n * W) / H));
    const rows = Math.ceil(n / cols);
    return U.shuffle([...Array(cols * rows).keys()]).slice(0, n).map((i) => ({ x: ((i % cols) + 0.5) * (W / cols), y: (Math.floor(i / cols) + 0.5) * (H / rows) }));
  },
  /** 그림 점잇기 자리: 하트(8개) · 별(10개, 바깥·안쪽 번갈아) — 시작 꼭짓점은 매번 달라짐 */
  shape(W, H, n, B, kind) {
    const U = KP.u;
    const R = Math.min(W / 2 - B * 0.6 - 8, (H - B * 1.4) / 2 - 8);
    if (R < B * 1.6) return null; // 너무 좁으면 그냥 흩어진 풍선
    const cx = W / 2,
      cy = H / 2 + B * 0.05;
    let pts = [];
    if (kind === "star") {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? R * 0.5 : R,
          a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.96 });
      }
    } else {
      // 하트: 매개변수 곡선에서 8점 (위 가운데 오목한 곳부터 시계 방향)
      const T = [0, 0.98, 1.65, 2.22, Math.PI, 4.07, 4.63, 5.3]; // 둘레를 고르게 나눈 자리
      pts = T.map((t) => {
        const x = 16 * Math.pow(Math.sin(t), 3),
          y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        return { x: cx + (x / 17) * R, y: cy + (y / 17) * R - R * 0.08 };
      });
    }
    const s = U.rand(n);
    return pts.slice(s).concat(pts.slice(0, s));
  },
  refit(ctx) {
    const g = ctx.dt;
    const W = ctx.board.clientWidth,
      H = ctx.board.clientHeight;
    if (!g || !W || !H || !g.W || !g.H) return;
    if (W === g.W && H === g.H) return;
    const rotated = W > H !== g.W > g.H;
    const big = Math.abs(W - g.W) / g.W > 0.2 && Math.abs(H - g.H) / g.H > 0.2;
    if ((rotated || big) && !g.busy()) return this.next(ctx);
    const sx = W / g.W,
      sy = H / g.H;
    g.pts.forEach((p, i) => {
      p.x *= sx;
      p.y *= sy;
      const b = g.balloons[i];
      b.style.left = p.x + "px";
      b.style.top = p.y + "px";
    });
    g.svg.querySelectorAll("line").forEach((l) => {
      ["x1", "x2"].forEach((a) => l.setAttribute(a, +l.getAttribute(a) * sx));
      ["y1", "y2"].forEach((a) => l.setAttribute(a, +l.getAttribute(a) * sy));
      l.style.animation = "none";
      l.style.strokeDashoffset = "0";
    });
    if (g.go && g.at) {
      const i = g.pts.indexOf(g.at); // 누른 점이면 pts 가 이미 옮겨짐
      if (i < 0) (g.at.x *= sx), (g.at.y *= sy);
      g.go.style.left = g.at.x + "px";
      g.go.style.top = g.at.y + "px";
    }
    g.W = W;
    g.H = H;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const self = this;
    const n = [5, 8, 10][lv - 1];
    // 그림 점잇기 판: 2단계 셋 중 하나 하트, 3단계 둘 중 하나 별
    ctx.pn = (ctx.pn || 0) + 1;
    const kind = lv === 2 && ctx.pn % 3 === 0 ? "heart" : lv === 3 && ctx.pn % 2 === 0 ? "star" : null;
    ctx.board.innerHTML = "";
    ctx.board.classList.remove("fin");
    // 무대: 그림 판은 풍선, 나머지는 풍선 → 연못 → 밤하늘 차례로 (아래에서 그림 판이 취소되면 풍선)
    const theme = kind ? "" : ["", "pond", "night"][(ctx.thn = (ctx.thn == null ? -1 : ctx.thn) + 1) % 3];
    ctx.board.classList.toggle("pond", theme === "pond");
    ctx.board.classList.toggle("night", theme === "night");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "dtSvg");
    ctx.board.appendChild(svg);
    const W = ctx.board.clientWidth,
      H = ctx.board.clientHeight;
    let B = Math.max(64, Math.min(116, Math.sqrt((W * H) / (n * 4.6))));
    let pts = kind ? this.shape(W, H, n, B, kind) : null;
    // 그림 판: 이웃 점 사이가 풍선보다 넉넉해야 함 → 모자라면 풍선을 조금 작게(64px 아래로는 안 줄임), 그래도 안 되면 흩어진 판
    if (pts) {
      // 모든 풍선 사이(이웃만이 아니라 별 안쪽 꼭짓점끼리도) 흩어진 판과 같은 간격(1.25배)
      let gap = Infinity;
      pts.forEach((p, i) => pts.forEach((q, j) => j > i && (gap = Math.min(gap, U.dist(p.x, p.y, q.x, q.y)))));
      B = Math.min(B, gap / 1.25);
      if (B < 64) {
        pts = null;
        B = Math.max(64, Math.min(116, Math.sqrt((W * H) / (n * 4.6))));
      }
    }
    const pic = pts ? kind : null;
    ctx.board.style.setProperty("--b", B + "px");
    if (!pts) pts = this.place(W, H, n, B, theme === "pond" ? Math.min(W, H) * 0.075 : theme === "night" ? B * 0.12 : 0);
    const cols = U.shuffle([...ctx.COLORS]);
    let step = 1,
      busy = false;
    // 화면 글자 그대로 말하기: 숫자는 lookup 이 알아서 읽음 (1단계 "1부터 5까지 차례로 눌러요!"는 자연 음성 클립)
    ctx.say((theme === "pond" ? "🐸" : theme === "night" ? "🚀" : "🎈") + " 1부터 " + n + "까지 차례로 눌러요!");
    const balloons = pts.map((p, i) => {
      const v = i + 1;
      const pic = (c, src) => '<img class="' + c + '" alt="" draggable="false" src="' + src + '">';
      const b = U.el("button", "dtB", '<span class="dtBody">' + (theme === "pond" ? pic("dtLily", "assets/dots/lily.webp") + pic("dtLily on", "assets/dots/lily-on.webp") : theme === "night" ? pic("dtStar", "assets/clay/star.webp") : "") +
        '<span class="dtN' + (v > 9 ? " two" : "") + '">' + v + "</span></span>");
      if (!theme) b.firstChild.prepend(KP.toy.ball(cols[i % cols.length]));
      b.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--lr:" + U.rand(360) + "deg;--i:" + i;
      b.dataset.seq = v;
      ctx.fast(b, () => tapB(b, v, p));
      ctx.board.appendChild(b);
      return b;
    });
    ctx.dt = { W, H, pts, svg, balloons, busy: () => busy };
    // 하늘: 바구니 손님 — 풀밭에서 풍선이 가장 먼 자리에 (숫자를 가리지 않게 풍선 뒤)
    let ride = null;
    if (!theme) {
      const who = U.pick(["pig", "cat", "bear", "rabbit", "dog", "lion"]);
      let rw = U.clamp(Math.min(W, H) * 0.3, 84, 200),
        bx = 0,
        far = -1;
      const edge = Math.min(W / 2, Math.max(rw * 0.6, Math.ceil(n / 2) * B * 0.25 + B * 0.2)); // 위에 풍선 다발이 모일 폭
      for (let i = 0; i <= 16; i++) {
        const x = edge + (i / 16) * (W - edge * 2),
          d = Math.min(...pts.map((q) => U.dist(q.x, q.y, x, H - rw * 0.55)));
        if (d > far) (far = d), (bx = x);
      }
      if (far < B * 0.55 + rw * 0.45) rw = Math.max(70, rw * 0.7);
      ride = U.el("div", "dtRide", ["fruit/basket", "blocks/f-" + who + "-peek", "blocks/f-" + who + "-peek-wow", "fruit/basket-front"].map((n, k) => '<img class="' + ["", "pal s", "pal w", ""][k] + '" alt="" draggable="false" src="assets/' + n + '.webp">').join(""));
      ride.style.cssText = "--rw:" + Math.round(rw) + "px;--x:" + ((bx / W) * 100).toFixed(1) + "%";
      ctx.board.insertBefore(ride, svg);
      // 바구니 친구를 콕 누르면 깜짝 표정 + 폴짝 (꾸밈뿐 — 차례 판정과 무관)
      const rd = ride;
      rd.addEventListener("pointerdown", () => {
        const now = performance.now();
        if (busy || now - (ctx.pokeAt || 0) < 420 || rd.classList.contains("yay")) return;
        ctx.pokeAt = now;
        U.replay(rd, "pk");
        A.sfx("boing");
        ctx.after(400, () => rd.classList.remove("pk"));
      });
    }
    /** 선 잇기 (아래 그림자 한 줄 + 점토 끈) */
    const link = (a, b) => {
      ["sh", ""].forEach((c) => {
        const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("class", c);
        l.setAttribute("x1", a.x);
        l.setAttribute("y1", a.y);
        l.setAttribute("x2", b.x);
        l.setAttribute("y2", b.y);
        l.style.setProperty("--len", Math.ceil(U.dist(a.x, a.y, b.x, b.y)));
        svg.appendChild(l);
      });
    };
    /** 다 이은 뒤 웃긴 장면(무대마다 첫 번째와 세 번에 한 번): 하늘 = 풍선이 바구니를 매달고 둥실 / 연못 = 개구리 풍덩, 연꽃 모자 / 밤 = 별들이 로켓 꼬리로 줄줄이 */
    const show = (last) => {
      const mv = (el, f, ms, delay) => el.animate && el.animate(f, { duration: ms, delay: delay || 0, fill: "forwards", easing: "linear" });
      const W = ctx.board.clientWidth,
        H = ctx.board.clientHeight;
      ctx.board.classList.add("fin");
      if (!theme) {
        const half = Math.ceil(balloons.length / 2) * B * 0.25 + B * 0.2,
          rx = U.clamp(ride.offsetLeft + ride.offsetWidth / 2, half, W - half), // 풍선 다발이 화면 옆으로 잘리지 않게
          ry = ride.offsetTop,
          up = H + ride.offsetHeight + B * 2,
          per = Math.ceil(balloons.length / 2);
        ride.classList.add("yay");
        balloons.forEach((b, k) => {
          const row = k < per ? 0 : 1,
            m = row ? balloons.length - per : per,
            c = row ? k - per : k;
          const dx = rx + (c - (m - 1) / 2) * B * 0.5 - pts[k].x,
            dy = ry - B * (0.35 + row * 0.55) - pts[k].y;
          const t = (x, y, s) => "translate(" + Math.round(x) + "px," + Math.round(y) + "px) scale(" + s + ")";
          mv(b, [{ transform: "none", easing: "cubic-bezier(.4,0,.3,1)" }, { transform: t(dx, dy, 0.72), offset: 0.3 }, { transform: t(dx, dy + 5, 0.72), offset: 0.42, easing: "cubic-bezier(.5,0,.9,.7)" }, { transform: t(dx, dy - up, 0.72) }], 2100);
        });
        mv(ride, [{ transform: "none", offset: 0 }, { transform: "scale(1.06,.92)", offset: 0.36 }, { transform: "none", offset: 0.42, easing: "cubic-bezier(.5,0,.9,.7)" }, { transform: "translateY(" + -up + "px)" }], 2100);
        ctx.after(860, () => (ride.classList.add("up"), A.sfx("boing")));
        return 2100;
      }
      if (theme === "pond") {
        const lid = U.el("img", "dtLid");
        lid.alt = "";
        lid.src = "assets/dots/lily-on.webp";
        go.appendChild(lid);
        go.classList.remove("hop");
        go.classList.add("dive");
        ctx.after(520, () => {
          A.noise({ dur: 0.35, vol: 0.16, bp: 700, bpTo: 300, q: 1.2 });
          const r = U.el("div", "dtRing");
          r.style.cssText = "left:" + last.x + "px;top:" + last.y + "px";
          ctx.board.appendChild(r);
          for (let i = 0; i < 9; i++) {
            const d = U.el("i", "dtDrop"),
              a = Math.PI * (1.1 + 0.8 * (i / 8)),
              R = B * U.randf(0.9, 1.6),
              x = Math.cos(a) * R,
              y = Math.sin(a) * R;
            d.style.cssText = "left:" + last.x + "px;top:" + last.y + "px;--s:" + Math.round(B * U.randf(0.12, 0.24)) + "px";
            ctx.board.appendChild(d);
            mv(d, [{ transform: "none", easing: "ease-out" }, { transform: "translate(" + x + "px," + y + "px)", easing: "ease-in", offset: 0.5 }, { transform: "translate(" + x * 1.5 + "px," + B * 0.4 + "px) scale(.4)", opacity: 0 }], 800);
          }
        });
        ctx.after(1000, () => (go.classList.add("wet"), A.sfx("boing")));
        return 1900;
      }
      // 밤하늘: 로켓이 왼쪽으로 크게 돌아 날아가고 별들이 꼬리로 따라감
      const path = [[W * 0.5, H * 0.25], [W * 0.2, H * 0.45], [W * 0.45, H * 0.7], [W * 0.8, H * 0.4], [W * 1.15, -B * 1.5]];
      const fly = (el, from, ms, delay, turn) => {
        let prev = [from.x, from.y];
        const fr = [{ transform: turn ? el.style.transform || "none" : "none" }];
        path.forEach((q) => {
          const deg = turn ? Math.round((Math.atan2(q[1] - prev[1], q[0] - prev[0]) * 180) / Math.PI + 45) : 0;
          prev = q;
          fr.push({ transform: "translate(" + Math.round(q[0] - from.x) + "px," + Math.round(q[1] - from.y) + "px) " + (turn ? "rotate(" + deg + "deg)" : "scale(.7)") });
        });
        mv(el, fr, ms, delay);
      };
      fly(go, last, 1700, 0, true);
      balloons.slice().reverse().forEach((b, k) => fly(b, pts[balloons.length - 1 - k], 1700, 110 + k * 70, false));
      return 1900 + balloons.length * 40;
    };
    let prev = null;
    // 길을 따라가는 친구: 누른 곳으로 옮겨 감
    let go = null;
    const put = (q) => {
      go.style.left = q.x + "px";
      go.style.top = q.y + "px";
      ctx.dt.at = q;
    };
    if (theme) {
      go = ctx.dt.go = U.el("div", "dtGo", KP.E(theme === "pond" ? "🐸" : "🚀"));
      ctx.board.appendChild(go);
      // 숫자를 가리지 않게 가장자리에서 제일 빈 곳에서 기다림
      let best = null,
        far = -1;
      for (let i = 0; i <= 8; i++)
        [[i / 8, 0], [i / 8, 1], [0, i / 8], [1, i / 8]].forEach(([a, b]) => {
          const q = { x: B * 0.45 + a * (W - B * 0.9), y: B * 1.12 + b * (H - B * 1.17) };
          const d = Math.min(...pts.map((z) => U.dist(z.x, z.y, q.x, q.y - B * 0.4)));
          if (d > far) (far = d), (best = q);
        });
      put(best);
    }
    let slips = 0, // 이번 판에 진짜로 센 틀림
      stepSlip = 0; // 지금 번호에서 헛누른 수
    const tapB = async (b, v, p) => {
      if (busy || b.dataset.done) return;
      if (v === step) {
        b.dataset.done = "1";
        stepSlip = 0;
        balloons.forEach((x) => x.classList.remove("help"));
        U.replay(b, "pop");
        if (go) {
          if (theme === "night") {
            // 로켓 그림은 오른쪽 위(45도)를 봄 → 가는 쪽으로 돌림
            const q = ctx.dt.at;
            go.style.transform = "rotate(" + Math.round((Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI + 45) + "deg)";
          } else U.replay(go, "hop");
          put(p);
        }
        A.note(A.SCALE[Math.min(v - 1, A.SCALE.length - 1)], { inst: "bell", dur: 0.6, vol: 0.3 });
        const num = KP.voice.say(String(v));
        if (prev) {
          link(prev, p);
        }
        prev = p;
        step++;
        if (step > n) {
          busy = true;
          ctx.score.add();
          ctx.round++;
          const sess0 = ctx._session;
          const numEnd = Promise.race([num, ctx.wait(1200)]); // 마지막 수를 끝까지 말한 뒤 다음 말
          if (pic) {
            // 마지막 점 → 첫 점으로 선이 닫히고 안이 살짝 칠해짐 + 그 그림이 가운데에 '짠'
            await ctx.wait(350);
            link(p, pts[0]);
            const pg = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
            pg.setAttribute("points", pts.map((q) => q.x.toFixed(1) + "," + q.y.toFixed(1)).join(" "));
            pg.style.setProperty("--pf", pic === "star" ? "#ffd23f" : "#ff7eb9");
            svg.insertBefore(pg, svg.firstChild);
            await Promise.all([ctx.wait(450), numEnd]);
            const xs = pts.map((q) => q.x),
              ys = pts.map((q) => q.y);
            const pe = U.el("div", "dtPic", pic === "star" ? KP.E("⭐") : '<img alt="" src="assets/bubble/heart.webp">');
            pe.style.cssText = "--x:" + (Math.min(...xs) + Math.max(...xs)) / 2 + "px;--y:" + (Math.min(...ys) + Math.max(...ys)) / 2 + "px;--w:" + Math.round(B * 1.3) + "px";
            ctx.board.appendChild(pe);
            A.sfx("sparkle");
            await Promise.race([KP.voice.say(pic === "star" ? "우와! 별이 됐어요!" : "와! 하트가 됐어요!"), ctx.wait(2600)]);
          }
          await Promise.all([ctx.wait(350), numEnd]);
          if (!ctx._active || ctx._session !== sess0) return;
          A.melody(A.SCALE.slice(0, 8).map((x) => [x, 1]), { beat: 0.09, inst: "marimba", vol: 0.2 });
          A.sfx("whoosh");
          const seen = (ctx.seen = ctx.seen || {});
          seen[theme] = (seen[theme] || 0) + 1;
          const long = seen[theme] % 3 === 1; // 무대마다 첫 번째와 그 뒤 세 번에 한 번은 길게
          const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b);
          const said = KP.voice.say(theme === "night" ? nat("로켓이 별나라로 슝!", "로켓은 우주로 슝!") : theme ? nat("개구리가 연못을 다 건넜어요!", "와아, 성공!") : "풍선이 날아가요! 와아!");
          let ms = 700;
          if (long) ms = show(p);
          else {
            // 짧게: 다 같이 통통 + 한 번 폴짝
            balloons.forEach((x, k) => ctx.after(k * 40, () => U.replay(x, "pop")));
            if (ride) ride.classList.add("yay");
            if (theme === "night") {
              go.style.transform = "rotate(-45deg)";
              put({ x: p.x, y: -B });
            } else if (go) U.replay(go, "hop");
          }
          // 말이 끝날 때까지(최대 3초) 기다리되, 0.4초 뒤부터 새로 콕 누르면 건너뜀
          const sess = ctx._session;
          await new Promise((res) => {
            const end = () => {
              ctx.board.removeEventListener("pointerdown", end);
              if (ctx._active && ctx._session === sess) res(); // 나갔다 다시 들어온 뒤의 누름이 옛 판을 끝내지 않게
            };
            ctx.after(400, () => ctx.board.addEventListener("pointerdown", end));
            Promise.all([ctx.wait(ms), Promise.race([said, ctx.wait(3000)])]).then(end);
          });
          const big = ctx.round % 5 === 0;
          // 1단계 "1부터 5까지 다 했어요!"는 클립 있음. 8·10 은 클립이 없어 말은 자연 음성 "차례차례 잘했어요!"로
          const msg = big ? "{부름} 숫자 박사!" : "1부터 " + n + "까지 다 했어요!";
          const ok = await ctx.win({ big, msg, say: big || n === 5 ? undefined : "차례차례 잘했어요!" });
          if (ok) self.next(ctx);
        } else hint();
      } else {
        // "이건 칠! 오를 찾아요!" — 모두 자연 음성 조각 ("이건 칠!", "오를", "찾아요!")
        // 한 번호에서 처음 것만, 한 판에 2번까지만 진짜 틀림으로 셈 (여러 번 이어 누르다 단계가 뚝 떨어지지 않게)
        const soft = stepSlip > 0 || slips >= 2;
        stepSlip++;
        if (!soft) slips++;
        ctx.miss(b, "이건 " + ctx.SINO[v] + "! " + self.nj(ctx, step, "을/를") + " 찾아요!", { soft });
        if (stepSlip >= 2) U.replay(balloons[step - 1], "help");
      }
    };
    const hint = () => ctx.hint(() => balloons[step - 1], self.nj(ctx, step, "을/를") + " 찾아요!", { answer: true });
    hint();
  },
});
