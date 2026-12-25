/* 숨은 그림 찾기 — 덮개를 손가락으로 문질러 숨은 친구 찾기 (아이 최애)
   - 친구는 매번 화면 이곳저곳 랜덤 위치에 숨음
   - 친구 모양(그림의 실제 윤곽 / 사진 네모) 영역을 93% 이상 지우면 성공 → 남은 덮개는 스르륵 사라짐
   - 판마다 덮개 테마: 모래·눈·뿌연 유리·진흙·낙엽·거품 (색·질감·문지르는 소리가 다름)
   - 📷 우리 캐릭터 넣기: 사진 여러 장을 한꺼번에 등록 → KP.db "photos" kind "wipe" 로 영구 저장
     (등록 직후엔 그 사진부터 숨고, 이후 기본 친구와 섞여 나옴)
   - 썸네일 줄: 개수·저장 상태 표시, 누르면 바로 그 친구가 숨음, ✖ 꾹 누르면 삭제
   - 예전 버전 localStorage "kidsWipePhotos" 가 있으면 db 로 옮기고 지움
   - 단계: 1 큰 친구 → 3 작은 친구
   - 3단계: 친구 둘이 함께 숨음 (하나 찾으면 "하나 더!" → 둘 다 찾아야 성공, 2026-11-09 2라운드)
   - 화면(2026-12-25): 덮개는 구워 둔 점토 질감(assets/wipe/<테마>.webp, 640px 이어 붙는 무늬)을 판마다 한 번만 깔고, 그 위에 조개·눈송이·발자국·낱장 낙엽을 흩뿌림.
     문지른 자리 둘레에는 덮개 두께(왼쪽 위 그늘·오른쪽 아래 밝은 단면)가 보임 — 불투명한 선이라 겹쳐 문질러도 진해지지 않음.
     그림 굽기: tools/out/newgames4/b2-shapes/bake-wipe.py(질감·소품), wfr.py(친구 360px) */
"use strict";
KP.game({
  id: "wipe",
  icon: "🧽",
  name: "숨은 그림 찾기",
  cat: "make",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("wipe", `
      .wp-top{position:relative;z-index:4;background:linear-gradient(rgba(255,250,236,.45),rgba(255,244,220,.2)),url(assets/play-clay/table/wood-add.webp) 30% 40%/cover;border-bottom:5px solid #c79b62;box-shadow:0 6px 9px rgba(60,35,15,.3);display:flex;align-items:center;gap:10px;padding:8px 12px 8px;flex:0 0 auto;min-width:0}
      .wp-add{flex:0 0 auto;display:flex;align-items:center;gap:6px;font-size:clamp(17px,2.3vw,22px);background:var(--cat);color:#fff;border-radius:20px;padding:8px 14px;
        box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000);min-height:64px}
      .wp-add .e{font-size:1.6em}
      .wp-add:active{transform:translateY(3px)}
      .wp-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
      .wp-info{flex:0 0 auto;line-height:1.35;font-size:clamp(13px,1.8vw,16px);color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:2px}
      .wp-info b{font-weight:400;color:var(--grass)}
      .wp-info b.bad{color:#d23b3b}
      .wp-strip{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:8px 4px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;min-height:66px;align-items:center}
      .wp-strip::-webkit-scrollbar{display:none}
      .wp-th{position:relative;flex:0 0 auto;width:clamp(52px,6.4vw,62px);height:clamp(52px,6.4vw,62px);border-radius:14px;background:#fff;padding:3px;box-shadow:0 4px 0 rgba(47,58,102,.15)}
      .wp-th img{width:100%;height:100%;object-fit:cover;border-radius:11px;display:block;pointer-events:none}
      .wp-th.now{box-shadow:0 0 0 4px var(--sun),0 4px 0 rgba(47,58,102,.15)}
      .wp-th:active{transform:scale(.94)}
      .wp-del{position:absolute;top:-9px;right:-9px;width:28px;height:28px;border-radius:50%;background:#ff7b54;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.2);z-index:1}
      .wp-del.holding::before{inset:-4px;border-radius:50%}
      .wp-empty{font-size:clamp(14px,1.9vw,17px);color:var(--ink2);white-space:nowrap}
      .wp-new{flex:0 0 auto;width:64px;height:64px;border-radius:20px;background:#fff;box-shadow:var(--shadow);font-size:34px;display:flex;align-items:center;justify-content:center}
      .wp-new:active{transform:translateY(3px)}
      .wp-board{background:#e9dcc0;margin:0;border-radius:0}
      .wp-scene{position:absolute;inset:0;background-size:cover;background-position:50% 60%}
      .wp-scene::after{content:"";position:absolute;inset:0;background:rgba(255,250,238,.16)}
      .wp-char{position:absolute;display:flex;align-items:center;justify-content:center;line-height:1;pointer-events:none}
      .wp-char::before{content:"";position:absolute;left:8%;right:-4%;bottom:-5%;height:20%;background:radial-gradient(closest-side,rgba(50,30,15,.5),rgba(50,30,15,.26) 60%,rgba(50,30,15,0))}
      .wp-char img.fr{position:relative;width:100%;height:100%;object-fit:contain}
      .wp-char img.ph{width:100%;height:100%;object-fit:cover;border-radius:20%;border:5px solid #fff;box-shadow:0 8px 16px rgba(0,0,0,.25)}
      /* 찾으면: 부르르 털고 → 폴짝 두 번 */
      .wp-char.found{transform-origin:50% 90%;animation:wpShake .42s linear,wpFound .9s .42s ease-out 2}
      @keyframes wpShake{0%,100%{transform:none}12%,36%,60%,84%{transform:rotate(-8deg) scale(1.04,.97)}24%,48%,72%{transform:rotate(8deg) scale(1.04,.97)}}
      @keyframes wpFound{0%,100%{transform:none}14%{transform:scale(1.14,.84)}42%{transform:translateY(-22%) scale(.96,1.1) rotate(-5deg)}72%{transform:scale(1.1,.88)}86%{transform:scale(.97,1.04)}}
      .wp-name{position:absolute;left:50%;top:100%;transform:translate(-50%,6px);background:#fff;border-radius:999px;padding:4px 16px;font-size:clamp(22px,3.4vw,34px);white-space:nowrap;box-shadow:var(--shadow);animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .wp-name.up{top:auto;bottom:100%;transform:translate(-50%,-6px)}
      .wp-cover{transition:none}
      .wp-cover.gone{transition:opacity 1.1s ease;opacity:0}
      .wp-fx{pointer-events:none}
      .wp-spot{position:absolute;pointer-events:none;border-radius:50%}
      .wp-sponge{position:absolute;left:0;top:0;width:clamp(72px,10vw,118px);pointer-events:none;opacity:0;transition:opacity .15s;z-index:3;will-change:transform}
      .wp-sponge img{display:block;width:100%;transform:translate(-36%,-66%) rotate(-14deg)}
      .wp-sponge.on img{animation:wpSq .16s}
      @keyframes wpSq{45%{transform:translate(-36%,-62%) rotate(-14deg) scale(1.12,.82)}}
      .wp-sponge.on{opacity:1}
      /* 폰: 글자는 숨기고 그림 단추만 — 그래도 64px 이상 (2026-11-08) */
      @media (max-width:600px){ .wp-add span{display:none} .wp-add{padding:8px 12px;min-width:64px;min-height:64px;justify-content:center} .wp-new{width:64px;height:64px;font-size:32px} }
    `);

    /* ---------- 기본 친구들 ---------- */
    const FRIENDS = [
      ["🦖", "공룡", "t-rex"], ["🚂", "기차", "locomotive"], ["🐳", "고래", "spouting-whale"], ["🦒", "기린", "giraffe"], ["🐘", "코끼리", "elephant"], ["🚒", "소방차", "fire-engine"], ["🦁", "사자", "lion"], ["🐧", "펭귄", "penguin"],
      ["🚀", "로켓", "rocket"], ["🐶", "강아지", "dog-face"], ["🦄", "유니콘", "assets/egg/baby-unicorn.webp"], ["🐙", "문어", "octopus"], ["🚜", "트랙터", "tractor"], ["🐢", "거북이", "turtle"], ["🦋", "나비", "butterfly"], ["🐼", "판다", "panda"],
      ["🚓", "경찰차", "police-car"], ["🐰", "토끼", "rabbit-face"], ["🦕", "목 긴 공룡", "assets/egg/baby-sauropod.webp"], ["🐬", "돌고래", "dolphin"], ["🚁", "헬리콥터", "helicopter"], ["🐸", "개구리", "frog"], ["🍉", "수박", "watermelon"], ["⛄", "눈사람", "snowman-without-snow"],
    ];
    // 그림 불러 풀어 두기: 이름만 쓰면 assets/wipe 안의 것
    const ims = {};
    const load = (n) => {
      if (ims[n]) return ims[n].p;
      const im = new Image();
      im.src = n.includes("/") ? n : "assets/wipe/" + n + ".webp";
      const p = (im.decode ? im.decode() : new Promise((ok, no) => ((im.onload = ok), (im.onerror = no)))).then(
        () => im,
        () => (delete ims[n], null) // 못 받으면 다음에 다시
      );
      ims[n] = { im, p };
      return p;
    };
    const got = (n) => ims[n] && ims[n].im.naturalWidth && ims[n].im;

    /* ---------- 덮개 테마 ---------- */
    // scene: 아래 숨은 장소, fx: 부스러기 색, lo·hi: 문지른 자리 둘레의 덮개 두께(그늘·밝은 단면), deco: 위에 흩뿌릴 것, n: 개수·크기(짧은 변 비율), base: 그림을 못 읽었을 때 색
    const THEMES = [
      {
        id: "sand", name: "모래", scene: "assets/wipe/beach.webp", fx: ["#f7dda4", "#e2b768", "#fff0c9"], lo: "#b98a48", hi: "#f9e4b0", deco: ["shell", "assets/clay/star.webp", "shell"], n: [5, 0.105], base: "#e6c486",
        say: "모래 속에 누가 숨었을까요? 문질문질 털어 봐요!",
        snd: () => A.noise({ dur: 0.07, vol: 0.07, bp: 3800 + Math.random() * 800, q: 0.6 }),
      },
      {
        id: "snow", name: "눈", scene: "assets/play-clay/seasons/winter.jpg", fx: ["#ffffff", "#dcebfa", "#f4faff"], lo: "#9db8d8", hi: "#ffffff", deco: ["flake"], n: [6, 0.085], base: "#eaf2fb",
        say: "하얀 눈 밑에 누가 있을까요? 쓱쓱 치워 봐요!",
        snd: () => {
          A.noise({ dur: 0.08, vol: 0.08, lp: 2200, hp: 350 });
          if (Math.random() < 0.3) A.noise({ dur: 0.03, vol: 0.05, hp: 2500, when: 0.04 });
        },
      },
      {
        id: "fog", name: "뿌연 유리", scene: "assets/train/bg-l.webp", fx: ["#ffffff", "#dcecf7", "#bcd9ec"], lo: "#93aec2", hi: "#f0f8fd", deco: [], n: [0, 0], base: "#c9dbe8",
        say: "뿌연 유리창이에요. 뽀득뽀득 닦아 봐요!",
        snd: () => A.tone(1000 + Math.random() * 500, { to: 1500 + Math.random() * 600, dur: 0.07, vol: 0.03, type: "sine" }),
      },
      {
        id: "mud", name: "진흙", scene: "assets/zoo-bg/bg-B-farm.jpg", fx: ["#a86f42", "#7c4c29", "#c08a58"], lo: "#4e2d15", hi: "#b98153", deco: ["paw"], n: [6, 0.1], base: "#8a5832",
        say: "진흙 속에 누가 숨었을까요? 철벅철벅 닦아 봐요!",
        snd: () => A.noise({ dur: 0.12, vol: 0.09, bp: 240 + Math.random() * 80, bpTo: 520, q: 2.5 }),
      },
      {
        id: "leaf", name: "낙엽", scene: "assets/play-clay/seasons/autumn.jpg", fx: ["#e8923a", "#d9482e", "#f2c035"], lo: "#5f3115", hi: "#d98a45", deco: ["leaf0", "leaf1", "leaf2", "leaf3"], n: [14, 0.2], base: "#b5622c",
        say: "낙엽 밑에 누가 숨었을까요? 바스락바스락 치워 봐요!",
        snd: () => A.noise({ dur: 0.09, vol: 0.07, hp: 2800 + Math.random() * 1500 }),
      },
      {
        id: "foam", name: "거품", scene: "assets/play-clay/bath/bg.jpg", fx: ["#ffffff", "#dff0ff", "#fbe6f6"], lo: "#a3c3de", hi: "#ffffff", deco: [], n: [0, 0], base: "#eaf5fd",
        say: "보글보글 거품 속에 누가 있을까요? 문질러 봐요!",
        snd: () => A.tone(500 + Math.random() * 400, { to: 1300, dur: 0.08, vol: 0.06 }),
      },
    ];
    /** 덮개 한 장 그리기 (판마다 한 번): 이어 붙는 점토 질감 → 흩뿌린 소품 → 왼쪽 위 햇빛 */
    function drawCover(t, g, W, H, r) {
      const S0 = Math.min(W, H),
        im = got(t.id);
      g.fillStyle = t.base;
      g.fillRect(0, 0, W, H);
      if (im) {
        const k = Math.max(0.62, Math.min(1.25, S0 / 480)),
          z = 640 * k,
          x0 = -r() * z,
          y0 = -r() * z;
        for (let y = y0; y < H; y += z) for (let x = x0; x < W; x += z) g.drawImage(im, x, y, z + 0.6, z + 0.6);
      }
      const n = Math.round(t.n[0] * Math.max(1, (W * H) / (S0 * S0 * 1.6)));
      for (let i = 0; i < n; i++) {
        const d = got(t.deco[(r() * t.deco.length) | 0]);
        if (!d) continue;
        const z = S0 * t.n[1] * (0.8 + r() * 0.5);
        g.save();
        g.translate(r() * W, r() * H);
        // 점토 그림자는 오른쪽 아래로 (눌린 발자국은 없음)
        if (t.id !== "mud") {
          g.fillStyle = "rgba(60,35,15,.2)";
          g.beginPath();
          g.ellipse(z * 0.06, z * 0.1, z * 0.42, z * 0.4, 0, 0, 7);
          g.fill();
        }
        g.rotate((r() - 0.5) * (t.id === "leaf" ? 6.28 : 1.2));
        g.drawImage(d, -z / 2, -z / 2, z, (z * d.naturalHeight) / d.naturalWidth);
        g.restore();
      }
      const lg = g.createLinearGradient(0, 0, W, H);
      lg.addColorStop(0, "rgba(255,246,220,.22)");
      lg.addColorStop(0.5, "rgba(255,246,220,0)");
      lg.addColorStop(1, "rgba(50,30,20,.16)");
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
    }

    /* ---------- 화면 ---------- */
    const top = U.el("div", "wp-top");
    const bAdd = U.btn(KP.ui("camera", "📷") + "<span>우리 캐릭터 넣기</span>", "wp-add");
    const mid = U.el("div", "wp-mid");
    const info = U.el("div", "wp-info");
    const strip = U.el("div", "wp-strip");
    mid.append(info, strip);
    const bNew = U.btn(KP.ui("redo", "🔄"), "wp-new");
    top.append(bAdd, mid, bNew);
    const board = U.el("div", "board wp-board");
    const scene = U.el("div", "wp-scene");
    const charEl = U.el("div", "wp-char");
    const charEl2 = U.el("div", "wp-char"); // 3단계 두 번째 친구
    const cover = U.el("canvas", "wp-cover");
    const fx = U.el("canvas", "wp-fx");
    const sponge = U.el("div", "wp-sponge", '<img alt="" draggable="false" src="assets/wipe/sponge.webp">');
    const spot = U.el("div", "wp-spot"); // 힌트 손가락이 가리킬 자리(덮개 위, 투명)
    const spot2 = U.el("div", "wp-spot");
    board.append(scene, charEl, charEl2, cover, fx, spot, spot2, sponge);
    ctx.body.append(top, board);
    const cg = cover.getContext("2d");
    const fg = fx.getContext("2d");

    /* ---------- 사진 (영구 저장) ---------- */
    let photos = [],
      queue = [],
      saveBad = false,
      loaded = false;
    const hash = (s) => {
      let h = 0;
      for (let i = 0; i < s.length; i += 7) h = (h * 31 + s.charCodeAt(i)) | 0;
      return (h >>> 0).toString(36);
    };
    async function migrate() {
      let raw = null;
      try {
        raw = localStorage.getItem("kidsWipePhotos");
      } catch (e) {}
      if (!raw) return;
      let arr = null;
      try {
        arr = JSON.parse(raw);
      } catch (e) {}
      let ok = true;
      if (Array.isArray(arr)) {
        for (let i = 0; i < arr.length; i++) {
          const url = arr[i];
          if (typeof url !== "string" || !url.startsWith("data:image")) continue;
          const r = await KP.db.put("photos", { id: "wipe-old-" + i + "-" + hash(url), kind: "wipe", img: url, t: Date.now() - (arr.length - i) * 1000 });
          if (!r) ok = false;
        }
      }
      if (ok) {
        try {
          localStorage.removeItem("kidsWipePhotos");
        } catch (e) {}
      }
    }
    async function loadPhotos() {
      await migrate();
      photos = (await KP.db.all("photos")).filter((p) => p.kind === "wipe" && p.img);
      loaded = true;
      renderStrip();
    }
    ctx.loadPhotos = loadPhotos;
    function renderStrip() {
      strip.innerHTML = "";
      if (!photos.length) {
        info.innerHTML = "사진을 넣으면 우리 캐릭터가 숨어요";
        strip.appendChild(U.el("div", "wp-empty", KP.E("👈") + " 여러 장 한꺼번에 넣을 수 있어요"));
        return;
      }
      info.innerHTML =
        "우리 캐릭터 " + photos.length + "개 · " + (saveBad ? '<b class="bad">저장 안 됨(저장 공간 부족)</b>' : "<b>" + KP.E("✅") + " 이 기기에 저장됨</b>") + " · ✖ 꾹 누르면 삭제";
      photos.forEach((p) => {
        const t = U.btn('<img src="' + KP.safeImg(p.img) + '" alt="">', "wp-th" + (cur && cur.photo && cur.photo.id === p.id ? " now" : ""));
        t.dataset.id = p.id;
        const del = U.el("span", "wp-del", "✖");
        t.appendChild(del);
        ctx.tap(t, (e) => {
          if (e.target === del) return;
          A.sfx("select");
          U.replay(t, "jump");
          newRound({ photo: p });
        });
        del.addEventListener("click", (e) => e.stopPropagation());
        KP.hold(
          del,
          800,
          async () => {
            if ((await KP.db.del("photos", p.id)) === false) return KP.toast("지우지 못했어요. 다시 해 주세요"); // 실패면 false(성공은 undefined) — 지운 척하면 다음에 다시 나타남
            photos = photos.filter((x) => x.id !== p.id);
            queue = queue.filter((id) => id !== p.id);
            KP.toast("사진을 지웠어요");
            A.sfx("whoosh");
            renderStrip();
          },
          () => KP.toast("꾹 누르고 있으면 지워져요")
        );
        strip.appendChild(t);
      });
    }
    ctx.tap(bAdd, async () => {
      A.sfx("open");
      U.replay(bAdd, "pop");
      const urls = await KP.pickPhotos(true, 600);
      if (!urls || !urls.length) return;
      const added = [];
      saveBad = false;
      for (let i = 0; i < urls.length; i++) {
        const p = { id: "wipe-" + KP.newId(), kind: "wipe", img: urls[i], t: Date.now() + i };
        const ok = await KP.db.put("photos", p);
        if (!ok) saveBad = true;
        photos.push(p);
        added.push(p.id);
      }
      queue = added.concat(queue);
      renderStrip();
      strip.scrollLeft = strip.scrollWidth;
      if (!ctx._active) return;
      A.sfx("sticker");
      KP.voice.say("우리 캐릭터들이 숨을 준비를 했어요! 찾아볼까요?");
      ctx.after(1200, () => newRound());
    });
    ctx.tap(bNew, () => {
      A.sfx("whoosh");
      U.replay(bNew, "wig");
      newRound();
    });

    /* ---------- 판 ---------- */
    let W = 0,
      H = 0,
      D = 1,
      cur = null,
      lastKey = "",
      lastTheme = "",
      lastPos = null,
      samples = [],
      rest = [], // 아직 안 지워진 표본점
      cleared = 0,
      tgs = [], // 숨은 친구들 [{el, spot, name, samples, cleared, done}] — 3단계는 2명
      done = false,
      theme = THEMES[0],
      R = 40,
      said = 0,
      busy = false;
    function fit() {
      const r = { width: board.offsetWidth, height: board.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      W = r.width;
      H = r.height;
      D = Math.min(window.devicePixelRatio || 1, 2);
      [cover, fx].forEach((c) => {
        c.width = Math.round(W * D);
        c.height = Math.round(H * D);
      });
      cg.setTransform(D, 0, 0, D, 0, 0);
      fg.setTransform(D, 0, 0, D, 0, 0);
    }
    function choose(force) {
      if (force) return force;
      while (queue.length) {
        const id = queue.shift();
        const p = photos.find((x) => x.id === id);
        if (p) return { photo: p };
      }
      if (photos.length && Math.random() < 0.5) {
        const pool = photos.length > 1 ? photos.filter((p) => "p" + p.id !== lastKey) : photos;
        return { photo: U.pick(pool) };
      }
      const pool = FRIENDS.filter((f) => "e" + f[0] !== lastKey);
      const f = U.pick(pool);
      return { em: f[0], name: f[1], file: f[2] };
    }
    let roundId = 0;
    const face = (file) => '<img class="fr" alt="" src="' + (file.includes("/") ? file : "assets/wipe/" + file + ".webp") + '">';
    /** 친구 하나 자리 잡기 (다른 친구와 겹치지 않게) */
    function place(el, sp, S, avoid) {
      const m = 12;
      let x = 0,
        y = 0;
      for (let k = 0; k < 30; k++) {
        x = m + Math.random() * Math.max(1, W - S - 2 * m);
        y = m + Math.random() * Math.max(1, H - S - 2 * m);
        const farLast = !lastPos || Math.hypot(x - lastPos[0], y - lastPos[1]) > Math.min(W, H) * 0.3;
        const farOther = !avoid || Math.hypot(x - avoid[0], y - avoid[1]) > S * 1.15;
        if (farOther && (farLast || k > 14)) break;
      }
      Object.assign(el.style, { display: "", left: x + "px", top: y + "px", width: S + "px", height: S + "px", fontSize: S + "px" });
      Object.assign(sp.style, { display: "", left: x + S * 0.2 + "px", top: y + S * 0.2 + "px", width: S * 0.6 + "px", height: S * 0.6 + "px" });
      el.classList.remove("found");
      return [x, y];
    }
    async function newRound(force) {
      if (!ctx._active) return;
      busy = false;
      done = false;
      said = 0;
      cleared = 0;
      cur = choose(force);
      lastKey = cur.photo ? "p" + cur.photo.id : "e" + cur.em;
      const themes = THEMES.filter((t) => t.id !== lastTheme);
      theme = U.pick(themes);
      lastTheme = theme.id;
      fit();
      // 크기·위치
      const lv = ctx.level;
      const S = Math.max(84, Math.min(W, H) * [0.46, 0.34, 0.25][lv - 1]);
      R = Math.max(24, Math.min(W, H) * [0.085, 0.075, 0.066][lv - 1]);
      const [x, y] = place(charEl, spot, S, null);
      // 3단계: 두 번째 친구 (그림 친구, 첫 친구와 다른 것)
      let two = null;
      if (lv >= 3) {
        const f = U.pick(FRIENDS.filter((q) => q[0] !== cur.em));
        two = { em: f[0], name: f[1], file: f[2], xy: place(charEl2, spot2, S, [x, y]) };
        charEl2.innerHTML = face(two.file);
      } else {
        charEl2.style.display = "none";
        spot2.style.display = "none";
        charEl2.innerHTML = "";
      }
      lastPos = [x, y];
      charEl.innerHTML = cur.photo ? '<img class="ph" src="' + KP.safeImg(cur.photo.img) + '" alt="">' : face(cur.file);
      scene.style.backgroundImage = "url(" + theme.scene + ")";
      U.$$(".wp-th", strip).forEach((t) => t.classList.toggle("now", !!(cur.photo && t.dataset.id === cur.photo.id)));
      // 덮개
      cover.classList.remove("gone");
      tgs = [];
      samples = [];
      rest = [];
      cg.fillStyle = theme.base; // 그림을 읽는 동안에도 친구가 먼저 보이지 않게
      cg.fillRect(0, 0, W, H);
      const rid = ++roundId;
      await Promise.all([theme.id, ...theme.deco, theme.scene, cur.file, two && two.file].filter(Boolean).map(load));
      if (!ctx._active || rid !== roundId) return; // 그림을 기다리는 사이 다른 판이 시작됐으면 그만
      const seed = (Math.random() * 1e9) | 0;
      let a = seed;
      const r = () => {
        a = (a * 1664525 + 1013904223) | 0;
        return (a >>> 0) / 4294967296;
      };
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, W, H);
      drawCover(theme, cg, W, H, r);
      // 친구 영역 표본점 (그림이면 실제 윤곽, 사진이면 둥근 네모)
      tgs = [{ el: charEl, spot, name: cur.photo ? "우리 친구" : cur.name, samples: makeSamples(x, y, S, cur.file), cleared: 0, done: false }];
      if (two) tgs.push({ el: charEl2, spot: spot2, name: two.name, samples: makeSamples(two.xy[0], two.xy[1], S, two.file), cleared: 0, done: false });
      samples = tgs[0].samples.concat(two ? tgs[1].samples : []);
      tgs.forEach((t) => t.samples.forEach((s) => (s.t = t)));
      rest = samples.slice();
      ctx.say(cur.photo && Math.random() < 0.5 ? "우리 캐릭터가 숨었어요! 어디 있을까요?" : theme.say);
      setHint();
    }
    // 친구 자리를 알려 주는 힌트 → 그 판은 열쇠 별 없음 (3단계는 아직 못 찾은 친구 자리)
    const setHint = () => ctx.hint(() => (tgs.find((t) => !t.done) || tgs[0] || { spot }).spot, "여기를 문질문질 해 봐요!", { answer: true });
    function makeSamples(x, y, S, file) {
      const N = 44,
        out = [];
      let mask = null;
      const pic = file && got(file);
      if (pic) {
        const c = document.createElement("canvas");
        c.width = c.height = N;
        const g = c.getContext("2d");
        const q = N / Math.max(pic.naturalWidth, pic.naturalHeight); // 화면의 object-fit:contain 과 같은 자리
        g.drawImage(pic, (N - pic.naturalWidth * q) / 2, (N - pic.naturalHeight * q) / 2, pic.naturalWidth * q, pic.naturalHeight * q);
        try {
          mask = g.getImageData(0, 0, N, N).data;
        } catch (e) {
          mask = null;
        }
      }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          let inside;
          if (mask) inside = mask[(j * N + i) * 4 + 3] > 60;
          else {
            // 둥근 네모(모서리 20%)
            const u = (i + 0.5) / N,
              v = (j + 0.5) / N,
              rr = 0.2;
            const dx = Math.max(rr - u, 0, u - (1 - rr)),
              dy = Math.max(rr - v, 0, v - (1 - rr));
            inside = dx * dx + dy * dy <= rr * rr;
          }
          if (inside) out.push({ x: x + ((i + 0.5) / N) * S, y: y + ((j + 0.5) / N) * S });
        }
      return out;
    }

    /* ---------- 문지르기 ---------- */
    let last = null,
      pid = null,
      sndAcc = 0,
      parts = [];
    const pos = (e) => {
      const r = cover.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    function rubSeg(x1, y1, x2, y2) {
      cg.save();
      cg.lineCap = "round";
      // 덮개 두께: 남은 덮개 위에만(source-atop) 그늘·밝은 단면을 조금 비켜 긋고, 가운데를 지움
      const e = R * 0.13;
      cg.globalCompositeOperation = "source-atop";
      cg.lineWidth = R * 2.06;
      for (const [c, d] of [[theme.lo, -e], [theme.hi, e]]) {
        cg.strokeStyle = c;
        cg.beginPath();
        cg.moveTo(x1 + d, y1 + d * 1.2);
        cg.lineTo(x2 + d + 0.01, y2 + d * 1.2);
        cg.stroke();
      }
      cg.globalCompositeOperation = "destination-out";
      cg.lineWidth = R * 2;
      cg.beginPath();
      cg.moveTo(x1, y1);
      cg.lineTo(x2 + 0.01, y2);
      cg.stroke();
      cg.restore();
      // 표본점 지우기 판정 (선분과의 거리)
      const dx = x2 - x1,
        dy = y2 - y1,
        L2 = dx * dx + dy * dy || 1,
        R2 = R * R;
      // 아직 안 지워진 점만 남겨 가며 셈 (문지를수록 가벼워짐)
      const bx0 = Math.min(x1, x2) - R,
        bx1 = Math.max(x1, x2) + R,
        by0 = Math.min(y1, y2) - R,
        by1 = Math.max(y1, y2) + R;
      let keep = 0;
      for (let i = 0; i < rest.length; i++) {
        const s = rest[i];
        if (s.x >= bx0 && s.x <= bx1 && s.y >= by0 && s.y <= by1) {
          let t = ((s.x - x1) * dx + (s.y - y1) * dy) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x1 + dx * t - s.x,
            ey = y1 + dy * t - s.y;
          if (ex * ex + ey * ey <= R2) {
            cleared++;
            if (s.t) s.t.cleared++;
            continue;
          }
        }
        rest[keep++] = s;
      }
      rest.length = keep;
      // 반짝이
      for (let i = 0; i < 2; i++)
        parts.push({ x: x2 + (Math.random() - 0.5) * R * 1.6, y: y2 + (Math.random() - 0.5) * R * 1.6, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, life: 1, s: 3 + Math.random() * 5, c: U.pick(theme.fx), im: theme.id === "leaf" && Math.random() < 0.5 ? got(U.pick(theme.deco)) : null, a: Math.random() * 6 });
      const d = Math.hypot(dx, dy);
      sndAcc += d;
      if (sndAcc > 20) {
        sndAcc = 0;
        theme.snd();
      }
      progress();
    }
    function progress() {
      if (done || !samples.length) return;
      // 친구마다 93% 이상이면 찾음 — 남은 친구가 있으면 "하나 더!", 다 찾으면 성공
      for (const t of tgs) {
        if (t.done || t.cleared / t.samples.length < 0.93) continue;
        t.done = true;
        if (tgs.some((q) => !q.done)) {
          foundOne(t);
          return;
        }
        return found(t);
      }
      const todo = tgs.filter((t) => !t.done);
      const ratio = todo.length ? Math.max(...todo.map((t) => t.cleared / t.samples.length)) : cleared / samples.length;
      if (ratio > 0.45 && said < 1) {
        said = 1;
        KP.voice.say(U.pick(["와, 조금 보여요! 누구일까?", "어? 뭔가 보여요!", "누구지? 조금 더!"]));
      } else if (ratio > 0.78 && said < 2) {
        said = 2;
        KP.voice.say("거의 다 찾았어요!");
      }
    }
    function burst(el) {
      const cx = parseFloat(el.style.left) + el.offsetWidth / 2,
        cy = parseFloat(el.style.top) + el.offsetHeight / 2;
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * 6.28,
          sp = 80 + Math.random() * 260;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1.3, s: 4 + Math.random() * 6, c: U.pick(["#ffd54a", "#ff7ac6", "#7ad7ff", "#ffffff", "#9cff8a"]), star: true });
      }
      return [cx, cy];
    }
    function nameTag(el, name) {
      el.classList.add("found");
      A.sfx("boing");
      el.appendChild(U.el("div", "wp-name" + (parseFloat(el.style.top) + el.offsetHeight + 60 > H ? " up" : ""), KP.E(name + "!")));
    }
    /** 3단계: 둘 중 하나를 찾음 → 그 자리 덮개만 걷고 "하나 더!" */
    function foundOne(t) {
      const [cx, cy] = burst(t.el);
      const rr = t.el.offsetWidth;
      cg.save();
      cg.globalCompositeOperation = "destination-out";
      cg.beginPath();
      const up = parseFloat(t.el.style.top) + t.el.offsetHeight + 60 > H; // 이름표가 위에 붙는 자리(nameTag 와 같은 기준)
      cg.ellipse(cx, cy + rr * (up ? -0.14 : 0.14), rr * 0.68, rr * 0.76, 0, 0, 6.28); // 이름표까지 보이게
      cg.fill();
      cg.restore();
      A.sfx("sparkle");
      ctx.after(250, () => {
        if (done) return;
        nameTag(t.el, t.name);
        KP.voice.say(t.name + "! 찾았다! 하나 더!");
      });
      said = 0;
      setHint();
    }
    async function found(t) {
      done = true;
      busy = true;
      sponge.classList.remove("on");
      ctx.hint(null);
      cover.classList.add("gone"); // 나머지 덮개는 스르륵
      const lastT = t || tgs[0];
      burst(lastT.el);
      A.sfx("sparkle");
      ctx.after(250, () => {
        nameTag(lastT.el, lastT.name);
        KP.voice.say(lastT.name + "! 찾았다!");
      });
      await ctx.wait(1700);
      ctx.score.add();
      ctx.round = (ctx.round || 0) + 1;
      const big = ctx.round % 5 === 0;
      const ok = await ctx.win({ big, msg: big ? "숨은 그림 박사!" : U.pick(["찾았다!", "와, 찾았어요!", "까꿍! 찾았다!"]) });
      if (ok) newRound();
    }
    cover.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (done || busy || pid !== null) return;
      pid = e.pointerId;
      try {
        cover.setPointerCapture(pid);
      } catch (_) {}
      last = pos(e);
      rubSeg(last[0], last[1], last[0], last[1]);
      moveSponge(last);
      sponge.classList.add("on");
    });
    cover.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || done) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of list.length ? list : [e]) {
        const p = pos(ev);
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue;
        rubSeg(last[0], last[1], p[0], p[1]);
        last = p;
        if (done) break;
      }
      moveSponge(last);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      sponge.classList.remove("on");
    };
    cover.addEventListener("pointerup", up);
    cover.addEventListener("pointercancel", up);
    function moveSponge(p) {
      sponge.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
    }

    /* ---------- 반짝이 그리기 ---------- */
    let fxDrawn = false; // 지난 장면에 반짝이를 그렸나 (아무것도 없으면 매 장면 지우지 않음)
    ctx.fxLoop = (dt) => {
      if (!parts.length && !fxDrawn) return;
      fg.clearRect(0, 0, W, H);
      fxDrawn = parts.length > 0;
      if (!parts.length) return;
      const next = [];
      for (const p of parts) {
        p.life -= dt * 1.4;
        if (p.life <= 0) continue;
        p.vy += 220 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        fg.globalAlpha = Math.min(1, p.life);
        fg.fillStyle = p.c;
        if (p.im) {
          const z = p.s * 5;
          fg.save();
          fg.translate(p.x, p.y);
          fg.rotate(p.a + p.life * 5);
          fg.drawImage(p.im, -z / 2, -z / 2, z, z);
          fg.restore();
        } else if (p.star) {
          fg.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 ? p.s * 0.4 : p.s * 1.3,
              an = (k * Math.PI) / 4 + p.life * 3;
            fg.lineTo(p.x + Math.cos(an) * rad, p.y + Math.sin(an) * rad);
          }
          fg.fill();
        } else {
          fg.beginPath();
          fg.arc(p.x, p.y, p.s * 0.8, 0, 6.28);
          fg.fill();
          fg.fillStyle = "rgba(60,35,15,.16)"; // 부스러기 아래쪽 그늘
          fg.beginPath();
          fg.arc(p.x, p.y, p.s * 0.8, 0.1, 2.4);
          fg.fill();
        }
        next.push(p);
      }
      fg.globalAlpha = 1;
      parts = next.length > 500 ? next.slice(-500) : next;
    };
    ctx.newRound = newRound;
    // 나머지 덮개·친구 그림은 첫 판이 시작된 뒤 천천히 (판이 바뀔 때 기다리지 않게)
    ctx.wpWarm = async () => {
      const list = ["leaf0", "leaf1", "leaf2", "leaf3", "shell", "flake", "paw"].concat(...THEMES.map((t) => [t.id, t.scene]), FRIENDS.map((f) => f[2]));
      for (const n of list) {
        if (!ctx._active) return;
        await load(n);
      }
    };
    ctx.isLoaded = () => loaded;
    // 화면 크기 변화: 회전·크게 바뀜이면 새 판, 조금(주소창·내비게이션 바)이면 닦던 덮개를 그대로 옮겨 이어 하기
    function onResize() {
      if (!ctx._active || done) return;
      const oW = W,
        oH = H,
        oD = D;
      const r = { width: board.offsetWidth, height: board.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      if (Math.abs(r.width - oW) < 1 && Math.abs(r.height - oH) < 1) return;
      const flip = oW >= oH !== r.width >= r.height;
      const big = !oW || !oH || Math.abs(r.width - oW) / oW > 0.2 || Math.abs(r.height - oH) / oH > 0.2;
      const nd = Math.min(window.devicePixelRatio || 1, 2);
      // 숨은 친구가 화면 밖으로 잘리면 끝까지 닦을 수 없으니 새 판
      const cx = parseFloat(charEl.style.left) || 0,
        cy = parseFloat(charEl.style.top) || 0,
        cs = parseFloat(charEl.style.width) || 0;
      const cut = cx + cs > r.width || cy + cs > r.height || tgs.length > 1; // 두 친구 판은 그냥 새 판
      if (flip || big || cut || nd !== oD || !samples.length) return newRound(cur && cur.photo ? { photo: cur.photo } : cur);
      const keep = document.createElement("canvas");
      keep.width = cover.width;
      keep.height = cover.height;
      keep.getContext("2d").drawImage(cover, 0, 0);
      fit();
      // 새로 생긴 가장자리는 새 덮개로, 원래 자리는 닦은 그대로
      cg.globalCompositeOperation = "source-over";
      drawCover(theme, cg, W, H, Math.random);
      cg.clearRect(0, 0, oW, oH);
      cg.setTransform(1, 0, 0, 1, 0, 0);
      cg.drawImage(keep, 0, 0);
      cg.setTransform(D, 0, 0, D, 0, 0);
    }
    addEventListener("resize", () => {
      if (ctx._active && !done) requestAnimationFrame(onResize);
    });
  },
  start(ctx) {
    ctx.round = 0;
    const go = () => {
      if (!ctx._active) return;
      ctx.newRound();
      ctx.after(1500, ctx.wpWarm);
      ctx.loop((dt) => {
        ctx.fxLoop(dt);
      });
    };
    // 사진 목록을 먼저 읽고(옛 저장 옮기기 포함) 시작
    ctx.loadPhotos().then(() => requestAnimationFrame(go));
  },
});
