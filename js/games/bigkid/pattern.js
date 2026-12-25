/* 규칙 찾기 — 줄의 다음에 올 것을 끌어서 빈칸에 쏙!
   1단계: AB AB (보기 3개 — 세 번째 보기는 같은 묶음의 확실히 다른 그림. 예전엔 닮은 것(🐶→🐕, 🟡→🟨)이라
          규칙을 알아도 틀렸음 → 닮은 보기는 3단계로 옮김)
   2단계: AAB · ABC (보기 3개)
   3단계: ABB · AABB · 두 가지 속성(모양은 번갈아, 색은 두 개씩) (보기 3~4개)
   - 안내가 끝나면 줄을 차례로 통통 튀며 이름을 불러 줌("사과! 바나나! 사과! 바나나!") → 빈칸 흔들
   - 틀리면 배우기: 고른 보기는 흐려지고, 같은 그림끼리 같은 색 칸이 되며 이름을 다시 불러 줌. 두 번 틀리면 맞는 보기가 통통
   - 보기를 두 번 콕 누르면 끌지 않아도 빈칸으로 들어감. 빈칸 판정도 넓게(60px)
   - 맞으면 줄 전체가 순서대로 튀며 리듬 소리
   - 힌트: 첫 번째는 줄을 다시 들려주고 빈칸을 흔들기만, 두 번째부터 정답 보기를 가리킴 */
"use strict";
KP.game({
  id: "pattern",
  icon: "🔁",
  name: "규칙 찾기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  art: "clay", // 한 판의 그림은 KP.clayCls 로 한 화풍 — 색 동그라미·네모·하트 규칙과 점토 그림이 없는 물건이 섞인 판은 모두 옛 그림
  setup(ctx) {
    const U = KP.u;
    KP.css("pattern", `
      .ptWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 12px 14px;gap:10px}
      .ptRow{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--pg,10px);padding:clamp(12px,2vw,20px);border-radius:30px;background:rgba(255,255,255,.75);box-shadow:var(--shadow);max-width:100%}
      .ptCell{width:var(--cs,96px);height:var(--cs,96px);border-radius:24%;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.12);display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs,96px)*.72);line-height:1;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*45ms)}
      .ptCell.slot{background:rgba(255,255,255,.5);border:4px dashed #f29a00;box-shadow:none;position:relative}
      .ptCell.slot .q{font-size:.6em;opacity:.55;animation:ptQ 1.4s ease-in-out infinite}
      .ptCell.slot.filled{border-style:solid;background:#fff6d6}
      .ptCell.slot.filled .q{display:none}
      @keyframes ptQ{50%{transform:scale(1.18) rotate(8deg)}}
      .ptCell.beat{animation:ptBeat .32s}
      /* 틀린 뒤: 같은 그림끼리 같은 색 칸 → 되풀이가 눈에 보이게 */
      .ptRow.tint .ptCell:not(.slot)[data-sym="0"]{background:#ffe08a}
      .ptRow.tint .ptCell:not(.slot)[data-sym="1"]{background:#a9dcff}
      .ptRow.tint .ptCell:not(.slot)[data-sym="2"]{background:#ffc4d8}
      .ptRow.tint .ptCell:not(.slot)[data-sym="3"]{background:#c4efb4}
      .ptOpt.off{opacity:.35;pointer-events:none;filter:grayscale(.6)}
      .ptOpt.here{animation:ptHere .8s ease-in-out infinite;box-shadow:0 0 0 6px var(--sun),0 8px 0 rgba(47,58,102,.14)}
      .ptOpt.here.dragging,.ptCell .ptOpt.here{animation:none;box-shadow:none}
      @keyframes ptHere{50%{transform:translateY(-8%) scale(1.06)}}
      @keyframes ptBeat{40%{transform:translateY(-18%) scale(1.12)}}
      .ptOpts{display:flex;gap:clamp(14px,3vw,34px);justify-content:center;flex-wrap:wrap}
      .ptOpt{width:clamp(92px,13vw,136px);height:clamp(92px,13vw,136px);border-radius:28px;background:#fff;box-shadow:0 8px 0 rgba(47,58,102,.14);display:flex;align-items:center;justify-content:center;font-size:clamp(64px,9.4vw,100px);line-height:1;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*70ms + .2s)}
      @media (orientation:landscape) and (max-height:500px){.ptOpt{width:clamp(72px,21vh,136px);height:clamp(72px,21vh,136px);font-size:clamp(50px,15vh,100px)}.ptWrap{gap:6px;padding-bottom:8px}}
      .ptCell.slot .ptOpt{position:absolute;inset:-4px;width:auto;height:auto;font-size:inherit;box-shadow:none;background:transparent;animation:popIn .3s}
      /* 하늘 묶음(☁️ 구름이 흰 칸에서 안 보였음): 칸·보기를 연한 하늘색으로 */
      .ptSky .ptCell:not(.slot),.ptSky .ptOpt{background:#dcefff}
      /* 점토 탁자(공용 clay-table): 벽·탁자·탁자 뒤 곰. 줄은 나무 쟁반, 칸은 쟁반에 팬 자리, 보기는 탁자에 놓인 도톰한 조각 (칸 색·크기 규칙은 그대로) */
      .tbOn .ptWrap{padding-top:calc(var(--hz) + 8px)}
      .tbOn .ptRow{position:relative;background:linear-gradient(160deg,#e9b877,#d39a57 55%,#c88d4c);box-shadow:inset 3px 4px 3px rgba(255,236,200,.75),inset -3px -5px 4px rgba(120,70,25,.35),0 7px 0 #a8722f,7px 15px 14px rgba(60,35,15,.3)}
      .tbOn .ptCell{box-shadow:inset 3px 4px 5px rgba(120,75,30,.38),inset -2px -2px 2px rgba(255,255,255,.9)}
      .tbOn .ptCell:not(.slot){background:#fffaf0}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="0"]{background:#ffe08a}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="1"]{background:#a9dcff}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="2"]{background:#ffc4d8}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="3"]{background:#c4efb4}
      .tbOn .ptSky .ptCell:not(.slot),.tbOn .ptSky .ptOpt{background-color:#dcefff}
      .tbOn .ptCell.slot{background:rgba(255,250,235,.55);border-color:#e98a00}
      .tbOn .ptCell.slot.filled{background:#fff6d6}
      .tbOn .ptOpt{background:#fffaf0;box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.22),0 7px 0 #d9c7a6,6px 15px 12px rgba(60,35,15,.34)}
      .tbOn .ptOpt.dragging{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.22),0 7px 0 #d9c7a6,12px 26px 18px rgba(60,35,15,.22)}
      .tbOn .ptOpt.here{box-shadow:0 0 0 6px var(--sun),0 7px 0 #d9c7a6,6px 15px 12px rgba(60,35,15,.34)}
      .tbOn .ptCell .ptOpt,.tbOn .ptCell .ptOpt.here{box-shadow:none;background:transparent}
      @media (orientation:landscape) and (max-height:500px){.tbOn .ptWrap{padding-top:calc(var(--hz) + 2px);gap:4px}.tbOn .ptRow{padding:8px 12px}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "bear" });
    ctx.wrap = U.el("div", "ptWrap");
    ctx.row = U.el("div", "ptRow");
    ctx.opts = U.el("div", "ptOpts");
    ctx.wrap.append(ctx.row, ctx.opts);
    ctx.body.appendChild(ctx.wrap);
    // 빈 곳·빈칸을 콕 눌러도 반응: 빈칸(?)이 통통, 고를 조각들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".ptOpt,.ptCell:not(.slot)",
      grab: ".ptOpt",
      step: 70,
      bump: () => {
        const sl = ctx.row.querySelector(".ptCell.slot");
        if (sl && !sl.querySelector(".ptOpt")) U.replay(sl, "bump");
      },
      hop: () => [...ctx.opts.querySelectorAll(".ptOpt:not(.off)")],
      ok: (p) => p.parentElement === ctx.opts && !p.classList.contains("off"),
    });

    ctx.SETS = [
      [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"]],
      [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐸", "개구리"]],
      [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚀", "로켓"], ["🚲", "자전거"]],
      [["☀️", "해님"], ["🌙", "달님"], ["⭐", "별"], ["☁️", "구름"], ["🌈", "무지개"]],
      [["🔴", "빨강"], ["🔵", "파랑"], ["🟡", "노랑"], ["🟢", "초록"], ["🟣", "보라"]],
      [["🍪", "쿠키"], ["🍦", "아이스크림"], ["🍩", "도넛"], ["🍕", "피자"], ["🍞", "빵"]],
      [["🐳", "고래"], ["🐙", "문어"], ["🦀", "꽃게"], ["🐢", "거북이"], ["🐧", "펭귄"]],
      [["⚽", "공"], ["🎈", "풍선"], ["🎁", "선물"], ["🥁", "북"], ["🧩", "퍼즐"]],
    ];
    // 두 가지 속성: 모양 × 색
    ctx.SHAPE2 = {
      circle: { name: "동그라미", r: "🔴", b: "🔵", y: "🟡", g: "🟢" },
      square: { name: "네모", r: "🟥", b: "🟦", y: "🟨", g: "🟩" },
      heart: { name: "하트", r: "❤️", b: "💙", y: "💛", g: "💚" },
    };
    ctx.COLORN = { r: "빨간", b: "파란", y: "노란", g: "초록" };
    // 3단계 닮은 보기 (그림이 비슷한 것) — 이름이 같은 것은 그림만, 다른 것(판다·체리·구급차·주황 — 멜론은 음성이 없어 수박은 뺌)은 [그림, 이름]
    // (예전엔 모두 원래 이름으로 불러 🟠 를 "빨강", 🐼 를 "곰" 이라고 말했음)
    ctx.LOOK = { "🍎": "🍏", "🍓": ["🍒", "체리"], "🐶": "🐕", "🐱": "🐈", "🐰": "🐇", "🐻": ["🐼", "판다"], "🚗": "🚙", "🚌": "🚎", "🚒": ["🚑", "구급차"], "☀️": "🌞", "🌙": "🌛", "⭐": "🌟", "🔴": ["🟠", "주황"], "🔵": "🟦", "🟡": "🟨", "🟢": "🟩", "🟣": "🟪" };
    ctx.NOTES = ["C5", "E5", "G5", "A5"];

    // 줄 크기: 한 줄에 다 들어가면 한 줄, 아니면 두 줄
    ctx.ptSize = () => {
      const n = ctx.row.children.length;
      if (!n) return;
      const W = ctx.body.clientWidth - 24 - 40,
        H = ctx.body.clientHeight - (parseFloat(getComputedStyle(ctx.wrap).paddingTop) - 4 || 0); // 탁자 뒤 벽(곰이 있는 자리)만큼은 빼고 맞춤
      const gap = W < 600 ? 8 : 12;
      let per = n,
        cs = W / per - gap;
      if (cs < 74 && n > 3) {
        per = Math.ceil(n / 2);
        cs = W / per - gap;
      }
      cs = Math.min(cs, 124, H * 0.26);
      // 낮은 화면(폰 가로): 줄 + 보기 줄이 세로로 다 들어가게
      const rows = Math.ceil(n / per),
        optH = ctx.opts.offsetHeight || 100;
      cs = Math.max(48, Math.min(cs, (H - optH - 40 - 24) / rows - gap));
      ctx.row.style.setProperty("--cs", Math.floor(cs) + "px");
      ctx.row.style.setProperty("--pg", gap + "px");
      ctx.row.style.maxWidth = per * (cs + gap) + 40 + 4 + "px";
    };
    addEventListener("resize", () => ctx._active && ctx.ptSize());
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 이번 판 규칙 만들기 → {seq:[아이템], answer, options, label} */
  make(ctx) {
    const U = KP.u,
      lv = ctx.level;
    const pool = lv === 1 ? ["AB"] : lv === 2 ? ["AAB", "ABC"] : ["ABB", "AABB", "TWO", "TWO"];
    const rule = U.pick(pool);
    if (rule === "TWO") {
      const [sa, sb] = U.sample(Object.keys(ctx.SHAPE2), 2);
      const [ca, cb] = U.sample(["r", "b", "y", "g"], 2);
      const item = (s, c) => ({ em: ctx.SHAPE2[s][c], name: ctx.COLORN[c] + " " + ctx.SHAPE2[s].name, sym: (s === sa ? 0 : 1) + (c === ca ? 0 : 2) });
      // 모양은 AB, 색은 AABB → 4개가 한 묶음
      const unit = [item(sa, ca), item(sb, ca), item(sa, cb), item(sb, cb)];
      const shown = U.pick([6, 7]);
      const seq = Array.from({ length: shown }, (_, k) => unit[k % 4]);
      const answer = unit[shown % 4];
      // 헷갈리는 보기: 모양만 맞음, 색만 맞음
      const sameShape = unit.find((u) => u !== answer && (u.sym & 1) === (answer.sym & 1));
      const sameColor = unit.find((u) => u !== answer && (u.sym & 2) === (answer.sym & 2));
      return { seq, answer, options: U.shuffle([answer, sameShape, sameColor]), rule, two: true };
    }
    const syms = [...new Set(rule)];
    const set = U.pick(ctx.SETS.filter((x) => x !== ctx.lastSet)); // 같은 묶음이 연달아 나오지 않게
    ctx.lastSet = set;
    const items = U.sample(set, syms.length + 1).map(([em, name], k) => ({ em, name, sym: k }));
    const symItem = {};
    syms.forEach((s, k) => (symItem[s] = items[k]));
    const P = rule.length;
    const shownChoices = lv === 1 ? [4, 5] : rule === "AABB" ? [8, 9] : [6, 7, 8];
    const shown = U.pick(shownChoices.filter((n) => n >= P * 2 - 1));
    const seq = Array.from({ length: shown }, (_, k) => symItem[rule[k % P]]);
    const answer = symItem[rule[shown % P]];
    let options = syms.map((s) => symItem[s]);
    const nOpt = 3; // 1단계도 보기 3개 (2개면 찍어도 반은 맞음 — 열쇠 별 규칙)
    if (lv === 3) {
      // 줄의 두 그림 중 닮은 그림이 있는 것 하나를 골라 그 닮은 것을 세 번째 보기로
      const lk = U.shuffle(options.filter((o) => ctx.LOOK[o.em]));
      if (lk.length) {
        const L = ctx.LOOK[lk[0].em];
        options.push(Array.isArray(L) ? { em: L[0], name: L[1], sym: 9 } : { em: L, name: lk[0].name, sym: 9 });
      }
    }
    if (options.length < nOpt) options.push(items[syms.length]);
    options = U.shuffle(options.slice(0, Math.max(nOpt, options.length)));
    return { seq, answer, options, rule };
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const g = this.make(ctx);
    ctx.g = g;
    ctx.row.innerHTML = "";
    ctx.opts.innerHTML = "";
    ctx.wrap.classList.toggle("ptSky", g.seq.concat(g.options).some((it) => it.em === "☁️"));
    const cls = KP.clayCls(g.seq.concat(g.options).map((it) => it.em)); // 줄·보기 모두 점토로 있을 때만 점토 (색 도형은 늘 옛 그림)
    ctx.tb.pose("wait");
    const cells = g.seq.map((it, k) => {
      const c = U.el("div", "ptCell", KP.E(it.em, cls));
      c.style.setProperty("--i", k);
      c.dataset.sym = it.sym;
      ctx.row.appendChild(c);
      return c;
    });
    const slot = U.el("div", "ptCell slot", '<span class="q">' + KP.E("❓", "flat") + "</span>");
    slot.style.setProperty("--i", cells.length);
    ctx.row.appendChild(slot);
    ctx.ptSize();
    let busy = false;
    let run = 0, // 새로 들려주기 시작하면 앞 것은 멈춤(두 줄이 겹쳐 튀지 않게)
      missN = 0;
    // 이름을 하나씩 부르며 줄을 짚어 줌 → 끝나면 빈칸 흔들
    const chant = async () => {
      const r = ++run;
      for (let k = 0; k < cells.length; k++) {
        if (busy || r !== run || ctx.g !== g || !ctx._active) return;
        U.replay(cells[k], "beat");
        A.note(ctx.NOTES[+cells[k].dataset.sym % 4], { inst: "marimba", dur: 0.3, vol: 0.16 });
        await Promise.all([ctx.wait(420), Promise.race([KP.voice.say(g.seq[k].name + "!"), ctx.wait(1500)])]);
      }
      if (!busy && r === run && ctx.g === g) {
        U.replay(slot, "wig");
        KP.voice.say("다음은 뭐가 올 차례일까?", { queue: true });
      }
    };
    const beat = (upto, then) => {
      const r = ++run;
      const all = [...cells, ...(slot.classList.contains("filled") ? [slot] : [])].slice(0, upto);
      all.forEach((c, k) =>
        ctx.after(k * 330, () => {
          if (r !== run || ctx.g !== g) return;
          U.replay(c, "beat");
          const sym = +c.dataset.sym;
          A.note(ctx.NOTES[sym % 4], { inst: "marimba", dur: 0.3, vol: 0.26 });
        })
      );
      if (then) ctx.after(all.length * 330 + 150, () => r === run && ctx.g === g && then());
    };
    const opts = g.options.map((it, i) => {
      const o = U.el("div", "ptOpt item", KP.E(it.em, cls));
      o.style.setProperty("--i", i);
      const right = it === g.answer;
      ctx.opts.appendChild(o);
      let lastTap = 0,
        held = false;
      // 손가락이 얼마나 움직였나(콕 누른 것과 끈 것 구별)
      const gone = { x: 0, y: 0, x0: 0, y0: 0 };
      const still = () => Math.abs(gone.x) + Math.abs(gone.y) < 14;
      // 틀림: 고른 보기는 흐려지고, 같은 그림끼리 색 칸 + 이름을 다시 불러 줌
      const wrong = () => {
        if (busy) return;
        missN++;
        ctx.miss(o, "아깝다! 다시 들어 봐요.");
        ctx.after(500, () => o.classList.add("off"));
        ctx.row.classList.add("tint");
        if (missN >= 2) opts.find((x) => x.dataset.right).classList.add("here");
        ctx._stuck = 0; // 바로 아래에서 줄을 다시 들려주므로 빠른 힌트 손가락은 필요 없음(말이 겹침)
        const r = ++run;
        ctx.after(2300, () => r === run && !busy && ctx.g === g && chant());
      };
      const d = KP.drag(o, {
        targets: () => (busy || (held && still()) ? [] : [slot]), // 콕 누르기만 한 것은 놓기로 보지 않음(낮은 화면에서 60px 여유에 걸림)
        accept: () => right,
        pad: 60,
        onPick: () => ((held = true), run++), // 줄 이름 부르던 것 멈춤
        onReject: wrong,
        onDrop: (t) => {
          if (!t) {
            const now = performance.now();
            // 콕 = 이름, 한 번 더 콕(3초 안) = 빈칸으로 (끌기가 서툰 아이)
            const tapped = still();
            if (tapped && lastTap && now - lastTap < 3000) return right ? place() : wrong();
            if (tapped) lastTap = now;
            KP.voice.say(it.name + "! 빈칸으로 끌어 봐요.");
            return;
          }
          place();
        },
      });
      o.addEventListener("pointerdown", (e) => ((gone.x0 = e.clientX), (gone.y0 = e.clientY), (gone.x = gone.y = 0)));
      o.addEventListener("pointermove", (e) => ((gone.x = e.clientX - gone.x0), (gone.y = e.clientY - gone.y0)));
      const place = () => {
          if (busy) return;
          busy = true;
          run++;
          d.lock();
          o.style.transform = "";
          slot.dataset.sym = it.sym;
          slot.appendChild(o);
          slot.classList.add("filled");
          A.sfx("snap");
          ctx.tb.pose("wow"); // 탁자 뒤 곰이 깜짝 + 폴짝
          ctx.tb.hop();
          ctx.hint(null);
          // 줄 전체가 순서대로 튀며 리듬
          ctx.after(250, () =>
            beat(cells.length + 1, async () => {
              ctx.score.add();
              ctx.round++;
              const big = ctx.round % 4 === 0;
              const ok = await ctx.win({ big, msg: big ? "{부름} 규칙 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 5] + " " + it.name + "!" });
              if (ok) this.next(ctx);
            })
          );
      };
      o.dataset.right = right ? "1" : "";
      return o;
    });
    ctx.ptSize(); // 보기 줄 높이까지 알고 다시 맞춤
    ctx.row.classList.remove("tint");
    const intro = ctx.say(g.two ? "모양도 색도 잘 봐요! 빈칸에는 무엇이 올까요?" : "줄을 잘 봐요! 빈칸에 올 것을 끌어다 넣어요.");
    // 안내가 끝나면 줄을 이름으로 불러 주기 (아이가 먼저 집으면 멈춤)
    const r0 = run;
    Promise.all([ctx.wait(700), Promise.race([intro, ctx.wait(5000)])]).then(() => r0 === run && !busy && ctx.g === g && ctx._active && chant());
    // 힌트 2단계: 첫 힌트(8초)는 줄을 리듬으로 다시 들려주고 빈칸만 흔들기(정답은 안 가리킴) →
    // 두 번째부터 정답 보기를 가리킴(가리킨 판은 열쇠 별 없음 — 정답 보기는 data-right 라 자동)
    const hk = (ctx.ptHintK = (ctx.ptHintK || 0) + 1);
    ctx.hint(() => {
      if (busy || hk !== ctx.ptHintK) return null;
      ctx.after(1700, () => !busy && ctx.g === g && chant()); // "줄을 잘 봐요!" 뒤에 이름 부르기
      ctx.after(9000, () => {
        if (!busy && hk === ctx.ptHintK && ctx.g === g) ctx.hint(() => opts.find((o) => o.dataset.right), "빈칸에 들어갈 것을 끌어다 놓아요!");
      });
      return slot;
    }, "줄을 잘 봐요!");
  },
});
