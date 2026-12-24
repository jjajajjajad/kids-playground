/* 숫자 기차 — 기관차 뒤에 숫자 객차를 순서대로 끌어 이어 붙이기
   1단계: 1~3 차례로 잇기 (숫자 + 점 개수 함께 보임)
   2단계: 1~5 차례로 잇기 (숫자 + 점)
          1·2단계 판 셋 중 하나쯤은 앞 칸(1, 또는 1·2)이 이미 붙어 있어 그다음 숫자부터 이어요(시작 숫자 변화, 이을 칸 수는 같음)
   3단계: 1~10 기차에서 빈 칸 4개 채우기 (숫자만, 앞뒤 숫자 보고 추리)
          — 3단계에 처음 들어오면 첫 2판은 디딤판: 1~6 기차에 빈 칸 2개 (점도 보임)
   2차 보강:
     · 2단계 판 셋 중 하나(앞 칸 붙은 판과 겹치지 않게)는 '빈 칸 하나 추리': 1~5 기차에 빈 칸 1개, 카드 3장(맞는 것 1 + 헷갈리는 것 2) — 3단계 디딤
     · 3단계(디딤판 뒤) 판 종류가 돌아가며 바뀜: 보통(빈 칸 4) → 헷갈리는 카드 1장 더(끝 카드가 저절로 맞지 않게) → 거꾸로 기차(10, 9, 8 … 1)
     · 다 이은 뒤 출발 연출(약 5초)은 둘째 판부터 화면을 누르면 건너뜀
   3차 보강(2026-12-24):
     · 판마다 다른 기차(동물·과일·공룡·바다·꽃·우주) — 배경·기관차 색·승객이 바뀌고, 칸을 붙일 때마다 승객이 바로 타요
     · 놓을 곳은 손가락이 아니라 '끌고 온 칸의 가운데'에서 가장 가까운 빈 칸 (칸 옆쪽을 잡고 끌면 옆 빈 칸에 놓은 걸로 되어 틀리던 문제)
     · 한 판에 두 번 틀리면 들어갈 칸 카드가 두근두근
   칸 크기(--cw)는 무대 폭에 맞춰 계산 → 한 줄에 다 들어가게. 너무 좁으면(폰 세로) 반씩 2줄(5+5)로 나눔
   다 이으면 동물 승객이 창문에서 손을 흔들고 기차가 칙칙폭폭 달려 나간다. */
"use strict";
KP.game({
  id: "train",
  icon: "🚂",
  name: "숫자 기차",
  cat: "study",
  levels: 3,
  hardMiss: 3, // 한 판에 3~5칸을 잇는 놀이 — 3번 넘게 틀린 판만 '힘든 판'으로 셈
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("train", `
      .trWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 10px 14px;gap:8px;overflow:hidden;--cw:clamp(62px,8.2vw,104px)}
      .trWrap{background:var(--bg,none);border-radius:22px;transition:background .3s}
      .trScene{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
      .trScene span{position:absolute;font-size:clamp(34px,5vw,62px);line-height:1;opacity:.75}
      .trWrap>.trTrack,.trWrap>.trTray{z-index:1}
      .trTray{position:relative}
      .trTray .trCar.help{box-shadow:0 0 0 7px var(--sun),inset 0 -6px 0 rgba(0,0,0,.14)}
      .trTray .trCar.help .trN{animation:trPulse .9s ease-in-out infinite}
      .trWrap.big{--cw:clamp(76px,13vw,128px)}
      .trTrain.split{justify-content:flex-start}
      .trWrap.tight{padding-left:2px;padding-right:2px}
      .trTrain.split .trCar,.trTrain.split .trSlot{margin:0 1px}
      .trTrain.split .trLoco{font-size:var(--cw);width:var(--cw)}
      .trTrain.split .trLink{left:-4px;width:5px}
      .trTrack{width:100%;display:flex;justify-content:center;position:relative}
      .trTrain{position:relative;z-index:0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;row-gap:16px;max-width:100%;transition:transform 2.6s cubic-bezier(.55,0,.75,.4)}
      .trTrain.enter{animation:trEnter 1.1s cubic-bezier(.2,.9,.3,1)}
      @keyframes trEnter{from{transform:translateX(70vw)}}
      .trTrain.go{transform:translateX(-140vw)}
      .trUnit{position:relative;padding-bottom:calc(var(--cw)*.2)}
      .trUnit:after{content:"";position:absolute;left:-3px;right:-3px;bottom:2px;height:6px;border-radius:3px;background:#9a7b5b;box-shadow:0 5px 0 #d8c3a4}
      .trLoco{font-size:calc(var(--cw)*1.25);line-height:.9;display:flex;align-items:flex-end;justify-content:center;width:calc(var(--cw)*1.25);margin-right:2px}
      .trLoco .e{transform:scaleX(var(--flip,1))}
      .trTrain.go .trLoco,.trTrain.chug .trLoco{animation:trBob .3s infinite}
      .trTrain.go .trCar,.trTrain.chug .trCar{animation:trBob .3s infinite;animation-delay:calc(var(--k,0)*40ms)}
      @keyframes trBob{50%{transform:translateY(-3px)}}
      .trCar{width:var(--cw);height:calc(var(--cw)*.78);border-radius:14px 14px 8px 8px;position:relative;margin:0 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;box-shadow:inset 0 -6px 0 rgba(0,0,0,.14);background:var(--c,#ff7452)}
      .trCar:before,.trCar:after{content:"";position:absolute;bottom:calc(var(--cw)*-.16);width:calc(var(--cw)*.24);height:calc(var(--cw)*.24);border-radius:50%;background:radial-gradient(circle,#ddd 0 26%,#3b4160 28%);}
      .trCar:before{left:14%}.trCar:after{right:14%}
      .trN{font-size:calc(var(--cw)*.46);line-height:1;text-shadow:0 3px 0 rgba(0,0,0,.18)}
      .trDots{display:flex;gap:2px;flex-wrap:wrap;justify-content:center;max-width:90%;margin-top:2px}
      .trDots i{width:calc(var(--cw)*.1);height:calc(var(--cw)*.1);border-radius:50%;background:#fff;opacity:.95}
      .trLink{position:absolute;left:-7px;top:62%;width:8px;height:5px;background:#555b7a;border-radius:2px}
      .trSlot{width:var(--cw);height:calc(var(--cw)*.78);margin:0 3px;border-radius:14px 14px 8px 8px;border:4px dashed rgba(47,58,102,.3);background:rgba(255,255,255,.6);display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.42);color:rgba(47,58,102,.35);box-sizing:border-box}
      .trSlot.next{border-color:var(--cat);color:var(--cat);animation:trPulse 1.4s ease-in-out infinite}
      @keyframes trPulse{50%{transform:scale(1.06)}}
      .trCar.fresh{animation:popIn .35s}
      .trPass{position:absolute;left:50%;top:0;transform:translate(-50%,-62%);font-size:calc(var(--cw)*.55);line-height:1;z-index:-1;animation:trPeek .5s backwards cubic-bezier(.2,1.5,.4,1);animation-delay:calc(var(--k,0)*90ms)}
      .trTrain:not(.split) .trPass{font-size:calc(var(--cw)*.64);transform:translate(-50%,-84%)}
      .trWave{position:absolute;right:-18%;top:-6%;font-size:.5em;transform-origin:70% 90%;animation:trWave .5s ease-in-out infinite alternate}
      @keyframes trPeek{from{transform:translate(-50%,10%)}}
      @keyframes trWave{from{transform:rotate(-20deg)}to{transform:rotate(25deg)}}
      .trTray{display:flex;gap:clamp(10px,2.2vw,22px);justify-content:center;flex-wrap:wrap;align-items:center;min-height:calc(var(--tw)*.8);--tw:clamp(84px,11vw,120px);max-width:min(100%,760px)}
      .trTray .trCar{--cw:var(--tw);margin:0 0 calc(var(--tw)*.16)}
      .trSmoke{position:absolute;font-size:calc(var(--cw)*.5);opacity:0;pointer-events:none;animation:trSmoke 1.2s ease-out forwards}
      @keyframes trSmoke{0%{opacity:.9;transform:translate(0,0) scale(.5)}100%{opacity:0;transform:translate(30px,-80px) scale(1.4)}}
    `);
    ctx.COLORS = ["#ff7452", "#ffb020", "#2fb466", "#2f95f5", "#8a63ee", "#ff5d8f", "#16b5b0", "#f27d2c", "#5c7cfa", "#e8590c"];
    // 기차 종류: 승객·배경·기관차 색(hue)·배경 장식 [그림, 왼쪽 %, 위 %]
    ctx.THEMES = [
      { name: "동물", who: ["🐶", "🐱", "🐰", "🐻", "🐼", "🐨", "🐯", "🦁", "🐷", "🐸", "🐵", "🦊"], bg: "linear-gradient(#dff3ff 0 55%,#d6f2c4 55%)", hue: 0, deco: [["🌳", 3, 78], ["🌳", 90, 74], ["☁️", 22, 3], ["☁️", 70, 5]] },
      { name: "과일", who: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍑", "🍒", "🍍", "🍋"], bg: "linear-gradient(#fff3d6 0 55%,#e3f0b8 55%)", hue: 80, deco: [["🌻", 3, 78], ["🌻", 91, 76], ["☀️", 80, 3], ["☁️", 16, 4]] },
      { name: "공룡", who: ["🦖", "🦕", "🥚"], bg: "linear-gradient(#ffe6cc 0 55%,#cfe6a8 55%)", hue: 200, deco: [["🌴", 3, 74], ["🌴", 90, 78], ["🌋", 78, 2]] },
      { name: "바다", who: ["🐠", "🐙", "🦀", "🐳", "🐬", "🐢", "🐟", "🐡"], bg: "linear-gradient(#d3efff 0 45%,#a9dcf7 45% 70%,#f6e3b4 70%)", hue: 160, deco: [["⛵", 80, 3], ["🐚", 5, 76], ["☁️", 18, 3]] },
      { name: "꽃", who: ["🌷", "🌻", "🌹", "🌸", "🌼", "🌺"], bg: "linear-gradient(#ffe9f3 0 55%,#d9f2c9 55%)", hue: 290, deco: [["🦋", 14, 5], ["🐝", 82, 6], ["🌳", 91, 76]] },
      { name: "우주", who: ["🚀", "🛸", "🪐", "🌍", "🌙", "⭐"], bg: "linear-gradient(#cfd3ff,#e9dcff)", hue: 230, deco: [["⭐", 10, 6], ["🌙", 86, 4], ["⭐", 60, 2], ["🪐", 3, 60]] },
    ];
    ctx.wrap = U.el("div", "trWrap");
    ctx.track = U.el("div", "trTrack");
    ctx.train = U.el("div", "trTrain");
    ctx.track.appendChild(ctx.train);
    ctx.tray = U.el("div", "trTray");
    ctx.scene = U.el("div", "trScene");
    ctx.wrap.style.position = "relative";
    ctx.wrap.append(ctx.scene, ctx.track, ctx.tray);
    ctx.body.appendChild(ctx.wrap);
    // 출발 연출 건너뛰기 (finish 가 ctx.trSkip 을 걸어 둔 동안만)
    ctx.wrap.addEventListener("pointerdown", () => ctx.trSkip && ctx.trSkip());
    ctx.round = 0;
    ctx.token = 0;
    // 화면을 돌리면 칸 크기·줄 나눔만 다시 맞춤 (판은 그대로)
    let rt = null;
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (rt) ctx.cancel(rt);
      rt = ctx.after(250, () => this.fit(ctx));
    });
  },
  /** 칸 크기 맞추기: 기관차 + 칸 total 개가 한 줄에 들어가는 가장 큰 크기. 50px 보다 작아지면 반씩 2줄.
      2줄일 때는 '촘촘' 배치(좌우 여백 10→2px, 칸 사이 6→2px, 기관차 1.25→1칸)로 칸을 키움
      — 폰 세로(390)에서 10칸 기차 칸이 48→56px (끌어 놓기 쉽게) */
  fit(ctx) {
    const total = ctx.total || 0;
    ctx.wrap.classList.remove("tight");
    const W = ctx.track.clientWidth;
    if (!total || !W) return;
    const lv = ctx.level;
    const max = lv === 1 ? 128 : 104;
    // 칸 하나 = cw + 여백 g, 기관차 = L칸 + 2px
    const room = (per, w, g, L) => (w - 8 - per * g) / (per + L);
    let per = total,
      g = 6,
      L = 1.25,
      cw = Math.min(max, room(total, W, g, L));
    if (cw < 50) {
      per = Math.ceil(total / 2);
      g = 2;
      L = 1;
      cw = Math.min(max, room(per, W + 16, g, L)); // tight: 좌우 여백이 8px씩 늘어남
    }
    cw = Math.floor(Math.max(44, cw));
    const split = per < total;
    ctx.wrap.classList.toggle("tight", split);
    ctx.wrap.style.setProperty("--cw", cw + "px");
    ctx.train.classList.toggle("split", split);
    const lw = cw * L + 2;
    ctx.train.style.width = split ? Math.ceil(lw + per * (cw + g)) + 1 + "px" : "";
    // 둘째 줄 첫 칸은 기관차 폭만큼 들여서 윗줄 칸 아래에 맞춤
    (ctx.units || []).forEach((u) => (u.style.marginLeft = split && +u.dataset.pos === per + 1 ? lw + "px" : ""));
  },
  start(ctx) {
    ctx.round = 0;
    ctx.l3n = 0; // 3단계 디딤판 판 수 (열 때마다 처음 2판)
    ctx.lastPre = -1; // 열고 첫 판은 늘 1부터
    ctx.themeBag = [];
    this.next(ctx);
  },
  car(ctx, n, dots) {
    const U = KP.u;
    const c = U.el("div", "trCar", '<span class="trN">' + n + "</span>" + (dots ? '<span class="trDots">' + "<i></i>".repeat(n) + "</span>" : ""));
    c.style.setProperty("--c", ctx.COLORS[(n - 1) % ctx.COLORS.length]);
    c.dataset.n = n;
    return c;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const tok = ++ctx.token;
    // 3단계 첫 2판(이번에 연 뒤)은 디딤판: 1~6 에 빈 칸 2개 + 점
    if (lv < 3) ctx.l3n = 0;
    const step = lv === 3 && (ctx.l3n || 0) < 2;
    if (lv === 3) ctx.l3n = (ctx.l3n || 0) + 1;
    let seq = lv < 3; // 차례로 잇기
    // 1·2단계: 가끔 앞 칸이 이미 붙어 있음 → 2(또는 3)부터 이어 붙이기. 연달아 두 번은 안 함
    let pre = 0;
    if (seq && !ctx.lastPre && U.rand(3) === 0) pre = lv === 1 ? 1 : 1 + U.rand(2);
    // 2단계 빈 칸 하나 추리 판 (앞 칸 붙은 판이 아닐 때, 판 셋 중 하나)
    if (lv === 2) ctx.l2n = (ctx.l2n || 0) + 1;
    const one = lv === 2 && !pre && ctx.l2n % 3 === 0;
    if (one) seq = false;
    ctx.lastPre = pre;
    // 3단계 판 종류: 0 보통 · 1 헷갈리는 카드 · 2 거꾸로 (디딤판 뒤부터 돌아가며)
    const kind = lv === 3 && !step ? (ctx.l3n - 3) % 3 : 0;
    const rev = kind === 2;
    const total = step ? 6 : [3, 5, 10][lv - 1] + pre;
    const dots = lv < 3 || step;
    ctx.wrap.classList.toggle("big", lv === 1);
    ctx.train.style.transition = "none"; // 떠난 자리에서 미끄러져 돌아오지 않게
    ctx.train.className = "trTrain";
    ctx.train.style.transform = "";
    ctx.train.innerHTML = "";
    ctx.tray.innerHTML = "";
    void ctx.train.offsetWidth;
    ctx.train.style.transition = "";
    ctx.train.classList.add("enter");
    A.sfx("whoosh");

    // 이번 기차 종류 (여섯 가지를 다 돌고 나서 다시, 같은 기차 연달아 없음)
    if (!ctx.themeBag.length) {
      ctx.themeBag = U.shuffle([...ctx.THEMES]);
      if (ctx.themeBag[0] === ctx.theme) ctx.themeBag.push(ctx.themeBag.shift());
    }
    const theme = (ctx.theme = ctx.themeBag.shift());
    ctx.wrap.style.setProperty("--bg", theme.bg);
    ctx.scene.innerHTML = theme.deco.map((d) => '<span style="left:' + d[1] + "%;top:" + d[2] + '%">' + KP.E(d[0]) + "</span>").join("");
    let crowd = [];
    /** 승객 한 명 태우기 */
    const board = (u) => {
      const car = u.querySelector(".trCar");
      if (!car || car.querySelector(".trPass")) return false;
      if (!crowd.length) crowd = U.shuffle([...theme.who]);
      const p = U.el("span", "trPass", KP.E(crowd.pop()));
      car.appendChild(p);
      return true;
    };

    const loco = U.el("div", "trUnit trLoco", KP.E("🚂"));
    loco.firstChild.style.filter = theme.hue ? "hue-rotate(" + theme.hue + "deg)" : "";
    ctx.train.appendChild(loco);
    const units = []; // [{n, el(unit), slot|car}]
    let blanks;
    if (seq) blanks = new Set(Array.from({ length: total - pre }, (_, i) => i + 1 + pre));
    else {
      // 빈 칸: 맨 앞 칸(보통 1, 거꾸로 기차는 10)은 늘 보이게
      blanks = new Set(U.sample(Array.from({ length: total - 1 }, (_, i) => (rev ? i + 1 : i + 2)), one ? 1 : step ? 2 : 4));
    }
    // 헷갈리는 카드: 빈 칸 숫자가 아닌 것 (2단계 추리 판 2장, 3단계 '헷갈리는 카드' 판 1장)
    const decoys = one ? U.sample([1, 2, 3, 4, 5, 6].filter((x) => !blanks.has(x)), 2) : kind === 1 ? U.sample(Array.from({ length: total }, (_, i) => i + 1).filter((x) => !blanks.has(x)), 1) : [];
    for (let k = 1; k <= total; k++) {
      const n = rev ? total + 1 - k : k; // 거꾸로 기차: 앞에서부터 10, 9, 8 …
      const u = U.el("div", "trUnit");
      u.style.setProperty("--k", n);
      const inner = blanks.has(n) ? U.el("div", "trSlot", "?") : this.car(ctx, n, dots);
      inner.appendChild(U.el("span", "trLink"));
      u.appendChild(inner);
      u.dataset.n = n;
      u.dataset.pos = k; // 화면에서 몇 번째 칸인지 (2줄 나눔용)
      units.push(u);
      if (!seq || !blanks.has(n)) ctx.train.appendChild(u);
    }
    const unitOf = (n) => units.find((u) => +u.dataset.n === n);
    ctx.total = total;
    ctx.units = units;
    this.fit(ctx);
    // 차례로 잇기: 다음 칸만 보여 줌
    let nextN = pre + 1;
    const showNext = () => {
      const u = unitOf(nextN);
      if (!u) return;
      ctx.train.appendChild(u);
      u.firstChild.classList.add("next");
    };
    if (seq) showNext();
    else units.forEach((u) => blanks.has(+u.dataset.n) && u.firstChild.classList.add("next"));

    // 앞 칸이 붙어 있는 판: "하나! 둘! 다음은 뭐가 올 차례일까?" — 모두 자연 음성 조각
    const preSay = Array.from({ length: pre }, (_, i) => U.NAT[i + 1] + "!").join(" ") + " 다음은 뭐가 올 차례일까?";
    // 거꾸로 기차: "열! 아홉! 여덟! 빈 칸에 들어갈 숫자를 찾아요!" — 모두 자연 음성 조각
    ctx.say(seq ? (pre ? preSay : "기차 칸을 1부터 순서대로 이어 주세요!") : rev ? "열! 아홉! 여덟! 빈 칸에 들어갈 숫자를 찾아요!" : "빈 칸에 어떤 숫자가 들어갈까요? 기차를 이어 주세요!");
    // 디딤판(끌 것 2개·빈 칸 2개): 첫 카드를 아무 칸에 놓아도 반은 맞고 나머지는 저절로 맞음 → 열쇠 별 없음
    if (step) ctx.fewChoice();

    const openSlots = () => units.filter((u) => u.isConnected && u.firstChild.classList.contains("trSlot"));
    let wrong = 0; // 이번 판에 틀린 횟수
    /** 끌고 있는 칸의 가운데에서 가장 가까운 빈 칸 하나 (KP.drag 는 손가락 자리로 고름 → 칸 옆쪽을 잡으면 옆 칸으로 잘못 봄) */
    const nearSlot = (c) => {
      const all = openSlots();
      if (all.length < 2 || !c.classList.contains("dragging") || !c.style.transform) return all;
      const p = U.center(c);
      return all.sort((a, b) => U.dist(p.x, p.y, U.center(a).x, U.center(a).y) - U.dist(p.x, p.y, U.center(b).x, U.center(b).y)).slice(0, 1);
    };
    const cars = U.shuffle([...blanks, ...decoys.map((d) => -d)]).map((v, k) => {
      const n = Math.abs(v),
        fake = v < 0; // 헷갈리는 카드(어느 빈 칸에도 안 맞음)
      const c = this.car(ctx, n, dots);
      c.classList.add("item");
      c.style.animation = "itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)";
      c.style.animationDelay = 300 + k * 70 + "ms";
      if (fake) c.dataset.fake = "1";
      ctx.tray.appendChild(c);
      const d = KP.drag(c, {
        targets: () => nearSlot(c),
        pad: 46, // 칸 옆쪽을 잡고 끌어도 놓이게(가장 가까운 빈 칸 하나만 보므로 넓혀도 헷갈리지 않음)
        accept: (u) => !fake && +u.dataset.n === n,
        onReject: (u) => {
          const want = +u.dataset.n;
          // 두 번 틀리면 이 칸에 맞는 카드가 두근두근 (다음 칸을 맞히면 사라짐)
          const help = ++wrong >= 2;
          if (help) cars.forEach((x) => x.classList.toggle("help", +x.dataset.n === want && !x.dataset.fake));
          if (seq) {
            // "하나! 둘! 다음은 뭐가 올 차례일까?" — 모두 자연 음성 조각
            const cnt = Array.from({ length: want - 1 }, (_, i) => U.NAT[i + 1] + "!").join(" ");
            ctx.miss(u, want === 1 ? "맨 처음은 1이에요. 1을 찾아볼까?" : cnt + " 다음은 뭐가 올 차례일까?");
          } else {
            // 말로만 나감 → 숫자는 글자로 끊어 말하기(자연 음성 조각): "일곱! 아홉! 빈 칸에 들어갈 숫자를 찾아요!"
            // 화면에서 빈 칸 왼쪽·오른쪽 숫자 (거꾸로 기차는 왼쪽이 더 큰 수)
            const L = rev ? want + 1 : want - 1,
              R = rev ? want - 1 : want + 1;
            ctx.miss(u, U.NAT[L] + "! " + (R >= 1 && R <= total ? U.NAT[R] + "! 빈 칸에 들어갈 숫자를 찾아요!" : "다음은 뭐가 올 차례일까?"));
          }
          if (help) ctx._stuck = 0; // 카드가 빛나 알려 주니, 다른 칸을 가리킬 수 있는 빠른 손가락 힌트는 겹치지 않게
        },
        onDrop: (u) => {
          if (!u) return;
          d.lock();
          c.remove();
          cars.forEach((x) => x.classList.remove("help"));
          const car = this.car(ctx, n, dots);
          car.classList.add("fresh");
          car.appendChild(U.el("span", "trLink"));
          u.innerHTML = "";
          u.appendChild(car);
          if (!ctx.train.classList.contains("split")) board(u); // 두 줄 기차(폰 세로)는 윗줄 숫자를 가리므로 다 이은 뒤에
          A.sfx("snap");
          A.note(A.SCALE[Math.min(n - 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.4, vol: 0.3 });
          KP.voice.say(U.NAT[n] + "!");
          blanks.delete(n);
          if (seq) {
            nextN++;
            showNext();
          }
          if (!blanks.size) {
            // 남은 헷갈리는 카드는 쏙 사라짐
            cars.forEach((x) => {
              if (!x.isConnected) return;
              x.style.transition = "opacity .3s";
              x.style.opacity = "0";
              x.style.pointerEvents = "none";
            });
            finish();
          } else hint();
        },
      });
      return c;
    });
    const hint = () => {
      const want = seq ? nextN : rev ? Math.max(...blanks) : Math.min(...blanks);
      const c = cars.find((x) => +x.dataset.n === want && !x.dataset.fake);
      ctx.hint(() => c, seq ? (want === 1 ? "1번 칸을 끌어서 기차 뒤에 붙여요!" : U.NAT[want - 1] + " 다음은 몇일까? 찾아서 붙여요!") : "빈 칸에 들어갈 숫자를 찾아요!");
    };
    hint();

    const finish = async () => {
      ctx.hint(null);
      await ctx.wait(450);
      if (tok !== ctx.token) return;
      // 승객 태우기
      units.forEach((u, i) => {
        board(u);
        const p = u.querySelector(".trPass");
        p.style.setProperty("--k", i);
        if (theme.name === "동물") p.appendChild(U.el("span", "trWave", KP.E("👋")));
      });
      A.sfx("pop");
      // 둘째 판부터: 화면을 누르면 출발 연출 건너뛰기
      let skipped = false;
      const skip = ctx.round > 0 ? new Promise((r) => (ctx.trSkip = () => ((skipped = true), r()))) : new Promise(() => {});
      const pause = (ms) => (skipped ? Promise.resolve() : Promise.race([ctx.wait(ms), skip]));
      // 다 함께 세기 (1~5까지만 빠르게 세고, 10칸이면 마지막 숫자만)
      ctx.say(theme.name === "동물" ? "칙칙폭폭! 친구들이 탔어요. 출발!" : "칙칙폭폭! " + theme.name + " 기차! 출발!");
      await pause(1600);
      if (tok !== ctx.token) return;
      // 기적 소리 + 출발
      A.tone(660, { dur: 0.45, vol: 0.16, type: "triangle" });
      A.tone(830, { dur: 0.45, vol: 0.12, type: "triangle", when: 0.02 });
      ctx.train.classList.add("chug");
      let k = 0;
      const steam = ctx.every(260, () => {
        A.noise({ dur: 0.12, vol: 0.06 + (k % 2) * 0.03, bp: 700, q: 1 });
        k++;
        if (k % 3 === 0) {
          const r = loco.getBoundingClientRect(),
            w = ctx.wrap.getBoundingClientRect();
          const s = U.el("span", "trSmoke", KP.E("☁️"));
          s.style.left = r.left - w.left + r.width * 0.3 + "px";
          s.style.top = r.top - w.top - 10 + "px";
          ctx.wrap.appendChild(s);
          ctx.after(1300, () => s.remove());
        }
      });
      await pause(700);
      if (tok !== ctx.token) return;
      ctx.train.classList.add("go");
      if (!skipped) KP.voice.say("칙칙폭폭! 칙칙폭폭!");
      await pause(2400);
      ctx.trSkip = null;
      ctx.cancel(steam);
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 기관사 최고!" : "기차 완성!" });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});
