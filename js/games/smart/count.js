/* 숫자 세기 — 하나씩 눌러 세고, 알맞은 숫자 고르기
   1단계: 2~4개 / 2단계: 1~5개 / 3단계: 3~10개(보기 4개) — 앞 판과 같은 개수·같은 그림은 피함
   화면(2026-12-25): 점토 탁자(js/games/_shared/clay-table.js) 위 펠트 깔개. 물건마다 작은 접시 — 세면 노란 접시+숫자.
   물건 크기는 개수와 남는 자리에 맞춰 fit() 이 정함(2~4개는 큼직하게, 10개도 안 겹치게). 누르면 물건이 폴짝, 곰이 그쪽으로 기웃
   맞히면 센 물건이 하나씩 곰 앞에 쌓여 곰이 파묻혔다가 "뿅!" (첫 판과 3판에 한 번, 누르면 건너뜀 — 나머지는 하나가 곰 품에 쏙, 0.6초)
   틀리면 고른 카드의 점과 물건을 하나씩 짝지어 남는 것이 흔들림(정답 수는 안 보여 줌)
   3단계 판 둘 중 하나는 '흩어진 그림'(줄 맞춤 대신 여기저기) → 어디까지 셌는지 기억하는 게 진짜 과제 */
"use strict";
KP.game({
  id: "count",
  icon: "🔢",
  name: "숫자 세기",
  cat: "study",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("count", `
      .countItems{margin:calc(var(--hz) + 12px) auto 0;width:calc(100% - 24px)}
      .countItems::before{content:"";position:absolute;inset:0;border:1px solid transparent;border-image:url(assets/play-clay/table/mat.webp) 56 fill/36px stretch;border-radius:26px;box-shadow:5px 8px 12px rgba(60,35,15,.22)}
      .countTile{position:relative;isolation:isolate;background:none;border-radius:30px;padding:calc(var(--ts) * .02) calc(var(--ts) * .14) calc(var(--ts) * .26);line-height:1}
      .countItems .countTile{font-size:var(--ts)}
      .stage.tbOn.cnBig{--hz:26vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.cnBig{--hz:17vh}}
      @media (max-height:500px){.stage.tbOn.cnBig{--hz:22vh}}
      .tbOn .cnFr{transform-origin:50% 95%;transition:left .35s,rotate .16s,translate .16s}
      /* 세기: 납작해졌다가 접시에서 두 번 폴짝 */
      .cnBo .e{animation:cnBo .52s}
      @keyframes cnBo{12%{transform:scale(1.24,.72)}36%{transform:translateY(-32%) scale(.92,1.1)}56%{transform:scale(1.14,.86)}74%{transform:translateY(-11%)}90%{transform:scale(1.05,.95)}}
      .cnNo .e{animation:cnNo .5s}
      @keyframes cnNo{20%{transform:translateX(-9%) rotate(-14deg)}45%{transform:translateX(9%) rotate(14deg)}70%{transform:translateX(-6%) rotate(-9deg)}}
      .tbOn .choice.num.cnPr{font-size:clamp(30px,4.6vw,50px);flex-direction:column;justify-content:center;gap:5px}
      .cnDots{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:calc(var(--dt) * 5 + 14px);--dt:clamp(9px,1.6vw,19px)}
      .cnDots i{width:var(--dt);height:var(--dt);border-radius:50%;background:#d9c7a4}
      .cnDots i.y{background:#f0a91c;transform:scale(1.15)}
      .cnDots i.n{background:#d8432a;animation:cnDn .5s}
      @keyframes cnDn{25%{transform:translateY(-60%)}50%{transform:none}75%{transform:translateY(-40%)}}
      .countTile::before{content:"";position:absolute;z-index:-2;left:-3%;right:-9%;bottom:-3%;height:62%;
        background:url(assets/play-clay/table/dish.webp) 0 0/94% auto no-repeat,radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0)) 100% 100%/96% 88% no-repeat}
      .countTile[data-n]::before{background-image:url(assets/play-clay/table/dish-on.webp),radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0))}
      .countTile.tbSh{--sb:15%}
      .countTile.off::after{opacity:0}
      .countTile .e{display:block}
      .countBadge{position:absolute;top:-2%;right:3%;--bs:clamp(26px,calc(var(--ts) * .32),48px);min-width:var(--bs);height:var(--bs);border-radius:50%;background:#d8432a;color:#fff;font-size:calc(var(--bs) * .66);display:flex;align-items:center;justify-content:center;box-shadow:inset 2px 2px 3px rgba(255,255,255,.35),0 3px 0 #9c2c19;animation:popBig .4s}
      /* 흩어진 판(3단계): 칸 안에서 자리를 잡아 겹치지 않게 (scatter) */
      .countItems.scat{position:relative;display:block;width:100%;max-width:none!important;flex:1;min-height:0}
      .countItems.scat .countTile{position:absolute}
      @media (max-height:500px) and (min-aspect-ratio:1/1){.countItems{margin-top:calc(var(--hz) + 6px)}
        .stage.tbOn .countItems~.qAns .choice{min-width:92px;min-height:88px;font-size:52px}.countItems~.qAns{padding-bottom:10px}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "count", who: "bear" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    ctx.tb.el.classList.add("cnFr");
    ctx.items = U.el("div", "qStage countItems");
    ctx.ans = U.el("div", "qAns");
    ctx.body.append(ctx.items, ctx.ans);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    // 흩어진 판에서 화면을 돌리면 자리를 다시 잡음 (예전 자리 그대로면 화면 밖으로 나감)
    const self = this;
    const again = () => ctx._active && ctx.tiles && (ctx.scatTiles ? self.scatter(ctx, ctx.scatTiles) : self.fit(ctx));
    addEventListener("resize", () => requestAnimationFrame(again));
    // 말풍선이 두 줄이 되면 놀이판 높이만 바뀜 → 줄 맞춘 판은 크기를 다시 맞춤 (흩어진 판은 자리가 뛰지 않게 그대로)
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => ctx._active && ctx.tiles && !ctx.items.classList.contains("scat") && self.fit(ctx))).observe(ctx.stage);
    ctx.THINGS = [
      ["🍎", "사과"], ["🍌", "바나나"], ["🎈", "풍선"], ["🚗", "자동차"], ["🌼", "꽃"], ["🍪", "쿠키"], // 동물은 '개'로 세지 않아 뺌(물고기·병아리·오리·나비 → 풍선·포도·수박·도넛)
      ["🍇", "포도"], ["⚽", "공"], ["🍉", "수박"], ["🍓", "딸기"], ["🍩", "도넛"], ["⭐", "별"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const [lo, hi, nChoice] = lv === 1 ? [2, 4, 3] : lv === 2 ? [1, 5, 3] : [3, 10, 4];
    let answer = lo + U.rand(hi - lo + 1);
    if (answer === ctx.lastA) answer = answer === hi ? lo : answer + 1; // 앞 판과 같은 개수 피하기
    ctx.lastA = answer;
    const thing = U.pick(ctx.THINGS.filter((t) => t !== ctx.lastThing));
    ctx.lastThing = thing;
    const [em, name] = thing;
    if (lv === 3) ctx.l3 = (ctx.l3 || 0) + 1;
    const scat = lv === 3 && ctx.l3 % 2 === 0 && answer >= 4; // 흩어진 그림 판
    let counted = 0,
      busy = false;

    ctx.say(U.josa(name, "이/가") + " 몇 개일까요? 하나씩 눌러서 세어 봐요!");
    ctx.items.innerHTML = "";
    ctx.tb.pose("wait");
    const cls = KP.clayCls([em]); // 점토 그림이 없으면 이 문제는 모두 SVG
    ctx.unpair = null;
    ctx.stage.classList.toggle("cnBig", lv < 3); // 물건이 적은 단계는 곰도 크게
    this.lean(ctx);
    ctx.items.classList.toggle("scat", scat);
    const tiles = [];
    for (let i = 0; i < answer; i++) {
      const t = U.el("button", "item countTile tbSh", KP.E(em, cls));
      t.style.setProperty("--i", i);
      t.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (busy) return;
        if (ctx.unpair) ctx.unpair();
        this.lean(ctx, t);
        if (t.dataset.n) return U.replay(t, "cnBo"); // 이미 센 것은 폴짝만
        counted++;
        t.dataset.n = counted;
        t.appendChild(U.el("span", "countBadge", counted));
        U.replay(t, "cnBo");
        A.note(A.SCALE[Math.min(counted - 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.4, vol: 0.3 });
        KP.voice.say(U.NAT[counted] || String(counted));
        if (counted === answer) {
          // 다 셌어요: 물건들이 차례로 출렁, 곰이 활짝
          ctx.after(380, () => {
            if (busy) return;
            ctx.tb.pose("wow");
            ctx.tb.hop();
            tiles.forEach((x, k) => ctx.after(k * 35, () => busy || U.replay(x, "cnBo")));
          });
          ctx.after(1150, () => busy || (ctx.tb.pose("wait"), this.lean(ctx)));
          ctx.after(700, () => busy || KP.voice.say("모두 몇 개예요?"));
        }
        hint();
      });
      tiles.push(t);
      ctx.items.appendChild(t);
    }

    ctx.tiles = tiles;
    ctx.scatTiles = scat ? tiles : null;
    let bad = 0;
    // 보기
    // 정답 근처 수 중에서 보기 고르기 (정답 10처럼 근처 수가 모자라면 아래로 넓혀 채움 — 무한 반복 방지)
    const opts = new Set([answer]);
    const near = U.shuffle([-2, -1, 1, 2, 3].map((d) => answer + d).filter((v) => v >= 1 && v <= Math.max(hi, 5)));
    for (const v of near) if (opts.size < nChoice) opts.add(v);
    for (let v = answer - 3; opts.size < nChoice && v >= 1; v--) opts.add(v);
    ctx.ans.innerHTML = "";
    const btns = U.shuffle([...opts]).map((n, i) => {
      const b = U.el("button", "choice num", String(n));
      b.style.setProperty("--i", i);
      b.dataset.v = n;
      b.addEventListener("click", async () => {
        if (busy) return;
        KP.audio.unlock();
        if (n === answer) {
          busy = true;
          if (ctx.unpair) ctx.unpair();
          this.lean(ctx);
          b.classList.add("right");
          // 하나씩 다 세기 전에 숫자를 찍어 맞힌 판은 열쇠 별 제외 (1단계는 보기 3개라 찍어도 1/3) — 축하·단계는 그대로
          if (counted < answer) ctx._softMiss = (ctx._softMiss || 0) + 2;
          ctx.score.add();
          ctx.round++;
          const big = ctx.round % 5 === 0;
          await (ctx.tb.long(ctx.round) ? this.pile(ctx, tiles) : this.cheer(ctx, tiles));
          const CNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
          const ok = await ctx.win({ big, msg: big ? "{부름} 숫자 박사!" : (CNT[answer] || answer) + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5] }); // 칭찬 돌려 쓰기(모두 녹음된 말)
          if (ok) this.next(ctx);
        } else {
          ctx.miss(b, counted < answer ? "하나씩 눌러서 같이 세어 볼까?" : "다시 세어 볼까요?");
          this.pair(ctx, tiles, b, n, bad++ > 0);
        }
      });
      ctx.ans.appendChild(b);
      return b;
    });

    ctx.madeAt = performance.now();
    // 보기까지 놓인 뒤에 남는 자리를 재서 물건 크기를 정함
    if (scat) this.scatter(ctx, tiles);
    else this.fit(ctx);

    const hint = () =>
      ctx.hint(() => tiles.find((t) => !t.dataset.n) || btns.find((b) => +b.dataset.v === answer), counted < answer ? "하나씩 눌러서 세어 봐요!" : "몇 개였지? 숫자를 눌러요!");
    hint();
  },
  /** 물건 크기와 줄 수: 깔개 자리에 들어가는 가장 큰 크기 (타일 = 물건의 1.28배, 틈 .12배) */
  fit(ctx) {
    const U = KP.u,
      box = ctx.items,
      n = ctx.tiles.length,
      W = ctx.stage.clientWidth - 24,
      H = box.clientHeight;
    if (W < 1 || H < 1) return;
    const cap = Math.min(170, innerHeight * 0.24, innerWidth * 0.34);
    const all = [];
    for (let c = 1; c <= n; c++) {
      const rw = Math.ceil(n / c);
      const ts = Math.min(cap, (W - 34) / (c * 1.4 - 0.12), (H - 26) / (rw * 1.4 - 0.12));
      all.push({ ts, c });
    }
    // 가장 큰 배치와 비슷한 것(72% 이상) 중에서: 마지막 줄에 하나만 남지 않고, 한 줄이 6개를 넘지 않는 쪽 → 그다음 큰 쪽
    const top = Math.max(...all.map((x) => x.ts)),
      odd = (x) => (n > x.c && n % x.c === 1 ? 1 : 0) + (x.c > 6 ? 1 : 0);
    const best = all.filter((x) => x.ts >= top * 0.72).sort((x, y) => odd(x) - odd(y) || y.ts - x.ts || y.c - x.c)[0];
    const ts = Math.floor(best.ts),
      gap = Math.floor(ts * 0.12),
      tw = ts * 1.28,
      in1 = best.c * tw + (best.c - 1) * gap + 3; // 한 줄에 딱 c 개만 들어가는 폭
    const px = Math.max(14, (Math.min(W, Math.max(in1 + 60, W * (innerWidth < innerHeight ? 0.8 : 0.55))) - in1) / 2);
    box.style.setProperty("--ts", ts + "px");
    box.style.gap = gap + "px";
    box.style.padding = "8px " + px + "px 10px";
    box.style.maxWidth = Math.ceil(in1 + px * 2) + "px";
  },
  /** 곰이 그 물건 쪽으로 기웃 (el 이 없으면 바로) */
  lean(ctx, el) {
    const f = ctx.tb.el;
    if (!el) return void (f.style.rotate = f.style.translate = "");
    const a = f.getBoundingClientRect(),
      b = el.getBoundingClientRect();
    const k = KP.u.clamp((b.left + b.width / 2 - a.left - a.width / 2) / (innerWidth * 0.35), -1, 1);
    f.style.rotate = (k * 10).toFixed(1) + "deg";
    f.style.translate = (k * 8).toFixed(1) + "% 4%";
  },
  /** 왜 아닌지(1초쯤): 고른 카드의 점 v 개와 물건을 하나씩 짝짓기 → 짝이 없는 쪽이 흔들흔들. 정답 수는 말하지 않음 */
  pair(ctx, things, b, v, quick) {
    const U = KP.u,
      A = KP.audio;
    ctx.unpair && ctx.unpair();
    const ts = [],
      n = things.length,
      m = Math.min(n, v),
      step = Math.min(quick ? 90 : 150, (quick ? 450 : 750) / Math.max(n, v));
    const dots = U.el("div", "cnDots", "<i></i>".repeat(v));
    b.classList.add("cnPr");
    b.appendChild(dots);
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 갸웃
    for (let i = 0; i < m; i++)
      ts.push(
        ctx.after(120 + i * step, () => {
          U.replay(things[i], "cnBo");
          dots.children[i].className = "y";
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.16 });
        })
      );
    ts.push(
      ctx.after(120 + m * step + 60, () => {
        things.slice(m).forEach((x) => U.replay(x, "cnNo"));
        [...dots.children].slice(m).forEach((x) => (x.className = "n"));
        A.note("E3", { inst: "marimba", dur: 0.25, vol: 0.22 });
        ctx.tb.el.style.rotate = "10deg";
      })
    );
    ctx.unpair = () => {
      ctx.unpair = null;
      ts.forEach(ctx.cancel);
      dots.remove();
      b.classList.remove("cnPr");
      things.forEach((x) => x.classList.remove("cnBo", "cnNo"));
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(120 + m * step + 800, () => ctx.unpair && ctx.unpair()));
  },
  /** 맞힌 뒤(보통 판): 물건 하나가 곰 품에 쏙, 나머지는 폴짝, 곰이 만세 — 0.6초 */
  cheer(ctx, tiles) {
    const T = ctx.tb,
      last = tiles[tiles.length - 1],
      im = last.querySelector(".e"),
      f = T.at(0.5, 0.7);
    tiles.slice(0, -1).forEach((t, k) => ctx.after(k * 30, () => KP.u.replay(t, "cnBo")));
    last.classList.remove("cnBo");
    last.classList.add("off");
    T.fly(im, f, { ms: 330, scale: Math.min(1, (f.h * 0.46) / Math.max(1, im.offsetWidth)), arc: 50, rot: 12 });
    ctx.after(320, () => {
      T.pose("wow");
      KP.audio.sfx("pop");
    });
    return ctx.wait(600);
  },
  /** 맞힌 뒤: 센 물건이 하나씩 곰 앞에 쌓임(하나마다 음 하나) → 곰이 파묻혔다가 만세, 물건은 사방으로 */
  pile(ctx, tiles) {
    const U = KP.u,
      A = KP.audio,
      T = ctx.tb,
      Sc = T.scene();
    const f = T.at(0.5, 0.62);
    const n = tiles.length;
    const s = Math.min(f.h * (n > 5 ? 0.42 : 0.5), 90); // 쌓인 물건 크기
    const rows = n < 3 ? [n] : n < 6 ? [Math.ceil(n * 0.6), n - Math.ceil(n * 0.6)] : [Math.ceil(n * 0.45), Math.ceil(n * 0.33), n - Math.ceil(n * 0.45) - Math.ceil(n * 0.33)];
    const spot = [];
    rows.forEach((c, r) => {
      for (let i = 0; i < c; i++) spot.push({ x: f.x + (i - (c - 1) / 2) * s * 0.86, y: f.y + f.h * 0.2 - r * s * 0.62 });
    });
    const step = n > 5 ? 95 : 130;
    const imgs = tiles.map((t) => t.querySelector(".e"));
    const put = tiles.map((t, k) => {
      Sc.at(k * step + 330, () => {
        A.note(A.SCALE[Math.min(k, A.SCALE.length - 1)], { inst: "marimba", dur: 0.35, vol: 0.28 });
        T.hop();
      });
      ctx.after(k * step, () => t.classList.add("off"));
      return T.fly(imgs[k], spot[k], { ms: 360, delay: k * step, scale: s / Math.max(1, imgs[k].offsetWidth), arc: 40, rot: (k % 2 ? 1 : -1) * 12 });
    });
    const t0 = n * step + 520;
    Sc.at(t0, () => {
      T.pose("wow");
      T.hop();
      A.sfx("pop");
      if (!put[0]) return;
      imgs.forEach((im, k) => {
        const at = getComputedStyle(im).transform;
        const dir = spot[k].x < f.x - 2 ? -1 : spot[k].x > f.x + 2 ? 1 : k % 2 ? 1 : -1;
        const m = (x, y, r) => "translate(" + dir * x + "px," + y + "px) " + at + " rotate(" + dir * r + "deg)";
        const w = 70 + (k % 4) * 45;
        T.mv(im, [{ transform: at, opacity: 1 }, { transform: m(w * 0.6, -60 - (k % 3) * 18, 90), opacity: 1 }, { transform: m(w * 1.5, 150, 260), opacity: 1 }, { transform: m(w * 1.8, 260, 330), opacity: 0 }], { ms: 760, ease: "ease-in" });
      });
    });
    return Sc.wait(t0 + 850);
  },
  /** 흩어진 배치: 칸(격자)마다 하나씩, 칸 안에서 조금씩 비켜 — 겹치지 않게. 빈 칸도 섞여 줄이 안 보임 */
  scatter(ctx, tiles) {
    const U = KP.u;
    const box = ctx.items;
    box.style.maxWidth = box.style.padding = box.style.gap = "";
    const M = 10; // 깔개 가장자리(접시·숫자표가 밖으로 나가지 않게)
    const W = box.clientWidth - M * 2,
      H = box.clientHeight - M;
    if (W < 1 || H < 1) return;
    const n = tiles.length;
    // 칸이 가장 커지는 줄·칸 수
    let cols = 2;
    const room = (c) => Math.min(W / c, H / Math.ceil((n + 2) / c));
    for (let c = 3; c <= n + 2; c++) if (room(c) > room(cols)) cols = c;
    const rows = Math.ceil((n + 2) / cols);
    const cw = W / cols,
      ch = H / rows;
    // 그림 크기: 칸보다 작게(배지 자리까지), 너무 작지 않게
    const ts = Math.round(Math.min(Math.min(cw, ch) * 0.58, 120));
    // 작은 화면(360×640 등)에서 타일이 64px 보다 작아지면 흩어진 판 대신 보통 줄 배치
    if (ts * 1.28 < 64) {
      box.classList.remove("scat");
      tiles.forEach((t) => (t.style.left = t.style.top = "")); // 화면을 돌려 작아졌을 때 옛 자리가 남지 않게
      ctx.scatTiles = null;
      return this.fit(ctx);
    }
    box.style.setProperty("--ts", ts + "px");
    const tw = ts * 1.28; // 타일 한 변(여백 포함)
    const jx = Math.max(0, (cw - tw) / 2 - 6),
      jy = Math.max(0, (ch - tw) / 2 - 10);
    const cells = U.shuffle([...Array(cols * rows).keys()]).slice(0, n);
    tiles.forEach((t, i) => {
      const c = cells[i];
      const x = ((c % cols) + 0.5) * cw + U.randf(-jx, jx),
        y = (Math.floor(c / cols) + 0.5) * ch + U.randf(-jy, jy) + 6;
      t.style.left = Math.round(M + x - tw / 2) + "px"; // 가운데 기준(transform 은 튀는 연출이 씀)
      t.style.top = Math.round(y - tw / 2) + "px";
    });
  },
});
