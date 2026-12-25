/* 동물 소리 — 농장·정글·바다·하늘에 사는 친구를 누르면 제 소리의 박자에 맞춰 움직이며 이름과 울음소리를 들려줘요.
   (자유 탐색, 퀴즈 아님 — 단계 없음, '듣고 고르기' 퀴즈는 소리 듣고 찾기(listen)가 맡음)
   위쪽 버튼으로 사는 곳별로 나눠 보기('모두'는 네 곳을 위아래로 이어 붙인 긴 마을). 목표: 탭마다 '만난 수/전체' 표시,
   한 곳의 친구들을 모두 만나면(어느 탭에서 만났든) 큰 축하, 모두 만나면 마지막 큰 축하.
   점토 장면(2026-12-25): 사는 곳마다 배경 한 장(바다는 assets/animals/sea.webp) 위에 서 있는 친구들. 움직임은 소리 길이에서 나옴(BEAT·LONG).
   점토 그림이 없는 친구는 이 놀이에서 잠시 쉼(seen) — assets/clay 에 그림이 들어오면 저절로 나옴.
   동물 목록·합성 울음소리·점토 그림은 KP.smartAnimals 로 공개 → 소리 듣고 찾기(listen)에서도 사용 */
"use strict";
(function (KP) {
  const A = () => KP.audio;
  const T = (f, o) => A().tone(f, o);
  const N = (o) => A().noise(o);
  /* 합성 울음소리 (부드러운 sine/triangle + 걸러낸 잡음) */
  const CRY = {
    bark: () => [0, 0.24].forEach((w) => { T(560, { to: 300, dur: 0.13, type: "triangle", vol: 0.3, when: w }); N({ bp: 900, q: 2, dur: 0.08, vol: 0.18, when: w }); }),
    meow: () => { T(560, { to: 880, dur: 0.2, type: "triangle", vol: 0.2 }); T(880, { to: 480, dur: 0.38, type: "triangle", vol: 0.2, when: 0.19 }); },
    moo: () => { T(150, { to: 112, dur: 1.0, type: "triangle", vol: 0.4, attack: 0.12 }); T(300, { to: 224, dur: 0.9, vol: 0.08, attack: 0.12 }); },
    oink: () => [0, 0.2].forEach((w) => { N({ bp: 480, q: 4, dur: 0.13, vol: 0.4, when: w }); T(240, { to: 170, dur: 0.12, type: "triangle", vol: 0.16, when: w }); }),
    rooster: () => [[640, 820, 0], [820, 1000, 0.14], [1000, 1180, 0.28], [1180, 760, 0.42]].forEach(([a, b, w], i) => T(a, { to: b, dur: i === 3 ? 0.45 : 0.13, type: "triangle", vol: 0.2, when: w })),
    chick: () => [0, 0.13, 0.42, 0.55].forEach((w) => T(2300, { to: 2900, dur: 0.08, vol: 0.18, when: w })),
    quack: () => [0, 0.22].forEach((w) => { N({ bp: 1300, q: 5, dur: 0.13, vol: 0.32, when: w }); T(420, { to: 360, dur: 0.12, type: "triangle", vol: 0.12, when: w }); }),
    neigh: () => { for (let i = 0; i < 9; i++) T(i % 2 ? 1150 : 980, { to: i % 2 ? 1000 : 1100, dur: 0.07, type: "triangle", vol: 0.14 * (1 - i / 12), when: i * 0.065 }); },
    baa: () => { for (let i = 0; i < 8; i++) T(i % 2 ? 360 : 390, { dur: 0.08, type: "triangle", vol: 0.2, when: i * 0.07 }); },
    roar: () => { N({ lp: 650, dur: 1.0, vol: 0.45, attack: 0.12 }); T(130, { to: 78, dur: 1.0, type: "triangle", vol: 0.3, attack: 0.1 }); },
    trumpet: () => { T(330, { to: 720, dur: 0.45, type: "triangle", vol: 0.28, attack: 0.05 }); T(720, { to: 560, dur: 0.5, type: "triangle", vol: 0.24, when: 0.44 }); },
    monkey: () => [0, 0.11, 0.22, 0.33].forEach((w, i) => T(620 + i * 60, { to: 1050 + i * 60, dur: 0.08, type: "triangle", vol: 0.2, when: w })),
    yawn: () => T(320, { to: 140, dur: 1.0, type: "triangle", vol: 0.3, attack: 0.15 }),
    snap: () => [0, 0.3].forEach((w) => { N({ hp: 1800, dur: 0.05, vol: 0.4, when: w }); T(180, { to: 90, dur: 0.12, vol: 0.3, when: w }); }),
    hiss: () => N({ hp: 4200, dur: 1.0, vol: 0.16, attack: 0.25 }),
    parrot: () => [0, 0.3].forEach((w) => { T(1100, { to: 1600, dur: 0.1, type: "triangle", vol: 0.16, when: w }); T(1600, { to: 1000, dur: 0.12, type: "triangle", vol: 0.16, when: w + 0.1 }); }),
    spout: () => { N({ bp: 500, bpTo: 2600, q: 0.8, dur: 1.1, vol: 0.3, attack: 0.1 }); T(110, { to: 70, dur: 0.9, vol: 0.2, attack: 0.2 }); },
    dolphin: () => { for (let i = 0; i < 6; i++) T(1800 + i * 90, { to: 2700, dur: 0.06, vol: 0.14, when: i * 0.08 }); },
    chomp: () => [0, 0.28].forEach((w) => { A().kick({ vol: 0.35, when: w }); N({ hp: 1500, dur: 0.06, vol: 0.25, when: w }); }),
    bubble: () => { for (let i = 0; i < 5; i++) T(420 + Math.random() * 300, { to: 1500, dur: 0.11, vol: 0.2, when: i * 0.13 }); },
    snip: () => [0, 0.18, 0.5, 0.68].forEach((w) => { N({ hp: 3500, dur: 0.03, vol: 0.3, when: w }); A().note("A5", { inst: "marimba", dur: 0.1, vol: 0.12, when: w }); }),
    slow: () => ["C3", "E3", "C3", "E3"].forEach((n, i) => A().note(n, { inst: "marimba", dur: 0.4, vol: 0.35, when: i * 0.32 })),
    seal: () => [0, 0.3].forEach((w) => T(520, { to: 330, dur: 0.22, type: "triangle", vol: 0.25, when: w })),
    waddle: () => ["E4", "C4", "E4", "C4", "G4"].forEach((n, i) => A().note(n, { inst: "marimba", dur: 0.2, vol: 0.25, when: i * 0.15 })),
    screech: () => { T(2100, { to: 1300, dur: 0.6, type: "triangle", vol: 0.16 }); N({ hp: 3000, dur: 0.5, vol: 0.08 }); },
    hoot: () => [0, 0.45].forEach((w) => T(430, { to: 380, dur: 0.35, vol: 0.32, attack: 0.05, when: w })),
    tweet: () => [0, 0.09, 0.3, 0.39].forEach((w) => T(3000, { to: 3700, dur: 0.06, vol: 0.12, when: w })),
    coo: () => [0, 0.32, 0.64].forEach((w) => { T(290, { to: 350, dur: 0.14, vol: 0.28, when: w }); T(350, { to: 280, dur: 0.16, vol: 0.28, when: w + 0.14 }); }),
    buzz: () => { for (let i = 0; i < 22; i++) T(i % 2 ? 175 : 195, { dur: 0.05, type: "triangle", vol: 0.16, when: i * 0.04 }); },
    flutter: () => { for (let i = 0; i < 7; i++) N({ hp: 2500, dur: 0.05, vol: 0.06, when: i * 0.1 }); A().sfx("sparkle"); },
    squeak: () => [0, 0.15, 0.3].forEach((w) => T(2600, { to: 3100, dur: 0.06, vol: 0.12, when: w })),
    hop: () => [0, 0.3].forEach((w) => T(220, { to: 660, dur: 0.2, type: "triangle", vol: 0.2, when: w })),
    tall: () => ["C5", "E5", "G5", "C6"].forEach((n, i) => A().note(n, { inst: "bell", dur: 0.4, vol: 0.18, when: i * 0.12 })),
  };
  /* [그림, 이름, 사는 곳, 울음(말), 합성 소리, 소리 듣고 찾기에 쓸 수 있나] */
  const LIST = [
    ["🐶", "강아지", "farm", "멍멍!", "bark", 1], ["🐱", "고양이", "farm", "야옹!", "meow", 1], ["🐮", "소", "farm", "음메!", "moo", 1],
    ["🐷", "돼지", "farm", "꿀꿀!", "oink", 1], ["🐔", "닭", "farm", "꼬끼오!", "rooster", 1], ["🐥", "병아리", "farm", "삐약삐약!", "chick", 1],
    ["🦆", "오리", "farm", "꽥꽥!", "quack", 1], ["🐴", "말", "farm", "히히힝!", "neigh", 1], ["🐑", "양", "farm", "메에에!", "baa", 1],
    ["🐰", "토끼", "farm", "깡충깡충!", "hop", 0],
    ["🦁", "사자", "jungle", "어흥!", "roar", 1], ["🐯", "호랑이", "jungle", "어흥!", "roar", 0], ["🐘", "코끼리", "jungle", "뿌우우!", "trumpet", 1],
    ["🐵", "원숭이", "jungle", "우끼끼!", "monkey", 1], ["🦒", "기린", "jungle", "목이 길어요!", "tall", 0], ["🦓", "얼룩말", "jungle", "줄무늬가 있어요!", "neigh", 0],
    ["🦛", "하마", "jungle", "하아암! 입이 커요!", "yawn", 0], ["🐊", "악어", "jungle", "쩍! 쩍!", "snap", 0], ["🐍", "뱀", "jungle", "쉬이익!", "hiss", 1],
    ["🦜", "앵무새", "jungle", "안녕! 안녕!", "parrot", 0],
    ["🐳", "고래", "sea", "푸우! 물을 뿜어요!", "spout", 1], ["🐬", "돌고래", "sea", "끼익끼익!", "dolphin", 1], ["🦈", "상어", "sea", "덥석!", "chomp", 0],
    ["🐙", "문어", "sea", "다리가 여덟 개!", "bubble", 0], ["🦀", "꽃게", "sea", "싹둑싹둑!", "snip", 0], ["🐠", "열대어", "sea", "뻐끔뻐끔!", "bubble", 0],
    ["🐢", "거북이", "sea", "엉금엉금!", "slow", 0], ["🦭", "물범", "sea", "아우! 아우!", "seal", 1], ["🐧", "펭귄", "sea", "뒤뚱뒤뚱!", "waddle", 0],
    ["🦅", "독수리", "sky", "끼이약!", "screech", 0], ["🦉", "부엉이", "sky", "부엉부엉!", "hoot", 1], ["🐦", "참새", "sky", "짹짹!", "tweet", 1],
    ["🕊️", "비둘기", "sky", "구구구!", "coo", 1], ["🐝", "꿀벌", "sky", "윙윙!", "buzz", 1], ["🦋", "나비", "sky", "팔랑팔랑!", "flutter", 0],
    ["🦇", "박쥐", "sky", "찍찍!", "squeak", 0],
  ];
  /* 공용 점토 소품(assets/clay)에 없는 친구 중 다른 놀이에 점토 그림이 있는 것 [파일, 클래스] (비둘기는 아기 새 그림을 회색으로) */
  const ART = { "🦉": ["egg/baby-owl"], "🦜": ["egg/baby-parrot"], "🐍": ["egg/baby-snake"], "🐊": ["egg/baby-crocodile"], "🕊️": ["egg/baby-bird", "saGray"] };
  KP.css("smartAnimals", ".saBust{object-fit:contain;object-position:50% 100%;border-radius:0 0 22% 22%}.saGray{filter:grayscale(1) brightness(1.12)}");
  const on = () => KP.clayAll("🐶"); // 지금 점토 그림을 쓰는 놀이인가
  KP.smartAnimals = {
    LIST,
    /** 이 친구의 점토 그림이 있나 (점토를 안 쓰는 놀이·기기에서는 늘 false) */
    hasClay: (em) => KP.clayAll(em) || (on() && !!ART[em]),
    /** 한 문제의 친구들을 한 화풍으로: 모두 점토면 "", 아니면 "flat" */
    cls: (ems) => (ems.every((e) => KP.smartAnimals.hasClay(e)) ? "" : "flat"),
    pic(em, cls = "") {
      const a = ART[em];
      if (cls === "flat" || !a || !on() || KP.clayAll(em)) return KP.E(em, cls);
      const slug = (KP.EMAP || {})[em] || (KP.EMAP || {})[em.replace(/\uFE0F/g, "")];
      return '<img class="e saBust ' + (a[1] || "") + '" data-clay="' + slug + '" src="assets/' + a[0] + '.webp" alt="" draggable="false">';
    },
    HABITATS: [
      { k: "all", n: "모두", e: "🌍", c: "#ffffff" },
      { k: "farm", n: "농장", e: "🚜", c: "#e6f7d4" },
      { k: "jungle", n: "정글", e: "🌴", c: "#d3f1dc" },
      { k: "sea", n: "바다", e: "🌊", c: "#d6ecff" },
      { k: "sky", n: "하늘", e: "☁️", c: "#eaf3ff" },
    ],
    cry(key) {
      if (!A().ctx()) return;
      try {
        (CRY[key] || CRY.tall)();
      } catch (e) {}
    },
  };
})(window.KP);

KP.game({
  id: "animals",
  icon: "🐶",
  name: "동물 소리",
  cat: "smart",
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      Z = KP.smartAnimals;
    KP.css("animals", `
      .stage.anStage{background:#8cc65a}
      .anTabs{position:relative;z-index:5;display:flex;gap:clamp(6px,1.2vw,12px);justify-content:center;padding:10px 10px 8px;flex:0 0 auto;
        background:url(assets/play-clay/table/clay-tile.webp),linear-gradient(180deg,#e9b877,#d79a55);box-shadow:inset 0 3px 2px rgba(255,240,205,.7),0 4px 0 #a96a30,0 9px 9px rgba(40,30,5,.3)}
      .anTab{position:relative;flex:1 1 0;max-width:130px;min-width:0;min-height:72px;justify-content:center;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:clamp(15px,2.2vw,22px);
        background:linear-gradient(160deg,#fffdf4,#fbe9c8);border-radius:20px;padding:6px clamp(4px,1.6vw,18px);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 4px 0 #b9803f;transition:transform .1s}
      .anTab .e{font-size:clamp(30px,4.4vw,44px)}
      .anTab:active{transform:translateY(3px) scale(.96)}
      .anTab.sel{background:linear-gradient(160deg,#fff3a8,#ffd24d);box-shadow:inset 2px 2px 2px #fffbe0,inset -2px -3px 4px rgba(170,110,0,.3),0 4px 0 #c98a00}
      .anCnt{position:absolute;top:-6px;right:-4px;min-width:26px;padding:1px 6px;border-radius:999px;background:#fff;color:var(--ink2);font-size:clamp(11px,1.4vw,14px);font-style:normal;line-height:1.5;box-shadow:0 2px 0 rgba(47,58,102,.15);pointer-events:none}
      .anCnt.full{background:#2f9e57;color:#fff}
      .anWorld{flex:1;min-height:0;position:relative;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      /* 사는 곳 한 장면 */
      .anS{position:relative;height:var(--h,100%);display:grid;grid-template-columns:repeat(var(--cols),1fr);grid-auto-rows:1fr;padding:var(--pt,20px) clamp(6px,2vw,26px) 10px;overflow:hidden;background-size:cover}
      .anS-farm{background-image:linear-gradient(rgba(255,252,226,.12),rgba(255,252,226,.12)),url(assets/zoo-bg/bg-D-farm.jpg);background-position:30% 0}
      .anS-jungle{background-image:linear-gradient(rgba(4,74,40,.12),rgba(4,74,40,.3)),url(assets/zoo-bg/bg-E-camp.jpg);background-position:0 0;background-size:cover,max(135%,150vh) auto}
      .anS-jungle::before{content:"";position:absolute;left:-3%;right:-3%;top:-6%;height:clamp(70px,24%,170px);background:url(assets/fruit/branch.webp) 0 0/auto 100% repeat-x}
      .anS-sea{background-image:url(assets/animals/sea.webp);background-position:50% 100%}
      .anS-sky{background-image:url(assets/balloon/bg-sky.webp);background-position:50% 40%}
      /* 친구 하나 */
      .anPal{position:relative;min-width:0;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:none;transform:translateY(var(--dy,0));font-size:var(--s,120px);line-height:1;touch-action:pan-y}
      .anB{position:relative;display:block;width:1em;height:1em}
      .anB::before{content:"";position:absolute;left:8%;right:-6%;bottom:-6%;height:22%;background:radial-gradient(closest-side,rgba(20,50,8,.55),rgba(20,50,8,.3) 55%,rgba(20,50,8,0))}
      .anEm{position:absolute;inset:0;display:block;transform-origin:50% 92%;animation:anBr 3.2s ease-in-out calc(var(--i)*-.7s) infinite}
      @keyframes anBr{50%{transform:scale(1.015,1.035)}}
      .anEm>span,.anEm .e{display:block;width:1em;height:1em;transform-origin:50% 92%}
      .anEm img.w{position:absolute;left:0;top:0;visibility:hidden}
      .anPal.go .anEm img.w{visibility:visible}
      .anPal.go .anEm img.w+img{visibility:hidden}
      .anPal.doll .anEm .e{width:1.16em;height:1.16em;margin:-.13em 0 0 -.08em;max-width:none}
      /* 얼굴만 있는 친구는 풀숲 뒤에서 쏙 */
      .anFg{position:absolute;left:-8%;right:-8%;bottom:-13%;height:40%;background:url(assets/fruit/grass.webp) 50% 100%/62% auto no-repeat,url(assets/blocks/g-1.webp) 100% 100%/52% auto no-repeat,url(assets/blocks/g-1.webp) 0 100%/50% auto no-repeat;pointer-events:none}
      .anPal:nth-child(even) .anFg{transform:scaleX(-1)}
      .anPal.face .anEm{top:-7%}
      .anS-sky .anB::before,.anS-sea .anB::before{display:none}
      /* 하늘: 새는 구름에 앉고, 나는 친구는 둥실 */
      .anCl{position:absolute;left:-14%;right:-14%;bottom:-32%;height:66%;background:url(assets/clay/cloud.webp) 50% 50%/86% auto no-repeat;pointer-events:none}
      .anS-sky .anPal:not(.fly) .anEm{top:-14%}
      .anPal.fly .anEm,.anS-sea .anEm{animation:anFloat 3.6s ease-in-out calc(var(--i)*-.9s) infinite}
      @keyframes anFloat{0%,100%{transform:translateY(3%) rotate(-2deg)}50%{transform:translateY(-6%) rotate(2deg)}}
      .anN{position:relative;z-index:2;margin-top:.12em;font-size:clamp(16px,calc(var(--s,120px)*.17),23px);line-height:1.3;padding:0 .6em .08em;border-radius:999px;color:#5b3413;white-space:nowrap;
        background:linear-gradient(160deg,#fffdf4,#ffefcd);box-shadow:inset 1px 1px 1px #fff,0 2px 0 #c98f4e,2px 4px 5px rgba(40,30,5,.35)}
      .anPal.met .anN{background:linear-gradient(160deg,#fff3a8,#ffcf43);box-shadow:inset 1px 1px 1px #fffbe0,0 2px 0 #c98a00,2px 4px 5px rgba(40,30,5,.35)}
      .anSay{position:absolute;left:50%;top:-6px;transform:translateX(-50%);background:var(--coral);color:#fff;white-space:nowrap;font-size:clamp(18px,2.4vw,26px);line-height:1.4;
        padding:3px 14px 5px;border-radius:999px;box-shadow:inset 2px 2px 2px rgba(255,255,255,.4),0 3px 0 rgba(120,30,20,.55);animation:anSay 1.6s forwards;pointer-events:none;z-index:4}
      @keyframes anSay{0%{transform:translate(-50%,10px) scale(.4);opacity:0}15%{transform:translate(-50%,-6px) scale(1.1);opacity:1}80%{opacity:1}100%{transform:translate(-50%,-14px);opacity:0}}
      /* 소리 물결 */
      .anWv{position:absolute;inset:4%;border-radius:50%;border:5px solid rgba(255,255,255,.9);opacity:0;pointer-events:none;animation:anWv .8s ease-out}
      @keyframes anWv{0%{transform:scale(.6);opacity:.95}100%{transform:scale(1.5);opacity:0}}
    `);
    ctx.body.classList.add("anStage");
    ctx.tabs = U.el("div", "anTabs");
    ctx.world = U.el("div", "anWorld");
    ctx.body.append(ctx.tabs, ctx.world);
    ctx.tabBtns = Z.HABITATS.map((h) => {
      const b = U.btn(KP.E(h.e, "flat") + "<span>" + h.n + '</span><i class="anCnt"></i>', "anTab");
      b.dataset.k = h.k;
      ctx.tap(b, () => {
        KP.audio.sfx("select");
        U.replay(b, "pop");
        this.show(ctx, h.k);
        KP.voice.say(h.k === "all" ? "동물 친구들 모두!" : h.n + "에 사는 친구들!");
      });
      ctx.tabs.appendChild(b);
      return b;
    });
    // 온몸 인형이 있는 친구 (소리 낼 때 신난 얼굴로)
    ctx.DOLL = { "🐶": "dog", "🐱": "cat", "🐷": "pig", "🐰": "rabbit", "🦁": "lion" };
    // 풀숲 뒤에서 얼굴만 내미는 친구, 하늘을 나는 친구
    ctx.FACE = new Set(["🐮", "🐴", "🐑", "🐔", "🐯", "🐘", "🐵", "🦒", "🐍", "🐊", "🦜"]);
    ctx.FLY = new Set(["🐝", "🦋"]);
    // 소리 박자: 짧게 끊는 소리는 시작 시각(초)마다 폴짝, 길게 끄는 소리는 그 길이만큼 쭉
    ctx.BEAT = { bark: [0, 0.24], oink: [0, 0.2], rooster: [0, 0.14, 0.28, 0.42], chick: [0, 0.13, 0.42, 0.55], quack: [0, 0.22], monkey: [0, 0.11, 0.22, 0.33], snap: [0, 0.3], parrot: [0, 0.3], chomp: [0, 0.28], snip: [0, 0.18, 0.5, 0.68], seal: [0, 0.3], hoot: [0, 0.45], tweet: [0, 0.09, 0.3, 0.39], coo: [0, 0.32, 0.64], squeak: [0, 0.15, 0.3], hop: [0, 0.3], bubble: [0, 0.13, 0.26, 0.39, 0.52], waddle: [0, 0.15, 0.3, 0.45, 0.6], slow: [0, 0.32, 0.64, 0.96], tall: [0, 0.12, 0.24, 0.36] };
    ctx.LONG = { meow: 0.57, moo: 1.1, neigh: 0.6, baa: 0.56, roar: 1.1, trumpet: 0.95, yawn: 1.1, hiss: 1, spout: 1.1, dolphin: 0.5, screech: 0.6, buzz: 0.9, flutter: 0.7 };
    addEventListener("resize", () => ctx._active && ctx.hab && requestAnimationFrame(() => ctx._active && this.fit(ctx)));
  },
  start(ctx) {
    ctx.met = new Set();
    ctx.done = new Set();
    ctx.allDone = false;
    // 이번에 나올 친구: 점토를 쓰는 기기에서는 점토 그림이 있는 친구만 (한 장면을 한 화풍으로)
    const Z = KP.smartAnimals;
    const clay = Z.LIST.filter((a) => Z.hasClay(a[0]));
    ctx.seen = clay.length > 20 ? clay : Z.LIST;
    ctx.cls = clay.length > 20 ? "" : "flat";
    this.counts(ctx);
    ctx.say("🐾 동물 친구를 눌러 봐요! 무슨 소리가 날까요?");
    this.show(ctx, "all");
  },
  /** 탭마다 만난 수/전체 */
  counts(ctx) {
    ctx.tabBtns.forEach((b) => {
      const k = b.dataset.k;
      const list = ctx.seen.filter((a) => k === "all" || a[2] === k);
      const n = list.filter((a) => ctx.met.has(a[1])).length;
      const c = b.querySelector(".anCnt");
      c.textContent = n + "/" + list.length;
      c.classList.toggle("full", n === list.length);
    });
  },
  /** 다음에 가리킬 것: 이 탭의 안 만난 친구 → 없으면 아직 다 못 만난 탭 */
  nextHint(ctx) {
    const c = ctx.cards.find((x) => !x.classList.contains("met"));
    if (c) return c;
    return ctx.tabBtns.find((b) => b.dataset.k !== "all" && !ctx.done.has(b.dataset.k)) || null;
  },
  /** 친구 크기: 장면 하나가 화면에 들어가게(모두 탭은 다음 장면이 살짝 보이게), 너무 작아지면 장면을 길게 */
  fit(ctx, only) {
    const U = KP.u;
    const W = ctx.world.clientWidth,
      H = ctx.world.clientHeight * (ctx.hab === "all" ? 0.93 : 1);
    if (!W || !H) return false;
    ctx.fitW = W;
    (only || ctx.world.querySelectorAll(".anS")).forEach((s) => {
      const n = s.querySelectorAll(".anPal").length;
      const sky = s.classList.contains("anS-sky"),
        pt = sky || s.classList.contains("anS-sea") ? 22 : U.clamp(H * 0.1, 22, 74); // 땅에 사는 곳은 위에 먼 풍경 자리
      let best = null;
      for (let cols = 2; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        const z = Math.min((W - 30) / cols / 1.24, ((H - pt - 10) / rows - 8) / 1.42);
        if (!best || z > best.z) best = { z, cols, rows };
      }
      const min = W < 500 ? 84 : 96;
      if (best.z < min) {
        best.cols = Math.max(2, Math.min(n, Math.floor((W - 30) / (min * 1.24))));
        best.rows = Math.ceil(n / best.cols);
        best.z = min;
      }
      const z = Math.min(best.z, 190);
      s.style.setProperty("--cols", best.cols);
      s.style.setProperty("--s", Math.floor(z) + "px");
      s.style.setProperty("--pt", Math.round(pt) + "px");
      s.style.setProperty("--h", Math.round(Math.max(H, best.rows * (z * 1.42 + 8) + pt + 10)) + "px");
      // 줄이 반듯하지 않게 살짝 앞뒤로 (남는 높이 안에서만)
      const spare = Math.max(0, (Math.max(H, 0) - pt - 10) / best.rows - z * 1.42 - 4);
      const j = Math.min(spare, z * 0.22);
      s.querySelectorAll(".anPal").forEach((p, i) => p.style.setProperty("--dy", -Math.round(sky ? [0.25, 0.85, 0.05, 0.95, 0.4][i % 5] * Math.min(spare, z * 1.3) : ((i % best.cols) % 2 ? 1 : 0) * j) + "px"));
    });
  },
  show(ctx, k) {
    const U = KP.u,
      Z = KP.smartAnimals;
    ctx.hab = k;
    ctx.tabBtns.forEach((b) => b.classList.toggle("sel", b.dataset.k === k));
    ctx.world.innerHTML = "";
    ctx.world.scrollTop = 0;
    ctx.cards = [];
    // '모두'는 첫 장면만 바로, 나머지는 조금씩 나눠 만듦 (한꺼번에 만들면 여는 순간 멈칫)
    const tok = (ctx.showN = (ctx.showN || 0) + 1);
    const build = (h, later) => {
      if (tok !== ctx.showN) return;
      const sc = U.el("div", "anS anS-" + h.k);
      ctx.seen
        .filter((a) => a[2] === h.k)
        .forEach((a, i) => {
          const [em, name] = a;
          const doll = !ctx.cls && ctx.DOLL[em];
          const face = !doll && ctx.FACE.has(em);
          const D = "assets/blocks/f-" + doll;
          const img = doll ? '<img class="e w" src="' + D + '-wow.webp" alt="" draggable="false"><img class="e" src="' + D + '.webp" alt="" draggable="false">' : Z.pic(em, ctx.cls);
          const c = U.el("button", "anPal" + (doll ? " doll" : "") + (face ? " face" : "") + (ctx.FLY.has(em) ? " fly" : ""));
          c.innerHTML = '<span class="anB"><span class="anEm"><span>' + img + "</span></span>" + (face ? '<i class="anFg"></i>' : h.k === "sky" && !ctx.FLY.has(em) ? '<i class="anCl"></i>' : "") + '</span><span class="anN">' + name + "</span>";
          c.dataset.n = name;
          c.style.setProperty("--i", i);
          if (ctx.met.has(name)) c.classList.add("met");
          ctx.tap(c, () => this.play(ctx, c, a));
          sc.appendChild(c);
          ctx.cards.push(c);
        });
      // 크기를 먼저 정하고 붙임 — 붙인 뒤에 재면 장면 전체를 두 번 배치해 여는 순간이 멈칫함
      const ok = this.fit(ctx, [sc]);
      ctx.world.appendChild(sc);
      // 뒤에 붙는 장면: 길어져 스크롤 막대가 생기며 너비가 바뀐 기기(PC)는 모두 다시 맞춤
      if (ok === false || (later && ctx.world.clientWidth !== ctx.fitW)) this.fit(ctx);
    };
    Z.HABITATS.filter((h) => h.k !== "all" && (k === "all" || h.k === k)).forEach((h, i) => (i ? ctx.after(250 + i * 130, () => build(h, true)) : build(h)));
    ctx.hint(() => this.nextHint(ctx), "동물 친구를 눌러 봐요!");
  },
  /** 소리에 맞춘 몸짓 + 소리 물결 + 말풍선 */
  act(ctx, c, a) {
    const U = KP.u;
    const [, , hab, cry, snd] = a;
    const body = c.querySelector(".anEm>span"),
      B = c.querySelector(".anB");
    c.querySelectorAll(".anSay,.anWv").forEach((x) => x.remove());
    c.appendChild(U.el("span", "anSay", cry.split("!")[0] + "!"));
    const beats = ctx.BEAT[snd],
      len = ctx.LONG[snd] || 0.6;
    const T = (beats ? beats[beats.length - 1] + 0.34 : len + 0.3) * 1000;
    c.classList.add("go");
    if (c._goT) ctx.cancel(c._goT);
    c._goT = ctx.after(Math.max(T, 900), () => c.classList.remove("go"));
    (beats ? beats.slice(0, 3) : [0, len * 0.4]).forEach((t, i) =>
      ctx.after(t * 1000 + i, () => {
        if (!c.isConnected) return;
        const w = U.el("i", "anWv");
        B.appendChild(w);
        ctx.after(820, () => w.remove());
      })
    );
    if (!body || !body.animate) return;
    body.getAnimations && body.getAnimations().forEach((x) => x.cancel());
    const fr = [];
    const add = (t, tr) => fr.push({ transform: tr, offset: Math.min(1, (t * 1000) / T) });
    const swim = hab === "sea" || hab === "sky";
    if (beats) {
      // 박자마다: 찌그러짐 → 폴짝(좌우로 번갈아)
      add(0, "none");
      beats.forEach((t, i) => {
        const gap = (beats[i + 1] || t + 0.34) - t,
          d = i % 2 ? 1 : -1,
          up = Math.min(0.24, gap * 0.8);
        add(t + 0.03, "scale(1.12,.86)");
        add(t + 0.03 + (gap - 0.03) * 0.45, "translate(" + d * (swim ? 10 : 4) + "%,-" + (up * 100).toFixed(0) + "%) rotate(" + d * 7 + "deg) scale(.95,1.1)");
      });
      add(T / 1000, "none");
    } else {
      // 길게: 몸을 움츠렸다가 소리가 나는 동안 앞으로 쭉 내밀고 부르르
      add(0, "none");
      add(0.07, "scale(1.08,.88)");
      const n = Math.max(4, Math.round(len / 0.09));
      for (let i = 0; i < n; i++) add(0.16 + ((len - 0.16) * i) / n, "translateY(-" + (swim ? 12 : 3) + "%) rotate(" + (i % 2 ? 3 : -3) + "deg) scale(" + (i % 2 ? "1.16,1.2" : "1.2,1.16") + ")");
      add(len + 0.1, "scale(1.05,.94)");
      add(T / 1000, "none");
    }
    body.animate(fr, { duration: T, easing: "linear" });
  },
  async play(ctx, c, a) {
    const U = KP.u,
      Z = KP.smartAnimals;
    const [, name, hab, cry, snd] = a;
    this.act(ctx, c, a);
    Z.cry(snd);
    let talk = null; // 마지막 친구의 이름·울음이 축하 말에 잘리지 않게
    ctx.after(450, () => (talk = KP.voice.say(name + "! " + cry)));
    if (!ctx.met.has(name)) {
      ctx.met.add(name);
      c.classList.add("met");
      ctx.score.add();
      this.counts(ctx);
    }
    ctx.hint(() => this.nextHint(ctx), "다른 친구도 눌러 봐요!");
    // 다 만난 곳(이번 누름 전에 이미 다 만남)에서는 작은 보너스: 같은 곳 친구 하나가 따라 울어요(합창)
    if (ctx.done.has(hab) && ctx.cards && ctx.cards.length > 1) {
      const bc = U.pick(ctx.cards.filter((x) => x !== c));
      const ba = ctx.seen.find((x) => bc.dataset.n === x[1]);
      if (ba) {
        if (ctx.choirT) ctx.cancel(ctx.choirT);
        ctx.choirT = ctx.after(700, () => {
          if (!bc.isConnected) return;
          this.act(ctx, bc, ba);
          Z.cry(ba[4]);
        });
      }
    }
    // 한 곳의 친구를 모두 만나면 큰 축하 ('모두' 탭에서 만나도 그 동물이 사는 곳으로 셈), 모두 만나면 마지막 큰 축하
    const habDone = !ctx.done.has(hab) && ctx.seen.filter((x) => x[2] === hab).every((x) => ctx.met.has(x[1]));
    if (habDone) ctx.done.add(hab);
    const allDone = !ctx.allDone && ctx.seen.every((x) => ctx.met.has(x[1]));
    if (allDone) ctx.allDone = true;
    if (habDone || allDone) {
      const h = Z.HABITATS.find((x) => x.k === hab);
      // 다 모였다! 그곳 친구들이 물결처럼 차례로 폴짝
      const pals = [...c.parentNode.querySelectorAll(".anPal")];
      pals.forEach((p, i) =>
        ctx.after(1250 + i * 70, () => {
          const b = p.querySelector(".anEm>span");
          p.classList.add("go");
          ctx.after(700, () => p.classList.remove("go"));
          if (b && b.animate) b.animate([{ transform: "none" }, { transform: "scale(1.12,.84)" }, { transform: "translateY(-26%) rotate(" + (i % 2 ? 8 : -8) + "deg)" }, { transform: "scale(1.06,.92)" }, { transform: "none" }], { duration: 520 });
        })
      );
      await ctx.wait(2200);
      await Promise.race([talk, ctx.wait(2500)]);
      if (!ctx._active) return;
      ctx.noStar(); // 누르기만 하면 되는 자유 탐색 → 열쇠 별 없음
      await ctx.win({ big: true, msg: allDone ? "{부름} 동물 친구들 다 만났어요!" : h.n + " 친구들 다 만났어요!" });
    }
  },
});
