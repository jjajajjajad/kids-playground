/* 초록불 빨간불 — 신호등을 보고 토끼를 당근까지 데려다줘요
   - 초록불일 때 누르면 토끼가 깡총 앞으로 / 빨간불일 때 누르면 깜짝 멈칫 ("빨간불엔 멈춰요!")
   - 뒤로 가는 건 2단계부터 아주 조금, 한 번 멈출 때 한 번만
   - 초록불이 꺼진 뒤 1.8초(2·3단계 1.5초)까지 누른 건 '손이 늦은 것' → 틀림·꾸중 없음. 그 뒤로도 누르면 틀림, 멈춤 신호 한 번에 하나만
     (예전 0.5초: 천천히 누르는 아이가 막 누르는 아이보다 더 많이 틀렸음 — 흉내 시험 tools/out/round3/playa-light-sim.js)
   - 빨간불 내내 잘 참으면 토끼 머리 위에 👍
   1단계: 신호가 천천히 바뀜 / 2단계: 조금 빨리 / 3단계: 노란불 추가
   - 세로로 긴 화면(폰 세로·태블릿 세로)은 길을 세로로 놓고 아래→위(당근은 맨 위)로 깡총 (.vert)
     — 가로 길은 폰 세로에서 토끼 60px·한 칸 25px 로 움직임이 작게 보였음 */
"use strict";
KP.game({
  id: "light",
  icon: "🚦",
  name: "초록불 빨간불",
  cat: "play",
  levels: 3,
  score: "🥕",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("light", `
      .lt-scene{flex:1;min-height:0;position:relative;margin:0 12px 8px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;background:#93b665}
      .lt-scene img{-webkit-user-drag:none;user-select:none}
      .lt-bg{position:absolute;max-width:none;transform:scaleX(-1);pointer-events:none}
      .lt-haze{position:absolute;inset:0;background:linear-gradient(rgba(255,250,228,.3),rgba(255,250,228,.1) 60%,rgba(255,250,228,0));pointer-events:none}
      /* 점토 흙길: 배경의 모랫길처럼 돌 테두리·풀포기가 있는 그림 (굽기 tools/out/newgames4/rev-A/bake-path.py) */
      .lt-path{position:absolute;pointer-events:none;background:url(assets/light/path-h.webp) 0 0/auto 100% repeat-x}
      .lt-scene.vert .lt-path{background:url(assets/light/path-v.webp) 0 0/100% auto no-repeat}
      .lt-signal{position:absolute;left:50%;top:3%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;z-index:2}
      .lt-box{position:relative;z-index:1;display:flex;flex-direction:column;gap:clamp(5px,1vh,10px);background:linear-gradient(120deg,#4d5570,#343a50 55%,#2b3044);padding:clamp(7px,1.3vh,13px);border-radius:26px;
        box-shadow:inset 4px 5px 4px rgba(255,255,255,.2),inset -4px -5px 5px rgba(0,0,0,.28),0 7px 0 #1e2232,0 13px 12px rgba(40,50,20,.3)}
      .lt-lamp{width:var(--ls);height:var(--ls);border-radius:50%;background:#1f2333;box-shadow:inset 0 5px 7px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.13);transition:background .15s,box-shadow .15s;position:relative}
      .lt-lamp.r{background:#5a2a33}.lt-lamp.y{background:#5b4a26}.lt-lamp.g{background:#234b38}
      .lt-lamp .face{position:absolute;inset:18%;display:none;font-size:calc(var(--ls)*.6);line-height:1;align-items:center;justify-content:center}
      .lt-lamp.on .face{display:flex}
      .lt-lamp.r.on{background:radial-gradient(circle at 36% 30%,#ffc4c0,#ff3b3b 58%);box-shadow:0 0 0 4px rgba(255,190,180,.75),0 0 30px 12px rgba(255,50,50,.8)}
      .lt-lamp.y.on{background:radial-gradient(circle at 36% 30%,#fff6c4,#ffc21f 58%);box-shadow:0 0 0 4px rgba(255,240,180,.8),0 0 30px 12px rgba(255,197,49,.8)}
      .lt-lamp.g.on{background:radial-gradient(circle at 36% 30%,#d6ffe0,#22d162 58%);box-shadow:0 0 0 4px rgba(200,255,215,.8),0 0 30px 12px rgba(40,225,110,.8)}
      .lt-pole{width:clamp(12px,calc(var(--ls)*.26),20px);height:var(--ph,50px);margin-top:-4px;background:linear-gradient(90deg,#7b829a,#a9b0c5 35%,#5d647c)}
      .lt-base{width:calc(var(--ls)*1.05);height:calc(var(--ls)*.3);margin-top:calc(var(--ls)*-.12);border-radius:50%;background:radial-gradient(ellipse at 40% 25%,#a9b0c5,#666d86);box-shadow:0 5px 0 #474d63,5px 11px 8px rgba(50,60,20,.35)}
      .lt-rab{position:absolute;left:0;top:0;width:calc(var(--rh)*.771);height:var(--rh);z-index:4;transition:left .42s cubic-bezier(.3,.9,.5,1)}
      .lt-sh{position:absolute;left:14%;width:76%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(ellipse,rgba(70,45,15,.5) 35%,rgba(70,45,15,0) 70%)}
      .lt-rabi{position:absolute;inset:0;transform-origin:50% 98%}
      .lt-rabi img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .lt-rab[data-p=stand] .p-stand,.lt-rab[data-p=hop] .p-hop,.lt-rab[data-p=stop] .p-stop,.lt-rab[data-p=wobble] .p-wobble,.lt-rab[data-p=eat] .p-eat,.lt-rab[data-p=cheer] .p-cheer{opacity:1}
      .lt-rab.hop .lt-rabi{animation:lt-hop .45s ease-out}
      @keyframes lt-hop{0%{transform:scale(1.08,.86)}40%{transform:translateY(-20%) scale(.96,1.05)}80%{transform:scale(1.07,.9)}}
      .lt-rab.hop .lt-sh{animation:lt-shs .45s ease-out}
      @keyframes lt-shs{40%{transform:scale(.62);opacity:.5}}
      .lt-rab.idle .lt-rabi{animation:lt-idle 1.6s ease-in-out infinite alternate}
      @keyframes lt-idle{to{transform:scale(1.02,.975)}}
      .lt-rab.oops .lt-rabi{animation:lt-oops .55s}
      @keyframes lt-oops{0%{transform:scale(1.08,.9)}30%{transform:translateX(5%) rotate(11deg)}60%{transform:rotate(-8deg)}}
      .lt-rab.yay .lt-rabi{animation:lt-yay .5s ease-out}
      @keyframes lt-yay{0%{transform:scale(1.1,.82)}45%{transform:translateY(-16%) scale(.96,1.06)}80%{transform:scale(1.06,.93)}}
      /* 웃긴 순간: 냠냠할 때마다 볼록볼록 뚱뚱해졌다가 '뿅' 하고 홀쭉해지며 만세 */
      .lt-rab.fat .lt-rabi{animation:lt-fat 1.15s ease-in-out forwards}
      @keyframes lt-fat{0%{transform:scale(.95,1.04)}18%{transform:scale(1.14,.95)}30%{transform:scale(1.07,1)}50%{transform:scale(1.28,.97)}62%{transform:scale(1.2,1.02)}84%,100%{transform:scale(1.46,1.02)}}
      .lt-rab.pyong .lt-rabi{animation:lt-pyong .6s ease-out}
      @keyframes lt-pyong{0%{transform:scale(1.46,1)}25%{transform:translateY(-14%) scale(.72,1.18)}55%{transform:scale(1.14,.88)}78%{transform:scale(.96,1.04)}}
      .lt-crumb{position:absolute;width:calc(var(--rh)*.07);height:calc(var(--rh)*.06);border-radius:45%;background:radial-gradient(circle at 35% 30%,#ffb463,#ef7d22);z-index:5;pointer-events:none;animation:lt-crumb .7s ease-in forwards}
      @keyframes lt-crumb{40%{transform:translate(calc(var(--dx)*.6),-46px) rotate(120deg)}100%{transform:translate(var(--dx),50px) rotate(300deg);opacity:0}}
      .lt-bang{position:absolute;left:50%;bottom:97%;width:calc(var(--rh)*.36);height:calc(var(--rh)*.36);min-width:44px;min-height:44px;margin-left:calc(var(--rh)*-.18);border-radius:50%;background:#fff7e3;box-shadow:0 4px 0 #dcbf90,0 8px 8px rgba(50,60,20,.25);display:flex;align-items:center;justify-content:center;font-size:calc(var(--rh)*.24);line-height:1;pointer-events:none;animation:popBig .3s cubic-bezier(.2,1.6,.4,1)}
      .lt-carrot{position:absolute;width:var(--cs);height:var(--cs);font-size:var(--cs);line-height:1;z-index:3;pointer-events:none}
      .lt-carrot .e{position:relative;width:100%;height:100%;display:block;transform-origin:50% 50%;animation:lt-car 1.2s ease-in-out infinite alternate}
      .lt-carrot::before{content:"";position:absolute;left:12%;right:12%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(ellipse,rgba(70,45,15,.5) 35%,rgba(70,45,15,0) 70%)}
      @keyframes lt-car{from{transform:translateY(-11%) rotate(-47deg)}to{transform:translateY(-11%) rotate(-35deg) scale(1.04)}}
      /* 흙무더기에 심긴 당근 */
      .lt-carrot::after{content:"";position:absolute;left:22%;right:22%;bottom:-3%;height:24%;border-radius:50% 50% 46% 46%;background:radial-gradient(ellipse at 38% 22%,#b9824c,#87572c);box-shadow:0 4px 0 #6b431f}
      .lt-carrot.eat{opacity:0;transform:scale(.6);transition:transform .15s,opacity .15s}
      .lt-print{position:absolute;width:calc(var(--rh)*.5);height:calc(var(--rh)*.2);pointer-events:none;z-index:3;animation:lt-print .6s ease-out forwards;
        background:radial-gradient(circle at 18% 65%,#f3dfb8 0 16%,transparent 18%),radial-gradient(circle at 50% 50%,#f8e8c8 0 22%,transparent 24%),radial-gradient(circle at 82% 68%,#f3dfb8 0 14%,transparent 16%)}
      @keyframes lt-print{from{transform:scale(.5);opacity:.95}to{transform:scale(1.35) translateY(-20%);opacity:0}}
      /* 디딤돌 */
      .lt-dot{position:absolute;width:var(--dw);height:calc(var(--dw)*.46);border-radius:50%;background:radial-gradient(ellipse at 38% 28%,#fffaf0,#d8cbb4);box-shadow:0 5px 0 #a8946f,2px 9px 5px rgba(80,55,20,.28);pointer-events:none;transform:translate(-50%,-50%)}
      .lt-dot.done{background:radial-gradient(ellipse at 38% 28%,#fff0ac,#f7c02f);box-shadow:0 5px 0 #c98f1b,2px 9px 5px rgba(80,55,20,.28)}
      .lt-heart{position:absolute;font-size:clamp(34px,4.6vw,54px);line-height:1;pointer-events:none;z-index:5;animation:lt-heart 1.2s ease-out both}
      @keyframes lt-heart{0%{transform:scale(.2);opacity:0}20%{opacity:1}100%{transform:translate(var(--dx),-100px) rotate(40deg) scale(1.1);opacity:0}}
      .lt-go{flex:0 0 auto;align-self:center;margin:0 0 12px;font-size:clamp(26px,3.8vw,36px);display:flex;align-items:center;gap:10px;padding:12px 34px;border-radius:30px;color:#fff;
        background:linear-gradient(160deg,#52cb82,#2aa75c);box-shadow:inset 3px 4px 3px rgba(255,255,255,.35),0 7px 0 #1d8a49;transition:transform .09s;min-height:76px}
      .lt-go:active{transform:translateY(5px) scale(1.02,.94)}
      .lt-go.r{background:linear-gradient(160deg,#ff7d74,#ee4a4a);box-shadow:inset 3px 4px 3px rgba(255,255,255,.35),0 7px 0 #b93434}
      .lt-go.y{background:linear-gradient(160deg,#ffc84a,#f5a313);box-shadow:inset 3px 4px 3px rgba(255,255,255,.4),0 7px 0 #b97c08}
      .lt-go .e{font-size:1.2em}
      .lt-go.g{animation:lt-gogo .7s ease-in-out infinite alternate}
      @keyframes lt-gogo{to{transform:scale(1.06)}}
      .lt-go.r,.lt-go.y{transform:scale(.92)}
      /* 폰 가로: 높이가 낮아 신호등을 눕힘 (토끼가 불빛을 가리지 않게) */
      .lt-scene.low .lt-box{flex-direction:row}
      /* 세로 길 (아래 → 위) */
      .lt-scene.vert .lt-signal{left:26%;top:12%}
      .lt-scene.vert .lt-rab{transition:top .42s cubic-bezier(.3,.9,.5,1)}
    `);
    const scene = U.el("div", "lt-scene");
    scene.dataset.tap = "1";
    const im = (f, cls) => '<img class="' + cls + '" src="' + f + '" alt="" draggable="false">';
    scene.innerHTML =
      im("assets/zoo-bg/bg-F-park.jpg", "lt-bg") + '<div class="lt-path"></div><div class="lt-haze"></div>' +
      '<div class="lt-signal"><div class="lt-box"><div class="lt-lamp r"><span class="face">' + KP.E("✋", "flat") + '</span></div><div class="lt-lamp y"><span class="face">' + KP.E("✋", "flat") + '</span></div><div class="lt-lamp g"><span class="face">' + KP.E("🐾", "flat") + "</span></div></div>" +
      '<div class="lt-pole"></div><div class="lt-base"></div></div>';
    const carrot = U.el("div", "lt-carrot", KP.E("🥕"));
    // 점토 토끼 6자세를 겹쳐 두고 data-p 로 하나만 보임 (그림이 오른쪽을 보므로 뒤집지 않음)
    const rab = U.el("div", "lt-rab idle", '<div class="lt-sh"></div><div class="lt-rabi">' + ["stand", "hop", "stop", "wobble", "eat", "cheer"].map((p) => im("assets/light/rabbit-" + p + ".webp", "p-" + p)).join("") + "</div>");
    rab.dataset.p = "stand";
    scene.append(carrot, rab);
    const go = U.btn(KP.E("🐾", "flat") + "<span>깡총!</span>", "lt-go");
    ctx.body.append(scene, go);
    Object.assign(ctx, { scene, carrot, rab, go, lamps: U.$$(".lt-lamp", scene), signalEl: U.$(".lt-box", scene) });
    // 자세 바꾸기: ms 뒤 기본 자세(초록불 = 서기, 멈춤 신호 = 손 내밀고 멈춤)로 돌아감
    ctx.pose = (p, ms, cls) => {
      const k = (ctx.poseK = (ctx.poseK || 0) + 1);
      rab.classList.remove("idle", "hop", "oops", "yay", "fat", "pyong");
      rab.dataset.p = p;
      if (cls) U.replay(rab, cls);
      if (ms)
        ctx.after(ms, () => {
          if (k !== ctx.poseK) return;
          rab.classList.remove("hop", "oops", "yay", "pyong");
          rab.dataset.p = ctx.basePose || "stand";
          rab.classList.add("idle");
        });
    };

    ctx.size = () => {
      const W = scene.clientWidth,
        H = scene.clientHeight;
      if (!W || !H) return;
      const vert = (ctx.vert = H > W * 1.15),
        low = !vert && H < 300;
      scene.classList.toggle("vert", vert);
      scene.classList.toggle("low", low);
      const path = U.$(".lt-path", scene),
        bg = U.$(".lt-bg", scene),
        css = (k, v) => scene.style.setProperty(k, Math.round(v) + "px");
      // 배경: 그림 속 풀밭 시작(위에서 1/3)을 화면의 정한 높이에 맞춤
      const gy = H * (vert ? 0.13 : 0.3),
        s = Math.max(W / 1600, (H - gy) / 600, gy / 300);
      bg.style.cssText = "width:" + 1600 * s + "px;height:" + 900 * s + "px;left:" + (W - 1600 * s) / 2 + "px;top:" + (gy - 300 * s) + "px";
      const rh = Math.round(vert ? U.clamp(Math.min(W * 0.42, H * 0.23), 84, 270) : U.clamp(Math.min(H * (low ? 0.52 : 0.42), W * 0.2), 84, 250)),
        rw = rh * 0.771,
        cs = rh * 0.62;
      const ls = Math.round(vert ? U.clamp(Math.min(H * (ctx.yellow ? 0.09 : 0.11), W * 0.2), 40, 90) : low ? U.clamp(H * 0.24, 36, 60) : U.clamp(H * (ctx.yellow ? 0.095 : 0.13), 36, 92));
      ctx.rh = rh;
      ctx.rw = rw;
      css("--rh", rh);
      css("--ls", ls);
      css("--cs", cs);
      let at; // i 번째 디딤돌 가운데 [x, y]
      if (vert) {
        const pw = Math.round(U.clamp(W * 0.31, 90, 210)),
          pcx = W * 0.7,
          y0 = H - rh * 0.14 - 8,
          y1 = cs * 1.1 + rh * 0.55;
        // 그림에서 모래는 가운데 2/3, 나머지는 돌 테두리
        path.style.cssText = "left:" + Math.round(pcx - pw * 0.75) + "px;width:" + Math.round(pw * 1.5) + "px;top:" + Math.round(cs * 0.4) + "px;height:" + Math.round(H) + "px";
        at = (i) => [pcx, y0 + ((y1 - y0) * i) / ctx.steps];
        css("--dw", Math.min(pw * 0.5, ((y0 - y1) / ctx.steps) * 1.25));
        css("--ph", H * 0.12);
        carrot.style.left = pcx - cs / 2 + "px";
        carrot.style.top = 6 + cs * 0.14 + "px";
      } else {
        const fy = H * (low ? 0.85 : 0.84),
          ph = rh * (low ? 0.36 : 0.44),
          x0 = rw * 0.5 + 6,
          x1 = W - rw * 1.28;
        // 그림에서 모래는 높이의 20~80%, 위아래는 돌 테두리
        path.style.cssText = "left:0;right:0;top:" + Math.round(fy - ph * 0.833) + "px;height:" + Math.round(ph * 1.667) + "px";
        at = (i) => [x0 + ((x1 - x0) * i) / ctx.steps, fy];
        css("--dw", Math.min(((x1 - x0) / ctx.steps) * 0.7, rh * 0.5));
        // 기둥은 길 테두리 돌 바로 뒤 풀밭까지
        css("--ph", Math.max(10, fy - ph * 0.66 - ls * 0.1 - H * 0.03 - U.$(".lt-box", scene).offsetHeight));
        carrot.style.left = W - rw * 0.44 - cs / 2 + "px";
        carrot.style.top = fy - cs * 0.93 + "px";
      }
      ctx.at = at;
      scene.querySelectorAll(".lt-dot").forEach((d) => d.remove());
      for (let i = 1; i <= ctx.steps; i++) {
        const d = U.el("div", "lt-dot" + (i <= ctx.pos ? " done" : "")),
          q = at(i);
        d.style.left = q[0] + "px";
        d.style.top = q[1] + "px";
        scene.insertBefore(d, carrot);
      }
      ctx.placeRab();
    };
    ctx.placeRab = () => {
      const q = ctx.at(Math.max(0, ctx.pos));
      rab.style.left = q[0] - ctx.rw / 2 + "px";
      rab.style.top = q[1] - ctx.rh * 0.98 + "px";
      U.$$(".lt-dot", scene).forEach((d, i) => d.classList.toggle("done", i < Math.floor(ctx.pos)));
    };
    addEventListener("resize", () => ctx._active && ctx.size());
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    ctx.steps = [9, 10, 11][lv - 1]; // 1단계 7칸 → 9칸: 첫 초록불에 다 가 버려 빨간불을 못 겪던 문제
    ctx.yellow = lv === 3;
    ctx.pos = 0;
    ctx.lamps[1].style.display = ctx.yellow ? "" : "none";
    ctx.lamps[2].style.display = ""; // 1·2단계 노란불 예고(초록불 자리) 도중 나갔을 때 되돌리기
    ctx.carrot.classList.remove("eat");
    ctx.basePose = "stand";
    ctx.poseK = (ctx.poseK || 0) + 1;
    ctx.rab.className = "lt-rab idle";
    ctx.rab.dataset.p = "stand";
    ctx.scene.querySelectorAll(".lt-bang,.lt-print,.lt-heart,.lt-crumb").forEach((e) => e.remove()); // 도중에 나가면 👍·✋ 가 토끼 머리 위에 남던 것
    ctx.size();
    let sig = "r",
      done = false,
      lastTalk = 0,
      started = false, // 첫 초록불 전(준비 시간)에는 눌러도 틀림 아님
      sawRed = false, // 이번 판에 초록불 → 빨간불을 겪었나
      redMiss = 0, // 이번 판 멈춤 신호를 어긴 횟수 (첫 번째는 가볍게)
      badStop = false, // 이번 멈춤(노란불+빨간불)에서 이미 틀림을 셌나 — 멈춤 한 번에 한 번만
      lastHop = 0;
    const DUR = { g: [3.4, 3.2, 2.8][lv - 1], y: 1.3, r: [2.6, 2.6, 2.5][lv - 1] };
    const LATE = [1800, 1500, 1500][lv - 1]; // 초록불이 꺼진 뒤 이만큼은 '손이 늦은 것' (3~4세는 보고·듣고 멈추는 데 1초 넘게 걸림)
    let offAt = 0; // 초록불이 꺼진 시각 (노란불을 거쳐도 그대로)
    const setSig = (s, speak = true) => {
      if (sig === "g" && s !== "g") {
        offAt = performance.now();
        badStop = false;
      } else if (s === "g" && started && sawRed && !badStop) waited();
      sig = s;
      if (s === "r" && started) sawRed = true;
      // 멈춤 신호면 토끼도 두 손 내밀고 멈춤 (뛰거나 휘청이는 중이면 끝난 뒤)
      ctx.basePose = s === "g" || !started ? "stand" : "stop";
      if (ctx.rab.classList.contains("idle")) ctx.rab.dataset.p = ctx.basePose;
      ctx.lamps.forEach((l) => l.classList.toggle("on", l.classList.contains(s)));
      ctx.go.className = "lt-go " + s;
      const ic = s === "g" ? "🐾" : "✋"; // 글자를 못 읽어도 알게 그림도 바꿈
      if (ctx.goIc !== ic) {
        ctx.goIc = ic;
        ctx.go.firstElementChild.outerHTML = KP.E(ic, "flat");
      }
      ctx.go.querySelector("span").textContent = s === "g" ? "깡총!" : s === "y" ? "기다려" : "멈춰!";
      if (!speak) return;
      if (s === "g") {
        A.note("C5", { inst: "bell", dur: 0.3, vol: 0.2 });
        A.note("G5", { inst: "bell", dur: 0.4, vol: 0.2, when: 0.12 });
        KP.voice.say("초록불! 깡총깡총!");
      } else if (s === "y") {
        A.note("E5", { inst: "bell", dur: 0.3, vol: 0.16 });
        KP.voice.say("노란불!"); // 노란불은 1.3초뿐이라 "기다려요"까지 말하면 늘 중간에 잘렸음 (글자는 단추에 "기다려")
      } else {
        A.note("G4", { inst: "bell", dur: 0.3, vol: 0.18 });
        A.note("C4", { inst: "bell", dur: 0.4, vol: 0.18, when: 0.12 });
        KP.voice.say("빨간불! 멈춰요!");
      }
    };
    // 멈춤 신호 동안 잘 참았어요 → 👍 (말은 '초록불!'과 겹치지 않게 소리만)
    const waited = () => {
      const b = U.el("div", "lt-bang", KP.E("👍", "flat"));
      ctx.pose("cheer", 800, "yay");
      ctx.rab.appendChild(b);
      ctx.after(1100, () => b.remove());
      A.note("E6", { inst: "bell", dur: 0.3, vol: 0.14, when: 0.24 });
    };
    const cycle = () => {
      if (done) return;
      const nextS = sig === "g" ? (ctx.yellow ? "y" : "r") : sig === "y" ? "r" : "g";
      setSig(nextS);
      ctx.sigT = ctx.after(DUR[nextS] * 1000 * U.randf(0.8, 1.25), cycle);
    };
    ctx.say("초록불일 때만 깡총! 빨간불엔 멈춰요 🚦");
    setSig("r", false);
    ctx.after(2600, () => {
      started = true;
      setSig("g");
      ctx.sigT = ctx.after(DUR.g * 1000, cycle);
    });

    const hop = () => {
      if (done || KP.celebrating) return;
      const rab = ctx.rab;
      // 깡총 최소 간격: 연타해도 한 번에 너무 멀리 가지 않게 (1·2단계 0.38초, 3단계 0.32초)
      const now0 = performance.now();
      if (sig === "g" && now0 - lastHop < (lv === 3 ? 320 : 380)) return;
      if (sig === "g") {
        lastHop = now0;
        ctx.pos = Math.min(ctx.steps, Math.floor(ctx.pos) + 1);
        ctx.pose("hop", 430, "hop");
        ctx.placeRab();
        A.tone(380 + ctx.pos * 40, { to: 760 + ctx.pos * 50, dur: 0.16, vol: 0.12, type: "triangle" });
        A.note(A.SCALE[Math.min(ctx.pos - 1, 11)], { inst: "marimba", dur: 0.3, vol: 0.18, when: 0.12 });
        // 폴짝 뛴 자리에 흙먼지
        const pr = U.el("div", "lt-print"),
          q = ctx.at(ctx.pos - 1);
        pr.style.left = q[0] - ctx.rh * 0.25 + "px";
        pr.style.top = q[1] - ctx.rh * 0.14 + "px";
        ctx.scene.insertBefore(pr, ctx.carrot);
        ctx.after(650, () => pr.remove());
        if (ctx.pos >= ctx.steps) arrive();
        // 빨간불을 한 번도 못 보고 도착할 것 같으면, 당근 두 칸 앞에서 신호를 바꿔 '멈추기'를 꼭 한 번 겪게
        else if (!sawRed && ctx.pos >= ctx.steps - 2) {
          ctx.cancel(ctx.sigT);
          ctx.sigT = ctx.after(350, () => {
            if (done || sig !== "g") return;
            if (ctx.yellow) {
              // 3단계: 원래 노란불이 있음 → 노란불(1.3초)이 예고
              setSig("y");
              ctx.sigT = ctx.after(DUR.y * 1000 * U.randf(0.9, 1.1), cycle);
              return;
            }
            // 1·2단계: 노란불 칸이 없으므로 초록불 자리에 노란불을 0.6초 켜서 예고 (신호등 크기는 그대로)
            ctx.lamps[2].style.display = "none";
            ctx.lamps[1].style.display = "";
            setSig("y", false);
            A.note("E5", { inst: "bell", dur: 0.3, vol: 0.16 });
            ctx.sigT = ctx.after(600, () => {
              ctx.lamps[1].style.display = "none";
              ctx.lamps[2].style.display = "";
              if (done) return;
              setSig("r");
              ctx.sigT = ctx.after(DUR.r * 1000 * U.randf(0.9, 1.1), cycle);
            });
          });
        }
      } else if (!started) {
        // 시작 전 빨간불: 틀림 아님 — 살짝 멈칫하고 "초록불 기다려요"만
        ctx.pose("wobble", 560, "oops");
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
        const now = Date.now();
        if (now - lastTalk > 2200) {
          lastTalk = now;
          KP.voice.say("초록불 기다려요");
        }
      } else if (badStop || now0 - offAt < LATE) {
        // 손이 신호보다 늦었을 뿐이거나, 이번 멈춤에서 이미 알려 줌 → 멈칫만 (틀림·말·뒤로 밀림 없음)
        if (badStop) ctx.noStar(); // 알려 줬는데도 계속 누름 = 안 멈추고 연타 → 이번 판 열쇠 별만 없음
        ctx.pose("wobble", 560, "oops");
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
      } else {
        // 빨간불/노란불에 계속 누름 — 깜짝 멈칫
        badStop = true;
        ctx.pose("wobble", 560, "oops");
        const b = U.el("div", "lt-bang", KP.E("✋", "flat"));
        rab.appendChild(b);
        ctx.after(1100, () => b.remove());
        A.tone(700, { to: 500, dur: 0.15, vol: 0.1, type: "triangle" });
        if (sig === "r" && lv >= 2 && ctx.pos > 0) {
          ctx.pos = Math.max(0, ctx.pos - 0.35);
          ctx.after(250, ctx.placeRab);
        }
        // 판마다 첫 번째는 가벼운 실수(배우는 중), 그다음부터 틀림
        redMiss++;
        ctx.miss(null, sig === "r" ? "빨간불엔 멈춰요!" : "노란불엔 기다려요!", { soft: redMiss === 1 });
      }
    };
    ctx.onHop = hop;
    if (!ctx.bound) {
      ctx.bound = true;
      ctx.fast(ctx.scene, () => ctx.onHop());
      ctx.fast(ctx.go, (e) => {
        e.stopPropagation();
        U.replay(ctx.go, "pop");
        ctx.onHop();
      });
    }
    const arrive = async () => {
      done = true;
      ctx.cancel(ctx.sigT);
      ctx.hint(null);
      ctx.carrot.classList.add("eat");
      KP.voice.say("당근 도착! 냠냠냠!");
      // 마지막 폴짝이 끝나면 당근을 안고 냠냠 (한 입마다 볼록) → 뿅! 홀쭉해지며 만세
      const q = ctx.at(ctx.steps);
      ctx.after(330, () => ctx.pose("eat", 0, "fat"));
      for (let i = 0; i < 3; i++) {
        A.noise({ dur: 0.08, vol: 0.12, hp: 1800, when: 0.45 + i * 0.34 });
        ctx.after(450 + i * 340, () => {
          for (let k = 0; k < 2; k++) {
            const c = U.el("div", "lt-crumb");
            c.style.cssText = "left:" + (q[0] + ctx.rw * 0.05) + "px;top:" + (q[1] - ctx.rh * 0.42) + "px;--dx:" + (k ? 1 : -1) * U.randf(40, 90) + "px";
            ctx.scene.appendChild(c);
            ctx.after(720, () => c.remove());
          }
        });
        const h = U.el("div", "lt-heart", KP.E("⭐"));
        h.style.cssText = "left:" + (q[0] + (i - 1) * ctx.rw * 0.3 - 20) + "px;top:" + (q[1] - ctx.rh * 0.9) + "px;--dx:" + (i - 1) * 60 + "px;animation-delay:" + (1.5 + i * 0.08) + "s";
        ctx.scene.appendChild(h);
        ctx.after(2900, () => h.remove());
      }
      ctx.after(1480, () => {
        A.sfx("boing");
        ctx.pose("cheer", 0, "pyong");
      });
      ctx.score.add();
      await ctx.wait(2050);
      for (let i = 0; i < 12 && KP.voice.busy(); i++) await ctx.wait(80); // "냠냠냠!" 을 다 말한 뒤에 축하
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 신호등 박사!" : "잘 기다렸어요!" });
      if (ok) this.next(ctx);
    };
    ctx.hint(() => (sig === "g" ? ctx.go : ctx.signalEl), "초록불이 켜지면 눌러요!");
  },
});
