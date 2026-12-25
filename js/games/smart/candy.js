/* 사탕 가게 — 말한 색 사탕을 끌어서 유리병에 담아요. 병에 사탕이 차곡차곡 차올라요.
   1단계: 2가지 색 중 말한 색 사탕 모두(2~4개, 앞 판과 다른 수) / 2단계: 3~4가지 색 중 말한 색 모두(3~4개)
   3단계: "빨간 사탕 3개!" — 개수까지 맞춰 담기(말한 색이 더 많이 섞여 있음)
   2단계부터: 말한 색이 빨강·주황·분홍 중 하나면 나머지 둘은 같이 안 나옴(3~4세에 헷갈리는 색)
   손님이 진열대 뒤에서 사탕을 주문(말풍선 = 색, 3단계는 개수도) → 다 담으면 병이 손님 앞으로 폴짝.
   첫 판과 3판마다: 뚜껑이 뽕 열리며 사탕이 손님 입으로 쏙(콕 누르면 건너뜀)
   그림 assets/candy: jar(뒤) → 사탕 → jar-front(앞) 순서로 겹침. 사탕 c-<색>.webp 는 아래 COL 의 색값 그대로 물들인 것
   (색을 바꾸면 tools/out/newgames4/b2-crocandy/bake.py 의 COL 도 바꿔 다시 굽기). 손님은 assets/pizza·icecream 것 */
"use strict";
KP.game({
  id: "candy",
  icon: "🍭",
  name: "사탕 가게",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const D = "assets/candy/";
    KP.css("candy", `
      .cdStage{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#e2a564}
      .cdStage img{-webkit-user-drag:none;pointer-events:none}
      .cdWall,.cdTable{position:absolute;left:0;right:0;background-image:url(${D}bg.webp);background-repeat:no-repeat;pointer-events:none}
      .cdWall{top:0;height:var(--hz)}
      .cdTable{top:var(--hz);bottom:0;z-index:2}
      /* 손님: 앞발을 진열대에 올림 */
      .cdGuest{--g1:calc(var(--gh) * var(--gk));position:absolute;left:var(--gx);top:calc(var(--hz) - var(--g1) * .87);width:calc(var(--g1) * var(--ga));height:var(--g1);margin-left:calc(var(--g1) * var(--ga) / -2);z-index:3;pointer-events:none}
      .cdGuest.in{animation:cdUp .4s cubic-bezier(.2,1.4,.4,1)}
      @keyframes cdUp{from{transform:translateY(40%);opacity:0}}
      .cdGuest.hop{animation:cdHop .42s cubic-bezier(.3,.6,.4,1)}
      @keyframes cdHop{0%{transform:scale(1.06,.93)}40%{transform:translateY(-9%) scale(.97,1.04)}75%{transform:scale(1.04,.96)}}
      .cdGuest.no{animation:cdNo .42s ease-in-out}
      @keyframes cdNo{20%,60%{transform:translateX(-5%) rotate(-3deg)}40%,80%{transform:translateX(5%) rotate(3deg)}}
      .cdGb{position:absolute;inset:0;transform-origin:50% 100%;animation:cdBr 3.4s ease-in-out infinite}
      @keyframes cdBr{50%{transform:scale(1.006,1.02)}}
      .cdGb img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
      .cdGb img.on{visibility:visible}
      /* 앞발을 진열대에 올리지 않은 표정은 진열대 뒤에서 잘라 보임 */
      .cdGuest[data-p="wow"] img,.cdGuest[data-p="yum"] img{clip-path:inset(0 0 13% 0)}
      .cdGuest[data-p="chew"] .cdGb{animation:cdChew .24s ease-in-out infinite alternate}
      @keyframes cdChew{to{transform:scale(1.03,.965)}}
      .cdGb i{position:absolute;border-radius:50%;opacity:0;border-bottom:3px solid rgba(60,30,15,.75);animation:cdLid 4.4s step-end infinite}
      .cdGuest:not([data-p="wait"]) i{display:none}
      @keyframes cdLid{0%{opacity:0}93%{opacity:1}96.5%{opacity:0}}
      /* 주문 말풍선: 담을 사탕 색(3단계는 개수도) → 글 못 읽어도 알 수 있게 */
      .cdOrder{position:absolute;left:var(--bx);top:var(--byy);z-index:3;display:flex;align-items:center;gap:.3em;padding:.32em .5em .4em;border-radius:.75em;background:#fffaf0;box-shadow:0 5px 0 #e3cfb0,3px 9px 12px rgba(90,50,30,.28);
        font-size:var(--os);line-height:1;color:var(--ink);white-space:nowrap;pointer-events:none}
      .cdOrder::before{content:"";position:absolute;left:-.3em;bottom:.42em;width:.62em;height:.62em;background:#fffaf0;border-radius:.14em;transform:rotate(45deg)}
      .cdOrder img{width:2em;height:auto;display:block;position:relative}
      .cdOrder.in{animation:cdPop .36s .15s cubic-bezier(.2,1.6,.4,1) backwards}
      .cdOrder.out{opacity:0;transform:scale(.6);transition:.18s}
      @keyframes cdPop{from{transform:scale(.3);opacity:0}}
      /* 유리병 */
      .cdJarBox{position:absolute;left:var(--jx);top:var(--jy);width:var(--jw);height:calc(var(--jw) * .914);z-index:4}
      .cdJarBox::before{content:"";position:absolute;left:4%;width:104%;bottom:-5%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(80,40,15,.5) 40%,rgba(80,40,15,0))}
      .cdJar{position:absolute;inset:0;transform-origin:50% 100%}
      .cdJar>img{position:absolute;inset:0;width:100%;height:100%}
      .cdJar .fr{z-index:3;opacity:.72}
      .cdJar::before{content:"";position:absolute;inset:-7%;border-radius:36%;background:radial-gradient(closest-side,rgba(255,226,110,.95) 62%,rgba(255,226,110,0));opacity:0;transition:opacity .12s}
      .cdJar.dropHover{outline:none;background:none;box-shadow:none}
      .cdJar.dropHover::before{opacity:1}
      .cdJar.sq{animation:cdSq .34s}
      @keyframes cdSq{0%{transform:scale(1.05,.93)}45%{transform:scale(.98,1.03)}75%{transform:scale(1.015,.99)}}
      .cdLid{position:absolute;left:7.5%;width:85%;top:-50.5%;z-index:5;transition:transform .32s cubic-bezier(.3,1.3,.5,1);pointer-events:none}
      .cdLid img{width:100%;height:auto;display:block}
      .cdLid.open{z-index:-1;transform:var(--lid)}
      .cdLid.pop{transform:translate(-10%,-46%) rotate(-20deg);transition-duration:.14s}
      .cdIn{position:absolute;inset:0;z-index:2}
      .cdIn .cdC{--cs:calc(var(--jw) * .182);position:absolute;margin-left:calc(var(--cs) * -.915);animation:cdIn .4s cubic-bezier(.4,0,.6,1)}
      .cdIn .cdC::before{display:none}
      @keyframes cdIn{0%{transform:translateY(calc(var(--jw) * -.62))}62%{transform:none}74%{transform:scale(1.1,.84)}88%{transform:translateY(-6%) scale(.98,1.03)}}
      .cdCount{position:absolute;right:-6%;top:-4%;min-width:58px;height:58px;border-radius:29px;background:#ef5f6b;border:4px solid #fff7ea;color:#fff;font-size:34px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #b83f4b,2px 8px 10px rgba(80,40,15,.3);z-index:6}
      .cdCount.bump{animation:bump .35s}
      /* 나무 쟁반: 쟁반 그림의 네 귀퉁이를 살려 늘림 */
      .cdPile{position:absolute;left:var(--px);top:var(--py);width:var(--pw);height:var(--ph);z-index:5;display:grid;grid-template-columns:repeat(var(--pc),auto);justify-content:center;align-content:center;padding:calc(var(--rim) * .52) 0 calc(var(--rim) * .58)}
      .cdPile::before{content:"";position:absolute;inset:0;z-index:-1;border-style:solid;border-width:calc(var(--rim) * .87) calc(var(--rim) * 1.75) calc(var(--rim) * 1.08);border-image:url(${D}tray.webp) 104 210 130 210 fill stretch}
      .cdPile::after{content:"";position:absolute;left:3%;right:0;bottom:-7px;height:var(--rim);z-index:-2;border-radius:50%;background:radial-gradient(closest-side,rgba(80,40,15,.5) 55%,rgba(80,40,15,0))}
      .cdSlot{display:flex;align-items:center;justify-content:center;width:calc(var(--cs) * 2.02);height:calc(var(--cs) * 1.24)}
      .cdC{display:block;position:relative;width:calc(var(--cs) * 1.83);height:var(--cs)}
      .cdC::before{content:"";position:absolute;left:10%;width:92%;bottom:-13%;height:38%;border-radius:50%;background:radial-gradient(closest-side,rgba(80,45,20,.42) 30%,rgba(80,45,20,0))}
      .cdP{position:absolute;inset:0;width:100%;height:100%;transform:rotate(var(--ro,0deg));transition:transform .08s}
      .cdC.dragging .cdP{transform:rotate(0deg) scale(1.06)}
      .cdHit{position:absolute;inset:-11% -4%;min-height:64px;z-index:2}
      .cdIn .cdHit{display:none}
      .cdPile .cdC.dragging{z-index:50}
      .cdPile .cdC.dragging::before{opacity:0}
      .cdFly{position:absolute;left:0;top:0;z-index:7;pointer-events:none}
      @media (prefers-reduced-motion:reduce){.cdGb,.cdGb i{animation:none}}
    `);
    const pic = (n, c = "") => '<img src="' + D + n + '.webp" alt="" draggable="false" class="' + c + '">';
    ctx.st = U.el("div", "cdStage", '<div class="cdWall"></div><div class="cdTable"></div>');
    ctx.jarBox = U.el("div", "cdJarBox");
    ctx.lid = U.el("div", "cdLid", pic("lid"));
    ctx.jar = U.el("div", "cdJar", pic("jar"));
    ctx.jar.dataset.drop = "jar";
    ctx.jarIn = U.el("div", "cdIn");
    ctx.jar.appendChild(ctx.jarIn);
    ctx.jar.insertAdjacentHTML("beforeend", pic("jar-front", "fr"));
    ctx.cnt = U.el("div", "cdCount", "0");
    ctx.jarBox.append(ctx.lid, ctx.jar, ctx.cnt);
    ctx.pile = U.el("div", "cdPile");
    ctx.guest = U.el("div", "cdGuest");
    ctx.order = U.el("div", "cdOrder");
    ctx.st.append(ctx.guest, ctx.order, ctx.jarBox, ctx.pile);
    ctx.body.appendChild(ctx.st);
    ctx.COL = [
      { k: "red", a: "빨간", n: "빨간색", c: "#ff4d5e" },
      { k: "yellow", a: "노란", n: "노란색", c: "#ffc61a" },
      { k: "blue", a: "파란", n: "파란색", c: "#3b82f6" },
      { k: "green", a: "초록", n: "초록색", c: "#2fbf5a" },
      { k: "purple", a: "보라", n: "보라색", c: "#9b5de5" },
      { k: "orange", a: "주황", n: "주황색", c: "#ff8a1f" },
      { k: "pink", a: "분홍", n: "분홍색", c: "#ff7eb9" },
    ];
    ctx.src = (col) => D + "c-" + col.k + ".webp";
    ctx.COL.forEach((c) => new Image().src = ctx.src(c)); // 처음 보는 색이 늦게 뜨지 않게
    ctx.CNT = ["", "한", "두", "세", "네", "다섯", "여섯"];
    // 손님: f 그림, a 가로/세로, mouth 입 자리, lid 눈꺼풀 색, eyes [x, y, 반폭] (모두 그림 비율)
    ctx.GUESTS = [
      { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], lid: "#b3734f", eyes: [[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]] },
      { f: "icecream/dog", k: 0.86, a: 480 / 401, mouth: [0.52, 0.53], lid: "#f0ab5e", eyes: [[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]] },
      { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], lid: "#f0b843", eyes: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]] },
      { f: "pizza/elephant", k: 0.86, a: 480 / 372, mouth: [0.55, 0.57], lid: "#84b0c5", eyes: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]] },
      { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], lid: "#f5d2ae", eyes: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]] },
    ];
    /* 손님 바꾸기·표정 */
    const POSES = ["wait", "open", "chew", "wow", "yum"];
    ctx.pose = (p) => {
      ctx.guest.dataset.p = p;
      U.$$("img", ctx.guest).forEach((i) => i.classList.toggle("on", i.dataset.p === p));
    };
    ctx.setGuest = (g) => {
      ctx.gst = g;
      ctx.guest.style.setProperty("--ga", g.a);
      ctx.guest.style.setProperty("--gk", g.k);
      ctx.guest.innerHTML = '<div class="cdGb">' + POSES.map((p) => '<img data-p="' + p + '" src="assets/' + g.f + "-" + p + '.webp" alt="" draggable="false">').join("") +
        g.eyes.map(([x, y, r]) => '<i style="left:' + (x - r) * 100 + "%;top:" + (y - r * g.a * 1.05) * 100 + "%;width:" + r * 200 + "%;height:" + r * 210 * g.a + "%;background:" + g.lid + '"></i>').join("") + "</div>";
      U.$$("img", ctx.guest).forEach((i) => i.decode && i.decode().catch(() => {}));
      ctx.pose("wait");
    };

    /* ---------- 자리 잡기 (n = 쟁반 위 사탕 수) ---------- */
    ctx.layout = () => {
      const W = ctx.st.clientWidth,
        H = ctx.st.clientHeight,
        tall = H > W,
        low = H < 380,
        n = ctx.nCandy || 6;
      const set = (k, v) => ctx.st.style.setProperty(k, typeof v === "number" ? Math.round(v) + "px" : v);
      const hz = H * (tall ? 0.235 : low ? 0.36 : 0.38);
      set("--hz", hz);
      // 벽·탁자는 같은 그림(1024×688, 탁자 모서리 406)을 두 조각으로 — 화면 모양이 달라도 모서리가 늘 --hz 에
      const part = (el, h, top) => {
        const s = Math.max(W / 1024, h / (top ? 402 : 278));
        el.style.backgroundSize = 1024 * s + "px " + 688 * s + "px";
        el.style.backgroundPosition = "50% " + (top ? hz - 406 * s : -406 * s) + "px";
      };
      part(ctx.st.children[0], hz, true);
      part(ctx.st.children[1], H - hz, false);
      const jw = tall ? Math.min(W * 0.5, H * 0.24) : Math.min(W * 0.27, H * (low ? 0.62 : 0.6));
      const jh = jw * 0.914;
      let px, py, pw, ph;
      if (tall) {
        set("--jx", W * 0.95 - jw);
        const jy = hz + H * 0.03;
        set("--jy", jy);
        set("--lid", "translate(-108%,96%) rotate(-7deg) scale(.86)"); // 뚜껑은 병 옆 탁자에
        py = jy + jh + H * 0.02;
        px = 8;
        pw = W - 16;
        ph = H - py - 12;
        set("--gx", W * 0.25);
        set("--bx", Math.max(W * 0.49, W * 0.25 + hz * 0.52));
      } else {
        set("--jx", W * 0.035);
        set("--jy", H * (low ? 0.94 : 0.93) - jh);
        set("--lid", "translate(-3%,-3%) rotate(-17deg)");
        px = W * 0.035 + jw + W * 0.03;
        pw = W * 0.98 - px;
        py = hz + H * 0.06;
        ph = H * 0.96 - py;
        set("--gx", W * 0.43);
        set("--bx", W * 0.43 + hz * 0.62);
      }
      set("--jw", jw);
      set("--gh", hz * (tall ? 0.86 : 0.98));
      set("--os", U.clamp(hz * 0.27, 24, tall ? W * 0.1 : 62));
      set("--byy", hz * (tall ? 0.12 : 0.16));
      set("--px", px);
      set("--py", py);
      set("--pw", pw);
      set("--ph", ph);
      // 사탕이 가장 커지는 줄 수로
      const rim = Math.min(ph * 0.24, pw * 0.13, 62);
      set("--rim", rim);
      let best = 0,
        bc = 3;
      for (const c of [3, 4, 2, 5, 6]) {
        const cs = Math.min((pw - rim * (tall ? 0.9 : 1.5)) / c / 2.02, (ph - rim * 1.1) / Math.ceil(n / c) / 1.24, 92);
        if (cs > best + 2.5) {
          best = cs;
          bc = c;
        }
      }
      ctx.pile.style.setProperty("--pc", bc);
      set("--cs", Math.floor(best));
    };
    addEventListener("resize", () => ctx._active && ctx.layout());
    ctx.st.addEventListener("pointerdown", () => ctx.cdSkip && ctx.cdSkip());
    // 손님을 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 판정과 무관)
    ctx.st.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest(".cdC,button"))) return;
      const r = ctx.guest.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      U.replay(ctx.guest, "hop");
      KP.audio.sfx("boing");
    });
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
    const self = this;
    const nCol = lv === 1 ? 2 : lv === 2 ? 3 + U.rand(2) : 3 + U.rand(2);
    const base = lv === 1 ? ctx.COL.slice(0, 4) : ctx.COL;
    let target = U.pick(base.filter((c) => c.k !== ctx.lastK));
    ctx.lastK = target.k;
    // 헷갈리는 색 묶음(빨강·주황·분홍): 말한 색이 그중 하나면 나머지 둘은 빼기
    const WARM = ["red", "orange", "pink"];
    const rest = base.filter((c) => c !== target && !(WARM.includes(target.k) && WARM.includes(c.k)));
    const cols = [target, ...U.sample(rest, nCol - 1)];
    let need, nTarget, candies = [];
    if (lv === 1) {
      need = 2 + U.rand(3); // 2~4개 (병 이름표엔 수가 안 보이고 '모두' 담기)
      if (need === ctx.lastNeed) need = need === 4 ? 2 : need + 1;
      ctx.lastNeed = need;
      nTarget = need;
      candies = [...Array(need).fill(cols[0]), ...Array(3).fill(cols[1])];
    } else if (lv === 2) {
      need = nTarget = 3 + U.rand(2);
      candies = Array(need).fill(target);
      const rest = cols.slice(1);
      for (let i = 0; candies.length < 9; i++) candies.push(rest[i % rest.length]);
    } else {
      need = 2 + U.rand(4); // 2~5개
      nTarget = need + 2;
      candies = Array(nTarget).fill(target);
      const rest = cols.slice(1);
      for (let i = 0; candies.length < 12; i++) candies.push(rest[i % rest.length]);
    }
    U.shuffle(candies);
    ctx.nCandy = candies.length;
    ctx.layout();
    ctx.cdSkip = null;
    ctx.jarIn.innerHTML = "";
    ctx.st.querySelectorAll(".cdFly").forEach((x) => x.remove());
    // 폴짝 뛴 병을 제자리로. 움직임을 직접 쥐고 있다가 끔 — getAnimations 만 믿으면, 축하가 길어 메모리 청소가 돈 뒤에는
    // 끝난 움직임을 못 찾아 병이 손님 옆에 작게 남았음(단계가 오른 다음 판에서 확인)
    ctx.jarHop && ctx.jarHop.cancel();
    ctx.jarHop = null;
    ctx.jarBox.getAnimations && ctx.jarBox.getAnimations().forEach((a) => a.cancel());
    // 새 손님 + 주문
    const guest = U.pick(ctx.GUESTS.filter((x) => x !== ctx.gst));
    ctx.setGuest(guest);
    U.replay(ctx.guest, "in");
    ctx.order.innerHTML = '<img src="' + ctx.src(target) + '" alt="">' + (lv === 3 ? "<b>× " + need + "</b>" : "");
    ctx.order.classList.remove("out");
    U.replay(ctx.order, "in");
    ctx.pile.innerHTML = "";
    ctx.lid.classList.remove("pop");
    ctx.lid.classList.add("open");
    ctx.cnt.textContent = "0";
    ctx.cnt.style.display = lv === 3 ? "" : "none";
    const ask = lv < 3 ? target.a + " 사탕을 모두 병에 담아요!" : target.a + " 사탕 " + ctx.CNT[need] + " 개를 병에 담아요!";
    ctx.say("🍬 " + ask);
    let counted = null, // 마지막 세는 말 — 끝난 뒤에 "병이 가득!"
      got = 0,
      busy = false;
    const els = candies.map((col, i) => {
      const slot = U.el("div", "cdSlot");
      // cdHit: 보이지 않는 넓은 터치 영역(작은 화면에서도 잡기 쉽게)
      const c = U.el("div", "cdC item", '<img class="cdP" src="' + ctx.src(col) + '" alt="" draggable="false"><span class="cdHit"></span>');
      c.style.setProperty("--ro", U.randf(-9, 9).toFixed(0) + "deg");
      c.style.setProperty("--i", i);
      if (col === target) c.dataset.go = "jar";
      slot.appendChild(c);
      ctx.pile.appendChild(slot);
      const d = KP.drag(c, {
        targets: () => (busy ? [] : [ctx.jar]),
        accept: () => col === target,
        pad: 36,
        onPick: () => !busy && ctx.pose("open"),
        onReject: (t) => {
          ctx.pose("wait");
          U.replay(ctx.guest, "no");
          ctx.miss(t, "이건 " + col.a + " 사탕이에요. " + target.a + " 사탕을 찾아요!");
        },
        onDrop: (t) => {
          if (!busy) ctx.pose("wait");
          // 콕 누르기만 했거나 빈 곳에 놓았을 때: 병이 꿀렁 — 어디에 담는지 눈으로 알려 줌(말·판정 없음)
          if (!t) return void (!busy && got < need && U.replay(ctx.jar, "sq"));
          if (busy || got >= need) return d.home(); // 이미 다 담았으면 더 받지 않음
          d.lock();
          c.dataset.done = "1";
          got++;
          // 병 안에 차곡차곡 쌓기 (겹치지 않게 두 개씩 한 줄 → 몇 개인지 한눈에)
          const [x, y] = [[0.315, 0.1], [0.675, 0.1], [0.34, 0.285], [0.7, 0.285], [0.5, 0.47]][got - 1];
          c.classList.remove("item", "draggable");
          c.style.transform = "";
          c.style.left = x * 100 + "%";
          c.style.bottom = (y / 0.914) * 100 + "%";
          c.style.setProperty("--ro", [-5, 4, 5, -4, 3][got - 1] + "deg");
          ctx.jarIn.appendChild(c);
          A.note(A.SCALE[Math.min(got - 1, 11)], { inst: "marimba", dur: 0.3, vol: 0.28 });
          A.sfx("drop");
          ctx.cnt.textContent = got;
          U.replay(ctx.cnt, "bump");
          ctx.after(240, () => U.replay(ctx.jar, "sq"));
          ctx.pose("wow");
          U.replay(ctx.guest, "hop");
          ctx.after(520, () => !busy && ctx.guest.dataset.p === "wow" && ctx.pose("wait"));
          if (lv === 3) counted = KP.voice.say(U.NAT[got] + "!");
          // 1·2단계: "빨간 사탕! 하나!" — 색 이름 조각 + 수 세기 조각(모두 자연 음성). 예전 "빨간 사탕이 쏙!"은 클립이 없어 기기 목소리였음
          else counted = KP.voice.say(target.a + " 사탕! " + U.NAT[got] + "!");
          if (got >= need) {
            busy = true;
            done();
          } else hint();
        },
      });
      return c;
    });
    // 가리키는 사탕 = 정답 → 힌트 본 판은 열쇠 별 없음
    const hint = () => ctx.hint(() => els.find((c) => c.dataset.go && !c.dataset.done), ask, { answer: true });
    hint();
    const done = async () => {
      ctx.hint(null);
      await ctx.wait(420);
      if (!ctx._active) return;
      // 긴 장면(사탕 받아먹기)은 첫 판과 3판마다, 나머지는 짧게. 새로 콕 누르면 건너뜀
      const long = ctx.round % 3 === 0;
      let skip = null;
      const skipped = new Promise((r) => (skip = r));
      ctx.after(350, () => (ctx.cdSkip = skip));
      const step = (ms) => Promise.race([skipped, ctx.wait(ms)]);
      ctx.lid.classList.remove("open");
      A.sfx("snap");
      ctx.after(200, () => U.replay(ctx.jar, "sq"));
      const said = Promise.race([counted, ctx.wait(2500)]).then(() => ctx._active && busy && KP.voice.say(target.a + " 사탕 " + ctx.CNT[need] + " 개! 병이 가득!"));
      ctx.score.add();
      ctx.round++;
      await step(380);
      if (!ctx._active) return;
      // 병이 손님 앞으로 폴짝
      const jb = ctx.jarBox,
        jw = jb.offsetWidth,
        tall = ctx.st.offsetHeight > ctx.st.offsetWidth,
        kk = tall ? 0.78 : 0.62,
        // 손님 옆(얼굴을 가리지 않게): 가로 화면은 왼쪽, 세로 화면은 말풍선이 있던 오른쪽
        gx = ctx.guest.offsetLeft + ctx.guest.offsetWidth * (tall ? 0.98 : 0.06) + (jw * kk * (tall ? 1 : -1)) / 2,
        dx = gx - (jb.offsetLeft + jw / 2),
        dy = ctx.st.children[0].offsetHeight * (tall ? 1.42 : 1.5) - (jb.offsetTop + jw * 0.914 * (0.5 + kk / 2));
      ctx.order.classList.add("out");
      if (jb.animate) ctx.jarHop = jb.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - jw * 0.35}px) scale(${(1 + kk) / 2})`, easing: "ease-in" }, { transform: `translate(${dx}px,${dy}px) scale(${kk})` }], { duration: 460, easing: "ease-out", fill: "forwards" });
      A.sfx("whoosh");
      await step(480);
      if (!ctx._active) return;
      U.replay(ctx.jar, "sq");
      A.sfx("pop");
      const g = ctx.gst,
        gr = ctx.guest;
      const mouth = () => [gr.offsetLeft + gr.offsetWidth * g.mouth[0], gr.offsetTop + gr.offsetHeight * g.mouth[1]];
      if (long) {
        ctx.pose("open");
        await step(260);
        if (!ctx._active) return;
        // 뚜껑이 뽕! 사탕 하나가 손님 입으로 쏙 (병 속 개수는 그대로 — 센 수와 달라 보이지 않게 하나 더 만들어 날림)
        const top = ctx.jarIn.lastElementChild,
          S = ctx.st.getBoundingClientRect(),
          r = top.getBoundingClientRect(),
          [mx, my] = mouth();
        const f = U.el("img", "cdFly");
        f.src = ctx.src(target);
        f.alt = "";
        f.style.width = r.width + "px";
        const ax = r.left - S.left,
          ay = r.top - S.top,
          bx = mx - r.width / 2,
          by = my - r.height / 2;
        ctx.st.appendChild(f);
        ctx.lid.classList.add("pop");
        A.sfx("boing");
        if (f.animate)
          f.animate([{ transform: `translate(${ax}px,${ay}px)` }, { transform: `translate(${(ax * 0.6 + bx * 0.4)}px,${Math.min(ay, by) - jw * 0.3}px) rotate(200deg)`, easing: "ease-in" }, { transform: `translate(${bx}px,${by}px) rotate(360deg) scale(.45)` }], { duration: 520, easing: "ease-out", fill: "forwards" });
        await step(510);
        f.remove();
        ctx.lid.classList.remove("pop");
        if (!ctx._active) return;
        ctx.pose("chew");
        for (let i = 0; i < 3; i++) A.noise({ dur: 0.05, vol: 0.12, hp: 1400, when: i * 0.24 });
        await step(820);
        if (!ctx._active) return;
      }
      ctx.pose(long ? "yum" : "wow");
      U.replay(gr, "hop");
      KP.pfx.hearts(ctx.st, mouth()[0] + gr.offsetWidth * 0.3, gr.offsetTop + gr.offsetHeight * 0.3, long ? 4 : 3, ctx); // 웃는 얼굴 옆으로
      A.sfx("sparkle");
      await Promise.race([skipped, Promise.all([ctx.wait(long ? 800 : 450), Promise.race([said, ctx.wait(4500)])])]);
      ctx.cdSkip = null;
      if (!ctx._active) return;
      const big = ctx.round % 5 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 사탕 가게 사장님!" : "다 담았어요!", quiet: !big });
      if (ok) self.next(ctx);
    };
  },
});
