/* 까꿍 놀이 — 알록달록 작은 집의 문을 열면 동물 친구가 까꿍!
   1단계: 문 3개를 마음대로 열기 (까꿍! + 이름 + 울음소리)
   2단계: 처음에 모두 잠깐 보여 준 뒤 닫고 "강아지는 어디 있을까?" 찾기 (2마리)
   3단계: 문 4개, 3마리 찾기 + 문을 닫은 뒤 "잘 보세요!" 두 집이 슝 자리를 바꿈(한 번) — 집을 눈으로 따라가야 함
   - 2·3단계 처음 보여 줄 때 이름을 말로도 ("곰!") — 글 못 읽는 아이도 이름을 들음
   - 틀리면 문 속 친구가 "나 아니야~" 하고, 찾을 때까지 문이 열려 있음 → 남은 집이 줄어 다시 찾기 쉬움
     (2026-12: 틀림 11 : 이김 10 — 바로 닫혀서 같은 집을 또 여는 일이 많을 수 있었음). 두 번 틀리면 찾는 친구 집에서 똑똑! 울음소리 */
"use strict";
KP.game({
  id: "peekaboo",
  icon: "🚪",
  name: "까꿍 놀이",
  cat: "play",
  levels: 3,
  hardMiss: 3, // 한 판에 2~3마리 찾음
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("peekaboo", `
      .pk-stage{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);
        background:linear-gradient(180deg,#c9ecff 0%,#e8f7ff 62%,#9fdc86 62%,#78c466 100%);display:flex;align-items:center;justify-content:center}
      .pk-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:calc(var(--hs)*.18) clamp(10px,2.2vw,30px);padding:10px}
      .pk-house{position:relative;isolation:isolate;width:var(--hs);height:calc(var(--hs)*1.45);cursor:pointer}
      .pk-roof{position:absolute;left:-12%;right:-12%;top:0;height:30%;background:var(--roof);clip-path:polygon(50% 0,100% 100%,0 100%);filter:drop-shadow(0 4px 0 rgba(0,0,0,.15))}
      .pk-roof::after{content:"";position:absolute;left:44%;top:40%;width:12%;height:24%;border-radius:50%;background:#fff8d8;box-shadow:inset 0 0 0 3px rgba(0,0,0,.12)}
      .pk-wall{position:absolute;left:0;right:0;top:28%;bottom:0;background:var(--wall);border-radius:8px 8px 6px 6px;box-shadow:inset 0 -8px 0 rgba(0,0,0,.08),0 6px 0 rgba(0,0,0,.1);perspective:600px}
      .pk-room{position:absolute;left:16%;right:16%;top:14%;bottom:0;border-radius:999px 999px 0 0;background:radial-gradient(circle at 50% 30%,#fff3c4,#ffd27a 70%,#e8a94a);overflow:hidden;
        display:flex;align-items:flex-end;justify-content:center}
      .pk-ani{font-size:calc(var(--hs)*.56);line-height:1;margin-bottom:6%;transform:translateY(30%) scale(.7);transition:transform .35s cubic-bezier(.2,1.6,.4,1)}
      .pk-ani .e{display:block}
      .pk-house.open .pk-ani{transform:none}
      .pk-door{position:absolute;left:16%;right:16%;top:14%;bottom:0;border-radius:999px 999px 0 0;transform-origin:0 50%;transition:transform .45s cubic-bezier(.3,1.1,.5,1);
        background:linear-gradient(90deg,rgba(0,0,0,.08),rgba(0,0,0,0) 30%),var(--door);box-shadow:inset 0 0 0 4px rgba(0,0,0,.12)}
      .pk-door::before{content:"";position:absolute;left:16%;right:16%;top:12%;height:30%;border-radius:999px 999px 8px 8px;box-shadow:inset 0 0 0 4px rgba(0,0,0,.12)}
      .pk-door::after{content:"";position:absolute;right:12%;top:55%;width:16%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff7c4,#f2b400);box-shadow:0 2px 0 rgba(0,0,0,.2)}
      .pk-low{position:absolute;left:16%;right:16%;top:56%;height:30%;border-radius:8px;box-shadow:inset 0 0 0 4px rgba(0,0,0,.12)}
      .pk-house.open .pk-door{transform:rotateY(-100deg);filter:brightness(.85)}
      .pk-house.knock{animation:pk-knock .3s}
      @keyframes pk-knock{30%{transform:translateY(3px) scale(1.02,.98)}}
      .pk-say{position:absolute;left:50%;top:-6%;transform:translateX(-50%);white-space:nowrap;z-index:5;background:#fff;color:var(--ink);font-size:clamp(18px,2.6vw,26px);
        padding:4px 14px;border-radius:16px;box-shadow:0 4px 0 rgba(0,0,0,.1);animation:popBig .4s cubic-bezier(.2,1.6,.4,1);pointer-events:none}
      .pk-no .pk-ani{animation:pk-no .5s 2}
      @keyframes pk-no{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}
      .pk-yes .pk-ani{animation:pk-yes .5s 3}
      @keyframes pk-yes{50%{transform:translateY(-14%) scale(1.08)}}
      .pk-ask{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;background:#fff;border-radius:999px;padding:4px 18px 4px 8px;
        box-shadow:0 5px 0 rgba(47,58,102,.12);font-size:clamp(22px,3.4vw,32px);z-index:6;white-space:nowrap}
      .pk-ask .e{font-size:1.6em}
      .pk-ask.hide{display:none}
      .pk-house.swap{transition:translate .75s cubic-bezier(.45,0,.3,1);z-index:4}
      .pk-house.found::before{content:"";position:absolute;inset:-8%;border-radius:20px;box-shadow:0 0 0 5px #ffc531,0 0 26px 8px rgba(255,200,60,.6);z-index:-1}
    `);
    const stage = U.el("div", "pk-stage");
    const row = U.el("div", "pk-row");
    const ask = U.el("div", "pk-ask hide");
    stage.append(ask, row);
    ctx.body.appendChild(stage);
    Object.assign(ctx, { stage, row, ask });
    ctx.ANIMALS = [
      ["🐶", "강아지", "멍멍"], ["🐱", "고양이", "야옹"], ["🐷", "돼지", "꿀꿀"], ["🐮", "소", "음메"], ["🐥", "병아리", "삐약삐약"], ["🐸", "개구리", "개굴개굴"],
      ["🦁", "사자", "어흥"], ["🐵", "원숭이", "우끼끼"], ["🐑", "양", "매에"], ["🐴", "말", "히히힝"], ["🐰", "토끼", "깡총깡총"], ["🐻", "곰", "크앙"], ["🐔", "닭", "꼬끼오"], ["🦆", "오리", "꽥꽥"],
    ];
    ctx.STYLES = [
      ["#ff6b6b", "#ffe3d0", "#ff9f43"], ["#4dabf7", "#e7f5ff", "#3ec1d3"], ["#8f6bff", "#f3eeff", "#c08cff"], ["#2fb466", "#eafbe7", "#7bd389"], ["#ff8ad8", "#fff0f8", "#ff6fb5"], ["#ffb020", "#fff6dd", "#f59f00"],
    ];
    ctx.size = (n) => {
      const W = stage.clientWidth,
        H = stage.clientHeight;
      // 한 줄(n채)을 기본으로, 두 줄(2채씩)로 나눠 집이 15% 넘게 커지면 두 줄 (폰 세로·태블릿 세로)
      const hsOf = (p) => U.clamp(Math.min((W - 40) / p / 1.35, (H - 90) / Math.ceil(n / p) / 1.6), 90, 220);
      const perRow = n >= 3 && hsOf(2) > hsOf(n) * 1.15 ? 2 : n;
      const hs = Math.floor(hsOf(perRow));
      row.style.setProperty("--hs", hs + "px");
      row.style.columnGap = Math.round(U.clamp(innerWidth * 0.022, 10, 30) + hs * 0.08) + "px"; // 열린 문·지붕이 옆집에 덜 겹치게
      row.style.maxWidth = perRow * (hs * 1.3 + 30) + "px";
    };
    addEventListener("resize", () => ctx._active && ctx.row.children.length && ctx.size(ctx.row.children.length));
    ctx.creak = () => {
      KP.audio.tone(260, { to: 420, dur: 0.25, vol: 0.06, type: "triangle" });
      KP.audio.note("C5", { inst: "marimba", dur: 0.2, vol: 0.2 });
    };
    ctx.shut = () => {
      KP.audio.kick({ vol: 0.18 });
      KP.audio.note("G3", { inst: "marimba", dur: 0.2, vol: 0.2 });
    };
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
    const n = lv === 3 ? 4 : 3;
    const animals = U.sample(ctx.ANIMALS, n);
    const styles = U.shuffle([...ctx.STYLES]);
    ctx.row.innerHTML = "";
    ctx.ask.classList.add("hide");
    ctx.size(n);
    let busy = true;
    const houses = animals.map((a, i) => {
      const [roof, wall, door] = styles[i % styles.length];
      const h = U.el("div", "pk-house item");
      h.style.cssText = "--roof:" + roof + ";--wall:" + wall + ";--door:" + door + ";--i:" + i;
      h.dataset.tap = "1";
      h.innerHTML = '<div class="pk-roof"></div><div class="pk-wall"><div class="pk-room"><div class="pk-ani">' + KP.E(a[0]) + '</div></div><div class="pk-door"><div class="pk-low"></div></div></div>';
      h.a = a;
      ctx.row.appendChild(h);
      ctx.fast(h, () => tapHouse(h));
      return h;
    });
    const bubble = (h, text, ms = 1600) => {
      const s = U.el("div", "pk-say", text);
      h.appendChild(s);
      ctx.after(ms, () => s.remove());
    };
    const open = (h) => {
      h.classList.add("open");
      ctx.creak();
    };
    const close = (h) => {
      h.classList.remove("open", "pk-no", "pk-yes");
      h.querySelectorAll(".pk-say").forEach((s) => s.remove()); // 문을 닫으면 이름표도 (남아 있으면 답이 보임)
      ctx.after(250, ctx.shut);
    };

    let tapHouse;
    if (lv === 1) {
      /* ---------- 자유롭게 열기 ---------- */
      busy = false;
      ctx.say("문을 콕! 열어 봐요. 누가 숨어 있을까? 🚪");
      let opened = 0;
      tapHouse = (h) => {
        if (busy) return;
        U.replay(h, "knock");
        if (h.classList.contains("open")) {
          // 열린 친구를 또 누르면 울음소리
          U.replay(h, "pk-yes");
          bubble(h, h.a[2] + "!", 1200);
          KP.voice.say(h.a[2] + "!");
          A.sfx("boing");
          return;
        }
        open(h);
        A.sfx("boing");
        bubble(h, "까꿍!");
        KP.voice.say("까꿍! " + h.a[1] + "! " + h.a[2] + "!");
        U.replay(h, "pk-yes");
        opened++;
        if (opened === n) {
          busy = true;
          ctx.after(2600, async () => {
            ctx.score.add();
            ctx.round++;
            const big = ctx.round % 4 === 0;
            ctx.noStar(); // 1단계: 문을 다 열면 끝(틀릴 수 없음) → 열쇠 별 없음
            const ok = await ctx.win({ big, msg: big ? "{부름} 까꿍 대장!" : "모두 찾았다!" });
            if (ok) this.next(ctx);
          });
        } else hintFree();
      };
      const hintFree = () => ctx.hint(() => houses.find((h) => !h.classList.contains("open")), "문을 콕 눌러서 열어 봐요!");
      hintFree();
      return;
    }

    /* ---------- 기억해서 찾기 ---------- */
    const asks = U.sample(animals, lv === 3 ? 3 : 2);
    let ai = 0,
      wrongN = 0; // 이번 친구를 찾는 동안 틀린 횟수
    const intro = ctx.say("누가 어디에 사는지 잘 보세요! 👀");
    tapHouse = (h) => {
      if (busy) return;
      if (h.classList.contains("open")) return void U.replay(h, "knock");
      const target = asks[ai];
      U.replay(h, "knock");
      open(h);
      if (h.a === target) {
        busy = true;
        h.classList.add("found", "pk-yes");
        A.sfx("good");
        bubble(h, "까꿍!");
        const said = KP.voice.say("까꿍! 찾았다! " + h.a[1] + "! " + h.a[2] + "!");
        ctx.score.add();
        ai++;
        wrongN = 0;
        ctx._stuck = 0;
        ctx.after(1800, async () => {
          await Promise.race([said, ctx.wait(1700)]); // 울음소리가 다음 질문·축하에 잘리지 않게 (이 말은 3.2초쯤)
          if (!live()) return;
          if (ai < asks.length) {
            houses.forEach((x) => x.classList.contains("open") && close(x));
            h.classList.remove("found");
            ctx.after(450, askNext);
          } else {
            ctx.round++;
            const big = ctx.round % 4 === 0;
            const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : "다 찾았어요!" });
            if (ok) this.next(ctx);
          }
        });
      } else {
        h.classList.add("pk-no");
        bubble(h, "나 아니야~");
        ctx.miss(null, "나는 " + h.a[1] + "! 나 아니야~");
        busy = true;
        // 이 문은 열어 둔 채로 다시 고르기 (여긴 아니라는 게 보이게)
        ctx.after(1100, () => {
          h.classList.remove("pk-no");
          busy = false;
        });
        if (++wrongN >= 2)
          ctx.after(1700, () => {
            const r = houses.find((x) => x.a === target);
            if (asks[ai] !== target || r.classList.contains("open")) return;
            ctx._hinted = true; // 정답을 알려 줌 → 열쇠 별 없음
            U.replay(r, "knock");
            A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3 });
            A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3, when: 0.2 });
            bubble(r, target[2] + "!", 2000);
            KP.voice.say(target[2] + "!", { queue: true });
          });
      }
    };
    const askNext = () => {
      const t = asks[ai];
      ctx.ask.innerHTML = KP.E(t[0]) + "<span>" + U.josa(t[1], "은/는") + " 어디?</span>";
      ctx.ask.classList.remove("hide");
      U.replay(ctx.ask, "pop");
      ctx.say(U.josa(t[1], "은/는") + " 어디 있을까? 문을 콕! 🚪");
      busy = false;
      // 정답 집을 가리키는 힌트 → 가리킨 판은 열쇠 별 없음(answer)
      ctx.hint(() => houses.find((h) => h.a === t), U.josa(t[1], "은/는") + " 어느 집에 있었지?", { answer: true });
    };
    /** 3단계: 두 집 자리 바꾸기 (FLIP — 바꾼 뒤 옛 자리에서 새 자리로 미끄러지듯) */
    const swap = () => {
      const [a, b] = U.sample(houses, 2);
      const r0 = new Map(houses.map((h) => [h, h.getBoundingClientRect()]));
      const mark = document.createComment("");
      a.replaceWith(mark);
      b.replaceWith(a);
      mark.replaceWith(b);
      for (const h of [a, b]) {
        const p = r0.get(h),
          q = h.getBoundingClientRect();
        h.classList.remove("swap");
        h.style.translate = p.left - q.left + "px " + (p.top - q.top) + "px";
      }
      void ctx.row.offsetWidth;
      for (const h of [a, b]) {
        h.classList.add("swap");
        h.style.translate = "0px 0px";
      }
      A.sfx("whoosh");
      ctx.after(800, () => [a, b].forEach((h) => (h.classList.remove("swap"), (h.style.translate = ""))));
    };
    // 처음에 모두 보여 주기 (이름은 말로도)
    const round = ctx._pkTok = (ctx._pkTok || 0) + 1;
    const live = () => ctx._active && round === ctx._pkTok;
    ctx.after(500, async () => {
      await Promise.race([intro, ctx.wait(2400)]); // 첫 안내가 첫 이름에 잘리지 않게
      if (!live()) return;
      // 한 집씩: 이름을 다 말한 뒤 다음 집 (예전엔 0.65초마다 열려 앞 이름이 잘림)
      for (const h of houses) {
        open(h);
        bubble(h, h.a[1], 5200);
        await Promise.all([ctx.wait(700), Promise.race([KP.voice.say(h.a[1] + "!"), ctx.wait(1500)])]);
        if (!live()) return;
      }
      ctx.after(1500, () => {
        houses.forEach(close);
        KP.voice.say("문을 닫았어요!");
        if (lv < 3) return ctx.after(1100, askNext);
        // 3단계: 잘 보세요! → 두 집이 자리를 바꿈
        ctx.after(1200, () => {
          KP.voice.say("잘 보세요!", { queue: true });
          ctx.after(700, () => {
            swap();
            ctx.after(1300, askNext);
          });
        });
      });
    });
  },
});
