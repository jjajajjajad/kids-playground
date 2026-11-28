/* 깜짝 돌림판 — 휙 돌리면 짠! 선물이 나와요 (지는 일 없음)
   - 돌림판을 손가락으로 휙 밀거나(미는 힘만큼 많이 돎), 가운데 '돌려!' 를 콕
   - 칸 경계를 지날 때마다 딱딱 소리 + 화살표가 톡톡 튐, 점점 느려지다 멈춤
   - 멈춘 그림이 크게 튀어나와 춤추고 이름·소리를 말해 줌("짠! 사자! 어흥!") → 아래 앨범으로 쏙
   - 앨범: 판마다 8칸(아직 안 나온 건 그림자), 다 모으면 큰 축하 → 다음 판으로
   - 판 4개(동물·간식·탈것·바다)는 언제든 골라 돌릴 수 있음, 다 모은 판은 👑
   - 안 나온 그림이 더 잘 나옴(가중치 3:1, 바로 앞 그림은 덜 나옴) → 3번 연달아 있던 것이면 다음엔 꼭 새 것 → 한 판 평균 약 11번, 최대 약 20번(tools/out/roulette/sim.js)
   - 운 놀이라 열쇠 별 없음: 판 완성 축하는 win({noLevel}) */
"use strict";
(function () {
  // [이모지, 이름, 소리] — 소리 문장은 모두 이미 있는 자연 음성 조각으로 맞춤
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
        .rl-tabs{flex:0 0 auto;display:flex;gap:8px;justify-content:center}
        .rl.wide .rl-tabs{flex-direction:column}
        .rl-tab{position:relative;width:var(--ts);height:var(--ts);border-radius:30%;background:linear-gradient(#fff,#f3ece2);border:2.5px solid #fff;
          box-shadow:0 4px 0 #c9b49a;display:flex;align-items:center;justify-content:center;padding:0}
        .rl-tab .e{width:72%;height:72%}
        .rl-tab:active{transform:translateY(3px);box-shadow:0 1px 0 #c9b49a}
        .rl-tab.sel{background:linear-gradient(#fff8db,#fcd34d);box-shadow:0 5px 0 #b45309,0 0 0 3px #fde047}
        .rl-tab .rl-crown{position:absolute;top:-30%;right:-18%;width:58%;height:58%;pointer-events:none}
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
          ts = U.clamp(Math.round(H / 4 - 14), 40, 76);
          ss = U.clamp(Math.round((H - 40) / 4 - 8), 36, 104);
          ws = Math.min(H - 24, W - ts - 2 * ss - 110);
        } else {
          ts = U.clamp(Math.round(Math.min(W / 6, H / 11)), 44, 76);
          ss = U.clamp(Math.round(Math.min((W - 64) / 4 - 8, H * 0.11)), 40, 96);
          ws = Math.min(W - 24, H - ts - 2 * ss - 60);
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
    },

    start(ctx) {
      const st = KP.store.get("roulette", null);
      ctx.rlSt = st && Array.isArray(st.got) && st.got.length === BOARDS.length ? st : { b: 0, got: BOARDS.map(() => []), spins: 0 };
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

    /* 위쪽 판 단추 4개 (다 모은 판은 👑) */
    tabs(ctx) {
      const U = KP.u;
      ctx.rlTabs.innerHTML = "";
      ctx.rlTabBtns = BOARDS.map((B, i) => {
        const b = U.el("button", "rl-tab", KP.E(B.icon));
        if (ctx.rlSt.got[i].length >= N) b.insertAdjacentHTML("beforeend", '<span class="rl-crown">' + KP.E("👑") + "</span>");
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
      const got = ctx.rlSt.got[ctx.rlSt.b];
      ctx.rlSlots.forEach((sl, i) => sl.classList.toggle("got", got.includes(i)));
    },

    slotTap(ctx, i) {
      const U = KP.u;
      const it = BOARDS[ctx.rlSt.b].items[i];
      const sl = ctx.rlSlots[i];
      if (ctx.rlSt.got[ctx.rlSt.b].includes(i)) {
        U.replay(sl, "jump");
        KP.audio.sfx("pop");
        if (!ctx.rlBusy) KP.voice.say(it[1] + "! " + it[2]);
      } else {
        U.replay(sl, "wig");
        KP.audio.sfx("boing");
        if (!ctx.rlBusy) KP.voice.say("뭐가 나올까? 휙 돌려 봐요!");
      }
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
    pick(ctx) {
      const got = ctx.rlSt.got[ctx.rlSt.b];
      // 이미 있는 것만 3번 연달아 나왔으면 이번엔 꼭 새 그림 (마지막 한 칸이 안 나와 30번 넘게 돌리는 일 방지)
      const dry = (ctx.rlDry || 0) >= 3 && got.length < N;
      const w = [];
      for (let i = 0; i < N; i++) w.push(dry && got.includes(i) ? 0 : (got.includes(i) ? 1 : 3) * (i === ctx.rlLast ? 0.25 : 1));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < N; i++) if ((r -= w[i]) < 0) return i;
      return N - 1;
    },

    spin(ctx, dir, power) {
      const U = KP.u,
        A = KP.audio;
      if (ctx.rlBusy || !ctx._active) return;
      ctx.rlBusy = true;
      ctx.hint(null);
      ctx.rlHub.classList.remove("idle");
      ctx.rlItems.forEach((d) => d.classList.remove("win"));
      ctx.rlWrap.classList.add("spin");
      A.sfx("whoosh");
      const target = this.pick(ctx);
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
          this.reveal(ctx, target);
          return false;
        }
      });
    },

    async reveal(ctx, i) {
      const U = KP.u,
        A = KP.audio;
      const bi = ctx.rlSt.b,
        B = BOARDS[bi],
        it = B.items[i];
      const got = ctx.rlSt.got[bi];
      const isNew = !got.includes(i);
      ctx.rlLast = i;
      ctx.rlWrap.classList.remove("spin");
      ctx.rlItems[i].classList.add("win");
      A.sfx("pop");
      await ctx.wait(380);
      if (!ctx._active) return;
      // 짠! 크게 튀어나와 춤
      const pop = ctx.rlPop;
      U.$(".rl-big", pop).innerHTML = KP.E(it[0]);
      U.$(".rl-name", pop).textContent = it[1] + "!";
      pop.className = "rl-pop show" + (isNew ? " isnew" : "");
      A.sfx("sparkle");
      if (isNew) A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.09, inst: "bell", vol: 0.22 });
      const r = ctx.rlWrap.getBoundingClientRect();
      KP.confetti(isNew ? 90 : 45, r.left + r.width / 2, r.top + r.height * 0.4);
      ctx.rlSt.spins = (ctx.rlSt.spins || 0) + 1;
      if (isNew) got.push(i);
      ctx.rlDry = isNew ? 0 : (ctx.rlDry || 0) + 1;
      this.save(ctx);
      const said = ctx.say("짠! " + it[0] + " " + it[1] + "! " + it[2]);
      await Promise.all([ctx.wait(2300), said]);
      if (!ctx._active) return;
      // 앨범으로 쏙 (새 그림은 날아가 붙고, 있던 그림은 앨범 칸이 콩)
      await this.toAlbum(ctx, i, isNew);
      if (!ctx._active) return;
      ctx.rlItems[i].classList.remove("win");
      // 시간이 끝나 '마지막 판'을 기다리면 한 번 돌린 것으로 마무리
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) return KP.lastRoundNow();
      if (isNew && got.length >= N) return this.complete(ctx, bi);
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
    async complete(ctx, bi) {
      const B = BOARDS[bi];
      this.tabs(ctx);
      ctx.rlTabBtns.forEach((b, i) => b.classList.toggle("sel", i === bi));
      ctx.rlSlots.forEach((s, k) => ctx.after(k * 90, () => KP.u.replay(s, "jump")));
      await ctx.wait(900);
      if (!ctx._active) return;
      const ok = await ctx.win({ big: true, noLevel: true, msg: B.done, say: B.done });
      if (!ok || !ctx._active) return;
      let next = -1;
      for (let k = 1; k <= BOARDS.length; k++) {
        const j = (bi + k) % BOARDS.length;
        if (ctx.rlSt.got[j].length < N) {
          next = j;
          break;
        }
      }
      ctx.rlBusy = false;
      if (next < 0) {
        // 4판 다 모음: 그대로 계속 돌릴 수 있음
        ctx.say("👑 다 모았어요! 또 돌려 볼까?");
      } else {
        this.board(ctx, next, true);
        ctx.say("🎡 다음 돌림판! " + BOARDS[next].icon + " " + BOARDS[next].name + "!");
      }
      this.idleHint(ctx);
    },
  });
})();
