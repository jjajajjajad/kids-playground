/* 깜짝 돌림판 — 휙 돌리면 짠! 선물이 나와요 (지는 일 없음)
   - 돌림판을 손가락으로 휙 밀거나(미는 힘만큼 많이 돎), 가운데 '돌려!' 를 콕
   - 칸 경계를 지날 때마다 딱딱 소리 + 화살표가 톡톡 튐, 점점 느려지다 멈춤
   - 멈춘 그림이 크게 튀어나와 춤추고 이름·소리를 말해 줌("짠! 사자! 어흥!") → 아래 앨범으로 쏙
   - 앨범: 판마다 8칸(아직 안 나온 건 그림자), 다 모으면 큰 축하 → 다음 판으로
   - 판 8개(동물·간식·탈것·바다·농장·음악·채소·하늘)는 언제든 골라 돌릴 수 있음, 다 모은 판은 👑
   - 다 모은 판을 또 돌리면 '반짝이 모으기': 같은 그림이 금색으로 나와 앨범 칸이 금색으로 바뀜 → 8칸 다 금색이면 🏆
   - 깜짝 선물: 4~6번에 한 번은 돌림판에 🎁 칸이 생겨 거기 멈춤 → 상자를 톡톡톡 열면 꼭 새 그림 (가만히 있어도 저절로 열림)
   - 튀어나온 그림을 누르면 폴짝 뛰고 소리를 냄. 음악 판은 진짜 악기 소리(KP.sampler, 없으면 합성음)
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
  const mod = (a, m) => ((a % m) + m) % m;

  KP.game({
    id: "roulette",
    icon: "🎡",
    name: "깜짝 돌림판",
    cat: "play",
    setup(ctx) {
      const U = KP.u;
      KP.css("roulette", `
        .rl{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:6px;padding:4px 12px 10px;position:relative}
        .rl.wide{flex-direction:row;justify-content:center;gap:clamp(10px,2vw,28px);padding:6px 12px}
        .rl-tabs{flex:0 0 auto;display:grid;grid-template-columns:repeat(var(--tc,4),var(--ts));gap:8px 10px;justify-content:center}
        .rl-tab{position:relative;width:var(--ts);height:var(--ts);border-radius:30%;background:linear-gradient(#fff,#f3ece2);border:2.5px solid #fff;
          box-shadow:0 4px 0 #c9b49a;display:flex;align-items:center;justify-content:center;padding:0}
        .rl-tab .e{width:72%;height:72%}
        .rl-tab:active{transform:translateY(3px);box-shadow:0 1px 0 #c9b49a}
        .rl-tab.sel{background:linear-gradient(#fff8db,#fcd34d);box-shadow:0 5px 0 #b45309,0 0 0 3px #fde047}
        .rl-tab .rl-crown{position:absolute;top:-22%;right:-14%;width:58%;height:58%;pointer-events:none}
        .rl-tab .rl-crown .e{width:100%;height:100%}
        .rl-main{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;width:100%}
        .rl.wide .rl-main{flex:0 0 auto;width:auto}
        .rl-wrap{position:relative;width:var(--ws);height:var(--ws);touch-action:none;user-select:none;-webkit-user-select:none}
        .rl-wheel{position:absolute;inset:0;border-radius:50%;will-change:transform}
        .rl-wheel svg,.rl-rim{position:absolute;inset:0;width:100%;height:100%;display:block}
        .rl-rim{pointer-events:none}
        .rl-it{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.19);height:calc(var(--ws)*.19);margin:calc(var(--ws)*-.095) 0 0 calc(var(--ws)*-.095);pointer-events:none}
        .rl-it .e{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 1px rgba(0,0,0,.18))}
        .rl-it.win .e{animation:rl-glad .5s ease-in-out 3}
        @keyframes rl-glad{50%{transform:scale(1.25)}}
        .rl-lt{fill:#fff7c2;opacity:.55}
        .rl-wrap.spin .rl-lt{animation:rl-blink .32s steps(1) infinite}
        .rl-wrap.spin .rl-lt.o{animation-delay:.16s}
        @keyframes rl-blink{0%{opacity:1}50%{opacity:.25}}
        .rl-ptr{position:absolute;left:50%;top:calc(var(--ws)*-.045);width:calc(var(--ws)*.13);height:calc(var(--ws)*.16);margin-left:calc(var(--ws)*-.065);
          transform-origin:50% 22%;pointer-events:none;z-index:2;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25))}
        .rl-ptr svg{width:100%;height:100%;display:block}
        .rl-ptr.tk{animation:rl-tk .12s ease-out}
        @keyframes rl-tk{40%{transform:rotate(-16deg)}}
        .rl-hub{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.27);height:calc(var(--ws)*.27);margin:calc(var(--ws)*-.135) 0 0 calc(var(--ws)*-.135);
          border-radius:50%;border:calc(var(--ws)*.012) solid #fff;background:radial-gradient(circle at 35% 30%,#ff9a7a,#ef4444 70%);color:#fff;z-index:3;
          font-size:calc(var(--ws)*.065);box-shadow:0 calc(var(--ws)*.012) 0 #b91c1c,0 4px 10px rgba(0,0,0,.2);-webkit-text-stroke:1px #b91c1c;paint-order:stroke;padding:0}
        .rl-hub:active{transform:translateY(3px);box-shadow:0 2px 0 #b91c1c}
        .rl-wrap.spin .rl-hub{filter:saturate(.6) brightness(.95)}
        .rl-wrap:not(.spin) .rl-hub.idle{animation:rl-beat 1.6s ease-in-out infinite}
        @keyframes rl-beat{50%{transform:scale(1.07)}}
        .rl-pop{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:5;pointer-events:none;opacity:0;visibility:hidden}
        .rl-pop.show{opacity:1;visibility:visible}
        .rl-rays{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.95);height:calc(var(--ws)*.95);margin:calc(var(--ws)*-.475) 0 0 calc(var(--ws)*-.475);border-radius:50%;
          background:radial-gradient(circle,#fffbe6 0 30%,rgba(255,251,230,0) 46%),repeating-conic-gradient(#fff3a6 0 12deg,#ffcf4a 12deg 24deg);
          -webkit-mask:radial-gradient(circle,#000 58%,transparent 71%);mask:radial-gradient(circle,#000 58%,transparent 71%)}
        .rl-pop.show .rl-rays{animation:rl-rays 6s linear infinite}
        @keyframes rl-rays{to{transform:rotate(360deg)}}
        .rl-big{position:relative;width:calc(var(--ws)*.5);height:calc(var(--ws)*.5)}
        .rl-big .e{width:100%;height:100%;display:block;filter:drop-shadow(0 6px 4px rgba(0,0,0,.2))}
        .rl-pop.show .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1),rl-dance .9s .45s ease-in-out 3}
        @keyframes rl-dance{25%{transform:rotate(-9deg) translateY(-4%)}75%{transform:rotate(9deg) translateY(-4%)}}
        .rl-name{position:relative;margin-top:2%;font-size:calc(var(--ws)*.085);line-height:1.1;color:#fff;-webkit-text-stroke:calc(var(--ws)*.012) #8a63ee;paint-order:stroke;
          text-shadow:0 4px 0 #6a3fd4;white-space:nowrap}
        .rl-new{position:absolute;top:14%;right:12%;width:calc(var(--ws)*.2);height:calc(var(--ws)*.2);display:none;align-items:center;justify-content:center;
          background:radial-gradient(circle,#ffe14d,#ffb400);border-radius:50%;border:3px solid #fff;box-shadow:0 4px 0 #c27c00;transform:rotate(12deg)}
        .rl-new .e{width:70%;height:70%}
        .rl-pop.isnew .rl-new{display:flex;animation:popBig .4s .35s backwards cubic-bezier(.2,1.6,.4,1)}
        .rl-album{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,var(--ss));gap:8px;padding:8px;border-radius:22px;background:rgba(255,255,255,.7);box-shadow:0 4px 0 rgba(47,58,102,.1)}
        .rl.wide .rl-album{grid-template-columns:repeat(2,var(--ss))}
        .rl-slot{width:var(--ss);height:var(--ss);border-radius:28%;background:#fff;border:2.5px dashed #d8cfc2;display:flex;align-items:center;justify-content:center;padding:0;position:relative}
        .rl-slot .e{width:76%;height:76%;display:block}
        .rl-slot:not(.got) .e{filter:brightness(0) opacity(.14)}
        .rl-slot.got{border:2.5px solid #fff;background:linear-gradient(#fffdf5,#ffeec2);box-shadow:0 3px 0 #e0c590}
        /* 두 바퀴째 '반짝이 모으기': 금색 칸 */
        .rl-slot.gold{border-color:#ffd23f;background:linear-gradient(#fff6c9,#ffc93a);box-shadow:0 3px 0 #c98a00,0 0 0 2px #fff2a8}
        .rl-slot.gold::after{content:"";position:absolute;right:4%;top:4%;width:30%;height:30%;background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
        .rl-pop.gold .rl-big .e{filter:drop-shadow(0 0 10px #ffd23f) drop-shadow(0 0 4px #fff) drop-shadow(0 6px 4px rgba(0,0,0,.2))}
        .rl-pop.gold .rl-rays{background:radial-gradient(circle,#fffbe0 0 30%,rgba(255,251,224,0) 46%),repeating-conic-gradient(#ffe25a 0 12deg,#ffb300 12deg 24deg)}
        .rl-pop.gold .rl-name{-webkit-text-stroke-color:#d08300;text-shadow:0 4px 0 #a86200}
        /* 튀어나온 그림은 눌러서 놀 수 있음 (폴짝) */
        .rl-pop.show .rl-big{pointer-events:auto;cursor:pointer;touch-action:none}
        .rl-pop.show .rl-big.hop{animation:rl-hop .45s ease-out}
        @keyframes rl-hop{30%{transform:translateY(-16%) scale(1.12) rotate(-8deg)}60%{transform:translateY(0) scale(1.08,.9)}}
        /* 깜짝 선물 상자 */
        .rl-pop.gift .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1),rl-gift .9s .45s ease-in-out infinite}
        .rl-pop.gift .rl-big.hop{animation:rl-tap .28s ease-out,rl-gift .9s .28s ease-in-out infinite}
        @keyframes rl-gift{0%,55%,100%{transform:none}65%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}85%{transform:rotate(-4deg)}}
        @keyframes rl-tap{40%{transform:scale(1.18,.82)}}
        .rl-it.gift .e{animation:rl-glad .6s ease-in-out infinite}
        .rl-slot.in{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
        .rl-fly{position:fixed;z-index:80;pointer-events:none;left:0;top:0}
        .rl-fly .e{width:100%;height:100%;display:block}
      `);
      const root = U.el("div", "rl");
      const tabs = U.el("div", "rl-tabs");
      const main = U.el("div", "rl-main");
      const wrap = U.el("div", "rl-wrap");
      const wheel = U.el("div", "rl-wheel");
      const rim = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      rim.setAttribute("viewBox", "-100 -100 200 200");
      rim.classList.add("rl-rim");
      // 바깥 테두리 전구 16개 (돌 때 번갈아 반짝)
      let lights = "";
      for (let i = 0; i < 16; i++) {
        const a = (i * 22.5 * Math.PI) / 180;
        lights += '<circle class="rl-lt' + (i % 2 ? " o" : "") + '" cx="' + (Math.sin(a) * 94.5).toFixed(2) + '" cy="' + (-Math.cos(a) * 94.5).toFixed(2) + '" r="3.2"/>';
      }
      rim.innerHTML = lights;
      const ptr = U.el("div", "rl-ptr",
        '<svg viewBox="0 0 40 50"><path d="M20 48 L5 14 A16 16 0 1 1 35 14 Z" fill="#ef4444" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="20" cy="15" r="6" fill="#fff"/></svg>');
      const hub = U.el("button", "rl-hub idle", "돌려!");
      const pop = U.el("div", "rl-pop", '<div class="rl-rays"></div><div class="rl-big"></div><div class="rl-name"></div><div class="rl-new">' + KP.E("⭐") + "</div>");
      wrap.append(wheel, rim, ptr, hub, pop);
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
        let ts, ss, ws;
        if (wide) {
          ts = U.clamp(Math.round(H / 4 - 14), 40, 84);
          ss = U.clamp(Math.round((H - 40) / 4 - 8), 36, 104);
          root.style.setProperty("--tc", 2);
          ws = Math.min(H - 24, W - 2 * ts - 2 * ss - 120);
        } else {
          ts = U.clamp(Math.round(Math.min(W / 6, H / 11)), 44, 76);
          ss = U.clamp(Math.round(Math.min((W - 64) / 4 - 8, H * 0.11)), 40, 96);
          const one = W >= 8 * ts + 110; // 태블릿 세로: 한 줄, 폰 세로: 4개씩 두 줄
          root.style.setProperty("--tc", one ? 8 : 4);
          ws = Math.min(W - 24, H - (one ? ts + 30 : 2 * ts + 8) - 2 * ss - 60);
        }
        ws = Math.max(150, Math.round(ws));
        root.style.setProperty("--ts", ts + "px");
        root.style.setProperty("--ss", ss + "px");
        root.style.setProperty("--ws", ws + "px");
        ctx.rlItems && ctx.rlPlace();
      };
      addEventListener("resize", () => ctx._active && ctx.rlSize());

      // 손가락으로 돌림판 돌리기: 누른 채 움직이면 따라 돌고, 놓을 때 빠르기로 휙
      let drag = null;
      const angOf = (e) => {
        const r = wrap.getBoundingClientRect();
        return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
      };
      wheel.addEventListener("pointerdown", (e) => {
        if (!ctx._active || ctx.rlBusy) return;
        e.preventDefault();
        KP.audio.unlock();
        try { wheel.setPointerCapture(e.pointerId); } catch (_) {}
        const a = angOf(e);
        drag = { id: e.pointerId, last: a, r0: ctx.rlRot, moved: 0, hist: [[performance.now(), ctx.rlRot]] };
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
        const now = performance.now();
        drag.hist.push([now, ctx.rlRot]);
        while (drag.hist.length > 2 && now - drag.hist[0][0] > 90) drag.hist.shift();
      });
      const up = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const h = drag.hist,
          moved = drag.moved;
        drag = null;
        if (!ctx._active || ctx.rlBusy) return;
        const now = performance.now();
        const [t0, r0] = h[0];
        const v = now - t0 > 8 ? (ctx.rlRot - r0) / (now - t0) : 0; // 도/ms
        if (Math.abs(v) > 0.25) this.spin(ctx, Math.sign(v), U.clamp(Math.abs(v) / 0.6, 0.5, 1));
        else if (moved < 12) this.spin(ctx, 1, 0.6); // 콕 누르기만 해도 돎
        // 천천히 끌다 놓으면 그 자리에 둠 (다시 휙 밀면 돎)
      };
      wheel.addEventListener("pointerup", up);
      wheel.addEventListener("pointercancel", (e) => drag && e.pointerId === drag.id && (drag = null));
      ctx.fast(hub, () => !ctx.rlBusy && this.spin(ctx, 1, 0.75));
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
      ctx.rlWrap.classList.remove("spin");
      document.querySelectorAll(".rl-fly").forEach((n) => n.remove());
      this.tabs(ctx);
      this.board(ctx, ctx.rlSt.b, false);
      requestAnimationFrame(() => ctx._active && ctx.rlSize());
      ctx.say("🎡 휙 돌려 봐요! 뭐가 나올까?");
      this.idleHint(ctx);
    },

    stop(ctx) {
      ctx.rlBusy = false;
      document.querySelectorAll(".rl-fly").forEach((n) => n.remove());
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

    /* 판 단추 8개 (다 모은 판은 👑, 금색까지 다 모으면 🏆) */
    tabs(ctx) {
      const U = KP.u;
      ctx.rlTabs.innerHTML = "";
      ctx.rlTabBtns = BOARDS.map((B, i) => {
        const b = U.el("button", "rl-tab", KP.E(B.icon));
        if (ctx.rlSt.got[i].length >= N) b.insertAdjacentHTML("beforeend", '<span class="rl-crown">' + KP.E(ctx.rlSt.gold[i].length >= N ? "🏆" : "👑") + "</span>");
        ctx.tap(b, () => {
          if (ctx.rlBusy || i === ctx.rlSt.b) return;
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
      let s = '<svg viewBox="-100 -100 200 200"><circle r="99" fill="#fff"/><circle r="97" fill="#ffd54a"/>';
      const R = 89;
      const pt = (deg, r) => {
        const a = (deg * Math.PI) / 180;
        return (Math.sin(a) * r).toFixed(2) + " " + (-Math.cos(a) * r).toFixed(2);
      };
      for (let i = 0; i < N; i++) {
        const a0 = i * STEP - STEP / 2,
          a1 = a0 + STEP;
        s += '<path d="M0 0 L' + pt(a0, R) + " A" + R + " " + R + " 0 0 1 " + pt(a1, R) + ' Z" fill="' + B.col[i] + '" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>';
      }
      s += '<circle r="' + R + '" fill="none" stroke="#fff" stroke-width="3"/>';
      // 칸 안쪽 살짝 밝게(입체감) — 한 번만 그리는 정적 그림이라 저사양에도 가벼움
      s += '<defs><radialGradient id="rlSh"><stop offset="55%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".1"/></radialGradient></defs><circle r="' + R + '" fill="url(#rlSh)"/></svg>';
      ctx.rlWheel.innerHTML = s;
      ctx.rlItems = B.items.map((it, i) => {
        const d = U.el("div", "rl-it", KP.E(it[0]));
        d.dataset.i = i;
        ctx.rlWheel.appendChild(d);
        return d;
      });
      this.place(ctx);
      ctx.rlPlace = () => this.place(ctx);
      // 앨범
      ctx.rlAlbum.innerHTML = "";
      ctx.rlSlots = B.items.map((it, i) => {
        const sl = U.el("button", "rl-slot", KP.E(it[0]));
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
        sl.classList.toggle("got", got.includes(i));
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
      const tok = (ctx.rlSnd = {});
      const p = KP.voice.say(text.trim());
      return it[3] ? p.then(() => ctx._active && ctx.rlSnd === tok && it[3]()) : p;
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
          KP.u.replay(ctx.rlPtr, "tk");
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
      ctx.rlWrap.classList.add("spin");
      A.sfx("whoosh");
      // 깜짝 선물 차례면 멈출 칸을 🎁 로 바꿔 두고 돌림 (다 모은 금색 판에는 없음 — 새 그림을 줄 수 없어서)
      const gift = ctx.rlGiftIn <= 0 && this.lap(ctx).length < N;
      if (!gift) ctx.rlGiftIn--;
      const target = this.pick(ctx, gift);
      if (gift) {
        ctx.rlGiftIn = 3 + U.rand(3);
        ctx.rlItems[target].innerHTML = KP.E("🎁");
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
      big.innerHTML = KP.E("🎁");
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
        ctx.rlItems[i].innerHTML = KP.E(it[0]);
        ctx.rlItems[i].classList.remove("gift");
        pop.className = "rl-pop";
        void pop.offsetWidth; // 튀어나오는 움직임을 처음부터
      }
      big.innerHTML = KP.E(it[0]);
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
      const r = ctx.rlWrap.getBoundingClientRect();
      KP.confetti(isNew ? 90 : 45, r.left + r.width / 2, r.top + r.height * 0.4);
      ctx.rlSt.spins = (ctx.rlSt.spins || 0) + 1;
      if (isNew) got.push(i);
      ctx.rlDry = isNew ? 0 : (ctx.rlDry || 0) + 1;
      this.save(ctx);
      const hi = gold && isNew ? "반짝반짝! " : "짠! ";
      ctx.say(hi + it[0] + " " + it[1] + "! " + it[2], false);
      ctx.instr = (hi + it[1] + "! " + it[2]).trim();
      const said = this.sound(ctx, it, ctx.instr);
      await Promise.all([ctx.wait(2300), said]);
      if (it[3]) await ctx.wait(1300); // 악기 소리를 듣는 시간
      if (!ctx._active) return;
      ctx.rlPopTap = null;
      // 앨범으로 쏙 (새 그림은 날아가 붙고, 있던 그림은 앨범 칸이 콩)
      await this.toAlbum(ctx, i, isNew);
      if (!ctx._active) return;
      ctx.rlItems[i].classList.remove("win");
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
      const big = U.$(".rl-big", pop);
      const a = big.getBoundingClientRect(),
        b = sl.getBoundingClientRect();
      const fly = U.el("div", "rl-fly", big.innerHTML);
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
          if (!ctx._active) return res();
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
