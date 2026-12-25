/* 악기 소리 맞추기 — 소리를 듣고 어떤 악기인지 그림 고르기
   - 악기 11가지: 북·피아노·나팔·기타·종·바이올린·피리·마라카스·실로폰·트라이앵글·탬버린
   - 11가지 모두 진짜 악기 녹음(KP.sampler, 출처 assets/sounds/LICENSES.md)으로 들려주고, 못 불러온 악기만 Web Audio 합성음
     (피리 = 리코더, 종 = 교회 종 소리가 나는 튜블러 벨 '딩~동~')
   - 점토 인형극 상자(assets/inst, 코드로 빚어 구움): 커튼 뒤에서 소리가 나고, 맞히면 커튼이 열려 친구가 그 악기를 연주.
     판마다 장면이 다름: 악기가 부풀어 친구가 데구루루 → 깜짝 손님이 톡 나와 함께 춤 → 악기가 통통 튀어 다님 (정답 소리를 들려주는 시간 안에서만 — 기다림은 그대로)
   - 상자 전체가 🔊 다시 듣기 단추, 단계: 보기 3 / 3 / 4개
     (1·2단계는 소리가 비슷한 악기끼리 — 종·트라이앵글·실로폰 / 마라카스·탬버린 / 나팔·피리·바이올린 — 같이 나오지 않게,
      3단계는 같은 묶음 최대 2개까지 — 비슷한 소리 셋이 한 문제에 몰리지 않게)
   - 정답 악기는 최근 3문제와 겹치지 않게. 문제 시작 뒤 🔊를 먼저 누르면 예약된 자동 듣기는 취소(소리 두 번 겹침 방지) */
"use strict";
KP.game({
  id: "inst",
  icon: "🔔",
  name: "악기 소리 맞추기",
  cat: "music",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio,
      SM = KP.sampler;
    const D = "assets/inst/",
      CL = "assets/clay/";
    KP.css("inst", `
      .stage.inOn{background:linear-gradient(rgba(255,250,225,.1),rgba(255,250,225,.1)),url(assets/zoo-bg/bg-E-camp.jpg) 72% 0/cover;--bw:min(84vw,58vh);--cw:calc(var(--bw) * .47)}
      .in-stage{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;position:relative}
      .in-listen{position:relative;width:var(--bw);aspect-ratio:850/720;flex:0 0 auto;font-size:clamp(17px,2.4vw,24px);color:#5b3a86;transition:transform .08s}
      .in-listen::before{content:"";position:absolute;left:0;right:-6%;bottom:-3%;height:13%;background:radial-gradient(closest-side,rgba(40,50,10,.5),rgba(40,50,10,.25) 60%,rgba(40,50,10,0))}
      .in-listen:active{transform:scale(.97,.95) translateY(1%)}
      .in-listen img{pointer-events:none}
      .in-listen>img{position:absolute;inset:0;width:100%;height:100%}
      .in-hole{position:absolute;left:15%;right:15%;top:27%;bottom:17%;overflow:hidden}
      .in-who{position:absolute;left:24%;bottom:-2%;height:88%;aspect-ratio:1;transform:translateX(-50%)}
      .in-who img,.in-ins{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 90%}
      .in-ins{inset:auto;left:44%;bottom:3%;width:auto;height:66%;aspect-ratio:1;object-fit:contain;transform-origin:50% 100%}
      .in-cur{transition:transform .32s cubic-bezier(.4,0,.3,1)}
      .in-cur.l{transform-origin:14% 0}.in-cur.r{transform-origin:86% 0}
      .in-listen.open .in-cur{transform:scaleX(.2)}
      .in-listen.play:not(.open) .in-cur.l{animation:inShL .36s ease-in-out infinite}
      .in-listen.play:not(.open) .in-cur.r{animation:inShR .36s ease-in-out infinite}
      @keyframes inShL{50%{transform:scaleX(1.05) skewX(1.6deg)}}
      @keyframes inShR{50%{transform:scaleX(1.05) skewX(-1.6deg)}}
      .in-listen>span{position:absolute;left:50%;bottom:2.5%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;white-space:nowrap;background:#fff6e2;border-radius:16px;padding:3px 16px 4px 10px;box-shadow:0 4px 0 #d5ae78,3px 7px 6px rgba(60,30,15,.3)}
      .in-listen>span .e{font-size:clamp(26px,4.4vh,38px)}
      .in-listen>.in-note{inset:auto;position:absolute;width:15%;height:auto;left:var(--x);top:8%;pointer-events:none;animation:inNote 1s ease-out forwards;z-index:3}
      .in-try{position:absolute;pointer-events:none;z-index:5;object-fit:contain}
      .inOn .in-ch.tried{opacity:.7}
      .in-who.b{left:80%;visibility:hidden}
      .in-listen.two .in-who.b{visibility:visible}
      .in-listen.two .in-who:not(.b){left:20%}
      .in-listen.two .in-ins{left:29%;height:58%}
      @keyframes inNote{from{transform:translate(-50%,40%) scale(.3);opacity:0}25%{opacity:1}to{transform:translate(calc(-50% + var(--dx)),-120%) rotate(var(--r));opacity:0}}
      .inOn .cwd{bottom:-3%}
      /* 점토 카드: 명암만 있는 판(assets/xylo/slab)을 크림색 위에 */
      .in-ch{flex-direction:column;gap:4px;min-width:clamp(120px,19vw,190px);min-height:clamp(120px,19vw,190px);border-radius:11%;background:url(assets/xylo/slab.webp) 0 0/100% 100% #fff0d2;box-shadow:0 7px 0 #cfa36c,5px 14px 12px rgba(40,50,10,.35);color:#4a3324}
      .in-ch.right{background:url(assets/xylo/slab.webp) 0 0/100% 100% #bfeca6}
      .in-ch:active{transform:translateY(5px) scale(.95);box-shadow:0 2px 0 #cfa36c,2px 5px 6px rgba(40,50,10,.35)}
      .in-ch img{width:clamp(76px,11.4vw,128px);height:clamp(76px,11.4vw,128px);object-fit:contain}
      .in-ch span{font-size:clamp(17px,2.2vw,24px)}
      .in-ch.play{animation:wig .4s 2}
      .inOn .qAns{position:relative;padding-top:14px}
      @media (max-aspect-ratio:1/1){
        .stage.inOn{--bw:min(88vw,42vh);--cw:min(25vw,15vh);background-position:78% 0}
        .inOn .cwd{bottom:calc(var(--bw) * .745);left:var(--p)!important}
        .in-ch{min-width:clamp(120px,40vw,170px);min-height:clamp(110px,16vh,150px)}.in-ch img{width:clamp(82px,10vh,120px);height:clamp(82px,10vh,120px)}
      }
      @media (min-width:700px) and (max-aspect-ratio:1/1){.in-ch{min-width:200px;min-height:200px}}
      @media (orientation:landscape) and (max-height:500px){
        .stage.inOn{--bw:min(60vw,56vh)}
        .in-listen{font-size:15px}
        .in-listen>span{padding:0 10px 1px 6px}
        .in-ch{min-width:104px;min-height:96px}
        .in-ch img{width:64px;height:64px}
        .in-ch span{font-size:15px}
        .qAns{padding:4px 12px 10px}
        .inOn .qAns{padding-top:8px}
      }
    `);
    const pic = (f) => '<img alt="" draggable="false" src="' + f + '.webp">';
    const piano = (n, when = 0) => {
      const f = A.hz(n);
      A.tone(f, { type: "triangle", dur: 1.4, vol: 0.2, attack: 0.004, when });
      A.tone(f * 2, { dur: 0.9, vol: 0.07, when });
      A.tone(f * 3, { dur: 0.5, vol: 0.035, when });
      A.noise({ dur: 0.025, vol: 0.025, lp: 2500, when });
    };
    const brass = (n, dur, when) => {
      const f = A.hz(n);
      A.note(f, { inst: "pad", dur, vol: 0.2, when });
      A.tone(f * 2, { type: "triangle", attack: 0.04, dur: dur + 0.1, vol: 0.07, when });
      A.tone(f * 3, { attack: 0.06, dur: dur * 0.8, vol: 0.035, when });
    };
    // 진짜 악기 녹음이 있으면 그걸로 (sampler.js 의 폴백 방식: 성공하면 true, 아니면 합성음)
    const ok = (k) => SM && SM.ok(k);
    const INSTS = [
      { id: "drum", g: "hit", name: "북", pic: CL + "drum", snd: () => [0, 0.42, 0.84, 1.05].forEach((w, i) => {
        if (ok("drums")) { SM.hit("drums", "kick", { when: w, vol: 0.85 }); if (i > 1) SM.hit("drums", "snare", { when: w, vol: 0.4 }); return; }
        A.kick({ vol: 0.75, when: w }); if (i > 1) A.noise({ dur: 0.15, vol: 0.12, bp: 1600, when: w });
      }), len: 1.6 },
      { id: "piano", g: "keys", name: "피아노", pic: CL + "musical-keyboard", snd: () => ["C4", "E4", "G4", "C5", "G4", "C5"].forEach((n, i) => (ok("piano") ? SM.note("piano", n, { when: i * 0.22, vol: 0.3, dur: 0.9 }) : piano(n, i * 0.22))), len: 2 },
      { id: "trumpet", g: "long", name: "나팔", pic: CL + "trumpet", snd: () => [["G4", 0.16], ["G4", 0.16], ["G4", 0.16], ["C5", 0.8]].reduce((t, [n, d]) => (ok("trumpet") ? SM.note("trumpet", n, { when: t, vol: 0.55, dur: d }) : brass(n, d, t), t + d + 0.06), 0), len: 1.8 },
      { id: "guitar", g: "pluck", name: "기타", pic: CL + "guitar", snd: () => [0, 0.6].forEach((w) => ["C3", "E3", "G3", "C4", "E4"].forEach((n, i) => (ok("guitar") ? SM.note("guitar", n, { when: w + i * 0.035, vol: 0.3, dur: 1.3 }) : A.note(n, { inst: "pluck", dur: 1.4, vol: 0.2, when: w + i * 0.035 })))), len: 2 },
      { id: "bell", g: "metal", name: "종", pic: CL + "bell", snd: () => { if (ok("bell")) { SM.note("bell", "C5", { vol: 0.5 }); SM.note("bell", "G#4", { when: 0.8, vol: 0.45 }); return; } A.note("G4", { inst: "bell", dur: 1.6, vol: 0.32 }); A.note("E4", { inst: "bell", dur: 1.8, vol: 0.32, when: 0.7 }); }, len: 2.6 },
      { id: "violin", g: "long", name: "바이올린", pic: CL + "violin", snd: () => [["E4", 0.6], ["G4", 0.6], ["C5", 1.1]].reduce((t, [n, d]) => { if (ok("violin")) { SM.note("violin", n, { when: t, vol: 0.5, dur: d }); return t + d; } const f = A.hz(n); A.note(f, { inst: "pad", dur: d, vol: 0.2, when: t }); A.tone(f * 2, { type: "triangle", attack: 0.15, dur: d + 0.2, vol: 0.05, when: t }); A.tone(f * 3, { attack: 0.2, dur: d, vol: 0.02, when: t }); return t + d; }, 0), len: 2.4 },
      { id: "flute", g: "long", name: "피리", pic: CL + "flute", snd: () => [["G5", 0.3], ["E5", 0.3], ["C5", 0.6], ["D5", 0.3], ["E5", 0.6]].reduce((t, [n, d]) => { if (ok("recorder")) { SM.note("recorder", n, { when: t, vol: 0.4, dur: d - 0.04 }); return t + d; } A.note(n, { inst: "soft", dur: d + 0.15, vol: 0.24, when: t }); A.noise({ dur: d, vol: 0.02, bp: A.hz(n), q: 4, when: t }); return t + d; }, 0), len: 2.1 },
      { id: "maraca", g: "shake", name: "마라카스", pic: CL + "maracas", snd: () => [0, 0.2, 0.4, 0.5, 0.8, 1.0, 1.2, 1.3].forEach((w, i) => (ok("shaker") ? SM.hit("shaker", i % 2 ? "up" : "down", { when: w, vol: 0.5 }) : A.noise({ dur: 0.1, vol: 0.13, hp: 4500, attack: 0.02, when: w }))), len: 1.6 },
      { id: "xylo", g: "metal", name: "실로폰", pic: D + "xylo", snd: () => ["C5", "D5", "E5", "F5", "G5", "A5", "B5", "C6"].forEach((n, i) => { if (ok("xylo")) return void SM.note("xylo", n, { when: i * 0.11, vol: 0.45 }); const f = A.hz(n); A.note(f, { inst: "marimba", dur: 0.5, vol: 0.28, when: i * 0.11 }); A.tone(f * 4.1, { dur: 0.06, vol: 0.03, when: i * 0.11 }); }), len: 1.4 },
      { id: "tri", g: "metal", name: "트라이앵글", pic: D + "tri", snd: () => [0, 0.8].forEach((w) => { if (ok("tri")) return void SM.hit("tri", "hit", { when: w, vol: 0.75 }); const f = A.hz("E6"); A.note(f, { inst: "bell", dur: 1.6, vol: 0.14, when: w }); A.tone(f * 2.76, { dur: 1.2, vol: 0.035, when: w }); }), len: 2.2 },
      { id: "tamb", g: "shake", name: "탬버린", pic: "assets/drum/tamb", snd: () => [0, 0.3, 0.6, 0.75, 0.9].forEach((w) => { if (ok("tamb")) return void SM.hit("tamb", "hit", { when: w, vol: 0.5 }); for (let k = 0; k < 4; k++) A.noise({ dur: 0.1, vol: 0.09, hp: 6500, when: w + k * 0.025 }); A.noise({ dur: 0.05, vol: 0.06, bp: 900, when: w }); }), len: 1.5 },
    ];

    const stage = U.el("div", "in-stage");
    ctx.stage.classList.add("inOn");
    const bListen = U.btn(
      pic(D + "box-back") + '<div class="in-hole"><div class="in-who"><img alt="" draggable="false"></div><div class="in-who b"><img alt="" draggable="false"></div><img class="in-ins" alt="" draggable="false"></div>' +
        pic(D + "box-curL").replace("<img", '<img class="in-cur l"') + pic(D + "box-curR").replace("<img", '<img class="in-cur r"') + pic(D + "box-front") +
        "<span>" + KP.ui("speaker", "🔊") + "다시 듣기</span>",
      "in-listen"
    );
    const whoIm = U.$(".in-who img", bListen),
      guest = U.$(".in-who.b img", bListen),
      insIm = U.$(".in-ins", bListen);
    const crowd = KP.clayCrowd(ctx, stage, [["rabbit", "--p:15%;left:calc(50% - var(--bw) * .98)"], ["bear", "--p:35%;left:calc(50% - var(--bw) * .7)"], ["dino", "--p:66%;left:calc(50% + var(--bw) * .7)"], ["pig", "--p:86%;left:calc(50% + var(--bw) * .98)"]]);
    stage.appendChild(bListen);
    const BAND = ["lion", "elephant", "dog", "cat"];
    /** 다음에 커튼 뒤에서 나올 친구를 미리 정하고 그림을 풀어 둠 — 커튼이 열리는 순간 그림을 푸느라 멈칫하지 않게 */
    let lastWho = "",
      cast = [];
    function precast() {
      const who = U.pick(BAND.filter((x) => x !== lastWho));
      lastWho = who;
      cast = [who, U.pick(BAND.filter((x) => x !== who))];
      cast.forEach((k) => {
        const im = new Image();
        im.src = CL + "pose/" + k + "-happy.webp";
        if (im.decode) im.decode().catch(() => {});
      });
    }
    /** 소리가 나는 동안 상자 위로 음표 (소리 예약과 따로 — 소리는 이미 나가는 중) */
    let noteTs = [];
    function notes(len) {
      noteTs.forEach(ctx.cancel);
      noteTs = [];
      for (let t = 80, k = 0; t < len * 1000 - 200; t += 360, k++)
        noteTs.push(ctx.after(t, () => {
          const n = U.el("img", "in-note");
          n.alt = "";
          n.src = "assets/drum/note" + (1 + U.rand(4)) + ".webp";
          n.style.setProperty("--x", 25 + Math.random() * 50 + "%");
          n.style.setProperty("--dx", (Math.random() - 0.5) * 90 + "px");
          n.style.setProperty("--r", (Math.random() - 0.5) * 60 + "deg");
          bListen.appendChild(n);
          setTimeout(() => n.remove(), 1000);
          crowd.beat(k);
        }));
    }
    /** 정답: 커튼이 열리고 친구가 악기를 연주. k(판 번호)마다 장면이 다름 */
    function reveal(v, k) {
      const big = k % 3 === 1;
      whoIm.src = CL + "pose/" + cast[0] + "-happy.webp";
      guest.src = CL + "pose/" + cast[1] + "-happy.webp";
      bListen.classList.toggle("two", k % 3 === 2);
      insIm.src = v.pic + ".webp";
      bListen.classList.add("open");
      crowd.cheer();
      if (!whoIm.animate) return;
      const bob = (d) => [{ transform: "none" }, { transform: "translateY(-9%) rotate(" + d + "deg)" }, { transform: "scale(1.05,.93)" }, { transform: "translateY(-9%) rotate(" + -d + "deg)" }, { transform: "none" }];
      if (!big) {
        whoIm.animate(bob(-7), { duration: 520, iterations: 3 });
        if (k % 3 === 2) {
          insIm.animate(bob(9), { duration: 520, iterations: 3 });
          guest.animate([{ transform: "translateY(110%)" }, { transform: "translateY(110%)", offset: 0.25 }, { transform: "translateY(-14%) rotate(10deg)", offset: 0.45 }, { transform: "rotate(-9deg)", offset: 0.62 }, { transform: "translateY(-9%) rotate(9deg)", offset: 0.82 }, { transform: "none" }], { duration: 1500, easing: "ease-out" });
        } else
          insIm.animate([{ transform: "none" }, { transform: "translate(-22%,-34%) rotate(-24deg)", offset: 0.25 }, { transform: "translate(-30%,0) scale(1.14,.82)", offset: 0.4 }, { transform: "translate(12%,-34%) rotate(24deg)", offset: 0.68 }, { transform: "scale(1.14,.82)", offset: 0.86 }, { transform: "none" }], { duration: 1400, easing: "ease-in-out" });
        return;
      }
      insIm.animate([{ transform: "none" }, { transform: "scale(.86,.8)", offset: 0.22 }, { transform: "scale(1.5) rotate(-8deg)", offset: 0.4 }, { transform: "scale(1.42) rotate(8deg)", offset: 0.55 }, { transform: "scale(1.46) rotate(-5deg)", offset: 0.7 }, { transform: "none" }], { duration: 1500, delay: 260, easing: "ease-in-out" });
      whoIm.animate([{ transform: "none" }, { transform: "none", offset: 0.24 }, { transform: "translateX(-42%) rotate(-200deg) scale(.9)", offset: 0.5 }, { transform: "translateX(-40%) rotate(-360deg)", offset: 0.66 }, { transform: "translateY(-14%) rotate(-360deg)", offset: 0.85 }, { transform: "rotate(-360deg)" }], { duration: 1600, delay: 260, easing: "ease-in-out" });
    }
    /** 오답: 고른 악기가 커튼 앞으로 뛰어가 견줘 보고 도리도리 → 제자리 (정답은 안 보여 줌. 1초 안, 누름을 막지 않음) */
    function tryOn(b, v) {
      const im = U.$("img", b);
      if (!im.animate) return;
      const s = ctx.stage.getBoundingClientRect(),
        r = im.getBoundingClientRect(),
        t = bListen.getBoundingClientRect();
      const c = U.el("img", "in-try");
      c.alt = "";
      c.src = v.pic + ".webp";
      Object.assign(c.style, { left: r.left - s.left - ctx.stage.clientLeft + "px", top: r.top - s.top - ctx.stage.clientTop + "px", width: r.width + "px", height: r.height + "px" });
      ctx.stage.appendChild(c);
      const to = "translate(" + Math.round(t.left + t.width / 2 - r.left - r.width / 2) + "px," + Math.round(t.top + t.height * 0.6 - r.top - r.height / 2) + "px)";
      const k = [[0, "none"], [0.22, to + " scale(1.12)"], [0.34, to + " scale(1.15) rotate(-20deg)"], [0.46, to + " scale(1.15) rotate(20deg)"], [0.58, to + " scale(1.15) rotate(-16deg)"], [0.7, to + " scale(1.15) rotate(12deg)"], [0.78, to], [1, "none"]];
      c.animate(k.map(([offset, transform]) => ({ offset, transform })), { duration: 950, easing: "ease-in-out" }).onfinish = () => c.remove();
      crowd.no();
    }
    ctx.reset = () => {
      crowd.reset();
      noteTs.forEach(ctx.cancel);
      bListen.classList.remove("open", "play");
    };
    const ans = U.el("div", "qAns");
    ctx.body.append(stage, ans);
    let answer = null,
      recent = [], // 최근 정답 3개 (같은 악기가 금방 또 나오지 않게)
      playT = 0,
      autoT = 0, // 문제 시작 뒤 자동 듣기 예약
      replayT = 0,
      btns = [];
    function playIt(inst) {
      inst = inst || answer;
      if (!inst) return;
      inst.snd();
      bListen.classList.add("play");
      notes(inst.len);
      ctx.cancel(playT);
      playT = ctx.after(inst.len * 1000, () => bListen.classList.remove("play"));
    }
    ctx.tap(bListen, () => {
      ctx.cancel(autoT); // 자동 듣기 전에 먼저 눌렀으면 자동 듣기는 취소 (두 번 겹쳐 울리지 않게)
      playIt();
    });
    /** 보기 고르기: 1·2단계는 소리 묶음(g)이 서로 다른 악기만 (비슷한 소리끼리 헷갈리지 않게), 3단계는 같은 묶음 최대 2개 */
    function pickOpts(n) {
      const cap = ctx.level >= 3 ? 2 : 1,
        used = { [answer.g]: 1 },
        out = [];
      for (const x of U.shuffle(INSTS.filter((x) => x !== answer))) {
        if (out.length >= n - 1) break;
        if ((used[x.g] || 0) >= cap) continue;
        used[x.g] = (used[x.g] || 0) + 1;
        out.push(x);
      }
      return out;
    }
    function next() {
      const n = [3, 3, 4][ctx.level - 1];
      ctx.cancel(replayT);
      answer = U.pick(INSTS.filter((x) => !recent.includes(x)));
      recent.push(answer);
      if (recent.length > 3) recent.shift();
      bListen.classList.remove("open");
      precast();
      if (ctx.round) crowd.swap();
      const opts = U.shuffle([answer, ...pickOpts(n)]);
      ans.innerHTML = "";
      btns = ctx.choices(ans, opts, {
        cls: "in-ch",
        render: (v) => pic(v.pic) + "<span>" + v.name + "</span>",
        right: (v) => v === answer,
        wrongMsg: (v) => U.josa(v.name, "이/가") + " 아니에요. 다시 들어 볼까요?",
        onRight: async (v, b) => {
          ctx.hint(null);
          ctx.cancel(autoT);
          ctx.cancel(replayT); // 오답 뒤 예약해 둔 '다시 들려주기'가 정답 소리와 겹치지 않게
          b.classList.add("play");
          playIt(v);
          ctx.score.add();
          ctx.round = (ctx.round || 0) + 1;
          reveal(v, ctx.round);
          await ctx.wait(Math.min(1400, v.len * 1000));
          const big = ctx.round % 5 === 0;
          const ok = await ctx.win({ big, msg: big ? "소리 박사!" : U.josa(v.name, "이/가") + " 맞아요!" });
          if (ok) next();
        },
      });
      // 틀리면 정답 소리를 다시 들려주기 — 연달아 틀려도 예약은 하나만 (소리가 겹치지 않게)
      btns.forEach((b, i) => {
        if (!b.dataset.right)
          b.addEventListener("click", (e) => {
            if (KP._ghostTap(e, b)) return; // 다른 곳을 누르던 손가락을 뗀 것 — 새 보기가 저절로 눌리지 않게 (코어 보기와 같은 검사)
            if (KP.celebrating || bListen.classList.contains("open")) return; // 맞힌 뒤 누른 오답은 조용히
            tryOn(b, opts[i]);
            ctx.cancel(replayT);
            ctx.cancel(autoT);
            replayT = ctx.after(1700, () => !KP.celebrating && playIt());
          });
      });
      ctx.say("무슨 악기 소리일까요? 잘 들어 보세요!");
      ctx.cancel(autoT);
      autoT = ctx.after(2300, () => playIt());
      ctx.hint(() => btns.find((b) => b.dataset.right), "소리를 듣고 악기 그림을 눌러요!");
    }
    ctx.next = next;
  },
  start(ctx) {
    // 진짜 악기 녹음 미리 불러오기 (기다리지 않음 — 그사이엔 합성음)
    if (KP.sampler) KP.sampler.load(["drums", "piano", "xylo", "guitar", "tamb", "shaker", "trumpet", "violin", "recorder", "bell", "tri"]);
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.round = 0;
    ctx.reset();
    ctx.next();
  },
  stop(ctx) {
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
