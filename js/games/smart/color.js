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
      .clrGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(14px,3vw,34px);padding:calc(var(--hz) + 10px) 14px 16px;position:relative;z-index:1}
      @media (max-aspect-ratio:1/1){.clrGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      /* 점토 탁자 위 흰 접시: 색은 고른 단색 그대로, 접시 두께와 탁자에 닿은 그림자만 (빛은 왼쪽 위) */
      .clrBtn{min-width:0;min-height:0;padding:clamp(8px,1.2vw,14px);border-radius:50%;background:#fff;box-shadow:0 6px 0 #e3d6bd,5px 13px 12px rgba(60,35,15,.3)}
      .clrBtn:active,.clrObj:active{transform:translateY(4px) scale(.93);box-shadow:0 2px 0 #e3d6bd,2px 5px 6px rgba(60,35,15,.3)}
      /* 들어오기: 접시가 놓이고 색 친구가 위에서 통통 떨어짐 (속 그림만 움직여 접시의 눌림·흔들림과 안 겹침) */
      .clrBall,.clrObj .e{pointer-events:none;animation:clrIn .6s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i)*80ms + 60ms)}
      @keyframes clrIn{0%{transform:translateY(-70vh) scale(.82,1.16)}52%{transform:translateY(0) scale(1.15,.8)}70%{transform:translateY(-16%) scale(.96,1.06)}86%{transform:translateY(0) scale(1.05,.95)}}
      /* 닿는 순간: 찰흙처럼 꾹 눌렸다 튐 */
      .clrPk .clrBall,.clrObj.clrPk .e{animation:clrSq .34s}
      @keyframes clrSq{0%{transform:scale(1.2,.72)}45%{transform:translateY(-9%) scale(.92,1.1)}75%{transform:scale(1.05,.95)}}
      /* 틀린 색 친구: 눈을 꼭 감고 '아니야' 입 */
      .clrNo .clrEye{height:4%;top:41%;border-radius:999px}
      .clrNo .clrEye::after{display:none}
      .clrNo .clrMouth{top:60%;height:0;border-radius:0}
      .clrObj.clrNo .e{animation:wig .4s 2}
      /* 맞힌 색 방울이 친구에게 날아감 → 친구가 그 색으로 빛남 */
      .clrGo{position:fixed;z-index:6;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:var(--c);box-shadow:inset -5px -6px 0 rgba(0,0,0,.13),inset 4px 5px 0 rgba(255,255,255,.35);pointer-events:none}
      .clrLit img.on{filter:drop-shadow(0 0 5px var(--c)) drop-shadow(0 0 12px var(--c))}
      .clrBtn.right{background:#d9ffe4;box-shadow:0 6px 0 #9fdcae,5px 13px 12px rgba(60,35,15,.3)}
      .clrBall{position:relative;display:block;width:var(--sz);height:var(--sz);border-radius:50%;background:var(--c);
        box-shadow:inset -10px -14px 0 rgba(0,0,0,.13), inset 10px 12px 0 rgba(255,255,255,.35)}
      .clrBall.light{box-shadow:inset -10px -14px 0 rgba(0,0,0,.08), inset 0 0 0 3px #e6e9f3}
      .clrEye{position:absolute;top:36%;width:13%;height:13%;border-radius:50%;background:#2f3a66}
      .clrEye::after{content:"";position:absolute;left:22%;top:18%;width:34%;height:34%;border-radius:50%;background:#fff}
      .clrEye.l{left:29%}.clrEye.r{right:29%}
      .clrEye{animation:clrBl 3.8s calc(var(--i)*-1.1s) infinite}
      @keyframes clrBl{0%,92%,100%{transform:none}95.5%{transform:scaleY(.1)}}
      .clrMouth{position:absolute;left:39%;width:22%;top:56%;height:11%;border:max(3px,.35vmin) solid #2f3a66;border-top:none;border-radius:0 0 999px 999px}
      .dark .clrEye{background:#fff}.dark .clrEye::after{background:#2f3a66}.dark .clrMouth{border-color:#fff}
      .clrCheek{position:absolute;top:52%;width:12%;height:7%;border-radius:50%;background:rgba(255,120,150,.45)}
      .clrCheek.l{left:17%}.clrCheek.r{right:17%}
      .clrHappy .clrMouth{height:17%;background:#ff7a8a}
      .clrHappy .clrEye{height:5%;top:40%;border-radius:999px 999px 0 0}
      .clrHappy .clrEye::after{display:none}
      .clrHappy{animation:clrHop .55s 2}
      @keyframes clrHop{30%{transform:translateY(-26px) rotate(-8deg) scale(1.08)}60%{transform:translateY(0) scale(1.08,.92)}}
      .clrObj{font-size:var(--sz);border-radius:30px;padding:clamp(10px,1.4vw,16px);background:#e3e9f6;box-shadow:0 6px 0 #b9c3d8,5px 13px 12px rgba(60,35,15,.3)}
      .clrObj.right{background:#d9ffe4;box-shadow:0 6px 0 #9fdcae,5px 13px 12px rgba(60,35,15,.3)}
      .clrStrip{flex:0 0 auto;display:flex;justify-content:center;gap:clamp(5px,1vw,10px);padding:0 10px clamp(8px,1.4vh,14px);position:relative;z-index:1;pointer-events:none}
      /* 물감 칸: 크림색 점토 팔레트에 패인 칸 7개 */
      .clrStrip{align-self:center;margin-bottom:clamp(8px,1.4vh,14px);padding:clamp(5px,.9vh,9px) clamp(10px,1.6vw,18px)!important;border-radius:999px;background:#fff7e3;box-shadow:0 5px 0 #dcc8a2,4px 10px 10px rgba(60,35,15,.26)}
      .clrStrip i{width:clamp(26px,min(4.6vw,5vh),42px);height:clamp(26px,min(4.6vw,5vh),42px);border-radius:50%;background:#efe2c6;box-shadow:inset 2px 3px 0 rgba(90,60,25,.2);transition:background .3s}
      .clrStrip i.on{background:var(--c);box-shadow:inset -3px -4px 0 rgba(0,0,0,.13),0 0 0 3px #fff;animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      /* 친구(코끼리)는 탁자 왼쪽 뒤에서 구경 — 보기 줄 위를 가리지 않게 */
      .clrOn .tbFr{left:16%;transition:left .35s,rotate .2s}
      @media (max-aspect-ratio:1/1){.clrOn .tbFr{left:22%}}
      /* 키 작은 가로 폰: 탁자 뒤 벽만큼 높이가 줄어 두 줄이 안 들어감 → 한 줄로 (여섯 개면 조금 작게) */
      @media (max-height:500px) and (min-aspect-ratio:1/1){
        .clrGrid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:auto;gap:clamp(8px,1.7vw,16px);padding-bottom:6px}
        .clrGrid:has(>:nth-child(5)){--sz:clamp(64px,min(10.6vw,30vh),110px)}
      }
      .clrStrip.full i{animation:clrHop .55s 2;animation-delay:calc(var(--k)*60ms)}
    `);
    ctx.fx = U.el("div", "clrFx");
    ctx.grid = U.el("div", "clrGrid");
    ctx.strip = U.el("div", "clrStrip");
    ctx.body.append(ctx.fx, ctx.grid, ctx.strip);
    // 점토 탁자(공용): 벽·탁자·구경하는 친구. 색 문제라 보기는 흰 접시 위 단색 그대로
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "elephant" });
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
    // 보기에 손이 닿는 순간: 꾹 눌렸다 튀고 제 소리 (고르기·정답과 무관한 꾸밈)
    ctx.grid.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".choice");
      if (!b || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "clrPk");
      KP.audio.note(KP.audio.SCALE[2 + ((+b.style.getPropertyValue("--i") || 0) % 6) * 2], { inst: "marimba", dur: 0.14, vol: 0.13 });
    });
    ctx.stage.classList.add("clrOn");
    ctx.stage.querySelector(".tbWall").style.backgroundImage = "url(assets/play-clay/table/wall-more.webp)";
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
    // 정답 직후 나갔다 오면 친구가 놀란 그림·색 빛·갸웃으로 남던 것 → 처음 자세로 (되돌리는 타이머는 나갈 때 지워짐)
    ctx.tb.pose("wait");
    ctx.tb.el.classList.remove("clrLit");
    ctx.tb.el.style.rotate = "";
    ctx.fx.innerHTML = "";
    ctx.stage.querySelectorAll(".clrGo").forEach((e) => e.remove());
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
  /** 친구가 놀라며 폴짝 (정답·칸이 다 찼을 때) */
  cheer(ctx, big) {
    const T = ctx.tb;
    T.pose(big ? "yum" : "wow");
    T.hop();
    if (big) ctx.after(420, T.hop);
    ctx.cancel(ctx.cheerT);
    ctx.cheerT = ctx.after(big ? 2200 : 1300, () => T.pose("wait"));
  },
  /** 들어오는 소리: 색 친구가 접시에 통통 */
  land(ctx, n) {
    const A = KP.audio;
    for (let i = 0; i < n; i++) ctx.after(i * 80 + 370, () => A.note(A.SCALE[[0, 2, 4, 5, 7, 9][i % 6]], { inst: "marimba", dur: 0.1, vol: 0.08 }));
  },
  /** 틀린 보기: 색 친구는 '아니야' 얼굴, 구경하던 친구는 갸웃 */
  nope(ctx, b) {
    const el = ctx.tb.el;
    b.classList.add("clrNo");
    el.style.rotate = "-9deg";
    ctx.after(380, () => (el.style.rotate = "8deg"));
    ctx.after(760, () => (el.style.rotate = ""));
    ctx.after(950, () => b.classList.remove("clrNo"));
  },
  /** 맞힌 색 방울이 친구에게 날아가 쏙 → 친구가 그 색으로 반짝 (기다리던 시간 안에서) */
  feed(ctx, b, color) {
    const U = KP.u,
      T = ctx.tb;
    const r = b.getBoundingClientRect(),
      d = U.el("div", "clrGo");
    d.style.cssText = "left:" + (r.left + r.width / 2) + "px;top:" + (r.top + r.height / 2) + "px;--c:" + color;
    ctx.stage.appendChild(d);
    T.fly(d, T.at(0.5, 0.5), { ms: 430, arc: 80, scale: 0.6, fade: true });
    ctx.after(430, () => {
      d.remove();
      T.el.style.setProperty("--c", color);
      T.el.classList.add("clrLit");
      T.pose("yum");
      T.hop();
      KP.audio.sfx("pop");
    });
    ctx.cancel(ctx.litT);
    ctx.litT = ctx.after(1300, () => T.el.classList.remove("clrLit"));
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
      ctx.grid.style.setProperty("--szl", lv === 1 ? "clamp(90px,min(17vw,30vh),190px)" : "clamp(80px,min(14vw,19vh),165px)");
      ctx.grid.style.setProperty("--szp", lv === 1 ? "clamp(90px,min(42vw,16.5vh),170px)" : "clamp(80px,min(36vw,16.5vh),150px)");
      render = (c) =>
        '<span class="clrBall' + (c.dark ? " dark" : "") + (c.light ? " light" : "") + '" style="--c:' + c.c + '">' +
        '<i class="clrEye l"></i><i class="clrEye r"></i><i class="clrCheek l"></i><i class="clrCheek r"></i><i class="clrMouth"></i></span>';
      nameOf = (c) => c.n;
      colorOf = (c) => c.c;
      ask = U.josa(target.n, "을/를") + " 찾아요!";
      sayRight = target.n + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]; // 칭찬 돌려 쓰기(모두 녹음된 말)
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
      sayRight = nameOf(t) + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5];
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
        ctx.clrDone = true;
        self.splash(ctx, b, colorOf(v));
        b.classList.add("clrHappy");
        self.cheer(ctx);
        self.feed(ctx, b, colorOf(v));
        const said = KP.voice.say(sayRight);
        await self.finish(ctx, colorOf(v), nameOf(v) + "!", said);
      },
    });
    this.land(ctx, list.length);
    ctx.clrDone = false;
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => !ctx.clrDone && b.classList.contains("tried") && self.nope(ctx, b)));
    ctx.hint(() => btns.find((b) => b.dataset.right), askV);
  },
  /** 맞힌 판 마무리: 물감 칸 채우기 → 축하 → 다음 판 */
  async finish(ctx, color, msg, said) {
    ctx.score.add();
    ctx.round++;
    this.fill(ctx, ctx.filled + 1, color);
    await ctx.wait(900);
    // 물감 칸 7개가 다 차면 큰 축하 → 다음 판은 빈 칸부터
    const big = ctx.filled >= 7;
    if (big) {
      ctx.strip.classList.add("full");
      this.cheer(ctx, true);
      KP.audio.melody([["C5", 1], ["D5", 1], ["E5", 1], ["G5", 1], ["A5", 1], ["C6", 2]], { beat: 0.1, inst: "marimba", vol: 0.2 });
    }
    const ok = await ctx.win({ big, msg: big ? "{부름} 색깔 박사!" : msg, quiet: !big });
    if (big) this.fill(ctx, 0);
    if (!ok) return;
    // "초록색! 딩동댕!"이 아직 나오는 중이면 끝까지 듣고 다음 문제 (음성이 늦게 뜬 날 끝의 "댕"이 다음 말에 잘렸음 — 실제 음성으로 잼). 이미 끝났으면 기다림 없음
    const sess = ctx._session;
    if (said) await Promise.race([said, ctx.wait(1500)]);
    if (ctx._active && ctx._session === sess) this.next(ctx);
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
          self.nope(ctx, b);
          return ctx.miss(b, "이건 " + ctx.C[o[1]].n + "! " + ask);
        }
        b.dataset.done = "1";
        b.classList.add("right", "clrHappy");
        self.splash(ctx, b, col.c);
        self.cheer(ctx);
        self.feed(ctx, b, col.c);
        got++;
        KP.audio.note(KP.audio.SCALE[got * 2], { inst: "marimba", dur: 0.4, vol: 0.28 });
        KP.voice.say(U.NAT[got] + "!");
        if (got < good.length) return hint();
        ctx.hint(null);
        ctx.after(700, () => self.finish(ctx, col.c, col.n + "!", KP.voice.say(col.n + "! 딩동댕!")));
      });
      ctx.grid.appendChild(b);
      return b;
    });
    const hint = () => ctx.hint(() => btns.find((b) => b.dataset.right && !b.dataset.done), ask);
    this.land(ctx, list.length);
    hint();
  },
});
