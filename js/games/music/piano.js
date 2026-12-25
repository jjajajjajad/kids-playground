/* 피아노 — 도~도 무지개 건반 8개 (+ 작은 검은 건반, 켜고 끄기)
   - 악기: 피아노(진짜 피아노 녹음, 아직 안 불러왔으면 합성음) / 오르골 / 마림바
   - 점토 방(assets/play-clay/paint 벽) 안 보라색 장난감 피아노(assets/piano/case). 건반은 색·글자를 코드로 칠하고 명암판(assets/xylo/slab)만 얹음
   - 누르면 건반 위로 음표가 날아오르고 피아노 위 인형 합창단(KP.clayCrowd, js/games/_shared/clay-crowd.js)이 들썩, 신나게 칠수록 크게. 소리를 먼저 내고 그림은 그다음
   - 손가락을 건반 위로 쓸면 주르륵(글리산도), 여러 손가락 동시에 OK
   - 🌟 따라 치기: 동요를 고르면 다음에 칠 건반이 반짝 → 누르면 다음 음 → 한 곡 완성 시 축하
     (단계: 음 개수 기준 1단계 약 6~10음 → 2단계 약 절반 → 3단계 끝까지 — partLen, xylo·musicbox 와 같은 코드)
     틀린 건반: 부드러운 '톡' + 칠 건반이 들썩 (벌 없음). 쓸기(글리산도)로 지나간 건반은 소리만 나고 진행엔 안 셈
     (쓸어서 정답을 지나가는 것 방지) — 따라 치기는 콕 눌러야 다음으로. 틀린 횟수가 많으면 열쇠 별 없음
   - 폰 세로 따라 치기: 노래에 필요한 건반까지만 보여 넓게(비행기·나비야·곰 세 마리 5개, 반짝반짝·학교종 6개). 마음대로 칠 땐 8개 */
"use strict";
/* 새 노래 3곡 (2026-12-24) — piano·xylo·realpiano·musicbox 가 같이 씀. 저작권이 끝난 곡의 멜로디만(가사 없음)
   - 징글벨: 제임스 피어폰트 1857년 발표, 1893년 사망 (후렴 뒷절)
   - 기쁨의 노래: 베토벤 9번 교향곡 '환희의 송가', 1824년 초연, 1827년 사망
   - 런던 다리: 작곡자 미상 영국 전래 동요, 19세기에 악보로 출판됨
   모두 도~라 안의 음만 씀 → 건반 8개로 칠 수 있음 */
Object.assign(KP.audio.SONGS, {
  jingle: {
    name: "징글벨",
    notes: [["E4",1],["E4",1],["E4",2],["E4",1],["E4",1],["E4",2],["E4",1],["G4",1],["C4",1.5],["D4",0.5],["E4",4],
            ["F4",1],["F4",1],["F4",1.5],["F4",0.5],["F4",1],["E4",1],["E4",1],["E4",1],["G4",1],["G4",1],["F4",1],["D4",1],["C4",4]],
  },
  joy: {
    name: "기쁨의 노래",
    notes: [["E4",1],["E4",1],["F4",1],["G4",1],["G4",1],["F4",1],["E4",1],["D4",1],["C4",1],["C4",1],["D4",1],["E4",1],["E4",1.5],["D4",0.5],["D4",2],
            ["E4",1],["E4",1],["F4",1],["G4",1],["G4",1],["F4",1],["E4",1],["D4",1],["C4",1],["C4",1],["D4",1],["E4",1],["D4",1.5],["C4",0.5],["C4",2]],
  },
  london: {
    name: "런던 다리",
    notes: [["G4",1.5],["A4",0.5],["G4",1],["F4",1],["E4",1],["F4",1],["G4",2],["D4",1],["E4",1],["F4",2],["E4",1],["F4",1],["G4",2],
            ["G4",1.5],["A4",0.5],["G4",1],["F4",1],["E4",1],["F4",1],["G4",2],["D4",2],["G4",2],["E4",1],["C4",3]],
  },
});
KP.game({
  id: "piano",
  icon: "🎹",
  name: "피아노",
  cat: "music",
  levels: 3,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio,
      SM = KP.sampler;
    KP.css("piano", `
      .pn{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:6px 5px 5px;position:relative;overflow:hidden;background:linear-gradient(rgba(255,244,222,.12),rgba(120,70,40,.18)),url(assets/play-clay/paint/bg.jpg) 50% 6%/100% auto;--cw:min(13vw,23vh);--pd:15px}
      .pn-top{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;flex:0 0 auto;position:relative;z-index:2}
      .pn .btn{background-color:#fff6e2;box-shadow:0 5px 0 #c79a63,3px 9px 8px rgba(60,30,15,.3);border-radius:24px}
      .pn-ib{font-size:clamp(16px,2.2vw,21px);padding:8px 14px;min-height:62px}
      .pn-top,.pn-prog{pointer-events:none}.pn-top>.btn,.pn-prog>.btn{pointer-events:auto}
      .pn-ib .e{font-size:1.5em}
      .pn .pn-ib.sel{background:var(--sun);box-shadow:0 5px 0 #c98f00,0 0 0 4px #fff6e2}
      .pn .pn-song{background:var(--cat);color:#fff;box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000),3px 9px 8px rgba(60,30,15,.3)}
      .pn-choir{flex:0 0 auto;height:clamp(48px,8.5vh,80px);position:relative;pointer-events:none}
      .pn-choir .cwd{bottom:calc(var(--cw) * -.05 - 12px)}
      .pn-prog{flex:0 0 auto;display:none;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;position:relative;z-index:2}
      .pn-prog.on{display:flex}
      .pn-dots{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:min(760px,80vw);background:#fff6e2;border-radius:16px;padding:7px 12px;box-shadow:0 4px 0 #c79a63}
      .pn-dot{width:14px;height:14px;border-radius:50%;background:#ecd9b8;box-shadow:inset 0 2px 2px rgba(90,50,20,.3)}
      .pn-dot.done{background:var(--grass);box-shadow:none}
      .pn-dot.now{background:#ffb81f;transform:scale(1.4);box-shadow:none}
      /* 몸통: 9조각 그림이라 화면 크기가 달라도 테두리 두께가 그대로 */
      .pn-keys{flex:1;min-height:0;position:relative;display:flex;gap:5px;padding:var(--pd);border-radius:22px;box-shadow:0 5px 0 #6b4796,6px 14px 16px rgba(50,25,20,.4)}
      .pn-keys::before{content:"";position:absolute;inset:0;border:calc(var(--pd) + 4px) solid transparent;border-image:url(assets/piano/case.webp) 62 fill / calc(var(--pd) + 4px) stretch}
      .pn-key{--b:26px;flex:1;position:relative;border-radius:16px;background:#fff8e8;box-shadow:0 6px 0 #c9ab84,3px 9px 6px rgba(30,10,30,.45);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:5%;
        font-size:clamp(17px,2.6vw,30px);transition:transform .06s;touch-action:none;will-change:transform} /* 층을 늘 따로 둠 — 누를 때마다 층을 만들었다 없애면 다시 그리느라 다음 누름이 늦어짐 */
      .pn-key::before,.pn-cap::before,.pn-bk::before{content:"";position:absolute;inset:0;border:var(--b) solid transparent;border-image:url(assets/xylo/slab.webp) 44 fill / var(--b) stretch}
      .pn-cap{position:absolute;left:7%;right:7%;bottom:3%;height:36%;border-radius:15px;background:var(--k);--b:24px;box-shadow:0 3px 3px rgba(90,60,40,.3)}
      .pn-tint{position:absolute;inset:0;border-radius:inherit;background:var(--k);opacity:0;transition:opacity .12s;will-change:opacity}
      .pn-key.down .pn-tint{opacity:.42;transition:none}
      .pn-key b{font-weight:400;position:relative;color:#3a2a3a;background:#fffaf0;border-radius:50%;width:2em;height:2em;max-width:88%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -2px 2px rgba(120,80,40,.25),0 2px 3px rgba(60,20,30,.3)}
      .pn-key.down{transform:translateY(6px) scaleY(.985)}
      .pn-key.next{animation:pnNext 1s ease-in-out infinite;z-index:1}
      .pn-key.next::after{content:"";position:absolute;inset:-4px;border-radius:19px;box-shadow:0 0 0 6px #ffe14d,0 0 26px 10px rgba(255,225,77,.85);pointer-events:none}
      @keyframes pnNext{50%{transform:translateY(-6px)}}
      .pn-star{position:absolute;left:0;right:0;text-align:center;top:6%;animation:bob 1s ease-in-out infinite;pointer-events:none}
      .pn-star img{width:min(74%,76px)}
      .pn-bk{--b:16px;position:absolute;top:var(--pd);height:52%;width:calc((100% - var(--pd) * 2) / var(--kn,8) * .58);margin-left:calc((100% - var(--pd) * 2) / var(--kn,8) * -.29);border-radius:10px;background:#544a63;box-shadow:0 6px 0 #2a2233,4px 10px 7px rgba(30,10,30,.45);z-index:2;touch-action:none;display:none;transition:transform .06s;will-change:transform}
      .pn-keys.black .pn-bk{display:block}
      .pn-keys .pn-key.off,.pn-keys.black .pn-bk.off{display:none}
      .pn-bk.down{transform:translateY(4px) scaleY(.98);background:#7b68a4}
      /* 음표 6개를 미리 만들어 두고 돌려 씀 — 누를 때마다 새로 만들지 않음. 자리는 transform 으로만 */
      .pn-note{position:absolute;left:0;top:0;pointer-events:none;width:clamp(38px,5vw,60px);z-index:5;opacity:0}
      .pn-pick{position:absolute;inset:0;z-index:20;background:linear-gradient(rgba(255,243,220,.72),rgba(255,243,220,.72)),url(assets/play-clay/paint/bg.jpg) 50% 20%/cover;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:14px}
      .pn-pick.show{display:flex;animation:enter .3s}
      .pn-pick h3{font-weight:400;font-size:clamp(22px,3.4vw,32px)}
      .pn-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:min(960px,100%)}
      .pn-card{--b:26px;position:relative;background:#fff1d6;border-radius:16px;padding:14px 8px;box-shadow:0 6px 0 #cfa36c,4px 12px 10px rgba(60,30,15,.3);display:flex;flex-direction:column;align-items:center;gap:6px;font-size:clamp(17px,2.4vw,24px);animation:cardIn .4s backwards;animation-delay:calc(var(--i) * 50ms)}
      .pn-card::before{content:"";position:absolute;inset:0;border:var(--b) solid transparent;border-image:url(assets/xylo/slab.webp) 44 fill / var(--b) stretch}
      .pn-card img{width:clamp(56px,9.4vw,104px);position:relative}
      .pn-card span{position:relative}
      .pn-card:active{transform:scale(.96)}
      @media (max-aspect-ratio:1/1){
        .pn{padding:6px 2px 4px;gap:6px;--cw:min(27vw,17vh);--pd:10px;background-size:auto 105%;background-position:18% 0}
        .pn-choir{height:clamp(60px,10vh,100px)}
        .pn-choir .cwd{left:var(--p)!important}
        .pn-keys{gap:3px;border-radius:18px}
        .pn-key{--b:14px;border-radius:9px;font-size:16px;padding-bottom:9%}
        .pn-cap{--b:12px;border-radius:8px;height:26%;left:5%;right:5%;bottom:1.6%}
        .pn-key.next::after{border-radius:12px}
        .pn-ib{padding:6px 10px;min-height:58px;font-size:15px}
        .pn-ib span{display:none}
        .pn-song span{display:inline}
        .pn-top{gap:6px}
        .pn-ib{flex:0 0 auto;min-width:48px}
        .pn-song{padding:6px 12px}
        .pn-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
        .pn-star img{width:92%}
      }
      @media (max-width:560px) and (max-aspect-ratio:1/1){
        .pn-cards{gap:10px}
        .pn-card{padding:8px 6px}
      }
      /* 폰 가로: 제목과 '돌아가기'가 잘리던 것 → 카드를 낮게 */
      @media (orientation:landscape) and (max-height:500px){
        .pn{--cw:88px;--pd:11px;gap:5px}
        .pn-choir{height:50px}
        .pn-choir .cwd{left:var(--p)!important}
        .pn-key{--b:18px;border-radius:12px;padding-bottom:3%;font-size:20px}
        .pn-cap{--b:16px;border-radius:10px;height:44%}
        .pn-pick{gap:8px;padding:6px 10px}
        .pn-pick h3{font-size:20px}
        .pn-cards{gap:8px}
        .pn-card{padding:6px 4px;font-size:15px;gap:2px}
        .pn-card img{width:46px}
      }
    `);
    const KEYS = [
      ["C4", "도", "#ff4f5e"], ["D4", "레", "#ff9a2e"], ["E4", "미", "#f2c200"], ["F4", "파", "#3cc45a"],
      ["G4", "솔", "#2fb6e8"], ["A4", "라", "#3f6cf0"], ["B4", "시", "#8a5cf0"], ["C5", "도", "#ff5fae"],
    ];
    const BLACKS = [["C#4", 1], ["D#4", 2], ["F#4", 4], ["G#4", 5], ["A#4", 6]];
    const CHOIR = [["bear", 5, 9], ["rabbit", 13, 26], ["cat", 20.5, 42], ["dog", 79.5, 58], ["pig", 87, 74], ["dino", 95, 91]]; // [인형, 태블릿 자리%, 폰 자리%]
    const INSTS = [["piano", "🎹", "피아노"], ["bell", "🔔", "오르골"], ["marimba", "🪵", "마림바"]];
    const SONGS = [["twinkle", "star"], ["airplane", "airplane"], ["butterfly", "butterfly"], ["schoolbell", "bell"], ["bears", "bear"], ["jingle", "snowman-without-snow"], ["joy", "sunflower"], ["london", "bus"]]; // 그림은 assets/clay
    const pref = Object.assign({ inst: "piano", black: false }, KP.store.get("piano:prefs", {}));
    const savePref = () => KP.store.set("piano:prefs", pref);

    /* ---------- 소리 ---------- */
    function play(n) {
      const f = A.hz(n);
      if (pref.inst === "piano") {
        if (SM && SM.note("piano", n, { vol: 0.5, dur: 1.5 })) return;
        A.tone(f, { type: "triangle", dur: 1.7, vol: 0.2, attack: 0.004 });
        A.tone(f * 2, { dur: 1.0, vol: 0.07, attack: 0.004 });
        A.tone(f * 3, { dur: 0.55, vol: 0.035, attack: 0.003 });
        A.tone(f * 4.02, { dur: 0.25, vol: 0.018, attack: 0.002 });
        A.noise({ dur: 0.025, vol: 0.025, lp: 2500 });
      } else if (pref.inst === "bell") {
        A.note(f * 2, { inst: "bell", dur: 1.1, vol: 0.24 });
      } else {
        A.note(f, { inst: "marimba", dur: 0.9, vol: 0.34 });
        A.note(f * 2, { inst: "marimba", dur: 0.3, vol: 0.06 });
      }
    }

    /* ---------- 화면 ---------- */
    const wrap = U.el("div", "pn");
    const top = U.el("div", "pn-top");
    const instBtns = INSTS.map(([id, em, name]) => {
      const b = U.btn(KP.E(em, "flat") + "<span>" + name + "</span>", "btn pn-ib");
      ctx.tap(b, () => {
        pref.inst = id;
        savePref();
        markInst();
        U.replay(b, "jump");
        play("C5");
        KP.voice.say(name);
      });
      top.appendChild(b);
      return [id, b];
    });
    const bBlack = U.btn('<i style="display:inline-block;width:.9em;height:1.2em;background:#2a2540;border-radius:0 0 5px 5px;vertical-align:-.2em"></i><span> 검은 건반</span>', "btn pn-ib");
    const bSong = U.btn(KP.ui("follow", "🌟") + "<span>따라 치기</span>", "btn pn-ib pn-song");
    top.append(bBlack, bSong);
    const choir = U.el("div", "pn-choir");
    const crowd = KP.clayCrowd(ctx, choir, CHOIR.map(([sp, t, p]) => [sp, "left:" + t + "%;--p:" + p + "%"]));
    ctx.crowd = crowd;
    const prog = U.el("div", "pn-prog");
    const dots = U.el("div", "pn-dots");
    const bStop = U.btn(KP.ui("close", "✖️") + " 그만", "btn");
    prog.append(dots, bStop);
    const keysEl = U.el("div", "pn-keys");
    const keyEls = KEYS.map(([n, sol, col], i) => {
      const k = U.el("div", "pn-key", '<i class="pn-cap"></i><i class="pn-tint"></i><b>' + sol + "</b>");
      k.style.setProperty("--k", col);
      k.dataset.n = n;
      k.dataset.i = i;
      keysEl.appendChild(k);
      return k;
    });
    const blackEls = BLACKS.map(([n, pos]) => {
      const k = U.el("div", "pn-bk");
      k.style.left = "calc(var(--pd) + (100% - var(--pd) * 2) / var(--kn,8) * " + pos + ")";
      k.dataset.pos = pos;
      k.dataset.n = n;
      keysEl.appendChild(k);
      return k;
    });
    const picker = U.el("div", "pn-pick");
    wrap.append(top, choir, prog, keysEl);
    ctx.body.append(wrap, picker);
    /** 폰 세로 따라 치기: 칠 음 중 가장 높은 건반까지만 (최소 5개) — 건반 폭 39px → 약 55~67px */
    function fitKeys() {
      const narrow = matchMedia("(max-aspect-ratio:1/1) and (max-width:560px)").matches;
      let n = 8;
      if (narrow && follow) n = Math.max(5, ...follow.notes.map(([x]) => KEYS.findIndex((k) => k[0] === x) + 1));
      geo = null;
      keysEl.style.setProperty("--kn", n);
      keyEls.forEach((k, i) => k.classList.toggle("off", i >= n));
      blackEls.forEach((k) => k.classList.toggle("off", +k.dataset.pos >= n));
    }
    addEventListener("resize", () => ctx._active && fitKeys());
    function markInst() {
      instBtns.forEach(([id, b]) => b.classList.toggle("sel", id === pref.inst));
      bBlack.classList.toggle("sel", pref.black);
      keysEl.classList.toggle("black", pref.black);
      geo = null;
    }
    ctx.tap(bBlack, () => {
      pref.black = !pref.black;
      savePref();
      markInst();
      A.sfx(pref.black ? "pick" : "slide");
      KP.voice.say(pref.black ? "검은 건반이 나왔어요" : "검은 건반을 숨겼어요");
    });

    /* ---------- 누르기 (여러 손가락 + 쓸기) ---------- */
    const held = new Map(); // pointerId → key element
    function press(k, slid) {
      const n = k.dataset.n;
      play(n);
      k.classList.add("down");
      const i = k.dataset.i != null ? +k.dataset.i : -1;
      // 음표·합창단은 다음 장면에 한꺼번에 (소리는 이미 나감 — 여러 손가락·쓸기 때 뒤 소리가 앞 그림을 기다리지 않게)
      fxQ.push(k);
      if (!fxRaf) fxRaf = requestAnimationFrame(draw);
      ctx.hint(null);
      if (follow) followPress(i, n, slid);
    }
    const noteEls = [0, 1, 2, 3, 4, 5].map((j) => {
      const nt = U.el("img", "pn-note");
      nt.alt = "";
      nt.src = "assets/drum/note" + (1 + (j % 4)) + ".webp";
      return keysEl.appendChild(nt);
    });
    let fxQ = [],
      fxRaf = 0,
      fxN = 0,
      geo = null; // 건반 자리 — 배치가 바뀔 때만 다시 잼(누를 때마다 재지 않음)
    function draw() {
      fxRaf = 0;
      const q = fxQ;
      fxQ = [];
      if (!geo) geo = new Map([...keyEls, ...blackEls].map((k) => [k, [Math.round(k.offsetLeft + k.offsetWidth / 2), k.offsetTop + 10]]));
      let i = -1;
      q.slice(-4).forEach((k) => {
        const nt = noteEls[fxN++ % noteEls.length],
          [x, y] = geo.get(k);
        i = k.dataset.i != null ? +k.dataset.i : -1;
        if (!nt.animate) return;
        const at = "translate(" + x + "px," + y + "px) ";
        nt.animate([{ transform: at + "translate(-50%,0) scale(.5)", opacity: 1 }, { transform: at + "translate(calc(-50% + " + Math.round((Math.random() - 0.5) * 80) + "px),-170px) scale(1.2) rotate(" + Math.round((Math.random() - 0.5) * 60) + "deg)", opacity: 0 }], { duration: 1100, easing: "ease-out" });
      });
      crowd.hit(i >= 0 ? i : U.rand(CHOIR.length));
    }
    /** 저절로 눌리는 건반 (그림만) */
    function ghost(k, delay) {
      if (!k || !k.animate) return;
      k.animate([{ transform: "none" }, { transform: "translateY(9px) scaleY(.97)", offset: 0.35 }, { transform: "translateY(-5px)", offset: 0.7 }, { transform: "none" }], { duration: 300, delay, easing: "ease-out" });
    }
    function release(k) {
      if (k) k.classList.remove("down");
    }
    const keyAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      return el && el.closest && el.closest(".pn-key,.pn-bk");
    };
    keysEl.addEventListener("pointerdown", (e) => {
      const k = e.target.closest(".pn-key,.pn-bk");
      if (!k) return;
      e.preventDefault();
      A.unlock();
      try {
        k.releasePointerCapture(e.pointerId);
      } catch (_) {}
      held.set(e.pointerId, k);
      press(k);
    });
    keysEl.addEventListener("pointermove", (e) => {
      if (!held.has(e.pointerId)) return;
      const k = keyAt(e.clientX, e.clientY);
      const was = held.get(e.pointerId);
      if (k && k !== was) {
        release(was);
        held.set(e.pointerId, k);
        press(k, true);
      }
    });
    const up = (e) => {
      if (!held.has(e.pointerId)) return;
      release(held.get(e.pointerId));
      held.delete(e.pointerId);
    };
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => keysEl.addEventListener(ev, up));

    /* ---------- 따라 치기 ---------- */
    let follow = null; // {key, notes, idx, wrong}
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
    let playGen = 0; // 노래 완성 마무리(다시 들려주기 → 축하) 세대 — 새 노래를 고르면 옛 마무리 취소
    function startFollow(key) {
      playGen++;
      const song = A.SONGS[key];
      const ph = phrasesOf(song.notes);
      const lv = ctx.level;
      const notes = song.notes.filter(([n]) => n !== "R").slice(0, partLen(song.notes, lv));
      follow = { key, notes, idx: 0, wrong: 0 };
      dots.innerHTML = "";
      notes.forEach(() => dots.appendChild(U.el("span", "pn-dot")));
      prog.classList.add("on");
      picker.classList.remove("show");
      fitKeys();
      ctx.say(song.name + "! 반짝이는 건반을 차례로 눌러요.");
      // 첫 소절을 살짝 들려주고, 바로 반짝이는 건반으로 시작
      A.melody(ph[0], { beat: 0.34, inst: "bell", octave: 1, vol: 0.14, when: 0.6 });
      markNext();
    }
    function markNext(quiet) {
      keyEls.forEach((k) => {
        k.classList.remove("next");
        const st = k.querySelector(".pn-star");
        if (st) st.remove();
      });
      if (!follow) return;
      U.$$(".pn-dot", dots).forEach((d, i) => {
        d.classList.toggle("done", i < follow.idx);
        d.classList.toggle("now", i === follow.idx);
      });
      if (quiet) return;
      const n = follow.notes[follow.idx];
      if (!n) return;
      const k = keyEls.find((x) => x.dataset.n === n[0]);
      if (k) {
        k.classList.add("next");
        k.appendChild(U.el("span", "pn-star", '<img alt="" src="assets/clay/star.webp">'));
        ctx.hint(() => k, "반짝이는 건반을 눌러요!");
      }
    }
    async function followPress(i, n, slid) {
      const want = follow.notes[follow.idx];
      if (!want || KP.celebrating) return;
      if (slid) return; // 쓸면서 지나간 건반은 소리만
      if (n !== want[0]) {
        follow.wrong++;
        ctx._softMiss = (ctx._softMiss || 0) + 1; // 마구 눌러 끝내면 열쇠 별 없음 (1번은 봐줌)
        const k = keyEls.find((x) => x.dataset.n === want[0]);
        crowd.no();
        A.sfx("tap2"); // "아니야, 이쪽" — 부드러운 신호만
        if (k) U.replay(k, "bump");
        if (follow.wrong % 3 === 0) KP.voice.say("반짝이는 건반을 눌러요!");
        if (k) ctx.hint(() => k, "반짝이는 건반을 눌러요!"); // 누를 때 지운 힌트를 다시 걸기 (헷갈려 멈춘 아이에게 도움)
        return;
      }
      follow.wrong = 0;
      follow.idx++;
      if (follow.idx < follow.notes.length) return markNext();
      // 완성!
      markNext(true);
      const f = follow;
      follow = null;
      keyEls.forEach((k) => k.classList.remove("next"));
      ctx.hint(null);
      const song = A.SONGS[f.key];
      KP.voice.say("우와! " + song.name + " 완성!");
      // 친 노래를 들려주되 앞부분만(최대 약 2.5초) — 곡 전체를 다 들려주면 축하까지 너무 오래 기다림
      const back = [];
      let sum = 0;
      for (const nb of f.notes) {
        if (sum + nb[1] * 0.3 > 2.5 && back.length >= 5) break;
        back.push(nb);
        sum += nb[1] * 0.3;
      }
      const gen = ++playGen;
      const len = A.melody(back, { beat: 0.3, inst: "bell", octave: 1, vol: 0.2, when: 0.9 });
      // 피아노가 저절로 눌리며(소리와 같은 박자) 합창단이 한 명씩 폴짝 → 끝에 건반이 주르륵 물결
      let bt = 900;
      back.forEach(([n, b], k) => {
        ctx.after(bt, () => {
          if (gen !== playGen) return;
          ghost(keyEls.find((x) => x.dataset.n === n), 0);
          crowd.sing(k, true);
        });
        bt += b * 300;
      });
      ctx.after(bt - 150, () => {
        if (gen !== playGen) return;
        keyEls.forEach((k, i) => ghost(k, i * 45));
        crowd.cheer();
      });
      await ctx.wait(900 + len * 1000);
      if (gen !== playGen) return; // 그사이 새 노래를 골랐으면 옛 축하는 건너뜀
      prog.classList.remove("on");
      fitKeys(); // 다 쳤으면 건반 8개로 (마음대로 치기)
      const ok = await ctx.win({ big: true, msg: song.name + " 완성!" });
      if (!ok) return;
      crowd.swap();
      ctx.say("또 다른 노래를 쳐 볼까요? 별 단추를 눌러요!");
      ctx.hint(() => bSong, "별 단추를 누르면 노래를 고를 수 있어요!");
    }
    function stopFollow() {
      follow = null;
      fitKeys();
      prog.classList.remove("on");
      markNext(true);
      keyEls.forEach((k) => k.classList.remove("next"));
      U.$$(".pn-star", keysEl).forEach((s) => s.remove());
      ctx.hint(null);
    }
    ctx.tap(bStop, () => {
      A.sfx("back");
      stopFollow();
      ctx.say("마음대로 쳐 봐요!");
    });
    ctx.tap(bSong, () => {
      A.sfx("open");
      picker.innerHTML = "<h3>" + KP.E("🌟") + " 어떤 노래를 칠까요?</h3>";
      const cards = U.el("div", "pn-cards");
      SONGS.forEach(([key, em], i) => {
        const c = U.btn('<img alt="" draggable="false" src="assets/clay/' + em + '.webp"><span>' + A.SONGS[key].name + "</span>", "pn-card");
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

    ctx.init = () => {
      crowd.reset();
      stopFollow();
      picker.classList.remove("show");
      markInst();
    };
    ctx.stopFollow = stopFollow;
  },
  start(ctx) {
    if (KP.sampler) KP.sampler.load(["piano"]); // 진짜 피아노 소리 (기다리지 않음 — 그사이엔 합성음)
    ctx.init();
    // 피아노 칠 때는 배경음악 잠시 끄기
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.say("건반을 눌러 연주해 봐요! 별 단추를 누르면 노래를 따라 칠 수 있어요.");
    ctx.hint(() => ctx.body.querySelector(".pn-key"), "건반을 눌러 봐요!");
  },
  stop(ctx) {
    ctx.stopFollow();
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
