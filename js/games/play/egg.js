/* 깜짝 달걀 — 둥지 속 달걀을 톡톡톡! 금이 점점 커지다가 쩍! 아기 동물이 나와 울음소리를 내요
   1단계: 달걀 3개 (아무 알이나) / 2단계: 4개 + 가끔 반짝 황금알(특별한 친구) / 3단계: 5개 + 황금알 + 단단한 알 1개(다섯 번 톡톡)
   - 2·3단계 '움직이는 알부터': 한 번에 한 알만 꿈틀꿈틀(깨어남) — 그 알을 깨면 다른 알이 깨어남.
     자는 알을 두드리면 💤 "쿨쿨 잠을 자요"(가벼운 틀림, 1번은 봐줌) → 지켜보고 고르는 판이라 열쇠 별 대상
   - 그림: assets/egg/ (둥지+앞턱, 흰 점토 달걀·껍데기 앞/뒤, 아기 동물 윗몸 14, 배경). 굽기 tools/out/newgames4/b1-mole-egg-bake.py
     색·무늬는 코드로 입힘(ctx.SKINS → ctx.dress), 금도 코드로 번짐(ctx.crack). 마지막 한 번이 남으면 틈으로 눈이 빼꼼
   - 판마다 한 친구는 껍데기가 머리에 떨어져 모자가 됨 / 좁은 폰 세로는 두세 줄(ctx.size)
   - 다 깨면 성공, 다음 판엔 다른 친구들 */
"use strict";
KP.game({
  id: "egg",
  icon: "🥚",
  name: "깜짝 달걀",
  cat: "play",
  levels: 3,
  score: "🐣",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("egg", `
      .eg-stage{flex:1;min-height:0;position:relative;overflow:hidden;background:#a9c86a;user-select:none;-webkit-user-select:none}
      .eg-stage img,.eg-stage canvas{pointer-events:none;-webkit-user-drag:none}
      .eg-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:46% 40%}
      .eg-row{position:absolute;inset:0}
      /* 칸 하나: 아래 가운데가 (left,top). 단위 --es = 달걀 폭. 둥지(뒤) → 달걀/껍데기/아기 → 둥지 앞턱 */
      .eg-cell{position:absolute;width:0;height:0}
      .eg-in{position:absolute;left:calc(var(--es)*-.65);bottom:0;width:calc(var(--es)*1.3);height:calc(var(--es)*1.75);cursor:pointer}
      .eg-in>*{position:absolute;left:50%}
      .eg-sh{width:calc(var(--es)*1.72);height:calc(var(--es)*.6);margin-left:calc(var(--es)*-.83);bottom:calc(var(--es)*-.1);border-radius:50%;background:radial-gradient(closest-side,rgba(50,32,10,.44) 0 62%,rgba(50,32,10,0));pointer-events:none}
      .eg-nest,.eg-nestF{width:calc(var(--es)*1.6);margin-left:calc(var(--es)*-.8);bottom:0;display:block}
      .eg-egg{width:var(--es);height:calc(var(--es)*1.338);margin-left:calc(var(--es)*-.5);bottom:calc(var(--es)*.37);transform-origin:50% 88%}
      .eg-egg.hintGlow{border-radius:50%}
      .eg-egg>*{position:absolute}
      .eg-whole{left:0;top:0;width:100%;height:100%}
      .eg-sb,.eg-sf{left:-8.5%;width:117%;bottom:0;visibility:hidden;display:block}
      .eg-st{left:-8.5%;width:117%;bottom:37%;visibility:hidden}
      .eg-egg.open .eg-whole,.eg-egg.open .eg-peek{visibility:hidden}
      .eg-egg.open .eg-sb,.eg-egg.open .eg-sf{visibility:visible}
      .eg-egg.open .eg-sf,.eg-egg.open .eg-sb{animation:eg-shellIn .5s ease-out}
      @keyframes eg-shellIn{0%{transform:scale(.86,1.05)}35%{transform:scale(1.07,.94)}70%{transform:scale(.98,1.02)}}
      .eg-egg.open .eg-st{visibility:visible;animation:eg-top .95s cubic-bezier(.25,.6,.6,1) forwards}
      @keyframes eg-top{0%{transform:none}40%{transform:translate(calc(var(--sd)*22%),-190%) rotate(calc(var(--sd)*70deg))}75%{opacity:1}100%{transform:translate(calc(var(--sd)*70%),-60%) rotate(calc(var(--sd)*250deg));opacity:0}}
      .eg-baby{left:-22%;width:144%;bottom:37%;transform-origin:50% 96%;visibility:hidden}
      .eg-baby .b{width:100%;display:block}
      .eg-egg.open .eg-baby{visibility:visible;animation:eg-pop .75s cubic-bezier(.3,.7,.4,1) both,eg-happy 1.5s ease-in-out .75s infinite}
      @keyframes eg-pop{0%{transform:translateY(38%) scale(.5,.42)}38%{transform:translateY(-15%) scale(.9,1.16)}62%{transform:translateY(3%) scale(1.08,.9)}82%{transform:translateY(-2%) scale(.98,1.03)}100%{transform:none}}
      @keyframes eg-happy{0%,100%{transform:rotate(-3deg)}25%{transform:translateY(-2.5%)}50%{transform:rotate(3deg)}75%{transform:translateY(-2.5%)}}
      .eg-egg.open.wave .eg-baby{animation:eg-wave .5s ease-out 3}
      @keyframes eg-wave{0%,100%{transform:scale(1.06,.92)}45%{transform:translateY(-15%) scale(.97,1.05)}}
      /* 가끔 껍데기가 머리 위로 톡 떨어져 모자가 됨 */
      .eg-hat{position:absolute;left:19%;width:62%;top:-13%;visibility:hidden}
      .eg-baby.hat .eg-hat{visibility:visible;animation:eg-hat .8s cubic-bezier(.4,0,.8,1) both}
      @keyframes eg-hat{0%{transform:translateY(-330%) rotate(-50deg)}55%{transform:translateY(8%) rotate(9deg)}68%{transform:translateY(-22%) rotate(-4deg)}82%,100%{transform:rotate(7deg)}}
      .eg-baby.hat .b{animation:eg-ouch .8s ease-out;transform-origin:50% 100%}
      @keyframes eg-ouch{0%,52%{transform:none}62%{transform:scale(1.07,.88)}80%{transform:scale(.98,1.03)}}
      /* 금 틈으로 빼꼼 보이는 눈 */
      .eg-peek{left:28%;top:36%;width:44%;height:19%;visibility:hidden;background:#3a2416;clip-path:polygon(0 48%,10% 18%,24% 30%,38% 2%,52% 24%,68% 4%,80% 28%,94% 16%,100% 54%,88% 84%,72% 68%,56% 98%,42% 74%,26% 96%,14% 72%)}
      .eg-egg.pk .eg-peek{visibility:visible;animation:eg-in .25s cubic-bezier(.2,1.5,.4,1)}
      @keyframes eg-in{from{transform:scale(.3)}}
      .eg-peek i{position:absolute;top:27%;width:21%;height:48%;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0 14%,transparent 15%),radial-gradient(circle at 50% 52%,#20130c 0 46%,#fff 50%);animation:eg-blink 1.6s infinite}
      .eg-peek i:first-child{left:24%}.eg-peek i:last-child{right:24%}
      @keyframes eg-blink{0%,40%,52%,100%{transform:none}46%{transform:scaleY(.1)}}
      .eg-wobble{animation:eg-wob 2.6s ease-in-out infinite}
      @keyframes eg-wob{0%,80%,100%{transform:rotate(0)}85%{transform:rotate(-5deg)}90%{transform:rotate(5deg)}95%{transform:rotate(-3deg)}}
      .eg-awake{animation:eg-awk 1s ease-in-out infinite}
      @keyframes eg-awk{0%,56%,100%{transform:rotate(0)}8%{transform:rotate(-10deg)}18%{transform:translateY(-5%) rotate(9deg)}28%{transform:rotate(-8deg)}38%{transform:translateY(-3%) rotate(6deg)}48%{transform:rotate(-3deg)}}
      .eg-tok{animation:eg-tok .34s ease-out}
      @keyframes eg-tok{18%{transform:scale(1.09,.89)}45%{transform:scale(.96,1.05) rotate(-6deg)}70%{transform:scale(1.02,.98) rotate(4deg)}}
      .eg-hard.eg-tok{animation:eg-hardT .3s}
      @keyframes eg-hardT{25%{transform:translateX(-4%) scale(1.03,.97)}60%{transform:translateX(4%)}}
      .eg-glow{width:calc(var(--es)*2);height:calc(var(--es)*2);margin-left:calc(var(--es)*-1);bottom:0;border-radius:50%;background:radial-gradient(closest-side,rgba(255,243,170,.95) 0 35%,rgba(255,220,90,.5) 60%,rgba(255,220,90,0));animation:eg-glow 1.5s ease-in-out infinite alternate;pointer-events:none}
      @keyframes eg-glow{from{opacity:.5;transform:scale(.94)}}
      .eg-zz{left:62%;top:4%;width:0;font-size:calc(var(--es)*.34);line-height:1;color:#fff;-webkit-text-stroke:.18em #5b7fc0;paint-order:stroke;white-space:nowrap;pointer-events:none;z-index:6}
      .eg-zz b{display:inline-block;font-weight:400;animation:eg-z 1.1s ease-out both}
      .eg-zz b:nth-child(2){font-size:1.25em;animation-delay:.12s}.eg-zz b:nth-child(3){font-size:1.5em;animation-delay:.24s}
      @keyframes eg-z{0%{transform:translateY(40%) scale(.3);opacity:0}30%{opacity:1}75%{opacity:1}100%{transform:translateY(-70%);opacity:0}}
      .eg-say{left:50%;bottom:calc(var(--es)*2.18);transform:translateX(calc(-50% + var(--nx,0px)));white-space:nowrap;z-index:8;background:linear-gradient(#fffaf0,#ffefcf);color:var(--ink);font-size:clamp(17px,calc(var(--es)*.17),32px);
        padding:.22em .7em;border-radius:1em;box-shadow:0 4px 0 #d9b98a,0 7px 10px rgba(60,35,15,.22);animation:popBig .4s cubic-bezier(.2,1.6,.4,1);pointer-events:none}
      .eg-shell{position:absolute;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5);clip-path:polygon(50% 0,100% 60%,30% 100%,0 40%);z-index:5;pointer-events:none;animation:eg-shell .7s linear forwards}
      @keyframes eg-shell{45%{transform:translate(calc(var(--dx)*.6),var(--dy)) rotate(160deg);opacity:1}100%{transform:translate(var(--dx),calc(var(--es)*.5)) rotate(var(--r));opacity:0}}
      .eg-tap{top:calc(var(--es)*-.02);z-index:7;font-size:calc(var(--es)*.24);line-height:1;white-space:nowrap;color:#fff;-webkit-text-stroke:.17em #b5652a;paint-order:stroke;pointer-events:none;animation:eg-tapT .6s ease-out forwards}
      @keyframes eg-tapT{from{transform:translate(-50%,0) scale(.5)}40%{transform:translate(-50%,-45%) scale(1.1)}to{transform:translate(-50%,-90%);opacity:0}}
    `);
    const P = "assets/egg/",
      im = (cls, n) => `<img class="${cls}" src="${P + n}.webp" alt="" draggable="false" decoding="sync">`;
    const stage = U.el("div", "eg-stage", im("eg-bg", "bg"));
    const row = U.el("div", "eg-row");
    stage.appendChild(row);
    ctx.body.appendChild(stage);
    // 풀밭·하늘을 눌러도 반응 (달걀은 스스로 반응). 빈 곳을 거듭 누르면 달걀이 살짝 흔들림
    KP.toy.poke(ctx, stage, { skip: ".eg-in", nudge: () => [...row.querySelectorAll(".eg-in")] });
    ctx.stage = stage;
    ctx.row = row;
    // [이모지, 이름, 울음소리, 그림] — 그림은 assets/egg/baby-<그림>.webp
    ctx.BABIES = [
      ["🐥", "병아리", "삐약삐약", "front-facing-baby-chick"], ["🦆", "아기 오리", "꽥꽥", "duck"], ["🐢", "아기 거북이", "느릿느릿 엉금엉금", "turtle"], ["🐊", "아기 악어", "쩝쩝 크앙", "crocodile"], ["🦖", "아기 공룡", "크아앙", "t-rex"],
      ["🐍", "아기 뱀", "쉬익쉬익", "snake"], ["🐧", "아기 펭귄", "뒤뚱뒤뚱 꽉꽉", "penguin"], ["🦉", "아기 부엉이", "부엉부엉", "owl"], ["🦜", "아기 앵무새", "안녕 안녕", "parrot"], ["🦕", "아기 목긴 공룡", "우우웅", "sauropod"],
      ["🐦", "아기 새", "짹짹", "bird"], ["🦩", "아기 홍학", "끼룩끼룩", "flamingo"],
    ];
    ctx.SPECIAL = [["🦄", "유니콘", "히히힝", "unicorn"], ["🐉", "아기 용", "크르릉 푸우", "dragon"]];
    ctx.HATS = ["front-facing-baby-chick", "duck", "turtle", "snake", "penguin"]; // 껍데기 모자가 어울리는(머리가 매끈한) 친구
    ctx.pic = (n) => `<img class="b" src="${P}baby-${n}.webp" alt="" draggable="false" decoding="sync">`;

    /* ---------- 달걀에 색·무늬 입히기: 흰 점토 그림 × 무늬 (무늬는 살짝 도드라지게) ---------- */
    const TAU = Math.PI * 2;
    const dot = (r) => (g) => g.arc(0, 0, r, 0, TAU);
    const star = (g) => {
      for (let i = 0; i < 10; i++) g.lineTo(Math.cos((i * TAU) / 10 - TAU / 4) * (i % 2 ? 0.038 : 0.082), Math.sin((i * TAU) / 10 - TAU / 4) * (i % 2 ? 0.038 : 0.082));
      g.closePath();
    };
    const heart = (g) => {
      g.moveTo(0, 0.075);
      g.bezierCurveTo(-0.13, -0.01, -0.07, -0.1, 0, -0.04);
      g.bezierCurveTo(0.07, -0.1, 0.13, -0.01, 0, 0.075);
    };
    const flower = (g) => {
      for (let i = 0; i < 5; i++) {
        const x = Math.cos((i * TAU) / 5) * 0.048, y = Math.sin((i * TAU) / 5) * 0.048;
        g.moveTo(x + 0.038, y);
        g.arc(x, y, 0.038, 0, TAU);
      }
    };
    const SPOTS = [[0.5, 0.17], [0.27, 0.36], [0.71, 0.37], [0.48, 0.55], [0.13, 0.6], [0.86, 0.62], [0.3, 0.78], [0.68, 0.8], [0.49, 0.99], [0.13, 0.95], [0.87, 0.97], [0.31, 1.18], [0.68, 1.2]];
    const spots = (shape, col, mid) => (g) =>
      SPOTS.forEach(([x, y]) => {
        g.save();
        g.translate(x, y);
        g.scale(1 - Math.abs(x - 0.5) * 0.7, 1); // 옆으로 돌아간 무늬는 좁게
        bump(g, shape, col);
        if (mid) bump(g, dot(0.022), mid);
        g.restore();
      });
    const bump = (g, shape, col) => {
      for (const [dx, dy, c] of [[0.011, 0.013, "rgba(70,40,30,.28)"], [-0.007, -0.008, "rgba(255,255,255,.75)"], [0, 0, col]]) {
        g.save();
        g.translate(dx, dy);
        g.beginPath();
        shape(g);
        g.fillStyle = c;
        g.fill();
        g.restore();
      }
    };
    // 둥근 달걀을 감싸는 띠 (가운데가 아래로 처짐), zig 이면 지그재그
    const bands = (col, zig) => (g) => {
      for (const y of [0.24, 0.52, 0.8, 1.08])
        bump(g, (q) => {
          const t = zig ? 0.05 : 0.055, n = 12, f = (i) => y + 0.09 * (1 - Math.pow((i / n) * 2 - 1, 2)) + (zig ? (i % 2 ? 0.045 : -0.045) : 0);
          for (let i = 0; i <= n; i++) q.lineTo(i / n, f(i) - t);
          for (let i = n; i >= 0; i--) q.lineTo(i / n, f(i) + t);
          q.closePath();
        }, col);
    };
    ctx.SKINS = [
      ["#fff0cf", spots(dot(0.075), "#ff8b72")],
      ["#a9dcf5", spots(dot(0.075), "#ffffff")],
      ["#ffc3d8", bands("#ff8fb4")],
      ["#c3ecc0", spots(heart, "#ff87a0")],
      ["#ffe384", bands("#ffb03a", true)],
      ["#d5c2f7", spots(star, "#fff3a8")],
      ["#ffd2ac", spots(flower, "#ffffff", "#ffc12e")],
    ];
    const speck = (g) => {
      for (let i = 0; i < 30; i++) {
        g.save();
        g.translate(((i * 0.7549) % 1) * 0.96 + 0.02, ((i * 0.5698) % 1) * 1.28 + 0.03);
        bump(g, dot(0.018 + (i % 4) * 0.011), i % 3 ? "#8f8073" : "#b3a392");
        g.restore();
      }
    };
    ctx.HARD = ["#c9bcab", speck]; // 돌처럼 단단한 알
    ctx.GOLD = ["#ffd23c", spots(star, "#fff6c0"), 1];
    const pics = {};
    ctx.ready = Promise.all(
      ["egg", "shell-front", "shell-top", "shell-back", "nest", "nest-front"].map(
        (n) =>
          new Promise((ok) => {
            const i = (pics[n] = new Image());
            i.onload = i.onerror = ok;
            i.src = P + n + ".webp";
          })
      )
    );
    /** 그림 n 에 무늬를 입힌 캔버스. top: 무늬를 위에 맞춤(윗껍데기), 아니면 아래에 맞춤 */
    ctx.dress = (cv, n, skin, es, top) => {
      const p = pics[n];
      if (!p.naturalWidth) return;
      const w = Math.round(es * (n === "egg" ? 1 : 1.17) * Math.min(2, devicePixelRatio || 1)),
        h = Math.round((w * p.naturalHeight) / p.naturalWidth);
      cv.width = w;
      cv.height = h;
      const g = cv.getContext("2d"),
        t = document.createElement("canvas"),
        q = t.getContext("2d");
      t.width = w;
      t.height = h;
      q.fillStyle = skin[0];
      q.fillRect(0, 0, w, h);
      q.translate(0, top ? 0 : h - w * 1.338);
      q.scale(w, w);
      skin[1](q);
      if (skin[2]) {
        const l = q.createRadialGradient(0.33, 0.36, 0, 0.33, 0.36, 0.42);
        l.addColorStop(0, "rgba(255,255,235,.95)");
        l.addColorStop(1, "rgba(255,255,235,0)");
        q.fillStyle = l;
        q.fillRect(0, 0, 1, 1.4);
      }
      g.drawImage(p, 0, 0, w, h);
      g.globalCompositeOperation = "multiply";
      g.drawImage(t, 0, 0);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(p, 0, 0, w, h);
      g.globalCompositeOperation = "source-over";
    };
    /* 금: [나타나는 때(0~1), 점들] — 톡톡할수록 가운데에서 옆으로 번짐 */
    const CRACK = [
      [0.01, [[0.5, 0.42], [0.45, 0.49], [0.54, 0.54], [0.49, 0.62]]],
      [0.01, [[0.54, 0.54], [0.62, 0.49]]],
      [0.3, [[0.62, 0.49], [0.69, 0.56], [0.76, 0.5]]],
      [0.3, [[0.45, 0.49], [0.37, 0.54], [0.3, 0.48], [0.23, 0.54]]],
      [0.5, [[0.5, 0.42], [0.56, 0.35], [0.51, 0.28]]],
      [0.7, [[0.76, 0.5], [0.84, 0.57], [0.91, 0.5], [1, 0.55]]],
      [0.7, [[0.23, 0.54], [0.15, 0.48], [0.08, 0.54], [0, 0.49]]],
      [0.9, [[0.49, 0.62], [0.56, 0.69], [0.52, 0.77]]],
      [0.9, [[0.69, 0.56], [0.73, 0.64], [0.69, 0.71]]],
      [0.9, [[0.3, 0.48], [0.26, 0.4], [0.31, 0.33]]],
    ];
    ctx.crack = (cv, p) => {
      const g = cv.getContext("2d"),
        w = cv.width;
      g.save();
      g.globalCompositeOperation = "source-atop";
      g.lineJoin = g.lineCap = "round";
      // 밝은 테두리(깨진 두께) 위에 어두운 틈
      for (const [d, lw, c] of [[0.009, 0.034, "rgba(255,255,255,.85)"], [0, 0.026, "#5a3a24"]]) {
        g.strokeStyle = c;
        g.lineWidth = lw * w * (0.75 + p * 0.35);
        for (const [t, pts] of CRACK) {
          if (t > p) continue;
          g.beginPath();
          pts.forEach(([x, y]) => g.lineTo((x + d) * w, (y + d) * w));
          g.stroke();
        }
      }
      g.restore();
    };
    /** 달걀 하나 그리기 (크기가 바뀌면 다시) */
    ctx.paint = (o) => {
      const es = ctx.es;
      ctx.dress(o.whole, "egg", o.skin, es);
      if (o.p) ctx.crack(o.whole, o.p);
      if (o.p || o.open) ctx.shells(o);
    };
    ctx.shells = (o) => {
      if (o.shellEs === ctx.es || !pics["shell-front"].naturalWidth) return; // 그림이 아직이면 다음에
      o.shellEs = ctx.es;
      ctx.dress(o.sf, "shell-front", o.skin, ctx.es);
      ctx.dress(o.st, "shell-top", o.skin, ctx.es, true);
      if (o.hat) ctx.dress(o.hat, "shell-top", o.skin, ctx.es * 0.78, true);
    };

    ctx.round = 0;
    ctx.items = [];
    /* 자리: 한 줄이면 하나 건너 앞뒤로 어긋나게(앞이 조금 큼), 좁으면 두세 줄. 달걀이 가장 커지는 쪽으로 */
    ctx.size = () => {
      const n = ctx.items.length,
        W = stage.clientWidth,
        H = stage.clientHeight;
      if (!n || !W) return;
      const esOf = (p) => {
        const rows = Math.ceil(n / p);
        return Math.min(rows === 1 ? (W * 0.97) / ((n - 1) * 1.32 + 1.6) : (W * 0.97) / (p * 1.64), (H * 0.96) / (rows === 1 ? 2.8 : 2.55 + (rows - 1) * 2), 235);
      };
      let per = n;
      for (const p of [Math.ceil(n / 2), 2]) if (p >= 2 && p < n && esOf(p) > esOf(per) * 1.1) per = p;
      const es = Math.max(56, Math.floor(esOf(per))),
        rows = Math.ceil(n / per);
      const total = es * (rows === 1 ? 2.8 : 2.55 + (rows - 1) * 2),
        low = H - H * 0.03 - (H - total) * 0.35;
      ctx.es = es;
      ctx.rows = rows;
      ctx.items.forEach((o, i) => {
        const r = Math.floor(i / per),
          m = Math.min(per, n - r * per),
          c = i - r * per;
        const pitch = rows === 1 ? Math.min((W * 0.97 - es * 1.6) / Math.max(1, n - 1), es * 1.75) : Math.min((W * 0.97) / per, es * 1.9);
        const front = rows > 1 || i % 2;
        const x = W / 2 + (c - (m - 1) / 2) * pitch,
          y = low - (rows - 1 - r) * es * 2 - (front ? 0 : es * 0.36);
        o.x = x;
        o.y = y;
        o.cell.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;z-index:${10 + r * 2 + (front ? 1 : 0)};--es:${es}px` + (front ? "" : ";transform:scale(.94)");
      });
      // 한꺼번에 그리면 멈칫 → 한 알씩 차례로
      ctx.ready.then(() => {
        if (ctx._active) ctx.items.forEach((o, i) => ctx.after(i * 45, () => o.painted !== ctx.es && ((o.painted = ctx.es), ctx.paint(o))));
      });
    };
    addEventListener("resize", () => ctx._active && ctx.size());
  },
  start(ctx) {
    ctx.round = 0;
    ctx.used = [];
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = [3, 4, 5][lv - 1];
    ctx.n = n;
    // 지난번과 다른 친구들
    let pool = ctx.BABIES.filter((b) => !ctx.used.includes(b[0]));
    if (pool.length < n) {
      ctx.used = [];
      pool = ctx.BABIES;
    }
    const babies = U.sample(pool, n);
    ctx.used.push(...babies.map((b) => b[0]));
    const goldAt = lv >= 2 && Math.random() < 0.5 ? U.rand(n) : -1;
    if (goldAt >= 0) babies[goldAt] = U.pick(ctx.SPECIAL);
    // 3단계: 단단한 알 하나 (다섯 번 톡톡 해야 깨짐) — 황금알과 겹치지 않게
    const hardAt = lv >= 3 ? U.pick(Array.from({ length: n }, (_, i) => i).filter((i) => i !== goldAt)) : -1;
    const skins = U.shuffle([...ctx.SKINS]);
    ctx.row.innerHTML = "";
    let left = n,
      busy = false;
    // 2·3단계: 움직이는(깨어난) 알 하나만 깰 수 있음
    const order = lv >= 2;
    let awake = -1;
    const AWK_TXT = "움직이는 알을 톡톡!"; // 새 문장 new-voice/egg.txt — 녹음 전에는 "어? 움직여요!"
    const awkSay = KP.voice._natUrls && KP.voice._natUrls(AWK_TXT) ? AWK_TXT : "어? 움직여요!";
    if (order && hardAt < 0) ctx.say("달걀을 톡톡톡! 세 번 두드려 봐요. " + AWK_TXT + " 🥚", "달걀을 톡톡톡! 세 번 두드려 봐요. " + awkSay);
    else if (hardAt < 0) ctx.say("달걀을 톡톡톡! 세 번 두드려 봐요. 누가 나올까? 🥚");
    else {
      // 단단한 알(다섯 번)이 있는 판: 횟수 안내를 맞춤. "단단한 알은 다섯 번!" 자연 음성은 new-voice/egg.txt —
      // 녹음 전에는 그 문장만 말하지 않음(화면 글자로만), 톡톡할 때 "조금 더!"·"딱 한 번만 더!"로 이어서 안내
      const HARD_TXT = "단단한 알은 다섯 번!";
      const nat = KP.voice._natUrls && KP.voice._natUrls(HARD_TXT);
      ctx.say("달걀을 톡톡톡! " + AWK_TXT + " " + HARD_TXT + " 🥚", "달걀을 톡톡톡! 세 번 두드려 봐요. " + awkSay + (nat ? " " + HARD_TXT : ""));
    }
    // 껍데기 모자를 쓸 친구 하나
    const hatAt = (() => {
      const c = babies.map((b, i) => i).filter((i) => ctx.HATS.includes(babies[i][3]));
      return c.length ? U.pick(c) : -1;
    })();
    ctx.items = [];
    const eggs = babies.map((bb, i) => {
      const gold = i === goldAt,
        hard = i === hardAt,
        need = hard ? 5 : 3;
      const cell = U.el("div", "eg-cell"),
        box = U.el("div", "eg-in item", '<div class="eg-sh"></div>' + (gold ? '<div class="eg-glow"></div>' : "") + '<img class="eg-nest" src="assets/egg/nest.webp" alt="">');
      box.style.setProperty("--i", i);
      const egg = U.el("div", "eg-egg eg-wobble" + (gold ? " eg-gold" : "") + (hard ? " eg-hard" : ""));
      egg.style.animationDelay = -i * 0.7 + "s";
      egg.style.setProperty("--sd", i < n / 2 ? -1 : 1);
      egg.dataset.k = 0;
      box.dataset.tap = "1";
      egg.innerHTML =
        '<img class="eg-sb" src="assets/egg/shell-back.webp" alt=""><div class="eg-baby">' + ctx.pic(bb[3]) + (i === hatAt ? '<canvas class="eg-hat"></canvas>' : "") + "</div>" +
        '<canvas class="eg-sf"></canvas><canvas class="eg-whole"></canvas><div class="eg-peek"><i></i><i></i></div><canvas class="eg-st"></canvas>';
      box.appendChild(egg);
      box.insertAdjacentHTML("beforeend", '<img class="eg-nestF" src="assets/egg/nest-front.webp" alt="">');
      cell.appendChild(box);
      ctx.row.appendChild(cell);
      const o = { cell, egg, skin: gold ? ctx.GOLD : hard ? ctx.HARD : skins[i % skins.length], p: 0, whole: U.$(".eg-whole", egg), sf: U.$(".eg-sf", egg), st: U.$(".eg-st", egg), hat: U.$(".eg-hat", egg) };
      ctx.items.push(o);
      // 껍데기 부스러기
      const chips = (m) => {
        for (let s = 0; s < m; s++) {
          const sh = U.el("div", "eg-shell");
          sh.style.cssText = `background:${s % 3 ? o.skin[0] : "#fff4e2"};left:${U.randf(35, 65)}%;top:${U.randf(36, 50)}%;--s:${(ctx.es * U.randf(0.07, 0.13)).toFixed(0)}px;--dx:${(U.randf(0.2, 0.75) * (s % 2 ? 1 : -1) * ctx.es).toFixed(0)}px;--dy:${(-U.randf(0.1, 0.5) * ctx.es).toFixed(0)}px;--r:${U.rand(400)}deg`;
          box.appendChild(sh);
          ctx.after(750, () => sh.remove());
        }
      };
      let k = 0,
        open = false;
      ctx.fast(box, () => {
        if (open) {
          // 태어난 아기를 만지면 폴짝
          if (busy || egg.classList.contains("wave") || !o.born) return;
          egg.classList.add("wave");
          ctx.after(1500, () => egg.classList.remove("wave"));
          A.note(U.pick(["E5", "G5", "C6"]), { inst: "marimba", dur: 0.2, vol: 0.22 });
          return;
        }
        if (busy) return;
        if (order && i !== awake) {
          // 방금 깬 알 뒤 다음 알이 깨어나기 전(0.9초): 틀림 아님 — 톡 흔들기만 (예전엔 서둘러 누르면 '쿨쿨' 가벼운 틀림)
          if (awake === -2) return U.replay(egg, "eg-tok");
          // 자는 알: 쿨쿨 (가벼운 틀림) — 깨어난 알을 한 번 더 꿈틀
          egg.classList.remove("eg-wobble");
          U.replay(egg, "eg-tok");
          U.$$(".eg-zz", box).forEach((z) => z.remove());
          const z = U.el("div", "eg-zz", "<b>z</b><b>z</b><b>z</b>");
          box.appendChild(z);
          ctx.after(1400, () => z.remove());
          A.note("C4", { inst: "soft", dur: 0.2, vol: 0.12 });
          ctx.miss(null, "쿨쿨 잠을 자요", { soft: true });
          if (eggs[awake]) U.replay(eggs[awake], "eg-tok");
          return;
        }
        k++;
        egg.classList.remove("eg-wobble");
        U.replay(egg, "eg-tok");
        U.$$(".eg-tap", box).forEach((t) => t.remove());
        const t = U.el("div", "eg-tap", k >= need ? "쩍!" : k % 2 ? "톡!" : "톡톡!");
        box.appendChild(t);
        ctx.after(620, () => t.remove());
        if (k < need) {
          // 금: 톡 할 때마다 번지고, 마지막 하나 남으면 틈으로 눈이 빼꼼
          egg.dataset.k = k;
          o.p = k / (need - 1);
          ctx.crack(o.whole, o.p);
          chips(k + 1);
          if (k === need - 1) egg.classList.add("pk");
          ctx.after(60, () => o.p && ctx.shells(o)); // 깨질 때 쓸 껍데기를 미리
          A.note(hard ? ["C5", "D5", "E5", "G5"][k - 1] : k === 1 ? "E5" : "G5", { inst: "marimba", dur: 0.2, vol: 0.3 });
          A.noise({ dur: 0.05, vol: 0.14, hp: 2500 });
          // 단단한 알: 세 번째에 안 깨지는 까닭을 말로 ("조금 더!") → 네 번째 "딱 한 번만 더!"
          if (hard && k === 3) KP.voice.say("조금 더!");
          else if (hard && k === need - 1) KP.voice.say("딱 한 번만 더!");
          else if (hard) {
            /* 1·2번째는 소리만 */
          } else if (k === need - 1) KP.voice.say(U.pick(["금이 갔어요!", "한 번 더!", "어? 움직여요!"]));
          hint();
          return;
        }
        // 쩍! 깨지기
        open = o.open = true;
        ctx.shells(o);
        egg.classList.add("open");
        egg.classList.remove("eg-awake", "eg-tok", "pk"); // 깨진 알은 그만 꿈틀 (마지막 알은 wake 가 안 불려 축하 동안 계속 흔들렸음)
        cell.style.zIndex = +cell.style.zIndex + 20; // 나온 아기가 뒤 알에 가리지 않게
        if (order) awake = -2; // 다음 알이 깨어날 때까지
        A.noise({ dur: 0.18, vol: 0.2, hp: 1500 });
        A.sfx("pop");
        ctx.after(250, () => A.sfx(gold ? "sticker" : "levelup"));
        chips(9);
        if (o.hat)
          ctx.after(1000, () => {
            // 날아갔던 껍데기가 머리 위로 톡 — 모자가 됨
            o.hat.parentNode.classList.add("hat");
            ctx.after(430, () => A.sfx("boing"));
          });
        const bub = U.el("div", "eg-say", bb[2] + "!");
        ctx.after(600, () => {
          o.born = true;
          box.appendChild(bub);
          // 화면 옆으로 넘치지 않게
          const half = bub.offsetWidth / 2 + 6,
            W = ctx.stage.clientWidth;
          bub.style.setProperty("--nx", Math.max(0, half - o.x) - Math.max(0, o.x + half - W) + "px");
          // 아기 머리 위(껍데기 모자를 쓰면 더 위), 화면 위로도 넘치지 않게
          // 두세 줄이면 윗줄 둥지·아기를 가리므로 제 둥지 앞에 이름표처럼
          bub.style.bottom = ctx.rows > 1 ? ctx.es * 0.1 + "px" : Math.min(ctx.es * (o.hat ? 2.4 : 2.2), o.y - 8 - bub.offsetHeight) + "px";
          // 황금알 친구는 "…반짝반짝 아기 용!" (조사 붙은 자연 음성이 없어서 이름만)
          KP.voice.say(bb[2] + "! " + (gold ? "반짝반짝 " + bb[1] + "!" : U.josa(bb[1], "이에요/예요")));
        });
        left--;
        ctx.score.add();
        if (order && left > 0) ctx.after(900, () => wake(i));
        if (left === 0) {
          busy = true;
          // 다 태어나면 차례로 폴짝폴짝
          eggs.forEach((e, j) => ctx.after(1500 + j * 110, () => e.classList.add("wave")));
          ctx.after(3000, async () => {
            ctx.round++;
            const big = ctx.round % 4 === 0;
            if (!order) ctx.noStar(); // 1단계: 두드리기만 하면 깨지는 판(틀릴 수 없음) → 열쇠 별 없음 (2·3단계는 '움직이는 알' 고르기)
            const ok = await ctx.win({ big, msg: big ? "아기 동물 친구 부자!" : U.pick(["모두 태어났어요!", "알이 톡톡 깨졌어요!", "우와! 모두 태어났어요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 문장)
            if (ok) this.next(ctx);
          });
        } else hint();
      });
      return egg;
    });
    ctx.size();
    /** 다음에 깨어날 알 고르기 (방금 깬 알 말고, 안 깬 것 중) */
    const wake = (justOpened) => {
      if (!ctx._active || busy) return;
      const cand = eggs.map((e, k) => k).filter((k) => !eggs[k].classList.contains("open") && k !== justOpened);
      if (!cand.length) return;
      awake = U.pick(cand);
      eggs.forEach((e, k) => {
        e.classList.toggle("eg-wobble", false);
        e.classList.toggle("eg-awake", k === awake);
      });
      A.tone(500, { to: 800, dur: 0.12, vol: 0.08, type: "triangle" });
      hint();
    };
    // 2·3단계: 정답(깨어난 알)을 가리키는 힌트 → 가리킨 판은 열쇠 별 없음(answer)
    const hint = () => {
      const e = order ? eggs[awake] : eggs.find((x) => !x.classList.contains("open"));
      ctx.hint(() => e, order ? AWK_TXT : "달걀을 톡톡톡 두드려 봐요!", order ? { answer: true } : undefined);
    };
    if (order) wake(-1);
    else hint();
  },
});
