/* 순서 기억하기 — 동물 친구들이 차례로 노래하면 같은 순서로 눌러요
   - 하나씩 늘어나서 목표 길이까지 가면 성공. 첫 두 판은 짧게, 그다음 한 개 더:
     1단계 친구 3명 2→3개 / 2단계 친구 4명 4→5개 / 3단계 친구 4명 5→6개 (도움을 많이 받은 판 다음은 다시 짧게)
   - 점토 무대(assets/play-clay/band) 위 받침대마다 인형 친구. 보는 때 = 객석 불이 꺼지고 노래하는 친구만 환하게 튀어 오름, 팻말 "잘 봐요"(보라)
     아이 차례 = 불이 켜지고 모두 손을 흔듦, 팻말 "눌러요!"(초록). 받침대·아치 그림은 assets/simon (칸 색은 예전 그대로)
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
      .sm{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);background:#a5552a url(assets/play-clay/band/bg.jpg) 50% 42%/cover no-repeat;touch-action:none}
      /* 보는 때: 객석 불이 꺼지고 노래하는 친구만 환함 / 아이 차례: 불이 켜짐 (한 장의 밝기만 바꿈) */
      .sm-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(28,14,48,.62),rgba(20,10,40,.86));opacity:0;transition:opacity .3s;pointer-events:none}
      .sm[data-m="watch"] .sm-dim{opacity:1}
      .sm-prog{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:clamp(8px,1.4vw,16px);background:linear-gradient(#fffaf0,#fbeccd);border-radius:26px;padding:5px 8px 8px 10px;box-shadow:0 6px 0 #d9b98a,0 11px 14px rgba(40,20,10,.35);white-space:nowrap}
      .sm-turn{display:flex;align-items:center;gap:8px;border-radius:18px;padding:6px 14px 6px 8px;min-height:48px;font-size:clamp(20px,2.5vw,29px);color:#fff;background:#5a4a86}
      .sm-turn .e{width:1.5em;height:1.5em}
      .sm[data-m="play"] .sm-turn{background:#1f8a47}
      .sm[data-m="ok"] .sm-turn{background:#a86400}
      .sm[data-m="play"] .sm-turn .e{animation:smPoke .8s ease-in-out infinite}
      @keyframes smPoke{50%{transform:translateY(-14%) scale(1.1)}}
      .sm-turn.pop{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      .sm-dots{display:flex;gap:clamp(4px,.7vw,9px);align-items:center}
      .sm-pdot{width:clamp(30px,5.4vmin,46px);height:clamp(30px,5.4vmin,46px);border-radius:50%;background:#efdcb8;box-shadow:inset 2px 3px 4px rgba(110,70,30,.35);transition:transform .2s}
      .sm-pdot.have{background:#ffd75e;box-shadow:inset -2px -3px 4px rgba(150,90,0,.35),inset 2px 3px 3px rgba(255,255,255,.6)}
      .sm-pdot.ok{background:var(--c) var(--f) 50% 21%/205%;box-shadow:0 0 0 3px #fff,0 0 0 6px #36a860;transform:scale(1.06)}
      .sm-eye{width:64px;height:64px;border-radius:20px;background:#fff;box-shadow:0 5px 0 #d9b98a;font-size:36px;display:flex;align-items:center;justify-content:center;transition:opacity .2s,transform .1s}
      .sm-eye:active{transform:translateY(4px) scale(.94)}
      .sm-eye.off{opacity:.3}
      .sm-grid{position:absolute;left:0;right:0;bottom:var(--gb,3%);display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:var(--gy,0) var(--gx,14px);margin:0 auto;z-index:2}
      .sm-pad{position:relative;width:var(--pw);height:calc(var(--pw)*1.3);touch-action:none;cursor:pointer;border-radius:calc(var(--pw)*.46) calc(var(--pw)*.46) 24px 24px;transition:filter .2s}
      .sm-pad img{position:absolute;pointer-events:none;-webkit-user-drag:none}
      .sm-arch{left:5%;top:0;width:90%;height:87%}
      .sm-ped{left:-1%;bottom:0;width:102%;height:41%;transform-origin:50% 100%}
      .sm-pad::before{content:"";position:absolute;left:4%;bottom:-3%;width:104%;height:15%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,18,6,.55),rgba(40,18,6,.25) 65%,transparent)}
      .sm-fr{position:absolute;left:-6%;bottom:18%;width:112%;aspect-ratio:1;transform-origin:50% 92%}
      .sm-in{position:absolute;inset:0;transform-origin:50% 92%;animation:smBr 3.4s ease-in-out infinite;animation-delay:calc(var(--i)*-.8s)}
      .sm-in img{left:0;top:0;width:100%;height:100%;opacity:0}
      .sm-pad .st{opacity:1}
      .sm-pad.wave .st,.sm-pad.lit .st{opacity:0}
      .sm-pad.wave:not(.lit) .wv,.sm-pad.lit .hp{opacity:1}
      @keyframes smBr{50%{transform:scale(1.012,.98)}}
      /* 노래: 높이 튀어 오르고 받침대가 눌림, 뒤에서 빛 */
      .sm-lamp{position:absolute;left:-26%;top:-34%;width:152%;height:158%;pointer-events:none;opacity:0;transition:opacity .1s;background:radial-gradient(closest-side,rgba(255,250,214,.95),rgba(255,236,150,.6) 48%,transparent)}
      .sm-pad.lit .sm-lamp{opacity:1}
      .sm-pad.lit{z-index:3;filter:none!important}
      .sm-pad.lit .sm-in{animation:smSing .5s cubic-bezier(.3,.6,.4,1)}
      @keyframes smSing{0%{transform:scale(1.14,.82)}38%{transform:translateY(-25%) scale(1.02,1.12) rotate(-5deg)}72%{transform:scale(1.12,.88)}100%{transform:none}}
      .sm-pad.lit .sm-ped{animation:smPed .5s}
      @keyframes smPed{0%,72%{transform:scale(1.05,.84)}38%{transform:scale(.98,1.04)}}
      .sm[data-m="watch"] .sm-pad{filter:brightness(.42) saturate(.75)}
      .sm[data-m="watch"] .sm-pad:not(.lit) .sm-in{animation:none}
      .sm-pad:active .sm-ped{transform:scale(1.04,.88)}
      .sm-pad.hop .sm-fr{animation:smHop .42s ease-out}
      @keyframes smHop{40%{transform:translateY(-9%)}}
      .sm-pad.wrong{animation:none}
      .sm-pad.wrong .sm-fr{animation:smNo .55s}
      @keyframes smNo{20%,60%{transform:rotate(-11deg)}40%,80%{transform:rotate(11deg)}}
      /* 두 번 틀린 뒤 도움: 누를 친구가 반짝 (빛 한 장의 밝기만 바꿈 — 저가 태블릿) */
      .sm-pad::after{content:"";position:absolute;inset:-5px;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 8px #fff36b,0 0 34px 12px rgba(255,225,77,.95)}
      .sm-pad.want::after{animation:smWant 1s ease-in-out infinite}
      @keyframes smWant{0%,100%{opacity:.35}50%{opacity:1}}
      .sm-note{position:absolute;left:50%;top:-6%;width:34%;height:auto;z-index:4;pointer-events:none;animation:smNote .9s ease-out forwards}
      .sm-pad .sm-note{position:absolute}
      @keyframes smNote{from{transform:translate(-50%,0) scale(.5);opacity:0}25%{opacity:1}to{transform:translate(45%,-90%) scale(1.15);opacity:0}}
      /* 앙코르: 마지막 친구가 신나서 너무 높이 뛰었다가 납작 */
      .sm-pad.flip{z-index:5}
      .sm-pad.flip .sm-fr{animation:smFlip 1.5s cubic-bezier(.35,.5,.5,1)}
      @keyframes smFlip{0%{transform:scale(1.2,.75)}26%{transform:translateY(-46%)}48%{transform:none}54%{transform:scale(1.5,.32)}74%{transform:scale(1.45,.36)}84%{transform:translateY(-8%) scale(.88,1.16)}100%{transform:none}}
      .sm-pad.flip .sm-in{transform-origin:50% 62%;animation:smSpin 1.5s linear}
      @keyframes smSpin{0%,4%{transform:none}48%,100%{transform:rotate(720deg)}}
      @media (max-width:520px){.sm-turn{min-height:44px;padding:4px 10px 4px 6px;font-size:18px}.sm-pdot{width:26px;height:26px}.sm-prog{gap:6px;padding:4px 5px 7px 6px}}
      @media (prefers-reduced-motion:reduce){.sm-in{animation:none}}
    `);
    // [인형, 이름, 칸 색, 소리]
    const PADS = [
      ["dog", "강아지", "#ff6b6b", "C4"], ["cat", "고양이", "#4dabf7", "E4"],
      ["rabbit", "토끼", "#ffd43b", "G4"], ["dino", "공룡", "#51cf66", "C5"],
    ];
    const pose = (i, k) => "assets/clay/pose/" + PADS[i][0] + "-" + k + ".webp";
    const wrap = U.el("div", "sm");
    const prog = U.el("div", "sm-prog");
    const grid = U.el("div", "sm-grid");
    const turn = U.el("div", "sm-turn");
    const dotsEl = U.el("div", "sm-dots");
    const bEye = U.btn(KP.E("👀", "flat"), "sm-eye off");
    bEye.setAttribute("aria-label", "다시 보기");
    prog.append(turn, dotsEl, bEye);
    wrap.append(U.el("div", "sm-dim"), grid, prog);
    ctx.body.appendChild(wrap);
    /** 지금이 보는 때인지 아이 차례인지 — 무대 불빛·팻말을 함께 바꿈 */
    const mode = (m) => {
      if (wrap.dataset.m === m) return;
      wrap.dataset.m = m;
      turn.innerHTML = m === "ok" ? KP.E("⭐", "flat") + "<span>좋아요!</span>" : m === "watch" ? KP.E("👀", "flat") + "<span>잘 봐요</span>" : KP.E("👆", "flat") + "<span>눌러요!</span>";
      U.replay(turn, "pop");
    };
    /** 친구 크기: 가로 화면은 한 줄, 세로 화면은 두 줄 */
    const fit = () => {
      const W = wrap.clientWidth,
        H = wrap.clientHeight;
      if (!W || !H) return;
      const land = W > H * 1.05,
        cols = land ? nPad : 2,
        rows = land ? 1 : 2,
        gx = land ? W * 0.022 : 14;
      const top = prog.offsetHeight + 14; // 팻말 아래 + 튀어 오를 자리
      const gb = land ? H * 0.035 : H * 0.03;
      const pw = Math.floor(Math.min((W - 24 - gx * (cols - 1)) / cols, (H - top - gb) / (rows * 1.3 + 0.12 * rows), 330));
      grid.style.setProperty("--pw", pw + "px");
      grid.style.setProperty("--gx", gx + "px");
      grid.style.setProperty("--gy", Math.round(pw * 0.12) + "px");
      grid.style.setProperty("--gb", Math.round(land ? Math.max(gb, (H - top - pw * 1.42) * 0.3) : Math.max(gb, (H - top - pw * 2.84) * 0.4)) + "px");
      grid.style.width = Math.ceil(cols * pw + (cols - 1) * gx + 2) + "px";
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(fit));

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
    const pads = PADS.map(([, , col], i) => {
      const im = (c, src) => '<img class="' + c + '" alt="" draggable="false" src="' + src + '">';
      const p = U.el("div", "sm-pad", '<div class="sm-lamp"></div>' + im("sm-arch", "assets/simon/arch-" + i + ".webp") + im("sm-ped", "assets/simon/ped-" + i + ".webp") +
        '<div class="sm-fr"><div class="sm-in">' + im("st", pose(i, "stand")) + im("hp", pose(i, "happy")) + im("wv", pose(i, "wave")) + "</div></div>");
      p.style.setProperty("--c", col);
      p.style.setProperty("--i", i);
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
      const n = U.el("img", "sm-note");
      n.alt = "";
      n.src = "assets/roulette/note.webp";
      p.appendChild(n);
      ctx.after(900, () => n.remove());
      ctx.after(ms, () => p.classList.remove("lit"));
    }
    const dot = (k, okUpTo) => {
      const d = U.el("span", "sm-pdot" + (k < seq.length ? " have" : "") + (k < okUpTo ? " ok" : ""));
      if (k < okUpTo) {
        d.style.setProperty("--c", PADS[seq[k]][2]);
        d.style.setProperty("--f", "url(" + pose(seq[k], "happy") + ")");
      }
      return d;
    };
    /** 위 점: 이번 판 목표 길이. 맞힌 만큼 그 친구 얼굴이 들어감 */
    function renderProg(okUpTo) {
      dotsEl.innerHTML = "";
      for (let k = 0; k < target; k++) dotsEl.appendChild(dot(k, okUpTo));
      bEye.classList.toggle("off", busy);
    }
    function lock(on) {
      busy = on;
      if (on) pads.forEach((p) => p.classList.remove("want"));
    }
    /** 말이 끝날 때까지(최대 ms) — 말과 노래가 겹치지 않게 */
    const spoken = (p, ms) => Promise.race([p, ctx.wait(ms)]);
    async function show(again) {
      lock(true);
      mode("watch");
      pads.forEach((p) => p.classList.remove("wave", "flip", "lit"));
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
      mode("play");
      openAt = performance.now();
      lastI = -1;
      renderProg(0);
      pads.forEach((p) => (U.replay(p, "hop"), p.classList.add("wave"))); // "이제 네 차례" — 불이 켜지고 손을 흔듦
      ctx.after(1500, () => pads.forEach((p) => p.classList.remove("wave")));
      ctx.say("이제 똑같이 눌러 봐요! 👆");
      setHint();
    }
    function setHint() {
      const help = tries >= 2;
      pads.forEach((p, i) => p.classList.toggle("want", help && i === seq[pos]));
      ctx.hint(() => pads[seq[pos]], help ? "반짝이는 친구를 눌러요!" : "아까 누가 노래했지? 눌러 봐요!", { answer: true }); // 정답 패드를 가리킴 → 그 판은 열쇠 별 없음
    }
    /** 다 맞혔을 때: 짧게는 다 같이 폴짝. 첫 판과 3판에 한 번은 아이가 누른 노래를 다시 부르고
        마지막 친구가 신나서 너무 높이 뛰었다가 납작 (0.4초 뒤부터 콕 누르면 건너뜀) */
    function encore(long, last) {
      if (!long) {
        pads.forEach((p, k) => ctx.after(150 + k * 50, () => U.replay(p, "hop")));
        return ctx.wait(600);
      }
      const ts = [],
        at = (ms, fn) => ts.push(ctx.after(ms, fn));
      return new Promise((res) => {
        const end = () => {
          wrap.removeEventListener("pointerdown", end);
          ts.forEach(ctx.cancel);
          pads.forEach((p) => p.classList.remove("flip"));
          res();
        };
        seq.forEach((k, n) => at(380 + n * 230, () => light(k, 190)));
        const t = 420 + seq.length * 230;
        at(t, () => {
          U.replay(pads[last], "flip");
          A.tone(260, { to: 1150, dur: 0.45, vol: 0.14 });
          A.tone(1100, { to: 180, dur: 0.3, vol: 0.12, when: 0.46 });
        });
        at(t + 760, () => {
          A.sfx("boing");
          pads.forEach((p, k) => k !== last && U.replay(p, "hop"));
        });
        at(t + 1550, end);
        at(400, () => wrap.addEventListener("pointerdown", end));
        stopEncore = end;
      });
    }
    let stopEncore = null;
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
      mode("ok"); // 다 눌렀으면 바로 팻말을 바꿈 (말하는 동안 "눌러요!" 가 남아 있으면 헷갈림)
      bEye.classList.add("off");
      ctx.hint(null);
      if (seq.length >= target) {
        if (helped) easy = 0;
        else easy++;
        ctx.score.add();
        ctx.round = (ctx.round || 0) + 1;
        await encore(ctx.round === 1 || ctx.round % 3 === 0, i);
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
      pads[3].style.display = nPad === 3 ? "none" : "";
      tries = 0;
      helped = false;
      slips = 0;
      seq = [];
      seq.push(nextPad());
      renderProg(0);
      fit();
      show(false);
    }
    ctx.newRound = () => {
      easyLv = 0; // 새로 열면 짧은 판부터
      newRound();
    };
    ctx.stopAll = () => {
      gen++;
      if (stopEncore) wrap.removeEventListener("pointerdown", stopEncore);
      stopEncore = null;
      pads.forEach((p) => p.classList.remove("wave", "flip", "lit", "hop", "wrong"));
      grid.querySelectorAll(".sm-note").forEach((n) => n.remove());
    };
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
