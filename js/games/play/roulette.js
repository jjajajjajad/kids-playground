/* 깜짝 돌림판 — 휙 돌리면 짠! 선물이 나와요 (지는 일 없음)
   - 돌림판을 손가락으로 휙 밀거나(미는 힘만큼 많이 돎), 가운데 '돌려!' 를 콕
   - 칸 경계를 지날 때마다 딱딱 소리 + 화살표가 톡톡 튐, 점점 느려지다 멈춤
   - 멈춘 그림이 크게 튀어나와 춤추고 이름·소리를 말해 줌("짠! 사자! 어흥!") → 아래 앨범으로 쏙
   - 앨범: 판마다 8칸(아직 안 나온 건 그림자), 다 모으면 큰 축하 → 다음 판으로
   - 판 8개(동물·간식·탈것·바다·농장·음악·채소·하늘)는 언제든 골라 돌릴 수 있음, 다 모은 판은 👑
   - 다 모은 판을 또 돌리면 '반짝이 모으기': 같은 그림이 금색으로 나와 앨범 칸이 금색으로 바뀜 → 8칸 다 금색이면 🏆
   - 깜짝 선물: 4~6번에 한 번은 돌림판에 🎁 칸이 생겨 거기 멈춤 → 상자를 톡톡톡 열면 꼭 새 그림 (가만히 있어도 저절로 열림)
   - 튀어나온 그림을 누르면 폴짝 뛰고 소리를 냄. 음악 판은 진짜 악기 소리(KP.sampler, 없으면 합성음)
   - 화면(2026-12-25 점토 디오라마): 놀이동산 풀밭에 점토 돌림판이 서 있고 곰·토끼가 구경함. 그림은 assets/roulette/
     (칸 그림 384px, 만드는 법 tools/out/newgames4/b1w-bake.py, 용량 줄여 굽기 rev-D/bake.py). 돌림판 색은 코드(칸 색 × face.webp 곱하기), 테·전구·단추는 그림
     → 새 판을 넣으면 그 8칸의 384px 그림도 assets/roulette/<슬러그>.webp 로 구울 것 (없으면 그 칸만 SVG 로 나옴)
   - 나온 순간 판마다 다른 장난(ACTS): 동물=어흥에 구경꾼이 날아감, 간식=냠냠 베어 먹힘, 탈것=화면 한 바퀴, 바다=풍덩 물벼락,
     농장=꼬마들이 줄지어 지나감, 음악=음표와 춤, 채소=쑥쑥 자라기, 하늘=다 같이 둥실
   - 저장: { b, got:[판별 모은 칸], gold:[판별 금색 칸], spins } — 판이 늘어도 예전 기록(got 4개)은 그대로 두고 뒤에 빈 판만 붙임
     → 새 판은 꼭 BOARDS 맨 뒤에 추가할 것 (중간에 넣으면 모은 기록이 엉킴)
   - 안 나온 그림이 더 잘 나옴(가중치 3:1, 바로 앞 그림은 덜 나옴) → 3번 연달아 있던 것이면 다음엔 꼭 새 것 → 한 판 평균 약 11번, 최대 약 20번(tools/out/roulette/sim.js)
   - 운 놀이라 열쇠 별 없음: 판 완성 축하는 win({noLevel}) */
"use strict";
(function () {
  // 음악 판 소리: 진짜 악기 녹음이 불러와졌으면 그걸로, 아니면 합성음
  const A = KP.audio;
  const SM = () => KP.sampler;
  const ok = (k) => SM() && SM().ok(k);
  const seq = (list, gap, fn) => list.forEach((n, i) => fn(n, i * gap));
  const long = (list, inst, vol) => list.reduce((t, [n, d]) => (A.note(n, { inst, dur: d, vol, when: t }), t + d), 0);
  // [이모지, 이름, 소리, (음악 판) 악기 소리 함수] — 소리 문장은 모두 이미 있는 자연 음성 조각으로 맞춤
  const BOARDS = [
    {
      k: "animal", icon: "🦁", name: "동물", done: "동물 친구 다 모았어요!",
      col: ["#ff9b8a", "#ffc861", "#fff07a", "#9be58f", "#7fd6ff", "#a8a0ff", "#ffa3d6", "#ffbf7f"],
      items: [["🦁", "사자", "어흥!"], ["🐶", "강아지", "멍멍!"], ["🐱", "고양이", "야옹!"], ["🐰", "토끼", "깡충깡충!"],
        ["🐻", "곰", "크르릉 푸우!"], ["🐧", "펭귄", "뒤뚱뒤뚱!"], ["🐘", "코끼리", "뿌우우!"], ["🐵", "원숭이", "우끼끼!"]],
    },
    {
      k: "snack", icon: "🍰", name: "간식", done: "맛있는 간식 다 모았어요!",
      col: ["#ffb3c7", "#fff3a8", "#ff9e9e", "#b8f0a0", "#ffd9a0", "#d9c2ff", "#a8e4ff", "#ffc2e8"],
      items: [["🍎", "사과", "아삭아삭 맛있어요!"], ["🍌", "바나나", "냠냠!"], ["🍓", "딸기", "맛있다!"], ["🍉", "수박", "냠냠냠!"],
        ["🍦", "아이스크림", "우와, 맛있다!"], ["🍰", "케이크", "냠냠!"], ["🍬", "사탕", "맛있다!"], ["🍩", "도넛", "냠냠냠!"]],
    },
    {
      k: "ride", icon: "🚗", name: "탈것", done: "멋진 탈것 다 모았어요!",
      col: ["#ff8f8f", "#8fd0ff", "#ffd56b", "#9fe6b0", "#ffad7a", "#b3a6ff", "#7ee0e0", "#ffe08a"],
      items: [["🚗", "자동차", "부릉 출발해요!"], ["🚌", "버스", "부릉 출발해요!"], ["🚂", "기차", "칙칙폭폭!"], ["✈️", "비행기", "슝 날아가요!"],
        ["🚒", "소방차", "삐뽀삐뽀!"], ["🚓", "경찰차", "삐뽀!"], ["🚀", "로켓", "발사!"], ["🚁", "헬리콥터", "프로펠러 빙글빙글!"]],
    },
    {
      k: "sea", icon: "🐟", name: "바다", done: "바다 친구 다 모았어요!",
      col: ["#7fd6ff", "#a3f0e0", "#8fb8ff", "#c2f5ff", "#6fe0c8", "#b8c8ff", "#9ee8ff", "#7fc8f0"],
      items: [["🐟", "물고기", "뻐끔뻐끔!"], ["🐙", "문어", "우와!"], ["🐳", "고래", "푸우!"], ["🐢", "거북이", "엉금엉금!"],
        ["🦀", "꽃게", "와아!"], ["🐬", "돌고래", "끼익끼익!"], ["🦈", "상어", "우와아!"], ["🐡", "복어", "푸우!"]],
    },
    {
      k: "farm", icon: "🐮", name: "농장", done: "농장 친구 다 모았어요!",
      col: ["#bfe88a", "#ffe08a", "#9fdcb0", "#ffc89a", "#d6f0a0", "#a8dcff", "#ffd1e0", "#f7e6b0"],
      items: [["🐮", "소", "음메!"], ["🐷", "돼지", "꿀꿀!"], ["🐴", "말", "히히힝!"], ["🐔", "닭", "꼬끼오!"],
        ["🐑", "양", "메에에!"], ["🦆", "오리", "꽥꽥!"], ["🐥", "병아리", "삐약삐약!"], ["🐸", "개구리", "개굴개굴!"]],
    },
    {
      k: "music", icon: "🎸", name: "음악", done: "신나는 악기 다 모았어요!",
      col: ["#c7b0ff", "#ffb8d9", "#a8d8ff", "#ffe38a", "#b9f0c8", "#ffc4a0", "#d9c8ff", "#a0ebe6"],
      items: [
        ["🎹", "피아노", "", () => seq(["C4", "E4", "G4", "C5"], 0.2, (n, w) => (ok("piano") ? SM().note("piano", n, { when: w, vol: 0.3, dur: 0.9 }) : A.note(n, { inst: "marimba", dur: 0.6, vol: 0.25, when: w })))],
        ["🥁", "북", "", () => seq([0, 1, 2, 3], 0.28, (n, w) => (ok("drums") ? SM().hit("drums", n % 2 ? "snare" : "kick", { when: w, vol: n % 2 ? 0.4 : 0.8 }) : A.kick({ vol: 0.6, when: w })))],
        ["🎺", "나팔", "", () => long([["G4", 0.2], ["G4", 0.2], ["G4", 0.2], ["C5", 0.8]], "pad", 0.24)],
        ["🎸", "기타", "", () => seq(["C3", "E3", "G3", "C4", "E4"], 0.05, (n, w) => (ok("guitar") ? SM().note("guitar", n, { when: w, vol: 0.32, dur: 1.4 }) : A.note(n, { inst: "pluck", dur: 1.4, vol: 0.22, when: w })))],
        ["🎻", "바이올린", "", () => long([["E4", 0.45], ["G4", 0.45], ["C5", 0.9]], "pad", 0.22)],
        ["🔔", "종", "", () => seq(["G4", "E4", "C4"], 0.4, (n, w) => A.note(n, { inst: "bell", dur: 1.3, vol: 0.3, when: w }))],
        ["🪇", "마라카스", "", () => seq([0, 1, 2, 3, 4, 5], 0.17, (n, w) => (ok("shaker") ? SM().hit("shaker", n % 2 ? "up" : "down", { when: w, vol: 0.5 }) : A.noise({ dur: 0.1, vol: 0.13, hp: 4500, attack: 0.02, when: w })))],
        ["🪈", "피리", "", () => long([["G5", 0.25], ["E5", 0.25], ["C5", 0.5], ["E5", 0.5]], "soft", 0.24)],
      ],
    },
    {
      k: "veg", icon: "🥕", name: "채소", done: "아삭아삭 채소 다 모았어요!",
      col: ["#c9f0a8", "#fff0a0", "#ffc0a8", "#dcc8f7", "#a8e6c0", "#e2f5a8", "#ffd7a0", "#f2cfe0"],
      items: [["🥕", "당근", "아삭아삭!"], ["🌽", "옥수수", "냠냠냠!"], ["🍅", "토마토", "맛있다!"], ["🍆", "가지", "냠냠!"],
        ["🥒", "오이", "아삭아삭!"], ["🥦", "브로콜리", "냠냠!"], ["🎃", "호박", "우와!"], ["🍠", "고구마", "우와, 맛있다!"]],
    },
    {
      k: "sky", icon: "🌈", name: "하늘", done: "하늘 친구 다 모았어요!",
      col: ["#a8dcff", "#c8c0ff", "#ffe9a0", "#b8f0ea", "#ffcfe4", "#cfe6ff", "#ffdcb0", "#b0c8ff"],
      items: [["☀️", "해님", "해님이 반짝!"], ["🌙", "달님", "반짝!"], ["⭐", "별", "반짝반짝!"], ["🌈", "무지개", "우와!"],
        ["☁️", "구름", "둥실둥실!"], ["🌧️", "비", "주룩주룩!"], ["⛄", "눈사람", "와아!"], ["🎈", "풍선", "둥실둥실!"]],
    },
  ];
  const N = 8,
    STEP = 360 / N;
  const DIR = "assets/roulette/";
  const slug = (em) => (KP.EMAP && (KP.EMAP[em] || KP.EMAP[em.replace(/\uFE0F/g, "")])) || "";
  /* 점토 칸 그림 (못 읽으면 setup 의 error 처리가 SVG 로 바꿈) */
  const pic = (em) => '<img class="e" data-em="' + em + '" src="' + DIR + slug(em) + '.webp" alt="" draggable="false">';
  const PAL = ["f-bear", "f-rabbit"]; // 구경꾼 (assets/blocks: 기본·-wow·-cheer)
  const mod = (a, m) => ((a % m) + m) % m;

  /* ---------------- 나온 순간의 장난 (판마다 다름, 약 2초, transform·opacity 만) ----------------
     s: { inn 튀어나온 그림, pals 구경꾼 둘, w 돌림판 지름, x·y 그림 가운데(.rl 기준), W·H 놀이판 크기, fx(모양, x, y, 크기, 움직임, ms, 늦게) } */
  const stage = (ctx, it, i) => {
    const root = ctx.rlRoot,
      r = root.getBoundingClientRect(),
      b = ctx.rlPop.querySelector(".rl-big").getBoundingClientRect();
    const s = { ctx, it, i, inn: ctx.rlPop.querySelector(".rl-in"), pals: ctx.rlPals, w: ctx.rlWrap.clientWidth, W: r.width, H: r.height, x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top };
    s.fx = (kind, x, y, d, frames, ms, delay = 0, ease = "ease-out") => {
      const e = kind[0] === "." ? KP.u.el("div", "rl-fx " + kind.slice(1)) : KP.u.el("img", "rl-fx");
      if (kind[0] !== ".") (e.src = kind, (e.alt = ""));
      e.style.cssText = "width:" + d + "px;" + (kind[0] === "." ? "height:" + d + "px;" : "") + "left:" + (x - d / 2) + "px;top:" + (y - d / 2) + "px;opacity:0";
      root.appendChild(e);
      e.animate(frames, { duration: ms, delay, easing: ease, fill: "none" });
      ctx.after(ms + delay + 60, () => e.remove());
    };
    return s;
  };
  const go = (e, frames, ms, delay = 0, ease = "ease-in-out", n = 1) => e.animate(frames, { duration: ms, delay, easing: ease, iterations: n });
  const T = (v, o) => Object.assign({ transform: v }, o == null ? {} : { offset: o });
  const spray = (s, kind, x, y, n, dist, size, ms, delay = 0, up = 0.5) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + Math.random() * 0.5,
        d = dist * (0.7 + Math.random() * 0.5),
        dx = Math.cos(a) * d,
        dy = Math.sin(a) * d - dist * up;
      s.fx(kind, x, y, size * (0.7 + Math.random() * 0.6), [{ transform: "scale(.4)", opacity: 1 }, { transform: "translate(" + dx + "px," + dy + "px) scale(1)", opacity: 1, offset: 0.55 }, { transform: "translate(" + dx * 1.25 + "px," + (dy + dist * 0.7) + "px) scale(.5)", opacity: 0 }], ms, delay);
    }
  };
  const dance = (inn, n = 2, delay = 0) => go(inn, [T("none"), T("rotate(-9deg) translateY(-4%)", 0.25), T("none", 0.5), T("rotate(9deg) translateY(-4%)", 0.75), T("none")], 800, delay, "ease-in-out", n);
  /* 간식: 한 입씩 베어 먹힌 모양을 캔버스로 */
  const bite = (inn, bites) => {
    const im = inn.querySelector("img");
    if (!im || !im.naturalWidth) return;
    const c = document.createElement("canvas");
    c.width = c.height = 384;
    const g = c.getContext("2d");
    g.drawImage(im, 0, 0, 384, 384);
    g.globalCompositeOperation = "destination-out";
    for (const [x, y] of bites)
      for (const [dx, dy, r] of [[0, 0, 62], [-42, 34, 40], [38, 38, 40], [0, 62, 38]]) {
        g.beginPath();
        g.arc(x + (x > 192 ? -dy : dy), y + dx, r, 0, 7);
        g.fill();
      }
    const old = inn.querySelector("canvas");
    if (old) old.remove();
    im.style.display = "none";
    inn.appendChild(c);
  };
  const ACTS = {
    /* 숨을 흡 들이쉬고 어흥! → 구경꾼이 뒤로 휙 날아갔다가 콩콩 돌아옴 */
    animal(s) {
      go(s.inn, [T("none"), T("scale(.8,.86) translateY(4%)", 0.28), T("scale(1.4) rotate(-3deg)", 0.4), T("scale(1.36) rotate(3deg)", 0.5), T("scale(1.4) rotate(-3deg)", 0.6), T("scale(1.36) rotate(2deg)", 0.7), T("scale(.95,1.04)", 0.86), T("none")], 1700);
      for (let k = 0; k < 3; k++) s.fx(".rl-ring", s.x, s.y, s.w * 0.6, [{ transform: "scale(.5)", opacity: 0.95 }, { transform: "scale(2)", opacity: 0 }], 650, 620 + k * 170);
      s.ctx.after(640, () => (A.sfx("boom"), s.pals.forEach((p) => (p.dataset.m = 1))));
      s.pals.forEach((p, k) => {
        const d = k ? 1 : -1;
        go(p, [T("none"), T("translate(" + d * 34 + "%,-46%) rotate(" + d * 50 + "deg)", 0.22), T("translate(" + d * 58 + "%,0) rotate(" + d * 88 + "deg)", 0.42), T("translate(" + d * 58 + "%,0) rotate(" + d * 80 + "deg)", 0.62), T("translate(" + d * 26 + "%,-20%) rotate(" + d * 8 + "deg)", 0.8), T("none")], 1500, 640);
      });
    },
    /* 구경꾼이 번갈아 와서 냠! 냠! 냠! → 다시 뿅 */
    snack(s) {
      const B = [[36, 150], [350, 190], [70, 300]];
      B.forEach((_, k) => {
        const p = s.pals[k % 2],
          d = k % 2 ? -1 : 1,
          t = 60 + k * 480;
        const dx = d * s.w * (s.W > s.H ? 0.36 : 0.15);
        s.ctx.after(t, () => (p.style.zIndex = 8));
        go(p, [T("none"), T("translate(" + dx + "px," + -s.w * 0.36 + "px) rotate(" + d * 14 + "deg)", 0.42), T("translate(" + dx * 0.9 + "px," + -s.w * 0.33 + "px) scale(1.08,.92) rotate(" + d * 8 + "deg)", 0.56), T("none")], 480, t, "ease-in-out");
        s.ctx.after(t + 220, () => {
          bite(s.inn, B.slice(0, k + 1));
          A.sfx("snap");
          go(s.inn, [T("none"), T("translateX(" + d * 5 + "%) rotate(" + d * 9 + "deg) scale(.95)"), T("none")], 240);
          spray(s, ".rl-puff", s.x - d * s.w * 0.2, s.y, 5, s.w * 0.13, s.w * 0.032, 520);
        });
      });
      s.ctx.after(1660, () => {
        s.pals.forEach((p) => (p.style.zIndex = ""));
        const c = s.inn.querySelector("canvas"),
          im = s.inn.querySelector("img");
        if (!c) return;
        c.remove();
        im.style.display = "";
        go(s.inn, [T("scale(.3)"), T("scale(1.15)", 0.6), T("none")], 380, 0, "ease-out");
        A.sfx("pop");
      });
    },
    /* 부릉! 왼쪽으로 달려 나갔다가 오른쪽에서 돌아옴 (로켓·비행기는 위로) */
    ride(s) {
      const up = /🚀/.test(s.it[0]),
        L = -(s.x + s.w * 0.34),
        R = s.W - s.x + s.w * 0.34,
        mv = (v, r) => (up ? "translate(" + -v * 0.18 + "px," + v + "px)" : "translateX(" + v + "px)") + " rotate(" + r + "deg)";
      const a = up ? -(s.y + s.w * 0.34) : L,
        b = up ? s.H - s.y + s.w * 0.34 : R;
      go(s.inn, [Object.assign(T(mv(0, 0)), { opacity: 1 }), T(mv(s.w * 0.09, up ? 0 : 5), 0.2), Object.assign(T(mv(a, up ? 0 : -4), 0.5), { opacity: 1 }), Object.assign(T(mv(a, 0), 0.5001), { opacity: 0 }), Object.assign(T(mv(b, 0), 0.52), { opacity: 0 }), Object.assign(T(mv(b, up ? 0 : -4), 0.5201), { opacity: 1 }), T(mv(-s.w * 0.05, up ? 0 : 5), 0.88), Object.assign(T(mv(0, 0)), { opacity: 1 })], 1750, 0, "ease-in-out");
      A.sfx("slide");
      for (let k = 0; k < 7; k++) s.fx(".rl-puff", s.x + (up ? 0 : s.w * 0.2 - k * s.w * 0.07), s.y + (up ? s.w * 0.24 - k * s.w * 0.07 : s.w * 0.17), s.w * 0.11, [{ transform: "scale(.3)", opacity: 1 }, { transform: "translate(" + (up ? (k % 2 ? 18 : -18) : 24) + "px," + (up ? 26 : -20) + "px) scale(1.2)", opacity: 0 }], 620, 330 + k * 45);
      s.ctx.after(420, () => (A.sfx("whoosh"), s.pals.forEach((p) => go(p, [T("none"), T("rotate(-14deg)", 0.3), T("rotate(14deg)", 0.65), T("none")], 1200))));
    },
    /* 풍덩! 뛰어올랐다 들어가며 물벼락 → 구경꾼이 흠뻑 */
    sea(s) {
      go(s.inn, [T("none"), T("scale(1.12,.86)", 0.12), T("translateY(-46%) rotate(-18deg)", 0.32), T("translateY(26%) rotate(16deg) scale(.92,1.06)", 0.52), T("translateY(6%) scale(1.14,.86)", 0.62), T("translateY(-6%) rotate(-6deg)", 0.78), T("none")], 1700, 0, "ease-in-out");
      s.ctx.after(860, () => {
        A.sfx("water");
        spray(s, ".rl-water", s.x, s.y + s.w * 0.22, 14, s.w * 0.42, s.w * 0.05, 850, 0, 0.8);
        s.pals.forEach((p, k) => {
          p.dataset.m = 1;
          go(p, [T("none"), T("scale(1.1,.84)", 0.15), T("translateX(-7%) rotate(-8deg)", 0.35), T("translateX(7%) rotate(8deg)", 0.5), T("translateX(-7%) rotate(-8deg)", 0.65), T("translateX(7%) rotate(8deg)", 0.8), T("none")], 900);
          const q = p.getBoundingClientRect(),
            r = s.ctx.rlRoot.getBoundingClientRect();
          spray(s, ".rl-water", q.left + q.width / 2 - r.left, q.top + q.height * 0.4 - r.top, 7, q.width * 0.45, s.w * 0.03, 600, 330);
        });
      });
    },
    /* 똑같이 생긴 꼬마 다섯이 뒤뚱뒤뚱 줄지어 지나감 */
    farm(s) {
      dance(s.inn, 2);
      const d = s.w * 0.19,
        y = Math.min(s.H - d * 0.55, s.y + s.w * 0.52);
      for (let k = 0; k < 5; k++) {
        const x0 = s.x + s.w * 0.72 + k * d * 1.02,
          D = s.w * 1.9,
          fr = [];
        for (let j = 0; j <= 14; j++) fr.push({ transform: "translate(" + (-D * j) / 14 + "px," + (j % 2 ? -d * 0.22 : 0) + "px) rotate(" + (j % 4 === 1 ? -12 : j % 4 === 3 ? 12 : 0) + "deg)", opacity: 1 });
        s.fx(DIR + slug(s.it[0]) + ".webp", x0, y, d, fr, 2000, k * 30, "linear");
      }
      for (let k = 0; k < 7; k++) s.ctx.after(k * 270, () => A.note(["C5", "E5", "D5", "F5", "E5", "G5", "C6"][k], { inst: "marimba", dur: 0.14, vol: 0.14 }));
    },
    /* 음표가 퐁퐁, 구경꾼은 엉덩이춤 */
    music(s) {
      dance(s.inn, 4);
      for (let k = 0; k < 9; k++) {
        const d = k % 2 ? 1 : -1,
          dx = d * s.w * (0.16 + (k % 3) * 0.1);
        s.fx(DIR + "note.webp", s.x + dx * 0.7, s.y - s.w * 0.02, s.w * (0.09 + (k % 3) * 0.02), [{ transform: "scale(.3)", opacity: 0 }, { transform: "translate(" + dx * 0.4 + "px," + -s.w * 0.14 + "px) rotate(" + d * 16 + "deg)", opacity: 1, offset: 0.3 }, { transform: "translate(" + dx + "px," + -s.w * 0.42 + "px) rotate(" + -d * 16 + "deg)", opacity: 0 }], 1300, 200 + k * 260);
      }
      s.pals.forEach((p, k) => go(p, [T("none"), T("translateX(-11%) rotate(-11deg)", 0.25), T("none", 0.5), T("translateX(11%) rotate(11deg)", 0.75), T("none")], 640, k * 60, "ease-in-out", 4));
    },
    /* 씨앗처럼 작아졌다가 쑥 쑥 쑤욱! */
    veg(s) {
      const g = (y, x) => "translateY(" + (1 - y) * 50 + "%) scale(" + x + "," + y + ")";
      go(s.inn, [T("none"), T(g(0.16, 0.24), 0.14), T(g(0.16, 0.3), 0.24), T(g(0.5, 0.36), 0.36), T(g(0.44, 0.46), 0.46), T(g(0.9, 0.62), 0.58), T(g(0.82, 0.74), 0.68), T(g(1.42, 0.86), 0.82), T(g(0.9, 1.12), 0.91), T("none")], 1900, 0, "ease-in-out");
      [420, 850, 1300].forEach((t, k) => s.ctx.after(t, () => {
        A.tone(300 + k * 120, { to: 520 + k * 220, dur: 0.18, vol: 0.14 });
        spray(s, ".rl-puff", s.x, s.y + s.w * 0.24, 6, s.w * 0.14, s.w * 0.04, 450);
        s.pals.forEach((p) => go(p, [T("none"), T("scale(1.08,.86)", 0.3), T("translateY(" + -(8 + k * 7) + "%) scale(.96,1.05)", 0.65), T("none")], 380));
      }));
    },
    /* 둥실둥실 떠오름 — 구경꾼까지 같이 떴다가 콩! */
    sky(s) {
      go(s.inn, [T("none"), T("translate(-10%,-13%) rotate(-7deg)", 0.3), T("translate(10%,-18%) rotate(7deg)", 0.6), T("translateY(-8%)", 0.82), T("none")], 2000);
      s.pals.forEach((p, k) => {
        const d = k ? -1 : 1;
        go(p, [T("none"), T("translate(" + d * 10 + "%,-70%) rotate(" + d * 12 + "deg)", 0.35), T("translate(" + d * -4 + "%,-88%) rotate(" + d * -12 + "deg)", 0.66), T("translateY(0) scale(1.18,.76)", 0.84), T("translateY(-9%)", 0.92), T("none")], 1900, 60 + k * 90);
        s.ctx.after(60 + k * 90 + 1590, () => A.sfx("boing"));
      });
      for (let k = 0; k < 7; k++) s.fx(DIR + "star.webp", s.x + (k - 3) * s.w * 0.13, s.y - s.w * 0.1 - (k % 2) * s.w * 0.12, s.w * 0.075, [{ transform: "scale(0) rotate(-40deg)", opacity: 1 }, { transform: "scale(1.1)", opacity: 1, offset: 0.4 }, { transform: "translateY(" + s.w * 0.12 + "px) scale(.4) rotate(40deg)", opacity: 0 }], 900, 200 + k * 170);
    },
  };

  KP.game({
    id: "roulette",
    icon: "🎡",
    name: "깜짝 돌림판",
    cat: "play",
    setup(ctx) {
      const U = KP.u;
      KP.css("roulette", `
        .rl{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:6px;padding:4px 12px 10px;position:relative;overflow:hidden;
          background:#9fbf6a url(assets/roulette/bg-p.webp) 50% 100%/cover no-repeat}
        .rl.wide{flex-direction:row;justify-content:center;gap:calc(var(--ws)*var(--fg,.17));padding:6px 12px;background-image:url(assets/roulette/bg-l.webp);background-position:50% 22%}
        /* 나무 쟁반(왼쪽 판 고르기, 오른쪽 앨범): 색 + 점토 결 + 두께 */
        .rl-tabs,.rl-album{position:relative;z-index:4;flex:0 0 auto;display:grid;gap:8px;padding:9px;border-radius:24px;justify-content:center;
          background:url(assets/roulette/grain.webp),linear-gradient(160deg,#dda268,#c07f47);
          box-shadow:inset 2px 3px 2px rgba(255,235,200,.55),inset -2px -3px 3px rgba(110,55,15,.3),0 7px 0 #8f5727,5px 13px 12px rgba(50,35,10,.32)}
        .rl-tabs{grid-template-columns:repeat(var(--tc,4),var(--ts))}
        .rl-tab{position:relative;width:var(--ts);height:var(--ts);border-radius:32%;border:0;display:flex;align-items:center;justify-content:center;padding:0;
          background:url(assets/roulette/grain.webp),#fbecce;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(150,95,40,.25),0 4px 0 #cfa873,2px 7px 5px rgba(80,40,10,.35)}
        .rl-tab .e{width:78%;height:78%}
        .rl-tab:active{transform:translateY(3px) scale(.94)}
        .rl-tab.sel{background:url(assets/roulette/grain.webp),#ffcf3f;box-shadow:inset 2px 3px 2px rgba(255,255,255,.75),inset -2px -3px 3px rgba(170,95,0,.35),0 4px 0 #c27c12,0 0 0 4px #fff3b8;transform:scale(1.05)}
        .rl-tab .rl-crown{position:absolute;top:-20%;right:-12%;width:56%;pointer-events:none;transform:rotate(14deg)}
        .rl-tab .rl-crown img{width:100%;height:auto;display:block}
        .rl-tab .rl-crown.top::after{content:"";position:absolute;left:22%;top:62%;width:56%;aspect-ratio:1;background:url(assets/roulette/star.webp) center/contain no-repeat}
        .rl-main{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;width:100%}
        .rl.wide .rl-main{flex:0 0 auto;width:auto}
        .rl-wrap{position:relative;width:var(--ws);height:var(--ws);margin-bottom:calc(var(--ws)*var(--leg,.12));touch-action:none;user-select:none;-webkit-user-select:none}
        .rl-gnd{position:absolute;left:-8%;right:-14%;top:101%;height:17%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.42),rgba(45,40,10,.2) 60%,transparent);pointer-events:none}
        .rl-stand{position:absolute;left:-6%;width:112%;top:70%;height:43%;pointer-events:none}
        .rl-wheel{position:absolute;inset:6%;border-radius:50%;will-change:transform}
        .rl-wheel canvas{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:50%}
        .rl-rim{position:absolute;inset:-3%;width:106%;height:106%;pointer-events:none;display:block}
        .rl-it{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.2);height:calc(var(--ws)*.2);margin:calc(var(--ws)*-.1) 0 0 calc(var(--ws)*-.1);pointer-events:none}
        .rl-it .e{width:100%;height:100%;display:block}
        .rl-it.win .e{animation:rl-glad .5s ease-in-out 3}
        @keyframes rl-glad{50%{transform:scale(1.25)}}
        .rl-lt{position:absolute;inset:-3%;width:106%;height:106%;pointer-events:none;opacity:.35}
        .rl-wrap.spin .rl-lt{animation:rl-blink .32s steps(1) infinite}
        .rl-wrap.spin .rl-lt.o{animation-delay:.16s}
        .rl-wrap.yay .rl-lt{animation:rl-blink .7s steps(1) infinite}
        .rl-wrap.yay .rl-lt.o{animation-delay:.35s}
        @keyframes rl-blink{0%{opacity:1}50%{opacity:0}}
        .rl-ptr{position:absolute;left:50%;top:calc(var(--ws)*-.05);width:calc(var(--ws)*.145);height:calc(var(--ws)*.178);margin-left:calc(var(--ws)*-.0725);transform-origin:50% 30%;pointer-events:none;z-index:2}
        .rl-ptr img{width:100%;height:100%;display:block}
        .rl-hub{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.31);height:calc(var(--ws)*.31);margin:calc(var(--ws)*-.155) 0 0 calc(var(--ws)*-.155);
          border-radius:50%;border:0;background:url(assets/roulette/hub.webp) center/100% 100% no-repeat;color:#fff;z-index:3;
          font-size:calc(var(--ws)*.068);-webkit-text-stroke:calc(var(--ws)*.012) #a3241a;paint-order:stroke;padding:0}
        .rl-wrap:not(.spin) .rl-hub.idle{animation:rl-beat 1.6s ease-in-out infinite}
        @keyframes rl-beat{50%{transform:scale(1.07)}}
        /* 구경꾼: 숨쉬기 → 도는 동안 두근두근 → 나오면 만세 */
        .rl-pal{position:absolute;bottom:calc(var(--ws)*-.15);width:calc(var(--ws)*var(--pw,.3));aspect-ratio:34/39;z-index:4;touch-action:none;cursor:pointer}
        .rl-pal.p0{left:calc(var(--ws)*var(--px,-.235))}
        .rl-pal.p1{right:calc(var(--ws)*var(--px,-.235))}
        .rl-pal::before{content:"";position:absolute;left:6%;right:-6%;bottom:-3%;height:15%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
        .rl-pb{position:absolute;inset:0;transform-origin:50% 100%;animation:rl-breath 3.4s ease-in-out infinite}
        .rl-pal.p1 .rl-pb{animation-delay:-1.5s}
        .rl-pb img{position:absolute;left:0;bottom:0;width:100%;height:auto;visibility:hidden}
        .rl-pal[data-m="0"] img:nth-child(1),.rl-pal[data-m="1"] img:nth-child(2),.rl-pal[data-m="2"] img:nth-child(3){visibility:visible}
        @keyframes rl-breath{50%{transform:scale(1.015,.98)}}
        .rl-wrap.spin .rl-pb{animation:rl-sway .46s ease-in-out infinite alternate}
        @keyframes rl-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
        .rl-wrap.yay .rl-pb{animation:rl-cheer .42s ease-in-out infinite alternate}
        .rl-wrap.yay .p1 .rl-pb{animation-delay:-.2s}
        @keyframes rl-cheer{from{transform:scale(1.06,.93)}to{transform:translateY(-9%) scale(.97,1.03)}}
        .rl-pop{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;z-index:5;pointer-events:none}
        /* visibility 로 숨기면 두 번째부터 큰 그림이 안 칠해지는 일이 있었음(크롬, 3번에 1번꼴 — b1w-paint.js 로 확인) → display 로 켜고 끔 */
        .rl-pop.show{display:flex}
        .rl-rays{position:absolute;inset:5.5%;background:url(assets/roulette/burst.webp) center/100% 100% no-repeat}
        .rl-pop.show .rl-rays{animation:rl-in .28s ease-out,rl-rays 14s .28s linear infinite}
        @keyframes rl-in{from{transform:scale(.3)}}
        @keyframes rl-rays{to{transform:rotate(360deg)}}
        .rl-big{position:relative;width:calc(var(--ws)*.56);height:calc(var(--ws)*.56);margin-top:-5%}
        .rl-in{width:100%;height:100%}
        .rl-in .e,.rl-in canvas{width:100%;height:100%;display:block}
        .rl-pop.show .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
        .rl-name{position:relative;margin-top:-1%;padding:.12em .7em .16em;border-radius:.6em;font-size:calc(var(--ws)*.082);line-height:1.1;color:#5b3517;white-space:nowrap;
          background:url(assets/roulette/grain.webp),#fff3da;box-shadow:inset 2px 3px 2px #fff,inset -2px -3px 3px rgba(150,95,40,.25),0 5px 0 #d3a874,3px 10px 8px rgba(80,40,10,.35)}
        .rl-new{position:absolute;top:9%;right:8%;width:calc(var(--ws)*.23);height:calc(var(--ws)*.23);display:none;background:url(assets/roulette/star.webp) center/contain no-repeat;transform:rotate(12deg)}
        .rl-pop.isnew .rl-new{display:block;animation:popBig .4s .35s backwards cubic-bezier(.2,1.6,.4,1)}
        .rl-album{grid-template-columns:repeat(4,var(--ss))}
        .rl.wide .rl-album{grid-template-columns:repeat(2,var(--ss))}
        /* 빈 칸 = 옴폭 파인 자리, 모은 칸 = 크림색 점토 위에 그림 */
        .rl-slot{width:var(--ss);height:var(--ss);border-radius:28%;border:0;display:flex;align-items:center;justify-content:center;padding:0;position:relative;
          background:#f0d9b4;box-shadow:inset 3px 4px 6px rgba(95,50,15,.5),inset -1px -2px 1px rgba(255,245,220,.8)}
        .rl-slot .e{width:80%;height:80%;display:block}
        .rl-slot:not(.got) .e{filter:brightness(0) opacity(.24)}
        .rl-slot.got{background:url(assets/roulette/grain.webp),#fff3da;box-shadow:inset 2px 3px 2px #fff,inset -2px -3px 3px rgba(150,95,40,.22),0 3px 0 #cfa873}
        /* 두 바퀴째 '반짝이 모으기': 금색 칸 */
        .rl-slot.gold{background:url(assets/roulette/grain.webp),#ffc832;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(170,95,0,.35),0 3px 0 #b97a10}
        .rl-slot.gold::after{content:"";position:absolute;right:-6%;top:-6%;width:38%;height:38%;background:url(assets/roulette/star.webp) center/contain no-repeat}
        .rl-pop.gold .rl-big::before{content:"";position:absolute;inset:-9%;border-radius:50%;background:radial-gradient(closest-side,#fff 30%,#ffd84a 62%,rgba(255,200,40,.75) 84%,transparent)}
        .rl-pop.gold .rl-in{position:relative}
        .rl-pop.gold .rl-name{background-color:#ffcf3f;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(170,95,0,.35),0 5px 0 #c27c12,3px 10px 8px rgba(80,40,10,.35)}
        /* 튀어나온 그림은 눌러서 놀 수 있음 (폴짝) */
        .rl-pop.show .rl-big{pointer-events:auto;cursor:pointer;touch-action:none}
        .rl-pop.show .rl-big.hop{animation:rl-hop .45s ease-out}
        @keyframes rl-hop{20%{transform:scale(1.1,.86)}50%{transform:translateY(-16%) scale(.96,1.08) rotate(-7deg)}80%{transform:scale(1.07,.92)}}
        /* 깜짝 선물 상자 */
        .rl-pop.gift .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1),rl-gift .9s .45s ease-in-out infinite}
        .rl-pop.gift .rl-big.hop{animation:rl-tap .28s ease-out,rl-gift .9s .28s ease-in-out infinite}
        @keyframes rl-gift{0%,55%,100%{transform:none}65%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}85%{transform:rotate(-4deg)}}
        @keyframes rl-tap{40%{transform:scale(1.18,.82)}}
        .rl-it.gift .e{animation:rl-glad .6s ease-in-out infinite}
        .rl-slot.in{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
        .rl-fly{position:fixed;z-index:80;pointer-events:none;left:0;top:0}
        .rl-fly .e{width:100%;height:100%;display:block}
        .rl-fx{position:absolute;left:0;top:0;z-index:7;pointer-events:none}
        .rl-puff{border-radius:50%;background:radial-gradient(circle at 36% 32%,#fffdf6,#ecdcc0 75%)}
        .rl-water{border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff 8%,#8fd6f7 40%,#4aa5dc)}
        .rl-ring{border-radius:50%;border:calc(var(--ws)*.022) solid #fff3da}
        @media (prefers-reduced-motion:reduce){.rl-pb,.rl-wrap:not(.spin) .rl-hub.idle{animation:none}}
      `);
      const root = U.el("div", "rl");
      const tabs = U.el("div", "rl-tabs");
      const main = U.el("div", "rl-main");
      const wrap = U.el("div", "rl-wrap");
      const wheel = U.el("div", "rl-wheel");
      // 고정된 테두리(윤기·안쪽 그늘 포함)와 전구 불빛 두 장(짝·홀) — 불빛은 투명도만 바꿔 가벼움
      const im = (n, cls) => {
        const i = U.el("img", cls || "");
        i.src = DIR + n + ".webp";
        i.alt = "";
        i.draggable = false;
        return i;
      };
      const ptr = U.el("div", "rl-ptr");
      ptr.append(im("ptr"));
      const hub = U.el("button", "rl-hub idle", "돌려!");
      const pop = U.el("div", "rl-pop", '<div class="rl-rays"></div><div class="rl-big"><div class="rl-in"></div></div><div class="rl-name"></div><div class="rl-new"></div>');
      const pals = PAL.map((n, i) => {
        const p = U.el("div", "rl-pal p" + i, '<div class="rl-pb">' + ["", "-wow", "-cheer"].map((k) => '<img src="assets/blocks/' + n + k + '.webp" alt="" draggable="false">').join("") + "</div>");
        p.dataset.m = 0;
        ctx.fast(p, () => this.palTap(ctx, i));
        return p;
      });
      wrap.append(U.el("div", "rl-gnd"), im("stand", "rl-stand"), wheel, im("frame", "rl-rim"), im("glow0", "rl-lt"), im("glow1", "rl-lt o"), ptr, hub, pop, ...pals);
      // 점토 그림을 못 읽으면 그 자리만 SVG 로 (오프라인 저장 실패 등)
      root.addEventListener("error", (e) => {
        const g = e.target && e.target.dataset && e.target.dataset.em;
        if (g) (e.target.removeAttribute("data-em"), (e.target.src = KP.esrc(g, "flat") || ""));
      }, true);
      ctx.rlFace = new Image();
      ctx.rlFace.onload = () => ctx.rlPaint && ctx.rlPaint();
      ctx.rlFace.src = DIR + "face.webp";
      ctx.rlPals = pals;
      main.append(wrap);
      const album = U.el("div", "rl-album");
      root.append(tabs, main, album);
      ctx.body.append(root);
      Object.assign(ctx, { rlRoot: root, rlTabs: tabs, rlWrap: wrap, rlWheel: wheel, rlPtr: ptr, rlHub: hub, rlPop: pop, rlAlbum: album });

      ctx.rlSize = () => {
        const W = root.clientWidth,
          H = root.clientHeight;
        if (!W || !H) return;
        const wide = W > H * 1.25;
        root.classList.toggle("wide", wide);
        const css = (k, v) => root.style.setProperty(k, v);
        let ts, ss, ws;
        if (wide) {
          const low = H < 400; // 폰 가로: 받침은 아래로 살짝 잘리게 두고 돌림판을 크게
          ts = U.clamp(Math.round((H - 44) / 4 - 8), 40, 84);
          ss = U.clamp(Math.round((H - 44) / 4 - 8), 40, 104);
          css("--tc", 2);
          css("--leg", low ? 0.05 : 0.12);
          css("--fg", 0.17);
          css("--px", -0.26);
          css("--pw", 0.35);
          ws = Math.min((H - 14) / (low ? 1.1 : 1.19), (W - 2 * ts - 2 * ss - 90) / 1.36);
        } else {
          ts = U.clamp(Math.round(Math.min(W / 6, H / 11)), 44, 76);
          ss = U.clamp(Math.round(Math.min((W - 64) / 4 - 8, H * 0.105)), 40, 96);
          const one = W >= 8 * ts + 110; // 태블릿 세로: 한 줄, 폰 세로: 4개씩 두 줄
          css("--tc", one ? 8 : 4);
          css("--leg", 0.12);
          css("--px", -0.03);
          css("--pw", 0.27);
          ws = Math.min(W - 30, (H - (one ? ts + 30 : 2 * ts + 34) - 2 * ss - 76) / 1.17);
        }
        ws = Math.max(150, Math.round(ws));
        root.style.setProperty("--ts", ts + "px");
        root.style.setProperty("--ss", ss + "px");
        root.style.setProperty("--ws", ws + "px");
        ctx.rlItems && ctx.rlPlace();
        ctx.rlPaint && ctx.rlPaint();
      };
      addEventListener("resize", () => ctx._active && ctx.rlSize());

      // 손가락으로 돌림판 돌리기: 누른 채 움직이면 따라 돌고, 놓을 때 빠르기로 휙
      let drag = null;
      const angOf = (e) => {
        const r = wrap.getBoundingClientRect();
        return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
      };
      wheel.addEventListener("pointerdown", (e) => {
        if (!ctx._active) return;
        e.preventDefault();
        KP.audio.unlock();
        if (ctx.rlBusy) return this.nudge(ctx); // 도는 중에 눌러도 바로 반응(화살표 톡 + 구경꾼 폴짝), 결과는 그대로
        KP.audio.sfx("tick");
        try { wheel.setPointerCapture(e.pointerId); } catch (_) {}
        const a = angOf(e);
        drag = { t0: e.timeStamp, id: e.pointerId, last: a, r0: ctx.rlRot, moved: 0, hist: [[e.timeStamp, ctx.rlRot]] };
        ctx._idleAt = Date.now();
      });
      wheel.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id || ctx.rlBusy) return;
        const a = angOf(e);
        let d = a - drag.last;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        drag.last = a;
        drag.moved += Math.abs(d);
        this.setRot(ctx, ctx.rlRot + d);
        const now = e.timeStamp; // 처리한 때가 아니라 손가락이 움직인 때 (느린 기기에서 빠르기가 작게 나오지 않게)
        drag.hist.push([now, ctx.rlRot]);
        while (drag.hist.length > 2 && now - drag.hist[0][0] > 90) drag.hist.shift();
      });
      const up = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const h = drag.hist,
          d0 = drag,
          moved = drag.moved;
        drag = null;
        if (!ctx._active || ctx.rlBusy) return;
        const now = e.timeStamp;
        const [t0, r0] = h[0];
        let v = now - t0 > 8 ? (ctx.rlRot - r0) / (now - t0) : 0; // 도/ms
        // 어린아이는 힘없이 쓱 밀 때가 많음: 멈추지 않고 뗐으면 전체로 밀어 준 빠르기도 봄
        const net = ctx.rlRot - d0.r0;
        if (now - h[h.length - 1][0] < 150 && Math.abs(net) > 15 && Math.abs(net / (now - d0.t0)) > Math.abs(v)) v = net / (now - d0.t0);
        if (Math.abs(v) > 0.08) this.spin(ctx, Math.sign(v), U.clamp(Math.abs(v) / 0.6, 0.5, 1));
        else if (moved < 12) this.spin(ctx, 1, 0.6); // 콕 누르기만 해도 돎
        // 아주 천천히 끌다 놓으면 그 자리에 둠 (어린아이가 살살 밀어도 돌게 문턱을 0.25→0.08 로 낮춤) (다시 휙 밀면 돎)
      };
      wheel.addEventListener("pointerup", up);
      wheel.addEventListener("pointercancel", (e) => drag && e.pointerId === drag.id && (drag = null));
      ctx.fast(hub, () => {
        hub.classList.remove("idle"); // 두근거림이 눌림을 덮지 않게
        hub.animate([{ transform: "scale(1)" }, { transform: "scale(.88)", offset: 0.3 }, { transform: "scale(1.05)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
        if (ctx.rlBusy) this.nudge(ctx);
        else this.spin(ctx, 1, 0.75);
      });
      // 튀어나온 그림·선물 상자 누르기
      ctx.fast(U.$(".rl-big", pop), () => ctx.rlPopTap && ctx.rlPopTap());
      SM() && SM().load && SM().load(["drums", "piano", "guitar", "shaker"]).catch(() => {});
    },

    start(ctx) {
      const st = KP.store.get("roulette", null);
      // 예전 기록(판 4개, gold 없음)도 그대로 이어 씀: 모자란 판만 빈 칸으로 채움
      const okSt = st && typeof st === "object" && Array.isArray(st.got) ? st : { b: 0, got: [], spins: 0 };
      const fill = (a) => BOARDS.map((_, i) => (Array.isArray(a) && Array.isArray(a[i]) ? [...new Set(a[i].filter((x) => x >= 0 && x < N))] : []));
      const grew = okSt.got.length > 0 && okSt.got.length < BOARDS.length; // 판이 늘어난 뒤 처음 엶
      okSt.got = fill(okSt.got);
      okSt.gold = fill(okSt.gold);
      if (!BOARDS[okSt.b]) okSt.b = 0;
      // 보던 판을 이미 다 모았으면 금색 모으기보다 새로 생긴(덜 모은) 판을 먼저 보여 줌
      if (grew && okSt.got[okSt.b].length >= N) okSt.b = okSt.got.findIndex((g) => g.length < N);
      ctx.rlSt = okSt;
      ctx.rlPopTap = null;
      ctx.rlDry = 0;
      ctx.rlGiftIn = 3; // 이번에 열고 네 번째 돌릴 때 첫 선물
      ctx.rlBusy = false;
      ctx.rlRot = 0;
      ctx.rlLast = -1;
      ctx.rlPop.className = "rl-pop";
      ctx.rlWrap.classList.remove("spin", "yay");
      // 장난 도중에 나갔다 오면 구경꾼이 앞으로 나온 채(간식)·날아가는 채로 남지 않게
      ctx.rlPals.forEach((p) => {
        p.style.zIndex = "";
        p.getAnimations && p.getAnimations().forEach((a) => a.cancel());
      });
      this.mood(ctx, 0);
      document.querySelectorAll(".rl-fly,.rl-fx").forEach((n) => n.remove());
      this.tabs(ctx);
      this.board(ctx, ctx.rlSt.b, false);
      requestAnimationFrame(() => ctx._active && ctx.rlSize());
      ctx.say("🎡 휙 돌려 봐요! 뭐가 나올까?");
      this.idleHint(ctx);
      // 다른 판 그림도 미리 받아 둠 (판을 바꿀 때 빈 칸이 안 보이게, 한 판씩 천천히)
      ctx.after(1500, () => {
        if (ctx.rlPre) return;
        ctx.rlPre = true;
        let k = 0;
        const id = ctx.every(500, () => {
          if (k >= BOARDS.length) return ctx.cancel(id);
          BOARDS[k++].items.forEach((it) => (new Image().src = DIR + slug(it[0]) + ".webp"));
        });
      });
    },

    stop(ctx) {
      ctx.rlBusy = false;
      document.querySelectorAll(".rl-fly,.rl-fx").forEach((n) => n.remove());
    },

    /* 구경꾼 표정: 0 기다림, 1 우와, 2 만세 */
    mood(ctx, m) {
      ctx.rlPals.forEach((p) => (p.dataset.m = m));
    },
    /* 구경꾼을 누르면 폴짝 */
    palTap(ctx, i) {
      const p = ctx.rlPals[i],
        was = ctx.rlWrap.classList.contains("yay") ? 2 : ctx.rlWrap.classList.contains("spin") ? 1 : 0;
      p.dataset.m = 2;
      p.animate([{ transform: "none" }, { transform: "scale(1.1,.85)", offset: 0.18 }, { transform: "translateY(-32%) scale(.95,1.07) rotate(" + (i ? 8 : -8) + "deg)", offset: 0.5 }, { transform: "scale(1.08,.9)", offset: 0.82 }, { transform: "none" }], { duration: 520, easing: "ease-in-out" });
      A.sfx("boing");
      A.note(i ? "G5" : "E5", { inst: "marimba", dur: 0.2, vol: 0.2, when: 0.08 });
      ctx.after(620, () => p.dataset.m === "2" && !ctx.rlWrap.classList.contains("yay") && (p.dataset.m = ctx.rlWrap.classList.contains("spin") ? 1 : was === 2 ? 0 : was));
    },
    /* 화살표 톡 (다시 배치 계산을 시키지 않게 animate 로) */
    flick(ctx, big) {
      ctx.rlPtr.animate([{ transform: "rotate(0)" }, { transform: "rotate(" + (big ? -26 : -16) + "deg)", offset: 0.4 }, { transform: "rotate(0)" }], { duration: big ? 220 : 120, easing: "ease-out" });
    },
    nudge(ctx) {
      A.sfx("pop");
      if (ctx.rlWrap.classList.contains("spin")) {
        this.flick(ctx, true);
        const p = KP.u.pick(ctx.rlPals);
        p.animate([{ transform: "none" }, { transform: "translateY(-14%)", offset: 0.45 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      }
    },

    save(ctx) {
      KP.store.set("roulette", ctx.rlSt);
    },

    idleHint(ctx) {
      ctx.rlHub.classList.add("idle");
      ctx.hint(() => ctx.rlHub, "가운데를 콕 눌러도 돌아가요!");
    },

    /* 이 판에서 지금 모으는 목록: 첫 바퀴는 got, 다 모았으면 금색(gold) */
    lap(ctx) {
      const b = ctx.rlSt.b;
      return ctx.rlSt.got[b].length < N ? ctx.rlSt.got[b] : ctx.rlSt.gold[b];
    },

    /* 판 단추 8개 (다 모은 판은 왕관, 금색까지 다 모으면 별 단 왕관) */
    tabs(ctx) {
      const U = KP.u;
      ctx.rlTabs.innerHTML = "";
      ctx.rlTabBtns = BOARDS.map((B, i) => {
        const b = U.el("button", "rl-tab", pic(B.icon));
        if (ctx.rlSt.got[i].length >= N) b.insertAdjacentHTML("beforeend", '<span class="rl-crown' + (ctx.rlSt.gold[i].length >= N ? " top" : "") + '"><img src="' + DIR + 'crown.webp" alt="" draggable="false"></span>');
        ctx.tap(b, () => {
          if (i === ctx.rlSt.b) return;
          if (ctx.rlBusy) {
            // 도는 중에는 판을 못 바꾸지만, 눌렀는데 아무 일도 없으면 고장 난 줄 앎 → 도리도리
            U.replay(b, "wig");
            return A.sfx("boing");
          }
          KP.audio.sfx("select");
          this.board(ctx, i, true);
          ctx.say(B.icon + " " + B.name + "! 휙 돌려 봐요!");
          this.idleHint(ctx);
        });
        ctx.rlTabs.appendChild(b);
        return b;
      });
    },

    /* 판 그리기: 칸 8개 + 그림 + 앨범 */
    board(ctx, bi, anim) {
      const U = KP.u,
        B = BOARDS[bi];
      ctx.rlSt.b = bi;
      this.save(ctx);
      ctx.rlTabBtns.forEach((b, i) => b.classList.toggle("sel", i === bi));
      // 칸: 위(0도)부터 시계 방향, 칸 i 의 가운데 = i*45도
      // 칸 색은 여기서 칠하고, 점토 두께·손자국(face.webp)은 곱하기로 한 번만 얹음 → 도는 동안은 그림 한 장을 돌리기만
      const cv = U.el("canvas");
      ctx.rlPaint = () => {
        const px = Math.min(840, Math.round((ctx.rlWrap.clientWidth || 300) * 0.88 * Math.min(2, devicePixelRatio || 1)));
        const key = px + "|" + bi + "|" + ctx.rlFace.naturalWidth;
        if (cv._k === key) return;
        cv._k = key;
        cv.width = cv.height = px;
        const g = cv.getContext("2d", { willReadFrequently: true }), // 따로 겹(레이어)을 만들지 않게 → 돌림판 전체가 한 장으로 돎
          R = px / 2;
        for (let i = 0; i < N; i++) {
          const a0 = ((i * STEP - STEP / 2 - 90) * Math.PI) / 180;
          g.beginPath();
          g.moveTo(R, R);
          g.arc(R, R, R, a0, a0 + (STEP * Math.PI) / 180 + 0.01);
          g.closePath();
          g.fillStyle = B.col[i];
          g.fill();
        }
        if (ctx.rlFace.naturalWidth) {
          g.globalCompositeOperation = "multiply";
          g.drawImage(ctx.rlFace, 0, 0, px, px);
        }
        // 그림 밑 접촉 그림자 (판과 같이 돌므로 방향 없이 둥글게)
        g.globalCompositeOperation = "source-over";
        for (let i = 0; i < N; i++) {
          const a = (i * STEP * Math.PI) / 180,
            x = R + Math.sin(a) * R * 0.705,
            y = R - Math.cos(a) * R * 0.705,
            r = R * 0.255,
            q = g.createRadialGradient(x, y, r * 0.45, x, y, r);
          q.addColorStop(0, "rgba(70,35,10,.34)");
          q.addColorStop(1, "rgba(70,35,10,0)");
          g.fillStyle = q;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
      };
      ctx.rlPaint();
      ctx.rlWheel.innerHTML = "";
      ctx.rlWheel.appendChild(cv);
      ctx.rlItems = B.items.map((it, i) => {
        const d = U.el("div", "rl-it", pic(it[0]));
        d.dataset.i = i;
        ctx.rlWheel.appendChild(d);
        return d;
      });
      this.place(ctx);
      ctx.rlPlace = () => this.place(ctx);
      // 앨범
      ctx.rlAlbum.innerHTML = "";
      ctx.rlSlots = B.items.map((it, i) => {
        const sl = U.el("button", "rl-slot"); // 그림은 paintAlbum 이 넣음
        ctx.tap(sl, () => this.slotTap(ctx, i));
        ctx.rlAlbum.appendChild(sl);
        return sl;
      });
      this.paintAlbum(ctx);
      if (anim) {
        U.replay(ctx.rlWrap, "pop");
        KP.audio.sfx("whoosh");
      }
    },

    place(ctx) {
      const ws = ctx.rlWrap.clientWidth || 300;
      const r = ws * 0.31;
      ctx.rlItems.forEach((d, i) => {
        d.style.transform = "rotate(" + i * STEP + "deg) translateY(" + -r + "px)";
      });
    },

    paintAlbum(ctx) {
      const got = ctx.rlSt.got[ctx.rlSt.b],
        gold = ctx.rlSt.gold[ctx.rlSt.b];
      ctx.rlSlots.forEach((sl, i) => {
        const has = got.includes(i);
        // 아직 안 나온 칸의 그림자는 또렷한 SVG, 모은 칸은 점토
        const k = has ? "got" : "flat";
        if (sl.dataset.k !== k) {
          sl.dataset.k = k;
          const em = BOARDS[ctx.rlSt.b].items[i][0];
          sl.innerHTML = has ? pic(em) : KP.E(em, "flat");
        }
        sl.classList.toggle("got", has);
        sl.classList.toggle("gold", gold.includes(i));
      });
    },

    slotTap(ctx, i) {
      const U = KP.u;
      const it = BOARDS[ctx.rlSt.b].items[i];
      const sl = ctx.rlSlots[i];
      if (ctx.rlSt.got[ctx.rlSt.b].includes(i)) {
        U.replay(sl, "jump");
        KP.audio.sfx("pop");
        if (!ctx.rlBusy) this.sound(ctx, it, it[1] + "! " + it[2]);
      } else {
        U.replay(sl, "wig");
        KP.audio.sfx("boing");
        if (!ctx.rlBusy) KP.voice.say("뭐가 나올까? 휙 돌려 봐요!");
      }
    },

    /* 이름을 말하고, 음악 판이면 이어서 악기 소리 */
    sound(ctx, it, text) {
      const tok = (ctx.rlSnd = {}),
        sess = ctx._session; // 나갔다 바로 다시 들어왔을 때 앞 판 악기 소리가 나지 않게
      const p = KP.voice.say(text.trim());
      return it[3] ? p.then(() => ctx._active && ctx._session === sess && ctx.rlSnd === tok && it[3]()) : p;
    },

    setRot(ctx, r) {
      ctx.rlRot = r;
      ctx.rlWheel.style.transform = "rotate(" + r + "deg)";
      // 칸 경계(칸 가운데 ±22.5도)를 지날 때마다 딱 + 화살표 톡
      const k = Math.floor((r + STEP / 2) / STEP);
      if (ctx.rlTick !== undefined && k !== ctx.rlTick) {
        const now = performance.now();
        if (!ctx.rlTickAt || now - ctx.rlTickAt > 55) {
          ctx.rlTickAt = now;
          KP.audio.sfx("tick");
          this.flick(ctx);
        }
      }
      ctx.rlTick = k;
    },

    /* 무엇이 나올지 먼저 고르고(안 나온 것 3배), 거기서 멈추게 돌림 */
    pick(ctx, sure) {
      const got = this.lap(ctx);
      // 이미 있는 것만 3번 연달아 나왔으면 이번엔 꼭 새 그림 (마지막 한 칸이 안 나와 30번 넘게 돌리는 일 방지). 선물 칸도 꼭 새 그림
      const dry = (sure || (ctx.rlDry || 0) >= 3) && got.length < N;
      const w = [];
      for (let i = 0; i < N; i++) w.push(dry && got.includes(i) ? 0 : (got.includes(i) ? 1 : 3) * (i === ctx.rlLast ? 0.25 : 1));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < N; i++) if ((r -= w[i]) < 0) return i;
      return N - 1;
    },

    spin(ctx, dir, power) {
      const U = KP.u;
      if (ctx.rlBusy || !ctx._active) return;
      ctx.rlBusy = true;
      ctx.hint(null);
      ctx.rlHub.classList.remove("idle");
      ctx.rlItems.forEach((d) => d.classList.remove("win"));
      ctx.rlWrap.classList.remove("yay");
      ctx.rlWrap.classList.add("spin");
      this.mood(ctx, 1);
      A.sfx("whoosh");
      // 깜짝 선물 차례면 멈출 칸을 🎁 로 바꿔 두고 돌림 (다 모은 금색 판에는 없음 — 새 그림을 줄 수 없어서)
      const gift = ctx.rlGiftIn <= 0 && this.lap(ctx).length < N;
      if (!gift) ctx.rlGiftIn--;
      const target = this.pick(ctx, gift);
      if (gift) {
        ctx.rlGiftIn = 3 + U.rand(3);
        ctx.rlItems[target].innerHTML = pic("🎁");
        ctx.rlItems[target].classList.add("gift");
      }
      // 화살표(위, 0도)에 칸 target 이 오려면 회전 ≡ -target*45 (칸 안에서 살짝 어긋나게 ±14도)
      const want = -target * STEP + U.randf(-14, 14);
      const turns = Math.round(2 + power * 3); // 3~5바퀴
      const r0 = ctx.rlRot;
      const delta = dir > 0 ? mod(want - r0, 360) + turns * 360 : -(mod(r0 - want, 360) + turns * 360);
      const dur = 2600 + power * 1400; // 3.3~4초
      const t0 = performance.now();
      // 끝으로 갈수록 천천히 (마지막 칸 몇 개는 두근두근 느리게)
      const ease = (p) => 1 - Math.pow(1 - p, 3.2);
      ctx.loop(() => {
        const p = Math.min(1, (performance.now() - t0) / dur);
        this.setRot(ctx, r0 + delta * ease(p));
        if (p >= 1) {
          ctx.rlRot = mod(ctx.rlRot, 360);
          ctx.rlTick = Math.floor((ctx.rlRot + STEP / 2) / STEP);
          ctx.rlWheel.style.transform = "rotate(" + ctx.rlRot + "deg)";
          this.reveal(ctx, target, gift);
          return false;
        }
      });
    },

    /* 🎁 상자: 톡톡톡 세 번이면 열림. 4초쯤 안 누르면 저절로 한 번씩 톡 → 아이가 몰라도 막히지 않음 */
    openGift(ctx) {
      const U = KP.u;
      const pop = ctx.rlPop,
        big = U.$(".rl-big", pop);
      U.$(".rl-in", pop).innerHTML = pic("🎁");
      big.classList.remove("hop");
      U.$(".rl-name", pop).textContent = "톡톡톡!";
      pop.className = "rl-pop show gift";
      A.sfx("sparkle");
      ctx.say("🎁 깜짝 선물! 톡톡톡 열어 봐요!");
      return new Promise((res) => {
        let k = 0,
          last = performance.now();
        const tap = () => {
          if (k >= 3) return;
          k++;
          last = performance.now();
          U.replay(big, "hop");
          A.note(["C5", "E5", "G5"][k - 1], { inst: "marimba", dur: 0.25, vol: 0.3 });
          A.sfx("pop");
          if (k === 3) {
            ctx.rlPopTap = null;
            ctx.after(260, res);
          }
        };
        ctx.rlPopTap = tap;
        const auto = ctx.every(500, () => {
          if (k >= 3) return ctx.cancel(auto);
          if (performance.now() - last > (k ? 2200 : 4500)) tap();
        });
      });
    },

    async reveal(ctx, i, gift) {
      const U = KP.u;
      const bi = ctx.rlSt.b,
        B = BOARDS[bi],
        it = B.items[i];
      const got = this.lap(ctx);
      const gold = got === ctx.rlSt.gold[bi]; // 두 바퀴째: 반짝이 모으기
      const isNew = !got.includes(i);
      ctx.rlLast = i;
      ctx.rlWrap.classList.remove("spin");
      this.flick(ctx, true);
      ctx.rlItems[i].classList.add("win");
      A.sfx("pop");
      await ctx.wait(380);
      if (!ctx._active) return;
      // 짠! 크게 튀어나와 춤
      const pop = ctx.rlPop,
        big = U.$(".rl-big", pop);
      if (gift) {
        await this.openGift(ctx);
        if (!ctx._active) return;
        ctx.rlItems[i].innerHTML = pic(it[0]);
        ctx.rlItems[i].classList.remove("gift");
        pop.className = "rl-pop";
        void pop.offsetWidth; // 튀어나오는 움직임을 처음부터
      }
      const inn = U.$(".rl-in", pop);
      inn.getAnimations && inn.getAnimations().forEach((a) => a.cancel());
      inn.innerHTML = pic(it[0]);
      big.classList.remove("hop");
      U.$(".rl-name", pop).textContent = it[1] + "!";
      pop.className = "rl-pop show" + (isNew ? " isnew" : "") + (gold && isNew ? " gold" : "");
      // 눌러서 놀기: 폴짝 + 뽁 (말은 끊지 않음)
      let hops = 0;
      ctx.rlPopTap = () => {
        U.replay(big, "hop");
        A.sfx("boing");
        A.note(A.SCALE[Math.min(7 + hops++, 11)], { inst: "bell", dur: 0.25, vol: 0.18 });
        const q = big.getBoundingClientRect();
        if (hops <= 6) KP.confetti(14, q.left + q.width / 2, q.top + q.height * 0.3);
      };
      A.sfx("sparkle");
      if (isNew) A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.09, inst: "bell", vol: 0.22 });
      ctx.rlWrap.classList.add("yay");
      this.mood(ctx, 2);
      const act = ACTS[B.k];
      if (act) ctx.after(450, () => act(stage(ctx, it, i)));
      const r = ctx.rlWrap.getBoundingClientRect();
      KP.confetti(isNew ? 60 : 20, r.left + r.width / 2, r.top + r.height * 0.4);
      ctx.rlSt.spins = (ctx.rlSt.spins || 0) + 1;
      if (isNew) got.push(i);
      ctx.rlDry = isNew ? 0 : (ctx.rlDry || 0) + 1;
      this.save(ctx);
      const hi = gold && isNew ? "반짝반짝! " : "짠! ";
      ctx.say(hi + it[0] + " " + it[1] + "! " + it[2], false);
      ctx.instr = (hi + it[1] + "! " + it[2]).trim();
      const said = this.sound(ctx, it, ctx.instr);
      await Promise.all([ctx.wait(2600), said]); // 장난(0.45초 뒤 시작, 가장 긴 것 2.59초에 끝남)이 끝까지 가게
      if (it[3]) await ctx.wait(1300); // 악기 소리를 듣는 시간
      if (!ctx._active) return;
      ctx.rlPopTap = null;
      // 앨범으로 쏙 (새 그림은 날아가 붙고, 있던 그림은 앨범 칸이 콩)
      await this.toAlbum(ctx, i, isNew);
      if (!ctx._active) return;
      ctx.rlItems[i].classList.remove("win");
      ctx.rlWrap.classList.remove("yay");
      this.mood(ctx, 0);
      // 시간이 끝나 '마지막 판'을 기다리면 한 번 돌린 것으로 마무리
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) return KP.lastRoundNow();
      if (isNew && got.length >= N) return this.complete(ctx, bi, gold);
      ctx.rlBusy = false;
      ctx.say(U.pick(["🎡 또 돌려 볼까?", "🎡 휙 돌려 봐요!", "🎡 한 번 더!"]), false);
      this.idleHint(ctx);
    },

    toAlbum(ctx, i, isNew) {
      const U = KP.u;
      const pop = ctx.rlPop,
        sl = ctx.rlSlots[i];
      const big = U.$(".rl-big", pop),
        sess = ctx._session;
      const a = big.getBoundingClientRect(),
        b = sl.getBoundingClientRect();
      const fly = U.el("div", "rl-fly", pic(BOARDS[ctx.rlSt.b].items[i][0]));
      Object.assign(fly.style, { width: a.width + "px", height: a.height + "px" });
      document.body.appendChild(fly);
      pop.className = "rl-pop";
      const sc = (b.width * 0.76) / a.width;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2),
        dy = b.top + b.height / 2 - (a.top + a.height / 2);
      KP.audio.sfx("whoosh");
      const anim = fly.animate(
        [
          { transform: "translate(" + a.left + "px," + a.top + "px) scale(1)" },
          { transform: "translate(" + (a.left + dx * 0.5) + "px," + (a.top + dy * 0.5 - 60) + "px) scale(" + (1 + sc) / 2 + ")", offset: 0.5 },
          { transform: "translate(" + (a.left + dx) + "px," + (a.top + dy) + "px) scale(" + sc + ")" },
        ].map((k) => Object.assign(k, { transformOrigin: "50% 50%" })),
        { duration: 650, easing: "ease-in-out", fill: "forwards" }
      );
      return new Promise((res) => {
        let done = false;
        const fin = () => {
          if (done) return;
          done = true;
          fly.remove();
          // 날아가는 중에 나갔다 바로 다시 들어오면 앞 판의 뒷정리가 새 판을 건드리지 않게 (session 확인)
          if (!ctx._active || ctx._session !== sess) return;
          this.paintAlbum(ctx);
          U.replay(sl, isNew ? "in" : "jump");
          KP.audio.sfx(isNew ? "sticker" : "pop");
          ctx.after(350, res);
        };
        anim.onfinish = fin;
        ctx.after(900, fin); // 애니메이션이 안 끝나는 기기 대비
      });
    },

    /* 한 판 다 모음 → 큰 축하 → 다음 안 모은 판으로 */
    async complete(ctx, bi, gold) {
      const B = BOARDS[bi];
      this.tabs(ctx);
      ctx.rlTabBtns.forEach((b, i) => b.classList.toggle("sel", i === bi));
      ctx.rlSlots.forEach((s, k) => ctx.after(k * 90, () => KP.u.replay(s, "jump")));
      await ctx.wait(900);
      if (!ctx._active) return;
      const ok = await ctx.win({ big: true, noLevel: true, msg: (gold ? "🏆 " : "") + B.done, say: B.done });
      if (!ok || !ctx._active) return;
      // 다음 판: 아직 다 못 모은 판 → 없으면 금색을 덜 모은 판
      const order = BOARDS.map((_, k) => (bi + 1 + k) % BOARDS.length);
      let next = order.find((j) => ctx.rlSt.got[j].length < N);
      const lap2 = next === undefined;
      if (lap2) next = order.find((j) => ctx.rlSt.gold[j].length < N);
      ctx.rlBusy = false;
      if (next === undefined) {
        // 금색까지 전부 모음: 그대로 계속 돌릴 수 있음
        ctx.say("🏆 다 모았어요! 또 돌려 볼까?");
      } else if (lap2) {
        this.board(ctx, next, true);
        ctx.say("✨ 이번엔 반짝이를 모아요! " + BOARDS[next].icon + " " + BOARDS[next].name + "!");
      } else {
        this.board(ctx, next, true);
        ctx.say("🎡 다음 돌림판! " + BOARDS[next].icon + " " + BOARDS[next].name + "!");
      }
      this.idleHint(ctx);
    },
  });
})();
