/* 사과 더하기 — 더하기·빼기·10 만들기 (2026-11-28, 검토.md G)
   1단계 합치기: 접시 두 개(합 5까지). 사과를 하나씩 눌러 다 세면 "모두 몇 개예요?" 보기 3개가 나타남
   2단계: 합치기(합 10까지, 접시 하나에 5개까지) ↔ 빼기(새가 날아와 사과를 가져감 → "몇 개 남았어요?") 번갈아
   3단계 10칸 틀: 사과가 몇 칸 차 있고 "열이 되려면 몇 개 더 필요해요?" (빈칸을 눌러 셀 수 있음) — 10 모으기·가르기
   4단계 섞어서: 합치기(접시 하나에 9개까지)·빼기(10까지)·10칸 틀, 보기 4개
   화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 체크 천, 분홍·하늘 접시, 나무 10칸 틀, 벽 앞 수식 카드.
   맞히면 코끼리가 "후!" 불어 사과가 데굴데굴(빼기는 새가 사과를 코끼리 머리에 콩) — 첫 판과 3판에 한 번, 누르면 건너뜀
   사과 크기는 개수와 남는 자리에 맞춰 fit() 이 정함(가장 많은 10개도 겹치지 않게). 세면 사과가 두 번 통통, 코끼리가 그쪽으로 기웃
   맞히면 두 접시가 가운데로 붙고 사과가 하나씩 '똑'(합치기, 정답 뒤에만). 틀리면 고른 카드의 점과 사과를 하나씩 짝지어 남는 것이 흔들림(정답 수는 안 보여 줌)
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
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("add", `
      .adWrap{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--hz) minmax(0,1fr) auto;justify-items:center;align-items:center;gap:0;padding:0 10px 14px;
        --as:60px;--cs:60px}
      /* 1단계(사과 5개까지)는 코끼리도 크게 */
      .stage.tbOn.adBig{--hz:26vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.adBig{--hz:15vh}}
      @media (max-height:500px){.stage.tbOn.adBig{--hz:21vh}}
      .adEq{font-size:clamp(34px,min(7vw,8vh),72px);line-height:1;color:var(--ink);white-space:nowrap;letter-spacing:.04em;padding:.22em .5em .3em;border:1px solid transparent;border-radius:24px;
        border-image:url(assets/play-clay/table/card.webp) 66 fill/30px stretch;box-shadow:5px 8px 10px rgba(60,35,15,.28)}
      .adEq i{font-style:normal;color:#c8401f}
      .adEq u{text-decoration:none;color:#1c5fb0}
      .adEq.pop{animation:popIn .35s}
      .tbOn .tbFr.adF{left:20%;transform-origin:50% 90%;transition:left .35s,rotate .16s,translate .16s}
      @media (max-aspect-ratio:1/1){.adEq{justify-self:end}.tbOn .tbFr.adF{left:21%}}
      .adScene{position:relative;display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vw,26px)}
      /* 체크 천 (옅게 — 사과가 먼저 보이게) */
      .adScene::before{content:"";position:absolute;inset:-12px clamp(-46px,-3vw,-12px);border-radius:16px;background:
        repeating-linear-gradient(90deg,rgba(116,178,160,.34) 0 22px,transparent 22px 44px),repeating-linear-gradient(0deg,rgba(116,178,160,.34) 0 22px,transparent 22px 44px),#fbf6e8;
        box-shadow:inset 0 0 0 4px #fbf6e8,inset 0 0 0 6px rgba(92,150,134,.55),4px 6px 9px rgba(60,35,15,.25)}
      @media (max-aspect-ratio:1/1){.adScene.two{flex-direction:column;gap:2px}}
      .adOp{position:relative;font-size:clamp(34px,min(5vw,6vh),58px);line-height:1;color:#c8401f;width:1.25em;height:1.3em;display:flex;align-items:center;justify-content:center;padding-bottom:.12em;background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat}
      .adPlate{position:relative;display:grid;grid-template-columns:repeat(var(--c),var(--as));gap:4px;padding:calc(var(--as) * .16) calc(var(--as) * .18) calc(var(--as) * .24);transition:transform .26s cubic-bezier(.3,1.4,.5,1);border-radius:40px;
        border:1px solid transparent;border-image:url(assets/play-clay/table/tray-pink.webp) 72 78 84 78 fill/38px 38px 44px 38px stretch;box-shadow:6px 9px 12px rgba(60,35,15,.3)}
      .adPlate:first-child{z-index:1} /* 굴러가는 사과가 옆 접시 위로 지나감 */
      .adPlate~.adPlate{border-image-source:url(assets/play-clay/table/tray-sky.webp)}
      .adA{position:relative;isolation:isolate;width:var(--as);height:var(--as);padding:0;border-radius:50%;background:transparent;font-size:calc(var(--as) * .8);line-height:1;display:flex;align-items:center;justify-content:center;
        transition:opacity .5s,transform .5s}
      .adA.tbSh{--sb:1%}
      .adA .e{width:90%;height:90%;display:block}
      .adA b{position:absolute;top:-3%;right:-3%;--bs:clamp(24px,calc(var(--as) * .3),42px);min-width:var(--bs);height:var(--bs);border-radius:var(--bs);background:#d8432a;color:#fff;font-size:calc(var(--bs) * .66);font-weight:400;line-height:var(--bs);text-align:center;display:none;box-shadow:0 2px 0 #9c2c19}
      .adA.on b{display:block}
      .adA.on{background:radial-gradient(closest-side,#ffd34d 70%,rgba(255,211,77,0))}
      .adOp{transition:transform .2s,opacity .2s}
      .adScene.join .adOp{transform:scale(.2);opacity:0}
      .adScene.join .adPlate{transform:translate(var(--jx,0),var(--jy,0))}
      /* 세기: 사과가 납작해졌다가 두 번 통통 */
      .adBo .e{animation:adBo .52s}
      @keyframes adBo{12%{transform:scale(1.24,.72)}36%{transform:translateY(-34%) scale(.92,1.1)}56%{transform:scale(1.14,.86)}74%{transform:translateY(-12%)}90%{transform:scale(1.05,.95)}}
      .adNo .e{animation:adNo .5s}
      @keyframes adNo{20%{transform:translateX(-10%) rotate(-16deg)}45%{transform:translateX(10%) rotate(16deg)}70%{transform:translateX(-7%) rotate(-10deg)}}
      /* 틀린 카드: 숫자 아래에 그 수만큼 점 — 사과 하나에 점 하나씩 짝지음 */
      .tbOn .choice.num.adPr{opacity:1;font-size:clamp(30px,4.6vw,50px);flex-direction:column;justify-content:center;gap:5px}
      .adDots{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:calc(var(--dt) * 5 + 14px);--dt:clamp(9px,1.6vw,19px)}
      .adDots i{width:var(--dt);height:var(--dt);border-radius:50%;background:#d9c7a4}
      .adDots i.y{background:#f0a91c;transform:scale(1.15)}
      .adDots i.n{background:#d8432a;animation:adNo2 .5s}
      @keyframes adNo2{25%{transform:translateY(-60%)}50%{transform:none}75%{transform:translateY(-40%)}}
      .adA.gone{opacity:.22;transform:scale(.78);pointer-events:none}
      .adA.gone b{display:none}
      .adBird{position:absolute;left:50%;top:-36%;font-size:clamp(56px,min(9vw,11vh),100px);line-height:1;pointer-events:none;z-index:2;display:flex;align-items:flex-end;
        transform:translate(70vw,0);animation:adFly 2.4s ease-in-out forwards}
      .adBird .e{display:block}
      .adBird .ap{font-size:.45em;opacity:0;animation:adGrab 2.4s step-end forwards}
      @keyframes adFly{0%{transform:translate(70vw,-30px)}40%,55%{transform:translate(-50%,10px)}100%{transform:translate(-80vw,-140px)}}
      @keyframes adGrab{45%{opacity:1}}
      .adTen{position:relative;display:grid;grid-template-columns:repeat(5,var(--cs));gap:0;padding:calc(var(--cs) * .22) calc(var(--cs) * .22) calc(var(--cs) * .4);border-radius:calc(var(--cs) * .4);background:url(assets/play-clay/table/ten.webp) 0 0/100% 100% no-repeat;box-shadow:6px 9px 12px rgba(60,35,15,.3)}
      .adCell{width:var(--cs);height:var(--cs);background:none;padding:0;border-radius:28%;position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs) * .66);line-height:1}
      .adCell .e{width:74%;height:74%;display:block}
      .adCell.tbSh{--sb:8%}
      .adCell.empty:not(.fill)::after{opacity:0}
      .rolled::after{opacity:0!important}.rolled b{display:none!important}
      .adBonk{position:absolute;transform:translate(200vw,0)}.adBonk .e{display:block;width:100%;height:100%}
      .adCell.empty .e{opacity:.42}
      .adCell b{position:absolute;top:2px;right:3px;min-width:24px;height:24px;border-radius:12px;background:#1f7d45;color:#fff;font-size:16px;font-weight:400;line-height:24px;text-align:center}
      .adCell b:empty{display:none}
      .adCell.fill .e{opacity:1;animation:popIn .35s}
      .adWrap .qAns{padding:0}
      .adWrap .qAns.wait{visibility:hidden}
      /* 폰 가로(낮은 화면): 왼쪽 그림, 오른쪽 위 식·아래 보기 */
      @media (max-height:500px){
        .adWrap{grid-template-columns:auto auto;grid-template-rows:auto auto;grid-template-areas:"sc eq" "sc an";align-content:center;justify-content:center;column-gap:30px;row-gap:12px;padding:6px 10px}
        .adScene{grid-area:sc;margin-top:calc(var(--hz) - 6px);gap:6px}.adScene::before{inset:-8px}.adEq{grid-area:eq;justify-self:center}.adWrap .qAns{grid-area:an}
        .tbOn .tbFr.adF{left:26%}
        .adWrap .qAns{gap:10px;padding:0}.tbOn .adWrap .choice{min-width:72px;min-height:76px;font-size:44px}
      }
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "elephant" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    ctx.tb.el.classList.add("adF");
    ctx.wrap = U.el("div", "adWrap");
    ctx.eq = U.el("div", "adEq");
    ctx.scene = U.el("div", "adScene");
    ctx.ans = U.el("div", "qAns");
    ctx.wrap.append(ctx.eq, ctx.scene, ctx.ans);
    ctx.body.appendChild(ctx.wrap);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    // 말풍선이 두 줄이 되거나 화면을 돌리면 사과 크기를 다시 맞춤
    const again = () => ctx._active && ctx.q && this.fit(ctx);
    addEventListener("resize", () => requestAnimationFrame(again));
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(again)).observe(ctx.stage);
  },
  /** 사과(칸) 크기와 줄 수: 남는 자리에 들어가는 가장 큰 크기. 접시 여백·천 가장자리까지 셈 */
  fit(ctx) {
    const U = KP.u,
      q = ctx.q,
      w = ctx.wrap,
      W = w.clientWidth,
      H = w.clientHeight;
    if (!W || !H) return;
    // 접시가 붙어 있던 중 화면을 돌리면 제자리로
    U.$$(".adPlate", ctx.scene).forEach((p) => ["--jx", "--jy"].forEach((k) => p.style.setProperty(k, "0px")));
    const low = innerHeight <= 500,
      tall = innerWidth <= innerHeight,
      hz = parseFloat(getComputedStyle(w).gridTemplateRows) || 0;
    const M = low ? 20 : Math.min(46, Math.max(12, innerWidth * 0.03)) * 2; // 천이 접시 밖으로 나온 폭(양쪽)
    const hzL = ctx.tb.el.parentNode.firstChild.offsetHeight; // 벽 높이
    const aw = low ? W - Math.max(ctx.ans.scrollWidth, ctx.eq.offsetWidth) - 30 - 26 - M : W - 20 - M,
      ah = low ? H - hzL - 26 : H - hz - ctx.ans.offsetHeight - 14 - 30;
    const cap = low ? 92 : Math.min(150, innerHeight * 0.19, innerWidth * 0.27);
    if (q.kind === "ten") {
      // 틀: 가로 5.44칸, 세로 2.62칸
      w.style.setProperty("--cs", Math.floor(U.clamp(Math.min(aw / 5.44, ah / 2.62), 44, 130)) + "px");
      return;
    }
    const op = Math.min(58, Math.max(34, Math.min(innerWidth * 0.05, innerHeight * 0.06)));
    const two = q.kind === "add",
      ns = two ? [q.a, q.b] : [q.a],
      big = Math.max(...ns);
    const all = [];
    for (let c = 1; c <= Math.min(5, big); c++) {
      const cs = ns.map((n) => Math.min(n, c)),
        rs = ns.map((n) => Math.ceil(n / c));
      const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
      // 접시 하나 = (칸 수 + 여백 .36)×크기 + 틈 + 테두리
      const wide = !tall || low;
      const kw = two && wide ? sum(cs, (x) => x + 0.36) : Math.max(...cs) + 0.36,
        gw = two && wide ? sum(cs, (x) => (x - 1) * 4 + 2) + op * 1.25 + 2 * (low ? 6 : Math.min(26, innerWidth * 0.02)) : c * 4;
      const kh = two && !wide ? sum(rs, (x) => x + 0.4) : Math.max(...rs) + 0.4,
        gh = two && !wide ? sum(rs, (x) => (x - 1) * 4 + 2) + op * 1.3 + 4 : Math.max(...rs) * 4;
      const as = Math.min(cap, (aw - gw) / kw, (ah - gh) / kh);
      all.push({ as, c });
    }
    // 가장 큰 배치와 비슷한 것(72% 이상) 중에서: 마지막 줄에 사과가 하나만 남지 않는 쪽 → 그다음 큰 쪽
    const top = Math.max(...all.map((x) => x.as)),
      odd = (x) => ns.filter((n) => n > x.c && n % x.c === 1).length;
    const best = all.filter((x) => x.as >= top * 0.72).sort((x, y) => odd(x) - odd(y) || y.as - x.as || y.c - x.c)[0];
    w.style.setProperty("--as", Math.floor(Math.max(40, best.as)) + "px");
    U.$$(".adPlate", ctx.scene).forEach((p, i) => p.style.setProperty("--c", Math.min(ns[i], best.c)));
  },
  /** 코끼리가 그 물건 쪽으로 기웃 (el 이 없으면 바로) */
  lean(ctx, el) {
    const f = ctx.tb.el;
    if (!el) return void (f.style.rotate = f.style.translate = "");
    const a = f.getBoundingClientRect(),
      b = el.getBoundingClientRect();
    const k = KP.u.clamp((b.left + b.width / 2 - a.left - a.width / 2) / (innerWidth * 0.4), -1, 1);
    f.style.rotate = (k * 11).toFixed(1) + "deg";
    f.style.translate = (k * 9).toFixed(1) + "% 4%";
  },
  /** 왜 아닌지(1초쯤): 고른 카드의 점 v 개와 물건을 하나씩 짝짓기 → 짝이 없는 쪽이 흔들흔들. 정답 수는 말하지 않음 */
  pair(ctx, things, b, v, quick) {
    const U = KP.u,
      A = KP.audio;
    ctx.unpair && ctx.unpair();
    const ts = [],
      n = things.length,
      m = Math.min(n, v),
      step = Math.min(quick ? 90 : 150, (quick ? 450 : 750) / Math.max(n, v));
    const dots = U.el("div", "adDots", "<i></i>".repeat(v));
    b.classList.add("adPr");
    b.appendChild(dots);
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 갸웃
    for (let i = 0; i < m; i++)
      ts.push(
        ctx.after(120 + i * step, () => {
          U.replay(things[i], "adBo");
          dots.children[i].className = "y";
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.16 });
        })
      );
    ts.push(
      ctx.after(120 + m * step + 60, () => {
        things.slice(m).forEach((x) => U.replay(x, "adNo"));
        [...dots.children].slice(m).forEach((x) => (x.className = "n"));
        A.note("E3", { inst: "marimba", dur: 0.25, vol: 0.22 });
        ctx.tb.el.style.rotate = "10deg";
      })
    );
    ctx.unpair = () => {
      ctx.unpair = null;
      ts.forEach(ctx.cancel);
      dots.remove();
      b.classList.remove("adPr");
      things.forEach((x) => x.classList.remove("adBo", "adNo"));
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(120 + m * step + 800, () => ctx.unpair && ctx.unpair()));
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
  plate(n, cls) {
    const U = KP.u;
    const p = U.el("div", "adPlate");
    for (let i = 0; i < n; i++) p.appendChild(U.btn(KP.E("🍎", cls) + "<b></b>", "adA tbSh"));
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
    ctx.unpair = null;
    ctx.stage.classList.toggle("adBig", lv === 1);
    this.lean(ctx);
    const q = (ctx.q = this.make(ctx));
    const hi = lv === 1 ? 5 : 10;
    const nOpt = lv === 1 ? 3 : 4;
    const list = this.options(q.ans, nOpt, hi);
    ctx.scene.innerHTML = "";
    U.$$(".adBonk", ctx.stage).forEach((e) => e.remove());
    ctx.tb.pose("wait");
    // 이 문제에 나올 그림이 모두 점토로 있을 때만 점토 (하나라도 없으면 모두 SVG)
    const cls = KP.clayCls(q.kind === "sub" ? ["🍎", "🐦"] : q.kind === "ten" ? ["🍎", "🍏"] : ["🍎"]);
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
      ctx.madeAt = performance.now();
      ctx.instr = "모두 몇 개예요?";
      ctx.say("🔢 모두 몇 개예요?", false);
      KP.voice.say("모두 몇 개예요?", { queue: true });
      ctx.hint(() => btns.find((x) => x.dataset.right), "모두 몇 개예요?");
    };
    const onCount = (b, mark) => {
      if (solved || !live()) return;
      if (ctx.unpair) ctx.unpair();
      self.lean(ctx, b);
      if (b.classList.contains("on")) return U.replay(b, "wig");
      k++;
      b.classList.add("on");
      if (mark) mark(b);
      b.querySelector("b").textContent = k;
      U.replay(b, "adBo");
      A.note(A.SCALE[(k - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
      KP.voice.say(U.NAT[k] || String(k));
      if (k >= things.length) {
        // 다 셌어요: 코끼리가 깜짝, 사과가 한 번 같이 출렁
        ctx.after(330, () => !solved && live() && k >= things.length && (ctx.tb.pose("wow"), ctx.tb.hop(), things.forEach((x) => U.replay(x, "adBo"))));
        ctx.after(1000, () => !solved && live() && (ctx.tb.pose("wait"), self.lean(ctx)));
        if (mustCount) ctx.after(650, reveal);
      }
    };
    const recount = () => {
      if (solved || !live()) return;
      k = 0;
      things.forEach((x) => {
        x.classList.remove("on", "fill");
        if (x.classList.contains("adCell")) x.innerHTML = KP.E("🍏", cls) + "<b></b>";
        x.querySelector("b").textContent = "";
      });
    };
    if (q.kind === "add") {
      ctx.scene.classList.add("two");
      const p1 = this.plate(q.a, cls),
        p2 = this.plate(q.b, cls);
      ctx.scene.append(p1, U.el("div", "adOp", "+"), p2);
      things = [...p1.children, ...p2.children];
      things.forEach((b) => ctx.fast(b, () => onCount(b)));
    } else if (q.kind === "sub") {
      const p = this.plate(q.a, cls);
      ctx.scene.appendChild(p);
      const all = [...p.children];
      const goneSet = all.slice(q.a - q.b);
      things = all.slice(0, q.a - q.b);
      all.forEach((b) => ctx.fast(b, () => !b.classList.contains("gone") && !ctx.flying && onCount(b)));
      // 새가 날아와 사과를 가져감
      ctx.flying = true;
      ctx.after(1300, () => {
        if (!live()) return;
        const bird = U.el("div", "adBird", KP.E("🐦", cls) + '<span class="ap">' + KP.E("🍎", cls) + "</span>");
        ctx.scene.appendChild(bird);
        A.sfx("whoosh");
        ctx.after(1050, () => {
          if (!live()) return;
          goneSet.forEach((g, i) => ctx.after(i * 120, () => live() && g.classList.add("gone")));
          A.sfx("pop");
          ctx.tb.pose("wow");
          ctx.tb.hop();
        });
        ctx.after(2500, () => {
          if (!live()) return;
          bird.remove();
          ctx.tb.pose("wait");
          ctx.flying = false;
          ctx.eq.style.visibility = "";
          U.replay(ctx.eq, "pop");
          ctx.ans.classList.remove("wait");
          ctx.madeAt = performance.now();
          ctx.say("🐦 몇 개 남았어요?", "새가 사과를 가져갔어요! 몇 개 남았어요?");
          ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), "하나씩 눌러서 세어 봐요!");
        });
      });
    } else {
      const f = U.el("div", "adTen");
      for (let i = 0; i < 10; i++) {
        const c = U.btn(i < q.a ? KP.E("🍎", cls) : KP.E("🍏", cls) + "<b></b>", "adCell tbSh" + (i < q.a ? "" : " empty"));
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
        if (ctx.unpair) ctx.unpair();
        self.lean(ctx);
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
          if (q.kind === "add") self.join(ctx, things, live);
          else things.forEach((x, i) => ctx.after(i * 70, () => live() && U.replay(x, "jump")));
          said = KP.voice.say(U.NAT[q.ans] + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
        }
        ctx.score.add();
        ctx.round++;
        const fun = !ctx.tb.long(ctx.round) ? self.smile(ctx, q.kind === "ten" ? 1900 : 1500) : q.kind === "sub" ? self.bonk(ctx, live, cls) : self.blow(ctx, live, q.kind === "ten" ? 1500 : 1350);
        await Promise.all([fun, said]); // 정답 말을 끝까지 듣고 칭찬
        if (!live()) return;
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 더하기 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    ctx.madeAt = performance.now();
    this.fit(ctx);
    // 틀리면 센 표시를 지워 처음부터 다시 셀 수 있게 (보기는 그대로) + 왜 아닌지 짝지어 보여 주기(두 번째부터는 짧게)
    let bad = 0;
    btns.forEach(
      (b, i) =>
        !b.dataset.right &&
        b.addEventListener("click", () => {
          if (solved || ctx.flying || !live()) return;
          recount();
          self.pair(ctx, things, b, list[i], bad++ > 0);
        })
    );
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
  /** 맞힌 뒤(더하기): 두 접시가 가운데로 착 붙고, 사과가 하나씩 '똑' 숫자를 달음 (1.2초 안) */
  join(ctx, things, live) {
    const U = KP.u,
      A = KP.audio,
      S = ctx.scene;
    const [a, b] = U.$$(".adPlate", S).map((x) => x.getBoundingClientRect());
    const side = b.left >= a.right - 1; // 나란히(가로) / 위아래(폰 세로)
    const gap = Math.max(0, side ? b.left - a.right : b.top - a.bottom) / 2 + 2;
    U.$$(".adPlate", S).forEach((x, i) => x.style.setProperty(side ? "--jx" : "--jy", (i ? -gap : gap) + "px"));
    S.classList.add("join");
    ctx.after(170, () => live() && A.sfx("snap"));
    const step = Math.min(110, 680 / things.length);
    things.forEach((x, i) => {
      x.classList.remove("on");
      ctx.after(300 + i * step, () => {
        if (!live() || x.classList.contains("rolled")) return;
        x.classList.add("on");
        x.querySelector("b").textContent = i + 1;
        U.replay(x, "adBo");
        A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.24 });
      });
    });
  },
  /** 맞힌 뒤(보통 판): 코끼리가 깜짝 → 활짝 */
  smile(ctx, ms) {
    ctx.tb.pose("wow");
    ctx.tb.hop();
    const Sc = ctx.tb.scene();
    Sc.at(ms - 700, () => (ctx.tb.pose("yum"), ctx.tb.hop()));
    return Sc.wait(ms, 600); // 콕 누르면 건너뜀
  },
  /** 맞힌 뒤(더하기·10칸): 코끼리가 "후!" 불면 사과가 차례로 데굴데굴 굴러 나감 */
  blow(ctx, live, t0) {
    const T = ctx.tb,
      Sc = T.scene(),
      A = KP.audio;
    ctx.tb.pose("wow");
    T.hop();
    Sc.at(t0, () => {
      if (!live()) return;
      T.pose("open");
      T.hop();
      A.sfx("whoosh");
      const st = ctx.stage.getBoundingClientRect();
      const list = [...ctx.scene.querySelectorAll(".adA,.adCell")].map((c) => ({ c, im: c.querySelector(".e"), r: c.getBoundingClientRect() })).sort((a, b) => b.r.left - a.r.left);
      list.forEach(({ c, im, r }, i) => {
        c.classList.remove("on", "adBo");
        c.classList.add("rolled");
        const d = st.right - r.left + r.width; // 오른쪽 판 밖까지
        const f = (k, y) => ({ transform: "translate(" + Math.round(d * k) + "px," + y + "px) rotate(" + Math.round(((d * k) / (r.width * 1.4)) * 180) + "deg)" });
        T.mv(im, [f(0, 0), f(0.18, -r.height * 0.45), f(0.4, 0), f(0.6, -r.height * 0.2), f(1, 0)], { ms: 780, delay: i * 45, ease: "ease-in" });
      });
      Sc.at(620, () => live() && (T.pose("yum"), T.hop(), A.sfx("pop")));
    });
    return Sc.wait(t0 + 1350, t0);
  },
  /** 맞힌 뒤(빼기): 새가 돌아와 사과를 코끼리 머리에 콩 → 통통 튀어 나감 */
  bonk(ctx, live, cls) {
    const T = ctx.tb,
      Sc = T.scene(),
      A = KP.audio,
      U = KP.u;
    const box = ctx.stage.getBoundingClientRect(),
      h = T.at(0.5, 0.12);
    const s = Math.round(h.h * 0.42);
    const mk = (em, z) => {
      const e = U.el("div", "adBonk", KP.E(em, cls));
      Object.assign(e.style, { left: Math.round(h.x - box.left - ctx.stage.clientLeft - s / 2) + "px", top: Math.round(h.y - box.top - ctx.stage.clientTop - s / 2) + "px", width: s + "px", height: s + "px", zIndex: z });
      ctx.tb.el.parentNode.appendChild(e);
      ctx.after(2300, () => e.remove());
      return e;
    };
    U.$$(".adBonk", ctx.stage).forEach((e) => e.remove());
    const R = box.right - h.x + s * 2,
      L = h.x - box.left + s * 2;
    const p = (x, y, r = 0) => ({ transform: "translate(" + Math.round(x) + "px," + Math.round(y) + "px) rotate(" + r + "deg)" });
    const bird = mk("🐦", 2),
      ap = mk("🍎", 1);
    A.sfx("whoosh");
    T.mv(bird, [p(R, -s * 0.2), p(s * 0.1, -s * 0.55), p(-L, -s)], { ms: 1500 });
    T.mv(ap, [p(R, s * 0.3), p(s * 0.1, -s * 0.1)], { ms: 750 });
    Sc.at(760, () => {
      if (!live()) return;
      T.pose("wow");
      T.hop();
      A.sfx("pop");
      T.mv(ap, [p(0, -s * 0.1), p(s * 0.7, -s * 0.8, 90), p(s * 1.7, h.h * 0.75, 200), p(s * 2.4, h.h * 0.45, 280), { ...p(s * 3.3, h.h * 0.8, 380), opacity: 0 }], { ms: 800 });
    });
    Sc.at(1500, () => live() && (T.pose("yum"), T.hop()));
    return Sc.wait(2300, 760);
  },
  /** 관형사: 한/두/세/네 … 열 */
  cnt(n) {
    return ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][n] || String(n);
  },
});
