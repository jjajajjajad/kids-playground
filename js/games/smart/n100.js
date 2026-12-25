/* 100까지 숫자 — 위쪽 버튼: [100판] [10씩 세기] [퀴즈] [쓰기]
   - 100판: 1~100 판에서 수를 누르면 크게 보여 주고 "이십삼! 스물셋!" + 십 막대·낱개 블록으로 크기를 보여 줌
   - 10씩 세기: 10, 20, … 100 을 차례로 누르면 십 막대가 하나씩 쌓이며 "십! 이십!…" (고유어도 함께)
   - 퀴즈(단계별 범위 1단계 1~10 / 2단계 1~20 / 3단계 1~50, 몇십 찾기는 10~100) — 만 3~4세에 맞게 작은 수부터
       수 듣고 찾기 · 블록 보고 몇인지 · 다음 수는?(2단계~) · 몇십 찾기(3단계)
   - 10씩 세기 완성은 큰 축하만 하고 열쇠 별·단계에는 넣지 않음(반짝이는 단추만 눌러도 끝나므로)
   - 쓰기: 숫자 쓰기 공책으로 */
"use strict";
KP.game({
  id: "n100",
  icon: "🧮",
  name: "100까지 숫자",
  cat: "study",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const self = this;
    ctx.desk = KP.clayDesk(ctx, { who: "elephant" }); // 점토 책상(숫자판·막대는 그대로, 바깥만)
    KP.css("n100", `
      .n1Modes{display:flex;gap:clamp(6px,1.2vw,12px);justify-content:center;padding:10px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      .n1Mode{font-size:clamp(16px,2.2vw,23px);background:#fff;color:var(--night);border-radius:20px;padding:6px 16px;min-height:64px;display:flex;align-items:center;gap:6px;border:4px solid #fff;box-shadow:0 5px 0 rgba(27,37,80,.18)}
      .n1Mode .e{font-size:1.3em}
      .n1Mode.sel{background:var(--night);border-color:var(--night);color:#fff}
      @media (max-width:560px){.n1Modes{gap:5px;padding:8px 4px 4px;flex-wrap:nowrap}.n1Mode{font-size:14px;padding:3px 9px;min-height:64px;white-space:nowrap}.n1Mode .e{display:none}}
      .n1View{flex:1;min-height:0;display:none;position:relative}
      .n1View.on{display:flex}
      /* 점토 책상 위: 숫자판은 크림색 쟁반에, 글자는 판에, 카드는 두께·그림자 */
      .dkOn .n1Mode{box-shadow:0 5px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .n1Mode.sel{box-shadow:0 5px 0 #0f1738,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .n1Chart{background:#fff7e3;border-radius:6px;box-shadow:0 0 0 7px #fff7e3,0 7px 0 7px #e2cfae,8px 16px 16px 7px rgba(60,35,15,.3)}
      /* 진행 점: 나무 위에서는 노란 점이 묻혀 크림색 띠 위에 */
      .dkOn .n1Prog{background:#fff7e3;border-radius:999px;padding:4px 8px;box-shadow:0 2px 0 #e2c9a0,2px 4px 6px rgba(60,35,15,.2)}
      .dkOn .n1Prog i{background:#fff}
      .dkOn .n1Prog i.on{background:#ffc83d;box-shadow:inset 0 0 0 2px #e39b00}
      .dkOn .n1N{box-shadow:0 2px 0 #e3d6bd}
      .dkOn .n1Say{background:#fff7e3;border-radius:16px;padding:2px 14px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
      .dkOn .n1Big,.dkOn .n1Ask,.dkOn .n1Cnt{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      .dkOn .n1Panel .n1Blocks,.dkOn .n1Stack{background:#fff7e3;border-radius:18px;padding:8px 12px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
      .dkOn .n1Stack:empty{visibility:hidden}
      .dkOn .n1T{box-shadow:0 5px 0 color-mix(in srgb,var(--c) 45%,#fff),4px 10px 10px rgba(60,35,15,.28)}
      /* 100판 */
      .n1Learn{flex:1;min-height:0;display:flex;gap:clamp(10px,2vw,24px);align-items:center;justify-content:center;padding:4px 12px 12px}
      .n1Chart{display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(2px,.45vw,5px);width:min(100%,var(--cw));aspect-ratio:1;flex:0 0 auto}
      .n1N{border-radius:clamp(5px,.8vw,10px);background:#fff;font-size:calc(var(--cw) / 24);line-height:1;color:var(--ink);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #e1e5f0;padding:0}
      .n1N.t{color:#fff;background:var(--c)}
      .n1N.seen{background:color-mix(in srgb,var(--c) 22%,#fff)}
      .n1N.t.seen{background:var(--c)}
      .n1N.on{outline:4px solid var(--star);outline-offset:-1px;transform:scale(1.12);z-index:1;position:relative}
      .n1Panel{flex:1 1 300px;max-width:420px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:10px}
      .n1Big{font-size:clamp(70px,min(11vw,16vh),130px);line-height:1;color:var(--c);background:#fff;border-radius:28px;padding:8px 24px;box-shadow:var(--shadow);min-width:2.2em;text-align:center}
      .n1Say{font-size:clamp(20px,2.6vw,30px);color:var(--ink);text-align:center}
      .n1Say b{color:var(--c);font-weight:400}
      .n1Blocks{display:flex;align-items:flex-end;gap:clamp(4px,.7vw,8px);flex-wrap:wrap;justify-content:center;min-height:clamp(90px,16vh,170px);max-width:100%}
      .n1Ten{display:flex;flex-direction:column;gap:1px;padding:2px;background:color-mix(in srgb,var(--bc) 55%,#000);border-radius:5px;animation:nbPop .35s backwards}
      .n1Ten i,.n1One{display:block;width:clamp(10px,1.4vw,15px);height:clamp(7px,1.25vh,13px);background:var(--bc);border-radius:2px}
      .n1One{width:clamp(14px,1.9vw,20px);height:clamp(14px,1.9vw,20px);border-radius:4px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.15);animation:nbPop .35s backwards}
      .n1Ones{display:grid;grid-template-columns:repeat(5,auto);gap:3px;align-self:flex-end}
      @keyframes nbPop{from{transform:scale(0) translateY(30px)}}
      @media (max-aspect-ratio:1/1){.n1Learn{flex-direction:column}.n1Panel{flex:0 0 auto;max-width:none;width:100%}}
      /* 10씩 세기 */
      .n1Tens{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,22px);padding:4px 12px 14px}
      .n1Stack{display:flex;gap:clamp(5px,1vw,12px);align-items:flex-end;min-height:clamp(110px,22vh,210px)}
      .n1Stack .n1Ten i{width:clamp(14px,2vw,22px);height:clamp(9px,1.7vh,18px)}
      .n1Row{display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(5px,1vw,10px);width:min(100%,900px)}
      @media (max-aspect-ratio:1/1){.n1Row{grid-template-columns:repeat(5,1fr)}}
      .n1T{font-size:clamp(24px,3.4vw,40px);border-radius:18px;background:#fff;color:var(--c);min-height:clamp(64px,8vw,84px);box-shadow:0 5px 0 color-mix(in srgb,var(--c) 45%,#fff);border:3px solid color-mix(in srgb,var(--c) 30%,#fff)}
      .n1T.done{background:var(--c);color:#fff}
      .n1T.next{border-color:var(--star);position:relative;animation:none}
      /* 다음 칸 반짝: 빛을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (glowLoop, app.css) — 매번 다시 칠하면 저가 태블릿이 버벅임. inset:-3px = 테두리 두께. 예전 glow 의 brightness(1.12)가 빛까지 밝혔으므로 빛 색을 미리 12% 밝게(197,49→221,55) */
      .n1T.next::after{content:"";position:absolute;inset:-3px;border-radius:inherit;pointer-events:none;opacity:0;background:rgba(255,255,255,.1);
        box-shadow:0 0 0 10px rgba(255,221,55,.85),0 0 30px 10px rgba(255,221,55,.6);animation:glowLoop 1.2s ease-in-out infinite}
      /* 퀴즈 */
      .n1Q{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,28px);padding:4px 12px 18px}
      .n1Ask{font-size:clamp(60px,min(10vw,15vh),120px);line-height:1;background:#fff;border-radius:30px;padding:10px 30px;box-shadow:var(--shadow);color:var(--ocean);display:flex;align-items:center;gap:14px;cursor:pointer}
      .n1Ask.yay{animation:jumpA .5s 2}
      .n1Ask .n1Blocks{min-height:0}
      .n1Q .choice{font-size:clamp(40px,6.4vw,74px);min-width:clamp(96px,14vw,150px);color:var(--ocean)}
      /* 진행 표시 (5문제) */
      .n1Prog{position:absolute;top:6px;left:10px;display:flex;gap:clamp(5px,.8vw,8px);pointer-events:none;z-index:2}
      .n1Prog i{display:block;width:clamp(14px,1.9vw,20px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.8);box-shadow:inset 0 0 0 3px rgba(47,58,102,.16)}
      .n1Prog i.on{background:#ffc83d;box-shadow:0 2px 0 rgba(47,58,102,.18)}
      .n1Prog i.pop{animation:popIn .4s}
      @media (max-width:420px){.n1Prog{top:2px;left:6px;gap:5px}.n1Prog i{width:12px}}
      /* 손가락으로 세기 (1단계): 하나씩 눌러 세고 → 몇 개인지 고르기 */
      .n1Cnt{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1.2vw,12px);max-width:min(94vw,760px);background:#fff;border-radius:30px;padding:clamp(8px,1.6vw,16px);box-shadow:var(--shadow)}
      .n1Thing{position:relative;width:clamp(64px,min(9vw,12vh),96px);height:clamp(64px,min(9vw,12vh),96px);font-size:clamp(40px,min(6.4vw,8.5vh),68px);border-radius:20px;background:#f4f6fb;line-height:1;display:flex;align-items:center;justify-content:center;padding:0}
      /* 폰 세로: 세는 칸이 64px 로 작고 아래위가 비어 있었음 → 한 줄 4칸이 들어가는 만큼 크게(390 폭 78px) */
      @media (max-width:560px) and (max-aspect-ratio:1/1){.n1Thing{width:clamp(64px,20vw,84px);height:clamp(64px,20vw,84px);font-size:clamp(40px,13vw,54px)}}
      .n1Thing.on{background:color-mix(in srgb,var(--c) 22%,#fff);box-shadow:inset 0 0 0 3px var(--c)}
      .n1Thing b{position:absolute;top:-6px;right:-6px;min-width:26px;height:26px;border-radius:13px;background:var(--c);color:#fff;font-size:16px;line-height:26px;text-align:center;display:none}
      .n1Thing.on b{display:block}
      .n1Q .qAns.wait{visibility:hidden}
      @media (orientation:portrait) and (max-width:480px){
        .n1Modes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}
        .n1Mode{font-size:16px;padding:4px 12px;min-height:64px;flex:1 1 auto;justify-content:center;border-width:3px}
        .n1Learn{padding:2px 4px 8px;gap:8px}
        .n1Chart{gap:2px}
        .n1N{font-size:calc(var(--cw) / 21);border-radius:5px}
        .n1Learn{align-items:flex-start;justify-content:flex-start}
        .n1Panel{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;justify-items:center}
        .n1Big{grid-row:1 / 4;font-size:64px;padding:6px 14px;border-radius:20px;min-width:0}
        .n1Panel .n1Say{font-size:20px}
        .n1Blocks{min-height:0;gap:3px}
        .n1Ten i{height:5px;width:9px}
        .n1One{width:12px;height:12px}
      }
      @media (orientation:landscape) and (max-height:500px){
        .n1Body{flex-direction:row}
        .n1Body .n1Modes{flex-direction:column;flex-wrap:nowrap;justify-content:center;gap:6px;padding:4px 2px 4px 6px;width:108px}
        .n1Body .n1Mode{font-size:16px;padding:4px 6px;min-height:64px;justify-content:center;border-width:3px;border-radius:16px}
        .n1Body .n1Mode .e{display:none}
        .n1Learn{padding:4px 8px 4px 4px;gap:10px}
        .n1Chart{gap:2px;aspect-ratio:auto;width:var(--cw);height:var(--ch)}
        .n1N{font-size:calc(var(--ch) / 17);border-radius:4px}
        .n1Panel{gap:6px}
        .n1Big{font-size:clamp(56px,20vh,90px);padding:4px 18px;border-radius:22px}
        .n1Blocks{min-height:0}
      }
    `);
    ctx.CC = ["#ff5b6e", "#ff9f1c", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452"];
    ctx.colorOf = (n) => ctx.CC[Math.floor((n - 1) / 10) % 10];
    const modes = U.el("div", "n1Modes");
    ctx.bChart = U.btn(KP.ui("board100", "💯") + "100판", "n1Mode");
    ctx.bTens = U.btn(KP.ui("ten", "🔟") + "10씩 세기", "n1Mode");
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "n1Mode");
    ctx.bWrite = U.btn(KP.ui("write", "📝") + "쓰기", "n1Mode");
    modes.append(ctx.bChart, ctx.bTens, ctx.bQuiz, ctx.bWrite);
    ctx.tap(ctx.bChart, () => self.mode(ctx, "chart"));
    ctx.tap(ctx.bTens, () => self.mode(ctx, "tens"));
    ctx.tap(ctx.bQuiz, () => self.mode(ctx, "quiz"));
    ctx.tap(ctx.bWrite, () => {
      KP.audio.sfx("open");
      KP.nbWant = { id: "nwrite", ch: ctx.cur ? String(ctx.cur) : null, from: { id: "n100", mode: ctx.m, name: "100까지" } };
      KP.open("nwrite");
    });

    // 100판
    ctx.vChart = U.el("div", "n1View");
    const learn = U.el("div", "n1Learn");
    ctx.chart = U.el("div", "n1Chart");
    ctx.panel = U.el("div", "n1Panel");
    learn.append(ctx.chart, ctx.panel);
    ctx.vChart.appendChild(learn);
    ctx.nums = [];
    for (let n = 1; n <= 100; n++) {
      const b = U.btn(String(n), "n1N" + (n % 10 === 0 ? " t" : ""));
      b.style.setProperty("--c", ctx.colorOf(n));
      ctx.tap(b, () => self.show(ctx, n));
      ctx.chart.appendChild(b);
      ctx.nums.push(b);
    }
    // 10씩 세기
    ctx.vTens = U.el("div", "n1View");
    const tens = U.el("div", "n1Tens");
    ctx.tSay = U.el("div", "n1Say");
    ctx.stack = U.el("div", "n1Stack");
    ctx.tRow = U.el("div", "n1Row");
    tens.append(ctx.tSay, ctx.stack, ctx.tRow);
    ctx.vTens.appendChild(tens);
    ctx.tBtns = [];
    for (let t = 1; t <= 10; t++) {
      const b = U.btn(String(t * 10), "n1T");
      b.style.setProperty("--c", ctx.CC[t - 1]);
      ctx.tap(b, () => self.tenTap(ctx, t));
      ctx.tRow.appendChild(b);
      ctx.tBtns.push(b);
    }
    // 퀴즈
    ctx.vQuiz = U.el("div", "n1View");
    ctx.q = U.el("div", "n1Q");
    ctx.vQuiz.appendChild(ctx.q);
    // 5문제 진행 표시 (동그라미 5개가 하나씩 차고 5번째에 큰 축하)
    ctx.prog = U.el("div", "n1Prog", "<i></i><i></i><i></i><i></i><i></i>");
    ctx.vQuiz.appendChild(ctx.prog);
    ctx.body.classList.add("n1Body");
    ctx.body.append(modes, ctx.vChart, ctx.vTens, ctx.vQuiz);
    addEventListener("resize", () => ctx._active && ctx.m === "chart" && self.fit(ctx));
  },
  start(ctx) {
    if (ctx.desk) ctx.desk.crowd.reset(); // 정답 직후 바로 나갔다 오면 구석 친구가 만세 그림으로 남던 것(만세를 푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.seen = new Set(KP.store.get("n100:seen", []));
    ctx.cur = 0;
    // 쓰기 공책에서 [↩ 100까지]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "n100" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    this.mode(ctx, ctx.level === 1 ? "chart" : "quiz", true);
  },
  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    ctx.m = m;
    ctx.tok = (ctx.tok || 0) + 1;
    [["chart", ctx.bChart, ctx.vChart], ["tens", ctx.bTens, ctx.vTens], ["quiz", ctx.bQuiz, ctx.vQuiz]].forEach(([k, b, v]) => {
      b.classList.toggle("sel", k === m);
      v.classList.toggle("on", k === m);
    });
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    if (m === "chart") {
      this.fit(ctx);
      ctx.nums.forEach((b, i) => b.classList.toggle("seen", ctx.seen.has(i + 1)));
      ctx.say("💯 수를 눌러 봐요! 1부터 100까지!");
      this.show(ctx, ctx.cur || 1, true);
      ctx.hint(() => ctx.nums.find((b, i) => !ctx.seen.has(i + 1)), "수를 눌러 봐요!");
    } else if (m === "tens") {
      ctx.tDone = 0;
      ctx.stack.innerHTML = "";
      ctx.tSay.innerHTML = "10씩 차례로 눌러요!";
      ctx.tBtns.forEach((b, i) => {
        b.classList.remove("done");
        b.classList.toggle("next", i === 0);
      });
      ctx.say("🔟 10, 20, 30… 차례로 눌러요! 막대 하나가 열 개예요.");
      ctx.hint(() => ctx.tBtns[ctx.tDone] || null, "다음 수를 눌러요!");
    } else this.quiz(ctx);
  },
  fit(ctx) {
    const v = ctx.vChart.getBoundingClientRect();
    if (!v.width) return;
    const port = v.height > v.width;
    const phoneP = port && matchMedia("(max-width:480px)").matches;
    const phoneL = !port && matchMedia("(max-height:500px)").matches;
    const cw = port ? Math.min(v.width - (phoneP ? 8 : 24), v.height * 0.62) : Math.min(v.height - (phoneL ? 8 : 20), v.width * (phoneL ? 0.58 : 0.6));
    if (phoneL) {
      const ch = Math.floor(v.height - 8);
      ctx.chart.style.setProperty("--ch", ch + "px");
      ctx.chart.style.setProperty("--cw", Math.max(220, Math.floor(Math.min(v.width - 250, ch * 1.5))) + "px");
      return;
    }
    ctx.chart.style.setProperty("--cw", Math.max(220, Math.floor(cw)) + "px");
  },
  /** 십 막대·낱개 블록 */
  blocks(n, color) {
    const U = KP.u;
    const box = U.el("div", "n1Blocks");
    box.style.setProperty("--bc", color);
    const t = Math.floor(n / 10),
      o = n % 10;
    for (let i = 0; i < t; i++) {
      const bar = U.el("div", "n1Ten", "<i></i>".repeat(10));
      bar.style.animationDelay = i * 60 + "ms";
      box.appendChild(bar);
    }
    if (o) {
      const ones = U.el("div", "n1Ones");
      for (let i = 0; i < o; i++) {
        const c = U.el("span", "n1One");
        c.style.animationDelay = t * 60 + i * 40 + "ms";
        ones.appendChild(c);
      }
      box.appendChild(ones);
    }
    return box;
  },
  show(ctx, n, quiet) {
    const U = KP.u;
    ctx.cur = n;
    ctx.nums.forEach((b, i) => b.classList.toggle("on", i + 1 === n));
    const col = ctx.colorOf(n);
    ctx.panel.style.setProperty("--c", col);
    ctx.panel.innerHTML = "";
    const t = Math.floor(n / 10),
      o = n % 10;
    const big = U.el("div", "n1Big", String(n));
    const say = U.el("div", "n1Say", "<b>" + U.numSino(n) + "</b>" + (n < 100 ? " · " + U.numNative(n) : ""));
    const how = U.el("div", "n1Say", n === 100 ? "십 막대 열 개 = 백!" : (t ? "십 막대 " + t + "개" : "") + (t && o ? " + " : "") + (o ? "하나짜리 " + o + "개" : ""));
    how.style.fontSize = "clamp(15px,1.8vw,20px)";
    ctx.panel.append(big, say, this.blocks(n, col), how);
    if (quiet) return;
    U.replay(big, "pop");
    KP.audio.note(KP.audio.SCALE[(n - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.22 });
    KP.voice.say(U.numSino(n) + "! " + (n < 100 ? U.numNative(n) + "!" : ""));
    if (!ctx.seen.has(n)) {
      ctx.seen.add(n);
      ctx.nums[n - 1].classList.add("seen");
      KP.store.set("n100:seen", [...ctx.seen]);
    }
  },
  tenTap(ctx, t) {
    const U = KP.u;
    if (t !== ctx.tDone + 1) {
      // 순서가 아니면 다음 수를 알려 줌
      U.replay(ctx.tBtns[t - 1], "wrong");
      KP.audio.sfx("bad");
      KP.voice.say("다음은 " + U.numSino((ctx.tDone + 1) * 10) + "!"); // "다음은 사십!" (자연 음성 조각)
      return;
    }
    ctx.tDone = t;
    const b = ctx.tBtns[t - 1];
    b.classList.add("done");
    b.classList.remove("next");
    if (ctx.tBtns[t]) ctx.tBtns[t].classList.add("next");
    const bar = U.el("div", "n1Ten", "<i></i>".repeat(10));
    bar.style.setProperty("--bc", ctx.CC[t - 1]);
    ctx.stack.appendChild(bar);
    ctx.tSay.innerHTML = "<b style='color:" + ctx.CC[t - 1] + "'>" + U.numSino(t * 10) + "</b>" + (t < 10 ? " · " + U.numNative(t * 10) : "");
    KP.audio.note(KP.audio.SCALE[(t - 1) % 8], { inst: "marimba", dur: 0.3, vol: 0.25 });
    KP.voice.say(U.numSino(t * 10) + "!" + (t < 10 ? " " + U.numNative(t * 10) + "!" : ""));
    if (t === 10) {
      ctx.hint(null);
      const tk = ctx.tok;
      ctx.after(900, async () => {
        if (tk !== ctx.tok) return;
        const talk = KP.voice.say("십이 열 개면 백! 백까지 다 셌어요!");
        ctx.score.add();
        // 반짝이는 다음 단추만 차례로 눌러도 끝나는 놀이 → 열쇠 별·단계·스티커 없이 축하만 (noLevel)
        // ctx.win 을 거쳐야 시간이 끝난 '마지막 판'도 여기서 바로 마무리됨
        await Promise.race([talk, ctx.wait(3500)]);
        if (tk !== ctx.tok || !ctx._active) return;
        const ok = await ctx.win({ noLevel: true, big: true, msg: "백까지 성공!", sticker: false });
        if (ok && ctx._active && ctx.m === "tens" && tk === ctx.tok) this.mode(ctx, "tens", true);
      });
    }
  },
  quiz(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const max = lv === 1 ? 10 : lv === 2 ? 20 : 50;
    // 1단계는 '손가락으로 세기'(count) 위주 — 하나씩 눌러 세고 몇 개인지 고름(보기 3개 → 열쇠 별 대상)
    const types = lv === 1 ? ["hear", "count", "blocks", "count"] : lv === 2 ? ["hear", "blocks", "next"] : ["hear", "blocks", "next", "tens", "before"];
    let t = U.pick(types);
    if (t === ctx.lastT && types.length > 2) t = U.pick(types.filter((x) => x !== t));
    ctx.lastT = t;
    let n = 1 + U.rand(max);
    if (t === "count") n = 3 + U.rand(7); // 3~9개
    if (t === "tens") n = 10 * (1 + U.rand(10)); // 몇십은 100까지
    if (t === "next") n = Math.min(n, max - 1);
    if (t === "before") n = Math.max(n, 2);
    const answer = t === "next" ? n + 1 : t === "before" ? n - 1 : n;
    // 헷갈리기 쉬운 보기: 십의 자리·일의 자리를 바꾼 수, ±1, ±10
    const cand = new Set();
    const swap = Number(String(answer).split("").reverse().join(""));
    // 다음/앞의 수 문제에서는 화면에 보이는 수(n)는 보기에서 뺌
    const lim = t === "tens" ? 100 : max; // 보기도 그 단계 범위 안에서만
    const ok = (x) => x >= 1 && x <= lim && x !== answer && !((t === "next" || t === "before") && x === n);
    [swap, answer + 1, answer - 1, answer + 10, answer - 10].forEach((x) => ok(x) && cand.add(x));
    if (t === "tens") [answer + 10, answer - 10, answer + 20].forEach((x) => x >= 10 && x <= 100 && x !== answer && cand.add(x));
    while (cand.size < 6) {
      const x = 1 + U.rand(max);
      if (ok(x)) cand.add(x);
    }
    const nOpt = t === "count" ? 3 : lv === 1 ? 2 : lv === 2 ? 3 : 4;
    // 세기: 헷갈리는 보기는 가까운 수 둘 — 정답이 가운데·가장 작은·가장 큰 수가 고르게 (예전엔 늘 ±1 둘이라 정답이 언제나 '가운데 수')
    let near = [];
    if (t === "count") {
      const sets = [[answer - 1, answer + 1], [answer + 1, answer + 2], [answer - 2, answer - 1]].filter((x) => x.every(ok));
      near = sets.length ? U.pick(sets) : [];
    }
    const list = U.shuffle([answer, ...(near.length >= nOpt - 1 ? near.slice(0, nOpt - 1) : U.shuffle([...cand]).slice(0, nOpt - 1))]);
    this.prog(ctx, ctx.round % 5);
    ctx.q.innerHTML = "";
    const ask = U.el("div", "n1Ask");
    const ans = U.el("div", "qAns");
    ctx.q.append(ask, ans);
    let speak, bubble;
    if (t === "hear" || t === "tens") {
      ask.innerHTML = KP.E("👂");
      speak = U.josa(U.numSino(answer), "을/를") + " 찾아요!" + (answer < 100 ? " " + U.numNative(answer) + "!" : "");
      bubble = "🔊 수를 듣고 찾아요!";
    } else if (t === "count") {
      ask.className = "n1Cnt";
      speak = "하나씩 눌러서 세어 봐요!";
      bubble = "👆 하나씩 눌러서 세어 봐요!";
    } else if (t === "blocks") {
      ask.appendChild(this.blocks(answer, ctx.colorOf(answer)));
      speak = "블록이 모두 몇 개일까요? 막대 하나는 열 개!";
      bubble = "🧱 모두 몇 개일까요?";
    } else if (t === "next") {
      ask.innerHTML = n + ' <span style="color:#c9cede">→</span> ?';
      speak = U.numSino(n) + " 다음은 뭘까요?";
      bubble = n + " 다음 수는?";
    } else {
      ask.innerHTML = '? <span style="color:#c9cede">→</span> ' + n;
      speak = U.numSino(n) + " 바로 앞의 수는 뭘까요?";
      bubble = n + " 앞의 수는?";
    }
    ctx.say(bubble, false);
    ctx.instr = speak;
    KP.voice.say(speak);
    if (t !== "count") ctx.tap(ask, () => KP.voice.say(speak));
    const tk = ctx.tok;
    let things = null,
      recount = null;
    if (t === "count") {
      // 하나씩 누르면 "하나, 둘…" — 다 세면 "모두 몇 개예요?" 하고 보기가 나타남
      const em = U.pick(["🍎", "🐥", "⭐", "🍓", "🚗", "🐟", "🎈", "🌼", "🍪", "🦋"]);
      const col = ctx.colorOf(answer);
      let k = 0;
      ans.classList.add("wait");
      things = [];
      // 틀린 수를 고르면 "다시 세어 볼까요?" → 센 표시를 지워 처음부터 다시 셀 수 있게 (보기는 그대로 보임)
      recount = () => {
        if (tk !== ctx.tok || !ask.isConnected || k < answer) return;
        k = 0;
        things.forEach((x) => {
          x.classList.remove("on");
          x.querySelector("b").textContent = "";
        });
        ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), "하나씩 눌러서 세어 봐요!");
      };
      for (let i = 0; i < answer; i++) {
        const b = U.btn(KP.E(em) + "<b></b>", "n1Thing");
        b.style.setProperty("--c", col);
        ctx.tap(b, () => {
          if (b.classList.contains("on")) return U.replay(b, "wig");
          k++;
          b.classList.add("on");
          b.querySelector("b").textContent = k;
          U.replay(b, "pop");
          KP.audio.note(KP.audio.SCALE[(k - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
          KP.voice.say(U.NAT[k]);
          if (k < answer) return;
          ctx.after(700, () => {
            if (tk !== ctx.tok || !ask.isConnected) return;
            ans.classList.remove("wait");
            ctx.instr = "모두 몇 개예요?";
            ctx.say("🔢 모두 몇 개예요?", false);
            KP.voice.say("모두 몇 개예요?", { queue: true });
            ctx.hint(() => btns.find((x) => x.dataset.right), "모두 몇 개예요?");
          });
        });
        ask.appendChild(b);
        things.push(b);
      }
    }
    const btns = ctx.choices(ans, list, {
      cls: "num",
      render: (v) => String(v),
      right: (v) => v === answer,
      // 수 읽기 통일(2026-11-28): 개수(세기 판)는 고유어 "이건 셋!", 숫자 글자는 한자어 "이건 삼! 사를 찾아요! 넷!" — 모두 이미 있는 조각
      wrongMsg: (v) => (t === "count" ? "이건 " + U.NAT[v] + "! 다시 세어 볼까요?" : "이건 " + U.numSino(v) + "! " + speak),
      onRight: async (v, b) => {
        U.replay(ask, "yay");
        U.replay(b, "jump");
        KP.audio.sfx("good");
        // 세기 판은 개수(고유어)를 먼저: "일곱! 숫자 7!" (숫자 배우기와 같은 말), 나머지는 "칠! 일곱!"
        const said = KP.voice.say(t === "count" ? U.NAT[answer] + "! 숫자 " + answer + "!" : U.numSino(answer) + "! " + (answer < 100 ? U.numNative(answer) + "!" : ""));
        ctx.score.add();
        ctx.round++;
        this.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await Promise.all([ctx.wait(1300), said]); // 정답 말을 끝까지 듣고 칭찬
        if (!ctx._active || tk !== ctx.tok) return; // 그새 탭(100판·10씩 세기)을 바꿨으면 그 화면에서 축하하지 않음
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 숫자 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "quiz" && tk === ctx.tok) this.quiz(ctx);
      },
    });
    if (recount) btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => ctx.after(400, recount)));
    if (things) ctx.hint(() => things.find((x) => !x.classList.contains("on")) || null, speak);
    else ctx.hint(() => btns.find((x) => x.dataset.right), speak);
  },
  /** 진행 표시: n 개 채움 (pop = 방금 찬 칸 통통) */
  prog(ctx, n, pop) {
    if (!ctx.prog) return;
    [...ctx.prog.children].forEach((d, i) => {
      d.classList.toggle("on", i < n);
      d.classList.remove("pop");
      if (pop && i === n - 1) KP.u.replay(d, "pop");
    });
  },
});
