/* 아이스크림 가게 — 손님 동물의 주문대로 아이스크림 만들기 (2026-12-25 점토 디오라마로 화면을 다시 만듦)
   1단계: "딸기 주세요!"(맛 하나, 개수는 마음대로) — 가끔 자유 주문(아무거나 → 축하는 하되 열쇠 별 없음)
   2단계: "딸기 두 개 주세요!"(맛 하나·개수) / 3단계: 맛 두 가지(각 1~2개)
   4단계: 맛 두 가지 + 콘·컵, 토핑 주문 (예전 3단계 — 3~4세에 한 번에 오르면 벅차서 나눔, 2026-11-08)
   - 화면: 손님이 계산대 뒤, 큰 콘(콘 꽂이)·컵이 가운데 앞, 맛 통 6개, 토핑 그릇, 종(드리기). 자리는 layout() 이 정함
   - 통을 누르면 덩이가 날아와 쌓임(최대 5개, 높아지면 저절로 조금 작아짐) / 덩이를 콕 누르면 그 통으로 돌아감
   - 종을 땡 → 손님이 한 입씩 먹고 웃긴 일 하나(머리에 덩이 모자 / 머리가 띵 / 볼 빵빵)
   - (2026-12-24, 실제 사용 틀림 64% 원인 고침) 담는 대로 주문 그림에 ✓ / 잘못 담은 덩이는 콕 눌러 바로 빼기 /
     두 가지 맛일 때 개수는 그 맛끼리 셈 / 빈 콘에 토핑·드리기, 같은 것을 또 드린 것은 틀림으로 세지 않음
   - 그림: assets/icecream (사자·코끼리·토끼는 assets/pizza). 덩이 여섯 색은 크림색 한 장을 물들여 구운 것
   - 📸 → 내 작품(kind "icecream") */
"use strict";
KP.game({
  id: "icecream",
  icon: "🍦",
  name: "아이스크림 가게",
  cat: "make",
  levels: 4,
  score: "🍦",
  bubble: false, // 주문은 손님 말풍선 그림으로 (누르면 다시 읽어 줌)
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("icecream", `
      .ic{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#f0bb8b;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .ic img{display:block;pointer-events:none;-webkit-user-drag:none}
      .ic-wall{position:absolute;left:0;right:0;top:0;background:url(assets/icecream/wall-l.webp) 50% 22%/cover}
      .ic.tall .ic-wall{background:url(assets/icecream/wall-p.webp) 50% 30%/cover}
      .ic-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,240,215,.16) 40%,rgba(120,60,20,.2))}
      .ic-top{position:absolute;left:0;right:0;background:url(assets/icecream/counter.webp) 0 0/100% 100%;box-shadow:inset 0 3px 0 rgba(255,246,225,.65)}
      .ic-front{position:absolute;left:0;right:0;bottom:0;background:url(assets/icecream/front.webp) 0 0/100% auto #c9793f}
      /* 손님: 계산대 끝선에서 잘리는 칸 안에서 쏙 올라옴 */
      .ic-cust{position:absolute;-webkit-clip-path:inset(-60% -40% 0);clip-path:inset(-60% -40% 0);pointer-events:none}
      .ic-cs{transition:opacity .3s}
      .ic-cs.off{opacity:0}
      .ic-animal{position:absolute;bottom:0;left:50%;transition:transform .5s cubic-bezier(.25,1.45,.5,1)}
      .ic-animal.away{transform:translateY(106%);transition:transform .32s ease-in}
      .ic-body{position:absolute;inset:0;transform-origin:50% 100%;animation:icBreath 3.4s ease-in-out infinite}
      @keyframes icBreath{50%{transform:scale(.993,1.018)}}
      .ic-body img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .ic-body img.on{opacity:1}
      .ic-body svg{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .ic-body.blink svg{opacity:1}
      .ic-body.bite{animation:icBite .3s ease-in-out}
      @keyframes icBite{40%{transform:scale(1.07,.92)}}
      .ic-body.cold{animation:icCold .09s linear infinite}
      @keyframes icCold{0%{transform:translateX(-1.6%)}50%{transform:translateX(1.6%)}}
      .ic-body.puff{animation:none;transition:transform .7s cubic-bezier(.3,1.3,.5,1);transform:scale(1.2,1.03)}
      .ic-body.laugh{animation:icLaugh .34s ease-in-out infinite}
      @keyframes icLaugh{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg) scale(1.02,.98)}}
      /* 주문 카드: 크림색 점토 말풍선. 글 못 읽는 아이가 그림만 보고 맞히게 개수만큼, 크게 */
      .ic-bub{position:absolute;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;background:#fffaf0;border-radius:26px;padding:8px 10px;
        box-shadow:0 6px 0 #e7cfa8,0 12px 14px rgba(80,40,10,.24),inset 0 3px 0 #fff;color:#5b3a24;font-size:var(--fs);line-height:1.2;text-align:center;cursor:pointer}
      .ic-bub.pop{animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
      .ic-bub::after{content:"";position:absolute;left:-15px;top:62%;border:10px solid transparent;border-right:16px solid #fffaf0;border-left:0}
      .ic-ord,.ic-ord .fl{display:flex;align-items:center;justify-content:center;gap:8px}
      .ic-ord .col{display:flex;flex-direction:column;gap:8px}
      .ic-ord .fl{justify-content:flex-start}
      .ic-ord .ex{border-left:3px dashed #e3c699;padding-left:8px}
      .ic-ord .pc{position:relative;display:flex;align-items:center;justify-content:center;width:var(--ic);height:var(--ic);border-radius:18px;background:#f6e8cd;transition:background .2s}
      .ic-ord .pc img{width:92%;height:92%;object-fit:contain}
      .ic-ord .pc.ok{background:#bfe8a6}
      .ic-ord .pc.ok::after{content:"✓";position:absolute;right:-6px;bottom:-5px;width:var(--tk);height:var(--tk);border-radius:50%;background:#2f9e4f;color:#fff;font-size:calc(var(--tk) * .7);line-height:var(--tk);text-align:center;box-shadow:0 2px 0 #1d7f45;animation:popIn .3s}
      .ic-ord .pc.ask{animation:icAsk .6s ease-in-out 3}
      @keyframes icAsk{50%{transform:scale(1.18)}}
      .ic-bub > span{word-break:keep-all;text-wrap:balance}
      .ic-bub.mini > span{position:absolute;opacity:0}
      .ic-free{position:relative;font-size:calc(var(--ic) * .37);width:1.4em;height:2.7em}
      .ic-free .ice{position:absolute;left:.2em;bottom:0}
      .ic-free .hrt{position:absolute;right:-.72em;top:.6em;width:.8em}
      /* 아이스크림: 1em = 덩이 그림 한 칸. 밑(0,0) = 바닥 가운데 */
      .ice{position:relative;width:1em;height:0}
      .ice img{position:absolute;width:100%;height:100%;left:0;top:0}
      .ice > *{position:absolute}
      .ic-cone{position:absolute;z-index:4;width:0;height:0;transition:transform .55s cubic-bezier(.45,-.1,.4,1),opacity .15s}
      .ic-stack{position:absolute;left:-.5em;bottom:0;transform-origin:50% 100%;transition:transform .3s cubic-bezier(.3,1.3,.5,1)}
      .ic-cone .sc{cursor:pointer;-webkit-tap-highlight-color:transparent}
      .ic-cone .sc.bad{animation:icBad .5s ease-in-out 4}
      @keyframes icBad{25%{transform:translateX(-.06em)}75%{transform:translateX(.06em)}}
      .ic-cone .new{animation:popIn .3s cubic-bezier(.2,1.5,.4,1)}
      .ic-hold{position:absolute;width:0;height:0;transition:transform .3s cubic-bezier(.3,1.3,.5,1);pointer-events:none}
      .ic-hold img{position:absolute;left:-.46em;bottom:0;width:.92em}
      .ic-hold.b{z-index:3}.ic-hold.f{z-index:5}
      .ic-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(74,36,10,.42),rgba(74,36,10,.2) 60%,transparent)}
      .ic-hold .ic-sh{left:-.5em;width:1.16em;height:.26em;bottom:-.08em}
      /* 만질 물건 */
      .ic-b{position:absolute;z-index:2;background:none;padding:0;border:0;color:#5b3a24;font-size:var(--fs);line-height:1;-webkit-tap-highlight-color:transparent;transition:transform .09s}
      /* 보이는 것보다 넉넉하게 눌림 (작은 폰) */
      .ic-b::after{content:"";position:absolute;inset:-4px}
      .ic.tall .ic-b.lab:not(.serve)::after{inset:-4px -14px}
      .ic-b:active{transform:scale(.92)}
      .ic-b > img{position:absolute;left:50%;top:0;height:100%;width:100%;object-fit:contain;object-position:50% 100%;transform:translateX(-50%)}
      .ic-b > .ic-sh{left:8%;right:0;bottom:-3%;height:20%}
      .ic-b > span{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);background:#fff7e3;border-radius:12px;padding:4px 9px 3px;box-shadow:0 2px 0 rgba(90,45,10,.28);white-space:nowrap}
      .ic-b.lab > img{height:80%}
      .ic-b.lab > .ic-sh{bottom:14%}
      .ic-b.lab > span{bottom:0}
      .ic-b.sel::before{content:"";position:absolute;inset:-2px 0 8%;border-radius:22px;background:rgba(255,248,214,.92);box-shadow:0 0 0 4px #ffcb2e,0 5px 0 4px #d99b00}
      .ic-b.ui{border-radius:20px;background:#fff7e3;box-shadow:0 5px 0 #dcbd8d,0 8px 10px rgba(80,40,10,.2)}
      .ic-b.ui .eui{position:absolute;left:50%;top:9%;height:52%;width:60%;transform:translateX(-50%);object-position:50% 50%}
      .ic-b.ui > span{background:none;box-shadow:none;bottom:7%;padding:0}
      .ic-b.call{animation:icAsk .6s ease-in-out 3;z-index:6}
      .ic-b.serve > span{background:#2f9e4f;color:#fff;box-shadow:0 3px 0 #1d7f45;font-size:1.12em}
      .ic-b.serve.ready > img{animation:icRing .8s ease-in-out infinite}
      @keyframes icRing{0%,100%{transform:translateX(-50%) rotate(0)}15%,45%{transform:translateX(-50%) rotate(-7deg)}30%,60%{transform:translateX(-50%) rotate(7deg)}75%{transform:translateX(-50%)}}
      .ic-b.serve.ready::before{content:"";position:absolute;inset:-6%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,236,120,.95),rgba(255,214,60,.5) 60%,transparent)}
      /* 오른쪽 나무 선반(가로 화면) */
      .ic-shelf{position:absolute;z-index:1;border-radius:26px;background:linear-gradient(90deg,#c98748,#dba063 12%,#d99c5e 88%,#b87338);box-shadow:0 6px 0 #9a5c2a,0 12px 14px rgba(80,40,10,.25),inset 0 3px 0 rgba(255,235,200,.55)}
      .ic-shelf i{position:absolute;left:10px;right:10px;border-radius:16px;background:linear-gradient(#a9652f,#c07d42 30%,#cf9052);box-shadow:inset 0 6px 8px rgba(70,30,5,.35),0 4px 0 #ecc088}
      .ic.tall .ic-shelf{display:none}
      .ic-fx{position:absolute;z-index:7;pointer-events:none;will-change:transform}
      .ic-photo{border:8px solid #fff;box-sizing:border-box}
    `);

    /* 맛: 이름, 덩이 색 (바닐라는 흰 크림, 바나나는 샛노랑 — 둘이 헷갈리지 않게) */
    const FLAVORS = [
      ["딸기", [250, 146, 172]], ["초코", [140, 82, 50]], ["바닐라", [255, 247, 226]],
      ["민트", [128, 226, 190]], ["포도", [172, 130, 232]], ["바나나", [255, 214, 40]],
    ];
    /* 손님: d 그림 폴더, k 키 비율, a 가로/세로, mouth 벌린 입, top 정수리(덩이 모자 자리), lid 눈꺼풀 색, eyes [x,y,반지름] — 모두 그림 안 비율 */
    const WHO = {
      곰: { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], top: [0.5, 0.1], lid: "#b3734f", eyes: [[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]] },
      강아지: { f: "icecream/dog", k: 0.85, a: 480 / 401, mouth: [0.52, 0.53], top: [0.5, 0.05], lid: "#f0ab5e", eyes: [[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]] },
      사자: { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], top: [0.52, 0.1], lid: "#f0b843", eyes: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]] },
      코끼리: { f: "pizza/elephant", k: 0.85, a: 480 / 372, mouth: [0.55, 0.57], top: [0.5, 0.07], lid: "#84b0c5", eyes: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]] },
      토끼: { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], top: [0.53, 0.3], lid: "#f5d2ae", eyes: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]] },
    };
    const POSES = ["wait", "open", "chew", "wow", "yum", "full"];

    /* ---------- 그림 준비 ---------- */
    // 맛별 덩이(sc0~5)·통(tub0~5)·토핑 그릇·앞면은 미리 구운 그림 (굽기 tools/out/newgames4/rev-A/bake-ice.js·.py)
    // — 예전에는 열 때마다 코드로 물들여서 느린 기기에서 1초쯤 멈췄음
    const D = "assets/icecream/", PIC = {};
    for (const n of ["cone", "cup", "cherry", "sprinkles", "chips", "bell", "heart", "sc0", "sc1", "sc2", "sc3", "sc4", "sc5", "tub0", "tub1", "tub2", "tub3", "tub4", "tub5"]) PIC[n] = D + n + ".webp";
    Object.assign(PIC, { cupF: D + "cup-f.webp", bowl: "assets/pizza/bowl.webp", bowlF: D + "bowl-f.webp", bSprinkle: D + "b-sprinkle.webp", bChip: D + "b-chip.webp", bCherry: D + "b-cherry.webp" });
    const RAW = {}; // 사진 찍을 때 쓰는 그림 (찍을 때 불러옴)
    const mk = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
    const load = (src) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => {
          const c = mk(400, 400), x = c.getContext("2d"); // 그림이 없어도 놀이는 멈추지 않게
          x.fillStyle = "#e6d5b8";
          x.arc(200, 200, 180, 0, 7);
          x.fill();
          res(c);
        };
        im.src = src;
      });
    // 그림을 미리 풀어 둠 (화면 밖에서 풀어 여는 순간 멈칫하지 않음). 하나가 안 와도 놀이는 시작
    const ready = Promise.race([
      Promise.all(Object.values(PIC).map((s) => Object.assign(new Image(), { src: s }).decode().catch(() => 0))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);

    /* ---------- 아이스크림 모양 (단위: 덩이 그림 한 칸 = 1, 밑에서 위로) ---------- */
    const STEP = 0.46; // 덩이 하나가 더 높아지는 만큼
    const CONT = { cone: { s: 1.16, b: 0.06, y0: 0.83 }, cup: { s: 1.14, b: -0.085, y0: 0.53 } }; // s 그릇 칸, b 그릇 밑, y0 첫 덩이 칸의 밑
    const iceTop = (s) => CONT[s.cont].y0 + (s.scoops.length ? 0.9 + (s.scoops.length - 1) * STEP + (s.cherry ? 0.32 : 0) : 0.35);
    const box = (cls, src, l, b, w, h, more = "") => '<div class="' + cls + '" ' + more + ' style="left:' + l + "em;bottom:" + b + "em;width:" + w + "em;height:" + (h || w) + 'em"><img src="' + src + '" alt="" draggable="false">';
    function iceHTML(s, fresh) {
      const C = CONT[s.cont], l = 0.5 - C.s / 2;
      let h = box("ct", PIC[s.cont], l, C.b, C.s) + "</div>";
      s.scoops.forEach((f, i) => {
        h += box("sc", PIC["sc" + f], 0, C.y0 + i * STEP, 1, 1, 'data-i="' + i + '"');
        for (const t of ["sprinkle", "chip"])
          if (s[t]) h += '<img class="' + (fresh === t ? "new" : "") + '" src="' + PIC[t === "chip" ? "chips" : "sprinkles"] + '" alt="" style="left:.2em;top:' + (t === "chip" ? 0.2 : 0.17) + 'em;width:.6em;height:.5em">';
        h += "</div>";
      });
      if (s.cont === "cup") h += box("ctf", PIC.cupF, l, C.b, C.s, 0, "") .replace('class="ctf"', 'class="ctf" data-f="1"').replace('style="', 'style="pointer-events:none;') + "</div>";
      if (s.cherry && s.scoops.length) h += box("chr" + (fresh === "cherry" ? " new" : ""), PIC.cherry, 0.3, C.y0 + (s.scoops.length - 1) * STEP + 0.85, 0.4).replace('style="', 'style="pointer-events:none;') + "</div>";
      return '<div class="ice">' + h + "</div>";
    }
    /** 사진용: 같은 모양을 캔버스에 (x,y = 밑 가운데, S = 덩이 한 칸) */
    function paintIce(g, s, X, Y, S) {
      const C = CONT[s.cont];
      const put = (im, l, b, w, h = w) => g.drawImage(im, X + (l - 0.5) * S, Y - (b + h) * S, w * S, h * S);
      const cont = (im) => put(im, 0.5 - C.s / 2, C.b, C.s);
      if (s.cont === "cone") g.drawImage(RAW.bowl, X - 0.46 * S, Y - 0.76 * S, 0.92 * S, 0.76 * S);
      cont(RAW[s.cont]);
      s.scoops.forEach((f, i) => {
        const b = C.y0 + i * STEP;
        put(RAW["sc" + f], 0, b, 1);
        if (s.sprinkle) put(RAW.sprinkles, 0.2, b + 0.33, 0.6, 0.5);
        if (s.chip) put(RAW.chips, 0.2, b + 0.3, 0.6, 0.5);
      });
      if (s.cont === "cup") cont(RAW.cupF);
      else g.drawImage(RAW.bowlF, X - 0.46 * S, Y - 0.76 * S, 0.92 * S, 0.76 * S);
      if (s.cherry && s.scoops.length) put(RAW.cherry, 0.3, C.y0 + (s.scoops.length - 1) * STEP + 0.85, 0.4);
    }

    /* ---------- 화면 ---------- */
    const shop = U.el("div", "ic");
    const wall = U.el("div", "ic-wall"), top = U.el("div", "ic-top"), front = U.el("div", "ic-front");
    const cust = U.el("div", "ic-cust");
    const animal = U.el("div", "ic-animal away");
    const custSh = U.el("div", "ic-sh ic-cs off");
    const body = U.el("div", "ic-body");
    animal.appendChild(body);
    cust.appendChild(animal);
    const bub = U.el("div", "ic-bub");
    const holdB = U.el("div", "ic-hold b"), holdF = U.el("div", "ic-hold f");
    const cone = U.el("div", "ic-cone");
    const stack = U.el("div", "ic-stack");
    cone.appendChild(stack);
    const shelf = U.el("div", "ic-shelf", "<i></i><i></i><i></i>");
    const rowFl = U.el("div", "ic-fl");
    shop.append(wall, top, front, custSh, cust, shelf, rowFl, bub, holdB, cone, holdF);
    bub.style.display = "none";
    ctx.body.appendChild(shop);

    let st = { cont: "cone", scoops: [], sprinkle: false, cherry: false, chip: false };
    let order = null,
      who = null,
      takes = 0, // 이번 손님에게 뺀 스쿱 수 (아무 맛이나 담았다 뺐다 하며 ✓ 를 찾으면 열쇠 별 없음)
      lastBad = "", // 마지막으로 틀리게 드린 모양 (그대로 또 드리면 다시 세지 않음)
      busy = false,
      unsavedPic = false;
    const V = { S: 100, H: 300 }; // S 덩이 한 칸(px), H 아이스크림이 쓸 수 있는 높이
    /** 높이 쌓이면 조금 작게 */
    function fit() {
      const k = Math.min(1, V.H / (iceTop(st) * V.S)), t = "scale(" + k.toFixed(3) + ")";
      stack.style.transform = holdB.style.transform = holdF.style.transform = t;
      V.k = k;
    }
    function draw(fresh) {
      stack.innerHTML = iceHTML(st, fresh);
      const sh = '<div class="ic-sh"></div>';
      holdB.innerHTML = sh + (st.cont === "cone" ? '<img src="' + PIC.bowl + '" alt="">' : "");
      holdF.innerHTML = st.cont === "cone" ? '<img src="' + PIC.bowlF + '" alt="">' : "";
      fit();
      unsavedPic = true;
    }
    const scEl = (i) => cone.querySelector('.sc[data-i="' + i + '"]');
    /** 덩이가 통에서 콘 위로 포물선 → 철퍼덕 통통 */
    function dropIn(i, from) {
      const el = scEl(i);
      if (!el || !el.animate) return;
      el.style.pointerEvents = "none"; // 날아오는 동안에는 눌리지 않음
      ctx.after(520, () => (el.style.pointerEvents = ""));
      const a = from.getBoundingClientRect(), b = el.getBoundingClientRect(), k = V.k || 1;
      const dx = (a.left + a.width / 2 - b.left - b.width / 2) / k, dy = (a.top + a.height * 0.35 - b.top - b.height / 2) / k;
      const up = Math.min(dy, 0) - V.S * 0.55;
      el.style.transformOrigin = "50% 90%";
      el.animate(
        [
          { transform: `translate(${dx}px,${dy}px) scale(.75)`, easing: "cubic-bezier(.2,.6,.5,1)" },
          { transform: `translate(${dx * 0.45}px,${up}px) scale(1.04)`, offset: 0.32, easing: "cubic-bezier(.5,0,.9,.6)" },
          { transform: "translate(0,0) scale(1)", offset: 0.55 },
          { transform: "scale(1.14,.8)", offset: 0.66 },
          { transform: "scale(.95,1.07)", offset: 0.8 },
          { transform: "scale(1.03,.97)", offset: 0.9 },
          { transform: "none" },
        ],
        { duration: 520 }
      );
    }
    /** 잠깐 날아가는 조각 (끝나면 지움) */
    function fly(src, size, frames, opt) {
      const im = U.el("img", "ic-fx");
      im.src = src;
      im.alt = "";
      Object.assign(im.style, { left: -size / 2 + "px", top: -size / 2 + "px", width: size + "px", height: size + "px" });
      shop.appendChild(im);
      const done = () => im.remove();
      if (im.animate) im.animate(frames, Object.assign({ duration: 500, fill: "forwards" }, opt)).onfinish = opt && opt.keep ? null : done;
      else done();
      return im;
    }
    const at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    const spot = (el, fx = 0.5, fy = 0.5) => {
      const r = el.getBoundingClientRect(), o = shop.getBoundingClientRect();
      return [r.left - o.left + r.width * fx, r.top - o.top + r.height * fy];
    };

    /* ---------- 자리 잡기 ---------- */
    const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    let grid = [1, 1, 0]; // 주문 그림: 줄 수, 칸 수, 콘·토핑 칸이 따로 있나 (그림 크기를 정함)
    function layout() {
      const W = shop.clientWidth, H = shop.clientHeight;
      if (!W || !H) return;
      const tall = W / H < 1.05, gap = U.clamp(Math.min(W, H) * 0.014, 5, 12);
      shop.classList.toggle("tall", tall);
      const edge = Math.round(H * (tall ? (H < 620 ? 0.25 : 0.26) : H < 380 ? 0.46 : 0.42)), fr = Math.round(H * (tall ? 0.028 : 0.055));
      place(wall, 0, 0, W, edge);
      wall.style.width = "";
      place(top, 0, edge, W, H - edge - fr);
      top.style.width = "";
      Object.assign(front.style, { height: fr + 1 + "px" });
      shop.style.setProperty("--fs", U.clamp(Math.min(W, H * 1.4) * 0.024, 12, 21) + "px");
      let cx, base, cw;
      if (tall) {
        // 위: 손님 + 주문 / 가운데: 콘(양옆에 그릇) / 아래: 맛 통 3칸 2줄 / 맨 아래: 빼기·사진·종
        const wide = W >= 700, cuW = W * (wide ? 0.45 : 0.41); // wide = 태블릿 세로: 통 6개를 한 줄로 → 콘이 커짐
        V.ch = Math.min(edge * 0.92, cuW / 1.05);
        place(cust, 0, 0, cuW, edge);
        place(bub, cuW + 8, 8, W - cuW - 16, edge - 22);
        const side = U.clamp(W * 0.215, 74, 170), y0 = edge + gap * 1.6;
        const acH = U.clamp(H * 0.112, 58, 116), n = wide ? 6 : 3, rows = 6 / n, tubH = Math.min(H * (H < 620 ? 0.126 : 0.145), ((W - gap) / n - gap) * 0.95);
        const yAc = H - fr - acH + 2, yTub = yAc - tubH * rows - gap * (rows + 0.6), mid = yTub - gap - y0;
        flBtns.forEach((b, i) => place(b, gap + (i % n) * ((W - gap) / n), yTub + Math.floor(i / n) * (tubH + gap), (W - gap) / n - gap, tubH));
        const h2 = Math.min((mid - gap) / 2, side * 1.25), h3 = Math.min((mid - gap * 2) / 3, side * 1.1);
        ctBtns.forEach((b, i) => place(b, gap, y0 + i * (h2 + gap), side, h2));
        tpBtns.forEach((b, i) => place(b, W - side - gap, y0 + i * (h3 + gap), side, h3));
        const u = Math.min(W * 0.24, 150);
        place(bUndo, gap, yAc, u, acH - 8);
        place(bPic, gap * 2 + u, yAc, u, acH - 8);
        place(bServe, gap * 3 + u * 2, yAc - 10, W - u * 2 - gap * 4, acH + 6);
        cx = W / 2;
        base = yTub - gap * 0.4;
        cw = W - side * 2 - gap * 4;
        V.H = base - edge + H * 0.035;
      } else {
        // 왼쪽: 손님 + 주문, 그 앞에 맛 통 / 가운데: 큰 콘 / 오른쪽: 나무 선반
        const L = W * 0.485, R = W * 0.25, x0 = gap * 1.2;
        const cuW = Math.min(L * 0.45, edge * 1.08);
        V.ch = Math.min(edge * 0.93, cuW / 1.02);
        place(cust, 0, 0, cuW, edge);
        place(bub, cuW + 14, gap, L - cuW - 14, edge - gap - (H < 380 ? 9 : 16));
        const y0 = edge + gap, th = (H - fr * 0.5 - y0 - gap) / 2, tw = (L - x0) / 3;
        flBtns.forEach((b, i) => place(b, x0 + (i % 3) * tw, y0 + Math.floor(i / 3) * (th + gap), tw - gap * 0.6, th));
        const sx = W - R - gap, sy = gap, sh = H - gap * 2 - 6, rh = (sh - gap * 5) / 4;
        place(shelf, sx, sy, R, rh * 3 + gap * 3.6);
        U.$$("i", shelf).forEach((e, i) => Object.assign(e.style, { top: gap * 0.9 + i * (rh + gap * 0.9) + "px", height: rh - 2 + "px" }));
        const cell = (b, c, r, n = 2) => place(b, sx + 14 + c * ((R - 24) / n), sy + gap * 1.2 + r * (rh + gap * 0.9), (R - 24) / n - 8, rh - gap * 0.9);
        ctBtns.forEach((b, i) => cell(b, i, 0));
        cell(tpBtns[0], 0, 1);
        cell(tpBtns[1], 1, 1);
        cell(tpBtns[2], 0, 2);
        cell(bUndo, 1, 2);
        const by = H - gap - rh - 2;
        place(bPic, sx, by + 2, R * 0.33, rh * 0.95);
        place(bServe, sx + R * 0.36, by, R * 0.64, rh);
        cw = sx - L - gap * 2;
        cx = L + gap + cw / 2;
        base = H - fr * 1.1;
        V.H = base - H * 0.03;
      }
      V.S = Math.min(cw / 1.12, V.H / 2.05);
      for (const e of [cone, holdB, holdF]) Object.assign(e.style, { left: cx + "px", top: base + "px", fontSize: V.S + "px" });
      if (who) seat();
      const bh = parseFloat(bub.style.height), bw = parseFloat(bub.style.width) - 24, mini = bh < 165;
      bub.classList.toggle("mini", mini); // 폰 가로: 글은 빼고 그림을 크게 (말로 들려줌)
      const [r, c, x] = grid, fs = parseFloat(shop.style.getPropertyValue("--fs"));
      const ic = Math.floor(U.clamp(Math.min((bw - (c - 1) * 8 - x * 11) / c, (bh - 20 - (mini ? 0 : fs * 2.4 + 9) - (r - 1) * 8) / r), 34, 150));
      shop.style.setProperty("--ic", ic + "px");
      shop.style.setProperty("--tk", U.clamp(ic * 0.36, 18, 32) + "px");
      fit();
    }
    function seat() {
      const w = WHO[who[0]], h = V.ch * w.k;
      Object.assign(animal.style, { height: h + "px", width: h * w.a + "px", marginLeft: (-h * w.a) / 2 + "px" });
      const cw = parseFloat(cust.style.width), e = parseFloat(cust.style.height);
      place(custSh, cw / 2 - h * w.a * 0.42, e - h * 0.045, h * w.a * 0.92, h * 0.11);
    }
    if (window.ResizeObserver) new ResizeObserver(layout).observe(shop);
    else window.addEventListener("resize", layout);

    /* ---------- 손님 표정 ---------- */
    let picsOf = {};
    function getPics(name) {
      return (picsOf[name] = picsOf[name] || POSES.map((p) => {
        const im = U.el("img");
        im.src = "assets/" + WHO[name].f + "-" + p + ".webp";
        im.alt = "";
        im.dataset.p = p;
        return im;
      }));
    }
    function pose(p) {
      U.$$("img", body).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      body.classList.remove("blink");
      V.pose = p;
    }
    function setBody(name) {
      const w = WHO[name], vh = 100 / w.a;
      body.innerHTML = "";
      body.className = "ic-body";
      body.append(...getPics(name));
      body.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 100 ' + vh + '">' + w.eyes.map(([x, y, r]) => {
        const X = x * 100, Y = y * vh, q = r * 100;
        return '<ellipse cx="' + X + '" cy="' + Y + '" rx="' + q * 1.12 + '" ry="' + q * 1.2 + '" fill="' + w.lid + '"/><path d="M' + (X - q * 0.9) + " " + (Y + q * 0.1) + " Q" + X + " " + (Y + q * 1.1) + " " + (X + q * 0.9) + " " + (Y + q * 0.1) + '" fill="none" stroke="#4a2c20" stroke-width="' + q * 0.24 + '" stroke-linecap="round"/>';
      }).join("") + "</svg>");
      pose("wait");
    }
    function blink() {
      ctx.after(U.randf(2800, 5600), () => {
        if (V.pose === "wait") body.classList.add("blink");
        ctx.after(140, () => body.classList.remove("blink"));
        blink();
      });
    }

    /** 아직 할 수 없는 것을 눌러 봄(빈 콘에 토핑·드리기, 가득 참, 같은 것 또 드리기) → 알려만 주고 틀림으로 세지 않음 */
    function nudge(el, msg) {
      U.replay(el, "wrong");
      A.sfx("bad");
      KP.voice.say(msg);
    }
    function call(el) {
      if (!el) return;
      el.classList.remove("call");
      void el.offsetWidth;
      el.classList.add("call");
      ctx.after(2000, () => el.classList.remove("call"));
    }

    const pic = (src) => '<div class="ic-sh"></div><img src="' + src + '" alt="" draggable="false">';
    const btn = (name, cls) => {
      const b = U.btn("<span>" + name + "</span>", "ic-b " + cls);
      shop.appendChild(b);
      return b;
    };
    const flBtns = FLAVORS.map(([name], i) => {
      const b = btn(name, "");
      rowFl.appendChild(b);
      ctx.fast(b, () => {
        if (busy) return;
        if (st.scoops.length >= 5) {
          nudge(b, "아이스크림이 가득 찼어요!");
          return;
        }
        st.scoops.push(i);
        tookAt = performance.now(); // 손을 떼는 순간의 click 이 막 날아오르는 덩이에 닿아 도로 빠지던 것 막기 (손가락에서만 생김)
        draw();
        dropIn(st.scoops.length - 1, b);
        U.replay(b, "bump");
        A.sfx("pick");
        A.tone(500, { to: 240, dur: 0.16, vol: 0.12, when: 0.26, type: "sine" }); // 철퍼덕
        A.note(A.SCALE[st.scoops.length + 1], { inst: "marimba", dur: 0.3, vol: 0.26, when: 0.3 });
        // 그 맛이 몇 개째인지 (예전엔 전체 개수라 "바나나 하나"를 담아도 "바나나! 세 개"라고 말함)
        KP.voice.say(name + "! " + ["", "하나", "두 개", "세 개", "네 개", "다섯 개"][st.scoops.filter((f) => f === i).length]); // 주문 말("딸기 하나")과 같게
        afterChange();
      });
      return b;
    });
    const CONTS = [["cone", "콘"], ["cup", "컵"]];
    const ctBtns = CONTS.map(([id, name]) => {
      const b = btn(name, "lab");
      ctx.fast(b, () => {
        if (busy) return;
        st.cont = id;
        draw();
        markSel();
        U.replay(b, "bump");
        A.sfx("pick");
        KP.voice.say(name);
        afterChange();
      });
      return b;
    });
    const TOPS = [["sprinkle", "스프링클", "bSprinkle", "sprinkles"], ["cherry", "체리", "bCherry", "cherry"], ["chip", "초코칩", "bChip", "chips"]];
    const tpBtns = TOPS.map(([id, name]) => {
      const b = btn(name, "lab");
      ctx.fast(b, () => {
        if (busy) return;
        if (!st.scoops.length) {
          nudge(b, "먼저 아이스크림을 담아요!");
          return;
        }
        st[id] = !st[id];
        draw(st[id] ? id : "");
        markSel();
        U.replay(b, "bump");
        if (st[id]) {
          A.sfx("sparkle");
          KP.voice.say(name + "!");
          sprinkleRain(id, b);
        } else A.sfx("slide");
        afterChange();
      });
      return b;
    });
    /** 토핑이 그릇에서 콘 위로 톡톡 */
    function sprinkleRain(id, b) {
      const src = PIC[TOPS.find((t) => t[0] === id)[3]], [x, y] = spot(b, 0.5, 0.35), t = scEl(st.scoops.length - 1);
      if (!t) return;
      const [X, Y] = spot(t, 0.5, 0.3), z = V.S * 0.4;
      fly(src, z, [{ transform: at(x, y, 0.7) }, { transform: at((x + X) / 2, Math.min(y, Y) - z * 0.7, 1.1, 90), offset: 0.55 }, { transform: at(X, Y, 1, 200), opacity: 1 }, { transform: at(X, Y, 1.3, 200), opacity: 0 }], { duration: 360 });
    }
    const bUndo = btn("빼기", "ui");
    const bPic = btn("사진", "ui");
    const bServe = btn("드리기", "serve lab");
    bUndo.insertAdjacentHTML("afterbegin", KP.ui("undo", "↩️"));
    bPic.insertAdjacentHTML("afterbegin", KP.ui("camera", "📸"));
    ready.then(() => {
      flBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC["tub" + i])));
      ctBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC[CONTS[i][0]])));
      tpBtns.forEach((b, i) => b.insertAdjacentHTML("afterbegin", pic(PIC[TOPS[i][2]])));
      bServe.insertAdjacentHTML("afterbegin", pic(PIC.bell));
      layout();
    });
    function markSel() {
      ctBtns.forEach((b, i) => b.classList.toggle("sel", CONTS[i][0] === st.cont));
      tpBtns.forEach((b, i) => b.classList.toggle("sel", !!st[TOPS[i][0]]));
    }
    ctx.tap(bUndo, () => {
      if (busy) return;
      if (!st.scoops.length) {
        U.replay(bUndo, "wrong");
        A.sfx("bad");
        return;
      }
      takeOut(st.scoops.length - 1);
      U.replay(bUndo, "wig");
    });
    /** 스쿱 하나 빼기 (빼기 단추 = 맨 위, 스쿱을 콕 = 그 스쿱) → 제 통으로 돌아감 */
    function takeOut(i) {
      const el = scEl(i), f = st.scoops[i], z = V.S * (V.k || 1);
      if (el) {
        const [x, y] = spot(el), [X, Y] = spot(flBtns[f], 0.5, 0.4);
        fly(PIC["sc" + f], z, [{ transform: at(x, y) }, { transform: at((x + X) / 2, Math.min(y, Y) - z * 0.5, 0.9, -40), offset: 0.45 }, { transform: at(X, Y, 0.5, -90), opacity: 0.6 }], { duration: 380 });
      }
      st.scoops.splice(i, 1);
      takes++;
      if (!st.scoops.length) Object.assign(st, { sprinkle: false, cherry: false, chip: false });
      draw();
      // 위에 있던 덩이는 한 칸 내려앉음
      for (let j = i; j < st.scoops.length; j++) {
        const s = scEl(j);
        if (s && s.animate) s.animate([{ transform: `translateY(${-STEP}em)` }, { transform: "scale(1.08,.88)", offset: 0.7 }, { transform: "none" }], { duration: 300, easing: "ease-in" });
      }
      markSel();
      A.sfx("slide");
      afterChange();
    }
    let tookAt = 0;
    ctx.tap(cone, (e) => {
      const g = e.target.closest && e.target.closest(".sc");
      if (!g || busy) return;
      // 톡톡 두 번 누르면 내려온 옆 스쿱까지 빠지던 것 → 잠깐 쉬었다가 다음 것
      if (performance.now() - tookAt < 450) return;
      tookAt = performance.now();
      takeOut(+g.dataset.i);
    });

    /* ---------- 손님 · 주문 ---------- */
    function makeOrder() {
      const lv = ctx.level;
      if (lv === 1) {
        // 맛 하나만 (몇 개든 좋음). 세 번에 한 번쯤은 자유 주문
        ctx.freeN = (ctx.freeN || 0) + 1;
        if (ctx.freeN % 3 === 0) return { free: true };
        return { only: U.rand(FLAVORS.length) };
      }
      if (lv === 2) {
        const f = U.rand(FLAVORS.length);
        return { counts: { [f]: 1 + U.rand(3) } };
      }
      const [f1, f2] = U.sample([0, 1, 2, 3, 4, 5], 2);
      const o = { counts: { [f1]: 1 + U.rand(2), [f2]: 1 + U.rand(2) } };
      if (lv >= 4) {
        if (Math.random() < 0.5) o.cont = U.pick(["cone", "cup"]);
        if (Math.random() < 0.45) o.top = U.pick(["cherry", "sprinkle", "chip"]);
      }
      return o;
    }
    function orderText(o) {
      if (o.free) return U.pick(["아이스크림 주세요! 맛있게 만들어 주세요!", "제일 맛있는 아이스크림 주세요!", "아이스크림 하나 주세요!"]);
      if (o.only != null) return FLAVORS[o.only][0] + " 주세요!";
      const parts = Object.entries(o.counts).map(([f, n]) => FLAVORS[f][0] + " " + ["", "하나", "두 개", "세 개"][n]);
      let t = parts.join(", ");
      if (o.cont) t = (o.cont === "cup" ? "컵에 " : "콘에 ") + t;
      t += " 주세요!";
      if (o.top) t += " " + { cherry: "체리", sprinkle: "스프링클", chip: "초코칩" }[o.top] + " 주세요!"; // "체리도 올려 주세요!" 는 녹음이 없어 자연 음성 조각으로
      return t;
    }
    /** 주문 그림: 덩이를 개수만큼 하나씩 (+ 4단계 콘/컵·토핑). 자유 주문은 알록달록 콘 + 하트 */
    function orderRow(o) {
      if (o.free) return '<div class="ic-free">' + iceHTML({ cont: "cone", scoops: [0, 2, 3] }) + '<img class="hrt" src="' + PIC.heart + '" alt=""></div>';
      // 맛마다 한 줄(같은 맛은 나란히), 콘/컵·토핑은 오른쪽 칸에 따로
      const pc = (k, src) => '<span class="pc" data-k="' + k + '"><img src="' + src + '" alt="" draggable="false"></span>';
      const fl = o.only != null ? [pc("f" + o.only, PIC["sc" + o.only])] : Object.entries(o.counts).map(([f, n]) => pc("f" + f, PIC["sc" + f]).repeat(n));
      const ex = (o.cont ? pc("cont", PIC[o.cont]) : "") + (o.top ? pc("top", PIC[TOPS.find((t) => t[0] === o.top)[3]]) : "");
      const line = (h) => '<span class="fl">' + h + "</span>";
      return '<div class="ic-ord">' + (gridOf(o)[0] === 1 ? line(fl.join("")) : '<div class="col">' + fl.map(line).join("") + "</div>") + (ex ? '<div class="col ex">' + ex + "</div>" : "") + "</div>";
    }
    function gridOf(o) {
      if (o.free || o.only != null) return [1, 1, 0];
      const n = Object.values(o.counts), ex = (o.cont ? 1 : 0) + (o.top ? 1 : 0), most = Math.max(...n);
      if (n.length === 1 || (most === 1 && !ex)) return [1, n.length === 1 ? most : 2, 0];
      return [2, most + (ex ? 1 : 0), ex ? 1 : 0];
    }
    ctx.tap(bub, () => {
      if (busy || !order) return;
      U.replay(bub, "pop");
      KP.voice.say(orderText(order));
    });
    let nextWho = null, turn = 0;
    const pickWho = () => U.pick(Object.keys(WHO).filter((n) => !who || n !== who[0]));
    async function newCustomer(first) {
      const my = ++turn; // 준비하는 동안 나갔다 다시 들어오면 앞의 것은 그만둠
      busy = true;
      order = null;
      animal.classList.add("away");
      custSh.classList.add("off");
      bub.style.display = "none";
      if (first) blink();
      U.$$(".ic-fx", shop).forEach((e) => e.remove());
      hat = null;
      const name = nextWho && !(who && nextWho === who[0]) ? nextWho : pickWho();
      await Promise.all([ready, ...getPics(name).map((im) => im.decode().catch(() => 0))]);
      if (my !== turn || !ctx._active) return;
      who = [name, name];
      nextWho = pickWho();
      for (const n of Object.keys(picsOf)) if (n !== name && n !== nextWho) delete picsOf[n]; // 저가 기기 메모리
      getPics(nextWho);
      busy = false;
      st = { cont: "cone", scoops: [], sprinkle: false, cherry: false, chip: false };
      cone.style.transition = "none";
      cone.style.transform = "";
      cone.style.opacity = holdB.style.opacity = "";
      animal.style.transform = "";
      cone.style.zIndex = "";
      void cone.offsetWidth;
      cone.style.transition = "";
      draw();
      unsavedPic = false;
      markSel();
      order = makeOrder();
      takes = 0;
      lastBad = "";
      bServe.classList.remove("ready");
      freeHint = null;
      setBody(name);
      grid = gridOf(order);
      layout();
      ctx.after(80, () => {
        animal.classList.remove("away");
        custSh.classList.remove("off");
        A.sfx("boing");
      });
      ctx.after(520, () => {
        const txt = orderText(order);
        bub.innerHTML = orderRow(order) + "<span>" + txt + "</span>";
        bub.style.display = "";
        U.replay(bub, "pop");
        mark();
        ctx.say(name + " 손님이 왔어요! " + (order.free ? "맛있는 아이스크림을 만들어 드려요." : txt));
        hint();
      });
    }
    let freeHint = null; // 자유 주문 힌트: 손님마다 한 단추만 가리킴 (부를 때마다 바뀌면 손가락이 왔다 갔다 함)
    /** 더 담은 스쿱의 번호 (안 시킨 맛, 시킨 것보다 많은 맛의 나중 것) — 위에서부터 */
    function extras() {
      if (!order || order.free) return [];
      const left = order.only != null ? { [order.only]: 9 } : Object.assign({}, order.counts);
      const out = [];
      st.scoops.forEach((f, i) => (left[f] > 0 ? left[f]-- : out.unshift(i)));
      return out;
    }
    function need() {
      // 다음에 눌러야 할 것 (힌트용): 잘못 담은 스쿱 빼기 → 모자란 맛 → 콘/컵 → 토핑 → 드리기
      if (!order || order.free) {
        if (st.scoops.length) return bServe;
        if (!freeHint) freeHint = flBtns[U.rand(6)];
        return freeHint;
      }
      const ex = extras();
      if (ex.length) {
        const g = cone.querySelector('.sc[data-i="' + ex[0] + '"]');
        const r = g && g.getBoundingClientRect();
        return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 0.4 } : bUndo;
      }
      if (order.only != null) return st.scoops.length ? bServe : flBtns[order.only];
      const have = {};
      st.scoops.forEach((f) => (have[f] = (have[f] || 0) + 1));
      for (const [f, n] of Object.entries(order.counts)) if ((have[f] || 0) < n) return flBtns[f];
      if (order.cont && st.cont !== order.cont) return ctBtns[order.cont === "cone" ? 0 : 1];
      if (order.top && !st[order.top]) return tpBtns[TOPS.findIndex((t) => t[0] === order.top)];
      return bServe;
    }
    /** 주문 그림에 담은 만큼 ✓, 다 맞으면 드리기 단추가 반짝 */
    function mark() {
      if (!order) return;
      const have = {};
      st.scoops.forEach((f) => (have["f" + f] = (have["f" + f] || 0) + 1));
      U.$$(".pc", bub).forEach((p) => {
        const k = p.dataset.k;
        const ok = k === "cont" ? st.cont === order.cont : k === "top" ? !!st[order.top] : have[k]-- > 0;
        p.classList.toggle("ok", ok);
        p.classList.remove("ask");
      });
      bServe.classList.toggle("ready", st.scoops.length > 0 && need() === bServe);
    }
    function hint() {
      // 손가락이 다음에 누를 맛·콘/컵·토핑(정답)을 가리키면 그 판은 열쇠 별 없음. 다 맞게 만든 뒤 '드리기'를 가리키는 것은 괜찮음
      const answer = !!order && !order.free && need() !== bServe;
      const txt = !order || order.free ? "맛을 골라 아이스크림을 만들어요!" : extras().length ? "톡 눌러서 빼요!" : orderText(order);
      ctx.hint(need, txt, { answer });
    }
    function afterChange() {
      hint();
      mark();
    }
    function check() {
      if (order.free) return null;
      // 틀림 안내는 주문 문장·맛 이름 + 공용 조각으로만 (모두 자연 음성, 2026-11-09 — 예전 "딸기가 두 개 있어야 해요!" 류 47개는 기기 음성이었음)
      // 더 담은 것부터 말함 (need 의 손가락·흔들리는 스쿱과 같은 순서)
      const CN = ["", "하나", "두 개", "세 개"];
      const ex = extras();
      if (ex.length) {
        const f = st.scoops[ex[0]];
        return (order.counts && order.counts[f] ? "너무 많아요! " : FLAVORS[f][0] + "! ") + "톡 눌러서 빼요!";
      }
      if (order.only != null) return null;
      const have = {};
      st.scoops.forEach((f) => (have[f] = (have[f] || 0) + 1));
      for (const [f, n] of Object.entries(order.counts)) if ((have[f] || 0) < n) return FLAVORS[f][0] + " " + CN[n] + " 주세요!";
      if (order.cont && st.cont !== order.cont) return (order.cont === "cup" ? "컵" : "콘") + "에 주세요!";
      if (order.top && !st[order.top]) return { cherry: "체리", sprinkle: "스프링클", chip: "초코칩" }[order.top] + " 주세요!";
      return null;
    }
    /** 틀렸을 때 어디를 고칠지 바로 보여 줌: 더 담은 스쿱은 흔들흔들, 모자란 것은 주문 그림과 단추가 콩콩 */
    function showFix() {
      const ex = extras();
      if (ex.length) return ex.forEach((i) => U.replay(cone.querySelector('.sc[data-i="' + i + '"]'), "bad"));
      const p = bub.querySelector(".pc:not(.ok)");
      if (p) U.replay(p, "ask");
      const t = need();
      if (t.classList) call(t);
    }
    ctx.tap(bServe, async () => {
      if (busy) return;
      if (!st.scoops.length) {
        nudge(bServe, "먼저 아이스크림을 담아요!");
        call(need()); // 어떤 단추를 눌러야 하는지
        if (!order.free) ctx._hinted = true; // 정답 단추를 알려 줬으니 이 판은 열쇠 별 없음
        return;
      }
      const wrong = check();
      if (wrong) {
        const sig = JSON.stringify(st);
        if (sig === lastBad) nudge(animal, wrong); // 고치지 않고 또 드림 → 다시 알려만 줌
        else ctx.miss(animal, wrong);
        lastBad = sig;
        hint();
        showFix();
        return;
      }
      busy = true;
      bServe.classList.remove("ready");
      ctx.hint(null);
      // 땡! → 아이스크림이 손님 입으로 → 한 입씩 → 웃긴 일 하나
      A.note("C6", { inst: "bell", dur: 0.6, vol: 0.3 });
      A.note("E6", { inst: "bell", dur: 0.6, vol: 0.2, when: 0.08 });
      const w = WHO[who[0]], small = Math.min(0.62, (V.ch * 0.42) / (V.S * V.k));
      const mouth = spot(animal, w.mouth[0], w.mouth[1]);
      const [bx, by] = [parseFloat(cone.style.left), parseFloat(cone.style.top)];
      const toMouth = () => {
        const c = CONT[st.cont].y0 + (st.scoops.length ? (st.scoops.length - 1) * STEP + 0.62 : 0.1);
        cone.style.transform = at(mouth[0] - bx, mouth[1] - by + c * V.S * V.k * small, small);
      };
      cone.style.zIndex = 6;
      if (st.cont === "cup") holdB.style.opacity = 0; // 컵이 떠나면 바닥 그림자도
      toMouth();
      A.sfx("whoosh");
      bub.style.display = "none";
      pose("open");
      await ctx.wait(560);
      const n = st.scoops.length, last = st.scoops[n - 1], bites = Math.min(3, n);
      const wasPic = unsavedPic;
      for (let i = 0; i <= bites; i++) {
        pose("open");
        await ctx.wait(130);
        A.noise({ dur: 0.09, vol: 0.14, bp: 700, q: 1.5 });
        A.noise({ dur: 0.07, vol: 0.1, bp: 900, q: 1.5, when: 0.13 });
        const f = st.scoops.length ? st.scoops[st.scoops.length - 1] : -1;
        crumbs(mouth, f < 0 && st.cont === "cone" ? PIC.cone : PIC["sc" + (f < 0 ? last : f)]);
        if (i < bites) {
          st.scoops.length = Math.round(((bites - 1 - i) * n) / bites);
          st.cherry = false;
          const k = V.k;
          stack.innerHTML = iceHTML(st);
          V.k = k;
          toMouth();
        } else cone.style.opacity = 0;
        pose("chew");
        U.replay(body, "bite");
        await ctx.wait(230);
      }
      unsavedPic = wasPic;
      gagN = (gagN + 1 + U.rand(2)) % 3;
      await GAGS[gagN](w, mouth, last);
      body.classList.remove("cold", "puff", "bite");
      body.classList.add("laugh");
      pose("yum");
      KP.voice.say(U.pick(["냠냠! 정말 맛있어요! 고마워요!", "우와, 맛있다! 고마워요!", "냠냠냠! 최고예요!"]));
      for (let i = 0; i < 6; i++)
        ctx.after(i * 130, () => {
          const [x, y] = spot(animal, U.randf(0.1, 0.9), 0.25), z = V.ch * 0.2;
          fly(PIC.heart, z, [{ transform: at(x, y, 0.3), opacity: 1 }, { transform: at(x + U.randf(-20, 20), y - V.ch * 0.6, 1.2, U.randf(-20, 20)), opacity: 0 }], { duration: 1200, easing: "ease-out" });
        });
      await ctx.wait(900);
      if (hat) hat.remove();
      hat = null;
      animal.style.transform = "";
      ctx.score.add();
      ctx.round = (ctx.round || 0) + 1;
      if (order.free || takes > (ctx.level === 1 ? 1 : 2)) ctx.noStar(); // 아무거나 드려도 되는 판·담았다 뺐다 하며 맞힌 판 → 축하만, 열쇠 별 없음
      const big = ctx.round % 5 === 0;
      // 평소에는 손님의 "맛있어요! 고마워요!" 가 곧 칭찬 → 축하 글자는 말하지 않음(손님 말이 중간에 잘리던 것). 5판마다는 다 듣고 나서 말함
      if (big) for (let i = 0; i < 40 && KP.voice.busy(); i++) await ctx.wait(80);
      const ok = await ctx.win({ big, quiet: !big, msg: big ? "최고의 아이스크림 가게!" : U.pick(["손님이 좋아해요!", "맛있대요!", "잘 만들었어요!"]) });
      if (!ok) return;
      animal.classList.add("away");
      await ctx.wait(450);
      newCustomer();
    });

    /* ---------- 📸 내 작품 ---------- */
    ctx.tap(bPic, async () => {
      if (busy || bPic.dataset.busy) return;
      if (!st.scoops.length) {
        nudge(bPic, "먼저 아이스크림을 만들어요!");
        return;
      }
      if (!unsavedPic) {
        KP.voice.say("벌써 찍었어요!");
        return;
      }
      bPic.dataset.busy = "1";
      A.noise({ dur: 0.05, vol: 0.25, hp: 2000 });
      A.noise({ dur: 0.08, vol: 0.18, hp: 1200, when: 0.09 });
      const img = await toJpeg();
      if (img) {
        const ok = await KP.db.put("art", { id: KP.newId(), kind: "icecream", img, t: Date.now(), date: KP.gate.monthDay() });
        if (ok) {
          flyAway(img, cone); // 저장됐을 때만 날아감
          unsavedPic = false;
          KP.toast("🖼️ 내 작품에 저장했어요!");
          KP.voice.say("찰칵! 내 작품에 저장했어요!");
          A.sfx("sticker");
        } else {
          KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
          KP.voice.say("앗, 저장이 안 됐어요. 다시 눌러 볼까요?");
        }
      }
      delete bPic.dataset.busy;
    });
    /* ---------- 손님의 웃긴 순간 ---------- */
    let gagN = U.rand(3), hat = null;
    function crumbs([x, y], src) {
      for (let i = 0; i < 5; i++) {
        const a = U.randf(-2.8, -0.3), d = V.ch * U.randf(0.18, 0.34), z = V.ch * U.randf(0.07, 0.12);
        fly(src, z, [{ transform: at(x, y) }, { transform: at(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 120), offset: 0.5 }, { transform: at(x + Math.cos(a) * d * 1.5, y + V.ch * 0.3, 0.7, 260), opacity: 0 }], { duration: 480 });
      }
    }
    const GAGS = [
      // 1) 덩이가 뿅 튀어 올라 머리 위에 모자처럼 철퍼덕 (무거워서 몸이 쑥 내려감 → 모자가 화면 안에 다 보임)
      async (w, m, f) => {
        const z = V.ch * 0.44, [x, y0] = spot(animal, w.top[0], w.top[1]), y = Math.max(y0, z * 0.8), duck = y - y0;
        A.sfx("boing");
        hat = fly(PIC["sc" + f], z, [
          { transform: at(m[0], m[1], 0.3) },
          { transform: at(x + z * 0.5, -z * 0.2, 1, 200), offset: 0.45, easing: "ease-in" },
          { transform: at(x, y - z * 0.22, 1, 360), offset: 0.8 },
          { transform: `translate(${x}px,${y - z * 0.12}px) scale(1.2,.7) rotate(360deg)`, offset: 0.88 },
          { transform: at(x, y - z * 0.22, 1, 360) },
        ], { duration: 760, keep: true });
        await ctx.wait(610);
        A.sfx("drop");
        animal.style.transform = "translateY(" + duck + "px)";
        pose("wow");
        U.replay(body, "bite");
        await ctx.wait(750);
      },
      // 2) 너무 차가워서 머리가 띵 → 부들부들 → 에취
      async (w, m) => {
        pose("wow");
        body.classList.add("cold");
        for (let i = 0; i < 7; i++) A.note(["E6", "G6"][i % 2], { inst: "bell", dur: 0.1, vol: 0.08, when: i * 0.1 });
        await ctx.wait(850);
        body.classList.remove("cold");
        pose("open");
        await ctx.wait(160);
        KP.voice.say("에취!");
        pose("chew");
        U.replay(body, "bite");
        for (let i = 0; i < 12; i++) {
          const a = U.randf(-0.5, 0.7), d = V.ch * U.randf(0.6, 1.5), z = V.ch * U.randf(0.08, 0.16);
          fly(PIC.sc2, z, [{ transform: at(m[0], m[1], 0.4) }, { transform: at(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, 1, 300), opacity: 0 }], { duration: 620, easing: "ease-out" });
        }
        await ctx.wait(620);
        for (let i = 0; i < 12 && KP.voice.busy(); i++) await ctx.wait(80); // "에취!" 를 끝까지
      },
      // 3) 볼이 빵빵해졌다가 꿀꺽
      async () => {
        pose("chew");
        body.classList.add("puff");
        A.tone(180, { to: 420, dur: 0.6, vol: 0.12, type: "sine" });
        await ctx.wait(780);
        body.classList.remove("puff");
        A.sfx("bubble");
        pose("full");
        U.replay(body, "bite");
        await ctx.wait(560);
      },
    ];
    async function toJpeg() {
      const s = Object.assign({}, st, { scoops: st.scoops.slice() }); // 그림을 불러오는 동안 더 담아도 찍은 그대로
      await Promise.all(["cone", "cup", "cupF", "bowl", "bowlF", "cherry", "sprinkles", "chips", ...new Set(s.scoops.map((f) => "sc" + f))].map(async (n) => (RAW[n] = RAW[n] || (await load(PIC[n])))));
      const bg = await load("assets/icecream/wall-p.webp"), ct = await load("assets/icecream/counter.webp");
      const c = mk(760, 1000), g = c.getContext("2d");
      g.drawImage(bg, 0, 0, 688, 430, -170, 0, 1100, 688);
      g.drawImage(ct, 0, 0, 1024, 100, 0, 660, 760, 340);
      const S = Math.min(330, 880 / iceTop(s)), Y = 940;
      const sh = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      sh.addColorStop(0, "rgba(74,36,10,.45)");
      sh.addColorStop(1, "rgba(74,36,10,0)");
      g.save();
      g.translate(380 + S * 0.08, Y - S * 0.05);
      g.scale(S * 0.62, S * 0.14);
      g.fillStyle = sh;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
      paintIce(g, s, 380, Y, S);
      try {
        return c.toDataURL("image/jpeg", 0.85);
      } catch (e) {
        return null;
      }
    }
    function flyAway(img, fromEl) {
      const a = fromEl.getBoundingClientRect();
      const home = ctx.root.querySelector(".bar .home");
      const b = home ? home.getBoundingClientRect() : { left: 0, top: 0, width: 40, height: 40 };
      const f = U.el("img", "ic-photo");
      f.src = img;
      Object.assign(f.style, {
        position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", objectFit: "contain",
        zIndex: 90, borderRadius: "18px", pointerEvents: "none", transition: "transform .9s cubic-bezier(.5,-0.35,.6,1), opacity .9s",
      });
      document.body.appendChild(f);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.06) rotate(25deg)";
          f.style.opacity = "0.5";
        })
      );
      setTimeout(() => {
        f.remove();
        if (home) U.replay(home, "bump");
      }, 950);
    }
    ctx.newCustomer = newCustomer;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.newCustomer(true);
  },
});
