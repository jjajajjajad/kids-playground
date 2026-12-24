/* 모양 끼우기 — 모양 조각을 끌어다 같은 모양 구멍에 쏙!
   1단계: 3개 / 2단계: 4개 / 3단계: 5개 (구멍 위치도 섞임)
   - 2·3단계는 세모·별·하트·달 구멍이 살짝 돌아가 있음(20~35도) → '모양은 같고 방향만 다름'. 넣으면 조각도 그 방향으로 쏙
   - 구멍은 조각보다 1개 많음(빈 구멍) → 마지막 조각도 생각해서 넣어야 함
   - 3단계에 같은 모양이 색만 달리 둘(🔴·🟣, 🟦·🟩) 나오면 구멍에 연한 본래 색을 보여 줌(실루엣만으로는 똑같아서) */
/* 모양은 직접 그린 그림(shape): 이모지 그림은 반짝이 별이 붙어 그림자(구멍)에 십자 무늬가 생기고, 세모만 크기가 달라 구멍을 넘쳤음
   조각을 집으면 모양 이름, 같은 조각을 두 번 틀리면 맞는 구멍이 반짝 */
"use strict";
KP.game({
  id: "sorter",
  icon: "🔺",
  name: "모양 끼우기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("sorter", `
      .srtBoard{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:6px 12px 14px}
      .srtBox{display:flex;gap:clamp(10px,2.4vw,26px);flex-wrap:wrap;justify-content:center;padding:clamp(14px,2.4vw,26px);border-radius:32px;background:linear-gradient(180deg,#ffcf7a,#f4a944);box-shadow:0 10px 0 #c97f22, inset 0 4px 0 rgba(255,255,255,.5)}
      .srtHole{width:clamp(84px,13vw,140px);height:clamp(84px,13vw,140px);border-radius:24px;background:rgba(120,60,0,.18);box-shadow:inset 0 6px 10px rgba(80,40,0,.35);display:flex;align-items:center;justify-content:center;font-size:clamp(60px,9.5vw,104px);position:relative}
      .srtHole .ghost{filter:brightness(0) opacity(.35)}
      /* 색 구멍(3단계): 흰 동그라미 위에 본래 색을 진하게 — 주황 상자 위에 반투명으로 겹치면 보라가 갈색·파랑이 회색처럼 보였음 */
      .srtBox.tint .srtHole::before{content:"";position:absolute;inset:9%;border-radius:50%;background:rgba(255,255,255,.88);box-shadow:inset 0 3px 6px rgba(80,40,0,.18)}
      .srtBox.tint .srtHole .ghost{filter:opacity(.8);position:relative}
      .srtBox.tint .srtHole.filled::before{display:none}
      .srtS{width:1em;height:1em;display:block}
      .srtHole.here{animation:srtHere .8s ease-in-out infinite}
      .srtHole.here.filled{animation:none}
      @keyframes srtHere{50%{transform:scale(1.08);box-shadow:inset 0 6px 10px rgba(80,40,0,.35),0 0 0 7px #fff}}
      .srtHole.filled .ghost{display:none}
      .srtTray{display:flex;gap:clamp(12px,2.6vw,30px);flex-wrap:wrap;justify-content:center;min-height:clamp(96px,14vw,150px);align-items:center}
      .srtPiece{font-size:clamp(60px,9.5vw,104px);line-height:1;padding:8px;filter:drop-shadow(0 6px 0 rgba(0,0,0,.15))}
      .srtHole .srtPiece{position:absolute;padding:0;filter:none;animation:popIn .3s}
      .srtHole .ghost{display:inline-block;transform:rotate(var(--rot,0deg))}
      /* 폰 가로처럼 낮은 화면: 빈 구멍까지 6개가 한 줄에 들어가게 */
      @media (max-height:520px) and (orientation:landscape){.srtHole{width:min(12vw,23vh);height:min(12vw,23vh);font-size:min(8.6vw,16vh)}.srtPiece{font-size:min(8.6vw,16vh)}.srtTray{min-height:0}}
    `);
    ctx.SHAPES = [
      ["🔴", "동그라미"], ["🟦", "네모"], ["🔺", "세모"], ["⭐", "별"], ["❤️", "하트"], ["🌙", "달"], ["🔶", "마름모"], ["🟩", "초록 네모"], ["🟣", "보라 동그라미"],
    ];
    // 모양 그림: [모양, 밝은 색, 진한 색, 테두리]
    const P = {
      circle: '<circle cx="50" cy="50" r="40"/>',
      square: '<rect x="12" y="12" width="76" height="76" rx="12"/>',
      tri: '<path d="M50 12 L90 84 H10 Z"/>',
      star: '<path d="M50 8 L62 37 L93 39 L69 59 L77 90 L50 73 L23 90 L31 59 L7 39 L38 37 Z"/>',
      heart: '<path d="M50 88 C10 62 6 40 12 28 C20 10 42 12 50 30 C58 12 80 10 88 28 C94 40 90 62 50 88Z"/>',
      moon: '<path d="M64 10 A41 41 0 1 0 90 66 A34 34 0 0 1 64 10Z"/>',
      dia: '<path d="M50 6 L90 50 L50 94 L10 50 Z"/>',
    };
    const DEF = { "🔴": ["circle", "#ff6b62", "#a31515"], "🟦": ["square", "#4d9bff", "#17479c"], "🔺": ["tri", "#ff8f3d", "#a34a08"], "⭐": ["star", "#ffd43b", "#a86b00"], "❤️": ["heart", "#ff5d8f", "#a01648"], "🌙": ["moon", "#ffe27a", "#a8790f"], "🔶": ["dia", "#35c9c0", "#0f6d68"], "🟩": ["square", "#4fc96a", "#1b6d31"], "🟣": ["circle", "#a56bff", "#4f229c"] };
    ctx.shape = (em) => {
      const [k, c, d] = DEF[em];
      return '<svg class="srtS" viewBox="0 0 100 100"><g fill="' + c + '" stroke="' + d + '" stroke-width="5" stroke-linejoin="round">' + P[k] + "</g></svg>";
    };
    // 같은 모양 계열 (색만 다름)
    ctx.FAMILY = { "🟣": "🔴", "🟩": "🟦" };
    ctx.boardEl = U.el("div", "srtBoard");
    ctx.box = U.el("div", "srtBox");
    ctx.tray = U.el("div", "srtTray");
    ctx.boardEl.append(ctx.box, ctx.tray);
    ctx.body.appendChild(ctx.boardEl);
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastLine = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = [3, 4, 5][lv - 1];
    // 같은 계열(네모 두 개 등)은 3단계에서만 같이 나오게
    const pool = lv < 3 ? ctx.SHAPES.slice(0, 7) : ctx.SHAPES;
    const pick = U.sample(pool, n);
    // 같은 모양이 색만 달리 두 개 있으면(🔴·🟣, 🟦·🟩) 검은 실루엣으로는 구별이 안 됨 → 이 판은 구멍에 본래 색을 연하게
    const fam = (em) => ctx.FAMILY[em] || em;
    const famCount = {};
    pick.forEach(([em]) => (famCount[fam(em)] = (famCount[fam(em)] || 0) + 1));
    const tint = Object.values(famCount).some((c) => c > 1);
    // 빈 구멍 1개(맞는 조각 없음) — 마지막 조각이 저절로 맞는 '소거'를 막음. 실루엣이 같은 계열은 빼고
    const decoyPool = pool.filter(([em]) => !pick.some(([e]) => e === em) && (tint || !famCount[fam(em)]));
    const decoy = decoyPool.length ? U.pick(decoyPool) : null;
    // 안내: 첫 판은 자세히, 그다음은 짧은 말을 돌아가며 (늘 같은 한 문장이면 금방 질림)
    const lines = ["모양 조각을 끌어서 같은 모양 구멍에 쏙 넣어 봐요!", "모양을 끌어서 같은 구멍에 넣어요!", "모양을 찾아요!"];
    let line = ctx.round === 0 ? lines[0] : U.pick(lines.filter((l) => l !== ctx.lastLine));
    ctx.lastLine = line;
    if (tint) line = "모양도 색도 잘 봐요! " + line;
    ctx.say(line);
    ctx.box.innerHTML = "";
    ctx.tray.innerHTML = "";
    ctx.box.classList.toggle("tint", tint);
    const holes = U.shuffle(decoy ? [...pick, decoy] : [...pick]).map(([em]) => {
      const h = U.el("div", "srtHole", '<span class="ghost">' + ctx.shape(em) + "</span>");
      h.dataset.k = em;
      // 방향 바꾼 구멍 (2·3단계, 판마다 0~2개)
      if (lv >= 2 && "🔺⭐❤️🌙".includes(em) && Math.random() < 0.6) {
        const r = (U.pick([-1, 1]) * (20 + U.rand(16))).toFixed(0) + "deg";
        h.style.setProperty("--rot", r);
        h.dataset.rot = r;
      }
      ctx.box.appendChild(h);
      return h;
    });
    let left = n,
      talk = null,
      pickAt = 0; // 막 집으며 이름을 말했으면 넣을 때 또 말해 자르지 않게
    const pieces = U.shuffle([...pick]).map(([em, name], i) => {
      const p = U.el("div", "srtPiece item", ctx.shape(em));
      p.style.setProperty("--i", i);
      p.dataset.k = em;
      ctx.tray.appendChild(p);
      const d = KP.drag(p, {
        targets: () => holes.filter((h) => !h.classList.contains("filled")),
        accept: (t) => t.dataset.k === em,
        onPick: () => {
          pickAt = performance.now();
          talk = KP.voice.say(name + "!");
        },
        onReject: (t) => {
          ctx.miss(t, "이 모양이 아니에요. 다른 구멍을 찾아봐요!");
          p._miss = (p._miss || 0) + 1;
          if (p._miss >= 2) holes.find((h) => h.dataset.k === em).classList.add("here");
        },
        onDrop: (t) => {
          if (!t) return;
          d.lock();
          p.style.transform = t.dataset.rot ? "rotate(" + t.dataset.rot + ")" : "";
          t.appendChild(p);
          t.classList.add("filled");
          A.sfx("snap");
          // 하나 끼울 때마다 도-레-미 계단 소리
          A.note(A.SCALE[Math.min(A.SCALE.length - 1, n - left)], { inst: "marimba", dur: 0.3, vol: 0.24 });
          U.replay(t, "pop");
          if (performance.now() - pickAt > 1800) talk = KP.voice.say(name + "!");
          left--;
          if (left === 0) {
            U.replay(ctx.box, "jump");
            done();
          } else hint();
        },
      });
      return p;
    });
    // 두 번째 힌트부터는 손가락이 맞는 구멍까지 움직여 보여 줌(KP.drag 공용 기능)
    const hint = () => {
      const p = pieces.find((x) => !x.parentElement.classList.contains("srtHole"));
      ctx.hint(() => p, "모양을 끌어서 같은 구멍에 넣어요!");
    };
    hint();
    const done = async () => {
      const ses = ctx._session;
      ctx.hint(null);
      await Promise.race([talk, ctx.wait(2500)]);
      if (!ctx._active || ses !== ctx._session) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 모양 박사!" : U.pick(["다 끼웠다!", "딱 맞아요!", "잘했어요!"]) });
      if (ok) this.next(ctx);
    };
  },
});
