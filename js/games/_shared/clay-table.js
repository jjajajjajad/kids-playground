/* =====================================================================
   점토 탁자 (공용) — 숫자 세기·사과 더하기·많은 쪽 찾기가 함께 쓰는 '물감 작업실 탁자' (2026-12-25)
   const T = KP.clayTable(ctx, { skin: "count" | "add" | "more", who: "bear" | "elephant" | "lion" })
   - 벽 → 탁자 → 탁자 뒤 친구 순서로 깔고, 놀이 내용은 그 위. 탁자 뒤 모서리 높이 = CSS 변수 --hz
   - T.pose("wait"…) 표정, T.hop() 폴짝, T.at(x비율, y비율) 친구 그림 안 자리의 화면 좌표
   - T.fly(el, {x, y}, {ms, delay, scale, rot, arc}) 물건 날리기(화면 좌표, transform 만), T.mv(el, 장면들, {ms, delay})
   - T.long(판 번호) 웃긴 장면을 길게 보여 줄 판인가(첫 판, 그 뒤 3판에 한 번 — 나머지는 짧게), T.scene() 장면 예약 묶음: 콕 누르면 건너뜀
   그림: assets/play-clay/table (tools/out/newgames4/b1-table-bake.py 로 구움), 친구는 assets/pizza·assets/blocks 것
===================================================================== */
"use strict";
(function () {
  const U = KP.u;
  const D = "assets/play-clay/table/";
  // h: 키(--hz 배), ar: 가로/세로, dn: 탁자 위로 내려온 정도(키 비율 — 앞발을 탁자에 올림), eyes: [x, y](그림 비율), r: 눈꺼풀 폭(그림 폭 비율)
  const WHO = {
    bear: { src: "assets/blocks/f-bear-", poses: { wait: "peek", wow: "peek-wow", yum: "peek-wow" }, h: 1.2, ar: 340 / 300, dn: 0, eyes: [[0.365, 0.537], [0.638, 0.537]], r: 0.115, lid: "#8d5a3d" },
    elephant: { src: "assets/pizza/elephant-", poses: { wait: "wait", open: "open", wow: "wow", yum: D + "elephant-yum.webp" }, h: 1, ar: 480 / 372, dn: 0.12, eyes: [[0.38, 0.42], [0.66, 0.395]], r: 0.12, lid: "#84b0c5" },
    lion: { src: "assets/pizza/lion-", poses: { wait: "wait", open: "open", chew: "chew", full: "full", wow: "wow" }, h: 1.1, ar: 433 / 480, dn: 0.13, eyes: [[0.37, 0.53], [0.7, 0.495]], r: 0.132, lid: "#f0b843" },
  };
  KP.css("clayTable", `
    .stage.tbOn{--hz:21vh;background:#d9a066}
    @media (max-aspect-ratio:1/1){.stage.tbOn{--hz:13vh}}
    @media (max-height:500px){.stage.tbOn{--hz:19vh}}
    .tbOn>*{position:relative;z-index:1}
    .tbOn>.tb{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
    .tbWall{position:absolute;left:0;right:0;top:0;height:calc(var(--hz) + 2px);background-size:cover;background-position:50% 100%}
    .tbWood{position:absolute;left:0;right:0;top:var(--hz);bottom:0;background-size:cover;background-position:50% 0;border-top:5px solid #f3cf98}
    .tbFr{position:absolute;left:50%;top:calc(var(--hz) * (1 - var(--fh) * (1 - var(--dn))));height:calc(var(--hz) * var(--fh));width:calc(var(--hz) * var(--fh) * var(--ar));margin-left:calc(var(--hz) * var(--fh) * var(--ar) / -2);transition:left .35s}
    .tbIn{position:absolute;inset:0;transform-origin:50% 100%;animation:tbBr 3.6s ease-in-out infinite}
    .tbIn img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
    .tbIn img.on{visibility:visible}
    .tbIn i{position:absolute;border-radius:50%;opacity:0;border-bottom:3px solid rgba(60,30,15,.75);animation:tbLid 4.7s step-end infinite}
    .tbFr:not([data-p="wait"]) i{display:none}
    /* 앞발을 탁자에 올리지 않은 자세는 탁자 뒤에서 잘라 보임 */
    .tbFr[data-p="wow"] img,.tbFr[data-p="yum"] img,.tbFr[data-p="full"] img{clip-path:inset(0 0 calc(var(--dn) * 100%) 0)}
    .tbFr[data-p="full"] .tbIn{animation:tbFull .9s cubic-bezier(.3,1.6,.5,1) forwards}
    @keyframes tbBr{50%{transform:scale(1.006,1.022)}}
    @keyframes tbLid{0%{opacity:0}93%{opacity:1}96.5%{opacity:0}}
    @keyframes tbFull{0%{transform:none}35%{transform:scale(1.26,.94)}100%{transform:scale(1.16,1)}}
    /* 물건이 닿은 자리 그림자 (빛은 왼쪽 위 → 오른쪽 아래로 조금) */
    .tbSh::after{content:"";position:absolute;z-index:-1;left:12%;right:2%;bottom:var(--sb,-3%);height:20%;background:radial-gradient(closest-side,rgba(60,35,15,.42),rgba(60,35,15,.2) 60%,rgba(60,35,15,0))}
    .tbSq{animation:tbSq .32s}
    @keyframes tbSq{0%{transform:scale(1.13,.84)}45%{transform:translateY(-9%) scale(.95,1.07)}75%{transform:scale(1.04,.96)}}
    /* 점토 숫자 카드 — 글자는 단색으로 또렷하게 */
    .tbOn .choice.num{background:url(${D}card.webp) 0 0/100% 100% no-repeat;border-radius:28px;color:#1c5fb0;padding:4px 10px 14px;box-shadow:5px 9px 12px rgba(60,35,15,.3)}
    .tbOn .choice.num.right{background-image:url(${D}card-ok.webp);color:#17703a}
    .tbOn .choice.num:active{transform:translateY(4px) scale(.94);box-shadow:2px 4px 6px rgba(60,35,15,.3)}
    .tbOn .choice{transition:transform .08s}
    @media (max-aspect-ratio:1/1){.tbOn .choice.num{min-width:min(84px,19.4vw);min-height:min(84px,19.4vw)}.tbOn .qAns{gap:clamp(6px,2.2vw,22px);padding-left:4px;padding-right:4px}}
    @media (min-width:700px) and (max-aspect-ratio:1/1){.tbOn .choice.num{min-width:120px;min-height:120px}}
  `);
  KP.clayTable = function (ctx, o) {
    const w = WHO[o.who];
    const st = ctx.stage;
    st.classList.add("tbOn");
    const tb = U.el("div", "tb");
    const wall = U.el("div", "tbWall"),
      wood = U.el("div", "tbWood"),
      fr = U.el("div", "tbFr"),
      inn = U.el("div", "tbIn");
    wall.style.backgroundImage = "url(" + D + "wall-" + o.skin + ".webp)";
    wood.style.backgroundImage = "url(" + D + "wood-" + o.skin + ".webp)";
    fr.style.setProperty("--fh", w.h);
    fr.style.setProperty("--ar", w.ar);
    fr.style.setProperty("--dn", w.dn);
    const im = {};
    Object.keys(w.poses).forEach((k) => {
      im[k] = U.el("img");
      im[k].src = w.poses[k].includes("/") ? w.poses[k] : w.src + w.poses[k] + ".webp";
      im[k].alt = "";
      im[k].draggable = false;
      inn.appendChild(im[k]);
    });
    w.eyes.forEach(([x, y]) => {
      const l = U.el("i");
      const rh = w.r * w.ar; // 그림 높이 기준 지름
      Object.assign(l.style, { left: (x - w.r / 2) * 100 + "%", top: (y - rh / 2) * 100 + "%", width: w.r * 100 + "%", height: rh * 100 + "%", background: w.lid });
      inn.appendChild(l);
    });
    fr.appendChild(inn);
    tb.append(wall, wood, fr);
    st.prepend(tb);
    const T = {
      el: fr,
      pose(k) {
        Object.keys(im).forEach((n) => im[n].classList.toggle("on", n === k));
        fr.dataset.p = k;
      },
      hop: () => U.replay(fr, "tbSq"),
      long: (n) => n === 1 || n % 3 === 0,
      /** at(ms, fn): 이 장면의 예약, wait(ms, from): 끝까지 기다리기 — from(ms) 뒤부터는 판을 누르면 남은 예약을 지우고 바로 끝 */
      scene() {
        const ts = [],
          sess = ctx._session;
        return {
          at: (ms, fn) => ts.push(ctx.after(ms, fn)),
          wait: (ms, from = 350) =>
            new Promise((res) => {
              const end = () => {
                st.removeEventListener("pointerdown", end);
                if (ctx._session !== sess || !ctx._active) return; // 나갔다 다시 들어왔으면 옛 장면은 버림
                ts.forEach(ctx.cancel);
                res();
              };
              ts.push(ctx.after(from, () => st.addEventListener("pointerdown", end)), ctx.after(ms, end));
            }),
        };
      },
      at(x, y) {
        const r = fr.getBoundingClientRect();
        return { x: r.left + r.width * x, y: r.top + r.height * y, w: r.width, h: r.height };
      },
      mv(el, frames, a) {
        if (el && el.animate) return el.animate(frames, { duration: a.ms, delay: a.delay || 0, easing: a.ease || "linear", fill: "forwards" });
      },
      fly(el, to, a = {}) {
        const r = el.getBoundingClientRect();
        const dx = Math.round(to.x - r.left - r.width / 2),
          dy = Math.round(to.y - r.top - r.height / 2);
        const s = a.scale == null ? 1 : a.scale,
          rot = a.rot || 0;
        const f = (k, up) => "translate(" + dx * k + "px," + (dy * k - up) + "px) rotate(" + rot * k + "deg) scale(" + (1 + (s - 1) * k) + ")";
        const arc = a.arc == null ? 60 : a.arc;
        const frames = [0, 0.25, 0.5, 0.75, 1].map((k) => ({ transform: f(k, arc * 4 * k * (1 - k)), opacity: 1 }));
        if (a.fade) frames.push({ transform: f(1, 0), opacity: 0 }), frames.forEach((q, i) => (q.offset = i < 5 ? i * 0.235 : 1));
        return T.mv(el, frames, { ms: a.ms || 420, delay: a.delay });
      },
    };
    T.pose("wait");
    return T;
  };
})();
