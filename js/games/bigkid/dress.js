/* 날씨 옷 입히기 — 오늘 날씨를 보고 곰돌이에게 알맞은 옷·소품을 끌어다 입히기
   날씨: 더움 ☀️ / 비 🌧️ / 눈 ❄️ / 쌀쌀함 🍂
   1단계: 1개 입히기 (보기 3개 — 틀린 2개는 '확실히 안 맞는 것'만)   2단계: 2개 (보기 4개)   3단계: 3개 (보기 5개)
   말은 자연 음성 조각으로: "모자! 썼어요!", "곰돌이한테 맞는 옷을 끌어다 입혀요!" (화면 문장과 소리 문장을 따로)
   집으면(콕 눌러도) 옷 이름을 말해 줌. 곰돌이가 아니라 장면 어디에 놓아도 입혀 줌(예전엔 몸을 벗어나면 말없이 돌아왔음)
   안 맞는 옷은 "비 오는 날엔 젖어요!" 하고 돌아오고(곰이 땀 뻘뻘·흠뻑·덜덜), 다 입으면 밖에 나가 신나게 논다.
   (2026-12-25) 점토 장면: 사계절 밭 배경 + 점토 곰(자세 6장) + 곰 몸에 맞춘 옷 그림. 옷 그림은 아직 임시(코덱스 d01~d03 를 기다림) — setup 주석 참고 */
"use strict";
KP.game({
  id: "dress",
  icon: "👕",
  name: "날씨 옷 입히기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    /* ---- 점토 장면 (2026-12-25) ----
       배경: 사계절 밭 4장(assets/play-clay/seasons) — 더움=여름, 비=봄+비 구름, 눈=겨울, 쌀쌀=가을
       곰: assets/dress/bear-<자세>.webp 6장(494×644, 발이 밑변·가로 가운데) — wait hot wet puzzled 는 몸이 같아 옷이 그대로 맞고,
           cold(손 모음)·happy(만세)는 팔이 달라 소매 옷·장갑·목도리를 안 입었을 때만 씀
       옷: assets/dress/<이름>.webp — 지금은 코드로 빚은 임시 그림(tools/out/newgames4/b2-fable-make/bake.js).
           코덱스 그림(d01~d03)이 오면 같은 이름으로 바꿔 넣고, 아래 ITEMS 의 자리(곰 그림 494×644 안의 x,y,w,h)만 맞추면 됨.
           plate-<이름>.webp 는 접시 위에서만 쓰는 그림(자리 맞춤 없음, PLATE 목록) */
    KP.css("dress", `
      .drWrap{flex:1;min-height:0;display:flex;padding:0 12px 10px}
      /* 방(room) 하나에 장면이 가득, 옷 선반은 그 위에 얹음(가로: 오른쪽, 세로: 아래). 다 입으면(.out) 선반이 빠지고 장면이 화면 가득 넓어짐
         --it 접시, --tw/--th 선반 폭/높이, --ox/--oy 곰을 선반 없는 쪽으로 비키는 양, --base 곰 발 높이 */
      .drRoom{flex:1;min-width:0;min-height:0;position:relative;container-type:size}
      .drRoom>*{--tw:28cqw;--th:0px;--rows:3;--it:min(calc((100cqh - 44px)/var(--rows)),calc((var(--tw) - 34px)/2));--ox:calc(var(--tw)/-2);--oy:0px;--base:5cqh;--bmax:min(76cqh,100cqw)}
      .drRoom.n3>*,.drRoom.n4>*{--rows:2}
      .drRoom.umb>*{--bmax:min(67cqh,100cqw)}
      .drScene{position:absolute;inset:0;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#b9d9a0}
      .drBg{position:absolute;left:0;top:0;width:calc(100cqw - var(--tw));height:100cqh;background:50% 100%/cover no-repeat;transform-origin:50% 90%;transition:transform .6s ease-in-out}
      .drScene.hot .drBg{background-image:url(assets/play-clay/seasons/summer.jpg)}
      .drScene.rain .drBg{background-image:url(assets/play-clay/seasons/spring.jpg)}
      .drScene.snow .drBg{background-image:url(assets/play-clay/seasons/winter.jpg)}
      .drScene.cool .drBg{background-image:url(assets/play-clay/seasons/autumn.jpg)}
      .drRoom.out .drBg{transform:translateX(calc(var(--tw)/2)) scale(1.4)}
      .drZone{position:absolute;left:0;top:0;width:calc(100cqw - var(--tw));height:100cqh;border-radius:28px;pointer-events:none;z-index:1}
      .drZone.dropHover{outline-offset:-10px}
      .drTint{position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.06) 60%,rgba(255,255,255,0))}
      .drScene.rain .drTint{background:linear-gradient(rgba(70,92,130,.62),rgba(86,108,140,.34) 70%,rgba(86,108,140,.2))}
      .drSky{position:absolute;left:3cqw;top:3cqh;display:flex;align-items:center;gap:1.2cqw;background:#fff7e3;border-radius:999px;padding:.8cqh 2.6cqw .8cqh 1cqw;box-shadow:0 5px 0 rgba(120,80,40,.22);z-index:6}
      .drSky .e{width:min(11cqh,11cqw);height:min(11cqh,11cqw);display:block}
      .drSky .tx{font-size:min(6cqh,6cqw);color:var(--ink)}
      .drProp{position:absolute;pointer-events:none;display:block}
      .drCloud{top:1cqh;left:24cqw;width:min(30cqh,26cqw,180px);z-index:1;animation:drBob 4s ease-in-out infinite}
      .drCloud+.drCloud{left:49cqw}
      @keyframes drBob{50%{transform:translateY(-5%) rotate(-3deg)}}
      .drFx{position:absolute;inset:0;pointer-events:none;z-index:1}
      .drFx i{position:absolute;top:-12%;display:block}
      .drScene.rain .drFx i{width:3px;height:6cqh;background:linear-gradient(transparent,rgba(255,255,255,.9));border-radius:2px;animation:drFall linear infinite}
      .drScene.snow .drFx i{width:1.8cqh;height:1.8cqh;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#dbe8f6);animation:drSnow linear infinite}
      .drScene.cool .drFx i{width:5.5cqh;height:5.5cqh;background:50% 50%/contain no-repeat;animation:drSnow linear infinite}
      @keyframes drFall{to{transform:translateY(125cqh)}}
      @keyframes drSnow{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(3cqw,62cqh) rotate(180deg)}100%{transform:translate(-2cqw,125cqh) rotate(360deg)}}
      /* 곰돌이: 그림 한 장 + 그 위(아래)에 옷 그림을 곰 그림 좌표대로 */
      .drBear{--bh:var(--bmax);position:absolute;left:50%;bottom:var(--base);height:var(--bh);width:calc(var(--bh)*.767);z-index:3;transform:translate(calc(-50% + var(--ox) + var(--bx,0px)),var(--oy));transition:transform .7s ease-in-out;pointer-events:none}
      .drRoom.out .drBear{--ox:0px;--oy:0px}
      .drShadow{position:absolute;left:14%;right:14%;bottom:-2.2%;height:7%;border-radius:50%;background:rgba(60,35,15,.3)}
      .drBob{position:absolute;inset:0;transform-origin:50% 100%;animation:drBreath 3.6s ease-in-out infinite}
      @keyframes drBreath{50%{transform:scale(1.008,.985)}}
      .drBob.hop{animation:drHop .52s ease-in-out infinite}
      @keyframes drHop{0%,100%{transform:scale(1.05,.94)}45%{transform:translateY(-13%) scale(.97,1.04)}}
      .drBob.shiver{animation:drShiver .09s linear infinite}
      @keyframes drShiver{0%,100%{transform:translateX(-1.4%)}50%{transform:translateX(1.4%)}}
      .drBob.oops{animation:drOops .5s ease-in-out 3}
      @keyframes drOops{50%{transform:rotate(-3deg) scale(1.02,.97)}}
      .drBob.got{animation:drGot .45s cubic-bezier(.3,1.5,.5,1)}
      @keyframes drGot{0%{transform:scale(1.07,.9)}45%{transform:translateY(-7%) scale(.96,1.05)}}
      .drPose{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;display:block}
      .drPose.on{opacity:1}
      .drUnder,.drOver{position:absolute;inset:0}
      .drWear{position:absolute}
      .drWear.mir{transform:scaleX(-1)}
      .drWear img{display:block;width:100%;height:100%;animation:drPut .38s cubic-bezier(.2,1.6,.4,1)}
      @keyframes drPut{from{transform:scale(1.35);opacity:0}}
      .drFly{position:absolute;pointer-events:none;z-index:5;width:3.4cqh;animation:drFly .8s ease-out forwards}
      @keyframes drFly{from{transform:translate(0,0);opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(var(--dr,0deg));opacity:0}}
      .drFun{bottom:var(--base);z-index:2;animation:popBig .6s cubic-bezier(.2,1.6,.4,1)}
      .drFun.kick{animation:drKick 1s cubic-bezier(.2,.7,.4,1) forwards}
      @keyframes drKick{to{transform:translate(95cqw,-55cqh) rotate(900deg)}}
      .drFun.wig{animation:drWig .5s ease-in-out infinite}
      @keyframes drWig{50%{transform:rotate(7deg) translateY(-4%)}}
      /* 옷 선반: 나무 쟁반 위 크림색 접시 */
      .drTray{position:absolute;right:0;top:0;bottom:0;width:var(--tw);z-index:2;display:flex;gap:8px;justify-content:center;align-content:center;align-items:center;flex-wrap:wrap;border-radius:24px;padding:10px 6px 16px;transition:transform .45s ease-in;
        background:linear-gradient(#d99a5e,#c77f4a 60%,#b86f3d);box-shadow:inset 0 3px 0 rgba(255,225,180,.55),inset 0 -6px 0 #8a5229,-6px 0 10px rgba(60,30,10,.28)}
      .drRoom.out .drTray{transform:translateX(112%);pointer-events:none}
      .drItem{position:relative;width:var(--it);height:var(--it);border-radius:50%;background:radial-gradient(circle at 38% 30%,#fffdf4,#fff1d2 62%,#f0d9ae);box-shadow:0 5px 0 #d7b783,0 8px 6px rgba(70,35,10,.28);display:flex;align-items:center;justify-content:center}
      .drItem img{width:80%;height:80%;object-fit:contain;display:block;pointer-events:none}
      .drItem:active{transform:scale(.93)}
      .drItem.used{visibility:hidden} /* 자리는 남김: 남은 옷이 손 밑에서 옮겨 다니지 않게 */
      .drItem.off{opacity:.4;pointer-events:none;filter:grayscale(.6)}
      /* 세로 화면: 선반이 아래. 3·4벌은 두 줄로 크게, 5벌은 3+2 */
      @media (orientation:portrait){
        .drWrap{padding:0 6px 8px}
        .drRoom>*,.drRoom.n3>*,.drRoom.n4>*{--tw:0px;--cols:3;--it:min(calc((100cqw - 32px)/var(--cols)),17cqh);--th:calc(var(--it)*2 + 34px);--ox:0px;--base:10cqh;--oy:calc(var(--base) - var(--th) - 2cqh);--bmax:min(112cqw,calc(90cqh - var(--th)))}
        .drRoom.n3>*,.drRoom.n4>*{--cols:2}
        .drRoom.umb>*{--bmax:min(100cqw,calc((95cqh - var(--th))*.775))}
        .drTray{left:0;top:auto;width:auto;height:var(--th);padding:8px 6px 16px;gap:8px;box-shadow:inset 0 3px 0 rgba(255,225,180,.55),inset 0 -6px 0 #8a5229,0 -5px 10px rgba(60,30,10,.22)}
        .drRoom.n3 .drTray,.drRoom.n4 .drTray{padding-left:calc(50cqw - var(--it) - 8px);padding-right:calc(50cqw - var(--it) - 8px)}
        .drRoom.out .drTray{transform:translateY(112%)}
        .drBg{height:calc(100cqh - var(--th) + 24px);transform-origin:50% 100%}
        .drRoom.out .drBg{transform:translateY(calc(var(--th) - 24px)) scale(1.7)}
        .drZone{height:calc(100cqh - var(--th))}
        .drSky{top:1cqh;left:2cqw;padding:3px 14px 3px 5px;gap:4px}
        .drSky .e{width:min(6cqh,10cqw);height:min(6cqh,10cqw)}
        .drSky .tx{font-size:min(4cqh,5.4cqw)}
        .drCloud{left:52cqw}.drCloud+.drCloud{left:74cqw}
      }
      @media (prefers-reduced-motion:reduce){.drBob,.drCloud{animation:none}.drBg,.drBear,.drTray{transition:none}.drFx{display:none}}
    `);
    ctx.WEATHER = {
      hot: { em: "☀️", tx: "더워요", say: "오늘은 해님이 쨍쨍, 아주 더워요!", wrong: "더운 날엔 땀이 뻘뻘 나요! 시원한 걸 골라 볼까?", fun: "공놀이하자! 공을 골대에 뻥!", fx: 0, oops: "hot" },
      rain: { em: "🌧️", tx: "비가 와요", say: "오늘은 주룩주룩 비가 와요!", wrong: "비 오는 날엔 다 젖어요! 다른 걸 골라 볼까?", fun: "물웅덩이에서 첨벙첨벙!", fx: 22, oops: "wet" },
      snow: { em: "❄️", tx: "눈이 와요", say: "오늘은 하얀 눈이 펑펑 와요. 추워요!", wrong: "눈 오는 날엔 추워서 덜덜 떨려요! 따뜻한 걸 골라 볼까?", fun: "눈사람 만들자!", fx: 18, oops: "cold" },
      cool: { em: "🍂", tx: "쌀쌀해요", say: "오늘은 바람이 쌀쌀해요!", wrong: "쌀쌀한 날엔 감기 걸려요! 따뜻한 걸 골라 볼까?", fun: "낙엽 밟기, 바스락바스락!", fx: 8, oops: "cold" },
    };
    const DIR = "assets/dress/";
    ctx.src = (f) => DIR + f + ".webp";
    // 접시 위에서는 따로 그린 그림을 씀: 입은 모습 그대로 놓으면 샌들은 핫도그, 긴바지는 반바지처럼 보여 만 3세가 못 고름(2026-12-25 검사)
    const PLATE = ["sandal", "furboot", "rainboot", "pants", "shorts", "raincoat", "padding", "jumper", "cap", "umbrella"];
    ctx.plate = (f) => ctx.src((PLATE.includes(f) ? "plate-" : "") + f);
    // [그림 파일, 이름, 자리, 맞는 날씨, 곰 그림(494×644) 안의 자리 x,y,w,h] — 신발·장갑은 왼쪽 한 짝(오른쪽은 뒤집어 씀), 우산은 곰 뒤에
    ctx.ITEMS = [
      ["cap", "모자", "hat", ["hot"], [108, 8, 278, 159]],
      ["sunglasses", "선글라스", "eyes", ["hot"], [113, 155, 271, 114]],
      ["tshirt", "반팔 티셔츠", "body", ["hot"], [61, 329, 372, 186]],
      ["shorts", "반바지", "legs", ["hot"], [113, 471, 268, 113]],
      ["sandal", "샌들", "feet", ["hot"], [107, 583, 145, 64]],
      ["umbrella", "우산", "umb", ["rain"], [102, -185, 442, 659]],
      ["rainboot", "장화", "feet", ["rain"], [108, 523, 146, 127]],
      ["raincoat", "노란 우비", "body", ["rain"], [31, 303, 432, 259]],
      ["scarf", "목도리", "neck", ["snow", "cool"], [135, 315, 224, 156]],
      ["mitten", "장갑", "hands", ["snow", "cool"], [7, 387, 135, 137]], // 쌀쌀한 날도 장갑 → 3단계 쌀쌀 판이 4가지 조합 (말: "장갑! 꼈어요!" 자연 음성)
      ["padding", "두꺼운 패딩", "body", ["snow"], [25, 314, 444, 240]],
      ["furboot", "털부츠", "feet", ["snow"], [106, 521, 162, 129]],
      ["jumper", "점퍼", "body", ["cool"], [37, 331, 420, 206]],
      ["pants", "긴바지", "legs", ["cool", "snow", "rain"], [113, 471, 268, 143]], // 비 오는 날도 긴바지(3단계 비 판이 늘 같은 3개였음)
    ];
    ctx.byName = {};
    ctx.ITEMS.forEach((it) => (ctx.byName[it[1]] = it));
    ctx.LAYER = { umb: 0, legs: 2, feet: 3, body: 4, neck: 5, hands: 6, eyes: 7, hat: 8 }; // 겹치는 차례(작을수록 아래, 0 은 곰 뒤)
    ctx.ARMS = ["body", "hands", "neck"]; // 이 자리에 입은 게 있으면 팔이 다른 자세(cold·happy)를 못 씀
    // 날씨별 틀린 보기 (확실히 안 맞는 것만)
    ctx.WRONG = {
      hot: [["목도리"], ["장갑"], ["두꺼운 패딩"], ["털부츠"]],
      rain: [["선글라스", "비 오는 날엔 해님이 없어요!"], ["샌들", "샌들을 신으면 발이 다 젖어요!"], ["모자", "모자는 비에 젖어요! 우산이 필요해요."]],
      snow: [["반바지"], ["샌들"], ["반팔 티셔츠"], ["선글라스", "선글라스는 해님 쨍쨍한 날에 써요!"]],
      cool: [["반바지"], ["샌들"], ["우산", "오늘은 비가 안 와요!"], ["선글라스", "선글라스는 해님 쨍쨍한 날에 써요!"]],
    };
    // 곰 자세 6장은 한 번만 만들어 두고 판마다 다시 붙임(자세를 바꿀 때 깜빡이지 않게 미리 풀어 둠)
    ctx.POSES = {};
    ["wait", "hot", "wet", "cold", "puzzled", "happy"].forEach((k) => {
      const im = U.el("img", "drPose");
      im.alt = "";
      im.draggable = false;
      im.src = ctx.src("bear-" + k);
      if (im.decode) im.decode().catch(() => {});
      ctx.POSES[k] = im;
    });
    ctx.ITEMS.forEach((it) => {
      new Set([ctx.src(it[0]), ctx.plate(it[0])]).forEach((u) => {
        const im = new Image();
        im.src = u;
        if (im.decode) im.decode().catch(() => {});
      });
    });
    ctx.wrap = U.el("div", "drWrap");
    ctx.scene = U.el("div", "drScene");
    ctx.tray = U.el("div", "drTray");
    ctx.room = U.el("div", "drRoom");
    ctx.zone = U.el("div", "drZone"); // 옷을 놓는 곳: 선반을 뺀 장면 전체
    ctx.room.append(ctx.scene, ctx.zone, ctx.tray);
    ctx.wrap.appendChild(ctx.room);
    ctx.body.appendChild(ctx.wrap);
    ctx.round = 0;
    ctx.token = 0;
    // 곰을 콕 누르면 말랑 찌그러지며 웃음(기다리는 동안 눌러 볼 거리)
    ctx.scene.addEventListener("pointerdown", (e) => ctx.poke && ctx.poke(e));
    // 곰·옷이 아닌 빈 곳을 콕 눌러도 반응: 선반의 옷들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.room, {
      skip: ".drItem",
      grab: ".drItem",
      step: 70,
      off: (e) => {
        const br = ctx.room.querySelector(".drBear"),
          r = br && br.getBoundingClientRect();
        return !!(r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom); // 곰은 poke 가 받음
      },
      hop: () => [...ctx.tray.querySelectorAll(".drItem:not(.used)")],
      ok: (p) => !p.classList.contains("used"),
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastW = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const wk = U.pick(Object.keys(ctx.WEATHER).filter((k) => k !== ctx.lastW));
    ctx.lastW = wk;
    const W = ctx.WEATHER[wk];
    const need = lv;
    const nWrong = 2; // 1단계도 보기 3개(찍어서 반반 맞히기 방지) — 틀린 보기는 WRONG(확실히 안 맞는 것)에서만
    const img = (src, cls) => {
      const im = U.el("img", cls || "");
      im.alt = "";
      im.draggable = false;
      im.src = src;
      return im;
    };

    // 장면: 배경 → 하늘 소품 → 날씨 알갱이 → 곰(뒤 옷 · 곰 · 앞 옷) → 날씨 이름표
    const sc = ctx.scene;
    sc.className = "drScene " + wk;
    sc.innerHTML = "";
    sc.append(U.el("div", "drBg"), U.el("div", "drTint"));
    // 더운 날의 해님은 여름 배경 그림에 이미 있음(점토 해를 또 놓으면 해가 둘)
    if (wk === "rain")
      [0, -1.6].forEach((d) => {
        const c = img("assets/clay/cloud-with-rain.webp", "drProp drCloud");
        c.style.animationDelay = d + "s";
        sc.appendChild(c);
      });
    sc.appendChild(U.el("div", "drSky", KP.E(W.em, "flat") + '<span class="tx">' + W.tx + "</span>"));
    const fx = U.el("div", "drFx");
    for (let i = 0; i < W.fx; i++) {
      const p = U.el("i");
      if (wk === "cool") p.style.backgroundImage = "url(" + ctx.src(i % 2 ? "leaf-red" : "leaf-gold") + ")";
      p.style.left = U.randf(0, 100) + "%";
      p.style.animationDuration = (wk === "rain" ? U.randf(0.6, 1.1) : U.randf(4, 8)) + "s";
      p.style.animationDelay = -U.randf(0, 8) + "s";
      fx.appendChild(p);
    }
    sc.appendChild(fx);
    const bear = U.el("div", "drBear"),
      bob = U.el("div", "drBob"),
      under = U.el("div", "drUnder"),
      over = U.el("div", "drOver");
    bob.appendChild(under);
    Object.values(ctx.POSES).forEach((im) => bob.appendChild(im));
    bob.appendChild(over);
    bear.append(U.el("div", "drShadow"), bob);
    sc.appendChild(bear);
    const pose = (k) => Object.keys(ctx.POSES).forEach((n) => ctx.POSES[n].classList.toggle("on", n === k));
    pose("wait");
    const worn = []; // 입은 자리
    const armsFree = () => !worn.some((s) => ctx.ARMS.includes(s));

    // 보기
    // 맞는 옷: 같은 자리(발·몸 등)는 하나만 — 장화+운동화처럼 겹치지 않게
    const good = [];
    U.shuffle(ctx.ITEMS.filter((it) => it[3].includes(wk))).forEach((it) => good.length < need && !good.some((g) => g[2] === it[2]) && good.push(it));
    const bad = U.sample(ctx.WRONG[wk], nWrong).map(([n, msg]) => ({ f: ctx.byName[n][0], n, msg, ok: false }));
    const list = U.shuffle([...good.map(([f, n, slot, , box]) => ({ f, n, slot, box, ok: true })), ...bad]);
    ctx.tray.innerHTML = "";
    ctx.room.className = "drRoom n" + list.length + (good.some((g) => g[2] === "umb") ? " umb" : "");
    let left = need,
      done = false,
      reactT = 0,
      talk = null; // 방금 한 말(마지막 옷 말이 다음 말에 잘리지 않게)
    // 화면: "알맞은 옷 두 가지를 입혀 줘요!" / 소리: 자연 음성이 있는 조각들로
    ctx.say(
      W.say + " 곰돌이한테 " + (need === 1 ? "알맞은 옷을 하나" : "알맞은 옷 " + U.cntWord(need) + " 가지를") + " 입혀 줘요!",
      W.say + " 곰돌이한테 맞는 옷을 끌어다 입혀요!" + (need === 2 ? " 두 개!" : need === 3 ? " 세 가지가 필요해요!" : "")
    );
    /** 곰 몸에서 알갱이(땀·물방울)가 튐 */
    const spray = (n, up) => {
      for (let i = 0; i < n; i++) {
        const d = img(ctx.src("drop"), "drFly");
        d.style.left = 50 + U.randf(-22, 22) + "%";
        d.style.bottom = (up ? 66 : 8) + U.randf(-5, 10) + "%";
        d.style.setProperty("--dx", U.randf(-16, 16) + "cqw");
        d.style.setProperty("--dy", (up ? U.randf(-18, -6) : U.randf(-26, -10)) + "cqh");
        d.style.animationDelay = i * 60 + "ms";
        bear.appendChild(d);
        ctx.after(900 + i * 60, () => d.remove());
      }
    };
    /** 안 맞는 옷을 가져오면 곰이 몸으로 보여 줌: 더우면 땀 뻘뻘, 비 오면 흠뻑, 추우면 덜덜 */
    const react = () => {
      if (done) return;
      const k = W.oops === "cold" && !armsFree() ? "puzzled" : W.oops;
      pose(k);
      bob.classList.remove("got", "shiver", "oops");
      void bob.offsetWidth;
      bob.classList.add(W.oops === "cold" ? "shiver" : "oops");
      if (W.oops !== "cold") spray(5, true);
      ctx.cancel(reactT);
      reactT = ctx.after(1700, () => {
        if (done || tok !== ctx.token) return;
        bob.classList.remove("shiver", "oops");
        pose("wait");
      });
    };
    const els = list.map((it, i) => {
      const b = U.el("div", "drItem item");
      b.appendChild(img(ctx.plate(it.f)));
      b.style.animation = "itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)";
      b.style.animationDelay = 200 + i * 80 + "ms";
      ctx.tray.appendChild(b);
      const d = KP.drag(b, {
        targets: () => [ctx.zone],
        pad: 0,
        snap: false,
        onPick: () => {
          A.sfx("pick");
          KP.voice.say(it.n + "!");
        },
        accept: () => it.ok,
        onReject: () => {
          ctx.miss(b, it.msg || W.wrong);
          react();
          ctx.after(550, () => b.classList.add("off")); // 안 맞는 옷은 흐려짐(같은 것 되풀이 방지)
        },
        onDrop: (t) => {
          if (!t) return;
          d.lock();
          b.style.transform = "";
          b.classList.add("used");
          wear(it);
          left--;
          if (left === 0) finish();
          else hint();
        },
      });
      b._it = it;
      return b;
    });
    const wear = (it) => {
      const pair = it.slot === "feet" || it.slot === "hands";
      const [x, y, w, h] = it.box;
      (pair ? [0, 1] : [0]).forEach((mir) => {
        const el = U.el("div", "drWear" + (mir ? " mir" : ""));
        Object.assign(el.style, { left: ((mir ? 492 - x - w : x) / 494) * 100 + "%", top: (y / 644) * 100 + "%", width: (w / 494) * 100 + "%", height: (h / 644) * 100 + "%", zIndex: ctx.LAYER[it.slot] });
        el.appendChild(img(ctx.src(it.f)));
        (ctx.LAYER[it.slot] ? over : under).appendChild(el);
      });
      worn.push(it.slot);
      ctx.cancel(reactT);
      pose("wait");
      bob.classList.remove("shiver", "oops", "got");
      void bob.offsetWidth;
      bob.classList.add("got");
      A.sfx("snap");
      A.sfx("sparkle");
      const verb = it.slot === "umb" ? "썼어요" : it.slot === "feet" ? "신었어요" : it.slot === "hat" || it.slot === "eyes" ? "썼어요" : it.slot === "hands" ? "꼈어요" : it.slot === "neck" ? "둘렀어요" : "입었어요";
      // "우산을 썼어요!" 처럼 통째로 자연 음성이 있으면 그것, 없으면 "모자! 썼어요!" (조각마다 자연 음성)
      const full = U.josa(it.n, "을/를") + " " + verb + "!";
      const more = left > 1 ? " 하나 더!" : "";
      talk = KP.voice.say((KP.voice._natUrls && KP.voice._natUrls(full) ? full : it.n + "! " + verb + "!") + more);
    };
    ctx.poke = (e) => {
      if (tok !== ctx.token) return;
      const r = bear.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      A.unlock();
      A.sfx("boing");
      if (bob.classList.contains("hop") || bob.classList.contains("shiver")) return;
      bob.classList.remove("got", "oops");
      void bob.offsetWidth;
      bob.classList.add("got");
    };
    const hint = () => {
      const b = els.find((x) => x._it.ok && !x.classList.contains("used"));
      ctx.hint(() => b, W.tx + "! 곰돌이한테 맞는 옷을 끌어다 입혀요!");
    };
    hint();

    /** 밖에서 놀기(긴 장면): 날씨마다 다른 놀이. 끝나면 resolve */
    const play = () => {
      const prop = (src, cls, left, w) => {
        const im = img(src, "drProp drFun " + (cls || ""));
        im.style.left = left;
        im.style.width = w;
        sc.insertBefore(im, bear);
        return im;
      };
      const tall = ctx.room.clientHeight > ctx.room.clientWidth; // 세로 화면은 곰이 화면 폭을 다 써서 조금만 움직임(팔이 잘리지 않게)
      const go = (n) => bear.style.setProperty("--bx", (tall ? n * 0.4 : n) + "cqw");
      bob.classList.remove("got");
      bob.classList.add("hop");
      if (wk === "hot") {
        const ball = prop("assets/clay/soccer-ball.webp", "", "16%", "min(24cqh,17cqw,180px)");
        go(-16);
        ctx.after(950, () => {
          if (tok !== ctx.token) return;
          ball.classList.add("kick");
          A.sfx("boing");
          A.sfx("whoosh");
          go(6);
        });
        ctx.after(2100, () => go(0));
      } else if (wk === "rain") {
        prop(ctx.src("puddle"), "", "calc(50% - min(26cqh,24cqw))", "min(52cqh,48cqw)").style.bottom = "calc(var(--base) - 4cqh)";
        const sp = ctx.every(520, () => {
          if (tok !== ctx.token) return ctx.cancel(sp);
          A.sfx("water");
          spray(6, false);
        });
        ctx.after(3300, () => ctx.cancel(sp));
      } else if (wk === "snow") {
        const man = prop("assets/clay/snowman-without-snow.webp", "", "20%", "min(34cqh,22cqw,190px)");
        A.sfx("pop");
        ctx.after(620, () => man.classList.add("wig"));
        go(9);
        ctx.after(1700, () => go(3));
      } else {
        const leaves = [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const l = prop(ctx.src(i % 2 ? "leaf-red" : "leaf-gold"), "", 22 + i * 3.4 + "%", "min(12cqh,9cqw)");
          l.style.bottom = "calc(var(--base) + " + ((i % 3) * 2.2 - 2) + "cqh)";
          l.style.zIndex = i % 2 ? 4 : 2;
          return l;
        });
        go(-14);
        const burst = () => {
          if (tok !== ctx.token) return;
          A.noise({ dur: 0.18, vol: 0.12, bp: 2400, q: 0.8 });
          leaves.forEach((l, i) => {
            l.style.animation = "none";
            l.style.transition = "transform .7s cubic-bezier(.2,.8,.4,1)";
            l.style.transform = "translate(" + U.randf(-9, 9) + "cqw," + -U.randf(8, 34) + "cqh) rotate(" + U.randf(-200, 200) + "deg)";
            ctx.after(720, () => {
              l.style.transition = "transform .6s ease-in";
              l.style.transform = "translate(" + U.randf(-6, 6) + "cqw,0) rotate(" + U.randf(-60, 60) + "deg)";
            });
          });
        };
        ctx.after(900, burst);
        ctx.after(2300, burst);
      }
      A.melody(
        [["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["C5", 1], ["D5", 1], ["E5", 2]],
        { beat: 0.16, inst: "marimba", vol: 0.22 }
      );
    };

    const finish = async () => {
      ctx.hint(null);
      done = true;
      ctx.cancel(reactT);
      await Promise.all([ctx.wait(1000), Promise.race([talk, ctx.wait(4000)])]);
      if (tok !== ctx.token) return;
      ctx.room.classList.add("out"); // 선반이 빠지고 장면이 넓어짐
      bob.classList.remove("shiver", "oops", "got");
      if (armsFree()) pose("happy"); // 만세는 소매 옷·장갑·목도리가 없을 때만(팔 모양이 달라 옷이 안 맞음)
      // 밖에 나가 노는 긴 장면은 첫 판과 세 판에 한 번만. 평소에는 폴짝 뛰고 바로 축하. 긴 장면도 콕 누르면 건너뜀
      const long = ctx.round % 3 === 0;
      if (long) {
        const out = ctx.say("다 입었다! 밖에 나가서 놀자! " + W.fun);
        play();
        let skip;
        const skipP = new Promise((r) => (skip = r));
        const t0 = performance.now();
        const onDown = () => performance.now() - t0 > 500 && skip();
        sc.addEventListener("pointerdown", onDown);
        await Promise.race([Promise.all([ctx.wait(3400), Promise.race([out, ctx.wait(9000)])]), skipP]);
        sc.removeEventListener("pointerdown", onDown);
      } else {
        bob.classList.add("hop");
        A.sfx("boing");
        await Promise.all([ctx.wait(650), Promise.race([KP.voice.say("다 입었다!"), ctx.wait(2500)])]);
      }
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 옷 입기 박사!" : "날씨에 딱 맞아요!" });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});
