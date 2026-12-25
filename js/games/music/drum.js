/* 신나는 드럼 — 악기 패드 8개 (큰북·작은북·심벌즈·탬버린·트라이앵글·우드블록·봉고·마라카스)
   - 점토 공연장: 계단 무대 위 받침마다 악기(assets/drum, 코드로 빚어 구운 그림 tools/out/newgames4/b2-music/bake.js), 뒤에 인형 관객(KP.clayCrowd, js/games/_shared/clay-crowd.js)
     맞은 악기는 제 몸짓(심벌즈는 갸우뚱, 트라이앵글은 흔들), 물결 + 점토 음표, 여러 손가락 동시에 OK. 소리를 먼저 내고 그림은 그다음
   - 🎵 반주 켜기: 동요 멜로디 + 화음 + 부드러운 박자 (빠르기 3단계), 박자 불빛과 춤추는 곰
     → 반주에 맞춰 치면 칭찬. 화면을 나가면 반주 자동 정지
   - 50번 칠 때마다 축하 (자유 연주라 열쇠 별은 없음)
   - 🎵 박자 놀이(반주 켜면, 3단계): 위 진행 점이 다 차면 '박자 박사' 축하 (친 것의 절반 이상이 박자에 맞았을 때만 열쇠 별)
       1단계 반짝이는 큰북만 8번(판정 ±0.2초) → 2단계 큰북·작은북 번갈아 12번(±0.15초) → 3단계 아무 악기나 박자에 24번(±0.11초)
       반짝임은 박자 반 박 앞부터 켜짐(보고 치면 늦지 않게). 한 박에 한 번만 셈(두 손가락 동시는 1번)
   - 50번 축하는 자유 연주라 단계에도 안 넣음(noLevel)
   - 축하하는 동안엔 패드를 쳐도 소리·횟수 없음 (축하 소리 위에 북소리가 겹치지 않게) */
"use strict";
KP.game({
  id: "drum",
  icon: "🥁",
  name: "신나는 드럼",
  cat: "music",
  levels: 3,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const D = "assets/drum/";
    KP.css("drum", `
      .dr{flex:1;min-height:0;display:flex;flex-direction:column;gap:9px;padding:0 12px;position:relative;overflow:hidden;background:linear-gradient(rgba(255,236,205,.16),rgba(255,236,205,.16)),url(assets/play-clay/band/bg.jpg) 50% 12%/cover;--cw:clamp(96px,25vh,210px)}
      .dr-top{flex:0 0 auto;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding-top:6px;position:relative;z-index:2}
      .dr-acc,.dr-tp{background:#fff6e2;box-shadow:0 5px 0 #c79a63,3px 9px 8px rgba(60,30,15,.3)}
      .dr-acc{font-size:clamp(18px,2.4vw,24px);min-height:62px;padding:10px 18px;border-radius:24px}
      .dr-top,.dr-goal{pointer-events:none}.dr-top>.btn,.dr-top>.dr-tp{pointer-events:auto}
      .dr-acc .e{font-size:1.5em}
      .dr-acc.on{background:var(--grass);color:#fff;box-shadow:0 5px 0 #1d7f45,3px 9px 8px rgba(60,30,15,.3)}
      .dr-tp{width:64px;height:64px;border-radius:24px;font-size:32px;display:flex;align-items:center;justify-content:center}
      .dr-tp.sel{background:var(--sun);box-shadow:0 5px 0 #c98f00,0 0 0 4px #fff6e2}
      /* 박자 전구 (무대 앞 전구와 같은 생김새) */
      .dr-lights{display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:20px;background:#9a5f31;box-shadow:inset 0 3px 3px rgba(255,220,170,.35),inset 0 -4px 4px rgba(60,25,10,.4),3px 6px 8px rgba(60,30,15,.3)}
      .dr-light{width:22px;height:22px;border-radius:50%;background:#6f4a33;box-shadow:0 0 0 3px #e2aa35;position:relative}
      .dr-light::after{content:"";position:absolute;inset:0;border-radius:50%;opacity:0;transition:opacity .08s;background:radial-gradient(circle at 40% 35%,#fffbe2,#ffd95a 65%);box-shadow:0 0 12px 5px rgba(255,214,90,.85)}
      .dr-light.one::after{background:radial-gradient(circle at 40% 35%,#ffe9e2,#ff6a63 65%);box-shadow:0 0 12px 5px rgba(255,110,90,.85)}
      .dr-light.on::after{opacity:1}
      .dr-goal{flex:0 0 auto;display:none;gap:5px;flex-wrap:wrap;justify-content:center;align-items:center;align-self:center;min-height:20px;max-width:100%;background:#fff6e2;border-radius:16px;padding:4px 14px;box-shadow:0 4px 0 #c79a63;position:relative;z-index:2}
      .dr-goal.on{display:flex}
      .dr-goal i{width:16px;height:16px;border-radius:50%;background:#efdcbb;box-shadow:inset 0 2px 2px rgba(90,50,20,.3);transition:transform .2s}
      .dr-goal i.ok{background:#ffb81f;box-shadow:inset 0 -2px 2px rgba(150,80,0,.35);transform:scale(1.15)}
      .dr-goal.many i{width:12px;height:12px}
      .dr-goal b{font-weight:400;font-size:20px;line-height:1;margin-left:4px}
      .dr-grid{flex:1;min-height:0;position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));column-gap:12px;--row:50%}
      /* 계단 무대: 줄마다 판자 윗면 + 전구 달린 앞면. 맨 뒤 단의 뒤쪽 끝은 줄 높이의 34% 자리 */
      .dr-tier{position:absolute;left:-12px;right:-12px;height:var(--row);pointer-events:none}
      .dr-tier::before{content:"";position:absolute;left:0;right:0;top:0;bottom:12%;background:linear-gradient(rgba(70,30,10,.5),rgba(70,30,10,.05) 40%,rgba(255,226,170,.2)),url(${D}planks.webp) 50% 0/100% 50% #8f5629}
      .dr-tier.t0::before{top:34%;box-shadow:0 -4px 0 #e9b67c}
      .dr-tier::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12%;background:url(${D}lip.webp) 50% 0/auto 100%;box-shadow:0 -3px 0 #f0c48c}
      .dr-tier.t2,.dr-tier.t3{display:none}
      .dr-crowd{position:absolute;left:0;right:0;top:0;height:calc(var(--row) * .37);pointer-events:none}
      .dr-crowd .cwd{bottom:calc(var(--cw) * -.03)}
      .dr-pad{position:relative;touch-action:none;min-height:0;min-width:0}
      .dr-pad img{pointer-events:none}
      .dr-pod{position:absolute;left:0;right:0;margin:auto;bottom:9%;height:42%;max-width:100%;object-fit:contain;object-position:50% 100%;will-change:transform}
      .dr-pod+.dr-pod{display:none}
      /* 박자 놀이: 칠 북이 반 박 앞부터 반짝 — 조명과 받침 빛의 밝기만 바꿈 (저가 태블릿) */
      .dr-glow{position:absolute;left:0;right:0;margin:auto;top:-6%;bottom:6%;aspect-ratio:1.12;max-width:100%;pointer-events:none;opacity:0;transition:opacity .12s;background:radial-gradient(50% 24% at 50% 74%,rgba(255,242,120,1) 60%,rgba(255,214,70,.7) 80%,rgba(255,214,70,0))}
      .dr-glow::before{content:"";position:absolute;inset:0 0 24%;background:linear-gradient(rgba(255,244,180,.85),rgba(255,240,150,.3));-webkit-clip-path:polygon(38% 0,62% 0,94% 100%,6% 100%);clip-path:polygon(38% 0,62% 0,94% 100%,6% 100%)}
      .dr-pad.beat .dr-glow{opacity:1}
      .dr-ins{position:absolute;left:0;right:0;margin:auto;bottom:23%;height:80%;aspect-ratio:1;max-width:100%;pointer-events:none}
      .dr-ins::before{content:"";position:absolute;left:14%;right:2%;bottom:1%;height:17%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,.2) 60%,rgba(60,30,15,0))}
      /* 움직이는 그림은 층을 늘 따로 둠 — 칠 때마다 층을 만들었다 없애면 무대 전체를 다시 그려 다음 누름이 늦어짐 */
      .dr-ins img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;transform-origin:50% 88%;will-change:transform}
      .dr-ins img+img{transform-origin:var(--o)}
      .dr-pad span{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);white-space:nowrap;font-size:clamp(16px,2.3vw,24px);line-height:1.15;color:#4a3324;background:#fff6e2;border-radius:12px;padding:2px 12px 3px;box-shadow:0 3px 0 #d5ae78,2px 5px 5px rgba(60,30,15,.25)}
      .dr-pad.goal span{background:#ffe16b;box-shadow:0 3px 0 #c98f00,0 0 0 3px #fff6e2}
      /* 물결(악기마다 하나)·음표(6개)는 미리 만들어 두고 돌려 씀 — 누를 때마다 새로 만들지 않음 */
      .dr-wave{position:absolute;left:50%;bottom:16%;height:34%;aspect-ratio:2.4;border-radius:50%;border:6px solid rgba(255,250,225,.95);pointer-events:none;opacity:0;transform:translateX(-50%)}
      .dr-fly{position:absolute;left:0;top:0;pointer-events:none;width:clamp(40px,8vh,60px);opacity:0;z-index:3}
      @media (max-aspect-ratio:1/1){
        .dr{padding:0 9px;--cw:clamp(84px,13vh,170px);background-size:auto 62%;background-position:50% 0}
        .dr-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));--row:25%}
        .dr-tier.t2,.dr-tier.t3{display:block}
        .dr-pad span{font-size:clamp(15px,2.6vw,22px);padding:1px 9px 2px}
        .dr-acc{min-height:54px;padding:8px 12px;font-size:16px}
        .dr-tp{width:56px;height:56px;font-size:28px}
        .dr-top{gap:7px}
        .dr-lights{gap:7px;padding:5px 10px}
        .dr-light{width:14px;height:14px}
      }
      /* 폰 가로: 두 줄이면 악기가 74px 로 작아짐 → 한 줄에 8개(악기 약 110px, 누르는 칸은 화면 높이 그대로) */
      @media (max-height:500px) and (orientation:landscape){
        .dr{gap:4px;--cw:104px;padding:0 6px}
        .dr-grid{grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:minmax(0,1fr);column-gap:2px;--row:100%}
        .dr-tier.t1{display:none}
        .dr-tier{left:-6px;right:-6px}
        .dr-crowd{height:34%}
        .dr-pod{height:40%;bottom:11%}
        .dr-ins{left:50%;right:auto;margin:0 0 0 -58%;width:116%;height:auto;max-width:none;bottom:26%}
        .dr-pad span{font-size:14px;padding:0 6px 1px;bottom:5%}
        .dr-crowd .cwd:nth-child(2){display:none}
      }
    `);
    /** 진짜 악기 녹음 (못 불러왔으면 false → 합성음) — 큰북·작은북·심벌즈·탬버린·트라이앵글·마라카스 */
    const real = (kit, name, o) => !!KP.sampler && KP.sampler.hit(kit, name, o);
    const PADS = [
      {
        id: "kick", name: "큰북", img: ["kick"], mv: "hit",
        snd: () => {
          if (real("drums", "kick", { vol: 0.9 }) && real("drums", "kick2", { vol: 0.5 })) return;
          A.kick({ vol: 0.85 });
          A.noise({ dur: 0.1, vol: 0.07, lp: 500 });
        },
      },
      {
        id: "snare", name: "작은북", img: ["snare"], mv: "hit",
        snd: () => {
          if (real("drums", "snare", { vol: 0.7 })) return;
          A.noise({ dur: 0.2, vol: 0.24, bp: 1900, q: 0.7 });
          A.tone(200, { to: 150, dur: 0.11, vol: 0.2, type: "triangle" });
        },
      },
      {
        id: "cymbal", name: "심벌즈", img: ["cymbal-stand", "cymbal-top"], mv: "rock",
        snd: () => {
          if (real("drums", "crash", { vol: 0.55 })) return;
          A.noise({ dur: 1.5, vol: 0.12, hp: 5500 });
          A.noise({ dur: 0.5, vol: 0.06, bp: 3400, q: 2 });
        },
      },
      {
        id: "tamb", name: "탬버린", img: ["tamb"], mv: "shake",
        snd: () => {
          if (real("tamb", "hit", { vol: 0.6 })) return;
          for (let k = 0; k < 4; k++) A.noise({ dur: 0.1, vol: 0.09, hp: 6500, when: k * 0.028 });
          A.tone(5600, { dur: 0.15, vol: 0.018 });
          A.noise({ dur: 0.05, vol: 0.06, bp: 900, q: 1 });
        },
      },
      {
        id: "tri", name: "트라이앵글", img: ["tri-stand", "tri-ring"], mv: "swing",
        snd: () => {
          if (real("tri", "hit", { vol: 0.6 })) return;
          const f = A.hz("E6");
          A.note(f, { inst: "bell", dur: 1.8, vol: 0.12 });
          A.tone(f * 2.76, { dur: 1.3, vol: 0.03 });
          A.tone(f * 5.4, { dur: 0.7, vol: 0.012 });
        },
      },
      {
        id: "wood", name: "우드블록", img: ["wood"], mv: "hit",
        snd: () => {
          A.tone(980, { to: 880, dur: 0.07, vol: 0.32 });
          A.tone(1960, { dur: 0.04, vol: 0.06 });
        },
      },
      {
        id: "bongo", name: "봉고", img: ["bongo"], mv: "hit",
        snd: () => {
          const hi = Math.random() < 0.5;
          A.tone(hi ? 420 : 300, { to: hi ? 360 : 240, dur: 0.2, vol: 0.32 });
          A.noise({ dur: 0.03, vol: 0.05, bp: 1500 });
        },
      },
      {
        id: "maraca", name: "마라카스", img: ["maraca"], mv: "shake",
        snd: () => {
          if (real("shaker", "down", { vol: 0.6 }) && real("shaker", "up", { vol: 0.5, when: 0.12 })) return;
          A.noise({ dur: 0.12, vol: 0.13, hp: 4500, attack: 0.02 });
          A.noise({ dur: 0.08, vol: 0.08, hp: 5000, when: 0.09 });
        },
      },
    ];

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "dr");
    const top = U.el("div", "dr-top");
    const bAcc = U.btn(KP.ui("song", "🎵") + " 반주 켜기", "btn dr-acc");
    const TEMPOS = [["🐢", 84, "느리게"], ["🚶", 104, "보통"], ["🐇", 126, "빠르게"]];
    let tempo = KP.store.get("drum:tempo", 104);
    const tpBtns = TEMPOS.map(([em, bpm, name]) => {
      const b = U.btn(KP.E(em, "flat"), "dr-tp");
      ctx.tap(b, () => {
        tempo = bpm;
        KP.store.set("drum:tempo", bpm);
        tpBtns.forEach((x, i) => x.classList.toggle("sel", TEMPOS[i][1] === tempo));
        U.replay(b, "jump");
        A.sfx("select");
        KP.voice.say(name);
        if (acc) acc.bpm = bpm;
      });
      return b;
    });
    tpBtns.forEach((x, i) => x.classList.toggle("sel", TEMPOS[i][1] === tempo));
    const lights = U.el("div", "dr-lights");
    const lightEls = [0, 1, 2, 3].map((i) => {
      const l = U.el("i", "dr-light" + (i === 0 ? " one" : ""));
      lights.appendChild(l);
      return l;
    });
    top.append(bAcc, ...tpBtns, lights);
    const goalEl = U.el("div", "dr-goal");
    const grid = U.el("div", "dr-grid");
    const crowdBox = U.el("div", "dr-crowd");
    grid.append(crowdBox, ...[0, 1, 2, 3].map((k) => {
      const t = U.el("div", "dr-tier t" + k);
      t.style.top = "calc(var(--row) * " + k + ")";
      return t;
    }));
    const crowd = KP.clayCrowd(ctx, crowdBox, [["rabbit", "left:3%"], ["bear", "left:25%"], ["dino", "left:75%"], ["pig", "left:97%"]]);
    /** 악기마다 맞는 몸짓 (transform 만) */
    const MOVES = {
      hit: [{ transform: "none" }, { transform: "scale(1.12,.84)", offset: 0.25 }, { transform: "scale(.95,1.07)", offset: 0.6 }, { transform: "none" }],
      shake: [{ transform: "none" }, { transform: "rotate(-15deg)", offset: 0.2 }, { transform: "rotate(13deg)", offset: 0.48 }, { transform: "rotate(-7deg)", offset: 0.75 }, { transform: "none" }],
      rock: [{ transform: "none" }, { transform: "rotate(13deg) translateY(3%)", offset: 0.12 }, { transform: "rotate(-9deg)", offset: 0.35 }, { transform: "rotate(5deg)", offset: 0.6 }, { transform: "rotate(-2deg)", offset: 0.8 }, { transform: "none" }],
      swing: [{ transform: "none" }, { transform: "rotate(16deg)", offset: 0.11 }, { transform: "rotate(-12deg)", offset: 0.4 }, { transform: "rotate(7deg)", offset: 0.65 }, { transform: "rotate(-3deg)", offset: 0.85 }, { transform: "none" }],
      press: [{ transform: "none" }, { transform: "translateY(5%) scale(1.03,.93)", offset: 0.3 }, { transform: "none" }],
    };
    const MS = { hit: 300, shake: 360, rock: 800, swing: 800, press: 220 };
    const running = new Map();
    function move(el, k, delay) {
      if (!el.animate) return;
      const was = running.get(el);
      if (was) was.cancel();
      running.set(el, el.animate(MOVES[k], { duration: MS[k], delay: delay || 0, easing: "ease-out" }));
    }
    wrap.append(top, goalEl, grid);
    ctx.body.appendChild(wrap);

    const flies = [0, 1, 2, 3, 4, 5].map((k) => {
      const f = U.el("img", "dr-fly");
      f.alt = "";
      f.src = D + "note" + (1 + (k % 4)) + ".webp";
      return grid.appendChild(f);
    });
    let fxQ = [],
      fxRaf = 0,
      fxN = 0,
      geo = null; // 무대 자리 — 배치가 바뀔 때만 다시 잼(누를 때마다 재지 않음)
    addEventListener("resize", () => (geo = null));
    function draw() {
      fxRaf = 0;
      const q = fxQ;
      fxQ = [];
      if (!geo) geo = grid.getBoundingClientRect();
      for (let k = Math.max(0, q.length - 12); k < q.length; k += 3) {
        const el = padEls[q[k]];
        PADS[q[k]].show();
        move(el.firstChild, "press");
        const w = el.querySelector(".dr-wave");
        if (!w.animate) continue;
        w.animate([{ transform: "translateX(-50%) scale(.5)", opacity: 1 }, { transform: "translateX(-50%) scale(1.35)", opacity: 0 }], { duration: 500, easing: "ease-out" });
        const at = "translate(" + Math.round(q[k + 1] - geo.left) + "px," + Math.round(q[k + 2] - geo.top) + "px) ";
        flies[fxN++ % 6].animate([{ transform: at + "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: at + "translate(calc(-50% + " + Math.round((Math.random() - 0.5) * 80) + "px),-190%) scale(1.1) rotate(" + Math.round((Math.random() - 0.5) * 50) + "deg)", opacity: 0 }], { duration: 900, easing: "ease-out" });
      }
      crowd.hit();
    }
    let hits = 0,
      onBeat = 0,
      accHits = 0; // 반주 켜고 친 횟수 (박자 맞힌 비율 계산)
    const padEls = PADS.map((p, pi) => {
      const im = (f, cls) => '<img alt="" draggable="false" class="' + cls + '" src="' + D + f + '.webp">';
      const el = U.el("div", "dr-pad", im("pod" + pi, "dr-pod") + '<div class="dr-glow"></div><div class="dr-ins">' + p.img.map((f) => im(f, "")).join("") + '</div><div class="dr-wave"></div><span>' + p.name + "</span>");
      const parts = U.$$(".dr-ins img", el),
        part = parts[parts.length - 1]; // 움직이는 쪽(심벌즈 접시·매달린 세모)
      el.style.setProperty("--o", p.id === "tri" ? "50% 6%" : "50% 27%");
      p.show = (d) => move(part, p.mv === "hit" ? "hit" : p.mv, d);
      el.addEventListener("pointerdown", async (e) => {
        e.preventDefault();
        A.unlock();
        if (KP.celebrating) return; // 축하 중엔 쉬기
        p.snd();
        // 그림은 다음 장면에 한꺼번에 (소리는 이미 나감 — 여러 손가락·연타 때 뒤 소리가 앞 그림을 기다리지 않게)
        fxQ.push(pi, e.clientX, e.clientY);
        if (!fxRaf) fxRaf = requestAnimationFrame(draw);
        ctx.hint(null);
        if (acc) beatHint();
        hits++;
        if (checkBeat(pi)) return;
        if (hits % 50 === 0) {
          bravo();
          ctx.noStar ? ctx.noStar() : (ctx._fewChoice = true); // 아무렇게나 50번 두드려도 되는 자유 연주 → 열쇠 별 제외
          await ctx.win({ msg: "멋진 드러머!", noLevel: true }); // 박자 놀이 단계에도 안 넣음
        }
      });
      grid.appendChild(el);
      return el;
    });

    /** 축하: 악기들이 왼쪽부터 저절로 들썩들썩 + 관객 파도 */
    function bravo() {
      crowd.cheer();
      PADS.forEach((p, i) => p.show(i * 90));
    }
    ctx.crowd = crowd;

    /* ---------- 반주 (미리 예약하는 박자 스케줄러) ---------- */
    const ACC_SONGS = ["twinkle", "bears", "airplane", "schoolbell", "butterfly"];
    let acc = null,
      accT = 0;
    const CH = { C: ["C3", ["C4", "E4", "G4"]], F: ["F2", ["F3", "A3", "C4"]], G: ["G2", ["G3", "B3", "D4"]] };
    function chordOf(n) {
      if (!n || n === "R") return "C";
      const pc = A.midiOf(n) % 12;
      return [11, 2].includes(pc) ? "G" : [5, 9].includes(pc) ? "F" : "C";
    }
    function startAcc() {
      const c = A.ctx();
      if (!c) return;
      const t = c.currentTime + 0.12;
      acc = { bpm: tempo, beatT: t, beat: 0, melT: t, songI: 0, noteI: 0, mel: [], times: [] };
      onBeat = 0;
      accHits = 0;
      renderGoal();
      bAcc.classList.add("on");
      bAcc.innerHTML = KP.ui("stop", "⏹️") + " 반주 끄기";
      accT = ctx.every(40, tick);
      tick();
    }
    function stopAcc() {
      if (accT) ctx.cancel(accT);
      accT = 0;
      acc = null;
      bAcc.classList.remove("on");
      bAcc.innerHTML = KP.ui("song", "🎵") + " 반주 켜기";
      lightEls.forEach((l) => l.classList.remove("on"));
      padEls.forEach((el) => el.classList.remove("beat", "goal"));
      goalEl.classList.remove("on");
      geo = null;
      ctx.hint(null);
    }
    /* ---------- 박자 놀이 단계 ---------- */
    const BEAT = {
      win: [0.2, 0.15, 0.11],
      goal: [8, 12, 24],
    };
    const lvI = () => Math.max(0, Math.min(2, (ctx.level || 1) - 1));
    /** 이 박(0~3)에 칠 패드: 1단계 큰북(0)만, 2단계 큰북·작은북(1) 번갈아, 3단계 아무거나(-1) */
    const padFor = (p) => (lvI() === 0 ? 0 : lvI() === 1 ? (p % 2 === 0 ? 0 : 1) : -1);
    function renderGoal() {
      const n = BEAT.goal[lvI()];
      goalEl.innerHTML = "";
      for (let k = 0; k < n; k++) goalEl.appendChild(U.el("i", k < onBeat ? "ok" : ""));
      goalEl.appendChild(U.el("b", "", KP.E("🏆")));
      goalEl.classList.toggle("many", n > 12);
      goalEl.classList.add("on");
      geo = null;
      padEls.forEach((el, i) => el.classList.toggle("goal", lvI() === 0 ? i === 0 : lvI() === 1 ? i < 2 : false));
      beatHint();
    }
    /** 1·2단계: 오래 안 치면 칠 북을 가리킴 (정답 패드라 그 판은 열쇠 별 없음). 칠 때마다 지워지므로 다시 검 */
    function beatHint() {
      if (acc && lvI() < 2) ctx.hint(() => padEls[0], "노래에 맞춰 눌러 봐요!", { answer: true });
      else ctx.hint(null);
    }
    function goalHelp() {
      const L = lvI();
      ctx.say(L === 0 ? "반짝이는 큰북을 쿵! 쿵! 쳐요 🥁" : L === 1 ? "반짝이는 북을 쳐요! 큰북 쿵, 작은북 짝!" : "박자에 맞춰 아무 악기나 쳐요!", "반주에 맞춰 쿵짝쿵짝 쳐 봐요!");
    }
    function tick() {
      if (!acc) return;
      const c = A.ctx(),
        now = c.currentTime,
        ahead = now + 0.2,
        spb = 60 / acc.bpm;
      // 축하 동안은 반주를 쉼(축하 징글과 겹치지 않게) → 끝나면 쉰 만큼 박자 단위로 밀어서 이어 감
      if (KP.celebrating) {
        acc.paused = true;
        return;
      }
      if (acc.paused) {
        acc.paused = false;
        const lag = now + 0.12 - Math.min(acc.beatT, acc.melT);
        if (lag > 0) {
          const sh = Math.ceil(lag / spb) * spb;
          acc.beatT += sh;
          acc.melT += sh;
          acc.mel.forEach((m) => (m[0] += sh));
          acc.times = [];
        }
      }
      // 멜로디 (오르골)
      while (acc.melT < ahead) {
        const song = A.SONGS[ACC_SONGS[acc.songI % ACC_SONGS.length]].notes;
        if (acc.noteI >= song.length) {
          acc.songI++;
          acc.noteI = 0;
          acc.melT += spb * 2;
          continue;
        }
        const [n, b] = song[acc.noteI++];
        if (n !== "R") A.note(A.hz(n) * 2, { inst: "bell", dur: Math.max(0.3, b * spb * 1.3), vol: 0.09, when: acc.melT - now });
        acc.mel.push([acc.melT, n]);
        acc.melT += b * spb;
      }
      // 박자 · 화음 · 베이스
      while (acc.beatT < ahead) {
        const w = acc.beatT - now,
          pos = acc.beat % 4;
        let cur = null;
        for (const m of acc.mel) if (m[0] <= acc.beatT + 0.01) cur = m[1];
        const ch = CH[chordOf(cur)];
        A.noise({ dur: 0.04, vol: 0.03, hp: 8000, when: w });
        if (pos === 0 || pos === 2) {
          A.kick({ vol: 0.22, when: w });
          A.note(ch[0], { inst: "bass", dur: spb * 1.5, vol: 0.16, when: w });
          ch[1].forEach((n) => A.note(n, { inst: "pad", dur: spb * 1.8, vol: 0.03, when: w }));
        } else A.noise({ dur: 0.07, vol: 0.04, bp: 1600, q: 0.8, when: w });
        acc.times.push({ t: acc.beatT, p: pos });
        const p = pos,
          want = padFor(pos);
        if (want >= 0) {
          // 칠 북은 반 박 앞부터 박자 조금 뒤까지 반짝 (보고 치면 딱 맞게)
          const el = padEls[want],
            me = acc;
          ctx.after(Math.max(0, (w - spb * 0.5) * 1000), () => acc === me && !KP.celebrating && el.classList.add("beat"));
          ctx.after(Math.max(0, (w + Math.min(0.18, spb * 0.3)) * 1000), () => el.classList.remove("beat"));
        }
        ctx.after(Math.max(0, w * 1000), () => {
          lightEls.forEach((l, i) => l.classList.toggle("on", i === p));
          crowd.beat(p);
        });
        acc.beat++;
        acc.beatT += spb;
      }
      if (acc.mel.length > 64) acc.mel.splice(0, acc.mel.length - 64);
      if (acc.times.length > 16) acc.times.splice(0, acc.times.length - 16);
    }
    /** 반주 박자에 맞았는지(단계별 칠 북·판정 창) — 진행 점이 다 차면 축하(축하했으면 true) */
    function checkBeat(pi) {
      if (!acc) return false;
      accHits++;
      const now = A.ctx().currentTime,
        L = lvI(),
        goal = BEAT.goal[L];
      const near = acc.times.find((x) => !x.used && Math.abs(x.t - now) < BEAT.win[L]);
      if (!near) return false;
      const want = padFor(near.p);
      if (want >= 0 && pi !== want) return false; // 다른 악기는 소리만 (틀림 없음)
      near.used = true; // 한 박에 한 번만
      onBeat++;
      const d = goalEl.children[onBeat - 1];
      if (d) {
        d.classList.add("ok");
        U.replay(d, "pop");
      }
      if (onBeat >= goal) {
        // 마구 두드려도 몇 번은 박자에 걸림 → 친 것의 절반 이상이 박자에 맞았을 때만 열쇠 별
        if (onBeat / Math.max(1, accHits) < 0.5) ctx.noStar ? ctx.noStar() : (ctx._fewChoice = true);
        onBeat = 0;
        accHits = 0;
        hits = 0; // 바로 뒤 '50번' 축하와 겹치지 않게
        padEls.forEach((el) => el.classList.remove("beat"));
        bravo();
        const was = ctx.level;
        ctx.win({ msg: "박자 박사!", say: "박자에 딱딱 맞아요!" }).then((ok) => {
          if (ok) crowd.swap();
          if (!ok || !acc) return;
          renderGoal(); // 단계가 바뀌었으면 진행 점·칠 북도 새로
          if (ctx.level !== was) goalHelp();
        });
        return true;
      }
      if (onBeat === Math.floor(goal / 2) && goal >= 12) {
        KP.voice.say(U.pick(["박자에 딱딱 맞아요!", "쿵짝쿵짝 잘한다!", "우와, 진짜 드러머 같아요!"]));
        A.sfx("sparkle");
      }
    }
    ctx.tap(bAcc, () => {
      if (acc) {
        stopAcc();
        A.sfx("slide");
        KP.voice.say("반주를 껐어요");
      } else {
        startAcc();
        goalHelp();
      }
    });
    ctx.stopAcc = stopAcc;
  },
  start(ctx) {
    if (KP.sampler) KP.sampler.load(["drums", "tamb", "shaker", "tri"]); // 기다리지 않음 — 그사이엔 합성음
    ctx.stopAcc();
    ctx.crowd.reset();
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.say("악기를 두드려 봐요! 반주를 켜면 노래에 맞춰 칠 수 있어요.");
    ctx.hint(() => ctx.body.querySelector(".dr-pad"), "악기를 두드려 봐요!");
  },
  stop(ctx) {
    ctx.stopAcc();
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
