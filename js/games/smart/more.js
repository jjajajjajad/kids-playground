/* 많은 쪽 찾기 — 접시 중 많은 쪽/적은 쪽을 골라요. 맞히면 접시 위 과일이 하나씩 폴짝 뛰며 함께 세어요.
   1단계: 접시 3개 — 확 많은 접시 1개 + 적은 접시 2개 중 "많은 쪽"
   2단계: 접시 3개 — 세 접시 모두 개수가 달라요(1~2개 차이씩). 가장 많은/적은 접시가 정답
          (예전엔 두 접시가 같아 '혼자 다른 접시'만 찍으면 맞았음 → 세어 비교해야 맞히게)
   3단계: 위 접시와 "같은 개수" 찾기(접시 3개) 또는 1개 차이 두 접시(최대 9개, 이 판은 열쇠 별 제외)
   화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 점토 접시. 맞히면 사자가 그 접시 과일을 다 먹고 배가 빵빵(첫 판과 3판에 한 번, 누르면 건너뜀)
   접시를 누르면 꾹 눌리고 과일이 달그락. 틀리면 그 접시 과일이 하나씩 뛰며 세어 주고 숫자표가 남음(정답은 안 알려 줌)
   맞히면 다 센 뒤 모든 접시의 과일을 줄 세워 대 봄 → 정답 줄이 반짝 (compare)
   (보기 3개 이상이 열쇠 별 규칙 — 2개뿐인 3단계 '1개 차이' 판은 ctx.choices 가 _fewChoice 로 표시) */
"use strict";
KP.game({
  id: "more",
  icon: "🍎",
  name: "많은 쪽 찾기",
  cat: "study",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("more", `
      .mrWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vh,26px);padding:calc(var(--hz) + 8px) 8px 14px}
      .mrRef{display:none;flex-direction:column;align-items:center;gap:4px}
      .mrRef.on{display:flex}
      .mrRef .mrPlate{--ps:var(--rs);cursor:default;background-image:url(assets/play-clay/table/plate-gold.webp)}
      .mrRow{--ps:var(--psl);display:flex;gap:clamp(10px,4vw,56px);justify-content:center;align-items:center}
      @media (max-aspect-ratio:1/1){.mrRow{--ps:var(--psp)}.mrRef .mrPlate{--ps:var(--rsp)}.mrRow.two{flex-direction:column;gap:clamp(12px,2.4vh,30px)}}
      .mrRow.three{flex-wrap:wrap;row-gap:clamp(10px,2.4vh,30px);max-width:100%}
      .tbOn .mrPlate{position:relative;width:var(--ps);height:calc(var(--ps) * .9);min-width:0;min-height:0;padding:0;border-radius:50%;
        background:url(assets/play-clay/table/plate-mint.webp) 0 0/100% 100% no-repeat;box-shadow:7px 10px 14px rgba(60,35,15,.32)}
      .tbOn .mrRow .mrPlate:nth-child(2){background-image:url(assets/play-clay/table/plate-pink.webp)}
      .tbOn .mrRow .mrPlate:nth-child(3){background-image:url(assets/play-clay/table/plate-sky.webp)}
      .tbOn .mrRef .mrPlate{background-image:url(assets/play-clay/table/plate-gold.webp)}
      .tbOn .mrPlate.right{box-shadow:0 0 0 7px #7fd99b,7px 12px 14px rgba(60,35,15,.32)}
      .tbOn .mrRow .mrPlate:active{transform:scale(.92)}
      /* 누름: 과일이 달그락 */
      .mrRat .mrIt .e{animation:mrRat .34s}
      .mrRat .mrIt:nth-child(2n) .e{animation-name:mrRat2}
      @keyframes mrRat{20%{transform:translate(-9%,5%) rotate(-13deg)}45%{transform:translate(8%,-14%) rotate(11deg)}72%{transform:translate(-4%,3%) rotate(-6deg)}}
      @keyframes mrRat2{20%{transform:translate(8%,-12%) rotate(12deg)}45%{transform:translate(-9%,5%) rotate(-12deg)}72%{transform:translate(4%,-3%) rotate(6deg)}}
      /* 틀린 접시: 세는 동안은 또렷하게, 그 뒤엔 숫자표를 단 채 조금 흐리게 */
      .tbOn .mrPlate.tried{opacity:.72}
      .tbOn .mrPlate.cnt{opacity:1}
      .mrPlate.tried .mrCnt{background:#7d7466}
      .stage.tbOn.mrBig{--hz:25vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.mrBig{--hz:17vh}}
      @media (max-height:500px){.stage.tbOn.mrBig{--hz:21vh}}
      .tbOn .tbFr{transition:left .35s,rotate .2s}
      /* 정답 뒤: 줄 세워 대 보기 */
      .tbOn>.mrCmp{position:absolute;z-index:5;left:50%;top:calc(var(--hz) + (100% - var(--hz)) * .5);transform:translate(-50%,-50%);pointer-events:none;display:flex;flex-direction:column;gap:calc(var(--ci) * .16);
        padding:calc(var(--ci) * .34) calc(var(--ci) * .42);border:1px solid transparent;border-image:url(assets/play-clay/table/mat.webp) 56 fill/36px stretch;border-radius:26px;box-shadow:7px 12px 18px rgba(60,35,15,.4);animation:mrCin .24s cubic-bezier(.2,1.5,.4,1)}
      @keyframes mrCin{from{transform:translate(-50%,-50%) scale(.7);opacity:0}}
      .mrCr{display:flex;align-items:center;gap:calc(var(--ci) * .1);border-radius:calc(var(--ci) * .5);padding:calc(var(--ci) * .06) calc(var(--ci) * .14)}
      .mrCr>img{width:var(--ci);height:calc(var(--ci) * .9);margin-right:calc(var(--ci) * .14)}
      .mrCmp.up{flex-direction:row;padding:calc(var(--ci) * .42) calc(var(--ci) * .34)}
      .up .mrCr{flex-direction:column-reverse;padding:calc(var(--ci) * .14) calc(var(--ci) * .06)}
      .up .mrCr>img{margin:calc(var(--ci) * .14) 0 0}
      .mrCr .e{width:var(--ci);height:var(--ci);display:block;animation:mrCi .3s cubic-bezier(.2,1.6,.4,1) backwards;animation-delay:calc(var(--k) * var(--kt) + .14s)}
      @keyframes mrCi{from{transform:translateY(-60%) scale(.3);opacity:0}}
      .mrCr.win{background:#ffe27a;box-shadow:0 0 0 4px #f7bd2e;animation:mrCw .5s .1s}
      @keyframes mrCw{35%{transform:scale(1.06)}65%{transform:scale(.98)}}
      .mrIt{position:absolute;isolation:isolate;width:var(--is);height:var(--is);margin:calc(var(--is) / -2) 0 0 calc(var(--is) / -2);font-size:var(--is);line-height:1}
      .mrIt .e{display:block;width:100%;height:100%}
      /* 들어오기: 과일이 접시마다 위에서 통통 떨어짐 */
      .mrPlate .mrIt{pointer-events:none;animation:mrDrop .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i,0)*110ms + var(--k,0)*45ms + 90ms)}
      @keyframes mrDrop{0%{transform:translateY(-60vh) scale(.85,1.15)}55%{transform:translateY(0) scale(1.18,.78)}75%{transform:translateY(-22%) scale(.95,1.06)}90%{transform:translateY(0) scale(1.04,.96)}}
      .mrPlate .mrIt.jump{animation:jumpA .45s}
      .mrIt.ate::after{opacity:0}
      .tbOn .tbFr.mrF{left:13%}
      @media (max-aspect-ratio:1/1){.tbOn .tbFr.mrF{left:50%}}
      .mrIt.jump{animation:jumpA .45s}
      .mrCnt{position:absolute;bottom:-12px;left:50%;transform:translateX(-50%);min-width:48px;height:48px;border-radius:24px;padding:0 10px;background:#d8432a;color:#fff;font-size:30px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.15);animation:popBig .35s}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "lion" });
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
    ctx.stage.addEventListener("pointerdown", (e) => {
      // 닿는 순간: 접시가 꾹(:active) + 과일 달그락 + 접시 소리
      const b = e.target.closest && e.target.closest(".mrRow .mrPlate");
      if (!b || ctx.solved || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "mrRat");
      KP.audio.note("A5", { inst: "marimba", dur: 0.12, vol: 0.14 });
      KP.audio.note("E6", { inst: "marimba", dur: 0.1, vol: 0.09, when: 0.06 });
    });
    ctx.wrap = U.el("div", "mrWrap");
    ctx.ref = U.el("div", "mrRef");
    ctx.row = U.el("div", "mrRow");
    ctx.wrap.append(ctx.ref, ctx.row);
    ctx.body.appendChild(ctx.wrap);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    ctx.THINGS = [["🍎", "사과"], ["🍓", "딸기"], ["🍪", "쿠키"], ["🍊", "귤"], ["🍩", "도넛"], ["🍇", "포도"], ["🍒", "체리"], ["🧁", "컵케이크"], ["🍌", "바나나"], ["🍑", "복숭아"]];
    ctx.CNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 접시 안 그림 배치 (0~1 좌표). is: 그림 크기(접시 폭 비율) — 그림 칸이 서로 겹치지 않는 각도만 씀 */
  layout(n, is) {
    const U = KP.u;
    if (n === 1) return [[0.5, 0.5]];
    const mid = n > 6 ? 1 : 0; // 7개부터는 가운데 하나
    const m = n - mid;
    const r = n <= 3 ? 0.22 : n <= 6 ? 0.28 : 0.315;
    let best = null;
    for (let k = 0; k < 24; k++) {
      const rot = U.randf(0, Math.PI * 2);
      const pts = mid ? [[0.5, 0.5]] : [];
      for (let i = 0; i < m; i++) pts.push([0.5 + Math.cos(rot + (i / m) * Math.PI * 2) * r, 0.5 + Math.sin(rot + (i / m) * Math.PI * 2) * r]);
      let gap = 1; // 가장 가까운 두 칸 사이 (세로는 접시가 눌려 보이는 만큼 0.86)
      pts.forEach((a, i) => pts.forEach((b, j) => i < j && (gap = Math.min(gap, Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]) * 0.86) - is))));
      if (!best || gap > best.gap) best = { gap, pts };
      if (gap > 0.012) break;
    }
    return best.pts.sort((a, b) => a[1] - b[1]); // 뒤쪽부터 그려 앞의 것이 위로
  },
  /** 접시 하나. 크기 착시가 없도록 한 판의 모든 접시는 같은 그림 크기(가장 많은 접시 기준) */
  plate(n, em, maxN, cls) {
    const m = maxN || n;
    const is = m <= 3 ? 0.27 : m <= 6 ? 0.21 : 0.165;
    let h = "";
    this.layout(n, is).forEach(([x, y], k) => {
      h += '<span class="mrIt tbSh" style="--k:' + k + ";left:" + (x * 100).toFixed(1) + "%;top:" + (47.8 + (y - 0.5) * 95.6).toFixed(1) + "%;--is:calc(var(--ps) * " + is + ')">' + KP.E(em, cls) + "</span>";
    });
    return h;
  },
  /** 센 다음: 사자가 접시의 과일을 하나씩 받아먹고 배가 빵빵 */
  eat(ctx, b, n, Sc) {
    const T = ctx.tb,
      A = KP.audio;
    const its = [...b.querySelectorAll(".mrIt")];
    const step = Math.min(130, 700 / n);
    T.pose("open");
    T.hop();
    const m = T.at(0.54, 0.6);
    its.forEach((it, i) => {
      Sc.at(i * step, () => it.classList.add("ate"));
      T.fly(it.querySelector(".e"), m, { ms: 380, delay: i * step, scale: 0.5, arc: 50, rot: 160, fade: true });
      Sc.at(i * step + 330, () => A.sfx("pop"));
    });
    Sc.at(n * step + 330, () => T.pose("chew"));
    Sc.at(n * step + 800, () => {
      T.pose("full");
      A.sfx("boing");
    });
  },
  /** 틀린 접시: 과일이 하나씩 뛰며 세어 주고 숫자표를 붙임 (1초 안, 두 번째 틀림부터는 더 짧게) */
  tell(ctx, b, n, quick) {
    const U = KP.u,
      A = KP.audio;
    if (ctx.untell) ctx.untell();
    const old = b.querySelector(".mrCnt");
    if (old) old.remove();
    const ts = [],
      step = Math.min(quick ? 80 : 150, (quick ? 380 : 750) / n);
    b.classList.add("cnt");
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 사자가 갸웃
    [...b.querySelectorAll(".mrIt")].forEach((it, i) =>
      ts.push(
        ctx.after(150 + i * step, () => {
          U.replay(it, "jump");
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.18 });
        })
      )
    );
    const tag = () => b.querySelector(".mrCnt") || b.appendChild(U.el("span", "mrCnt", n));
    ts.push(ctx.after(150 + n * step + 40, () => (tag(), (ctx.tb.el.style.rotate = "10deg"))));
    ctx.untell = () => {
      ctx.untell = null;
      ts.forEach(ctx.cancel);
      tag();
      b.classList.remove("cnt");
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(150 + n * step + 650, () => ctx.untell && ctx.untell()));
  },
  /** 정답 뒤: 접시마다 과일을 한 줄로 세워 길이를 대 봄 → 정답 줄(같은 개수 판은 위 접시까지 두 줄)이 반짝 */
  compare(ctx, rows, em, cls) {
    const U = KP.u,
      st = ctx.stage,
      m = Math.max(...rows.map((r) => r.n));
    const old = U.$(".mrCmp", st);
    if (old) old.remove();
    const hz = ctx.tb.el.parentNode.firstChild.offsetHeight;
    // 가로로 누인 줄 / 폰 세로는 위로 쌓은 기둥 — 과일이 더 크게 나오는 쪽
    const W = st.clientWidth * 0.94 - 6,
      H = st.clientHeight - hz - 16,
      sz = (len, wid) => Math.min(len / ((m + 1) * 1.1 + 1.35), wid / (rows.length * 1.28 + 0.7), 92);
    const up = sz(H, W) > sz(W, H),
      ci = up ? sz(H, W) : sz(W, H);
    const c = U.el("div", "mrCmp" + (up ? " up" : ""));
    c.style.setProperty("--ci", Math.floor(ci) + "px");
    const kt = Math.min(60, 380 / m);
    c.style.setProperty("--kt", kt + "ms");
    rows.forEach((r) => {
      const e = U.el("div", "mrCr", '<img alt="" src="assets/play-clay/table/plate-' + r.pl + '.webp">' + KP.E(em, cls).repeat(r.n));
      [...e.querySelectorAll(".e")].forEach((x, k) => x.style.setProperty("--k", k));
      if (r.win) ctx.after(m * kt + 300, () => e.classList.add("win"));
      c.appendChild(e);
    });
    st.appendChild(c);
    ctx.after(m * kt + 300, () => KP.audio.sfx("sparkle"));
    return c;
  },
  /** 접시 위 그림을 하나씩 세기 */
  countUp(ctx, b, n) {
    const U = KP.u;
    [...b.querySelectorAll(".mrIt")].forEach((it, i) =>
      ctx.after(i * 260, () => {
        U.replay(it, "jump");
        KP.audio.note(KP.audio.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.3, vol: 0.26 });
      })
    );
    ctx.after(n * 260 + 100, () => b.appendChild(U.el("span", "mrCnt", n)));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    let [em, name] = U.pick(ctx.THINGS);
    const cls = KP.clayCls([em]); // 점토 그림이 없으면 이 문제는 모두 SVG
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "";
    ctx.untell = null;
    ctx.solved = false;
    U.$$(".mrCmp", ctx.stage).forEach((e) => e.remove());
    const C = ctx.CNT;
    const same = lv === 3 && U.rand(2) === 0;
    ctx.ref.classList.toggle("on", same);
    ctx.tb.el.classList.toggle("mrF", same);
    const three = !same && lv < 3; // 1·2단계: 접시 3개 (위 접시 없음 → 조금 더 크게, 폰 세로는 2+1 줄)
    ctx.stage.classList.toggle("mrBig", three); // 접시 한 줄 판은 사자도 크게
    ctx.row.classList.toggle("three", three || same); // 접시 3개: 폰 세로는 2+1 줄
    ctx.row.classList.toggle("two", !same && !three);
    ctx.wrap.style.setProperty("--psl", same ? "clamp(104px,min(22vw,30vh),220px)" : three ? "clamp(130px,min(27vw,50vh),340px)" : "clamp(150px,min(34vw,54vh),400px)");
    // 세로 화면: 1개 차이 판은 접시 둘을 위아래로(더 크게), 나머지는 2+1 줄
    ctx.wrap.style.setProperty("--psp", same ? "clamp(92px,min(36vw,16vh),230px)" : three ? "clamp(120px,min(42vw,27vh),330px)" : "clamp(150px,min(66vw,29vh),400px)");
    ctx.wrap.style.setProperty("--rs", "clamp(104px,min(22vw,24vh),190px)");
    ctx.wrap.style.setProperty("--rsp", "clamp(96px,min(40vw,17vh),230px)");
    // 자연 음성 클립이 있으면 그 문장, 없으면 이름을 떼어 말하기 ("귤이 더 많은…" → "귤! 더 많은…")
    const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b);
    let list, target, ask, spoken, wrongMsg, rightMsg;
    if (same) {
      const r = 1 + U.rand(5);
      const opts = new Set([r]);
      while (opts.size < 3) opts.add(U.clamp(r + U.pick([-2, -1, 1, 2]), 1, 6));
      list = U.shuffle([...opts]);
      target = r;
      ctx.ref.innerHTML = '<div class="mrPlate">' + this.plate(r, em, Math.max(...list), cls) + "</div>";
      ask = "위 접시랑 똑같은 개수를 찾아요!";
      wrongMsg = (n) => "이 접시는 " + C[n] + " 개예요. 위 접시를 세어 봐요!";
      rightMsg = (n) => "똑같이 " + C[n] + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]; // 칭찬 돌려 쓰기(모두 녹음된 말)
    } else {
      let a, b;
      const many = lv === 1 || U.rand(2) === 0;
      if (lv === 1) {
        // 적은 접시 2개(1~3개, 서로 다름) + 확 많은 접시 1개
        const lows = U.sample([1, 2, 3], 2);
        b = Math.max(...lows) + 3 + U.rand(2);
        list = U.shuffle([...lows, b]);
        target = b;
      } else if (lv === 2) {
        // 세 접시 모두 다른 개수 (a < m < b) — 가운데 접시가 있어 '혼자 다른 접시' 찍기로는 못 맞힘
        a = 1 + U.rand(3);
        const m = a + 1 + U.rand(2);
        b = m + 1 + U.rand(2);
        list = U.shuffle([a, m, b]);
        target = many ? b : a;
      } else {
        a = 3 + U.rand(6);
        b = a + 1;
        list = U.shuffle([a, b]);
        target = many ? b : a;
      }
      const word = many ? "많은" : "적은";
      ask = U.josa(name, "이/가") + " 더 " + word + " 접시를 찾아요!";
      spoken = nat(ask, name + "! 더 " + word + " 접시를 찾아요!");
      wrongMsg = (n) => "이 접시는 " + C[n] + " 개예요. 더 " + word + " 쪽을 찾아봐요!";
      // "이쪽이 더 적어요!"는 클립이 없어 적은 쪽은 "딩동댕!"으로
      rightMsg = (n) => name + " " + C[n] + " 개! " + (many ? "이쪽이 더 많아요!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]);
    }
    ctx.say((same ? "🟰 " : "🍽️ ") + ask, spoken || true);
    const btns = ctx.choices(ctx.row, list, {
      cls: "mrPlate",
      render: (n) => this.plate(n, em, Math.max(...list), cls),
      right: (n) => n === target,
      wrongMsg,
      onRight: async (n, b) => {
        ctx.solved = true;
        if (ctx.untell) ctx.untell();
        self.countUp(ctx, b, n);
        const T = ctx.tb,
          Sc = T.scene(),
          done = n * 260 + 200, // 다 센 때
          t0 = done + 1300; // 긴 판: 대 보기를 본 뒤 사자가 냠냠
        // 다 센 뒤 줄 세워 대 보기 (기다리던 시간 안에서 — 보통 판은 길어지지 않음)
        const PL = ["mint", "pink", "sky"];
        const rows = list.map((v, i) => ({ n: v, pl: PL[i], win: v === n }));
        if (same) rows.unshift({ n: target, pl: "gold", win: true });
        let cmp;
        Sc.at(done, () => (cmp = self.compare(ctx, rows, em, cls)));
        let said;
        ctx.after(n * 260 + 200, () => {
          said = KP.voice.say(rightMsg(n));
          T.pose("wow");
          T.hop();
        });
        ctx.score.add();
        ctx.round++;
        const big = ctx.round % 5 === 0;
        if (T.long(ctx.round)) {
          Sc.at(t0, () => {
            if (cmp) cmp.remove();
            self.eat(ctx, b, n, Sc);
          });
          await Sc.wait(t0 + Math.min(130 * n, 700) + 1450, done);
        } else await Sc.wait(done + 1400, done);
        const sess = ctx._session;
        // 앞 말이 끝나길 기다림(최대 ms) — 그사이 나갔으면 false
        const talked = (ms) => Promise.race([said, ctx.wait(ms)]).then(() => ctx._active && ctx._session === sess);
        if (!(await talked(big ? 3000 : 2400))) return; // 보통 판도 "…이쪽이 더 많아요!" 를 다 들은 뒤 다음 문제 (다음 묻는 말에 잘렸음)
        const ok = await ctx.win({ big, msg: big ? "{부름} 세기 대장!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !big });
        if (ok && (await talked(2000))) self.next(ctx);
      },
    });
    ctx.madeAt = performance.now();
    // 들어오는 장면: 접시마다 과일이 통통(소리 세 번), 사자는 입을 벌리고 폴짝 — 판 시간과 무관한 꾸밈
    list.forEach((_, i) => ctx.after(i * 110 + 360, () => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "marimba", dur: 0.1, vol: 0.09 })));
    ctx.tb.pose("open");
    ctx.tb.hop();
    ctx.after(700, () => ctx.solved || ctx.untell || ctx.tb.pose("wait"));
    let bad = 0;
    btns.forEach((b, i) => !b.dataset.right && b.addEventListener("click", () => ctx.solved || self.tell(ctx, b, list[i], bad++ > 0)));
    ctx.hint(() => btns.find((b) => b.dataset.right), spoken || ask);
  },
});
