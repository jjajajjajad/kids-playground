/* 과일 받기 — 점토 과수원: 나뭇가지에서 과일이 대롱대롱 흔들리다 툭! 바구니를 끌어서 받아요
   - 바구니를 손가락으로 좌우로 끌기 (화면 아무 데나 눌러도 그 자리로 이동)
   - 바구니는 앞뒤 두 겹(assets/fruit/basket, basket-front) — 받은 과일이 그 사이에 소복이 쌓임
   - 10개가 차면 과일 더미에서 동물 친구가 과일을 머리에 이고 쏙! (이 놀이만의 웃긴 순간)
   - 배경·나뭇가지·잎은 화면 크기가 바뀔 때만 한 장으로 합쳐 놀이판 배경으로 깔아 둠 — 큰 그림이 겹치면 저가 태블릿의 과일 비가 느려짐
   - 놓쳐도 벌 없음 (풀밭에 톡 떨어져 옆에 앉은 친구에게 데굴데굴 → 친구가 머리에 콩 이고 있음) / 10개마다 축하
   - 다섯 번째마다 1.6배 큰 과일(점수는 똑같이 1), 옆 친구는 받을 때마다 박수
   - 10개마다 '이번 판'이 바뀜(ctx.SETS): 보통 → 친구 주문(배고픈 친구가 먹고 싶은 과일을 골라 받기) → 과일 비(와르르)
     주문이 아닌 과일을 받아도 틀림 아님(그대로 +1), 주문 과일이면 친구에게 날아가 냠냠 (예전엔 받기만 되풀이라 지루했음)
   1단계: 천천히 1개씩 / 2단계: 2개 / 3단계: 3개·빠르게 + 가끔 🐛 애벌레가 떨어짐 → '피하기'(받으면 애벌레가 폴짝 나가고 가벼운 틀림, 피하면 👍) */
"use strict";
KP.game({
  id: "fruit",
  icon: "🧺",
  name: "과일 받기",
  cat: "play",
  levels: 3,
  score: "🍎",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("fruit", `
      .fr-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:#a9bd84 url(assets/fruit/bg.webp) 50% 60%/cover no-repeat}
      @media (orientation:portrait){.fr-field{background-position:97% 60%}}
      .fr-f{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:3;will-change:transform}
      .fr-sh{position:absolute;left:0;bottom:16px;width:var(--s);height:calc(var(--s)*.24);border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.4),rgba(60,35,15,.22) 55%,transparent);pointer-events:none;z-index:1;opacity:0;transition:opacity .9s ease-in}
      .fr-sh.on{opacity:1}
      .fr-f .e{width:100%;height:100%;display:block}
      .fr-f.hang .e{animation:fr-hang .25s ease-in-out infinite alternate;transform-origin:50% 0}
      @keyframes fr-hang{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
      .fr-basket{position:absolute;left:0;bottom:8px;width:var(--bw);height:calc(var(--bw)*.722);z-index:4;cursor:grab;will-change:transform}
      .fr-basket::before{content:"";position:absolute;left:3%;right:-7%;bottom:-6%;height:24%;border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.45),rgba(60,35,15,.25) 60%,transparent)}
      .fr-in{position:absolute;inset:0;transform-origin:50% 100%}
      .fr-basket.hintGlow{position:absolute;border-radius:30px}
      .fr-in>img{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
      .fr-pile{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none}
      .fr-pile .e{position:absolute;width:var(--ps);height:var(--ps);animation:fr-in .55s ease-in}
      .fr-pile .e.big{width:calc(var(--ps)*1.4);height:calc(var(--ps)*1.4)}
      @keyframes fr-in{0%{transform:translateY(-70px) scale(1.2)}30%{transform:scale(1.18,.78)}58%{transform:translateY(-34px) rotate(14deg)}82%{transform:scale(1.08,.9)}}
      .fr-pop{position:absolute;left:12%;width:76%;bottom:51%;aspect-ratio:340/300;pointer-events:none;animation:fr-pop .55s cubic-bezier(.2,1.7,.4,1) backwards}
      .fr-pop img{position:absolute;left:0;bottom:0;width:100%}
      .fr-pop .e{width:40%;left:31%;bottom:70%;animation:fr-wob .32s ease-in-out infinite alternate;transform-origin:50% 100%}
      @keyframes fr-pop{from{transform:translateY(75%) scale(1.05,.8)}}
      @keyframes fr-wob{from{transform:rotate(-13deg)}to{transform:rotate(13deg)}}
      .fr-bump{animation:fr-bump .42s}
      .fr-bump2{animation:fr-bump2 .42s}
      .fr-huge .fr-bump,.fr-huge .fr-bump2{animation-duration:.6s;--bx:1.24;--by:.74}
      @keyframes fr-bump{22%{transform:scale(var(--bx,1.12),var(--by,.87))}55%{transform:translateY(-10px) scale(.94,1.08)}80%{transform:scale(1.04,.96)}}
      @keyframes fr-bump2{22%{transform:scale(var(--bx,1.12),var(--by,.87))}55%{transform:translateY(-10px) scale(.94,1.08)}80%{transform:scale(1.04,.96)}}
      .fr-f.bug .e{animation:fr-wig .3s ease-in-out infinite alternate}
      @keyframes fr-wig{from{transform:rotate(-14deg) scaleX(.92)}to{transform:rotate(14deg) scaleX(1.06)}}
      .fr-out{position:absolute;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6;animation:fr-out .9s ease-out forwards}
      .fr-out .e{width:100%;height:100%;display:block}
      @keyframes fr-out{40%{transform:translate(calc(var(--dx)*.5),-90px) rotate(-30deg)}100%{transform:translate(var(--dx),40px) rotate(-60deg);opacity:0}}
      /* 배고픈 친구 + 먹고 싶은 과일 말풍선 */
      .fr-pal{position:absolute;left:2%;bottom:max(15%,34px);z-index:1;display:none;pointer-events:none;width:var(--fs);height:var(--fs)}
      .fr-pal.on{display:block;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .fr-pal.r{left:auto;right:2%}
      .fr-pal.r .want{left:auto;right:84%;border-radius:50% 50% 14% 50%}
      .fr-pal.no .want{display:none}
      /* 놓친 과일을 머리에 콩 */
      .fr-hat{position:absolute;left:50%;top:-14%;width:42%;height:42%;margin-left:-21%;transform-origin:50% 100%;animation:fr-hat .5s cubic-bezier(.3,1.5,.5,1),fr-wob .4s ease-in-out .5s infinite alternate}
      .fr-hat .e{width:100%;height:100%;display:block}
      .fr-hat.off{transition:opacity .25s;opacity:0}
      @keyframes fr-hat{0%{transform:translate(var(--hx),130%) rotate(calc(var(--hr)*1deg))}50%{transform:translate(calc(var(--hx)*.4),-60%) rotate(0)}}
      .fr-pal .want{position:absolute;left:84%;bottom:62%;width:calc(var(--fs)*.56);height:calc(var(--fs)*.56);padding:calc(var(--fs)*.07);box-sizing:border-box;background:linear-gradient(#fffaf0,#fbeccd);border-radius:50% 50% 50% 14%;box-shadow:0 5px 0 #d9b98a}
      .fr-pal .want .e{width:100%;height:100%;display:block}
      .fr-fly{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6}
      .fr-fly .e{width:100%;height:100%;display:block}
      .fr-plus{position:absolute;font-size:clamp(40px,6vw,72px);line-height:1;color:#c8401f;white-space:nowrap;pointer-events:none;z-index:6;padding:.1em .34em .16em;border-radius:.5em;background:linear-gradient(#fffaf0,#fbeccd);box-shadow:0 5px 0 #d9b98a;animation:fr-plus .85s ease-out forwards}
      .fr-plus.t{font-size:clamp(26px,3.4vw,40px);animation-name:fr-plusT}
      @keyframes fr-plus{0%{transform:translateX(-50%) scale(.4)}22%{transform:translate(-50%,-20px) scale(1.15)}36%,62%{transform:translate(-50%,-26px)}100%{transform:translate(-50%,-70px);opacity:0}}
      @keyframes fr-plusT{0%{transform:scale(.4)}22%{transform:translateY(-14px) scale(1.1)}36%,62%{transform:translateY(-16px)}100%{transform:translateY(-60px);opacity:0}}
    `);
    const field = U.el("div", "fr-field");
    field.dataset.tap = "1";
    const IMG = (n) => '<img alt="" draggable="false" src="assets/fruit/' + n + '.webp">';
    const basket = U.el("div", "fr-basket", '<div class="fr-in">' + IMG("basket") + '<div class="fr-pile"></div>' + IMG("basket-front") + "</div>");
    field.appendChild(basket);
    const pal = U.el("div", "fr-pal", '<div class="who"></div><div class="want"></div>');
    field.appendChild(pal);
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.basket = basket;
    ctx.pile = U.$(".fr-pile", basket);
    ctx.FRUITS = [["🍎", "사과"], ["🍐", "배"], ["🍊", "귤"], ["🍋", "레몬"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍇", "포도"], ["🍓", "딸기"], ["🍌", "바나나"], ["🥝", "키위"]];
    /* 끊김 줄이기(2026-12-24, 재기: tools/out/round3/playa-perf.js):
       - 과일 그림은 처음 한 번만 만들어 두고 베껴 씀(떨어질 때마다 그림을 새로 읽지 않게)
       - 과일·바구니는 transform 으로만 움직이고, 화면 크기는 바뀔 때만 잼(매 프레임 자리 계산을 다시 하지 않게) */
    const PICS = {};
    ctx.FRUITS.concat([["🐛"]]).forEach(([em]) => (PICS[em] = U.el("div", "", KP.E(em)).firstChild));
    const pic = (em) => PICS[em].cloneNode(true);
    let bumpN = 0;
    const bump = () => {
      // 이름만 다른 같은 움직임을 번갈아 → 크기를 다시 재지 않고도 처음부터 다시 재생
      const b = basket.firstElementChild;
      b.classList.remove("fr-bump", "fr-bump2");
      b.classList.add(bumpN++ % 2 ? "fr-bump2" : "fr-bump");
    };

    /* ---------- 나뭇가지 (한 장에 그려 둠) ---------- */
    const BG = new Image(),
      BR = new Image(),
      LF = new Image();
    // 가지 그림(621x334)에서 나무 부분의 아래쪽 선 — 과일이 매달릴 높이
    const UNDER = [[0, 240], [84, 222], [168, 204], [252, 216], [336, 198], [420, 172], [504, 184], [621, 194]];
    ctx.branches = [];
    const drawTree = () => {
      const W = ctx.W,
        H = ctx.H;
      if (!W || !H || !BG.naturalWidth || !BR.naturalWidth || !LF.naturalWidth) return;
      // 말풍선이 두 줄이 되어 높이만 조금 바뀐 때는 다시 그리지 않음(살짝 늘여 보임)
      const T = ctx.treeAt;
      if (T && T[0] === W && Math.abs(T[1] - H) < H * 0.05) return;
      ctx.treeAt = [W, H];
      const D = Math.min(1.5, window.devicePixelRatio || 1),
        TH = Math.round(H * 0.3);
      const tree = document.createElement("canvas"),
        tg = tree.getContext("2d", { alpha: false });
      tree.width = Math.round(W * D);
      tree.height = Math.round(H * D);
      tg.scale(D, D);
      const z = Math.max(W / BG.naturalWidth, H / BG.naturalHeight),
        bw = BG.naturalWidth * z,
        bh = BG.naturalHeight * z;
      // 세로 화면은 가운데를 자르면 빈 풀밭만 남음 → 시냇물·다리·꽃밭이 있는 오른쪽을 보여 줌
      tg.drawImage(BG, (W - bw) * (H > W ? 0.97 : 0.5), (H - bh) * 0.6, bw, bh);
      // 뒤쪽 잎 무더기는 따로 그려 그늘을 입힌 뒤 얹음
      const back = document.createElement("canvas");
      back.width = tree.width;
      back.height = Math.round(TH * D);
      let g = back.getContext("2d");
      g.scale(D, D);
      // 위쪽 가장자리의 잎 무더기 (자리·각도는 늘 같게)
      const ls = U.clamp(Math.min(W, H) * 0.17, 56, 120),
        n = Math.ceil(W / (ls * 0.5));
      for (let i = 0; i <= n; i++) {
        g.save();
        g.translate((i / n) * W, ls * (i % 3 === 1 ? 0.2 : 0.02));
        g.rotate(((i * 67) % 90) / 57 + 1.6);
        g.drawImage(LF, -ls / 2, -ls / 2, ls, ls);
        g.restore();
      }
      // 뒤쪽 잎은 살짝 그늘지게
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(38,62,16,.34)";
      g.fillRect(0, 0, W, TH);
      g = tg;
      g.drawImage(back, 0, 0, W, back.height / D);
      // 양쪽에서 뻗은 가지. 너무 굵어지면(가로로 납작한 폰) 여러 개를 이어 붙임
      const most = Math.min(H * 1.1, W * 0.86);
      const cnt = Math.max(1, Math.ceil((W * 0.56) / most)),
        w = H > W ? most : (W * 0.56) / (1 + (cnt - 1) * 0.8),
        h = (w * 334) / 621;
      ctx.branches = [];
      for (let i = cnt - 1; i >= 0; i--)
        for (const side of [1, -1]) {
          const x = i * w * 0.8,
            y = H * (H > W ? 0.13 : 0.19) - h * 0.62 + (side < 0 ? H * 0.035 : 0) - (i % 2) * h * 0.06;
          g.save();
          if (side < 0) {
            g.translate(W, 0);
            g.scale(-1, 1);
          }
          g.drawImage(BR, x, y, w, h);
          g.restore();
          ctx.branches.push({ x, y, k: w / 621, side });
        }
      const put = (u) => {
        const im = new Image(); // 다 읽은 뒤에 바꿔 깜빡임이 없게
        im.onload = () => {
          field.style.background = "#a9bd84 url(" + u + ") 0 0/100% 100% no-repeat";
          if (ctx.treeUrl) URL.revokeObjectURL(ctx.treeUrl);
          ctx.treeUrl = u;
        };
        im.src = u;
      };
      tree.toBlob((b) => put(b ? URL.createObjectURL(b) : tree.toDataURL("image/jpeg", 0.9)), "image/jpeg", 0.92);
    };
    BG.onload = BR.onload = LF.onload = drawTree;
    BG.src = "assets/fruit/bg.webp";
    BR.src = "assets/fruit/branch.webp";
    LF.src = "assets/fruit/leaf.webp";
    /** 가로 자리 cx 에서 과일이 매달릴 높이 (가지 아래선) */
    ctx.hangY = (cx) => {
      let best = null;
      for (const b of ctx.branches) {
        const u = ((b.side > 0 ? cx : ctx.W - cx) - b.x) / b.k;
        if (u < 0 || u > 621) continue;
        const j = Math.max(1, UNDER.findIndex((p) => p[0] >= u)),
          p = UNDER[j - 1],
          q = UNDER[j];
        const y = b.y + (p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0])) * b.k;
        if (best == null || y > best) best = y;
      }
      return best == null ? ctx.H * 0.12 : best;
    };

    /* ---------- 바구니 끌기 ---------- */
    let down = false;
    const toX = (e) => {
      const r = field.getBoundingClientRect();
      ctx.tx = U.clamp(e.clientX - r.left, ctx.bw / 2, r.width - ctx.bw / 2);
    };
    ctx.fast(field, (e) => {
      down = true;
      try {
        field.setPointerCapture(e.pointerId);
      } catch (_) {}
      toX(e);
      A.sfx("pick");
    });
    field.addEventListener("pointermove", (e) => {
      if (down || (e.pointerType === "mouse" && e.buttons)) toX(e);
    });
    const up = () => (down = false);
    field.addEventListener("pointerup", up);
    field.addEventListener("pointercancel", up);

    ctx.size = () => {
      const W = field.clientWidth,
        H = field.clientHeight;
      ctx.W = W;
      ctx.H = H;
      ctx.bw = Math.round(U.clamp(Math.min(W * 0.4, H * 0.38), 136, 270));
      basket.style.setProperty("--bw", ctx.bw + "px");
      // 화면을 돌려 좁아졌을 때 바구니가 화면 밖에 남지 않게
      if (ctx.tx != null && W) ctx.tx = U.clamp(ctx.tx, ctx.bw / 2, W - ctx.bw / 2);
      ctx.fs = Math.round(U.clamp(Math.min(W, H) * 0.19, 66, 124));
      ctx.pile.style.setProperty("--ps", Math.round(ctx.bw * 0.34) + "px");
      pal.style.setProperty("--fs", Math.round(U.clamp(Math.min(W * 0.36, H * 0.44), 96, 300)) + "px");
      drawTree();
    };
    addEventListener("resize", () => ctx._active && ctx.size());
    // 말풍선이 두 줄이 되면 놀이판 높이만 바뀜(resize 없음) → 그때도 다시 잼
    if (window.ResizeObserver) new ResizeObserver(() => ctx._active && field.clientWidth && ctx.size()).observe(field);

    // 3단계 애벌레 안내 (새 문장 new-voice/fruit.txt — 녹음 전에는 기기 목소리)
    ctx.BUG_TXT = "애벌레는 피해요!";
    ctx.emptyBasket = () => {
      ctx.pile.innerHTML = "";
      ctx.pileN = 0;
      basket.querySelectorAll(".fr-pop").forEach((e) => e.remove());
    };
    /* ---------- 판마다 다른 놀이 ---------- */
    ctx.SETS = ["basic", "order", "rain"];
    ctx.PALS = [["rabbit", "토끼가"], ["cat", "고양이가"], ["bear", "곰이"], ["dog", "강아지가"], ["pig", "돼지가"], ["lion", "사자가"]];
    ctx.newSet = () => {
      ctx.set = ctx.SETS[ctx.ms % ctx.SETS.length];
      ctx.want = null;
      // 옆에 앉은 친구: 모든 판에 한 마리 (판마다 다른 친구·다른 쪽)
      const who = U.pick(ctx.PALS.filter((p) => p !== ctx.lastPal));
      ctx.lastPal = who;
      ctx.palEl = KP.toy.friend(who[0]);
      U.$(".who", pal).replaceChildren(ctx.palEl);
      pal.querySelectorAll(".fr-hat").forEach((e) => e.remove());
      ctx.palR = U.rand(2) === 1;
      pal.className = "fr-pal"; // 다시 나타나는 움직임이 돌게
      void pal.offsetWidth;
      pal.className = "fr-pal on" + (ctx.palR ? " r" : "") + (ctx.set === "order" ? "" : " no");
      if (ctx.set === "order") {
        ctx.want = U.pick(ctx.FRUITS.filter((f) => f !== ctx.lastWant));
        ctx.lastWant = ctx.want;
        U.$(".want", pal).innerHTML = KP.E(ctx.want[0]);
        ctx.say(who[1] + " 배고파요! " + ctx.want[0] + " " + ctx.want[1] + " 주세요!", who[1] + " 배고파요! " + ctx.want[1] + " 주세요!");
        ctx.pause = 2;
      } else if (ctx.set === "rain") ctx.say("과일이 와르르 떨어져요! 🍎🍌🍇", "과일이 와르르 떨어져요!"); // '쏟' 은 앱 글꼴에 없는 글자라 안 씀
      else if (ctx.ms) ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    };
    /* 놓친 과일이 친구에게 굴러옴 → 톡 튀어 머리에 콩 (한 번에 하나) */
    ctx.hat = (f) => {
      if (pal.querySelector(".fr-hat")) return;
      const h = U.el("div", "fr-hat");
      h.appendChild(pic(f.em));
      h.style.setProperty("--hx", (ctx.palR ? -1 : 1) * 90 + "%");
      h.style.setProperty("--hr", Math.round(f.rot % 360));
      pal.appendChild(h);
      ctx.palEl.cheer(ctx, 1100);
      A.sfx("pop");
      ctx.after(1500, () => h.classList.add("off"));
      ctx.after(1750, () => h.remove());
    };
    /* 주문한 과일을 받음: 바구니에서 친구에게 날아가 냠냠 */
    ctx.feed = (f) => {
      const fr = field.getBoundingClientRect(),
        w = pal,
        r = w.getBoundingClientRect();
      const friend = ctx.palEl;
      const o = U.el("div", "fr-fly");
      o.appendChild(pic(f.em));
      o.style.setProperty("--s", f.s + "px");
      field.appendChild(o);
      const x0 = ctx.bx - f.s / 2,
        y0 = ctx.H - ctx.bw * 0.9,
        x1 = r.left - fr.left + r.width / 2 - f.s / 2,
        y1 = r.top - fr.top + r.height * 0.5 - f.s / 2;
      if (o.animate)
        o.animate(
          [
            { transform: "translate(" + x0 + "px," + y0 + "px)" },
            { transform: "translate(" + (x0 + x1) / 2 + "px," + (Math.min(y0, y1) - 30) + "px) scale(1.1)" },
            { transform: "translate(" + x1 + "px," + y1 + "px) scale(.4)" },
          ],
          { duration: 600, easing: "ease-in-out", fill: "forwards" }
        );
      ctx.after(600, () => {
        o.remove();
        friend.cheer(ctx, 1000);
        A.sfx("sparkle");
        if (KP.pfx) KP.pfx.burst(field, x1 + f.s / 2, y1 + f.s / 2, "spark", 6, ctx);
      });
    };
    ctx.spawn = () => {
      const W = ctx.W,
        H = ctx.H;
      // 3단계: 다섯에 하나쯤 애벌레 (연달아 둘은 안 나오게)
      const bug = ctx.level === 3 && !ctx.lastBug && Math.random() < 0.22;
      ctx.lastBug = bug;
      const [em, name] = bug ? ["🐛", "애벌레"] : ctx.want && Math.random() < 0.45 ? ctx.want : U.pick(ctx.FRUITS);
      // 다섯 번째마다 큰 과일 (애벌레는 세지 않음)
      const big = !bug && ++ctx.spawnN % 5 === 0;
      const s = big ? Math.round(ctx.fs * 1.6) : ctx.fs;
      const el = U.el("div", "fr-f hang" + (bug ? " bug" : ""));
      el.appendChild(pic(em));
      if (bug) {
        ctx.bugSeen++;
        if (!ctx.bugTold) {
          ctx.bugTold = true;
          ctx.softAt = performance.now() + 1200; // 뒤따르는 과일 이름이 이 안내를 자르지 않게 (이름은 뒤에 줄 섬)
          ctx.say("🐛 " + ctx.BUG_TXT, ctx.BUG_TXT, { queue: true }); // 줄 세움: 시작 안내를 자르지 않게
        }
      }
      el.style.setProperty("--s", s + "px");
      // 다른 과일과 너무 가깝지 않은 자리
      let x = U.randf(10, W - s - 10);
      for (let k = 0; k < 8 && ctx.fruits.some((f) => Math.abs(f.x - x) < s * 1.3); k++) x = U.randf(10, W - s - 10);
      const y = Math.max(-s * 0.1, ctx.hangY(x + s / 2) + (bug ? s * 0.4 : -s * 0.08)); // 애벌레는 잎에 묻히지 않게 조금 아래
      const sh = U.el("div", "fr-sh"); // 떨어질 자리의 그림자 (한 번만 놓고 밝기만 바뀜)
      sh.style.cssText = "--s:" + s + "px;transform:translateX(" + (x + s * 0.06) + "px)";
      el.style.transform = "translate(" + x + "px," + y + "px)";
      const f = { el, sh, em, name, s, x, y, vy: 0, hang: [0.7, 0.55, 0.45][ctx.level - 1] + (bug ? 0.35 : 0), state: "hang", rot: 0, vr: 0, bug, big };
      field.insertBefore(sh, basket);
      field.insertBefore(el, basket);
      ctx.fruits.push(f);
      A.tone(700, { to: 900, dur: 0.06, vol: 0.05 });
    };

    // 바구니 안 자리 [가로 %, 바닥에서 높이 %] — 안쪽부터 앞으로, 아래부터 위로
    const SLOTS = [[33, 50], [50, 52], [17, 52], [41, 44], [58, 46], [24, 44], [49, 67], [32, 68], [40, 82], [15, 63], [60, 65], [28, 80], [52, 81], [41, 94]];
    ctx.addToPile = (em, big) => {
      const n = ctx.pile.children.length;
      if (n >= SLOTS.length) ctx.pile.firstElementChild.remove();
      const [x, y] = SLOTS[ctx.pileN++ % SLOTS.length];
      const img = pic(em);
      if (big) img.classList.add("big");
      img.style.left = x + U.randf(-2, 2) - (big ? 11 : 4) + "%";
      img.style.bottom = y + "%";
      img.style.rotate = U.rand(50) - 25 + "deg";
      ctx.pile.appendChild(img);
    };
    /* 10개가 참: 과일 더미에서 친구가 과일을 머리에 이고 쏙! */
    ctx.popFriend = (em) => {
      const k = U.pick(ctx.PALS.filter((p) => p[0] !== ctx.lastPop))[0];
      ctx.lastPop = k;
      const el = U.el("div", "fr-pop", '<img alt="" draggable="false" src="assets/blocks/f-' + k + '-peek-wow.webp">');
      const hat = pic(em);
      hat.style.cssText = "position:absolute;height:auto;aspect-ratio:1";
      el.appendChild(hat);
      ctx.pile.after(el);
      bump();
      A.sfx("boing");
      A.tone(500, { to: 1100, dur: 0.18, vol: 0.16 });
    };

    const NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6", "A6"];
    ctx.caught = (f) => {
      f.el.remove();
      f.sh.remove();
      if (f.bug) {
        // 애벌레를 받았어요: 바구니에서 폴짝 나감 — 가벼운 틀림(1번은 봐줌), 점수 그대로
        const o = U.el("div", "fr-out", KP.E("🐛"));
        o.style.cssText = "--s:" + f.s + "px;--dx:" + (ctx.bx > ctx.W / 2 ? -1 : 1) * 120 + "px;left:" + (ctx.bx - f.s / 2) + "px;top:" + (ctx.H - ctx.bw * 0.9) + "px";
        field.appendChild(o);
        ctx.after(950, () => o.remove());
        bump();
        A.sfx("boing");
        ctx.palEl.cheer(ctx, 900); // 친구도 깜짝 폴짝
        ctx.miss(null, ctx.BUG_TXT, { soft: true });
        return;
      }
      basket.classList.toggle("fr-huge", !!f.big);
      bump();
      ctx.palEl.cheer(ctx, 700); // 옆 친구가 박수
      if (f.big) {
        A.tone(180, { to: 90, dur: 0.22, vol: 0.2 });
        ctx.after(90, () => A.sfx("sparkle"));
        if (KP.pfx) KP.pfx.burst(field, ctx.bx, ctx.H - ctx.bw * 0.6, "spark", 10, ctx);
      }
      A.note(NOTES[ctx.count % 10], { inst: "marimba", dur: 0.35, vol: 0.28 });
      A.noise({ dur: 0.06, vol: 0.08, lp: 1200 });
      // 받는 순간 일이 몰리지 않게: 쌓이는 과일·점수는 바로 다음 장면들에 (눈으로는 같은 순간)
      ctx.after(20, () => ctx.addToPile(f.em, f.big));
      ctx.after(45, () => ctx.score.add());
      const p = U.el("div", "fr-plus", "+1");
      p.style.left = U.clamp(ctx.bx, 60, ctx.W - 60) + "px";
      p.style.top = ctx.H - ctx.bw * 1.15 + "px";
      field.appendChild(p);
      ctx.after(820, () => p.remove());
      const wanted = ctx.want && ctx.want[1] === f.name;
      if (wanted) ctx.feed(f);
      KP.voice.say(f.name + (wanted ? "! 냠냠!" : "!"), { queue: performance.now() - (ctx.softAt || 0) < 1600 }); // 방금 달래는 말("아이쿠!")을 했으면 그 뒤에 이어서
      ctx.count++;
      // 5개마다 바구니에서 반짝
      if (ctx.count % 5 === 0 && KP.pfx) KP.pfx.burst(field, ctx.bx, ctx.H - ctx.bw * 0.7, "spark", 8, ctx);
      if (ctx.count % 10 === 0) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        ctx.pause = 3.4;
        const got = ctx.count; // 친구를 보는 사이 더 받아도 말은 이때 수로
        ctx.after(280, () => ctx.popFriend(f.em));
        ctx.after(1350, async () => {
          // 음성은 자연 음성 조각이 있는 말로 ("십! 바구니가 꽉 찼어요!") — "받았다!" 는 조각이 없어 기기 목소리였음
          // 1·2단계: 받기만 하는 진행형(틀림 없음) → 열쇠 별 없음. 3단계는 애벌레가 2번 이상 나온 판만 별 대상(피하기를 한 판)
          if (!(ctx.level === 3 && ctx.bugSeen >= 2)) ctx.noStar();
          ctx.bugSeen = 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 과일 부자!" : got + "개! 꽉 찼어요!", say: big ? "" : got <= 100 ? KP.u.numSino(got) + "! 바구니가 꽉 찼어요!" : "바구니가 꽉 찼어요!" });
          if (ok) {
            ctx.newSet();
            ctx.setHint();
            // 바구니 비우기
            ctx.emptyBasket();
            A.sfx("slide");
          }
        });
      }
    };

    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    ctx.setHint = () => ctx.hint(() => ctx.basket, "바구니를 끌어서 과일 밑으로 가요!");

    ctx.frame = (dt) => {
      const H = ctx.H;
      const lv = ctx.level;
      // 바구니 따라가기
      ctx.bx += (ctx.tx - ctx.bx) * Math.min(1, dt * 14);
      const bt = "translate(" + (ctx.bx - ctx.bw / 2).toFixed(1) + "px,0)";
      if (bt !== ctx.bt) basket.style.transform = ctx.bt = bt;
      const bTop = H - 8 - ctx.bw * 0.56; // 바구니 입구 높이
      // 떨어뜨리기
      ctx.pause -= dt;
      ctx.spawnT -= dt;
      const active = ctx.fruits.filter((f) => f.state !== "ground").length;
      // 1단계도 기다림이 짧게: 간격 줄이고 한 번에 2개까지 (예전 1개·1.4초 → 과일 하나에 약 4초)
      if (!KP.celebrating && ctx.pause <= 0 && ctx.spawnT <= 0 && active < (ctx.set === "rain" ? [4, 5, 6] : [2, 2, 3])[lv - 1]) {
        ctx.spawn();
        ctx.spawnT = [0.9, 0.7, 0.55][lv - 1] * U.randf(0.8, 1.3) * (ctx.set === "rain" ? 0.45 : 1);
      }
      const g = H / ([3.4, 2.4, 1.8][lv - 1] ** 2) * 1.3; // 떨어지는 데 걸리는 시간에 맞춘 중력
      for (const f of ctx.fruits) {
        if (f.state === "hang") {
          f.hang -= dt;
          if (f.hang <= 0) {
            f.state = "fall";
            f.el.classList.remove("hang");
            f.sh.classList.add("on");
            A.sfx("whoosh");
          }
        } else if (f.state === "fall") {
          f.vy = Math.min(f.vy + g * dt, H * 0.9);
          f.y += f.vy * dt;
          f.rot += dt * 90;
          const cx = f.x + f.s / 2;
          if (f.y + f.s * 0.6 >= bTop && f.y + f.s * 0.3 < bTop + ctx.bw * 0.3 && Math.abs(cx - ctx.bx) < ctx.bw / 2 + f.s * 0.2) {
            f.state = "done";
            ctx.caught(f);
            continue;
          }
          if (f.y > H - 30 - f.s) {
            // 풀밭에 톡 — 벌 없음 (애벌레는 잘 피했어요 → 👍 하고 기어감)
            if (f.bug) {
              const o = U.el("div", "fr-plus t", "잘 피했어요!");
              o.style.left = U.clamp(f.x - f.s * 0.3, 8, ctx.W - 260) + "px";
              o.style.top = H - 80 - f.s + "px";
              field.appendChild(o);
              ctx.after(820, () => o.remove());
              A.note("E6", { inst: "bell", dur: 0.25, vol: 0.12 });
              f.state = "ground";
              f.crawl = f.x < ctx.W / 2 ? -1 : 1; // 가까운 쪽 풀숲으로 꼬물꼬물
              f.y = H - 30 - f.s;
              f.rot = f.t = 0;
              f.sh.remove();
              continue;
            }
            f.state = "ground";
            f.y = H - 30 - f.s;
            f.vy = -H * 0.35;
            f.sh.classList.remove("on");
            f.t = 0;
            // 친구 쪽으로 데굴데굴 (0.85초쯤이면 닿는 빠르기). 이미 하나 이고 있으면 살짝 구르다 사라짐
            f.goal = null;
            if (!ctx.hatOn) {
              ctx.hatOn = f;
              f.goal = ctx.palR ? pal.offsetLeft - f.s * 0.5 : pal.offsetLeft + pal.offsetWidth - f.s * 0.5;
              f.vx = (f.goal - f.x) / 0.85;
              f.vr = U.clamp(f.vx * 1.1, -700, 700);
            } else {
              f.vr = (Math.random() < 0.5 ? -1 : 1) * 260;
              f.vx = f.vr * 0.25;
            }
            A.note("G3", { inst: "marimba", dur: 0.2, vol: 0.2 });
            if (Math.random() < 0.35 && !KP.voice.busy()) {
              // 다른 말(과일 이름·안내·앞 달래는 말)이 나오는 중이면 달래는 말은 건너뜀 — 서로 잘랐음
              ctx.softAt = performance.now();
              KP.voice.say(U.pick(["괜찮아요!", "아이쿠!", "다음 건 받아 보자!"]));
            }
          }
        } else if (f.state === "ground") {
          f.t += dt;
          if (f.crawl) f.x += f.crawl * 110 * dt;
          else {
            f.vy += g * dt;
            f.y = Math.min(H - 30 - f.s, f.y + f.vy * dt);
            f.x += f.vx * dt;
            f.rot += f.vr * dt;
          }
          if (f.goal != null && f.t > 0.85) {
            f.state = "done";
            ctx.hat(f);
            ctx.after(1750, () => ctx.hatOn === f && (ctx.hatOn = null));
          } else if (f.t > 0.9) f.el.style.opacity = Math.max(0, 1 - (f.t - 0.9) * 2.5);
          if (f.t > 1.4) f.state = "done";
        }
        // 매달려 있는 동안은 자리가 그대로 → 쓰지 않음
        if (f.state !== "hang") f.el.style.transform = "translate(" + f.x.toFixed(1) + "px," + f.y.toFixed(1) + "px) rotate(" + (f.rot % 360).toFixed(1) + "deg)";
      }
      ctx.fruits = ctx.fruits.filter((f) => {
        if (f.state === "done") {
          f.el.remove();
          f.sh.remove();
          return false;
        }
        return true;
      });
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".fr-f,.fr-sh,.fr-plus,.fr-fly,.fr-out").forEach((e) => e.remove());
    ctx.emptyBasket();
    ctx.fruits = [];
    ctx.bugSeen = 0;
    ctx.bugTold = false;
    ctx.lastBug = false;
    ctx.hatOn = null;
    ctx.spawnN = 0;
    ctx.count = 0;
    ctx.ms = 0;
    ctx.pause = 0;
    ctx.spawnT = 1.0;
    ctx.newSet();
    ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    requestAnimationFrame(() => {
      ctx.size();
      ctx.bx = ctx.tx = ctx.field.clientWidth / 2;
      ctx.loop((dt) => {
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt);
      });
    });
    ctx.setHint();
  },
});
