/* 실로폰 — 무지개 실로폰 8음 (도~도)
   - 공원 풀밭(assets/zoo-bg/bg-F) 위 나무판 실로폰. 막대는 색·글자를 코드로 칠하고 명암판(assets/xylo/slab)만 얹음, 뒤에 인형 관객(KP.clayCrowd, js/games/_shared/clay-crowd.js)이 들썩
   - 누른 곳으로 채(말렛)가 날아가 '똑' 치는 애니메이션, 손가락으로 쓸면 주르륵
   - 🌟 따라 치기: 동요를 고르면 칠 막대가 반짝 → 차례로 치면 한 곡 완성 (피아노 따라 치기와 같은 방식, 한 옥타브 위)
     단계: 음 개수 기준 1단계 약 6~10음 → 2단계 약 절반 → 3단계 끝까지(partLen). 틀리면 부드러운 '톡' + 칠 막대가 들썩. 쓸기로 지나간 막대는 진행에 안 셈
   - 🔴 녹음: 누르고 치다가 잠깐(2.5초) 멈추면 저절로 끝나고 바로 들려줌 (채가 혼자 연주) — 그만 단추를 눌러도 됨
     ▶ 듣기(녹음이 있을 때만 보임)로 다시 듣기. 3음 이상일 때만 축하(자유 연주라 열쇠 별은 없음). 듣는 동안 막대를 치면 같이 연주(소리 남)
   - 안내는 "반짝이는 막대를 쳐요!" (새 문장 — 녹음 전엔 기기 목소리)
   - 녹음은 KP.store "xylo:rec" 에 저장 → 다음에 열어도 들을 수 있음 */
"use strict";
KP.game({
  id: "xylo",
  icon: "🎐",
  name: "실로폰",
  cat: "music",
  levels: 3,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("xylo", `
      .xy{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:6px 8px 8px;position:relative;overflow:hidden;background:linear-gradient(rgba(255,250,225,.12),rgba(255,250,225,.12)),url(assets/zoo-bg/bg-F-park.jpg) 50% 12%/100% auto #a9bd72;--cw:min(12vw,19vh)}
      .xy-top{display:flex;gap:12px;justify-content:center;align-items:center;flex:0 0 auto;flex-wrap:wrap;position:relative;z-index:2}
      .xy .btn{background-color:#fff6e2;box-shadow:0 5px 0 #c79a63,3px 9px 8px rgba(40,50,10,.35);border-radius:24px}
      .xy-b{font-size:clamp(18px,2.4vw,24px);min-height:62px;padding:10px 20px}
      .xy-b .e{font-size:1.5em}
      .xy-rec{color:#e0283c}
      .xy .xy-rec.on{background:#e0283c;color:#fff;box-shadow:0 5px 0 #9c1426;animation:xyPulse 1s ease-in-out infinite}
      .xy-top,.xy-prog{pointer-events:none}.xy-top>.btn,.xy-prog>.btn{pointer-events:auto}
      @keyframes xyPulse{50%{transform:scale(1.06)}}
      .xy .xy-play.on{background:var(--grass);color:#fff;box-shadow:0 5px 0 #1d7f45}
      .xy-st{font-size:clamp(17px,2.2vw,22px);color:#5b4030;min-width:3.4em;text-align:center;background:#fff6e2;border-radius:16px;padding:6px 10px}
      .xy-st:empty{visibility:hidden}
      .xy .xy-song{background:var(--cat);color:#fff;box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000),3px 9px 8px rgba(40,50,10,.35)}
      .xy-prog{flex:0 0 auto;display:none;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;position:relative;z-index:2}
      .xy-prog.on{display:flex}
      .xy-dots{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:min(760px,80vw);background:#fff6e2;border-radius:16px;padding:7px 12px;box-shadow:0 4px 0 #c79a63}
      .xy-dot{width:14px;height:14px;border-radius:50%;background:#ecd9b8;box-shadow:inset 0 2px 2px rgba(90,50,20,.3)}
      .xy-dot.done{background:var(--grass);box-shadow:none}
      .xy-dot.now{background:#ffb81f;transform:scale(1.4);box-shadow:none}
      .xy-bar.next{animation:xyNext 1s ease-in-out infinite;z-index:2;box-shadow:0 7px 0 color-mix(in srgb,var(--k) 62%,#40202a),0 0 0 6px #fff36b,0 0 26px 10px rgba(255,235,110,.95)}
      @keyframes xyNext{50%{transform:scale(1.04)}}
      .xy-star{position:absolute;left:50%;top:17%;width:var(--st);height:var(--st);margin-left:calc(var(--st) / -2);--st:min(64px,6vw);pointer-events:none;animation:bob 1s ease-in-out infinite}
      .xy-star img{width:100%;display:block}
      .xy-pick{position:absolute;inset:0;z-index:20;background:linear-gradient(rgba(255,246,226,.7),rgba(255,246,226,.7)),url(assets/zoo-bg/bg-F-park.jpg) 50% 20%/cover;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:14px}
      .xy-pick.show{display:flex;animation:enter .3s}
      .xy-pick h3{font-weight:400;font-size:clamp(22px,3.4vw,32px)}
      .xy-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:min(960px,100%)}
      .xy-card{--b:26px;position:relative;background:#fff1d6;border-radius:16px;padding:14px 8px;box-shadow:0 6px 0 #cfa36c,4px 12px 10px rgba(40,50,10,.3);display:flex;flex-direction:column;align-items:center;gap:6px;font-size:clamp(17px,2.4vw,24px);min-height:90px;justify-content:center;animation:cardIn .4s backwards;animation-delay:calc(var(--i) * 50ms)}
      .xy-card img{width:clamp(56px,9.4vw,104px);position:relative}
      .xy-card span{position:relative}
      .xy-card:active{transform:scale(.96)}
      .xy-b[hidden]{display:none}
      .xy-crowd{position:absolute;left:0;right:0;top:0;height:0;pointer-events:none}
      .xy-crowd .cwd{bottom:calc(var(--cw) * -.26)}
      .xy-hold{flex:1;min-height:0;position:relative;margin-top:16px}
      /* 나무판: 판자 결 + 점토 명암 */
      .xy-board{position:absolute;inset:0;border-radius:20px;background:linear-gradient(rgba(255,240,205,.3),rgba(255,240,205,.3)),url(assets/drum/planks.webp) 50% 0/100% 34% #a5692f;box-shadow:0 7px 0 #8a5526,8px 16px 16px rgba(40,50,10,.45);--b:32px}
      .xy-board::before,.xy-bar i,.xy-rail::before,.xy-card::before{content:"";position:absolute;inset:0;pointer-events:none;border:var(--b) solid transparent;border-image:url(assets/xylo/slab.webp) 44 fill / var(--b) stretch}
      .xy-frame{position:absolute;inset:4% 3%;display:flex;align-items:center;justify-content:space-between;gap:1.6%}
      .xy-rail{position:absolute;left:1.5%;right:1.5%;height:7%;border-radius:14px;background:#b0703a;box-shadow:0 5px 5px rgba(60,30,10,.45);--b:20px}
      .xy-bar{position:relative;flex:1;border-radius:16px;background:var(--k);--b:26px;box-shadow:0 7px 0 color-mix(in srgb,var(--k) 62%,#40202a),5px 14px 8px rgba(60,30,10,.4);display:flex;align-items:flex-end;justify-content:center;padding-bottom:14%;
        font-size:clamp(17px,2.6vw,30px);touch-action:none;will-change:transform} /* 층을 늘 따로 둠 — 칠 때마다 층을 새로 만들면 다음 누름이 늦어짐 */
      .xy-bar b{font-weight:400;position:relative;color:#3a2a3a;background:#fffaf0;border-radius:50%;width:2em;height:2em;max-width:88%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -2px 2px rgba(120,80,40,.25),0 2px 3px rgba(60,20,30,.3)}
      .xy-bar::before,.xy-bar::after{content:"";position:absolute;left:50%;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:url(assets/xylo/peg.webp) 0 0/100% 100%;box-shadow:2px 3px 3px rgba(40,10,20,.4)}
      .xy-bar::before{top:9%}.xy-bar::after{bottom:4%}
      /* 물결·음표는 미리 만들어 둔 것을 돌려 씀(누를 때마다 새로 만들지 않음). 자리는 transform 으로만 */
      .xy-ring,.xy-note{position:absolute;left:0;top:0;pointer-events:none;opacity:0;will-change:transform,opacity}
      .xy-ring{border-radius:50%;border:6px solid #fff8dc;width:var(--rs,90px);height:var(--rs,90px);z-index:3}
      .xy-mallet{position:absolute;left:0;top:0;width:clamp(88px,11.5vw,150px);aspect-ratio:1;z-index:4;pointer-events:none;transform-origin:85% 85%;will-change:transform}
      .xy-note{width:clamp(38px,5vw,60px);z-index:5}
      @media (max-aspect-ratio:1/1){
        .xy{--cw:min(25vw,15vh);background-size:auto 60%;background-position:32% 0}
        .xy-crowd .cwd{left:var(--p)!important;bottom:calc(var(--cw) * -.08 - 8px)}
        .xy-hold{margin-top:calc(var(--cw) * .42)}
        .xy-board{background-size:100% 100%,100% 12%}
        .xy-frame{flex-direction:column;inset:1.8% 4% 2.4%;gap:1%}
        .xy-rail{top:1%;bottom:1%;width:9%;height:auto;left:auto;right:auto}
        .xy-bar{align-items:center;justify-content:center;padding:0;--b:20px}
        .xy-bar::before,.xy-bar::after{top:50%;bottom:auto;margin:-9px 0 0;width:18px;height:18px;left:4%}
        .xy-bar::after{left:auto;right:4%}
        .xy-b{min-height:64px;padding:8px 14px;font-size:17px}
        .xy-top{gap:8px}
        .xy-star{--st:min(46px,6vh);top:50%;left:27%;margin-top:calc(var(--st) / -2)}
        .xy-prog{gap:8px;flex-wrap:nowrap}
        .xy-dots{gap:3px;max-width:62vw}
        .xy-dot{width:11px;height:11px}
        .xy-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
        .xy-card img{width:52px}
      }
      @media (orientation:landscape) and (max-height:500px){
        .xy{--cw:104px;gap:8px}
        .xy-hold{margin-top:0}
        .xy-crowd .cwd{bottom:calc(var(--cw) * -.08 - 8px)}
        .xy-b{min-height:64px;padding:6px 14px;font-size:16px}
        .xy-bar{align-items:center;padding-bottom:0;font-size:20px;--b:20px} /* 막대가 낮아 글자가 위 못에 겹침 → 가운데로 */
        .xy-bar::before,.xy-bar::after{width:14px;height:14px;margin-left:-7px}
        .xy-star{--st:34px;top:16%}
        .xy-cards{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
        .xy-pick{gap:8px;padding:6px 10px}
        .xy-pick h3{font-size:20px}
        .xy-card{padding:6px 4px;font-size:15px;gap:2px;min-height:0}
        .xy-card img{width:46px}
      }
    `);
    const BARS = [
      ["C5", "도", "#ff4f5e"], ["D5", "레", "#ff9a2e"], ["E5", "미", "#f5c400"], ["F5", "파", "#3cc45a"],
      ["G5", "솔", "#22b5d8"], ["A5", "라", "#3f6cf0"], ["B5", "시", "#8a5cf0"], ["C6", "도", "#ff5fae"],
    ];

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "xy");
    const top = U.el("div", "xy-top");
    const bSong = U.btn(KP.ui("follow", "🌟") + " 따라 치기", "btn xy-b xy-song");
    const bRec = U.btn(KP.ui("record", "🔴") + " 녹음", "btn xy-b xy-rec");
    const bPlay = U.btn(KP.ui("next", "▶️") + " 듣기", "btn xy-b xy-play");
    const st = U.el("div", "xy-st");
    top.append(bSong, bRec, bPlay, st);
    const prog = U.el("div", "xy-prog");
    const dots = U.el("div", "xy-dots");
    const bStop = U.btn(KP.ui("close", "✖️") + " 그만", "btn xy-b");
    prog.append(dots, bStop);
    const picker = U.el("div", "xy-pick");
    const board = U.el("div", "xy-board");
    const frame = U.el("div", "xy-frame");
    const rail1 = U.el("div", "xy-rail"),
      rail2 = U.el("div", "xy-rail");
    const mallet = U.el("img", "xy-mallet");
    mallet.alt = "";
    mallet.src = "assets/xylo/mallet.webp";
    board.append(rail1, rail2, frame, mallet);
    // 관객은 나무판 뒤에 서 있음 (판보다 먼저 넣어 발이 가려짐)
    const hold = U.el("div", "xy-hold"),
      crowdBox = U.el("div", "xy-crowd");
    hold.append(crowdBox, board);
    const crowd = KP.clayCrowd(ctx, crowdBox, [["lion", 6, 11], ["rabbit", 16, 31], ["elephant", 26, 50], ["cat", 74, 69], ["dog", 84, 89], ["pig", 94, 130]].map(([sp, t, p]) => [sp, "left:" + t + "%;--p:" + p + "%"]));
    wrap.append(top, prog, hold);
    ctx.body.append(wrap, picker);
    const bars = BARS.map(([n, sol, col], i) => {
      const b = U.el("div", "xy-bar", "<i></i><b>" + sol + '</b>');
      b.style.setProperty("--k", col);
      b.dataset.i = i;
      frame.appendChild(b);
      return b;
    });
    // 물결 4개·음표 6개를 돌려 씀
    const rings = [0, 1, 2, 3].map(() => board.appendChild(U.el("div", "xy-ring")));
    const noteEls = [0, 1, 2, 3, 4, 5].map((k) => {
      const n = U.el("img", "xy-note");
      n.alt = "";
      n.src = "assets/drum/note" + (1 + (k % 4)) + ".webp";
      return board.appendChild(n);
    });
    let fxN = 0,
      geo = null; // 판·막대 자리 — 배치가 바뀔 때만 다시 잼(누를 때마다 재지 않음)
    function measure() {
      const br = board.getBoundingClientRect();
      geo = { l: br.left, t: br.top, w: board.clientWidth, mw: mallet.offsetWidth, bars: bars.map((b) => b.getBoundingClientRect()) };
      const r = geo.bars[0];
      board.style.setProperty("--rs", Math.round(Math.min(r.width, r.height) * 0.9) + "px");
      return geo;
    }
    function layout() {
      geo = null;
      const port = matchMedia("(max-aspect-ratio:1/1)").matches;
      bars.forEach((b, i) => {
        const s = 96 - i * 4.6 + "%";
        b.style.height = port ? "" : s;
        b.style.width = port ? s : "";
        b.style.alignSelf = "center";
      });
      if (port) {
        rail1.style.cssText = "left:24%;";
        rail2.style.cssText = "right:24%;";
      } else {
        rail1.style.cssText = "top:22%;";
        rail2.style.cssText = "bottom:22%;";
      }
      restMallet();
    }
    // 채: 자리 옮기기와 '똑' 치기를 움직임 하나로 (층이 겹치면 저가 태블릿에서 다음 누름이 늦어짐)
    let mx = 0,
      my = 0;
    const at = (x, y, rot, s) => "translate(" + x + "px," + y + "px) translate(-16%,-16%) rotate(" + rot + "deg)" + (s ? " scale(" + s + ")" : "");
    function mv(x, y, strike) {
      const px = mx,
        py = my;
      mx = Math.round(x);
      my = Math.round(y);
      mallet.style.transform = at(mx, my, -20);
      if (!mallet.animate) return;
      if (strike) mallet.animate([{ transform: at(px, py, -30) }, { transform: at(mx, my, -46), offset: 0.3 }, { transform: at(mx, my, 4), offset: 0.6 }, { transform: at(mx, my, -20) }], { duration: 240, easing: "ease-out" });
      else mallet.animate([{ transform: at(px, py, -20) }, { transform: at(mx, my, -20) }], { duration: 220, easing: "ease-out" });
    }
    function restMallet() {
      const g = geo || measure();
      mv(g.w - g.mw * 0.96, g.mw * 0.06);
    }
    addEventListener("resize", () => ctx._active && layout());

    /* ---------- 치기 ---------- */
    function sound(i) {
      if (KP.sampler && KP.sampler.note("xylo", BARS[i][0], { vol: 0.5 })) return; // 진짜 실로폰 녹음
      const f = A.hz(BARS[i][0]);
      A.note(f, { inst: "marimba", dur: 0.8, vol: 0.3 });
      A.tone(f * 3, { dur: 0.16, vol: 0.04 });
      A.tone(f * 4.1, { dur: 0.08, vol: 0.035 });
    }
    /* 소리를 가장 먼저 — 그림은 다음 장면에 한꺼번에 (연타·여러 손가락 때 뒤 소리가 앞 그림을 기다리지 않게) */
    let fxQ = [],
      fxRaf = 0;
    function hit(i, x, y) {
      sound(i);
      fxQ.push(i, x, y);
      if (!fxRaf) fxRaf = requestAnimationFrame(draw);
    }
    function draw() {
      fxRaf = 0;
      const q = fxQ,
        g = geo || measure();
      fxQ = [];
      for (let k = Math.max(0, q.length - 12); k < q.length; k += 3) {
        const i = q[k],
          b = bars[i],
          r = g.bars[i],
          last = k === q.length - 3;
        const lx = Math.round((q[k + 1] == null ? r.left + r.width / 2 : q[k + 1]) - g.l),
          ly = Math.round((q[k + 2] == null ? r.top + r.height * 0.45 : q[k + 2]) - g.t);
        if (last) mv(lx, ly, true);
        if (!b.animate) continue;
        b.animate([{ transform: "none" }, { transform: "translateY(6px) scale(.97)", offset: 0.3 }, { transform: "translateY(-2px)", offset: 0.7 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
        const at2 = "translate(" + lx + "px," + ly + "px) translate(-50%,-50%) ";
        rings[fxN % 4].animate([{ transform: at2 + "scale(.2)", opacity: 1 }, { transform: at2 + "scale(1.6)", opacity: 0 }], { duration: 600, easing: "ease-out" });
        noteEls[fxN % 6].animate([{ transform: at2 + "scale(.5)", opacity: 1 }, { transform: at2 + "translateY(-130%) scale(1.2)", opacity: 0 }], { duration: 1000, easing: "ease-out" });
        fxN++;
      }
      crowd.hit(q[q.length - 3]);
      ctx.cancel(restT);
      restT = ctx.after(1400, restMallet);
    }
    let restT = 0;
    const held = new Map();
    function userHit(i, x, y, slid) {
      hit(i, x, y);
      if (playing) return; // 내 녹음을 듣는 동안 쳐도 소리가 남 (같이 연주 — 재생·축하는 그대로 이어 감, 녹음엔 안 들어감)
      ctx.hint(null);
      if (follow) return followHit(i, slid);
      if (rec) {
        const t = performance.now() - rec.t0;
        rec.list.push([i, Math.round(t)]);
        st.innerHTML = KP.E("🎵") + " " + rec.list.length;
        if (rec.list.length >= 150 || t > 45000) return stopRec();
        // 잠깐 멈추면 저절로 녹음 끝 → 바로 들려주기 ('그만'을 몰라도 됨)
        ctx.cancel(rec.quietT);
        rec.quietT = ctx.after(2500, () => rec && stopRec());
      }
    }
    frame.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(".xy-bar");
      if (!b) {
        // 막대 사이·나무 틀을 눌러도 '톡' 나무 소리, 그대로 밀면 막대가 울림 (막대를 누른 길은 그대로 — 소리 지연 변화 없음)
        A.unlock();
        A.sfx("tick");
        held.set(e.pointerId, null);
        return;
      }
      e.preventDefault();
      A.unlock();
      try {
        b.releasePointerCapture(e.pointerId);
      } catch (_) {}
      held.set(e.pointerId, b);
      userHit(+b.dataset.i, e.clientX, e.clientY);
    });
    frame.addEventListener("pointermove", (e) => {
      if (!held.has(e.pointerId)) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const b = el && el.closest && el.closest(".xy-bar");
      if (b && b !== held.get(e.pointerId)) {
        held.set(e.pointerId, b);
        userHit(+b.dataset.i, e.clientX, e.clientY, true);
      }
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => frame.addEventListener(ev, (e) => held.delete(e.pointerId)));

    /* ---------- 녹음 · 재생 ---------- */
    let rec = null,
      playing = false,
      saved = KP.store.get("xylo:rec", []);
    function showPlayBtn() {
      bPlay.hidden = !saved.length;
    }
    /** 녹음 끝 → 저장하고 바로 들려줌 (quiet: 화면을 나갈 때 — 저장만) */
    function stopRec(quiet) {
      if (!rec) return;
      const list = rec.list;
      ctx.cancel(rec.quietT);
      rec = null;
      bRec.classList.remove("on");
      bRec.innerHTML = KP.ui("record", "🔴") + " 녹음";
      if (list.length) {
        saved = list;
        KP.store.set("xylo:rec", saved);
        st.innerHTML = KP.E("💾") + " " + list.length;
        showPlayBtn();
        if (quiet) return;
        A.sfx("pop");
        KP.voice.say("내가 친 노래를 들어 봐요!");
        ctx.after(1600, () => !rec && !playing && !follow && playBack());
      } else {
        st.textContent = "";
        if (!quiet) KP.voice.say("녹음을 그만했어요.");
      }
    }
    ctx.tap(bRec, () => {
      if (playing) stopPlay();
      if (follow) stopFollow();
      if (rec) return stopRec();
      playGen++; // 앞 노래 완성 마무리(채가 다시 쳐 주기·축하)가 남아 있으면 취소
      rec = { t0: performance.now(), list: [], quietT: 0 };
      bRec.classList.add("on");
      bRec.innerHTML = KP.ui("stop", "⏹️") + " 그만";
      st.innerHTML = KP.E("🎵") + " 0";
      A.note("A5", { inst: "bell", dur: 0.3, vol: 0.15 });
      KP.voice.say("녹음 시작! 실로폰을 쳐 봐요.");
      // 아무것도 안 치면 20초 뒤 조용히 끝 (녹음 단추가 계속 깜빡이지 않게)
      const me = rec;
      ctx.after(20000, () => rec === me && !rec.list.length && stopRec());
      ctx.hint(() => bars[0], "실로폰을 쳐 봐요!");
    });
    let playGen = 0;
    function stopPlay() {
      playing = false;
      playGen++;
      bPlay.classList.remove("on");
      bPlay.innerHTML = KP.ui("next", "▶️") + " 듣기";
    }
    ctx.tap(bPlay, () => {
      if (rec) return stopRec(); // 녹음 중이면 끝내고 바로 들려줌
      if (playing) {
        stopPlay();
        return;
      }
      if (follow) stopFollow();
      playBack();
    });
    function playBack() {
      if (!saved.length) {
        U.replay(bPlay, "wrong");
        KP.voice.say("먼저 빨간 녹음 단추를 누르고 연주해 봐요!");
        ctx.hint(() => bRec, "빨간 녹음 단추를 눌러요!");
        return;
      }
      playing = true;
      const gen = ++playGen;
      bPlay.classList.add("on");
      bPlay.innerHTML = KP.ui("stop", "⏹️") + " 그만";
      ctx.hint(null);
      const t0 = saved[0][1];
      saved.forEach(([i, t]) => ctx.after(t - t0 + 250, () => gen === playGen && hit(i)));
      const end = saved[saved.length - 1][1] - t0 + 1300;
      const n = saved.length;
      ctx.after(end, async () => {
        if (gen !== playGen) return;
        stopPlay();
        if (n < 3) {
          // 한두 음은 축하 없이 칭찬만 (1음 녹음으로 축하·별 받는 것 방지)
          KP.voice.say("멋진 연주예요!");
          ctx.say("또 녹음해 볼까요? 빨간 단추를 눌러요!", false);
          return;
        }
        ctx.noStar ? ctx.noStar() : (ctx._fewChoice = true); // 자유 연주 → 열쇠 별 제외
        // 녹음 자유 연주 축하는 '따라 치기' 단계(lvl/streak)에 넣지 않음
        const ok = await ctx.win({ msg: "멋진 연주예요!", noLevel: true });
        if (ok) ctx.say("또 녹음해 볼까요? 빨간 단추를 눌러요!");
      });
    }

    /* ---------- 따라 치기 (piano.js 의 따라 치기와 같은 방식) ---------- */
    const SONGS = [["twinkle", "star"], ["airplane", "airplane"], ["butterfly", "butterfly"], ["schoolbell", "bell"], ["bears", "bear"], ["jingle", "snowman-without-snow"], ["joy", "sunflower"], ["london", "bus"]]; // 그림은 assets/clay, 뒤 3곡은 piano.js 에 있음
    /** 실로폰은 '막대' — 새 문장(tools/out/new-voice/xylo.txt). 녹음 전에는 기기 목소리로 말함 */
    const TAP_LIT = "반짝이는 막대를 쳐요!";
    let follow = null; // {key, seq:[막대 번호], len:[박], idx, wrong}
    function phrasesOf(notes) {
      const out = [];
      let cur = [];
      notes.forEach(([n, b]) => {
        if (n !== "R") cur.push([n, b]);
        if (b >= 2 || n === "R") {
          if (cur.length) out.push(cur);
          cur = [];
        }
      });
      if (cur.length) out.push(cur);
      return out;
    }
    /** 단계별 칠 음 개수(음 개수 기준) — 1단계 약 6~10음 < 2단계 약 절반 < 3단계 끝까지.
        목표 근처(±3음)에서 긴 음·쉼표 뒤를 골라 끊음 (piano·xylo·musicbox 같은 방식) */
    function partLen(list, lv) {
      const seq = []; // 쉼표 뺀 음마다 '뒤에 쉬는 길이'
      list.forEach(([n, b]) => {
        if (n === "R") {
          if (seq.length) seq[seq.length - 1] += b + 1; // 쉼표 앞은 더 좋은 끊는 자리
        } else seq.push(b);
      });
      const N = seq.length;
      if (lv >= 3 || N < 8) return N;
      const cut = (t, lo, hi) => {
        let best = Math.max(lo, Math.min(hi, t)),
          bs = -1e9;
        for (let c = Math.max(lo, t - 3); c <= Math.min(hi, t + 3); c++) {
          const s = seq[c - 1] * 2 - Math.abs(c - t) * 0.6;
          if (s > bs) {
            bs = s;
            best = c;
          }
        }
        return best;
      };
      const c1 = cut(Math.max(6, Math.min(10, Math.round(N * 0.3))), 4, N - 4);
      if (lv === 1) return c1;
      return cut(Math.round(N * 0.5), c1 + 3, N - 2);
    }
    /** 동요(도4~도5)를 실로폰(도5~도6)으로 한 옥타브 올려 막대 번호로 */
    const barOf = (n) => BARS.findIndex((b) => A.midiOf(b[0]) === A.midiOf(n) + 12);
    function startFollow(key) {
      playGen++; // 앞 노래 완성 마무리가 남아 있으면 취소 (새 노래 도중에 옛 축하가 끼어들지 않게)
      const song = A.SONGS[key];
      const ph = phrasesOf(song.notes);
      const lv = ctx.level;
      const notes = song.notes.filter(([n]) => n !== "R").slice(0, partLen(song.notes, lv)).filter(([n]) => barOf(n) >= 0);
      follow = { key, seq: notes.map(([n]) => barOf(n)), len: notes.map(([, b]) => b), idx: 0, wrong: 0 };
      dots.innerHTML = "";
      follow.seq.forEach(() => dots.appendChild(U.el("span", "xy-dot")));
      prog.classList.add("on");
      picker.classList.remove("show");
      requestAnimationFrame(layout);
      ctx.say(song.name + "! " + TAP_LIT);
      // 첫 소절을 살짝 들려주고 바로 시작
      A.melody(ph[0], { beat: 0.34, inst: "marimba", octave: 1, vol: 0.16, when: 0.6 });
      markNext();
    }
    function markNext(quiet) {
      bars.forEach((b) => b.classList.remove("next"));
      U.$$(".xy-star", frame).forEach((x) => x.remove());
      if (!follow) return;
      U.$$(".xy-dot", dots).forEach((d, i) => {
        d.classList.toggle("done", i < follow.idx);
        d.classList.toggle("now", i === follow.idx);
      });
      if (quiet) return;
      const b = bars[follow.seq[follow.idx]];
      if (!b) return;
      b.classList.add("next");
      b.appendChild(U.el("span", "xy-star", '<img alt="" src="assets/clay/star.webp">'));
      ctx.hint(() => b, TAP_LIT);
    }
    async function followHit(i, slid) {
      if (!follow || KP.celebrating || slid) return; // 쓸면서 지나간 막대는 소리만
      const want = follow.seq[follow.idx];
      if (want == null) return;
      if (i !== want) {
        follow.wrong++;
        ctx._softMiss = (ctx._softMiss || 0) + 1; // 마구 쳐서 끝내면 열쇠 별 없음 (1번은 봐줌)
        crowd.no();
        A.sfx("tap2");
        U.replay(bars[want], "bump");
        if (follow.wrong % 3 === 0) KP.voice.say(TAP_LIT);
        ctx.hint(() => bars[want], TAP_LIT); // 누를 때 지운 힌트를 다시 걸기
        return;
      }
      follow.wrong = 0;
      follow.idx++;
      if (follow.idx < follow.seq.length) return markNext();
      // 완성!
      markNext(true);
      const f = follow;
      follow = null;
      bars.forEach((b) => b.classList.remove("next"));
      ctx.hint(null);
      const song = A.SONGS[f.key];
      KP.voice.say("우와! " + song.name + " 완성!");
      // 친 노래 앞부분(최대 약 2.5초)을 채가 혼자 다시 쳐 줌
      let t = 900;
      const gen = ++playGen;
      for (let k = 0; k < f.seq.length && t < 3400; k++) {
        const bi = f.seq[k];
        ctx.after(t, () => gen === playGen && hit(bi));
        t += f.len[k] * 300;
      }
      // 끝: 막대가 주르륵 물결, 채는 신나서 빙그르르 (기다림은 그대로)
      ctx.after(t, () => {
        if (gen !== playGen || !mallet.animate) return;
        crowd.cheer();
        mallet.animate([{ transform: at(mx, my, -20) }, { transform: at(mx, my - 60, 200, 1.15), offset: 0.55 }, { transform: at(mx, my, 340) }], { duration: 800, easing: "ease-in-out" });
        bars.forEach((b, i) => b.animate([{ transform: "none" }, { transform: "translateY(-12px) rotate(" + (i % 2 ? 2 : -2) + "deg)", offset: 0.4 }, { transform: "translateY(4px)", offset: 0.75 }, { transform: "none" }], { duration: 340, delay: i * 45, easing: "ease-out" }));
      });
      await ctx.wait(t + 500);
      if (gen !== playGen) return;
      prog.classList.remove("on");
      requestAnimationFrame(layout);
      const ok = await ctx.win({ big: true, msg: song.name + " 완성!" });
      if (!ok) return;
      crowd.swap();
      ctx.say("또 다른 노래를 쳐 볼까요? 별 단추를 눌러요!");
      ctx.hint(() => bSong, "별 단추를 누르면 노래를 고를 수 있어요!");
    }
    function stopFollow() {
      follow = null;
      prog.classList.remove("on");
      markNext(true);
      ctx.hint(null);
      requestAnimationFrame(layout);
    }
    ctx.tap(bStop, () => {
      A.sfx("back");
      stopFollow();
      ctx.say("마음대로 쳐 봐요!");
    });
    ctx.tap(bSong, () => {
      if (rec) stopRec(true);
      if (playing) stopPlay();
      A.sfx("open");
      picker.innerHTML = "<h3>" + KP.E("🌟") + " 어떤 노래를 칠까요?</h3>";
      const cards = U.el("div", "xy-cards");
      SONGS.forEach(([key, em], i) => {
        const c = U.btn('<img alt="" draggable="false" src="assets/clay/' + em + '.webp"><span>' + A.SONGS[key].name + "</span>", "xy-card");
        c.style.setProperty("--i", i);
        ctx.tap(c, () => {
          A.sfx("select");
          startFollow(key);
        });
        cards.appendChild(c);
      });
      const close = U.btn(KP.ui("undo", "↩️") + " 돌아가기", "btn");
      ctx.tap(close, () => picker.classList.remove("show"));
      picker.append(cards, close);
      picker.classList.add("show");
      KP.voice.say("어떤 노래를 칠까요?");
    });

    ctx.stopRec = stopRec;
    ctx.stopFollow = stopFollow;
    ctx.init = () => {
      crowd.reset();
      if (rec) stopRec(true);
      stopPlay();
      stopFollow();
      picker.classList.remove("show");
      saved = KP.store.get("xylo:rec", []);
      st.innerHTML = saved.length ? KP.E("💾") + " " + saved.length : "";
      showPlayBtn();
      requestAnimationFrame(layout);
    };
  },
  start(ctx) {
    if (KP.sampler) KP.sampler.load(["xylo"]); // 기다리지 않음 — 그사이엔 합성음
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.init();
    ctx.say("실로폰을 똑똑 쳐 봐요! 별 단추를 누르면 노래를 따라 칠 수 있어요.");
    ctx.hint(() => ctx.body.querySelector(".xy-bar"), "실로폰을 쳐 봐요!");
  },
  stop(ctx) {
    ctx.stopRec(true);
    ctx.stopFollow();
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
