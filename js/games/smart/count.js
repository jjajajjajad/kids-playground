/* 숫자 세기 — 하나씩 눌러 세고, 알맞은 숫자 고르기
   1단계: 2~4개 / 2단계: 1~5개 / 3단계: 3~10개(보기 4개) — 앞 판과 같은 개수·같은 그림은 피함
   화면(2026-12-25): 점토 탁자(js/games/_shared/clay-table.js) 위 펠트 깔개. 물건마다 작은 접시 — 세면 노란 접시+숫자.
   맞히면 센 물건이 하나씩 곰 앞에 쌓여 곰이 파묻혔다가 "뿅!" (첫 판과 3판에 한 번, 누르면 건너뜀 — 나머지는 폴짝만)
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
      .countItems{max-width:760px}.countItems.many{max-width:900px}
      .countTile{position:relative;isolation:isolate;background:none;border-radius:30px;padding:2px 12px 22px;font-size:clamp(46px,7.5vw,84px);line-height:1}
      .countTile::before{content:"";position:absolute;z-index:-2;left:-3%;right:-9%;bottom:-3%;height:62%;
        background:url(assets/play-clay/table/dish.webp) 0 0/94% auto no-repeat,radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0)) 100% 100%/96% 88% no-repeat}
      .countTile[data-n]::before{background-image:url(assets/play-clay/table/dish-on.webp),radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0))}
      .countTile.tbSh{--sb:15%}
      .countTile.off::after{opacity:0}
      .countTile .e{display:block}
      .countBadge{position:absolute;top:-6px;right:-8px;min-width:38px;height:38px;border-radius:50%;background:#d8432a;color:#fff;font-size:24px;display:flex;align-items:center;justify-content:center;box-shadow:inset 2px 2px 3px rgba(255,255,255,.35),0 3px 0 #9c2c19;animation:popBig .4s}
      @media (max-width:500px){.countBadge{top:-5px;right:-5px;min-width:28px;height:28px;font-size:19px}}
      /* 작은 폰(360×640): 6개부터는 조금 줄여 한 줄에 4개 — 숫자표가 깔개 밖으로 나가지 않게 */
      @media (max-height:700px) and (max-aspect-ratio:1/1){.countItems.many .countTile{font-size:min(42px,11.4vw);padding:2px 9px 18px}.countItems.many .countBadge{top:-7px;right:-7px;min-width:24px;height:24px;font-size:16px}}
      /* 흩어진 판(3단계): 칸 안에서 자리를 잡아 겹치지 않게 (scatter) */
      .countItems.scat{position:relative;display:block;width:100%;max-width:none!important;flex:1;min-height:0}
      .countItems.scat .countTile{position:absolute;font-size:var(--ts);padding:calc(var(--ts) * .02) calc(var(--ts) * .14) calc(var(--ts) * .26)}
      /* 폰 가로(낮은 화면): 타일을 높이 기준으로 줄여 8~10개도 한 줄에 — 위로 잘리거나 보기와 겹치지 않게 */
      @media (max-height:500px) and (min-aspect-ratio:1/1){.qStage .countTile{font-size:clamp(36px,12vh,70px);padding:1px 9px 17px;border-radius:20px}.countItems,.countItems.many{max-width:none}.countItems{padding:10px 6px 6px;gap:8px;margin-top:calc(var(--hz) + 6px)}.countBadge{top:-8px;right:-8px;min-width:32px;height:32px;font-size:20px}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "count", who: "bear" });
    ctx.items = U.el("div", "qStage countItems");
    ctx.ans = U.el("div", "qAns");
    ctx.body.append(ctx.items, ctx.ans);
    // 흩어진 판에서 화면을 돌리면 자리를 다시 잡음 (예전 자리 그대로면 화면 밖으로 나감)
    const self = this;
    addEventListener("resize", () => ctx._active && ctx.scatTiles && ctx.items.classList.contains("scat") && requestAnimationFrame(() => self.scatter(ctx, ctx.scatTiles)));
    ctx.THINGS = [
      ["🍎", "사과"], ["🍌", "바나나"], ["🐟", "물고기"], ["🚗", "자동차"], ["🌼", "꽃"], ["🍪", "쿠키"],
      ["🐥", "병아리"], ["⚽", "공"], ["🦆", "오리"], ["🍓", "딸기"], ["🦋", "나비"], ["⭐", "별"],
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
    ctx.items.classList.toggle("many", answer > 5);
    ctx.items.classList.toggle("scat", scat);
    const tiles = [];
    for (let i = 0; i < answer; i++) {
      const t = U.el("button", "item countTile tbSh", KP.E(em, cls));
      t.style.setProperty("--i", i);
      t.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (t.dataset.n || busy) return;
        counted++;
        t.dataset.n = counted;
        t.appendChild(U.el("span", "countBadge", counted));
        U.replay(t, "tbSq");
        A.note(A.SCALE[Math.min(counted - 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.4, vol: 0.3 });
        KP.voice.say(U.NAT[counted] || String(counted));
        if (counted === answer) ctx.after(700, () => busy || KP.voice.say("모두 몇 개예요?"));
        hint();
      });
      tiles.push(t);
      ctx.items.appendChild(t);
    }

    ctx.scatTiles = scat ? tiles : null;
    if (scat) this.scatter(ctx, tiles);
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
          b.classList.add("right");
          // 하나씩 다 세기 전에 숫자를 찍어 맞힌 판은 열쇠 별 제외 (1단계는 보기 3개라 찍어도 1/3) — 축하·단계는 그대로
          if (counted < answer) ctx._softMiss = (ctx._softMiss || 0) + 2;
          ctx.score.add();
          ctx.round++;
          const big = ctx.round % 5 === 0;
          await (ctx.tb.long(ctx.round) ? this.pile(ctx, tiles) : this.cheer(ctx, tiles));
          const CNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
          const ok = await ctx.win({ big, msg: big ? "{부름} 숫자 박사!" : (CNT[answer] || answer) + " 개! 딩동댕!" });
          if (ok) this.next(ctx);
        } else {
          ctx.miss(b, counted < answer ? "하나씩 눌러서 같이 세어 볼까?" : "다시 세어 볼까요?");
        }
      });
      ctx.ans.appendChild(b);
      return b;
    });

    const hint = () =>
      ctx.hint(() => tiles.find((t) => !t.dataset.n) || btns.find((b) => +b.dataset.v === answer), counted < answer ? "하나씩 눌러서 세어 봐요!" : "몇 개였지? 숫자를 눌러요!");
    hint();
  },
  /** 맞힌 뒤(보통 판): 물건이 차례로 폴짝, 곰이 만세 — 0.6초 */
  cheer(ctx, tiles) {
    ctx.tb.pose("wow");
    ctx.tb.hop();
    tiles.forEach((t, k) => ctx.after(k * 45, () => KP.u.replay(t, "tbSq")));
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
    const ts = Math.round(Math.min(Math.min(cw, ch) * 0.52, 84));
    // 작은 화면(360×640 등)에서 타일이 64px 보다 작아지면 흩어진 판 대신 보통 줄 배치
    if (ts * 1.28 < 64) {
      box.classList.remove("scat");
      tiles.forEach((t) => (t.style.left = t.style.top = "")); // 화면을 돌려 작아졌을 때 옛 자리가 남지 않게
      return;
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
