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
   점토 디오라마(2026-12-25): 들판·선로·터널 산·간이역이 한 장면. 그림은 assets/train
     (굽는 법 tools/out/newgames4/b1-train-bake.py), 승객 인형은 assets/clay/pose
     · 자리와 크기는 모두 fit() 이 계산: 칸 폭 --cw, 카드 폭 --tw, 모든 그림은 이 둘의 배수
     · 층: 배경 → 땅(선로·역) → 터널 뒤 → 기차 → 터널 앞 → 카드 → 연기.
       터널은 뒤·앞 두 장이고 기차가 그 사이를 지나가며 가려짐
     · 다 이으면: 승객 만세 → 기적 → 산이 다가오고 기차가 굴속으로 → 산이 뽕! 연기를 뱉고 마지막 칸이 까꿍
     · 좁은 화면(폰 세로)은 반씩 2줄. 떠날 때는 아랫줄이 오른쪽으로 돌아가 윗줄 뒤에 이어 붙음
     · 떠날 때 빈 풀밭에는 배웅하는 친구들(.trBye), 옆이 좁은 폰 세로 3단계는 역·역장도 이때 나타남(.late)
     · 우주 기차(밤)는 땅의 소품도 밤빛 그림(-n)으로 (굽기 tools/out/newgames4/rev-A/bake-train-night.py)
     · 승객은 한 묶음이 모두 점토(점토가 없는 그림은 묶음에서 뺌) */
"use strict";
KP.game({
  id: "train",
  icon: "🚂",
  name: "숫자 기차",
  cat: "study",
  levels: 3,
  hardMiss: 3, // 한 판에 3~5칸을 잇는 놀이 — 3번 넘게 틀린 판만 '힘든 판'으로 셈
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("train", `
      .trWrap{flex:1;min-height:0;position:relative;overflow:hidden;--cw:90px;--tw:110px;background:#9dba4c}
      .trWrap img{display:block;width:100%;max-width:none;pointer-events:none;-webkit-user-drag:none;user-select:none}
      .trBg,.trTint,.trPan,.trTrain,.trFx{position:absolute;pointer-events:none}
      .trBg{left:0;top:0;transform-origin:0 0}
      .trTint{inset:0;background:var(--tint,none)}
      .trPan{left:0;top:0;width:100%;height:100%;transition:transform var(--panT,0s) cubic-bezier(.45,0,.4,1)}
      .trTrain,.trFx{inset:0}
      .trRail{position:absolute;left:-100%;width:300%;background:url(assets/train/rail.webp) repeat-x}
      .trTun{position:absolute;transform-origin:50% 100%}
      .trTun img,.trBg img{height:100%}
      .trProp{position:absolute}
      .trProp:before,.trPal:before,.trLoco:before,.trCar:before{content:"";position:absolute;z-index:-1;left:6%;right:2%;bottom:-3%;height:11%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,32,8,.5),rgba(50,32,8,.28) 55%,transparent)}
      .trProp{z-index:0}
      .trProp .e,.trProp .e img{display:block;width:100%;height:auto}
      .trPal:before{left:24%;right:22%;bottom:4%;height:8%}
      .trLamp{position:absolute;left:0;width:100%;aspect-ratio:1;border-radius:50%;opacity:0;transition:opacity .25s}
      .trLamp.r{top:21%;background:radial-gradient(circle,rgba(255,120,90,.95),rgba(255,70,50,.35) 45%,transparent 68%)}
      .trLamp.g{top:-6%;background:radial-gradient(circle,rgba(190,255,150,.95),rgba(90,240,80,.4) 45%,transparent 68%)}
      .trWrap:not(.ready) .trLamp.r,.trWrap.ready .trLamp.g{opacity:1}
      .trPal{position:absolute;aspect-ratio:1;transform-origin:50% 92%}
      .trPal img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .trPal img.on{opacity:1}
      .trPal.hop{animation:trHop .5s cubic-bezier(.3,.6,.4,1)}
      .trWrap.ready .trPal{animation:trHop .5s cubic-bezier(.3,.6,.4,1) 4}
      @keyframes trHop{0%,100%{transform:none}18%{transform:scale(1.08,.9)}55%{transform:translateY(-16%) scale(.96,1.05)}88%{transform:scale(1.06,.93)}}
      .trWrap:not(.ready) .late{visibility:hidden}
      .trBye{position:absolute;display:none;aspect-ratio:1;transform-origin:50% 92%}
      .trBye:before{content:"";position:absolute;left:24%;right:20%;bottom:4%;height:8%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,32,8,.5),rgba(50,32,8,.28) 55%,transparent)}
      .trBye img{position:relative}
      .trWrap.ready .trBye.on{display:block;animation:trByeIn .45s backwards cubic-bezier(.2,1.4,.4,1),trHop .55s 9 cubic-bezier(.3,.6,.4,1);animation-delay:calc(var(--d)*110ms + 250ms),calc(var(--d)*130ms + 1s)}
      @keyframes trByeIn{from{transform:scale(0)}}
      .trWrap.night .trProp .e{filter:brightness(.62) saturate(.85)}

      .trTrain.enter{animation:trEnter 1.15s cubic-bezier(.2,.8,.3,1)}
      @keyframes trEnter{from{transform:translateX(105%)}}
      .trUnit{position:absolute;width:var(--cw);height:calc(var(--cw)*1.0225);z-index:1}
      .trLoco{width:var(--lw);height:calc(var(--lw)*.78);z-index:2}
      .trLocoIn{position:absolute;inset:0;transform-origin:50% 100%;animation:trBreath 3.4s ease-in-out infinite}
      .trLocoIn>img{position:absolute;inset:0;width:100%;height:100%}
      @keyframes trBreath{50%{transform:scale(1.012,.98)}}
      .trLoco.toot .trLocoIn{animation:trToot .5s cubic-bezier(.3,1.3,.5,1)}
      @keyframes trToot{25%{transform:scale(1.07,.88)}60%{transform:scale(.96,1.08)}}
      .trDrv{position:absolute;left:60%;top:16%;width:23.5%;height:30%;overflow:hidden;background:linear-gradient(#5a3b26,#7a5232)}
      .trDrv img{position:absolute;width:205%;left:-52%;top:-34%}
      .trEye{position:absolute;top:53%;width:5.6%;height:10%;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0 18%,#2a1a14 23%);transform:translate(var(--ex,0),var(--ey,0));transition:transform .18s}
      .trEye i{position:absolute;inset:-8%;border-radius:50%;background:var(--skin);transform:scaleY(0);transform-origin:50% 0;animation:trBlink 4.6s infinite}
      .trEye.a{left:26%}.trEye.b{left:41%}
      .trEye.b i{animation-delay:0s}
      @keyframes trBlink{0%,94%,100%{transform:scaleY(0)}96%,98%{transform:scaleY(1)}}
      .trMouth{position:absolute;left:33%;top:61%;width:6.6%;height:5.5%;border:solid #2a1a14;border-width:0 0 calc(var(--lw)*.014);border-radius:0 0 50% 50%;box-sizing:border-box}
      .trWrap.ready .trMouth{height:9%;background:#8e2f2a;border-width:calc(var(--lw)*.012);border-radius:18% 18% 60% 60%}
      .trCheek{position:absolute;top:63%;width:6%;height:6%;border-radius:50%;background:rgba(255,190,180,.55)}
      .trCheek.a{left:22%}.trCheek.b{left:45.5%}
      .trRod{position:absolute;left:25%;top:82.6%;width:52.5%;height:4.4%;border-radius:99px;background:linear-gradient(#ffd98a,#e2a43a 60%,#a86f1d);box-shadow:0 2px 2px rgba(20,20,40,.35);transform:translate(0,-55%)}
      .trTrain.chug .trRod,.trTrain.enter .trRod{animation:trRod .5s linear infinite}
      @keyframes trRod{0%,100%{transform:translate(0,-85%)}12.5%{transform:translate(2.4%,-60%)}25%{transform:translate(3.6%,0)}37.5%{transform:translate(2.4%,60%)}50%{transform:translate(0,85%)}62.5%{transform:translate(-2.4%,60%)}75%{transform:translate(-3.6%,0)}87.5%{transform:translate(-2.4%,-60%)}}
      .trTrain.chug .trUnit>.trCar,.trTrain.enter .trUnit>.trCar,.trTrain.chug .trLocoIn{animation:trBob .28s ease-in-out infinite;animation-delay:calc(var(--p,0)*-70ms)}
      @keyframes trBob{50%{transform:translateY(-2.6%)}}

      .trCar,.trSlot{position:absolute;inset:0;z-index:0}
      .trCar>img{position:absolute;inset:0;width:100%;height:100%}
      .trCar{transform-origin:50% 100%}
      .trLabel{position:absolute;left:10%;right:10%;top:22.5%;height:50%;border-radius:calc(var(--cw)*.13);background:linear-gradient(#fffaf0,#fff2d8);box-shadow:inset 0 calc(var(--cw)*-.03) 0 rgba(190,140,80,.35),0 calc(var(--cw)*.022) calc(var(--cw)*.03) rgba(50,20,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#33231a}
      .trN{font-size:calc(var(--cw)*.52);line-height:.86;letter-spacing:-.02em}
      .dots .trN{font-size:calc(var(--cw)*.4)}
      .trDots{display:flex;gap:calc(var(--cw)*.028);justify-content:center;margin-top:calc(var(--cw)*.025)}
      .trDots i{width:calc(var(--cw)*.085);height:calc(var(--cw)*.085);border-radius:50%;background:radial-gradient(circle at 36% 30%,rgba(255,255,255,.6),transparent 45%),var(--c)}
      .trLink{position:absolute;left:-10%;bottom:14%;width:14%;height:6.5%;border-radius:99px;background:linear-gradient(#7a5a46,#3f2a1f);z-index:-1}
      .trSlot .trLink{display:none}
      .trBed{position:absolute;left:-2%;bottom:0;width:104%}
      .trBox{position:absolute;left:7%;right:7%;top:5%;height:58%;border-radius:calc(var(--cw)*.14);border:calc(var(--cw)*.035) dashed #c9803a;background:rgba(255,248,224,.86);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.42);line-height:1;color:#b3692a}
      .trSlot:before{content:"";position:absolute;inset:-30% -26% -12%;background:radial-gradient(closest-side,rgba(255,236,120,.95),rgba(255,226,90,.5) 55%,transparent);animation:trGlow 1.5s ease-in-out infinite}
      @keyframes trGlow{0%,100%{opacity:.45}50%{opacity:1}}
      .trSlot.next .trBox{animation:trPulse 1.5s ease-in-out infinite}
      @keyframes trPulse{50%{transform:scale(1.05)}}
      .trUnit.dropHover{outline:none;box-shadow:none;background:none}
      .trUnit.dropHover .trBox{background:#fff3a8;border-style:solid;transform:scale(1.08);animation:none}
      .trCar.fresh{animation:trLand .42s cubic-bezier(.3,.8,.4,1)}
      @keyframes trLand{0%{transform:translateY(-14%)}30%{transform:scale(1.1,.88)}55%{transform:translateY(-5%) scale(.97,1.04)}78%{transform:scale(1.04,.96)}}

      .trPass{position:absolute;left:-12%;right:-12%;bottom:89%;height:70%;overflow:hidden}
      .trPass>span{position:absolute;left:50%;bottom:0;animation:trPeek .55s backwards cubic-bezier(.2,1.5,.4,1);animation-delay:calc(var(--d,0)*60ms)}
      .trPass .doll{width:calc(var(--cw)*1.34);height:calc(var(--cw)*1.34);margin:0 0 calc(var(--cw)*-.47) calc(var(--cw)*-.67)}
      .trPass .thing{width:calc(var(--cw)*.72);height:calc(var(--cw)*.72);margin:0 0 calc(var(--cw)*-.14) calc(var(--cw)*-.36)}
      .trPass img,.trPass .e{width:100%;height:100%;display:block}
      .trPass .doll img+img{position:absolute;inset:0;opacity:0}
      .yay .trPass .doll img{opacity:0}.yay .trPass .doll img+img{opacity:1}
      .yay .trPass>span{animation:trYay .5s ease-in-out infinite alternate;animation-delay:calc(var(--p,0)*-130ms)}
      @keyframes trPeek{from{transform:translateY(100%)}}
      @keyframes trYay{from{transform:rotate(-5deg)}to{transform:translateY(-4%) rotate(5deg)}}

      .trTray{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none}
      .trHold{position:absolute;width:var(--tw);height:calc(var(--tw)*1.0225);--cw:var(--tw);pointer-events:none}
      .trTray .trCar{pointer-events:auto;inset:0;cursor:grab}
      .trTray .trCar.dragging{z-index:5;filter:none}
      .trTray .trCar.dragging:before{opacity:.35;transform:translateY(120%) scale(.8)}
      .trTray .trCar:before{transition:opacity .15s,transform .15s}
      .trTray .trCar.dragging>*{animation:trPick .2s ease-out}
      @keyframes trPick{45%{transform:scale(.9)}}
      .trTray .trCar.help:after{content:"";position:absolute;z-index:-1;inset:-24%;background:radial-gradient(closest-side,rgba(255,240,110,1),rgba(255,226,80,.65) 60%,transparent);animation:trGlow .9s ease-in-out infinite}
      .trTray .trCar.help .trLabel{animation:trPulse .9s ease-in-out infinite;box-shadow:0 0 0 5px var(--sun)}
      .trPuff{position:absolute;opacity:0;animation:trPuff var(--t,1.5s) ease-out forwards}
      .trPuff img{width:100%}
      @keyframes trPuff{0%{opacity:0;transform:translate(-50%,-30%) scale(.3)}14%{opacity:1}65%{opacity:.85}100%{opacity:0;transform:translate(calc(-50% + var(--dx,30px)),calc(-50% + var(--dy,-90px))) scale(1.5)}}
      .trTun.gulp{animation:trGulp .34s ease-in-out}
      @keyframes trGulp{40%{transform:scale(1.03,.965)}75%{transform:scale(.99,1.02)}}
      .trTun.burp{animation:trBurp .6s cubic-bezier(.3,.9,.4,1)}
      @keyframes trBurp{18%{transform:scale(1.06,.9)}42%{transform:scale(.95,1.08)}70%{transform:scale(1.02,.98)}}
      @media (prefers-reduced-motion:reduce){.trLocoIn,.trSlot:before,.trSlot.next .trBox{animation:none}}
    `);
    const DIR = (ctx.DIR = "assets/train/");
    const im = (ctx.im = (n) => '<img src="' + (n.includes("/") ? n : DIR + n + ".webp") + '" alt="" draggable="false">');
    ctx.COLORS = ["#d8432f", "#d99400", "#3f9430", "#2f7cc0", "#8450bb", "#dd5a84", "#1c918a", "#dd6d17", "#4a5db8", "#8d5630"]; // 점 색 (칸 그림 car1~10 과 같은 색)
    // 기차 종류: 승객(모두 점토)·기관차 색·배경 빛·풀밭 장식
    const doll = (k) => "assets/clay/pose/" + k + "-",
      dino = (c) => DIR + "dino-" + c + "-";
    ctx.THEMES = [
      { name: "동물", loco: "red", skin: "#d8463c", dolls: ["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"].map(doll), deco: "🌼" },
      { name: "과일", loco: "green", skin: "#57a146", who: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍑", "🍒", "🍋", "🍐", "🥝"], tint: "linear-gradient(rgba(255,196,92,.34),rgba(255,214,120,.1) 60%)", deco: "🌻" },
      { name: "공룡", loco: "purple", skin: "#8a60be", dolls: [doll("dino"), dino("blue"), dino("purple"), dino("orange")], tint: "linear-gradient(rgba(255,140,84,.34),rgba(255,190,110,.12) 60%)", deco: "🌼" },
      { name: "바다", loco: "teal", skin: "#2f9ba4", who: ["🐠", "🐙", "🦀", "🐳", "🐬", "🐢", "🐟", "🐡", "🦈"], tint: "linear-gradient(rgba(90,214,255,.3),rgba(90,220,230,.14))", deco: "🦀" },
      { name: "꽃", loco: "pink", skin: "#e47699", who: ["🌷", "🌻", "🌼", "🦋", "🐝", "🐛"], tint: "linear-gradient(rgba(255,150,205,.3),rgba(255,190,215,.08) 60%)", deco: "🌷" },
      { name: "우주", loco: "indigo", skin: "#545fbb", who: ["🚀", "🌙", "⭐", "☀️"], night: true, deco: "🌼" },
    ];
    // 점토가 없는 그림이 섞이면 묶음에서 뺌 → 한 판의 승객은 늘 한 화풍
    ctx.THEMES.forEach((t) => {
      if (!t.who) return;
      const ok = t.who.filter((e) => KP.clayAll([e]));
      if (ok.length >= 3) t.who = ok;
    });
    const layer = (cls, html) => {
      const e = U.el("div", cls, html);
      ctx.wrap.appendChild(e);
      return e;
    };
    ctx.wrap = U.el("div", "trWrap");
    ctx.bg = layer("trBg");
    layer("trTint");
    ctx.ground = layer("trPan");
    ctx.tunB = layer("trPan", '<div class="trTun"></div>');
    ctx.train = layer("trTrain");
    ctx.tunF = layer("trPan", '<div class="trTun"></div>');
    ctx.bye = ["bear", "dog", "cat"].map((k, i) => {
      const e = layer("trBye", im("assets/clay/pose/" + k + "-happy.webp"));
      e.style.setProperty("--d", i);
      return e;
    });
    ctx.tray = layer("trTray");
    ctx.fx = layer("trFx");
    ctx.body.appendChild(ctx.wrap);
    // 땅에 놓는 것: 윗선로·(두 줄일 때)아랫선로·카드 선로, 간이역과 토끼 역장, 신호등, 장식
    const put = (cls, html) => {
      const e = U.el("div", cls, html);
      ctx.ground.appendChild(e);
      return e;
    };
    ctx.rails = [0, 1, 2, 3].map(() => put("trRail"));
    ctx.station = put("trProp", im("station"));
    ctx.pal = put("trPal", ["stand", "wave", "happy", "stop"].map((p) => im("assets/clay/pose/rabbit-" + p + ".webp")).join(""));
    ctx.signal = put("trProp", im("signal") + '<i class="trLamp r"></i><i class="trLamp g"></i>');
    ctx.deco = [put("trProp"), put("trProp", im("bush"))];
    // 밤 기차일 때 갈아 끼울 그림 [img, 낮, 밤]
    const night = [ctx.station, ctx.pal, ctx.signal, ctx.deco[1], ...ctx.bye].flatMap((e) => [...e.querySelectorAll("img")]).map((x) => {
      const d = x.getAttribute("src");
      return [x, d, DIR + d.split("/").pop().replace(".webp", "-n.webp")];
    });
    ctx.setNight = (on) => {
      ctx.wrap.classList.toggle("night", on);
      night.forEach((q) => q[0].getAttribute("src") !== q[on ? 2 : 1] && (q[0].src = q[on ? 2 : 1]));
    };
    // 처음 보이는 순간 빈 칸이 없게 미리 불러 둠
    ctx.keep = ["smoke", "slot", "rail", "tunnel-back", "tunnel-front"].concat(Array.from({ length: 10 }, (_, i) => "car" + (i + 1))).map((n) => Object.assign(new Image(), { src: DIR + n + ".webp" }));
    // 출발 연출 건너뛰기 (finish 가 ctx.trSkip 을 걸어 둔 동안만)
    ctx.wrap.addEventListener("pointerdown", () => ctx.trSkip && ctx.trSkip());
    // 기관차 눈이 손가락을 따라감
    ctx.wrap.addEventListener("pointermove", (e) => {
      const n = performance.now();
      if (!ctx.loco || n - (ctx._look || 0) < 90) return;
      ctx._look = n;
      const c = U.center(ctx.loco),
        a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
      ctx.loco.style.setProperty("--ex", (Math.cos(a) * 28).toFixed(0) + "%");
      ctx.loco.style.setProperty("--ey", (Math.sin(a) * 26).toFixed(0) + "%");
    });
    ctx.round = 0;
    ctx.token = 0;
    // 화면을 돌리면 자리·크기·줄 나눔만 다시 맞춤 (판은 그대로)
    let rt = null;
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (rt) ctx.cancel(rt);
      rt = ctx.after(250, () => !ctx.going && this.fit(ctx));
    });
  },
  /** 토끼 역장 표정: stand·wave·happy·stop (ms 뒤 기다림으로) */
  mood(ctx, i, ms) {
    [...ctx.pal.children].forEach((x, k) => x.classList.toggle("on", k === i));
    if (ctx._mood) ctx.cancel(ctx._mood);
    ctx._mood = ms ? ctx.after(ms, () => this.mood(ctx, 0)) : null;
    if (i > 1) KP.u.replay(ctx.pal, "hop");
  },
  /** 연기 한 덩이 (x, y: 무대 안 자리) */
  puff(ctx, x, y, size, o = {}) {
    if (ctx.fx.childElementCount > 9) return;
    const s = KP.u.el("div", "trPuff", ctx.im("smoke"));
    s.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + size + "px;--dx:" + (o.dx == null ? size * 0.7 : o.dx) + "px;--dy:" + (o.dy == null ? -size * 1.7 : o.dy) + "px;--t:" + (o.t || 1.5) + "s";
    ctx.fx.appendChild(s);
    ctx.after((o.t || 1.5) * 1000 + 60, () => s.remove());
  },
  /** 굴뚝에서 칙! */
  chimney(ctx, k = 1, o) {
    if (!ctx.loco || !ctx.loco.isConnected) return;
    const r = ctx.loco.getBoundingClientRect(),
      w = ctx.wrap.getBoundingClientRect();
    this.puff(ctx, r.left - w.left + r.width * 0.275, r.top - w.top, r.width * 0.3 * k, o);
  },
  /** 모든 자리와 크기: 기관차 + 칸 total 개가 한 줄에 들어가는 가장 큰 크기. 50px(세로 화면은 84px)보다 작아지면 반씩 2줄 */
  fit(ctx) {
    const total = ctx.total || 0,
      W = ctx.wrap.clientWidth,
      H = ctx.wrap.clientHeight;
    if (!total || !W || !H) return;
    const holds = [...ctx.tray.children],
      nCard = Math.max(1, holds.length);
    const px = (el, o) => {
      for (const k in o) el.style[k] = Math.round(o[k] * 10) / 10 + "px";
    };
    // --- 크기
    let per = total,
      L = 1.5, // 기관차 폭(칸의 배수)
      P = 1.08, // 칸 간격
      side = 14;
    const cap = Math.min(ctx.level === 1 ? 156 : 140, H * 0.3);
    let cw = (W - side * 2) / (L + per * P);
    if (cw < 50 || (W < H && total > 4 && cw < 84)) {
      per = Math.ceil(total / 2);
      L = 1.22;
      P = 1.03;
      side = 5;
      cw = (W - side * 2) / (L + per * P);
    } else if (W < H && cw < cap) cw = (W - (side = 8) * 2) / ((L = 1.3) + per * (P = 1.05)); // 폰 세로: 기관차를 조금 줄이고 칸을 키움
    const split = per < total,
      rows = split ? 2 : 1;
    cw = Math.min(cap, cw);
    // 카드: 한 줄에 다 놓거나 반씩 두 줄
    let tw = Math.min(140, H * (W > H ? 0.29 : 0.17)),
      cper = nCard;
    if ((W - 20) / (nCard * 1.16) < Math.min(tw, 84)) cper = Math.ceil(nCard / 2);
    tw = Math.min(tw, (W - 20) / (cper * 1.16));
    const crow = Math.ceil(nCard / cper);
    // --- 세로 자리: 남는 높이를 위·사이·아래로 나눔
    const need = () => cw * (1.62 + (rows - 1) * 1.76 + 0.16) + tw * (1.03 * crow + 0.34 * (crow - 1) + 0.16);
    if (need() > H - 14) {
      const k = (H - 14) / need();
      cw *= k;
      tw *= k;
    }
    cw = Math.floor(cw);
    tw = Math.floor(tw);
    const free = H - need(),
      lw = cw * L,
      p = cw * P,
      y1 = free * 0.42 + cw * 1.62, // 바퀴가 닿는 줄
      y2 = y1 + cw * 1.76,
      ty = H - tw * 0.16 - free * 0.2; // 맨 아래 카드 줄 바퀴
    ctx.wrap.style.setProperty("--cw", cw + "px");
    ctx.wrap.style.setProperty("--tw", tw + "px");
    ctx.wrap.style.setProperty("--lw", lw + "px");
    ctx.wrap.classList.toggle("split", split);
    // --- 가로 자리: 터널 산이 들어갈 만큼 남으면 다 보이고, 아니면 왼쪽 가장자리만 살짝
    const trainW = lw + per * p,
      tunW = cw * 2.9,
      tunH = cw * 2.62,
      spare = W - trainW;
    const seen = spare > tunW + cw * 0.3;
    const x0 = seen ? tunW + (spare - tunW) * 0.4 : split ? side : spare / 2;
    const tunX = seen ? 0 : Math.max(0, x0 - cw * 0.25) - tunW;
    ctx.geo = { W, cw, p, x0, y1, y2, per, split, tunX, tunW, crown: cw * 1.999, trainAll: lw + total * p };
    // --- 배경: 지평선을 기차 뒤쪽 높이에 맞춤
    const wide = W / H > 0.9,
      kind = (ctx.theme.night ? "night" : "bg") + (wide ? "-l" : "-p");
    if (ctx.bg.dataset.k !== kind) {
      ctx.bg.dataset.k = kind;
      ctx.bg.innerHTML = ctx.im(kind);
    }
    const iw = wide ? 1024 : 688,
      ih = wide ? 688 : 1024,
      hz = wide ? 0.467 : 0.279;
    const want = KP.u.clamp(y1 - cw * 0.62, H * 0.2, H * 0.46);
    const sc = Math.max((W + 24) / iw, (H + 50 - want) / (ih * (1 - hz)), want / (ih * hz));
    px(ctx.bg, { width: iw * sc });
    ctx.bg.style.height = ih * sc + "px";
    ctx.bg.style.transform = "translate(" + -(iw * sc - W) * (ctx.bgX || 0.5) + "px," + (want - ih * hz * sc) + "px)";
    // --- 선로 (터널 그림 속 선로와 침목 간격이 맞물리게)
    const rail = (r, y, s, off) => {
      r.style.display = "";
      px(r, { top: y - s * 0.29, height: s * 0.42 });
      r.style.backgroundSize = s * 0.966 + "px " + s * 0.42 + "px";
      r.style.backgroundPositionX = W + off + "px";
    };
    ctx.rails.forEach((r) => (r.style.display = "none"));
    rail(ctx.rails[0], y1, cw, tunX);
    if (split) rail(ctx.rails[1], y2, cw, 0);
    // --- 터널
    [ctx.tunB, ctx.tunF].forEach((l) => px(l.firstChild, { left: tunX, top: y1 + cw * 0.13 - tunH, width: tunW, height: tunH }));
    // --- 기차
    if (ctx.loco) px(ctx.loco, { left: x0, top: y1 - lw * 0.78 });
    (ctx.units || []).forEach((u) => {
      const k = +u.dataset.pos - 1,
        two = split && k >= per;
      px(u, { left: x0 + lw + (two ? k - per : k) * p + (p - cw) * 0.5, top: (two ? y2 : y1) - cw * 1.0225 });
      u.style.setProperty("--p", k);
    });
    // --- 카드
    holds.forEach((h, i) => {
      const r = Math.floor(i / cper),
        n = Math.min(cper, nCard - r * cper),
        gap = Math.min(tw * (cper > 4 ? 0.2 : 0.3), (W - 16 - n * tw) / n);
      const w = n * tw + (n - 1) * gap,
        y = ty - (crow - 1 - r) * tw * 1.37;
      px(h, { left: (W - w) / 2 + (i % cper) * (tw + gap), top: y - tw * 1.0225 });
    });
    for (let r = 0; r < crow; r++) rail(ctx.rails[2 + r], ty - (crow - 1 - r) * tw * 1.37, tw, r * 40);
    // --- 카드 양옆 빈 풀밭: 간이역 + 토끼 역장, 신호등
    const cardsW = cper * tw * (cper > 4 ? 1.2 : 1.3),
      top = ty - (crow - 1) * tw * 1.37, // 맨 윗줄 카드 바퀴
      yb = (split ? y2 : y1) + cw * 0.14, // 기차 선로 아래
      gap = top - tw * 1.05 - yb;
    let room = (W - cardsW) / 2 - 12,
      base = top - tw * 0.2,
      sw = Math.min(tw * 1.75, room * 0.72, (base - yb) * 1.25),
      show = room > 96;
    if ((!show || (W < H && gap > tw * 1.2)) && gap > 80) {
      // 옆이 좁거나(폰 세로) 가운데가 많이 비면(세로로 든 태블릿) 기차와 카드 사이 풀밭에
      show = true;
      room = W * 0.5;
      base = top - tw * 1.05 - gap * 0.06;
      sw = Math.min(gap * 1.08, W * 0.4);
    }
    // 카드가 두 줄이라 자리가 없으면(폰 세로 3단계) 떠날 때 비는 카드 자리에 나타남. 땅이 -tunX 만큼 밀려도 제자리에 오게 미리 당겨 둠
    const late = !show,
      off = late ? tunX : 0;
    if (late) {
      room = W * 0.5;
      sw = Math.min((base - yb) * 1.1, W * 0.4);
    }
    [ctx.station, ctx.pal, ctx.signal, ...ctx.deco].forEach((e) => e.classList.toggle("late", late));
    let stL = 0,
      stR = 0;
    {
      const pw = Math.min(sw * 1.05, room - sw * 0.5),
        gw = sw * 0.32;
      stL = room * 0.03 + 4 - tunX;
      stR = stL + sw * 0.98 + pw * 0.6;
      px(ctx.station, { left: off + room * 0.03 + 4, top: base - sw * 0.84, width: sw });
      px(ctx.pal, { left: off + 4 + room * 0.03 + sw * 0.98 - pw * 0.24, top: base - pw * 0.9 + 3, width: pw });
      px(ctx.signal, { left: off + W - room * 0.42, top: base - gw * 2.74, width: gw });
    }
    ctx.deco.forEach((d, i) => {
      const dw = tw * (i ? 0.72 : 0.42);
      d.style.display = room > 150 ? "" : "none";
      px(d, { left: off + W - (i ? room * 0.26 : room * 0.62 + dw * 0.5), top: base - dw * (i ? 0.67 : 0.95) + (i ? 6 : 2), width: dw });
    });
    // --- 떠날 때 배웅하는 친구들: 역 옆 빈 풀밭 가운데 넓은 쪽. 역이 윗줄에 있으면(폰 세로) 아랫줄 전체
    const by = ty - tw * 0.2, // 발 자리: 카드 선로 바로 뒤
      own = late || by - base > tw * 0.5;
    let a = 10,
      b = W - 10;
    if (!own) {
      const end = W - room * 0.62 - tw * 0.42;
      if (stL - 20 > end - stR) b = stL - 10;
      else (a = stR + 10), (b = end);
    }
    const fs = Math.min(own ? (by - base) * 1.35 : (by - yb) * 1.05, H * 0.34, W * 0.36, (b - a) * 0.95),
      nf = Math.min(3, Math.floor((b - a) / (fs * 0.78))),
      stepF = Math.min((b - a) / Math.max(1, nf), fs * 1.15);
    ctx.bye.forEach((e, i) => {
      e.classList.toggle("on", fs > 56 && i < nf);
      px(e, { left: (a + b) / 2 + (i - (nf - 1) / 2) * stepF - fs / 2, top: by - fs * 0.92, width: fs });
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.l3n = 0; // 3단계 디딤판 판 수 (열 때마다 처음 2판)
    ctx.lastPre = -1; // 열고 첫 판은 늘 1부터
    ctx.themeBag = [];
    ctx.fx.innerHTML = "";
    // 가만히 있을 때도 굴뚝에서 이따금 폭
    ctx.every(2700, () => !ctx.going && this.chimney(ctx, 0.62, { t: 2 }));
    // 놀이 틀이 먼저 보인 뒤 한 박자 쉬고 기차를 만듦 (한꺼번에 하면 느린 기기에서 여는 순간 멈칫)
    ctx.after(40, () => this.next(ctx));
  },
  stop(ctx) {
    ctx.trSkip = null;
    ctx.token++;
  },
  car(ctx, n, dots) {
    const c = KP.u.el("div", "trCar" + (dots ? " dots" : ""), ctx.im("car" + (((n - 1) % 10) + 1)) + '<div class="trLabel"><span class="trN">' + n + "</span>" + (dots ? '<span class="trDots">' + "<i></i>".repeat(n) + "</span>" : "") + "</div>");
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
    ctx.going = false;
    ctx.wrap.classList.remove("ready");
    ctx.wrap.style.setProperty("--panT", "0s"); // 산이 미끄러져 돌아가는 모습이 안 보이게
    [ctx.ground, ctx.tunB, ctx.tunF].forEach((l) => (l.style.transform = ""));
    ctx.train.getAnimations && ctx.train.getAnimations().forEach((x) => x.cancel());
    ctx.train.style.transform = "";
    ctx.train.className = "trTrain";
    ctx.train.innerHTML = "";
    ctx.tray.innerHTML = "";
    void ctx.train.offsetWidth;
    ctx.train.classList.add("enter");
    ctx.after(1200, () => tok === ctx.token && ctx.train.classList.remove("enter"));
    A.sfx("whoosh");

    // 이번 기차 종류 (여섯 가지를 다 돌고 나서 다시, 같은 기차 연달아 없음)
    if (!ctx.themeBag.length) {
      ctx.themeBag = U.shuffle([...ctx.THEMES]);
      if (ctx.themeBag[0] === ctx.theme) ctx.themeBag.push(ctx.themeBag.shift());
    }
    const theme = (ctx.theme = ctx.themeBag.shift());
    ctx.wrap.style.setProperty("--tint", theme.tint || "none");
    ctx.bgX = [0.5, 0.05, 0.95][U.rand(3)];
    const nt = theme.night ? "-n" : "";
    ctx.tunB.firstChild.innerHTML = ctx.im("tunnel-back" + nt);
    ctx.tunF.firstChild.innerHTML = ctx.im("tunnel-front" + nt);
    ctx.deco[0].innerHTML = KP.E(theme.deco);
    ctx.setNight(!!theme.night);
    const pool = theme.dolls || theme.who,
      thingCls = theme.who ? KP.clayCls(theme.who) : "";
    let crowd = [],
      lastP = null;
    /** 승객 한 명 태우기 (인형은 손 흔들기 → 출발 때 만세 두 장) */
    const board = (u, d) => {
      const car = u.querySelector(".trCar");
      if (!car || car.querySelector(".trPass")) return false;
      if (!crowd.length) {
        crowd = U.shuffle([...pool]);
        if (crowd[crowd.length - 1] === lastP) crowd.unshift(crowd.pop());
      }
      const w = (lastP = crowd.pop());
      const p = U.el("div", "trPass", theme.dolls ? '<span class="doll">' + ctx.im(w + "wave.webp") + ctx.im(w + "happy.webp") + "</span>" : '<span class="thing">' + KP.E(w, thingCls) + "</span>");
      p.style.setProperty("--d", d || 0);
      car.appendChild(p);
      return true;
    };

    const loco = (ctx.loco = U.el(
      "div",
      "trUnit trLoco",
      '<div class="trLocoIn"><div class="trDrv">' + ctx.im("assets/clay/pose/bear-stand.webp") + "</div>" + ctx.im("loco-" + theme.loco) + '<b class="trCheek a"></b><b class="trCheek b"></b><b class="trEye a"><i></i></b><b class="trEye b"><i></i></b><b class="trMouth"></b><b class="trRod"></b></div>',
    ));
    loco.style.setProperty("--skin", theme.skin);
    ctx.train.appendChild(loco);
    this.mood(ctx, 1, 2600);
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
      const inner = blanks.has(n) ? U.el("div", "trSlot", '<div class="trBed">' + ctx.im("slot") + '</div><div class="trBox">?</div>') : this.car(ctx, n, dots);
      inner.appendChild(U.el("span", "trLink"));
      u.appendChild(inner);
      u.dataset.n = n;
      u.dataset.pos = k; // 화면에서 몇 번째 칸인지 (2줄 나눔용)
      units.push(u);
      if (!seq || !blanks.has(n)) ctx.train.appendChild(u);
      if (!blanks.has(n)) board(u, k + 6); // 이미 붙어 있는 칸에는 처음부터 타고 있음
    }
    const unitOf = (n) => units.find((u) => +u.dataset.n === n);
    ctx.total = total;
    ctx.units = units;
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
    ctx.say(seq ? (pre ? preSay : "기차 칸을 1부터 순서대로 이어 주세요!") : rev ? "열! 아홉! 여덟! 빈칸에 들어갈 숫자를 찾아요!" : "빈칸에 어떤 숫자가 들어갈까요? 기차를 이어 주세요!", seq ? true : rev ? "열! 아홉! 여덟! 빈 칸에 들어갈 숫자를 찾아요!" : "빈 칸에 어떤 숫자가 들어갈까요? 기차를 이어 주세요!"); // 화면은 '빈칸', 말은 녹음된 글자 그대로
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
      const hold = U.el("div", "trHold"); // 카드가 빠져도 남은 카드가 움직이지 않게 자리를 따로 둠
      hold.appendChild(c);
      ctx.tray.appendChild(hold);
      const d = KP.drag(c, {
        targets: () => nearSlot(c),
        pad: 46, // 칸 옆쪽을 잡고 끌어도 놓이게(가장 가까운 빈 칸 하나만 보므로 넓혀도 헷갈리지 않음)
        accept: (u) => !fake && +u.dataset.n === n,
        onReject: (u) => {
          const want = +u.dataset.n;
          // 두 번 틀리면 이 칸에 맞는 카드가 두근두근 (다음 칸을 맞히면 사라짐)
          const help = ++wrong >= 2;
          this.mood(ctx, 3, 1200);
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
          board(u, 2);
          U.replay(loco, "toot");
          this.chimney(ctx, 1);
          this.mood(ctx, 2, 1100);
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
    this.fit(ctx);
    const hint = () => {
      const want = seq ? nextN : rev ? Math.max(...blanks) : Math.min(...blanks);
      const c = cars.find((x) => +x.dataset.n === want && !x.dataset.fake);
      ctx.hint(() => c, seq ? (want === 1 ? "1번 칸을 끌어서 기차 뒤에 붙여요!" : U.NAT[want - 1] + " 다음은 몇일까? 찾아서 붙여요!") : "빈 칸에 들어갈 숫자를 찾아요!");
    };
    hint();

    const finish = async () => {
      ctx.hint(null);
      await ctx.wait(450);
      for (let i = 0; i < 8 && KP.voice.busy(); i++) await ctx.wait(80); // 마지막 숫자를 끝까지 말한 뒤에
      if (tok !== ctx.token) return;
      // 모두 만세
      units.forEach((u) => board(u));
      ctx.going = true;
      ctx.train.classList.remove("enter");
      ctx.train.classList.add("yay");
      ctx.wrap.classList.add("ready");
      this.mood(ctx, 2);
      A.sfx("pop");
      // 둘째 판부터: 화면을 누르면 출발 연출 건너뛰기
      let skipped = false;
      const skip = ctx.round > 0 ? new Promise((r) => (ctx.trSkip = () => ((skipped = true), r()))) : new Promise(() => {});
      const pause = (ms) => (skipped ? Promise.resolve() : Promise.race([ctx.wait(ms), skip]));
      const gone = () => tok !== ctx.token || !ctx._active;
      ctx.say(theme.name === "동물" ? "칙칙폭폭! 친구들이 탔어요. 출발!" : "칙칙폭폭! " + theme.name + " 기차! 출발!");
      await pause(1500);
      if (gone()) return;
      // 기적 소리 + 산이 다가옴
      const g = ctx.geo;
      A.tone(660, { dur: 0.45, vol: 0.16, type: "triangle" });
      A.tone(830, { dur: 0.45, vol: 0.12, type: "triangle", when: 0.02 });
      U.replay(loco, "toot");
      this.chimney(ctx, 1.5);
      ctx.after(140, () => ctx.going && this.chimney(ctx, 1.2, { dx: 0 }));
      let k = 0;
      const tunRight = () => ctx.tunB.firstChild.getBoundingClientRect().right;
      const steam = ctx.every(230, () => {
        A.noise({ dur: 0.12, vol: 0.06 + (k % 2) * 0.03, bp: 700, q: 1 });
        // 굴뚝이 굴 밖에 있는 동안만 연기
        if (k++ % 2 === 0 && loco.getBoundingClientRect().left > tunRight() - g.cw * 0.9) this.chimney(ctx, 1.25, { dx: g.cw * 1.1, dy: -g.cw * 0.9, t: 1.3 });
      });
      await pause(420);
      if (gone()) return;
      ctx.train.classList.add("chug");
      const panMs = g.tunX < 0 ? 900 : 0;
      ctx.wrap.style.setProperty("--panT", panMs + "ms");
      [ctx.ground, ctx.tunB, ctx.tunF].forEach((l) => (l.style.transform = "translateX(" + -g.tunX + "px)"));
      if (g.split && !skipped) {
        // 아랫줄은 오른쪽으로 돌아 나가 윗줄 뒤에 이어 붙음
        const low = units.filter((u) => +u.dataset.pos > g.per);
        low.forEach((u) => ((u.style.transition = "transform .6s cubic-bezier(.5,0,.9,.6)"), (u.style.transform = "translateX(" + g.W + "px)")));
        await pause(640);
        if (gone()) return;
        low.forEach((u) => {
          u.style.transition = "none";
          u.style.transform = "translate(" + g.per * g.p + "px," + (g.y1 - g.y2) + "px)";
        });
      } else await pause(Math.max(panMs * 0.45, 380));
      if (gone()) return;
      if (!skipped && !KP.voice.busy()) KP.voice.say("칙칙폭폭! 칙칙폭폭!"); // '○○ 기차! 출발!' 이 아직이면 끊지 않음
      // 굴속으로: 맨 뒤 칸까지 돌문 안쪽(crown)을 지나면 다 들어간 것
      const all = g.x0 + g.trainAll - g.crown + g.cw * 0.5,
        ms = g.split ? 2500 : 2100;
      const move = (x) => (ctx.train.style.transform = "translateX(" + -x + "px)");
      const run = (frames, opt) => {
        if (skipped) return;
        try {
          return ctx.train.animate(frames, opt);
        } catch (_) {}
      };
      const tx = (x) => ({ transform: "translateX(" + -x + "px)" });
      const both = [ctx.tunB.firstChild, ctx.tunF.firstChild];
      const wob = (cls) => both.forEach((b) => U.replay(b, cls));
      run([tx(0), tx(all)], { duration: ms, easing: "cubic-bezier(.5,0,.75,.75)" });
      move(all);
      // 꿀꺽꿀꺽: 기차가 들어가는 동안 산이 들썩
      const gulp = ctx.every(400, () => loco.getBoundingClientRect().left < tunRight() - g.tunW * 0.35 && wob("gulp"));
      await pause(ms);
      ctx.cancel(gulp);
      ctx.cancel(steam);
      if (gone()) return;
      if (!skipped) {
        // 뽕! 산이 연기를 뱉고, 마지막 칸이 까꿍
        wob("burp");
        A.sfx("boing");
        const mx = g.crown + g.cw * 0.1,
          my = g.y1 - g.cw * 0.5;
        [[1.5, -0.5, 0.9], [2.1, -1.1, 0.7], [1, -1.5, 0.8], [2.5, -0.2, 0.55]].forEach((q, i) => ctx.after(i * 60, () => this.puff(ctx, mx, my, g.cw * q[2], { dx: g.cw * q[0], dy: g.cw * q[1], t: 1.1 })));
        await pause(260);
        if (gone()) return;
        const out = all - g.cw * 1.62;
        run([{ ...tx(all), easing: "cubic-bezier(.2,1.3,.4,1)" }, { ...tx(out), offset: 0.3 }, { ...tx(out), offset: 0.7, easing: "cubic-bezier(.6,-.3,.9,.6)" }, tx(all + g.cw)], { duration: 1000 });
        move(all + g.cw);
        ctx.after(120, () => !gone() && A.sfx("pop"));
        await pause(1000);
      }
      ctx.trSkip = null;
      if (gone()) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 기관사 최고!" : ["기차 완성!", "멋져요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});
