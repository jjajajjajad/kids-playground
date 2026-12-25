/* 짝 맞추기 — 카드를 두 장씩 뒤집어 같은 그림 짝을 찾아요. 짝이 맞으면 반짝이며 이름을 말해요.
   1단계: 2쌍(처음에 모두 보여 줌) / 2단계: 3쌍(잠깐 보여 줌) / 3단계: 4쌍 → 6쌍 번갈아 (6쌍 판은 처음 0.9초 '번쩍' 보여 줌)
   찾은 짝은 아래 '모음 줄'에 하나씩 모임(진행이 보이게).
   열쇠 별: 틀린 짝은 소리 없이(부드러운 '통' 소리만) 세고, 쌍 수+1 번을 넘게 틀리면 그 판은 별 없음(마구 누르기 방지)
   점토 장면(2026-12-25): 캠핑장 풀밭의 체크 돗자리 위 도톰한 점토 카드(옆면까지 있어 뒤집을 때 두께가 보임).
   짝이 맞으면 두 그림이 카드에서 튀어나와 가운데서 콩 부딪치고 나무 쟁반으로 쏙. 한 판의 그림은 모두 한 화풍(KP.clayCls) */
"use strict";
KP.game({
  id: "memory",
  icon: "🃏",
  name: "짝 맞추기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("memory", `
      .stage.mmCamp{background:url(assets/zoo-bg/bg-E-camp.jpg) 50% 0/cover}
      .mmGrid{--clay:url(assets/play-clay/table/clay-tile.webp);position:relative;flex:1;min-height:0;display:grid;justify-content:center;align-content:center;gap:var(--gap);padding:10px 12px 14px}
      /* 돗자리: 도톰한 체크 천 */
      .mmGrid::before{content:"";position:absolute;left:50%;top:calc(50% - 2px);width:calc(var(--gw) + 36px);height:calc(var(--gh) + 34px);transform:translate(-50%,-50%);border-radius:34px;
        background:var(--clay),repeating-linear-gradient(0deg,rgba(244,128,108,.3) 0 34px,rgba(244,128,108,0) 34px 68px),repeating-linear-gradient(90deg,rgba(244,128,108,.3) 0 34px,rgba(244,128,108,0) 34px 68px),#fff0d8;
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,70,40,.25),0 7px 0 #d9a27c,6px 15px 12px rgba(28,56,10,.35)}
      .mmCard{position:relative;width:var(--cw);height:calc(var(--cw) * 1.22);perspective:900px;padding:0;border-radius:24px;--d:calc(var(--cw) * .07);--r:calc(var(--cw) * .13);animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*50ms)}
      .mmSh{position:absolute;inset:5% -4% -9% 3%;border-radius:30px;background:radial-gradient(closest-side,rgba(96,40,16,.6) 60%,rgba(96,40,16,0))}
      .mmL,.mmIn{position:absolute;inset:0;display:block;transform-style:preserve-3d}
      .mmIn{transition:transform .46s cubic-bezier(.3,1.3,.5,1)}
      .mmCard.lift .mmL{animation:mmLift .46s ease-out}
      @keyframes mmLift{35%{transform:translateY(-9%) scale(1.09)}78%{transform:scale(1.03,.95)}}
      .mmCard:active .mmL{transform:scale(1.03,.95)}
      /* 안 뒤집은 카드의 곰이 가끔 갸웃(눌러 보라고), 틀린 짝은 둘이 '아니야' 도리도리 */
      .mmCard:not(.open):not(.done) .mmBack .e{animation:mmPeek 4.2s calc(var(--i) * -.9s) infinite}
      @keyframes mmPeek{0%,86%,100%{transform:none}90%{transform:rotate(-13deg) scale(1.12)}95%{transform:rotate(11deg) scale(1.12)}}
      .mmCard.mmNo .mmFront .e{animation:wig .34s .3s 2}
      .mmCard.mmWig .mmFront .e{animation:wig .4s}
      .mmCard.open .mmIn,.mmCard.done .mmIn{transform:rotateY(180deg)}
      .mmFace{position:absolute;inset:0;border-radius:var(--r);display:flex;align-items:center;justify-content:center;-webkit-backface-visibility:hidden;backface-visibility:hidden}
      /* 옆면: 뒤집는 동안 보이는 카드 두께 */
      .mmEdge{position:absolute;top:calc(var(--r) * .8);bottom:calc(var(--r) * .8);width:var(--d);left:calc(var(--d) * -.5);transform:rotateY(-90deg);background:linear-gradient(180deg,#f7d9a6,#dba765)}
      .mmEdge.r{left:auto;right:calc(var(--d) * -.5);transform:rotateY(90deg)}
      .mmBack{transform:translateZ(calc(var(--d) * .5));font-size:calc(var(--cw) * .46);
        background:var(--clay),radial-gradient(circle at 50% 50%,#fff2d4 0 31%,rgba(255,242,212,0) 32%),radial-gradient(circle at 42% 38%,#ffe08a 0 22%,#f5b945 34%,rgba(60,30,120,.35) 38%,rgba(60,30,120,0) 50%) 0 0/calc(var(--cw) * .25) calc(var(--cw) * .244),linear-gradient(145deg,#a78bf0,#7a58d6);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #b9a2f7,inset 5px 6px 6px rgba(255,255,255,.45),inset -5px -7px 8px rgba(50,20,120,.35),0 calc(var(--d) * .7) 0 #5a3cae}
      .mmBack .e{display:block;width:1em;height:1em}
      .mmFront{transform:rotateY(180deg) translateZ(calc(var(--d) * .5));font-size:calc(var(--cw) * .76);
        background:var(--clay),radial-gradient(90% 80% at 35% 22%,#fffefa,#fff6e4 70%,#fbe6c4);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #ffd98e,inset 5px 6px 6px rgba(255,255,255,.8),inset -5px -7px 8px rgba(160,96,30,.28),0 calc(var(--d) * .7) 0 #d39a55}
      .mmFront .e{display:block;width:1em;height:1em}
      .mmCard.done .mmFront{background:var(--clay),radial-gradient(90% 80% at 35% 22%,#fbfff6,#e6fad9 70%,#c6ecb8);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #8fd68c,inset 5px 6px 6px rgba(255,255,255,.8),inset -5px -7px 8px rgba(40,110,40,.25),0 calc(var(--d) * .7) 0 #5da862}
      .mmCard.done::after{content:"";position:absolute;inset:-9px;border-radius:32px;border:9px solid #ffd24d;opacity:0;animation:mmShine 1s;pointer-events:none}
      @keyframes mmShine{40%{opacity:.95;transform:scale(1.02)}100%{opacity:0;transform:scale(1.08)}}
      .mmCard.done{animation:mmHop .5s}
      @keyframes mmHop{40%{transform:translateY(-14px) scale(1.06)}}
      .mmStar{position:absolute;font-size:calc(var(--cw) * .26);pointer-events:none;animation:mmStar .9s forwards;z-index:3}
      .mmStar .e{display:block;width:1em;height:1em}
      @keyframes mmStar{from{transform:translate(0,0) scale(.3);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .mmFly{position:absolute;left:0;top:0;z-index:6;pointer-events:none;transform-origin:50% 50%}
      .mmFly .e{display:block;width:100%;height:100%}
      /* 모음 쟁반: 나무 쟁반에 오목한 자리 */
      .mmGot{--g:min(clamp(32px,6.4vh,54px),calc((100vw - 118px) / 6));position:relative;flex:0 0 auto;align-self:center;display:flex;justify-content:center;align-items:center;gap:8px;margin:0 0 clamp(8px,1.6vh,14px);padding:6px 14px;border-radius:999px;
        background:linear-gradient(180deg,rgba(255,232,186,.85),rgba(246,178,98,.55) 20%,rgba(214,134,64,.5) 80%,rgba(120,58,18,.55)),url(assets/pizza/board.webp) 50% 42%/170%;
        box-shadow:inset 3px 3px 3px rgba(255,240,210,.6),0 6px 0 #8a4f20,5px 13px 10px rgba(28,56,10,.35)}
      .mmGot i{display:block;width:var(--g);height:var(--g);border-radius:50%;background:radial-gradient(circle at 62% 70%,#e9b87a,#b87639);box-shadow:inset 3px 5px 6px rgba(84,38,6,.55),inset -2px -2px 3px rgba(255,232,190,.5)}
      .mmGot i .e{display:block;width:100%;height:100%;transform:scale(.94)}
      .mmGot i.on{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      .mmGot.party i .e{animation:mmDance .36s ease-in-out calc(var(--i) * -.09s) infinite alternate}
      @keyframes mmDance{from{transform:translateY(6%) rotate(-12deg) scale(1.02,.9)}to{transform:translateY(-22%) rotate(12deg) scale(1.05)}}
    `);
    ctx.grid = U.el("div", "mmGrid");
    ctx.got = U.el("div", "mmGot");
    ctx.body.classList.add("mmCamp");
    ctx.body.append(ctx.grid, ctx.got);
    // 쟁반에 모인 그림도 누르면 폴짝 (꾸밈)
    ctx.got.addEventListener("pointerdown", (e) => {
      const g = e.target.closest && e.target.closest("i.on");
      if (!g || KP.celebrating) return;
      U.replay(g, "on");
      KP.audio.sfx("pop");
    });
    ctx.POOL = [
      ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🦁", "사자"], ["🐼", "판다"], ["🐸", "개구리"], ["🚗", "자동차"], ["🍓", "딸기"],
      ["⭐", "별"], ["🌈", "무지개"], ["🎈", "풍선"], ["🐥", "병아리"], ["🦒", "기린"], ["🐘", "코끼리"], ["🍌", "바나나"], ["🚀", "로켓"],
    ];
    // 점토 그림이 있는 것만 (없는 그림은 assets/clay 에 들어오면 저절로 나옴). 점토를 못 쓰는 기기는 모두 예전 그림
    const cl = ctx.POOL.filter((t) => KP.clayAll(t[0]));
    if (cl.length >= 12) ctx.POOL = cl;
    ctx.round = 0;
    // 화면 돌리면 카드 크기 다시 맞추기
    addEventListener("resize", () => {
      if (!ctx._active || !ctx.nCards) return;
      this.apply(ctx, this.fit(ctx, ctx.nCards));
    });
  },
  apply(ctx, f) {
    ctx.grid.style.gridTemplateColumns = "repeat(" + f.cols + ", auto)";
    ctx.grid.style.setProperty("--cw", Math.floor(f.cw) + "px");
    const gap = Math.floor(f.gap || 12), rows = Math.ceil(ctx.nCards / f.cols);
    ctx.grid.style.setProperty("--gap", gap + "px");
    ctx.grid.style.setProperty("--gw", f.cols * Math.floor(f.cw) + gap * (f.cols - 1) + "px");
    ctx.grid.style.setProperty("--gh", rows * Math.floor(f.cw) * 1.22 + gap * (rows - 1) + "px");
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 카드가 가장 크게 들어가는 칸 수 찾기 */
  fit(ctx, n) {
    const W = ctx.grid.clientWidth - (ctx.grid.clientWidth > 700 ? 80 : 46),
      H = ctx.grid.clientHeight - 58;
    let best = { cols: 2, cw: 60 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      if (cols * rows - n >= cols) continue;
      const gap = Math.max(12, Math.min(24, W * 0.022));
      const cw = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows / 1.22, 240);
      if (cw > best.cw * 1.04) best = { cols, cw, gap };
    }
    return best;
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const pairs = lv === 1 ? 2 : lv === 2 ? 3 : ctx.round % 2 ? 6 : 4;
    const peek = lv === 1 ? 2600 : lv === 2 ? 1400 : pairs === 6 ? 900 : 0; // 3단계 6쌍(12장)은 처음 잠깐 '번쩍' — 미리보기 없이는 운에 가까움
    const pick = U.sample(ctx.POOL, pairs);
    const deck = U.shuffle([...pick, ...pick]);
    const cls = KP.clayCls(pick.map((x) => x[0]).concat("🐻", "⭐")); // 뒷면·별까지 한 화풍
    ctx.grid.innerHTML = "";
    ctx.got.classList.remove("party");
    // 모음 줄: 쌍 수만큼 빈 동그라미 → 짝을 찾으면 그 그림이 폴짝 들어감
    ctx.got.innerHTML = "";
    const gotEls = pick.map((x, i) => {
      const g = ctx.got.appendChild(U.el("i"));
      g.style.setProperty("--i", i);
      return g;
    });
    ctx.nCards = deck.length;
    this.apply(ctx, this.fit(ctx, deck.length));
    let first = null,
      lock = true,
      left = pairs;
    const cards = deck.map(([em, name], i) => {
      const c = U.el("button", "mmCard", '<i class="mmSh"></i><span class="mmL"><span class="mmIn"><i class="mmEdge"></i><i class="mmEdge r"></i><span class="mmFace mmBack">' + KP.E("🐻", cls) + '</span><span class="mmFace mmFront">' + KP.E(em, cls) + "</span></span></span>");
      c.style.setProperty("--i", i);
      c.dataset.k = em;
      ctx.fast(c, () => flip(c, em, name));
      ctx.grid.appendChild(c);
      return c;
    });
    // 카드가 차례로 놓이는 소리
    cards.forEach((_, i) => ctx.after(i * 50 + 120, () => KP.audio.note(KP.audio.SCALE[i % 8], { inst: "marimba", dur: 0.09, vol: 0.07 })));
    if (peek) {
      ctx.say("🃏 그림을 잘 봐요! 어디에 있는지 기억해요!");
      ctx.after(500, () => cards.forEach((c) => c.classList.add("open")));
      ctx.after(500 + peek, () => {
        cards.forEach((c) => c.classList.remove("open"));
        KP.audio.sfx("whoosh");
        lock = false;
        ctx.say("🃏 카드를 두 장 뒤집어서 같은 그림 짝을 찾아요!", true, { queue: true }); // 줄 세움: "그림을 잘 봐요!…" 를 자르지 않게 (카드는 바로 누를 수 있음)
        hint();
      });
    } else {
      lock = false;
      ctx.say("🃏 카드를 두 장 뒤집어서 같은 그림 짝을 찾아요!");
    }
    // 한 장 뒤집은 뒤의 힌트는 '짝 카드(정답)'를 가리킴 → 그 판은 열쇠 별 없음
    const hint = () =>
      first
        ? ctx.hint(() => cards.find((c) => c !== first && c.dataset.k === first.dataset.k), "같은 그림을 찾아요!", { answer: true })
        : ctx.hint(() => cards.find((c) => !c.classList.contains("done")), "카드를 눌러 뒤집어 봐요!");
    let wrong = 0; // 틀린 짝 수 — 소리 없이 세기만, 쌍 수+1 번을 넘으면 그 판은 별 없음(마구 누르기로 별 받기 방지)
    if (!peek) hint();

    const sparkle = (c) => {
      for (let i = 0; i < 5; i++) {
        const s = U.el("span", "mmStar", KP.E("⭐", cls));
        const a = (i / 5) * Math.PI * 2;
        s.style.cssText = "left:40%;top:40%;--dx:" + Math.cos(a) * 70 + "px;--dy:" + Math.sin(a) * 70 + "px";
        c.appendChild(s);
        ctx.after(1000, () => s.remove());
      }
    };
    /** 짝꿍 그림 둘이 카드에서 튀어나와 가운데서 콩 → 쟁반 자리로 쏙 */
    const kiss = (a, c, em, g) => {
      const B = ctx.body.getBoundingClientRect(), S = a.offsetWidth * 0.76;
      const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - B.left - ctx.body.clientLeft, r.top + r.height / 2 - B.top - ctx.body.clientTop]; };
      const [p, q] = [mid(a), mid(c)].sort((x, y) => x[0] - y[0]), t = mid(g), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = g.offsetWidth / S;
      const at = (x, y, sx = 1, sy = sx, r = 0) => "translate(" + (x - S / 2).toFixed(1) + "px," + (y - S / 2).toFixed(1) + "px) rotate(" + r + "deg) scale(" + sx + "," + sy + ")";
      [[p, -1], [q, 1]].forEach(([o, d]) => {
        const f = U.el("span", "mmFly", KP.E(em, cls));
        f.style.width = f.style.height = S + "px";
        ctx.body.appendChild(f);
        f.animate(
          [
            { transform: at(...o, 1), easing: "ease-out" },
            { transform: at(...o, 1.22), offset: 0.12, easing: "cubic-bezier(.5,0,.9,.6)" },
            { transform: at(m[0] + d * S * 0.4, m[1], 1.1, 1.1, d * 10), offset: 0.42 },
            { transform: at(m[0] + d * S * 0.34, m[1], 0.8, 1.28), offset: 0.48, easing: "ease-out" },
            { transform: at(m[0] + d * S * 0.62, m[1] - S * 0.12, 1.1, 1, d * 14), offset: 0.62, easing: "ease-in" },
            { transform: at(...t, k) },
          ],
          { duration: 1000, fill: "forwards" }
        );
        ctx.after(1000, () => f.remove());
      });
      ctx.after(460, () => KP.audio.sfx("boing"));
      ctx.after(960, () => {
        g.innerHTML = KP.E(em, cls);
        g.classList.add("on");
        KP.audio.sfx("pop");
      });
    };
    function flip(c, em, name) {
      if (lock || c.classList.contains("open") || c.classList.contains("done")) {
        // 미리 보는 중·이미 연 카드·찾은 카드도 누르면 들썩(뒤집기·짝 판정과 무관한 꾸밈) — 눌렀는데 가만있지 않게
        if (KP.celebrating) return;
        U.replay(c, "lift");
        U.replay(c, "mmWig");
        KP.audio.note("G5", { inst: "marimba", dur: 0.12, vol: 0.12 });
        return;
      }
      c.classList.add("open");
      U.replay(c, "lift");
      KP.audio.sfx("tap2");
      if (!first) {
        first = c;
        KP.voice.say(name);
        hint();
        return;
      }
      const a = first;
      first = null;
      if (a.dataset.k === c.dataset.k) {
        lock = true;
        ctx.after(380, () => {
          [a, c].forEach((x) => {
            x.classList.remove("open");
            x.classList.add("done");
            x.dataset.done = "1";
            sparkle(x);
          });
          KP.audio.sfx("sparkle");
          KP.audio.sfx("good");
          KP.voice.say(name + " 짝꿍! 찾았다!");
          const g = gotEls[pairs - left];
          if (g) kiss(a, c, em, g);
          left--;
          lock = false;
          if (left === 0) finish();
          else hint();
        });
      } else {
        lock = true;
        KP.voice.say(name);
        [a, c].forEach((x) => (x.classList.remove("mmWig"), x.classList.add("mmNo")));
        wrong++; // 틀림 소리('bad') 없이 — 짝 맞추기는 틀리며 기억하는 놀이
        KP.audio.note("E4", { inst: "soft", dur: 0.25, vol: 0.14, when: 0.15 });
        ctx.after(1100, () => {
          a.classList.remove("open", "mmNo");
          c.classList.remove("open", "mmNo");
          lock = false;
          hint();
        });
      }
    }
    const finish = async () => {
      lock = true;
      ctx.score.add();
      ctx.round++;
      await ctx.wait(1100);
      ctx.got.classList.add("party");
      cards.forEach((c, i) => ctx.after(i * 60, () => U.replay(c, "jump")));
      await ctx.wait(400);
      for (let i = 0; i < 20 && KP.voice.busy(); i++) await ctx.wait(80); // 마지막 "○○ 짝꿍! 찾았다!" 를 다 말한 뒤에 축하 (최대 1.6초)
      const big = ctx.round % 5 === 0;
      // 예전 규칙과 같은 기준: 쌍 수를 넘은 틀림은 가벼운 실수, 그게 2번 이상이면 별 없음 → 틀린 짝 > 쌍 수+1
      if (wrong > pairs + 1) ctx.noStar();
      const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : "짝을 다 찾았어요!" });
      if (ok) self.next(ctx);
    };
  },
});
