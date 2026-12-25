/* 까꿍 놀이 — 점토 마을의 작은 집 문을 열면 동물 친구가 까꿍!
   - 집·문짝·방 그림 assets/peekaboo (집 색 6가지, 문 구멍은 투명). 친구는 온몸 인형 6종 + 점토 얼굴 8종
   - 열릴 때마다 다른 놀람: 와락 / 옆에서 빼꼼 / 거꾸로 대롱 / 모자 쓰고 빙글 / 텅 빈 집인 줄 알았는데 지붕 뒤에서 쏙(1단계만)
   1단계: 문 3개를 마음대로 열기 (까꿍! + 이름 + 울음소리)
   2단계: 처음에 모두 잠깐 보여 준 뒤 닫고 "강아지는 어디 있을까?" 찾기 (2마리)
   3단계: 문 4개, 3마리 찾기 + 문을 닫은 뒤 "잘 보세요!" 두 집이 슝 자리를 바꿈(한 번) — 집을 눈으로 따라가야 함
   - 2·3단계 처음 보여 줄 때 이름을 말로도 ("곰!") — 글 못 읽는 아이도 이름을 들음
   - 틀리면 문 속 친구가 "나 아니야~" 하고, 찾을 때까지 문이 열려 있음 → 남은 집이 줄어 다시 찾기 쉬움
     (2026-12: 틀림 11 : 이김 10 — 바로 닫혀서 같은 집을 또 여는 일이 많을 수 있었음). 두 번 틀리면 찾는 친구 집에서 똑똑! 울음소리 */
"use strict";
KP.game({
  id: "peekaboo",
  icon: "🚪",
  name: "까꿍 놀이",
  cat: "play",
  levels: 3,
  hardMiss: 3, // 한 판에 2~3마리 찾음
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("peekaboo", `
      .pk-stage{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:#8fae3c url(assets/zoo-bg/bg-D-farm.jpg) 50% 30%/cover no-repeat;display:flex;align-items:center;justify-content:center}
      .pk-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;row-gap:calc(var(--hs)*.16);padding:var(--pt,10px) 0 0;position:relative;z-index:1}
      /* 폰 세로처럼 긴 화면: 집 아래·옆의 빈 풀밭에 꽃·풀·나비 (있는 점토 그림, 눌러도 놀이와는 상관없이 폴짝만) */
      .pk-deco{position:absolute;pointer-events:none;-webkit-user-drag:none;display:block;height:auto;filter:drop-shadow(0 4px 3px rgba(40,50,10,.32));transform-origin:50% 100%}
      .pk-deco[hidden]{display:none}
      .pk-deco.sway{animation:pkSway 4.6s ease-in-out infinite}
      .pk-deco.fly{animation:pkFly 7s ease-in-out infinite;filter:drop-shadow(0 10px 4px rgba(40,50,10,.22))}
      @keyframes pkSway{50%{transform:rotate(3deg)}}
      @keyframes pkFly{0%,100%{transform:translate(0,0) rotate(-6deg)}30%{transform:translate(26px,-16px) rotate(8deg)}65%{transform:translate(-10px,-28px) rotate(-4deg)}}
      @media (prefers-reduced-motion:reduce){.pk-deco{animation:none!important}}
      .pk-house{position:relative;width:var(--hs);height:calc(var(--hs)*1.391);cursor:pointer;border-radius:24px}
      .pk-house img{pointer-events:none;-webkit-user-drag:none;display:block}
      /* 앞뒤 순서: 그림자 → 지붕 뒤 친구 → 방·방 안 친구 → 집 → 문 → 문밖 친구 → 이름표 */
      .pk-sh{position:absolute;left:0;bottom:-4%;width:112%;height:13%;border-radius:50%;background:radial-gradient(closest-side,rgba(30,40,5,.55),rgba(30,40,5,.28) 62%,transparent)}
      .pk-halo{position:absolute;left:-24%;top:-14%;width:148%;height:128%;background:radial-gradient(closest-side,rgba(255,246,190,.98),rgba(255,226,110,.7) 55%,transparent);opacity:0;transition:opacity .25s;pointer-events:none}
      .pk-house.found .pk-halo{opacity:1}
      .pk-body{position:absolute;inset:0;transform-origin:50% 100%}
      .pk-wallImg{position:absolute;inset:0;width:100%;height:100%}
      .pk-room{position:absolute;left:26%;top:52.6%;width:48%;height:42.4%;overflow:hidden;background:url(assets/peekaboo/room.webp) 0 0/100% 100%}
      .pk-door{position:absolute;left:26.6%;top:53%;width:46.8%;height:41.9%;perspective:calc(var(--hs)*2)}
      .pk-leaf{position:absolute;inset:0;transform-origin:0 50%;transition:transform .42s cubic-bezier(.3,1.25,.5,1)}
      .pk-leaf img{width:100%;height:100%}
      .pk-leaf::after{content:"";position:absolute;inset:0;border-radius:999px 999px 0 0;background:rgba(60,30,10,.4);opacity:0;transition:opacity .3s}
      .pk-house.open .pk-leaf{transform:rotateY(-112deg)}
      .pk-house.open .pk-leaf::after{opacity:1}
      /* 빈 문이 가끔 삐걱 — 열어 보고 싶게 */
      .pk-stage.free .pk-house:not(.open) .pk-leaf{animation:pkTease 5.6s ease-in-out infinite;animation-delay:calc(var(--i)*1.7s + 1.2s)}
      @keyframes pkTease{0%,82%,100%{transform:none}86%,93%{transform:rotateY(-17deg)}89.5%{transform:rotateY(-7deg)}}
      .pk-house.knock .pk-body{animation:pk-knock .3s}
      @keyframes pk-knock{30%{transform:scale(1.05,.94)}65%{transform:scale(.98,1.03)}}
      /* 친구: 온몸 인형은 340×390, 얼굴 그림은 정사각 */
      .pk-ani{position:absolute;left:50%;bottom:0;width:calc(var(--hs)*var(--fw));margin-left:calc(var(--hs)*var(--fw)/-2);transform-origin:50% 100%}
      .pk-ani img{width:100%;height:auto}
      .pk-ani.face>img{margin-bottom:-6%}
      .pk-in{--fw:.5}
      .pk-in.face{--fw:.4}
      .pk-house.open .pk-in{animation:pkBr 3.2s ease-in-out infinite}
      @keyframes pkBr{50%{transform:scale(1.015,.98)}}
      .pk-out{--fw:.86;bottom:-3%;z-index:3;opacity:0;pointer-events:none}
      .pk-out.face{--fw:.56}
      .pk-out .pk-tuft{position:absolute;left:-4%;bottom:-24%;width:108%}
      .pk-out .pk-hat{position:absolute;left:28%;top:-4%;width:44%;transform:rotate(-9deg)}
      .pk-out.face .pk-hat{left:22%;top:-24%;width:56%}
      .pk-house.out .pk-out{opacity:1}
      .pk-house.out .pk-in{opacity:0;animation:none}
      .pk-house.v0 .pk-out{animation:pkLeap .62s cubic-bezier(.3,.6,.4,1)}
      .pk-house.v1 .pk-out{animation:pkSide .95s cubic-bezier(.4,.2,.4,1)}
      .pk-house.v2 .pk-out{animation:pkHang 1.25s cubic-bezier(.4,.2,.4,1)}
      .pk-house.v3 .pk-out{transform-origin:50% 56%;animation:pkSpin .85s cubic-bezier(.3,.6,.4,1)}
      @keyframes pkLeap{0%{transform:translateY(-12%) scale(.4)}42%{transform:translateY(-34%) scale(1.22,1.3)}66%{transform:scale(1.22,.8)}84%{transform:translateY(-6%) scale(.95,1.06)}100%{transform:none}}
      @keyframes pkSide{0%{transform:translate(4%,-9%) scale(.52);opacity:0}8%{opacity:1}26%,48%{transform:translate(38%,-8%) scale(.58) rotate(24deg)}72%{transform:translateY(-24%) scale(1.12,1.18)}86%{transform:scale(1.18,.84)}100%{transform:none}}
      @keyframes pkHang{0%{transform:translateY(-112%) rotate(180deg) scale(.6)}22%{transform:translateY(-52%) rotate(180deg) scale(.66,.72)}34%,52%{transform:translateY(-58%) rotate(180deg) scale(.66)}43%{transform:translateY(-57%) rotate(168deg) scale(.66)}78%{transform:translateY(-32%) rotate(360deg) scale(1.1)}90%{transform:rotate(360deg) scale(1.2,.82)}100%{transform:rotate(360deg)}}
      @keyframes pkSpin{0%{transform:translateY(-10%) scale(.4)}45%{transform:translateY(-40%) scale(1.1) rotate(200deg)}72%{transform:rotate(360deg) scale(1.2,.82)}100%{transform:rotate(360deg)}}
      /* 지붕 뒤에서 쏙: 문을 열면 텅 비어 있다가 */
      .pk-top{--fw:.62;bottom:auto;top:-24%;left:34%;opacity:0;transform:translateY(96%);pointer-events:none}
      .pk-top.face{--fw:.42;top:-19%}
      .pk-house.roof .pk-in{opacity:0;animation:none}
      .pk-house.roof .pk-top{opacity:1;transform:rotate(-9deg);transition:transform .34s cubic-bezier(.2,1.7,.4,1)}
      .pk-house.no .pk-out,.pk-house.no .pk-in{animation:pk-no .5s 2}
      @keyframes pk-no{25%{transform:rotate(-12deg)}75%{transform:rotate(12deg)}}
      .pk-house.yes.out .pk-out,.pk-house.yes.roof .pk-top{animation:pk-yes .5s 3}
      @keyframes pk-yes{50%{transform:translateY(-13%) scale(.98,1.06)}}
      .pk-house.yes.roof .pk-top{transform:none}
      .pk-pf{position:absolute;left:50%;top:62%;width:calc(var(--hs)*.17);z-index:4;pointer-events:none;animation:pkPf .9s cubic-bezier(.2,.7,.5,1) forwards}
      @keyframes pkPf{0%{transform:translate(-50%,0) scale(.3)}70%{opacity:1}100%{transform:translate(calc(-50% + var(--dx)),var(--dy)) rotate(var(--rt)) scale(1);opacity:0}}
      .pk-say{position:absolute;left:50%;top:21%;transform:translateX(-50%);white-space:nowrap;z-index:7;background:linear-gradient(#fffaf0,#fbeccd);color:var(--ink);font-size:clamp(20px,2.8vw,30px);
        padding:4px 16px 6px;border-radius:18px;box-shadow:0 5px 0 #d9b98a,0 8px 10px rgba(40,30,10,.25);animation:pkSay .4s cubic-bezier(.2,1.6,.4,1);pointer-events:none}
      @keyframes pkSay{from{transform:translateX(-50%) scale(.2)}}
      .pk-ask{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;background:linear-gradient(#fffaf0,#fbeccd);border-radius:26px;padding:4px 20px 7px 10px;
        box-shadow:0 6px 0 #d9b98a,0 11px 12px rgba(40,30,10,.28);font-size:clamp(22px,3.4vw,34px);color:var(--ink);z-index:8;white-space:nowrap}
      .pk-ask i{display:block;width:1.9em;height:1.9em;border-radius:50%;background:#ffe29a var(--f) 50% var(--fy,26%)/var(--fz,185%) no-repeat}
      .pk-ask.hide{display:none}
      /* 폰 가로: 팻말을 낮게 해서 집을 크게 (문 속 친구가 보여야 기억함) */
      @media (orientation:landscape) and (max-height:499px){.pk-ask{top:4px;font-size:19px;padding:2px 14px 4px 6px;border-radius:20px;box-shadow:0 4px 0 #d9b98a,0 7px 8px rgba(40,30,10,.28)}.pk-ask i{width:1.6em;height:1.6em}}
      .pk-house.swap{transition:translate .75s cubic-bezier(.45,0,.3,1);z-index:4}
      .pk-house.item{animation:pkIn .45s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*80ms)}
      @keyframes pkIn{from{transform:translateY(-60%) scale(.9);opacity:0}}
      .pk-house.item.hintGlow{animation:glow 1s ease-in-out 3}
      @media (prefers-reduced-motion:reduce){.pk-in,.pk-stage.free .pk-leaf{animation:none!important}}
    `);
    const stage = U.el("div", "pk-stage");
    const row = U.el("div", "pk-row");
    const ask = U.el("div", "pk-ask hide");
    stage.append(ask, row);
    // 빈 풀밭 꾸밈 (긴 화면에서만 보임 — ctx.size 가 자리·크기를 정함)
    const deco = ["sunflower", "tulip", "blossom", "grass", "grass", "butterfly", "tulip", "sunflower"].map((k, i) => {
      const im = U.el("img", "pk-deco" + (k === "butterfly" ? " fly" : k === "grass" ? "" : " sway"));
      im.alt = "";
      im.draggable = false;
      im.hidden = true;
      im.style.animationDelay = -i * 0.9 + "s";
      im.src = k === "grass" ? "assets/fruit/grass.webp" : "assets/clay/" + k + ".webp";
      im.addEventListener("error", () => im.remove());
      stage.insertBefore(im, row);
      return im;
    });
    ctx.body.appendChild(stage);
    // 풀밭·하늘을 눌러도 반응 (집은 스스로 반응). 빈 곳을 거듭 누르면 아직 닫힌 집이 살짝 흔들림
    KP.toy.poke(ctx, stage, { skip: ".pk-house,.pk-ask", friends: () => deco.filter((d) => !d.hidden), nudge: () => [...row.querySelectorAll(".pk-house:not(.open)")] });
    Object.assign(ctx, { stage, row, ask });
    // [온몸 인형(assets/blocks/f-*-cheer) 또는 점토 얼굴(assets/clay), 이름, 울음소리]
    ctx.ANIMALS = [
      ["dog", "강아지", "멍멍"], ["cat", "고양이", "야옹"], ["pig", "돼지", "꿀꿀"], ["cow-face", "소", "음메"], ["front-facing-baby-chick", "병아리", "삐약삐약"], ["frog", "개구리", "개굴개굴"],
      ["lion", "사자", "어흥"], ["monkey-face", "원숭이", "우끼끼"], ["ewe", "양", "매에"], ["horse-face", "말", "히히힝"], ["rabbit", "토끼", "깡충깡충"], ["bear", "곰", "크앙"], ["chicken", "닭", "꼬끼오"], ["duck", "오리", "꽥꽥"],
    ];
    const BODY = ["dog", "cat", "pig", "lion", "rabbit", "bear"],
      FEET = ["front-facing-baby-chick", "duck"]; // 발이 있는 얼굴 그림 → 풀숲을 안 놓음
    ctx.art = (k) => {
      const body = BODY.includes(k);
      const src = body ? "assets/blocks/f-" + k + "-cheer.webp" : "assets/clay/" + k + ".webp";
      return { src, cls: body ? "" : " face", img: '<img alt="" draggable="false" src="' + src + '">', tuft: body || FEET.includes(k) ? "" : '<img class="pk-tuft" alt="" src="assets/fruit/grass.webp">' };
    };
    ctx.size = (n) => {
      const W = stage.clientWidth,
        H = stage.clientHeight;
      // 한 줄(n채)을 기본으로, 두 줄(2채씩)로 나눠 집이 15% 넘게 커지면 두 줄 (폰 세로·태블릿 세로)
      const top = ctx.level > 1 ? (innerHeight < 500 && innerWidth > innerHeight ? 46 : 74) : 26; // 묻는 말 팻말 자리 (폰 가로는 팻말이 낮음)
      const hsOf = (p) => U.clamp(Math.min((W - 24) / p / 1.2, (H - top - 22) / Math.ceil(n / p) / 1.55), 84, 330);
      const perRow = n >= 3 && hsOf(2) > hsOf(n) * 1.15 ? 2 : n;
      const hs = Math.floor(hsOf(perRow));
      const gap = Math.floor(Math.min(hs * 0.3, Math.max(hs * 0.16, (W - 24 - perRow * hs) / (perRow + 1))));
      row.style.setProperty("--hs", hs + "px");
      row.style.setProperty("--pt", Math.round(top - 6 + (H - top) * 0.05) + "px");
      row.style.columnGap = gap + "px";
      row.style.width = Math.ceil(perRow * (hs + gap)) + "px";
      // 꾸밈: 집 묶음은 가운데에 놓이므로 아래 빈 띠 높이 = (판 높이 − 집 묶음 높이)/2. 띠가 넉넉한 긴 화면에서만
      const rows = Math.ceil(n / perRow),
        pt = Math.round(top - 6 + (H - top) * 0.05),
        rowH = pt + rows * hs * 1.391 + (rows - 1) * hs * 0.16,
        band = (H - rowH) / 2,
        tall = H > W * 1.2 && band >= 64;
      const s = U.clamp(band * 0.6, 40, 92);
      const odd = perRow === 2 && n % 2 === 1; // 마지막 줄에 집이 하나 → 그 양옆도 비어 있음
      const sideY = band + hs * 0.2, sideS = U.clamp(hs * 0.42, 40, 84), sideOk = odd && (W - hs) / 2 > sideS * 1.25;
      // [왼쪽(판 너비 비율, 음수면 오른쪽에서), 바닥에서(px), 너비(px), 보이기]
      const P = [
        [0.06, band * 0.2, s * 1.05, tall], [-0.08, band * 0.26, s * 0.8, tall], [0.42, band * 0.1, s * 0.55, tall], [0.25, band * 0.34, s * 0.7, tall], [-0.3, band * 0.08, s * 0.6, tall],
        [0.66, band * 0.5, s * 0.55, tall], [0.05, sideY, sideS * 0.85, tall && sideOk], [-0.05, sideY, sideS, tall && sideOk],
      ];
      deco.forEach((d, i) => {
        const [x, b, w, on] = P[i];
        d.hidden = !on;
        if (!on) return;
        d.style.width = Math.round(w) + "px";
        d.style.left = x >= 0 ? Math.round(W * x) + "px" : Math.round(W * (1 + x) - w) + "px";
        d.style.bottom = Math.round(b) + "px";
      });
    };
    addEventListener("resize", () => ctx._active && ctx.row.children.length && ctx.size(ctx.row.children.length));
    ctx.creak = () => {
      KP.audio.tone(260, { to: 420, dur: 0.25, vol: 0.06, type: "triangle" });
      KP.audio.note("C5", { inst: "marimba", dur: 0.2, vol: 0.2 });
    };
    ctx.shut = () => {
      KP.audio.kick({ vol: 0.18 });
      KP.audio.note("G3", { inst: "marimba", dur: 0.2, vol: 0.2 });
    };
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = lv === 3 ? 4 : 3;
    const animals = U.sample(ctx.ANIMALS, n);
    const styles = U.shuffle([0, 1, 2, 3, 4, 5]); // 집 색 (assets/peekaboo/house-*)
    ctx.row.innerHTML = "";
    ctx.ask.classList.add("hide");
    ctx.stage.classList.toggle("free", lv === 1);
    ctx.size(n);
    let busy = true;
    const houses = animals.map((a, i) => {
      const h = U.el("div", "pk-house item");
      const k = styles[i],
        f = ctx.art(a[0]);
      h.style.cssText = "--i:" + i;
      h.dataset.tap = "1";
      h.innerHTML =
        '<div class="pk-halo"></div><div class="pk-sh"></div><div class="pk-body"><div class="pk-ani pk-top' + f.cls + '">' + f.img + '</div><div class="pk-room"><div class="pk-ani pk-in' + f.cls + '">' + f.img + "</div></div>" +
        '<img class="pk-wallImg" alt="" draggable="false" src="assets/peekaboo/house-' + k + '.webp"><div class="pk-door"><div class="pk-leaf"><img alt="" draggable="false" src="assets/peekaboo/door-' + k + '.webp"></div></div></div>' +
        '<div class="pk-ani pk-out' + f.cls + '">' + f.img + f.tuft + "</div>";
      h.a = a;
      ctx.row.appendChild(h);
      ctx.fast(h, () => tapHouse(h));
      return h;
    });
    const bubble = (h, text, ms = 1600) => {
      const s = U.el("div", "pk-say", text);
      h.appendChild(s);
      ctx.after(ms, () => s.remove());
    };
    const OUT = ["out", "roof", "v0", "v1", "v2", "v3", "yes", "no"];
    const open = (h) => {
      h.classList.add("open");
      ctx.creak();
    };
    /** 까꿍! 튀어나오는 방법 — 바로 앞과 다르게 (0 와락, 1 옆에서 빼꼼, 2 거꾸로 대롱, 3 모자 쓰고 빙글, 4 텅 빈 집…지붕 뒤에서 쏙) → 까꿍 순간까지 걸리는 ms */
    const boo = (h, kinds) => {
      const v = U.pick(kinds.filter((x) => x !== ctx.lastBoo));
      ctx.lastBoo = v;
      const o = U.$(".pk-out", h);
      const hat = U.$(".pk-hat", o);
      if (hat) hat.remove();
      const puff = () => {
        const src = U.pick(["assets/bubble/heart.webp", "assets/clay/star.webp", "assets/clay/butterfly.webp", "assets/clay/blossom.webp"]);
        for (let i = 0; i < 6; i++) {
          const p = U.el("img", "pk-pf"),
            t = (i / 6) * 6.28 + 0.4;
          p.alt = "";
          p.src = src;
          p.style.cssText = "--dx:" + Math.round(Math.cos(t) * h.offsetWidth * 0.62) + "px;--dy:" + Math.round(Math.sin(t) * h.offsetWidth * 0.5 - h.offsetWidth * 0.25) + "px;--rt:" + U.rand(300) + "deg";
          h.appendChild(p);
          ctx.after(920, () => p.remove());
        }
      };
      if (v === 4) {
        U.$(".pk-in", h).style.opacity = 0; // 텅 빈 집
        ctx.after(750, () => {
          if (!h.classList.contains("open")) return;
          h.classList.add("roof");
          A.sfx("boing");
          puff();
        });
        return 750;
      }
      if (v === 3) o.insertAdjacentHTML("beforeend", '<img class="pk-hat" alt="" src="assets/mole/' + U.pick(["crown", "hat"]) + '.webp">');
      const ms = [120, 560, 800, 120][v];
      ctx.after(130, () => {
        if (!h.classList.contains("open")) return;
        h.classList.add("out", "v" + v);
      });
      ctx.after(130 + ms, () => {
        A.sfx("boing");
        if (v !== 1) puff();
      });
      return ms + 100;
    };
    const close = (h) => {
      h.classList.remove("open", ...OUT);
      U.$(".pk-in", h).style.opacity = "";
      h.querySelectorAll(".pk-say").forEach((s) => s.remove()); // 문을 닫으면 이름표도 (남아 있으면 답이 보임)
      ctx.after(250, ctx.shut);
    };

    let tapHouse;
    if (lv === 1) {
      /* ---------- 자유롭게 열기 ---------- */
      busy = false;
      ctx.say("문을 콕! 열어 봐요. 누가 숨어 있을까? 🚪");
      let opened = 0;
      tapHouse = (h) => {
        if (busy) return;
        U.replay(h, "knock");
        if (h.classList.contains("open")) {
          // 열린 친구를 또 누르면 울음소리
          h.classList.remove("v0", "v1", "v2", "v3");
          U.replay(h, "yes");
          bubble(h, h.a[2] + "!", 1200);
          KP.voice.say(h.a[2] + "!");
          A.sfx("boing");
          return;
        }
        open(h);
        // 가끔은 집이 텅 비어 있다가 지붕 뒤에서 쏙 (첫 판 첫 문에는 안 나옴)
        const late = boo(h, ctx.round || opened ? [0, 1, 2, 3, 4] : [0, 1, 3]);
        ctx.after(late, () => {
          bubble(h, "까꿍!");
          KP.voice.say("까꿍! " + h.a[1] + "! " + h.a[2] + "!");
        });
        opened++;
        if (opened === n) {
          busy = true;
          ctx.after(2600 + late, async () => {
            ctx.score.add();
            ctx.round++;
            const big = ctx.round % 4 === 0;
            ctx.noStar(); // 1단계: 문을 다 열면 끝(틀릴 수 없음) → 열쇠 별 없음
            const ok = await ctx.win({ big, msg: big ? "{부름} 까꿍 대장!" : "모두 찾았다!" });
            if (ok) this.next(ctx);
          });
        } else hintFree();
      };
      const hintFree = () => ctx.hint(() => houses.find((h) => !h.classList.contains("open")), "문을 콕 눌러서 열어 봐요!");
      hintFree();
      return;
    }

    /* ---------- 기억해서 찾기 ---------- */
    const asks = U.sample(animals, lv === 3 ? 3 : 2);
    let ai = 0,
      wrongN = 0; // 이번 친구를 찾는 동안 틀린 횟수
    const intro = ctx.say("누가 어디에 사는지 잘 보세요! 👀");
    tapHouse = (h) => {
      if (busy) return;
      if (h.classList.contains("open")) return void U.replay(h, "knock");
      const target = asks[ai];
      U.replay(h, "knock");
      open(h);
      if (h.a === target) {
        busy = true;
        h.classList.add("found");
        A.sfx("good");
        boo(h, [0, 1, 3]);
        bubble(h, "까꿍!");
        const said = KP.voice.say("까꿍! 찾았다! " + h.a[1] + "! " + h.a[2] + "!");
        ctx.score.add();
        ai++;
        wrongN = 0;
        ctx._stuck = 0;
        ctx.after(1800, async () => {
          await Promise.race([said, ctx.wait(2800)]); // 울음소리가 다음 질문·축하에 잘리지 않게 (보통 3.2초, "개굴개굴"·"삐약삐약"은 4초쯤 — 말이 끝나면 바로 넘어감)
          if (!live()) return;
          if (ai < asks.length) {
            houses.forEach((x) => x.classList.contains("open") && close(x));
            h.classList.remove("found");
            ctx.after(450, askNext);
          } else {
            ctx.round++;
            const big = ctx.round % 4 === 0;
            const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : "다 찾았어요!" });
            if (ok) this.next(ctx);
          }
        });
      } else {
        h.classList.add("no");
        bubble(h, "나 아니야~");
        ctx.miss(null, "나는 " + h.a[1] + "! 나 아니야~");
        busy = true;
        // 이 문은 열어 둔 채로 다시 고르기 (여긴 아니라는 게 보이게)
        ctx.after(1100, () => {
          h.classList.remove("no");
          busy = false;
        });
        if (++wrongN >= 2)
          ctx.after(1700, () => {
            const r = houses.find((x) => x.a === target);
            if (asks[ai] !== target || r.classList.contains("open")) return;
            ctx._hinted = true; // 정답을 알려 줌 → 열쇠 별 없음
            U.replay(r, "knock");
            A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3 });
            A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3, when: 0.2 });
            bubble(r, target[2] + "!", 2000);
            KP.voice.say(target[2] + "!", { queue: true });
          });
      }
    };
    const askNext = () => {
      const t = asks[ai];
      const f = ctx.art(t[0]);
      ctx.ask.innerHTML = '<i style="--f:url(' + f.src + ")" + (f.cls ? ";--fz:92%;--fy:50%" : "") + '"></i><span>' + U.josa(t[1], "은/는") + " 어디?</span>";
      ctx.ask.classList.remove("hide");
      U.replay(ctx.ask, "pop");
      ctx.say(U.josa(t[1], "은/는") + " 어디 있을까? 문을 콕! 🚪");
      busy = false;
      // 정답 집을 가리키는 힌트 → 가리킨 판은 열쇠 별 없음(answer)
      ctx.hint(() => houses.find((h) => h.a === t), U.josa(t[1], "은/는") + " 어느 집에 있었지?", { answer: true });
    };
    /** 3단계: 두 집 자리 바꾸기 (FLIP — 바꾼 뒤 옛 자리에서 새 자리로 미끄러지듯) */
    const swap = () => {
      const [a, b] = U.sample(houses, 2);
      const r0 = new Map(houses.map((h) => [h, h.getBoundingClientRect()]));
      const mark = document.createComment("");
      a.replaceWith(mark);
      b.replaceWith(a);
      mark.replaceWith(b);
      for (const h of [a, b]) {
        const p = r0.get(h),
          q = h.getBoundingClientRect();
        h.classList.remove("swap");
        h.style.translate = p.left - q.left + "px " + (p.top - q.top) + "px";
      }
      void ctx.row.offsetWidth;
      for (const h of [a, b]) {
        h.classList.add("swap");
        h.style.translate = "0px 0px";
      }
      A.sfx("whoosh");
      ctx.after(800, () => [a, b].forEach((h) => (h.classList.remove("swap"), (h.style.translate = ""))));
    };
    // 처음에 모두 보여 주기 (이름은 말로도)
    const round = ctx._pkTok = (ctx._pkTok || 0) + 1;
    const live = () => ctx._active && round === ctx._pkTok;
    ctx.after(500, async () => {
      await Promise.race([intro, ctx.wait(2400)]); // 첫 안내가 첫 이름에 잘리지 않게
      if (!live()) return;
      // 한 집씩: 이름을 다 말한 뒤 다음 집 (예전엔 0.65초마다 열려 앞 이름이 잘림)
      for (const h of houses) {
        open(h);
        bubble(h, h.a[1], 5200);
        await Promise.all([ctx.wait(700), Promise.race([KP.voice.say(h.a[1] + "!"), ctx.wait(1500)])]);
        if (!live()) return;
      }
      ctx.after(1500, () => {
        houses.forEach(close);
        const shutSaid = KP.voice.say("문을 닫았어요!");
        // "문을 닫았어요!"(1.5초)가 묻는 말에 잘리지 않게 끝까지 (예전엔 1.1초 뒤 바로 물음)
        if (lv < 3) return Promise.all([ctx.wait(1100), Promise.race([shutSaid, ctx.wait(2200)])]).then(() => live() && askNext());
        // 3단계: 잘 보세요! → 두 집이 자리를 바꿈
        ctx.after(1200, () => {
          KP.voice.say("잘 보세요!", { queue: true });
          ctx.after(700, () => {
            swap();
            ctx.after(1300, askNext);
          });
        });
      });
    });
  },
});
