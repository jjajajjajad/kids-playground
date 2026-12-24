/* 색깔 찾기 — 말한 색을 찾아 눌러요. 맞히면 그 색 물감이 화면에 퍼져요.
   1단계: 웃는 색 동그라미 3개(빨강·노랑·파랑·초록 중) / 2단계: 6개(10색 중)
   3단계: "파란 하트" 처럼 색+사물 (같은 사물 다른 색, 같은 색 다른 사물이 섞여 나옴)
   2·3단계 판 넷 중 하나(셋째 판부터)는 '모두 찾기': 6개 중 말한 색 3개를 다 눌러요
   아래 '물감 칸' 7개: 맞힌 색이 한 칸씩 채워지고, 7칸이 다 차면 큰 축하(무지개 완성) 후 다시 빈 칸 — 반복 판의 작은 목표 */
"use strict";
KP.game({
  id: "color",
  icon: "🌈",
  name: "색깔 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("color", `
      .clrFx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
      .clrSplash{position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:46% 54% 42% 58% / 55% 45% 55% 45%;background:var(--c);opacity:.5;animation:clrSpread 1.3s cubic-bezier(.2,.8,.3,1) forwards}
      @keyframes clrSpread{0%{transform:scale(.2) rotate(0);opacity:.75}70%{opacity:.4}100%{transform:scale(34) rotate(40deg);opacity:0}}
      .clrDrop{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:var(--c);box-shadow:inset -4px -5px 0 rgba(0,0,0,.12);animation:clrDrop .9s cubic-bezier(.2,.9,.4,1) forwards}
      @keyframes clrDrop{0%{transform:translate(0,0) scale(.4)}60%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .clrGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(14px,3vw,34px);padding:8px 14px 22px;position:relative;z-index:1}
      @media (max-aspect-ratio:1/1){.clrGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      .clrBtn{min-width:0;min-height:0;padding:clamp(8px,1.2vw,14px);border-radius:50%;background:#fff}
      .clrBall{position:relative;display:block;width:var(--sz);height:var(--sz);border-radius:50%;background:var(--c);
        box-shadow:inset -10px -14px 0 rgba(0,0,0,.13), inset 10px 12px 0 rgba(255,255,255,.35)}
      .clrBall.light{box-shadow:inset -10px -14px 0 rgba(0,0,0,.08), inset 0 0 0 3px #e6e9f3}
      .clrEye{position:absolute;top:36%;width:13%;height:13%;border-radius:50%;background:#2f3a66}
      .clrEye::after{content:"";position:absolute;left:22%;top:18%;width:34%;height:34%;border-radius:50%;background:#fff}
      .clrEye.l{left:29%}.clrEye.r{right:29%}
      .clrMouth{position:absolute;left:39%;width:22%;top:56%;height:11%;border:max(3px,.35vmin) solid #2f3a66;border-top:none;border-radius:0 0 999px 999px}
      .dark .clrEye{background:#fff}.dark .clrEye::after{background:#2f3a66}.dark .clrMouth{border-color:#fff}
      .clrCheek{position:absolute;top:52%;width:12%;height:7%;border-radius:50%;background:rgba(255,120,150,.45)}
      .clrCheek.l{left:17%}.clrCheek.r{right:17%}
      .clrHappy .clrMouth{height:17%;background:#ff7a8a}
      .clrHappy .clrEye{height:5%;top:40%;border-radius:999px 999px 0 0}
      .clrHappy .clrEye::after{display:none}
      .clrHappy{animation:clrHop .55s 2}
      @keyframes clrHop{30%{transform:translateY(-26px) rotate(-8deg) scale(1.08)}60%{transform:translateY(0) scale(1.08,.92)}}
      .clrObj{font-size:var(--sz);border-radius:30px;padding:clamp(10px,1.4vw,16px);background:#e3e9f6}
      .clrObj.right{background:#d9ffe4}
      .clrStrip{flex:0 0 auto;display:flex;justify-content:center;gap:clamp(5px,1vw,10px);padding:0 10px clamp(8px,1.4vh,14px);position:relative;z-index:1;pointer-events:none}
      .clrStrip i{width:clamp(26px,min(4.6vw,5vh),42px);height:clamp(26px,min(4.6vw,5vh),42px);border-radius:50%;background:rgba(255,255,255,.5);box-shadow:inset 0 2px 0 rgba(47,58,102,.1);transition:background .3s}
      .clrStrip i.on{background:var(--c);box-shadow:inset -3px -4px 0 rgba(0,0,0,.13),0 0 0 3px #fff;animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      .clrStrip.full i{animation:clrHop .55s 2;animation-delay:calc(var(--k)*60ms)}
    `);
    ctx.fx = U.el("div", "clrFx");
    ctx.grid = U.el("div", "clrGrid");
    ctx.strip = U.el("div", "clrStrip");
    ctx.body.append(ctx.fx, ctx.grid, ctx.strip);
    ctx.dots = Array.from({ length: 7 }, (_, k) => {
      const i = ctx.strip.appendChild(U.el("i"));
      i.style.setProperty("--k", k);
      return i;
    });
    ctx.COLORS = [
      { k: "red", n: "빨간색", a: "빨간", c: "#ff4d4d" },
      { k: "yellow", n: "노란색", a: "노란", c: "#ffd23f" },
      { k: "blue", n: "파란색", a: "파란", c: "#3b82f6" },
      { k: "green", n: "초록색", a: "초록", c: "#34c759" },
      { k: "orange", n: "주황색", a: "주황", c: "#ff9500" },
      { k: "purple", n: "보라색", a: "보라", c: "#a259ff" },
      { k: "pink", n: "분홍색", a: "분홍", c: "#ff7eb9" },
      { k: "brown", n: "갈색", a: "갈색", c: "#a0673f", dark: 1 },
      { k: "black", n: "검은색", a: "까만", c: "#333a4d", dark: 1 },
      { k: "white", n: "하얀색", a: "하얀", c: "#ffffff", light: 1 },
    ];
    ctx.C = Object.fromEntries(ctx.COLORS.map((c) => [c.k, c]));
    // 3단계: [그림, 색, 이름, 종류] (💛 는 지금 그림이 주황으로, 🌷 는 빨강으로 보여 뺌)
    ctx.OBJ = [
      ["❤️", "red", "하트", "heart"], ["🧡", "orange", "하트", "heart"], ["💚", "green", "하트", "heart"],
      ["💙", "blue", "하트", "heart"], ["💜", "purple", "하트", "heart"], ["🩷", "pink", "하트", "heart"], ["🤎", "brown", "하트", "heart"],
      ["🖤", "black", "하트", "heart"], ["🤍", "white", "하트", "heart"],
      ["📕", "red", "책", "book"], ["📗", "green", "책", "book"], ["📘", "blue", "책", "book"], ["📙", "orange", "책", "book"],
      ["🟥", "red", "네모", "sq"], ["🟧", "orange", "네모", "sq"], ["🟨", "yellow", "네모", "sq"], ["🟩", "green", "네모", "sq"],
      ["🟦", "blue", "네모", "sq"], ["🟪", "purple", "네모", "sq"], ["⬛", "black", "네모", "sq"],
      ["🍎", "red", "사과", "apple"], ["🍏", "green", "사과", "apple"],
      ["🍓", "red", "딸기", "x1"], ["🍅", "red", "토마토", "x2"], ["🎈", "red", "풍선", "x3"], ["🍌", "yellow", "바나나", "x4"],
      ["🍋", "yellow", "레몬", "x5"], ["🐥", "yellow", "병아리", "x6"], ["🌻", "yellow", "해바라기", "x7"], ["🍊", "orange", "귤", "x8"],
      ["🥕", "orange", "당근", "x9"], ["🍇", "purple", "포도", "x10"], ["🍆", "purple", "가지", "x11"], ["🐸", "green", "개구리", "x12"],
      ["🥦", "green", "브로콜리", "x13"], ["🐟", "blue", "물고기", "x14"], ["🐷", "pink", "돼지", "x15"], ["🦩", "pink", "홍학", "x16"],
      ["🧸", "brown", "곰 인형", "x18"], ["⛄", "white", "눈사람", "x19"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.fill(ctx, 0);
    this.next(ctx);
  },
  /** 물감 칸: 앞에서 n칸까지 채움(색은 칸마다 기억) */
  fill(ctx, n, c) {
    ctx.filled = n;
    ctx.strip.classList.remove("full");
    ctx.dots.forEach((d, i) => {
      if (i >= n) {
        d.classList.remove("on");
        d.style.removeProperty("--c");
      }
    });
    if (n > 0 && c) {
      const d = ctx.dots[n - 1];
      d.style.setProperty("--c", c);
      d.classList.add("on");
    }
  },
  /** 물감 퍼지기 */
  splash(ctx, el, color) {
    const U = KP.u;
    const r = el.getBoundingClientRect(),
      b = ctx.fx.getBoundingClientRect();
    const x = r.left + r.width / 2 - b.left,
      y = r.top + r.height / 2 - b.top;
    const s = U.el("div", "clrSplash");
    s.style.cssText = "left:" + x + "px;top:" + y + "px;--c:" + color;
    ctx.fx.appendChild(s);
    for (let i = 0; i < 10; i++) {
      const d = U.el("div", "clrDrop");
      const a = (i / 10) * Math.PI * 2 + U.randf(-0.2, 0.2),
        dist = U.randf(120, 260);
      d.style.cssText =
        "left:" + x + "px;top:" + y + "px;--c:" + color + ";--dx:" + Math.cos(a) * dist + "px;--dy:" + Math.sin(a) * dist + "px";
      ctx.fx.appendChild(d);
    }
    KP.audio.sfx("water");
    KP.audio.sfx("pop");
    ctx.after(1400, () => (ctx.fx.innerHTML = ""));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    if (lv > 1 && ctx.round % 4 === 2) return this.all(ctx);
    let list, target, render, nameOf, ask, colorOf, sayRight;
    if (lv < 3) {
      const pool = lv === 1 ? ctx.COLORS.slice(0, 4) : ctx.COLORS;
      list = U.sample(pool, lv === 1 ? 3 : 6);
      target = U.pick(list);
      if (target === ctx.lastTarget) target = list.find((c) => c !== target);
      ctx.lastTarget = target;
      ctx.grid.style.setProperty("--cl", 3);
      ctx.grid.style.setProperty("--cp", lv === 1 ? 1 : 2);
      ctx.grid.style.setProperty("--szl", lv === 1 ? "clamp(90px,min(17vw,30vh),190px)" : "clamp(80px,min(14vw,25vh),165px)");
      ctx.grid.style.setProperty("--szp", lv === 1 ? "clamp(90px,min(42vw,20vh),170px)" : "clamp(80px,min(36vw,19vh),150px)");
      render = (c) =>
        '<span class="clrBall' + (c.dark ? " dark" : "") + (c.light ? " light" : "") + '" style="--c:' + c.c + '">' +
        '<i class="clrEye l"></i><i class="clrEye r"></i><i class="clrCheek l"></i><i class="clrCheek r"></i><i class="clrMouth"></i></span>';
      nameOf = (c) => c.n;
      colorOf = (c) => c.c;
      ask = U.josa(target.n, "을/를") + " 찾아요!";
      sayRight = target.n + "! 딩동댕!";
    } else {
      // 색+사물: 종류가 여러 색인 것 중에서 정답
      const kinds = ["heart", "heart", "book", "sq", "apple"];
      const kind = U.pick(kinds);
      const same = ctx.OBJ.filter((o) => o[3] === kind);
      const t = U.pick(same);
      // 빨강·주황 네모처럼 나란히 두면 헷갈리는 색은 같이 안 나옴
      const clash = (a, b) => [a, b].sort().join() === "orange,red" || [a, b].sort().join() === "orange,yellow";
      const others = U.sample(same.filter((o) => o !== t && !clash(o[1], t[1])), kind === "apple" ? 1 : 2);
      const sameColor = U.sample(ctx.OBJ.filter((o) => o[1] === t[1] && o[3] !== kind && !(kind === "apple" && o[2] === "토마토")), 4 - 1 - others.length);
      list = U.shuffle([t, ...others, ...sameColor]);
      target = t;
      ctx.grid.style.setProperty("--cl", list.length);
      ctx.grid.style.setProperty("--cp", 2);
      ctx.grid.style.setProperty("--szl", "clamp(64px,min(13vw,22vh),150px)");
      ctx.grid.style.setProperty("--szp", "clamp(64px,min(26vw,15vh),130px)");
      render = (o) => KP.E(o[0]);
      nameOf = (o) => ctx.C[o[1]].a + " " + o[2];
      colorOf = (o) => ctx.C[o[1]].c;
      ask = U.josa(nameOf(t), "을/를") + " 찾아요!";
      sayRight = nameOf(t) + "! 딩동댕!";
    }
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
    // "갈색을" 처럼 녹음 없는 조각: "갈색 찾아요!"
    const askV = nat(ask, nameOf(target) + " 찾아요!");
    ctx.say("🎨 " + ask, askV);
    const btns = ctx.choices(ctx.grid, list, {
      cls: lv < 3 ? "clrBtn" : "clrObj",
      render,
      right: (v) => v === target,
      // "이건 하얀색이에요." 처럼 녹음이 없는 말은 "이건 하얀색!"(이미 있는 조각)으로
      wrongMsg: (v) => nat("이건 " + U.josa(nameOf(v), "이에요/예요") + ". " + ask, "이건 " + nameOf(v) + "! " + ask, "이건 " + nameOf(v) + "! " + askV),
      onRight: async (v, b) => {
        self.splash(ctx, b, colorOf(v));
        b.classList.add("clrHappy");
        KP.voice.say(sayRight);
        await self.finish(ctx, colorOf(v), nameOf(v) + "!");
      },
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), askV);
  },
  /** 맞힌 판 마무리: 물감 칸 채우기 → 축하 → 다음 판 */
  async finish(ctx, color, msg) {
    ctx.score.add();
    ctx.round++;
    this.fill(ctx, ctx.filled + 1, color);
    await ctx.wait(900);
    // 물감 칸 7개가 다 차면 큰 축하 → 다음 판은 빈 칸부터
    const big = ctx.filled >= 7;
    if (big) {
      ctx.strip.classList.add("full");
      KP.audio.melody([["C5", 1], ["D5", 1], ["E5", 1], ["G5", 1], ["A5", 1], ["C6", 2]], { beat: 0.1, inst: "marimba", vol: 0.2 });
    }
    const ok = await ctx.win({ big, msg: big ? "{부름} 색깔 박사!" : msg, quiet: !big });
    if (big) this.fill(ctx, 0);
    if (ok) this.next(ctx);
  },
  /** 모두 찾기: 물건 6개 중 말한 색 3개 */
  all(ctx) {
    const U = KP.u;
    const self = this;
    const keys = ["red", "yellow", "blue", "green", "orange", "purple"];
    const k = U.pick(keys.filter((x) => x !== ctx.lastAll));
    ctx.lastAll = k;
    const col = ctx.C[k];
    // 헷갈리는 색(빨강·주황·분홍 / 보라·분홍)은 같이 안 나옴
    const near = { red: ["orange", "pink"], orange: ["red", "pink", "yellow", "brown"], yellow: ["orange"], purple: ["pink", "blue"], blue: ["purple"], green: [] }[k];
    const uniq = (pool, n) => {
      const out = [];
      for (const o of U.shuffle(pool)) if (out.length < n && !out.some((x) => x[0] === o[0])) out.push(o);
      return out;
    };
    const good = uniq(ctx.OBJ.filter((o) => o[1] === k), 3);
    const rest = uniq(ctx.OBJ.filter((o) => o[1] !== k && !near.includes(o[1])), 6 - good.length);
    const list = U.shuffle([...good, ...rest]);
    ctx.grid.style.setProperty("--cl", 3);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.style.setProperty("--szl", "clamp(64px,min(13vw,19vh),140px)");
    ctx.grid.style.setProperty("--szp", "clamp(64px,min(28vw,14vh),130px)");
    const ask = U.josa(col.n, "을/를") + " 모두 찾아요!";
    ctx.say("🎨 " + ask);
    ctx.grid.innerHTML = "";
    let got = 0;
    const btns = list.map((o, i) => {
      const b = U.el("button", "choice clrObj", KP.E(o[0]));
      b.style.setProperty("--i", i);
      if (o[1] === k) b.dataset.right = "1";
      ctx.tap(b, () => {
        if (got >= good.length || b.dataset.done) return;
        if (o[1] !== k) {
          b.classList.add("tried");
          return ctx.miss(b, "이건 " + ctx.C[o[1]].n + "! " + ask);
        }
        b.dataset.done = "1";
        b.classList.add("right", "clrHappy");
        self.splash(ctx, b, col.c);
        got++;
        KP.audio.note(KP.audio.SCALE[got * 2], { inst: "marimba", dur: 0.4, vol: 0.28 });
        KP.voice.say(U.NAT[got] + "!");
        if (got < good.length) return hint();
        ctx.hint(null);
        ctx.after(700, () => KP.voice.say(col.n + "! 딩동댕!"));
        ctx.after(700, () => self.finish(ctx, col.c, col.n + "!"));
      });
      ctx.grid.appendChild(b);
      return b;
    });
    const hint = () => ctx.hint(() => btns.find((b) => b.dataset.right && !b.dataset.done), ask);
    hint();
  },
});
