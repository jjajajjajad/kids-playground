/* 두더지 잡기 — 점토 풀밭의 흙구멍에서 두더지가 쏙! 뿅망치로 뿅!
   - 그림: assets/mole/ (구멍 hole + 앞턱 rim 이 두더지 밑동을 가림, 두더지 6표정, 뿅망치, 안전모, 왕관, 배경 4장)
     굽기 tools/out/newgames4/b1-mole-egg-bake.py. 뒤 구멍은 작고 앞 구멍은 큼(ctx.layout)
   - 맞으면 망치가 닿는 순간(약 70ms) 납작해짐(놀람) → 어질어질 웃음 + 별 → 까르르 웃으며 쏙. 아파 보이지 않게, 망치는 뽁뽁이 소리
   - 가끔 보너스 친구(토끼·개구리·병아리·판다)가 나옴 → 망치 대신 반짝, 폴짝 뛰어오름 +3
   - 빈 구멍·풀밭을 눌러도 벌 없음(흙만 폴폴) / 10마리마다 모든 구멍에서 두더지가 튀어나와 만세(ctx.party) → 축하
   - 10마리마다 '이번 판'이 바뀜(ctx.SETS): 보통 → 대왕 두더지(5번 콩!) → 줄줄이(구멍 차례로 쏙쏙) → 친구들이 많이.
     배경도 낮 → 노을 → 밤(반딧불) → 눈밭
   1단계: 구멍 4개·느리게 / 2단계: 6개 / 3단계: 9개·빠르게 + '모자 쓴 두더지는 쉿!'(누르면 모자가 날아가고 가벼운 틀림, 그냥 두면 👍)
   - 모자는 3단계에만 나옴 → 3단계 '골라 누르기' 규칙과 헷갈리지 않게 */
"use strict";
KP.game({
  id: "mole",
  icon: "🐹",
  name: "두더지 잡기",
  cat: "play",
  levels: 3,
  score: "🔨",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("mole", `
      .ml-field{flex:1;min-height:0;position:relative;overflow:hidden;background:#9fc64a;touch-action:none;user-select:none;-webkit-user-select:none}
      .ml-field img{-webkit-user-drag:none;pointer-events:none}
      .ml-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;opacity:0;transition:opacity .7s}
      .ml-bg.on{opacity:1}
      .ml-field .ml-clod .e,.ml-field .ml-bf .e,.ml-field .ml-friend .e{width:100%;height:auto;display:block}
      .ml-field .ml-stars .e{width:calc(var(--w)*.15);height:auto}
      /* 떠다니는 것: 밤 반딧불 · 눈밭 눈송이 */
      .ml-air{position:absolute;inset:0;pointer-events:none;z-index:2}
      .ml-air i{position:absolute;display:none;border-radius:50%}
      .ml-field.t2 .ml-air i{display:block;width:22px;height:22px;background:radial-gradient(circle,#fffde0 0 14%,rgba(255,236,120,.75) 24%,rgba(255,226,90,0) 68%);animation:ml-fly 3.4s ease-in-out infinite alternate}
      .ml-field.t3 .ml-air i{display:block;top:-4%!important;width:14px;height:14px;background:radial-gradient(circle at 38% 32%,#fff 0 40%,#dfeaf6 72%);animation:ml-snow 7s linear infinite}
      @keyframes ml-fly{0%{opacity:.15;transform:translate(0,0)}50%{opacity:1}100%{opacity:.3;transform:translate(46px,-34px)}}
      @keyframes ml-snow{to{transform:translate(50px,110vh)}}
      .ml-bf{position:absolute;left:0;top:13%;width:clamp(34px,4.6vw,58px);z-index:2;display:none;animation:ml-bf 19s linear infinite}
      .ml-bf img{width:100%;display:block;animation:ml-flap .5s ease-in-out infinite alternate}
      .ml-field.t0 .ml-bf,.ml-field.t1 .ml-bf{display:block}
      @keyframes ml-bf{0%{transform:translate(-80px,20px)}30%{transform:translate(30vw,-14px)}55%{transform:translate(56vw,34px)}100%{transform:translate(104vw,-10px)}}
      @keyframes ml-flap{to{transform:scaleX(.62) rotate(8deg)}}
      .ml-grid{position:absolute;inset:0;z-index:3;transition:opacity .3s}
      .ml-field.boss .ml-grid{opacity:0;pointer-events:none}
      /* 구멍 하나(폭 --w, 높이 .9w): 그림자 → 구멍 → 두더지(창 안에서 오르내림) → 앞턱 */
      .ml-cell{position:absolute;width:var(--w);height:calc(var(--w)*.9);cursor:pointer}
      .ml-sh{position:absolute;left:3%;width:104%;bottom:-5%;height:42%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,30,10,.42) 0 62%,rgba(50,30,10,0));pointer-events:none}
      .ml-hole,.ml-rim{position:absolute;left:0;bottom:0;width:100%;display:block}
      .ml-win{position:absolute;left:-30%;right:-30%;top:-80%;bottom:9%;overflow:hidden;pointer-events:none}
      .ml-mole{position:absolute;left:50%;bottom:calc(var(--w)*.045);width:calc(var(--w)*.84);height:calc(var(--w)*.6266);margin-left:calc(var(--w)*-.42);transform:translateY(calc(var(--w)*.72));visibility:hidden;transition:transform .2s ease-in,visibility 0s .2s}
      .ml-cell.up .ml-mole{transform:none;visibility:visible;transition:transform .26s cubic-bezier(.3,1.5,.5,1)}
      .ml-pose{position:absolute;inset:0;transform-origin:50% 92%}
      .ml-cell.up .ml-pose{animation:ml-rise .42s ease-out,ml-breath 1.7s ease-in-out .42s infinite}
      .ml-m{position:absolute;left:0;bottom:0;width:100%;display:block}
      @keyframes ml-rise{0%{transform:scale(.84,1.2)}55%{transform:scale(1.08,.9)}78%{transform:scale(.97,1.04)}100%{transform:none}}
      @keyframes ml-breath{50%{transform:scale(1.015,.975)}}
      /* 맞는 순간: 망치가 닿을 때(60ms) 납작 → 통통 → 어질어질 */
      .ml-cell.bonk .ml-pose{animation:ml-squash .46s .05s ease-out both}
      .ml-cell.dizzy .ml-pose{animation:ml-dizzy .5s ease-in-out infinite}
      .ml-cell.jump .ml-pose{animation:ml-jump .5s ease-out .28s infinite} /* 다 올라온 뒤에 폴짝 (겹치면 잘린 밑동이 구멍 위로 보임) */
      @keyframes ml-squash{0%{transform:none}12%{transform:scale(1.22,.64)}30%{transform:scale(1.18,.7)}52%{transform:scale(.88,1.16)}74%{transform:scale(1.07,.93)}100%{transform:none}}
      @keyframes ml-dizzy{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
      @keyframes ml-jump{0%,100%{transform:scale(1.06,.92)}45%{transform:translateY(-14%) scale(.96,1.05)}}
      .ml-cell.thud,.ml-king .ml-cell.thud{animation:ml-thud .22s .05s ease-out}
      @keyframes ml-thud{25%{transform:translateY(calc(var(--w)*.022)) scale(1.02,.96)}65%{transform:translateY(calc(var(--w)*-.008))}}
      .ml-hat{position:absolute;left:27.5%;width:46%;top:-17%;display:none;transform-origin:50% 90%}
      .ml-cell.hat .ml-hat{display:block}
      .ml-cell.hatoff .ml-hat{animation:ml-hatoff .8s cubic-bezier(.2,.6,.5,1) forwards}
      @keyframes ml-hatoff{40%{transform:translate(40%,-120%) rotate(200deg)}100%{transform:translate(110%,20%) rotate(430deg);opacity:0}}
      .ml-friend{position:absolute;left:50%;bottom:6%;width:calc(var(--w)*.58);margin-left:calc(var(--w)*-.29);display:none}
      .ml-friend img{width:100%;display:block}
      .ml-cell.friend .ml-friend{display:block}.ml-cell.friend .ml-m,.ml-cell.friend .ml-hat{display:none}
      .ml-cell.friend.hop .ml-mole{animation:ml-hop .75s ease-out}
      @keyframes ml-hop{0%{transform:none}35%{transform:translateY(-46%) rotate(-10deg)}60%{transform:translateY(-40%) rotate(10deg)}100%{transform:none}}
      .ml-ok{position:absolute;left:50%;top:0;width:calc(var(--w)*.3);font-size:calc(var(--w)*.3);line-height:1;pointer-events:none;z-index:6;animation:ml-kong 1s forwards}
      /* 뿅망치: 자루 끝을 잡고 휘두름. 머리 앞면이 (left,top) 기준점에 닿음 */
      .ml-ham{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s)*-1.12) 0 0 calc(var(--s)*-.075);z-index:40;pointer-events:none;visibility:hidden;transform-origin:83% 90%}
      .ml-ham img{width:100%;height:100%;display:block;transform-origin:30% 32%}
      .ml-ham.go{animation:ml-ham .5s linear forwards}
      .ml-ham.go img{animation:ml-puff .5s forwards}
      @keyframes ml-ham{0%{visibility:visible;transform:rotate(2deg);animation-timing-function:ease-in}13%{transform:rotate(-57deg)}24%{transform:rotate(-55deg);animation-timing-function:ease-out}46%{transform:rotate(-24deg);animation-timing-function:ease-in-out}70%{visibility:visible;opacity:1;transform:rotate(-32deg)}100%{visibility:visible;transform:rotate(4deg) translateY(-12%);opacity:0}}
      @keyframes ml-puff{0%,12%{transform:none}17%{transform:rotate(34deg) scale(.72,1.14) rotate(-34deg)}34%{transform:rotate(34deg) scale(1.13,.95) rotate(-34deg)}50%,100%{transform:none}}
      .ml-pow{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5);z-index:38;pointer-events:none;opacity:0;background:#fff6c8;
        clip-path:polygon(50% 0,59% 26%,82% 9%,76% 36%,100% 40%,79% 56%,94% 80%,67% 75%,60% 100%,46% 77%,24% 94%,26% 68%,0 66%,20% 50%,4% 26%,32% 29%,32% 5%)}
      .ml-pow.go{animation:ml-pow .22s .055s ease-out}
      @keyframes ml-pow{0%{opacity:.95;transform:scale(.4)}35%{opacity:.9;transform:scale(1.05)}100%{opacity:0;transform:scale(1.2) rotate(8deg)}}
      .ml-kong{position:absolute;left:0;top:0;z-index:42;font-size:var(--s);line-height:1;color:#fff;-webkit-text-stroke:.16em #d9483a;paint-order:stroke;pointer-events:none;white-space:nowrap;animation:ml-kong .8s cubic-bezier(.2,1.6,.4,1) forwards}
      .ml-kong.plus{color:#fff3b0;-webkit-text-stroke-color:#c47f00}
      @keyframes ml-kong{0%{transform:translate(-50%,-20%) scale(.3)}30%{transform:translate(-50%,-55%) scale(1.15)}75%{opacity:1}100%{transform:translate(-50%,-90%) scale(1);opacity:0}}
      .ml-stars{position:absolute;left:50%;top:7%;pointer-events:none;z-index:5;visibility:hidden}
      .ml-stars img{position:absolute;left:0;top:0;margin:calc(var(--w)*-.075)}
      .ml-cell.dizzy .ml-stars{visibility:visible}
      .ml-cell.dizzy .ml-stars img{animation:ml-orbit .8s linear infinite;animation-delay:var(--dl)}
      @keyframes ml-orbit{0%,100%{transform:translate(calc(var(--w)*-.28),0) scale(.85)}25%{transform:translate(0,calc(var(--w)*.06)) scale(1.1)}50%{transform:translate(calc(var(--w)*.28),0) scale(.85)}75%{transform:translate(0,calc(var(--w)*-.05)) scale(.6)}}
      .ml-clod{position:absolute;left:0;top:0;width:var(--s);z-index:36;opacity:0}
      .ml-clod.go{animation:ml-clod .5s linear}
      @keyframes ml-clod{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}45%{opacity:1;transform:translate(calc(-50% + var(--dx)*.6),calc(-50% - var(--dy))) rotate(120deg)}85%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),-20%) rotate(260deg)}}
      /* 대왕 두더지: 큰 구멍 하나가 가운데에 */
      .ml-king{position:absolute;inset:0;z-index:7;pointer-events:none;visibility:hidden}
      .ml-king:not(.on) *{visibility:hidden!important}
      .ml-king.on{visibility:visible;animation:ml-kin .45s cubic-bezier(.2,1.5,.4,1)}
      @keyframes ml-kin{from{transform:scale(.3)}}
      .ml-king .ml-cell{pointer-events:none}.ml-king.on .ml-cell{pointer-events:auto}
      .ml-king .ml-mole{transition-duration:.4s;transform:translateY(calc(var(--w)*.98))}
      .ml-crown{position:absolute;left:28.5%;width:43%;top:-23%;transform-origin:50% 95%}
      .ml-cell.bonk .ml-crown{animation:ml-crown .46s .05s ease-out}
      .ml-cell.last .ml-crown{animation:ml-crown2 1s .05s ease-out forwards}
      @keyframes ml-crown{20%{transform:translateY(6%)}45%{transform:translateY(-70%) rotate(-14deg)}80%{transform:translateY(0) rotate(5deg)}}
      @keyframes ml-crown2{35%{transform:translateY(-150%) rotate(190deg)}68%{transform:translate(-12%,32%) rotate(345deg)}80%{transform:translate(-10%,20%) rotate(338deg)}100%{transform:translate(-12%,30%) rotate(343deg)}}
    `);
    const P = "assets/mole/",
      im = (cls, src) => `<img class="${cls}" src="${src}" alt="" draggable="false" decoding="sync">`;
    const field = U.el("div", "ml-field t0");
    const bgs = [0, 1, 2, 3].map((k) => {
      const b = U.el("img", "ml-bg");
      b.alt = "";
      field.appendChild(b);
      return b;
    });
    const wantBg = (k) => bgs[k].getAttribute("src") || (bgs[k].src = P + "bg" + k + ".webp");
    const air = U.el("div", "ml-air", Array.from({ length: 9 }, (_, i) => `<i style="left:${(i * 37 + 8) % 96}%;top:${12 + ((i * 29) % 74)}%;animation-delay:-${((i * 1.7) % 7).toFixed(1)}s"></i>`).join(""));
    field.append(air, U.el("div", "ml-bf", KP.E("🦋")));
    // 판마다 바뀌는 배경 (다음 배경은 미리 받아 둠)
    ctx.theme = (k) => {
      wantBg(k);
      bgs.forEach((b, i) => b.classList.toggle("on", i === k));
      [0, 1, 2, 3].forEach((i) => field.classList.toggle("t" + i, i === k));
      ctx.after(2500, () => wantBg((k + 1) % 4));
    };
    const grid = U.el("div", "ml-grid");
    field.appendChild(grid);
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.grid = grid;
    ctx.FRIENDS = [["🐰", "토끼"], ["🐸", "개구리"], ["🐥", "병아리"], ["🐼", "판다"]];
    // 표정 그림을 미리 풀어 둠 (바꿀 때 깜빡이지 않게 붙들고 있음)
    ctx.pics = ["peek", "happy", "wow", "dizzy", "tongue", "hide", "hammer", "hat", "crown", "clod"].map((n) => {
      const i = new Image();
      i.src = P + n + ".webp";
      if (i.decode) i.decode().catch(() => {});
      return i;
    });
    KP.loadE(ctx.FRIENDS.map((f) => f[0]).concat("⭐"));

    const MOLE =
      '<div class="ml-sh"></div>' + im("ml-hole", P + "hole.webp") +
      '<div class="ml-win"><div class="ml-mole"><div class="ml-pose">' + im("ml-m", P + "peek.webp") + im("ml-hat", P + "hat.webp") + '<div class="ml-friend"></div></div></div></div>' +
      im("ml-rim", P + "rim.webp") +
      '<div class="ml-stars">' + [0, 1, 2].map((i) => KP.E("⭐").replace("<img", `<img style="--dl:-${(i * 0.267).toFixed(2)}s"`)).join("") + "</div>";
    /** 두더지 표정 바꾸기 */
    ctx.face = (h, n) => {
      if (h.now === n) return;
      h.now = n;
      (h.img = h.img || U.$(".ml-m", h.el)).src = P + n + ".webp";
    };

    /* 구멍 자리: 뒤 줄은 작고 가운데로 모이고, 앞 줄은 크고 넓게 (원근). 자리는 h.x·h.y(구멍 바닥 가운데)·h.w */
    const put = (h, x, y, w, z) => {
      Object.assign(h, { x, y, w });
      h.el.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${(y - w * 0.9).toFixed(1)}px;z-index:${z};--w:${w.toFixed(1)}px`;
    };
    ctx.layout = () => {
      const n = ctx.holes.length,
        W = field.clientWidth,
        H = field.clientHeight;
      if (!n || !W) return;
      const portrait = H > W * 1.15;
      let cols = n === 4 ? 2 : 3;
      if (n === 6 && portrait) cols = 2;
      const rows = Math.ceil(n / cols),
        back = portrait ? 0.84 : 0.74, // 맨 뒤 줄 크기
        sc = (r) => back + ((1 - back) * r) / (rows - 1);
      const top = H * (portrait ? 0.15 : 0.1), // 뒤 줄 두더지 머리가 나무·하늘에 살짝 걸치는 높이
        avail = H * 0.975 - top;
      let need = 0.86 * sc(0);
      for (let r = 1; r < rows; r++) need += 0.7 * sc(r);
      const w = Math.min((W * 0.97) / (cols * 1.04), avail / need, 400);
      // 세로 화면: 옆 줄을 반 칸 내려 어긋나게 놓으면(지그재그) 구멍이 더 커질 때는 그렇게
      const zw = portrait ? Math.min((W * 0.97) / (cols * 0.78 + 0.24), avail / (0.86 * back + (rows - 0.5) * 1.02)) : 0;
      if (zw > w * 1.08) {
        const pit = (avail - zw * 0.86 * back) / (rows - 0.5);
        ctx.holes.forEach((h, i) => {
          const c = i % cols,
            k = Math.floor(i / cols) * 2 + (c % 2), // 뒤에서 몇 번째 줄인가
            cw = zw * (back + ((1 - back) * k) / (rows * 2 - 1));
          put(h, U.clamp(W / 2 + (c - (cols - 1) / 2) * Math.min(zw * 0.8, (W * 0.97 - zw) / (cols - 1)), cw / 2, W - cw / 2), top + zw * 0.86 * back + (k * pit) / 2, cw, 10 + k);
        });
        return kingAt(W, H);
      }
      const span = Math.min(W * 0.97, w * cols * 1.4);
      const slack = (avail - need * w) / rows; // 남는 높이는 줄 사이에
      let y = top + slack * 0.5;
      for (let r = 0; r < rows; r++) {
        const s = sc(r),
          cw = w * s,
          row = span * (portrait ? 0.93 + 0.07 * (r / (rows - 1)) : 0.86 + 0.14 * (r / (rows - 1)));
        y += (r ? 0.7 * cw + slack : 0.86 * cw);
        for (let c = 0; c < cols; c++) {
          const h = ctx.holes[r * cols + c];
          if (!h) continue;
          // 자로 잰 듯 보이지 않게 조금씩 어긋나게 (늘 같은 자리)
          const j = ((r * 5 + c * 3) % 4) / 3 - 0.5;
          const x = W / 2 + ((c + 0.5) / cols - 0.5) * row + j * cw * 0.07;
          put(h, U.clamp(x, cw * 0.5, W - cw * 0.5), y + (c % 2 ? 1 : -1) * Math.min(slack * 0.3, cw * 0.04), cw, 10 + r);
        }
      }
      kingAt(W, H);
    };
    const kingAt = (W, H) => ctx.kingBox && put(ctx.kingBox, W / 2, H * (H > W * 1.15 ? 0.86 : 0.965), Math.min(W * 0.94, (H * 0.95) / 1.04, 600), 1);
    addEventListener("resize", () => ctx._active && ctx.layout());

    ctx.build = (n) => {
      grid.innerHTML = "";
      ctx.holes = [];
      for (let i = 0; i < n; i++) {
        const c = U.el("div", "ml-cell", MOLE);
        c.dataset.tap = "1";
        const h = { el: c, state: "down", t: 0, kind: null };
        ctx.fast(c, (e) => ctx.whack(near(h, e)));
        grid.appendChild(c);
        ctx.holes.push(h);
      }
      ctx.layout();
    };
    /* 앞 구멍의 빈 자리가 뒤 두더지를 조금 가릴 때: 손가락 바로 밑에 나온 두더지가 있으면 그쪽으로 */
    const near = (h, e) => {
      if (h.state === "up" || !e || e.clientX == null) return h;
      const r = field.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      return ctx.holes.find((o) => o.state === "up" && Math.abs(x - o.x) < o.w * 0.4 && y > o.y - o.w * 0.85 && y < o.y) || h;
    };

    /* ---------- 손맛: 망치·번쩍·흙 (만들어 두고 돌려 씀) ---------- */
    const pool = (n, cls, html) => {
      const a = Array.from({ length: n }, () => field.appendChild(U.el("div", cls, html)));
      let i = 0;
      return () => a[i++ % n];
    };
    const nextHam = pool(3, "ml-ham", im("", P + "hammer.webp")),
      nextPow = pool(3, "ml-pow"),
      nextClod = pool(12, "ml-clod", `<img src="${P}clod.webp" alt="" style="width:100%;display:block">`),
      nextStar = pool(6, "ml-clod", KP.E("⭐"));
    /* 다시 들어올 때: 지난번에 끝난 망치·흙·글자가 화면이 켜지면서 한꺼번에 다시 휘둘러지지 않게 */
    ctx.calm = () => {
      U.$$(".go", field).forEach((e) => e.classList.remove("go"));
      U.$$(".ml-kong", field).forEach((e) => e.remove());
    };
    const at = (e, x, y, s) => {
      e.style.left = x + "px";
      e.style.top = y + "px";
      e.style.setProperty("--s", s + "px");
      return e;
    };
    ctx.swing = (x, y, w, pow) => {
      U.replay(at(nextHam(), x, y, w * 0.68), "go");
      if (pow) U.replay(at(nextPow(), x, y, w * 0.54), "go");
    };
    ctx.clods = (x, y, w, n) => {
      for (let i = 0; i < n; i++) {
        // 구멍 양옆에서 바깥으로 (얼굴을 가리지 않게)
        const side = i % 2 ? 1 : -1;
        const d = at(nextClod(), x + side * w * U.randf(0.26, 0.36), y, w * U.randf(0.07, 0.12));
        d.style.setProperty("--dx", (side * w * U.randf(0.12, 0.36)).toFixed(0) + "px");
        d.style.setProperty("--dy", (w * U.randf(0.14, 0.32)).toFixed(0) + "px");
        U.replay(d, "go");
      }
    };
    ctx.stars = (x, y, w) => {
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) / 6) * Math.PI * 2,
          d = at(nextStar(), x + Math.cos(a) * w * 0.3, y + Math.sin(a) * w * 0.2, w * 0.17);
        d.style.setProperty("--dx", (Math.cos(a) * w * 0.4).toFixed(0) + "px");
        d.style.setProperty("--dy", (w * 0.1 - Math.sin(a) * w * 0.3).toFixed(0) + "px");
        U.replay(d, "go");
      }
    };
    ctx.word = (x, y, s, txt, cls) => {
      const k = at(U.el("div", "ml-kong" + (cls || ""), txt), U.clamp(x, s, field.clientWidth - s), Math.max(y, s * 1.1), s);
      field.appendChild(k);
      ctx.after(850, () => k.remove());
    };
    // 풀밭을 눌러도 망치가 콩 (벌 없음)
    ctx.fast(field, (e) => {
      if (ctx.king || (e.target.closest && e.target.closest(".ml-cell"))) return;
      const r = field.getBoundingClientRect(),
        w = ctx.holes[0] ? ctx.holes[0].w : 160;
      soft(e.clientX - r.left, e.clientY - r.top, w);
    });
    const soft = (x, y, w) => {
      ctx.swing(x, y, w);
      ctx.clods(x, y, w, 4);
      A.noise({ dur: 0.12, vol: 0.12, lp: 700, when: 0.04 });
      A.note("C4", { inst: "marimba", dur: 0.15, vol: 0.12, when: 0.04 });
    };
    /** 뿅망치 소리: 낮은 콩 + 주름이 눌렸다 펴지는 뾱 */
    const squeak = (vol) => {
      A.kick({ vol });
      A.tone(980, { to: 430, dur: 0.07, vol: 0.13, type: "triangle", when: 0.03 });
      A.tone(520, { to: 1250, dur: 0.1, vol: 0.09, type: "triangle", when: 0.12 });
    };

    ctx.popUp = (h) => {
      const lv = ctx.level;
      const r = Math.random();
      // 3단계: 모자 쓴 두더지(누르지 않기) 약 28% — 바로 앞도 모자였으면 보통 두더지로 (연달아 '참기'만 나오지 않게)
      const hatOk = lv === 3 && ctx.lastKind !== "hat";
      const fr = ctx.set === "friends" ? 0.4 : 0.13; // '친구들' 판엔 친구가 자주
      h.kind = r < fr ? "friend" : hatOk && r < fr + 0.28 ? "hat" : "mole";
      ctx.lastKind = h.kind;
      h.el.classList.remove("hit", "dizzy", "friend", "hat", "hatoff", "bonk", "hop", "jump");
      if (h.kind === "friend") {
        h.friend = U.pick(ctx.FRIENDS);
        U.$(".ml-friend", h.el).innerHTML = KP.E(h.friend[0]);
        h.el.classList.add("friend");
      } else if (h.kind === "hat") {
        ctx.face(h, "hide");
        h.el.classList.add("hat");
        ctx.hatSeen++;
        if (!ctx.hatTold) {
          ctx.hatTold = true;
          ctx.say("모자 쓴 두더지는 쉿! 누르지 마요 🤫", ctx.HAT_TXT, { queue: true }); // 줄 세움: 시작 안내를 자르지 않게
        }
      } else ctx.face(h, Math.random() < 0.35 ? "happy" : "peek");
      h.state = "up";
      h.t = [2.1, 1.55, 1.15][lv - 1] * U.randf(0.9, 1.2) * (ctx.set === "row" ? 1.15 : 1);
      void h.el.offsetWidth;
      h.el.classList.add("up");
      ctx.clods(h.x, h.y - h.w * 0.3, h.w, 3);
      A.tone(320, { to: 760, dur: 0.12, vol: 0.12, type: "triangle" });
    };
    ctx.goDown = (h) => {
      // 모자 두더지를 끝까지 참았어요 → 👍 (점수는 그대로)
      if (h.kind === "hat" && h.state === "up") {
        const ok = U.el("div", "ml-ok", KP.E("👍", "flat"));
        h.el.appendChild(ok);
        ctx.after(1000, () => ok.remove());
        A.note("E6", { inst: "bell", dur: 0.25, vol: 0.12 });
      }
      h.state = "down";
      h.el.classList.remove("up");
      h.t = 0.45; // 다시 나오기 전 쉬는 시간
    };
    // 모자 두더지 안내 (새 문장 new-voice/mole.txt — 녹음 전에는 기기 목소리)
    ctx.HAT_TXT = "모자 쓴 두더지는 누르지 마요!";

    /** 이 두더지가 아직 같은 '맞음' 안에 있을 때만 (늦은 표정 바꾸기가 다음 두더지에 묻지 않게) */
    const later = (h, ms, fn) => {
      const id = h.hid;
      ctx.after(ms, () => h.hid === id && h.state === "hit" && fn());
    };
    ctx.whack = (h) => {
      const c = h.el,
        topY = h.y - h.w * 0.66; // 두더지 이마
      if (h.state === "party") {
        // 만세 하는 중: 간지럼
        U.replay(c, "thud");
        A.note(U.pick(["E5", "G5", "C6"]), { inst: "marimba", dur: 0.2, vol: 0.2 });
        return;
      }
      // 빈 구멍: 흙만 폴폴
      if (h.state !== "up") return soft(h.x, h.y - h.w * 0.3, h.w);
      h.hid = (h.hid || 0) + 1;
      if (h.kind === "hat") {
        // 모자 두더지를 눌렀어요: 모자가 휙 날아가고 쏙 들어감 — 가벼운 틀림(1번은 봐줌)
        h.state = "hit";
        ctx.swing(h.x, topY - h.w * 0.08, h.w);
        c.classList.add("hatoff");
        ctx.face(h, "wow");
        later(h, 420, () => c.classList.remove("up"));
        A.sfx("boing");
        ctx.miss(null, ctx.HAT_TXT, { soft: true });
        h.t = 0.9;
        return;
      }
      h.state = "hit";
      h.t = 1.35;
      if (h.kind === "friend") {
        // 친구는 때리지 않음: 반짝 + 폴짝 뛰어오르기
        c.classList.add("hit", "hop");
        ctx.stars(h.x, h.y - h.w * 0.55, h.w);
        ctx.word(h.x + h.w * 0.44, topY, h.w * 0.24, "+3", " plus");
        ctx.clods(h.x, h.y - h.w * 0.3, h.w, 4);
        later(h, 800, () => c.classList.remove("up"));
        A.note("G5", { inst: "marimba", dur: 0.2, vol: 0.3 });
        A.sfx("sparkle");
        KP.voice.say(h.friend[1] + " 친구 찾았다! 세 개!");
        ctx.gain(3);
        return;
      }
      // 뿅! 망치가 닿는 순간 납작 → 어질어질 웃음 → 까르르 하며 쏙
      ctx.face(h, "wow");
      c.classList.add("hit", "bonk");
      U.replay(c, "thud");
      ctx.swing(h.x, h.y - h.w * 0.5, h.w, true); // 납작해진 이마까지 눌러 내림
      ctx.clods(h.x, h.y - h.w * 0.3, h.w, 4);
      ctx.word(h.x - h.w * 0.3, topY - h.w * 0.02, h.w * 0.22, U.pick(["콩!", "뿅!", "콩!"]));
      later(h, 330, () => ctx.face(h, "dizzy"));
      later(h, 510, () => {
        c.classList.remove("bonk");
        c.classList.add("dizzy");
      });
      later(h, 850, () => {
        c.classList.remove("dizzy");
        ctx.face(h, "happy");
      });
      later(h, 1080, () => c.classList.remove("up"));
      squeak(0.35);
      A.note("G5", { inst: "marimba", dur: 0.2, vol: 0.3, when: 0.04 });
      A.note("C6", { inst: "marimba", dur: 0.2, vol: 0.18, when: 0.09 });
      // 삐요삐요
      [0, 0.18, 0.36].forEach((w, i) => A.tone(i % 2 ? 1100 : 1400, { to: i % 2 ? 1400 : 1100, dur: 0.15, vol: 0.06, when: 0.35 + w }));
      if (ctx.count % 3 === 0) KP.voice.say(U.pick(["콩!", "잡았다!", "아야야~", "어지러워~"]));
      ctx.gain(1);
    };
    /* 10마리마다: 모든 구멍에서 두더지가 튀어나와 만세 */
    ctx.party = () => {
      ctx.holes.forEach((h, i) => {
        h.hid = (h.hid || 0) + 1;
        h.state = "party";
        ctx.after(i * 60, () => {
          if (h.state !== "party") return;
          h.el.classList.remove("hit", "dizzy", "friend", "hat", "hatoff", "bonk", "hop");
          ctx.face(h, "happy");
          h.el.classList.add("up", "jump");
          ctx.clods(h.x, h.y - h.w * 0.3, h.w, 2);
          A.note(A.SCALE[i % 8], { inst: "marimba", dur: 0.2, vol: 0.2 });
        });
      });
    };
    ctx.partyOff = () =>
      ctx.holes.forEach((h) => {
        if (h.state !== "party") return;
        h.state = "down";
        h.t = 0.5;
        h.el.classList.remove("up", "jump");
      });
    /* 마릿수 더하기 → 10마리마다 축하하고 다음 판(배경·놀이)으로 */
    ctx.gain = (add) => {
      const prev = ctx.count;
      ctx.count += add;
      ctx.score.add(add);
      if (Math.floor(ctx.count / 10) > Math.floor(prev / 10)) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        ctx.pause = 5;
        // 열쇠 별: 1·2단계는 누르기만 하는 판 → 없음. 3단계는 모자 두더지가 2번 이상 나온 판만 (골라 누르기를 한 판)
        const judged = ctx.level === 3 && ctx.hatSeen >= 2;
        ctx.hatSeen = 0;
        ctx.after(750, ctx.party);
        ctx.after(2000, () =>
          (judged || ctx.noStar(), ctx.win({ big, msg: big ? "{부름} 두더지 대장!" : ctx.count + "마리 콩콩!", say: big ? "" : ctx.cheer(ctx.count) })).then((ok) => {
            if (!ok) return;
            ctx.partyOff();
            ctx.newSet();
            ctx.setHint();
          })
        );
      }
    };
    /* ---------- 판마다 다른 놀이 ---------- */
    ctx.SETS = ["basic", "king", "row", "friends"];
    ctx.newSet = () => {
      ctx.kingOff();
      ctx.set = ctx.SETS[ctx.ms % ctx.SETS.length];
      ctx.theme(ctx.ms % 4);
      ctx.kingDone = false;
      ctx.rowI = 0;
      if (!ctx.ms) return;
      ctx.say({ row: "두더지가 줄줄이 나와요!", friends: "친구들이 놀러 왔어요!" }[ctx.set] || "두더지가 쏙 나오면 콩!");
      ctx.pause = 1;
      if (ctx.set === "king") ctx.after(1200, ctx.kingMake); // 7마리 잡는 동안 미리 만들기
    };
    /* 대왕 두더지: 5번 콩! → 3마리로 침 (7마리 넘게 잡았을 때 나와 10마리를 채움). 기다려 주고, 도망가지 않음.
       숨겨 둔 채 미리 만들어 두고(처음 나올 때 멈칫하지 않게) 켜고 끄기만 함 */
    ctx.kingMake = () => {
      if (ctx.kingBox) return;
      const box = U.el("div", "ml-king"),
        c = U.el("div", "ml-cell", MOLE);
      c.dataset.tap = "1";
      U.$(".ml-pose", c).insertAdjacentHTML("beforeend", im("ml-crown", P + "crown.webp"));
      box.appendChild(c);
      field.appendChild(box);
      const K = (ctx.kingBox = { box, el: c, n: 0 });
      ctx.fast(c, () => ctx.king === K && ctx.kingHit(K));
    };
    ctx.kingUp = () => {
      ctx.kingMake();
      const K = ctx.kingBox,
        c = K.el;
      K.n = 0;
      ctx.face(K, "happy");
      c.classList.remove("hit", "dizzy", "bonk", "last", "thud", "up");
      ctx.layout();
      field.classList.add("boss");
      ctx.kingDone = true;
      ctx.king = K;
      K.box.classList.add("on");
      void c.offsetWidth;
      c.classList.add("up");
      ctx.clods(K.x, K.y - K.w * 0.3, K.w, 7);
      ctx.after(900, () => ctx.king === K && !K.n && ctx.face(K, "tongue"));
      A.tone(150, { to: 420, dur: 0.4, vol: 0.16, type: "triangle" });
      ctx.say("대왕 두더지다! 콩콩콩 눌러요! 👑", "대왕 두더지다! 콩콩콩 눌러요!");
      ctx.setHint();
    };
    ctx.kingHit = (K) => {
      if (K.n >= 5) return;
      const n = ++K.n,
        c = K.el,
        topY = K.y - K.w * 0.66;
      ctx.swing(K.x, K.y - K.w * 0.55, K.w * 0.72, true);
      ctx.clods(K.x, K.y - K.w * 0.3, K.w, 4);
      // 연타해도 앞 글자가 겹쳐 보이지 않게 앞의 것은 지움
      U.$$(".ml-kong", field).forEach((e) => e.remove());
      ctx.word(K.x - K.w * 0.33, topY + K.w * 0.04, K.w * 0.17, n < 5 ? U.NAT[n] + "!" : "뿅!");
      ctx.face(K, "wow");
      c.classList.remove("bonk");
      U.replay(c, "thud");
      c.classList.add("bonk");
      squeak(0.4);
      A.note(A.SCALE[n + 2], { inst: "marimba", dur: 0.25, vol: 0.3, when: 0.04 });
      if (n < 5) {
        ctx.after(420, () => ctx.king === K && K.n === n && ctx.face(K, n % 2 ? "peek" : "tongue"));
        KP.voice.say(U.NAT[n] + "!");
        return;
      }
      // 마지막: 왕관이 휘리릭 날아올랐다가 눈 위로 삐딱하게 내려앉음
      c.classList.add("hit", "last");
      const still = (ms, fn) => ctx.after(ms, () => ctx.king === K && fn());
      still(330, () => ctx.face(K, "dizzy"));
      still(520, () => {
        c.classList.remove("bonk");
        c.classList.add("dizzy");
      });
      still(1500, () => {
        c.classList.remove("dizzy", "up");
        ctx.face(K, "happy");
      });
      A.sfx("sparkle");
      KP.voice.say("다섯! 잡았다!");
      still(1800, () => {
        ctx.kingOff();
        ctx.gain(3);
      });
    };
    ctx.kingOff = () => {
      if (ctx.kingBox) {
        ctx.kingBox.box.classList.remove("on");
        ctx.kingBox.el.classList.remove("up", "dizzy", "bonk", "last");
      }
      ctx.king = null;
      field.classList.remove("boss");
    };

    // 축하 음성: 자연 음성 조각이 있는 말로 ("열 마리 콩콩!" / 없는 수는 "십삼! 잡았다!") — 예전 "십! 콩콩!" 은 '콩콩!' 조각이 없어 기기 목소리
    // ("스무 마리 콩콩!" 은 아직 음성이 없어 자연 음성이 있을 때만 — 목록 tools/out/new-voice/mole.txt)
    const TENS = { 10: "열", 20: "스무", 30: "서른", 40: "마흔", 50: "쉰", 60: "예순", 70: "일흔", 80: "여든", 90: "아흔", 100: "백" };
    const nat = (t) => !KP.voice._natUrls || !!KP.voice._natUrls(t);
    ctx.cheer = (n) => (TENS[n] && nat(TENS[n] + " 마리 콩콩!") ? TENS[n] + " 마리 콩콩!" : n <= 100 ? U.numSino(n) + "! 잡았다!" : "잡았다!");
    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    ctx.setHint = () =>
      ctx.hint(() => {
        if (ctx.king) return ctx.king.el;
        const h = ctx.holes.find((x) => x.state === "up" && x.kind !== "hat");
        return h && h.el;
      }, "두더지가 나오면 콩 눌러요!");

    ctx.frame = (dt) => {
      if (KP.celebrating) return;
      ctx.pause -= dt;
      const lv = ctx.level;
      for (const h of ctx.holes) {
        h.t -= dt;
        if (h.state === "up" && h.t <= 0) ctx.goDown(h);
        else if (h.state === "up" && h.t < 0.4 && h.kind === "mole" && h.now !== "tongue") ctx.face(h, "tongue"); // 곧 숨어요: 메롱
        else if (h.state === "hit" && h.t <= 0) {
          h.el.classList.remove("hit", "dizzy", "hat", "hatoff", "jump");
          h.state = "down";
          h.t = 0.4;
        }
      }
      ctx.spawnT -= dt;
      const ups = ctx.holes.filter((h) => h.state === "up").length;
      const maxUp = [1, 2, 2][lv - 1] + (ctx.set === "row" ? 1 : 0);
      if (ctx.king) return;
      if (ctx.set === "king" && !ctx.kingDone && ctx.count % 10 >= 7) {
        // 나와 있던 두더지가 다 들어가면 대왕 등장
        if (!ups && ctx.pause <= 0) ctx.kingUp();
        return;
      }
      if (ctx.pause <= 0 && ctx.spawnT <= 0 && ups < maxUp) {
        const free = ctx.holes.filter((h) => h.state === "down" && h.t <= 0 && h !== ctx.lastHole);
        if (free.length) {
          let h = U.pick(free);
          if (ctx.set === "row") {
            // 줄줄이: 구멍 차례대로 (그 구멍이 아직 바쁘면 조금 기다림)
            h = ctx.holes[ctx.rowI % ctx.holes.length];
            if (h.state !== "down" || h.t > 0) return;
            ctx.rowI++;
          }
          ctx.lastHole = h;
          ctx.popUp(h);
          ctx.spawnT = ctx.set === "row" ? [0.65, 0.5, 0.4][lv - 1] : [0.9, 0.65, 0.45][lv - 1] * U.randf(0.7, 1.3);
        }
      }
    };
  },
  start(ctx) {
    const n = [4, 6, 9][ctx.level - 1];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.pause = 0;
    ctx.spawnT = 1.2;
    ctx.lastHole = null;
    ctx.hatSeen = 0;
    ctx.hatTold = false;
    ctx.lastKind = null;
    ctx.calm();
    ctx.kingOff();
    ctx.newSet();
    ctx.build(n);
    ctx.curN = n;
    ctx.say("두더지가 쏙 나오면 콩! 눌러요 🔨");
    requestAnimationFrame(() => {
      ctx.layout();
      ctx.loop((dt) => {
        // 단계가 바뀌면 구멍 수도 바꾸기
        const want = [4, 6, 9][ctx.level - 1];
        if (want !== ctx.curN && !KP.celebrating) {
          ctx.curN = want;
          ctx.build(want);
          // 새 판 안내("친구들이 놀러 왔어요!")와 거의 동시에 말해 서로 잘리던 것 → 앞 말이 끝나면 말함
          const told = () => {
            if (KP.voice.busy()) return ctx.after(300, told);
            KP.voice.say("구멍이 " + (want === 6 ? "여섯" : "아홉") + " 개가 되었어요!");
          };
          if (want > 4) ctx.after(400, told);
        }
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt);
      });
    });
    ctx.setHint();
  },
});
