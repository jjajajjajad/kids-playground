/* =====================================================================
   축하 연출 · 스티커 보상
   - KP.celebrate(o) : 색종이 + 칭찬 + 징글 (+ 단계 상승, + 스티커)
   - KP.stickers     : 스티커 모으기 (영구 저장)
   성공 3번마다, 그리고 단계가 오를 때마다 새 스티커 1장.
===================================================================== */
"use strict";
(function (KP) {
  const U = KP.u;

  /* ---------------- 스티커 목록 ---------------- */
  const STICKERS = [
    ["🦖", "티라노사우루스"], ["🦕", "브라키오사우루스"], ["🐉", "용"], ["🦁", "사자"], ["🐯", "호랑이"], ["🐻", "곰"],
    ["🐼", "판다"], ["🐨", "코알라"], ["🐰", "토끼"], ["🦊", "여우"], ["🐶", "강아지"], ["🐱", "고양이"],
    ["🐵", "원숭이"], ["🐘", "코끼리"], ["🦒", "기린"], ["🦓", "얼룩말"], ["🦛", "하마"], ["🐊", "악어"],
    ["🐢", "거북이"], ["🐸", "개구리"], ["🐧", "펭귄"], ["🦉", "부엉이"], ["🦜", "앵무새"], ["🦩", "홍학"],
    ["🐳", "고래"], ["🐬", "돌고래"], ["🦈", "상어"], ["🐙", "문어"], ["🦀", "꽃게"], ["🐠", "열대어"],
    ["🦋", "나비"], ["🐞", "무당벌레"], ["🐝", "꿀벌"], ["🐌", "달팽이"], ["🦄", "유니콘"], ["🐿️", "다람쥐"],
    ["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚓", "경찰차"], ["🚑", "구급차"], ["🚜", "트랙터"],
    ["🚂", "기차"], ["✈️", "비행기"], ["🚁", "헬리콥터"], ["🚀", "로켓"], ["⛵", "배"], ["🚲", "자전거"],
    ["🛸", "비행접시"], ["🏎️", "경주용 자동차"], ["🚛", "트럭"], ["🚧", "공사장"], ["⛽", "주유소"], ["🗽", "자유의 여신상"],
    ["🍎", "사과"], ["🍓", "딸기"], ["🍌", "바나나"], ["🍉", "수박"], ["🍇", "포도"], ["🍑", "복숭아"],
    ["🍦", "아이스크림"], ["🍩", "도넛"], ["🍪", "쿠키"], ["🧁", "컵케이크"], ["🍭", "막대사탕"], ["🍰", "케이크"],
    ["🌈", "무지개"], ["⭐", "별"], ["🌙", "달"], ["☀️", "해님"], ["⛄", "눈사람"], ["🌻", "해바라기"],
    ["🎈", "풍선"], ["🎁", "선물"], ["⚽", "축구공"], ["🏆", "트로피"], ["👑", "왕관"], ["💎", "보석"],
  ];
  const stickers = (KP.stickers = {
    LIST: STICKERS,
    have: () => KP.store.get("stickers", {}),
    count: () => Object.keys(KP.store.get("stickers", {})).length,
    /** 새 스티커 하나 주기 → [이모지, 이름] */
    award() {
      const have = stickers.have();
      const left = STICKERS.filter(([e]) => !have[e]);
      const s = left.length ? U.pick(left) : U.pick(STICKERS);
      have[s[0]] = (have[s[0]] || 0) + 1;
      KP.store.set("stickers", have);
      KP.store.set("lastSticker", s[0]);
      return s;
    },
    nameOf: (e) => (STICKERS.find((s) => s[0] === e) || [e, ""])[1],
  });

  /* ---------------- 색종이 ---------------- */
  let cv = null,
    cx = null,
    parts = [],
    running = false;
  let CW = 0,
    CH = 0; // 색종이 판의 실제 화면 크기
  const COLORS = ["#ff5b6e", "#ffb020", "#ffe14d", "#3fd17a", "#33b7ff", "#8a63ee", "#ff7ac6"];
  function ensureCanvas() {
    if (cv) return;
    cv = U.el("canvas", "confetti");
    document.body.appendChild(cv);
    cx = cv.getContext("2d");
    fitCanvas();
    addEventListener("resize", fitCanvas);
  }
  /* iPad 앱(전체 화면)에서는 innerHeight 가 실제 화면보다 작게 잡힐 때가 있어,
     창 크기 대신 판의 실제 크기로 맞추고 지울 때도 판 전체를 지운다.
     (예전엔 화면 맨 아래 띠가 지워지지 않아 색종이 자국이 줄처럼 남았음) */
  // 색종이는 빠르게 움직여서 1배로 그려도 티가 안 남 → 칠할 점 수를 줄임 (저가 태블릿 렉)
  // 배율은 정수만: 1.25배 같은 소수 배율은 화면에 붙일 때 늘이는 계산이 붙어 오히려 느림
  // (PC 느린 기기 흉내, 색 섞기 단계 올라감 장면: 1.25배 36장/초 → 1배 45장/초)
  const DPR = () => 1;
  let D = 1;
  function fitCanvas() {
    if (!cv) return;
    D = DPR();
    CW = cv.clientWidth || innerWidth;
    CH = cv.clientHeight || innerHeight;
    cv.width = Math.round(CW * D);
    cv.height = Math.round(CH * D);
    box = null;
  }
  function clearAll() {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1;
    cx.clearRect(0, 0, cv.width, cv.height);
    box = null;
  }
  /* 조각 그림은 처음 한 번만 그려 두고(색 7 × 모양 3) 매 장면에는 찍기만 함 — 매번 모양을 그리는 것보다 훨씬 가벼움 */
  const SPR = 24; // 조각 그림 한 변(px) — 가장 큰 조각(r 10)의 별 지름(약 11)보다 넉넉히
  let sprites = null;
  function makeSprites() {
    sprites = COLORS.map((c) =>
      [0, 1, 2].map((sh) => {
        const k = document.createElement("canvas");
        k.width = k.height = SPR;
        const g = k.getContext("2d");
        g.translate(SPR / 2, SPR / 2);
        g.fillStyle = c;
        const r = SPR / 2.2; // 조각 크기 r 에 해당하는 그림 크기
        if (sh === 0) g.fillRect(-r / 2, -r / 4, r, r / 2);
        else if (sh === 1) {
          g.beginPath();
          g.arc(0, 0, r / 2.4, 0, Math.PI * 2);
          g.fill();
        } else {
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const rr = i % 2 ? r / 4 : r / 1.8,
              aa = (i * Math.PI) / 5;
            g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          }
          g.fill();
        }
        return k;
      })
    );
  }
  let box = null; // 지난 장면에 그린 곳 (그 부분만 지움)
  KP.confetti = function (n = 140, x = innerWidth / 2, y = innerHeight * 0.38) {
    ensureCanvas();
    if (!cx) return;
    if (cv.clientWidth !== CW || cv.clientHeight !== CH || D !== DPR()) fitCanvas();
    if (!sprites) makeSprites();
    for (let i = 0; i < n; i++) {
      const a = U.randf(0, Math.PI * 2),
        sp = U.randf(4, 14);
      parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - U.randf(3, 8),
        r: U.randf(5, 10),
        rot: U.randf(0, 6),
        vr: U.randf(-0.3, 0.3),
        c: U.rand(COLORS.length),
        s: U.rand(3),
        life: 1,
      });
    }
    if (!running) {
      running = true;
      last = 0;
      requestAnimationFrame(tick);
    }
  };
  let last = 0;
  function tick(now) {
    // 움직임은 시간 기준 (느린 기기에서 장면이 빠져도 색종이가 느려지지 않게) — 60장/초일 때 예전과 같음
    const k = last ? Math.min(3, (now - last) / (1000 / 60)) : 1;
    last = now;
    if (box) {
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
    }
    parts = parts.filter((p) => p.life > 0 && p.y < CH + 40);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const f = Math.pow(0.985, k);
    for (const p of parts) {
      p.vx *= f;
      p.vy = p.vy * f + 0.32 * k;
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.rot += p.vr * k;
      p.life -= 0.006 * k;
      const sc = (p.r / (SPR / 2.2)) * D, cs = Math.cos(p.rot) * sc, sn = Math.sin(p.rot) * sc;
      cx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      cx.setTransform(cs, sn, -sn, cs, p.x * D, p.y * D);
      cx.drawImage(sprites[p.c][p.s], -SPR / 2, -SPR / 2);
      const e = p.r + 2;
      if (p.x - e < x0) x0 = p.x - e;
      if (p.y - e < y0) y0 = p.y - e;
      if (p.x + e > x1) x1 = p.x + e;
      if (p.y + e > y1) y1 = p.y + e;
    }
    // 다음 장면에 지울 곳 (화면 픽셀, 여유 2px)
    box = parts.length ? [Math.max(0, Math.floor(x0 * D) - 2), Math.max(0, Math.floor(y0 * D) - 2), Math.min(cv.width, Math.ceil(x1 * D) + 2), Math.min(cv.height, Math.ceil(y1 * D) + 2)] : null;
    if (parts.length) requestAnimationFrame(tick);
    else {
      running = false;
      clearAll();
    }
  }

  /* ---------------- 축하 ---------------- */
  const PRAISE = [
    ["🎉", "잘했어요!"], ["🌟", "최고예요!"], ["👏", "멋져요!"], ["💯", "딩동댕!"],
    ["🏆", "우와, 대단해!"], ["😎", "{부름} 정말 멋져!"], ["💪", "정말 잘했어!"], ["🥳", "와아, 성공!"],
  ];
  let layer = null;
  function ensureLayer() {
    if (layer) return;
    layer = U.el("div", "celebrate");
    document.body.appendChild(layer);
  }
  let winCount = KP.store.get("winCount", 0);

  /* ---------------- 점토 놀이(art:"clay")의 축하 그림 ----------------
     납작한 이모지와 흰 막이 점토 장면을 덮지 않게: 막은 옅게, 그림은 점토 인형(assets/clay/pose)과 점토 별(assets/clay).
     그림은 놀이를 열 때 미리 풀어 두고(ui.js 가 _celebratePrep 을 부름), 아직 못 읽었으면 그 판만 예전 모습으로. */
  const DOLLS = ["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"];
  const POSE = (d, p) => "assets/clay/pose/" + d + "-" + p + ".webp";
  const CSTAR = "assets/clay/star.webp";
  let pre = null; // { doll, imgs } — 다음 축하에 나올 친구
  const preOk = () => !!pre && pre.imgs.every((im) => im.complete && im.naturalWidth > 0);
  KP._celebratePrep = function () {
    if (pre && (preOk() || !pre.imgs.some((im) => im.complete))) return; // 준비됐거나 읽는 중
    const doll = U.pick(DOLLS);
    pre = {
      doll,
      imgs: [POSE(doll, "happy"), POSE(doll, "wave"), CSTAR].map((src) => {
        const im = new Image();
        im.src = src;
        if (im.decode) im.decode().catch(() => {});
        return im;
      }),
    };
  };
  const clayOn = (ctx) => !!(ctx && ctx.def && ctx.def.art === "clay" && preOk() && String(KP.esrc("⭐") || "").startsWith("assets/clay/"));
  const dollHTML = (pose, more) =>
    '<i class="cSh"></i><img class="cPose" src="' + POSE(pre.doll, pose) + '" alt="" draggable="false">' + (more || "");
  const starHTML = (cls) => '<img class="' + cls + '" src="' + CSTAR + '" alt="" draggable="false">';

  /**
   * @param {{msg?:string, say?:string, big?:boolean, levelUp?:boolean, ctx?:object, quiet?:boolean, sticker?:boolean}} o
   *   say: 화면 글자(msg)와 다르게 말할 문장 (예: msg "10개 팡팡!", say "십! 팡팡!") — 없으면 msg 를 그대로 읽음
   */
  /* 축하 도중 화면을 나가면 남은 연출·소리 예약을 모두 취소 */
  let ctimers = [],
    pendingRes = null;
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    ctimers.push(t);
    return t;
  };
  const wait = (ms) => new Promise((r) => later(r, ms)); // 축하가 취소되면 타이머째 사라짐
  /* 말이 '정말' 끝날 때까지 기다리기 — 다음 말이 앞 말을 자르지 않게.
     voice.say 의 끝 소식은 글자 수로 어림한 시간(0.9초 + 글자당 0.17초)이 지나면 소리가 남아 있어도 옴.
     음성 파일을 푸는 데 0.3초만 걸려도 "북이 맞아요!" 같은 짧은 말은 끝이 잘렸음(2026-12-25 진짜 음성으로 잼)
     → 끝 소식 뒤에도 소리가 나는 중이면 더 기다림(최대 1.6초). 끝 소식이 아예 없는 기기 대비로 통틀어 9초.
     (예전 '최대 4초'는 4.3초짜리 단계 올라감 말의 끝 "최고!"를 잘랐음) */
  const hush = () =>
    new Promise((r) => {
      const t0 = performance.now();
      (function chk() {
        if (!KP.voice.busy() || performance.now() - t0 > 1600) r();
        else later(chk, 50);
      })();
    });
  const talkDone = (p) => (p ? Promise.race([Promise.resolve(p).then(hush), wait(9000)]) : Promise.resolve());
  KP.cancelCelebrate = function () {
    ctimers.forEach(clearTimeout);
    ctimers = [];
    if (layer) layer.className = "celebrate";
    U.$$(".flySticker").forEach((e) => e.remove());
    KP.celebrating = false;
    const r = pendingRes;
    pendingRes = null;
    if (r) r();
  };

  /* 걸리는 시간(진짜 음성으로 잰 값, 2026-12-25): 그냥 이김 1.4초(그대로) · 스티커 4초 안팎(전 5~6.4초)
     · 단계 올라감+스티커 5초 안팎(전 8.8~10초). 줄인 방법: 장면 사이 쉬는 틈을 없애고, 장면의 '정해진 시간'을 말 길이에 맞추고,
     단계 올라감 말을 "한 단계 올라갔어요!" 하나로(단계 숫자는 화면에), 그때의 스티커 이름은 화면 글자로만. */
  KP.celebrate = function (o = {}) {
    ensureLayer();
    KP.cancelCelebrate(); // 앞의 축하가 남아 있으면 정리
    KP.celebrating = true;
    KP.hideHint && KP.hideHint();
    const clay = clayOn(o.ctx);
    const cls = clay ? " clay" : "";
    const [em, word] = U.pick(PRAISE);
    const raw = o.msg || word;
    const msg = KP.who(raw); // "{부름}" → 아이 이름 (말할 때는 voice.say 가 따로 바꿈)
    layer.innerHTML =
      '<div class="cBox">' + (clay ? '<div class="cEm cDoll">' + dollHTML("happy") + "</div>" : '<div class="cEm">' + KP.Ef(em) + "</div>") +
      '<div class="cTxt">' + KP.Ef(msg) + "</div></div>";
    layer.className = "celebrate show block" + (o.big ? " big" : "") + cls;
    KP.confetti(o.big ? 220 : 120);
    if (o.big) later(() => KP.confetti(140, innerWidth * 0.25, innerHeight * 0.3), 350);
    if (o.big) later(() => KP.confetti(140, innerWidth * 0.75, innerHeight * 0.3), 650);
    KP.audio.jingle();
    const spoken = o.say || raw; // 말은 따로 정할 수 있음(숫자는 글자로 읽기 등)
    const before = KP.voice.last;
    const praise = o.quiet ? null : KP.voice.say(spoken.replace(/\p{Extended_Pictographic}|️/gu, ""));

    winCount = (+KP.store.get("winCount", 0) || 0) + 1; // 매번 저장소에서 (설정에서 초기화한 뒤 옛 값이 되살아나지 않게)
    KP.store.set("winCount", winCount);
    const giveSticker = o.sticker !== false && (o.levelUp || winCount % 3 === 0);
    // 스티커는 지금 바로 지급 (말이 끝나길 기다리는 사이 놀이를 나가도 받은 건 남게) — 보여 주기만 나중에
    const stk = giveSticker ? stickers.award() : null;
    const more = !!(o.levelUp || stk); // 뒤에 장면이 더 있음 → 칭찬 장면은 말이 끝나는 대로 넘김
    const base = more ? (o.big ? 1500 : 950) : o.big ? 2100 : 1350;

    // 각 장면(칭찬 → 단계 올라감 → 스티커)은 '정해진 시간'과 '앞 말이 끝남'을 둘 다 기다린 뒤 넘어감
    // (시간만 기다리면 이름이 붙어 길어진 칭찬이 다음 말에 잘림)
    return new Promise((res) => {
      pendingRes = res;
      const alive = () => pendingRes === res;
      (async () => {
        // quiet: 칭찬은 놀이가 이미 말함 → 스티커·단계 말이 이어질 때만 그 말("딩동댕!")이 끝나길 기다림
        await Promise.all([wait(more ? base : base - 150), talkDone(praise || (more ? before : null))]);
        if (!alive()) return;
        if (!more) {
          layer.classList.remove("show");
          await wait(150);
          return finish();
        }
        // 다음 장면은 틈 없이 바로(새 그림이 통 튀어나오며 바뀜)
        if (o.levelUp) {
          const lv = o.ctx ? o.ctx.level : 2;
          layer.innerHTML =
            '<div class="cBox lvl">' +
            (clay
              ? '<div class="cEm cDoll">' + dollHTML("happy", starHTML("cStar s1") + starHTML("cStar s2") + starHTML("cStar s3")) + "</div>"
              : '<div class="cEm">' + KP.Ef("🦸") + "</div>") +
            '<div class="cTxt">한 단계 올라갔어요!</div><div class="cSub">' + (clay ? starHTML("e") : KP.Ef("⭐")) + " " + lv + "단계 도전!</div></div>";
          layer.className = "celebrate show block big" + cls;
          KP.audio.sfx("levelup");
          KP.confetti(160);
          const lvTalk = KP.voice.say("한 단계 올라갔어요!");
          await Promise.all([wait(1500), talkDone(lvTalk)]);
          if (!alive()) return;
        }
        if (stk) showSticker(o.ctx, () => finish(), stk, clay, !!o.levelUp);
        else {
          layer.classList.remove("show");
          await wait(150);
          finish();
        }
      })();
      function finish() {
        if (pendingRes !== res) return; // 이미 취소됨
        pendingRes = null;
        ctimers.forEach(clearTimeout); // 남은 '최대 대기' 타이머 정리
        ctimers = [];
        layer.className = "celebrate";
        KP.celebrating = false;
        if (clay) {
          // 다음 축하에는 다른 친구 (지금 그림은 사라지는 중이라 조금 뒤에 바꿈)
          setTimeout(() => {
            if (KP.celebrating) return;
            pre = null;
            KP._celebratePrep();
          }, 600);
        }
        res();
      }
    });
  };

  /** short: 단계 올라감 바로 뒤 — 말은 "스티커 받았어요!"만(이름은 화면 글자로) */
  function showSticker(ctx, done, stk, clay, short) {
    const [e, name] = stk;
    layer.innerHTML = clay
      ? '<div class="cBox sticker"><div class="cRow"><div class="cDoll cSide">' + dollHTML("wave") + '</div><div class="cEm cStk cPlate">' + KP.E(e) +
        '</div></div><div class="cTxt">스티커 받았어요!</div><div class="cSub">' + name + "</div></div>"
      : '<div class="cBox sticker"><div class="rays"></div><div class="cEm cStk">' + KP.Ef(e) +
        '</div><div class="cTxt">스티커 받았어요!</div><div class="cSub">' + name + "</div></div>";
    layer.className = "celebrate show block sticker" + (clay ? " clay" : "");
    KP.audio.sfx("sticker");
    const talk = KP.voice.say("스티커 받았어요!" + (short ? "" : " " + name + "!"));
    const me = pendingRes;
    Promise.all([wait(short ? 1300 : 1700), talkDone(talk)]).then(() => {
      if (pendingRes !== me) return; // 그사이 축하가 취소됨
      // 스티커가 스티커북 아이콘으로 날아가기
      const src = layer.querySelector(".cStk img, .cStk span");
      const target = ctx ? ctx.stickerPill : document.querySelector("#home .stickerBtn");
      if (src && target) {
        const a = src.getBoundingClientRect(),
          b = target.getBoundingClientRect();
        const fly = U.el("div", "flySticker", clay ? KP.E(e) : KP.Ef(e));
        Object.assign(fly.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
        document.body.appendChild(fly);
        layer.classList.remove("show");
        requestAnimationFrame(() => {
          fly.style.transform =
            "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.2)";
          fly.style.opacity = "0.4";
        });
        later(() => {
          fly.remove();
          if (ctx) {
            ctx._updateLevel();
            U.replay(target, "bump");
          }
          KP.audio.sfx("snap");
          done();
        }, 540);
      } else {
        layer.classList.remove("show");
        done();
      }
    });
  }
})(window.KP);
