/* 순서 기억하기 — 동물 친구들이 차례로 노래하면 같은 순서로 눌러요
   - 하나씩 늘어나서 목표 길이까지 가면 성공. 첫 두 판은 짧게, 그다음 한 개 더:
     1단계 친구 3명 2→3개 / 2단계 친구 4명 4→5개 / 3단계 친구 4명 5→6개 (도움을 많이 받은 판 다음은 다시 짧게)
   - 말이 다 끝난 뒤에 노래(말과 겹치면 첫 친구를 놓침). 노래하는 친구만 밝고 나머지는 어둡게
   - 틀리면 같은 순서를 천천히 다시 보여 줌(처음부터 아님). 같은 길이에서 두 번 틀리면 누를 친구가 반짝 → 막히지 않음
   - 틀림으로 안 세는 것: 같은 친구를 톡톡 두 번, 두 손가락이 함께 닿음, 차례가 막 바뀐 순간(0.35초)
   - 👀 단추: 언제든 다시 보기 (틀림 아님) */
"use strict";
KP.game({
  id: "simon",
  icon: "💡",
  name: "순서 기억하기",
  cat: "music",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하는 놀이 — 3번 이상 틀린 판만 '힘든 판'으로 (ui.js)
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("simon", `
      .sm{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:10px;padding:0 14px 14px}
      .sm-prog{flex:0 0 auto;display:flex;gap:10px;align-items:center;justify-content:center;min-height:64px}
      .sm-dots{display:flex;gap:clamp(5px,1vw,10px);align-items:center}
      .sm-pdot{width:clamp(34px,5vh,44px);height:clamp(34px,5vh,44px);border-radius:50%;background:#fff;box-shadow:inset 0 0 0 3px #d6dcef;display:flex;align-items:center;justify-content:center;font-size:clamp(22px,3.3vh,30px);transition:transform .2s}
      .sm-pdot.have{background:#ffe9a8;box-shadow:inset 0 0 0 3px #f1c84a}
      .sm-pdot.ok{background:#fff;box-shadow:inset 0 0 0 4px var(--grass);transform:scale(1.1)}
      .sm-eye{width:64px;height:64px;border-radius:50%;background:#fff;box-shadow:0 5px 0 #d6dcef;font-size:34px;margin-left:8px;display:flex;align-items:center;justify-content:center;transition:opacity .2s,transform .1s}
      .sm-eye:active{transform:translateY(4px)}
      .sm-eye.off{opacity:.35;box-shadow:none}
      .sm-grid{flex:1;min-height:0;aspect-ratio:1;max-width:100%;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:clamp(12px,2.4vh,22px)}
      /* 친구 3명(1단계): 가로 화면은 한 줄, 세로 화면은 위에서 아래로 */
      .sm-grid.three{grid-template-columns:repeat(3,1fr);grid-template-rows:1fr;aspect-ratio:2.7;width:100%;max-width:1080px;flex:0 1 auto;margin:auto}
      .sm-grid.three .sm-pad{font-size:clamp(86px,24vh,190px)}
      .sm-grid.three .sm-pad:nth-child(4){display:none}
      @media (max-aspect-ratio:1/1){.sm-grid.three{grid-template-columns:1fr;grid-template-rows:repeat(3,1fr);aspect-ratio:auto;max-width:460px;flex:1;margin:0}.sm-grid.three .sm-pad{font-size:clamp(80px,15vh,180px)}}
      .sm-pad{position:relative;border-radius:34px;background:var(--c);box-shadow:0 10px 0 color-mix(in srgb,var(--c) 60%,#000),inset 0 6px 0 rgba(255,255,255,.35);
        display:flex;align-items:center;justify-content:center;font-size:clamp(70px,13vh,130px);line-height:1;transition:opacity .15s,transform .1s;touch-action:none}
      .sm-pad .e{transition:transform .2s}
      .sm-pad.lit{opacity:1!important;transform:scale(1.05);z-index:2;box-shadow:0 10px 0 color-mix(in srgb,var(--c) 60%,#000),0 0 0 8px #fff,0 0 40px 14px color-mix(in srgb,var(--c) 70%,#fff)}
      .sm-pad.lit .e{transform:translateY(-10%) scale(1.15) rotate(-6deg)}
      .sm-pad:active{transform:translateY(5px)}
      .sm-grid.watch .sm-pad{opacity:.5}
      .sm-pad.hop{animation:smHop .4s ease-out}
      @keyframes smHop{40%{transform:translateY(-7%)}}
      /* 두 번 틀린 뒤 도움: 누를 친구가 반짝 (빛 한 장의 밝기만 바꿈 — 저가 태블릿) */
      .sm-pad::after{content:"";position:absolute;inset:-6px;border-radius:40px;pointer-events:none;opacity:0;box-shadow:0 0 0 8px #fff36b,0 0 34px 12px rgba(255,225,77,.9)}
      .sm-pad.want::after{animation:smWant 1s ease-in-out infinite}
      @keyframes smWant{0%,100%{opacity:.35}50%{opacity:1}}
      .sm-note{position:absolute;left:50%;top:14%;font-size:.42em;line-height:1;pointer-events:none;animation:smNote .9s ease-out forwards}
      @keyframes smNote{from{transform:translate(-50%,0) scale(.5);opacity:0}25%{opacity:1}to{transform:translate(30%,-90%) scale(1.15);opacity:0}}
    `);
    const PADS = [
      ["🐶", "강아지", "#ff6b6b", "C4"], ["🐱", "고양이", "#4dabf7", "E4"],
      ["🐰", "토끼", "#ffd43b", "G4"], ["🐸", "개구리", "#51cf66", "C5"],
    ];
    const wrap = U.el("div", "sm");
    const prog = U.el("div", "sm-prog");
    const grid = U.el("div", "sm-grid");
    const dotsEl = U.el("div", "sm-dots");
    const bEye = U.btn(KP.E("👀"), "sm-eye off");
    bEye.setAttribute("aria-label", "다시 보기");
    prog.append(dotsEl, bEye);
    wrap.append(prog, grid);
    ctx.body.appendChild(wrap);

    let seq = [],
      pos = 0,
      target = 2,
      nPad = 3, // 이번 판 친구 수
      busy = true,
      gen = 0,
      tries = 0, // 이번 길이에서 틀린 횟수 (2번부터 도움)
      helped = false, // 이번 판에 도움(반짝)을 받았나
      easy = 0, // 이 단계에서 짧은 판을 몇 번 했나 (2번 하면 한 개 더)
      easyLv = 0,
      openAt = 0,
      lastI = -1,
      lastAt = 0,
      slips = 0; // 이번 판에 봐준 '다른 친구' 누름 (마구 두드리기 구별)
    const pads = PADS.map(([em, name, col, note], i) => {
      const p = U.el("div", "sm-pad", KP.E(em));
      p.style.setProperty("--c", col);
      p.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        A.unlock();
        if (busy) return void U.replay(p, "hop"); // 아직 보는 중 — 폴짝만 (소리·틀림 없음)
        input(i);
      });
      grid.appendChild(p);
      return p;
    });
    function light(i, ms) {
      const p = pads[i];
      p.classList.add("lit");
      A.note(PADS[i][3], { inst: "bell", dur: 0.55, vol: 0.28 });
      A.note(PADS[i][3], { inst: "marimba", dur: 0.4, vol: 0.18 });
      const n = U.el("span", "sm-note", KP.E("🎵"));
      p.appendChild(n);
      ctx.after(900, () => n.remove());
      ctx.after(ms, () => p.classList.remove("lit"));
    }
    /** 위 점: 이번 판 목표 길이. 맞힌 만큼 그 친구 얼굴이 들어감 */
    function renderProg(okUpTo) {
      dotsEl.innerHTML = "";
      for (let k = 0; k < target; k++) dotsEl.appendChild(U.el("span", "sm-pdot" + (k < seq.length ? " have" : "") + (k < okUpTo ? " ok" : ""), k < okUpTo ? KP.E(PADS[seq[k]][0]) : ""));
      bEye.classList.toggle("off", busy);
    }
    function lock(on) {
      busy = on;
      grid.classList.toggle("watch", on);
      if (on) pads.forEach((p) => p.classList.remove("want"));
    }
    /** 말이 끝날 때까지(최대 ms) — 말과 노래가 겹치지 않게 */
    const spoken = (p, ms) => Promise.race([p, ctx.wait(ms)]);
    async function show(again) {
      lock(true);
      const g = ++gen;
      pos = 0;
      renderProg(0);
      ctx.hint(null);
      if (again) await spoken(ctx.say("다시 잘 보세요! 👀"), 3000);
      // 말은 자연 음성이 있는 고정 문장으로 (숫자 섞인 문장은 기기 목소리라) — 몇 번인지는 말풍선 글자와 위 점으로
      else if (seq.length === 1) await spoken(ctx.say("잘 보세요! 누가 노래할까요? 👀"), 3500);
      else ctx.say("잘 보세요! " + seq.length + "번 노래해요 👀", false); // 바로 앞에 "하나 더!" 라고 말했음
      if (g !== gen) return;
      await ctx.wait(250);
      if (g !== gen) return;
      const step = [900, 720, 600][ctx.level - 1] * (tries ? 1.25 : 1); // 틀린 뒤엔 더 천천히
      for (let k = 0; k < seq.length; k++) {
        const i = seq[k];
        if (g !== gen || !ctx._active) return;
        light(i, step * (seq[k + 1] === i ? 0.55 : 0.75)); // 같은 친구가 또 노래하면 불을 일찍 꺼서 '두 번'으로 보이게
        await ctx.wait(step);
      }
      if (g !== gen) return;
      lock(false);
      openAt = performance.now();
      lastI = -1;
      renderProg(0);
      pads.forEach((p) => U.replay(p, "hop")); // "이제 네 차례"
      ctx.say("이제 똑같이 눌러 봐요! 👆");
      setHint();
    }
    function setHint() {
      const help = tries >= 2;
      pads.forEach((p, i) => p.classList.toggle("want", help && i === seq[pos]));
      ctx.hint(() => pads[seq[pos]], help ? "반짝이는 친구를 눌러요!" : "아까 누가 노래했지? 눌러 봐요!", { answer: true }); // 정답 패드를 가리킴 → 그 판은 열쇠 별 없음
    }
    async function input(i) {
      const now = performance.now(),
        gap = now - lastAt;
      if (i !== seq[pos] && (now - openAt < 350 || gap < 150 || (i === lastI && gap < 600))) {
        // 다른 친구를 자꾸 스치면 마구 두드리는 것 → 놀이는 그대로, 그 판만 열쇠 별 없음 (톡톡 두 번은 안 셈)
        if (i !== lastI && ++slips >= 3) ctx.noStar();
        U.replay(pads[i], "hop"); // 톡톡 두 번·두 손가락·차례 바뀌는 순간 — 틀림 아님
        return;
      }
      lastI = i;
      lastAt = now;
      light(i, 260);
      const g = gen;
      if (i !== seq[pos]) {
        const soft = tries >= 2; // 도움을 받는 중엔 단계 계산에 안 넣음
        tries++;
        if (tries >= 2) helped = true;
        lock(true);
        ctx.hint(null);
        ctx.miss(pads[i], null, soft ? { soft: true } : {});
        await ctx.wait(700);
        if (g === gen) show(true);
        return;
      }
      pos++;
      renderProg(pos);
      if (pos < seq.length) return setHint();
      lock(true);
      bEye.classList.add("off");
      ctx.hint(null);
      if (seq.length >= target) {
        if (helped) easy = 0;
        else easy++;
        ctx.score.add();
        ctx.round = (ctx.round || 0) + 1;
        await ctx.wait(400);
        if (g !== gen) return;
        const big = ctx.round % 4 === 0;
        const ok = await ctx.win({ big, msg: big ? "기억력 대장!" : seq.length + "개 다 기억했어요!", say: big ? "" : "순서대로 척척!" });
        if (ok && g === gen) newRound();
        return;
      }
      A.sfx("good");
      tries = 0;
      ctx._stuck = 0; // 지난 길이에서 틀린 것 때문에 새 길이에서 정답 손가락이 바로 나오지 않게
      await spoken(KP.voice.say(U.pick(["잘했어요! 하나 더!", "딩동댕! 이번엔 하나 더!", "좋아요! 더 길어져요!"])), 3000);
      if (g !== gen) return;
      seq.push(nextPad());
      show(false);
    }
    ctx.tap(bEye, () => {
      if (busy) return;
      A.sfx("tap");
      show(true);
    });
    /** 다음 패드: 1단계는 바로 앞과 다른 친구만 (같은 친구가 연달아 노래하면 3~4세는 한 번으로 봄),
        2·3단계도 같은 친구는 최대 2번 연속 */
    function nextPad() {
      if (!seq.length) return U.rand(nPad);
      const prev = seq[seq.length - 1];
      if (ctx.level > 1 && !(seq.length >= 2 && seq[seq.length - 2] === prev)) return U.rand(nPad);
      return U.pick([0, 1, 2, 3].filter((i) => i < nPad && i !== prev));
    }
    function newRound() {
      const lv = ctx.level;
      if (lv !== easyLv) {
        easyLv = lv;
        easy = 0;
      }
      nPad = lv === 1 ? 3 : 4;
      target = [2, 4, 5][lv - 1] + (easy >= 2 ? 1 : 0);
      grid.classList.toggle("three", nPad === 3);
      tries = 0;
      helped = false;
      slips = 0;
      seq = [];
      seq.push(nextPad());
      show(false);
    }
    ctx.newRound = () => {
      easyLv = 0; // 새로 열면 짧은 판부터
      newRound();
    };
    ctx.stopAll = () => gen++;
  },
  start(ctx) {
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.round = 0;
    ctx.newRound();
  },
  stop(ctx) {
    ctx.stopAll();
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
