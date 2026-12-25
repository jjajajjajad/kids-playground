/* 모양 끼우기 — 모양 조각을 끌어다 같은 모양 구멍에 쏙!
   1단계: 3개 / 2단계: 4개 / 3단계: 5개 (구멍 위치도 섞임)
   - 2·3단계는 세모·별·하트·달 구멍이 살짝 돌아가 있음(20~35도) → '모양은 같고 방향만 다름'. 넣으면 조각도 그 방향으로 쏙
   - 구멍은 조각보다 1개 많음(빈 구멍) → 마지막 조각도 생각해서 넣어야 함
   - 3단계에 같은 모양이 색만 달리 둘(🔴·🟣, 🟦·🟩) 나오면 구멍에 연한 본래 색을 보여 줌(실루엣만으로는 똑같아서) */
/* 화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 나무 판. 구멍은 SVG 로 판 홈(왼쪽 위 벽이 그늘), 조각은 미리 구운 점토(assets/sorter).
   테두리는 구멍과 조각이 같은 길(P)에서 나옴 — 조각 그림을 바꾸면 tools/out/newgames4/b2-shapes/bake-sorter.py 의 P 도 같이.
   끼우면 조각이 눈을 뜨고, 다 끼우면 차례로 폴짝(첫 판과 3판에 한 번은 코끼리까지 — 누르면 건너뜀)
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
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("sorter", `
      .srtBoard{--h:clamp(84px,min(12.6vw,23vh),176px);flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:calc(var(--hz) + 6px) 10px 10px}
      /* 나무 판: 결은 탁자 그림, 둘레는 구운 틀(9칸 나누기) */
      .srtBox{position:relative;isolation:isolate;display:flex;gap:clamp(2px,.8vw,12px);flex-wrap:wrap;justify-content:center;padding:clamp(20px,2.8vw,34px) clamp(20px,3vw,40px) clamp(24px,3.2vw,40px)}
      .srtBox::before{content:"";position:absolute;z-index:-1;inset:8px 8px 14px;border-radius:30px;background:linear-gradient(rgba(255,214,150,.5),rgba(255,206,140,.38)),url(assets/play-clay/table/wood-count.webp) 40% 60%/cover;box-shadow:12px 20px 22px rgba(60,35,15,.38),inset 6px 8px 9px rgba(80,40,10,.4)}
      .srtBox::after{content:"";position:absolute;z-index:-1;inset:0;border:1px solid transparent;border-image:url(assets/sorter/frame.webp) 72/clamp(34px,4.6vw,54px) stretch;pointer-events:none}
      .srtHole{width:var(--h);height:var(--h);font-size:calc(var(--h) * .88);display:flex;align-items:center;justify-content:center;position:relative;border-radius:24px}
      .srtS{width:1em;height:1em;display:block;overflow:visible}
      .srtHole.here::after{content:"";position:absolute;inset:0;border-radius:26px;border:7px solid #fff;animation:srtHere .8s ease-in-out infinite}
      .srtHole.here.filled::after{display:none}
      @keyframes srtHere{0%,100%{opacity:.15;transform:scale(.94)}50%{opacity:1;transform:scale(1.03)}}
      .srtTray{display:flex;gap:clamp(8px,2.6vw,34px);flex-wrap:wrap;justify-content:center;min-height:calc(var(--h) * 1.05);align-items:center}
      .srtPiece{font-size:calc(var(--h) * .88);line-height:1;padding:4px}
      .srtIn{display:block;position:relative;width:1em;height:1em}
      .srtIn>*{position:absolute;inset:0;width:100%;height:100%}
      .srtIn .srtS{transition:transform .12s}
      .srtPiece.dragging{filter:none}
      .srtPiece.dragging .srtSh:first-child{transform:translate(7%,11%)}
      .srtPiece.dragging .srtIn{animation:srtGrab .16s}
      @keyframes srtGrab{45%{transform:scale(1.1,.86)}}
      .srtFace{opacity:0}
      .srtFace .eye{transform-box:fill-box;transform-origin:50% 50%;animation:srtBlink 3.7s infinite}
      @keyframes srtBlink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
      /* 끼운 조각: 두께(옆면)는 홈 속에 잠기고, 홈보다 조금 작아 그늘진 틈이 보임 */
      .srtHole .srtPiece{position:absolute;padding:0}
      .srtHole .srtPiece .srtSh{display:none}
      .srtHole .srtPiece .srtIn{transform:scale(.93);animation:srtPut .34s ease-out}
      @keyframes srtPut{0%{transform:scale(1.14)}45%{transform:scale(.86)}72%{transform:scale(.96,.9)}100%{transform:scale(.93)}}
      .srtHole .srtFace{opacity:1;transition:opacity .15s .25s}
      .srtHole .srtPiece.hop .srtIn{animation:srtHop .5s ease-out}
      @keyframes srtHop{0%{transform:scale(.93)}18%{transform:scale(1.02,.82)}50%{transform:translateY(-34%) scale(1,1.1)}80%{transform:scale(1.02,.86)}100%{transform:scale(.93)}}
      .srtHole .srtPiece.spin .srtIn{animation:srtSpin 1s ease-in-out}
      @keyframes srtSpin{0%{transform:scale(.93)}15%{transform:scale(1.04,.8)}50%{transform:translateY(-52%) rotate(190deg) scale(1.05)}82%{transform:rotate(360deg) scale(1.04,.84)}100%{transform:rotate(360deg) scale(.93)}}
      @media (max-aspect-ratio:1/1){.srtBoard{--h:clamp(84px,min(25vw,14.5vh),176px)}.srtBox{padding:22px 14px 28px;max-width:min(100%,calc(var(--h) * 3 + 70px))}}
      /* 폰 가로처럼 낮은 화면: 빈 구멍까지 6개가 한 줄에 들어가게 */
      @media (max-height:520px) and (orientation:landscape){.srtBoard{--h:min(12.4vw,23vh);padding-bottom:4px}.srtBox{padding:12px 24px 18px}}
      @media (prefers-reduced-motion:reduce){.srtFace .eye{animation:none}}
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
    // [모양, 그림 파일, 색, 옆면·얼굴 색, 얼굴 자리 x, y] — 얼굴은 끼운 뒤에만 보임(고를 때는 모양만)
    const DEF = { "🔴": ["circle", "red", "#f0584e", "#a8332c", 50, 48], "🟦": ["square", "blue", "#4590ee", "#2459a3", 50, 48], "🔺": ["tri", "tri", "#f7862f", "#b0540f", 50, 60], "⭐": ["star", "star", "#fbc92e", "#b67f08", 50, 51], "❤️": ["heart", "heart", "#f4568a", "#ac2a58", 50, 42], "🌙": ["moon", "moon", "#fbe08a", "#b8923a", 32, 54], "🔶": ["dia", "dia", "#2fbdb4", "#157770", 50, 49], "🟩": ["square", "green", "#47b95f", "#22793a", 50, 48], "🟣": ["circle", "purple", "#9a62ee", "#5e31a8", 50, 48] };
    const svg = (cls, inner) => '<svg class="srtS ' + cls + '" viewBox="0 0 100 100">' + inner + "</svg>";
    const g = (em, col, dx, dy, rot, more) => '<g transform="translate(' + dx + " " + dy + ") rotate(" + (rot || 0) + ' 50 50)" fill="' + col + '" stroke="' + col + '" stroke-width="5" stroke-linejoin="round" ' + (more || "") + ">" + P[DEF[em][0]] + "</g>";
    // 조각: 그림자 → 옆면(두께) → 구운 점토 윗면 → 얼굴
    ctx.shape = (em) => {
      const [, file, , dark, x, y] = DEF[em];
      const eye = (dx) => '<g class="eye"><circle cx="' + (x + dx) + '" cy="' + y + '" r="4.6" fill="#3a2418"/><circle cx="' + (x + dx - 1.4) + '" cy="' + (y - 1.6) + '" r="1.5" fill="#fff"/></g>';
      return (
        '<span class="srtIn">' +
        svg("srtSh", g(em, "rgba(60,35,15,.16)", 7, 11) + g(em, "rgba(60,35,15,.24)", 5, 8)) +
        svg("srtSh srtSide", g(em, dark, 0, 5) + g(em, dark, 0, 2.5)) +
        '<img alt="" draggable="false" src="assets/sorter/' + file + '.webp">' +
        svg("srtFace", eye(-9) + eye(9) + '<path d="M' + (x - 5) + " " + (y + 6) + "q5 5.5 10 0" + '" fill="none" stroke="#3a2418" stroke-width="2.4" stroke-linecap="round"/><g fill="#ff8f8f" opacity=".55"><circle cx="' + (x - 15) + '" cy="' + (y + 6) + '" r="3.4"/><circle cx="' + (x + 15) + '" cy="' + (y + 6) + '" r="3.4"/></g>') +
        "</span>"
      );
    };
    // 구멍: 아래 오른쪽 입술(밝게) → 벽(짙게) → 바닥(오른쪽 아래로 밀려 보임). 돌린 구멍도 빛 방향은 그대로
    let uid = 0;
    ctx.hole = (em, rot, tint) => {
      const id = "srtc" + ++uid,
        c = DEF[em];
      // 색 구멍(같은 모양이 색만 달리 둘인 판): 본래 색을 나무색 쪽으로 가라앉힘 — 밝게만 하면 이미 끼운 조각처럼 보임
      const mix = (h, k, t) => "#" + [1, 3, 5].map((i, n) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + t[n] * k).toString(16).padStart(2, "0")).join("");
      const [wall, mid, floor] = tint ? [mix(c[3], 0.45, [60, 30, 12]), mix(c[2], 0.5, [90, 50, 22]), mix(c[2], 0.36, [128, 80, 42])] : ["#4a2710", "#6d3f1c", "#80502a"];
      return svg(
        "ghost",
        '<clipPath id="' + id + '">' + P[c[0]].replace("/>", ' transform="rotate(' + (rot || 0) + ' 50 50)"/>') + "</clipPath>" +
          g(em, "rgba(255,236,200,.75)", 1.6, 2.4, rot) + g(em, "rgba(90,45,10,.35)", -1, -1.4, rot) + g(em, wall, 0, 0, rot) +
          '<g clip-path="url(#' + id + ')">' + g(em, mid, 4, 6.5, rot) + g(em, floor, 6.5, 10, rot) + "</g>"
      );
    };
    // 그림을 미리 풀어 둠(처음 집을 때 멈칫하지 않게)
    Object.values(DEF).forEach((d) => {
      const im = new Image();
      im.src = "assets/sorter/" + d[1] + ".webp";
      im.decode && im.decode().catch(() => {});
    });
    // 같은 모양 계열 (색만 다름)
    ctx.FAMILY = { "🟣": "🔴", "🟩": "🟦" };
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "elephant" });
    ctx.boardEl = U.el("div", "srtBoard");
    ctx.box = U.el("div", "srtBox");
    ctx.tray = U.el("div", "srtTray");
    ctx.boardEl.append(ctx.box, ctx.tray);
    ctx.body.appendChild(ctx.boardEl);
    ctx.round = 0;
    // 빈 곳·구멍을 콕 눌러도 반응: 구멍이 통통, 기다리는 조각들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.boardEl, {
      skip: ".srtPiece",
      grab: ".srtPiece",
      step: 70,
      bump: (e) => {
        const h = e.target.closest(".srtHole");
        if (h && !h.classList.contains("filled")) U.replay(h, "bump");
      },
      hop: () => [...ctx.tray.querySelectorAll(".srtPiece")],
      ok: (p) => p.parentElement === ctx.tray,
    });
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
    ctx.tb.pose("wait");
    const holes = U.shuffle(decoy ? [...pick, decoy] : [...pick]).map(([em]) => {
      const h = U.el("div", "srtHole");
      h.dataset.k = em;
      let r = 0;
      // 방향 바꾼 구멍 (2·3단계, 판마다 0~2개)
      if (lv >= 2 && "🔺⭐❤️🌙".includes(em) && Math.random() < 0.6) {
        r = U.pick([-1, 1]) * (20 + U.rand(16));
        h.dataset.rot = r + "deg";
      }
      h.innerHTML = ctx.hole(em, r, tint);
      ctx.box.appendChild(h);
      return h;
    });
    let left = n,
      talk = null,
      nameEnd = 0, // 조각 이름 말이 끝날 즈음
      lastName = "",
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
          // 앞 조각 이름("네모!")이 아직 들리는 중에 다음 조각을 집으면 끝이 잘렸음 → 이름끼리는 앞 이름 뒤에 이어 말함(안내·틀림 말은 바로 끊고 이름부터)
          // nameEnd: 이름 말이 끝날 즈음(어림). 같은 조각을 콕콕 다시 집으면 또 말하지 않고, 밀린 이름은 하나까지만(연타해도 말이 쌓이지 않게)
          const now = performance.now(),
            after = now < nameEnd + 500;
          pickAt = now;
          if (after && (lastName === name || nameEnd - now > 1500)) return;
          lastName = name;
          nameEnd = Math.max(now, nameEnd) + 1300;
          talk = KP.voice.say(name + "!", after ? { queue: true } : {});
        },
        onReject: (t) => {
          nameEnd = 0;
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
          A.noise({ dur: 0.09, vol: 0.12, lp: 420 }); // 나무 홈에 '쏙'
          ctx.tb.hop();
          if (performance.now() - pickAt > 1800) {
            nameEnd = performance.now() + 1300;
            lastName = name;
            talk = KP.voice.say(name + "!");
          }
          left--;
          if (left === 0) {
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
      const long = ctx.tb.long(ctx.round + 1);
      await Promise.all([Promise.race([talk, ctx.wait(2500)]), this.cheer(ctx, holes, long)]);
      if (!ctx._active || ses !== ctx._session) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 모양 박사!" : U.pick(["다 끼웠다!", "딱 맞아요!", "잘했어요!"]) });
      if (ok) this.next(ctx);
    };
  },  /** 다 끼운 뒤: 조각들이 도레미로 폴짝. 긴 판은 이어서 다 같이 한 바퀴 돌고 코끼리도 만세 (누르면 건너뜀) */
  cheer(ctx, holes, long) {
    const U = KP.u,
      A = KP.audio,
      Sc = ctx.tb.scene();
    const ps = holes.map((h) => h.querySelector(".srtPiece")).filter(Boolean);
    ps.forEach((p, k) =>
      Sc.at(180 + k * 80, () => {
        U.replay(p, "hop");
        A.note(A.SCALE[Math.min(k * 2, A.SCALE.length - 1)], { inst: "marimba", dur: 0.25, vol: 0.2 });
      })
    );
    const t0 = 180 + ps.length * 80;
    Sc.at(200, () => (ctx.tb.pose(long ? "open" : "yum"), ctx.tb.hop()));
    if (!long) return Sc.wait(Math.max(600, t0 + 250));
    Sc.at(t0 + 420, () => {
      ps.forEach((p) => (p.classList.remove("hop"), U.replay(p, "spin")));
      ctx.tb.pose("wow");
      A.sfx("boing");
    });
    Sc.at(t0 + 1250, () => {
      ctx.tb.pose("yum");
      ctx.tb.hop();
      A.sfx("snap");
    });
    return Sc.wait(t0 + 1600);
  },
});
