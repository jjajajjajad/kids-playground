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
