"use strict";
/* ---------- 점토 관객 (공용: drum·inst·piano·xylo) ----------
   const C = KP.clayCrowd(ctx, 붙일 곳, [["bear", "left:5%"], …])
   - C.hit(앞장설 번호?) 칠 때마다: 들썩. 자주 칠수록 신남이 쌓여 점점 크게 뛰고 만세, 가끔 한 명이 빙글 (1초쯤 쉬면 가라앉음)
   - C.beat(n) 반주 박자에 맞춰 까딱, C.sing(i, 신남) 한 명만 폴짝, C.cheer() 다 같이 파도 뛰기, C.reset()
   - C.no() 갸웃(틀린 음), C.swap() 한 자리에 다른 친구(판마다 조금 달라지게)
   - 인형을 콕 누르면 폴짝(뽀잉). 건반·악기·단추가 늘 인형보다 위에 있어 연주할 자리는 줄지 않음. 움직임은 transform 만, 배치를 다시 재지 않아 연주 반응이 늦어지지 않음
   - 높이는 놀이 CSS 의 --cw(인형 그림 한 변). 그림 assets/clay/pose: 발 자리가 위에서 92% */
KP.clayCrowd = function (ctx, host, list) {
  const U = KP.u,
    P = "assets/clay/pose/";
  KP.css("clayCrowd", `
    .cwd{position:absolute;width:var(--cw);height:var(--cw);margin-left:calc(var(--cw) / -2);pointer-events:auto;touch-action:none}
    .cwd img{pointer-events:none}
    .cwd::before{content:"";position:absolute;left:24%;right:18%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.45),rgba(60,30,15,0))}
    .cwd>div{position:absolute;inset:0;transform-origin:50% 92%;animation:cwBr 3.6s ease-in-out infinite;animation-delay:var(--d)}
    .cwd.on>div{animation-play-state:paused}
    .cwd>div>div{position:absolute;inset:0;transform-origin:50% 92%;will-change:transform}
    .cwd img{position:absolute;inset:0;width:100%;height:100%}
    .cwd img+img,.cwd.yay img{visibility:hidden}
    .cwd.yay img+img{visibility:visible}
    @keyframes cwBr{50%{transform:scale(1.008,1.022)}}
  `);
  const ds = list.map(([sp, css], i) => {
    const el = U.el("div", "cwd", '<div><div><img alt="" draggable="false" src="' + P + sp + '-stand.webp"><img alt="" draggable="false" src="' + P + sp + '-happy.webp"></div></div>');
    el.style.cssText = css + ";--d:" + -i * 0.7 + "s";
    host.appendChild(el);
    // 만세 그림은 처음 신날 때에야 보임 → 그 순간 여섯 장을 한꺼번에 푸느라 멈칫하지 않게 미리 풀어 둠
    U.$$("img", el).forEach((im) => im.decode && im.decode().catch(() => {}));
    el.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      if (KP.celebrating) return;
      KP.audio.unlock();
      KP.audio.sfx("boing");
      C.poke(i);
    });
    return { sp, el, inn: el.firstChild.firstChild, an: null, t: 0 };
  });
  let e = 0,
    last = 0,
    n = 0,
    calmT = 0;
  /** up: 뛰는 높이(키 비율 %), rot: 기울기, spin: 한 바퀴 */
  function hop(d, up, rot, ms, delay, spin) {
    if (!d || !d.inn.animate) return;
    const now = performance.now();
    if (now - d.t < 90) return; // 화음(여러 손가락)은 한 번만
    d.t = now;
    if (d.an) d.an.cancel();
    const r2 = spin ? 360 : 0;
    d.an = d.inn.animate(
      [
        { transform: "none" },
        { transform: "scale(1.07,.9)", offset: 0.16 },
        { transform: "translateY(" + -up + "%) rotate(" + (spin ? 180 : rot) + "deg) scale(.97,1.05)", offset: 0.5 },
        { transform: "rotate(" + r2 + "deg) scale(1.08,.9)", offset: 0.82 },
        { transform: "rotate(" + r2 + "deg)" },
      ],
      { duration: ms, delay: delay || 0, easing: "ease-in-out" }
    );
  }
  // 연주하는 동안은 숨쉬기를 멈춤 — 끊임없이 도는 움직임이 겹치면 저가 태블릿에서 누름 반응이 늦어짐.
  // 멈출 때 움직임을 없애지 않고 '일시 정지' + 인형 층은 늘 따로(will-change): 층을 만들었다 없앴다 하면 그때마다 다시 그려 다음 누름이 늦어짐
  let onT = 0,
    isOn = false;
  function awake() {
    if (!isOn) ds.forEach((d) => d.el.classList.add("on"));
    isOn = true;
    ctx.cancel(onT);
    onT = ctx.after(1500, rest);
  }
  function rest() {
    isOn = false;
    ds.forEach((d) => d.el.classList.remove("on"));
  }
  let isYay = false;
  const yay = (on) => on !== isYay && ((isYay = on), ds.forEach((d) => d.el.classList.toggle("yay", on)));
  function calm(ms) {
    ctx.cancel(calmT);
    calmT = ctx.after(ms, () => yay(false));
  }
  const C = {
    dolls: ds.map((d) => d.el),
    /** 지금 신남 0·1·2 */
    get lv() {
      const v = e * Math.exp(-(performance.now() - last) / 1400);
      return v < 2.2 ? 0 : v < 5 ? 1 : 2;
    },
    hit(lead) {
      const now = performance.now();
      e = Math.min(9, e * Math.exp(-(now - last) / 1400) + 1);
      last = now;
      n++;
      awake();
      const L = C.lv;
      if (L) {
        yay(true);
        calm(1100);
      }
      const spin = L === 2 && n % 12 === 0 ? U.rand(ds.length) : -1;
      if (lead != null) lead %= ds.length;
      ds.forEach((d, i) => {
        const odd = lead == null ? (i + n) % 2 : i !== lead;
        if (L ? i !== lead && (i + n) % 2 : odd) return; // 살살: 번갈아(또는 앞장선 하나만) 까딱, 신나게: 반씩 번갈아 펄쩍 (한 번에 움직이는 수도 줄임)
        hop(d, i === spin ? 34 : [lead == null ? 5 : 11, 13, 24][L] * (odd ? 0.6 : 1), (odd ? -1 : 1) * [3, 7, 11][L], i === spin ? 620 : 380, 0, i === spin);
      });
    },
    beat(k) {
      if (performance.now() - last < 260) return; // 방금 친 반응을 덮지 않음
      ds.forEach((d, i) => hop(d, (i + k) % 2 ? 3 : 7, (k % 2 ? 1 : -1) * 6, 360));
    },
    sing(i, big) {
      const d = ds[i % ds.length];
      if (big) yay(true), calm(1100);
      hop(d, big ? 20 : 11, i % 2 ? 7 : -7, 400);
    },
    poke(i) {
      const d = ds[i];
      d.t = 0;
      yay(true);
      calm(1100);
      hop(d, 22, i % 2 ? 9 : -9, 460);
    },
    no() {
      ds.forEach((d) => {
        if (!d.inn.animate) return;
        if (d.an) d.an.cancel();
        d.t = performance.now();
        d.an = d.inn.animate([{ transform: "none" }, { transform: "rotate(-11deg)", offset: 0.25 }, { transform: "rotate(-11deg)", offset: 0.6 }, { transform: "none" }], { duration: 700, easing: "ease-in-out" });
      });
    },
    swap() {
      const here = ds.map((d) => d.sp),
        sp = U.pick(["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"].filter((x) => !here.includes(x)));
      if (!sp) return;
      const d = U.pick(ds.filter((x) => !x.nu)),
        a = new Image(),
        b = new Image(),
        [i1, i2] = U.$$("img", d.el);
      ds.forEach((x) => (x.nu = x === d));
      d.sp = sp;
      let k = 0;
      a.onload = b.onload = () => {
        if (++k < 2) return; // 둘 다 준비된 뒤에 바꿔 빈 자리가 안 보이게
        i1.src = a.src;
        i2.src = b.src;
        d.t = 0;
        hop(d, 26, 0, 520);
      };
      a.src = P + sp + "-stand.webp";
      b.src = P + sp + "-happy.webp";
    },
    cheer() {
      yay(true);
      calm(2600);
      const s = U.rand(ds.length);
      ds.forEach((d, i) => ((d.t = 0), hop(d, i === s ? 40 : 28, i % 2 ? 9 : -9, i === s ? 760 : 520, i * 70, i === s)));
    },
    reset() {
      e = 0;
      ctx.cancel(calmT);
      ctx.cancel(onT);
      rest();
      yay(false);
    },
  };
  return C;
};
