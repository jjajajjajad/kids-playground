/* 과일 받기·풍선 놀이가 함께 쓰는 점토 도구 (2026-12-25)
   - KP.toy.paint(img, [색, 밝은색, 어두운색]) : 크림색 점토 풍선(assets/balloon/balloon.webp)을 물들여 img 에 넣음.
     색마다 한 번만 만들어 두고(작은 그림 주소) 다음부터는 같은 그림을 다시 씀. 몸통 가운데 밝기 = 준 색 그대로
   - KP.toy.friend("bear") : 앉아 있는 점토 친구(assets/blocks/f-*). 숨쉬고 깜빡임. 돌려주는 요소에 .cheer(ms) */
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
    /** 처음 떠 있는 풍선이 앉은 친구와 겹치지 않게 옆으로 비킨 가로 자리 (w: 풍선 폭, W: 놀이판 폭) */
    beside(el, x, w, W) {
      const a = el.offsetLeft - w * 0.7,
        b = el.offsetLeft + el.offsetWidth + w * 0.7;
      if (x <= a || x >= b) return x;
      return el.offsetLeft > W / 2 ? U.randf(w * 0.6, a) : U.randf(b, Math.max(b, W - w * 0.6));
    },
  };
})();
