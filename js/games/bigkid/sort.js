/* 분류하기 — 물건을 끌어서 알맞은 바구니에 나눠 담기
   1단계: 바구니 2개, 물건 4개
   2단계: 바구니 2개, 물건 6개
   3단계: 바구니 3개, 물건 9개
   판마다 주제가 바뀜(동물/과일, 바다/하늘, 빨강/파랑, 큰 것/작은 것, 탈것/먹을 것, 낮/밤 …, 3단계는 6가지)
   안내 말: 통째 문장에 자연 음성이 없으면 "물건을 끌어서 알맞은 바구니에 넣어요! 동물! 과일! 탈것!"(바구니가 차례로 통통)
   바구니 그림 이름표 + 바구니를 누르면 이름을 말해 줌
   점토 장면(2026-12-25): 풀밭에 놓인 물건을 진짜 바구니(assets/fruit)에 쏙 — 바구니 뒤·담긴 물건·바구니 앞 세 겹이라 속으로 들어가 쌓임.
   바구니 색은 캔버스로 한 번만 물들임(tint). 한 판의 그림은 이름표까지 모두 한 화풍(KP.clayCls) —
   색깔 주제는 늘 또렷한 SVG(점토판에 붙인 그림), 나머지는 점토 물건이 넉넉하면 4판에 3판은 점토로만 뽑음.
   다 나누면 첫 판과 3판에 한 번, 바구니 속에서 친구가 쏙 나옴(콕 누르면 건너뜀) */
"use strict";
KP.game({
  id: "sort",
  icon: "🗂️",
  name: "분류하기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("sort", `
      .stage.soPark{background:linear-gradient(rgba(255,252,226,.2),rgba(255,252,226,.2)),url(assets/zoo-bg/bg-C-zoo.jpg) 50% 100%/cover}
      @media (max-aspect-ratio:1/1){.stage.soPark{background-size:auto,auto 118%}}
      .soWrap{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(4px,3vh,26px) 12px clamp(6px,1.6vh,16px);gap:6px}
      .soItems{flex:1;min-height:0;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:clamp(8px,1.6vw,18px)}
      .soItem{position:relative;width:var(--is,110px);height:var(--is,110px);display:flex;align-items:center;justify-content:center;font-size:calc(var(--is,110px)*.92);line-height:1;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*60ms)}
      .soItem .e{display:block;position:relative;transform:rotate(var(--ro,0deg))}
      .soItem::before{content:"";position:absolute;left:12%;right:-2%;bottom:-3%;height:26%;background:radial-gradient(closest-side,rgba(28,56,10,.5),rgba(28,56,10,.28) 55%,rgba(28,56,10,0));transition:transform .15s,opacity .15s}
      .soItem.small::before{transform:translateY(-70%) scale(.6)}
      .soItem.dragging{z-index:30}
      .soItem.dragging::before{transform:translate(14%,60%) scale(.8);opacity:.55}
      .soItem.small .e{transform:scale(.55)}
      .soItem.big .e{transform:scale(1.12)}
      /* SVG 로 나오는 판(색깔 등): 도톰한 흰 점토판에 붙인 그림 */
      .soFlat .soItem{font-size:calc(var(--is,110px)*.66);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat}
      .soFlat .soItem .e{margin-top:-7%}
      .soFlat .soItem::before{z-index:-1}
      .soFlat .soItem.small::before{transform:none}
      .soBaskets{display:flex;justify-content:center;align-items:flex-end;gap:var(--bg,24px);flex:0 0 auto}
      .soBaskets.two{flex-wrap:wrap;row-gap:0;margin:0 -6px}
      .soTall .soBaskets{margin:0 -6px}
      .soTall .soItems{align-content:flex-end;padding-bottom:46px}
      .soBasket{position:relative;width:var(--bw,300px);height:calc(var(--bw,300px)*.722);cursor:pointer;transform-origin:50% 100%}
      .soBasket::before{content:"";position:absolute;left:4%;right:-7%;bottom:-4%;height:24%;background:radial-gradient(closest-side,rgba(28,56,10,.6),rgba(28,56,10,.32) 60%,rgba(28,56,10,0))}
      .soBasket canvas{position:absolute;inset:0;width:100%;height:100%}
      .soLabel{position:absolute;left:50%;top:68%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;font-size:clamp(17px,calc(var(--bw,300px)*.108),34px);white-space:nowrap;padding:.12em .7em .18em .3em;border-radius:999px;color:#5b3413;
        background:linear-gradient(160deg,#fffdf4,#ffefcd);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 3px rgba(170,110,40,.3),0 3px 0 #c98f4e,3px 7px 7px rgba(70,35,5,.4)}
      .soLabel .e{font-size:1.75em}
      .soIn{position:absolute;left:var(--x);top:var(--y);font-size:var(--inS,60px);line-height:1;margin:-1em 0 0 -.5em}
      .soIn .e{display:block;transform-origin:50% 80%}
      .soIn.small .e{transform:scale(.62)}
      .soTop{position:absolute;inset:0;z-index:2;pointer-events:none}
      .soSq{animation:soSq .42s}
      @keyframes soSq{20%{transform:scale(1.07,.88)}50%{transform:translateY(-4%) scale(.96,1.06)}78%{transform:scale(1.03,.97)}}
      .soBasket.dropHover{outline:none;transform:scale(1.06)}
      .soBasket.bigB{width:calc(var(--bw,300px)*1.14);height:calc(var(--bw,300px)*.823)}
      .soBasket.smallB{width:calc(var(--bw,300px)*.74);height:calc(var(--bw,300px)*.534)}
      .soBasket.smallB .soIn{font-size:calc(var(--inS,60px)*.9)}
      /* 바구니 속 친구: 바구니 바닥 아래로는 안 보이게 자름 */
      .soPal{position:absolute;left:0;right:0;bottom:9%;top:-90%;overflow:hidden;border-radius:0 0 40% 40%;pointer-events:none}
      .soPal img{position:absolute;left:50%;bottom:0;width:66%;margin-left:-33%;transform:translateY(100%)}
    `);
    ctx.wrap = U.el("div", "soWrap");
    ctx.items = U.el("div", "soItems");
    ctx.baskets = U.el("div", "soBaskets");
    ctx.wrap.append(ctx.items, ctx.baskets);
    ctx.body.classList.add("soPark");
    ctx.body.appendChild(ctx.wrap);
    // 빈 풀밭을 콕 눌러도 반응: 남은 물건들이 폴짝 (바구니·물건은 제 반응이 따로 있음)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".soItem,.soBasket",
      grab: ".soItem",
      step: 60,
      hop: () => [...ctx.items.querySelectorAll(".soItem")],
      ok: (p) => p.parentElement === ctx.items,
    });
    // 바구니 그림(뒤·앞) — 색은 캔버스로 한 번만 물들임. k: 물들이는 세기
    const load = (f) => {
      const im = new Image();
      im.src = "assets/fruit/" + f + ".webp";
      return im;
    };
    ctx.bkIm = [load("basket"), load("basket-front")];
    ctx.tint = (im, color, k) => {
      const c = U.el("canvas");
      c.width = 392;
      c.height = 283;
      const go = () => {
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0, 392, 283);
        g.globalCompositeOperation = "color";
        g.globalAlpha = k;
        g.fillStyle = color;
        g.fillRect(0, 0, 392, 283);
        g.globalCompositeOperation = "destination-in";
        g.globalAlpha = 1;
        g.drawImage(im, 0, 0, 392, 283);
      };
      if (im.complete && im.naturalWidth) go();
      else im.addEventListener("load", go, { once: true });
      return c;
    };
    // 친구 그림은 처음 쓰기 전에 미리 풀어 둠
    ctx.PALS = ["bear", "cat", "dog", "pig", "rabbit"].map((n) => "assets/blocks/f-" + n + "-peek-wow.webp");

    // 주제: 바구니 [라벨 그림, 이름, 바구니 색, [물건들]]
    const B = {
      animal: ["🐾", "동물", "#e9a85a", [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐼", "판다"], ["🐸", "개구리"], ["🦁", "사자"]]],
      fruit: ["🍎", "과일", "#ef7f6a", [["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍊", "귤"]]],
      ride: ["🚦", "탈것", "#7aa7e9", [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚜", "트랙터"], ["🚲", "자전거"], ["🚂", "기차"], ["🚓", "경찰차"]]],
      sea: ["🌊", "바다", "#4aa3df", [["🐳", "고래"], ["🐙", "문어"], ["🦀", "꽃게"], ["🐠", "열대어"], ["🐬", "돌고래"], ["🦈", "상어"], ["🐚", "조개"]]],
      sky: ["☁️", "하늘", "#bfa2ff", [["✈️", "비행기"], ["🚁", "헬리콥터"], ["🎈", "풍선"], ["🦋", "나비"], ["🚀", "로켓"], ["🐦", "새"], ["🪁", "연"]]],
      land: ["🌳", "땅", "#8bc34a", [["🐘", "코끼리"], ["🚗", "자동차"], ["🐄", "소"], ["🦒", "기린"], ["🐓", "닭"], ["🚜", "트랙터"], ["🐕", "개"]]],
      red: ["🔴", "빨강", "#ef5350", [["🍎", "사과"], ["🍓", "딸기"], ["🚒", "소방차"], ["❤️", "하트"], ["🍒", "체리"], ["🌹", "장미"], ["🍅", "토마토"]]],
      blue: ["🔵", "파랑", "#42a5f5", [["🐳", "고래"], ["💙", "파란 하트"], ["🫐", "블루베리"], ["👖", "청바지"], ["🧢", "모자"], ["🦋", "나비"], ["🧊", "얼음"]]],
      yellow: ["🟡", "노랑", "#fdd835", [["🍌", "바나나"], ["🐥", "병아리"], ["🌻", "해바라기"], ["⭐", "별"], ["🍋", "레몬"], ["🌽", "옥수수"], ["🧀", "치즈"]]],
      day: ["☀️", "낮", "#ffb74d", [["🌻", "해바라기"], ["🌈", "무지개"], ["🕶️", "선글라스"], ["🦋", "나비"], ["⛱️", "파라솔"], ["🐓", "닭"]]],
      night: ["🌙", "밤", "#5c6bc0", [["⭐", "별"], ["🦉", "부엉이"], ["🌃", "밤하늘"], ["🛏️", "침대"], ["🔦", "손전등"], ["🦇", "박쥐"]]],
      green: ["🟢", "초록", "#66bb6a", [["🥦", "브로콜리"], ["🐸", "개구리"], ["🥒", "오이"], ["🍏", "초록 사과"], ["🦖", "공룡"], ["🍃", "나뭇잎"]]],
      food: ["🍽️", "먹을 것", "#ffa726", [["🍞", "빵"], ["🍙", "주먹밥"], ["🍕", "피자"], ["🍦", "아이스크림"], ["🥕", "당근"], ["🍪", "쿠키"], ["🧁", "컵케이크"]]],
    };
    ctx.B = B;
    // 점토 판의 이름표 그림(원래 이름표 그림은 점토가 없음) — 이번 판 물건과 겹치지 않는 첫 그림
    ctx.CLAB = { animal: ["🐻", "🐼", "🦁"], fruit: ["🍎"], ride: ["🚌", "🚗", "🚜"], sea: ["🐟"], sky: ["☁️"], land: ["🌷"], food: ["🍔"] };
    ctx.COLOR = { red: 1, blue: 1, yellow: 1, green: 1 };
    // 2개짜리 주제, 3개짜리 주제
    ctx.THEMES2 = [["animal", "fruit"], ["sea", "sky"], ["red", "blue"], ["ride", "food"], ["day", "night"], ["SIZE"]];
    ctx.THEMES3 = [["animal", "fruit", "ride"], ["sea", "sky", "land"], ["red", "blue", "yellow"], ["red", "yellow", "green"], ["animal", "food", "ride"], ["fruit", "ride", "sea"]];
    ctx.PHRASE = { red: "빨간 건", blue: "파란 건", yellow: "노란 건", green: "초록색인 건", day: "낮에 보는 건", night: "밤에 보는 건", sea: "바다에 사는 건", sky: "하늘에 뜨는 건", land: "땅에 있는 건", food: "먹는 건" };
    ctx.SIZE_THINGS = [["🍎", "사과"], ["⚽", "공"], ["🐶", "강아지"], ["🎈", "풍선"], ["🍓", "딸기"], ["🐟", "물고기"], ["🌼", "꽃"], ["🚗", "자동차"]];

    ctx.soSize = (n = ctx.items.children.length || 4, nb = ctx.baskets.children.length || 2) => {
      const W = ctx.wrap.clientWidth - 24,
        H = ctx.wrap.clientHeight;
      // 세로 화면: 바구니를 화면 너비 가득 키우고 물건을 바구니 바로 위 풀밭에 (예전에는 바구니가 작고 가운데가 비었음)
      const tall = H > W;
      const g = tall ? U.clamp(W * 0.02, 6, 40) : U.clamp(W * 0.03, 8, 60);
      // rows: 바구니 줄 수 → [바구니 너비, 물건 크기]
      const calc = (rows) => {
        const per = rows === 2 ? 2 : nb;
        const bw = Math.min((W + (tall ? 10 : 0) - g * (per - 1)) / (per === 2 && !tall ? 2.14 : per), (H * (tall ? (rows === 2 ? 0.47 : 0.33) : 0.45)) / 0.722 / rows, tall ? 420 : 350);
        // 세로 화면은 물건과 바구니 사이를 46px 띄움(끌기 판정 여유 40px — 물건을 콕 누르기만 해도 바구니에 놓은 것으로 치지 않게)
        const availH = H - bw * (0.722 * rows + 0.11) - (tall ? 52 : U.clamp(H * 0.05, 14, 44));
        // 물건이 다 보이게 크기 정하기
        let best = 60;
        for (let cols = 1; cols <= n; cols++) {
          const rws = Math.ceil(n / cols);
          const s = Math.min((W - cols * 18) / cols, (availH - rws * 18) / rws);
          if (s > best) best = s;
        }
        return [bw, best];
      };
      // 폰 세로에서 바구니 3개는 한 줄에 106px 밖에 안 돼 2+1 두 줄로 (물건이 88px 아래로 작아지는 낮은 화면은 한 줄 그대로)
      let two = tall && nb === 3 && W < 520,
        r = calc(two ? 2 : 1);
      if (two && r[1] < 88) (two = false), (r = calc(1));
      const bs = ctx.baskets.style;
      bs.setProperty("--bw", Math.floor(r[0]) + "px");
      bs.setProperty("--bg", Math.floor(g) + "px");
      bs.setProperty("--inS", Math.floor(r[0] * 0.33) + "px");
      ctx.wrap.classList.toggle("soTall", tall);
      ctx.baskets.classList.toggle("two", two);
      ctx.items.style.setProperty("--is", Math.floor(U.clamp(r[1], 72, tall ? 190 : 160)) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.soSize());
  },
  start(ctx) {
    ctx.round = 0;
    ctx.themeIdx = { 2: KP.u.rand(ctx.THEMES2.length), 3: KP.u.rand(ctx.THEMES3.length) };
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    const lv = ctx.level;
    const nb = lv === 3 ? 3 : 2;
    const perB = [2, 3, 3][lv - 1];
    // 3단계는 바구니마다 2·2·3개(섞어서) = 7개 — 9개는 아이에게 1~2분이라 길었음
    const perBin = lv === 3 ? U.shuffle([2, 2, 3]) : null;
    const list = nb === 3 ? ctx.THEMES3 : ctx.THEMES2;
    ctx.themeIdx[nb] = (ctx.themeIdx[nb] + 1) % list.length;
    const theme = list[ctx.themeIdx[nb]];
    // 바구니 정보와 물건 만들기
    let bins,
      things,
      cls = "flat"; // 이 판의 화풍(이름표까지 모두 같게)
    if (theme[0] === "SIZE") {
      bins = [
        { key: "big", label: "⭐", name: "큰 것", color: "#e9a85a", cls: "bigB", lab: "big" },
        { key: "small", label: "⭐", name: "작은 것", color: "#9ccc65", cls: "smallB", lab: "small" },
      ];
      const picks = U.sample(ctx.SIZE_THINGS, perB);
      cls = KP.clayCls(picks.map((x) => x[0]).concat("⭐"));
      things = U.shuffle([...picks.map(([em, name]) => ({ em, name: "큰 " + name, key: "big", cls: "big" })), ...U.shuffle(picks).map(([em, name]) => ({ em, name: "작은 " + name, key: "small", cls: "small" }))]);
    } else {
      const used = new Set();
      bins = theme.map((k) => ({ key: k, label: ctx.B[k][0], name: ctx.B[k][1], color: ctx.B[k][2] }));
      things = [];
      const color = theme.some((k) => ctx.COLOR[k]);
      const clay1 = (k) => ctx.B[k][3].filter(([em]) => KP.clayAll(em) && em !== ctx.CLAB[k][0]);
      // 점토 물건이 바구니마다 4개 넘게 있는 주제는 4판에 3판을 점토로만 뽑음(나머지 한 판은 모든 물건에서)
      const only = !color && Math.random() < 0.75 && theme.every((k) => ctx.CLAB[k] && clay1(k).length > 3);
      theme.forEach((k, bi) => {
        const pool = (only ? clay1(k) : ctx.B[k][3]).filter(([em]) => !used.has(em) && !theme.some((o) => o !== k && ctx.B[o][3].some(([e2]) => e2 === em)));
        U.sample(pool, perBin ? perBin[bi] : perB).forEach(([em, name]) => {
          used.add(em);
          things.push({ em, name, key: k });
        });
      });
      if (!color && theme.every((k) => ctx.CLAB[k])) {
        const lab = theme.map((k) => ctx.CLAB[k].find((e) => !used.has(e)));
        cls = lab.every(Boolean) ? KP.clayCls([...used, ...lab]) : "flat";
        if (!cls) bins.forEach((b, i) => (b.label = lab[i]));
      }
      things = U.shuffle(things);
    }
    ctx.bins = bins;
    // 화면
    ctx.items.innerHTML = "";
    ctx.baskets.innerHTML = "";
    ctx.wrap.classList.toggle("soFlat", cls === "flat");
    ctx.soSize(things.length, bins.length); // 물건을 붙이기 전에 크기부터(붙인 뒤에 재면 화면을 두 번 배치해 멈칫)
    const binEls = bins.map((b) => {
      const el = U.el("div", "soBasket " + (b.cls || ""));
      const k = { sea: 0.85, sky: 0.7, ride: 0.8, small: 0.75 }[b.key] || (ctx.COLOR[b.key] ? 0.95 : 0.5);
      const lab = U.el("div", "soLabel", KP.E(b.label, cls) + "<span>" + b.name + "</span>");
      if (b.lab === "small") lab.querySelector(".e").style.transform = "scale(.6)";
      if (b.lab === "big") lab.querySelector(".e").style.transform = "scale(1.15)";
      el.append(ctx.tint(ctx.bkIm[0], b.color, k), ctx.tint(ctx.bkIm[1], b.color, k), lab);
      el.dataset.key = b.key;
      ctx.tap(el, () => {
        A.sfx("tap");
        U.replay(el, "soSq");
        KP.voice.say(b.name + "!");
      });
      ctx.baskets.appendChild(el);
      return el;
    });
    let left = things.length,
      talk = null; // 방금 부른 이름(다음 말에 잘리지 않게)
    const els = things.map((t, i) => {
      const el = U.el("div", "soItem " + (t.cls || ""), KP.E(t.em, cls));
      el.style.setProperty("--i", i);
      if (cls !== "flat" && !t.cls) el.style.setProperty("--ro", U.randf(-7, 7).toFixed(1) + "deg");
      el.dataset.key = t.key;
      ctx.items.appendChild(el);
      const d = KP.drag(el, {
        targets: () => binEls,
        accept: (b) => b.dataset.key === t.key,
        pad: 40, // 바구니 가까이만 놓아도(두 바구니 사이면 가까운 쪽)
        snap: false,
        onPick: () => (talk = KP.voice.say(t.name)),
        onReject: (b) => {
          t.miss = (t.miss || 0) + 1;
          // 같은 물건을 두 번 틀리면 맞는 바구니가 통통 뛰며 이름을 말함
          if (t.miss >= 2)
            ctx.after(1900, () => {
              if (!el.isConnected) return;
              const k = bins.findIndex((x) => x.key === t.key);
              U.replay(binEls[k], "jump");
              KP.voice.say(bins[k].name + "!", { queue: true });
            });
          const bn = bins.find((x) => x.key === b.dataset.key).name;
          // "강아지는 과일이 아니에요…" 에 자연 음성이 없으면 "강아지! 다른 바구니일까?"
          const full = U.josa(t.name, "은/는") + " " + U.josa(bn, "이/가") + " 아니에요. 다른 바구니일까?";
          ctx.miss(b, U.pick([nat(full) ? full : t.name + "! 다른 바구니일까?", "음, 다른 바구니에 넣어 볼까요?"]));
        },
        onDrop: (b) => {
          if (!b) return;
          d.lock();
          const r = el.querySelector(".e").getBoundingClientRect();
          el.remove();
          this.put(ctx, b, t, cls, r);
          A.sfx("drop");
          A.note(A.SCALE[Math.min(A.SCALE.length - 1, things.length - left)], { inst: "marimba", dur: 0.3, vol: 0.25 });
          left--;
          if (left === 0) done();
          else setHint();
        },
      });
      return el;
    });
    // 두 번째 힌트부터는 손가락이 알맞은 바구니까지 움직여 보여 줌(KP.drag 공용 기능)
    const setHint = () => {
      const first = els.find((e) => e.isConnected);
      ctx.hint(() => first, "물건을 끌어서 알맞은 바구니에 넣어요!");
    };
    setHint();
    const line = theme[0] === "SIZE" ? "큰 것은 큰 바구니, 작은 것은 작은 바구니에 넣어요!" : bins.map((b) => (ctx.PHRASE[b.key] || U.josa(b.name, "은/는")) + " " + b.name + " 바구니").join(", ") + "에 넣어요!";
    if (nat(line)) ctx.say(line);
    else {
      // 통째 문장 음성이 없으면(3바구니 등): 공용 문장 + 바구니 이름을 하나씩, 이름 부를 때 그 바구니가 통통
      ctx.say(line, "물건을 끌어서 알맞은 바구니에 넣어요! " + bins.map((b) => b.name + "!").join(" "));
      binEls.forEach((el, k) => ctx.after(2900 + k * 750, () => U.replay(el, "jump")));
    }
    const done = async () => {
      ctx.score.add();
      ctx.round++;
      // 확인하기: 바구니를 하나씩 통통 — 바구니 이름을 말하고 담긴 것이 톡톡 (복습)
      ctx.hint(null);
      const tk0 = ctx.round,
        ses = ctx._session;
      await Promise.race([talk, ctx.wait(3000)]);
      for (let k = 0; k < binEls.length; k++) {
        if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
        const b = binEls[k];
        U.replay(b, "soSq");
        b.querySelectorAll(".soIn .e").forEach((e, j) => ctx.after(j * 120, () => U.replay(e, "soSq")));
        A.note(A.SCALE[Math.min(A.SCALE.length - 1, k * 2)], { inst: "bell", dur: 0.4, vol: 0.2 });
        const said = theme[0] !== "SIZE" ? KP.voice.say(bins[k].name + "!") : null;
        await Promise.all([ctx.wait(850), Promise.race([said, ctx.wait(2500)])]);
      }
      if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
      if (ctx.round === 1 || ctx.round % 3 === 0) {
        await this.pal(ctx, U.pick(binEls));
        if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
      }
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 정리 대장!" : ["다 나눴어요!", "참 잘했어요!", "멋져요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok) this.next(ctx);
    };
  },
  /** 바구니에 쏙: 놓은 자리에서 바구니 위로 떠올랐다가(맨 앞) → 바구니 앞면 뒤로 떨어져 쌓임 */
  put(ctx, b, t, cls, r) {
    const U = KP.u;
    const n = b.querySelectorAll(".soIn").length;
    const inn = U.el("span", "soIn " + (t.cls || ""), KP.E(t.em, cls));
    inn.style.setProperty("--x", [50, 26, 74, 50][n % 4] + "%");
    inn.style.setProperty("--y", [45, 51, 50, 36][n % 4] + "%");
    const top = U.el("div", "soTop");
    top.appendChild(inn);
    b.appendChild(top);
    const front = b.querySelectorAll("canvas")[1];
    const home = () => {
      if (top.isConnected) {
        b.insertBefore(inn, front);
        top.remove();
      }
    };
    const land = () => U.replay(b, "soSq");
    if (!inn.animate) return home(), land();
    const q = inn.getBoundingClientRect(),
      dx = r.left + r.width / 2 - q.left - q.width / 2,
      dy = r.top + r.height / 2 - q.top - q.height / 2,
      k = r.width / Math.max(1, inn.querySelector(".e").getBoundingClientRect().width),
      up = -b.offsetHeight * 0.62;
    const m = (x, y, s, sy) => "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + s.toFixed(3) + "," + (sy || s).toFixed(3) + ")";
    inn.animate([{ transform: m(dx, dy, k) }, { transform: m(dx * 0.25, Math.min(up, dy), 1.06) }], { duration: 170, easing: "ease-out", fill: "forwards" });
    ctx.after(170, () => {
      home();
      inn.getAnimations().forEach((a) => a.cancel());
      inn.animate([{ transform: m(dx * 0.25, up, 1.06), easing: "cubic-bezier(.5,0,.9,.5)" }, { transform: m(0, b.offsetHeight * 0.1, 1.1, 0.8), offset: 0.55 }, { transform: m(0, -b.offsetHeight * 0.05, 0.96, 1.06), offset: 0.78 }, { transform: "none" }], { duration: 430 });
      ctx.after(230, land);
      // 먼저 담긴 물건들도 들썩
      b.querySelectorAll(".soIn .e").forEach((e) => e.parentNode !== inn && ctx.after(240, () => U.replay(e, "soSq")));
    });
  },
  /** 다 나눈 뒤(가끔): 바구니 속에서 친구가 쏙! — 콕 누르면 바로 다음 */
  async pal(ctx, b) {
    const U = KP.u;
    const w = U.el("div", "soPal"),
      im = U.el("img");
    im.src = U.pick(ctx.PALS);
    im.alt = "";
    w.appendChild(im);
    b.insertBefore(w, b.children[1]);
    try {
      im.decode && (await Promise.race([im.decode(), ctx.wait(400)]));
    } catch (e) {}
    if (!ctx._active || !w.isConnected) return;
    if (im.animate) im.animate([{ transform: "translateY(100%)" }, { transform: "translateY(-46%) scale(.94,1.08)", offset: 0.3 }, { transform: "translateY(-34%) scale(1.05,.95)", offset: 0.42 }, { transform: "translateY(-40%)", offset: 0.55 }, { transform: "translateY(-40%) rotate(-7deg)", offset: 0.7 }, { transform: "translateY(-40%) rotate(7deg)", offset: 0.85 }, { transform: "translateY(-40%)" }], { duration: 1050, fill: "forwards", easing: "ease-out" });
    KP.audio.sfx("boing");
    U.replay(b, "soSq");
    b.querySelectorAll(".soIn").forEach((e, j) => e.animate && e.animate([{ transform: "none" }, { transform: "translate(" + [0, -16, 16][j % 3] + "px,-" + (70 + j * 12) + "%) rotate(" + [20, -40, 40][j % 3] + "deg)", offset: 0.4 }, { transform: "none", offset: 0.85 }, { transform: "none" }], { duration: 800, easing: "ease-in-out" }));
    const st = ctx.body;
    await new Promise((res) => {
      const end = () => (st.removeEventListener("pointerdown", end), res());
      ctx.after(350, () => st.addEventListener("pointerdown", end));
      ctx.after(1250, end);
    });
  },
});
