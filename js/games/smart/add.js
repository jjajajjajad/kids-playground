/* 사과 더하기 — 더하기·빼기·10 만들기 (2026-11-28, 검토.md G)
   1단계 합치기: 접시 두 개(합 5까지). 사과를 하나씩 눌러 다 세면 "모두 몇 개예요?" 보기 3개가 나타남
   2단계: 합치기(합 10까지, 접시 하나에 5개까지) ↔ 빼기(새가 날아와 사과를 가져감 → "몇 개 남았어요?") 번갈아
   3단계 10칸 틀: 사과가 몇 칸 차 있고 "열이 되려면 몇 개 더 필요해요?" (빈칸을 눌러 셀 수 있음) — 10 모으기·가르기
   4단계 섞어서: 합치기(접시 하나에 9개까지)·빼기(10까지)·10칸 틀, 보기 4개
   - 수 읽기: 개수는 고유어("셋!"), 화면의 숫자 식(2 + 1 = ?)은 글자만 보여 줌
   - 2단계부터는 세지 않아도 바로 고를 수 있음(사과를 누르면 세어 줌)
   - 보기는 늘 3개 이상(열쇠 별 규칙). 2개 이하가 되면 ctx.choices 가 _fewChoice 로 표시 */
"use strict";
KP.game({
  id: "add",
  icon: "➕",
  name: "사과 더하기",
  cat: "study",
  levels: 4,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("add", `
      .adWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2vh,22px);padding:4px 10px 14px;
        --as:clamp(44px,min(13vw,10vh),88px);--cs:clamp(48px,min(15vw,11vh),100px)}
      .adEq{font-size:clamp(38px,min(7vw,8vh),76px);line-height:1;background:#fff;border-radius:24px;padding:6px 26px;box-shadow:var(--shadow);color:var(--ink);white-space:nowrap;letter-spacing:.04em}
      .adEq i{font-style:normal;color:var(--coral)}
      .adEq u{text-decoration:none;color:var(--ocean)}
      .adEq.pop{animation:popIn .35s}
      .adScene{position:relative;display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vw,26px)}
      @media (max-aspect-ratio:1/1){.adScene.two{flex-direction:column;gap:4px}}
      .adOp{font-size:clamp(40px,min(6vw,7vh),70px);line-height:1;color:var(--coral)}
      .adPlate{display:grid;grid-template-columns:repeat(var(--c),var(--as));gap:4px;padding:clamp(10px,1.8vw,20px);border-radius:44px;background:#fff;
        box-shadow:inset 0 0 0 6px #eef2fb,0 8px 0 rgba(47,58,102,.14)}
      .adA{position:relative;width:var(--as);height:var(--as);padding:0;border-radius:50%;background:transparent;font-size:calc(var(--as) * .8);line-height:1;display:flex;align-items:center;justify-content:center;
        transition:opacity .5s,transform .5s}
      .adA .e{width:100%;height:100%;display:block}
      .adA b{position:absolute;top:-6px;right:-6px;min-width:26px;height:26px;border-radius:13px;background:var(--coral);color:#fff;font-size:16px;font-weight:400;line-height:26px;text-align:center;display:none}
      .adA.on b{display:block}
      .adA.on{background:color-mix(in srgb,var(--coral) 14%,#fff)}
      .adA.gone{opacity:.22;transform:scale(.78);pointer-events:none}
      .adA.gone b{display:none}
      .adBird{position:absolute;left:50%;top:-10%;font-size:clamp(56px,min(9vw,11vh),100px);line-height:1;pointer-events:none;z-index:2;display:flex;align-items:flex-end;
        transform:translate(70vw,0);animation:adFly 2.4s ease-in-out forwards}
      .adBird .e{display:block}
      .adBird .ap{font-size:.45em;opacity:0;animation:adGrab 2.4s step-end forwards}
      @keyframes adFly{0%{transform:translate(70vw,-30px)}40%,55%{transform:translate(-50%,10px)}100%{transform:translate(-80vw,-140px)}}
      @keyframes adGrab{45%{opacity:1}}
      .adTen{display:grid;grid-template-columns:repeat(5,var(--cs));gap:0;border:5px solid #8a6a3f;border-radius:14px;background:#8a6a3f;overflow:hidden;box-shadow:0 8px 0 rgba(47,58,102,.14)}
      .adCell{width:var(--cs);height:var(--cs);border:2px solid #8a6a3f;background:#fff8ea;padding:0;border-radius:0;position:relative;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs) * .66);line-height:1}
      .adCell .e{width:72%;height:72%;display:block}
      .adCell.empty .e{opacity:.5}
      .adCell b{position:absolute;top:2px;right:3px;min-width:24px;height:24px;border-radius:12px;background:var(--grass);color:#fff;font-size:15px;font-weight:400;line-height:24px;text-align:center}
      .adCell b:empty{display:none}
      .adCell.fill .e{opacity:1;animation:popIn .35s}
      .adWrap .qAns{padding:0}
      .adWrap .qAns.wait{visibility:hidden}
      /* 폰 가로(낮은 화면): 왼쪽 그림, 오른쪽 위 식·아래 보기 */
      @media (max-height:500px){
        .adWrap{display:grid;grid-template-columns:auto auto;grid-template-areas:"sc eq" "sc an";align-content:center;justify-content:center;column-gap:22px;row-gap:10px}
        .adScene{grid-area:sc}.adEq{grid-area:eq;justify-self:center}.adWrap .qAns{grid-area:an}
        .adWrap .choice{min-width:76px;min-height:76px;font-size:44px}
      }
    `);
    ctx.wrap = U.el("div", "adWrap");
    ctx.eq = U.el("div", "adEq");
    ctx.scene = U.el("div", "adScene");
    ctx.ans = U.el("div", "qAns");
    ctx.wrap.append(ctx.eq, ctx.scene, ctx.ans);
    ctx.body.appendChild(ctx.wrap);
  },
  start(ctx) {
    ctx.round = 0;
    ctx.kind = "";
    this.next(ctx);
  },
  /** 이번 판 문제 고르기 → {kind, a, b, ans} */
  make(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    let kind;
    if (lv === 1) kind = "add";
    else if (lv === 2) kind = ctx.kind === "add" ? "sub" : "add";
    else if (lv === 3) kind = "ten";
    else kind = U.pick(["add", "sub", "ten"].filter((k) => k !== ctx.kind));
    ctx.kind = kind;
    let a, b, ans;
    if (kind === "add") {
      const cap = lv === 1 ? 5 : lv === 2 ? 5 : 9; // 접시 하나 상한
      const tot = lv === 1 ? 5 : 10;
      do {
        a = 1 + U.rand(cap);
        b = 1 + U.rand(cap);
      } while (a + b > tot || (lv > 1 && a + b < 4) || a + b === ctx.lastAns);
      ans = a + b;
    } else if (kind === "sub") {
      do {
        a = lv === 2 ? 3 + U.rand(5) : 4 + U.rand(7); // 2단계 3~7개, 4단계 4~10개
        b = 1 + U.rand(Math.min(lv === 2 ? 3 : 5, a - 1));
      } while (a - b === ctx.lastAns);
      ans = a - b;
    } else {
      do a = 1 + U.rand(9);
      while (10 - a === ctx.lastAns);
      b = 10 - a;
      ans = b;
    }
    ctx.lastAns = ans;
    return { kind, a, b, ans };
  },
  /** 보기: 정답 + 가까운 수 (1~상한) */
  options(ans, n, hi) {
    const U = KP.u;
    const s = new Set([ans]);
    const near = U.shuffle([ans - 1, ans + 1, ans - 2, ans + 2, ans + 3, ans - 3]);
    for (const x of near) if (s.size < n && x >= 1 && x <= hi) s.add(x);
    for (let x = 1; s.size < n && x <= hi + n; x++) s.add(x);
    return U.shuffle([...s]);
  },
  /** 사과 접시 (cols 칸 줄) */
  plate(n, cols) {
    const U = KP.u;
    const p = U.el("div", "adPlate");
    p.style.setProperty("--c", Math.min(n, cols));
    for (let i = 0; i < n; i++) p.appendChild(U.btn(KP.E("🍎") + "<b></b>", "adA"));
    return p;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const self = this;
    const lv = ctx.level;
    const tk = (ctx.tok = (ctx.tok || 0) + 1);
    const live = () => tk === ctx.tok && ctx._active;
    let solved = false; // 맞힌 뒤에는 사과를 눌러도 세지 않음 (정답 말을 자르지 않게)
    ctx.flying = false;
    const q = this.make(ctx);
    const hi = lv === 1 ? 5 : 10;
    const nOpt = lv === 1 ? 3 : 4;
    const list = this.options(q.ans, nOpt, hi);
    ctx.scene.innerHTML = "";
    ctx.scene.className = "adScene";
    ctx.ans.innerHTML = "";
    const eqHTML = (r) =>
      q.kind === "add"
        ? q.a + " <i>+</i> " + q.b + " <i>=</i> <u>" + r + "</u>"
        : q.kind === "sub"
        ? q.a + " <i>−</i> " + q.b + " <i>=</i> <u>" + r + "</u>"
        : q.a + " <i>+</i> <u>" + r + "</u> <i>=</i> 10";
    ctx.eq.innerHTML = eqHTML("?");
    ctx.eq.style.visibility = q.kind === "sub" ? "hidden" : "";
    // 세기: 누르면 "하나, 둘…" (다시 누르면 흔들기)
    let k = 0;
    let things = [];
    const mustCount = lv === 1; // 1단계는 다 세어야 보기가 나옴
    const ask = q.kind === "add" ? "합치면 몇 개예요?" : q.kind === "sub" ? "몇 개 남았어요?" : "열이 되려면 몇 개 더 필요해요?";
    const countHint = q.kind === "ten" ? "빈칸을 세어 봐요!" : "하나씩 눌러서 세어 봐요!";
    let btns = [];
    const reveal = () => {
      if (!live() || !ctx.ans.classList.contains("wait")) return;
      ctx.ans.classList.remove("wait");
      ctx.instr = "모두 몇 개예요?";
      ctx.say("🔢 모두 몇 개예요?", false);
      KP.voice.say("모두 몇 개예요?", { queue: true });
      ctx.hint(() => btns.find((x) => x.dataset.right), "모두 몇 개예요?");
    };
    const onCount = (b, mark) => {
      if (solved || !live()) return;
      if (b.classList.contains("on")) return U.replay(b, "wig");
      k++;
      b.classList.add("on");
      if (mark) mark(b);
      b.querySelector("b").textContent = k;
      U.replay(b, "pop");
      A.note(A.SCALE[(k - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
      KP.voice.say(U.NAT[k] || String(k));
      if (mustCount && k >= things.length) ctx.after(650, reveal);
    };
    const recount = () => {
      if (solved || !live()) return;
      k = 0;
      things.forEach((x) => {
        x.classList.remove("on", "fill");
        if (x.classList.contains("adCell")) x.innerHTML = KP.E("🍏") + "<b></b>";
        x.querySelector("b").textContent = "";
      });
    };
    if (q.kind === "add") {
      ctx.scene.classList.add("two");
      const cols = Math.max(q.a, q.b) > 6 ? 5 : 3;
      const p1 = this.plate(q.a, cols),
        p2 = this.plate(q.b, cols);
      ctx.scene.append(p1, U.el("div", "adOp", "+"), p2);
      things = [...p1.children, ...p2.children];
      things.forEach((b) => ctx.fast(b, () => onCount(b)));
    } else if (q.kind === "sub") {
      const p = this.plate(q.a, q.a > 6 ? 5 : q.a === 4 ? 2 : 3);
      ctx.scene.appendChild(p);
      const all = [...p.children];
      const goneSet = all.slice(q.a - q.b);
      things = all.slice(0, q.a - q.b);
      all.forEach((b) => ctx.fast(b, () => !b.classList.contains("gone") && !ctx.flying && onCount(b)));
      // 새가 날아와 사과를 가져감
      ctx.flying = true;
      ctx.after(1300, () => {
        if (!live()) return;
        const bird = U.el("div", "adBird", KP.E("🐦") + '<span class="ap">' + KP.E("🍎") + "</span>");
        ctx.scene.appendChild(bird);
        A.sfx("whoosh");
        ctx.after(1050, () => {
          if (!live()) return;
          goneSet.forEach((g, i) => ctx.after(i * 120, () => live() && g.classList.add("gone")));
          A.sfx("pop");
        });
        ctx.after(2500, () => {
          if (!live()) return;
          bird.remove();
          ctx.flying = false;
          ctx.eq.style.visibility = "";
          U.replay(ctx.eq, "pop");
          ctx.ans.classList.remove("wait");
          ctx.say("🐦 몇 개 남았어요?", "새가 사과를 가져갔어요! 몇 개 남았어요?");
          ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), "하나씩 눌러서 세어 봐요!");
        });
      });
    } else {
      const f = U.el("div", "adTen");
      for (let i = 0; i < 10; i++) {
        const c = U.btn(i < q.a ? KP.E("🍎") : KP.E("🍏") + "<b></b>", "adCell" + (i < q.a ? "" : " empty"));
        f.appendChild(c);
        if (i >= q.a) things.push(c);
      }
      ctx.scene.appendChild(f);
      things.forEach((c) => ctx.fast(c, () => onCount(c, (x) => x.classList.add("fill"))));
    }
    // 보기
    ctx.ans.classList.toggle("wait", mustCount || q.kind === "sub");
    btns = ctx.choices(ctx.ans, list, {
      cls: "num",
      render: (v) => String(v),
      right: (v) => v === q.ans,
      wrongMsg: (v) => "이건 " + (U.NAT[v] || v) + "! " + (q.kind === "ten" ? "빈칸을 세어 봐요!" : "다시 세어 볼까요?"),
      onRight: async (v, b) => {
        solved = true;
        let said;
        U.replay(b, "jump");
        A.sfx("good");
        ctx.eq.innerHTML = eqHTML(String(q.ans));
        U.replay(ctx.eq, "pop");
        if (q.kind === "ten") {
          // 빈칸을 초록 사과로 다 채우며 "열!"
          things.forEach((c, i) =>
            ctx.after(i * 140, () => {
              if (!live()) return;
              c.classList.add("fill");
              A.note(A.SCALE[Math.min(q.a + i, 11)], { inst: "marimba", dur: 0.25, vol: 0.25 });
            })
          );
          said = KP.voice.say(U.NAT[q.ans] + "! 열이 됐어요!");
        } else {
          things.forEach((x, i) => ctx.after(i * 70, () => live() && U.replay(x, "jump")));
          said = KP.voice.say(U.NAT[q.ans] + "! 딩동댕!");
        }
        ctx.score.add();
        ctx.round++;
        await Promise.all([ctx.wait(q.kind === "ten" ? 1900 : 1500), said]); // 정답 말을 끝까지 듣고 칭찬
        if (!live()) return;
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 더하기 박사!" : "딩동댕!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    // 틀리면 센 표시를 지워 처음부터 다시 셀 수 있게 (보기는 그대로)
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => ctx.after(400, recount)));
    // 묻기
    if (q.kind === "sub") {
      ctx.say("🍎 사과 " + q.a + "개!", "사과 " + this.cnt(q.a) + " 개!");
      ctx.hint(null);
    } else if (mustCount) {
      ctx.say("👆 " + ask, "하나씩 눌러서 세어 봐요! " + ask);
      ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), countHint);
    } else {
      ctx.say((q.kind === "ten" ? "🔟 " : "🍎 ") + ask);
      ctx.hint(() => btns.find((x) => x.dataset.right), ask);
    }
  },
  /** 관형사: 한/두/세/네 … 열 */
  cnt(n) {
    return ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][n] || String(n);
  },
});
