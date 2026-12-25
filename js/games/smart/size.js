/* 큰 것 작은 것 — 같은 그림이 크기만 달라요.
   1단계: 3개 중 하나만 크기가 달라요 — 큰 것 하나+작은 것 둘(큰 것 찾기) 또는 그 반대 (크기 두 가지만, 보기 3개라 열쇠 별 가능)
   2단계: 크기가 모두 다른 3개 중 제일 큰 것/제일 작은 것
   3단계: 3~4개를 작은 것부터 큰 것까지 차례로 누르기 (누를 때마다 번호와 올라가는 소리)
          판 셋 중 하나쯤은 거꾸로 '큰 것부터 작은 것까지' (연달아 X, 3단계 첫 판은 늘 작은 것부터)
   좁은 세로 화면(폰): 3개 판은 선반 두 단(2+1), 4개 판은 두 단(2+2) — 한 줄이면 가장 작은 그림이 46~48px(4개 판 32px)로 작음
   점토 장면(2026-12-25): 벽지 방 + 도톰한 나무 선반(아래 서랍장). 같은 그림의 크기만 바꾸고 발밑을 재서 바닥선을 맞춤.
   맞히면 큰 것은 '쿵' 떨어져 옆 친구들이 튀어 오르고, 작은 것은 뱅글뱅글 — 선반 뒤에서 인형이 만세 */
"use strict";
KP.game({
  id: "size",
  icon: "⚖️",
  name: "큰 것 작은 것",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    /** 그림의 발밑: 아래 빈칸 비율(fb)과 바닥에 닿는 자리(cx)·폭(w) — 선반에 뜨지 않게 놓고 그림자를 발에 맞춤 */
    const feet = {};
    ctx.foot = (src) =>
      (feet[src] = feet[src] || new Promise((res) => {
        const im = new Image(), no = { fb: 0.04, cx: 0.5, w: 0.6 };
        im.onerror = () => res(no);
        im.onload = () => {
          try {
            const S = 96, c = document.createElement("canvas"), g = c.getContext("2d");
            c.width = c.height = S;
            g.drawImage(im, 0, 0, S, S);
            const a = g.getImageData(0, 0, S, S).data, on = (x, y) => a[(y * S + x) * 4 + 3] > 90;
            let b = S - 1, l = S, r = 0;
            const line = (y) => { for (let x = 0; x < S; x++) if (on(x, y)) return true; };
            while (b > 0 && !line(b)) b--;
            for (let y = b; y > b - 9 && y >= 0; y--) for (let x = 0; x < S; x++) if (on(x, y)) (l = Math.min(l, x)), (r = Math.max(r, x));
            res(r > l ? { fb: (S - 1 - b) / S, cx: (l + r) / 2 / S, w: Math.max(0.2, (r - l) / S) } : no);
          } catch (e) { res(no); }
        };
        im.src = src;
      }));
    ctx.stand = (el, em, cls) => ctx.foot(KP.esrc(em, cls)).then((f) => {
      el.style.setProperty("--fb", f.fb.toFixed(3));
      el.style.setProperty("--fx", (f.cx * 100).toFixed(1) + "%");
      el.style.setProperty("--fw", (f.w * 100 + 14).toFixed(1) + "%");
    });
    KP.css("size", `
      .szWrap{--t:clamp(20px,3.6vh,32px);--cb:clamp(46px,19vh,170px);--wood:url(assets/pizza/board.webp);--clay:url(assets/play-clay/table/clay-tile.webp);
        flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;padding:0 10px var(--cb);position:relative;overflow:hidden;
        background:linear-gradient(180deg,rgba(255,248,232,.3),rgba(255,248,232,.42)),url(assets/play-clay/hospital/bg.jpg) 100% 0/auto 165%}
      @media (max-height:500px){.szWrap{background-size:auto,125% auto}}
      @media (max-aspect-ratio:1/1){.szWrap{--cb:clamp(70px,13vh,170px);background-size:auto,auto 112%}}
      /* 폰 세로(선반 두 단): 창문 대신 벽지만 있는 자리 → 위 선반이 벽에 달려 보임 */
      .szWrap.wall{background-size:auto,auto 165%;background-position:0 0,40% 0}
      .szShelf{--sz:var(--szl);position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(20px,3.4vh,34px);max-width:100%}
      @media (max-aspect-ratio:1/1){.szShelf{--sz:var(--szp)}
        /* 세로 폰: 칸 폭을 그림 크기에 맞춰(작은 그림 칸은 좁게, 그래도 72px 이상) → 큰 그림을 더 크게 그릴 수 있어 '작은 것'도 점처럼 안 보임 */
        .szShelf .szItem{width:max(72px,calc(var(--sz) * var(--k) + 16px))}}
      .szRow{position:relative;max-width:100%;isolation:isolate}
      .szTwo .szRow{width:calc(100vw - 58px)}
      /* 벽 선반의 나무 받침 둘 */
      .szRow:not(.last)::before,.szRow:not(.last)::after{content:"";position:absolute;z-index:1;top:calc(100% - 4px);width:30px;height:calc(var(--t) * 2 + 22px);left:15%;border-radius:0 0 6px 30px;
        background:linear-gradient(120deg,#f0b978,#b06a30);box-shadow:3px 5px 5px rgba(74,38,12,.35)}
      .szRow:not(.last)::after{left:auto;right:15%;border-radius:0 0 30px 6px}
      .szSlots{position:relative;z-index:3;display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,2vw,26px);padding:0 clamp(10px,2vw,26px);margin-bottom:calc(var(--t) * -.62)}
      /* 선반: 밝은 윗면 + 도톰한 앞면(둥근 모서리) + 벽·서랍장에 지는 그림자 */
      .szPlank{position:relative;z-index:2;height:calc(var(--t) * 2.1);margin:0 -8px}
      .szPlank::before,.szPlank::after,.szPlank i{content:"";position:absolute}
      .szPlank i{left:26px;right:-6px;top:80%;height:calc(var(--t) * 1.3);border-radius:0 0 30px 30px;background:linear-gradient(180deg,rgba(74,38,12,.42),rgba(74,38,12,0))}
      .szPlank::before{left:12px;right:12px;top:0;height:calc(var(--t) * 1.25);border-radius:14px 14px 0 0;
        background:linear-gradient(180deg,rgba(255,214,150,.62),rgba(255,226,172,.78)),var(--wood) 50% 42%/170%}
      .szPlank::after{left:0;right:0;top:calc(var(--t) * .95);bottom:0;border-radius:15px 15px 17px 17px;
        background:linear-gradient(180deg,rgba(255,232,186,.85),rgba(246,178,98,.55) 16%,rgba(226,146,70,.5) 70%,rgba(130,66,22,.55)),var(--wood) 50% 42%/170%;
        box-shadow:inset 7px 0 8px -4px rgba(255,238,205,.7),inset -9px 0 10px -4px rgba(110,54,16,.5)}
      .szRow:not(.last) .szPlank{margin:0 4px}
      /* 서랍장: 화면 아래까지 이어지는 몸통 — 서랍은 알록달록 점토, 손잡이를 누르면 덜컹 */
      .szChest{position:absolute;z-index:1;left:6px;right:6px;top:calc(100% - 8px);height:calc(var(--cb) + 30px);display:flex;gap:clamp(8px,1.4vw,16px);
        padding:calc(var(--t) * .55 + 8px) clamp(10px,1.6vw,20px) 42px;border-radius:0 0 20px 20px;
        background:linear-gradient(90deg,rgba(255,226,180,.5),rgba(214,140,70,.42) 12%,rgba(196,118,54,.42) 86%,rgba(108,54,18,.6)),var(--wood) 50% 40%/170%}
      .szDrw{position:relative;flex:1;min-width:0;border-radius:18px;background:var(--clay),radial-gradient(120% 130% at 22% 0,rgba(255,255,255,.5),rgba(255,255,255,0) 55%),var(--c);
        box-shadow:inset 3px 4px 5px rgba(255,255,255,.5),inset -4px -6px 9px rgba(70,40,30,.24),0 0 0 4px rgba(96,48,16,.34),3px 6px 6px rgba(70,34,8,.34)}
      .szDrw::after{content:"";position:absolute;left:50%;top:50%;width:clamp(20px,3.6vh,34px);aspect-ratio:1;margin:calc(clamp(20px,3.6vh,34px) * -.5);border-radius:50%;
        background:radial-gradient(circle at 34% 28%,#fffdf4,#ffe6ad 45%,#dda250);box-shadow:3px 5px 4px rgba(70,34,8,.35)}
      .szDrw.wig{animation:szDrw .4s}
      @keyframes szDrw{25%{transform:translateY(7px) scale(1.04)}60%{transform:translateY(-2px) scale(.99)}}
      .szItem{position:relative;display:flex;align-items:flex-end;justify-content:center;width:calc(var(--sz) + 16px);height:calc(var(--sz) + 14px);padding:0;
        background:none;box-shadow:none;border-radius:26px}
      .szItem:active{transform:none;box-shadow:none}
      .szP{position:relative;display:block;width:calc(var(--sz) * var(--k));height:calc(var(--sz) * var(--k));margin-bottom:calc(var(--sz) * var(--k) * var(--fb,.04) * -1)}
      .szSh{position:absolute;left:var(--fx,50%);bottom:calc(var(--fb,.04) * 100%);width:var(--fw,70%);height:max(9px,calc(var(--sz) * var(--k) * .11));transform:translate(-44%,42%);border-radius:50%;
        background:radial-gradient(closest-side,rgba(70,32,6,.62),rgba(70,32,6,.34) 55%,rgba(70,32,6,0))}
      .szP .e{position:relative;display:block;width:100%;height:100%;transform-origin:50% calc(100% - var(--fb,.04) * 100%);animation:szBr 2.6s ease-in-out calc(var(--i) * -.7s) infinite}
      @keyframes szBr{50%{transform:scale(1.012,.975)}}
      .szItem:active .e{animation:none;transform:scale(1.1,.84);transition:transform .07s}
      .szItem.right,.szItem[data-done]{background:none;box-shadow:none}
      .szItem.szYay .e{animation:szYay .6s}
      @keyframes szYay{30%{transform:translateY(-22px) scale(1.08)}60%{transform:scale(1.1,.9)}}
      /* 큰 것: 숨을 들이켜 부풀었다가 높이 뛰어 '쿵' */
      .szItem.szBoom{z-index:4}
      .szItem.szBoom .e{animation:szBoom 1.15s cubic-bezier(.4,0,.5,1)}
      @keyframes szBoom{14%{transform:scale(1.2,.72)}36%{transform:translateY(-26%) scale(.94,1.14)}44%{transform:translateY(-28%) scale(1)}56%{transform:translateY(0) scale(1.3,.62)}68%{transform:scale(.92,1.12)}80%{transform:scale(1.07,.94)}90%{transform:scale(.98,1.03)}}
      /* 작은 것: 뱅글뱅글 폴짝폴짝 */
      .szItem.szTiny{z-index:4}
      .szItem.szTiny .e{animation:szTiny 1.15s linear}
      @keyframes szTiny{8%{transform:scale(1.25,.7)}22%{transform:translateY(-95%) rotate(180deg) scale(1.15)}36%{transform:translateY(0) rotate(360deg) scale(1.3,.7)}52%{transform:translateY(-70%) rotate(540deg) scale(1.15)}66%{transform:translateY(0) rotate(720deg) scale(1.25,.75)}78%{transform:translateY(-28%) rotate(720deg)}90%{transform:rotate(720deg) scale(1.12,.88)}100%{transform:rotate(720deg)}}
      .szItem.szHop .e{animation:szHop .62s ease-out}
      @keyframes szHop{30%{transform:translateY(-34%) rotate(9deg)}62%{transform:translateY(0) scale(1.16,.82) rotate(0)}80%{transform:scale(.96,1.05)}}
      .szRow.szThud{animation:szThud .4s}
      @keyframes szThud{20%{transform:translateY(9px)}50%{transform:translateY(-4px)}75%{transform:translateY(2px)}}
      .szDoll{position:absolute;z-index:0;left:0;bottom:-6%;width:calc(var(--sz) * 1.12);height:calc(var(--sz) * 1.12);margin-left:calc(var(--sz) * -.56);transform:translateY(108%);transition:transform .42s cubic-bezier(.3,1.5,.5,1);pointer-events:none}
      .szDoll.up{transform:none}
      .szDoll img{display:block;width:100%;height:100%;animation:szDoll .5s ease-in-out infinite alternate;transform-origin:50% 90%}
      @keyframes szDoll{from{transform:rotate(-5deg)}to{transform:rotate(5deg) translateY(-3%)}}
      .szNum{position:absolute;bottom:calc(var(--t) * -1.5);left:50%;margin-left:-23px;width:46px;height:46px;border-radius:50%;color:#fff;font-size:28px;display:flex;align-items:center;justify-content:center;animation:popBig .35s;
        text-shadow:0 2px 1px rgba(120,20,10,.45);background:var(--clay),radial-gradient(circle at 32% 24%,#ffa88f,#f4674d 50%,#cf4530);box-shadow:inset 2px 3px 3px rgba(255,255,255,.45),2px 5px 4px rgba(70,30,8,.4)}
    `);
    ctx.wrap = U.el("div", "szWrap");
    ctx.shelf = U.el("div", "szShelf");
    ctx.wrap.appendChild(ctx.shelf);
    ctx.body.appendChild(ctx.wrap);
    ctx.THINGS = [
      ["🐻", "곰"], ["🐘", "코끼리"], ["🍎", "사과"], ["🎈", "풍선"], ["🐟", "물고기"], ["🚗", "자동차"], ["🌻", "해바라기"], ["🐶", "강아지"],
      ["🦒", "기린"], ["⭐", "별"], ["🍉", "수박"], ["🐳", "고래"], ["🚌", "버스"], ["🐢", "거북이"], ["🧸", "곰 인형"], ["🍩", "도넛"],
    ];
    // 점토 그림이 있는 것만 (없는 그림은 assets/clay 에 들어오면 저절로 나옴). 점토를 못 쓰는 기기는 모두 예전 그림
    const cl = ctx.THINGS.filter((t) => KP.clayAll(t[0]));
    if (cl.length >= 10) ctx.THINGS = cl;
    ctx.round = 0;
    addEventListener("resize", () => {
      const two = innerWidth < innerHeight && innerWidth <= 600;
      if (ctx._active && ctx.lay && two !== ctx.shelf.classList.contains("szTwo")) ctx.lay();
    });
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const thing = U.pick(ctx.THINGS.filter((t) => t !== ctx.last));
    ctx.last = thing;
    const [em, name] = thing;
    const cls = KP.clayCls([em]);
    const n = lv === 3 && ctx.round % 2 ? 4 : 3;
    const big = U.rand(2) === 0; // 1·2단계: 큰 것 찾기? 작은 것 찾기?
    // 1단계: 크기 두 가지(하나만 다름) / 2·3단계: 모두 다른 크기
    const ks = lv === 1 ? (big ? [0.46, 0.46, 1] : [0.46, 1, 1]) : { 3: [0.42, 0.7, 1], 4: [0.4, 0.6, 0.8, 1] }[n];
    let order = U.shuffle(ks.map((k, i) => ({ k, rank: i })));
    if (lv === 3) while (order.every((o, i) => o.rank === i) || order.every((o, i) => o.rank === n - 1 - i)) order = U.shuffle(order);
    ctx.shelf.style.setProperty("--szl", { 3: "clamp(90px,min(22vw,40vh),240px)", 4: "clamp(80px,min(19vw,36vh),210px)" }[n]);
    // 세로: 칸 폭 합(그림 크기 합 + 칸 여백 16px·간격 8px·선반 여백) 이 화면 폭에 맞게
    let two = false;
    const measure = () => {
      two = innerWidth < innerHeight && innerWidth <= 600; // 폰 세로: 선반 두 단 (3개 2+1, 4개 2+2)
      const per = two ? 2 : n; // 한 단의 칸 수
      const kk = (o) => Math.max(o.k, 0.56); // 작은 칸도 최소 84px(.choice) → 작은 그림은 0.56 으로 셈
      const sumK = two ? Math.max(kk(order[0]) + kk(order[1]), n === 4 ? kk(order[2]) + kk(order[3]) : kk(order[2])) : ks.reduce((a, b) => a + Math.max(b, 0.56), 0);
      // 세로 화면 상한: 폰은 폭 계산이 먼저 걸리고, 세로 태블릿은 상한까지 크게 (예전 170/150px·32vh → 220/200px·36vh)
      const cap = two ? (n === 3 ? "min(190px,23vh)" : "min(170px,24vh)") : "min(" + (n === 3 ? 220 : 200) + "px,36vh)";
      ctx.shelf.style.setProperty("--szp", "clamp(64px,calc((100vw - " + (16 * per + 8 * (per - 1) + 68) + "px) / " + sumK.toFixed(2) + ")," + cap + ")");
      ctx.shelf.classList.toggle("szTwo", two);
      ctx.wrap.classList.toggle("wall", two);
    };
    // 선반 짓기: 단마다 [물건 자리 + 도톰한 선반], 맨 아래 단에는 서랍장
    const mkRows = () => {
      const rows = (two ? [0, 1] : [0]).map((r, i, all) => {
        const row = ctx.shelf.appendChild(U.el("div", "szRow" + (i === all.length - 1 ? " last" : "")));
        const slots = row.appendChild(U.el("div", "szSlots"));
        row.appendChild(U.el("div", "szPlank", "<i></i>"));
        return slots;
      });
      const chest = rows[rows.length - 1].parentNode.appendChild(U.el("div", "szChest"));
      U.sample(["#8fd0bd", "#ffd277", "#f59f8e", "#9fc4ee", "#c9aee9"], 3).forEach((c) => {
        const d = chest.appendChild(U.el("div", "szDrw"));
        d.style.setProperty("--c", c);
        ctx.fast(d, () => (U.replay(d, "wig"), KP.audio.sfx("tap2")));
      });
      return rows;
    };
    const place = (btns) => {
      btns.forEach((b, i) => {
        b.style.setProperty("--k", order[i].k);
        b.style.setProperty("--i", i);
        ctx.stand(b, em, cls);
        b.addEventListener("pointerdown", () => KP.audio.sfx("tap"));
      });
      // 화면을 돌려 단 수가 바뀌면 같은 보기를 새 선반에 옮겨 놓음 (누른 표시·정답은 그대로)
      ctx.lay = () => {
        measure();
        ctx.shelf.replaceChildren();
        const rows = mkRows();
        btns.forEach((b, i) => rows[two && i > 1 ? 1 : 0].appendChild(b));
      };
      ctx.lay();
    };
    const render = () => '<span class="szP"><i class="szSh"></i>' + KP.E(em, cls) + "</span>";
    /** 맨 아래 단에서 가장 작은 물건 뒤로 인형이 쑥 올라와 만세 */
    const doll = (btns) => {
      const last = ctx.shelf.querySelector(".szRow.last"), slots = last.firstChild;
      const b = [...slots.children].sort((x, y) => x.style.getPropertyValue("--k") - y.style.getPropertyValue("--k"))[0];
      const d = U.el("span", "szDoll", '<img src="assets/clay/pose/' + U.pick(["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"]) + '-happy.webp" alt="" draggable="false">');
      d.style.left = b.offsetLeft + b.offsetWidth / 2 + "px";
      if (+b.style.getPropertyValue("--k") > 0.65) d.style.bottom = "calc(var(--sz) * .42)"; // 앞 물건이 크면 그 위로 고개를 내밂
      last.insertBefore(d, slots);
      d.firstChild.decode().catch(() => {}).then(() => d.isConnected && requestAnimationFrame(() => (d.offsetWidth, d.classList.add("up"))));
    };
    /** 맞힌 순간: 큰 것은 쿵(옆 친구들이 튀어 오름), 작은 것은 뱅글뱅글 */
    const party = (b, btns, isBig) => {
      U.replay(b, isBig ? "szBoom" : "szTiny");
      const others = btns.filter((x) => x !== b);
      if (isBig)
        ctx.after(640, () => {
          KP.audio.sfx("boom");
          ctx.shelf.querySelectorAll(".szRow").forEach((r) => U.replay(r, "szThud"));
          others.forEach((x, i) => ctx.after(i * 70, () => U.replay(x, "szHop")));
        });
      else [400, 760].forEach((t) => ctx.after(t, () => KP.audio.sfx("pop")));
      ctx.after(isBig ? 700 : 300, () => doll(btns));
    };

    if (lv < 3) {
      const word = lv === 1 ? (big ? "큰" : "작은") : big ? "제일 큰" : "제일 작은";
      const target = big ? order.find((o) => o.rank === n - 1) : order.find((o) => o.rank === 0);
      const ask = word + " " + U.josa(name, "을/를") + " 찾아요!";
      const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
      const askV = nat(ask, word + " " + name + " 찾아요!"); // "도넛을" 녹음이 없으면 "큰 도넛 찾아요!"
      ctx.say((big ? "🐘 " : "🐭 ") + ask, askV);
      const btns = ctx.choices(ctx.shelf, order, {
        cls: "szItem",
        render,
        right: (o) => o === target,
        wrongMsg: (o) =>
          lv === 1
            ? nat("이건 " + (big ? "작은 " : "큰 ") + U.josa(name, "이에요/예요") + ". " + ask, "이건 " + (big ? "작은 " : "큰 ") + name + "! " + askV)
            : "이것보다 더 " + (big ? "큰 " : "작은 ") + U.josa(name, "이/가") + " 있어요!",
        onRight: async (o, b) => {
          KP.audio.sfx(big ? "boing" : "bubble");
          party(b, btns, big);
          const said = KP.voice.say(word + " " + name + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
          ctx.score.add();
          ctx.round++;
          const bg = ctx.round % 5 === 0;
          const sess = ctx._session;
          // 앞 말이 끝나길 기다림(최대 ms) — 그사이 나갔으면 false
          const talked = (ms) => Promise.race([said, ctx.wait(ms)]).then(() => ctx._active && ctx._session === sess);
          await ctx.wait(1500);
          if (bg && !(await talked(2500))) return;
          const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 크기 박사!" : word + " " + name + "!", quiet: !bg });
          if (ok && (await talked(2000))) self.next(ctx);
        },
      });
      place(btns); // choices 가 선반을 비운 뒤 단을 만들어 보기를 옮김
      ctx.hint(() => btns.find((b) => b.dataset.right), askV);
      return;
    }

    // 3단계: 작은 것부터 차례로 — 가끔 거꾸로(큰 것부터)
    ctx.l3 = (ctx.l3 || 0) + 1;
    const rev = ctx.l3 > 1 && !ctx.lastRev && U.rand(3) === 0;
    ctx.lastRev = rev;
    const rankAt = (st) => (rev ? n - 1 - st : st); // step 번째로 눌러야 할 크기 순위
    const say = rev ? "큰 것부터 작은 것까지 차례로 눌러요!" : "작은 것부터 큰 것까지 차례로 눌러요!";
    ctx.say(rev ? "🐘➡️🐭 " + say : "🐭➡️🐘 " + say);
    let step = 0,
      busy = false;
    const btns = order.map((o) => {
      const b = U.el("button", "choice szItem", render());
      b.dataset.seq = o.rank;
      ctx.fast(b, async () => {
        if (busy || b.dataset.done) return;
        if (o.rank === rankAt(step)) {
          b.dataset.done = "1";
          b.appendChild(U.el("span", "szNum", step + 1));
          U.replay(b, "szYay");
          KP.audio.note(KP.audio.SCALE[step * 2], { inst: "marimba", dur: 0.5, vol: 0.32 });
          KP.voice.say(U.NAT[step + 1]);
          step++;
          if (step === n) {
            busy = true;
            ctx.score.add();
            ctx.round++;
            btns.forEach((x, k) => ctx.after(300 + k * 120, () => U.replay(x, "szYay")));
            KP.audio.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.12, when: 0.3 });
            ctx.after(500, () => doll(btns));
            await ctx.wait(1500);
            const bg = ctx.round % 5 === 0;
            const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 크기 박사!" : "차례차례 잘했어요!" });
            if (ok) self.next(ctx);
          } else hint();
        } else {
          const more = rev ? o.rank < rankAt(step) : o.rank > rankAt(step); // 아직 더 작은(거꾸로: 큰) 것이 남음
          ctx.miss(b, more ? "이것보다 더 " + (rev ? "큰 " : "작은 ") + U.josa(name, "이/가") + " 있어요!" : "다시 해 봐요!");
        }
      });
      return b;
    });
    place(btns);
    const hint = () => ctx.hint(() => btns.find((b) => +b.dataset.seq === rankAt(step)), step === 0 ? first : rev ? "그다음 작은 걸 눌러요!" : "그다음 큰 걸 눌러요!");
    // "제일 작은 OO부터" 녹음이 없는 그림은 이미 있는 문장으로
    const f0 = "제일 " + (rev ? "큰 " : "작은 ") + name + "부터 눌러요!";
    const first = KP.voice._natUrls && !KP.voice._natUrls(f0) ? say : f0;
    hint();
  },
});
