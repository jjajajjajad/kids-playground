/* 로켓 발사 — 숫자를 차례대로 눌러 로켓에 힘을 모으고, 발사! 우주를 지나 달에 착륙!
   1단계: 1→5 세기 / 2단계: 1→10 세기 / 3단계: 10→1 카운트다운
   - 누를 때마다 큰 숫자 + 목소리, 로켓이 점점 더 덜덜 떨고 연기가 뭉게뭉게
   - 발사: 연기 기둥 → 별·행성 지나기(누르면 반짝!) → 착륙 → 우주인 친구가 손 흔들기
   - 가는 곳 5군데(달·화성·얼음 별·사탕 별·꽃 별)가 판마다 바뀜: 땅 색·꾸밈·지나가는 것·마중 나온 친구·불꽃색이 다름.
     오른쪽 위 동그라미가 이번에 갈 곳 — 누르면 다른 곳으로 바꿀 수 있음(안 눌러도 됨). 차례는 저장(rocket:go)해 열 때마다 이어짐 */
"use strict";
KP.game({
  id: "rocket",
  icon: "🚀",
  name: "로켓 발사",
  cat: "play",
  levels: 3,
  hardMiss: 4, // 한 판에 숫자를 5~10번 누르니, 4번 넘게 틀린 판만 "힘들었던 판"으로 침 (기본 2)
  score: "🚀",
  setup(ctx) {
    const U = KP.u;
    KP.css("rocket", `
      .rk-scene{flex:1;min-height:0;position:relative;margin:0 12px 8px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);
        background:linear-gradient(180deg,#3b4aa8 0%,#7a6fd1 45%,#f4a6c0 80%,#ffd3a1 100%)}
      .rk-scene.reset *{transition:none!important} /* 새 판은 로켓이 바로 발사대에 (예전엔 하늘에서 스르르 내려오는 중에 숫자를 눌렀음) */
      .rk-night{position:absolute;inset:0;background:linear-gradient(180deg,#05071d,#121a4a);opacity:0;transition:opacity 1.6s;pointer-events:none}
      .rk-scene.fly .rk-night,.rk-scene.land .rk-night{opacity:1}
      .rk-stars{position:absolute;left:0;right:0;top:-100%;height:200%;pointer-events:none;opacity:.55;
        background-image:radial-gradient(circle at 20% 30%,#fff 0 1.5px,transparent 2.5px),radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 2px),radial-gradient(circle at 45% 85%,#fffbd0 0 2px,transparent 3px),radial-gradient(circle at 85% 15%,#fff 0 1px,transparent 2px);
        background-size:140px 140px,90px 110px,200px 170px,120px 90px}
      .rk-scene.fly .rk-stars{opacity:1;animation:rk-stream .5s linear infinite}
      .rk-scene.land .rk-stars{opacity:1}
      @keyframes rk-stream{to{transform:translateY(50%)}}
      .rk-ground{position:absolute;left:0;right:0;bottom:0;height:24%;transition:transform 1.6s ease-in;pointer-events:none}
      .rk-scene.fly .rk-ground,.rk-scene.land .rk-ground{transform:translateY(400%)}
      .rk-hill{position:absolute;left:-10%;right:-10%;bottom:0;height:80%;border-radius:50% 50% 0 0;background:linear-gradient(#6fcf6a,#3f9f4a)}
      .rk-padbase{position:absolute;left:50%;bottom:28%;width:clamp(120px,18vw,200px);height:16px;margin-left:calc(clamp(120px,18vw,200px)/-2);background:#5d6684;border-radius:6px;box-shadow:0 6px 0 #3e4560}
      .rk-tower{position:absolute;left:calc(50% + clamp(50px,7vw,80px));bottom:28%;width:22px;height:min(clamp(120px,24vh,230px),var(--rs) * 1.5);
        background:repeating-linear-gradient(45deg,transparent 0 8px,#d64545 8px 11px),repeating-linear-gradient(-45deg,transparent 0 8px,#d64545 8px 11px);border-left:4px solid #b83232;border-right:4px solid #b83232}
      .rk-moon{--k:#9aa0b5;--k2:#a8aec2;--g1:#e9ebf3;--g2:#b9bed0;position:absolute;left:-20%;right:-20%;bottom:0;height:30%;border-radius:50% 50% 0 0/60% 60% 0 0;transform:translateY(110%);transition:transform 1.8s cubic-bezier(.2,.8,.3,1);pointer-events:none;
        background:radial-gradient(circle at 30% 30%,var(--k) 0 6%,transparent 6.5%),radial-gradient(circle at 62% 50%,var(--k) 0 4%,transparent 4.5%),radial-gradient(circle at 80% 25%,var(--k) 0 3%,transparent 3.5%),radial-gradient(circle at 45% 70%,var(--k2) 0 5%,transparent 5.5%),linear-gradient(var(--g1),var(--g2))}
      .rk-deco{position:absolute;width:clamp(44px,7vw,84px);height:clamp(44px,7vw,84px)}
      .rk-deco .e{width:100%;height:100%;display:block}
      .rk-go{position:absolute;right:12px;top:12px;z-index:6;width:clamp(72px,8.4vw,96px);height:clamp(72px,8.4vw,96px);border-radius:50%;padding:0;border:4px solid #fff;overflow:hidden;
        box-shadow:0 5px 0 rgba(20,24,70,.35),inset -8px -10px 14px rgba(0,0,0,.18);background:radial-gradient(circle at 28% 34%,var(--k) 0 9%,transparent 10%),radial-gradient(circle at 70% 28%,var(--k) 0 6%,transparent 7%),linear-gradient(var(--g1),var(--g2));transition:opacity .4s}
      .rk-go .e{position:absolute;left:24%;top:30%;width:56%;height:56%}
      .rk-go:active{transform:translateY(4px)}
      .rk-scene.go .rk-go{opacity:0;pointer-events:none}
      .rk-scene.land .rk-moon{transform:none}
      .rk-thing{position:absolute;pointer-events:none;font-size:clamp(60px,10vw,110px);line-height:1;top:-30%;opacity:0}
      .rk-scene.fly .rk-thing{pointer-events:auto;touch-action:none;animation:rk-pass 2.6s linear forwards;animation-delay:var(--dl)}
      @keyframes rk-pass{0%{top:-30%;opacity:1}100%{top:120%;opacity:1}}
      .rk-thing.hit>*{animation:rk-hit .6s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rk-hit{50%{transform:scale(1.5) rotate(180deg)}100%{transform:scale(1) rotate(360deg)}}
      .rk-rocket{position:absolute;left:50%;bottom:calc(6.7% + 16px);width:var(--rs);height:calc(var(--rs)*1.15);margin-left:calc(var(--rs)/-2);z-index:3;transition:bottom 1.6s ease-in}
      .rk-scene.fly .rk-rocket{bottom:42%}
      .rk-scene.land .rk-rocket{bottom:calc(30% - 18px);transition:bottom 2.2s cubic-bezier(.3,.7,.4,1)}
      .rk-ship{position:absolute;inset:0;animation:rk-shake .09s linear infinite alternate}
      @keyframes rk-shake{from{transform:translate(calc(var(--a,0)*-1px),calc(var(--a,0)*.5px))}to{transform:translate(calc(var(--a,0)*1px),calc(var(--a,0)*-.5px))}}
      .rk-img{position:absolute;left:0;right:0;top:0;height:var(--rs);font-size:var(--rs);line-height:1;transform:rotate(-45deg)}
      .rk-img .e{width:100%;height:100%;display:block}
      .rk-flame{position:absolute;left:50%;top:calc(var(--rs)*.9);width:calc(var(--rs)*.28);height:calc(var(--rs)*.55);margin-left:calc(var(--rs)*-.14);border-radius:50% 50% 50% 50%/30% 30% 70% 70%;
        background:radial-gradient(ellipse at 50% 25%,#fff 0 18%,var(--f1,#ffe76a) 35%,var(--f2,#ff9a2e) 60%,transparent 75%);transform-origin:50% 0;transform:scaleY(0);transition:transform .25s;filter:blur(.5px)}
      .rk-scene.go .rk-flame{transform:scaleY(1);animation:rk-flick .08s linear infinite alternate}
      .rk-scene.land .rk-flame{transform:scaleY(.45)}
      .rk-scene.landed .rk-flame{transform:scaleY(0);animation:none}
      @keyframes rk-flick{from{transform:scaleY(1) scaleX(.9)}to{transform:scaleY(1.25) scaleX(1.05)}}
      .rk-puff{position:absolute;width:var(--p);height:var(--p);margin:calc(var(--p)/-2) 0 0 calc(var(--p)/-2);border-radius:50%;pointer-events:none;z-index:2;
        background:radial-gradient(circle at 40% 35%,#fff,#e4e6ee 60%,rgba(220,222,232,.0) 72%);animation:rk-puff var(--t) ease-out forwards}
      @keyframes rk-puff{0%{transform:scale(.3);opacity:.95}100%{transform:translate(var(--dx),var(--dy)) scale(1.6);opacity:0}}
      .rk-big{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);font-size:clamp(90px,16vw,170px);line-height:1;color:#fff;-webkit-text-stroke:6px #ff7452;paint-order:stroke;
        text-shadow:0 8px 0 #c94a2c;pointer-events:none;z-index:5;opacity:0}
      .rk-big.show{animation:rk-big .9s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes rk-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}25%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-70%) scale(.9)}}
      .rk-astro{position:absolute;left:calc(50% + var(--rs)*.55);bottom:calc(30% - 14px);width:clamp(80px,12vw,120px);height:clamp(80px,12vw,120px);z-index:4;pointer-events:none;opacity:0;transform:scale(.2)}
      .rk-scene.hello .rk-astro{opacity:1;transform:none;transition:transform .5s cubic-bezier(.2,1.6,.4,1),opacity .2s}
      .rk-astro .bear{position:absolute;inset:12%;font-size:clamp(56px,8.5vw,86px);line-height:1}
      .rk-astro .bear .e{width:100%;height:100%;display:block}
      .rk-astro .helm{position:absolute;inset:0;border-radius:50%;border:5px solid #e7ecf8;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.7) 0 10%,rgba(190,225,255,.18) 30%,rgba(150,200,255,.12));box-shadow:0 0 0 3px #9aa6c4}
      .rk-astro .wave{position:absolute;right:-34%;top:-8%;font-size:clamp(34px,5vw,52px);transform-origin:20% 90%;animation:rk-wave .5s ease-in-out infinite alternate}
      .rk-astro .flag{position:absolute;left:-55%;bottom:0;font-size:clamp(40px,6vw,60px)}
      @keyframes rk-wave{from{transform:rotate(-20deg)}to{transform:rotate(20deg)}}
      .rk-nums{flex:0 0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1vw,12px);padding:4px 12px 14px;max-width:1100px;margin:0 auto}
      /* 숫자 10개: 넓은 화면은 한 줄, 태블릿 세로는 5개씩 두 줄 (1 하나만 아랫줄로 떨어지지 않게) */
      @media (min-width:600px) and (orientation:portrait){.rk-nums.ten{display:grid;grid-template-columns:repeat(5,98px)}.rk-nums.ten .rk-n{width:98px;height:88px}}
      @media (min-width:760px) and (orientation:landscape){
        .rk-nums.ten{display:grid;grid-template-columns:repeat(10,minmax(0,98px));gap:clamp(5px,.9vw,12px);width:100%;max-width:1160px}
        .rk-nums.ten .rk-n{width:100%}
      }
      .rk-n{width:clamp(72px,8.6vw,98px);height:clamp(72px,8.6vw,98px);border-radius:24px;background:#fff;font-size:clamp(36px,5vw,54px);color:var(--ocean);box-shadow:0 7px 0 rgba(47,58,102,.14);
        display:flex;align-items:center;justify-content:center;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*50ms)}
      .rk-n:active{transform:translateY(5px)}
      .rk-n.next{box-shadow:0 0 0 5px #ffc531,0 7px 0 rgba(47,58,102,.14)}
      .rk-n.done{background:#ffdf6e;color:#c45e00;box-shadow:0 7px 0 #e0a800}
      .rk-n.done::after{content:"";position:absolute}
      .rk-nums.off{opacity:.35;pointer-events:none;transition:opacity .4s}
    `);
    const scene = U.el("div", "rk-scene");
    // 가는 곳: say(다가갈 때) / hi(도착 뒤 인사) / msg(축하 글) / pass(지나가는 것 4개) / deco(땅 꾸밈)
    ctx.PLACES = [
      { k: "moon", name: "달", icon: "🌙", say: "달이 보여요! 살살 내려가요~", hi: "달에 도착! 곰돌이 우주인이 안녕~ 하고 손을 흔들어요!", msg: "달 착륙 성공!", who: "🐻",
        g: ["#e9ebf3", "#b9bed0", "#9aa0b5", "#a8aec2"], f: ["#ffe76a", "#ff9a2e"], pass: ["🪐", "🌍", "🛸", "🌟"], deco: [] },
      { k: "mars", name: "화성", icon: "👽", say: "화성이 보여요! 살살 내려가요~", hi: "화성에 도착! 초록 외계인이 안녕~ 하고 손을 흔들어요!", msg: "화성 도착 성공!", who: "👽",
        g: ["#ff9d6b", "#cf5a34", "#b94a2a", "#d4693f"], f: ["#ffd0e8", "#ff5fa8"], pass: ["🛸", "🌙", "🪐", "⭐"], deco: ["🪨", "🛸", "🪨"] },
      { k: "ice", name: "얼음 별", icon: "❄️", say: "얼음 별이 보여요! 살살 내려가요~", hi: "얼음 별에 도착! 펭귄이 안녕~ 하고 손을 흔들어요!", msg: "얼음 별 도착 성공!", who: "🐧",
        g: ["#f4fcff", "#9fdcf7", "#c9efff", "#ffffff"], f: ["#c8f6ff", "#3aa8ff"], pass: ["🌍", "❄️", "🪐", "❄️"], deco: ["⛄", "🧊", "❄️"] },
      { k: "candy", name: "사탕 별", icon: "🍭", say: "사탕 별이 보여요! 살살 내려가요~", hi: "사탕 별에 도착! 토끼가 안녕~ 하고 손을 흔들어요!", msg: "사탕 별 도착 성공!", who: "🐰",
        g: ["#ffd6ec", "#ff9ccb", "#fff2a8", "#c9f2ff"], f: ["#fff2a8", "#ff8ac4"], pass: ["🍩", "🪐", "🍬", "🌟"], deco: ["🍭", "🍩", "🍬"] },
      { k: "flower", name: "꽃 별", icon: "🌸", say: "꽃 별이 보여요! 살살 내려가요~", hi: "꽃 별에 도착! 유니콘이 안녕~ 하고 손을 흔들어요!", msg: "꽃 별 도착 성공!", who: "🦄",
        g: ["#c8f2a4", "#7fcf74", "#a5e388", "#ffe38a"], f: ["#e2ffb0", "#59cf6a"], pass: ["🌈", "🌍", "🦋", "⭐"], deco: ["🌷", "🌻", "🌸"] },
    ];
    const TH = ["left:8%;--dl:.2s", "right:6%;--dl:1s;font-size:clamp(70px,12vw,130px)", "left:18%;--dl:1.7s;font-size:clamp(48px,6vw,64px)", "right:22%;--dl:.6s;font-size:clamp(48px,6vw,60px)"];
    scene.innerHTML =
      '<div class="rk-night"></div><div class="rk-stars"></div>' +
      TH.map((c) => '<div class="rk-thing" style="' + c + '"></div>').join("") +
      '<div class="rk-ground"><div class="rk-hill"></div><div class="rk-tower"></div><div class="rk-padbase"></div></div>' +
      '<div class="rk-moon"></div>' +
      '<div class="rk-rocket"><div class="rk-ship"><div class="rk-flame"></div><div class="rk-img">' + KP.E("🚀") + "</div></div></div>" +
      '<div class="rk-astro"><div class="bear"></div><div class="helm"></div><div class="wave">' + KP.E("👋") + '</div><div class="flag">' + KP.E("🚩") + "</div></div>" +
      '<div class="rk-big"></div><button class="rk-go" aria-label="가는 곳 바꾸기"></button>';
    const nums = U.el("div", "rk-nums");
    ctx.body.append(scene, nums);
    ctx.scene = scene;
    ctx.nums = nums;
    ctx.rocketEl = U.$(".rk-rocket", scene);
    ctx.ship = U.$(".rk-ship", scene);
    ctx.big = U.$(".rk-big", scene);
    ctx.go = U.$(".rk-go", scene);
    /** 이번에 갈 곳 차리기 */
    ctx.setPlace = (i) => {
      const P = (ctx.place = ctx.PLACES[(ctx.placeI = i % ctx.PLACES.length)]);
      const vars = "--g1:" + P.g[0] + ";--g2:" + P.g[1] + ";--k:" + P.g[2] + ";--k2:" + P.g[3];
      const moon = U.$(".rk-moon", scene);
      moon.style.cssText = vars;
      // 땅은 화면보다 양옆 20%씩 넓음 → 보이는 자리에 꾸밈 (로켓·친구가 서는 가운데는 비움)
      moon.innerHTML = P.deco.map((e, k) => '<div class="rk-deco" style="left:' + [19, 29, 74][k] + "%;top:" + [14, 34, 12][k] + '%">' + KP.E(e) + "</div>").join("");
      ctx.go.style.cssText = vars;
      ctx.go.innerHTML = KP.E(P.icon);
      scene.style.setProperty("--f1", P.f[0]);
      scene.style.setProperty("--f2", P.f[1]);
      U.$(".rk-astro .bear", scene).innerHTML = KP.E(P.who);
      U.$$(".rk-thing", scene).forEach((t, k) => (t.innerHTML = "<div>" + KP.E(P.pass[k]) + "</div>"));
    };
    // 가는 곳 바꾸기 (발사 전에만)
    ctx.fast(ctx.go, () => {
      if (ctx.flying) return;
      ctx.setPlace(ctx.placeI + 1);
      KP.store.set("rocket:go", ctx.placeI);
      U.replay(ctx.go, "pop");
      KP.audio.sfx("select");
      KP.voice.say(ctx.place.name + "!");
    });
    // 날아가는 동안 지나가는 것 누르기: 빙글 + 반짝
    let hitN = 0;
    U.$$(".rk-thing", scene).forEach((t) =>
      ctx.fast(t, () => {
        U.replay(t, "hit");
        KP.audio.note(KP.audio.SCALE[7 + (hitN++ % 5)], { inst: "bell", dur: 0.35, vol: 0.25 });
        const r = t.getBoundingClientRect();
        KP.confetti(16, r.left + r.width / 2, r.top + r.height / 2);
      })
    );
    ctx.size = () => {
      const h = scene.clientHeight,
        w = scene.clientWidth;
      scene.style.setProperty("--rs", Math.round(U.clamp(Math.min(h * 0.3, w * 0.28), 90, 190)) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.size());
    ctx.round = 0;
    ctx.SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];

    ctx.puff = (n, spread, life) => {
      const sr = scene.getBoundingClientRect(),
        rr = ctx.rocketEl.getBoundingClientRect();
      const x = rr.left - sr.left + rr.width / 2,
        y = rr.bottom - sr.top - 4;
      for (let i = 0; i < n; i++) {
        const p = U.el("div", "rk-puff");
        const dir = Math.random() < 0.5 ? -1 : 1;
        p.style.cssText = "left:" + (x + U.randf(-10, 10)) + "px;top:" + (y + U.randf(-6, 6)) + "px;--p:" + U.randf(40, 80) + "px;--dx:" + dir * U.randf(20, spread) + "px;--dy:" + U.randf(-30, 10) + "px;--t:" + (life || U.randf(0.9, 1.6)) + "s";
        scene.appendChild(p);
        ctx.after((life || 1.6) * 1000 + 100, () => p.remove());
      }
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.setPlace(Math.max(0, Math.floor(+KP.store.get("rocket:go", 0)) || 0));
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const seq = lv === 1 ? [1, 2, 3, 4, 5] : lv === 2 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const down = lv === 3;
    let idx = 0,
      busy = false;
    // 다음 숫자 노란 테두리(.next): 1단계는 늘(안내 판 → 열쇠 별 없음), 2·3단계는 한 번 틀린 뒤부터만
    // (예전엔 모든 단계에서 늘 정답 버튼에 테두리 → 테두리만 따라 눌러도 '깨끗한 판' 열쇠 별)
    let ring = lv === 1;
    const scene = ctx.scene;
    scene.className = "rk-scene reset";
    void scene.offsetWidth;
    ctx.after(60, () => scene.classList.remove("reset"));
    ctx.flying = false;
    ctx.big.classList.remove("show"); // 나갔다 다시 오면 지난 "발사!"가 또 뜨던 것
    ctx.size();
    ctx.ship.style.setProperty("--a", 0);
    ctx.nums.classList.remove("off");
    ctx.nums.classList.toggle("ten", seq.length === 10);
    ctx.nums.innerHTML = "";
    scene.querySelectorAll(".rk-puff").forEach((p) => p.remove());
    // 음성은 미리 만든 자연 음성으로: 1단계는 화면 문장 그대로, 2단계(10까지)는 같은 뜻의 있는 문장
    // (새 문장 "1부터 10까지 차례대로 눌러서 로켓에 힘을 모아요!" 은 tools/out/new-voice/rocket.txt)
    const intro = down ? "카운트다운! 10부터 거꾸로 눌러요!" : "1부터 " + seq.length + "까지 차례대로 눌러서 로켓에 힘을 모아요!";
    ctx.say(intro + " 🚀", KP.voice._natUrls && !KP.voice._natUrls(intro) ? "작은 것부터 큰 것까지 차례로 눌러요!" : intro);
    // 숫자 읽기: 카운트다운은 한자어(십·구·팔…), 나머지는 고유어(하나·둘…) — 안내·오답 문장도 같은 말로
    const word = (n) => (down ? ctx.SINO[n] : U.NAT[n]) || String(n);
    const say = word;

    const btns = seq.map((n, i) => {
      const b = U.el("button", "rk-n", String(n));
      b.style.setProperty("--i", i);
      b.dataset.n = n;
      ctx.fast(b, () => {
        if (busy || b.classList.contains("done")) return;
        if (n !== seq[idx]) {
          // "다음은 구예요/다섯이에요"는 자연 음성에 없는 것이 있어, 모든 숫자에 음성이 있는 "다음 숫자 ○를 눌러요!"로
          ctx.miss(b, "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!");
          ring = true;
          btns[idx].classList.add("next");
          return;
        }
        b.classList.add("done");
        b.classList.remove("next");
        U.replay(b, "jump");
        idx++;
        const pr = idx / seq.length;
        // 큰 숫자 + 목소리
        ctx.big.textContent = n;
        U.replay(ctx.big, "show");
        KP.voice.say(say(n));
        A.note(A.SCALE[Math.min(idx - 1 + (lv === 1 ? 2 : 0), 11)], { inst: "marimba", dur: 0.4, vol: 0.28 });
        // 덜덜 + 연기 + 우르르
        ctx.ship.style.setProperty("--a", (1 + pr * 6).toFixed(1));
        ctx.puff(2 + Math.round(pr * 5), 40 + pr * 90);
        A.noise({ dur: 0.35 + pr * 0.4, vol: 0.06 + pr * 0.1, lp: 300 + pr * 500 });
        if (idx < seq.length) {
          if (ring) btns[idx].classList.add("next");
          hint();
        } else launch();
      });
      ctx.nums.appendChild(b);
      return b;
    });
    if (ring) btns[0].classList.add("next");
    const hint = () => ctx.hint(() => btns[idx], "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!", { answer: true }); // 정답 숫자를 가리킴 → 가리킨 판은 열쇠 별 없음
    hint();

    const launch = async () => {
      busy = true;
      ctx.flying = true;
      const P = ctx.place;
      KP.store.set("rocket:go", (ctx.placeI + 1) % ctx.PLACES.length); // 다음엔 다른 곳으로 (도중에 나가도)
      // 발사 연출이 매 판 같아 길게 느껴지지 않게: 2·3단계는 날아가는·내려가는 기다림을 25% 줄임
      const sp = lv >= 2 ? 0.75 : 1;
      ctx.hint(null);
      ctx.nums.classList.add("off");
      await ctx.wait(700);
      KP.voice.say("발사!");
      ctx.big.textContent = "발사!";
      U.replay(ctx.big, "show");
      scene.classList.add("go");
      // 연기 기둥
      for (let k = 0; k < 6; k++) ctx.after(k * 120, () => ctx.puff(6, 170, 1.8));
      A.kick({ vol: 0.6 });
      A.noise({ dur: 2.6, vol: 0.22, lp: 700, attack: 0.2 });
      A.tone(120, { to: 520, dur: 2.4, vol: 0.06, type: "triangle" });
      await ctx.wait(500);
      scene.classList.add("fly");
      A.sfx("whoosh");
      ctx.ship.style.setProperty("--a", 2);
      await ctx.wait(sp * 1500);
      A.sfx("sparkle");
      KP.voice.say("우와! 우주다!");
      await ctx.wait(sp * 1800);
      // 달 착륙
      scene.classList.remove("fly");
      scene.classList.add("land");
      KP.voice.say(P.say);
      A.tone(700, { to: 300, dur: 1.8, vol: 0.06 });
      await ctx.wait(sp * 2300);
      scene.classList.add("landed");
      ctx.ship.style.setProperty("--a", 0);
      A.noise({ dur: 0.4, vol: 0.12, lp: 600 });
      ctx.puff(8, 120, 1.2);
      await ctx.wait(500);
      scene.classList.add("hello");
      A.sfx("levelup");
      // 도착 인사가 축하 말에 잘리지 않게 끝까지 기다림 (예전엔 2.2초만 기다려 "…손을 흔들어요"가 잘렸음)
      await Promise.all([ctx.wait(2200), KP.voice.say(P.hi)]);
      if (!ctx._active) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (lv === 1) ctx.noStar(); // 1단계: 다음 숫자가 늘 테두리로 보임(정답 안내) → 열쇠 별 없음
      const ok = await ctx.win({ big, msg: big ? "{부름} 우주 비행사!" : P.msg });
      if (!ok) return;
      ctx.setPlace(ctx.placeI + 1);
      this.next(ctx);
    };
  },
});
