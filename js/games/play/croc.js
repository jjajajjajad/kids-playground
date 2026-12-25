/* 악어 이빨 — 연못에서 입을 쩍 벌린 점토 악어의 이빨을 하나씩 콕! 쏙 들어가요.
   숨어 있는 아픈 이빨을 누르면 '앙!' 입이 닫히는 깜짝 놀이 (실패 아님, 웃음 + 다음 판)
   - 누를 때마다 악어가 움찔·눈 깜빡 + 숫자 세기, 머리가 조금씩 내려와 두근두근
   - 몇몇 이빨에는 보물(별·사탕·보석)이 숨어 있음
   - 안 아픈 이빨을 누르면 악어가 아픈 이빨 쪽을 힐끔 봄(1단계는 그 이빨이 덜덜) → 피해서 다 누르면 '이빨 청소 성공' 축하
   - 앙! 당한 판은 짧게 웃고 바로 다음 판(콕 누르면 건너뜀), 2판마다 한 번 축하(운이라 단계·열쇠 별 없음)
   1단계: 이빨 5개 / 2단계: 7개 / 3단계: 9개 (작은 화면은 이빨이 64px 이상 되도록 개수를 줄임)
   그림 assets/croc: head(눈 자리가 뚫린 머리+윗니)·jaw(턱+입 안) 두 겹 → 턱만 늘이거나(폰 세로) 닫을 수 있음, bite·tickle·laugh 얼굴.
   좌표는 모두 원래 그림(620×611) 기준, 화면에서는 --u(1칸의 px) 배. 굽기 tools/out/newgames4/b2-crocandy/bake.py */
"use strict";
KP.game({
  id: "croc",
  icon: "🐊",
  name: "악어 이빨",
  cat: "play",
  levels: 3,
  score: "🦷",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    const D = "assets/croc/";
    KP.css("croc", `
      .cr-stage{flex:1;min-height:0;position:relative;border-radius:inherit;overflow:hidden;background:#36a6b8 url(${D}bg.webp) 50% 40%/cover no-repeat}
      .cr-stage.cr-shake{animation:cr-shake .4s}
      @keyframes cr-shake{20%{transform:translate(-7px,3px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,0)}}
      .cr-croc{position:absolute;left:var(--ox);top:var(--oy);width:calc(var(--u)*620*var(--sx));height:calc(var(--u)*611);--k:1}
      .cr-croc img{-webkit-user-drag:none;pointer-events:none}
      /* 물결: 동그라미가 퍼짐 (transform·opacity 만) */
      .cr-ring{position:absolute;left:4%;width:92%;top:var(--wy);height:calc(var(--u)*120);margin-top:calc(var(--u)*-70);border-radius:50%;border:4px solid rgba(255,255,255,.55);pointer-events:none;animation:cr-ring 4s linear infinite}
      .cr-ring.b{animation-delay:-2s}
      @keyframes cr-ring{0%{transform:scale(.72,.6);opacity:0}25%{opacity:.8}100%{transform:scale(1.35,1.25);opacity:0}}
      .cr-wtr{position:absolute;left:5%;width:90%;top:var(--wy);height:calc(var(--u)*96);margin-top:calc(var(--u)*-34);z-index:5;pointer-events:none;border-radius:50%;
        background:radial-gradient(closest-side,rgba(47,160,178,.96) 0 45%,rgba(47,160,178,.75) 68%,rgba(47,160,178,0))}
      .cr-wtr::after{content:"";position:absolute;left:22%;right:22%;top:14%;height:34%;border-radius:50%;border-top:4px solid rgba(255,255,255,.65)}
      /* 턱 (입 안까지) — 위쪽(머리와 만나는 곳)을 붙잡고 늘이거나 닫음 */
      .cr-jaw{position:absolute;left:0;width:100%;top:calc(var(--u)*318);height:0;transform-origin:50% 0;transform:scaleY(var(--ky));transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
      .cr-jaw img{position:absolute;left:0;top:calc(var(--u)*-22);width:100%;height:calc(var(--u)*315)}
      .cr-teeth{position:absolute;inset:0;z-index:2;transition:opacity .15s}
      /* 머리: 다물수록(--close) 조금 내려오고, 보는 쪽(--lk -1~1)으로 기울어짐 */
      .cr-head{position:absolute;left:0;top:0;width:100%;height:calc(var(--u)*370);z-index:3;pointer-events:none;transform-origin:50% 90%;transition:transform .35s cubic-bezier(.3,1.3,.5,1);
        transform:translate(calc(var(--lk,0)*var(--u)*9),calc(var(--close,0)*var(--u)*20)) rotate(calc(var(--lk,0)*2deg))}
      .cr-br{position:absolute;inset:0;transform-origin:50% 100%;animation:cr-br 3.4s ease-in-out infinite}
      @keyframes cr-br{50%{transform:scale(1.006,1.018)}}
      .cr-br>img{position:absolute;left:0;top:0;width:100%;height:100%}
      /* 눈: 머리 그림의 뚫린 자리 뒤 — 까만 눈동자가 움직이면 반대쪽 흰자가 보임 */
      .cr-ey{position:absolute;top:30.5%;width:17.6%;height:27%;overflow:hidden;background:radial-gradient(circle at 45% 40%,#fffaf0 55%,#d9ccb4)}
      .cr-ey.l{left:21%}.cr-ey.r{left:62.8%}
      .cr-pu{position:absolute;inset:-6%;border-radius:50%;background:radial-gradient(circle at 38% 30%,#4b423d,#2b2320 55%,#1d1715);transition:transform .22s}
      .cr-pu::after{content:"";position:absolute;left:36%;top:16%;width:27%;height:27%;border-radius:50%;background:#fbf4e4}
      .cr-croc.look .cr-pu{transform:translate(calc(var(--lk)*30%),14%) scale(.8)}
      .cr-lid{position:absolute;inset:0;background:linear-gradient(#8db043,#7da038);border-bottom:calc(var(--u)*6) solid #4d6a1c;transform:translateY(-104%);transition:transform .09s;animation:cr-lid 4.6s step-end infinite}
      .cr-croc.blink .cr-lid{transform:none;animation:none}
      @keyframes cr-lid{0%{transform:translateY(-104%)}95%{transform:none}98%{transform:translateY(-104%)}}
      .cr-croc.cr-flinch .cr-jaw{animation:cr-fl .3s ease-out}
      @keyframes cr-fl{35%{transform:scale(1.025,calc(var(--ky)*.95))}70%{transform:scale(.99,calc(var(--ky)*1.02))}}
      /* 다문 얼굴 3장 (앙·메롱·하하) */
      .cr-face{position:absolute;left:0;top:calc(var(--u)*var(--fy));width:100%;height:100%;z-index:4;pointer-events:none;visibility:hidden;transform-origin:50% 90%}
      .cr-face img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
      .cr-croc.shut .cr-jaw{transform:scaleY(calc(var(--ky)*.4));transition:transform .11s cubic-bezier(.7,0,1,.6)}
      .cr-croc.shut .cr-head{transform:translateY(calc(var(--u)*(var(--fy) + 6)));transition:transform .11s cubic-bezier(.7,0,1,.6)}
      .cr-croc.shut .cr-teeth{opacity:0;pointer-events:none}
      .cr-croc[data-f] .cr-face{visibility:visible}
      .cr-croc[data-f] .cr-jaw,.cr-croc[data-f] .cr-head{visibility:hidden}
      .cr-croc[data-f="bite"] .f-bite,.cr-croc[data-f="tickle"] .f-tickle,.cr-croc[data-f="laugh"] .f-laugh{visibility:visible}
      .cr-croc[data-f="bite"] .cr-face{animation:cr-chomp .34s ease-out}
      @keyframes cr-chomp{0%{transform:scale(1.09,.86)}40%{transform:scale(.97,1.05)}70%{transform:scale(1.02,.98)}}
      .cr-croc[data-f="tickle"] .cr-face{animation:cr-tick .3s ease-in-out infinite alternate}
      @keyframes cr-tick{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}
      .cr-croc[data-f="laugh"] .cr-face{animation:cr-laugh .2s ease-in-out infinite alternate}
      @keyframes cr-laugh{from{transform:scale(1.015,.98)}to{transform:translateY(-2.2%) scale(.99,1.015)}}
      .cr-croc.cr-open .cr-jaw{animation:cr-open .42s cubic-bezier(.3,1.4,.5,1)}
      .cr-croc.cr-open .cr-teeth{animation:cr-in .42s ease-in}
      @keyframes cr-open{from{transform:scaleY(calc(var(--ky)*.35))}}
      @keyframes cr-in{0%,45%{opacity:0}}
      /* 이빨 — 잇몸 속으로 쏙 (겉칸이 잘라 줌). 누르는 칸(--tw)은 이빨보다 큼 */
      .cr-t{position:absolute;width:var(--hw);height:var(--hw);margin:calc(var(--hw)/-2) 0 0 calc(var(--hw)/-2);border-radius:50%;cursor:pointer}
      .cr-t.hintGlow{position:absolute}
      .cr-r{position:absolute;left:50%;top:50%;width:var(--vw);height:calc(var(--vw)*1.16);margin:calc(var(--vw)*-.72) 0 0 calc(var(--vw)*-.5);transform:rotate(var(--ro));pointer-events:none}
      .cr-r::before{content:"";position:absolute;left:-9%;right:-9%;bottom:-9%;height:36%;border-radius:50%;background:radial-gradient(closest-side,rgba(130,35,45,.75) 60%,rgba(130,35,45,0))}
      .cr-tv{position:absolute;inset:-14% 0 0;overflow:hidden;border-radius:0 0 46% 46%/0 0 20% 20%}
      .cr-tv img{position:absolute;left:0;bottom:-6%;width:100%;height:auto;transform-origin:50% 100%;transition:transform .16s cubic-bezier(.4,0,.4,1.25)}
      .cr-t:active .cr-tv img{transform:scale(1.1,.86)}
      .cr-t.down .cr-tv img{transform:translateY(66%) scale(1.05,1)}
      .cr-t.sore .cr-r{animation:cr-sore .12s linear 8 alternate}
      .cr-t.sore.lite .cr-r{animation-iteration-count:4}
      @keyframes cr-sore{from{transform:rotate(calc(var(--ro) - 6deg))}to{transform:rotate(calc(var(--ro) + 6deg))}}
      .cr-t.last::before{content:"";position:absolute;inset:-12%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,236,120,.95) 45%,rgba(255,220,80,0));animation:cr-gl .5s ease-in-out infinite alternate}
      @keyframes cr-gl{from{opacity:.5;transform:scale(.92)}to{opacity:1;transform:scale(1.08)}}
      .cr-t.last .cr-r{animation:cr-sore .18s linear infinite alternate}
      /* 악어새: 머리 위에서 구경, 앙! 하면 포르르 */
      .cr-bird{position:absolute;left:61%;top:calc(var(--u)*-34);width:calc(var(--u)*92);height:calc(var(--u)*92);z-index:4;pointer-events:none;transition:transform .45s cubic-bezier(.3,.1,.3,1),opacity .3s}
      .cr-bird .e,.cr-bird img{width:100%;height:100%;display:block}
      .cr-bird>*{animation:cr-bob 1.7s ease-in-out infinite;transform-origin:50% 100%}
      @keyframes cr-bob{50%{transform:scale(1.04,.95)}}
      /* 머리 위에 자리가 없으면 옆 물가 풀밭에 */
      .cr-croc.crop .cr-bird{left:102%;top:var(--by)}
      .cr-croc.cr-flinch .cr-bird{transform:translateY(-22%)}
      .cr-croc.shut .cr-bird{transform:translate(120%,-90%) rotate(16deg);opacity:0}
      .cr-gem{position:absolute;width:var(--gs);height:var(--gs);margin:calc(var(--gs)/-2) 0 0 calc(var(--gs)/-2);font-size:var(--gs);line-height:1;pointer-events:none;z-index:7;animation:cr-gem 1.2s cubic-bezier(.2,1.4,.4,1) forwards}
      .cr-gem img{width:100%;height:100%;display:block}
      @keyframes cr-gem{0%{transform:translateY(20%) scale(.2);opacity:0}25%{transform:translateY(-70%) scale(1.15);opacity:1}70%{transform:translateY(-90%) scale(1);opacity:1}100%{transform:translateY(-150%) scale(.7);opacity:0}}
      .cr-big{position:absolute;left:50%;top:26%;transform:translate(-50%,-50%);font-size:clamp(70px,13vmin,140px);color:#fff;-webkit-text-stroke:12px #3d7a26;paint-order:stroke;z-index:6;pointer-events:none;white-space:nowrap;opacity:0}
      .cr-big.show{animation:cr-big .95s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes cr-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-10deg)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(4deg)}75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%)}}
      .cr-pop{position:absolute;font-size:clamp(22px,3.4vmin,34px);color:#fff;-webkit-text-stroke:6px #c4475c;paint-order:stroke;pointer-events:none;z-index:6;animation:cr-pop .6s ease-out forwards;transform:translate(-50%,-50%)}
      @keyframes cr-pop{to{transform:translate(-50%,-190%);opacity:0}}
      .cr-ha{position:absolute;font-size:clamp(30px,5.4vmin,48px);color:#fff;-webkit-text-stroke:8px #e0643c;paint-order:stroke;pointer-events:none;z-index:6;opacity:0;animation:cr-ha 1.2s ease-out forwards}
      @keyframes cr-ha{0%{opacity:0;transform:scale(.4)}20%{opacity:1;transform:scale(1.1) rotate(var(--ro))}100%{opacity:0;transform:translateY(-60px) rotate(var(--ro))}}
      @media (prefers-reduced-motion:reduce){.cr-br,.cr-ring,.cr-bird>*{animation:none}}
    `);
    const stage = U.el("div", "cr-stage");
    const pic = (n, cls = "") => '<img src="' + D + n + '.webp" alt="" draggable="false" class="' + cls + '">';
    const eye = (s) => '<div class="cr-ey ' + s + '"><div class="cr-pu"></div><div class="cr-lid"></div></div>';
    const croc = U.el("div", "cr-croc",
      '<div class="cr-ring"></div><div class="cr-ring b"></div>' +
      '<div class="cr-jaw">' + pic("jaw") + '</div><div class="cr-teeth"></div>' +
      '<div class="cr-head"><div class="cr-br">' + eye("l") + eye("r") + pic("head") + '</div></div>' +
      '<div class="cr-face">' + pic("bite", "f-bite") + pic("tickle", "f-tickle") + pic("laugh", "f-laugh") + "</div>" +
      '<div class="cr-bird">' + KP.E("🐦") + '</div><div class="cr-wtr"></div>');
    stage.append(croc, U.el("div", "cr-big"));
    ctx.body.appendChild(stage);
    // 그림을 미리 풀어 둠 (처음 '앙!' 할 때 멈칫하지 않게)
    U.$$(".cr-jaw img,.cr-head img,.cr-face img", croc).forEach((i) => i.decode && i.decode().catch(() => {}));
    Object.assign(ctx, { stage, croc, teethEl: U.$(".cr-teeth", croc), bigEl: U.$(".cr-big", stage) });

    /* ---------- 크기 (g = {u 배율, sx 옆으로 늘임, k 턱을 아래로 늘임, ct 머리 위를 화면 밖으로 자른 칸}) ---------- */
    const Y0 = 318; // 머리와 턱이 만나는 높이
    ctx.size = (g = ctx.geo || { sx: 1, k: 1, ct: 0 }) => {
      const W = stage.clientWidth,
        H = stage.clientHeight;
      const tall = Y0 + 284 * g.k; // 턱 끝
      // 턱 끝은 물에 조금 잠기고, 양 볼 바깥은 조금 잘려도 됨
      const u = U.clamp(Math.min(W / (592 * g.sx), (H - 6) / (tall - 14 - g.ct)), 0.3, 1.35);
      ctx.geo = { ...g, u, cw: 620 * u * g.sx };
      const slack = Math.max(0, H - (tall - 14 - g.ct) * u);
      const set = (k, v) => croc.style.setProperty(k, v);
      set("--u", u.toFixed(4) + "px");
      set("--sx", g.sx);
      set("--ky", g.k);
      set("--fy", Math.round(tall - 568)); // 다문 얼굴은 턱이 물에 닿게 내려 놓음
      set("--ox", Math.round((W - ctx.geo.cw) / 2) + "px");
      set("--oy", Math.round(-g.ct * u + slack * 0.55) + "px");
      set("--wy", Math.round(tall * u) + "px");
      set("--by", Math.round(H * 0.4 + g.ct * u - slack * 0.55 - 84 * u) + "px");
      croc.classList.toggle("crop", g.ct > 0 || slack * 0.55 < 26 * u);
      // 배경: 물가가 화면의 위쪽 40%쯤에 오게
      const bs = Math.max(W / 1024, H / 688),
        bh = 688 * bs;
      stage.style.backgroundPosition = "50% " + Math.round(U.clamp(H * 0.4 - bh * 0.45, H - bh, 0)) + "px";
    };
    /* 이빨 자리: 잇몸(타원 가운데 (310,322), 반지름 203×208 의 아래 반쪽) 위에 '같은 간격'으로
       반환 {tw, pts:[{x,y,rot}]} — tw 는 가장 가까운 이빨 사이 거리 */
    ctx.teethLayout = (n) => {
      const { u, sx, k } = ctx.geo;
      const rx = 203 * u * sx,
        ry = 206 * u * k,
        a0 = Math.PI * 0.035,
        a1 = Math.PI - a0,
        M = 240;
      const at = (th) => [310 * u * sx + rx * Math.cos(th), 322 * u + ry * Math.sin(th)];
      const acc = [0];
      let p = at(a0);
      for (let j = 1; j <= M; j++) {
        const q = at(a0 + ((a1 - a0) * j) / M);
        acc.push(acc[j - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
        p = q;
      }
      const pts = [];
      for (let i = 0; i < n; i++) {
        const s = (acc[M] * (i + 0.5)) / n;
        let j = 1;
        while (j < M && acc[j] < s) j++;
        const th = a0 + ((a1 - a0) * (j - 1 + (s - acc[j - 1]) / (acc[j] - acc[j - 1] || 1))) / M,
          [x, y] = at(th);
        pts.push({ x, y, rot: ((th * 180) / Math.PI - 90) * 0.42 });
      }
      let tw = 1e9;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) tw = Math.min(tw, Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y));
      return { tw: Math.floor(tw), pts };
    };
    /* 이빨 n개가 72px(세로 화면 92px) 이상 되는 모양 중 가장 덜 늘인 것 (안 되면 이빨이 가장 커지는 모양) — next 와 화면 회전(resize) 공용 */
    const SHAPES = [];
    for (const k of [1, 1.12, 1.25, 1.38, 1.5, 1.62, 1.75]) for (const sx of [1, 1.08, 1.16, 1.24, 1.32]) for (const ct of [0, 50, 100]) SHAPES.push({ k, sx, ct, c: (k - 1) * 0.6 + (sx - 1) * 1.6 + ct / 400 });
    SHAPES.sort((a, b) => a.c - b.c);
    ctx.fitWide = (n) => {
      const want = stage.clientHeight > stage.clientWidth ? 92 : 72; // 세로 화면은 자리가 남으니 입을 더 크게
      let best = null,
        bt = 0;
      for (const s of SHAPES) {
        ctx.size(s);
        const t = ctx.teethLayout(n).tw;
        if (t > bt + 0.5) {
          bt = t;
          best = s;
        }
        if (t >= want) break;
      }
      ctx.size(best || SHAPES[0]);
    };
    addEventListener("resize", () => {
      if (ctx._active) {
        // 판 도중 화면을 돌려도 이빨 칸이 64px 아래로 줄지 않게 모양을 다시 계산
        if (ctx.teethN) {
          ctx.fitWide(ctx.teethN);
          // 그래도 64px 가 안 되면(예: 폰 세로 8개 → 가로) 이번 판을 새 화면에 맞는 개수로 다시 차림
          if (ctx.teethLayout(ctx.teethN).tw < 64 && ctx.reround && ctx.reround()) return;
        } else ctx.size();
        ctx.placeTeeth && ctx.placeTeeth();
      }
    });
    // 웃긴 장면 건너뛰기: 장면이 나온 뒤 '새로' 콕 누르면 남은 기다림을 끝냄
    stage.addEventListener("pointerdown", () => ctx.crSkip && ctx.crSkip());
    // 연못·악어 얼굴·새를 눌러도 반응 (이빨은 스스로 반응, 웃긴 장면 중에는 쉼)
    KP.toy.poke(ctx, stage, { skip: ".cr-t", off: () => !!ctx.crSkip, friends: () => [U.$(".cr-bird", croc), U.$(".cr-head", croc)] });
  },
  start(ctx) {
    ctx.round = 0; // 끝난 판 수
    ctx.clean = 0; // 아픈 이빨을 피해 다 누른 판 수
    ctx.luck = 0; // 마지막 축하 뒤 '앙!' 당한 판 수 (2판마다 축하)
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const croc = ctx.croc;
    croc.classList.remove("shut", "blink", "look", "cr-flinch");
    delete croc.dataset.f;
    ctx.crSkip = null;
    croc.style.setProperty("--close", 0);
    croc.style.setProperty("--lk", 0);
    U.replay(croc, "cr-open"); // 입을 쩍
    // 앙! 당한 판은 win 없이 다음 판으로 넘어가므로, 열쇠 별 표시(힌트 봄·별 없음)를 판마다 새로
    ctx._hinted = false;
    ctx._resetFew();
    // 이빨 수: 단계별 5·7·9 — 터치 칸이 64px 이상 안 되면 ① 악어를 옆으로 넓히고 ② 그래도 모자라면 개수를 줄임
    let n = [5, 7, 9][lv - 1];
    ctx.teethN = 0;
    ctx.fitWide(n);
    while (n > 4 && ctx.teethLayout(n).tw < 64) n--;
    ctx.teethN = n;
    ctx.teethEl.innerHTML = "";
    const sore = U.rand(n);
    // 보물 이빨 (아픈 이빨 말고): 1·2단계 2개, 3단계 1개
    const gems = new Map();
    const GEMS = [["⭐", "별 찾았다!"], ["🍬", "사탕 찾았다!"], ["gem", "보석 찾았다!"]];
    U.sample(U.shuffle([...Array(n).keys()].filter((k) => k !== sore)), lv === 3 ? 1 : 2).forEach((k) => gems.set(k, U.pick(GEMS)));
    // 힐끔 보기(추리 힌트): 단계가 오를수록 짧게·가끔
    // 1단계: 늘 힐끔 + 아픈 이빨 덜덜 / 2단계: 절반쯤 눈만 힐끔(덜덜 없음) / 3단계: 가끔·짧게 눈만
    // (예전 2단계는 누를 때마다 85% 덜덜 → 아픈 이빨이 거의 늘 보여 4화면 모두 첫 판에 성공)
    const GLANCE = { ms: [1300, 700, 450][lv - 1], p: [1, 0.5, 0.35][lv - 1] };
    let busy = false,
      pressed = 0;
    if (ctx.round === 0) ctx.say("악어 이빨을 하나씩 콕! 아픈 이빨을 누르면… 앙! 🐊");
    else ctx.say("이빨을 하나씩 콕 눌러 봐요! 🐊");
    const teeth = [];
    for (let i = 0; i < n; i++) {
      const t = U.el("div", "cr-t", '<div class="cr-r"><div class="cr-tv"><img src="assets/croc/tooth.webp" alt="" draggable="false"></div></div>');
      t.dataset.tap = "1";
      ctx.teethEl.appendChild(t);
      teeth.push(t);
      // 이빨 칸이 살짝 겹칠 수 있어, 누른 자리에서 가장 가까운 이빨로
      ctx.fast(t, (e) => {
        let best = i,
          bd = 1e9;
        teeth.forEach((q, k) => {
          const r = q.getBoundingClientRect();
          const d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
          if (d < bd) {
            bd = d;
            best = k;
          }
        });
        press(teeth[best], best);
      });
    }
    ctx.placeTeeth = () => {
      const L = ctx.teethLayout(n);
      // 보이는 이빨은 그림 기준 86칸까지, 누르는 칸은 옆 이빨과 조금 겹치게 넉넉히(겹친 곳은 가까운 이빨로)
      ctx.teethEl.style.setProperty("--vw", Math.round(Math.min(L.tw * 0.86, 86 * ctx.geo.u * Math.min(ctx.geo.sx, 1.15))) + "px");
      ctx.teethEl.style.setProperty("--hw", Math.round(Math.max(64, L.tw * 1.08)) + "px");
      teeth.forEach((t, i) => {
        const p = L.pts[i];
        t.style.left = p.x + "px";
        t.style.top = p.y + "px";
        t.style.setProperty("--ro", p.rot.toFixed(1) + "deg");
      });
    };
    ctx.placeTeeth();
    // 화면 회전으로 이빨이 너무 작아질 때 이번 판 다시 차리기 (앙! 연출 중이면 안 함 — 다음 판에서 맞춰짐)
    ctx.reround = () => {
      if (busy || !ctx._active) return false;
      ctx.cancel(glanceT);
      this.next(ctx);
      return true;
    };
    // 눈동자와 머리가 이빨 쪽을 봄
    const look = (t) => {
      const i = teeth.indexOf(t),
        x = parseFloat(teeth[i].style.left) / ctx.geo.cw;
      croc.style.setProperty("--lk", U.clamp((x - 0.5) * 3, -1, 1).toFixed(2));
      croc.classList.add("look");
    };
    const lookFront = () => {
      croc.classList.remove("look");
      croc.style.setProperty("--lk", 0);
    };
    let glanceT = null;
    const glance = () => {
      if (Math.random() > GLANCE.p) return;
      ctx.cancel(glanceT);
      glanceT = ctx.after(280, () => {
        if (busy) return;
        look(teeth[sore]);
        // 1단계만 아픈 이빨이 덜덜 (2·3단계는 눈만 힐끔)
        // 1단계는 누를 때마다 덜덜이 보여 정답을 알려 주는 셈 → 덜덜을 본 판은 열쇠 별 없음(축하·단계는 그대로)
        if (lv === 1) ctx.noStar();
        if (lv === 1) {
          teeth[sore].classList.remove("lite");
          U.replay(teeth[sore], "sore");
        }
        glanceT = ctx.after(GLANCE.ms, () => !busy && lookFront());
      });
    };
    const press = async (t, i) => {
      if (busy || t.classList.contains("down")) return;
      look(t);
      if (i !== sore) {
        t.classList.add("down");
        pressed++;
        // 악어 반응: 움찔 + 눈 깜빡 + 입이 조금씩 내려옴(두근두근)
        U.replay(croc, "cr-flinch");
        croc.classList.add("blink");
        ctx.after(160, () => croc.classList.remove("blink"));
        croc.style.setProperty("--close", (pressed / (n - 1)).toFixed(2));
        A.tone(900, { to: 500, dur: 0.08, vol: 0.18 });
        A.note(A.SCALE[Math.min(pressed + 2, 11)], { inst: "marimba", dur: 0.25, vol: 0.2, when: 0.03 });
        A.tone(170, { to: 240, dur: 0.14, vol: 0.07, type: "triangle", when: 0.06 }); // 음~ (악어 콧소리)
        const p = U.el("div", "cr-pop", U.pick(["뽁!", "쏙!", "콕!"]));
        p.style.left = t.style.left;
        p.style.top = parseFloat(t.style.top) - 40 * ctx.geo.u + "px";
        croc.appendChild(p);
        ctx.after(620, () => p.remove());
        ctx.score.add();
        const gem = gems.get(i);
        if (gem) {
          // 보물 뿅!
          const g = U.el("div", "cr-gem", gem[0] === "gem" ? '<img src="assets/croc/gem.webp" alt="">' : KP.E(gem[0]));
          g.style.setProperty("--gs", Math.round(ctx.geo.u * 104) + "px");
          g.style.left = t.style.left;
          g.style.top = parseFloat(t.style.top) - 20 * ctx.geo.u + "px";
          croc.appendChild(g);
          ctx.after(1250, () => g.remove());
          A.sfx("sparkle");
          ctx.score.add();
        }
        if (pressed === n - 1) {
          KP.voice.say("이제 하나 남았다! 두근두근!");
          lookFront();
          teeth[sore].classList.add("last");
        } else if (gem) KP.voice.say(gem[1]);
        else KP.voice.say(U.NAT[pressed] + "!"); // 하나! 둘! 셋! (같이 세기)
        if (pressed < n - 1) glance();
        hint();
        return;
      }
      /* ---------- 앙! ---------- */
      busy = true;
      const cleanRound = pressed === n - 1; // 아픈 이빨만 남기고 다 눌렀음
      ctx.hint(null);
      ctx.cancel(glanceT);
      t.classList.remove("last", "sore");
      t.classList.add("down");
      lookFront();
      // 긴 장면(메롱까지)은 첫 판·3판마다·다 피한 판만, 나머지는 짧게
      const long = cleanRound || ctx.round % 3 === 0;
      let skip = null;
      const skipped = new Promise((r) => (skip = r));
      ctx.after(450, () => (ctx.crSkip = skip));
      const hold = (ms, said) => Promise.race([skipped, Promise.all([ctx.wait(ms), Promise.race([said, ctx.wait(4000)])])]);
      croc.classList.add("shut");
      ctx.after(110, () => (croc.dataset.f = "bite"));
      A.kick({ vol: 0.55 });
      A.noise({ dur: 0.2, vol: 0.16, lp: 1200 });
      A.tone(300, { to: 90, dur: 0.3, vol: 0.18, type: "triangle" });
      U.replay(ctx.stage, "cr-shake");
      ctx.bigEl.textContent = "앙!";
      U.replay(ctx.bigEl, "show");
      const said = KP.voice.say(cleanRound || ctx.round === 0 ? "앙! 아야야, 거기가 아픈 이빨이야!" : "앙!");
      // 놀람은 짧게(0.7초), 바로 웃는 얼굴로
      await Promise.race([skipped, ctx.wait(long ? 750 : 600)]);
      if (!ctx._active) return;
      if (long) {
        croc.dataset.f = "tickle";
        A.sfx("boing");
        await hold(700, said);
        if (!ctx._active) return;
      }
      // 웃음
      croc.dataset.f = "laugh";
      for (let k = 0; k < 4; k++) {
        const h = U.el("div", "cr-ha", "하하");
        h.style.cssText = "left:" + [20, 70, 12, 78][k] + "%;top:" + [14, 10, 46, 42][k] + "%;--ro:" + (k % 2 ? 14 : -14) + "deg;animation-delay:" + k * 0.14 + "s";
        ctx.stage.appendChild(h);
        ctx.after(1700, () => h.remove());
        A.note(["E5", "C5", "E5", "C5"][k], { inst: "pluck", dur: 0.18, vol: 0.2, when: k * 0.14 });
      }
      if (cleanRound) for (let k = 0; k < 3; k++) ctx.after(k * 200, () => KP.pfx.burst(croc, ctx.geo.cw * (0.36 + k * 0.14), ctx.geo.u * 330, "spark", 6, ctx));
      // 바로 뒤 축하가 "깜짝 놀랐지?" 를 말하는 판은 웃음만
      const cheer = !cleanRound && ctx.luck >= 1;
      await hold(cheer ? 650 : 800, KP.voice.say(cleanRound ? "고마워요!" : cheer || !long ? "하하하!" : "하하하! 깜짝 놀랐지?"));
      ctx.crSkip = null;
      if (!ctx._active) return;
      ctx.round++;
      if (cleanRound) {
        // 아픈 이빨을 피해 다 눌렀어요 → 축하 (실력 판: 열쇠 별 대상)
        ctx.clean++;
        ctx.luck = 0;
        const big = ctx.clean % 3 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 정말 용감해!" : "이빨 청소 끝!", say: big ? "" : KP.voice._natUrls && KP.voice._natUrls("이빨 청소 끝!") ? "이빨 청소 끝!" : "정말 용감해!" }); // "이빨 청소 끝!" 음성은 new-voice/croc.txt
        if (ok) this.next(ctx);
        return;
      }
      ctx.luck++;
      if (ctx.luck >= 2) {
        // 앙! 당한 판도 2판마다 한 번 축하 — 운으로 끝난 판이라 단계·열쇠 별에는 넣지 않음(noLevel)
        ctx.luck = 0;
        const ok = await ctx.win({ noLevel: true, msg: "깜짝 놀랐지?", say: "깜짝 놀랐지?" });
        if (ok) this.next(ctx);
        return;
      }
      // 그 사이 판은 축하 없이 바로 다음 판 (매 판 긴 연출 반복 줄이기)
      this.next(ctx);
    };
    // 힌트는 늘 '안 아픈 이빨'을 가리킴(= 정답) → 손가락이 가리킨 판은 열쇠 별 없음(answer)
    const hint = () => ctx.hint(() => teeth.find((t, k) => k !== sore && !t.classList.contains("down")) || teeth[sore], "이빨을 하나씩 콕 눌러 봐요!", { answer: true });
    hint();
  },
});
