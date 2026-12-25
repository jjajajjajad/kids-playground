/* 과일 받기·풍선 놀이가 함께 쓰는 점토 도구 (2026-12-25)
   - KP.toy.paint(img, [색, 밝은색, 어두운색]) : 크림색 점토 풍선(assets/balloon/balloon.webp)을 물들여 img 에 넣음.
     색마다 한 번만 만들어 두고(작은 그림 주소) 다음부터는 같은 그림을 다시 씀. 몸통 가운데 밝기 = 준 색 그대로
   - KP.toy.friend("bear") : 앉아 있는 점토 친구(assets/blocks/f-*). 숨쉬고 깜빡임. 돌려주는 요소에 .cheer(ms)
   - KP.toy.poke(ctx, 놀이판, {skip, friends, nudge, off}) : 빈 곳을 눌러도 작은 고리·톡 소리, 친구를 누르면 폴짝 (놀이 폴더 여러 놀이가 함께 씀) */
"use strict";
(function () {
  const U = KP.u;
  KP.css("toy", `
    .ty-ball{position:absolute;left:-3.3%;top:0;width:106.6%;height:auto;aspect-ratio:260/400;display:block;pointer-events:none;-webkit-user-drag:none}
    .ty-ball.plain{height:auto;aspect-ratio:1/1.05;border-radius:50%;background:radial-gradient(circle at 36% 28%,var(--l),var(--c) 42%,var(--d) 105%)}
    .ty-f{position:absolute;width:var(--fs);height:var(--fs);pointer-events:none}
    .ty-f::before{content:"";position:absolute;left:14%;top:89%;width:84%;height:15%;border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.38),rgba(60,35,15,.2) 60%,transparent)}
    .ty-in,.ty-in img{position:absolute;left:0;top:0;width:100%;height:100%}
    .ty-in{transform-origin:50% 98%;animation:ty-breath 3.6s ease-in-out infinite}
    @keyframes ty-breath{50%{transform:scale(1.012,.982)}}
    .ty-in .w{opacity:0}
    .ty-f.on .ty-in .w{opacity:1}
    .ty-f.on .ty-in .s,.ty-f.on .ty-lid{visibility:hidden}
    .ty-f.on{animation:ty-hop .5s cubic-bezier(.3,.6,.4,1)}
    .ty-f.on2{animation-name:ty-hop2}
    @keyframes ty-hop{0%{transform:scale(1.08,.9)}35%{transform:translateY(-16%) scale(.96,1.05)}70%{transform:scale(1.07,.93)}}
    @keyframes ty-hop2{0%{transform:scale(1.08,.9)}35%{transform:translateY(-16%) scale(.96,1.05)}70%{transform:scale(1.07,.93)}}
    .ty-lid{position:absolute;opacity:0;animation:ty-blink 4.3s step-end infinite}
    .ty-lid::after{content:"";position:absolute;left:12%;right:12%;top:20%;height:52%;box-sizing:border-box;border-radius:50%;border-bottom:calc(var(--fs)*.013) solid #3a2216}
    @keyframes ty-blink{0%{opacity:0}94%{opacity:1}97.5%{opacity:0}}
    @media (prefers-reduced-motion:reduce){.ty-in,.ty-lid{animation:none}}
    /* 빈 곳 콕(KP.toy.poke): 낱개 속성(scale·rotate)만 움직여서, transform 으로 자리 잡은 물건에도 그대로 얹힘 */
    .ty-pkHop{animation:ty-pkHop .42s cubic-bezier(.3,.6,.4,1)}
    .ty-pkHop2{animation:ty-pkHop2 .42s cubic-bezier(.3,.6,.4,1)}
    @keyframes ty-pkHop{0%{scale:1.1 .9}40%{scale:.95 1.07;translate:0 -6%}75%{scale:1.05 .95}}
    @keyframes ty-pkHop2{0%{scale:1.1 .9}40%{scale:.95 1.07;translate:0 -6%}75%{scale:1.05 .95}}
    .ty-pkNud{animation:ty-pkNud .5s ease-in-out}
    .ty-pkNud2{animation:ty-pkNud2 .5s ease-in-out}
    @keyframes ty-pkNud{20%{rotate:-7deg;scale:1.08}50%{rotate:6deg;scale:1.1}80%{rotate:-3deg}}
    @keyframes ty-pkNud2{20%{rotate:-7deg;scale:1.08}50%{rotate:6deg;scale:1.1}80%{rotate:-3deg}}
    /* 옛 아이패드(iOS 14.5 미만)는 낱개 속성(scale·rotate)을 모름 → transform 으로 같은 움직임(T), 이미 transform 으로 자리 잡은 물건은 밝기만 깜빡(F) */
    .ty-pkHopT{animation:ty-pkHopT .42s cubic-bezier(.3,.6,.4,1)}
    .ty-pkHopT2{animation:ty-pkHopT2 .42s cubic-bezier(.3,.6,.4,1)}
    @keyframes ty-pkHopT{0%{transform:scale(1.1,.9)}40%{transform:translateY(-6%) scale(.95,1.07)}75%{transform:scale(1.05,.95)}}
    @keyframes ty-pkHopT2{0%{transform:scale(1.1,.9)}40%{transform:translateY(-6%) scale(.95,1.07)}75%{transform:scale(1.05,.95)}}
    .ty-pkNudT{animation:ty-pkNudT .5s ease-in-out}
    .ty-pkNudT2{animation:ty-pkNudT2 .5s ease-in-out}
    @keyframes ty-pkNudT{20%{transform:rotate(-7deg) scale(1.08)}50%{transform:rotate(6deg) scale(1.1)}80%{transform:rotate(-3deg)}}
    @keyframes ty-pkNudT2{20%{transform:rotate(-7deg) scale(1.08)}50%{transform:rotate(6deg) scale(1.1)}80%{transform:rotate(-3deg)}}
    .ty-pkHopF,.ty-pkNudF{animation:ty-pkF .45s ease-in-out}
    .ty-pkHopF2,.ty-pkNudF2{animation:ty-pkF2 .45s ease-in-out}
    @keyframes ty-pkF{30%{filter:brightness(1.3)}60%{filter:brightness(.92)}}
    @keyframes ty-pkF2{30%{filter:brightness(1.3)}60%{filter:brightness(.92)}}
  `);

  /* ---------- 풍선 물들이기 ---------- */
  const SRC = "assets/balloon/balloon.webp";
  const REF = 199; // 크림색 점토 풍선 몸통의 가운데 밝기(초록 값) — 이 밝기가 '준 색 그대로'
  let base = null; // Promise<ImageData>
  const load = () =>
    base ||
    (base = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas");
        cv.width = im.naturalWidth;
        cv.height = im.naturalHeight;
        const g = cv.getContext("2d");
        g.drawImage(im, 0, 0);
        res(g.getImageData(0, 0, cv.width, cv.height));
      };
      im.onerror = () => ((base = null), rej(new Error("balloon")));
      im.src = SRC;
    }));
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const made = {}; // 색 → Promise<주소>
  const tint = (col) => {
    const k = col[0];
    if (made[k]) return made[k];
    const p = load().then((src) => {
      const c = rgb(col[0]), l = rgb(col[1]), d = rgb(col[2]);
      const lut = [0, 1, 2].map((i) => {
        const t = new Uint8ClampedArray(256);
        for (let v = 0; v < 256; v++) {
          const r = v / REF;
          t[v] = r < 1 ? c[i] + (d[i] - c[i]) * Math.min(1, ((1 - r) / 0.3) * 0.8) : c[i] + (l[i] - c[i]) * Math.min(1, ((r - 1) / 0.17) * 0.5);
        }
        return t;
      });
      const cv = document.createElement("canvas");
      cv.width = src.width;
      cv.height = src.height;
      const g = cv.getContext("2d"),
        out = g.createImageData(src.width, src.height),
        a = src.data,
        b = out.data;
      for (let i = 0; i < a.length; i += 4) {
        const v = a[i + 1];
        b[i] = lut[0][v];
        b[i + 1] = lut[1][v];
        b[i + 2] = lut[2][v];
        b[i + 3] = a[i + 3];
      }
      g.putImageData(out, 0, 0);
      return new Promise((res) => cv.toBlob((bl) => res(bl ? URL.createObjectURL(bl) : cv.toDataURL())));
    });
    p.catch(() => delete made[k]);
    return (made[k] = p);
  };
  /* ---------- 앉은 친구 ---------- */
  // [왼눈 x, 오른눈 x, 눈 y, 반지름, 왼쪽 털색, 오른쪽 털색] — 340px 그림 기준
  const EYES = {
    bear: [125, 217, 131, 20, "#b77450", "#a46443"], cat: [127, 220, 156, 18, "#f9cd78", "#f3c670"], dog: [128, 219, 133, 20, "#eb9d60", "#d88d4e"],
    lion: [129, 216, 137, 19, "#fcbf4b", "#f9b53b"], pig: [121, 222, 155, 17, "#f5aaa3", "#f2a4a2"], rabbit: [125, 214, 159, 18, "#f3dbca", "#ebd6c5"],
  };
  // 이름만 다른 움직임 두 개를 번갈아 → 크기를 다시 재지 않고 처음부터. 끝나면 떼어 그 물건의 원래 움직임(둥실·숨쉬기)이 돌아오게
  let pkN = 0;
  // 낱개 속성(scale·rotate)을 아는 브라우저인가. 시험할 때는 KP.toy._solo = false 로 옛 기기 흉내
  const SOLO = () => (KP.toy._solo != null ? KP.toy._solo : !!(window.CSS && CSS.supports && CSS.supports("scale", "1.1") && CSS.supports("rotate", "5deg")));
  const PK = ["", "2", "T", "T2", "F", "F2"];
  const again = (el, a0) => {
    let a = a0;
    if (!SOLO()) {
      // transform 으로 자리 잡은 물건에 transform 움직임을 얹으면 자리가 튐 → 그런 물건은 밝기만
      let tf = "none";
      try {
        tf = getComputedStyle(el).transform || "none";
      } catch (e) {}
      const has = (k) => el.classList.contains(a0 + k) || el.classList.contains(a0 + k + "2");
      a = a0 + (has("T") ? "T" : has("F") ? "F" : tf === "none" || tf === "matrix(1, 0, 0, 1, 0, 0)" ? "T" : "F");
    }
    const c = pkN++ % 2 ? a + "2" : a;
    el.classList.remove(...PK.map((k) => a0 + k));
    el.classList.add(c);
    setTimeout(() => el.classList.remove(c), 560); // 소리 없는 뒷정리라 놀이를 나가도 끝까지 (ctx.after 는 나가면 취소 → 이름표가 남아 원래 움직임이 멈춤)
  };
  KP.toy = {
    tint,
    paint(img, col) {
      img.dataset.c = col[0];
      tint(col).then(
        (u) => img.dataset.c === col[0] && (img.src = u),
        () => img.classList.add("plain") // 그림을 못 읽으면 색만 칠한 풍선
      );
      return img;
    },
    ball(col, cls = "") {
      const im = U.el("img", "ty-ball " + cls);
      im.alt = "";
      im.draggable = false;
      return KP.toy.paint(im, col);
    },
    friend(k, cls = "") {
      const e = EYES[k],
        pc = (v) => (v / 3.4).toFixed(2) + "%";
      const lid = (x, col) => '<i class="ty-lid" style="left:' + pc(x - e[3]) + ";top:" + pc(e[2] - e[3]) + ";width:" + pc(e[3] * 2) + ";height:" + pc(e[3] * 2) + ";background:radial-gradient(closest-side," + col + ' 78%,transparent)"></i>';
      const src = "assets/blocks/f-" + k;
      const el = U.el("div", "ty-f " + cls, '<div class="ty-in"><img class="s" alt="" draggable="false" src="' + src + '.webp"><img class="w" alt="" draggable="false" src="' + src + '-wow.webp">' + lid(e[0], e[4]) + lid(e[1], e[5]) + "</div>");
      let n = 0;
      /** ms 동안 활짝 웃으며 폴짝 */
      el.cheer = (ctx, ms = 900) => {
        const me = ++n;
        el.classList.remove("on", "on2");
        el.classList.add("on");
        if (n % 2) el.classList.add("on2"); // 이름만 다른 움직임 → 크기를 다시 재지 않고 처음부터
        ctx.after(ms, () => me === n && el.classList.remove("on", "on2"));
      };
      /** 다시 들어올 때: 웃다가 멈춘 얼굴을 원래대로 */
      el.calm = () => (n++, el.classList.remove("on", "on2"));
      return el;
    },
    /** 빈 곳·친구를 콕 눌러도 반응이 있게 (2026-12-25 깊은 검토: 만 3세는 아무 데나 누름 — 반응이 없으면 고장으로 앎).
        host: 놀이판(position 이 잡힌 상자). 규칙·점수·틀림과는 상관없는 '닿았어요' 표시만.
        o.skip   : 놀이가 스스로 반응하는 것들의 선택자 (풍선·이빨·단추 …) — 여기서는 아무것도 안 함
        o.friends: () => [요소…] 눌리면 폴짝 뛰는 친구·소품 (el.cheer 가 있으면 그것을 부름)
        o.nudge  : () => 요소|[요소…] 빈 곳을 두 번째 누를 때부터 '이걸 눌러요' 하고 살짝 흔들 것
        o.off    : () => true 인 동안 쉼 (축하·장면 넘김 중) */
    /** 살짝 흔들기('이걸 눌러요') / hop=true 면 폴짝 — 낱개 속성만 써서 어떤 물건에도 얹힘 */
    nud(el, hop) {
      if (el && el.isConnected) again(el, hop ? "ty-pkHop" : "ty-pkNud");
    },
    poke(ctx, host, o = {}) {
      let last = 0,
        empty = 0;
      host.addEventListener("pointerdown", (e) => {
        if (o.off && o.off()) return;
        const t = e.target;
        if (o.skip && t.closest && t.closest(o.skip)) return void (empty = 0);
        const now = performance.now();
        if (now - last < 150) return;
        const fast = now - last < 450; // 연타 중이면 조각을 줄임 (저가 태블릿: 조각마다 층이 하나씩 생김)
        last = now;
        // 말(안내·칭찬·이어 세기)이 나오는 중에는 효과음을 작게 — 말이 묻히지 않게. (효과음은 말과 다른 길로 나가 말을 끊지는 않음)
        const talk = !!(KP.voice && KP.voice.busy && KP.voice.busy());
        // 방금 붙인 조각은 여기서 스스로 치움: pfx 는 ctx.after 로 치워서 놀이를 나가면 취소 → 조각이 놀이판에 남아 다시 열 때마다 DOM 이 늘었음
        const n0 = host.children.length;
        const sweep = (ms) => {
          const made = [...host.children].slice(n0).filter((c) => c.classList.contains("pfxP") || c.classList.contains("pfxRing"));
          setTimeout(() => made.forEach((c) => c.remove()), ms);
        };
        const r = host.getBoundingClientRect(),
          x = e.clientX - r.left,
          y = e.clientY - r.top;
        const fr = ((o.friends && o.friends()) || []).find((f) => {
          if (!f || !f.isConnected) return false;
          const q = f.getBoundingClientRect();
          return q.width > 0 && e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom;
        });
        if (fr) {
          if (fr.cheer) fr.cheer(ctx, 700);
          else again(fr, "ty-pkHop");
          KP.pfx.hearts(host, x, y - 10, fast ? 1 : 2, ctx);
          sweep(1300);
          if (talk) KP.audio.tone(260, { to: 420, dur: 0.1, vol: 0.05, type: "sine" });
          else KP.audio.sfx("boing");
          return;
        }
        KP.pfx.ring(host, x, y, o.color || "rgba(255,255,255,.95)", ctx, 58);
        KP.pfx.burst(host, x, y, "dust", fast ? 2 : 4, ctx);
        sweep(820);
        if (talk) KP.audio.tone(260, { to: 420, dur: 0.1, vol: 0.05, type: "sine" });
        else KP.pfx.sound("soft");
        if (++empty >= 2 && o.nudge) [].concat(o.nudge() || []).forEach((el) => el && el.isConnected && again(el, "ty-pkNud"));
      });
    },
    /** 처음 떠 있는 풍선이 앉은 친구와 겹치지 않게 옆으로 비킨 가로 자리 (w: 풍선 폭, W: 놀이판 폭) */
    beside(el, x, w, W) {
      const a = el.offsetLeft - w * 0.7,
        b = el.offsetLeft + el.offsetWidth + w * 0.7;
      if (x <= a || x >= b) return x;
      return el.offsetLeft > W / 2 ? U.randf(w * 0.6, a) : U.randf(b, Math.max(b, W - w * 0.6));
    },
  };
})();
