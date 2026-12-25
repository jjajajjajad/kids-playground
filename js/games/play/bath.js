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
