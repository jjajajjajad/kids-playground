/* 자동 생성 — tools/build.js 묶음. 고치려면 원본(23개)을 고치고 다시 빌드 */

/* ==== js/games/play/_care.js ==== */
/* 생활 습관 놀이 공통 도우미 (KP.care) — 치카치카 양치(brush)·손 씻기(handwash)·동물 목욕(bath)·화장실(potty)
   - surface(ctx, host, o) : 문지르기 판. 얼룩(점) 목록을 손가락으로 문질러 지우고, 거품을 남기거나 지움.
       점 좌표는 '틀(frame)' 기준 0~1 이라 화면 크기가 바뀌어도 제자리에 다시 그려짐 (wipe.js 의 픽셀 지우기와 다름).
       점마다 문지른 거리(life)를 깎아서, 한 번 톡 누르기가 아니라 '문지르기'를 해야 지워짐.
       구역(zone)마다 85% 지우면 그 구역 완료 → 남은 얼룩은 스르륵.
       표면 마스크(선택, 목욕·손 씻기): S.setSkin(모양 캔버스) → 모양(알파) 안에서만 진흙·거품·물기가 생기고, 문지른 자리만 지워짐.
         층 3장(dirt·foam·wet)은 작은 캔버스(긴 변 300px 안팎)로 틀(frame)에 맞춰 늘려 그림 — 아이 원본 그림은 건드리지 않음.
         S.mode: foam(거품 남기고 진흙 지움) · unfoam(거품 씻김 + 물기 + 흘러내리는 거품) · dry(물기 닦음) · wet(물기만)
         skinFade(층)·skinFill(층)·skinAt(층,x,y)(점검용) · opt.el 을 주면 그 캔버스에 그림(예: 욕조 앞벽보다 뒤)
       care.shapeOf(그림, 폭, 높이) → 모양 캔버스 · care.ptsIn(모양, n, 깎기) → 모양 안 격자점(틀 0~1)
       o.pass: 문지르기가 꺼져 있을 때 판 캔버스가 터치를 막지 않음 (장면 속 물건을 직접 누르는 놀이)
   - routine(ctx, o) : 도구 줄(큰 버튼)로 순서대로 하기. mode 1 안내(정답 반짝) / 2 다음 할 일 고르기 / 3 혼자서.
       도구에 el 을 주면 버튼을 만들지 않고 그 요소(장면 속 수도꼭지·비누 펌프 …)를 누르게 함
       steps 의 also:[도구id] = 이것을 눌러도 맞음(예: 물 내리기 — 변기를 눌러도) · easy:{도구id: fn} / 도구의 easy: fn = 틀림으로 세지 않고 반응만
       틀림은 한 순서에 한 번만 셈(연타로 단계가 내려가지 않게). 두 번째부터는 할 일을 말해 주고 그 물건이 반짝
   - strip(ctx, host, 그림들, o) : 실제 화장실·세면대에 붙이는 '순서 그림 줄'. 끝난 것은 체크, 지금 할 것은 크게. 누르면 지금 할 일을 알려 줌
   - turn(id) / turnSeen(id, n) : 판마다 바뀌는 차례를 기억 (다음에 열면 이어서)
   - pop(host, x, y, 글자) : 둥실 떠오르는 짧은 글자 ("치카", "끙!", "퉤!")
   이 파일은 놀이를 등록하지 않음. 각 놀이의 setup 안에서만 쓰므로 파일 순서와 상관없음. */
"use strict";
(function (KP) {
  const U = KP.u;
  const care = (KP.care = {});

  /** 판마다 바뀌는 것(얼룩·간식·하마 색 …)의 차례를 기억 — 한 판만 하고 나가도 다음에 열면 이어지는 차례.
      저장은 숫자 하나(care:<놀이>:n = 다음에 할 차례). 없거나 깨진 값이면 처음부터 */
  care.turn = function (id) {
    const n = KP.store.get("care:" + id + ":n", 0);
    return Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0;
  };
  /** 이 차례를 시작함 → 다음에 열면 그다음 차례 (판 도중에 나가도 같은 것만 보지 않게) */
  care.turnSeen = function (id, n) {
    KP.store.set("care:" + id + ":n", n + 1);
  };

  care.css = function () {
    KP.css("care", `
      .kc-scene{flex:1;min-height:0;position:relative;margin:0 12px 10px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;user-select:none;-webkit-user-select:none}
      .kc-cv{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;z-index:5}
      .kc-tool{position:absolute;left:0;top:0;width:var(--ts,90px);height:var(--ts,90px);margin:calc(var(--ts,90px)*-.5) 0 0 calc(var(--ts,90px)*-.5);pointer-events:none;z-index:7;display:none;
        filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))}
      .kc-tool.on{display:block}
      .kc-tool .e,.kc-tool img{width:100%;height:100%;display:block;object-fit:contain}
      .kc-tool .kc-towel{width:100%;height:80%;margin-top:10%}
      .kc-bar{flex:0 0 auto;display:flex;justify-content:center;align-items:center;gap:clamp(6px,1.6vw,16px);padding:0 10px 10px;min-height:calc(clamp(64px,11vmin,100px) + 10px)}
      .kc-tb{position:relative;width:clamp(64px,11vmin,100px);height:clamp(64px,11vmin,100px);border-radius:22px;background:#fff;box-shadow:0 5px 0 rgba(0,0,0,.13);
        display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px;flex:0 0 auto}
      @media (orientation: landscape) and (max-height: 500px){
        .kc-stage{flex-direction:row}
        .kc-stage .kc-bar{display:grid;grid-template-columns:repeat(2,auto);align-content:center;padding:0 10px 10px 0;min-height:0;min-width:calc(clamp(64px,11vmin,100px) * 2 + 16px)}
      }
      .kc-tb .e{width:62%;height:62%}
      .kc-tb .kc-towel{width:62%;height:48%}
      .kc-tb span{font-size:clamp(12px,1.7vmin,16px);color:var(--ink2);line-height:1.1;margin-top:2px;white-space:nowrap}
      .kc-tb:active{transform:translateY(3px)}
      /* 반짝이는 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .kc-tb::after,.kc-ask .choice.kc-glowc::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 7px rgba(255,200,40,.75)}
      .kc-tb.glow{animation:none}
      .kc-tb.glow::after{animation:kc-glow 1.1s ease-in-out infinite alternate}
      @keyframes kc-glow{to{opacity:1}}
      .kc-bar.off .kc-tb{opacity:.55}
      .kc-towel{display:block;border-radius:12%;background:repeating-linear-gradient(90deg,#ff8fb1 0 18%,#ffd1df 18% 30%);box-shadow:inset 0 -18% 0 rgba(0,0,0,.08),inset 0 0 0 3px rgba(255,255,255,.6)}
      .kc-pop{position:absolute;z-index:8;pointer-events:none;white-space:nowrap;font-size:clamp(24px,4.4vmin,44px);color:#fff;-webkit-text-stroke:0;
        text-shadow:0 3px 0 rgba(0,0,0,.25),0 0 8px rgba(0,0,0,.15);transform:translate(-50%,-50%);animation:kc-pop 1.1s ease-out forwards}
      .kc-pop.big{font-size:clamp(40px,8vmin,80px)}
      @keyframes kc-pop{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}20%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-160%) scale(1)}}
      .kc-zone{position:absolute;z-index:6;pointer-events:none;border-radius:16px;border:4px dashed rgba(255,255,255,.95);box-shadow:0 0 0 5px rgba(255,205,60,.55);opacity:0;transition:opacity .3s}
      /* 구역 빛 고리: 얇은 고리(::before)와 굵은 고리(::after)를 따로 그려 두고 서로 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임).
         inset:-4px = 점선 테두리 두께만큼 밖 → 예전 box-shadow 와 같은 자리 */
      .kc-zone::before,.kc-zone::after{content:"";position:absolute;inset:-4px;border-radius:inherit;pointer-events:none;opacity:0}
      .kc-zone::before{box-shadow:0 0 0 3px rgba(255,205,60,.35)}
      .kc-zone::after{box-shadow:0 0 0 9px rgba(255,205,60,.75)}
      .kc-zone.on{opacity:1;box-shadow:none;animation:none}
      .kc-zone.on::before{animation:kc-zoneA 1.3s ease-in-out infinite alternate}
      .kc-zone.on::after{animation:kc-zone 1.3s ease-in-out infinite alternate}
      @keyframes kc-zoneA{from{opacity:1}to{opacity:0}}
      @keyframes kc-zone{from{opacity:0}to{opacity:1}}
      /* 순서 그림 줄 */
      .kc-seq{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:clamp(3px,.8vmin,8px);padding:5px clamp(6px,1.2vmin,12px);min-height:64px;border-radius:24px;
        background:rgba(255,252,244,.86);box-shadow:0 3px 0 rgba(90,70,40,.16);cursor:pointer;touch-action:manipulation;transition:opacity .3s;box-sizing:border-box}
      @media (orientation: landscape) and (max-height: 500px){.kc-seq{pointer-events:none}} /* 납작한 폰: 수도꼭지 위에 겹쳐서 누름은 아래 물건으로 */
      .kc-seq span{position:relative;width:clamp(42px,7.4vmin,60px);height:clamp(42px,7.4vmin,60px);border-radius:16px;background:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 auto;opacity:.62;transition:transform .3s,opacity .3s}
      .kc-seq span .e,.kc-seq span img{width:74%;height:74%;object-fit:contain;display:block;pointer-events:none}
      .kc-seq span.now{opacity:1;transform:scale(1.1);box-shadow:0 0 0 4px #ffc93c}
      .kc-seq span.done{opacity:1;background:#e2f8de}
      .kc-seq span.done::after{content:"";position:absolute;right:-3px;bottom:-3px;width:38%;height:38%;border-radius:50%;background:#35b56a;box-shadow:0 0 0 2px #fff}
      .kc-seq span.done::before{content:"";position:absolute;right:calc(-3px + 13%);bottom:calc(-3px + 13%);width:7%;height:15%;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(42deg);z-index:1}
      .kc-seq span.q>*{visibility:hidden}
      .kc-seq span.q{background:rgba(255,255,255,.7);box-shadow:inset 0 0 0 3px rgba(150,130,100,.28)}
      .kc-ask{position:absolute;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.35)}
      .kc-ask .qAns{gap:clamp(10px,2vw,22px)}
      .kc-ask .choice{width:clamp(92px,17vmin,150px);height:clamp(92px,17vmin,150px)}
      .kc-ask .choice .e{width:70%;height:70%}
      .kc-ask .choice.kc-glowc{animation:none;position:relative;box-shadow:0 5px 0 rgba(0,0,0,.13)}
      .kc-ask .choice.kc-glowc::after{animation:kc-glow 1.1s ease-in-out infinite alternate}
    `);
  };

  /** 둥실 떠오르는 짧은 글자 */
  care.pop = function (ctx, host, x, y, txt, big) {
    const e = U.el("div", "kc-pop" + (big ? " big" : ""), KP.E(txt));
    e.style.left = x + "px";
    e.style.top = y + "px";
    host.appendChild(e);
    setTimeout(() => e.remove(), 1200); // 소리 없는 뒷정리라 놀이를 나가도 끝까지 (ctx.after 는 나가면 취소 → 글자가 놀이판에 남아 다시 열 때마다 DOM 이 늘었음: 목욕 +1)
    return e;
  };

  /** 순서 그림 줄: pics = 그림 html 들. o.hidden: 아직 안 한 것은 빈칸(3단계 — 해낸 것만 채워짐) · o.onTap: 누르면(false 를 돌려주면 지금 안내를 다시 읽음)
      돌려줌 {el, at(i)} — at(i): i 앞은 끝남, i 는 지금 */
  care.strip = function (ctx, host, pics, o = {}) {
    host.querySelectorAll(".kc-seq").forEach((e) => e.remove());
    const el = U.el("div", "kc-seq", pics.map((h) => "<span>" + h + "</span>").join(""));
    el.setAttribute("aria-label", "순서 그림");
    host.appendChild(el);
    // 순서 그림 줄을 거듭 눌러도 읽고 있는 안내를 처음부터 다시 하지 않음 (1초마다 누르면 안내가 끝까지 안 나왔음 — 진짜 음성으로 확인)
    el.addEventListener("click", () => (KP.audio.unlock(), U.replay(el, "bump"), o.onTap && o.onTap() === false && ctx.instr && !(KP.voice.busy() && Date.now() - (el._saidAt || 0) < 4000) && (el._saidAt = Date.now()) && KP.voice.say(ctx.instr.replace(/\p{Extended_Pictographic}|️/gu, ""))));
    const T = { el, i: -1 };
    T.at = (i) => {
      T.i = i;
      [...el.children].forEach((c, k) => {
        c.classList.toggle("done", k < i);
        c.classList.toggle("now", k === i);
        c.classList.toggle("q", !!o.hidden && k >= i);
      });
    };
    T.at(0);
    return T;
  };

  /** 그림(이모지)의 실제 모양 안쪽 격자점 → 틀 기준 0~1 좌표 [{x,y}] (그림이 아직 안 불렸으면 둥근 모양으로) */
  care.maskPts = function (em, n = 16, inset = 0) {
    const N = 48,
      out = [];
    let mask = null;
    try {
      const c = document.createElement("canvas");
      c.width = c.height = N;
      const g = c.getContext("2d");
      KP.drawE(g, em, N / 2, N / 2, N);
      mask = g.getImageData(0, 0, N, N).data;
      let any = false;
      for (let i = 3; i < mask.length; i += 4)
        if (mask[i] > 60) {
          any = true;
          break;
        }
      if (!any) mask = null;
    } catch (e) {
      mask = null;
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          v = (j + 0.5) / n;
        let inside;
        if (mask) {
          const px = Math.min(N - 1, Math.floor(u * N)),
            py = Math.min(N - 1, Math.floor(v * N));
          inside = mask[(py * N + px) * 4 + 3] > 120;
        } else inside = (u - 0.5) ** 2 + (v - 0.5) ** 2 < 0.2;
        if (inside && u > inset && u < 1 - inset && v > inset && v < 1 - inset) out.push({ x: u, y: v });
      }
    return out;
  };

  const mkCv = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h || w));
    return c;
  };
  /** 모양 캔버스: 그림(img·canvas)을 w×h 에 꽉 채워 그린 알파 (반투명 가장자리는 또렷하게) */
  care.shapeOf = function (img, w, h) {
    const c = mkCv(w, h), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    care.hardAlpha(c);
    return c;
  };
  /** 알파를 또렷하게 (그림자·반투명 가장자리 빼기) — 흰색 + 알파(0/255, 경계 1칸만 중간) */
  care.hardAlpha = function (c, cut = 150) {
    const g = c.getContext("2d", { willReadFrequently: true });
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = a >= cut ? 255 : a > cut - 40 ? (a - cut + 40) * 6 : 0;
    }
    g.putImageData(id, 0, 0);
    return c;
  };
  /** 격자점 가운데 서로 겹치지 않게 n 개 (a: 틀 가로÷세로) — 진흙·세균이 한곳에 뭉치지 않게 */
  care.spread = function (pts, n, a = 1, gap0 = 0.24) {
    const all = U.shuffle(pts.slice()), got = [];
    for (let gap = gap0; got.length < n && gap > 0.02; gap -= 0.04)
      for (const p of all) if (got.length < n && !got.includes(p) && got.every((q) => Math.hypot(p.x - q.x, (p.y - q.y) / a) > gap)) got.push(p);
    return got;
  };
  /** 모양 안 격자점 (틀 0~1) — erode: 가장자리에서 이만큼(틀 너비 비율) 안쪽만 */
  care.ptsIn = function (shape, n = 10, erode = 0) {
    const w = shape.width, h = shape.height;
    const d = shape.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const on = (u, v) => {
      const x = Math.floor(u * w), y = Math.floor(v * h);
      return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128;
    };
    const e = erode, ev = (erode * w) / h, out = [];
    const ny = Math.max(2, Math.round((n * h) / w));
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, v = (j + 0.5) / ny;
        if (on(u, v) && (!e || (on(u - e, v) && on(u + e, v) && on(u, v - ev) && on(u, v + ev)))) out.push({ x: u, y: v });
      }
    return out;
  };
  // 붓 모양 (한 번만): 부드러운 동그라미 · 거품 한 덩이
  let BRUSH = null,
    WETB = null,
    FOAMS = null;
  const WETC = "95,160,225"; // 물기 색 (반투명으로 겹침)
  const wetBrush = () => {
    if (WETB) return WETB;
    const c = mkCv(64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    // 물방울 하나: 가운데 맑고 가장자리 푸른 테
    gr.addColorStop(0, "rgba(255,255,255,.3)");
    gr.addColorStop(0.66, "rgba(190,225,250,.4)");
    gr.addColorStop(0.86, "rgba(" + WETC + ",.7)");
    gr.addColorStop(1, "rgba(" + WETC + ",0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return (WETB = c);
  };
  const brush = () => {
    if (BRUSH) return BRUSH;
    const c = mkCv(64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(0,0,0,1)");
    gr.addColorStop(0.55, "rgba(0,0,0,.9)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return (BRUSH = c);
  };
  /** 거품 덩이 그림 3가지 (작은 비눗방울 여러 개, 점토처럼 몽글) */
  const foams = () => {
    if (FOAMS) return FOAMS;
    FOAMS = [];
    for (let k = 0; k < 3; k++) {
      const S = 72, c = mkCv(S), g = c.getContext("2d");
      let a = 7 + k * 13;
      const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
      const bs = [];
      for (let i = 0; i < 9; i++) {
        const ang = rnd() * 6.28, dd = rnd() * S * 0.26;
        bs.push([S / 2 + Math.cos(ang) * dd, S / 2 + Math.sin(ang) * dd, S * (0.09 + rnd() * 0.11)]);
      }
      bs.sort((p, q) => p[1] - q[1]);
      for (const [x, y, r] of bs) {
        const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
        gr.addColorStop(0, "#ffffff");
        gr.addColorStop(0.7, "#f4f8ff");
        gr.addColorStop(1, "#d6e6f7");
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, 6.283);
        g.fill();
        g.strokeStyle = "rgba(150,190,230,.55)";
        g.lineWidth = Math.max(1, r * 0.1);
        g.stroke();
        g.fillStyle = "rgba(255,255,255,.95)";
        g.beginPath();
        g.arc(x - r * 0.38, y - r * 0.38, r * 0.2, 0, 6.283);
        g.fill();
      }
      FOAMS.push(c);
    }
    return FOAMS;
  };

  /* ---------------- 문지르기 판 ---------------- */
  care.surface = function (ctx, host, o = {}) {
    const cv = U.el("canvas", "kc-cv"),
      g = cv.getContext("2d");
    const toolEl = U.el("div", "kc-tool");
    host.append(cv, toolEl);
    const S = {
      cv,
      toolEl,
      frame: o.frame || (() => { const hs = KP.u.sizeOf(host); return { x: 0, y: 0, w: hs.cw, h: hs.ch }; }),
      spots: [],
      foam: [],
      parts: [],
      zones: {},
      radius: 0.07, // 문지르개 반지름 (틀 너비 비율)
      need: 0.85, // 구역 완료 비율
      on: false,
      mode: {},
      sound: o.sound || (() => KP.audio.sfx("rub")),
      onZone: null,
      onAll: null,
      onRub: null,
      lastRub: 0,
      rubbed: 0, // 이번 판 문지른 거리(px)
      maxParts: 240, // 반짝이·물방울 최대 개수
      skin: null, // 표면 마스크 (setSkin)
    };
    let W = 0,
      H = 0,
      dpr = 1,
      sess = -1,
      t = 0;
    function fit() {
      const hs = KP.u.sizeOf(host), // 매 장면 재지 않고 크기가 바뀔 때만 (매번 재면 배치를 억지로 다시 계산)
        w = hs.cw,
        h = hs.ch,
        // 큰 화면에서는 배율을 낮춤(약 160만 점까지) — 태블릿 배율 2 에서 판 한 장이 11MB → 6MB, 매 장면 지우고 올리는 양도 그만큼 줄어듦
        d = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1.6e6 / Math.max(1, w * h))));
      if (w === W && h === H && d === dpr) return;
      W = w;
      H = h;
      dpr = d;
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
    }
    S.setTool = (html, size) => {
      toolEl.innerHTML = html;
      if (size) toolEl.style.setProperty("--ts", Math.round(size) + "px");
    };
    /** 판 비우기 (keepFoam: 거품은 남김 — 손 씻기·목욕에서 다음 동작으로 넘어갈 때) */
    S.reset = (keepFoam) => {
      S.spots = [];
      if (!keepFoam) S.foam = [];
      S.onZone = S.onAll = S.onRub = null;
      S.zones = {};
      S.on = false;
      S.rubbed = 0;
      toolEl.classList.remove("on");
    };
    /** 점 추가: {x,y(틀 0~1), r(틀 너비 비율), need(문지를 거리 = R 의 몇 배), zone, draw(g,px,py,pr,life,t)} */
    S.add = (list) => {
      for (const s of list) {
        s.life = 1;
        s.fade = false;
        s.zone = s.zone || "all";
        s.need = s.need || 2;
        s.r = s.r || 0;
        s.seed = s.seed || Math.random();
        S.spots.push(s);
        const z = (S.zones[s.zone] = S.zones[s.zone] || { total: 0, clean: 0, done: false });
        z.total++;
      }
    };
    S.prog = (zone) => {
      const z = S.zones[zone];
      return z ? (z.total ? z.clean / z.total : 1) : 1;
    };
    S.leftZones = () => Object.keys(S.zones).filter((k) => !S.zones[k].done);
    /** 남은 구역 중 가장 덜 닦인 곳 */
    S.leastZone = () => {
      let best = null,
        bp = 2;
      for (const k of S.leftZones()) {
        const p = S.prog(k);
        if (p < bp) {
          bp = p;
          best = k;
        }
      }
      return best;
    };
    /** 한 구역을 끝냄 (남은 얼룩은 스르륵) */
    S.finishZone = (k) => {
      const z = S.zones[k];
      if (!z || z.done) return;
      z.done = true;
      for (const s of S.spots) if (s.zone === k && s.life > 0) s.fade = true;
      S.onZone && S.onZone(k);
      if (!S.leftZones().length && S.onAll) {
        const f = S.onAll;
        S.onAll = null;
        f();
      }
    };
    S.clearFoam = () => S.foam.forEach((b) => (b.fade = true));
    S.clearSpots = () => S.spots.forEach((s) => s.life > 0 && (s.fade = true));
    /** 거품 하나 (틀 0~1 좌표) */
    S.bubble = (x, y, r) => {
      S.foam.push({ x, y, r, life: 1, fade: false, wob: Math.random() * 6 });
      if (S.foam.length > 420) S.foam.shift();
    };
    /** 반짝이·물방울 (화면 px 좌표) */
    S.burst = (x, y, n, kind = "star", spread = 1) => {
      const cols = kind === "drop" ? ["#7cc8ff", "#a8dcff", "#5fb4f5", "#ffffff"] : ["#ffd54a", "#ff9ed2", "#8fe0ff", "#ffffff", "#b6ff9c"];
      n = Math.min(n, S.maxParts - S.parts.length); // 저가 기기: 한꺼번에 너무 많이 그리지 않게
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28,
          sp = (60 + Math.random() * 220) * spread;
        S.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80 * spread, life: 1, s: 3 + Math.random() * 6, c: U.pick(cols), kind });
      }
    };
    const toPx = (F, s) => [F.x + s.x * F.w, F.y + s.y * F.h];

    /* ---------- 표면 마스크 (문지른 자리만) ---------- */
    const GN = 16; // 거품이 있는 곳 대략 기록 (흘러내리는 거품용)
    /** 모양(shape 캔버스 = 틀 전체)으로 새 표면. opt.el: 그릴 캔버스(없으면 판 캔버스) */
    S.setSkin = (shape, opt = {}) => {
      const w = shape.width, h = shape.height;
      // 층은 그래픽 가속 캔버스로 (매 장면 화면에 늘려 그림 — 저가 기기에서 읽기 전용 캔버스면 매번 다시 올려야 해서 느림)
      const L = {};
      for (const k of ["dirt", "foam", "wet"]) {
        const c = mkCv(w, h);
        L[k] = { c, g: c.getContext("2d"), a: 1, fade: false };
      }
      const sk = { shape, w, h, L, el: opt.el || null, eg: opt.el ? opt.el.getContext("2d") : null, grid: new Uint8Array(GN * GN), drips: [], acc: 0 };
      S.skin = sk;
      S.dirty = true;
      return sk;
    };
    S.dropSkin = () => {
      const sk = S.skin;
      S.skin = null;
      S.dirty = true;
      if (sk && sk.eg) sk.eg.clearRect(0, 0, sk.el.width, sk.el.height);
    };
    /** 놀이를 나갈 때: 큰 캔버스를 놓아 줌 (화면 크기 캔버스가 집 화면에서도 메모리를 쥐고 있었음). 다시 들어오면 fit 이 새로 잡음 */
    S.release = () => {
      cv.width = cv.height = 1;
      W = H = 0;
      S.dirty = true;
    };
    /** 층 하나를 스르륵 지움 */
    S.skinFade = (k) => {
      if (S.skin) S.skin.L[k].fade = true;
    };
    /** 모양 안에 붓으로 찍기 (진흙·거품·물기) — 찍은 뒤 모양 밖은 잘라 냄 (그 근처만) */
    const clipStamp = (k, x, y, r, draw) => {
      const sk = S.skin, l = sk.L[k], g = l.g;
      S.dirty = true;
      l.fade = false;
      l.a = 1;
      g.save();
      g.beginPath();
      g.rect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
      g.clip();
      draw(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-in";
      g.drawImage(sk.shape, 0, 0);
      g.restore();
    };
    const erase = (k, x, y, r, a) => {
      const g = S.skin.L[k].g;
      S.dirty = true;
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = a;
      g.drawImage(brush(), x - r, y - r, r * 2, r * 2);
      g.restore();
    };
    const foamAt = (x, y, r) =>
      clipStamp("foam", x, y, r, (g) => {
        const fs = foams(), f = fs[(Math.random() * fs.length) | 0];
        g.translate(x, y);
        g.rotate(Math.random() * 6.28);
        g.drawImage(f, -r, -r, r * 2, r * 2);
      });
    /** 물기 = 맺힌 물방울 몇 개 (색을 덮지 않아 아이 그림 색이 그대로 보임) */
    const wetAt = (x, y, r, n = 1) =>
      clipStamp("wet", x, y, r, (g) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.28, d = Math.random() * r * 0.75, s = r * (0.09 + Math.random() * 0.12);
          const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
          g.globalAlpha = 0.85;
          g.drawImage(wetBrush(), px - s, py - s * 1.15, s * 2, s * 2.3);
          g.globalAlpha = 1;
          g.fillStyle = "rgba(255,255,255,.95)";
          g.beginPath();
          g.arc(px - s * 0.3, py - s * 0.45, s * 0.28, 0, 6.283);
          g.fill();
        }
      });
    const cell = (x, y) => {
      const sk = S.skin, i = Math.min(GN - 1, Math.max(0, Math.floor((x / sk.w) * GN))), j = Math.min(GN - 1, Math.max(0, Math.floor((y / sk.h) * GN)));
      return j * GN + i;
    };
    /** 문지른 길(화면 px)을 따라 표면에 찍기 */
    function skinRub(x1, y1, x2, y2, R, F) {
      const sk = S.skin, m = S.mode, kx = sk.w / F.w;
      const ax = (x1 - F.x) * kx, ay = (y1 - F.y) * kx, bx = (x2 - F.x) * kx, by = (y2 - F.y) * kx;
      const r = R * kx, step = Math.max(1, r * 0.3), len = Math.hypot(bx - ax, by - ay);
      sk.acc += len;
      if (len === 0) sk.acc = step; // 처음 닿은 곳도 한 번
      while (sk.acc >= step) {
        sk.acc -= step;
        const t = len ? 1 - sk.acc / len : 1;
        const x = ax + (bx - ax) * Math.max(0, Math.min(1, t)), y = ay + (by - ay) * Math.max(0, Math.min(1, t));
        if (m.foam) {
          erase("dirt", x, y, r * 1.05, 0.2);
          const a = Math.random() * 6.28, d = Math.random() * r * 0.5;
          foamAt(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.55 + Math.random() * 0.3));
          sk.grid[cell(x, y)] = 1;
        }
        if (m.unfoam) {
          erase("foam", x, y, r * 1.1, 0.45);
          if (Math.random() < 0.4) wetAt(x, y, r);
          const c = cell(x, y);
          if (sk.grid[c] && sk.drips.length < 36) {
            sk.grid[c] = 0;
            for (let i = 0; i < 2; i++)
              sk.drips.push({ x: (x + U.randf(-r, r) * 0.6) / sk.w, y: (y + U.randf(-r, r) * 0.4) / sk.h, vy: U.randf(0.05, 0.12), r: U.randf(0.012, 0.024), life: 1 });
          }
        }
        if (m.wet && !m.unfoam && Math.random() < 0.4) wetAt(x, y, r);
        if (m.dry) erase("wet", x, y, r * 1.15, 0.35);
      }
    }
    /** 층을 모양 전체에 채움 (예: 물 틀면 손 전체가 촉촉) — k="wet" 은 반투명 물빛, "foam" 은 거품 덩이를 고르게 */
    S.skinFill = (k, dense = 1) => {
      const sk = S.skin;
      if (!sk) return;
      if (k === "foam") {
        const r = sk.w * 0.08;
        for (const p of care.ptsIn(sk.shape, Math.round(9 * dense), 0)) {
          foamAt(p.x * sk.w + U.randf(-r, r) * 0.3, p.y * sk.h + U.randf(-r, r) * 0.3, r * U.randf(0.9, 1.3));
          sk.grid[cell(p.x * sk.w, p.y * sk.h)] = 1;
        }
      } else {
        // 물기: 모양 곳곳에 맺힌 물방울
        const r = sk.w * 0.07;
        for (const p of care.ptsIn(sk.shape, 12, 0)) if (Math.random() < 0.5 * dense) wetAt(p.x * sk.w, p.y * sk.h, r, 1);
      }
    };
    /** 한 군데 찍기 (틀 0~1 좌표·r 은 틀 너비 비율) — k: "foam" | "wet" */
    S.skinDab = (k, u, v, r) => {
      const sk = S.skin;
      if (!sk) return;
      const x = u * sk.w, y = v * sk.h, rr = r * sk.w;
      if (k === "foam") {
        foamAt(x, y, rr);
        sk.grid[cell(x, y)] = 1;
      } else wetAt(x, y, rr);
    };
    /** 진흙 덩이 그리기 (틀 0~1 좌표·r 은 틀 너비 비율, paint 를 주면 그걸로 그림) */
    S.skinMud = (list) => {
      const sk = S.skin;
      if (!sk) return;
      for (const s of list) {
        const x = s.x * sk.w, y = s.y * sk.h, r = s.r * sk.w * 0.5;
        // s.paint(g, x, y, r, 표면): 진흙 대신 직접 그리기 (양치: 이 모양의 누런 막·치석) — 없으면 진흙 철퍽
        clipStamp("dirt", x, y, r * 2.2, (gg) => (s.paint ? s.paint(gg, x, y, r, sk) : care.drawSplat(gg, x, y, r, s.seed, s.col, s.core)));
      }
    };
    /** 점검용: 층의 그 자리(틀 0~1) 진하기 0~255 */
    S.skinAt = (k, u, v) => {
      const sk = S.skin;
      if (!sk) return 0;
      const x = Math.min(sk.w - 1, Math.max(0, Math.floor(u * sk.w))), y = Math.min(sk.h - 1, Math.max(0, Math.floor(v * sk.h)));
      return Math.round(sk.L[k].g.getImageData(x, y, 1, 1).data[3] * sk.L[k].a);
    };
    /** 표면 그리기 (매 장면) */
    function drawSkin(g0, dt, F) {
      const sk = S.skin;
      let g = g0;
      if (sk.el) {
        const el = sk.el, es = KP.u.sizeOf(el), w = es.cw, h = es.ch;
        if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
          el.width = Math.max(1, Math.round(w * dpr));
          el.height = Math.max(1, Math.round(h * dpr));
        }
        g = sk.eg;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
      }
      for (const k of ["dirt", "wet", "foam"]) {
        const l = sk.L[k];
        if (l.fade) {
          l.a -= dt * 1.8;
          if (l.a <= 0) {
            l.a = 1;
            l.fade = false;
            l.g.clearRect(0, 0, sk.w, sk.h);
            if (k === "foam") sk.grid.fill(0);
          }
        }
        g.globalAlpha = l.a;
        g.drawImage(l.c, F.x, F.y, F.w, F.h);
      }
      // 흘러내리는 거품
      g.globalAlpha = 1;
      for (let i = sk.drips.length - 1; i >= 0; i--) {
        const d = sk.drips[i];
        d.life -= dt * 0.9;
        d.y += d.vy * dt;
        d.vy += 0.25 * dt;
        if (d.life <= 0) {
          sk.drips.splice(i, 1);
          continue;
        }
        const x = F.x + d.x * F.w, y = F.y + d.y * F.h, r = d.r * F.w;
        g.globalAlpha = Math.min(1, d.life * 1.6);
        g.fillStyle = "rgba(255,255,255,.92)";
        g.beginPath();
        g.ellipse(x, y, r, r * 1.25, 0, 0, 6.283);
        g.fill();
        g.strokeStyle = "rgba(150,200,240,.7)";
        g.lineWidth = Math.max(1, r * 0.15);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    function rubSeg(x1, y1, x2, y2) {
      const F = S.frame();
      const R = S.radius * F.w;
      const dx = x2 - x1,
        dy = y2 - y1,
        len = Math.hypot(dx, dy),
        L2 = dx * dx + dy * dy || 1;
      S.rubbed += len;
      S.lastRub = Date.now();
      const hit = (px, py, rr) => {
        let tt = ((px - x1) * dx + (py - y1) * dy) / L2;
        tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const ex = x1 + dx * tt - px,
          ey = y1 + dy * tt - py;
        return ex * ex + ey * ey <= (R + rr) * (R + rr);
      };
      if (len > 0)
        for (const s of S.spots) {
          if (s.life <= 0 || s.fade) continue;
          const [px, py] = toPx(F, s);
          if (!hit(px, py, s.r * F.w * 0.5)) continue;
          s.life -= len / (s.need * R);
          if (s.life <= 0.02) {
            s.life = 0;
            const z = S.zones[s.zone];
            z.clean++;
            if (!z.done && z.clean / z.total >= S.need) S.finishZone(s.zone);
          }
        }
      if (S.mode.unfoam)
        for (const b of S.foam) {
          if (b.fade) continue;
          const [px, py] = toPx(F, b);
          if (hit(px, py, 0)) b.fade = true;
        }
      if (S.skin) skinRub(x1, y1, x2, y2, R, F);
      // 거품 남기기 (지나간 거리만큼) — 표면 마스크가 있으면 거품은 표면에 (skinRub)
      else if (S.mode.foam) {
        S._fa = (S._fa || 0) + len;
        while (S._fa > R * 0.28) {
          S._fa -= R * 0.28;
          const a = Math.random() * 6.28,
            d = Math.random() * R * 0.9;
          S.bubble((x2 + Math.cos(a) * d - F.x) / F.w, (y2 + Math.sin(a) * d - F.y) / F.h, (0.18 + Math.random() * 0.3) * S.radius);
        }
      }
      S._pa = (S._pa || 0) + len;
      if (S._pa > 26) {
        S._pa = 0;
        if (S.mode.drops) S.burst(x2, y2 + R * 0.3, 2, "drop", 0.5);
        else if (S.mode.sparkle) S.burst(x2, y2, 1, "star", 0.4);
      }
      S._sa = (S._sa || 0) + len;
      if (S._sa > 24) {
        S._sa = 0;
        S.sound();
      }
      S.onRub && S.onRub(x2, y2, len);
    }

    let pid = null,
      last = null;
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const moveTool = (p) => {
      toolEl.style.transform = "translate(" + p[0] + "px," + p[1] + "px) rotate(" + Math.sin(t * 18) * 8 + "deg)";
    };
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      KP.audio.unlock();
      if (!S.on || pid !== null) return;
      pid = e.pointerId;
      try {
        cv.setPointerCapture(pid);
      } catch (_) {}
      last = pos(e);
      rubSeg(last[0], last[1], last[0], last[1]);
      moveTool(last);
      toolEl.classList.add("on");
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return;
      e.preventDefault();
      if (!S.on) return;
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of list.length ? list : [e]) {
        const p = pos(ev);
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue;
        rubSeg(last[0], last[1], p[0], p[1]);
        last = p;
        if (!S.on) break;
      }
      moveTool(last);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      toolEl.classList.remove("on");
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("lostpointercapture", up);

    /** 그리기 반복 시작 (판마다 불러도 됨 — 이번 화면 들어온 뒤 한 번만 돔) */
    S.run = () => {
      if (sess === ctx._session) return;
      sess = ctx._session;
      let half = false,
        acc = 0,
        still = 0,
        lastF = "";
      S.dirty = true;
      ctx.loop((dt) => {
        // 손을 안 대고, 튀는 것·사라지는 것·틀 움직임이 없으면 한 장 걸러 그림 (세균 꼼지락·거품 출렁은 느려서 30장/초로도 부드러움)
        const F0 = S.frame(),
          fk = F0 ? Math.round(F0.x) + "," + Math.round(F0.y) + "," + Math.round(F0.w) : "";
        const sk0 = S.skin;
        const live =
          pid !== null || S.parts.length || fk !== lastF || S.spots.some((q) => q.fade) || S.foam.some((b) => b.fade) ||
          (sk0 && (sk0.drips.length || sk0.L.dirt.fade || sk0.L.wet.fade || sk0.L.foam.fade));
        lastF = fk;
        if (o.pass) cv.style.pointerEvents = S.on || pid !== null ? "" : "none";
        // 바뀐 것이 없으면(손 안 댐·움직이는 세균·거품 방울 없음·표면 그대로) 다시 그리지 않음 — 화면 크기 캔버스를 매번 지우고 올리지 않게.
        // 혹시 놓친 바뀜·화면 크기 바뀜에 대비해 30장(약 0.5초)마다 한 번은 그림
        if (!live && !S.dirty && !S.foam.length && ++still < 30 && !S.spots.some((q) => q.life > 0 && q.draw)) {
          acc = 0;
          return;
        }
        acc += dt;
        if (!live && (half = !half)) return;
        still = 0;
        S.dirty = false;
        dt = acc;
        acc = 0;
        t += dt;
        fit();
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        const F = S.frame();
        if (S.skin) drawSkin(g, dt, F);
        // 얼룩
        for (const s of S.spots) {
          if (s.fade) {
            s.life -= dt * 2.2;
            if (s.life <= 0) {
              s.life = 0;
              s.fade = false;
            }
          }
          if (s.life <= 0 || !s.draw) continue;
          const [px, py] = toPx(F, s);
          g.save();
          s.draw(g, px, py, s.r * F.w, s.life, t, s);
          g.restore();
        }
        // 거품
        if (S.foam.length) {
          for (let i = S.foam.length - 1; i >= 0; i--) {
            const b = S.foam[i];
            if (b.fade) {
              b.life -= dt * 2.5;
              if (b.life <= 0) {
                S.foam.splice(i, 1);
                continue;
              }
            }
            const [px, py] = toPx(F, b);
            const r = b.r * F.w * (0.9 + 0.1 * Math.sin(t * 3 + b.wob));
            g.globalAlpha = Math.max(0, b.life);
            g.fillStyle = "rgba(255,255,255,.88)";
            g.beginPath();
            g.arc(px, py, r, 0, 6.283);
            g.fill();
            g.strokeStyle = "rgba(150,200,255,.7)";
            g.lineWidth = Math.max(1, r * 0.12);
            g.stroke();
            g.fillStyle = "rgba(255,255,255,1)";
            g.beginPath();
            g.arc(px - r * 0.35, py - r * 0.35, r * 0.22, 0, 6.283);
            g.fill();
          }
          g.globalAlpha = 1;
        }
        // 반짝이·물방울
        for (let i = S.parts.length - 1; i >= 0; i--) {
          const p = S.parts[i];
          p.life -= dt * (p.kind === "drop" ? 1.1 : 1.4);
          if (p.life <= 0) {
            S.parts.splice(i, 1);
            continue;
          }
          p.vy += (p.kind === "drop" ? 700 : 160) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          g.globalAlpha = Math.min(1, p.life * 1.5);
          g.fillStyle = p.c;
          g.beginPath();
          if (p.kind === "drop") {
            g.ellipse(p.x, p.y, p.s * 0.7, p.s, 0, 0, 6.283);
          } else {
            const s = p.s;
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4,
                rr = k % 2 ? s * 0.4 : s;
              g.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr);
            }
            g.closePath();
          }
          g.fill();
        }
        g.globalAlpha = 1;
      });
    };
    return S;
  };

  /* 얼룩 그리기 모양 */
  care.drawGerm = (g, x, y, r, life, t, s) => {
    g.globalAlpha = Math.min(1, life * 1.3);
    const k = 0.55 + 0.45 * life;
    KP.drawE(g, "🦠", x, y, r * 2 * k, Math.sin(t * 2 + s.seed * 9) * 0.25);
  };
  care.drawStain = (g, x, y, r, life, t, s) => {
    g.globalAlpha = 0.6 * life;
    g.fillStyle = "#e6c34a";
    g.beginPath();
    g.ellipse(x, y, r, r * 0.7, s.seed * 3, 0, 6.283);
    g.fill();
  };
  /** 진흙 철퍽 (표면 마스크용): 울퉁불퉁 덩이 + 튄 방울 + 흘러내린 줄기 + 젖은 반짝임 */
  care.drawSplat = (g, x, y, r, seed = 0.5, col = "#8a5a2b", core) => { // core: 진흙이 아닌 것(물감·잼)의 가운데 진한 색
    let a = Math.floor(seed * 233280) || 1;
    const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
    const gr = g.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r * 1.1);
    gr.addColorStop(0, core || "#5e3b1c");
    gr.addColorStop(0.6, col);
    gr.addColorStop(1, core ? col : "rgba(150,105,60,.85)");
    g.fillStyle = gr;
    g.beginPath();
    const n = 9, rot = rnd() * 6.28;
    for (let i = 0; i <= n; i++) {
      const an = rot + (i / n) * 6.283, rr = r * (0.72 + rnd() * 0.42);
      const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.85;
      if (!i) g.moveTo(px, py);
      else g.quadraticCurveTo(x + Math.cos(an - 0.35) * rr * 1.15, y + Math.sin(an - 0.35) * rr * 0.98, px, py);
    }
    g.closePath();
    g.fill();
    // 흘러내린 줄기
    g.beginPath();
    const dx = x + (rnd() - 0.5) * r * 0.8;
    g.ellipse(dx, y + r * 0.85, r * 0.2, r * (0.45 + rnd() * 0.3), 0, 0, 6.283);
    g.fill();
    // 튄 방울
    g.fillStyle = col;
    for (let i = 0; i < 4; i++) {
      const an = rnd() * 6.28, d = r * (1.25 + rnd() * 0.45);
      g.beginPath();
      g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.85, r * (0.1 + rnd() * 0.12), 0, 6.283);
      g.fill();
    }
    // 젖은 흙 반짝임
    g.fillStyle = core ? "rgba(255,255,255,.5)" : "rgba(255,240,220,.28)";
    g.beginPath();
    g.ellipse(x - r * 0.3, y - r * 0.35, r * 0.28, r * 0.14, -0.5, 0, 6.283);
    g.fill();
  };
  care.drawMud = (g, x, y, r, life, t, s) => {
    g.globalAlpha = 0.9 * Math.min(1, life * 1.4);
    g.fillStyle = s.col || "#8a5a2b";
    let a = s.seed * 1000;
    const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
    g.beginPath();
    g.arc(x, y, r * 0.7 * (0.5 + 0.5 * life), 0, 6.283);
    for (let i = 0; i < 4; i++) {
      const ang = rnd() * 6.28,
        d = r * 0.5 * rnd();
      g.moveTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
      g.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d, r * (0.3 + 0.3 * rnd()) * (0.5 + 0.5 * life), 0, 6.283);
    }
    g.fill();
  };

  /* ---------------- 순서대로 하기 (도구 줄) ----------------
     o.strip: care.strip 이 준 것 — steps 의 pic(그림 번호)에 맞춰 넘김
     o = { bar, tools:[{id, html, label}], steps:[{tool, say, act:async(btn)=>{}, auto?:true, wrong?}], mode:1|2|3, ask?:첫 질문 }
     돌려줌: Promise<boolean> — 다 끝나면 true, 화면을 나가면 끝나지 않음 */
  care.routine = function (ctx, o) {
    const sess = ctx._session;
    const alive = () => ctx._active && ctx._session === sess;
    const bar = o.bar;
    bar.innerHTML = "";
    const btns = {};
    const order = o.mode === 1 ? o.tools.slice() : U.shuffle(o.tools.slice());
    let want = null,
      waiting = null,
      busy = true,
      wrongN = 0,
      saidAt = 0;
    // 장면 속 물건(el)은 판마다 같은 요소 → 지난 판에 단 듣기를 떼고 새로 닮
    if (bar._kcAc) bar._kcAc.abort();
    const ac = (bar._kcAc = window.AbortController ? new AbortController() : null);
    for (const tl of order) {
      const b = tl.el || U.el("button", "kc-tb", tl.html + (tl.label ? "<span>" + tl.label + "</span>" : ""));
      b.dataset.tool = tl.id;
      if (!tl.el) bar.appendChild(b);
      btns[tl.id] = b;
      const onTap = (fn) =>
        tl.el
          ? b.addEventListener(
              tl.fast ? "pointerdown" : "click", // fast: 문지르듯 끌어도 반응 (손)
              (e) => {
                KP.audio.unlock();
                fn(e);
              },
              ac ? { signal: ac.signal } : false
            )
          : ctx.tap(b, fn);
      onTap(() => {
        if (busy || !alive()) return;
        const id = b.dataset.tool;
        if (id === want || (cur.also && cur.also.includes(id))) {
          const r = waiting;
          waiting = null;
          r && r(b);
        } else {
          // 틀렸다고 할 수 없는 누름(친구를 콕, 방금 하던 일을 한 번 더 …) → 반응만
          const easy = (cur.easy && cur.easy[id]) || tl.easy;
          if (easy) return void easy(b, cur);
          wrongN++;
          // 이 물건을 쓸 차례가 뒤에 있으면 "나중 일", 아니면 "다른 걸 골라 볼까?" (둘 다 자연 음성 있는 문장)
          const ci = cur ? o.steps.indexOf(cur) : -1;
          const later = o.steps.some((s, k) => k > ci && !s.auto && s.tool === b.dataset.tool);
          const msg = later ? "음, 이건 조금 나중 일이에요." : "다른 걸 골라 볼까?";
          // 안내 단계: 지금 할 일을 다시 말해 줌 — 연타하면 처음부터 다시 하지 않고 그대로 이어서 (1초마다 눌러 안내가 끝까지 안 나오던 것, 진짜 음성으로 확인)
          if (o.mode === 1) ctx.miss(b, Date.now() - saidAt > 2600 ? ((saidAt = Date.now()), cur.say) : "", { soft: true });
          else if (wrongN === 1) ctx.miss(b, cur.wrong || msg);
          else {
            // 두 번 헷갈리면 할 일을 말해 주고 그 물건이 반짝 (틀림은 더 세지 않음)
            // (연타하면 말은 처음부터 다시 하지 않고 그대로 이어서)
            ctx.miss(b, Date.now() - saidAt > 2600 ? ((saidAt = Date.now()), cur.say) : "", { soft: true });
            nudge();
          }
        }
      });
    }
    for (const tl of o.tools) if (tl.el) tl.el.classList.remove("glow");
    let cur = null;
    const nudge = (say) => {
      if (busy || !cur || !btns[want]) return false;
      btns[want].classList.add("glow");
      ctx._hinted = true;
      // 순서 그림 줄을 거듭 눌러도 읽고 있는 안내를 처음부터 다시 하지 않음 (1초마다 누르면 안내가 끝까지 안 나왔음 — 진짜 음성으로 확인)
      if (say && !(KP.voice.busy() && Date.now() - saidAt < 4000)) (saidAt = Date.now()), KP.voice.say(cur.say);
      return true;
    };
    care.nudge = nudge; // 순서 그림 줄·놀이가 '지금 할 일'을 알려 달라고 할 때
    const setRight = (id) => {
      for (const k in btns) {
        btns[k].classList.remove("glow");
        if (k === id) btns[k].dataset.right = "1";
        else delete btns[k].dataset.right;
      }
    };
    return (async () => {
      let first = true;
      for (const st of o.steps) {
        if (!alive()) return false;
        cur = st;
        if (o.strip && st.pic != null) o.strip.at(st.pic);
        if (st.auto) {
          busy = true;
          bar.classList.add("off");
          setRight(null);
          await st.act();
          continue;
        }
        bar.classList.remove("off");
        want = st.tool;
        wrongN = 0;
        setRight(st.tool);
        if (o.mode === 1) {
          ctx._hinted = true; // 정답이 반짝이는 안내 단계 — 열쇠 별 '깨끗한 판'은 아님
          btns[st.tool].classList.add("glow");
          saidAt = Date.now() + (first && o.ask ? 1500 : 0); // 방금 말하기 시작한 안내를 다른 물건 누름이 자르지 않게
          ctx.say((first && o.ask ? o.ask + " " : "") + st.say); // 첫 안내는 이야기 + 할 일을 한 번에
          ctx.hint(() => btns[st.tool], st.say);
        } else if (o.mode === 2) {
          if (first && o.ask) ctx.say(o.ask);
          else ctx.say("다음엔 뭘 할까요?", "무엇을 할까요?"); // 말은 자연 음성 있는 문장으로
          ctx.hint(() => btns[st.tool], st.say, { answer: true }); // 다음 도구(정답)를 가리킴 → 가리킨 판은 열쇠 별 없음
        } else {
          if (first && o.ask) ctx.say(o.ask);
          else ctx.say("다음엔 뭘 할까요?", false); // 말풍선 글자만 — 지난 순서의 안내("친구를 콕콕…", "물을 잠가요!")가 남아 헷갈리지 않게
          ctx.hint(() => btns[st.tool], st.say, { answer: true });
        }
        first = false;
        busy = false;
        const b = await new Promise((r) => (waiting = r));
        if (!alive()) return false;
        ctx._stuck = 0; // 이 순서는 해냄 → 앞에서 틀린 것 때문에 다음 순서의 힌트가 서두르지 않게
        if (btns[st.tool].classList.contains("glow") && o.mode !== 1) ctx._hinted = true;
        busy = true;
        bar.classList.add("off");
        setRight(null);
        ctx.hint(null);
        U.replay(b, "pop");
        KP.audio.sfx("select");
        await st.act(b);
      }
      cur = null;
      if (o.strip) o.strip.at(99);
      return alive();
    })();
  };
})(window.KP);

;

/* ==== js/games/play/_toy.js ==== */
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

;

/* ==== js/games/play/balloon.js ==== */
/* 풍선 터뜨리기 — 점토 공원에서 점토 풍선이 흔들흔들 올라온다. 콕! 누르면 팡!
   - 점토 풍선 한 장(assets/balloon)을 색마다 한 번 물들여 씀(KP.toy, _toy.js)
   - 10개째 풍선은 안 터지고 바람이 빠져 푸슈슈~ 온 하늘을 휘젓다가 강아지 머리에 모자처럼 털썩 (이 놀이만의 웃긴 순간)
   - 강아지는 풍선보다 앞에 앉음(풍선은 강아지 뒤에서 떠오름, 누르기는 그대로 통과)
   - 풍선 크기에 따라 터지는 소리 높이가 다름 (큰 풍선 = 낮은 소리)
   - 특별 풍선: 🎁 선물 풍선(동물 친구가 튀어나와 이름을 말함), ⭐ 별 풍선(+3)
   - 10개마다 축하 / 1단계: 느리고 적게 → 3단계: 빠르고 많이
   - 3단계 '색 주문': 10개 중 뒤 5개는 곰돌이가 부르는 색만("빨간 풍선만 콕! 터뜨려요!") — 다른 색은 안 터지고 살짝 흔들 + 가벼운 틀림
     ("이건 노란색이에요. 빨간 풍선을 찾아요!", 모두 자연 음성 조각). 같은 색 풍선(colorpop)과 달리 마구 터뜨리기와 번갈아 */
"use strict";
KP.game({
  id: "balloon",
  icon: "🎈",
  name: "풍선 터뜨리기",
  cat: "play",
  levels: 3,
  score: "🎈",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("balloon", `
      .bl-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;touch-action:none;
        background:#a9d8ee url(assets/balloon/bg-sky.webp) 50% 100%/cover no-repeat;box-shadow:var(--shadow)}
      .bl-sun{position:absolute;left:4%;top:5%;width:clamp(70px,17vmin,130px);aspect-ratio:1;pointer-events:none;animation:bl-sun 6s ease-in-out infinite}
      .bl-sun .e,.bl-cloud .e{width:100%;height:100%;display:block}
      @keyframes bl-sun{50%{transform:scale(1.06) rotate(8deg)}}
      .bl-cloud{position:absolute;left:0;width:clamp(80px,19vmin,150px);aspect-ratio:1;pointer-events:none;animation:bl-cloud linear infinite}
      @keyframes bl-cloud{from{transform:translateX(-30vw)}to{transform:translateX(120vw)}}
      .bl-tuft{position:absolute;bottom:-1.5%;width:clamp(90px,24vmin,190px);z-index:4;pointer-events:none}
      .bl-dog{--fs:clamp(104px,31vmin,235px);left:7%;bottom:3%;z-index:3}
      .bl-b{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.2);cursor:pointer;z-index:2;will-change:translate,rotate}
      .bl-b.hintGlow{position:absolute;border-radius:50%}
      .bl-body{position:absolute;inset:0;transform-origin:50% 45%}
      @keyframes bl-sway{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
      .bl-gift{position:absolute;left:50%;top:calc(var(--w)*1.5);width:calc(var(--w)*.62);height:calc(var(--w)*.62);margin-left:calc(var(--w)*-.36);transform-origin:50% 0;pointer-events:none;animation:bl-sway 1.6s ease-in-out infinite alternate-reverse}
      .bl-gift .e,.bl-star .e{width:100%;height:100%;display:block}
      .bl-star{position:absolute;left:21%;top:19%;width:58%;aspect-ratio:1;pointer-events:none;animation:bl-twk 1s ease-in-out infinite}
      .bl-b.star::before{content:"";position:absolute;inset:-22% -28%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,232,130,.85),rgba(255,226,110,.35) 72%,transparent)}
      @keyframes bl-twk{50%{transform:scale(1.15) rotate(10deg)}}
      .bl-shard{position:absolute;width:var(--s);height:calc(var(--s)*.8);border-radius:58% 42% 50% 50%/55% 60% 40% 45%;background:linear-gradient(150deg,var(--l),var(--c) 38%,var(--d));pointer-events:none;z-index:4;
        animation:bl-shard .75s cubic-bezier(.2,.7,.4,1) forwards}
      @keyframes bl-shard{70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--rt)) scale(.6);opacity:0}}
      .bl-fly{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.2);z-index:5;pointer-events:none;transform-origin:50% 50%}
      .bl-pang{position:absolute;font-size:clamp(28px,4.4vw,46px);color:#fff;-webkit-text-stroke:2px var(--d);paint-order:stroke;text-shadow:0 3px 0 var(--d);pointer-events:none;z-index:5;
        transform:translate(-50%,-50%);animation:bl-pang .7s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes bl-pang{0%{transform:translate(-50%,-50%) scale(.3)}40%{transform:translate(-50%,-80%) scale(1.15)}100%{transform:translate(-50%,-120%) scale(1);opacity:0}}
      @supports not (translate:0px){.bl-order{transform:translateX(-50%)}} /* 옛 아이패드(iOS 14.5 미만): 낱개 속성 translate 를 몰라 주문 카드가 오른쪽으로 쏠림 */
      .bl-order{position:absolute;left:50%;top:10px;translate:-50% 0;z-index:7;display:flex;align-items:center;gap:10px;background:linear-gradient(#fffaf0,#fbeccd);border-radius:22px;padding:6px 20px 8px 12px;
        box-shadow:0 5px 0 #d9b98a,0 9px 12px rgba(60,35,15,.22);font-size:clamp(20px,3vw,28px);color:var(--ink);white-space:nowrap;pointer-events:none}
      .bl-order[hidden]{display:none}
      .bl-order i{display:block;position:relative;width:clamp(30px,3.9vw,40px);aspect-ratio:1/1.5}
      .bl-order.pop{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bl-b.no .bl-body{animation:bl-no .45s}
      @keyframes bl-no{25%{transform:translateX(-10%) rotate(-8deg)}75%{transform:translateX(10%) rotate(8deg)}}
      .bl-friend .e{display:block;width:1em;height:1em;object-fit:contain}
      .bl-friend{position:absolute;font-size:clamp(110px,30vmin,210px);line-height:1;z-index:6;pointer-events:none;transform:translate(-50%,-50%);
        animation:bl-friend 2.3s cubic-bezier(.2,1.4,.4,1) forwards}
      .bl-friend b{position:absolute;left:50%;top:100%;transform:translateX(-50%);font-size:max(20px,.17em);font-weight:400;color:var(--ink);background:#fff7e3;box-shadow:0 4px 0 #d9b98a;padding:3px 16px;border-radius:999px;white-space:nowrap}
      @keyframes bl-friend{0%{transform:translate(-50%,-50%) scale(.1) rotate(-30deg)}25%{transform:translate(-50%,-70%) scale(1.15) rotate(6deg)}35%{transform:translate(-50%,-62%) scale(1) rotate(0)}
        80%{transform:translate(-50%,-62%) scale(1);opacity:1}100%{transform:translate(-50%,-130%) scale(.7);opacity:0}}
    `);
    const field = U.el("div", "bl-field");
    field.innerHTML =
      '<div class="bl-sun">' + KP.E("☀️") + "</div>" +
      '<div class="bl-cloud" style="top:3%;animation-duration:70s;animation-delay:-34s">' + KP.E("☁️") + "</div>" +
      '<div class="bl-cloud" style="top:19%;animation-duration:95s;animation-delay:-80s;scale:.7">' + KP.E("☁️") + "</div>" +
      [["31%", 1], ["58%", -1], ["84%", 1]].map((t) => '<img class="bl-tuft" alt="" draggable="false" src="assets/fruit/grass.webp" style="left:' + t[0] + ";scale:" + t[1] + ' 1">').join("");
    const dog = KP.toy.friend("dog", "bl-dog");
    field.appendChild(dog);
    const order = U.el("div", "bl-order");
    order.hidden = true;
    field.appendChild(order);
    ctx.body.appendChild(field);
    // 하늘·강아지·해를 눌러도 반응 (풍선은 스스로 터짐 — 누름이 여기까지 안 옴)
    KP.toy.poke(ctx, field, { friends: () => [dog, field.querySelector(".bl-sun")] });
    ctx.field = field;
    ctx.orderEl = order;
    ctx.dog = dog;

    // [색, 밝은색, 어두운색, 이름(꾸밈), 이름(색)] — 이름은 3단계 '색 주문'용 (같은 색 풍선 colorpop 과 같은 말)
    ctx.COLORS = [
      ["#f5363f", "#ffaaa6", "#b8182a", "빨간", "빨간색"], ["#ff9a2e", "#ffd6a3", "#d06a00", "주황", "주황색"], ["#ffd23f", "#fff3b0", "#d6a400", "노란", "노란색"],
      ["#3ccf6e", "#b9f5cd", "#1f9a4c", "초록", "초록색"], ["#3aa0ff", "#bfe0ff", "#1f6fd0", "파란", "파란색"], ["#9a6bff", "#ddd0ff", "#6a3fd4", "보라", "보라색"], ["#ff6fb5", "#ffd0e7", "#d33f8a", "분홍", "분홍색"],
    ];
    ctx.FRIENDS = [
      ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰돌이"], ["🐼", "판다"], ["🦁", "사자"], ["🐯", "호랑이"],
      ["🐵", "원숭이"], ["🐷", "돼지"], ["🦊", "여우"], ["🐨", "코알라"], ["🐸", "개구리"], ["🐧", "펭귄"], ["🦖", "공룡"], ["🦆", "오리"],
    ];
    // 온몸 그림이 있는 친구는 만세하는 점토 인형으로, 나머지는 점토 얼굴
    const BODY = { "🐶": "dog", "🐱": "cat", "🐰": "rabbit", "🐻": "bear", "🦁": "lion", "🐷": "pig" };
    // 별 풍선: 밤하늘색 풍선에 노란 별 (노란 풍선과 헷갈리지 않게)
    const NIGHT = ["#3f4fae", "#a9b6f5", "#27307a"];
    ctx.COLORS.concat([NIGHT]).forEach((c) => KP.toy.tint(c).catch(() => {})); // 색마다 한 번 미리 만들어 둠

    /* ---------- 소리 ---------- */
    const PENTA = ["C6", "A5", "G5", "E5", "D5", "C5", "A4", "G4"];
    ctx.popSound = (w) => {
      // 작을수록 높은 소리
      const k = U.clamp((w - 70) / 90, 0, 1);
      const f = 1500 - k * 900;
      A.tone(f, { to: f * 0.32, dur: 0.13, vol: 0.3 });
      A.noise({ dur: 0.09, vol: 0.2, hp: 1400 + (1 - k) * 2000 });
      A.note(PENTA[Math.round(k * (PENTA.length - 1))], { inst: "marimba", dur: 0.35, vol: 0.16, when: 0.03 });
    };

    /* ---------- 풍선 ---------- */
    let uid = 0;
    ctx.make = (kind) => {
      const W = field.clientWidth,
        H = field.clientHeight;
      const lv = ctx.level;
      const base = U.clamp(Math.min(W, H) * 0.2, 78, 140);
      const w = Math.max(78, Math.round(base * U.randf(lv === 3 ? 0.8 : 0.9, 1.15) * (kind ? 1.08 : 1))); // 폰 가로 3단계도 78px 이상
      // 색 주문 중에는 부르는 색이 절반쯤
      const col = kind === "star" ? NIGHT : ctx.order && Math.random() < 0.45 ? ctx.order : U.pick(ctx.COLORS);
      const el = U.el("div", "bl-b" + (kind ? " " + kind : ""));
      el.dataset.tap = "1";
      el.style.cssText = "--w:" + w + "px;--c:" + col[0] + ";--l:" + col[1] + ";--d:" + col[2];
      el.innerHTML =
        '<div class="bl-body">' +
        (kind === "gift" ? '<div class="bl-gift">' + KP.E("🎁") + "</div>" : "") +
        (kind === "star" ? '<div class="bl-star">' + KP.E("⭐") + "</div>" : "") + "</div>";
      el.firstChild.prepend(KP.toy.ball(col));
      const speed = [55, 78, 105][lv - 1] * U.randf(0.85, 1.2) * (H / 650 + 0.4);
      const b = { id: ++uid, el, w, h: w * 1.2, col, kind, x0: U.randf(w * 0.6, W - w * 0.6), y: H + 20, speed, ph: Math.random() * 6.28, amp: U.randf(8, 26), fq: U.randf(0.7, 1.3), x: 0, dead: false };
      ctx.fast(el, (e) => {
        e.stopPropagation();
        ctx.pop(b);
      });
      field.appendChild(el);
      ctx.balloons.push(b);
      return b;
    };

    ctx.recolor = (b, col) => {
      b.col = col;
      b.el.style.setProperty("--c", col[0]);
      b.el.style.setProperty("--l", col[1]);
      b.el.style.setProperty("--d", col[2]);
      KP.toy.paint(U.$(".ty-ball", b.el), col);
    };
    ctx.burst = (b, cx, cy) => {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + Math.random() * 0.4,
          d = b.w * U.randf(0.6, 1.1);
        const s = U.el("div", "bl-shard");
        s.style.cssText = "left:" + cx + "px;top:" + cy + "px;--s:" + Math.round(b.w * U.randf(0.12, 0.2)) + "px;--c:" + b.col[0] + ";--l:" + b.col[1] + ";--d:" + b.col[2] +
          ";--dx:" + Math.cos(a) * d + "px;--dy:" + (Math.sin(a) * d + 30) + "px;--rt:" + U.rand(540) + "deg";
        field.appendChild(s);
        ctx.after(750, () => s.remove());
      }
      const t = U.el("div", "bl-pang", U.pick(["팡!", "펑!", "퐁!", "팡!"]));
      t.style.cssText = "left:" + cx + "px;top:" + cy + "px;--d:" + b.col[2];
      field.appendChild(t);
      ctx.after(800, () => t.remove());
    };
    /* 10개째: 바람 빠진 풍선이 푸슈슈~ 휘젓고 다니다 강아지 머리에 털썩 */
    ctx.fart = (b, cx, cy) => {
      const W = field.clientWidth,
        H = field.clientHeight,
        w = b.w;
      const el = U.el("div", "bl-fly");
      el.style.setProperty("--w", w + "px");
      el.appendChild(KP.toy.ball(b.col));
      field.appendChild(el);
      const dw = dog.offsetWidth;
      const hx = dog.offsetLeft + dw * 0.5,
        hy = dog.offsetTop + dw * 0.05;
      const side = cx < W / 2 ? 1 : -1;
      const P = [[cx, cy, 0, 1], [U.clamp(cx + side * W * 0.3, w, W - w), H * 0.2, 150, 0.92], [U.clamp(cx - side * W * 0.25, w, W - w), H * 0.42, 330, 0.78],
        [U.clamp(cx + side * W * 0.36, w, W - w), H * 0.55, 560, 0.64], [W * 0.42, H * 0.16, 790, 0.52], [hx, hy - 60, 900, 0.44], [hx, hy, 900, 0.44]];
      const T = [0, 0.18, 0.36, 0.55, 0.76, 0.93, 1];
      const kf = P.map((q, i) => ({ transform: "translate(" + (q[0] - w / 2) + "px," + (q[1] - w * 0.6) + "px) rotate(" + q[2] + "deg) scale(" + q[3] + "," + (i === 6 ? 0.3 : q[3]) + ")", offset: T[i], easing: "ease-in-out" }));
      if (el.animate) el.animate(kf, { duration: 1350, fill: "forwards" });
      else el.style.transform = kf[6].transform;
      for (let i = 0; i < 9; i++) A.tone(520 - i * 42 + (i % 2) * 70, { to: 300 - i * 24, dur: 0.13, vol: 0.14, when: i * 0.135 });
      A.noise({ dur: 1.2, vol: 0.1, hp: 1800 });
      ctx.after(1350, () => {
        A.sfx("boing");
        dog.cheer(ctx, 1900);
      });
      ctx.after(3300, () => el.remove());
    };

    ctx.pop = (b) => {
      if (b.dead) return;
      // 3단계 색 주문: 다른 색은 안 터지고 도리도리 (가벼운 틀림, 1번은 봐줌)
      if (ctx.order && !b.kind && b.col !== ctx.order) {
        if (b.noAt && performance.now() - b.noAt < 900) return;
        b.noAt = performance.now();
        U.replay(b.el, "no");
        A.sfx("boing");
        ctx.miss(null, "이건 " + b.col[4] + "이에요. " + ctx.order[3] + " 풍선을 찾아요!", { soft: true });
        return;
      }
      if (ctx.order && b.col === ctx.order) ctx.orderPops++;
      b.dead = true;
      const cx = b.x,
        cy = b.y + b.h / 2;
      b.el.remove();
      ctx.popSound(b.w);
      const add = b.kind === "star" ? 3 : 1;
      const full = Math.floor((ctx.count + add) / 10) > Math.floor(ctx.count / 10); // 이번에 10개가 참
      if (full && b.kind !== "gift") ctx.fart(b, cx, cy);
      else ctx.burst(b, cx, cy);
      if (!full && Math.random() < 0.34) dog.cheer(ctx, 700);
      if (b.kind === "star") {
        A.sfx("sparkle");
        const t = U.el("div", "bl-pang", "+3");
        t.style.cssText = "left:" + cx + "px;top:" + (cy - b.w * 0.5) + "px;--d:#c98500;font-size:clamp(40px,6vw,64px)";
        field.appendChild(t);
        ctx.after(800, () => t.remove());
        KP.voice.say("반짝 별 풍선! 세 개!");
      } else if (b.kind === "gift") {
        const [em, name] = U.pick(ctx.FRIENDS);
        const f = U.el("div", "bl-friend", (BODY[em] ? '<img class="e" alt="" draggable="false" src="assets/blocks/f-' + BODY[em] + '-cheer.webp">' : KP.E(em)) + "<b>" + name + "</b>");
        const fx = U.clamp(cx, 80, field.clientWidth - 80),
          fy = U.clamp(cy + b.w * 0.6, 110, field.clientHeight - 80);
        f.style.left = fx + "px";
        f.style.top = fy + "px";
        field.appendChild(f);
        ctx.after(2400, () => f.remove());
        ctx.after(120, () => A.sfx("levelup"));
        KP.voice.say("짠! " + name + "!");
      }
      ctx.count += add;
      ctx.score.add(add);
      if (full) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        // 열쇠 별: 1·2단계는 누르기만 하는 판 → 없음. 3단계는 색 주문에서 3개 이상 골라 터뜨린 판만
        const judged = ctx.orderPops >= 3;
        ctx.setOrder(null);
        ctx.full = true; // 축하가 끝나기 전에는 색 주문을 새로 내지 않음 (주문 말이 축하 말에 잘림)
        const n = ctx.count; // 축하를 기다리는 사이 더 터뜨려도 말은 이때 수로
        ctx.after(b.kind === "gift" ? 1300 : 1750, () => (judged || ctx.noStar(), ctx.win({ big, msg: big ? "{부름} 풍선 대장!" : n + "개 팡팡!", say: big ? "" : n <= 100 ? KP.u.numSino(n) + "! 우와!" : "우와아!" }).then(() => (ctx.full = false))));
      } else if (ctx.level === 3 && !ctx.order && !ctx.full && ctx.count % 10 >= 5) ctx.setOrder(U.pick(ctx.COLORS.filter((c) => c !== ctx.lastOrder)));
    };
    // 힌트: 가장 아래 풍선 (색 주문 중에는 부르는 색만 — 정답을 가리키는 셈이라 answer, 가리킨 판은 열쇠 별 없음)
    // answer 는 색 주문 중에만: 늘 answer 면 3단계 앞 5개(마구 터뜨리기)에서 가리킨 손가락이 뒤 색 주문 판의 별까지 막았음
    ctx.setHint = () =>
      ctx.hint(
        () => {
          const alive = ctx.balloons.filter((b) => !b.dead && b.y > 0 && b.y < ctx.field.clientHeight - b.h && (!ctx.order || b.col === ctx.order));
          alive.sort((a, b) => b.y - a.y);
          return alive[0] && alive[0].el;
        },
        ctx.order ? ctx.order[3] + " 풍선을 찾아요!" : "풍선을 콕 눌러 봐요!",
        ctx.order ? { answer: true } : undefined
      );
    /** 3단계 색 주문 켜기/끄기 */
    ctx.setOrder = (c) => {
      ctx.order = c;
      ctx.orderPops = 0;
      ctx.orderEl.hidden = !c;
      ctx.setHint();
      if (!c) return;
      ctx.lastOrder = c;
      ctx.orderEl.innerHTML = '<i style="--c:' + c[0] + ";--l:" + c[1] + ";--d:" + c[2] + '"></i><span>' + c[3] + " 풍선만!</span>";
      ctx.orderEl.firstChild.appendChild(KP.toy.ball(c));
      U.replay(ctx.orderEl, "pop");
      A.sfx("sparkle");
      ctx.say(c[3] + " 풍선만 콕! 터뜨려요! 🎈");
    };

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = field.clientWidth,
        H = field.clientHeight;
      // 화면을 돌리면 풍선 자리를 새 폭에 맞게 (예전엔 모두 오른쪽 끝에 겹쳐 몰림)
      if (ctx.fw && ctx.fw !== W) ctx.balloons.forEach((b) => (b.x0 *= W / ctx.fw));
      ctx.fw = W;
      const lv = ctx.level;
      const maxN = [5, 7, 9][lv - 1];
      ctx.spawnT -= dt;
      const alive = ctx.balloons.filter((b) => !b.dead);
      if (ctx.spawnT <= 0 && alive.length < maxN) {
        ctx.spawnT = [1.1, 0.8, 0.6][lv - 1] * U.randf(0.7, 1.3);
        const r = Math.random();
        // 색 주문 중에는 특별 풍선 없이 (색 고르기에 집중) — 부르는 색이 화면에 하나도 없으면 꼭 그 색
        if (ctx.order) {
          const has = alive.some((b) => b.col === ctx.order && b.y > 0);
          const nb = ctx.make(null);
          if (!has && nb.col !== ctx.order) ctx.recolor(nb, ctx.order);
        } else ctx.make(r < 0.08 ? "star" : r < 0.18 ? "gift" : null);
      }
      for (const b of ctx.balloons) {
        if (b.dead) continue;
        b.y -= b.speed * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.w / 2, W - b.w / 2);
        const rot = Math.sin(t * b.fq * 1.3 + b.ph) * 6;
        // 위치는 translate 로 (힌트 반짝임이 transform 을 써서 따로) — left/top 은 매 장면 다시 칠하게 해서 저가 태블릿이 버벅임
        b.el.style.translate = b.x - b.w / 2 + "px " + b.y + "px";
        b.el.style.rotate = rot + "deg";
        if (b.y < -b.h * 2.4) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.balloons = ctx.balloons.filter((b) => !b.dead);
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".bl-b,.bl-shard,.bl-fly,.bl-pang,.bl-friend").forEach((e) => e.remove());
    ctx.dog.calm();
    ctx.full = false;
    ctx.balloons = [];
    ctx.fw = 0;
    ctx.count = 0;
    ctx.ms = 0;
    ctx.lastOrder = null;
    ctx.setOrder(null);
    ctx.spawnT = 0.2;
    ctx.say("풍선을 콕! 눌러서 팡 터뜨려 봐요! 🎈");
    requestAnimationFrame(() => {
      // 처음부터 화면에 풍선 몇 개
      const H = ctx.field.clientHeight;
      [0.35, 0.6, 0.85].forEach((p, i) => {
        const b = ctx.make(i === 1 ? "gift" : null);
        b.y = H * p;
        b.x0 = KP.toy.beside(ctx.dog, b.x0, b.w, ctx.field.clientWidth);
      });
      ctx.loop((dt, now) => ctx.frame(dt, now));
    });
    ctx.setHint();
  },
});

;

/* ==== js/games/play/bath.js ==== */
/* 동물 목욕 — 점토 욕실의 둥근 욕조에 아이가 칠한 3D 인형 친구가 풍덩! 진흙 묻은 친구를 씻겨 줘요.
   - 욕조 앞벽·물이 인형 아랫몸을 가림(배경 그림 + 알파 마스크 앞가림, clay-stage frontMask)
   - 진흙·거품·물기는 인형 위에 겹친 '표면 마스크'(KP.care setSkin) — 인형 모양 안에서만 생기고, 문지른 자리만 지워짐.
     아이가 칠한 원본 그림(텍스처)은 건드리지 않음. 모양은 인형이 욕조에 앉은 뒤 화면에서 한 번 떠 냄(앞가림 부분은 뺌)
   - 비누로 문지르면 그 자리만 거품 + 진흙이 지워짐 → 샤워기로 헹구면 거품이 흘러내림 → 수건으로 물기 닦기 → 부르르(몸 흔들기 + 물방울)
   - 물 위에 점토 오리: 누르면 꽥!
   - 단계: 1 진흙 4곳(첫 친구는 강아지): 진흙만 비누칠 → 진흙 자리만 샤워 → 수건 없이 부르르 털기
           2 진흙 6곳: 진흙만 비누칠 → 온몸 샤워 → 판마다 수건 / 부르르 털기 번갈아
           3 진흙 8곳: 진흙만 비누칠 → 온몸 샤워 → 수건 + 오리 물장난(오리를 누르면 친구에게 첨벙! 친구가 깔깔)
     비누는 늘 '묻은 곳 찾기', 샤워·수건도 몇 군데만(나머지는 스르륵) — 온몸을 다 문지르지 않음
   - 판마다 다르게(2026-12: 매 판 같은 순서라 지루함): 묻은 것 = 진흙 / 물감 / 초콜릿, 비누와 샤워 사이에 놀이 하나 =
     비눗방울 콕콕(6개) / 거품 모자(머리를 콕콕 3번) / 거품 속 장난감 찾기(3개). 순서대로 돌아가고 틀림 없음
     (모두 안내 있음, 시간 제한 없음)
   공용: _shared/clay-stage.js · doll-actor.js · play-feedback.js · play/_care.js(문지르기 판·표면 마스크) */
"use strict";
KP.game({
  id: "bath",
  icon: "🛁",
  name: "동물 목욕",
  cat: "play",
  levels: 3,
  score: "🛁",
  setup(ctx) {
    const U = KP.u;
    const IMG = (ctx.IMG = "assets/play-clay/bath/");
    KP.care.css();
    KP.css("bath", `
      .ba-scene{background:#e6efe4}
      .ba-skin{position:absolute;left:0;top:0;width:100%;height:100%;z-index:2;pointer-events:none}
      .ba-rest{position:absolute;left:0;top:0;z-index:4;pointer-events:none;width:var(--s,80px);height:var(--s,80px);transition:opacity .2s}
      .ba-rest img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 6px 5px rgba(70,50,30,.3));animation:ba-bob 1.4s ease-in-out infinite alternate}
      .ba-rest.hide{opacity:0}
      .ba-rest.pop{animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .ba-duck{position:absolute;left:0;top:0;z-index:6;width:var(--s,70px);height:var(--s,70px);touch-action:none;cursor:pointer}
      .ba-duck img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(40,80,110,.25));animation:ba-bob 1.7s ease-in-out infinite alternate}
      .ba-duck.quack img{animation:ba-quack .4s ease-out}
      @keyframes ba-bob{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-7%) rotate(4deg)}}
      @keyframes ba-quack{35%{transform:scale(1.18,.84) rotate(-8deg)}70%{transform:scale(.95,1.08)}}
      .kc-tool .ba-shw{position:relative;width:100%;height:100%}
      .kc-tool .ba-shw img{position:absolute;left:18%;top:-62%;width:74%;height:auto;transform:rotate(196deg);filter:drop-shadow(0 -6px 5px rgba(0,0,0,.22))}
      .ba-spray{position:absolute;left:24%;top:30%;width:52%;height:52%;clip-path:polygon(38% 0,62% 0,100% 100%,0 100%);opacity:.85;
        -webkit-mask-image:linear-gradient(#000 40%,transparent);mask-image:linear-gradient(#000 40%,transparent)}
      /* 물줄기 무늬는 26px 더 긴 한 장(::before)에 그려 두고 통째로 아래로 밀기만 함 (무늬를 매번 다시 칠하면 저가 태블릿이 버벅임). 바깥은 clip-path 가 잘라 줌 */
      .ba-spray::before{content:"";position:absolute;left:0;right:0;top:-26px;bottom:0;
        background:repeating-linear-gradient(97deg,rgba(170,220,255,0) 0 5px,rgba(170,220,255,.95) 5px 8px,rgba(255,255,255,0) 8px 13px);animation:ba-spray .22s linear infinite}
      @keyframes ba-spray{from{transform:translateY(0)}to{transform:translateY(26px)}}
      .ba-toy{position:absolute;left:0;top:0;z-index:7;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5) 0 0 calc(var(--s)*-.5);touch-action:none;cursor:pointer;animation:popIn .4s cubic-bezier(.2,1.5,.4,1) backwards}
      .ba-toy i{position:absolute;inset:0;display:block;border-radius:50%}
      .ba-bub i{background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.98) 0 9%,rgba(255,255,255,0) 17%),radial-gradient(circle at 68% 74%,rgba(255,255,255,.65) 0 6%,rgba(255,255,255,0) 13%),radial-gradient(circle,rgba(255,255,255,.12) 52%,rgba(190,225,255,.6) 82%,rgba(255,185,230,.75) 95%,rgba(255,255,255,.4));
        box-shadow:0 0 0 2px rgba(255,255,255,.7);animation:ba-float 2.2s ease-in-out infinite alternate}
      @keyframes ba-float{from{transform:translate(-4%,5%)}to{transform:translate(5%,-9%)}}
      .ba-puff{background:radial-gradient(circle at 35% 30%,#fff 0 20%,rgba(255,255,255,0) 21%),radial-gradient(circle at 26% 62%,#f2f8ff 0 25%,rgba(200,222,245,.9) 27%,rgba(255,255,255,0) 28%),radial-gradient(circle at 72% 60%,#f6faff 0 26%,rgba(200,222,245,.9) 28%,rgba(255,255,255,0) 29%),radial-gradient(circle at 52% 36%,#fbfdff 0 32%,rgba(200,222,245,.9) 34%,rgba(255,255,255,0) 35%),radial-gradient(circle at 50% 70%,#eef6ff 0 29%,rgba(255,255,255,0) 30%);
        filter:drop-shadow(0 3px 3px rgba(110,150,190,.4));transition:transform .35s ease-in,opacity .35s}
      .ba-toy .e{position:absolute;left:14%;top:14%;width:72%;height:72%;display:block;filter:drop-shadow(0 4px 3px rgba(40,80,110,.3))}
      .ba-toy.found{pointer-events:none} /* 찾은 장난감이 샤워·수건 문지르기를 막지 않게 */
      .ba-toy.found .ba-puff{transform:scale(1.5);opacity:0}
      .ba-toy.found .e{animation:ba-quack .5s ease-out 2}
      .ba-hat{position:absolute;left:0;top:0;z-index:4;width:0;height:0;pointer-events:none;transition:opacity .5s}
      .ba-hat.off{opacity:0}
      .ba-hat i{position:absolute;display:block;border-radius:50%;animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
      .ba-load{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9;background:rgba(255,250,240,.9);border-radius:999px;padding:.4em 1em;font-size:22px}
    `);
    const scene = (ctx.scene = U.el("div", "kc-scene ba-scene"));
    ctx.body.appendChild(scene);
    // 표면(진흙·거품·물기)은 욕조 앞벽보다 뒤에 그림: z 2, 무대가 나중에 붙이는 앞가림(z 2)보다 DOM 이 앞
    ctx.skinCv = U.el("canvas", "ba-skin");
    scene.appendChild(ctx.skinCv);
    ctx.rest = U.el("div", "ba-rest");
    ctx.duck = U.el("div", "ba-duck", '<img alt="" draggable="false" src="' + IMG + 'duck.png">');
    ctx.duck.setAttribute("aria-label", "오리");
    scene.append(ctx.rest, ctx.duck);
    ctx.F = { x: 0, y: 0, w: 1, h: 1 };
    ctx.S = KP.care.surface(ctx, scene, { frame: () => ctx.F });
    ctx.S.radius = 0.1;
    // 욕실 벽·욕조를 눌러도 반응 (씻기는 동안은 문지르기가, 방울·오리는 스스로 반응)
    KP.toy.poke(ctx, scene, { skip: "[data-next],.ba-duck,.kc-tb,.kc-ask,.kc-seq", off: () => ctx.S.on });
    // 오리: 누르면 꽥! (언제든)
    ctx.fast(ctx.duck, () => {
      const A = KP.audio;
      A.tone(1150, { to: 720, dur: 0.1, vol: 0.15, type: "square" });
      A.tone(1050, { to: 640, dur: 0.13, vol: 0.13, type: "square", when: 0.13 });
      U.replay(ctx.duck, "quack");
      const r = ctx.duck.getBoundingClientRect(), hr = scene.getBoundingClientRect();
      KP.care.pop(ctx, scene, r.left - hr.left + r.width / 2, r.top - hr.top, "꽥!");
      KP.pfx.ring(scene, r.left - hr.left + r.width / 2, r.top - hr.top + r.height * 0.85, "#bfe6ff", ctx, r.width * 1.2);
      // 3단계: 오리가 친구에게 물을 첨벙! 친구가 깔깔 웃어요 (씻는 중에만, 1.5초에 한 번)
      const act = ctx.actor;
      if (ctx.level >= 3 && act && ["soap", "shower", "towel"].includes(ctx.stage) && Date.now() - (ctx._splashAt || 0) > 1500) {
        ctx._splashAt = Date.now();
        const b = act.box();
        ctx.after(180, () => {
          if (ctx.actor !== act) return;
          A.sfx("water");
          ctx.S.burst(b.cx - b.w * 0.15, b.t + b.h * 0.35, 6, "drop", 1);
          ctx.S.burst(b.cx + b.w * 0.15, b.t + b.h * 0.45, 6, "drop", 1);
          KP.care.pop(ctx, scene, b.cx, Math.max(56, b.t + b.h * 0.1), "첨벙!");
          act.mood("happy");
          ctx.after(1000, () => ctx.actor === act && ctx.stage !== "soap" && act.mood("normal"));
        });
      }
    });
    // 욕실 배경 (1600×900): 욕조 가운데. 가로 화면은 조금 당겨서(zoom) 인형을 크게
    ctx.BG = {
      file: IMG + "bg.jpg", frontMask: IMG + "front-mask.png", img: [1600, 900], vh: 0.2, near: 0.2, fov: 34,
      focus: [0.5, 0.36], focusP: [0.5, 0.38], sun: [-0.35, 1, 0.8], sunCol: "#fff4e6",
      zoom: (w, h) => (w / h > 1.9 ? 1 : w / h > 1.6 ? 1.12 : 1.18), // 납작한 폰 가로 화면은 당기지 않음(머리 잘림 방지)
    };
    // 앞가림 마스크 그림 (표면에서 가려진 곳 빼기용)
    ctx.frontImg = new Image();
    ctx.frontImg.src = ctx.BG.frontMask;
    ctx.TOOLS = {
      soap: '<img alt="" src="' + IMG + 'soap.png">',
      shower: '<div class="ba-shw"><i class="ba-spray"></i><img alt="" src="' + IMG + 'shower.png"></div>',
      towel: '<img alt="" src="' + IMG + 'towel.png">',
    };
    // 묻은 것 (판마다): line = 자연 음성 문장, cols/core = 색
    ctx.DIRT = [
      { line: null, cols: ["#8a5a2b", "#7a4e24", "#9b6a3a"] }, // 진흙 (친구 이름을 넣은 문장)
      { line: "물감투성이 친구! 깨끗이 씻겨 줘요!", cols: ["#ff5b6e", "#3aa0ff", "#ffc531", "#3fd17a", "#8a63ee"], core: true },
      { line: "초콜릿투성이 친구! 깨끗이 씻겨 줘요!", cols: ["#5a3018", "#6b3a1e"], core: "#43210f" },
    ];
    ctx.PLAYS = ["bubbles", "hat", "toys"];
    ctx.token = 0;
  },

  /* ---------- 무대 · 인형 (동물 병원과 같은 방식) ---------- */
  async makeStage(ctx) {
    const CS = KP.clayStage;
    this.dropStage(ctx);
    const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
    const slow = KP.store.get("bath:flat", null);
    let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
    if (!flat) {
      try {
        await CS.load();
      } catch (e) {
        flat = true;
      }
    }
    if (!ctx._active || tok !== ctx._stTok) return null;
    let st;
    const opt = {
      flat,
      qKey: "play3d:q",
      onLost: () => ctx._active && ctx.st === st && this.start(ctx, true),
      onSlow: () => {
        if (!ctx._active || ctx.st !== st) return;
        KP.store.set("bath:flat", { t: Date.now() });
        KP.toast("기기가 바빠서 그림으로 바꿨어요");
        this.start(ctx, true);
      },
    };
    try {
      st = CS.create(ctx.scene, ctx.BG, opt);
    } catch (e) {
      opt.flat = true;
      st = CS.create(ctx.scene, ctx.BG, opt);
    }
    ctx.st = st;
    return st;
  },
  dropStage(ctx) {
    ctx.track = null;
    if (ctx.S) {
      ctx.S.reset();
      ctx.S.dropSkin();
    }
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
  },
  pickDoll(ctx) {
    const U = KP.u, D = KP.DOLL;
    const list = ctx.dolls || [];
    if (list.length) {
      const c = list.length > 1 ? list.filter((x) => x.id !== ctx.lastDoll) : list;
      const it = U.pick(c);
      ctx.lastDoll = it.id;
      return { item: it };
    }
    const sp = ctx.level === 1 && !ctx.turn ? "dog" : U.pick(D.ORDER.filter((s) => s !== ctx.lastDoll));
    ctx.lastDoll = sp;
    return { species: sp };
  },
  async start(ctx, again) {
    if (!again) {
      ctx.round = 0;
      ctx.turn = KP.care.turn("bath"); // 지난번에 이어지는 차례 (얼룩·거품 놀이)
    }
    const tok = ++ctx.token;
    ctx.scene.querySelectorAll(".ba-load").forEach((e) => e.remove());
    const wait = KP.u.el("div", "ba-load", KP.E("🛁") + " 준비 중");
    const wt = ctx.after(400, () => ctx.scene.appendChild(wait));
    ctx.dolls = await KP.dollActor.painted();
    if (tok !== ctx.token || !ctx._active) return;
    const st = await this.makeStage(ctx);
    ctx.cancel(wt);
    wait.remove();
    if (!st || tok !== ctx.token || !ctx._active) return;
    ctx.loop((dt) => {
      if (ctx.st !== st || st.dead) return false;
      st.tick(dt);
      if (ctx.track) ctx.track(dt);
    });
    ctx.S.run();
    return this.next(ctx);
  },
  stop(ctx) {
    ctx.token++;
    this.dropStage(ctx);
    // 나갈 때 큰 캔버스(문지르기 판·표면 판)를 놓아 줌 — 다시 들어오면 새로 잡음
    if (ctx.S) ctx.S.release();
    if (ctx.skinCv) ctx.skinCv.width = ctx.skinCv.height = 1;
  },

  /** 인형 모양 떠 내기: 화면에 그려진 인형(3D 캔버스 또는 그림)의 알파 − 앞가림(욕조 앞벽·물) → 틀(F) 크기의 작은 캔버스 */
  captureShape(ctx, F, size) {
    const st = ctx.st, act = ctx.actor;
    const k = size ? size.w / F.w : Math.min(1.5, 300 / Math.max(F.w, F.h));
    const mw = size ? size.w : Math.max(8, Math.round(F.w * k)),
      mh = size ? size.h : Math.max(8, Math.round(F.h * k));
    const c = document.createElement("canvas");
    c.width = mw;
    c.height = mh;
    const g = c.getContext("2d", { willReadFrequently: true });
    // 원본 밖을 가리키지 않게 자른 뒤 그림 (옛 Safari 는 밖을 가리키면 아무것도 안 그림)
    const blit = (src, sw, sh, sx, sy, w, h, dx, dy, dw, dh) => {
      const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(sw, sx + w), y1 = Math.min(sh, sy + h);
      if (x1 <= x0 || y1 <= y0) return;
      const kx = dw / w, ky = dh / h;
      g.drawImage(src, x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
    };
    try {
      if (st.gl) {
        st.render(); // 같은 순간에 읽어야 그림이 남아 있음
        const src = st.renderer.domElement, s = src.width / st.w;
        blit(src, src.width, src.height, F.x * s, F.y * s, F.w * s, F.h * s, 0, 0, mw, mh);
      } else if (act && act.el) {
        const img = act.el.querySelector("img");
        if (img && img.naturalWidth) {
          const r = img.getBoundingClientRect(), hr = st.host.getBoundingClientRect();
          const sc = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
          const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
          const dx = r.left - hr.left + (r.width - dw) / 2, dy = r.top - hr.top + (r.height - dh) / 2;
          g.drawImage(img, (dx - F.x) * k, (dy - F.y) * k, dw * k, dh * k);
        }
      }
    } catch (e) {
      console.warn("인형 모양을 못 떴어요", e && e.message);
    }
    KP.care.hardAlpha(c, 170); // 바닥 그림자(반투명)는 뺌
    if (ctx.frontImg.complete && ctx.frontImg.naturalWidth) {
      const v = st.bc.view;
      g.globalCompositeOperation = "destination-out";
      g.drawImage(ctx.frontImg, (-v.ox - F.x) * k, (-v.oy - F.y) * k, v.fw * k, v.fh * k);
      g.globalCompositeOperation = "source-over";
    }
    // 못 떴으면(그래픽 읽기 막힘 등) 틀 위쪽의 둥근 모양으로
    const d = g.getImageData(0, 0, mw, mh).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 16) if (d[i] > 128) n++;
    if (n < (mw * mh) / 4 * 0.04) {
      g.clearRect(0, 0, mw, mh);
      g.fillStyle = "#fff";
      g.beginPath();
      g.ellipse(mw / 2, mh * 0.42, mw * 0.36, mh * 0.36, 0, 0, 6.283);
      g.fill();
      if (ctx.frontImg.naturalWidth) {
        const v = st.bc.view;
        g.globalCompositeOperation = "destination-out";
        g.drawImage(ctx.frontImg, (-v.ox - F.x) * k, (-v.oy - F.y) * k, v.fw * k, v.fh * k);
        g.globalCompositeOperation = "source-over";
      }
      ctx._shapeFallback = true;
    } else ctx._shapeFallback = false;
    return c;
  },

  async next(ctx) {
    const U = KP.u,
      A = KP.audio,
      C = KP.care,
      S = ctx.S,
      st = ctx.st;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && !st.dead;
    S.reset();
    S.dropSkin();
    ctx.track = null;
    ctx.say("누가 나올까? 🛁"); // 지난 판 안내("수건으로…")가 말풍선에 남지 않게
    ctx.rest.classList.add("hide");
    ctx.scene.querySelectorAll(".ba-toy,.ba-hat").forEach((e) => e.remove());
    let hat = null; // 거품 모자 (머리를 따라감)
    let relay = null, // 거품 놀이 물건 다시 놓기 (화면을 돌리면 비눗방울이 화면 밖에 남아 끝낼 수 없었음)
      relayT = null;
    KP.care.turnSeen("bath", ctx.turn);
    const dirt = ctx.DIRT[ctx.turn % ctx.DIRT.length];
    ctx.stage = "enter";
    ctx.baState = null;

    /* ---------- 인형 ---------- */
    const pick = this.pickDoll(ctx);
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    let act;
    try {
      act = st.gl ? await KP.dollActor.create(st, pick) : await KP.dollActor.create2D(st, pick);
    } catch (e) {
      console.warn("인형 준비 실패", e && e.message);
      if (!live()) return;
      act = await KP.dollActor.create2D(st, { species: "dog" });
    }
    if (!act) return;
    if (!live()) return act.dispose();
    ctx.actor = act;
    // 자리: 욕조 가운데. 발은 물속(그림 v 0.593), 머리 꼭대기는 그림 v 0.07 → 물 위로 몸 위쪽 3/4
    const FOOT = [0.5, 0.593], TOPV = 0.07;
    const layout = () => {
      const g = st.bc.ground(FOOT[0], FOOT[1]) || st.spot("x");
      const fp = st.uvToPx(FOOT[0], FOOT[1]), tp = st.uvToPx(FOOT[0], TOPV);
      act.setH(st.fitH(g[0], g[1], (fp.y - tp.y) / st.h));
      return g;
    };
    let seat = layout();
    let entering = true;
    let shapeT = null;
    st.onResize = () => {
      seat = layout();
      if (!entering && !act._jump) act.place(seat[0], seat[1]);
      // 화면 크기가 바뀌면 모양만 다시 뜸 (진흙·거품 층은 틀 비율이라 그대로)
      if (relay) {
        ctx.cancel(relayT);
        relayT = ctx.after(120, () => live() && relay && relay());
      }
      if (S.skin) {
        ctx.cancel(shapeT);
        shapeT = ctx.after(300, () => {
          if (!live() || !S.skin) return;
          S.skin.shape = this.captureShape(ctx, ctx.F, { w: S.skin.w, h: S.skin.h });        });
      }
    };
    const offX = () => {
      const b = act.box();
      return seat[0] + st.pxToWorld(seat[0], seat[1], st.w - st.project(seat[0], 0, seat[1]).x + b.w / 2 + 20);
    };
    act.place(offX(), seat[1]);
    act.mood("normal");
    const name = act.name;
    // 화면에 붙는 것들 (매 장면)
    const restAt = (u, v, s) => {
      const p = st.uvToPx(u, v);
      return [U.clamp(p.x - s / 2, 6, st.w - s - 6), U.clamp(p.y - s / 2, 6, st.h - s - 6)];
    };
    let restTool = null;
    ctx.track = () => {
      const b = act.box();
      ctx.F = { x: b.l - b.w * 0.12, y: b.t - b.h * 0.06, w: b.w * 1.24, h: b.h * 1.12 };
      const fh = st.bc.view.fh;
      // 오리: 인형 왼쪽 물 위 (좁은 화면이면 가장자리 안쪽)
      const ds = Math.max(72, fh * 0.11); // 폰 가로에서도 72px
      const dp = st.uvToPx(0.335, 0.425);
      const dx = U.clamp(Math.min(dp.x, b.l - ds * 0.35) - ds / 2, 4, st.w - ds - 4);
      ctx.duck.style.cssText = `--s:${ds}px;transform:translate(${dx}px,${dp.y - ds * 0.72}px)`;
      // 쉬고 있는 도구: 욕조 오른쪽 가장자리 위
      if (restTool) {
        const rs = Math.max(64, fh * 0.13);
        const [rx, ry] = restAt(0.735, 0.355, rs);
        const lx = b.r + 4 + rs > st.w ? rx : Math.max(rx, b.r + 4);
        ctx.rest.style.cssText = `--s:${rs}px;left:${lx}px;top:${ry}px`;
        ctx.rest.classList.toggle("hide", S.toolEl.classList.contains("on"));
      }
      if (hat) {
        const h = act.anchor("headTop");
        hat.style.transform = `translate(${h.x}px,${h.y}px) scale(${b.w / hat._bw})`;
      }
      // 비누로 문지르는 동안 간지러워 웃음
      if (ctx.stage === "soap") act.mood(S.toolEl.classList.contains("on") ? "happy" : "normal");
    };
    const dollPt = () => {
      const r = ctx.scene.getBoundingClientRect(), p = act.anchor("chest");
      return { x: r.left + p.x, y: r.top + p.y };
    };

    /* ---------- 들어오기: 폴짝 → 첨벙 ---------- */
    let line = "진흙투성이 " + name + "! 깨끗이 씻겨 줘요!";
    if (dirt.line) line = dirt.line;
    else if (!(KP.voice._natUrls && KP.voice._natUrls(line))) line = "진흙투성이 친구! 깨끗이 씻겨 줘요!";
    await Promise.race([act.jumpTo(seat[0], seat[1], 0.85, 0.55), ctx.wait(1300)]);
    if (!live()) return;
    entering = false;
    act.place(seat[0], seat[1]);
    A.sfx("water");
    A.tone(320, { to: 120, dur: 0.18, vol: 0.18, type: "sine" });
    {
      const w = st.uvToPx(0.5, 0.44);
      S.burst(w.x - act.box().w * 0.3, w.y, 10, "drop", 1);
      S.burst(w.x + act.box().w * 0.3, w.y, 10, "drop", 1);
      C.pop(ctx, ctx.scene, w.x, act.box().t, "첨벙!");
    }
    ctx.say(line + " 🛁");
    await ctx.wait(650); // 자리 잡고 고개가 정면을 볼 때까지
    if (!live()) return;

    /* ---------- 표면: 인형 모양 + 진흙 ---------- */
    ctx.track();
    const shape = this.captureShape(ctx, ctx.F);
    S.setSkin(shape, { el: ctx.skinCv });
    // 오리가 가린 곳은 뺌 (거기를 누르면 문지르기 대신 오리가 꽥 → 좁은 화면에서 못 끝냄)
    const dr = ctx.duck.getBoundingClientRect(), sr = ctx.scene.getBoundingClientRect();
    const free = (p) => {
      const x = sr.left + ctx.F.x + p.x * ctx.F.w, y = sr.top + ctx.F.y + p.y * ctx.F.h;
      return x < dr.left - 24 || x > dr.right + 24 || y < dr.top - 12 || y > dr.bottom + 12;
    };
    const body = C.ptsIn(shape, 10, 0.025).filter(free);
    const mudN = [5, 6, 8][lv - 1];
    const cand = C.ptsIn(shape, 12, 0.06).filter(free);
    // 진흙 점 = 비누 구간의 문지를 곳 (zone soap) → 진흙을 다 찾아 문지르면 비누 끝
    const mud = C.spread(cand.length >= mudN ? cand : body, mudN, ctx.F.w / ctx.F.h).map((p, i) => {
      const col = dirt.cols[i % dirt.cols.length];
      return { zone: "soap", x: p.x, y: p.y, r: U.randf(0.13, 0.18), need: 1.6, col, core: dirt.core === true ? col : dirt.core, seed: Math.random() };
    });
    const mudXY = mud.map((m) => ({ x: m.x, y: m.y }));
    // 이번 판 순서: 1단계는 수건 없이 털기, 2단계는 판마다 수건/털기 번갈아, 3단계는 수건
    const useTowel = lv === 3 || (lv === 2 && ctx.turn % 2 === 0);
    S.skinMud(mud);
    ctx.mud = mud;
    // 점검용
    ctx.baState = () => ({ tok, stage: ctx.stage, on: S.on, painted: act.painted, gl: !!st.gl, who: name, fallback: !!ctx._shapeFallback, prog: S.zones[ctx.stage] ? S.prog(ctx.stage) : 0 });
    ctx.baPt = (u, v) => {
      const r = ctx.scene.getBoundingClientRect();
      return { x: r.left + ctx.F.x + u * ctx.F.w, y: r.top + ctx.F.y + v * ctx.F.h };
    };
    ctx.baBody = () => body;
    await ctx.wait(1200);
    if (!live()) return;

    /* ---------- 단계: 비누 → 샤워기 → 수건 ---------- */
    const setTool = (tool) => {
      restTool = tool;
      ctx.rest.innerHTML = '<img alt="" src="' + ctx.IMG + tool + '.png">'; // 쉬는 도구는 그림만 (물줄기 없이)
      ctx.rest.classList.remove("hide");
      U.replay(ctx.rest, "pop");
      S.setTool(ctx.TOOLS[tool], Math.max(70, ctx.F.w * 0.36));
    };
    let lastWater = 0;
    /** pts: 문지를 곳(없으면 온몸 격자) */
    const stage = (tool, mode, say, need, pts) =>
      new Promise((res) => {
        S.reset(true);
        if (pts) S.add(pts);
        else S.add(body.map((p) => ({ zone: tool, x: p.x, y: p.y, need })));
        S.mode = mode;
        // 진흙 찾기(비누)는 3/4 이상, 샤워·수건은 1단계 60%·그 위 70%
        S.need = tool === "soap" ? 0.74 : lv === 1 ? 0.6 : 0.7;
        ctx.stage = tool;
        setTool(tool);
        S.sound =
          tool === "shower"
            ? () => {
                if (Date.now() - lastWater > 260) (lastWater = Date.now()), A.sfx("water");
              }
            : () => A.sfx("rub");
        let rubD = 0;
        S.onRub = (x, y, len) => {
          rubD += len;
          if (rubD > 110) {
            rubD = 0;
            if (tool === "soap") A.sfx("bubble");
            const part = act.hit(x, y, ["chest", "belly", "forehead", "cheekR", "cheekL", "armR", "armL"]);
            if (part) act.poke(part, -0.012, 0.12); // 만진 자리가 살짝 쏙
          }
        };
        if (tool === "soap") ctx.say(say, false), KP.voice.say(say.replace(/\p{Extended_Pictographic}|️/gu, ""), { queue: true }); // 앞의 "…투성이 친구! 깨끗이 씻겨 줘요!"를 자르지 않게 이어서
        else ctx.say(say);
        // 진흙 찾기 판은 아직 남은 진흙(문지를 곳)을 가리킴
        const spotPt = () => {
          const q = S.spots.find((z) => z.zone === tool && z.life > 0 && !z.fade);
          if (!q) return dollPt();
          const r = ctx.scene.getBoundingClientRect();
          return { x: r.left + ctx.F.x + q.x * ctx.F.w, y: r.top + ctx.F.y + q.y * ctx.F.h };
        };
        ctx.hint(pts ? spotPt : dollPt, say);
        S.on = true;
        S.onZone = (k) => {
          if (k !== tool) return;
          S.on = false;
          ctx.hint(null);
          res();
        };
      });
    const cx = () => ctx.F.x + ctx.F.w / 2;
    const topY = () => Math.max(56, act.box().t + act.box().h * 0.08); // 떠오르는 글자가 위로 잘리지 않게

    await stage("soap", { foam: true }, "비누로 거품을 뽀글뽀글 문질러요! 🧼", 1.4, mud);
    if (!live()) return;
    S.skinFade("dirt"); // 남은 진흙은 스르륵
    act.mood("happy");
    A.sfx("bubble");
    C.pop(ctx, ctx.scene, cx(), topY(), "뽀글뽀글");
    await ctx.wait(800);
    if (!live()) return;
    act.mood("normal");

    /* ---------- 비누와 샤워 사이: 거품 놀이 하나 (판마다 다름, 틀림 없음) ---------- */
    S.reset(true);
    ctx.stage = "play";
    restTool = null;
    ctx.rest.classList.add("hide");
    const doneToy = (e) => {
      delete e.dataset.next;
      ctx.after(1, () => ctx.hint(() => ctx.scene.querySelector('.ba-toy[data-next="1"]'), ctx.instr));
    };
    const toys = (n, at, make, onTap) =>
      new Promise((res) => {
        let left = n;
        const els = [];
        const put = (e, i) => {
          const [x, y, s] = at(i);
          e.style.cssText = `--s:${s}px;left:${U.clamp(x, s * 0.55, st.w - s * 0.55)}px;top:${U.clamp(y, s * 0.6, st.h - s * 0.6)}px;animation-delay:${i * 70}ms`;
        };
        relay = () => els.forEach(put);
        for (let i = 0; i < n; i++) {
          const e = make(i);
          els.push(e);
          put(e, i);
          e.dataset.next = "1";
          ctx.scene.appendChild(e);
          ctx.fast(e, () => {
            if (!live() || !e.dataset.next) return;
            doneToy(e);
            onTap(e, n - left);
            if (--left === 0) res();
          });
        }
        ctx.hint(() => ctx.scene.querySelector('.ba-toy[data-next="1"]'), ctx.instr);
      });
    const play = ctx.PLAYS[(ctx.turn + Math.floor(ctx.turn / ctx.DIRT.length)) % ctx.PLAYS.length]; // 한 바퀴 돌면 얼룩과 놀이의 짝이 바뀜
    let box, sz;
    const measure = () => ((box = act.box()), (sz = U.clamp(st.bc.view.fh * 0.17, 76, 130)));
    measure();
    if (play === "bubbles") {
      ctx.say("비눗방울을 콕 눌러 봐요! 🫧");
      const SPOT = [[-0.95, 0.12], [0.95, 0.1], [-0.62, 0.52], [0.68, 0.5], [-0.3, 0.02], [0.36, 0.72]];
      await toys(6, (i) => measure() && [box.cx + SPOT[i][0] * Math.min(box.w * 0.95, st.w * 0.42), box.t + SPOT[i][1] * box.h * 0.8, sz * (i % 2 ? 1 : 0.86)], () => U.el("div", "ba-toy ba-bub", "<i></i>"), (e, k) => {
        A.sfx("pop");
        A.note(["C5", "D5", "E5", "G5", "A5", "C6"][k % 6], { inst: "bell", dur: 0.3, vol: 0.18 });
        const x = parseFloat(e.style.left), y = parseFloat(e.style.top);
        S.burst(x, y, 9, "drop", 0.7);
        C.pop(ctx, ctx.scene, x, y, "퐁!");
        e.remove();
        act.mood("happy");
      });
    } else if (play === "toys") {
      ctx.say("거품 속에 누가 숨었을까?");
      const PET = U.sample(["🐠", "🐢", "🐙", "🦀", "🐳", "⛵"], 3), W = [[0.4, 0.45], [0.5, 0.475], [0.605, 0.45]]; // 물 위
      const gap = () => measure() && Math.max(sz * 1.12, 0.12 * st.bc.view.fw);
      await toys(3, (i) => [st.uvToPx(0.5, 0.5).x + (i - 1) * gap(), st.uvToPx(W[i][0], W[i][1]).y, sz * 1.1], (i) => U.el("div", "ba-toy", KP.E(PET[i]) + '<i class="ba-puff"></i>'), (e, k) => {
        e.classList.add("found");
        A.sfx("bubble");
        A.note(["C5", "E5", "G5"][k % 3], { inst: "marimba", dur: 0.3, vol: 0.2 });
        KP.voice.say(k === 2 ? "모두 찾았다!" : "찾았다!");
        S.burst(parseFloat(e.style.left), parseFloat(e.style.top), 8, "drop", 0.7);
        act.happy();
      });
    } else {
      // 거품 모자: 머리(누르는 곳)를 콕콕 → 거품이 점점 높이
      ctx.say("머리를 콕콕! 거품 모자를 만들어요!");
      hat = U.el("div", "ba-hat");
      hat._bw = box.w; // 이 크기에 맞춰 만듦 (화면을 돌리면 인형 크기에 맞춰 늘이고 줄임)
      ctx.scene.appendChild(hat);
      const hw = box.w * 0.62, LAY = [[-0.42, 0.02, 0.62], [0.42, 0.02, 0.62], [0, -0.06, 0.8], [-0.2, -0.34, 0.6], [0.22, -0.34, 0.6], [0, -0.6, 0.55], [0.06, -0.86, 0.36]];
      const PUT = [[0, 1, 2], [3, 4], [5, 6]];
      const zone = U.el("div", "ba-toy");
      (relay = () => {
        const b = measure() && act.box(), h = act.anchor("headTop"), hs = Math.max(sz * 1.2, b.w * 0.7);
        zone.style.cssText = `--s:${hs}px;left:${h.x}px;top:${Math.max(hs * 0.52, h.y + hs * 0.15)}px`;
      })();
      zone.dataset.next = "1";
      ctx.scene.appendChild(zone);
      ctx.hint(() => zone, ctx.instr);
      await new Promise((res) => {
        let k = 0;
        ctx.fast(zone, () => {
          if (!live() || k > 2) return;
          for (const j of PUT[k]) {
            const [ux, uy, us] = LAY[j], p = U.el("i", "ba-puff"), s = hw * us * 0.8;
            p.style.cssText = `width:${s}px;height:${s}px;left:${ux * hw * 0.8 - s / 2}px;top:${uy * hw * 0.8 - s / 2 + hw * 0.1}px`;
            hat.appendChild(p);
          }
          A.sfx("bubble");
          A.note(["C5", "E5", "G5"][k], { inst: "marimba", dur: 0.3, vol: 0.2 });
          act.react("forehead", -0.02);
          const h = act.anchor("headTop");
          C.pop(ctx, ctx.scene, h.x + box.w * 0.4, Math.max(56, h.y), ["뽀글", "뽀글뽀글", "짠!"][k]);
          if (++k === 3) res();
        });
      });
      zone.remove();
    }
    if (!live()) return;
    if (play !== "toys") relay = null; // 찾은 장난감은 샤워 동안 더 떠 있음
    ctx.hint(null);
    act.happy();
    A.sfx("sparkle");
    await Promise.all([ctx.wait(play === "toys" ? 1100 : 800), Promise.race([play === "hat" ? KP.voice.say("거품 모자 완성!") : ctx.wait(1), ctx.wait(2300)])]);
    if (!live()) return;
    for (const e of ctx.scene.querySelectorAll(".ba-toy")) ctx.after(2600, () => e.remove()); // 찾은 장난감은 샤워 동안 잠깐 더 둥실
    act.mood("normal");

    // 1단계: 거품 묻은 곳(진흙 자리)만 / 2·3단계: 진흙 자리 + 몇 군데 더 — 나머지 거품은 스르륵
    const rinseAt = lv === 1 ? mudXY : mudXY.slice(0, 5).concat(U.sample(body, lv === 2 ? 3 : 5));
    if (hat) rinseAt.push(body.reduce((a, p) => (p.y < a.y ? p : a), body[0])); // 거품 모자도 씻겨 내려가게
    await stage("shower", { unfoam: true, drops: true }, "샤워기로 거품을 씻어요! 🚿", 1.2, rinseAt.map((p) => ({ zone: "shower", x: p.x, y: p.y, r: 0.2, need: 1 })));
    if (!live()) return;
    if (hat) {
      hat.classList.add("off");
      A.sfx("bubble");
    }
    S.skinFade("foam");
    A.sfx("water");
    C.pop(ctx, ctx.scene, cx(), topY(), "쏴아");
    await ctx.wait(800);
    if (!live()) return;

    if (useTowel) {
      // 물기가 아직 없는 곳도 촉촉하게 (수건으로 닦을 게 보이게)
      S.skinFill("wet", 0.8);
      await stage("towel", { dry: true, sparkle: true }, "수건으로 보송보송 닦아요!", 1.0, U.sample(body, 7).map((p) => ({ zone: "towel", x: p.x, y: p.y, r: 0.12, need: 1.1 })));
      if (!live()) return;
      S.skinFade("wet");
    } else ctx.after(900, () => live() && S.skinFade("wet")); // 수건 없는 판: 부르르 털어서 마름
    ctx.stage = "shake";
    if (hat) hat.remove(), (hat = null);
    restTool = null;
    ctx.rest.classList.add("hide");

    /* ---------- 부르르 → 기뻐하기 ---------- */
    C.pop(ctx, ctx.scene, cx(), topY(), "부르르", true);
    A.sfx("boing");
    for (let i = 0; i < 6; i++) ctx.after(i * 120, () => A.noise({ dur: 0.08, vol: 0.06, bp: 1800, q: 1.2 }));
    const t0 = st.time, DUR = 1.2;
    const shake = (dt, t) => {
      const e = (t - t0) / DUR;
      if (e >= 1) {
        act.play.sway = act.play.tilt = 0;
        st.updaters = st.updaters.filter((f) => f !== shake);
        return;
      }
      const env = Math.sin(Math.PI * Math.min(1, e * 1.3));
      act.play.sway = Math.sin(t * 44) * 0.085 * env;
      act.play.tilt = Math.sin(t * 38 + 1) * 0.14 * env;
    };
    st.updaters.push(shake);
    for (let i = 0; i < 6; i++)
      ctx.after(i * 180, () => {
        const b = act.box();
        S.burst(b.l + b.w * 0.15, b.t + b.h * U.randf(0.25, 0.6), 5, "drop", 0.9);
        S.burst(b.r - b.w * 0.15, b.t + b.h * U.randf(0.25, 0.6), 5, "drop", 0.9);
      });
    await ctx.wait(1300);
    if (!live()) return;
    act.mood("happy");
    act.happy();
    const b = act.box();
    S.burst(b.cx, b.t + b.h * 0.35, 30, "star", 1.1);
    KP.pfx.hearts(ctx.scene, b.cx, b.t + b.h * 0.1, 4, ctx);
    A.sfx("sparkle");
    await ctx.wait(900);
    if (!live()) return;
    ctx.score.add();
    ctx.round++;
    ctx.turn++;
    const big = ctx.round % 4 === 0;
    const msg = big ? "{부름} 목욕 최고!" : U.pick(["뽀송뽀송 깨끗해!", "깨끗해졌어요!", "{부름} 고마워요!"]);
    // 말은 자연 음성이 있는 문장으로 ("목욕 최고!"·"뽀송뽀송 깨끗해!"는 녹음 전)
    const say = msg === "{부름} 목욕 최고!" ? "{부름} 최고예요!" : msg === "뽀송뽀송 깨끗해!" ? "깨끗해졌어요!" : msg;
    ctx.noStar(); // 문지르기만 하면 끝나는 판(틀릴 수 없음) → 열쇠 별 없음
    const ok = await ctx.win({ big, msg, say });
    if (ok && live()) this.next(ctx);
  },
});

;

/* ==== js/games/play/brush.js ==== */
/* 치카치카 양치 — 입을 크게 벌린 점토 하마(그림)의 이를 점토 칫솔로 닦아요
   - 이 12개(위 6 · 아래 6)의 자리는 그림에 맡기지 않고 코드 데이터(TEETH, 그림 px 사각형)로 정함 → 화면 크기와 상관없이 제자리
   - 이 모양을 '표면 마스크'(KP.care setSkin)로 넘겨: 누런 막·치석(dirt)·치약 거품(foam)은 이 안에서만 생기고 문지른 자리만 지워짐
     → 문지른 이만 하얗게 밝아짐. 세균·얼룩 친구(점토 그림)는 문지르면 작아지다 '뿅'. 이 하나가 다 깨끗하면 반짝 광택 + 별
   - 구역 4곳: 위 앞니 · 아래 앞니 · 위 안쪽 이 · 아래 안쪽 이 (구역마다 85% 닦으면 반짝) — 문지른 거리로 지워짐(톡 누르기로는 안 지워짐)
   - 흐름: 치약 꾹(장면 속 치약을 누름) → 칫솔로 치카치카 → 컵을 누르면 물을 머금고 볼이 부풀었다(웃는 하마 그림 + 살짝 늘이기) '퉤!' → 웃는 하마
   - 단계: 1 앞니 위·아래 두 구역(안내) → 2 세 구역을 차례로(안내) → 3 네 구역 안내 없이 골고루(멈추면 덜 닦인 곳이 반짝). 시간 제한 없음
   - 판마다 다르게: 하마 색(보라 → 분홍·초록·갈색)·이에 낀 것(얼룩 → 초콜릿·브로콜리·딸기). 세균이 뿅 하면 "으악, 미끄러워!"
   - 아이가 칠한 인형 친구(정면 그림)가 옆에서 작은 칫솔로 따라 하며 응원
   공통 도우미: js/games/play/_care.js (KP.care) */
"use strict";
KP.game({
  id: "brush",
  icon: "🪥",
  name: "치카치카 양치",
  cat: "play",
  levels: 3,
  score: "🦷",
  setup(ctx) {
    const U = KP.u;
    const IMG = (ctx.IMG = "assets/play-clay/brush/");
    KP.care.css();
    KP.css("brush", `
      .br-scene{background:#acd5f0}
      .br-face{position:absolute;left:0;top:0;z-index:1;pointer-events:none;transform-origin:50% 72%;transition:transform .35s cubic-bezier(.3,1.5,.5,1)}
      .br-face img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;transition:opacity .25s}
      .br-face canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;transition:opacity .25s}
      .br-face .smile{opacity:0}
      .br-face.closed .smile{opacity:1}
      .br-face.puff{animation:br-puff .5s ease-in-out infinite alternate}
      @keyframes br-puff{from{transform:scale(1.06,1.01)}to{transform:scale(1.11,1.02)}}
      .br-face.pop{animation:br-pt .45s ease-out}
      @keyframes br-pt{30%{transform:scale(.95,1.05)}70%{transform:scale(1.02,.99)}}
      .br-shine{position:absolute;left:0;top:0;width:100%;height:100%;z-index:2;pointer-events:none}
      .br-water{position:absolute;z-index:3;pointer-events:none;border-radius:50%;overflow:hidden;opacity:0;transition:opacity .3s}
      .br-water i{position:absolute;left:0;right:0;bottom:0;height:0;transition:height .8s ease;
        background:linear-gradient(rgba(190,230,255,.55),rgba(110,185,240,.6));box-shadow:inset 0 6px 8px rgba(255,255,255,.6)}
      .br-water i{border-radius:45% 45% 0 0/14% 14% 0 0}
      .br-water.on{opacity:1}
      .br-shelf{position:absolute;left:0;top:0;z-index:4;pointer-events:none;border-radius:999px;
        background:linear-gradient(#fff6e6,#f1dfc2 55%,#dcc3a0);box-shadow:0 6px 8px rgba(60,70,110,.25),inset 0 2px 0 rgba(255,255,255,.8)}
      .br-water.on i{height:62%}
      .br-obj{position:absolute;left:0;top:0;z-index:6;touch-action:manipulation;cursor:pointer;transition:transform .55s cubic-bezier(.4,0,.3,1),opacity .3s}
      .br-obj img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 6px 5px rgba(40,60,90,.28))}
      .br-obj.glow img{animation:br-glow 1.1s ease-in-out infinite alternate}
      @keyframes br-glow{from{filter:drop-shadow(0 6px 5px rgba(40,60,90,.28))}to{filter:drop-shadow(0 0 10px rgba(255,205,40,1)) drop-shadow(0 0 3px #fff)}}
      .br-obj.press img{animation:br-press .35s ease-out}
      @keyframes br-press{40%{transform:scale(1.08,.8)}}
      .br-obj.off{opacity:0;pointer-events:none}
      .br-rest{pointer-events:none}
      .br-rest .paste,.kc-tool .paste{position:absolute;width:24%;height:13%;border-radius:50% 50% 45% 45%;opacity:0;transition:opacity .2s;
        background:linear-gradient(180deg,#fff 0 40%,#9fd3ff 40% 60%,#ff9fbf 60% 80%,#fff 80%);box-shadow:0 2px 2px rgba(0,0,0,.15)}
      .br-rest .paste{left:72%;top:4%;transform:rotate(42deg)}
      .br-rest.pasted .paste,.kc-tool .br-tb.pasted .paste{opacity:1}
      .kc-tool .br-tb{position:relative;width:100%;height:100%}
      .kc-tool .br-tb img{position:absolute;width:170%;height:auto;left:-89%;top:-9%;transform:none;filter:drop-shadow(0 6px 5px rgba(0,0,0,.25))}
      .kc-tool .br-tb .paste{left:30%;top:24%;transform:rotate(42deg)}
      .br-pal{position:absolute;left:0;top:0;z-index:6;pointer-events:none;transition:opacity .3s}
      .br-pal>img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 6px 5px rgba(40,60,90,.3))}
      .br-pal.hop>img{animation:br-hop .5s ease-in-out 2}
      @keyframes br-hop{50%{transform:translateY(-14%) scale(1.04)}}
      .br-pal .mini{position:absolute;left:58%;top:34%;width:46%;height:46%;transform-origin:20% 80%;transform:rotate(-20deg)}
      .br-pal .mini img{width:100%;height:100%;object-fit:contain;display:block}
      .br-pal.go .mini{animation:br-mini .22s ease-in-out infinite alternate}
      @keyframes br-mini{from{transform:rotate(-34deg) translateX(-6%)}to{transform:rotate(-8deg) translateX(6%)}}
      .br-scene .kc-zone{border:0;border-radius:22px;background:rgba(255,246,190,.16)}
      /* 구역 빛: 약한 빛(::before)·강한 빛(::after)을 따로 그려 두고 서로 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임). 테두리가 없으니 inset:0 */
      .br-scene .kc-zone::before,.br-scene .kc-zone::after{inset:0}
      .br-scene .kc-zone::before{box-shadow:0 0 0 3px rgba(255,215,70,.35),0 0 14px 4px rgba(255,235,140,.25)}
      .br-scene .kc-zone::after{box-shadow:0 0 0 6px rgba(255,215,70,.8),0 0 22px 10px rgba(255,240,160,.5)}
      .br-scene .kc-zone.on{animation:none}
      .br-scene .kc-zone.on::before{animation:br-zoneA 1.2s ease-in-out infinite alternate}
      .br-scene .kc-zone.on::after{animation:br-zone 1.2s ease-in-out infinite alternate}
      @keyframes br-zoneA{from{opacity:1}to{opacity:0}}
      @keyframes br-zone{from{opacity:0}to{opacity:1}}
      .br-star{position:absolute;left:0;top:0;z-index:7;pointer-events:none;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5) 0 0 calc(var(--s)*-.5);animation:br-star 1s ease-out forwards}
      .br-star img{width:100%;height:100%;display:block}
      @keyframes br-star{0%{transform:scale(.2) rotate(-20deg);opacity:0}30%{transform:scale(1.15) rotate(8deg);opacity:1}100%{transform:translateY(-40%) scale(.8) rotate(0);opacity:0}}
      .br-load{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9;background:rgba(255,255,255,.85);border-radius:999px;padding:.4em 1em;font-size:22px}
    `);
    const scene = (ctx.scene = U.el("div", "kc-scene br-scene"));
    ctx.body.appendChild(scene);
    const mk = (cls, html = "", tag = "div") => {
      const e = U.el(tag, cls, html);
      scene.appendChild(e);
      return e;
    };
    ctx.face = mk("br-face", '<img alt="" class="open" draggable="false" src="' + IMG + 'open.jpg"><img alt="" class="smile" draggable="false" src="' + IMG + 'smile.jpg">');
    ctx.shine = mk("br-shine", "", "canvas");
    ctx.water = mk("br-water", "<i></i>");
    ctx.shelf = mk("br-shelf");
    ctx.S = KP.care.surface(ctx, scene, { frame: () => ctx.F, pass: true });
    ctx.tube = mk("br-obj br-tube", '<img alt="" draggable="false" src="' + IMG + 'paste.png">');
    ctx.tube.setAttribute("aria-label", "치약");
    ctx.rest = mk("br-obj br-rest", '<img alt="" draggable="false" src="' + IMG + 'brush.png"><i class="paste"></i>');
    ctx.cup = mk("br-obj br-cup", '<img alt="" draggable="false" src="' + IMG + 'cup.png">');
    ctx.cup.setAttribute("aria-label", "컵");
    ctx.pal = mk("br-pal", '<img alt=""><span class="mini"><img alt="" src="' + IMG + 'brush.png"></span>');
    // 하마 얼굴·칫솔·친구를 눌러도 반응 (닦는 동안은 문지르기가 반응). 거듭 누르면 지금 누를 것(치약·컵)이 살짝 흔들림
    KP.toy.poke(ctx, scene, { skip: ".br-tube,.br-cup", off: () => ctx.S.on, friends: () => [ctx.pal], nudge: () => (ctx.onTube ? ctx.tube : ctx.onCup ? ctx.cup : null) });
    ctx.tube.addEventListener("click", () => ctx.onTube && ctx.onTube());
    ctx.cup.addEventListener("click", () => ctx.onCup && ctx.onCup());
    ctx.zoneEls = {};
    ctx.F = { x: 0, y: 0, w: 1, h: 1 };
    // 그림(1344×752) 기준 자리. 입 틀(MOUTH) 안에서 이 사각형(시계 방향 4꼭짓점, 그림 px) — tools/out/teeth-measure.js 로 잰 값
    ctx.IW = 1344;
    ctx.IH = 752;
    ctx.MOUTH = { x: 395, y: 380, w: 550, h: 320 };
    const UP = [
      [[418, 409], [486, 417], [482, 456], [414, 448]],
      [[496, 408], [571, 410], [570, 452], [495, 450]],
      [[581, 404], [666, 404], [666, 450], [581, 450]],
      [[680, 403], [766, 403], [766, 450], [680, 450]],
      [[774, 408], [849, 406], [850, 450], [775, 451]],
      [[853, 414], [923, 406], [928, 449], [858, 457]],
    ];
    const LO = [
      [[471, 538], [518, 598], [477, 629], [431, 569]],
      [[509, 588], [582, 617], [560, 670], [488, 640]],
      [[579, 613], [663, 624], [655, 682], [572, 672]],
      [[663, 622], [746, 617], [749, 677], [666, 681]],
      [[742, 620], [819, 590], [840, 646], [763, 676]],
      [[865, 544], [904, 581], [847, 641], [808, 605]],
    ];
    const M = ctx.MOUTH;
    const norm = (q) => q.map(([x, y]) => [(x - M.x) / M.w, (y - M.y) / M.h]);
    ctx.TEETH = [];
    UP.forEach((q, i) => ctx.TEETH.push({ row: "u", i, back: i === 0 || i === 5, q: norm(q) }));
    LO.forEach((q, i) => ctx.TEETH.push({ row: "l", i, back: i === 0 || i === 5, q: norm(q) }));
    for (const t of ctx.TEETH) {
      const xs = t.q.map((p) => p[0]), ys = t.q.map((p) => p[1]);
      t.x = Math.min(...xs);
      t.y = Math.min(...ys);
      t.w = Math.max(...xs) - t.x;
      t.h = Math.max(...ys) - t.y;
      // 사각형 안 점 (u: 첫 변 방향, v: 둘째 변 방향 0~1)
      t.at = (u, v) => {
        const [a, b, c, d] = t.q;
        const tx = a[0] + (b[0] - a[0]) * u, ty = a[1] + (b[1] - a[1]) * u, bx = d[0] + (c[0] - d[0]) * u, by = d[1] + (c[1] - d[1]) * u;
        return { x: tx + (bx - tx) * v, y: ty + (by - ty) * v };
      };
    }
    const T = ctx.TEETH;
    ctx.ZONES = {
      uf: { say: "위쪽 앞니를 치카치카!", teeth: T.filter((t) => t.row === "u" && !t.back) },
      lf: { say: "아래쪽 앞니를 치카치카!", teeth: T.filter((t) => t.row === "l" && !t.back) },
      ub: { say: "위쪽 안쪽 이를 닦아요!", teeth: T.filter((t) => t.row === "u" && t.back) },
      lb: { say: "아래쪽 안쪽 이를 닦아요!", teeth: T.filter((t) => t.row === "l" && t.back) },
    };
    // 이 모양 (표면 마스크) — 틀(MOUTH) 비율의 작은 캔버스
    ctx.shape = (() => {
      const c = document.createElement("canvas");
      c.width = 300;
      c.height = Math.round((300 * M.h) / M.w);
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.strokeStyle = "#fff";
      g.lineJoin = "round";
      g.lineWidth = 3;
      for (const t of T) {
        g.beginPath();
        t.q.forEach(([x, y], i) => (i ? g.lineTo(x * c.width, y * c.height) : g.moveTo(x * c.width, y * c.height)));
        g.closePath();
        g.fill();
        g.stroke();
      }
      return c;
    })();
    // 소품 그림 (캔버스에 그릴 것)
    ctx.PIC = {};
    for (const k of ["germ", "stain", "star"]) {
      const im = new Image();
      im.src = IMG + k + ".png";
      ctx.PIC[k] = im;
    }
    // 이에 낀 것 (판마다) — ask 없음 = 세균 이야기
    ctx.FOOD = [
      { ask: "하마 이에 세균이 있어요!" },
      { em: "🍫", ask: "하마가 초콜릿을 먹었어요!" },
      { em: "🥦", ask: "하마가 브로콜리를 먹었어요!" },
      { em: "🍓", ask: "하마가 딸기를 먹었어요!" },
    ];
    KP.loadE(ctx.FOOD.filter((f) => f.em).map((f) => f.em));
    ctx.HUES = [null, 335, 135, 28]; // 하마 색 (null = 원래 보라)
    ctx.tint = []; // 색을 바꾼 하마 그림: 원래 그림 바로 위에 겹치는 캔버스 두 장 (setHippo)
    ctx.token = 0;
  },

  /** 하마 색 바꾸기: 보라색 점만 골라 색상(hue)을 돌림 — 이·입안·하늘은 그대로. 조금씩 나눠 칠함(저가 기기) */
  async paintHippo(ctx, hue, ok) {
    const W = ctx.IW, H = ctx.IH, STEP = 47, out = [];
    if (hue == null) return out;
    try {
      for (const cls of ["open", "smile"]) {
        const im = ctx.face.querySelector("img." + cls), cv = KP.u.el("canvas", cls);
        if (!im.naturalWidth) return [];
        out.push(cv);
        cv.width = W;
        cv.height = H;
        const g = cv.getContext("2d", { willReadFrequently: true });
        g.drawImage(im, 0, 0, W, H);
        for (let y = 0; y < H; y += STEP) {
          const id = g.getImageData(0, y, W, Math.min(STEP, H - y)), d = id.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], gg = d[i + 1], b = d[i + 2], c = b - gg;
            if (c < 14 || gg > r || r > b * 1.1) continue; // 보라 = 파랑이 가장 크고 초록이 가장 작음
            const k = Math.min(1, (c - 14) / 16), mx = Math.max(r, b), mn = Math.max(0, gg - (mx - gg) * 0.45), cc = mx - mn; // 조금 더 알록달록하게
            let h = (hue + 60 * ((r - gg) / c - 0.45) * 0.5) / 60; // 원래의 작은 색 차이는 조금 남김
            h = (h + 6) % 6;
            const x = cc * (1 - Math.abs((h % 2) - 1)), s = h | 0;
            const R = s === 0 || s === 5 ? cc : s === 1 || s === 4 ? x : 0, G = s === 1 || s === 2 ? cc : s === 0 || s === 3 ? x : 0, B = s === 3 || s === 4 ? cc : s === 2 || s === 5 ? x : 0;
            d[i] = r + (mn + R - r) * k;
            d[i + 1] = gg + (mn + G - gg) * k;
            d[i + 2] = b + (mn + B - b) * k;
          }
          g.putImageData(id, 0, y);
          await ctx.wait(12);
          if (!ok()) return [];
        }
      }
      return out;
    } catch (e) {
      return []; // 못 칠하면 원래 보라 하마
    }
  },
  /** 하마 색 바꿔 끼우기 ([] = 원래 보라) */
  setHippo(ctx, list) {
    for (const c of ctx.tint) {
      c.remove();
      c.width = c.height = 0; // 옛 기기에서 그림 메모리를 바로 돌려줌
    }
    ctx.tint = list || [];
    for (const c of ctx.tint) ctx.face.querySelector("img." + c.className).after(c);
  },

  /** 자리 잡기: 하마 그림을 화면에 맞춰 놓고(입이 잘리지 않게, 가능하면 얼굴 전체), 입 틀 F 와 소품 자리 계산 */
  layout(ctx) {
    const U = KP.u, sc = ctx.scene, W = sc.clientWidth, H = sc.clientHeight;
    if (!W || !H) return;
    const IW = ctx.IW, IH = ctx.IH, M = ctx.MOUTH;
    const tall = W / H < 1.05;
    let s = U.clamp(Math.min(W, H) * 0.19, 78, 140); // 최소 78 → 컵(0.92배)도 폰에서 72px 이상
    const m = Math.max(6, s * 0.08);
    const kv = H / IH, kw = (0.97 * W) / 545, kl = H < 500 ? (0.8 * H) / 320 : 0;
    // 세로 화면: 위에 소품 선반 자리를 남김 (얼굴은 아래에 붙임)
    const pad = tall ? Math.round(H * 0.025) : 0; // 세로 화면: 아래 어금니가 화면 끝에 걸리지 않게 조금 띄움
    let k = tall ? Math.min(kw, (H - s * 1.2 - m * 2 - pad) / IH) : Math.min(kw, Math.max(kv, kl));
    const iw = IW * k, ih = IH * k;
    let ox = W / 2 - 670 * k;
    ox = iw > W ? U.clamp(ox, W - iw, 0) : (W - iw) / 2;
    const oy = ih >= H ? U.clamp(H / 2 - 540 * k, H - ih, 0) : Math.max(0, H - ih - pad);
    ctx.view = { k, ox, oy, iw, ih, W, H };
    Object.assign(ctx.face.style, { left: ox + "px", top: oy + "px", width: iw + "px", height: ih + "px" });
    ctx.F = { x: ox + M.x * k, y: oy + M.y * k, w: M.w * k, h: M.h * k };
    const F = ctx.F;
    // 물 (입 안)
    Object.assign(ctx.water.style, { left: ox + 420 * k + "px", top: oy + 395 * k + "px", width: 500 * k + "px", height: 290 * k + "px" });
    // 구역 표시 (이 묶음마다)
    for (const key in ctx.ZONES) {
      (ctx.zoneEls[key] || []).forEach((e) => e.remove());
      const z = ctx.ZONES[key];
      const groups = z.teeth.every((t) => !t.back) ? [z.teeth] : z.teeth.map((t) => [t]);
      ctx.zoneEls[key] = groups.map((gr) => {
        const x0 = Math.min(...gr.map((t) => t.x)), x1 = Math.max(...gr.map((t) => t.x + t.w)), y0 = Math.min(...gr.map((t) => t.y)), y1 = Math.max(...gr.map((t) => t.y + t.h));
        const e = U.el("div", "kc-zone");
        const pad = 6;
        e.style.cssText = `left:${F.x + x0 * F.w - pad}px;top:${F.y + y0 * F.h - pad}px;width:${(x1 - x0) * F.w + pad * 2}px;height:${(y1 - y0) * F.h + pad * 2}px`;
        sc.appendChild(e);
        return e;
      });
    }
    if (ctx.glowZone) this.showZone(ctx, ctx.glowZone);
    // 소품: 넓은 화면은 얼굴 양옆(파란 하늘), 세로 화면은 위쪽 틈
    const put = (e, x, y, w, h) => Object.assign(e.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    const gap = Math.max(0, oy);
    ctx.shelf.hidden = !tall;
    if (tall) {
      // 점토 선반 (얼굴 그림 윗변을 가림) 위에 친구·칫솔·치약·컵
      const sh = U.clamp(s * 0.17, 12, 24), sy = gap - sh * 0.55;
      put(ctx.shelf, -4, sy, W + 8, sh);
      if (sy > s * 2) s = Math.max(s, Math.min(130, sy * 0.62, (W - m * 5) / 4.3)); // 위 틈이 넓으면 소품도 크게
      const base = sy + 3;
      const ps = Math.min(sy - m, s * 1.5);
      put(ctx.pal, m, base - ps, ps, ps);
      put(ctx.cup, W - s * 0.92 - m, base - s, s * 0.92, s);
      put(ctx.tube, W - s * 0.92 - m - s * 1.05, base - s * 0.9, s, s);
      put(ctx.rest, W - s * 0.92 - m - s * 2.05, base - s * 0.92, s * 0.95, s * 0.95);
    } else {
      const ps = Math.min(s * 1.25, H * 0.34);
      put(ctx.pal, m, H - ps - m, ps, ps);
      put(ctx.tube, m, m, s, s);
      put(ctx.rest, m + s * 0.15, m + s * 1.05, s * 0.95, s * 0.95);
      put(ctx.cup, W - s * 0.92 - m, H - s - m, s * 0.92, s);
    }
    ctx.S.radius = 0.062;
    ctx.S.setTool('<div class="br-tb' + (ctx.pasted ? " pasted" : "") + '"><img alt="" src="' + ctx.IMG + 'brush.png"><i class="paste"></i></div>', F.w * 0.2);
    ctx.cupHome = { x: parseFloat(ctx.cup.style.left), y: parseFloat(ctx.cup.style.top) };
  },
  showZone(ctx, k) {
    ctx.glowZone = k;
    for (const z in ctx.zoneEls) ctx.zoneEls[z].forEach((e) => e.classList.toggle("on", z === k));
  },

  async start(ctx) {
    ctx.round = 0;
    ctx.turn = KP.care.turn("brush"); // 지난번에 이어지는 차례 (음식·하마 색)
    this.setHippo(ctx, []);
    const tok = ++ctx.token;
    const run = (ctx.runId = (ctx.runId || 0) + 1); // 이 화면에 들어온 한 번 (판마다 바뀌는 token 과 따로)
    const wait = KP.u.el("div", "br-load", KP.E("🪥"));
    const wt = ctx.after(400, () => ctx.scene.appendChild(wait));
    // 응원하는 인형 친구: 아이가 칠한 인형(정면 그림) → 없으면 기본 인형
    const dolls = await KP.dollActor.painted();
    if (tok !== ctx.token || !ctx._active) return;
    const it = dolls.length ? KP.u.pick(dolls) : null;
    ctx.pal.firstChild.src = (it && KP.safeImg(it.thumb)) || KP.DOLL.thumbUrl(KP.u.pick(KP.DOLL.ORDER || ["bear"]));
    ctx.palPainted = !!it;
    // 그림이 다 와야 자리·모양이 맞음
    await Promise.all([...ctx.face.querySelectorAll("img"), ...Object.values(ctx.PIC)].map((im) => (im.complete ? 0 : new Promise((r) => (im.onload = im.onerror = r)))));
    ctx.cancel(wt);
    wait.remove();
    if (tok !== ctx.token || !ctx._active) return;
    // 바탕색 = 그림 가장자리 하늘색 (그림이 화면보다 좁거나 볼이 부풀 때 이음매가 안 보이게)
    if (!ctx._bgSet)
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 1;
        const g = c.getContext("2d");
        g.drawImage(ctx.face.firstChild, 8, 8, 4, 4, 0, 0, 1, 1);
        const d = g.getImageData(0, 0, 1, 1).data;
        ctx.scene.style.background = "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")";
        ctx._bgSet = true;
      } catch (e) {}
    if (!ctx._ro && window.ResizeObserver) (ctx._ro = new ResizeObserver(() => ctx._active && this.layout(ctx))).observe(ctx.scene);
    this.layout(ctx);
    ctx.S.run();
    // 반짝 광택 (깨끗해진 이) · 따라 하기 친구 — 매 장면
    ctx.loop((dt) => {
      if (run !== ctx.runId) return false;
      this.drawShine(ctx, dt);
      ctx.pal.classList.toggle("go", ctx.S.toolEl.classList.contains("on"));
      ctx.rest.classList.toggle("off", ctx.S.toolEl.classList.contains("on") || !ctx.restOn);
    });
    // 이어지는 차례의 하마 색: 놀이는 바로 시작하고, 다 칠해지면 갈아 끼움 (느린 기기에서 첫 화면이 늦지 않게)
    const hue = ctx.HUES[ctx.turn % ctx.HUES.length], here = () => run === ctx.runId && ctx._active;
    if (hue != null) this.paintHippo(ctx, hue, here).then((l) => here() && !ctx.round && this.setHippo(ctx, l));
    this.next(ctx);
  },
  stop(ctx) {
    ctx.token++;
    ctx.runId = (ctx.runId || 0) + 1;
    ctx.onTube = ctx.onCup = null;
    this.setHippo(ctx, []);
    if (ctx.S) {
      ctx.S.reset();
      ctx.S.dropSkin();
      ctx.S.release();
    }
  },

  /** 깨끗해진 이: 흰 광택 + 가끔 반짝 (작은 캔버스, 이 12개뿐이라 가벼움) */
  drawShine(ctx, dt) {
    const c = ctx.shine, sc = ctx.scene, d = Math.min(2, window.devicePixelRatio || 1), W = sc.clientWidth, H = sc.clientHeight;
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) {
      c.width = Math.round(W * d);
      c.height = Math.round(H * d);
    }
    const g = c.getContext("2d"), F = ctx.F;
    // 반짝이는 이가 없으면 한 번만 지우고 쉼 (저가 기기)
    const any = !ctx.face.classList.contains("closed") && ctx.TEETH.some((t) => t.shine);
    if (!any && ctx._shineClear) return;
    ctx._shineClear = !any;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    ctx._st = (ctx._st || 0) + dt;
    if (ctx.face.classList.contains("closed")) return; // 입을 다물면 이가 안 보임
    for (const t of ctx.TEETH) {
      if (!t.shine) continue;
      t.shine = Math.min(1, t.shine + dt * 2.5);
      const p = (u, v) => {
        const q = t.at(u, v);
        return [F.x + q.x * F.w, F.y + q.y * F.h];
      };
      // 윤기: 이 왼쪽에 부드러운 흰 빛
      const [hx, hy] = p(0.3, t.row === "u" ? 0.42 : 0.5), hr = Math.max(4, t.w * F.w * 0.2);
      const gr = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
      gr.addColorStop(0, "rgba(255,255,255,.95)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 0.9 * t.shine;
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(hx, hy, hr * 0.6, hr, 0, 0, 6.283);
      g.fill();
      // 반짝 (천천히 깜빡)
      const tw = 0.5 + 0.5 * Math.sin(ctx._st * 3 + t.i * 1.7 + (t.row === "u" ? 0 : 2));
      const [sx, sy] = p(0.72, 0.3), r = F.w * 0.018 * (0.6 + 0.6 * tw) * t.shine;
      g.globalAlpha = 0.9 * t.shine;
      g.fillStyle = "#fffbe0";
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const an = (k * Math.PI) / 4, rr = k % 2 ? r * 0.3 : r;
        g.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr);
      }
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
  },

  next(ctx) {
    const U = KP.u,
      A = KP.audio,
      S = ctx.S,
      C = KP.care;
    const tok = ++ctx.token;
    const live = () => tok === ctx.token && ctx._active;
    const lv = ctx.level;
    KP.care.turnSeen("brush", ctx.turn);
    const food = ctx.FOOD[ctx.turn % ctx.FOOD.length];
    const keys = Object.keys(ctx.ZONES);
    // 1단계: 앞니 위·아래 두 구역 (한 구역만이면 너무 금방 끝남) / 2단계: 세 구역 / 3단계: 네 구역
    const list = lv === 1 ? U.shuffle(keys.filter((k) => k.endsWith("f"))) : lv === 2 ? U.sample(keys, 3) : U.shuffle(keys);
    ctx.glowZone = null;
    ctx.pasted = false;
    ctx.restOn = true;
    ctx.onTube = ctx.onCup = null;
    ctx.face.classList.remove("closed", "puff");
    ctx.water.classList.remove("on");
    ctx.cup.classList.remove("glow", "off");
    ctx.cup.style.transform = "";
    ctx.tube.classList.remove("glow", "off");
    ctx.rest.classList.remove("pasted");
    for (const t of ctx.TEETH) t.shine = 0;
    this.layout(ctx);
    S.reset();
    S.dropSkin();
    S.setSkin(ctx.shape);
    S.mode = { foam: true };
    S.need = 0.85;
    S.sound = () => A.sfx("rub");
    const F = () => ctx.F;
    const toPx = (p) => ({ x: F().x + p.x * F().w, y: F().y + p.y * F().h });

    /* ---------- 더러운 이: 누런 막 + 치석(표면) · 세균/얼룩 친구(점) ---------- */
    const dirty = [];
    for (const k of list) for (const t of ctx.ZONES[k].teeth) dirty.push(t);
    const poly = (g, t, sk) => {
      g.beginPath();
      t.q.forEach(([x, y], i) => (i ? g.lineTo(x * sk.w, y * sk.h) : g.moveTo(x * sk.w, y * sk.h)));
      g.closePath();
    };
    S.skinMud([
      {
        x: 0.5, y: 0.5, r: 2,
        paint: (g, x, y, r, sk) => {
          for (const t of dirty) {
            // 누런 막
            g.fillStyle = "rgba(205,168,78,.55)";
            poly(g, t, sk);
            g.fill();
            // 잇몸 쪽 치석 (위 이는 위쪽, 아래 이는 아래쪽)
            for (let n = 0; n < 2; n++) {
              const q = t.at(U.randf(0.2, 0.8), t.row === "u" ? U.randf(0.05, 0.3) : U.randf(0.7, 0.95));
              const px = q.x * sk.w, py = q.y * sk.h, rr = t.w * sk.w * U.randf(0.22, 0.32);
              const gr = g.createRadialGradient(px, py, 0, px, py, rr);
              gr.addColorStop(0, "rgba(150,104,40,.85)");
              gr.addColorStop(0.6, "rgba(170,125,55,.6)");
              gr.addColorStop(1, "rgba(180,140,70,0)");
              g.fillStyle = gr;
              g.beginPath();
              g.arc(px, py, rr, 0, 6.283);
              g.fill();
            }
          }
        },
      },
    ]);
    // 이 하나마다: 안 보이는 점 4개(이 전체를 문질러야 함) + 절반쯤은 세균·얼룩 친구
    const charOf = (pic) => (g, x, y, r, life, t, s) => {
      const im = ctx.PIC[pic];
      if (!im.naturalWidth) return;
      const k = 0.45 + 0.55 * life, w = r * 2 * k, h = (w * im.naturalHeight) / im.naturalWidth;
      g.globalAlpha = Math.min(1, life * 1.6);
      g.translate(x, y);
      g.rotate(Math.sin(t * 2.4 + s.seed * 9) * 0.18 + (1 - life) * Math.sin(t * 30) * 0.3);
      g.drawImage(im, -w / 2, -h / 2, w, h);
    };
    const drawGerm = charOf("germ"), drawStain = food.em
      ? (g, x, y, r, life, t, s) => {
          g.globalAlpha = Math.min(1, life * 1.6);
          KP.drawE(g, food.em, x, y, r * 2 * (0.45 + 0.55 * life), Math.sin(t * 2 + s.seed * 9) * 0.12 + (1 - life) * Math.sin(t * 30) * 0.3);
        }
      : charOf("stain");
    let ci = 0;
    for (const k of list)
      for (const t of ctx.ZONES[k].teeth) {
        t.spots = [];
        const add = (o) => {
          const s = Object.assign({ zone: k }, o);
          t.spots.push(s);
          return s;
        };
        const pts = [add(Object.assign(t.at(0.3, 0.3), { need: 1.5 })), add(Object.assign(t.at(0.7, 0.3), { need: 1.5 })), add(Object.assign(t.at(0.3, 0.7), { need: 1.5 })), add(Object.assign(t.at(0.7, 0.7), { need: 1.5 }))];
        const kind = (ci++ + (lv === 3 ? 1 : 0)) % 3; // 0 세균 · 1 얼룩 · 2 없음(막만)
        if (kind < 2) {
          const c = t.at(0.5, 0.5);
          pts.push(add({ x: c.x, y: c.y, r: t.w * (kind ? 0.55 : 0.62), need: 2.2, germ: !kind, draw: kind ? drawStain : drawGerm }));
        }
        S.add(pts);
      }
    ctx.brState = () => ({ tok, list, on: S.on, zones: Object.fromEntries(Object.keys(S.zones).map((z) => [z, +S.prog(z).toFixed(2)])), pasted: ctx.pasted, cup: !!ctx.onCup, closed: ctx.face.classList.contains("closed"), palPainted: ctx.palPainted });
    ctx.brPt = (u, v) => {
      const r = ctx.scene.getBoundingClientRect(), p = toPx({ x: u, y: v });
      return { x: r.left + p.x, y: r.top + p.y };
    };
    ctx.brTooth = (t, u, v) => t.at(u, v);

    /* ---------- 이 하나 깨끗 → 광택 + 별 ---------- */
    const starAt = (p, s) => {
      const e = U.el("div", "br-star", '<img alt="" src="' + ctx.IMG + 'star.png">');
      e.style.cssText = `--s:${s}px;left:${p.x}px;top:${p.y}px`;
      ctx.scene.appendChild(e);
      ctx.after(1100, () => e.remove());
    };
    const toothClean = (t) => {
      if (t.shine) return;
      t.shine = 0.01;
      const c = toPx(t.at(0.5, 0.5));
      starAt(c, Math.max(40, F().w * 0.09));
      A.note(U.pick(["E6", "G6", "C7"]), { inst: "bell", dur: 0.25, vol: 0.12 });
      // 남은 막도 그 이만 스르륵
      const sk = S.skin;
      if (!sk) return;
      for (let i = 1; i <= 4; i++)
        ctx.after(i * 70, () => {
          if (!live() || S.skin !== sk) return;
          const g = sk.L.dirt.g;
          S.dirty = true; // 표면을 직접 고쳤으니 다시 그리게
          g.save();
          g.globalCompositeOperation = "destination-out";
          g.globalAlpha = 0.45;
          poly(g, t, sk);
          g.fill();
          g.restore();
        });
    };
    let yelled = false;
    let watch = ctx.every(120, () => {
      if (!live()) return ctx.cancel(watch);
      if (!yelled && S.spots.some((s) => s.germ && s.life <= 0)) {
        yelled = true;
        KP.voice.say("으악, 미끄러워!", { queue: true });
      }
      for (const t of dirty) if (!t.shine && t.spots.every((s) => s.life <= 0)) toothClean(t);
    });

    /* ---------- 치약 꾹 → 문지르기 ---------- */
    const rub = () => {
      S.run();
      S.on = true;
      let chika = 0;
      S.onRub = (x, y, len) => {
        chika += len;
        if (chika > 320) {
          chika = 0;
          C.pop(ctx, ctx.scene, x + U.randf(-30, 30), y - 40, "치카");
          A.sfx("bubble");
        }
      };
      const guided = lv < 3;
      let at = 0;
      const guide = () => {
        while (at < list.length && S.zones[list[at]].done) at++;
        if (at >= list.length) return;
        const k = list[at];
        this.showZone(ctx, k);
        ctx.say(ctx.ZONES[k].say + " 🪥");
        ctx.hint(() => ctx.zoneEls[k][0], ctx.ZONES[k].say);
      };
      S.onZone = (k) => {
        for (const t of ctx.ZONES[k].teeth) {
          const c = toPx(t.at(0.5, 0.5));
          S.burst(c.x, c.y, 6, "star", 0.6);
        }
        A.sfx("sparkle");
        if (ctx.glowZone === k) this.showZone(ctx, null);
        if (S.leftZones().length) {
          KP.voice.say(U.pick(["반짝반짝!", "깨끗해졌어요!", "좋아요!"]));
          if (guided) ctx.after(900, () => live() && S.on && guide());
        }
      };
      if (guided) {
        if (lv === 1) guide();
        else {
          guide(); // 이야기는 치약 누를 때 이미 함 → 바로 닦기 안내
        }
      } else {
        ctx.say("구석구석 다 닦아 볼까요? 🪥");
        const least = () => {
          const k = S.leastZone();
          return k ? ctx.zoneEls[k][0] : null;
        };
        ctx.hint(least, "반짝이는 곳을 닦아요!");
        // 잠깐 멈추면 덜 닦인 곳이 반짝 (한 번도 안 닦았으면 이 판 시작부터 셈)
        const t0 = Date.now();
        const iv = ctx.every(1000, () => {
          if (!live() || !S.on) return ctx.cancel(iv);
          const idle = Date.now() - Math.max(S.lastRub || 0, t0);
          if (idle > 4000 && !ctx.glowZone) {
            const k = S.leastZone();
            if (k) this.showZone(ctx, k);
          } else if (idle < 500 && ctx.glowZone && S.prog(ctx.glowZone) > 0.4) this.showZone(ctx, null);
        });
      }
      S.onAll = () => this.rinse(ctx, tok, live);
    };
    ctx.say(food.ask + " 치약을 꾹 눌러요! 🪥");
    ctx.tube.classList.add("glow");
    ctx.hint(() => ctx.tube, "치약을 꾹 눌러요!");
    ctx.onTube = () => {
      if (!live() || ctx.pasted) return;
      ctx.onTube = null;
      ctx.hint(null);
      ctx.tube.classList.remove("glow");
      U.replay(ctx.tube, "press");
      A.tone(300, { to: 200, dur: 0.18, vol: 0.14, type: "triangle" });
      ctx.after(220, () => {
        if (!live()) return;
        ctx.pasted = true;
        ctx.rest.classList.add("pasted");
        this.layout(ctx); // 칫솔 그림에도 치약
        const r = ctx.rest.getBoundingClientRect(), hr = ctx.scene.getBoundingClientRect();
        C.pop(ctx, ctx.scene, r.left - hr.left + r.width * 0.75, r.top - hr.top + r.height * 0.1, "쭉");
        ctx.after(500, () => live() && rub());
      });
    };
  },

  /** 다 닦음 → 컵 누르기 → 물 머금고 볼 부풀기 → 퉤! → 웃는 하마 */
  rinse(ctx, tok, live) {
    const U = KP.u,
      A = KP.audio,
      S = ctx.S,
      C = KP.care;
    S.on = false;
    S.onRub = null;
    this.showZone(ctx, null);
    ctx.after(700, () => {
      if (!live()) return;
      ctx.restOn = false;
      ctx.cup.classList.add("glow");
      U.replay(ctx.cup, "press");
      ctx.say("이제 물로 헹궈요! 컵을 눌러요!");
      ctx.hint(() => ctx.cup, "컵을 눌러요!");
      ctx.onCup = go;
    });
    const go = async () => {
      if (!live() || ctx.onCup !== go) return;
      ctx.onCup = null;
      ctx.hint(null);
      ctx.cup.classList.remove("glow");
      const F = ctx.F, mx = F.x + F.w / 2, my = F.y + F.h * 0.45;
      // 컵이 입으로 가서 기울어짐
      const cw = parseFloat(ctx.cup.style.width), ch = parseFloat(ctx.cup.style.height);
      ctx.cup.style.transform = `translate(${mx + F.w * 0.3 - ctx.cupHome.x - cw / 2}px,${F.y + F.h * 0.12 - ctx.cupHome.y - ch / 2}px) rotate(-75deg)`;
      await ctx.wait(560);
      if (!live()) return;
      A.sfx("water");
      ctx.water.classList.add("on");
      S.skinFade("foam");
      await ctx.wait(800);
      if (!live()) return;
      ctx.cup.classList.add("off");
      // 입을 다물고 볼이 부풀어 우글우글
      ctx.water.classList.remove("on");
      ctx.face.classList.add("closed", "puff");
      S.skinFade("dirt");
      S.clearSpots();
      for (let i = 0; i < 5; i++)
        ctx.after(i * 250, () => {
          A.sfx("bubble");
          if (i % 2 === 0) C.pop(ctx, ctx.scene, mx + U.randf(-F.w * 0.25, F.w * 0.25), my - F.h * 0.2, "가글");
        });
      await ctx.wait(1500);
      if (!live()) return;
      // 퉤!
      ctx.face.classList.remove("closed", "puff");
      U.replay(ctx.face, "pop");
      C.pop(ctx, ctx.scene, mx, F.y + F.h * 0.25, "퉤!", true);
      A.sfx("whoosh");
      S.burst(mx, my, 40, "drop", 1.2);
      for (const t of ctx.TEETH) if (!t.shine) t.shine = 0.01;
      await ctx.wait(800);
      if (!live()) return;
      // 웃는 하마
      ctx.face.classList.add("closed");
      U.replay(ctx.face, "pop");
      A.sfx("sparkle");
      const pr = ctx.pal.getBoundingClientRect(), hr = ctx.scene.getBoundingClientRect();
      U.replay(ctx.pal, "hop");
      KP.pfx.hearts(ctx.scene, pr.left - hr.left + pr.width / 2, pr.top - hr.top + pr.height * 0.2, 4, ctx);
      S.burst(mx, F.y - F.h * 0.4, 26, "star", 1);
      await ctx.wait(800);
      if (!live()) return;
      ctx.score.add();
      ctx.round++;
      ctx.turn++;
      const big = ctx.round % 4 === 0;
      const msg = big ? "이제 진짜로 치카치카 해 볼까?" : U.pick(["반짝반짝 깨끗한 이!", "치카치카 최고!", "{부름} 치카치카 박사!"]);
      // 말은 자연 음성이 있는 문장으로 (화면 글자는 그대로)
      const say = { "반짝반짝 깨끗한 이!": "반짝반짝! 깨끗해졌어요!", "치카치카 최고!": "최고예요!", "{부름} 치카치카 박사!": "{부름} 참 잘했어요!" }[msg] || msg;
      ctx.noStar(); // 닦기만 하면 끝나는 판(틀릴 수 없음) → 열쇠 별 없음
      // 축하하는 동안 다음 하마 색 준비
      const hue = ctx.HUES[ctx.turn % ctx.HUES.length];
      const painted = this.paintHippo(ctx, hue, () => tok === ctx.token && ctx._active);
      const ok = await ctx.win({ big, msg, say });
      const list = ok && live() ? await painted : [];
      if (ok && live()) this.setHippo(ctx, list);
      if (ok && live()) this.next(ctx);
    };
  },
});

;

/* ==== js/games/play/bubble.js ==== */
/* 비눗방울 팡팡 — 무지갯빛 비눗방울이 둥실둥실. 콕 누르거나 손가락으로 쓸면 팡!
   - 어떤 방울 안에는 작은 동물이 갇혀 있다 → 터뜨리면 기뻐하며 떨어져 나와 이름을 말함
   - 빈 곳을 꾹 누르면 손끝에서 비눗방울이 후~ 점점 커짐 → 떼면(또는 다 커지면) 둥실 올라감. 크게 불면 동물이 들어 있음
   - 가끔 특별한 방울: 왕방울(세 번 톡톡톡 → 작은 방울 여러 개로) / 무지개 방울(터뜨리면 화면의 방울이 차례로 다 팡팡)
   - 구한 동물은 풀밭에 줄지어 섬(누르면 이름을 말함) → 6마리 모이면 다 같이 폴짝폴짝 춤추고 집으로
   - 축하는 1단계 10개, 2단계 15개, 3단계 20개마다 / 단계: 방울 수·속도
   - 화면(2026-12-25 점토 디오라마): 풍차 마을 풀밭에서 아기 공룡이 방울채로 비눗방울을 붊(누르면 하나 더 붊), 비눗물 통을 누르면 뽀글뽀글.
     방울은 투명하게 그대로, 속 친구는 점토(assets/clay, 무당벌레만 assets/bubble). 배경·방울채·통은 assets/bubble/ (만드는 법 tools/out/newgames4/b1w-bake.py)
   - 다 모으면 축하 앞에 웃긴 장면 하나(번갈아): 공룡이 제 방울에 갇혀 둥실 떠올랐다 꽈당 / 방울이 코에서 터져 에취! (gag, 누르면 바로 터짐)
     (예전엔 모든 단계가 10개마다라, 쓸어서 터뜨리는 3단계는 몇 초마다 축하 화면이 놀이를 끊었음) */
"use strict";
KP.game({
  id: "bubble",
  icon: "🫧",
  name: "비눗방울 팡팡",
  cat: "play",
  levels: 3,
  score: "🫧",
  art: "clay", // 속 친구 14마리가 모두 점토(무당벌레는 따로 구운 그림)
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("bubble", `
      .bb-field{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;background:#a9c36a url(assets/bubble/bg-l.webp) 50% 30%/cover no-repeat;--dn:clamp(120px,min(34vh,30vw),250px)}
      @media (orientation:portrait){.bb-field{background-image:url(assets/bubble/bg-p.webp);background-position:50% 0;--dn:clamp(120px,36vw,230px)}}
      /* 방울 부는 공룡 (그림 여러 장을 겹쳐 두고 보이는 것만 바꿈) */
      .bb-dino{position:absolute;right:2%;bottom:5%;width:var(--dn);height:calc(var(--dn)*.968);z-index:1;pointer-events:none}
      .bb-sh{position:absolute;right:2%;bottom:5%;width:var(--dn);height:calc(var(--dn)*.17);margin-bottom:calc(var(--dn)*-.05);border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.42),transparent);pointer-events:none}
      .bb-db{position:absolute;inset:0;transform-origin:50% 100%;animation:bb-breath 3.4s ease-in-out infinite}
      @keyframes bb-breath{50%{transform:scale(1.015,.98)}}
      .bb-db img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
      .bb-dino[data-m="wave"] .m-wave,.bb-dino[data-m="push"] .m-push,.bb-dino[data-m="laugh"] .m-laugh,.bb-dino[data-m="sit"] .m-sit{visibility:visible}
      .bb-wand{position:absolute;left:13%;top:-2%;width:30%;transform-origin:50% 75%;rotate:-16deg}
      .bb-dino[data-m="push"] .bb-wand{left:-8%;top:16%}
      .bb-dino[data-m="sit"] .bb-wand,.bb-dino[data-m="laugh"] .bb-wand,.bb-dino.in .bb-wand{visibility:hidden}
      .bb-foam{position:absolute;display:none;inset:0}
      .bb-dino.foam .bb-foam{display:block}
      .bb-dino[data-m="laugh"] .bb-foam{transform:translate(3%,-21%)}
      .bb-foam i{position:absolute;width:15%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 30%,#dcebf5 85%)}
      .bb-soap{position:absolute;right:calc(3% + var(--dn)*1.13);bottom:5%;width:calc(var(--dn)*.34);z-index:1;pointer-events:none}
      .bb-soap img{width:100%;display:block;position:relative}
      .bb-soap::before{content:"";position:absolute;left:0;right:-14%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
      .bb-hold{position:absolute;left:0;top:0;width:74px;z-index:3;pointer-events:none}
      .bb-hold img{width:100%;display:block;transform-origin:50% 25%;transform:rotate(-24deg)}
      .bb{position:absolute;left:0;top:0;width:var(--d);height:var(--d);border-radius:50%;pointer-events:none;z-index:2}
      .bb.hintGlow{position:absolute}
      .bb-in{position:absolute;inset:0;border-radius:50%;animation:bb-wob 2.4s ease-in-out infinite;
        background:radial-gradient(circle at 50% 50%,rgba(255,255,255,0) 55%,rgba(255,255,255,.22) 66%,rgba(255,255,255,.7) 71%,rgba(255,255,255,0) 72%)}
      .bb-in::before{content:"";position:absolute;inset:0;border-radius:50%;
        background:conic-gradient(from var(--h,0deg),#ff9ad5,#ffe38a,#9dffb0,#8fd8ff,#c39bff,#ff9ad5);opacity:.55;
        -webkit-mask:radial-gradient(circle,transparent 60%,#000 68%,#000 70%,transparent 71%);mask:radial-gradient(circle,transparent 60%,#000 68%,#000 70%,transparent 71%);
        animation:bb-spin 5s linear infinite}
      .bb-in::after{content:"";position:absolute;left:18%;top:14%;width:26%;height:16%;border-radius:50%;background:rgba(255,255,255,.9);transform:rotate(-35deg);
        box-shadow:calc(var(--d)*.42) calc(var(--d)*.46) 0 -2px rgba(255,255,255,.45)}
      @keyframes bb-wob{25%{transform:scale(1.04,.96)}50%{transform:scale(.97,1.03)}75%{transform:scale(1.02,.98)}}
      @keyframes bb-spin{to{transform:rotate(360deg)}}
      .bb-pet{position:absolute;inset:20%;display:flex;align-items:center;justify-content:center;animation:bb-pet 3s ease-in-out infinite}
      .bb-pet img{width:100%;height:100%;object-fit:contain;display:block}
      @keyframes bb-pet{50%{transform:rotate(12deg) scale(.95)}}
      .bb-pop{position:absolute;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;pointer-events:none;z-index:3;
        border:5px solid;border-color:#ffc1e3 #fff #a9e4ff #fff3b0;animation:bb-pop .32s ease-out forwards}
      @keyframes bb-pop{to{transform:scale(1.35);opacity:0}}
      .bb-drop{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,rgba(160,220,255,.7));pointer-events:none;z-index:3;
        animation:bb-drop .55s ease-out forwards}
      @keyframes bb-drop{to{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}
      .bb-free{position:absolute;font-size:clamp(76px,11vw,124px);width:1em;height:1em;line-height:1;z-index:5;pointer-events:none;margin:-.5em 0 0 -.5em}
      .bb-free>img{width:100%;height:100%;display:block;transform-origin:50% 100%}
      @supports not (translate:0px){.bb-free b{transform:translateX(-50%)}.bb-wand{transform:rotate(-16deg)}} /* 옛 아이패드(iOS 14.5 미만) 대비 */
      .bb-free b{position:absolute;left:50%;bottom:105%;translate:-50% 0;font-size:.28em;font-weight:400;white-space:nowrap;background:#fff3da;color:#5b3517;
        padding:3px 14px 4px;border-radius:16px;box-shadow:inset 2px 2px 1px #fff,0 4px 0 #d3a874,2px 7px 6px rgba(80,40,10,.3);transition:opacity .12s;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb-free.nolb b{opacity:0}
      .bb.wand{z-index:4}
      .bb-in.rain::before{opacity:1}
      .bb-in.rain{box-shadow:0 0 22px 6px rgba(255,255,255,.75)}
      .bb.king .bb-in{background:radial-gradient(circle at 50% 50%,rgba(255,240,170,.28) 55%,rgba(255,236,150,.5) 66%,rgba(255,255,255,.85) 71%,rgba(255,255,255,0) 72%)}
      .bb.sq{animation:bb-sq .4s ease-out}
      @keyframes bb-sq{35%{transform:scale(1.14,.84)}70%{transform:scale(.94,1.08)}}
      .bb-pals{position:absolute;left:10px;right:calc(4% + var(--dn)*1.5);bottom:4%;height:clamp(48px,7.4vw,96px);display:flex;justify-content:center;gap:clamp(4px,1.4vw,18px);z-index:3;pointer-events:none}
      @media (orientation:portrait){.bb-pals{right:10px;bottom:8px}.bb-dino,.bb-sh,.bb-soap{bottom:calc(18px + clamp(48px,7.4vw,96px))}}
      .bb-pal{position:relative;width:clamp(48px,7.4vw,96px);height:clamp(48px,7.4vw,96px);animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb-pal::before{content:"";position:absolute;left:4%;right:-6%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
      .bb-pal .e{position:relative;width:100%;height:100%;display:block}
      .bb-pal.hop{animation:bb-hop .5s ease-out}
      .bb-pals.party .bb-pal{animation:bb-hop .5s ease-out 4;animation-delay:calc(var(--i)*.08s)}
      @keyframes bb-hop{40%{transform:translateY(-55%) rotate(-10deg)}70%{transform:translateY(0) scale(1.1,.9)}}
      .bb-heart{position:absolute;width:clamp(24px,3.2vw,38px);pointer-events:none;z-index:5;animation:bb-heart 1.1s ease-out forwards}
      @keyframes bb-heart{to{transform:translate(var(--dx),-90px) scale(1.3);opacity:0}}
    `);
    const field = U.el("div", "bb-field");
    const D = "assets/bubble/",
      img = (src, cls = "") => '<img class="' + cls + '" src="' + src + '" alt="" decoding="sync" draggable="false">';
    const petPic = (em) => (em === "🐞" ? img(D + "ladybug.webp", "e") : KP.E(em));
    field.innerHTML =
      '<div class="bb-soap">' + img(D + "soap.webp") + '</div><div class="bb-sh"></div>' +
      '<div class="bb-dino" data-m="wave">' + img(D + "wand.webp", "bb-wand") + '<div class="bb-db">' + ["wave", "push", "laugh", "sit"].map((k) => img("assets/blocks/dino-" + k + ".webp", "m-" + k)).join("") +
      '<div class="bb-foam"><i style="left:42%;top:50%"></i><i style="left:48%;top:55%;width:18%"></i><i style="left:59%;top:51%"></i><i style="left:52%;top:12%;width:19%"></i><i style="left:64%;top:9%"></i></div></div></div>';
    const dino = field.querySelector(".bb-dino"),
      wand = field.querySelector(".bb-wand"),
      soap = field.querySelector(".bb-soap");
    const mood = (m, ms) => {
      dino.dataset.m = m;
      const k = (ctx.moodK = (ctx.moodK || 0) + 1);
      if (ms) ctx.after(ms, () => ctx.moodK === k && !ctx.gagOn && (dino.dataset.m = "wave"));
    };
    ctx.dinoReset = () => {
      ctx.gagOn = false;
      dino.getAnimations && dino.getAnimations().forEach((a) => a.cancel());
      dino.classList.remove("foam", "in");
      mood("wave");
    };
    /* 방울채 고리 가운데 (field 기준) */
    const wandAt = () => {
      const r = field.getBoundingClientRect(),
        q = wand.getBoundingClientRect();
      return [q.left + q.width * 0.44 - r.left, q.top + q.height * 0.27 - r.top];
    };
    const squash = (el, up = 0) => el.animate([{ transform: "none" }, { transform: "scale(1.09,.88)", offset: 0.25 }, { transform: "translateY(" + -up + "%) scale(.96,1.05)", offset: 0.6 }, { transform: "none" }], { duration: up ? 420 : 300, easing: "ease-in-out" });
    field.dataset.tap = "1";
    const pals = U.el("div", "bb-pals");
    field.appendChild(pals);
    ctx.pals = pals;
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.PETS = [
      ["🐥", "병아리"], ["🐰", "토끼"], ["🐱", "고양이"], ["🐶", "강아지"], ["🐸", "개구리"], ["🐠", "물고기"], ["🐞", "무당벌레"],
      ["🦋", "나비"], ["🐻", "곰"], ["🐧", "펭귄"], ["🐢", "거북이"], ["🐝", "꿀벌"], ["🐙", "문어"], ["🐼", "판다"],
    ];

    const GOAL = () => [10, 15, 20][ctx.level - 1];
    /* o.kind: "king"(왕방울) | "rain"(무지개 방울), o.d·o.x: 크기·자리 정하기, o.pet: 넣을 동물(null 이면 없음) */
    ctx.make = (y, o = {}) => {
      const W = field.clientWidth,
        H = field.clientHeight;
      const lv = ctx.level;
      const pet = o.pet !== undefined ? o.pet : !o.kind && Math.random() < 0.28 ? U.pick(ctx.PETS) : null;
      const base = U.clamp(Math.min(W, H) * 0.2, 80, 150);
      // 폰 가로 3단계도 72px 이상. 왕방울은 두 배 가까이
      const d = Math.round(o.d || Math.max(72, base * (o.kind === "king" ? 1.8 : pet ? U.randf(1.05, 1.25) : U.randf(0.8, 1.15))));
      const el = U.el("div", "bb" + (o.kind ? " " + o.kind : ""));
      el.style.setProperty("--d", d + "px");
      el.innerHTML = '<div class="bb-in' + (o.kind === "rain" ? " rain" : "") + '" style="--h:' + U.rand(360) + 'deg;animation-delay:-' + Math.random() * 2 + 's"></div>' + (pet ? '<div class="bb-pet">' + petPic(pet[0]) + "</div>" : "") + (o.kind === "king" ? '<div class="bb-pet">' + img(D + "crown.webp") + "</div>" : "");
      field.appendChild(el);
      const sp = [32, 46, 62][lv - 1] * U.randf(0.8, 1.25) * (H / 650 + 0.4) * (o.kind === "king" ? 0.6 : 1);
      const b = { el, d, pet, kind: o.kind, hp: o.kind === "king" ? 3 : 1, hitAt: 0, born: o.d ? performance.now() : 0, x0: o.x != null ? o.x : U.randf(d / 2, W - d / 2), y: y == null ? H + d * 0.2 : y, sp, ph: Math.random() * 6.28, amp: U.randf(14, 40), fq: U.randf(0.4, 0.9), x: 0, dead: false, from: o.from || null, t: 0 };
      if (o.from) {
        b.born = performance.now(); // 막 나온 방울이 바로 터지지 않게
        el.style.scale = 0.15;
      }
      ctx.bubbles.push(b);
      return b;
    };
    /* 공룡이 후~ 불어서 방울채에서 하나 나옴 */
    ctx.puff = (o = {}) => {
      const w = wandAt(),
        W = field.clientWidth;
      mood("push", 620);
      squash(dino.lastChild);
      wand.animate([{ transform: "none" }, { transform: "translateX(-7%) rotate(-9deg)", offset: 0.4 }, { transform: "none" }], { duration: 480, easing: "ease-in-out" });
      A.tone(300, { to: 520, dur: 0.2, vol: 0.05 });
      const b = ctx.make(0, Object.assign({ from: w }, o));
      b.x0 = U.clamp(b.x0, b.d / 2, Math.max(b.d / 2, W - b.d / 2));
      b.y = w[1] - b.d / 2;
      return b;
    };

    const NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];
    ctx.popB = (b) => {
      if (b.dead) return;
      // 왕방울: 세 번 눌러야 터짐 (한 번 쓸고 지나갈 때는 한 번으로 침)
      if (b.hp > 1) {
        const now = performance.now();
        if (now - b.hitAt < 220) return;
        b.hitAt = now;
        b.hp--;
        U.replay(b.el, "sq");
        A.note(b.hp === 2 ? "C5" : "E5", { inst: "marimba", dur: 0.3, vol: 0.25 });
        A.sfx("boing");
        return;
      }
      if (b.hp === 1 && b.kind === "king" && performance.now() - b.hitAt < 220) return;
      b.dead = true;
      b.el.remove();
      const cx = b.x,
        cy = b.y + b.d / 2;
      // 소리: 뽁 + 맑은 음 (연속으로 터뜨리면 음계가 올라감)
      A.tone(U.randf(500, 800), { to: U.randf(1300, 1800), dur: 0.09, vol: 0.22 });
      A.note(NOTES[ctx.combo % NOTES.length], { inst: "bell", dur: 0.4, vol: 0.12, when: 0.02 });
      ctx.combo++;
      ctx.comboT = 0.9;
      const ring = U.el("div", "bb-pop");
      ring.style.cssText = "left:" + cx + "px;top:" + cy + "px;--d:" + b.d + "px";
      field.appendChild(ring);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28,
          r = b.d * U.randf(0.45, 0.75);
        const dr = U.el("div", "bb-drop");
        dr.style.cssText = "left:" + cx + "px;top:" + cy + "px;--s:" + U.randf(6, 13) + "px;--dx:" + Math.cos(a) * r + "px;--dy:" + Math.sin(a) * r + "px";
        field.appendChild(dr);
        ctx.after(600, () => dr.remove());
      }
      ctx.after(350, () => ring.remove());
      // 이어서 셋 넘게 터뜨리면 공룡이 깔깔
      if (ctx.combo >= 3 && !ctx.gagOn && dino.dataset.m === "wave") {
        mood("laugh", 700);
        squash(dino.lastChild, 12);
      }
      if (b.pet) ctx.free(b.pet, cx, cy);
      if (b.kind === "king") {
        // 작은 방울 5개로 나뉨 (가운데 하나는 동물)
        A.sfx("sparkle");
        const s = Math.max(72, b.d * 0.42),
          W = field.clientWidth;
        for (let i = 0; i < 5; i++) ctx.make(U.clamp(b.y + b.d / 2 + (i % 2 ? -0.35 : 0.2) * b.d, 0, field.clientHeight), { d: s, x: U.clamp(cx + (i - 2) * s * 0.8, s / 2, W - s / 2), pet: i === 2 ? U.pick(ctx.PETS) : null });
      } else if (b.kind === "rain") {
        // 무지개 방울: 화면에 보이는 방울이 차례로 팡팡 (왕방울은 남김)
        A.sfx("levelup");
        const H = field.clientHeight;
        ctx.bubbles
          .filter((o) => !o.dead && !o.kind && o.y > -o.d * 0.5 && o.y < H - o.d * 0.3)
          .sort((p, q) => Math.abs(p.x - cx) - Math.abs(q.x - cx))
          .forEach((o, i) => ctx.after(120 + i * 110, () => ctx.popB(o)));
      }
      ctx.count++;
      ctx.score.add();
      if (ctx.count >= ctx.goal && !ctx.winning) {
        ctx.winning = true;
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        const said = ctx.count; // 축하를 기다리는 사이 더 터뜨려도 처음 다 모은 수로
        ctx.after(b.pet ? 900 : 150, async () => {
          await ctx.gag(ctx.ms);
          await quiet(1500);
          if (!ctx._active) return;
          ctx.noStar();
          await ctx.win({ big, msg: big ? "{부름} 비눗방울 대장!" : said + "개 팡팡!", say: big ? "" : said <= 100 ? KP.u.numSino(said) + "! 비눗방울 팡팡!" : "비눗방울 팡팡!" });
          if (!ctx._active) return;
          ctx.dinoReset();
          ctx.winning = false;
          ctx.goal = ctx.count + GOAL();
        });
      }
    };

    // 갇혀 있던 동물이 기뻐하며 떨어져 나옴 → 땅에 통통 → 사라짐
    ctx.free = ([em, name], x, y) => {
      const H = field.clientHeight;
      const f = U.el("div", "bb-free", petPic(em) + "<b>" + name + "!</b>");
      f.style.left = x + "px";
      f.style.top = y + "px";
      field.appendChild(f);
      for (let i = 0; i < 3; i++) {
        const h = U.el("img", "bb-heart");
        h.src = D + "heart.webp";
        h.style.cssText = "left:" + (x - 10) + "px;top:" + (y - 30) + "px;--dx:" + (i - 1) * 40 + "px;animation-delay:" + i * 0.12 + "s";
        field.appendChild(h);
        ctx.after(1500, () => h.remove());
      }
      // 무지개 방울로 여러 마리가 잇달아 나오면 0.1초마다 말이 잘렸음 → 첫 친구만 말함. 웃긴 장면·축하 말도 자르지 않게
      const now = performance.now();
      if (!KP.celebrating && !ctx.winning && !(now - ctx.freeAt < 300)) KP.voice.say(U.pick(["와, 고마워! ", "나왔다! ", "야호! "]) + "나는 " + name + "!");
      ctx.freeAt = now;
      A.sfx("levelup");
      // 한꺼번에 여럿을 구하면 얼굴·이름표가 한곳에 겹쳤음 → 내려오면서 가까운 빈자리로 비켜 섬 (자리가 없으면 겹치는 이름표만 숨김)
      const lb = f.querySelector("b"),
        W = field.clientWidth,
        size = f.offsetWidth,
        lw = lb.offsetWidth,
        half = Math.max(size, lw) / 2 + 4,
        near = ctx.freed.filter((o) => !o.go);
      if (!near.length) f.style.zIndex = 6; // 말로 부른 첫 친구는 맨 앞
      let tx = U.clamp(x, half, W - half);
      // 1) 이름표까지 안 겹치는 자리 → 2) 얼굴만이라도 → 3) 조금 겹쳐도 가장 가까운 자리
      const gaps = [(o) => Math.max(size + o.size, lw + o.lw) / 2 + 6, (o) => (size + o.size) * 0.46, (o) => (size + o.size) * 0.28];
      for (const g of gaps) {
        const free = (v) => v >= half && v <= W - half && near.every((o) => Math.abs(v - o.tx) >= g(o));
        let to;
        for (let k = 0; k * 6 < W && to === undefined; k++) to = [tx + k * 6, tx - k * 6].find(free);
        if (to !== undefined) {
          tx = to;
          break;
        }
      }
      // 화면 맨 위에서 구하면 덜 튀어 오르게 (이름표가 위로 잘리지 않게)
      const top = size * 0.55 + lb.offsetHeight + 6;
      ctx.freed.push({ pet: [em, name], el: f, x, tx, size, lw, lh: lb.offsetHeight, y, y0: y, vy: -Math.min(320, Math.sqrt(2200 * Math.max(0, y - top))), floor: H - 50, t: 0, bounces: 0 });
    };
    /* 먼저 나온(말로 부른) 친구의 이름표를 남기고, 그 이름표나 다른 얼굴과 겹치는 이름표는 숨김 */
    const labels = () => {
      const L = ctx.freed.filter((f) => !f.go),
        at = (f) => {
          const x = f.x + slide(f),
            b = f.y - f.size * 0.55;
          return { f, x, l: x - f.lw / 2, r: x + f.lw / 2, t: b - f.lh, b };
        },
        keep = [];
      const all = L.map(at);
      all.forEach((p, i) => {
        const hit = i > 0 && (keep.some((q) => p.l < q.r + 5 && p.r > q.l - 5 && p.t < q.b + 8 && p.b > q.t - 8) || all.some((q) => q !== p && Math.abs(p.x - q.x) < (p.f.lw + q.f.size * 0.8) / 2 && p.b > q.f.y - q.f.size * 0.42 && p.t < q.f.y + q.f.size * 0.42));
        if (!hit) keep.push(p);
        if (hit !== p.f.hid) p.f.el.classList.toggle("nolb", (p.f.hid = hit));
      });
    };
    /* 비켜 서는 옆걸음 (0.7초 동안) */
    const slide = (f) => {
      const k = Math.min(1, f.t / 0.7);
      return (f.tx - f.x) * (1 - (1 - k) * (1 - k));
    };

    /* 하던 말이 끝날 때까지 잠깐 기다림 (최대 ms) */
    const quiet = async (ms) => {
      for (let t = 0; t < ms && KP.voice.busy(); t += 100) await ctx.wait(100);
    };

    /* 다 모았을 때의 웃긴 장면 (약 2.5초, 누르면 바로 터짐). 홀수 번: 제 방울에 갇혀 둥실 → 꽈당 / 짝수 번: 코에서 방울이 터져 에취! */
    ctx.gag = async (n) => {
      if (!field.animate) return;
      ctx.gagOn = true;
      const w = dino.clientWidth,
        H = field.clientHeight,
        dr = dino.getBoundingClientRect(),
        fr = field.getBoundingClientRect();
      const cx = dr.left + w * 0.47 - fr.left,
        cy = dr.top + dr.height * 0.5 - fr.top;
      const bub = (x, y, d) => {
        const e = U.el("div", "bb wand", '<div class="bb-in"></div>');
        e.style.cssText = "--d:" + d + "px;left:" + (x - d / 2) + "px;top:" + (y - d / 2) + "px";
        field.appendChild(e);
        return e;
      };
      const burst = (x, y, d) => {
        A.tone(520, { to: 1500, dur: 0.1, vol: 0.24 });
        const ring = U.el("div", "bb-pop");
        ring.style.cssText = "left:" + x + "px;top:" + y + "px;--d:" + d + "px";
        field.appendChild(ring);
        ctx.after(350, () => ring.remove());
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.28,
            q = U.el("div", "bb-drop");
          q.style.cssText = "left:" + x + "px;top:" + y + "px;--s:" + U.randf(9, 18) + "px;--dx:" + Math.cos(a) * d * 0.7 + "px;--dy:" + Math.sin(a) * d * 0.7 + "px";
          field.appendChild(q);
          ctx.after(600, () => q.remove());
        }
      };
      // 기다리는 동안 누르면 바로 다음으로
      const hold = (ms) =>
        new Promise((res) => {
          const end = () => ((ctx.gagTap = null), res());
          ctx.gagTap = end;
          ctx.after(ms, end);
        });
      if (n % 2) {
        const d = w * 1.3,
          rise = Math.max(20, Math.min(H * 0.34, cy - d / 2 - 6)); // 화면 위로 나가지 않게
        mood("push");
        const e = bub(cx, cy, d);
        e.animate([{ transform: "translateX(" + -w * 0.5 + "px) scale(.12)" }, { transform: "scale(1.06)", offset: 0.8 }, { transform: "none" }], { duration: 620, easing: "ease-out" });
        A.sfx("bubble");
        await ctx.wait(560);
        mood("laugh");
        dino.classList.add("in");
        if (!KP.voice.busy()) KP.voice.say("우와아!");
        const up = [{ transform: "none" }, { transform: "translate(" + -w * 0.2 + "px," + -rise * 0.55 + "px) rotate(-10deg)", offset: 0.45 }, { transform: "translate(" + -w * 0.4 + "px," + -rise + "px) rotate(8deg)" }],
          t = { duration: 1300, easing: "ease-in-out", fill: "forwards" };
        const fl = [dino.animate(up, t), e.animate(up, t)];
        await hold(1500);
        const m0 = new DOMMatrixReadOnly(getComputedStyle(dino).transform),
          x0 = m0.e,
          y0 = m0.f;
        fl.forEach((a) => a.cancel());
        e.remove();
        burst(cx + x0, cy + y0, d);
        mood("sit");
        dino.classList.add("foam");
        dino.animate([{ transform: "translate(" + x0 + "px," + y0 + "px)", easing: "cubic-bezier(.5,0,.9,.5)" }, { transform: "none", offset: 0.5 }, { transform: "scale(1.16,.74)", offset: 0.6 }, { transform: "translateY(-9%) scale(.96,1.05)", offset: 0.78 }, { transform: "none" }], { duration: 780 });
        ctx.after(390, () => (A.sfx("boing"), A.kick({ vol: 0.35 })));
        await ctx.wait(1250);
      } else {
        const d = w * 0.62,
          nx = cx - w * 0.2,
          ny = cy - w * 0.12;
        mood("push");
        const e = bub(nx, ny, d);
        e.animate([{ transform: "translateX(" + -w * 0.3 + "px) scale(.12)" }, { transform: "scale(1.08)", offset: 0.75 }, { transform: "none" }], { duration: 800, easing: "ease-out" });
        A.sfx("bubble");
        await hold(950);
        e.remove();
        burst(nx, ny, d);
        mood("laugh");
        dino.classList.add("foam", "in");
        squash(dino.lastChild);
        await ctx.wait(420);
        await quiet(1800);
        KP.voice.say("에취!");
        await ctx.wait(160);
        A.sfx("whoosh");
        mood("sit");
        dino.animate([{ transform: "none" }, { transform: "translateX(6%) rotate(7deg) scale(1.1,.85)", offset: 0.3 }, { transform: "translateY(-12%) rotate(-3deg)", offset: 0.6 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
        // 재채기에 작은 방울이 우르르
        const [wx, wy] = [cx - w * 0.45, cy];
        for (let i = 0; i < 4; i++) ctx.make(0, { d: 72, x: Math.max(40, wx - 40 - i * field.clientWidth * 0.13), pet: null, from: [wx, wy] }).y = wy - 36 - (i % 2) * 40;
        await ctx.wait(950);
      }
      ctx.gagTap = null;
    };

    // 구한 동물이 풀밭에 줄 섬 → 6마리면 다 같이 춤추고 집으로
    ctx.join = (pet) => {
      if (ctx.party) return null;
      const el = U.el("div", "bb-pal", petPic(pet[0]));
      el.style.setProperty("--i", pals.children.length);
      el._pet = pet;
      pals.appendChild(el);
      if (pals.children.length < 6) return el;
      ctx.party = true;
      const go = () => {
        if (KP.celebrating || ctx.winning) return ctx.after(500, go); // 축하 화면에 가려지거나 말이 잘리지 않게
        pals.classList.add("party");
        A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.16, inst: "marimba", vol: 0.25 });
        const r = pals.getBoundingClientRect();
        KP.confetti(70, r.left + r.width / 2, r.top);
        if (!KP.voice.busy()) KP.voice.say("동물 친구 다 모았어요!");
        ctx.after(2800, () => {
          pals.innerHTML = "";
          pals.classList.remove("party");
          ctx.party = false;
        });
      };
      ctx.after(900, go);
      return el;
    };

    // 손가락으로 쓸어도 터지게 — 판 전체에서 위치로 판정
    const hitAt = (e) => {
      const r = field.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      let hit = false;
      for (const b of [...ctx.bubbles]) {
        // 방금 나뉜 작은 방울(0.35초)·불던 손가락 밑의 방울은 바로 터지지 않게
        if (b.dead || b === ctx.heldB || performance.now() - b.born < 350) continue;
        if (U.dist(x, y, b.x, b.y + b.d / 2) < b.d / 2 + 14) {
          ctx.popB(b);
          hit = true;
        }
      }
      return hit;
    };
    let down = false;
    /* 비눗방울 불기: 빈 곳을 0.25초 넘게 누르고 있으면 손끝에서 커짐 */
    let blow = null;
    const spot = (e) => {
      const r = field.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    ctx.blowStop = (drop) => {
      if (drop) down = false; // 누른 채 나갔다 와도 첫 손가락이 먹히게
      if (!blow) return;
      const w = blow;
      blow = null;
      if (!w.el) return;
      w.el.remove();
      w.hand.remove();
      if (drop || w.d < 60) return;
      // 놓은 자리에서 그 크기로 둥실. 크게 불면(최대의 70% 이상) 동물이 들어 있음
      ctx.heldB = ctx.make(w.y - w.d / 2, { d: Math.max(72, w.d), x: U.clamp(w.x, w.d / 2, field.clientWidth - w.d / 2), pet: w.d >= w.max * 0.7 ? U.pick(ctx.PETS) : null });
      A.sfx("bubble");
      ctx.blew = true;
    };
    ctx.blowFrame = (dt) => {
      const w = blow;
      if (!w) return;
      w.t += dt;
      if (w.t < 0.25) return;
      if (!w.el) {
        w.el = U.el("div", "bb wand", '<div class="bb-in"></div>');
        w.hand = U.el("div", "bb-hold", img(D + "wand.webp"));
        field.append(w.hand, w.el);
      }
      w.hand.style.translate = w.x - 37 + "px " + (w.y - 37) + "px";
      w.d = Math.min(w.max, 30 + (w.t - 0.25) * w.max * 0.5);
      w.el.style.setProperty("--d", w.d + "px");
      w.el.style.translate = w.x - w.d / 2 + "px " + (w.y - w.d / 2) + "px";
      w.snd -= dt;
      if (w.snd <= 0) {
        w.snd = 0.16;
        A.tone(260 + (w.d / w.max) * 420, { to: 300 + (w.d / w.max) * 460, dur: 0.16, vol: 0.09 });
      }
      if (w.d >= w.max) ctx.blowStop();
    };
    ctx.fast(field, (e) => {
      if (down) return void hitAt(e); // 두 번째 손가락은 터뜨리기만
      down = true;
      try {
        field.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (ctx.gagTap) return void ctx.gagTap();
      if (hitAt(e)) return;
      const [x, y] = spot(e);
      const on = (el, m) => {
        const q = el.getBoundingClientRect();
        return e.clientX > q.left - m && e.clientX < q.right + m && e.clientY > q.top - m && e.clientY < q.bottom + m;
      };
      // 풀밭의 동물을 누르면 폴짝 + 이름
      const pr = [...pals.children].find((p) => {
        const q = p.getBoundingClientRect();
        return e.clientX > q.left - 6 && e.clientX < q.right + 6 && e.clientY > q.top - 12;
      });
      if (pr && !ctx.party) {
        U.replay(pr, "hop");
        A.sfx("pop");
        if (!ctx.winning) KP.voice.say("나는 " + pr._pet[1] + "!");
        return;
      }
      // 공룡·비눗물 통을 누르면 방울이 더 나옴 (너무 많아지지 않게 화면에 14개까지)
      if (!ctx.gagOn && (on(dino, -8) || on(soap, 8))) {
        const more = ctx.bubbles.length < 14;
        if (on(soap, 8)) {
          squash(soap, 8);
          A.sfx("bubble");
          const q = soap.getBoundingClientRect(),
            r = field.getBoundingClientRect(),
            sx = q.left + q.width / 2 - r.left,
            sy = q.top - r.top;
          if (more) for (let i = -1; i < 2; i++) ctx.make(0, { d: 72, x: U.clamp(sx + i * 92, 40, field.clientWidth - 40), pet: null, from: [sx, sy] }).y = sy - 36 - (i ? 0 : 46);
        } else {
          A.sfx("boing");
          if (more) ctx.puff();
          else (mood("laugh", 700), squash(dino.lastChild, 14));
        }
        return;
      }
      A.sfx("rub");
      blow = { x, y, t: 0, d: 0, id: e.pointerId, snd: 0, max: U.clamp(Math.min(field.clientWidth, field.clientHeight) * 0.42, 110, 230) };
    });
    field.addEventListener("pointermove", (e) => {
      if (!down && !(e.pointerType === "mouse" && e.buttons)) return;
      if (blow && e.pointerId === blow.id) {
        const [x, y] = spot(e);
        // 아직 안 불었는데 손가락이 움직이면 쓸기로, 부는 중이면 방울이 손끝을 따라감
        if (blow.el) {
          blow.x = x;
          blow.y = y;
          return;
        }
        if (U.dist(x, y, blow.x, blow.y) > 24) blow = null;
      }
      hitAt(e);
    });
    const up = (e) => {
      if (blow && e.pointerId !== blow.id) return; // 다른 손가락을 뗀 것
      down = false;
      ctx.blowStop();
      ctx.heldB = null;
    };
    field.addEventListener("pointerup", up);
    field.addEventListener("pointercancel", up);

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = field.clientWidth;
      const lv = ctx.level;
      const maxN = [6, 8, 11][lv - 1];
      ctx.blowFrame(dt);
      // 한동안 안 불어 봤으면 한 번 알려 줌 (다른 말·축하 중이 아닐 때)
      ctx.tipT -= dt;
      if (ctx.tipT < 0 && !ctx.blew && !KP.celebrating && !KP.voice.busy()) {
        ctx.blew = true;
        ctx.say("빈 곳을 꾹! 누르고 있으면 비눗방울이 커져요 🫧");
      }
      ctx.comboT -= dt;
      if (ctx.comboT < 0) ctx.combo = 0;
      const alive = ctx.bubbles.filter((b) => !b.dead);
      ctx.spawnT -= dt;
      if (ctx.spawnT <= 0 && alive.length < maxN) {
        ctx.spawnT = [0.9, 0.7, 0.5][lv - 1] * U.randf(0.6, 1.4);
        ctx.spN++;
        // 특별한 방울은 차례로 섞어서: 7번째마다 왕방울 ↔ 무지개 방울
        const o = ctx.spN % 7 === 0 ? { kind: ctx.spN % 14 === 0 ? "rain" : "king" } : {};
        // 둘에 하나는 공룡이 불고, 하나는 예전처럼 풀밭 아래에서 올라옴
        if (ctx.spN % 2 && !ctx.gagOn) ctx.puff(o);
        else ctx.make(null, o);
      }
      for (const b of alive) {
        b.y -= b.sp * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.d / 2, W - b.d / 2);
        if (b.from) {
          // 방울채에서 나와 커지며 제자리로 흘러감
          b.t += dt;
          const k = Math.min(1, b.t / 1.7),
            g = Math.min(1, b.t / 0.55);
          b.x = U.lerp(b.from[0], b.x, 1 - (1 - k) * (1 - k));
          b.el.style.scale = 0.15 + 0.85 * (1 - (1 - g) * (1 - g));
          if (k === 1) b.from = null;
        }
        b.el.style.translate = b.x - b.d / 2 + "px " + b.y + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
        if (b.y < -b.d - 10) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.bubbles = ctx.bubbles.filter((b) => !b.dead);
      // 풀려난 동물: 통통 튀다가 사라짐
      const freed = ctx.freed;
      ctx.freed = freed.filter((f) => {
        f.t += dt;
        f.vy += 1100 * dt;
        f.y += f.vy * dt;
        if (f.go) return f.t < f.go; // 줄로 뛰어가는 중 (animate 가 움직임)
        if (f.y > f.floor) {
          f.y = f.floor;
          f.bounces++;
          if (f.bounces < 3) f.el.firstChild.animate([{ transform: "scale(1.2,.74)" }, { transform: "scale(.94,1.07)", offset: 0.55 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
          f.vy = f.bounces < 3 ? -380 / f.bounces : 0;
          if (f.bounces <= 2) A.note(f.bounces === 1 ? "G4" : "C5", { inst: "marimba", dur: 0.2, vol: 0.12 });
        }
        f.el.style.translate = slide(f) + "px " + (f.y - f.y0) + "px";
        f.el.style.rotate = Math.sin(f.t * 10) * 8 + "deg";
        // 다 튀었으면 구한 친구들 줄로 폴짝 뛰어감 (자리가 없으면 스르르 사라짐)
        if (f.t > 1.9) {
          const p = ctx.join(f.pet);
          f.el.style.rotate = "0deg";
          const a = f.el.firstChild.getBoundingClientRect();
          ctx.after(480, () => f.el.remove());
          f.el.querySelector("b").remove();
          f.go = f.t + 0.46;
          if (!p) {
            f.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, fill: "forwards" });
          } else {
            const q = p.getBoundingClientRect(),
              k = p.offsetWidth / Math.max(1, a.width),
              dx = q.left + q.width / 2 - (a.left + a.width / 2),
              dy = q.top + q.height / 2 - (a.top + a.height / 2);
            p.style.visibility = "hidden";
            f.el.animate([{ transform: "none" }, { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 70) + "px) scale(" + (1 + k) / 2 + ")", offset: 0.5 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + k + ")" }], { duration: 450, easing: "ease-in-out", fill: "forwards" });
            ctx.after(450, () => {
              f.el.remove();
              p.style.visibility = "";
              U.replay(p, "hop");
              A.sfx("pop");
            });
          }
        }
        return true;
      });
      if (ctx.freed.length) labels();
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".bb,.bb-free,.bb-hold,.bb-pop,.bb-drop,.bb-heart").forEach((e) => e.remove());
    ctx.bubbles = [];
    ctx.freed = [];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.combo = 0;
    ctx.comboT = 0;
    ctx.spawnT = 0.3;
    ctx.spN = 0;
    ctx.goal = [10, 15, 20][ctx.level - 1];
    ctx.winning = false;
    ctx.party = false;
    ctx.blew = false;
    ctx.tipT = 14;
    ctx.gagTap = null;
    ctx.dinoReset();
    ctx.blowStop(true);
    ctx.heldB = null;
    ctx.pals.innerHTML = "";
    ctx.pals.classList.remove("party");
    ctx.say("비눗방울을 콕! 손가락으로 쓱쓱 쓸어도 터져요 🫧");
    requestAnimationFrame(() => {
      const H = ctx.field.clientHeight;
      [0.25, 0.5, 0.75].forEach((p) => ctx.make(H * p));
      ctx.bubbles[1].pet = ctx.bubbles[1].pet || ["🐥", "병아리"];
      if (!ctx.bubbles[1].el.querySelector(".bb-pet")) ctx.bubbles[1].el.insertAdjacentHTML("beforeend", '<div class="bb-pet">' + KP.E("🐥") + "</div>");
      ctx.loop((dt, now) => ctx.frame(dt, now));
    });
    ctx.hint(() => {
      const H = ctx.field.clientHeight;
      const a = ctx.bubbles.filter((b) => !b.dead && b.y > 20 && b.y < H - b.d).sort((p, q) => (q.pet ? 1 : 0) - (p.pet ? 1 : 0) || q.y - p.y);
      return a[0] && a[0].el;
    }, "비눗방울을 콕 눌러 봐요!");
  },
});

;

/* ==== js/games/play/candle.js ==== */
/* 생일 촛불 끄기 — 오늘의 주인공 동물 친구 생일! 케이크 위 촛불을 콕 눌러 후~
   - 일렁이는 불꽃, 끄면 바람 소리 + 연기 모락모락
   - 다 끄면 방이 환해지고 생일 축하 노래 + "○○야 생일 축하해!", 노래 끝에 케이크 크림이 주인공 코에 철퍼덕(웃긴 순간)
   - 점토 잔칫상(2026-12-25): 배경·케이크 5맛·초 5색은 assets/candle (굽기 tools/out/newgames4/b1-party-bake.py), 친구는 점토 인형 assets/clay/pose 8종
   - 판마다 케이크 맛(색)이 바뀌고, 놀이도 바뀜(round % 3): 그냥 촛불 → 케이크 꾸미기(동그라미를 콕) 먼저 → 노래 뒤 선물 상자 열기
   1단계: 촛불 3~5개, 끌 때마다 같이 세기 (아무거나) / 2단계: 4개 + '숫자 촛불' — 촛불마다 1~4 숫자(자리는 섞임), 1부터 차례로 후~
   3단계: 5개 숫자 촛불 + 장난꾸러기 촛불 2개가 한 번씩 다시 켜짐(다시 켜진 건 아무 때나 후~)
   - 차례가 아닌 촛불은 흔들흔들 + "다음은 둘!"(가벼운 틀림, 1번은 봐줌) → 2·3단계는 열쇠 별 대상
   - 촛불은 한 개당 76px 간격 이상(유아 손가락) — 가로 화면은 넓은 케이크에 한 줄, 세로 화면은 2단 케이크(아래단 앞줄·위단 뒷줄)에 엇갈려 꽂음
   - 노래는 2판에 한 번 전곡, 나머지는 앞 두 소절만(판 사이 기다림 줄이기) */
"use strict";
KP.game({
  id: "candle",
  icon: "🎂",
  name: "생일 촛불 끄기",
  cat: "play",
  levels: 3,
  score: "🎂",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    const DIR = "assets/candle/";
    const im = (f, cls) => '<img class="' + cls + '" src="' + f + '" alt="" draggable="false">';
    KP.css("candle", `
      .cd-room{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);background:#eeb393}
      .cd-room img{-webkit-user-drag:none;user-select:none}
      .cd-bg{position:absolute;max-width:none;pointer-events:none}
      /* 촛불 켜는 동안은 방을 살짝 어둑하게 → 다 끄면 환해짐 (필터 대신 덮개의 투명도만) */
      .cd-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(74,30,58,.08) 0 24%,rgba(84,34,50,.36) 88%);transition:opacity .9s;pointer-events:none}
      .cd-room.party .cd-dim{opacity:0}
      .cd-gar{position:absolute;top:-4px;pointer-events:none;display:none}
      .cd-room.tall .cd-gar{display:block;width:56%}
      .cd-gar.a{left:-4%}.cd-gar.b{right:-4%}
      .cd-banner{position:absolute;top:clamp(6px,1.8vh,16px);left:50%;transform:translateX(-50%);font-size:clamp(20px,3.2vw,34px);color:#7a4326;background:#fff3dc;padding:5px 22px;border-radius:20px;
        box-shadow:inset 0 3px 0 rgba(255,255,255,.9),0 5px 0 #dcb58a,0 9px 10px rgba(90,40,20,.22);white-space:nowrap;z-index:1}
      .cd-room.tall .cd-banner{left:10px;transform:none;top:clamp(46px,8.5vh,112px)}
      /* 식탁 뒤 친구들: 식탁 끝선에서 잘림 */
      .cd-back{position:absolute;left:0;right:0;top:0;overflow:hidden;pointer-events:none}
      .cd-pal{position:absolute;transform-origin:50% 90%}
      .cd-pal .br{position:absolute;inset:0;transform-origin:50% 90%;animation:cd-br 3.4s ease-in-out infinite alternate}
      .cd-pal:nth-child(2) .br{animation-delay:-1.3s}.cd-pal:nth-child(3) .br{animation-delay:-2.2s}
      @keyframes cd-br{to{transform:scale(1.012,.985)}}
      .cd-pal .p0,.cd-pal .p1{position:absolute;inset:0;width:100%;height:100%}
      .cd-pal .p1{opacity:0}.cd-pal.yay .p1{opacity:1}.cd-pal.yay .p0{opacity:0}
      .cd-pal.dance{animation:cd-dance .42s ease-in-out infinite alternate}
      .cd-pal.dance:nth-child(2){animation-delay:-.2s}.cd-pal.dance:nth-child(3){animation-delay:-.4s}
      @keyframes cd-dance{from{transform:rotate(-4deg)}to{transform:rotate(4deg) translateY(-4%)}}
      .cd-pal.hoo{animation:cd-puff .5s}
      @keyframes cd-puff{25%{transform:scale(1.05,.94)}55%{transform:rotate(var(--lean,5deg)) scale(.97,1.03)}}
      .cd-pal.hee{animation:cd-hee .5s}
      @keyframes cd-hee{30%{transform:translateY(-6%) scale(.98,1.03)}70%{transform:scale(1.04,.95)}}
      .cd-pal.bonk{animation:cd-bonk .7s}
      @keyframes cd-bonk{20%{transform:rotate(-9deg) scale(1.06,.92)}50%{transform:rotate(6deg)}75%{transform:rotate(-3deg)}}
      .cd-pal .cd-hat{position:absolute;left:41%;width:20%;top:calc(var(--ht)*100% - 21.5%);transform:rotate(7deg);transform-origin:50% 100%;transition:top .12s}
      .cd-pal.yay .cd-hat{top:calc(var(--ht)*100% - 26.5%)}
      .cd-pal.bonk .cd-hat{animation:cd-hatup .7s}
      @keyframes cd-hatup{35%{transform:translateY(-55%) rotate(-16deg)}70%{transform:rotate(12deg)}}
      /* 웃긴 순간: 케이크 크림이 날아와 코에 철퍼덕 */
      .cd-splat{position:absolute;left:43%;width:14%;top:calc(var(--ns)*100% - 9.5%);z-index:3;animation:cd-fly .5s linear}
      .cd-splat img{width:100%;display:block;animation:cd-flat .3s .5s ease-out}
      @keyframes cd-fly{0%{transform:translate(var(--dx),var(--dy)) rotate(0) scale(.5)}50%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5 - 130%)) rotate(200deg) scale(1.1)}100%{transform:none}}
      @keyframes cd-flat{35%{transform:scale(1.6,.6)}70%{transform:scale(.9,1.12)}}
      /* 케이크 */
      .cd-wrap{position:absolute;left:0;right:0;bottom:0;top:0;pointer-events:none;z-index:2}
      .cd-wrap>*{position:absolute}
      .cd-sh{border-radius:50%;background:radial-gradient(ellipse,rgba(80,35,20,.42) 40%,rgba(80,35,20,0) 70%)}
      .cd-plate{overflow:hidden}.cd-plate img{position:absolute;left:0;top:0;width:100%}
      .cd-c1,.cd-c2{max-width:none}
      .cd-wrap.boing .cd-c1{animation:cd-squash .35s;transform-origin:50% 100%}
      @keyframes cd-squash{35%{transform:scale(1.03,.94)}70%{transform:scale(.99,1.02)}}
      .cd-trim img{position:absolute;transform:translate(-50%,-100%)}
      /* 케이크 꾸미기: 옆면 동그라미 자리 3개 */
      .cd-tops{display:flex;justify-content:space-evenly;align-items:center;z-index:4}
      .cd-top{position:relative;width:var(--ts);aspect-ratio:1;border-radius:50%;border:4px dashed #fff;background:rgba(255,246,226,.5);box-shadow:inset 0 4px 6px rgba(90,40,20,.25);box-sizing:border-box;pointer-events:auto;cursor:pointer;font-size:calc(var(--ts)*.95);line-height:1;display:flex;align-items:center;justify-content:center}
      .cd-top::before{content:"";position:absolute;inset:-12px}
      .cd-top.on{border-color:transparent;background:none;box-shadow:none;pointer-events:none}
      .cd-top.on .e{animation:cd-stamp .34s ease-out;flex:none;width:1em;height:1em}
      @keyframes cd-stamp{0%{transform:scale(1.5)}45%{transform:scale(1.16,.84)}75%{transform:scale(.95,1.05)}}
      /* 선물 상자 */
      .cd-gift{position:absolute;aspect-ratio:1;z-index:8;cursor:pointer;animation:cd-drop .45s ease-in}
      @keyframes cd-drop{0%{transform:translateY(-160%)}62%{transform:none}78%{transform:scale(1.08,.9)}}
      .cd-gift>*{position:absolute}
      .cd-gift .sh{left:-6%;right:-6%;bottom:-9%;height:24%}
      .cd-gift .gb{left:4%;width:92%;bottom:0}
      .cd-gift .gf{clip-path:inset(27% 0 0 0)}
      .cd-gift .gl{left:0;width:100%;bottom:44%;transform-origin:50% 90%;animation:cd-peek .7s ease-in-out infinite alternate}
      @keyframes cd-peek{from{transform:rotate(-3deg)}to{transform:rotate(3deg) translateY(-7%)}}
      .cd-gift .gt{left:16%;width:68%;bottom:24%;font-size:0;opacity:0}
      .cd-gift .gt .e{width:100%;height:auto;display:block}
      .cd-gift .gg{inset:-45%;border-radius:50%;background:radial-gradient(circle,rgba(255,250,214,.95) 0 28%,rgba(255,236,150,0) 68%);opacity:0;transition:opacity .3s}
      .cd-gift.open .gg{opacity:1}
      .cd-gift.open .gl{animation:cd-lid .7s ease-out forwards}
      @keyframes cd-lid{0%{transform:scale(1.06,.85)}40%{transform:translate(45%,-120%) rotate(50deg)}100%{transform:translate(105%,10%) rotate(112deg);opacity:0}}
      .cd-gift.open .gt{opacity:1;animation:cd-toy .75s cubic-bezier(.3,1.5,.5,1) forwards}
      @keyframes cd-toy{from{transform:translateY(20%) scale(.5)}to{transform:translateY(-62%) scale(1.22)}}
      /* 촛불 */
      .cd-candles{inset:0;z-index:3}
      .cd-c{position:absolute;height:calc(var(--kh) + var(--fh)*.94);cursor:pointer;pointer-events:auto;z-index:2;transform-origin:50% 100%}
      .cd-c.front{z-index:3}
      .cd-c>*{pointer-events:none} /* 옆 촛불의 넓은 불빛이 손가락을 가로채지 않게 */
      .cd-c::before{content:"";position:absolute;left:0;right:0;top:-12px;bottom:0}
      .cd-c.hintGlow{border-radius:20px}
      .cd-stick{position:absolute;left:50%;bottom:0;height:var(--kh);width:calc(var(--kh)*.39);margin-left:calc(var(--kh)*-.195);transform-origin:50% 100%}
      .cd-foot{position:absolute;left:50%;bottom:calc(var(--kh)*-.05);width:calc(var(--kh)*.62);height:calc(var(--kh)*.16);margin-left:calc(var(--kh)*-.31);border-radius:50%;background:rgba(90,45,20,.22)}
      .cd-c.blow .cd-stick{animation:cd-press .22s}
      @keyframes cd-press{40%{transform:scale(1.12,.88)}}
      .cd-fl{position:absolute;left:50%;bottom:calc(var(--kh)*.94);height:var(--fh);width:calc(var(--fh)*.72);margin-left:calc(var(--fh)*-.36);transform-origin:50% 100%;transition:transform .2s,opacity .25s}
      .cd-glow{position:absolute;left:50%;top:55%;width:calc(var(--fh)*2.9);height:calc(var(--fh)*2.9);margin:calc(var(--fh)*-1.45) 0 0 calc(var(--fh)*-1.45);border-radius:50%;background:radial-gradient(circle,rgba(255,236,150,.85) 0 12%,rgba(255,206,96,.36) 38%,rgba(255,190,80,0) 68%);animation:cd-glow 1.2s ease-in-out infinite alternate}
      .cd-flame{position:absolute;inset:0;width:100%;height:100%;animation:cd-flick .34s ease-in-out infinite alternate;transform-origin:50% 100%}
      .cd-c:nth-child(2n) .cd-flame{animation-delay:-.2s}.cd-c:nth-child(3n) .cd-flame{animation-delay:-.11s}
      @keyframes cd-flick{from{transform:scale(1.03,.97) rotate(-3deg)}to{transform:scale(.93,1.08) rotate(3deg)}}
      @keyframes cd-glow{to{opacity:.65;transform:scale(.92)}}
      .cd-c.out .cd-fl{transform:scale(.1,0);opacity:0}
      .cd-c.out .cd-glow,.cd-c.out .cd-flame{animation:none}
      .cd-c.blow .cd-fl{transform:rotate(calc(var(--wd,1)*42deg)) scale(.7,.85)}
      .cd-smoke{position:absolute;left:50%;bottom:var(--kh);width:calc(var(--kh)*.32);margin-left:calc(var(--kh)*-.16);opacity:0;pointer-events:none;animation:cd-smoke 1.6s ease-out forwards;animation-delay:var(--dl)}
      @keyframes cd-smoke{0%{transform:scale(.35);opacity:.9}100%{transform:translate(var(--dx),-85%) scale(1.25,1.4);opacity:0}}
      /* 숫자는 점토가 아니라 또렷한 글자로 */
      .cd-num{position:absolute;left:50%;bottom:calc(var(--kh)*.2);width:var(--nb);height:var(--nb);margin-left:calc(var(--nb)*-.5);
        border-radius:50%;background:#fffdf6;color:#8c1d4a;box-shadow:0 0 0 3px var(--c1),0 4px 0 2px rgba(80,35,20,.28);display:flex;align-items:center;justify-content:center;
        font-size:calc(var(--nb)*.76);line-height:1;pointer-events:none;z-index:4}
      .cd-c.out .cd-num{opacity:.5}
      .cd-c.nope{animation:cd-nope .4s}
      @keyframes cd-nope{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
      .cd-hoo{position:absolute;left:50%;bottom:96%;font-size:clamp(22px,3vw,32px);color:#7a4326;background:#fff3dc;border-radius:16px;padding:1px 12px;box-shadow:0 3px 0 #dcb58a;white-space:nowrap;pointer-events:none;z-index:5;animation:cd-hoo .8s ease-out forwards}
      @keyframes cd-hoo{from{opacity:0;transform:translate(-50%,10px)}30%{opacity:1}to{opacity:0;transform:translate(calc(-50% + var(--wd,1)*46px),-10px)}}
      /* 폰 가로: 높이가 낮아 이름판·"후~"를 줄여 서로 겹치지 않게 */
      .cd-room.low .cd-banner{font-size:18px;padding:3px 16px;top:4px}
      .cd-room.low .cd-hoo{font-size:18px;padding:0 9px;animation-name:cd-hoo2}
      @keyframes cd-hoo2{from{opacity:0;transform:translate(-50%,8px)}30%{opacity:1}to{opacity:0;transform:translate(calc(-50% + var(--wd,1)*46px),0)}}
      .cd-note{position:absolute;font-size:clamp(34px,5vw,58px);line-height:1;pointer-events:none;animation:cd-note 2.2s ease-out forwards;z-index:4}
      @keyframes cd-note{0%{transform:scale(.4);opacity:0}15%{transform:none;opacity:1}75%{opacity:1}100%{transform:translate(var(--dx),-200px) rotate(18deg);opacity:0}}
    `);
    const room = U.el("div", "cd-room");
    room.innerHTML =
      im(DIR + "bg.webp", "cd-bg") + '<div class="cd-dim"></div>' + im(DIR + "garland.webp", "cd-gar a") + im(DIR + "garland.webp", "cd-gar b") +
      '<div class="cd-back"></div><div class="cd-banner"></div>';
    const wrap = U.el("div", "cd-wrap");
    wrap.innerHTML =
      '<div class="cd-sh"></div><div class="cd-plate">' + im(DIR + "plate.webp", "") + "</div>" + im(DIR + "big-straw.webp", "cd-c1") + im(DIR + "small-mango.webp", "cd-c2") +
      '<div class="cd-trim"></div><div class="cd-candles"></div>';
    room.appendChild(wrap);
    ctx.body.appendChild(room);
    // 케이크·친구·벽을 눌러도 반응 (촛불·토핑·선물은 스스로 반응). 빈 곳을 거듭 누르면 남은 촛불이 살짝 흔들림
    KP.toy.poke(ctx, room, { skip: ".cd-c,.cd-top,.cd-tops,.cd-gift", friends: () => [...room.querySelectorAll(".cd-pal")], nudge: () => [...room.querySelectorAll(".cd-c:not(.out)")] });
    Object.assign(ctx, { room, wrap, back: U.$(".cd-back", room), candlesEl: U.$(".cd-candles", wrap), banner: U.$(".cd-banner", room) });
    // 점토 인형: [이름, 그림, 머리 꼭대기 자리(고깔), 코 자리(크림)] — 자리는 그림 높이에 대한 비율
    ctx.HEROES = [
      ["강아지", "dog", 0.225, 0.49], ["고양이", "cat", 0.24, 0.51], ["토끼", "rabbit", 0.37, 0.54], ["곰돌이", "bear", 0.225, 0.44],
      ["사자", "lion", 0.25, 0.49], ["돼지", "pig", 0.235, 0.5], ["코끼리", "elephant", 0.35, 0.52], ["공룡", "dino", 0.27, 0.5],
    ];
    // 케이크 맛: 딸기 · 초코 · 멜론 · 블루베리 · 망고 (아래층 = 이번 맛, 위층 = 두 칸 뒤 맛)
    ctx.CAKES = ["straw", "choco", "melon", "blue", "mango"];
    ctx.TOPS = ["🍓", "🍒", "🍩", "🍪", "🍬", "🥝", "🍊", "🍇"]; // 모두 점토 그림 있음 (초콜릿은 점토가 없어 도넛으로)
    ctx.GIFTS = [["🚂", "기차!"], ["🧸", "곰 인형!"], ["⚽", "공!"], ["🎈", "풍선!"], ["🚗", "자동차!"], ["🚀", "로켓!"], ["✈️", "비행기!"], ["🦖", "공룡!"]];
    ctx.CCOL = ["#ff5b6e", "#3aa0ff", "#3fd17a", "#ffb020", "#8a63ee"];
    const px = (el, o) => {
      for (const k in o) el.style[k] = Math.round(o[k] * 10) / 10 + "px";
    };
    /* 자리 잡기 (방 크기 W×H 기준, 위에서부터 px)
       가로 화면: 케이크 가운데 한 단에 촛불 한 줄, 주인공은 왼쪽·친구 둘은 오른쪽
       세로 화면: 2단 케이크에 촛불을 앞뒤로 엇갈려 꽂고, 주인공은 케이크 바로 뒤 */
    ctx.size = () => {
      const W = room.clientWidth,
        H = room.clientHeight;
      if (!W || !H) return;
      const n = ctx.nC || 3,
        SP = 76; // 촛불 간격(가운데~가운데)
      const tall = H > W * 1.05;
      room.classList.toggle("tall", tall);
      room.classList.toggle("low", !tall && H < 340);
      // 케이크·접시
      let cw, ch;
      if (tall) {
        cw = Math.min(W * 0.9, H * 0.52, 620);
        ch = cw * 0.58;
      } else {
        cw = Math.min(Math.max((n * SP) / 0.8, Math.min(W * 0.42, H * 0.8)), W * 0.64);
        ch = Math.min(cw * 0.6, H * 0.4);
      }
      const pw = cw * 1.2,
        ph = pw * 0.61 * Math.min(1, (ch / (cw * 0.697)) * 0.95); // 접시(납작하게 누름)
      const below = ph * 0.355 - ch * 0.16; // 케이크 밑변보다 접시가 더 내려오는 만큼
      const base = H - Math.max(8, H * (tall ? 0.05 : 0.025)) - below;
      const top = base - ch,
        cx = W / 2,
        L = cx - cw / 2;
      px(U.$(".cd-c1", wrap), { left: L, top, width: cw, height: ch });
      const pc = base - ch * 0.16; // 접시 가운데
      px(U.$(".cd-plate", wrap), { left: cx - pw / 2, top: pc - ph * 0.225, width: pw, height: ph * 0.58 });
      U.$(".cd-plate img", wrap).style.height = ph + "px";
      px(U.$(".cd-sh", wrap), { left: cx - pw * 0.56, top: pc - ph * 0.1, width: pw * 1.18, height: ph * 0.62 });
      const c2 = U.$(".cd-c2", wrap);
      c2.style.display = tall ? "" : "none";
      const sw = cw * 0.56,
        sh = sw * 0.78,
        sTop = top + ch * 0.2 - sh;
      if (tall) px(c2, { left: cx - sw / 2, top: sTop, width: sw, height: sh });
      // 크림 두르기: 밑변 앞쪽 둥근 선을 따라 (크림·딸기 번갈아)
      const tr = U.$(".cd-trim", wrap),
        N = 9;
      if (!tr.firstChild) tr.innerHTML = Array.from({ length: N }, (_, i) => (i % 2 ? KP.E("🍓") : im(DIR + "cream.webp", ""))).join("");
      Array.from(tr.children).forEach((e, i) => {
        const u = ((i + 0.5) / N) * 2 - 1,
          w = cw * (i % 2 ? 0.075 : 0.105);
        px(e, { left: cx + u * cw * 0.5, top: base - ch * 0.16 * (1 - Math.sqrt(1 - u * u)) + cw * 0.018, width: w, height: w * (i % 2 ? 1 : 0.92) });
      });
      // 꾸미기 자리
      const box = U.$(".cd-tops", wrap);
      wrap.style.setProperty("--ts", Math.round(U.clamp(ch * 0.36, 56, 104)) + "px");
      if (box) px(box, { left: L + cw * 0.06, top: top + ch * 0.36, width: cw * 0.88, height: ch * 0.48 });
      // 촛불
      const surf = top + ch * 0.15,
        kh = tall ? U.clamp(H * 0.13, 72, 150) : U.clamp(H * 0.23, 62, 150),
        fh = kh * 0.52;
      wrap.style.setProperty("--kh", Math.round(kh) + "px");
      wrap.style.setProperty("--fh", Math.round(fh) + "px");
      wrap.style.setProperty("--nb", Math.round(U.clamp(kh * 0.38, 30, 54)) + "px");
      const cs = Array.from(ctx.candlesEl.children),
        m = cs.length;
      const step = tall ? (cw * 0.78) / Math.max(1, m - 1) : Math.max(SP, Math.min((cw * 0.8) / m, 120));
      cs.forEach((c, i) => {
        // 세로: 5개 앞 0·2·4 / 뒤 1·3, 4개 앞 0·3 / 뒤 1·2, 3개 앞 0·2 / 뒤 1
        const front = tall && (m === 4 ? i === 0 || i === 3 : i % 2 === 0);
        let x, y, w;
        if (tall) {
          x = m === 4 ? [-0.39, -0.135, 0.135, 0.39][i] * cw : (i - (m - 1) / 2) * step;
          if (!front && m === 5) x *= 0.72;
          y = !front ? sTop + sh * 0.14 : Math.abs(x) < 2 ? top + ch * 0.27 : surf + ch * 0.02;
          w = front ? Math.min(cw * 0.36, 150) : m === 3 ? sw * 0.8 : cw * 0.27;
        } else {
          x = (i - (m - 1) / 2) * step;
          y = surf + (i % 2 ? -1 : 1) * ch * 0.025;
          w = step;
        }
        c.classList.toggle("front", front);
        px(c, { left: cx + x - w / 2, width: w, top: y - kh - fh * 0.94 });
      });
      // 식탁 뒤 끝선: 세로 화면은 손님 얼굴이 앞줄 불꽃 위로 보이게 맞춤
      const S2t = W * 0.62,
        fTop = surf - kh - fh;
      const tableY = tall ? U.clamp(fTop + S2t * 0.27, H * 0.42, H * 0.62) : H * 0.76;
      // 배경: 식탁 뒤 끝선(그림의 69.5%)을 tableY 에 맞춤
      const s = Math.max(W / 1024, tableY / 478, (H - tableY) / 210);
      px(U.$(".cd-bg", room), { width: 1024 * s, height: 688 * s, left: (W - 1024 * s) / 2, top: tableY - 478 * s });
      // 식탁 뒤 친구들: 발은 식탁에 가려짐
      ctx.back.style.height = tableY + "px";
      // headY = 머리 꼭대기 자리. 다리가 짧은 인형(토끼·코끼리)도 발이 보이지 않게 floor 아래까지 내림
      const place = (e, x, headY, S, floor) => e && px(e, { left: x - S / 2, top: Math.max(headY - S * +e.dataset.ht, floor - S * 0.82), width: S, height: S });
      const [h, a, b] = ctx.back.children;
      const side = (W - cw * 1.1) / 2;
      if (tall) {
        const hy = Math.max(H * 0.135, 84),
          cut = Math.min(sTop + sh * 0.12, tableY); // 케이크 위층에 발이 가려짐
        place(h, cx, hy, U.clamp((cut - hy) / 0.575, W * 0.5, W * 1.05), cut);
        place(a, W * 0.11, fTop - S2t * 0.3, S2t, tableY);
        place(b, W * 0.89, fTop - S2t * 0.3, S2t, tableY);
      } else {
        const S = Math.min((tableY * 0.72) / 0.62, side * 1.6);
        const S2 = Math.min(S * 0.86, side * 1.6);
        place(h, side * 0.54, tableY - S * 0.62, S, tableY);
        place(a, W - side * 0.8, tableY - S2 * 0.58, S2, tableY);
        place(b, W - side * 0.3, tableY - S2 * 0.5, S2, tableY);
      }
      // 선물 상자
      const g = U.$(".cd-gift", room);
      if (g) {
        const gs = tall ? Math.min(W * 0.46, H * 0.26) : Math.min(H * 0.42, side * 0.8, 250);
        px(g, { width: gs, left: tall ? cx - gs / 2 : W - side * 0.55 - gs / 2, top: H - gs * 1.12 });
      }
    };
    addEventListener("resize", () => ctx._active && ctx.size());
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastHero = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = lv === 1 ? 3 + (ctx.round % 3) : [3, 4, 5][lv - 1]; // 1단계도 3→4→5개로 바뀜 (같이 세기)
    const kind = ctx.round % 3; // 0 그냥 / 1 케이크 꾸미기 먼저 / 2 노래 뒤 선물
    const k5 = ctx.CAKES.length;
    U.$(".cd-c1", ctx.wrap).src = "assets/candle/big-" + ctx.CAKES[ctx.round % k5] + ".webp";
    U.$(".cd-c2", ctx.wrap).src = "assets/candle/small-" + ctx.CAKES[(ctx.round + 2) % k5] + ".webp";
    U.$$(".cd-tops,.cd-gift,.cd-note", ctx.room).forEach((e) => e.remove());
    const hero = U.pick(ctx.HEROES.filter((h) => h !== ctx.lastHero));
    ctx.lastHero = hero;
    // 주인공(고깔) + 손님 둘 — 자세 두 장(기다림·만세)을 겹쳐 두고 바꿔 보임
    const pals = [hero].concat(U.sample(ctx.HEROES.filter((h) => h !== hero), 2)).map((h, i) => {
      const p = (k, c) => '<img class="' + c + '" src="assets/clay/pose/' + h[1] + "-" + k + '.webp" alt="" draggable="false">';
      const e = U.el("div", "cd-pal", '<div class="br">' + p(i ? "wave" : "stand", "p0") + p("happy", "p1") + (i ? "" : '<img class="cd-hat" src="assets/candle/hat.webp" alt="" draggable="false">') + "</div>");
      e.dataset.ht = h[2];
      e.style.setProperty("--ht", h[2]);
      e.style.setProperty("--ns", h[3] - 0.045); // 만세 그림은 조금 위
      return e;
    });
    ctx.back.replaceChildren(...pals);
    ctx.room.classList.remove("party");
    ctx.banner.textContent = hero[0] + " 생일";
    ctx.candlesEl.innerHTML = "";
    ctx.candlesEl.style.display = ""; // 케이크 꾸미기 도중 나갔다 들어왔을 때
    ctx.nC = n;
    // 3단계: 장난꾸러기 촛불 2개 (끄면 한 번씩 다시 켜짐)
    const trick = new Set(lv === 3 ? U.sample(Array.from({ length: n }, (_, i) => i), 2) : []);
    let left = n,
      busy = false;
    // 2·3단계 숫자 촛불: 자리마다 섞인 1..n, 차례(next)대로 끄기
    const numbered = lv >= 2;
    const nums = numbered ? U.shuffle(Array.from({ length: n }, (_, i) => i + 1)) : [];
    let next = 1;
    const relit = new Set(); // 다시 켜진 장난꾸러기 촛불 (아무 때나 끄기)
    const ORDER_TXT = "1부터 차례로 후~ 불어 줘요!"; // 새 문장 new-voice/candle.txt — 녹음 전에는 기기 목소리
    const intro = () => {
      if (numbered) ctx.say("오늘은 " + hero[0] + " 생일! 숫자 " + ORDER_TXT + " 🎂", "오늘은 " + hero[0] + " 생일! " + ORDER_TXT);
      else ctx.say("오늘은 " + hero[0] + " 생일! 촛불을 콕 눌러서 후~ 불어 줘요 🎂");
    };
    const candles = Array.from({ length: n }, (_, i) => {
      const c = U.el("div", "cd-c");
      c.style.setProperty("--c1", ctx.CCOL[i % ctx.CCOL.length]);
      c.dataset.tap = "1";
      c.innerHTML = '<div class="cd-foot"></div><img class="cd-stick" src="assets/candle/candle' + (i % 5) + '.webp" alt="" draggable="false"><div class="cd-fl"><div class="cd-glow"></div><img class="cd-flame" src="assets/candle/flame.webp" alt="" draggable="false"></div>' + (numbered ? '<div class="cd-num">' + nums[i] + "</div>" : "");
      ctx.candlesEl.appendChild(c);
      ctx.fast(c, () => blow(c, i));
      return c;
    });
    ctx.size();
    const blow = (c, i) => {
      // 'blow'(끄는 중 0.22초)도 막음 — 빠른 두 번 톡이 left 를 두 번 줄여(1단계: 켜진 촛불이 남은 채 노래) / 숫자 판에선 가짜 '다음은 둘!' 틀림이 됐음
      if (busy || c.classList.contains("out") || c.classList.contains("blow")) return;
      if (numbered && !relit.has(i) && nums[i] !== next) {
        // 차례가 아닌 숫자: 흔들흔들 (가벼운 틀림)
        U.replay(c, "nope");
        A.note("C4", { inst: "soft", dur: 0.2, vol: 0.12 });
        ctx.miss(null, "다음은 " + U.NAT[next] + "!", { soft: true });
        return;
      }
      if (numbered && !relit.has(i)) {
        next++;
        KP.voice.say(U.NAT[nums[i]] + "!"); // 하나! 둘! (같이 세기)
      }
      if (!numbered) KP.voice.say(U.NAT[n - left + 1] + "!"); // 1단계도 같이 세기
      relit.delete(i);
      // 주인공이 볼을 부풀려 후~ (바람은 주인공 반대쪽으로), 손님은 폴짝
      const tall = ctx.room.classList.contains("tall");
      c.style.setProperty("--wd", tall ? (i % 2 ? -1 : 1) : 1);
      pals[0].style.setProperty("--lean", tall ? "0deg" : "6deg");
      U.replay(pals[0], "hoo");
      U.replay(pals[1 + (left % 2)], "hee");
      c.classList.add("blow");
      // 후~ 바람 소리
      A.noise({ dur: 0.55, vol: 0.2, bp: 700, bpTo: 1500, q: 0.7, attack: 0.05 });
      const h = U.el("div", "cd-hoo", "후~");
      c.appendChild(h);
      ctx.after(800, () => h.remove());
      ctx.after(220, () => {
        c.classList.remove("blow");
        c.classList.add("out");
        A.note(A.SCALE[7 - left] || "C5", { inst: "bell", dur: 0.4, vol: 0.14 });
        for (let s = 0; s < 2; s++) {
          const sm = U.el("img", "cd-smoke");
          sm.src = "assets/candle/smoke.webp";
          sm.alt = "";
          sm.style.cssText = "--dl:" + s * 0.35 + "s;--dx:" + U.randf(-14, 14) + "px";
          c.appendChild(sm);
          ctx.after(2100, () => sm.remove());
        }
      });
      left--;
      // 장난꾸러기 촛불: 한 번 다시 켜지기
      if (trick.has(i)) {
        trick.delete(i);
        ctx.after(1400, () => {
          if (!ctx._active || busy) return;
          c.classList.remove("out");
          relit.add(i);
          left++;
          A.sfx("boing");
          KP.voice.say("어? 다시 켜졌네! 한 번 더 후~");
          U.replay(c, "jump");
          hint();
        });
      }
      if (left === 0) ctx.after(1500, () => left === 0 && party());
      else hint();
    };
    // 숫자 촛불은 차례인 촛불(정답)을 가리킴 → 가리킨 판은 열쇠 별 없음(answer)
    const hint = () =>
      numbered
        ? ctx.hint(() => candles.find((c, k) => !c.classList.contains("out") && (relit.has(k) || nums[k] === next)), "다음은 " + U.NAT[Math.min(next, n)] + "!", { answer: true })
        : ctx.hint(() => candles.find((c) => !c.classList.contains("out")), "촛불을 콕 눌러서 후~ 불어요!");
    /* 케이크 꾸미기: 동그라미 3개를 콕콕 → 그다음 촛불이 꽂힘 (틀림 없음) */
    const decorate = () => {
      const box = U.el("div", "cd-tops");
      const pool = U.sample(ctx.TOPS, 3);
      let put = 0;
      ctx.candlesEl.style.display = "none";
      const spots = pool.map((em) => {
        const t = U.el("div", "cd-top");
        t.dataset.tap = "1";
        ctx.fast(t, () => {
          if (t.classList.contains("on")) return;
          t.classList.add("on");
          t.innerHTML = KP.E(em);
          put++;
          U.replay(ctx.wrap, "boing");
          U.replay(pals[put % 3], "hee");
          A.sfx("pop");
          A.note(A.SCALE[put * 2], { inst: "marimba", dur: 0.3, vol: 0.22 });
          KP.voice.say(U.NAT[put] + "!");
          if (put < 3) return;
          ctx.hint(null);
          A.sfx("sparkle");
          ctx.after(1100, () => {
            ctx.candlesEl.style.display = "";
            ctx.size();
            candles.forEach((c) => U.replay(c, "jump"));
            intro();
            hint();
          });
        });
        box.appendChild(t);
        return t;
      });
      ctx.wrap.appendChild(box);
      ctx.size();
      ctx.say("케이크를 꾸며요! 동그라미를 콕 눌러요! 🍓", "케이크를 꾸며요! 동그라미를 콕 눌러요!");
      ctx.hint(() => spots.find((t) => !t.classList.contains("on")), "동그라미를 콕 눌러요!");
    };
    if (kind === 1) decorate();
    else {
      intro();
      hint();
    }
    /* 선물 상자: 콕 누르면 장난감이 짜잔 (누를 때까지 기다림) */
    const openGift = () =>
      new Promise((done) => {
        const gift = U.pick(ctx.GIFTS.filter((g) => g !== ctx.lastGift));
        ctx.lastGift = gift;
        const gi = (f, c) => '<img class="' + c + '" src="assets/candle/' + f + '.webp" alt="" draggable="false">';
        // 상자 뒤 → 장난감 → 상자 앞면 → 뚜껑 순서로 겹쳐서 안에서 솟아오르게
        const g = U.el("div", "cd-gift", '<div class="cd-sh sh"></div><div class="gg"></div>' + gi("gift-box", "gb") + '<div class="gt">' + KP.E(gift[0]) + "</div>" + gi("gift-box", "gb gf") + gi("gift-lid", "gl"));
        g.dataset.tap = "1";
        ctx.room.appendChild(g);
        ctx.size();
        ctx.after(280, () => A.sfx("drop"));
        ctx.say("선물이다! 선물을 열어 봐요! 🎁", "선물이다! 선물을 열어 봐요!");
        ctx.hint(() => g, "선물을 열어 봐요!");
        ctx.fast(g, () => {
          if (g.classList.contains("open")) return;
          ctx.hint(null);
          g.classList.add("open");
          pals.forEach((p) => U.replay(p, "hee"));
          A.sfx("sparkle");
          KP.voice.say("짜잔! " + gift[1]);
          ctx.after(2000, () => {
            g.remove();
            done();
          });
        });
      });
    const party = async () => {
      if (busy) return;
      busy = true;
      ctx.hint(null);
      ctx.room.classList.add("party");
      pals.forEach((p) => {
        p.classList.remove("hoo", "hee");
        p.classList.add("yay", "dance");
      });
      KP.voice.say("다 껐다! 다 같이 노래해요!");
      await ctx.wait(1500);
      // 2판에 한 번은 전곡, 나머지는 앞 두 소절만 (판 사이 기다림 줄이기)
      const song = A.SONGS.birthday.notes;
      const len = A.melody(ctx.round % 2 === 1 ? song : song.slice(0, 12), /* 첫 판은 짧게(열 때마다 9초 전곡 대기였음), 2·4번째 판에 전곡 */ { beat: 0.36, inst: "bell", vol: 0.22 }) || 1;
      // 풍선·별·사탕이 둥실둥실
      const notes = ["🎈", "⭐", "🍬", "🎈"];
      for (let k = 0; k < 8; k++)
        ctx.after(k * len * 125, () => {
          const e = U.el("div", "cd-note", KP.E(U.pick(notes)));
          e.style.cssText = "left:" + U.randf(10, 85) + "%;top:" + U.randf(45, 75) + "%;--dx:" + U.randf(-40, 40) + "px";
          ctx.room.appendChild(e);
          ctx.after(2300, () => e.remove());
        });
      await ctx.wait(len * 1000 + 300);
      // 웃긴 순간: 케이크 크림이 날아와 주인공 코에 철퍼덕 → 고깔이 들썩, 손님은 까르르
      pals.forEach((p) => p.classList.remove("dance"));
      const hr = pals[0].getBoundingClientRect(),
        kr = U.$(".cd-c1", ctx.wrap).getBoundingClientRect();
      const sp = U.el("div", "cd-splat", '<img src="assets/candle/cream.webp" alt="" draggable="false">');
      sp.style.setProperty("--dx", Math.round(kr.left + kr.width * 0.3 - (hr.left + hr.width / 2)) + "px");
      sp.style.setProperty("--dy", Math.round(kr.top - (hr.top + hr.height * (hero[3] - 0.045))) + "px");
      U.$(".br", pals[0]).appendChild(sp);
      A.sfx("whoosh");
      ctx.after(500, () => {
        A.sfx("boing");
        U.replay(pals[0], "bonk");
        U.replay(pals[1], "hee");
        U.replay(pals[2], "hee");
      });
      await ctx.wait(1250);
      if (kind === 2) await openGift();
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (!numbered) ctx.noStar(); // 1단계: 누르기만 하면 꺼지는 촛불(틀릴 수 없음) → 열쇠 별 없음 (2·3단계는 숫자 차례)
      const alt = !big && ctx.round % 2 === 0; // 칭찬 돌려 쓰기: 두 판에 한 번은 "생일 축하합니다!"(녹음된 문장)
      const ok = await ctx.win({ big, msg: alt ? "생일 축하합니다!" : U.josa(hero[0], "아/야") + " 생일 축하해!", say: alt ? "생일 축하합니다!" : "생일 축하해!" });
      if (ok) this.next(ctx);
    };
  },
});

;

/* ==== js/games/play/colorpop.js ==== */
/* 같은 색 풍선 — 말해 준 색깔 풍선만 팡! (점토 풍선 한 장을 색마다 한 번 물들여 씀: _toy.js)
   - 다른 색을 누르면 풍선이 통통 튕기며 "이건 ○○색이에요" (벌 없음)
   - 5개 터뜨리면 그 색 풍선 다섯 개를 쥔 곰돌이가 둥실 떠오름 → 축하 후 색깔 바꾸기
   - 색깔 문제라 배경은 옅게, 다른 소품 없음(곰돌이는 고르는 색에 없는 갈색)
   1단계: 2가지 색, 느리게 / 2단계: 3가지 색 / 3단계: 5가지 색, 빠르게 */
"use strict";
KP.game({
  id: "colorpop",
  icon: "🎯",
  name: "같은 색 풍선",
  cat: "play",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("colorpop", `
      .cp-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;touch-action:none;
        background:#a3cdec url(assets/balloon/bg-color.webp) 50% 100%/cover no-repeat;box-shadow:var(--shadow)}
      .cp-bear{--fs:clamp(104px,30vmin,230px);right:4%;bottom:4%;z-index:3}
      .cp-bear.away{visibility:hidden}
      .cp-bear.land .ty-in{animation:cp-land .7s cubic-bezier(.3,.7,.4,1)}
      @keyframes cp-land{0%{transform:translateY(-130%)}50%{transform:none}62%{transform:scale(1.14,.82)}80%{transform:translateY(-6%) scale(.97,1.04)}}
      .cp-lift{position:absolute;z-index:5;pointer-events:none;width:var(--fs);height:var(--fs)}
      .cp-lift>div{position:absolute;inset:0;transform-origin:50% -40%;animation:cp-rock .7s ease-in-out infinite alternate}
      @keyframes cp-rock{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
      .cp-lift .bear{position:absolute;left:0;bottom:0;width:100%}
      .cp-lift .ty-ball{left:29%;top:-66%;width:42%;transform-origin:50% 100%}
      .cp-lift svg{position:absolute;left:0;top:-14%;width:100%;height:46%;overflow:visible}
      .cp-sign{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:12px;background:linear-gradient(#fffaf0,#fbeccd);border-radius:24px;
        padding:7px 20px 9px 14px;box-shadow:0 6px 0 #d9b98a,0 10px 12px rgba(60,35,15,.2);pointer-events:none}
      .cp-sign>*{flex-shrink:0;white-space:nowrap}
      .cp-mini{position:relative;width:clamp(34px,4.6vw,46px);aspect-ratio:1/1.5}
      .cp-name{font-size:clamp(22px,3.4vw,32px);color:var(--ink)}
      .cp-dots{display:flex;gap:10px}
      .cp-dot{width:clamp(14px,2vw,20px);height:clamp(14px,2vw,20px);border-radius:50%;background:#e3d3b4;transition:transform .2s}
      .cp-dot.on{background:var(--c);transform:scale(1.25);box-shadow:inset 2px 2px 0 rgba(255,255,255,.45),inset -2px -2px 0 rgba(0,0,0,.14)}
      .cp-b{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.2);cursor:pointer;z-index:2;will-change:translate,rotate}
      .cp-b.hintGlow{position:absolute;border-radius:50%}
      .cp-body{position:absolute;inset:0;transform-origin:50% 100%}
      .cp-boing .cp-body{animation:cp-boing .55s}
      @keyframes cp-boing{20%{transform:scale(1.18,.78)}45%{transform:scale(.86,1.16)}65%{transform:scale(1.06,.94)}}
      .cp-tag{position:absolute;left:50%;bottom:105%;transform:translateX(-50%);white-space:nowrap;background:#fff7e3;color:var(--ink);border:3px solid var(--c);font-size:clamp(18px,2.6vw,24px);
        padding:3px 12px;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.1);pointer-events:none;animation:cp-tag 1.4s forwards}
      @keyframes cp-tag{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}15%{opacity:1;transform:translate(-50%,0) scale(1.1)}25%{transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}
      .cp-shard{position:absolute;width:var(--s);height:calc(var(--s)*.8);border-radius:58% 42% 50% 50%/55% 60% 40% 45%;background:linear-gradient(150deg,var(--l),var(--c) 38%,var(--d));pointer-events:none;z-index:4;
        animation:cp-shard .75s cubic-bezier(.2,.7,.4,1) forwards}
      @keyframes cp-shard{70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--rt)) scale(.6);opacity:0}}
      .cp-pang{position:absolute;font-size:clamp(28px,4.4vw,46px);color:#fff;-webkit-text-stroke:2px var(--d);paint-order:stroke;text-shadow:0 3px 0 var(--d);pointer-events:none;z-index:5;
        animation:cp-pang .7s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes cp-pang{0%{transform:translate(-50%,-50%) scale(.3)}40%{transform:translate(-50%,-80%) scale(1.15)}100%{transform:translate(-50%,-120%) scale(1);opacity:0}}
    `);
    // [이름(꾸밈), 이름(색), 색, 밝은색, 어두운색]
    ctx.COLORS = [
      ["빨간", "빨간색", "#f5363f", "#ffaaa6", "#b8182a"],
      ["노란", "노란색", "#ffd21f", "#fff3b0", "#c99a00"],
      ["초록", "초록색", "#33c76a", "#b9f5cd", "#178a40"],
      ["파란", "파란색", "#2f8cff", "#bfe0ff", "#1559c4"],
      ["보라", "보라색", "#9a5cff", "#ddd0ff", "#6230cf"],
      ["분홍", "분홍색", "#ff70b8", "#ffd0e7", "#d0377f"],
      ["주황", "주황색", "#ff8a1f", "#ffd6a3", "#c45e00"],
    ];
    ctx.COLORS.forEach((c) => KP.toy.tint(c.slice(2)).catch(() => {})); // 색마다 한 번 미리 물들여 둠
    const field = U.el("div", "cp-field");
    const bear = KP.toy.friend("bear", "cp-bear");
    field.appendChild(bear);
    ctx.bear = bear;
    const sign = U.el("div", "cp-sign", '<div class="cp-mini"></div><div class="cp-name"></div><div class="cp-dots"></div>');
    field.appendChild(sign);
    ctx.body.appendChild(field);
    // 하늘·곰돌이를 눌러도 반응 (풍선은 스스로 반응 — 누름이 여기까지 안 옴)
    KP.toy.poke(ctx, field, { friends: () => [bear] });
    ctx.field = field;
    ctx.sign = sign;
    const dots = U.$(".cp-dots", sign);
    for (let i = 0; i < 5; i++) dots.appendChild(U.el("i", "cp-dot"));

    const PENTA = ["C6", "A5", "G5", "E5", "D5", "C5", "A4", "G4"];
    let lastTalk = 0;

    ctx.setTarget = (c) => {
      ctx.target = c;
      sign.style.cssText = "--c:" + c[2] + ";--l:" + c[3] + ";--d:" + c[4];
      U.$(".cp-mini", sign).replaceChildren(KP.toy.ball(c.slice(2)));
      U.$(".cp-name", sign).textContent = c[0] + " 풍선";
      U.$$(".cp-dot", sign).forEach((d) => d.classList.remove("on"));
      U.replay(sign, "pop");
    };

    ctx.make = (c) => {
      const W = field.clientWidth,
        H = field.clientHeight;
      const lv = ctx.level;
      const w = Math.round(U.clamp(Math.min(W, H) * 0.2, 80, 136) * U.randf(0.92, 1.12));
      const el = U.el("div", "cp-b");
      el.dataset.tap = "1";
      el.style.cssText = "--w:" + w + "px;--c:" + c[2] + ";--l:" + c[3] + ";--d:" + c[4];
      el.innerHTML = '<div class="cp-body"></div>';
      el.firstChild.appendChild(KP.toy.ball(c.slice(2)));
      const speed = [45, 62, 85][lv - 1] * U.randf(0.85, 1.2) * (H / 650 + 0.4);
      // 겹치지 않게 x 자리 고르기
      let x0 = U.randf(w * 0.6, W - w * 0.6);
      for (let k = 0; k < 6; k++) {
        if (ctx.balloons.every((o) => o.dead || o.y < H - o.h * 1.6 || Math.abs(o.x0 - x0) > w)) break;
        x0 = U.randf(w * 0.6, W - w * 0.6);
      }
      const b = { el, w, h: w * 1.2, c, x0, y: H + 10, speed, ph: Math.random() * 6.28, amp: U.randf(8, 20), fq: U.randf(0.6, 1.2), x: x0, dead: false, push: 0 };
      ctx.fast(el, (e) => {
        e.stopPropagation();
        ctx.touch(b);
      });
      field.appendChild(el);
      ctx.balloons.push(b);
      return b;
    };

    ctx.burst = (b, cx, cy) => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28 + Math.random() * 0.4,
          d = b.w * U.randf(0.6, 1.1);
        const s = U.el("div", "cp-shard");
        s.style.cssText = "left:" + cx + "px;top:" + cy + "px;--s:" + Math.round(b.w * U.randf(0.12, 0.2)) + "px;--c:" + b.c[2] + ";--l:" + b.c[3] + ";--d:" + b.c[4] +
          ";--dx:" + Math.cos(a) * d + "px;--dy:" + (Math.sin(a) * d + 30) + "px;--rt:" + U.rand(540) + "deg";
        field.appendChild(s);
        ctx.after(750, () => s.remove());
      }
      const t = U.el("div", "cp-pang", "팡!");
      t.style.cssText = "left:" + cx + "px;top:" + cy + "px;--d:" + b.c[4];
      field.appendChild(t);
      ctx.after(800, () => t.remove());
    };

    /* 다섯 개를 다 모음: 곰돌이가 그 색 풍선 다섯 개를 쥐고 둥실~ */
    ctx.lift = (c) => {
      const el = U.el("div", "cp-lift", '<div><svg viewBox="0 0 100 46"><path d="M14 0Q30 24 50 42M32 0Q40 24 50 42M50 0V42M68 0Q60 24 50 42M86 0Q70 24 50 42" fill="none" stroke="#f3e3c4" stroke-width="1.6" stroke-linecap="round"/></svg></div>');
      const s = bear.offsetWidth;
      el.style.cssText = "--fs:" + s + "px;left:" + bear.offsetLeft + "px;top:" + bear.offsetTop + "px";
      [-34, 34, -17, 17, 0].forEach((a) => {
        const im = KP.toy.ball(c.slice(2));
        im.style.transform = "translateX(" + a * 1.5 + "%) translateY(" + Math.abs(a) * 0.35 + "%) rotate(" + a * 0.5 + "deg)";
        el.firstChild.appendChild(im);
      });
      const im = U.el("img", "bear");
      im.alt = "";
      im.src = "assets/blocks/f-bear-cheer.webp";
      el.firstChild.appendChild(im);
      field.appendChild(el);
      bear.classList.add("away");
      const up = bear.offsetTop + s * 1.3;
      if (el.animate)
        el.animate([{ transform: "scale(1.06,.9)" }, { transform: "translateY(" + -s * 0.2 + "px)", offset: 0.22, easing: "ease-in" }, { transform: "translate(" + -s * 0.5 + "px," + -up + "px)" }], { duration: 2300, easing: "ease-out", fill: "forwards" });
      A.tone(320, { to: 980, dur: 0.9, vol: 0.14 });
      ctx.after(2400, () => el.remove());
    };
    ctx.unlift = () => {
      if (!bear.classList.contains("away")) return;
      bear.classList.remove("away");
      U.replay(bear, "land");
      ctx.after(350, () => A.sfx("boing"));
    };

    ctx.touch = async (b) => {
      if (b.dead || ctx.busy) return;
      if (b.c === ctx.target) {
        b.dead = true;
        b.el.remove();
        const k = U.clamp((b.w - 70) / 80, 0, 1);
        A.tone(1400 - k * 700, { to: 420, dur: 0.12, vol: 0.3 });
        A.noise({ dur: 0.08, vol: 0.18, hp: 2200 });
        A.note(PENTA[ctx.got % PENTA.length], { inst: "marimba", dur: 0.35, vol: 0.18, when: 0.03 });
        ctx.burst(b, b.x, b.y + b.h / 2);
        ctx.got++;
        const d = U.$$(".cp-dot", ctx.sign)[ctx.got - 1];
        if (d) d.classList.add("on");
        KP.voice.say(U.NAT[ctx.got] + "!");
        ctx.score.add();
        if (ctx.got >= 5) {
          ctx.busy = true;
          ctx.round++;
          const big = ctx.round % 4 === 0;
          ctx.after(150, () => ctx.lift(ctx.target));
          await ctx.wait(1250); // 둥실 떠오르는 모습을 보고 나서 축하
          const ok = await ctx.win({ big, msg: big ? "{부름} 색깔 박사!" : ctx.target[0] + " 풍선 다섯 개!", say: big ? "" : U.pick(["", "", "우와! ", "멋져요! "]) + ctx.target[0] + " 풍선 다섯 개!" }); // 칭찬 돌려 쓰기: 말에만 앞말을 붙임(녹음된 문장, 화면 글자는 폰에서 두 줄이 되어 그대로)
          if (ok) this.nextColor(ctx);
        } else {
          bear.cheer(ctx, 700);
          this.hint(ctx);
        }
      } else {
        // 다른 색 — 통통 튕기기
        U.replay(b.el, "cp-boing");
        b.push = 260;
        // 가벼운 틀림(soft): 단계엔 안 들어가고, 한 판(5개)에 2번 이상이면 열쇠 별 없음 — 아무 색이나 마구 눌러도 별이 나오던 것 막기
        ctx.miss(null, null, { soft: true });
        const tag = U.el("div", "cp-tag", b.c[1]);
        b.el.appendChild(tag);
        ctx.after(1400, () => tag.remove());
        const now = Date.now();
        if (now - lastTalk > 1800) {
          lastTalk = now;
          KP.voice.say("이건 " + b.c[1] + "이에요. " + ctx.target[0] + " 풍선을 찾아요!");
        }
      }
    };

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = field.clientWidth,
        H = field.clientHeight;
      // 화면을 돌리면 풍선 자리를 새 폭에 맞게 (예전엔 모두 오른쪽 끝에 겹쳐 몰림)
      if (ctx.fw && ctx.fw !== W) ctx.balloons.forEach((b) => (b.x0 *= W / ctx.fw));
      ctx.fw = W;
      const lv = ctx.level;
      const maxN = [5, 7, 8][lv - 1];
      const alive = ctx.balloons.filter((b) => !b.dead);
      ctx.spawnT -= dt;
      if (ctx.spawnT <= 0 && alive.length < maxN) {
        ctx.spawnT = [1.2, 0.95, 0.75][lv - 1] * U.randf(0.7, 1.3);
        const visibleTargets = alive.filter((b) => b.c === ctx.target && b.y > 30).length;
        const useTarget = visibleTargets === 0 || Math.random() < [0.42, 0.48, 0.55][lv - 1]; // 3단계는 풍선이 빨라 목표색을 조금 더 자주
        ctx.make(useTarget ? ctx.target : U.pick(ctx.pool.filter((c) => c !== ctx.target)));
      }
      for (const b of alive) {
        b.push *= Math.pow(0.04, dt);
        b.y -= (b.speed + b.push) * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.w / 2, W - b.w / 2);
        b.el.style.translate = b.x - b.w / 2 + "px " + b.y + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
        b.el.style.rotate = Math.sin(t * b.fq * 1.3 + b.ph) * 6 + "deg";
        if (b.y < -b.h * 2.2) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.balloons = ctx.balloons.filter((b) => !b.dead);
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".cp-b,.cp-shard,.cp-pang,.cp-lift").forEach((e) => e.remove());
    ctx.balloons = [];
    ctx.fw = 0;
    ctx.round = 0;
    ctx.bear.calm();
    ctx.bear.classList.remove("away", "land");
    ctx.prev = null;
    this.nextColor(ctx);
    requestAnimationFrame(() => {
      const H = ctx.field.clientHeight;
      [0.4, 0.7].forEach((p, i) => {
        const b = ctx.make(i === 0 ? ctx.target : U2(ctx));
        b.y = H * p;
        b.x0 = KP.toy.beside(ctx.bear, b.x0, b.w, ctx.field.clientWidth);
      });
      ctx.loop((dt, now) => ctx.frame(dt, now));
    });
    function U2(ctx) {
      return KP.u.pick(ctx.pool.filter((c) => c !== ctx.target));
    }
  },
  nextColor(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const n = [2, 3, 5][lv - 1];
    const choices = ctx.COLORS.filter((c) => c !== ctx.prev);
    const target = U.pick(choices);
    ctx.prev = target;
    ctx.pool = [target, ...U.sample(ctx.COLORS.filter((c) => c !== target), n - 1)];
    ctx.got = 0;
    ctx.busy = false;
    ctx.setTarget(target);
    ctx.unlift();
    ctx.spawnT = 0.3;
    ctx.say(target[0] + " 풍선만 콕! 터뜨려요!");
    this.hint(ctx);
  },
  hint(ctx) {
    ctx.hint(() => {
      const H = ctx.field.clientHeight;
      const t = ctx.balloons.filter((b) => !b.dead && b.c === ctx.target && b.y > 40 && b.y < H - b.h).sort((a, b) => b.y - a.y);
      return t[0] && t[0].el;
    }, ctx.target[0] + " 풍선을 찾아서 콕 눌러요!", { answer: true }); // 정답 풍선을 가리킴 → 가리킨 판은 열쇠 별 없음
  },
});

;

/* ==== js/games/play/croc.js ==== */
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

;

/* ==== js/games/play/egg.js ==== */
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

;

/* ==== js/games/play/firework.js ==== */
/* 반짝반짝 불꽃 — 하늘을 누르면 로켓이 올라가 터진다 (아이 최애 놀이)
   - 아래 버튼으로 불꽃 모양 고르기: 랜덤/하트/별/웃는얼굴/꽃/무지개고리/버드나무/그림불꽃
   - 손가락으로 쓸면 반짝이 꼬리
   - 위쪽 별 8칸: 한 번 쏠 때마다 하나씩 켜짐 → 다 켜지면 피날레(7발 + 동요) + 커다란 그림 불꽃("짠! 토끼!") → 하늘 배경이 다음 곳으로
     (점토 마을 → 연못 → 눈 언덕 → 깃발 놀이 마당). 그림·배경 차례는 저장(firework:n)해 열 때마다 새로운 것부터
   - 불꽃이 터지면 마을이 환해지고(풍경 띠를 한 번 더 '빛 더하기'로 그림) 구경하는 인형 친구들이 만세
   풍경 그림 assets/firework/{town,pond,snow,park}.webp — 위쪽이 하늘색으로 스르르 사라지는 띠. 굽기 tools/out/newgames4/b2-crocandy/bake.py
   - 가만히 있으면 저절로 불꽃이 올라감 */
"use strict";
KP.game({
  id: "firework",
  icon: "🎆",
  name: "반짝반짝 불꽃",
  cat: "play",
  bubble: false,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("firework", `
      .fwBoard{background:#0b1030}
      .fwTools{position:absolute;left:0;right:0;bottom:10px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:0 10px;z-index:2;pointer-events:none}
      .fwBtn{pointer-events:auto;font-size:clamp(26px,4.2vw,40px);width:clamp(64px,9vw,72px);height:clamp(64px,9vw,72px);border-radius:50%;background:radial-gradient(circle at 36% 28%,#6a70b8,#474c8e 58%,#363a74);border:3px solid #6f75bd;box-shadow:0 5px 0 #23264f,0 9px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;transition:transform .1s}
      .fwBtn:active{transform:translateY(4px) scale(.93)}
      .fwBtn.sel{background:radial-gradient(circle at 36% 28%,#fffdf6,#fbeecb 60%,#ecd5a0);border-color:#ffd54a;box-shadow:0 5px 0 #b98a2a,0 9px 10px rgba(0,0,0,.35);transform:scale(1.1)}
      /* 폰 세로: 두 줄로 하늘 아래를 가리지 않게 — 왼쪽·오른쪽 가장자리에 4개씩 세로로 */
      @media (max-width:600px) and (orientation:portrait){
        .fwTools{left:8px;right:8px;bottom:8px;padding:0;display:grid;grid-template-columns:64px 1fr 64px;grid-template-rows:repeat(4,64px);gap:8px}
        .fwBtn{width:64px;height:64px;font-size:30px}
        .fwBtn:nth-child(-n+4){grid-column:1}
        .fwBtn:nth-child(n+5){grid-column:3}
        .fwBtn:nth-child(4n+1){grid-row:1}
        .fwBtn:nth-child(4n+2){grid-row:2}
        .fwBtn:nth-child(4n+3){grid-row:3}
        .fwBtn:nth-child(4n){grid-row:4}
      }
      .fwHint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:clamp(24px,4vw,40px);pointer-events:none;text-shadow:0 2px 8px #000;transition:opacity .6s}
      .fwBoard.dragHint .fwHint{opacity:0}
      .fwStars{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:clamp(4px,.8vw,10px);padding:6px 12px;border-radius:999px;background:rgba(60,66,130,.62);border:3px solid rgba(120,128,200,.45);pointer-events:none;z-index:2}
      .fwStars i{display:block;width:clamp(24px,3.4vw,38px);height:clamp(24px,3.4vw,38px);font-size:clamp(24px,3.4vw,38px);line-height:1}
      .fwStars i>*{width:100%;height:100%;display:block;filter:grayscale(1) brightness(.8);opacity:.4;transition:opacity .2s}
      .fwStars i.on>*{filter:none;opacity:1}
      .fwStars i.on{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      /* 구경하는 친구들: 평소엔 밤빛으로 어둑하게, 불꽃이 터지면 밝은 그림(.b)이 겹쳐졌다 사라짐 */
      .fwPal{position:absolute;bottom:var(--b,2%);left:var(--x);width:var(--w);height:var(--w);margin-left:calc(var(--w) / -2);z-index:1;pointer-events:none;transition:opacity .35s}
      .fwPal::before{content:"";position:absolute;left:18%;width:72%;bottom:3%;height:11%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,12,.55),rgba(0,0,12,0))}
      .fwPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:fwBr 3.2s ease-in-out infinite}
      .fwPal img{position:absolute;inset:0;width:100%;height:100%;filter:brightness(.64) saturate(.85)}
      .fwPal .h,.fwPal .b{opacity:0}
      .fwPal .b{filter:none}
      .fwPal.wow .s{opacity:0}.fwPal.wow .h{opacity:1}
      .fwPal.wow .b{animation:fwLit .9s ease-out}
      .fwPal.wow div{animation:fwHop .45s cubic-bezier(.3,.6,.4,1) 2}
      @keyframes fwBr{50%{transform:scale(1.01,.98)}}
      @keyframes fwLit{0%{opacity:.95}100%{opacity:0}}
      @keyframes fwHop{0%,100%{transform:scale(1.05,.94)}45%{transform:translateY(-13%) scale(.97,1.04)}}
      .fwBoard.turn .fwPal{opacity:0}
      .fwBoard canvas{transition:opacity .35s}
      .fwBoard.turn canvas{opacity:0}
      .fwStars.full{animation:fw-full .5s ease-in-out 4}
      @keyframes fw-full{50%{transform:translateX(-50%) scale(1.12)}}
      .fwName{position:absolute;left:0;right:0;top:clamp(60px,8%,96px);text-align:center;color:#fff;font-size:clamp(34px,6vw,64px);-webkit-text-stroke:6px #8a63ee;paint-order:stroke;pointer-events:none;z-index:2;opacity:0}
      /* 가로 화면: 이름은 그림 왼쪽에 (위에 두면 그림과 겹침) */
      @media (orientation:landscape){.fwName{left:3%;right:auto;width:28%;top:36%}}
      .fwName.show{animation:fw-name 3s ease-out forwards}
      @keyframes fw-name{0%{opacity:0;transform:scale(.4)}12%{opacity:1;transform:scale(1.1)}20%{transform:none}80%{opacity:1}100%{opacity:0}}
    `);
    const board = U.el("div", "board fwBoard");
    const cv = U.el("canvas");
    const hint = U.el("div", "fwHint", KP.E("👆") + " 하늘을 콕! 눌러 보세요");
    const tools = U.el("div", "fwTools");
    const starBox = U.el("div", "fwStars", ('<i><img src="assets/clay/star.webp" alt=""></i>').repeat(8));
    const nameEl = U.el("div", "fwName");
    // 친구 넷(폰은 둘) — 단추가 없는 자리에 섬
    const pals = [0, 1, 2, 3].map(() => U.el("div", "fwPal"));
    const PALS = [["bear", "rabbit", "dog", "elephant"], ["cat", "pig", "lion", "dino"]];
    const setPals = () =>
      pals.forEach((e, i) => {
        const f = PALS[n % 2][i];
        if (e.dataset.f === f) return;
        e.dataset.f = f;
        const im = (p, c) => '<img class="' + c + '" src="assets/clay/pose/' + f + "-" + p + '.webp" alt="" draggable="false">';
        e.innerHTML = "<div>" + im("stand", "s") + im("happy", "h") + im("happy", "b") + "</div>";
        U.$$("img", e).forEach((i) => i.decode && i.decode().catch(() => {}));
      });
    // 다음 배경의 친구들 그림도 미리 받아 둠
    const warmPals = () => PALS[(n + 1) % 2].forEach((f) => ["stand", "happy"].forEach((p) => (new Image().src = "assets/clay/pose/" + f + "-" + p + ".webp")));
    const cheer = () =>
      pals.forEach((e, i) => {
        if (e.classList.contains("wow")) return;
        ctx.after(120 + i * 70, () => {
          e.classList.add("wow");
          ctx.after(900, () => e.classList.remove("wow"));
        });
      });
    board.append(cv, hint, tools, starBox, nameEl, ...pals);
    ctx.body.appendChild(board);
    const cx = cv.getContext("2d");
    ctx.cv = cv;
    ctx.cx = cx;
    ctx.board = board;

    const TYPES = [
      ["🎲", "random"], ["❤️", "heart"], ["⭐", "star"], ["😀", "smile"], ["🌸", "flower"], ["🌈", "ring"], ["🌟", "willow"], ["🎈", "emoji"],
    ];
    ctx.type = "random";
    TYPES.forEach(([em, t], i) => {
      const b = U.btn(KP.E(em), "fwBtn" + (i === 0 ? " sel" : ""));
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        A.unlock();
        ctx.type = t;
        U.$$(".fwBtn", tools).forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
        A.sfx("select");
      });
      tools.appendChild(b);
    });

    // 그림 불꽃에 쓸 작은 그림들 미리 불러오기
    ctx.EMOJI_BITS = ["⭐", "💖", "🌟", "🎈", "🦋", "🍭", "💎", "🌸"];
    KP.loadE(ctx.EMOJI_BITS);
    // 피날레의 커다란 그림 불꽃 (이름은 모두 자연 음성 있음)
    const PICS = [
      ["🐰", "토끼"], ["🚗", "자동차"], ["🦋", "나비"], ["🦖", "공룡"], ["🐱", "고양이"], ["🚀", "로켓"], ["🐟", "물고기"], ["🍓", "딸기"],
      ["🦁", "사자"], ["🚂", "기차"], ["🌻", "해바라기"], ["🐘", "코끼리"], ["🍦", "아이스크림"], ["🦄", "유니콘"], ["🐼", "판다"], ["🚒", "소방차"],
    ];

    /* ---------- 상태 ---------- */
    let W = 0,
      H = 0,
      parts = [],
      rockets = [],
      stars = [],
      taps = 0,
      idle = 0,
      n = 0, // 지금까지 본 피날레 수 (저장) → 다음 그림·배경
      big = false; // 피날레 중 (별 칸을 더 세지 않음)
    const showStars = () => [...starBox.children].forEach((e, i) => e.classList.toggle("on", i < taps));
    ctx.resetState = () => {
      parts = [];
      rockets = [];
      taps = 0;
      idle = 2.2;
      big = false;
      n = Math.max(0, Math.floor(+KP.store.get("firework:n", 0)) || 0);
      KP.loadE([PICS[n % PICS.length][0]]);
      showStars();
      starBox.classList.remove("full");
      board.classList.remove("turn");
      nameEl.classList.remove("show");
      lit = 0;
      pals.forEach((e) => e.classList.remove("wow"));
      setPals();
      warmPals();
    };
    function fit() {
      const r = board.getBoundingClientRect();
      W = r.width;
      H = r.height;
      // 큰 화면에서 화소 수가 너무 많아지지 않게 (약 130만 화소 이하)
      // 배율은 정수만 (소수 배율은 확대·축소 계산이 매 프레임 붙어 오히려 느려짐을 측정으로 확인)
      // 화소가 많은 큰 화면(태블릿)은 1배, 작은 화면은 기기 배율(최대 2)
      const dpr = Math.min(2, Math.round(devicePixelRatio || 1)) || 1;
      const d = W * H * dpr * dpr > 1.6e6 ? 1 : dpr;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
      stars = Array.from({ length: Math.min(70, Math.round((W * H) / 12000)) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.75,
        r: Math.random() * 1.5 + 0.4,
        t: Math.random() * 6,
      }));
      paintSky(d);
    }
    /* 배경 4가지: 하늘색(rgb) + 아래쪽 점토 풍경 띠 */
    const SCENES = [
      { bg: [11, 17, 65], art: "town" },
      { bg: [10, 30, 66], art: "pond", cut: 0.66 },
      { bg: [28, 22, 66], art: "snow" },
      { bg: [44, 14, 54], art: "park" },
    ];
    const pic = (S) => {
      if (!S.im) {
        S.im = new Image();
        S.im.src = "assets/firework/" + S.art + ".webp";
        S.ok = S.im.decode().then(() => true, () => false);
      }
      return S;
    };
    let bg = SCENES[0].bg,
      lit = 0; // 불꽃 빛을 받아 풍경이 환해진 정도 (0~1)
    function paintSky(d) {
      const S = pic(SCENES[n % SCENES.length]);
      pic(SCENES[(n + 1) % SCENES.length]); // 다음 배경 미리
      bg = S.bg;
      cv.style.background = "rgb(" + bg + ")";
      cx.globalCompositeOperation = "source-over";
      cx.globalAlpha = 1;
      cx.fillStyle = "rgb(" + bg + ")";
      cx.fillRect(0, 0, W, H);
      // 풍경은 한 번만 그려 두고 매 장면 한 번에 찍음. 그림이 아직이면 하늘만 먼저
      skyH = 0;
      const paint = () => {
        const iw = S.im.naturalWidth,
          ih = S.im.naturalHeight,
          use = ih * (S.cut || 1); // 연못은 물가 풀밭까지만 (친구들이 물 위에 서지 않게)
        if (!iw || !W) return;
        // 가로는 화면을 채우고, 세로 화면은 높이 36%에 맞춰 가운데만. 화면 절반보다 높으면 아래 땅을 자름
        const k = Math.max(W / iw, H > W ? (H * 0.36) / use : 0),
          SH = Math.round(Math.min(use * k, H * 0.52));
        sky.width = Math.round(W * d);
        sky.height = Math.round(SH * d);
        const g = sky.getContext("2d");
        g.setTransform(d, 0, 0, d, 0, 0);
        g.imageSmoothingQuality = "high";
        g.drawImage(S.im, (W - iw * k) / 2, 0, iw * k, ih * k);
        skyH = SH;
      };
      if (S.im.complete && S.im.naturalWidth) paint();
      else S.ok.then((ok) => ok && S === SCENES[n % SCENES.length] && ctx._active && paint());
      // 친구 자리: 폰 세로는 단추 사이, 가로는 단추 양옆
      const tall = W < 600 && H > W;
      const w = tall ? Math.min((W - 150) / 2, 92) : U.clamp(Math.min(W * 0.1, H * 0.24), 60, 150);
      const side = W / 2 - Math.min(W * 0.46, (8 * Math.min(72, Math.max(64, W * 0.09)) + 70) / 2 + 12); // 단추 줄 왼쪽에 남는 너비
      const two = !tall && side > w * 1.75;
      const xs = tall ? [W / 2 - w * 0.5, W / 2 + w * 0.5] : two ? [side - w * 1.45, side - w * 0.52, W - side + w * 0.52, W - side + w * 1.45] : [side / 2, W - side / 2];
      pals.forEach((e, i) => {
        e.style.display = xs[i] == null ? "none" : "";
        if (xs[i] == null) return;
        e.style.setProperty("--w", Math.round(!tall && !two ? Math.min(w, side * 1.02) : w) + "px");
        e.style.setProperty("--x", Math.round(xs[i]) + "px");
        e.style.setProperty("--b", (two && (i === 0 || i === 3) ? 5 : 1.5) + "%");
      });
    }
    const sky = document.createElement("canvas");
    let skyH = 0;
    ctx.fit = fit;
    addEventListener("resize", () => ctx._active && fit());

    /* ---------- 소리 ---------- */
    const whistle = () => A.tone(500 + Math.random() * 200, { to: 1400 + Math.random() * 500, dur: 0.55, vol: 0.05, type: "sine" });
    const boom = (big) => {
      A.kick({ vol: big ? 0.65 : 0.45 });
      A.noise({ dur: 0.6, vol: 0.13, lp: 1600 });
      // 반짝이는 오르골 소리
      const base = A.hz(U.pick(["C5", "D5", "E5", "G5", "A5"]));
      [1, 1.5].forEach((m, i) => A.note(base * m, { inst: "marimba", dur: 0.6, vol: 0.08, when: 0.05 + i * 0.07 }));
    };
    const crackle = () => {
      for (let i = 0; i < 3; i++) A.noise({ dur: 0.03, vol: 0.07, hp: 3000, when: 0.25 + Math.random() * 0.5 });
    };

    /* ---------- 입자 ---------- */
    let q = 1; // 화질 계수 (버벅이면 자동으로 낮아짐)
    let ema = 16;
    // 색 문자열 미리 만들어 두기 (매 프레임 수천 번 만들지 않게)
    const COL = new Map();
    const col = (h, l) => {
      const key = (Math.round(h / 10) % 36) * 10 + Math.round((l - 55) / 6);
      let c = COL.get(key);
      if (!c) COL.set(key, (c = "hsl(" + (Math.round(h / 10) % 36) * 10 + ",100%," + l.toFixed(0) + "%)"));
      return c;
    };
    // 번쩍임용 빛 덩어리 그림 (한 번만 만들기)
    const glow = document.createElement("canvas");
    glow.width = glow.height = 128;
    {
      const g = glow.getContext("2d");
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,250,235,1)");
      gr.addColorStop(0.35, "rgba(255,230,180,.45)");
      gr.addColorStop(1, "rgba(255,200,120,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    }
    function P(x, y, vx, vy, hue, o) {
      // 부가 입자(꼬리·잔불)는 기기가 버거우면 덜 만든다
      if (o && o.extra && Math.random() > q) return;
      parts.push(Object.assign({ x, y, vx, vy, hue, life: 1, decay: 0.009 + Math.random() * 0.007, size: 2.2 + Math.random() * 2, grav: 0.04, glitter: false, crackle: false, trail: false }, o || {}));
    }
    function shapeBurst(x, y, pts, scale, hue, opt) {
      pts.forEach(([px, py]) => P(x, y, px * scale, py * scale, hue + U.rand(20), Object.assign({ decay: 0.0095, grav: 0.025 }, opt)));
    }
    const SHAPES = {
      heart: () => Array.from({ length: 46 }, (_, i) => {
        const t = (i / 46) * Math.PI * 2;
        return [16 * Math.pow(Math.sin(t), 3) / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16];
      }),
      star: () => {
        const out = [];
        for (let k = 0; k < 5; k++) {
          const a1 = -Math.PI / 2 + (k * 2 * Math.PI) / 5,
            a2 = a1 + Math.PI / 5,
            a3 = a1 + (2 * Math.PI) / 5;
          for (let s = 0; s < 6; s++) {
            const t = s / 6;
            out.push([U.lerp(Math.cos(a1), 0.42 * Math.cos(a2), t), U.lerp(Math.sin(a1), 0.42 * Math.sin(a2), t)]);
            out.push([U.lerp(0.42 * Math.cos(a2), Math.cos(a3), t), U.lerp(0.42 * Math.sin(a2), Math.sin(a3), t)]);
          }
        }
        return out;
      },
      smile: () => {
        const out = [];
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          out.push([Math.cos(a), Math.sin(a)]);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.PI * 0.15 + (i / 13) * Math.PI * 0.7;
          out.push([Math.cos(a) * 0.6, Math.sin(a) * 0.6]);
        }
        [[-0.35, -0.3], [0.35, -0.3], [-0.35, -0.38], [0.35, -0.38]].forEach((p) => out.push(p));
        return out;
      },
      flower: () => Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2,
          r = 0.55 + 0.45 * Math.abs(Math.cos(a * 3));
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
    };
    function glowTown(k = 0.55) {
      lit = Math.min(1, lit + k);
      cheer();
    }
    function explode(x, y, type, hue) {
      if (hue == null) hue = U.rand(360);
      const sc = Math.min(W, H) / 110;
      if (type === "random") type = U.pick(["peony", "peony", "ring", "double", "heart", "star", "smile", "flower", "willow", "emoji", "crossette"]);
      switch (type) {
        case "heart":
          shapeBurst(x, y, SHAPES.heart(), sc * 1.05, 340, { glitter: true });
          break;
        case "star":
          shapeBurst(x, y, SHAPES.star(), sc * 1.1, 48, { glitter: true });
          break;
        case "smile":
          shapeBurst(x, y, SHAPES.smile(), sc * 1.05, 50);
          break;
        case "flower":
          shapeBurst(x, y, SHAPES.flower(), sc * 1.1, hue);
          for (let i = 0; i < 16; i++) {
            const a = Math.random() * 6.28;
            P(x, y, Math.cos(a) * 0.8, Math.sin(a) * 0.8, 55, { decay: 0.012 });
          }
          break;
        case "ring":
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            P(x, y, Math.cos(a) * sc * 1.05, Math.sin(a) * sc * 1.05, (i / 64) * 360, { glitter: i % 3 === 0, decay: 0.009 });
          }
          break;
        case "double": {
          const h2 = (hue + 160) % 360;
          for (let i = 0; i < 50; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * 0.5 * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue);
          }
          for (let i = 0; i < 60; i++) {
            const a = Math.random() * 6.28,
              s = (0.8 + Math.random() * 0.35) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, h2, { glitter: Math.random() < 0.5 });
          }
          break;
        }
        case "willow":
          for (let i = 0, n = Math.round(80 * (0.5 + 0.5 * q)); i < n; i++) {
            const a = Math.random() * 6.28,
              s = (0.3 + Math.random() * 0.75) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, 42, { decay: 0.0045, grav: 0.03, glitter: true, trail: true, size: 1.8 });
          }
          break;
        case "emoji":
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * 6.28,
              s = (0.35 + Math.random() * 0.65) * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, 0, { emoji: U.pick(ctx.EMOJI_BITS), size: 18 + Math.random() * 16, decay: 0.008, grav: 0.03, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2 });
          }
          for (let i = 0; i < 30; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * sc;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue, { glitter: true });
          }
          break;
        case "crossette":
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.28;
            P(x, y, Math.cos(a) * sc * 0.7, Math.sin(a) * sc * 0.7, hue, { split: true, decay: 0.02, size: 3 });
          }
          break;
        default: // peony
          for (let i = 0, n = Math.round(90 * (0.5 + 0.5 * q)); i < n; i++) {
            const a = Math.random() * 6.28,
              s = Math.random() * sc * 1.1;
            P(x, y, Math.cos(a) * s, Math.sin(a) * s, hue + U.rand(40), { glitter: Math.random() < 0.3, crackle: Math.random() < 0.1 });
          }
      }
      glowTown();
      // 터지는 순간 번쩍
      parts.push({ flash: true, x, y, life: 1, decay: 0.08, r: sc * 9, hue });
      boom(type === "willow" || type === "double");
      if (type === "willow" || Math.random() < 0.3) crackle();
    }
    /* 그림 불꽃: 그림을 26칸으로 잘게 나눠 그 색 그대로 점을 퍼뜨림 */
    const picCv = document.createElement("canvas");
    function picBurst(x, y, em) {
      const G = q > 0.7 ? 26 : 20;
      picCv.width = picCv.height = G;
      const g = picCv.getContext("2d", { willReadFrequently: true });
      g.clearRect(0, 0, G, G);
      let px = null;
      try {
        const im = KP.eImage(em);
        if (im && im.complete && im.naturalWidth) {
          g.drawImage(im, 0, 0, G, G);
          px = g.getImageData(0, 0, G, G).data;
        }
      } catch (e) {}
      if (!px) return explode(x, y, "double"); // 그림을 못 읽으면 큰 겹불꽃으로
      const half = Math.min(W * 0.4, H * 0.36), // 다 퍼졌을 때 반지름
        k = 0.0141; // 매 장면 0.986배씩 느려짐 → 멈출 때까지 가는 거리 = 속도 / k
      for (let j = 0; j < G; j++)
        for (let i = 0; i < G; i++) {
          const o = (j * G + i) * 4;
          if (px[o + 3] < 140) continue;
          const dx = ((i + 0.5) / G) * 2 - 1,
            dy = ((j + 0.5) / G) * 2 - 1;
          parts.push({ x, y, vx: dx * half * k * 1.35, vy: dy * half * k * 1.35, hue: 0, rgb: "rgb(" + px[o] + "," + px[o + 1] + "," + px[o + 2] + ")", life: 1.35, decay: 0.0062 + Math.random() * 0.002, size: ((half * 2) / G) * 0.6, grav: 0.002 });
        }
      glowTown(1);
      parts.push({ flash: true, x, y, life: 1, decay: 0.05, r: half, hue: 0 });
      boom(true);
      crackle();
    }
    function launch(x, ty, type) {
      rockets.push({ x, y: H + 10, ty: Math.max(60, Math.min(ty, H - 80)), vy: -(H / 85 + Math.random() * 2), hue: U.rand(360), type, wob: Math.random() * 6 });
      whistle();
    }
    ctx.launch = launch;
    async function finale() {
      const said = KP.voice.say(U.pick(["우와아! 최고다!", "멋지다아!", "불꽃 대잔치!"]));
      for (let i = 0; i < 7; i++) ctx.after(i * 260, () => launch(60 + Math.random() * (W - 120), 60 + Math.random() * H * 0.45, "random"));
      ctx.after(400, () => A.jingle());
      const [em, name] = PICS[n % PICS.length];
      await Promise.all([ctx.wait(2900), said, KP.loadE([em])]);
      if (!ctx._active) return;
      // 커다란 그림 불꽃
      ctx.onPic = () => {
        nameEl.textContent = name + "!";
        U.replay(nameEl, "show");
        KP.voice.say("짠! " + name + "!");
      };
      launch(W / 2, H * 0.46, "pic:" + em);
      await ctx.wait(4600);
      if (!ctx._active) return;
      // 다음 배경으로
      n++;
      KP.store.set("firework:n", n);
      board.classList.add("turn");
      A.sfx("sparkle");
      await ctx.wait(350);
      if (!ctx._active) return;
      paintSky(Math.round(cv.width / W) || 1);
      setPals();
      board.classList.remove("turn");
      KP.loadE([PICS[n % PICS.length][0]]);
      taps = 0;
      big = false;
      starBox.classList.remove("full");
      showStars();
    }

    /* ---------- 터치 ---------- */
    let lastTrail = 0;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      board.classList.add("dragHint");
      const r = cv.getBoundingClientRect();
      launch(e.clientX - r.left, e.clientY - r.top, ctx.type);
      idle = 0;
      if (big) return;
      taps++;
      showStars();
      if (taps >= 8) {
        big = true;
        starBox.classList.add("full");
        ctx.after(700, finale);
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (!e.buttons && e.pointerType === "mouse") return;
      if (e.pointerType !== "mouse" && e.pointerType !== "touch" && e.pressure === 0) return; // 펜이 떠 있을 때만 무시 (손가락은 압력 0 을 주는 기기가 있음)
      const r = cv.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      for (let i = 0; i < 3; i++) P(x, y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (performance.now() / 8) % 360, { glitter: true, decay: 0.03, size: 2 });
      const now = performance.now();
      if (now - lastTrail > 90) {
        lastTrail = now;
        A.note(A.hz("C6") * Math.pow(2, U.rand(12) / 12), { inst: "bell", dur: 0.2, vol: 0.03 });
      }
      idle = 0;
    });

    /* ---------- 그리기 ---------- */
    ctx.frame = (dt) => {
      // 기기 속도 측정 → 버벅이면 입자 수 줄이기, 여유 있으면 다시 늘리기
      ema = ema * 0.94 + dt * 1000 * 0.06;
      if (ema > 24) q = Math.max(0.35, q - 0.02);
      else if (ema < 18) q = Math.min(1, q + 0.005);
      const k = Math.min(3, dt * 60); // 60Hz 기준 걸음 (120Hz 화면에서도 같은 속도)
      const damp = Math.pow(0.986, k);

      cx.globalCompositeOperation = "source-over";
      cx.globalAlpha = 1;
      cx.fillStyle = "rgba(" + bg + "," + Math.min(0.6, 0.22 * k).toFixed(3) + ")";
      cx.fillRect(0, 0, W, H);
      // 별 (작은 네모가 원보다 훨씬 빠름)
      const t = performance.now() / 1000;
      cx.fillStyle = "#fff";
      for (const st of stars) {
        cx.globalAlpha = 0.35 + Math.sin(t * 2 + st.t) * 0.3;
        cx.fillRect(st.x, st.y, st.r * 1.6, st.r * 1.6);
      }
      cx.globalAlpha = 1;
      if (skyH && sky.width && sky.height) cx.drawImage(sky, 0, H - skyH, W, skyH);

      cx.globalCompositeOperation = "lighter";
      // 불꽃 빛에 풍경이 환해졌다가 서서히 어두워짐
      // (빛 더하기로 넓은 띠를 한 번 더 그리는 일이라 느린 기기에 무거움 → 0.5초쯤 만에 꺼지게, 흐릿해지면 그만 그림)
      if (lit > 0.07) {
        if (skyH) {
          cx.globalAlpha = lit * 0.75;
          cx.drawImage(sky, 0, H - skyH, W, skyH);
          cx.globalAlpha = 1;
        }
        lit *= Math.pow(0.935, k);
      }
      rockets = rockets.filter((r) => {
        r.y += r.vy * k;
        r.wob += 0.3 * k;
        const x = r.x + Math.sin(r.wob) * 1.5;
        P(x, r.y + 6, (Math.random() - 0.5) * 0.6, 1 + Math.random(), 40, { decay: 0.05, size: 1.8, grav: 0.01, extra: true });
        cx.fillStyle = col(r.hue, 85);
        cx.fillRect(x - 3, r.y - 3, 6, 6);
        if (r.y <= r.ty) {
          if (String(r.type).startsWith("pic:")) {
            picBurst(x, r.ty, r.type.slice(4));
            ctx.onPic && ctx.onPic();
          } else explode(x, r.ty, r.type, r.hue);
          return false;
        }
        return true;
      });
      const cap = Math.round(500 + 800 * q);
      if (parts.length > cap) parts.splice(0, parts.length - cap);
      const next = [];
      for (const p of parts) {
        if (p.flash) {
          p.life -= p.decay * k;
          if (p.life > 0) {
            cx.globalAlpha = p.life * 0.55;
            cx.drawImage(glow, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
            next.push(p);
          }
          continue;
        }
        p.vx *= damp;
        p.vy = p.vy * damp + p.grav * k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.life -= p.decay * k;
        if (p.life <= 0) continue;
        if (p.split && p.life < 0.55) {
          p.split = false;
          for (let i = 0; i < 6; i++) {
            const a = Math.random() * 6.28;
            P(p.x, p.y, Math.cos(a) * 2.2, Math.sin(a) * 2.2, (p.hue + 40) % 360, { decay: 0.02, glitter: true });
          }
          if (Math.random() < 0.5) A.noise({ dur: 0.04, vol: 0.05, hp: 3000 });
          continue;
        }
        if (p.crackle && p.life < 0.4) {
          p.crackle = false;
          for (let i = 0; i < 5; i++) {
            const a = Math.random() * 6.28;
            P(p.x, p.y, Math.cos(a) * 1.4, Math.sin(a) * 1.4, p.hue, { decay: 0.035, size: 1.4, extra: true });
          }
        }
        if (p.trail && Math.random() < 0.25) P(p.x, p.y, 0, 0.3, p.hue, { decay: 0.04, size: 1.1, grav: 0.01, extra: true });
        if (p.rgb) {
          // 그림 불꽃은 제 색 그대로 (빛 더하기로 그리면 겹쳐서 하얗게 됨)
          cx.globalCompositeOperation = "source-over";
          cx.globalAlpha = Math.min(1, p.life * 1.8);
          cx.fillStyle = p.rgb;
          cx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          cx.globalCompositeOperation = "lighter";
        } else if (p.emoji) {
          cx.globalCompositeOperation = "source-over";
          cx.globalAlpha = Math.min(1, p.life * 1.6);
          p.rot += p.vr * k;
          KP.drawE(cx, p.emoji, p.x, p.y, p.size, p.rot);
          cx.globalCompositeOperation = "lighter";
        } else {
          const al = p.glitter ? (Math.random() < 0.5 ? p.life : p.life * 0.15) : p.life;
          cx.globalAlpha = al > 0 ? al : 0;
          cx.fillStyle = col(p.hue, 58 + p.life * 25);
          const z = p.size * (0.7 + p.life * 0.5);
          cx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
        }
        next.push(p);
      }
      parts = next;
      cx.globalAlpha = 1;
      // 가만히 있으면 자동 불꽃
      idle += dt;
      if (idle > 3.2) {
        idle = Math.random();
        launch(60 + Math.random() * (W - 120), 60 + Math.random() * H * 0.45, "random");
      }
    };
  },
  start(ctx) {
    ctx.board.classList.remove("dragHint");
    ctx.resetState();
    requestAnimationFrame(() => {
      ctx.fit();
      ctx.loop((dt) => ctx.frame(dt));
    });
    ctx.after(500, () => KP.voice.say("하늘을 콕 눌러 보세요! 아래에서 불꽃 모양도 고를 수 있어요."));
  },
});

;

/* ==== js/games/play/fish.js ==== */
/* 물고기 잡기 — 점토 바닷속. 콕 누르면 뜰채로 쏙! 양동이로 풍덩~
   - 친구마다 헤엄 버릇이 다름: 물고기 휙~ 쉬고, 열대어 지그재그, 복어 부풀기, 거북이 느릿, 돌고래 펄쩍,
     문어·오징어 쭉 솟았다 스르르, 꽃게 옆걸음 뒤 만세
   - 누르기는 바다 전체가 받아 '손가락에서 가장 가까운 친구'를 고름(겹쳐도, 살짝 빗나가도 잡힘)
   - 10마리마다 축하 / 단계: 마릿수·속도
   - 3단계: '부르는 친구만 잡기' — 왼쪽 위 팻말의 친구(예: 🐢 거북이)만 양동이에(5마리마다 다른 친구로 바뀜).
     다른 친구를 누르면 뽀글 하고 도망 + 가벼운 틀림 + "복어! 거북이를 찾아요!" (자연 음성 조각)
   - 그림 assets/fish: bg-l·bg-p(배경 가로·세로), net·bucket·squid·weed·coral·shell. 나머지 친구는 assets/clay */
"use strict";
KP.game({
  id: "fish",
  icon: "🐟",
  art: "clay",
  name: "물고기 잡기",
  cat: "play",
  levels: 3,
  score: "🐟",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const ART = "assets/fish/";
    const img = (n, c) => '<img class="' + (c || "e") + '" src="' + ART + n + '.webp" alt="" draggable="false">';
    KP.css("fish", `
      .fs-sea{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:#3fc4e4 url(assets/fish/bg-l.webp) 50% 100%/cover no-repeat}
      .fs-sea.tall{background-image:url(assets/fish/bg-p.webp);background-size:100% 100%}
      .fs-sea img{pointer-events:none;-webkit-user-drag:none}
      /* 10마리마다 바다 시간이 바뀜: 한낮 → 노을 → 밤, 멀리 지나가는 큰 손님도 바뀜 */
      .fs-tint{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.4s}
      .fs-tint.k1{background:linear-gradient(rgba(255,126,84,.86),rgba(255,122,140,.7) 55%,rgba(255,170,120,.12))}
      .fs-tint.k2{background:linear-gradient(rgba(16,20,92,.8),rgba(24,34,120,.62) 60%,rgba(20,26,90,.42))}
      .fs-sea.s1 .fs-tint.k1,.fs-sea.s2 .fs-tint.k2{opacity:1}
      .fs-sea.s2 .fs-ray{visibility:hidden}
      .fs-guest{position:absolute;left:100%;top:16%;width:var(--gs);height:var(--gs);pointer-events:none;opacity:.42;animation:fs-guest 24s linear 3s infinite backwards}
      .fs-sea.s2 .fs-guest{opacity:.34} /* 밤바다에서는 진해 보여 잡을 친구(돌고래)와 헷갈림 → 더 멀리 있는 듯 흐리게 */
      .fs-guest .e{width:100%;height:100%;display:block}
      .fs-guest .baby{position:absolute;left:86%;top:46%;width:46%;height:46%}
      @keyframes fs-guest{0%{transform:translate(0,0)}35%{transform:translate(calc(var(--gx)*.5),9%)}70%,100%{transform:translate(var(--gx),0)}}
      .fs-guest.hi div{animation:fs-hi .9s cubic-bezier(.3,1.4,.5,1)}
      @keyframes fs-hi{0%,100%{transform:none}25%{transform:scale(1.12,.86)}55%{transform:translateY(-9%) scale(.94,1.1) rotate(7deg)}}
      .fs-ray{position:absolute;top:-8%;width:13%;height:84%;background:linear-gradient(180deg,rgba(255,250,215,.42),rgba(255,250,215,0));-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%,transparent);mask-image:linear-gradient(90deg,transparent,#000 45%,transparent);transform-origin:top;transform:rotate(-24deg);pointer-events:none;animation:fs-ray 5s ease-in-out infinite alternate}
      @keyframes fs-ray{from{opacity:.25}to{opacity:.95}}
      .fs-weed{position:absolute;height:var(--h);aspect-ratio:1;margin-left:calc(var(--h)/-2);transform-origin:50% 97%;pointer-events:none;animation:fs-weed 3.4s ease-in-out infinite alternate}
      @keyframes fs-weed{from{transform:rotate(-4deg) skewX(-3deg)}to{transform:rotate(4deg) skewX(3deg)}}
      .fs-deco{position:absolute;height:var(--h);aspect-ratio:1;margin-left:calc(var(--h)/-2);pointer-events:none}
      .fs-deco::before{content:"";position:absolute;left:8%;right:0;bottom:var(--sb,-3%);height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(110,70,20,.42),rgba(110,70,20,0))}
      .fs-weed img,.fs-deco img{position:relative;width:100%;height:100%;display:block}
      .fs-bub{position:absolute;bottom:-40px;width:var(--s);height:var(--s);border-radius:50%;pointer-events:none;
        background:radial-gradient(circle at 32% 28%,#fff 0 11%,rgba(255,255,255,.12) 24%,rgba(255,255,255,.1) 56%,rgba(255,255,255,.62) 92%,rgba(255,255,255,0) 100%);
        animation:fs-bub var(--t) linear infinite;animation-delay:var(--dl)}
      @keyframes fs-bub{0%{transform:translate(0,0)}25%{transform:translate(9px,-25vh)}50%{transform:translate(-7px,-50vh)}75%{transform:translate(7px,-75vh)}100%{transform:translate(0,-110vh)}}
      .fs-c{position:absolute;left:0;top:0;width:var(--s);height:var(--s);line-height:1;z-index:2;cursor:pointer;will-change:translate}
      .fs-c.hintGlow{position:absolute;border-radius:50%}
      .fs-i,.fs-m{width:100%;height:100%}
      .fs-i .e{width:100%;height:100%;display:block}
      .fs-c.swim .fs-m{animation:fs-swim .5s ease-in-out infinite alternate;transform-origin:30% 50%}
      @keyframes fs-swim{from{transform:rotate(-4deg) scaleX(1)}to{transform:rotate(4deg) scaleX(.95)}}
      .fs-c.puff .fs-m{animation:fs-puff 1.5s cubic-bezier(.3,1.5,.5,1)}
      @keyframes fs-puff{0%,100%{transform:scale(1)}18%{transform:scale(.9)}40%,70%{transform:scale(1.32)}55%{transform:scale(1.27)}}
      .fs-c.crab.go .fs-m{animation:fs-crab .22s ease-in-out infinite alternate}
      @keyframes fs-crab{from{transform:rotate(-6deg)}to{transform:rotate(6deg) translateY(-5%)}}
      .fs-c.crab.cheer .fs-m{animation:fs-cheer .32s ease-in-out infinite alternate;transform-origin:50% 90%}
      @keyframes fs-cheer{from{transform:scale(1.06,.93)}to{transform:scale(.95,1.1) translateY(-5%)}}
      .fs-c.crab::before{content:"";position:absolute;left:10%;right:6%;bottom:4%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(110,70,20,.45),rgba(110,70,20,0))}
      .fs-c.held{z-index:6}
      .fs-c.held::before{opacity:0}
      .fs-c.held .fs-m{animation:fs-held .16s ease-in-out infinite alternate!important;transform-origin:50% 50%}
      @keyframes fs-held{from{transform:rotate(-9deg) scale(1.02,.88)}to{transform:rotate(9deg) scale(.92,1.04)}}
      .fs-net{position:absolute;width:var(--n);height:var(--n);pointer-events:none;z-index:7;transform-origin:92% 92%;animation:fs-net .4s cubic-bezier(.25,1.3,.5,1) both}
      .fs-net img{width:100%;height:100%;display:block}
      @keyframes fs-net{0%{transform:translate(26%,22%) rotate(38deg);opacity:0}30%{opacity:1}60%{transform:rotate(-7deg)}100%{transform:none}}
      .fs-net.out{animation:fs-netout .3s ease-in forwards}
      @keyframes fs-netout{to{transform:translate(30%,30%) rotate(30deg);opacity:0}}
      .fs-bucket{position:absolute;right:max(10px,2%);bottom:clamp(8px,2.4%,20px);width:var(--bk);height:var(--bk);z-index:5;pointer-events:none}
      .fs-bucket::before{content:"";position:absolute;left:4%;right:-8%;bottom:-5%;height:17%;border-radius:50%;background:radial-gradient(closest-side,rgba(90,55,15,.5),rgba(90,55,15,0))}
      .fs-bucket>img{position:absolute;inset:0;width:100%;height:100%}
      .fs-water{position:absolute;left:12%;width:76%;top:9.5%;height:19%;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,#c9f3ff,#58bde0 70%)}
      /* 양동이 앞벽: 같은 그림에서 앞 테두리 아래만 → 잡힌 친구가 물속에서 고개만 내밂 */
      .fs-front{clip-path:polygon(3% 17%,8% 21.5%,16% 25%,27% 27.5%,39% 28.8%,50% 29.2%,61% 28.8%,73% 27.5%,84% 25%,92% 21.5%,97% 17%,100% 17%,100% 100%,0 100%,0 17%)}
      .fs-peek{position:absolute;left:10%;right:10%;top:-20%;height:46%}
      .fs-peek .pk{position:absolute;width:62%;aspect-ratio:1;animation:fs-pk 1.1s ease-in-out infinite alternate}
      .fs-peek .pk:nth-child(1){left:0;top:0}.fs-peek .pk:nth-child(2){left:42%;top:2%;animation-delay:-.7s}.fs-peek .pk:nth-child(3){left:20%;top:12%;animation-delay:-.35s}
      .fs-peek .pk .e{width:100%;height:100%;display:block}
      @keyframes fs-pk{from{transform:translateY(6%) rotate(-7deg)}to{transform:translateY(-8%) rotate(7deg)}}
      .fs-peek .pk.gag{animation:fs-gag 1.1s cubic-bezier(.3,1.3,.5,1);z-index:2}
      @keyframes fs-gag{0%,100%{transform:none}25%,75%{transform:translateY(-72%) scale(1.18)}45%{transform:translateY(-76%) scale(1.3,1.02)}58%{transform:translateY(-70%) scale(1.08,1.22)}}
      .fs-bucket.plop{animation:fs-plop .45s cubic-bezier(.3,1.4,.5,1)}
      @keyframes fs-plop{0%{transform:none}30%{transform:translateY(3%) scale(1.09,.9)}65%{transform:scale(.97,1.05)}}
      .fs-cnt{position:absolute;left:50%;top:65%;transform:translate(-50%,-50%);z-index:3;min-width:1.75em;height:1.35em;padding:0 .3em;border-radius:.7em;background:#fff7e3;box-shadow:0 3px 0 rgba(50,90,120,.4);
        display:flex;align-items:center;justify-content:center;font-size:clamp(24px,calc(var(--bk)*.23),42px);line-height:1;color:#1f5f9c}
      .fs-want{position:absolute;left:12px;top:12px;z-index:7;display:flex;align-items:center;gap:8px;background:#fff7e3;border-radius:24px;padding:5px 18px 5px 10px;
        box-shadow:0 5px 0 #d9c39a,0 9px 12px rgba(10,60,90,.25);font-size:clamp(22px,3vw,32px);color:var(--ink);pointer-events:none}
      .fs-want[hidden]{display:none}
      .fs-want .e{width:clamp(48px,6.4vw,72px);height:clamp(48px,6.4vw,72px)}
      .fs-want.pop{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .fs-c.flee .fs-m{animation:fs-flee .5s ease-out}
      @keyframes fs-flee{30%{transform:scale(.85) rotate(-12deg)}60%{transform:scale(1.05) rotate(10deg)}}
      .fs-splash{position:absolute;width:var(--p,12px);height:var(--p,12px);margin:calc(var(--p,12px)/-2);border-radius:50%;z-index:8;pointer-events:none;
        background:radial-gradient(circle at 34% 28%,#fff 0 20%,#c4f0ff 45%,#7fd0ee);animation:fs-splash var(--t,.55s) cubic-bezier(.2,.6,.5,1) forwards}
      @keyframes fs-splash{0%{transform:scale(.5)}60%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .fs-splash.arc{animation:fs-arcx var(--t) linear forwards}
      .fs-splash.arc::after{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;animation:fs-arcy var(--t) cubic-bezier(.3,-.9,.7,1) forwards}
      .fs-splash.arc{background:none}.fs-splash.arc::after{background:radial-gradient(circle at 34% 28%,#fff 0 20%,#c4f0ff 45%,#7fd0ee)}
      @keyframes fs-arcx{to{transform:translateX(var(--dx))}}
      @keyframes fs-arcy{to{transform:translateY(var(--dy))}}
      .fs-ring{position:absolute;width:var(--p);height:var(--p);margin:calc(var(--p)/-2);border-radius:50%;border:4px solid rgba(255,255,255,.85);z-index:4;pointer-events:none;animation:fs-ring .45s ease-out forwards}
      @keyframes fs-ring{from{transform:scale(.3)}to{transform:scale(1.15);opacity:0}}
      @media (prefers-reduced-motion:reduce){.fs-ray,.fs-weed,.fs-bub{animation:none}.fs-bub,.fs-guest{display:none}}
    `);
    const sea = U.el("div", "fs-sea");
    sea.dataset.tap = "1";
    let html = '<div class="fs-ray" style="left:14%"></div><div class="fs-ray" style="left:33%;width:8%;animation-delay:-2.4s"></div>';
    html += '<div class="fs-tint k1"></div><div class="fs-tint k2"></div><div class="fs-guest"><div></div></div>';
    for (let i = 0; i < 9; i++)
      html += '<div class="fs-bub" style="left:' + U.rand(96) + "%;--s:" + (10 + U.rand(18)) + "px;--t:" + (7 + U.rand(7)) + "s;--dl:-" + U.rand(12) + 's"></div>';
    // 꾸밈: 가운데 모래밭에만 (양옆 산호는 배경에 있음)
    html += '<div class="fs-weed w1">' + img("weed") + '</div><div class="fs-weed w2">' + img("weed") + '</div><div class="fs-deco d1">' + img("coral2") + '</div><div class="fs-deco d2">' + img("shell") + '</div><div class="fs-deco d3">' + img("coral") + "</div>";
    sea.innerHTML = html;
    const bucket = U.el("div", "fs-bucket", img("bucket", "b") + '<div class="fs-water"></div><div class="fs-peek"></div>' + img("bucket", "fs-front") + '<div class="fs-cnt">0</div>');
    sea.appendChild(bucket);
    const want = U.el("div", "fs-want");
    want.hidden = true;
    sea.appendChild(want);
    ctx.wantEl = want;
    ctx.body.appendChild(sea);
    ctx.sea = sea;
    ctx.bucket = bucket;

    // [이모지, 이름, 종류, 그림이 보는 방향(-1 왼쪽, 1 오른쪽, 0 정면), 버릇, 크기]
    ctx.KINDS = [
      ["🐟", "물고기", "swim", -1, "dash", 1], ["🐠", "열대어", "swim", -1, "zig", 1], ["🐡", "복어", "swim", -1, "puff", 1], ["🐟", "물고기", "swim", -1, "dash", 1], ["🐠", "열대어", "swim", -1, "zig", 1],
      ["🐢", "거북이", "swim", -1, "slow", 1.28], ["🐬", "돌고래", "swim", -1, "leap", 1.36], ["🐙", "문어", "octo", 0, "jet", 1.1], ["🦀", "꽃게", "crab", 0, "side", 1.1], ["🦑", "오징어", "octo", 0, "jet", 1.18],
    ];
    const pic = (e) => (e === "🦑" ? img("squid") : KP.E(e)); // 오징어는 이 놀이 전용 점토 그림
    /** 바다 시간·큰 손님 차리기 (n: 축하 횟수) */
    const guest = sea.querySelector(".fs-guest");
    ctx.mood = (n) => {
      n %= 3;
      sea.classList.toggle("s1", n === 1);
      sea.classList.toggle("s2", n === 2);
      guest.firstChild.innerHTML = n === 2 ? KP.E("🐳") + KP.E("🐳", "e baby") : KP.E(n ? "🦈" : "🐳"); // 밤에는 엄마 고래와 아기 고래
      guest.style.animation = "none"; // 새 손님은 오른쪽 밖에서부터
      void guest.offsetWidth;
      guest.style.animation = "";
    };
    // 처음 나올 때 멈칫하지 않게 미리 풀어 두기
    ctx.warm = [];
    [ART + "net.webp", ART + "bucket.webp", ART + "squid.webp"].concat([...new Set(ctx.KINDS.map((k) => k[0]))].filter((e) => e !== "🦑").map((e) => KP.esrc(e))).forEach((src) => {
      const im = new Image();
      im.src = src;
      if (im.decode) im.decode().catch(() => {});
      ctx.warm.push(im);
    });

    /** 화면 크기에 맞추기: 배경 고르기, 모래 높이, 꾸밈 자리 */
    ctx.size = () => {
      const W = sea.clientWidth,
        H = sea.clientHeight;
      if (!W || !H) return;
      const tall = H > W;
      sea.classList.toggle("tall", tall);
      ctx.sand = 0.17 * (tall ? H : Math.max(H, (W * 688) / 1024)); // 모래 높이(배경 그림의 83% 아래)
      const m = Math.min(W, H);
      sea.style.setProperty("--bk", Math.round(U.clamp(m * 0.3, 104, 190)) + "px");
      const gs = Math.round(U.clamp(m * 0.62, 190, 380));
      sea.style.setProperty("--gs", gs + "px");
      sea.style.setProperty("--gx", -(W + gs + 20) + "px");
      const put = (c, x, b, h) => {
        const e = sea.querySelector("." + c);
        e.style.cssText = "left:" + x + "%;bottom:" + Math.round(b * ctx.sand) + "px;--h:" + Math.round(h) + "px" + (c === "d2" ? ";--sb:16%" : "");
      };
      put("w1", tall ? 50 : 33, 0.72, U.clamp(H * 0.27, 80, 190));
      put("w2", tall ? 61 : 67, 0.8, U.clamp(H * 0.21, 64, 150));
      put("d1", tall ? 40 : 40.5, 0.62, U.clamp(H * 0.15, 48, 104));
      put("d2", tall ? 30 : 54, tall ? 0.1 : 0.2, U.clamp(m * 0.13, 44, 84));
      put("d3", tall ? 12 : 60.5, tall ? 0.05 : 0.5, U.clamp(H * (tall ? 0.1 : 0.17), 52, 116));
      // 화면을 돌렸을 때: 밖으로 나간 친구를 안으로
      (ctx.fish || []).forEach((f) => {
        if (f.dead) return;
        f.x = U.clamp(f.x, -f.s, W);
        if (f.kind === "crab") f.y = ctx.crabY(f.s);
        else {
          f.y = U.clamp(f.y, 20, Math.max(20, ctx.floor(f.s)));
          if (f.y0 != null) f.y0 = f.yT = f.y;
        }
        ctx.place(f);
      });
    };
    ctx.floor = (s) => sea.clientHeight - Math.min(ctx.sand * 0.75, 90) - s; // 헤엄치는 친구가 내려오는 가장 낮은 자리
    ctx.crabY = (s) => sea.clientHeight - Math.max(ctx.sand * 0.42, 14) - s;
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));

    // 바다 전체가 누름을 받아 손가락에서 가장 가까운 친구를 고름 (겹쳐도 · 살짝 빗나가도)
    ctx.fast(sea, (e) => {
      const r = sea.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      // 누르는 범위(친구 크기 대비): 1·2단계는 넉넉히, 3단계는 몸통만 — 그림이 커진 만큼 골라 잡기가 예전보다 쉬워지지 않게
      const HIT = [0.66, 0.6, 0.5][ctx.level - 1];
      let best = null,
        bd = 1;
      for (const f of ctx.fish || []) {
        if (f.dead) continue;
        const d = Math.hypot(x - f.x - f.s / 2, y - f.y - f.s / 2) / Math.max(f.s * HIT, 50);
        if (d > 1) continue;
        const q = d - (ctx.target && f.name === ctx.target[1] ? 0.45 : 0); // 부르는 친구와 겹쳐 있으면 부르는 친구부터
        if (q < bd) (bd = q), (best = f);
      }
      if (best) return ctx.catchIt(best);
      // 멀리 지나가는 큰 손님: 콕 누르면 꿀렁 + 물방울 푸우 (잡히지는 않음)
      const g = guest.getBoundingClientRect(),
        gx = e.clientX - g.left,
        gy = e.clientY - g.top;
      if (gx > 0 && gy > g.height * 0.1 && gx < g.width && gy < g.height * 0.9) {
        if (guest.classList.contains("hi")) return;
        guest.classList.add("hi");
        ctx.after(900, () => guest.classList.remove("hi"));
        A.tone(150, { to: 330, dur: 0.5, vol: 0.16, type: "sine" });
        A.sfx("bubble");
        ctx.drops(g.left - r.left + g.width * 0.4, g.top - r.top + g.height * 0.2, 9, g.width * 0.42, 1);
        return;
      }
      // 빈 물: 물방울만 뽀글
      if (performance.now() - (ctx.lastPop || 0) < 120) return;
      ctx.lastPop = performance.now();
      A.tone(420, { to: 900, dur: 0.09, vol: 0.06, type: "sine" });
      ctx.drops(x, y, 4, 34, 0);
    });
    /** 물방울 튀기기: n개를 r px 만큼 (up 1: 위쪽 반원으로) */
    ctx.drops = (x, y, n, r, up) => {
      for (let i = 0; i < n; i++) {
        const d = U.el("div", "fs-splash");
        const a = up ? Math.PI + ((i + 0.5) / n) * Math.PI : (i / n) * Math.PI * 2 + 0.4;
        const q = r * U.randf(0.75, 1.2);
        d.style.cssText = "left:" + x + "px;top:" + y + "px;--p:" + Math.round(U.randf(8, 18)) + "px;--dx:" + Math.round(Math.cos(a) * q) + "px;--dy:" + Math.round(Math.sin(a) * q * (up ? 1.4 : 1)) + "px";
        sea.appendChild(d);
        ctx.after(570, () => d.remove());
      }
    };

    ctx.spawn = (fromInside, slot) => {
      const W = sea.clientWidth,
        H = sea.clientHeight;
      const lv = ctx.level;
      let k = U.pick(ctx.KINDS);
      // 3단계: 부르는 친구가 절반쯤 나오게 (화면에 하나도 없으면 꼭)
      const tg = ctx.target;
      if (tg && (Math.random() < 0.5 || !ctx.fish.some((f) => !f.dead && f.name === tg[1]))) k = tg;
      if (k[2] === "crab" && ctx.fish.some((f) => f.kind === "crab")) k = ctx.KINDS[0]; // 꽃게는 한 마리씩
      const base = U.clamp(Math.min(W, H) * [0.27, 0.24, 0.2][lv - 1], 84, 158); // 최소 84 → 0.94배여도 79px. 3단계는 일곱이 한꺼번에 나와 0.23 이면 서로 많이 겹침
      const s = Math.round(base * k[5] * U.randf(0.94, 1.06));
      const el = U.el("div", "fs-c " + k[2], '<div class="fs-i"><div class="fs-m">' + pic(k[0]) + "</div></div>");
      el.style.setProperty("--s", s + "px");
      el.dataset.tap = "1";
      const dir = Math.random() < 0.5 ? 1 : -1;
      const sp = [55, 80, 125][lv - 1] * U.randf(0.8, 1.2) * (W / 1000 + 0.5);
      // 3단계: 위아래로 더 크게 출렁이며 헤엄 (누르기 조금 더 어렵게)
      const amp = lv === 3 ? U.randf(22, 42) : U.randf(10, 30);
      const f = { el, s, kind: k[2], face: k[3], name: k[1], habit: k[4], pic: pic(k[0]), dir, sp, ph: Math.random() * 6.28, amp, tilt: 0, dead: false, t: 0, boost: 0 };
      const top = ctx.target ? 60 : 24,
        bottom = Math.max(top, ctx.floor(s));
      if (f.kind === "crab") {
        f.y = ctx.crabY(s);
        f.x = fromInside ? U.randf(0, W - s) : dir > 0 ? -s : W;
        f.sp *= 0.6;
      } else if (f.kind === "octo") {
        f.x = U.randf(s * 0.3, W - 1.3 * s);
        f.y = fromInside ? U.randf(top, bottom) : H;
        f.vx = dir * f.sp * 0.4;
        f.vy = -f.sp * 0.5;
      } else {
        f.x = fromInside ? U.randf(0, W - s) : dir > 0 ? -s : W;
        f.y0 = U.randf(top, Math.max(top, bottom - amp));
        f.yT = f.y0;
        f.y = f.y0;
      }
      // 처음 셋은 화면을 셋으로 나눠 하나씩 (한쪽에 몰려 가운데가 비지 않게)
      if (slot != null) f.x = U.clamp((W * (slot + U.randf(0.25, 0.75))) / 3 - s / 2, 4, W - s - 4);
      sea.insertBefore(el, bucket);
      f.in = el.firstChild;
      f.sq = 1;
      ctx.fish.push(f);
      ctx.place(f);
    };

    ctx.place = (f) => {
      f.el.style.translate = f.x.toFixed(1) + "px " + f.y.toFixed(1) + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
      const goingRight = (f.vx != null ? f.vx : f.dir) > 0;
      const flip = f.face !== 0 && (goingRight ? f.face < 0 : f.face > 0) ? -1 : 1;
      // 뒤집힌 친구는 기울기도 거울처럼. 문어·오징어는 솟을 때 길쭉, 가라앉을 때 넓적
      f.in.style.transform = "rotate(" + f.tilt.toFixed(1) + "deg) scale(" + (flip * (2 - f.sq)).toFixed(3) + "," + f.sq.toFixed(3) + ")";
    };

    ctx.catchIt = (f) => {
      if (f.dead) return;
      // 3단계: 부르는 친구가 아니면 뽀글 하고 쌩 도망 (가벼운 틀림, 1번은 봐줌)
      if (ctx.target && f.name !== ctx.target[1]) {
        if (f.fled) return;
        f.fled = true;
        f.boost = 2.6;
        U.replay(f.el, "flee");
        ctx.after(520, () => f.el.classList.remove("flee"));
        ctx.drops(f.x + f.s / 2, f.y + f.s / 2, 5, f.s * 0.6, 0);
        A.sfx("bubble");
        ctx.miss(null, f.name + "! " + U.josa(ctx.target[1], "을/를") + " 찾아요!", { soft: true });
        return;
      }
      // 3단계: 헤엄치는 친구는 가끔(한 번만) 쌩~ 하고 살짝 도망 → 한 번 더 콕 (벌 없음, 다음 콕은 꼭 잡힘)
      // 2단계도 아주 가끔 (2단계 0.15 / 3단계 0.4)
      const dodge = [0, 0.15, 0.4][ctx.level - 1];
      if (f.kind === "swim" && !f.dodged && Math.random() < dodge) {
        f.dodged = true;
        f.boost = 2.4; // 잠깐 빨라짐 (점점 원래 속도로)
        const top = 30,
          bottom = Math.max(top, ctx.floor(f.s) - f.amp);
        f.yT = U.clamp(f.y0 + (Math.random() < 0.5 ? -1 : 1) * U.randf(0.5, 0.9) * f.s, top, bottom);
        U.replay(f.el, "flee");
        ctx.after(520, () => f.el.classList.remove("flee"));
        A.sfx("bubble");
        A.tone(500, { to: 1300, dur: 0.18, vol: 0.1, type: "triangle" });
        // 물방울 퐁퐁
        ctx.drops(f.x + f.s / 2, f.y + f.s / 2, 5, f.s * 0.55, 0);
        if (!ctx.dodgeTalk || performance.now() - ctx.dodgeTalk > 4000) {
          ctx.dodgeTalk = performance.now();
          KP.voice.say(U.pick(["어? 한 번 더!", "한 번 더!"]));
        }
        return;
      }
      f.dead = true;
      // 뜰채: 그림에서 둥근 테 가운데가 (36%, 36%), 테 지름이 70% → 친구를 테 안에 담음
      const n = Math.round((f.s * 1.22) / 0.7),
        net = U.el("div", "fs-net", img("net"));
      const mx = f.x + f.s / 2,
        my = f.y + f.s / 2;
      net.style.cssText = "--n:" + n + "px;left:" + Math.round(mx - n * 0.36) + "px;top:" + Math.round(my - n * 0.36) + "px";
      f.el.classList.remove("puff", "flee", "go", "cheer", "hintGlow");
      f.el.classList.add("held");
      ctx.sea.appendChild(net);
      const ring = U.el("div", "fs-ring");
      ring.style.cssText = "left:" + mx + "px;top:" + my + "px;--p:" + Math.round(f.s * 1.5) + "px";
      ctx.sea.appendChild(ring);
      ctx.after(460, () => ring.remove());
      ctx.drops(mx, my, 7, f.s * 0.85, 0);
      A.sfx("water");
      A.tone(300, { to: 900, dur: 0.15, vol: 0.12 });
      if (ctx.count % 2 === 0) KP.voice.say(U.josa(f.name, "을/를") + " 잡았다!");
      else KP.voice.say(U.pick(["잡았다!", "뜰채로 쏙!", f.name + "!"]));
      ctx.after(380, () => {
        const sr = ctx.sea.getBoundingClientRect(),
          br = ctx.bucket.getBoundingClientRect();
        const bx = br.left - sr.left + br.width / 2,
          by = br.top - sr.top + br.height * 0.16;
        const dx = bx - mx,
          dy = by - my,
          up = Math.max(-my + f.s * 0.3, Math.min(dy, 0) - f.s * 0.9); // 화면 위로 넘치지 않는 만큼만 솟기
        net.classList.add("out");
        ctx.after(320, () => net.remove());
        A.sfx("whoosh");
        const spin = dx > 0 ? 1 : -1;
        const an = f.el.animate(
          [
            { transform: "translate(0,0) scale(1) rotate(0deg)", easing: "cubic-bezier(.2,.6,.5,1)" },
            { transform: "translate(" + dx * 0.55 + "px," + up + "px) scale(.92) rotate(" + spin * 190 + "deg)", easing: "cubic-bezier(.5,0,.8,.5)" },
            { transform: "translate(" + dx + "px," + dy + "px) scale(.45) rotate(" + spin * 360 + "deg)" },
          ],
          { duration: 680, fill: "forwards" }
        );
        an.onfinish = () => {
          if (ctx.fish.indexOf(f) < 0) return; // 날아가는 사이 나갔다 다시 온 판 → 새 판에 세지 않음
          f.gone = true;
          f.el.remove();
          ctx.inBucket(f, bx, by);
        };
      });
    };

    ctx.inBucket = (f, x, y) => {
      if (!ctx._active) return;
      A.noise({ dur: 0.3, vol: 0.14, bp: 1200, bpTo: 400, q: 1 });
      A.note("C6", { inst: "bell", dur: 0.3, vol: 0.1, when: 0.05 });
      ctx.drops(x, y, 9, 62, 1);
      ctx.count++;
      ctx.score.add();
      U.$(".fs-cnt", ctx.bucket).textContent = ctx.count;
      U.replay(ctx.bucket, "plop");
      const peek = U.$(".fs-peek", ctx.bucket);
      ctx.peekList.push(f.pic);
      peek.innerHTML = ctx.peekList
        .slice(-3)
        .map((h) => '<div class="pk">' + h + "</div>")
        .join("");
      if (ctx.count === 1 || ctx.count % 4 === 0) ctx.after(260, () => ctx.gag());
      // 3단계: 5마리마다 부르는 친구 바꾸기 (10마리 축하 때는 축하 뒤에)
      if (ctx.target && ctx.count % 5 === 0 && ctx.count % 10 !== 0) ctx.pickTarget();
      if (ctx.count % 10 === 0) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        // 1·2단계: 누르면 잡히는 진행형(틀림 없음) → 열쇠 별 없음. 3단계는 '골라 잡기' 판이라 별 대상(가벼운 틀림 2번부터 별 없음)
        if (!ctx.target) ctx.noStar();
        ctx.after(1, () => ctx.pickTarget()); // 축하 뒤 다른 친구로
        ctx.win({ big, msg: big ? "{부름} 낚시왕!" : ctx.count + "마리 잡았다!", say: big ? "" : ctx.count <= 100 ? KP.u.numSino(ctx.count) + "! 잡았다!" : "잡았다!" }).then((ok) => ok && (ctx.mood(ctx.ms), ctx.setHint()));
      }
    };

    /** 웃긴 순간: 방금 잡힌 친구가 양동이에서 쑥 올라와 물을 푸우~ (놀이는 멈추지 않음) */
    ctx.gag = () => {
      const pk = ctx.bucket.querySelector(".pk:last-child");
      if (!pk || KP.celebrating) return;
      pk.classList.add("gag");
      A.tone(260, { to: 620, dur: 0.22, vol: 0.12, type: "triangle" });
      const bw = ctx.bucket.clientWidth,
        x = ctx.bucket.offsetLeft + bw * 0.42,
        y = ctx.bucket.offsetTop - bw * 0.16;
      for (let i = 0; i < 9; i++)
        ctx.after(330 + i * 45, () => {
          if (i === 0) A.noise({ dur: 0.45, vol: 0.12, bp: 2200, bpTo: 900, q: 1 });
          const d = U.el("div", "fs-splash arc");
          d.style.cssText = "left:" + x + "px;top:" + y + "px;--p:" + Math.round(U.randf(9, 17)) + "px;--t:.7s;--dx:" + Math.round(-bw * U.randf(0.9, 1.35)) + "px;--dy:" + Math.round(bw * 0.95) + "px";
          ctx.sea.appendChild(d);
          ctx.after(690, () => d.remove());
        });
      ctx.after(1120, () => pk.classList.remove("gag"));
    };

    /** 3단계 부르는 친구 정하기 (1·2단계는 없음) — 바로 앞과 다른 친구, 같은 그림 두 번 든 것(물고기·열대어)은 한 번만 */
    ctx.pickTarget = (q) => {
      if (!ctx._active) return;
      if (ctx.level < 3) {
        ctx.target = null;
        ctx.wantEl.hidden = true;
        return;
      }
      const kinds = ctx.KINDS.filter((k, i) => ctx.KINDS.findIndex((q) => q[1] === k[1]) === i && (!ctx.target || k[1] !== ctx.target[1]));
      const t = (ctx.target = U.pick(kinds));
      ctx.wantEl.innerHTML = pic(t[0]) + "<span>" + t[1] + "</span>";
      ctx.wantEl.hidden = false;
      U.replay(ctx.wantEl, "pop");
      if (!KP.celebrating) ctx.setHint();
      if (!KP.celebrating) ctx.say(t[0] + " " + U.josa(t[1], "을/를") + " 찾아요!", true, { queue: !!q }); // q: 시작 안내 뒤 첫 번째 — 안내를 자르지 않게 줄 세움
      else ctx.after(2600, () => ctx._active && ctx.target === t && ctx.say(t[0] + " " + U.josa(t[1], "을/를") + " 찾아요!"));
    };
    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    // 3단계는 부르는 친구(정답)를 가리킴 → 가리킨 판은 열쇠 별 없음(answer)
    ctx.setHint = () =>
      ctx.hint(
        () => {
          const W = ctx.sea.clientWidth;
          const f = ctx.fish.find((f) => !f.dead && f.x > 20 && f.x < W - f.s - 20 && (!ctx.target || f.name === ctx.target[1]));
          return f && f.el;
        },
        ctx.target ? U.josa(ctx.target[1], "을/를") + " 찾아요!" : "헤엄치는 친구를 콕 눌러요!",
        ctx.target ? { answer: true } : undefined
      );

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = ctx.sea.clientWidth;
      const lv = ctx.level;
      const want = [4, 6, 7][lv - 1];
      const alive = ctx.fish.filter((f) => !f.dead);
      ctx.spawnT -= dt;
      if (alive.length < want && ctx.spawnT <= 0) {
        ctx.spawn(false);
        ctx.spawnT = 0.6;
      }
      for (const f of alive) {
        f.t += dt;
        const top = ctx.target ? 60 : 16,
          low = Math.max(top, ctx.floor(f.s));
        if (f.kind === "crab") {
          // 옆걸음 → 멈춰서 집게 만세 → 다시 (가끔 반대로)
          f.rest = (f.rest == null ? U.randf(1.5, 3) : f.rest) - dt;
          if (f.rest < 0) {
            f.stop = !f.stop;
            f.rest = f.stop ? 0.9 : U.randf(1.4, 3);
            if (!f.stop && Math.random() < 0.35) f.dir *= -1;
          }
          if (f.shown !== !!f.stop) {
            f.shown = !!f.stop;
            f.el.classList.toggle("cheer", f.shown);
            f.el.classList.toggle("go", !f.shown);
          }
          if (!f.stop) f.x += f.dir * f.sp * 1.3 * dt;
          if (f.x < -f.s * 1.2 || f.x > W + f.s * 0.2) f.gone = true;
        } else if (f.kind === "octo") {
          // 쭉! 솟고 스르르 가라앉기
          const c = (f.t * 0.62 + f.ph) % 1,
            jet = c < 0.32 ? Math.sin((c / 0.32) * Math.PI) : 0;
          f.sq += ((jet > 0.05 ? 1 + jet * 0.16 : 0.95) - f.sq) * Math.min(1, dt * 12);
          f.x += f.vx * (0.5 + jet * 2.4) * dt;
          f.lift = f.lift == null ? -1 : f.lift; // -1 올라가는 중, 1 내려가는 중
          f.y += (f.lift < 0 ? -jet * f.sp * 2.3 + f.sp * 0.12 : f.sp * 0.42 - jet * f.sp * 0.8) * dt;
          if (f.y < top) f.lift = 1;
          if (f.y > low && f.t > 3) f.lift = -1;
          if (f.x < 0) f.vx = Math.abs(f.vx);
          if (f.x > W - f.s) f.vx = -Math.abs(f.vx);
          f.tilt += ((f.vx > 0 ? 1 : -1) * (6 + jet * 12) - f.tilt) * Math.min(1, dt * 5);
          if (f.t > 14) {
            f.sp += dt * 160; // 다 놀았으면 위로 쭉 (예전엔 제자리에서 뿅 사라졌음)
            f.y -= f.sp * dt;
            if (f.y < -f.s * 1.2) f.gone = true;
          }
        } else {
          let k = 1,
            w = 1.6,
            a = f.amp,
            lean = 0.5;
          if (f.habit === "dash") k = 0.5 + 1.7 * Math.pow(Math.max(0, Math.sin(t * 1.9 + f.ph)), 2); // 휙~ 쉬고 휙~
          else if (f.habit === "zig") (w = 2.7), (a = f.amp * 1.15), (lean = 0.8);
          else if (f.habit === "slow") (k = 0.62 + 0.25 * Math.sin(t * 2.2 + f.ph)), (w = 0.9);
          else if (f.habit === "leap") (k = 1.25), (w = 2.1), (a = f.amp * 1.9), (lean = 0.75);
          else if (f.habit === "puff") {
            f.rest = (f.rest == null ? U.randf(0.8, 3) : f.rest) - dt;
            k = f.rest < -0.1 ? 0.15 : 0.8;
            if (f.rest < 0 && !f.big) (f.big = true), f.el.classList.add("puff");
            if (f.rest < -1.5) (f.rest = U.randf(2.2, 4)), (f.big = false), f.el.classList.remove("puff");
          }
          f.k = (f.k == null ? k : f.k) + (k - (f.k == null ? k : f.k)) * Math.min(1, dt * 6);
          const v = f.dir * f.sp * (f.k + f.boost);
          f.x += v * dt;
          f.boost *= Math.pow(0.15, dt);
          f.y0 += (f.yT - f.y0) * Math.min(1, dt * 7);
          const y = U.clamp(f.y0 + Math.sin(t * w + f.ph) * a, 6, low + 12),
            slope = (Math.atan2(Math.cos(t * w + f.ph) * a * w, Math.max(60, Math.abs(v))) * 180) / Math.PI;
          f.y = y;
          f.tilt = U.clamp(slope * lean, -26, 26) * f.dir; // 가는 쪽으로 고개 들고 숙이기
          if ((f.dir > 0 && f.x > W + 10) || (f.dir < 0 && f.x < -f.s - 10)) f.gone = true;
        }
        if (f.gone) {
          f.dead = true;
          f.el.remove();
          continue;
        }
        ctx.place(f);
      }
      ctx.fish = ctx.fish.filter((f) => !f.gone);
    };
  },
  start(ctx) {
    ctx.sea.querySelectorAll(".fs-c,.fs-splash,.fs-net,.fs-ring").forEach((e) => e.remove());
    ctx.fish = [];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.peekList = [];
    ctx.mood(0);
    ctx.spawnT = 0.5;
    KP.u.$(".fs-cnt", ctx.bucket).textContent = "0";
    KP.u.$(".fs-peek", ctx.bucket).innerHTML = "";
    ctx.target = null;
    ctx.wantEl.hidden = true;
    ctx.say("헤엄치는 친구를 콕! 뜰채로 잡아서 양동이에 쏙! 🪣");
    if (ctx.level === 3) ctx.after(2600, () => ctx.pickTarget(true));
    requestAnimationFrame(() => {
      ctx.size();
      for (let i = 0; i < 3; i++) ctx.spawn(true, i);
      ctx.loop((dt, now) => {
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt, now);
      });
    });
    ctx.setHint();
  },
});

;

/* ==== js/games/play/fruit.js ==== */
/* 과일 받기 — 점토 과수원: 나뭇가지에서 과일이 대롱대롱 흔들리다 툭! 바구니를 끌어서 받아요
   - 바구니를 손가락으로 좌우로 끌기 (화면 아무 데나 눌러도 그 자리로 이동)
   - 바구니는 앞뒤 두 겹(assets/fruit/basket, basket-front) — 받은 과일이 그 사이에 소복이 쌓임
   - 10개가 차면 과일 더미에서 동물 친구가 과일을 머리에 이고 쏙! (이 놀이만의 웃긴 순간)
   - 배경·나뭇가지·잎은 화면 크기가 바뀔 때만 한 장으로 합쳐 놀이판 배경으로 깔아 둠 — 큰 그림이 겹치면 저가 태블릿의 과일 비가 느려짐
   - 놓쳐도 벌 없음 (풀밭에 톡 떨어져 옆에 앉은 친구에게 데굴데굴 → 친구가 머리에 콩 이고 있음) / 10개마다 축하
   - 다섯 번째마다 1.6배 큰 과일(점수는 똑같이 1), 옆 친구는 받을 때마다 박수
   - 10개마다 '이번 판'이 바뀜(ctx.SETS): 보통 → 친구 주문(배고픈 친구가 먹고 싶은 과일을 골라 받기) → 과일 비(와르르)
     주문이 아닌 과일을 받아도 틀림 아님(그대로 +1), 주문 과일이면 친구에게 날아가 냠냠 (예전엔 받기만 되풀이라 지루했음)
   1단계: 천천히 1개씩 / 2단계: 2개 / 3단계: 3개·빠르게 + 가끔 🐛 애벌레가 떨어짐 → '피하기'(받으면 애벌레가 폴짝 나가고 가벼운 틀림, 피하면 👍) */
"use strict";
KP.game({
  id: "fruit",
  icon: "🧺",
  name: "과일 받기",
  cat: "play",
  levels: 3,
  score: "🍎",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("fruit", `
      .fr-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:#a9bd84 url(assets/fruit/bg.webp) 50% 60%/cover no-repeat}
      @media (orientation:portrait){.fr-field{background-position:97% 60%}}
      .fr-f{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:3;will-change:transform}
      .fr-sh{position:absolute;left:0;bottom:16px;width:var(--s);height:calc(var(--s)*.24);border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.4),rgba(60,35,15,.22) 55%,transparent);pointer-events:none;z-index:1;opacity:0;transition:opacity .9s ease-in}
      .fr-sh.on{opacity:1}
      .fr-f .e{width:100%;height:100%;display:block}
      .fr-f.hang .e{animation:fr-hang .25s ease-in-out infinite alternate;transform-origin:50% 0}
      @keyframes fr-hang{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
      .fr-basket{position:absolute;left:0;bottom:8px;width:var(--bw);height:calc(var(--bw)*.722);z-index:4;cursor:grab;will-change:transform}
      .fr-basket::before{content:"";position:absolute;left:3%;right:-7%;bottom:-6%;height:24%;border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.45),rgba(60,35,15,.25) 60%,transparent)}
      .fr-in{position:absolute;inset:0;transform-origin:50% 100%}
      .fr-basket.hintGlow{position:absolute;border-radius:30px}
      .fr-in>img{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
      .fr-pile{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none}
      .fr-pile .e{position:absolute;width:var(--ps);height:var(--ps);animation:fr-in .55s ease-in}
      .fr-pile .e.big{width:calc(var(--ps)*1.4);height:calc(var(--ps)*1.4)}
      @keyframes fr-in{0%{transform:translateY(-70px) scale(1.2)}30%{transform:scale(1.18,.78)}58%{transform:translateY(-34px) rotate(14deg)}82%{transform:scale(1.08,.9)}}
      .fr-pop{position:absolute;left:12%;width:76%;bottom:51%;aspect-ratio:340/300;pointer-events:none;animation:fr-pop .55s cubic-bezier(.2,1.7,.4,1) backwards}
      .fr-pop img{position:absolute;left:0;bottom:0;width:100%}
      .fr-pop .e{width:40%;left:31%;bottom:70%;animation:fr-wob .32s ease-in-out infinite alternate;transform-origin:50% 100%}
      @keyframes fr-pop{from{transform:translateY(75%) scale(1.05,.8)}}
      @keyframes fr-wob{from{transform:rotate(-13deg)}to{transform:rotate(13deg)}}
      .fr-bump{animation:fr-bump .42s}
      .fr-bump2{animation:fr-bump2 .42s}
      .fr-huge .fr-bump,.fr-huge .fr-bump2{animation-duration:.6s;--bx:1.24;--by:.74}
      @keyframes fr-bump{22%{transform:scale(var(--bx,1.12),var(--by,.87))}55%{transform:translateY(-10px) scale(.94,1.08)}80%{transform:scale(1.04,.96)}}
      @keyframes fr-bump2{22%{transform:scale(var(--bx,1.12),var(--by,.87))}55%{transform:translateY(-10px) scale(.94,1.08)}80%{transform:scale(1.04,.96)}}
      .fr-f.bug .e{animation:fr-wig .3s ease-in-out infinite alternate}
      @keyframes fr-wig{from{transform:rotate(-14deg) scaleX(.92)}to{transform:rotate(14deg) scaleX(1.06)}}
      .fr-out{position:absolute;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6;animation:fr-out .9s ease-out forwards}
      .fr-out .e{width:100%;height:100%;display:block}
      @keyframes fr-out{40%{transform:translate(calc(var(--dx)*.5),-90px) rotate(-30deg)}100%{transform:translate(var(--dx),40px) rotate(-60deg);opacity:0}}
      /* 배고픈 친구 + 먹고 싶은 과일 말풍선 */
      .fr-pal{position:absolute;left:2%;bottom:max(15%,34px);z-index:1;display:none;pointer-events:none;width:var(--fs);height:var(--fs)}
      .fr-pal.on{display:block;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .fr-pal.r{left:auto;right:2%}
      .fr-pal.r .want{left:auto;right:84%;border-radius:50% 50% 14% 50%}
      .fr-pal.no .want{display:none}
      /* 놓친 과일을 머리에 콩 */
      .fr-hat{position:absolute;left:50%;top:-14%;width:42%;height:42%;margin-left:-21%;transform-origin:50% 100%;animation:fr-hat .5s cubic-bezier(.3,1.5,.5,1),fr-wob .4s ease-in-out .5s infinite alternate}
      .fr-hat .e{width:100%;height:100%;display:block}
      .fr-hat.off{transition:opacity .25s;opacity:0}
      @keyframes fr-hat{0%{transform:translate(var(--hx),130%) rotate(calc(var(--hr)*1deg))}50%{transform:translate(calc(var(--hx)*.4),-60%) rotate(0)}}
      .fr-pal .want{position:absolute;left:84%;bottom:62%;width:calc(var(--fs)*.56);height:calc(var(--fs)*.56);padding:calc(var(--fs)*.07);box-sizing:border-box;background:linear-gradient(#fffaf0,#fbeccd);border-radius:50% 50% 50% 14%;box-shadow:0 5px 0 #d9b98a}
      .fr-pal .want .e{width:100%;height:100%;display:block}
      .fr-fly{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6}
      .fr-fly .e{width:100%;height:100%;display:block}
      .fr-plus{position:absolute;font-size:clamp(40px,6vw,72px);line-height:1;color:#c8401f;white-space:nowrap;pointer-events:none;z-index:6;padding:.1em .34em .16em;border-radius:.5em;background:linear-gradient(#fffaf0,#fbeccd);box-shadow:0 5px 0 #d9b98a;animation:fr-plus .85s ease-out forwards}
      .fr-plus.t{font-size:clamp(26px,3.4vw,40px);animation-name:fr-plusT}
      @keyframes fr-plus{0%{transform:translateX(-50%) scale(.4)}22%{transform:translate(-50%,-20px) scale(1.15)}36%,62%{transform:translate(-50%,-26px)}100%{transform:translate(-50%,-70px);opacity:0}}
      @keyframes fr-plusT{0%{transform:scale(.4)}22%{transform:translateY(-14px) scale(1.1)}36%,62%{transform:translateY(-16px)}100%{transform:translateY(-60px);opacity:0}}
    `);
    const field = U.el("div", "fr-field");
    field.dataset.tap = "1";
    const IMG = (n) => '<img alt="" draggable="false" src="assets/fruit/' + n + '.webp">';
    const basket = U.el("div", "fr-basket", '<div class="fr-in">' + IMG("basket") + '<div class="fr-pile"></div>' + IMG("basket-front") + "</div>");
    field.appendChild(basket);
    const pal = U.el("div", "fr-pal", '<div class="who"></div><div class="want"></div>');
    field.appendChild(pal);
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.basket = basket;
    ctx.pile = U.$(".fr-pile", basket);
    ctx.FRUITS = [["🍎", "사과"], ["🍐", "배"], ["🍊", "귤"], ["🍋", "레몬"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍇", "포도"], ["🍓", "딸기"], ["🍌", "바나나"], ["🥝", "키위"]];
    /* 끊김 줄이기(2026-12-24, 재기: tools/out/round3/playa-perf.js):
       - 과일 그림은 처음 한 번만 만들어 두고 베껴 씀(떨어질 때마다 그림을 새로 읽지 않게)
       - 과일·바구니는 transform 으로만 움직이고, 화면 크기는 바뀔 때만 잼(매 프레임 자리 계산을 다시 하지 않게) */
    const PICS = {};
    ctx.FRUITS.concat([["🐛"]]).forEach(([em]) => (PICS[em] = U.el("div", "", KP.E(em)).firstChild));
    const pic = (em) => PICS[em].cloneNode(true);
    let bumpN = 0;
    const bump = () => {
      // 이름만 다른 같은 움직임을 번갈아 → 크기를 다시 재지 않고도 처음부터 다시 재생
      const b = basket.firstElementChild;
      b.classList.remove("fr-bump", "fr-bump2");
      b.classList.add(bumpN++ % 2 ? "fr-bump2" : "fr-bump");
    };

    /* ---------- 나뭇가지 (한 장에 그려 둠) ---------- */
    const BG = new Image(),
      BR = new Image(),
      LF = new Image();
    // 가지 그림(621x334)에서 나무 부분의 아래쪽 선 — 과일이 매달릴 높이
    const UNDER = [[0, 240], [84, 222], [168, 204], [252, 216], [336, 198], [420, 172], [504, 184], [621, 194]];
    ctx.branches = [];
    const drawTree = () => {
      const W = ctx.W,
        H = ctx.H;
      if (!W || !H || !BG.naturalWidth || !BR.naturalWidth || !LF.naturalWidth) return;
      // 말풍선이 두 줄이 되어 높이만 조금 바뀐 때는 다시 그리지 않음(살짝 늘여 보임)
      const T = ctx.treeAt;
      if (T && T[0] === W && Math.abs(T[1] - H) < H * 0.05) return;
      ctx.treeAt = [W, H];
      const D = Math.min(1.5, window.devicePixelRatio || 1),
        TH = Math.round(H * 0.3);
      const tree = document.createElement("canvas"),
        tg = tree.getContext("2d", { alpha: false });
      tree.width = Math.round(W * D);
      tree.height = Math.round(H * D);
      tg.scale(D, D);
      const z = Math.max(W / BG.naturalWidth, H / BG.naturalHeight),
        bw = BG.naturalWidth * z,
        bh = BG.naturalHeight * z;
      // 세로 화면은 가운데를 자르면 빈 풀밭만 남음 → 시냇물·다리·꽃밭이 있는 오른쪽을 보여 줌
      tg.drawImage(BG, (W - bw) * (H > W ? 0.97 : 0.5), (H - bh) * 0.6, bw, bh);
      // 뒤쪽 잎 무더기는 따로 그려 그늘을 입힌 뒤 얹음
      const back = document.createElement("canvas");
      back.width = tree.width;
      back.height = Math.round(TH * D);
      let g = back.getContext("2d");
      g.scale(D, D);
      // 위쪽 가장자리의 잎 무더기 (자리·각도는 늘 같게)
      const ls = U.clamp(Math.min(W, H) * 0.17, 56, 120),
        n = Math.ceil(W / (ls * 0.5));
      for (let i = 0; i <= n; i++) {
        g.save();
        g.translate((i / n) * W, ls * (i % 3 === 1 ? 0.2 : 0.02));
        g.rotate(((i * 67) % 90) / 57 + 1.6);
        g.drawImage(LF, -ls / 2, -ls / 2, ls, ls);
        g.restore();
      }
      // 뒤쪽 잎은 살짝 그늘지게
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(38,62,16,.34)";
      g.fillRect(0, 0, W, TH);
      g = tg;
      g.drawImage(back, 0, 0, W, back.height / D);
      // 양쪽에서 뻗은 가지. 너무 굵어지면(가로로 납작한 폰) 여러 개를 이어 붙임
      const most = Math.min(H * 1.1, W * 0.86);
      const cnt = Math.max(1, Math.ceil((W * 0.56) / most)),
        w = H > W ? most : (W * 0.56) / (1 + (cnt - 1) * 0.8),
        h = (w * 334) / 621;
      ctx.branches = [];
      for (let i = cnt - 1; i >= 0; i--)
        for (const side of [1, -1]) {
          const x = i * w * 0.8,
            y = H * (H > W ? 0.13 : 0.19) - h * 0.62 + (side < 0 ? H * 0.035 : 0) - (i % 2) * h * 0.06;
          g.save();
          if (side < 0) {
            g.translate(W, 0);
            g.scale(-1, 1);
          }
          g.drawImage(BR, x, y, w, h);
          g.restore();
          ctx.branches.push({ x, y, k: w / 621, side });
        }
      const put = (u) => {
        const im = new Image(); // 다 읽은 뒤에 바꿔 깜빡임이 없게
        im.onload = () => {
          field.style.background = "#a9bd84 url(" + u + ") 0 0/100% 100% no-repeat";
          if (ctx.treeUrl) URL.revokeObjectURL(ctx.treeUrl);
          ctx.treeUrl = u;
        };
        im.src = u;
      };
      tree.toBlob((b) => put(b ? URL.createObjectURL(b) : tree.toDataURL("image/jpeg", 0.9)), "image/jpeg", 0.92);
    };
    BG.onload = BR.onload = LF.onload = drawTree;
    BG.src = "assets/fruit/bg.webp";
    BR.src = "assets/fruit/branch.webp";
    LF.src = "assets/fruit/leaf.webp";
    /** 가로 자리 cx 에서 과일이 매달릴 높이 (가지 아래선) */
    ctx.hangY = (cx) => {
      let best = null;
      for (const b of ctx.branches) {
        const u = ((b.side > 0 ? cx : ctx.W - cx) - b.x) / b.k;
        if (u < 0 || u > 621) continue;
        const j = Math.max(1, UNDER.findIndex((p) => p[0] >= u)),
          p = UNDER[j - 1],
          q = UNDER[j];
        const y = b.y + (p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0])) * b.k;
        if (best == null || y > best) best = y;
      }
      return best == null ? ctx.H * 0.12 : best;
    };

    /* ---------- 바구니 끌기 ---------- */
    let down = false;
    const toX = (e) => {
      const r = field.getBoundingClientRect();
      ctx.tx = U.clamp(e.clientX - r.left, ctx.bw / 2, r.width - ctx.bw / 2);
    };
    ctx.fast(field, (e) => {
      down = true;
      try {
        field.setPointerCapture(e.pointerId);
      } catch (_) {}
      toX(e);
      A.sfx("pick");
    });
    field.addEventListener("pointermove", (e) => {
      if (down || (e.pointerType === "mouse" && e.buttons)) toX(e);
    });
    const up = () => (down = false);
    field.addEventListener("pointerup", up);
    field.addEventListener("pointercancel", up);

    ctx.size = () => {
      const W = field.clientWidth,
        H = field.clientHeight;
      ctx.W = W;
      ctx.H = H;
      ctx.bw = Math.round(U.clamp(Math.min(W * 0.4, H * 0.38), 136, 270));
      basket.style.setProperty("--bw", ctx.bw + "px");
      // 화면을 돌려 좁아졌을 때 바구니가 화면 밖에 남지 않게
      if (ctx.tx != null && W) ctx.tx = U.clamp(ctx.tx, ctx.bw / 2, W - ctx.bw / 2);
      ctx.fs = Math.round(U.clamp(Math.min(W, H) * 0.19, 66, 124));
      ctx.pile.style.setProperty("--ps", Math.round(ctx.bw * 0.34) + "px");
      pal.style.setProperty("--fs", Math.round(U.clamp(Math.min(W * 0.36, H * 0.44), 96, 300)) + "px");
      drawTree();
    };
    addEventListener("resize", () => ctx._active && ctx.size());
    // 말풍선이 두 줄이 되면 놀이판 높이만 바뀜(resize 없음) → 그때도 다시 잼
    if (window.ResizeObserver) new ResizeObserver(() => ctx._active && field.clientWidth && ctx.size()).observe(field);

    // 3단계 애벌레 안내 (새 문장 new-voice/fruit.txt — 녹음 전에는 기기 목소리)
    ctx.BUG_TXT = "애벌레는 피해요!";
    ctx.emptyBasket = () => {
      ctx.pile.innerHTML = "";
      ctx.pileN = 0;
      basket.querySelectorAll(".fr-pop").forEach((e) => e.remove());
    };
    /* ---------- 판마다 다른 놀이 ---------- */
    ctx.SETS = ["basic", "order", "rain"];
    ctx.PALS = [["rabbit", "토끼가"], ["cat", "고양이가"], ["bear", "곰이"], ["dog", "강아지가"], ["pig", "돼지가"], ["lion", "사자가"]];
    ctx.newSet = () => {
      ctx.set = ctx.SETS[ctx.ms % ctx.SETS.length];
      ctx.want = null;
      // 옆에 앉은 친구: 모든 판에 한 마리 (판마다 다른 친구·다른 쪽)
      const who = U.pick(ctx.PALS.filter((p) => p !== ctx.lastPal));
      ctx.lastPal = who;
      ctx.palEl = KP.toy.friend(who[0]);
      U.$(".who", pal).replaceChildren(ctx.palEl);
      pal.querySelectorAll(".fr-hat").forEach((e) => e.remove());
      ctx.palR = U.rand(2) === 1;
      pal.className = "fr-pal"; // 다시 나타나는 움직임이 돌게
      void pal.offsetWidth;
      pal.className = "fr-pal on" + (ctx.palR ? " r" : "") + (ctx.set === "order" ? "" : " no");
      if (ctx.set === "order") {
        ctx.want = U.pick(ctx.FRUITS.filter((f) => f !== ctx.lastWant));
        ctx.lastWant = ctx.want;
        U.$(".want", pal).innerHTML = KP.E(ctx.want[0]);
        ctx.say(who[1] + " 배고파요! " + ctx.want[0] + " " + ctx.want[1] + " 주세요!", who[1] + " 배고파요! " + ctx.want[1] + " 주세요!");
        ctx.pause = 2;
      } else if (ctx.set === "rain") ctx.say("과일이 와르르 떨어져요! 🍎🍌🍇", "과일이 와르르 떨어져요!"); // '쏟' 은 앱 글꼴에 없는 글자라 안 씀
      else if (ctx.ms) ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    };
    /* 놓친 과일이 친구에게 굴러옴 → 톡 튀어 머리에 콩 (한 번에 하나) */
    ctx.hat = (f) => {
      if (pal.querySelector(".fr-hat")) return;
      const h = U.el("div", "fr-hat");
      h.appendChild(pic(f.em));
      h.style.setProperty("--hx", (ctx.palR ? -1 : 1) * 90 + "%");
      h.style.setProperty("--hr", Math.round(f.rot % 360));
      pal.appendChild(h);
      ctx.palEl.cheer(ctx, 1100);
      A.sfx("pop");
      ctx.after(1500, () => h.classList.add("off"));
      ctx.after(1750, () => h.remove());
    };
    /* 주문한 과일을 받음: 바구니에서 친구에게 날아가 냠냠 */
    ctx.feed = (f) => {
      const fr = field.getBoundingClientRect(),
        w = pal,
        r = w.getBoundingClientRect();
      const friend = ctx.palEl;
      const o = U.el("div", "fr-fly");
      o.appendChild(pic(f.em));
      o.style.setProperty("--s", f.s + "px");
      field.appendChild(o);
      const x0 = ctx.bx - f.s / 2,
        y0 = ctx.H - ctx.bw * 0.9,
        x1 = r.left - fr.left + r.width / 2 - f.s / 2,
        y1 = r.top - fr.top + r.height * 0.5 - f.s / 2;
      if (o.animate)
        o.animate(
          [
            { transform: "translate(" + x0 + "px," + y0 + "px)" },
            { transform: "translate(" + (x0 + x1) / 2 + "px," + (Math.min(y0, y1) - 30) + "px) scale(1.1)" },
            { transform: "translate(" + x1 + "px," + y1 + "px) scale(.4)" },
          ],
          { duration: 600, easing: "ease-in-out", fill: "forwards" }
        );
      ctx.after(600, () => {
        o.remove();
        friend.cheer(ctx, 1000);
        A.sfx("sparkle");
        if (KP.pfx) KP.pfx.burst(field, x1 + f.s / 2, y1 + f.s / 2, "spark", 6, ctx);
      });
    };
    ctx.spawn = () => {
      const W = ctx.W,
        H = ctx.H;
      // 3단계: 다섯에 하나쯤 애벌레 (연달아 둘은 안 나오게)
      const bug = ctx.level === 3 && !ctx.lastBug && Math.random() < 0.22;
      ctx.lastBug = bug;
      const [em, name] = bug ? ["🐛", "애벌레"] : ctx.want && Math.random() < 0.45 ? ctx.want : U.pick(ctx.FRUITS);
      // 다섯 번째마다 큰 과일 (애벌레는 세지 않음)
      const big = !bug && ++ctx.spawnN % 5 === 0;
      const s = big ? Math.round(ctx.fs * 1.6) : ctx.fs;
      const el = U.el("div", "fr-f hang" + (bug ? " bug" : ""));
      el.appendChild(pic(em));
      if (bug) {
        ctx.bugSeen++;
        if (!ctx.bugTold) {
          ctx.bugTold = true;
          ctx.softAt = performance.now() + 1200; // 뒤따르는 과일 이름이 이 안내를 자르지 않게 (이름은 뒤에 줄 섬)
          ctx.say("🐛 " + ctx.BUG_TXT, ctx.BUG_TXT, { queue: true }); // 줄 세움: 시작 안내를 자르지 않게
        }
      }
      el.style.setProperty("--s", s + "px");
      // 다른 과일과 너무 가깝지 않은 자리
      let x = U.randf(10, W - s - 10);
      for (let k = 0; k < 8 && ctx.fruits.some((f) => Math.abs(f.x - x) < s * 1.3); k++) x = U.randf(10, W - s - 10);
      const y = Math.max(-s * 0.1, ctx.hangY(x + s / 2) + (bug ? s * 0.4 : -s * 0.08)); // 애벌레는 잎에 묻히지 않게 조금 아래
      const sh = U.el("div", "fr-sh"); // 떨어질 자리의 그림자 (한 번만 놓고 밝기만 바뀜)
      sh.style.cssText = "--s:" + s + "px;transform:translateX(" + (x + s * 0.06) + "px)";
      el.style.transform = "translate(" + x + "px," + y + "px)";
      const f = { el, sh, em, name, s, x, y, vy: 0, hang: [0.7, 0.55, 0.45][ctx.level - 1] + (bug ? 0.35 : 0), state: "hang", rot: 0, vr: 0, bug, big };
      field.insertBefore(sh, basket);
      field.insertBefore(el, basket);
      ctx.fruits.push(f);
      A.tone(700, { to: 900, dur: 0.06, vol: 0.05 });
    };

    // 바구니 안 자리 [가로 %, 바닥에서 높이 %] — 안쪽부터 앞으로, 아래부터 위로
    const SLOTS = [[33, 50], [50, 52], [17, 52], [41, 44], [58, 46], [24, 44], [49, 67], [32, 68], [40, 82], [15, 63], [60, 65], [28, 80], [52, 81], [41, 94]];
    ctx.addToPile = (em, big) => {
      const n = ctx.pile.children.length;
      if (n >= SLOTS.length) ctx.pile.firstElementChild.remove();
      const [x, y] = SLOTS[ctx.pileN++ % SLOTS.length];
      const img = pic(em);
      if (big) img.classList.add("big");
      img.style.left = x + U.randf(-2, 2) - (big ? 11 : 4) + "%";
      img.style.bottom = y + "%";
      img.style.rotate = U.rand(50) - 25 + "deg";
      ctx.pile.appendChild(img);
    };
    /* 10개가 참: 과일 더미에서 친구가 과일을 머리에 이고 쏙! */
    ctx.popFriend = (em) => {
      const k = U.pick(ctx.PALS.filter((p) => p[0] !== ctx.lastPop))[0];
      ctx.lastPop = k;
      const el = U.el("div", "fr-pop", '<img alt="" draggable="false" src="assets/blocks/f-' + k + '-peek-wow.webp">');
      const hat = pic(em);
      hat.style.cssText = "position:absolute;height:auto;aspect-ratio:1";
      el.appendChild(hat);
      ctx.pile.after(el);
      bump();
      A.sfx("boing");
      A.tone(500, { to: 1100, dur: 0.18, vol: 0.16 });
    };

    const NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6", "A6"];
    ctx.caught = (f) => {
      f.el.remove();
      f.sh.remove();
      if (f.bug) {
        // 애벌레를 받았어요: 바구니에서 폴짝 나감 — 가벼운 틀림(1번은 봐줌), 점수 그대로
        const o = U.el("div", "fr-out", KP.E("🐛"));
        o.style.cssText = "--s:" + f.s + "px;--dx:" + (ctx.bx > ctx.W / 2 ? -1 : 1) * 120 + "px;left:" + (ctx.bx - f.s / 2) + "px;top:" + (ctx.H - ctx.bw * 0.9) + "px";
        field.appendChild(o);
        ctx.after(950, () => o.remove());
        bump();
        A.sfx("boing");
        ctx.palEl.cheer(ctx, 900); // 친구도 깜짝 폴짝
        ctx.miss(null, ctx.BUG_TXT, { soft: true });
        return;
      }
      basket.classList.toggle("fr-huge", !!f.big);
      bump();
      ctx.palEl.cheer(ctx, 700); // 옆 친구가 박수
      if (f.big) {
        A.tone(180, { to: 90, dur: 0.22, vol: 0.2 });
        ctx.after(90, () => A.sfx("sparkle"));
        if (KP.pfx) KP.pfx.burst(field, ctx.bx, ctx.H - ctx.bw * 0.6, "spark", 10, ctx);
      }
      A.note(NOTES[ctx.count % 10], { inst: "marimba", dur: 0.35, vol: 0.28 });
      A.noise({ dur: 0.06, vol: 0.08, lp: 1200 });
      // 받는 순간 일이 몰리지 않게: 쌓이는 과일·점수는 바로 다음 장면들에 (눈으로는 같은 순간)
      ctx.after(20, () => ctx.addToPile(f.em, f.big));
      ctx.after(45, () => ctx.score.add());
      const p = U.el("div", "fr-plus", "+1");
      p.style.left = U.clamp(ctx.bx, 60, ctx.W - 60) + "px";
      p.style.top = ctx.H - ctx.bw * 1.15 + "px";
      field.appendChild(p);
      ctx.after(820, () => p.remove());
      const wanted = ctx.want && ctx.want[1] === f.name;
      if (wanted) ctx.feed(f);
      KP.voice.say(f.name + (wanted ? "! 냠냠!" : "!"), { queue: performance.now() - (ctx.softAt || 0) < 1600 }); // 방금 달래는 말("아이쿠!")을 했으면 그 뒤에 이어서
      ctx.count++;
      // 5개마다 바구니에서 반짝
      if (ctx.count % 5 === 0 && KP.pfx) KP.pfx.burst(field, ctx.bx, ctx.H - ctx.bw * 0.7, "spark", 8, ctx);
      if (ctx.count % 10 === 0) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        ctx.pause = 3.4;
        const got = ctx.count; // 친구를 보는 사이 더 받아도 말은 이때 수로
        ctx.after(280, () => ctx.popFriend(f.em));
        ctx.after(1350, async () => {
          // 음성은 자연 음성 조각이 있는 말로 ("십! 바구니가 꽉 찼어요!") — "받았다!" 는 조각이 없어 기기 목소리였음
          // 1·2단계: 받기만 하는 진행형(틀림 없음) → 열쇠 별 없음. 3단계는 애벌레가 2번 이상 나온 판만 별 대상(피하기를 한 판)
          if (!(ctx.level === 3 && ctx.bugSeen >= 2)) ctx.noStar();
          ctx.bugSeen = 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 과일 부자!" : got + "개! 꽉 찼어요!", say: big ? "" : got <= 100 ? KP.u.numSino(got) + "! 바구니가 꽉 찼어요!" : "바구니가 꽉 찼어요!" });
          if (ok) {
            ctx.newSet();
            ctx.setHint();
            // 바구니 비우기
            ctx.emptyBasket();
            A.sfx("slide");
          }
        });
      }
    };

    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    ctx.setHint = () => ctx.hint(() => ctx.basket, "바구니를 끌어서 과일 밑으로 가요!");

    ctx.frame = (dt) => {
      const H = ctx.H;
      const lv = ctx.level;
      // 바구니 따라가기
      ctx.bx += (ctx.tx - ctx.bx) * Math.min(1, dt * 14);
      const bt = "translate(" + (ctx.bx - ctx.bw / 2).toFixed(1) + "px,0)";
      if (bt !== ctx.bt) basket.style.transform = ctx.bt = bt;
      const bTop = H - 8 - ctx.bw * 0.56; // 바구니 입구 높이
      // 떨어뜨리기
      ctx.pause -= dt;
      ctx.spawnT -= dt;
      const active = ctx.fruits.filter((f) => f.state !== "ground").length;
      // 1단계도 기다림이 짧게: 간격 줄이고 한 번에 2개까지 (예전 1개·1.4초 → 과일 하나에 약 4초)
      if (!KP.celebrating && ctx.pause <= 0 && ctx.spawnT <= 0 && active < (ctx.set === "rain" ? [4, 5, 6] : [2, 2, 3])[lv - 1]) {
        ctx.spawn();
        ctx.spawnT = [0.9, 0.7, 0.55][lv - 1] * U.randf(0.8, 1.3) * (ctx.set === "rain" ? 0.45 : 1);
      }
      const g = H / ([3.4, 2.4, 1.8][lv - 1] ** 2) * 1.3; // 떨어지는 데 걸리는 시간에 맞춘 중력
      for (const f of ctx.fruits) {
        if (f.state === "hang") {
          f.hang -= dt;
          if (f.hang <= 0) {
            f.state = "fall";
            f.el.classList.remove("hang");
            f.sh.classList.add("on");
            A.sfx("whoosh");
          }
        } else if (f.state === "fall") {
          f.vy = Math.min(f.vy + g * dt, H * 0.9);
          f.y += f.vy * dt;
          f.rot += dt * 90;
          const cx = f.x + f.s / 2;
          if (f.y + f.s * 0.6 >= bTop && f.y + f.s * 0.3 < bTop + ctx.bw * 0.3 && Math.abs(cx - ctx.bx) < ctx.bw / 2 + f.s * 0.2) {
            f.state = "done";
            ctx.caught(f);
            continue;
          }
          if (f.y > H - 30 - f.s) {
            // 풀밭에 톡 — 벌 없음 (애벌레는 잘 피했어요 → 👍 하고 기어감)
            if (f.bug) {
              const o = U.el("div", "fr-plus t", "잘 피했어요!");
              o.style.left = U.clamp(f.x - f.s * 0.3, 8, ctx.W - 260) + "px";
              o.style.top = H - 80 - f.s + "px";
              field.appendChild(o);
              ctx.after(820, () => o.remove());
              A.note("E6", { inst: "bell", dur: 0.25, vol: 0.12 });
              f.state = "ground";
              f.crawl = f.x < ctx.W / 2 ? -1 : 1; // 가까운 쪽 풀숲으로 꼬물꼬물
              f.y = H - 30 - f.s;
              f.rot = f.t = 0;
              f.sh.remove();
              continue;
            }
            f.state = "ground";
            f.y = H - 30 - f.s;
            f.vy = -H * 0.35;
            f.sh.classList.remove("on");
            f.t = 0;
            // 친구 쪽으로 데굴데굴 (0.85초쯤이면 닿는 빠르기). 이미 하나 이고 있으면 살짝 구르다 사라짐
            f.goal = null;
            if (!ctx.hatOn) {
              ctx.hatOn = f;
              f.goal = ctx.palR ? pal.offsetLeft - f.s * 0.5 : pal.offsetLeft + pal.offsetWidth - f.s * 0.5;
              f.vx = (f.goal - f.x) / 0.85;
              f.vr = U.clamp(f.vx * 1.1, -700, 700);
            } else {
              f.vr = (Math.random() < 0.5 ? -1 : 1) * 260;
              f.vx = f.vr * 0.25;
            }
            A.note("G3", { inst: "marimba", dur: 0.2, vol: 0.2 });
            if (Math.random() < 0.35 && !KP.voice.busy()) {
              // 다른 말(과일 이름·안내·앞 달래는 말)이 나오는 중이면 달래는 말은 건너뜀 — 서로 잘랐음
              ctx.softAt = performance.now();
              KP.voice.say(U.pick(["괜찮아요!", "아이쿠!", "다음 건 받아 보자!"]));
            }
          }
        } else if (f.state === "ground") {
          f.t += dt;
          if (f.crawl) f.x += f.crawl * 110 * dt;
          else {
            f.vy += g * dt;
            f.y = Math.min(H - 30 - f.s, f.y + f.vy * dt);
            f.x += f.vx * dt;
            f.rot += f.vr * dt;
          }
          if (f.goal != null && f.t > 0.85) {
            f.state = "done";
            ctx.hat(f);
            ctx.after(1750, () => ctx.hatOn === f && (ctx.hatOn = null));
          } else if (f.t > 0.9) f.el.style.opacity = Math.max(0, 1 - (f.t - 0.9) * 2.5);
          if (f.t > 1.4) f.state = "done";
        }
        // 매달려 있는 동안은 자리가 그대로 → 쓰지 않음
        if (f.state !== "hang") f.el.style.transform = "translate(" + f.x.toFixed(1) + "px," + f.y.toFixed(1) + "px) rotate(" + (f.rot % 360).toFixed(1) + "deg)";
      }
      ctx.fruits = ctx.fruits.filter((f) => {
        if (f.state === "done") {
          f.el.remove();
          f.sh.remove();
          return false;
        }
        return true;
      });
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".fr-f,.fr-sh,.fr-plus,.fr-fly,.fr-out").forEach((e) => e.remove());
    ctx.emptyBasket();
    ctx.fruits = [];
    ctx.bugSeen = 0;
    ctx.bugTold = false;
    ctx.lastBug = false;
    ctx.hatOn = null;
    ctx.spawnN = 0;
    ctx.count = 0;
    ctx.ms = 0;
    ctx.pause = 0;
    ctx.spawnT = 1.0;
    ctx.newSet();
    ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    requestAnimationFrame(() => {
      ctx.size();
      ctx.bx = ctx.tx = ctx.field.clientWidth / 2;
      ctx.loop((dt) => {
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt);
      });
    });
    ctx.setHint();
  },
});

;

/* ==== js/games/play/handwash.js ==== */
/* 뽀득뽀득 손 씻기 — 점토 세면대 앞, 내 손(점토 손 그림)을 직접 씻어요
   - 장면 속 물건을 직접 눌러요: 꽃 수도꼭지(물 틀기·잠그기, 손잡이가 돌아감) → 물비누 펌프(꾹 → 거품 덩이) → 손 문지르기 → 헹구기 → 수건
   - 손 그림 3자세(손바닥 → 손등 → 깍지)로 바뀌며, 문지른 자리만 거품이 생김 (표면 마스크 KP.care setSkin — 손 모양 안에서만)
     3단계는 놀다 온 흙 묻은 손: 문지른 곳만 깨끗해짐. 헹굴 때는 물줄기 아래에서 비빈 자리만 거품이 흘러내림
   - 첫 화면부터 할 일이 보이게(2026-12: 4번 중 4번 30초 안에 나감 — 깨끗한 손만 나오고, 손을 만지면 "나중 일이에요"만 되풀이했음):
     모든 단계에서 손에 무언가 묻어 있음(판마다 세균 / 흙 / 딸기잼 / 물감) + 꼬물꼬물 세균. 손을 만지면 언제든 세균이 폴짝(틀림 아님), 두 번째부터는 할 일을 알려 줌
   - 문지르기 = '묻은 곳·세균 찾기'. 다 씻으면 깨끗한 손으로 하이파이브 / 간식 냠냠(판마다 번갈아)
   - 단계: 1 순서 안내(할 물건이 반짝)·손바닥과 깍지 → 2 '다음엔 뭘 할까요?' 순서 고르기(판마다 손등/깍지 번갈아)
     → 3 묻은 것이 더 많고 혼자서 + 물은 아이가 직접 잠그기 (시간 제한 없음). 위쪽 '순서 그림 줄'은 3단계에서 해낸 것만 채워짐
   - 한 판 1분 안쪽: 1·2단계는 물이 저절로 잠기고(쏴아→뚝), 헹굼·수건은 몇 군데만 문질러도 됨
   - 자세가 바뀔 때 "휙!" 소리·글자로 알려 줌(손이 왜 바뀌었는지 알게)
   - 아이가 칠한 인형 친구(정면 그림)가 시작·끝에 옆에서 작게 응원
   공용: play/_care.js(문지르기 판·표면 마스크·순서) · _shared/clay-stage.js(배경 자르기만, 3D 없음) */
"use strict";
KP.game({
  id: "handwash",
  icon: "🧼",
  name: "뽀득뽀득 손 씻기",
  cat: "play",
  levels: 3,
  hardMiss: 3, // 한 판에 순서를 다섯 번 고름
  score: "🫧",
  setup(ctx) {
    const U = KP.u;
    const IMG = (ctx.IMG = "assets/play-clay/handwash/");
    KP.care.css();
    KP.css("handwash", `
      .hw-scene{background:#cfe6cf}
      .hw-tap{position:absolute;left:0;top:0;z-index:3;pointer-events:none;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
      .hw-tap img{width:100%;height:100%;display:block}
      .hw-on .hw-tap{transform:rotate(-36deg)}
      .hw-stream{position:absolute;left:0;top:0;z-index:3;pointer-events:none;transform-origin:50% 0;transform:scaleY(0);opacity:0;transition:transform .3s ease-in,opacity .2s;
        border-radius:45% 45% 40% 40%/6% 6% 5% 5%;
        background:linear-gradient(90deg,rgba(140,200,250,.35),rgba(215,240,255,.85) 28%,rgba(255,255,255,.95) 40%,rgba(180,222,252,.7) 62%,rgba(120,185,240,.4));
        -webkit-mask-image:linear-gradient(#000 82%,transparent);mask-image:linear-gradient(#000 82%,transparent);
        clip-path:inset(0 round 45% 45% 40% 40%/6% 6% 5% 5%)}
      /* 흐르는 물결 무늬는 30px 더 긴 한 장(::after)에 그려 두고 통째로 아래로 밀기만 함 (무늬를 매번 다시 칠하면 저가 태블릿이 버벅임).
         위로 삐져나온 부분은 물줄기의 clip-path(둥근 모양 그대로)가 잘라 줌 */
      .hw-stream::after{content:"";position:absolute;left:12%;right:12%;top:-30px;bottom:0;border-radius:0 0 40% 40%/0 0 5% 5%;opacity:.9;
        background:repeating-linear-gradient(176deg,rgba(255,255,255,0) 0 14px,rgba(255,255,255,.8) 14px 17px,rgba(255,255,255,0) 17px 30px);animation:hw-flow .28s linear infinite}
      @keyframes hw-flow{to{transform:translateY(30px)}}
      .hw-on .hw-stream{transform:scaleY(1);opacity:1}
      .hw-hands{position:absolute;left:0;top:0;z-index:4;pointer-events:none;transition:transform .16s ease-in,filter .4s}
      .hw-hands img{width:100%;height:100%;display:block;filter:drop-shadow(0 8px 8px rgba(60,40,20,.25))}
      .hw-hands.flip{transform:scaleX(0)}
      .hw-hands.glow img{animation:hw-glowF 1.1s ease-in-out infinite alternate}
      .hw-obj{position:absolute;left:0;top:0;z-index:6;touch-action:manipulation;cursor:pointer}
      .hw-obj img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 6px 5px rgba(60,40,20,.28))}
      .hw-obj.glow img{animation:hw-glowF 1.1s ease-in-out infinite alternate}
      @keyframes hw-glowF{from{filter:drop-shadow(0 6px 5px rgba(60,40,20,.28))}to{filter:drop-shadow(0 0 9px rgba(255,205,40,1)) drop-shadow(0 0 3px #fff)}}
      .hw-obj.press img{animation:hw-press .32s ease-out}
      @keyframes hw-press{40%{transform:scale(1.04,.84);transform-origin:50% 100%}}
      .hw-obj.away img{opacity:.25}
      .hw-hit{position:absolute;left:0;top:0;z-index:6;border-radius:50%;touch-action:manipulation;cursor:pointer}
      /* 누를 곳 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .hw-hit::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 7px rgba(255,205,40,.75);background:rgba(255,240,170,.18)}
      .hw-hit.glow{animation:none}
      .hw-hit.glow::after{animation:hw-ring 1.1s ease-in-out infinite alternate}
      @keyframes hw-ring{to{opacity:1}}
      .hw-handsHit.glow::after{animation:none}
      .hw-scene.rubbing .hw-obj,.hw-scene.rubbing .hw-hit,.hw-scene.rubbing .hw-bgHit{pointer-events:none}
      /* 배경 그림 속 노란 비누·걸린 수건 자리(투명): 누르면 진짜 펌프·수건을 누른 것과 같게 */
      .hw-bgHit{position:absolute;left:0;top:0;z-index:5;border-radius:30%;touch-action:manipulation;cursor:pointer}
      .hw-blob{position:absolute;left:0;top:0;z-index:5;pointer-events:none;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5) 0 0 calc(var(--s)*-.5);border-radius:50%;
        background:radial-gradient(circle at 35% 35%,#fff 0 18%,rgba(255,255,255,0) 19%),radial-gradient(circle at 30% 60%,#f6faff 0 26%,rgba(255,255,255,0) 27%),
          radial-gradient(circle at 68% 58%,#eef6ff 0 28%,rgba(255,255,255,0) 29%),radial-gradient(circle at 52% 40%,#fbfdff 0 34%,rgba(255,255,255,0) 35%);
        filter:drop-shadow(0 2px 2px rgba(120,160,200,.45));transition:transform .55s cubic-bezier(.5,0,.9,.6)}
      .hw-hands.clap img{animation:hw-clap .4s ease-out}
      @keyframes hw-clap{40%{transform:translateY(-9%) scale(1.07)}}
      .hw-snack{position:absolute;left:0;top:0;z-index:7;pointer-events:none;width:var(--s);height:var(--s);margin:calc(var(--s)*-.5) 0 0 calc(var(--s)*-.5);transition:transform .45s cubic-bezier(.4,0,.4,1)}
      .hw-snack .e{width:100%;height:100%;display:block;filter:drop-shadow(0 6px 5px rgba(60,40,20,.3));transition:transform .2s;animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .hw-pal{position:absolute;left:0;top:0;z-index:6;pointer-events:none;width:var(--s);height:var(--s);transition:transform .45s cubic-bezier(.3,1.3,.5,1),opacity .3s;opacity:0}
      .hw-pal img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 6px 5px rgba(60,40,20,.3))}
      .hw-pal.on{opacity:1}
      .hw-pal.hop img{animation:hw-hop .5s ease-in-out 2}
      @keyframes hw-hop{50%{transform:translateY(-14%) scale(1.04)}}
    `);
    const scene = (ctx.scene = U.el("div", "kc-scene hw-scene"));
    ctx.body.appendChild(scene);
    const mk = (cls, html = "") => {
      const e = U.el("div", cls, html);
      scene.appendChild(e);
      return e;
    };
    ctx.taps = [mk("hw-tap", '<img alt="" src="' + IMG + 'tap-blue.png">'), mk("hw-tap", '<img alt="" src="' + IMG + 'tap-pink.png">')];
    ctx.stream = mk("hw-stream");
    ctx.hands = mk("hw-hands", '<img alt="" draggable="false">');
    ctx.handImg = ctx.hands.firstChild;
    ctx.S = KP.care.surface(ctx, scene, { frame: () => ctx.F, pass: true });
    ctx.S.radius = 0.09;
    // 벽·거울·세면대를 눌러도 반응 (문지르는 동안은 문지르기가, 수도꼭지·비누·수건·손은 스스로 반응)
    KP.toy.poke(ctx, scene, { skip: ".hw-hit,.hw-bgHit,.hw-obj,.kc-seq,.kc-ask,.kc-tb", off: () => ctx.S.on, friends: () => [ctx.pal] });
    ctx.faucet = mk("hw-hit hw-faucet");
    ctx.faucet.setAttribute("aria-label", "수도꼭지");
    ctx.pump = mk("hw-obj hw-pump", '<img alt="" draggable="false" src="' + IMG + 'pump.png">');
    ctx.pump.setAttribute("aria-label", "물비누");
    ctx.towel = mk("hw-obj hw-towelObj", '<img alt="" draggable="false" src="assets/play-clay/bath/towel.png">');
    ctx.towel.setAttribute("aria-label", "수건");
    // 배경 그림의 노란 비누·수건: "비누를 눌러요!"에 아이가 먼저 누를 만한 곳 → 펌프·수건과 같은 동작으로 받아 줌
    // (펌프·수건보다 아래 층이라 겹치면 진짜 물건이 눌림)
    ctx.bgSoap = mk("hw-bgHit");
    ctx.bgTowel = mk("hw-bgHit");
    ctx.bgSoap.addEventListener("click", () => ctx.pump.click());
    ctx.bgTowel.addEventListener("click", () => ctx.towel.click());
    ctx.handsHit = mk("hw-hit hw-handsHit");
    ctx.handsHit.setAttribute("aria-label", "손");
    ctx.pal = mk("hw-pal", '<img alt="">');
    // 물 잠그기를 기다릴 때 수도꼭지를 누르면 (순서 고르기와 따로)
    ctx.faucet.addEventListener("click", () => ctx._closeTap && ctx._closeTap());
    ctx.POSES = [
      { f: "palms", say: "손바닥을 싹싹 문질러요!", cen: [[0.27, 0.6], [0.73, 0.6]] },
      { f: "backs", say: "손등도 싹싹 문질러요!", cen: [[0.28, 0.55], [0.72, 0.55]] },
      { f: "clasp", say: "손가락 사이도 쏙쏙 문질러요!", cen: [[0.5, 0.35]] },
    ];
    // 세면대 배경 (1600×900): 수도꼭지·세면대 가운데. 꽃 손잡이는 배경에서 지우고 따로 그림(돌아가게)
    ctx.BG = {
      file: IMG + "bg.jpg", img: [1600, 900], vh: 0.2, near: 0.2, fov: 34, focus: [0.52, 0.56], focusP: [0.525, 0.62],
      zoomP: (w, h) => (w / h > 0.7 ? 1.25 : 1), // 태블릿 세로: 거울 쪽 빈 곳을 줄이고 세면대를 크게 (폰 세로는 손잡이가 잘려서 그대로)
    };
    ctx.TAPBOX = [
      [0.3586, 0.3936, 0.0833, 0.1489],
      [0.5446, 0.3936, 0.0833, 0.1489],
    ];
    ctx.F = { x: 0, y: 0, w: 1, h: 1 };
    ctx.pose = 0;
    // 세균 친구 (양치 놀이의 점토 세균)
    ctx.germ = new Image();
    ctx.germ.src = "assets/play-clay/brush/germ.png";
    // 손에 묻은 것: 판마다 다르게 (ask = 이야기, cols = 묻은 색, dots = 묻은 덩이 비율 — 나머지는 세균)
    ctx.THEMES = {
      germ: { ask: "앗, 손에 세균이 붙었어요!", cols: [], dots: 0 },
      mud: { ask: "밖에서 놀고 왔어요! 손에 흙이 묻었네.", cols: ["#8a5a2b", "#7a4e24", "#9b6a3a"], dots: 0.65 },
      jam: { ask: "딸기잼 빵을 먹었어요! 손이 끈적끈적해요!", cols: ["#d8304a", "#c4203e", "#e8506a"], core: "#a3132e", dots: 0.65 },
      paint: { ask: "물감 놀이 하고 왔어요!", cols: ["#ff5b6e", "#3aa0ff", "#ffc531", "#3fd17a", "#8a63ee"], core: true, dots: 0.75 },
    };
    ctx.token = 0;
  },
  /** 손 그림 3장 불러와 모양(표면 마스크) 만들기 — 한 번만 */
  loadHands(ctx) {
    if (ctx._handsP) return ctx._handsP;
    const load = (p, again) =>
      new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => (again === true ? rej(new Error("손 그림을 못 읽었어요: " + p.f)) : ctx.after(400, () => load(p, true).then(res, rej))); // 한 번 더
        im.src = ctx.IMG + p.f + ".png";
      });
    ctx._handsP = Promise.all(ctx.POSES.map((p) => load(p)))
      .then((ims) => {
        ctx.POSES.forEach((p, i) => {
          const im = ims[i];
          p.a = im.naturalWidth / im.naturalHeight;
          p.shape = KP.care.shapeOf(im, 300, Math.round(300 / p.a));
        });
      })
      .catch((e) => {
        ctx._handsP = null; // 다음에 다시
        throw e;
      });
    return ctx._handsP;
  },
  async start(ctx) {
    ctx.round = 0;
    ctx.turn = KP.care.turn("handwash"); // 지난번에 이어지는 차례
    ctx.order = ["germ", "mud", "jam", "paint"]; // 맨 처음은 꼬물꼬물 세균
    const tok = ++ctx.token;
    if (ctx.st) ctx.st.dispose();
    ctx.st = KP.clayStage.create(ctx.scene, ctx.BG, { flat: true });
    ctx.st.onResize = () => this.layout(ctx);
    // 응원하는 인형 친구: 아이가 칠한 인형(정면 그림) → 없으면 기본 인형
    const dolls = await KP.dollActor.painted();
    await this.loadHands(ctx);
    if (tok !== ctx.token || !ctx._active) return;
    const it = dolls.length ? KP.u.pick(dolls) : null;
    ctx.pal.firstChild.src = (it && KP.safeImg(it.thumb)) || KP.DOLL.thumbUrl(KP.u.pick(KP.DOLL.ORDER || ["bear"]));
    ctx.S.run();
    ctx.loop(() => {
      const S = ctx.S;
      ctx.scene.classList.toggle("rubbing", !!S.on);
      ctx.hands.classList.toggle("glow", ctx.handsHit.classList.contains("glow"));
    });
    this.layout(ctx);
    this.next(ctx);
  },
  stop(ctx) {
    ctx.token++;
    ctx._closeTap = null;
    ctx.water = false;
    ctx.scene.classList.remove("hw-on", "rubbing");
    if (ctx.S) {
      ctx.S.reset();
      ctx.S.dropSkin();
      ctx.S.release();
    }
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
  },
  /** 자리 잡기: 배경 그림 좌표(u,v) → 화면 px */
  layout(ctx) {
    const st = ctx.st;
    if (!st || !st.bc) return;
    const U = KP.u, W = st.w, H = st.h, v = st.bc.view, vis = st.bc.vis;
    const P = (u, vv) => st.uvToPx(u, vv);
    const put = (e, x, y, w, h) => (e.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px`);
    // 꽃 손잡이
    ctx.TAPBOX.forEach((b, i) => {
      const p = P(b[0], b[1]);
      put(ctx.taps[i], p.x, p.y, b[2] * v.fw, b[3] * v.fh);
    });
    // 수도꼭지 누르는 곳: 두 손잡이 + 꼭지 전체
    const a = P(0.352, 0.3), b = P(0.635, 0.56);
    const fx0 = Math.max(2, a.x), fx1 = Math.min(W - 2, b.x);
    put(ctx.faucet, fx0, a.y, fx1 - fx0, b.y - a.y);
    // 손: 물줄기 아래, 손목은 화면 아래로 (내 손처럼)
    const spout = P(0.521, 0.494);
    const pose = ctx.POSES[ctx.pose];
    // 세로 화면(폰): 배경 양옆이 잘려 펌프·수건 놓을 데가 없음 → 손을 조금 줄이고 펌프·수건은 손 양옆 아래(세면대 앞 가장자리)
    const tall = W / H < 0.8;
    const bottom = H * 1.04;
    const maxW = tall ? W * 0.64 : W * 0.92;
    let top = spout.y + H * (H < 450 ? 0.04 : 0.1), h = bottom - top, w = h * pose.a; // 납작한 폰 가로: 손을 조금 더 크게
    if (w > maxW) {
      w = maxW;
      h = w / pose.a;
      top = bottom - h;
    }
    const x = U.clamp(spout.x - w / 2, W * 0.04, W * 0.96 - w);
    ctx.F = { x, y: top, w, h };
    put(ctx.hands, x, top, w, h);
    put(ctx.handsHit, x + w * 0.06, top, w * 0.88, Math.min(h, H - top));
    // 물줄기: 꼭지에서 손 위(손가락 쪽)까지
    const sw = Math.max(14, v.fw * 0.032);
    put(ctx.stream, spout.x - sw / 2, spout.y - 3, sw, Math.max(24, top + h * 0.34 - spout.y));
    // 물비누 펌프(왼쪽)·수건(오른쪽): 세면대 가장자리 위, 좁은 화면이면 보이는 곳 안쪽으로
    if (tall) {
      const side = Math.max(80, W * 0.2); // 폰 세로에서도 펌프·수건이 64px 넘게
      const ph = Math.max(96, side * 1.45), pw = ph * (172 / 256);
      put(ctx.pump, Math.max(4, x - pw * 0.72), H * 0.79 - ph, pw, ph);
      const tw = Math.max(80, side * 1.15), th = tw * (199 / 256);
      put(ctx.towel, Math.min(W - tw - 4, x + w - tw * 0.2), H * 0.8 - th, tw, th);
    } else {
      const ph = Math.max(108, v.fh * 0.19), pw = ph * (172 / 256); // 폰 가로에서도 펌프 폭 72px 이상
      const pu = Math.max(0.285, vis.u0 + (pw / v.fw) * 0.5 + 0.012);
      const pp = P(pu, 0.57);
      put(ctx.pump, U.clamp(pp.x - pw / 2, 4, W - pw - 4), pp.y - ph, pw, ph);
      const tw = Math.max(96, v.fw * 0.12), th = tw * (199 / 256);
      const tu = Math.min(0.755, vis.u1 - (tw / v.fw) * 0.5 - 0.012);
      const tp = P(tu, 0.585);
      put(ctx.towel, U.clamp(tp.x - tw / 2, 4, W - tw - 4), tp.y - th, tw, th);
    }
    // 배경 비누(받침 포함)·걸린 수건 자리 (배경 그림 1600×900 기준 u,v)
    const box = (e, u0, v0, u1, v1) => {
      const p0 = P(u0, v0), p1 = P(u1, v1);
      put(e, p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
    };
    box(ctx.bgSoap, 0.11, 0.4, 0.278, 0.575);
    box(ctx.bgTowel, 0.762, 0.33, 0.915, 0.73);
    // 응원 친구: 왼쪽 아래 구석
    const ps = Math.max(72, Math.min(H * 0.24, W * 0.26));
    ctx.pal.style.setProperty("--s", ps + "px");
    ctx.pal.style.left = Math.max(6, W * 0.02) + "px";
    ctx.pal.style.top = (tall ? 78 : H - ps - 6) + "px"; // 세로 화면은 아래 구석에 펌프가 있어 위 구석으로
    if (ctx.towelTool) ctx.S.setTool(ctx.towelTool, Math.max(80, w * 0.34));
  },
  /** 손 자세 바꾸기 (뒤집히듯 짧게) */
  async setPose(ctx, i, alive) {
    if (ctx.pose === i && ctx.handImg.getAttribute("src")) return;
    const S = ctx.S;
    if (ctx.handImg.getAttribute("src")) {
      ctx.hands.classList.add("flip");
      await ctx.wait(170);
      if (!alive()) return;
    }
    S.dropSkin();
    ctx.pose = i;
    ctx.handImg.src = ctx.IMG + ctx.POSES[i].f + ".png";
    this.layout(ctx);
    S.setSkin(ctx.POSES[i].shape);
    ctx.hands.classList.remove("flip");
    await ctx.wait(170);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio,
      S = ctx.S,
      C = KP.care;
    const tok = ++ctx.token;
    const alive = () => tok === ctx.token && ctx._active;
    const lv = ctx.level;
    KP.care.turnSeen("handwash", ctx.turn);
    const theme = ctx.THEMES[ctx.order[ctx.turn % ctx.order.length]];
    const odd = (ctx.turn + Math.floor(ctx.turn / ctx.order.length)) % 2 === 1; // 한 바퀴 돌면 얼룩과 손 모양·간식의 짝이 바뀜
    ctx.scene.querySelectorAll(".hw-snack,.kc-seq").forEach((e) => e.remove());
    S.reset();
    S.dropSkin();
    ctx._closeTap = null;
    ctx.water = false;
    ctx.towelTool = null;
    ctx.scene.classList.remove("hw-on");
    ctx.towel.classList.remove("away");
    ctx.handImg.removeAttribute("src");
    const F = () => ctx.F;
    const cx = () => F().x + F().w / 2;
    const handPt = () => {
      const r = ctx.scene.getBoundingClientRect();
      return { x: r.left + F().x + F().w / 2, y: r.top + F().y + F().h * 0.4 };
    };
    // 꼬물꼬물 세균: 손을 만지면 폴짝, 문지르면 작아지다 뿅
    let jumpAt = -9;
    const drawGerm = (g, x, y, r, life, t, s) => {
      const im = ctx.germ, j = Math.max(0, 1 - (performance.now() / 1000 - jumpAt) / 0.5), k = 0.45 + 0.55 * life;
      const w = r * 2 * k;
      g.globalAlpha = Math.min(1, life * 1.6);
      g.translate(x + Math.sin(t * 1.7 + s.seed * 20) * r * 0.18, y - Math.sin(Math.PI * j) * r * 0.9);
      g.rotate(Math.sin(t * 2.6 + s.seed * 9) * 0.2 + (1 - life) * Math.sin(t * 30) * 0.3);
      if (im.naturalWidth) g.drawImage(im, -w / 2, (-w / 2) * (im.naturalHeight / im.naturalWidth), w, w * (im.naturalHeight / im.naturalWidth));
      else KP.drawE(g, "🦠", 0, 0, w);
    };
    /** 화면 안에 보이는 곳만 (손목 쪽은 화면 아래로 잘림 — 거기 있으면 문지를 수가 없어 못 끝냄) */
    const seen = (p) => F().y + p.y * F().h < ctx.st.h - Math.max(26, F().h * 0.07);
    /** 이 자세의 손에 묻히기 — 문지를 곳(zone "rub")은 이것뿐: 손 전체가 아니라 '묻은 곳 찾기' */
    const addMud = () => {
      const shape = ctx.POSES[ctx.pose].shape, n = [4, 5, 7][lv - 1], nd = Math.round(n * theme.dots);
      const ci = U.rand(5);
      // 서로 겹치지 않게 고르기
      const m = C.spread(C.ptsIn(shape, 11, 0.06).filter(seen), n, ctx.POSES[ctx.pose].a, 0.2).map((p, i) =>
        i < nd
          ? { zone: "rub", x: p.x, y: p.y, r: 0.12, need: 1.6, col: theme.cols[(i + ci) % theme.cols.length], seed: Math.random() }
          : { zone: "rub", x: p.x, y: p.y, r: 0.062, need: 1.8, germ: true, draw: drawGerm, seed: Math.random() }
      );
      for (const s of m) if (theme.core && s.col) s.core = theme.core === true ? s.col : theme.core;
      S.skinMud(m.filter((s) => !s.germ));
      S.add(m); // 문지르기 전에도 보이게
      return m;
    };
    /** 아직 손을 문지를 차례가 아닐 때 손을 만지면: 세균이 폴짝 (틀림 아님). 두 번째부터는 할 일을 알려 줌 */
    let touchN = 0;
    const pokeHands = () => {
      jumpAt = performance.now() / 1000;
      touchN++;
      A.sfx("boing");
      const left = S.spots.some((s) => s.life > 0 && s.zone === "rub");
      C.pop(ctx, ctx.scene, cx() + U.randf(-F().w * 0.2, F().w * 0.2), F().y + F().h * 0.15, left ? U.pick(["꼬물꼬물", "히히", "폴짝"]) : "간질간질");
      if (touchN % 2 === 0) C.nudge(true);
    };
    let mudNow = [];
    // 점검용
    ctx.hwState = () => ({ tok, pose: ctx.pose, water: !!ctx.water, on: !!S.on, closeWait: !!ctx._closeTap, mode: Object.keys(S.mode || {}).join(","), prog: S.zones.rub ? S.prog("rub") : S.zones.rinse ? S.prog("rinse") : S.zones.dry ? S.prog("dry") : 0 });
    ctx.hwPt = (u, v) => {
      const r = ctx.scene.getBoundingClientRect();
      return { x: r.left + F().x + u * F().w, y: r.top + F().y + v * F().h };
    };
    ctx.hwBody = () => C.ptsIn(ctx.POSES[ctx.pose].shape, 9, 0.03);

    /* ---------- 물 ---------- */
    const faucet = (on) => {
      ctx.water = on;
      ctx.scene.classList.toggle("hw-on", on);
      A.tone(on ? 480 : 900, { to: on ? 900 : 480, dur: 0.16, vol: 0.12, type: "triangle" });
      if (on) {
        const tick = () => {
          if (!ctx.water || !alive()) return;
          A.sfx("water");
          S.burst(cx() + U.randf(-F().w * 0.06, F().w * 0.06), F().y + F().h * 0.28, 3, "drop", 0.5);
          ctx.after(330, tick);
        };
        ctx.after(250, tick);
        C.pop(ctx, ctx.scene, cx() + F().w * 0.25, F().y, "졸졸");
      }
    };
    const waitClose = () =>
      autoTap
        ? ctx.wait(500) // 1·2단계: 저절로 잠김 (뚝 소리는 faucet(false))
        : new Promise((res) => {
            ctx.say("물을 잠가요!");
            ctx.hint(() => ctx.faucet, "물을 잠가요!");
            ctx._closeTap = () => {
              ctx._closeTap = null;
              ctx.hint(null);
              res();
            };
          });
    /** 손 문지르기 한 번 (구역 rub·rinse·dry 를 80% 이상) */
    let yelled = false,
      yellP = null; // 세균 소리가 다음 안내에 잘리지 않게
    const rubZone = (zone, mode, say, need, extra) =>
      new Promise((res) => {
        S.reset(true);
        // 문지르기: 묻은 곳(extra)만 / 헹구기·닦기: 손 몇 군데만 (손 전체 격자는 너무 오래 걸림 — 나머지는 스르륵)
        const onlyExtra = zone === "rub" && extra && extra.length;
        S.add(onlyExtra ? extra : U.sample(C.ptsIn(ctx.POSES[ctx.pose].shape, 9, 0.04).filter(seen), lv === 3 ? 8 : 6).map((p) => ({ zone, x: p.x, y: p.y, need })));
        S.mode = mode;
        S.need = zone === "dry" ? 0.75 : 0.8;
        S.sound = zone === "rinse" ? () => A.noise({ dur: 0.08, vol: 0.05, bp: 1400, q: 1 }) : () => A.sfx("rub");
        let d = 0;
        S.onRub = (x, y, len) => {
          d += len;
          if (d > 120 && zone === "rub") (d = 0), A.sfx("bubble");
          // 세균이 뿅
          if (onlyExtra)
            for (const s of extra)
              if (s.germ && !s.gone && s.life <= 0) {
                s.gone = true;
                const gx = F().x + s.x * F().w, gy = F().y + s.y * F().h;
                A.sfx("pop");
                S.burst(gx, gy, 8, "star", 0.6);
                C.pop(ctx, ctx.scene, gx, gy - 20, "뿅!");
                if (!yelled) (yelled = true), yellP = KP.voice.say("으악, 미끄러워!", { queue: true });
              }
        };
        if (ctx.towelTool && zone === "dry") S.setTool(ctx.towelTool, Math.max(80, F().w * 0.34));
        else S.setTool("", 0);
        ctx.say(say + (zone === "rub" ? " 🫧" : ""));
        ctx.hint(onlyExtra ? () => {
          const r = ctx.scene.getBoundingClientRect(), s = S.spots.find((q) => q.zone === "rub" && q.life > 0 && !q.fade) || { x: 0.5, y: 0.4 };
          return { x: r.left + F().x + s.x * F().w, y: r.top + F().y + s.y * F().h };
        } : handPt, say);
        S.on = true;
        S.onZone = (k) => {
          if (k !== zone) return;
          S.on = false;
          ctx.hint(null);
          res();
        };
      });

    // 자세는 두 개만 (손바닥 + 판마다 손등/깍지 번갈아) — 1단계는 늘 손바닥·깍지. 손바닥이 늘 처음(비누가 손바닥에 떨어짐)
    const poseList = lv === 1 ? [0, 2] : !odd ? [0, 2] : [0, 1];
    const rubNeed = lv === 1 ? 1.3 : 1.5;
    const autoTap = lv < 3; // 1·2단계: 물은 저절로 잠김 (3단계 '혼자서'만 아이가 잠그기 — 물 아끼기)
    const rubAll = async () => {
      for (const i of poseList) {
        if (!alive()) return;
        if (i !== poseList[0]) {
          await this.setPose(ctx, i, alive);
          if (!alive()) return;
          // 손 자세가 바뀌었다고 알려 주기
          A.sfx("whoosh");
          C.pop(ctx, ctx.scene, cx(), F().y + F().h * 0.12, "휙!");
          S.skinFill("wet", 0.6);
          // 앞 자세에서 묻은 거품이 조금 남아 있게
          for (const p of U.sample(C.ptsIn(ctx.POSES[i].shape, 8, 0.05), 4)) S.skinDab("foam", p.x, p.y, 0.07);
          mudNow = addMud();
        }
        await rubZone("rub", { foam: true }, ctx.POSES[i].say, rubNeed, mudNow);
        if (!alive()) return;
        S.skinFade("dirt");
        S.burst(cx(), F().y + F().h * 0.4, 14, "star", 0.8);
        A.sfx("sparkle");
        C.pop(ctx, ctx.scene, cx(), F().y + F().h * 0.12, "뽀득뽀득");
        await Promise.all([ctx.wait(800), Promise.race([yellP, ctx.wait(1700)])]);
      }
    };
    const TOOLS = [
      { id: "water", el: ctx.faucet },
      { id: "soap", el: ctx.pump },
      { id: "rub", el: ctx.handsHit, fast: true, easy: pokeHands },
      { id: "towel", el: ctx.towel },
    ];
    const steps = [
      {
        tool: "water",
        pic: 0,
        say: "수도꼭지를 눌러 물을 틀어요!",
        act: async () => {
          faucet(true);
          // 물줄기 아래에서 손이 점점 촉촉
          for (let i = 0; i < (autoTap ? 3 : 4); i++) {
            await ctx.wait(300);
            if (!alive()) return;
            S.skinFill("wet", 0.3);
          }
          await waitClose();
          if (!alive()) return;
          faucet(false);
          await ctx.wait(300);
        },
      },
      {
        tool: "soap",
        pic: 1,
        say: "비누를 눌러요!",
        act: async () => {
          U.replay(ctx.pump, "press");
          A.sfx("pop");
          const pr = ctx.pump.getBoundingClientRect(), hr = ctx.scene.getBoundingClientRect();
          const cen = ctx.POSES[0].cen;
          const blob = U.el("div", "hw-blob");
          const s = F().w * 0.16;
          blob.style.cssText = `--s:${s}px;transform:translate(${pr.left - hr.left + pr.width * 0.62}px,${pr.top - hr.top + pr.height * 0.1}px)`;
          ctx.scene.appendChild(blob);
          await ctx.wait(60);
          const tx = F().x + F().w * (cen[0][0] + cen[1][0]) / 2, ty = F().y + F().h * 0.5;
          blob.style.transform = `translate(${tx}px,${ty}px)`;
          await ctx.wait(580);
          blob.remove();
          if (!alive()) return;
          A.sfx("bubble");
          for (const [u, v] of cen) for (let k = 0; k < 4; k++) S.skinDab("foam", u + U.randf(-0.05, 0.05), v + U.randf(-0.06, 0.06), 0.08);
          C.pop(ctx, ctx.scene, tx, ty - F().h * 0.2, "쏙");
          await ctx.wait(300);
        },
      },
      { tool: "rub", pic: 2, say: "거품을 싹싹 문질러요!", act: rubAll },
      {
        tool: "water",
        pic: 3,
        say: "물로 헹궈요!",
        act: async () => {
          faucet(true);
          await this.setPose(ctx, 0, alive);
          if (!alive()) return;
          S.skinFill("wet", 0.7);
          S.skinFill("foam", 1.1);
          await rubZone("rinse", { unfoam: true, drops: true }, "싹싹 비벼서 헹궈요!", lv === 3 ? 0.9 : 0.8);
          if (!alive()) return;
          S.skinFade("foam");
          C.pop(ctx, ctx.scene, cx(), F().y + F().h * 0.1, "쏴아");
          await ctx.wait(500);
          await waitClose();
          if (!alive()) return;
          faucet(false);
          await Promise.all([ctx.wait(400), Promise.race([KP.voice.say("깨끗해졌어요!"), ctx.wait(1500)])]);
        },
      },
      {
        tool: "towel",
        pic: 4,
        say: "수건으로 닦아요!",
        act: async () => {
          A.sfx("slide");
          ctx.towel.classList.add("away");
          ctx.towelTool = '<img alt="" src="assets/play-clay/bath/towel.png">';
          await rubZone("dry", { dry: true, sparkle: true }, "수건으로 보송보송 닦아요!", lv === 3 ? 0.8 : 0.7);
          if (!alive()) return;
          ctx.towelTool = null;
          S.setTool("", 0);
          ctx.towel.classList.remove("away");
          S.skinFade("wet");
          C.pop(ctx, ctx.scene, cx(), F().y + F().h * 0.1, "보송보송");
          S.burst(cx(), F().y + F().h * 0.4, 24, "star", 1);
          A.sfx("sparkle");
          await ctx.wait(600);
        },
      },
    ];
    const ask = theme.ask + (lv === 1 ? "" : lv === 2 ? " 먼저 뭘 할까요?" : " 혼자서 씻어 볼까요?");
    const pic = (f) => '<img alt="" src="' + f + '">';
    const strip = C.strip(ctx, ctx.scene, [pic(ctx.IMG + "tap-blue.png"), pic(ctx.IMG + "pump.png"), pic(ctx.IMG + "palms.png"), KP.E("💦"), pic("assets/play-clay/bath/towel.png")], { hidden: lv === 3, onTap: () => C.nudge(true) });
    /** 깨끗한 손으로: 하이파이브(짝!) / 간식 냠냠 — 손을 누르면. 안 눌러도 7초 뒤 저절로 */
    const treat = async () => {
      const snack = odd;
      let e = null;
      const s = Math.max(96, F().w * 0.3);
      if (snack) {
        e = U.el("div", "hw-snack", KP.E(U.pick(["🍎", "🍌", "🍓", "🍪"])));
        e.style.cssText = `--s:${s}px;transform:translate(${cx()}px,${F().y + F().h * 0.32}px)`;
        ctx.scene.appendChild(e);
        A.sfx("pop");
      }
      const line = snack ? "깨끗한 손으로 냠냠 먹어요!" : "깨끗한 손으로 하이파이브!";
      ctx.say(line);
      ctx.handsHit.classList.add("glow");
      ctx.handsHit.dataset.next = "1";
      ctx.hint(() => ctx.handsHit, line);
      await new Promise((res) => {
        const go = () => (ctx.handsHit.removeEventListener("pointerdown", go), res());
        ctx.handsHit.addEventListener("pointerdown", go);
        ctx.after(7000, go);
      });
      delete ctx.handsHit.dataset.next;
      ctx.handsHit.classList.remove("glow");
      if (!alive()) return;
      ctx.hint(null);
      U.replay(ctx.pal, "hop");
      if (snack) {
        const yum = KP.voice.say("냠냠냠!");
        for (let i = 1; i <= 3; i++) {
          A.sfx("tick");
          A.noise({ dur: 0.09, vol: 0.14, bp: 1800, q: 1 });
          e.firstChild.style.transform = `scale(${1 - i * 0.3})`;
          await ctx.wait(380);
          if (!alive()) return;
        }
        e.remove();
        await Promise.race([yum, ctx.wait(700)]); // "냠냠냠"이 축하 말에 잘리지 않게
      } else {
        U.replay(ctx.hands, "clap");
        KP.voice.say("짝!");
        A.noise({ dur: 0.07, vol: 0.4, bp: 1300, q: 0.7 });
        C.pop(ctx, ctx.scene, cx(), F().y + F().h * 0.12, "짝!", true);
        S.burst(cx(), F().y + F().h * 0.25, 26, "star", 1.1);
        await ctx.wait(700);
      }
    };
    const pal = (on) => {
      ctx.pal.classList.toggle("on", on);
      if (on) U.replay(ctx.pal, "hop");
    };
    const go = () =>
      C.routine(ctx, { bar: ctx._bar || (ctx._bar = U.el("div", "kc-bar")), tools: TOOLS, steps, mode: lv, ask, strip }).then(async (ok) => {
        if (!ok || !alive()) return;
        // 끝: 인형 친구가 폴짝 + 하트
        pal(true);
        const pr = ctx.pal.getBoundingClientRect(), hr = ctx.scene.getBoundingClientRect();
        KP.pfx.hearts(ctx.scene, pr.left - hr.left + pr.width / 2, pr.top - hr.top + pr.height * 0.2, 4, ctx);
        await treat();
        if (!alive()) return;
        ctx.score.add();
        ctx.round++;
        ctx.turn++;
        const big = ctx.round % 4 === 0;
        const msg = big ? "이제 진짜로 손 씻어 볼까?" : U.pick(["뽀득뽀득 깨끗한 손!", "{부름} 손 씻기 박사!", "와, 깨끗해졌어요!"]);
        // 말은 자연 음성이 있는 문장으로 (화면 글자는 그대로)
        const say = msg === "뽀득뽀득 깨끗한 손!" ? "깨끗해졌어요!" : msg === "{부름} 손 씻기 박사!" ? "{부름} 참 잘했어요!" : msg;
        const r = await ctx.win({ big, msg, say });
        pal(false);
        if (r && alive()) this.next(ctx);
      });
    // 시작: 무언가 묻은 손바닥 + 인형 친구 응원 — 첫 안내를 바로(예전엔 2초쯤 아무것도 못 눌렀음)
    (async () => {
      await this.setPose(ctx, 0, alive);
      if (!alive()) return;
      mudNow = addMud();
      pal(true);
      ctx.after(2400, () => alive() && pal(false));
      go();
    })();
  },
});

;

/* ==== js/games/play/hospital.js ==== */
/* 동물 병원 — 점토 진료실에 아이가 칠한 3D 인형 친구가 아파서 찾아와요. 의사 선생님(아이)이 증상을 보고
   알맞은 점토 도구를 끌어다 '아픈 곳'에 대면 그 부위가 반응해요 (청진기 → 가슴 콩닥, 반창고 → 무릎에 붙어 남음 …).
   병원이 무섭지 않게: 주사·피·무서운 장면 없음. 토닥토닥·꼭 안아 주기는 인형을 직접 만져서.
   1단계: 증상 하나 + 필요한 도구가 반짝 (보기 2개 → 열쇠 별 없음)
   2단계: 도구 3개 중 알맞은 것 고르기
   3단계: 두 가지를 순서대로 (예: 가시 빼고 → 반창고) — 보기 4개, 토닥토닥·꼭 안아 주기 포함
   다 나으면 웃으며 폴짝·하트·손 흔들며 나가요.
   공용: js/games/_shared/clay-stage.js(무대) · doll-actor.js(인형 배우) · doll-follow.js(부위 따라가기) · play-feedback.js(반응) */
"use strict";
KP.game({
  id: "hospital",
  icon: "🏥",
  name: "동물 병원",
  cat: "play",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const IMG = "assets/play-clay/hospital/";
    ctx.IMG = IMG;
    KP.css("hospital", `
      .hpWrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 12px 10px;gap:8px}
      .hpRoom{flex:1;min-height:0;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#f3e2c8;container-type:size}
      .hpOv{position:absolute;inset:0;pointer-events:none;--dh:300px}
      .hpOv>*{position:absolute;left:0;top:0;pointer-events:none}
      .hpT{will-change:transform}
      .hpT>*{position:relative;display:block}
      .hpSteps{position:absolute;left:2.4cqw!important;top:3cqh;display:flex;gap:1.2cqw;background:rgba(255,250,240,.88);border-radius:999px;padding:1cqh 1.6cqw;z-index:6;box-shadow:0 3px 0 rgba(120,80,40,.12)}
      .hpSteps i{width:min(5.5cqh,5cqw);height:min(5.5cqh,5cqw);border-radius:50%;background:#e6dccd;transition:background .3s,transform .3s}
      .hpSteps i.on{background:#ff8fab;transform:scale(1.15)}
      .hpBub{position:relative;display:flex;align-items:center;gap:.2em;background:#fffaf2;border-radius:999px;padding:.18em .55em;box-shadow:0 4px 0 rgba(120,80,40,.14);font-size:max(16px,calc(var(--dh)*.075));white-space:nowrap;color:var(--ink);transform-origin:0 100%;animation:popIn .4s .5s backwards;z-index:8}
      .hpBub .m{font-size:1.3em;line-height:1}
      .hpBub:after{content:"";position:absolute;left:.7em;bottom:-.35em;width:.7em;height:.7em;background:#fffaf2;transform:rotate(45deg);border-radius:0 0 .15em 0}
      .hpZone{border-radius:40%;z-index:4}
      .hpZone.on{pointer-events:auto;touch-action:none}
      /* 아픈 곳 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .hpZone::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 calc(var(--dh)*.04) rgba(255,143,171,.3)}
      .hpZone.ask{animation:none}
      .hpZone.ask::after{animation:hpAsk 1.6s ease-in-out infinite}
      @keyframes hpAsk{50%{opacity:1}}
      .hpSpot{width:calc(var(--dh)*.24);height:calc(var(--dh)*.24);border-radius:50%;border:4px dashed rgba(255,197,49,.0);transition:border-color .2s,background .2s;z-index:5}
      .hpSpot.show{border-color:rgba(255,190,40,.95);background:rgba(255,230,140,.25);animation:hpSpotP 1s ease-in-out infinite}
      .hpSpot.near{border-style:solid;border-color:#ffb21e;background:rgba(255,220,120,.4)}
      @keyframes hpSpotP{50%{scale:1.12}}
      /* 증상 */
      .hpScrape{width:calc(var(--dh)*.11);height:calc(var(--dh)*.08);border-radius:50%;background:radial-gradient(ellipse at 45% 45%,#ff8f9c 0 35%,#ff6f86 55%,rgba(255,111,134,0) 72%);transition:opacity .8s,width .8s,height .8s}
      .hpScrape.better{opacity:.45;width:calc(var(--dh)*.08);height:calc(var(--dh)*.06)}
      .hpThorn{width:0;height:0;border-left:calc(var(--dh)*.018) solid transparent;border-right:calc(var(--dh)*.018) solid transparent;border-bottom:calc(var(--dh)*.07) solid #5e8f3c;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3));transform-origin:50% 100%}
      .hpThorn.fly{transition:translate .7s ease-in,opacity .7s;translate:calc(var(--dh)*.3) calc(var(--dh)*-.6);opacity:0}
      .hpDots{width:calc(var(--dh)*.1);height:calc(var(--dh)*.1)}
      .hpDots i{position:absolute;width:32%;height:32%;border-radius:50%;background:#ff8fa0;box-shadow:0 0 0 2px rgba(255,170,180,.5);transition:opacity .8s}
      .hpDots.gone i{opacity:0}
      .hpSwirl{font-size:calc(var(--dh)*.1);line-height:1;animation:spin 3s linear infinite}
      .hpWord{font-size:calc(var(--dh)*.07);color:#7a6a9a;font-weight:bold;white-space:nowrap;animation:hpPuff 2.6s ease-out infinite}
      @keyframes hpPuff{0%,35%{opacity:0;translate:0 0;scale:.6}50%{opacity:1;translate:10% -20%;scale:1}100%{opacity:0;translate:40% -90%;scale:1.15}}
      .hpDrop{font-size:calc(var(--dh)*.09);line-height:1;animation:hpDrip 1.8s ease-in infinite}
      @keyframes hpDrip{0%{translate:0 -20%;scale:.4;opacity:0}30%{opacity:1;scale:1}100%{translate:0 150%;scale:.8;opacity:0}}
      /* 도구 쓰기 */
      .hpUse{width:calc(var(--dh)*var(--k,.3));height:calc(var(--dh)*var(--k,.3));z-index:7}
      .hpUse img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 5px rgba(80,40,20,.3))}
      .hpUse.in{animation:hpUseIn .35s cubic-bezier(.2,1.5,.4,1) backwards}
      @keyframes hpUseIn{from{scale:.3;opacity:0}}
      .hpUse.rub img{animation:hpRub .45s ease-in-out infinite}
      @keyframes hpRub{0%,100%{translate:0 0;rotate:0deg}25%{translate:-22% 6%;rotate:-10deg}75%{translate:22% -6%;rotate:10deg}}
      .hpUse.beat img{animation:hpBeat .55s ease-in-out infinite}
      @keyframes hpBeat{30%{scale:1.08}}
      .hpUse.tilt img{animation:hpTilt 1.4s ease-in-out forwards}
      @keyframes hpTilt{30%,75%{rotate:-28deg;translate:-8% -10%}}
      .hpUse.pull img{animation:hpPull 1.3s ease-in-out forwards}
      @keyframes hpPull{0%{translate:20% -40%}35%,55%{translate:5% -5%}100%{translate:35% -90%}}
      .hpUse.hold img{animation:hpHold 1.4s ease-in-out}
      @keyframes hpHold{20%{translate:0 4%}50%{translate:0 -2%}}
      .hpUse.out{transition:opacity .4s,scale .4s;opacity:0;scale:.6}
      .hpStick{width:calc(var(--dh)*.17);height:calc(var(--dh)*.17);z-index:6;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .hpStick img{width:100%;height:100%;object-fit:contain;rotate:-24deg;filter:drop-shadow(0 2px 2px rgba(80,40,20,.25))}
      .hpFloat{font-size:calc(var(--dh)*.08);font-weight:bold;color:#ff6f91;white-space:nowrap;text-shadow:0 2px 0 #fff,0 0 6px #fff;animation:hpFloatUp 1.2s ease-out forwards;z-index:9}
      @keyframes hpFloatUp{from{translate:0 0;opacity:0;scale:.6}20%{opacity:1;scale:1.1}to{translate:0 -120%;opacity:0}}
      .hpZz{font-size:calc(var(--dh)*.09);animation:hpZz 1.8s ease-out forwards;z-index:9}
      @keyframes hpZz{from{translate:0 0;scale:.4;opacity:0}30%{opacity:1}to{translate:60% -160%;scale:1.2;opacity:0}}
      .hpGuide{width:84px;height:84px;z-index:30;pointer-events:none;transition:transform 1s cubic-bezier(.4,0,.3,1),opacity .3s}
      .hpGuide img{width:100%;height:100%;object-fit:contain;opacity:.85}
      .hpLoad{left:50%!important;top:45%!important;transform:translate(-50%,-50%);background:rgba(255,250,240,.9);border-radius:999px;padding:.4em 1em;font-size:22px}
      /* 도구 쟁반 (점토) */
      .hpTray{position:relative;flex:0 0 auto;display:flex;gap:clamp(10px,2.2vw,22px);justify-content:center;flex-wrap:wrap;align-items:center;min-height:clamp(96px,12vw,128px);
        background:linear-gradient(#f7ead6,#efdcc0);border-radius:28px;padding:8px 12px;box-shadow:inset 0 -6px 0 rgba(160,110,60,.16),0 4px 0 rgba(120,80,40,.12);transition:opacity .3s}
      .hpTray.off{opacity:.5;pointer-events:none}
      .hpTool{position:relative;width:clamp(80px,10.5vw,112px);height:clamp(80px,10.5vw,112px);border-radius:26px;background:radial-gradient(circle at 50% 38%,#fffaf2,#f6e7d2);box-shadow:0 6px 0 rgba(140,95,50,.18),inset 0 -4px 0 rgba(160,110,60,.1);display:flex;align-items:center;justify-content:center;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)}
      .hpTool img{width:84%;height:84%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(80,40,20,.22))}
      .hpTool.dragging{z-index:60;background:transparent;box-shadow:none}
      .hpTool.dragging img{width:110%;height:110%}
      .hpTool.used{visibility:hidden}
      /* 쓸 도구 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임).
         예전 반짝임은 안쪽 그림자(inset)를 빼고 그렸으므로 그대로 뺌 · animation:none 은 들어오는 효과(itemIn)가 다시 돌지 않게 */
      .hpTool.glow{animation:none;box-shadow:0 6px 0 rgba(140,95,50,.18)}
      .hpTool::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 10px rgba(255,197,49,.65)}
      .hpTool.glow::after{animation:hpGlow 1.3s ease-in-out infinite}
      @keyframes hpGlow{50%{opacity:1}}
      @media (orientation:portrait){.hpTool{width:clamp(72px,18vw,104px);height:clamp(72px,18vw,104px)}.hpTray{gap:10px}}
      @media (orientation:landscape) and (max-height:520px){
        .hpWrap{flex-direction:row;padding:0 10px 8px}
        .hpTray{flex-direction:row;width:calc(2*78px + 30px);min-height:0;gap:8px;align-content:center;padding:6px}
        .hpTool{width:76px;height:76px;border-radius:20px}
      }
    `);
    // 도구: 그림·이름·1단계 안내·잘못 골랐을 때 설명·쓴 뒤 말·연출·어디에 대나(부위)·크기(인형 키 비율)
    ctx.T = {
      band: { n: "반창고", ask: "반창고를 붙여 줘요!", use: "반창고는 다친 곳에 붙여요.", done: "반창고 착!", fx: "stick", at: "spot", k: 0.24 },
      oint: { n: "연고", ask: "연고를 쓱쓱 발라 줘요!", use: "연고는 상처나 가려운 곳에 발라요.", done: "쓱쓱, 발랐어요!", fx: "rub", at: "spot", k: 0.3 },
      thermo: { n: "체온계", ask: "체온계로 열을 재 줘요!", use: "체온계는 열이 나는지 재요.", done: "삐빅! 열을 쟀어요.", fx: "thermo", at: "mouth", k: 0.3 },
      blanket: { n: "담요", ask: "담요를 덮어 줘요!", use: "담요는 푹 쉴 때 덮어요.", done: "쿨쿨, 푹 쉬어요.", fx: "blanket", at: "belly", k: 0.62 },
      steth: { n: "청진기", ask: "청진기로 콩닥콩닥 소리를 들어 줘요!", use: "청진기는 몸속 소리를 들어요.", done: "콩닥콩닥, 잘 들려요!", fx: "beat", at: "chest", k: 0.34 },
      tea: { n: "따뜻한 차", ask: "따뜻한 차를 줘요!", use: "따뜻한 차는 목이나 배가 아플 때 마셔요.", done: "호로록, 따뜻해요!", fx: "drink", at: "mouth", k: 0.28 },
      tweez: { n: "핀셋", ask: "핀셋으로 가시를 쏙 빼 줘요!", use: "핀셋은 가시를 뺄 때 써요.", done: "쏙! 가시가 빠졌어요!", fx: "pull", at: "spot", k: 0.3 },
      ice: { n: "얼음주머니", ask: "얼음주머니를 대 줘요!", use: "얼음주머니는 부딪친 곳에 대요.", done: "아, 시원해요!", fx: "ice", at: "spot", k: 0.3 },
      tissue: { n: "휴지", ask: "휴지로 코를 닦아 줘요!", use: "휴지는 콧물을 닦을 때 써요.", done: "흥! 코가 뻥 뚫렸어요!", fx: "rub", at: "nose", k: 0.28 },
      teddy: { n: "곰 인형", ask: "곰 인형을 안겨 줘요!", use: "곰 인형은 속상할 때 꼭 안아요.", done: "곰 인형을 꼭 안았어요!", fx: "teddy", at: "chest", k: 0.36 },
    };
    // 손으로 하는 돌봄 (3단계 두 번째 순서) — 인형을 직접 만져서
    ctx.ACT = {
      pat: { ask: "토닥토닥 해 줘요!", hint: "친구를 토닥토닥 해 줘요!" },
      hug: { ask: "꼭 안아 줘요!", hint: "친구를 꾹 누르고 꼭 안아 줘요!" },
    };
    // 증상 (어느 인형이든): 아픈 곳(spot: 부위 이름)·말풍선·증상 문장·1·2단계 도구·3단계 순서와 안내·헷갈리는 도구(보기에서 뺌)
    ctx.P = [
      { id: "knee", spot: "kneeR", w: "아야", m: "😣", mood: "pain", say: "넘어져서 무릎이 까졌어요.", one: "band", seq: ["oint", "band"], seqSay: "먼저 연고를 바르고, 반창고를 붙여 줘요!", near: ["oint", "band", "ice"] },
      { id: "fever", spot: "forehead", w: "뜨거워", m: "🥵", mood: "sick", blush: "fever", say: "열이 나요. 몸이 뜨끈뜨끈해요.", one: "thermo", seq: ["thermo", "blanket"], seqSay: "먼저 체온계로 열을 재고, 담요를 덮어 줘요!", near: ["thermo", "blanket", "tea", "ice"] },
      { id: "cough", spot: "chest", w: "콜록", m: "😖", mood: "sick", say: "콜록콜록 기침을 해요.", one: "steth", seq: ["steth", "tea"], seqSay: "먼저 청진기로 소리를 듣고, 따뜻한 차를 줘요!", near: ["steth", "tea", "blanket", "thermo", "tissue"] },
      { id: "thorn", spot: "handR", w: "아야", m: "😣", mood: "pain", say: "손에 가시가 콕 박혔어요.", one: "tweez", seq: ["tweez", "band"], seqSay: "먼저 핀셋으로 가시를 빼고, 반창고를 붙여 줘요!", near: ["tweez", "band", "oint"] },
      { id: "tummy", spot: "belly", w: "꾸르륵", m: "😖", mood: "sick", say: "배가 아파요. 꾸르륵 꾸르륵.", one: "tea", seq: ["tea", "pat"], seqSay: "먼저 따뜻한 차를 주고, 배를 살살 토닥토닥 해 줘요!", near: ["tea", "blanket", "teddy"] },
      { id: "sad", spot: "chest", w: "흑흑", m: "😢", mood: "sick", say: "풍선을 놓쳐서 속상해요.", one: "teddy", seq: ["teddy", "hug"], seqSay: "먼저 곰 인형을 안겨 주고, 꼭 안아 줘요!", near: ["teddy", "tea", "blanket"] },
      { id: "bump", spot: "headTop", w: "아야", m: "😣", mood: "pain", say: "콩! 머리에 혹이 났어요.", one: "ice", seq: ["ice", "pat"], seqSay: "먼저 얼음주머니를 대 주고, 토닥토닥 해 줘요!", near: ["ice", "oint", "band"] },
      { id: "sneeze", spot: "nose", w: "에취", m: "🤧", mood: "sick", say: "에취! 콧물이 주르륵 나요.", one: "tissue", seq: ["tissue", "tea"], seqSay: "먼저 휴지로 코를 닦고, 따뜻한 차를 줘요!", near: ["tissue", "tea", "blanket", "thermo", "steth"] },
      { id: "itch", spot: "armL", w: "가려워", m: "😖", mood: "sick", say: "모기에 물려서 간지러워요.", one: "oint", seq: ["oint", "pat"], seqSay: "먼저 연고를 바르고, 살살 토닥토닥 해 줘요!", near: ["oint", "band", "ice"] },
    ];
    // 진료실 배경 (1600×900): 지평선·화각·잘릴 때 남길 곳(방석)·햇빛(오른쪽 창문)·자리
    ctx.BG = {
      file: IMG + "bg.jpg", img: [1600, 900], vh: 0.28, near: 0.2, fov: 34, focus: [0.49, 0.6], focusP: [0.49, 0.62],
      sun: [0.55, 1, 0.75], sunCol: "#fff1de", spots: { seat: [0.49, 0.695] },
    };
    ctx.wrap = U.el("div", "hpWrap");
    ctx.room = U.el("div", "hpRoom");
    ctx.tray = U.el("div", "hpTray");
    ctx.wrap.append(ctx.room, ctx.tray);
    ctx.body.appendChild(ctx.wrap);
    // 진료실·친구를 눌러도 반응 (도구를 끌어다 대는 판에서 친구를 콕 누르면 쏙 들어갔다 나오고, 거듭 누르면 도구가 흔들림)
    ctx.room.addEventListener("pointerdown", (e) => ctx.hpPoke && ctx.hpPoke(e));
    // 도구 쟁반의 빈칸(도구 사이·쓴 도구 자리)을 눌러도 작은 고리·톡 소리 (도구 자체는 끌기라 건너뜀)
    KP.toy.poke(ctx, ctx.tray, { skip: ".hpTool:not(.used)" });
    ctx.round = 0;
    ctx.token = 0;
  },

  /* ---------- 무대 · 인형 ---------- */
  /** 무대 만들기 (3D 가 되면 3D, 아니면 그림) — 화면이 끊기면 새로, 너무 느리면 그림으로 */
  async makeStage(ctx) {
    const CS = KP.clayStage;
    this.dropStage(ctx);
    const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
    const slow = KP.store.get("hospital:flat", null);
    let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
    if (!flat) {
      try {
        await CS.load();
      } catch (e) {
        flat = true;
      }
    }
    if (!ctx._active || tok !== ctx._stTok) return null;
    const opt = {
      flat,
      qKey: "play3d:q",
      onLost: () => {
        if (!ctx._active || ctx.st !== st) return;
        this.start(ctx, true); // 새 무대로 지금 환자부터 다시
      },
      onSlow: () => {
        if (!ctx._active || ctx.st !== st) return;
        KP.store.set("hospital:flat", { t: Date.now() });
        KP.toast("기기가 바빠서 그림으로 바꿨어요");
        this.start(ctx, true);
      },
    };
    let st;
    try {
      st = CS.create(ctx.room, ctx.BG, opt);
    } catch (e) {
      // WebGL 을 아예 못 만들면 그림 무대
      opt.flat = true;
      st = CS.create(ctx.room, ctx.BG, opt);
    }
    ctx.st = st;
    ctx.ov = KP.u.el("div", "hpOv");
    st.ui.appendChild(ctx.ov);
    return st;
  },
  dropStage(ctx) {
    ctx.track = null;
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
    ctx.ov = null;
  },
  /** 환자 인형 고르기: 아이가 칠한 인형(지난번과 다른 것) → 없으면 기본 색 인형 */
  pickDoll(ctx) {
    const U = KP.u, D = KP.DOLL;
    const list = ctx.dolls || [];
    if (list.length) {
      const c = list.length > 1 ? list.filter((x) => x.id !== ctx.lastDoll) : list;
      const it = U.pick(c);
      ctx.lastDoll = it.id;
      return { item: it };
    }
    const sp = U.pick(D.ORDER.filter((s) => s !== ctx.lastDoll));
    ctx.lastDoll = sp;
    return { species: sp };
  },

  async start(ctx, again) {
    ctx.round = again ? ctx.round : 0;
    if (!again) ctx.last = null;
    const tok = ++ctx.token;
    ctx.tray.innerHTML = "";
    ctx.room.querySelectorAll(".hpLoad").forEach((e) => e.remove());
    const wait = KP.u.el("div", "hpLoad", KP.E("🧸") + " 준비 중");
    const wt = ctx.after(400, () => ctx.room.appendChild(wait));
    ctx.dolls = await KP.dollActor.painted();
    if (tok !== ctx.token || !ctx._active) return;
    const st = await this.makeStage(ctx);
    ctx.cancel(wt);
    wait.remove();
    if (!st || tok !== ctx.token || !ctx._active) return;
    ctx.loop((dt) => {
      if (ctx.st !== st || st.dead) return false;
      st.tick(dt);
      if (ctx.track) ctx.track();
    });
    return this.next(ctx); // 첫 환자 준비 중 오류는 놀이 틀(다시 하기 화면)이 받음
  },
  stop(ctx) {
    ctx.token++;
    this.dropStage(ctx);
  },

  async next(ctx) {
    const U = KP.u,
      A = KP.audio,
      T = ctx.T,
      FX = KP.pfx,
      st = ctx.st,
      IMG = ctx.IMG;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && !st.dead;
    const P = U.pick(ctx.P.filter((p) => p !== ctx.last));
    ctx.last = P;
    const steps = lv === 3 ? P.seq.slice() : [P.one];
    const toolSteps = steps.filter((s) => T[s]);
    const nOpt = lv === 1 ? 2 : lv === 2 ? 3 : 4;
    const distract = U.sample(Object.keys(T).filter((k) => !P.near.includes(k)), nOpt - toolSteps.length);
    const opts = U.shuffle([...toolSteps, ...distract]);
    ctx._fewChoice = opts.length < 3; // 보기 2개(찍어도 반)는 열쇠 별 없음
    const room = ctx.room,
      ov = ctx.ov;
    ov.innerHTML = "";
    ctx.track = null;
    ctx.tray.innerHTML = "";
    ctx.tray.classList.add("off");

    /* ---------- 인형 배우 ---------- */
    const pick = this.pickDoll(ctx);
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    let act;
    try {
      act = st.gl ? await KP.dollActor.create(st, pick) : await KP.dollActor.create2D(st, pick);
    } catch (e) {
      console.warn("인형 준비 실패", e && e.message);
      if (!live()) return;
      act = await KP.dollActor.create2D(st, { species: "bear" });
    }
    if (!act) return;
    if (!live()) return act.dispose();
    ctx.actor = act;
    const name = act.name;
    let leaving = false,
      heldTeddy = false,
      stick = null;
    // 자리·크기: 방석 위, 놀이 영역 높이의 약 절반 (세로 화면은 조금 더 크게)
    const layout = () => {
      const seat = st.spot("seat"), tall = st.h > st.w;
      const frac = tall ? 0.5 : st.h < 420 ? 0.6 : 0.58;
      const h = st.fitH(seat[0], seat[1], frac);
      act.setH(h);
      return seat;
    };
    let seat = layout();
    st.onResize = () => {
      const s = layout();
      if (act.a.state === "idle" && !act._jump && !leaving) act.place(s[0], s[1]);
      seat = s;
    };
    // 들어오기: 똑똑 → 오른쪽에서 폴짝
    const offX = (side) => {
      const b = act.box(), hwPx = b.w / 2 + 20;
      return seat[0] + st.pxToWorld(seat[0], seat[1], side > 0 ? st.w - st.project(seat[0], 0, seat[1]).x + hwPx : -st.project(seat[0], 0, seat[1]).x - hwPx);
    };
    act.place(seat[0], seat[1]);
    act.place(offX(1), seat[1]);
    act.mood(P.mood, P.blush);
    act.sick(1);
    A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3, when: 0.1 });
    A.noise({ bp: 500, q: 2, dur: 0.07, vol: 0.3, when: 0.3 });
    const enter = act.jumpTo(seat[0], seat[1], 0.8, 0.5);

    /* ---------- 화면에 붙는 것들 (부위를 따라감) ---------- */
    // 부위를 따라가는 것은 바깥 껍데기(hpT)만 옮김 — 안쪽 그림은 마음대로 움직이는 효과(회전·톡 튀어나오기)를 써도 됨 (공용 doll-follow.js)
    const fw = KP.dollFollow(ov, act, { cls: "hpT" });
    const follow = (el, nm, dx = 0, dy = 0, rot = 0) => fw.add(el, nm, dx, dy, rot);
    const unfollow = (el) => fw.remove(el);
    const kill = (el) => fw.kill(el);
    const zone = U.el("div", "hpZone");
    ov.appendChild(zone);
    const spotEl = U.el("div", "hpSpot");
    const bubW = U.el("span", "hpBubW");
    const bub = U.el("div", "hpBub", '<span class="m">' + KP.E(P.m) + "</span><span>" + P.w + "</span>");
    bubW.appendChild(bub);
    ov.append(bubW);
    let dh = 300;
    ctx.track = () => {
      const b = act.box();
      dh = Math.max(60, b.h);
      ov.style.setProperty("--dh", dh + "px");
      zone.style.cssText = `left:${b.l - b.w * 0.08}px;top:${b.t - b.h * 0.04}px;width:${b.w * 1.16}px;height:${b.h * 1.06}px`;
      fw.dh = dh;
      for (const o of fw.list) fw.place(o);
      // 말풍선: 머리 오른쪽 위 (방 안으로)
      const hp = act.anchor("forehead"), bsz = U.sizeOf(bub), bw = bsz.w, bh = bsz.h;
      const bx = U.clamp(hp.x + dh * 0.18, 6, st.w - bw - 6), by = U.clamp(hp.y - dh * 0.42 - bh, 6, st.h - bh - 6);
      bubW.style.transform = `translate(${bx}px,${by}px)`;
    };

    // 증상 꾸밈 (피·상처 그림 없이 부드럽게) — 아픈 부위에
    const marks = [];
    const mk = (cls, nm, html = "", dx = 0, dy = 0, rot = 0) => {
      const e = U.el("span", cls, html);
      follow(e, nm, dx, dy, rot);
      marks.push(e);
      return e;
    };
    let scrape = null, thorn = null;
    if (P.id === "knee") scrape = mk("hpScrape", "kneeR");
    if (P.id === "thorn") thorn = mk("hpThorn", "handR", "", 0.0, -0.03, 25);
    if (P.id === "bump") {
      act.bump("headTop", 0.06);
      act.glow("headTop", "#ff8fa0", 0.45, 0.1);
    }
    if (P.id === "itch") {
      const d = mk("hpDots", "armL", "<i></i><i></i><i></i>");
      [[10, 10], [58, 22], [28, 62]].forEach(([x, y], i) => Object.assign(d.children[i].style, { left: x + "%", top: y + "%" }));
    }
    if (P.id === "tummy") {
      mk("hpSwirl", "belly", KP.E("🌀"));
      mk("hpWord", "belly", "꾸르륵", 0.2, -0.04);
    }
    if (P.id === "fever") {
      act.glow("forehead", "#ff5a4a", 0.55, 0.24);
      mk("hpDrop", "forehead", KP.E("💦"), 0.17, 0.0);
      mk("hpDrop", "forehead", KP.E("💦"), -0.16, 0.04).style.animationDelay = "0.9s";
    }
    if (P.id === "cough") mk("hpWord", "mouth", "콜록!", 0.2, 0);
    if (P.id === "sad") {
      mk("hpDrop", "eyeR", KP.E("💧"), 0.01, 0.04);
      mk("hpDrop", "eyeL", KP.E("💧"), -0.01, 0.04).style.animationDelay = "0.8s";
    }
    if (P.id === "sneeze") mk("hpDrop", "nose", KP.E("💧"), 0, 0.04);
    const clearMarks = () => {
      marks.forEach(kill);
      marks.length = 0;
    };
    const spotOf = (k) => (T[k].at === "spot" ? P.spot : T[k].at);
    const host = ov;
    const pt = (nm, dx = 0, dy = 0) => {
      const p = act.anchor(nm);
      return { x: p.x + dx * dh, y: p.y + dy * dh };
    };

    /* ---------- 도구 쟁반 ---------- */
    const tray = ctx.tray;
    let si = 0,
      busy = false,
      lastXY = null,
      dragFrom = null,
      moved = 0;
    const els = {};
    const R = () => Math.max(46, dh * 0.2); // 부위에 닿았다고 보는 거리 (px)
    const nearSpot = (k) => {
      if (!lastXY) return false;
      const p = act.anchor(spotOf(k));
      return Math.hypot(p.x - lastXY.x, p.y - lastXY.y) <= R();
    };
    const toRoom = (x, y) => {
      const r = room.getBoundingClientRect();
      return { x: x - r.left, y: y - r.top };
    };
    const showSpot = (k, on) => {
      if (on) {
        const o = fw.find(spotEl);
        if (!o) follow(spotEl, spotOf(k));
        else o.nm = spotOf(k);
        spotEl.classList.add("show");
      } else {
        spotEl.classList.remove("show", "near");
      }
    };
    opts.forEach((k, i) => {
      const t = T[k];
      const b = U.el("div", "hpTool item", '<img alt="" draggable="false" src="' + IMG + k + '.png">');
      b.setAttribute("aria-label", t.n);
      b.style.animationDelay = 300 + i * 80 + "ms";
      b.dataset.k = k;
      if (toolSteps.includes(k)) b.dataset.right = "1"; // 손가락 힌트가 가리키면 열쇠 별 없음
      if (lv === 1 && toolSteps.includes(k)) b.classList.add("glow"); // 1단계: 필요한 도구만 반짝
      tray.appendChild(b);
      els[k] = b;
      const d = KP.drag(b, {
        targets: () => (busy || !T[steps[si]] ? [] : [zone]),
        pad: 30,
        snap: false,
        onPick: (el) => {
          dragFrom = null;
          moved = 0;
          lastXY = null;
          FX.press(el);
          // 아픈 곳 보여 주기 — 어떤 도구를 집어도 같은 곳 (정답 도구가 드러나지 않게)
          if (T[steps[si]] && !busy) showSpot(steps[si], true);
        },
        onMove: (x, y) => {
          if (!dragFrom) dragFrom = { x, y };
          moved = Math.max(moved, Math.hypot(x - dragFrom.x, y - dragFrom.y));
          lastXY = toRoom(x, y);
          if (T[steps[si]]) spotEl.classList.toggle("near", nearSpot(steps[si]));
        },
        accept: () => k === steps[si] && nearSpot(k),
        onReject: () => {
          showSpot(k, false);
          if (k !== steps[si]) {
            act.react(lastXY ? act.hit(lastXY.x, lastXY.y) || "chest" : "chest", -0.02);
            if (steps.indexOf(k) > si) ctx.miss(b, "먼저 " + T[steps[si]].ask);
            else ctx.miss(b, t.use + " 다른 걸 골라 볼까?");
          } else {
            // 맞는 도구인데 아픈 곳이 아닌 데 댐 → 아픈 곳을 보여 줌
            ctx.miss(b, "아픈 곳에 대 줘요!", { soft: true });
            const p = act.anchor(spotOf(k));
            FX.ring(host, p.x, p.y, "#ffb21e", ctx, dh * 0.3);
            showSpot(k, true);
            ctx.after(1600, () => !busy && showSpot(k, false));
          }
        },
        onDrop: (tg) => {
          if (!tg) {
            showSpot(k, false);
            // 콕 누르기만 했으면: 어디에 대는지 보여 주기 (끌어다 대기 안내)
            if (moved < 12 && !busy && live()) guide(k, b);
            return;
          }
          if (busy) return;
          d.lock();
          b.classList.remove("glow");
          b.classList.add("used");
          b.style.transform = "";
          showSpot(k, false);
          useTool(k);
        },
      });
    });
    let guideEl = null;
    /** 도구를 콕 누르기만 하면: 그 도구 그림이 아픈 곳까지 날아가 보여 줌 (끌어다 대기 안내)
        — 어떤 도구든 똑같이 (정답 도구가 드러나지 않게), 도구 이름만 말해 줌 */
    const guide = (k, b) => {
      if (guideEl || !T[steps[si]]) return;
      const sp = spotOf(steps[si]);
      const br = b.getBoundingClientRect(), from = toRoom(br.left + br.width / 2, br.top + br.height / 2), to = act.anchor(sp);
      guideEl = U.el("div", "hpGuide", '<img alt="" src="' + IMG + k + '.png">');
      guideEl.style.transform = `translate(${from.x - 42}px,${from.y - 42}px)`;
      host.appendChild(guideEl);
      showSpot(steps[si], true);
      KP.voice.say(T[k].n + "! 끌어서 아픈 곳에 대 줘요!");
      requestAnimationFrame(() => guideEl && (guideEl.style.transform = `translate(${to.x - 42}px,${to.y - 42}px)`));
      ctx.after(1400, () => {
        if (guideEl) guideEl.remove();
        guideEl = null;
        if (!busy) showSpot(steps[si], false);
      });
    };

    /* ---------- 손으로 돌보기: 토닥토닥(누르기·문지르기) / 꼭 안아 주기(꾹 누르기) ---------- */
    let mode = null,
      pressing = false,
      lx = 0,
      ly = 0,
      dist = 0,
      pats = 0,
      shortHug = 0,
      hugT = null,
      pid = null;
    const patOne = (e) => {
      pats++;
      A.note(["C5", "E5", "G5", "A5", "C6", "E6"][Math.min(5, pats - 1)], { inst: "marimba", dur: 0.25, vol: 0.2 });
      A.sfx("rub");
      const p = toRoom(e.clientX, e.clientY);
      const part = act.hit(p.x, p.y) || "belly";
      act.poke(part, -0.03, 0.14); // 만진 자리가 쏙 들어갔다 나옴
      act.a.sqv = 3;
      FX.hearts(host, p.x, p.y, 1, ctx);
      if (pats >= 6) {
        mode = null;
        pressing = false;
        zone.classList.remove("on", "ask");
        KP.voice.say("토닥토닥.");
        act.happy();
        careDone();
      }
    };
    zone.addEventListener("pointerdown", (e) => {
      if (!mode || !live()) return;
      e.preventDefault();
      if (pressing) return; // 이미 한 손가락으로 누르는 중이면 다른 손가락·손바닥은 무시
      pid = e.pointerId;
      A.unlock();
      try {
        zone.setPointerCapture(e.pointerId);
      } catch (_) {}
      pressing = true;
      lx = e.clientX;
      ly = e.clientY;
      dist = 0;
      if (mode === "pat") patOne(e);
      else if (mode === "hug") {
        act.hug(true);
        act.leanT = 1;
        act.a.sqv = 3;
        A.tone(330, { to: 660, dur: 1, vol: 0.12, type: "triangle" });
        const p = pt("chest");
        FX.float(host, p.x, p.y, KP.E("💗"), "hpFloat", 1100, ctx);
        hugT = ctx.after(1000, () => {
          if (!pressing || mode !== "hug") return;
          mode = null;
          pressing = false;
          zone.classList.remove("on", "ask");
          act.leanT = 0;
          A.sfx("sparkle");
          const q = pt("chest");
          FX.hearts(host, q.x, q.y, 6, ctx);
          KP.voice.say("꼭 안아 줬어요!");
          act.happy();
          careDone();
        });
      }
    });
    zone.addEventListener("pointermove", (e) => {
      if (!pressing || mode !== "pat" || e.pointerId !== pid) return;
      dist += U.dist(lx, ly, e.clientX, e.clientY);
      lx = e.clientX;
      ly = e.clientY;
      if (dist > 70) {
        dist = 0;
        patOne(e);
      }
    });
    const up = (e) => {
      if (!pressing || e.pointerId !== pid) return;
      pressing = false;
      if (mode === "hug") {
        ctx.cancel(hugT);
        act.hug(heldTeddy);
        act.leanT = 0;
        shortHug++;
        if (shortHug === 2) KP.voice.say("손가락을 꾹 누르고 기다려요!");
      }
    };
    zone.addEventListener("pointerup", up);
    zone.addEventListener("pointercancel", up);
    let pokes = 0,
      pokeT = 0;
    ctx.hpPoke = (e) => {
      if (!live() || busy || mode || performance.now() - pokeT < 150) return;
      pokeT = performance.now();
      const p = toRoom(e.clientX, e.clientY),
        b = act.box && act.box();
      const onDoll = b && p.x >= b.l && p.x <= b.r && p.y >= b.t && p.y <= b.b;
      const n0 = host.children.length;
      if (onDoll) {
        act.poke(act.hit(p.x, p.y) || "belly", -0.03, 0.14);
        act.a.sqv = 3;
        FX.hearts(host, p.x, p.y, 1, ctx);
      } else {
        FX.ring(host, p.x, p.y, "rgba(255,255,255,.95)", ctx, 58);
        FX.burst(host, p.x, p.y, "dust", 4, ctx);
      }
      if (KP.voice.busy()) A.tone(260, { to: 420, dur: 0.1, vol: 0.05, type: "sine" }); // 말하는 중에는 작게 (말이 묻히지 않게)
      else FX.sound("soft");
      // 방금 붙인 조각은 스스로 치움 (ctx 타이머는 나가면 취소돼 조각이 놀이판에 남음)
      const made = [...host.children].slice(n0).filter((c) => c.classList.contains("pfxP") || c.classList.contains("pfxRing"));
      setTimeout(() => made.forEach((c) => c.remove()), 1300);
      // 거듭 누르면 '도구를 써요' — 1단계는 반짝이는 도구만, 그 밖에는 아직 안 쓴 도구 모두(정답이 드러나지 않게)
      if (++pokes >= 2) Object.values(els).forEach((t) => !t.classList.contains("used") && (lv > 1 || t.classList.contains("glow")) && KP.toy.nud(t));
    };

    /* ---------- 진행 ---------- */
    let dots = [];
    if (steps.length > 1) {
      const sEl = U.el("div", "hpSteps", steps.map(() => "<i></i>").join(""));
      ov.appendChild(sEl);
      dots = [...sEl.children];
    }
    const askOf = (s) => (T[s] ? T[s].ask : ctx.ACT[s].ask);
    const startStep = () => {
      const s = steps[si];
      if (T[s]) {
        mode = null;
        zone.classList.remove("on", "ask");
        tray.classList.remove("off");
        ctx.hint(() => els[s], si > 0 ? "이제 " + T[s].ask : lv === 3 ? P.seqSay : T[s].ask);
      } else {
        mode = s;
        pats = 0;
        shortHug = 0;
        tray.classList.add("off");
        zone.classList.add("on", "ask");
        ctx.hint(() => zone, ctx.ACT[s].hint);
      }
    };
    const stepDone = async () => {
      if (dots[si]) dots[si].classList.add("on");
      si++;
      ctx.hint(null);
      if (si >= steps.length) return cure();
      await ctx.wait(500);
      if (!live()) return;
      // 말은 이모지 없이 따로 → 👩‍⚕️ 의 이음 글자(U+200D)가 문장 앞에 남지 않아 자연 음성 키와 같은 문장이 됨
      ctx.say("👩‍⚕️ 이제 " + askOf(steps[si]), "이제 " + askOf(steps[si]));
      startStep();
    };
    const careDone = async () => {
      await ctx.wait(900);
      if (!live()) return;
      stepDone();
    };
    /** 도구를 아픈 곳에 댔을 때: 도구 그림이 그 부위에 붙어 움직이고, 인형의 그 부위가 반응 */
    const useTool = async (k) => {
      const t = T[k];
      busy = true;
      ctx.hint(null);
      tray.classList.add("off");
      const nm = spotOf(k);
      const use = U.el("div", "hpUse in", '<img alt="" src="' + IMG + k + '.png">');
      use.style.setProperty("--k", t.k);
      const o = follow(use, nm, 0, 0);
      const drop = (ms) =>
        ctx.after(ms, () => {
          use.classList.add("out");
          ctx.after(450, () => kill(use));
        });
      act.react(nm, 0.03);
      FX.ring(host, pt(nm).x, pt(nm).y, "#fff2b0", ctx, dh * 0.3);
      if (t.fx === "stick") {
        // 반창고: 그 부위에 붙어 남음 (인형을 따라감)
        kill(use);
        stick = U.el("span", "hpStick", '<img alt="" src="' + IMG + "band.png" + '">');
        follow(stick, nm, 0, 0);
        A.sfx("snap");
        if (scrape) kill(scrape);
        ctx.after(300, () => FX.burst(host, pt(nm).x, pt(nm).y, "spark", 6, ctx));
        act.mood("sick");
      } else if (t.fx === "rub") {
        use.classList.add("rub");
        o.dx = k === "tissue" ? 0.04 : 0.03;
        o.dy = k === "tissue" ? 0.06 : -0.02;
        [0, 300, 600, 900, 1200].forEach((w) => ctx.after(w, () => (A.sfx("rub"), act.poke(nm, -0.015, 0.12))));
        if (k === "oint") act.glow(nm, "#ffffff", 0.45, 0.12);
        ctx.after(1300, () => {
          A.sfx("sparkle");
          FX.burst(host, pt(nm).x, pt(nm).y, "dust", 7, ctx);
          if (scrape) scrape.classList.add("better");
          if (P.id === "itch") marks.forEach((m) => m.classList.add("gone"));
          if (k === "tissue") {
            clearMarks();
            FX.float(host, pt("nose").x + dh * 0.2, pt("nose").y, "흥!", "hpFloat", 1200, ctx);
          }
          if (k === "oint") act.glow(nm, "#ffffff", 0, 0.12);
        });
        drop(1500);
      } else if (t.fx === "thermo") {
        // 체온계 끝(그림 왼쪽 아래)이 입에 닿게
        use.classList.add("hold");
        o.dx = 0.11;
        o.dy = -0.1;
        [600, 820].forEach((w) => ctx.after(w, () => FX.sound("beep")));
        ctx.after(820, () => FX.float(host, pt("mouth").x + dh * 0.25, pt("mouth").y - dh * 0.1, "삐빅!", "hpFloat", 1200, ctx));
        ctx.after(900, () => act.glow("forehead", "#ff6b5a", 0.2, 0.2));
        drop(1500);
      } else if (t.fx === "ice") {
        use.classList.add("hold");
        o.dy = -0.05;
        FX.sound("cool");
        ctx.after(300, () => FX.burst(host, pt(nm).x, pt(nm).y, "cool", 8, ctx));
        ctx.after(500, () => {
          act.bump("headTop", 0.012);
          act.glow("headTop", "#ff8fa0", 0.1, 0.1);
        });
        drop(1500);
      } else if (t.fx === "beat") {
        // 청진기: 가슴이 콩닥콩닥 (부위가 부풀었다 들어감) + 하트
        use.classList.add("beat");
        o.dy = 0.02;
        [300, 520, 1000, 1220].forEach((w) =>
          ctx.after(w, () => {
            FX.sound("thump");
            act.poke("chest", 0.035, 0.14);
          })
        );
        [400, 1100].forEach((w) => ctx.after(w, () => FX.hearts(host, pt("chest").x, pt("chest").y, 1, ctx)));
        drop(1600);
      } else if (t.fx === "drink") {
        use.classList.add("tilt");
        o.dx = 0.04;
        o.dy = 0.05;
        act.leanT = 0.4;
        ctx.after(600, () => FX.sound("sip"));
        ctx.after(1200, () => (act.leanT = 0));
        drop(1500);
      } else if (t.fx === "pull") {
        use.classList.add("pull");
        ctx.after(650, () => {
          if (thorn) {
            unfollow(thorn); // 껍데기는 그 자리에 두고 가시만 휙 날아감
            thorn.classList.add("fly");
            ctx.after(800, () => thorn.parentNode && thorn.parentNode.remove());
          }
          A.sfx("pop");
          act.react(nm, 0.04);
        });
        drop(1400);
      } else if (t.fx === "teddy") {
        // 곰 인형: 가슴에 안겨 남음 (두 팔로 안음)
        use.classList.remove("in");
        o.dy = 0.03;
        heldTeddy = true;
        act.hug(true);
        A.sfx("boing");
        ctx.after(300, () => FX.hearts(host, pt("chest").x, pt("chest").y, 3, ctx));
        marks.forEach((m) => (m.style.opacity = "0.4"));
      } else if (t.fx === "blanket") {
        // 담요: 몸을 덮고 쿨쿨
        use.classList.remove("in");
        o.dy = 0.08;
        act.mood("sleep", P.blush);
        act.sick(0.3);
        [200, 800].forEach((w) => ctx.after(w, () => FX.float(host, pt("headTop").x + dh * 0.15, pt("headTop").y, KP.E("💤"), "hpZz", 1900, ctx)));
        A.melody([["E5", 2], ["C5", 2], ["G4", 3]], { beat: 0.22, inst: "soft", vol: 0.18 });
        drop(1700);
        ctx.after(1700, () => act.mood(P.mood, P.blush));
      }
      KP.voice.say(t.done);
      await ctx.wait(1800);
      if (!live()) return;
      busy = false;
      stepDone();
    };
    const cure = async () => {
      tray.classList.add("off");
      clearMarks();
      act.sick(0);
      act.mood("happy");
      act.glow("forehead", "#ffffff", 0);
      act.bump("headTop", 0);
      act.hug(false);
      heldTeddy = false;
      ov.querySelectorAll(".hpUse").forEach((e) => {
        unfollow(e);
        e.classList.add("out");
        ctx.after(450, () => e.parentNode && e.parentNode.remove());
      });
      act.happy();
      bub.innerHTML = '<span class="m">' + KP.E("😊") + "</span><span>고마워요!</span>";
      U.replay(bub, "popIn");
      const p = pt("headTop", 0, -0.1);
      FX.hearts(host, p.x, p.y, 7, ctx);
      A.sfx("good");
      A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.14, inst: "marimba", vol: 0.22, when: 0.3 });
      ctx.after(700, () => act.happy());
      ctx.after(1300, () => act.wave(1.8));
      await Promise.race([ctx.say("😊 다 나았어요! 고마워요, 의사 선생님!"), ctx.wait(4500)]);
      if (!live()) return;
      await ctx.wait(300);
      if (!live()) return;
      bub.innerHTML = '<span class="m">' + KP.E("👋") + "</span><span>안녕!</span>";
      act.wave(1.2);
      leaving = true;
      A.sfx("whoosh");
      await Promise.race([act.jumpTo(offX(-1), seat[1], 0.9, 0.28), ctx.wait(1300)]);
      if (!live()) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      // 말은 자연 음성이 있는 문장으로 (화면 글자는 그대로)
      const ok = await ctx.win({ big, msg: big ? "{부름} 최고의 의사 선생님!" : "친구가 다 나았어요!", say: big ? "{부름} 최고예요!" : U.pick(["참 잘했어요!", "잘했어요!", "멋져요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 문장)
      if (ok && live()) this.next(ctx);
    };

    // 안내
    const intro = U.josa(name, "이/가") + " 아파요! " + P.say + " " + (lv === 1 ? T[P.one].ask : lv === 2 ? "무엇이 필요할까요?" : P.seqSay);
    ctx.say("🏥 " + intro, true, { queue: true }); // 줄 세움: 방금 누른 도구 안내("○○! 끌어서 아픈 곳에 대 줘요!")를 자르지 않게
    // 점검용
    ctx.hpState = () => ({ tok, steps, si, mode, busy, who: name, sym: P.id, painted: act.painted, gl: !!st.gl, off: tray.classList.contains("off"), spot: T[steps[si]] ? spotOf(steps[si]) : null });
    ctx.hpPoint = (nm) => {
      const r = room.getBoundingClientRect(), p = act.anchor(nm);
      return { x: r.left + p.x, y: r.top + p.y };
    };
    ctx.hpBox = () => {
      const r = room.getBoundingClientRect(), b = act.box();
      return { l: r.left + b.l, r: r.left + b.r, t: r.top + b.t, b: r.top + b.b };
    };
    await Promise.race([enter, ctx.wait(1200)]);
    if (!live()) return;
    startStep();
  },
});

;

/* ==== js/games/play/light.js ==== */
/* 초록불 빨간불 — 신호등을 보고 토끼를 당근까지 데려다줘요
   - 초록불일 때 누르면 토끼가 깡총 앞으로 / 빨간불일 때 누르면 깜짝 멈칫 ("빨간불엔 멈춰요!")
   - 뒤로 가는 건 2단계부터 아주 조금, 한 번 멈출 때 한 번만
   - 초록불이 꺼진 뒤 1.8초(2·3단계 1.5초)까지 누른 건 '손이 늦은 것' → 틀림·꾸중 없음. 그 뒤로도 누르면 틀림, 멈춤 신호 한 번에 하나만
     (예전 0.5초: 천천히 누르는 아이가 막 누르는 아이보다 더 많이 틀렸음 — 흉내 시험 tools/out/round3/playa-light-sim.js)
   - 빨간불 내내 잘 참으면 토끼 머리 위에 ⭐
   - 판마다 달라짐(2026-12-25): 받는 간식(당근·쿠키·사과…), 디딤돌 수, 멈추는 자리와 횟수(1~2번), 신호 길이, 길가 친구, 배경 좌우
   - 빨간불 동안: 1초마다 앞쪽 디딤돌이 낮게 '똑·딱', 토끼는 귀 쫑긋 → 잘 참으면 머리 위에 별
   1단계: 신호가 천천히 바뀜 / 2단계: 조금 빨리 / 3단계: 노란불 추가
   - 세로로 긴 화면(폰 세로·태블릿 세로)은 길을 세로로 놓고 아래→위(당근은 맨 위)로 깡총 (.vert)
     — 가로 길은 폰 세로에서 토끼 60px·한 칸 25px 로 움직임이 작게 보였음 */
"use strict";
KP.game({
  id: "light",
  icon: "🚦",
  name: "초록불 빨간불",
  cat: "play",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("light", `
      .lt-scene{flex:1;min-height:0;position:relative;margin:0 12px 8px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;background:#93b665}
      .lt-scene img{-webkit-user-drag:none;user-select:none}
      .lt-bg{position:absolute;max-width:none;transform:scaleX(-1);pointer-events:none}
      .lt-bg.fl{transform:none}
      .lt-haze{position:absolute;inset:0;background:linear-gradient(rgba(255,250,228,.3),rgba(255,250,228,.1) 60%,rgba(255,250,228,0));pointer-events:none}
      /* 점토 흙길: 배경의 모랫길처럼 돌 테두리·풀포기가 있는 그림 (굽기 tools/out/newgames4/rev-A/bake-path.py) */
      .lt-path{position:absolute;pointer-events:none;background:url(assets/light/path-h.webp) 0 0/auto 100% repeat-x}
      .lt-scene.vert .lt-path{background:url(assets/light/path-v.webp) 0 0/100% auto no-repeat}
      /* 폭 0 에 가운데 맞춤: 쌓임 순서를 나눠 기둥은 토끼 뒤, 불빛 상자는 토끼 앞(가려지지 않게) */
      .lt-signal{position:absolute;left:50%;top:3%;width:0;display:flex;flex-direction:column;align-items:center;pointer-events:none}
      .lt-pole,.lt-base{position:relative;z-index:2;flex:0 0 auto}
      .lt-box{position:relative;z-index:6;display:flex;flex-direction:column;gap:clamp(5px,1vh,10px);background:linear-gradient(120deg,#4d5570,#343a50 55%,#2b3044);padding:clamp(7px,1.3vh,13px);border-radius:26px;
        box-shadow:inset 4px 5px 4px rgba(255,255,255,.2),inset -4px -5px 5px rgba(0,0,0,.28),0 7px 0 #1e2232,0 13px 12px rgba(40,50,20,.3)}
      .lt-lamp{width:var(--ls);height:var(--ls);border-radius:50%;background:#1f2333;box-shadow:inset 0 5px 7px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.13);transition:background .15s,box-shadow .15s;position:relative}
      .lt-lamp.r{background:#5a2a33}.lt-lamp.y{background:#5b4a26}.lt-lamp.g{background:#234b38}
      .lt-lamp .face{position:absolute;inset:18%;display:none;font-size:calc(var(--ls)*.6);line-height:1;align-items:center;justify-content:center}
      .lt-lamp.on .face{display:flex}
      .lt-lamp.r.on{background:radial-gradient(circle at 36% 30%,#ffc4c0,#ff3b3b 58%);box-shadow:0 0 0 4px rgba(255,190,180,.75),0 0 30px 12px rgba(255,50,50,.8)}
      .lt-lamp.y.on{background:radial-gradient(circle at 36% 30%,#fff6c4,#ffc21f 58%);box-shadow:0 0 0 4px rgba(255,240,180,.8),0 0 30px 12px rgba(255,197,49,.8)}
      .lt-lamp.g.on{background:radial-gradient(circle at 36% 30%,#d6ffe0,#22d162 58%);box-shadow:0 0 0 4px rgba(200,255,215,.8),0 0 30px 12px rgba(40,225,110,.8)}
      .lt-box.ring{animation:lt-ring .6s}
      @keyframes lt-ring{20%{transform:scale(1.22)}40%{transform:scale(1.14) rotate(-5deg)}65%{transform:scale(1.16) rotate(5deg)}}
      .lt-pole{width:clamp(12px,calc(var(--ls)*.26),20px);height:var(--ph,50px);margin-top:-4px;background:linear-gradient(90deg,#7b829a,#a9b0c5 35%,#5d647c)}
      .lt-base{width:calc(var(--ls)*1.05);height:calc(var(--ls)*.3);margin-top:calc(var(--ls)*-.12);border-radius:50%;background:radial-gradient(ellipse at 40% 25%,#a9b0c5,#666d86);box-shadow:0 5px 0 #474d63,5px 11px 8px rgba(50,60,20,.35)}
      .lt-rab{position:absolute;left:0;top:0;width:calc(var(--rh)*.771);height:var(--rh);z-index:4;transition:left .42s cubic-bezier(.3,.9,.5,1)}
      .lt-sh{position:absolute;left:14%;width:76%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(ellipse,rgba(70,45,15,.5) 35%,rgba(70,45,15,0) 70%)}
      .lt-rabi{position:absolute;inset:0;transform-origin:50% 98%}
      .lt-rabi img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .lt-rab[data-p=stand] .p-stand,.lt-rab[data-p=hop] .p-hop,.lt-rab[data-p=stop] .p-stop,.lt-rab[data-p=wobble] .p-wobble,.lt-rab[data-p=eat] .p-eat,.lt-rab[data-p=cheer] .p-cheer{opacity:1}
      .lt-rab.hop .lt-rabi{animation:lt-hop .45s ease-out}
      @keyframes lt-hop{0%{transform:scale(1.08,.86)}40%{transform:translateY(-20%) scale(.96,1.05)}80%{transform:scale(1.07,.9)}}
      .lt-rab.hop .lt-sh{animation:lt-shs .45s ease-out}
      @keyframes lt-shs{40%{transform:scale(.62);opacity:.5}}
      .lt-rab.idle .lt-rabi{animation:lt-idle 1.6s ease-in-out infinite alternate}
      @keyframes lt-idle{to{transform:scale(1.02,.975)}}
      /* 빨간불 '똑·딱': 귀를 쫑긋 세우며 숨 참기 */
      .lt-rab.tick .lt-rabi{animation:lt-tick .5s ease-out}
      @keyframes lt-tick{25%{transform:scale(1.07,.93)}60%{transform:scale(.95,1.075)}}
      .lt-dot.tock{animation:lt-tock .45s ease-out}
      @keyframes lt-tock{35%{transform:translate(-50%,-22%) scale(1.06,.8)}70%{transform:translate(-50%,-62%) scale(.97,1.06)}}
      /* 길가에서 구경하는 친구 */
      .lt-pal{position:absolute;width:var(--fh);height:var(--fh);z-index:1;pointer-events:none;display:none}
      .lt-pal.on{display:block}
      .lt-pal::before{content:"";position:absolute;left:24%;width:58%;bottom:3%;height:11%;border-radius:50%;background:radial-gradient(ellipse,rgba(50,60,15,.45) 35%,rgba(50,60,15,0) 70%)}
      .lt-pal img{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 92%;animation:lt-idle 1.9s ease-in-out infinite alternate}
      .lt-pal .h,.lt-pal.yay .s{visibility:hidden}
      .lt-pal.yay .h{visibility:visible;animation:lt-yay .5s ease-out 2}
      /* 안고 먹는 간식 (먹는 그림의 당근 자리를 덮음) */
      .lt-held{position:absolute;left:41.5%;top:44%;width:calc(var(--rh)*.45);height:calc(var(--rh)*.45);display:none}
      .lt-rabi .lt-held .e{position:static;opacity:1;display:block}
      .lt-rab[data-p=eat] .lt-held.on{display:block}
      .lt-rab.oops .lt-rabi{animation:lt-oops .55s}
      @keyframes lt-oops{0%{transform:scale(1.08,.9)}30%{transform:translateX(5%) rotate(11deg)}60%{transform:rotate(-8deg)}}
      .lt-rab.yay .lt-rabi{animation:lt-yay .5s ease-out}
      @keyframes lt-yay{0%{transform:scale(1.1,.82)}45%{transform:translateY(-16%) scale(.96,1.06)}80%{transform:scale(1.06,.93)}}
      /* 웃긴 순간: 냠냠할 때마다 볼록볼록 뚱뚱해졌다가 '뿅' 하고 홀쭉해지며 만세 */
      .lt-rab.fat .lt-rabi{animation:lt-fat var(--fat,1.15s) ease-in-out forwards}
      @keyframes lt-fat{0%{transform:scale(.95,1.04)}18%{transform:scale(1.14,.95)}30%{transform:scale(1.07,1)}50%{transform:scale(1.28,.97)}62%{transform:scale(1.2,1.02)}84%,100%{transform:scale(1.46,1.02)}}
      .lt-rab.pyong .lt-rabi{animation:lt-pyong .6s ease-out}
      @keyframes lt-pyong{0%{transform:scale(1.46,1)}25%{transform:translateY(-14%) scale(.72,1.18)}55%{transform:scale(1.14,.88)}78%{transform:scale(.96,1.04)}}
      .lt-crumb{position:absolute;width:calc(var(--rh)*.07);height:calc(var(--rh)*.06);border-radius:45%;background:radial-gradient(circle at 35% 30%,#ffb463,#ef7d22);z-index:5;pointer-events:none;animation:lt-crumb .7s ease-in forwards}
      @keyframes lt-crumb{40%{transform:translate(calc(var(--dx)*.6),-46px) rotate(120deg)}100%{transform:translate(var(--dx),50px) rotate(300deg);opacity:0}}
      .lt-bang{position:absolute;left:50%;bottom:97%;width:calc(var(--rh)*.36);height:calc(var(--rh)*.36);min-width:44px;min-height:44px;margin-left:calc(var(--rh)*-.18);border-radius:50%;background:#fff7e3;box-shadow:0 4px 0 #dcbf90,0 8px 8px rgba(50,60,20,.25);display:flex;align-items:center;justify-content:center;font-size:calc(var(--rh)*.24);line-height:1;pointer-events:none;animation:popBig .3s cubic-bezier(.2,1.6,.4,1)}
      .lt-carrot{position:absolute;width:var(--cs);height:var(--cs);font-size:var(--cs);line-height:1;z-index:3;pointer-events:none}
      .lt-carrot .e{position:relative;width:100%;height:100%;display:block;transform-origin:50% 50%;animation:lt-car 1.2s ease-in-out infinite alternate}
      .lt-carrot::before{content:"";position:absolute;left:12%;right:12%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(ellipse,rgba(70,45,15,.5) 35%,rgba(70,45,15,0) 70%)}
      @keyframes lt-car{from{transform:translateY(-11%) rotate(-47deg)}to{transform:translateY(-11%) rotate(-35deg) scale(1.04)}}
      /* 흙무더기에 심긴 당근 */
      .lt-carrot::after{content:"";position:absolute;left:22%;right:22%;bottom:-3%;height:24%;border-radius:50% 50% 46% 46%;background:radial-gradient(ellipse at 38% 22%,#b9824c,#87572c);box-shadow:0 4px 0 #6b431f}
      .lt-carrot.no::after{display:none}
      .lt-carrot.no .e{animation-name:lt-car2}
      @keyframes lt-car2{from{transform:rotate(-5deg)}to{transform:translateY(-5%) rotate(5deg) scale(1.04)}}
      .lt-carrot.eat{opacity:0;transform:scale(.6);transition:transform .15s,opacity .15s}
      .lt-print{position:absolute;width:calc(var(--rh)*.5);height:calc(var(--rh)*.2);pointer-events:none;z-index:3;animation:lt-print .6s ease-out forwards;
        background:radial-gradient(circle at 18% 65%,#f3dfb8 0 16%,transparent 18%),radial-gradient(circle at 50% 50%,#f8e8c8 0 22%,transparent 24%),radial-gradient(circle at 82% 68%,#f3dfb8 0 14%,transparent 16%)}
      @keyframes lt-print{from{transform:scale(.5);opacity:.95}to{transform:scale(1.35) translateY(-20%);opacity:0}}
      /* 디딤돌 */
      .lt-dot{position:absolute;width:var(--dw);height:calc(var(--dw)*.46);border-radius:50%;background:radial-gradient(ellipse at 38% 28%,#fffaf0,#d8cbb4);box-shadow:0 5px 0 #a8946f,2px 9px 5px rgba(80,55,20,.28);pointer-events:none;transform:translate(-50%,-50%)}
      .lt-dot.done{background:radial-gradient(ellipse at 38% 28%,#fff0ac,#f7c02f);box-shadow:0 5px 0 #c98f1b,2px 9px 5px rgba(80,55,20,.28)}
      .lt-heart{position:absolute;font-size:clamp(34px,4.6vw,54px);line-height:1;pointer-events:none;z-index:5;animation:lt-heart 1.2s ease-out both}
      @keyframes lt-heart{0%{transform:scale(.2);opacity:0}20%{opacity:1}100%{transform:translate(var(--dx),-100px) rotate(40deg) scale(1.1);opacity:0}}
      .lt-go{flex:0 0 auto;align-self:center;margin:0 0 12px;font-size:clamp(26px,3.8vw,36px);display:flex;align-items:center;gap:10px;padding:12px 34px;border-radius:30px;color:#fff;
        background:linear-gradient(160deg,#52cb82,#2aa75c);box-shadow:inset 3px 4px 3px rgba(255,255,255,.35),0 7px 0 #1d8a49;transition:transform .09s;min-height:76px}
      .lt-go:active{transform:translateY(5px) scale(1.02,.94)}
      .lt-go.r{background:linear-gradient(160deg,#ff7d74,#ee4a4a);box-shadow:inset 3px 4px 3px rgba(255,255,255,.35),0 7px 0 #b93434}
      .lt-go.y{background:linear-gradient(160deg,#ffc84a,#f5a313);box-shadow:inset 3px 4px 3px rgba(255,255,255,.4),0 7px 0 #b97c08}
      .lt-go .e{font-size:1.2em}
      .lt-go.g{animation:lt-gogo .7s ease-in-out infinite alternate}
      @keyframes lt-gogo{to{transform:scale(1.06)}}
      .lt-go.r,.lt-go.y{transform:scale(.92)}
      /* 가로 길: 신호등을 눕힘 (큰 토끼가 불빛을 가리지 않게) */
      .lt-scene:not(.vert) .lt-box{flex-direction:row}
      /* 세로 길 (아래 → 위) */
      .lt-scene.vert .lt-signal{left:26%;top:12%}
      .lt-scene.vert .lt-rab{transition:top .42s cubic-bezier(.3,.9,.5,1)}
    `);
    const scene = U.el("div", "lt-scene");
    scene.dataset.tap = "1";
    const im = (f, cls) => '<img class="' + cls + '" src="' + f + '" alt="" draggable="false">';
    scene.innerHTML =
      im("assets/zoo-bg/bg-F-park.jpg", "lt-bg") + '<div class="lt-path"></div><div class="lt-haze"></div>' +
      '<div class="lt-signal"><div class="lt-box"><div class="lt-lamp r"><span class="face">' + KP.E("✋", "flat") + '</span></div><div class="lt-lamp y"><span class="face">' + KP.E("✋", "flat") + '</span></div><div class="lt-lamp g"><span class="face">' + KP.E("🐾", "flat") + "</span></div></div>" +
      '<div class="lt-pole"></div><div class="lt-base"></div></div>';
    const carrot = U.el("div", "lt-carrot", KP.E("🥕"));
    // 점토 토끼 6자세를 겹쳐 두고 data-p 로 하나만 보임 (그림이 오른쪽을 보므로 뒤집지 않음)
    const rab = U.el("div", "lt-rab idle", '<div class="lt-sh"></div><div class="lt-rabi">' + ["stand", "hop", "stop", "wobble", "eat", "cheer"].map((p) => im("assets/light/rabbit-" + p + ".webp", "p-" + p)).join("") + '<div class="lt-held"></div></div>');
    rab.dataset.p = "stand";
    const pal = U.el("div", "lt-pal", '<img class="s" alt="" draggable="false"><img class="h" alt="" draggable="false">');
    scene.append(pal, carrot, rab);
    const go = U.btn(KP.E("🐾", "flat") + "<span>깡충!</span>", "lt-go");
    ctx.body.append(scene, go);
    Object.assign(ctx, { scene, carrot, rab, go, lamps: U.$$(".lt-lamp", scene), signalEl: U.$(".lt-box", scene) });
    // 이름 녹음이 없는 것들이라 "냠냠냠!" 만 말함. 먹는 그림의 당근을 덮을 만큼 둥근 것만 (도넛은 구멍으로 당근이 보여 뺌)
    ctx.SNACKS = ["🍪", "🍎", "🍊", "🍑", "🍅"];
    ctx.PALS = ["bear", "dog", "cat", "pig", "lion", "elephant", "dino"];
    /** 길가 친구: 만세하며 폴짝 */
    ctx.palYay = (ms = 1000) => {
      if (!pal.classList.contains("on")) return;
      const k = (ctx.palK = (ctx.palK || 0) + 1);
      pal.classList.add("yay");
      ctx.after(ms, () => k === ctx.palK && pal.classList.remove("yay"));
    };
    /** 이번 판에 달라지는 것 고르기 (첫 판은 늘 당근·친구 없음) */
    ctx.deal = (lv, first) => {
      const it = first ? "🥕" : U.pick(["🥕", ...ctx.SNACKS].filter((x) => x !== ctx.item));
      ctx.item = it;
      const car = it === "🥕";
      carrot.classList.toggle("no", !car);
      carrot.innerHTML = KP.E(it);
      const held = U.$(".lt-held", rab);
      held.innerHTML = car ? "" : KP.E(it);
      held.classList.toggle("on", !car);
      // 디딤돌: 예전(9·10·11칸)보다 적게, 큼직하게
      ctx.steps = [6, 7, 8][lv - 1] + (first ? 1 : U.rand(2));
      // 멈추는 자리: 한 번 또는 두 번 (마지막은 늘 두 칸 앞까지)
      const last = ctx.steps - 2;
      if (first || U.rand(2)) ctx.stops = [2 + U.rand(last - 1)];
      else {
        const a = 2 + U.rand(last - 3);
        ctx.stops = [a, a + 2 + U.rand(last - a - 1)];
      }
      U.$(".lt-bg", scene).classList.toggle("fl", !first && !U.rand(2));
      const who = first || !U.rand(4) ? "" : U.pick(ctx.PALS.filter((k) => k !== ctx.lastPal));
      ctx.lastPal = who;
      ctx.palK = (ctx.palK || 0) + 1;
      ctx.palSide = U.rand(2);
      pal.className = "lt-pal" + (who ? " on" : "");
      if (who) ["stand", "happy"].forEach((k, i) => (pal.children[i].src = "assets/clay/pose/" + who + "-" + k + ".webp"));
    };
    // 자세 바꾸기: ms 뒤 기본 자세(초록불 = 서기, 멈춤 신호 = 손 내밀고 멈춤)로 돌아감
    ctx.pose = (p, ms, cls) => {
      const k = (ctx.poseK = (ctx.poseK || 0) + 1);
      rab.classList.remove("idle", "tick", "hop", "oops", "yay", "fat", "pyong");
      rab.dataset.p = p;
      if (cls) U.replay(rab, cls);
      if (ms)
        ctx.after(ms, () => {
          if (k !== ctx.poseK) return;
          rab.classList.remove("hop", "oops", "yay", "pyong");
          rab.dataset.p = ctx.basePose || "stand";
          rab.classList.add("idle");
        });
    };

    ctx.size = () => {
      const W = scene.clientWidth,
        H = scene.clientHeight;
      if (!W || !H) return;
      const vert = (ctx.vert = H > W * 1.15),
        low = !vert && H < 300;
      scene.classList.toggle("vert", vert);
      scene.classList.toggle("low", low);
      const path = U.$(".lt-path", scene),
        bg = U.$(".lt-bg", scene),
        css = (k, v) => scene.style.setProperty(k, Math.round(v) + "px");
      // 배경: 그림 속 풀밭 시작(위에서 1/3)을 화면의 정한 높이에 맞춤
      const gy = H * (vert ? 0.13 : 0.3),
        s = Math.max(W / 1600, (H - gy) / 600, gy / 300);
      bg.style.cssText = "width:" + 1600 * s + "px;height:" + 900 * s + "px;left:" + (W - 1600 * s) / 2 + "px;top:" + (gy - 300 * s) + "px";
      const rh = Math.round(vert ? U.clamp(Math.min(W * 0.56, H * 0.32), 84, 380) : U.clamp(Math.min(H * (low ? 0.6 : 0.58), W * 0.24), 84, 350)),
        rw = rh * 0.771,
        cs = rh * 0.62;
      const ls = Math.round(vert ? U.clamp(Math.min(H * (ctx.yellow ? 0.09 : 0.11), W * 0.2), 40, 90) : low ? U.clamp(H * 0.24, 36, 60) : U.clamp(H * 0.14, 36, 100));
      ctx.rh = rh;
      ctx.rw = rw;
      css("--rh", rh);
      css("--ls", ls);
      css("--cs", cs);
      let at; // i 번째 디딤돌 가운데 [x, y]
      if (vert) {
        const pw = Math.round(U.clamp(W * 0.31, 90, 210)),
          pcx = W * 0.7,
          y0 = H - rh * 0.14 - 8,
          y1 = cs * 1.1 + rh * 0.55;
        // 그림에서 모래는 가운데 2/3, 나머지는 돌 테두리
        path.style.cssText = "left:" + Math.round(pcx - pw * 0.75) + "px;width:" + Math.round(pw * 1.5) + "px;top:" + Math.round(cs * 0.4) + "px;height:" + Math.round(H) + "px";
        at = (i) => [pcx, y0 + ((y1 - y0) * i) / ctx.steps];
        css("--dw", Math.min(pw * 0.5, ((y0 - y1) / ctx.steps) * 1.25));
        css("--ph", H * 0.12);
        const fh = Math.min(rh * 0.8, W * 0.44);
        css("--fh", fh);
        pal.style.left = W * 0.25 - fh / 2 + "px";
        pal.style.top = H * 0.9 - fh + "px";
        carrot.style.left = pcx - cs / 2 + "px";
        carrot.style.top = 6 + cs * 0.2 + "px";
      } else {
        const fy = H * (low ? 0.85 : 0.84),
          ph = rh * 0.31,
          x0 = rw * 0.5 + 6,
          x1 = W - rw * 1.28;
        // 그림에서 모래는 높이의 20~80%, 위아래는 돌 테두리
        path.style.cssText = "left:0;right:0;top:" + Math.round(fy - ph * 0.833) + "px;height:" + Math.round(ph * 1.667) + "px";
        at = (i) => [x0 + ((x1 - x0) * i) / ctx.steps, fy];
        css("--dw", Math.min(((x1 - x0) / ctx.steps) * 0.7, rh * 0.5));
        // 기둥은 길 테두리 돌 바로 뒤 풀밭까지
        css("--ph", Math.max(10, fy - ph * 0.66 - ls * 0.1 - H * 0.03 - U.$(".lt-box", scene).offsetHeight));
        const fh = rh * 0.78;
        css("--fh", fh);
        pal.style.left = W * (ctx.palSide ? 0.65 : 0.3) - fh / 2 + "px";
        pal.style.top = fy - ph * 0.72 - fh * 0.94 + "px";
        carrot.style.left = W - rw * 0.44 - cs / 2 + "px";
        carrot.style.top = fy - cs * 0.93 + "px";
      }
      ctx.at = at;
      scene.querySelectorAll(".lt-dot").forEach((d) => d.remove());
      for (let i = 1; i <= ctx.steps; i++) {
        const d = U.el("div", "lt-dot" + (i <= ctx.pos ? " done" : "")),
          q = at(i);
        d.style.left = q[0] + "px";
        d.style.top = q[1] + "px";
        scene.insertBefore(d, carrot);
      }
      ctx.placeRab();
    };
    ctx.placeRab = () => {
      const q = ctx.at(Math.max(0, ctx.pos));
      rab.style.left = q[0] - ctx.rw / 2 + "px";
      rab.style.top = q[1] - ctx.rh * 0.98 + "px";
      U.$$(".lt-dot", scene).forEach((d, i) => d.classList.toggle("done", i < Math.floor(ctx.pos)));
    };
    addEventListener("resize", () => ctx._active && ctx.size());
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const first = ctx.round === 0,
      long = first || (ctx.round + 1) % 3 === 0; // 도착 장면을 길게 보여 줄 판
    ctx.deal(lv, first);
    ctx.skip = null;
    ctx.yellow = lv === 3;
    ctx.pos = 0;
    ctx.lamps[1].style.display = ctx.yellow ? "" : "none";
    ctx.lamps[2].style.display = ""; // 1·2단계 노란불 예고(초록불 자리) 도중 나갔을 때 되돌리기
    ctx.carrot.classList.remove("eat");
    ctx.basePose = "stand";
    ctx.poseK = (ctx.poseK || 0) + 1;
    ctx.rab.className = "lt-rab idle";
    ctx.rab.dataset.p = "stand";
    ctx.scene.querySelectorAll(".lt-bang,.lt-print,.lt-heart,.lt-crumb").forEach((e) => e.remove()); // 도중에 나가면 👍·✋ 가 토끼 머리 위에 남던 것
    ctx.size();
    let sig = "r",
      done = false,
      lastTalk = 0,
      started = false, // 첫 초록불 전(준비 시간)에는 눌러도 틀림 아님
      sawRed = false, // 이번 판에 초록불 → 빨간불을 겪었나
      redMiss = 0, // 이번 판 멈춤 신호를 어긴 횟수 (첫 번째는 가볍게)
      badStop = false, // 이번 멈춤(노란불+빨간불)에서 이미 틀림을 셌나 — 멈춤 한 번에 한 번만
      lastHop = 0;
    const DUR = { g: [3.4, 3.2, 2.8][lv - 1], y: 1.3, r: [2.6, 2.6, 2.5][lv - 1] };
    const LATE = [1800, 1500, 1500][lv - 1]; // 초록불이 꺼진 뒤 이만큼은 '손이 늦은 것' (3~4세는 보고·듣고 멈추는 데 1초 넘게 걸림)
    let offAt = 0; // 초록불이 꺼진 시각 (노란불을 거쳐도 그대로)
    /* 빨간불 '똑·딱': 1초마다 앞쪽 디딤돌이 차례로 눌리고 토끼는 귀 쫑긋 (낮고 느린 소리 — 누르라는 신호로 들리지 않게) */
    let tickT = 0,
      tickN = 0,
      gAt = 0, // 초록불이 켜진 시각
      sigSayAt = 0; // 신호 말을 마지막으로 시작한 때 (안내 말이 바로 덮지 않게)
    const tick = () => {
      if (done || sig === "g") return;
      const ds = U.$$(".lt-dot", ctx.scene),
        left = ctx.steps - Math.floor(ctx.pos);
      const d = ds[Math.floor(ctx.pos) + (tickN % Math.max(1, left))];
      if (d) U.replay(d, "tock");
      A.note(tickN++ % 2 ? "C3" : "G3", { inst: "marimba", dur: 0.18, vol: 0.2 });
      if (ctx.rab.classList.contains("idle")) {
        U.replay(ctx.rab, "tick");
        ctx.after(500, () => ctx.rab.classList.remove("tick"));
      }
      tickT = ctx.after(1000, tick);
    };
    const setSig = (s, speak = true) => {
      if (sig === "g" && s !== "g") {
        offAt = performance.now();
        badStop = false;
      } else if (s === "g" && started && sawRed && !badStop) waited();
      sig = s;
      if (s === "g") gAt = performance.now();
      if (s === "r" && started) {
        sawRed = true;
        ctx.stops = ctx.stops.filter((x) => x > ctx.pos + 1); // 저절로 멈췄으면 바로 앞 멈춤은 뺌
        ctx.cancel(tickT);
        tickN = 0;
        tickT = ctx.after(800, tick);
      }
      // 멈춤 신호면 토끼도 두 손 내밀고 멈춤 (뛰거나 휘청이는 중이면 끝난 뒤)
      ctx.basePose = s === "g" || !started ? "stand" : "stop";
      if (ctx.rab.classList.contains("idle")) ctx.rab.dataset.p = ctx.basePose;
      ctx.lamps.forEach((l) => l.classList.toggle("on", l.classList.contains(s)));
      ctx.go.className = "lt-go " + s;
      const ic = s === "g" ? "🐾" : "✋"; // 글자를 못 읽어도 알게 그림도 바꿈
      if (ctx.goIc !== ic) {
        ctx.goIc = ic;
        ctx.go.firstElementChild.outerHTML = KP.E(ic, "flat");
      }
      ctx.go.querySelector("span").textContent = s === "g" ? "깡충!" : s === "y" ? "기다려" : "멈춰!";
      if (!speak) return;
      sigSayAt = performance.now();
      if (s === "g") {
        A.note("C5", { inst: "bell", dur: 0.3, vol: 0.2 });
        A.note("G5", { inst: "bell", dur: 0.4, vol: 0.2, when: 0.12 });
        KP.voice.say("초록불! 깡충깡충!", { queue: true }); // 줄 세움: 시작 안내·"빨간불! 멈춰요!"·"초록불 기다려요"를 자르지 않게 (놀이는 멈추지 않음)
      } else if (s === "y") {
        A.note("E5", { inst: "bell", dur: 0.3, vol: 0.16 });
        KP.voice.say("노란불!", { queue: true }); // 줄 세움: 3단계는 초록불이 짧아 "초록불! 깡충깡충!" 끝을 잘랐음 (빨간불 말은 바로 나옴) // 노란불은 1.3초뿐이라 "기다려요"까지 말하면 늘 중간에 잘렸음 (글자는 단추에 "기다려")
      } else {
        A.note("G4", { inst: "bell", dur: 0.3, vol: 0.18 });
        A.note("C4", { inst: "bell", dur: 0.4, vol: 0.18, when: 0.12 });
        KP.voice.say("빨간불! 멈춰요!");
      }
    };
    // 멈춤 신호 동안 잘 참았어요 → ⭐ (말은 '초록불!'과 겹치지 않게 소리만)
    const waited = () => {
      const b = U.el("div", "lt-bang", KP.E("⭐"));
      ctx.pose("cheer", 800, "yay");
      ctx.palYay();
      ctx.rab.appendChild(b);
      ctx.after(1100, () => b.remove());
      A.note("E6", { inst: "bell", dur: 0.3, vol: 0.14, when: 0.24 });
    };
    const cycle = () => {
      if (done) return;
      const nextS = sig === "g" ? (ctx.yellow ? "y" : "r") : sig === "y" ? "r" : "g";
      setSig(nextS);
      ctx.sigT = ctx.after(DUR[nextS] * 1000 * U.randf(0.8, 1.25), cycle);
    };
    if (first) ctx.say("초록불일 때만 깡총! 빨간불엔 멈춰요 🚦");
    else ctx.say("초록불이 켜지면 눌러요! 🚦");
    setSig("r", false);
    ctx.after(first ? 2600 : U.randf(2000, 2600), () => {
      started = true;
      setSig("g");
      ctx.sigT = ctx.after(DUR.g * 1000 * U.randf(0.8, 1.25), cycle);
    });

    const hop = () => {
      if (done && ctx.skip) return ctx.skip();
      if (done || KP.celebrating) return;
      const rab = ctx.rab;
      // 깡총 최소 간격: 연타해도 한 번에 너무 멀리 가지 않게 (1·2단계 0.38초, 3단계 0.32초)
      const now0 = performance.now();
      if (sig === "g" && now0 - lastHop < (lv === 3 ? 320 : 380)) return;
      if (sig === "g") {
        lastHop = now0;
        ctx.pos = Math.min(ctx.steps, Math.floor(ctx.pos) + 1);
        ctx.pose("hop", 430, "hop");
        ctx.placeRab();
        A.tone(380 + ctx.pos * 40, { to: 760 + ctx.pos * 50, dur: 0.16, vol: 0.12, type: "triangle" });
        A.note(A.SCALE[Math.min(ctx.pos - 1, 11)], { inst: "marimba", dur: 0.3, vol: 0.18, when: 0.12 });
        // 폴짝 뛴 자리에 흙먼지
        const pr = U.el("div", "lt-print"),
          q = ctx.at(ctx.pos - 1);
        pr.style.left = q[0] - ctx.rh * 0.25 + "px";
        pr.style.top = q[1] - ctx.rh * 0.14 + "px";
        ctx.scene.insertBefore(pr, ctx.carrot);
        ctx.after(650, () => pr.remove());
        if (ctx.pos >= ctx.steps) arrive();
        // 이번 판에 정해 둔 자리까지 오면 신호를 바꿔 '멈추기'를 꼭 겪게 (늦어도 간식 두 칸 앞)
        else if (ctx.stops.length && ctx.pos >= ctx.stops[0]) {
          ctx.stops.shift();
          ctx.cancel(ctx.sigT);
          // 초록불이 켜진 지 1.7초는 지나야 바꿈 — 빨리 누르는 아이는 "초록불! 깡총깡총!" 이 끝나기 전에 "빨간불!" 이 덮었음 (그 안에는 도착 못 함: 가장 짧은 길 6칸 × 0.38초)
          ctx.sigT = ctx.after(Math.max(350, 1700 - (now0 - gAt)), () => {
            if (done || sig !== "g") return;
            if (ctx.yellow) {
              // 3단계: 원래 노란불이 있음 → 노란불(1.3초)이 예고
              setSig("y");
              ctx.sigT = ctx.after(DUR.y * 1000 * U.randf(0.9, 1.1), cycle);
              return;
            }
            // 1·2단계: 노란불 칸이 없으므로 초록불 자리에 노란불을 0.6초 켜서 예고 (신호등 크기는 그대로)
            ctx.lamps[2].style.display = "none";
            ctx.lamps[1].style.display = "";
            setSig("y", false);
            A.note("E5", { inst: "bell", dur: 0.3, vol: 0.16 });
            ctx.sigT = ctx.after(600, () => {
              ctx.lamps[1].style.display = "none";
              ctx.lamps[2].style.display = "";
              if (done) return;
              setSig("r");
              ctx.sigT = ctx.after(DUR.r * 1000 * U.randf(0.8, 1.25), cycle);
            });
          });
        }
      } else if (!started) {
        // 시작 전 빨간불: 틀림 아님 — 살짝 멈칫하고 "초록불 기다려요"만
        ctx.pose("wobble", 560, "oops");
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
        const now = Date.now();
        if (now - lastTalk > 2200) {
          lastTalk = now;
          KP.voice.say("초록불 기다려요");
        }
      } else if (badStop || now0 - offAt < LATE) {
        // 손이 신호보다 늦었을 뿐이거나, 이번 멈춤에서 이미 알려 줌 → 멈칫만 (틀림·말·뒤로 밀림 없음)
        if (badStop) ctx.noStar(); // 알려 줬는데도 계속 누름 = 안 멈추고 연타 → 이번 판 열쇠 별만 없음
        ctx.pose("wobble", 560, "oops");
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
      } else {
        // 빨간불/노란불에 계속 누름 — 깜짝 멈칫
        badStop = true;
        ctx.pose("wobble", 560, "oops");
        U.replay(ctx.signalEl, "ring"); // 왜 멈췄는지: 신호등이 흔들흔들
        const b = U.el("div", "lt-bang", KP.E("✋", "flat"));
        rab.appendChild(b);
        ctx.after(1100, () => b.remove());
        A.tone(700, { to: 500, dur: 0.15, vol: 0.1, type: "triangle" });
        if (sig === "r" && lv >= 2 && ctx.pos > 0) {
          ctx.pos = Math.max(0, ctx.pos - 0.35);
          ctx.after(250, ctx.placeRab);
        }
        // 판마다 첫 번째는 가벼운 실수(배우는 중), 그다음부터 틀림
        redMiss++;
        ctx.miss(null, sig === "r" ? "빨간불엔 멈춰요!" : "노란불엔 기다려요!", { soft: redMiss === 1 });
      }
    };
    ctx.onHop = hop;
    if (!ctx.bound) {
      ctx.bound = true;
      ctx.fast(ctx.scene, () => ctx.onHop());
      ctx.fast(ctx.go, (e) => {
        e.stopPropagation();
        U.replay(ctx.go, "pop");
        ctx.onHop();
      });
    }
    const arrive = async () => {
      done = true;
      ctx.cancel(ctx.sigT);
      ctx.hint(null);
      ctx.carrot.classList.add("eat");
      const car = ctx.item === "🥕";
      KP.voice.say(car ? "당근 도착! 냠냠냠!" : "냠냠냠!");
      ctx.palYay(1800);
      // 마지막 폴짝이 끝나면 간식을 안고 냠냠 (한 입마다 볼록) → 뿅! 홀쭉해지며 만세. 보통 판은 두 입에 짧게
      const q = ctx.at(ctx.steps),
        bites = long ? 3 : 2,
        t1 = long ? 1480 : 1020,
        rd = ctx.round,
        live = () => done && ctx.round === rd;
      ctx.rab.style.setProperty("--fat", long ? "1.15s" : ".72s");
      ctx.after(300, () => live() && ctx.pose("eat", 0, "fat"));
      for (let i = 0; i < bites; i++) {
        A.noise({ dur: 0.08, vol: 0.12, hp: 1800, when: 0.42 + i * 0.32 });
        ctx.after(420 + i * 320, () => {
          if (!live()) return;
          for (let k = 0; k < 2; k++) {
            const c = U.el("div", "lt-crumb");
            c.style.cssText = "left:" + (q[0] + ctx.rw * 0.05) + "px;top:" + (q[1] - ctx.rh * 0.42) + "px;--dx:" + (k ? 1 : -1) * U.randf(40, 90) + "px";
            ctx.scene.appendChild(c);
            ctx.after(720, () => c.remove());
          }
        });
      }
      ctx.after(t1, () => {
        if (!live()) return;
        A.sfx("boing");
        ctx.pose("cheer", 0, "pyong");
        for (let i = 0; i < 3; i++) {
          const h = U.el("div", "lt-heart", KP.E("⭐"));
          h.style.cssText = "left:" + (q[0] + (i - 1) * ctx.rw * 0.3 - 20) + "px;top:" + (q[1] - ctx.rh * 0.9) + "px;--dx:" + (i - 1) * 60 + "px;animation-delay:" + i * 0.08 + "s";
          ctx.scene.appendChild(h);
          ctx.after(1450, () => h.remove());
        }
      });
      ctx.score.add();
      // 다 보기 전에 콕 누르면 건너뜀 (연타하던 손가락에 바로 넘어가지 않게 0.9초 뒤부터)
      await new Promise((res) => {
        ctx.after(t1 + 570, res);
        ctx.after(900, () => (ctx.skip = res));
      });
      ctx.skip = null;
      for (let i = 0; i < 20 && KP.voice.busy(); i++) await ctx.wait(80); // "당근 도착! 냠냠냠!" 을 다 말한 뒤에 축하 (말이 2.4초쯤이라 0.96초로는 모자랐음 → 최대 1.6초)
      if (!live()) return;
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 신호등 박사!" : U.pick(["잘 기다렸어요!", "잘 기다렸어요!", "참 잘했어요!", "최고예요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 문장)
      if (ok) this.next(ctx);
    };
    // 신호 말이 막 나온 참(0.6초 안)이면 이번 안내는 건너뜀 — 안내 말이 "초록불! 깡충깡충!"을 시작하자마자 잘랐음
    ctx.hint(() => (performance.now() - sigSayAt < 600 ? null : sig === "g" ? ctx.go : ctx.signalEl), "초록불이 켜지면 눌러요!");
  },
});

;

/* ==== js/games/play/mole.js ==== */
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

;

/* ==== js/games/play/peekaboo.js ==== */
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

;

/* ==== js/games/play/potty.js ==== */
/* 응가 끙끙 화장실 — 점토 화장실에서 아이가 칠한 3D 인형 친구(없으면 기본 인형)가 혼자 화장실 가기
   - 꼼지락 신호(인형이 들썩들썩) → 장면 속 물건 고르기(변기 / 창가 쿠키 / 곰인형, 보기 3개) → 변기 앞으로 걸어감
   - 순서(장면 속 물건을 직접 눌러요): 친구(바지 내리기) → 변기(뚜껑이 열리고 폴짝 앉기) → 끙끙(친구를 콕콕) → 휴지걸이(휴지 쭉)
     → 친구(내려와서 바지 올리기) → 변기 물 내림 손잡이(물 소용돌이) → 세면대(걸어가서 손 씻기 — 손 씻기 놀이의 세면대·손 장면을 짧게)
   - 바지 내리기: 바지(점토 소품)가 발목까지 쭉 내려가 쭈글쭈글 모임(납작·넓게·주름) → 걸을 때·앉아 있을 때도 발목을 따라감 → 일어나서 다시 허리로
   - 앉기: 인형 자세는 그대로, 엉덩이가 변기 시트 높이에 오게 들어 올리고 변기 앞에 둠 → 윗몸은 시트 위로 다 보이고 다리·발목 바지는 변기 앞면 앞으로 내려옴
     (예전엔 앞가림이 허리 아래를 가려 변기에 빠진 것처럼 보였음 — 앞가림은 쓰지 않음). 앉아 있는 동안 시트 구멍은 물빛 대신 그늘색
   - 뚜껑은 배경 그림에서 닫혀 있어 → 변기에 가면 캔버스로 연 모습(세운 뚜껑·변기 시트·물)을 덮어 그림. 물 내림 소용돌이도 여기
   - 세로 화면(폰·태블릿 세로)은 배경이 양옆으로 잘려서 → 카메라가 친구를 따라 옆으로 이동(focusP 를 바꾸고 무대 다시 맞춤)
   - 판마다 응가 / 쉬 번갈아(끙끙 ↔ 쪼르르), 헷갈리는 물건도 쿠키·사과 / 곰인형·공·자동차로 바뀜
   - 위쪽 '순서 그림 줄'(실제 화장실에 붙이는 그림처럼): 끝난 것 체크, 지금 할 것 크게. 3단계는 해낸 것만 채워짐. 누르면 지금 할 일을 알려 줌
   - 틀림으로 세지 않는 누름 (2026-12: 틀림 17 : 이김 7 의 까닭 — 잘하고 있는 아이의 누름이 틀림으로 세어지고 단계가 내려갔음):
     친구를 콕(언제든 반응만) · 바지 전에 변기(뚜껑이 들썩 + "먼저 바지를 내려요!") · 물 내릴 때 변기(손잡이와 같게) · 쿠키/곰인형 연타(판마다 한 번만 셈)
   - 지저분한 그림·말 없음 ('퐁당!', '시원하다!' 정도). 단계: 1 순서 안내(할 물건이 반짝) → 2 '다음엔 뭘 할까요?' → 3 혼자서. 시간 제한 없음
   공용: _shared/clay-stage.js · doll-actor.js · play-feedback.js · play/_care.js(순서·문지르기 판·표면 마스크) */
"use strict";
KP.game({
  id: "potty",
  icon: "🚽",
  name: "응가 끙끙 화장실",
  cat: "play",
  levels: 3,
  hardMiss: 3, // 한 판에 순서를 여섯 번 고름 (한두 번 헷갈린 것은 괜찮음)
  score: "🧻",
  setup(ctx) {
    const U = KP.u;
    const IMG = (ctx.IMG = "assets/play-clay/potty/");
    const HW = (ctx.HW = "assets/play-clay/handwash/");
    KP.care.css();
    KP.css("potty", `
      .pt-scene{background:#e9e2cf}
      .pt-back{position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none}
      .pt-pants{position:absolute;left:0;top:0;z-index:1;pointer-events:none;will-change:transform;transform-origin:0 0}
      .pt-pants img{width:100%;height:100%;object-fit:fill;display:block;filter:drop-shadow(0 3px 3px rgba(60,40,20,.25))}
      /* 발목에 모인 바지의 주름 (바지 모양으로 잘라 겹침) */
      .pt-pants::after{content:"";position:absolute;inset:0;opacity:var(--wr,0);pointer-events:none;
        background:repeating-linear-gradient(171deg,rgba(255,255,255,0) 0 8%,rgba(255,255,255,.32) 10%,rgba(30,80,140,.36) 13%,rgba(30,80,140,0) 17%),
          repeating-linear-gradient(189deg,rgba(30,80,140,0) 0 11%,rgba(30,80,140,.22) 14%,rgba(30,80,140,0) 18%);
        -webkit-mask:url(assets/play-clay/potty/pants.png) center/100% 100% no-repeat;mask:url(assets/play-clay/potty/pants.png) center/100% 100% no-repeat}
      .pt-hit{position:absolute;left:0;top:0;z-index:6;border-radius:40%;touch-action:manipulation;cursor:pointer}
      /* 누를 곳 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .pt-hit::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 7px rgba(255,205,40,.75);background:rgba(255,240,170,.2)}
      .pt-hit.glow{animation:none}
      .pt-hit.glow::after{animation:pt-ring 1.1s ease-in-out infinite alternate}
      @keyframes pt-ring{to{opacity:1}}
      .pt-doll.glow{border-radius:45%}
      .pt-obj{position:absolute;left:0;top:0;z-index:6;touch-action:manipulation;cursor:pointer;transition:opacity .4s,transform .3s}
      .pt-obj img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 5px 4px rgba(60,40,20,.3))}
      .pt-obj.glow img{animation:pt-glowF 1.1s ease-in-out infinite alternate}
      @keyframes pt-glowF{from{filter:drop-shadow(0 5px 4px rgba(60,40,20,.3))}to{filter:drop-shadow(0 0 9px rgba(255,205,40,1)) drop-shadow(0 0 3px #fff)}}
      .pt-obj.away{opacity:0;pointer-events:none}
      .pt-teddy{z-index:7}
      .pt-lever{z-index:5;pointer-events:none;transform-origin:72% 52%;transition:transform .25s cubic-bezier(.3,1.5,.5,1)}
      .pt-lever img{transform:scaleX(-1);clip-path:inset(0 0 21% 0)}
      /* 순서 그림 줄: 바지 내리기(아래로 치우쳐 쭈글)·올리기(위로) */
      .kc-seq .pt-dn{transform:translateY(18%) scaleY(.6)}
      .kc-seq .pt-up{transform:translateY(-6%)}
      .kc-seq .pt-lv{transform:scaleX(-1) scale(1.1)}
      .pt-lever.down{transform:rotate(-38deg)}
      .pt-lever.glow img{animation:pt-glowL 1.1s ease-in-out infinite alternate}
      @keyframes pt-glowL{from{filter:drop-shadow(0 4px 3px rgba(60,40,20,.3))}to{filter:drop-shadow(0 0 8px rgba(255,205,40,1)) drop-shadow(0 0 3px #fff)}}
      /* 폰: 창턱이 화면 밖이라 창턱 대신 벽 선반 (쿠키·사과가 허공에 뜨거나 잘려 안 보이지 않게) */
      .pt-shelf{position:absolute;left:0;top:0;z-index:0;pointer-events:none;border-radius:9px 9px 12px 12px/45% 45% 60% 60%;
        background:linear-gradient(#fbf0da,#efdcba 38%,#d3b88c);box-shadow:0 7px 7px rgba(80,60,30,.3),inset 0 2px 1px rgba(255,255,255,.6)}
      .pt-shelf::before,.pt-shelf::after{content:"";position:absolute;top:86%;width:13%;height:75%;border-radius:0 0 45% 45%;background:linear-gradient(90deg,#e6d0a8,#cbb084);z-index:-1}
      .pt-shelf::before{left:14%}
      .pt-shelf::after{right:14%}
      .pt-strip{position:absolute;left:0;top:0;z-index:4;pointer-events:none;transform-origin:50% 0;transform:scaleY(0);border-radius:0 0 18% 18%/0 0 8% 8%;
        background:repeating-linear-gradient(180deg,transparent 0 31%,rgba(170,155,130,.35) 31% 32.5%),linear-gradient(90deg,#efe9dc,#fffdf7 30%,#fbf6ec 70%,#e6dfd0);
        box-shadow:0 3px 4px rgba(60,40,20,.2);transition:transform .45s ease-out,opacity .4s}
      .pt-strip.on{transform:scaleY(1)}
      .pt-strip.fly{opacity:0;transition:transform .55s ease-in,opacity .55s}
      .pt-load{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9;background:rgba(255,250,240,.9);border-radius:999px;padding:.4em 1em;font-size:22px}
      /* 손 씻기 (세면대 가까이 보기) */
      .pt-wash{position:absolute;inset:0;z-index:8;opacity:0;pointer-events:none;transition:opacity .35s;background:#cfe6cf;overflow:hidden;border-radius:inherit}
      .pt-wash.on{opacity:1;pointer-events:auto}
      .pt-wtap{position:absolute;left:0;top:0;z-index:3;pointer-events:none;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
      .pt-wtap img{width:100%;height:100%;display:block}
      .pt-wash.water .pt-wtap{transform:rotate(-36deg)}
      .pt-wstream{position:absolute;left:0;top:0;z-index:3;pointer-events:none;transform-origin:50% 0;transform:scaleY(0);opacity:0;transition:transform .3s ease-in,opacity .2s;
        border-radius:45% 45% 40% 40%/6% 6% 5% 5%;
        background:linear-gradient(90deg,rgba(140,200,250,.35),rgba(215,240,255,.85) 28%,rgba(255,255,255,.95) 40%,rgba(180,222,252,.7) 62%,rgba(120,185,240,.4));
        -webkit-mask-image:linear-gradient(#000 82%,transparent);mask-image:linear-gradient(#000 82%,transparent)}
      .pt-wash.water .pt-wstream{transform:scaleY(1);opacity:1}
      .pt-whands{position:absolute;left:0;top:0;z-index:4;pointer-events:none}
      .pt-whands img{width:100%;height:100%;display:block;filter:drop-shadow(0 8px 8px rgba(60,40,20,.25))}
      .pt-wash .pt-hit{z-index:6}
      .pt-wash.rubbing .pt-hit{pointer-events:none}
    `);
    const scene = (ctx.scene = U.el("div", "kc-scene pt-scene"));
    ctx.body.appendChild(scene);
    const mk = (cls, html = "", tag = "div", host = scene) => {
      const e = U.el(tag, cls, html);
      host.appendChild(e);
      return e;
    };
    // 무대(clay-stage) 층 사이에 끼울 것: 뒤 캔버스(배경 바로 위) · 바지(3D 위, 앞가림 아래) — makeStage 에서 제자리로 옮김
    ctx.back = mk("pt-back", "", "canvas");
    ctx.shelf = mk("pt-shelf");
    ctx.shelf.hidden = true;
    ctx.pants = mk("pt-pants", '<img alt="" src="' + IMG + 'pants.png">');
    ctx.strip = mk("pt-strip");
    ctx.lever = mk("pt-obj pt-lever", '<img alt="" draggable="false" src="' + IMG + 'lever.png">');
    ctx.cookie = mk("pt-obj pt-cookie", '<img alt="" draggable="false" src="' + IMG + 'cookie.png">');
    ctx.teddy = mk("pt-obj pt-teddy", '<img alt="" draggable="false" src="' + IMG + 'teddy.png">');
    ctx.cookie.setAttribute("aria-label", "쿠키");
    ctx.teddy.setAttribute("aria-label", "곰 인형");
    // 헷갈리는 물건 바꾸기 (창턱 / 바닥) — 그림이 아직 없으면 이모지
    ctx.LURE = {
      cookie: [["cookie.png"], ["apple.webp", "🍎"]],
      teddy: [["teddy.png"], ["ball.webp", "⚽"], ["car.webp", "🚗"]],
    };
    ctx.setLure = (k, i) => {
      const [f, em] = ctx.LURE[k][i % ctx.LURE[k].length], el = ctx[k];
      if (el._lure === f) return;
      el._lure = f;
      el.innerHTML = "";
      if (el._noArt && el._noArt[f]) return void (el.innerHTML = KP.E(em));
      const im = new Image();
      im.alt = "";
      im.draggable = false;
      if (em)
        im.addEventListener("error", () => {
          (el._noArt = el._noArt || {})[f] = 1;
          if (el._lure === f) el.innerHTML = KP.E(em);
        });
      im.src = IMG + f;
      el.appendChild(im);
    };
    ctx.hit = {};
    for (const [k, label] of [["toilet", "변기"], ["paper", "휴지"], ["flush", "물 내림 손잡이"], ["sink", "세면대"], ["doll", "친구"]]) {
      ctx.hit[k] = mk("pt-hit pt-" + k);
      ctx.hit[k].setAttribute("aria-label", label);
    }
    ctx.S = KP.care.surface(ctx, scene, { pass: true }); // 반짝이·물방울
    // 벽·바닥을 눌러도 반응 (변기·휴지·세면대·친구는 스스로 반응, 손 씻기 가까이 보기 중에는 쉼)
    KP.toy.poke(ctx, scene, { skip: ".pt-hit,.pt-obj,.pt-wash,.kc-seq,.kc-ask,.kc-tb,button", off: () => ctx.S.on || (ctx.W2 && ctx.W2.on) });
    ctx.fast(ctx.hit.doll, () => ctx.onKid && ctx.onKid());
    // 손 씻기 가까이 보기
    const ov = (ctx.wash = mk("pt-wash"));
    ctx.wTaps = [mk("pt-wtap", '<img alt="" src="' + HW + 'tap-blue.png">', "div", ov), mk("pt-wtap", '<img alt="" src="' + HW + 'tap-pink.png">', "div", ov)];
    ctx.wStream = mk("pt-wstream", "", "div", ov);
    ctx.wHands = mk("pt-whands", '<img alt="" draggable="false" src="' + HW + 'palms.png">', "div", ov);
    ctx.wF = { x: 0, y: 0, w: 1, h: 1 };
    ctx.W2 = KP.care.surface(ctx, ov, { frame: () => ctx.wF, pass: true });
    ctx.W2.radius = 0.09;
    ctx.wFaucet = mk("pt-hit pt-wfaucet", "", "div", ov);
    ctx.wFaucet.setAttribute("aria-label", "수도꼭지");
    ctx.wFaucet.addEventListener("click", () => ctx.onFaucet && ctx.onFaucet());
    ctx.HWBG = { file: HW + "bg.jpg", img: [1600, 900], vh: 0.2, near: 0.2, fov: 34, focus: [0.52, 0.56], focusP: [0.525, 0.62], zoomP: (w, h) => (w / h > 0.7 ? 1.25 : 1) };
    ctx.TAPBOX = [
      [0.3586, 0.3936, 0.0833, 0.1489],
      [0.5446, 0.3936, 0.0833, 0.1489],
    ];

    // 화장실 배경 (1600×900): 왼쪽 변기+발판, 가운데 빈 바닥, 오른쪽 세면대. 세로 화면은 focusP 를 바꿔 따라감
    ctx.BG = {
      file: IMG + "bg.jpg", img: [1600, 900], vh: 0.35, near: 0.2, fov: 34,
      focus: [0.5, 0.56], focusP: [0.26, 0.6], sun: [0.3, 1, 0.8], sunCol: "#fff4e6",
    };
    // 그림 좌표(0~1)
    ctx.P = {
      lid: [0.1866, 0.5433, 0.0884, 0.0412], // 뚜껑 타원 (가운데 u,v · 반지름 u,v)
      lever: [0.0706, 0.4144],
      start: [0.5, 0.92], startP: [0.36, 0.92], front: [0.29, 0.94], seat: [0.1866, 0.775], sitAt: [0.19, 0.8], hip: 0.55, mid: [0.63, 0.92], sink: [0.83, 0.93],
      boxes: { toilet: [0.04, 0.33, 0.28, 0.66], flush: [0.025, 0.36, 0.11, 0.47], paper: [0.256, 0.333, 0.338, 0.5], sink: [0.735, 0.31, 0.95, 0.58] },
      strip: [0.2956, 0.49, 0.05], // 휴지 끝 (가운데 u, 위 v, 폭 u)
      cookieP: [0.353, 0.262, 0.062], // 폰 세로: 휴지걸이 위쪽 벽 선반
      cookieL: [0.682, 0.5, 0.062], // 폰 가로: 창문과 세면대 사이 벽 선반 (창턱은 화면 위로 잘림)
      cookie: [0.415, 0.295, 0.072], teddy: [0.1, 0.9, 0.055], // 가운데 u · 바닥 v · 폭 u (쿠키는 창턱, 곰인형은 변기 왼쪽 앞 바닥)
    };
    ctx.token = 0;
  },

  /* ---------- 무대 · 인형 (목욕·병원과 같은 방식) ---------- */
  async makeStage(ctx) {
    const CS = KP.clayStage;
    this.dropStage(ctx);
    const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
    const slow = KP.store.get("potty:flat", null);
    let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
    if (!flat) {
      try {
        await CS.load();
      } catch (e) {
        flat = true;
      }
    }
    if (!ctx._active || tok !== ctx._stTok) return null;
    let st;
    const opt = {
      flat,
      qKey: "play3d:q",
      onLost: () => ctx._active && ctx.st === st && this.start(ctx, true),
      onSlow: () => {
        if (!ctx._active || ctx.st !== st) return;
        KP.store.set("potty:flat", { t: Date.now() });
        KP.toast("기기가 바빠서 그림으로 바꿨어요");
        this.start(ctx, true);
      },
    };
    ctx.BG.focusP = [0.26, 0.6];
    try {
      st = CS.create(ctx.scene, ctx.BG, opt);
    } catch (e) {
      opt.flat = true;
      st = CS.create(ctx.scene, ctx.BG, opt);
    }
    // 층 순서: 배경 → 뒤 캔버스(연 뚜껑) → [그림 인형] → 3D → 바지 → …
    st.bgEl.after(ctx.back, ctx.shelf);
    st.frontEl.before(ctx.pants);
    ctx.st = st;
    return st;
  },
  dropStage(ctx) {
    ctx.track = null;
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
  },
  pickDoll(ctx) {
    const U = KP.u, D = KP.DOLL;
    const list = ctx.dolls || [];
    if (list.length) {
      const c = list.length > 1 ? list.filter((x) => x.id !== ctx.lastDoll) : list;
      const it = U.pick(c);
      ctx.lastDoll = it.id;
      return { item: it };
    }
    const sp = U.pick(D.ORDER.filter((s) => s !== ctx.lastDoll));
    ctx.lastDoll = sp;
    return { species: sp };
  },
  async start(ctx, again) {
    if (!again) {
      ctx.round = 0;
      ctx.turn = KP.care.turn("potty"); // 지난번에 이어지는 차례 (응가/쉬 …)
    }
    const tok = ++ctx.token;
    ctx.scene.querySelectorAll(".pt-load").forEach((e) => e.remove());
    const wait = KP.u.el("div", "pt-load", KP.E("🚽") + " 준비 중");
    const wt = ctx.after(400, () => ctx.scene.appendChild(wait));
    ctx.dolls = await KP.dollActor.painted();
    if (tok !== ctx.token || !ctx._active) return;
    const st = await this.makeStage(ctx);
    ctx.cancel(wt);
    wait.remove();
    if (!st || tok !== ctx.token || !ctx._active) return;
    ctx.loop((dt) => {
      if (ctx.st !== st || st.dead) return false;
      if (ctx.pan) ctx.pan(dt);
      st.tick(dt);
      if (ctx.track) ctx.track(dt);
    });
    ctx.S.run();
    ctx.W2.run();
    return this.next(ctx);
  },
  stop(ctx) {
    ctx.token++;
    ctx.onKid = ctx.onFaucet = null;
    this.closeWash(ctx);
    this.dropStage(ctx);
    // 나갈 때 화면 크기 캔버스 3장(뒤 캔버스·반짝이 판·손 씻기 판)을 놓아 줌 — 집 화면에서도 17.8MB 를 쥐고 있었음. 다시 들어오면 새로 잡음
    if (ctx.S) ctx.S.release();
    if (ctx.W2) ctx.W2.release();
    if (ctx.back) ctx.back.width = ctx.back.height = 1;
    ctx._backClear = false;
  },
  closeWash(ctx) {
    ctx.wash.classList.remove("on", "water", "rubbing");
    if (ctx.W2) {
      ctx.W2.reset();
      ctx.W2.dropSkin();
    }
    if (ctx.wst) ctx.wst.dispose();
    ctx.wst = null;
  },

  /** 연 변기(세운 뚜껑 · 시트 · 물)와 물 내림 소용돌이 — 뒤 캔버스 (배경 위, 인형 아래) */
  drawBack(ctx, dt) {
    const c = ctx.back, st = ctx.st, W = st.w, H = st.h, d = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1.6e6 / Math.max(1, W * H)))); // 큰 화면은 배율을 낮춤(_care.js 판과 같은 상한)
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) {
      c.width = Math.round(W * d);
      c.height = Math.round(H * d);
    }
    const g = c.getContext("2d");
    const o = ctx.lidOpen || 0;
    if (o <= 0 && ctx._backClear) return; // 닫혀 있으면 한 번만 지우고 쉼 (저가 기기)
    ctx._backClear = o <= 0;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    if (o <= 0) return;
    const v = st.bc.view, L = ctx.P.lid, p = st.uvToPx(L[0], L[1]);
    const rx = L[2] * v.fw, ry = L[3] * v.fh;
    g.globalAlpha = Math.min(1, o * 1.5);
    // 세운 뚜껑 (물탱크에 기댐) — 열리며 위로 커짐
    const lh = ry * 2.3 * o, ly = p.y - ry * 0.3 - lh;
    let gr = g.createLinearGradient(p.x - rx, 0, p.x + rx, 0);
    gr.addColorStop(0, "#e9dcc2");
    gr.addColorStop(0.45, "#f8f0de");
    gr.addColorStop(1, "#dccdb0");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(p.x + rx * 0.02, ly + lh, rx * 0.86, lh, 0, Math.PI, 0);
    g.lineTo(p.x + rx * 0.88, p.y - ry * 0.2);
    g.lineTo(p.x - rx * 0.84, p.y - ry * 0.2);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(150,125,90,.45)";
    g.lineWidth = Math.max(1.5, rx * 0.025);
    g.stroke();
    // 뚜껑 안쪽 둥근 자국
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.beginPath();
    g.ellipse(p.x, ly + lh, rx * 0.66, lh * 0.75, 0, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    // 변기 시트 (배경의 닫힌 뚜껑 윗면을 덮음)
    gr = g.createRadialGradient(p.x - rx * 0.3, p.y - ry * 0.6, ry * 0.2, p.x, p.y, rx * 1.05);
    gr.addColorStop(0, "#fffaf0");
    gr.addColorStop(0.7, "#f2e7d2");
    gr.addColorStop(1, "#ddcbab");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(p.x, p.y, rx + 2, ry + 2, 0, 0, 6.283);
    g.fill();
    // 물 (구멍)
    const wx = p.x + rx * 0.02, wy = p.y + ry * 0.06, wrx = rx * 0.66, wry = ry * 0.6;
    gr = g.createLinearGradient(0, wy - wry, 0, wy + wry);
    gr.addColorStop(0, "#c9b79a");
    // 앉아 있는 동안은 물빛 대신 시트 안쪽 그늘색 (물에 잠긴 것처럼 보이지 않게)
    gr.addColorStop(0.28, ctx.sit ? "#d8c6a6" : "#9fd4ef");
    gr.addColorStop(1, ctx.sit ? "#c4ae88" : "#6fb8e2");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(wx, wy, wrx, wry, 0, 0, 6.283);
    g.fill();
    // 물 내림 소용돌이
    const sw = ctx.swirl || 0;
    if (sw > 0) {
      ctx._sa = (ctx._sa || 0) + dt * 9;
      g.save();
      g.beginPath();
      g.ellipse(wx, wy + wry * 0.1, wrx * 0.95, wry * 0.8, 0, 0, 6.283);
      g.clip();
      g.globalAlpha = Math.min(1, o * 1.5) * Math.min(1, sw * 2);
      g.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = k % 2 ? "rgba(255,255,255,.9)" : "rgba(60,150,215,.75)";
        g.lineWidth = Math.max(2, wry * 0.22);
        g.beginPath();
        for (let i = 0; i <= 20; i++) {
          const t = i / 20, an = ctx._sa + k * 2.1 + t * 4.5, rr = (1 - t * 0.85) * sw;
          const x = wx + Math.cos(an) * wrx * 0.85 * rr, y = wy + wry * 0.1 + Math.sin(an) * wry * 0.7 * rr;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.restore();
    }
    // 시트 안쪽 테두리 그림자·윤기
    g.globalAlpha = Math.min(1, o * 1.5);
    g.strokeStyle = "rgba(130,105,70,.45)";
    g.lineWidth = Math.max(1.5, ry * 0.12);
    g.beginPath();
    g.ellipse(wx, wy, wrx, wry, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,.7)";
    g.lineWidth = Math.max(1.5, ry * 0.1);
    g.beginPath();
    g.ellipse(p.x, p.y, rx * 0.92, ry * 0.86, 0, Math.PI * 1.15, Math.PI * 1.55);
    g.stroke();
    g.globalAlpha = 1;
  },

  async next(ctx) {
    const U = KP.u,
      A = KP.audio,
      C = KP.care,
      S = ctx.S,
      st = ctx.st,
      P = ctx.P;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && !st.dead;
    S.reset();
    ctx.track = null;
    ctx.onKid = null;
    ctx.lidOpen = 0;
    ctx.swirl = 0;
    ctx.pantsDown = 0;
    ctx.sit = false;
    ctx.stage = "enter";
    ctx.scene.querySelectorAll(".kc-seq").forEach((e) => e.remove());
    KP.care.turnSeen("potty", ctx.turn);
    const pee = ctx.turn % 2 === 1; // 판마다 응가 / 쉬
    ctx.setLure("cookie", ctx.turn);
    ctx.setLure("teddy", ctx.turn);
    ctx.lever.classList.remove("down", "glow");
    ctx.strip.classList.remove("on", "fly");
    ctx.cookie.classList.remove("away", "glow");
    ctx.teddy.classList.remove("away", "glow");
    for (const k in ctx.hit) ctx.hit[k].classList.remove("glow");
    this.closeWash(ctx);
    const tall = () => st.w / st.h < 0.8;
    // 세로 화면 카메라: focusP 를 천천히 옮겨 무대 다시 맞춤
    let panTo = null;
    ctx.pan = (dt) => {
      if (panTo == null || !tall()) return;
      const f = ctx.BG.focusP, dx = panTo - f[0];
      if (Math.abs(dx) < 0.002) {
        f[0] = panTo;
        panTo = null;
      } else f[0] += dx * Math.min(1, dt * 3.2);
      st.resize(true);
    };
    const pan = (u) => {
      panTo = u;
    };
    ctx.BG.focusP[0] = 0.26;
    st.resize(true);

    /* ---------- 인형 ---------- */
    const pick = this.pickDoll(ctx);
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    let act;
    try {
      act = st.gl ? await KP.dollActor.create(st, pick) : await KP.dollActor.create2D(st, pick);
    } catch (e) {
      console.warn("인형 준비 실패", e && e.message);
      if (!live()) return;
      act = await KP.dollActor.create2D(st, { species: "bear" });
    }
    if (!act) return;
    if (!live()) return act.dispose();
    ctx.actor = act;
    const G = (uv) => st.bc.ground(uv[0], uv[1]) || st.spot("x");
    const legK = (act.k && act.k.spec && act.k.spec.pivot && act.k.spec.pivot.leg) || 0.18;
    // 키: 변기 깊이에서 그림 높이의 0.4 (원근 때문에 앞쪽에서는 더 크게 보임) — 좁은 세로 화면은 0.32
    // 앉아 있을 때는 조금 작게(SIT_K) — 변기 크기와 맞고 옆 휴지걸이를 덜 가림
    const SIT_K = 0.86;
    const hFor = (sit) => {
      const g = G(P.seat);
      return st.fitH(g[0], g[1], ((tall() ? 0.32 : 0.4) * st.bc.view.fh) / st.h) * (sit ? SIT_K : 1);
    };
    const sizeUp = () => act.setH(hFor(ctx.sit));
    sizeUp();
    /** 앉을 때 들어 올릴 높이: 엉덩이(다리 시작 높이)가 시트 위(가운데와 앞 테두리 사이, P.hip)에 오게 — 인형은 변기 앞(sitAt)에 둠 */
    const seatLift = (h = act.h) => {
      const g = G(P.sitAt), y0 = st.project(g[0], 0, g[1]).y, y1 = st.project(g[0], 1, g[1]).y;
      const sy = st.uvToPx(P.lid[0], P.lid[1] + P.lid[3] * P.hip).y;
      return (y0 - sy) / Math.max(1, y0 - y1) - legK * h;
    };
    st.onResize = () => {
      sizeUp();
      if (ctx.sit) {
        const g = G(P.sitAt);
        act.place(g[0], g[1]);
        act.lift = seatLift();
      }
    };
    const startG = G(tall() ? P.startP : P.start); // 세로 화면: 변기·쿠키·곰인형과 함께 보이게
    act.place(startG[0], startG[1]);
    act.mood("normal");

    /* ---------- 매 장면: 자리 맞추기 (누르는 곳·소품·바지·뒤 캔버스) ---------- */
    const box = (e, x0, y0, x1, y1) => Object.assign(e.style, { left: x0 + "px", top: y0 + "px", width: Math.max(1, x1 - x0) + "px", height: Math.max(1, y1 - y0) + "px" });
    const boxUV = (e, b, minPx = 72) => { // 폰 가로에서도 72px 이상
      const a = st.uvToPx(b[0], b[1]), c = st.uvToPx(b[2], b[3]);
      // 보이는 곳만 (세로 화면은 배경 양옆이 잘림) — 화면 밖이면 숨김
      let x0 = Math.max(0, a.x), y0 = Math.max(0, a.y), x1 = Math.min(st.w, c.x), y1 = Math.min(st.h, c.y);
      e.hidden = x1 - x0 < 24 || y1 - y0 < 24;
      // 너무 작으면 키움 (유아 손가락) — 화면 안쪽으로
      if (x1 - x0 < minPx) {
        if (x0 + minPx > st.w) x0 = x1 - minPx;
        else x1 = x0 + minPx;
      }
      if (y1 - y0 < minPx) (y0 -= (minPx - (y1 - y0)) / 2), (y1 = y0 + minPx);
      box(e, x0, y0, x1, y1);
    };
    const propAt = (e, spec, aspect) => {
      const v = st.bc.view, w = Math.max(80, spec[2] * v.fw), h = w / aspect, p = st.uvToPx(spec[0], spec[1]);
      const x = KP.u.clamp(p.x - w / 2, 8, st.w - w - 8); // 좁은 세로 화면: 보이는 곳 안으로
      box(e, x, p.y - h, x + w, p.y);
    };
    let wig = 0,
      shelfOn = null, // 벽 선반 자리 (cookieP / cookieL)
      pantsBase = null,
      pantsWr = "";
    ctx.track = (dt) => {
      const v = st.bc.view;
      for (const k of ["toilet", "flush", "paper", "sink"]) boxUV(ctx.hit[k], P.boxes[k]);
      // 물 내림 손잡이 (배경의 손잡이 위에 점토 손잡이를 겹침)
      const lp = st.uvToPx(P.lever[0], P.lever[1]), lw = 0.06 * v.fw, lh = lw * (211 / 239);
      box(ctx.lever, lp.x - lw * 0.6, lp.y - lh * 0.5, lp.x + lw * 0.4, lp.y + lh * 0.5);
      // 창턱이 잘려 안 보이면 벽 선반에 올림 (카메라가 옆으로 옮겨 간 뒤에는 그대로 둠)
      if (ctx.stage === "enter" || ctx.stage === "wiggle") {
        const c = st.uvToPx(P.cookie[0], P.cookie[1]), cw = Math.max(80, P.cookie[2] * v.fw);
        shelfOn = tall() ? (c.x + cw / 2 > st.w - 8 ? P.cookieP : null) : c.y - cw * 0.6 < 0 ? P.cookieL : null;
      }
      ctx.shelf.hidden = !shelfOn || tall() !== (shelfOn === P.cookieP);
      if (!ctx.shelf.hidden) {
        const q = st.uvToPx(shelfOn[0], shelfOn[1]), hw = Math.max(80, shelfOn[2] * v.fw) * 0.56;
        box(ctx.shelf, q.x - hw, q.y - 5, q.x + hw, q.y + Math.max(13, v.fh * 0.02));
      }
      propAt(ctx.cookie, ctx.shelf.hidden ? P.cookie : shelfOn, 252 / 219);
      propAt(ctx.teddy, P.teddy, 201 / 256);
      // 휴지 끝
      const sp = st.uvToPx(P.strip[0], P.strip[1]), sw = P.strip[2] * v.fw;
      box(ctx.strip, sp.x - sw / 2, sp.y, sp.x + sw / 2, sp.y + sw * 1.7);
      // 친구 누르는 곳(서 있으면 바지 둘레, 앉으면 윗몸) · 바지
      const b = act.box();
      const kr = act.anchor("kneeR"), kl = act.anchor("kneeL"), be = act.anchor("belly");
      const kx = (kr.x + kl.x) / 2, ky = (kr.y + kl.y) / 2;
      const pw = Math.max(Math.abs(kr.x - kl.x) * 2.3, b.w * 0.5), ph = pw * (226 / 256);
      // 바지 내림(0→1): 허리 → 발목. 내려갈수록 납작·넓게(쭈글쭈글 모임) — 걷기·앉기 때도 발(b.b)을 따라감
      const k = ctx.pantsDown, ks = Math.max(0, (k - 0.55) / 0.45), sq = ks * ks * (3 - 2 * ks);
      const pww = pw * (1 + 0.25 * sq), phh = ph * (1 - 0.64 * sq);
      const upY = be.y * 0.3 + ky * 0.7, dnY = b.b - phh * 0.36;
      const py = upY + (dnY - upY) * k;
      // 크기는 기준 크기를 정해 두고 늘이기(scale)로만 바꿈 — 매 장면 너비·높이를 바꾸면 그림자 그림을 매번 다시 칠함
      if (!pantsBase || Math.abs(pww / pantsBase[0] - 1) > 0.3 || Math.abs(phh / pantsBase[1] - 1) > 0.4) {
        pantsBase = [pww, phh];
        ctx.pants.style.width = pww + "px";
        ctx.pants.style.height = phh + "px";
      }
      ctx.pants.style.transform = `translate(${kx - pww / 2}px,${py - phh / 2}px) scale(${pww / pantsBase[0]},${phh / pantsBase[1]})`;
      const wr = sq.toFixed(2);
      if (wr !== pantsWr) ctx.pants.style.setProperty("--wr", (pantsWr = wr));
      if (ctx.sit) {
        // 앉으면 윗몸 — 오른쪽 휴지걸이(누르는 곳)와 겹치지 않게 잘라 냄
        const pr = ctx.hit.paper.hidden ? st.w : parseFloat(ctx.hit.paper.style.left);
        box(ctx.hit.doll, b.l - 6, b.t, Math.max(b.cx + 30, Math.min(b.r + 6, pr - 2)), b.t + b.h * 0.62);
      }
      else {
        // 서 있을 때는 머리부터 발까지 (얼굴을 눌러도 반응하게) — 옆의 변기는 가리지 않게 가운데만
        const hw = Math.max(pw * 0.75, 44);
        box(ctx.hit.doll, kx - hw, Math.min(b.t + b.h * 0.12, py - ph * 0.75), kx + hw, Math.max(b.b, py + ph * 0.6));
      }
      // 꼼지락: 들썩들썩 + 좌우로
      if (ctx.stage === "wiggle") {
        wig += dt;
        act.play.sway = Math.sin(wig * 13) * 0.07;
        act.play.bob = Math.abs(Math.sin(wig * 6.5)) * 0.035;
        act.play.tilt = Math.sin(wig * 9) * 0.1;
      } else if (act.play.sway || act.play.bob || act.play.tilt) act.play.sway = act.play.bob = act.play.tilt = 0;
      this.drawBack(ctx, dt);
    };
    ctx.track(0);
    const dollTop = () => Math.max(56, act.box().t + act.box().h * 0.05);
    const dollCx = () => act.box().cx;
    const tween = (ms, f) =>
      new Promise((res) => {
        const t0 = performance.now();
        const step = () => {
          if (!live()) return res();
          const k = Math.min(1, (performance.now() - t0) / ms);
          f(k);
          if (k >= 1) res();
          else requestAnimationFrame(step);
        };
        step();
      });
    /** 폴짝: (x,z, 들어 올림, 키) 로 — 가운데쯤 mid() */
    const hop = async (g, lift1, ms, mid, h1) => {
      const a = act.a, x0 = a.x, z0 = a.z, l0 = act.lift || 0, hk = act.h * 0.28, h0 = act.h;
      let told = false;
      await tween(ms, (k) => {
        const e = k * k * (3 - 2 * k);
        act.place(x0 + (g[0] - x0) * e, z0 + (g[1] - z0) * e);
        if (h1) act.setH(h0 + (h1 - h0) * e);
        act.lift = l0 + (lift1 - l0) * e + Math.sin(Math.PI * k) * hk;
        if (!told && k > 0.5) (told = true), mid && mid();
      });
      act.lift = lift1;
      if (act.a) act.a.sqv = 5;
    };
    const walk = async (uv) => {
      const g = G(uv);
      await Promise.race([act.walkTo(g[0], g[1], 1.4), ctx.wait(4000)]);
      if (live()) act.place(g[0], g[1]);
    };
    // 점검용
    ctx.ptState = () => ({ tok, stage: ctx.stage, gl: !!st.gl, painted: !!act.painted, who: act.name, sit: ctx.sit, lid: ctx.lidOpen, pants: ctx.pantsDown, washing: ctx.wash.classList.contains("on"), swirl: ctx.swirl, focus: ctx.BG.focusP[0] });
    ctx.ptRect = (k) => {
      const e = k === "lever" ? ctx.lever : k === "cookie" || k === "teddy" ? ctx[k] : ctx.hit[k];
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    };

    /* ---------- 1) 꼼지락 신호 → 어디로 갈까? (장면 속 물건 3개) ---------- */
    await ctx.wait(400);
    if (!live()) return;
    ctx.stage = "wiggle";
    C.pop(ctx, ctx.scene, dollCx(), dollTop(), "꼼지락");
    A.tone(520, { to: 640, dur: 0.12, vol: 0.1, type: "triangle" });
    /** 친구를 콕: 언제 눌러도 반응만 (틀림 아님) */
    let pokeN = 0;
    const pokeDoll = () => {
      act.react("belly", 0.04);
      A.sfx("boing");
      C.pop(ctx, ctx.scene, dollCx(), dollTop(), ["히히", "까르르", "간질간질"][pokeN++ % 3]);
    };
    let kidN = 0;
    ctx.onKid = () => {
      if (ctx.stage !== "wiggle" || !live()) return;
      act.react("belly", 0.05);
      A.tone(200, { to: 150, dur: 0.22, vol: 0.14 });
      C.pop(ctx, ctx.scene, dollCx(), dollTop(), pee ? "쉬 마려워!" : "꾸르륵");
      if (++kidN % 2) KP.voice.say("음, 배가 신호를 보내는 것 같아요!");
      if (kidN >= 3) showToilet();
    };
    const showToilet = () => {
      ctx._hinted = true;
      ctx.hit.toilet.classList.add("glow");
    };
    let lureN = 0;
    const ac = window.AbortController ? new AbortController() : null;
    let done = false;
    // 물건은 바로 누를 수 있음 (말이 끝나기 전에 눌러도 됨)
    ctx.after(250, () => live() && !done && ctx.say("어? 친구가 꼼지락꼼지락! 어디에 가야 할까요?", true, { queue: true })); // 줄 세움: 앞 판의 마지막 말을 자르지 않게
    const picked = await new Promise((res) => {
      const right = () => {
        if (done || !live()) return;
        done = true;
        res(true);
      };
      const wrong = (el) => {
        if (done || !live()) return;
        // 틀림은 한 판에 한 번만 (1단계는 정답이 반짝이는 안내 판이라 안 셈) — 두 번째부터는 변기를 알려 줌
        lureN++;
        ctx.miss(el, lureN === 1 ? "음, 배가 신호를 보내는 것 같아요!" : "화장실을 눌러요!", { soft: lv === 1 || lureN > 1 });
        act.play.tilt = 0.2;
        if (lureN > 1) showToilet();
      };
      const on = (el, f) => el.addEventListener("click", () => (KP.audio.unlock(), f(el)), ac ? { signal: ac.signal } : false);
      on(ctx.hit.toilet, right);
      on(ctx.hit.flush, right);
      on(ctx.cookie, wrong);
      on(ctx.teddy, wrong);
      if (lv === 1) {
        ctx._hinted = true; // 안내 단계: 정답이 반짝
        ctx.hit.toilet.classList.add("glow");
      }
      ctx.hint(() => ctx.hit.toilet, "화장실을 눌러요!", { answer: true }); // 정답(변기)을 가리킴 → 가리킨 판은 열쇠 별 없음
    });
    if (ac) ac.abort();
    if (!picked || !live()) return;
    ctx.hint(null);
    ctx.onKid = null;
    ctx.hit.toilet.classList.remove("glow");
    A.sfx("good");
    ctx.cookie.classList.add("away");
    ctx.teddy.classList.add("away");
    ctx.stage = "walk";
    // 걸어가는 동안 말이 다음 질문에 잘리지 않게 함께 기다림 (길어도 4.6초)
    const goSay = ctx.say(pee ? "쉬가 마려워요. 화장실에 가요!" : "응가가 마려운가 봐요! 화장실에 가요!");
    pan(0.2);
    await Promise.all([walk(P.front), Promise.race([goSay, ctx.wait(4600)])]); // 3.2초로는 "응가가 마려운가 봐요!…" 가 다음 안내에 잘렸음
    if (!live()) return;
    act.a.yaw = 0;

    /* ---------- 2) 순서대로 (장면 속 물건) ---------- */
    const TOOLS = [
      { id: "pants", el: ctx.hit.doll, easy: pokeDoll },
      { id: "toilet", el: ctx.hit.toilet },
      { id: "paper", el: ctx.hit.paper },
      { id: "flush", el: ctx.hit.flush },
      { id: "wash", el: ctx.hit.sink },
    ];
    const pantsTo = (to) => {
      const from = ctx.pantsDown;
      A.sfx("slide");
      return tween(450, (k) => (ctx.pantsDown = from + (to - from) * k));
    };
    const steps = [
      {
        tool: "pants",
        pic: 0,
        say: "먼저 바지를 내려요!",
        easy: {
          // 변기를 또 누름 = 맞는 생각. 뚜껑이 들썩 + 먼저 할 일을 알려 줌
          toilet: () => {
            A.tone(700, { to: 900, dur: 0.08, vol: 0.12, type: "triangle" });
            tween(520, (k) => ctx.stage === "walk" && (ctx.lidOpen = Math.sin(Math.PI * k) * 0.35));
            C.nudge(true);
          },
        },
        act: async () => {
          ctx.stage = "pants";
          await pantsTo(1);
          C.pop(ctx, ctx.scene, dollCx(), act.box().b - act.box().h * 0.3, "쓱");
          await ctx.wait(350);
        },
      },
      {
        tool: "toilet",
        pic: 1,
        say: "변기에 앉아요!",
        act: async () => {
          ctx.stage = "sit";
          // 뚜껑이 열림
          A.tone(700, { to: 900, dur: 0.08, vol: 0.12, type: "triangle" });
          await tween(380, (k) => (ctx.lidOpen = k));
          if (!live()) return;
          await ctx.wait(150);
          A.sfx("boing");
          const hs = hFor(true);
          await hop(G(P.sitAt), seatLift(hs), 650, () => {
            ctx.sit = true;
          }, hs);
          if (!live()) return;
          act.a.yaw = 0;
          await ctx.wait(300);
        },
      },
      {
        auto: true,
        act: () =>
          new Promise((res) => {
            let n = 0;
            ctx.stage = "push";
            ctx.say(pee ? "쉬이이. 친구를 콕콕 눌러요!" : "끙끙 힘을 줘요! 친구를 콕콕 눌러요!", true, { queue: true }); // 줄 세움: 앉는 동안 다른 물건을 눌러 나온 "이건 조금 나중 일이에요." 를 자르지 않게
            ctx.hit.doll.classList.add("glow");
            ctx.hint(() => ctx.hit.doll, "친구를 콕콕 눌러요!");
            ctx.onKid = () => {
              if (n >= 3 || !live()) return;
              n++;
              act.react("belly", 0.05);
              act.mood(n < 3 && !pee ? "pain" : "happy");
              if (pee) A.noise({ dur: 0.5, vol: 0.09, bp: 1500, bpTo: 1100, q: 1.2 });
              else A.tone(220 - n * 20, { to: 180 - n * 20, dur: 0.18, vol: 0.18 });
              C.pop(ctx, ctx.scene, dollCx() + U.randf(-20, 20), dollTop(), pee ? "쉬이~" : "끙!");
              if (n < 3) return;
              ctx.onKid = null;
              ctx.hit.doll.classList.remove("glow");
              ctx.hint(null);
              ctx.after(600, () => {
                A.sfx(pee ? "water" : "drop");
                const lp = st.uvToPx(P.lid[0], P.lid[1]);
                C.pop(ctx, ctx.scene, lp.x + act.box().w * 0.6, lp.y, pee ? "쪼르르!" : "퐁당!", true);
                ctx.after(700, () => {
                  const cool = KP.voice.say("시원하다!");
                  act.happy();
                  const b = act.box();
                  S.burst(b.cx, b.t + b.h * 0.3, 18, "star", 0.8);
                  A.sfx("sparkle");
                  Promise.all([ctx.wait(900), Promise.race([cool, ctx.wait(1800)])]).then(() => {
                    if (!live()) return;
                    act.mood("normal");
                    ctx.stage = "pushed";
                    res();
                  });
                });
              });
            };
          }),
      },
      {
        tool: "paper",
        pic: 2,
        say: "휴지로 쓱쓱 닦아요!",
        act: async () => {
          ctx.stage = "paper";
          // 휴지가 쭉 → 친구에게 날아가 쓱쓱
          ctx.strip.classList.remove("fly");
          ctx.strip.classList.add("on");
          A.noise({ dur: 0.35, vol: 0.08, bp: 2400, q: 1 });
          await ctx.wait(500);
          if (!live()) return;
          const sr = ctx.strip.getBoundingClientRect(), hr = ctx.scene.getBoundingClientRect(), b = act.box();
          ctx.strip.classList.add("fly");
          ctx.strip.style.transform = `translate(${b.cx - (sr.left - hr.left + sr.width / 2)}px,${b.t + b.h * 0.65 - (sr.top - hr.top)}px) scale(.6)`;
          for (let i = 0; i < 3; i++) ctx.after(300 + i * 220, () => A.sfx("rub"));
          C.pop(ctx, ctx.scene, dollCx(), dollTop(), "쓱쓱");
          await ctx.wait(900);
          ctx.strip.classList.remove("on", "fly");
          ctx.strip.style.transform = "";
        },
      },
      {
        tool: "pants",
        pic: 3,
        say: "일어나서 바지를 올려요!",
        // 물 먼저 내리는 집도 있음 → 틀렸다고 하지 않고 지금 할 일만 알려 줌
        easy: { toilet: () => C.nudge(true), flush: () => C.nudge(true) },
        act: async () => {
          ctx.stage = "stand";
          A.sfx("boing");
          await hop(G(P.front), 0, 600, () => {
            ctx.sit = false;
          }, hFor(false));
          if (!live()) return;
          await pantsTo(0);
          C.pop(ctx, ctx.scene, dollCx(), act.box().b - act.box().h * 0.45, "쑥");
          await ctx.wait(350);
        },
      },
      {
        tool: "flush",
        pic: 4,
        also: ["toilet"], // 작은 손잡이 대신 변기를 눌러도 물 내리기
        say: "물을 내려요!",
        act: async () => {
          ctx.stage = "flush";
          ctx.lever.classList.add("down");
          A.tone(500, { to: 300, dur: 0.1, vol: 0.12, type: "triangle" });
          ctx.after(260, () => ctx.lever.classList.remove("down"));
          A.noise({ dur: 1.4, vol: 0.16, bp: 700, bpTo: 250, q: 0.8, attack: 0.1 });
          const lp = st.uvToPx(P.lid[0], P.lid[1]);
          C.pop(ctx, ctx.scene, lp.x, Math.max(50, lp.y - st.bc.view.fh * 0.2), "쏴아~");
          await tween(1500, (k) => (ctx.swirl = Math.sin(Math.PI * Math.min(1, k * 1.15))));
          ctx.swirl = 0;
          if (!live()) return;
          // 뚜껑 닫기
          await tween(300, (k) => (ctx.lidOpen = 1 - k));
          A.tone(900, { to: 700, dur: 0.08, vol: 0.1, type: "triangle" });
          if (!live()) return;
          // 가운데로 나옴 (세로 화면은 카메라도 따라가 세면대가 보이게)
          pan(0.72);
          await walk(P.mid);
          if (live()) act.a.yaw = 0;
        },
      },
      {
        tool: "wash",
        pic: 5,
        say: "마지막으로 손을 뽀득뽀득 씻어요!",
        act: async () => {
          ctx.stage = "towash";
          pan(0.83);
          await walk(P.sink);
          if (!live()) return;
          act.a.yaw = 0;
          await this.washMini(ctx, live);
          if (!live()) return;
          act.happy();
          const b = act.box();
          S.burst(b.cx, b.t + b.h * 0.35, 26, "star", 1);
          KP.pfx.hearts(ctx.scene, b.cx, b.t + b.h * 0.1, 4, ctx);
          A.sfx("sparkle");
          await ctx.wait(600);
        },
      },
    ];
    const pic = (f, cls) => '<img alt="" src="' + ctx.IMG + f + '"' + (cls ? ' class="' + cls + '"' : "") + ">";
    const strip = C.strip(ctx, ctx.scene, [pic("pants.png", "pt-dn"), KP.E("🚽"), pic("paper.png"), pic("pants.png", "pt-up"), pic("lever.png", "pt-lv"), KP.E("🧼")], { hidden: lv === 3, onTap: () => live() && C.nudge(true) });
    const ok = await C.routine(ctx, {
      strip, bar: ctx._bar || (ctx._bar = U.el("div", "kc-bar")), tools: TOOLS, steps, mode: lv, ask: lv === 2 ? "화장실에 왔어요! 먼저 뭘 할까요?" : lv === 3 ? "혼자서 해 볼까요?" : null });
    if (!ok || !live()) return;
    ctx.stage = "done";
    ctx.say("다 했어요! 🧻", false); // 마지막 안내("거품을 싹싹…")가 축하 동안 말풍선에 남지 않게 (글자만)
    ctx.score.add();
    ctx.round++;
    ctx.turn++;
    const big = ctx.round % 4 === 0;
    const msg = big ? "화장실 가고 싶으면 말해 줘요!" : U.pick([pee ? "쉬이~ 시원하다!" : "응가 끙끙, 시원하다!", "{부름} 화장실 박사!", "혼자서도 잘해요!"]);
    // 말은 자연 음성이 있는 문장으로 (화면 글자는 그대로)
    const say = { "응가 끙끙, 시원하다!": "시원하다!", "쉬이~ 시원하다!": "시원하다!", "{부름} 화장실 박사!": "{부름} 참 잘했어요!", "혼자서도 잘해요!": "참 잘했어요!" }[msg] || msg;
    const r = await ctx.win({ big, msg, say });
    if (r && live()) this.next(ctx);
  },

  /** 세면대 가까이 보기: 수도꼭지 누르기 → 거품 손 문지르기 → 헹굼 (손 씻기 놀이의 세면대·손 그림을 짧게) */
  async washMini(ctx, live) {
    const U = KP.u, A = KP.audio, C = KP.care, W2 = ctx.W2, ov = ctx.wash;
    // 손 모양 (한 번만)
    if (!ctx.palm) {
      const im = await new Promise((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = ctx.HW + "palms.png";
      });
      if (!live()) return;
      if (im) ctx.palm = { a: im.naturalWidth / im.naturalHeight, shape: C.shapeOf(im, 300, Math.round((300 * im.naturalHeight) / im.naturalWidth)) };
    }
    if (ctx.wst) ctx.wst.dispose();
    const wst = (ctx.wst = KP.clayStage.create(ov, ctx.HWBG, { flat: true }));
    const layout = () => {
      if (!wst.bc) return;
      const W = wst.w, H = wst.h, v = wst.bc.view, Pp = (u, vv) => wst.uvToPx(u, vv);
      const put = (e, x, y, w, h) => Object.assign(e.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
      ctx.TAPBOX.forEach((b, i) => {
        const p = Pp(b[0], b[1]);
        put(ctx.wTaps[i], p.x, p.y, b[2] * v.fw, b[3] * v.fh);
      });
      const a = Pp(0.352, 0.3), b = Pp(0.635, 0.56);
      put(ctx.wFaucet, Math.max(2, a.x), a.y, Math.min(W - 2, b.x) - Math.max(2, a.x), b.y - a.y);
      const spout = Pp(0.521, 0.494), pa = ctx.palm ? ctx.palm.a : 1.6;
      const maxW = W / H < 0.8 ? W * 0.7 : W * 0.86;
      let top = spout.y + H * (H < 450 ? 0.04 : 0.1), h = H * 1.04 - top, w = h * pa;
      if (w > maxW) {
        w = maxW;
        h = w / pa;
        top = H * 1.04 - h;
      }
      const x = U.clamp(spout.x - w / 2, W * 0.04, W * 0.96 - w);
      ctx.wF = { x, y: top, w, h };
      put(ctx.wHands, x, top, w, h);
      const sw = Math.max(14, v.fw * 0.032);
      put(ctx.wStream, spout.x - sw / 2, spout.y - 3, sw, Math.max(24, top + h * 0.34 - spout.y));
    };
    wst.onResize = layout;
    layout();
    W2.reset();
    W2.dropSkin();
    if (ctx.palm) W2.setSkin(ctx.palm.shape);
    ov.classList.remove("water", "rubbing");
    ov.classList.add("on");
    await ctx.wait(400);
    if (!live()) return;
    // 수도꼭지
    ctx.say("수도꼭지를 눌러 물을 틀어요!");
    ctx.wFaucet.classList.add("glow");
    ctx.hint(() => ctx.wFaucet, "수도꼭지를 눌러 물을 틀어요!");
    await new Promise((res) => (ctx.onFaucet = () => ((ctx.onFaucet = null), res())));
    if (!live()) return;
    ctx.hint(null);
    ctx.wFaucet.classList.remove("glow");
    ov.classList.add("water");
    A.tone(480, { to: 900, dur: 0.16, vol: 0.12, type: "triangle" });
    let wet = true;
    const drip = () => {
      if (!wet || !live()) return;
      A.sfx("water");
      ctx.after(330, drip);
    };
    drip();
    for (let i = 0; i < 3; i++) {
      await ctx.wait(250);
      if (!live()) return;
      W2.skinFill("wet", 0.35);
    }
    // 거품 → 문지르기
    A.sfx("bubble");
    for (const [u, v] of [[0.27, 0.6], [0.73, 0.6]]) for (let k = 0; k < 4; k++) W2.skinDab("foam", u + U.randf(-0.05, 0.05), v + U.randf(-0.06, 0.06), 0.08);
    const F = () => ctx.wF;
    // 손 전체가 아니라 거품 몇 군데만 (본격 손 씻기는 '손 씻기' 놀이에서 — 예전엔 이 부분이 한 판의 거의 절반)
    const pts = ctx.palm ? U.sample(C.ptsIn(ctx.palm.shape, 8, 0.03).filter((p) => ctx.wF.y + p.y * ctx.wF.h < wst.h - 26), 8) : [{ x: 0.3, y: 0.6 }, { x: 0.7, y: 0.6 }];
    ctx.ptWashPts = () => pts.map((p) => {
      const r = ov.getBoundingClientRect();
      return { x: r.left + F().x + p.x * F().w, y: r.top + F().y + p.y * F().h };
    });
    await new Promise((res) => {
      W2.reset(true);
      W2.add(pts.map((p) => ({ zone: "rub", x: p.x, y: p.y, need: 1.3 })));
      W2.mode = { foam: true };
      W2.need = 0.75;
      W2.sound = () => A.sfx("rub");
      ctx.say("거품을 싹싹 문질러요!");
      ctx.hint(() => {
        const r = ov.getBoundingClientRect();
        return { x: r.left + F().x + F().w / 2, y: r.top + F().y + F().h * 0.45 };
      }, "거품을 싹싹 문질러요!");
      ov.classList.add("rubbing");
      W2.on = true;
      W2.onZone = () => {
        W2.on = false;
        ov.classList.remove("rubbing");
        ctx.hint(null);
        res();
      };
    });
    if (!live()) return;
    // 헹굼 (물줄기 아래에서 자동으로)
    W2.skinFade("foam");
    const cx = F().x + F().w / 2;
    for (let i = 0; i < 6; i++) ctx.after(i * 120, () => W2.burst(cx + U.randf(-F().w * 0.25, F().w * 0.25), F().y + F().h * 0.5, 4, "drop", 0.6));
    C.pop(ctx, ov, cx, F().y + F().h * 0.1, "쏴아");
    await ctx.wait(800);
    if (!live()) return;
    wet = false;
    ov.classList.remove("water");
    A.tone(900, { to: 480, dur: 0.16, vol: 0.12, type: "triangle" });
    W2.skinFade("wet");
    W2.burst(cx, F().y + F().h * 0.4, 22, "star", 1);
    A.sfx("sparkle");
    C.pop(ctx, ov, cx, F().y + F().h * 0.1, "뽀득뽀득");
    await ctx.wait(800);
    if (!live()) return;
    ov.classList.remove("on");
    await ctx.wait(380);
    this.closeWash(ctx);
  },
});

;

/* ==== js/games/play/race.js ==== */
/* 자동차 경주 — 내 차를 고르고, 화면을 콕콕 연타하면 부릉부릉 달려요! (점토 경주길)
   - 점토 차 5종(경주차·자동차·경찰차·소방차·버스), 바퀴가 진짜로 굴러감, 먼지 폴폴
   - 세상이 뒤로 흐름: 먼 언덕(느리게) → 응원하는 친구(중간) → 길(빠르게) → 앞쪽 꽃(더 빠르게). 결승선은 오른쪽에서 다가옴.
     달린 만큼은 위쪽 작은 길 지도로 보임. 세로 화면도 같은 옆모습(길이 흐르므로 폭이 좁아도 달리는 느낌)
   - 출발 신호등 → 결승 깃발. 상대 차는 대부분 아이가 이길 수 있게 (단계마다 조금씩 빨라짐)
   - 경주마다 배경(들판·가을·눈밭·밤길)과 상대 친구가 바뀜, 두 번째 경주부터는 바로 셋·둘·하나
   - 지면 "아깝다! 다시 해 볼까?" — 벌 없음, 다음 판은 상대가 조금 더 느긋해짐
   - 그림 assets/race: car-<이름>(정사각 틀, 바퀴 없음)·wheel·kid·light·flag·cone·tyres·trophy·road(좌우로 이어짐)·far-0~3(좌우로 이어짐).
     차 그림을 바꿔 끼우면 CARS 의 g(바퀴가 땅에 닿는 높이)·wx(두 바퀴 가운데)·drv(운전하는 친구 자리)만 맞출 것 */
"use strict";
KP.game({
  id: "race",
  icon: "🏎️",
  art: "clay",
  name: "자동차 경주",
  cat: "play",
  levels: 3,
  score: "🏁",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const R = "assets/race/",
      C = "assets/clay/";
    const img = (src, c) => "<img" + (c ? ' class="' + c + '"' : "") + ' src="' + src + '.webp" alt="" draggable="false">';
    KP.css("race", `
      .rc-board{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        --grass:#b8be4c;--sky:#93b7e0;--far:url(assets/race/far-0.webp);--gr:url(assets/race/grass-0.webp);background:linear-gradient(var(--sky) 30%,var(--grass) 30%)}
      .rc-board.t1{--grass:#f9b858;--sky:#9baac1;--far:url(assets/race/far-1.webp);--gr:url(assets/race/grass-1.webp)}
      .rc-board.t2{--grass:#e3e9ee;--sky:#8bb3e7;--far:url(assets/race/far-2.webp);--gr:url(assets/race/grass-2.webp)}
      .rc-board.t3{--grass:#3a4849;--sky:#30469c;--far:url(assets/race/far-3.webp);--gr:url(assets/race/grass-3.webp)}
      .rc-board img{pointer-events:none;-webkit-user-drag:none;display:block}
      .rc-far,.rc-road,.rc-grass{position:absolute;left:0;will-change:transform;pointer-events:none}
      .rc-far{top:0;height:var(--fh);width:calc(100% + var(--fw));background:var(--far) 0 0/var(--fw) var(--fh) repeat-x}
      .rc-grass{top:calc(var(--rt) + var(--rh) - 2px);bottom:0;width:calc(100% + var(--gw));background:var(--gr) 0 0/var(--gw) 100% repeat-x}
      .rc-road{top:var(--rt);height:var(--rh);width:calc(100% + var(--rw));background:url(assets/race/road.webp) 0 0/var(--rw) var(--rh) repeat-x}
      .rc-shade{position:absolute;left:0;right:0;pointer-events:none}
      .rc-shade.a{top:calc(var(--rt) + var(--rh));height:14px;background:linear-gradient(rgba(50,35,20,.35),rgba(50,35,20,0))}
      .rc-shade.n{display:none;top:var(--rt);height:var(--rh);background:rgba(22,26,84,.42)}
      .rc-board.t3 .rc-shade.n{display:block}
      .rc-it{position:absolute;left:0;top:0;will-change:transform;pointer-events:none}
      .rc-it .in{position:relative;width:var(--w);height:var(--w)}
      .rc-it .in::before,.rc-car::before{content:"";position:absolute;left:14%;right:4%;bottom:3%;height:13%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,35,20,.5),rgba(50,35,20,0))}
      .rc-it img{position:relative;width:100%;height:100%}
      .rc-it.pal img{transform-origin:50% 92%;animation:rc-cheer .42s ease-in-out infinite alternate;animation-delay:var(--dl)}
      @keyframes rc-cheer{from{transform:scale(1.05,.93)}to{transform:translateY(-9%) scale(.97,1.05)}}
      .rc-board.idle .rc-it.pal img{animation-duration:1.5s}
      .rc-board.t3 .rc-it.pal img{opacity:.93}
      .rc-line{position:absolute;left:0;pointer-events:none;will-change:transform}
      .rc-start{top:calc(var(--rt) + var(--rh)*.095);height:calc(var(--rh)*.805);width:12px;margin-left:-6px;border-radius:6px;background:#fbf0d8;box-shadow:2px 3px 0 rgba(40,35,50,.35)}
      .rc-finish{top:calc(var(--rt) + var(--rh)*.095);height:calc(var(--rh)*.805);width:var(--fz);margin-left:calc(var(--fz)/-2);border-radius:6px;box-shadow:2px 3px 0 rgba(40,35,50,.35);
        background:conic-gradient(#403d47 25%,#fbf0d8 0 50%,#403d47 0 75%,#fbf0d8 0) 0 0/calc(var(--fz)*.6667) calc(var(--fz)*.6667)}
      .rc-flag{position:absolute;width:var(--fs);height:var(--fs);left:50%;transform-origin:9% 100%;animation:rc-flag .7s ease-in-out infinite alternate}
      .rc-flag img{width:100%;height:100%}
      .rc-flag.a{bottom:calc(100% - 6px);margin-left:calc(var(--fs)*-.1)}
      @keyframes rc-flag{from{transform:rotate(-3deg)}to{transform:rotate(5deg) skewY(-3deg)}}
      /* 차: 상자 바닥 = 바퀴가 땅에 닿는 곳 */
      .rc-car{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*.62);z-index:3;will-change:transform}
      .rc-car::before{left:0;right:-5%;bottom:-7%;height:21%}
      .rc-car.hintGlow{position:absolute;border-radius:20px}
      .rc-in{position:absolute;inset:0;transform-origin:22% 88%}
      .rc-body{position:absolute;inset:0;animation:rc-bob .16s ease-in-out infinite alternate;transform-origin:50% 100%}
      .rc-car.idle .rc-body{animation-duration:.55s}
      @keyframes rc-bob{to{transform:translateY(-1.6%)}}
      .rc-car.kick .rc-in{animation:rc-kick .24s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rc-kick{35%{transform:rotate(-3.2deg) scale(1.06,.93)}}
      .rc-car.win .rc-in{animation:rc-wheelie 1.15s cubic-bezier(.35,1.2,.5,1)}
      @keyframes rc-wheelie{0%,100%{transform:none}25%{transform:rotate(-24deg)}42%{transform:rotate(-19deg)}58%{transform:rotate(-25deg)}80%{transform:rotate(3deg) scale(1.05,.92)}}
      .rc-car.lose .rc-body{animation:rc-lose .5s ease-out forwards}
      @keyframes rc-lose{to{transform:scale(1.03,.94) rotate(1.5deg)}}
      .rc-sq{position:absolute;left:0;width:100%;height:calc(var(--cw)*1);bottom:calc(var(--g)*-1)}
      .rc-sq img{width:100%;height:100%}
      .rc-drv{position:absolute;transform:translate(-50%,-50%)}
      .rc-drv.w{overflow:hidden;border-radius:18%}
      .rc-drv img,.rc-drv .e{position:absolute;left:0;top:0;width:100%;height:auto;display:block}
      .rc-drv.w img,.rc-drv.w .e{left:9%;top:4%;width:82%}
      .rc-drv.body .e{width:132%;left:-16%;top:-6%} /* 펭귄은 온몸 그림 → 머리가 보이게 */
      .rc-car.win .rc-drv{animation:rc-yay .3s ease-in-out 4 alternate}
      @keyframes rc-yay{to{transform:translate(-50%,-66%) rotate(8deg)}}
      .rc-wh{position:absolute;width:23%;aspect-ratio:1;bottom:-.4%;margin-left:-11.5%}
      .rc-wh img{width:100%;height:100%}
      .rc-beam{display:none;position:absolute;left:92%;top:26%;width:85%;height:62%;background:linear-gradient(90deg,rgba(255,240,170,.62),rgba(255,240,170,0));clip-path:polygon(0 38%,100% 0,100% 100%,0 62%)}
      .rc-board.t3 .rc-beam{display:block}
      .rc-dust{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px;opacity:0;pointer-events:none;z-index:4;background:url(assets/rocket/smoke.webp) 50%/contain no-repeat}
      .rc-wind{position:absolute;height:5px;border-radius:3px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75));opacity:0;pointer-events:none;z-index:4}
      .rc-board.fastgo .rc-wind{animation:rc-wind .42s linear infinite;animation-delay:var(--dl)}
      @keyframes rc-wind{0%{opacity:0;transform:translateX(60vw)}20%{opacity:.9}100%{opacity:0;transform:translateX(-40vw)}}
      .rc-snow{display:none;position:absolute;top:-14px;width:var(--p);height:var(--p);border-radius:50%;background:#fff;pointer-events:none;z-index:5;animation:rc-snow var(--t) linear infinite;animation-delay:var(--dl)}
      .rc-board.t2 .rc-snow{display:block}
      @keyframes rc-snow{to{transform:translate(-14vw,100vh)}}
      /* 길 지도: 어디쯤 왔는지 */
      .rc-map{position:absolute;left:50%;top:clamp(8px,1.6vh,14px);width:min(46%,460px);height:clamp(24px,3.6vh,32px);transform:translateX(-50%);z-index:5;pointer-events:none;border-radius:99px;background:#fff7e3;box-shadow:0 4px 0 #d9c39a,0 7px 10px rgba(30,40,60,.22);transition:opacity .3s}
      .rc-board.tall .rc-map{width:70%}
      .rc-board.idle .rc-map{opacity:0}
      .rc-map::before{content:"";position:absolute;left:14px;right:14px;top:50%;height:8px;margin-top:-4px;border-radius:4px;background:repeating-linear-gradient(90deg,#9a94a4 0 16px,#c9c2cc 16px 24px)}
      .rc-map b{position:absolute;left:0;top:50%;width:var(--mz);height:var(--mz);margin-top:calc(var(--mz)*-.5);--mz:clamp(34px,5.4vh,46px);border-radius:50%;background:#fff;overflow:hidden;box-shadow:0 0 0 3px #8a86c9}
      .rc-map b.m{box-shadow:0 0 0 4px #e4573d;z-index:2}
      .rc-map b img,.rc-map b .e{width:100%;height:100%;display:block}
      .rc-map>img{position:absolute;right:-24px;bottom:-14%;width:clamp(32px,4.8vh,42px)}
      .rc-light{position:absolute;left:50%;top:clamp(46px,9vh,76px);width:clamp(190px,25vw,330px);aspect-ratio:1/.56;margin-left:calc(clamp(190px,25vw,330px)/-2);z-index:6;pointer-events:none;transition:transform .45s cubic-bezier(.5,-.3,.7,1),opacity .4s}
      .rc-light img{position:absolute;left:0;top:-39%;width:100%}
      .rc-light i{position:absolute;top:40.5%;width:18.5%;aspect-ratio:1;border-radius:50%;margin:-9.25% 0 0 -9.25%}
      .rc-light i:nth-of-type(1){left:23.5%}.rc-light i:nth-of-type(2){left:50%}.rc-light i:nth-of-type(3){left:76.5%}
      .rc-light i.r{background:radial-gradient(circle at 34% 28%,#ffd0c4 0 12%,#ff5a41 48%,#d1301c);box-shadow:0 0 22px 5px rgba(255,80,50,.75)}
      .rc-light i.g{background:radial-gradient(circle at 34% 28%,#e8ffd9 0 12%,#62dd62 48%,#2fa344);box-shadow:0 0 24px 7px rgba(90,230,100,.8)}
      .rc-light i.r,.rc-light i.g{animation:rc-lamp .3s cubic-bezier(.3,1.7,.5,1)}
      @keyframes rc-lamp{0%{transform:scale(.6)}60%{transform:scale(1.2)}}
      .rc-light.hide{opacity:0;transform:translateY(-120%)}
      .rc-big{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);font-size:clamp(96px,17vw,210px);line-height:1;color:#fffaf0;-webkit-text-stroke:12px #e4573d;paint-order:stroke;text-shadow:0 8px 0 #a83420;z-index:7;pointer-events:none;white-space:nowrap;opacity:0}
      .rc-big.word{font-size:clamp(76px,12vw,160px);color:#ffe25e}
      .rc-board:not(.tall) .rc-big.l{left:33%}
      .rc-board.tall .rc-big{top:88.5%;font-size:clamp(100px,21vw,190px)}
      .rc-board.tall .rc-big.word{top:84.5%;font-size:clamp(76px,18vw,170px)}
      .rc-big.show{animation:rc-big 1.1s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes rc-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0}}
      .rc-tap{position:absolute;right:2.4%;bottom:clamp(12px,3.4%,30px);z-index:6;display:flex;align-items:center;gap:8px;font-size:clamp(24px,3.2vw,38px);color:#fff;background:radial-gradient(circle at 30% 0,#ff9a7d,#ee5f43 60%);border-radius:999px;padding:12px 26px 12px 18px;box-shadow:inset 0 3px 0 rgba(255,255,255,.4),0 8px 0 #b53d27,0 14px 14px rgba(60,20,10,.28);pointer-events:none;animation:rc-tap .4s ease-in-out infinite alternate}
      .rc-board.tall .rc-tap{right:auto;left:50%;margin-left:-104px;width:208px;justify-content:center;font-size:32px;padding:8px 20px 8px 14px;bottom:2.2%}
      @keyframes rc-tap{to{transform:translateY(5px) scale(1.05,.95)}}
      .rc-cup{position:absolute;left:50%;bottom:88%;width:calc(var(--cw)*.42);margin-left:calc(var(--cw)*-.21);z-index:5;animation:rc-cup 1.2s cubic-bezier(.3,1.5,.5,1) both}
      .rc-cup img{width:100%}
      @keyframes rc-cup{0%{transform:translateY(-260%) rotate(-30deg);opacity:0}45%{opacity:1;transform:translateY(8%) rotate(6deg) scale(1.1,.9)}70%{transform:translateY(-8%) rotate(-4deg)}100%{transform:none}}
      /* 차 고르기 */
      .rc-pick{position:absolute;inset:0;z-index:8;background:rgba(255,248,230,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,30px);padding:12px}
      .rc-pick h2{font-weight:400;font-size:clamp(28px,4vw,46px);line-height:1.1;color:#5b3a24;background:#fff7e3;border-radius:22px;padding:10px 30px;box-shadow:0 6px 0 #d9c39a,0 10px 14px rgba(60,40,20,.22)}
      .rc-opts{display:flex;flex-wrap:wrap;gap:clamp(10px,1.5vw,20px);justify-content:center;width:100%}
      .rc-opt{position:relative;width:clamp(140px,17.4vw,250px);padding:14px 8px 12px;background:radial-gradient(ellipse at 50% 66%,#e9d6b0 0 34%,transparent 60%),linear-gradient(#fffaf0,#f8e9cb);border-radius:28px;box-shadow:inset 0 3px 0 #fff,0 9px 0 #cdb588,0 14px 14px rgba(60,40,20,.24);display:flex;flex-direction:column;align-items:center;gap:10px;
        font-size:clamp(17px,2.1vw,27px);line-height:1.15;color:#5b3a24;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*70ms)}
      .rc-opt .rc-car{position:relative;z-index:0;--cw:clamp(118px,calc(17.4vw - 24px),222px)}
      .rc-opt .rc-beam{display:none!important}
      .rc-opt:active{transform:translateY(5px) scale(.96)}
      /* 눌리면 단추가 작아져(5px 내려가고 96%) 가장자리를 누른 손가락이 단추 밖이 됨 → 골라지지 않던 것. 누르는 동안만 안 보이는 테두리로 누름 자리를 지킴 */
      .rc-opt:active::after{content:"";position:absolute;inset:-10px -6px -3px}
      .rc-opt.sel{box-shadow:0 0 0 7px #ffc531,0 9px 0 7px #c98f12}
      @media (orientation: portrait) and (min-width: 481px){
        .rc-opt{width:30%;font-size:26px}
        .rc-opt .rc-car{--cw:25vw}
      }
      @media (orientation: portrait) and (max-width: 480px){
        .rc-pick{justify-content:flex-start;overflow-y:auto;padding:16px 8px 16px;gap:14px}
        .rc-pick h2{font-size:26px;flex:0 0 auto;text-align:center;padding:8px 20px}
        .rc-opts{gap:16px 10px}
        .rc-opt{width:calc(50% - 6px);padding:8px 4px 8px;font-size:18px;gap:6px}
        .rc-opt .rc-car{--cw:138px}
      }
      @media (orientation: landscape) and (max-height: 500px){
        .rc-pick{gap:12px;padding:8px}
        .rc-pick h2{font-size:24px;padding:6px 22px}
        .rc-opt{width:17.6%;padding:8px 4px 8px;gap:4px}
        .rc-opt .rc-car{--cw:clamp(104px,calc(17vw - 24px),150px)}
      }
      @media (prefers-reduced-motion:reduce){.rc-snow,.rc-wind{display:none!important}}
    `);
    // 차 (오른쪽을 보는 옆모습). g: 그림 아래 여백(차 길이 대비, 바퀴 바닥까지) / wx: 뒤·앞 바퀴 가운데(%) /
    // drv: 운전하는 친구 [가운데 x%, 땅에서 높이(차 길이의 %), 크기%, 창문이면 [폭%, 높이%]]
    ctx.CARS = [
      { key: "race", name: "경주용 자동차", g: 0.283, wx: [23.8, 77.4], drv: [51.5, 37.5, 27] },
      { key: "blue", name: "파란 자동차", g: 0.26, wx: [22.5, 77.3], drv: [48.5, 42.5, 27] },
      { key: "police", name: "경찰차", g: 0.208, wx: [22.5, 77.2], drv: [49.5, 43, 27] },
      { key: "fire", name: "소방차", g: 0.22, wx: [22.4, 76.5], drv: [85, 31.5, 16, [16, 12]] },
      { key: "bus", name: "노란 버스", g: 0.227, wx: [22.4, 76.7], drv: [80, 35.5, 17, [21, 12.6]] },
    ];
    const face = (d) => (d === "kid" ? img(R + "kid") : KP.E(d));
    ctx.carHTML = (c, driver) => {
      const [x, y, sz, win] = c.drv;
      const dv = '<div class="rc-drv' + (win ? " w" : "") + (driver === "🐧" ? " body" : "") + '" style="left:' + x + "%;bottom:calc(var(--cw)*" + (y / 100 - (win ? win[1] : sz) / 100).toFixed(4) + ");width:calc(var(--cw)*" + (win ? win[0] : sz) / 100 + ");height:calc(var(--cw)*" + (win ? win[1] : sz) / 100 + ')">' + face(driver) + "</div>";
      const sq = '<div class="rc-sq" style="--g:calc(var(--cw)*' + c.g + ')">' + img(R + "car-" + c.key) + "</div>";
      return '<div class="rc-in"><div class="rc-beam"></div><div class="rc-body">' + (win ? sq + dv : dv + sq) + "</div>" + c.wx.map((w) => '<div class="rc-wh" style="left:' + w + '%">' + img(R + "wheel") + "</div>").join("") + "</div>";
    };

    const board = U.el("div", "rc-board idle");
    board.dataset.tap = "1";
    board.innerHTML =
      '<div class="rc-far"></div><div class="rc-mids"></div><div class="rc-grass"></div><div class="rc-road"></div><div class="rc-shade a"></div><div class="rc-shade n"></div>' +
      '<div class="rc-line rc-start"></div><div class="rc-line rc-finish"><div class="rc-flag a">' + img(R + "flag") + "</div></div>" +
      '<div class="rc-cars"></div><div class="rc-fronts"></div>' +
      [[38, 0], [52, 0.13], [66, 0.27], [80, 0.35]].map((q) => '<div class="rc-wind" style="top:' + q[0] + "%;left:" + (q[0] % 30) * 2 + "%;width:" + (90 + q[0]) + "px;--dl:-" + q[1] + 's"></div>').join("") +
      Array.from({ length: 10 }, (_, i) => '<div class="rc-snow" style="left:' + ((i * 37) % 110) + "%;--p:" + (6 + ((i * 5) % 8)) + "px;--t:" + (5 + (i % 4)) + "s;--dl:-" + i * 0.9 + 's"></div>').join("") +
      '<div class="rc-map"><b class="o"></b><b class="m">' + img(R + "kid") + "</b>" + img(R + "flag") + "</div>" +
      '<div class="rc-light hide">' + img(R + "light") + '<i></i><i></i><i></i></div><div class="rc-big"></div><div class="rc-tap">' + KP.E("👆") + "콕콕!</div>";
    const me = U.el("div", "rc-car idle");
    const opp = U.el("div", "rc-car idle");
    U.$(".rc-cars", board).append(opp, me);
    const pick = U.el("div", "rc-pick", "<h2>어떤 차를 탈까요?</h2>");
    // 차 고르는 화면의 빈 곳을 눌러도 반응. 거듭 누르면 차들이 살짝 흔들림
    KP.toy.poke(ctx, pick, { skip: ".rc-opt", nudge: () => [...pick.querySelectorAll(".rc-opt")] });
    const opts = U.el("div", "rc-opts");
    pick.appendChild(opts);
    board.appendChild(pick);
    ctx.body.appendChild(board);
    Object.assign(ctx, { board, me, opp, pick, opts, light: U.$(".rc-light", board), bigEl: U.$(".rc-big", board), tapEl: U.$(".rc-tap", board) });
    const farEl = U.$(".rc-far", board),
      roadEl = U.$(".rc-road", board),
      grassEl = U.$(".rc-grass", board),
      startEl = U.$(".rc-start", board),
      finEl = U.$(".rc-finish", board),
      mapEl = U.$(".rc-map", board),
      mapMe = U.$(".m", mapEl),
      mapOpp = U.$(".o", mapEl);
    // 달리는 중 처음 나오는 그림 때문에 멈칫하지 않게 미리 풀어 두기
    ctx.warm = ["far-1", "far-2", "far-3", "grass-1", "grass-2", "grass-3", "road", "trophy", "flag"].map((n) => {
      const im = new Image();
      im.src = R + n + ".webp";
      if (im.decode) im.decode().catch(() => {});
      return im;
    });

    /** 길가에 서 있는 것들: 뒤(울타리와 길 사이)·앞(길 아래 풀밭). 배경마다 다름 */
    ctx.props = (t) => {
      const P = (k) => [C + "pose/" + k + "-happy", 1, "pal"];
      const extra = [[C + "sunflower", 0.72], [C + "jack-o-lantern", 0.5], [C + "snowman-without-snow", 0.85], [C + "star", 0.5]][t];
      const mids = [P("rabbit"), [R + "tyres", 0.8], P("dog"), extra, P("cat"), P("pig"), [R + "cone", 0.5], P("lion"), extra, P("elephant")];
      const fr = [[C + "tulip", 0.8], [C + "sunflower", 0.9], [C + "snowman-without-snow", 0.95], [R + "cone", 0.7]][t];
      const fronts = [[R + "cone", 0.75], fr, [R + "tyres", 1.1], fr, [R + "cone", 0.75], fr];
      const fill = (sel, L) => {
        const box = U.$(sel, board);
        box.innerHTML = "";
        return L.map((q, i) => {
          const e = U.el("div", "rc-it " + (q[2] || ""), '<div class="in">' + img(q[0]) + "</div>");
          e.style.setProperty("--dl", "-" + ((i * 0.37) % 1.4).toFixed(2) + "s");
          box.appendChild(e);
          return { e, k: q[1] };
        });
      };
      ctx.mids = fill(".rc-mids", mids);
      ctx.fronts = fill(".rc-fronts", fronts);
      ctx.layProps && ctx.W && ctx.layProps();
    };

    /** 말이 끝날 때까지(가장 짧게 min, 말이 안 끝나도 max 까지만) 기다림 — 소리가 안 나는 기기에서 멈추지 않게 */
    ctx.heard = (p, min, max) => Promise.all([ctx.wait(min), Promise.race([p || Promise.resolve(), ctx.wait(max)])]);
    ctx.ctl = { state: "pick" };
    ctx.losses = 0;
    ctx.round = 0;

    ctx.size = () => {
      const W = board.clientWidth,
        H = board.clientHeight;
      if (!W || !H) return;
      const tall = H > W;
      board.classList.toggle("tall", tall);
      ctx.W = W;
      ctx.H = H;
      // 울타리 아래가 화면의 fy, 길은 rt 부터 rh 만큼 (배경 그림에서 울타리 아래 = 위에서 77%)
      const fy = H * (tall ? 0.27 : 0.31),
        fh = Math.round(fy / 0.77),
        fw = Math.round((fh * 2048) / 323),
        rt = Math.round(H * (tall ? 0.37 : 0.4)),
        rh = Math.round(H * (tall ? 0.41 : 0.5)),
        rw = Math.round((rh * 800) / 520);
      const cw = Math.round(U.clamp(Math.min(W * (tall ? 0.6 : 0.34), rh * (tall ? 0.86 : 1.14)), 96, 400));
      const set = (k, v) => board.style.setProperty(k, Math.round(v) + "px");
      set("--fh", fh);
      set("--fw", fw);
      set("--rt", rt);
      set("--rh", rh);
      set("--rw", rw);
      ctx.gw = Math.round((H - rt - rh) * 7.3);
      set("--gw", ctx.gw);
      set("--cw", cw);
      set("--fz", U.clamp(rh * 0.13, 24, 48));
      set("--fs", U.clamp(H * 0.24, 70, 170));
      ctx.cw = cw;
      ctx.fw = fw;
      ctx.rw = rw;
      ctx.rt = rt;
      ctx.rh = rh;
      // 바퀴가 닿는 땅: 상대는 위 차선, 나는 아래 차선
      ctx.oppY = rt + rh * 0.44 - cw * 0.62;
      ctx.meY = rt + rh * 0.87 - cw * 0.62;
      ctx.startX = Math.round(W * 0.03);
      ctx.finishX = Math.round(W - cw * (tall ? 1.0 : 1.12) - W * 0.02);
      ctx.K = Math.max(W * 3.4, 2300); // 경주 한 번에 흐르는 길 길이
      ctx.mapW = mapEl.clientWidth - mapMe.offsetWidth;
      ctx.layProps();
      ctx.put();
    };
    ctx.layProps = () => {
      if (!ctx.mids) return;
      const ph = U.clamp(ctx.H * 0.2, 54, 150); // 응원하는 친구 키
      ctx.mids.forEach((o) => {
        o.w = Math.round(ph * 1.12 * o.k);
        o.y = Math.round(ctx.rt - o.w * 0.955);
        o.e.style.setProperty("--w", o.w + "px");
      });
      const top = ctx.rt + ctx.rh,
        fs = U.clamp((ctx.H - top) * 1.15, 44, 120);
      ctx.fronts.forEach((o) => {
        o.w = Math.round(fs * o.k);
        o.y = Math.round(ctx.H - o.w * 0.97 - (ctx.H - top) * 0.06);
        o.e.style.setProperty("--w", o.w + "px");
      });
      ctx.midGap = Math.max(ph * 1.75, ctx.W / 6);
      ctx.frGap = Math.max(ctx.W / 2.6, 260);
    };
    /** 진행(0~1) → 차·길·풍경 자리. 앞선 차가 나아간 만큼 세상이 뒤로 흐르고, 결승선은 앞선 차가 1 이 될 때 딱 닿음 */
    ctx.put = () => {
      const c = ctx.ctl || {},
        p = c.p || 0,
        o = c.o || 0;
      if (!ctx.W || !ctx.mids) return;
      const lead = Math.max(p, o),
        S = ctx.K * lead + (c.coast || 0),
        span = ctx.finishX - ctx.startX;
      ctx.S = S;
      // 뒤처진 차는 화면에서 조금 더 떨어져 보이게(누가 앞인지 한눈에), 그래도 화면 밖으로는 안 나감
      const at = (q, edge) => Math.max(edge, ctx.startX + q * span - (lead - q) * ctx.W * 0.45);
      ctx.px = at(p, ctx.startX);
      ctx.ox = at(o, Math.min(ctx.startX, -ctx.cw * 0.2));
      const mv = (e, x, y) => (e.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y || 0).toFixed(1) + "px,0)");
      const base = ctx.base || 0; // 지난 경주까지 흐른 만큼 (다음 경주 때 풍경이 제자리로 튀지 않게)
      mv(farEl, -(((S + base) * 0.13) % ctx.fw));
      mv(grassEl, -((S + base) % ctx.gw));
      mv(roadEl, -((S + base) % ctx.rw));
      const run = (L, gap, d) => {
        const T = gap * L.length;
        L.forEach((q, i) => {
          let x = (i * gap - (S + base) * d) % T;
          if (x < -q.w) x += T;
          const off = x > ctx.W + 20;
          if (off && q.off) return;
          q.off = off;
          mv(q.e, x, q.y);
        });
      };
      run(ctx.mids, ctx.midGap, 0.72);
      run(ctx.fronts, ctx.frGap, 1.22);
      mv(startEl, Math.max(-60, ctx.startX + ctx.cw * 1.04 + 10 - S));
      mv(finEl, Math.min(ctx.W * 2, ctx.finishX + ctx.cw * 0.62 + ctx.K * (1 - lead) - (c.coast || 0)));
      mv(me, ctx.px, ctx.meY);
      mv(opp, ctx.ox, ctx.oppY);
      mv(mapMe, p * ctx.mapW);
      mv(mapOpp, o * ctx.mapW);
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));

    ctx.bigText = (t) => {
      ctx.bigEl.classList.toggle("word", typeof t === "string");
      ctx.bigEl.classList.toggle("l", t === "1등!"); // 이긴 차는 오른쪽에 있으니 왼쪽에
      ctx.bigEl.textContent = t;
      U.replay(ctx.bigEl, "show");
    };
    // 먼지: 점토 뭉치 14개를 돌려 씀 (새로 만들지 않아 저가 태블릿에서도 가벼움)
    const puffs = Array.from({ length: 14 }, () => {
      const d = U.el("div", "rc-dust");
      board.appendChild(d);
      return d;
    });
    let pi = 0;
    const dust = (x, y, n, k) => {
      for (let i = 0; i < n; i++) {
        const d = puffs[pi++ % puffs.length];
        if (!d.animate) return;
        const s = ((ctx.cw / 200) * (k || 1) * U.randf(0.6, 1.25)).toFixed(2),
          X = x + U.randf(-8, 8),
          Y = y + U.randf(-10, 2);
        d.getAnimations && d.getAnimations().forEach((a) => a.cancel());
        d.animate(
          [
            { transform: "translate(" + X + "px," + Y + "px) scale(" + s * 0.45 + ")", opacity: 0.95 },
            { transform: "translate(" + (X - U.randf(60, 120)) + "px," + (Y - U.randf(14, 44)) + "px) rotate(-70deg) scale(" + s * 1.5 + ")", opacity: 0 },
          ],
          { duration: U.randf(480, 720), easing: "ease-out" }
        );
      }
    };
    ctx.dust = dust;
    const vroom = (pitch) => {
      A.tone(90 + pitch * 60, { to: 160 + pitch * 90, dur: 0.16, vol: 0.12, type: "triangle" });
      A.noise({ dur: 0.08, vol: 0.05, lp: 500 });
    };

    // 판 아무 데나 콕 → 내 차 달리기
    ctx.fast(board, () => {
      const c = ctx.ctl;
      if (c.state === "race") {
        c.pT = Math.min(1, c.pT + 1 / c.taps);
        c.tapN++;
        c.lastTap = c.t;
        dust(ctx.px + ctx.cw * 0.14, ctx.meY + ctx.cw * 0.6, 2, 1);
        U.replay(me, "kick");
        vroom(c.p);
        if (c.tapN === 3) ctx.tapEl.style.display = "none";
      } else if (c.state === "ready") {
        // 출발 기다리는 동안: 빵빵 + 부릉부릉 들썩
        U.replay(me, "kick");
        dust(ctx.px + ctx.cw * 0.14, ctx.meY + ctx.cw * 0.6, 1, 0.9);
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12, when: 0.16 });
      }
    });

    ctx.frame = (dt) => {
      const c = ctx.ctl;
      if (c.state !== "race" && c.state !== "end") return;
      if (c.state === "race") {
        // 내 차: 목표 위치로 부드럽게 (최고 속도 제한)
        const d = c.pT - c.p;
        // 최고 속도: 아무리 빨리 연타해도 결승까지 4~5초는 달리게 (예전 0.45 → 2.2초 만에 끝)
        c.p += Math.min(d, Math.max(0.1 * dt, d * 4 * dt), c.vmax * dt);
        // 상대 차: 기본 속도 + 아이가 뒤처지면 살짝 느려짐
        const gap = c.o - c.p;
        // 열심히 누르는 중이면 상대가 살짝 봐줌 (안 누르면 그냥 달림)
        const trying = c.t - (c.lastTap || -9) < 1.5;
        let v = c.ov * (trying ? (gap > 0.12 ? 0.55 : gap > 0.04 ? 0.8 : 1) : 1);
        // 내 차가 한참 앞서면 상대도 조금 힘을 내서 '비슷하게' 달림 (그래도 계속 누르면 내가 이김: 최고 속도가 더 빠름)
        if (gap < -0.08) v *= gap < -0.2 ? 1.6 : 1.3;
        if (c.t < 1) v *= c.t; // 천천히 출발
        c.o = Math.min(1, c.o + v * dt);
        c.t += dt;
        if (c.p >= 1 || c.o >= 1) {
          c.state = "end";
          ctx.finish(c.p >= 1);
        }
      }
      // 결승선을 지나면 그대로 스르르 미끄러지다 멈춤
      if (c.state === "end" && c.p >= 1) c.coast = (c.coast || 0) + (c.cv = (c.cv == null ? Math.min(900, ctx.K * 0.16) : c.cv) * Math.pow(0.12, dt)) * dt;
      ctx.put();
      // 바퀴 굴리기: 길이 흐른 만큼 + 화면에서 나아간 만큼
      const deg = 360 / (Math.PI * ctx.cw * 0.225);
      wheels.forEach((w, i) => (w.style.transform = "rotate(" + (((ctx.S + (i < 2 ? ctx.px : ctx.ox)) * deg) % 360).toFixed(1) + "deg)"));
      // 달리는 동안 먼지 폴폴
      const v = (ctx.S - (c.lS || 0)) / Math.max(dt, 0.001);
      c.lS = ctx.S;
      c.dT = (c.dT || 0) - dt;
      if (v > 60 && c.dT < 0) {
        c.dT = 0.15;
        dust(ctx.px + ctx.cw * 0.12, ctx.meY + ctx.cw * 0.6, 1, 0.8);
        if (c.state === "race") dust(ctx.ox + ctx.cw * 0.12, ctx.oppY + ctx.cw * 0.6, 1, 0.7);
      }
      const fast = c.state === "race" && c.p - (c.lp || 0) > 0.11 * dt;
      c.lp = c.p;
      c.fast = fast ? 0.35 : (c.fast || 0) - dt;
      const fg = c.fast > 0;
      if (fg !== c.fg) board.classList.toggle("fastgo", (c.fg = fg));
    };
    let wheels = [];
    ctx.dress = (car, foe) => {
      me.className = opp.className = "rc-car idle";
      me.innerHTML = ctx.carHTML(car, "kid");
      opp.innerHTML = ctx.carHTML(foe, ctx.rival);
      mapOpp.innerHTML = KP.E(ctx.rival);
      wheels = [...me.querySelectorAll(".rc-wh"), ...opp.querySelectorAll(".rc-wh")];
    };

    ctx.finish = async (won) => {
      ctx.hint(null);
      ctx.tapEl.style.display = "none";
      if (won) {
        ctx.losses = 0;
        ctx.bigText("1등!");
        A.sfx("levelup");
        // 웃긴 순간: 앞바퀴 번쩍! + 트로피가 차 위로 뿅
        U.replay(me, "win");
        const cup = U.el("div", "rc-cup", img(R + "trophy"));
        me.appendChild(cup);
        const br = board.getBoundingClientRect();
        KP.confetti(36, br.left + ctx.px + ctx.cw * 0.6, br.top + ctx.meY);
        A.tone(392, { dur: 0.13, vol: 0.12, type: "square" });
        A.tone(392, { dur: 0.22, vol: 0.12, type: "square", when: 0.19 });
        const yay = KP.voice.say("우승! 1등이에요!");
        ctx.score.add();
        ctx.round++;
        await ctx.heard(yay, 1200, 3000);
        if (!ctx._active || ctx.ctl.state !== "end") return;
        const big = ctx.round % 4 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 레이싱 챔피언!" : "결승선 통과!" });
        if (ok) this.showPick(ctx);
      } else {
        ctx.losses++;
        ctx.bigText("아깝다!");
        me.classList.add("lose");
        dust(ctx.px + ctx.cw * 0.86, ctx.meY + ctx.cw * 0.3, 3, 1.1);
        // 진 판 = 가벼운 틀림(흔들기 없이 부드러운 소리) → 이번 판 열쇠 별 없음, 계속 지면 틀 규칙(5번)대로 단계가 내려감.
        // 다음 경주는 상대가 느긋해짐(아래 T 의 losses)이라 지는 판이 길게 이어지지 않음
        ctx.miss(null, "아깝다! 다시 해 볼까? 콕콕 더 빨리 눌러 봐요!");
        await ctx.wait(2600);
        if (ctx._active) this.race(ctx, ctx.myCar, true);
      }
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.losses = 0;
    ctx.base = ctx.S = 0;
    ctx.board.classList.remove("t1", "t2", "t3");
    ctx.props(0);
    requestAnimationFrame(() => {
      ctx.size();
      ctx.loop((dt) => ctx.frame(dt));
    });
    this.showPick(ctx);
  },
  showPick(ctx) {
    const U = KP.u;
    ctx.base = (ctx.base || 0) + (ctx.S || 0);
    ctx.S = 0;
    ctx.ctl = { state: "pick", p: 0, o: 0 };
    ctx.board.classList.add("idle");
    ctx.board.classList.remove("fastgo");
    ctx.me.innerHTML = ctx.opp.innerHTML = "";
    ctx.put();
    ctx.pick.style.display = "";
    ctx.opts.innerHTML = "";
    ctx.light.classList.add("hide");
    ctx.tapEl.style.display = "none";
    ctx.say("어떤 차를 탈까요? 골라 봐요! 🏎️");
    const btns = ctx.CARS.map((c, i) => {
      const b = U.el("button", "rc-opt", '<div class="rc-car idle">' + ctx.carHTML(c, "kid") + "</div><span>" + c.name + "</span>");
      b.style.setProperty("--i", i);
      // 축하 중에 콕콕 누르던 손가락이 이 단추가 나타난 자리에서 떨어지면 저절로 골라졌음 → 나타난 뒤 새로 누른 것만 받음
      b.addEventListener("pointerdown", () => (b._dn = true));
      ctx.tap(b, (e) => {
        if (ctx.ctl.state !== "pick" || (e && e.isTrusted && !b._dn)) return;
        ctx.ctl.state = "chosen";
        b.classList.add("sel");
        U.replay(b, "jump");
        KP.audio.sfx("select");
        // 말이 끝난 뒤 출발선으로 (예전엔 "출발 준비!"가 다음 안내에 잘렸음)
        ctx.heard(KP.voice.say(c.name + " 출발 준비!"), 900, 4500).then(() => ctx._active && ctx.ctl.state === "chosen" && this.race(ctx, c));
      });
      ctx.opts.appendChild(b);
      return b;
    });
    ctx.hint(() => btns[0], "타고 싶은 차를 콕 눌러요!");
  },
  async race(ctx, car, again) {
    const U = KP.u,
      A = KP.audio;
    ctx.myCar = car;
    ctx.pick.style.display = "none";
    const others = ctx.CARS.filter((c) => c !== car);
    const oc = U.pick(others);
    if (again) ctx.base = (ctx.base || 0) + (ctx.S || 0);
    // 이긴 뒤 새 경주면 배경·상대 친구를 바꿈 (진 뒤 다시 달릴 때는 그대로)
    if (!again) {
      ctx.rival = ["🦊", "🐻", "🐧", "🐨"][ctx.round % 4];
      ctx.board.classList.remove("t1", "t2", "t3");
      if (ctx.round % 4) ctx.board.classList.add("t" + (ctx.round % 4));
      ctx.props(ctx.round % 4);
    }
    ctx.dress(car, oc);
    ctx.board.classList.remove("idle", "fastgo");
    ctx.size();
    const lv = ctx.level;
    // 상대 차가 끝까지 가는 시간(초): 질수록 느긋해짐
    // 3~4세 연타(초당 3~4번) 기준 (흉내 계산, 0.35 흔들림): 1단계는 초당 2.5번도 여유 있게 이김,
    // 2단계는 초당 2.5번이면 아슬아슬하게 이김, 3단계는 초당 3번 이상 '집중해서' 누르면 이김(초당 2.5번은 짐)
    // (2차 보완의 [12,10.5,9]초·[26,32,38]번은 초당 4번으로도 3단계를 거의 못 이겼음)
    const T = [13, 11.5, 10.5][lv - 1] + Math.min(ctx.losses, 3) * 2.5;
    ctx.ctl = { state: "ready", p: 0, pT: 0, o: 0, ov: 1 / T, t: 0, taps: [22, 26, 30][lv - 1], vmax: [0.2, 0.22, 0.24][lv - 1], tapN: 0 };
    ctx.put(); // 출발선에 세우기 (예전엔 출발 신호 동안 지난 경주 자리에 서 있었음)
    const quick = again || ctx.round > 0; // 한 번 이겨 봤으면 안내·기다림을 줄이고 바로 셋·둘·하나
    const told = ctx.say("화면을 콕콕콕 빨리 누르면 내 차가 달려요!", !quick);
    // 출발 신호 (진 뒤 다시 달릴 때는 기다림을 줄이고 바로 셋·둘·하나)
    const L = ctx.light,
      lamps = L.querySelectorAll("i");
    ctx.bigEl.classList.remove("show"); // 나갔다 다시 와도 지난 글자가 뜨지 않게
    L.classList.remove("hide");
    lamps.forEach((l) => (l.className = ""));
    const run = ctx.ctl;
    await ctx.heard(told, quick ? 600 : 1700, 7000);
    if (!ctx._active || ctx.ctl !== run) return; // 기다리는 사이 나갔다 다시 온 판
    const SAY = ["셋", "둘", "하나!"]; // "하나"(1.1초)는 0.85초 박자에 "출발!"에 잘림 → 짧은 "하나!"(0.47초)
    for (let i = 0; i < 3; i++) {
      lamps[i].className = "r";
      ctx.bigText(3 - i);
      KP.voice.say(SAY[i]);
      A.note("C5", { inst: "bell", dur: 0.3, vol: 0.22 });
      await ctx.wait(850);
      if (!ctx._active) return;
    }
    lamps.forEach((l) => (l.className = "g"));
    ctx.bigText("출발!");
    KP.voice.say("출발!");
    A.note("C6", { inst: "bell", dur: 0.6, vol: 0.28 });
    ctx.ctl.state = "race";
    ctx.me.classList.remove("idle");
    ctx.opp.classList.remove("idle");
    ctx.dust(ctx.px + ctx.cw * 0.12, ctx.meY + ctx.cw * 0.6, 4, 1.3);
    ctx.tapEl.style.display = "";
    ctx.hint(() => ctx.me, "화면을 콕콕콕 눌러요!");
    ctx.after(1500, () => L.classList.add("hide"));
  },
});

;

/* ==== js/games/play/rocket.js ==== */
/* 로켓 발사 — 숫자를 차례대로 눌러 로켓에 힘을 모으고, 발사! 우주를 지나 다른 별에 착륙! (점토 발사장)
   1단계: 1→5 세기 / 2단계: 1→10 세기 / 3단계: 10→1 카운트다운
   - 누를 때마다 큰 숫자 + 목소리, 발사탑 전구가 하나씩 켜지고 로켓이 점점 더 덜덜, 연기 뭉게뭉게
   - 발사: 탑이 비켜나고 불꽃·연기 → 땅이 아래로 멀어짐 → 별·행성 지나기(누르면 반짝!) → 착륙 → 친구가 뿅 내려 인사
   - 가는 곳 5군데(달·화성·얼음 별·사탕 별·꽃 별)가 판마다 바뀜: 땅·꾸밈·지나가는 것·마중 나온 친구·불빛 색이 다름.
     오른쪽 위 동그라미가 이번에 갈 곳 — 누르면 다른 곳으로 바꿀 수 있음(안 눌러도 됨). 차례는 저장(rocket:go)해 열 때마다 이어짐
   - 그림 assets/rocket: bg-l·bg-p(발사장), ship·flame·pad·tower·smoke, land-<별>, stars-far·near, alien·unicorn·saucer·ringed·globe·rock·ice·flag.
     그림은 모두 정사각 틀 가운데에 맞춘 것 → 같은 이름으로 바꿔 끼우면 됨(창 자리는 아래 --wx·--wy·--wr) */
"use strict";
KP.game({
  id: "rocket",
  icon: "🚀",
  art: "clay",
  name: "로켓 발사",
  cat: "play",
  levels: 3,
  hardMiss: 4, // 한 판에 숫자를 5~10번 누르니, 4번 넘게 틀린 판만 "힘들었던 판"으로 침 (기본 2)
  score: "🚀",
  setup(ctx) {
    const U = KP.u;
    KP.css("rocket", `
      .rk-scene{flex:1;min-height:0;position:relative;margin:0 12px 8px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);--wx:50%;--wy:44.3%;--wr:11.2%;
        background:linear-gradient(180deg,#0c1140 0%,#1b2168 45%,#3a2f86 80%,#5a3f96 100%)}
      .rk-scene.reset,.rk-scene.reset *{transition:none!important} /* 새 판은 로켓이 바로 발사대에 (예전엔 하늘에서 스르르 내려오는 중에 숫자를 눌렀음) */
      .rk-scene img{pointer-events:none;-webkit-user-drag:none;display:block}
      .rk-cam{position:absolute;inset:0}
      .rk-scene.go .rk-cam{animation:rk-quake .11s linear 14 alternate}
      @keyframes rk-quake{from{transform:translate(-3px,2px)}to{transform:translate(3px,-3px)}}
      /* 우주: 별 두 겹이 다른 빠르기로 흐름 */
      .rk-neb{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 24%,rgba(150,90,200,.42),transparent 46%),radial-gradient(ellipse at 84% 62%,rgba(70,140,220,.38),transparent 48%)}
      .rk-st,.rk-earth,.rk-moon,.rk-rocket{will-change:transform} /* 발사 순간 멈칫하지 않게 층을 미리 만들어 둠 */
      .rk-st{position:absolute;left:0;right:0;top:calc(var(--t)*-1);bottom:0;pointer-events:none;background-size:var(--t) var(--t)}
      .rk-st.far{--t:460px;background-image:url(assets/rocket/stars-far.webp)}
      .rk-st.near{--t:620px;background-image:url(assets/rocket/stars-near.webp)}
      .rk-scene.fly .rk-st{animation:rk-stream 1.1s linear infinite}
      .rk-scene.fly .rk-st.near{animation-duration:.7s}
      @keyframes rk-stream{to{transform:translateY(var(--t))}}
      .rk-dash{position:absolute;left:var(--x);top:-30%;width:5px;height:22%;border-radius:4px;background:linear-gradient(transparent,rgba(255,246,220,.75));opacity:0}
      .rk-scene.fly .rk-dash{animation:rk-dash .55s linear infinite;animation-delay:var(--dl)}
      @keyframes rk-dash{0%{opacity:1;transform:none}100%{opacity:1;transform:translateY(calc(var(--sh)*1.6))}}
      /* 발사장: 통째로 아래로 멀어짐. 위쪽은 우주 색으로 녹아듦 */
      .rk-earth{position:absolute;left:0;right:0;bottom:0;height:var(--eh);pointer-events:none;background:#213082 url(assets/rocket/bg-l.webp) 50% 100%/cover no-repeat} /* 높이는 그림 전체 → 맨 위 밤하늘색이 우주로 이어짐 */
      .rk-scene.tall .rk-earth{background-image:url(assets/rocket/bg-p.webp);background-size:100% 100%}
      .rk-earth::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:calc(var(--sh)*.7);background:linear-gradient(rgba(33,48,130,0),#213082)}
      .rk-scene.fly .rk-earth,.rk-scene.land .rk-earth{transform:translateY(calc(var(--eh) + var(--sh)*.7));transition:transform 1.7s cubic-bezier(.55,.05,.75,.6)}
      .rk-scene.land .rk-earth{visibility:hidden}
      .rk-tw{position:absolute;left:var(--x);bottom:calc(var(--sh)*var(--y));width:var(--p);height:var(--p);animation:rk-tw 2.4s ease-in-out infinite;animation-delay:var(--dl);background:radial-gradient(closest-side,#fff8d8,rgba(255,240,190,.5) 35%,transparent)}
      @keyframes rk-tw{50%{opacity:.15;transform:scale(.6)}}
      .rk-padbase,.rk-tower{position:absolute;aspect-ratio:1}
      .rk-padbase{left:50%;width:var(--pw);margin-left:calc(var(--pw)/-2);bottom:calc(var(--pb) - var(--pw)*.34)}
      .rk-padbase::before{content:"";position:absolute;left:-5%;right:-9%;top:51%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.6),rgba(40,45,20,0))}
      .rk-tower::before{content:"";position:absolute;left:30%;right:22%;bottom:-2%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.6),rgba(40,45,20,0))}
      .rk-padbase img,.rk-tower img{position:relative;width:100%;height:100%}
      .rk-tower{height:calc(var(--rs)*1.1);left:calc(50% + var(--rs)*.52);margin-left:calc(var(--rs)*-.55);bottom:calc(var(--pb) + var(--pw)*.04);transform-origin:50% 100%}
      .rk-scene.go .rk-tower{transform:rotate(13deg);transition:transform .5s cubic-bezier(.4,1.5,.5,1)}
      /* 발사탑 전구: 누른 만큼 켜짐 */
      .rk-bulbs{position:absolute;left:50%;top:9%;bottom:7%;width:0;display:flex;flex-direction:column-reverse;justify-content:space-around;align-items:center}
      .rk-bulbs i{flex:0 0 auto;width:var(--bw);height:var(--bw);margin:0 calc(var(--bw)/-2);border-radius:50%;background:radial-gradient(circle at 34% 28%,#f8eedd 0 12%,#c9b8a4 45%,#9b8878);box-shadow:0 2px 3px rgba(60,20,20,.45)}
      .rk-bulbs i.on{background:radial-gradient(circle at 34% 28%,#fff 0 16%,#ffe25e 48%,#f3a51e);box-shadow:0 0 0 3px rgba(255,226,94,.4),0 0 14px 4px rgba(255,214,80,.75);animation:rk-bulb .4s cubic-bezier(.3,1.7,.5,1)}
      @keyframes rk-bulb{0%{transform:scale(.5)}55%{transform:scale(1.6)}}
      /* 도착하는 별 */
      .rk-moon{position:absolute;left:50%;width:var(--lw);margin-left:calc(var(--lw)/-2);aspect-ratio:1280/460;top:calc(100% - var(--lt));background-size:100% 100%;transform:translateY(calc(var(--lt)*1.7));pointer-events:none}
      .rk-moon::after{content:"";position:absolute;left:calc(50% - var(--rs)*.4);width:calc(var(--rs)*.92);top:calc(var(--sk) - var(--rs)*.045);height:calc(var(--rs)*.13);border-radius:50%;background:radial-gradient(closest-side,rgba(40,30,70,.55),rgba(40,30,70,0));opacity:0}
      .rk-scene.landed .rk-moon::after{opacity:1;transition:opacity .15s}
      .rk-scene.land .rk-moon{transform:none;transition:transform 1.8s cubic-bezier(.2,.8,.3,1)}
      .rk-deco{position:absolute;width:var(--ds);height:var(--ds);margin-left:calc(var(--ds)/-2)}
      .rk-deco::before,.rk-pal::before{content:"";position:absolute;left:8%;right:0;bottom:-1%;height:14%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,30,70,.5),rgba(40,30,70,0))}
      .rk-deco img{position:relative;width:100%;height:100%}
      .rk-go{position:absolute;right:12px;top:12px;z-index:6;width:clamp(76px,8.4vw,104px);height:clamp(76px,8.4vw,104px);border-radius:50%;padding:0;border:0;
        box-shadow:0 0 0 5px #fff7e3,0 9px 0 0 #d9c39a,0 12px 14px 4px rgba(10,14,60,.35);background:radial-gradient(circle at 32% 26%,var(--g1),var(--g2) 78%);transition:opacity .4s}
      .rk-go img{position:absolute;left:18%;top:18%;width:64%;height:64%}
      .rk-go:active{transform:translateY(4px) scale(.95)}
      .rk-scene.go .rk-go{opacity:0;pointer-events:none}
      .rk-thing{position:absolute;pointer-events:none;width:var(--w);height:var(--w);top:0;opacity:0;transform:translateY(-130%)}
      .rk-thing img{width:100%;height:100%}
      .rk-scene.fly .rk-thing{pointer-events:auto;touch-action:none;animation:rk-pass 2.6s linear forwards;animation-delay:var(--dl)}
      @keyframes rk-pass{0%{transform:translateY(-130%);opacity:1}100%{transform:translateY(calc(var(--sh) + 30%));opacity:1}}
      .rk-thing.hit>*{animation:rk-hit .6s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rk-hit{50%{transform:scale(1.4) rotate(180deg)}100%{transform:scale(1) rotate(360deg)}}
      .rk-rocket{position:absolute;left:50%;bottom:0;width:var(--rs);height:var(--rs);margin-left:calc(var(--rs)/-2);z-index:3;pointer-events:none;transform:translateY(calc(var(--by)*-1))}
      .rk-scene.fly .rk-rocket{transform:translateY(calc(var(--fy)*-1));transition:transform 1.5s cubic-bezier(.5,0,.4,1)}
      .rk-scene.land .rk-rocket{transform:translateY(calc(var(--ly)*-1));transition:transform 2.1s cubic-bezier(.35,.3,.45,1)}
      .rk-ship{position:absolute;inset:0;transform-origin:50% 100%}
      .rk-ship.shake{animation:rk-shake .09s linear infinite alternate}
      @keyframes rk-shake{from{transform:translate(calc(var(--a,0)*-1px),calc(var(--a,0)*.5px))}to{transform:translate(calc(var(--a,0)*1px),calc(var(--a,0)*-.5px))}}
      .rk-scene.fly .rk-ship{animation:rk-sway 1.5s ease-in-out infinite alternate}
      @keyframes rk-sway{from{transform:translateX(-5%) rotate(-5deg)}to{transform:translateX(5%) rotate(5deg)}}
      .rk-ship.charge{animation:rk-charge .32s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rk-charge{30%{transform:scale(1.07,.92)}65%{transform:scale(.96,1.05)}}
      .rk-scene.landed .rk-ship{animation:rk-thud .55s cubic-bezier(.3,1.4,.5,1)}
      @keyframes rk-thud{25%{transform:scale(1.13,.84)}60%{transform:scale(.96,1.06)}}
      .rk-img{position:absolute;inset:0}
      .rk-img>img{width:100%;height:100%}
      .rk-win{position:absolute;left:var(--wx);top:var(--wy);width:calc(var(--wr)*2);height:calc(var(--wr)*2);margin:calc(var(--wr)*-1) 0 0 calc(var(--wr)*-1);border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 30%,#4d6db4,#243668)}
      .rk-win img{position:absolute;left:5%;top:17%;width:90%;height:90%;animation:rk-look 3.2s ease-in-out infinite}
      @keyframes rk-look{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg) translateY(-4%)}}
      .rk-win::after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(135deg,rgba(255,255,255,.5) 0 20%,transparent 38%);box-shadow:inset 0 3px 7px rgba(10,20,60,.5)}
      .rk-scene.hello .rk-win img{opacity:0}
      .rk-flame{position:absolute;left:50%;top:91%;width:calc(var(--rs)*.56);height:calc(var(--rs)*.56);margin-left:calc(var(--rs)*-.28);transform-origin:50% 0;transform:scale(.3,0);transition:transform .25s;z-index:-1}
      .rk-flame img{position:relative;width:100%;height:100%}
      .rk-flame::before{content:"";position:absolute;inset:-34% -40%;background:radial-gradient(closest-side,var(--f1),var(--f2) 30%,transparent);opacity:.5}
      .rk-scene.go .rk-flame{transform:scaleY(1);animation:rk-flick .1s linear infinite alternate}
      .rk-scene.land .rk-flame{animation:none;transform:scale(.7,.5)}
      .rk-scene.landed .rk-flame{transform:scale(.3,0)}
      @keyframes rk-flick{from{transform:scale(.94,.92)}to{transform:scale(1.06,1.16)}}
      .rk-puff{position:absolute;width:var(--p);height:var(--p);margin:calc(var(--p)/-2) 0 0 calc(var(--p)/-2);pointer-events:none;z-index:2;background:url(assets/rocket/smoke.webp) 50%/contain no-repeat;animation:rk-puff var(--t) ease-out forwards}
      .rk-puff.f{z-index:4}
      @keyframes rk-puff{0%{transform:scale(.25);opacity:1}65%{opacity:.95}100%{transform:translate(var(--dx),var(--dy)) rotate(40deg) scale(1.5);opacity:0}}
      .rk-big{position:absolute;left:23%;top:42%;transform:translate(-50%,-50%);font-size:clamp(110px,19vw,230px);line-height:1;color:#fffaf0;-webkit-text-stroke:12px #e4573d;paint-order:stroke;white-space:nowrap;
        text-shadow:0 9px 0 #a83420;pointer-events:none;z-index:7;opacity:0}
      .rk-scene.tall .rk-big{left:50%;top:17%;font-size:clamp(110px,25vw,220px)}
      .rk-big.word{color:#ffe25e;font-size:clamp(76px,11.5vw,160px)}
      .rk-scene.tall .rk-big.word{font-size:clamp(84px,21vw,180px)}
      .rk-big.show{animation:rk-big .95s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes rk-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}78%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-65%) scale(.92)}}
      /* 마중 나온 친구(오른쪽)와 타고 온 친구(왼쪽) */
      .rk-pal{position:absolute;bottom:calc(var(--ly) - var(--ps)*.09);width:var(--ps);height:var(--ps);margin-left:calc(var(--ps)/-2);z-index:4;pointer-events:none;opacity:0}
      .rk-pal.host{left:calc(50% + var(--px))}
      .rk-pal.crew{left:calc(50% - var(--px))}
      .rk-pal .b{position:absolute;inset:0;transform-origin:50% 92%}
      .rk-pal .b>img{width:100%;height:100%}
      .rk-pal .b.full>img{width:80%;height:80%;margin:12% 0 0 10%} /* 틀을 꽉 채운 그림은 인형 자세와 키를 맞춤 */
      .rk-pal.host .b{transform:translateY(60%) scale(.3)}
      .rk-scene.hello .rk-pal{opacity:1}
      .rk-scene.hello .host .b{animation:rk-pop .6s cubic-bezier(.3,1.5,.5,1) forwards,rk-hop .7s ease-in-out .6s infinite alternate}
      .rk-scene.hello .crew .b{animation:rk-out .75s cubic-bezier(.4,0,.6,1) both,rk-hop .62s ease-in-out .8s infinite alternate}
      @keyframes rk-pop{0%{transform:translateY(50%) scale(.3)}60%{transform:translateY(-14%) scale(1.06,1.08)}100%{transform:none}}
      @keyframes rk-out{0%{transform:translate(calc(var(--rs)*.62),calc(var(--rs)*-.42)) scale(.35)}50%{transform:translate(calc(var(--rs)*.2),calc(var(--rs)*-.62)) scale(.8) rotate(-150deg)}85%{transform:translate(0,0) rotate(-360deg) scale(1.12,.84)}100%{transform:rotate(-360deg)}}
      @keyframes rk-hop{from{transform:scale(1.03,.96)}to{transform:translateY(-7%) scale(.98,1.03)}}
      .rk-pal .helm{position:absolute;left:21%;top:11%;width:54%;height:54%;border-radius:50%;background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.85) 0 7%,rgba(255,255,255,.12) 20%,rgba(190,225,255,.1) 60%,rgba(215,238,255,.55) 96%);box-shadow:0 0 0 3px rgba(232,241,252,.9)}
      .rk-pal .rk-fl{position:absolute;left:78%;bottom:5%;width:58%;height:58%;transform-origin:20% 100%}
      .rk-pal .rk-fl img{width:100%;height:100%}
      .rk-scene.hello .rk-pal .rk-fl{animation:rk-flag .5s cubic-bezier(.3,1.7,.5,1) .5s both}
      @keyframes rk-flag{0%{transform:translateY(-70%) rotate(-14deg);opacity:0}60%{transform:translateY(4%) scale(1.1,.88);opacity:1}100%{transform:none;opacity:1}}
      /* 조종판 */
      .rk-nums{flex:0 0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1vw,14px);padding:clamp(7px,1vw,12px) clamp(8px,1.4vw,20px) clamp(12px,1.6vw,18px);max-width:calc(100% - 24px);margin:0 auto 10px;
        border-radius:28px;background:radial-gradient(circle at 20% 0,rgba(255,255,255,.22),transparent 55%),linear-gradient(#6c7cc0,#5363a8);box-shadow:inset 0 3px 0 rgba(255,255,255,.3),inset 0 -6px 0 #3f4d8b,0 5px 10px rgba(30,30,80,.28)}
      /* 폰 세로: 늘 다섯 칸씩 (5 하나만 아랫줄로 떨어지지 않게) */
      @media (max-width:599px) and (orientation:portrait){.rk-nums{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding-left:5px;padding-right:5px;width:calc(100% - 12px);max-width:calc(100% - 12px)}.rk-nums .rk-n{width:100%;height:74px;border-radius:20px}}
      /* 작은 폰(너비 380px 아래): 다섯 칸이면 단추가 64px 에 못 미침 → 숫자 5개 이하는 세 칸씩(위 3·아래 2 가운데), 단추가 100px 넘게 */
      @media (max-width:379px) and (orientation:portrait){
        .rk-nums:not(.ten){grid-template-columns:repeat(6,1fr)}
        .rk-nums:not(.ten) .rk-n{grid-column:span 2;height:66px}
        .rk-nums:not(.ten) .rk-n:nth-child(4):nth-last-child(2){grid-column:2/span 2}
        /* 숫자 10개: 다섯 칸 두 줄이면 단추 폭 59px → 네 칸씩 세 줄(4·4·2, 마지막 줄 가운데), 단추 폭 75px 넘게 */
        .rk-nums.ten{grid-template-columns:repeat(8,1fr)}
        .rk-nums.ten .rk-n{grid-column:span 2;height:62px}
        .rk-nums.ten .rk-n:nth-child(9){grid-column:3/span 2}
      }
      /* 숫자 10개: 넓은 화면은 한 줄, 태블릿 세로는 5개씩 두 줄 (1 하나만 아랫줄로 떨어지지 않게) */
      @media (min-width:600px) and (orientation:portrait){.rk-nums.ten{display:grid;grid-template-columns:repeat(5,98px)}.rk-nums.ten .rk-n{width:98px;height:88px}}
      @media (min-width:760px) and (orientation:landscape){
        .rk-nums.ten{display:grid;grid-template-columns:repeat(10,minmax(0,98px));gap:clamp(5px,.9vw,12px);width:100%;max-width:min(1160px,calc(100% - 24px))}
        .rk-nums.ten .rk-n{width:100%}
      }
      .rk-n{width:clamp(72px,8.6vw,104px);height:clamp(72px,8.6vw,98px);border-radius:26px;background:linear-gradient(#fffdf5,#fbeed2);font-size:clamp(42px,5.4vw,62px);line-height:1;color:#23406f;box-shadow:inset 0 3px 0 #fff,0 7px 0 #cdb588,0 10px 10px rgba(20,25,70,.3);
        display:flex;align-items:center;justify-content:center;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*50ms)}
      .rk-n:active{transform:translateY(5px) scale(.94)}
      .rk-n.next{box-shadow:0 0 0 6px #ffc531,0 9px 0 4px #c98f12}
      .rk-n.done{background:linear-gradient(#ffe887,#ffd24a);color:#8a3d00;box-shadow:inset 0 3px 0 #fff3bd,0 5px 0 #d79a12}
      .rk-n.done::after{content:"";position:absolute}
      @media (min-width:600px){.rk-nums:not(.ten) .rk-n{width:clamp(72px,12vw,150px);height:clamp(72px,min(10vw,15vh),118px);font-size:clamp(44px,6.4vw,76px)}}
      /* 발사장도 판마다 다르게: 저녁 → 아침 → 밤, 배웅하는 친구도 바뀜 */
      .rk-sky{position:absolute;inset:0;pointer-events:none}
      .rk-sky.d1{background:linear-gradient(rgba(255,190,110,0) 30%,rgba(255,196,96,.5) 66%,rgba(255,226,120,.2))}
      .rk-sky.d2{background:linear-gradient(rgba(20,30,130,0),rgba(20,32,140,.5) 45%,rgba(16,30,120,.42))}
      .rk-fan{position:absolute;bottom:calc(var(--pb)*.7);width:var(--fan);height:var(--fan);pointer-events:auto;cursor:pointer}
      .rk-fan.a{left:var(--fa)}.rk-fan.b{right:var(--fb)}
      .rk-fan::before{content:"";position:absolute;left:14%;right:10%;bottom:-4%;height:14%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.5),rgba(40,45,20,0))}
      .rk-fan img{position:relative;width:100%;height:100%;object-fit:contain;transform-origin:50% 96%;animation:rk-fan 1.5s ease-in-out infinite alternate}
      .rk-fan.b img{animation-delay:-.8s}
      @keyframes rk-fan{from{transform:rotate(-3deg)}to{transform:rotate(3deg) scale(1.02,.98)}}
      .rk-fan.hop img{animation:rk-fhop .6s cubic-bezier(.3,1.3,.5,1)}
      @keyframes rk-fhop{0%,100%{transform:none}20%{transform:scale(1.16,.8)}55%{transform:translateY(-34%) scale(.93,1.1)}82%{transform:scale(1.08,.92)}}
      /* 순서가 아닌 숫자: 로켓이 푸슉 하고 주저앉고, 불이 안 켜진 전구가 깜빡 */
      .rk-ship.fizz .rk-img{animation:rk-fizz .75s cubic-bezier(.3,1.3,.5,1)}
      @keyframes rk-fizz{0%,100%{transform:none}22%{transform:translateY(3%) scale(1.08,.88)}48%{transform:rotate(-5deg)}72%{transform:rotate(4deg)}}
      .rk-bulbs i.no{animation:rk-no .3s ease-in-out 3}
      @keyframes rk-no{50%{transform:scale(1.45);box-shadow:0 0 0 5px #ff6a4d,0 0 16px 8px rgba(255,120,80,.7)}}
      .rk-nums.off{opacity:.55;pointer-events:none;transition:opacity .4s}
      @media (prefers-reduced-motion:reduce){.rk-tw,.rk-win img,.rk-scene.go .rk-cam{animation:none}}
    `);
    const R = "assets/rocket/",
      C = "assets/clay/";
    const img = (src) => '<img src="' + src + '.webp" alt="" draggable="false">';
    // 가는 곳: say(다가갈 때) / hi(도착 뒤 인사) / msg(축하 글) / pass(지나가는 것 4개) / deco(땅 꾸밈) / g(동그라미 단추 색) / f(불빛 색)
    ctx.PLACES = [
      { k: "moon", name: "달", icon: C + "crescent-moon", say: "달이 보여요! 살살 내려가요~", hi: "달에 도착! 곰돌이 우주인이 안녕~ 하고 손을 흔들어요!", msg: "달 착륙 성공!", who: C + "pose/bear-wave", helm: true,
        g: ["#6f7fd0", "#2f3c86"], f: ["#ffe76a", "#ff9a2e"], pass: [R + "ringed", R + "globe", R + "saucer", C + "star"], deco: [R + "saucer", C + "star", ""] },
      { k: "mars", name: "화성", icon: R + "alien", say: "화성이 보여요! 살살 내려가요~", hi: "화성에 도착! 초록 외계인이 안녕~ 하고 손을 흔들어요!", msg: "화성 도착 성공!", who: R + "alien",
        g: ["#ffb184", "#d5653a"], f: ["#ffd0e8", "#ff5fa8"], pass: [R + "saucer", C + "crescent-moon", R + "ringed", C + "star"], deco: [R + "rock", R + "saucer", R + "rock"] },
      { k: "ice", name: "얼음 별", icon: R + "ice", say: "얼음 별이 보여요! 살살 내려가요~", hi: "얼음 별에 도착! 펭귄이 안녕~ 하고 손을 흔들어요!", msg: "얼음 별 도착 성공!", who: C + "penguin",
        g: ["#5f93d6", "#2c5a9e"], f: ["#c8f6ff", "#3aa8ff"], pass: [R + "globe", R + "ice", R + "ringed", C + "star"], deco: [C + "snowman-without-snow", R + "ice", R + "ice"] },
      { k: "candy", name: "사탕 별", icon: C + "lollipop", say: "사탕 별이 보여요! 살살 내려가요~", hi: "사탕 별에 도착! 토끼가 안녕~ 하고 손을 흔들어요!", msg: "사탕 별 도착 성공!", who: C + "pose/rabbit-wave",
        g: ["#ffd6e6", "#f393b8"], f: ["#fff2a8", "#ff8ac4"], pass: [C + "doughnut", R + "ringed", C + "candy", C + "star"], deco: [C + "lollipop", C + "doughnut", C + "candy"] },
      { k: "flower", name: "꽃 별", icon: C + "tulip", say: "꽃 별이 보여요! 살살 내려가요~", hi: "꽃 별에 도착! 유니콘이 안녕~ 하고 손을 흔들어요!", msg: "꽃 별 도착 성공!", who: R + "unicorn",
        g: ["#d6f0a6", "#8dbb4e"], f: ["#e2ffb0", "#59cf6a"], pass: [C + "rainbow", R + "globe", C + "butterfly", C + "star"], deco: [C + "tulip", C + "sunflower", C + "tulip"] },
    ];
    const TH = ["left:7%;--dl:.2s;--w:var(--w1)", "right:5%;--dl:1s;--w:var(--w2)", "left:20%;--dl:1.7s;--w:var(--w3)", "right:23%;--dl:.6s;--w:var(--w3)"];
    const scene = U.el("div", "rk-scene");
    scene.innerHTML =
      '<div class="rk-cam"><div class="rk-neb"></div><div class="rk-st far"></div><div class="rk-st near"></div>' +
      [12, 30, 67, 88].map((x, i) => '<div class="rk-dash" style="--x:' + x + "%;--dl:-" + [0.1, 0.32, 0.21, 0.45][i] + 's"></div>').join("") +
      '<div class="rk-earth"><div class="rk-sky"></div>' +
      [[11, 9, 0], [32, 14, 0.8], [62, 7, 1.5], [78, 17, 0.4], [90, 30, 1.1]].map((q) => '<div class="rk-tw" style="--x:' + q[0] + "%;--y:" + (1 - q[1] / 100) + ";--p:" + (16 + (q[0] % 3) * 7) + "px;--dl:-" + q[2] + 's"></div>').join("") +
      '<div class="rk-tower">' + img(R + "tower") + '<div class="rk-bulbs"></div></div><div class="rk-padbase">' + img(R + "pad") + '</div><div class="rk-fan a"></div><div class="rk-fan b"></div></div>' +
      TH.map((c) => '<div class="rk-thing" style="' + c + '"></div>').join("") +
      '<div class="rk-moon"></div>' +
      '<div class="rk-rocket"><div class="rk-ship"><div class="rk-flame">' + img(R + "flame") + '</div><div class="rk-img">' + img(R + "ship") + '<div class="rk-win"></div></div></div></div>' +
      '<div class="rk-pal crew"></div><div class="rk-pal host"></div></div>' +
      '<div class="rk-big"></div><button class="rk-go" aria-label="가는 곳 바꾸기"></button>';
    const nums = U.el("div", "rk-nums");
    ctx.body.append(scene, nums);
    // 하늘·로켓을 눌러도 반응 (발사 전에만 — 친구·가는 곳 단추·우주 물건은 스스로 반응). 거듭 누르면 다음에 누를 숫자가 살짝 흔들림
    KP.toy.poke(ctx, scene, { skip: ".rk-fan,.rk-go,.rk-thing", off: () => ctx.flying, friends: () => [U.$(".rk-img", scene)], nudge: () => U.$(".rk-n.next", nums) });
    ctx.scene = scene;
    ctx.nums = nums;
    ctx.cam = U.$(".rk-cam", scene);
    ctx.rocketEl = U.$(".rk-rocket", scene);
    ctx.ship = U.$(".rk-ship", scene);
    ctx.big = U.$(".rk-big", scene);
    ctx.go = U.$(".rk-go", scene);
    ctx.bulbs = U.$(".rk-bulbs", scene);
    // 날아가는 중 처음 나오는 그림 때문에 멈칫하지 않게 미리 풀어 두기
    ctx.warm = {};
    ctx.preload = (list) =>
      list.forEach((src) => {
        if (!src || ctx.warm[src]) return;
        const im = (ctx.warm[src] = new Image());
        im.src = src + ".webp";
        if (im.decode) im.decode().catch(() => {});
      });
    ctx.preload(["flame", "smoke", "flag", "stars-far", "stars-near"].map((n) => R + n));
    /** 이번에 갈 곳 차리기 */
    ctx.setPlace = (i) => {
      const P = (ctx.place = ctx.PLACES[(ctx.placeI = i % ctx.PLACES.length)]);
      const moon = U.$(".rk-moon", scene);
      const crew = (ctx.crew = ["dog", "cat"][ctx.round % 2]);
      ctx.preload(P.pass.concat(P.deco, [P.who, R + "land-" + P.k, C + "pose/" + crew + "-wave"]));
      moon.style.backgroundImage = "url(" + R + "land-" + P.k + ".webp)";
      // 땅 꾸밈: 로켓·친구가 서는 가운데는 비움 (자리는 ctx.size 가 정한 폭 기준 %)
      moon.innerHTML = P.deco.map((e, k) => (e ? '<div class="rk-deco" style="left:' + ctx.decoX[k] + "%;bottom:" + ctx.decoB[k] + "%;--ds:" + ctx.decoS[k] + 'px">' + img(e) + "</div>" : "")).join("");
      ctx.go.style.cssText = "--g1:" + P.g[0] + ";--g2:" + P.g[1];
      ctx.go.innerHTML = img(P.icon);
      scene.style.setProperty("--f1", P.f[0]);
      scene.style.setProperty("--f2", P.f[1]);
      U.$(".rk-win", scene).innerHTML = KP.E(crew === "dog" ? "🐶" : "🐱");
      U.$(".crew", scene).innerHTML = '<div class="b">' + img(C + "pose/" + crew + "-wave") + '<div class="helm"></div></div>';
      U.$(".host", scene).innerHTML = '<div class="b' + (P.who.indexOf("pose/") < 0 ? " full" : "") + '">' + img(P.who) + (P.helm ? '<div class="helm"></div>' : "") + '</div><div class="rk-fl">' + img(R + "flag") + "</div>";
      U.$$(".rk-thing", scene).forEach((t, k) => (t.innerHTML = "<div>" + img(P.pass[k]) + "</div>"));
    };
    // 배웅하는 친구: 판마다 다른 둘, 콕 누르면 폴짝
    const FANS = [["lion-wave", "elephant-happy"], ["pig-wave", "dino-happy"], ["bear-wave", "rabbit-happy"]];
    const fans = U.$$(".rk-fan", scene);
    ctx.dressPad = () => {
      const k = ctx.round % 3;
      U.$(".rk-sky", scene).className = "rk-sky d" + k;
      fans.forEach((f, i) => (f.innerHTML = img(C + "pose/" + FANS[k][i])));
    };
    fans.forEach((f, i) =>
      ctx.fast(f, () => {
        if (ctx.flying) return;
        U.replay(f, "hop");
        ctx.after(620, () => f.classList.remove("hop"));
        KP.audio.tone(360 + i * 120, { to: 720 + i * 160, dur: 0.16, vol: 0.12, type: "triangle" });
      })
    );
    // 가는 곳 바꾸기 (발사 전에만)
    ctx.fast(ctx.go, () => {
      if (ctx.flying) return;
      ctx.setPlace(ctx.placeI + 1);
      KP.store.set("rocket:go", ctx.placeI);
      U.replay(ctx.go, "pop");
      KP.audio.sfx("select");
      KP.voice.say(ctx.place.name + "!");
    });
    // 날아가는 동안 지나가는 것 누르기: 빙글 + 반짝
    let hitN = 0;
    U.$$(".rk-thing", scene).forEach((t) =>
      ctx.fast(t, () => {
        U.replay(t, "hit");
        KP.audio.note(KP.audio.SCALE[7 + (hitN++ % 5)], { inst: "bell", dur: 0.35, vol: 0.25 });
        const r = t.getBoundingClientRect();
        KP.confetti(16, r.left + r.width / 2, r.top + r.height / 2);
      })
    );
    ctx.size = () => {
      const h = scene.clientHeight,
        w = scene.clientWidth;
      if (!h || !w) return;
      const tall = h > w;
      scene.classList.toggle("tall", tall);
      const eh = Math.ceil(tall ? h : Math.max(h, (w * 688) / 1024));
      scene.style.setProperty("--eh", eh + "px");
      const grass = 0.23 * (tall ? h : Math.max(h, (w * 688) / 1024)); // 풀밭 높이(배경 그림의 77% 아래)
      const rs = Math.round(U.clamp(Math.min(h * (tall ? 0.56 : 0.7), w * 0.7), 110, 460)),
        pw = Math.round(rs * 0.98),
        pb = Math.round(Math.max(6, Math.min(grass * 0.36, h * 0.09))), // 발사대 바닥
        lt = Math.round(h * (tall ? 0.3 : 0.33)), // 도착한 별의 땅 높이
        lw = Math.round(Math.max(w * 1.16, h * 1.02)),
        sk = Math.round(lt * 0.26); // 로켓이 땅 꼭대기보다 이만큼 앞(아래)에 섬
      const set = (k, v) => scene.style.setProperty(k, v + "px");
      set("--rs", rs);
      set("--pw", pw);
      set("--pb", pb);
      set("--by", pb + Math.round(pw * 0.2));
      set("--fy", Math.round((h - rs) * 0.56));
      set("--lt", lt);
      set("--lw", lw);
      set("--sk", sk);
      set("--ly", lt - sk);
      const ps = Math.round(Math.min(rs * 0.74, w * 0.42));
      set("--ps", ps);
      const fan = Math.round(Math.min(rs * (tall ? 0.52 : 0.64), w * 0.24));
      set("--fan", fan);
      set("--fa", Math.round(Math.max(4, w / 2 - pw * 0.55 - fan * (tall ? 0.95 : 1.35))));
      set("--fb", Math.round(Math.max(4, w / 2 - pw * (tall ? 0.6 : 0.86) - fan * 1.3)));
      set("--px", Math.round(Math.min(rs * 0.68, w / 2 - ps * 0.3)));
      set("--sh", h);
      set("--bw", Math.round(U.clamp(rs * 0.074, 12, 30)));
      const m = U.clamp(Math.min(w, h) * 0.26, 76, 170);
      set("--w1", Math.round(m));
      set("--w2", Math.round(m * 1.2));
      set("--w3", Math.round(m * 0.74));
      // 땅 꾸밈 자리: 화면에 보이는 폭 안에서 양옆
      const x = (p) => +((((p - 0.5) * w) / lw + 0.5) * 100).toFixed(1),
        lh = (lw * 460) / 1280,
        ds = U.clamp(rs * 0.34, 46, 130);
      ctx.decoX = [x(tall ? 0.11 : 0.09), x(tall ? 0.9 : 0.23), x(tall ? 0.4 : 0.92)];
      ctx.decoS = [Math.round(ds), Math.round(ds * 0.8), Math.round(ds * 1.05)];
      const bt = (y) => +((1 - y / lh) * 100).toFixed(1);
      ctx.decoB = [bt(lt * (tall ? 0.82 : 0.62)), bt(lt * (tall ? 0.7 : 0.88)), bt(lt * (tall ? 0.95 : 0.66))];
      U.$$(".rk-deco", scene).forEach((e, i) => {
        const k = ctx.place && ctx.place.deco[0] === "" ? i + 1 : i;
        e.style.cssText = "left:" + ctx.decoX[k] + "%;bottom:" + ctx.decoB[k] + "%;--ds:" + ctx.decoS[k] + "px";
      });
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));
    /** 말이 끝날 때까지(가장 짧게 min, 말이 안 끝나도 max 까지만) 기다림 — 소리가 안 나는 기기에서 멈추지 않게 */
    ctx.heard = (p, min, max) => Promise.all([ctx.wait(min), Promise.race([p || Promise.resolve(), ctx.wait(max)])]);
    ctx.round = 0;
    ctx.SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];

    ctx.puff = (n, spread, life) => {
      const sr = scene.getBoundingClientRect(),
        rr = ctx.rocketEl.getBoundingClientRect();
      const x = rr.left - sr.left + rr.width / 2,
        y = rr.bottom - sr.top - rr.height * 0.03;
      const u = rr.height / 300; // 로켓 크기에 맞춰
      for (let i = 0; i < n; i++) {
        const p = U.el("div", "rk-puff" + (i % 3 === 2 ? " f" : ""));
        const dir = Math.random() < 0.5 ? -1 : 1;
        p.style.cssText = "left:" + (x + U.randf(-10, 10)) + "px;top:" + (y + U.randf(-6, 6)) + "px;--p:" + U.randf(56, 104) * u + "px;--dx:" + dir * U.randf(40, spread * 1.7) * u + "px;--dy:" + U.randf(-34, 16) * u + "px;--t:" + (life || U.randf(0.9, 1.6)) + "s";
        ctx.cam.appendChild(p);
        ctx.after((life || 1.6) * 1000 + 100, () => p.remove());
      }
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.size();
    ctx.setPlace(Math.max(0, Math.floor(+KP.store.get("rocket:go", 0)) || 0));
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const seq = lv === 1 ? [1, 2, 3, 4, 5] : lv === 2 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const down = lv === 3;
    let idx = 0,
      busy = false,
      shakeT = 0,
      said = null;
    const turn = (ctx.turn = (ctx.turn || 0) + 1); // 말을 기다리는 사이 나갔다 다시 온 판인지
    const gone = () => !ctx._active || ctx.turn !== turn;
    // 다음 숫자 노란 테두리(.next): 1단계는 늘(안내 판 → 열쇠 별 없음), 2·3단계는 한 번 틀린 뒤부터만
    // (예전엔 모든 단계에서 늘 정답 버튼에 테두리 → 테두리만 따라 눌러도 '깨끗한 판' 열쇠 별)
    let ring = lv === 1;
    const scene = ctx.scene;
    scene.className = "rk-scene reset";
    void scene.offsetWidth;
    ctx.after(60, () => scene.classList.remove("reset"));
    ctx.flying = false;
    ctx.big.classList.remove("show"); // 나갔다 다시 오면 지난 "발사!"가 또 뜨던 것
    ctx.size();
    ctx.ship.style.setProperty("--a", 0);
    ctx.ship.className = "rk-ship";
    ctx.dressPad();
    ctx.bulbs.innerHTML = "<i></i>".repeat(seq.length);
    ctx.nums.classList.remove("off");
    ctx.nums.classList.toggle("ten", seq.length === 10);
    ctx.nums.innerHTML = "";
    scene.querySelectorAll(".rk-puff").forEach((p) => p.remove());
    // 음성은 미리 만든 자연 음성으로: 1단계는 화면 문장 그대로, 2단계(10까지)는 같은 뜻의 있는 문장
    // (새 문장 "1부터 10까지 차례대로 눌러서 로켓에 힘을 모아요!" 은 tools/out/new-voice/rocket.txt)
    const intro = down ? "카운트다운! 10부터 거꾸로 눌러요!" : "1부터 " + seq.length + "까지 차례대로 눌러서 로켓에 힘을 모아요!";
    ctx.say(intro + " 🚀", KP.voice._natUrls && !KP.voice._natUrls(intro) ? "작은 것부터 큰 것까지 차례로 눌러요!" : intro);
    // 숫자 읽기: 카운트다운은 한자어(십·구·팔…), 나머지는 고유어(하나·둘…) — 안내·오답 문장도 같은 말로
    const word = (n) => (down ? ctx.SINO[n] : U.NAT[n]) || String(n);
    const say = (n) => (!down && n === 1 ? "하나!" : word(n)); // 길게 끄는 "하나"(1.1초)는 바로 다음 "둘"에 잘림 → 짧은 "하나!"

    const btns = seq.map((n, i) => {
      const b = U.el("button", "rk-n", String(n));
      b.style.setProperty("--i", i);
      b.dataset.n = n;
      ctx.fast(b, () => {
        if (busy || b.classList.contains("done")) return;
        if (n !== seq[idx]) {
          // "다음은 구예요/다섯이에요"는 자연 음성에 없는 것이 있어, 모든 숫자에 음성이 있는 "다음 숫자 ○를 눌러요!"로
          ctx.miss(b, "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!");
          ring = true;
          // 왜 아닌지 장면으로: 힘이 안 들어가 로켓이 푸슉, 아직 안 켜진 전구가 깜빡
          U.replay(ctx.ship, "fizz");
          const lamp = ctx.bulbs.children[idx];
          U.replay(lamp, "no");
          ctx.after(900, () => (ctx.ship.classList.remove("fizz"), lamp.classList.remove("no")));
          ctx.puff(3, 60, 0.7);
          A.noise({ dur: 0.4, vol: 0.09, lp: 900 });
          btns[idx].classList.add("next");
          return;
        }
        b.classList.add("done");
        b.classList.remove("next");
        U.replay(b, "jump");
        idx++;
        const pr = idx / seq.length;
        // 큰 숫자 + 목소리
        ctx.big.className = "rk-big";
        ctx.big.textContent = n;
        U.replay(ctx.big, "show");
        said = KP.voice.say(say(n));
        A.note(A.SCALE[Math.min(idx - 1 + (lv === 1 ? 2 : 0), 11)], { inst: "marimba", dur: 0.4, vol: 0.28 });
        // 덜덜 + 연기 + 우르르
        ctx.bulbs.children[idx - 1].className = "on";
        ctx.ship.style.setProperty("--a", (0.6 + pr * 4).toFixed(1));
        ctx.ship.classList.remove("shake");
        U.replay(ctx.ship, "charge");
        ctx.cancel(shakeT);
        shakeT = ctx.after(320, () => {
          ctx.ship.classList.remove("charge");
          if (!scene.classList.contains("fly")) ctx.ship.classList.add("shake");
        });
        ctx.puff(2 + Math.round(pr * 5), 40 + pr * 90);
        A.noise({ dur: 0.35 + pr * 0.4, vol: 0.06 + pr * 0.1, lp: 300 + pr * 500 });
        if (idx < seq.length) {
          if (ring) btns[idx].classList.add("next");
          hint();
        } else launch();
      });
      ctx.nums.appendChild(b);
      return b;
    });
    ctx.size(); // 숫자판이 생긴 뒤의 높이로 다시 (비어 있을 때 재면 로켓이 화면 위로 넘침)
    if (ring) btns[0].classList.add("next");
    const hint = () => ctx.hint(() => btns[idx], "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!", { answer: true }); // 정답 숫자를 가리킴 → 가리킨 판은 열쇠 별 없음
    hint();

    const launch = async () => {
      busy = true;
      ctx.flying = true;
      const P = ctx.place;
      KP.store.set("rocket:go", (ctx.placeI + 1) % ctx.PLACES.length); // 다음엔 다른 곳으로 (도중에 나가도)
      // 발사 연출이 매 판 같아 길게 느껴지지 않게: 2·3단계는 날아가는·내려가는 기다림을 25% 줄임
      const sp = lv >= 2 ? 0.75 : ctx.round ? 0.88 : 1;
      ctx.hint(null);
      ctx.nums.classList.add("off");
      await ctx.heard(said, 700, 1800);
      if (gone()) return;
      KP.voice.say("발사!");
      ctx.big.className = "rk-big word";
      ctx.big.textContent = "발사!";
      U.replay(ctx.big, "show");
      scene.classList.add("go");
      // 연기 기둥
      for (let k = 0; k < 6; k++) ctx.after(k * 120, () => ctx.puff(5, 170, 1.7));
      A.kick({ vol: 0.6 });
      A.noise({ dur: 2.6, vol: 0.22, lp: 700, attack: 0.2 });
      A.tone(120, { to: 520, dur: 2.4, vol: 0.06, type: "triangle" });
      await ctx.wait(620);
      ctx.ship.classList.remove("shake", "charge");
      scene.classList.add("fly");
      A.sfx("whoosh");
      ctx.ship.style.setProperty("--a", 2);
      await ctx.wait(sp * 1500);
      A.sfx("sparkle");
      KP.voice.say("우와! 우주다!");
      await ctx.wait(sp * 1800);
      // 달 착륙
      scene.classList.remove("fly");
      scene.classList.add("land");
      const near = KP.voice.say(P.say);
      A.tone(700, { to: 300, dur: 1.8, vol: 0.06 });
      await ctx.wait(sp * 2300);
      scene.classList.add("landed");
      ctx.ship.style.setProperty("--a", 0);
      A.noise({ dur: 0.4, vol: 0.12, lp: 600 });
      ctx.puff(8, 120, 1.2);
      await ctx.heard(near, 500, 2500);
      if (gone()) return;
      scene.classList.add("hello");
      A.sfx("levelup");
      // 도착 인사가 축하 말에 잘리지 않게 끝까지 기다림 (예전엔 2.2초만 기다려 "…손을 흔들어요"가 잘렸음)
      await ctx.heard(KP.voice.say(P.hi), 2200, 8000);
      if (gone()) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (lv === 1) ctx.noStar(); // 1단계: 다음 숫자가 늘 테두리로 보임(정답 안내) → 열쇠 별 없음
      const ok = await ctx.win({ big, msg: big ? "{부름} 우주 비행사!" : P.msg });
      if (!ok) return;
      ctx.setPlace(ctx.placeI + 1);
      this.next(ctx);
    };
  },
});

;

/* ==== js/games/play/roulette.js ==== */
/* 깜짝 돌림판 — 휙 돌리면 짠! 선물이 나와요 (지는 일 없음)
   - 돌림판을 손가락으로 휙 밀거나(미는 힘만큼 많이 돎), 가운데 '돌려!' 를 콕
   - 칸 경계를 지날 때마다 딱딱 소리 + 화살표가 톡톡 튐, 점점 느려지다 멈춤
   - 멈춘 그림이 크게 튀어나와 춤추고 이름·소리를 말해 줌("짠! 사자! 어흥!") → 아래 앨범으로 쏙
   - 앨범: 판마다 8칸(아직 안 나온 건 그림자), 다 모으면 큰 축하 → 다음 판으로
   - 판 8개(동물·간식·탈것·바다·농장·음악·채소·하늘)는 언제든 골라 돌릴 수 있음, 다 모은 판은 👑
   - 다 모은 판을 또 돌리면 '반짝이 모으기': 같은 그림이 금색으로 나와 앨범 칸이 금색으로 바뀜 → 8칸 다 금색이면 🏆
   - 깜짝 선물: 4~6번에 한 번은 돌림판에 🎁 칸이 생겨 거기 멈춤 → 상자를 톡톡톡 열면 꼭 새 그림 (가만히 있어도 저절로 열림)
   - 튀어나온 그림을 누르면 폴짝 뛰고 소리를 냄. 음악 판은 진짜 악기 소리(KP.sampler, 없으면 합성음)
   - 화면(2026-12-25 점토 디오라마): 놀이동산 풀밭에 점토 돌림판이 서 있고 곰·토끼가 구경함. 그림은 assets/roulette/
     (칸 그림 384px, 만드는 법 tools/out/newgames4/b1w-bake.py, 용량 줄여 굽기 rev-D/bake.py). 돌림판 색은 코드(칸 색 × face.webp 곱하기), 테·전구·단추는 그림
     → 새 판을 넣으면 그 8칸의 384px 그림도 assets/roulette/<슬러그>.webp 로 구울 것 (없으면 그 칸만 SVG 로 나옴)
   - 나온 순간 판마다 다른 장난(ACTS): 동물=어흥에 구경꾼이 날아감, 간식=냠냠 베어 먹힘, 탈것=화면 한 바퀴, 바다=풍덩 물벼락,
     농장=꼬마들이 줄지어 지나감, 음악=음표와 춤, 채소=쑥쑥 자라기, 하늘=다 같이 둥실
   - 저장: { b, got:[판별 모은 칸], gold:[판별 금색 칸], spins } — 판이 늘어도 예전 기록(got 4개)은 그대로 두고 뒤에 빈 판만 붙임
     → 새 판은 꼭 BOARDS 맨 뒤에 추가할 것 (중간에 넣으면 모은 기록이 엉킴)
   - 안 나온 그림이 더 잘 나옴(가중치 3:1, 바로 앞 그림은 덜 나옴) → 3번 연달아 있던 것이면 다음엔 꼭 새 것 → 한 판 평균 약 11번, 최대 약 20번(tools/out/roulette/sim.js)
   - 운 놀이라 열쇠 별 없음: 판 완성 축하는 win({noLevel}) */
"use strict";
(function () {
  // 음악 판 소리: 진짜 악기 녹음이 불러와졌으면 그걸로, 아니면 합성음
  const A = KP.audio;
  const SM = () => KP.sampler;
  const ok = (k) => SM() && SM().ok(k);
  const seq = (list, gap, fn) => list.forEach((n, i) => fn(n, i * gap));
  const long = (list, inst, vol) => list.reduce((t, [n, d]) => (A.note(n, { inst, dur: d, vol, when: t }), t + d), 0);
  // [이모지, 이름, 소리, (음악 판) 악기 소리 함수] — 소리 문장은 모두 이미 있는 자연 음성 조각으로 맞춤
  const BOARDS = [
    {
      k: "animal", icon: "🦁", name: "동물", done: "동물 친구 다 모았어요!",
      col: ["#ff9b8a", "#ffc861", "#fff07a", "#9be58f", "#7fd6ff", "#a8a0ff", "#ffa3d6", "#ffbf7f"],
      items: [["🦁", "사자", "어흥!"], ["🐶", "강아지", "멍멍!"], ["🐱", "고양이", "야옹!"], ["🐰", "토끼", "깡충깡충!"],
        ["🐻", "곰", "크앙!"], ["🐧", "펭귄", "뒤뚱뒤뚱!"], ["🐘", "코끼리", "뿌우우!"], ["🐵", "원숭이", "우끼끼!"]],
    },
    {
      k: "snack", icon: "🍰", name: "간식", done: "맛있는 간식 다 모았어요!",
      col: ["#ffb3c7", "#fff3a8", "#ff9e9e", "#b8f0a0", "#ffd9a0", "#d9c2ff", "#a8e4ff", "#ffc2e8"],
      items: [["🍎", "사과", "아삭아삭 맛있어요!"], ["🍌", "바나나", "냠냠!"], ["🍓", "딸기", "맛있다!"], ["🍉", "수박", "냠냠냠!"],
        ["🍦", "아이스크림", "우와, 맛있다!"], ["🍰", "케이크", "냠냠!"], ["🍬", "사탕", "맛있다!"], ["🍩", "도넛", "냠냠냠!"]],
    },
    {
      k: "ride", icon: "🚗", name: "탈것", done: "멋진 탈것 다 모았어요!",
      col: ["#ff8f8f", "#8fd0ff", "#ffd56b", "#9fe6b0", "#ffad7a", "#b3a6ff", "#7ee0e0", "#ffe08a"],
      items: [["🚗", "자동차", "부릉 출발해요!"], ["🚌", "버스", "부릉 출발해요!"], ["🚂", "기차", "칙칙폭폭!"], ["✈️", "비행기", "슝 날아가요!"],
        ["🚒", "소방차", "삐뽀삐뽀!"], ["🚓", "경찰차", "삐뽀!"], ["🚀", "로켓", "발사!"], ["🚁", "헬리콥터", "프로펠러 빙글빙글!"]],
    },
    {
      k: "sea", icon: "🐟", name: "바다", done: "바다 친구 다 모았어요!",
      col: ["#7fd6ff", "#a3f0e0", "#8fb8ff", "#c2f5ff", "#6fe0c8", "#b8c8ff", "#9ee8ff", "#7fc8f0"],
      items: [["🐟", "물고기", "뻐끔뻐끔!"], ["🐙", "문어", "우와!"], ["🐳", "고래", "푸우!"], ["🐢", "거북이", "엉금엉금!"],
        ["🦀", "꽃게", "와아!"], ["🐬", "돌고래", "끼익끼익!"], ["🦈", "상어", "우와아!"], ["🐡", "복어", "푸우!"]],
    },
    {
      k: "farm", icon: "🐮", name: "농장", done: "농장 친구 다 모았어요!",
      col: ["#bfe88a", "#ffe08a", "#9fdcb0", "#ffc89a", "#d6f0a0", "#a8dcff", "#ffd1e0", "#f7e6b0"],
      items: [["🐮", "소", "음메!"], ["🐷", "돼지", "꿀꿀!"], ["🐴", "말", "히히힝!"], ["🐔", "닭", "꼬끼오!"],
        ["🐑", "양", "매에!"], ["🦆", "오리", "꽥꽥!"], ["🐥", "병아리", "삐약삐약!"], ["🐸", "개구리", "개굴개굴!"]],
    },
    {
      k: "music", icon: "🎸", name: "음악", done: "신나는 악기 다 모았어요!",
      col: ["#c7b0ff", "#ffb8d9", "#a8d8ff", "#ffe38a", "#b9f0c8", "#ffc4a0", "#d9c8ff", "#a0ebe6"],
      items: [
        ["🎹", "피아노", "", () => seq(["C4", "E4", "G4", "C5"], 0.2, (n, w) => (ok("piano") ? SM().note("piano", n, { when: w, vol: 0.3, dur: 0.9 }) : A.note(n, { inst: "marimba", dur: 0.6, vol: 0.25, when: w })))],
        ["🥁", "북", "", () => seq([0, 1, 2, 3], 0.28, (n, w) => (ok("drums") ? SM().hit("drums", n % 2 ? "snare" : "kick", { when: w, vol: n % 2 ? 0.4 : 0.8 }) : A.kick({ vol: 0.6, when: w })))],
        ["🎺", "나팔", "", () => long([["G4", 0.2], ["G4", 0.2], ["G4", 0.2], ["C5", 0.8]], "pad", 0.24)],
        ["🎸", "기타", "", () => seq(["C3", "E3", "G3", "C4", "E4"], 0.05, (n, w) => (ok("guitar") ? SM().note("guitar", n, { when: w, vol: 0.32, dur: 1.4 }) : A.note(n, { inst: "pluck", dur: 1.4, vol: 0.22, when: w })))],
        ["🎻", "바이올린", "", () => long([["E4", 0.45], ["G4", 0.45], ["C5", 0.9]], "pad", 0.22)],
        ["🔔", "종", "", () => seq(["G4", "E4", "C4"], 0.4, (n, w) => A.note(n, { inst: "bell", dur: 1.3, vol: 0.3, when: w }))],
        ["🪇", "마라카스", "", () => seq([0, 1, 2, 3, 4, 5], 0.17, (n, w) => (ok("shaker") ? SM().hit("shaker", n % 2 ? "up" : "down", { when: w, vol: 0.5 }) : A.noise({ dur: 0.1, vol: 0.13, hp: 4500, attack: 0.02, when: w })))],
        ["🪈", "피리", "", () => long([["G5", 0.25], ["E5", 0.25], ["C5", 0.5], ["E5", 0.5]], "soft", 0.24)],
      ],
    },
    {
      k: "veg", icon: "🥕", name: "채소", done: "아삭아삭 채소 다 모았어요!",
      col: ["#c9f0a8", "#fff0a0", "#ffc0a8", "#dcc8f7", "#a8e6c0", "#e2f5a8", "#ffd7a0", "#f2cfe0"],
      items: [["🥕", "당근", "아삭아삭!"], ["🌽", "옥수수", "냠냠냠!"], ["🍅", "토마토", "맛있다!"], ["🍆", "가지", "냠냠!"],
        ["🥒", "오이", "아삭아삭!"], ["🥦", "브로콜리", "냠냠!"], ["🎃", "호박", "우와!"], ["🍠", "고구마", "우와, 맛있다!"]],
    },
    {
      k: "sky", icon: "🌈", name: "하늘", done: "하늘 친구 다 모았어요!",
      col: ["#a8dcff", "#c8c0ff", "#ffe9a0", "#b8f0ea", "#ffcfe4", "#cfe6ff", "#ffdcb0", "#b0c8ff"],
      items: [["☀️", "해님", "해님이 반짝!"], ["🌙", "달님", "반짝!"], ["⭐", "별", "반짝반짝!"], ["🌈", "무지개", "우와!"],
        ["☁️", "구름", "둥실둥실!"], ["🌧️", "비", "주룩주룩!"], ["⛄", "눈사람", "와아!"], ["🎈", "풍선", "둥실둥실!"]],
    },
  ];
  const N = 8,
    STEP = 360 / N;
  const DIR = "assets/roulette/";
  const slug = (em) => (KP.EMAP && (KP.EMAP[em] || KP.EMAP[em.replace(/\uFE0F/g, "")])) || "";
  /* 점토 칸 그림 (못 읽으면 setup 의 error 처리가 SVG 로 바꿈) */
  const pic = (em) => '<img class="e" data-em="' + em + '" src="' + DIR + slug(em) + '.webp" alt="" draggable="false">';
  const PAL = ["f-bear", "f-rabbit"]; // 구경꾼 (assets/blocks: 기본·-wow·-cheer)
  const mod = (a, m) => ((a % m) + m) % m;

  /* ---------------- 나온 순간의 장난 (판마다 다름, 약 2초, transform·opacity 만) ----------------
     s: { inn 튀어나온 그림, pals 구경꾼 둘, w 돌림판 지름, x·y 그림 가운데(.rl 기준), W·H 놀이판 크기, fx(모양, x, y, 크기, 움직임, ms, 늦게) } */
  const stage = (ctx, it, i) => {
    const root = ctx.rlRoot,
      r = root.getBoundingClientRect(),
      b = ctx.rlPop.querySelector(".rl-big").getBoundingClientRect();
    const s = { ctx, it, i, inn: ctx.rlPop.querySelector(".rl-in"), pals: ctx.rlPals, w: ctx.rlWrap.clientWidth, W: r.width, H: r.height, x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top };
    s.fx = (kind, x, y, d, frames, ms, delay = 0, ease = "ease-out") => {
      const e = kind[0] === "." ? KP.u.el("div", "rl-fx " + kind.slice(1)) : KP.u.el("img", "rl-fx");
      if (kind[0] !== ".") (e.src = kind, (e.alt = ""));
      e.style.cssText = "width:" + d + "px;" + (kind[0] === "." ? "height:" + d + "px;" : "") + "left:" + (x - d / 2) + "px;top:" + (y - d / 2) + "px;opacity:0";
      root.appendChild(e);
      e.animate(frames, { duration: ms, delay, easing: ease, fill: "none" });
      ctx.after(ms + delay + 60, () => e.remove());
    };
    return s;
  };
  const go = (e, frames, ms, delay = 0, ease = "ease-in-out", n = 1) => e.animate(frames, { duration: ms, delay, easing: ease, iterations: n });
  const T = (v, o) => Object.assign({ transform: v }, o == null ? {} : { offset: o });
  const spray = (s, kind, x, y, n, dist, size, ms, delay = 0, up = 0.5) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + Math.random() * 0.5,
        d = dist * (0.7 + Math.random() * 0.5),
        dx = Math.cos(a) * d,
        dy = Math.sin(a) * d - dist * up;
      s.fx(kind, x, y, size * (0.7 + Math.random() * 0.6), [{ transform: "scale(.4)", opacity: 1 }, { transform: "translate(" + dx + "px," + dy + "px) scale(1)", opacity: 1, offset: 0.55 }, { transform: "translate(" + dx * 1.25 + "px," + (dy + dist * 0.7) + "px) scale(.5)", opacity: 0 }], ms, delay);
    }
  };
  const dance = (inn, n = 2, delay = 0) => go(inn, [T("none"), T("rotate(-9deg) translateY(-4%)", 0.25), T("none", 0.5), T("rotate(9deg) translateY(-4%)", 0.75), T("none")], 800, delay, "ease-in-out", n);
  /* 간식: 한 입씩 베어 먹힌 모양을 캔버스로 */
  const bite = (inn, bites) => {
    const im = inn.querySelector("img");
    if (!im || !im.naturalWidth) return;
    const c = document.createElement("canvas");
    c.width = c.height = 384;
    const g = c.getContext("2d");
    g.drawImage(im, 0, 0, 384, 384);
    g.globalCompositeOperation = "destination-out";
    for (const [x, y] of bites)
      for (const [dx, dy, r] of [[0, 0, 62], [-42, 34, 40], [38, 38, 40], [0, 62, 38]]) {
        g.beginPath();
        g.arc(x + (x > 192 ? -dy : dy), y + dx, r, 0, 7);
        g.fill();
      }
    const old = inn.querySelector("canvas");
    if (old) old.remove();
    im.style.display = "none";
    inn.appendChild(c);
  };
  const ACTS = {
    /* 숨을 흡 들이쉬고 어흥! → 구경꾼이 뒤로 휙 날아갔다가 콩콩 돌아옴 */
    animal(s) {
      go(s.inn, [T("none"), T("scale(.8,.86) translateY(4%)", 0.28), T("scale(1.4) rotate(-3deg)", 0.4), T("scale(1.36) rotate(3deg)", 0.5), T("scale(1.4) rotate(-3deg)", 0.6), T("scale(1.36) rotate(2deg)", 0.7), T("scale(.95,1.04)", 0.86), T("none")], 1700);
      for (let k = 0; k < 3; k++) s.fx(".rl-ring", s.x, s.y, s.w * 0.6, [{ transform: "scale(.5)", opacity: 0.95 }, { transform: "scale(2)", opacity: 0 }], 650, 620 + k * 170);
      s.ctx.after(640, () => (A.sfx("boom"), s.pals.forEach((p) => (p.dataset.m = 1))));
      s.pals.forEach((p, k) => {
        const d = k ? 1 : -1;
        go(p, [T("none"), T("translate(" + d * 34 + "%,-46%) rotate(" + d * 50 + "deg)", 0.22), T("translate(" + d * 58 + "%,0) rotate(" + d * 88 + "deg)", 0.42), T("translate(" + d * 58 + "%,0) rotate(" + d * 80 + "deg)", 0.62), T("translate(" + d * 26 + "%,-20%) rotate(" + d * 8 + "deg)", 0.8), T("none")], 1500, 640);
      });
    },
    /* 구경꾼이 번갈아 와서 냠! 냠! 냠! → 다시 뿅 */
    snack(s) {
      const B = [[36, 150], [350, 190], [70, 300]];
      B.forEach((_, k) => {
        const p = s.pals[k % 2],
          d = k % 2 ? -1 : 1,
          t = 60 + k * 480;
        const dx = d * s.w * (s.W > s.H ? 0.36 : 0.15);
        s.ctx.after(t, () => (p.style.zIndex = 8));
        go(p, [T("none"), T("translate(" + dx + "px," + -s.w * 0.36 + "px) rotate(" + d * 14 + "deg)", 0.42), T("translate(" + dx * 0.9 + "px," + -s.w * 0.33 + "px) scale(1.08,.92) rotate(" + d * 8 + "deg)", 0.56), T("none")], 480, t, "ease-in-out");
        s.ctx.after(t + 220, () => {
          bite(s.inn, B.slice(0, k + 1));
          A.sfx("snap");
          go(s.inn, [T("none"), T("translateX(" + d * 5 + "%) rotate(" + d * 9 + "deg) scale(.95)"), T("none")], 240);
          spray(s, ".rl-puff", s.x - d * s.w * 0.2, s.y, 5, s.w * 0.13, s.w * 0.032, 520);
        });
      });
      s.ctx.after(1660, () => {
        s.pals.forEach((p) => (p.style.zIndex = ""));
        const c = s.inn.querySelector("canvas"),
          im = s.inn.querySelector("img");
        if (!c) return;
        c.remove();
        im.style.display = "";
        go(s.inn, [T("scale(.3)"), T("scale(1.15)", 0.6), T("none")], 380, 0, "ease-out");
        A.sfx("pop");
      });
    },
    /* 부릉! 왼쪽으로 달려 나갔다가 오른쪽에서 돌아옴 (로켓·비행기는 위로) */
    ride(s) {
      const up = /🚀/.test(s.it[0]),
        L = -(s.x + s.w * 0.34),
        R = s.W - s.x + s.w * 0.34,
        mv = (v, r) => (up ? "translate(" + -v * 0.18 + "px," + v + "px)" : "translateX(" + v + "px)") + " rotate(" + r + "deg)";
      const a = up ? -(s.y + s.w * 0.34) : L,
        b = up ? s.H - s.y + s.w * 0.34 : R;
      go(s.inn, [Object.assign(T(mv(0, 0)), { opacity: 1 }), T(mv(s.w * 0.09, up ? 0 : 5), 0.2), Object.assign(T(mv(a, up ? 0 : -4), 0.5), { opacity: 1 }), Object.assign(T(mv(a, 0), 0.5001), { opacity: 0 }), Object.assign(T(mv(b, 0), 0.52), { opacity: 0 }), Object.assign(T(mv(b, up ? 0 : -4), 0.5201), { opacity: 1 }), T(mv(-s.w * 0.05, up ? 0 : 5), 0.88), Object.assign(T(mv(0, 0)), { opacity: 1 })], 1750, 0, "ease-in-out");
      A.sfx("slide");
      for (let k = 0; k < 7; k++) s.fx(".rl-puff", s.x + (up ? 0 : s.w * 0.2 - k * s.w * 0.07), s.y + (up ? s.w * 0.24 - k * s.w * 0.07 : s.w * 0.17), s.w * 0.11, [{ transform: "scale(.3)", opacity: 1 }, { transform: "translate(" + (up ? (k % 2 ? 18 : -18) : 24) + "px," + (up ? 26 : -20) + "px) scale(1.2)", opacity: 0 }], 620, 330 + k * 45);
      s.ctx.after(420, () => (A.sfx("whoosh"), s.pals.forEach((p) => go(p, [T("none"), T("rotate(-14deg)", 0.3), T("rotate(14deg)", 0.65), T("none")], 1200))));
    },
    /* 풍덩! 뛰어올랐다 들어가며 물벼락 → 구경꾼이 흠뻑 */
    sea(s) {
      go(s.inn, [T("none"), T("scale(1.12,.86)", 0.12), T("translateY(-46%) rotate(-18deg)", 0.32), T("translateY(26%) rotate(16deg) scale(.92,1.06)", 0.52), T("translateY(6%) scale(1.14,.86)", 0.62), T("translateY(-6%) rotate(-6deg)", 0.78), T("none")], 1700, 0, "ease-in-out");
      s.ctx.after(860, () => {
        A.sfx("water");
        spray(s, ".rl-water", s.x, s.y + s.w * 0.22, 14, s.w * 0.42, s.w * 0.05, 850, 0, 0.8);
        s.pals.forEach((p, k) => {
          p.dataset.m = 1;
          go(p, [T("none"), T("scale(1.1,.84)", 0.15), T("translateX(-7%) rotate(-8deg)", 0.35), T("translateX(7%) rotate(8deg)", 0.5), T("translateX(-7%) rotate(-8deg)", 0.65), T("translateX(7%) rotate(8deg)", 0.8), T("none")], 900);
          const q = p.getBoundingClientRect(),
            r = s.ctx.rlRoot.getBoundingClientRect();
          spray(s, ".rl-water", q.left + q.width / 2 - r.left, q.top + q.height * 0.4 - r.top, 7, q.width * 0.45, s.w * 0.03, 600, 330);
        });
      });
    },
    /* 똑같이 생긴 꼬마 다섯이 뒤뚱뒤뚱 줄지어 지나감 */
    farm(s) {
      dance(s.inn, 2);
      const d = s.w * 0.19,
        y = Math.min(s.H - d * 0.55, s.y + s.w * 0.52);
      for (let k = 0; k < 5; k++) {
        const x0 = s.x + s.w * 0.72 + k * d * 1.02,
          D = s.w * 1.9,
          fr = [];
        for (let j = 0; j <= 14; j++) fr.push({ transform: "translate(" + (-D * j) / 14 + "px," + (j % 2 ? -d * 0.22 : 0) + "px) rotate(" + (j % 4 === 1 ? -12 : j % 4 === 3 ? 12 : 0) + "deg)", opacity: 1 });
        s.fx(DIR + slug(s.it[0]) + ".webp", x0, y, d, fr, 2000, k * 30, "linear");
      }
      for (let k = 0; k < 7; k++) s.ctx.after(k * 270, () => A.note(["C5", "E5", "D5", "F5", "E5", "G5", "C6"][k], { inst: "marimba", dur: 0.14, vol: 0.14 }));
    },
    /* 음표가 퐁퐁, 구경꾼은 엉덩이춤 */
    music(s) {
      dance(s.inn, 4);
      for (let k = 0; k < 9; k++) {
        const d = k % 2 ? 1 : -1,
          dx = d * s.w * (0.16 + (k % 3) * 0.1);
        s.fx(DIR + "note.webp", s.x + dx * 0.7, s.y - s.w * 0.02, s.w * (0.09 + (k % 3) * 0.02), [{ transform: "scale(.3)", opacity: 0 }, { transform: "translate(" + dx * 0.4 + "px," + -s.w * 0.14 + "px) rotate(" + d * 16 + "deg)", opacity: 1, offset: 0.3 }, { transform: "translate(" + dx + "px," + -s.w * 0.42 + "px) rotate(" + -d * 16 + "deg)", opacity: 0 }], 1300, 200 + k * 260);
      }
      s.pals.forEach((p, k) => go(p, [T("none"), T("translateX(-11%) rotate(-11deg)", 0.25), T("none", 0.5), T("translateX(11%) rotate(11deg)", 0.75), T("none")], 640, k * 60, "ease-in-out", 4));
    },
    /* 씨앗처럼 작아졌다가 쑥 쑥 쑤욱! */
    veg(s) {
      const g = (y, x) => "translateY(" + (1 - y) * 50 + "%) scale(" + x + "," + y + ")";
      go(s.inn, [T("none"), T(g(0.16, 0.24), 0.14), T(g(0.16, 0.3), 0.24), T(g(0.5, 0.36), 0.36), T(g(0.44, 0.46), 0.46), T(g(0.9, 0.62), 0.58), T(g(0.82, 0.74), 0.68), T(g(1.42, 0.86), 0.82), T(g(0.9, 1.12), 0.91), T("none")], 1900, 0, "ease-in-out");
      [420, 850, 1300].forEach((t, k) => s.ctx.after(t, () => {
        A.tone(300 + k * 120, { to: 520 + k * 220, dur: 0.18, vol: 0.14 });
        spray(s, ".rl-puff", s.x, s.y + s.w * 0.24, 6, s.w * 0.14, s.w * 0.04, 450);
        s.pals.forEach((p) => go(p, [T("none"), T("scale(1.08,.86)", 0.3), T("translateY(" + -(8 + k * 7) + "%) scale(.96,1.05)", 0.65), T("none")], 380));
      }));
    },
    /* 둥실둥실 떠오름 — 구경꾼까지 같이 떴다가 콩! */
    sky(s) {
      go(s.inn, [T("none"), T("translate(-10%,-13%) rotate(-7deg)", 0.3), T("translate(10%,-18%) rotate(7deg)", 0.6), T("translateY(-8%)", 0.82), T("none")], 2000);
      s.pals.forEach((p, k) => {
        const d = k ? -1 : 1;
        go(p, [T("none"), T("translate(" + d * 10 + "%,-70%) rotate(" + d * 12 + "deg)", 0.35), T("translate(" + d * -4 + "%,-88%) rotate(" + d * -12 + "deg)", 0.66), T("translateY(0) scale(1.18,.76)", 0.84), T("translateY(-9%)", 0.92), T("none")], 1900, 60 + k * 90);
        s.ctx.after(60 + k * 90 + 1590, () => A.sfx("boing"));
      });
      for (let k = 0; k < 7; k++) s.fx(DIR + "star.webp", s.x + (k - 3) * s.w * 0.13, s.y - s.w * 0.1 - (k % 2) * s.w * 0.12, s.w * 0.075, [{ transform: "scale(0) rotate(-40deg)", opacity: 1 }, { transform: "scale(1.1)", opacity: 1, offset: 0.4 }, { transform: "translateY(" + s.w * 0.12 + "px) scale(.4) rotate(40deg)", opacity: 0 }], 900, 200 + k * 170);
    },
  };

  KP.game({
    id: "roulette",
    icon: "🎡",
    name: "깜짝 돌림판",
    cat: "play",
    setup(ctx) {
      const U = KP.u;
      KP.css("roulette", `
        .rl{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:6px;padding:4px 12px 10px;position:relative;overflow:hidden;
          background:#9fbf6a url(assets/roulette/bg-p.webp) 50% 100%/cover no-repeat}
        .rl.wide{flex-direction:row;justify-content:center;gap:calc(var(--ws)*var(--fg,.17));padding:6px 12px;background-image:url(assets/roulette/bg-l.webp);background-position:50% 22%}
        /* 나무 쟁반(왼쪽 판 고르기, 오른쪽 앨범): 색 + 점토 결 + 두께 */
        .rl-tabs,.rl-album{position:relative;z-index:4;flex:0 0 auto;display:grid;gap:8px;padding:9px;border-radius:24px;justify-content:center;
          background:url(assets/roulette/grain.webp),linear-gradient(160deg,#dda268,#c07f47);
          box-shadow:inset 2px 3px 2px rgba(255,235,200,.55),inset -2px -3px 3px rgba(110,55,15,.3),0 7px 0 #8f5727,5px 13px 12px rgba(50,35,10,.32)}
        .rl-tabs{grid-template-columns:repeat(var(--tc,4),var(--ts))}
        .rl-tab{position:relative;width:var(--ts);height:var(--ts);border-radius:32%;border:0;display:flex;align-items:center;justify-content:center;padding:0;
          background:url(assets/roulette/grain.webp),#fbecce;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(150,95,40,.25),0 4px 0 #cfa873,2px 7px 5px rgba(80,40,10,.35)}
        .rl-tab .e{width:78%;height:78%}
        .rl-tab:active{transform:translateY(3px) scale(.94)}
        .rl-tab.sel{background:url(assets/roulette/grain.webp),#ffcf3f;box-shadow:inset 2px 3px 2px rgba(255,255,255,.75),inset -2px -3px 3px rgba(170,95,0,.35),0 4px 0 #c27c12,0 0 0 4px #fff3b8;transform:scale(1.05)}
        .rl-tab .rl-crown{position:absolute;top:-20%;right:-12%;width:56%;pointer-events:none;transform:rotate(14deg)}
        .rl-tab .rl-crown img{width:100%;height:auto;display:block}
        .rl-tab .rl-crown.top::after{content:"";position:absolute;left:22%;top:62%;width:56%;aspect-ratio:1;background:url(assets/roulette/star.webp) center/contain no-repeat}
        .rl-main{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;width:100%}
        .rl.wide .rl-main{flex:0 0 auto;width:auto}
        .rl-wrap{position:relative;width:var(--ws);height:var(--ws);margin-bottom:calc(var(--ws)*var(--leg,.12));touch-action:none;user-select:none;-webkit-user-select:none}
        .rl-gnd{position:absolute;left:-8%;right:-14%;top:101%;height:17%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.42),rgba(45,40,10,.2) 60%,transparent);pointer-events:none}
        .rl-stand{position:absolute;left:-6%;width:112%;top:70%;height:43%;pointer-events:none}
        .rl-wheel{position:absolute;inset:6%;border-radius:50%;will-change:transform}
        .rl-wheel canvas{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:50%}
        .rl-rim{position:absolute;inset:-3%;width:106%;height:106%;pointer-events:none;display:block}
        .rl-it{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.2);height:calc(var(--ws)*.2);margin:calc(var(--ws)*-.1) 0 0 calc(var(--ws)*-.1);pointer-events:none}
        .rl-it .e{width:100%;height:100%;display:block}
        .rl-it.win .e{animation:rl-glad .5s ease-in-out 3}
        @keyframes rl-glad{50%{transform:scale(1.25)}}
        .rl-lt{position:absolute;inset:-3%;width:106%;height:106%;pointer-events:none;opacity:.35}
        .rl-wrap.spin .rl-lt{animation:rl-blink .32s steps(1) infinite}
        .rl-wrap.spin .rl-lt.o{animation-delay:.16s}
        .rl-wrap.yay .rl-lt{animation:rl-blink .7s steps(1) infinite}
        .rl-wrap.yay .rl-lt.o{animation-delay:.35s}
        @keyframes rl-blink{0%{opacity:1}50%{opacity:0}}
        .rl-ptr{position:absolute;left:50%;top:calc(var(--ws)*-.05);width:calc(var(--ws)*.145);height:calc(var(--ws)*.178);margin-left:calc(var(--ws)*-.0725);transform-origin:50% 30%;pointer-events:none;z-index:2}
        .rl-ptr img{width:100%;height:100%;display:block}
        .rl-hub{position:absolute;left:50%;top:50%;width:calc(var(--ws)*.31);height:calc(var(--ws)*.31);margin:calc(var(--ws)*-.155) 0 0 calc(var(--ws)*-.155);
          border-radius:50%;border:0;background:url(assets/roulette/hub.webp) center/100% 100% no-repeat;color:#fff;z-index:3;
          font-size:calc(var(--ws)*.068);-webkit-text-stroke:calc(var(--ws)*.012) #a3241a;paint-order:stroke;padding:0}
        .rl-wrap:not(.spin) .rl-hub.idle{animation:rl-beat 1.6s ease-in-out infinite}
        @keyframes rl-beat{50%{transform:scale(1.07)}}
        /* 구경꾼: 숨쉬기 → 도는 동안 두근두근 → 나오면 만세 */
        .rl-pal{position:absolute;bottom:calc(var(--ws)*-.15);width:calc(var(--ws)*var(--pw,.3));aspect-ratio:34/39;z-index:4;touch-action:none;cursor:pointer}
        .rl-pal.p0{left:calc(var(--ws)*var(--px,-.235))}
        .rl-pal.p1{right:calc(var(--ws)*var(--px,-.235))}
        .rl-pal::before{content:"";position:absolute;left:6%;right:-6%;bottom:-3%;height:15%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
        .rl-pb{position:absolute;inset:0;transform-origin:50% 100%;animation:rl-breath 3.4s ease-in-out infinite}
        .rl-pal.p1 .rl-pb{animation-delay:-1.5s}
        .rl-pb img{position:absolute;left:0;bottom:0;width:100%;height:auto;visibility:hidden}
        .rl-pal[data-m="0"] img:nth-child(1),.rl-pal[data-m="1"] img:nth-child(2),.rl-pal[data-m="2"] img:nth-child(3){visibility:visible}
        @keyframes rl-breath{50%{transform:scale(1.015,.98)}}
        .rl-wrap.spin .rl-pb{animation:rl-sway .46s ease-in-out infinite alternate}
        @keyframes rl-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
        .rl-wrap.yay .rl-pb{animation:rl-cheer .42s ease-in-out infinite alternate}
        .rl-wrap.yay .p1 .rl-pb{animation-delay:-.2s}
        @keyframes rl-cheer{from{transform:scale(1.06,.93)}to{transform:translateY(-9%) scale(.97,1.03)}}
        .rl-pop{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;z-index:5;pointer-events:none}
        /* visibility 로 숨기면 두 번째부터 큰 그림이 안 칠해지는 일이 있었음(크롬, 3번에 1번꼴 — b1w-paint.js 로 확인) → display 로 켜고 끔 */
        .rl-pop.show{display:flex}
        .rl-rays{position:absolute;inset:5.5%;background:url(assets/roulette/burst.webp) center/100% 100% no-repeat}
        .rl-pop.show .rl-rays{animation:rl-in .28s ease-out,rl-rays 14s .28s linear infinite}
        @keyframes rl-in{from{transform:scale(.3)}}
        @keyframes rl-rays{to{transform:rotate(360deg)}}
        .rl-big{position:relative;width:calc(var(--ws)*.56);height:calc(var(--ws)*.56);margin-top:-5%}
        .rl-in{width:100%;height:100%}
        .rl-in .e,.rl-in canvas{width:100%;height:100%;display:block}
        .rl-pop.show .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
        .rl-name{position:relative;margin-top:-1%;padding:.12em .7em .16em;border-radius:.6em;font-size:calc(var(--ws)*.082);line-height:1.1;color:#5b3517;white-space:nowrap;
          background:url(assets/roulette/grain.webp),#fff3da;box-shadow:inset 2px 3px 2px #fff,inset -2px -3px 3px rgba(150,95,40,.25),0 5px 0 #d3a874,3px 10px 8px rgba(80,40,10,.35)}
        .rl-new{position:absolute;top:9%;right:8%;width:calc(var(--ws)*.23);height:calc(var(--ws)*.23);display:none;background:url(assets/roulette/star.webp) center/contain no-repeat;transform:rotate(12deg)}
        .rl-pop.isnew .rl-new{display:block;animation:popBig .4s .35s backwards cubic-bezier(.2,1.6,.4,1)}
        .rl-album{grid-template-columns:repeat(4,var(--ss))}
        .rl.wide .rl-album{grid-template-columns:repeat(2,var(--ss))}
        /* 빈 칸 = 옴폭 파인 자리, 모은 칸 = 크림색 점토 위에 그림 */
        .rl-slot{width:var(--ss);height:var(--ss);border-radius:28%;border:0;display:flex;align-items:center;justify-content:center;padding:0;position:relative;
          background:#f0d9b4;box-shadow:inset 3px 4px 6px rgba(95,50,15,.5),inset -1px -2px 1px rgba(255,245,220,.8)}
        .rl-slot .e{width:80%;height:80%;display:block}
        .rl-slot:not(.got) .e{filter:brightness(0) opacity(.24)}
        .rl-slot.got{background:url(assets/roulette/grain.webp),#fff3da;box-shadow:inset 2px 3px 2px #fff,inset -2px -3px 3px rgba(150,95,40,.22),0 3px 0 #cfa873}
        /* 두 바퀴째 '반짝이 모으기': 금색 칸 */
        .rl-slot.gold{background:url(assets/roulette/grain.webp),#ffc832;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(170,95,0,.35),0 3px 0 #b97a10}
        .rl-slot.gold::after{content:"";position:absolute;right:-6%;top:-6%;width:38%;height:38%;background:url(assets/roulette/star.webp) center/contain no-repeat}
        .rl-pop.gold .rl-big::before{content:"";position:absolute;inset:-9%;border-radius:50%;background:radial-gradient(closest-side,#fff 30%,#ffd84a 62%,rgba(255,200,40,.75) 84%,transparent)}
        .rl-pop.gold .rl-in{position:relative}
        .rl-pop.gold .rl-name{background-color:#ffcf3f;box-shadow:inset 2px 3px 2px rgba(255,255,255,.8),inset -2px -3px 3px rgba(170,95,0,.35),0 5px 0 #c27c12,3px 10px 8px rgba(80,40,10,.35)}
        /* 튀어나온 그림은 눌러서 놀 수 있음 (폴짝) */
        .rl-pop.show .rl-big{pointer-events:auto;cursor:pointer;touch-action:none}
        .rl-pop.show .rl-big.hop{animation:rl-hop .45s ease-out}
        @keyframes rl-hop{20%{transform:scale(1.1,.86)}50%{transform:translateY(-16%) scale(.96,1.08) rotate(-7deg)}80%{transform:scale(1.07,.92)}}
        /* 깜짝 선물 상자 */
        .rl-pop.gift .rl-big{animation:popBig .45s cubic-bezier(.2,1.6,.4,1),rl-gift .9s .45s ease-in-out infinite}
        .rl-pop.gift .rl-big.hop{animation:rl-tap .28s ease-out,rl-gift .9s .28s ease-in-out infinite}
        @keyframes rl-gift{0%,55%,100%{transform:none}65%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}85%{transform:rotate(-4deg)}}
        @keyframes rl-tap{40%{transform:scale(1.18,.82)}}
        .rl-it.gift .e{animation:rl-glad .6s ease-in-out infinite}
        .rl-slot.in{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
        .rl-fly{position:fixed;z-index:80;pointer-events:none;left:0;top:0}
        .rl-fly .e{width:100%;height:100%;display:block}
        .rl-fx{position:absolute;left:0;top:0;z-index:7;pointer-events:none}
        .rl-puff{border-radius:50%;background:radial-gradient(circle at 36% 32%,#fffdf6,#ecdcc0 75%)}
        .rl-water{border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff 8%,#8fd6f7 40%,#4aa5dc)}
        .rl-ring{border-radius:50%;border:calc(var(--ws)*.022) solid #fff3da}
        @media (prefers-reduced-motion:reduce){.rl-pb,.rl-wrap:not(.spin) .rl-hub.idle{animation:none}}
      `);
      const root = U.el("div", "rl");
      const tabs = U.el("div", "rl-tabs");
      const main = U.el("div", "rl-main");
      const wrap = U.el("div", "rl-wrap");
      const wheel = U.el("div", "rl-wheel");
      // 고정된 테두리(윤기·안쪽 그늘 포함)와 전구 불빛 두 장(짝·홀) — 불빛은 투명도만 바꿔 가벼움
      const im = (n, cls) => {
        const i = U.el("img", cls || "");
        i.src = DIR + n + ".webp";
        i.alt = "";
        i.draggable = false;
        return i;
      };
      const ptr = U.el("div", "rl-ptr");
      ptr.append(im("ptr"));
      const hub = U.el("button", "rl-hub idle", "돌려!");
      const pop = U.el("div", "rl-pop", '<div class="rl-rays"></div><div class="rl-big"><div class="rl-in"></div></div><div class="rl-name"></div><div class="rl-new"></div>');
      const pals = PAL.map((n, i) => {
        const p = U.el("div", "rl-pal p" + i, '<div class="rl-pb">' + ["", "-wow", "-cheer"].map((k) => '<img src="assets/blocks/' + n + k + '.webp" alt="" draggable="false">').join("") + "</div>");
        p.dataset.m = 0;
        ctx.fast(p, () => this.palTap(ctx, i));
        return p;
      });
      wrap.append(U.el("div", "rl-gnd"), im("stand", "rl-stand"), wheel, im("frame", "rl-rim"), im("glow0", "rl-lt"), im("glow1", "rl-lt o"), ptr, hub, pop, ...pals);
      // 점토 그림을 못 읽으면 그 자리만 SVG 로 (오프라인 저장 실패 등)
      root.addEventListener("error", (e) => {
        const g = e.target && e.target.dataset && e.target.dataset.em;
        if (g) (e.target.removeAttribute("data-em"), (e.target.src = KP.esrc(g, "flat") || ""));
      }, true);
      ctx.rlFace = new Image();
      ctx.rlFace.onload = () => ctx.rlPaint && ctx.rlPaint();
      ctx.rlFace.src = DIR + "face.webp";
      ctx.rlPals = pals;
      main.append(wrap);
      const album = U.el("div", "rl-album");
      root.append(tabs, main, album);
      ctx.body.append(root);
      Object.assign(ctx, { rlRoot: root, rlTabs: tabs, rlWrap: wrap, rlWheel: wheel, rlPtr: ptr, rlHub: hub, rlPop: pop, rlAlbum: album });

      ctx.rlSize = () => {
        const W = root.clientWidth,
          H = root.clientHeight;
        if (!W || !H) return;
        const wide = W > H * 1.25;
        root.classList.toggle("wide", wide);
        const css = (k, v) => root.style.setProperty(k, v);
        let ts, ss, ws;
        if (wide) {
          const low = H < 400; // 폰 가로: 받침은 아래로 살짝 잘리게 두고 돌림판을 크게
          ts = U.clamp(Math.round((H - 44) / 4 - 8), 40, 84);
          ss = U.clamp(Math.round((H - 44) / 4 - 8), 40, 104);
          css("--tc", 2);
          css("--leg", low ? 0.05 : 0.12);
          css("--fg", 0.17);
          css("--px", -0.26);
          css("--pw", 0.35);
          ws = Math.min((H - 14) / (low ? 1.1 : 1.19), (W - 2 * ts - 2 * ss - 90) / 1.36);
        } else {
          ts = U.clamp(Math.round(Math.min(W / 6, H / 11)), 44, 76);
          ss = U.clamp(Math.round(Math.min((W - 64) / 4 - 8, H * 0.105)), 40, 96);
          const one = W >= 8 * ts + 110; // 태블릿 세로: 한 줄, 폰 세로: 4개씩 두 줄
          css("--tc", one ? 8 : 4);
          css("--leg", 0.12);
          css("--px", -0.03);
          css("--pw", 0.27);
          ws = Math.min(W - 30, (H - (one ? ts + 30 : 2 * ts + 34) - 2 * ss - 76) / 1.17);
        }
        ws = Math.max(150, Math.round(ws));
        root.style.setProperty("--ts", ts + "px");
        root.style.setProperty("--ss", ss + "px");
        root.style.setProperty("--ws", ws + "px");
        ctx.rlItems && ctx.rlPlace();
        ctx.rlPaint && ctx.rlPaint();
      };
      addEventListener("resize", () => ctx._active && ctx.rlSize());

      // 손가락으로 돌림판 돌리기: 누른 채 움직이면 따라 돌고, 놓을 때 빠르기로 휙
      let drag = null;
      const angOf = (e) => {
        const r = wrap.getBoundingClientRect();
        return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
      };
      wheel.addEventListener("pointerdown", (e) => {
        if (!ctx._active) return;
        e.preventDefault();
        KP.audio.unlock();
        if (ctx.rlBusy) return this.nudge(ctx); // 도는 중에 눌러도 바로 반응(화살표 톡 + 구경꾼 폴짝), 결과는 그대로
        KP.audio.sfx("tick");
        try { wheel.setPointerCapture(e.pointerId); } catch (_) {}
        const a = angOf(e);
        drag = { t0: e.timeStamp, id: e.pointerId, last: a, r0: ctx.rlRot, moved: 0, hist: [[e.timeStamp, ctx.rlRot]] };
        ctx._idleAt = Date.now();
      });
      wheel.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id || ctx.rlBusy) return;
        const a = angOf(e);
        let d = a - drag.last;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        drag.last = a;
        drag.moved += Math.abs(d);
        this.setRot(ctx, ctx.rlRot + d);
        const now = e.timeStamp; // 처리한 때가 아니라 손가락이 움직인 때 (느린 기기에서 빠르기가 작게 나오지 않게)
        drag.hist.push([now, ctx.rlRot]);
        while (drag.hist.length > 2 && now - drag.hist[0][0] > 90) drag.hist.shift();
      });
      const up = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const h = drag.hist,
          d0 = drag,
          moved = drag.moved;
        drag = null;
        if (!ctx._active || ctx.rlBusy) return;
        const now = e.timeStamp;
        const [t0, r0] = h[0];
        let v = now - t0 > 8 ? (ctx.rlRot - r0) / (now - t0) : 0; // 도/ms
        // 어린아이는 힘없이 쓱 밀 때가 많음: 멈추지 않고 뗐으면 전체로 밀어 준 빠르기도 봄
        const net = ctx.rlRot - d0.r0;
        if (now - h[h.length - 1][0] < 150 && Math.abs(net) > 15 && Math.abs(net / (now - d0.t0)) > Math.abs(v)) v = net / (now - d0.t0);
        if (Math.abs(v) > 0.08) this.spin(ctx, Math.sign(v), U.clamp(Math.abs(v) / 0.6, 0.5, 1));
        else if (moved < 12) this.spin(ctx, 1, 0.6); // 콕 누르기만 해도 돎
        // 아주 천천히 끌다 놓으면 그 자리에 둠 (어린아이가 살살 밀어도 돌게 문턱을 0.25→0.08 로 낮춤) (다시 휙 밀면 돎)
      };
      wheel.addEventListener("pointerup", up);
      wheel.addEventListener("pointercancel", (e) => drag && e.pointerId === drag.id && (drag = null));
      ctx.fast(hub, () => {
        hub.classList.remove("idle"); // 두근거림이 눌림을 덮지 않게
        hub.animate([{ transform: "scale(1)" }, { transform: "scale(.88)", offset: 0.3 }, { transform: "scale(1.05)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
        if (ctx.rlBusy) this.nudge(ctx);
        else this.spin(ctx, 1, 0.75);
      });
      // 튀어나온 그림·선물 상자 누르기
      ctx.fast(U.$(".rl-big", pop), () => ctx.rlPopTap && ctx.rlPopTap());
      SM() && SM().load && SM().load(["drums", "piano", "guitar", "shaker"]).catch(() => {});
    },

    start(ctx) {
      const st = KP.store.get("roulette", null);
      // 예전 기록(판 4개, gold 없음)도 그대로 이어 씀: 모자란 판만 빈 칸으로 채움
      const okSt = st && typeof st === "object" && Array.isArray(st.got) ? st : { b: 0, got: [], spins: 0 };
      const fill = (a) => BOARDS.map((_, i) => (Array.isArray(a) && Array.isArray(a[i]) ? [...new Set(a[i].filter((x) => x >= 0 && x < N))] : []));
      const grew = okSt.got.length > 0 && okSt.got.length < BOARDS.length; // 판이 늘어난 뒤 처음 엶
      okSt.got = fill(okSt.got);
      okSt.gold = fill(okSt.gold);
      if (!BOARDS[okSt.b]) okSt.b = 0;
      // 보던 판을 이미 다 모았으면 금색 모으기보다 새로 생긴(덜 모은) 판을 먼저 보여 줌
      if (grew && okSt.got[okSt.b].length >= N) okSt.b = okSt.got.findIndex((g) => g.length < N);
      ctx.rlSt = okSt;
      ctx.rlPopTap = null;
      ctx.rlDry = 0;
      ctx.rlGiftIn = 3; // 이번에 열고 네 번째 돌릴 때 첫 선물
      ctx.rlBusy = false;
      ctx.rlRot = 0;
      ctx.rlLast = -1;
      ctx.rlPop.className = "rl-pop";
      ctx.rlWrap.classList.remove("spin", "yay");
      // 장난 도중에 나갔다 오면 구경꾼이 앞으로 나온 채(간식)·날아가는 채로 남지 않게
      ctx.rlPals.forEach((p) => {
        p.style.zIndex = "";
        p.getAnimations && p.getAnimations().forEach((a) => a.cancel());
      });
      this.mood(ctx, 0);
      document.querySelectorAll(".rl-fly,.rl-fx").forEach((n) => n.remove());
      this.tabs(ctx);
      this.board(ctx, ctx.rlSt.b, false);
      requestAnimationFrame(() => ctx._active && ctx.rlSize());
      ctx.say("🎡 휙 돌려 봐요! 뭐가 나올까?");
      this.idleHint(ctx);
      // 다른 판 그림도 미리 받아 둠 (판을 바꿀 때 빈 칸이 안 보이게, 한 판씩 천천히)
      ctx.after(1500, () => {
        if (ctx.rlPre) return;
        ctx.rlPre = true;
        let k = 0;
        const id = ctx.every(500, () => {
          if (k >= BOARDS.length) return ctx.cancel(id);
          BOARDS[k++].items.forEach((it) => (new Image().src = DIR + slug(it[0]) + ".webp"));
        });
      });
    },

    stop(ctx) {
      ctx.rlBusy = false;
      document.querySelectorAll(".rl-fly,.rl-fx").forEach((n) => n.remove());
    },

    /* 구경꾼 표정: 0 기다림, 1 우와, 2 만세 */
    mood(ctx, m) {
      ctx.rlPals.forEach((p) => (p.dataset.m = m));
    },
    /* 구경꾼을 누르면 폴짝 */
    palTap(ctx, i) {
      const p = ctx.rlPals[i],
        was = ctx.rlWrap.classList.contains("yay") ? 2 : ctx.rlWrap.classList.contains("spin") ? 1 : 0;
      p.dataset.m = 2;
      p.animate([{ transform: "none" }, { transform: "scale(1.1,.85)", offset: 0.18 }, { transform: "translateY(-32%) scale(.95,1.07) rotate(" + (i ? 8 : -8) + "deg)", offset: 0.5 }, { transform: "scale(1.08,.9)", offset: 0.82 }, { transform: "none" }], { duration: 520, easing: "ease-in-out" });
      A.sfx("boing");
      A.note(i ? "G5" : "E5", { inst: "marimba", dur: 0.2, vol: 0.2, when: 0.08 });
      ctx.after(620, () => p.dataset.m === "2" && !ctx.rlWrap.classList.contains("yay") && (p.dataset.m = ctx.rlWrap.classList.contains("spin") ? 1 : was === 2 ? 0 : was));
    },
    /* 화살표 톡 (다시 배치 계산을 시키지 않게 animate 로) */
    flick(ctx, big) {
      ctx.rlPtr.animate([{ transform: "rotate(0)" }, { transform: "rotate(" + (big ? -26 : -16) + "deg)", offset: 0.4 }, { transform: "rotate(0)" }], { duration: big ? 220 : 120, easing: "ease-out" });
    },
    nudge(ctx) {
      A.sfx("pop");
      if (ctx.rlWrap.classList.contains("spin")) {
        this.flick(ctx, true);
        const p = KP.u.pick(ctx.rlPals);
        p.animate([{ transform: "none" }, { transform: "translateY(-14%)", offset: 0.45 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      }
    },

    save(ctx) {
      KP.store.set("roulette", ctx.rlSt);
    },

    idleHint(ctx) {
      ctx.rlHub.classList.add("idle");
      ctx.hint(() => ctx.rlHub, "가운데를 콕 눌러도 돌아가요!");
    },

    /* 이 판에서 지금 모으는 목록: 첫 바퀴는 got, 다 모았으면 금색(gold) */
    lap(ctx) {
      const b = ctx.rlSt.b;
      return ctx.rlSt.got[b].length < N ? ctx.rlSt.got[b] : ctx.rlSt.gold[b];
    },

    /* 판 단추 8개 (다 모은 판은 왕관, 금색까지 다 모으면 별 단 왕관) */
    tabs(ctx) {
      const U = KP.u;
      ctx.rlTabs.innerHTML = "";
      ctx.rlTabBtns = BOARDS.map((B, i) => {
        const b = U.el("button", "rl-tab", pic(B.icon));
        if (ctx.rlSt.got[i].length >= N) b.insertAdjacentHTML("beforeend", '<span class="rl-crown' + (ctx.rlSt.gold[i].length >= N ? " top" : "") + '"><img src="' + DIR + 'crown.webp" alt="" draggable="false"></span>');
        ctx.tap(b, () => {
          if (i === ctx.rlSt.b) return;
          if (ctx.rlBusy) {
            // 도는 중에는 판을 못 바꾸지만, 눌렀는데 아무 일도 없으면 고장 난 줄 앎 → 도리도리
            U.replay(b, "wig");
            return A.sfx("boing");
          }
          KP.audio.sfx("select");
          this.board(ctx, i, true);
          ctx.say(B.icon + " " + B.name + "! 휙 돌려 봐요!");
          this.idleHint(ctx);
        });
        ctx.rlTabs.appendChild(b);
        return b;
      });
    },

    /* 판 그리기: 칸 8개 + 그림 + 앨범 */
    board(ctx, bi, anim) {
      const U = KP.u,
        B = BOARDS[bi];
      ctx.rlSt.b = bi;
      this.save(ctx);
      ctx.rlTabBtns.forEach((b, i) => b.classList.toggle("sel", i === bi));
      // 칸: 위(0도)부터 시계 방향, 칸 i 의 가운데 = i*45도
      // 칸 색은 여기서 칠하고, 점토 두께·손자국(face.webp)은 곱하기로 한 번만 얹음 → 도는 동안은 그림 한 장을 돌리기만
      const cv = U.el("canvas");
      ctx.rlPaint = () => {
        const px = Math.min(840, Math.round((ctx.rlWrap.clientWidth || 300) * 0.88 * Math.min(2, devicePixelRatio || 1)));
        const key = px + "|" + bi + "|" + ctx.rlFace.naturalWidth;
        if (cv._k === key) return;
        cv._k = key;
        cv.width = cv.height = px;
        const g = cv.getContext("2d", { willReadFrequently: true }), // 따로 겹(레이어)을 만들지 않게 → 돌림판 전체가 한 장으로 돎
          R = px / 2;
        for (let i = 0; i < N; i++) {
          const a0 = ((i * STEP - STEP / 2 - 90) * Math.PI) / 180;
          g.beginPath();
          g.moveTo(R, R);
          g.arc(R, R, R, a0, a0 + (STEP * Math.PI) / 180 + 0.01);
          g.closePath();
          g.fillStyle = B.col[i];
          g.fill();
        }
        if (ctx.rlFace.naturalWidth) {
          g.globalCompositeOperation = "multiply";
          g.drawImage(ctx.rlFace, 0, 0, px, px);
        }
        // 그림 밑 접촉 그림자 (판과 같이 돌므로 방향 없이 둥글게)
        g.globalCompositeOperation = "source-over";
        for (let i = 0; i < N; i++) {
          const a = (i * STEP * Math.PI) / 180,
            x = R + Math.sin(a) * R * 0.705,
            y = R - Math.cos(a) * R * 0.705,
            r = R * 0.255,
            q = g.createRadialGradient(x, y, r * 0.45, x, y, r);
          q.addColorStop(0, "rgba(70,35,10,.34)");
          q.addColorStop(1, "rgba(70,35,10,0)");
          g.fillStyle = q;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
      };
      ctx.rlPaint();
      ctx.rlWheel.innerHTML = "";
      ctx.rlWheel.appendChild(cv);
      ctx.rlItems = B.items.map((it, i) => {
        const d = U.el("div", "rl-it", pic(it[0]));
        d.dataset.i = i;
        ctx.rlWheel.appendChild(d);
        return d;
      });
      this.place(ctx);
      ctx.rlPlace = () => this.place(ctx);
      // 앨범
      ctx.rlAlbum.innerHTML = "";
      ctx.rlSlots = B.items.map((it, i) => {
        const sl = U.el("button", "rl-slot"); // 그림은 paintAlbum 이 넣음
        ctx.tap(sl, () => this.slotTap(ctx, i));
        ctx.rlAlbum.appendChild(sl);
        return sl;
      });
      this.paintAlbum(ctx);
      if (anim) {
        U.replay(ctx.rlWrap, "pop");
        KP.audio.sfx("whoosh");
      }
    },

    place(ctx) {
      const ws = ctx.rlWrap.clientWidth || 300;
      const r = ws * 0.31;
      ctx.rlItems.forEach((d, i) => {
        d.style.transform = "rotate(" + i * STEP + "deg) translateY(" + -r + "px)";
      });
    },

    paintAlbum(ctx) {
      const got = ctx.rlSt.got[ctx.rlSt.b],
        gold = ctx.rlSt.gold[ctx.rlSt.b];
      ctx.rlSlots.forEach((sl, i) => {
        const has = got.includes(i);
        // 아직 안 나온 칸의 그림자는 또렷한 SVG, 모은 칸은 점토
        const k = has ? "got" : "flat";
        if (sl.dataset.k !== k) {
          sl.dataset.k = k;
          const em = BOARDS[ctx.rlSt.b].items[i][0];
          sl.innerHTML = has ? pic(em) : KP.E(em, "flat");
        }
        sl.classList.toggle("got", has);
        sl.classList.toggle("gold", gold.includes(i));
      });
    },

    slotTap(ctx, i) {
      const U = KP.u;
      const it = BOARDS[ctx.rlSt.b].items[i];
      const sl = ctx.rlSlots[i];
      if (ctx.rlSt.got[ctx.rlSt.b].includes(i)) {
        U.replay(sl, "jump");
        KP.audio.sfx("pop");
        if (!ctx.rlBusy) this.sound(ctx, it, it[1] + "! " + it[2]);
      } else {
        U.replay(sl, "wig");
        KP.audio.sfx("boing");
        if (!ctx.rlBusy) KP.voice.say("뭐가 나올까? 휙 돌려 봐요!");
      }
    },

    /* 이름을 말하고, 음악 판이면 이어서 악기 소리 */
    sound(ctx, it, text) {
      const tok = (ctx.rlSnd = {}),
        sess = ctx._session; // 나갔다 바로 다시 들어왔을 때 앞 판 악기 소리가 나지 않게
      const p = KP.voice.say(text.trim());
      return it[3] ? p.then(() => ctx._active && ctx._session === sess && ctx.rlSnd === tok && it[3]()) : p;
    },

    setRot(ctx, r) {
      ctx.rlRot = r;
      ctx.rlWheel.style.transform = "rotate(" + r + "deg)";
      // 칸 경계(칸 가운데 ±22.5도)를 지날 때마다 딱 + 화살표 톡
      const k = Math.floor((r + STEP / 2) / STEP);
      if (ctx.rlTick !== undefined && k !== ctx.rlTick) {
        const now = performance.now();
        if (!ctx.rlTickAt || now - ctx.rlTickAt > 55) {
          ctx.rlTickAt = now;
          KP.audio.sfx("tick");
          this.flick(ctx);
        }
      }
      ctx.rlTick = k;
    },

    /* 무엇이 나올지 먼저 고르고(안 나온 것 3배), 거기서 멈추게 돌림 */
    pick(ctx, sure) {
      const got = this.lap(ctx);
      // 이미 있는 것만 3번 연달아 나왔으면 이번엔 꼭 새 그림 (마지막 한 칸이 안 나와 30번 넘게 돌리는 일 방지). 선물 칸도 꼭 새 그림
      const dry = (sure || (ctx.rlDry || 0) >= 3) && got.length < N;
      const w = [];
      for (let i = 0; i < N; i++) w.push(dry && got.includes(i) ? 0 : (got.includes(i) ? 1 : 3) * (i === ctx.rlLast ? 0.25 : 1));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < N; i++) if ((r -= w[i]) < 0) return i;
      return N - 1;
    },

    spin(ctx, dir, power) {
      const U = KP.u;
      if (ctx.rlBusy || !ctx._active) return;
      ctx.rlBusy = true;
      ctx.hint(null);
      ctx.rlHub.classList.remove("idle");
      ctx.rlItems.forEach((d) => d.classList.remove("win"));
      ctx.rlWrap.classList.remove("yay");
      ctx.rlWrap.classList.add("spin");
      this.mood(ctx, 1);
      A.sfx("whoosh");
      // 깜짝 선물 차례면 멈출 칸을 🎁 로 바꿔 두고 돌림 (다 모은 금색 판에는 없음 — 새 그림을 줄 수 없어서)
      const gift = ctx.rlGiftIn <= 0 && this.lap(ctx).length < N;
      if (!gift) ctx.rlGiftIn--;
      const target = this.pick(ctx, gift);
      if (gift) {
        ctx.rlGiftIn = 3 + U.rand(3);
        ctx.rlItems[target].innerHTML = pic("🎁");
        ctx.rlItems[target].classList.add("gift");
      }
      // 화살표(위, 0도)에 칸 target 이 오려면 회전 ≡ -target*45 (칸 안에서 살짝 어긋나게 ±14도)
      const want = -target * STEP + U.randf(-14, 14);
      const turns = Math.round(2 + power * 3); // 3~5바퀴
      const r0 = ctx.rlRot;
      const delta = dir > 0 ? mod(want - r0, 360) + turns * 360 : -(mod(r0 - want, 360) + turns * 360);
      const dur = 2600 + power * 1400; // 3.3~4초
      const t0 = performance.now();
      // 끝으로 갈수록 천천히 (마지막 칸 몇 개는 두근두근 느리게)
      const ease = (p) => 1 - Math.pow(1 - p, 3.2);
      ctx.loop(() => {
        const p = Math.min(1, (performance.now() - t0) / dur);
        this.setRot(ctx, r0 + delta * ease(p));
        if (p >= 1) {
          ctx.rlRot = mod(ctx.rlRot, 360);
          ctx.rlTick = Math.floor((ctx.rlRot + STEP / 2) / STEP);
          ctx.rlWheel.style.transform = "rotate(" + ctx.rlRot + "deg)";
          this.reveal(ctx, target, gift);
          return false;
        }
      });
    },

    /* 🎁 상자: 톡톡톡 세 번이면 열림. 4초쯤 안 누르면 저절로 한 번씩 톡 → 아이가 몰라도 막히지 않음 */
    openGift(ctx) {
      const U = KP.u;
      const pop = ctx.rlPop,
        big = U.$(".rl-big", pop);
      U.$(".rl-in", pop).innerHTML = pic("🎁");
      big.classList.remove("hop");
      U.$(".rl-name", pop).textContent = "톡톡톡!";
      pop.className = "rl-pop show gift";
      A.sfx("sparkle");
      ctx.say("🎁 깜짝 선물! 톡톡톡 열어 봐요!");
      return new Promise((res) => {
        let k = 0,
          last = performance.now();
        const tap = () => {
          if (k >= 3) return;
          k++;
          last = performance.now();
          U.replay(big, "hop");
          A.note(["C5", "E5", "G5"][k - 1], { inst: "marimba", dur: 0.25, vol: 0.3 });
          A.sfx("pop");
          if (k === 3) {
            ctx.rlPopTap = null;
            ctx.after(260, res);
          }
        };
        ctx.rlPopTap = tap;
        const auto = ctx.every(500, () => {
          if (k >= 3) return ctx.cancel(auto);
          if (performance.now() - last > (k ? 2200 : 4500)) tap();
        });
      });
    },

    async reveal(ctx, i, gift) {
      const U = KP.u;
      const bi = ctx.rlSt.b,
        B = BOARDS[bi],
        it = B.items[i];
      const got = this.lap(ctx);
      const gold = got === ctx.rlSt.gold[bi]; // 두 바퀴째: 반짝이 모으기
      const isNew = !got.includes(i);
      ctx.rlLast = i;
      ctx.rlWrap.classList.remove("spin");
      this.flick(ctx, true);
      ctx.rlItems[i].classList.add("win");
      A.sfx("pop");
      await ctx.wait(380);
      if (!ctx._active) return;
      // 짠! 크게 튀어나와 춤
      const pop = ctx.rlPop,
        big = U.$(".rl-big", pop);
      if (gift) {
        await this.openGift(ctx);
        if (!ctx._active) return;
        ctx.rlItems[i].innerHTML = pic(it[0]);
        ctx.rlItems[i].classList.remove("gift");
        pop.className = "rl-pop";
        void pop.offsetWidth; // 튀어나오는 움직임을 처음부터
      }
      const inn = U.$(".rl-in", pop);
      inn.getAnimations && inn.getAnimations().forEach((a) => a.cancel());
      inn.innerHTML = pic(it[0]);
      big.classList.remove("hop");
      U.$(".rl-name", pop).textContent = it[1] + "!";
      pop.className = "rl-pop show" + (isNew ? " isnew" : "") + (gold && isNew ? " gold" : "");
      // 눌러서 놀기: 폴짝 + 뽁 (말은 끊지 않음)
      let hops = 0;
      ctx.rlPopTap = () => {
        U.replay(big, "hop");
        A.sfx("boing");
        A.note(A.SCALE[Math.min(7 + hops++, 11)], { inst: "bell", dur: 0.25, vol: 0.18 });
        const q = big.getBoundingClientRect();
        if (hops <= 6) KP.confetti(14, q.left + q.width / 2, q.top + q.height * 0.3);
      };
      A.sfx("sparkle");
      if (isNew) A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.09, inst: "bell", vol: 0.22 });
      ctx.rlWrap.classList.add("yay");
      this.mood(ctx, 2);
      const act = ACTS[B.k];
      if (act) ctx.after(450, () => act(stage(ctx, it, i)));
      const r = ctx.rlWrap.getBoundingClientRect();
      KP.confetti(isNew ? 60 : 20, r.left + r.width / 2, r.top + r.height * 0.4);
      ctx.rlSt.spins = (ctx.rlSt.spins || 0) + 1;
      if (isNew) got.push(i);
      ctx.rlDry = isNew ? 0 : (ctx.rlDry || 0) + 1;
      this.save(ctx);
      const hi = gold && isNew ? "반짝반짝! " : "짠! ";
      ctx.say(hi + it[0] + " " + it[1] + "! " + it[2], false);
      ctx.instr = (hi + it[1] + "! " + it[2]).trim();
      const said = this.sound(ctx, it, ctx.instr);
      await Promise.all([ctx.wait(2600), said]); // 장난(0.45초 뒤 시작, 가장 긴 것 2.59초에 끝남)이 끝까지 가게
      if (it[3]) await ctx.wait(1300); // 악기 소리를 듣는 시간
      if (!ctx._active) return;
      ctx.rlPopTap = null;
      // 앨범으로 쏙 (새 그림은 날아가 붙고, 있던 그림은 앨범 칸이 콩)
      await this.toAlbum(ctx, i, isNew);
      if (!ctx._active) return;
      ctx.rlItems[i].classList.remove("win");
      ctx.rlWrap.classList.remove("yay");
      this.mood(ctx, 0);
      // 시간이 끝나 '마지막 판'을 기다리면 한 번 돌린 것으로 마무리
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) return KP.lastRoundNow();
      if (isNew && got.length >= N) return this.complete(ctx, bi, gold);
      ctx.rlBusy = false;
      ctx.say(U.pick(["🎡 또 돌려 볼까?", "🎡 휙 돌려 봐요!", "🎡 한 번 더!"]), false);
      this.idleHint(ctx);
    },

    toAlbum(ctx, i, isNew) {
      const U = KP.u;
      const pop = ctx.rlPop,
        sl = ctx.rlSlots[i];
      const big = U.$(".rl-big", pop),
        sess = ctx._session;
      const a = big.getBoundingClientRect(),
        b = sl.getBoundingClientRect();
      const fly = U.el("div", "rl-fly", pic(BOARDS[ctx.rlSt.b].items[i][0]));
      Object.assign(fly.style, { width: a.width + "px", height: a.height + "px" });
      document.body.appendChild(fly);
      pop.className = "rl-pop";
      const sc = (b.width * 0.76) / a.width;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2),
        dy = b.top + b.height / 2 - (a.top + a.height / 2);
      KP.audio.sfx("whoosh");
      const anim = fly.animate(
        [
          { transform: "translate(" + a.left + "px," + a.top + "px) scale(1)" },
          { transform: "translate(" + (a.left + dx * 0.5) + "px," + (a.top + dy * 0.5 - 60) + "px) scale(" + (1 + sc) / 2 + ")", offset: 0.5 },
          { transform: "translate(" + (a.left + dx) + "px," + (a.top + dy) + "px) scale(" + sc + ")" },
        ].map((k) => Object.assign(k, { transformOrigin: "50% 50%" })),
        { duration: 650, easing: "ease-in-out", fill: "forwards" }
      );
      return new Promise((res) => {
        let done = false;
        const fin = () => {
          if (done) return;
          done = true;
          fly.remove();
          // 날아가는 중에 나갔다 바로 다시 들어오면 앞 판의 뒷정리가 새 판을 건드리지 않게 (session 확인)
          if (!ctx._active || ctx._session !== sess) return;
          this.paintAlbum(ctx);
          U.replay(sl, isNew ? "in" : "jump");
          KP.audio.sfx(isNew ? "sticker" : "pop");
          ctx.after(350, res);
        };
        anim.onfinish = fin;
        ctx.after(900, fin); // 애니메이션이 안 끝나는 기기 대비
      });
    },

    /* 한 판 다 모음 → 큰 축하 → 다음 안 모은 판으로 */
    async complete(ctx, bi, gold) {
      const B = BOARDS[bi];
      this.tabs(ctx);
      ctx.rlTabBtns.forEach((b, i) => b.classList.toggle("sel", i === bi));
      ctx.rlSlots.forEach((s, k) => ctx.after(k * 90, () => KP.u.replay(s, "jump")));
      await ctx.wait(900);
      if (!ctx._active) return;
      const ok = await ctx.win({ big: true, noLevel: true, msg: (gold ? "🏆 " : "") + B.done, say: B.done });
      if (!ok || !ctx._active) return;
      // 다음 판: 아직 다 못 모은 판 → 없으면 금색을 덜 모은 판
      const order = BOARDS.map((_, k) => (bi + 1 + k) % BOARDS.length);
      let next = order.find((j) => ctx.rlSt.got[j].length < N);
      const lap2 = next === undefined;
      if (lap2) next = order.find((j) => ctx.rlSt.gold[j].length < N);
      ctx.rlBusy = false;
      if (next === undefined) {
        // 금색까지 전부 모음: 그대로 계속 돌릴 수 있음
        ctx.say("🏆 다 모았어요! 또 돌려 볼까?");
      } else if (lap2) {
        this.board(ctx, next, true);
        ctx.say("✨ 이번엔 반짝이를 모아요! " + BOARDS[next].icon + " " + BOARDS[next].name + "!");
      } else {
        this.board(ctx, next, true);
        ctx.say("🎡 다음 돌림판! " + BOARDS[next].icon + " " + BOARDS[next].name + "!");
      }
      this.idleHint(ctx);
    },
  });
})();

;

/* ==== js/games/play/rps.js ==== */
/* 가위바위보 — 곰돌이와 대결! 내 손을 고르면 "가위! 바위! 보!" 박자에 맞춰 손을 흔들다 짠! (2026-12-25 점토 무대로 화면을 다시 만듦)
   - 이긴 손이 진 손을 직접 이겨 보임: 바위는 쿵 찧고, 가위는 싹둑, 보는 덮음 (글·말 없이도 규칙이 보이게)
   - 곰돌이 표정은 assets/icecream/bear-*, 손은 assets/rps(bear·kid × rock·scissors·paper), 응원 친구는 assets/clay/pose
   - 첫 승리와 세 번에 한 번은 곰돌이가 벌러덩 넘어졌다 빼꼼 (콕 누르면 건너뜀)
   - 누가 이겼는지 이유도 말해 줌 ("바위가 가위를 이겨요!")
   - 비기거나 져도 즐겁게!
   1단계: 진짜 가위바위보(운) — 아이가 더 자주 이기게, 2번 이길 때마다 축하(운이라 열쇠 별 없음)
   2단계: '곰돌이를 이겨라' — 곰돌이가 먼저 손을 보여 주면 이기는 손을 골라요(정답 있음 → 틀리면 miss, 이유 문장으로 알려 줌)
     손 단추 귀퉁이에 '이 손이 이기는 손'이 어질어질 넘어져 있음 → 규칙을 몰라도 그림을 보고 고를 수 있음 (3단계는 한 번 틀린 뒤에만 보임)
   3단계: 같은 문제인데 곰돌이 손을 잠깐(2초)만 보여 주고 식탁 뒤로 숨김(❓) — 기억해서 이기는 손 고르기 */
"use strict";
KP.game({
  id: "rps",
  icon: "✋",
  name: "가위바위보",
  cat: "play",
  levels: 3,
  score: "🏆",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("rps", `
      .rp{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#9ed0ea;color:#5b3a24;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .rp img{display:block;pointer-events:none;-webkit-user-drag:none}
      .rp-bg{position:absolute;left:0;right:0;top:0;background:url(assets/zoo-bg/bg-A-zoo.jpg) 50% 24%/cover}
      .rp-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,246,220,.2),rgba(255,240,205,.34))}
      .rp-disc{position:absolute;background:url(assets/roulette/burst.webp) 50%/contain no-repeat}
      .rp-disc.go{animation:rpTurn 2.6s ease-out}
      @keyframes rpTurn{to{transform:rotate(200deg)}}
      .rp-top{position:absolute;left:0;right:0;bottom:0;background:url(assets/play-clay/table/wood-more.webp) 50% 0/cover;box-shadow:inset 0 5px 0 rgba(255,236,210,.75),0 -5px 9px rgba(60,35,15,.25)}
      .rp-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(66,32,12,.46),rgba(66,32,12,.2) 60%,transparent)}
      .rp-bear{position:absolute;pointer-events:none;-webkit-clip-path:inset(-80% -60% 0);clip-path:inset(-80% -60% 0)}
      .rp-bear.np{-webkit-clip-path:inset(-80% -60% 5%);clip-path:inset(-80% -60% 5%)}
      .rp-lean,.rp-body,.rp-body img,.rp-body svg{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 100%}
      .rp-body{animation:rpBreath 3.4s ease-in-out infinite}
      @keyframes rpBreath{50%{transform:scale(.993,1.018)}}
      .rp-body.laugh{animation:rpLaugh .34s ease-in-out infinite}
      @keyframes rpLaugh{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) scale(1.02,.97)}}
      .rp-body img,.rp-body svg{opacity:0}
      .rp-body img.on,.rp-body.blink svg{opacity:1}
      .rp-fan{position:absolute;pointer-events:none}
      .rp-fan img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .rp-fan img.on{opacity:1}
      .rp-fan.yay{animation:rpYay .42s ease-in-out infinite}
      @keyframes rpYay{50%{transform:translateY(-12%) scale(.98,1.03)}}
      .rp-hand{position:absolute;pointer-events:none;transform-origin:50% 100%}
      .rp-hand.bear{z-index:3}.rp-hand.mine{z-index:4}.rp-hand.front{z-index:6}
      .rp-hand img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
      .rp-hand.none{opacity:0}
      .rp-spot{position:absolute;pointer-events:none;border-radius:50%;background:rgba(255,247,227,.5);box-shadow:inset 0 3px 5px rgba(90,45,15,.3),0 0 0 4px rgba(255,247,227,.75)}
      .rp-spot.wait{animation:rpSpot 1.6s ease-in-out infinite}
      @keyframes rpSpot{50%{opacity:.45}}
      .rp-q{position:absolute;z-index:5;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0,#fffaf0 45%,#f4e6cb 100%);box-shadow:0 5px 0 #e3cda6,0 9px 9px rgba(60,35,15,.25);display:flex;align-items:center;justify-content:center;color:#a86a3a;line-height:1;transform:scale(0);transition:transform .28s cubic-bezier(.3,1.5,.5,1)}
      .rp-q.on{transform:none}
      .rp-plate{position:absolute;z-index:2;transform:translateX(-50%);display:flex;align-items:center;gap:.45em;background:#fff7e3;border-radius:16px;padding:.12em .3em .1em .7em;line-height:1.3;white-space:nowrap;pointer-events:none;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(60,35,15,.22),inset 0 2px 0 #fff}
      .rp-pts{min-width:1.5em;text-align:center;border-radius:12px;background:#c25a2c;color:#fff;padding:0 .3em}
      .rp-plate.me .rp-pts{background:#2f78b7}
      .rp-word{position:absolute;z-index:7;pointer-events:none;left:0;right:0;text-align:center;line-height:1.1;color:#fff;-webkit-text-stroke:.17em #b8442a;paint-order:stroke;text-shadow:0 .09em 0 #8a2f1b;white-space:nowrap}
      .rp-word.show{animation:popBig .35s cubic-bezier(.2,1.6,.4,1)}
      .rp-res{position:absolute;z-index:7;pointer-events:none;left:50%;transform:translateX(-50%);background:#fff7e3;border-radius:16px;padding:.2em .8em .15em;line-height:1.3;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(60,35,15,.22);white-space:nowrap}
      .rp-res:empty{display:none}
      .rp-b{position:absolute;border-radius:20%;z-index:5;padding:0;border:0;background:none;color:#5b3a24;line-height:1;-webkit-tap-highlight-color:transparent;transition:transform .09s,opacity .2s}
      .rp-b .pad{position:absolute;left:0;right:0;bottom:0;top:0;background:url(assets/play-clay/table/card.webp) 0 0/100% 100%}
      .rp-b > .rp-sh{left:3%;right:-7%;bottom:-7%;height:24%}
      .rp-b .hd{position:absolute;left:12%;right:12%;top:7%;bottom:30%}
      .rp-b .hd img{width:100%;height:100%;object-fit:contain;object-position:50% 50%}
      .rp-b > span{position:absolute;left:0;right:0;bottom:12%;text-align:center}
      .rp-b:active{transform:scale(.93)}
      .rp-b.sel .pad{background-image:url(assets/play-clay/table/card-ok.webp)}
      .rp-b.sel .hd{opacity:.25}
      .rp-btns.off .rp-b:not(.sel){opacity:.45}
      /* 이 손이 이기는 손 (어질어질 넘어진 곰돌이 손) */
      .rp-beat{position:absolute;right:-13%;top:-13%;width:50%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff,#fffaf0 50%,#f6e8cc);box-shadow:0 0 0 3px #ffc531,0 4px 5px rgba(60,35,15,.25);display:none;pointer-events:none}
      .rp.tall .rp-beat{right:-5%}
      .rp-btns.beats .rp-beat{display:block;animation:popBig .35s cubic-bezier(.2,1.6,.4,1)}
      .rp-beat img{position:absolute;left:12%;top:16%;width:74%;height:74%;object-fit:contain;transform:rotate(100deg)}
      .rp-beat img.st{left:58%;top:-6%;width:38%;height:38%;transform:none}
      .rp-btns.beats .rp-b .hd{right:26%;left:4%}
      .rp-fx{position:absolute;left:0;top:0;z-index:8;pointer-events:none}
      .rp-tear{border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:radial-gradient(circle at 36% 34%,#d9f3ff,#6fc0ee 60%,#4a9fd6)}
      .rp-bit{border-radius:22%;box-shadow:inset -2px -2px 3px rgba(60,20,0,.22)}
    `);
    const H = "assets/rps/", B = "assets/icecream/bear-", P = "assets/clay/pose/";
    ctx.HANDS = [
      { k: "rock", em: "✊", name: "바위", beats: "scissors" },
      { k: "scissors", em: "✌️", name: "가위", beats: "paper" },
      { k: "paper", em: "✋", name: "보", beats: "rock" },
    ];
    const img = (src, cls = "", p = "") => '<img src="' + src + '.webp" class="' + cls + '" data-p="' + p + '" alt="" draggable="false">';
    const stage = U.el("div", "rp");
    stage.innerHTML =
      '<div class="rp-bg"></div><div class="rp-disc"></div><div class="rp-top"></div>' +
      '<div class="rp-sh s0"></div><div class="rp-bear"><div class="rp-lean"><div class="rp-body">' + ["wait", "open", "wow", "yum"].map((p) => img(p === "yum" ? H + "bear-laugh" : B + p, "", p)).join("") +
      '<svg viewBox="0 0 100 114.8"><g fill="#b3734f"><ellipse cx="31.6" cy="55.4" rx="7.1" ry="7.6"/><ellipse cx="68.9" cy="55.4" rx="7.1" ry="7.6"/></g><path d="M26 56 Q31.6 62.4 37.3 56 M63.2 56 Q68.9 62.4 74.6 56" fill="none" stroke="#4a2c20" stroke-width="1.5" stroke-linecap="round"/></svg></div></div></div>' +
      '<div class="rp-sh f0"></div><div class="rp-sh f1"></div><div class="rp-fan a">' + ["stand", "happy", "wave"].map((p) => img(P + "rabbit-" + p, "", p)).join("") + '</div><div class="rp-fan b">' + ["stand", "happy", "wave"].map((p) => img(P + "dino-" + p, "", p)).join("") + "</div>" +
      '<div class="rp-spot"></div><div class="rp-sh h0"></div><div class="rp-sh h1"></div><div class="rp-hand bear"></div><div class="rp-hand mine none"></div><div class="rp-q">?</div>' +
      '<div class="rp-plate be"><span>곰돌이</span><span class="rp-pts bp">0</span></div><div class="rp-plate me"><span>나</span><span class="rp-pts mp">0</span></div>' +
      '<div class="rp-word"></div><div class="rp-res"></div><div class="rp-btns"></div>';
    ctx.body.appendChild(stage);
    const $ = (s) => U.$(s, stage);
    Object.assign(ctx, {
      stage, btnsEl: $(".rp-btns"), bear: $(".rp-bear"), lean: $(".rp-lean"), bearBody: $(".rp-body"), bh: $(".rp-hand.bear"), mh: $(".rp-hand.mine"), word: $(".rp-word"), res: $(".rp-res"),
      bp: $(".bp"), mp: $(".mp"), q: $(".rp-q"), spotEl: $(".rp-spot"), disc: $(".rp-disc"), fans: U.$$(".rp-fan", stage), anims: [], turn: 0,
    });
    /* 손: 세 모양을 미리 넣어 두고 보일 것만 켬 (바꿀 때 깜빡이지 않게) */
    for (const [el, who] of [[ctx.bh, "bear-"], [ctx.mh, "kid-"]]) el.innerHTML = ctx.HANDS.map((h) => img(H + who + h.k, "", h.k)).join("");
    ctx.hand = (el, k) => {
      U.$$("img", el).forEach((im) => (im.style.visibility = im.dataset.p === k ? "" : "hidden"));
      el.dataset.k = k;
    };
    ctx.pose = (p) => {
      U.$$("img", ctx.bearBody).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      ctx.bearBody.classList.remove("blink", "laugh");
      ctx.bear.classList.toggle("np", p !== "wait" && p !== "open");
      ctx.mood = p;
    };
    ctx.fan = (p) =>
      ctx.fans.forEach((f) => {
        U.$$("img", f).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
        f.classList.toggle("yay", p === "happy");
      });
    /** 움직임 (다음 판에 모두 거둠) */
    ctx.run = (el, frames, opt) => {
      if (!el.animate) return;
      const a = el.animate(frames, Object.assign({ fill: "forwards" }, opt));
      ctx.anims.push(a);
      return a;
    };
    ctx.at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    ctx.fx = (cls, bg, size, frames, opt) => {
      const e = cls === "img" ? U.el("img", "rp-fx") : U.el("i", "rp-fx " + cls);
      if (cls === "img") Object.assign(e, { src: bg, alt: "" });
      else if (bg) e.style.background = bg;
      Object.assign(e.style, { width: size + "px", height: size + "px", marginLeft: -size / 2 + "px", marginTop: -size / 2 + "px" });
      stage.appendChild(e);
      const end = () => e.remove();
      if (e.animate) e.animate(frames, Object.assign({ fill: "both" }, opt)).onfinish = end;
      else end();
    };
    ctx.size = () => {
      const W = stage.clientWidth, HH = stage.clientHeight;
      if (!W || !HH) return;
      const tall = W / HH < 1.05, low = HH < 330, G = (ctx.G = {});
      stage.classList.toggle("tall", tall);
      const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
      const edge = Math.round(HH * (tall ? (HH / W > 1.6 ? 0.38 : 0.33) : 0.5)), fs = U.clamp(Math.min(W, HH * 1.5) * 0.031, 14, 27);
      $(".rp-bg").style.height = edge + 8 + "px";
      $(".rp-top").style.top = edge + "px";
      stage.style.fontSize = fs + "px";
      // 고르기: 점토 판 위의 내 손 셋
      const n = 3, ph = tall ? Math.min(HH * (HH / W > 1.6 ? 0.21 : 0.185), (W / n) * 0.98) : U.clamp(HH * 0.33, 84, 230), pw = ph * 0.93, gap = tall ? (W - pw * n) / (n + 0.6) : Math.max(pw * 0.32, 22), px = (W - pw * n - gap * (n - 1)) / 2, py = HH - ph - (low ? 6 : HH * 0.022);
      (ctx.choiceBtns || []).forEach((b, i) => {
        place(b, px + i * (pw + gap), py, pw, ph);
        b.style.fontSize = U.clamp(ph * 0.17, 15, 28) + "px";
      });
      // 곰돌이와 손
      const bH = tall ? Math.min(edge * 0.8, W * 0.56) : edge * 0.95, bW = (bH * 418) / 480, sit = edge * 0.05;
      const hs = tall ? Math.min(edge * 0.62, W * 0.42) : edge * 0.78, base = edge + (tall ? HH * 0.025 : (py - edge) * 0.55), base2 = tall ? py - HH * 0.045 : base + (py - edge) * 0.12;
      const bx = W * (tall ? 0.31 : 0.235), hx = W * (tall ? 0.76 : 0.43), mx = W * (tall ? 0.5 : 0.61);
      place(ctx.bear, bx - bW / 2, edge + sit - bH, bW, bH);
      place($(".s0"), bx - bW * 0.45, edge + sit - bH * 0.06, bW, bH * 0.12);
      const hw = (hs * 420) / 413, wf = tall ? Math.min(W * 0.14, HH * 0.09) : U.clamp(HH * 0.125, 34, 84), ms = tall ? Math.min(hs * 1.22, base2 - (edge + sit + fs * 2.1 + wf * 1.2)) : hs * 1.1, mw = (ms * 370) / 420;
      place(ctx.bh, hx - hw / 2, base - hs, hw, hs);
      place($(".h0"), hx - hs * 0.3, base - hs * 0.08, hs * 0.66, hs * 0.16);
      place(ctx.mh, mx - mw / 2, base2 - ms, mw, ms);
      place($(".h1"), mx - ms * 0.3, base2 - ms * 0.08, ms * 0.66, ms * 0.16);
      place(ctx.spotEl, mx - ms * 0.27, base2 - ms * 0.11, ms * 0.54, ms * 0.17);
      place(ctx.q, hx - hs * 0.27, base - hs * 0.82, hs * 0.54, hs * 0.54);
      ctx.q.style.fontSize = hs * 0.36 + "px";
      const dd = tall ? W * 0.8 : edge * 1.16;
      place(ctx.disc, tall ? hx - dd * 0.5 : (hx + mx) / 2 - dd / 2, tall ? edge * 0.52 - dd / 2 : edge * 0.54 - dd / 2, dd, dd);
      // 응원 친구
      const f = tall ? Math.min(hs * 1.3, W * 0.56) : edge * 0.92, fy = tall ? base2 : edge + sit + (low ? 4 : HH * 0.03);
      ctx.fans.forEach((e, i) => {
        const fx = tall ? W * (i ? 0.84 : 0.16) : W * (i ? 0.89 : 0.78), y = fy + (tall || !i ? 0 : HH * 0.02);
        place(e, fx - f / 2, y - f * 0.92, f, f);
        place($(".f" + i), fx - f * 0.2, y - f * 0.05, f * 0.46, f * 0.1);
      });
      const pl = (el, x, y) => Object.assign(el.style, { left: x + "px", top: y + "px" });
      pl($(".rp-plate.be"), bx, edge + sit + (low ? 2 : fs * 0.4));
      if (tall) pl($(".rp-plate.me"), W * 0.84, base2 - f * 0.76 - fs * 2);
      else pl($(".rp-plate.me"), W * 0.835, fy + HH * 0.035);
      Object.assign(ctx.word.style, { fontSize: wf + "px", top: (tall ? edge + sit + fs * 2.1 : HH * 0.02) + "px", paddingLeft: tall ? 0 : W * 0.04 + "px" });
      Object.assign(ctx.res.style, { top: (tall ? base2 + fs * 0.35 : low ? base2 - fs * 0.9 : base2 + fs * 0.1) + "px", left: tall ? "50%" : (hx + mx) / 2 + "px", fontSize: fs * (low ? 1 : 1.08) + "px" });
      Object.assign(G, { hs, ms, dx: mx - hx, dy: base2 - base, bH, edge });
    };
    if (window.ResizeObserver) new ResizeObserver(ctx.size).observe(stage);
    else addEventListener("resize", () => ctx._active && ctx.size());
    stage.addEventListener("pointerdown", () => ctx.skip && ctx.skip());
    // 탁자·곰돌이·응원 친구를 눌러도 반응 (손을 고르기 전에만). 빈 곳을 거듭 누르면 손 단추가 살짝 흔들림
    KP.toy.poke(ctx, stage, { skip: ".rp-b", off: () => ctx.busy || !!ctx.skip, friends: () => [...stage.querySelectorAll(".rp-fan,.rp-body")], nudge: () => ctx.choiceBtns });
    // 고르기 단추 (한 번만 만듦)
    ctx.choiceBtns = ctx.HANDS.map((h) => {
      const b = U.el("button", "rp-b", '<div class="rp-sh"></div><div class="pad"></div><div class="hd">' + img(H + "kid-" + h.k) + "</div><span>" + h.name + '</span><div class="rp-beat">' + img(H + "bear-" + h.beats) + img("assets/clay/star", "st") + "</div>");
      // 고를 수 있게 된 뒤에 새로 누른 것만 받음 (앞 판 끝에 누르고 있던 손가락을 떼면 다음 문제의 답으로 들어가던 것)
      b.addEventListener("pointerdown", () => (b._down = performance.now()));
      ctx.tap(b, () => {
        const d = b._down;
        b._down = null;
        if (d != null && d < ctx.readyAt) return;
        this.play(ctx, h, b);
      });
      ctx.btnsEl.appendChild(b);
      return b;
    });
    U.$$("img", stage).forEach((im) => im.decode && im.decode().catch(() => 0));
  },
  start(ctx) {
    ctx.wins = 0;
    ctx.bearPts = 0;
    ctx.myPts = 0;
    ctx.falls = 0;
    ctx.quizBear = null;
    ctx.bp.textContent = "0";
    ctx.mp.textContent = "0";
    ctx.size();
    this.blink(ctx);
    this.reset(ctx, true);
  },
  stop(ctx) {
    ctx.turn++;
    ctx.skip = null;
  },
  blink(ctx) {
    ctx.after(KP.u.randf(2600, 5200), () => {
      if (ctx.mood === "wait") {
        ctx.bearBody.classList.add("blink");
        ctx.after(140, () => ctx.bearBody.classList.remove("blink"));
      }
      this.blink(ctx);
    });
  },
  clear(ctx) {
    ctx.anims.splice(0).forEach((a) => a.cancel());
    KP.u.$$(".rp-fx", ctx.stage).forEach((e) => e.remove());
    ctx.bh.classList.remove("front", "none");
    ctx.mh.classList.remove("front");
    ctx.disc.classList.remove("go");
  },
  /** 내 손을 치우고 자리만 보이게 */
  noMine(ctx, on = true) {
    ctx.mh.classList.toggle("none", on);
    ctx.spotEl.classList.toggle("wait", on);
    KP.u.$(".h1", ctx.stage).style.opacity = on ? 0 : 1;
  },
  reset(ctx, first) {
    ctx.turn++;
    ctx.busy = false;
    ctx.readyAt = performance.now();
    ctx.wrongN = 0;
    this.clear(ctx);
    ctx.pose("wait");
    ctx.fan(first ? "wave" : "stand");
    if (first) ctx.after(1600, () => !ctx.busy && ctx.fan("stand"));
    ctx.hand(ctx.bh, "rock");
    ctx.q.classList.remove("on");
    this.noMine(ctx);
    ctx.word.textContent = "";
    ctx.res.textContent = "";
    ctx.btnsEl.classList.remove("off");
    ctx.choiceBtns.forEach((b) => b.classList.remove("sel", "hintGlow"));
    ctx.btnsEl.classList.toggle("beats", ctx.level === 2);
    if (ctx.level >= 2) return this.quizSet(ctx, first);
    ctx.say(first ? "곰돌이랑 가위바위보! 내 손을 골라요 ✊✌️✋" : "또 해 볼까? 골라 봐요! ✊✌️✋", true);
    ctx.hint(() => KP.u.pick(ctx.choiceBtns), "가위, 바위, 보 중에 하나를 콕!");
  },
  /** 손이 식탁에서 쑥 올라오며 모양이 바뀜 */
  show(ctx, el, k) {
    ctx.hand(el, k);
    ctx.run(el, [{ transform: "translateY(18%) scale(.7,.6)" }, { transform: "scale(1.14,1.18)", offset: 0.5 }, { transform: "scale(.96,.94)", offset: 0.76 }, { transform: "none" }], { duration: 330, easing: "ease-out" });
  },
  /** 고른 손이 단추에서 날아와 자리에 */
  fly(ctx, btn, k, ms = 300) {
    ctx.hand(ctx.mh, k);
    this.noMine(ctx, false);
    const a = KP.u.$(".hd", btn).getBoundingClientRect(), b = ctx.mh.getBoundingClientRect(), s = a.height / b.height;
    ctx.run(ctx.mh, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.bottom - b.bottom}px) scale(${s})` }, { transform: "translateY(-7%) scale(1.08)", offset: 0.66 }, { transform: "scale(1.06,.92)", offset: 0.84 }, { transform: "none" }], { duration: ms, easing: "ease-out" });
  },
  /** 이긴 손이 진 손을 이기는 모습: 바위 쿵 / 가위 싹둑 / 보 덮기. 약 0.9초 */
  async clash(ctx, win, lose, k) {
    const U = KP.u, A = KP.audio, { hs, dx, dy } = ctx.G, mine = win === ctx.mh, sx = mine ? -dx : dx, sy = mine ? -dy : dy, turn = ctx.turn;
    const r = lose.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect(), X = r.left - o.left + r.width / 2, Y = r.top - o.top + r.height * 0.45;
    const T = (x, y, more = "") => `translate(${sx * x}px,${sy * x + y * hs}px) ${more}`;
    const alive = () => turn === ctx.turn && ctx._active;
    const bits = (n, col, sz = 0.07) => {
      for (let i = 0; i < n; i++) {
        const a = U.randf(-Math.PI, 0.1), d = hs * U.randf(0.35, 0.75), rr = U.randf(-260, 260);
        ctx.fx("rp-bit", U.pick(col), hs * U.randf(sz * 0.7, sz * 1.3), [{ transform: ctx.at(X, Y) }, { transform: ctx.at(X + Math.cos(a) * d, Y + Math.sin(a) * d, 1, rr), offset: 0.5, easing: "ease-in" }, { transform: ctx.at(X + Math.cos(a) * d * 1.2, Y + hs * 0.5, 0.8, rr * 1.4), opacity: 0 }], { duration: 760, easing: "ease-out" });
      }
    };
    win.classList.add("front");
    if (k === "rock") {
      // 쿵! 위에서 내리찧음 → 가위가 납작
      ctx.run(win, [{ transform: "none" }, { transform: T(0.8, -0.62, "rotate(" + (mine ? -10 : 10) + "deg)"), offset: 0.5, easing: "cubic-bezier(.7,0,1,.6)" }, { transform: T(0.98, -0.2, "scale(1.1,.95)"), offset: 0.72 }, { transform: T(0.98, -0.28), offset: 0.84 }, { transform: T(0.98, -0.2) }], { duration: 560, easing: "ease-out" });
      await ctx.wait(400);
      if (!alive()) return;
      A.kick({ vol: 0.4 });
      A.sfx("drop");
      ctx.run(lose, [{ transform: "none" }, { transform: "scale(1.42,.26)", offset: 0.25 }, { transform: "scale(1.28,.4)", offset: 0.55 }, { transform: "scale(1.34,.32)" }], { duration: 420 });
      for (let i = 0; i < 4; i++) ctx.fx("img", "assets/clay/star.webp", hs * 0.2, [{ transform: ctx.at(X, Y + hs * 0.2, 0.3) }, { transform: ctx.at(X + (i - 1.5) * hs * 0.42, Y - hs * (0.3 + 0.12 * (i % 2)), 1, i * 60) , offset: 0.6 }, { transform: ctx.at(X + (i - 1.5) * hs * 0.5, Y - hs * 0.3, 0.6, i * 90), opacity: 0 }], { duration: 800, easing: "ease-out" });
      await ctx.wait(420);
    } else if (k === "scissors") {
      // 싹둑싹둑! 옆으로 누워 가위질 → 보가 기우뚱 넘어감
      const lay = mine ? -68 : 68;
      ctx.run(win, [{ transform: "none" }, { transform: T(0.42, -0.12, `rotate(${lay}deg)`), offset: 0.3 }, { transform: T(0.6, -0.12, `rotate(${lay}deg) scale(.72,1.05)`), offset: 0.45 }, { transform: T(0.55, -0.12, `rotate(${lay}deg) scale(1.08,1)`), offset: 0.6 }, { transform: T(0.68, -0.12, `rotate(${lay}deg) scale(.7,1.05)`), offset: 0.76 }, { transform: T(0.5, -0.08, `rotate(${lay}deg)`) }], { duration: 760, easing: "ease-in-out" });
      for (const w of [0.32, 0.55]) A.noise({ hp: 2600, dur: 0.07, vol: 0.2, when: w });
      await ctx.wait(330);
      if (!alive()) return;
      const col = mine ? ["#b3683a", "#c98150", "#e0b070"] : ["#f6b48c", "#ffd0ae", "#6fa8dc"];
      bits(5, col);
      ctx.run(lose, [{ transform: "none" }, { transform: "rotate(6deg) scale(.96,1)", offset: 0.25 }, { transform: "rotate(-5deg)", offset: 0.5 }, { transform: `rotate(${mine ? -74 : 74}deg) scale(.86)` }], { duration: 520, easing: "ease-in" });
      await ctx.wait(240);
      if (!alive()) return;
      bits(5, col);
      await ctx.wait(290);
    } else {
      // 폭! 보가 바위를 덮음
      ctx.run(win, [{ transform: "none" }, { transform: T(0.86, -0.66, "scale(1.12)"), offset: 0.48, easing: "cubic-bezier(.6,0,.9,.6)" }, { transform: T(1, -0.02, "scale(1.22,1.02)"), offset: 0.72 }, { transform: T(1, -0.05, "scale(1.12,1.1)") }], { duration: 600, easing: "ease-out" });
      await ctx.wait(420);
      if (!alive()) return;
      A.sfx("snap");
      ctx.run(lose, [{ transform: "none" }, { transform: "translateY(4%) scale(.72,.66)" }], { duration: 160 });
      ctx.run(win, [0, 5, -5, 4, 0].map((d) => ({ transform: T(1, -0.05, `scale(1.12,1.1) rotate(${d}deg)`) })), { duration: 420, delay: 200, fill: "none" });
      await ctx.wait(420);
    }
  },
  /** 진 곰돌이: 눈물이 뿅뿅. long 이면 벌러덩 넘어졌다가 빼꼼 (콕 누르면 건너뜀) */
  async bearLost(ctx, long) {
    const U = KP.u, A = KP.audio, turn = ctx.turn, r = ctx.bear.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect(), h = ctx.G.bH, X = r.left - o.left, Y = r.top - o.top;
    let over = false, skip;
    const p = new Promise((q) => (skip = q)), wait = (ms) => Promise.race([ctx.wait(ms), p]), go = () => !over && turn === ctx.turn && ctx._active;
    if (long) ctx.skip = () => ((over = true), skip());
    ctx.pose("wow");
    for (let i = 0; i < 10; i++)
      ctx.after(i * 70, () => {
        if (!go()) return;
        const s = i % 2 ? 1 : -1, x = X + r.width * (s < 0 ? 0.29 : 0.71), y = Y + r.height * 0.52, d = h * U.randf(0.22, 0.42);
        ctx.fx("rp-tear", "", h * U.randf(0.05, 0.08), [{ transform: ctx.at(x, y, 0.5) }, { transform: ctx.at(x + s * d * 0.6, y - d * 0.5), offset: 0.4, easing: "ease-in" }, { transform: ctx.at(x + s * d, y + h * 0.4), opacity: 0.2 }], { duration: 620, easing: "ease-out" });
      });
    ctx.run(ctx.lean, [0, -4, 4, -4, 4, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 640 });
    await wait(long ? 620 : 560);
    if (long && go()) {
      A.tone(700, { to: 160, dur: 0.42, vol: 0.12, type: "sine" });
      ctx.run(ctx.lean, [{ transform: "none" }, { transform: "rotate(-9deg) scale(1,1.05)", offset: 0.3 }, { transform: "translateY(112%) rotate(26deg)" }], { duration: 460, easing: "ease-in" });
      await wait(470);
      if (go()) {
        A.kick({ vol: 0.35 });
        ctx.run(ctx.stage, [{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "translateY(-3px)" }, { transform: "none" }], { duration: 200, fill: "none" });
        for (const b of ctx.choiceBtns) ctx.run(b, [{ transform: "none" }, { transform: "translateY(-9%)", offset: 0.35 }, { transform: "none" }], { duration: 300, fill: "none" });
        await wait(430);
      }
      if (go()) {
        // 빼꼼
        ctx.pose("open");
        ctx.run(ctx.lean, [{ transform: "translateY(112%)" }, { transform: "translateY(58%)", offset: 0.3 }, { transform: "translateY(58%) rotate(4deg)", offset: 0.68, easing: "cubic-bezier(.3,1.5,.5,1)" }, { transform: "none" }], { duration: 900 });
        ctx.after(620, () => go() && A.sfx("boing"));
        await wait(920);
      }
    }
    ctx.skip = null;
    if (over && turn === ctx.turn) ctx.run(ctx.lean, [{ transform: "none" }, { transform: "none" }], { duration: 1 });
    if (turn === ctx.turn) ctx.pose("open");
  },
  /** 하던 말이 끝나길 잠깐 더 기다림 (소리 파일을 처음 받을 때는 늦게 시작함) */
  async hush(ctx, n = 25) {
    for (let i = 0; i < n && ctx._active && KP.voice.busy(); i++) await ctx.wait(80);
  },
  /** 이긴 뒤 함께 하는 것: 점수·원판·응원 */
  cheer(ctx, why) {
    const U = KP.u;
    // 글자·점수를 먼저 한꺼번에 바꾸고 움직임은 그 뒤에 켬 (바꿀 때마다 자리를 다시 재서 이기는 순간 멈칫했음)
    ctx.word.textContent = "이겼다!";
    ctx.res.textContent = why;
    ctx.myPts++;
    ctx.mp.textContent = ctx.myPts;
    ctx.fan("happy");
    for (const [el, c] of [[ctx.word, "show"], [ctx.mp, "bump"], [ctx.disc, "go"]]) el.classList.remove(c);
    void ctx.word.offsetWidth;
    for (const [el, c] of [[ctx.word, "show"], [ctx.mp, "bump"], [ctx.disc, "go"]]) el.classList.add(c);
    KP.audio.sfx("good");
    ctx.after(60, () => ctx.score.add());
  },
  why: (a, b) => KP.u.josa(a.name, "이/가") + " " + KP.u.josa(b.name, "을/를") + " 이겨요!",
  /* ---------- 2·3단계: 곰돌이를 이기는 손 고르기 ---------- */
  quizSet(ctx, first) {
    const U = KP.u;
    const lv = ctx.level;
    // 곰돌이 손: 바로 앞 판과 다르게
    const bear = U.pick(ctx.HANDS.filter((h) => h !== ctx.quizBear));
    ctx.quizBear = bear;
    ctx.quizWin = ctx.HANDS.find((h) => h.beats === bear.k);
    this.show(ctx, ctx.bh, bear.k);
    ctx.word.textContent = bear.name + "!";
    U.replay(ctx.word, "show");
    KP.audio.sfx("pop");
    // 말: "곰돌이 바위!"(자연 음성 조각) + "무엇을 내야 이길까요?"
    const Q = "무엇을 내야 이길까요?";
    ctx.say((first ? "곰돌이를 이겨라! " : "") + "곰돌이는 " + bear.em + " " + bear.name + "! " + Q, "곰돌이 " + bear.name + "! " + Q);
    if (lv >= 3) {
      // 3단계: 2초 뒤 곰돌이 손을 식탁 뒤로 숨김 → 기억해서 고르기
      const tok = (ctx.quizTok = (ctx.quizTok || 0) + 1);
      ctx.after(2000, () => {
        if (ctx.quizTok !== tok || ctx.busy || !ctx._active) return;
        ctx.run(ctx.bh, [{ transform: "none", opacity: 1 }, { transform: "scale(1.05,1.08)", opacity: 1, offset: 0.3 }, { transform: "translateY(10%) scale(.5,.1)", opacity: 0 }], { duration: 300, easing: "ease-in" });
        ctx.q.classList.add("on");
        ctx.word.textContent = "";
        ctx.say("곰돌이 손은 뭐였지? 무엇을 내야 이길까요? 🤔", false); // 말풍선 글자만 (답이 보이지 않게)
        KP.audio.sfx("whoosh");
      });
    }
    // 이기는 손(정답)을 가리킴 → 가리킨 판은 열쇠 별 없음
    ctx.hint(() => ctx.choiceBtns[ctx.HANDS.indexOf(ctx.quizWin)], this.why(ctx.quizWin, bear), { answer: true });
  },
  async quiz(ctx, mine, btn) {
    const U = KP.u;
    if (ctx.busy) return;
    ctx.busy = true;
    ctx.quizTok = (ctx.quizTok || 0) + 1; // 가리기 예약 취소
    ctx.hint(null);
    const bear = ctx.quizBear, right = ctx.quizWin, turn = ctx.turn;
    const gone = () => !ctx._active || turn !== ctx.turn;
    btn.classList.add("sel");
    ctx.btnsEl.classList.add("off");
    KP.audio.sfx("select");
    // 짠! 둘 다 보여 주기
    if (ctx.q.classList.contains("on")) {
      ctx.q.classList.remove("on");
      this.show(ctx, ctx.bh, bear.k);
    }
    this.fly(ctx, btn, mine.k);
    await ctx.wait(400);
    if (gone()) return;
    if (mine === right) {
      const why = this.why(mine, bear);
      this.cheer(ctx, why);
      const said = KP.voice.say("이겼다! " + why);
      await this.clash(ctx, ctx.mh, ctx.bh, mine.k);
      if (gone()) return;
      await Promise.all([this.bearLost(ctx, ctx.falls++ % 3 === 0), said]);
      await this.hush(ctx);
      if (gone()) return;
      ctx.round = (ctx.round || 0) + 1;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "가위바위보 챔피언!" : "곰돌이를 이겼어요!", say: big ? "" : "{부름} 최고!" });
      if (ok && ctx._active) this.reset(ctx);
      return;
    }
    // 틀림: 곰돌이가 깔깔 + 이기는 까닭을 말해 줌 (곰돌이 손은 그대로, 다시 고르기)
    ctx.wrongN++;
    ctx.btnsEl.classList.add("beats"); // 3단계도 한 번 틀리면 '이기는 손' 그림을 보여 줌
    ctx.word.textContent = mine === bear ? "비겼다!" : "곰돌이가 이겼다!";
    U.replay(ctx.word, "show");
    ctx.res.textContent = this.why(right, bear);
    ctx.miss(btn, (mine === bear ? "똑같네! " : "") + this.why(right, bear));
    if (mine === bear) this.bump(ctx);
    else {
      this.clash(ctx, ctx.bh, ctx.mh, bear.k);
      ctx.pose("yum");
      ctx.bearBody.classList.add("laugh");
    }
    await ctx.wait(2300);
    await this.hush(ctx); // 이기는 까닭을 끝까지 듣고 다시 물음 (2.3초에 끊으면 "…이겨요!"가 0.7~1.4초 잘렸음)
    if (gone()) return;
    // 5번 틀려 1단계(운 판)로 내려갔으면: 문제 화면을 걷고 1단계로 (예전엔 '이기는 손' 안내가 남은 채 다음 누름이 운 판이 됨)
    if (ctx.level < 2) return this.reset(ctx);
    this.clear(ctx);
    ctx.pose("wait");
    ctx.hand(ctx.bh, bear.k);
    this.noMine(ctx);
    ctx.word.textContent = bear.name + "!";
    ctx.res.textContent = "";
    ctx.btnsEl.classList.remove("off");
    ctx.choiceBtns.forEach((b) => b.classList.remove("sel"));
    const rb = ctx.choiceBtns[ctx.HANDS.indexOf(right)];
    ctx.busy = false;
    ctx.readyAt = performance.now();
    ctx.say("곰돌이는 " + bear.em + " " + bear.name + "! 무엇을 내야 이길까요?", "곰돌이 " + bear.name + "! 무엇을 내야 이길까요?");
    ctx.hint(() => rb, this.why(right, bear), { answer: true });
    if (ctx.wrongN >= 2) {
      // 두 번 헷갈리면 이기는 손을 살짝 반짝 (이번 판 열쇠 별 없음). ctx.hint 가 반짝임을 지우므로 그 뒤에 켬
      ctx._hinted = true;
      rb.classList.add("hintGlow");
      ctx.after(3000, () => rb.classList.remove("hintGlow"));
    }
  },
  /** 비김: 두 손이 가운데서 콩! */
  bump(ctx) {
    const { dx, dy, hs } = ctx.G, go = (el, s) => ctx.run(el, [{ transform: "none" }, { transform: `translate(${-s * dx * 0.08}px,0) rotate(${-s * 5}deg)`, offset: 0.25 }, { transform: `translate(${s * dx * 0.25}px,${s * dy * 0.3 - hs * 0.06}px) rotate(${s * 9}deg)`, offset: 0.5 }, { transform: `translate(${s * dx * 0.12}px,0)`, offset: 0.68 }, { transform: `translate(${s * dx * 0.22}px,${s * dy * 0.26}px) rotate(${s * 6}deg)`, offset: 0.84 }, { transform: "none" }], { duration: 760, easing: "ease-in-out" });
    go(ctx.bh, 1);
    go(ctx.mh, -1);
    // 비김은 진 것과 다르게 보이게: 곰돌이는 깔깔 웃지 않고 '어?' 하고 갸웃, 두 손이 만난 곳에 별이 톡
    ctx.pose("open");
    ctx.run(ctx.lean, [{ transform: "none" }, { transform: "rotate(-6deg)", offset: 0.3 }, { transform: "rotate(5deg)", offset: 0.65 }, { transform: "none" }], { duration: 900, delay: 300, easing: "ease-in-out", fill: "none" });
    const turn = ctx.turn;
    ctx.after(370, () => {
      if (turn !== ctx.turn || !ctx._active) return;
      KP.audio.sfx("snap");
      const a = ctx.bh.getBoundingClientRect(), b = ctx.mh.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect();
      const X = (a.left + a.right + b.left + b.right) / 4 - o.left, Y = (a.top + a.height * 0.4 + b.top + b.height * 0.4) / 2 - o.top;
      for (let i = 0; i < 3; i++) ctx.fx("img", "assets/clay/star.webp", hs * 0.2, [{ transform: ctx.at(X, Y, 0.3) }, { transform: ctx.at(X + (i - 1) * hs * 0.34, Y - hs * (i === 1 ? 0.42 : 0.28), 1, i * 70), offset: 0.6 }, { transform: ctx.at(X + (i - 1) * hs * 0.42, Y - hs * 0.3, 0.6, i * 100), opacity: 0 }], { duration: 760, easing: "ease-out" });
    });
  },
  async play(ctx, mine, btn) {
    const U = KP.u,
      A = KP.audio;
    if (ctx.level >= 2) return this.quiz(ctx, mine, btn);
    if (ctx.busy) return;
    ctx.busy = true;
    ctx.hint(null);
    const turn = ctx.turn, gone = () => !ctx._active || turn !== ctx.turn;
    btn.classList.add("sel");
    ctx.btnsEl.classList.add("off");
    A.sfx("select");
    // 곰돌이 손 정하기 (1단계: 아이가 더 자주 이김)
    const [pw, pd] = [0.55, 0.25];
    const r = Math.random();
    const want = r < pw ? "win" : r < pw + pd ? "draw" : "lose";
    const bear =
      want === "draw" ? mine : want === "win" ? ctx.HANDS.find((h) => h.k === mine.beats) : ctx.HANDS.find((h) => h.beats === mine.k);
    // 주먹을 쥐고 가위! 바위! 보!
    this.fly(ctx, btn, "rock", 260);
    KP.voice.say("가위, 바위, 보!", { rate: 1.05 });
    // 박자는 녹음에 맞춤: 가위 0초 · 바위 1.0초 · 보 2.1초 (예전 0.42초 박자는 "보!"가 나오기 전에 다음 말이 잘랐음)
    const WORDS = ["가위!", "바위!", "보!"];
    for (let i = 0; i < 3; i++) {
      ctx.word.textContent = WORDS[i];
      U.replay(ctx.word, "show");
      if (i < 2) {
        const f = [{ transform: "none" }, { transform: "translateY(-24%) rotate(-5deg) scale(.98,1.04)", offset: 0.45 }, { transform: "scale(1.09,.88)", offset: 0.8 }, { transform: "none" }];
        ctx.run(ctx.bh, f, { duration: 620, fill: "none" });
        ctx.run(ctx.mh, f, { duration: 620, fill: "none", delay: i ? 0 : 60 });
        ctx.run(ctx.lean, [{ transform: "none" }, { transform: "scale(.99,1.03)", offset: 0.45 }, { transform: "scale(1.03,.96)", offset: 0.8 }, { transform: "none" }], { duration: 620, fill: "none" });
      }
      A.kick({ vol: 0.25 });
      A.note(["C5", "E5", "G5"][i], { inst: "marimba", dur: 0.25, vol: 0.25 });
      await ctx.wait(i < 2 ? 950 : 180);
      if (gone()) return;
    }
    // 짠! 공개
    this.show(ctx, ctx.bh, bear.k);
    this.show(ctx, ctx.mh, mine.k);
    ctx.pose("open");
    A.sfx("pop");
    await ctx.wait(600);
    await this.hush(ctx, 12);
    if (gone()) return;
    const result = mine.k === bear.k ? "draw" : mine.beats === bear.k ? "win" : "lose";
    if (result === "win") {
      const why = this.why(mine, bear);
      this.cheer(ctx, why);
      const said = Promise.resolve(KP.voice.say("이겼다! " + why));
      await this.clash(ctx, ctx.mh, ctx.bh, mine.k);
      if (gone()) return;
      ctx.wins++;
      const cry = said.then(() => !gone() && KP.voice.say("으앙, 졌다~ {부름} 최고!"));
      await Promise.all([this.bearLost(ctx, ctx.falls++ % 3 === 0), cry]);
      await this.hush(ctx);
      if (gone()) return;
      if (ctx.wins % 2 === 0) {
        // 2번 이길 때마다 축하 (예전 3번 → 1단계 한 판 35~44초)
        const big = ctx.wins % 6 === 0;
        ctx.noStar(); // 가위바위보 결과는 운 → 열쇠 별 없음 (축하·단계는 그대로)
        const ok = await ctx.win({ big, msg: big ? "가위바위보 챔피언!" : "곰돌이를 이겼어요!" });
        if (!ok) return;
      } else {
        KP.confetti(50, innerWidth * 0.75, innerHeight * 0.4);
        await ctx.wait(500);
      }
    } else if (result === "draw") {
      ctx.word.textContent = "비겼다!";
      U.replay(ctx.word, "show");
      ctx.res.textContent = "똑같은 " + mine.name + "!";
      A.sfx("boing");
      this.bump(ctx);
      await Promise.all([ctx.wait(1900), KP.voice.say("똑같네! 비겼다! 하하")]);
    } else {
      ctx.word.textContent = "곰돌이가 이겼다!";
      U.replay(ctx.word, "show");
      ctx.res.textContent = this.why(bear, mine);
      ctx.bearPts++;
      ctx.bp.textContent = ctx.bearPts;
      U.replay(ctx.bp, "bump");
      A.note("E5", { inst: "pluck", dur: 0.2, vol: 0.2 });
      A.note("C5", { inst: "pluck", dur: 0.3, vol: 0.2, when: 0.18 });
      const said = KP.voice.say("내가 이겼다~ " + this.why(bear, mine) + " 한 번 더 할까?");
      this.clash(ctx, ctx.bh, ctx.mh, bear.k);
      ctx.pose("yum");
      ctx.bearBody.classList.add("laugh");
      await Promise.all([ctx.wait(2400), said]);
    }
    await this.hush(ctx);
    if (!gone()) this.reset(ctx);
  },
});
