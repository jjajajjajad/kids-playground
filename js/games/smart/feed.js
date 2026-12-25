/* 동물 먹이 주기 — 배고픈 동물에게 맞는 먹이를 끌어다(또는 톡 눌러) 입에 쏙! (2026-12-25 점토 소풍 식탁으로 화면을 다시 만듦)
   1단계: 동물 1마리, 먹이 3개 / 2단계: 동물 1마리, 먹이 4개 / 3단계: 동물 2마리, 먹이 5개(둘 다 먹여야 끝)
   2단계 판 셋 중 하나는 '두 개 먹이기': 좋아하는 것이 둘인 동물(강아지 뼈다귀+고기 등) — 하나 먹으면 생각 풍선에 남은 먹이, 말 '하나 더!'
   (예전 1단계 먹이 2개는 틀려도 남은 하나가 정답이라 찍어도 열쇠 별이 나왔음 → 보기 3개 이상으로)
   음성: 동물×먹이 조합 문장은 녹음이 없어서 이미 있는 조각("냠냠!" "당근!" "토끼가" "좋아해요!")으로 이어 말함
   - 끌면 동물이 먹이 쪽으로 몸을 기울이고, 가까우면 입을 벌림 → 세 입에 나눠 먹고 냠냠 씹음
   - 톡 누르기: 배고픈 동물이 하나면 바로 날아감. 둘이면 먹이가 들리고, 줄 동물을 누름. 톡으로 틀린 것은 단계·통계에 안 넣음(끌어서 틀린 것만 셈)
   - 첫 판과 세 판에 한 번은 배부른 장면(끄억 / 풍선처럼 둥실 / 덩실덩실), 콕 누르면 건너뜀
   - 그림: 사자·코끼리·토끼 assets/pizza, 강아지·곰 assets/icecream, 나머지 아홉은 assets/feed(<동물>-wait·open·chew·yum·full).
     먹이는 assets/clay 에 없는 것만 assets/feed/f-*.webp. 굽기: tools/out/newgames4/b2-animalplay/(sdf·foods·heads·pose·cloth.py) */
"use strict";
KP.game({
  id: "feed",
  icon: "🥕",
  name: "동물 먹이 주기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("feed", `
      .fd{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#bfe0ee;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .fd img{display:block;pointer-events:none;-webkit-user-drag:none}
      .fd-bg{position:absolute;left:0;right:0;top:0;background:url(assets/play-clay/seasons/spring.jpg) 50% 46%/cover}
      .fd.tall .fd-bg{background-size:auto 172%;background-position:4% 34%}
      .fd-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,250,235,.12),rgba(255,248,228,.34))}
      .fd-top{position:absolute;left:0;right:0;bottom:0;background:url(assets/feed/cloth.webp) 50% 0/cover;box-shadow:inset 0 5px 0 rgba(255,253,244,.9),inset 0 9px 7px rgba(40,80,90,.2),0 -5px 9px rgba(60,50,20,.2)}
      .fd-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(40,42,40,.44),rgba(40,42,40,.2) 60%,transparent)}
      /* 동물 */
      .fd-ani{position:absolute;pointer-events:none}
      .fd-pop{position:absolute;inset:0;-webkit-clip-path:inset(-80% -80% 0);clip-path:inset(-80% -80% 0)}
      .fd-pop.free{-webkit-clip-path:none;clip-path:none}
      .fd-pop.np:not(.free){-webkit-clip-path:inset(-80% -80% 5.6%);clip-path:inset(-80% -80% 5.6%)}
      .fd-lean{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .16s ease-out}
      .fd-lean.in{animation:fdIn .46s cubic-bezier(.25,1.45,.5,1) backwards}
      @keyframes fdIn{from{transform:translateY(104%)}}
      .fd-body{position:absolute;inset:0;transform-origin:50% 100%;animation:fdBreath 3.4s ease-in-out infinite}
      @keyframes fdBreath{50%{transform:scale(.993,1.018)}}
      .fd-ani.fly .fd-body{animation:fdHover 1.9s ease-in-out infinite}
      @keyframes fdHover{50%{transform:translateY(-6%) rotate(-2deg)}}
      .fd-body img,.fd-body svg{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .fd-body img.on,.fd-body.blink svg{opacity:1}
      .fd-hit{position:absolute;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .fd-hit.dropHover{outline:none;background:none;box-shadow:none}
      .fd-name{position:absolute;z-index:2;transform:translateX(-50%);background:#fff7e3;color:#5b3a24;border-radius:14px;padding:3px 14px 2px;line-height:1.25;white-space:nowrap;pointer-events:none;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(40,50,40,.22),inset 0 2px 0 #fff}
      /* 생각 풍선: 크림색 점토 */
      .fd-think{position:absolute;z-index:3;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0,#fffaf0 45%,#f4e6cb 100%);box-shadow:0 5px 0 #e3cda6,0 9px 9px rgba(60,50,30,.22);display:flex;align-items:center;justify-content:center;color:#a86a3a;line-height:1;transition:opacity .2s,transform .2s}
      .fd-think::before,.fd-think::after{content:"";position:absolute;border-radius:50%;background:#fff6e4;box-shadow:0 3px 0 #e3cda6}
      .fd-think::before{width:24%;height:24%;left:-9%;bottom:-3%}
      .fd-think::after{width:14%;height:14%;left:-20%;bottom:-13%}
      .fd-think img{width:78%;height:78%;object-fit:contain}
      .fd-think.fdSil img{filter:brightness(0);opacity:.62}
      .fd-think.off{opacity:0;transform:scale(.3)}
      /* 먹이 */
      .fd-dish{position:absolute;pointer-events:none}
      .fd-dish img{position:relative;width:100%}
      .fd-dish .fd-sh{left:4%;right:-7%;bottom:-14%;height:62%}
      .fd-food{position:absolute;border-radius:32%;z-index:4;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .fd-food.dragging{z-index:40}
      .fd-food .im{position:absolute;inset:0;transform-origin:50% 88%}
      .fd-food .im img{width:100%;height:100%;object-fit:contain}
      .fd-food:active .im{transform:scale(1.05,.92)}
      .fd-food.dragging .im{transform:none}
      .fd-food.sel .im{animation:fdSel .7s ease-in-out infinite}
      @keyframes fdSel{0%,100%{transform:translateY(-16%) rotate(-4deg)}50%{transform:translateY(-24%) rotate(4deg)}}
      .fd-food.sel::before{content:"";position:absolute;left:-14%;right:-14%;bottom:-12%;height:58%;border-radius:50%;box-shadow:0 0 0 6px #ffcb2e,0 0 0 10px rgba(255,255,255,.7)}
      .fd-food.eaten{pointer-events:none}
      .fd-fx{position:absolute;left:0;top:0;z-index:45;pointer-events:none}
      .fd-crumb{border-radius:46% 54% 50% 50%;box-shadow:inset -2px -3px 3px rgba(60,20,0,.28),inset 2px 2px 2px rgba(255,255,255,.35)}
      .fd-puff{border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff,#f3efe2 60%,rgba(230,222,200,.75))}
    `);
    const stage = U.el("div", "fd"), bg = U.el("div", "fd-bg"), top = U.el("div", "fd-top");
    stage.append(bg, top);
    ctx.body.appendChild(stage);
    Object.assign(ctx, { stage, bgEl: bg, topEl: top, A: [], F: [] });
    // 2단계 '두 개 먹이기': 동물 이름 → [둘째 먹이 그림, 이름] (이름은 자연 음성 조각이 있는 것만)
    ctx.MORE = { 원숭이: ["🥜", "땅콩"], 강아지: ["🥩", "고기"], 판다: ["🍃", "나뭇잎"], 다람쥐: ["🥜", "땅콩"], 꿀벌: ["🍯", "꿀"], 닭: ["🌾", "풀"], 사자: ["🦴", "뼈다귀"] }; // (코알라는 대나무를 먹지 않아 뺌)
    // 그 동물이 실제로 먹는 것 전부 — 정답이 아닌 것은 보기에서 뺌
    // (예전엔 닭에게 나뭇잎, 고양이에게 고기를 줘도 "안 먹어요"라고 했음: 3단계 판의 83%에 이런 보기가 있었음)
    ctx.EATS = {
      토끼: "🥕🌾🍃🌼🥬🍌🎋", 원숭이: "🍌🥜🌽🍃🥕🌰🌼", 강아지: "🦴🥩🧀🐟🥕🍌🥜🌽", 고양이: "🐟🥩🧀", 판다: "🎋🍃🌾🥕🍌", 다람쥐: "🌰🥜🌽🥕🌼🍃", 소: "🌾🌽🍃🥕🥬🌼🎋",
      꿀벌: "🌼🍯", 곰: "🍯🐟🥩🌰🌽🍌🥕🥜🌾🍃🌼", 쥐: "🧀🌽🌰🥜🌾🥕🍌🌼🍃", 코끼리: "🥜🍌🌾🍃🎋🥕🌽🌼", 닭: "🌽🌾🥜🍃🥕🌼", 사자: "🥩🦴🐟", 코알라: "🍃",
    };
    // 먹이 그림 (모두 점토): 공용 소품 또는 이 놀이 그림
    const C = "assets/clay/", D = "assets/feed/f-";
    ctx.PIC = { "🥕": C + "carrot", "🍌": C + "banana", "🐟": C + "fish", "🌽": C + "ear-of-corn", "🌼": C + "blossom", "⚽": C + "soccer-ball",
      "🦴": D + "bone", "🎋": D + "bamboo", "🌰": D + "nut", "🌾": D + "grass", "🍯": D + "honey", "🧀": D + "cheese", "🥜": D + "peanut", "🥩": D + "meat", "🍃": D + "leaf", "🧦": D + "sock", "👟": D + "shoe", "🧢": D + "cap" };
    ctx.pic = (em) => '<img src="' + ctx.PIC[em] + '.webp" alt="" draggable="false">';
    // 부스러기 색
    ctx.CRUMB = { "🥕": "#f0822c", "🍌": "#f7d34a", "🐟": "#4f93cf", "🌽": "#f7c838", "🌼": "#f8c62e", "🦴": "#f6e8cc", "🎋": "#8cc04a", "🌰": "#8a4a26", "🌾": "#7fb23c", "🍯": "#f9b521", "🧀": "#f7c640", "🥜": "#d3a05c", "🥩": "#d9483a", "🍃": "#6fae3e" };
    /* 동물: f 그림, a 가로/세로, k 키 비율, mouth 입, lid 눈꺼풀 색, line 감은 눈 줄, eyes [x,y,가로 반지름,세로 반지름] — 그림 안 비율. fly = 식탁 위에 떠 있음 */
    const e2 = (list, a) => list.map(([x, y, r]) => [x, y, r, r * a]);
    ctx.WHO = {
      곰: { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], lid: "#b3734f", eyes: e2([[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]], 418 / 480) },
      강아지: { f: "icecream/dog", k: 0.87, a: 480 / 401, mouth: [0.52, 0.53], lid: "#f0ab5e", eyes: e2([[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]], 480 / 401) },
      사자: { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], lid: "#f0b843", eyes: e2([[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]], 433 / 480) },
      코끼리: { f: "pizza/elephant", k: 0.87, a: 480 / 372, mouth: [0.55, 0.57], lid: "#84b0c5", eyes: e2([[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]], 480 / 372) },
      토끼: { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], lid: "#f5d2ae", eyes: e2([[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]], 480 / 475) },
      고양이: { f: "feed/cat", k: 0.98, a: 350 / 432, mouth: [0.52, 0.607], lid: "#f3ab32", eyes: [[0.322, 0.431, 0.074, 0.06], [0.715, 0.432, 0.071, 0.06]] },
      판다: { f: "feed/panda", k: 0.98, a: 355 / 423, mouth: [0.526, 0.603], lid: "#2f2e31", line: "#f3e3cb", eyes: [[0.316, 0.418, 0.071, 0.059], [0.736, 0.418, 0.071, 0.059]] },
      원숭이: { f: "feed/monkey", k: 0.98, a: 415 / 403, mouth: [0.509, 0.583], lid: "#eeb06c", eyes: [[0.374, 0.448, 0.048, 0.053], [0.649, 0.448, 0.048, 0.053]] },
      코알라: { f: "feed/koala", k: 0.95, a: 435 / 387, mouth: [0.503, 0.638], lid: "#9a9395", eyes: [[0.348, 0.411, 0.048, 0.058], [0.657, 0.407, 0.048, 0.058]] },
      소: { f: "feed/cow", k: 1, a: 404 / 439, mouth: [0.517, 0.664], lid: "#ece2d2", eyes: [[0.367, 0.381, 0.054, 0.058], [0.672, 0.381, 0.054, 0.058]] },
      쥐: { f: "feed/mouse", k: 0.94, a: 401 / 435, mouth: [0.5, 0.633], lid: "#a7a5b0", eyes: [[0.35, 0.441, 0.056, 0.058], [0.652, 0.441, 0.056, 0.058]] },
      다람쥐: { f: "feed/squirrel", k: 0.98, a: 421 / 418, mouth: [0.394, 0.568], lid: "#b0602b", eyes: [[0.242, 0.374, 0.064, 0.074], [0.543, 0.374, 0.064, 0.074]] },
      닭: { f: "feed/chicken", k: 1, a: 412 / 471, mouth: [0.505, 0.639], lid: "#ece4d6", eyes: [[0.328, 0.461, 0.066, 0.066], [0.689, 0.461, 0.063, 0.066]] },
      꿀벌: { f: "feed/bee", k: 0.74, a: 432 / 389, mouth: [0.16, 0.73], lid: "#f3bb1c", fly: 1, eyes: [[0.088, 0.586, 0.03, 0.046], [0.252, 0.617, 0.035, 0.049]] },
    };
    this.stageKit(ctx);
    // 먹이가 아닌 엉뚱한 것 (웃음 + 보기 채우기): FEED 와 같은 모양
    ctx.SILLY = [["", "", "⚽", "공"], ["", "", "🧦", "양말"], ["", "", "👟", "신발"], ["", "", "🧢", "모자"]];
    // [동물, 이름, 먹이, 먹이 이름]
    ctx.FEED = [
      ["🐰", "토끼", "🥕", "당근"], ["🐵", "원숭이", "🍌", "바나나"], ["🐶", "강아지", "🦴", "뼈다귀"],
      ["🐱", "고양이", "🐟", "생선"], ["🐼", "판다", "🎋", "대나무"], ["🐿️", "다람쥐", "🌰", "밤"],
      ["🐮", "소", "🌾", "풀"], ["🐝", "꿀벌", "🌼", "꽃"], ["🐻", "곰", "🍯", "꿀"], ["🐭", "쥐", "🧀", "치즈"],
      ["🐘", "코끼리", "🥜", "땅콩"], ["🐔", "닭", "🌽", "옥수수"], ["🦁", "사자", "🥩", "고기"], ["🐨", "코알라", "🍃", "나뭇잎"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.gagN = KP.u.rand(3);
    this.blink(ctx);
    this.next(ctx);
  },
  stop(ctx) {
    ctx.turn = (ctx.turn || 0) + 1;
  },
  /* ---------- 화면 도구: 자리·표정·움직임 ---------- */
  stageKit(ctx) {
    const U = KP.u,
      { stage } = ctx;
    const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    ctx.layout = () => {
      const W = stage.clientWidth, H = stage.clientHeight, n = ctx.A.length, m = ctx.F.length;
      if (!W || !H) return;
      const tall = W / H < 1.05, low = H < 330;
      stage.classList.toggle("tall", tall);
      const edge = Math.round(H * (tall ? (n === 2 ? 0.4 : 0.42) : low ? 0.56 : 0.53));
      ctx.bgEl.style.height = edge + 8 + "px";
      ctx.topEl.style.top = edge + "px";
      const fs = U.clamp(Math.min(W, H * 1.5) * 0.03, 15, 26);
      // 동물: 앞발이 식탁에 살짝 올라옴
      const colW = Math.min(W / n, H * 0.95), sit = edge * 0.06;
      const ah = Math.min(edge * 0.95, (colW * (n === 1 ? 0.62 : tall ? 0.95 : 0.72)) / 1.05);
      ctx.ah = ah;
      ctx.A.forEach((a, i) => {
        const w = a.w, h = ah * w.k, cx = n === 1 ? W / 2 - (tall ? W * 0.06 : 0) : W / 2 + (i - 0.5) * colW * (tall ? 1 : 0.98) - (tall ? 6 : 0), y = edge + sit - h - (w.fly ? ah * 0.12 : 0);
        a.cx = cx;
        a.h = h;
        place(a.el, cx - (h * w.a) / 2, y, h * w.a, h);
        place(a.hit, cx - (h * w.a) / 2, y, h * w.a, h);
        place(a.sh, cx - h * w.a * (w.fly ? 0.3 : 0.44), edge + sit - h * (w.fly ? 0.03 : 0.065), h * w.a * (w.fly ? 0.66 : 0.95), h * 0.12);
        Object.assign(a.name.style, { left: cx + "px", top: edge + sit + (low ? 1 : fs * 0.35) + "px", fontSize: fs + "px" });
        const t = ah * (n === 1 ? 0.42 : 0.36), tx = Math.min(cx + (h * w.a) / 2 - t * (n === 1 ? 0.02 : tall ? 0.42 : 0.2), n === 2 && !i && tall ? W / 2 - t * 0.9 : W - t - 6);
        if (tall && n === 2) place(a.think, cx - t * 0.1, Math.max(6, edge + sit - ah * 1.0 - t * 1.02), t, t); // 폰 세로 두 마리: 머리 위
        else place(a.think, tx, Math.max(6, edge + sit - ah * 1.0), t, t);
        a.think.style.fontSize = t * 0.62 + "px";
      });
      // 먹이 접시: 세로 화면은 두세 개씩 줄, 가로 화면은 한 줄
      const y0 = edge + sit + fs * (low ? 1.5 : 2.1), rows = tall ? (m <= 3 ? [2, 1] : m === 4 ? [2, 2] : [3, 2]) : [m];
      const most = Math.max(...rows), rh = (H - y0 - 6) / rows.length;
      const fz = Math.min((rh * 0.86) / 1.12, (Math.min(W, H * 2.3) / most) * 0.7, 210);
      let k = 0;
      rows.forEach((c, r) => {
        const cw = Math.min(W / most, fz * 1.75);
        for (let j = 0; j < c && k < m; j++, k++) {
          const f = ctx.F[k], cx = W / 2 + (j - (c - 1) / 2) * cw, by = y0 + rh * r + rh * 0.5 + fz * 0.56, dw = fz * 1.26;
          place(f.dish, cx - dw / 2, by - dw * 0.45, dw, dw * 0.57);
          place(f.el, cx - fz / 2, by - fz * 1.13, fz, fz);
        }
      });
    };
    if (window.ResizeObserver) new ResizeObserver(ctx.layout).observe(stage);
    else window.addEventListener("resize", ctx.layout);
    ctx.pose = (a, p) => {
      U.$$("img", a.body).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      a.body.classList.remove("blink");
      a.popEl.classList.toggle("np", !a.w.f.startsWith("feed/") && (p === "yum" || p === "full")); // 앞발을 식탁에서 뗀 그림은 식탁 뒤로
      a.pose = p;
    };
    ctx.spot = (el, fx = 0.5, fy = 0.5) => {
      const r = el.getBoundingClientRect(), o = stage.getBoundingClientRect();
      return [r.left - o.left + r.width * fx, r.top - o.top + r.height * fy];
    };
    // 입 자리: 움직이는 중에도 흔들리지 않게 놓인 자리(el)로 셈
    ctx.mouthOf = (a) => ctx.spot(a.el, a.w.mouth[0], a.w.mouth[1]);
    ctx.fx = (el, size, frames, opt) => {
      el.classList.add("fd-fx");
      Object.assign(el.style, { width: size + "px", height: size + "px", marginLeft: -size / 2 + "px", marginTop: -size / 2 + "px" });
      stage.appendChild(el);
      const end = () => el.remove();
      if (el.animate) el.animate(frames, Object.assign({ duration: 600, fill: "forwards" }, opt)).onfinish = end;
      else end();
    };
    ctx.at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    /** 손가락(먹이)이 있는 쪽으로 몸을 기울이고, 가까우면 입을 벌림. x == null → 제자리 */
    ctx.look = (x, y) => {
      for (const a of ctx.A) {
        if (a.full || a.eating) continue;
        if (x == null) {
          a.lean.style.transform = "";
          ctx.pose(a, "wait");
          continue;
        }
        const [mx, my] = ctx.mouthOf(a), d = Math.hypot(x - mx, y - my), t = U.clamp((x - mx) / (ctx.ah * 1.4), -1, 1), near = d < ctx.ah * 1.05;
        a.lean.style.transform = `translateX(${t * 5}%) rotate(${t * 7}deg) scale(${near ? "1.05,1.04" : "1.01,.985"})`;
        const p = near ? "open" : "wait";
        if (a.pose !== p) ctx.pose(a, p);
      }
    };
    // 배부른 장면은 콕 누르면 건너뜀
    stage.addEventListener("pointerdown", () => ctx.skip && ctx.skip());
  },
  blink(ctx) {
    ctx.after(KP.u.randf(2600, 5200), () => {
      const a = ctx.A.length && KP.u.pick(ctx.A);
      if (a && a.pose === "wait") {
        a.body.classList.add("blink");
        ctx.after(140, () => a.body.classList.remove("blink"));
      }
      this.blink(ctx);
    });
  },
  makeAnimal(ctx, name) {
    const U = KP.u, w = ctx.WHO[name], vh = 100 / w.a;
    const el = U.el("div", "fd-ani" + (w.fly ? " fly" : ""), '<div class="fd-pop"><div class="fd-lean in"><div class="fd-body"></div></div></div>');
    const a = { name0: name, w, el, popEl: el.firstChild, lean: el.querySelector(".fd-lean"), body: el.querySelector(".fd-body"), sh: U.el("div", "fd-sh"), hit: U.el("div", "fd-hit"), name: U.el("div", "fd-name", name), think: U.el("div", "fd-think", "?"), need: 1, seq: 0 };
    a.hit.dataset.drop = name;
    a.imgs = ["wait", "open", "chew", "yum", "full"].map((p) => {
      const im = U.el("img");
      im.src = "assets/" + w.f + "-" + p + ".webp";
      im.alt = "";
      im.dataset.p = p;
      a.body.appendChild(im);
      return im;
    });
    a.body.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 100 ' + vh + '">' + w.eyes.map(([x, y, rx, ry]) => {
      const X = x * 100, Y = y * vh, q = rx * 100, h = ry * vh;
      return '<ellipse cx="' + X + '" cy="' + Y + '" rx="' + q * 1.12 + '" ry="' + h * 1.18 + '" fill="' + w.lid + '"/><path d="M' + (X - q * 0.9) + " " + (Y + h * 0.1) + " Q" + X + " " + (Y + h * 1.1) + " " + (X + q * 0.9) + " " + (Y + h * 0.1) + '" fill="none" stroke="' + (w.line || "#4a2c20") + '" stroke-width="' + q * 0.24 + '" stroke-linecap="round"/>';
    }).join("") + "</svg>");
    ctx.pose(a, "wait");
    return a;
  },
  async next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const turn = (ctx.turn = (ctx.turn || 0) + 1);
    const nAni = lv === 3 ? 2 : 1;
    const nFood = [3, 4, 5][lv - 1];
    // 2단계: 판 셋 중 하나는 한 동물에게 좋아하는 것 두 개
    if (lv === 2) ctx.l2 = (ctx.l2 || 0) + 1;
    const two = lv === 2 && ctx.l2 % 3 === 0;
    let pool = ctx.FEED.filter((f) => f !== ctx.last && (!two || ctx.MORE[f[1]]));
    // 3단계: 한 동물의 정답이 다른 동물도 먹는 것이면 다시 고름 (곰·고양이와 생선처럼 답이 둘이 되지 않게)
    const eats = (a, em) => ctx.EATS[a[1]].includes(em);
    let ani;
    do ani = U.sample(pool, nAni);
    while (nAni === 2 && (eats(ani[0], ani[1][2]) || eats(ani[1], ani[0][2])));
    ctx.last = ani[0];
    // 두 번째 먹이: [동물 그림, 동물 이름, 먹이 그림, 먹이 이름] 모양으로 만들어 같은 길로 끌기
    const extra = two ? [ani[0][0], ani[0][1], ctx.MORE[ani[0][1]][0], ctx.MORE[ani[0][1]][1]] : null;
    // 보기 먹이: 이번 동물들이 (함께) 먹는 것은 빼기 → 헷갈리는 정답 없음
    const ok = (f) => !ani.some((a) => eats(a, f[2])) && (!extra || f[2] !== extra[2]);
    const nD = nFood - nAni - (extra ? 1 : 0);
    // 판 셋 중 하나쯤은 엉뚱한 것(양말·공)도 하나 섞임. 진짜 먹이가 모자랄 때도 채움
    const wild = U.sample(ctx.FEED.filter((f) => !ani.includes(f) && ok(f)), U.rand(3) === 0 ? nD - 1 : nD);
    const distract = wild.concat(U.sample(ctx.SILLY, nD - wild.length));
    const foods = U.shuffle([...ani, ...(extra ? [extra] : []), ...distract]);
    // 그림을 미리 풀어 두고 차림 (여는 순간 멈칫하지 않게)
    const A = ani.map((a) => self.makeAnimal(ctx, a[1]));
    const F = foods.map((f) => {
      const el = U.el("div", "fd-food", '<div class="im">' + ctx.pic(f[2]) + "</div>");
      return { f, el, im: el.firstChild, dish: U.el("div", "fd-dish", '<div class="fd-sh"></div><img src="assets/play-clay/table/dish.webp" alt="" draggable="false">') };
    });
    const imgs = A.flatMap((a) => a.imgs).concat(F.map((o) => o.im.querySelector("img")));
    await Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => 0))), new Promise((r) => setTimeout(r, 2500))]);
    if (turn !== ctx.turn || !ctx._active) return;
    U.$$(".fd-ani,.fd-sh,.fd-hit,.fd-name,.fd-think,.fd-dish,.fd-food,.fd-fx", ctx.stage).forEach((e) => e.remove());
    ctx.A = A;
    ctx.F = F;
    A.forEach((a) => ctx.stage.append(a.sh, a.el, a.hit, a.name, a.think));
    F.forEach((o) => ctx.stage.append(o.dish, o.el));
    ctx.layout();
    F.forEach((o, i) => [o.el, o.dish].forEach((e) => e.animate && e.animate([{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.08,.93)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 340, delay: 160 + i * 70, fill: "backwards", easing: "ease-out" })));
    const who = ani.map((a, i) => (i < ani.length - 1 ? U.josa(a[1], "이랑/랑") : a[1])).join(" "); // 곰이랑 토끼
    const ask = nAni === 1 && !extra ? U.josa(ani[0][1], "이/가") + " 배고파요! 맛있는 걸 끌어서 입에 쏙 넣어 줘요!" : nAni === 1 ? U.josa(ani[0][1], "이/가") + " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!" : U.josa(who, "이/가") + " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!";
    // 음성: "곰이랑" 녹음이 없어 "곰 하고 토끼가"(이미 있는 조각)로
    const tail = nAni === 1 && !extra ? " 배고파요! 맛있는 걸 끌어서 입에 쏙 넣어 줘요!" : " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!"; // 두 개 먹이기 판은 '하나씩'
    const askV = nAni === 1 ? [ask, ani[0][1] + "!" + tail] : [ask, ani[0][1] + " 하고 " + U.josa(ani[1][1], "이/가") + tail, ani[0][1] + " 하고 " + ani[1][1] + "!" + tail];
    ctx.say("🍽️ " + ask, self.nat(...askV));
    KP.audio.tone(160, { to: 90, dur: 0.35, type: "triangle", vol: 0.18, when: 0.2 });
    let left = nAni + (extra ? 1 : 0),
      flying = false, // 톡 눌러 날아가는 중
      sel = null, // 3단계: 들고 있는 먹이
      tapNo = 0; // 톡 눌러 틀린 횟수
    if (extra) A[0].need = 2;
    const pickUp = (o) => {
      if (sel) sel.el.classList.remove("sel");
      sel = o;
      if (o) o.el.classList.add("sel");
      A.forEach((a) => !a.full && !a.eating && ctx.pose(a, o ? "open" : "wait"));
    };
    const isFood = (a, o) => o.f[1] === a.name0;
    const gone = () => turn !== ctx.turn || !ctx._active;
    /** 먹이가 (지금 자리에서) 동물 입으로 포물선 */
    const toMouth = (a, o, ms) => {
      const [mx, my] = ctx.mouthOf(a), [x, y] = ctx.spot(o.im), dx = mx - x, dy = my - y, S = Math.min(1, (ctx.ah * 0.42) / o.el.offsetWidth);
      const to = `translate(${dx}px,${dy}px) scale(${S})`;
      o.im.style.transformOrigin = "50% 50%";
      if (o.im.animate) o.im.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${Math.min(dy, 0) * 0.62 - (ms > 200 ? ctx.ah * 0.16 : 0)}px) scale(${(1 + S) / 2 + 0.06}) rotate(${ms > 200 ? 14 : 0}deg)`, offset: 0.5 }, { transform: to }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
      return { to, dx, dy, S };
    };
    const fed = (a, o, ms) => {
      o.drag.lock();
      o.el.dataset.done = "1";
      o.el.classList.add("eaten");
      o.el.style.zIndex = 41;
      a.need--;
      left--;
      const last = left === 0;
      const p = self.eat(ctx, a, o, toMouth(a, o, ms), ms, a.need > 0);
      if (last) done(p, a);
      else hint();
    };
    /** tap: 톡 눌러서 틀린 것 — 예전에는 톡이 아무 일도 안 했으므로 단계·힘든 판·통계의 틀림에는 넣지 않음(noLevel: 도움은 빨리, 열쇠 별만 없음). 끌어서 틀린 것은 예전 그대로 */
    const no = (a, o, tap) => {
      const { f } = o;
      self.meh(ctx, a, ctx.SILLY.includes(f));
      self.clue(ctx, a, F.find((x) => isFood(a, x) && !x.el.dataset.done));
      const m = U.josa(a.name0, "은/는") + " " + U.josa(f[3], "을/를") + " 안 먹어요. 다른 걸 찾아봐요!";
      ctx.miss(null, self.nat(m, f[3] + "! " + U.josa(a.name0, "은/는") + " 이건 안 먹어요. 다른 걸 찾아봐요!", f[3] + "! 이건 안 먹어요. 다른 걸 찾아봐요!"), tap ? { noLevel: true } : undefined);
    };
    /** 톡 눌러서 주기: 입까지 날아가고, 안 먹는 것이면 톡 뱉어 접시로 돌아옴 */
    const throwTo = async (a, o) => {
      pickUp(null);
      ctx.pose(a, "open");
      KP.audio.sfx("whoosh");
      if (isFood(a, o)) {
        flying = true;
        fed(a, o, 380);
        await ctx.wait(400);
        flying = false;
        return;
      }
      flying = true;
      o.el.style.zIndex = 41;
      const { to } = toMouth(a, o, 340);
      await ctx.wait(350);
      if (gone()) return;
      tapNo++;
      no(a, o, true);
      if (o.im.animate) {
        o.im.getAnimations().forEach((x) => x.cancel());
        const [x, y] = [0, -ctx.ah * 0.3];
        o.im.animate([{ transform: to }, { transform: `translate(${x}px,${y}px) scale(1.05) rotate(200deg)`, offset: 0.55 }, { transform: "rotate(360deg)", offset: 0.82 }, { transform: "rotate(360deg) scale(1.1,.86)", offset: 0.9 }, { transform: "rotate(360deg)" }], { duration: 480, easing: "ease-in-out" });
      }
      await ctx.wait(480);
      o.el.style.zIndex = "";
      o.im.style.transformOrigin = "";
      flying = false;
    };
    F.forEach((o) => {
      const { f, el } = o;
      if (ani.includes(f) || f === extra) el.dataset.go = f[1];
      let sx = 0, sy = 0, down = false, far = false;
      o.drag = KP.drag(el, {
        targets: () => A.filter((a) => !a.full).map((a) => a.hit),
        accept: (t) => t.dataset.drop === f[1],
        pad: 20,
        snap: false,
        onMove: (x, y) => {
          if (Math.hypot(x - sx, y - sy) < 14 && !far) return;
          if (!far && sel) pickUp(null);
          far = true;
          const r = ctx.stage.getBoundingClientRect();
          ctx.look(x - r.left, y - r.top);
        },
        onReject: (t) => {
          if (!far) return; // 톡 누른 것은 아래 pointerup 이 처리
          no(A.find((a) => a.hit === t), o);
        },
        onDrop: (t) => {
          if (!t || !far) return;
          el.style.transition = "";
          el.style.transform = el.style.transform.replace(/ ?scale\([^)]*\)/, "");
          A.forEach((a) => (a.lean.style.transform = ""));
          fed(A.find((a) => a.hit === t), o, 130);
        },
      });
      el.addEventListener("pointerdown", (e) => {
        if (down) return;
        down = e.pointerId;
        far = false;
        sx = e.clientX;
        sy = e.clientY;
      });
      const up = (e) => {
        if (e.pointerId !== down) return;
        down = false;
        if (far) return ctx.look(null);
        if (e.type === "pointercancel" || flying || el.dataset.done || gone()) return;
        const hungry = A.filter((a) => !a.full);
        if (hungry.length === 1) throwTo(hungry[0], o);
        else if (hungry.length > 1) {
          // 두 마리: 먹이를 들고 누구에게 줄지 기다림
          pickUp(sel === o ? null : o);
          if (sel) KP.voice.say(f[3] + "!");
        }
      };
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
    A.forEach((a) =>
      ctx.tap(a.hit, () => {
        if (flying || a.full || gone()) return;
        if (sel) return throwTo(a, sel);
        // 먹이 없이 누르면: 입을 아 벌리고 생각 풍선이 콩
        if (a.eating) return;
        KP.audio.sfx("boing");
        ctx.pose(a, "open");
        U.replay(a.think, "pop");
        const s = a.seq;
        ctx.after(450, () => a.seq === s && !a.full && ctx.pose(a, sel ? "open" : "wait"));
      })
    );
    const hint = () => ctx.hint(() => (F.find((o) => o.el.dataset.go && !o.el.dataset.done) || {}).el, "먹이를 끌어서 동물 입에 쏙 넣어 줘요!", { answer: true });
    ctx.foodEls = F.map((o) => o.el); // 점검용
    hint();
    const done = async (eaten, a) => {
      ctx.hint(null);
      ctx.score.add();
      ctx.round++;
      await eaten;
      for (let i = 0; i < 25 && !gone() && KP.voice.busy(); i++) await ctx.wait(80); // 소리 파일을 처음 받을 때는 말이 늦게 시작함
      if (gone()) return;
      if (ctx.round % 3 === 1) await self.gag(ctx, a);
      if (gone()) return;
      const big = ctx.round % 5 === 0;
      // 톡으로 두 번 넘게 틀린(이것저것 눌러 본) 판은 단계를 올리지도 내리지도 않음 — 끌어서 틀린 판과 같은 기준(2번)으로 '연속 성공'에서만 뺌
      const okk = await ctx.win({ big, msg: big ? "{부름} 먹이 주기 대장!" : "배불러요! 고마워요!", noLevel: tapNo >= 2 });
      if (okk) self.next(ctx);
    };
  },
  /** 같은 뜻 문장들 중 자연 음성(이미 녹음된 조각)으로 말할 수 있는 첫 문장, 없으면 첫 문장(기기 목소리) */
  nat(...list) {
    const N = KP.voice._natUrls;
    return (N && list.find((t) => N(t))) || list[0];
  },
  /** 틀렸을 때 도움: 생각 풍선의 "?"가 첫 번엔 먹이 그림자, 두 번째엔 먹이 그림으로 (글·말 없이도 알 수 있게) */
  clue(ctx, a, o) {
    if (!o) return;
    a.no = (a.no || 0) + 1;
    a.think.classList.toggle("fdSil", a.no < 2);
    a.think.innerHTML = ctx.pic(o.f[2]);
    KP.u.replay(a.think, "pop");
  },
  /** 안 먹는 것: 시큰둥한 얼굴로 도리도리 */
  meh(ctx, a, silly) {
    const s = ++a.seq;
    a.eating = true;
    a.lean.style.transform = "";
    ctx.pose(a, "full");
    if (silly) KP.audio.sfx("boing");
    if (a.lean.animate) a.lean.animate([0, -7, 7, -7, 6, -3, 0].map((d) => ({ transform: `translateX(${d * 0.7}%) rotate(${d}deg)` })), { duration: 760, easing: "ease-in-out" });
    ctx.after(1000, () => {
      if (a.seq !== s) return;
      a.eating = false;
      ctx.pose(a, "wait");
    });
  },
  /** 먹이가 입에 닿은 뒤 세 입에 나눠 먹고 씹기. 다 씹고 말도 끝나면 resolve */
  async eat(ctx, a, o, m, ms, more) {
    const U = KP.u, Au = KP.audio, { f } = o, seq = ++a.seq, now = () => a.seq === seq && ctx._active;
    a.no = 0;
    a.eating = true;
    if (!more) a.full = true;
    a.think.classList.remove("fdSil");
    if (!more) a.think.classList.add("off");
    else {
      // 아직 하나 더: 생각 풍선이 남은 먹이 그림으로 (두 개 먹이기 판)
      const m2 = ctx.MORE[f[1]], main = ctx.FEED.find((x) => x[1] === f[1]);
      a.think.innerHTML = ctx.pic(f[2] === main[2] ? m2[0] : main[2]);
      U.replay(a.think, "pop");
    }
    ctx.pose(a, "open");
    await ctx.wait(ms);
    if (!ctx._active) return;
    const t = "냠냠! " + U.josa(f[1], "은/는") + " " + U.josa(f[3], "을/를") + " 좋아해요!";
    const said = KP.voice.say(this.nat(t, "냠냠! " + f[3] + "! " + U.josa(f[1], "이/가") + " 좋아해요!", "냠냠! " + f[3] + "! " + f[1] + "! 좋아해요!"));
    // 말이 끝나면 "하나 더!" — 그새 두 번째 먹이까지 먹였으면(full) 말하지 않음(뒤 '냠냠' 말을 끊고 틀린 말이 나왔음)
    if (more) Promise.resolve(said).then(() => ctx._active && a.el.isConnected && !a.full && KP.voice.say("하나 더!"));
    const bite = (k) => a.body.animate && a.body.animate([{ transform: "none" }, { transform: `scale(${1 + 0.08 * k},${1 - 0.09 * k})` }, { transform: `scale(${1 - 0.02 * k},${1 + 0.03 * k})` }, { transform: "none" }], { duration: 210 });
    const sizes = [0.7, 0.4, 0];
    for (let i = 0; i < 3; i++) {
      Au.noise({ bp: 700 + i * 90, q: 1.5, dur: 0.09, vol: 0.22 });
      const z = m.S * sizes[i], to = `translate(${m.dx}px,${m.dy + ctx.ah * 0.02 * i}px) scale(${z}) rotate(${i * 9}deg)`;
      if (o.im.animate) o.im.animate([{ transform: to }], { duration: 70, fill: "forwards" });
      if (i === 2) o.el.style.visibility = "hidden";
      this.crumbs(ctx, a, f, 4);
      if (now()) {
        ctx.pose(a, "chew");
        bite(1);
      }
      await ctx.wait(130);
      if (i < 2 && now()) ctx.pose(a, "open");
      await ctx.wait(i < 2 ? 90 : 60);
      if (!ctx._active) return;
    }
    // 우물우물
    for (let i = 0; i < 3 && now(); i++) {
      bite(0.7);
      Au.noise({ bp: 520, q: 1.6, dur: 0.07, vol: 0.12 });
      if (i === 1) this.crumbs(ctx, a, f, 2);
      await ctx.wait(230);
    }
    if (now()) {
      ctx.pose(a, "yum");
      Au.sfx("good");
      this.hearts(ctx, a);
      if (more)
        ctx.after(700, () => {
          if (!now()) return;
          a.eating = false;
          ctx.pose(a, "wait");
        });
    }
    // 말을 끝까지 듣고 다음으로
    await Promise.all([said, ctx.wait(500)]);
  },
  crumbs(ctx, a, f, n) {
    const U = KP.u, [x, y] = ctx.mouthOf(a), h = ctx.ah;
    for (let i = 0; i < n; i++) {
      const c = U.el("i", "fd-crumb"), dx = U.randf(-0.34, 0.34) * h, z = U.randf(0.035, 0.075) * h, r = U.randf(-200, 200), up = U.randf(0.06, 0.18) * h;
      c.style.background = ctx.CRUMB[f[2]] || "#e0b070";
      ctx.fx(c, z, [{ transform: ctx.at(x, y, 1) }, { transform: ctx.at(x + dx * 0.55, y - up, 1, r * 0.5), offset: 0.35, easing: "ease-in" }, { transform: ctx.at(x + dx, y + h * 0.42, 1, r), opacity: 1, offset: 0.85 }, { transform: ctx.at(x + dx * 1.05, y + h * 0.42, 0.7, r), opacity: 0 }], { duration: U.randf(480, 700) });
    }
  },
  hearts(ctx, a) {
    const U = KP.u, h = ctx.ah;
    for (let i = 0; i < 4; i++)
      ctx.after(i * 110, () => {
        const [x, y] = ctx.spot(a.el, 0.14 + 0.24 * i, 0.22), im = U.el("img");
        im.src = "assets/icecream/heart.webp";
        im.alt = "";
        ctx.fx(im, h * 0.17, [{ transform: ctx.at(x, y, 0.3), opacity: 1 }, { transform: ctx.at(x + U.randf(-14, 14), y - h * 0.42, 1.1, U.randf(-20, 20)), opacity: 0 }], { duration: 1050, easing: "ease-out" });
      });
  },
  /** 배부른 순간 (첫 판, 그 뒤 세 판에 한 번) — 콕 누르면 건너뜀 */
  async gag(ctx, a) {
    const U = KP.u, Au = KP.audio;
    let over = false, skip;
    const stopP = new Promise((r) => (skip = r));
    ctx.skip = () => {
      over = true;
      skip();
    };
    const wait = (ms) => Promise.race([ctx.wait(ms), stopP]);
    const go = () => !over && ctx._active;
    const anims = [], run = (el, fr, op) => el.animate && anims.push(el.animate(fr, op));
    const rest = ctx.F.filter((o) => !o.el.dataset.done);
    const hop = (up, delay = 0) => rest.forEach((o, i) => run(o.im, [{ transform: "none" }, { transform: `translateY(${-up}%) rotate(${i % 2 ? 9 : -9}deg)`, offset: 0.4 }, { transform: "scale(1.08,.88)", offset: 0.8 }, { transform: "none" }], { duration: 380, delay }));
    const full = a.w.f.startsWith("feed/") ? "chew" : "full";
    const others = ctx.A.filter((x) => x !== a);
    ctx.gagN = (ctx.gagN + 1) % 3;
    const h = ctx.ah;
    if (ctx.gagN === 0) {
      // 끄억! 배가 빵빵해졌다가 트림 → 접시 위 먹이가 깜짝 뜀
      ctx.pose(a, full);
      run(a.lean, [{ transform: "none" }, { transform: "scale(1.14,1.02)" }, { transform: "scale(1.17,.98)" }], { duration: 620, easing: "ease-out", fill: "forwards" });
      Au.tone(150, { to: 330, dur: 0.55, vol: 0.13, type: "sine" });
      await wait(680);
      if (go()) {
        ctx.pose(a, "open");
        KP.voice.say("꺼억!");
        run(a.lean, [{ transform: "scale(1.17,.98)" }, { transform: "scale(.92,1.1)", offset: 0.3 }, { transform: "scale(1.04,.97)", offset: 0.65 }, { transform: "none" }], { duration: 560, fill: "forwards" });
        const [x, y] = ctx.mouthOf(a);
        for (let i = 0; i < 6; i++) {
          const t = U.randf(-0.5, 0.5) + (i % 2 ? 0 : Math.PI);
          ctx.fx(U.el("i", "fd-puff"), h * U.randf(0.12, 0.2), [{ transform: ctx.at(x, y, 0.3), opacity: 0.95 }, { transform: ctx.at(x + Math.cos(t) * h * 0.6, y + Math.sin(t) * h * 0.4 - h * 0.1, 1.5), opacity: 0 }], { duration: 780, delay: i * 35, easing: "ease-out" });
        }
        hop(46, 60);
        others.forEach((o) => ctx.pose(o, "open"));
        await wait(1000);
      }
    } else if (ctx.gagN === 1) {
      // 풍선처럼 빵빵 → 둥실 떠올랐다가 뿌우웅 내려앉음
      a.popEl.classList.add("free");
      ctx.pose(a, full);
      const up = Math.min(h * 0.24, Math.max(0, parseFloat(a.el.style.top)) + h * 0.07);
      run(a.lean, [{ transform: "none" }, { transform: "scale(1.2,1.06)", offset: 0.3 }, { transform: `translateY(${-up}px) scale(1.2,1.06) rotate(-5deg)`, offset: 0.62 }, { transform: `translateY(${-up * 0.85}px) scale(1.2,1.06) rotate(5deg)` }], { duration: 1250, easing: "ease-in-out", fill: "forwards" });
      run(a.sh, [{ transform: "none" }, { transform: "scale(.6)", opacity: 0.4 }], { duration: 1200, fill: "forwards" });
      Au.tone(220, { to: 520, dur: 1.1, vol: 0.1, type: "sine" });
      others.forEach((o) => ctx.pose(o, "open"));
      await wait(1280);
      if (go()) {
        ctx.pose(a, "open");
        Au.tone(420, { to: 120, dur: 0.5, vol: 0.14, type: "triangle" });
        run(a.lean, [{ transform: `translateY(${-up * 0.85}px) scale(1.2,1.06) rotate(5deg)` }, { transform: `translate(-7%,${-up}px) scale(1.05) rotate(-9deg)`, offset: 0.25 }, { transform: `translate(6%,${-up * 0.6}px) rotate(8deg)`, offset: 0.5 }, { transform: "scale(1.16,.8)", offset: 0.74 }, { transform: "scale(.96,1.05)", offset: 0.88 }, { transform: "none" }], { duration: 760, fill: "forwards" });
        run(a.sh, [{ transform: "scale(.6)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 520, fill: "forwards" });
        ctx.after(540, () => go() && (Au.sfx("drop"), hop(38)));
        await wait(860);
      }
    } else {
      // 덩실덩실: 먹이들도 박자에 맞춰 콩콩
      for (const [i, n] of ["C5", "E5", "G5", "E5", "C6"].entries()) {
        if (!go()) break;
        ctx.A.forEach((x) => {
          ctx.pose(x, i % 2 ? "yum" : full === "chew" ? "chew" : "full");
          run(x.lean, [{ transform: "none" }, { transform: `translateX(${i % 2 ? 7 : -7}%) rotate(${i % 2 ? 9 : -9}deg) scale(1.03,.97)`, offset: 0.5 }, { transform: "none" }], { duration: 330, easing: "ease-in-out" });
        });
        Au.note(n, { inst: "marimba", dur: 0.25, vol: 0.24 });
        hop(26);
        await wait(330);
      }
    }
    ctx.skip = null;
    if (!ctx._active) return;
    anims.forEach((x) => x.cancel());
    a.popEl.classList.remove("free");
    ctx.A.forEach((x) => ctx.pose(x, "yum"));
    // "꺼억!" 을 끝까지 (건너뛰면 바로)
    for (let i = 0; i < 10 && !over && KP.voice.busy(); i++) await ctx.wait(80);
  },
});
