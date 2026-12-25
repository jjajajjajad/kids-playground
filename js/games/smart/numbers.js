/* 숫자 배우기 — 위쪽 버튼으로 [배우기]/[퀴즈] 전환. (1단계는 배우기로, 2단계부터 퀴즈로 시작)
   배우기: 1~10 카드를 누르면 큰 숫자가 나오고, 숫자만큼 그림이 하나씩 튀어나오며 "하나, 둘, 셋…" 함께 세기.
           큰 숫자의 점선을 손가락으로 따라 써 볼 수 있어요.
   퀴즈 1단계: "삼을 찾아요! 셋!" 1~5 중 3개 / 2단계: 1~10 중 4개 (숫자 글자=한자어+고유어, 그림 묶음=고유어 "셋을 찾아요!")
     · 판 셋 중 하나는 '그림 묶음 고르기': 큰 숫자를 보여 주고 보기가 그림 묶음(●●● 처럼) — 숫자 모양 ↔ 양 잇기
   배우기는 숫자 3개를 보면 퀴즈로 이어 감(예전 5개, 첫 '맞혔다'까지 약 27초 → 약 12초).
   오늘 이미 배우기를 본 아이는 다음에 열면 바로 퀴즈부터(📖 배우기 단추는 그대로)
   퀴즈 3단계: 큰 숫자만큼 사과를 바구니에 담고 ✔ 누르기 (빼기도 가능)
   (2026-12-24) 배우기 첫 화면: 빈칸 대신 숫자 계단(1칸~10칸, 칸을 눌러도 배우기) · 퀴즈: 다시 듣기 카드, 다섯 판에 한 번 '모두 찾기',
     틀린 보기는 흐려지고 숫자마다 점(개수)이 나와 세어 볼 수 있음 · 담기: 3~5개부터 시작해 맞힐수록 9개까지(numbers:mk),
     틀리면 바구니에 빈자리가 보임. 담기 단추·초록 단추를 연달아 눌러도 진짜 틀림은 한 판에 2번까지
     (예전엔 담기 연타 18번 = 틀림 8번으로 1.5초 만에 단계가 내려갔음)
   [쓰기 공책]·[100까지]는 다른 놀이로 가는 버튼 → 한 번 누르면 반짝이며 "한 번 더!", 3초 안에 한 번 더 눌러야 이동
   (글 못 읽는 아이가 아무거나 누르다 갑자기 다른 놀이로 튕기지 않게) */
"use strict";
KP.game({
  id: "numbers",
  icon: "💯",
  name: "숫자 배우기",
  cat: "study",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    ctx.desk = KP.clayDesk(ctx, { who: "dino" }); // 점토 책상(숫자·막대 색은 그대로, 바깥만)
    KP.css("numbers", `
      .nbModes{display:flex;gap:10px;justify-content:center;padding:8px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      @media (max-width:560px){.nbModes{gap:5px;padding:8px 4px 4px;flex-wrap:nowrap}.nbMode{font-size:14px !important;padding:3px 9px !important;min-height:64px !important;white-space:nowrap}.nbMode .e{display:none}}
      .nbMode{font-size:clamp(18px,2.4vw,24px);background:rgba(255,255,255,.7);border-radius:999px;padding:8px 22px;min-height:64px;display:flex;align-items:center;gap:8px;border-bottom:5px solid transparent}
      .nbMode .e{font-size:1.4em}
      .nbMode.sel{background:#fff;border-bottom-color:var(--cat);color:var(--cat);box-shadow:var(--shadow)}
      @media (orientation:portrait) and (max-width:480px){.nbModes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}.nbMode{font-size:16px !important;padding:4px 12px !important;min-height:64px !important;flex:1 1 auto;justify-content:center}}
      .nbMode.glow{animation:glow 1s ease-in-out 3}
      .nbMode.go{opacity:.78}
      .nbMode.go .e{opacity:.8}
      .nbMode.arm{background:#fff;color:var(--cat);box-shadow:0 0 0 4px var(--cat),var(--shadow);opacity:1;animation:nbArm .5s ease-in-out infinite alternate}
      @keyframes nbArm{to{transform:scale(1.07)}}
      .nbView{flex:1;min-height:0;display:none;flex-direction:column}
      .nbView.on{display:flex}
      /* 점토 책상 위: 세는 물건은 무늬 없는 크림색 판에, 카드·단추는 두께·그림자 */
      .dkOn .nbMode{background:#fff7e3;box-shadow:0 4px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbMode.sel{background:#fff;box-shadow:3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbMode.arm{box-shadow:0 0 0 4px var(--cat),3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbBig,.dkOn .nbTarget,.dkOn .nbAsk{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      .dkOn .nbObjs{background:#fff7e3;border-radius:26px;padding:10px;box-shadow:0 5px 0 #e2c9a0,5px 11px 13px rgba(60,35,15,.26)}
      .dkOn .nbObjs:empty{background:none;box-shadow:none}
      @media (max-aspect-ratio:1/1){.dkOn .nbObjs{align-self:stretch;margin:0 10px}}
      .dkOn .nbCard{box-shadow:0 6px 0 color-mix(in srgb,var(--c) 65%,#000),5px 12px 12px rgba(60,35,15,.3)}
      .dkOn .nbCard:active,.dkOn .nbCard.on{box-shadow:0 2px 0 color-mix(in srgb,var(--c) 65%,#000),2px 4px 5px rgba(60,35,15,.3)}
      .dkOn .nbStep i{box-shadow:inset 0 -3px 0 rgba(0,0,0,.12),2px 3px 3px rgba(60,35,15,.22)}
      .dkOn .nbAdd,.dkOn .nbOk{box-shadow:0 7px 0 #dcc7a2,5px 13px 13px rgba(60,35,15,.3)}
      .dkOn .nbOk{box-shadow:0 7px 0 #1f8a4c,5px 13px 13px rgba(60,35,15,.3)}
      .nbShow{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:clamp(10px,3vw,40px);padding:4px 12px}
      @media (max-aspect-ratio:1/1){.nbShow{flex-direction:column}}
      .nbBig{position:relative;flex:0 0 auto;width:var(--nb);height:var(--nb);background:#fff;border-radius:30px;box-shadow:var(--shadow)}
      .nbBig svg,.nbBig canvas{position:absolute;inset:0;width:100%;height:100%}
      .nbBig canvas{touch-action:none}
      .nbBig text{font-family:var(--font);font-size:92px;text-anchor:middle;dominant-baseline:central;fill:#fff3d6;stroke:#ffb020;stroke-width:3;stroke-dasharray:7 6;stroke-linecap:round}
      .nbBig.two text{font-size:72px}
      .nbPen{position:absolute;right:8px;bottom:6px;font-size:clamp(14px,1.8vw,18px);color:var(--ink2);display:flex;align-items:center;gap:4px;pointer-events:none}
      .nbBig.pop{animation:popIn .35s}
      .nbObjs{flex:1 1 auto;min-width:0;max-width:560px;min-height:clamp(90px,16vh,200px);display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:clamp(4px,1vw,10px)}
      .nbObj{position:relative;font-size:var(--os);line-height:1;animation:nbPop .45s cubic-bezier(.2,1.6,.4,1)}
      @keyframes nbPop{from{transform:scale(0) translateY(40px)}}
      .nbObj b{position:absolute;right:-6px;top:-8px;font-size:18px;min-width:26px;height:26px;border-radius:13px;background:var(--coral);color:#fff;font-weight:400;display:flex;align-items:center;justify-content:center}
      /* 숫자 계단 (배우기 첫 화면): 숫자 카드와 같은 열·같은 색, 1칸부터 10칸까지 */
      .nbStairs{flex:1;min-height:0;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:minmax(0,1fr);gap:clamp(6px,1vw,10px);padding:4px 12px 2px}
      .nbView.count .nbStairs,.nbView:not(.count) .nbShow{display:none}
      .nbStep{display:grid;grid-template-rows:repeat(11,minmax(0,1fr));gap:clamp(2px,.5vh,5px);min-width:0;padding:0;background:none;animation:itemIn .35s backwards;animation-delay:calc(var(--i)*50ms)}
      .nbStep i{display:block;border-radius:clamp(4px,1vh,10px);background:var(--c);box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}
      .nbStep .e{align-self:end;justify-self:center;font-size:min(4.6vh,5vw);line-height:1}
      .nbStep:active{transform:translateY(3px)}
      /* 세로 화면: 숫자 카드처럼 다섯 칸씩 두 줄 (열 칸이면 폰에서 한 칸이 31px 라 누르기 어려움) */
      @media (max-aspect-ratio:1/1){.nbStairs{grid-template-columns:repeat(5,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1.7fr);gap:12px 5px;padding:10px 8px 6px}.nbStep:nth-child(-n+5){grid-template-rows:repeat(6,minmax(0,1fr))}.nbStep .e{font-size:min(3.4vh,9vw)}}
      .nbCards{flex:0 0 auto;display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(6px,1vw,10px);padding:6px 12px 16px}
      @media (max-aspect-ratio:1/1){.nbCards{grid-template-columns:repeat(5,1fr);gap:5px;padding:6px 8px 14px}}
      .nbCard{font-size:clamp(34px,4.6vw,52px);color:#fff;border-radius:22px;min-height:clamp(72px,9vw,96px);background:var(--c);box-shadow:0 6px 0 color-mix(in srgb,var(--c) 65%,#000);animation:itemIn .35s backwards;animation-delay:calc(var(--i)*40ms);text-shadow:0 2px 0 rgba(0,0,0,.15)}
      .nbCard:active,.nbCard.on{transform:translateY(4px);box-shadow:0 2px 0 color-mix(in srgb,var(--c) 65%,#000)}
      .nbCard.seen::after{content:"";position:absolute;top:6px;right:8px;width:10px;height:10px;border-radius:50%;background:#fff}
      .nbCard{position:relative}
      .nbQ{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,24px);padding:4px 12px 18px}
      .nbQ .qAns{padding:0}
      .nbQ .choice{font-size:clamp(52px,8vw,90px);min-width:clamp(96px,14vw,150px);min-height:clamp(96px,14vw,150px)}
      .nbMake{display:flex;align-items:center;gap:clamp(12px,3vw,40px)}
      @media (max-aspect-ratio:1/1){.nbMake{flex-direction:column;gap:62px}}
      .nbTarget{font-size:clamp(80px,12vw,140px);line-height:1;color:var(--ocean);background:#fff;border-radius:30px;padding:6px 30px;box-shadow:var(--shadow)}
      .nbBasket{position:relative;width:clamp(260px,40vw,460px);min-height:clamp(120px,20vh,190px);background:#f7d9a8;border-radius:16px 16px 60px 60px;
        border:6px solid #d79b4f;box-shadow:inset 0 -10px 0 rgba(0,0,0,.08);display:flex;flex-wrap:wrap;align-content:flex-end;justify-content:center;gap:2px;padding:10px 10px 16px}
      .nbBasket::before{content:"";position:absolute;left:12%;right:12%;top:-50px;height:60px;border:7px solid #d79b4f;border-bottom:none;border-radius:120px 120px 0 0;pointer-events:none}
      .nbBasket .nbG{font-size:clamp(40px,5.4vw,58px);line-height:1;padding:2px;opacity:.26;filter:grayscale(.7)}
      .nbBasket .nbA.over{animation:wig .4s 3}
      .nbOk.ready{animation:nbArm .5s ease-in-out infinite alternate}
      /* 다시 듣기 카드 */
      .nbAsk{font-size:clamp(44px,min(7vw,10vh),80px);line-height:1;background:#fff;border-radius:28px;padding:8px 30px;min-height:72px;box-shadow:var(--shadow);display:flex;align-items:center}
      .nbAsk:active{transform:translateY(4px)}
      @media (max-height:500px){.nbAsk{font-size:40px;min-height:64px;padding:4px 24px}}
      .choice.nbOut{opacity:.38;pointer-events:none;transition:opacity .3s .6s}
      /* 틀린 뒤 도움: 숫자 아래 점(개수) */
      .nbDots{position:absolute;left:6px;right:6px;bottom:7px;display:grid;grid-template-columns:repeat(var(--dc),auto);justify-content:center;gap:3px;pointer-events:none;animation:popIn .3s}
      .nbDots i{display:block;width:clamp(8px,1vw,12px);aspect-ratio:1;border-radius:50%;background:var(--coral)}
      .nbQ .choice{position:relative}
      .nbQ .choice.num.dots{padding-bottom:clamp(26px,3vw,36px)}
      .nbTag{position:absolute;right:-8px;top:-10px;min-width:40px;height:40px;border-radius:20px;background:var(--coral);color:#fff;font-size:26px;display:flex;align-items:center;justify-content:center;animation:popIn .3s}
      /* 폰 가로(낮은 화면): 손잡이가 위 모드 단추 줄을 덮지 않게 낮추고 위 여백 확보 */
      @media (max-height:500px){.nbBasket::before{top:-26px;height:32px;border-width:6px}.nbQ{padding-top:30px}}
      .nbBasket .nbA{font-size:clamp(40px,5.4vw,58px);line-height:1;padding:2px;animation:nbPop .35s}
      .nbBasket .nbA b{display:none}
      .nbTools{display:flex;gap:clamp(14px,3vw,30px);align-items:center}
      .nbAdd,.nbOk{font-size:clamp(46px,6vw,64px);border-radius:28px;padding:10px 22px;min-width:110px;min-height:96px;display:flex;align-items:center;justify-content:center;gap:4px;background:#fff;box-shadow:0 7px 0 rgba(47,58,102,.14)}
      .nbAdd span{font-size:.7em;color:var(--grass)}
      .nbOk{background:var(--grass);box-shadow:0 7px 0 #1f8a4c}
      .nbAdd:active,.nbOk:active{transform:translateY(5px)}
      .nbGrpQ{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2vh,20px)}
      .nbGrpQ .nbTarget{font-size:clamp(64px,min(10vw,13vh),120px);padding:8px 26px 2px}
      .nbQ .choice.nbGrp{min-width:clamp(96px,14vw,150px);min-height:clamp(96px,14vw,150px);padding:8px;display:grid;grid-template-columns:repeat(var(--gc),auto);align-content:center;justify-content:center;gap:2px;font-size:var(--ge)}
      .nbGrp .e{display:block;line-height:1}
      @media (max-height:500px){.nbGrpQ{flex-direction:row;gap:24px}.nbQ .choice.nbGrp{min-width:96px;min-height:96px}}
      .nbChk{display:block;width:.42em;height:.8em;border:solid #fff;border-width:0 .16em .16em 0;border-radius:4px;transform:rotate(45deg) translate(-.06em,-.08em)}
    `);
    ctx.THINGS = [["🍎", "사과"], ["🐥", "병아리"], ["⭐", "별"], ["🍓", "딸기"], ["🚗", "자동차"], ["🐟", "물고기"], ["🎈", "풍선"], ["🌼", "꽃"], ["🍪", "쿠키"], ["🦋", "나비"]];
    ctx.CC = ["#ff5b6e", "#ff9f1c", "#f5b800", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452"];
    // 모드 버튼
    const modes = U.el("div", "nbModes");
    ctx.bLearn = U.btn(KP.ui("learn", "📖") + "배우기", "nbMode");
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "nbMode");
    ctx.bWrite = U.btn(KP.ui("write", "📝") + "쓰기 공책", "nbMode go");
    ctx.b100 = U.btn(KP.ui("abacus", "🧮") + "100까지", "nbMode go");
    modes.append(ctx.bLearn, ctx.bQuiz, ctx.bWrite, ctx.b100);
    // 다른 놀이로 가는 버튼: 두 번 눌러야 이동 (첫 번째는 반짝 + "쓰기 공책! 한 번 더!")
    let armed = null,
      armT = null;
    const disarm = () => {
      if (armed) armed.classList.remove("arm");
      armed = null;
      if (armT) ctx.cancel(armT);
      armT = null;
    };
    ctx.disarm = disarm;
    const twice = (b, say, go) =>
      ctx.tap(b, () => {
        if (armed === b) {
          disarm();
          KP.audio.sfx("open");
          return go();
        }
        disarm();
        armed = b;
        b.classList.add("arm");
        KP.audio.sfx("tap");
        KP.voice.say(say);
        armT = ctx.after(3000, disarm);
      });
    twice(ctx.bWrite, "쓰기 공책! 한 번 더!", () => {
      if (ctx.lastN != null) KP.nbWant = { id: "nwrite", ch: String(ctx.lastN), from: { id: "numbers", mode: ctx.m, name: "숫자 배우기" } };
      else KP.nbWant = { id: "nwrite", ch: null, from: { id: "numbers", mode: ctx.m, name: "숫자 배우기" } };
      KP.open("nwrite");
    });
    twice(ctx.b100, "1부터 100까지! 한 번 더!", () => KP.open("n100"));
    ctx.tap(ctx.bLearn, () => this.mode(ctx, "learn"));
    ctx.tap(ctx.bQuiz, () => this.mode(ctx, "quiz"));
    // 배우기 화면
    ctx.vLearn = U.el("div", "nbView");
    ctx.show = U.el("div", "nbShow");
    ctx.big = U.el("div", "nbBig");
    ctx.objs = U.el("div", "nbObjs");
    ctx.show.append(ctx.big, ctx.objs);
    ctx.cards = U.el("div", "nbCards");
    // 숫자 계단: 한 줄이 숫자 하나 — 눌러도 그 숫자 배우기
    ctx.stairs = U.el("div", "nbStairs");
    for (let n = 1; n <= 10; n++) {
      const s = U.btn("", "nbStep");
      s.style.setProperty("--c", ctx.CC[n - 1]);
      s.style.setProperty("--i", n);
      s.innerHTML = KP.E(ctx.THINGS[n - 1][0]) + "<i></i>".repeat(n);
      // 아래에서부터 쌓음 (음수 줄 번호 = 끝에서 세기): 블록 1~n, 그 위에 그림 친구
      [...s.children].forEach((e, k) => (e.style.gridRow = -((k || n + 1) + 1)));
      ctx.tap(s, () => this.learn(ctx, n));
      ctx.stairs.appendChild(s);
    }
    ctx.vLearn.append(ctx.stairs, ctx.show, ctx.cards);
    ctx.cardEls = [];
    for (let n = 1; n <= 10; n++) {
      const c = U.btn(String(n), "nbCard");
      c.style.setProperty("--c", ctx.CC[n - 1]);
      c.style.setProperty("--i", n);
      ctx.tap(c, () => this.learn(ctx, n));
      ctx.cards.appendChild(c);
      ctx.cardEls.push(c);
    }
    // 퀴즈 화면
    ctx.vQuiz = U.el("div", "nbView");
    ctx.q = U.el("div", "nbQ");
    ctx.vQuiz.appendChild(ctx.q);
    ctx.body.append(modes, ctx.vLearn, ctx.vQuiz);
    // 따라 쓰기 캔버스
    this.setupTrace(ctx);
  },
  setupTrace(ctx) {
    const U = KP.u;
    const cv = (ctx.cv = document.createElement("canvas"));
    const g = (ctx.g = cv.getContext("2d"));
    let last = null,
      pid = null; // 쓰고 있는 손가락 (다른 손가락·손바닥은 무시)
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) };
    };
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      KP.audio.unlock();
      if (last) return;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
      pid = e.pointerId;
      last = pos(e);
      ctx.hue = (ctx.hue || 0) + 40;
    });
    cv.addEventListener("pointermove", (e) => {
      if (!last || e.pointerId !== pid) return;
      const p = pos(e);
      g.strokeStyle = "hsl(" + ctx.hue + ",85%,55%)";
      g.lineWidth = cv.width * 0.06;
      g.lineCap = g.lineJoin = "round";
      g.beginPath();
      g.moveTo(last.x, last.y);
      g.lineTo(p.x, p.y);
      g.stroke();
      if (U.dist(last.x, last.y, p.x, p.y) > 2 && Math.random() < 0.25) KP.audio.sfx("rub");
      last = p;
    });
    const end = (e) => {
      if (e.pointerId === pid) last = null;
    };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
  },
  start(ctx) {
    if (ctx.desk) ctx.desk.crowd.reset(); // 정답 직후 바로 나갔다 오면 구석 친구가 만세 그림으로 남던 것(만세를 푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.qn = 0; // 퀴즈 판 수 (그림 묶음 판 고르기)
    ctx.seen = new Set();
    ctx.suggested = false;
    // 쓰기 공책에서 [↩ 숫자 배우기]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "numbers" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    // 1단계는 배우기로 시작 — 오늘 이미 배우기를 보고 퀴즈로 넘어간 아이는 바로 퀴즈부터(한국 날짜 기준)
    const today = KP.gate && KP.gate.today ? KP.gate.today() : "";
    const learned = today && KP.store.get("numbers:learned", "") === today;
    this.mode(ctx, ctx.level === 1 && !learned ? "learn" : "quiz", true);
  },
  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    if (ctx.disarm) ctx.disarm();
    ctx.m = m;
    ctx.token = (ctx.token || 0) + 1; // 세던 중이면 멈추기
    ctx.bLearn.classList.toggle("sel", m === "learn");
    ctx.bQuiz.classList.toggle("sel", m === "quiz");
    ctx.vLearn.classList.toggle("on", m === "learn");
    ctx.vQuiz.classList.toggle("on", m === "quiz");
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    if (m === "learn") {
      ctx.say("🔢 숫자를 눌러 봐요! 같이 세어 봐요!");
      ctx.big.innerHTML = "";
      ctx.objs.innerHTML = "";
      ctx.vLearn.classList.remove("count"); // 숫자 계단부터
      ctx.cardEls.forEach((c) => c.classList.remove("on"));
      ctx.cardEls.forEach((c) => c.classList.toggle("seen", ctx.seen.has(+c.textContent)));
      ctx.hint(() => ctx.cardEls.find((c) => !ctx.seen.has(+c.textContent)), "숫자를 눌러 봐요!");
    } else this.quiz(ctx);
  },
  /* ---------------- 배우기 ---------------- */
  learn(ctx, n) {
    if (ctx.disarm) ctx.disarm();
    ctx.lastN = n;
    const U = KP.u,
      A = KP.audio;
    ctx.token = (ctx.token || 0) + 1;
    const tk = ctx.token;
    ctx.cardEls.forEach((c, i) => c.classList.toggle("on", i === n - 1));
    ctx.seen.add(n);
    ctx.cardEls[n - 1].classList.add("seen");
    ctx.vLearn.classList.add("count"); // 계단 → 큰 숫자 (크기를 재기 전에)
    const portrait = innerHeight > innerWidth;
    let nb = portrait ? Math.min(innerWidth * 0.5, innerHeight * 0.24) : Math.min(innerWidth * 0.26, innerHeight * 0.44);
    // 낮은 가로 화면(폰 가로): 큰 숫자가 위 단추 줄·아래 숫자 카드 줄을 덮지 않게 무대 남은 높이로 제한
    const room = ctx.show.clientHeight - 12;
    if (!portrait && room > 60) nb = Math.min(nb, room);
    // 세로 작은 폰(360×640): 아래 그림 줄(최소 높이 16vh)을 빼고 남는 만큼만
    if (portrait && room > 160) nb = Math.min(nb, room - Math.max(90, innerHeight * 0.16) - 14);
    ctx.big.style.setProperty("--nb", Math.round(nb) + "px");
    ctx.big.className = "nbBig" + (n === 10 ? " two" : "");
    ctx.big.innerHTML = '<svg viewBox="0 0 120 120"><text x="60" y="64">' + n + "</text></svg>";
    ctx.big.appendChild(ctx.cv);
    ctx.big.appendChild(U.el("span", "nbPen", KP.E("✏️") + "따라 써요"));
    ctx.cv.width = ctx.cv.height = Math.round(nb * Math.min(devicePixelRatio || 1, 2));
    U.replay(ctx.big, "pop");
    A.note(A.SCALE[n - 1], { inst: "bell", dur: 0.5, vol: 0.3 });
    let said = KP.voice.say("숫자 " + n + "!");
    // 사물 하나씩
    const [em, name] = ctx.THINGS[(n - 1) % ctx.THINGS.length];
    ctx.objs.innerHTML = "";
    const os = portrait ? (n <= 4 ? 70 : n <= 6 ? 58 : 52) : n <= 5 ? 84 : 66;
    ctx.objs.style.setProperty("--os", os + "px");
    // 하나씩 세기: 앞 숫자 말이 끝난 뒤 다음 (예전엔 0.62초마다 — "여덟"이 "아홉"에 잘림)
    // 말 끝 소식은 글자 수 어림으로 먼저 올 수 있음(음성을 처음 받아 늦게 시작할 때) → 소리가 실제로 끝날 때까지 조금 더(최대 1.5초) 기다림
    const quiet = async () => {
      for (let k = 0; k < 15 && KP.voice.busy(); k++) await ctx.wait(100);
    };
    (async () => {
      await ctx.wait(700);
      for (let i = 1; i <= n; i++) {
        await Promise.all([ctx.wait(620), said]);
        await quiet();
        if (!ctx._active || ctx.token !== tk) return;
        const o = U.el("span", "nbObj", KP.E(em) + "<b>" + i + "</b>");
        ctx.objs.appendChild(o);
        A.note(A.SCALE[i - 1], { inst: "marimba", dur: 0.35, vol: 0.28 });
        said = KP.voice.say(U.NAT[i]);
      }
      await Promise.all([ctx.wait(700), said]);
      await quiet();
      if (!ctx._active || ctx.token !== tk) return;
      const sum = KP.voice.say(name + " " + U.NAT[n] + "! 숫자 " + n + "!");
      // 다 세고 그 말이 끝난 뒤에 '다른 숫자' 손가락 — 세는 동안(8~10은 8초 넘게 걸림) 손가락 안내 말이 세는 말을 자르지 않게
      Promise.race([sum, ctx.wait(4000)]).then(() => ctx.wait(1200)).then(() => {
        if (ctx._active && ctx.m === "learn" && ctx.token === tk) ctx.hint(() => ctx.cardEls.find((c) => !ctx.seen.has(+c.textContent)) || null, "다른 숫자도 눌러 봐요!");
      });
      ctx.objs.querySelectorAll(".nbObj").forEach((o, i) => ctx.after(i * 60, () => U.replay(o, "jump")));
      if (ctx.seen.size >= 3 && !ctx.suggested) {
        ctx.suggested = true;
        // 숫자 3개를 봤으면 퀴즈로 자연스럽게 이어 가기 (그사이 다른 카드를 누르면 배우기 계속) — 예전 5개·2.2초 뒤
        if (KP.gate && KP.gate.today) KP.store.set("numbers:learned", KP.gate.today());
        // 방금 센 말("사과 하나! 숫자 1!")이 끝난 뒤에 퀴즈 권유 — 예전엔 1초 뒤 바로 말해 앞 말이 잘릴 수 있었음
        Promise.all([Promise.race([sum, ctx.wait(4000)]), ctx.wait(1000)]).then(quiet).then(async () => {
          if (!ctx._active || ctx.m !== "learn" || ctx.token !== tk) return;
          U.replay(ctx.bQuiz, "glow");
          await Promise.race([KP.voice.say("우와, 숫자 박사! 퀴즈도 해 볼까요?"), ctx.wait(3500)]);
          await ctx.wait(700);
          if (ctx._active && ctx.m === "learn" && ctx.token === tk) this.mode(ctx, "quiz");
        });
      }
    })();
    ctx.hint(null); // 세는 동안에는 손가락 안내를 쉼 (다 센 뒤 위에서 다시 검)
  },
  /* ---------------- 퀴즈 ---------------- */
  quiz(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const self = this;
    ctx.q.innerHTML = "";
    if (lv < 3) {
      ctx.qn = (ctx.qn || 0) + 1;
      if (ctx.qn % 5 === 2 && KP.letterHunt) return this.hunt(ctx); // 다섯 판에 한 번 '모두 찾기'
      // 판 셋 중 하나: 큰 숫자 보고 그림 묶음 고르기 (2단계는 묶음이 너무 작아지지 않게 1~6)
      const grp = ctx.qn % 3 === 0;
      const tk = ctx.token; // 배우기로 바꾸면 달라짐
      const hi = lv === 1 ? 5 : grp ? 6 : 10;
      const nC = lv === 1 ? 3 : 4;
      let t = 1 + U.rand(hi);
      if (t === ctx.lastT) t = (t % hi) + 1;
      ctx.lastT = t;
      const opts = new Set([t]);
      while (opts.size < nC) opts.add(1 + U.rand(hi));
      // 수 읽기 통일(2026-11-28, 100까지 숫자와 같게): 숫자 글자를 고르는 판은 한자어 + 고유어 "삼을 찾아요! 셋!",
      // 그림 묶음(개수)을 고르는 판은 고유어 "셋을 찾아요!"
      const ask = grp ? U.josa(U.NAT[t], "을/를") + " 찾아요!" : U.josa(U.numSino(t), "을/를") + " 찾아요! " + U.NAT[t] + "!";
      ctx.say("🔢 " + ask);
      let solved = false;
      const box = U.el("div", "qAns");
      const [gem] = ctx.THINGS[ctx.qn % ctx.THINGS.length];
      if (grp) {
        const gq = U.el("div", "nbGrpQ");
        gq.append(U.el("div", "nbTarget", String(t)), box);
        ctx.q.appendChild(gq);
      } else {
        const ear = U.btn(KP.E("🔊"), "nbAsk"); // 다시 듣기
        ctx.tap(ear, () => !solved && (U.replay(ear, "pop"), KP.voice.say(ask)));
        ctx.q.append(ear, box);
      }
      const btns = ctx.choices(box, U.shuffle([...opts]), {
        cls: grp ? "nbGrp" : "num",
        render: (v) => (grp ? KP.E(gem).repeat(v) : String(v)),
        right: (v) => v === t,
        // "이건 둘! 셋을 찾아요!"(그림 묶음) / "이건 이! 삼을 찾아요! 셋!"(숫자 글자) — 모두 자연 음성 조각
        wrongMsg: (v) => "이건 " + (grp ? U.NAT[v] : U.numSino(v)) + "! " + ask,
        onRight: async (v, b) => {
          solved = true;
          U.replay(b, "jump");
          A.sfx("good");
          KP.voice.say(U.NAT[v] + "! 숫자 " + v + "!");
          await this.done(ctx, "숫자 " + v + "!");
        },
      });
      if (grp)
        btns.forEach((b) => {
          const n = b.childElementCount; // 묶음 그림 수
          b.style.setProperty("--gc", n <= 3 ? n : n === 4 ? 2 : 3);
          b.style.setProperty("--ge", n <= 2 ? "clamp(34px,4.6vw,52px)" : n <= 4 ? "clamp(28px,3.6vw,42px)" : "clamp(24px,3vw,36px)");
        });
      // 틀리면: 그 보기는 흐려지고(다시 못 누름), 숫자마다 점이 나와 세어서 찾을 수 있음 / 그림 묶음은 몇 개였는지 숫자표
      btns.forEach((b, i) => {
        b.dataset.v = b.textContent;
        if (!b.dataset.right)
          b.addEventListener("click", () => {
            if (b.classList.contains("nbOut")) return;
            b.classList.add("nbOut");
            if (grp) b.appendChild(U.el("span", "nbTag", String(b.querySelectorAll(".e").length)));
            else
              ctx.after(500, () => {
                if (solved || tk !== ctx.token) return;
                btns.forEach((x) => {
                  if (x.classList.contains("dots")) return;
                  x.classList.add("dots");
                  const d = U.el("span", "nbDots", "<i></i>".repeat(+x.dataset.v));
                  d.style.setProperty("--dc", Math.min(5, +x.dataset.v)); // 다섯 개씩 한 줄
                  x.appendChild(d);
                });
              });
          });
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), ask);
      return;
    }
    // 3단계: 숫자만큼 담기 (관형사: 한/두/세/네 개)
    const CNT = ["하나도 없는", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
    // 처음엔 3~5개, 세 번 맞히면 7개까지, 여섯 번 맞히면 9개까지 (만 3~4세는 5개를 넘으면 세다가 놓침)
    const mk = +KP.store.get("numbers:mk", 0) || 0;
    const top = mk < 3 ? 5 : mk < 6 ? 7 : 9;
    let t = 3 + U.rand(top - 2);
    if (t === ctx.lastT) t = t === top ? 3 : t + 1;
    ctx.lastT = t;
    // 동물(병아리)은 "개"로 세면 틀린 말("병아리 세 개") → 물건만 (2026-12-25 글 교정)
    const [em, name] = U.pick([0, 2, 3, 8].map((i) => ctx.THINGS[i]));
    const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b); // 자연 음성이 없으면 "딸기! …" 조각으로
    const ask = nat(U.josa(name, "을/를") + " " + CNT[t] + " 개 담아요! 다 담으면 초록 ✅ 버튼을 눌러요!", name + "! " + CNT[t] + " 개 담아요! 다 담으면 초록 ✅ 버튼을 눌러요!");
    ctx.say("🧺 " + ask);
    const wrap = U.el("div", "nbMake");
    const tg = U.el("div", "nbTarget", String(t));
    const basket = U.el("div", "nbBasket");
    wrap.append(tg, basket);
    const tools = U.el("div", "nbTools");
    const add = U.btn(KP.E(em) + "<span>+</span>", "nbAdd");
    const ok = U.btn('<span class="nbChk"></span>', "nbOk");
    tools.append(add, ok);
    ctx.q.append(wrap, tools);
    let cnt = 0,
      busy = false,
      help = false, // 틀린 뒤: 바구니에 남은 빈자리를 흐리게 보여 줌
      slips = 0,
      slipAt = 0;
    // 진짜 틀림은 한 판에 2번까지, 1.5초 안에 이어 누른 것은 한 번으로 (초록 단추 연타로 단계가 뚝 떨어지지 않게)
    const slip = (msg) => {
      const now = Date.now();
      const soft = slips >= 2 || now - slipAt < 1500;
      slipAt = now;
      if (!soft) slips++;
      ctx.miss(ok, msg, { soft });
      help = true;
      mark();
      hint();
    };
    const mark = () => {
      if (help) {
        basket.querySelectorAll(".nbG").forEach((x) => x.remove());
        for (let i = cnt; i < t; i++) basket.appendChild(U.el("span", "nbG", KP.E(em)));
        ok.classList.toggle("ready", cnt === t);
      }
      if (cnt < t) add.dataset.right = "1";
      else delete add.dataset.right;
      if (cnt === t) ok.dataset.right = "1";
      else delete ok.dataset.right;
    };
    let fullAt = 0;
    const say = () => KP.voice.say(U.NAT[cnt] || "영");
    ctx.fast(add, () => {
      if (busy) return;
      if (cnt >= 10) {
        // 가득 참은 틀린 게 아니라 알려 주기만
        U.replay(basket, "wig");
        if (Date.now() - fullAt > 1800) (fullAt = Date.now()), A.sfx("boing"), KP.voice.say("바구니가 꽉 찼어요! 바구니에서 눌러서 빼요!");
        return;
      }
      cnt++;
      const a = U.el("button", "nbA", KP.E(em));
      ctx.fast(a, () => {
        if (busy) return;
        a.remove();
        cnt--;
        A.sfx("slide");
        say();
        mark();
        hint();
      });
      basket.insertBefore(a, basket.querySelector(".nbG"));
      U.replay(add, "pop");
      A.note(A.SCALE[cnt - 1], { inst: "marimba", dur: 0.3, vol: 0.28 });
      say();
      mark();
      hint();
    });
    ctx.fast(ok, async () => {
      if (busy) return;
      if (cnt === t) {
        busy = true;
        ok.classList.remove("ready");
        KP.store.set("numbers:mk", mk + 1);
        basket.querySelectorAll(".nbA").forEach((x, i) => ctx.after(i * 90, () => U.replay(x, "jump")));
        U.replay(tg, "jump");
        ctx.nbPr = (ctx.nbPr || 0) + 1;
        KP.voice.say(name + " " + CNT[t] + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.nbPr - 1) % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
        await this.done(ctx, CNT[t] + " 개 담았어요!");
      } else if (cnt === 0) slip(nat("아직 하나도 없어요. " + U.josa(name, "을/를") + " 담아 봐요!", "아직 하나도 없어요. " + name + "! 담아 봐요!"));
      else if (cnt < t) slip("지금 " + CNT[cnt] + " 개예요. " + (t - cnt === 1 ? "하나 더" : "더") + " 담아요!");
      else {
        slip("지금 " + CNT[cnt] + " 개예요. 너무 많아요! 바구니에서 눌러서 빼요!");
        [...basket.querySelectorAll(".nbA")].slice(t).forEach((x) => U.replay(x, "over")); // 넘친 것만 흔들흔들
      }
    });
    const hint = () => ctx.hint(() => (cnt < t ? add : cnt === t ? ok : [...basket.querySelectorAll(".nbA")].pop()), cnt < t ? "더 담아요!" : cnt === t ? "초록 버튼을 눌러요!" : "하나 빼요!");
    mark();
    hint();
  },
  /** 모두 찾기: "삼! 모두 찾아요!" — 1단계 8개 중 3개(1~5), 2단계 10개 중 3개(1~9) */
  hunt(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const hi = lv === 1 ? 5 : 9;
    let t = 1 + U.rand(hi);
    if (t === ctx.lastT) t = (t % hi) + 1;
    ctx.lastT = t;
    const pool = U.shuffle(Array.from({ length: hi }, (_, i) => i + 1).filter((x) => x !== t));
    const nO = lv === 1 ? 5 : 7;
    const others = Array.from({ length: nO }, (_, i) => pool[i % pool.length]);
    const sino = U.numSino(t);
    const old = U.josa(sino, "을/를") + " 찾아요! " + U.NAT[t] + "!";
    const nw = sino + "! 모두 찾아요!";
    const ask = KP.voice._natUrls && KP.voice._natUrls(nw) ? nw : old;
    ctx.say("🔎 " + ask);
    const next = KP.letterHunt(ctx, ctx.q, {
      targets: Array(3).fill(t),
      others,
      color: ctx.CC[t - 1],
      big: KP.E("🔊"),
      onAsk: () => KP.voice.say(ask),
      onHit: () => KP.voice.say(sino + "!"),
      wrongMsg: (v) => "이건 " + U.numSino(v) + "! " + U.josa(sino, "을/를") + " 찾아요!",
      onDone: async (big) => {
        ctx.hint(null);
        U.replay(big, "pop");
        KP.audio.sfx("good");
        const said = KP.voice.say("다 찾았어요! 숫자 " + t + "!");
        await this.done(ctx, "숫자 " + t + "!", said);
      },
    });
    ctx.hint(next, U.josa(sino, "을/를") + " 찾아요!");
  },
  async done(ctx, msg, said) {
    ctx.score.add();
    ctx.round++;
    await ctx.wait(1000);
    const big = ctx.round % 5 === 0;
    // said: 방금 한 말("다 찾았어요! 숫자 4!") — 다 들은 뒤 다음 문제(다음 묻는 말에 잘렸음). 보통 판은 조용한 축하와 함께 기다려 판이 거의 길어지지 않음
    const heard = said ? Promise.race([said, ctx.wait(2600)]) : Promise.resolve();
    if (big) await heard; // 큰 축하는 칭찬 말이 나오므로 먼저 다 들음
    const [ok] = await Promise.all([ctx.win({ big, msg: big ? "{부름} 숫자 박사!" : msg, quiet: !big }), heard]);
    if (ok && ctx.m === "quiz") this.quiz(ctx);
  },
});
