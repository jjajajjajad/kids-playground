/* 무엇이 없어졌을까? — 잘 보고, 커튼이 닫혔다 열리면 사라진 것 찾기
   1단계: 3개 (빈자리가 점선으로 보임) · 보기 3개
   2단계: 4개 (두 종류 2개씩, 빈자리는 그대로, 점선 없음) · 보기 4개(남아 있는 것 1개 섞임)
   3단계: 6개 (남은 것들 자리도 섞임) · 보기 4개(같은 종류끼리)
   - 처음 안내가 끝나면 하나씩 통통 튀며 이름을 불러 줌 → 커튼 닫힘 "눈 감아요! 하나, 둘, 셋!" → 열림
   - 보는 동안 그림을 누르면 통통 튀며 소리가 나고, 커튼이 닫혔을 때 누르면 인형이 폴짝
   - 3차 보강: 처음 안내도 짧게 "잘 봐요!"(기다리다 나간 기록이 있어 첫 문제까지 약 3초 줄임), 닫힌 커튼을 콕 누르면 바로 열림
     틀리면 고른 보기는 흐려지고, 두 번째 틀리면 빈자리에 사라진 것의 그림자
   - 보는 시간 줄이기(2차 보강): 열고 둘째 판부터 안내는 짧게 "잘 봐요!", 1·2단계는 이름 대신 통통+소리만 빠르게(3단계는 이름 그대로)
   - 좁은 세로 화면 1단계(3개): 2+1 로 그림을 크게
   - 점토 장면(2026-12-25): 무대 위 나무 인형 극장(선반 + 점토 커튼). 커튼이 닫히면 인형이 눈을 감고 기다리고,
     맞히면 물건을 숨긴 인형이 빈자리 뒤에서 쏙 올라오며 돌려줌. 한 판의 그림은 모두 한 화풍(KP.clayCls) */
"use strict";
KP.game({
  id: "missing",
  icon: "❓",
  name: "무엇이 없어졌을까?",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    /** 그림의 발밑: 아래 빈칸 비율(fb)과 바닥에 닿는 자리(cx)·폭(w) — 선반에 뜨지 않게 놓고 그림자를 발에 맞춤 */
    const feet = {};
    ctx.foot = (src) =>
      (feet[src] = feet[src] || new Promise((res) => {
        const im = new Image(), no = { fb: 0.04, cx: 0.5, w: 0.6 };
        im.onerror = () => res(no);
        im.onload = () => {
          try {
            const S = 96, c = document.createElement("canvas"), g = c.getContext("2d");
            c.width = c.height = S;
            g.drawImage(im, 0, 0, S, S);
            const a = g.getImageData(0, 0, S, S).data, on = (x, y) => a[(y * S + x) * 4 + 3] > 90;
            let b = S - 1, l = S, r = 0;
            const line = (y) => { for (let x = 0; x < S; x++) if (on(x, y)) return true; };
            while (b > 0 && !line(b)) b--;
            for (let y = b; y > b - 9 && y >= 0; y--) for (let x = 0; x < S; x++) if (on(x, y)) (l = Math.min(l, x)), (r = Math.max(r, x));
            res(r > l ? { fb: (S - 1 - b) / S, cx: (l + r) / 2 / S, w: Math.max(0.2, (r - l) / S) } : no);
          } catch (e) { res(no); }
        };
        im.src = src;
      }));
    ctx.stand = (el, em, cls) => ctx.foot(KP.esrc(em, cls)).then((f) => {
      el.style.setProperty("--fb", f.fb.toFixed(3));
      el.style.setProperty("--fx", (f.cx * 100).toFixed(1) + "%");
      el.style.setProperty("--fw", (f.w * 100 + 14).toFixed(1) + "%");
    });
    KP.css("missing", `
      .msWrap{--wood:url(assets/pizza/board.webp);--clay:url(assets/play-clay/table/clay-tile.webp);flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:6px 12px 14px;gap:8px;
        background:linear-gradient(180deg,rgba(255,226,180,.1),rgba(255,226,180,.24)),url(assets/play-clay/band/bg.jpg) 50% 78%/cover}
      /* 나무 극장: 두꺼운 틀 + 안쪽 벽 + 선반 + 커튼 */
      .msStage{--f:clamp(9px,1.5vw,18px);--v:clamp(16px,3.4vh,30px);position:relative;padding:calc(var(--f) + var(--v) * .35) var(--f) var(--f);border-radius:28px;max-width:100%;
        background:linear-gradient(135deg,rgba(255,226,172,.8),rgba(240,170,92,.5) 35%,rgba(206,126,58,.5) 75%,rgba(120,60,20,.6)),var(--wood) 50% 42%/170%;
        box-shadow:inset 4px 5px 5px rgba(255,240,210,.6),inset -6px -8px 9px rgba(96,46,12,.45),0 9px 0 #8a4f20,8px 22px 20px rgba(60,20,4,.4)}
      .msIn{position:relative;overflow:hidden;border-radius:16px;padding:calc(var(--v) * .8 + 6px) clamp(18px,3.2vw,42px) 0;
        background:var(--clay),radial-gradient(90% 100% at 40% 12%,#ffeec6,#f8d797 60%,#e6b46c)}
      .msIn::after{content:"";position:absolute;inset:0;border-radius:16px;box-shadow:inset 9px 12px 14px rgba(110,54,12,.42),inset -4px 0 8px rgba(110,54,12,.25);pointer-events:none;z-index:1}
      .msBack,.msPl{position:absolute;inset:0;pointer-events:none}
      .msBack{z-index:0}
      .msPl{z-index:1}
      .msPl i{position:absolute;left:0;right:0;height:var(--pl,30px);
        background:linear-gradient(180deg,rgba(255,232,184,.9) 0,rgba(255,220,164,.72) 38%,rgba(255,240,208,.95) 40%,rgba(240,172,94,.55) 50%,rgba(214,134,64,.55) 86%,rgba(120,58,18,.6)),var(--wood) 50% 42%/170%;box-shadow:0 9px 9px -2px rgba(96,44,8,.34)}
      .msRow{position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:center;gap:var(--rg,30px) var(--mg,14px);padding-bottom:var(--pl,30px)}
      .msSpot{position:relative;width:var(--ms,120px);height:var(--ms,120px);display:flex;align-items:flex-end;justify-content:center;font-size:calc(var(--ms,120px)*.86);line-height:1;border-radius:24px}
      .msSpot .eb{position:relative;display:block;width:1em;height:1em;margin-bottom:calc(var(--fb,.04) * -1em - var(--pl,30px) * .2);pointer-events:none;animation:msDrop .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i,0)*90ms)}
      /* 들어오기: 그림이 위에서 통통 떨어져 선반에 앉음 / 틀리면 선반 친구들이 도리도리 / 보기에 닿는 순간 꾹 눌렸다 튐 */
      @keyframes msDrop{0%{transform:translateY(-70%) scale(.5);opacity:0}55%{transform:translateY(0) scale(1.15,.83);opacity:1}76%{transform:translateY(-11%) scale(.95,1.06)}}
      .msSpot.msNo .e{animation:msNo .52s;transform-origin:50% 92%}
      @keyframes msNo{20%{transform:rotate(-9deg)}45%{transform:rotate(9deg)}70%{transform:rotate(-6deg)}90%{transform:rotate(3deg)}}
      .msAns .choice.msPk .e{animation:msPk .32s}
      @keyframes msPk{0%{transform:scale(1.14,.8)}45%{transform:scale(.92,1.12)}75%{transform:scale(1.04,.97)}}
      .msSpot .eb::before{content:"";position:absolute;left:var(--fx,50%);bottom:calc(var(--fb,.04) * 100%);width:var(--fw,70%);height:.12em;transform:translate(-44%,44%);border-radius:50%;background:radial-gradient(closest-side,rgba(80,36,6,.6),rgba(80,36,6,.32) 55%,rgba(80,36,6,0))}
      .msSpot .e{position:relative;display:block;width:1em;height:1em}
      .msSpot.jump{animation:none}
      .msSpot.jump .e{animation:msJump .5s;transform-origin:50% 92%}
      @keyframes msJump{12%{transform:scale(1.12,.84)}42%{transform:translateY(-15%) scale(.96,1.08)}70%{transform:scale(1.1,.88)}86%{transform:scale(.98,1.03)}}
      .msSpot:active .e{transform:scale(1.1,.86)}
      .msSpot.gap::after{content:"";position:absolute;inset:8% 6% 4%;border:4px dashed rgba(150,84,28,.6);border-radius:24px;background:rgba(255,248,226,.35)}
      .msSpot.back .eb{animation:none}
      .msSpot.back .e{animation:msGive 1s cubic-bezier(.4,0,.5,1) backwards;transform-origin:50% 92%}
      @keyframes msGive{0%{transform:translateY(-46%) scale(.2) rotate(-40deg);opacity:0}25%{transform:translateY(-72%) scale(.8) rotate(12deg);opacity:1}45%{transform:translateY(-66%) scale(.85) rotate(-8deg)}66%{transform:translateY(0) scale(1.2,.76)}80%{transform:scale(.94,1.08)}90%{transform:scale(1.04,.97)}}
      /* 빈자리 뒤에서 올라오는 숨긴 친구 — 칸 아래(선반)에서 잘림 */
      .msThief{position:absolute;overflow:hidden}
      .msThief img{position:absolute;left:50%;bottom:-20%;width:112%;margin-left:-56%;transform:translateY(105%);animation:msPeek 1.5s cubic-bezier(.3,1.3,.5,1) forwards}
      @keyframes msPeek{22%{transform:translateY(0)}40%{transform:translateY(4%) rotate(-7deg)}58%{transform:translateY(0) rotate(7deg)}76%,100%{transform:translateY(3%) rotate(0)}}
      /* 점토 커튼: 열려 있을 때는 양쪽에 주름져 모여 있음 */
      .msCur{position:absolute;top:0;bottom:0;width:51%;z-index:3;transition:transform .7s cubic-bezier(.5,0,.3,1);
        background:linear-gradient(180deg,rgba(80,6,18,.4),rgba(80,6,18,0) 22%,rgba(80,6,18,0) 80%,rgba(80,6,18,.3)),repeating-linear-gradient(90deg,#a81c30 0,#e2465a 14px,#f0697a 22px,#d53a4e 34px,#a81c30 46px)}
      .msCur::after{content:"";position:absolute;left:0;right:0;bottom:0;height:clamp(9px,1.6vh,15px);background:linear-gradient(180deg,#ffe9a8,#f2b63e 50%,#c47d1c)}
      .msCur.l{left:0;transform-origin:0 0;transform:scaleX(.07)}
      .msCur.r{right:0;transform-origin:100% 0;transform:scaleX(.07)}
      .msStage.closed .msCur{transform:none}
      .msVal{position:absolute;z-index:4;left:-8px;right:-8px;top:-5px;height:calc(var(--f) + var(--v) * 1.25);pointer-events:none;filter:drop-shadow(3px 5px 3px rgba(80,20,4,.4))}
      .msVal::before,.msVal::after{content:"";position:absolute;left:0;right:0}
      .msVal::before{top:0;height:62%;border-radius:18px 18px 0 0;background:var(--clay),linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0) 45%,rgba(120,20,20,.12)),linear-gradient(90deg,#ee5c5c 50%,#fff3dc 50%) 0 0/80px 100% round}
      .msVal::after{top:60%;height:40%;background:radial-gradient(ellipse 25% 100% at 25% 0,#ee5c5c 0 94%,rgba(238,92,92,0) 98%) 0 0/80px 100% round,radial-gradient(ellipse 25% 100% at 75% 0,#fff3dc 0 94%,rgba(255,243,220,0) 98%) 0 0/80px 100% round}
      /* 커튼 앞에서 눈 감고 기다리는 인형 */
      .msEyes{position:absolute;inset:0;z-index:4;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;overflow:hidden;border-radius:16px}
      .msEyes span{display:block;width:calc(var(--ms,120px) * 1.2);height:calc(var(--ms,120px) * 1.2);margin-bottom:-4%;transform:translateY(110%);transition:transform .35s cubic-bezier(.5,0,.8,.5)}
      .msStage.closed .msEyes span{transform:none;transition:transform .5s .45s cubic-bezier(.3,1.5,.5,1)}
      .msEyes img{display:block;width:100%;height:100%;transform-origin:50% 92%;animation:msSway 1.1s ease-in-out infinite alternate}
      .msEyes .jump{animation:none}
      .msEyes .jump img{animation:msJump .5s}
      @keyframes msSway{from{transform:rotate(-4deg) scale(1.01,.98)}to{transform:rotate(4deg) scale(.99,1.02)}}
      .msShade .e{filter:brightness(0) opacity(.35)}
      .msSpot .msShade.eb::before{display:none}
      .msAns{display:flex;gap:clamp(12px,2.4vw,26px);justify-content:center;flex-wrap:wrap;min-height:var(--an);--an:clamp(84px,min(13vw,17vh),140px);transition:opacity .3s}
      @media (max-width:480px){.msAns{gap:10px;flex-wrap:nowrap}.msAns.four{--an:min(84px,calc((100vw - 82px) / 4))}}
      .msAns.hide{visibility:hidden;opacity:0}
      /* 보기: 도톰한 점토 접시 */
      .msAns .choice{min-width:var(--an);min-height:var(--an);padding:6px;font-size:calc(var(--an) * .74);border-radius:32px;
        background:var(--clay),radial-gradient(75% 70% at 50% 50%,#fffaf0 62%,rgba(255,250,240,0) 64%),linear-gradient(145deg,#fff3da,#f1d3a0);
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,92,34,.28),0 9px 0 #c98f4e,6px 18px 12px rgba(60,20,4,.38)}
      .msAns .choice .e{display:block;width:1em;height:1em;transition:transform .08s}
      .msAns .choice:active{transform:translateY(6px) scale(1.03,.95);box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,92,34,.28),0 3px 0 #c98f4e,3px 8px 8px rgba(60,20,4,.38)}
      .msAns .choice:active .e{transform:scale(1.08,.88)}
      .msAns .choice.right{background:var(--clay),radial-gradient(75% 70% at 50% 50%,#f2fff0 62%,rgba(242,255,240,0) 64%),linear-gradient(145deg,#d4f5c8,#8fd49a);
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(50,120,60,.28),0 9px 0 #5fae72,6px 18px 12px rgba(60,20,4,.38)}
      .msAns .choice.off{opacity:.4;pointer-events:none;filter:grayscale(.6)}
    `);
    ctx.wrap = U.el("div", "msWrap");
    ctx.stage = U.el("div", "msStage");
    ctx.box = U.el("div", "msIn");
    ctx.back = U.el("div", "msBack");
    ctx.planks = U.el("div", "msPl");
    ctx.row = U.el("div", "msRow");
    ctx.eyes = U.el("div", "msEyes", '<span><img src="assets/clay/pose/bear-happy.webp" alt="" draggable="false"></span>');
    ctx.box.append(ctx.back, ctx.planks, ctx.row, U.el("div", "msCur l"), U.el("div", "msCur r"), ctx.eyes);
    ctx.stage.append(ctx.box, U.el("div", "msVal"));
    ctx.ans = U.el("div", "msAns hide");
    ctx.wrap.append(ctx.stage, ctx.ans);
    ctx.body.appendChild(ctx.wrap);

    ctx.POOLS = [
      [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍊", "귤"], ["🍋", "레몬"]],
      [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐼", "판다"], ["🐸", "개구리"], ["🦁", "사자"], ["🐯", "호랑이"], ["🐵", "원숭이"]],
      [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚓", "경찰차"], ["🚜", "트랙터"], ["🚲", "자전거"], ["✈️", "비행기"], ["🚀", "로켓"], ["🚂", "기차"]],
      [["⚽", "공"], ["🎈", "풍선"], ["🧸", "곰 인형"], ["🪀", "요요"], ["🎁", "선물"], ["🥁", "북"], ["🪁", "연"], ["🎨", "물감"], ["🧩", "퍼즐"]],
      [["🍦", "아이스크림"], ["🍩", "도넛"], ["🍪", "쿠키"], ["🧁", "컵케이크"], ["🍭", "사탕"], ["🍰", "케이크"], ["🍕", "피자"], ["🍔", "햄버거"], ["🍞", "빵"]],
    ];
    ctx.msSize = () => {
      const n = ctx.row.children.length || 3;
      const px = (el, k) => parseFloat(getComputedStyle(el)[k]) || 0;
      const W = ctx.wrap.clientWidth - 26 - px(ctx.stage, "paddingLeft") * 2 - px(ctx.box, "paddingLeft") * 2,
        H = ctx.wrap.clientHeight - ctx.ans.offsetHeight - px(ctx.stage, "paddingTop") - px(ctx.stage, "paddingBottom") - px(ctx.box, "paddingTop") - 52; // 선반이 쓸 수 있는 높이
      const gap = W < 500 ? 10 : 16,
        pl = U.clamp(H * 0.12, 18, 34); // 선반 두께
      let per = n,
        s = W / per - gap;
      if (s < 96 && n > 3) {
        per = Math.ceil(n / 2);
        s = W / per - gap;
      }
      // 좁은 세로(폰) 3개: 한 줄이면 92px 안팎 → 2+1 로 (높이에 여유가 있을 때)
      if (n === 3 && s < 110 && H > W * 1.1) {
        per = 2;
        s = W / per - gap;
      }
      const rows = Math.ceil(n / per),
        rg = pl + 12;
      s = Math.floor(Math.min(s, 200, (H - pl - rg * (rows - 1)) / rows));
      ctx.msGap = gap;
      const set = (k, v) => ctx.stage.style.setProperty(k, v);
      set("--ms", s + "px");
      set("--mg", gap + "px");
      set("--pl", pl.toFixed(1) + "px");
      set("--rg", rg.toFixed(1) + "px");
      ctx.row.style.width = per * (s + gap) - gap + "px";
      // 선반: 줄마다 한 장, 물건 발밑이 윗면에 오게
      ctx.planks.innerHTML = "";
      const top = px(ctx.box, "paddingTop");
      for (let r = 0; r < rows; r++) ctx.planks.appendChild(U.el("i")).style.top = top + (r + 1) * s + r * rg - pl * 0.2 + "px";
      ctx.planks.lastChild.style.height = pl * 1.2 + 1 + "px";
    };
    addEventListener("resize", () => ctx._active && ctx.msSize());
    // 보기에 손이 닿는 순간: 그림이 꾹 눌렸다 튀고 통 소리 (고르기·정답과 무관한 꾸밈 — smart/listen 과 같은 방식)
    ctx.ans.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".choice");
      if (!b || b.classList.contains("off") || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "msPk");
      KP.audio.note(KP.audio.SCALE[2 + (+b.style.getPropertyValue("--i") || 0) * 2], { inst: "marimba", dur: 0.14, vol: 0.12 });
    });
    // 기다리는 동안에도 반응: 보는 중엔 누른 그림이 튀며 이름, 커튼이 닫혀 있으면 인형이 폴짝
    ctx.fast(ctx.stage, (e) => {
      const g = ctx.ms;
      if (!g || g.phase === "ask") return;
      if (ctx.stage.classList.contains("closed")) {
        const eb = ctx.eyes.firstChild;
        U.replay(eb, "jump");
        KP.audio.sfx("boing");
        if (g.phase === "closed" && g.openNow) g.openNow(); // 콕 누르면 커튼이 바로 열림
        return;
      }
      const sp = e.target.closest && e.target.closest(".msSpot");
      if (!sp || !sp.dataset.em || !sp.firstChild) return;
      U.replay(sp, "jump");
      KP.audio.note(KP.audio.SCALE[g.spots.indexOf(sp)] || "C6", { inst: "marimba", dur: 0.3, vol: 0.22 });
      // 이름은 놀이가 차례로 불러 주는 중 → 누르면 소리만 (말이 끊기지 않게)
    });
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = [3, 4, 6][lv - 1];
    // 1·2단계는 여러 종류를 섞고, 3단계는 같은 종류끼리(더 헷갈림)
    // 점토 그림이 있는 것끼리만 내고(없는 그림은 assets/clay 에 들어오면 저절로 나옴), 모자라면 묶음 전체를 예전 그림으로
    const only = (p, need) => {
      const c = p.filter((x) => KP.clayAll(x[0]));
      return c.length >= need ? c : p;
    };
    let shown, spare;
    if (lv === 3) {
      const pool = U.shuffle([...only(U.pick(ctx.POOLS), n + 3)]);
      shown = pool.slice(0, n);
      spare = pool.slice(n);
    } else {
      // 1단계: 묶음마다 하나씩 / 2단계: 두 종류에서 2개씩 (1단계보다 헷갈리고 3단계보다 쉬움)
      const P = ctx.POOLS.map((p) => only(p, 5));
      const pools = U.sample(P, lv === 2 ? 2 : n);
      shown = U.shuffle(pools.flatMap((p) => U.sample(p, lv === 2 ? 2 : 1)));
      spare = U.shuffle(P.flat().filter((x) => !shown.includes(x)));
    }
    // 이 판에 보일 그림 모두(보기까지)를 한 화풍으로
    const cls = KP.clayCls(shown.concat(spare.slice(0, 3)).map((x) => x[0]));
    const gone = U.rand(n);
    const goneItem = shown[gone];
    ctx.goneItem = goneItem;
    ctx.stage.classList.remove("closed");
    ctx.ans.classList.add("hide");
    ctx.ans.innerHTML = "";
    ctx.ans.classList.toggle("four", lv > 1); // 폰 세로: 보기 4개가 한 줄에 들어가게
    ctx.row.innerHTML = "";
    ctx.back.innerHTML = "";
    // 물건을 숨기는 인형: 이 판 선반에 있는 동물과 겹치지 않게
    const KIN = { bear: "🐻🧸", dog: "🐶", cat: "🐱", rabbit: "🐰", pig: "🐷", lion: "🦁", elephant: "🐘", dino: "🦖" };
    const pal = U.pick(Object.keys(KIN).filter((k) => k !== ctx.lastPal && !shown.some((x) => KIN[k].includes(x[0]))));
    ctx.lastPal = pal;
    const palSrc = "assets/clay/pose/" + pal + "-happy.webp";
    ctx.eyes.querySelector("img").src = palSrc;
    const spots = shown.map(([em, name], k) => {
      const sp = U.el("div", "msSpot");
      const e = KP.Eel(em, cls);
      e.style.setProperty("--i", k);
      sp.appendChild(e);
      ctx.stand(sp, em, cls);
      sp.dataset.em = em;
      sp.dataset.name = name;
      ctx.row.appendChild(sp);
      return sp;
    });
    ctx.msSize();
    ctx.hint(null);
    const tok = (ctx.msTok = (ctx.msTok || 0) + 1);
    const g = (ctx.ms = { phase: "names", spots, openNow: null });
    const alive = () => ctx._active && ctx.msTok === tok;
    for (let k = 0; k < n; k++) ctx.after(k * 90 + 275, () => alive() && A.note(A.SCALE[[0, 2, 4, 5, 7, 9][k % 6]], { inst: "marimba", dur: 0.1, vol: 0.08 }));
    // 안내는 짧게 — 첫 판은 이름을 불러 주고, 그다음부터는 통통+소리만
    const quick = ctx.round > 0;
    const intro = ctx.say("잘 봐요!");
    // 하나씩 이름 불러 주기 — 첫 안내가 끝난 뒤에 시작 (예전엔 1.7초 뒤 첫 이름이 안내를 끊었음)
    // 둘째 판부터 1·2단계는 이름 없이 통통+소리만 빠르게 (3단계는 비슷한 것끼리라 이름이 도움)
    const names = !quick || lv === 3;
    const STEP = names ? 700 : 420;
    const look = [700, 900, 1200][lv - 1];
    const run = async () => {
      const t0 = Date.now();
      await Promise.race([intro, ctx.wait(3600)]);
      if (!alive()) return;
      const waited = Date.now() - t0;
      const minW = 500;
      if (waited < minW) await ctx.wait(minW - waited);
      for (let k = 0; k < n; k++) {
        if (!alive()) return;
        U.replay(spots[k], "jump");
        A.note(A.SCALE[k] || "C6", { inst: "marimba", dur: 0.3, vol: 0.22 });
        // 앞 이름이 끝난 뒤 다음 이름 (0.7초마다 부르면 이름끼리 서로 잘렸음)
        // 둘째 이름부터는 줄 세움 — 끝 소식이 온 뒤에도 앞 이름 소리가 조금 남아 다음 이름에 잘렸음 (기다림은 늘지 않음)
        const said = names ? KP.voice.say(shown[k][1], { queue: k > 0 }) : null;
        await Promise.all([ctx.wait(STEP), Promise.race([said, ctx.wait(3000)])]);
      }
      if (!alive()) return;
      // "눈 감아요!"를 말하는 동안 한 번 더 보고, 커튼은 그 말 뒤에 닫힘 (보는 시간은 그대로, 기다림만 줄임)
      const shut = KP.voice.say("눈 감아요! 하나, 둘, 셋!", { queue: !!names }); // 마지막 이름을 자르지 않게 줄 세움
      await ctx.wait(look);
      if (!alive()) return;
      g.phase = "closed";
      ctx.stage.classList.add("closed");
      A.sfx("whoosh");
      await ctx.wait(700);
      if (!alive()) return;
      hide();
      const tapped = new Promise((res) => (g.openNow = res));
      // 커튼은 "하나, 둘, 셋!"이 끝날 때까지 (말이 잘리지 않게) — 커튼을 콕 누르면 바로 열림
      await Promise.race([tapped, Promise.all([ctx.wait(1100), Promise.race([shut, ctx.wait(4500)])])]);
      if (!alive()) return;
      g.phase = "ask";
      ctx.stage.classList.remove("closed");
      A.sfx("open");
      await ctx.wait(200);
      if (!alive()) return;
      ctx.say("무엇이 없어졌을까요?");
      showChoices();
    };
    const hide = () => {
      // 하나 숨기기
      const sp = spots[gone];
      sp.innerHTML = "";
      if (lv === 1) sp.classList.add("gap");
      if (lv === 3) {
        // 남은 것들 자리 섞기 (빈자리는 맨 끝으로)
        sp.remove();
        const rest = U.shuffle(spots.filter((s) => s !== sp));
        rest.forEach((s) => ctx.row.appendChild(s));
        ctx.row.appendChild(sp);
      }
    };

    let missN = 0;
    const showChoices = () => {
      let opts;
      const present = shown.filter((x) => x !== goneItem);
      if (lv === 1) opts = [goneItem, ...spare.slice(0, 2)];
      else if (lv === 2) opts = [goneItem, U.pick(present), ...spare.slice(0, 2)];
      else opts = [goneItem, ...spare.slice(0, 3)];
      opts = U.shuffle(opts);
      ctx.ans.classList.remove("hide");
      const btns = ctx.choices(ctx.ans, opts, {
        render: ([em]) => KP.E(em, cls),
        right: (v) => v === goneItem,
        wrongMsg: (v) => {
          const [em, name] = v;
          const wb = btns[opts.indexOf(v)];
          ctx.after(550, () => wb.classList.add("off"));
          if (++missN === 2 && !spots[gone].firstChild) {
            // 두 번째 틀리면 빈자리에 그림자
            const sh = KP.Eel(goneItem[0], cls);
            sh.classList.add("msShade");
            spots[gone].appendChild(sh);
          }
          const here = present.some((p) => p[0] === em) ? spots.find((x) => x.dataset.em === em && x.isConnected) : null;
          spots.forEach((x) => {
            if (x === here || !x.firstChild || x.firstChild.classList.contains("msShade")) return;
            x.classList.remove("jump");
            U.replay(x, "msNo");
          });
          ctx.after(600, () => spots.forEach((x) => x.classList.remove("msNo")));
          if (present.some((p) => p[0] === em)) {
            const s = here;
            if (s) U.replay(s, "jump");
            // 말은 "컵케이크! 여기 있어요! 다시 찾아봐요." — 이름(조사 없이)·공용 조각 모두 자연 음성
            KP.voice.say(name + "! 여기 있어요! 다시 찾아봐요.");
            return "";
          }
          return U.pick(["음, 다시 생각해 볼까요?", "아깝다! 무엇이 있었더라?"]);
        },
        onRight: async ([em, name], b) => {
          // 사라졌던 것이 제자리로 돌아오기
          const sp = spots[gone];
          sp.classList.remove("gap");
          sp.innerHTML = "";
          // 숨긴 인형이 빈자리 뒤에서 쏙 올라와 물건을 돌려줌
          const th = U.el("div", "msThief", '<img src="' + palSrc + '" alt="" draggable="false">');
          th.style.cssText = "left:" + (ctx.row.offsetLeft + sp.offsetLeft - ctx.msGap / 2) + "px;top:" + (ctx.row.offsetTop + sp.offsetTop - sp.offsetHeight * 0.12) + "px;width:" + (sp.offsetWidth + ctx.msGap) + "px;height:" + sp.offsetHeight * 1.12 + "px";
          ctx.back.appendChild(th);
          sp.appendChild(KP.Eel(em, cls));
          sp.classList.add("back");
          A.sfx("boing");
          ctx.after(640, () => {
            A.sfx("sparkle");
            spots.forEach((x) => x !== sp && U.replay(x, "jump"));
          });
          const found = KP.voice.say("찾았다!");
          ctx.score.add();
          ctx.round++;
          await Promise.all([ctx.wait(1500), Promise.race([found, ctx.wait(2500)])]);
          if (!ctx._active) return;
          const big = ctx.round % 4 === 0;
          // 화면은 "물감이 없어졌었어요!", 말은 "물감! 없어졌었어요!" (이름+조사 조각이 없어 쪼개어 자연 음성)
          const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : U.josa(name, "이/가") + " 없어졌었어요!", say: big ? undefined : name + "! 없어졌었어요!" });
          if (ok) this.next(ctx);
        },
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), "무엇이 없어졌을까? 생각나는 걸 눌러요!");
    };
    run();
  },
});
